// S16 (Part 3, B15 1.50-3.10 s and 7.00-8.20 s, two of the seven wordless action segments): the old flashlight in
// Milo's hands. A local three.js storyboard mockup (not AI output, not a final frame). (Story v3: S16a B15 1.9-4.0667,
// S16b 7.7-8.9; see step 4.)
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
// v3 FIX (VIDEO_RULES F1/C1): the lens pitched down LENS_PITCH degrees about its own right axis (C1's caption-clearing
// pitch, 1.5-3.5): the flashlight's tail and the empty slot ride up out of the caption band (y 1150-1270), his face stays
// in frame. The same pitch in both lenses (S16a, S16b) and in the stills.
export const LENS_PITCH = 3.5;
function pitchLook(pos, look, deg) {
  if (!deg) return look;
  const d = look.clone().sub(pos), right = new THREE.Vector3().crossVectors(d, V(0, 1, 0)).normalize();
  return pos.clone().add(d.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(right, -deg * Math.PI / 180)));
}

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
  const camLook = params.look ? v3(params.look) : pitchLook(camPos, tail.clone().lerp(mh.clone().add(V(0, 0.55, 0)), P(params, 'lookToFace', 0.3)), P(params, 'pitch', LENS_PITCH));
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
// Two segments of edit/timeline.json (story v3): S16a (episode f1659-f1723, 65 frames; B15 1.9-4.0667) and S16b
// (f1833-f1868, 36 frames; B15 7.7-8.9). (v2: S16a f1442-f1489, 48 f; S16b f1607-f1642, 36 f.) Local three.js toy-figure
// animation (not AI output). Still mode above is untouched (its FRAMES times are the v2 storyboard's).
// The staging is the stills' (the same solve: Milo slid until his straight right arm reaches the grip on the head end;
// the flashlight at C on `axis`, tail to the lens; the same lens, solved from the same tail and head: S16 and S16-end
// share it). The flashlight is RIGID IN HIS RIGHT HAND: every move is a turn of the arm about the shoulder (Qs) and of
// the wrist about the grip (Qw), so the grip never leaves the hand; the left hand is aimed every frame.
// THE MONSTER: poseGuest(guest, frame0 / 30 + t) every sub-frame (frozen, out of this lens: its hand is far off frame
// right, ~3 units in front of Milo). The strip stays on ITS fingertip (this pose's), off frame.
// ANIMATION PLAN (story v3, local frames, 30 fps):
//   S16a (S16.png = L21; 'The flashlight has no batteries.' runs under it):
//     L0-L2    the flashlight already up in frame, rising the last 0.012 into the click; eyes on the switch
//     L2       [flashlight-click] his hand jabs the slide (the black tab snaps 0.08 toward the head and springs back; the
//              flashlight dips and rings); the bulb stays DEAD (setOn 0); a glance at the dead bulb end (L2-L6)
//     L5-L8    anticipation: the tail tips up (0.14 rad); eyes go to the tail (L6-L10)
//     L8-L11   the first shake down; L11 [shake-empty, the empty rattle] the battery door flops open (0 -> 1.9 rad, a
//              2-frame swing with an overshoot that rings), showing the empty slot
//     L11-L30  the rattle: 5 Hz shakes about the grip (decaying), the door swinging with them; exactly 0 on L21 (S16.png)
//     L35-L42  [empty-slot, on 'batteries'] he tips the open tail toward the lens (0.34 of the way, a small overshoot),
//              the door ringing as it stops: the empty slot faces us on L42; held to the cut (S16-slot.png = L42)
//   S16b (S16-end.png = L22):
//     L-1-L2   the battery flies in from the top right on a 3-frame arc of lib TOSS's gravity (lib TOSS itself crosses
//              this lens sideways in under a frame), his left hand already up and open for it
//     L2       [catch] it smacks into his palm: the hand recoils along the flight and rings; 8 sub-frames on it
//     L2-L8    he brings it to the tail, turning it onto the barrel's axis; eyes to the tail
//     L9-L14   [battery-jam L9] he jams it into the open slot along the axis (EASE.in), the hand behind it; from L14 it is
//              the flashlight's own cell (slot 'loaded'), standing out of the tail (S16-end.png = L22, his thumb on it)
//     L23.8-L24 [battery-home L24, the click] the push: the cell slides home, flush
//     L25-L35  his left hand goes under the hanging battery door and starts to lift it (1.9 -> 1.78 rad by the cut):
//              the door is NOT shut before the cut (the snap is left unfinished: S05c's 'Too late.' follows)
// LIGHT: the stills' (strip on its fingers off frame, the warm rim from the dusk window, a faint bounce), every level
//   along duskLevel() (story v3: S16a 0.69 -> 0.56, S16-end 0.35 at L22); the exposure is the stills' (2.19 / 1.58), fixed per lens.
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
  const camLook = pitchLook(camPos, tail0.clone().lerp(mh.clone().add(V(0, 0.55, 0)), 0.3), P(params, 'pitch', LENS_PITCH));   // v3 FIX: LENS_PITCH
  const camera = mkCam(W, H, camPos, camLook, CAMERA.fov);
  // ---- the moves: Qs = a turn about the shoulder (lift axis), Qw = a turn about the grip (wrist)
  const liftAxis = new THREE.Vector3().crossVectors(grip0.clone().sub(sh0), V(0, 1, 0)).normalize();
  { const q = new THREE.Quaternion().setFromAxisAngle(liftAxis, 0.1); if (grip0.clone().sub(sh0).applyQuaternion(q).y < grip0.clone().sub(sh0).y) liftAxis.negate(); } // + raises
  const wristAxis = new THREE.Vector3().crossVectors(axis, V(0, 1, 0)).normalize();   // + tips the tail up? (checked below)
  { const q = new THREE.Quaternion().setFromAxisAngle(wristAxis, 0.1); if (tail0.clone().sub(grip0).applyQuaternion(q).y < tail0.clone().sub(grip0).y) wristAxis.negate(); }
  const slideTab = fl.children.find((o) => o.isMesh && Math.abs(o.position.y - 0.17) < 0.01 && Math.abs(o.position.z - 0.25) < 0.01);
  const slideZ0 = slideTab ? slideTab.position.z : 0;
  const door = fl.userData.door, cell = fl.userData.cell, cellZ0 = cell.position.z;
  const qS = new THREE.Quaternion(), qW = new THREE.Quaternion(), qT = new THREE.Quaternion(), qX = new THREE.Quaternion();
  const gripNow = V(), tailNow = V();
  // (v3) the show: a turn of the wrist about the grip (world space, applied last) that swings the open tail toward the
  // lens, so the empty slot faces us on 'batteries' (S16a): TIP_FULL turns the tail's direction onto the lens's; tip k of it
  const tailDir0 = tail0.clone().sub(grip0).normalize(), toLensFromTail = camPos.clone().sub(tail0).normalize();
  const TIP_FULL = new THREE.Quaternion().setFromUnitVectors(tailDir0, toLensFromTail), QI = new THREE.Quaternion();
  function placeFlashlight(lift, wrist, dy, tip = 0) {
    qS.setFromAxisAngle(liftAxis, lift); qW.setFromAxisAngle(wristAxis, wrist);
    gripNow.copy(grip0).sub(sh0).applyQuaternion(qS).add(sh0); gripNow.y += dy;
    qX.slerpQuaternions(QI, TIP_FULL, tip);
    qT.copy(qX).multiply(qS).multiply(qW);
    fl.quaternion.copy(qT).multiply(flQ0);
    fl.position.copy(flP0).sub(grip0).applyQuaternion(qT).add(gripNow);
    fl.updateMatrixWorld(true);
    tailNow.copy(fl.localToWorld(V(0, 0, -0.66)));
  }
  // ---- S16a keys
  // story v3: the click on f2 (the flashlight already up at the cut), the shake 2.25-2.90 (f8-f30, the door flops open
  // on f11, the rattle 0 on f21 = S16.png), dead still f30-f35, the tip of the empty slot to the lens f35-f42 (on
  // 'batteries', f42), held to the cut
  const A = { click: 2, still: 21, door: 11, shake0: 8, shakeEnd: 30, tip0: 35, tip: 42 };
  const TIP = P(params, 'tip', 0.22);   // how far the tail turns onto the lens (1 = end on): the slot faces us, the red barrel still reads
  // (v3 FIX: 0.34 -> 0.22 so the lifted slot ends right of his mouth, not over it: box x 441-641, y 876-1121 over L42-L64)
  const shakeA = (t) => {   // the rattle: 5 Hz, 0 on f21; envelope up f8-f11, decaying to 0 by f30
    const f = t * FPS; if (f < A.shake0 || f > A.shakeEnd) return 0;
    const env = f < A.door ? remap(f, A.shake0, A.door) : Math.max(0, 1 - remap(f, A.door, A.shakeEnd)) ** 1.3;
    return 0.12 * env * Math.sin(2 * Math.PI * 5 * (t - F(A.still)));
  };
  // v3 FIX (F1): with LENS_PITCH the tail rides up out of the caption band; HOLD_LIFT raises it a hair more for the
  // rattle (with the tail-up anticipation, L5-L8: the side-on open slot clears the band) and TIP_LIFT lifts the tip
  // toward the lens on 'batteries' further (was 0.07 / 0.06), so the empty slot sits under his chin, above the band
  const HOLD_LIFT = P(params, 'holdLift', 0.022), TIP_LIFT = P(params, 'tipLift', [0.092, 0.082]);
  const liftA = [[0, -0.05], [2, 0.012, 'out'], [5, 0, 'inOut'], [8, HOLD_LIFT, 'inOut'], [A.tip0, HOLD_LIFT], [A.tip - 1, TIP_LIFT[0], 'inOut'], [A.tip + 3, TIP_LIFT[1], 'inOut']];   // (v3: a lift toward the lens with the tip)
  const wristA = [[0, -0.03], [2, 0, 'out'], [5, 0], [8, 0.14, 'inOut'], [11, -0.06, 'in'], [12, 0]];
  const tipA = [[A.tip0, 0], [A.tip - 1, TIP * 1.06, 'inOut'], [A.tip + 2, TIP, 'inOut']];
  // eyes on the switch (his face stays in the lens), a quick dip toward the dead bulb after the click, then to the tail
  const headA = [[0, HEAD.sw], [2, HEAD.sw], [4, HEAD.bulb, 'out'], [6, HEAD.bulb], [10, HEAD.tail, 'inOut'], [65, HEAD.tail]];
  // ---- S16b keys
  const flyBat = makeBattery(); flyBat.visible = false; scene.add(flyBat);
  const catchAim = hlOf(tail0, true).clone().add(   // up beside his face, in frame (the toss streaks in from the top, moving right)
    V(...(params.catchOff || [-0.3, 1.0, 1.4])));      // where he holds his left hand out for the catch
  // story v3: the catch on f2 (the battery flies in f0-f2), to the slot f2-f8, the jam f9-f14, the thumb on the tail by
  // f22 (S16-end.png), the push: flush ON f24 (battery-home, the click); the door is NOT snapped shut before the cut:
  // his left hand goes to it (f24-f28) and starts swinging it up (f28-f35, still open and moving at the cut), so the
  // flashlight is not ready when the strip leaves its fingers ('Too late.', S05c)
  const Bk = { catch: 2, toSlot: 8, jam: 9, loaded: 14, still: 22, push: 23.8, home: 24, toDoor: 28, cut: 35 };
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
    placeFlashlight(lift, wrist, dy, isB ? 0 : eased(tipA, tt));
    aimArm(milo, mr.armR, gripNow);
    // the slide switch: the dead click
    // (a momentary jab: the tab snaps 0.08 toward the head on f12 and springs back over f13-f14; both stills show it at rest)
    if (slideTab) slideTab.position.z = slideZ0 + (!isB && f >= A.click - 0.5 ? 0.08 * (1 - EASE.inOut(clamp01(remap(f, A.click + 1, A.click + 2.5)))) : 0);
    // the battery door + the cell
    if (!isB) {
      const k = f < A.door - 0.5 ? 0 : 1;
      const swingK = clamp01(remap(f, A.door - 0.5, A.door + 1.5));
      door.rotation.x = k ? 1.9 * EASE.out(swingK) + 0.25 * Math.sin(Math.PI * swingK) + 1.4 * shakeA(tt) + impactRing(tt, F(A.tip - 1), { amp: 0.1, freq: 2.5, decay: 0.18 }) : 0;
      cell.visible = false;
      aimArm(milo, mr.armL, hlOf(tailNow, false));
      mr.head.rotation.set(...eased(headA, tt).concat([0]), 'YXZ');
      mr.head.rotation.x += 0.05 * Math.exp(-Math.max(0, tt - F(A.click)) / 0.08) * (f >= A.click - 0.3 ? 1 : 0);
    } else {
      // the cell: outside until f23, then the flashlight's own (standing out as in S16-end), pushed home on f28
      const pushK = clamp01(remap(f, Bk.push - 0.6, Bk.push + 0.2));
      cell.visible = fr >= Bk.loaded;
      cell.position.z = lerp(cellZ0, -0.41, pushK);
      // (v3) the door: still hanging open (1.9, as S16a left it; it jiggles with the catch and the push); from f28 his hand
      // lifts it (1.9 -> 1.72 by the cut, still moving): about to snap it shut when we cut. (It never swings past 1.7: below
      // that the hinged plate would cut into the barrel.)
      door.rotation.x = 1.9 + impactRing(tt, F(Bk.catch), { amp: 0.06, freq: 3, decay: 0.12 }) + impactRing(tt, F(Bk.home), { amp: 0.05, freq: 3.5, decay: 0.1 })
        - 0.2 * EASE.smooth(clamp01(remap(f, Bk.toDoor + 2, Bk.cut + 4)));
      // the left hand: out for the catch, the catch, to the tail, the jam, the thumb, the push
      const behindCell = (zc) => fl.localToWorld(V(0, 0, zc - 0.09)).add(V(0, -0.15, 0)).addScaledVector(right, -0.25);
      let hand;
      if (!toss) {   // the catch point (his palm with the arm aimed at catchAim) and the one flight from S18's toss
        aimArm(milo, mr.armL, catchAim); catchPt = mr.armL.localToWorld(V(0, -2.12, 0.12));
        // (v3) the lob from S18 (lib TOSS) is 0.66 s long and crosses this lens sideways in under a frame (his hand is at
        // the frame's right edge), so S16b flies it in on its own short arc: 3 frames (L-1 -> the catch on L2), from just
        // past the frame's top-right corner, down into his palm at the throw's speed (~17 units/s): it is seen flying in
        // on L0-L2. (S18 flies the lib TOSS out of its own lens; the two never share a frame.)
        camera.updateMatrixWorld(true);
        const cR = V(1, 0, 0).transformDirection(camera.matrixWorld), cU = V(0, 1, 0).transformDirection(camera.matrixWorld), cF = V(0, 0, -1).transformDirection(camera.matrixWorld);
        // (v3 FIX, screen direction: S18 throws it toward frame right, so it enters here moving right too: from just
        //  over the top edge, left of his hand (was [0.12, 1.6, 0.25]: in from the top-right corner, drifting left))
        const ARC = params.arc || [-0.45, 1.6, 0.25];
        const pIn = catchPt.clone().addScaledVector(cR, ARC[0]).addScaledVector(cU, ARC[1]).addScaledVector(cF, ARC[2]);
        toss = ballistic(pIn, epTime('S16b', F(Bk.catch - 3)), catchPt, epTime('S16b', F(Bk.catch)), TOSS.g);
        if (catchPt.distanceTo(V(...TOSS.B)) > 0.01) console.error('WARN S16b: catch point ' + catchPt.toArray().map((x) => x.toFixed(3)) + ' != TOSS.B (update lib TOSS.B: S18 flies the same path)');
      }
      if (f <= Bk.catch) {
        const k = EASE.out(clamp01(remap(f, -4, Bk.catch)));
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
        // (v3) then his hand drops under the hanging door (f25-f30: down past the tail's side, never across it, so the
        // flush cell stays in view; in the lens the door hangs straight below the tail) and starts lifting it as we cut
        const kd = EASE.inOut(clamp01(remap(f, Bk.home + 1, Bk.toDoor + 2)));
        if (kd > 0) {
          camera.updateMatrixWorld(true);
          const th = door.rotation.x, edge = fl.localToWorld(V(0, -0.16 + 0.31 * Math.cos(th), -0.66 + 0.31 * Math.sin(th)));
          hand.lerp(edge.addScaledVector(V(0, 1, 0).transformDirection(camera.matrixWorld), -(params.underDoor ?? 0.3)), kd);
        }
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
      // (v3 FIX: the look from the catch down to the tail was a 6-frame cubic ease, about 60 deg in 2 frames at its peak,
      //  stepped copies of his eyes on L6: now a smoothstep over L2-L13, at most about 8 deg a frame, following the cell down)
      const hk = f < Bk.catch ? 0 : EASE.smooth(clamp01(remap(f, Bk.catch, Bk.catch + 11)));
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
  // (no 1-sub-frame frames mid-move: the frames on the stills' times blur like their neighbours; S16b: 24 on the
  //  battery's flight in, L0-L1, so its streak is smooth, not stepped copies; the catch L2 crisp, the contact frame:
  //  the battery stops dead in his palm on it)
  const subs = isB ? subsF([[0, 1, 24], [2, 2, 1], [3, 4, 8], [5, 8, 3], [9, 14, 4], [15, 22, 3], [23, 25, 6], [26, 35, 3]], 1)
    : subsF([[0, 5, 3], [6, 31, 4], [34, 46, 3]], 1);
  if (params.report) {
    const rows = [];
    for (let f = 0; f < sg.frames; f++) {
      setState(F(f));
      const g = minGap([...meshObbs(milo, (o) => o.name !== 'FACE'), ...meshObbs(fl)], meshObbs(guest));
      rows.push({ f, gap: +g.gap.toFixed(3), tail: pixels(camera, W, H, { tail: tailNow }).tail, bat: flyBat.visible ? pixels(camera, W, H, { b: flyBat.position }).b : null,
        hl: pixels(camera, W, H, { h: mr.armL.localToWorld(V(0, -1.9, 0)) }).h, door: +door.rotation.x.toFixed(2),
        doorEdge: pixels(camera, W, H, { e: fl.localToWorld(V(0, -0.16 + 0.31 * Math.cos(door.rotation.x), -0.66 + 0.31 * Math.sin(door.rotation.x))) }).e });
    }
    if (params.catchOff) { setState(F(6)); rows.push({ catchPx: pixels(camera, W, H, { c: catchPt, hl: mr.armL.localToWorld(V(0, -1.9, 0)), sh: mr.armL.getWorldPosition(V()) }) }); }
    console.error('REPORT ' + JSON.stringify({ seg: ID, miloAt: base.toArray().map((x) => +x.toFixed(3)), catchPt: catchPt && catchPt.toArray().map((x) => +x.toFixed(3)),
      camLook: camLook.toArray().map((x) => +x.toFixed(3)), minGap: Math.min(...rows.map((r) => r.gap)), rows }));
    setState(0);
  }
  return animBake(renderer, scene, camera, W, H, { focus: () => tailNow, aperture: 0.001, exposure: EXP,
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 }, setState, subs, perFrame });
}
