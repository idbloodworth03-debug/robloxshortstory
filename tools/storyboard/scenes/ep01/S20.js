// S20 (0:51.9-0:54.0, 2.1 s = 63 frames; its LAST frame is frozen by the edit for 0:54.0-0:58.5 and is the cover):
// medium-wide static shot down the dark entry hallway.
// Approved storyboard frames: START: Brody stands at the SHUT white slatted closet door, seen from behind at a
// three-quarter angle, barefoot, his right hand with the bright orange wristband on the small round brass knob (not yet
// turned). A few steps behind him Milo kneels on the floor, frozen mid-reach, one arm stretched toward Brody, an arm's
// length of empty air between them (no contact). END: the knob half-turned (Brody's wrist twisted) = the freeze-frame
// and cover image, the brass glint between the slats high up (same size as S19). LIGHT: the cold white beam of the
// phone in Milo's other hand is the key, throwing long shadows across the closet slats; faint cold night fill; the
// light under the front door is OFF. Closet: SHUT (it never opens: only the latch gives a hair).
// Screen direction as from the couch: the hallway runs away from camera toward the front door; the closet is on the
// hallway's RIGHT wall; the knob is on the closet's right edge (the living-room side).
//
// MOTION PLAN (local time / frame; B28 "Of course, Brody's already turning the knob." fast and exasperated; event
// knob-creak-2 at 1.31 s = f39):
//   0.00-2.10  the glint stays on between the slats high up (it never left after S19), a faint shimmer, slowly
//              swelling a touch toward the end. Camera static (the freeze needs a clean frame).
//   Brody (seen from behind):
//   0.00-0.20  his hand on the knob, still; slow breathing, his head tilted toward the slats (listening).
//   0.20-1.00  the wrist starts to turn the knob: the forearm, hand and wristband twist about the arm (the sleeve
//              stays), slowly, a first ~20 degrees.
//   1.00-1.28  it catches (the latch resists): the turn stalls, his shoulders tense and he leans in a hair.
//   1.31 f39   KNOB-CREAK-2: the latch gives: the turn starts again on this frame (a small kick), the leaf gives 3 mm in
//              its frame (it stays shut), then the slow turn on to "half-turned" by 2.05 (ease out).
//   Milo (kneeling a few steps behind, 3/4 to the lens):
//   0.00-0.90  frozen mid-reach, his reaching hand and the phone trembling (the beam and Brody's shadow on the slats
//              shiver with it); one blink at 0.45-0.56 (f14-16).
//   0.90-1.28  he gathers himself: a small draw-back of the arm (down and back, ~35 px) and torso (anticipation).
//   1.31 f39   he LUNGES on the creak: the torso leans sideways toward Brody (his head travels ~100 px right), the
//              reaching arm shoots UP and out toward Brody's back (~140 px on screen from the gathered pose), the face
//              stays 3/4 to the lens with the eyes wide (miloScared), peaking ~1.50 with a small overshoot; the phone
//              hand swings with him so the beam jerks.
//   1.55-2.10  he freezes mid-reach, at full stretch, an arm's length of empty air short of Brody (never touching:
//              ~55 px of dark air between his sleeve and Brody's tee/shorts on screen).
//   Brody's wrist turns on after the creak to ~1.25 rad (a clearly twisted forearm and wristband by the end).
//   last frame: knob half-turned, wristband turned with it, Milo at full stretch, the glint high in the slats.
// Camera: pitched ~1.7 deg below the storyboard's aim (everything ~51 px higher) so that in the edit's freeze
// punch-in (120%, bottom-anchored) the knob, Brody's hand and the glint all sit above the CTA card.
// Motion blur: 7 sub-frames on the snap of the lunge (f39-f42), 4 through the rest of it (to f50), 2 during the slow
// turn, 1 on the held end frames.
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { report, beamCone, nightBase, nightEnv, metalEnv, closetVoid, slatGapY, darkenCeiling, floors, softSpot, aimLimb, handPos, kneel, blankPhone, phoneGlow, phoneLed, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake, wobble, envelope, impact, remap, clamp01, EASE, lerp, frameOf, breath, settleTo, splitWrist, glint } from '../../lib/anim-g4.js';

const F_CREAK = 39, T_CREAK = F_CREAK / 30;

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.25, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: 0.2, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;
  scene.updateMatrixWorld(true);
  const { leaf, knob } = apt.userData.closet.userData;
  const leafBase = leaf.position.clone();
  knob.material = new THREE.MeshPhysicalMaterial({ color: 0xc29a45, metalness: 0.55, roughness: 0.38, clearcoat: 0.4 }); // reads brass under direct light
  knob.scale.setScalar(1.8); // storyboard cheat: a slightly bigger knob so the brass reads around the hand
  const kp = new THREE.Vector3(); knob.getWorldPosition(kp);

  // ---- Brody at the closet, angled 25 deg toward the front door, barefoot; his RIGHT arm (rig.armR) on the knob.
  const yaw = 0.44;
  const f = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), rgt = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const brody = makeBrody({ sandals: false });
  scene.add(brody);
  const br = brody.userData.rig;
  const wrist = splitWrist(br.armR, -0.6); // forearm + hand + wristband twist about the arm; the tee sleeve stays
  brody.rotation.y = Math.PI / 2 + yaw;
  const grip = kp.clone().add(new THREE.Vector3(-0.22, 0.05, -0.85)); // the brass peeks out on the camera side of the hand
  const SLEEVE_TWIST = -0.35;
  function poseBrodyBase(t, k) { // k: the turn 0..1; everything but the root position
    const lean = 0.03 + 0.025 * k.tense + 0.012 * k.lean;
    pose(brody, { armL: [-0.3 + 0.025 * wobble(t, 3, 0.9), 0, -0.14 - 0.01 * k.tense], head: [0.14 + 0.03 * k.tense, -0.1 - 0.05 * k.listen, 0.05 * k.listen], body: [lean, 0, 0], legR: [-0.06, 0, 0], legL: [0.08, 0, 0] });
    br.body.position.set(0, 0, 0);
    breath(brody, t, { amt: 0.5 * (1 - 0.6 * k.tense), rate: 3.0, seed: 2.2 });
  }
  // solve the stance once (base pose): the block hand lands on the knob
  const bc = kp.clone().addScaledVector(f, -1.72).addScaledVector(rgt, -1.62); bc.y = 0;
  brody.position.copy(bc);
  const K0 = { tense: 0, lean: 0, listen: 0 };
  poseBrodyBase(0, K0); scene.updateMatrixWorld(true);
  for (let i = 0; i < 8; i++) {
    aimLimb(br.armR, grip, SLEEVE_TWIST);
    const d = grip.clone().sub(handPos(br.armR, 0.19)); d.y = 0;
    brody.position.add(d); scene.updateMatrixWorld(true);
  }
  bc.copy(brody.position);

  // ---- Milo kneeling a few steps behind Brody, 3/4 toward the lens, frozen mid-reach (LEFT arm toward Brody's back,
  // an arm's length of empty air); the phone in his right hand, held low, its flashlight on Brody and the slats
  const milo = makeMilo();
  const mc = new THREE.Vector3(-2.8, 0, -4.8);
  scene.add(milo);
  const mr = milo.userData.rig;
  const reachArm = mr.armL, phoneArm = mr.armR;
  const reachBase = new THREE.Vector3(bc.x - 1.95, 2.6, bc.z + 0.95); // the storyboard reach (ends in clear air)
  const reachDir = new THREE.Vector3(bc.x, 2.6, bc.z).sub(reachBase).setY(0).normalize();
  const phoneBase = mc.clone().add(new THREE.Vector3(1.0, 1.7, 0.3));
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: 1.6 });
  scene.add(phone);
  phoneLed(phone);
  phoneGlow(phone, { rect: 2, point: 1.5, dist: 4 });
  const screenMat = phone.userData.screen.material;
  const ledPos = new THREE.Vector3(), ph = new THREE.Vector3(), aim = new THREE.Vector3(), tgt = new THREE.Vector3();
  function poseMilo(t) {
    // the lunge: draw back (anticipation), lunge on the creak with an overshoot, freeze at full stretch.
    // Brody is off Milo's LEFT side (Milo kneels 3/4 to the lens), so the lunge leans the torso sideways toward him
    // (roll + a little yaw) and swings the left arm forward and UP at him; the head stays toward the lens (eyes wide).
    const gather = EASE.inOut(remap(t, 0.9, 1.28)) * (1 - EASE.out(remap(t, T_CREAK - 0.3 / fps, T_CREAK + 0.1)));
    const lunge = settleTo(t, T_CREAK - 0.3 / fps, T_CREAK + 0.2, { over: 0.2, settle: 0.32, ease: EASE.out });
    const lean = -0.12 + 0.05 * gather - 0.05 * lunge;
    kneel(milo, { lean });
    milo.position.x = mc.x; milo.position.z = mc.z;
    milo.rotation.y = 0.7;
    const roll = 0.04 * gather - (params.lroll ?? 0.05) * lunge, yawB = -0.03 * gather + 0.12 * lunge;
    mr.body.rotation.set(-lean, yawB, roll);
    const trem = 0.5 + 0.5 * clamp01(lunge);
    // head: drawn back on the gather; on the lunge the chin comes up and the face turns a touch TOWARD the lens
    // (the body's yaw and roll are countered), so the scared eyes read
    mr.head.rotation.set(0.04 * gather - (params.lh ?? 0.12) * lunge, 0.25 - yawB - (params.lhy ?? 0.1) * lunge, -0.6 * roll + 0.012 * wobble(t, 4, 6) * trem);
    breath(milo, t, { amt: 1.1 * (1 - 0.7 * clamp01(lunge)), rate: 1.6, seed: 0.4 });
    milo.updateMatrixWorld(true);
    // the reaching arm: trembling, drawn back and down on the gather, shooting UP and out toward Brody's back on the
    // lunge (about 100 px up on screen from the start pose, ~140 px from the gathered one). It rises toward Brody's
    // depth rather than sideways across him, so on screen it keeps a ~55 px gap of dark air to his tee and shorts.
    aim.copy(reachBase).addScaledVector(reachDir, -0.35 * gather + (params.lr ?? -0.03) * lunge).add(new THREE.Vector3(
      0.025 * wobble(t, 1, 9) * trem, -0.3 * gather + (params.ly ?? 1.0) * lunge + 0.02 * wobble(t, 2, 10) * trem, (params.lz ?? -0.8) * lunge + 0.02 * wobble(t, 3, 8.5) * trem));
    aimLimb(reachArm, aim);
    // the phone hand: held low, trembling, swung forward by the lunge (the beam jerks with it)
    tgt.copy(phoneBase).add(new THREE.Vector3(0.012 * wobble(t, 5, 12) + 0.12 * lunge - 0.08 * gather, 0.01 * wobble(t, 6, 11) + 0.1 * lunge, 0.012 * wobble(t, 7, 10.5)));
    aimLimb(phoneArm, tgt);
    ph.copy(handPos(phoneArm, -0.2));
    phone.position.copy(ph);
    phone.lookAt(ph.clone().sub(new THREE.Vector3(CL.x - ph.x, 3.4 - ph.y, CL.z - ph.z))); // screen toward Milo, LED toward the closet
    phone.updateMatrixWorld(true);
    phone.localToWorld(ledPos.set(0.14, 0.36, -0.12));
    // face: one blink; eyes wide from the lunge on
    const fr = frameOf(t, fps);
    setFace(milo, fr >= F_CREAK ? FACE_VARIANTS.miloScared : (t >= 0.45 && t < 0.56 ? FACE_VARIANTS.miloBlink : FACE_VARIANTS.milo));
    return lunge;
  }
  poseMilo(0);
  scene.updateMatrixWorld(true);

  // ---- light: Milo's flashlight is the key, throwing Brody's long shadow across the slats
  const beamTarget = new THREE.Vector3(CL.x, 3.8, CL.z - 0.2);
  const flash = softSpot(scene, { intensity: 20, distance: 30, angle: 0.5, penumbra: 0.85, decay: 1.4, pos: ledPos.clone(), target: beamTarget.clone(), mapSize: 2048 });
  const cone = beamCone(scene, ledPos.clone(), beamTarget, { radius: 0.4, strength: 0.08, length: 1.1 });
  const spillTarget = new THREE.Vector3(CL.x, 3.6, CL.z);
  const spill = softSpot(scene, { intensity: 9, distance: 30, angle: 0.7, penumbra: 1.0, decay: 1.4, pos: ledPos.clone(), target: spillTarget.clone(), mapSize: 1024 });
  const miloHead = new THREE.Vector3();
  const screenGlow = new THREE.PointLight(0x9fc4ff, 4, 2.8, 2); scene.add(screenGlow);
  const armGlow = new THREE.PointLight(0xaec4ff, 7, 3.0, 2); scene.add(armGlow);
  const handKick = new THREE.SpotLight(0xe8eeff, 9, 7, 0.34, 1.0, 1.6);
  handKick.position.copy(kp).add(new THREE.Vector3(-1.6, 1.6, 2.2)); handKick.target.position.copy(kp); scene.add(handKick, handKick.target);
  const cold = new THREE.RectAreaLight(0x5a6c9e, 2.2, 8, 6);
  cold.position.set(-4.0, 7.0, 5.0); cold.lookAt(0.5, 2.0, -8); scene.add(cold);
  const hallKick = new THREE.PointLight(0x4a6aa8, 6, 9, 1.6); hallKick.position.set(-1.2, 7.2, -10.5); scene.add(hallKick);
  const rim = new THREE.SpotLight(0x8fa8e0, 22, 16, 0.6, 0.9, 1.5);
  rim.position.set(-0.6, 8.6, -11.5); rim.target.position.set(-0.6, 3.5, -6.8); scene.add(rim, rim.target);
  const miloRim = new THREE.SpotLight(0x8fa8e0, 10, 14, 0.35, 0.9, 1.5);
  miloRim.position.set(-2.6, 6.5, -12); miloRim.target.position.copy(mc).setY(2.5); scene.add(miloRim, miloRim.target);
  const bh = br.head.getWorldPosition(new THREE.Vector3());
  const beanieKick = new THREE.SpotLight(0xfff0e0, 25, 9, 0.12, 0.7, 1.5);
  beanieKick.position.copy(bh).add(new THREE.Vector3(-1.6, 4.5, 3.0)); beanieKick.target.position.copy(bh).add(new THREE.Vector3(0, 0.5, 0)); scene.add(beanieKick, beanieKick.target);

  // the brass glint between two slats, high up (same placement as S19), billboarded so it reads round
  const glintPos = new THREE.Vector3(CL.x - 0.012, slatGapY(26) + 0.02, CL.z + 0.15);
  const gl = glint(scene, glintPos, { core: 0.16, halo: 1.3, strength: 8, haloStrength: 0.9, billboard: true });

  metalEnv(scene, env, 2.5);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(59, W / H, 0.05, 200);
  camera.position.set(-1.8, 7.6, 7.0);
  camera.lookAt(0.3, 3.0, -7.0);
  camera.rotateX(-(params.tilt ?? 0.03)); // ~1.7 deg down: everything ~51 px higher, so in the freeze's punch-in the
  // knob, Brody's hand and the glint all clear the CTA card (its top edge is at y ~705 of the cropped frame)
  camera.updateMatrixWorld(true);
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(1, 2, -7), camera);

  // ---- the state for time t (pure)
  const d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), coneDir = new THREE.Vector3();
  function setState(t) {
    // the knob turn: a slow first twist, the stall, the give on the creak, on to half-turned
    const t1 = 0.34 * EASE.inOut(remap(t, 0.2, 1.05));
    const kick = 0.06 * EASE.out(remap(t, T_CREAK - 0.3 / fps, T_CREAK + 0.08));
    const t2 = (params.t2 ?? 0.85) * EASE.out(remap(t, T_CREAK + 0.02, 2.05));
    const turn = t1 + kick + t2; // 0..1.25 rad
    const tense = EASE.inOut(remap(t, 0.95, 1.2)) * (1 - 0.6 * EASE.inOut(remap(t, T_CREAK, T_CREAK + 0.4)));
    const k = { tense, lean: EASE.inOut(remap(t, 0.3, 2.0)), listen: EASE.inOut(remap(t, 0.0, 1.6)) };
    brody.position.copy(bc);
    poseBrodyBase(t, k);
    scene.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) { // keep the hand ON the knob while the torso breathes and leans
      aimLimb(br.armR, grip, SLEEVE_TWIST);
      d.copy(grip).sub(handPos(br.armR, 0.19)); d.y = 0;
      brody.position.add(d); brody.updateMatrixWorld(true);
    }
    aimLimb(br.armR, grip, SLEEVE_TWIST);
    wrist.rotation.set(0, -turn, 0);
    // the leaf gives a hair in its frame as the latch is worked (it stays shut)
    leaf.position.copy(leafBase);
    leaf.position.z += 0.004 * EASE.out(remap(t, T_CREAK - 0.3 / fps, T_CREAK + 0.1)) + 0.0025 * impact(t, T_CREAK, { amp: 1, freq: 14, decay: 0.05 });

    const lunge = poseMilo(t);
    scene.updateMatrixWorld(true);
    // lights that ride with Milo and his phone
    flash.position.copy(ledPos); flash.target.position.copy(beamTarget).add(new THREE.Vector3(0, 0.03 * wobble(t, 8, 7), 0.03 * wobble(t, 9, 6))); flash.target.updateMatrixWorld();
    spill.position.copy(ledPos); spill.target.updateMatrixWorld();
    cone.position.copy(ledPos);
    coneDir.copy(flash.target.position).sub(ledPos).normalize();
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), coneDir);
    const glow = 1 + 0.04 * Math.sin(2 * Math.PI * t / 1.2) + 0.015 * wobble(t, 12, 3);
    screenMat.emissiveIntensity = 1.6 * glow;
    mr.head.getWorldPosition(miloHead);
    screenGlow.position.copy(miloHead).add(new THREE.Vector3(1.0, -0.6, 0.6)); screenGlow.intensity = 4 * glow;
    armGlow.position.copy(handPos(reachArm)).add(new THREE.Vector3(-0.4, 1.1, 0.9));
    // the glint: steady, a faint shimmer, swelling a touch toward the end
    gl.set(1 + 0.05 * Math.sin(t * 9.3) * Math.sin(t * 5.1) + 0.12 * EASE.inOut(remap(t, 0.8, 2.1)), camera);
  }
  setState(params.at ?? 0);
  report(params, camera, W, H, { knob: kp, brodyHand: handPos(br.armR), miloHand: handPos(reachArm), brodyLegL: handPos(br.legL, 0.1), brodyLegR: handPos(br.legR, 0.1), brodyHip: br.legL.getWorldPosition(new THREE.Vector3()), brodyBack: new THREE.Vector3(brody.position.x, 2.6, brody.position.z), glint: glintPos, miloHead: mr.head.getWorldPosition(new THREE.Vector3()) });
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(new THREE.Vector3(bc.x, 3.5, bc.z)), aperture: 0.0005, maxblur: 0.004 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 }, fps });

  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.28,
    update(t) {
      const snap = t > T_CREAK - 0.5 / fps && t < T_CREAK + 3.5 / fps; // the first frames of the lunge move fastest
      const fast = t > T_CREAK - 2.5 / fps && t < T_CREAK + 0.38;
      const slow = t > 0.15 && t < 2.0;
      live.frame(t, setState, params.mb ?? (snap ? 7 : fast ? 4 : slow ? 2 : 1));
    },
  };
}
