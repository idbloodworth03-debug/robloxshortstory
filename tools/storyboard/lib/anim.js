// Animation toolkit for tools/storyboard/animate.js scenes: easing, keyframe tracks, pose blending, idle breathing,
// blinks, walk/run cycles locked to foot-contact times, door jolts, camera shake/handheld drift, light flicker.
// Every function is a pure function of time t (seconds, local to the segment), so any frame can be rendered alone.
import * as THREE from 'three';
import { pose, setFace } from './figures.js';

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const remap = (t, t0, t1) => clamp01((t - t0) / Math.max(1e-6, t1 - t0)); // 0 before t0, 1 after t1
export const EASE = {
  linear: (k) => k,
  smooth: (k) => k * k * (3 - 2 * k),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  in: (k) => k * k * k,
  backOut: (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }, // slight overshoot
  snap: (k) => 1 - Math.pow(1 - k, 6), // very fast start, soft landing (cartoon snaps)
};

// track([[t0, v0], [t1, v1, 'inOut'], ...], t): piecewise eased interpolation. v may be a number or an array.
// The ease named on a key shapes the move INTO that key. Before the first key -> v0, after the last -> vLast.
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [ta, va] = keys[i - 1], [tb, vb, e = 'inOut'] = keys[i];
    if (t <= tb) {
      const k = (typeof e === 'function' ? e : EASE[e])(remap(t, ta, tb));
      return Array.isArray(va) ? va.map((x, j) => lerp(x, vb[j], k)) : lerp(va, vb, k);
    }
  }
  return keys[keys.length - 1][1];
}

// poseAt(fig, t, [{t, armL:[x,y,z], armR, legL, legR, head, body, ease}, ...]): blends rig rotations between poses.
// Parts missing from a pose keep the previous pose's value (start from all zeros).
export function poseAt(fig, t, poses) {
  const parts = ['armL', 'armR', 'legL', 'legR', 'head', 'body'];
  const full = []; let prev = Object.fromEntries(parts.map((p) => [p, [0, 0, 0]]));
  for (const p of poses) { prev = { ...prev, ...Object.fromEntries(parts.filter((k) => p[k]).map((k) => [k, [p[k][0] || 0, p[k][1] || 0, p[k][2] || 0]])) }; full.push({ t: p.t, ease: p.ease, ...prev }); }
  const out = {};
  for (const k of parts) out[k] = track(full.map((p) => [p.t, p[k], p.ease]), t);
  return pose(fig, out);
}

// Small idle life: breathing (torso/head bob) and a slow weight shift. Call AFTER pose()/poseAt() each frame.
export function breathe(fig, t, amt = 1, seed = 0) {
  const r = fig.userData.rig; if (!r) return fig;
  const b = Math.sin(t * 2 * Math.PI / 3.4 + seed);
  r.body.position.y = (r.body.userData.baseY ??= r.body.position.y) + 0.025 * amt * b;
  r.head.rotation.x += 0.02 * amt * Math.sin(t * 2 * Math.PI / 3.4 + seed + 0.6);
  r.head.rotation.z += 0.012 * amt * Math.sin(t * 2 * Math.PI / 5.1 + seed * 2);
  return fig;
}

// Blinks: eyes closed for `dur` s at each time in `times`. Pass the open face and its blink variant (FACE_VARIANTS).
export function blink(fig, t, times, openFace, closedFace, dur = 0.11) {
  return setFace(fig, times.some((b) => t >= b && t < b + dur) ? closedFace : openFace);
}

// Walk/run cycle whose foot contacts land EXACTLY on `contacts` (seconds; alternating feet, first = right foot).
// Sets legs/arms swing on the rig; returns {phase, progress} where progress counts steps (fractional) for root travel.
export function stride(fig, t, contacts, { leg = 0.7, arm = 0.8, bounce = 0.18, lean = 0.12 } = {}) {
  const r = fig.userData.rig;
  let i = contacts.findIndex((c) => c > t);
  if (i === -1) i = contacts.length;
  const c0 = i > 0 ? contacts[i - 1] : contacts[0] - (contacts[1] - contacts[0]);
  const c1 = i < contacts.length ? contacts[i] : c0 + (contacts[contacts.length - 1] - contacts[contacts.length - 2]);
  const k = clamp01((t - c0) / (c1 - c0));
  const progress = i - 1 + k;               // steps taken
  const ph = (progress % 2 + 2) % 2;        // 0..2: right-contact -> left-contact -> right-contact
  const swing = Math.cos(ph * Math.PI);     // +1 at a right contact (right foot forward), -1 at a left contact
  const set = (o, x) => { if (o) o.rotation.set(x, 0, 0); };
  set(r.legR, -leg * swing); set(r.legL, leg * swing);       // negative x = forward
  set(r.armR, arm * swing * 0.9); set(r.armL, -arm * swing * 0.9);
  r.body.rotation.x = lean;
  r.body.position.y = (r.body.userData.baseY ??= r.body.position.y) + bounce * Math.abs(Math.sin(ph * Math.PI));
  return { phase: ph, progress };
}

// Damped jolt for impacts (door hit by a knock, closet slats, bodies landing). Returns an offset in [-amp, amp].
export function jolt(t, times, { amp = 1, freq = 22, decay = 0.09 } = {}) {
  let v = 0;
  for (const e of times) { const d = t - e; if (d >= 0 && d < decay * 8) v += amp * Math.sin(d * freq * 2 * Math.PI) * Math.exp(-d / decay); }
  return v;
}

// Camera shake (impacts) + handheld drift (tension). Returns a THREE.Vector3 offset to ADD to a base camera position.
export function shake(t, times, amp = 0.08, decay = 0.12) {
  return new THREE.Vector3(jolt(t, times, { amp, freq: 17, decay }), jolt(t, times, { amp: amp * 0.8, freq: 23, decay }), 0);
}
export function handheld(t, amp = 0.03, speed = 1, seed = 0) {
  const n = (f, p) => Math.sin(t * speed * f + p + seed) * 0.6 + Math.sin(t * speed * f * 2.31 + p * 1.7 + seed) * 0.4;
  return new THREE.Vector3(amp * n(1.3, 0.2), amp * n(1.1, 1.9), amp * 0.5 * n(0.7, 3.1));
}

// Light flicker multiplier around 1 (fluorescent buzz / candle-ish); depth 0..1.
export function flicker(t, depth = 0.15, seed = 1) {
  const s = Math.sin(t * 37 + seed) * Math.sin(t * 23.3 + seed * 2) * Math.sin(t * 61.7 + seed * 3);
  return 1 - depth * Math.max(0, s);
}

// Helper to find a named camera base once: const base = camera.position.clone(); each frame:
//   camera.position.copy(base).add(shake(t, [0.3, 0.85])).add(handheld(t)); camera.lookAt(target)
