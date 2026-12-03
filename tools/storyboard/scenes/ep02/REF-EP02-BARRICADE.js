// REF-EP02-BARRICADE: Part 2's barricade, in a flat-ish neutral reference light (NOT a shot). The hallway seen from the
// living room: the slatted closet SHUT, the couch turned lengthwise down the hallway with its back pinning the lower half
// of the closet door, the gray throw spread over the couch back and pressed up against the slats (B16-B25), and the torn
// rule-eight strip front-up by the couch's living-room-end leg.
// params.blanket: 'back' (default, B21) | 'floor' (B26+: crumpled on the floor in front of the couch; render with
//   tag 'floor') | 'arm' (B15: still folded on the arm). params.view: 'hall' (default) | 'contact' (above the couch
//   back, looking down the wall: checks that the back really meets the door frame). params.report = 1 prints the set's bounding-box check.
import * as THREE from 'three';
import { makeApartment2, checkSet, BARRICADE } from '../../lib/ep02-set.js';
import { metalEnv, nightEnv } from '../../lib/helpers-g4.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export default async function ({ W, H, params, renderer }) {
  const view = params.view || 'hall';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  const apt = makeApartment2({ floor: 'B26', arm: 'B15' }[params.blanket] || 'B21');
  scene.add(apt);
  nightEnv(renderer, scene, { intensity: 0.35, warm: 0.4, cold: 1 });
  const pm = new THREE.PMREMGenerator(renderer);
  metalEnv(scene, pm.fromScene(new RoomEnvironment(), 0.04).texture, 0.9);
  scene.add(new THREE.HemisphereLight(0x8fa6d6, 0x2a2118, 1.25));
  const key = new THREE.PointLight(0xdde4ff, 60, 34, 1.4); key.position.set(-1.8, 8.4, -2.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; scene.add(key);
  const hall = new THREE.PointLight(0xb8c6ee, 22, 16, 1.5); hall.position.set(-0.5, 8.5, -11.0); scene.add(hall);
  const room = new THREE.PointLight(0xc8d2f0, 30, 22, 1.5); room.position.set(-2, 8.6, 4); scene.add(room);

  let camera;
  if (view === 'contact') {
    camera = new THREE.PerspectiveCamera(46, W / H, 0.05, 200); // above the couch back, looking down the wall
    camera.position.set(2.75, 5.6, -4.6); camera.lookAt(3.35, 3.2, -9.6);
  } else {
    camera = new THREE.PerspectiveCamera(64, W / H, 0.05, 200);
    camera.position.set(-1.6, 6.6, 3.2); camera.lookAt(1.4, 2.6, -8.4);
  }
  if (params.report) console.error('CHECK ' + JSON.stringify(checkSet(apt), null, 1) + ' legs ' + JSON.stringify(BARRICADE.legs));
  return { scene, camera, post: { grain: 0.03, vignette: 0.35 }, exposure: 1.1 };
}
