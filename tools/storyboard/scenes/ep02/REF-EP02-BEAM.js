// REF-EP02-BEAM: the moody look test for Part 2 (NOT a shot): the open closet lit ONLY by Milo's phone flashlight from the
// hallway, in Part 1's night look (VIDEO_RULES B2/B6 numbers: night base + cold env, the cold #f4f7ff beam with its
// faint volumetric cone, cold fill from the living room, rim from the front-door end, DoF + bloom, grain 0.06,
// vignette 0.6). Medium from behind Milo's shoulder (S03's end framing): the beam settles on the brass peephole between
// the charcoal and orange coats; the brown coat in the dark behind; the torn strip catching the beam's spill.
// params.blink = 1: the lens dark (the blink frame).
import * as THREE from 'three';
import { makeApartment2, flashlightRig, CLOSET } from '../../lib/ep02-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { nightBase, nightEnv, metalEnv, darkenCeiling, floors, aimLimb, handPos, kneel, blankPhone, phoneGlow } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.25, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: 0.2, warm: 0, cold: 1.0 });
  const apt = makeApartment2('B06', { ceilingLights: false });
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }
  if (params.blink) apt.userData.peephole.userData.setOpen(0);

  // ---- Milo kneeling in the hallway (B03: he leans in after his beam), the phone held out in his right hand, its LED
  // toward the peephole
  const P = CLOSET.peephole;
  const milo = makeMilo(); scene.add(milo);
  const mpos = new THREE.Vector3(params.mx ?? 0.35, 0, params.mz ?? -9.05);
  kneel(milo, { lean: -0.12 });
  milo.position.x = mpos.x; milo.position.z = mpos.z;
  const dir = new THREE.Vector3(P.x - mpos.x, 0, P.z - mpos.z).normalize(), right = new THREE.Vector3(-dir.z, 0, dir.x);
  milo.rotation.y = Math.atan2(dir.x, dir.z);
  setFace(milo, FACE_VARIANTS.miloScared);
  const mr = milo.userData.rig;
  scene.updateMatrixWorld(true);
  const handT = mpos.clone().addScaledVector(dir, 1.5).addScaledVector(right, 0.45).setY(3.0);
  aimLimb(mr.armR, handT, 0);
  aimLimb(mr.armL, mpos.clone().addScaledVector(dir, 0.6).addScaledVector(right, -0.9).setY(1.2), 0);
  scene.updateMatrixWorld(true);
  const hand = handPos(mr.armR);
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: 1.6 });
  phone.position.copy(hand);
  phone.lookAt(hand.clone().multiplyScalar(2).sub(P)); // +z (the screen) toward Milo, the LED side toward the closet
  scene.add(phone);
  phoneGlow(phone, { rect: 2, point: 1.5, dist: 4 });
  const fl = flashlightRig(scene, phone, { target: P.clone().add(new THREE.Vector3(0, 0.1, 0)), intensity: params.flash ?? 18, angle: 0.32, penumbra: 0.8, spill: 0.22, coneOpts: { radius: 0.4, strength: 0.08, length: 1.2 } });

  // ---- Part 1's night fill: cold area light from the living room, a cold rim from the front-door end
  const cold = new THREE.RectAreaLight(0x5a6c9e, 2.0, 8, 6); cold.position.set(-2.5, 6.5, 2.5); cold.lookAt(1.5, 3, -8); scene.add(cold);
  const rim = new THREE.SpotLight(0x8aa8e8, 14, 16, 0.6, 0.9, 1.5); rim.position.set(-0.8, 8.6, -12.5); rim.target.position.set(0.6, 4.2, -6.8); scene.add(rim, rim.target);
  metalEnv(scene, env, 2.5);

  const camera = new THREE.PerspectiveCamera(54, W / H, 0.05, 200);
  camera.position.set(params.cx ?? -2.6, params.cy ?? 6.0, params.cz ?? -7.75); camera.lookAt(4.8, 3.9, -8.6);
  camera.updateMatrixWorld(true);
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(P), aperture: 0.0005, maxblur: 0.004 }, bloom: { strength: 0.5, radius: 0.5, threshold: 0.85 } });
  return { scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.28, update(t) { live.frame(t, () => fl.update(), 1); } };
}
