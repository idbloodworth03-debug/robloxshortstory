// Part 2 step 4 (group 2: S04 / S08 / S09 / S10) fix-pass helpers. Own file, additive only: it imports anim.js and
// anim-g4.js read-only and changes nothing they build. Every function is a pure function of local time t (seconds).
//  - impactDust(scene, t0, n, opts): dust shaken off by a hit, FULLY OUT on the event frame: every speck is born at t0
//    (keyed 0.3 frame early by the caller) at full opacity, with a burst velocity (drag-damped) so it is already off
//    the ledge on the event frame, then falls toward a slow terminal velocity, sways and fades. Returns update(t).
//  - squashBump(t, tHits, opts): a soft cushion's dent under a pat: full on each contact (keyed early), springs back
//    with a small damped bounce; `hold` keeps a little of it after the last pat (the palm stays on). 0..1 (+ bounce).
//  - patLift(t, contacts, opts): a hand's lift between pats: 0 on each contact frame, an ease-out lift to 1 over
//    `up` s right after a contact, an ease-in drop back onto the next contact. 0..1.
import * as THREE from 'three';
import { clamp01, lerp, remap, EASE } from './anim.js';
import { specks } from './anim-g4.js';

// 32-bit integer PRNG (mulberry32): no float LCG cycles
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function impactDust(scene, t0, n, { box = [[-1, 1], [7, 7.3], [-0.1, 0.1]], color = 0xd8d2c4, opacity = 0.9, size = [0.04, 0.07],
  burst = [-2.2, 0.6, 0], spread = 1.4, drag = 9, vt = 0.55, sway = 0.06, life = [1.1, 1.9], camera, H = 1920, seed = 7, light = () => 1, additive = true } = {}) {
  const p = specks(scene, n, { color, opacity, camera, H, additive });
  const r = mulberry32(seed), P = [];
  for (let i = 0; i < n; i++) {
    const k = 0.45 + r() * 0.9;
    P.push({ x: lerp(box[0][0], box[0][1], r()), y: lerp(box[1][0], box[1][1], r()), z: lerp(box[2][0], box[2][1], r()),
      vx: burst[0] * k + (r() - 0.5) * spread * 0.5, vy: burst[1] * k + (r() - 0.5) * spread, vz: burst[2] * k + (r() - 0.5) * spread,
      vt: vt * (0.6 + r() * 0.8), life: life[0] + r() * (life[1] - life[0]), s: size[0] + Math.pow(r(), 2) * (size[1] - size[0]),
      o: 0.75 + r() * 0.25, ph: r() * 6.28, f: 0.6 + r() * 1.2 });
  }
  return (t) => {
    P.forEach((q, i) => {
      const d = t - t0;
      if (d < 0 || d > q.life) { p.set(i, 0, -50, 0, 0, 0.001); return; }
      const e = (1 - Math.exp(-drag * d)) / drag; // burst displacement per unit velocity
      const fall = q.vt * Math.max(0, d - 0.05) + 0.5 * 2.2 * Math.min(d, 0.05) ** 2;
      const sw = sway * Math.sin(q.ph + d * q.f * 2.4) * Math.min(1, d * 2);
      const x = q.x + q.vx * e, y = q.y + q.vy * e - fall, z = q.z + q.vz * e + sw;
      const a = q.o * Math.min(1, d / 0.004) * Math.pow(1 - d / q.life, 1.3);
      p.set(i, x, Math.max(0.01, y), z, y > 0.02 ? a * light(x, y, z) : 0, q.s);
    });
    p.commit();
  };
}

export function squashBump(t, tHits, { lead = 0.3 / 30, decay = 0.07, freq = 8, depth = 0.35, hold = 0 } = {}) {
  let v = 0;
  tHits.forEach((th, i) => {
    const d = t - (th - lead);
    if (d < 0) return;
    const last = i === tHits.length - 1;
    const next = last ? Infinity : tHits[i + 1] - lead;
    if (t >= next) return; // the next contact takes over
    const ringv = Math.exp(-d / decay) * ((1 - depth) + depth * Math.cos(2 * Math.PI * freq * d));
    v = last ? hold + (1 - hold) * ringv : ringv;
  });
  return v;
}

export function patLift(t, contacts, { lead = 0.3 / 30, up = 0.1, dwell = 0.05, hover = 1 } = {}) {
  // before the first contact: hovering at `hover` and dropping onto it over `up` s (ease-in: it lands fast); after each
  // contact the palm stays down for `dwell` s (so the contact frame is sharp), lifts over `up` s (ease-out) and drops
  // (ease-in) onto the next contact
  const c = contacts.map((c0) => c0 - lead);
  if (t < c[0]) return hover * (1 - EASE.in(remap(t, c[0] - up, c[0])));
  for (let i = 0; i < c.length - 1; i++) {
    if (t >= c[i] && t < c[i + 1]) {
      const a = c[i] + dwell, mid = a + up;
      if (t < a) return 0;
      if (t < mid) return EASE.out(remap(t, a, mid));
      return 1 - EASE.in(remap(t, mid, c[i + 1]));
    }
  }
  return 0;
}

export { clamp01, lerp, remap, EASE, THREE };
