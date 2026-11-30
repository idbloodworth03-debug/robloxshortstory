// S05 (0:09.8-0:12.5): medium-wide, static, the living-room couch at night; the entry hallway is out of frame.
// Brody lies on his back along the worn beige couch, legs up on the armrest (one blue, one green slide sandal),
// holding his glowing phone above his face with both hands. Orange beanie, orange wristband on his RIGHT wrist.
// Light: the cold blue glow of the phone on his face is the key; the room is dark (faint moonlight slats only).
// params.fallback = 1 renders the fallback start frame (Brody sits upright holding the phone in both hands).
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, aimLimb, handPos, blankPhone, phoneGlow, blindsTexture, bake } from '../../lib/helpers-g1.js';
import { plastic, rbox } from '../../lib/materials.js';

export default async function ({ W, H, params, renderer }) {
  const fallback = !!params.fallback;
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: 0.32, sky: 0x203462, fog: 0.012, fogColor: 0x040810 });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: 0.2, cold: 1.0, coldDir: [-1, 0.5, 0.4] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const cx = LAYOUT.couch.x, cz = LAYOUT.couch.z;

  const brody = makeBrody({ sandals: true });
  const rig = brody.userData.rig;
  let phoneTarget, face = new THREE.Vector3();
  if (!fallback) {
    // lying on his back along the couch: head toward +x (screen left), legs up on the -x armrest (screen right)
    const lie = new THREE.Group(), roll = new THREE.Group();
    brody.rotation.x = -Math.PI / 2;
    roll.add(brody); lie.add(roll);
    roll.rotation.z = 0.28; // rolled a little onto his right side, toward camera
    lie.rotation.set(0, -Math.PI / 2, 0.1); // head end a touch higher (propped on a cushion)
    lie.position.set(cx - 3.45, 3.0, cz - 0.15);
    scene.add(lie);
    // legs raised onto the armrest
    rig.legR.rotation.x = -0.42; rig.legL.rotation.x = -0.36;
    rig.legL.rotation.z = 0.06; rig.legR.rotation.z = -0.04;
    rig.head.rotation.set(-0.2, -0.45, 0); // chin tucked, face turned toward camera and the phone
    // throw pillow under his head
    const pillow = rbox(1.6, 0.6, 2.0, plastic(0x5a6068, { roughness: 0.85, clearcoat: 0.05 }), 0.28);
    pillow.position.set(cx + 2.75, 2.75, cz - 0.15); pillow.rotation.z = 0.25; scene.add(pillow);
    scene.updateMatrixWorld(true);
    rig.head.getWorldPosition(face);
    // phone held up above his chest (toward his feet), so his arms frame the grin instead of covering it
    phoneTarget = face.clone().add(new THREE.Vector3(...(params.ph || [-1.75, 1.9, -0.15])));
    aimLimb(rig.armR, phoneTarget.clone().add(new THREE.Vector3(0, -0.2, -0.55)));
    aimLimb(rig.armL, phoneTarget.clone().add(new THREE.Vector3(0, -0.2, 0.55)));
  } else {
    // fallback: sits upright on the couch, phone in both hands at chest height
    brody.position.set(cx - 0.2, 0.75, cz - 0.15);
    brody.rotation.y = Math.PI; // faces the door (-z)
    rig.legR.rotation.x = 1.45; rig.legL.rotation.x = 1.45; // thighs forward along the seat (a cheat: one-piece legs)
    scene.add(brody);
    scene.updateMatrixWorld(true);
    rig.head.getWorldPosition(face);
    phoneTarget = face.clone().add(new THREE.Vector3(0, -1.8, -1.6));
    aimLimb(rig.armR, phoneTarget.clone().add(new THREE.Vector3(0.48, -0.2, 0)));
    aimLimb(rig.armL, phoneTarget.clone().add(new THREE.Vector3(-0.48, -0.2, 0)));
    rig.head.rotation.x = 0.3;
  }
  // the phone between his hands, blank screen facing his face
  const hp = handPos(rig.armR).add(handPos(rig.armL)).multiplyScalar(0.5);
  const phone = blankPhone({ scale: 1.3, intensity: 2.6 });
  phone.position.copy(hp).add(fallback ? new THREE.Vector3(0, 0.3, 0) : new THREE.Vector3(0, -0.1, 0));
  phone.lookAt(face);
  scene.add(phone);
  await phoneGlow(scene, phone, { color: 0x8fb8ff, rect: 10, point: 2.0, dist: 4, offset: 0.35, scale: 1.3 });
  const faceKey = new THREE.SpotLight(0x6c98ff, 34, 7, 0.42, 0.85, 1.7);
  faceKey.position.copy(phone.position); faceKey.target.position.copy(face); scene.add(faceKey, faceKey.target);

  // faint cold moonlight through the blinds, raking across the couch from the window on the left wall
  const moon = new THREE.SpotLight(0xa9c6ff, 300, 40, 0.22, 0.35, 1.0);
  moon.position.set(LAYOUT.room.x0 + 0.3, 6.2, 6.5);
  moon.target.position.set(cx - 0.8, 3.0, cz - 0.2);
  moon.map = blindsTexture({ slats: 8, duty: 0.45 });
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);
  const fill = new THREE.PointLight(0x4664a8, 16, 20, 1.4); fill.position.set(cx + 2, 8.5, cz - 6); scene.add(fill);
  metalEnv(scene, env, 2.0);

  // camera: high three-quarter from the front-left of the couch (hallway behind camera, out of frame)
  // lying version: from the kitchen end, high, looking up the couch: sandals on the armrest nearest camera,
  // his body runs up-frame to the grin lit by the phone. The hallway stays behind/left of camera (out of frame).
  const camera = new THREE.PerspectiveCamera(fallback ? 46 : params.fov || 44, W / H, 0.1, 100);
  const look = fallback ? new THREE.Vector3(cx + 0.2, 3.2, cz - 0.2) : new THREE.Vector3(cx - 0.35, 3.3, cz - 0.1);
  camera.position.copy(look).add(fallback ? new THREE.Vector3(3.2, 4.0, -9.0) : new THREE.Vector3(...(params.cam || [6.6, 11.5, -10.6])));
  camera.lookAt(look);
  if (params.look) { look.set(cx + params.look[0], params.look[1], cz + params.look[2]); camera.position.copy(look).add(new THREE.Vector3(...params.cam)); camera.lookAt(look); }
  if (params.lit) scene.add(new THREE.AmbientLight(0xffffff, 1.0));
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(face), aperture: 0.0009, maxblur: 0.006 }, bloom: { strength: 0.5, radius: 0.5, threshold: 0.9 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.2 };
}
