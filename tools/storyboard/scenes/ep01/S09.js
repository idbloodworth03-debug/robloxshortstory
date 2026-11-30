// S09 (0:20.8-0:22.6): overhead, looking straight down at the dark wooden floor of the entry hallway, static.
// START FRAME: Milo and Brody lie still on their backs side by side, an arm's length apart, dazed (no contact).
// Brody is BAREFOOT from here on; the floor around them is empty (the sandals land in S09B). The warm orange light from
// the gap under the nearby front door glows along the floorboards at the TOP of the frame; everything else is dark.
// Screen direction: top of frame = toward the front door (-z), screen right = the closet wall (+x), as from the couch.
// They lie across the hallway, heads to screen left; Brody (who was in front) nearer the door, Milo nearer the couch.
import * as THREE from 'three';
import { makeMilo, makeBrody, pose } from '../../lib/figures.js';
import { makeApartment, makePhone, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripLine, stripBounce, floorPool, stripHalo, tuneMaterials, closetVoid, layOnBack } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22345a, ground: 0x0c0705, hemi: 0.35, fog: 0 });
  nightEnvironment(renderer, scene, { intensity: 0.15 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true }); // still open a crack (same as S08)
  scene.add(apt);
  closetVoid(scene);
  await stripLine(scene, apt, { intensity: 26, spot: 50, stripGlow: 2.8 });
  floorPool(scene, { strength: 1.5, length: 6.0, width: 7.2, soft: 0.2 });
  stripHalo(scene, { strength: 0.5, width: 6.0, height: 1.0 });

  // Brody: flat on his back, barefoot, arms flopped out, legs apart. Head to screen left (-x), face up.
  // Negative x rotation swings a hanging limb toward the figure's front (+z local), which lying down points UP.
  // His RIGHT arm (wristband) is the one toward Milo (bottom of frame), kept tucked in so the boys never touch.
  // layOnBack pivots at the FEET, so each wrapper sits at the feet: x = body centre + half the figure's length.
  const brody = pose(makeBrody({ sandals: false }), {
    armR: [0, 0, -0.1], armL: [0, 0, 0.5], legR: [0, 0, -0.16], legL: [0, 0, 0.22], head: [0, 0.25, 0],
  });
  const bw = layOnBack(brody, { headDir: Math.PI / 2 - 0.08, lift: 0.6 });
  bw.position.set(2.7, 0, -10.0);
  scene.add(bw);

  // Milo: same, a little more crumpled; phone still in his right hand, screen up and glowing
  const milo = pose(makeMilo(), {
    armR: [0, 0, -0.4], armL: [0, 0, 0.08], legR: [0, 0, -0.2], legL: [0, 0, 0.08], head: [0, -0.3, 0],
  });
  const mw = layOnBack(milo, { headDir: Math.PI / 2 + 0.1, lift: 0.56 });
  mw.position.set(2.8, 0, -5.75);
  scene.add(mw);
  // the phone lies in his open right hand, screen up, still glowing cold blue
  scene.updateMatrixWorld(true);
  const hand = milo.userData.rig.armR.localToWorld(new THREE.Vector3(0, -2.0, 0));
  const phone = makePhone({ screenOn: true, color: 0xbcd6ff });
  phone.rotation.set(-Math.PI / 2, 0, 0.5); phone.position.set(hand.x + 0.1, 1.02, hand.z + 0.05);
  phone.children[1].material.emissive.set(0x3f78e0); phone.children[1].material.emissiveIntensity = 1.5; // cold blue, not a white card
  scene.add(phone);
  const glow = new THREE.PointLight(0x8fb6ff, 7.0, 5, 2); glow.position.set(hand.x, 1.9, hand.z - 0.3); scene.add(glow);

  tuneMaterials(scene, { metalEnv: 3.0 });

  // cold overhead fill (moonlight spilling in from the living room, bounced off the ceiling): soft, dim
  const top = new THREE.RectAreaLight(0x7f98d8, 1.35, 7, 12);
  top.position.set(-0.5, 9.3, -7.5); top.lookAt(-0.5, 0, -7.5);
  scene.add(top);
  // warm grazing key from the gap: a low spot so the boys cast long shadows toward the bottom of frame
  const graze = new THREE.SpotLight(0xff9448, 85, 20, 0.85, 0.8, 1.6);
  graze.position.set(-0.6, 1.5, LAYOUT.door.z + 0.6); graze.target.position.set(-0.8, 0, -4);
  graze.castShadow = true; graze.shadow.mapSize.set(2048, 2048); graze.shadow.bias = -0.001;
  scene.add(graze, graze.target);

  const camera = new THREE.PerspectiveCamera(30.5, W / H, 0.1, 200);
  camera.up.set(0, 0, -1); // top of frame = toward the door
  camera.position.set(0, 23.5, -7.75);
  camera.lookAt(0, 0, -7.75);
  return { scene, camera, bokeh: { focus: 23.0, aperture: 0.0004, maxblur: 0.004 }, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}
