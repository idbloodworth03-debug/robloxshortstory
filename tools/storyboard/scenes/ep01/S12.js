// S12 (0:27.7-0:29.5): medium close-up at floor level, static.
// START FRAME (t=0): Brody (barefoot since the tackle) is already sitting up on the dark wooden floor of the entry
// hallway, holding his glowing phone in one hand (his RIGHT hand, the orange wristband catching the screen light), his
// other arm resting at his side. Printed grin decal.
// END FRAME (last frame): he has raised his LEFT arm and points toward the front door off-camera right.
// LIGHT: cold blue glow from the phone is the key on his face; a faint warm rim from the light under the front door
// (off right) on his left side; deep blue-black night fill. Behind him: the hallway's left wall with the coat hooks and
// the two jackets, the baseboard and the boards (the complete apartment, only dim).
// Camera faces the hallway's left wall (-x), so the front door (-z) is off-camera RIGHT. Set cheat: the lens sits back
// beyond the hallway's right wall (hidden for this shot only, never in frame).
//
// ANIMATION PLAN (54 f, 1.8 s; Brody loud-whispering "Bro, is your mom my driver?": Bro 0.05, is 0.19, your 0.35,
// mom 0.53, my 0.67, driver 0.79-1.19; local frame = round(t * 30)):
//  f 0-9    idle: breathing (torso and shoulders), the phone hand bobbing a hair, head on Milo / the lens.
//  f 9-17   "your mom": the left hand lifts off the boards and the arm starts up (ease in) ...
//  f 17-19  ... a small hitch back (anticipation) ...
//  f 19-24  ... and the JAB: the arm snaps out at the front door, the torso twists and pitches into it; full
//           extension (8 % past the aim) lands ON f 24 ("driver"), the head nods forward with it.
//  f 24-32  recoil and settle onto the point; a small second jab on "-ver?" (f 31-35).
//  f 30-45  the confused tilt: the head cants ~7 degrees and turns a touch more to Milo, held.
//  f 42-45  one blink (not on a sync frame). Grin decal otherwise.
//  Camera locked off. Motion blur 5 on the jab (f 18-22), 4 on the recoil (f 23-28), 3 on the second jab, else 1.
import * as THREE from 'three';
import { makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { LAYOUT } from '../../lib/set.js';
import { nightHall, aimLimb, sitOnFloor, blankPhone, phoneGlow, wildWallRight, limbPoint } from '../../lib/helpers-g3.js';
import { liveBake, aimQuat, slerpLimb, impact, noise1, smooth, remap, blinking, motes, pointScale, grainOverlay } from '../../lib/anim-g3.js';
import { track } from '../../lib/anim.js';

export default async function ({ W, H, params, renderer }) {
  const DUR = 54 / 30;
  const scene = new THREE.Scene();
  const { apt } = nightHall(scene, renderer, { hemi: 0.2 });
  wildWallRight(scene, apt);
  scene.traverse((o) => { if (o.isRectAreaLight && Math.abs(o.position.y - 0.07) < 1e-3) o.intensity *= params.lineK ?? 0.45; });

  const camera = new THREE.PerspectiveCamera(params.fov ?? 55, W / H, 0.05, 200);
  camera.position.set(7.4, 2.75, -9.2);

  // ---- Brody, sitting on the boards, legs straight out toward the lens, turned a little toward the door (screen right)
  const brody = makeBrody({ sandals: false });
  const LEAN = 0.12;
  sitOnFloor(brody, { lean: LEAN, legSpread: 0.1 });
  const PHI = Math.PI / 2 + 0.3;
  brody.rotation.y = PHI;
  brody.position.x = -0.6; brody.position.z = -9.5;
  scene.add(brody);
  scene.updateMatrixWorld(true);
  const rig = brody.userData.rig;
  const f = new THREE.Vector3(Math.sin(PHI), 0, Math.cos(PHI));
  const right = new THREE.Vector3(-f.z, 0, f.x);
  const headC0 = new THREE.Vector3(); rig.head.getWorldPosition(headC0);
  const chest = new THREE.Vector3(); rig.torso.getWorldPosition(chest);

  // the phone in his RIGHT hand, held low over his lap, screen up at his face
  const phonePos0 = chest.clone().addScaledVector(f, 1.55).addScaledVector(right, 0.45).setY(1.4);
  const phone = blankPhone({ scale: 1.1, glow: 0x7fa8ff, intensity: params.scr ?? 1.6 });
  phone.position.copy(phonePos0);
  scene.add(phone);
  phone.lookAt(headC0.clone().lerp(camera.position, params.tip ?? 0.3));
  const phoneQ0 = phone.quaternion.clone();
  const glow = phoneGlow(phone, { color: 0x9fc4ff, rect: 1.4, point: 0.45, dist: 3.0, offset: 0.4, scale: 1.1 });
  const screenMat = phone.userData.screen.material, screenBase = screenMat.color.clone();
  aimLimb(rig.armR, phonePos0.clone().addScaledVector(right, 0.12).add(new THREE.Vector3(0, -0.12, 0)));
  const wrist = limbPoint(rig.armR, 0, -1.6, 0);
  const spill = new THREE.PointLight(0xc8dcff, 1.6, 1.8, 2); spill.position.copy(wrist).lerp(camera.position, 0.12).add(new THREE.Vector3(0, 0.25, 0)); scene.add(spill);
  const faceKey = new THREE.SpotLight(0x9fc4ff, params.key ?? 16, 7, 0.5, 1.0, 1.3);
  faceKey.position.copy(phonePos0).addScaledVector(f, 0.3).add(new THREE.Vector3(0, 0.2, 0));
  faceKey.target.position.copy(headC0);
  scene.add(faceKey, faceKey.target);

  // his LEFT arm: resting at his side, hand on the boards by his hip -> pointing at the front door
  const shL0 = new THREE.Vector3(); rig.armL.getWorldPosition(shL0);
  const restAt = shL0.clone().addScaledVector(right, -0.75).addScaledVector(f, 0.35).setY(0.0); // world-fixed (on the boards)
  const aimDir = new THREE.Vector3(params.ax ?? 0.75, params.ay ?? 0.95, -1).normalize().multiplyScalar(2.2); // relative to the shoulder
  // a point a little raised and forward of the rest, for the "lift" phase of the raise (the hand clears his thigh)
  const liftAt = shL0.clone().addScaledVector(right, -0.55).addScaledVector(f, 1.0).add(new THREE.Vector3(0, -1.0, 0));

  const rim = new THREE.SpotLight(0xff9448, params.rim ?? 4, 12, 0.3, 0.9, 1.6);
  rim.position.set(0.4, 0.5, LAYOUT.door.z + 1.0); rim.target.position.copy(shL0).add(new THREE.Vector3(0, 0.3, 0));
  scene.add(rim, rim.target);
  const cold = new THREE.RectAreaLight(0x5a6c9e, 0.7, 6, 4);
  cold.position.set(3.0, 7.0, -6.0); cold.lookAt(-3.6, 3.5, -10.5);
  scene.add(cold);
  const kick = new THREE.SpotLight(0x8aa2d8, params.kick ?? 10, 14, 0.35, 0.9, 1.4);
  kick.position.set(4.5, 7.5, -7.5); kick.target.position.copy(shL0).add(new THREE.Vector3(0.5, 1.4, -1.0));
  scene.add(kick, kick.target);
  // a few faint motes in the phone glow and the cold kicker, drifting in front of the wall (out of focus)
  const dust = motes(scene, {
    n: 30, min: [-2.8, 1.2, -12.0], max: [0.6, 6.5, -7.6], size: 0.028, seed: 12, speed: [0.01, -0.02, 0.015], wobble: 0.05,
    light: (p) => { const d = p.distanceTo(phonePos0); const k = 0.5 * Math.exp(-d / 1.4) + 0.12 * Math.exp(-Math.abs(p.y - 5) / 2); return [0.5 * k, 0.62 * k, 0.95 * k]; },
  });

  camera.lookAt(headC0.x, params.ly ?? 2.55, headC0.z + (params.lz ?? -1.4));
  const focus = camera.position.distanceTo(headC0);
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0014, maxblur: 0.007 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 }, scale: params.scale ?? 0.75 });
  pointScale(dust.points, live, camera);

  const T_JAB = 24 / 30 - 0.006; // full extension lands on frame 24
  const BLINK = [42 / 30 + 0.005];
  const lookA = camera.position.clone().lerp(new THREE.Vector3(0.0, 3.0, LAYOUT.door.z), 0.28).add(new THREE.Vector3(0, -0.4, 0));
  const lookB = camera.position.clone().lerp(new THREE.Vector3(0.0, 3.0, LAYOUT.door.z), 0.08).add(new THREE.Vector3(0, -0.4, 0));
  function setState(t) {
    // ---- arm progress: 0 rest, 1 = on the aim (lift -> hitch -> jab with overshoot -> settle -> small second jab)
    const k = track([[0, 0], [0.3, 0], [0.56, 0.3, 'inOut'], [0.62, 0.26, 'inOut'], [T_JAB, 1.08, 'out'], [0.93, 0.97, 'inOut'], [1.03, 1.0, 'inOut'],
      [1.1, 1.045, 'out'], [1.24, 1.0, 'inOut']], t);
    const jabPulse = Math.exp(-Math.pow((t - T_JAB) / 0.09, 2)); // body follow-through around the jab
    const kk = Math.min(1, Math.max(0, k));
    // ---- body: breathing + a twist and pitch into the jab
    const br = Math.sin(2 * Math.PI * t / 2.9 + 0.6);
    sitOnFloor(brody, { lean: LEAN + 0.008 * br - 0.05 * jabPulse - 0.015 * kk, legSpread: 0.1 });
    brody.rotation.y = PHI + 0.05 * kk + 0.03 * jabPulse;
    rig.body.position.y += 0.012 * br;
    brody.updateMatrixWorld(true);
    // phone hand: the phone bobs a hair with his breath, jolts slightly with the jab
    phone.position.copy(phonePos0).add(new THREE.Vector3(0, 0.02 * br - 0.04 * jabPulse, 0.02 * jabPulse));
    phone.quaternion.copy(phoneQ0);
    aimLimb(rig.armR, phone.position.clone().addScaledVector(right, 0.12).add(new THREE.Vector3(0, -0.12, 0)));
    // ---- left arm: rest -> lift -> point (slerped on arcs, so the hand clears his thigh and never crosses the body)
    const qRest = aimQuat(rig.armL, restAt);
    const qLift = aimQuat(rig.armL, liftAt);
    const sh = new THREE.Vector3(); rig.armL.getWorldPosition(sh);
    const qAim = aimQuat(rig.armL, sh.clone().add(aimDir));
    if (k < 0.3) slerpLimb(rig.armL, qRest, qLift, k / 0.3);
    else slerpLimb(rig.armL, qLift, qAim, (k - 0.3) / 0.7);
    // ---- head: on Milo / the lens; turns a touch more to the lens on the point; nods into the jab; confused tilt
    const look = lookA.clone().lerp(lookB, smooth(remap(t, 0.7, 1.3)));
    look.y += 0.15 * br * 0.2 - 0.5 * jabPulse;
    rig.head.lookAt(look);
    const tilt = 0.12 * smooth(remap(t, 0.95, 1.4)) + 0.02 * noise1(t, 5, 0.8);
    rig.head.rotateZ(-tilt);
    rig.head.rotateX(0.03 * Math.sin(2 * Math.PI * t / 2.9 + 1.2));
    setFace(brody, FACE_VARIANTS.brody);  // the script: Brody's printed face never changes (no blink)
    // ---- phone glow breathing
    const pb = 1 + 0.035 * Math.sin(2 * Math.PI * t / 1.6) + 0.01 * noise1(t, 9, 3);
    screenMat.color.copy(screenBase).multiplyScalar(pb);
    glow.rect.intensity = 1.4 * pb; glow.point.intensity = 0.45 * pb; faceKey.intensity = (params.key ?? 16) * pb;
    dust.update(t);
  }
  // sub-frames follow the arm speed: 5 on the snap of the jab (f 18-22; 3 left visible ghost steps), 4 on the
  // recoil (f 23-28), 3 on the second jab (f 29-37), 1 on the holds
  const blurAt = (t) => (t > 0.57 && t < 0.76 ? 5 : t >= 0.76 && t < 0.95 ? 4 : t >= 0.95 && t < 1.25 ? 3 : 1);
  const update = (t, info) => { if (info && info.renderer) info.renderer.toneMappingExposure = 1.25; live.frame(t, setState, blurAt(t)); };
  update(params.time ?? (params.t != null ? params.t * (DUR - 1 / 30) : 0));
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0, vignette: 0.55 }, overlay: grainOverlay(0.06, { seed: params.segment ?? 'S12' }), exposure: 1.25 };
}
