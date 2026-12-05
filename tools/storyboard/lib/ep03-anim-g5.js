// Part 3 ('It Looks Back') step 4, group G5 (setups S14, S15, S16, S17, S18; beats B14 and B15 segments 1-5): the shared
// motion code for those shot modules. Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE ONLY: it
// imports the shared libs read-only and changes nothing they build. Every function is a pure function of time, so any
// frame renders alone. The monster is NEVER posed here: the modules pose it with lib/ep03-guest-pose.js
// poseGuest(guest, frame0 / 30 + t) every sub-frame (it is frozen in Milo's doorway for all of G5).
//
//   SEGS / segOf(params, shot)   the G5 segments of edit/timeline.json (frame0, frames, beat, beatT0) and which one plays
//   beatTime(id, t)              beat-local time of a segment-local time (timeline.json beat_t0 + t)
//   spline(keys, t)              monotone cubic (PCHIP) through [frame, value | [values]] keys (exact at every key, no
//                                overshoot between keys: approved stills sit on keys)
//   eased(keys, t)               piecewise eased keys [frame, value, ease] (each ease shapes the move INTO its key)
//   qtrack(keys, t)              the same for quaternions: [frame, Quaternion, ease] (slerp per span)
//   zeroWave / breathZ           idle life that is exactly 0 at the approved stills' frames (so they stay exact)
//   impactRing(t, t0, ...)       a damped ring that starts on an event frame (0 before it)
//   duskLevel(beatT)             THE B15 DUSK LADDER as one falling line through the approved frames (DUSK_LADDER at each
//                                still's frame), so the light only ever leaves, smoothly, across all seven segments
//   logLerp(a, b, k)             exposure blends (in stops)
//   stripMap()                   ep03-set.js's sunset-strip cookie (same pixels as stripTexture(w, slide, soft 0.025)),
//                                redrawn in place per frame (S15's narrowing strip) instead of a new texture each frame
//   animBake(...)                the storyboard still bake (ep02v2-s0813.js shotBake: liveBake, same numbers) for a moving
//                                shot: a per-frame setState, a per-frame sub-frame count (motion blur, 180-degree shutter),
//                                a focus read every sub-frame and a per-output-frame hook (exposure)
//   aimArmAt(fig, arm, at)       the stills' straight-arm aim (rotate the arm's -y onto the target, in the body's frame)
//   ballistic(...)               a thrown prop's flight through fixed points (S18's toss -> S16b's catch)
import * as THREE from 'three';
import { liveBake } from './anim-g4.js';
import { EASE, remap, clamp01, lerp } from './anim.js';

export { EASE, remap, clamp01, lerp };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FPS = 30;
export const F = (f) => f / FPS;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep03/edit/timeline.json (the source of truth; the modules assert params.dur against it).
// beatT0: the beat-local time of the segment's local 0 (beat_t = local + beatT0).
export const SEGS = {
  S14: { frame0: 1375, frames: 170, beat: 'B14', beatT0: 2.0033 },   // story v3: opens on 'Up' (v2 1270, 127 frames, B14 0.0133)
  // story v3 (B15 with lines; edit/timeline.json v3): v2 was S15 1397/45, S16a 1442/48, S17 1490/51, S18 1541/66, S16b 1607/36
  S15: { frame0: 1602, frames: 57, beat: 'B15', beatT0: 0.0 },
  S16a: { frame0: 1659, frames: 65, beat: 'B15', beatT0: 1.9 },
  S17: { frame0: 1724, frames: 48, beat: 'B15', beatT0: 4.0667 },
  S18: { frame0: 1772, frames: 61, beat: 'B15', beatT0: 5.6667 },
  S16b: { frame0: 1833, frames: 36, beat: 'B15', beatT0: 7.7 },
};
// render_timeline.py passes { segment: 'S16b', seg: 'b' }; still mode (render.js) passes neither (the module keeps its
// storyboard behaviour: tag params). An animate.js test may pass seg alone, or anim: true for the single-use setups.
export function segOf(params, shot) {
  const id = params.segment ?? (params.seg ? shot + params.seg : params.anim ? shot : null);
  if (id == null) return { anim: false };
  const S = SEGS[id];
  if (!S) throw new Error(`ep03-anim-g5: unknown segment ${id} for ${shot}`);
  if (params.dur && Math.abs(params.dur * FPS - S.frames) > 0.01) throw new Error(`ep03-anim-g5: ${id} dur ${params.dur} != ${S.frames} frames (edit/timeline.json)`);
  return { anim: true, id, ...S };
}
export const epTime = (id, t) => SEGS[id].frame0 / FPS + t;
export const beatTime = (id, t) => SEGS[id].beatT0 + t;

// ------------------------------------------------------------------------------------------------ curves
function pchip1(xs, ys, x) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  const h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  let i = 0; while (x > xs[i + 1]) i++;
  const s = (x - xs[i]) / h[i], s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h[i] * m[i + 1];
}
/** keys [[frame, v], ...] (v a number or an array), t in seconds (local). Flat at the first and last key. */
export function spline(keys, t) {
  const x = t * FPS, xs = keys.map((k) => k[0]);
  const v0 = keys[0][1];
  if (Array.isArray(v0)) return v0.map((_, j) => pchip1(xs, keys.map((k) => k[1][j]), x));
  return pchip1(xs, keys.map((k) => k[1]), x);
}
const easeOf = (e) => (typeof e === 'function' ? e : EASE[e || 'inOut']);
/** keys [[frame, v, ease?], ...]: piecewise eased (the ease on a key shapes the move INTO it); v a number or an array. */
export function eased(keys, t) {
  const x = t * FPS;
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [fa, va] = keys[i - 1], [fb, vb, e] = keys[i];
    if (x <= fb) { const k = easeOf(e)(remap(x, fa, fb)); return Array.isArray(va) ? va.map((q, j) => lerp(q, vb[j], k)) : lerp(va, vb, k); }
  }
  return keys[keys.length - 1][1];
}
/** keys [[frame, Quaternion, ease?], ...] -> a new Quaternion (slerp per span). */
export function qtrack(keys, t, out = new THREE.Quaternion()) {
  const x = t * FPS;
  if (x <= keys[0][0]) return out.copy(keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    const [fa, qa] = keys[i - 1], [fb, qb, e] = keys[i];
    if (x <= fb) return out.slerpQuaternions(qa, qb, easeOf(e)(remap(x, fa, fb)));
  }
  return out.copy(keys[keys.length - 1][1]);
}
/** A sum of two sines that is exactly 0 at `anchor`, with its slope also 0 there. */
export function zeroWave(t, anchor, { amp = 1, period = 3, ratio = 1.37 } = {}) {
  const w = 2 * Math.PI / period, d = t - anchor;
  return amp * Math.sin(w * d) * Math.sin(ratio * w * d);
}
/** A breath: amp * sin(2 pi (t - a) / P) with P picked near `period` so that every anchor time is a zero crossing
 * (anchors: the stills' times inside the segment, sorted). With one anchor P = period. */
export function breathZ(t, anchors, { amp = 0.02, period = 1.3 } = {}) {
  let P = period;
  if (anchors.length >= 2) { const span = anchors[anchors.length - 1] - anchors[0]; const n = Math.max(1, Math.round(2 * span / period)); P = 2 * span / n; }
  return amp * Math.sin(2 * Math.PI * (t - anchors[0]) / P);
}
/** A damped ring starting ON the event (0 before; its first peak a third of a cycle after): impacts, recoils. */
export function impactRing(t, t0, { amp = 1, freq = 9, decay = 0.08 } = {}) {
  const d = t - t0;
  if (d < 0 || d > decay * 10) return 0;
  return amp * Math.exp(-d / decay) * Math.sin(2 * Math.PI * freq * d);
}
/** 0 -> 1 -> 0 bump over [t0, t1] (sin^2). */
export const bump = (t, t0, t1) => { const k = remap(t, t0, t1); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k) ** 2; };

// ------------------------------------------------------------------------------------------------ the B15 dusk ladder
// ep03-set.js DUSK_LADDER is one level per approved still in story order; here each sits at its still's FRAME (beat-local
// time of the frame the timeline puts it on), and the level is the straight line between them (extended past the ends),
// so it falls at every frame of B15 and the stills stay exact. S05-b15 (G2's) closes the line.
// Story v3: the stills' v3 frames (timeline.json): S15 L2, S15-end L44, S16 (S16a L21), S17 L5, S17-end L24, S18 L15,
// S18-end L51, S16-end (S16b L22), S05-b15 (S05c L10). (v2: 0.0533, 1.4533, 2.5867, 3.5867, 4.1867, 5.5867, 6.8867,
// 7.8867, 8.52.)
export const DUSK_KEYS = [[0.0667, 0.8], [1.4667, 0.72], [2.6, 0.65], [4.2333, 0.55], [4.8667, 0.5], [6.1667, 0.45], [7.3667, 0.42], [8.4333, 0.35], [9.2333, 0.25]];
export function duskLevel(beatT) {
  const K = DUSK_KEYS;
  let i = 0; while (i < K.length - 2 && beatT > K[i + 1][0]) i++;
  const [a, va] = K[i], [b, vb] = K[i + 1];
  return va + (vb - va) * (beatT - a) / (b - a);
}
export const logLerp = (a, b, k) => Math.exp(lerp(Math.log(a), Math.log(b), k));

// ------------------------------------------------------------------------------------------------ the sunset strip map
// A copy of ep03-set.js stripTexture (not exported there) drawn into ONE canvas that is redrawn when w / slide change:
// the same canvas size, the same drawing and the same texture settings (canvasTexture: sRGB, anisotropy 8), so the
// still frames render the still's pixels.
export function stripMap() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  let last = null;
  function draw(w = 1, slide = 0, soft = 0.025) {
    const key = `${w.toFixed(5)}|${slide.toFixed(5)}`;
    if (key === last) return tex;
    last = key;
    const W = 256, H = 256;
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const half = 0.17 * Math.min(1, Math.max(0, w)) * W, cx = (0.5 + 0.55 * slide) * W, s = soft * W;
    const gr = g.createLinearGradient(cx - half - s, 0, cx + half + s, 0);
    const a = s / (2 * half + 2 * s);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(a, 'rgba(255,255,255,1)'); gr.addColorStop(1 - a, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(cx - half - s, 0, 2 * half + 2 * s, H);
    const v = g.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.5); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    tex.needsUpdate = true;
    return tex;
  }
  return { tex, draw };
}

// ------------------------------------------------------------------------------------------------ render
// ep02v2-s0813.js shotBake (the stills' bake) for a moving shot. setState(tt) poses everything for time tt (pure; called
// for every motion-blur sub-frame); subs(t) is the sub-frame count of the output frame at local t (1 on holds); focus()
// returns the world point to focus on (read after setState, every sub-frame); perFrame(t, renderer) runs once per output
// frame before the sub-frames (the exposure, the strip map: things that may not change inside one frame).
export function animBake(renderer, scene, camera, W, H, { focus = null, aperture = 0.0006, maxblur = 0.008, exposure = 1.2,
  bloom = { strength: 0.42, radius: 0.5, threshold: 0.88 }, post = { grain: 0.06, vignette: 0.55 }, setState = () => {}, subs = () => 1,
  perFrame = null } = {}) {
  const fp = () => (typeof focus === 'function' ? focus() : focus);
  setState(0);
  const f0 = fp();
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: f0 ? { focus: camera.position.distanceTo(f0), aperture, maxblur } : null, bloom });
  return {
    scene: live.scene, camera: live.camera, post, exposure, live,
    update(t, info) {
      if (perFrame) perFrame(t, (info && info.renderer) || renderer);
      live.frame(t, (tt) => {
        setState(tt);
        const f = fp();
        if (f && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(f);
      }, subs(t));
    },
  };
}
/** Sub-frames per local frame from ranges [[fromFrame, toFrame, n], ...] (inclusive), else def. */
export const subsF = (ranges, def = 1) => (t) => { const f = Math.round(t * FPS + 1e-6); for (const [a, b, n] of ranges) if (f >= a && f <= b) return n; return def; };

// ------------------------------------------------------------------------------------------------ posing
/** The stills' straight-arm aim: rotate the arm's hanging -y onto the direction shoulder -> at, in the body's frame.
 * Returns the quaternion it set (arm-local). */
const _qb = new THREE.Quaternion();
export function aimArmAt(fig, arm, at) {
  fig.updateMatrixWorld(true);
  const sh = arm.getWorldPosition(V());
  const d = at.clone().sub(sh).normalize().applyQuaternion(fig.userData.rig.body.getWorldQuaternion(_qb).invert());
  arm.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); fig.updateMatrixWorld(true);
  return arm.quaternion.clone();
}
/** Euler (x, y, z, order) -> Quaternion. */
export const qE = (x, y, z, order = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, order));

// ------------------------------------------------------------------------------------------------ a thrown prop
// A flight through a point A at episode time tA with gravity g (units/s^2, down), arriving at B at tB: x and z linear in
// time, y a parabola. Returns p(epT) and the velocity at epT.
// THE TOSS (B15 6.88 -> 7.19): ONE flight from S18-end's battery (S18.js end pose: 0.35 out of Brody's left hand, on
// episode frame 1604 = S18 f63) to Milo's palm (S16.js S16b's catch pose, episode frame 1613 = S16b f6). S18 flies it out
// of its lens (f63-f65), S16b flies it in (f0-f6). g 40: a flat, hard throw across the room with a visible lift.
// Story v3: the release ON 'Catch!' (onset 60.503 s = S18 L43.1 = episode frame 1815.1), the catch on S16b L2 (episode
// frame 1835): a 0.66 s lob across the room (v2: 1604 -> 1613, 0.3 s, g 40; A was [2.88, 4.51, 5.71]). A: 0.35 out of
// his hand along the flight, his underhand arm on its way up at the release (S18 v3, its report's grip + 0.35 v-hat).
export const TOSS = { A: [2.742, 4.180, 5.570], tA: 1815.1 / 30, B: [-7.497, 4.658, 4.44], tB: 1835 / 30, g: 30 };
export function ballistic(A, tA, B, tB, g = 32) {
  const T = tB - tA, vx = (B.x - A.x) / T, vz = (B.z - A.z) / T, vy = (B.y - A.y + 0.5 * g * T * T) / T;
  return {
    at: (epT) => { const d = epT - tA; return V(A.x + vx * d, A.y + vy * d - 0.5 * g * d * d, A.z + vz * d); },
    vel: (epT) => { const d = epT - tA; return V(vx, vy - g * d, vz); },
  };
}

// ------------------------------------------------------------------------------------------------ checks (reports)
// The couch and the coffee table as rounded boxes (set.js makeCouch at (0.5, 0, 3.2), the table at (0.5, 1.35, -0.4)) and
// their signed distance: a figure's vertices tested against them give its deepest penetration.
export const COUCH_RB = [   // the couch's rounded boxes (set.js makeCouch at (0.5, 0, 3.2)): [centre, half size, radius]
  [[0.5, 1.2, 3.2], [3.75, 0.8, 1.6], 0.3], [[0.5, 2.6, 4.5], [3.75, 1.3, 0.45], 0.35],
  [[-3.1, 1.9, 3.2], [0.45, 1.2, 1.6], 0.35], [[4.1, 1.9, 3.2], [0.45, 1.2, 1.6], 0.35],
  [[-1.1, 2.2, 3.0], [1.55, 0.3, 1.2], 0.25], [[2.1, 2.2, 3.0], [1.55, 0.3, 1.2], 0.25]];
export const TABLE_RB = [[[0.5, 1.35, -0.4], [1.8, 0.125, 0.9], 0.06],
  ...[[-1.6, -0.75], [1.6, -0.75], [-1.6, 0.75], [1.6, 0.75]].map(([dx, dz]) => [[0.5 + dx, 0.62, -0.4 + dz], [0.11, 0.625, 0.11], 0.04])];
export const sdRB = (p, [c, h, r]) => { const q = [Math.abs(p.x - c[0]) - (h[0] - r), Math.abs(p.y - c[1]) - (h[1] - r), Math.abs(p.z - c[2]) - (h[2] - r)];
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - r; };
// A mask count: how many pixels of `targets` (Object3D roots) the lens sees (everything else drawn black, depth-tested).
export function maskCounter(renderer, scene, w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h), buf = new Uint8Array(w * h * 4);
  const mats = {};
  const mat = (white, side) => mats[white + ':' + side] || (mats[white + ':' + side] = new THREE.MeshBasicMaterial({ color: white ? 0xffffff : 0x000000, side }));
  return (camera, targets) => {
    const saved = [], isT = (o) => { for (let p = o; p; p = p.parent) if (targets.includes(p)) return true; return false; };
    scene.traverse((o) => { if (o.isMesh) { saved.push([o, o.material, o.visible]); const sd = Array.isArray(o.material) ? o.material[0].side : o.material.side;
      if (o.material.transparent && !isT(o)) o.visible = false; o.material = mat(isT(o), sd); } else if (o.isLine || o.isPoints || o.isSprite) { saved.push([o, o.material, o.visible]); o.visible = false; } });
    const bg = scene.background, fog = scene.fog, tm = renderer.toneMapping, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    scene.background = null; scene.fog = null; renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
    renderer.setRenderTarget(null); renderer.toneMapping = tm; renderer.setClearColor(cc, ca); scene.background = bg; scene.fog = fog;
    for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
    let n = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i] > 127) n++;
    return n;
  };
}
