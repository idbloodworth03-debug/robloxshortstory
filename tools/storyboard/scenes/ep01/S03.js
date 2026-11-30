// S03 (0:03.2-0:05.6): reverse angle from the kitchen corner. Milo's flashlight finds the note (off-frame left);
// behind him, deep in the hallway, the closet stands open a crack, caught by a cold sliver of moonlight.
import * as THREE from 'three';
import { makeMilo, pose } from '../../lib/figures.js';
import { makeApartment, makePhone, LAYOUT } from '../../lib/set.js';

export default async function ({ W, H }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020306);
  scene.fog = new THREE.FogExp2(0x03050a, 0.02);
  scene.add(makeApartment({ closetOpen: 0.08, doorStrip: false }));
  scene.add(new THREE.HemisphereLight(0x2a3d66, 0x080604, 0.9));
  const hallFill = new THREE.PointLight(0x4a6aa8, 18, 14, 1.6); hallFill.position.set(0, 6.5, -9); scene.add(hallFill);

  const milo = pose(makeMilo(), { armR: [-1.45, 0.2, 0], armL: [0.08, 0, 0.05], head: [0.05, 0, 0] });
  milo.position.set(-4.8, 0, -1.8); milo.rotation.y = -Math.PI / 2 + 0.25;
  scene.add(milo);
  const phone = makePhone({ screenOn: true, color: 0xbcd6ff });
  phone.position.set(0, -2.05, 0.3); phone.rotation.x = Math.PI / 2; milo.userData.rig.armR.add(phone);
  scene.updateMatrixWorld(true);
  const pp = new THREE.Vector3(); phone.getWorldPosition(pp);

  const flash = new THREE.SpotLight(0xf4f7ff, 300, 30, 0.3, 0.5, 1.3);
  flash.position.copy(pp); flash.target.position.set(-8.2, 5.6, -2.2);
  flash.castShadow = true; flash.shadow.mapSize.set(2048, 2048); flash.shadow.bias = -0.0008;
  scene.add(flash, flash.target);
  const bounce = new THREE.PointLight(0xdfe6ff, 14, 8, 1.5); bounce.position.set(-7.3, 5.0, -1.4); scene.add(bounce);
  const glow = new THREE.PointLight(0x9fc4ff, 2.5, 3, 2); glow.position.copy(pp).add(new THREE.Vector3(0.3, 0.2, 0.3)); scene.add(glow);
  const moon = new THREE.SpotLight(0xa9c6ff, 900, 40, 0.05, 0.15, 1.0);
  moon.position.set(-5.5, 9.0, 0.5); moon.target.position.set(LAYOUT.closet.x - 0.05, 4.3, LAYOUT.closet.z + 0.6);
  scene.add(moon, moon.target);

  const camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 200);
  camera.position.set(-10.0, 5.6, 3.6);
  camera.lookAt(-0.6, 3.9, -7.2);
  return { scene, camera, bokeh: { focus: 7.4, aperture: 0.0009, maxblur: 0.006 }, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.2 };
}
