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
