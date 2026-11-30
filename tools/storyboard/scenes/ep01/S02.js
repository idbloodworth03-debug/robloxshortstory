// S02 (0:01.45-0:03.2): close-up of Milo frozen in the dark apartment, slow push-in. He stands a few steps from the
// kitchen (his S03 mark), holding his phone low at chest height with both hands, its blank screen glowing cold blue up
// into his face. Behind him, soft and out of focus but clearly a home: the trimmed opening into the entry hallway,
// the hallway walls and coats, and at its far end the front door with the warm orange strip under it (strip ON);
// Milo's bedroom door and a framed picture on the front wall. Key: the cold phone glow from below.
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, aimLimb, handPos, blankPhone, phoneGlow, blindsTexture, bake } from '../../lib/helpers-g1.js';

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0;
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: params.hemi ?? 0.3, sky: 0x223864, ground: 0x0c0806, fog: 0.012, fogColor: 0x050912 });
  const env = nightEnv(renderer, scene, { intensity: 0.22, warm: 0.6, cold: 1.0, warmDir: [0.4, -0.1, -1], coldDir: [-1, 0.5, 0.6] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  apt.userData.strip.material.emissiveIntensity = 9; // a hot warm line that survives the blur

  // Milo on his S03 mark, turned toward the kitchen/camera, frozen
  const milo = makeMilo();
  const P = params.pos || [-5.4, -1.8]; // his S03 mark, cheated 0.6 toward the kitchen so the hallway door clears his shoulder
  milo.position.set(P[0], 0, P[1]);
  const CAM = new THREE.Vector3(...(params.cam || [-7.0, 5.3, 9.0]));
  milo.rotation.y = Math.atan2(CAM.x - P[0], CAM.z - P[1]) + (params.ry ?? 0.12); // toward camera, a touch to his left
  scene.add(milo);
  const rig = milo.userData.rig;
  rig.head.rotation.set(0.08, 0, 0); // chin a touch down toward the phone
  milo.updateMatrixWorld(true);
  const chest = new THREE.Vector3(); rig.torso.getWorldPosition(chest);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(milo.quaternion);
  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(milo.quaternion); // his left
  // both block hands hold the phone low at chest height, in front of him (screen up, tipped toward his face)
  const holdAt = chest.clone().addScaledVector(fwd, 1.5).add(new THREE.Vector3(0, -0.45, 0));
  aimLimb(rig.armR, holdAt.clone().addScaledVector(side, -0.42));
  aimLimb(rig.armL, holdAt.clone().addScaledVector(side, 0.42));
  const hp = handPos(rig.armR).add(handPos(rig.armL)).multiplyScalar(0.5);
  const head = new THREE.Vector3(); rig.head.getWorldPosition(head);
  const phone = blankPhone({ scale: 1.15, glow: params.glow ?? 0x5a8cff, intensity: params.si ?? 0.6 }); // cold blue screen, not a white card
  phone.position.copy(hp).add(new THREE.Vector3(0, 0.26, 0)).addScaledVector(fwd, 0.04);
  { // screen faces up, tipped a little away from him (he still sees it from above); the phone's top points away from him
    const z = new THREE.Vector3(0, 1, 0).addScaledVector(fwd, params.tilt ?? 0.35).normalize(); // held low and nearly flat, so the lens sees the blue screen
    const y = fwd.clone().addScaledVector(z, -fwd.dot(z)).normalize();
    phone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); }
  scene.add(phone);
  await phoneGlow(scene, phone, { color: 0xa8c4ff, rect: params.rect ?? 3, point: 0.6, dist: 2.5, offset: 0.3, scale: 1.15 });
  // the screen's glow on his face (soft cold key from the phone, aimed up at the face)
  const faceKey = new THREE.SpotLight(0xbcd0ff, params.key ?? 16, 6, 0.42, 0.9, 1.8);
  faceKey.position.copy(phone.position).add(new THREE.Vector3(0, 0.1, 0)).addScaledVector(fwd, 0.1);
  faceKey.target.position.copy(head).add(new THREE.Vector3(0, 0.2, 0));
  scene.add(faceKey, faceKey.target);

  // cold rim from behind-above (the moonlit hallway side) to separate hair and shoulders from the background
  const back = fwd.clone().negate();
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 14, 14, 0.35, 1, 1.4);
  rim.position.copy(head).addScaledVector(back, 4.5).addScaledVector(side, -1.5).add(new THREE.Vector3(0, 3.5, 0));
  rim.target.position.copy(head).add(new THREE.Vector3(0, -0.6, 0)); scene.add(rim, rim.target);
  // moonlight through the blinds of the left-wall window: a faint slatted sliver across the front wall behind him
  const moon = new THREE.SpotLight(0xa9c6ff, params.moon ?? 220, 40, 0.2, 0.4, 1.0);
  moon.position.set(LAYOUT.room.x0 + 0.4, 6.4, 6.4);
  moon.target.position.set(-1.0, 4.6, LAYOUT.room.z0);
  moon.map = blindsTexture({ slats: 8, duty: 0.45 });
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);
  // deep blue night fill in the hallway so its walls, coats and door read as shapes, never a black void
  const hall = new THREE.PointLight(0x3c5ca0, params.hall ?? 26, 18, 1.3); hall.position.set(0, 7.8, -9.5); scene.add(hall);
  // a whisper of cold fill from the camera side so the charcoal hoodie and arms read as gray plastic, not black
  const front = new THREE.SpotLight(0x8aa6e0, params.front ?? 5, 20, 0.3, 1, 1.2);
  front.position.copy(CAM).add(new THREE.Vector3(0, 1.0, 0)); front.target.position.copy(chest); scene.add(front, front.target);
  metalEnv(scene, env, 2.5);

  // camera: in front of him from the window/kitchen side, eye level, long lens, looking past him down the hallway: the
  // front door stands upright beside his left shoulder with its trim, peephole, deadbolt, knob, mail slot and the warm
  // strip at the floor, the switched-off hallway ceiling light above it, Milo's bedroom door on the front wall at left
  const camera = new THREE.PerspectiveCamera(params.fov || 34, W / H, 0.1, 100);
  const look = head.clone().add(new THREE.Vector3(...(params.look || [0.68, -0.56, 0.14]))); // his face left of centre, the front door upright beside his shoulder
  camera.position.copy(CAM).lerp(look, t * 0.12); // slow push-in
  camera.lookAt(look);
  if (params.lit) scene.add(new THREE.AmbientLight(0xffffff, 1.2));
  const out = bake(renderer, scene, camera, W, H, { bokeh: params.nob ? null : { focus: camera.position.distanceTo(head), aperture: params.ap ?? 0.0007, maxblur: 0.008 }, bloom: { strength: 0.35, radius: 0.45, threshold: 0.95 } });
  return { ...out, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp || 1.2 };
}
