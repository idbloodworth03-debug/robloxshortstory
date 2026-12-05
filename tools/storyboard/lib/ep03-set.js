// Part 3 ("It Looks Back", story v2 as approved with the creator's two line changes: 19 beats B01-B19, 20 setups
// S01-S20) shared set state, light states, monster polish and the doorway / reach / shadow helpers. Local three.js
// storyboard renders only (not AI output). ADDITIVE: set.js / materials.js / helpers-g4.js / anim-g4.js / ep02-set.js /
// ep02v2-set.js are imported read-only; figures.js gains only options and new exports (makeGuest() and every default of
// makeGuestHero() build exactly what they built before, so Parts 1-2 and the look test render unchanged).
//
// UNITS / AXES (as set.js): a standard figure is 5.25 tall, walls 9.5, ceiling y 9.5. Looking from the living room at the
// hall mouth = looking toward -z; +x is the right wall (Brody's door), -x the left wall (the window, the kitchen).
// Figures face +z; a figure's RIGHT side is its -x. Brody is scaled 1.1 / 1.08 / 1.1 (head centre y ~5.03 standing).
//
// ============================================================================================ API
// STATE (one table, keyed by beat; usable per setup)
//   BEATS_P3: [{ id, t0, t1, shots }] (times mirror ep03/beats.json at this build; setBeatTimesP3(beatsJson.beats)
//     re-syncs them from the real file).  SETUPS_P3[Sxx] -> { beats, what }.
//   EP03_STATE[Bxx] -> the beat's state (frozen) as it stands at the beat's START plus its timed events (local seconds).
//   p3State(id, t) -> a plain copy with every TIME-RESOLVED field filled in for that moment (see FIELDS below).
//   p3StateAt(T) -> p3State for episode time T, with .beat and .t.
//   setupStateP3(sid, { beat, t }) -> p3State(beat ?? the setup's first beat, t) + { setup, setupInfo }.
//   A shot module asks:  const s = setupStateP3('S08', { beat: 'B07', t });  then makeApartmentP3(s) (or apt.userData.
//   apply(s)), lightState(renderer, scene, apt, s.light, {...}), and poses its figures from s.guest / s.brody / s.milo.
// FIELDS (time-resolved): clock, light ('dark' | 'dawn' | 'day' | 'timelapse' | 'sunset' | 'sunset-strip' | 'black' |
//   'flashlight'), frozen (true whenever the monster is lit: it may not move), window ('dark' | 'dawn' | 'day' |
//   'timelapse' | 'sunset' | 'night'), blind ('shut' | 'jammed' | 'ripping' | 'floor'), ripK (0..1, B06), miloDoorOpen
//   (rad), brodyDoorOpen (rad), miloPeephole, brodyPeephole (bool), guestAt ('milo' | 'brody' | 'none'), guestPose
//   ('frame' | 'creep' | 'reach' | 'brody-reach' | 'gone'), curlK (0..1: B01's curl round the frame), creep (0..1: the arm
//   blended by joint angle from the grip on the frame (0, gripFrame) to the frozen reach an inch from Brody's face (1,
//   reachWithGap): B04 0 -> 0.15 (about a hand's width), B05 -> 0.2, B06 -> 1 while Milo sprints; it only changes while
//   light is 'dark'. A shot does captureArmPose after each pose, then blendArmPose(guest, 'L', grip, reach, s.creep)), lensOpen (0..1:
//   the blinks), milo ('hallFloor' | 'sprint' | 'window' | 'living' | 'couch' | 'switch' | 'flashlight' | 'table' | 'beam'),
//   miloHands ('overMouth' | 'comingDown' | 'free'), miloHandsK, sprintK, brody ('knob' | 'doorway' | 'hug' | 'limbo' |
//   'beside' | 'chair' | 'chairEye' | 'fall' | 'floorHands' | 'couch' | 'dive' | 'atHisDoor' | 'beam'), hugK, limboK,
//   chairStepK, fallK, handsK, asleep, joltK, timelapseK (0 = 6:02 AM .. 1 = 5:57 PM), stripW (sunset strip width,
//   1 = full), stripSlide (0 on the fingers .. 1 off them), switchUp, flashlight ('counter' | 'hand'), flashlightOn,
//   batteryDoor ('shut' | 'open'), slot ('empty' | 'loaded'), remote ('closed' | 'open'), batteries ('in' | 'out'),
//   phones ('hall' | 'table'), chair ('home' | 'doorway' | 'tipped'), diveK, tossK, black, beamDrift (B16), headTurn
//   (rad, B18-B19 Brody's quarter turn), freeze (B19), cut (seconds), words (key word times), note.
//
// THE SET
//   makeApartmentP3(state = 'B01', extra = {}) -> THREE.Group: Part 2's v2 apartment (setV2 look: dark ceiling, semi-gloss
//     floors) with Part 3's changes, all driven by apply(state):
//       Milo's bedroom door OPEN on a hinge (into the bedroom), the front wall rebuilt round a 3.0 x 7.25 opening, the
//         closed block behind replaced by a dark furnished bedroom with NO window (bible: no in-world light at 5:59).
//       Brody's bedroom door (right wall) the same: open, his dark bedroom behind it, and Part 3's new brass peephole high
//         on his leaf (state.brodyPeephole; it appears in B15's black).
//       The window: Part 1-2's half blind replaced by a full white blind that is 'shut' (opaque), 'jammed' (hangs crooked,
//         still shut), 'ripping' (pulled off, ripK) or on the 'floor' under the bare window; the pane glows per light.
//       A dead light switch beside Milo's doorway (SWITCH_P3), a kitchen chair (CHAIR), dead phones + cables + a power
//         strip, the TV remote with its battery cover and two AA batteries, the old flashlight (FLASHLIGHT_HOME).
//       Fixes: the front-wall picture that sat inside Milo's opening is hidden; the right-wall picture that overlapped
//         Brody's casing moves to z 9.0.
//     userData (all of makeApartmentV2's, plus): doors { milo, brody } ({ group, hinge, leaf, peephole, knob }), blind
//       { group, setState }, pane, switchP3 { group, toggle, set(up) }, chair, props { phones, cables, strip, remote,
//       cover, batteries, flashlight }, obstacles (named Box3s for doorwayCheck), apply(stateOrBeat, t?).
//   makeFlashlightP3() -> the old flashlight prop (warm bulb; userData.setOn(k), setBatteryDoor(open), bulbPos, aim()).
//   makeRemoteP3() / makeBattery() -> the TV remote (userData.cover, setOpen(k)) and one AA battery (no text, no marks).
//
// LIGHT STATES (each has exactly ONE key; anything else is a non-key render fill or bounce with no visible source)
//   lightState(renderer, scene, apt, name, opts) -> { name, key, fill, amb, finish() }. Call finish() last (brass env).
//     'dark'          key = the render fill only (darkAmbient's invisible cold area light from the camera side). No
//                     in-world source at all; the window pane black. opts: camera, at, fill (0.32), hemi (0.09).
//     'dawn'          key = a soft gray-gold spot from inside the bare window, nearly level (a sunrise), aimed at opts.at
//                     (the monster) so the light falls ON it; no slats. Pane gray-gold. opts: at, from, fromZ (default
//                     7.5: the window's back half, past the upper cabinets that end at z 5.4 and would shade it),
//                     intensity (keep the head putty-gray: about 45 for the S08 frame, see REF-P3).
//     'day'           key = soft daylight from the window (wider, whiter), + a low sky/bounce fill. opts: at, intensity.
//     'timelapse'     key = the window sun swept by opts.k (0 = 6:02 AM gray-gold, 0.5 noon white, 1 = 5:57 PM orange).
//     'sunset'        = timelapse k 1 (the room gone orange: B14 after 'sunset').
//     'sunset-strip'  key = an orange spot through a slit cookie (a strip of last sun) on opts.at (its fingers): opts.w
//                     (0..1 strip width), opts.slide (0 on the fingers .. 1 slid off them), opts.from. CHEAT (noted in
//                     S15): on the built set the low sun through the left-wall window runs toward Brody's side of the
//                     room, so the strip is aimed at Milo's doorway for S15 / S05 only.
//     'black'         nothing renders (scene.overrideMaterial black): B15's one second of black.
//     'flashlight'    key = the old flashlight's warm beam (an old bulb, ~2400 K, so its gray head never reads white)
//                     from opts.from (Milo's hands) to opts.at, with soft edges and shadows; + a very faint render fill.
//                     opts: from, at, intensity (150), angle (0.4), penumbra (0.35), fill (0.1), hemi (0.035). For S19
//                     take `from` from solveBeamForScreenGap (below) and aim between Brody's head, its fingertip and its
//                     head (REF-P3 'brody-flash'). Optional: beamHaze(scene, camera, { along, n, opacity }) adds dust in
//                     the beam (faint additive slices that catch the shadows; no light of their own). Off in the REF.
//
// THE MONSTER
//   makeGuestP3(opts) -> makeGuestHero({ ...GUEST_P3, ...opts }) (glass lens, mold seam, lighter navy with sheen,
//     tapered hands, closed fingers, knees, elbows).
//   DOORS.milo / DOORS.brody: { O (threshold centre on the wall's living-room face, floor), n (into the living room),
//     t (along the wall toward the latch side), depth, half, top, hinge u, casing ... } and doorPt(door, u, v, w) /
//     doorLocal(door, p) to go between world and door coordinates (u along t, v up, w along n).
//   doorwayPose(guest, door, { hips, knees, head, headYaw, yaw, u, slide, splay, arms, armFwd, armIn }) -> points:
//     its feet on the threshold (never past it), the knees bent (hips lowered), the torso bent through the opening so
//     the head and shoulders come out under the door head into the room's light. Returns guestPointsP3().
//   doorwayCheck(guest, apt, door, opts) -> { ok, hits: [{ part, what, n }], headTop, minCeiling }: samples every mesh of
//     the monster against the wall (outside the opening), both casings and the head trim, the ceiling, the floor, the
//     open leaf and the room's furniture (fridge, couch, tables, TV stand, kitchen, side table, plants, chair).
//   gripFrame(guest, side, door, { v, k, edge }) -> the hand laid on the latch-side casing, fingers across it and (k 0..1)
//     curled one joint after another round its outer edge, every finger kept a half-thickness off the wood and wall.
//   reachArm(guest, side, target, { elbow: 'auto' | rad, twist, wrist, curl }) -> { tip, elbow, err }: the middle
//     fingertip on target (the cuff elbow bends only when the target is nearer than the straight arm).
//   reachWithGap(guest, side, brody, { camera, W, H, dir, lift, minPx = 55, min3D = 0.1, reach }) -> pulls the reach
//     back along dir until the hand clears Brody by min3D in 3D AND minPx on screen (at 1080 px wide): VIDEO_RULES C2's
//     visible air gap. Returns { ok, outOfReach, target, tip, gap3D, gapPx, delta, elbow, err }.
//     THE FROZEN REACH (B07-B13) is solved ONCE against a profile check camera (REF-P3 CHECK: 4.6 to the side of
//     Brody's head, level), because the fingers-to-face gap only reads from the side; every other view of those beats
//     reuses that one pose (a camera behind Brody sees the hand reach past his head, not the gap).
//   clearance3D(guest, side, brody) / screenGapPx(camera, W, H, guest, side, brody) -> the two measures alone.
//   shadowGap(lightPos, brody, guest, { side }) -> { handGap (world units at the hand: > 0 lit, the distance its
//     closest finger sits from the edge of Brody's shadow; < 0 in his shadow), handShadowed, bodyShadowed, bodyPoints }.
//   solveBeamForShadowGap(brody, guest, { side, radius, height, from, to, want, bodyWeight }) -> the flashlight
//     position on an arc round Brody's head that puts his shadow's edge `want` (world units) from its nearest finger.
//   screenShadowGap(lightPos, brody, guest, apt, camera, W, H, { side }) -> { px (at 1080 wide), at, hit }: what the
//     viewer sees, the screen gap between its hand and the nearest pixel of Brody's shadow on any surface (its body, the
//     walls, the door). S19's 'a hair from its fingertips, visibly not on them' is px about 55 with the hand unshadowed.
//   solveBeamForScreenGap(brody, guest, apt, camera, W, H, { side, radius, height, heights, from, to, wantPx }) -> the
//     beam position (azimuth on the arc, and height from `heights`) whose screenShadowGap is wantPx; { pos, az, px,
//     gap3D, handShadowed, bodyShadowed }. About 0.4 s a try. S19 / REF: radius 7.2, height 6.0 (Milo holds it up),
//     azimuth about -0.43, his head's shadow on the wall behind with its top edge 55 px under the fingertips.
//   captureArmPose / blendArmPose(guest, side, A, B, k) -> blend two arm poses (B04's creep off the frame).
//   guestLookAt(guest, p, { maxYaw, minPitch, maxPitch }) -> turn the head so the peephole faces p.
//   guestPointsP3(guest) -> { head, top, peephole, lensDir, shoulderR, shoulderL, hips, neck, tipR, tipL }.
// BRODY / MILO
//   makeBrodyP3() (his locked grin, never a shock decal), brodyHug(brody, k), brodyHandsOverMouth(brody, k),
//   brodyHeadPoints(brody), standAt(fig, pos, yaw).
//
// COORDINATES (world): see COORDS below (doors, peepholes, window, couch, coffee table, chair, switch, closet, Milo's
//   hall-floor spot, the flashlight's home, the beam spot, the moved plant). BRODY_OPEN 1.62 rad: his door's swing.
//   PLANT_L_P3: the couch-side plant moved to (-7.6, 0, 9.25), out of Brody's S19 spot. S19 (REF): Brody at (-1.5, 0,
//   7.3) facing -x (front-on to a camera at (-10, 5.8, 6.9)), the monster in his doorway (hips 0.95, u 0.2), its LEFT
//   hand over the back of his head; the beam from about (-8.35, 6.0, 4.33), Milo's feet at MILO_BEAM_SPOT.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { LAYOUT } from './set.js';
import { C, plastic, matte, brass, rbox, shadowed, emissive, canvasTexture, woodTexture } from './materials.js';
import { darkenCeiling, floors, metalEnv, aimLimb } from './helpers-g4.js';
import { EASE, remap, clamp01, lerp } from './anim-g4.js';
import {
  makeApartmentV2, v2State, darkAmbient, makeDoorPeephole, peepholeGleam, deadPhone, BEDROOM_DOOR, BEDROOM_KNOB,
  PEEPHOLE_BEDROOM, PEEPHOLE_Y, PEEPHOLE_CLOSET, FLOOR_SPOTS, COUCH, miloHandsOverMouth,
} from './ep02v2-set.js';
import { OPEN_WIDE } from './ep02-set.js';
import { makeGuestHero, GUEST_P3, GUEST_HERO, curlGuestFingers, guestFingertip, guestHandPoints, guestCurlSeq, makeBrody, FACES, setFace } from './figures.js';

RectAreaLightUniformsLib.init();
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = LAYOUT, WALL_H = L.wallH;
const clamp = THREE.MathUtils.clamp;

// ============================================================================================ coordinates
export const MILO_OPEN = 1.65;   // Milo's leaf swung into his bedroom (rad)
export const BRODY_OPEN = 1.62;  // Brody's leaf swung into his bedroom (rad): clear of a figure on the threshold
export const DOORS = {
  // u along t (the latch side is +u, the hinge at u -1.5), v up, w along n (into the living room; the wall is w -0.35..0,
  // the casings and the leaf's face stand proud of it to w +0.29)
  milo: { name: 'milo', O: V(-6.6, 0, -4.0), n: V(0, 0, 1), t: V(1, 0, 0), depth: 0.35, half: 1.5, top: 7.25, hingeU: -1.5,
    casing: { u0: 1.5, u1: 1.78, w1: 0.29, headV: [7.36, 7.64] }, group: V(-6.6, 0, -3.88) },
  brody: { name: 'brody', O: V(7.0, 0, 6.2), n: V(-1, 0, 0), t: V(0, 0, 1), depth: 0.35, half: 1.5, top: 7.25, hingeU: -1.5,
    casing: { u0: 1.5, u1: 1.78, w1: 0.29, headV: [7.36, 7.64] }, group: V(6.88, 0, 6.2) },
};
export const doorPt = (D, u = 0, v = 0, w = 0) => D.O.clone().addScaledVector(D.t, u).add(V(0, v, 0)).addScaledVector(D.n, w);
export function doorLocal(D, p) { const d = p.clone().sub(D.O); return { u: d.dot(D.t), v: p.y, w: d.dot(D.n) }; }
export const SWITCH_P3 = V(-4.25, 4.4, -3.975);          // the dead switch beside Milo's doorway (latch side), faces +z
export const WINDOW = { pane: V(-11.98, 5.2, 6.4), z: [4.4, 8.4], y: [3.45, 6.95], inside: V(-11.55, 5.2, 6.4) };
export const COFFEE_TABLE = { top: V(0.5, 1.475, -0.4), size: [3.6, 1.8] };
export const CHAIR = { home: { pos: V(-8.3, 0, 4.55), rotY: -Math.PI / 2 }, seatY: 2.05 };
export const PLANT_L_P3 = V(-7.6, 0, 9.25);               // the couch-side plant, moved out of the reach's path for Part 3
export const FLASHLIGHT_HOME = { pos: V(-10.35, 3.47, 3.05), rotY: 0.35 };   // lying on the kitchen counter
export const MILO_BEAM_SPOT = V(-8.47, 0, 6.21);         // B16-B19: Milo with the flashlight held out at his chest (bulb (-5.4, 4.6, 5.45), S19's BULB), off frame left of S19
export const COORDS = {
  miloDoor: { centre: V(-6.6, 0, -3.88), opening: { x: [-8.1, -5.1], y: [0, 7.25], wallZ: [-4.35, -4.0] }, hinge: V(-8.1, 0, -4.0),
    knob: BEDROOM_KNOB.clone(), peepholeShut: PEEPHOLE_BEDROOM.clone(), casingLatch: { x: [-5.1, -4.82], faceZ: -3.71 } },
  brodyDoor: { centre: V(6.88, 0, 6.2), opening: { z: [4.7, 7.7], y: [0, 7.25], wallX: [7.0, 7.35] }, hinge: V(7.0, 0, 4.7),
    knob: V(6.68, 3.4, 7.35), peepholeShut: V(6.72, PEEPHOLE_Y, 6.2), casingLatch: { z: [7.7, 7.98], faceX: 6.71 } },
  window: WINDOW, couch: { pos: COUCH.pos.clone(), x: [-3.25, 4.25], z: [1.6, 4.95], seatTopY: COUCH.seatTopY, backTopY: COUCH.backTopY },
  coffeeTable: COFFEE_TABLE, chairHome: CHAIR.home, switch: SWITCH_P3, closet: { opening: { x: 3.6, z: [-10.1, -7.1] }, peephole: PEEPHOLE_CLOSET.clone() },
  miloHallFloor: FLOOR_SPOTS.milo, flashlightHome: FLASHLIGHT_HOME, miloBeamSpot: MILO_BEAM_SPOT,
  tvStand: { pos: V(6.15, 0.9, -1.2), size: [1.6, 1.8, 4.2] }, plantL: PLANT_L_P3, fridge: { x: [-11, -8.2], z: [-3.7, -0.7], h: 8 },
};

// ============================================================================================ beats + state
// Times: ep03/beats.json (measured from the rendered voice lines, runtime 74.48 s). WORDS: local word times (s) the
// state uses; re-read them from audio/word_times.json if the voice is re-rendered.
const TIMES = [[0, 1.94], [1.94, 5.27], [5.27, 7.64], [7.64, 10.38], [10.38, 13.53], [13.53, 20.03], [20.03, 23.17], [23.17, 26.21],
  [26.21, 28.92], [28.92, 32.01], [32.01, 35.76], [35.76, 38.77], [38.77, 42.32], [42.32, 46.58], [46.58, 56.78], [56.78, 60.6],
  [60.6, 67.0], [67.0, 69.58], [69.58, 74.48]];
const SHOTS = [['S01', 'S02'], ['S03', 'S04'], ['S02'], ['S05'], ['S03', 'S06'], ['S07', 'S05', 'S06'], ['S06', 'S08'], ['S09'], ['S10'], ['S11'],
  ['S11', 'S12'], ['S13'], ['S13', 'S10'], ['S14'], ['S15', 'S16', 'S17', 'S18', 'S05'], ['S08'], ['S19'], ['S20', 'S19'], ['S19']];
export const WORDS = {
  B01: { Milo: 0.97 }, B02: { Its: 1.44 }, B03: { tall: 1.35 }, B04: { door: 1.5 }, B05: { six: 1.02, The: 1.84 },
  B07: { It: 1.32 }, B08: { small: 2.13 }, B10: { peephole: 0.64, face: 1.77 }, B11: { Pitch: 0.52, blinks: 2.59 },
  B12: { back: 0.54 }, B13: { It: 1.79, anywhere: 2.57 }, B14: { Up: 0.62, sleep: 1.97, sunset: 2.68 }, B16: { doors: 2.24 },
  B17: { He: 0.99, If: 4.06, shadow: 4.8, hand: 5.67 }, B18: { Brody: 0.22, Dont: 1.19 }, B19: { Hit: 0.53 },
};
const ID = (i) => `B${String(i + 1).padStart(2, '0')}`;
export const BEATS_P3 = TIMES.map(([t0, t1], i) => ({ id: ID(i), t0, t1, shots: SHOTS[i] }));

export const SETUPS_P3 = {
  S01: { beats: ['B01'], what: "close on Milo's bedroom door from Brody's side, pitch dark: the peephole high, Brody's wristband hand on the knob; the latch clicks, the door swings in (0.05-0.5 s)" },
  S02: { beats: ['B01', 'B03'], what: 'low past Brody\'s shoulder up into the dark doorway: the stooped door-wide shape, fingers curling round the frame (0.6-0.9 s)' },
  S03: { beats: ['B02', 'B05'], what: 'medium on Milo on the hall floor by the open closet, hands over his mouth (B05: they come down)' },
  S04: { beats: ['B02'], what: 'side-on two-shot in the dark: Brody small at left, the shape stooped over him in the doorway' },
  S05: { beats: ['B04', 'B06', 'B15'], what: "close on its fingers creeping toward Brody's grin (dark); B15: the last orange strip slides off them" },
  S06: { beats: ['B05', 'B06', 'B07'], what: 'the living-room window: blind shut (dark); the cord jams; the blind ripped off; dawn bursts in' },
  S07: { beats: ['B06'], what: 'tracking Milo sprinting out of the hall mouth past the dark doorway' },
  S08: { beats: ['B07', 'B16'], what: 'THE REVEAL: Milo\'s doorway from the living room, the monster whole in the dawn light; B16 dark and empty in the beam' },
  S09: { beats: ['B08'], what: 'daylight side-on wide: Brody limbos out under its arm; the punch-in on the blazer on "small"' },
  S10: { beats: ['B09', 'B13'], what: 'extreme close-up of its head in daylight (slightly high: the round top shows); B13 the lens blinks' },
  S11: { beats: ['B10', 'B11'], what: 'Brody on the kitchen chair, his eye a finger\'s width off its lens' },
  S12: { beats: ['B11'], what: 'POV into its peephole: the black blinks (mostly a 2D comp)' },
  S13: { beats: ['B12', 'B13'], what: 'low from the floor: Brody falls onto his back, its head high above him' },
  S14: { beats: ['B14'], what: 'time-lapse from beside the TV: the boys asleep on the couch, dead phones on the table, Brody\'s door open' },
  S15: { beats: ['B15'], what: 'Milo\'s hand on the dead switch beside his doorway, its frozen fingers in the narrowing orange strip' },
  S16: { beats: ['B15'], what: 'the old flashlight in Milo\'s hands: dead click, empty slot; the catch, the battery jammed home' },
  S17: { beats: ['B15'], what: 'the coffee table: the remote cracked open, batteries popping, one rolling under the couch' },
  S18: { beats: ['B15'], what: 'Brody dives under the couch and pops up beside his open bedroom door, tossing the battery' },
  S19: { beats: ['B17', 'B18', 'B19'], what: 'THE PEAK: the beam on Brody, front-on; the monster stooped in his open doorway behind him, its fingers an inch from the back of his head, lit; his shadow\'s edge a hair from them' },
  S20: { beats: ['B18'], what: 'Milo behind the flashlight, the beam toward camera (a soft flare), Milo left of centre' },
};

const BASE = { closetOpen: OPEN_WIDE, miloPeephole: true, brodyPeephole: false, miloDoorOpen: MILO_OPEN, brodyDoorOpen: BRODY_OPEN,
  power: false, blind: 'shut', window: 'dark', guestAt: 'milo', guestPose: 'reach', creep: 1, curlK: 1, lensOpen: 1,
  milo: 'living', miloHands: 'free', brody: 'beside', phones: 'hall', chair: 'home', remote: 'closed', batteries: 'in',
  flashlight: 'counter', flashlightOn: false, batteryDoor: 'shut', slot: 'empty', switchUp: false };
const DARK = { ...BASE, light: 'dark', window: 'dark' };
const DAY = { ...BASE, light: 'day', window: 'day', blind: 'floor', clock: '6:00 AM' };
const PER = {
  B01: { ...DARK, clock: '5:59 AM', miloDoorSwing: [0.05, 0.5], guestPose: 'frame', curl: [0.6, 0.9], creep: 0, brody: 'knob', milo: 'hallFloor', miloHands: 'overMouth', cut: 0.5,
    note: "S01 0-0.5 (latch click on frame 1, the swing), S02 from 0.5: the shape fills the doorway; 0.6-0.9 the fingers curl slowly round the latch-side frame (dark); 'Milo?' 0.97" },
  B02: { ...DARK, clock: '5:59 AM', guestPose: 'frame', creep: 0, brody: 'doorway', milo: 'hallFloor', miloHands: 'overMouth', note: "S03, cut on 'It's' (1.44) to S04" },
  B03: { ...DARK, clock: '5:59 AM', guestPose: 'frame', creep: 0, brody: 'hug', hugAt: [1.35, 1.75], milo: 'hallFloor', miloHands: 'overMouth', note: "Brody tips his head back; arms swing open for a hug on 'tall'" },
  B04: { ...DARK, clock: '5:59 AM', guestPose: 'creep', creepRamp: [0, 0.15], brody: 'hug', hugK: 1, milo: 'hallFloor', miloHands: 'overMouth', note: "the fingers creep off the frame toward Brody's grin, about a hand's width; 0.9 s hold after 'door'" },
  B05: { ...DARK, clock: '5:59 AM', guestPose: 'creep', creepRamp: [0.15, 0.2], brody: 'hug', hugK: 1, milo: 'hallFloor', miloHands: 'comingDown', handsDown: [0.3, 1.1], clockPulse: 1.02, cut: 1.84,
    note: "S03: Milo's hands come off his mouth, eyes to the window; the clock pulses on 'six'; cut on 'The' to S06 (blinds shut)" },
  B06: { ...DARK, clock: '5:59 AM', guestPose: 'creep', creepRamp: [0.2, 1.0], brody: 'hug', hugK: 1, milo: 'sprint', sprint: [0, 1.6], cordYank: [3.25, 3.7], rip: [4.95, 5.6],
    segments: [[0, 'S07'], [1.6, 'S05'], [3.1, 'S06'], [4.8, 'S06']], note: 'S07 sprint; S05 an inch closer; S06 the cord jams (the blind hangs crooked, still shut); S06 he rips the whole blind off the wall' },
  B07: { ...DAY, light: 'dawn', window: 'dawn', clock: '6:00 AM', brody: 'hug', hugK: 1, milo: 'window', cut: 0.4, note: 'S06 0-0.4 dawn bursts (one cut, no flicker); S08 the reveal: frozen mid-reach an inch from his face; 0.9 s hold' },
  B08: { ...DAY, brody: 'limbo', limbo: [0.0, 0.5], milo: 'window', punchIn: 2.13, note: "Brody limbos out under the frozen arm (0.5 s), squints up at it; punch-in ~120% on the blazer on 'small'" },
  B09: { ...DAY, brody: 'beside', milo: 'window', note: 'S10 head XCU in daylight; the rule strip slides in (stays through B10)' },
  B10: { ...DAY, brody: 'chair', chair: 'doorway', chairStep: [1.6, 2.05], milo: 'window', note: "one finger up on 'peephole'; on 'face' he steps up on the chair and leans his eye in (never touching)" },
  B11: { ...DAY, brody: 'chairEye', chair: 'doorway', milo: 'window', blink: [2.59, 2.79], cut: 0.52, note: "S11 0.5 s, cut on 'Pitch' to S12 (POV); the black blinks on 'blinks' (6 frames)" },
  B12: { ...DAY, brody: 'fall', fall: [0, 0.5], chair: 'tipped', chairTip: 0.25, milo: 'window', stamp: 0.54, note: "Brody topples off the chair onto his back; 'RULE 3: BROKEN' slams on 'back'" },
  B13: { ...DAY, brody: 'floorHands', hands: [0, 0.6], chair: 'tipped', milo: 'window', blink: [2.57, 2.77], cut: 1.79, note: "hands clamp over his mouth; cut on 'It' to S10; the lens blinks on 'anywhere' (allowed while held)" },
  B14: { ...DAY, light: 'timelapse', window: 'timelapse', clock: '6:02 AM', clockTo: '5:57 PM', brody: 'couch', milo: 'couch', phones: 'table', chair: 'tipped', drop: [0.62, 1.2], sleep: 1.97, sunsetAt: 2.68, jolt: [2.68, 2.95],
    note: "S14 time-lapse: they drop onto the couch on 'Up all night', out cold by 'sleep', heads together; daylight sweeps; on 'sunset' the light goes orange and both jolt upright. Phones black on the table (no power). The monster is out of frame (still frozen in Milo's doorway)." },
  B15: { ...DAY, light: 'sunset-strip', window: 'sunset', clock: '5:58 PM', brody: 'couch', milo: 'switch', phones: 'table', chair: 'tipped',
    segments: [[0, 'S15'], [1.5, 'S16'], [3.1, 'S17'], [4.8, 'S18'], [7.0, 'S16'], [8.2, 'S05'], [9.2, 'BLACK']],
    switchAt: 0.6, strip: [1.0, 0.6], deadClick: 1.9, shake: [2.25, 2.9], crack: 3.5, battOut: 3.62, roll: [3.7, 4.6], dive: [4.9, 6.2], toss: [6.55, 7.15],
    catch: 7.2, jam: [7.55, 7.95], slide: [8.25, 9.15], black: [9.2, 10.2], brodyPeepholeFrom: 9.2,
    note: 'all the fast action is the boys\'; the fingers never move while lit; in the black (9.2-10.2) it switches doors, unseen' },
  B16: { ...BASE, light: 'flashlight', window: 'night', blind: 'floor', clock: '5:59 PM', guestAt: 'brody', guestPose: 'brody-reach', brodyPeephole: true, milo: 'beam', brody: 'atHisDoor',
    phones: 'table', chair: 'tipped', remote: 'open', batteries: 'out', flashlight: 'hand', flashlightOn: true, slot: 'loaded', drift: [2.3, 3.82],
    note: "CLICK on frame 1: the beam on Milo's doorway, empty (the door open on the dark room); after 'doors' the beam drifts right in total silence" },
  B17: { ...BASE, light: 'flashlight', window: 'night', blind: 'floor', clock: '5:59 PM', guestAt: 'brody', guestPose: 'brody-reach', brodyPeephole: true, milo: 'beam', brody: 'beam', handsK: 1,
    phones: 'table', chair: 'tipped', remote: 'open', batteries: 'out', flashlight: 'hand', flashlightOn: true, slot: 'loaded',
    note: 'S19 hard cut on the scare peak: Brody front-on in the beam, hands over his mouth; behind him, stooped in his doorway, it, frozen, fingers an inch from the back of his head; the beam from Milo off frame left lights them; his shadow\'s edge a hair from them' },
  B18: { ...BASE, light: 'flashlight', window: 'night', blind: 'floor', clock: '5:59 PM', guestAt: 'brody', guestPose: 'brody-reach', brodyPeephole: true, milo: 'beam', brody: 'beam', handsK: 1,
    phones: 'table', chair: 'tipped', remote: 'open', batteries: 'out', flashlight: 'hand', flashlightOn: true, slot: 'loaded', turn: [1.25, 2.58], turnTo: 0.42, cut: 1.19,
    note: "S20 (Milo out loud), cut on 'Don't' to S19: Brody's head begins a quarter turn; the shadow's edge creeps toward its fingers, never onto them" },
  B19: { ...BASE, light: 'flashlight', window: 'night', blind: 'floor', clock: '5:59 PM', guestAt: 'brody', guestPose: 'brody-reach', brodyPeephole: true, milo: 'beam', brody: 'beam', handsK: 1,
    phones: 'table', chair: 'tipped', remote: 'open', batteries: 'out', flashlight: 'hand', flashlightOn: true, slot: 'loaded', headTurn: 0.42, freeze: true,
    note: "freeze on S19's last frame (red flash); the CTA" },
};
export const EP03_STATE = {};
function rebuildTable() {
  for (const b of BEATS_P3) EP03_STATE[b.id] = Object.freeze({ id: b.id, t0: b.t0, t1: b.t1, shots: b.shots.slice(), words: WORDS[b.id] || {}, ...PER[b.id] });
}
rebuildTable();
export function setBeatTimesP3(beats) {
  for (const b of beats) { const o = BEATS_P3.find((x) => x.id === b.id); if (o) { o.t0 = b.start ?? b.t0; o.t1 = b.end ?? b.t1; if (b.shots) o.shots = b.shots.slice(); } }
  rebuildTable();
}
const rampK = (t, [a, b], ease = EASE.inOut) => ease(remap(t, a, b));
export function p3State(id, localT = 0) {
  const s0 = EP03_STATE[id];
  if (!s0) throw new Error(`p3State: unknown beat ${id}`);
  const s = { ...s0, beat: id, t: localT };
  const t = localT;
  if (s0.miloDoorSwing) s.miloDoorOpen = MILO_OPEN * EASE.out(remap(t, s0.miloDoorSwing[0], s0.miloDoorSwing[1]));
  s.curlK = s0.curl ? rampK(t, s0.curl) : (s0.guestPose === 'frame' ? 1 : s0.curlK);
  if (s0.creepRamp) s.creep = lerp(s0.creepRamp[0], s0.creepRamp[1], EASE.inOut(remap(t, 0, s0.t1 - s0.t0)));
  s.hugK = s0.hugAt ? rampK(t, s0.hugAt) : (s0.hugK ?? 0);
  s.miloHandsK = s0.miloHands === 'overMouth' ? 1 : s0.handsDown ? 1 - rampK(t, s0.handsDown) : 0;
  s.sprintK = s0.sprint ? rampK(t, s0.sprint, (x) => x) : 0;
  if (id === 'B06') {
    if (t >= s0.sprint[1]) s.milo = 'window';
    s.ripK = rampK(t, s0.rip);
    s.blind = t < s0.cordYank[0] + 0.3 ? 'shut' : t < s0.rip[0] ? 'jammed' : t < s0.rip[1] ? 'ripping' : 'floor';
    s.cordK = rampK(t, s0.cordYank);
  } else s.ripK = s.blind === 'floor' ? 1 : 0;
  s.limboK = s0.limbo ? rampK(t, s0.limbo) : (['beside', 'chair', 'chairEye', 'fall', 'floorHands'].includes(s0.brody) ? 1 : 0);
  s.chairStepK = s0.chairStep ? rampK(t, s0.chairStep) : (s0.brody === 'chairEye' ? 1 : 0);
  s.fallK = s0.fall ? rampK(t, s0.fall, EASE.in) : (s0.brody === 'floorHands' ? 1 : 0);
  if (s0.chairTip !== undefined) s.chair = t < s0.chairTip ? 'doorway' : 'tipped';
  s.handsK = s0.hands ? rampK(t, s0.hands) : (s0.handsK ?? 0);
  s.lensOpen = s0.blink && t >= s0.blink[0] && t < s0.blink[1] ? 0 : 1;
  if (id === 'B14') {
    s.timelapseK = rampK(t, [s0.drop[0], s0.sunsetAt], (x) => x);
    s.asleep = t >= s0.sleep && t < s0.sunsetAt;
    s.dropK = rampK(t, s0.drop);
    s.joltK = rampK(t, s0.jolt, EASE.out);
    if (t >= s0.sunsetAt) { s.light = 'sunset'; s.window = 'sunset'; s.clock = '5:57 PM'; }
  } else s.timelapseK = ['B15', 'B16', 'B17', 'B18', 'B19'].includes(id) ? 1 : 0;
  if (id === 'B15') {
    const seg = s0.segments.filter(([a]) => t >= a).pop();
    s.segment = seg ? seg[1] : 'S15';
    s.switchUp = t >= s0.switchAt;
    s.stripW = lerp(s0.strip[0], s0.strip[1], EASE.inOut(remap(t, 0, 1.5)));
    s.stripSlide = rampK(t, s0.slide, (x) => x);
    s.flashlight = t >= 1.5 ? 'hand' : 'counter';
    s.batteryDoor = t >= s0.shake[0] && t < s0.jam[1] ? 'open' : 'shut';
    s.slot = t >= s0.jam[0] + 0.2 ? 'loaded' : 'empty';
    s.remote = t >= s0.crack ? 'open' : 'closed';
    s.batteries = t >= s0.battOut ? 'out' : 'in';
    s.rollK = rampK(t, s0.roll, EASE.out);
    s.diveK = rampK(t, s0.dive, (x) => x);
    s.tossK = rampK(t, s0.toss, (x) => x);
    if (t >= s0.dive[0]) s.brody = t < s0.dive[1] ? 'dive' : 'atHisDoor';
    s.milo = t < 1.5 ? 'switch' : t < 3.1 ? 'flashlight' : t < 7.0 ? 'table' : 'flashlight';
    s.black = t >= s0.black[0];
    if (s.black) { s.light = 'black'; s.guestAt = 'brody'; s.guestPose = 'brody-reach'; }
    s.brodyPeephole = t >= s0.brodyPeepholeFrom;
  } else s.black = false;
  if (s0.drift) s.beamDrift = rampK(t, s0.drift, EASE.inOut); else s.beamDrift = 0;
  if (s0.turn) s.headTurn = s0.turnTo * EASE.inOut(remap(t, s0.turn[0], s0.turn[1])); else s.headTurn = s0.headTurn ?? 0;
  s.frozen = !(s.light === 'dark' || s.light === 'black');
  return s;
}
export function p3StateAt(T) {
  const b = BEATS_P3.find((x) => T >= x.t0 && T < x.t1) || BEATS_P3[BEATS_P3.length - 1];
  return p3State(b.id, T - b.t0);
}
export function setupStateP3(sid, { beat = null, t = 0 } = {}) {
  const su = SETUPS_P3[sid];
  if (!su) throw new Error(`setupStateP3: unknown setup ${sid}`);
  const id = beat || su.beats[0];
  if (!su.beats.includes(id)) throw new Error(`setupStateP3: ${sid} is not used in ${id}`);
  return { ...p3State(id, t), setup: sid, setupInfo: su };
}

// ============================================================================================ props
const isBox = (o, w, h, d, tol = 0.02) => o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' &&
  Math.abs(o.geometry.parameters.width - w) < tol && Math.abs(o.geometry.parameters.height - h) < tol && Math.abs(o.geometry.parameters.depth - d) < tol;
const near = (o, x, y, z, tol = 0.03) => Math.abs(o.position.x - x) < tol && Math.abs(o.position.y - y) < tol && Math.abs(o.position.z - z) < tol;

// The old flashlight: a dented red-black barrel, a wide chrome head with a warm old bulb (amber filament glow), a
// slide switch, and a battery door at the tail. Built lying along +z (the beam end at +z). No text, no logos.
export function makeFlashlightP3() {
  const g = new THREE.Group(); g.name = 'FLASHLIGHT_P3';
  const body = plastic(0x7a1f1a, { roughness: 0.55, clearcoat: 0.25 });
  const dark = plastic(0x1b1b1d, { roughness: 0.6 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xb9b4a8, metalness: 0.9, roughness: 0.3 });
  const barrel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.15, 24), body)); barrel.rotation.x = Math.PI / 2; barrel.position.z = -0.1; g.add(barrel);
  const neck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.17, 0.25, 24), body)); neck.rotation.x = Math.PI / 2; neck.position.z = 0.58; g.add(neck);
  const head = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.22, 28), chrome)); head.rotation.x = Math.PI / 2; head.position.z = 0.8; g.add(head);
  const refl = new THREE.Mesh(new THREE.CircleGeometry(0.25, 28), new THREE.MeshPhysicalMaterial({ color: 0xd8d2c2, metalness: 1, roughness: 0.18 })); refl.position.z = 0.905; g.add(refl);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0x3a2a14, emissive: 0xffa040, emissiveIntensity: 0, roughness: 0.3 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), bulbMat); bulb.position.z = 0.93; g.add(bulb);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xfff3dd, transparent: true, opacity: 0.25, roughness: 0.05, transmission: 0, emissive: 0xffb060, emissiveIntensity: 0 });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.27, 28), lensMat); lens.position.z = 0.915; g.add(lens);
  const slide = rbox(0.09, 0.07, 0.22, dark, 0.02); slide.position.set(0, 0.17, 0.25); g.add(slide);
  const ribs = rbox(0.34, 0.34, 0.05, dark, 0.02); ribs.position.z = -0.62; g.add(ribs);
  const doorPivot = new THREE.Group(); doorPivot.position.set(0, -0.16, -0.66); g.add(doorPivot); // the tail battery door, hinged at its bottom edge
  const door = rbox(0.3, 0.3, 0.05, dark, 0.02); door.position.set(0, 0.16, -0.025); doorPivot.add(door);
  const slotHole = new THREE.Mesh(new THREE.CircleGeometry(0.12, 18), new THREE.MeshBasicMaterial({ color: 0x050505 })); slotHole.position.z = -0.64; slotHole.rotation.y = Math.PI; g.add(slotHole);
  const cell = makeBattery(); cell.rotation.x = Math.PI / 2; cell.position.z = -0.55; cell.visible = false; g.add(cell);
  g.userData = {
    bulb, lens, door: doorPivot, cell, bulbPos: () => bulb.getWorldPosition(V(0, 0, 0)),
    aim: () => V(0, 0, 1).transformDirection(g.matrixWorld),
    setOn(k = 1) { bulbMat.emissiveIntensity = 6 * k; lensMat.emissiveIntensity = 0.9 * k; },
    setBatteryDoor(open = false) { doorPivot.rotation.x = open ? 1.9 : 0; },
    setSlot(loaded = false) { cell.visible = !!loaded; },
  };
  return g;
}
// One AA battery: one plain matte mid-blue body (no band: a dark body with a copper-coloured top copies a battery
// brand's trade dress), silver ends. No text, no marks.
export function makeBattery() {
  const g = new THREE.Group(); g.name = 'BATTERY';
  const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 18), plastic(0x3b5a8a, { roughness: 0.55, clearcoat: 0.2 }))); g.add(body);
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xc8c8c8, metalness: 0.9, roughness: 0.25 });
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), metal); nub.position.y = 0.245; g.add(nub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 16), metal); cap.position.y = -0.234; g.add(cap);
  return g;
}
// The TV remote: a charcoal rounded bar with blank rubber buttons; its battery cover (userData.cover) slides off the
// back. setOpen(k): 0 shut, 1 the cover off beside it and the battery well open. Built lying flat along z.
export function makeRemoteP3() {
  const g = new THREE.Group(); g.name = 'REMOTE_P3';
  const shell = rbox(0.36, 0.1, 1.15, plastic(0x26272b, { roughness: 0.5, clearcoat: 0.3 }), 0.04); shell.position.y = 0.05; g.add(shell);
  const btn = plastic(0x4a4c52, { roughness: 0.7 });
  for (let i = 0; i < 4; i++) for (const x of [-0.08, 0.08]) { const b = rbox(0.09, 0.03, 0.08, btn, 0.012); b.position.set(x, 0.11, 0.25 - i * 0.14); g.add(b); }
  const power = rbox(0.1, 0.03, 0.1, plastic(0x8a2a24, { roughness: 0.6 }), 0.015); power.position.set(0, 0.11, 0.45); g.add(power);
  const well = rbox(0.24, 0.02, 0.46, new THREE.MeshBasicMaterial({ color: 0x0b0b0c }), 0.01); well.position.set(0, -0.002, -0.25); well.visible = false; g.add(well);
  const cover = rbox(0.28, 0.03, 0.48, plastic(0x26272b, { roughness: 0.5, clearcoat: 0.3 }), 0.012); cover.position.set(0, 0.0, -0.25); g.add(cover);
  const home = cover.position.clone();
  g.userData = { cover, well, setOpen(k = 0) { const e = clamp01(k); cover.position.copy(home).add(V(0.42 * e, -0.03 * e + 0.03 * Math.sin(Math.PI * e), -0.12 * e)); cover.rotation.set(Math.PI * e, 0, 0.4 * e); well.visible = e > 0.2; } };
  return g;
}
function makeChair() {
  const g = new THREE.Group(); g.name = 'KITCHEN_CHAIR';
  const wood = plastic(0x9a6a3e, { roughness: 0.55, clearcoat: 0.2 });
  const seat = rbox(1.5, 0.16, 1.45, wood, 0.05); seat.position.y = CHAIR.seatY - 0.08; g.add(seat);
  for (const [x, z] of [[-0.62, -0.6], [0.62, -0.6], [-0.62, 0.6], [0.62, 0.6]]) { const lg = rbox(0.14, CHAIR.seatY - 0.16, 0.14, wood, 0.03); lg.position.set(x, (CHAIR.seatY - 0.16) / 2, z); g.add(lg); }
  for (const x of [-0.62, 0.62]) { const p = rbox(0.14, 1.9, 0.14, wood, 0.03); p.position.set(x, CHAIR.seatY + 0.95, -0.62); g.add(p); }
  for (const y of [2.75, 3.55]) { const r = rbox(1.36, 0.22, 0.1, wood, 0.03); r.position.set(0, y, -0.63); g.add(r); }
  return g; // seat front toward +z
}
// The full shut blind for the left-wall window (Part 1-2 had a half blind): a headrail, 21 closed slats, a bottom rail,
// the cord on the right (+z) end. Pivot groups: the slat stack hangs from the headrail.
const JAM_TILT = 0.45;   // the jammed blind's tilt (rad)
function makeBlindP3() {
  const g = new THREE.Group(); g.name = 'BLIND_P3';
  const white = plastic(0xf1f1ee, { roughness: 0.5, clearcoat: 0.2 });
  const W = WINDOW, len = W.z[1] - W.z[0] + 0.3, zc = (W.z[0] + W.z[1]) / 2;
  const rail = rbox(0.24, 0.2, len + 0.1, white, 0.04); rail.position.set(0, 0, 0); g.add(rail);
  const stack = new THREE.Group(); stack.name = 'BLIND_STACK'; g.add(stack);
  const n = 21, top = -0.12, bottom = -(W.y[1] - W.y[0]) - 0.05;
  for (let i = 0; i < n; i++) { const s = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.17, len), white)); s.position.set(0.02, top - 0.08 - i * (top - bottom) / n, 0); s.rotation.z = 0.32; stack.add(s); } // REVIEW: tilted 0.32 so each slat's edge reads as a pale line
  const br = rbox(0.12, 0.08, len, white, 0.03); br.position.set(0.02, bottom - 0.02, 0); stack.add(br);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.6, 6), matte(0xe9e6de)); cord.position.set(0.1, -1.3, len / 2 - 0.15); g.add(cord);
  const pull = rbox(0.06, 0.16, 0.06, white, 0.02); pull.position.set(0.1, -2.66, len / 2 - 0.15); g.add(pull);
  g.position.set(L.room.x0 + 0.16, W.y[1] + 0.12, zc);
  const home = g.position.clone();
  g.userData = { stack, cord, pull, rail, bottomRail: br, home, len,
    setState(st = 'shut', k = 0) {
      g.position.copy(home); g.rotation.set(0, 0, 0); stack.rotation.set(0, 0, 0); stack.position.set(0, 0, 0); stack.scale.y = 1;
      cord.scale.y = 1; cord.position.y = -1.3; pull.position.y = -2.66;
      cord.visible = pull.visible = true;
      if (st === 'jammed' || st === 'ripping') { // one side's cord jammed: the stack hangs crooked from the headrail
        // REVIEW: clearly crooked (26 degrees), pivoting on the jammed cord's end (+z, it stays up; the far end drops)
        const th = -JAM_TILT, zp = len / 2 - 0.15;
        stack.rotation.x = th; stack.position.set(0, zp * Math.sin(th) - 0.05, zp - zp * Math.cos(th));
        cord.scale.y = 1.12; cord.position.y = -1.3 * 1.12; pull.position.y = -2.66 - 0.32; // the cord pulled taut, longer
      }
      if (st === 'ripping') { // torn off the wall, headrail and all, in mid-air (k 0..1)
        // REVIEW: the bottom swings out into the room (toward Milo's hands) and the headrail comes off its brackets and
        // drops forward: at ripK 0.61 (S06-rip) a diagonal slab from the window top to his chest. (Before, the stack swung
        // the other way, into the wall, and the frame showed no blind at all.)
        const e = clamp01(k);
        g.position.set(home.x + 0.25 * e, home.y - 0.72 * e, home.z + 0.2 * e); g.rotation.set(0.12 * e, 0, 0.95 * e);
      }
      if (st === 'floor') { // a crumpled heap on the floor under the bare window
        // REVIEW: it lay rotated the wrong way (half inside the wall); now flat on the floor reaching into the room, the
        // slats bunched up (stack scaled), clear of the kitchen base and the floor lamp
        g.position.set(home.x + 0.35, 0.16, home.z + 1.0); g.rotation.set(0, 0.1, Math.PI / 2 - 0.08);
        stack.rotation.set(0.06, 0, 0); stack.scale.y = 0.45; cord.visible = false; pull.visible = false;
      }
      g.updateMatrixWorld(true);
    } };
  return g;
}
function switchP3() {
  const g = new THREE.Group(); g.name = 'WALL_SWITCH_P3';
  const plate = shadowed(rbox(0.34, 0.54, 0.05, plastic(0xf2efe7, { roughness: 0.4, clearcoat: 0.3 }), 0.02)); g.add(plate);
  const toggle = shadowed(rbox(0.08, 0.17, 0.08, plastic(0xf7f5ef, { roughness: 0.35, clearcoat: 0.4 }), 0.025)); toggle.position.z = 0.05; g.add(toggle);
  g.position.copy(SWITCH_P3); // faces +z, into the living room
  const set = (up = false) => { toggle.rotation.x = up ? -0.35 : 0.35; toggle.position.y = up ? 0.04 : -0.04; };
  set(false);
  return { group: g, toggle, set };
}
// A charging cable from a dead phone to the power strip (a thin tube along a sagging curve).
function cable(points, color = 0xf0f0ee) {
  const curve = new THREE.CatmullRomCurve3(points);
  return shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.022, 6, false), matte(color, 0.6)));
}

// ============================================================================================ rooms
function darkRoom(name, R, { bedAt, bedRot = 0, blanket = 0x2f3b55, extras = () => {} } = {}) {
  const room = new THREE.Group(); room.name = name;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), new THREE.MeshStandardMaterial({ map: woodTexture(4, 5), roughness: 0.5 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set((R.x0 + R.x1) / 2, 0.001, (R.z0 + R.z1) / 2); fl.receiveShadow = true; room.add(fl);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), matte(0x4a4844, 0.95)); ceil.rotation.x = Math.PI / 2; ceil.position.set((R.x0 + R.x1) / 2, WALL_H, (R.z0 + R.z1) / 2); room.add(ceil);
  const wallMat = matte(0xd9d3c8, 0.92);
  const box = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, WALL_H, z1 - z0), wallMat); m.position.set((x0 + x1) / 2, WALL_H / 2, (z0 + z1) / 2); m.receiveShadow = m.castShadow = true; room.add(m); return m; };
  for (const w of R.walls) box(...w);
  const wood = plastic(0x6e4a2c, { roughness: 0.55, clearcoat: 0.2 });
  const bed = new THREE.Group(); room.add(bed);
  { const len = 6.0; const fr = rbox(3.4, 1.0, len, wood, 0.06); fr.position.y = 0.5; bed.add(fr);
    const mt = rbox(3.2, 0.6, len - 0.2, plastic(0xf1efe9, { roughness: 0.8 }), 0.12); mt.position.y = 1.3; bed.add(mt);
    const bl = rbox(3.35, 0.3, len * 0.62, plastic(blanket, { roughness: 0.85, clearcoat: 0.05 }), 0.1); bl.position.set(0, 1.62, len * 0.17); bed.add(bl);
    const pl = rbox(2.3, 0.45, 1.0, plastic(0xffffff, { roughness: 0.8 }), 0.18); pl.position.set(0, 1.85, -len / 2 + 0.9); bed.add(pl);
    const hb = rbox(3.4, 2.8, 0.25, wood, 0.06); hb.position.set(0, 1.4, -len / 2 - 0.05); bed.add(hb); }
  bed.position.copy(bedAt); bed.rotation.y = bedRot;
  extras(room, wood);
  room.traverse((o) => { if (o.isMesh && o !== fl && o !== ceil) { o.castShadow = true; o.receiveShadow = true; } });
  return room;
}
// Cut a 3.0 x 7.25 opening in a wall slab (a BoxGeometry mesh of thickness 0.35) and add the raw jamb faces + sill.
function cutOpening(apt, wall, D) {
  const wm = wall.material; wall.visible = false;
  const p = wall.position, g = wall.geometry.parameters;
  const alongX = g.width > g.depth;
  const lo = alongX ? p.x - g.width / 2 : p.z - g.depth / 2, hi = alongX ? p.x + g.width / 2 : p.z + g.depth / 2;
  const c = alongX ? D.O.x : D.O.z, o0 = c - D.half, o1 = c + D.half;
  const piece = (a0, a1, y0, y1) => {
    const m = new THREE.Mesh(alongX ? new THREE.BoxGeometry(a1 - a0, y1 - y0, g.depth) : new THREE.BoxGeometry(g.width, y1 - y0, a1 - a0), wm);
    if (alongX) m.position.set((a0 + a1) / 2, (y0 + y1) / 2, p.z); else m.position.set(p.x, (y0 + y1) / 2, (a0 + a1) / 2);
    m.castShadow = m.receiveShadow = true; m.name = 'WALL_PIECE'; apt.add(m); return m;
  };
  piece(lo, o0, 0, WALL_H); piece(o1, hi, 0, WALL_H); piece(o0, o1, D.top, WALL_H);
  const trim = plastic(C.frame, { roughness: 0.5 });
  const mid = doorPt(D, 0, 0, -D.depth / 2);
  for (const u of [-D.half + 0.03, D.half - 0.03]) { const j = alongX ? rbox(0.06, D.top, 0.36, trim, 0.02) : rbox(0.36, D.top, 0.06, trim, 0.02); j.position.copy(doorPt(D, u, D.top / 2, -D.depth / 2)); apt.add(j); }
  const head = alongX ? rbox(3.0, 0.06, 0.36, trim, 0.02) : rbox(0.36, 0.06, 3.0, trim, 0.02); head.position.copy(doorPt(D, 0, D.top - 0.03, -D.depth / 2)); apt.add(head);
  const sill = alongX ? rbox(3.0, 0.04, 0.4, plastic(0x6e4a2c, { roughness: 0.5 }), 0.015) : rbox(0.4, 0.04, 3.0, plastic(0x6e4a2c, { roughness: 0.5 }), 0.015);
  sill.position.copy(mid).setY(0.02); apt.add(sill);
}
// Split an interior door group into its frame (trims) and a LEAF on a hinge group at the hinge edge.
function hingeLeaf(group, existingLeaf = null) {
  let leaf = existingLeaf;
  if (!leaf) {
    leaf = new THREE.Group(); leaf.name = 'DOOR_LEAF';
    for (const c of [...group.children]) if (Math.abs(c.position.x) < 1.3 && c.position.y < 7.4) leaf.add(c);
    group.add(leaf);
  }
  let knob = null; leaf.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && !knob) knob = o; });
  const hinge = new THREE.Group(); hinge.name = 'DOOR_HINGE'; hinge.position.set(-1.5, 0, -0.06); group.add(hinge);
  hinge.add(leaf); leaf.position.set(1.5, 0, 0.06);
  return { hinge, leaf, knob };
}

// ============================================================================================ the apartment
function resolveState(beatOrState, extra = {}) {
  const base = typeof beatOrState === 'string' ? p3State(beatOrState, extra.t ?? 0) : { ...p3State('B07'), ...beatOrState };
  return { ...base, ...extra };
}
export function makeApartmentP3(beatOrState = 'B01', extra = {}) {
  const st = resolveState(beatOrState, extra);
  // Part 2's last state (B20: the closet open, Milo's phone dead on the sneaker, the peephole on Milo's door)
  const apt = makeApartmentV2(v2State('B20', 0));
  apt.name = 'APARTMENT_EP03';
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }
  const ud = apt.userData;
  const living = apt.getObjectByName('LIVING');
  // ---- set fixes: the front-wall picture inside Milo's opening goes; the right-wall picture clears Brody's casing
  if (living) for (const o of living.children) {
    if (o.isGroup && near(o, L.hall.x0 - 2.4, 6.2, L.room.z0 + 0.08, 0.05)) o.visible = false;
    if (o.isGroup && near(o, L.room.x1 - 0.08, 5.6, 8.0, 0.05)) o.position.z = 9.0;
    if (o.isGroup && near(o, L.couch.x - 5.2, 0, L.couch.z + 0.6, 0.05)) o.position.copy(PLANT_L_P3);
  }
  // ---- Milo's bedroom: the opening, a dark furnished room with NO window, the leaf on its hinge
  const DM = DOORS.milo, DB = DOORS.brody;
  const frontWall = apt.children.find((o) => isBox(o, 8.4, WALL_H, 0.35) && Math.abs(o.position.x + 7.8) < 0.05 && Math.abs(o.position.z + 4.175) < 0.05);
  if (frontWall) cutOpening(apt, frontWall, DM);
  for (const o of apt.children) if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && Math.abs(o.position.x + 8.15) < 0.06 && Math.abs(o.position.z + 9.35) < 0.06) o.visible = false;
  const MR = { x0: -12, x1: -3.95, z0: -14, z1: -4.35 };
  const miloRoom = darkRoom('MILO_BEDROOM', { ...MR, walls: [[MR.x0 - 0.35, MR.x0, MR.z0, MR.z1], [MR.x0 - 0.35, MR.x1, MR.z0 - 0.35, MR.z0]] },
    { bedAt: V(MR.x0 + 2.0, 0, MR.z0 + 3.4), extras: (room, wood) => {
      const dresser = rbox(3.0, 3.0, 1.4, wood, 0.06); dresser.position.set(-7.2, 1.5, MR.z0 + 0.75); room.add(dresser);
      const desk = rbox(1.9, 0.2, 3.0, wood, 0.04); desk.position.set(MR.x1 - 1.0, 3.0, -6.6); room.add(desk);
      for (const dz of [-1.35, 1.35]) { const lg = rbox(1.7, 2.9, 0.15, wood, 0.03); lg.position.set(MR.x1 - 1.0, 1.45, -6.6 + dz); room.add(lg); }
      const mon = rbox(0.2, 1.4, 2.1, plastic(0x111114, { roughness: 0.2, clearcoat: 1 }), 0.04); mon.position.set(MR.x1 - 0.45, 4.0, -6.6); room.add(mon);
      const rug = rbox(4.2, 0.04, 3.0, matte(0x5d6b5a, 0.95), 0.02); rug.position.set(-7.4, 0.03, -8.2); room.add(rug);
      const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), plastic(0xd8572a))); ball.position.set(-10.6, 0.45, -5.6); room.add(ball);
    } });
  apt.add(miloRoom);
  const d1 = apt.getObjectByName('BEDROOM_DOOR_MILO');
  const milo = hingeLeaf(d1, d1.getObjectByName('BEDROOM_DOOR_LEAF'));
  const miloPh = ud.bedroomPeephole;
  // ---- Brody's bedroom: the same on the right wall, with Part 3's new peephole on his leaf
  const rightWall = apt.children.find((o) => isBox(o, 0.35, WALL_H, 14.7) && Math.abs(o.position.x - 7.175) < 0.05);
  if (rightWall) cutOpening(apt, rightWall, DB);
  for (const o of apt.children) if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && Math.abs(o.position.x - 10.425) < 0.06 && Math.abs(o.position.z - 5.675) < 0.06) o.visible = false;
  const BR = { x0: 7.35, x1: 13.15, z0: 1.35, z1: 10 };
  const brodyRoom = darkRoom('BRODY_BEDROOM', { ...BR, walls: [[BR.x0, BR.x1 + 0.35, BR.z0 - 0.35, BR.z0], [BR.x1, BR.x1 + 0.35, BR.z0 - 0.35, BR.z1 + 0.35], [BR.x0, BR.x1 + 0.35, BR.z1, BR.z1 + 0.35]] },
    { bedAt: V(BR.x1 - 1.9, 0, BR.z1 - 3.0), bedRot: Math.PI, blanket: 0xe0662a, extras: (room, wood) => {
      const bean = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 14), plastic(0x3e9a4a, { roughness: 0.7 }))); bean.scale.set(1, 0.7, 1); bean.position.set(BR.x0 + 1.6, 0.7, BR.z1 - 1.6); room.add(bean);
      const dr2 = rbox(2.8, 2.6, 1.3, wood, 0.06); dr2.position.set(BR.x0 + 2.6, 1.3, BR.z0 + 0.7); room.add(dr2);
      const bball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), plastic(0xe07a2a))); bball.position.set(BR.x0 + 3.4, 0.5, BR.z0 + 2.2); room.add(bball);
      for (const [x, z, ry, col] of [[BR.x0 + 2.2, 7.6, 0.4, 0xd23a3a], [BR.x0 + 3.0, 8.4, -0.3, 0xe8c840]]) { const s = rbox(1.2, 0.18, 0.9, plastic(col, { roughness: 0.85 }), 0.08); s.position.set(x, 0.1, z); s.rotation.y = ry; room.add(s); }
    } });
  apt.add(brodyRoom);
  const d3 = apt.children.find((o) => o.isGroup && near(o, DB.group.x, 0, DB.group.z));
  if (d3) d3.name = 'BEDROOM_DOOR_BRODY';
  const brody = d3 ? hingeLeaf(d3) : null;
  let brodyPh = null;
  if (brody) { brodyPh = makeDoorPeephole(); brodyPh.position.set(0, PEEPHOLE_Y, 0.16); brodyPh.rotation.y = Math.PI / 2; brody.leaf.add(brodyPh); }
  // ---- the window: the old half blind's slats go; Part 3's full blind; the pane
  for (const o of apt.children) if (isBox(o, 0.05, 0.12, 4) && Math.abs(o.position.x - (L.room.x0 + 0.12)) < 0.02) o.visible = false;
  const blind = makeBlindP3(); apt.add(blind);
  const pane = ud.window || apt.children.find((o) => o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.x - (L.room.x0 + 0.02)) < 0.02 && Math.abs(o.position.z - 6.4) < 0.02);
  if (pane) { pane.material = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x0d1118, emissiveIntensity: 0.0, roughness: 0.2 }); pane.name = 'WINDOW_PANE'; }
  // ---- the dead switch, the kitchen chair, the coffee-table props, the flashlight
  const sw = switchP3(); apt.add(sw.group);
  const chair = makeChair(); apt.add(chair);
  const props = {};
  const T = COFFEE_TABLE.top;
  props.phones = [deadPhone(), deadPhone()];
  // REVIEW: the two dead phones moved to the table's +x end (by the strip), where S14's lens holds them above the caption band
  props.phones[0].position.set(T.x + 0.95, T.y + 0.04, T.z + 0.35); props.phones[0].rotation.set(-Math.PI / 2, 0, 0.25);
  props.phones[1].position.set(T.x + 1.6, T.y + 0.04, T.z + 0.45); props.phones[1].rotation.set(-Math.PI / 2, 0, -0.35);
  const stripPos = V(3.3, 0.06, -1.25);
  const strip = rbox(1.1, 0.12, 0.34, plastic(0xf2f2ee, { roughness: 0.5 }), 0.04); strip.position.copy(stripPos); strip.rotation.y = 0.3; props.strip = strip;
  props.cables = new THREE.Group(); props.cables.name = 'CABLES';
  props.cables.add(cable([V(T.x + 0.95, T.y + 0.04, T.z + 0.78), V(T.x + 1.35, T.y + 0.02, T.z + 0.88), V(T.x + 1.9, T.y - 0.1, T.z + 0.75), V(T.x + 2.15, 0.6, T.z + 0.2), V(3.0, 0.03, -1.0), V(3.0, 0.06, -1.2)]));
  props.cables.add(cable([V(T.x + 1.63, T.y + 0.04, T.z + 0.88), V(T.x + 1.85, T.y - 0.05, T.z + 0.85), V(T.x + 2.0, T.y - 0.4, T.z + 0.5), V(3.2, 0.03, -0.8), V(3.3, 0.06, -1.15)]));
  props.cables.add(cable([V(3.85, 0.06, -1.1), V(4.6, 0.03, -0.2), V(5.2, 0.03, 1.2), V(6.9, 0.4, 1.6), V(6.98, 1.0, 1.6)], 0x2a2a2a));
  const outlet = rbox(0.05, 0.5, 0.32, plastic(0xf2efe7, { roughness: 0.4 }), 0.015); outlet.position.set(6.975, 1.0, 1.6); props.outlet = outlet;
  props.remote = makeRemoteP3(); props.remote.position.set(T.x + 1.05, T.y, T.z - 0.35); props.remote.rotation.y = -0.45;
  props.batteries = [makeBattery(), makeBattery()];
  props.flashlight = makeFlashlightP3();
  for (const o of [...props.phones, strip, props.cables, outlet, props.remote, ...props.batteries, props.flashlight]) apt.add(o);
  // ---- obstacles for doorwayCheck (world AABBs)
  apt.updateMatrixWorld(true);
  const box3 = (x0, x1, y0, y1, z0, z1) => new THREE.Box3(V(x0, y0, z0), V(x1, y1, z1));
  const obstacles = {
    fridge: box3(-11, -8.2, 0, 8, -3.7, -0.7), couch: box3(-3.55, 4.55, 0, 3.9, 1.6, 4.95), coffeeTable: box3(-1.3, 2.3, 0, 1.5, -1.3, 0.5),
    tvStand: box3(5.35, 6.95, 0, 4.4, -3.3, 0.9), sideTable: box3(4.7, 6.1, 0, 1.9, 2.5, 3.9), kitchen: box3(-12, -9.3, 0, 3.45, -0.45, 5.4),
    upperCabinets: box3(-12, -10.6, 6.1, 8.5, -0.45, 5.4), fillCabinet: box3(-12, -11, 0, 8, -3.7, -0.7), plantR: box3(6.3, 7, 0, 3.2, 8.3, 9.6), plantL: box3(PLANT_L_P3.x - 0.6, PLANT_L_P3.x + 0.6, 0, 2.6, PLANT_L_P3.z - 0.6, PLANT_L_P3.z + 0.6),
    floorLamp: box3(-10, -8.8, 0, 7.5, 8.2, 9.4),
  };
  // ---- the dynamic fields
  function apply(stateOrBeat, t = 0) {
    const s = typeof stateOrBeat === 'string' ? p3State(stateOrBeat, t) : stateOrBeat;
    milo.hinge.rotation.y = s.miloDoorOpen ?? MILO_OPEN;
    if (brody) brody.hinge.rotation.y = s.brodyDoorOpen ?? BRODY_OPEN;
    if (miloPh) miloPh.visible = s.miloPeephole !== false;
    if (brodyPh) brodyPh.visible = !!s.brodyPeephole;
    blind.userData.setState(s.blind || 'shut', s.ripK ?? 0);
    sw.set(!!s.switchUp);
    // chair
    chair.visible = true;
    if (s.chair === 'doorway') { const p = s.chairPos || V(-6.0, 0, -0.6); chair.position.copy(p); chair.rotation.set(0, s.chairRotY ?? Math.PI, 0); }
    else if (s.chair === 'tipped') { const p = (s.chairPos || V(-6.0, 0, -0.6)).clone().add(V(1.0, 0, 2.5)); chair.position.set(p.x, 0.07, p.z); chair.rotation.set(0, 0.5, Math.PI / 2); chair.position.y = 0.74; }
    else { chair.position.copy(CHAIR.home.pos); chair.rotation.set(0, CHAIR.home.rotY, 0); }
    // phones: in Part 2's places until B14 (Milo's on the sneaker in the hall is makeApartmentV2's own prop), then the table
    const onTable = s.phones === 'table';
    for (const o of [...props.phones, props.cables, strip]) o.visible = onTable;
    if (ud.sneaker && ud.propPose) { /* the hall phone stays as Part 2 left it */ }
    // remote + batteries
    props.remote.userData.setOpen(s.remote === 'open' ? 1 : 0);
    const [b0, b1] = props.batteries;
    if (s.batteries === 'out') {
      b0.visible = s.slot !== 'loaded'; b0.position.set(T.x + 1.55, T.y + 0.075, T.z - 0.05); b0.rotation.set(0, 0.2, Math.PI / 2);
      const k = s.rollK ?? 1; b1.visible = true; b1.position.set(lerp(T.x + 1.45, 1.6, k), lerp(T.y + 0.075, 0.075, Math.min(1, k * 2.5)), lerp(T.z - 0.2, 2.15, k)); b1.rotation.set(0, 0.3 + 6 * k, Math.PI / 2);
    } else { b0.visible = b1.visible = false; }
    // flashlight
    const fl = props.flashlight;
    fl.userData.setOn(s.flashlightOn ? 1 : 0); fl.userData.setBatteryDoor(s.batteryDoor === 'open'); fl.userData.setSlot(s.slot === 'loaded');
    if (s.flashlight === 'counter') { fl.visible = true; fl.position.copy(FLASHLIGHT_HOME.pos); fl.rotation.set(0, FLASHLIGHT_HOME.rotY, 0); }
    else fl.visible = !!s.flashlightVisible; // in Milo's hand: the shot places its own copy (makeFlashlightP3) in the hand
    // window pane: per window state (the light state sets its emissive; this is the fallback)
    paneLook(pane, s.window, s.timelapseK ?? 0);
    ud.state = s;
    apt.updateMatrixWorld(true);
    return s;
  }
  Object.assign(ud, { doors: { milo: { group: d1, ...milo, peephole: miloPh }, brody: brody ? { group: d3, ...brody, peephole: brodyPh } : null },
    rooms: { milo: miloRoom, brody: brodyRoom }, blind, pane, switchP3: sw, chair, props, obstacles, apply });
  apply(st);
  return apt;
}
const PANE = { dark: [0x000000, 0], night: [0x0a0e16, 0.05], dawn: [0xd9c49c, 1.3], day: [0xf2efe6, 1.9], sunset: [0xff8a3c, 1.4] };
function paneLook(pane, win = 'dark', k = 0) {
  if (!pane) return;
  let col, I;
  if (win === 'timelapse') { const c = timelapseColor(k); col = c.pane; I = c.paneI; }
  else [col, I] = PANE[win] || PANE.dark;
  pane.material.emissive = new THREE.Color(col); pane.material.emissiveIntensity = I;
}

// ============================================================================================ light states
let _dayEnv = null;
function dayEnvTexture(renderer) {
  if (_dayEnv) return _dayEnv;
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x2a2724, side: THREE.BackSide })));
  const win = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2dc).multiplyScalar(1.4), side: THREE.DoubleSide }));
  win.position.set(-18, 6, 6); win.lookAt(0, 3, 0); env.add(win);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x3a2e24, side: THREE.DoubleSide })); fl.rotation.x = -Math.PI / 2; fl.position.y = -12; env.add(fl);
  _dayEnv = new THREE.PMREMGenerator(renderer).fromScene(env, 0.04).texture;
  return _dayEnv;
}
// the window sun across the day (k 0 = 6:02 AM .. 1 = 5:57 PM): key colour / intensity, the pane, the sky fill
export function timelapseColor(k) {
  const stops = [[0, 0xe9cf9e, 210, 0xd9c49c, 1.3], [0.35, 0xfff3e2, 260, 0xf2efe6, 1.9], [0.7, 0xffe7c4, 240, 0xf5e2c0, 1.7], [1, 0xff7a2e, 230, 0xff8a3c, 1.4]];
  let i = 0; while (i < stops.length - 2 && k > stops[i + 1][0]) i++;
  const [k0, c0, I0, p0, q0] = stops[i], [k1, c1, I1, p1, q1] = stops[i + 1];
  const e = clamp01((k - k0) / (k1 - k0));
  return { key: new THREE.Color(c0).lerp(new THREE.Color(c1), e), I: lerp(I0, I1, e), pane: new THREE.Color(p0).lerp(new THREE.Color(p1), e), paneI: lerp(q0, q1, e) };
}
function stripTexture(w = 1, slide = 0, { soft = 0.12 } = {}) {
  // a vertical slit of light: centre at 0.5 (slide moves it toward u 1, off the target), width w x 0.34 of the cookie
  return canvasTexture(256, 256, (c, W, H) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const half = 0.17 * clamp(w, 0, 1) * W, cx = (0.5 + 0.55 * slide) * W, s = soft * W;
    const g = c.createLinearGradient(cx - half - s, 0, cx + half + s, 0);
    const a = s / (2 * half + 2 * s);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(a, 'rgba(255,255,255,1)'); g.addColorStop(1 - a, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(cx - half - s, 0, 2 * half + 2 * s, H);
    const v = c.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.5); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  });
}
// REVIEW (B15 light continuity): the dusk ladder, one level per frame in story order (S14-end ends B14 at 1.0); the
// sunset-strip ambient and each B15 scene's soft bounces scale with it, so the light only ever leaves.
// REVIEW (B15): the strip's source for every B15 lens: high in the back corner on the window side (the window itself is off
// frame in all of them), so the band runs through its frozen fingers and on across the casing and the wall by Milo's door
// and the switch (the cheat noted above: the strip is aimed at its fingers, now so it also lands on the wall behind).
export const STRIP_FROM = V(-8.6, 6.8, 9.9);
export const DUSK_LADDER = { 'S14-end': 1.0, S15: 0.8, 'S15-end': 0.72, S16: 0.65, S17: 0.55, 'S17-end': 0.5, S18: 0.45, 'S18-end': 0.42, 'S16-end': 0.35, 'S05-b15': 0.25 };
// The render exposure per B15 frame, calibrated (scratch renders at 270x480) so each frame's mean luminance is 44 x its
// ladder level: 44.2, 35.2, 31.7, 28.7, 24.1, 21.6, 19.7, 16.4, 15.6, 10.8 in story order, falling at every cut.
export const DUSK_EXPOSURE = { 'S14-end': 1.98, S15: 1.04, 'S15-end': 1.56, S16: 2.19, S17: 0.88, 'S17-end': 0.54, S18: 0.164, 'S18-end': 0.236, 'S16-end': 1.58, 'S05-b15': 0.448 };
function beamCookie() { // the old flashlight's beam: a warm hot spot, a darker ring, a soft outer halo (uneven, old reflector)
  return canvasTexture(256, 256, (c, W, H) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.32, 'rgba(255,250,240,0.95)'); g.addColorStop(0.45, 'rgba(200,190,170,0.62)');
    g.addColorStop(0.52, 'rgba(235,225,205,0.75)'); g.addColorStop(0.8, 'rgba(120,110,95,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  });
}
function keySpot(scene, { color, intensity, from, at, angle = 0.5, penumbra = 0.8, decay = 1.2, map = null, mapSize = 2048, bias = -0.0005, normalBias = 0.02, radius = 4 }) {
  const s = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  s.position.copy(from); s.target.position.copy(at); s.map = map;
  s.castShadow = true; s.shadow.mapSize.set(mapSize, mapSize); s.shadow.bias = bias; s.shadow.normalBias = normalBias; s.shadow.radius = radius;
  s.shadow.camera.near = 0.5; s.shadow.camera.far = 40;
  s.name = 'KEY'; scene.add(s, s.target);
  return s;
}
// One call per scene. Returns { name, key, fill, amb, finish }.
export function lightState(renderer, scene, apt, name = 'dark', o = {}) {
  const ud = apt.userData, pane = ud.pane;
  const at = o.at || V(-6.6, 6, -1.5);
  let key = null, fill = null, amb = null;
  const winFrom = (y = 6.5, z = 6.4) => V(WINDOW.inside.x + 0.25, y, z);
  if (name === 'black') {
    scene.background = new THREE.Color(0x000000); scene.fog = null; scene.environment = null;
    scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
    return { name, key: null, fill: null, amb: null, black: true, finish() {} };
  }
  if (name === 'dark' || name === 'flashlight') {
    amb = darkAmbient(renderer, scene, { camera: o.camera || null, at, fill: o.fill ?? (name === 'dark' ? 0.32 : 0.1), hemi: o.hemi ?? (name === 'dark' ? 0.09 : 0.04),
      env: o.env ?? 0.12, gleam: o.gleam ?? 0.35, fog: o.fog ?? 0.01 });
    fill = amb.fill;
    paneLook(pane, name === 'dark' ? 'dark' : 'night');
    if (name === 'dark') key = fill; // the render fill IS the look: no in-world source at all
    else {
      key = keySpot(scene, { color: o.color ?? 0xffb468, intensity: o.intensity ?? 120, from: o.from || V(-8.35, 6.0, 4.33), at, angle: o.angle ?? 0.3,
        penumbra: o.penumbra ?? 0.5, decay: o.decay ?? 1.5, map: beamCookie(), radius: 2, bias: -0.0004, normalBias: 0.015 });
    }
  } else {
    // day-type ambient: a dim warm bounce (no visible source), a day env for the brass
    scene.background = new THREE.Color(0x1a1714); scene.fog = null;
    const envTex = dayEnvTexture(renderer); scene.environment = envTex; scene.environmentIntensity = o.env ?? 0.28;
    const k = name === 'dawn' ? 0 : name === 'day' ? (o.k ?? 0.3) : name === 'sunset' || name === 'sunset-strip' ? 1 : (o.k ?? 0);
    const tc = timelapseColor(k);
    // REVIEW (B15): 'sunset-strip' gets a dim WARM dusk ambient (0.3 x the B15 ladder level, see DUSK_LADDER) so the
    // blazer reads navy and the head gray outside the strip; it falls a step at every cut, never jumps back up
    const hemiI = o.hemi ?? (name === 'sunset-strip' ? 0.3 * (o.level ?? 1) : name === 'dawn' ? 0.3 : 0.45);
    const hemiSky = name === 'sunset-strip' ? 0xb08068 : 0xbfc7d6;
    amb = { hemi: new THREE.HemisphereLight(hemiSky, 0x3a2c22, hemiI), env: envTex, finish: (root) => metalEnv(root, envTex, 2.5) };
    scene.add(amb.hemi); fill = amb.hemi;
    if (name === 'sunset-strip') {
      paneLook(pane, 'sunset');
      pane.material.emissiveIntensity = 0.6;
      // REVIEW (B15): one sunset key, a hard-edged orange band (a wider cookie, a sharp-edged slit) that crosses the
      // casing and the wall as well as the fingers, at a lower intensity, so the fingers look lit, not emissive
      key = keySpot(scene, { color: o.color ?? 0xff6a22, intensity: o.intensity ?? 200, from: o.from || V(-11.2, 4.6, 6.0), at, angle: o.angle ?? 0.3, penumbra: 0.04, decay: 1.0,
        map: stripTexture(o.w ?? 1, o.slide ?? 0, { soft: 0.025 }), radius: 0.5 });
    } else {
      paneLook(pane, name === 'timelapse' ? 'timelapse' : name === 'dawn' ? 'dawn' : name === 'day' ? 'day' : 'sunset', k);
      const lowSun = name === 'dawn' || name === 'sunset' || (name === 'timelapse' && (k < 0.15 || k > 0.85));
      key = keySpot(scene, { color: o.color ?? tc.key, intensity: o.intensity ?? tc.I * (name === 'dawn' ? 1.1 : 1), from: o.from || winFrom(lowSun ? 6.2 : 6.6, o.fromZ ?? 7.5), at, // z 7.5: past the upper cabinets' end (z 5.4), which shade the window's front half
        angle: o.angle ?? (name === 'dawn' ? 0.5 : 0.7), penumbra: o.penumbra ?? 0.9, decay: 1.15, radius: 6 });
    }
  }
  const finish = () => { if (amb && amb.finish) amb.finish(scene); scene.traverse((p) => { if (p.name === 'PEEPHOLE_DOOR' || p.name === 'PEEPHOLE') peepholeGleam(p, name === 'dark' ? 0.35 : 0.2); });
    headPeepholeLook(scene, name); };
  return { name, key, fill, amb, finish };
}

// Dust in the flashlight's beam: a stack of faint additive slices facing the camera, each lit by the key alone in
// effect (the other lights are too dim to show at this opacity) and each catching every shadow in the beam. Together they
// read as the beam in dusty air, and Brody's shadow as a dark shaft through it, so the edge of his shadow can be SEEN in
// mid-air where it passes its fingers (S19). It adds no light to the scene and casts nothing. along: [near, far] points
// (the stack runs between them, slices perpendicular to the camera's view); size: each slice's side; n: slices;
// opacity: per slice (the total haze in the beam's core is about n * opacity of the lit colour).
export function beamHaze(scene, camera, { along, size = 9, n = 24, opacity = 0.01, color = 0xffe2c0 } = {}) {
  const g = new THREE.Group(); g.name = 'BEAM_HAZE';
  const mat = new THREE.MeshLambertMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(size, size);
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  for (let i = 0; i < n; i++) {
    const p = along[0].clone().lerp(along[1], n === 1 ? 0.5 : i / (n - 1));
    const m = new THREE.Mesh(geo, mat); m.position.copy(p); m.lookAt(p.clone().sub(fwd)); // face the camera
    m.castShadow = false; m.receiveShadow = true; m.renderOrder = 10; g.add(m);
  }
  scene.add(g);
  return g;
}

// ============================================================================================ the monster
export function makeGuestP3(opts = {}) { const g = makeGuestHero({ ...GUEST_P3, ...opts }); g.name = 'GUEST_P3'; restyleHeadPeephole(g.userData.rig.peephole); return g; }
// Review fix (look): the head's peephole read as a cartoon eyeball (a pale fresnel ring on the domed lens, a centred
// pupil, a catchlight). Production look: ONE flat near-black glass disc (no dome, no clearcoat, no lighter inner ring),
// a wider brass flange (a flat brass ring inside the lip, so the dark glass is 43% of the ring's diameter), one small
// catchlight off centre (upper left), and a putty-gray LID that covers the glass for the blink (setOpen(k < 0.5)).
// Light states turn the catchlight off and dull the brass in the dark and at sunset (headPeepholeLook).
export function restyleHeadPeephole(ph) {
  const u = ph.userData; if (!u || u.restyled) return ph;
  const lensMat = u.lens.material;
  const flat = () => { lensMat.color.setHex(0x0b0b0d); lensMat.roughness = 0.1; lensMat.metalness = 0; lensMat.clearcoat = 0; lensMat.specularIntensity = 0.35;
    lensMat.emissive.setHex(0x000000); lensMat.emissiveIntensity = 0; };
  u.lens.geometry.dispose(); u.lens.geometry = new THREE.CircleGeometry(0.092, 40); u.lens.rotation.set(0, 0, 0); u.lens.position.set(0, 0, 0.012);
  flat();
  if (u.well) u.well.visible = false;
  const ring = shadowed(new THREE.Mesh(new THREE.RingGeometry(0.086, 0.12, 56), u.flange.material)); ring.position.z = 0.03; ring.name = 'PEEPHOLE_RING'; ph.add(ring);
  u.catchlight.position.set(-0.04, 0.042, 0.016); u.catchlight.scale.setScalar(0.85);
  const lid = new THREE.Mesh(new THREE.CircleGeometry(0.094, 40), matte(0x77746f, 0.9)); lid.position.z = 0.02; lid.visible = false; lid.name = 'PEEPHOLE_LID'; ph.add(lid);
  const raw = u.setOpen;
  u.catchOn = true;
  u.setOpen = (k) => { raw(k); flat(); lid.visible = k < 0.5; u.catchlight.visible = k >= 0.5 && u.catchOn; };
  Object.assign(u, { ring, lid, restyled: true });
  return ph;
}
// Per light state: in the dark, at sunset and in the black the brass is dulled to the head's brightness (no env boost,
// no catchlight, no bloom); in daylight, at dawn and in the beam it keeps a soft brass and the one small catchlight.
export function headPeepholeLook(root, lightName) {
  const dim = lightName === 'dark' || lightName === 'sunset-strip' || lightName === 'black';
  root.traverse((o) => {
    if (o.name !== 'PEEPHOLE_HEAD' || !o.userData.restyled) return;
    const u = o.userData, m = u.flange.material;
    if (!u.brassBase) u.brassBase = { color: m.color.clone(), rough: m.roughness };
    m.color.copy(u.brassBase.color).multiplyScalar(dim ? 0.55 : 1); m.roughness = dim ? 0.5 : u.brassBase.rough;
    m.envMapIntensity = dim ? 0.5 : Math.min(m.envMapIntensity || 1, 1.6); m.clearcoat = dim ? 0 : 0.3; m.needsUpdate = true;
    u.catchOn = !dim; u.catchlight.visible = !dim && !u.lid.visible;
  });
}

export function guestPointsP3(guest) {
  const r = guest.userData.rig; guest.updateMatrixWorld(true);
  const w = (o, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(o.matrixWorld);
  const HD = GUEST_HERO.head;
  const peep = r.peephole.getWorldPosition(V(0, 0, 0));
  return {
    head: w(r.head, 0, HD.h / 2, 0), top: w(r.head, 0, HD.h, 0), peephole: peep, lensDir: w(r.peephole, 0, 0, 1).sub(peep).normalize(),
    shoulderR: r.armR.getWorldPosition(V(0, 0, 0)), shoulderL: r.armL.getWorldPosition(V(0, 0, 0)), hips: r.body.getWorldPosition(V(0, 0, 0)),
    neck: r.neck.getWorldPosition(V(0, 0, 0)), tipR: guestFingertip(guest, 'R', 1), tipL: guestFingertip(guest, 'L', 1),
  };
}

// Feet on the threshold, knees bent, the torso bent through the opening (see the header). hips: the body's pitch (rad);
// knees: the knee bend (rad; the hips drop 4(1 - cos)); head: the head's WORLD pitch (0 level, + chin down); yaw: turn
// off the door's normal; u: slide along the wall (+ toward the latch); slide: along n (+ into the room: keep <= 0.05).
export function doorwayPose(guest, D = DOORS.milo, { hips = 0.95, knees = 0.3, head = 0.3, headYaw = 0, yaw = 0, u = 0, slide = 0, splay = 0.03,
  arms = 'hang', armFwd = 0.1, armIn = 0.08 } = {}) {
  const r = guest.userData.rig, G = GUEST_HERO;
  const drop = G.hipY * (1 - Math.cos(knees));
  const base = doorPt(D, u, 0, -D.depth / 2 + slide);
  guest.position.set(base.x, -drop, base.z);
  guest.rotation.set(0, Math.atan2(D.n.x, D.n.z) + yaw, 0);
  for (const [leg, s] of [[r.legR, -1], [r.legL, 1]]) {
    leg.rotation.set(-knees, 0, s * splay);
    if (leg.userData.knee) leg.userData.knee.rotation.set(2 * knees, 0, 0);
  }
  r.body.rotation.set(hips, 0, 0);
  r.head.rotation.set(head - hips, headYaw, 0);
  if (arms === 'hang') {
    r.armR.rotation.set(-hips - armFwd, -Math.PI / 2, 0.05 + armIn); r.armL.rotation.set(-hips - armFwd, Math.PI / 2, -0.05 - armIn);
    for (const a of [r.armR, r.armL]) if (a.userData.elbow) a.userData.elbow.rotation.set(0, 0, 0);
  }
  guest.updateMatrixWorld(true);
  return guestPointsP3(guest);
}
// Turn the head (yaw, then pitch, in the body frame) so the peephole faces p.
export function guestLookAt(guest, p, { maxYaw = 0.7, minPitch = -0.6, maxPitch = 0.9, roll = 0 } = {}) {
  const r = guest.userData.rig;
  guest.updateMatrixWorld(true);
  const hp = r.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0, 0));
  const c = V(0, GUEST_HERO.head.h / 2, 0).applyMatrix4(r.head.matrixWorld);
  const loc = r.neck.worldToLocal(p.clone()).sub(r.neck.worldToLocal(c.clone()));
  const yaw = clamp(Math.atan2(loc.x, loc.z), -maxYaw, maxYaw);
  const pitch = clamp(-Math.atan2(loc.y, Math.hypot(loc.x, loc.z)), minPitch, maxPitch);
  r.head.rotation.set(pitch, yaw, roll, 'YXZ');
  guest.updateMatrixWorld(true);
  return { yaw, pitch, hp };
}

// ---- collision samples: a 3x3x3 grid over each visible mesh's own bounding box, in world space
function meshSamples(root, { n = 3, skip = () => false } = {}) {
  root.updateMatrixWorld(true);
  const out = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || skip(o)) return;
    let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) { vis = false; break; }
    if (!vis) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      const p = V(lerp(b.min.x, b.max.x, (i + 0.5) / n), lerp(b.min.y, b.max.y, (j + 0.5) / n), lerp(b.min.z, b.max.z, (k + 0.5) / n)).applyMatrix4(o.matrixWorld);
      out.push({ p, mesh: o });
    }
  });
  return out;
}
const partOf = (mesh, guest) => { const r = guest.userData.rig; for (let q = mesh; q && q !== guest; q = q.parent) {
  if (q === r.head) return 'head'; if (q === r.armR) return 'armR'; if (q === r.armL) return 'armL'; if (q === r.legR) return 'legR'; if (q === r.legL) return 'legL'; }
  return 'body'; };
export function doorwayCheck(guest, apt, D = DOORS.milo, { margin = 0.02, extraBoxes = {}, ignore = [] } = {}) {
  const hits = {};
  const add = (part, what) => { const k = part + ':' + what; hits[k] = (hits[k] || 0) + 1; };
  const samples = meshSamples(guest);
  const ob = { ...(apt.userData.obstacles || {}), ...extraBoxes };
  const chair = apt.userData.chair; if (chair && chair.visible) ob.chair = new THREE.Box3().setFromObject(chair);
  const leaves = {};
  for (const [k, d] of Object.entries(apt.userData.doors || {})) if (d && d.leaf) leaves[k] = new THREE.Box3().setFromObject(d.leaf).expandByScalar(-0.02);
  let headTop = -1e9, minCeiling = 1e9;
  const others = Object.values(DOORS);
  for (const { p, mesh } of samples) {
    const part = partOf(mesh, guest);
    if (part === 'head') headTop = Math.max(headTop, p.y);
    minCeiling = Math.min(minCeiling, WALL_H - p.y);
    if (p.y > WALL_H - margin) add(part, 'ceiling');
    if (p.y < -margin) add(part, 'floor');
    for (const DD of others) {
      const q = doorLocal(DD, p);
      if (Math.abs(q.u) > 7) continue;
      const inWall = q.w > -DD.depth - margin && q.w < margin;
      const inOpening = Math.abs(q.u) < DD.half - margin && q.v < DD.top - margin;
      if (inWall && !inOpening) add(part, `wall(${DD.name})`);
      const cs = DD.casing;
      if (q.w > -margin && q.w < cs.w1 + margin && Math.abs(q.u) > cs.u0 - margin && Math.abs(q.u) < cs.u1 + margin && q.v < cs.headV[1] + margin) add(part, `casing(${DD.name})`);
      if (q.w > -margin && q.w < cs.w1 + margin && Math.abs(q.u) < cs.u1 + 0.02 && q.v > cs.headV[0] - margin && q.v < cs.headV[1] + margin) add(part, `headTrim(${DD.name})`);
    }
    for (const [k, b] of Object.entries(ob)) if (!ignore.includes(k) && b.containsPoint(p)) add(part, k);
    for (const [k, b] of Object.entries(leaves)) if (b.containsPoint(p)) add(part, `leaf(${k})`);
  }
  const list = Object.entries(hits).map(([k, n]) => { const [part, what] = k.split(':'); return { part, what, n }; });
  return { ok: list.length === 0, hits: list, headTop: +headTop.toFixed(3), minCeiling: +minCeiling.toFixed(3) };
}

// ---- arms
export function captureArmPose(guest, side) {
  const r = guest.userData.rig, arm = side === 'R' ? r.armR : r.armL, wr = side === 'R' ? r.wristR : r.wristL, fs = side === 'R' ? r.fingersR : r.fingersL;
  return { arm: arm.quaternion.clone(), elbow: arm.userData.elbow ? arm.userData.elbow.rotation.x : 0, wrist: wr.quaternion.clone(), fingers: fs.map((js) => js.map((j) => j.rotation.clone())) };
}
export function blendArmPose(guest, side, A, B, k) {
  const r = guest.userData.rig, arm = side === 'R' ? r.armR : r.armL, wr = side === 'R' ? r.wristR : r.wristL, fs = side === 'R' ? r.fingersR : r.fingersL;
  const e = clamp01(k);
  arm.quaternion.slerpQuaternions(A.arm, B.arm, e);
  if (arm.userData.elbow) arm.userData.elbow.rotation.set(lerp(A.elbow, B.elbow, e), 0, 0);
  wr.quaternion.slerpQuaternions(A.wrist, B.wrist, e);
  fs.forEach((js, f) => js.forEach((j, i) => { const a = A.fingers[f][i], b = B.fingers[f][i]; j.rotation.set(lerp(a.x, b.x, e), lerp(a.y, b.y, e), lerp(a.z, b.z, e)); }));
  guest.updateMatrixWorld(true);
}
// Aim an arm so the middle fingertip lands on target. elbow 'auto': the straight arm unless the target is nearer, then
// the cuff elbow bends just enough (bisection), up to maxElbow. Returns { tip, elbow, err, reach, want }.
// The arm is turned as a rigid chain (exact, no iteration): the shoulder->fingertip vector of the posed arm (elbow, wrist,
// curl) is rotated onto shoulder->target, then rolled about that line. The roll is chosen to point the elbow toward
// `pole` (a world direction; default up: the long arm arches over and the hand drops onto its target) and the palm
// (wrist -z) toward `palm` (a world direction; default down), weighted by poleW / palmW; `roll` adds a fixed spin.
export function reachArm(guest, side, target, { elbow = 'auto', maxElbow = 1.6, wrist = null, curl = null, spread = 0.08, pole = V(0, 1, 0), palm = V(0, -1, 0),
  poleW = 1, palmW = 0.6, roll = 0, twist = null } = {}) {
  const r = guest.userData.rig, arm = side === 'R' ? r.armR : r.armL, wr = side === 'R' ? r.wristR : r.wristL, el = arm.userData.elbow;
  if (curl !== null) curlGuestFingers(guest, side, curl, { spread });
  if (wrist) wr.rotation.set(...wrist);
  guest.updateMatrixWorld(true);
  const S = arm.getWorldPosition(V(0, 0, 0)), want = S.distanceTo(target);
  arm.quaternion.identity(); arm.updateMatrixWorld(true);
  const tipLocal = () => arm.worldToLocal(guestFingertip(guest, side, 1));
  const tipLen = (e) => { if (el) el.rotation.set(e, 0, 0); arm.updateMatrixWorld(true); return tipLocal().length(); };
  let e = 0;
  if (el) {
    if (elbow === 'auto') {
      if (tipLen(0) > want) { let lo = 0, hi = maxElbow; for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (tipLen(m) > want) lo = m; else hi = m; } e = (lo + hi) / 2; }
    } else e = elbow;
    el.rotation.set(e, 0, 0);
  }
  arm.updateMatrixWorld(true);
  const reach = tipLen(e);
  const tl = tipLocal().normalize();
  // the target direction in the arm's parent frame
  const pInv = new THREE.Matrix4().copy(arm.parent.matrixWorld).invert();
  const tP = target.clone().applyMatrix4(pInv).sub(arm.position).normalize();
  const qA = new THREE.Quaternion().setFromUnitVectors(tl, tP);
  const pq = new THREE.Quaternion(); arm.parent.getWorldQuaternion(pq);
  let best = null;
  const elbowLocal = V(0, el ? -arm.userData.upper : -2.6, 0);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2 + roll;
    const q = new THREE.Quaternion().setFromAxisAngle(tP, a).multiply(qA);
    arm.quaternion.copy(q); arm.updateMatrixWorld(true);
    const ew = elbowLocal.clone().applyMatrix4(arm.matrixWorld).sub(S).normalize();
    const pw = V(0, 0, -1).transformDirection(wr.matrixWorld);
    const score = poleW * ew.dot(pole) + palmW * pw.dot(palm);
    if (!best || score > best.score) best = { q: q.clone(), score, a };
    if (twist !== null) { best = { q: new THREE.Quaternion().setFromAxisAngle(tP, twist + roll).multiply(qA) }; break; }
  }
  arm.quaternion.copy(best.q); guest.updateMatrixWorld(true);
  const tip = guestFingertip(guest, side, 1);
  return { tip, elbow: e, err: tip.distanceTo(target), reach, want, roll: best.a };
}

// The hand laid on the door's latch-side casing (u 1.5..1.78, face at w 0.29): the palm toward the wall, the fingers
// across the casing toward its outer edge; k (0..1) curls them round the edge, knuckle first, one finger after another
// (guestCurlSeq), each segment kept a half-thickness off the wood and the wall (solved in the door's (u, w) plane).
// v: the knuckles' height; edge: how far the knuckles sit inside the casing's inner edge (u = 1.5 - edge).
export function gripFrame(guest, side, D = DOORS.milo, { v = 5.3, k = 1, edge = 0.18, palmGap = 0.03, elbow = 'auto', from = [0.02, 0.04, 0.04, 0.04], spread = 0.0, to = null } = {}) {
  const r = guest.userData.rig, G = GUEST_HERO, H = G.hand;
  const wr = side === 'R' ? r.wristR : r.wristL, arm = side === 'R' ? r.armR : r.armL;
  const cs = D.casing, half = 0.08;
  // the wrapped curl: solve per joint in 2D (s along t from the knuckles, w out from the wall)
  const u0 = cs.u0 - edge, w0 = cs.w1 + palmGap + H.d / 2; // the finger root's centreline (the hand's mid-plane)
  const U1 = cs.u1 + half, W1 = cs.w1 + half, W0 = half; // the offset contour: over the casing, down its side, along the wall
  const free = (u, w) => (u <= U1 ? w >= W1 - 1e-6 : w >= W0 - 1e-6);
  const contour = (u, w) => { // distance to the offset contour and the arc-length position along it
    const segs = [[u0 - 1, W1, U1, W1], [U1, W1, U1, W0], [U1, W0, U1 + 4, W0]]; let best = { d: 1e9, s: 0 }, acc = 0;
    for (const [a0, b0, a1, b1] of segs) {
      const du = a1 - a0, dw = b1 - b0, l2 = du * du + dw * dw, l = Math.sqrt(l2);
      const tt = clamp(((u - a0) * du + (w - b0) * dw) / l2, 0, 1), d = Math.hypot(u - (a0 + du * tt), w - (b0 + dw * tt));
      if (d < best.d) best = { d, s: acc + tt * l }; acc += l;
    }
    return best;
  };
  const solveCurl = () => { // per segment: the curl (a back-bend allowed past J0) that stays free and hugs the contour
    const out = []; let u = u0, w = w0, ang = 0; // ang: the segment's rotation toward the wall (- w)
    G.fingerSegs.forEach((len, i) => {
      let best = null;
      for (let c = (i >= 1 ? -0.9 : 0); c <= 1.6; c += 0.02) { // past the first joint a back-bend is allowed (flat on the wall)
        const a = ang + c;
        if (![0.2, 0.4, 0.6, 0.8, 1].every((f) => free(u + Math.cos(a) * len * f, w - Math.sin(a) * len * f))) continue;
        const e = contour(u + Math.cos(a) * len, w - Math.sin(a) * len), cost = e.d - 0.3 * e.s + 0.05 * Math.abs(c);
        if (!best || cost < best.cost) best = { c, cost };
      }
      const c = best ? best.c : 0;
      ang += c; out.push(+c.toFixed(3)); u += Math.cos(ang) * len; w -= Math.sin(ang) * len;
    });
    return out;
  };
  const wrap = to || solveCurl();   // to: a given per-joint wrap (S02/S05 review: 0.35, 0.5, 0.6, 0.6) instead of the solved one
  const per = guestCurlSeq(k, { from, to: wrap });   // from: the uncurled start (S02: lifted off the casing, splayed)
  curlGuestFingers(guest, side, per, { spread });
  // the wrist's world orientation: fingers (wrist -y) along +t, palm (wrist -z) toward the wall (-n)
  const yW = D.t.clone().negate(), zW = D.n.clone(), xW = V(0, 0, 0).crossVectors(yW, zW);
  const qWorld = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xW, yW, zW));
  // the knuckle row's centre: u0, v, w0 -> the wrist sits H.h back along -t from it
  const knuckle = doorPt(D, u0, v, w0), W = knuckle.clone().addScaledVector(D.t, -(H.h - 0.01));
  // turn the arm (a rigid chain, exactly) so the wrist lands on W; of the rolls about shoulder->W, take the one that
  // leaves the wrist least bent (the forearm runs into the hand), with the elbow (if bent) arched up
  const setWrist = () => { const pq = new THREE.Quaternion(); wr.parent.getWorldQuaternion(pq); wr.quaternion.copy(pq.invert().multiply(qWorld)); wr.updateMatrixWorld(true); };
  guest.updateMatrixWorld(true);
  const S = arm.getWorldPosition(V(0, 0, 0));
  const el = arm.userData.elbow;
  arm.quaternion.identity(); wr.quaternion.identity(); arm.updateMatrixWorld(true);
  const wristLocal = () => arm.worldToLocal(wr.getWorldPosition(V(0, 0, 0)));
  const wristLen = (e) => { if (el) el.rotation.set(e, 0, 0); arm.updateMatrixWorld(true); return wristLocal().length(); };
  let e = 0;
  const want = S.distanceTo(W);
  if (el && elbow === 'auto') { if (wristLen(0) > want) { let lo = 0, hi = 1.6; for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (wristLen(m) > want) lo = m; else hi = m; } e = (lo + hi) / 2; } }
  else if (el && typeof elbow === 'number') e = elbow;
  if (el) el.rotation.set(e, 0, 0);
  arm.updateMatrixWorld(true);
  const wl = wristLocal().normalize();
  const pInv = new THREE.Matrix4().copy(arm.parent.matrixWorld).invert();
  const tP = W.clone().applyMatrix4(pInv).sub(arm.position).normalize();
  const qA = new THREE.Quaternion().setFromUnitVectors(wl, tP);
  let best = null;
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2;
    arm.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(tP, a).multiply(qA)); arm.updateMatrixWorld(true);
    setWrist();
    const ang = 2 * Math.acos(Math.min(1, Math.abs(wr.quaternion.w)));
    const eUp = el ? V(0, -arm.userData.upper, 0).applyMatrix4(arm.matrixWorld).sub(S).normalize().y : 0;
    const score = ang - 0.3 * eUp;
    if (!best || score < best.score) best = { q: arm.quaternion.clone(), score, ang, a };
  }
  arm.quaternion.copy(best.q); guest.updateMatrixWorld(true); setWrist(); guest.updateMatrixWorld(true);
  best.tw = best.a;
  return { wrist: W, knuckle, wrap, curl: per, elbow: e, twist: best.tw, wristBend: +best.ang.toFixed(3), err: wr.getWorldPosition(V(0, 0, 0)).distanceTo(W) };
}

// ---- clearance / air gap / shadow
const _hc = new THREE.Vector3();
// Brody's head (+ beanie) as a capped cylinder in the head's local frame: r 0.70, y -0.575..0.955 (FACES' figure units)
function headLocalDist(brody, p) {
  const r = brody.userData.rig; const l = r.head.worldToLocal(_hc.copy(p));
  const rad = Math.hypot(l.x, l.z) - 0.7, dy = l.y > 0.955 ? l.y - 0.955 : l.y < -0.575 ? -0.575 - l.y : 0;
  const d = rad > 0 ? Math.hypot(rad, dy) : (dy > 0 ? dy : Math.max(rad, -Math.min(0.955 - l.y, l.y + 0.575)));
  return d * 1.1; // the figure's scale (1.1 / 1.08 / 1.1)
}
function boxDistLocal(b, l) { const dx = Math.max(b.min.x - l.x, 0, l.x - b.max.x), dy = Math.max(b.min.y - l.y, 0, l.y - b.max.y), dz = Math.max(b.min.z - l.z, 0, l.z - b.max.z); return Math.hypot(dx, dy, dz); }
function brodyBodyMeshes(brody) {
  const r = brody.userData.rig, out = [];
  brody.traverse((o) => { if (!o.isMesh || !o.visible) return; for (let q = o; q && q !== brody; q = q.parent) if (q === r.head) return; out.push(o); });
  return out;
}
export function clearance3D(guest, side, brody, { pts = null } = {}) {
  brody.updateMatrixWorld(true);
  const P = pts || guestHandPoints(guest, side, { n: 5 });
  const meshes = brodyBodyMeshes(brody);
  let min = 1e9, where = null;
  for (const { p, r } of P) {
    let d = headLocalDist(brody, p) - r;
    if (d < min) { min = d; where = 'head'; }
    for (const m of meshes) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const l = m.worldToLocal(p.clone()); const s = m.getWorldScale(V(0, 0, 0)); const dd = boxDistLocal(m.geometry.boundingBox, l) * (s.x + s.y + s.z) / 3 - r;
      if (dd < min) { min = dd; where = m.name || 'body'; }
    }
  }
  return { min, where };
}
function brodySilhouette(brody) {
  brody.updateMatrixWorld(true);
  const r = brody.userData.rig, out = [];
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; for (let j = 0; j <= 12; j++) out.push(V(Math.sin(a) * 0.7, lerp(-0.575, 0.955 - 0.2 * Math.max(0, (j - 9) / 3), j / 12), Math.cos(a) * 0.7).applyMatrix4(r.head.matrixWorld)); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; for (const rr of [0.25, 0.5]) out.push(V(Math.sin(a) * rr, 0.955, Math.cos(a) * rr).applyMatrix4(r.head.matrixWorld)); }
  for (const m of brodyBodyMeshes(brody)) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox, n = 5;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (const [a, bb] of [[0, 'x'], [1, 'y'], [2, 'z']]) for (const side2 of [0, 1]) {
      const f = [i / n, j / n]; const c = [0, 0, 0]; c[a] = side2; let q = 0; for (let ax = 0; ax < 3; ax++) if (ax !== a) c[ax] = f[q++];
      out.push(V(lerp(b.min.x, b.max.x, c[0]), lerp(b.min.y, b.max.y, c[1]), lerp(b.min.z, b.max.z, c[2])).applyMatrix4(m.matrixWorld));
    }
  }
  return out;
}
// The smallest on-screen distance (px, scaled to a 1080-wide frame) between the hand's silhouette and Brody's.
export function screenGapPx(camera, W, H, guest, side, brody, { sil = null } = {}) {
  camera.updateMatrixWorld(true);
  const S = (sil || brodySilhouette(brody)).map((p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; });
  const fy = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  let min = 1e9;
  for (const { p, r } of guestHandPoints(guest, side, { n: 6 })) {
    const q = p.clone().project(camera); const x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * H;
    const depth = -p.clone().applyMatrix4(camera.matrixWorldInverse).z; const rp = r * fy / Math.max(0.1, depth);
    for (const [sx, sy] of S) { const d = Math.hypot(sx - x, sy - y) - rp; if (d < min) min = d; }
  }
  return min * 1080 / W;
}
// Reach toward Brody (the head centre + dir), pulled back along dir until the hand clears him by min3D in 3D and minPx on
// screen. dir: unit vector from his head centre toward where the fingertips go (default: toward the monster's shoulder).
export function reachWithGap(guest, side, brody, { camera, W, H, dir = null, lift = 0, minPx = 55, min3D = 0.1, maxDelta = 2.5, reach = {} } = {}) {
  brody.updateMatrixWorld(true);
  const r = guest.userData.rig, arm = side === 'R' ? r.armR : r.armL;
  const hc = brody.userData.rig.head.getWorldPosition(V(0, 0, 0)).add(V(0, lift, 0));
  const d = (dir ? dir.clone() : arm.getWorldPosition(V(0, 0, 0)).sub(hc)).normalize();
  const sil = camera ? brodySilhouette(brody) : null;
  const evalAt = (delta) => {
    const target = hc.clone().addScaledVector(d, 0.78 + delta);
    const res = reachArm(guest, side, target, reach);
    const c3 = clearance3D(guest, side, brody).min;
    const px = camera ? screenGapPx(camera, W, H, guest, side, brody, { sil }) : 1e9;
    return { target, tip: res.tip, gap3D: c3, gapPx: px, delta, err: res.err, elbow: res.elbow, reach: res.reach, want: res.want, outOfReach: res.err > 0.05, ok: c3 >= min3D && px >= minPx && res.err <= 0.05 };
  };
  let lo = 0, hi = null, last = null;
  for (let delta = 0; delta <= maxDelta + 1e-6; delta += 0.1) { last = evalAt(delta); if (last.ok) { hi = delta; break; } lo = delta; }
  if (hi === null) return { ...last, ok: false };
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; const e = evalAt(m); if (e.ok) hi = m; else lo = m; }
  return evalAt(hi);
}
// Is p in Brody's shadow from a point light at L? (ray p -> L hits him)
const _ray = new THREE.Raycaster();
function shadowed2(p, Lp, brody) {
  const dir = Lp.clone().sub(p); const dist = dir.length(); dir.normalize();
  _ray.set(p, dir); _ray.near = 1e-3; _ray.far = dist - 1e-3;
  return _ray.intersectObject(brody, true).some((h) => h.object.isMesh && h.object.visible && !(h.object.material && h.object.material.transparent && h.object.name === 'FACE'));
}
export function shadowGap(Lp, brody, guest, { side = 'R', handN = 3, dirs = 16, maxD = 0.8 } = {}) {
  brody.updateMatrixWorld(true); guest.updateMatrixWorld(true);
  const hand = guestHandPoints(guest, side, { n: handN });
  let handShadowed = 0, handGap = 1e9, closest = null;
  // coarse: the hand points nearest his shadow first (by the angle to his head centre as seen from the light)
  const hc = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const scored = hand.map(({ p, r }) => ({ p, r, a: p.clone().sub(Lp).normalize().angleTo(hc.clone().sub(Lp).normalize()) })).sort((x, y) => x.a - y.a);
  for (const { p, r } of scored.slice(0, 14)) {
    if (shadowed2(p, Lp, brody)) { handShadowed++; handGap = Math.min(handGap, -r); continue; }
    const ax = p.clone().sub(Lp).normalize(); const u0 = V(0, 1, 0).cross(ax).normalize(); const v0 = ax.clone().cross(u0).normalize();
    let best = maxD;
    for (let i = 0; i < dirs; i++) {
      const a = i / dirs * Math.PI * 2, u = u0.clone().multiplyScalar(Math.cos(a)).addScaledVector(v0, Math.sin(a));
      if (!shadowed2(p.clone().addScaledVector(u, best), Lp, brody)) continue;
      let lo = 0, hi = best; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (shadowed2(p.clone().addScaledVector(u, m), Lp, brody)) hi = m; else lo = m; }
      best = hi;
    }
    if (best - r < handGap) { handGap = best - r; closest = p.clone(); }
  }
  // the rest of it: any sample of its body (not the hand) in his shadow?
  const body = meshSamples(guest, { n: 2 });
  let bodyShadowed = 0; const bodyPts = [];
  for (const { p } of body) if (shadowed2(p, Lp, brody)) { bodyShadowed++; if (bodyPts.length < 8) bodyPts.push(p.clone()); }
  return { handGap, handShadowed, closest, bodyShadowed, bodyPoints: bodyPts, samples: body.length };
}
// What the viewer sees (S19's 'visibly not on them'): the gap, in pixels at 1080 wide, between the reaching hand and
// the nearest visible surface pixel that lies in Brody's shadow. Marches outward on screen from the hand's points; a ray
// that meets the hand itself or Brody is not his shadow; any other surface (its body, the walls, the door) counts.
// Returns { px (at 1080 wide), at: [x, y] in render pixels, hit (world point) } or px = Infinity if none within maxPx.
const _sray = new THREE.Raycaster();
const visibleDeep = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
// setOnly (review fix): count only shadow that lands on the SET (walls, casing, door leaf, floor); a ray that meets its
// body first is blocked (a shadow on its dark navy blazer can't be seen, so it never counts as the visible edge).
export function screenShadowGap(Lp, brody, guest, apt, camera, W, H, { side = 'R', points = 10, dirs = 24, stepPx = 4, maxPx = 240, setOnly = false } = {}) {
  brody.updateMatrixWorld(true); guest.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const rig = guest.userData.rig, wrist = side === 'R' ? rig.wristR : rig.wristL;
  const isHand = (o) => { for (let q = o; q; q = q.parent) if (q === wrist) return true; return false; };
  const isBrody = (o) => { for (let q = o; q; q = q.parent) if (q === brody) return true; return false; };
  const k = W / 1080, hc = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const pts = guestHandPoints(guest, side, { n: 3 }).map(({ p }) => ({ p, a: p.clone().sub(Lp).normalize().angleTo(hc.clone().sub(Lp).normalize()) }))
    .sort((x, y) => x.a - y.a).slice(0, points);
  const cast = (x, y) => {
    _sray.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1), camera);
    const hit = _sray.intersectObjects([apt, guest, brody], true).find((h) => h.object.isMesh && visibleDeep(h.object) && !(h.object.material && h.object.material.blending === THREE.AdditiveBlending));
    if (!hit) return { kind: 'none' };
    if (isHand(hit.object)) return { kind: 'hand' };
    if (isBrody(hit.object)) return { kind: 'brody' };
    if (setOnly) { let g = false; for (let q = hit.object; q; q = q.parent) if (q === guest) { g = true; break; } if (g) return { kind: 'brody' }; }
    return { kind: shadowed2(hit.point, Lp, brody) ? 'shadow' : 'lit', point: hit.point, object: hit.object };
  };
  let best = { px: Infinity, at: null, hit: null };
  for (const { p } of pts) {
    const s = p.clone().project(camera), sx = (s.x + 1) / 2 * W, sy = (1 - s.y) / 2 * H;
    for (let i = 0; i < dirs; i++) {
      const a = i / dirs * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
      let lastHand = 0;
      for (let r = stepPx * k; r <= Math.min(maxPx * k, best.px * k + lastHand + stepPx * k); r += stepPx * k) {
        const c = cast(sx + cx * r, sy + cy * r);
        if (c.kind === 'hand') { lastHand = r; continue; }
        if (c.kind === 'shadow') { const g = (r - lastHand) / k; if (g < best.px) best = { px: g, at: [sx + cx * r, sy + cy * r], hit: c.point, object: c.object }; break; }
        if (c.kind === 'brody') break; // his own body is in front: no shadow is visible past it on this line
      }
    }
  }
  return best;
}
// Search the flashlight's position on an arc round Brody's head (azimuth from `from` to `to`, rad, about +y; 0 = along
// -x, the S19 camera side) for the one that puts his shadow's edge `want` from its nearest finger, with none of it in his
// shadow. Returns { pos, gap, az, bodyShadowed }.
export function solveBeamForShadowGap(brody, guest, { side = 'R', radius = 6.5, height = 3.9, from = -1.6, to = -0.3, want = 0.06, steps = 14, bodyWeight = 0.5 } = {}) {
  const hc = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const posAt = (az) => V(hc.x - Math.cos(az) * radius, height, hc.z + Math.sin(az) * radius);
  let best = null;
  const tryAz = (az) => {
    const pos = posAt(az), sg = shadowGap(pos, brody, guest, { side });
    const score = (sg.handShadowed ? 10 : 0) + sg.bodyShadowed * bodyWeight + Math.abs(sg.handGap - want) + (sg.handGap < 0.01 ? 0.5 : 0); // never in it
    if (!best || score < best.score) best = { pos, az, gap: sg.handGap, bodyShadowed: sg.bodyShadowed, handShadowed: sg.handShadowed, score };
  };
  for (let i = 0; i <= steps; i++) tryAz(lerp(from, to, i / steps));
  // refine round the best grid cell (the gap is smooth in az between the grid's samples)
  let span = Math.abs(to - from) / steps;
  for (let it = 0; it < 6; it++) { const c = best.az; for (const f of [-1, -0.5, 0.5, 1]) tryAz(c + f * span); span /= 2; }
  return best;
}

// The same search, scored on what the camera sees: the screen gap between its hand and the nearest pixel of Brody's
// shadow (screenShadowGap) should be wantPx at 1080 wide (C2: 55), with no part of the hand in his shadow. Slower
// (about 0.4 s a try), so a coarse grid and a short refinement. Returns { pos, az, px, gap3D, handShadowed, bodyShadowed }.
export function solveBeamForScreenGap(brody, guest, apt, camera, W, H, { side = 'R', radius = 7, height = 4.6, heights = null, from = -0.6, to = -0.1, wantPx = 55, steps = 10 } = {}) {
  const hc = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  let y = height;
  const posAt = (az) => V(hc.x - Math.cos(az) * radius, y, hc.z + Math.sin(az) * radius);
  let best = null; const tries = [];
  const tryAz = (az) => {
    const pos = posAt(az), sg = shadowGap(pos, brody, guest, { side });
    const ss = sg.handShadowed ? { px: 0 } : screenShadowGap(pos, brody, guest, apt, camera, W, H, { side, maxPx: wantPx * 3 });
    const px = Number.isFinite(ss.px) ? ss.px : wantPx * 3;
    const score = (sg.handShadowed ? 1000 : 0) + Math.abs(px - wantPx);
    tries.push([+y.toFixed(2), +az.toFixed(3), Number.isFinite(ss.px) ? +ss.px.toFixed(0) : null, +sg.handGap.toFixed(3), sg.handShadowed]);
    if (!best || score < best.score) best = { pos, az, px: ss.px, gap3D: sg.handGap, handShadowed: sg.handShadowed, bodyShadowed: sg.bodyShadowed, score, tries };
  };
  for (const hy of heights || [height]) { y = hy; for (let i = 0; i <= steps; i++) tryAz(lerp(from, to, i / steps)); }
  y = best.pos.y;
  let span = Math.abs(to - from) / steps;
  for (let it = 0; it < 4; it++) { const c = best.az; for (const f of [-0.5, 0.5]) tryAz(c + f * span); span /= 2; }
  return best;
}

// ============================================================================================ Brody / Milo
export function makeBrodyP3({ sandals = true } = {}) { const b = makeBrody({ sandals }); b.name = 'BRODY'; return b; } // FACES.brody: the locked grin
export function standAt(fig, pos, yaw = 0) { fig.position.copy(pos); fig.rotation.set(0, yaw, 0); fig.updateMatrixWorld(true); return fig; }
// Arms swung open for a hug (k 0..1), the head tipped back to look up (look: rad).
export function brodyHug(brody, k = 1, { look = 0.45, open = 1.05, up = 0.55 } = {}) {
  const r = brody.userData.rig, e = EASE.inOut(clamp01(k));
  r.armR.rotation.set(-up * e, 0, -open * e - 0.04); r.armL.rotation.set(-up * e, 0, open * e + 0.04);
  r.head.rotation.set(-look, 0, 0);
  brody.updateMatrixWorld(true);
}
export function brodyHandsOverMouth(brody, k = 1) { return miloHandsOverMouth(brody, { k, face: FACES.brody }); }
export function brodyHeadPoints(brody) {
  const r = brody.userData.rig; brody.updateMatrixWorld(true);
  return { centre: r.head.getWorldPosition(V(0, 0, 0)), top: V(0, 0.955, 0).applyMatrix4(r.head.matrixWorld), face: V(0, 0, 0.7).applyMatrix4(r.head.matrixWorld), back: V(0, 0, -0.7).applyMatrix4(r.head.matrixWorld) };
}
export { GUEST_P3, GUEST_HERO, OPEN_WIDE, curlGuestFingers, guestFingertip, guestHandPoints, guestCurlSeq, setFace, FACES };
