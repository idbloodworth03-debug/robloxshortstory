// S19 (0:48.7-0:51.9): medium shot of the SHUT closet door in the pitch-dark hallway, very slow push-in.
// START FRAME: the white slatted closet door is fully shut and still, thin black gaps between the slats.
// LIGHT: a low, slightly shaky white phone-flashlight beam from off-camera (Milo, kneeling, to the left) is the only
// light. Storyboard also marks the edit's composited glint: one round brass lens glint between two slats, high up,
// at the height of something very tall (24-36 px core, soft brass bloom).
// Strip under the front door: OFF (it died at 0:39.3). Closet: SHUT (from 0:40.1 on).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, bake, closetVoid, closetGlint, slatGapY, darkenCeiling, floors, softSpot, debugCamera } from '../../lib/helpers-g4.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.22, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: 0.18, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;

  // the flashlight: low, from Milo kneeling off-camera left, a little tilted (the "shaky" beam)
  const flash = softSpot(scene, { intensity: 70, distance: 26, angle: 0.4, penumbra: 0.9, decay: 1.5,
    pos: new THREE.Vector3(-1.4, 1.5, -5.0), target: new THREE.Vector3(CL.x, 1.9, CL.z + 0.4) });
  flash.map = null;
  // faint cold night fill so the walls stay blue-black shapes, never pitch black
  const cold = new THREE.RectAreaLight(0x5a6c9e, 1.1, 6, 4);
  cold.position.set(-2.5, 7.0, -3.0); cold.lookAt(3.6, 2.5, -10.5); scene.add(cold);
  // the flashlight's bounce off the boards and the slats (soft, cold)
  const bounce = new THREE.PointLight(0xc8d4ff, 2.0, 6, 1.6); bounce.position.set(1.8, 0.6, -7.6); scene.add(bounce);

  // the brass glint between two slats, high up (edit composite marked in the storyboard)
  closetGlint(scene, { y: slatGapY(26) + 0.02, z: CL.z + 0.15, core: 0.07, halo: 0.5, strength: 7, haloStrength: 0.8 });

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.35; f.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(64, W / H, 0.05, 200);
  camera.position.set(-3.1, 2.7, -4.6);
  camera.lookAt(CL.x, 4.1, CL.z - 0.35);
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(CL.x, 3, CL.z), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  const focus = camera.position.distanceTo(new THREE.Vector3(CL.x, 4, CL.z));
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0005, maxblur: 0.004 }, bloom: { strength: 0.6, radius: 0.5, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.2 };
}
