// Part 4 ("Never Dark", story v2 as approved 2026-12-06: 18 beats B01-B18, 15 setups S01-S15): the shared set states,
// the new LAUNDROMAT set and its shadowless look, the street backdrops, the dark building corridor, the light states and
// the shadow helpers. Local three.js storyboard renders only (not AI output). ADDITIVE: every other lib (set.js,
// materials.js, figures.js, ep02v2-set.js, ep03-set.js, ep03-anim-g6.js, ep03-guest-pose.js) and Part 3's scene modules
// (scenes/ep03/S19.js, S11-S20-lib.js) are imported READ-ONLY; nothing they build changes, so Parts 1-3 render as before.
// lib/ep03-guest-pose.js is imported, never edited: every lit whole-figure shot poses the monster with its freeze pose.
//
// UNITS / AXES: as Part 3 (ep03-set.js header). A standard figure is 5.25 tall. In the APARTMENT, looking from the living
// room at the hall mouth = looking toward -z; +x is the right wall (Brody's door), -x the left wall (the window, west,
// onto the street). The LAUNDROMAT is its own world (it never shares a scene with the apartment): its front wall (the
// glass door and the wide window) is at z 0 and faces +z, across the street toward the apartment building; walking in
// you look toward -z; the washers are on the LEFT wall (-x), the dryers on the RIGHT wall (+x); the back wall is at z -22.
//
// ============================================================================================ API
// STATE (one table, keyed by beat; usable per setup)
//   BEATS_P4: [{ id, t0, t1, shots, segments }] (times mirror ep04/beats.json at this build: step 2's measured times,
//     with question 13's rewordings; setBeatTimesP4(beatsJson.beats) re-syncs from the real file, setWordsP4(wordTimes)
//     re-syncs the word anchors, shape { B03: { His: 2.694, hand: 4.061 }, ... } (local seconds; the defaults are the
//     measured word starts in step 2's audio/word_times.json)).
//   SETUPS_P4[Sxx] -> { beats, place, light, what }.
//   EP04_STATE[Bxx] -> the beat's state (frozen) at the beat's START plus its timed events (local seconds or word anchors).
//   p4State(id, t, { q14 }) -> a plain copy with every TIME-RESOLVED field filled in (FIELDS below).
//   p4StateAt(T) -> p4State for episode time T (adds .beat, .t).
//   setupStateP4(sid, { beat, t }) -> p4State(beat ?? the setup's first beat, t) + { setup, setupInfo, segmentSetup }.
//   A shot module asks:  const s = setupStateP4('S05', { beat: 'B08', t });
//     apartment shots:  const apt = makeApartmentP4(s); scene.add(apt);  (or apt.userData.applyP4(s) per frame)
//                       const L = lightStateP4(renderer, scene, apt, s.light, { camera, guest, brody, raise: s.raiseK, dim: s.dimK, ... });
//                       const guest = makeFrozenGuest(scene);   // Part 3's freeze pose, unchanged (ep03-guest-pose.js)
//                       const brody = makeBrodyAtFreeze(scene); setBrodyTurnP4(brody, s.turnK);   // B01-B03
//     laundromat shots: const L4 = makeLaundromat(s); scene.add(L4); ... lightStateP4(renderer, scene, L4, 'laundromat', { ... })
//     then pose the figures from s.milo / s.brody, call L.finish() last (it patches the materials: light edge, brass).
// FIELDS (time-resolved): clock, place ('apartment' | 'corridor' | 'laundromat' | 'sidewalk' | 'black'), light (the
//   light-state name below), raiseK (0 the held beam at Milo's chest .. 1 raised over his head), dimK (0 .. 1: yellowed
//   and dimmer), propK (B08: 0 in his hands above the TV .. 1 standing on the TV), frozen (it is lit: it may not move),
//   guest ('frozen' | 'free-unseen'), guestOnScreenOK (false from 0:30.43, the cut on 'One': nothing of it on screen), turnK (Brody's
//   continued turn, 0 = Part 3's freeze .. 1 = the edge of what the held beam allows), brody / milo (pose labels),
//   flashlight ('hand' | 'raised' | 'propping' | 'tv' | 'tv-dead'), flashlightOn, phones ('table' | 'gone' | 'outlet'),
//   basket ('none' | 'hip' | 'chair'), frontDoorOpen (rad, inward), laundromatDoorOpen (rad, outward), bell (0..1 swing),
//   dryer ('tumble' | 'stopped'), dryerAngle (rad: dryerAngleAt), aptWindow ('lit' | 'dark': S12's far window), slide
//   ('none' | 'edge'), black (B16's 1.0 s of black), segment (the setup on screen at t), words, note.
//   OPEN CHOICES, DECIDED (the creator, 2026-12-06: "Just do what you think is best": every question its default):
//   OPEN_P4.q13 'reworded' (the voiced lines in LINES_P4; 'as-written' kept for reference; no picture change),
//   OPEN_P4.q14 'tumble' (the dryer keeps tumbling under the voice; 'stop' was the as-written side), OPEN_P4.q15
//   '5:21 AM' (the step-5 overlay only; NEVER baked into a frame; '3:47 AM' was the as-written side).
//   setOpenP4({ q14: 'stop' }) still flips them for a comparison render.
//
// THE APARTMENT (Part 3's end state carried on)
//   makeApartmentP4(stateOrBeat = 'B01', extra) -> THREE.Group: makeApartmentP3 in Part 3's freeze state (B19: the blind
//     ripped off on the floor, Brody's door open with its brass peephole, the cracked-open remote, the dead phones on the
//     coffee table, the tipped chair (fallenChair), the power out), plus Part 4's changes, all driven by applyP4(s):
//       - the bare WINDOW is a real opening now (cut in the left wall, a faint glass pane) onto STREET_VIEW_APT (S06): a
//         flat far backdrop, black but for the laundromat's wide white glow at street level, small and far;
//       - the FRONT DOOR is a real opening with the leaf on a hinge (opens INWARD, into the entry hall; setFrontDoor(rad));
//         the building CORRIDOR behind it is Part 1's group with its light dead (housing gray, no glow, no strip under
//         the door), closed in with side walls and a ceiling (S07);
//       - the old FLASHLIGHT prop on top of the TV (state flashlight 'tv' / 'tv-dead'; in Milo's hands the shot places
//         its own makeFlashlightP3 copy, as Part 3 did);
//       - the PHONES and their charging cables leave the coffee table from B08 (phones 'gone'; the power strip stays);
//       - the LAUNDRY BASKET (makeLaundryBasket) for B07-B08 (basket 'hip': the shot hangs it with basketOnHip);
//       - the right-wall picture (z 9.0) stays down, as S19 took it down for Part 3's freeze.
//     userData (all of makeApartmentP3's, plus): frontDoor { hinge, leaf, setOpen(rad) }, corridor, corridorWild(on) (S07's
//     wild wall: hides the corridor's back wall), windowView, glass,
//       flashlightTV, basket, applyP4(s).
//   FLASHLIGHT_TV / tvFlashlightPose() -> where the flashlight stands on the TV top, aimed at its doorway (see COORDS_P4).
//   makeLaundryBasket() / basketOnHip(brody, basket) -> the plain plastic basket heaped with clothes; on his left hip.
//
// THE MONSTER AND BRODY AT THE FREEZE (S01 continuity with Part 3's last frame)
//   FREEZE_EPT: Part 3's freeze frame (episode f2452 = S19-end), the time poseGuest is called with.
//   makeFrozenGuest(scene, { colourLock = true }) -> makeGuestP3 posed with ep03-guest-pose.js poseGuest(guest, FREEZE_EPT):
//     Part 3's freeze pose, unchanged, feet on Brody's threshold. Every lit whole-figure shot of Part 4 uses it (S01, S02,
//     S04, S05, REF-propped-beam). colourLock: lockGuestColoursP4 (GUEST_LOCK_P4), the bible's colours under any light:
//     putty #9a9a94 head and hands (saturation <= 0.35 under the warm beam), a navy blazer (hue 215-240).
//   makeBrodyAtFreeze(scene, { turnK, dip, lean }) -> Brody exactly as S19-end: BRODY_SPOT / BRODY_YAW, hands over his
//     mouth, STEP 6's tucked right elbow (S19.js brodyTuckR(TUCK_R)), the matte beanie ribs, and the S19c turn at the
//     freeze (TURN.end); then setBrodyTurnP4.
//   setBrodyTurnP4(brody, k, { dip, lean }) -> Brody keeps turning toward his door past the freeze (k 0 = the freeze .. 1 =
//     TURN_P4.max): the waist twist of ep03-anim-g6.js setBrody (feet planted); dip adds to the hunch channel (his
//     shoulders and head down), lean rolls his body about the hips (leanBrodyP4, the soles stay planted). TURN_P4 holds
//     the turn's numbers; CREEP_P4 the B01 flinch and the B02 creep (p4State's dipP4 / leanP4).
//   forearmMeshes(guest, side) -> its arm's meshes above the wrist (S02 leaves them out of the key's shadow pass).
//
// LIGHT STATES (each has exactly ONE key; anything else is a sourceless render fill, a bounce or a cheat that never shows)
//   lightStateP4(renderer, scene, root, name, opts) -> { name, key, fill, ..., finish() }. Call finish() last.
//     'beam-held'     Part 3's freeze light, reproduced: the warm old-bulb beam from Milo's hands off frame left (S19.js
//                     BULB, aim, intensity 150, angle 0.55, penumbra 0.45, the cold rim on its blazer, the Brody-only cold
//                     fill, the beam's touch on its third fingertip). opts: guest, brody (both needed for the fill and the
//                     touch), camera.
//     'beam-raised'   the same beam from higher (B03): from = beamFromRaise(raise, to) (opts.raise 0..1; 1 = opts.to or
//                     BULB_RAISED, over Milo's head on his toes), the same aim (it stays on its fingers), so Brody's shadow
//                     drops below them. opts.to = SHADOW_P4.closeCheat in the closes with Milo off screen (S02, S04).
//     'beam-dim'      B05 on: yellowed (BEAM_DIM.color) and dimmer (x BEAM_DIM.k) by opts.dim (0..1); raised.
//     'beam-propped'  B08: from the flashlight on the TV top (or opts.from while Milo sets it down, beamFromProp(k)),
//                     dim colour, aimed at PROP_AIM with a wide spill (PROP_CONE), covering it head to feet (coneCovers: every
//                     vertex inside the 50 % core); nothing between them (beamCoverage: no set piece or person in the way for
//                     0.90 of its samples vs 0.81 for Part 3's held beam; the rest is its right arm inside Brody's casing and
//                     leaf, as in Part 3). Its own right arm and shoulder would shadow its head and body from the TV top, so it
//                     does not receive shadows in this state (the cheat, see the code; opts.selfShadow true turns it off).
//     'laundromat'    THE SHADOWLESS LOOK (see NOTES in series/.../ep04/look/NOTES.md): no light casts a shadow; a PMREM
//                     environment of the laundromat itself (a ceiling of glowing panels, white walls, a white floor) lights
//                     everything from every side, a white hemisphere (sky the ceiling, ground the floor bounce) gives the
//                     top-to-bottom form gradient, one soft shadowless directional from the ceiling gives the forms their
//                     modelling, and the glossy plastics mirror the panel grid (the 3D read). Outside the glass, the LIGHT
//                     EDGE: the sidewalk strip is lit flat to a clean edge (LAUND.sidewalk.edge) and everything past it is
//                     black (a material patch, lightEdgeMask; the far backdrops are exempt). opts: env, hemi, key, edge.
//     'street-night'  the black street (no streetlight, no moon). opts.where 'window' (S06, in the apartment: the key is
//                     the laundromat's far glow through the bare window, cold white, low; the room otherwise in the dark
//                     render fill) or 'sidewalk' (S15, at the laundromat: = the laundromat rig seen from outside: the strip
//                     lit flat to the clean edge, black beyond).
//     'corridor-dark' S07: Part 1's corridor, its light dead since Part 1: the only light is the warm spill out of the open
//                     front door (opts.open, rad) from the living room's propped beam far down the entry hall; + the faint
//                     cold render fill so the boys read.
//     'black'         nothing renders (B16's second of black).
//
// SHADOW HELPERS (S02 / S04: real cast shadows in every apartment state)
//   beamFromRaise(k, to = BULB_RAISED) -> the bulb on its path from BULB_HELD (k 0) to `to` (k 1): up first, then back
//     (an arm's arc).
//   shadowEdgeP4(from, brody, guest, apt, camera, W, H) -> { px, at, handGap3D, handShadowed, bodyShadowed }: the screen gap
//     (px at 1080 wide, 1 px steps, set only) between its lowest lit fingers and the top edge of Brody's shadow on the wall
//     beside his door (S19's measure), plus the 3D gap at the hand (> 0: lit).
//   wallShadowTop(from, brody, { z, wallX }) -> the 3D top of Brody's head shadow on the right wall at the fingertips' z
//     (y, world units) and the fingertips' own shadow height there: drop = tipShadowY - shadowTopY.
//   SHADOW_P4: the measured numbers for TURN_P4.max and BULB_RAISED (B02: the edge creeps toward them, never on them;
//     B03: it slides below them as the light rises), and the close-up cheat that makes the drop a full hand's width.
//   beamCoverage(from, guest, { set, people, n, skipNear, noCast }) -> { samples, lit, litShare, blockedBy: { set, people,
//     self }, parts, setHits, selfBy }: rays from the bulb to samples of every visible mesh of it (the propped beam check,
//     Notes for step 2 item 3). coneCovers(light, guest) -> { worstDeg, coneDeg, coreDeg, coreShare }: is it inside the cone.
//
// THE LAUNDROMAT
//   makeLaundromat(state) -> THREE.Group (LAUND coordinates): white tiled floor, white walls, a ceiling of square glowing
//     panels edge to edge (6 x 9), six front-loaders on the left wall and six dryers in three stacks of two on the right
//     wall, blank fronts, every round glass door propped open with the drum lit inside, EXCEPT the one running dryer
//     (RUNNING_DRYER: the top dryer of the back stack; its glass door shut, the lit drum and a few clothes tumbling: a
//     dryer can't run open; never pointed at); a long folding table from near the door to the back wall, two molded
//     plastic chairs; on the back wall at the table's end the outlet at table height, the small plain gray breaker box
//     beside it (present, never featured) and a plain blank sign panel (the 'OPEN 24 HOURS' overlay goes there); the glass
//     front door (push bar inside, a small brass bell, opens OUTWARD) and the wide window beside it; outside, the sidewalk
//     (lit strip to the clean edge), the curb, the black street, and the far backdrop STREET_VIEW_LAUND (S12: the
//     apartment building's dark front, one window faintly yellow, setAptWindow('lit' | 'dark')). No back door, no dark
//     corner, nobody else.
//     userData: door { hinge, leaf, setOpen(rad) }, bell { setSwing(k) }, table, chairs [milo, spare], outlet, breaker,
//       sign, washers[6], dryers[6] (each { group, door, drum }), setDryer(angle) (THE Q14 SWITCH: the running drum's
//       rotation; dryerAngleAt(T, q14) gives it per episode time), aptWindow, apply(state), spots (SPOTS_L).
//   dryerAngleAt(T, q14 = OPEN_P4.q14) -> the running drum's angle at episode time T: a steady tumble (DRYER.rps); with
//     q14 'stop' it stops dead in B15's lead (DRYER.stop), with 'tumble' it keeps going under the voice.
//   lightEdgeMask(root, opts) -> patches every material under root (the strip lit to the clean edge, black beyond);
//     lightStateP4('laundromat' / 'street-night' sidewalk).finish() calls it on the whole scene.
//
// POSES (look tests; the shot agents may reuse): sitOnSeat(fig, { x, z, yaw, seatY, lean, spread }) (toy sit: legs
//   straight out), brodyOnTable(brody, opts) (cross-legged reads as a toy sit, legs out in a V on the table top),
//   brodyFloorHand(brody, opts) (bent over, his RIGHT (wristband) hand palm-down over the floor, the green slide lifted).
//
// COORDINATES: COORDS_P4 (apartment) and LAUND / SPOTS_L (laundromat), listed below with every key object.
import * as THREE from 'three';
import { C, plastic, matte, rbox, shadowed, canvasTexture } from './materials.js';
import { LAYOUT } from './set.js';
import { EASE, remap, clamp01, lerp } from './anim-g4.js';
import {
  makeApartmentP3, p3State, lightState as lightStateP3, makeGuestP3, DOORS, doorPt, V, makeFlashlightP3, COORDS, WINDOW,
  COFFEE_TABLE, MILO_BEAM_SPOT, shadowGap, guestPointsP3, brodyHeadPoints, makeBrodyP3, brodyHandsOverMouth, standAt,
  guestFingertip, doorwayCheck,
} from './ep03-set.js';
import { poseGuest } from './ep03-guest-pose.js';
import { setBrody, brodyOnlyFill, beamTouch, fineShadowGap, TURN, STILL_FRAMES } from './ep03-anim-g6.js';
import { brodyTuckR, TUCK_R, BRODY_SPOT, BRODY_YAW, BULB, FILL, TIP_TOUCH, CAMERA as S19_CAMERA, CLOSE as S19_CLOSE } from '../scenes/ep03/S19.js';
import { fallenChair, mkCam } from '../scenes/ep03/S11-S20-lib.js';
import { darkAmbient, deadPhone } from './ep02v2-set.js';
import { brodyAt } from './ep03-anim-g6.js';

export { V, mkCam, DOORS, BRODY_SPOT, BRODY_YAW, S19_CAMERA, S19_CLOSE, TURN };
const L = LAYOUT, WALL_H = L.wallH;
const v3 = (a) => (Array.isArray(a) ? V(...a) : a.clone());
const clamp = THREE.MathUtils.clamp;

// ============================================================================================ open choices
// Decided (the creator, 2026-12-06: "Just do what you think is best"): every question takes its default, and these are
// the only sides in the voice track and the frames.
export const OPEN_P4 = { q13: 'reworded', q14: 'tumble', q15: '5:21 AM' };
export function setOpenP4(o = {}) { Object.assign(OPEN_P4, o); return { ...OPEN_P4 }; }
// Q13 (two rewordings, decided): the reworded lines are voiced; the as-written renders are kept aside, unused
// (ep04/audio/alternates/). 'alt' is the reworded line under its old key.
export const LINES_P4 = {
  B08: { reworded: "Light holds it, even when we're gone.", 'as-written': 'Light holds it, even with nobody here.', alt: "Light holds it, even when we're gone." },
  B14: { reworded: 'The plan: one second of dark, Brody as bait.', 'as-written': 'One second of dark, with Brody as bait.', alt: 'The plan: one second of dark, Brody as bait.' },
};

// ============================================================================================ apartment coordinates
// Part 3's freeze (S19-end): the monster's pose time, Brody's numbers, the beam.
export const FREEZE_EPT = STILL_FRAMES.end / 30;                 // f2452 (81.733 s): the freeze frame poseGuest is called with
export const BULB_HELD = v3(BULB);                               // (-5.4, 4.6, 5.45): the held beam at Milo's chest (S19, S20)
// The beam's aim (S19.js: Brody's B17 head centre lerped 0.35 toward its middle fingertip, 0.2 down), measured once from
// the freeze staging; Milo keeps it there (raised or dim) until he puts the flashlight down.
export const BEAM_AIM = V(5.6889, 5.3846, 8.7429);
// BULB_RAISED (B03, 'So I lift the light over my head'): Milo stays on his spot (MILO_BEAM_SPOT), up on his toes, the
// flashlight held high over his head with straight arms and pulled back toward him (the bulb about 1.1 above his hair).
// The numbers it gives (measured with shadowEdgeP4 / wallShadowTop on the S19 wide): see SHADOW_P4.
export const BULB_RAISED = V(-6.9, 7.15, 5.7);
// Measured on the S19 wide (REF-stills freeze-continuity, params turnK / raise / from / handSize; px at 1080 wide, the
// gap from its lowest lit fingers to the top edge of Brody's shadow; its left palm is 115 px across in that frame):
//   B02 (held beam): turnK 0 (the freeze) 20 px, 0.5 16 px, 1 (TURN_P4.max) 13 px; never on the hand (handShadowed 0),
//     its fingers lit (coverage 0.805 lit; the couch takes the right shin).
//   B03 (turnK 1): raise 0.5 67 px, raise 1 (BULB_RAISED) 72 px = 0.63 of a palm; wall drop 0.30 (0.14 at the freeze).
//     BULB_RAISED is Milo's full reach (straight arms over his head, up on his toes), so S03 (Milo in frame) uses it. A full hand's width needs the bulb about 1 unit higher than he can reach: closeCheat gives 114 px
//     (0.99 palm, drop 0.36, fingers lit). Use it only in the closes where Milo is off screen (S02, S04): opts.to.
export const SHADOW_P4 = {
  palmPx: 115,
  turn: { 0: 20, 0.5: 16, 1: 13 },
  raise: { 0.5: 67, 1: 72 },
  closeCheat: V(-6.2, 8.2, 5.6), closeCheatPx: 114,
};
export const BEAM_DIM = { color: 0xff9838, k: 0.58 };            // B05: yellowed, a touch dimmer, then steady (dimK 1)
export const BEAM_HELD = { color: 0xffb468, intensity: 150, angle: 0.55, penumbra: 0.45, fill: 0.1, hemi: 0.035 };
// The TV (set.js livingRoom): the stand x 5.35-6.95, z -3.3..0.9, top y 1.8; the flat TV on it x 6.0-6.2, y 2.0-4.4,
// z -3.1..0.7, screen to -x. The flashlight lies along the TV's top edge at its +z end, head toward Brody's doorway,
// tilted down onto it; the bulb at FLASHLIGHT_TV.bulb.
export const TV = { stand: { x: [5.35, 6.95], z: [-3.3, 0.9], top: 1.8 }, panel: { x: [6.0, 6.2], y: [2.0, 4.4], z: [-3.1, 0.7] } };
export const PROP_AIM = V(4.7, 3.3, 5.0);                        // where the propped beam is aimed: the minimax centre of the frozen figure seen from
                                                                 // the TV top (it stoops far out into the room: head x 1.3-3.2, feet x 6.6-7.5), every
                                                                 // vertex within 49.9 deg of this axis
export const PROP_CONE = { angle: 1.1, penumbra: 0.35 };          // a wide spill: >= 50 % of the beam out to 52 deg, so head to feet sit inside it
export const FLASHLIGHT_TV = { barrel: V(6.1, 4.58, 0.12), aim: PROP_AIM };
export const COORDS_P4 = {
  brodyDoor: { ...COORDS.brodyDoor, threshold: DOORS.brody.O.clone(), note: 'right wall x 7.0-7.35, opening z 4.7-7.7, open leaf hinged at z 4.7, brass peephole high on the leaf' },
  brodyFreezeSpot: v3(BRODY_SPOT), miloBeamSpot: MILO_BEAM_SPOT.clone(), bulbHeld: BULB_HELD.clone(), bulbRaised: BULB_RAISED.clone(),
  tv: TV, flashlightTV: FLASHLIGHT_TV, propAim: PROP_AIM,
  window: { ...WINDOW, opening: { z: [4.4, 8.4], y: [3.45, 6.95], wallX: [-12.35, -12.0] } },
  couch: COORDS.couch, coffeeTable: COFFEE_TABLE,
  frontDoor: { centre: V(0, 0, -13.84), opening: { x: [-1.9, 1.9], y: [0, 8.0], wallZ: [-14.35, -14.0] }, hinge: V(-1.9, 0, -13.84), opensInto: '+z (the entry hall)' },
  corridor: { floor: { x: [-12.35, 7.35], z: [-18.85, -14.35] }, backWallZ: -18.85, lampHouse: V(0, 9.1, -16.2), lampDead: true },
  hallMouth: { x: [-3.6, 3.6], z: -4.0 }, basketHip: 'left hip (basketOnHip)',
};

// ============================================================================================ beats + state
// Times: ep04/beats.json at this build (step 2's measured times with question 13's rewordings, runtime 80.72 s); setBeatTimesP4 re-syncs.
const TIMES = [[0, 1.73], [1.73, 4.56], [4.56, 9.46], [9.46, 12.04], [12.04, 16.45], [16.45, 21.61], [21.61, 26.34], [26.34, 31.97],
  [31.97, 36.43], [36.43, 42.47], [42.47, 46.98], [46.98, 51.17], [51.17, 55.65], [55.65, 61.68], [61.68, 66.82], [66.82, 72],
  [72, 76.02], [76.02, 80.72]];
// segments: [at, setup] where `at` is local seconds or a word anchor (resolved through WORDS_P4)
const SEGS = [[[0, 'S01']], [[0, 'S02']], [[0, 'S03'], ['His', 'S02']], [[0, 'S04']], [[0, 'S03'], ['Then', 'S05']], [[0, 'S01'], ['So', 'S06']],
  [[0, 'S06']], [[0, 'S05'], ['One', 'S07']], [[0, 'S08'], ['Bro', 'S09']], [[0, 'S10'], ['Last', 'S11']], [[0, 'S12']], [[0, 'S13']],
  [[0, 'S09'], ['If', 'S14']], [[0, 'S11'], ['It', 'S14']], [[0, 'S08'], ['Thats', 'S11']], [[0, 'S08'], [4.18, 'BLACK']], [[0, 'S15']], [[0, 'S15']]];
// WORDS_P4: local word times (s): step 2's measured word starts (audio/word_times.json, the start of each anchor
// word minus its beat's start), as the cuts in audio/timing.json; setWordsP4 re-syncs them. Every timed event below
// is anchored to one of these.
export const WORDS_P4 = {
  B03: { His: 2.694, hand: 4.061 }, B04: { room: 1.77 }, B05: { maybe: 2.44, Then: 3.401 }, B06: { So: 3.14 },
  B07: { Ill: 3.298, laundry: 3.68 }, B08: { One: 4.089 }, B09: { Bro: 2.33 },
  B10: { delivered: 1.1, Last: 2.117, Forty: 4.028, here: 5.211 }, B11: { dark: 2.06, free: 3.59 },
  B13: { If: 1.85 }, B14: { Brody: 1.895, It: 3.219, back: 5.32 }, B15: { Thats: 4.129 }, B16: { walk: 3.04 },
  B17: { gone: 3.28 },
};
export function setWordsP4(words = {}) { for (const [b, w] of Object.entries(words)) WORDS_P4[b] = { ...(WORDS_P4[b] || {}), ...w }; rebuildTable(); }
const ID = (i) => `B${String(i + 1).padStart(2, '0')}`;
export const BEATS_P4 = TIMES.map(([t0, t1], i) => ({ id: ID(i), t0, t1, shots: [...new Set(SEGS[i].map((s) => s[1]).filter((s) => s !== 'BLACK'))], segments: SEGS[i] }));
export const ON_SCREEN_LIMIT_P4 = 30.429;  // the cut on 'One' (measured; the outline's 0:30.40): nothing of it on screen after it

export const SETUPS_P4 = {
  S01: { beats: ['B01', 'B06'], place: 'apartment', light: 'beam-held', what: "Brody's doorway, wide and front-on (Part 3's S19 wide): Brody turning in the beam, it stooped in his doorway behind him (B01); it alone, reaching into the empty air (B06, beam-dim)" },
  S02: { beats: ['B02', 'B03'], place: 'apartment', light: 'beam-held', what: "the close (S19's close lens): its lit fingers and the top edge of Brody's shadow on the wall beside his door, creeping toward them (B02), sliding below them as the light rises (B03, beam-raised)" },
  S03: { beats: ['B03', 'B05'], place: 'apartment', light: 'beam-held', what: "Milo behind the flashlight (Part 3's S20): he lifts it over his head (B03, beam-raised); it yellows and dims (B05, beam-dim)" },
  S04: { beats: ['B04'], place: 'apartment', light: 'beam-raised', what: 'side-on in the raised beam: Brody turned to face it under its frozen hand (>= 20 px gap), his shadow low on the wall; the thumb jab; he ducks out' },
  S05: { beats: ['B05', 'B08'], place: 'apartment', light: 'beam-dim', what: 'wide across the living room from the kitchen side: Brody by the couch, it far right in its doorway (B05); Milo stands the flashlight on the TV, the beam on it head to feet (B08, beam-propped)' },
  S06: { beats: ['B06', 'B07'], place: 'apartment', light: 'street-night', what: "the bare window from inside: the black street, the laundromat's wide white glow small and far; Brody steps in with the basket (B07)" },
  S07: { beats: ['B08'], place: 'corridor', light: 'corridor-dark', what: 'the front door from the dark building corridor: it opens inward, the boys back out, the living room glowing far down the entry hall; Milo pulls it shut' },
  S08: { beats: ['B09', 'B15', 'B16'], place: 'laundromat', light: 'laundromat', what: 'the glass door from inside, low three-quarter: push bar, bell, the lit strip, the black street (B09 arrival, B15 the empty strip, B16 Brody out)' },
  S09: { beats: ['B09', 'B13'], place: 'laundromat', light: 'laundromat', what: "close on the white floor: Brody's hand and lifted slide, no shadow (B09); Milo's sneakers, no shadow (B13)" },
  S10: { beats: ['B10'], place: 'laundromat', light: 'laundromat', what: "close on the outlet at the table's end, table height: the two plain black phones charging (PHONE lock)" },
  S11: { beats: ['B10', 'B14', 'B15'], place: 'laundromat', light: 'laundromat', what: 'two-shot at the folding table from the front: Milo in a chair, Brody cross-legged on the table, the lit drums behind, the breaker box on the back wall' },
  S12: { beats: ['B11'], place: 'laundromat', light: 'laundromat', what: "through the front window (Milo's palm on the glass at the edge): the building's dark front, one window faintly yellow, then black" },
  S13: { beats: ['B12'], place: 'laundromat', light: 'laundromat', what: 'high wide from a top back corner: the floor, the drums, the table, Milo in the middle, Brody at the table, the door and the black street at frame top' },
  S14: { beats: ['B13', 'B14'], place: 'laundromat', light: 'laundromat', what: 'Milo close, low angle, looking up at the ceiling panels, lit flat from everywhere; a slow push-in' },
  S15: { beats: ['B17', 'B18'], place: 'sidewalk', light: 'street-night', what: 'low on the sidewalk along the light edge: the glass door swinging at frame left, the white pool, the clean edge, black beyond, one green slide on its side on the line (the freeze)' },
};

const APT = { place: 'apartment', clock: '5:59 PM', guest: 'frozen', flashlight: 'hand', flashlightOn: true, phones: 'table', basket: 'none',
  frontDoorOpen: 0, raiseK: 0, dimK: 0, propK: 0, turnK: 0, milo: 'beam', brody: 'turning', dryer: 'tumble', aptWindow: 'lit', slide: 'none' };
const LAU = { place: 'laundromat', light: 'laundromat', guest: 'free-unseen', flashlight: 'tv', flashlightOn: true, phones: 'outlet', basket: 'chair',
  frontDoorOpen: 0, raiseK: 1, dimK: 1, propK: 1, laundromatDoorOpen: 0, dryer: 'tumble', aptWindow: 'lit', slide: 'none' };
const PER = {
  B01: { ...APT, light: 'beam-held', turn: [0, 0.35], note: "S01: Part 3's freeze frame, then Brody flinches down and away as he starts to turn: the gap under its fingers opens, his shadow's top drops away from them" },
  B02: { ...APT, light: 'beam-held', turn: [0.35, 0.7], note: "S02 (the close): he straightens into the turn and the top edge of his head shadow climbs the pale wall from well under its fingers to just short of them (169 -> 61 px), never onto them; nothing of it moves" },
  B03: { ...APT, light: 'beam-raised', turn: [0.7, 0.8], raise: [0.3, 'hand'], milo: 'raising',
    note: "S03: Milo lifts the flashlight over his head (the flare climbs); cut on 'His' to S02: the shadow slides down below its fingers as the light rises, a hand's width under them by 'hand'; the beam never leaves them" },
  B04: { ...APT, light: 'beam-raised', raiseK: 1, turnK: 1, milo: 'raised', brody: 'facesIt', thumb: 'room', duck: [-0.5, 0],
    note: "S04 side-on: Brody has finished the turn under its frozen hand (>= 20 px gap), looks up; thumb jab on 'room'; ducks out in the last 0.5 s without touching it" },
  B05: { ...APT, light: 'beam-dim', raiseK: 1, dim: [0.3, 1.3], milo: 'raised', brody: 'byCouch',
    note: "S03: the flare yellows and dims a touch, then steadies; cut on 'Then' to S05: Brody by the couch, thumb to the front door; it far right in the beam" },
  B06: { ...APT, light: 'beam-dim', raiseK: 1, dimK: 1, milo: 'raised', brody: 'offscreen',
    note: "S01: it alone in the beam, reaching into the empty air; cut on 'So' to S06 (light 'street-night' at the window)" },
  B07: { ...APT, light: 'street-night', raiseK: 1, dimK: 1, milo: 'raised', brody: 'window', basket: 'hip', enter: 'Ill', punchIn: 'laundry',
    note: "S06: the far white glow; on 'I'll' Brody steps in at frame left with the basket on his hip; snap punch-in to 120% on 'laundry'" },
  B08: { ...APT, light: 'beam-propped', raiseK: 1, dimK: 1, prop: [0.3, 1.6], milo: 'propping', brody: 'hallMouth', basket: 'hip', phones: 'gone', flashlight: 'propping',
    frontDoor: ['One', 1.05, 1.25], clockAtCut: ['One', '6:02 PM'],
    note: "S05: Milo stands the flashlight on the TV (both hands, never letting the beam leave it), backs away; it frozen in the beam head to feet; cut on 'One' to S07 (corridor-dark): the door opens inward, the boys back out, Milo pulls it shut in the tail" },
  B09: { ...LAU, clock: '6:03 PM', laundromatDoor: [0, 0.6], bellAt: 0.05, milo: 'entering', brody: 'entering', basket: 'hip',
    note: "S08: in the 0.6 s lead the door swings open (bell) and the boys step in; cut on 'Bro.' to S09: Brody's hand over the floor, the slide lifted, no shadow" },
  B10: { ...LAU, clock: '6:03 PM', clockTo: '6:19 PM', clockSpin: [0, 0.5], milo: 'chair', brody: 'table', stamp: 'q15',
    note: "S10: the outlet, the two phones plugged in, screens dark; the clock spins 6:03 -> 6:19 in the lead; screens light; the notification is the step-5 overlay (stamp OPEN_P4.q15); cut on 'Last' to S11" },
  B11: { ...LAU, clock: '6:21 PM', milo: 'window', brody: 'table', windowOut: 'dark', flashlight: 'tv-dead',
    note: "S12: their window across the street glows faintly yellow; on 'dark' it goes out: one cut, no flicker; 'It's free.' over the dark building" },
  B12: { ...LAU, clock: '6:21 PM', aptWindow: 'dark', flashlight: 'tv-dead', milo: 'middle', brody: 'table', note: 'S13 high wide: the 1.0 s wait, nothing happens; a slow push-in' },
  B13: { ...LAU, clock: '6:21 PM', aptWindow: 'dark', flashlight: 'tv-dead', milo: 'feet', brody: 'table', note: "S09: Milo's sneakers, no shadow; cut on 'If' to S14 (Milo looking up at the panels)" },
  B14: { ...LAU, clock: '6:21 PM', aptWindow: 'dark', flashlight: 'tv-dead', milo: 'chair', brody: 'table', note: "S11: Milo's slow head turn to Brody; cut on 'It' to S14: eyes on the panels. Nothing in the room changes" },
  B15: { ...LAU, clock: '6:22 PM', aptWindow: 'dark', flashlight: 'tv-dead', milo: 'chair', brody: 'table', dryerStop: [0, 0.5], springUp: 'Thats',
    note: "S08: (q14 'stop') the running dryer stops dead in the lead, sound only; the empty lit strip, the voice from the dark; cut on 'That's' to S11: Brody springs up, the phone drops on the table still plugged in" },
  B16: { ...LAU, clock: '6:22 PM', aptWindow: 'dark', flashlight: 'tv-dead', milo: 'door', brody: 'walkOut', laundromatDoor: [0, 0.35], bellAt: 0.05, black: 4.18,
    note: "S08: the door bangs open (bell), Brody out on the lit strip walking to the edge, his back to us; on 'walk' Milo's arm shoots in for the door; his front foot crosses the edge: hard cut to black (4.18), 1.0 s of black" },
  B17: { ...LAU, place: 'sidewalk', light: 'street-night', clock: '6:23 PM', aptWindow: 'dark', flashlight: 'tv-dead', milo: 'offscreen', brody: 'gone', slide: 'edge',
    laundromatDoor: 'settle', note: 'S15: the scare peak; the white pool, the clean edge, one green slide on its side on the line, the door at frame left settling shut; nothing in the dark' },
  B18: { ...LAU, place: 'sidewalk', light: 'street-night', clock: '6:23 PM', aptWindow: 'dark', flashlight: 'tv-dead', milo: 'offscreen', brody: 'gone', slide: 'edge',
    laundromatDoorOpen: 0, freeze: true, note: "freeze on S15's last frame (red flash), the CTA" },
};
export const EP04_STATE = {};
function rebuildTable() {
  for (const b of BEATS_P4) EP04_STATE[b.id] = Object.freeze({ id: b.id, t0: b.t0, t1: b.t1, shots: b.shots.slice(), segments: b.segments.map((s) => s.slice()), words: { ...(WORDS_P4[b.id] || {}) }, ...PER[b.id] });
}
rebuildTable();
export function setBeatTimesP4(beats) {
  for (const b of beats) {
    const o = BEATS_P4.find((x) => x.id === b.id); if (!o) continue;
    o.t0 = b.start ?? b.t0; o.t1 = b.end ?? b.t1;
    if (b.segments) o.segments = b.segments.map((s) => (Array.isArray(s) ? s.slice() : [typeof s.at === 'string' ? s.at.replace(/[^A-Za-z]/g, '') : s.at, s.setup]));
    o.shots = [...new Set(o.segments.map((s) => s[1]).filter((s) => s !== 'BLACK'))];
  }
  rebuildTable();
}
const at = (id, a) => (typeof a === 'number' ? a : (WORDS_P4[id] || {})[a] ?? 0);
const rampK = (t, [a, b], ease = EASE.inOut) => ease(remap(t, a, b));
// The running dryer (Q14): a steady tumble at DRYER.rps; with q14 'stop' it stops dead in B15's lead (over DRYER.stop s).
export const DRYER = { rps: 0.8, stop: 0.12 };
export function dryerAngleAt(T, q14 = OPEN_P4.q14) {
  const w = 2 * Math.PI * DRYER.rps, b15 = BEATS_P4[14];
  if (q14 !== 'stop') return w * T;
  const ts = b15.t0 + 0.25;                       // the stop, inside B15's 0.5 s lead, before the voice
  if (T <= ts) return w * T;
  const d = Math.min(T - ts, DRYER.stop);          // a dead stop: decelerates over 0.12 s
  return w * ts + w * (d - d * d / (2 * DRYER.stop));
}
// Review fix (B01-B02): the creep is Brody's own move. B01: the flinch, reached `flinch` s in: his shoulders drop from
// Part 3's fear shrug to his rest height (dipLow, the hunch channel) and he recoils sideways, away from his door (leanLow
// rad about the hips): the gap under its fingers opens and his shadow's top drops away from them. B02: as he turns he
// straightens and leans back (dipEnd, leanEnd, eased over the beat): the top of his head shadow climbs the wall toward
// its fingers (S02's close, measured: 169 px under the nearest lit fingertip at B02's start, 61 px at its end; his beanie
// 132 -> 75 px under its fingers; at the S19 wide, S01-end: the edge 94 px under them, the beanie 74 px, 76 px by 0.3 s).
// B03 holds the end pose.
export const CREEP_P4 = { dipLow: -0.15, leanLow: -0.16, flinch: 0.3, dipEnd: -0.09, leanEnd: -0.02 };
export function p4State(id, localT = 0, { q14 = OPEN_P4.q14 } = {}) {
  const s0 = EP04_STATE[id];
  if (!s0) throw new Error(`p4State: unknown beat ${id}`);
  const s = { ...s0, beat: id, t: localT, q14 };
  const t = localT, T = s0.t0 + t, dur = s0.t1 - s0.t0;
  const seg = s0.segments.filter(([a]) => t >= at(id, a)).pop();
  s.segment = seg ? seg[1] : s0.segments[0][1];
  if (s0.turn) s.turnK = lerp(s0.turn[0], s0.turn[1], EASE.inOut(remap(t, 0, dur)));
  if (s0.raise) s.raiseK = rampK(t, [at(id, s0.raise[0]), at(id, s0.raise[1])]);
  if (s0.dim) s.dimK = rampK(t, s0.dim, EASE.out);
  if (s0.prop) s.propK = rampK(t, s0.prop);
  if (id === 'B08') {
    if (t >= s0.prop[1]) s.flashlight = 'tv';
    const one = at(id, 'One');
    if (t >= one) { s.place = 'corridor'; s.light = 'corridor-dark'; s.clock = '6:02 PM'; s.milo = 'backingOut'; s.brody = 'backingOut';
      // the door: open inward as the cut lands, held while they back out, pulled shut in the tail (0.6 s)
      const shut0 = dur - 0.6;
      s.frontDoorOpen = t < shut0 ? s0.frontDoor[1] : s0.frontDoor[1] * (1 - EASE.inOut(remap(t, shut0, dur - 0.05)));
    }
  }
  if (s0.laundromatDoor) {
    if (s0.laundromatDoor === 'settle') s.laundromatDoorOpen = 0.35 * Math.exp(-1.2 * t) * Math.cos(2.2 * t) ** 2;   // swinging, slowing (B17)
    else { const [a, b] = s0.laundromatDoor; s.laundromatDoorOpen = 1.15 * EASE.out(remap(t, a, b)) * (id === 'B16' ? 1 - EASE.inOut(remap(t, at(id, 'walk') - 0.2, at(id, 'walk') + 0.6)) * 0.7 : 1); }
  }
  s.bell = s0.bellAt !== undefined ? Math.max(0, Math.exp(-3 * (t - s0.bellAt)) * Math.sin(18 * (t - s0.bellAt))) * (t >= s0.bellAt ? 1 : 0) : 0;
  if (s0.windowOut) s.aptWindow = t < at(id, s0.windowOut) ? 'lit' : 'dark';
  if (s0.clockSpin) s.clock = t < s0.clockSpin[1] ? 'spin' : s0.clockTo;
  // B01-B03: Brody's flinch down (B01, opens the gap under its fingers), then he straightens and leans into the turn
  // (B02: the top of his head shadow creeps up the wall toward its fingers), held through B03 (CREEP_P4)
  s.dipP4 = 0; s.leanP4 = 0;
  if (id === 'B01') { const e = EASE.out(remap(t, 0, CREEP_P4.flinch)); s.dipP4 = CREEP_P4.dipLow * e; s.leanP4 = CREEP_P4.leanLow * e; }
  else if (id === 'B02') { const e = EASE.inOut(remap(t, 0, dur)); s.dipP4 = lerp(CREEP_P4.dipLow, CREEP_P4.dipEnd, e); s.leanP4 = lerp(CREEP_P4.leanLow, CREEP_P4.leanEnd, e); }
  else if (id === 'B03') { s.dipP4 = CREEP_P4.dipEnd; s.leanP4 = CREEP_P4.leanEnd; }
  s.dryerAngle = dryerAngleAt(T, q14);
  s.dryer = q14 === 'stop' && T > BEATS_P4[14].t0 + 0.25 ? 'stopped' : 'tumble';
  s.black = s0.black !== undefined && t >= s0.black;
  if (s.black) { s.place = 'black'; s.light = 'black'; }
  s.frozen = s.guest === 'frozen';
  s.guestOnScreenOK = T < ON_SCREEN_LIMIT_P4;
  if (s0.stamp) s.stamp = OPEN_P4.q15;
  if (id === 'B05' && t >= at(id, 'Then')) s.segment = 'S05';
  return s;
}
export function p4StateAt(T, o = {}) {
  const b = BEATS_P4.find((x) => T >= x.t0 && T < x.t1) || BEATS_P4[BEATS_P4.length - 1];
  return p4State(b.id, T - b.t0, o);
}
export function setupStateP4(sid, { beat = null, t = 0, ...o } = {}) {
  const su = SETUPS_P4[sid];
  if (!su) throw new Error(`setupStateP4: unknown setup ${sid}`);
  const id = beat || su.beats[0];
  if (!su.beats.includes(id)) throw new Error(`setupStateP4: ${sid} is not used in ${id}`);
  const s = p4State(id, t, o);
  // a setup's own light: S06 is always the window look; S02/S03 follow the beat's beam state
  const light = sid === 'S06' ? 'street-night' : sid === 'S07' ? 'corridor-dark' : s.light === 'street-night' && su.place === 'apartment' && sid !== 'S06' ? 'beam-dim' : s.light;
  return { ...s, light, setup: sid, setupInfo: su };
}

// ============================================================================================ small props
// A plain plastic laundry basket heaped with clothes (Brody's). No text, no marks. Built standing on y 0, long side along x.
export function makeLaundryBasket({ color = 0x6aa6d6 } = {}) {
  const g = new THREE.Group(); g.name = 'LAUNDRY_BASKET';
  const mat = plastic(color, { roughness: 0.45, clearcoat: 0.25 });
  const W = 2.0, H = 1.0, D = 1.4, t = 0.08;
  const base = rbox(W, t, D, mat, 0.03); base.position.y = t / 2; g.add(base);
  // slatted walls: a rail top and bottom, posts between, the gaps show the clothes
  for (const [len, axis, off] of [[W, 'x', D / 2], [W, 'x', -D / 2], [D, 'z', W / 2], [D, 'z', -W / 2]]) {
    for (const y of [0.12, H - 0.07]) { const r = axis === 'x' ? rbox(len, 0.14, t, mat, 0.03) : rbox(t, 0.14, len, mat, 0.03);
      if (axis === 'x') r.position.set(0, y, off); else r.position.set(off, y, 0); g.add(r); }
    const n = Math.round(len / 0.3);
    for (let i = 0; i <= n; i++) { const u = -len / 2 + 0.06 + (len - 0.12) * i / n; const p = rbox(t, H - 0.1, t, mat, 0.02);
      if (axis === 'x') p.position.set(u, H / 2, off); else p.position.set(off, H / 2, u); g.add(p); }
  }
  const lip = rbox(W + 0.06, 0.06, D + 0.06, mat, 0.03); lip.position.y = H; lip.scale.set(1, 1, 1); g.add(lip);
  // the heap: soft folded clothes, a few colours, piled a little above the rim (never spilled: no clothes on any floor)
  const cloth = [[0x6d7078, -0.45, 0.62, -0.2, 0.2], [0xb8433a, 0.4, 0.72, 0.15, -0.3], [0xd8b23a, -0.1, 0.95, 0.2, 0.15],
    [0x4d6a95, 0.35, 1.02, -0.25, 0.5], [0xe8e6e0, -0.5, 1.0, 0.25, -0.2], [0x4e8a5a, 0.05, 1.18, -0.05, 0.35]];
  for (const [c, x, y, z, ry] of cloth) { const m = rbox(1.0, 0.34, 0.8, plastic(c, { roughness: 0.85, clearcoat: 0.05 }), 0.15); m.position.set(x, y, z); m.rotation.set(0.08, ry, 0.06); g.add(m); }
  g.userData = { size: [W, H, D] };
  return g;
}
// The basket on Brody's LEFT hip (his left = +x in his own frame), his left arm hooked over it.
export function basketOnHip(brody, basket) {
  const r = brody.userData.rig;
  r.armL.rotation.set(-0.25, 0, 0.55);
  basket.position.set(1.95, 2.05, 0.35); basket.rotation.set(0, 0.15, 0.12); basket.scale.setScalar(0.82 / 1.1);
  r.body.add(basket);
  brody.updateMatrixWorld(true);
  return basket;
}

// ============================================================================================ the monster + Brody at the freeze
export function makeFrozenGuest(scene, { colourLock = true } = {}) {
  const g = makeGuestP3(); if (scene) scene.add(g); poseGuest(g, FREEZE_EPT); g.userData.frozenP4 = true;
  if (colourLock) lockGuestColoursP4(g);
  return g;
}
// Review fix (look, the colour lock): in the warm old-bulb beam its head sampled caramel (saturation ~0.7) and its blazer
// brown-black, against the bible lock (putty-gray skin, a navy blazer). Its OWN materials (no other object, no light)
// keep the lock in any light: after lighting, the lit colour is pulled toward its luminance times the lock's hue
// (GUEST_LOCK_P4: k = how far; tint = the lock colour normalised to luminance 1). The light's brightness and modelling
// are kept (the shadows, the beam's fall-off, the rim); only the hue the warm beam pushed onto it is taken back out.
// Targets (measured on the renders): head saturation <= 0.35, blazer hue 215-240. The other figures and the set are untouched.
export const GUEST_LOCK_P4 = { skin: { hex: 0x9a9a94, k: 0.8 }, blazer: { hex: 0x22305a, k: 0.85 }, lapel: { hex: 0x2c3c6e, k: 0.85 } };
const lumaTint = (hex) => { const c = new THREE.Color(hex); const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; return new THREE.Vector3(c.r / l, c.g / l, c.b / l); };
export function lockGuestColoursP4(guest) {
  const m = guest.userData.rig.materials || {};
  const jobs = [[m.skin, GUEST_LOCK_P4.skin], [m.head, GUEST_LOCK_P4.skin], [m.blazer, GUEST_LOCK_P4.blazer], [m.lapel, GUEST_LOCK_P4.lapel]];
  for (const [mat, L] of jobs) {
    if (!mat || mat.userData.p4Lock) continue;
    mat.userData.p4Lock = true;
    const tint = lumaTint(L.hex), k = L.k;
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, r) => {
      if (prev) prev.call(mat, shader, r);
      shader.uniforms.uLockTint = { value: tint }; shader.uniforms.uLockK = { value: k };
      shader.fragmentShader = 'uniform vec3 uLockTint;\nuniform float uLockK;\n' + shader.fragmentShader.replace('#include <opaque_fragment>',
        '{ float lockL = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)); outgoingLight = mix(outgoingLight, lockL * uLockTint, uLockK); }\n#include <opaque_fragment>');
    };
    const key0 = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    mat.customProgramCacheKey = () => key0() + '|p4lock' + k + L.hex;
    mat.needsUpdate = true;
  }
  return guest;
}
// Brody's continued turn (B01-B03): from TURN.end (the freeze) toward his door. The head leads, the shoulders follow, no
// more hunch. k 1 = TURN_P4.max, the most the held beam allows with the edge still short of its fingers (measured).
const _fz = brodyAt(STILL_FRAMES.end / 30);   // Part 3's freeze frame exactly (the S19c turn's end plus the breath at f2452)
export const TURN_P4 = { freeze: { body: _fz.body, head: _fz.head, hunch: _fz.hunch, nod: _fz.nod }, max: { body: 0.62, head: 0.95, hunch: 0.13, nod: 0 } };
export function brodyTurnStateP4(k = 0) {
  const e = clamp01(k), a = TURN_P4.freeze, b = TURN_P4.max;
  return { body: lerp(a.body, b.body, e), head: lerp(a.head, b.head, e), hunch: lerp(a.hunch, b.hunch, e), nod: lerp(a.nod, b.nod, e) };
}
export function makeBrodyAtFreeze(scene, { turnK = 0, dip = 0, lean = 0 } = {}) {
  const b = makeBrodyP3({ sandals: true }); if (scene) scene.add(b);
  standAt(b, v3(BRODY_SPOT), BRODY_YAW);
  brodyHandsOverMouth(b, 1);
  b.userData.tuckP4 = brodyTuckR(b, TUCK_R);   // STEP 6 item 1: his right elbow tucked in (Part 3's fix)
  // S19's matte beanie ribs (the beam caught one as a hard white hairline)
  b.userData.rig.head.traverse((o) => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width < 0.05 && o.material) {
    o.material = o.material.clone(); o.material.roughness = 0.95; if ('clearcoat' in o.material) o.material.clearcoat = 0; } });
  setBrody(b, { body: 0, head: 0, hunch: 0, nod: 0 });   // captures the staged base (ep03-anim-g6.js)
  setBrodyTurnP4(b, turnK, { dip, lean });
  return b;
}
// Review fix (B01-B02, the creep made the move): two channels on top of the turn.
//   dip  : added to the hunch channel (the shoulders and head; the arms' pivots 0.8x). Part 3's freeze has his shoulders
//          up (hunch ~0.15, the fear shrug); dip -0.15 lets them drop to his rest height (never lower: below that the head
//          would sink into the torso). B01: the flinch down opens the gap under its fingers.
//   lean : the upper body rolled about the hips toward his door (rad, + = his right = toward the door, world -z), the
//          legs counter-rolled so the soles stay planted. B02: he straightens and leans into the turn, and the top of his
//          head shadow slides up the wall under its fingers (the creep).
export function setBrodyTurnP4(brody, k, { dip = 0, lean = 0 } = {}) {
  const st = brodyTurnStateP4(k); st.hunch += dip;
  setBrody(brody, st);
  leanBrodyP4(brody, lean);
  return brody;
}
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
function leanBrodyP4(b, lean = 0) {
  const r = b.userData.rig, u = b.userData;
  if (!u.leanBase) u.leanBase = { pos: r.body.position.clone(), legR: r.legR.position.clone(), legL: r.legL.position.clone() };
  const B = u.leanBase, hip = V(0, 2, 0);
  // setBrody left the body at its base position, twisted (rotation y), the legs counter-twisted at their base pivots
  const legPos0 = { R: r.legR.position.clone(), L: r.legL.position.clone() };
  r.body.position.copy(B.pos);
  if (!lean) { b.updateMatrixWorld(true); return b; }
  const R0 = new THREE.Matrix4().makeRotationFromEuler(r.body.rotation);
  const P0 = { R: legPos0.R.clone().applyMatrix4(R0).add(B.pos), L: legPos0.L.clone().applyMatrix4(R0).add(B.pos) };   // the leg pivots in the root frame
  r.body.rotation.z = lean;
  const R1 = new THREE.Matrix4().makeRotationFromEuler(r.body.rotation);
  r.body.position.copy(B.pos).add(hip).sub(hip.clone().applyMatrix4(R1));   // rolled about the hip point
  const inv = R1.clone().invert();
  for (const [leg, k] of [[r.legR, 'R'], [r.legL, 'L']]) {
    leg.position.copy(P0[k].clone().sub(r.body.position).applyMatrix4(inv));   // the pivot stays where it was
    leg.quaternion.premultiply(_q.setFromAxisAngle(V(0, 0, 1), -lean));          // the leg stays vertical
  }
  b.updateMatrixWorld(true);
  return b;
}

// ============================================================================================ the apartment
const isBox = (o, w, h, d, tol = 0.02) => o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' &&
  Math.abs(o.geometry.parameters.width - w) < tol && Math.abs(o.geometry.parameters.height - h) < tol && Math.abs(o.geometry.parameters.depth - d) < tol;
function boxPiece(parent, mat, x0, x1, y0, y1, z0, z1, name = 'WALL_PIECE_P4') {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; m.name = name; parent.add(m); return m;
}
// The flashlight standing on the TV, aimed at its doorway: returns { position, quaternion, bulb }.
export function tvFlashlightPose(fl = null) {
  const f = fl || makeFlashlightP3();
  const dir = FLASHLIGHT_TV.aim.clone().sub(FLASHLIGHT_TV.barrel).normalize();
  f.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
  f.position.copy(FLASHLIGHT_TV.barrel).addScaledVector(dir, 0.1);   // the barrel's centre (local z -0.1) on the top edge
  f.updateMatrixWorld(true);
  return { position: f.position.clone(), quaternion: f.quaternion.clone(), bulb: f.userData.bulbPos(), dir };
}
// The far street view out of the bare living-room window (S06): flat, far, black but for the laundromat's lit front at
// street level (its glass front glowing white, the machines' round doors as tiny shapes, the lit strip on the sidewalk
// under it ending in a clean edge). No streetlight, no moon, no other lit window.
export const STREET_VIEW_APT = { x: -64, centre: V(-64, -2, 6.4), size: [96, 54], front: { z: 6.0, y: -10.5, w: 17, h: 8.2 } };
function streetViewAptTexture() {
  return canvasTexture(2048, 1152, (g, W, H) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const S = STREET_VIEW_APT, sx = W / S.size[0], sy = H / S.size[1];
    // world (z, y) on the plane -> canvas; the plane faces +x, so +z runs to the RIGHT seen from the room (looking -x)
    const X = (z) => W / 2 - (z - S.centre.z) * sx, Y = (y) => H / 2 - (y - S.centre.y) * sy;
    const f = S.front, x0 = X(f.z + f.w / 2), x1 = X(f.z - f.w / 2), yTop = Y(f.y + f.h), yBot = Y(f.y);
    // the sidewalk strip under it: lit flat to a clean edge (toward the viewer: lower on the canvas)
    const sg = g.createLinearGradient(0, yBot, 0, yBot + 1.9 * sy);
    sg.addColorStop(0, 'rgb(150,152,156)'); sg.addColorStop(1, 'rgb(118,120,124)');
    g.fillStyle = sg; g.beginPath(); g.moveTo(x0 - 0.8 * sx, yBot); g.lineTo(x1 + 0.8 * sx, yBot); g.lineTo(x1 + 1.6 * sx, yBot + 1.9 * sy); g.lineTo(x0 - 1.6 * sx, yBot + 1.9 * sy); g.fill();
    // the glass front: white glow
    g.fillStyle = 'rgb(246,248,252)'; g.fillRect(x0, yTop, x1 - x0, yBot - yTop);
    // (review fix) inside, the room in one-point perspective as the set has it (LAUND), seen from up here across the
    // street: the white floor running back to the bright back wall, the folding table down the middle, the six washers
    // along the left wall and the three stacks of two dryers along the right (seen from the street, as in S15), as pale
    // gray boxes seen from above (no front-on row of doors any more); low contrast, so the front still reads as one glow
    const gw = x1 - x0, gh = yBot - yTop, vp = [x0 + 0.5 * gw, yTop - 0.35 * gh], LD = LAUND;
    const pr = (x, v, z) => { const d = -z / 22, k = 1 - 1 / (1 + d * 0.667);
      const fx = x0 + (x - LD.x0) / (LD.x1 - LD.x0) * gw, fy = yBot - v / 8.2 * gh; return [fx + (vp[0] - fx) * k, fy + (vp[1] - fy) * k]; };
    const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    g.save(); g.beginPath(); g.rect(x0, yTop, gw, gh); g.clip();
    poly([pr(LD.x0, 0, 0), pr(LD.x1, 0, 0), pr(LD.x1, 0, -22), pr(LD.x0, 0, -22)], 'rgb(224,226,230)');      // the floor
    g.strokeStyle = 'rgba(190,193,198,0.55)'; g.lineWidth = 1.5;
    for (let x = LD.x0 + 1.25; x < LD.x1; x += 1.25) { const [ax, ay] = pr(x, 0, 0), [bx, by] = pr(x, 0, -22); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
    poly([pr(LD.x0, 0, -22), pr(LD.x1, 0, -22), pr(LD.x1, 9, -22), pr(LD.x0, 9, -22)], 'rgb(248,249,252)');   // the back wall
    const T = LD.table;   // the table top and its near edge
    poly([pr(-T.w / 2, T.topY, T.z0), pr(T.w / 2, T.topY, T.z0), pr(T.w / 2, T.topY, T.z1), pr(-T.w / 2, T.topY, T.z1)], 'rgb(184,188,196)');
    poly([pr(-T.w / 2, T.topY, T.z0), pr(T.w / 2, T.topY, T.z0), pr(T.w / 2, T.topY - 0.3, T.z0), pr(-T.w / 2, T.topY - 0.3, T.z0)], 'rgb(150,154,162)');
    const box = (xf, xw, za, zb, v0, v1) => {   // a machine: its front to the aisle, its top (seen from above), its edge
      poly([pr(xf, v0, za), pr(xf, v0, zb), pr(xf, v1, zb), pr(xf, v1, za)], 'rgb(168,174,186)');
      poly([pr(xw, v1, za), pr(xw, v1, zb), pr(xf, v1, zb), pr(xf, v1, za)], 'rgb(204,208,216)');
      g.strokeStyle = 'rgb(140,146,158)'; g.lineWidth = 2; g.beginPath(); g.moveTo(...pr(xf, v1, za)); g.lineTo(...pr(xf, v0, za)); g.stroke(); };
    const Wa = LD.washers, Dr = LD.dryers;
    for (const z of [...Wa.z].reverse()) box(Wa.x + Wa.depth, Wa.x, z + Wa.w / 2, z - Wa.w / 2, 0, Wa.h);
    for (const z of [...Dr.z].reverse()) for (const lvl of [0, 1]) { const v0 = Dr.base + lvl * Dr.h;
      box(Dr.x - Dr.depth, Dr.x, z + Dr.w / 2, z - Dr.w / 2, v0, v0 + Dr.h); }
    g.restore();
    // the shopfront frame: a dark sill, posts, the door's frame, a blank dark band above (no sign, no text)
    g.fillStyle = 'rgb(40,42,46)';
    g.fillRect(x0 - 0.35 * sx, yTop - 0.9 * sy, x1 - x0 + 0.7 * sx, 0.9 * sy);
    g.fillRect(x0 - 0.35 * sx, yTop, 0.35 * sx, yBot - yTop); g.fillRect(x1, yTop, 0.35 * sx, yBot - yTop);
    const dx = x0 + (x1 - x0) * 0.24; g.fillRect(dx - 0.12 * sx, yTop, 0.24 * sx, yBot - yTop); g.fillRect(dx + 2.3 * sx, yTop, 0.24 * sx, yBot - yTop);
    g.fillRect(x0, yBot - 0.45 * sy, x1 - x0, 0.45 * sy);
    g.fillStyle = 'rgb(150,154,160)'; g.fillRect(dx + 0.3 * sx, yTop + (yBot - yTop) * 0.5, 1.7 * sx, 0.12 * sy);   // the push bar
  });
}
function makeStreetViewApt() {
  const S = STREET_VIEW_APT;
  const mat = new THREE.MeshBasicMaterial({ map: streetViewAptTexture() });
  mat.color.setScalar(1.0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(S.size[0], S.size[1]), mat);
  m.rotation.y = Math.PI / 2; m.position.copy(S.centre); m.name = 'STREET_VIEW_APT'; m.userData.noEdge = true; m.castShadow = m.receiveShadow = false;
  m.userData.setGlow = (k = 1) => { mat.color.setScalar(k); };
  return m;
}
export function makeApartmentP4(stateOrBeat = 'B01', extra = {}) {
  const s4 = typeof stateOrBeat === 'string' ? { ...p4State(stateOrBeat, extra.t ?? 0), ...extra } : { ...p4State('B01'), ...stateOrBeat, ...extra };
  const p3 = p3State('B19', 3.0);                      // Part 3's freeze state
  const apt = makeApartmentP3(p3);
  apt.name = 'APARTMENT_EP04';
  apt.userData.apply(p3); fallenChair(apt);
  const ud = apt.userData;
  if (ud.doors && ud.doors.brody) ud.doors.brody.hinge.rotation.y = 1.62;   // Part 3's S19 swing (into his bedroom), unchanged
  // the right-wall picture stays down (S19 took it down for the freeze)
  { const living = apt.getObjectByName('LIVING'); if (living) for (const o of living.children) if (o.isGroup && Math.abs(o.position.x - 6.92) < 0.06 && Math.abs(o.position.z - 9.0) < 0.06) o.visible = false; }
  const wallMat = (apt.children.find((o) => isBox(o, 0.35, WALL_H, 14.7)) || {}).material || matte(C.wall, 0.92);
  // ---- the window: a real opening in the left wall, a faint glass pane, the far street view
  const leftWall = apt.children.find((o) => isBox(o, 0.35, WALL_H, 14.7) && Math.abs(o.position.x + 12.175) < 0.05);
  if (leftWall) {
    leftWall.visible = false;
    const x0 = -12.35, x1 = -12.0, Wz = COORDS_P4.window.opening.z, Wy = COORDS_P4.window.opening.y;
    boxPiece(apt, wallMat, x0, x1, 0, WALL_H, -4.35, Wz[0]); boxPiece(apt, wallMat, x0, x1, 0, WALL_H, Wz[1], 10.35);
    boxPiece(apt, wallMat, x0, x1, 0, Wy[0], Wz[0], Wz[1]); boxPiece(apt, wallMat, x0, x1, Wy[1], WALL_H, Wz[0], Wz[1]);
  }
  const pane = ud.pane;
  if (pane) { pane.material = new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, clearcoat: 1, envMapIntensity: 0.6, depthWrite: false });
    pane.position.x = -12.17; pane.name = 'WINDOW_GLASS_P4'; }
  const view = makeStreetViewApt(); apt.add(view);
  // ---- the front door: a real opening in the hall's end wall; the leaf on a hinge, opening inward (into the hall)
  const endWall = apt.children.find((o) => isBox(o, 7.9, WALL_H, 0.35) && Math.abs(o.position.z + 14.175) < 0.05);
  if (endWall) {
    endWall.visible = false;
    const z0 = -14.35, z1 = -14.0;
    boxPiece(apt, endWall.material, -3.95, -1.9, 0, WALL_H, z0, z1); boxPiece(apt, endWall.material, 1.9, 3.95, 0, WALL_H, z0, z1);
    boxPiece(apt, endWall.material, -1.9, 1.9, 8.0, WALL_H, z0, z1);
  }
  const door = apt.getObjectByName('FRONT_DOOR');
  let frontDoor = null;
  if (door) {
    const leaf = new THREE.Group(); leaf.name = 'FRONT_DOOR_LEAF';
    for (const c of [...door.children]) if (Math.abs(c.position.x) < 2.0 && c.position.y < 7.95) leaf.add(c);
    const hinge = new THREE.Group(); hinge.name = 'FRONT_DOOR_HINGE'; hinge.position.set(-1.9, 0, 0); door.add(hinge);
    hinge.add(leaf); leaf.position.set(1.9, 0, 0);
    // the leaf's corridor face: a plain off-white slab (it had no back); a dark jamb lining the opening
    const back = rbox(3.8, 7.8, 0.06, plastic(C.door, { roughness: 0.55, clearcoat: 0.25 }), 0.03); back.position.set(0, 4.02, -0.16); leaf.add(back);
    frontDoor = { group: door, hinge, leaf, setOpen(a = 0) { hinge.rotation.y = -a; door.updateMatrixWorld(true); } };
  }
  // the strip of light under the door (Part 1) is dead and never shows again
  apt.traverse((o) => { if (o.isMesh && isBox(o, L.door.w - 0.1, 0.1, 0.05)) o.material = new THREE.MeshBasicMaterial({ color: 0x020100 }); });
  // ---- the corridor: Part 1's CORRIDOR group, its light dead; closed in with side walls and a ceiling
  const corr = apt.getObjectByName('CORRIDOR');
  if (corr) {
    corr.traverse((o) => { if (o.isMesh && isBox(o, 1.2, 0.3, 1.2)) { o.material = plastic(0x55575a, { roughness: 0.6, clearcoat: 0.1 }); o.name = 'CORRIDOR_LAMP_DEAD'; } });
    const cm = matte(0x8a847c, 0.93);
    boxPiece(corr, cm, -12.7, -12.35, 0, WALL_H, -19.2, -14.35, 'CORRIDOR_WALL'); boxPiece(corr, cm, 7.35, 7.7, 0, WALL_H, -19.2, -14.35, 'CORRIDOR_WALL');
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 4.85), matte(0x3c3a37, 0.95)); ceil.rotation.x = Math.PI / 2; ceil.position.set(-2.5, WALL_H, -16.78); corr.add(ceil);
    // a doormat outside the door, plain; a baseboard
    const bb = boxPiece(corr, plastic(0x6e6a63, { roughness: 0.6 }), -12.35, 7.35, 0, 0.35, -18.85, -18.75, 'CORRIDOR_BASEBOARD'); bb.receiveShadow = true;
  }
  // ---- Part 4 props: the flashlight on the TV, the laundry basket
  const flTV = makeFlashlightP3(); flTV.name = 'FLASHLIGHT_TV'; tvFlashlightPose(flTV); flTV.userData.setSlot(true); apt.add(flTV);
  const basket = makeLaundryBasket(); basket.visible = false; apt.add(basket);
  const props = ud.props;
  function applyP4(s) {
    // phones + their charging cables (props.cables children 0 and 1; child 2 is the power strip's own cord)
    const gone = s.phones !== 'table';
    for (const p of props.phones) p.visible = !gone;
    if (props.cables) props.cables.children.forEach((c, i) => { if (i < 2) c.visible = !gone; });
    // the flashlight on the TV
    flTV.visible = s.flashlight === 'tv' || s.flashlight === 'tv-dead';
    flTV.userData.setOn(s.flashlight === 'tv' && s.flashlightOn !== false ? 1 : 0);
    if (frontDoor) frontDoor.setOpen(s.frontDoorOpen || 0);
    basket.visible = s.basket === 'floor';
    ud.stateP4 = s;
    apt.updateMatrixWorld(true);
    return s;
  }
  // S07's wild wall: the corridor's back wall (z -18.85) and its baseboard hide so the lens can stand behind it, square on
  // to the front door (the corridor is only 4.5 deep). Hidden for that setup only; nothing else changes.
  const corridorBack = [];
  if (corr) corr.traverse((o) => { if (!o.isMesh) return; const b = new THREE.Box3().setFromObject(o); if (b.max.z <= -18.7 && b.max.x - b.min.x > 10) corridorBack.push(o); });
  const corridorWild = (on = true) => { for (const o of corridorBack) o.visible = !on; };
  Object.assign(ud, { frontDoor, corridor: corr, windowView: view, glass: pane, flashlightTV: flTV, basket, applyP4, corridorWild });
  applyP4(s4);
  return apt;
}

// ============================================================================================ beam positions + shadow helpers
// The raise: up first, then back toward Milo (an arm's arc), eased by the caller.
export function beamFromRaise(k = 0, to = BULB_RAISED) {
  const e = clamp01(k), a = BULB_HELD, b = to || BULB_RAISED;
  const up = EASE.out(e), back = EASE.in(e);
  return V(lerp(a.x, b.x, back), lerp(a.y, b.y, up), lerp(a.z, b.z, back));
}
// B08: from his hands (held just above the TV top, aimed) down onto the TV top.
export function beamFromProp(k = 0) {
  const p = tvFlashlightPose().bulb;
  return p.clone().add(V(-0.25 * (1 - clamp01(k)), 0.9 * (1 - EASE.inOut(clamp01(k))), -0.15 * (1 - clamp01(k))));
}
export function shadowEdgeP4(from, brody, guest, apt, camera, W, H, { maxPx = 320 } = {}) {
  const ss = fineShadowGap(from, brody, guest, apt, camera, W, H, { maxPx });
  const sg = shadowGap(from, brody, guest, { side: 'L' });
  return { px: Number.isFinite(ss.px) ? +ss.px.toFixed(1) : null, at: ss.at && ss.at.map((x) => Math.round(x * 1080 / W)), handGap3D: +sg.handGap.toFixed(3),
    handShadowed: sg.handShadowed, bodyShadowed: sg.bodyShadowed };
}
// The 3D read on the wall beside his door (x 7.0): the highest point of Brody's shadow near the fingertips' z, and where
// the fingertips' own shadows fall on that wall. drop > 0: his shadow's top is that far (world units) under theirs.
const _wr = new THREE.Raycaster();
export function wallShadowTop(from, brody, guest, { wallX = 7.0, band = 0.35 } = {}) {
  brody.updateMatrixWorld(true); guest.updateMatrixWorld(true);
  const onWall = (p) => { const d = p.clone().sub(from); const k = (wallX - from.x) / d.x; return from.clone().addScaledVector(d, k); };
  const tips = [0, 1, 2].map((f) => guestFingertip(guest, 'L', f)).map(onWall);
  const zc = tips.reduce((a, p) => a + p.z, 0) / 3, tipLow = Math.min(...tips.map((p) => p.y));
  // march down the wall at z in [zc - band, zc + band] from the fingertips' shadow until a ray to the bulb meets Brody
  let top = -1e9;
  for (let dz = -band; dz <= band + 1e-6; dz += band / 4) {
    for (let y = tipLow + 0.6; y > tipLow - 2.5; y -= 0.01) {
      const p = V(wallX - 0.001, y, zc + dz), d = from.clone().sub(p); const dist = d.length(); d.normalize();
      _wr.set(p, d); _wr.near = 0.001; _wr.far = dist;
      if (_wr.intersectObject(brody, true).some((h) => h.object.isMesh && h.object.visible && h.object.name !== 'FACE')) { top = Math.max(top, y); break; }
    }
  }
  return { tipShadowY: +tipLow.toFixed(3), shadowTopY: +top.toFixed(3), drop: +(tipLow - top).toFixed(3), z: +zc.toFixed(3) };
}
// Rays from the bulb to samples of every visible mesh of it: lit, or blocked by the set, a person, or itself.
export function beamCoverage(from, guest, { set = [], people = [], n = 2, skipNear = 0.45, noCast = [] } = {}) {   // skipNear: the lamp's own housing round the bulb; noCast: its parts left out of the key's shadow map
  guest.updateMatrixWorld(true);
  const r = guest.userData.rig;
  const part = (m) => { for (let q = m; q && q !== guest; q = q.parent) { if (q === r.head) return 'head'; if (q === r.armR) return 'armR'; if (q === r.armL) return 'armL'; if (q === r.legR) return 'legR'; if (q === r.legL) return 'legL'; } return 'body'; };
  const out = { samples: 0, lit: 0, blockedBy: { set: 0, people: 0, self: 0 }, parts: {}, setHits: {}, selfBy: {} };
  const ray = new THREE.Raycaster();
  guest.traverse((m) => {
    if (!m.isMesh || !m.visible || m.name === 'FACE') return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      const p = V(lerp(b.min.x, b.max.x, (i + 0.5) / n), lerp(b.min.y, b.max.y, (j + 0.5) / n), lerp(b.min.z, b.max.z, (k + 0.5) / n)).applyMatrix4(m.matrixWorld);
      // the surface point facing the bulb: step from the sample toward the bulb until it leaves its own mesh's box
      const d = from.clone().sub(p); const dist = d.length(); d.normalize();
      ray.set(p, d); ray.near = 0.02; ray.far = dist - skipNear;
      const pt = part(m); const P = out.parts[pt] || (out.parts[pt] = { n: 0, lit: 0, set: 0, people: 0 });
      out.samples++; P.n++;
      const hitSet = ray.intersectObjects(set, true).find((h) => h.object.isMesh && vis(h.object) && !(h.object.material && h.object.material.transparent));
      if (hitSet) { out.blockedBy.set++; P.set++; const nm = hitSet.object.name || (hitSet.object.parent && hitSet.object.parent.name) || '?'; out.setHits[nm] = (out.setHits[nm] || 0) + 1; continue; }
      if (people.length && ray.intersectObjects(people, true).some((h) => h.object.isMesh && vis(h.object))) { out.blockedBy.people++; P.people++; continue; }
      // its own body between the bulb and this point (another part's mesh; the sample's own mesh is skipped)
      const own = ray.intersectObject(guest, true).find((h) => h.object !== m && h.object.isMesh && vis(h.object) && h.object.name !== 'FACE' && part(h.object) !== pt && !noCast.includes(part(h.object)));
      if (own) { out.blockedBy.self++; P.self = (P.self || 0) + 1; const op = part(own.object) + '>' + pt; out.selfBy[op] = (out.selfBy[op] || 0) + 1; continue; }
      out.lit++; P.lit++;
    }
  });
  out.litShare = +(out.lit / Math.max(1, out.samples)).toFixed(3);
  return out;
}
const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
// Inside the key's cone? (angle from the axis vs the spot's half angle), for every mesh sample: the cone covers it head to feet.
export function coneCovers(key, guest) {
  key.updateMatrixWorld(true); key.target.updateMatrixWorld(true);
  const kp = key.getWorldPosition(V()), axis = key.target.getWorldPosition(V()).sub(kp).normalize();
  let worst = 0, n = 0, inside = 0, worstAt = null, worstName = '';
  // every mesh's own vertices (up to 64 each; bounding-box corners overstate rotated or curved parts)
  guest.traverse((m) => { if (!m.isMesh || !vis(m) || m.name === 'FACE') return; const pos = m.geometry.attributes.position; const step = Math.max(1, Math.floor(pos.count / 64));
    for (let i = 0; i < pos.count; i += step) {
      const p = V().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); const a = axis.angleTo(p.clone().sub(kp)); if (a > worst) { worst = a; worstAt = p; worstName = [m.name, m.parent && m.parent.name, m.parent && m.parent.parent && m.parent.parent.name].join('/'); } n++; if (a < key.angle * (1 - key.penumbra * 0.5)) inside++; } });
  return { worstDeg: +THREE.MathUtils.radToDeg(worst).toFixed(1), worstAt: worstAt && worstAt.toArray().map((v) => +v.toFixed(2)), worstName, coneDeg: +THREE.MathUtils.radToDeg(key.angle).toFixed(1),
    coreDeg: +THREE.MathUtils.radToDeg(key.angle * (1 - key.penumbra * 0.5)).toFixed(1), coreShare: +(inside / n).toFixed(3) };
}

// ============================================================================================ the laundromat
// LAUND coordinates (its own world): interior x -7.5..7.5, z 0 (front wall's inner face) .. -22 (back wall), ceiling 12.
export const LAUND = {
  x0: -7.5, x1: 7.5, zFront: 0, zBack: -22, ceilY: 12, wallT: 0.35, panels: [6, 9],
  door: { x0: -1.95, x1: 1.95, top: 8.0, leafW: 3.7, leafH: 7.75, hingeX: -1.85, opens: 'OUTWARD (+z): push bar inside; hinge on the washer side' },
  window: { x0: 2.6, x1: 7.0, y0: 1.3, y1: 8.6 },
  table: { x: 0, z0: -8.6, z1: -21.2, w: 3.0, topY: 2.55, top: 0.16 },
  washers: { x: -7.5, depth: 2.6, w: 2.2, h: 3.1, z: [-4.0, -6.35, -8.7, -11.05, -13.4, -15.75], doorY: 1.72, doorR: 0.72 },
  dryers: { x: 7.5, depth: 2.6, w: 2.6, h: 2.95, base: 0.25, z: [-13.4, -16.15, -18.9], doorR: 0.85 },
  outlet: V(0, 3.05, -21.97), breaker: V(2.3, 4.15, -21.86), sign: V(-3.6, 8.6, -21.96), signSize: [5.0, 1.3],
  sidewalk: { z0: 0.35, edge: 5.4, curb: 9.4, x: [-13, 13] }, street: { y: -0.4, z: [9.8, 95] },
  facadeTop: 24,
};
export const RUNNING_DRYER = 5;   // dryers[] index (stack si, level lvl: 2 * si + lvl): 5 = the top dryer of the back stack (z -18.9)
// Spots (feet, world) for the look tests and the shots
export const SPOTS_L = {
  doorInside: V(0, 0, -1.6), middle: V(1.0, 0, -5.0), window: V(4.8, 0, -1.6),
  miloChair: { pos: V(3.6, 0, -20.6), yaw: -1.2 }, spareChair: { pos: V(-2.9, 0, -20.4), yaw: Math.PI / 2 },
  brodyTable: { x: -0.7, z: -19.0, yaw: -0.3 }, floorHand: V(3.1, 0, -9.6), floorHandYaw: 0,
  edge: V(0, 0, 5.4), slide: V(0.45, 0, 5.0),   // the slide: on its side, its length along the edge, its strap touching the line from the lit side
};
function tileTexture(n = 8, { grout = '#c3c3bd', tile = '#f1f0eb', gw = 5, vary = 0.012 } = {}) {
  const t = canvasTexture(1024, 1024, (g, W, H) => {
    g.fillStyle = grout; g.fillRect(0, 0, W, H);
    const s = W / n; let r = 7;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      r = (r * 16807) % 2147483647; const v = 1 + ((r / 2147483647) - 0.5) * 2 * vary;
      const c = new THREE.Color(tile); g.fillStyle = `rgb(${Math.round(c.r * 255 * v)},${Math.round(c.g * 255 * v)},${Math.round(c.b * 255 * v)})`;
      g.fillRect(i * s + gw / 2, j * s + gw / 2, s - gw, s - gw);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function concreteTexture() {
  const t = canvasTexture(1024, 1024, (g, W, H) => {
    g.fillStyle = '#b9b7b1'; g.fillRect(0, 0, W, H);
    let r = 11; for (let i = 0; i < 9000; i++) { r = (r * 16807) % 2147483647; const x = r % W; r = (r * 16807) % 2147483647; const y = r % H; r = (r * 16807) % 2147483647;
      g.fillStyle = `rgba(${r % 2 ? 90 : 230},${r % 2 ? 90 : 228},${r % 2 ? 88 : 222},0.12)`; g.fillRect(x, y, 2, 2); }
    g.fillStyle = 'rgba(70,70,66,0.55)'; g.fillRect(0, 0, W, 5); g.fillRect(0, 0, 5, H);   // the joints, every slab
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const steelTexture = () => canvasTexture(512, 256, (g, W, H) => {   // a drum's perforated steel
  g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(120,124,132,0.55)';
  for (let y = 10; y < H; y += 22) for (let x = (y / 22) % 2 ? 6 : 17; x < W; x += 22) { g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
});
// A front-loading machine (washer or dryer), front facing +x in its local frame, centred on z 0, standing on y 0.
// open: the round glass door's swing (rad, about its LEFT edge seen from the front, toward -z); running: a drum group to spin.
function machine({ w, h, depth, doorY, doorR, drumDepth, color = 0xf3f2ee, open = 1.95, clothes = false, panel = true }) {
  const g = new THREE.Group();
  const body = plastic(color, { roughness: 0.32, clearcoat: 0.5 });
  const fp = 0.12, dd = drumDepth;
  // the core behind the drum, the shell round it (top, sides, bottom) and the front plate with the round hole
  const core = rbox(depth - dd - fp, h, w, body, 0.06); core.position.set((depth - dd - fp) / 2, h / 2, 0); g.add(core);
  for (const s of [-1, 1]) { const sp = rbox(dd + fp, h, 0.08, body, 0.03); sp.position.set(depth - (dd + fp) / 2, h / 2, s * (w / 2 - 0.04)); g.add(sp); }
  const top = rbox(dd + fp, 0.08, w, body, 0.03); top.position.set(depth - (dd + fp) / 2, h - 0.04, 0); g.add(top);
  const bot = rbox(dd + fp, 0.08, w, body, 0.03); bot.position.set(depth - (dd + fp) / 2, 0.04, 0); g.add(bot);
  const shape = new THREE.Shape(); const hw = w / 2, rr = 0.1;
  shape.moveTo(-hw + rr, 0); shape.lineTo(hw - rr, 0); shape.quadraticCurveTo(hw, 0, hw, rr); shape.lineTo(hw, h - rr); shape.quadraticCurveTo(hw, h, hw - rr, h);
  shape.lineTo(-hw + rr, h); shape.quadraticCurveTo(-hw, h, -hw, h - rr); shape.lineTo(-hw, rr); shape.quadraticCurveTo(-hw, 0, -hw + rr, 0);
  const hole = new THREE.Path(); hole.absarc(0, doorY, doorR + 0.02, 0, Math.PI * 2, true); shape.holes.push(hole);
  const plateGeo = new THREE.ExtrudeGeometry(shape, { depth: fp, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 40 });
  const plate = shadowed(new THREE.Mesh(plateGeo, body)); plate.rotation.y = Math.PI / 2; plate.position.set(depth - fp, 0, 0); g.add(plate);
  if (panel) { const strip = rbox(0.12, 0.42, w - 0.3, plastic(0xe2e2de, { roughness: 0.4, clearcoat: 0.3 }), 0.04); strip.position.set(depth + 0.02, h - 0.38, 0); g.add(strip); }   // a blank control strip
  // the drum: an open steel cylinder along x, lit inside (no dark: the IBL reaches it), a back disc, three lifters
  const steel = new THREE.MeshStandardMaterial({ map: steelTexture(), color: 0xffffff, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide, emissive: 0xdfe6ee, emissiveMap: null, emissiveIntensity: 0.16 });
  const drum = new THREE.Group(); drum.position.set(depth - fp - dd / 2, doorY, 0); g.add(drum);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(doorR, doorR, dd, 40, 1, true), steel); cyl.rotation.z = Math.PI / 2; drum.add(cyl);
  const back = new THREE.Mesh(new THREE.CircleGeometry(doorR, 40), steel); back.rotation.y = Math.PI / 2; back.position.x = -dd / 2 + 0.01; drum.add(back);
  for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; const lf = rbox(dd * 0.9, 0.16, 0.22, plastic(0xd5d7db, { roughness: 0.4 }), 0.05);
    lf.position.set(0, Math.cos(a) * (doorR - 0.08), Math.sin(a) * (doorR - 0.08)); lf.rotation.x = a; drum.add(lf); }
  if (clothes) for (const [c, a, r] of [[0x4d6a95, 0.4, 0.45], [0xb8433a, 2.3, 0.4], [0xe8e6e0, 4.1, 0.5], [0x6d7078, 5.4, 0.3]]) {
    const m = rbox(dd * 0.55, 0.32, 0.48, plastic(c, { roughness: 0.85, clearcoat: 0.05 }), 0.13); m.position.set((r - 0.4) * 0.6, Math.cos(a) * (doorR - 0.32), Math.sin(a) * (doorR - 0.32)); m.rotation.x = a + 0.4; drum.add(m); }
  // the door: a chrome ring with a glass bowl, hinged at its left edge (seen from the front: -z... the ring's left = +z? no:
  // looking at the front (looking -x), screen-left is +z), propped open toward the front of the shop (+z)
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd0, metalness: 0.9, roughness: 0.22 });
  const hingeG = new THREE.Group(); hingeG.position.set(depth + 0.05, doorY, doorR + 0.08); g.add(hingeG);
  const doorG = new THREE.Group(); doorG.position.set(0, 0, -(doorR + 0.08)); hingeG.add(doorG);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(doorR + 0.02, 0.1, 14, 48), chrome); ring.rotation.y = Math.PI / 2; doorG.add(ring);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe8f0f6, transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(doorR, 32, 12, 0, Math.PI * 2, 0, 0.5), glassMat); glass.rotation.z = Math.PI / 2; glass.scale.set(0.35, 1, 1); glass.position.x = -0.02; doorG.add(glass);
  const handle = rbox(0.12, 0.5, 0.12, chrome, 0.04); handle.position.set(0.08, 0, -(doorR + 0.02)); doorG.add(handle);
  hingeG.rotation.y = open;
  g.userData = { drum, door: hingeG, setOpen(a) { hingeG.rotation.y = a; } };
  return g;
}
function moldedChair(color = 0x2f8a8e) {
  const g = new THREE.Group(); g.name = 'PLASTIC_CHAIR';
  const pl = plastic(color, { roughness: 0.38, clearcoat: 0.45 });
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xb9bcc1, metalness: 0.85, roughness: 0.3 });
  const seatY = 2.0;
  const seat = rbox(1.6, 0.16, 1.5, pl, 0.07); seat.position.set(0, seatY - 0.08, 0.05); seat.rotation.x = -0.05; g.add(seat);
  const backr = rbox(1.6, 1.55, 0.14, pl, 0.07); backr.position.set(0, seatY + 0.95, -0.72); backr.rotation.x = -0.14; g.add(backr);
  for (const [x, z] of [[-0.66, -0.6], [0.66, -0.6], [-0.66, 0.62], [0.66, 0.62]]) {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, seatY - 0.12, 10), metal); lg.position.set(x, (seatY - 0.12) / 2, z); lg.castShadow = lg.receiveShadow = true; g.add(lg); }
  g.userData = { seatY };
  return g; // seat front toward +z
}
function foldingTable(T) {
  const g = new THREE.Group(); g.name = 'FOLDING_TABLE';
  const len = T.z0 - T.z1;
  const top = rbox(T.w, T.top, len, plastic(0xe9e6df, { roughness: 0.4, clearcoat: 0.3 }), 0.06); top.position.set(T.x, T.topY - T.top / 2, (T.z0 + T.z1) / 2); g.add(top);
  const edge = rbox(T.w + 0.04, 0.08, len + 0.04, plastic(0xbfc2c6, { roughness: 0.4 }), 0.03); edge.position.set(T.x, T.topY - T.top - 0.02, (T.z0 + T.z1) / 2); g.add(edge);
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xb6b9be, metalness: 0.85, roughness: 0.3 });
  for (const z of [T.z0 - 1.2, T.z1 + 1.2, (T.z0 + T.z1) / 2]) {
    for (const s of [-1, 1]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, T.topY - T.top - 0.1, 10), metal); lg.position.set(T.x + s * (T.w / 2 - 0.25), (T.topY - T.top - 0.1) / 2, z); lg.castShadow = lg.receiveShadow = true; g.add(lg); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, T.w - 0.5, 8), metal); bar.rotation.z = Math.PI / 2; bar.position.set(T.x, 0.5, z); g.add(bar);
  }
  return g;
}
// The building across the street, seen from the laundromat (S12): its dark front, their window (2nd floor) faint yellow.
export const STREET_VIEW_LAUND = { z: 62, centre: V(6, 13, 62), size: [110, 64], aptWindow: { x: 2.0, y: 15.2, w: 4.0, h: 3.5 } };   // w, h: the living-room window's opening (COORDS_P4.window.opening)
function buildingFrontTexture() {
  return canvasTexture(2048, 1192, (g, W, H) => {
    const S = STREET_VIEW_LAUND, sx = W / S.size[0], sy = H / S.size[1];
    // the plane faces -z (toward the laundromat): seen from the shop, +x runs to the LEFT
    const X = (x) => W / 2 - (x - S.centre.x) * sx, Y = (y) => H / 2 - (y - S.centre.y) * sy;
    g.fillStyle = 'rgb(3,4,6)'; g.fillRect(0, 0, W, H);                      // the night sky: black
    // the building: a very dark facade (just above black), three floors of window holes a touch darker, the roof edge
    const bx0 = X(22), bx1 = X(-16), by0 = Y(31), by1 = Y(-0.4);
    g.fillStyle = 'rgb(17,18,23)'; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    g.fillStyle = 'rgb(26,27,33)'; g.fillRect(bx0 - 0.3 * sx, by0 - 0.5 * sy, bx1 - bx0 + 0.6 * sx, 0.7 * sy);   // the parapet
    for (const fy of [4.2, 15.2, 25.4]) for (const fx of [-11, -5.5, 2.0, 8.2, 15.5]) {
      if (fy === 4.2 && fx === -5.5) continue;
      const a = S.aptWindow;
      g.fillStyle = 'rgb(6,7,9)'; g.fillRect(X(fx + a.w / 2), Y(fy + a.h / 2), a.w * sx, a.h * sy);
      g.fillStyle = 'rgb(27,28,34)'; g.fillRect(X(fx + a.w / 2) - 2, Y(fy - a.h / 2), a.w * sx + 4, 0.35 * sy);  // sills
    }
    g.fillStyle = 'rgb(9,10,13)'; g.fillRect(X(-3.4), Y(7.6), 4.2 * sx, 7.6 * sy);   // the street door, dark
  });
}
function makeStreetViewLaund() {
  const S = STREET_VIEW_LAUND;
  const grp = new THREE.Group(); grp.name = 'STREET_VIEW_LAUND'; grp.userData.noEdge = true;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(S.size[0], S.size[1]), new THREE.MeshBasicMaterial({ map: buildingFrontTexture() }));
  plane.rotation.y = Math.PI; plane.position.copy(S.centre); plane.userData.noEdge = true; grp.add(plane);
  // their window: the flashlight's faint warm glow inside (a soft yellow pane in a thin dark frame), or black. (review fix)
  // One bare pane, no mullions, the opening's proportions: the same window S06 shows from inside
  const a = S.aptWindow;
  const winTex = canvasTexture(256, 220, (g, W, H) => {
    const r = g.createRadialGradient(W * 0.62, H * 0.6, 4, W * 0.55, H * 0.55, W * 0.75);
    r.addColorStop(0, 'rgb(255,214,140)'); r.addColorStop(0.6, 'rgb(196,140,70)'); r.addColorStop(1, 'rgb(120,80,36)');
    g.fillStyle = r; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgb(40,30,18)'; g.fillRect(0, 0, W, 7); g.fillRect(0, H - 7, W, 7); g.fillRect(0, 0, 7, H); g.fillRect(W - 7, 0, 7, H);
  });
  const winMat = new THREE.MeshBasicMaterial({ map: winTex });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(a.w, a.h), winMat); win.rotation.y = Math.PI; win.position.set(a.x, a.y, S.z - 0.05); win.userData.noEdge = true; win.name = 'APT_WINDOW_FAR'; grp.add(win);
  const LIT = 0.55;   // faint: the propped flashlight is aimed across the room, not at the window
  grp.userData.setWindow = (st = 'lit') => { win.visible = st === 'lit'; winMat.color.setScalar(LIT); };
  grp.userData.setWindow('lit');
  return grp;
}
// Brody's green slide alone (figures.js's sandal: the rounded green sole at his scale), standing on its long side edge
// when rotated z 90 degrees; its strap a darker green band across the top.
export function makeGreenSlide() {
  const g = new THREE.Group(); g.name = 'GREEN_SLIDE';
  const sole = rbox(1.02 * 1.1, 0.16 * 1.08, 1.18 * 1.1, plastic(C.sandalGreen, { roughness: 0.5 }), 0.06); g.add(sole);
  const strap = rbox(1.02 * 1.1 + 0.02, 0.22, 0.42, plastic(0x23924a, { roughness: 0.5 }), 0.05); strap.position.set(0, 0.17, 0.12); g.add(strap);
  return g;
}
export function makeLaundromat(state = {}) {
  const s = typeof state === 'string' ? p4State(state) : state;
  const LD = LAUND, g = new THREE.Group(); g.name = 'LAUNDROMAT';
  const white = matte(0xeeece6, 0.9);
  const facade = matte(0x8b8e93, 0.88);
  // floor (white tiles), ceiling backing, walls
  const floorTex = tileTexture(8, { tile: '#ebeae5', grout: '#bdbdb7' }); floorTex.repeat.set((LD.x1 - LD.x0) / 10, 22 / 10);   // 1.25-unit tiles
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(LD.x1 - LD.x0, 22), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.32, metalness: 0, envMapIntensity: 0.55 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, -11); fl.receiveShadow = true; fl.name = 'LAUND_FLOOR'; g.add(fl);
  const thr = rbox(LD.door.x1 - LD.door.x0, 0.04, 0.4, new THREE.MeshPhysicalMaterial({ color: 0xb9bcc1, metalness: 0.85, roughness: 0.3 }), 0.01); thr.position.set(0, 0.02, 0.17); g.add(thr);
  const T = LD.wallT, H = LD.ceilY;
  boxPiece(g, white, LD.x0 - T, LD.x0, 0, H, LD.zBack - T, 0.35, 'LAUND_WALL_L'); boxPiece(g, white, LD.x1, LD.x1 + T, 0, H, LD.zBack - T, 0.35, 'LAUND_WALL_R');
  boxPiece(g, white, LD.x0 - T, LD.x1 + T, 0, H, LD.zBack - T, LD.zBack, 'LAUND_WALL_BACK');
  // the front wall: white inside, the gray facade outside (+z face), round the door and the window
  const fmats = [white, white, white, white, facade, white];
  const fpiece = (x0, x1, y0, y1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.35), fmats); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.175); m.name = 'LAUND_FRONT'; g.add(m); return m; };
  const W8 = LD.window;
  fpiece(LD.x0 - T, LD.door.x0, 0, H); fpiece(LD.door.x1, W8.x0, 0, H); fpiece(W8.x1, LD.x1 + T, 0, H);
  fpiece(LD.door.x0, LD.door.x1, LD.door.top, H); fpiece(W8.x0, W8.x1, 0, W8.y0); fpiece(W8.x0, W8.x1, W8.y1, H);
  // the facade above the shop (the building's upper floor), dark in the night past the light: plain
  const up = new THREE.Mesh(new THREE.BoxGeometry(LD.x1 - LD.x0 + 0.7, LD.facadeTop - H, 0.35), facade); up.position.set(0, (H + LD.facadeTop) / 2, 0.175); g.add(up);
  const sideUp = new THREE.Mesh(new THREE.BoxGeometry(0.35, LD.facadeTop, 22.7), facade); sideUp.position.set(LD.x0 - T - 0.18, LD.facadeTop / 2, -11.0); g.add(sideUp);
  // a blank dark band above the shopfront (no sign, no text) and the aluminum door/window frames
  const band = rbox(LD.x1 - LD.x0 + 0.2, 1.1, 0.12, matte(0x3a3c40, 0.7), 0.03); band.position.set(0, H + 0.75, 0.42); g.add(band);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xb4b8be, metalness: 0.8, roughness: 0.32 });
  const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.06, roughness: 0.03, metalness: 0, clearcoat: 0.4, envMapIntensity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  // window: frame, one mullion, glass, a sill inside
  for (const [x0, x1, y0, y1] of [[W8.x0, W8.x1, W8.y0, W8.y0 + 0.16], [W8.x0, W8.x1, W8.y1 - 0.16, W8.y1], [W8.x0, W8.x0 + 0.16, W8.y0, W8.y1], [W8.x1 - 0.16, W8.x1, W8.y0, W8.y1], [(W8.x0 + W8.x1) / 2 - 0.07, (W8.x0 + W8.x1) / 2 + 0.07, W8.y0, W8.y1]])
    boxPiece(g, alu, x0, x1, y0, y1, 0.08, 0.3, 'LAUND_WINDOW_FRAME');
  const wg = new THREE.Mesh(new THREE.PlaneGeometry(W8.x1 - W8.x0, W8.y1 - W8.y0), glassMat()); wg.position.set((W8.x0 + W8.x1) / 2, (W8.y0 + W8.y1) / 2, 0.2); wg.name = 'LAUND_WINDOW_GLASS'; g.add(wg);
  const sill = rbox(W8.x1 - W8.x0 + 0.3, 0.1, 0.45, white, 0.03); sill.position.set((W8.x0 + W8.x1) / 2, W8.y0 - 0.05, -0.18); g.add(sill);
  // door: jambs + head in the opening; the leaf (aluminum frame, glass, push bar inside) on its hinge, opening OUTWARD
  boxPiece(g, alu, LD.door.x0, LD.door.x0 + 0.1, 0, LD.door.top, 0.0, 0.35, 'LAUND_DOOR_JAMB'); boxPiece(g, alu, LD.door.x1 - 0.1, LD.door.x1, 0, LD.door.top, 0.0, 0.35, 'LAUND_DOOR_JAMB');
  boxPiece(g, alu, LD.door.x0, LD.door.x1, LD.door.top - 0.18, LD.door.top, 0.0, 0.35, 'LAUND_DOOR_HEAD');
  const hinge = new THREE.Group(); hinge.name = 'LAUND_DOOR_HINGE'; hinge.position.set(LD.door.hingeX, 0, 0.3); g.add(hinge);
  const leaf = new THREE.Group(); leaf.name = 'LAUND_DOOR_LEAF'; hinge.add(leaf);
  const lw = LD.door.leafW, lh = LD.door.leafH;
  for (const [x0, x1, y0, y1] of [[0, 0.24, 0.05, lh], [lw - 0.24, lw, 0.05, lh], [0, lw, lh - 0.3, lh], [0, lw, 0.05, 0.65]]) boxPiece(leaf, alu, x0, x1, y0, y1, -0.14, 0.0, 'LAUND_DOOR_FRAME');
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(lw - 0.48, lh - 0.95), glassMat()); dg.position.set(lw / 2, 0.65 + (lh - 0.95) / 2, -0.07); dg.name = 'LAUND_DOOR_GLASS'; leaf.add(dg);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, lw - 0.7, 14), alu); bar.rotation.z = Math.PI / 2; bar.position.set(lw / 2, 3.6, -0.42); leaf.add(bar);
  for (const x of [0.4, lw - 0.4]) { const m = rbox(0.14, 0.3, 0.3, alu, 0.04); m.position.set(x, 3.6, -0.27); leaf.add(m); }
  const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 12), alu); pull.position.set(lw - 0.45, 3.9, 0.2); leaf.add(pull);   // the outside pull
  for (const y of [3.3, 4.5]) { const m = rbox(0.1, 0.1, 0.22, alu, 0.03); m.position.set(lw - 0.45, y, 0.08); leaf.add(m); }
  const door = { hinge, leaf, setOpen(a = 0) { hinge.rotation.y = -a; g.updateMatrixWorld(true); } };   // + a = outward (+z)
  // the small bell: brass, on a curled bracket at the door head (inside, latch side); the leaf's top rail tips it
  const brassM = new THREE.MeshPhysicalMaterial({ color: C.brass, metalness: 0.95, roughness: 0.28, clearcoat: 0.3 });
  const bellPivot = new THREE.Group(); bellPivot.position.set(LD.door.x1 - 0.7, LD.door.top - 0.25, -0.35); g.add(bellPivot);
  const arm = rbox(0.06, 0.06, 0.4, alu, 0.02); arm.position.set(0, 0.05, 0.15); bellPivot.add(arm);
  const bellG = new THREE.Group(); bellPivot.add(bellG);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.17, 0.26, 18, 1, true), brassM); cup.position.y = -0.2; cup.material.side = THREE.DoubleSide; bellG.add(cup);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), brassM); cap.position.y = -0.07; bellG.add(cap);
  const bell = { group: bellG, setSwing(k = 0) { bellG.rotation.x = 0.6 * k; } };
  // ceiling: a white backing, square glowing panels edge to edge (6 x 9) on a light T-bar grid
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(LD.x1 - LD.x0 + 0.7, 22.7), matte(0xe5e4df, 0.9)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H + 0.02, -11); g.add(ceil);
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xf6f8fb, emissiveIntensity: 3.0, roughness: 0.9 });
  const tbar = plastic(0xdcdcd7, { roughness: 0.4, clearcoat: 0.2 });
  const [nx, nz] = LD.panels, pw = (LD.x1 - LD.x0) / nx, pd = 22 / nz;
  const panels = new THREE.InstancedMesh(new THREE.PlaneGeometry(pw - 0.16, pd - 0.16), panelMat, nx * nz); panels.name = 'CEILING_PANELS';
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) panels.setMatrixAt(i * nz + j, mtx.compose(V(LD.x0 + (i + 0.5) * pw, H - 0.03, -(j + 0.5) * pd), q, V(1, 1, 1)));
  g.add(panels);
  for (let i = 0; i <= nx; i++) boxPiece(g, tbar, LD.x0 + i * pw - 0.08, LD.x0 + i * pw + 0.08, H - 0.1, H, LD.zBack, 0, 'TBAR');
  for (let j = 0; j <= nz; j++) boxPiece(g, tbar, LD.x0, LD.x1, H - 0.1, H, -j * pd - 0.08, -j * pd + 0.08, 'TBAR');
  // a light-gray tile baseboard round the room
  const bbm = plastic(0xd2d3d0, { roughness: 0.4, clearcoat: 0.2 });
  boxPiece(g, bbm, LD.x0, LD.x0 + 0.06, 0, 0.32, LD.zBack, 0, 'BASEBOARD'); boxPiece(g, bbm, LD.x1 - 0.06, LD.x1, 0, 0.32, LD.zBack, 0, 'BASEBOARD');
  boxPiece(g, bbm, LD.x0, LD.x1, 0, 0.32, LD.zBack, LD.zBack + 0.06, 'BASEBOARD');
  // the machines: six washers (left wall, fronts to +x), six dryers in three stacks of two (right wall, fronts to -x)
  const washers = [], dryers = [];
  for (const z of LD.washers.z) {
    const m = machine({ w: LD.washers.w, h: LD.washers.h, depth: LD.washers.depth, doorY: LD.washers.doorY, doorR: LD.washers.doorR, drumDepth: 1.55, open: 1.9 });
    m.position.set(LD.washers.x, 0, z); g.add(m); washers.push({ group: m, door: m.userData.door, drum: m.userData.drum });
  }
  const D = LD.dryers;
  D.z.forEach((z, si) => [0, 1].forEach((lvl) => {
    const running = si === D.z.length - 1 && lvl === 1;
    const m = machine({ w: D.w, h: D.h, depth: D.depth, doorY: 1.5, doorR: D.doorR, drumDepth: 1.95, open: running ? 0 : 1.85, clothes: running });
    m.rotation.y = Math.PI; m.position.set(D.x, D.base + lvl * (D.h + 0.05), z); g.add(m); dryers.push({ group: m, door: m.userData.door, drum: m.userData.drum, running });
  }));
  const plinth = plastic(0xd9dad7, { roughness: 0.4 });
  boxPiece(g, plinth, D.x - D.depth + 0.15, D.x, 0, D.base, D.z[D.z.length - 1] - D.w / 2, D.z[0] + D.w / 2, 'DRYER_PLINTH');
  const run = dryers.find((d) => d.running);
  // the folding table, two molded plastic chairs
  const table = foldingTable(LD.table); g.add(table);
  const chairs = [moldedChair(), moldedChair()];
  chairs[0].position.copy(SPOTS_L.miloChair.pos); chairs[0].rotation.y = SPOTS_L.miloChair.yaw; chairs[0].name = 'CHAIR_MILO';
  chairs[1].position.copy(SPOTS_L.spareChair.pos); chairs[1].rotation.y = SPOTS_L.spareChair.yaw; chairs[1].name = 'CHAIR_SPARE';
  g.add(...chairs);
  // the back wall: the outlet at table height at the table's end, the breaker box beside it, the blank sign panel
  const outlet = new THREE.Group(); outlet.name = 'OUTLET';
  outlet.add(rbox(0.46, 0.68, 0.05, plastic(0xf4f3ef, { roughness: 0.4, clearcoat: 0.3 }), 0.02));
  for (const y of [0.15, -0.15]) for (const x of [-0.06, 0.06]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.01), new THREE.MeshBasicMaterial({ color: 0x2a2a2a })); sl.position.set(x, y, 0.028); outlet.add(sl); }
  outlet.position.copy(LD.outlet); g.add(outlet);
  const breaker = new THREE.Group(); breaker.name = 'BREAKER_BOX';
  const bm = new THREE.MeshPhysicalMaterial({ color: 0x8e9195, metalness: 0.35, roughness: 0.5 });
  breaker.add(rbox(1.1, 1.5, 0.24, bm, 0.04));
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.38, 0.01), new THREE.MeshStandardMaterial({ color: 0x7e8185, roughness: 0.5, metalness: 0.3 })); seam.position.z = 0.125; breaker.add(seam);
  const latch = rbox(0.08, 0.22, 0.06, bm, 0.02); latch.position.set(0.38, 0, 0.15); breaker.add(latch);
  breaker.position.copy(LD.breaker); g.add(breaker);
  const sign = new THREE.Group(); sign.name = 'SIGN_PANEL_BLANK';
  sign.add(rbox(LD.signSize[0], LD.signSize[1], 0.08, plastic(0xd5d7da, { roughness: 0.5, clearcoat: 0.2 }), 0.04));
  const inner = rbox(LD.signSize[0] - 0.2, LD.signSize[1] - 0.2, 0.02, plastic(0xe9eaec, { roughness: 0.5 }), 0.02); inner.position.z = 0.05; sign.add(inner);
  sign.position.copy(LD.sign); g.add(sign);
  // the laundry basket on the spare chair (B09 on: the phones came out of it)
  const basket = makeLaundryBasket(); basket.scale.setScalar(0.82); basket.position.set(SPOTS_L.spareChair.pos.x, 2.0, SPOTS_L.spareChair.pos.z + 0.1); basket.rotation.y = 0.2; basket.name = 'BASKET_ON_CHAIR'; g.add(basket);
  // the two phones (PHONE lock: plain black slabs, screens dark until they charge) on the table's end by the outlet,
  // plugged in: a white cable from each to the outlet. setPhones('outlet' | 'none')
  const phones = [], cables = [];
  const cableMat = plastic(0xf2f2ee, { roughness: 0.45, clearcoat: 0.2 });
  for (const [i, x] of [[0, -0.55], [1, 0.45]].map(([i, x]) => [i, x])) {
    const ph = deadPhone({ scale: 1 }); ph.rotation.set(-Math.PI / 2, 0, 0.12 * (i ? -1 : 1)); ph.position.set(x, LD.table.topY + 0.04, LD.table.z1 + 1.05 + i * 0.25); ph.name = 'PHONE_' + i; g.add(ph); phones.push(ph);
    const plug = V(LD.outlet.x + (i ? 0.06 : -0.06), LD.outlet.y + (i ? -0.15 : 0.15), LD.outlet.z + 0.12);
    const curve = new THREE.CatmullRomCurve3([V(x, LD.table.topY + 0.04, ph.position.z - 0.5), V(x * 0.7, LD.table.topY + 0.05, LD.table.z1 + 0.35), V(plug.x, LD.table.topY + 0.25, LD.outlet.z + 0.35), plug]);
    const cb = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.035, 6, false), cableMat); cb.name = 'PHONE_CABLE_' + i; g.add(cb); cables.push(cb);
    const head = rbox(0.12, 0.2, 0.16, cableMat, 0.03); head.position.copy(plug); head.position.z -= 0.04; cb.add(head);
  }
  const setPhones = (st = 'outlet') => { for (const o of [...phones, ...cables]) o.visible = st === 'outlet'; };
  // outside: the sidewalk (lit strip to the clean edge: the light-edge patch), the curb, the black street, the far view
  const SW = LD.sidewalk;
  const conc = concreteTexture(); conc.repeat.set((SW.x[1] - SW.x[0]) / 4.5, (SW.curb - SW.z0) / 4.5);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(SW.x[1] - SW.x[0], 0.2, SW.curb - SW.z0), new THREE.MeshStandardMaterial({ map: conc, roughness: 0.85 }));
  walk.position.set((SW.x[0] + SW.x[1]) / 2, -0.1 + 0.0, (SW.z0 + SW.curb) / 2); walk.position.y = -0.1; walk.name = 'SIDEWALK'; walk.receiveShadow = true; g.add(walk);
  const curb = boxPiece(g, matte(0x9d9b95, 0.85), SW.x[0], SW.x[1], -0.4, 0.0, SW.curb, SW.curb + 0.4, 'CURB');
  const st = new THREE.Mesh(new THREE.PlaneGeometry(200, LD.street.z[1] - LD.street.z[0]), matte(0x26272a, 0.9)); st.rotation.x = -Math.PI / 2; st.position.set(0, LD.street.y, (LD.street.z[0] + LD.street.z[1]) / 2); st.name = 'STREET'; g.add(st);
  const far = makeStreetViewLaund(); g.add(far);
  // Brody's green slide, on its side on the light's edge (B17-B18): the only thing left
  const slide = makeGreenSlide(); slide.position.copy(SPOTS_L.slide); slide.rotation.set(0, Math.PI / 2 - 0.15, Math.PI / 2); slide.position.y = 0.6; slide.visible = false; g.add(slide);   // its strap toward the street (to the line), its sole toward the shop
  function apply(st2 = {}) {
    door.setOpen(st2.laundromatDoorOpen || 0);
    bell.setSwing(st2.bell || 0);
    if (run) run.drum.rotation.x = st2.dryerAngle || 0;
    far.userData.setWindow(st2.aptWindow || 'lit');
    basket.visible = (st2.basket ?? 'chair') === 'chair';
    setPhones(st2.phones ?? 'outlet');
    slide.visible = st2.slide === 'edge';
    g.updateMatrixWorld(true);
    return st2;
  }
  const wild = (on = true) => { for (const o of g.children) if (o.name === 'LAUND_WALL_BACK' || (o.name === 'BASEBOARD' && Math.abs(o.position.z - LD.zBack - 0.03) < 0.05)) o.visible = !on;
    for (const o of [outlet, breaker, sign]) o.visible = !on; };
  Object.assign(g.userData, { wildBack: wild, phones, cables, setPhones, slide, door, bell, table, chairs, outlet, breaker, sign, washers, dryers, running: run, basket, farView: far, floor: fl, panels,
    setDryer(a) { if (run) run.drum.rotation.x = a; }, setAptWindow: far.userData.setWindow, apply, spots: SPOTS_L });
  apply(s);
  return g;
}

// ============================================================================================ the light edge (outside the glass)
// One shared uniform set: the strip lit flat (stripK, fading 12% toward the edge) up to a clean edge at z = edge, black
// (dark) past it; the facade above the shop fades out (topY); the sidewalk's far ends fade (sideX). Inside the shop
// (z < front) nothing changes. Objects flagged userData.noEdge (the far backdrops) are left alone.
export const EDGE_U = { uEdgeZ: { value: LAUND.sidewalk.edge }, uEdgeSoft: { value: 0.025 }, uFront: { value: 0.3 }, uDark: { value: 0.012 },
  uStrip: { value: 0.8 }, uTopY: { value: 14.0 }, uSideX: { value: 12.0 }, uCeil: { value: 12.2 } };
const EDGE_GLSL = `
varying vec3 vEdgeW;
uniform float uEdgeZ, uEdgeSoft, uFront, uDark, uStrip, uTopY, uSideX, uCeil;
float p4EdgeMask(vec3 p) {
  if (p.z < uFront && p.y < uCeil) return 1.0;
  float m = uStrip * (1.0 - 0.12 * clamp((p.z - uFront) / max(0.01, uEdgeZ - uFront), 0.0, 1.0));
  m *= 1.0 - smoothstep(uEdgeZ - uEdgeSoft, uEdgeZ + uEdgeSoft, p.z);
  m *= 1.0 - smoothstep(uTopY - 3.0, uTopY, p.y);
  m *= 1.0 - smoothstep(uSideX - 2.5, uSideX, abs(p.x));
  return max(m, uDark);
}
`;
export function lightEdgeMask(root, { edge = null } = {}) {
  if (edge !== null) EDGE_U.uEdgeZ.value = edge;
  const done = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q; q = q.parent) if (q.userData && q.userData.noEdge) return;
    for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!mat || done.has(mat) || mat.userData.p4Edge) continue;
      done.add(mat); mat.userData.p4Edge = true;
      const prev = mat.onBeforeCompile;
      mat.onBeforeCompile = (shader, r) => {
        if (prev) prev.call(mat, shader, r);
        Object.assign(shader.uniforms, EDGE_U);
        shader.vertexShader = 'varying vec3 vEdgeW;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\n vEdgeW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n vEdgeW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
        shader.fragmentShader = EDGE_GLSL + shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= p4EdgeMask(vEdgeW);\n#include <opaque_fragment>');
      };
      const key0 = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
      mat.customProgramCacheKey = () => key0() + '|p4edge';
      mat.needsUpdate = true;
    }
  });
}

// ============================================================================================ the shadowless rig
// The environment: the laundromat itself as an emissive box (glowing ceiling panels with their grid, white walls, a
// white floor, the dark glass front), so the image-based light comes from every side as it does in the room, and the
// glossy plastics mirror the panel grid.
let _laundEnv = null;
export function laundromatEnv(renderer, { panel = 2.2, wall = 0.78, floor = 0.8 } = {}) {
  const key = `${panel}|${wall}|${floor}`;
  if (_laundEnv && _laundEnv.key === key) return _laundEnv.tex;
  const env = new THREE.Scene();
  const cy = 4.6, cz = -9, CH = LAUND.ceilY;       // the env's viewpoint: mid-room, at head height
  const add = (geo, col, s, pos, rot = [0, 0, 0]) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(s), side: THREE.DoubleSide })); m.position.set(pos[0], pos[1] - cy, pos[2] - cz); m.rotation.set(...rot); env.add(m); };
  const LD = LAUND, RW = LD.x1 - LD.x0;
  add(new THREE.PlaneGeometry(RW, 22), 0xf2f1ec, floor, [0, 0, -11], [-Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(RW + 0.4, 22.4), 0x9a9a96, 1.0, [0, CH + 0.05, -11], [Math.PI / 2, 0, 0]);   // the grid between the panels
  const [nx, nz] = LD.panels, pw = RW / nx, pd = 22 / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) add(new THREE.PlaneGeometry(pw - 0.22, pd - 0.22), 0xf6f8fb, panel, [LD.x0 + (i + 0.5) * pw, CH - 0.02, -(j + 0.5) * pd], [Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(22, CH), 0xeeece6, wall, [LD.x0, CH / 2, -11], [0, Math.PI / 2, 0]);
  add(new THREE.PlaneGeometry(22, CH), 0xeeece6, wall, [LD.x1, CH / 2, -11], [0, -Math.PI / 2, 0]);
  add(new THREE.PlaneGeometry(RW, CH), 0xeeece6, wall, [0, CH / 2, -22], [0, 0, 0]);
  add(new THREE.PlaneGeometry(RW, CH), 0xeeece6, wall * 0.95, [0, CH / 2, 0], [0, Math.PI, 0]);
  // the machines' white fronts and their round steel drums (a band of slightly darker pale gray on each side wall)
  for (const [x, ry] of [[LD.x0 + 2.65, Math.PI / 2], [LD.x1 - 2.65, -Math.PI / 2]]) add(new THREE.PlaneGeometry(14, x < 0 ? 3.1 : 6.2), 0xdcdcd8, wall, [x, x < 0 ? 1.55 : 3.35, -13.2], [0, ry, 0]);
  // the night outside the glass: black panes in the front wall (the door, the wide window)
  add(new THREE.PlaneGeometry(3.6, 7.6), 0x000000, 1, [0, 3.95, -0.02], [0, Math.PI, 0]);
  add(new THREE.PlaneGeometry(LD.window.x1 - LD.window.x0, LD.window.y1 - LD.window.y0), 0x000000, 1, [(LD.window.x0 + LD.window.x1) / 2, (LD.window.y0 + LD.window.y1) / 2, -0.02], [0, Math.PI, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.02).texture;
  _laundEnv = { key, tex };
  return tex;
}
export const LAUND_LOOK = { tone: 'neutral', env: 1.0, hemi: 0.42, key: 0.55, keyDir: [0.25, 1, 0.45], exposure: 1.0, bloom: { strength: 0.25, radius: 0.4, threshold: 2.2 } };
export function laundromatLight(renderer, scene, { env = LAUND_LOOK.env, hemi = LAUND_LOOK.hemi, key = LAUND_LOOK.key, keyDir = LAUND_LOOK.keyDir, edge = LAUND.sidewalk.edge, envOpts = {}, tone = LAUND_LOOK.tone } = {}) {
  scene.background = new THREE.Color(0x000000); scene.fog = null;
  // the tone curve: the neutral curve keeps the whites clean and the toy colours saturated (ACES greys a white room)
  if (tone === 'neutral') renderer.toneMapping = THREE.NeutralToneMapping;
  const envTex = laundromatEnv(renderer, envOpts);
  scene.environment = envTex; scene.environmentIntensity = env;
  const h = new THREE.HemisphereLight(0xffffff, 0xe9e5dc, hemi); h.name = 'LAUND_HEMI'; scene.add(h);
  // ONE soft key with NO shadow: the ceiling's light, slightly from the front of the shop, for the forms' modelling
  const d = new THREE.DirectionalLight(0xfbfcff, key); d.position.set(...keyDir).multiplyScalar(20); d.target.position.set(0, 0, 0); d.castShadow = false; d.name = 'LAUND_KEY'; scene.add(d, d.target);
  EDGE_U.uEdgeZ.value = edge;
  const finish = () => {
    scene.traverse((o) => { if (o.isLight) o.castShadow = false; });   // nothing casts a shadow in here
    lightEdgeMask(scene);
  };
  return { name: 'laundromat', key: d, fill: h, env: envTex, finish };
}

// ============================================================================================ the apartment light states
function rimOnBlazer(scene, guest, k = 0.5) {
  const gp = guestPointsP3(guest);
  const rim = new THREE.RectAreaLight(0x6f86c8, k * 10, 5, 7);
  rim.position.copy(gp.hips.clone().add(V(-0.5, 4.5, -4.5))); rim.lookAt(gp.hips.clone().lerp(gp.neck, 0.6)); rim.name = 'P4_BLAZER_RIM'; scene.add(rim);
  return rim;
}
// The held / raised / dim beam: Part 3's S19 rig with `from` moved.
function beamRig(renderer, scene, apt, { from, aim = BEAM_AIM, guest = null, brody = null, camera = null, color = BEAM_HELD.color, intensity = BEAM_HELD.intensity,
  touch = true, brodyFill = true, rim = 0.5, name }) {
  const light = lightStateP3(renderer, scene, apt, 'flashlight', { camera, from, at: aim, intensity, angle: BEAM_HELD.angle, penumbra: BEAM_HELD.penumbra,
    fill: BEAM_HELD.fill, hemi: BEAM_HELD.hemi, color });
  const out = { name, key: light.key, fill: light.fill, from: from.clone(), aim: aim.clone(), rim: null, brodyFill: null, touch: null, finish: light.finish };
  if (guest && rim > 0) out.rim = rimOnBlazer(scene, guest, rim);
  if (guest && brody && brodyFill) {
    const bh = brodyHeadPoints(brody), tipLow = [0, 1, 2].map((f) => guestFingertip(guest, 'L', f)).sort((a, b) => a.y - b.y)[0];
    out.brodyFill = brodyOnlyFill(scene, { from, at: bh.top.clone().lerp(tipLow, 0.4).add(V(0.6, 0, 0)), exclude: [guest], intensity: FILL.intensity * (intensity / BEAM_HELD.intensity),
      color: FILL.color, angle: FILL.angle, penumbra: FILL.penumbra });
  }
  if (guest && touch) out.touch = beamTouch(scene, light.key, guest.userData.rig.fingersL[TIP_TOUCH.finger][3], { from, k: TIP_TOUCH.k, back: TIP_TOUCH.back }).userData.touch;
  return out;
}
export function lightStateP4(renderer, scene, root, name, o = {}) {
  if (name === 'black') return lightStateP3(renderer, scene, root, 'black');
  if (name === 'beam-held') return beamRig(renderer, scene, root, { ...o, from: o.from || BULB_HELD.clone(), name });
  if (name === 'beam-raised') return beamRig(renderer, scene, root, { ...o, from: o.from || beamFromRaise(o.raise ?? 1, o.to), name });
  if (name === 'beam-dim') {
    const k = clamp01(o.dim ?? 1);
    const col = new THREE.Color(BEAM_HELD.color).lerp(new THREE.Color(BEAM_DIM.color), k);
    return beamRig(renderer, scene, root, { ...o, from: o.from || beamFromRaise(o.raise ?? 1, o.to), color: col, intensity: BEAM_HELD.intensity * lerp(1, BEAM_DIM.k, k), name });
  }
  if (name === 'beam-propped') {
    const from = o.from || tvFlashlightPose().bulb, aim = o.aim || PROP_AIM;
    // closer than Milo was (about 6.4 to its middle vs 12 for the held beam): the same light on it at decay 1.5
    const I = (o.intensity ?? BEAM_HELD.intensity * BEAM_DIM.k) * Math.pow(from.distanceTo(aim) / BULB_HELD.distanceTo(BEAM_AIM), 1.5);
    const light = lightStateP3(renderer, scene, root, 'flashlight', { camera: o.camera, from, at: aim, intensity: I, angle: o.angle ?? PROP_CONE.angle, penumbra: o.penumbra ?? PROP_CONE.penumbra,
      fill: o.fill ?? 0.12, hemi: 0.04, color: o.color ?? BEAM_DIM.color });
    // Optional cheat, OFF by default (not needed: beamCoverage measures the TV-top beam's line as clear for 0.89 of its
    // samples, better than Part 3's held beam): opts.clearDoorway true leaves Brody's open leaf and the hinge-side casing
    // out of the beam's shadow map, if a shot ever finds a casing shadow on its near shin.
    if (o.clearDoorway === true) excludeFromShadow(light.key, doorwayBlockers(root));
    // CHEAT (the precedent is Part 3's beamTouch: its own arm kept a fingertip out of the held beam). The TV stands on its
    // right side, so its own right arm and shoulder would shadow its head, body and left leg from the TV top (beamCoverage:
    // 255 of 1016 samples, the head 39 of 40): a shadow is dark, so it would read as free to move. The frozen figure does
    // not RECEIVE shadows in this state (opts.selfShadow true turns the cheat off); it still CASTS its shadow on the room.
    const finish = (...a) => { const r = light.finish(...a); if (o.guest && o.selfShadow !== true) o.guest.traverse((m) => { if (m.isMesh) m.receiveShadow = false; }); return r; };
    const out = { name, key: light.key, fill: light.fill, from: from.clone(), aim: aim.clone(), rim: o.guest ? rimOnBlazer(scene, o.guest, o.rim ?? 0.5) : null, finish };
    return out;
  }
  if (name === 'street-night') {
    if ((o.where || 'window') === 'sidewalk') { const lt = laundromatLight(renderer, scene, o); lt.name = name; return lt; }
    // S06: the apartment at the bare window; no in-world light but the laundromat's far white glow (cold, low)
    const amb = darkAmbient(renderer, scene, { camera: o.camera || null, at: o.at || V(-11, 4.5, 6.4), fill: o.fill ?? 0.3, hemi: o.hemi ?? 0.07, env: 0.12, gleam: 0.3, fog: 0.008 });
    const glow = new THREE.RectAreaLight(0xe8eef8, o.glow ?? 2.4, 4.0, 3.5);
    glow.position.set(-12.6, 4.2, 6.4); glow.lookAt(-6, 6.4, 6.4); glow.name = 'STREET_GLOW_KEY'; scene.add(glow);
    return { name, key: glow, fill: amb.fill, finish: amb.finish };
  }
  if (name === 'corridor-dark') {
    const amb = darkAmbient(renderer, scene, { camera: o.camera || null, at: o.at || V(0, 3.5, -14), fill: o.fill ?? 0.28, hemi: o.hemi ?? 0.06, env: 0.1, gleam: 0.25, fog: 0.01 });
    const open = clamp01((o.open ?? 1.05) / 1.05);
    // the spill: the living room's warm glow (the propped beam) far down the hall, out through the open door
    const spill = new THREE.RectAreaLight(0xffb070, (o.spill ?? 7) * open, 3.4, 7.4);
    spill.position.set(0, 3.9, -13.7); spill.lookAt(0, 2.5, -19); spill.name = 'CORRIDOR_SPILL_KEY'; scene.add(spill);
    const hall = new THREE.PointLight(0xffa860, (o.hall ?? 9), 14, 1.6); hall.position.set(0, 4.5, -4.8); hall.name = 'LIVING_GLOW'; scene.add(hall);   // the far end of the hall glows
    return { name, key: spill, fill: amb.fill, hall, finish: amb.finish };
  }
  throw new Error('lightStateP4: unknown light state ' + name);
}
function doorwayBlockers(apt) {
  const out = [];
  const leaf = apt.userData.doors && apt.userData.doors.brody && apt.userData.doors.brody.leaf; if (leaf) out.push(leaf);
  const grp = apt.getObjectByName('BEDROOM_DOOR_BRODY');
  if (grp) for (const c of grp.children) if (c.isMesh && c.position.x < -1.3) out.push(c);   // the hinge-side casing (local -x)
  apt.traverse((o) => { if (o.name === 'WALL_PIECE' && o.isMesh) { const b = new THREE.Box3().setFromObject(o); if (b.min.x > 6.9 && b.max.z <= 4.75 && b.max.z > 3) out.push(o); } });
  return out;
}
// Its reaching arm minus the hand: the sleeve, the cuff, the elbow and the bare forearm (S02's no-shadow cheat; the hand
// and the three fingers keep their shadows).
export function forearmMeshes(guest, side = 'L') {
  const r = guest.userData.rig, arm = side === 'L' ? r.armL : r.armR, wrist = side === 'L' ? r.wristL : r.wristR, out = [];
  arm.traverse((o) => { if (!o.isMesh) return; for (let q = o; q && q !== arm; q = q.parent) if (q === wrist) return; out.push(o); });
  return out;
}
export function excludeFromShadow(light, roots) {
  const sc = light.shadow.camera, zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const root of roots) root.traverse((o) => {
    if (!o.isMesh) return;
    const prev = o.onBeforeShadow;
    o.onBeforeShadow = function (renderer, object, camera, shadowCamera, ...rest) {
      if (shadowCamera === sc) object.modelViewMatrix.copy(zero); else if (prev) prev.call(this, renderer, object, camera, shadowCamera, ...rest);
    };
  });
}

// ============================================================================================ poses
// Toy sit: the rigid legs straight out over the seat's front edge; hips on the seat (seatY), facing yaw.
export function sitOnSeat(fig, { x, z, yaw = 0, seatY = 2.0, lean = 0.06, spread = 0.06 } = {}) {
  const r = fig.userData.rig;
  r.legL.rotation.set(-Math.PI / 2 + lean, 0, spread); r.legR.rotation.set(-Math.PI / 2 + lean, 0, -spread);
  r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
  fig.rotation.set(0, yaw, 0); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true);
  const hip = r.legL.getWorldPosition(V()).add(r.legR.getWorldPosition(V())).multiplyScalar(0.5);
  fig.position.set(x - hip.x, seatY + 0.5 * fig.scale.y - hip.y + 0.01, z - hip.z);
  fig.updateMatrixWorld(true);
  return fig;
}
// Brody 'cross-legged' on the table top: a toy can't cross its legs, so the legs go out in a wide V along the top.
export function brodyOnTable(brody, { x = SPOTS_L.brodyTable.x, z = SPOTS_L.brodyTable.z, yaw = SPOTS_L.brodyTable.yaw, spread = 0.42, lean = 0.1 } = {}) {
  return sitOnSeat(brody, { x, z, yaw, seatY: LAUND.table.topY, lean, spread });
}
// Brody bent over the white floor: his RIGHT (wristband) hand palm-down over it, his LEFT foot (the green slide) lifted
// forward off the floor so he can look under it. A toy bend: the torso tips forward about the hips, the legs stay straight.
// hinge 'front' (S09's review fix): the torso folds over the front edge of its hips (0, 2, 0.5) instead of their middle,
// so its lower front edge no longer sinks into his shorts.
export function brodyFloorHand(brody, { pos = SPOTS_L.floorHand, yaw = 0, bend = 1.3, lift = 0.45, side = 0.35, hand = null, look = -0.15, hinge = 'hip' } = {}) {
  const r = brody.userData.rig;
  standAt(brody, pos, yaw);
  r.body.rotation.set(bend, 0, 0); r.body.position.set(0, 2 - 2 * Math.cos(bend), -2 * Math.sin(bend));
  if (hinge === 'front') { const hy = 2.02, hz = 0.53;   // just off the shorts' top front edge (no coincident faces)
    r.body.position.set(0, hy - hy * Math.cos(bend) + hz * Math.sin(bend), hz - hy * Math.sin(bend) - hz * Math.cos(bend));
    // the legs are the body's children: keep each hip pivot where it stood (root frame (x, 2, 0)), so the legs stay put
    const qi = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -bend);
    for (const leg of [r.legR, r.legL]) leg.position.copy(V(leg.position.x, 2, 0).sub(r.body.position).applyQuaternion(qi)); }
  r.legR.rotation.set(-bend, 0, -0.04);
  r.legL.rotation.set(-bend - lift, 0, side);                        // the green slide lifted, forward and out to his left
  r.head.rotation.set(look, 0, 0);
  brody.updateMatrixWorld(true);
  // the right hand: palm-down a little above the floor, out in front of him and to his right
  const tgt = hand ? hand.clone() : brody.localToWorld(V(-0.9, 0.0, 2.5)).setY(0.55);
  aimLimbP4(r.armR, tgt);
  aimLimbP4(r.armL, brody.localToWorld(V(1.7, 1.2, 2.0)));
  brody.updateMatrixWorld(true);
  const fb = new THREE.Box3().setFromObject(r.legR);                  // the standing foot (the blue slide) on the floor
  brody.position.y -= fb.min.y; brody.updateMatrixWorld(true);
  return brody;
}
const _DOWN = V(0, -1, 0);
export function aimLimbP4(limb, target, twist = 0) {
  limb.parent.updateWorldMatrix(true, false);
  const t = target.clone().applyMatrix4(limb.parent.matrixWorld.clone().invert()).sub(limb.position).normalize();
  limb.quaternion.setFromUnitVectors(_DOWN, t);
  if (twist) limb.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), twist));
  limb.updateWorldMatrix(false, true);
}
