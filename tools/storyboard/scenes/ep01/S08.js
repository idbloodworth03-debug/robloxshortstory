// S08 (0:16.6-0:19.7): medium-wide, static, from behind the couch, looking down the short entry hallway at the door.
// START FRAME: Brody stands in the hallway, seen only from behind, both arms raised, facing the front door a few
// steps ahead of him (sandals ON: blue on his right foot, green on his left). On the hallway's right wall the white
// slatted closet door still stands open a crack, pure darkness in the gap. The warm strip under the door silhouettes
// him; the rest of the room is dark. Facing -z, Brody's RIGHT side (rig.armR, the wristband) is at +x = screen right.
// Note: in figures.js a NEGATIVE x rotation swings a hanging limb forward (toward the figure's +z), as in S03.
import * as THREE from 'three';
import { makeBrody, pose } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripLine, stripBounce, floorPool, stripHalo, tuneMaterials, closetVoid, darkenCeiling } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1c2b4c, ground: 0x0c0705, hemi: 0.3, fog: 0.014 });
  nightEnvironment(renderer, scene, { intensity: 0.12 });
  // closetOpen < 0 swings the leaf OUT into the hallway, toward camera (see closetVoid in helpers-g2door.js), and the
  // void card makes the crack pure black. Cheated a little wide so the black crack reads on a phone.
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt);
  await stripLine(scene, apt, { intensity: 22, spot: 34, stripGlow: 2.8 });
  floorPool(scene, { strength: 1.3, length: 8.0, width: 7.0, soft: 0.2 });
  stripHalo(scene, { strength: 0.55, width: 5.6, height: 1.2 });
  stripBounce(scene, { intensity: 2.2, aimY: 1.4, dz: 1.2, depth: 2.0 }); // the lower door glows warm behind him

  // Brody: rushing the door, both arms up, mid-stride, leaning in
  const brody = pose(makeBrody({ sandals: true }), {
    armR: [-3.0, 0, -0.2], armL: [-2.95, 0, 0.22],
    legR: [-0.4, 0, 0], legL: [0.55, 0, 0],
    body: [0.08, 0, 0], head: [-0.1, 0, 0],
  });
  brody.position.set(-0.65, 0, -7.4);
  brody.rotation.y = Math.PI + 0.06;
  scene.add(brody);

  tuneMaterials(scene, { metalEnv: 3.0 });

  // cold phone glow from the couch (Milo, off-screen, just in front of the couch back): a broad soft panel, no hotspot
  const phoneFill = new THREE.RectAreaLight(0xb0bce4, 4.0, 2.5, 2.0);
  phoneFill.position.set(-0.4, 3.6, 2.4); phoneFill.lookAt(-0.6, 3.4, -7.4);
  scene.add(phoneFill);
  // a whisper of cold moonlight down the right wall so the closet's white leaf edge pops against the black crack
  const moon = new THREE.SpotLight(0xa9c6ff, 14, 40, 0.16, 1.0, 1.0);
  moon.position.set(-6.0, 8.5, 6.0); moon.target.position.set(LAYOUT.closet.x - 0.4, 3.8, LAYOUT.closet.z + 1.2);
  scene.add(moon, moon.target);
  // the same moonlight from the living-room window just catches the top edge of the couch back (foreground)
  const couchMoon = new THREE.SpotLight(0x7f9ce0, 10, 20, 0.3, 1.0, 1.2);
  couchMoon.position.set(-11.0, 5.2, 7.5); couchMoon.target.position.set(0.5, 3.9, 4.9);
  scene.add(couchMoon, couchMoon.target);
  // warm rim on Brody from the strip (the strip is low; this lifts the rim onto his back edges and beanie)
  const rim = new THREE.SpotLight(0xff8a3a, 36, 12, 0.4, 0.8, 1.6);
  rim.position.set(0.6, 1.2, LAYOUT.door.z + 0.8); rim.target.position.set(-0.9, 4.0, -7.4);
  scene.add(rim, rim.target);

  const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 200);
  camera.position.set(-3.1, 6.1, 9.6);
  camera.lookAt(0.6, 3.4, -9.0);
  return { scene, camera, bokeh: { focus: 17.4, aperture: 0.0007, maxblur: 0.006 }, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.3 };
}
