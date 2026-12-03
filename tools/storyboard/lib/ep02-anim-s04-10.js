// Part 2 step 4: animation helpers for the S04 / S08 / S09 / S10 group. Own file, additive only: it imports anim.js,
// anim-g4.js and helpers-g4.js read-only and changes nothing they build. Every function is a pure function of the
// local time t (seconds), so any frame renders on its own.
//  - F(frame) -> local seconds; LEAD = 0.3 frame (events keyed a hair early so every motion-blur sub-frame sees them)
//  - gesture(t, tApex, opts): anticipation dip -> APEX ON tApex (1 + over) -> settle to `hold` (-> optional release)
//  - ring(t, t0): one-sided damped ring, FULL on its event frame (never past rest); rattle(): two-sided
//  - tremble(t, seed, hz): smooth 3D noise ~1 per axis (hands, beams); handheld(t, seed, hz): slow camera drift ~1
//  - look(t, t0, t1, opts): a sine-eased 0 -> 1 turn that can overshoot and LANDS dead still on t1
//  - hop(t, t0, t1): a 0 -> 1 -> 0 sine bump (a toy hop: the feet leave the floor while the figure turns)
//  - subframes(t, ranges): motion-blur sub-frames per output frame from [[f0, f1, n], ...]
//  - turnDir / aimAlong / restDir: rigid block arms driven by a world direction (blend rest -> aim, k may be < 0 or > 1,
//    so anticipation and overshoot rotate the arm about the same axis)
//  - screenGap / screenBox: on-screen checks (C2 "never touching": >= 55 px; punch-in crops)
import * as THREE from 'three';
import { clamp01, lerp, remap, EASE } from './anim.js';
import { wobble } from './anim-g4.js';
import { aimLimb } from './helpers-g4.js';

export { clamp01, lerp, remap, EASE, wobble };
export const F = (f, fps = 30) => f / fps;
export const LEAD = 0.3 / 30;
export const sine = (k) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(k));

// A gesture whose APEX (1 + over) lands exactly on tApex: an anticipation dip (-antic) over `pre` s, a fast rise over
// `rise` s, then a settle to `hold` over `settle` s; optionally released back to 0 over rel = [t0, t1].
export function gesture(t, tApex, { pre = 0.2, rise = 0.1, antic = 0.1, over = 0.05, settle = 0.2, hold = 1, rel = null, ease = EASE.out } = {}) {
  const t1 = tApex - rise, t0 = t1 - pre;
  let v;
  if (t <= t0) v = 0;
  else if (t <= t1) v = -antic * EASE.inOut(remap(t, t0, t1));
  else if (t <= tApex) v = lerp(-antic, 1 + over, ease(remap(t, t1, tApex)));
  else v = hold + (1 + over - hold) * (1 - EASE.inOut(clamp01((t - tApex) / settle)));
  if (rel) v *= 1 - EASE.inOut(remap(t, rel[0], rel[1]));
  return v;
}

// An impact: full displacement ON the event frame (keyed `lead` frames early), then a damped one-sided ring that never
// swings past rest: 0..amp.
export function ring(t, t0, { amp = 1, freq = 9, decay = 0.09, depth = 0.35, lead = 0.3, fps = 30, life = 10 } = {}) {
  const d = t - (t0 - lead / fps);
  if (d < 0 || d > decay * life) return 0;
  return amp * Math.exp(-d / decay) * ((1 - depth) + depth * Math.cos(2 * Math.PI * freq * d));
}
// Two-sided damped ring about rest, full on the event frame.
export function rattle(t, t0, { amp = 1, freq = 11, decay = 0.07, lead = 0.3, fps = 30 } = {}) {
  const d = t - (t0 - lead / fps);
  if (d < 0 || d > decay * 10) return 0;
  return amp * Math.exp(-d / decay) * Math.cos(2 * Math.PI * freq * d);
}

// Smooth 3D noise, amplitude ~1 per axis, centred on `hz` (incommensurate sines: no pops, any t).
export function tremble(t, seed = 0, hz = 8) {
  const w = 2 * Math.PI * hz;
  const n = (s) => 0.62 * Math.sin(t * w + s * 1.7) + 0.28 * Math.sin(t * w * 1.63 + s * 2.9) + 0.1 * Math.sin(t * w * 0.71 + s * 4.3);
  return new THREE.Vector3(n(seed), n(seed + 11), n(seed + 23));
}
// Slow handheld drift (0.5-0.9 Hz), amplitude ~1 per axis.
export function handheld(t, seed = 0, hz = 0.7) {
  const w = 2 * Math.PI * hz;
  return new THREE.Vector3(wobble(t, seed, w), wobble(t, seed + 5, w * 0.83), wobble(t, seed + 9, w * 0.61));
}

// A head turn 0 -> 1 between t0 and t1 with a sine ease. With over > 0 it swings `over` past the target at `at` of the
// way and comes back; either way it lands with zero velocity exactly on t1 (then 1 = dead still).
export function look(t, t0, t1, { over = 0, at = 0.78 } = {}) {
  if (t <= t0) return 0;
  if (t >= t1) return 1;
  const k = (t - t0) / (t1 - t0);
  if (over <= 0) return sine(k);
  return k < at ? (1 + over) * sine(k / at) : 1 + over * (1 - sine((k - at) / (1 - at)));
}
// A toy hop: 0 -> 1 -> 0 (sine bump) between t0 and t1.
export function hop(t, t0, t1) { return t <= t0 || t >= t1 ? 0 : Math.sin(Math.PI * (t - t0) / (t1 - t0)); }

// Motion-blur sub-frames for time t from [[fromFrame, toFrame, n], ...] (inclusive), else `def`.
export function subframes(t, ranges, fps = 30, def = 1) {
  const f = Math.round(t * fps + 1e-6);
  for (const [a, b, n] of ranges) if (f >= a && f <= b) return n;
  return def;
}

// ---------------------------------------------------------------- rigid arms driven by directions
const DOWN = new THREE.Vector3(0, -1, 0);
// rotate unit vector a toward unit vector b by k times the angle between them (k < 0 rotates away: anticipation;
// k > 1 rotates past: overshoot)
export function turnDir(a, b, k) {
  const ax = new THREE.Vector3().crossVectors(a, b);
  const s = ax.length(), c = a.dot(b);
  if (s < 1e-6) return a.clone();
  ax.divideScalar(s);
  return a.clone().applyAxisAngle(ax, Math.atan2(s, c) * k).normalize();
}
// the world direction a limb hangs along when its local rotation is `rot` (Euler xyz), its parent as it is now
export function restDir(limb, rot) {
  limb.parent.updateWorldMatrix(true, false);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot));
  const pq = new THREE.Quaternion(); limb.parent.getWorldQuaternion(pq);
  return DOWN.clone().applyQuaternion(q).applyQuaternion(pq).normalize();
}
// aim a limb along a world direction (its pivot stays put)
export function aimAlong(limb, dir, twist = 0) {
  limb.parent.updateWorldMatrix(true, false);
  const p = new THREE.Vector3(); limb.getWorldPosition(p);
  aimLimb(limb, p.addScaledVector(dir, 10), twist);
}
// world direction from a limb's pivot to a point
export function dirTo(limb, pt) {
  limb.parent.updateWorldMatrix(true, false);
  const p = new THREE.Vector3(); limb.getWorldPosition(p);
  return pt.clone().sub(p).normalize();
}

// ---------------------------------------------------------------- on-screen checks
function meshPoints(camera, W, H, roots, n) {
  const out = [], q = new THREE.Vector3();
  for (const r of roots) r.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
    if (!vis) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    for (let ax = 0; ax < 3; ax++) for (const side of [0, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u = i / (n - 1), v = j / (n - 1), c = [0, 0, 0];
      const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3;
      c[ax] = side; c[a1] = u; c[a2] = v;
      q.set(lerp(b.min.x, b.max.x, c[0]), lerp(b.min.y, b.max.y, c[1]), lerp(b.min.z, b.max.z, c[2])).applyMatrix4(o.matrixWorld).project(camera);
      out.push([(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]);
    }
  });
  return out;
}
// smallest pixel distance on screen between two sets of meshes (box-surface samples), 0 when they overlap
export function screenGap(camera, W, H, rootsA, rootsB, n = 5) {
  camera.updateMatrixWorld(true);
  const A = meshPoints(camera, W, H, rootsA, n), B = meshPoints(camera, W, H, rootsB, n);
  let best = Infinity;
  for (const [ax, ay] of A) for (const [bx, by] of B) { const d = Math.hypot(ax - bx, ay - by); if (d < best) best = d; }
  return best;
}
// on-screen bounding box [x0, y0, x1, y1] (px) of a set of meshes
export function screenBox(camera, W, H, roots, n = 3) {
  camera.updateMatrixWorld(true);
  const P = meshPoints(camera, W, H, roots, n);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1].map((v) => Math.round(v));
}
export function toPx(camera, W, H, p) { camera.updateMatrixWorld(true); const q = p.clone().project(camera); return [Math.round((q.x + 1) / 2 * W), Math.round((1 - q.y) / 2 * H)]; }
