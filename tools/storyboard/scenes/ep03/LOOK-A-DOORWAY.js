// LOOK-A-DOORWAY (Part 3 look test, NOT a shot): Milo's bedroom door open in the dark at 5:59 AM, and the Late Guest
// standing a few steps back inside the bedroom, stooped under the ceiling: readable only as a silhouette with a faint
// cold rim from the bedroom window (pre-dawn) and the brass glint of the peephole in its head. Local three.js render
// (makeGuestHero), not AI output.
// CAMERA: low in the living room (y 2.4), ~6 units off the door, looking up through the doorway; the lintel frames
//   the head. LIGHT: one key = the bedroom window's faint pre-dawn glow (visible at the left of the opening), plus the
//   Part 2 'dark' ambient's invisible cold fill from the camera side (it puts the brass glint on the peephole).
// params: cam, look, fov, gx, gz (the Guest's feet), hips, head, rim (window light), fill, hemi, exposure, brody (0/1)
import * as THREE from 'three';
import { makeGuestHero, makeBrody } from '../../lib/figures.js';
import { setupState } from '../../lib/ep02v2-set.js';
import { setV2, darkLook, shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { openBedroom, bowGuest, bedroomWindowLight, V } from './look-set.js';

export default async function ({ W, H, params, renderer }) {
  const s = setupState('S12', { beat: 'B20', t: 0 });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const bed = openBedroom(apt, { open: params.open ?? 1.65, win: 'predawn' });
  const guest = makeGuestHero(); scene.add(guest);
  const P = bowGuest(guest, { pos: V(params.gx ?? -6.8, 0, params.gz ?? -11.0), hips: params.hips ?? 0.6, head: params.head ?? 0.5, legs: 0.05 });
  const r = guest.userData.rig;
  r.armR.rotation.x += 0.12; r.armL.rotation.x += 0.05; // the arms hang a hair forward of plumb (the stoop's weight)
  guest.updateMatrixWorld(true);
  if (params.brody) { const b = makeBrody({ sandals: false }); b.position.set(-4.7, 0, -1.0); b.rotation.y = Math.PI + 0.25; scene.add(b); }
  const camera = new THREE.PerspectiveCamera(params.fov ?? 56, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : V(-5.1, 2.4, 2.0)); camera.lookAt(params.look ? V(...params.look) : V(-6.5, 5.4, -6)); camera.updateMatrixWorld(true);
  const dl = darkLook(renderer, scene, { camera, at: P.head.clone(), fill: params.fill ?? 0.18, hemi: params.hemi ?? 0.06 });
  bedroomWindowLight(scene, 'predawn', { at: P.head.clone().add(V(0, -2, 0)), intensity: params.rim ?? 40 });
  // the brass glint: a narrow, faint cold kick from the camera side on the head only (the dark fill's private reflection)
  const kick = new THREE.SpotLight(0x8aa8e8, params.kick ?? 10, 0, params.kickA ?? 0.022, 0.6, 1.5); kick.position.copy(camera.position).add(V(1.2, 1.0, 0)); kick.target.position.copy(P.peephole); scene.add(kick, kick.target);
  dl.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify(pixels(camera, W, H, { head: P.head, top: P.top, peep: P.peephole, lintel: V(-6.6, 7.25, -4.0), hips: P.hips })));
  return shotBake(renderer, scene, camera, W, H, { focus: P.peephole, aperture: params.ap ?? 0.0005, exposure: params.exposure ?? 1.25 });
}
