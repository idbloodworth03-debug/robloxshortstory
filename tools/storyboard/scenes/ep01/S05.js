// S05 (0:09.8-0:12.5, 81 frames, 2.7 s): medium-wide, static, the living-room couch at night; the entry hallway is
// out of frame. The approved frame (S05.png) is the sheet's own FALLBACK START FRAME: Brody sits upright on the worn
// beige couch holding his glowing phone in both hands, legs straight out over the seat edge Roblox-style, both
// sandals showing (blue on his right foot, green on his left), orange beanie, orange wristband on his RIGHT wrist.
// A high front three-quarter with the coffee table (mug, snack box) on the round rug in the foreground, the framed
// picture, Brody's bedroom door at left and the switched-off ceiling light at the top. Key: the cold blue phone
// glow on his grin; faint moonlight slats through the blinds.
//
// ANIMATION PLAN (local time; frame = t * 30)
//   f0-f63       grinning at his phone, he ROCKS happily side to side about his hips (period ~0.95 s, leaning
//                more to screen left so his head never enters the name-tag area x 728-1060 y 330-470), head
//                bobbing a beat behind the torso, the sandals wiggling (feet kick up alternately), the phone riding
//                in both hands; phone glow breathing; one blink at f36-f38.
//   f64 (2.150)  SLIDE-WHISTLE: he SLUMPS lower into the couch through the whistle (~0.55 s to the last frame):
//                hips slide forward, he sinks into the cushion, the torso reclines, legs lift a touch, the head
//                tips forward so he keeps grinning at the phone, which follows his face down. Slight settle bounce.
//                The sandals swing into the moonlight that lights the coffee-table mug: their shadow fades in
//                over the mug across ~14 frames (a twin moon light, crossfaded) instead of snapping across it.
//   camera       static (as SHOTS.md).
import * as THREE from 'three';
import { makeBrody, setFace, FACE_VARIANTS as FV } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, aimLimb, handPos, blankPhone, phoneGlow, blindsTexture } from '../../lib/helpers-g1.js';
import { liveBake, drift, remap, smooth, inOut, clamp01, lerp, blinking } from '../../lib/anim-g1.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: params.hemi ?? 0.55, sky: 0x223864, ground: 0x0c0806, fog: 0.01, fogColor: 0x050912 });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: 0.2, cold: 1.0, coldDir: [-1, 0.5, 0.4] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const cx = LAYOUT.couch.x, cz = LAYOUT.couch.z;

  const brody = makeBrody({ sandals: true });
  const rig = brody.userData.rig;
  const S = 1.08;
  // fallback: sits upright on the couch, facing the door (-z), phone in both hands at chest height
  const ROOT = new THREE.Vector3(cx - 0.2, 0.75, cz - 0.15);
  brody.position.copy(ROOT);
  brody.rotation.y = Math.PI;
  const SIT = params.sitLeg ?? -1.38;
  scene.add(brody);
  rig.legR.rotation.x = SIT; rig.legL.rotation.x = SIT + 0.06;
  rig.head.rotation.x = 0.3;
  scene.updateMatrixWorld(true);
  const face = new THREE.Vector3(); rig.head.getWorldPosition(face);
  const PHONE_OFF = new THREE.Vector3(0, -1.8, -1.6); // phone hold point relative to the face (approved)
  const phone = blankPhone({ scale: 1.3, intensity: params.si ?? 1.8 });
  scene.add(phone);
  const SCREEN_I = params.si ?? 1.8;
  const glow = await phoneGlow(scene, phone, { color: 0xa8c4ff, rect: params.rect ?? 2, point: 1.0, dist: 4, offset: 0.35, scale: 1.3 });
  const RECT_I = glow.rect.intensity, PT_I = glow.point.intensity;
  const faceKey = new THREE.SpotLight(0xb4ccff, params.key ?? 6.5, 7, 0.4, 0.85, 1.7);
  scene.add(faceKey, faceKey.target);
  const KEY_I = faceKey.intensity;

  const moon = new THREE.SpotLight(0xa9c6ff, params.moon ?? 260, 40, 0.24, 0.35, 1.0);
  moon.position.set(LAYOUT.room.x0 + 0.3, 6.6, 6.4);
  moon.target.position.set(cx + 0.5, 2.8, cz - 0.6);
  moon.map = blindsTexture({ slats: 8, duty: 0.45 });
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);
  // a twin of the moon whose shadow map sees Brody's legs frozen in their pose at the slump's start (see pose()):
  // the slump swings his sandals into the moonlight that falls on the coffee-table mug, and that hard shadow edge
  // crossed the bright mug in 2 frames; crossfading moon -> twin -> moon spreads it over ~14 frames
  const MOON_I = moon.intensity;
  const moonB = new THREE.SpotLight(0xa9c6ff, 0, 40, 0.24, 0.35, 1.0);
  moonB.position.copy(moon.position); moonB.target.position.copy(moon.target.position);
  moonB.map = moon.map; moonB.castShadow = true; moonB.shadow.mapSize.set(1024, 1024); moonB.shadow.bias = -0.001;
  moonB.visible = false;
  scene.add(moonB, moonB.target);
  const fill = new THREE.PointLight(0x4664a8, params.fill ?? 38, 22, 1.3); fill.position.set(cx + 2, 8.6, cz - 3); scene.add(fill);
  const back = new THREE.PointLight(0x3a5490, params.backf ?? 24, 16, 1.3); back.position.set(4.5, 7.5, 7.5); scene.add(back);
  metalEnv(scene, env, 2.0);

  const camera = new THREE.PerspectiveCamera(params.fov || 56, W / H, 0.1, 100);
  const look = new THREE.Vector3(...(params.look || [cx + 0.1, 2.9, cz - 0.6]));
  camera.position.set(...(params.cam || [cx - 3.5, 7.0, cz - 10.6]));
  camera.lookAt(look);
  const live = liveBake(renderer, scene, camera, W, H, { scale: params.scale ?? 0.75, bokeh: { focus: camera.position.distanceTo(face), aperture: 0.0007, maxblur: 0.006 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.95 } });

  // rig constants: rock/recline about the hips (body-local y = 2, the leg pivots)
  const HIP = new THREE.Vector3(0, 2, 0);
  const BODY0 = rig.body.position.clone();
  const SLUMP = 2.15 - 0.0125;
  const q = new THREE.Quaternion(), e = new THREE.Euler(), tmp = new THREE.Vector3();
  const phonePos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function pose(t) {
    // the slump: 0 -> 1 from the whistle to the last frame, with a small settle bounce
    const sk = remap(t, SLUMP, SLUMP + 0.5);
    const sl = t < SLUMP ? 0 : 1 - Math.pow(1 - sk, 2.4) + 0.05 * Math.sin(sk * Math.PI) * (1 - sk);
    // rocking side to side about the hips, leaning more to screen left (his right, -x local... facing -z: his
    // right is world +x = screen left); it calms as he slumps
    const ph = t * 2 * Math.PI / 0.95;
    const rock = (0.045 * Math.sin(ph) + 0.04) * (1 - 0.7 * sl); // never right of the approved pose
    const bob = Math.abs(Math.sin(ph)) * (1 - sl);
    const lean = -0.3 * sl + 0.02 * Math.sin(ph * 2) * (1 - sl);             // recline (negative = back)
    e.set(lean, 0.03 * Math.sin(ph * 0.5) * (1 - sl), rock); q.setFromEuler(e);
    rig.body.quaternion.copy(q);
    // pivot about the hips: body.position = BODY0 + HIP - R * HIP
    tmp.copy(HIP).applyQuaternion(q);
    rig.body.position.copy(BODY0).add(HIP).sub(tmp).add(new THREE.Vector3(0, 0.03 * bob, 0));
    // the whole figure: hips slide forward (his +z = world -z) and sink into the cushion on the slump
    brody.position.copy(ROOT).add(new THREE.Vector3(0, -0.32 * sl, -0.5 * sl));
    // moonlight: the slump's leg shadow fades in over the mug instead of snapping across it
    const mw = t < SLUMP ? 1 : smooth(remap(t, SLUMP, SLUMP + 0.45));
    moon.intensity = MOON_I * mw; moonB.intensity = MOON_I * (1 - mw); moonB.visible = mw < 1;
    // legs: straight out, feet kicking up alternately (only upward, so the calves never dig into the cushion);
    // they lift a touch as he slides down
    const kick = (p) => 0.5 + 0.5 * Math.sin(p);
    rig.legR.rotation.set(SIT - 0.11 * kick(ph * 2) * (1 - 0.6 * sl) - 0.18 * sl, 0, -0.03 * Math.sin(ph * 2));
    rig.legL.rotation.set(SIT + 0.06 - 0.11 * kick(ph * 2 + Math.PI) * (1 - 0.6 * sl) - 0.18 * sl, 0, 0.03 * Math.sin(ph * 2 + Math.PI));
    // legs are children of the body: counter the body's recline/rock so the legs stay on the seat line
    rig.legR.rotation.x -= lean; rig.legL.rotation.x -= lean;
    rig.legR.rotation.z -= rock; rig.legL.rotation.z -= rock;
    // head: looks down at the phone, bobs a beat behind the rock, tips forward on the slump to keep looking at it
    rig.head.rotation.set(0.3 + 0.04 * Math.sin(ph * 2 - 0.8) * (1 - sl) + 0.28 * sl, 0.05 * Math.sin(ph - 0.9) * (1 - sl), -0.6 * rock + 0.02 * drift(t, 3));
    brody.updateMatrixWorld(true);
    rig.head.getWorldPosition(face);
    // phone: in both hands in front of his face, riding the rock; follows the face down on the slump
    phonePos.copy(face).add(PHONE_OFF).add(new THREE.Vector3(0, 0.55 * sl, 0.35 * sl - 0.05 * Math.sin(ph))).add(new THREE.Vector3(0.18 * (rock - 0.04) / 0.045, 0.03 * bob, 0));
    aimLimb(rig.armR, phonePos.clone().add(new THREE.Vector3(0.48, -0.2, 0)));
    aimLimb(rig.armL, phonePos.clone().add(new THREE.Vector3(-0.48, -0.2, 0)));
    const hp = handPos(rig.armR).add(handPos(rig.armL)).multiplyScalar(0.5);
    phone.position.copy(hp).add(new THREE.Vector3(0, 0.3, 0));
    phone.up.copy(up); phone.lookAt(face);
    // glow breathing + the face key following the phone
    const gb = 1 + 0.04 * Math.sin(t * 2 * Math.PI / 1.7) + 0.02 * drift(t, 9, 2);
    phone.userData.screen.material.emissiveIntensity = SCREEN_I * gb; glow.rect.intensity = RECT_I * gb; glow.point.intensity = PT_I * gb;
    faceKey.intensity = KEY_I * gb; faceKey.position.copy(phone.position); faceKey.target.position.copy(face);
    setFace(brody, FV.brody);  // the script: Brody's printed face never changes (no blink)
    live.bokehPass.uniforms.focus.value = camera.position.distanceTo(face);
  }
  // the twin moon's shadow casters: the leg meshes as they are at the slump's start (pose is pure, so pose it there,
  // keep their world matrices, and let update() reset everything)
  pose(SLUMP); brody.updateMatrixWorld(true);
  const SH_B = moonB.shadow.camera;
  for (const leg of [rig.legR, rig.legL]) leg.traverse((o) => {
    if (!o.isMesh || !o.castShadow) return;
    const frozen = o.matrixWorld.clone();
    o.onBeforeShadow = (r, obj, cam, shadowCam) => { if (shadowCam === SH_B) obj.modelViewMatrix.multiplyMatrices(shadowCam.matrixWorldInverse, frozen); };
  });
  // sub-frames: 1 while rocking, 2 through the slump
  const subs = (t) => params.mb ?? (t > 2.1 ? 2 : 1);
  const update = (t) => live.frame(t, pose, subs(t));
  update(0);
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp || 1.2 };
}
