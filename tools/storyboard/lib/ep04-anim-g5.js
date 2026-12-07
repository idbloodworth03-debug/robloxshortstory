// Part 4 ("Never Dark") step 4, group G5 (setups S14, S15; segments S14a, S14b, S15 of ep04/edit/timeline.json): the
// motion helpers for those two shot modules. Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE
// ONLY: it imports the shared libs read-only and changes nothing they build. Every function is a pure function of time,
// so any frame renders alone. The monster is never in these setups (never in the laundromat, never on the street):
// nothing here builds or poses it.
//   SEGS_G5 / segOfG5(params, shot)   the G5 segments (frame0, frames, episode time of frame 0, beat offset) and which one
//                                     a module plays (render_timeline.py passes { segment, seg, dur, fps }; still mode
//                                     (render.js) passes neither: the module then renders its stills)
//   animBakeL(...)                    the laundromat look (lib/ep04-shots-laund.js bakeL: LAUND_LOOK's exposure and
//                                     panel-only bloom, maxblur 0.008, grain, vignette) for a moving shot, through
//                                     anim-g4 liveBake: a per-frame setState, per-frame motion-blur sub-frames, a focus
//                                     point read after every setState
//   driveDryer(L4, epT)               the running dryer at EPISODE time (lib/ep04-set.js dryerAngleAt): continuous across
//                                     every cut, every frame and sub-frame
//   doorSettleS15(t)                  the glass door in B17 (lib/ep04-set.js p4State's 'settle': 0.35 e^(-1.2t) cos^2(2.2t)),
//                                     latched at exactly 0 from its third close (t = 5 pi / 4.4 = 3.570 s): shut by S15's
//                                     last frame (S15-end, the freeze)
//   F, clamp01, lerp, sine, smooth, easeOut, easeIn, sineSpan, tickTo, breath   timing and curves
import * as THREE from 'three';
import { liveBake } from './anim-g4.js';
import { LAUND_LOOK, dryerAngleAt, OPEN_P4 } from './ep04-set.js';

export const FPS = 30;
export const F = (f) => f / FPS;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export { V };

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep04/edit/timeline.json (the source of truth): frame0, frames, the beat and its beat_t0
// (beat time = local + beatT0).
export const SEGS_G5 = {
  S14a: { frame0: 1590, frames: 80, beat: 'B13', beatT0: 1.83 },     // B13 from the cut on 'If' (53.0000)
  S14b: { frame0: 1766, frames: 84, beat: 'B14', beatT0: 3.2167 },   // B14 from the cut on 'It' (58.8667)
  S15: { frame0: 2160, frames: 121, beat: 'B17', beatT0: 0.0 },      // B17 from the black (72.0000); its last frame is the freeze
};
export function segOfG5(params, shot) {
  const id = params.segment ?? (params.seg ? shot + params.seg : null);
  if (id == null) return { anim: false };
  const s = SEGS_G5[id];
  if (!s || !id.startsWith(shot)) throw new Error(`${shot}: unknown segment ${id}`);
  if (params.dur && Math.abs(params.dur * FPS - s.frames) > 0.02) throw new Error(`${id}: dur ${params.dur} != ${s.frames} frames (edit/timeline.json)`);
  const epT0 = s.frame0 / FPS;
  return { anim: true, id, ...s, epT0, ep: (t) => epT0 + t, bt: (t) => t + s.beatT0 };
}
// motion-blur sub-frames for the output frame at local t: ranges [[f0, f1, n], ...] (inclusive local frames), else def
export const subsOf = (ranges, def = 1) => (t) => { const f = Math.round(t * FPS + 1e-6); for (const [a, b, n] of ranges) if (f >= a && f <= b) return n; return def; };

// ------------------------------------------------------------------------------------------------ render
export function animBakeL(renderer, scene, camera, W, H, { focus = null, ap = 0.0004, vig = 0.1, exposure = LAUND_LOOK.exposure, grain = 0.04,
  setState = () => {}, subs = () => 1 } = {}) {
  const fp = () => (typeof focus === 'function' ? focus() : focus);
  setState(0);
  const f0 = fp();
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: f0 ? { focus: camera.position.distanceTo(f0), aperture: ap, maxblur: 0.008 } : null, bloom: LAUND_LOOK.bloom });
  return {
    scene: live.scene, camera: live.camera, post: { grain, vignette: vig }, exposure, live,
    update(t) {
      live.frame(t, (tt) => {
        setState(tt);
        const f = fp();
        if (f && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(f);
      }, subs(t));
    },
  };
}
// the running dryer (Q14 'tumble'): its drum angle from EPISODE time, so it turns on continuously across the cuts
export function driveDryer(L4, epT) { if (L4 && L4.userData.setDryer) L4.userData.setDryer(dryerAngleAt(epT, OPEN_P4.q14)); }

// ------------------------------------------------------------------------------------------------ curves
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const easeOut = (x) => { x = clamp01(x); return 1 - (1 - x) * (1 - x); };
export const easeIn = (x) => { x = clamp01(x); return x * x; };
// a sine ease over frames [a, b] renormalised so it reads exactly 0 at frame p0 and exactly 1 at frame p1 (a camera move
// that is already under way at the cut and still drifting at the end, yet passes the approved stills' framings exactly)
export const sineSpan = (a, b, p0, p1) => { const s = (f) => 0.5 - 0.5 * Math.cos(Math.PI * (f - a) / (b - a)); return (f) => (s(f) - s(p0)) / (s(p1) - s(p0)); };
// A small quick head move (a 'tick'): 0 before frame `at - dur`, lands on 1 + `os` at frame `at` (the sync frame: the
// move is complete and readable on it), then settles back to exactly 1 over `settle` frames (a soft overshoot).
export function tickTo(f, at, { dur = 6, os = 0.08, settle = 5 } = {}) {
  const a = at - dur;
  if (f <= a) return 0;
  if (f <= at) return (1 + os) * sine((f - a) / dur);
  return 1 + os * (1 - sine((f - at) / settle));
}
// Breathing (VIDEO_RULES C3: body bob ~0.023, head nod ~0.018 rad; calm cycle 3.0-3.4 s). Each term is
// sin(w (t - anchor) + x) - sin(x): exactly zero at the anchor.
export function breath(t, { rate = 3.2, anchor = 0, amt = 1 } = {}) {
  const w = 2 * Math.PI / rate, u = w * (t - anchor);
  const s = (x) => Math.sin(u + x) - Math.sin(x);
  return { dy: 0.023 * amt * s(0), nod: 0.018 * amt * s(0.6) };
}

// ------------------------------------------------------------------------------------------------ S15: the door
// B17's 'settle' (lib/ep04-set.js p4State): the glass door, swung OUT, swings back and slows, touching shut at
// t = (2k + 1) pi / 4.4 and rebounding less each time (0.063 rad at 1.43 s, 0.011 rad at 2.86 s); from its third close
// (3.570 s, local f107.1) the latch holds it at exactly 0, so the freeze frame (S15's last, f120) has the door shut, as
// S15-end does. Continuous (the curve is 0 with zero slope there).
export const DOOR_S15 = { amp: 0.35, decay: 1.2, w: 2.2, latch: 5 * Math.PI / 4.4 };
export function doorSettleS15(t) {
  const D = DOOR_S15;
  if (t >= D.latch) return 0;
  return D.amp * Math.exp(-D.decay * t) * Math.cos(D.w * t) ** 2;
}
