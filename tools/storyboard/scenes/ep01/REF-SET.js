// REF-SET: the apartment master, from standing height behind the couch, looking down the entry hallway to the
// front door. Kitchen + fridge at the left edge, the whole closet leaf on the hallway's right wall. Dim, even night light.
// Framed so the ceiling takes ~15% of the frame; the living-room ceiling light (right above the lens) is hidden
// because from here it would only read as a big white blob in the corner.
import * as THREE from 'three';
import { makeApartment } from '../../lib/set.js';

export default async function ({ W, H }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  const apt = makeApartment({ closetOpen: 0, doorStrip: true });
  apt.userData.ceilingLights[0].visible = false;
  scene.add(apt);
  scene.add(new THREE.HemisphereLight(0x8fa6d6, 0x2a2118, 1.4));
  const key = new THREE.PointLight(0xc9d6ff, 60, 30, 1.4); key.position.set(-2, 8.6, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key);
  const hall = new THREE.PointLight(0xb8c6ee, 30, 16, 1.5); hall.position.set(0, 8.5, -9); scene.add(hall);
  const camera = new THREE.PerspectiveCamera(78, W / H, 0.1, 200);
  camera.position.set(-0.5, 7.4, 9.7);
  camera.lookAt(-3.0, 2.2, -9);
  return { scene, camera, post: { grain: 0.03, vignette: 0.35 }, exposure: 1.1 };
}
