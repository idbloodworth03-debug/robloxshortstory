// S07 (0:14.6-0:16.6): medium, locked-off, from the middle of the entry hallway at the front door.
// START FRAME: the door stands closed and still, the warm orange strip glowing under it. Only the door, the off-white
// hallway walls and the dark wooden floor are in frame (no couch, no kitchen, no closet). Light: the strip only,
// plus the faint cold night fill so the shapes read. params.knock = 1 renders the first-knock beat (dust, flicker up).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripBounce, stripLine, floorPool, tuneMaterials, dust } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const knock = params.knock ? 1 : 0;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1c2b4c, ground: 0x0c0705, hemi: 0.24, fog: 0.012 });
  nightEnvironment(renderer, scene, { intensity: 0.25 });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  await stripLine(scene, apt, { intensity: knock ? 22 : 16, spot: knock ? 22 : 15, stripGlow: knock ? 3.2 : 2.4 });
  tuneMaterials(scene, { metalEnv: 3.0 });
  floorPool(scene, { strength: knock ? 1.25 : 0.95, length: 6.5 });

  // warm bounce off the floorboards onto the bottom of the door and the first metre of the walls
  stripBounce(scene, { intensity: knock ? 2.6 : 1.9, aimY: 0.9 });
  // cold night fill from behind the camera (the living room): a big soft panel, so no hotspot on the door
  const cold = new THREE.RectAreaLight(0x5f7fcf, 1.9, 7, 5);
  cold.position.set(-1.5, 7.5, 0.5); cold.lookAt(0.3, 4.0, LAYOUT.door.z);
  scene.add(cold);
  // faint moon sliver raking across the left wall (cold, thin)
  const moon = new THREE.SpotLight(0xa9c6ff, 90, 30, 0.03, 0.4, 1.0);
  moon.position.set(3.2, 8.8, -1.5); moon.target.position.set(-3.6, 3.2, -9.0);
  scene.add(moon, moon.target);

  if (knock) {
    dust(scene, { n: 160, y0: 4.6, y1: 8.3, x0: -2.0, x1: 2.0, size: 0.011, opacity: 0.55 });
    apt.userData.door.position.z -= 0.04; apt.userData.door.rotation.z = 0.004; // the door jolts in its frame
  }

  const camera = new THREE.PerspectiveCamera(70, W / H, 0.1, 200);
  camera.position.set(0.1, 3.45, -4.3);
  camera.lookAt(0.0, 3.6, LAYOUT.door.z);
  if (knock) { camera.rotation.z += 0.012; }
  return { scene, camera, bokeh: { focus: 9.5, aperture: 0.0005, maxblur: 0.004 }, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.15 };
}
