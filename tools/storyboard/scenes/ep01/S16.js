// S16 (0:40.1-0:41.9, 1.8 s = 54 frames): medium close-up at floor level, static.
// Approved storyboard frame: Brody (barefoot from S09 on) sits slumped on the dark wooden floor of the entry hallway,
// hugging his glowing phone to his chest with both arms, head drooping, shoulders slumped (the printed grin never
// changes: the sadness is all body language). Behind him, slightly out of focus, the white slatted closet door is now
// FULLY SHUT. LIGHT: cold blue phone glow under his chin is the only key, faintly catching the closet slats behind
// him; the light under the front door is OFF (it died at 0:39.53).
// Screen direction: as from the couch side, low at the hallway mouth looking down the hall's right side: the closet
// wall is behind Brody on screen right, the front door further down the hall off-frame left.
//
// MOTION PLAN (local time / frame; voice B22 "Bro. It left with my nuggets." whispered: Bro. 0.06-0.23,
// It 0.23, left 0.39, with 0.59, my 0.77, nuggets. 0.87-1.41):
//   0.00       the storyboard pose (lean -0.36, head drooped 0.5).
//   0.00-0.30  "Bro.": a small inhale, he sits up a touch and lifts his chin toward Milo (off-camera, lens side).
//   0.30-0.92  "It left with my...": the whole figure deflates: the torso sinks forward, shoulders drop, the head
//              droops lower; the droop lands on f27-28 (the edit's womp at 0.90).
//   0.87-1.55  "nuggets.": he hugs the phone tighter to his chest and rocks it side to side twice, like a baby,
//              with a slow disbelieving head shake.
//   1.55-1.80  settles into the deepest slump with a little shuddery sigh; breathing to the end.
//   idle: breathing throughout, one blink at 1.20-1.30 (f36-38; not on a sync frame), the phone glow breathes
//         (+-5%), a few dust motes drift through the cold glow.
//   0.50 f15 - f24  GLINT-1: one tiny brass glint (6-10 px) between two slats of the shut closet, high up behind him,
//              on for exactly 10 frames (f15-f24), gone from f25 (40.93 s). Nothing else marks it.
//   camera: static (no drift: the last laugh before the drop). Focus follows his head.
import * as THREE from 'three';
import { makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { report, glowSprite, nightBase, nightEnv, metalEnv, closetVoid, slatGapY, darkenCeiling, floors, sitOnFloor, aimLimb, blankPhone, phoneGlow, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake, track, breath, glint, frameOf, motes, wobble, remap, EASE, clamp01 } from '../../lib/anim-g4.js';

const F_GLINT0 = 15, F_GLINT1 = 24;

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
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
  const bp = [2.0, -8.0];
  scene.add(brody);
  const r = brody.userData.rig;
  const phone = blankPhone({ glow: 0xa9c8ff, intensity: 1.4, scale: 1.25 });
  scene.add(phone);
  const screenMat = phone.userData.screen.material;
  phoneGlow(phone, { color: 0x8fb6ff, rect: 3, point: 0, dist: 4, scale: 1.25 });
  // the dominant key under his chin, a faint cold spill that reaches the slats, the glow escaping between his arms
  const chin = new THREE.PointLight(0x9dbbff, 5, 3.2, 2); scene.add(chin);
  const spill = new THREE.PointLight(0x6f94e0, 3, 5, 1.6); scene.add(spill);
  const bloomCard = glowSprite(scene, new THREE.Vector3(), { size: 1.3, color: 0x8fb6ff, strength: 0.4, depthTest: false });
  const bloomBase = bloomCard.material.color.clone();
  // a very low neutral fill from the living room so his skin, tee and shorts keep their colour
  const fill = new THREE.PointLight(0xffe2cf, 1.5, 9, 1.6); fill.position.set(-1.6, 3.4, -3.2); scene.add(fill);
  // ---- night fill so the hall reads as blue-black shapes, never a void
  const cold = new THREE.RectAreaLight(0x4f6296, 1.2, 6, 5);
  cold.position.set(-3.0, 7.5, -4.5); cold.lookAt(3.6, 2.5, -9.0); scene.add(cold);

  // the tiny brass glint between two slats, high up (10 frames only)
  // core 0.018 / strength 4: a ~8 px core and a soft bloom under ~20 px at 1080 wide (SHOTS.md: a 6-10 px glint)
  const gl = glint(scene, new THREE.Vector3(CL.x - 0.012, slatGapY(params.gi ?? 23) + 0.02, CL.z - 0.45), { core: params.gc ?? 0.018, halo: 0, strength: params.gs ?? 4 });

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.35; f.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(43, W / H, 0.05, 200);
  camera.position.set(-3.0, 2.0, 0.6);
  camera.lookAt(2.0, 2.85, -8.4);
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(1, 2, -8), camera);

  // ---- the pose for time t (pure: every value is set from scratch)
  const pp = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), hR = new THREE.Vector3(), hL = new THREE.Vector3();
  function poseBrody(t) {
    // torso lean (negative = slumped forward): a touch up on "Bro.", the deflate landing on the womp, the deep slump
    const lean = track([[0, -0.36], [0.28, -0.315, 'out'], [0.92, -0.40, 'inOut'], [1.5, -0.405, 'inOut'], [1.66, -0.418, 'inOut'], [1.8, -0.413, 'inOut']], t);
    sitOnFloor(brody, { lean, legSpread: 0.5 });
    brody.position.x = bp[0]; brody.position.z = bp[1];
    brody.rotation.y = -0.9;
    // cradling rock while he hugs the phone ("nuggets."), fading in and out
    const rockW = clamp01(remap(t, 0.85, 1.0)) * (1 - remap(t, 1.45, 1.7));
    r.body.rotation.z = 0.04 * rockW * Math.sin(2 * Math.PI * 1.55 * (t - 0.85));
    // a little shuddery sigh in the settle
    r.body.position.y += 0.012 * Math.sin(2 * Math.PI * 7 * (t - 1.55)) * (t > 1.55 && t < 1.8 ? Math.exp(-(t - 1.55) / 0.09) : 0);
    // head: chin up a little on "Bro.", the droop on the womp, a slow disbelieving shake on "nuggets."
    const hx = track([[0, 0.5], [0.24, 0.38, 'out'], [0.36, 0.39], [0.93, 0.575, 'inOut'], [1.8, 0.555, 'inOut']], t);
    const shakeW = clamp01(remap(t, 0.95, 1.1)) * (1 - remap(t, 1.5, 1.75));
    const hy = 0.05 + 0.075 * shakeW * Math.sin(2 * Math.PI * 1.25 * (t - 0.95));
    const hz = track([[0, -0.08], [0.25, -0.03, 'out'], [0.92, -0.11], [1.8, -0.1]], t);
    r.head.rotation.set(hx, hy, hz);
    breath(brody, t, { amt: 1.1, rate: 2.9, seed: 0.5 });
    scene.updateMatrixWorld(true);
    // both arms wrapped around the phone; on "nuggets." the hug tightens (hands drawn in toward the chest)
    const hug = EASE.inOut(remap(t, 0.85, 1.2)) * (1 - 0.35 * EASE.inOut(remap(t, 1.5, 1.8)));
    const shoulderDrop = track([[0, 0], [0.28, -0.04, 'out'], [0.92, 0.055], [1.8, 0.06]], t); // hands sink as he deflates
    hR.set(-0.42 + 0.03 * hug, 2.85 - shoulderDrop + 0.05 * hug, 1.22 - 0.06 * hug); r.body.localToWorld(hR);
    hL.set(0.42 - 0.03 * hug, 3.05 - shoulderDrop + 0.05 * hug, 1.18 - 0.06 * hug); r.body.localToWorld(hL);
    aimLimb(r.armR, hR, 0.25);
    aimLimb(r.armL, hL, -0.25);
    // the phone clutched flat against his chest between the hands, screen tilted up toward his chin
    pp.set(0, 3.25 - shoulderDrop * 0.8 + 0.04 * hug, 0.72 - 0.04 * hug); r.body.localToWorld(pp);
    phone.position.copy(pp);
    up.set(0, 5.0, 1.65); r.body.localToWorld(up);
    phone.lookAt(up);
    // the lights ride with the phone; the glow breathes a little
    const glow = 1 + 0.05 * Math.sin(2 * Math.PI * t / 1.15 + 0.4) + 0.02 * wobble(t, 4, 3);
    screenMat.emissiveIntensity = 1.4 * glow;
    fwd.set(0, 0, 1).applyQuaternion(brody.quaternion);
    chin.position.copy(pp).addScaledVector(fwd, 0.75).add(new THREE.Vector3(0, 0.3, 0)); chin.intensity = (params.chin ?? 5) * glow;
    spill.position.copy(pp).add(new THREE.Vector3(...(params.spos || [1.6, 1.0, -0.6]))); spill.intensity = (params.spill ?? 3) * glow;
    bloomCard.position.copy(pp).addScaledVector(fwd, 0.25).add(new THREE.Vector3(0, 0.25, 0));
    bloomCard.material.color.copy(bloomBase).multiplyScalar(glow);
    // one blink (the printed grin stays)
    setFace(brody, FACE_VARIANTS.brody);  // the script: Brody's printed face never changes (no blink)
  }
  poseBrody(0);
  report(params, camera, W, H, { phone: pp.clone(), head: r.head.getWorldPosition(new THREE.Vector3()), glint: gl.group.position.clone() });
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };

  // a few dust motes drifting through the cold glow in front of his chest
  const glowAt = (x, y, z) => { const d = Math.hypot(x - pp.x, y - pp.y, z - pp.z); return Math.max(0, 1 - d / 2.2) ** 2; };
  const dust = motes(scene, 34, { box: [[0.0, 1.6], [2.2, 4.8], [-8.4, -6.4]], size: [0.007, 0.016], opacity: 0.7, drift: 0.07, speed: 0.35, rise: 0.02, camera, H, seed: 9, light: glowAt, color: 0xc9dcff });

  const head = new THREE.Vector3();
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(r.head.getWorldPosition(head)), aperture: 0.0012, maxblur: 0.008 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 }, fps });

  function setState(t) {
    poseBrody(t);
    if (live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(r.head.getWorldPosition(head));
    // the glint: exactly frames 15-24 (a hair softer on its first and last frame)
    const f = frameOf(t, fps);
    gl.set(f < F_GLINT0 || f > F_GLINT1 ? 0 : f === F_GLINT0 ? 0.75 : f === F_GLINT1 ? 0.6 : 1 + 0.08 * Math.sin(f * 2.3), camera);
    dust(t);
  }

  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.25,
    update(t) { live.frame(t, setState, params.mb ?? (t > 0.3 && t < 1.0 ? 2 : 1)); },
  };
}
