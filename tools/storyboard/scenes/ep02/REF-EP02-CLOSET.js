// REF-EP02-CLOSET: Part 2's open coat closet, a flat-ish neutral reference light so every detail reads (NOT a shot).
// The white slatted door swung wide (~103 deg) out into the hallway toward the front door; inside: the rod with three
// coats on hangers (Milo's charcoal parka, Brody's bright orange puffer, and at the back an old brown wool coat that
// isn't theirs), the shelf, and on the back wall a small round brass peephole sunk into a ring of cracked plaster,
// between the charcoal and orange coats. The torn rule-eight strip lies front-up on the hallway floor by the closet.
// params.view: 'medium' (default: from the hallway, living-room side), 'peephole' (S01-style close-up from inside the
//   closet, between the coat sleeves), 'fingers' (B14's three gray fingers on the knob-side jamb), 'front' (square on).
// params.blink = 1 renders the peephole lens dark. params.report = 1 prints the set's bounding-box check.
import * as THREE from 'three';
import { makeApartment2, makeGuestFingers, checkSet, CLOSET } from '../../lib/ep02-set.js';
import { metalEnv, nightEnv } from '../../lib/helpers-g4.js';
import { makeBrody } from '../../lib/figures.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export default async function ({ W, H, params, renderer }) {
  const view = params.view || 'medium';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  const apt = makeApartment2(view === 'fingers' ? 'B14' : 'B06');
  scene.add(apt);
  const ud = apt.userData;
  if (params.blink) ud.peephole.userData.setOpen(0);
  if (view === 'fingers') {
    scene.add(makeGuestFingers({ curl: params.curl ?? 1 }));
    if (params.brody) { const brody = makeBrody({ sandals: false }); brody.position.set(2.2, 0, -8.2); brody.rotation.y = Math.PI / 2 + 0.25; scene.add(brody); } // params.brody = 1: scale check, his beanie at the fingers' height
  }
  nightEnv(renderer, scene, { intensity: 0.35, warm: 0.4, cold: 1 });
  const pm = new THREE.PMREMGenerator(renderer); // neutral studio reflections on the brass, for the reference only
  metalEnv(scene, pm.fromScene(new RoomEnvironment(), 0.04).texture, 0.9);
  scene.add(new THREE.HemisphereLight(0x8fa6d6, 0x2a2118, 1.25));
  const key = new THREE.PointLight(0xdde4ff, 55, 30, 1.4); key.position.set(-1.5, 8.2, -5.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; scene.add(key);
  const fill = new THREE.PointLight(0xe8ecff, 9, 6, 1.5); fill.position.set(3.2, 6.6, -8.6); scene.add(fill);
  const hall = new THREE.PointLight(0xb8c6ee, 18, 16, 1.5); hall.position.set(0, 8.5, -11.5); scene.add(hall);

  let camera;
  if (view === 'peephole') {
    camera = new THREE.PerspectiveCamera(32, W / H, 0.02, 100);
    camera.position.set(4.35, 4.85, -8.62); camera.lookAt(CLOSET.peephole);
  } else if (view === 'fingers') {
    camera = new THREE.PerspectiveCamera(42, W / H, 0.02, 100); // from the hallway, nearly square on to the knob-side trim
    camera.position.set(0.1, 5.9, -7.75); camera.lookAt(3.4, 5.55, -7.0);
  } else if (view === 'front') {
    camera = new THREE.PerspectiveCamera(58, W / H, 0.05, 200);
    camera.position.set(-2.4, 4.4, -8.6); camera.lookAt(4.5, 3.9, -8.6);
  } else {
    camera = new THREE.PerspectiveCamera(70, W / H, 0.05, 200);
    camera.position.set(-3.2, 5.4, -7.3); camera.lookAt(3.9, 3.5, -9.0);
  }
  if (params.report) console.error('CHECK ' + JSON.stringify(checkSet(apt), null, 1));
  return { scene, camera, post: { grain: 0.03, vignette: 0.35 }, exposure: 1.1 };
}
