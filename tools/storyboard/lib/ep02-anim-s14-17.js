// Animation helpers for Part 2's barricade-couch shots S14, S16, S17 (B21-B27, the end of the episode). Own file,
// additive only: it imports anim.js / anim-g4.js read-only and changes nothing they build, so Part 1 and the other
// Part 2 scenes render identically. Every function is a pure function of the local time t (seconds).
//  - F(frame): a frame's local time; ON(t, f): has frame f been reached (sub-frame safe, keyed `lead` frames early)
//  - rig bases: rigBase(fig) stores the rest offsets of torso, head and arms; resetRig() puts them back each frame
//  - seatedBreath(fig, base, t, opts): breathing for a SEATED toy figure: the chest (torso, head, both arms) rises on
//    the inhale while the legs stay on the cushion, the head nods a hair
//  - lift(fig, base, dy): the whole upper body (torso, head, arms) up by dy (a drawn breath, a startle)
//  - tremble(t, seed, hz): smooth noise in about [-1, 1] at ~hz (hands, phones: fear)
//  - pulse(t, times, opts): soft light pulses (a ringing phone) peaking ON their event frames
//  - kick(t, f, opts): an impact keyed `lead` frames early: a 0.35-frame rise to FULL displacement on the event
//    frame, then a damped ring (freq, decay) settling to `hold` (a startle keeps ~35 % of its pose)
//  - reach(t, f0, f1, opts): an eased 0 -> 1 move with a soft overshoot that settles (gestures)
//  - sineTurn(t, t0, t1, opts): a head turn: sine ease with ~3 degrees of overshoot that settles
import { clamp01, lerp, remap, EASE } from './anim.js';

export const FPS = 30;
export const F = (f, fps = FPS) => f / fps;
// frame index reached at t (motion-blur sub-frames of frame f, within +-0.25 frame, all count as f)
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
// Breathing for a seated figure (VIDEO_RULES C3: a 0.022-0.025 bob and a ~0.02 rad nod on a 3.0-3.4 s cycle when
// calm; fear: a 1.15-1.6 s cycle at ~1.3x). Adds to the head's rotation (call after the head pose is set).
// Returns the chest rise (units) so the caller can move what the hands hold.
export function seatedBreath(fig, base, t, { amt = 1, rate = 3.2, seed = 0, shoulders = 0.4 } = {}) {
  const r = fig.userData.rig;
  const b = Math.sin(t * 2 * Math.PI / rate + seed);
  const dy = 0.024 * amt * (0.5 + 0.5 * b);
  lift(fig, base, dy, { shoulders: shoulders * dy });
  r.head.rotation.x += 0.018 * amt * Math.sin(t * 2 * Math.PI / rate + seed + 0.6);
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
// An impact (C4): keyed `lead` frames early, it rises to FULL displacement on the event frame (the first sub-frames of
// that frame catch the end of the rise, so it carries a short smear), then rings (freq Hz, decay s) down to `hold`.
export function kick(t, f, { lead = 0.35, freq = 9, decay = 0.065, hold = 0, fps = FPS } = {}) {
  const t0 = (f - lead) / fps, te = f / fps;
  if (t <= t0) return 0;
  if (t < te) return EASE.out((t - t0) / (te - t0));
  const d = t - te;
  return hold + (1 - hold) * Math.exp(-d / decay) * Math.cos(2 * Math.PI * freq * d);
}
// Eased 0 -> 1 between t0 and t1, overshooting by `over` near the end and settling over `settle` s (gestures, leans).
export function reach(t, t0, t1, { over = 0.05, settle = 0.2, ease = EASE.out } = {}) {
  if (t <= t0) return 0;
  if (t < t1) { const u = remap(t, t0, t1); return ease(u) + over * Math.sin(Math.PI / 2 * u) ** 6; }
  const d = t - t1;
  return 1 + over * Math.exp(-d / (settle * 0.4)) * Math.cos(Math.PI * d / (settle * 1.1));
}
// A head turn (C3: 1.1-1.45 s, sine ease, ~3 degrees of overshoot). Returns 0 -> 1 (+over, settling).
export const sine = (k) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(k));
export function sineTurn(t, t0, t1, { over = 0.08, settle = 0.25 } = {}) {
  return reach(t, t0, t1, { over, settle, ease: sine });
}
export const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : lerp(a, b, k));
export { clamp01, lerp, remap, EASE };
