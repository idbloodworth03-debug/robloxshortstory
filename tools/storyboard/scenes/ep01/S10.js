// S10 (0:23.2-0:25.6 and 0:29.5-0:31.5): low angle from the hallway floor up at the front door's mail slot, static.
// START FRAME (t=0): the brass mail-slot flap at waist height is fully closed.
// END FRAME (params.t=1): the flap has lifted open a few centimetres by itself (its lower edge swung toward us),
// showing only darkness behind it, and stays open. Nothing else moves. Light: warm orange hallway light leaking
// under the door; everything else is dark. A wide lens from the floorboards keeps the whole door, its trim, the
// hallway walls and the ceiling in frame (it reads as the apartment's front door, not a flat panel), with the
// shoe mat glowing at the bottom edge (the sneakers are off to the sides, out of frame). The slot sits at frame centre, so the 115% punch-in of the
// second use still holds it with room to spare.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { brass } from '../../lib/materials.js';
import { nightBase, nightEnvironment, stripLine, stripBounce, floorPool, stripHalo, tuneMaterials, darkenCeiling, entryProps, bake } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1c2b4c, ground: 0x0c0705, hemi: 0.28, fog: 0.01 });
  const env = nightEnvironment(renderer, scene, { intensity: 0.2, warm: 1.4 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true, flapOpen: 0.62 * t }); // closet (off-screen) still open a crack
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  // the sneakers were kicked off the mat in the tackle; they sit against the hallway walls, just out of frame (cropped
  // in the bottom corners they read as glowing cylinders, not shoes). The mat itself stays at the bottom of frame.
  const { shoes } = entryProps(apt);
  [[-3.05, -0.4, 0.2], [-3.15, 0.5, -0.1], [3.0, -0.3, -0.15], [3.15, 0.6, 0.12]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.x = x; shoes[i].position.z += dz; shoes[i].rotation.y = ry; }
  });

  await stripLine(scene, apt, { intensity: 18, spot: 6, stripGlow: 3.0 });
  floorPool(scene, { strength: 1.3, length: 4.5, width: 6.0, soft: 0.2 });
  stripHalo(scene, { strength: 0.6, width: 5.0, height: 0.6 });
  // under-lighting: the floor glow climbs the door, strongest at the bottom, fading out above the slot
  stripBounce(scene, { intensity: 1.05, aimY: 0.7, dz: 0.8, depth: 1.2, width: 3.8 });
  tuneMaterials(scene, { metalEnv: 3.2, env, metalness: 0.7, roughness: 0.36 });
  // the slot's brass: a touch less mirror-like than the knob so its face picks up the warm bounce from the boards
  const { flapPivot } = apt.userData.door.userData;
  const slotBrass = brass(); slotBrass.metalness = 0.55; slotBrass.roughness = 0.4; slotBrass.envMap = env; slotBrass.envMapIntensity = 3.0;
  flapPivot.traverse((o) => { if (o.isMesh) o.material = slotBrass; });
  apt.userData.door.children.forEach((o) => { if (o.isMesh && Math.abs(o.position.y - 2.55) < 0.01 && o.position.z < 0.2) o.material = slotBrass; });
  // warm floor bounce that kisses the slot and the knob from below (a practical, not a new source)
  const kiss = new THREE.PointLight(0xff9a48, 3.0, 5.5, 1.6); kiss.position.set(0.1, 0.9, LAYOUT.door.z + 2.6); scene.add(kiss);

  // cold night fill from the living room, very low, so the upper door is blue-black but still a readable shape
  const cold = new THREE.RectAreaLight(0x5f7fcf, 1.4, 6, 5);
  cold.position.set(-1.5, 6.5, -6.0); cold.lookAt(0.2, 3.5, LAYOUT.door.z);
  scene.add(cold);

  // low on the floorboards, a little right of centre, tilted up at the slot
  const camera = new THREE.PerspectiveCamera(78, W / H, 0.05, 200);
  camera.position.set(0.35, 0.28, LAYOUT.door.z + 5.0);
  camera.lookAt(0.15, 2.7, LAYOUT.door.z);
  const focus = camera.position.distanceTo(new THREE.Vector3(0, 2.55, LAYOUT.door.z + 0.2));
  const out = await bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0006, maxblur: 0.004 }, bloom: { strength: 0.5, radius: 0.5, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.25 };
}
