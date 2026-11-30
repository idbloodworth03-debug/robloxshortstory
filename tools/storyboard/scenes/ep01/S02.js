// S02 (0:01.45-0:03.2, 52 frames, 1.733 s): close-up of Milo frozen in the dark apartment, slow push-in. He stands a
// few steps from the kitchen (his S03 mark), holding his phone low at chest height with both hands, its blank screen
// glowing cold blue up into his face. Behind him, soft and out of focus but clearly a home: the trimmed opening into
// the entry hallway, the hallway walls and coats, and at its far end the front door with the warm orange strip under
// it (strip ON); Milo's bedroom door and a framed picture on the front wall. Key: the cold phone glow from below.
//
// ANIMATION PLAN (local time; frame = t * 30)
//   f0  (0.000)  KNOCK-3 lands on the cut: the front-door leaf jolts inward in its frame (full displacement ON f0,
//                damped rattle to ~f8), the warm strip under it flares x2.4 and decays (~0.2 s).
//   f1-f3        Milo FLINCHES (startle, no anticipation possible): face -> miloScared on f1, shoulders snap up,
//                torso jerks back, chin lifts, both hands (and the phone) jump toward his chest; peak f3.
//   f3-f18       releases to a tense hold (35 % of the flinch kept: shoulders still raised), small overshoot.
//   f14-f28      head turns a few degrees toward the door behind his left shoulder (listening), eases in/out.
//   f28-f51      frozen: fast shallow breathing, tiny weight drift, phone glow breathing; one blink f38-f40 (a
//                closed-eye version of the scared face: same 'o' mouth, nothing else changes).
//   face print   lower gloss than the default decal, so the phone key cannot white out an eye on the chin-up.
//   camera       slow continuous push-in (12 % of the way to his face) + very subtle handheld drift (tense shot).
//                No camera shake on the knock (the edit shakes the whole frame at 1.45 s).
import * as THREE from 'three';
import { makeMilo, setFace, FACE_VARIANTS as FV } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, aimLimb, handPos, blankPhone, phoneGlow, blindsTexture } from '../../lib/helpers-g1.js';
import { liveBake, impact, flare, drift, settle, remap, smooth, inOut, blinking, doorLeaf, miloScaredBlink } from '../../lib/anim-g1.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: params.hemi ?? 0.3, sky: 0x223864, ground: 0x0c0806, fog: 0.012, fogColor: 0x050912 });
  const env = nightEnv(renderer, scene, { intensity: 0.22, warm: 0.6, cold: 1.0, warmDir: [0.4, -0.1, -1], coldDir: [-1, 0.5, 0.6] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const STRIP_I = 9;
  apt.userData.strip.material.emissiveIntensity = STRIP_I; // a hot warm line that survives the blur
  const stripLight = apt.userData.stripLight, STRIP_L = stripLight.intensity;
  const leaf = doorLeaf(apt.userData.door);

  // Milo on his S03 mark, turned toward the kitchen/camera, frozen
  const milo = makeMilo();
  const P = params.pos || [-5.4, -1.8];
  milo.position.set(P[0], 0, P[1]);
  const CAM = new THREE.Vector3(...(params.cam || [-7.0, 5.3, 9.0]));
  milo.rotation.y = Math.atan2(CAM.x - P[0], CAM.z - P[1]) + (params.ry ?? 0.12);
  scene.add(milo);
  const rig = milo.userData.rig;
  const BODY_Y = rig.body.position.y;
  rig.head.rotation.set(0.08, 0, 0);
  // the printed face: a softer, lower-gloss print, so the phone key's highlight cannot white out an eye when the
  // flinch lifts his chin into it (the head's own glossy plastic is untouched)
  { const fm = rig.head.getObjectByName('FACE').material;
    fm.clearcoat = params.faceCC ?? 0; fm.roughness = params.faceR ?? 0.85; fm.specularIntensity = params.faceS ?? 0.3; fm.needsUpdate = true; }
  milo.updateMatrixWorld(true);
  const chest0 = new THREE.Vector3(); rig.torso.getWorldPosition(chest0);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(milo.quaternion);
  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(milo.quaternion); // his left
  const head0 = new THREE.Vector3(); rig.head.getWorldPosition(head0);

  const phone = blankPhone({ scale: 1.15, glow: params.glow ?? 0x5a8cff, intensity: params.si ?? 0.6 });
  scene.add(phone);
  const SCREEN_I = params.si ?? 0.6;
  const glow = await phoneGlow(scene, phone, { color: 0xa8c4ff, rect: params.rect ?? 3, point: 0.6, dist: 2.5, offset: 0.3, scale: 1.15 });
  const RECT_I = glow.rect.intensity;
  const faceKey = new THREE.SpotLight(0xbcd0ff, params.key ?? 16, 6, 0.42, 0.9, 1.8);
  scene.add(faceKey, faceKey.target);
  const KEY_I = faceKey.intensity;

  // cold rim from behind-above, moonlight slats, hallway night fill, camera-side whisper (as in the approved frame)
  const back = fwd.clone().negate();
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 14, 14, 0.35, 1, 1.4);
  rim.position.copy(head0).addScaledVector(back, 4.5).addScaledVector(side, -1.5).add(new THREE.Vector3(0, 3.5, 0));
  rim.target.position.copy(head0).add(new THREE.Vector3(0, -0.6, 0)); scene.add(rim, rim.target);
  const moon = new THREE.SpotLight(0xa9c6ff, params.moon ?? 220, 40, 0.2, 0.4, 1.0);
  moon.position.set(LAYOUT.room.x0 + 0.4, 6.4, 6.4);
  moon.target.position.set(-1.0, 4.6, LAYOUT.room.z0);
  moon.map = blindsTexture({ slats: 8, duty: 0.45 });
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);
  const hall = new THREE.PointLight(0x3c5ca0, params.hall ?? 26, 18, 1.3); hall.position.set(0, 7.8, -9.5); scene.add(hall);
  const front = new THREE.SpotLight(0x8aa6e0, params.front ?? 5, 20, 0.3, 1, 1.2);
  front.position.copy(CAM).add(new THREE.Vector3(0, 1.0, 0)); front.target.position.copy(chest0); scene.add(front, front.target);
  metalEnv(scene, env, 2.5);

  const camera = new THREE.PerspectiveCamera(params.fov || 34, W / H, 0.1, 100);
  const look0 = head0.clone().add(new THREE.Vector3(...(params.look || [0.68, -0.56, 0.14])));
  const live = liveBake(renderer, scene, camera, W, H, { scale: params.scale ?? 0.75, bokeh: { focus: CAM.distanceTo(head0), aperture: params.ap ?? 0.0007, maxblur: 0.008 }, bloom: { strength: 0.35, radius: 0.45, threshold: 0.95 } });

  const KNOCK = [0];
  const head = new THREE.Vector3(), chest = new THREE.Vector3();
  const tilt = params.tilt ?? 0.35;
  const dur = params.dur ?? 1.733;
  function pose(t) {
    // ---- the flinch: snaps up in 0.1 s, releases to a tense 35 % hold with a small overshoot
    const a = t < 0 ? 0 : t < 0.1 ? 1 - Math.pow(1 - t / 0.1, 3) : 0.35 + 0.65 * Math.exp(-(t - 0.1) / 0.16) * Math.cos((t - 0.1) * 5.5);
    const f = Math.max(0, a);
    const breath = Math.sin(t * 2 * Math.PI / 1.15 + 0.4); // shallow, fast: scared
    // body: up + back, a touch of lean back; tiny weight drift
    rig.body.position.set(0.012 * drift(t, 2), BODY_Y + 0.07 * f + 0.012 * breath, -0.09 * f);
    rig.body.rotation.set(-0.05 * f + 0.008 * breath, 0.015 * drift(t, 4), 0.012 * drift(t, 6));
    // head: chin up on the flinch, then a small listening turn toward the door behind his left shoulder
    const turn = 0.11 * inOut(remap(t, 0.45, 0.95));
    rig.head.rotation.set(0.08 - 0.13 * f + 0.012 * breath, turn + 0.01 * drift(t, 8, 1.3), -0.03 * f + 0.008 * drift(t, 9));
    milo.updateMatrixWorld(true);
    rig.torso.getWorldPosition(chest);
    // hands: hold the phone low at chest height; they jump up and in toward the chest with the flinch
    const holdAt = chest.clone().addScaledVector(fwd, 1.5 - 0.22 * f).add(new THREE.Vector3(0, -0.45 + 0.22 * f + 0.01 * breath, 0));
    aimLimb(rig.armR, holdAt.clone().addScaledVector(side, -0.42 + 0.04 * f));
    aimLimb(rig.armL, holdAt.clone().addScaledVector(side, 0.42 - 0.04 * f));
    const hp = handPos(rig.armR).add(handPos(rig.armL)).multiplyScalar(0.5);
    rig.head.getWorldPosition(head);
    phone.position.copy(hp).add(new THREE.Vector3(0, 0.26, 0)).addScaledVector(fwd, 0.04);
    { const z = new THREE.Vector3(0, 1, 0).addScaledVector(fwd, tilt - 0.25 * f).normalize();
      const y = fwd.clone().addScaledVector(z, -fwd.dot(z)).normalize();
      phone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); }
    // phone glow breathes a little (screen auto-brightness), the face key follows the phone
    const gb = 1 + 0.035 * Math.sin(t * 2 * Math.PI / 1.6) + 0.02 * drift(t, 12, 2);
    phone.userData.screen.material.emissiveIntensity = SCREEN_I * gb; glow.rect.intensity = RECT_I * gb; faceKey.intensity = KEY_I * gb;
    faceKey.position.copy(phone.position).add(new THREE.Vector3(0, 0.1, 0)).addScaledVector(fwd, 0.1);
    faceKey.target.position.copy(head).add(new THREE.Vector3(0, 0.2, 0));
    // face: default on the knock frame, scared from the flinch on; one blink (eyes only: the scared 'o' mouth stays)
    setFace(milo, t < 0.025 ? FV.milo : blinking(t, [1.25], 0.1) ? miloScaredBlink : FV.miloScared);
    // ---- the front door behind him: jolts inward in its frame on the knock, strip flares
    const j = impact(t, KNOCK, { amp: 0.07, freq: 9, decay: 0.06 });
    // the lens looks down the hallway almost along the door normal, so the jolt must read sideways: the leaf
    // rattles across its frame (~10 px at 1080) and rocks a hair, on top of the push inward
    const jx = impact(t, KNOCK, { amp: 0.1, freq: 11, decay: 0.055 });
    leaf.position.set(jx, 0.3 * Math.abs(jx), j);
    leaf.rotation.set(0.006 * j / 0.07, 0, 0.008 * jx / 0.1);
    const fl = flare(t, KNOCK, { decay: 0.14 });
    apt.userData.strip.material.emissiveIntensity = STRIP_I * (1 + 1.4 * fl);
    stripLight.intensity = STRIP_L * (1 + 1.4 * fl);
    // ---- camera: slow push-in + subtle handheld drift
    const k = 0.12 * smooth(remap(t, -0.6, dur + 0.6));
    camera.position.copy(CAM).lerp(look0, k).add(new THREE.Vector3(0.012 * drift(t, 21, 0.7), 0.01 * drift(t, 22, 0.6), 0));
    const look = look0.clone().add(new THREE.Vector3(0.008 * drift(t, 23, 0.5), 0.006 * drift(t, 24, 0.5), 0));
    camera.lookAt(look);
    live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  // motion-blur sub-frames: 3 through the flinch, 2 while it releases, 1 on the frozen hold
  const subs = (t) => params.mb ?? (t < 0.2 ? 3 : t < 0.5 ? 2 : 1);
  const update = (t) => live.frame(t, pose, subs(t));
  update(0);
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp || 1.2 };
}
