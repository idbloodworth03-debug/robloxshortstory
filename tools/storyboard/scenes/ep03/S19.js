// S19 (Part 3, B17 1:00.60 -> B18 from 'Don't' -> B19 freeze; THE PEAK): Brody front-on in the warm flashlight beam,
// his back a step from the pale right wall, just past the latch side of his own open doorway; the monster stooped out of
// that doorway on his right (frame left), frozen in the beam, its gray head and peephole turned toward the beam, its long
// left arm crooked out to its side and over his beanie, its three long fingers draped over the top of his head, behind
// it and above it, in front of the pale wall. A local three.js storyboard mockup (not AI output, not a final frame).
// REVIEW RESTAGE (step-3 review, both lenses): the first staging had Brody 8.5 units out in the room, so his shadow fell
// on its dark navy torso (invisible) and the head turn changed nothing. Here:
//   - Brody stands where S18-end left him, beside his door on the latch side (BRODY_SPOT), facing the room and the beam.
//     The picture that hung on the right wall is taken down for this setup (hidden), so the wall behind the fingers is
//     clean. The monster's feet stay on its threshold (doorwayCheck ok); its head is ~690 px clear of his.
//   - The beam comes from Milo, off frame left (BULB, held out at his chest; S20 is the same beam), low, past Brody's
//     head. Brody's shadow falls back and to the right on the pale wall; its top edge lies a visible gap under the
//     fingertips (screenShadowGap setOnly, at 1080 wide: B17 ~60 px, B18 ~48, the freeze ~28; never 0); no part of the
//     hand is in it (shadow3D.handShadowed 0).
//   - B18 / B19: he begins to turn toward his door (toward it): his body turns (0.12 rad at B18, 0.25 at the freeze),
//     his head more (0.25, then 0.5), his shoulders come up (the hunch, 0.06 then 0.13): his head's shadow climbs the wall
//     toward its fingertips and the gap narrows. It does not move (lit). If he turns, his shadow hits its hand.
//   - Its arm (the sleeve) passes in front of and over his beanie (camera side), 0.6+ clear of him (rep.armClear3D); the
//     fingertips are 0.4 (B17) to 0.25 (freeze) clear of his head (rep.gap).
//   - Brody's door leaf at BRODY_OPEN: its new brass peephole (B15's black) shows through the top of the doorway past
//     its stooped back (rep.doorPeepholeSeen). The beam's soft edge spills on the casing; a faint cold rim (a sourceless
//     render fill, no in-world source) on its blazer so the door-wide torso reads navy, not a black hole.
// FRAMES (params.tag):
//   ''       S19.png        B17: the hard cut on the scare peak. Hands over his mouth, eyes front.
//   'b18'    S19-b18.png    B18 after 'Don't' (cut from S20): the turn begun.
//   'end'    S19-end.png    B19: the freeze. The end card sits on x 85-915, y 715-1275: his face, its fingers, its head
//                           and the gap are all above y 700.
// LIGHT: 'flashlight' (the warm old bulb, ~2400 K) + the faint render fill + the cold rim on the blazer (no source).
//        STEP 4 (fixes 5/6): + the Brody-only cold fill (lib/ep03-anim-g6.js brodyOnlyFill, FILL): a dim cold light from the
//        bulb that the monster does not shadow, so Brody's head shadow reads as a darker dome INSIDE its arm's shadow on
//        the wall (in the step-3 look both were the same blue-black: his shadow's edge could not be seen). The beam is
//        aimed once, from his B17 pose (Milo holds it rock steady: it never re-aims as Brody turns).
// SCREEN DIRECTION (this location): the monster and its doorway frame LEFT, Brody frame right, the beam from off frame left.
// ANIMATION PLAN (step 4, re-timed for STORY v3; edit/timeline.json; local frames; Brody's states from
// lib/ep03-anim-g6.js brodyAt; the monster posed every sub-frame by lib/ep03-guest-pose.js poseGuest (frozen in his
// doorway, the same numbers every frame)):
//   S19a  f2048-f2163 (116 f, B17 0.0-3.87 s, the wide; v2 f1818, moved +230, the same picture). f0 the hard cut on the scare peak (the CLACK; the edit shakes
//         the frame, C4 12 f / 24 px / 6%: never the 3D camera). f0-f17 breath HELD (dead still after the scare, C3); the
//         fear breathing eases in f18-f42 (1.4 s cycle, shoulders/head 0.022, nod 0.012: tiny), exactly 0 at f30
//         (S19.png). The camera: a barely visible push, 0.34 units along the lens axis (2.6%), eased over the segment,
//         exactly CAMERA at f30. Nothing else moves. Sub-frames 1.
//   S19b  f2164-f2317 (154 f, B17 3.86-9.00 s, FIX 6: the close, variant 'close'; v3): cut in the gap before 'Light'
//         (219 ms after 'anyway.', 196 ms before 'Light'); CAMERA's position, a 19-degree lens turned onto its fingers
//         and the top of Brody's head shadow (CLOSE; rendered in 3D, not a crop), held through 'Light holds it.' (f6),
//         'Shadows don't.' (f45) and 'If he turns, his shadow hits its hand.' (f84-f141). A very slow push-in along the
//         close lens's axis (PUSH_CLOSE units, eased over the segment, ~3.5%), exactly CLOSE at f6 = S19-close.png (on
//         'Light'). Only his breathing moves (continuous with S19a: the shadow's edge breathes a hair under its
//         fingertips); it is lit: it never moves. Sub-frames 1.
//   S19c  f2353-f2452 (100 f, B18 1.17-4.51 s; FIX 5; story v3; the last frame is the FREEZE): the cut on 'Don't'
//         (onset 13 ms into f0). The wide, locked off (C1: the final shot). f0-f75 STILL through Milo's 'Don't turn
//         around.' and his own 'Why?' (f43, no lip-sync: he doesn't move), breath only (continuous); the breath is held
//         on "What's" (gone f66-f78). f76 turn-start, on 'behind': the shoulders come up first (hunch 0.03 by f80), then
//         his head and shoulders turn toward his door as a waist twist (feet planted, no slide): body 0 -> 0.15 -> 0.31
//         rad, head 0 -> 0.25 -> 0.5 (+0.052 overshoot at f91, settled by f96), hunch -> 0.06 -> 0.13; f84 =
//         S19-b18.png exactly (the last frame of 'behind'); f96 turned: DEAD STILL f96-f99 (sharp freeze frame =
//         S19-end.png; 'me?' ends at f91). His shadow's top edge climbs toward its fingers and the gap closes (measured
//         per frame, reported in the V3C notes), never under 20 px, never on them. Sub-frames 3 on f77-f95 (the turn),
//         1 elsewhere.
import * as THREE from 'three';
import {
  makeApartmentP3, setupStateP3, lightState, makeGuestP3, doorwayPose, doorwayCheck, shadowGap, reachArm, clearance3D, screenGapPx,
  guestLookAt, guestPointsP3, makeBrodyP3, brodyHandsOverMouth, brodyHeadPoints, standAt, DOORS, V, curlGuestFingers, guestFingertip,
  screenShadowGap, MILO_BEAM_SPOT,
} from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { mkCam, P, v3, layoutFlags, fallenChair, seen } from './S11-S20-lib.js';
import { poseGuest } from '../../lib/ep03-guest-pose.js';
import { animBake, subsFor } from '../../lib/ep03-anim-g4.js';
import { segOf, brodyAt, setBrody, brodyOnlyFill, beamTouch, fineShadowGap, STILL_FRAMES, TURN_START_FRAME, TURN_END_FRAME, EASE, remap, FPS } from '../../lib/ep03-anim-g6.js';

// fix phase (sync must_fix 1): the lens 0.7 lower (y 6.8 -> 6.1, a touch more upward: it towers more), opened 44 -> 50
// degrees and panned a hair left (target [5.0, 3.35, 6.95] -> [5.0, 3.2, 6.7]; the side wall at z 10 stays just out of
// frame right), with the restaged pair (lib/ep03-guest-pose.js S19_GUEST_POSE.u, BRODY_SPOT, TIP_FROM_TOP): its sleeve
// clears his beanie, its peephole, its fingers and his head shadow all stay in frame, and the door's new peephole still
// shows past its stooped back (rep.doorPeepholeSeen; lower than y ~6.0 the back hides it)
export const CAMERA = { pos: [-7.5, 6.1, 9.8], target: [5.0, 3.2, 6.7], fov: 50, label: 'S19' };
export const BRODY_SPOT = [5.6, 0, 8.62];              // beside his door (latch side), his back a step from the wall
                                                       // (fix phase: 8.4 -> 8.62 with GUEST_POSE.u -0.6: its sleeve clears his beanie)
export const BRODY_YAW = -Math.PI / 2 + 0.15;          // facing the room and the beam, a little toward the lens
export const BULB = [-5.4, 4.6, 5.45];                 // Milo's flashlight bulb, held out at his chest (S20 uses the same beam)
export const GUEST_POSE = { hips: 1.1, knees: 0.45, head: 0.3, yaw: 0.0, u: -0.6, armFwd: 0.05, armIn: 0.1 };
export const ARM_R = [0.62, -0.3, 0.35];                // its right arm: swing back from hanging, in toward the body, elbow
export const ARM_POLE = [0, 0, -1];                      // the left arm's elbow: out to its side (toward the hinge), so the forearm
                                                       // comes over his beanie from frame left and the fingers drape over it
export const ARM_PALM = [0, -1, 0];
export const DOOR_OPEN = 1.62;                         // Brody's leaf (BRODY_OPEN 1.62): its room face toward the lens
// the fingertip target from the top of his beanie (world): behind (+x), up, a little toward the wall side
export const TIP_FROM_TOP = [0.55, 0.66, 0.3];    // fix phase: [0.55, 0.7, 0.12] -> here (fix 5's shadow gap still closes to ~27 px)
export const GUEST_LOOK = [-3, 4.5, 9];               // its peephole turned toward the beam / the lens
// frame: the still's episode frame (edit/timeline.json): Brody's state there comes from lib/ep03-anim-g6.js brodyAt, so a
// still is the same picture as that frame of the animated clip (S19-end = S19c's last frame, which the FREEZE holds).
const TAGS = { '': { beat: 'B17', t: 1.0, frame: STILL_FRAMES.s19 }, b18: { beat: 'B18', t: 1.9, frame: STILL_FRAMES.b18 },
  end: { beat: 'B19', t: 3.0, frame: STILL_FRAMES.end }, close: { beat: 'B17', t: 4.0633, frame: STILL_FRAMES.close, close: true } };
// FIX 6 (B17's second appearance, S19b): the SAME camera position (no new setup), a tighter lens (rendered in 3D, not a
// crop) turned onto its fingers and the top edge of Brody's head shadow on the wall under them. CLOSE.look is set from
// the scene (between the lowest fingertip and the top of his beanie) plus CLOSE.shift (world units).
export const CLOSE = { fov: 19, shift: [0, -0.1, 0.05], label: 'S19 close (fix 6)' };   // fix phase: shift z 0.25 -> 0.05 (the restage; the side wall stays out)
// S19a: a barely visible push (C1; 'no camera move, or a barely visible push'): a dolly of PUSH units along the lens
// axis over the segment, eased, anchored so the camera is exactly CAMERA at S19.png's frame (local 1.0 s).
export const PUSH = 0.34;
// S19b (story v3: 5.13 s on the close, three lines): a very slow push-in of PUSH_CLOSE units along the close lens's
// axis, eased over the segment, anchored so the camera is exactly the still's at S19-close.png's frame (local f6).
export const PUSH_CLOSE = 0.46;
// v3 FIX (VIDEO_RULES C1/C2: a shot over 4 s gets a visible change about 60% of the way through; tension push-ins 6-15%):
// on top of the slow push, a second push of PUSH_IF.units along the same axis, smoothstep from local f PUSH_IF.f0 (just
// before 'If', f84, 55% of the shot) to PUSH_IF.f1, so the lens closes in on the fingers and his head shadow under the
// locked line 'If he turns, his shadow hits its hand.' (3.5% -> about 11% in all). 0 before f80: S19-close.png (f6) is
// unchanged.
export const PUSH_IF = { units: 0.85, f0: 80, f1: 150 };
const CLOSE_STILL_LF = 6;
// FIX 5/6: the Brody-only cold fill (lib/ep03-anim-g6.js brodyOnlyFill): intensity, colour, cone
export const FILL = { intensity: 10, color: 0x6c80b8, angle: 0.3, penumbra: 0.7 };
// APPROVED ROUGH-CUT CHANGE 3 (lib/ep03-anim-g6.js beamTouch): the beam's touch on its third fingertip (rig.fingersL[2],
// its last segment, the lowest tip, the one his head shadow is a hair from), which its own arm keeps out of the beam;
// k = the share of the beam's strength there, back = the spot's distance before the segment on the beam's ray
export const TIP_TOUCH = { finger: 2, k: 1.1, back: 1.2 };   // k 1.1: the tip's mean luma on the freeze still matches the same tip with its arm's shadow switched off (the unblocked beam: 100 vs 91 at k 1.0)

// STEP 6, ITEM 1 (the creator's decision: "Tuck his elbow in"): with the step-4 hands-over-mouth arms his RIGHT arm's
// shoulder end (the yellow sleeve, his 'elbow' on screen) stuck out 0.88 past his torso's side, toward its doorway, and
// sat 0.352 deep inside its blazer box on every frame of S19a/b/c (src/qa_probes/contact3d.mjs; its torso is only 0.375
// from his own torso's side). Brody only, the monster untouched: his right arm is tucked in against his chest. Its
// pivot moves IN toward his middle (`in`, body x) and DOWN (`down`, body y), and it is re-aimed at his hand point over
// his mouth (the arm's length kept; `hand` nudges that point, body units: 0.1 toward the lens so the hand block stays
// in front of his face, not sunk into it, and 0.1 up so its top edge still covers his mouth at the freeze, where his
// head turns and rises past his hands; at 0 up the top of his grin showed above it). `twist` sets the arm's turn about its own axis: -1.185 rad (the
// step-4 arm had -pi/4), so the re-aimed hand block faces the lens upright and square over his mouth, as before,
// instead of a tilted diamond; null keeps the old twist. The arm now rises from his chest to his mouth: the sleeve end
// sits inside his torso (no corner above his shoulder line or out of his back), and nothing of the arm is out past his
// torso's side. Measured (contact3d over every frame and sub-frame of S19a/b/c): see STEP6_CHECKLIST.md item 1. The
// left arm, his head, beanie and the hands-over-mouth read are unchanged. params.tuck false renders the step-5 arm.
export const TUCK_R = { in: 0.9, down: 0.7, hand: [0, 0.1, 0.1], twist: -1.185 };
const _DOWN = new THREE.Vector3(0, -1, 0), _UP = new THREE.Vector3(0, 1, 0);
export function brodyTuckR(brody, { in: din = TUCK_R.in, down = TUCK_R.down, hand = TUCK_R.hand, twist = TUCK_R.twist ?? null } = {}) {
  const r = brody.userData.rig, a = r.armR;
  brody.updateMatrixWorld(true);
  const L = (a.userData.length || 2.1) - 0.19;              // pivot -> the hand's centre (figures.js limb: the hand box sits there)
  const handB = r.body.worldToLocal(V(0, -L, 0).applyMatrix4(a.matrixWorld)).add(v3(hand));
  const dir0 = handB.clone().sub(a.position).normalize();
  let qTw = new THREE.Quaternion().setFromUnitVectors(_DOWN, dir0).invert().multiply(a.quaternion);   // its twist about its own axis
  if (twist != null) qTw = new THREE.Quaternion().setFromAxisAngle(_UP, twist);
  const P = a.position.clone(); P.x += din; P.y -= down;    // armR sits at -x: + x is in toward his middle
  const dx = handB.x - P.x, dy = handB.y - P.y;
  P.z = handB.z - Math.sqrt(Math.max(0, L * L - dx * dx - dy * dy));
  a.position.copy(P);
  a.quaternion.setFromUnitVectors(_DOWN, handB.clone().sub(P).normalize()).multiply(qTw);
  brody.updateMatrixWorld(true);
  return { pivot: P.toArray().map((x) => +x.toFixed(3)), hand: handB.toArray().map((x) => +x.toFixed(3)), twist: +(2 * Math.atan2(qTw.y, qTw.w)).toFixed(4) };
}

// Brody's turn: the whole figure turns `body` toward his door (behind him on his right: - yaw from facing the room),
// the head turns `head` more, and the shoulders hunch up `hunch` (the arms' pivots and the head rise together).
export function brodyTurn(brody, { body = 0, head = 0, hunch = 0 } = {}) {
  const r = brody.userData.rig;
  brody.rotation.y -= body;
  if (!r.hunchBase) r.hunchBase = { head: r.head.position.y, armR: r.armR.position.y, armL: r.armL.position.y };
  r.head.position.y = r.hunchBase.head + hunch; r.armR.position.y = r.hunchBase.armR + hunch * 0.8; r.armL.position.y = r.hunchBase.armL + hunch * 0.8;
  r.head.rotation.y -= head;
  brody.updateMatrixWorld(true);
}

// The staging (also used by FLOORPLAN.js): the set state applied, the monster in Brody's doorway with its left arm over
// his head, Brody on his spot (B17 pose unless `turn` is given). Returns { guest, brody, D, reach, tipTarget }.
export function stageS19(scene, apt, { spot = BRODY_SPOT, yaw = BRODY_YAW, pose = GUEST_POSE, tipFromTop = TIP_FROM_TOP, turn = null, doorOpen = DOOR_OPEN, lookAt = null, armR = ARM_R, pole = ARM_POLE, palm = ARM_PALM, tuck = TUCK_R } = {}) {
  if (apt.userData.doors.brody) { apt.userData.doors.brody.hinge.rotation.y = doorOpen; apt.updateMatrixWorld(true); }
  const D = DOORS.brody;
  const guest = makeGuestP3(); scene.add(guest);
  doorwayPose(guest, D, pose);
  const r = guest.userData.rig;
  // its right arm (the hinge side) hangs forward out of the doorway, fingers loosely curled
  r.armR.rotation.set(-pose.hips + armR[0], -Math.PI / 2, armR[1]); if (r.armR.userData.elbow) r.armR.userData.elbow.rotation.set(armR[2], 0, 0);
  curlGuestFingers(guest, 'R', [[0.2, 0.35, 0.45, 0.5], [0.18, 0.33, 0.43, 0.48], [0.22, 0.37, 0.47, 0.52]], { spread: 0.1 });
  guest.updateMatrixWorld(true);
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody);
  standAt(brody, v3(spot), yaw);
  brodyHandsOverMouth(brody, 1);
  const tucked = tuck ? brodyTuckR(brody, tuck) : null;   // STEP 6 ITEM 1: his right elbow tucked in (Brody only; his head is untouched)
  const bh0 = brodyHeadPoints(brody);
  guestLookAt(guest, lookAt ? v3(lookAt) : bh0.top.clone().add(V(0, 0.4, 0)), { maxYaw: 0.7, maxPitch: 0.9 });
  // the left arm: arched up over his beanie (the elbow toward the ceiling), the middle fingertip hanging behind its top
  const tipTarget = bh0.top.clone().add(v3(tipFromTop));
  const reach = reachArm(guest, 'L', tipTarget, { curl: [[0.32, 0.42, 0.5, 0.55], [0.3, 0.4, 0.48, 0.52], [0.34, 0.44, 0.52, 0.57]], spread: 0.16,
    wrist: [0.55, 0, 0], maxElbow: 1.6, pole: v3(pole).normalize(), palm: v3(palm).normalize(), poleW: 1, palmW: 0.8 });
  if (turn) brodyTurn(brody, turn);
  return { guest, brody, D, reach, tipTarget, tucked };
}

export default async function ({ W, H, params, renderer }) {
  const seg = segOf(params, 'S19');
  const tag = seg.anim ? (seg.seg === 'b' ? 'close' : seg.seg === 'c' ? 'b18' : '') : (params.tag || '');
  const T = TAGS[tag] || (tag.startsWith('x') ? TAGS[params.as || ''] : null); if (!T) throw new Error('S19: unknown tag ' + tag); // x*: trial renders
  const rep = { tag, beat: T.beat, t: T.t, segment: seg.anim ? seg.id : null };
  const scene = new THREE.Scene();
  const s = setupStateP3('S19', { beat: T.beat, t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  // the right-wall picture (z 9.0) is taken down for this setup: the wall behind its fingers is clean
  { const living = apt.getObjectByName('LIVING'); if (living) for (const o of living.children) if (o.isGroup && Math.abs(o.position.x - 6.92) < 0.06 && Math.abs(o.position.z - 9.0) < 0.06) o.visible = false; }
  const st = stageS19(scene, apt, { spot: P(params, 'spot', BRODY_SPOT), yaw: P(params, 'yaw', BRODY_YAW), pose: { ...GUEST_POSE, ...(params.pose || {}) },
    tipFromTop: P(params, 'tipFromTop', TIP_FROM_TOP), doorOpen: P(params, 'doorOpen', DOOR_OPEN), lookAt: P(params, 'gLook', GUEST_LOOK), armR: P(params, 'armR', ARM_R), pole: P(params, 'pole', ARM_POLE), palm: P(params, 'palm', ARM_PALM),
    tuck: params.tuck === false || params.tuck === 0 ? null : { ...TUCK_R, ...(params.tuck || {}) } });   // params.tuck false: the step-5 arm (before/after renders only)
  const { guest, brody, D } = st;
  // fix phase (look review, nice): one rib of his beanie cuff caught the beam as a hard white hairline (very visible in the
  // close); the ribs get a matte finish in this setup only (roughness 0.6 -> 0.95, no clearcoat)
  brody.userData.rig.head.traverse((o) => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width < 0.05 && o.material) {
    o.material = o.material.clone(); o.material.roughness = 0.95; if ('clearcoat' in o.material) o.material.clearcoat = 0; } });
  if (params.noCast) for (const f of [params.noCast === 'guest' ? guest : brody]) f.traverse((o) => { if (o.isMesh) o.castShadow = false; }); // debug: whose shadow is whose
  // THE MONSTER: posed only by lib/ep03-guest-pose.js (Brody's doorway, the one frozen pose from f1934 (v3); identical to
  // stageS19's solve, which it copies). Every sub-frame in the clips, the still's frame here.
  const epOf = (t) => (seg.anim ? seg.frame0 / FPS + t : T.frame / FPS);
  poseGuest(guest, epOf(0));
  rep.reach = { err: +st.reach.err.toFixed(3), elbow: +st.reach.elbow.toFixed(2) };
  rep.tuckR = st.tucked;
  // Brody's state: from the G6 schedule at the still's frame (trial overrides: body / head / hunch / nod)
  const stateAt = (epT) => { const b = brodyAt(epT); for (const k of ['body', 'head', 'hunch', 'nod']) if (params[k] !== undefined) b[k] = params[k]; return b; };
  const mode = P(params, 'turnMode', 'twist');
  setBrody(brody, { body: 0, head: 0, hunch: 0, nod: 0 }, { mode });
  // the wide lens, and (FIX 6) the close: the same position, a tighter lens turned onto the gap
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  const bh0 = brodyHeadPoints(brody), tip0 = guestFingertip(guest, 'L', 1);
  const tipLow = [0, 1, 2].map((f) => guestFingertip(guest, 'L', f)).sort((a, b) => a.y - b.y)[0];
  let lookAt = camLook, fov = P(params, 'fov', CAMERA.fov);
  if (T.close) { lookAt = v3(P(params, 'closeLook', tipLow.clone().lerp(bh0.top, 0.5).add(v3(P(params, 'closeShift', CLOSE.shift))).toArray())); fov = P(params, 'closeFov', CLOSE.fov); }
  const camera = mkCam(W, H, camPos, lookAt, fov);
  rep.gapB17 = { gap3D: +clearance3D(guest, 'L', brody).min.toFixed(3), gapPx: +screenGapPx(camera, W, H, guest, 'L', brody).toFixed(1) };
  // the beam: aimed between Brody's head and its fingertips (his B17 pose: Milo holds it rock steady, it never re-aims);
  // wider than the lib default so its soft edge spills on the doorway's casing and threshold (the opening reads)
  const from = v3(P(params, 'from', BULB));
  const aim = v3(P(params, 'aim', bh0.centre.clone().lerp(tip0, 0.35).add(V(0, -0.2, 0)).toArray()));
  const focusPt = T.close ? tipLow.clone().lerp(bh0.top, 0.35) : bh0.centre.clone().lerp(tip0, 0.5);
  const gp = guestPointsP3(guest);
  const light = lightState(renderer, scene, apt, 'flashlight', { camera, from, at: aim, intensity: P(params, 'key', 150), angle: P(params, 'angle', 0.55), penumbra: 0.45,
    fill: P(params, 'fill', 0.1), hemi: 0.035 });
  // the faint cold rim on its blazer (a sourceless render fill from behind it, so the navy torso reads; no in-world light)
  const rimI = P(params, 'rim', 0.5);
  if (rimI > 0) {
    const rim = new THREE.RectAreaLight(0x6f86c8, rimI * 10, 5, 7);
    rim.position.copy(gp.hips.clone().add(V(-0.5, 4.5, -4.5))); rim.lookAt(gp.hips.clone().lerp(gp.neck, 0.6)); scene.add(rim);
  }
  // FIX 5/6: the Brody-only cold fill (the monster is not in its shadow map): Brody's head shadow reads inside its arm's
  // shadow on the wall. Aimed at the wall just behind his head; 0 turns it off (the step-3 look).
  const fillI = P(params, 'g6fill', FILL.intensity);
  if (fillI > 0) brodyOnlyFill(scene, { from, at: v3(P(params, 'g6fillAt', bh0.top.clone().lerp(tipLow, 0.4).add(V(0.6, 0, 0)).toArray())), exclude: [guest],
    intensity: fillI, color: P(params, 'g6fillColor', FILL.color), angle: P(params, 'g6fillAngle', FILL.angle), penumbra: FILL.penumbra });
  // APPROVED ROUGH-CUT CHANGE 3: a touch of the beam on its third fingertip (lib/ep03-anim-g6.js beamTouch), in every
  // S19 picture (S19a, S19b, S19c and the stills: the same light and the same frozen hand, so it never blinks on or off
  // across the cuts). 0 turns it off (the approved rough cut's look).
  const touchK = P(params, 'tipTouch', TIP_TOUCH.k);
  if (touchK > 0) rep.tipTouch = beamTouch(scene, light.key, guest.userData.rig.fingersL[TIP_TOUCH.finger][3], { from, k: touchK,
    back: P(params, 'tipTouchBack', TIP_TOUCH.back) }).userData.touch;
  light.finish();
  // ---------------------------------------------------------------------------------------- per-frame state
  const camDir = lookAt.clone().sub(camPos).normalize();     // the lens axis (the wide: camLook; the close: its own)
  const pushAt = (t) => {
    if (!seg.anim) return 0;
    const ease = (x) => EASE.inOut(remap(x, 0, (seg.frames - 1) / FPS));
    if (seg.seg === 'a') return PUSH * (EASE.inOut(remap(t, 0, seg.frames / FPS)) - EASE.inOut(remap(1.0, 0, seg.frames / FPS)));
    if (seg.seg === 'b') return PUSH_CLOSE * (ease(t) - ease(CLOSE_STILL_LF / FPS))
      + P(params, 'pushIf', PUSH_IF.units) * EASE.smooth(remap(t * FPS, PUSH_IF.f0, PUSH_IF.f1));   // v3 FIX: PUSH_IF
    return 0;
  };
  const setState = (t) => {
    const epT = epOf(t);
    poseGuest(guest, epT);                                  // frozen in his doorway: the same numbers every frame
    setBrody(brody, stateAt(epT), { mode });
    camera.position.copy(camPos).addScaledVector(camDir, pushAt(t)); camera.updateMatrixWorld(true);
  };
  setState(0);
  // ---------------------------------------------------------------------------------------- reports (still mode)
  rep.state = Object.fromEntries(Object.entries(stateAt(epOf(0))).map(([k, v]) => [k, +v.toFixed(4)]));
  rep.gap = { gap3D: +clearance3D(guest, 'L', brody).min.toFixed(3), gapPx: +screenGapPx(camera, W, H, guest, 'L', brody).toFixed(1) };
  { const pts = []; const wr = guest.userData.rig.wristL;
    guest.userData.rig.armL.traverse((m) => { if (!m.isMesh) return; for (let q = m; q; q = q.parent) if (q === wr) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push({ p: m.localToWorld(V(x, y, z)), r: 0 }); });
    rep.armClear3D = +clearance3D(guest, 'L', brody, { pts }).min.toFixed(3); }
  const bh = brodyHeadPoints(brody);
  const sg = shadowGap(from, brody, guest, { side: 'L' });
  rep.shadow3D = { handGap: +sg.handGap.toFixed(3), handShadowed: sg.handShadowed, bodyShadowed: sg.bodyShadowed };
  if (params.report || params.measure) {
    const ss = params.fine ? fineShadowGap(from, brody, guest, apt, camera, W, H, { maxPx: T.close ? 320 : 140 }) : screenShadowGap(from, brody, guest, apt, camera, W, H, { side: 'L', setOnly: true, maxPx: 300 });
    rep.screenShadowPx = Number.isFinite(ss.px) ? +ss.px.toFixed(1) : null; rep.shadowAt = ss.at && ss.at.map((x) => Math.round(x * 1080 / W)); rep.shadowOn = ss.object && (ss.object.name || ss.object.parent && ss.object.parent.name);
    if (ss.hit) rep.shadowHit = ss.hit.toArray().map((x) => +x.toFixed(3));
  }
  const tip = guestFingertip(guest, 'L', 1);
  rep.doorway = doorwayCheck(guest, apt, D);
  { const ph = []; apt.traverse((o) => { if (o.name === 'PEEPHOLE_DOOR' || o.name === 'PEEPHOLE') { let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (vis) ph.push(o.getWorldPosition(V(0, 0, 0))); } });
    const isPh = (o) => { for (let q = o; q; q = q.parent) if (q.name === 'PEEPHOLE_DOOR' || q.name === 'PEEPHOLE') return true; return false; };
    const bp = ph.filter((p) => p.x > 6.5);
    rep.brodyPeephole = bp.map((p) => p.toArray().map((x) => +x.toFixed(2)));
    rep.doorPeepholeSeen = bp.map((p) => seen(camera, [apt, guest, brody], p, isPh)); rep.brodyPeepholeW = bp[0]; }
  const tips = [0, 1, 2].map((f) => guestFingertip(guest, 'L', f));
  const pts = { head: gp.head, peep: gp.peephole, tip, tip0: tips[0], tip2: tips[2], brodyHead: bh.centre, brodyTop: bh.top, brodyFace: bh.face, from, neck: gp.neck, hips: gp.hips, brodyPeephole: rep.brodyPeepholeW };
  delete rep.brodyPeepholeW;
  rep.px = pixels(camera, W, H, pts);
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.layout = layoutFlags(rep.px, ['head', 'tip', 'brodyHead', 'brodyFace', 'brodyPeephole'], { card: tag === 'end' });
  rep.headsApartPx = rep.px.head && rep.px.brodyHead ? Math.round(Math.hypot(rep.px.head[0] - rep.px.brodyHead[0], rep.px.head[1] - rep.px.brodyHead[1])) : null;
  rep.miloBeamSpotDist = +V(from.x, 0, from.z).distanceTo(MILO_BEAM_SPOT).toFixed(2);
  rep.camera = { pos: camera.position.toArray().map((x) => +x.toFixed(3)), target: lookAt.toArray().map((x) => +x.toFixed(3)), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  // ---------------------------------------------------------------------------------------- the bake
  const bakeOpts = { focus: focusPt, aperture: P(params, 'ap', 0.0003), maxblur: 0.008, exposure: P(params, 'exposure', 1.3),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.5 } };
  if (!seg.anim) return shotBake(renderer, scene, camera, W, H, bakeOpts);
  // the clips: the turn (S19c f77-f95) gets 3 sub-frames (C2 2-4); holds, the breathing and the pushes 1
  const subs = seg.seg === 'c' ? subsFor([[TURN_START_FRAME + 1, TURN_END_FRAME - 1, 3]], 1) : () => 1;
  const job = animBake(renderer, scene, camera, W, H, { ...bakeOpts, setState, subs });
  // measuring run (params.measure): the fine shadow gap and the key pixels of every rendered frame, on stderr
  if (params.measure) {
    const up = job.update;
    job.update = (t, info) => {
      up(t, info); setState(t);
      const g = fineShadowGap(from, brody, guest, apt, camera, W, H), b = brodyHeadPoints(brody);
      const pp = pixels(camera, W, H, { tip0: tips[0], tip: tips[1], tip2: tips[2], brodyTop: b.top, brodyFace: b.face });
      for (const k of Object.keys(pp)) pp[k] = [Math.round(pp[k][0] * 1080 / W), Math.round(pp[k][1] * 1080 / W)];
      console.error('MEASURE ' + JSON.stringify({ seg: seg.id, f: Math.round(t * FPS), gapPx: Number.isFinite(g.px) ? +g.px.toFixed(1) : null,
        shadowAt: g.at && g.at.map((x) => Math.round(x * 1080 / W)), gapHandPx: +screenGapPx(camera, W, H, guest, 'L', brody).toFixed(1), px: pp }));
    };
  }
  return job;
}
