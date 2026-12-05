// S03 (Part 3; B02 and B05): MEDIUM on Milo in the pitch dark, sitting on the hall floor with his back against the
// coat-hook wall, the open closet beside him: Part 2's S13 composition (the same lens, the same curled-up pose), now on
// the Part 3 set. A local three.js storyboard mockup (not AI output, not a final frame).
// START (S03.png, B02 t 0.7): both hands clamped over his mouth (k 1), the scared decal, eyes wide, head square to the
//   lens: he heard 'Brody?' go out into the dark and can't make a sound.
// B05 (S03-b05.png, B05 t 0.7, before 'six'): his hands coming down off his mouth (state
//   miloHandsK, about halfway), his eyes going to the living-room window (off frame left, past the hall mouth): the idea.
// LIGHT 'dark' only (the render fill from behind the lens, REVIEW: fill 0.84 (Part 2 S13's 0.6 + 40%), hemi 0.16, and a
//   faint cold rim on his hands from frame left, sourceless; no lamp, no phone light, no beam). The monster and Brody are not in this hall (they're at Milo's doorway in the living room).
// CHARACTER LOCKS (figures.js makeMilo, as Part 2): tan skin, messy black hair, charcoal hoodie, black joggers, white
//   socks (dimmed, matte), no shoes.
// params: { tag: '' | 'b05', beat, t, k, cam, look, fov, fill, hemi, rim, exposure, report }
import * as THREE from 'three';
import { setupStateP3, makeApartmentP3, lightState, WINDOW } from '../../lib/ep03-set.js';
import { matteHair, sockAlbedo, miloHandsOverMouth } from '../../lib/ep02v2-set.js';
import { miloOnFloor, matteFace, lookAt, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';
import { setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { P, v3 } from './s0110-stage.js';

const CAM = [3.3, 4.4, -9.4], LOOK = [-2.9, 0.8, -10.0], FOV = 66; // ep02/S13's lens, tilted down ~12 deg: his face and hands sit above the
// caption band (head ~y 540, hands over his mouth ~y 700-900, hands at k 0.5 ~y 960-1120 of 1920; Part 2's framing put
// the hands at 1100-1320, in the 1150-1270 band). The bottom third is the dark hall floor (under the UI anyway).
const LEAN_FWD = 0.17, KNEES = 0.42;                                   // ep02/S13: curled up, knees raised
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: 'medium on Milo on the hall floor in the dark by the open closet (Part 2 S13\'s lens): hands over his mouth; B05 they come down' };

export default async function ({ W, H, params, renderer }) {
  const b05 = params.tag === 'b05';
  const beat = params.beat || (b05 ? 'B05' : 'B02');
  const t = params.t ?? 0.7;
  const s = setupStateP3('S03', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const camera = new THREE.PerspectiveCamera(P(params, 'fov', FOV), W / H, 0.05, 100);
  camera.position.copy(v3(P(params, 'cam', CAM))); camera.lookAt(v3(P(params, 'look', LOOK))); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene);
  const r = milo.userData.rig;
  { // curled up (ep02/S13): torso forward about the hips, legs raised toward his chest
    const lean = -LEAN_FWD, kn = KNEES;
    r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
    r.legL.rotation.x = -Math.PI / 2 + lean - kn; r.legR.rotation.x = -Math.PI / 2 + lean - kn;
    r.armR.rotation.set(-0.9, 0, 0.1); r.armL.rotation.set(-0.9, 0, -0.1);
    milo.updateMatrixWorld(true);
  }
  // B05: eyes (head) toward the window, off frame left through the hall mouth
  const look = b05 ? lookAt(milo, WINDOW.inside.clone(), { maxYaw: 0.75, maxPitch: 0.2 }) : null;
  const k = P(params, 'k', s.miloHandsK);
  const hands = miloHandsOverMouth(milo, { k, face: null });
  setFace(milo, FACE_VARIANTS.miloScared);
  matteFace(milo); matteHair(milo); sockAlbedo(milo, 0.3);
  milo.updateMatrixWorld(true);

  const head = r.head.getWorldPosition(V(0, 0, 0));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: head.clone().add(V(0, -0.5, 0)), fill: P(params, 'fill', 0.84), hemi: P(params, 'hemi', 0.16), fog: 0.012 });
  { // REVIEW: a faint cold rim on his hands and face from the hall-mouth side (frame left), sourceless like the fill
    const rim = new THREE.SpotLight(0x7f97d8, P(params, 'rim', 14), 0, 0.45, 0.8, 1.6);
    rim.position.copy(head.clone().add(V(0.6, 2.2, 2.6))); rim.target.position.copy(head.clone().add(V(0.2, -0.8, 0))); scene.add(rim, rim.target);
  }
  L.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, k, look, gap: hands && hands.gap !== undefined ? +hands.gap.toFixed(3) : null,
    px: pixels(camera, W, H, { head, feet: V(-0.7, 0.3, -10.0), leafEdge: V(0.68, 3.0, -10.45) }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: head, aperture: 0.0004, exposure: P(params, 'exposure', 1.25) });
}
