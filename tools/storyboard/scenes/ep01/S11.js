// S11 (0:25.6-0:27.7): close-up at floor level, static.
// START FRAME (t=0): Milo lies on the dark wooden floor propped up on one elbow, holding his phone, his head turned
// three-quarters away from the camera (about 110 degrees, toward the front door end of the hall, where the voice came
// through the mail slot): we see the back of his molded hair and the nape. params.turn overrides the angle (radians).
// END FRAME (params.t=1, tag "end"): he has slowly turned his head to look straight into the camera and holds still
// (deadpan: the printed decal never changes, only the head moves).
// LIGHT: cold blue phone glow from below is the key. Behind him, soft and far, the hallway of the complete apartment:
// the front door (knob, deadbolt, mail slot) with the warm strip under it, which also rims his hair. The closet is
// off-frame right (still open a crack in the set). Screen direction as from the couch: the front door is behind him,
// the closet wall is screen right. Milo gets a scene-local molded hair shell from temple to temple (see helpers-g3 miloHairWrap).
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, bake, closetVoid, doorGap, floorPool, gapHalo, darkenCeiling, entryProps, floors, aimLimb, blankPhone, phoneGlow, miloHairWrap } from '../../lib/helpers-g3.js';

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22365e, ground: 0x0b0705, hemi: 0.3, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: 1.0, warmDir: [0.1, 0.05, -1] });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x5a5650);
  const { shoes } = entryProps(apt);
  [[-3.0, 1.2, 0.5], [-2.6, 2.2, -0.3], [2.75, 1.0, -0.4], [3.05, 2.1, 0.2]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.set(x, 0.24, LAYOUT.door.z + dz); shoes[i].rotation.y = ry; }
  });
  doorGap(scene, apt, { level: 1, glow: 4.5, rect: 8 });
  floorPool(scene, { strength: 0.8, length: 7.0, width: 7.2, soft: 0.16 });
  gapHalo(scene, { strength: 0.6, width: 5.4, height: 0.8 });

  // ---- Milo, prone across the hallway, head toward the left wall (-x), chest propped up on his elbows
  const theta = 0.5; // torso incline
  const milo = makeMilo();
  miloHairWrap(milo); // molded hair wrapping temple to temple, round the back (seen on the three-quarter-away start frame)
  const rig = milo.userData.rig;
  milo.rotation.x = Math.PI / 2 - theta;
  milo.position.set(0, 0.5 - 2 * Math.sin(theta), -2 * Math.cos(theta)); // hips on the boards at the wrapper origin
  rig.legL.rotation.x = theta; rig.legR.rotation.x = theta; // legs flat along the floor behind him
  rig.legL.rotation.z = 0.08; rig.legR.rotation.z = -0.05;
  const wrap = new THREE.Group(); wrap.add(milo);
  wrap.rotation.y = -Math.PI / 2; // head toward -x
  wrap.position.set(1.0, 0, -6.2);
  scene.add(wrap);
  scene.updateMatrixWorld(true);

  // ---- camera: low, on the couch side of him and a little in front of his face, looking down the hall to the door
  const camera = new THREE.PerspectiveCamera(48, W / H, 0.05, 200);
  camera.position.set(-3.6, 2.45, -0.1);
  const headC = new THREE.Vector3(); rig.head.getWorldPosition(headC);
  // the phone: in his LEFT hand (camera side), low on the boards in front of his chin, screen tipped up at his face
  const phonePos = headC.clone().add(new THREE.Vector3(params.px ?? -0.85, -1.42, 0.15));
  const phone = blankPhone({ scale: 1.0, glow: 0x8fb8ff, intensity: 0.8 });
  phone.position.copy(phonePos);
  scene.add(phone);
  phone.lookAt(headC.clone().lerp(camera.position, 0.05).add(new THREE.Vector3(0, -0.2, 0))); // screen up at his face
  phoneGlow(phone, { color: 0x9fc4ff, rect: 3.0, point: 1.6, dist: 3.0, offset: 0.4 });
  // the screen's soft cold light washing up over his face (the key)
  const faceKey = new THREE.SpotLight(0x9fc4ff, 34 - 20 * (1 - t), 7, 0.45, 1.0, 1.3);
  faceKey.position.copy(phonePos).add(new THREE.Vector3(-0.2, 0.3, 0.35)); faceKey.target.position.copy(headC).add(new THREE.Vector3(-0.3, 0.1, 0.1));
  scene.add(faceKey, faceKey.target);
  aimLimb(rig.armL, phonePos.clone().add(new THREE.Vector3(0.38, -0.12, 0.12)), 0.0);
  // his RIGHT arm (far side, hidden behind him) is the elbow prop: down to the boards just ahead of the shoulder
  const shR = new THREE.Vector3(); rig.armR.getWorldPosition(shR);
  aimLimb(rig.armR, new THREE.Vector3(shR.x - 1.0, 0.0, shR.z - 0.2), 0.0);
  // head: three-quarters away toward the door end of the hall (t=0) -> straight into the lens (t=1)
  // measured from the lens: 0 = straight into it; NEGATIVE turns toward screen left, i.e. to his right, toward the door
  // end of the hall (a positive turn would twist him back toward his own feet, with the face in shadow). At -1.6 rad
  // the fringe tufts and the cheek line show at the silhouette, lit by the phone, and both eyes stay hidden.
  const toCam = camera.position.clone().sub(headC).setY(0).normalize();
  const turn = (params.turn ?? -1.6) * (1 - t);
  const dir = toCam.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
  const look = headC.clone().addScaledVector(dir, 6).add(new THREE.Vector3(0, -0.4 + 0.2 * t, 0));
  rig.head.lookAt(look);
  camera.lookAt(headC.x + 0.05, headC.y - 0.35, headC.z);

  // faint warm rim from the strip's spill down the hall, so his hair and shoulder separate from the dark
  const rim = new THREE.PointLight(0xff9a50, params.rim ?? 6, 9, 1.6); rim.position.set(-0.6, 1.2, -10.5); scene.add(rim);
  // night fill from the living room behind the camera (deep blue, low)
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cold ?? 0.9, 5, 4);
  cold.position.set(-1.5, 6.0, 1.0); cold.lookAt(0, 2.0, -9);
  scene.add(cold);
  // warm back-rim from the strip end of the hall, high and behind him: a thin edge along the top of his hair, the
  // hoodie's shoulder and the top of his forearm, so the charcoal hoodie separates from the dark boards
  const backRim = new THREE.SpotLight(0xffa060, params.br ?? 40, 14, 0.42, 0.85, 1.4);
  backRim.position.set(params.brx ?? 0.6, params.bry ?? 4.6, -12.0); backRim.target.position.set(0.2, 1.6, -6.0);
  backRim.castShadow = true; backRim.shadow.mapSize.set(1024, 1024); backRim.shadow.bias = -0.002; // he shadows the boards in front of him
  scene.add(backRim, backRim.target);
  // a whisper of cold moonlit bounce from the living room behind the lens, so the hoodie's planes read charcoal, not black
  const front = new THREE.RectAreaLight(0x6f84c0, params.ff ?? 2.5, 4, 3);
  front.position.set(-5.5, 3.2, 1.5); front.lookAt(0.5, 1.4, -6.0);
  scene.add(front);

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) {
    f.material.roughness = 0.36; f.material.envMapIntensity = 0.6;
    f.material.emissive = new THREE.Color(0.4, 0.55, 1.5); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = 0.2;
  }

  const focus = camera.position.distanceTo(headC);
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0016, maxblur: 0.008 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}
