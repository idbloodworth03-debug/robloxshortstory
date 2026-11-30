// S18 (0:46.4-0:48.7): close-up, static.
// START FRAME (t=0): Milo kneels on the dark floor of the entry hallway holding his phone; its cold blue glow lights his
// face from below. He faces the camera, his head not yet turned. (The printed decal never changes: the fear is all in
// the stillness and the slow head turn.)
// END FRAME (params.t=1, tag "end", optional): he has turned his head over his left shoulder toward the closet behind
// him on screen right.
// LIGHT: cold blue phone glow is the only key. Behind him, soft and dark, the hallway: the shut white slatted closet on
// the right wall, the front door at the end (no light under it: OFF since 0:39.3), the coats on the left wall.
// Screen direction as from the couch: camera in the living room looking down the hallway (-z); the closet wall is
// screen right, the front door at the far end.
import * as THREE from 'three';
import { makeMilo, pose } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, bake, closetVoid, darkenCeiling, floors, kneel, aimLimb, handPos, blankPhone, phoneGlow, glowSprite, debugCamera, report } from '../../lib/helpers-g4.js';

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.2, fog: 0.02, fogColor: 0x03050c });
  const env = nightEnv(renderer, scene, { intensity: 0.18, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false }); // closet SHUT, strip OFF
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;

  // ---- Milo kneeling in the hallway, a little toward the living room from the closet, facing the camera (+z)
  const milo = makeMilo();
  kneel(milo, { lean: params.lean ?? -0.1 });
  const mp = params.mp || [1.85, -6.2];
  milo.position.x = mp[0]; milo.position.z = mp[1];
  milo.rotation.y = params.my ?? -0.12;
  scene.add(milo);
  const r = milo.userData.rig;
  scene.updateMatrixWorld(true);
  // both hands hold the phone low in front of his chest (rigid arms angled in and forward)
  const hR = new THREE.Vector3(-0.3, 3.3, 1.5), hL = new THREE.Vector3(0.3, 3.35, 1.5);
  r.body.localToWorld(hR); r.body.localToWorld(hL);
  aimLimb(r.armR, hR, 0.3); aimLimb(r.armL, hL, -0.3);
  // head: facing camera at t=0, turned over his LEFT shoulder (+x side, screen right, toward the closet) at t=1
  r.head.rotation.set(params.hx ?? 0.08, (params.hy ?? 1.05) * t, 0);
  r.head.updateMatrixWorld(true);
  const phone = blankPhone({ glow: 0xa9c8ff, intensity: 1.2 });
  const pp = new THREE.Vector3(0, 3.62, 1.62); r.body.localToWorld(pp);
  phone.position.copy(pp);
  const headW = r.head.getWorldPosition(new THREE.Vector3());
  phone.lookAt(headW); // screen faces his face; the camera sees the plain black back
  scene.add(phone);
  phoneGlow(phone, { color: 0x8fb6ff, rect: 4, point: 0 });
  // the glow on his face from below
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(milo.quaternion);
  // a soft area light on the screen plane, facing his face, so the glow rakes up from below (chin and cheeks bright,
  // brow and hair falling off)
  const under = new THREE.PointLight(0x9cbcff, params.uf ?? 4.5, 2.6, 2);
  under.position.copy(pp).addScaledVector(fwd, -0.55).add(new THREE.Vector3(0, -0.15, 0)); scene.add(under);
  // the phone edge glow seen around the slab (lens bloom)
  glowSprite(scene, pp.clone().add(new THREE.Vector3(0, 0.2, -0.1)), { size: 1.1, color: 0x8fb6ff, strength: params.gs ?? 0.25 });

  // ---- background: a faint cold night fill down the hall so the closet slats and the door read as soft shapes
  const hall = new THREE.PointLight(0x4a6aa8, params.hf ?? 5, 10, 1.4); hall.position.set(0.5, 6.8, -10.5); scene.add(hall);
  const slats = new THREE.SpotLight(0x7f9ad8, params.sl ?? 14, 12, 0.5, 0.9, 1.4);
  slats.position.set(-2.0, 5.5, -5.0); slats.target.position.set(CL.x, 3.4, CL.z); scene.add(slats, slats.target);
  // a cold rim on his hair and shoulders from the hall so his silhouette separates
  const rim = new THREE.SpotLight(0x9fb4ea, params.rim ?? 9, 9, 0.35, 0.9, 1.5);
  rim.position.set(mp[0] - 1.0, 6.4, mp[1] - 3.2); rim.target.position.set(mp[0], 3.6, mp[1]); scene.add(rim, rim.target);

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.4; f.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(params.fov ?? 42, W / H, 0.05, 200);
  camera.position.set(...(params.cp || [mp[0] - 1.6, 3.1, mp[1] + 6.4]));
  camera.lookAt(...(params.cl || [mp[0] + 0.5, 2.45, mp[1]]));
  report(params, camera, W, H, { head: headW, phone: pp, closetMid: new THREE.Vector3(CL.x, 3.5, CL.z), door: new THREE.Vector3(0, 4, LAYOUT.door.z) });
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(1, 2, -7), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  const focus = camera.position.distanceTo(headW);
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0016, maxblur: 0.01 }, bloom: { strength: 0.5, radius: 0.5, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.5 }, exposure: 1.4 };
}
