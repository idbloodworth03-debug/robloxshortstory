// Debug/reference: the whole apartment from above-behind the couch, evenly lit, with the cast placed for scale.
import * as THREE from 'three';
import { makeMilo, makeBrody, pose } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';

export default async function ({ W, H, params }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x30343c);
  const apt = makeApartment({ closetOpen: 0.08, doorStrip: true, cutaway: true });
  // cut away the ceiling so we can see in
  apt.traverse((o) => { if (o.isMesh && o.position.y === LAYOUT.wallH) o.visible = false; });
  scene.add(apt);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 2.0));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(5, 30, 15); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 }); scene.add(sun);
  const milo = makeMilo(); milo.position.set(-4.8, 0, -1.8); milo.rotation.y = -Math.PI / 2; scene.add(milo);
  const brody = makeBrody(); brody.position.set(4.2, 0, 0.6); brody.rotation.y = Math.PI * 0.85; scene.add(brody);
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 300);
  camera.position.set(params.x ?? 6, params.y ?? 30, params.z ?? 26);
  camera.lookAt(-2, 0, -4);
  return { scene, camera, post: { grain: 0, vignette: 0 } };
}
