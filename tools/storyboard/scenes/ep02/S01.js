// S01 (Part 2 story v2; B01 0:00.00-0:02.48 + B02 0:02.48-0:04.06 = the hook, one 4.06 s take; the SAME take again in
// B18 after the cut on the late third knock, 1.85 s into B18): EXTREME CLOSE-UP of Milo's bedroom door in the pitch
// dark ('dark' ambient, 5:59 AM). A local three.js storyboard mockup (not AI output).
// Composition: square on to the door's upper panel (the door faces +z: looking -z from the living room, +x = screen
// RIGHT, the hinge stile screen LEFT), the camera 1.46 below the peephole (about a toy figure's eye height) looking
// up at it (~24 deg). The small round brass peephole that was never there sits high on the door (y 6.21, the closet
// peephole's height, well above a toy figure's head), in a ring of broken paint and crazing cracks, in the upper-middle
// of the frame (centre ~y 860 of 1920: clear of the top-left corner clock and of the caption band y 1150-1270). Above
// it: the upper panel's moulding (~y 510) and the door's top edge against the head trim (~y 165), so it reads as HIGH
// on a door. Nothing else: no figure, no hand.
// START (S01.png, t 0 = B01 frame 0, the late third knock: the leaf is mid-jolt, invisible in a still).
// BLINK (S01-blink.png, t 1.5 = 'me' in B01): the lens dark (setOpen 0); 4 frames in the cut.
// END (S01-end.png, t 4.06 = B02's last frame): the very slow push-in done (10% of the distance, eased).
// LIGHT: the 'dark' ambient (darkAmbient: no in-world source at all: no lamp, no moon, no dawn): a blue-black base, a
// faint cold area fill from the camera side and a cold hemisphere. The brass catches a little light: its own dim
// neutral reflection (a soft panel high behind the lens in a dark room), so the brass head is the brightest thing in
// frame and reads as brass, not as a lamp. The door paint stays dark blue-gray. No bloom on anything but the gleam.
//
// CHARACTER LOCKS: none in frame.
//
// MOTION PLAN (for step 4; local seconds of the take; the same take is used in B01-B02 and in B18 from its cut):
//   camera   locked off, one straight push toward the peephole: 10% of the distance (EASE.inOut over 4.06 s), focus on
//            the brass every frame.
//   f0       the late third knock: the leaf jolts toward the lens (apt.apply: state.knock), full on f1, gone by ~f6.
//   'me'     (B01 ~1.42-1.55 s) the lens goes dark for exactly 4 frames and comes back: setOpen(0) (B18: the same).
//   no other movement.
// params (still mode): { tag: ''|'blink'|'end', t (take seconds), blink (0|1), push (0..1), fill, hemi, brass, exp,
//   fov, report }
import * as THREE from 'three';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';
import { report, darkenCeiling, floors } from '../../lib/helpers-g4.js';
import { makeApartmentV2, v2State, darkAmbient, peepholeGleam, PEEPHOLE_BEDROOM, BEDROOM_DOOR } from '../../lib/ep02v2-set.js';
import { softBrassEnv, litMetal } from '../../lib/ep02v2-s0107.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAKE = 4.06;                      // B01 + B02 (the B18 use is the same take, 3.98 s of it)
const P = PEEPHOLE_BEDROOM.clone();     // (-6.6, 6.21, -3.72), facing +z
const LOOK = V(P.x, 6.08, P.z);          // aimed a hair under the lens: it sits at y ~860 of 1920, the door top at ~165
const CAM0 = V(P.x + 0.1, 4.75, P.z + 2.97); // below the lens (a toy figure's eye height is ~5), looking up at it
const PUSH = 0.10;
const FOV = 38;
export const CAMERA = { pos: [CAM0.x, CAM0.y, CAM0.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "XCU: the new peephole high on Milo's bedroom door, pitch dark (push-in 10%)" };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const t = params.t ?? (tag === 'end' ? TAKE : tag === 'blink' ? 1.5 : 0);
  const beat = t < 2.48 ? 'B01' : 'B02';
  const st = v2State(beat, beat === 'B01' ? t : t - 2.48);
  const scene = new THREE.Scene();
  const apt = makeApartmentV2(st);
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }
  const ud = apt.userData;
  const ph = ud.bedroomPeephole;

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 80);
  const k = params.push ?? EASE.inOut(remap(t, 0, TAKE));
  const cam0 = params.cam ? V(...params.cam) : CAM0, look = params.look ? V(...params.look) : LOOK;
  camera.position.copy(cam0).lerp(look, PUSH * k);
  camera.lookAt(look);
  camera.updateMatrixWorld(true);

  const amb = darkAmbient(renderer, scene, { camera, at: P, fill: params.fill ?? 0.42, hemi: params.hemi ?? 0.2, fog: 0 });
  amb.finish(scene);
  // the brass catches a little light: a dim neutral reflection (no source in frame), so it reads as brass
  litMetal(ph, softBrassEnv(renderer, { panel: params.panel ?? 1.0 }), params.brass ?? 2.6);
  peepholeGleam(ph, params.gleam ?? 0.6);
  const blink = params.blink ?? (tag === 'blink' ? 1 : 0);
  ph.userData.setOpen(blink ? 0 : 1);

  report(params, camera, W, H, { peephole: P, doorTop: V(P.x, 7.25, P.z), knob: ud.bedroomDoor.knob.getWorldPosition(V(0, 0, 0)), slabL: V(BEDROOM_DOOR.slabX[0], 6.2, P.z), slabR: V(BEDROOM_DOOR.slabX[1], 6.2, P.z) });
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(P), aperture: 0.0012, maxblur: 0.008 }, bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.05, vignette: 0.5 }, exposure: params.exp ?? 1.2,
    update() { live.frame(t, () => {}, 1); },
  };
}
