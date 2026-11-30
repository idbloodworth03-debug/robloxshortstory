// S20 (0:51.9-0:54.0, then the FREEZE 0:54.0-0:58.5): medium-wide static shot down the dark entry hallway.
// START FRAME (t=0): Brody stands at the SHUT white slatted closet door, seen from behind at a three-quarter angle,
// barefoot, his right hand with the bright orange wristband on the small round brass knob (not yet turned). A few
// steps behind him Milo kneels on the floor, frozen mid-reach, one arm stretched toward Brody, an arm's length of
// empty air between them (no contact). LIGHT: the cold white beam of the phone in Milo's other hand is the key,
// throwing long shadows across the closet slats; faint cold night fill; the light under the front door is OFF.
// END FRAME (params.t=1, tag "end"): the knob half-turned (Brody's wrist twisted) = the freeze-frame and cover image;
// the brass glint between the slats, high up (same size as S19), as composited in the edit.
// Screen direction as from the couch: the hallway runs away from camera toward the front door; the closet is on the
// hallway's RIGHT wall; the knob is on the closet's right edge (the living-room side).
import * as THREE from 'three';
import { makeMilo, makeBrody, pose } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { report, beamCone, nightBase, nightEnv, metalEnv, bake, closetVoid, closetGlint, slatGapY, darkenCeiling, floors, softSpot, aimLimb, handPos, kneel, blankPhone, phoneGlow, phoneLed, debugCamera } from '../../lib/helpers-g4.js';

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.25, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: 0.2, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;
  scene.updateMatrixWorld(true);
  const knob = apt.userData.closet.userData.knob;
  knob.material = new THREE.MeshPhysicalMaterial({ color: 0xc29a45, metalness: 0.55, roughness: 0.38, clearcoat: 0.4 }); // reads brass under direct light
  knob.scale.setScalar(params.ks ?? 1.8); // storyboard cheat: a slightly bigger knob so the brass reads around the hand
  const kp = new THREE.Vector3(); knob.getWorldPosition(kp);

  // ---- Brody at the closet, angled 25 deg toward the front door, barefoot; his RIGHT arm (rig.armR) on the knob.
  // Rigid toy arms: he stands an arm's length from the knob.
  const yaw = 0.44; // facing (cos, -sin): mostly +x (the closet), a little toward the front door
  const f = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), rgt = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const brody = makeBrody({ sandals: false });
  const bc = kp.clone().addScaledVector(f, -1.72).addScaledVector(rgt, -1.62); bc.y = 0;
  brody.position.copy(bc);
  brody.rotation.y = Math.PI / 2 + yaw;
  scene.add(brody);
  const br = brody.userData.rig;
  pose(brody, { armL: params.bal || [-0.3, 0, -0.14], head: [0.14, -0.1, 0], body: [0.03, 0, 0], legR: [-0.06, 0, 0], legL: [0.08, 0, 0] });
  scene.updateMatrixWorld(true);
  // solve his stance so the block hand lands on the knob (the hand's palm face just touching the brass)
  const grip = kp.clone().add(new THREE.Vector3(...(params.grip || [-0.22, 0.05, -0.85]))); // the brass peeks out on the camera side of the block hand
  for (let i = 0; i < 6; i++) {
    aimLimb(br.armR, grip, -0.35 - 1.0 * t);
    const d = grip.clone().sub(handPos(br.armR, 0.19)); d.y = 0;
    brody.position.add(d); scene.updateMatrixWorld(true);
  }
  aimLimb(br.armR, grip, -0.35 - 1.0 * t);
  bc.copy(brody.position);

  // ---- Milo kneeling a few steps behind Brody (Brody faces the closet, so behind him is toward the hallway's left
  // wall), turned 3/4 toward the lens so his worried face decal reads, frozen mid-reach: his LEFT arm (the side nearer
  // Brody) stretched toward Brody's back with an arm's length of empty air (a clear dark gap on screen, no contact);
  // the phone in his right hand, held low, its flashlight on Brody and the slats
  const milo = makeMilo();
  kneel(milo, { lean: params.lean ?? -0.12 });
  const mc = new THREE.Vector3(params.mx ?? -2.8, 0, params.mz ?? -4.8);
  milo.position.x = mc.x; milo.position.z = mc.z;
  milo.rotation.y = params.my ?? 0.7; // faces (sin, cos): 3/4 toward the lens, so his worried face decal reads
  scene.add(milo);
  const mr = milo.userData.rig;
  pose(milo, { head: [0.0, params.mhy ?? 0.25, 0] }); // head turned a little further toward Brody
  scene.updateMatrixWorld(true);
  const reachArm = (params.reach ?? 'L') === 'R' ? mr.armR : mr.armL, phoneArm = reachArm === mr.armR ? mr.armL : mr.armR;
  aimLimb(reachArm, new THREE.Vector3(...(params.rt || [bc.x - 1.95, 2.6, bc.z + 0.95]))); // his LEFT arm (the Brody side) stretched toward Brody's back, ending in clear air
  // the phone hand (his right, on the camera side): forward and low, the flashlight on the back of the phone aimed
  // past Brody at the closet leaf
  aimLimb(phoneArm, mc.clone().add(new THREE.Vector3(...(params.pa || [1.0, 1.7, 0.3])))); // held low, so the beam passes under the reaching arm
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: 1.6 });
  scene.add(phone);
  const ph = handPos(phoneArm, params.pal ?? -0.2); // the slab sticks out past the block hand so it reads (the hand grips its lower end)
  phone.position.copy(ph);
  phone.lookAt(ph.clone().sub(new THREE.Vector3(CL.x - ph.x, 3.4 - ph.y, CL.z - ph.z))); // screen toward Milo, LED toward the closet
  phoneLed(phone);
  phoneGlow(phone, { rect: 2, point: 1.5, dist: 4 });
  scene.updateMatrixWorld(true);
  const ledPos = new THREE.Vector3(); phone.localToWorld(ledPos.set(0.14, 0.36, -0.12));

  // ---- light: Milo's flashlight is the key, throwing Brody's long shadow across the slats
  // aimed past Brody's right side at the knob: his body sits in the beam's soft edge, the wristband hand in its core,
  // and his shadow falls long across the slats toward the hinge side
  const beamTarget = new THREE.Vector3(CL.x, params.bty ?? 3.8, CL.z + (params.btz ?? -0.2)); // the whole leaf in the beam
  const flash = softSpot(scene, { intensity: params.fi ?? 20, distance: 30, angle: params.fa ?? 0.5, penumbra: 0.85, decay: 1.4,
    pos: ledPos, target: beamTarget, mapSize: 2048 });
  beamCone(scene, ledPos, beamTarget, { radius: 0.4, strength: params.bs ?? 0.08, length: 1.1 }); // the near part of the beam in the air
  // a soft wide spill of the same beam so the closet slats around Brody's shadow catch some light
  const spill = softSpot(scene, { intensity: params.fsp ?? 9, distance: 30, angle: 0.7, penumbra: 1.0, decay: 1.4,
    pos: ledPos, target: new THREE.Vector3(CL.x, 3.6, CL.z), mapSize: 1024 });
  // the phone screen's cold glow catching Milo's face and reaching sleeve
  const miloHead = mr.head.getWorldPosition(new THREE.Vector3());
  const screenGlow = new THREE.PointLight(0x9fc4ff, params.sg ?? 4, 2.8, 2);
  screenGlow.position.copy(miloHead).add(new THREE.Vector3(1.0, -0.6, 0.6)); scene.add(screenGlow);
  // a cold kiss along Milo's outstretched arm and hand so the reach (and the empty air past it) reads
  const reachHand = handPos(reachArm);
  const armGlow = new THREE.PointLight(0xaec4ff, params.ag ?? 7, 3.0, 2); armGlow.position.copy(reachHand).add(new THREE.Vector3(-0.4, 1.1, 0.9)); scene.add(armGlow);
  // the flashlight's spill on Brody's wristband hand and the brass knob (the hero detail of the freeze-frame)
  const handKick = new THREE.SpotLight(0xe8eeff, params.hkk ?? 9, 7, 0.34, 1.0, 1.6);
  handKick.position.copy(kp).add(new THREE.Vector3(-1.6, 1.6, 2.2)); handKick.target.position.copy(kp); scene.add(handKick, handKick.target);
  // cold night fill from the living-room window (behind camera, left) so walls, doors and coats read blue-black
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cf ?? 2.2, 8, 6);
  cold.position.set(-4.0, 7.0, 5.0); cold.lookAt(0.5, 2.0, -8); scene.add(cold);
  // a dim cold kick down the hall so the front door and the coats separate from the dark
  const hallKick = new THREE.PointLight(0x4a6aa8, params.hk ?? 6, 9, 1.6); hallKick.position.set(-1.2, 7.2, -10.5); scene.add(hallKick);
  // cold rim from deep in the hall on Brody's beanie and shoulders and on Milo's hair, so both silhouettes separate
  const rim = new THREE.SpotLight(0x8fa8e0, params.rim ?? 22, 16, 0.6, 0.9, 1.5);
  rim.position.set(-0.6, 8.6, -11.5); rim.target.position.set(-0.6, 3.5, -6.8); scene.add(rim, rim.target);
  // a cold rim from down the hall on Milo (3/4 to camera) so his kneeling, reaching silhouette separates from the wall
  const miloRim = new THREE.SpotLight(0x8fa8e0, params.mrim ?? 10, 14, 0.35, 0.9, 1.5);
  miloRim.position.set(-2.6, 6.5, -12); miloRim.target.position.copy(mc).setY(2.5); scene.add(miloRim, miloRim.target);
  // a soft neutral top kick on Brody's beanie (the beam's spill bouncing off the white closet and ceiling), so the
  // beanie reads bright orange under the cold light instead of maroon
  const bh = br.head.getWorldPosition(new THREE.Vector3());
  const beanieKick = new THREE.SpotLight(0xfff0e0, params.bk ?? 25, 9, 0.12, 0.7, 1.5);
  beanieKick.position.copy(bh).add(new THREE.Vector3(-1.6, 4.5, 3.0)); beanieKick.target.position.copy(bh).add(new THREE.Vector3(0, 0.5, 0)); scene.add(beanieKick, beanieKick.target);
  // (no separate slat-bounce light: any small point light here reflects as a hot spot in the clearcoat and the boards)

  // the brass glint between two slats, high up (same as S19); present in the end frame (the freeze composite)
  let glint = null;
  if (t > 0.5 || params.glint) glint = closetGlint(scene, { y: slatGapY(26) + 0.02, z: CL.z + 0.15, core: params.gc ?? 0.16, halo: params.gh ?? 1.3, strength: 8, haloStrength: 0.9 });

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.35; f.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(params.fov ?? 59, W / H, 0.05, 200);
  camera.position.set(...(params.cp || [-1.8, 7.6, 7.0]));
  camera.lookAt(...(params.cl || [0.3, 3.0, -7.0]));
  camera.updateMatrixWorld(true);
  // billboard the glint so it reads as a round brass glint (as in S19), not a flat disc seen edge-on on the closet plane
  if (glint) glint.children.forEach((m) => m.lookAt(camera.position));
  report(params, camera, W, H, { brodyHead: br.head.getWorldPosition(new THREE.Vector3()), brodyFeet: brody.position.clone(), knob: kp, brodyHand: handPos(br.armR), miloHead: mr.head.getWorldPosition(new THREE.Vector3()), miloHand: handPos(reachArm), miloBase: milo.position.clone().setY(0), closetTop: new THREE.Vector3(CL.x, CL.h, CL.z), glint: new THREE.Vector3(CL.x, slatGapY(26), CL.z + 0.15) });
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(1, 2, -7), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  const focus = camera.position.distanceTo(new THREE.Vector3(brody.position.x, 3.5, brody.position.z));
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0005, maxblur: 0.004 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.6 }, exposure: params.ex ?? 1.28 };
}
