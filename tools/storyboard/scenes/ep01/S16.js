// S16 (0:40.1-0:41.9): medium close-up at floor level, static.
// START FRAME: Brody (barefoot from S09 on) sits slumped on the dark wooden floor of the entry hallway, hugging his
// glowing phone to his chest with both arms, head drooping, shoulders slumped (the printed grin never changes: the
// sadness is all body language). Behind him, slightly out of focus, the white slatted closet door is now FULLY SHUT.
// LIGHT: cold blue phone glow under his chin is the only key, faintly catching the closet slats behind him; the light
// under the front door is OFF (it died at 0:39.3). Storyboard marks the edit's 10-frame glint plant: one tiny brass
// glint (6-10 px) between two slats, high up, as a small warm dot.
// Screen direction: as from the couch side, low at the hallway mouth looking down the hall's right side: the closet
// wall is behind Brody on screen right, the front door further down the hall off-frame left.
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { glowSprite, nightBase, nightEnv, metalEnv, bake, closetVoid, closetGlint, slatGapY, darkenCeiling, floors, sitOnFloor, aimLimb, blankPhone, phoneGlow, debugCamera, report } from '../../lib/helpers-g4.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.22, fog: 0.01 });
  const env = nightEnv(renderer, scene, { intensity: 0.18, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false }); // closet SHUT, strip OFF
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;

  // ---- Brody sitting on the boards in front of the closet, facing the camera (-x), slumped forward
  const brody = makeBrody({ sandals: false });
  sitOnFloor(brody, { lean: params.lean ?? -0.36, legSpread: params.ls ?? 0.5 });
  const bp = params.bp || [2.0, -8.0];
  brody.position.x = bp[0]; brody.position.z = bp[1];
  brody.rotation.y = params.by ?? -0.9; // faces the camera (toward the living room)
  scene.add(brody);
  const r = brody.userData.rig;
  r.head.rotation.set(params.hd ?? 0.5, 0.05, -0.08); // head drooping
  scene.updateMatrixWorld(true);
  // both arms wrapped around the phone: rigid toy arms angled in, the block hands meeting over the phone at his chest
  const handR = new THREE.Vector3(-0.42, 2.85, 1.22), handL = new THREE.Vector3(0.42, 3.05, 1.18);
  r.body.localToWorld(handR); r.body.localToWorld(handL);
  aimLimb(r.armR, handR, 0.25);
  aimLimb(r.armL, handL, -0.25);
  // the phone clutched flat against his chest between the hands, screen tilted up toward his chin
  const phone = blankPhone({ glow: 0xa9c8ff, intensity: params.pi ?? 1.4, scale: 1.25 });
  const pp = new THREE.Vector3(0, 3.25, 0.72); r.body.localToWorld(pp);
  phone.position.copy(pp);
  const up = new THREE.Vector3(0, 5.0, 1.65); r.body.localToWorld(up);
  phone.lookAt(up);
  scene.add(phone);
  phoneGlow(phone, { color: 0x8fb6ff, rect: 3, point: 0, dist: 4, scale: 1.25 });
  // the screen glow under his chin + a faint cold spill that reaches the slats behind him
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(brody.quaternion);
  // (the dominant key: pushed out in front of the hands and a little lower, so it rakes up under his chin and forearms
  // in cold blue instead of blowing out a hot spot on his chest and face)
  const chin = new THREE.PointLight(params.chc ?? 0x9dbbff, params.chin ?? 5, params.chd ?? 3.2, 2); chin.position.copy(pp).addScaledVector(fwd, params.chf ?? 0.75).add(new THREE.Vector3(0, params.chy ?? 0.3, 0)); scene.add(chin);
  const spill = new THREE.PointLight(0x6f94e0, params.spill ?? 3, 5, 1.6); spill.position.copy(pp).add(new THREE.Vector3(0.9, 1.4, 0)); scene.add(spill);
  // the glow escaping between his arms (lens bloom on the hidden screen)
  glowSprite(scene, pp.clone().addScaledVector(fwd, 0.25).add(new THREE.Vector3(0, 0.25, 0)), { size: params.gs ?? 1.3, color: 0x8fb6ff, strength: params.gst ?? 0.4, depthTest: false });
  // a very low neutral fill from the living room: only enough that his peach skin, yellow tee and red shorts keep
  // their colour instead of going grey (the cold under-chin glow stays the dominant key: the light has just died)
  const fill = new THREE.PointLight(0xffe2cf, params.fill ?? 1.5, 9, 1.6); fill.position.set(-1.6, 3.4, -3.2); scene.add(fill);

  // ---- night fill so the hall reads as blue-black shapes, never a void
  const cold = new THREE.RectAreaLight(0x4f6296, params.cf ?? 1.2, 6, 5);
  cold.position.set(-3.0, 7.5, -4.5); cold.lookAt(3.6, 2.5, -9.0); scene.add(cold);

  // the tiny brass glint between two slats, high up (the edit's 10-frame plant at 0:40.6)
  closetGlint(scene, { y: slatGapY(25) + 0.02, z: CL.z - 0.45, core: 0.035, halo: 0, strength: 6 });

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.35; f.material.envMapIntensity = 0.5; }

  // low on the boards just inside the living room, a longer lens looking down the hallway's right side: Brody large
  // in frame, the shut closet compressed behind him and slightly soft
  const camera = new THREE.PerspectiveCamera(params.fov ?? 43, W / H, 0.05, 200);
  camera.position.set(...(params.cp || [-3.0, 2.0, 0.6]));
  camera.lookAt(...(params.cl || [2.0, 2.85, -8.4]));
  const head = r.head.getWorldPosition(new THREE.Vector3());
  report(params, camera, W, H, { head, phone: pp, glint: new THREE.Vector3(CL.x, slatGapY(25), CL.z - 0.45), closetTop: new THREE.Vector3(CL.x, CL.h, CL.z), feet: brody.position.clone().setY(0) });
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(1, 2, -8), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  const focus = camera.position.distanceTo(head);
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0012, maxblur: 0.008 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.25 };
}
