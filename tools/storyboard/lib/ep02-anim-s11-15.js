// Animation helpers for Part 2's barricade shots S11, S12, S13, S15 (B17-B22). Own file, additive only: it imports
// anim.js read-only and changes nothing any other file builds, so Part 1 and the other Part 2 scenes render
// identically. Every function is a pure function of the local time t (seconds).
//  - F(frame): a local frame's time; frameAt(t): the output frame a (sub-)frame time belongs to (sub-frame safe)
//  - rig bases: rigBase(fig) stores the rest offsets of torso, head and arms; resetRig() puts them back each frame
//  - lift(fig, base, dy): the whole upper body (torso, head, arms) up by dy (a drawn breath, a stiffen)
//  - seatedBreath(fig, base, t, opts): breathing for a SEATED toy figure (the chest rises, the legs stay on the cushion)
//  - breathPhase(t, keys): the breathing phase for a breath rate that changes over time (keys [[t, rate s], ...])
//  - tremble(t, seed, hz): smooth noise in about [-1, 1] at ~hz (hands, phones: fear)
//  - pulse(t, frames): soft light pulses peaking ON their event frames (the ringback)
//  - kick(t, f): an impact keyed `lead` frames early, FULL displacement on the event frame, then a damped ring
//  - shiver(t, f): a light shiver: full on the event frame, ringing fast and dying in ~0.25 s
//  - reach / sineTurn: eased 0 -> 1 moves whose overshoot peaks ON t1, then settles (gestures, head turns)
//  - bump(t, t0, t1, t2): 0 -> 1 (at t1) -> 0 (anticipations)
//  - keys(t, [[t, v, ease], ...]): piecewise eased curve (anim.js track)
import { clamp01, lerp, remap, EASE, track } from './anim.js';

export const FPS = 30;
export const F = (f, fps = FPS) => f / fps;
export const frameAt = (t, fps = FPS) => Math.round(t * fps + 1e-6);

export function rigBase(fig) {
  const r = fig.userData.rig;
  return { torso: r.torso.position.clone(), head: r.head.position.clone(), armL: r.armL.position.clone(), armR: r.armR.position.clone() };
}
export function resetRig(fig, base) {
  const r = fig.userData.rig;
  r.torso.position.copy(base.torso); r.head.position.copy(base.head); r.armL.position.copy(base.armL); r.armR.position.copy(base.armR);
}
export function lift(fig, base, dy, { shoulders = 0 } = {}) {
  const r = fig.userData.rig;
  r.torso.position.y = base.torso.y + dy; r.head.position.y = base.head.y + dy;
  r.armL.position.y = base.armL.y + dy + shoulders; r.armR.position.y = base.armR.y + dy + shoulders;
}
// Breathing phase (radians) for a rate (seconds per breath) that eases linearly between keys [[t, rate], ...].
// Exact integral of 2*pi / rate(t), so the phase never jumps when the rate changes.
export function breathPhase(t, ks) {
  let ph = 0, tp = 0, rp = ks[0][1];
  const seg = (a, b, ra, rb) => (Math.abs(rb - ra) < 1e-9 ? (b - a) / ra : (b - a) / (rb - ra) * Math.log(rb / ra));
  for (const [tk, rk] of ks) {
    if (t <= tk) { const r = rp + (rk - rp) * clamp01((t - tp) / Math.max(1e-9, tk - tp)); ph += seg(tp, t, rp, tp === tk ? rp : r); return 2 * Math.PI * ph; }
    ph += seg(tp, tk, rp, rk); tp = tk; rp = rk;
  }
  return 2 * Math.PI * (ph + (t - tp) / rp);
}
// Breathing for a seated figure (VIDEO_RULES C3: a 0.022-0.025 bob and a ~0.02 rad nod on a 3.0-3.4 s cycle when
// calm; fear: a 1.15-1.6 s cycle at ~1.3x). phase: radians (breathPhase) or omitted (then t / rate). Adds to the
// head's rotation (call after the head pose is set). Returns the chest rise (units).
export function seatedBreath(fig, base, t, { amt = 1, rate = 3.2, seed = 0, shoulders = 0.4, phase = null, extra = 0 } = {}) {
  const r = fig.userData.rig;
  const ph = (phase ?? t * 2 * Math.PI / rate) + seed;
  const b = Math.sin(ph);
  const dy = 0.024 * amt * (0.5 + 0.5 * b);
  lift(fig, base, dy + extra, { shoulders: shoulders * dy });
  r.head.rotation.x += 0.018 * amt * Math.sin(ph + 0.6);
  return dy;
}
// Smooth organic noise (sum of incommensurate sines), about [-1, 1], at roughly `hz`.
export function tremble(t, seed = 0, hz = 9) {
  const w = 2 * Math.PI * hz;
  return 0.55 * Math.sin(t * w + seed * 1.7) + 0.3 * Math.sin(t * w * 1.73 + seed * 3.1) + 0.15 * Math.sin(t * w * 0.61 + seed * 0.7);
}
// Soft pulses ON event frames: 0 before, rising over `attack` frames to 1 on the event frame, then exp(-d/decay).
export function pulse(t, frames, { attack = 1, decay = 0.3, fps = FPS } = {}) {
  let v = 0;
  for (const f of frames) {
    const te = f / fps, d = t - te;
    if (d < -attack / fps) continue;
    v += d < 0 ? EASE.smooth(1 + d * fps / attack) : Math.exp(-d / decay);
  }
  return v;
}
// An impact (C4): keyed `lead` frames early, it rises to FULL displacement on the event frame, then rings
// (freq Hz, decay s) down to `hold`.
export function kick(t, f, { lead = 0.35, freq = 9, decay = 0.065, hold = 0, fps = FPS } = {}) {
  const t0 = (f - lead) / fps, te = f / fps;
  if (t <= t0) return 0;
  if (t < te) return EASE.out((t - t0) / (te - t0));
  const d = t - te;
  return hold + (1 - hold) * Math.exp(-d / decay) * Math.cos(2 * Math.PI * freq * d);
}
// A light shiver on frame f: full (+1) on the event frame, ringing at `freq` and gone in ~4 x decay.
export function shiver(t, f, { lead = 0.35, freq = 13, decay = 0.07, fps = FPS } = {}) {
  const d = t - (f - lead) / fps;
  if (d < 0 || d > decay * 6) return 0;
  return Math.exp(-d / decay) * Math.cos(2 * Math.PI * freq * d);
}
// Eased 0 -> 1 between t0 and t1, the overshoot (`over`) peaking ON t1, settling over `settle` s.
export function reach(t, t0, t1, { over = 0.05, settle = 0.2, ease = EASE.out } = {}) {
  if (t <= t0) return 0;
  if (t < t1) { const u = remap(t, t0, t1); return ease(u) + over * Math.sin(Math.PI / 2 * u) ** 6; }
  const d = t - t1;
  return 1 + over * Math.exp(-d / (settle * 0.4)) * Math.cos(Math.PI * d / (settle * 1.1));
}
export const sine = (k) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(k));
export function sineTurn(t, t0, t1, { over = 0.08, settle = 0.25 } = {}) { return reach(t, t0, t1, { over, settle, ease: sine }); }
// 0 before t0, eased up to 1 at t1, eased back to 0 at t2.
export function bump(t, t0, t1, t2) { return EASE.inOut(remap(t, t0, t1)) * (1 - EASE.inOut(remap(t, t1, t2))); }
export const keys = (t, ks) => track(ks, t);
export const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : lerp(a, b, k));
export { clamp01, lerp, remap, EASE };
