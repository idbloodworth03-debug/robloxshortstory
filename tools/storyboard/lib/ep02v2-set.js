// Part 2 v2 ("Your Own Voice", the approved v2 story: 20 beats B01-B20, 13 setups S01-S13) shared set state and the
// new pieces. ADDITIVE ONLY: set.js / materials.js / helpers-g4.js / anim-g4.js / figures.js / ep02-set.js /
// ep02-open.js are imported read-only; nothing Part 1 (or the v1 Part 2 modules) builds changes. The one shared-object
// touch is FACE_VARIANTS.brodyAsleep, a NEW key added when this module is imported (no existing key changes).
//
// UNITS / AXES (as set.js): a standard figure is 5.25 tall, walls 9.5. Looking from the living room toward the front
// door = looking toward -z; +x is the closet wall (the hallway's RIGHT wall), +y up. Figures face +z
// (rotation.y = PI/2 makes one face +x; then its RIGHT side is +z, toward the living room).
//
// ============================================================================================ API
// STATE
//   BEATS_V2: [{ id, t0, t1, shots }] (B01..B20; times mirror ep02/beats.json at this build: re-measured audio may move
//     them, so setBeatTimes(beatsJson.beats) re-syncs the table from the real file without touching anything else).
//   SETUPS_V2[Sxx] -> { beats: [...], what } (S01..S13, from SCRIPT section 10).
//   EP02V2_STATE[Bxx] -> the beat's state (frozen) as it stands at the beat's START, plus its timed events:
//     clock, flashForward?, closet ('open'), closetOpen (hinge.rotation.y, OPEN_WIDE), closetStart? / swing? / latch?
//     (B03), glintP1? (B03: Part 1's glint between the slats until the leaf moves), interior ('real'),
//     closetPeephole (bool), bedroomPeephole (bool), bedroomPeepholeFrom? (B18), bedroomKnocks? ([local s]),
//     coats, brownCoat, strip ('closetFloor'), power (false: ceiling fixtures off), doorStrip (false), window ('dark'),
//     light ('flashlight' | 'dark'), phone ('hand' | 'propped'), phoneOn, phoneDiesAt? (B14), ambient ('night' | 'dark'),
//     sneaker ('mat' | 'prop'), milo ('atCloset' | 'hallFloor'), miloHands ('free' | 'comingUp' | 'overMouth'),
//     brody ('atClosetKnob' | 'atCloset' | 'hallFloor' | 'toCouch' | 'asleep' | 'sittingUp' | 'atBedroomDoor'),
//     brodyFace ('awake' | 'asleep'), brodyPhone ('pocket' | 'deadHeld'), brodyLazyArm? (B16), brodySitUp? (B18),
//     knobTurn? ([from, to] in turns: B19 0 -> 0.25, the hand closes by 'too' and turns after it, time it from the
//     word stamps; B20 holds 0.25 = S12's last frame; brodyHandOnKnob's turn = turns * 2PI, a quarter = PI/2), note.
//   v2State(id, localT = 0) -> a plain copy with the TIME-RESOLVED fields filled in for that moment:
//     closetOpen (B03 swing), glintK (0..1), phoneOn / light / ambient (B14 dies at 0.3 s), bedroomPeephole (B18 from
//     the first knock), knock (0..1 door jolt from bedroomKnocks), brodySit (0..1, B18), brodyFace, knobTurnFrom /
//     knobTurnK / knobTurnRad (B19-B20: the knob's end value, in turns and radians), beat, t.
//   v2StateAt(T) -> v2State for episode time T (seconds from 0:00), with .beat and .t (local).
//   setupState(sid, { beat, t }) -> v2State(beat ?? the setup's first beat, t) + { setup, setupInfo }.
//
// THE SET
//   makeApartmentV2(beatOrState = 'B11', extra = {}) -> THREE.Group, the whole apartment in that state (add it to the
//     scene). beatOrState: 'B01'..'B20' (resolved at extra.t ?? 0) or a state object from v2State(). extra overrides
//     any state field, plus cutaway / legs (as makeApartment2). Built on ep02-set makeApartment2 (closet open with a
//     real interior, legged couch with the folded throw on its left arm, front-door strip OFF), then for v2:
//       the back-wall peephole moved up to Part 1's glint (PEEPHOLE_CLOSET), the coats re-spaced so the sleeve gap
//       sits under it, the torn strip on the closet floor, the window dark (no moonlight), Milo's bedroom door split
//       into a frame + a LEAF (so it can jump on a knock) with its own brass peephole in cracked paint, a wall switch
//       on the coat-hook wall, and the black sneaker at x 1.35 taken off the mat to prop the phone (state.sneaker).
//     userData (everything makeApartment2 gives: closet, hinge, leaf, knob, peephole, coats, contents, couch, blanket,
//       strip, door, fridge, ceilingLights, ...) plus:
//       closetPeephole (= peephole), bedroomDoor { group, leaf, knob, peephole, knock(k) }, bedroomPeephole,
//       wallSwitch { group, toggle, setToggle(up) }, sneaker (the moved mesh), window, state,
//       apply(stateOrBeat, t?) -> re-applies the dynamic fields (closet angle, bedroom peephole, knock jolt, sneaker)
//       so one apartment can play a whole setup: apt.userData.apply('B18', t).
//   closetSwing(apt, k) -> sets the closet hinge from Part 1's shut freeze (k 0) to OPEN_WIDE (k 1).
//   P1_FREEZE: Part 1 S20's last frame (S02's start): camera, Brody's stance, wrist turn, Milo, glint (see below).
//
// NEW PIECES
//   makeDoorPeephole() -> the brass peephole (ep02-set makePeephole: head r 0.107, lens r 0.049) in a ring of
//     broken paint and a cracked-paint decal (paint chips to the wood, crazing out to r ~0.42). Built facing -x like
//     makePeephole (rotation.y = PI/2 faces +z). userData as makePeephole (setOpen(k): 1 open, 0 = the blink).
//   crackedPaintTexture() -> its canvas decal (1024 px over 1.1 units, cached).
//   peepholeGleam(peephole, k) -> scales the lens's faint cold gleam + catchlight (darkAmbient uses 0.45).
//   proppedPhonePose(base = PHONE_PROP.base, target = PEEPHOLE_CLOSET) -> { position, quaternion, sneaker: { position,
//     rotY }, ledPos }: Milo's phone stood on its bottom edge, LED side (-z) at the target, screen face down toward
//     Milo resting on the black sneaker's top edge.
//   proppedPhoneRig(scene, { base, target, intensity = 30, angle = 0.22, penumbra = 0.55, decay = 1.2, screen = 0.9, glow = 1,
//     cone = true, mapSize = 2048, bounce = 2.2 }) -> { phone, flash (ep02-set flashlightRig: spot, spill, cone, led,
//     update), screenGlow { rect, point }, bounce (the lit closet's spill back into the hallway: a RectAreaLight in the
//     opening, facing the coat-hook wall), setOn(k) } (k 1 = on, 0 = dead: B14 at 0.3 s, one cut, no flicker).
//   deadPhone({ scale = 1 }) -> Brody's phone: the plain black slab with a glossy black dead screen (userData.screen).
//   BRODY_ASLEEP (also FACE_VARIANTS.brodyAsleep): his locked decal asleep: the locked D-shaped grin unchanged, closed
//     curved eye lines where the half-lidded eyes sit. Use setFace(brody, BRODY_ASLEEP).
//   matteHair(milo, { roughness = 0.45, clearcoat = 0.1 }) -> this Milo's hair only (a per-instance material copy; Part 1
//     and figures.js are untouched): the fringe tufts stop catching white speculars (no 'goggles' at phone size).
//   sockAlbedo(fig, k = 0.55) -> this figure's white socks dimmed (a per-instance copy) so they never outshine the face
//     in the dark.
//   brodyAsleepPose(brody, { couch, hipX, incline = 0.3, roll = -0.2, faceTo, lazyArm = 0, sit = 0, face = true }) -> on his
//     back on the couch seat, head on the folded throw on the left arm (toward the bedroom door), legs along the seat;
//     faceTo (world point, e.g. the camera) turns the head toward it (limited); lazyArm 0..1 lifts the free (left)
//     arm (B16); sit 0..1 sits him up (B18, from the second knock). face: true = BRODY_ASLEEP while sit < 0.5, or
//     pass state.brodyFace ('asleep' | 'awake': B18 opens his eyes on the second knock, 0.75 s), false = leave it.
//   seatOnHallFloor(fig, 'milo' | 'brody', { lean, spot }) -> sitting on the hall floor, back to the coat-hook wall,
//     facing the open closet (FLOOR_SPOTS). Call before any arm pose.
//   miloHandsOverMouth(milo, { k = 1, handX, handY, headFwd, headDown, pivotBack, twist, face }) -> both block hands
//     clamped over his lower face, the eyes clear above them; k blends from the arms' current pose (B14: the hands
//     come up). Returns { gap } (world units between the hands and the face, front of the mouth).
//   brodyHandOnKnob(brody, { knob = BEDROOM_KNOB, turn = 0, twist = -0.35, grip, yaw = -0.15 }) -> Brody facing Milo's
//     bedroom door, his RIGHT hand (the orange wristband) closed on its knob; turn 0..~1.6 twists the wrist (the
//     sleeve stays). Returns { wrist, grip }.
//   darkAmbient(renderer, scene, { camera, at, fill = 1.0, hemi = 0.24, rim = 0, env = 0.12, brass = 3.0, gleam = 0.45 })
//     -> { hemi, fill, rim, env, finish(root) }: the 'dark' ambient (B14-B20, B01-B02): a faint cold render fill with
//     NO visible in-world source (no lamp, no moon, no dawn): blue-black base, a cold hemisphere, an invisible cold
//     area fill from the camera side (aimed at `at`), a dark cold env; finish(root) puts the env on brass at `brass`
//     (the peepholes and knobs just catch it) and dims every peephole's gleam to `gleam`. Exposure ~1.2.
//
// ============================================================================================ COORDINATES (world)
//   Closet (hallway right wall): opening z -10.1 (hinge) .. -7.1 (knob), y 0..7.4, centre z -8.6; interior x 3.95..5.7.
//   PEEPHOLE_CLOSET (5.7, 6.21, -8.45): on the back wall, exactly Part 1's glint height/z (glint at (3.588, 6.21, -8.45)
//     between the slats). Coats (hooks on the rod, x 4.9 y 6.5): parka z -9.38, puffer z -7.6 (x-scale 0.9), the
//     old brown wool coat on its back-wall hook (5.5, 6.85, -9.55): the sleeve gap z ~-8.6..-8.28 sits under it.
//   Strip (Part 1's torn rule-eight scrap): on the closet's threshold, mid-opening (4.05, 0.012, -8.8), behind the shut
//     leaf (it slid out under the door in Part 1 S17); clear of the near jamb casing from S02's lens, in the beam's pool.
//   BEDROOM_DOOR: Milo's door, living room front wall left of the hall mouth: centre (-6.6, 0, -3.88), faces +z,
//     slab x -8.1..-5.1, y 0.05..7.25. BEDROOM_KNOB (-5.45, 3.4, -3.68). PEEPHOLE_BEDROOM (-6.6, 6.21, -3.72).
//   COUCH (0.5, 0, 3.2) facing -z; seat top 2.5, left arm (the throw) x -3.55..-2.65.
//   FRONT_DOOR (0, 0, -13.84) (z -14 wall). Hall mouth z -4 (x -3.35..3.35).
//   FLOOR_SPOTS: milo (-2.93, 0, -10.0) facing +x; brody (-2.8, 0, -5.6) facing +x. SWITCH (-3.575, 4.4, -4.6).
//   PHONE_PROP base (-0.25, 0, -8.35), aimed at PEEPHOLE_CLOSET.
import * as THREE from 'three';
import { LAYOUT, SIDE_ROOMS } from './set.js';
import { C, plastic, rbox, canvasTexture, shadowed } from './materials.js';
import { makeApartment2, makePeephole, flashlightRig, CLOSET, OPEN_WIDE } from './ep02-set.js';
import { aimLimb, handPos, sitOnFloor, blankPhone, phoneGlow, entryProps, metalEnv, slatGapY } from './helpers-g4.js';
import { splitWrist, EASE, remap, clamp01, lerp } from './anim-g4.js';
import { FACES, FACE_VARIANTS, setFace } from './figures.js';
import { reachTo } from './ep02-open.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = LAYOUT, CL = LAYOUT.closet, CB = SIDE_ROOMS.closetBox;

// ============================================================================================ coordinates
export const PEEPHOLE_Y = slatGapY(26) + 0.02;                    // 6.21: Part 1's glint height (S19/S20)
export const GLINT_P1 = CLOSET.glintP1.clone();                   // (3.588, 6.21, -8.45), between the shut slats
export const PEEPHOLE_CLOSET = V(CB.x1, PEEPHOLE_Y, GLINT_P1.z);  // (5.7, 6.21, -8.45), back wall
export const COATS_V2 = {
  milo: { x: 4.9, y: 6.5, z: -9.38, rotY: -Math.PI / 2, sx: 1 },
  brody: { x: 4.9, y: 6.5, z: -7.6, rotY: -Math.PI / 2, sx: 0.9 },
  brown: { ...CLOSET.coats.brown, sx: 1 },
};
export const STRIP_V2 = { x: 4.05, z: -8.8, rotY: Math.PI / 2 + 0.3 }; // review fix: was (4.2, -8.1), hidden by the jamb casing in S02
const BD_X = -6.6, BD_Z = L.room.z0 + 0.12;
export const BEDROOM_DOOR = { pos: V(BD_X, 0, BD_Z), w: 3.0, h: 7.2, slabX: [BD_X - 1.5, BD_X + 1.5], faceZ: BD_Z + 0.11, panelZ: BD_Z + 0.16, hingeX: BD_X - 1.5 };
export const BEDROOM_KNOB = V(BD_X + 1.15, 3.4, BD_Z + 0.2);       // (-5.45, 3.4, -3.68)
export const PEEPHOLE_BEDROOM = V(BD_X, PEEPHOLE_Y, BD_Z + 0.16);   // (-6.6, 6.21, -3.72)
export const COUCH = { pos: V(L.couch.x, 0, L.couch.z), seatTopY: 2.5, backTopY: 3.9, armTopY: 3.1, leftArmX: [L.couch.x - 4.05, L.couch.x - 3.15], frontZ: L.couch.z - 1.6 };
export const FRONT_DOOR = V(0, 0, L.door.z + 0.16);
export const HALL_MOUTH = V(0, 0, L.hall.zOpen);
export const FLOOR_SPOTS = {
  milo: { x: -2.93, z: -10.0, rotY: Math.PI / 2 },  // back to the coat-hook wall (head/hood 0.01 off it), facing the closet's hinge half
  brody: { x: -2.8, z: -5.6, rotY: Math.PI / 2 },   // nearer the living room, under the switch; shoulder to shoulder with Milo
};
export const SWITCH = V(L.hall.x0 + 0.025, 4.4, -4.6);
export const PHONE_PROP = { base: V(-0.25, 0, -8.35), target: PEEPHOLE_CLOSET.clone() };
export { OPEN_WIDE };

// Part 1 S20's last frame (= S02's first frame; scenes/ep01/S20.js): reproduce it with these.
export const P1_FREEZE = {
  camera: { pos: V(-1.8, 7.6, 7.0), lookAt: V(0.3, 3.0, -7.0), fov: 59, tiltX: 0.03 },  // then camera.rotateX(-tiltX)
  brody: { yaw: 0.44, rotY: Math.PI / 2 + 0.44, sleeveTwist: -0.35, wristTurn: 1.25, gripOffset: V(-0.22, 0.05, -0.85), knobScale: 1.8 },
  milo: { pos: V(-2.8, 0, -4.8), rotY: 0.7 },
  leafGive: 0.004,                      // the leaf's z give in its frame after the creak (stays shut)
  glint: { pos: GLINT_P1.clone(), core: 0.16, halo: 1.3, strength: 8, haloStrength: 0.9, billboard: true },
};

// ============================================================================================ beats + state
const TIMES = [[0, 2.48], [2.48, 4.06], [4.06, 7.41], [7.41, 11.77], [11.77, 14.83], [14.83, 19.62], [19.62, 22.79], [22.79, 25.14],
  [25.14, 29.86], [29.86, 34.77], [34.77, 39.17], [39.17, 41.92], [41.92, 45.48], [45.48, 50.05], [50.05, 52.42], [52.42, 53.93],
  [53.93, 59.04], [59.04, 64.87], [64.87, 69.7], [69.7, 74.4]];
const SHOTS = [['S01'], ['S01'], ['S02', 'S03'], ['S03', 'S04'], ['S05'], ['S05'], ['S04'], ['S06'], ['S07'], ['S04'], ['S08'], ['S08'],
  ['S09'], ['S10', 'S13'], ['S11'], ['S11'], ['S11'], ['S11', 'S01'], ['S13', 'S12'], ['S12']];
const ID = (i) => `B${String(i + 1).padStart(2, '0')}`;
export const BEATS_V2 = TIMES.map(([t0, t1], i) => ({ id: ID(i), t0, t1, shots: SHOTS[i] }));

export const SETUPS_V2 = {
  S01: { beats: ['B01', 'B02', 'B18'], what: "XCU Milo's bedroom door in the dark, the new peephole high on it (B18: from the late third knock at 1.85 s)" },
  S02: { beats: ['B03'], what: "Part 1's last composition re-rendered; the latch clicks (0.35 s), the swing (0.35-1.2 s); cut at 1.2 s" },
  S03: { beats: ['B03', 'B04'], what: "over Milo's shoulder into the open closet; the beam climbs to the back-wall peephole" },
  S04: { beats: ['B04', 'B07', 'B10'], what: 'XCU the back-wall peephole in the beam between two coat sleeves' },
  S05: { beats: ['B05', 'B06'], what: 'down the hall at the shut front door, then a slow pan to the open closet' },
  S06: { beats: ['B08'], what: 'two-shot kneeling at the closet in the beam spill' },
  S07: { beats: ['B09'], what: 'CU Milo, phone glow under his face' },
  S08: { beats: ['B11', 'B12'], what: 'floor-level two-shot against the coat-hook wall, the propped phone, the switch above Brody; punch-in on the dead phone' },
  S09: { beats: ['B13'], what: 'time-lapse wide from the living room: couch foreground, Milo deep in the hall, the bedroom door PLAIN' },
  S10: { beats: ['B14'], what: 'XCU the propped phone at 1%: dies at 0.3 s, hard cut to black' },
  S11: { beats: ['B15', 'B16', 'B17', 'B18'], what: 'medium beside the couch in the dark: Brody asleep, the hall mouth, the bedroom door a dim shape left of it (B18 until 1.85 s)' },
  S12: { beats: ['B19', 'B20'], what: "close on the bedroom door from Brody's side: the peephole high, the wristband hand closes on the knob (the freeze)" },
  S13: { beats: ['B14', 'B19'], what: 'medium on Milo on the hall floor in the dark, hands clamped over his mouth' },
};

const COMMON = { closet: 'open', closetOpen: OPEN_WIDE, interior: 'real', closetPeephole: true, coats: true, brownCoat: true, strip: 'closetFloor',
  power: false, doorStrip: false, window: 'dark', bedroomPeephole: false, brodyPhone: 'pocket', brodyFace: 'awake', miloHands: 'free' };
const BEAM = { ...COMMON, light: 'flashlight', phone: 'hand', phoneOn: true, ambient: 'night', sneaker: 'mat', milo: 'atCloset', brody: 'atCloset' };
const PROP = { ...COMMON, light: 'flashlight', phone: 'propped', phoneOn: true, ambient: 'night', sneaker: 'prop', milo: 'hallFloor', brody: 'hallFloor' };
const DARK = { ...COMMON, light: 'dark', phone: 'propped', phoneOn: false, ambient: 'dark', sneaker: 'prop', milo: 'hallFloor', miloHands: 'overMouth', brody: 'asleep', brodyFace: 'asleep' };
const FF = { ...DARK, clock: '5:59', flashForward: 'B18', bedroomPeephole: true, brody: 'sittingUp', brodyFace: 'awake',
  note: 'flash-forward to 5:59: the same take as B18 after its late third knock (S01)' };
const PER = {
  B01: { ...FF, bedroomKnocks: [0], lensBlink: "on 'me': lens dark 4 frames (peephole.userData.setOpen(0))" },
  B02: { ...FF },
  B03: { ...BEAM, clock: '3:01', brody: 'atClosetKnob', closetOpen: 0, closetStart: 0, latch: 0.35, swing: [0.35, 1.2], glintP1: [0.35, 0.6], cut: 1.2,
    note: "opens on Part 1's freeze (shut, knob half-turned: P1_FREEZE); latch 0.35 s, swing 0.35-1.2 s, cut to S03 at 1.2 s" },
  B04: { ...BEAM, lensBlink: "after the line: lens dark 6 frames, slowly (S04)" },
  B05: { ...BEAM, note: 'front door shut, the gap under it black (doorStrip off)' },
  B06: { ...BEAM }, B07: { ...BEAM }, B08: { ...BEAM, note: 'both kneeling at the closet in the beam spill (keep clear of the open leaf: x 0.5..3.45, z -10.1..-10.8)' },
  B09: { ...BEAM }, B10: { ...BEAM },
  B11: { ...PROP, clock: '3:03', note: 'Brody flicks the wall switch twice: nothing (power out)' },
  B12: { ...PROP, brodyPhone: 'deadHeld' },
  B13: { ...PROP, brody: 'toCouch', brodyEnd: 'asleep', note: "Brody walks to the couch (1.0 s) and flops; hard cut on 'asleep' to his eyes-closed decal. The bedroom door is PLAIN" },
  B14: { ...DARK, light: 'flashlight', phoneOn: true, ambient: 'night', phoneDiesAt: 0.3, black: [0.3, 2.71], miloHands: 'comingUp', handsUp: [2.75, 3.55],
    note: "the propped phone dies at 0.3 s (one cut, no flicker), black under 'Now it can move.'; cut to S13 on 'So' (2.71 s): the hands rise 2.75-3.55 s and clamp by 'shut' (3.64 s)" },
  B15: { ...DARK, note: "Brody's voice from the closet's back wall; Brody stirs" },
  B16: { ...DARK, brodyLazyArm: true, note: 'asleep, eyes shut, he answers and lifts a lazy arm' },
  B17: { ...DARK },
  B18: { ...DARK, clock: '5:59', bedroomPeephole: true, bedroomPeepholeFrom: 0.2, bedroomKnocks: [0.2, 0.75, 1.85], brodySitUp: [0.75, 1.35], cut: 1.85,
    note: 'it switches doors in the dark on the first knock (the red arrow); Brody sits up on the second; cut on the late third to S01' },
  B19: { ...DARK, bedroomPeephole: true, brody: 'atBedroomDoor', brodyFace: 'awake', knobTurn: [0, 0.25],
    note: "S13 (Milo, hands over mouth), cut on 'If I yell' to S12: the wristband hand closes on the knob by 'too'" },
  B20: { ...DARK, bedroomPeephole: true, brody: 'atBedroomDoor', brodyFace: 'awake', knobTurn: [0.25, 0.25], freeze: true,
    note: "freeze on S12's last frame: the hand on the knob, a quarter turned" },
};
export const EP02V2_STATE = {};
function rebuildTable() {
  for (const b of BEATS_V2) EP02V2_STATE[b.id] = Object.freeze({ id: b.id, t0: b.t0, t1: b.t1, shots: b.shots.slice(), ...PER[b.id] });
}
rebuildTable();
// Re-sync beat times from ep02/beats.json's `beats` array ([{id, start, end, shots}]) if the audio is re-measured.
export function setBeatTimes(beats) {
  for (const b of beats) { const o = BEATS_V2.find((x) => x.id === b.id); if (o) { o.t0 = b.start ?? b.t0; o.t1 = b.end ?? b.t1; if (b.shots) o.shots = b.shots.slice(); } }
  rebuildTable();
}

const knockJolt = (t, times = []) => times.reduce((a, ti) => (t >= ti - 1 / 60 ? a + Math.exp(-(t - ti + 1 / 60) / 0.07) * (t - ti < 0.5 ? 1 : 0) : a), 0);

export function v2State(id, localT = 0) {
  const s0 = EP02V2_STATE[id];
  if (!s0) throw new Error(`v2State: unknown beat ${id}`);
  const s = { ...s0, beat: id, t: localT };
  const t = localT;
  if (id === 'B03') {
    s.closetOpen = lerp(0, OPEN_WIDE, EASE.inOut(remap(t, s0.swing[0], s0.swing[1])));
    s.glintK = 1 - EASE.out(remap(t, s0.glintP1[0], s0.glintP1[1]));
    s.latchGiven = t >= s0.latch;
  } else s.glintK = 0;
  if (s0.phoneDiesAt !== undefined) {
    const on = t < s0.phoneDiesAt;
    s.phoneOn = on; s.light = on ? 'flashlight' : 'dark'; s.ambient = on ? 'night' : 'dark';
    s.black = !on && t < s0.black[1]; // the edit holds black here; render the dark ambient if a 3D frame is needed
  }
  if (s0.bedroomPeepholeFrom !== undefined) s.bedroomPeephole = t >= s0.bedroomPeepholeFrom;
  s.knock = Math.min(1, knockJolt(t, s0.bedroomKnocks));
  if (s0.brodySitUp) { s.brodySit = EASE.inOut(remap(t, s0.brodySitUp[0], s0.brodySitUp[1])); s.brodyFace = t < s0.brodySitUp[0] ? 'asleep' : 'awake'; }
  else s.brodySit = s0.brody === 'sittingUp' ? 1 : 0;
  if (s0.knobTurn) { s.knobTurnFrom = s0.knobTurn[0]; s.knobTurnK = s0.knobTurn[1]; s.knobTurnRad = s0.knobTurn[1] * 2 * Math.PI; }
  return s;
}
export function v2StateAt(T) {
  const b = BEATS_V2.find((x) => T >= x.t0 && T < x.t1) || BEATS_V2[BEATS_V2.length - 1];
  return v2State(b.id, T - b.t0);
}
export function setupState(sid, { beat = null, t = 0 } = {}) {
  const su = SETUPS_V2[sid];
  if (!su) throw new Error(`setupState: unknown setup ${sid}`);
  const id = beat || su.beats[0];
  if (!su.beats.includes(id)) throw new Error(`setupState: ${sid} is not used in ${id}`);
  return { ...v2State(id, t), setup: sid, setupInfo: su };
}

// ============================================================================================ cracked paint
let _paintTex = null;
// 1024 px over 1.1 world units, centred on the peephole: splintered wood right around the brass head, a ring of chipped
// paint (gray primer and bare wood showing), then crazing cracks in the off-white door paint out to r ~0.42.
// Review fix (S01): shallower: paler raw wood in a thinner band, a softer shadow under the broken paint edge and a
// tighter chip zone, so in the dark it reads as chipped paint and crazing, not a black crater.
export function crackedPaintTexture() {
  if (_paintTex) return _paintTex;
  _paintTex = canvasTexture(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, S = w / 1.1;
    let seed = 23; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const P = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    const blob = (r0, amp, fill, n = 110, k = 9, ph = 0) => {
      g.beginPath();
      for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; const [x, y] = P(a, S * (r0 + amp * Math.sin(a * k + ph) + amp * 0.6 * Math.sin(a * (k + 4) + ph * 2) + amp * 0.5 * (rnd() - 0.5))); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.closePath(); g.fillStyle = fill; g.fill();
    };
    // chipped paint: a ragged zone of gray primer, then bare wood nearer the hole (where the paint burst outward)
    blob(0.235, 0.02, 'rgba(184,178,166,0.95)', 140, 7, 1.3);
    for (let i = 0; i < 14; i++) { // flakes broken off further out (primer showing)
      const a = rnd() * Math.PI * 2, r = 0.225 + rnd() * 0.065, s = 0.016 + rnd() * 0.026;
      g.save(); g.translate(...P(a, S * r)); g.rotate(a + rnd()); g.fillStyle = 'rgba(170,164,152,0.9)';
      g.beginPath(); g.moveTo(-S * s, 0); g.lineTo(-S * s * 0.2, -S * s * 0.6); g.lineTo(S * s, -S * s * 0.2); g.lineTo(S * s * 0.4, S * s * 0.5); g.closePath(); g.fill(); g.restore();
    }
    blob(0.183, 0.016, 'rgba(176,138,98,1)', 120, 6, 0.4);                                  // bare wood (pale raw wood)
    for (let i = 0; i < 70; i++) { // wood grain streaks (vertical, the door's grain)
      const x = cx + (rnd() - 0.5) * S * 0.42, y = cy + (rnd() - 0.5) * S * 0.42, l = S * (0.03 + rnd() * 0.08);
      if (Math.hypot(x - cx, y - cy) > S * 0.2) continue;
      g.strokeStyle = `rgba(${rnd() < 0.5 ? '120,86,54' : '196,160,118'},0.4)`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(x, y - l / 2); g.lineTo(x + (rnd() - 0.5) * 4, y + l / 2); g.stroke();
    }
    // splinters lifted around the hole (pale raw wood shards pointing outward)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rnd() * 0.3, r0 = S * 0.115, r1 = S * (0.145 + rnd() * 0.04);
      const [x0, y0] = P(a - 0.07, r0), [x1, y1] = P(a, r1), [x2, y2] = P(a + 0.07, r0);
      g.fillStyle = rnd() < 0.5 ? 'rgba(206,172,126,0.95)' : 'rgba(150,112,76,0.95)';
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); g.fill();
    }
    // the dark gap where the wood split around the brass head
    const rg = g.createRadialGradient(cx, cy, S * 0.1, cx, cy, S * 0.135);
    rg.addColorStop(0, 'rgba(18,13,10,0.95)'); rg.addColorStop(1, 'rgba(30,22,16,0)'); g.fillStyle = rg;
    g.beginPath(); g.arc(cx, cy, S * 0.135, 0, Math.PI * 2); g.fill();
    // the paint's broken edge: a light lifted lip and a dark shadow line just outside the chipped zone
    for (const [col, off, lw] of [['rgba(255,253,248,0.7)', -2, 2.4], ['rgba(70,60,50,0.4)', 2, 1.8]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      for (let i = 0; i <= 140; i++) { const a = (i / 140) * Math.PI * 2; const [x, y] = P(a, S * (0.235 + 0.02 * Math.sin(a * 7 + 1.3) + 0.012 * Math.sin(a * 11 + 2.6)) + off); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    // crazing: cracks in the paint running out from the chipped ring, tapering and branching
    const lines = [];
    const crack = (x, y, a, len, wd, depth) => {
      const pts = [[x, y]]; const n = 6 + Math.floor(rnd() * 4);
      for (let k = 1; k <= n; k++) {
        a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; pts.push([x, y]);
        if (depth > 0 && k > 1 && rnd() < 0.3) crack(x, y, a + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.6), len * 0.45, wd * 0.65, depth - 1);
      }
      lines.push({ pts, wd });
    };
    for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2 + rnd() * 0.35; crack(...P(a, S * 0.23), a, S * (0.1 + rnd() * 0.16), 3.6, 2); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, dx, extra] of [['rgba(255,253,247,0.6)', 1.6, 1.2], ['rgba(48,40,33,0.9)', 0, 0]]) {
      g.strokeStyle = col;
      for (const { pts, wd } of lines) for (let k = 1; k < pts.length; k++) {
        g.lineWidth = Math.max(1.1, wd * (1 - 0.6 * k / pts.length)) + extra;
        g.beginPath(); g.moveTo(pts[k - 1][0] + dx, pts[k - 1][1] + dx); g.lineTo(pts[k][0] + dx, pts[k][1] + dx); g.stroke();
      }
    }
    // a faint dirty halo (handled paint, dust from the hole)
    const hg = g.createRadialGradient(cx, cy, S * 0.2, cx, cy, S * 0.46);
    hg.addColorStop(0, 'rgba(120,108,92,0.18)'); hg.addColorStop(1, 'rgba(120,108,92,0)');
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, S * 0.46, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
  });
  _paintTex.anisotropy = 8;
  return _paintTex;
}

const DOOR_PAINT = 0xf1ede4; // set.js interiorDoor colour
export function makeDoorPeephole() {
  const ph = makePeephole(); ph.name = 'PEEPHOLE_DOOR';
  const u = ph.userData;
  u.ring.material = plastic(DOOR_PAINT, { roughness: 0.55, clearcoat: 0.25 }); // the raised, broken paint lip
  u.ring.scale.set(0.93, 0.93, 0.6);
  u.decal.material = new THREE.MeshStandardMaterial({ map: crackedPaintTexture(), transparent: true, roughness: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  u.decal.renderOrder = 1;
  return ph;
}

// The lens's faint cold gleam + catchlight, scaled (1 = makePeephole's own). Wraps setOpen so a blink keeps the scale.
export function peepholeGleam(ph, k = 1) {
  const u = ph.userData;
  if (!u.setOpenRaw) {
    u.gleamBase = { cat: u.catchlight.material.color.clone() };
    u.setOpenRaw = u.setOpen; u.openK = 1;
    u.setOpen = (o) => { u.openK = o; u.setOpenRaw(o); u.lens.material.emissiveIntensity *= u.gleamK; };
  }
  u.gleamK = k;
  u.catchlight.material.color.copy(u.gleamBase.cat).multiplyScalar(k);
  u.setOpen(u.openK);
  return ph;
}

// ============================================================================================ props
function wallSwitch() {
  const g = new THREE.Group(); g.name = 'WALL_SWITCH';
  const plate = shadowed(rbox(0.34, 0.54, 0.05, plastic(0xf2efe7, { roughness: 0.4, clearcoat: 0.3 }), 0.02)); g.add(plate);
  const toggle = shadowed(rbox(0.08, 0.17, 0.08, plastic(0xf7f5ef, { roughness: 0.35, clearcoat: 0.4 }), 0.025)); toggle.position.z = 0.05; g.add(toggle);
  g.rotation.y = Math.PI / 2; g.position.copy(SWITCH); // faces +x, into the hallway
  const setToggle = (up = true) => { toggle.rotation.x = up ? -0.35 : 0.35; toggle.position.y = up ? 0.04 : -0.04; };
  setToggle(false); // the light was off already (power out)
  return { group: g, toggle, setToggle };
}

// Review fix (S10: 'the sneaker must read as a sneaker'): the set's black sneaker is a plain rounded box; give it a
// white midsole, a dark collar opening at the heel and three pale laces, as children (they move with it). No marks.
function sneakerDetail(s) {
  if (s.userData.detailed) return s;
  s.userData.detailed = true;
  const sole = rbox(0.54, 0.1, 1.15, plastic(0xe9e7e1, { roughness: 0.6 }), 0.045); sole.position.set(0, -0.14, 0.0); s.add(sole);
  const collar = rbox(0.32, 0.03, 0.34, plastic(0x050505, { roughness: 0.9 }), 0.012); collar.position.set(0, 0.168, -0.3); s.add(collar);
  const heel = rbox(0.5, 0.08, 0.06, plastic(0x2b2b2b), 0.025); heel.position.set(0, 0.17, -0.5); s.add(heel);
  // (creator pass: the three pale lace bars read as keyboard keys under the phone, the whole prop as a laptop; dropped)
  return s;
}

// Creator pass (S10 read as an open laptop): the propped phone's lit screen gets a plain phone lock screen as its
// emissive map, so it reads as a PHONE even foreshortened: rounded screen corners, the black camera pill at the top, a
// cold blue wallpaper, two soft blank 'widget' blocks (no numerals, no text: the edit's '1%' battery sits on the
// screen's middle) and a dock of four rounded app squares at the bottom. No logos, no brand shapes.
let _lockTex = null;
export function lockScreenTexture() {
  if (_lockTex) return _lockTex;
  _lockTex = canvasTexture(440, 860, (g, w, h) => {
    const rr = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, w * 0.4, h);
    grd.addColorStop(0, '#8fb0ef'); grd.addColorStop(0.55, '#5d7fcc'); grd.addColorStop(1, '#33508f');
    rr(0, 0, w, h, 46); g.fillStyle = grd; g.fill();
    rr(w / 2 - 62, 20, 124, 34, 17); g.fillStyle = '#000'; g.fill();          // the camera pill
    rr(w / 2 - 120, 120, 240, 70, 20); g.fillStyle = 'rgba(255,255,255,0.78)'; g.fill(); // a blank clock block
    rr(w / 2 - 80, 205, 160, 18, 9); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill();
    rr(28, h - 128, w - 56, 98, 30); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fill(); // the dock
    const cols = ['#f2f2f2', '#9be3a8', '#ffd38a', '#a9c8ff'];
    for (let i = 0; i < 4; i++) { rr(50 + i * 92, h - 112, 66, 66, 18); g.fillStyle = cols[i]; g.fill(); }
    rr(w / 2 - 60, h - 20, 120, 8, 4); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill(); // the home bar
  });
  return _lockTex;
}

// Milo's phone stood on its bottom edge with its back (LED, phone -z) toward `target`; the screen faces down toward
// Milo and rests on the top edge of a black sneaker. Pure: returns the pose, places nothing.
const PH = { w: 0.5, h: 0.95, d: 0.07 }, LED_LOCAL = V(0.14, 0.36, -0.12);
export function proppedPhonePose(base = PHONE_PROP.base, target = PHONE_PROP.target) {
  const q = new THREE.Quaternion(), m = new THREE.Matrix4(), pos = V(base.x, 0.4, base.z), led = V(0, 0, 0);
  for (let it = 0; it < 3; it++) {
    led.copy(LED_LOCAL).applyQuaternion(q).add(pos);
    const n = target.clone().sub(it ? led : V(base.x, 0.6, base.z)).normalize(); // back normal (local -z)
    const zl = n.clone().negate();
    const yl = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const xl = new THREE.Vector3().crossVectors(yl, zl).normalize();
    q.setFromRotationMatrix(m.makeBasis(xl, yl, zl));
    // the lowest corner touches the floor; the bottom edge's middle sits over `base`
    let minY = Infinity;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) minY = Math.min(minY, V(sx * PH.w / 2, sy * PH.h / 2, sz * PH.d / 2).applyQuaternion(q).y);
    const bottomMid = V(0, -PH.h / 2, 0).applyQuaternion(q);
    pos.set(base.x - bottomMid.x, -minY + 0.003, base.z - bottomMid.z);
  }
  led.copy(LED_LOCAL).applyQuaternion(q).add(pos);
  // the sneaker: lying on its sole, long axis along z, its top +x edge under the screen face where that face is at
  // sneaker height (top y ~0.36)
  const top = 0.36, zl = V(0, 0, 1).applyQuaternion(q), yl = V(0, 1, 0).applyQuaternion(q);
  const a = (top - pos.y - zl.y * (PH.d / 2)) / yl.y; // along the long axis
  const contact = pos.clone().addScaledVector(yl, a).addScaledVector(zl, PH.d / 2);
  const sneaker = { position: V(contact.x - 0.25 + 0.03, 0.185, contact.z + 0.05), rotY: 0.12 };
  return { position: pos, quaternion: q, ledPos: led, sneaker, contact };
}

export function proppedPhoneRig(scene, { base = PHONE_PROP.base, target = PHONE_PROP.target, intensity = 30, angle = 0.22, penumbra = 0.55, decay = 1.2,
  screen = 0.9, glow = 1, cone = true, coneOpts = {}, spill = 0.22, mapSize = 2048, bounce = 2.2 } = {}) {
  const pose = proppedPhonePose(base, target);
  const phone = blankPhone({ glow: 0xffffff, intensity: screen }); phone.name = 'PHONE_PROPPED';
  { const m = phone.userData.screen.material; m.emissiveMap = lockScreenTexture(); m.needsUpdate = true; } // creator pass: a phone, not a laptop
  phone.position.copy(pose.position); phone.quaternion.copy(pose.quaternion); scene.add(phone); phone.updateMatrixWorld(true);
  const flash = flashlightRig(scene, phone, { target, intensity, angle, penumbra, decay, spill, cone, coneOpts: { radius: 0.3, strength: 0.07, length: 1.2, ...coneOpts }, mapSize });
  const sg = phoneGlow(phone, { color: 0x9fc4ff, rect: 1.4 * glow, point: 0.6 * glow, dist: 2.2, offset: 0.2 });
  // the lit closet spills back into the hallway (VIDEO_RULES B6: an opening into a lit space spills onto nearby
  // surfaces): a soft cold area light in the closet opening, facing the hallway; it dies with the phone
  let bl = null;
  if (bounce > 0) { bl = new THREE.RectAreaLight(0xdfe6ff, bounce, 2.6, 4.2); bl.position.set(CLOSET.wallX + 0.25, 4.6, CL.z + 0.1); bl.lookAt(-3.6, 2.6, CL.z - 0.6); scene.add(bl); }
  const scr = phone.userData.screen.material, led = flash.led ? flash.led.material : null;
  const base0 = { bounce: bl ? bl.intensity : 0, spot: flash.spot.intensity, spill: flash.spill ? flash.spill.intensity : 0, scr: scr.emissiveIntensity, rect: sg.rect.intensity, point: sg.point.intensity,
    led: led ? led.color.clone() : null, cone: flash.cone ? flash.cone.material.uniforms.uColor.value.clone() : null, scrCol: scr.color.clone() };
  function setOn(k = 1) {
    k = clamp01(k);
    flash.spot.intensity = base0.spot * k; if (flash.spill) flash.spill.intensity = base0.spill * k;
    scr.emissiveIntensity = base0.scr * k; scr.color.copy(base0.scrCol).multiplyScalar(0.04 + 0.96 * k); // dead = a black glass screen
    sg.rect.intensity = base0.rect * k; sg.point.intensity = base0.point * k; if (bl) bl.intensity = base0.bounce * k;
    if (led) led.color.copy(base0.led).multiplyScalar(k);
    if (flash.cone) { flash.cone.visible = k > 0.001; flash.cone.material.uniforms.uColor.value.copy(base0.cone).multiplyScalar(k); }
    flash.spot.castShadow = k > 0.001;
  }
  return { phone, flash, screenGlow: sg, bounce: bl, pose, setOn };
}

// Brody's phone, dead: the PHONE lock's black slab with a glossy black screen (no glow, no UI).
export function deadPhone({ scale = 1 } = {}) {
  const g = blankPhone({ scale, on: false }); g.name = 'PHONE_DEAD';
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.44 * scale, 0.86 * scale), new THREE.MeshPhysicalMaterial({ color: 0x030405, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4 }));
  scr.position.z = 0.0365 * scale; g.add(scr);
  g.userData.screen = scr; g.userData.dead = true;
  return g;
}

// ============================================================================================ the apartment
const near = (o, x, y, z, tol = 0.02) => Math.abs(o.position.x - x) < tol && Math.abs(o.position.y - y) < tol && Math.abs(o.position.z - z) < tol;

function splitBedroomDoor(apt) {
  const d1 = apt.children.find((o) => o.isGroup && near(o, BD_X, 0, BD_Z));
  if (!d1) return null;
  d1.name = 'BEDROOM_DOOR_MILO';
  const leaf = new THREE.Group(); leaf.name = 'BEDROOM_DOOR_LEAF';
  let knob = null;
  for (const c of [...d1.children]) {
    if (Math.abs(c.position.x) < 1.3 && c.position.y < 7.4) { leaf.add(c); if (c.geometry && c.geometry.type === 'SphereGeometry') knob = c; }
  }
  d1.add(leaf);
  const ph = makeDoorPeephole();
  ph.position.set(0, PEEPHOLE_Y, 0.16); ph.rotation.y = Math.PI / 2; leaf.add(ph); // on the upper panel's face, facing +z
  const knock = (k = 0) => { // a knock from the bedroom side: the leaf jumps toward the living room and rattles back
    leaf.position.set(0.006 * k, 0, 0.022 * k);
    leaf.rotation.set(0.004 * k, 0.006 * k, 0);
  };
  return { group: d1, leaf, knob, peephole: ph, knock };
}

function resolveState(beatOrState, extra) {
  const base = typeof beatOrState === 'string' ? v2State(beatOrState, extra.t ?? 0) : { ...v2State('B11'), ...beatOrState };
  return { ...base, ...extra };
}

export function closetSwing(apt, k) {
  const ud = apt.userData;
  ud.hinge.rotation.y = lerp(0, OPEN_WIDE, clamp01(k));
  apt.updateMatrixWorld(true);
  return ud.hinge.rotation.y;
}

export function makeApartmentV2(beatOrState = 'B11', extra = {}) {
  const st = resolveState(beatOrState, extra);
  const apt = makeApartment2({ closetOpen: st.closetOpen ?? OPEN_WIDE, couch: 'room', blanket: 'arm', strip: 'closet', interior: st.interior || 'real' },
    { cutaway: !!st.cutaway, legs: st.legs ?? true, coatsVisible: st.coats !== false, ceilingLights: true });
  apt.name = 'APARTMENT_EP02_V2';
  const ud = apt.userData;
  // ---- the back-wall peephole up at Part 1's glint, its plaster crumbs under it, the coats re-spaced around it
  const dz = PEEPHOLE_CLOSET.z - CLOSET.peephole.z;
  ud.peephole.position.copy(PEEPHOLE_CLOSET);
  for (const o of ud.contents.children) if (o.isMesh && o.geometry.type === 'DodecahedronGeometry') o.position.z += dz;
  for (const [k, P] of Object.entries(COATS_V2)) { const c = ud.coats[k]; c.position.set(P.x, P.y, P.z); c.rotation.y = P.rotY; c.scale.x = P.sx; delete c.userData.base; }
  // ---- Part 1's torn strip, front up, on the closet floor (behind the shut leaf in Part 1's last frame)
  ud.strip.position.set(STRIP_V2.x, 0.012, STRIP_V2.z); ud.strip.rotation.y = STRIP_V2.rotY;
  // ---- no moonlight in Part 2: the window pane goes dark (the blinds and curtains stay)
  const win = apt.children.find((o) => o.isMesh && o.geometry.type === 'PlaneGeometry' && near(o, L.room.x0 + 0.02, 5.2, 6.4));
  if (win) { win.material = win.material.clone(); win.material.emissiveIntensity = 0; win.material.color.setHex(0x0d1118); }
  // ---- Milo's bedroom door: frame + a leaf that can jump, with its peephole
  const bedroomDoor = splitBedroomDoor(apt);
  // ---- the wall switch on the coat-hook wall, near the living-room end
  const sw = wallSwitch(); apt.add(sw.group);
  // ---- the black sneaker that props the phone (taken from the shoe mat)
  const { shoes } = entryProps(apt);
  const sneaker = shoes.find((s) => Math.abs(s.position.x - 1.35) < 0.05) || null;
  const sneakerHome = sneaker ? { p: sneaker.position.clone(), r: sneaker.rotation.y, parent: sneaker.parent } : null;
  if (sneaker) sneakerDetail(sneaker);
  const propPose = proppedPhonePose(PHONE_PROP.base, PHONE_PROP.target);
  // ---- the dynamic fields (one apartment can play a whole setup)
  function apply(stateOrBeat, t = 0) {
    const s = typeof stateOrBeat === 'string' ? v2State(stateOrBeat, t) : stateOrBeat;
    ud.hinge.rotation.y = s.closetOpen ?? OPEN_WIDE;
    if (s.beat === 'B03' && s.t >= (s.latch ?? 0) && s.closetOpen === 0) ud.leaf.position.z = ud.leafBaseZ + P1_FREEZE.leafGive; else ud.leaf.position.z = ud.leafBaseZ;
    if (bedroomDoor) { bedroomDoor.peephole.visible = !!s.bedroomPeephole; bedroomDoor.knock(s.knock || 0); }
    if (sneaker) {
      if (s.sneaker === 'prop') {
        if (sneaker.parent !== apt) apt.attach(sneaker);
        sneaker.position.copy(propPose.sneaker.position); sneaker.rotation.set(0, propPose.sneaker.rotY, 0);
      } else if (sneakerHome) {
        if (sneaker.parent !== sneakerHome.parent) sneakerHome.parent.add(sneaker);
        sneaker.position.copy(sneakerHome.p); sneaker.rotation.set(0, sneakerHome.r, 0);
      }
    }
    ud.state = s;
    apt.updateMatrixWorld(true);
    return s;
  }
  Object.assign(ud, {
    leafBaseZ: ud.leaf.position.z, closetPeephole: ud.peephole, bedroomDoor, bedroomPeephole: bedroomDoor ? bedroomDoor.peephole : null,
    wallSwitch: sw, sneaker, window: win, propPose, apply,
  });
  apply(st);
  return apt;
}

// ============================================================================================ faces + poses
// Brody's locked decal, asleep: the LOCKED huge D-shaped grin exactly as FACES.brody draws it (same canvas path, size
// and position: his printed grin never changes), and only the half-lidded eyes swapped for closed, downward-curved
// lines at the same centres (cy 0.42h, x +-0.09w), thick enough to read at phone size.
export function BRODY_ASLEEP(g, w, h) {
  FACES.brody(g, w, h);
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(0, 0, w, h * 0.55); g.restore(); // keep the grin only
  const cy = h * 0.42;
  g.strokeStyle = '#111'; g.lineCap = 'round'; g.lineWidth = h * 0.042;
  for (const s of [-1, 1]) {
    const x = w / 2 + s * w * 0.09, r = w * 0.043;
    g.beginPath(); g.arc(x, cy - r * 0.55, r, 0.16 * Math.PI, 0.84 * Math.PI); g.stroke();
  }
}
if (!FACE_VARIANTS.brodyAsleep) FACE_VARIANTS.brodyAsleep = BRODY_ASLEEP;

// Per-instance material tweaks (copies: figures.js and Part 1 stay exactly as they were).
export function matteHair(fig, { roughness = 0.45, clearcoat = 0.1 } = {}) {
  const head = fig.userData.rig.head;
  let m2 = null;
  head.traverse((o) => {
    if (!o.isMesh || o.name === 'FACE' || !o.material || !o.material.color || o.material.color.getHex() !== 0x141414) return;
    if (!m2) { m2 = o.material.clone(); m2.roughness = roughness; m2.clearcoat = clearcoat; m2.clearcoatRoughness = 0.5; }
    o.material = m2;
  });
  return fig;
}
export function sockAlbedo(fig, k = 0.55) {
  let m2 = null;
  fig.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.color || o.material.color.getHex() !== 0xf2f2f2) return;
    if (!m2) { m2 = o.material.clone(); m2.color.multiplyScalar(k); m2.roughness = Math.max(m2.roughness ?? 0.5, 0.85); if ('clearcoat' in m2) m2.clearcoat = 0; } // cloth: matte
    o.material = m2;
  });
  return fig;
}

// Sitting on the hall floor with the back to the coat-hook wall (the hallway's left wall, x -3.6), facing +x (the
// open closet). Legs straight out (toy sit). lean > 0 tips the torso back (keep it small: the head is against the wall).
export function seatOnHallFloor(fig, who = 'milo', { lean = 0, spot = null } = {}) {
  const s = spot || FLOOR_SPOTS[who];
  sitOnFloor(fig, { lean });
  fig.position.x = s.x; fig.position.z = s.z; fig.rotation.set(0, s.rotY, 0);
  fig.updateMatrixWorld(true);
  return fig;
}

const _q0 = new THREE.Quaternion();
// Both block hands clamped over the lower face, side by side, the eyes clear above them. The rigid arms (hand centre
// 1.91 from the shoulder pivot) can't press flat on the face, so: the head leans forward and down a hair into the
// hands, the shoulder pivots roll back a hair, the hands meet in the middle (overlapping slightly, same skin colour).
// Positions are in the figure's BODY frame (unscaled figure units; head centre y 4.655, mouth y ~4.42, eye bottoms
// ~4.57). k 0..1 blends from the arms' CURRENT pose (call after the base pose). Idempotent.
export function miloHandsOverMouth(milo, { k = 1, handX = 0.33, handY = 4.06, headFwd = 0.26, headDown = 0.07, pivotBack = 0.16, twist = Math.PI / 4, face = FACE_VARIANTS.miloScared } = {}) {
  const r = milo.userData.rig;
  const e = EASE.inOut(clamp01(k));
  if (!r.base) r.base = { head: r.head.position.clone(), armR: r.armR.position.clone(), armL: r.armL.position.clone() };
  r.head.position.copy(r.base.head).add(V(0, -headDown * e, headFwd * e));
  milo.updateMatrixWorld(true);
  const out = {};
  for (const [arm, sx] of [[r.armR, -1], [r.armL, 1]]) {
    const b = arm === r.armR ? r.base.armR : r.base.armL;
    _q0.copy(arm.quaternion);
    arm.position.copy(b).add(V(0, 0, -pivotBack * e));
    const len = (arm.userData.length || 2.1) - 0.19;
    const p = arm.position, dx = sx * handX - p.x, dy = handY - p.y;
    const hz = p.z + Math.sqrt(Math.max(0.01, len * len - dx * dx - dy * dy));
    const hl = V(sx * handX, handY, hz);
    const hw = r.body.localToWorld(hl.clone());
    aimLimb(arm, hw, twist * sx);
    const q1 = arm.quaternion.clone();
    arm.quaternion.slerpQuaternions(_q0, q1, e);
    arm.updateMatrixWorld(true);
    out[sx < 0 ? 'right' : 'left'] = hl;
  }
  if (face && k >= 0.5) setFace(milo, face);
  // gap between the hands' back faces and the face surface, in front of the mouth (body frame)
  const faceZ = r.head.position.z + 0.62;
  out.gap = Math.max(0, out.right.z - 0.39 - faceZ);
  return out;
}

// Brody asleep on his back on the couch seat, his head on the folded throw on the couch's left arm (the end nearest
// Milo's bedroom door), legs along the seat toward the right arm, rolled a little toward the room. His right arm (the
// wristband) lies along the couch back, the left hangs loose over the seat's front (lazyArm lifts it: B16).
// sit 0..1 sits him up (B18): the torso swings up about the hips and the roll goes. faceTo: a world point the face turns
// toward (default: the hall mouth, high). The couch is COUCH unless `couch` (a placed makeCouch2 group) is given.
export function brodyAsleepPose(brody, { couch = null, hipX = null, incline = 0.3, roll = -0.2, faceTo = null, lazyArm = 0, sit = 0, face = true } = {}) {
  const r = brody.userData.rig;
  const cpos = couch ? couch.position : COUCH.pos;
  const sk = EASE.inOut(clamp01(sit));
  const lean = lerp(Math.PI / 2 - incline, 0.08, sk);
  sitOnFloor(brody, { lean });
  brody.position.set(0, 0, 0);
  const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), roll * (1 - sk)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2));
  brody.quaternion.copy(q);
  // arms: right (+z side, toward the couch back) along the side, tucked in; left loose toward the seat's front edge
  pose(brody, sk);
  function pose(b, s) {
    r.armR.rotation.set(lerp(-0.25, -0.1, s), 0, lerp(0.18, 0.05, s));
    const lift = EASE.inOut(clamp01(lazyArm));
    r.armL.rotation.set(lerp(-0.12, -0.2, s) - 1.25 * lift, 0, lerp(0.38, 0.08, s) - 0.2 * lift);
    r.legL.rotation.z = 0.05; r.legR.rotation.z = -0.04;
  }
  brody.updateMatrixWorld(true);
  // place: the hips over the seat (z = the cushion centre), the legs' underside on the cushion top (y 2.5)
  const hipW = r.legL.getWorldPosition(V(0, 0, 0)).add(r.legR.getWorldPosition(V(0, 0, 0))).multiplyScalar(0.5);
  const hx = hipX ?? (cpos.x - 0.55);
  const legHalf = 0.5 * brody.scale.y;
  brody.position.set(hx - hipW.x, COUCH.seatTopY + legHalf - hipW.y + 0.01, (cpos.z - 0.45) - hipW.z);
  brody.updateMatrixWorld(true);
  // head toward faceTo (limited), in the head's parent (body) frame
  const ft = faceTo || V(-1.5, 7.5, -2.0);
  const hp = r.head.getWorldPosition(V(0, 0, 0));
  const local = r.body.worldToLocal(ft.clone()).sub(r.body.worldToLocal(hp.clone()));
  const yaw = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -1.1, 1.1);
  const pitch = THREE.MathUtils.clamp(-Math.atan2(local.y, Math.hypot(local.x, local.z)), -0.5, 0.35);
  r.head.rotation.set(pitch, yaw, 0);
  brody.updateMatrixWorld(true);
  // face: true = eyes shut while sit < 0.5; or pass the state's brodyFace ('asleep' | 'awake'); false leaves it
  if (face) setFace(brody, (face === 'asleep' || (face === true && sk < 0.5)) ? BRODY_ASLEEP : FACE_VARIANTS.brody);
  return brody;
}

// Brody standing at Milo's bedroom door, his RIGHT hand (the orange wristband) closed on the knob. grip: where the
// hand centre goes. Default: Part 1 S20's cheat: the block hand closes on the knob's hinge-side half (centre 0.5 toward
// the hinge, 0.12 proud), so the brass peeks out on the hand's latch side; scale the knob ~1.5x (S20 used 1.8x) so it
// reads around the hand.
// turn: the wrist's twist about the forearm (0 = just closed on it; ~0.4 = a quarter of a knob turn, B20).
export function brodyHandOnKnob(brody, { knob = BEDROOM_KNOB, turn = 0, twist = -0.35, grip = null, yaw = -0.15 } = {}) {
  const r = brody.userData.rig;
  if (!r.wrist) r.wrist = splitWrist(r.armR, -0.6);
  brody.rotation.set(0, Math.PI + yaw, 0);           // facing the door (-z), turned a hair toward the knob side
  r.body.rotation.set(0.04, 0, 0); r.body.position.set(0, 0, 0);
  r.legL.rotation.set(0.05, 0, 0); r.legR.rotation.set(-0.05, 0, 0);
  r.armL.rotation.set(0.05, 0, -0.06);
  r.head.rotation.set(0.12, 0.08, 0);
  r.wrist.rotation.set(0, 0, 0);
  const g = grip || knob.clone().add(V(-0.5, 0.0, 0.12));
  if (brody.position.lengthSq() < 1e-6) brody.position.set(knob.x - 1.4, 0, knob.z + 2.0);
  reachTo(brody, r.armR, g, { twist });
  r.wrist.rotation.set(0, -turn, 0);
  brody.updateMatrixWorld(true);
  return { wrist: r.wrist, grip: g, hand: handPos(r.armR) };
}

// ============================================================================================ the 'dark' ambient
let _darkEnv = null;
function darkEnvTexture(renderer) {
  if (_darkEnv) return _darkEnv;
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x05080f, side: THREE.BackSide })));
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7090d0).multiplyScalar(0.9), side: THREE.DoubleSide }));
  panel.position.set(-8, 10, 12); panel.lookAt(0, 0, 0); env.add(panel); // a soft cold sheen high on the room side; no warm practical
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x07060a, side: THREE.DoubleSide }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -12; env.add(fl);
  _darkEnv = new THREE.PMREMGenerator(renderer).fromScene(env, 0.04).texture;
  return _darkEnv;
}
export function darkAmbient(renderer, scene, { camera = null, at = null, fill = 1.0, fillSize = [16, 11], hemi = 0.24, rim = 0, rimFrom = null, rimAt = null, env = 0.12, brass = 3.0, gleam = 0.45,
  bg = 0x02040a, fog = 0.012, fogColor = 0x03050c } = {}) {
  scene.background = new THREE.Color(bg);
  scene.fog = fog ? new THREE.FogExp2(fogColor, fog) : null;
  const h = new THREE.HemisphereLight(0x1d2d52, 0x0a0705, hemi); scene.add(h);
  const envTex = darkEnvTexture(renderer);
  scene.environment = envTex; scene.environmentIntensity = env;
  let f = null;
  if (fill > 0) { // a big soft cold area light from the camera side, above it: invisible, no hotspot, no shadow
    const tgt = at || V(0, 3, -6);
    const from = camera ? camera.position.clone().add(V(0, 2.2, 0)).addScaledVector(camera.position.clone().sub(tgt).setY(0).normalize(), 1.5) : V(-2, 8, 8);
    f = new THREE.RectAreaLight(0x5a6c9e, fill, fillSize[0], fillSize[1]); f.position.copy(from); f.lookAt(tgt); scene.add(f);
  }
  let rl = null;
  if (rim > 0 && rimFrom && rimAt) { rl = new THREE.SpotLight(0x8aa8e8, rim, 16, 0.5, 0.95, 1.5); rl.position.copy(rimFrom); rl.target.position.copy(rimAt); scene.add(rl, rl.target); }
  function finish(root = scene) {
    metalEnv(root, envTex, brass);
    root.traverse((o) => { if (o.name === 'PEEPHOLE' || o.name === 'PEEPHOLE_DOOR') peepholeGleam(o, gleam); });
  }
  return { hemi: h, fill: f, rim: rl, env: envTex, finish };
}
