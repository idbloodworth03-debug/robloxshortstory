// S13 (0:31.5-0:33.3): medium close-up at floor level, slow push-in.
// START FRAME (t=0): Brody (barefoot) sits on the dark wooden floor of the entry hallway with his glowing phone lying in
// his lap, both blocky hands resting on his knees. Printed grin decal.
// END FRAME (last frame): the push-in has landed; he has raised his RIGHT hand (orange wristband) and points at his own
// face, then freezes with his head tilted back slightly ("Wait. Is my voice that deep?"). The grin decal stays
// exactly the same the whole shot (SHOTS.md: "His printed grin decal stays exactly the same"; approved end frame).
// LIGHT: cold blue glow from the phone in his lap is the key, from below; a faint warm rim from the light under the
// front door (off right); deep blue-black night fill. Same setup as S12 (the hallway's left wall with the coat hooks and
// the jackets behind him), orbited ~20 degrees round to his right so the raised right arm reads in three-quarter
// profile beside his head. Set cheat as in S12: the hallway's right wall is wild for this lens.
//
// ANIMATION PLAN (54 f, 1.8 s; Brody: "Wait." 0.055-0.225, "Is my voice that deep?" 0.225-1.35, 'deep' from 0.99;
// local frame = round(t * 30)):
//  f 0-1    mid-motion: he is still bobbing with a laugh from the door's "Yo, it's Brody" (torso rocking, head
//           bouncing and turning toward the door), motion-blurred.
//  f 2      record scratch: he FREEZES dead on this frame in an awkward mid-bob pose (head cocked toward the door,
//           torso pitched). The grin stays printed on: the joke is the toy face that cannot change.
//  f 2-7    total freeze (not even breathing): the record-scratch hold.
//  f 7-32   "Is my voice...": he unfreezes into the move: the head comes back round to Milo / the lens while the RIGHT
//           hand lifts off his knee and rises on one smooth arc (a quaternion Bezier: forward and up in front of his
//           right shoulder, then in beside the beanie), smoothstep-eased over 0.83 s so its peak speed is under half
//           the old cubic swing, and the hand stays INSIDE the frame the whole way ...
//  f 32-38  ... it lands pointing at his own face beside the beanie ("that"), overshoots a hair and settles.
//  f 30-41  "deep?": the head tips back slightly and cants, then he freezes in that pose to the end, only a faint
//           breath.
//  f 45-47  one slow blink (grin blink decal) in the frozen hold: the "processing" beat (no sync event there; his
//           last blink was in S12 at 29.1 s, so ~3.8 s apart).
//  Camera: the slow push-in runs the whole shot (sine ease); the aim drifts a touch sideways in step with the raise
//  (f 7-35), so the rising hand has room on the left of frame (it stays >= 50 px inside the left edge and never
//  crosses the printed face: measured from the pose at build, see measure()); focus follows the head.
//  f 30     "deep?" (word onset 0.99 s): a SNAP ZOOM to 1.2x (SHOTS.md edit note "snap zoom 100 to 125% on 'deep'";
//           with the 6 % slow push the end frame is ~1.27x the start; the edit adds no S13 zoom), ~86 % of the way in
//           ON f 30, landed by f 32, held to the end. It zooms about the screen point (0.62, 0.5), between his face
//           and the raised hand, so on the last frame the printed face sits at x ~445-860, y ~735-1045 (clear of the
//           right-edge UI column and the caption band) and the hand stays inside the left edge beside the beanie.
//  Motion blur: sub-frames per output frame follow the measured screen speed of the hand (a table computed at build
//  from the pose itself, so the ghost spacing stays at ~4 px at 1080 wide): 3 on the pre-scratch bob, 1 on the
//  freeze, up to 12 at the fastest part of the raise (~100 px/frame at f 16-17), 8 on the snap, 1 on the held end.
import * as THREE from 'three';
import { makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { LAYOUT } from '../../lib/set.js';
import { nightHall, aimLimb, sitOnFloor, blankPhone, phoneGlow, wildWallRight, limbPoint } from '../../lib/helpers-g3.js';
import { liveBake, aimQuat, settle, sine, smooth, remap, noise1, motes, pointScale, clamp01, inOut, blinking, grainOverlay } from '../../lib/anim-g3.js';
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
  // the raise's control aim (a Bezier control, not a point the hand passes through): forward and up in front of his
  // right shoulder, so the hand clears the phone, the knee and his chest, and its arc stays inside the frame
  const sh0 = new THREE.Vector3(); rig.armR.getWorldPosition(sh0);
  const ctrlAt = sh0.clone().addScaledVector(right, params.sr ?? 0.24).addScaledVector(f, params.sf ?? 1.2).add(new THREE.Vector3(0, params.su ?? 0.6, 0));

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
  const T_GO = params.go ?? 0.235, T_LAND = params.land ?? 1.06; // the raise: out of the freeze (f 7) -> at the face
  const T_DEEP = 0.972, SNAP = params.snap ?? 0.2, SNAP_AT = [params.sx ?? 0.62, params.sy ?? 0.5];
  const PUSH = params.push ?? 0.06, AY = params.ay ?? 0.6, AZ = params.az ?? 0.35, TILT = params.tilt ?? 0.2;
  const DRIFT = [params.d0 ?? 0.25, params.d1 ?? 1.15]; // aim drift window (s)
  const BLINK = [1.5]; // f 45-47 (3 frames at 0.1 s)
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qQ = new THREE.Quaternion();
  // a quadratic Bezier on the unit-quaternion sphere (de Casteljau with slerp); past k = 1 it carries on along the
  // end tangent (q1 -> q2, at the same speed) for the overshoot
  function bezierQ(out, q0, q1, q2, k) {
    if (k <= 1) { qA.slerpQuaternions(q0, q1, k); qB.slerpQuaternions(q1, q2, k); return out.slerpQuaternions(qA, qB, k); }
    return out.slerpQuaternions(q1, q2, 1 + 2 * (k - 1));
  }
  function setState(t) {
    // ---- the pre-scratch laugh bob (frozen at T_FREEZE), then the move out of the freeze into the point
    const tb = Math.min(t, T_FREEZE);
    const bob = Math.sin(2 * Math.PI * (tb + 0.11) * 3.2); // ~3 bobs a second, caught mid-swing
    const frozenBob = { lean: 0.035 * bob, yaw: 0.22 + 0.1 * bob, pitch: 0.08 * bob, roll: 0.07 };
    const out = inOut(remap(t, T_GO, 0.95)); // eases out of the frozen pose
    const arm = settle(t, T_GO, T_LAND, { overshoot: 0.04, settleTime: 0.22, ease: smooth }); // right hand: knee -> face
    const back = smooth(remap(t, 1.0, 1.38)); // "deep?": head tips back, then holds
    const settled = t > 1.38 ? 1 : 0;
    const br = (t < T_FREEZE ? 1 : smooth(remap(t, 1.0, 1.4))) * Math.sin(2 * Math.PI * t / 2.8); // no breath in the freeze
    // body
    const lean = 0.14 - 0.08 * clamp01(arm) + frozenBob.lean * (1 - out) + 0.006 * br;
    sitOnFloor(brody, { lean, legSpread: 0.12 });
    brody.rotation.y = PHI;
    brody.updateMatrixWorld(true);
    // head: cocked toward the door in the freeze -> back to Milo -> tipped back slightly ("deep?")
    const pitch = -0.06 - TILT * back + frozenBob.pitch * (1 - out) + 0.015 * br;
    rig.head.rotation.set(pitch, frozenBob.yaw * (1 - out) + 0.01 * noise1(t, 3, 0.7) * settled, 0.06 * back + frozenBob.roll * (1 - out));
    brody.updateMatrixWorld(true);
    const headC = new THREE.Vector3(); rig.head.getWorldPosition(headC);
    // hands: left stays on its knee; right lifts on one smooth arc and points at his face
    aimLimb(rig.armL, kneeL);
    const qKnee = aimQuat(rig.armR, kneeR);
    const qCtrl = aimQuat(rig.armR, ctrlAt, (params.tw ?? 0.35) * 0.5);
    const aimAt = headC.clone().addScaledVector(right, params.hr ?? 1.4).addScaledVector(f, params.hf ?? 0.9).add(new THREE.Vector3(0, params.hu ?? 0.25, 0));
    const qFace = aimQuat(rig.armR, aimAt, params.tw ?? 0.35);
    rig.armR.quaternion.copy(bezierQ(qQ, qKnee, qCtrl, qFace, Math.max(0, arm)));
    rig.armR.updateWorldMatrix(false, true);
    // face: the printed grin, the whole shot; one blink in the frozen hold
    setFace(brody, FACE_VARIANTS.brody);  // the script: Brody's printed face never changes (no blink)
    // wristband spill follows the right wrist (bright on the knee by the phone, a whisper once raised)
    const wrist = limbPoint(rig.armR, 0, -1.6, 0);
    spill.position.copy(wrist).lerp(camera.position, 0.12).add(new THREE.Vector3(0, 0.25, 0));
    spill.intensity = 1.4 + ((params.sp ?? 0.25) - 1.4) * smooth(remap(arm, 0.2, 0.9));
    // camera: slow push-in; focus on the head
    // (the aim's sideways drift, which makes room on the left for the raised hand, is timed to the raise itself)
    const k = sine(remap(t, 0, DUR)), kd = smooth(remap(t, DRIFT[0], DRIFT[1]));
    camera.position.copy(camStart).lerp(aim, PUSH * k);
    camera.lookAt(aim.x, aim.y + AY * k, aim.z + AZ * kd);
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

  // ---- screen-space measurements of the pose (no rendering): the hand's and the head's boxes in 1080x1920 px
  const v = new THREE.Vector3();
  const toPx = (p) => { v.copy(p).project(camera); return [(v.x * 0.5 + 0.5) * 1080, (0.5 - v.y * 0.5) * 1920]; };
  const L = rig.armR.userData.length;
  function measure(t) {
    setState(t); camera.updateMatrixWorld(true);
    const hand = [];
    for (const x of [-0.39, 0.39]) for (const y of [-(L - 0.42), -L]) for (const zz of [-0.39, 0.39]) hand.push(toPx(limbPoint(rig.armR, x, y, zz)));
    const head = [];
    rig.head.updateWorldMatrix(true, false);
    for (let a = 0; a < 12; a++) for (const y of [-0.575, 0.575 + 0.35]) head.push(toPx(new THREE.Vector3(0.66 * Math.cos(a * Math.PI / 6), y, 0.66 * Math.sin(a * Math.PI / 6)).applyMatrix4(rig.head.matrixWorld)));
    const box = (ps) => [Math.min(...ps.map((p) => p[0])), Math.max(...ps.map((p) => p[0])), Math.min(...ps.map((p) => p[1])), Math.max(...ps.map((p) => p[1]))];
    // the printed face (the decal's eyes + mouth area: the middle 60 % of the decal plane)
    const fm = rig.head.getObjectByName('FACE'); fm.geometry.computeBoundingBox(); fm.updateWorldMatrix(true, false);
    const bb = fm.geometry.boundingBox, dec = [];
    for (const x of [0.2, 0.8]) for (const y of [0.2, 0.8]) for (const zz of [0, 1]) dec.push(toPx(new THREE.Vector3(bb.min.x + x * (bb.max.x - bb.min.x), bb.min.y + y * (bb.max.y - bb.min.y), bb.min.z + zz * (bb.max.z - bb.min.z)).applyMatrix4(fm.matrixWorld)));
    // clearance of the hand block's centre from the torso box and the head cylinder (local units; < 0 = inside)
    const hc = limbPoint(rig.armR, 0, -(L - 0.19), 0);
    rig.torso.updateWorldMatrix(true, false);
    const tl = hc.clone().applyMatrix4(new THREE.Matrix4().copy(rig.torso.matrixWorld).invert());
    const cT = Math.max(Math.abs(tl.x) - 1.39, Math.abs(tl.y) - 1.21, Math.abs(tl.z) - 0.89);
    const hl = hc.clone().applyMatrix4(new THREE.Matrix4().copy(rig.head.matrixWorld).invert());
    const cH = Math.max(Math.hypot(hl.x, hl.z) - (0.62 + 0.55), Math.abs(hl.y) - (0.575 + 0.21 + 0.3));
    const cP = hc.distanceTo(phonePos) - 0.75;
    const ctr = toPx(hc);
    const hb = box(hand), db = box(dec), hw = 0.4 * (hb[1] - hb[0]); // hw: ~half the visible hand width
    const ix = Math.max(0, Math.min(ctr[0] + hw, db[1]) - Math.max(ctr[0] - hw, db[0])), iy = Math.max(0, Math.min(ctr[1] + hw, db[3]) - Math.max(ctr[1] - hw, db[2]));
    const occ = ix * iy / ((db[1] - db[0]) * (db[3] - db[2]));
    return { hand: hb, head: box(head), ctr, cT, cH, cP, dec: db, occ, left: ctr[0] - hw };
  }
  // sub-frames per output frame from the hand's screen speed (180-degree shutter: blur length = half the per-frame
  // move; keep each sub-frame step under ~4 px) and from the snap zoom
  const NF = Math.round(DUR * 30);
  const subs = [];
  {
    const ms = []; for (let i = 0; i <= NF; i++) ms.push(measure(i / 30));
    for (let i = 0; i < NF; i++) {
      const a = ms[Math.max(0, i - 1)], b = ms[i], c = ms[Math.min(NF, i + 1)];
      const sp = Math.max(Math.hypot(b.ctr[0] - a.ctr[0], b.ctr[1] - a.ctr[1]), Math.hypot(c.ctr[0] - b.ctr[0], c.ctr[1] - b.ctr[1])) * (i === 0 ? 0 : 1);
      let n = Math.ceil(0.5 * sp / 4);
      if (i < 2) n = 3; // the laugh bob (f 0-1)
      if (i >= 29 && i <= 31) n = 8; // the snap (f 29-31)
      if (i === 32) n = Math.max(n, 3);
      subs.push(Math.max(1, Math.min(12, n)));
    }
    if (params.probe) {
      ms.forEach((m, i) => console.error(`f${i} n${subs[i] ?? '-'} hand x ${m.hand[0].toFixed(0)}..${m.hand[1].toFixed(0)} y ${m.hand[2].toFixed(0)}..${m.hand[3].toFixed(0)} | head x ${m.head[0].toFixed(0)}..${m.head[1].toFixed(0)} y ${m.head[2].toFixed(0)}..${m.head[3].toFixed(0)} | clr torso ${m.cT.toFixed(2)} head ${m.cH.toFixed(2)} phone ${m.cP.toFixed(2)} | ctr ${m.ctr[0].toFixed(0)},${m.ctr[1].toFixed(0)} left ${m.left.toFixed(0)} occ ${m.occ.toFixed(2)} dec x ${m.dec[0].toFixed(0)}..${m.dec[1].toFixed(0)} y ${m.dec[2].toFixed(0)}..${m.dec[3].toFixed(0)}`));
      console.error(`sub-frames total ${subs.reduce((s, n) => s + n, 0)}`);
    }
  }
  const blurAt = (t) => subs[Math.max(0, Math.min(NF - 1, Math.round(t * 30)))];
  const update = (t, info) => { if (info && info.renderer) info.renderer.toneMappingExposure = 1.25; live.frame(t, setState, blurAt(t)); };
  update(params.time ?? (params.t != null ? params.t * (DUR - 1 / 30) : 0));
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0, vignette: 0.55 }, overlay: grainOverlay(0.06, { seed: params.segment ?? 'S13' }), exposure: 1.25 };
}
