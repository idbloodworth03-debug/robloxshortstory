// LOOK-C-HEAD (Part 3 look test, NOT a shot): close on the Late Guest's head. A blank putty-gray cylinder, no face,
// and the one thing in it: a brass door peephole, sunk in a dimple. The head is tipped a little toward the lens (the
// stoop), the top of the too-small navy blazer and its gray V at the bottom of frame. Local three.js render
// (makeGuestHero), not AI output.
// STAGING: the Guest as in LOOK-B (stepped out of Milo's bedroom doorway into the living room, stooped under the
//   ceiling); the dark open doorway behind it. LIGHT: one key = a cold phone flashlight from below camera-left (the
//   brothers' phone), plus the Part 2 'dark' ambient and the bedroom window's faint dawn glow behind as a rim.
// params: dist, drop (camera below the head), side (camera yaw offset), fov, hips, head, yaw, key, keyFrom, rim, exposure
import * as THREE from 'three';
import { makeGuestHero } from '../../lib/figures.js';
import { setupState } from '../../lib/ep02v2-set.js';
import { setV2, darkLook, shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { openBedroom, bowGuest, bedroomWindowLight, V } from './look-set.js';

export default async function ({ W, H, params, renderer }) {
  const s = setupState('S12', { beat: 'B20', t: 0 });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  openBedroom(apt, { open: params.open ?? 1.65, win: 'dawn' });
  const guest = makeGuestHero(); scene.add(guest);
  const yaw = params.yaw ?? 0.3;
  const P = bowGuest(guest, { pos: V(params.gx ?? -7.2, 0, params.gz ?? -3.0), yaw, hips: params.hips ?? 0.5, head: params.head ?? 0.62, legs: 0.06 });
  const r = guest.userData.rig;
  r.head.rotation.z = params.tilt ?? -0.08; // a small, wrong tilt
  guest.updateMatrixWorld(true);
  const head = r.head.localToWorld(V(0, 0.62, 0)); // the head's middle (the group origin is its base)
  const peep = r.peephole.getWorldPosition(V(0, 0, 0));
  // the camera: on the peephole's axis, a little below and to the side
  const fwd = V(Math.sin(yaw + (params.side ?? -0.22)), 0, Math.cos(yaw + (params.side ?? -0.22)));
  const camPos = head.clone().addScaledVector(fwd, params.dist ?? 6.2).add(V(0, -(params.drop ?? 1.6), 0));
  const camera = new THREE.PerspectiveCamera(params.fov ?? 38, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : camPos);
  camera.lookAt(params.look ? V(...params.look) : head.clone().add(V(0, -0.55, 0))); camera.updateMatrixWorld(true);
  const dl = darkLook(renderer, scene, { camera, at: head.clone(), fill: params.fill ?? 0.16, hemi: params.hemi ?? 0.08, fog: 0.004 });
  // the key: a phone flashlight held low, camera-left (cold white, narrow, hot centre)
  const kf = params.keyFrom ? V(...params.keyFrom) : camera.position.clone().add(V(-1.9, -2.8, 0.2).applyAxisAngle(V(0, 1, 0), yaw));
  const key = new THREE.SpotLight(0xe4ecff, params.key ?? 14, 0, params.keyA ?? 0.2, 0.75, 1.4);
  key.position.copy(kf); key.target.position.copy(head.clone().add(V(0, -0.2, 0))); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005;
  scene.add(key, key.target);
  bedroomWindowLight(scene, 'dawn', { at: head.clone(), intensity: params.rim ?? 26 });
  dl.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify({ top: +P.top.y.toFixed(2), px: pixels(camera, W, H, { head, peep, top: P.top }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: peep, aperture: params.ap ?? 0.0012, maxblur: 0.01, exposure: params.exposure ?? 1.25, bloom: { strength: 0.32, radius: 0.5, threshold: 0.9 } });
}
