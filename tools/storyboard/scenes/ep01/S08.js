// S08 (0:16.6-0:19.7): medium-wide, static, from behind the couch, looking down the short entry hallway at the door.
// START FRAME: Brody stands in the hallway, seen only from behind, both arms raised, facing the front door a few
// steps ahead of him (sandals ON: blue on his right foot, green on his left). On the hallway's right wall the white
// slatted closet door still stands open a crack, pure darkness in the gap. The warm strip under the door silhouettes
// him; the rest of the room is dark but reads as a real, lived-in apartment: the couch back and the gray throw in the
// foreground, the coffee table (snack box, mug, Brody's abandoned phone still glowing) on the round rug, the trimmed
// hallway opening, coats on the left hallway wall, the shoe mat at the door, the switched-off ceiling lights.
// Facing -z, Brody's RIGHT side (rig.armR, the wristband) is at +x = screen right.
// In figures.js a NEGATIVE x rotation swings a hanging limb forward (toward the figure's facing direction).
import * as THREE from 'three';
import { makeBrody, pose } from '../../lib/figures.js';
import { makeApartment, makePhone, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripLine, stripBounce, floorPool, stripHalo, tuneMaterials, closetVoid, darkenCeiling, blindsTexture, blobShadow, bake } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x2a3d66, ground: 0x0c0806, hemi: 0.62, fog: 0.01 });
  const env = nightEnvironment(renderer, scene, { intensity: 0.14 });
  // closetOpen < 0 swings the leaf OUT into the hallway (see closetVoid in helpers-g2door.js); the void card makes the
  // crack pure black. Cheated a little wide so the black crack reads on a phone.
  const apt = makeApartment({ closetOpen: -0.14, doorStrip: true });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x6a6660);
  // the lib's strip spot fans 75 degrees up into the room and lights the ceiling; keep it low (it still casts the
  // silhouette shadows) and let the floor pool + rect line carry the glow
  await stripLine(scene, apt, { intensity: 26, spot: 9, stripGlow: 3.2 });
  floorPool(scene, { strength: 1.45, length: 8.5, width: 7.0, soft: 0.22 });
  stripHalo(scene, { strength: 0.6, width: 5.6, height: 1.2 });
  stripBounce(scene, { intensity: 2.6, aimY: 0.8, dz: 1.0, depth: 1.8 }); // the lower door glows warm past him

  // Brody: rushing the door, both arms thrown up in a V (seen from behind the whole arm rises from the shoulder, so
  // the arms read as attached), mid-stride, leaning in. The lowest sandal corner is planted on the boards below.
  const brody = pose(makeBrody({ sandals: true }), {
    armR: [-2.75, 0, -0.24], armL: [-2.7, 0, 0.2],
    legR: [0.3, 0, 0], legL: [-0.3, 0, 0],
    body: [0.08, 0, 0], head: [-0.06, 0, 0],
  });
  const B = { x: 0.12, z: -9.6 };
  brody.position.set(B.x, 0, B.z);
  brody.rotation.y = Math.PI + 0.05;
  brody.updateMatrixWorld(true);
  const { legR, legL } = brody.userData.rig;
  const footMin = Math.min(new THREE.Box3().setFromObject(legR).min.y, new THREE.Box3().setFromObject(legL).min.y);
  brody.position.y = -footMin - 0.03; // sink a hair so the rear sole sits on the boards
  scene.add(brody);
  // contact shadow: a soft dark ellipse under his feet, plus the shadow the strip (low, behind him) throws back toward
  // us. The floor pool is an additive decal that ignores occluders, so his shadow is painted in on top of it.
  blobShadow(scene, { x: B.x, z: B.z + 0.15, w: 2.6, d: 2.2, opacity: 0.65 });
  castShadowToward(scene, { x: B.x + 0.05, z0: B.z - 0.35, length: 5.5, w0: 2.3, w1: 3.6, opacity: 0.82 });

  // Brody's own phone, left face-up on the coffee table when he jumped up: a blank cold-blue glow (no UI)
  const phone = makePhone({ screenOn: true, color: 0x6f9cf0 });
  phone.rotation.set(-Math.PI / 2, 0, 0.35); phone.position.set(LAYOUT.couch.x + 0.2, 1.52, -0.05);
  phone.children[1].material.emissive.set(0x2f6fe0); phone.children[1].material.emissiveIntensity = 1.1; // cold blue, not a white card
  scene.add(phone);
  const phoneGlow = new THREE.PointLight(0x7fa6ff, 5, 4.0, 2); phoneGlow.position.set(LAYOUT.couch.x + 0.2, 2.0, -0.05); scene.add(phoneGlow);

  tuneMaterials(scene, { metalEnv: 3.0, env });

  // moonlight through the half-closed blinds of the left-wall window: faint cold bars across the rug and table
  const moon = new THREE.SpotLight(0x9db8f0, 150, 32, 0.2, 0.4, 1.2);
  moon.position.set(LAYOUT.room.x0 + 0.5, 6.4, 6.4); moon.target.position.set(-1.6, 0.0, -2.6);
  moon.map = blindsTexture({ slats: 8, duty: 0.42 });
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0008;
  scene.add(moon, moon.target);
  // a faint cold sliver of the same moonlight down the right hallway wall, so the closet's white leaf edge pops
  const sliver = new THREE.SpotLight(0xa9c6ff, 22, 40, 0.09, 0.9, 1.0);
  sliver.position.set(-6.0, 8.5, 6.0); sliver.target.position.set(LAYOUT.closet.x - 0.4, 3.8, LAYOUT.closet.z + 1.1);
  scene.add(sliver, sliver.target);
  // cold night fill from the living room onto Brody's back (moonlight + the phone), soft, so his colors read
  const back = new THREE.RectAreaLight(0x6a88d0, 4.2, 3.5, 4.5);
  back.position.set(-0.6, 6.0, 1.0); back.lookAt(B.x, 3.4, B.z);
  scene.add(back);
  const backSpot = new THREE.SpotLight(0x8aa6e8, 45, 30, 0.16, 0.7, 1.5);
  backSpot.position.set(-0.3, 6.6, 2.0); backSpot.target.position.set(B.x, 3.3, B.z);
  scene.add(backSpot, backSpot.target);
  // the same moonlight just catches the top edge of the couch back and the throw (foreground reads as a couch)
  const couchMoon = new THREE.SpotLight(0x8aa4e6, 140, 20, 0.35, 1.0, 1.2);
  couchMoon.position.set(-9.0, 7.0, 9.4); couchMoon.target.position.set(0.0, 3.6, 4.6);
  scene.add(couchMoon, couchMoon.target);
  // warm rim on Brody from the strip (the strip is low; this lifts the rim onto his edges, arms and beanie)
  const rim = new THREE.SpotLight(0xff8a3a, 46, 12, 0.45, 0.8, 1.6);
  rim.position.set(0.6, 0.9, LAYOUT.door.z + 0.8); rim.target.position.set(B.x, 4.4, B.z);
  scene.add(rim, rim.target);

  const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 200);
  camera.position.set(-1.8, 6.8, 8.0);
  camera.lookAt(0.5, 3.0, -8.0);
  if (params.debug) scene.add(new THREE.AmbientLight(0xffffff, 2));
  const focus = camera.position.distanceTo(new THREE.Vector3(B.x, 3.5, B.z));
  const out = await bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0005, maxblur: 0.005 }, bloom: { strength: 0.5, radius: 0.55, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.5 }, exposure: 1.4 };
}

// A floor shadow decal that is darkest at its near end (z0, at the feet) and fades and widens toward +z (the camera):
// the shadow a low light source behind the figure throws across the boards.
function castShadowToward(scene, { x = 0, z0 = 0, length = 5, w0 = 2, w1 = 3.5, opacity = 0.8 } = {}) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d'); const img = g.createImageData(128, 256);
  const W = Math.max(w0, w1);
  for (let j = 0; j < 256; j++) {
    const v = j / 255; // 0 at the feet, 1 far end
    const half = (w0 + (w1 - w0) * v) / W / 2; // normalized half-width
    const soft = 0.06 + 0.22 * v;
    const fall = Math.pow(1 - v, 1.6) * Math.min(1, v * 14 + 0.35);
    for (let i = 0; i < 128; i++) {
      const u = Math.abs(i / 127 - 0.5);
      const e = Math.max(0, Math.min(1, (half - u) / soft + 0.5));
      const a = fall * e * e * (3 - 2 * e);
      const k = (j * 128 + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 0; img.data[k + 3] = Math.round(255 * a);
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, length), new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  m.rotation.x = -Math.PI / 2; // canvas row 0 (flipY -> local +y) lands at the -z end, i.e. at the feet
  m.position.set(x, 0.009, z0 + length / 2); m.renderOrder = 2;
  scene.add(m);
  return m;
}
