// S13 (0:31.5-0:33.3): medium close-up at floor level, slow push-in.
// START FRAME (t=0): Brody (barefoot) sits on the dark wooden floor of the entry hallway with his glowing phone lying in
// his lap, both blocky hands resting on his knees. Printed grin decal.
// END FRAME (last frame): the push-in has landed; he has raised his RIGHT hand (orange wristband) and points at his own
// face, then freezes with his head tilted back slightly ("Wait. Is my voice that deep?").
// LIGHT: cold blue glow from the phone in his lap is the key, from below; a faint warm rim from the light under the
// front door (off right); deep blue-black night fill. Same setup as S12 (the hallway's left wall with the coat hooks and
// the jackets behind him), orbited ~20 degrees round to his right so the raised right arm reads in three-quarter
// profile beside his head. Set cheat as in S12: the hallway's right wall is wild for this lens.
//
// ANIMATION PLAN (54 f, 1.8 s; Brody: "Wait." 0.055-0.225, "Is my voice that deep?" 0.225-1.35; local frame =
// round(t * 30)):
//  f 0-1    mid-motion: he is still bobbing with a laugh from the door's "Yo, it's Brody" (torso rocking, head
//           bouncing and turning toward the door), motion-blurred.
//  f 2      record scratch: he FREEZES dead on this frame in an awkward mid-bob pose (head cocked toward the door,
//           torso pitched), and the grin drops to the confused decal (brow up, small 'o' mouth) ON the scratch.
//  f 2-10   total freeze (not even breathing): the record-scratch hold.
//  f 10-30  "Is my voice...": he unfreezes into the move: the head comes back round to Milo / the lens while the RIGHT
//           hand lifts off his knee on an arc up his right side (ease in-out) ...
//  f 30-38  ... and lands pointing at his own face beside the beanie ("that"), with a small settle.
//  f 30-41  "deep?": the head tips back slightly and cants, then he freezes in that pose to the end, only a faint
//           breath. No blink: the only Brody blink decal is the grin one (brodyBlink), which would flash the grin back
//           over the confused 'o' mouth for 3 frames (the shot is 1.8 s, so no blink is due).
//  Camera: the slow push-in runs the whole shot (sine ease) with the aim drifting a touch up/left as it lands, so the
//  raised hand has room beside his head; focus follows the head.
//  f 30     "deep?" (word onset 0.99 s): a snap zoom-in of 7 % (SHOTS.md edit note "snap zoom on 'deep'"; the edit
//           does not add it), ~88 % of the way in ON f 30, landed by f 32, held to the end. It zooms about a fixed screen
//           point (x 0.3, y 0.3), so the raised hand never leaves frame and the head stays clear of the right-edge UI;
//           the slow push-in is eased back to 6 % to make room, so the end frame keeps the approved framing.
//  Motion blur 3 on f 0-1; on the arm raise 3, 5 at its fastest (f 15-27), 3; 4 on the snap (f 29-32), 2 on the
//  settle, else 1.
import * as THREE from 'three';
import { makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { LAYOUT } from '../../lib/set.js';
import { nightHall, aimLimb, sitOnFloor, blankPhone, phoneGlow, wildWallRight, limbPoint } from '../../lib/helpers-g3.js';
import { liveBake, aimQuat, slerpLimb, settle, inOut, sine, smooth, remap, noise1, motes, pointScale, clamp01 } from '../../lib/anim-g3.js';
import { EASE } from '../../lib/anim.js';

export default async function ({ W, H, params, renderer }) {
  const DUR = 54 / 30;
  const scene = new THREE.Scene();
  const { apt } = nightHall(scene, renderer, { hemi: 0.2 });
  wildWallRight(scene, apt);

  const brody = makeBrody({ sandals: false });
  sitOnFloor(brody, { lean: 0.14, legSpread: 0.12 });
  const PHI = Math.PI / 2 + 0.18;
  brody.rotation.y = PHI;
  brody.position.set(-0.6, brody.position.y, -9.5);
  scene.add(brody);
  scene.updateMatrixWorld(true);
  const rig = brody.userData.rig;
  const f = new THREE.Vector3(Math.sin(PHI), 0, Math.cos(PHI));
  const right = new THREE.Vector3(-f.z, 0, f.x);
  const hip = new THREE.Vector3(); brody.getWorldPosition(hip); hip.y = 0;
  rig.head.rotation.set(-0.06, 0, 0);
  scene.updateMatrixWorld(true);
  const headC0 = new THREE.Vector3(); rig.head.getWorldPosition(headC0);

  // the phone lying in his lap (on his thighs), screen up, tipped toward his face
  const lapTop = 0.56 + 0.55;
  const phonePos = hip.clone().addScaledVector(f, 1.05).addScaledVector(right, 0.05).setY(lapTop + 0.06);
  const phone = blankPhone({ scale: 1.1, glow: 0x8fb8ff, intensity: 0.75 });
  phone.position.copy(phonePos);
  phone.rotation.set(0, PHI, 0); phone.rotateX(-Math.PI / 2 + 0.3); phone.rotateZ(0.25);
  scene.add(phone);
  const glow = phoneGlow(phone, { color: 0x9fc4ff, rect: 1.6, point: 0.5, dist: 3.0, offset: 0.4, scale: 1.1 });
  const screenMat = phone.userData.screen.material, screenBase = screenMat.color.clone();
  const faceKey = new THREE.SpotLight(0x9fc4ff, 15, 7, 0.55, 1.0, 1.3);
  faceKey.position.copy(phonePos).addScaledVector(f, 0.5).add(new THREE.Vector3(0, 0.3, 0));
  faceKey.target.position.copy(headC0);
  scene.add(faceKey, faceKey.target);

  // knee rest points (world-fixed): the point on top of each leg the hand reaches at full arm length (from the
  // start pose, as the approved frame)
  const kneeAt = (arm, side) => {
    const sh = new THREE.Vector3(); arm.getWorldPosition(sh);
    const L = arm.userData.length * 1.08 - 0.2;
    let best = null;
    for (let d = 0.2; d < 3.2; d += 0.02) {
      const p = hip.clone().addScaledVector(f, d).addScaledVector(right, side * 0.62).setY(lapTop + 0.22);
      if (!best || Math.abs(p.distanceTo(sh) - L) < Math.abs(best.distanceTo(sh) - L)) best = p;
    }
    return best;
  };
  const kneeL = kneeAt(rig.armL, -1), kneeR = kneeAt(rig.armR, 1);
  // a waypoint for the raise: the hand lifts forward and up his right side, in front of the shoulder (clear of the
  // phone and his chest, and inside the frame the whole way: a wider swing left frame for ~6 frames)
  const sh0 = new THREE.Vector3(); rig.armR.getWorldPosition(sh0);
  const sideAt = sh0.clone().addScaledVector(right, params.sr ?? 0.6).addScaledVector(f, params.sf ?? 1.6).add(new THREE.Vector3(0, params.su ?? 0.0, 0));

  // ---- camera: orbited ~20 degrees round toward his RIGHT side about his seat; slow push-in over the shot
  const seat = new THREE.Vector3(brody.position.x, 0, brody.position.z);
  const camStart = new THREE.Vector3(7.4, params.cy ?? 2.85, params.cz ?? -10.8).sub(seat).applyAxisAngle(new THREE.Vector3(0, 1, 0), -(params.orbit ?? 0.35)).add(seat);
  const aim = new THREE.Vector3(headC0.x, 2.75, headC0.z - 0.2);
  const camera = new THREE.PerspectiveCamera(44, W / H, 0.05, 200);
  camera.position.copy(camStart);
  camera.lookAt(aim);
  const spill = new THREE.PointLight(0xc8dcff, 1.4, 1.8, 2); scene.add(spill);
  const rim = new THREE.SpotLight(0xff9448, 9, 12, 0.55, 0.9, 1.6);
  rim.position.set(0.4, 0.5, LAYOUT.door.z + 1.0); rim.target.position.set(headC0.x, 2.2, headC0.z);
  scene.add(rim, rim.target);
  const cold = new THREE.RectAreaLight(0x5a6c9e, 0.7, 6, 4);
  cold.position.set(3.0, 7.0, -6.0); cold.lookAt(-3.6, 3.5, -10.5);
  scene.add(cold);
  const dust = motes(scene, {
    n: 28, min: [-2.8, 1.5, -12.2], max: [0.4, 6.5, -7.4], size: 0.028, seed: 19, speed: [0.01, -0.02, 0.015], wobble: 0.05,
    light: (p) => { const d = p.distanceTo(phonePos); const k = 0.45 * Math.exp(-d / 1.5) + 0.1 * Math.exp(-Math.abs(p.y - 5) / 2); return [0.5 * k, 0.62 * k, 0.95 * k]; },
  });

  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(headC0), aperture: 0.0014, maxblur: 0.007 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 }, scale: params.scale ?? 0.75 });
  pointScale(dust.points, live, camera);

  const T_FREEZE = 2 / 30 - 0.0125; // record scratch: frozen from frame 2 on
  const T_DEEP = 0.972, SNAP = params.snap ?? 0.07, SNAP_AT = [params.sx ?? 0.3, params.sy ?? 0.3];
  const PUSH = params.push ?? 0.06, AY = params.ay ?? 0.6, AZ = params.az ?? 0.6, TILT = params.tilt ?? 0.2;
  function setState(t) {
    // ---- the pre-scratch laugh bob (frozen at T_FREEZE), then the move out of the freeze into the point
    const tb = Math.min(t, T_FREEZE);
    const bob = Math.sin(2 * Math.PI * (tb + 0.11) * 3.2); // ~3 bobs a second, caught mid-swing
    const frozenBob = { lean: 0.035 * bob, yaw: 0.22 + 0.1 * bob, pitch: 0.08 * bob, roll: 0.07 };
    const out = inOut(remap(t, 0.34, 1.0)); // eases out of the frozen pose
    const arm = settle(t, 0.34, 1.12, { overshoot: 0.05, settleTime: 0.2, ease: inOut }); // right hand: knee -> face
    const back = smooth(remap(t, 1.0, 1.38)); // "deep?": head tips back, then holds
    const settled = t > 1.38 ? 1 : 0;
    const br = (t < T_FREEZE ? 1 : smooth(remap(t, 1.0, 1.4))) * Math.sin(2 * Math.PI * t / 2.8); // no breath in the freeze
    // body
    const lean = 0.14 - 0.08 * arm + frozenBob.lean * (1 - out) + 0.006 * br;
    sitOnFloor(brody, { lean, legSpread: 0.12 });
    brody.rotation.y = PHI;
    brody.updateMatrixWorld(true);
    // head: cocked toward the door in the freeze -> back to Milo -> tipped back slightly ("deep?")
    const pitch = -0.06 - TILT * back + frozenBob.pitch * (1 - out) + 0.015 * br;
    rig.head.rotation.set(pitch, frozenBob.yaw * (1 - out) + 0.01 * noise1(t, 3, 0.7) * settled, 0.06 * back + frozenBob.roll * (1 - out));
    brody.updateMatrixWorld(true);
    const headC = new THREE.Vector3(); rig.head.getWorldPosition(headC);
    // hands: left stays on its knee; right lifts on an arc up his right side and points at his face
    aimLimb(rig.armL, kneeL);
    const qKnee = aimQuat(rig.armR, kneeR);
    const qSide = aimQuat(rig.armR, sideAt);
    const aimAt = headC.clone().addScaledVector(right, params.hr ?? 1.6).addScaledVector(f, params.hf ?? 0.9).add(new THREE.Vector3(0, params.hu ?? 0.25, 0));
    const qFace = aimQuat(rig.armR, aimAt, params.tw ?? 0.35);
    if (arm < 0.35) slerpLimb(rig.armR, qKnee, qSide, arm / 0.35);
    else slerpLimb(rig.armR, qSide, qFace, (arm - 0.35) / 0.65);
    // face: grin -> confused ON the record scratch, held (no blink: see the plan)
    const face = t < T_FREEZE ? FACE_VARIANTS.brody : FACE_VARIANTS.brodyConfused;
    setFace(brody, face);
    // wristband spill follows the right wrist (bright on the knee by the phone, a whisper once raised)
    const wrist = limbPoint(rig.armR, 0, -1.6, 0);
    spill.position.copy(wrist).lerp(camera.position, 0.12).add(new THREE.Vector3(0, 0.25, 0));
    spill.intensity = 1.4 + ((params.sp ?? 0.25) - 1.4) * smooth(remap(arm, 0.2, 0.9));
    // camera: slow push-in; focus on the head
    const k = sine(remap(t, 0, DUR));
    camera.position.copy(camStart).lerp(aim, PUSH * k);
    camera.lookAt(aim.x, aim.y + AY * k, aim.z + AZ * k);
    // "deep?": snap zoom about a fixed screen point (fraction of the frame from the top-left)
    const z = 1 + SNAP * EASE.snap(clamp01((t - T_DEEP) / 0.1));
    if (z > 1.0001) camera.setViewOffset(W, H, SNAP_AT[0] * W * (1 - 1 / z), SNAP_AT[1] * H * (1 - 1 / z), W / z, H / z);
    else camera.clearViewOffset();
    // phone glow breathing
    const pb = 1 + 0.035 * Math.sin(2 * Math.PI * t / 1.6) + 0.01 * noise1(t, 9, 3);
    screenMat.color.copy(screenBase).multiplyScalar(pb);
    glow.rect.intensity = 1.6 * pb; glow.point.intensity = 0.5 * pb; faceKey.intensity = 15 * pb;
    dust.update(t);
    focusTo(camera.position.distanceTo(headC));
  }
  const focusTo = (d) => { if (bokehPass) bokehPass.uniforms.focus.value = d; };
  const bokehPass = live.bokehPass;
  // sub-frames follow the speed: 3 on the pre-scratch bob (f 0-1); the arm raise 3 -> 5 at its fastest (f 15-27: 2 left
  // visible ghost steps on the hand) -> 3; 4 on the snap zoom (f 29-32); 1 on the freeze and the held end pose
  const blurAt = (t) => (t < T_FREEZE ? 3 : t > 0.32 && t < 0.49 ? 3 : t >= 0.49 && t < 0.91 ? 5 : t >= 0.91 && t < 0.955 ? 3 : t >= 0.955 && t < 1.09 ? 4 : t >= 1.09 && t < 1.25 ? 2 : 1);
  const update = (t, info) => { if (info && info.renderer) info.renderer.toneMappingExposure = 1.25; live.frame(t, setState, blurAt(t)); };
  update(params.time ?? (params.t != null ? params.t * (DUR - 1 / 30) : 0));
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}
