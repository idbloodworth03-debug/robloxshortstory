import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../../lib/set.js';
import { closetVoid } from '../../../lib/helpers-g2door.js';
export default async function ({ W, H, params }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x30343c);
  scene.add(makeApartment({ closetOpen: params.open ?? -0.14, doorStrip: true }));
  closetVoid(scene);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 2.0));
  const camera = new THREE.PerspectiveCamera(params.fov ?? 48, W / H, 0.1, 300);
  camera.position.set(...(params.pos || [-3.1, 6.1, 9.6])); camera.lookAt(...(params.at || [0.6, 3.4, -9.0]));
  return { scene, camera, post: { grain: 0, vignette: 0 } };
}
