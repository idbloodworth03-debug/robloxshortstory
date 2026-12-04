// Part 2 story v2, step 4 (animation), group G1: S01 (the hook take, used twice: S01a in B01-B02 and S01b in B18),
// S02 and S03. Local three.js animation helpers, not AI output. Own file, ADDITIVE ONLY: it imports the shared libs
// (anim-g4.js, ep02-anim-open.js, helpers-g4.js, ep02v2-set.js) read-only and changes nothing they build. Every function
// is a pure function of the local time t (seconds), so any frame renders on its own.
//   G1_TIMES          the sync events of the G1 segments in LOCAL seconds/frames (copied from ep02/edit/timeline.json,
//                     which wins over the scene headers; local t = (episode frame - segment frame0) / 30)
//   g1Segment(params) which segment a render is for ('S01a' | 'S01b' | 'S02' | 'S03' | null = still mode)
//   F(f)              local time of local frame f; frameOf (anim-g4) for the reverse (sub-frame safe)
//   doorKnock(t, t0)  a knock from the far side of a door: FULL on its event frame (the state machine's knockJolt
//                     value), a short 8 Hz rattle back, gone by ~6 frames
//   frameWindow       on for exact frames [f0, f1] (blinks: every motion-blur sub-frame of a frame agrees)
//   subAt             motion-blur sub-frames per local frame from [[f0, f1, n], ...]
//   coatSway          a coat on its hanger swinging and settling (rotation about the rod), from rest pose
//   arcPoint / polar  points on a circle about the closet hinge (Brody walking the leaf open in S02)
//   flareK            a flare envelope: up in `rise` s to a peak ON its frame, then an exponential decay
//   meshObbs / minGap a cheap no-interpenetration check (oriented boxes of the closet leaf vs Brody's blocks)
//   liveBeamMotes     beam motes lit by the beam's CURRENT cone (the beam moves in S03)
//   metalIntensity    animate the brass's env-map intensity
import * as THREE from 'three';
import { clamp01, lerp, remap, EASE, frameOf, wobble, motes } from './anim-g4.js';
import { ring, rattle, gesture, tremble, flingCurve, settleTail, subframes, footAt, plantLeg, solePos, screenBox } from './ep02-anim-open.js';

export { clamp01, lerp, remap, EASE, frameOf, wobble, ring, rattle, gesture, tremble, flingCurve, settleTail, subframes, footAt, plantLeg, solePos, screenBox };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FPS = 30;
export const F = (f) => f / FPS;

// ---------------------------------------------------------------- the timeline's events (local frames)
// ep02/edit/timeline.json (story v2): S01a f0-f121 (episode 0-4.067), S01b f0-f118 (60.900-64.867), S02 f0-f35
// (4.067-5.267), S03 f0-f135 (5.267-9.800).
export const G1_TIMES = {
  S01a: { frames: 122, knock: 0, blink: 50 },                       // knock-hook f0; blink-hook 1.660 ('me')
  S01b: { frames: 119, knock: 0, blink: 51 },                       // knock-3 f0 (the cut); blink-door 1.700 ('me')
  S02: { frames: 36, latch: 10, glintGone: 18, taDa: 33 },         // latch 0.3333, glint-gone 0.600, ta-da 1.100
  S03: { frames: 136, drift: 0.8703, climb: 1.6453, lands: 2.1333 }, // beam-drift f26, beam-climb f49, beam-lands f64
};
export function g1Segment(params) {
  if (params.tag || params.t !== undefined) return null; // still mode (render.js): the approved storyboard frames
  if (params.segment && G1_TIMES[params.segment]) return params.segment;
  if (params.seg === 'a') return 'S01a';
  if (params.seg === 'b') return 'S01b';
  return params.anim ? params.anim : null;
}

// ---------------------------------------------------------------- timing
// A knock from the far side: k = the state machine's knockJolt (ep02v2-set: e^(-(t - t0 + 1/60) / 0.07), 0.79 on the
// event frame, so the approved S01 still IS frame 0), times a short 8 Hz rattle back (the leaf bangs in its stops).
export function doorKnock(t, t0 = 0, { decay = 0.07, freq = 8, rattleAmt = 0.3, life = 0.5 } = {}) {
  const d = t - t0;
  if (d < -1 / 60 || d > life) return 0;
  const jolt = Math.exp(-(d + 1 / 60) / decay);
  return jolt * ((1 - rattleAmt) + rattleAmt * Math.cos(2 * Math.PI * freq * Math.max(0, d)));
}
// true on local frames f0..f1 (inclusive): every motion-blur sub-frame of a frame gets the same answer
export const frameWindow = (t, f0, f1) => { const f = frameOf(t, FPS); return f >= f0 && f <= f1; };
export const subAt = (t, ranges, def = 1) => subframes(t, ranges, FPS, def);
// A flare: 0 before (tPeak - rise), up (ease out) to 1 ON tPeak (keyed 0.3 frame early), then e^(-d / decay).
export function flareK(t, tPeak, { rise = 0.05, decay = 0.1, lead = 0.3 } = {}) {
  const tp = tPeak - lead / FPS;
  if (t <= tp - rise) return 0;
  if (t < tp) return EASE.out(remap(t, tp - rise, tp));
  return Math.exp(-(t - tp) / decay);
}

// ---------------------------------------------------------------- coats
// A coat on its hanger, swinging about the rod and settling: rotations about the world z axis (out of the closet,
// toward the hallway) and x (along the rod), from the coat's rest pose (captured on the first call). Zero displacement
// at t0 (it starts at rest pose, moving), so a still at t0 is the rest pose.
export function coatSway(coat, t, t0, { out = 0.03, along = 0.015, freq = 0.95, decay = 0.32 } = {}) {
  if (!coat.userData.g1Rest) coat.userData.g1Rest = { p: coat.position.clone(), q: coat.quaternion.clone() };
  const r = coat.userData.g1Rest;
  const d = Math.max(0, t - t0);
  const e = Math.exp(-d / decay);
  const a = out * e * Math.sin(2 * Math.PI * freq * d);
  const b = along * e * Math.sin(2 * Math.PI * freq * 1.13 * d);
  const qOut = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -a);
  const qAlong = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -b);
  // rotate about the hook (the coat's origin sits at the hanger: COATS_V2 y 6.5 is the rod)
  coat.position.copy(r.p);
  coat.quaternion.copy(r.q).premultiply(qAlong).premultiply(qOut);
  coat.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- the closet hinge (S02)
// Polar coordinates about a vertical hinge at `h` (x, z): angle 0 = +z (the shut leaf's direction from its hinge),
// increasing toward -x (the way the leaf opens into the hallway).
export const arcPoint = (h, ang, r, y = 0) => V(h.x - r * Math.sin(ang), y, h.z + r * Math.cos(ang));
export function polar(h, p) { const dx = p.x - h.x, dz = p.z - h.z; return { ang: Math.atan2(-dx, dz), r: Math.hypot(dx, dz) }; }

// ---------------------------------------------------------------- no-interpenetration check (S02)
// World-space OBBs of every visible mesh under `root` (its geometry's bounding box in world space), and the minimum
// separation between two OBB lists along the boxes' face axes (a separating-axis test on 15 axes; < 0 = overlap).
export function meshObbs(root, filter = () => true, namer = null) {
  const out = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || !filter(o)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    const c = b.getCenter(V(0, 0, 0)).applyMatrix4(o.matrixWorld);
    const m = o.matrixWorld.elements;
    const ax = [V(m[0], m[1], m[2]), V(m[4], m[5], m[6]), V(m[8], m[9], m[10])];
    const half = [(b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2, (b.max.z - b.min.z) / 2];
    const e = ax.map((a, i) => { const l = a.length(); a.divideScalar(l || 1); return half[i] * l; });
    out.push({ c, ax, e, name: namer ? namer(o) : (o.name || o.parent?.name || o.geometry.type) });
  });
  return out;
}
function sepOn(A, B, n) {
  if (n.lengthSq() < 1e-8) return -Infinity;
  n = n.clone().normalize();
  const rA = A.e[0] * Math.abs(A.ax[0].dot(n)) + A.e[1] * Math.abs(A.ax[1].dot(n)) + A.e[2] * Math.abs(A.ax[2].dot(n));
  const rB = B.e[0] * Math.abs(B.ax[0].dot(n)) + B.e[1] * Math.abs(B.ax[1].dot(n)) + B.e[2] * Math.abs(B.ax[2].dot(n));
  return Math.abs(B.c.clone().sub(A.c).dot(n)) - rA - rB;
}
export function obbGap(A, B) {
  let best = -Infinity;
  for (const a of A.ax) best = Math.max(best, sepOn(A, B, a));
  for (const b of B.ax) best = Math.max(best, sepOn(A, B, b));
  for (const a of A.ax) for (const b of B.ax) best = Math.max(best, sepOn(A, B, a.clone().cross(b)));
  return best;
}
export function minGap(listA, listB) {
  let best = Infinity, pair = null;
  for (const a of listA) for (const b of listB) { const g = obbGap(a, b); if (g < best) { best = g; pair = [a.name, b.name]; } }
  return { gap: best, pair };
}

// ---------------------------------------------------------------- beam motes that follow a moving beam
// ep02-open.js beamMotes() lights its motes with a cone fixed at build time; this one takes the beam's current LED
// position and target on every update (same mote field, seed and maths: with the build-time from/to it is identical).
export function liveBeamMotes(scene, camera, { n = 110, box, angle = 0.36, range = 14, size = [0.006, 0.016], opacity = 0.7, seed = 7, H = 1920, penumbra = 0.7 } = {}) {
  const from = V(0, 0, 0), dir = V(0, 0, 1), v = V(0, 0, 0);
  const cOut = Math.cos(angle), cIn = Math.cos(angle * (1 - penumbra));
  const light = (x, y, z) => {
    v.set(x - from.x, y - from.y, z - from.z);
    const d = v.length(); if (d < 1e-4) return 0;
    const c = v.dot(dir) / d;
    const k = clamp01((c - cOut) / Math.max(1e-4, cIn - cOut));
    return k * k * (3 - 2 * k) * clamp01(1 - d / range);
  };
  const upd = motes(scene, n, { box, color: 0xe6ecff, opacity, size, drift: 0.06, speed: 0.3, camera, H, seed, light });
  return (t, f, to) => { from.copy(f); dir.copy(to).sub(f).normalize(); upd(t); };
}
// Set the env-map intensity of every metal material under root (litMetal() without re-flagging the shader each frame).
export function metalIntensity(root, k) {
  root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && m.metalness > 0.5 && m.envMap) m.envMapIntensity = k; });
}

// ---------------------------------------------------------------- pose snapshots (blend between two posings of a rig)
const PARTS = ['body', 'head', 'armL', 'armR', 'legL', 'legR'];
// snapshot of a figure's root transform + its rig parts' local rotations (+ body position) + any extra objects
export function snapPose(fig, extra = []) {
  const r = fig.userData.rig;
  const s = { pos: fig.position.clone(), q: fig.quaternion.clone(), bodyP: r.body.position.clone() };
  for (const k of PARTS) s[k] = r[k].quaternion.clone();
  s.extra = extra.map((o) => ({ p: o.position.clone(), q: o.quaternion.clone() }));
  return s;
}
// blend A -> B into the figure; k: a number or { root, body, head, armL, armR, legL, legR, extra: [..] } (0 = A, 1 = B)
export function blendPose(fig, A, B, k, extra = []) {
  const r = fig.userData.rig;
  const K = (n) => (typeof k === 'number' ? k : (k[n] ?? k.root ?? 0));
  fig.position.copy(A.pos).lerp(B.pos, K('root'));
  fig.quaternion.slerpQuaternions(A.q, B.q, K('root'));
  r.body.position.copy(A.bodyP).lerp(B.bodyP, K('body'));
  for (const n of PARTS) r[n].quaternion.slerpQuaternions(A[n], B[n], K(n));
  extra.forEach((o, i) => {
    const kk = typeof k === 'number' ? k : (k.extra?.[i] ?? 0);
    o.position.copy(A.extra[i].p).lerp(B.extra[i].p, kk); o.quaternion.slerpQuaternions(A.extra[i].q, B.extra[i].q, kk);
  });
  fig.updateMatrixWorld(true);
  extra.forEach((o) => o.updateMatrixWorld(true));
}

// ---------------------------------------------------------------- smooth key paths
// C1 cubic Hermite through keys [[t, v0, v1, ...], ...] (Catmull-Rom tangents for uneven spacing, zero tangents at the
// two ends and at keys flagged { hold: true } in a 2nd form [[t, [v...], {hold}]]). Returns the value array at t.
export function hermite(keys, t) {
  const n = keys.length;
  const T = keys.map((k) => k[0]), Vv = keys.map((k) => k[1]), H = keys.map((k) => !!(k[2] && k[2].hold));
  if (t <= T[0]) return Vv[0].slice();
  if (t >= T[n - 1]) return Vv[n - 1].slice();
  let i = 0; while (t > T[i + 1]) i++;
  const tan = (j) => {
    if (j === 0 || j === n - 1 || H[j]) return Vv[j].map(() => 0);
    return Vv[j].map((_, c) => (Vv[j + 1][c] - Vv[j - 1][c]) / (T[j + 1] - T[j - 1]));
  };
  const h = T[i + 1] - T[i], u = (t - T[i]) / h;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const m0 = tan(i), m1 = tan(i + 1);
  return Vv[i].map((a, c) => h00 * a + h10 * h * m0[c] + h01 * Vv[i + 1][c] + h11 * h * m1[c]);
}
