// S16 (Part 3, B15 1.50-3.10 s and 7.00-8.20 s, two of the seven wordless action segments): the old flashlight in
// Milo's hands. A local three.js storyboard mockup (not AI output, not a final frame).
// Milo has grabbed the old flashlight off the kitchen counter and stands by the counter, facing down the room toward the
// monster's frozen hand (out of its reach, and out of the orange strip's path so he never shades its fingers). Over his
// right shoulder we look down at the flashlight in his hands: the tail toward us, so the battery slot reads.
// FRAMES (params.tag):
//   ''     S16.png      B15 t 2.60 (after the dead click at 1.90, mid-shake 2.25-2.90): the bulb dead, the tail's battery
//                       door hanging open and the slot empty (a dark hole). His left hand holds the head end; his right
//                       hand has just shaken it.
//   'end'  S16-end.png  B15 t 7.90 (the jam, 7.55-7.95): Brody's battery jammed home in the slot (its silver end flush
//                       in the open tail), his right hand right behind it. The door snaps shut at 7.95; cut to S05 at 8.20.
// CAMERA: over Milo's right shoulder (see CAMERA), close and tilted down on the tail; beyond, out of focus, its frozen
// fingers glowing in the orange strip (it is lit: it does not move).
// LIGHT: 'sunset-strip' (the strip on its fingers) + the dusk window behind Milo as a soft rim, and a faint bounce so the
// flashlight and his hands read. No shadows from the fills.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, V, makeFlashlightP3, guestFingertip, doorwayCheck, DOORS, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, layoutFlags, fallenChair, faceDir, seen, under } from './S11-S20-lib.js';
import { makeGuest, poseGuest } from '../../lib/ep03-guest-pose.js';
import { segOf, FPS, F, beatTime, epTime, eased, qtrack, breathZ, impactRing, duskLevel, animBake, subsF, ballistic, TOSS, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g5.js';
import { makeBattery } from '../../lib/ep03-set.js';

export const MILO_S16 = [-8.6, 0, 3.0];
export const CAMERA = { pos: [-7.2, 5.6, 7.9], target: [-8.06, 4.34, 3.9], fov: 38, label: 'S16' }; // target: solved each render (rep.camera)
const TAGS = { '': { t: 2.6 }, end: { t: 7.9 } };

function aimArm(fig, arm, at) {
  const sh = arm.getWorldPosition(V(0, 0, 0));
  const d = at.clone().sub(sh).normalize().applyQuaternion(fig.userData.rig.body.getWorldQuaternion(new THREE.Quaternion()).invert());
  arm.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); fig.updateMatrixWorld(true);
  return arm.localToWorld(V(0, -1.75, 0)); // the hand's centre
}

export default async function ({ W, H, params, renderer }) {
  if (segOf(params, 'S16').anim) return animated({ W, H, params, renderer });
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S16: unknown tag ' + tag);
  const rep = { tag, beat: 'B15', t: T.t };
  const scene = new THREE.Scene();
  const s = setupStateP3('S16', { beat: 'B15', t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  rep.state = { segment: s.segment, batteryDoor: s.batteryDoor, slot: s.slot, flashlight: s.flashlight };
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest, gp = F.gp;
  const tip = guestFingertip(guest, 'L', 1);
  // Milo by the counter, facing the lens (down the room toward the back wall); the camera sits by the back wall
  const camPos = v3(P(params, 'cam', CAMERA.pos));
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  const mp = v3(P(params, 'milo', MILO_S16));
  const toC = camPos.clone().sub(mp).setY(0).normalize();
  const yaw = Math.atan2(toC.x, toC.z) + P(params, 'dyaw', 0);
  milo.position.copy(mp); milo.rotation.set(0, yaw, 0); milo.updateMatrixWorld(true);
  const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), right = V(-Math.cos(yaw), 0, Math.sin(yaw)); // his right = rig local -x
  const head0 = mr.head.getWorldPosition(V(0, 0, 0));
  // the flashlight, fixed in the world first: at chest height in front of him, its tail turned up and toward the lens at
  // an angle (so the open tail and the slot read as a dark ellipse), the head end off to his right, down
  const fl = makeFlashlightP3(); scene.add(fl);
  fl.userData.setOn(0); fl.userData.setBatteryDoor(s.batteryDoor === 'open'); fl.userData.setSlot(s.slot === 'loaded');
  // a local fix for this insert: the library prop's barrel is a capped cylinder, so its slot hole (inside the barrel)
  // never shows. With the door open, a black hole and a dark rim sit on the tail cap (the battery, when loaded, stands
  // out of it by its own length past the cap, as in the prop)
  if (s.batteryDoor === 'open') {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshBasicMaterial({ color: 0x030303 }));
    hole.position.z = -0.678; hole.rotation.y = Math.PI; fl.add(hole);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.15, 24), new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.6 }));
    rim.position.z = -0.677; rim.rotation.y = Math.PI; fl.add(rim);
  }
  const C = head0.clone().addScaledVector(fwd, P(params, 'flF', 1.25)).add(V(0, P(params, 'flY', -0.75), 0)).addScaledVector(right, P(params, 'flR', 0.1));
  const toCam = camPos.clone().sub(C).normalize();
  const axis = toCam.clone().negate().multiplyScalar(P(params, 'axC', 0.55)).addScaledVector(right, P(params, 'axR', 0.75)).add(V(0, -P(params, 'axD', 0.35), 0)).normalize();
  fl.quaternion.setFromUnitVectors(V(0, 0, 1), axis);
  fl.position.copy(C.clone().addScaledVector(axis, 0.1)); fl.updateMatrixWorld(true); // the barrel's middle (local z -0.1) at C
  const tail = fl.localToWorld(V(0, 0, -0.66));
  // his right hand round the head end (from below); slide him along the floor (C stays put) until the straight arm
  // reaches it
  const grip = fl.localToWorld(V(0, -0.12, 0.62));
  for (let it = 0; it < 5; it++) {
    const sh = mr.armR.getWorldPosition(V(0, 0, 0));
    const miss = sh.distanceTo(grip) - 1.75;
    if (Math.abs(miss) < 0.02 || params.milo) break;
    milo.position.addScaledVector(grip.clone().sub(sh).setY(0).normalize(), miss * 0.9); milo.updateMatrixWorld(true);
  }
  const hr = aimArm(milo, mr.armR, grip);
  // his left hand: the start, just off the tail after the shake; the end, pressed to the tail's side, thumbing the
  // battery home
  const hlWant = tag === 'end' ? tail.clone().addScaledVector(axis, P(params, 'hlA', 0.1)).addScaledVector(right, -P(params, 'hlS', 0.75)).add(V(0, -P(params, 'hlD', 0.3), 0))
    : tail.clone().addScaledVector(right, -0.9).add(V(0, -0.65, 0));
  const hl = aimArm(milo, mr.armL, hlWant);
  rep.hands = { rightMiss: +hr.distanceTo(grip).toFixed(2), leftMiss: +hl.distanceTo(hlWant).toFixed(2) };
  rep.miloAt = milo.position.toArray().map((x) => +x.toFixed(2));
  // eyes on the tail (he looks into the empty slot / at the battery going in)
  milo.updateMatrixWorld(true);
  const mh = mr.head.getWorldPosition(V(0, 0, 0));
  faceDir(milo, tail.clone().sub(mh.clone().add(V(0, 0.55, 0))));
  setFace(milo, FACE_VARIANTS.miloScared);
  milo.updateMatrixWorld(true);
  const camLook = params.look ? v3(params.look) : tail.clone().lerp(mh.clone().add(V(0, 0.55, 0)), P(params, 'lookToFace', 0.3));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // checks: Milo and the flashlight clear of it; Milo out of the strip's path (he never shades its fingers)
  const g = minGap([...meshObbs(milo, (o) => o.name !== 'FACE'), ...meshObbs(fl)], meshObbs(guest));
  rep.miloGap = { gap: +g.gap.toFixed(3), pair: g.pair };
  const stripFrom = v3(P(params, 'from', STRIP_FROM.toArray()));
  // REVIEW (B15): the dusk ladder level (S16 0.65, S16-end 0.35): the ambient, the rim and the bounce fall with it
  const level = P(params, 'level', DUSK_LADDER[tag === 'end' ? 'S16-end' : 'S16']), lk = level / 0.55; rep.level = level;
  rep.stripClear = seen({ position: stripFrom, updateMatrixWorld() {} }, [milo, fl], tip, () => false).ok;
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: s.stripW, slide: s.stripSlide, from: stripFrom,
    intensity: P(params, 'key', 200), level, ...(params.hemi !== undefined ? { hemi: params.hemi } : {}) });
  // the dusk window behind him (a soft warm rim) + a faint bounce from the room on the flashlight and his hands
  const rim = new THREE.SpotLight(0xff9a62, P(params, 'rim', 22 * lk), 0, 0.45, 0.9, 1.2);
  rim.position.set(-11.6, 6.4, 3.4); rim.target.position.copy(tail); scene.add(rim, rim.target);
  const bounce = new THREE.SpotLight(0xc8a08a, P(params, 'bounce', 10 * lk), 0, 0.35, 0.9, 1.2);
  bounce.position.copy(tail.clone().add(V(3.0, 2.2, 1.0))); bounce.target.position.copy(tail.clone().lerp(mh, 0.4)); scene.add(bounce, bounce.target);
  light.finish();
  const slotP = fl.localToWorld(V(0, 0, -0.64));
  rep.seen = { slot: seen(camera, [apt, guest, milo, fl], slotP.clone().addScaledVector(axis, -0.1), (o) => under(o, fl)).ok,
    tip: seen(camera, [apt, guest, milo, fl], tip, (o) => under(o, guest)).ok };
  rep.px = pixels(camera, W, H, { tail, slot: slotP, bulb: fl.userData.bulbPos(), miloHead: mh, tip, head: gp.head });
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.world = Object.fromEntries(Object.entries({ tail, bulb: fl.userData.bulbPos(), mh, hl, hr, tip, head: gp.head, fwd, right, C }).map(([k, v]) => [k, v.toArray().map((x) => +x.toFixed(2))]));
  rep.layout = layoutFlags(rep.px, ['tail', 'slot']);
  rep.doorway = doorwayCheck(guest, apt, DOORS.milo).ok;
  rep.camera = { pos: camPos.toArray().map((x) => +x.toFixed(2)), target: camLook.toArray().map((x) => +x.toFixed(2)), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: tail, aperture: P(params, 'ap', 0.001), exposure: P(params, 'exposure', DUSK_EXPOSURE[tag === 'end' ? 'S16-end' : 'S16']),
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 } });
}

// ============================================================================================ step 4: the animation
// Two segments of edit/timeline.json: S16a (episode f1442-f1489, 48 frames; B15 1.4867-3.0867) and S16b (f1607-f1642, 36
// frames; B15 6.9867-8.1867). Local three.js toy-figure animation (not AI output). Still mode above is untouched.
// The staging is the stills' (the same solve: Milo slid until his straight right arm reaches the grip on the head end;
// the flashlight at C on `axis`, tail to the lens; the same lens, solved from the same tail and head: S16 and S16-end
// share it). The flashlight is RIGID IN HIS RIGHT HAND: every move is a turn of the arm about the shoulder (Qs) and of
// the wrist about the grip (Qw), so the grip never leaves the hand; the left hand is aimed every frame.
// THE MONSTER: poseGuest(guest, frame0 / 30 + t) every sub-frame (frozen, out of this lens: its hand is far off frame
// right, ~3 units in front of Milo). The strip stays on ITS fingertip (this pose's), off frame.
// ANIMATION PLAN (local frames, 30 fps):
//   S16a (S16.png = f33):
//     f0-f8    he brings the flashlight up into frame (it rises 0.4 rad about the shoulder, overshoots 0.04, settles by
//              f8); eyes on the switch (his face in the lens); 4 sub-frames f0-f6
//     f12      [flashlight-click] his hand jabs the slide forward (the black tab snaps 0.08 toward the head on f12 and
//              springs back by f14; the flashlight dips 0.035 rad and rings); the bulb stays DEAD (setOn 0)
//     f12-f17  nothing: dead still, a small head jerk (0.05 rad) at the click, a quick glance at the dead bulb end (f13-f17)
//     f17-f20  anticipation: the tail tips up (0.14 rad); eyes go to the tail (f17-f22)
//     f20-f23  the first shake down; f23 [shake-empty, the empty rattle] the battery door flops open (0 -> 1.9 rad, a 2-frame
//              swing with an overshoot that rings), showing the empty slot
//     f23-f42  the rattle: 5 Hz shakes about the grip (0.12 rad, decaying), the door swinging with them; exactly 0 on f33
//              (S16.png); 4 sub-frames on the shakes
//     f42-f47  dead still, staring into the empty slot
//   S16b (S16-end.png = f27):
//     f0-f5    his left hand up and out to frame right, open for the catch; eyes toward the toss
//     f6       [catch] the battery (in flight since S18's toss, lib TOSS: one ballistic path, S18-end's battery -> his
//              palm) smacks into his palm: the hand recoils 0.12 along the flight and rings; 8 sub-frames f3-f7
//     f6-f15   he brings it to the tail, turning it onto the barrel's axis; eyes to the tail
//     f17-f23  [battery-jam f17] he jams it into the open slot along the axis (EASE.in), the hand behind it; from f23 it
//              is the flashlight's own cell (slot 'loaded'), standing out of the tail as in S16-end
//     f23-f27  his left hand goes to the tail's side, thumbing it (S16-end.png = f27 exactly)
//     f28      the push: the cell slides home (flush); f29 [battery-home, the click] the door snaps shut (2 frames, a small
//              bounce); f30-f35 held, ready
// LIGHT: the stills' (strip on its fingers off frame, the warm rim from the dusk window, a faint bounce), every level
//   along duskLevel() (S16a 0.72 -> 0.60, S16-end 0.35 at f27); the exposure is the stills' (2.19 / 1.58), fixed per lens.
async function animated({ W, H, params, renderer }) {
  const sg = segOf(params, 'S16'), ID = sg.id, isB = ID === 'S16b';
  const tag = isB ? 'end' : '';
  const scene = new THREE.Scene();
  const s = setupStateP3('S16', { beat: 'B15', t: isB ? 7.9 : 2.6 });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  const guest = makeGuest(scene, epTime(ID, 0));
  const tip = guestFingertip(guest, 'L', 1);
  const camPos = v3(CAMERA.pos);
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  const mp = v3(MILO_S16);
  const toC = camPos.clone().sub(mp).setY(0).normalize();
  const yaw = Math.atan2(toC.x, toC.z);
  milo.position.copy(mp); milo.rotation.set(0, yaw, 0); milo.updateMatrixWorld(true);
  const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), right = V(-Math.cos(yaw), 0, Math.sin(yaw));
  const head0 = mr.head.getWorldPosition(V(0, 0, 0));
  const fl = makeFlashlightP3(); scene.add(fl);
  fl.userData.setOn(0); fl.userData.setBatteryDoor(true); fl.userData.setSlot(false);
  { // the stills' local fix: the black hole and dark rim on the tail cap (hidden behind the door while it is shut)
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshBasicMaterial({ color: 0x030303 }));
    hole.position.z = -0.678; hole.rotation.y = Math.PI; fl.add(hole);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.15, 24), new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.6 }));
    rim.position.z = -0.677; rim.rotation.y = Math.PI; fl.add(rim);
  }
  const C = head0.clone().addScaledVector(fwd, 1.25).add(V(0, -0.75, 0)).addScaledVector(right, 0.1);
  const toCam = camPos.clone().sub(C).normalize();
  const axis = toCam.clone().negate().multiplyScalar(0.55).addScaledVector(right, 0.75).add(V(0, -0.35, 0)).normalize();
  fl.quaternion.setFromUnitVectors(V(0, 0, 1), axis);
  fl.position.copy(C.clone().addScaledVector(axis, 0.1)); fl.updateMatrixWorld(true);
  const tail0 = fl.localToWorld(V(0, 0, -0.66));
  const grip0 = fl.localToWorld(V(0, -0.12, 0.62));
  for (let it = 0; it < 5; it++) {
    const sh = mr.armR.getWorldPosition(V(0, 0, 0));
    const miss = sh.distanceTo(grip0) - 1.75;
    if (Math.abs(miss) < 0.02) break;
    milo.position.addScaledVector(grip0.clone().sub(sh).setY(0).normalize(), miss * 0.9); milo.updateMatrixWorld(true);
  }
  aimArm(milo, mr.armR, grip0);
  const base = milo.position.clone();
  const sh0 = mr.armR.getWorldPosition(V(0, 0, 0));
  const flQ0 = fl.quaternion.clone(), flP0 = fl.position.clone();
  const hlOf = (tail, end) => (end ? tail.clone().addScaledVector(axis, 0.1).addScaledVector(right, -0.75).add(V(0, -0.3, 0))
    : tail.clone().addScaledVector(right, -0.9).add(V(0, -0.65, 0)));
  aimArm(milo, mr.armL, hlOf(tail0, isB));
  milo.updateMatrixWorld(true);
  const mh = mr.head.getWorldPosition(V(0, 0, 0));
  const eye = mh.clone().add(V(0, 0.55, 0));
  const lookAt = (p) => { const r = faceDir(milo, p.clone().sub(eye)); return [r.pitch, r.yaw]; };
  const HEAD = { tail: lookAt(tail0), bulb: lookAt(fl.userData.bulbPos().clone().lerp(tail0, 0.5)), sw: lookAt(fl.localToWorld(V(0, 0.17, 0.25)).lerp(tail0, 0.65)), toss: lookAt(eye.clone().add(V(4, 0.9, 1.2))) };
  setFace(milo, FACE_VARIANTS.miloScared);
  milo.updateMatrixWorld(true);
  const camLook = tail0.clone().lerp(mh.clone().add(V(0, 0.55, 0)), 0.3);
  const camera = mkCam(W, H, camPos, camLook, CAMERA.fov);
  // ---- the moves: Qs = a turn about the shoulder (lift axis), Qw = a turn about the grip (wrist)
  const liftAxis = new THREE.Vector3().crossVectors(grip0.clone().sub(sh0), V(0, 1, 0)).normalize();
  { const q = new THREE.Quaternion().setFromAxisAngle(liftAxis, 0.1); if (grip0.clone().sub(sh0).applyQuaternion(q).y < grip0.clone().sub(sh0).y) liftAxis.negate(); } // + raises
  const wristAxis = new THREE.Vector3().crossVectors(axis, V(0, 1, 0)).normalize();   // + tips the tail up? (checked below)
  { const q = new THREE.Quaternion().setFromAxisAngle(wristAxis, 0.1); if (tail0.clone().sub(grip0).applyQuaternion(q).y < tail0.clone().sub(grip0).y) wristAxis.negate(); }
  const slideTab = fl.children.find((o) => o.isMesh && Math.abs(o.position.y - 0.17) < 0.01 && Math.abs(o.position.z - 0.25) < 0.01);
  const slideZ0 = slideTab ? slideTab.position.z : 0;
  const door = fl.userData.door, cell = fl.userData.cell, cellZ0 = cell.position.z;
  const qS = new THREE.Quaternion(), qW = new THREE.Quaternion(), qT = new THREE.Quaternion();
  const gripNow = V(), tailNow = V();
  function placeFlashlight(lift, wrist, dy) {
    qS.setFromAxisAngle(liftAxis, lift); qW.setFromAxisAngle(wristAxis, wrist);
    gripNow.copy(grip0).sub(sh0).applyQuaternion(qS).add(sh0); gripNow.y += dy;
    qT.copy(qS).multiply(qW);
    fl.quaternion.copy(qT).multiply(flQ0);
    fl.position.copy(flP0).sub(grip0).applyQuaternion(qT).add(gripNow);
    fl.updateMatrixWorld(true);
    tailNow.copy(fl.localToWorld(V(0, 0, -0.66)));
  }
  // ---- S16a keys
  const A = { click: 12, still: 33, door: 23, shake0: 20, shakeEnd: 42 };
  const shakeA = (t) => {   // the rattle: 5 Hz, 0 on f33; envelope up f20-f23, decaying to 0 by f42
    const f = t * FPS; if (f < A.shake0 || f > A.shakeEnd) return 0;
    const env = f < A.door ? remap(f, A.shake0, A.door) : Math.max(0, 1 - remap(f, A.door, A.shakeEnd)) ** 1.3;
    return 0.12 * env * Math.sin(2 * Math.PI * 5 * (t - F(A.still)));
  };
  const liftA = [[0, -0.4], [5, 0.04, 'out'], [8, 0, 'inOut']];
  const wristA = [[0, -0.12], [6, 0.02, 'out'], [9, 0, 'inOut'], [17, 0], [20, 0.14, 'inOut'], [23, -0.06, 'in'], [24, 0]];
  // eyes on the switch (his face stays in the lens), a quick dip toward the dead bulb after the click, then to the tail
  const headA = [[0, HEAD.sw], [12, HEAD.sw], [14, HEAD.bulb, 'out'], [16, HEAD.bulb], [18, HEAD.sw, 'inOut'], [22, HEAD.tail, 'inOut'], [48, HEAD.tail]];
  // ---- S16b keys
  const flyBat = makeBattery(); flyBat.visible = false; scene.add(flyBat);
  const catchAim = hlOf(tail0, true).clone().add(   // up beside his face, in frame (the toss streaks in from frame right)
    V(...(params.catchOff || [-0.3, 1.0, 1.4])));      // where he holds his left hand out for the catch
  const Bk = { catch: 6, toSlot: 15, jam: 17, loaded: 23, still: 27, push: 28, home: 29 };
  let catchPt = null, toss = null;
  const cellWorld = (z) => { const m = new THREE.Matrix4().compose(V(0, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V(1, 1, 1)); return m.premultiply(fl.matrixWorld); };
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), pa = V(), pb = V(), sc = V();
  const anchors = isB ? [F(Bk.still)] : [F(A.still)];
  function setState(tt) {
    const f = tt * FPS, fr = Math.round(f + 1e-6);
    poseGuest(guest, epTime(ID, tt));
    const dy = breathZ(tt, anchors, { amp: 0.026, period: 1.3 });
    milo.position.set(base.x, base.y + dy, base.z);
    milo.updateMatrixWorld(true);
    let lift = 0, wrist = 0;
    if (!isB) {
      lift = eased(liftA, tt);
      wrist = eased(wristA, tt) + shakeA(tt) + impactRing(tt, F(A.click) - 0.01, { amp: -0.035, freq: 8, decay: 0.07 });
      lift += 0.25 * shakeA(tt);   // in phase: 0 on f33 like the wrist
    } else {
      wrist = impactRing(tt, F(Bk.push) - 0.01, { amp: 0.025, freq: 9, decay: 0.05 }) + impactRing(tt, F(Bk.catch), { amp: -0.02, freq: 7, decay: 0.08 });
    }
    placeFlashlight(lift, wrist, dy);
    aimArm(milo, mr.armR, gripNow);
    // the slide switch: the dead click
    // (a momentary jab: the tab snaps 0.08 toward the head on f12 and springs back over f13-f14; both stills show it at rest)
    if (slideTab) slideTab.position.z = slideZ0 + (!isB && f >= A.click - 0.5 ? 0.08 * (1 - EASE.inOut(clamp01(remap(f, A.click + 1, A.click + 2.5)))) : 0);
    // the battery door + the cell
    if (!isB) {
      const k = f < A.door - 0.5 ? 0 : 1;
      const swingK = clamp01(remap(f, A.door - 0.5, A.door + 1.5));
      door.rotation.x = k ? 1.9 * EASE.out(swingK) + 0.25 * Math.sin(Math.PI * swingK) + 1.4 * shakeA(tt) : 0;
      cell.visible = false;
      aimArm(milo, mr.armL, hlOf(tailNow, false));
      mr.head.rotation.set(...eased(headA, tt).concat([0]), 'YXZ');
      mr.head.rotation.x += 0.05 * Math.exp(-Math.max(0, tt - F(A.click)) / 0.08) * (f >= A.click - 0.3 ? 1 : 0);
    } else {
      // the cell: outside until f23, then the flashlight's own (standing out as in S16-end), pushed home on f28
      const pushK = clamp01(remap(f, Bk.push - 0.6, Bk.push + 0.2));
      cell.visible = fr >= Bk.loaded;
      cell.position.z = lerp(cellZ0, -0.41, pushK);
      const shutK = clamp01(remap(f, Bk.home - 0.8, Bk.home + 0.4));
      door.rotation.x = 1.9 * (1 - EASE.in(shutK)) + (shutK >= 1 ? -0.06 * Math.exp(-(f - Bk.home - 0.4) / 1.2) * Math.cos((f - Bk.home - 0.4) * 1.6) : 0);
      // the left hand: out for the catch, the catch, to the tail, the jam, the thumb, the push
      const behindCell = (zc) => fl.localToWorld(V(0, 0, zc - 0.09)).add(V(0, -0.15, 0)).addScaledVector(right, -0.25);
      let hand;
      if (!toss) {   // the catch point (his palm with the arm aimed at catchAim) and the one flight from S18's toss
        aimArm(milo, mr.armL, catchAim); catchPt = mr.armL.localToWorld(V(0, -2.12, 0.12));
        toss = ballistic(V(...TOSS.A), TOSS.tA, catchPt, epTime('S16b', F(Bk.catch)), TOSS.g);
        if (catchPt.distanceTo(V(...TOSS.B)) > 0.01) console.error('WARN S16b: catch point ' + catchPt.toArray().map((x) => x.toFixed(3)) + ' != TOSS.B (update lib TOSS.B: S18 flies the same path)');
      }
      if (f <= Bk.catch) {
        const k = EASE.out(clamp01(remap(f, -3, 3)));
        hand = hlOf(tailNow, true).clone().lerp(catchAim, 0.6 + 0.4 * k);
        const rec = impactRing(tt, F(Bk.catch), { amp: 0.12, freq: 6, decay: 0.07 });
        if (rec) hand.addScaledVector(toss.vel(epTime(ID, F(Bk.catch))).normalize(), rec);
      } else if (f <= Bk.jam) {
        const k = EASE.inOut(clamp01(remap(f, Bk.catch, Bk.toSlot)));
        const rec = impactRing(tt, F(Bk.catch), { amp: 0.12, freq: 6, decay: 0.07 });
        hand = catchAim.clone().lerp(behindCell(-1.16), k);
        if (rec) hand.addScaledVector(toss.vel(epTime(ID, F(Bk.catch))).normalize(), rec);
      } else if (f <= Bk.loaded) {   // the jam: the hand drives the cell's back end down the axis (continuous with the carry)
        const k = EASE.in(clamp01(remap(f, Bk.jam, Bk.loaded)));
        hand = behindCell(lerp(-1.16, cellZ0, k));
      } else {
        const k = EASE.inOut(clamp01(remap(f, Bk.loaded, Bk.still)));
        hand = behindCell(cellZ0).lerp(hlOf(tailNow, true), k);
        const jab = Math.exp(-Math.max(0, f - Bk.push) / 1.5) * (f >= Bk.push - 0.6 ? clamp01(remap(f, Bk.push - 0.6, Bk.push)) : 0);
        if (jab) hand.addScaledVector(axis, 0.12 * jab);
      }
      aimArm(milo, mr.armL, hand);
      // the flying / carried battery (until it becomes the cell on f23)
      if (fr >= Bk.loaded) flyBat.visible = false;
      else {
        flyBat.visible = true;
        const ep = epTime(ID, tt);
        if (f < Bk.catch) {
          flyBat.position.copy(toss.at(ep));
          const v = toss.vel(ep).normalize();
          flyBat.quaternion.setFromUnitVectors(V(0, 1, 0), V(-v.z, 0.35, v.x).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 25 * (ep - TOSS.tA)));
        } else {
          const inHand = mr.armL.localToWorld(V(0, -2.12, 0.12));
          const qHand = mr.armL.getWorldQuaternion(qa).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2));
          if (f <= Bk.jam) {
            const k = EASE.inOut(clamp01(remap(f, Bk.catch + 2, Bk.toSlot)));
            cellWorld(-1.16).decompose(pb, qb, sc);
            flyBat.position.copy(inHand.lerp(pb, k)); flyBat.quaternion.copy(qHand).slerp(qb, k);
          } else {
            const k = EASE.in(clamp01(remap(f, Bk.jam, Bk.loaded)));
            cellWorld(lerp(-1.16, cellZ0, k)).decompose(pb, qb, sc);
            flyBat.position.copy(pb); flyBat.quaternion.copy(qb);
          }
        }
      }
      const hk = f < Bk.catch ? 0 : EASE.inOut(clamp01(remap(f, Bk.catch + 1, Bk.catch + 7)));
      mr.head.rotation.set(lerp(HEAD.toss[0], HEAD.tail[0], hk), lerp(HEAD.toss[1], HEAD.tail[1], hk), 0, 'YXZ');
    }
    milo.updateMatrixWorld(true);
  }
  setState(0);
  // ---- light (the stills'), every level along the dusk line
  const stripFrom = STRIP_FROM.clone();
  const lv0 = duskLevel(beatTime(ID, 0));
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: s.stripW, slide: s.stripSlide, from: stripFrom, intensity: 200, level: lv0 });
  const rim = new THREE.SpotLight(0xff9a62, 22 * lv0 / 0.55, 0, 0.45, 0.9, 1.2);
  rim.position.set(-11.6, 6.4, 3.4); rim.target.position.copy(tail0); scene.add(rim, rim.target);
  const bounce = new THREE.SpotLight(0xc8a08a, 10 * lv0 / 0.55, 0, 0.35, 0.9, 1.2);
  bounce.position.copy(tail0.clone().add(V(3.0, 2.2, 1.0))); bounce.target.position.copy(tail0.clone().lerp(mh, 0.4)); scene.add(bounce, bounce.target);
  light.finish();
  const EXP = DUSK_EXPOSURE[isB ? 'S16-end' : 'S16'];
  function perFrame(t, rnd) {
    const lv = duskLevel(beatTime(ID, t)), lk = lv / 0.55;
    light.fill.intensity = 0.3 * lv; rim.intensity = 22 * lk; bounce.intensity = 10 * lk;
    rnd.toneMappingExposure = EXP;
  }
  // (no 1-sub-frame frames mid-move: the frames on the stills' times blur like their neighbours)
  const subs = isB ? subsF([[0, 2, 3], [3, 7, 8], [8, 16, 3], [17, 23, 4], [24, 27, 3], [28, 30, 6]], 1)
    : subsF([[0, 7, 4], [11, 14, 3], [17, 41, 4]], 1);
  if (params.report) {
    const rows = [];
    for (let f = 0; f < sg.frames; f++) {
      setState(F(f));
      const g = minGap([...meshObbs(milo, (o) => o.name !== 'FACE'), ...meshObbs(fl)], meshObbs(guest));
      rows.push({ f, gap: +g.gap.toFixed(3), tail: pixels(camera, W, H, { tail: tailNow }).tail, bat: flyBat.visible ? pixels(camera, W, H, { b: flyBat.position }).b : null,
        hl: pixels(camera, W, H, { h: mr.armL.localToWorld(V(0, -1.9, 0)) }).h, door: +door.rotation.x.toFixed(2) });
    }
    if (params.catchOff) { setState(F(6)); rows.push({ catchPx: pixels(camera, W, H, { c: catchPt, hl: mr.armL.localToWorld(V(0, -1.9, 0)), sh: mr.armL.getWorldPosition(V()) }) }); }
    console.error('REPORT ' + JSON.stringify({ seg: ID, miloAt: base.toArray().map((x) => +x.toFixed(3)), catchPt: catchPt && catchPt.toArray().map((x) => +x.toFixed(3)),
      camLook: camLook.toArray().map((x) => +x.toFixed(3)), minGap: Math.min(...rows.map((r) => r.gap)), rows }));
    setState(0);
  }
  return animBake(renderer, scene, camera, W, H, { focus: () => tailNow, aperture: 0.001, exposure: EXP,
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 }, setState, subs, perFrame });
}
