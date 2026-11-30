// Cast lineup on a neutral studio background (STYLE (REFERENCE): flat neutral white studio light, sharp focus).
import * as THREE from 'three';
import { makeMilo, makeBrody, makeMom, makeGuest, pose } from '../../lib/figures.js';

export default async function ({ W, H, params }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb9bcc2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xc7c9ce, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9ca3, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(6, 14, 12); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -5 }); key.shadow.bias = -0.0005;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8); fill.position.set(-8, 6, 10); scene.add(fill);

  const milo = pose(makeMilo(), { armL: [0, 0, 0.06], armR: [0, 0, -0.06] }); milo.position.set(-7.5, 0, 0); milo.rotation.y = 0.15;
  const brody = pose(makeBrody(), { armR: [0, 0, -0.5], armL: [0, 0, 0.06] }); brody.position.set(-2.2, 0, 0); brody.rotation.y = 0.05;
  const mom = pose(makeMom(), { armL: [0, 0, 0.04], armR: [0, 0, -0.04] }); mom.position.set(3.0, 0, 0); mom.rotation.y = -0.1;
  const guest = makeGuest(); guest.position.set(9.0, 0, -1.5); guest.rotation.y = -0.25;
  scene.add(milo, brody, mom, guest);

  const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 500);
  camera.position.set(0.8, 6.2, 34); camera.lookAt(0.8, 4.6, 0);
  return { scene, camera, post: { grain: 0, vignette: 0.12 } };
}
