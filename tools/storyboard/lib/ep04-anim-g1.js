// Part 4 ('Never Dark') step 4, group G1 (setups S01, S02, S03, S04; beats B01-B06 up to the cut on 'So'): the motion
// for those four shot modules. Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE ONLY: it imports
// the shared libs read-only and changes nothing they build. Every function is a pure function of time, so any frame
// renders alone. THE MONSTER IS NEVER POSED HERE: the modules build it once with lib/ep04-set.js makeFrozenGuest (Part 3's
// freeze pose, lib/ep03-guest-pose.js unchanged) and never touch it again: it is lit in every frame, so it never moves.
//
//   SEGS_G1 / segOfG1(params, shot)   G1's segments of edit/timeline.json (frame0, frames, beat); which one a module plays
//                                     (render_timeline.py passes { segment, seg, dur, fps }; still mode passes neither)
//   brodyB13(T)                       Brody's state on S01/S02 at episode time T: { turnK, dip, lean } (B01-B03)
//   liveBeam(scene, L, guest, brody)  the beam rig of lightStateP4 ('beam-held' / 'beam-raised') made live: move the bulb
//                                     (key, Brody-only fill, the touch on its third fingertip) and re-aim the fill at
//                                     Brody's head as he moves (the stills aim it at their own pose)
//   raiseAtS03(T) / dimAt(T) / flatLookAt(T)   S03's raise (the state's raiseK), B05's dim, the flat look on 'maybe'
//   S01B_PUSH / pushS01b(t)           S01b's very slow push-in (exactly the approved framing at S01-b06's frame)
//   S04: rigSnap / rigApply / S04_KEYS / s04Channels(f) / s04Pose(...)   Brody's end of the turn, the look up on 'Bro.',
//                                     the jab on 'room', the duck (see the notes on S04_KEYS)
//
// TIMES: local t (s) from the segment's first frame (frame0 / 30); episode T = frame0 / 30 + t; beat time = T - beat.t0.
// Every timed event sits on edit/timeline.json's frames (events listed per segment in the notes below).
import * as THREE from 'three';
import { EASE, remap, clamp01, lerp } from './anim.js';
import { spline, bump } from './ep03-anim-g4.js';
import { beamTouch } from './ep03-anim-g6.js';
import { brodyHeadPoints, guestFingertip } from './ep03-set.js';
import { BEATS_P4, WORDS_P4, CREEP_P4, p4State, beamFromRaise, SHADOW_P4, setBrodyTurnP4 } from './ep04-set.js';
import { TIP_TOUCH } from '../scenes/ep03/S19.js';

export { EASE, remap, clamp01, lerp, spline, bump };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FPS = 30;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep04/edit/timeline.json (the source of truth; segOfG1 asserts params.dur against it).
export const SEGS_G1 = {
  S01a: { frame0: 0, frames: 52, seg: 'a', beat: 'B01' },     // B01, frame 0 = Part 3's last picture (match_part3 view offset)
  S02a: { frame0: 52, frames: 85, seg: 'a', beat: 'B02' },    // B02, the close: the creep
  S03a: { frame0: 137, frames: 80, seg: 'a', beat: 'B03' },   // B03 to the cut on 'His': Milo lifts the light
  S02b: { frame0: 217, frames: 67, seg: 'b', beat: 'B03' },   // B03 from 'His': the edge slides down as the light rises
  S04: { frame0: 284, frames: 77, seg: null, beat: 'B04' },   // B04 side-on: the end of the turn, 'Bro.', the jab, the duck
  S03b: { frame0: 361, frames: 102, seg: 'b', beat: 'B05' },  // B05 to the cut on 'Then': the dim, the flat look
  S01b: { frame0: 494, frames: 93, seg: 'b', beat: 'B06' },   // B06 to the cut on 'So': it alone in the dimmed beam
};
const beatT0 = (id) => BEATS_P4.find((b) => b.id === id).t0;
export function segOfG1(params, shot) {
  const id = params.segment ?? null;
  if (id == null) return { anim: false };
  const s = SEGS_G1[id];
  if (!s || !id.startsWith(shot)) throw new Error(`${shot}: unknown segment ${id}`);
  if (params.dur && Math.abs(params.dur * FPS - s.frames) > 0.01) throw new Error(`${id}: dur ${params.dur} != ${s.frames} frames (edit/timeline.json)`);
  const T0 = s.frame0 / FPS, b0 = beatT0(s.beat);
  return { anim: true, id, ...s, T0, ep: (t) => T0 + t, bt: (t) => T0 + t - b0 };
}
// the motion-blur sub-frames for the output frame at local t: ranges [[f0, f1, n], ...] (inclusive local frames)
export const subsG1 = (ranges, def = 1) => (t) => { const f = Math.round(t * FPS + 1e-6); for (const [a, b, n] of ranges) if (f >= a && f <= b) return n; return def; };

// ------------------------------------------------------------------------------------------------ Brody, B01-B03 (S01, S02)
// The approved stills fix the numbers (lib/ep04-set.js p4State, TURN_P4, CREEP_P4): S01.png turnK 0 (Part 3's freeze);
// S01-end / S02.png turnK 0.35, the flinch held (dip -0.15, lean -0.16); S02-end turnK 0.7, dip -0.09, lean -0.02;
// S02-b03 B03's turn (0.7 -> 0.8 over the beat). Between them, for the clips:
//   - THE TURN is one continuous move from frame 0 through the cut into the close (monotone PCHIP through the stills'
//     numbers: 0 at f0, 0.35 at B01's end, 0.7 on 'it moves.' (the timeline's 'nearest', episode f109 = S02a local
//     f57), then held still to the cut ('it moves.' lands on stillness); B03 (S02b) is p4State's own ease 0.7 -> 0.8.
//   - THE FLINCH (B01): down and away over the first 9 frames (smoothstep, half the peak speed of the step-3 ease.out:
//     a startle, readable, not a pop), reached on the timeline's 'gap-open' frame (f9, 0.3 s), then held.
//   - THE CREEP (B02, S02a): he straightens out of the flinch and leans back into the turn from the cut (f52) to
//     'nearest' (f109), smoothstep: the top edge of his head shadow climbs the wall toward its fingers (169 -> 61 px
//     under them in the close), then holds still to the cut. B03 holds the end values.
export const B13 = { flinchEnd: 0.3, cutA: 52 / FPS, nearest: 1.7333 + 1.8967, turnKeys: [[0, 0], [51.9, 0.35], [108.9, 0.7]] };
export function brodyB13(T) {
  const b03 = beatT0('B03');
  if (T >= b03) { const s = p4State('B03', T - b03); return { turnK: s.turnK, dip: CREEP_P4.dipEnd, lean: CREEP_P4.leanEnd }; }
  const turnK = spline(B13.turnKeys, T);   // keys in episode frames (spline reads t * FPS)
  let dip, lean;
  if (T < B13.cutA) { const e = EASE.smooth(remap(T, 0, B13.flinchEnd)); dip = CREEP_P4.dipLow * e; lean = CREEP_P4.leanLow * e; }
  else { const e = EASE.smooth(remap(T, B13.cutA, B13.nearest)); dip = lerp(CREEP_P4.dipLow, CREEP_P4.dipEnd, e); lean = lerp(CREEP_P4.leanLow, CREEP_P4.leanEnd, e); }
  return { turnK, dip, lean };
}
/**
 * Pose Brody for episode time T (brodyB13) with lib/ep04-set.js setBrodyTurnP4, stateless. setBrodyTurnP4 is written for
 * one call per figure (the stills): its lean step reads the body's current rotation (setBrody resets only the yaw), so
 * a second call would counter-roll the legs from the previous frame's lean and they drift off their planted pivots
 * (0.33 at the hip by S01a's end). The body's roll is zeroed first, so every frame is exactly the still at that state.
 */
export function setBrodyB13(brody, T) {
  const b = brodyB13(T);
  brody.userData.rig.body.rotation.z = 0;
  setBrodyTurnP4(brody, b.turnK, { dip: b.dip, lean: b.lean });
  return b;
}
// S02b's bulb: Milo's raise (B03 raise [0.3, 'hand'], the state's ease), seen in the close as the cheat bulb rising
export const raiseB03 = (bt) => p4State('B03', bt).raiseK;
export const bulbS02b = (bt) => beamFromRaise(raiseB03(bt), SHADOW_P4.closeCheat);
// (Fix phase, sync review) the close's cheat bulb on its OWN local curve: S02b opens with the bulb where the held beam
// had it (the edge at S02-end's height, 61 px under the lowest fingertip, continuous with the close before the S03a
// cutaway), then rises EASE.inOut over local f0-f42 to closeCheat, landing on 'hand.' (episode f259), so 'His shadow
// drops below its hand' plays as the edge sliding about 150 px (at 1080) down the wall on screen; held to the cut
// (S02-b03 = local f65 is unchanged: k = 1 there, as before). S03a (Milo's own raise, another lens) is untouched.
export const S02B_SLIDE = { from: 0, to: 42 };
export const bulbS02bLocal = (t) => beamFromRaise(EASE.inOut(remap(t * FPS, S02B_SLIDE.from, S02B_SLIDE.to)), SHADOW_P4.closeCheat);

// ------------------------------------------------------------------------------------------------ the live beam
// lib/ep04-set.js beamRig builds, for 'beam-held' / 'beam-raised' / 'beam-dim': the key spot at `from` aimed at BEAM_AIM,
// the Brody-only cold fill (from the bulb, aimed between his head top and its lowest fingertip, 0.6 toward the wall),
// and the touch on its third fingertip (lib/ep03-anim-g6.js beamTouch: a gobo spot on the beam's own ray). The stills
// build them for their own pose and bulb; here they follow:
//   aim()       re-aims the fill at Brody's head as he turns (the same formula as beamRig, so a frame at a still's pose
//               is the still's light exactly)
//   from(p)     moves the bulb: the key and the fill move; the touch is rebuilt on the new ray (its gobo is the
//               fingertip's silhouette seen from the spot: a moved spot needs a new one). The light count never changes
//               (no shader rebuild); the old touch's texture and shadow map are freed.
export function liveBeam(scene, L, guest, brody) {
  const part = guest.userData.rig.fingersL[TIP_TOUCH.finger][3];
  const tips = () => [0, 1, 2].map((f) => guestFingertip(guest, 'L', f)).sort((a, b) => a.y - b.y)[0];
  const tipLow = tips();   // the monster never moves: measured once
  let touch = null; scene.traverse((o) => { if (o.name === 'G6_BEAM_TOUCH') touch = o; });
  let last = L.from.clone();
  const api = {
    aim() {
      if (!L.brodyFill || !brody) return;
      const bh = brodyHeadPoints(brody);
      L.brodyFill.target.position.copy(bh.top.clone().lerp(tipLow, 0.4).add(V(0.6, 0, 0)));
      L.brodyFill.target.updateMatrixWorld(true);
    },
    from(p) {
      if (p.distanceToSquared(last) < 1e-12) return;
      last = p.clone();
      L.key.position.copy(p); L.key.updateMatrixWorld(true); L.key.target.updateMatrixWorld(true);
      if (L.brodyFill) { L.brodyFill.position.copy(p); L.brodyFill.updateMatrixWorld(true); }
      if (touch) {
        scene.remove(touch, touch.target);
        if (touch.map) touch.map.dispose();
        if (touch.shadow && touch.shadow.map) touch.shadow.map.dispose();
        touch = beamTouch(scene, L.key, part, { from: p, k: TIP_TOUCH.k, back: TIP_TOUCH.back });
      }
    },
  };
  return api;
}

// ------------------------------------------------------------------------------------------------ S03: Milo (B03, B05)
// raiseK: the state's own raise (B03: EASE.inOut from 0.3 s to 'hand'; B05: 1). S03a ends at raiseK ~0.81 (S03-end's
// look, the light at head height and rising), S03b holds it up (1).
export const raiseAtS03 = (beat, bt) => (beat === 'B03' ? p4State('B03', bt).raiseK : 1);
// B05: the bulb sags: yellows and dims a touch, then steadies weaker (the state's dim [0.3, 1.3], EASE.out).
export const dimAt = (beat, bt) => (beat === 'B05' ? p4State('B05', bt).dimK : 0);
// THE FLAT LOOK (B05, on 'maybe' = S03b local f73): his eyes leave the beam's far end and go up to the bulb, his head
// tipping up to it; the face goes from scared to deadpan on the way (on f70, mid-move, so the change rides the motion).
// Anticipation-free and unhurried (8 frames, smoothstep), landing on f73, held to the cut (S03-b05 = the last frame).
export const FLAT = { f0: 65, f1: 73, face: 70 };
export function flatLookAt(seg, t) {
  if (!seg || seg.id !== 'S03b') return { k: 0, deadpan: false };
  const f = t * FPS;
  return { k: EASE.smooth(remap(f, FLAT.f0, FLAT.f1)), deadpan: f >= FLAT.face - 1e-6 };
}

// ------------------------------------------------------------------------------------------------ S01b: the slow push
// B06, it alone in the dimmed beam: nothing moves; the lens creeps in along its axis (about 2% of the distance over the
// shot, smoothstep), exactly the approved S01 framing on S01-b06's frame (local f30, beat 1.0). The beam is untouched.
export const S01B_PUSH = { units: 0.3, stillFrame: 29.5 };
export function pushS01b(t, frames) {
  const e = (f) => EASE.smooth(remap(f, 0, frames - 1));
  return S01B_PUSH.units * (e(t * FPS) - e(S01B_PUSH.stillFrame));
}

// ------------------------------------------------------------------------------------------------ S04: rig snapshots
// A snapshot of a figure's rig: every part's local position and quaternion (root, body, head, arms, legs).
const PARTS = ['body', 'head', 'armR', 'armL', 'legR', 'legL'];
export function rigSnap(fig) {
  const r = fig.userData.rig, out = { root: { p: fig.position.clone(), q: fig.quaternion.clone() } };
  for (const k of PARTS) out[k] = { p: r[k].position.clone(), q: r[k].quaternion.clone() };
  return out;
}
export function rigApply(fig, s) {
  const r = fig.userData.rig;
  fig.position.copy(s.root.p); fig.quaternion.copy(s.root.q);
  for (const k of PARTS) { r[k].position.copy(s[k].p); r[k].quaternion.copy(s[k].q); }
  fig.updateMatrixWorld(true);
}

// S04 KEYS (local frames; edit/timeline.json S04: 'side-on' f0, 'look-up' f15 on 'Bro.', 'thumb-jab' f53 on 'room',
// 'duck' f62, S04-end = the last frame f76; 'That's' starts at f41.5). A cut on action: S02b ends on his hands over his
// mouth mid-turn; here every move of the lead is already under way on f0 (keyed from before the cut), so nothing starts
// from a dead stop on the cut.
//   THE END OF THE TURN (f0-f14): he starts 0.2 rad short of facing it (0.28 eight frames before the cut, so he is
//     already turning), his head leading 0.33 further; the waist decelerates onto it by f14. The feet never slide: each
//     foot steps (lifted 0.12, set down) from its old stance to the new, the right f3-f9, the left f8-f14.
//   THE HANDS come down from his mouth (S02b's pose: brodyHandsOverMouth + Part 3's tucked right elbow) to his sides
//     ([-10, 12]: 43 % down on f0), each by its own side (sideR a little behind him, sideL a little in front: his back is
//     0.5 from the front wall, z 10, and the left elbow would graze it; a quadratic slerp): across his front they would
//     pass within 20 px (phone) of its legs on screen.
//   THE LOOK UP lands on 'Bro.' (f15): the head swings from the over-mouth look (led toward it) to S04.png's look up at
//     it (lookAtP4: its shoulder and the arm rising from it), [-14, 15]: half way up on f0 (an upright head here is
//     inside 20 px of its arm); a small dip (chin down 0.03, f2-f7: the anticipation), 0.05 rad overshoot back on f15,
//     settled by f20.
//   'THAT'S' (f41.5): the indignant puff: his shoulders and head rise 0.05 (f38-f45), and drop into the jab.
//   THE JAB on 'room' (f53 = S04.png exactly): the right (wristband) arm winds down, out and a little back f43-f48 (the
//     anticipation, 0.17 s; the hand stays 0.18 off the front wall at z 10), then jabs down and forward at its feet in his doorway (JAB_S04), accelerating, arriving on
//     f53; it rebounds 0.07 rad back toward the wind-up (f55, away from its legs: a follow-through past JAB_S04 would
//     come within 20 px of them) and settles onto JAB_S04 by f59, held to the duck.
//   THE DUCK (f62-f76, EASE.inOut): the whole body leans out about the hips with the step along the wall (DUCK_S04), head
//     down, eyes up on it (S04-end on the last frame, f76: the still's numbers, but for the weight shift in s04Pose: the
//     near (left) foot stays planted where it stood, never sliding or sinking, and the right foot comes up off the floor).
export const S04_KEYS = {
  twist: [[-8, 0.28], [0, 0.2], [14, 0]],           // rad, the body's remaining turn (relative to facing it)
  stepR: [3, 9], stepL: [8, 14], stepLift: 0.12, stepSwing: 0,
  headLead: -0.33,                                   // rad, the head's extra turn toward it (fades out with the look)
  hands: [-10, 12], sideR: [-0.55, -0.8, -0.25], sideL: [0.55, -0.8, 0.1],   // the side directions: body frame
  look: [-14, 15], dip: [[2, 0], [7, 0.03], [15, -0.05], [20, 0]],   // + = chin down (head-local pitch), on top of the look
  puff: [[38, 0], [45, 0.05], [50, 0.05], [53, 0]],
  jab: { hang: 43, wind: 48, apex: 53, peak: 55, settle: 59 }, windDir: [0.35, -0.9, 0.15], over: 0.07,   // windDir: world
  duck: [62, 76], duckLift: 0,
};
const slerpQ = (a, b, k) => a.clone().slerp(b, k);
const qy = (a) => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
const qx = (a) => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), a);
/** The S04 channels at local frame f (pure). */
export function s04Channels(f) {
  const K = S04_KEYS, t = f / FPS;
  const sm = (a, b) => EASE.smooth(remap(f, a, b));
  const twist = spline(K.twist, t);
  // a leg's stance yaw: where it stood at f0 (aligned with the body then) until its step, then 0 (facing it)
  const s0 = spline(K.twist, 0);
  const stance = (st) => ({ s: s0 * (1 - sm(st[0], st[1])), lift: bump(f, st[0], st[1]) });
  const sR = stance(K.stepR), sL = stance(K.stepL);
  const jab = (() => {   // hang -> wind (eased), wind -> JAB (accelerating, lands on the apex), JAB -> over -> JAB
    const J = K.jab;
    if (f <= J.hang) return { seg: 0, k: 0 };
    if (f <= J.wind) return { seg: 1, k: EASE.inOut(remap(f, J.hang, J.wind)) };
    if (f <= J.apex) return { seg: 2, k: EASE.in(remap(f, J.wind, J.apex)) * 0.6 + 0.4 * remap(f, J.wind, J.apex) };
    return { seg: 3, k: f <= J.peak ? EASE.out(remap(f, J.apex, J.peak)) : 1 - EASE.inOut(remap(f, J.peak, J.settle)) };
  })();
  return {
    twist, sR: sR.s, sL: sL.s, liftR: sR.lift, liftL: sL.lift,
    hands: sm(K.hands[0], K.hands[1]), look: sm(K.look[0], K.look[1]), lead: K.headLead * (1 - sm(K.look[0], K.look[1])),
    dip: spline(K.dip, t), puff: spline(K.puff, t), jab,
    duck: EASE.inOut(remap(f, K.duck[0], K.duck[1])), duckLift: K.duckLift * bump(f, K.duck[0], K.duck[1]),
  };
}
/**
 * Pose Brody on S04 at local frame f (pure; rebuilds from the snapshots every call, so sub-frames are exact).
 * keys: { base (standAt only), mouth (hands over mouth + tuck), jab (S04.png's look + jab + left arm), end (S04-end),
 *         hangR (the right arm hanging: rotation (0.05, 0, -0.1)), wind / over (the jab's wind-up and overshoot arm quats),
 *         lean, splayL, splayR (S04-end's numbers) }.
 */
export function s04Pose(brody, keys, f) {
  const r = brody.userData.rig, c = s04Channels(f), B = keys.base, E = keys.end;
  rigApply(brody, B);
  // root: the duck's step along the wall (S04-end's root, y included)
  brody.position.lerpVectors(B.root.p, E.root.p, c.duck);
  // body: the remaining turn (twist about the vertical) and the duck's lean about the hips
  const lean = keys.lean * c.duck;
  r.body.rotation.set(0, c.twist, lean);
  r.body.position.set(2 * Math.sin(lean), 2 - 2 * Math.cos(lean), 0);
  // legs: planted stance yaw (s - twist in the body frame, pivot rotated with it), the steps' lift and swing, the duck's splay
  for (const [leg, s, lift, splay, key] of [[r.legR, c.sR, c.liftR, keys.splayR * c.duck, 'legR'], [r.legL, c.sL, c.liftL, keys.splayL * c.duck, 'legL']]) {
    const y = s - c.twist, p0 = B[key].p;
    leg.position.set(p0.x * Math.cos(y) + p0.z * Math.sin(y), p0.y + S04_KEYS.stepLift * lift + (leg === r.legR ? c.duckLift : 0), -p0.x * Math.sin(y) + p0.z * Math.cos(y));
    leg.rotation.set(-S04_KEYS.stepSwing * lift, y, splay - lean);
  }
  // head: the over-mouth look (led toward it) -> S04.png's look up, the dip/overshoot, then the duck's head
  const hm = keys.mouth.head, hj = keys.jab.head;
  const qLead = qy(c.lead).multiply(hm.q.clone());
  let qh = slerpQ(qLead, hj.q, c.look).multiply(qx(c.dip));
  qh = slerpQ(qh, E.head.q, c.duck);
  r.head.quaternion.copy(qh);
  r.head.position.lerpVectors(hm.p, B.head.p, c.hands); r.head.position.y += c.puff;
  // arms: from the mouth down to the sides; the right arm's jab; the duck's arms
  r.armL.position.lerpVectors(keys.mouth.armL.p, B.armL.p, c.hands); r.armL.position.y += c.puff * 0.8;
  r.armR.position.lerpVectors(keys.mouth.armR.p, B.armR.p, c.hands); r.armR.position.y += c.puff * 0.8;
  r.armL.quaternion.copy(keys.sideL ? slerpQ(slerpQ(keys.mouth.armL.q, keys.sideL, c.hands), slerpQ(keys.sideL, keys.jab.armL.q, c.hands), c.hands)
    : slerpQ(keys.mouth.armL.q, keys.jab.armL.q, c.hands));
  // the hands come down by his sides, a little behind (quadratic slerps through keys.sideR / sideL), not across his front
  // (where its legs are, on screen)
  let qR = keys.sideR ? slerpQ(slerpQ(keys.mouth.armR.q, keys.sideR, c.hands), slerpQ(keys.sideR, keys.hangR, c.hands), c.hands)
    : slerpQ(keys.mouth.armR.q, keys.hangR, c.hands);
  const J = c.jab;
  if (J.seg === 1) qR = slerpQ(keys.hangR, keys.wind, J.k);
  else if (J.seg === 2) qR = slerpQ(keys.wind, keys.jab.armR.q, J.k);
  else if (J.seg === 3) qR = slerpQ(keys.jab.armR.q, keys.over, J.k);
  r.armR.quaternion.copy(qR);
  r.armL.quaternion.copy(slerpQ(r.armL.quaternion.clone(), E.armL.q, c.duck));
  r.armR.quaternion.copy(slerpQ(r.armR.quaternion.clone(), E.armR.q, c.duck));
  brody.updateMatrixWorld(true);
  // THE WEIGHT SHIFT (the duck): S04-end's lean rolls him about the middle of his hips, which drops his left hip and would
  // sink the near (left) slide 0.37 into the boards (the still's own left leg, low in the dark). Here the left foot stays
  // planted: the whole figure rises by what it would sink (only ever up), so as he leans onto the left leg the right foot
  // comes up off the floor (his kick out along the wall). The only difference from S04-end: the figure 0.37 higher on f76.
  let rise = 0;
  if (keys.restLow != null && c.duck > 0) {
    const low = new THREE.Box3().setFromObject(r.legL).min.y;
    if (low < keys.restLow) { rise = keys.restLow - low; brody.position.y += rise; brody.updateMatrixWorld(true); }
  }
  return { ...c, rise };
}
