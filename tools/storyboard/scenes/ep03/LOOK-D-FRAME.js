// LOOK-D-FRAME (Part 3 look test, NOT a shot): night. Milo's bedroom door stands open on black; out of the dark, the
// Late Guest's hand has come round the latch-side door frame: the gray forearm out of a navy cuff, the wrist turned
// hard round the corner, three extra-long gray fingers (one joint too many) laid across the casing and onto the
// living-room wall. Everything else of it is in the dark of the bedroom. Local three.js render (makeGuestHero), not AI.
// STAGING: the whole Guest stands stooped just inside the bedroom (behind the wall, in the dark), its left arm angled
//   down through the opening by the latch jamb; the wrist's world orientation is set so the hand turns the corner
//   (fingers along +x, palm to the wall). LIGHT: one key = a cold phone flashlight from the living room (camera side),
//   narrow, on the hand; plus the Part 2 'dark' ambient and the bedroom window's faint pre-dawn glow inside.
// params: cam, look, fov, wrist ([x,y,z] world), armDir (wrist->shoulder), yaw, droop (fingers' tilt), curl, key, keyA,
//   keyFrom, rim, exposure, top ([cx,cz,half] debug), report
import * as THREE from 'three';
import { makeGuestHero, curlGuestFingers, guestFingertip, GUEST_HERO } from '../../lib/figures.js';
import { setupState } from '../../lib/ep02v2-set.js';
import { setV2, darkLook, shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { aimLimb } from '../../lib/helpers-g4.js';
import { openBedroom, bowGuest, bedroomWindowLight, debugTop, V } from './look-set.js';

export default async function ({ W, H, params, renderer }) {
  const s = setupState('S12', { beat: 'B20', t: 0 });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  openBedroom(apt, { open: params.open ?? 1.65, win: 'predawn' });
  const guest = makeGuestHero(); scene.add(guest);
  const r = guest.userData.rig;
  // the wrist sits in front of the opening by the latch jamb (x -5.1), level with the casing's face (z -3.71): the
  // fingers lie across the casing (J1 on it), turn down round its outer edge (J2) and lie flat on the wall (J3)
  const WR = V(...(params.wrist ?? [-6.2, 5.55, -3.6]));
  const S = WR.clone().addScaledVector(V(...(params.armDir ?? [-0.3, 0.55, -0.78])).normalize(), GUEST_HERO.wristY);
  const yaw = params.yaw ?? 0.35, head = params.head ?? 0.3;
  // stoop until the left shoulder is at S's height, then slide the figure so it is at S
  let lo = 0.0, hi = 1.2, hips = 0.5;
  for (let i = 0; i < 24; i++) { hips = (lo + hi) / 2; bowGuest(guest, { pos: V(0, 0, 0), yaw, hips, head, legs: 0.05 }); if (r.armL.getWorldPosition(V(0, 0, 0)).y > S.y) lo = hips; else hi = hips; }
  const sh0 = r.armL.getWorldPosition(V(0, 0, 0));
  bowGuest(guest, { pos: V(S.x - sh0.x, 0, S.z - sh0.z), yaw, hips, head, legs: 0.05 });
  aimLimb(r.armL, WR, params.twist ?? 0); guest.updateMatrixWorld(true);
  // the wrist turned round the corner: fingers along +x (tilted down by `droop`), palm (local -z) to the wall (-z)
  const basis = new THREE.Matrix4().makeBasis(V(0, 1, 0), V(-1, 0, 0), V(0, 0, 1));
  const qWant = new THREE.Quaternion().setFromRotationMatrix(basis).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -(params.droop ?? 0.12)));
  const qParent = new THREE.Quaternion(); r.wristL.parent.getWorldQuaternion(qParent);
  r.wristL.quaternion.copy(qParent.invert().multiply(qWant));
  curlGuestFingers(guest, 'L', params.curl ?? [[0.02, 0.04, 0.7, -0.62], [0.0, 0.03, 0.68, -0.6], [0.03, 0.05, 0.72, -0.64]], { spread: params.spread ?? 0.1 });
  guest.updateMatrixWorld(true);
  const tips = [0, 1, 2].map((f) => guestFingertip(guest, 'L', f));
  if (params.top) return debugTop(scene, W, H, params.top);
  const camera = new THREE.PerspectiveCamera(params.fov ?? 48, W / H, 0.05, 100);
  camera.position.copy(V(...(params.cam ?? [-3.0, 6.4, 1.6]))); camera.lookAt(V(...(params.look ?? [-4.9, 5.2, -3.8]))); camera.updateMatrixWorld(true);
  const dl = darkLook(renderer, scene, { camera, at: WR.clone(), fill: params.fill ?? 0.14, hemi: params.hemi ?? 0.05 });
  const key = new THREE.SpotLight(0xe4ecff, params.key ?? 15, 0, params.keyA ?? 0.26, 0.7, 1.4);
  key.position.copy(V(...(params.keyFrom ?? [-3.3, 4.2, 0.4]))); key.target.position.copy(WR.clone().add(V(params.keyX ?? 1.3, -0.1, -0.2)));
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  scene.add(key, key.target);
  bedroomWindowLight(scene, 'predawn', { at: V(-6.6, 5, -5), intensity: params.rim ?? 9 });
  dl.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify({ hips: +hips.toFixed(3), pos: [+guest.position.x.toFixed(2), +guest.position.z.toFixed(2)], tips: tips.map((t) => [+t.x.toFixed(2), +t.y.toFixed(2), +t.z.toFixed(2)]), px: pixels(camera, W, H, { wrist: WR, tip1: tips[1] }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: WR.clone().add(V(0.5, 0, 0)), aperture: params.ap ?? 0.0012, maxblur: 0.01, exposure: params.exposure ?? 1.25, bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 } });
}
