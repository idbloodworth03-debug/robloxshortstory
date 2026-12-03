// Part 2 step 4: animation helpers for the OPEN-closet shots (S01, S02, S03, S05, S06, S07). Own file, additive only:
// it imports anim.js / anim-g4.js / helpers-g4.js read-only and changes nothing they build. Every function is a pure
// function of the local time t (seconds), so any frame renders on its own.
//  - F(frame): a frame's local time; at(f, fps)
//  - ring(t, t0): an impact that is FULL on its event frame (keyed 0.3 frame early) and rings one-sided (never past rest)
//  - gesture(t, tApex): anticipation dip -> apex ON tApex with an overshoot -> settle to a hold value (-> release)
//  - tremble(t, seed, hz): smooth 3D noise at 6-12 Hz (hands, phones, beams), amplitude 1
//  - flingCurve(k): accelerate (pulled) then coast to a stop: a flung door
//  - subframes(t, ranges, fps): motion-blur sub-frames from [[f0, f1, n], ...] (else 1)
//  - Footwork: legs that keep planted feet pinned while the root moves (aimLimb on the leg pivots)
import * as THREE from 'three';
import { clamp01, lerp, remap, EASE } from './anim.js';
import { wobble, specks, rng } from './anim-g4.js';
import { aimLimb, handPos } from './helpers-g4.js';

export const F = (f, fps = 30) => f / fps;

// An impact: full displacement ON the event frame (keyed `lead` frames early so every motion-blur sub-frame of the
// event frame sees it), then a damped one-sided ring (7-13 Hz) that never swings past rest: 0..amp.
export function ring(t, t0, { amp = 1, freq = 9, decay = 0.11, depth = 0.35, lead = 0.3, fps = 30, life = 10 } = {}) {
  const d = t - (t0 - lead / fps);
  if (d < 0 || d > decay * life) return 0;
  return amp * Math.exp(-d / decay) * ((1 - depth) + depth * Math.cos(2 * Math.PI * freq * d));
}
// A two-sided damped ring (rattles about rest), full on the event frame.
export function rattle(t, t0, { amp = 1, freq = 11, decay = 0.07, lead = 0.3, fps = 30 } = {}) {
  const d = t - (t0 - lead / fps);
  if (d < 0 || d > decay * 10) return 0;
  return amp * Math.exp(-d / decay) * Math.cos(2 * Math.PI * freq * d);
}

// A gesture whose APEX lands exactly on tApex: a small anticipation dip (-antic) `pre` s before, a fast rise to
// 1 + over at tApex, then a settle to `hold` over `settle` s; optionally released back to 0 over [rel0, rel1].
export function gesture(t, tApex, { pre = 0.2, rise = 0.12, antic = 0.12, over = 0.06, settle = 0.25, hold = 1, rel = null, ease = EASE.out } = {}) {
  const t0 = tApex - rise - pre, t1 = tApex - rise;
  let v;
  if (t <= t0) v = 0;
  else if (t <= t1) v = -antic * EASE.inOut(remap(t, t0, t1));
  else if (t <= tApex) v = lerp(-antic, 1 + over, ease(remap(t, t1, tApex)));
  else {
    const d = t - tApex;
    const k = clamp01(d / settle);
    v = hold + (1 + over - hold) * (1 - EASE.inOut(k));
  }
  if (rel) v *= 1 - EASE.inOut(remap(t, rel[0], rel[1]));
  return v;
}

// Smooth 3D noise, amplitude ~1 per axis, centred on `hz` (sum of incommensurate sines: no pops, any t).
export function tremble(t, seed = 0, hz = 8) {
  const w = 2 * Math.PI * hz;
  const n = (s) => 0.62 * Math.sin(t * w * 1.0 + s * 1.7) + 0.28 * Math.sin(t * w * 1.63 + s * 2.9) + 0.1 * Math.sin(t * w * 0.71 + s * 4.3);
  return new THREE.Vector3(n(seed), n(seed + 11), n(seed + 23));
}
// Slow handheld-style drift (0.5-0.9 Hz), amplitude ~1.
export function drift(t, seed = 0, hz = 0.7) { return new THREE.Vector3(wobble(t, seed, 2 * Math.PI * hz), wobble(t, seed + 5, 2 * Math.PI * hz * 0.83), wobble(t, seed + 9, 2 * Math.PI * hz * 0.61)); }

// Pulled (accelerating over the first `a` of the move), then coasting to a stop: C1, 0 -> 1.
export function flingCurve(k, a = 0.25) {
  k = clamp01(k);
  return k < a ? (k * k) / a : 1 - ((1 - k) * (1 - k)) / (1 - a); // C1 at k = a (both give a, slope 2)
}

// Overshoot-and-settle tail after a move ends at t1 (value 1 + over at t1, then a damped cosine back to 1).
export function settleTail(t, t1, { over = 0.04, settle = 0.25 } = {}) {
  const d = t - t1;
  if (d <= 0) return 1;
  return 1 + over * Math.exp(-d / (settle * 0.45)) * Math.cos(Math.PI * d / settle * 0.9);
}

// Motion-blur sub-frames for time t from [[fromFrame, toFrame, n], ...] (inclusive), else `def`.
export function subframes(t, ranges, fps = 30, def = 1) {
  const f = Math.round(t * fps + 1e-6);
  for (const [a, b, n] of ranges) if (f >= a && f <= b) return n;
  return def;
}

// ---------------------------------------------------------------- footwork
// Rigid block legs on hip pivots. A foot is "planted" at a world point (its block's sole centre, y 0); while planted,
// the leg is aimed at it every frame, so it stays pinned while the hips move; between plants it travels on an eased
// arc (lift). The root is lowered so the longer of the two planted legs still reaches the floor (no floating foot).
// plan = { L: [[tLift0, tLand0, footPosAfter], ...], R: [...] }, start = { L: Vector3, R: Vector3 }.
export function footAt(t, start, steps, lift = 0.35) {
  let p = start.clone();
  for (const [t0, t1, to] of steps) {
    if (t <= t0) return p;
    if (t < t1) {
      const k = EASE.inOut(remap(t, t0, t1));
      const q = p.clone().lerp(to, k); q.y += lift * Math.sin(Math.PI * remap(t, t0, t1));
      return q;
    }
    p = to.clone();
  }
  return p;
}
// Aim a leg so its sole sits on `foot` (world). Returns the vertical excess (hip-to-foot distance minus leg length):
// > 0 means the leg is too short to reach (lower the root by that much).
export function plantLeg(leg, foot, legLen, twist = 0) {
  const hip = new THREE.Vector3(); leg.getWorldPosition(hip);
  const target = foot.clone();
  aimLimb(leg, target, twist);
  return hip.distanceTo(target) - legLen;
}
// The world sole position of a leg (bottom of the block).
export function solePos(leg) { return handPos(leg, 0.0); }

export { clamp01, lerp, remap, EASE, wobble };

// ---------------------------------------------------------------- particles
// A puff of plaster dust knocked out of a crack ring at t0 (an impact: the specks are out ON the event frame): specks
// start on a ring (radius r0..r1 around `center`, in the plane normal to `normal`), burst out along `normal` and
// radially, then sink and fade. brightness = light(x, y, z) (keep a floor so they read outside the beam).
export function ringPuff(scene, t0, n, { center, normal = new THREE.Vector3(-1, 0, 0), r0 = 0.1, r1 = 0.2, out = 0.22, radial = 0.12, fall = 0.18,
  drag = 4.5, life = [0.7, 1.4], size = [0.004, 0.011], color = 0xe9e3d6, opacity = 0.9, H = 1920, seed = 3, light = () => 1, lead = 0.3, fps = 30 } = {}) {
  const p = specks(scene, n, { color, opacity, H, additive: true });
  const r = rng(seed); const P = [];
  const nrm = normal.clone().normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(nrm); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize();
  const v = nrm.clone().cross(u).normalize();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, rr = lerp(r0, r1, r());
    P.push({ a, rr, o: 0.4 + r() * 0.9, rad: 0.3 + r() * 0.9, life: lerp(life[0], life[1], r()), s: size[0] + Math.pow(r(), 2) * (size[1] - size[0]), ph: r() * 6.28, fl: 0.6 + r() * 0.8 });
  }
  const q = new THREE.Vector3();
  return (t) => {
    P.forEach((s, i) => {
      const d = t - (t0 - lead / fps);
      if (d < 0 || d > s.life) { p.set(i, 0, -50, 0, 0, 0.001); return; }
      const e = (1 - Math.exp(-drag * d)) / drag; // decelerating burst
      const rad = s.rr + radial * s.rad * e * drag * 0.25;
      q.copy(center).addScaledVector(u, Math.cos(s.a) * rad).addScaledVector(v, Math.sin(s.a) * rad).addScaledVector(nrm, out * s.o * e * drag * 0.25);
      q.y -= fall * s.fl * d * d * 1.2 + 0.02 * Math.sin(s.ph + d * 5) * d;
      const a = Math.min(1, d / 0.03 + 0.6) * Math.pow(1 - d / s.life, 1.4);
      p.set(i, q.x, q.y, q.z, a * light(q.x, q.y, q.z), s.s);
    });
    p.commit();
  };
}

// ---------------------------------------------------------------- C2 check: on-screen gap between two sets of meshes
// Samples every mesh's local bounding box (a 5x5 grid on each of its 6 faces), projects the points and returns the
// smallest pixel distance between set A and set B (0 when they overlap on screen). Used with params.gap for the "hands
// never touch" rule (>= 55 px at 1080x1920).
export function screenGap(camera, W, H, rootsA, rootsB, n = 5) {
  const pts = (roots) => {
    const out = [];
    const q = new THREE.Vector3();
    for (const r of roots) r.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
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
  };
  const A = pts(rootsA), B = pts(rootsB);
  let best = Infinity;
  for (const [ax, ay] of A) for (const [bx, by] of B) { const d = Math.hypot(ax - bx, ay - by); if (d < best) { best = d; screenGap.last = [ax, ay, bx, by]; } }
  return best;
}

// Screen bounding box [x0, y0, x1, y1] (pixels of a W x H frame) of every visible mesh under `roots` (corner samples of
// each mesh's local bounding box). Used by params.report to keep hands and arms out of the caption band (F1).
export function screenBox(camera, W, H, roots) {
  const q = new THREE.Vector3(); const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of roots) r.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox;
    for (let i = 0; i < 8; i++) {
      q.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld).project(camera);
      const x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * H;
      b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
    }
  });
  return b.map((v) => Math.round(v));
}

// Per-mesh screen boxes (same sampling as screenBox), for finding which block of a limb dips into a band.
export function meshBoxes(camera, W, H, root) {
  const out = [];
  root.traverse((o) => { if (o.isMesh && o.visible) out.push(screenBox(camera, W, H, [{ traverse: (f) => f(o) }])); });
  return out;
}
