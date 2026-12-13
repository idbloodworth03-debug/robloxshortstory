// The motion registry: every move in video.yaml `actions:` (`do:`), as a pure function of the shot's local time t.
//   import { REGISTRY, makeActor } from './motion.js';
//   const actor = makeActor(key, fig, castEntry, actions, env);   // once per shot
//   actor.apply(t);                                                  // poses the rig for time t (any order, any frame)
//   actor.state(t) -> { x, y, z, yaw, ... }                          // the pose without touching the rig (targets, cameras)
// A move is fn(s, t, a, E): it reads the action `a` (times already in seconds from the shot start) and blends its pose
// into the state `s` (absolute channels; rig rest rotations are added at apply time). Moves run in order of their
// start, so a finished walk leaves the figure where it stopped and a later move starts from there.
// Every move takes `ease` (EASE names), `anticipation` (seconds of counter-move, or false), `overshoot` (fraction, or
// false). Gesture times: `at` is the APEX for wave/point/facepalm/shrug/startle/emote (the stressed word lands on the
// apex), the takeoff for jump, the start for everything else. Angles in video.yaml are degrees; facing 0 = toward +z
// (toward the default camera), 90 = toward +x (screen right in a set's default view).
import * as THREE from 'three';

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const mid = (v, d) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v ?? d);
const D2R = Math.PI / 180;
export const EASE = {
  linear: (k) => k,
  smooth: (k) => k * k * (3 - 2 * k),
  sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  in: (k) => k * k * k,
  snap: (k) => 1 - Math.pow(1 - k, 6),
  backOut: (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
};
const ease = (name, k) => (EASE[name] ?? EASE.inOut)(clamp01(k));

// smooth value noise in [-1, 1] (pure: tremble, drift, handheld)
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise1(t, seed = 0, rate = 1) {
  const x = t * rate + seed * 17.13, i = Math.floor(x), f = x - i;
  return lerp(hash(i + seed * 31.7), hash(i + 1 + seed * 31.7), f * f * (3 - 2 * f)) * 2 - 1;
}

/**
 * The weight of a move at t (0 before, 1 while held, back to 0 after a release): an optional anticipation dip before
 * `start`, an eased rise to `start + rise` that overshoots by `over` and settles over `settle`, a hold, a release.
 * hold = Infinity keeps it (persistent moves).
 */
export function envelope(t, { start, rise = 0.3, hold = Infinity, release = 0.3, ant = 0, antAmt = 0.12, over = 0, settle = 0.2, ease: e = 'inOut' }) {
  if (t < start - ant) return 0;
  if (t < start) return ant > 0 ? -antAmt * Math.sin(Math.PI * clamp01((t - (start - ant)) / ant)) : 0;
  const tr = start + rise;
  let w;
  if (t < tr) w = ease(e, (t - start) / Math.max(1e-6, rise)) * (1 + over);
  else if (t < tr + settle) w = 1 + over * (1 - EASE.sine(clamp01((t - tr) / settle)));
  else w = 1;
  const rs = tr + hold;
  if (t > rs) w *= 1 - ease('inOut', (t - rs) / Math.max(1e-6, release));
  return w;
}

// options common to every move (C3 numbers from cfg.acting unless the action says otherwise)
function opts(a, E, { big = false, rise = 0.3, hold, release = 0.3 } = {}) {
  const A = E.cfg.acting ?? {};
  const ant = a.anticipation === false ? 0 : typeof a.anticipation === 'number' ? a.anticipation : big ? mid(A.anticipation, 0.2) : 0;
  const over = a.overshoot === false ? 0 : typeof a.overshoot === 'number' ? a.overshoot : big ? mid(A.overshoot, 0.05) : 0;
  return { ant, over, settle: mid(A.settle, 0.2), rise: a.rise ?? rise, hold: hold ?? a.dur ?? 0.6, release: a.release ?? release, ease: a.ease ?? 'inOut' };
}

/** Blend a partial pose into the state with weight w (extrapolates for w < 0 or > 1: anticipation and overshoot). */
function blend(s, p, w) {
  if (!w) return;
  for (const [k, v] of Object.entries(p)) {
    if (Array.isArray(v)) s[k] = s[k].map((x, i) => lerp(x, v[i] ?? 0, w));
    else if (typeof v === 'number') s[k] = lerp(s[k], v, w);
  }
}
/** Add a partial pose offset scaled by w. */
function add(s, p, w) {
  if (!w) return;
  for (const [k, v] of Object.entries(p)) {
    if (Array.isArray(v)) s[k] = s[k].map((x, i) => x + (v[i] ?? 0) * w);
    else if (typeof v === 'number') s[k] += v * w;
  }
}
const degs = (v) => (Array.isArray(v) ? v.map((x) => (x ?? 0) * D2R) : undefined);
const angleTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpAngle = (a, b, k) => a + wrap(b - a) * k;

// emotion body language (absolute channel targets; arms in radians on the rig's own axes)
export const EMOTIONS = {
  neutral: {},
  fear: { pose: { lean: 0.12, head: [0.12, 0, 0], armR: [-0.55, 0, 0.22], armL: [-0.55, 0, -0.22], shR: 0.08, shL: 0.08 }, breath: 'fear', tremble: 0.6 },
  excitement: { pose: { head: [-0.1, 0, 0], armR: [-0.3, 0, -1.9], armL: [-0.3, 0, 1.9] }, bounce: { hz: 2.2, amp: 0.16 } },
  sadness: { pose: { lean: 0.18, head: [0.38, 0, 0], armR: [-0.06, 0, 0.04], armL: [-0.06, 0, -0.04], shR: -0.06, shL: -0.06 }, breath: 'slow' },
  anger: { pose: { lean: 0.1, head: [0.14, 0, 0], armR: [0.25, 0, -0.28], armL: [0.25, 0, 0.28], shR: 0.05, shL: 0.05 }, tremble: 0.35 },
  smugness: { pose: { lean: -0.05, head: [-0.12, 0.15, 0.12], armR: [0.35, 0, -0.55], armL: [0.35, 0, 0.55] } },
};
// the dances: three original loops, functions of the beat phase (bpm from the action, default cfg.acting.dance.bpm)
export const DANCES = {
  loop1(s, b, w) { // step-touch with swinging arms and a head bob
    const side = Math.sin(Math.PI * b), bob = Math.abs(Math.sin(Math.PI * b));
    add(s, { dx: 0.45 * side, legR: [0, 0, -0.16 * Math.max(0, side)], legL: [0, 0, -0.16 * Math.min(0, side)], armR: [-0.6 * side, 0, -0.35], armL: [0.6 * side, 0, 0.35],
      roll: 0.07 * side, head: [0.08 * bob, 0, 0], bob: -0.06 * bob }, w);
  },
  loop2(s, b, w) { // alternating arm pumps with a bounce and a twist
    const ph = Math.sin(Math.PI * b), up = 0.5 + 0.5 * Math.cos(2 * Math.PI * b * 0.5);
    add(s, { armR: [0, 0, -2.2 * up - 0.2], armL: [0, 0, 2.2 * (1 - up) + 0.2], twist: 0.25 * ph, bob: 0.14 * Math.abs(ph), head: [0, 0.2 * ph, 0] }, w);
  },
  loop3(s, b, w) { // the robot: four snapped poses, one per beat
    const keys = [
      { armR: [-1.57, 0, 0], armL: [0, 0, 0.3], head: [0, 0.45, 0], twist: 0.2 },
      { armR: [0, 0, -1.57], armL: [0, 0, 1.57], head: [0, 0, 0], twist: 0 },
      { armR: [0, 0, -0.3], armL: [-1.57, 0, 0], head: [0, -0.45, 0], twist: -0.2 },
      { armR: [-2.9, 0, 0], armL: [-2.9, 0, 0], head: [-0.15, 0, 0], twist: 0 },
    ];
    const i = Math.floor(b), f = b - i, A = keys[((i % 4) + 4) % 4], B = keys[(((i + 1) % 4) + 4) % 4];
    const k = EASE.snap(clamp01((f - 0.75) / 0.25));
    const p = {}; for (const key of Object.keys(A)) p[key] = Array.isArray(A[key]) ? A[key].map((x, j) => lerp(x, B[key][j], k)) : lerp(A[key], B[key], k);
    add(s, p, w);
  },
};

// ---- the stepping scheme: rigid legs, the stance foot pinned to the floor, leg angles from the distance travelled
// Hip travel D per step; feet land at 0, D, 2D, ... nD (the first and last phases are half steps from and to standing).
function stepping(sDist, total, L, maxSwing) {
  const D0 = 2 * L * Math.sin(maxSwing);
  const n = Math.max(1, Math.round(total / D0)), D = total / n;
  const h = Math.max(0, Math.min(total, sDist));
  let stance, swingFrom, swingTo, u;
  if (h < D / 2) { stance = 0; swingFrom = 0; swingTo = D; u = h / (D / 2); }
  else if (h >= total - D / 2) { stance = n * D; swingFrom = (n - 1) * D; swingTo = n * D; u = (h - (total - D / 2)) / (D / 2); }
  else { const k = Math.floor((h + D / 2) / D); stance = k * D; swingFrom = (k - 1) * D; swingTo = (k + 1) * D; u = (h - (k - 0.5) * D) / D; }
  const k = Math.floor((h + D / 2) / D); // which foot is planted: even = the first stance foot (left), odd = right
  const swing = lerp(swingFrom, swingTo, EASE.smooth(clamp01(u)));
  const thStance = Math.asin(Math.max(-1, Math.min(1, (stance - h) / L)));
  const thSwing = Math.asin(Math.max(-1, Math.min(1, (swing - h) / L)));
  return { thStance, thSwing, leftStance: k % 2 === 0, drop: L - L * Math.cos(thStance), steps: n, contacts: n + 1, D };
}
// distance along a walk with eased start and stop (trapezoid speed): a pure function of time
function travel(t, T, dist, ramp) {
  const r = Math.min(ramp, T / 2), v = dist / (T - r);
  if (t <= 0) return 0;
  if (t >= T) return dist;
  if (t < r) return (v * t * t) / (2 * r);
  if (t > T - r) { const u = T - t; return dist - (v * u * u) / (2 * r); }
  return v * (t - r / 2);
}

function locomote(s, t, a, E, run) {
  const A = E.cfg.acting ?? {};
  const W = run ? A.run ?? {} : A.walk ?? {};
  const scaleY = E.dims.scale?.[1] ?? 1;
  const L = E.dims.legLen * scaleY;
  const from = { x: s.x, z: s.z };
  const to = E.point(a.to ?? a.target, t, 'ground');
  if (!to) return;
  const dist = Math.hypot(to.x - from.x, to.z - from.z);
  if (dist < 1e-3) return;
  const swing = a.stride ?? W.legSwing ?? (run ? 0.55 : 0.35);
  const fpsStep = run ? mid(A.runFramesPerStep, 9) / E.fps : null;
  const speed = a.speed ?? (run ? (2 * L * Math.sin(swing)) / fpsStep : W.speed ?? 2.8);
  const T = a.dur ?? dist / speed;
  const lt = t - a.at;
  if (lt < -0.3) return;
  const pathYaw = Math.atan2(to.x - from.x, to.z - from.z);
  // turn into the path first (0.3 s), walk, then optionally turn to `face` after arriving
  const kTurn = EASE.sine(clamp01((lt + 0.3) / 0.3));
  s.yaw = lerpAngle(s.yaw, pathYaw, kTurn);
  if (lt < 0) return;
  const d = travel(lt, T, dist, a.ramp ?? (run ? 0.2 : 0.3));
  s.x = from.x + (Math.sin(pathYaw) * d); s.z = from.z + (Math.cos(pathYaw) * d);
  const st = stepping(d, dist, L, swing);
  const legS = -st.thStance, legW = -st.thSwing; // rig: negative x swings a leg forward
  const fade = clamp01(Math.min(lt, T - lt) / 0.12) ; // no fade on legs (they reach 0 at the ends by construction)
  if (st.leftStance) { s.legL[0] = legS; s.legR[0] = legW; } else { s.legR[0] = legS; s.legL[0] = legW; }
  s.y -= st.drop;
  const armGain = a.arms ?? W.armSwing ?? (run ? 1.5 : 0.9);
  s.armR[0] = -s.legR[0] * armGain; s.armL[0] = -s.legL[0] * armGain;
  if (run) { s.lean = lerp(s.lean, W.lean ?? 0.18, fade); s.armR[2] += 0.12; s.armL[2] -= 0.12; }
  if (lt >= T && a.face !== undefined) {
    const f = E.facing(a.face, t, s);
    if (f !== undefined) s.yaw = lerpAngle(s.yaw, f, EASE.sine(clamp01((lt - T) / 0.45)));
  }
}

// ---- the registry
export const REGISTRY = {
  /** The always-on life layer (breath, nod, weight drift); `do: idle, amount: 0` stills it for the action's span. */
  idle(s, t, a) { if (t >= a.at && t < a.at + (a.dur ?? Infinity)) s.life = a.amount ?? 1; },
  /** Change the breathing for a span: rate (period s) and amp (x the calm amplitude), or `mood: fear|slow`. */
  breathe(s, t, a) {
    if (t < a.at || t >= a.at + (a.dur ?? Infinity)) return;
    if (a.mood) s.breath = a.mood;
    if (a.rate) s.breathPeriod = a.rate;
    if (a.amp) s.breathAmp = a.amp;
  },
  /** Trembling hands, head and body (smooth noise at cfg.acting.fear.trembleHz); amount 0..1 maps onto trembleAmp. */
  tremble(s, t, a, E) {
    const o = opts(a, E, { rise: 0.15, release: 0.3, hold: a.dur ?? 1.5 });
    const w = envelope(t, { start: a.at, ...o });
    s.tremble += (a.amount ?? 1) * w;
  },
  blink(s, t, a, E) {
    const d = a.dur ?? E.cfg.acting?.blink?.dur ?? 0.11;
    if (t >= a.at && t < a.at + d) s.blink = true;
  },
  /** Turn the head toward a target (cast key, anchor, 'camera', [x, z] or [x, y, z]; 'forward' returns). */
  look(s, t, a, E) {
    const A = E.cfg.acting?.headTurn ?? {};
    const o = opts(a, E, { rise: a.dur ?? mid(A.dur, 1.25), hold: Infinity });
    o.over = a.overshoot === false ? 0 : (a.overshoot ?? (A.overshootDeg ?? 3) * D2R / 0.6);
    o.ease = a.ease ?? 'sine';
    const w = envelope(t, { start: a.at, ...o });
    if (!w) return;
    let yaw = 0, pitch = 0;
    if (a.target !== 'forward') {
      const p = E.point(a.target, t, 'head');
      if (!p) return;
      const head = { x: s.x, y: s.y + E.dims.headY * (E.dims.scale?.[1] ?? 1), z: s.z };
      yaw = Math.max(-1.2, Math.min(1.2, wrap(angleTo(head, p) - s.yaw - s.twist)));
      pitch = Math.max(-0.6, Math.min(0.6, -Math.atan2(p.y - head.y, Math.hypot(p.x - head.x, p.z - head.z))));
    }
    s.head = [lerp(s.head[0], pitch + (a.pitch ?? 0) * D2R, w), lerp(s.head[1], yaw, w), s.head[2]];
  },
  /** Turn the whole body to a facing (degrees, or a target). Persistent. */
  turn(s, t, a, E) {
    const o = opts(a, E, { rise: a.dur ?? 0.6, hold: Infinity, big: true });
    o.ease = a.ease ?? 'sine';
    const w = envelope(t, { start: a.at, ...o, ant: 0 });
    if (!w) return;
    const f = E.facing(a.to ?? a.target ?? a.facing, t, s);
    if (f !== undefined) s.yaw = lerpAngle(s.yaw, f, w);
  },
  /** Startle: peaks within cfg.acting.startle.peakFrames of `at`, then holds that share of the pose. */
  startle(s, t, a, E) {
    const S = E.cfg.acting?.startle ?? {};
    if (t < a.at - 0.001) return;
    const peak = (S.peakFrames ?? 3) / E.fps, holdK = S.hold ?? 0.35, dur = a.dur ?? 1.2;
    const lt = t - a.at;
    let w = lt < peak ? EASE.out(lt / peak) : lerp(1, holdK, EASE.out(clamp01((lt - peak) / 0.35)));
    if (lt > dur) w *= 1 - EASE.inOut(clamp01((lt - dur) / 0.4));
    const amt = a.amount ?? 1;
    add(s, { lean: -0.22 * amt, head: [-0.18 * amt, 0, 0], armR: [-0.7 * amt, 0, -0.8 * amt], armL: [-0.7 * amt, 0, 0.8 * amt], shR: 0.1, shL: 0.1 }, w);
    s.y += 0.14 * amt * (lt < peak * 3 ? Math.sin(Math.PI * clamp01(lt / (peak * 3))) : 0);
    s.tremble += 0.4 * w;
  },
  walk(s, t, a, E) { locomote(s, t, a, E, false); },
  run(s, t, a, E) { locomote(s, t, a, E, true); },
  /** Jump: `at` = the takeoff; anticipation crouch before it, airborne for `air` s (height `height`), land and settle. */
  jump(s, t, a, E) {
    const J = E.cfg.acting?.jump ?? {};
    const air = a.air ?? a.dur ?? J.air ?? 0.55, hgt = a.height ?? J.height ?? 1.6;
    const ant = a.anticipation === false ? 0 : a.anticipation ?? Math.max(0.15, mid(E.cfg.acting?.anticipation, 0.2));
    const lt = t - a.at;
    if (lt < -ant) return;
    if (lt < 0) { // gather: arms swing back, body dips forward
      const k = EASE.sine(clamp01((lt + ant) / ant));
      add(s, { lean: 0.16, armR: [0.7, 0, 0], armL: [0.7, 0, 0], head: [0.08, 0, 0], legR: [-0.16, 0, 0], legL: [0.16, 0, 0] }, k);
      s.y -= 0.08 * k;
      return;
    }
    if (lt < air) { // airborne: a parabola, arms up, legs apart
      const u = lt / air;
      s.y += 4 * hgt * u * (1 - u);
      const k = EASE.out(clamp01(u / 0.3)) * (1 - EASE.in(clamp01((u - 0.7) / 0.3)) * 0.5);
      add(s, { armR: [-0.4, 0, -2.3], armL: [-0.4, 0, 2.3], legR: [-0.22, 0, -0.06], legL: [0.28, 0, 0.06], head: [-0.12, 0, 0], lean: -0.05 }, k);
      if (a.to) { const p = E.point(a.to, t, 'ground'); if (p) { s.x = lerp(s.x, p.x, EASE.smooth(u)); s.z = lerp(s.z, p.z, EASE.smooth(u)); } }
      return;
    }
    if (a.to) { const p = E.point(a.to, t, 'ground'); if (p) { s.x = p.x; s.z = p.z; } }
    // land: the impact pose eases back with an overshoot-settle
    const lt2 = lt - air, over = a.overshoot === false ? 0 : a.overshoot ?? mid(E.cfg.acting?.overshoot, 0.05);
    const k = lt2 < 0.08 ? 1 : 1 - EASE.out(clamp01((lt2 - 0.08) / 0.3)) * (1 + over) + (lt2 > 0.38 ? over * EASE.sine(clamp01((lt2 - 0.38) / 0.2)) : 0);
    add(s, { lean: 0.14, armR: [-0.5, 0, -0.5], armL: [-0.5, 0, 0.5], head: [0.1, 0, 0], legR: [-0.18, 0, 0], legL: [0.18, 0, 0] }, Math.max(0, k));
    s.y -= 0.07 * Math.max(0, k);
  },
  /** Fall over (dir: back|forward|left|right) about the feet over `dur`, landing flat with a small bounce. Persistent.
   *  lift: how far the root rises as it tips (default half the leg depth), so a round or wide body lands on the ground, not in it.
   *  angle: how far it tips in degrees (default 90 = flat; less lands it along a slope, e.g. 55 face down on a 35-degree ramp). */
  fall(s, t, a, E) {
    if (t < a.at) return;
    const dur = a.dur ?? 0.5, u = clamp01((t - a.at) / dur);
    const k = u < 1 ? EASE.in(u) : 1;
    const bounce = u >= 1 ? 0.06 * Math.exp(-(t - a.at - dur) * 9) * Math.sin((t - a.at - dur) * 30) : 0;
    const ang = (a.angle ?? 90) * D2R * k - bounce;
    const dir = a.dir ?? 'back';
    if (dir === 'back' || dir === 'forward') s.pitch = dir === 'back' ? -ang : ang; else s.rollRoot = dir === 'left' ? ang : -ang;
    s.y += (a.lift ?? (E.dims.legD ?? 1) * 0.5 * (E.dims.scale?.[1] ?? 1)) * Math.sin(ang);
    add(s, { armR: [-0.4, 0, -0.9], armL: [-0.4, 0, 0.9] }, EASE.out(clamp01(u * 2)));
  },
  /** Sit (on `seat` height, default an anchor's y or the floor) over `dur`; persistent. stand reverses it. */
  sit(s, t, a, E) {
    const o = opts(a, E, { rise: a.dur ?? 0.6, hold: Infinity });
    const w = envelope(t, { start: a.at, ...o, ant: 0 });
    if (!w) return;
    if (a.to) { const p = E.point(a.to, t, 'ground'); if (p) { s.x = lerp(s.x, p.x, w); s.z = lerp(s.z, p.z, w); } }
    const sy = E.dims.scale?.[1] ?? 1;
    const seat = a.seat ?? E.point(a.to, t, 'raw')?.y ?? 0;
    const target = seat - (E.dims.hipY - (E.dims.legD ?? 1) / 2) * sy;
    s.y = lerp(s.y, target, w);
    s.legR[0] = lerp(s.legR[0], -Math.PI / 2, w); s.legL[0] = lerp(s.legL[0], -Math.PI / 2, w);
    s.armR = s.armR.map((x, i) => lerp(x, [-0.35, 0, 0.05][i], w)); s.armL = s.armL.map((x, i) => lerp(x, [-0.35, 0, -0.05][i], w));
    s.sitting = w;
  },
  // straddle a beast's saddle: hips on the seat (a.seat: world y, else the entry's floor), legs down both sides, hands
  // forward on the reins. on: <cast key> rides that cast member's saddle wherever it goes (flying, rolling): the rider
  // follows it exactly every frame; offset [x, y, z] in the saddle's frame (a second rider sits behind: [0, 0, -1.2]),
  // yaw (degrees) turns the rider on the seat; rise (s) climbs on from where the rider stands.
  ride(s, t, a, E) {
    const o = opts(a, E, { rise: a.dur ?? a.rise ?? 0.01, hold: Infinity });
    const w = envelope(t, { start: a.at, ...o, ant: 0 });
    if (!w) return;
    const sy = E.dims.scale?.[1] ?? 1, sp = a.spread ?? 0.75;
    if (a.on) { // on: '<key>' (its saddle, else its root) or '<key>.head' (a pet riding on someone's head)
      const [mk, part] = String(a.on).split('.');
      const p = part === 'head' ? E.point(mk, t, 'head') : E.point(`${mk}.saddle`, t, 'raw');
      if (p) { s.x = lerp(s.x, p.x, w); s.z = lerp(s.z, p.z, w); s.y = lerp(s.y, p.y - (E.dims.hipY - 0.15) * sy, w); if (p.yaw !== undefined) s.yaw = lerpAngle(s.yaw, p.yaw + (a.yaw ?? 0) * D2R, w); }
      s.mount = a.on; s.mountW = w; s.mountOff = a.offset ?? null; s.mountYaw = (a.yaw ?? 0) * D2R; s.mountSit = a.pose !== false;
    } else s.y = lerp(s.y, (a.seat ?? s.floor ?? 0) - (E.dims.hipY - 0.15) * sy, w);
    if (a.pose === false) return; // a creature carried along keeps its own pose
    s.legR = s.legR.map((x, i) => lerp(x, [-0.35, 0, -sp][i], w)); s.legL = s.legL.map((x, i) => lerp(x, [-0.35, 0, sp][i], w));
    if (a.hands !== false) { s.armR = s.armR.map((x, i) => lerp(x, [-0.95, 0, 0.12][i], w)); s.armL = s.armL.map((x, i) => lerp(x, [-0.95, 0, -0.12][i], w)); }
    s.sitting = w;
  },
  /** Pop into the shot at `at` (scale 0 -> 1 with a bounce over dur, default 0.28 s); hidden before it. */
  appear(s, t, a) {
    if (t < a.at) { s.hidden = true; s.size = 0; return; }
    const u = clamp01((t - a.at) / (a.dur ?? 0.28));
    s.hidden = false; s.size *= a.bounce === false ? EASE.out(u) : EASE.backOut(u);
  },
  /** Shrink away (or cut away with dur 0) at `at`; hidden after it. */
  vanish(s, t, a) {
    if (t < a.at) return;
    const d = a.dur ?? 0.2, u = d > 0 ? clamp01((t - a.at) / d) : 1;
    if (u >= 1) { s.hidden = true; s.size = 0; return; }
    s.size *= 1 - EASE.in(u);
  },
  /** Grow or shrink to `to` x the built size over dur (persistent), e.g. a creature growing up. */
  grow(s, t, a, E) {
    const o = opts(a, E, { rise: a.dur ?? 0.6, hold: Infinity });
    o.ease = a.ease ?? 'backOut';
    const w = envelope(t, { start: a.at, ...o, ant: 0 });
    if (w) s.size *= lerp(1, a.to ?? 1, w);
  },
  /** Open (1) or fold (0) a beast's wings over dur (persistent); flap: beats/s (0 = hold still) for `hold` s (default dur). */
  wings(s, t, a, E) {
    const o = opts(a, E, { rise: a.dur ?? 0.5, hold: Infinity });
    o.ease = a.ease ?? 'backOut';
    const w = envelope(t, { start: a.at, ...o, ant: 0 });
    if (!w) return;
    if (a.to !== undefined) s.wings = lerp(s.wings ?? E.rig?.wingsRest ?? 0.25, a.to, w);
    if (a.flap !== undefined && t >= a.at && t < a.at + (a.hold ?? a.dur ?? Infinity)) { s.flap = a.flap; s.flapAmp = a.amp ?? s.flapAmp; } // flap 0 = glide / tuck
  },
  /**
   * Fly: travel from where it is to `to` ([x, y, z] or a point) over dur (or at `speed` units/s), wings open and beating
   * (flap beats/s, default 2.4; amp radians), the body facing along the path (face: false keeps the facing; bank tilts
   * into turns). It keeps hovering and flapping where it ends while it is off the ground; a later fly to y 0 lands it.
   * path: [[x, y, z], ...] flies through every point. lift: an arc height added mid-flight. Works on any rig: beasts beat
   * their wings, birds and blobs their arms.
   */
  fly(s, t, a, E) {
    const lt = t - a.at;
    if (lt < 0) return;
    const pts = [{ x: s.x, y: s.y, z: s.z }];
    for (const q of a.path ?? [a.to]) { const p = Array.isArray(q) ? { x: q[0], y: q[1] ?? 0, z: q[2] ?? 0 } : E.point(q, t, 'raw'); if (p) pts.push(p); }
    const segs = []; let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z); segs.push(d); total += d; }
    const T = a.dur ?? (total / (a.speed ?? 8));
    const u = T > 0 ? clamp01(lt / T) : 1, k = EASE[a.ease ?? 'inOut'](u);
    let d = k * total, i = 0;
    while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
    const A = pts[i], B = pts[i + 1] ?? A, f = segs[i] ? clamp01(d / segs[i]) : 1;
    const px = lerp(A.x, B.x, f), pz = lerp(A.z, B.z, f), py = lerp(A.y, B.y, f) + (a.lift ?? 0) * 4 * u * (1 - u);
    if (a.face !== false && Math.hypot(B.x - A.x, B.z - A.z) > 0.05) {
      const yaw = Math.atan2(B.x - A.x, B.z - A.z), prev = s.yaw;
      s.yaw = lerpAngle(s.yaw, yaw, EASE.sine(clamp01(lt / 0.35)));
      if (a.bank !== false) s.rollRoot += Math.max(-0.5, Math.min(0.5, -(yaw - prev) * 0.6)) * Math.sin(Math.PI * u);
    }
    s.x = px; s.z = pz; s.y = py;
    s.pitch += (a.pitch ?? -0.12) * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0); // nose a little down while it travels
    if (lt < T || s.y > 0.25) { s.flap = a.flap ?? 2.4; s.flapAmp = a.amp ?? 0.55; s.wings = lerp(s.wings ?? E.rig?.wingsRest ?? 0.25, a.wings ?? 1, EASE.out(clamp01(lt / 0.3))); }
    else { s.flap = 0; s.wings = lerp(a.wings ?? 1, E.rig?.wingsRest ?? 0.25, EASE.sine(clamp01((lt - T) / 0.5))); }
    s.legR[0] = lerp(s.legR[0], 0.5, 0.6); s.legL[0] = lerp(s.legL[0], 0.5, 0.6); // legs trail back in the air
  },
  /** A barrel roll: turns (default 1) whole turns about the body's forward axis over dur, about the body's centre. */
  roll(s, t, a, E) {
    if (t < a.at) return;
    const u = clamp01((t - a.at) / (a.dur ?? 0.8));
    s.rollRoot += (a.dir === 'left' ? 1 : -1) * 2 * Math.PI * (a.turns ?? 1) * EASE[a.ease ?? 'inOut'](u);
    s.rollC = a.centre ?? ((E.dims.hipY ?? 2) + 1.9) * (E.dims.scale?.[1] ?? 1);
  },
  stand(s, t, a, E) {
    const o = opts(a, E, { rise: a.dur ?? 0.55, hold: Infinity, big: true });
    const w = envelope(t, { start: a.at, ...o });
    if (!w) return;
    s.y = lerp(s.y, s.floor ?? 0, w);
    s.legR[0] = lerp(s.legR[0], 0, w); s.legL[0] = lerp(s.legL[0], 0, w);
    s.lean += 0.25 * Math.sin(Math.PI * clamp01(w)); // lean forward to rise
    s.armR = s.armR.map((x) => lerp(x, 0, w)); s.armL = s.armL.map((x) => lerp(x, 0, w));
    s.sitting *= 1 - clamp01(w);
  },
  wave(s, t, a, E) {
    const o = opts(a, E, { big: true, rise: 0.3, hold: a.dur ?? 0.8 });
    const w = envelope(t, { start: a.at - o.rise, ...o });
    if (!w) return;
    const R = (a.hand ?? 'R') === 'R', arm = R ? 'armR' : 'armL', sg = R ? -1 : 1;
    const wig = Math.sin(2 * Math.PI * (a.hz ?? 2.2) * Math.max(0, t - a.at)) * 0.32 * clamp01(w);
    blend(s, { [arm]: [-0.15, 0, sg * (2.55 + wig)], head: [s.head[0], s.head[1], -sg * 0.08] }, w);
  },
  point(s, t, a, E) {
    const o = opts(a, E, { big: true, rise: 0.25, hold: a.dur ?? 0.8 });
    const w = envelope(t, { start: a.at - o.rise, ...o });
    if (!w) return;
    const R = (a.hand ?? 'R') === 'R', arm = R ? 'armR' : 'armL';
    let rot = [-1.5, 0, 0];
    if (a.target) {
      const p = E.point(a.target, t, 'head');
      if (p) rot = aimArm(s, E, R, p);
    }
    blend(s, { [arm]: rot }, w);
  },
  facepalm(s, t, a, E) {
    const o = opts(a, E, { big: true, rise: 0.28, hold: a.dur ?? 0.9 });
    const w = envelope(t, { start: a.at - o.rise, ...o });
    if (!w) return;
    const R = (a.hand ?? 'R') === 'R', arm = R ? 'armR' : 'armL';
    const sy = E.dims.scale?.[1] ?? 1;
    // aim the hand at a point just in front of the brow, in the figure's own frame
    const yaw = s.yaw, c = Math.cos(yaw), sn = Math.sin(yaw);
    const local = { x: R ? -0.18 : 0.18, y: (E.dims.headY + 0.2) * sy + s.y, z: 1.05 };
    const p = { x: s.x + local.x * c + local.z * sn, y: local.y, z: s.z - local.x * sn + local.z * c };
    blend(s, { [arm]: aimArm(s, E, R, p, 0), head: [0.28, 0, 0], lean: 0.1 }, w);
  },
  shrug(s, t, a, E) {
    const o = opts(a, E, { big: true, rise: 0.22, hold: a.dur ?? 0.45, release: 0.35 });
    const w = envelope(t, { start: a.at - o.rise, ...o });
    add(s, { shR: 0.16, shL: 0.16, armR: [-0.4, 0, -0.55], armL: [-0.4, 0, 0.55], head: [0, 0, 0.14] }, w);
  },
  dance(s, t, a, E) {
    if (t < a.at - 0.25) return;
    const bpm = a.bpm ?? E.cfg.acting?.dance?.bpm ?? 120;
    const lt = t - a.at, b = (lt * bpm) / 60;
    const dur = a.dur ?? Infinity;
    const w = clamp01((lt + 0.25) / 0.25) * (lt > dur ? 1 - clamp01((lt - dur) / 0.3) : 1);
    (DANCES[a.name] ?? DANCES.loop1)(s, Math.max(0, b), w);
  },
  /** Body language for an emotion (EMOTIONS), blended in at `at` (the apex) and held for `dur` (or kept). */
  emote(s, t, a, E) {
    const o = opts(a, E, { big: true, rise: 0.35, hold: a.dur ?? Infinity });
    const w = envelope(t, { start: a.at - o.rise, ...o });
    applyEmotion(s, a.emotion ?? 'neutral', w, t);
  },
  /** Swap the whole decal on one frame (B4). Persistent. */
  decal(s, t, a) { if (t >= a.at) s.decal = a.name ?? 'default'; },
  /** A raw pose: any of armR armL legR legL head body ([x, y, z] degrees), lean/twist/roll (degrees), y (units). */
  pose(s, t, a, E) {
    const o = opts(a, E, { rise: a.rise ?? 0.3, hold: a.dur ?? Infinity });
    const w = envelope(t, { start: a.at, ...o });
    const p = {};
    for (const k of ['armR', 'armL', 'legR', 'legL', 'head']) if (a[k]) p[k] = degs(a[k]);
    if (a.body) { p.lean = a.body[0] * D2R; p.twist = (a.body[1] ?? 0) * D2R; p.roll = (a.body[2] ?? 0) * D2R; }
    for (const k of ['lean', 'twist', 'roll']) if (typeof a[k] === 'number') p[k] = a[k] * D2R;
    blend(s, p, w);
  },
  /**
   * Reach one arm toward a target and keep it there (persistent unless `dur`): the arm aims at the target in the
   * figure's own body frame (rest spins and a stoop included, so it works on special rigs such as the Late Guest). A
   * rig with an elbow bends it so the fingertips stop `short` units before the target (default 0.4; a rig without one
   * just aims, so place it out of reach); a rig with fingers curls them (curl 0..1, default 0.7). target: a cast key (its
   * head), an anchor, 'prop:<id>', [x, z] or [x, y, z]; y: aim height override; spin: degrees about the arm (0 = palm
   * down); lean: degrees toward it; rise: seconds to get there (default 1.2; 0 = already there, e.g. frozen mid-reach).
   */
  reach(s, t, a, E) {
    const o = opts(a, E, { rise: 1.2, hold: a.dur ?? Infinity });
    o.ease = a.ease ?? 'sine';
    const w = envelope(t, { start: a.at, ...o });
    if (!w) return;
    const sd = (a.hand ?? 'R') === 'R' ? 'R' : 'L';
    if (a.lean) s.lean += a.lean * D2R * w;
    let p = E.point(a.target, t, 'head');
    if (p && typeof a.y === 'number') p = { ...p, y: a.y };
    const sol = p && E.rig ? reachSolve(s, E, sd === 'R', p, a) : null;
    blend(s, { [`arm${sd}`]: sol ? sol.arm : [-1.5, 0, 0] }, w);
    if (sol) s[`elbow${sd}`] = lerp(s[`elbow${sd}`], sol.elbow, w);
    s[`curl${sd}`] = lerp(s[`curl${sd}`] ?? E.rig?.curl ?? 0, (a.curl ?? 0.7) * 0.6, w);
  },
  /** Hold a prop in a hand from `at` (props: { id, hold: {who, hand} } does it for the whole shot). */
  hold(s, t, a, E) {
    if (t < a.at - 0.3 || (a.dur !== undefined && t > a.at + a.dur + 0.3)) return;
    const o = opts(a, E, { rise: 0.3, hold: a.dur ?? Infinity });
    const w = envelope(t, { start: a.at - 0.3, ...o });
    const R = (a.hand ?? 'R') === 'R';
    const lift = a.pose === 'low' ? [-0.2, 0, 0] : a.pose === 'up' ? [-2.2, 0, 0] : [-1.05, 0, R ? 0.18 : -0.18];
    blend(s, { [R ? 'armR' : 'armL']: lift }, w);
    if (t >= a.at && (a.dur === undefined || t <= a.at + a.dur)) s.holds[R ? 'R' : 'L'] = a.prop ?? a.id;
  },
};
export const NAMES = Object.keys(REGISTRY);

function applyEmotion(s, name, w, t) {
  const e = EMOTIONS[name];
  if (!e || !w) return;
  if (e.pose) blend(s, e.pose, w);
  if (e.breath) s.breath = w > 0.5 ? e.breath : s.breath;
  if (e.tremble) s.tremble += e.tremble * Math.max(0, w);
  if (e.bounce) s.y += e.bounce.amp * Math.abs(Math.sin(Math.PI * e.bounce.hz * t)) * Math.max(0, w);
}

// reach: the arm rotation (minus the rig's rest, as apply adds it back) that aims it at p from its real shoulder, in the
// body's frame (yaw, pitch, build scale, stoop and lean undone), plus a two-bone elbow bend that stops `short` of p
const _X = new THREE.Vector3(1, 0, 0), _Y = new THREE.Vector3(0, 1, 0);
function reachSolve(s, E, right, p, a) {
  const rig = E.rig, sd = right ? 'R' : 'L', arm = rig[`arm${sd}`], rest = rig.rest, sc = new THREE.Vector3(...(E.dims.scale ?? [1, 1, 1]));
  const qFig = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.pitch, s.yaw, s.rollRoot, 'YXZ'));
  const qBody = new THREE.Quaternion().setFromEuler(new THREE.Euler(rest.body[0] + s.lean, rest.body[1] + s.twist, rest.body[2] + s.roll));
  const pivotY = (rig.hips?.position.y ?? 0) + (rig.restPos?.bodyY ?? 0) + s.bob;
  const sh = new THREE.Vector3(arm.position.x, (rig.restPos?.[`arm${sd}`] ?? arm.position.y) + (s[`sh${sd}`] ?? 0), arm.position.z).applyQuaternion(qBody).add(new THREE.Vector3(0, pivotY, 0));
  const shW = sh.multiply(sc).applyQuaternion(qFig).add(new THREE.Vector3(s.x + s.dx * Math.cos(s.yaw), s.y, s.z - s.dx * Math.sin(s.yaw)));
  const d = new THREE.Vector3(p.x, p.y, p.z).sub(shW).applyQuaternion(qFig.invert()).divide(sc).applyQuaternion(qBody.invert());
  const dist = d.length();
  if (dist < 1e-4) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
  q.multiply(new THREE.Quaternion().setFromAxisAngle(_Y, (a.spin ?? 0) * D2R));
  let elbow = 0;
  const el = arm.userData?.elbow;
  if (el) {
    const A = -el.position.y, B = Math.max(0.2, (E.dims.reach ?? arm.userData.length ?? 2 * A) - A);
    const want = Math.max(Math.abs(A - B) + 0.05, dist - (a.short ?? 0.4));
    if (want < A + B - 1e-3) {
      const gamma = Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - want * want) / (2 * A * B)))); // the elbow's inner angle
      const alpha = Math.acos(Math.max(-1, Math.min(1, (A * A + want * want - B * B) / (2 * A * want)))); // the upper arm off the line
      q.multiply(new THREE.Quaternion().setFromAxisAngle(_X, alpha)); elbow = -(Math.PI - gamma);
    }
  }
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ'), r = rest[`arm${sd}`];
  return { arm: [e.x - r[0], e.y - r[1], e.z - r[2]], elbow };
}

// arm rotation (Euler XYZ, rig axes) that points the arm from its shoulder at the world point p
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _down = new THREE.Vector3(0, -1, 0);
function aimArm(s, E, right, p, extraLift = 0) {
  const sx = (right ? -1 : 1) * (E.dims.shoulderX ?? 1.5) * (E.dims.scale?.[0] ?? 1);
  const shY = s.y + (E.dims.shoulderY ?? 3.95) * (E.dims.scale?.[1] ?? 1);
  const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  const sh = { x: s.x + sx * c, y: shY, z: s.z - sx * sn };
  // the world direction into the figure's own frame (undo the yaw)
  const dx = p.x - sh.x, dy = p.y - sh.y + extraLift, dz = p.z - sh.z;
  _v.set(dx * c - dz * sn, dy, dx * sn + dz * c).normalize();
  _q.setFromUnitVectors(_down, _v);
  _e.setFromQuaternion(_q, 'XYZ');
  return [_e.x, _e.y, _e.z];
}

/** A fresh state for a cast entry at t = 0 (before any action). */
function baseState(entry, E) {
  const at = entry.at ?? [0, 0];
  const p = Array.isArray(at) ? { x: at[0], z: at[1] } : E.point(at, 0, 'ground') ?? { x: 0, z: 0 };
  const floor = entry.floor ?? 0; // the ground height the figure stands on (a cast `spot` on a lower anchor sets it)
  const s = { x: p.x, y: floor, z: p.z, floor, yaw: 0, pitch: 0, rollRoot: 0, lean: 0, twist: 0, roll: 0, bob: 0, dx: 0,
    head: [0, 0, 0], armR: [0, 0, 0], armL: [0, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0], shR: 0, shL: 0,
    decal: entry.decal ?? 'default', blink: false, tremble: 0, life: entry.still ? 0 : 1, breath: 'calm', breathPeriod: 0, breathAmp: 1,
    holds: {}, sitting: 0, elbowR: 0, elbowL: 0, curlR: null, curlL: null,
    size: 1, hidden: false, wings: null, flap: 0, flapAmp: 0.55, rollC: 0, mount: null, mountW: 0, mountOff: null, mountYaw: 0, mountSit: true };
  const f = E.facing(entry.facing ?? 0, 0, s);
  if (f !== undefined) s.yaw = f;
  return s;
}

/**
 * One cast member in one shot. env: { cfg, fps, point(spec, t, kind) -> {x,y,z}|null, facing(spec, t, s) -> yaw|undefined }.
 * Actions must already be in seconds from the shot start (Node resolved every anchor).
 */
export function makeActor(key, fig, entry, actions, env) {
  const rig = fig.userData.rig;
  const dims = { ...rig.dims, shoulderX: env.cfg.figure?.arm?.shoulder?.[0] ?? 1.5, shoulderY: env.cfg.figure?.arm?.shoulder?.[1] ?? 3.95 };
  if (rig.face === null) { dims.shoulderX = 1.9; dims.shoulderY = 8.66; }
  const mine = actions.filter((a) => a.who === key && REGISTRY[a.do]).map((a) => ({ ...a, at: a.at ?? 0 }))
    .sort((p, q) => (p.at - (p.do === 'walk' || p.do === 'run' ? 0 : 0)) - q.at);
  const unknown = actions.filter((a) => a.who === key && !REGISTRY[a.do]).map((a) => a.do);
  const E = { ...env, dims, key, rig };
  const A = env.cfg.acting ?? {};
  const seed = [...key].reduce((h, c) => h + c.charCodeAt(0), 0) * 0.37;

  function state(t) {
    const s = baseState(entry, E);
    if (entry.emotion && entry.emotion !== 'neutral') applyEmotion(s, entry.emotion, 1, t);
    for (const a of mine) REGISTRY[a.do](s, t, a, E);
    // the life layer: breathing + head nod + slow weight drift (C3), scaled by s.life; fear breathes faster and bigger
    const IB = A.idleBreath ?? {}, FR = A.fear ?? {};
    const fear = s.breath === 'fear';
    const period = s.breathPeriod || (fear ? mid(FR.breathPeriod, 1.4) : s.breath === 'slow' ? mid(IB.period, 3.2) * 1.3 : mid(IB.period, 3.2));
    const amp = (IB.amp ?? 0.023) * (fear ? FR.breathScale ?? 1.3 : 1) * s.breathAmp * s.life;
    const b = Math.sin((2 * Math.PI * t) / period + seed);
    s.bob += amp * b;
    s.head[0] += (IB.nod ?? 0.02) * s.life * Math.sin((2 * Math.PI * t) / period + seed + 0.6);
    s.roll += 0.012 * s.life * noise1(t, seed, 0.25);
    s.head[2] += 0.01 * s.life * noise1(t, seed + 3, 0.2);
    if (s.tremble > 0) {
      const hz = mid(FR.trembleHz, 9), ampU = mid(FR.trembleAmp, 0.02) * s.tremble;
      const n = (k) => noise1(t, seed + k, hz);
      const r = ampU / 1.8; // units at the hand -> radians at the shoulder (arm about 1.8 long)
      s.armR[0] += r * n(1); s.armR[2] += r * n(2); s.armL[0] += r * n(3); s.armL[2] += r * n(4);
      s.head[0] += r * 0.6 * n(5); s.head[1] += r * 0.6 * n(6); s.bob += ampU * 0.3 * n(7);
    }
    return s;
  }

  const baseScale = fig.scale.clone();
  function apply(t) {
    const s = state(t);
    const R = rig.rest;
    fig.position.set(s.x + s.dx * Math.cos(s.yaw), s.y, s.z - s.dx * Math.sin(s.yaw));
    fig.rotation.set(s.pitch, s.yaw, s.rollRoot, 'YXZ');
    if (s.rollC && s.rollRoot) { // a barrel roll turns about the body's centre, not the feet
      const th = s.rollRoot, c = s.rollC;
      fig.position.x += c * Math.sin(th) * Math.cos(s.yaw); fig.position.z -= c * Math.sin(th) * Math.sin(s.yaw); fig.position.y += c * (1 - Math.cos(th));
    }
    fig.scale.copy(baseScale).multiplyScalar(Math.max(1e-4, s.size));
    fig.visible = !s.hidden && s.size > 1e-3;
    rig.body.rotation.set(R.body[0] + s.lean, R.body[1] + s.twist, R.body[2] + s.roll);
    rig.body.position.y = (rig.restPos.bodyY ?? 0) + s.bob;
    rig.head.rotation.set(R.head[0] + s.head[0], R.head[1] + s.head[1], R.head[2] + s.head[2]);
    for (const k of ['armR', 'armL', 'legR', 'legL']) rig[k].rotation.set(R[k][0] + s[k][0], R[k][1] + s[k][1], R[k][2] + s[k][2]);
    rig.armR.position.y = rig.restPos.armR + s.shR; rig.armL.position.y = rig.restPos.armL + s.shL;
    for (const sd of ['R', 'L']) { // rigs with elbows and fingers (specials): reach bends and curls them
      const el = rig[`arm${sd}`].userData?.elbow; if (el) el.rotation.x = s[`elbow${sd}`];
      const fs = rig[`fingers${sd}`]; if (fs) { const c = s[`curl${sd}`] ?? rig.curl ?? 0; for (const f of fs) for (const j of f) j.rotation.x = c; }
    }
    // wings: a beast's spread (0 folded .. 1 open) plus the beat; rigs without wings beat their arms
    const beat = s.flap ? s.flapAmp * Math.sin(2 * Math.PI * s.flap * t + seed) : 0;
    if (rig.wings && rig.setWings) {
      if (s.wings !== null || beat) rig.setWings(s.wings ?? rig.wingsRest ?? 0.25);
      if (beat) { rig.wings[0].rotation.z -= beat; rig.wings[1].rotation.z += beat; rig.body.position.y -= 0.25 * beat; }
    } else if (s.flap) { rig.armR.rotation.z -= 0.9 + beat * 1.4; rig.armL.rotation.z += 0.9 + beat * 1.4; }
    if (rig.face) rig.face.set(s.blink && rig.face.materials.blink ? 'blink' : s.decal);
    else if (rig.blink) rig.blink(s.blink ? 1 : 0);
    if (s.mount && E.mountFrame) { // ride a moving mount: hips on its saddle, exactly, whatever it does
      const m = E.mountFrame(s.mount, t);
      if (m) {
        const sy = E.dims.scale?.[1] ?? 1, off = s.mountOff ?? [0, 0, 0];
        const hip = new THREE.Vector3(off[0], (off[1] ?? 0) - (s.mountSit === false ? 0 : (E.dims.hipY - 0.15) * sy), off[2] ?? 0).applyQuaternion(m.quat).add(m.pos);
        const q = m.quat.clone().multiply(new THREE.Quaternion().setFromAxisAngle(_Y, s.mountYaw));
        const k = s.mountW;
        fig.position.lerp(hip, k); fig.quaternion.slerp(q, k);
      }
    }
    fig.updateMatrixWorld(true);
    return s;
  }
  return { key, fig, rig, entry, actions: mine, unknown, state, apply };
}
