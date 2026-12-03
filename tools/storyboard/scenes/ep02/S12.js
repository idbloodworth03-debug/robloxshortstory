// S12 (Part 2 story v2; B19 from 'If' at 2.986 s to its end 4.83 s, then B20 0:69.70-74.40 = the FREEZE on this
// shot's last frame): Brody's side of Milo's bedroom door in the pitch dark ('dark' ambient, 5:59 AM). The final shot.
// A local three.js storyboard mockup (not AI output).
// Composition: high and behind Brody's right shoulder, from the living room over the couch's left end (the couch
// beside the bedroom door, the folded throw on its arm, Brody's spot until a minute ago). The whole door stands in
// the upper half of the frame: the new brass peephole high on it (y ~274 of 1920, centre), the knob a third of the way
// down (y ~620), Brody from behind on the hinge side, his RIGHT arm out to the knob, the orange wristband on the wrist.
// Why not tighter: C5 (the freeze) needs the key action above y 700 after the 120% punch-in and the end card
// (x 85-915, y 715-1275) clear, and the peephole (y 6.21) sits 2.8 units above the knob (y 3.4). Both above y 700
// with the peephole below the top UI means the door is ~13 units of frame tall at the door, so the door fills the
// upper half rather than the frame. Below y 700: Brody's legs, the floor and the couch back (dark, defocused), all
// under the card and the CTA captions.
// START (S12.png, B19 t 2.986, the cut on 'If'): Brody standing at the door, facing it, his right hand coming up
//   from his side (not on the knob yet).
// END (S12-end.png, B20 t 0 = the freeze): the wristband hand closed on the knob, the wrist a quarter turned (a 0.42
//   rad twist of the block hand: a full 90-degree twist of a square block reads as no twist at all). Brass peeks out
//   on the hand's latch side (the knob at 1.5x, as Part 1 S20).
// LIGHT: the 'dark' ambient only (darkAmbient, no in-world source: no lamp, no moon, no dawn; the camera-side cold
//   fill aimed at the door's upper half). The peephole's and the knob's brass catch a little light (softBrassEnv +
//   peepholeGleam 0.6, as S01), so the peephole is the brightest small thing in frame for the edit's red circle.
//
// CHARACTER LOCKS (figures.js makeBrody): Brody 1.1/1.08/1.1, red-orange beanie, yellow shirt, red shorts, white
//   sneakers (sandals: false, as from Part 1 S09 on), the orange wristband on his RIGHT wrist. Seen from behind: his
//   face (awake) is not in frame.
//
// MOTION PLAN (step 4; S12 runs 1.85 s of B19, then the freeze):
//   camera   LOCKED OFF (C5: the final shot is static; the edit adds the 120% punch on the freeze, centred on the hand).
//   0-0.9    (from 'If') the right hand rises from his side toward the knob (EASE.inOut).
//   ~1.22    ('too', 4.21 s into B19) the hand closes on the knob (the knob scale 1.5).
//   1.22-1.85 the wrist twists 0 -> 0.42 rad (a quarter of a knob turn), and holds.
//   B20      the frozen last frame (tag 'end').
// params (still mode): { tag: ''|'end', beat, t, turn, cam, look, fov, fill, hemi, at, brass, gleam, ap, exposure, report }
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { aimLimb } from '../../lib/helpers-g4.js';
import { setupState, brodyHandOnKnob, peepholeGleam, PEEPHOLE_BEDROOM } from '../../lib/ep02v2-set.js';
import { softBrassEnv, litMetal } from '../../lib/ep02v2-s0107.js';
import { setV2, darkLook, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';

const CAM = V(1.5, 7.6, 7.0), LOOK = V(-6.0, -0.5, -3.8), FOV = 68;
const TURN = 0.42;
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "Brody's side of Milo's bedroom door: his wristband hand closes on the knob under the new peephole (locked off; the freeze)" };

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end' || !!params.end;
  const beat = params.beat || (end ? 'B20' : 'B19');
  const t = params.t ?? (end ? 0 : 2.986);
  const s = setupState('S12', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const door = apt.userData.bedroomDoor;
  door.knob.scale.setScalar(1.5);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);

  const brody = makeBrody({ sandals: false }); // makeBrody scales him 1.1/1.08/1.1
  scene.add(brody);
  door.knob.updateMatrixWorld(true);
  const knob = door.knob.getWorldPosition(V(0, 0, 0));
  brodyHandOnKnob(brody, { knob, turn: end ? (params.turn ?? TURN) : 0 });
  const r = brody.userData.rig;
  if (!end) { // the hand coming up from his side, not on the knob yet
    aimLimb(r.armR, brody.localToWorld(V(params.sx ?? 0.95, params.sy ?? 0.9, params.sz ?? 1.0)));
    r.wrist.rotation.set(0, 0, 0);
  }
  brody.updateMatrixWorld(true);

  // the cold fill hangs over the couch's left end (not behind the lens), so the near couch back stays darker than the door
  const fillFrom = { position: params.fillCam ? V(...params.fillCam) : V(-3.0, 6.0, 1.0) };
  const dl = darkLook(renderer, scene, { camera: fillFrom, at: params.at ? V(...params.at) : V(-6.4, 4.6, -3.8), fill: params.fill ?? 1.6, hemi: params.hemi ?? 0.24 });
  dl.finish();
  const brassEnv = softBrassEnv(renderer, { panel: 1.0 });
  litMetal(door.peephole, brassEnv, params.brass ?? 2.6);
  litMetal(door.knob, brassEnv, params.brass ?? 2.6);
  peepholeGleam(door.peephole, params.gleam ?? 0.6);

  if (params.report) console.error('REPORT ' + JSON.stringify(pixels(camera, W, H, {
    peephole: PEEPHOLE_BEDROOM, knob, head: r.head.getWorldPosition(V(0, 0, 0)), doorTop: V(-6.6, 7.25, -3.72), feet: brody.position,
  })));
  return shotBake(renderer, scene, camera, W, H, { focus: knob, aperture: params.ap ?? 0.0005, exposure: params.exposure ?? 1.25 });
}
