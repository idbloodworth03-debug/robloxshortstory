// Part 2 story v2, step 4 (animation), group G4: S11 (B15-B18 in one locked take, up to the cut on the late third knock)
// and S12 (B19 from the cut on 'If'; its LAST frame is B20's freeze). Local three.js animation helpers, not AI output.
// OWN FILE, ADDITIVE ONLY: it imports the shared libs (anim-g4.js, ep02v2-set.js, helpers-g4.js) read-only and changes
// nothing they build. Every function is a pure function of the local time t (seconds), so any frame renders on its own.
//   G4_TIMES            the sync events of S11 / S12 in LOCAL frames and seconds (copied from ep02/edit/timeline.json,
//                       which wins over the module headers; local t = (episode frame - segment frame0) / 30)
//   g4Segment(params)   'S11' | 'S12' | null (null = still mode: render.js tags, the approved storyboard frames)
//   s11Beat(t)          S11 local t -> { beat, bt } (the beat and its beat-local time, from the timeline's beat_t0)
//   ramp / bump / invInOut / easeOutPow   small curve kit (all C0, eased ends; invInOut undoes EASE.inOut exactly)
//   doorKnock(t, t0)    a knock from the bedroom side: FULL on its event frame, a short rattle back, gone by ~6 frames
//                       (the same maths as ep02v2-anim-g1.js doorKnock, copied so the groups stay independent)
//   sleepBreath(t)      the sleeper's breath: 0 on the approved stills' frames (f0, f98), 3.27 s cycle
//   s11Motion(t)        every S11 motion channel at local t (push u, stir, hand shift, lazy arm, breath, wake, sit-up
//                       sub-progress, knock jolt, peephole on) -> plain numbers the module applies
//   s12HandPath(t,..)   S12's hand path (a vector Hermite the arm aims along) + the arm's roll; s12Motion(t): the
//                       wrist turn (rad) and the hold flag
//   subFramesS11/S12    motion-blur sub-frames per local frame (180-degree shutter: 1 on holds, 2-4 on moves)
import * as THREE from 'three';
import { clamp01, lerp, remap, EASE, frameOf } from './anim-g4.js';

export { clamp01, lerp, remap, EASE, frameOf };
export const FPS = 30;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const F = (f) => f / FPS;

// ---------------------------------------------------------------- the timeline's events
// ep02/edit/timeline.json (story v2): S11 = episode frames 1502-1826 (50.067-60.900, 325 frames, B15-B18);
// S12 = 2035-2090 (67.833-69.700, 56 frames, B19 from 2.963); FREEZE holds S12's local f55 (episode 2090).
export const G4_TIMES = {
  S11: {
    frames: 325,
    // beat-local time = local + beat_t0 (timeline beats[]): the beats begin at these local times
    beats: [['B15', 0, 0.0167], ['B16', 2.3667, -2.3533], ['B17', 3.8667, -3.8633], ['B18', 8.9667, -8.9733]],
    copy: 9,            // 0.3073 'Bro?' (the copy from the closet): nothing moves
    stir: 45,           // 1.4933 'at': the stir's apex (head roll toward the lens, the left hand shifts on the seat)
    lazy: 78,           // 2.5893 'Couch,': the lazy left arm starts up ...
    lazyUp: 3.25,       // ... and is up by B16 0.9 (S11-b16, local 3.2533): f98 is the first frame fully up
    armDown: 116,       // 3.8666 B17 0.0: the arm sinks back over B17's first second ...
    armDownEnd: 146,    // ... and lies on the seat again by f146 (4.8667) = the stamp's frame (edit)
    knock1: 275,        // 9.1666 KNOCK 1: the leaf jolts; the new peephole is on the door from this frame
    knock2: 292,        // 9.7333 KNOCK 2: the leaf jolts; his decal swaps to awake ON this frame; the sit-up starts
    satUp: 310,         // 10.3333 sat up facing the bedroom door (S11-b18), held dead still to the cut (S11-end)
  },
  S12: {
    frames: 56,
    rise: 1,            // 0.0227 'If': the hand starts up from his side (f0 = S12.png, the hand low, not moving yet)
    grab: 37,           // 1.2467 'too': the hand lands on the knob ON this frame (the knob rattle)
    turned: 52,         // 1.7334 the quarter turn (0.42 rad) is done; dead still f52-f55 (f55 = the freeze = S12-end)
    turn: 0.42,
  },
};

export function g4Segment(params) {
  if (params.tag !== undefined && params.segment === undefined) return null; // still mode
  if (params.segment === 'S11' || params.segment === 'S12') return params.segment;
  return params.anim || null;
}

// S11 local t -> the beat and its beat-local time (timeline beats[].beat_t0)
export function s11Beat(t) {
  const B = G4_TIMES.S11.beats;
  let i = 0; while (i + 1 < B.length && t >= B[i + 1][1] - 1e-9) i++;
  return { beat: B[i][0], bt: t + B[i][2] };
}

// ---------------------------------------------------------------- curves
// 0 before t0, 1 after t1, eased between (EASE.inOut unless given)
export const ramp = (t, t0, t1, ease = EASE.inOut) => ease(clamp01((t - t0) / (t1 - t0)));
// a smooth bump: 0 at t0, 1 at the apex tp, 0 again at t1 (sine-shaped halves)
export function bump(t, t0, tp, t1) {
  if (t <= t0 || t >= t1) return 0;
  return t < tp ? 0.5 - 0.5 * Math.cos(Math.PI * (t - t0) / (tp - t0)) : 0.5 + 0.5 * Math.cos(Math.PI * (t - tp) / (t1 - tp));
}
// inverse of EASE.inOut (cubic): lets a channel be driven through brodyAsleepPose's own EASE.inOut with our curve
export function invInOut(y) {
  y = clamp01(y);
  return y < 0.5 ? Math.cbrt(y / 4) : 1 - Math.cbrt(2 * (1 - y)) / 2;
}
// fast start, soft landing: 1 - (1 - k)^p (p 2..3: a startle that keeps going)
export const easeOutPow = (k, p = 2.4) => 1 - Math.pow(1 - clamp01(k), p);
// sine ease in-out (head turns, C3)
export const sineInOut = (k) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(k));

// A knock from the far side (ep02v2-anim-g1.js doorKnock, same maths): the state machine's knockJolt value
// e^(-(d + 1/60) / 0.07) = 0.79 on the event frame, times a short 8 Hz rattle back in its stops; gone by ~6 frames.
export function doorKnock(t, t0 = 0, { decay = 0.07, freq = 8, rattleAmt = 0.3, life = 0.5 } = {}) {
  const d = t - t0;
  if (d < -1 / 60 || d > life) return 0;
  const jolt = Math.exp(-(d + 1 / 60) / decay);
  return jolt * ((1 - rattleAmt) + rattleAmt * Math.cos(2 * Math.PI * freq * Math.max(0, d)));
}

// The sleeper's breath (C3 idle life, calm: 3.0-3.4 s): a 3.2667 s cycle, so it is exactly 0 on f0 (S11.png) and on
// f98 (S11-b16's frame); returns -1..1.
export const BREATH_P = 98 / 30;
export const sleepBreath = (t) => Math.sin(2 * Math.PI * t / BREATH_P);

// ---------------------------------------------------------------- S11's channels
// All motion of the take, as numbers (the module applies them). Local frames from G4_TIMES.S11.
export function s11Motion(t) {
  const E = G4_TIMES.S11, f = frameOf(t, FPS);
  const { beat, bt } = s11Beat(t);
  const o = { beat, bt, f };
  // B15 'at' (f45): the stir. Anticipation from 'you' (f38), apex ON f45, back by f57 (1.9 s); then stillness to
  // 'Couch,' (the 0.6 s silence after the copy's line + B16's 0.24 s lead).
  o.stir = bump(t, F(38), F(E.stir), F(57));
  // the left hand shifts along the seat on the stir and stays there (a new resting place) until the lazy lift takes it
  o.handShift = ramp(t, F(39), F(50), sineInOut);
  // B16 'Couch,' (f78): the lazy arm, sine-eased, from rest on f77 to fully up on f98 (S11-b16 = 1); held; B17 0.0
  // (f116) it sinks back over one second, down on f146. brodyAsleepPose eases lazyArm itself (EASE.inOut), so the
  // module passes invInOut(o.lazy).
  const up = ramp(t, F(E.lazy - 0.7), E.lazyUp, sineInOut);
  const down = ramp(t, F(E.armDown - 0.3), F(E.armDownEnd), sineInOut); // f115 still up, f116 the first frame down
  o.lazy = up * (1 - down);
  // the hand-shift offset hands over to the lazy lift and is gone once the arm is down again
  o.handShift *= 1 - ramp(t, F(E.lazy - 0.7), F(E.lazy + 12), sineInOut);
  // B18 knocks: FULL on f275 / f292 (keyed 0.3 frame early, C4), the peephole on from f275 (exact frames)
  // (fix pass: a slightly longer ring, decay 0.1 s, so the jolt reads over ~3 frames and settles in ~6; the module
  // scales it by KNOCK_AMP for this medium shot)
  o.knock = Math.min(1, doorKnock(t, F(E.knock1), { decay: 0.1 }) + doorKnock(t, F(E.knock2), { decay: 0.1 }));
  o.peephole = f >= E.knock1;
  // KNOCK 2 (f292): awake. The decal swaps ON f292 (whole decal, one frame, B4), breathing stops (a held breath), and
  // he comes up: the torso rises first with a startle (fast start: ~30% of the rise within 3 frames), then swings round
  // on his hips to the door once he is nearly upright (so his back never passes through the backrest), the head turning
  // to the door, the hands coming down onto the seat. All channels land on f310 (sat-up = S11-b18) and hold.
  // Fix pass (step 4 reviews: the grin must not rise into view facing the lens): on the knock his head snaps AWAY from
  // the lens first (o.away, ease-out, keyed 0.3 frame early, full by f295), and the torso's rise follows 2 frames later
  // (f294 the first risen frame), so the face has turned away before it lifts; everything still lands on f310 (S11-b18).
  o.awake = f >= E.knock2;
  const k0 = F(E.knock2 - 0.3), k1 = F(E.satUp), kr = F(E.knock2 + 1.7);
  o.away = easeOutPow(remap(t, k0, F(E.knock2 + 3)), 2.4);
  o.rise = easeOutPow(remap(t, kr, k1), 2.0);
  o.swing = ramp(t, F(E.knock2 + 3), k1, sineInOut);
  o.head = ramp(t, F(E.knock2 + 2), F(E.satUp - 3), sineInOut);
  o.arms = ramp(t, k0, F(E.satUp - 4), sineInOut);
  o.sitting = t >= kr;
  // the asleep breath, faded out as he comes up
  o.breath = sleepBreath(t) * (1 - o.rise);
  return o;
}
// motion-blur sub-frames per S11 local frame
export function subFramesS11(t) {
  const f = frameOf(t, FPS), E = G4_TIMES.S11;
  if (f >= E.knock2 + 1 && f <= E.knock2 + 9) return 8;          // the sit-up's fast middle (the head travels ~100 px/frame)
  if (f >= E.knock2 + 10 && f <= E.knock2 + 14) return 6;
  if (f >= E.knock2 && f <= E.satUp + 1) return 4;                // its first and last frames
  if ((f >= E.knock1 && f <= E.knock1 + 3) || (f >= E.knock2 - 1 && f <= E.knock2 + 3)) return 3; // knock jolts
  if (f >= 38 && f <= 57) return 2;                               // the stir
  if ((f >= E.lazy && f <= 98) || (f >= E.armDown && f <= E.armDownEnd)) return 2; // the lazy arm
  return 1;
}

// ---------------------------------------------------------------- S12's channels
// The hand's path (the arm AIMS at a moving world point; the rigid arm puts the hand on that line at its own length):
// P0 = S12.png's low hand (f0: rest; f1 'If' the first moved frame), P1 = a pre-grip point on the knob's hinge side, a little low and in
// front, P2 = the grip. Vector Hermite: from rest on f1 the hand rises in one smooth arc to P1 (f29) without
// slowing, then closes sideways onto the knob's hinge-side half, landing ON f37 ('too', the knob rattle) with a
// little speed left and stopping there (a firm, steady close; no overshoot, so the hand never pushes through the knob).
// The arm's roll about its own axis (aimLimb twist 0 -> the grip's -0.6) settles by f33, before the contact.
// Then the wrist's quarter turn f37 -> f52 (sine in-out) and a dead hold f52-f55 (no blur on the freeze frame).
export const S12_PATH = { pre: [-0.3, -0.08, 0.14], tPre: F(29), vPre: 0.9, vEnd: 0.45, twistEnd: F(33) };
export function hermiteV(keys, t) { // keys [[t, Vector3 p, Vector3 v], ...] -> Vector3 (clamped outside)
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1].clone();
  if (t >= keys[n - 1][0]) return keys[n - 1][1].clone();
  let i = 1; while (t > keys[i][0]) i++;
  const [t0, p0, m0] = keys[i - 1], [t1, p1, m1] = keys[i];
  const d = t1 - t0, s = (t - t0) / d, s2 = s * s, s3 = s2 * s;
  return p0.clone().multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(m0, (s3 - 2 * s2 + s) * d)
    .addScaledVector(p1, -2 * s3 + 3 * s2).addScaledVector(m1, (s3 - s2) * d);
}
// the hand path for S12 local t: returns { target (world point to aim at), twistK 0..1 }
export function s12HandPath(t, P0, P2, o = {}) {
  const E = G4_TIMES.S12, c = { ...S12_PATH, ...o };
  const P1 = P2.clone().add(V(...c.pre));
  const dir = P2.clone().sub(P1).normalize();
  const t0 = F(E.rise - 0.3); // keyed 0.3 frame early: f0 (= S12.png) at rest, f1 ('If') the first moved frame
  const keys = [[t0, P0, V(0, 0, 0)], [c.tPre, P1, dir.clone().multiplyScalar(c.vPre)], [F(E.grab), P2, dir.clone().multiplyScalar(c.vEnd)]];
  const f = frameOf(t, FPS);
  return { target: f >= E.grab ? P2.clone() : hermiteV(keys, t), twistK: f >= E.grab ? 1 : sineInOut(remap(t, t0, c.twistEnd)), P1 };
}
export function s12Motion(t) {
  const E = G4_TIMES.S12, f = frameOf(t, FPS);
  const turn = E.turn * ramp(t, F(E.grab), F(E.turned), sineInOut);
  return { f, turn, hold: f >= E.turned, onKnob: f >= E.grab };
}
export function subFramesS12(t) {
  const f = frameOf(t, FPS), E = G4_TIMES.S12;
  if (f >= E.turned) return 1;                      // the freeze hold: sharp
  if (f >= E.rise && f < E.grab) return 3;          // the reach
  if (f < E.rise) return 1;                         // f0: S12.png, at rest
  return 2;                                         // the turn
}

// ---------------------------------------------------------------- no-interpenetration check (oriented boxes)
// World OBBs of the visible meshes under root; the min separation of two lists (separating-axis test; < 0 = overlap).
export function meshObbs(root, filter = () => true) {
  const out = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || !filter(o)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox, m = o.matrixWorld.elements;
    const c = b.getCenter(V(0, 0, 0)).applyMatrix4(o.matrixWorld);
    const ax = [V(m[0], m[1], m[2]), V(m[4], m[5], m[6]), V(m[8], m[9], m[10])];
    const half = [(b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2, (b.max.z - b.min.z) / 2];
    const e = ax.map((a, i) => { const l = a.length(); a.divideScalar(l || 1); return half[i] * l; });
    out.push({ c, ax, e, name: o.name || o.parent?.name || o.geometry.type });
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
