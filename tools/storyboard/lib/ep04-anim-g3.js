// Part 4 ("Never Dark") step 4, group G3 (setups S08, S09, S10; segments S08a, S09a, S10, S09b, S08b, S08c of
// ep04/edit/timeline.json): motion helpers for those shot modules. Local three.js toy-figure animation (not AI output).
// OWN FILE, ADDITIVE ONLY: it imports the shared libs read-only and changes nothing they build. Every function is a pure
// function of time, so any frame renders alone. The monster is never built in these setups (it is never in the laundromat).
//   SEGS_G3 / segOfG3(params, shot)  the G3 segments (frame0, frames, epT0, beat offsets, event frames) and which one a
//                                    module plays (render_timeline.py passes params.segment; still mode passes none)
//   beatT(seg, t)                    a segment-local time as beat time (local + beat_t0 from timeline.json)
//   animBakeG3(...)                  the step-3 laundromat bake (bakeL: shotBake -> anim-g4 liveBake, LAUND_LOOK bloom and
//                                    exposure, grain 0.04, the shot's vignette) for a moving shot: a per-frame setState, a
//                                    per-frame sub-frame count (motion blur, 180-degree shutter), a focus read every
//                                    sub-frame, and an optional crop (a slow creep as an exact setViewOffset punch)
//   hermite / hermiteF / keysF       C1 curves: [t, v, slope] keys (seconds), the same in frames, and frame keys with
//                                    Catmull-Rom slopes (zero at the ends and at `holds`)
//   sine / smooth / overshoot        eases (overshoot: 3-8 % past, settles back)
//   breathe(fig, t, o)               additive idle breathing anchored at `anchor` (0 there: the approved still's pose is exact)
//   gaitFeet(plants, t)              explicit footsteps: each foot planted at a world point between its touchdown and its
//                                    lift, swinging (sine, with a lift arc) to the next plant between them
//   poseWalk(fig, o)                 root + yaw + lean, both legs solved to the feet (rigid toy legs: hip-pivot IK in the
//                                    body frame), the root lowered so the planted sole sits ON the floor (sink 0.006), the
//                                    swing sole kept off it (tipped out a little when it would scrape), arms counter-swung
//   legIK(fig, leg, foot)            a rigid leg aimed so its sole is under the world point foot (x, z)
//   aimArm(fig, arm, p, w)           a rigid arm aimed at the world point p, slerped from its current rotation by w
//   meshPoints(root) / hitsBox(...)  clearance probes for the reports (a figure's vertices against a box in an object's frame)
import * as THREE from 'three';
import { liveBake } from './anim-g4.js';
import { EASE, remap, clamp01, lerp } from './anim.js';
import { LAUND_LOOK } from './ep04-set.js';
import { feetY } from './ep04-shots-laund.js';

export { EASE, remap, clamp01, lerp };
export const FPS = 30;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep04/edit/timeline.json (the source of truth). beatT0 = the segment's beats[].beat_t0
// (beat time = local + beatT0). ev: the timeline's event frames (local).
export const SEGS_G3 = {
  S08a: { frame0: 959, frames: 70, epT0: 31.966667, beats: [{ beat: 'B09', from: 0, beatT0: -0.0033 }],
    ev: { doorOpen: 0, bell: 0.05, still: 13, shouldersDrop: 39, stillEnd: 66 } },
  S09a: { frame0: 1029, frames: 64, epT0: 34.3, beats: [{ beat: 'B09', from: 0, beatT0: 2.33 }],
    ev: { lookDown: 0, still: 3, wave: 13, slideLift: 39, bloop: 53, stillEnd: 56 } },
  S10: { frame0: 1093, frames: 63, epT0: 36.433333, beats: [{ beat: 'B10', from: 0, beatT0: 0.0033 }],
    ev: { still: 1, screen1: 12, screen2: 14, notification: 16, stillB10: 22, take: 48, ding: 49, stillEnd: 57 } },
  S09b: { frame0: 1535, frames: 55, epT0: 51.166667, beats: [{ beat: 'B13', from: 0, beatT0: -0.0033 }],
    ev: { looksDown: 10, still: 24, chinLift: 40 } },
  S08b: { frame0: 1850, frames: 124, epT0: 61.666667, beats: [{ beat: 'B15', from: 0, beatT0: -0.0133 }],
    ev: { voice: 17, still: 48 } },
  S08c: { frame0: 2005, frames: 125, epT0: 66.833333, beats: [{ beat: 'B16', from: 0, beatT0: 0.0133 }],
    ev: { bang: 0, bell: 0.05, armIn: 91, still: 98, footPastEdge: 124 } },
};
export function segOfG3(params, shot) {
  const id = params.segment ?? (params.seg ? shot + params.seg : null);
  if (id == null) return { anim: false };
  const S = SEGS_G3[id]; if (!S) throw new Error(`${shot}: unknown segment ${id}`);
  return { anim: true, id, ...S, epT0: params.epT0 ?? S.epT0 };
}
export function beatT(seg, t) {
  let b = seg.beats[0]; for (const x of seg.beats) if (t >= x.from - 1e-9) b = x;
  return { beat: b.beat, t: t + b.beatT0 };
}
export const F = (f) => f / FPS;
export const frameOf = (t) => Math.round(t * FPS + 1e-6);   // the output frame a (sub-)frame time belongs to

// ------------------------------------------------------------------------------------------------ render
// bakeL's look for a moving shot. setState(tt) poses everything for time tt (pure); subs(t) gives the sub-frames for the
// output frame at t; focus() returns the world point to focus on (read after every setState); crop(tt) -> zoom (>= 1)
// about the fixed pixel `cropAt` (a slow creep: an exact setViewOffset punch, no resampling).
export function animBakeG3(renderer, scene, camera, W, H, { focus = null, ap = 0.0004, vig = 0.1, exposure = LAUND_LOOK.exposure, grain = 0.04,
  setState = () => {}, subs = () => 1, crop = null, cropAt = null } = {}) {
  const fp = () => (typeof focus === 'function' ? focus() : focus);
  setState(0);
  const f0 = fp();
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: f0 ? { focus: camera.position.distanceTo(f0), aperture: ap, maxblur: 0.008 } : null, bloom: LAUND_LOOK.bloom });
  const applyCrop = (tt) => {
    if (!crop) return;
    const z = Math.max(1, crop(tt));
    if (z <= 1 + 1e-6) { camera.clearViewOffset(); return; }
    const w = W / z, h = H / z, [cx, cy] = cropAt;
    camera.setViewOffset(W, H, Math.min(Math.max(cx - (cx / W) * w, 0), W - w), Math.min(Math.max(cy - (cy / H) * h, 0), H - h), w, h);
  };
  return {
    scene: live.scene, camera: live.camera, post: { grain, vignette: vig }, exposure, live,
    update(t) {
      live.frame(t, (tt) => {
        setState(tt); applyCrop(tt);
        const f = fp();
        if (f && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(f);
      }, subs(t));
    },
  };
}

// ------------------------------------------------------------------------------------------------ curves
export function hermite(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1; while (t > keys[i][0]) i++;
  const [t0, v0, m0] = keys[i - 1], [t1, v1, m1] = keys[i];
  const d = t1 - t0, s = (t - t0) / d, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * (m0 || 0) * d + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * (m1 || 0) * d;
}
export const hermiteF = (keys, t) => hermite(keys.map(([f, v, m]) => [f / FPS, v, (m || 0) * FPS]), t);
// frame keys [[f, v], ...] (or [f, v, slopePerFrame]): Catmull-Rom slopes inside, 0 at the ends; a key with slope 'hold'
// (or a value equal to both neighbours') gets slope 0 so holds stay dead still
export function keysF(keys, t) {
  const k = keys.map((q, i) => {
    if (q.length > 2 && typeof q[2] === 'number') return q;
    if (i === 0 || i === keys.length - 1 || q[2] === 'hold') return [q[0], q[1], 0];
    const a = keys[i - 1], b = keys[i + 1];
    if ((q[1] - a[1]) * (b[1] - q[1]) <= 0) return [q[0], q[1], 0];   // a local extreme: flat (no overshoot past the key)
    return [q[0], q[1], (b[1] - a[1]) / (b[0] - a[0])];
  });
  return hermiteF(k, t);
}
export const sine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
// 0 -> 1 between t0 and t1, `os` past 1 at t1, settling back to 1 over `settle`
export function overshoot(t, t0, t1, { os = 0.05, settle = 0.25 } = {}) {
  if (t <= t0) return 0;
  if (t < t1) { const u = (t - t0) / (t1 - t0); return sine(u) * (1 + os * Math.sin(Math.PI * u / 2) ** 2); }
  const u = clamp01((t - t1) / settle);
  return 1 + os * (1 - sine(u));
}

// ------------------------------------------------------------------------------------------------ acting
// Additive idle breathing (VIDEO_RULES C3: body bob 0.022-0.025, head nod ~0.02 rad, a 3.0-3.4 s calm cycle; fear 1.15-1.6
// s at 1.3x). Every term is 0 at `anchor`. The bob lifts the torso, head and arms; the legs (the body's children) are held
// down by the same amount (from their pose this frame: call AFTER posing, once per sub-frame), so the soles stay put.
export function breathe(fig, t, { amt = 1, rate = 3.2, anchor = 0, sway = 0.005, drift = 0.003 } = {}) {
  const r = fig.userData.rig, w = 2 * Math.PI / rate;
  const s = (x) => Math.sin(w * (t - anchor) + x) - Math.sin(x);
  const dy = 0.023 * amt * s(0);
  r.body.position.y += dy;
  for (const lg of [r.legL, r.legR]) if (lg) lg.position.y -= dy;
  r.head.rotation.x += 0.018 * amt * s(0.6);
  r.head.rotation.z += sway * amt * (Math.sin(w * 0.67 * (t - anchor) + 1.3) - Math.sin(1.3));
  r.body.rotation.z += drift * amt * (Math.sin(2 * Math.PI * (t - anchor) / 5.3 + 0.4) - Math.sin(0.4));
  fig.updateMatrixWorld(true);
}

// ------------------------------------------------------------------------------------------------ walking
// plants: { L: [{ at: [x, z], down, up }, ...], R: [...] } in seconds (local). A foot is planted at `at` from `down` to
// `up`; between one plant's `up` and the next one's `down` it swings (sine) with a lift arc of `lift` (world units).
// Returns { L: { p: Vector3 (y = the lift), planted, u }, R: ... }.
export function gaitFeet(plants, t, { lift = 0.2 } = {}) {
  const out = {};
  for (const side of ['L', 'R']) {
    const seq = plants[side];
    let k = 0; while (k + 1 < seq.length && t >= seq[k + 1].down) k++;
    const a = seq[k], b = seq[k + 1];
    if (t < (a.up ?? Infinity) || !b) { out[side] = { p: V(a.at[0], 0, a.at[1]), planted: true, u: 0 }; continue; }
    const u = clamp01((t - a.up) / Math.max(1e-6, b.down - a.up)), e = sine(u);
    out[side] = { p: V(lerp(a.at[0], b.at[0], e), lift * Math.sin(Math.PI * u), lerp(a.at[1], b.at[1], e)), planted: false, u };
  }
  return out;
}
// A rigid leg (pivot at its top, hanging along -y, a child of the body) turned so its sole is under the world point foot
// (x, z), the body's current transform (lean, yaw, scale) included. Works in the body's own units.
export function legIK(fig, leg, foot, L = 2) {
  fig.updateMatrixWorld(true);
  const piv = leg.getWorldPosition(V());
  const inv = leg.parent.matrixWorld.clone().invert();
  const d = V(foot.x, piv.y - L * fig.scale.y, foot.z).applyMatrix4(inv).sub(leg.position);
  const z = Math.asin(Math.max(-0.999, Math.min(0.999, d.x / L)));
  const x = -Math.asin(Math.max(-0.999, Math.min(0.999, d.z / (L * Math.cos(z)))));
  leg.rotation.set(x, 0, z); leg.updateMatrixWorld(true);
  return { x, z };
}
// Pose a walking figure: root (x, z) and yaw, the body's forward lean (rad, about the hips: the body group's pivot is at
// the root, so the legs are re-solved after it), both legs to their feet (gaitFeet), the root height so the lowest
// PLANTED sole is exactly on the floor (minus `sink`), the swing sole at least its lift over the floor (tipped out
// sideways if a straight swing would scrape), and the arms counter-swung (armK x the opposite leg's swing angle).
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _down = V(0, -1, 0);
export function poseWalk(fig, { x, z, yaw, lean = 0, feet, sink = 0.006, armK = 0.8, arms = { L: true, R: true }, L = 2, hipY = 2 }) {
  const r = fig.userData.rig;
  fig.position.set(x, 0, z); fig.rotation.set(0, yaw, 0);
  // lean about the hips: the body group rotates about its own origin (the floor), so shift it back up to the hips
  r.body.rotation.set(lean, 0, 0); r.body.position.set(0, hipY - hipY * Math.cos(lean), -hipY * Math.sin(lean));
  fig.updateMatrixWorld(true);
  const ang = {};
  for (const side of ['L', 'R']) ang[side] = legIK(fig, side === 'L' ? r.legL : r.legR, feet[side].p, L);
  // the root height: the lowest planted sole on the floor
  let f = feetY(fig);
  const planted = ['L', 'R'].filter((s) => feet[s].planted);
  const base = planted.length ? Math.min(...planted.map((s) => f[s])) : Math.min(f.L, f.R) - 0.0;
  fig.position.y -= base + sink; fig.updateMatrixWorld(true);
  // the swing sole: at least its lift over the floor (tip it out about z if it would scrape)
  for (const side of ['L', 'R']) {
    if (feet[side].planted) continue;
    const leg = side === 'L' ? r.legL : r.legR, sgn = side === 'L' ? 1 : -1;
    const want = Math.max(0.004, feet[side].p.y);
    for (let i = 0; i < 24; i++) { f = feetY(fig); if (f[side] >= want) break; leg.rotation.z += sgn * 0.015; leg.updateMatrixWorld(true); }
    ang[side] = { x: leg.rotation.x, z: leg.rotation.z };
  }
  // arms: counter-swing (the left arm goes with the right leg)
  if (arms.L) r.armL.rotation.set(armK * ang.R.x, 0, 0.04);
  if (arms.R) r.armR.rotation.set(armK * ang.L.x, 0, -0.04);
  fig.updateMatrixWorld(true);
  return ang;
}
// A rigid limb aimed at the world point p, slerped from its current rotation by w.
export function aimArm(fig, limb, p, w = 1) {
  fig.updateMatrixWorld(true);
  _q.copy(limb.quaternion);
  const piv = limb.getWorldPosition(V());
  limb.parent.getWorldQuaternion(_q2);
  const dl = p.clone().sub(piv).normalize().applyQuaternion(_q2.invert());
  const q1 = new THREE.Quaternion().setFromUnitVectors(_down, dl);
  limb.quaternion.copy(_q).slerp(q1, w);
  fig.updateMatrixWorld(true);
}

// Snapshot a figure's rig (root, body, head, torso, arms, legs, and any extra objects): restore() puts every one back,
// so each setState starts from the same pose (pure in t; nothing accumulates across frames).
export function snapRig(fig, extra = []) {
  const r = fig.userData.rig, objs = [fig, r.body, r.head, r.torso, r.armL, r.armR, r.legL, r.legR, ...extra].filter(Boolean);
  const s = objs.map((o) => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.visible]);
  return () => { for (const [o, p, q, sc, vis] of s) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(sc); o.visible = vis; } fig.updateMatrixWorld(true); };
}

// ------------------------------------------------------------------------------------------------ clearance probes
// every visible mesh vertex of root (world), subsampled
export function meshPoints(root, step = 1) {
  root.updateMatrixWorld(true);
  const out = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    const pa = o.geometry.attributes.position;
    for (let i = 0; i < pa.count; i += step) out.push(V().fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld));
  });
  return out;
}
// the local-space bounding box of obj's meshes (in obj's own frame)
export function localBox(obj) {
  obj.updateMatrixWorld(true);
  const inv = obj.matrixWorld.clone().invert(), b = new THREE.Box3();
  obj.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); } });
  return b;
}
// how many of pts fall inside box (in obj's frame), and the deepest one (how far inside, world-ish units)
export function hitsBox(pts, obj, box) {
  const inv = obj.matrixWorld.clone().invert(); let n = 0, deep = 0; const v = V();
  for (const p of pts) { v.copy(p).applyMatrix4(inv); if (box.containsPoint(v)) { n++; deep = Math.max(deep, Math.min(v.x - box.min.x, box.max.x - v.x, v.y - box.min.y, box.max.y - v.y, v.z - box.min.z, box.max.z - v.z)); } }
  return { n, deep: +deep.toFixed(3) };
}

// ------------------------------------------------------------------------------------------------ gait from a path
// A root path (frame keys for x, z, yaw, lean: keysF curves, or functions of t in seconds) and footsteps in frames: each
// { side: 'L' | 'R', down, up, at?: [x, z], tm?, track?, fwd? } plants that foot from `down` to `up` (down omitted: planted from
// the start; up omitted: planted to the end). With no `at` the foot lands under its hip at mid-stance (or at frame tm: the root there,
// `track` to its side, `fwd` ahead). pose(t) -> { x, z, yaw, lean, feet } for poseWalk; downs() lists the touchdown frames.
export function makeGait({ x, z, yaw, lean = [[0, 0]], steps, track = 0.5, fwd = 0, lift = 0.2 }) {
  const at = (k, t) => (typeof k === 'function' ? k(t) : keysF(k, t));
  const root = (t) => ({ x: at(x, t), z: at(z, t), yaw: at(yaw, t), lean: at(lean, t) });
  const plants = { L: [], R: [] };
  for (const s of steps) {
    let p = s.at;
    if (!p) {
      const d = s.down ?? 0, u = s.up ?? d + 12, r = root(F(s.tm ?? (d + u) / 2));
      const sx = (s.side === 'L' ? 1 : -1) * (s.track ?? track), fw = s.fwd ?? fwd;
      p = [r.x + sx * Math.cos(r.yaw) + fw * Math.sin(r.yaw), r.z - sx * Math.sin(r.yaw) + fw * Math.cos(r.yaw)];
    }
    plants[s.side].push({ at: p, down: s.down == null ? -1e9 : F(s.down), up: s.up == null ? Infinity : F(s.up) });
  }
  return {
    root, plants,
    pose(t) { return { ...root(t), feet: gaitFeet(plants, t, { lift }) }; },
    downs() { return steps.filter((s) => s.down != null).map((s) => [s.side, s.down]).sort((a, b) => a[1] - b[1]); },
  };
}
// the laundromat's front wall + door frame as solid boxes (world): the wall either side of the doorway (|x| > 1.85, z 0 ..
// 0.35) and the door head (y > 7.82). n points inside, the deepest (units).
export function frontWallHits(pts) {
  let n = 0, deep = 0;
  for (const p of pts) {
    if (p.z < 0 || p.z > 0.35) continue;
    const dx = Math.abs(p.x) - 1.85, dy = p.y - 7.82;
    if (dx > 0 || dy > 0) { n++; deep = Math.max(deep, Math.min(Math.max(dx, dy), p.z, 0.35 - p.z)); }
  }
  return { n, deep: +deep.toFixed(3) };
}
// the smallest distance between two point clouds (a coarse boy-to-boy gap)
export function minGap(a, b) {
  let m = Infinity;
  for (const p of a) for (const q of b) { const d = p.distanceToSquared(q); if (d < m) m = d; }
  return +Math.sqrt(m).toFixed(3);
}
