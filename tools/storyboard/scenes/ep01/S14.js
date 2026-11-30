// S14 (0:33.3-0:36.0 and 0:38.7-0:40.1): extreme low-angle POV lying flat on the floor, looking along the floorboards
// at the gap under the front door, static.
// START FRAME (t=0): the warm orange light in the gap under the door is blocked by two dark foot shadows, one at each
// far edge of the door, impossibly far apart. Only the two still shadows and the light strip are visible in the gap.
// END FRAME (params.t=1, tag "end"): the light under the door has clicked off to black while the two shadows are still
// there (a last faint ember in the gap keeps the two dark gaps readable for the edit's keyframe).
// Set: the real front door of the complete apartment (trim, deadbolt, mail slot, peephole), the hallway walls with the
// coat hooks and jackets on the left, the shoe mat and the sneakers kicked to the walls by the tackle.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, bake, closetVoid, doorGap, floorPool, gapHalo, darkenCeiling, entryProps, floors } from '../../lib/helpers-g3.js';
import { brass } from '../../lib/materials.js';

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const on = t < 0.5;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22365e, ground: 0x0b0705, hemi: on ? 0.22 : 0.16, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: on ? 0.22 : 0.12, warm: on ? 1.3 : 0.05 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: on });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt);

  // the tackle kicked the sneakers and the shoe mat aside: they sit against the walls, clear of the gap
  const { mat, shoes } = entryProps(apt);
  if (mat) mat.visible = false; // kicked off along the boards by the tackle (out of this low frame)
  [[-3.0, 1.2, 0.5], [-2.6, 2.2, -0.3], [2.75, 1.0, -0.4], [3.05, 2.1, 0.2]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.set(x, 0.24, LAYOUT.door.z + dz); shoes[i].rotation.y = ry; }
  });

  // the gap under the door + the two foot shadows, too far apart (each right at a far edge of the door)
  const feet = [{ x: -1.42, w: 0.62 }, { x: 1.4, w: 0.66 }];
  const gap = doorGap(scene, apt, { level: on ? 1 : 0, residual: on ? 0 : 0.026, feet, glow: params.glow ?? 2.6, rect: 5 });
  // storyboard cheat (as S17 lifts the closet leaf): the slot is drawn 1.6x taller and the slab raised to match, so the
  // lit gap and the two foot blocks standing in it read on a phone
  gap.group.scale.y = 1.6;
  // raise the slab and its hardware to match (the side trims stay on the boards)
  for (const o of apt.userData.door.children) if (Math.abs(o.position.x) < LAYOUT.door.w / 2) o.position.y += 0.08;
  if (on) {
    floorPool(scene, { strength: 0.75, length: 6.5, width: 7.2, soft: 0.16, notches: feet, notchDepth: 0.95 });
    gapHalo(scene, { strength: params.halo ?? 0.4, width: 5.4, height: 0.7, feet });
    // warm floor bounce climbing the lower door (fades out above the mail slot)
    const bounce = new THREE.RectAreaLight(0xff8a3a, 0.45, 3.6, 1.4);
    bounce.position.set(0, 0.05, LAYOUT.door.z + 1.0); bounce.lookAt(0, 1.0, LAYOUT.door.z);
    scene.add(bounce);
    const kiss = new THREE.PointLight(0xff9448, 0.7, 4.5, 1.7); kiss.position.set(0.3, 0.6, LAYOUT.door.z + 2.0); scene.add(kiss);
  }
  // faint cold night fill from the living room behind the POV, so the door is a readable blue-black shape
  const cold = new THREE.RectAreaLight(on ? 0x5a6c9e : 0x5a6584, on ? 0.75 : 0.5, 6, 4);
  cold.position.set(-1.0, 5.5, LAYOUT.door.z + 9); cold.lookAt(0, 2.5, LAYOUT.door.z);
  scene.add(cold);
  // moonlight from the living room bouncing off the hallway ceiling: a faint cold sheen along the boards
  const sheen = new THREE.RectAreaLight(0x6c7aa6, on ? 0.4 : 0.6, 5, 7);
  sheen.position.set(0, 8.8, LAYOUT.door.z + 5.5); sheen.lookAt(0, 0, LAYOUT.door.z + 3.0);
  scene.add(sheen);
  metalEnv(scene, env, on ? 3.0 : 1.5);
  // the boards: a little glossier (waxed), so the strip lays a long broken reflection toward the lens
  for (const f of floors(apt)) {
    f.material.roughness = 0.3; f.material.envMapIntensity = 0.6;
    // a whisper of cold ambient in the boards (the moonlit living room behind us), so the floor is never a black void
    f.material.emissive = new THREE.Color(0.4, 0.55, 1.5); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = on ? 0.25 : 0.42;
  }
  // the mail-slot brass: less mirror-like so it picks up the warm bounce instead of reflecting the dark ceiling
  const slotBrass = brass(); slotBrass.metalness = 0.55; slotBrass.roughness = 0.42; slotBrass.envMap = env; slotBrass.envMapIntensity = on ? 2.5 : 1.0;
  const door = apt.userData.door;
  door.userData.flapPivot.traverse((o) => { if (o.isMesh) o.material = slotBrass; });
  door.children.forEach((o) => { if (o.isMesh && Math.abs(o.position.y - 2.55) < 0.01 && o.position.z < 0.2) o.material = slotBrass; });

  // flat on the boards, a few metres back, a longer lens on the lower door: the lit slot (drawn 1.6x taller, above) and
  // the two foot blocks read on a phone; knob, deadbolt and mail slot stay in, the peephole crops off the top
  const camera = new THREE.PerspectiveCamera(params.fov ?? 55, W / H, 0.05, 200);
  camera.position.set(0.0, 0.18, LAYOUT.door.z + 6.8);
  camera.lookAt(0.0, 1.15, LAYOUT.door.z);
  const focus = camera.position.distanceTo(new THREE.Vector3(0, 0.06, LAYOUT.door.z));
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0012, maxblur: 0.006 }, bloom: { strength: on ? (params.bloom ?? 0.45) : 0.35, radius: 0.45, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.25 };
}
