// Part 3 ('It Looks Back') step 4, group G6 (setups S19, S20; beats B17-B19, the peak and the freeze): motion helpers
// for those two shot modules. Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE ONLY: it imports
// the shared libs read-only and changes nothing they build. Every function is a pure function of time, so any frame
// renders alone. The monster is NEVER posed here: S19.js poses it with lib/ep03-guest-pose.js poseGuest(guest, epT) on
// every sub-frame (in Brody's doorway it is the one frozen S19 pose, f1703 to the end).
//
//   SEGS / segOf(params, shot)   the G6 segments of edit/timeline.json (frame0, frames); which one a module plays
//   brodyAt(epT)                 Brody's state on S19 at episode time epT: { body, head, hunch, nod, breath }
//                                B17 (S19a/S19b): breath held for 0.6 s after the scare peak, then tiny fear breathing
//                                (zero at S19.png's frame); B18 from 'Don't' (S19c, FIX 5): the quarter turn toward his door
//                                (head and shoulders, the shoulders hunching up), through S19-b18's numbers at local f22,
//                                a ~3 degree head overshoot, dead still f37-f41 on S19-end's numbers (the freeze frame)
//   setBrody(brody, st)          apply a state ABSOLUTELY (rebuilds from the staged base every call; sub-frame safe).
//                                The turn is a waist twist: the body node turns, the legs counter-turn about the same
//                                axis and keep their world pivots, so the feet stay planted (no foot slide)
//   brodyOnlyFill(...)           FIX 5/6 READABILITY: a dim cold light from the flashlight's bulb whose shadow map the
//                                monster never enters (its meshes skip that light's shadow pass), so the wall inside the
//                                monster's own arm shadow is lifted a little and Brody's head shadow stays dark: the edge
//                                of HIS shadow reads inside ITS shadow (see the note on the function)
//   fineShadowGap(...)           ep03-set.js screenShadowGap at 1 px steps (the step-3 reports used 4 px steps)
//   miloAt(t)                    S20: Milo's head gesture on 'Brody.' (apex on its frame, f7; S20.png at f9) + breathing
import * as THREE from 'three';
import { EASE, remap, clamp01, lerp } from './anim.js';
import { spline } from './ep03-anim-g4.js';
import { screenShadowGap } from './ep03-set.js';

export { EASE, remap, clamp01, lerp, spline };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FPS = 30;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep03/edit/timeline.json (the source of truth; segOf asserts params.dur against it).
export const SEGS = {
  S19a: { frame0: 1818, frames: 116, seg: 'a', beat: 'B17' },   // the hard cut on the scare peak, wide
  S19b: { frame0: 1934, frames: 76, seg: 'b', beat: 'B17' },    // FIX 6: the close (variant 'close'), the gap before 'If'
  S20: { frame0: 2010, frames: 35, seg: null, beat: 'B18' },    // Milo behind the flashlight, 'Brody.'
  S19c: { frame0: 2045, frames: 42, seg: 'c', beat: 'B18' },    // FIX 5: from 'Don't', the turn; its last frame is the freeze
};
// render_timeline.py passes { segment: 'S19c', seg: 'c' }. Still mode (render.js) passes neither: the module then keeps
// its storyboard behaviour (tag params) and renders a still.
export function segOf(params, shot) {
  let id = params.segment ?? null;
  if (id == null && params.anim && params.seg) id = shot + params.seg;
  if (id == null && params.anim) id = shot;
  if (id == null) return { anim: false };
  const s = SEGS[id];
  if (!s || !id.startsWith(shot)) throw new Error(`${shot}: unknown segment ${id}`);
  if (params.dur && Math.abs(params.dur * FPS - s.frames) > 0.01) throw new Error(`${id}: dur ${params.dur} != ${s.frames} frames (edit/timeline.json)`);
  return { anim: true, id, ...s };
}
export const epTime = (id, t) => SEGS[id].frame0 / FPS + t;

// ------------------------------------------------------------------------------------------------ Brody on S19
// The approved stills' turn numbers (S19.js TAGS): '' B17 (0, 0, 0), 'b18' (0.12, 0.25, 0.06), 'end' (0.25, 0.5, 0.13).
// FIX PHASE (step-4 look review, nice): the body twist +0.06 rad at the end (0.12 -> 0.15 at b18, 0.25 -> 0.31 at the
// freeze), so the shoulders read the turn faster at phone size.
export const TURN = { b17: { body: 0, head: 0, hunch: 0 }, b18: { body: 0.15, head: 0.25, hunch: 0.06 }, end: { body: 0.31, head: 0.5, hunch: 0.13 } };
// Episode frames of the approved stills on screen: S19.png = B17 t 1.0 (S19a local f30); S19-b18.png = S19c local f22;
// S19-end.png = S19c local f41 (the clip's last frame, which the FREEZE holds).
export const STILL_FRAMES = { s19: 1848, b18: 2067, end: 2086 };
// Fear breathing (VIDEO_RULES C3: 1.15-1.6 s cycle at ~1.3x the calm amplitude): the shoulders and head rise and fall
// (the hunch channel) and the head nods a hair. Tiny on purpose: 'nothing moves in B17 except tiny breathing'.
const BREATH = { period: 1.4, hunch: 0.022, nod: 0.012 };
// After the scare peak (f1818) the breath is HELD (C3: a breath-held stillness after a scare), the breathing eases in
// over B17 local 0.6-1.4 s; it is exactly 0 at S19.png's frame (the sine is anchored there). In S19c it fades out over
// local f1-f12 (he holds his breath as he turns) so S19-b18 (f22) and S19-end (f41) are exact.
const B17_IN = [1818 + 18, 1818 + 42];
const B18_OUT = [2045 + 1, 2045 + 12];
export function breathAt(epT) {
  const f = epT * FPS;
  let env = 0;
  if (f >= B17_IN[0] && f < 2045) env = EASE.smooth(remap(f, B17_IN[0], B17_IN[1]));
  else if (f >= 2045) env = 1 - EASE.smooth(remap(f, B18_OUT[0], B18_OUT[1]));
  return env * Math.sin(2 * Math.PI * (epT - STILL_FRAMES.s19 / FPS) / BREATH.period);
}
// THE TURN (S19c local frames; FIX 5). Starts on 'Don't' (local f1, the onset is 19 ms into f0), passes S19-b18's
// numbers at f22 exactly, the head overshoots ~3 degrees at f31 and settles, and everything is exactly S19-end's numbers
// from f37 (dead still f37-f41: the freeze frame is sharp). The shoulders lead a little (the hunch comes up first: the
// flinch on his name), the head leads the body. PCHIP keys: monotone between keys, no overshoot except the keyed one.
export const TURN_KEYS = {
  hunch: [[1, 0], [9, 0.03], [22, TURN.b18.hunch], [37, TURN.end.hunch]],
  head: [[1, 0], [22, TURN.b18.head], [31, TURN.end.head + 0.052], [37, TURN.end.head]],
  body: [[1, 0], [6, 0.008], [22, TURN.b18.body], [37, TURN.end.body]],
};
export const TURN_END_FRAME = 37;
export function turnAt(localT) {
  return { body: spline(TURN_KEYS.body, localT), head: spline(TURN_KEYS.head, localT), hunch: spline(TURN_KEYS.hunch, localT) };
}
/** Brody's whole state on S19 at episode time epT (B17 from f1818, B18 from f2045 on S19). */
export function brodyAt(epT) {
  const f = epT * FPS, b = breathAt(epT);
  const turn = f >= 2045 - 1e-6 ? turnAt(epT - 2045 / FPS) : { ...TURN.b17 };
  return { ...turn, hunch: turn.hunch + b * BREATH.hunch, nod: b * BREATH.nod, breath: b };
}

// setBrody: the staged base is captured once (after stageS19: standAt + brodyHandsOverMouth); every call rebuilds from it.
//   body  : the turn toward his door (- yaw), as a waist twist: r.body turns, each leg turns back by the same angle about
//           the same vertical axis and keeps its world pivot (the soles stay where they stand). mode 'whole' instead turns
//           the whole figure (the step-3 stills' brodyTurn: the feet pivot on the spot).
//   head  : the head's extra turn (- yaw) on top;  hunch: the shoulders and head rise (arms' pivots 0.8x);  nod: + pitch.
export function setBrody(brody, { body = 0, head = 0, hunch = 0, nod = 0 } = {}, { mode = 'twist' } = {}) {
  const r = brody.userData.rig;
  let B = brody.userData.g6Base;
  if (!B) {
    B = brody.userData.g6Base = { rootYaw: brody.rotation.y, bodyYaw: r.body.rotation.y, head: r.head.position.clone(), headRot: r.head.rotation.clone(),
      armR: r.armR.position.clone(), armL: r.armL.position.clone(), legR: r.legR.position.clone(), legL: r.legL.position.clone(),
      legRRot: r.legR.rotation.clone(), legLRot: r.legL.rotation.clone() };
  }
  brody.rotation.y = B.rootYaw - (mode === 'whole' ? body : 0);
  const tw = mode === 'whole' ? 0 : body;
  r.body.rotation.y = B.bodyYaw - tw;
  // the legs: counter-turned (+tw) about the body's vertical axis through its origin (the root), pivots kept in world
  const c = Math.cos(tw), s = Math.sin(tw);
  for (const [leg, p0, q0] of [[r.legR, B.legR, B.legRRot], [r.legL, B.legL, B.legLRot]]) {
    leg.position.set(p0.x * c + p0.z * s, p0.y, -p0.x * s + p0.z * c);   // R_y(+tw) p0
    leg.rotation.set(q0.x, q0.y + tw, q0.z);
  }
  r.head.position.copy(B.head); r.head.position.y += hunch;
  r.armR.position.copy(B.armR); r.armR.position.y += hunch * 0.8;
  r.armL.position.copy(B.armL); r.armL.position.y += hunch * 0.8;
  r.head.rotation.set(B.headRot.x + nod, B.headRot.y - head, B.headRot.z);
  brody.updateMatrixWorld(true);
  return brody;
}

// ------------------------------------------------------------------------------------------------ the shadow fill
// FIX 5 / FIX 6 READABILITY. Measured on the approved S19 stills: Brody's head shadow on the pale wall lies INSIDE the
// monster's own arm-and-hand shadow (debug renders with one figure's shadow switched off), so the edge of HIS shadow was
// invisible: both are the same blue-black. A dim cold light from the flashlight's bulb, aimed down the beam, whose shadow
// map holds the set and Brody but NOT the monster (its meshes are collapsed to nothing for that light's shadow pass only,
// via onBeforeShadow): the wall in its shadow is lifted a little (still cold, still the dark blue mass of the approved
// look), while Brody's shadow gets neither light and stays the deepest blue: a crisp head-shaped edge right under its
// fingertips. Lit areas gain only a faint cold tint (the fill is about 4% of the key). No in-world source (like the
// approved sourceless render fill and the cold rim on its blazer).
export function brodyOnlyFill(scene, { from, at, exclude = [], color = 0x6c80b8, intensity = 6, angle = 0.5, penumbra = 0.6, decay = 1.5, mapSize = 2048, radius = 2 } = {}) {
  const s = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  s.position.copy(from); s.target.position.copy(at); s.name = 'G6_BRODY_ONLY_FILL';
  s.castShadow = true; s.shadow.mapSize.set(mapSize, mapSize); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.015; s.shadow.radius = radius;
  s.shadow.camera.near = 0.5; s.shadow.camera.far = 40;
  scene.add(s, s.target);
  const sc = s.shadow.camera, zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const root of exclude) root.traverse((o) => {
    if (!o.isMesh) return;
    const prev = o.onBeforeShadow;
    o.onBeforeShadow = function (renderer, object, camera, shadowCamera, ...rest) {
      if (shadowCamera === sc) object.modelViewMatrix.copy(zero);   // not in this light's shadow map
      else if (prev) prev.call(this, renderer, object, camera, shadowCamera, ...rest);
    };
  });
  return s;
}

// ------------------------------------------------------------------------------------------------ measuring
/** screenShadowGap (setOnly) at 1 px steps; px at 1080 wide; at = render px of the shadow pixel found. */
export function fineShadowGap(from, brody, guest, apt, camera, W, H, { dirs = 36, maxPx = 140 } = {}) {
  return screenShadowGap(from, brody, guest, apt, camera, W, H, { side: 'L', setOnly: true, stepPx: 1, dirs, maxPx, points: 10 });
}

// ------------------------------------------------------------------------------------------------ Milo on S20
// "Brody." out loud (onset 67.22 = S20 local 0.22, f7; no lip-sync): speech is carried by one gesture on the stressed
// word (C3), apex on its frame. S20.png (local f9) IS the apex pose, so the gesture is keyed relative to it: before the
// word his head is lifted a hair (the inhale, f0-f4), it pushes down and forward to the apex at f7, holds through f9
// (the still), then relaxes about 35% by the cut (f34). Fear breathing under it (the shoulders; a 1.3 s cycle, zero at
// f9). The flashlight never moves (rock steady): the left arm is re-aimed at the same grip every frame.
export const MILO_KEYS = {
  pitch: [[0, -0.05], [4, -0.06], [7, 0], [10, 0], [34, -0.02]],    // + = nod down (head pitch), 0 = S20.png
  fwd: [[0, -0.03], [4, -0.035], [7, 0], [10, 0], [34, -0.012]],    // head pushed toward the beam (units, head local z)
};
const MILO_BREATH = { period: 1.3, rise: 0.02 };
export function miloAt(t) {
  const b = Math.sin(2 * Math.PI * (t - 0.3) / MILO_BREATH.period);
  return { pitch: spline(MILO_KEYS.pitch, t), fwd: spline(MILO_KEYS.fwd, t), rise: b * MILO_BREATH.rise };
}
