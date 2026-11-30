// S02 (0:01.45-0:03.2): close-up of Milo in the pitch-dark apartment, slow push-in. He stands frozen in the living
// room, holding his phone low at chest height, its blank screen glowing cold blue up into his face. Background: the
// dark, out-of-focus apartment; far behind him the warm orange strip under the front door glows at the end of the
// hallway (continuity: strip ON). Light: the cold phone glow from below is the only key light.
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, aimLimb, handPos, blankPhone, phoneGlow, bake } from '../../lib/helpers-g1.js';

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0;
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: 0.12, sky: 0x1f3260, fog: 0.022, fogColor: 0x040810 });
  const env = nightEnv(renderer, scene, { intensity: 0.22, warm: 0.6, cold: 1.0, warmDir: [0, -0.1, -1], coldDir: [0, -0.7, 1] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  apt.userData.couch.visible = false; // storyboard cheat: the couch would sit between camera and Milo
  const strip = apt.userData.strip; strip.material.emissiveIntensity = 8; // reads as a hot warm line through the blur

  // Milo stands frozen in the living room, back to the hallway, turned a little toward camera
  const milo = makeMilo();
  milo.rotation.y = 0.22;
  milo.position.set(-1.1, 0, 0.2);
  scene.add(milo);
  const rig = milo.userData.rig;
  rig.head.rotation.x = 0.1; // chin slightly down toward the phone
  milo.updateMatrixWorld(true);
  const chest = new THREE.Vector3(); rig.torso.getWorldPosition(chest);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(milo.quaternion);
  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(milo.quaternion); // his left
  // both block hands hold the phone low at chest height, in front of his chest (screen up, tipped toward his face)
  const holdAt = chest.clone().addScaledVector(fwd, 1.45).add(new THREE.Vector3(0, -0.6, 0));
  aimLimb(rig.armR, holdAt.clone().addScaledVector(side, -0.46));
  aimLimb(rig.armL, holdAt.clone().addScaledVector(side, 0.46));
  const hp = handPos(rig.armR).add(handPos(rig.armL)).multiplyScalar(0.5);
  const head = new THREE.Vector3(); rig.head.getWorldPosition(head);
  const phone = blankPhone({ scale: 1.15, intensity: 2.6 });
  phone.position.copy(hp).add(new THREE.Vector3(0, 0.27, 0)).addScaledVector(fwd, 0.05);
  // screen faces up (a touch toward camera so its glow reads); the phone's top points away from him
  { const z = new THREE.Vector3(0, 1, 0).addScaledVector(fwd, 0.22).normalize();
    const y = fwd.clone().addScaledVector(z, -fwd.dot(z)).normalize();
    phone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); }
  scene.add(phone);
  await phoneGlow(scene, phone, { color: 0x8fb8ff, rect: 8, point: 1.0, dist: 3, offset: 0.3, scale: 1.15 });
  // the screen's glow on his face (cinematographer's cheat: a soft cold key from the phone, aimed up at the face)
  const faceKey = new THREE.SpotLight(0x6c98ff, 30, 6, 0.36, 0.85, 1.8);
  faceKey.position.copy(phone.position).add(new THREE.Vector3(0, 0.1, 0)); faceKey.target.position.copy(head).add(new THREE.Vector3(0, 0.15, 0));
  scene.add(faceKey, faceKey.target);

  // a cold rim from behind-above (moonlit room) to separate hair and shoulders from the dark background
  const rim = new THREE.SpotLight(0x7f9fe0, 10, 16, 0.4, 1, 1.5);
  rim.position.set(-3.5, 8.0, -6.0); rim.target.position.copy(head).add(new THREE.Vector3(0, -0.5, 0)); scene.add(rim, rim.target);
  // faint cold night fill from the window side so blacks stay deep blue-black
  const fill = new THREE.PointLight(0x3b5a9a, 4, 14, 1.6); fill.position.set(-6, 7.5, 5); scene.add(fill);
  // cold moon sliver on the hallway's left wall (far background accent)
  const moon = new THREE.SpotLight(0xa9c6ff, 120, 40, 0.035, 0.5, 1.0);
  moon.position.set(4.5, 8.5, 3.0); moon.target.position.set(LAYOUT.hall.x0, 4.5, -8.0); scene.add(moon, moon.target);
  metalEnv(scene, env, 2.5);

  // camera: in the living room, looking back at him toward the hallway. Head upper-middle, phone glow below.
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
  const look = head.clone().add(new THREE.Vector3(0.25, -1.0, 0));
  const camPos = look.clone().add(new THREE.Vector3(1.5, 1.0, 9.2));
  camera.position.copy(camPos).lerp(look, t * 0.12); // slow push-in
  camera.lookAt(look);
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(head), aperture: 0.0018, maxblur: 0.01 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.15 };
}
