// S01 (0:00.0-0:01.45, reused 0:19.7-0:20.8): flash-forward hook. Extreme close-up on the front doorknob,
// locked-off with a very slow push-in. Brody's RIGHT hand (orange wristband) rests on the round brass knob,
// knob not yet turned. Only this one hand and forearm are in frame. The only light is the warm orange strip under
// the door, rim-lighting the hand and the brass from below; everything else is near-black (deep blue-black).
// params.t: 0 = start frame (knob untouched), 1 = end frame (knob a quarter turn, slight push-in).
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, reach, handMesh, addThumb, bake } from '../../lib/helpers-g1.js';
import { C } from '../../lib/materials.js';

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0;
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: 0.18, sky: 0x1d2d52, fog: 0.0 });
  const env = nightEnv(renderer, scene, { intensity: 0.22, warm: 1.4, cold: 0.6, warmDir: [0.2, -0.9, 0.3], coldDir: [0.6, 0.7, 1] });

  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const door = apt.userData.door;
  // storyboard cheat: a slightly bigger knob + rose so the brass reads at phone size next to a block hand
  const knob = door.userData.knob;
  knob.scale.setScalar(1.35);
  scene.updateMatrixWorld(true);
  const knobW = new THREE.Vector3(); knob.getWorldPosition(knobW); // ~ (1.45, 3.4, -13.46)

  // Brody, facing the door (-z). Only his right forearm + hand will be in frame.
  const brody = makeBrody();
  brody.rotation.y = Math.PI;
  brody.position.set(0.3, 0, -10.9);
  scene.add(brody);
  const rig = brody.userData.rig;
  // the hand wraps the knob from the right/front: knob shows on the hand's left
  const target = knobW.clone().add(new THREE.Vector3(0.34, -0.02, 0.2));
  reach(brody, rig.armR, target, { twist: t * -0.9 });
  // a block thumb hooked over the top of the knob ("fingers closed around it")
  addThumb(handMesh(rig.armR), C.brodySkin, { side: -1, tilt: 0.55, size: 0.95, along: 0.08 });
  rig.armL.rotation.set(0.1, 0, 0.05);
  knob.rotation.z = t * -1.57;

  // LIGHT: warm uplight from the gap under the door (grazes the door, rims the underside of hand + brass)
  const up = new THREE.SpotLight(0xff8a2a, 70, 9, 0.75, 0.9, 1.6);
  up.position.set(1.4, 0.15, LAYOUT.door.z + 0.75);
  up.target.position.set(1.6, 3.6, LAYOUT.door.z + 0.25);
  up.castShadow = true; up.shadow.mapSize.set(2048, 2048); up.shadow.bias = -0.0006; up.shadow.radius = 4;
  scene.add(up, up.target);
  const bounce = new THREE.PointLight(0xff7a22, 3.5, 4.5, 1.8);
  bounce.position.set(1.6, 0.5, LAYOUT.door.z + 1.6); scene.add(bounce);
  // faint cold night fill from the living room so the dark side of the arm reads (deep blue-black, not void)
  const cold = new THREE.SpotLight(0x5a78c0, 14, 20, 0.5, 1, 1.4);
  cold.position.set(-1.5, 7.5, -6.0); cold.target.position.copy(knobW); scene.add(cold, cold.target);
  metalEnv(scene, env, 3.0);

  const camera = new THREE.PerspectiveCamera(42 - t * 2.5, W / H, 0.05, 100);
  camera.position.set(3.05, 2.75, LAYOUT.door.z + 2.85);
  camera.lookAt(knobW.x + 0.1, knobW.y + 0.05, knobW.z);
  if (params.debug) { camera.position.set(-2.5, 6, -6); camera.lookAt(1, 3, -12); camera.fov = 60; scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const hp = new THREE.Vector3(); handMesh(rig.armR).getWorldPosition(hp); console.error('hand', hp.toArray().map(v=>v.toFixed(2)), 'brody', brody.position.toArray().map(v=>v.toFixed(2)), 'knob', knobW.toArray().map(v=>v.toFixed(2))); }
  const out = bake(renderer, scene, camera, W, H, { bloom: { strength: 0.55, radius: 0.55, threshold: 0.85 }, bokeh: { focus: 2.75, aperture: 0.003, maxblur: 0.008 } });
  return { ...out, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.25 };
}
