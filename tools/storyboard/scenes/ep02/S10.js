// S10 (Part 2 story v2; B14 0:45.48, the first 0.3 s, then the hard cut to black): extreme close-up of Milo's propped
// phone at 1%, 5:58 AM. A local three.js storyboard mockup (not AI output).
// Composition: on the hall floor from Milo's side (between his knees and the propped phone), the lens just above the
// floorboards, looking along the floor at the phone standing tilted back against the black sneaker. The phone's
// blank screen glows in the upper middle of the frame (it fills about half the width; its centre at y ~700 of 1920)
// over the black sneaker's toe, its cold glow pooling on the glossy floor in the foreground; behind it, the open
// closet door's white louvres, softly out of focus (the flashlight on the phone's back burns away from us, into the
// closet). The screen stays BLANK: the edit lays the '1%' battery over it.
// START (S10.png, B14 t 0): the phone on: screen and flashlight lit.
// END (S10-end.png, B14 t 0.35, just after it dies at 0.3): the same frame in the 'dark' ambient: the screen black
//   glass, the flashlight out, the bounce gone; only the phone's black silhouette against the dim blue louvres. Near-
//   black. (The edit hard-cuts to full black on the death frame; this frame is the 3D reference for it.)
// LIGHT: start: propLook (the flashlight, the closet bounce, the screen glow as the key on the floor, a faint cold
//   fill). End: darkAmbient only (no in-world source). The death is one cut: no flicker, no fade.
//
// CHARACTER LOCKS: none in frame (Milo is behind the lens).
//
// MOTION PLAN (step 4; local seconds of B14): camera locked off, focus on the screen. 0.0-0.3: the phone on, the edit's
//   battery '1%' blinks on the screen. 0.3: everything off in one frame (setOn 0 + the dark ambient), then the edit's
//   black (0.3-1.3). Nothing moves.
// params (still mode): { tag: ''|'end', t, cam, look, fov, fill, screen, ap, exposure, report }
import * as THREE from 'three';
import { setupState, proppedPhoneRig } from '../../lib/ep02v2-set.js';
import { setV2, propLook, propMotes, darkLook, miloOnFloor, matteFace, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';

const CAM = V(-2.9, 0.35, -7.4), LOOK = V(-0.5, 0.35, -8.45), FOV = 36;
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "XCU Milo's propped phone at 1% (the screen blank), floor level; it dies at 0.3 s" };

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end' || !!params.end;
  const t = params.t ?? (end ? 0.35 : 0.0);
  const s = setupState('S10', { beat: 'B14', t });
  const on = !!s.phoneOn;
  const scene = new THREE.Scene();
  setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.02, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);
  const milo = miloOnFloor(scene); // out of frame (behind the lens), here for his shadow and the bounce
  let rig, finish, motes = () => {};
  if (on) {
    const pl = propLook(renderer, scene, { fill: params.fill ?? 0.5, bounce: 2.2, beamLen: 7.5, beamK: 0.05, beamR: 1.2, screen: params.screen ?? 0.9 });
    rig = pl.rig; finish = pl.finish; motes = propMotes(scene, camera, rig, { H });
  } else {
    const dl = darkLook(renderer, scene, { camera, at: LOOK, fill: params.fill ?? 0.8, hemi: params.hemi ?? 0.2 });
    rig = proppedPhoneRig(scene, { cone: false }); rig.setOn(0); finish = dl.finish;
  }
  finish(); matteFace(milo);
  if (params.report) console.error('REPORT ' + JSON.stringify({ on, px: pixels(camera, W, H, { phone: rig.phone.position, led: rig.flash.ledPos }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: rig.phone.position, aperture: params.ap ?? 0.003, maxblur: 0.012, exposure: params.exposure ?? 1.2, setState: (tt) => motes(tt) });
}
