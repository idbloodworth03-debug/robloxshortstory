// S05 (0:09.8-0:12.5): medium-wide, static, the living-room couch at night; the entry hallway is out of frame.
// Brody lies on his back along the worn beige couch, head and shoulders propped on a pillow at the far (+x) end, legs
// up on the near armrest (one blue, one green slide sandal), holding his glowing phone above his face with both
// hands. Orange beanie, orange wristband on his RIGHT wrist (toward camera). Light: the cold blue phone glow on his
// grin is the key; faint moonlight slats through the blinds; the room is dim but reads as a lived-in living room:
// coffee table with the empty snack box and mug on the round blue rug, side table, TV, Brody's bedroom door, plant,
// framed pictures.
// S05.png is the sheet's own FALLBACK START FRAME (Brody sits upright on the couch holding the phone in both hands, legs
// straight out over the seat edge Roblox-style, both sandals showing): a medium-wide, high front three-quarter with the
// coffee table (mug, snack box) on the round rug in the foreground, the framed picture, Brody's bedroom door at left
// and the switched-off ceiling light at the top. The lying-down main-prompt pose (params.fallback = 0) could not be
// framed readably for 9:16: from every front angle his raised near arm crosses his face (reviewed and dropped).
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, aimLimb, handPos, blankPhone, phoneGlow, blindsTexture, bake } from '../../lib/helpers-g1.js';
import { plastic, rbox } from '../../lib/materials.js';

export default async function ({ W, H, params, renderer }) {
  const fallback = !!(params.fallback ?? 1);
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: params.hemi ?? 0.55, sky: 0x223864, ground: 0x0c0806, fog: 0.01, fogColor: 0x050912 });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: 0.2, cold: 1.0, coldDir: [-1, 0.5, 0.4] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const cx = LAYOUT.couch.x, cz = LAYOUT.couch.z;
  // the small plant at the near (-x) end of the couch blocks a camera from the foot end: shift it back toward the window
  if (params.plant) { const living = apt.children.find((o) => o.name === 'LIVING');
    const p2 = living && living.children.find((o) => Math.abs(o.position.x - (cx - 5.2)) < 0.05 && Math.abs(o.position.z - (cz + 0.6)) < 0.05);
    if (p2) p2.position.set(...params.plant); }
  const seatY = 2.5, midZ = cz - 0.25; // seat-cushion top, body centre line

  const brody = makeBrody({ sandals: true });
  const rig = brody.userData.rig;
  const S = 1.08; // makeBrody's vertical scale
  const face = new THREE.Vector3();
  let phoneAt, phoneUp;
  if (!fallback) {
    // lying on his back, head toward +x, front facing up, upper body propped up by th radians on a pillow
    const th = params.th ?? 0.3;
    const lie = new THREE.Group(); scene.add(lie);
    const X = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(Math.cos(th), Math.sin(th), 0), Z = new THREE.Vector3().crossVectors(X, Y);
    lie.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    const hipX = params.hipX ?? -1.35;
    lie.position.set(hipX, seatY + 0.58, midZ);
    brody.position.y = -2 * S; lie.add(brody);
    // legs: raised from the hip so the calves rest on the near (-x) armrest, sandals hanging over it
    rig.legR.rotation.x = params.leg ?? -0.6; rig.legL.rotation.x = (params.leg ?? -0.6) - 0.05; // negative = up, here
    rig.legR.rotation.z = 0.04; rig.legL.rotation.z = -0.04;
    // a big pillow under his head and shoulders against the far armrest
    const pillow = rbox(2.0, 1.25, 2.3, plastic(0x5f6672, { roughness: 0.85, clearcoat: 0.05 }), 0.45);
    pillow.position.set(cx + 2.45, seatY + 0.55, midZ); pillow.rotation.z = 0.35; scene.add(pillow);
    rig.head.rotation.set(params.hx ?? 0.4, params.hry ?? 0.15, 0); // here: +x tucks the chin toward his feet, -y turns the face toward -z
    scene.updateMatrixWorld(true);
    rig.head.getWorldPosition(face);
    // arms straight up from the shoulders (perpendicular to his propped torso), the phone held between the hands
    // above his chest, screen tipped down toward his face: from the foot end his face shows between his arms
    const sh = new THREE.Vector3(); rig.torso.getWorldPosition(sh); sh.addScaledVector(Y, 0.95 * S);
    phoneAt = params.overFace === 1
      ? face.clone().addScaledVector(Z, params.pd ?? 2.0).add(new THREE.Vector3(...(params.po || [-0.2, 0, -0.3])))
      : sh.clone().addScaledVector(Z, params.pd ?? 2.25).addScaledVector(Y, params.py ?? -0.3);
    phoneUp = Y.clone();
    aimLimb(rig.armR, phoneAt.clone().add(new THREE.Vector3(0, -0.2, -0.55)));
    aimLimb(rig.armL, phoneAt.clone().add(new THREE.Vector3(0, -0.2, 0.55)));
  } else {
    // fallback: sits upright on the couch, facing the door (-z), phone in both hands at chest height
    brody.position.set(cx - 0.2, 0.75, cz - 0.15);
    brody.rotation.y = Math.PI;
    // legs straight out over the seat edge, Roblox-style (negative x swings a leg forward), the sandals past the cushion
    rig.legR.rotation.x = params.sitLeg ?? -1.38; rig.legL.rotation.x = (params.sitLeg ?? -1.38) + 0.06;
    scene.add(brody);
    scene.updateMatrixWorld(true);
    rig.head.getWorldPosition(face);
    phoneAt = face.clone().add(new THREE.Vector3(0, -1.8, -1.6));
    phoneUp = new THREE.Vector3(0, 1, 0);
    aimLimb(rig.armR, phoneAt.clone().add(new THREE.Vector3(0.48, -0.2, 0)));
    aimLimb(rig.armL, phoneAt.clone().add(new THREE.Vector3(-0.48, -0.2, 0)));
    rig.head.rotation.x = 0.3;
    scene.updateMatrixWorld(true);
    rig.head.getWorldPosition(face);
  }
  // the phone between his hands, blank screen facing his face
  const hp = handPos(rig.armR).add(handPos(rig.armL)).multiplyScalar(0.5);
  const phone = blankPhone({ scale: 1.3, intensity: params.si ?? 1.8 });
  phone.position.copy(hp).add(fallback ? new THREE.Vector3(0, 0.3, 0) : new THREE.Vector3(...(params.pp || [0, 0.15, 0])));
  phone.up.copy(phoneUp); phone.lookAt(face);
  scene.add(phone);
  await phoneGlow(scene, phone, { color: 0xa8c4ff, rect: params.rect ?? 2, point: 1.0, dist: 4, offset: 0.35, scale: 1.3 });
  const faceKey = new THREE.SpotLight(0xb4ccff, params.key ?? 6.5, 7, 0.4, 0.85, 1.7);
  faceKey.position.copy(phone.position); faceKey.target.position.copy(face); scene.add(faceKey, faceKey.target);

  // faint cold moonlight through the blinds of the left-wall window, raking across the couch
  const moon = new THREE.SpotLight(0xa9c6ff, params.moon ?? 260, 40, 0.24, 0.35, 1.0);
  moon.position.set(LAYOUT.room.x0 + 0.3, 6.6, 6.4);
  moon.target.position.set(cx + 0.5, 2.8, cz - 0.6);
  moon.map = blindsTexture({ slats: 8, duty: 0.45 });
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);
  // deep blue night fill so the room (walls, doors, furniture) reads as shapes, never a void
  const fill = new THREE.PointLight(0x4664a8, params.fill ?? 38, 22, 1.3); fill.position.set(cx + 2, 8.6, cz - 3); scene.add(fill);
  const back = new THREE.PointLight(0x3a5490, params.backf ?? 24, 16, 1.3); back.position.set(4.5, 7.5, 7.5); scene.add(back);
  // a second moon slat across the coffee table and rug, so the snack box, mug and table read as a lived-in room
  if (!fallback) { const m2 = new THREE.SpotLight(0xa9c6ff, params.moon2 ?? 160, 40, 0.2, 0.5, 1.0); m2.position.set(LAYOUT.room.x0 + 0.3, 6.6, 6.4); m2.target.position.set(cx + 0.2, 1.4, -0.5); m2.map = blindsTexture({ slats: 8, duty: 0.45 }); m2.castShadow = true; m2.shadow.mapSize.set(1024, 1024); m2.shadow.bias = -0.001; scene.add(m2, m2.target); }
  // a cold sliver of the moonlight on the near armrest so the blue and green sandals read
  if (!fallback) { const feet = new THREE.SpotLight(0xa9c6ff, params.feet ?? 40, 14, 0.16, 0.6, 1.2); feet.position.set(-5.5, 8.5, 6.0); feet.target.position.set(cx - 3.7, 3.0, midZ); scene.add(feet, feet.target); }
  metalEnv(scene, env, 2.0);

  // camera (fallback, the default): medium-wide, high front three-quarter from the hallway side, the couch across the
  // frame, Brody's phone-lit grin in the upper middle, his sandals past the seat edge, the coffee table on the rug in
  // the lower foreground; the hallway is behind the camera, out of frame.
  // camera (lying, params.fallback = 0): the old high overhead, his head at the top of frame.
  const camera = new THREE.PerspectiveCamera(params.fov || (fallback ? 56 : 47), W / H, 0.1, 100);
  const look = new THREE.Vector3(...(params.look || (fallback ? [cx + 0.1, 2.9, cz - 0.6] : [0.2, 2.5, 2.25])));
  camera.position.set(...(params.cam || (fallback ? [cx - 3.5, 7.0, cz - 10.6] : [0.2, 15.5, -0.75])));
  if (params.up || !fallback) camera.up.set(...(params.up || [1, 0, 0])); // overhead: his head at the top of frame
  camera.lookAt(look);
  const noceil = params.noceil ?? !fallback;
  // storyboard cheat for the high overhead: lift the ceiling and its (switched-off) light out of the way
  if (noceil) apt.traverse((o) => { if (o.isMesh && o.position.y > LAYOUT.wallH - 0.8 && o.position.y < LAYOUT.wallH + 0.05 && (o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'SphereGeometry')) o.visible = false; });
  if (params.lit) scene.add(new THREE.AmbientLight(0xffffff, 1.0));
  const out = bake(renderer, scene, camera, W, H, { bokeh: params.nob ? null : { focus: camera.position.distanceTo(face), aperture: 0.0007, maxblur: 0.006 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.95 } });
  return { ...out, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp || 1.2 };
}
