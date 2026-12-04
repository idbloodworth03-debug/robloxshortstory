// S12 (Part 2 story v2; B19 from 'If' at 2.986 s to its end 4.83 s, then B20 0:69.70-74.40 = the FREEZE on this
// shot's last frame): Brody's side of Milo's bedroom door in the pitch dark ('dark' ambient, 5:59 AM). The final shot.
// A local three.js storyboard mockup (not AI output).
// Composition (review fix: closer, lower and on the latch side; was a high medium-wide over the couch with the fridge
// and its note in frame and the hand hidden behind the sleeve): close on the door from Brody's side, the lens level at
// his elbow height (y 3.6), just off his right shoulder toward the hall mouth (the latch side, his RIGHT), with a lens
// shift (view offset 0.17) instead of a pitch so the door's verticals stay parallel. His right arm reaches across to the
// knob and reads in profile: the yellow sleeve, the bare forearm, the orange wristband as a band on the wrist, the block
// hand closed on the knob's hinge-side half with the brass showing on its latch side. Above them, the new brass
// peephole in its ring of broken paint. Brody stands on the hinge side of the door (a step left of the knob), his back
// to us at 3/4, head turned a little to the knob; his beanie and shoulder fill the frame's left edge.
// C5 (the freeze): the peephole ~(434, 218) and the knob ~(539, 670) of 1080x1920 at 100%, so after the edit's 120%
// punch (centred on the hand) the hand and the peephole stay above y 700 and below the top UI, and the end card
// (x 85-915, y 715-1275) is clear of the action. That vertical span (the peephole 2.81 units above the knob) sets the
// scale: the door can't be much bigger than this without pushing one of them out of the punched frame.
// CHEATS (VIDEO_RULES B5): the knob 1.8x and the peephole 1.4x (key props, never shown at their true size here). The
// fridge's rules note is hidden for this shot (the fridge's front face is unlit, at the frame's top-left edge behind
// his beanie), so no lined paper shows while Brody opens a door. The orange wristband keeps a faint glow of its own
// colour (emissive 0.12), as the brass's private reflection: in the dark it would otherwise read as red-brown.
// START (S12.png, B19 t 2.986, the cut on 'If'): Brody standing at the door, facing it, his right hand coming up
//   from his side (not on the knob yet).
// END (S12-end.png, B20 t 0 = the freeze): the wristband hand closed on the knob, the wrist a quarter turned (a 0.42
//   rad twist of the block hand: a full 90-degree twist of a square block reads as no twist at all).
// LIGHT: the 'dark' ambient only (darkAmbient, no in-world source: no lamp, no moon, no dawn). Review fix: its cold
//   fill now hangs far back, straight behind the lens (fill 1.0 from (-4.0, 3.6, 8.5)), not ~7 units from the door, so
//   the door sits at the dark section's common level (door mid-tone luma ~30, as S01/S11/S13). The peephole's and the
//   knob's brass catch a little light (softBrassEnv + peepholeGleam 0.6), so the peephole is the brightest small thing
//   in frame for the red circle.
//
// CHARACTER LOCKS (figures.js makeBrody): Brody 1.1/1.08/1.1, red-orange beanie, yellow shirt, red shorts, white
//   sneakers (sandals: false, as from Part 1 S09 on), the orange wristband on his RIGHT wrist. Seen from behind at 3/4:
//   his face (awake) is not in frame.
//
// MOTION PLAN (step 4; S12 runs 1.85 s of B19, then the freeze):
//   camera   LOCKED OFF (C5: the final shot is static; the edit adds the 120% punch on the freeze, centred on the hand).
//   0-0.9    (from 'If') the right hand rises from his side toward the knob (EASE.inOut).
//   ~1.22    ('too', 4.21 s into B19) the hand closes on the knob.
//   1.22-1.85 the wrist twists 0 -> 0.42 rad (a quarter of a knob turn), and holds.
//   B20      the frozen last frame (tag 'end').
// params (still mode): { tag: ''|'end', beat, t, turn, cam, look, fov, shift, fill, hemi, at, fillCam, band, kick, kickA,
//   kickFrom, brass, gleam, knobS, peepS, bx, bz, yaw, grip, twist, sx, sy, sz, noteDebug, ap, exposure, report }
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { aimLimb, handPos } from '../../lib/helpers-g4.js';
import { setupState, brodyHandOnKnob, peepholeGleam, PEEPHOLE_BEDROOM } from '../../lib/ep02v2-set.js';
import { softBrassEnv, litMetal } from '../../lib/ep02v2-s0107.js';
import { setV2, darkLook, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';

const CAM = V(0.2, 3.6, 0.56), LOOK = V(-5.6, 3.6, -3.8), FOV = 74; // level, at Brody's elbow height; SHIFT lifts the frame
const SHIFT = 0.17;
const TURN = 0.42;
const KNOB_S = 1.8, PEEP_S = 1.4;          // B5 cheat
const STANCE = { bx: -1.4, bz: 2.0, yaw: -0.15 }; // Brody's start spot (from the knob; reachTo then walks him onto the grip) and yaw
const GRIP = V(-0.6, 0.1, 0.12), TWIST = -0.6;  // the hand on the knob's hinge side (the brass shows on its latch side); the arm rolled so the pale forearm and the band's side face the lens (creator-pass fix: at 0.35 the end-on forearm read as a black box)
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "close on Milo's bedroom door from Brody's side, latch side: his wristband hand closes on the knob under the new peephole (locked off; the freeze)" };

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end' || !!params.end;
  const beat = params.beat || (end ? 'B20' : 'B19');
  const t = params.t ?? (end ? 0 : 2.986);
  const s = setupState('S12', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const door = apt.userData.bedroomDoor;
  door.knob.scale.setScalar(params.knobS ?? KNOB_S);
  door.peephole.scale.setScalar(params.peepS ?? PEEP_S);
  apt.updateMatrixWorld(true);
  // B5 cheat: the fridge's front face is at the frame's top-left edge, unlit (black) and mostly behind Brody's beanie;
  // its rules note is hidden for this shot so no lined paper can show there at all (SCRIPT: never the full note in
  // Part 2, and rule 1 stays off screen while Brody opens a door). params.noteDebug = 1 paints it red instead.
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note;
    if (n) { if (params.noteDebug) n.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: 0xff0000 }); }); else n.visible = false; } }
  const cam = params.cam ? V(...params.cam) : CAM;
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(cam); camera.lookAt(params.look ? V(...params.look) : LOOK);
  const shift = params.shift ?? SHIFT; // a lens shift (view offset) instead of a pitch: the door's verticals stay parallel
  if (shift) camera.setViewOffset(W, H, 0, shift * H, W, H);
  camera.updateMatrixWorld(true);

  const brody = makeBrody({ sandals: false }); // makeBrody scales him 1.1/1.08/1.1
  scene.add(brody);
  const knob = door.knob.getWorldPosition(V(0, 0, 0));
  brody.position.set(knob.x + (params.bx ?? STANCE.bx), 0, knob.z + (params.bz ?? STANCE.bz));
  const grip = knob.clone().add(params.grip ? V(...params.grip) : GRIP);
  brodyHandOnKnob(brody, { knob, turn: end ? (params.turn ?? TURN) : 0, yaw: params.yaw ?? STANCE.yaw, grip, twist: params.twist ?? TWIST });
  const r = brody.userData.rig;
  r.head.rotation.set(0.1, -0.35, 0); // his head turned a little to the knob (his right)
  if (!end) { // the hand coming up from his side, not on the knob yet
    aimLimb(r.armR, brody.localToWorld(V(params.sx ?? 0.95, params.sy ?? 0.9, params.sz ?? 1.0)));
    r.wrist.rotation.set(0, 0, 0);
  }
  brody.updateMatrixWorld(true);

  // the dark ambient's cold fill far back behind the lens (as S11), at the dark section's common level
  // (straight behind the door, far back: the fridge's front face, edge-on to it, stays black at the frame's left edge)
  const dl = darkLook(renderer, scene, { camera: { position: params.fillCam ? V(...params.fillCam) : V(-4.0, 3.6, 8.5) }, at: params.at ? V(...params.at) : V(-6.2, 4.4, -3.8),
    fill: params.fill ?? 1.0, hemi: params.hemi ?? 0.2 });
  // a faint, narrow cold kick from high on the hall-mouth side (B6: no pure-black void; no visible source) on his
  // forearm, band and hand, so the orange band reads as orange in the dark (its pool on the door is small and dim)
  const handW = handPos(r.armR);
  // the orange wristband keeps a faint glow of its own colour (a storyboard cheat, as the brass's private reflection):
  // in the dark ambient it would otherwise read as dark red-brown, and the band IS the freeze's identity tell
  r.armR.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0xff6a13) {
    o.material = o.material.clone(); o.material.emissive.setHex(0xff6a10); o.material.emissiveIntensity = params.band ?? 0.12; } });
  const kick = new THREE.SpotLight(0x8aa8e8, params.kick ?? 25, 0, params.kickA ?? 0.14, 1.0, 2);
  kick.position.copy(params.kickFrom ? V(...params.kickFrom) : handW.clone().add(V(4.0, 3.0, 3.0))); kick.target.position.copy(handW); scene.add(kick, kick.target);
  dl.finish();
  const brassEnv = softBrassEnv(renderer, { panel: 1.0 });
  litMetal(door.peephole, brassEnv, params.brass ?? 2.6);
  litMetal(door.knob, brassEnv, params.brass ?? 2.6);
  peepholeGleam(door.peephole, params.gleam ?? 0.6);

  if (params.report) console.error('REPORT ' + JSON.stringify(pixels(camera, W, H, {
    peephole: PEEPHOLE_BEDROOM, knob, hand: handPos(r.armR), head: r.head.getWorldPosition(V(0, 0, 0)), doorTop: V(-6.6, 7.25, -3.72), hingeTop: V(-8.1, 7.25, -3.72),
    hingeFloor: V(-8.1, 0, -3.72), latchFloor: V(-5.1, 0, -3.72), feet: brody.position, shoulder: r.armR.getWorldPosition(V(0, 0, 0)),
    noteNear: V(-8.18, 6.2, -2.5), noteFar: V(-8.18, 6.2, -1.5), fridgeEdge: V(-8.2, 6.2, -3.7),
  })));
  return shotBake(renderer, scene, camera, W, H, { focus: knob, aperture: params.ap ?? 0.0005, exposure: params.exposure ?? 1.2 });
}
