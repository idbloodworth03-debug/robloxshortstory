// S10 (0:23.2-0:25.6 and 0:29.5-0:31.5): low angle from the hallway floor up at the front door's mail slot, static.
// START FRAME (t=0): the brass mail-slot flap at waist height is fully closed.
// END FRAME (params.t=1): the flap has lifted open a few centimetres by itself (its lower edge swung toward us),
// showing only darkness behind it, and stays open. Nothing else moves. Light: warm orange hallway light leaking
// under the door; everything else is dark. Framed with headroom so the 115% punch-in of the second use still holds.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripLine, stripBounce, floorPool, stripHalo, tuneMaterials, closetVoid, darkenCeiling } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1c2b4c, ground: 0x0c0705, hemi: 0.22, fog: 0.01 });
  nightEnvironment(renderer, scene, { intensity: 0.18, warm: 1.4 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true, flapOpen: 0.62 * t });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt);
  await stripLine(scene, apt, { intensity: 16, spot: 7, stripGlow: 2.6 });
  floorPool(scene, { strength: 1.4, length: 4.5, width: 6.0, soft: 0.2 });
  stripHalo(scene, { strength: 0.7, width: 5.0, height: 0.6 });
  // under-lighting: the floor glow climbs the door, strongest at the bottom, fading out above the slot
  stripBounce(scene, { intensity: 1.0, aimY: 0.6, dz: 0.7, depth: 1.0, width: 3.8 });
  tuneMaterials(scene, { metalEnv: 3.0, metalness: 0.72, roughness: 0.34 });

  // cold night fill from the living room, very low, so the upper door is blue-black but still a readable shape
  const cold = new THREE.RectAreaLight(0x5f7fcf, 0.9, 6, 5);
  cold.position.set(-1.5, 6.5, -4.0); cold.lookAt(0.2, 3.5, LAYOUT.door.z);
  scene.add(cold);

  // low on the floorboards, a little right of centre, tilted up at the slot
  const camera = new THREE.PerspectiveCamera(64, W / H, 0.05, 200);
  camera.position.set(0.25, 0.16, LAYOUT.door.z + 3.6);
  camera.lookAt(0.2, 1.98, LAYOUT.door.z);
  return { scene, camera, bokeh: { focus: 4.2, aperture: 0.0007, maxblur: 0.004 }, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.2 };
}
