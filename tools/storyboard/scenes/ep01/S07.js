// S07 (0:14.6-0:16.6): medium, locked-off, from the middle of the entry hallway at the front door.
// START FRAME: the door stands closed and still, the warm orange strip glowing steadily under it. Only the door, the
// off-white hallway walls and the dark wooden floor are in frame (no couch, no kitchen, no closet), dressed as a real
// entry: the green jacket on the coat hooks at the left edge, the shoe mat with two pairs of sneakers at the door.
// Light: the strip, plus a faint cold night fill from the living room behind camera so the shapes read.
// params.knock = 1 renders a knock beat (the door jolts in its frame, dust drifts down, the strip flares).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripBounce, stripLine, stripHalo, floorPool, tuneMaterials, dust, darkenCeiling, entryProps, bake } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const knock = params.knock ? 1 : 0;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3058, ground: 0x0c0705, hemi: 0.3, fog: 0.012 });
  const env = nightEnvironment(renderer, scene, { intensity: 0.25 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true }); // closet (off-screen) still open a crack
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  // storyboard cheat: the mat and sneakers sit 0.8 further from the door, so from eye height the strip reads above them
  const { mat, shoes } = entryProps(apt);
  for (const o of [mat, ...shoes]) if (o) o.position.z += 0.8;

  await stripLine(scene, apt, { intensity: knock ? 24 : 18, spot: knock ? 8 : 5, stripGlow: knock ? 4.0 : 3.0 });
  tuneMaterials(scene, { metalEnv: 3.0, env });
  floorPool(scene, { strength: knock ? 1.4 : 1.1, length: 6.5 });
  stripHalo(scene, { strength: knock ? 0.75 : 0.55, width: 5.4, height: 1.0 });
  // warm bounce off the floorboards onto the bottom of the door and the first metre of the walls
  stripBounce(scene, { intensity: knock ? 2.8 : 2.1, aimY: 0.9 });
  // cold night fill from behind the camera (the living room): a big soft panel, so no hotspot on the door
  const cold = new THREE.RectAreaLight(0x5f7fcf, 2.2, 7, 5);
  cold.position.set(-1.0, 7.2, -2.0); cold.lookAt(0.3, 3.6, LAYOUT.door.z);
  scene.add(cold);
  // faint cold moon sliver raking across the coats on the left wall
  // (shadowed, so the coats catch the beam and the wall behind them does not show a bright disc)
  const moon = new THREE.SpotLight(0xa9c6ff, 40, 30, 0.1, 1.0, 1.0);
  moon.position.set(3.0, 8.6, -3.0); moon.target.position.set(-3.1, 5.2, -11.9);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);

  if (knock) {
    dust(scene, { n: 140, y0: 4.6, y1: 8.3, x0: -2.0, x1: 2.0, size: 0.009, opacity: 0.45 });
    apt.userData.door.position.z -= 0.04; apt.userData.door.rotation.z = 0.004; // the door jolts in its frame
  }

  const camera = new THREE.PerspectiveCamera(72, W / H, 0.1, 200);
  camera.position.set(1.2, 3.5, -4.6);
  camera.lookAt(-0.45, 3.7, LAYOUT.door.z);
  if (knock) camera.rotation.z += 0.012;
  const out = await bake(renderer, scene, camera, W, H, { bokeh: { focus: 9.3, aperture: 0.0005, maxblur: 0.004 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.2 };
}
