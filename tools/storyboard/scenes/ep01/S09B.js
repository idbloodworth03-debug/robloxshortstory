// S09B (0:22.6-0:23.2, insert): overhead, looking straight down at the dark wooden floor of the entry hallway, static.
// START FRAME (t=0): a blue slide sandal and a green slide sandal hang in mid-air just inside the TOP of the frame,
// above the empty floorboards; only the two sandals and the floorboards are in frame. The warm orange light from the
// gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark.
// END FRAME (params.t=1): both have landed and bounced; they lie still, the green one flipped sole-up.
// Same screen direction as S09: top of frame = toward the front door (-z).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { C } from '../../lib/materials.js';
import { nightBase, nightEnvironment, stripLine, floorPool, stripHalo, makeSandal, blobShadow } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1e3260, ground: 0x0c0705, hemi: 0.5, fog: 0 });
  nightEnvironment(renderer, scene, { intensity: 0.2 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true });
  scene.add(apt);
  await stripLine(scene, apt, { intensity: 26, spot: 50, stripGlow: 2.8 });
  floorPool(scene, { strength: 1.4, length: 4.6, width: 7.2, soft: 0.2 });
  stripHalo(scene, { strength: 0.5, width: 6.0, height: 1.0 });

  const blue = makeSandal(C.sandalBlue);
  const green = makeSandal(C.sandalGreen);
  if (t < 0.5) {
    // mid-air, high (close to the lens), tumbling, just inside the top of frame
    blue.position.set(-0.95, 2.0, -11.45); blue.rotation.set(0.5, 0.4, -0.35);
    green.position.set(0.95, 2.6, -11.95); green.rotation.set(-0.4, -0.65, 0.6);
    // soft shadows on the boards below, offset away from the overhead moon bounce, so the height reads
    blobShadow(scene, { x: -0.55, z: -10.85, w: 1.7, d: 2.3, opacity: 0.6, rot: 0.4 });
    blobShadow(scene, { x: 1.45, z: -11.25, w: 1.9, d: 2.5, opacity: 0.5, rot: -0.6 });
  } else {
    // landed: blue right side up, skewed; green flipped sole-up a little further down the boards
    blue.position.set(-0.75, 0.0, -10.4); blue.rotation.set(0, 0.55, 0);
    green.position.set(0.85, 0.25, -9.1); green.rotation.set(Math.PI, -0.4, 0); // sole-up: rests on its strap + rim
  }
  scene.add(blue, green);
  blue.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  green.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });

  // cold soft top light (moon bounce off the ceiling) that casts the sandals' shadows straight down onto the boards,
  // so their height off the floor reads
  const topKey = new THREE.SpotLight(0x7f9ce8, 30, 30, 0.42, 0.9, 1.3);
  topKey.position.set(-1.2, 9.2, -8.2); topKey.target.position.set(0, 0, -10.6);
  topKey.castShadow = true; topKey.shadow.mapSize.set(2048, 2048); topKey.shadow.bias = -0.0008; topKey.shadow.radius = 6;
  scene.add(topKey, topKey.target);
  // warm grazing light from the gap: rims the sandals' door-facing edges
  const graze = new THREE.SpotLight(0xff9448, 70, 16, 0.8, 0.8, 1.6);
  graze.position.set(0, 1.2, LAYOUT.door.z + 0.6); graze.target.position.set(0, 1.5, -8);
  scene.add(graze, graze.target);

  const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 200);
  camera.up.set(0, 0, -1);
  camera.position.set(0, 12.5, -10.0);
  camera.lookAt(0, 0, -10.0);
  return { scene, camera, bokeh: { focus: t < 0.5 ? 10.4 : 12.4, aperture: 0.0012, maxblur: 0.006 }, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}
