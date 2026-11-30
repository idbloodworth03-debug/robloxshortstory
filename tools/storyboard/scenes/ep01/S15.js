// S15 (0:36.0-0:38.7): wide low-angle POV of someone lying on the entry-hallway floor, static locked-off camera.
// START FRAME: the front door is at the end of the hallway and the white slatted closet door is close by on the right
// wall in the foreground, standing open a crack with pure darkness in the gap. Everything is still. Only the two doors,
// the walls and the floor are in frame (no people). LIGHT: only the warm orange strip under the front door (the two
// foot shadows are still in it: the Guest is at the front door until the light dies at 0:39.3); a faint cold sliver of
// moonlight falls across the closet door so its dark gap reads.
// Set: the complete hallway: off-white walls, baseboards, the ceiling with its switched-off light, the coat hooks with
// the two jackets on the left wall, the sneakers kicked to the walls by the tackle (the shoe mat is gone from the hall, as in S14).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { brass } from '../../lib/materials.js';
import { nightBase, nightEnv, metalEnv, bake, closetVoid, doorGap, floorPool, gapHalo, darkenCeiling, entryProps, floors, sliverTexture } from '../../lib/helpers-g3.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22365e, ground: 0x0b0705, hemi: 0.25, fog: 0.014 });
  const env = nightEnv(renderer, scene, { intensity: 0.22, warm: 1.2 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true }); // closet still open a crack
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x6a6660);

  // the tackle's mess: the sneakers by the walls (same as S14)
  const { mat, shoes } = entryProps(apt);
  if (mat) mat.visible = false; // kicked out of the hall by the tackle (as in S14)
  [[-3.0, 1.2, 0.5], [-2.6, 2.2, -0.3], [2.75, 1.0, -0.4], [3.05, 2.1, 0.2]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.set(x, 0.24, LAYOUT.door.z + dz); shoes[i].rotation.y = ry; }
  });

  // the light under the front door, with the two still foot shadows far apart in it
  const feet = [{ x: -1.42, w: 0.62 }, { x: 1.4, w: 0.66 }];
  doorGap(scene, apt, { level: 1, feet, glow: 4.5, rect: 7 });
  floorPool(scene, { strength: 0.85, length: 7.5, width: 7.2, soft: 0.16, notches: feet, notchDepth: 0.9 });
  gapHalo(scene, { strength: 0.6, width: 5.4, height: 0.8, feet });
  const bounce = new THREE.RectAreaLight(0xff8a3a, 0.6, 3.6, 1.6);
  bounce.position.set(0, 0.05, LAYOUT.door.z + 1.2); bounce.lookAt(0, 1.2, LAYOUT.door.z);
  scene.add(bounce);

  // the faint cold sliver of moonlight across the closet door (through the living-room blinds, behind the POV)
  const moon = new THREE.SpotLight(0xa9c2ff, 60, 30, 0.12, 0.3, 1.0);
  moon.position.set(-7.5, 7.5, 1.5);
  moon.target.position.set(LAYOUT.closet.x, 3.9, LAYOUT.closet.z + 1.45);
  moon.map = sliverTexture({ width: 0.2, soft: 0.6, angle: -0.1, length: 0.9 });
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);
  // general night fill from the living room so walls, ceiling and jackets stay readable blue-black shapes
  const cold = new THREE.RectAreaLight(0x5a6c9e, 1.5, 6, 5);
  cold.position.set(-1.0, 6.5, -2.0); cold.lookAt(0.5, 2.5, -12);
  scene.add(cold);
  // a whisper of cold bounce on the ceiling (moonlight from the living room), so it isn't a black void
  apt.traverse((o) => { if (o.isMesh && Math.abs(o.position.y - LAYOUT.wallH) < 1e-3 && o.geometry.type === 'PlaneGeometry') { o.material.emissive = new THREE.Color(0x10162a); } });

  // the hall's switched-off ceiling light: from this low lens its white dome, lit from below against the dark ceiling,
  // reads as a floating egg (and the spec keeps this frame to the doors, walls and floor), so it is out for this shot.
  // params.dome = 1 instead flattens it to a dim flush-mount disc.
  for (const o of apt.children) if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.position.y > LAYOUT.wallH - 0.1 && o.position.z < LAYOUT.hall.zOpen) {
    if (!params.dome) { o.visible = false; continue; }
    o.scale.set(0.85, 0.32, 0.85);
    o.material = new THREE.MeshStandardMaterial({ color: 0x8a8c96, roughness: 0.5, emissive: new THREE.Color(0x1c2238) });
  }
  metalEnv(scene, env, 3.0);
  for (const f of floors(apt)) {
    f.material.roughness = 0.32; f.material.envMapIntensity = 0.6;
    f.material.emissive = new THREE.Color(0.4, 0.55, 1.5); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = 0.22;
  }
  const slotBrass = brass(); slotBrass.metalness = 0.55; slotBrass.roughness = 0.42; slotBrass.envMap = env; slotBrass.envMapIntensity = 2.5;
  const door = apt.userData.door;
  door.userData.flapPivot.traverse((o) => { if (o.isMesh) o.material = slotBrass; });

  // low on the boards at the hallway mouth, near the left wall, looking down the hall toward the door and the closet
  const camera = new THREE.PerspectiveCamera(92, W / H, 0.05, 200);
  camera.position.set(-2.6, 0.6, -3.3);
  camera.lookAt(2.2, params.ly ?? 3.0, -11.4);
  const focus = camera.position.distanceTo(new THREE.Vector3(LAYOUT.closet.x, 2.5, LAYOUT.closet.z));
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0006, maxblur: 0.004 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.82 } });
  return { ...out, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.25 };
}
