// Part 3 ('It Looks Back') step 4, group G2 (setups S05, S06, S07; beats B04-B07 and B15's last S05): motion helpers for
// those shot modules. Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE ONLY: it imports the
// shared libs read-only and changes nothing they build. Every function is a pure function of time, so any frame
// renders alone. The monster is NEVER posed here: the modules pose it with lib/ep03-guest-pose.js poseGuest(guest, epT).
//   SEGS / segOf(params)          the G2 segments of edit/timeline.json (frame0, frames) and which one a module plays
//   epT(seg, t)                   episode time of a segment-local time (frame0 / 30 + t), for poseGuest
//   hermite(keys, t)              piecewise cubic Hermite through [t, value, slope] keys (C1)
//   animBake(...)                 the storyboard bake (s0110-stage bake / shotBake numbers) for a moving shot: liveBake
//                                 with a per-frame setState, a per-frame sub-frame count (motion blur) and a focus that
//                                 follows a point
//   breathe(fig, t, o)            additive idle breathing (body bob, head nod), 0 at `anchor` (the still's time)
//   darkFillFollow(fill, cam, at) re-places darkAmbient's render fill for a moving camera (its own placement formula)
import * as THREE from 'three';
import { liveBake, EASE, remap, clamp01, lerp } from './anim-g4.js';

export { EASE, remap, clamp01, lerp };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FPS = 30;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep03/edit/timeline.json (the source of truth; tools check these numbers against it).
export const SEGS = {
  S05a: { frame0: 229, frames: 82, beat: 'B04' }, S05b: { frame0: 454, frames: 45, beat: 'B06' }, S05c: { frame0: 1869, frames: 35, beat: 'B15', beatT0: 8.9 },   // (story v3; v2 1643, 30 frames, B15 8.19)
  S06a: { frame0: 366, frames: 40, beat: 'B05' }, S06b: { frame0: 499, frames: 51, beat: 'B06' }, S06c: { frame0: 550, frames: 63, beat: 'B06' },
  S07: { frame0: 406, frames: 48, beat: 'B06' },
  // story v3: S05 at B14's sunset ('When the light goes, it moves.'): the S05c lens, a wide strip, one dusk step earlier
  S05d: { frame0: 1545, frames: 57, beat: 'B14', beatT0: 7.67 },
};
// render_timeline.py passes { segment: 'S05b', seg: 'b' }; animate.js tests may pass either. Still mode (render.js) passes
// neither: then the module keeps its storyboard behaviour (tag / t params).
export function segOf(params, shot) {
  const id = params.segment ?? (params.seg ? shot + params.seg : null);
  const seg = params.seg ?? (id && /[a-z]$/.test(id) ? id.slice(-1) : null);
  const key = id ?? null;
  return { anim: id != null, id: key, seg, ...(key && SEGS[key] ? SEGS[key] : {}) };
}
export const epT = (seg, t) => SEGS[seg].frame0 / FPS + t;

// ------------------------------------------------------------------------------------------------ curves
// keys: [[t, v, slope], ...] sorted by t; clamps outside. Cubic Hermite per span (C1 continuous).
export function hermite(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1; while (t > keys[i][0]) i++;
  const [t0, v0, m0] = keys[i - 1], [t1, v1, m1] = keys[i];
  const d = t1 - t0, s = (t - t0) / d, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * m0 * d + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * m1 * d;
}
// The same with vector values (arrays of equal length) and per-key slopes (arrays, or 0).
export function hermiteV(keys, t) {
  const n = keys[0][1].length, out = new Array(n);
  for (let j = 0; j < n; j++) out[j] = hermite(keys.map(([tk, v, m]) => [tk, v[j], Array.isArray(m) ? m[j] : (m || 0)]), t);
  return out;
}
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
// A damped ring that starts at rest on t0 (sin), for things that jolt (a cord, a slab on the floor).
export function ring(t, t0, { amp = 1, freq = 8, decay = 0.08 } = {}) {
  const d = t - t0;
  if (d <= 0 || d > decay * 10) return 0;
  return amp * Math.exp(-d / decay) * Math.sin(2 * Math.PI * freq * d);
}

// ------------------------------------------------------------------------------------------------ render
// The step-3 still bake (s0110-stage.js bake -> ep02v2-s0813.js shotBake: aperture 0.0004, maxblur 0.008, bloom 0.3 /
// 0.5 / 0.92, grain 0.05, vignette 0.45) for a moving shot. setState(tt) poses everything for time tt (pure); subs(t)
// gives the sub-frames for the output frame at t (1 on holds, 2-4 on moves, 5-8 on the fastest); focus() returns the
// world point to focus on (read after setState, every sub-frame).
export function animBake(renderer, scene, camera, W, H, { focus = null, aperture = 0.0004, maxblur = 0.008, exposure = 1.2,
  bloom = { strength: 0.3, radius: 0.5, threshold: 0.92 }, post = { grain: 0.05, vignette: 0.45 }, setState = () => {}, subs = () => 1 } = {}) {
  const fp = () => (typeof focus === 'function' ? focus() : focus);
  const f0 = fp();
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: f0 ? { focus: camera.position.distanceTo(f0), aperture, maxblur } : null, bloom });
  return {
    scene: live.scene, camera: live.camera, post, exposure, live,
    update(t) {
      live.frame(t, (tt) => {
        setState(tt);
        const f = fp();
        if (f && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(f);
      }, subs(t));
    },
  };
}

// darkAmbient's render fill (ep02v2-set.js): a RectAreaLight 2.2 above and 1.5 behind the camera (away from `at`,
// horizontally), aimed at `at`. For a moving camera, call this every (sub-)frame with the current camera and aim.
export function darkFillFollow(fill, camera, at) {
  if (!fill) return;
  const from = camera.position.clone().add(V(0, 2.2, 0)).addScaledVector(camera.position.clone().sub(at).setY(0).normalize(), 1.5);
  fill.position.copy(from); fill.lookAt(at); fill.updateMatrixWorld(true);
}

// ------------------------------------------------------------------------------------------------ acting
// Additive idle breathing (VIDEO_RULES C3: body bob 0.022, head nod ~0.02 rad on a 3.0-3.4 s calm cycle; fear: 1.15-1.6 s
// at 1.3x). Every term is 0 at `anchor`, so the approved still's pose is exact at its time. Call AFTER the pose is set.
export function breathe(fig, t, { amt = 1, rate = 3.2, anchor = 0, sway = 0.006 } = {}) {
  const r = fig.userData.rig, w = 2 * Math.PI / rate;
  const s = (x) => Math.sin(w * (t - anchor) + x) - Math.sin(x);
  r.body.position.y += 0.022 * amt * s(0);
  r.head.rotation.x += 0.018 * amt * s(0.6);
  r.head.rotation.z += sway * amt * (Math.sin(w * 0.67 * (t - anchor) + 1.3) - Math.sin(1.3));
  fig.updateMatrixWorld(true);
}

// ------------------------------------------------------------------------------------------------ light
// S05c (FIX 3): the sunset strip's cookie for the spot (lightState 'sunset-strip' builds a vertical slit; this one is a
// narrow band turned by `angle` (rad, 0 = the lib's vertical slit) so it crosses the fingers instead of lying along them),
// soft-edged, with the lib's round vignette. set(slide) moves the band sideways (perpendicular to itself) by `slide` x
// the cookie's width and redraws it (one 256 px canvas: cheap per frame).
export function stripCookie({ width = 0.09, angle = 0.9, soft = 0.02, size = 256 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace;
  let last = null;
  // (story v3, S05d: an optional band width per call, for a strip that narrows; omitted = the cookie's own width, as S05c)
  let lastW = width;
  function set(slide = 0, w = width) {
    if (last === slide && lastW === w) return; last = slide; lastW = w;
    const S = size;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    g.translate(S / 2, S / 2); g.rotate(angle); g.translate(slide * S, 0);
    const half = w * S / 2, sf = soft * S;
    const gr = g.createLinearGradient(-half - sf, 0, half + sf, 0);
    const a = sf / (2 * half + 2 * sf);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(a, 'rgba(255,255,255,1)'); gr.addColorStop(1 - a, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(-half - sf, -S, 2 * half + 2 * sf, 2 * S);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const v = g.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.5); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = v; g.fillRect(0, 0, S, S);
    texture.needsUpdate = true;
  }
  set(0);
  return { texture, set, canvas: c };
}

// ------------------------------------------------------------------------------------------------ figures
// The lowest world y of the meshes under `objs` (each mesh's geometry box, transformed: exact for the box limbs, a hair
// low for their rounded corners). Used to stand a posed figure on the floor (root.y = -lowestY) and to check no limb
// goes through it.
const _b = new THREE.Box3();
export function lowestY(objs) {
  let m = Infinity;
  for (const o of objs) {
    o.updateWorldMatrix(true, true);
    o.traverse((c) => {
      if (!c.isMesh || !c.visible) return;
      if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
      _b.copy(c.geometry.boundingBox).applyMatrix4(c.matrixWorld);
      if (_b.min.y < m) m = _b.min.y;
    });
  }
  return m;
}
// Silhouette points of a toy figure's head (figures.js head: radius 0.62, height 1.15 centred on rig.head) and Milo's
// hair (a cap: radius 0.657 from y 0.455, flattened to 0.55 of its height, so its crown is 0.82 up), in world space:
// pass as screenGapPx(..., { sil: headSil(milo) }) to measure the monster's hand against Milo's head on screen.
export function headSil(fig, { r = 0.62, y0 = -0.575, y1 = 0.455, cap = 0.657, capH = 0.361 } = {}) {
  const h = fig.userData.rig.head; h.updateWorldMatrix(true, false);
  const out = [];
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a);
    for (let j = 0; j <= 6; j++) out.push(V(sa * r, lerp(y0, y1, j / 6), ca * r).applyMatrix4(h.matrixWorld));
    for (let j = 0; j <= 6; j++) { const e = j / 6 * Math.PI / 2, rr = cap * Math.cos(e); out.push(V(sa * rr, y1 + capH * Math.sin(e), ca * rr).applyMatrix4(h.matrixWorld)); }
  }
  return out;
}
// The point on a quadratic bezier (three points) and its tangent.
export function bez3(P, k) { const a = P[0].clone().lerp(P[1], k), b = P[1].clone().lerp(P[2], k); return a.lerp(b, k); }
export function bez3d(P, k) { return P[1].clone().sub(P[0]).multiplyScalar(2 * (1 - k)).add(P[2].clone().sub(P[1]).multiplyScalar(2 * k)); }

// Leg rotation (about the hip's x axis, figures.js: negative = foot forward) that puts a rigid leg's foot at footS along
// the facing axis, for a figure whose root is at rootS on that axis and leans `lean` (the body pivots at the root, so the
// hip leads the root by len * sin(lean)). A planted foot stays put while the root moves (no sliding).
export function legTo(rootS, lean, footS, len = 2) {
  const hipS = rootS + len * Math.sin(lean);
  return Math.asin(Math.max(-1, Math.min(1, (hipS - footS) / len))) - lean;
}
// An arm between a free pose (Euler xyz) and aimed at a world point (its -y axis toward it), by w (0 free, 1 aimed; a little
// over 1 overshoots). The figure's matrices must be current.
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _qp = new THREE.Quaternion();
export function armAim(fig, limb, target, w = 1, free = [0, 0, 0]) {
  limb.rotation.set(free[0], free[1], free[2]);
  if (!target || w <= 0) { fig.updateMatrixWorld(true); return; }
  _q0.copy(limb.quaternion);
  fig.updateMatrixWorld(true);
  const piv = limb.getWorldPosition(V(0, 0, 0));
  limb.parent.getWorldQuaternion(_qp);
  const dl = target.clone().sub(piv).normalize().applyQuaternion(_qp.invert());
  _q1.setFromUnitVectors(V(0, -1, 0), dl);
  limb.quaternion.slerpQuaternions(_q0, _q1, w);
  fig.updateMatrixWorld(true);
}
