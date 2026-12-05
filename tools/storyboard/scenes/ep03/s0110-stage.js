// Shared staging for Part 3 setups S01-S10 (the Milo's-doorway shots and the living room, B01-B09 + B13, B15, B16).
// Local three.js storyboard mockups (not AI output, not final frames). Imported read-only by scenes/ep03/S01..S10.js.
// It reproduces REF-P3.js's 'milo-dark' / 'milo-dawn' staging exactly (the same numbers, the same order of solves), so
// the monster's body, its frozen reach and Brody's spot are one pose in 3D across S02, S04, S05, S07, S08, S09, S10 and
// match the REF stills (and S11, S13, S15 if they stage it the same way):
//   - the monster (makeGuestP3): doorwayPose in Milo's doorway, hips 1.0, knees 0.32, head 0.25, u 0, feet on the
//     threshold (never past it), head and shoulders out under the door head into the room;
//   - its RIGHT arm (hinge side, by the fridge) hangs forward and in; its LEFT hand grips the latch-side casing
//     (gripFrame v 5.0, edge 0.18; curlK 0 = fingers back across the casing, 1 = curled round its edge);
//   - Brody stands along (-0.3, 0, 1) from its left shoulder, 6.68 from it (REF placeAlong): about (-6.58, 0, 6.0),
//     facing it (yaw PI + 0.12);
//   - the head turns to Brody's head (+0.3 up) with Brody in his B07 pose (arms open, look 0.42), in EVERY beat, so its
//     head never moves (it moves only in the dark, and then only its fingers);
//   - the frozen reach (B07-B13, B15) = reachWithGap against REF's profile check camera, solved once with Brody in his
//     B07 pose, then pulled back until it also clears him by 55 px in S08's lens (S08_CAM; REF's solve overlaps his
//     beanie there): one reach for every setup; the creep (B04-B06) = a slow positional path from the grip (curl 1)
//     to that frozen reach, s.creep.
// Nothing here changes lib/ep03-set.js or figures.js.
import * as THREE from 'three';
import {
  makeApartmentP3, lightState, makeGuestP3, doorwayPose, doorwayCheck, gripFrame, reachWithGap, guestLookAt, guestPointsP3,
  captureArmPose, blendArmPose, makeBrodyP3, brodyHug, brodyHeadPoints, DOORS, doorPt, V, curlGuestFingers, guestFingertip,
  clearance3D, screenGapPx, reachArm,
} from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';

export const P = (params, k, d) => (params[k] !== undefined ? params[k] : d);
export const v3 = (a) => (Array.isArray(a) ? V(...a) : a);
export { V, pixels, shotBake, doorPt, DOORS, guestPointsP3, guestFingertip, clearance3D, screenGapPx, doorwayCheck };

export function mkCam(W, H, pos, look, fov, { shift = 0 } = {}) {
  const c = new THREE.PerspectiveCamera(fov, W / H, 0.05, 120);
  c.position.copy(v3(pos)); c.lookAt(v3(look));
  if (shift) c.setViewOffset(W, H, 0, shift * H, W, H);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return c;
}

// REF placeAlong: a figure's head centre `dist` from S along the horizontal direction dir.
export function placeAlong(fig, S, dir, dist, yaw) {
  const d = dir.clone().setY(0).normalize();
  fig.rotation.set(0, yaw, 0); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true);
  const hc = fig.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const dy = hc.y - S.y, horiz = Math.sqrt(Math.max(0.01, dist * dist - dy * dy));
  const want = S.clone().addScaledVector(d, horiz);
  fig.position.set(want.x - hc.x, 0, want.z - hc.z); fig.updateMatrixWorld(true);
  return fig;
}

// REF's numbers (REF-P3.js 'milo-dawn' defaults)
export const MILO_DOOR_POSE = { hips: 1.0, knees: 0.32, head: 0.25, yaw: 0, u: 0, slide: 0, armFwd: 0.12, armIn: 0.16 };
const ARM_R = { x: -0.3, z: 0.15, elbow: 0.3 };
const BDIR = V(-0.3, 0, 1), BDIST = 5.9 + 0.78, BYAW = Math.PI + 0.12;
const GRIP = { v: 5.0, edge: 0.18, to: [0.35, 0.5, 0.6, 0.6] };
const REACH = { curl: [[0.12, 0.2, 0.26, 0.32], [0.1, 0.18, 0.24, 0.3], [0.14, 0.22, 0.28, 0.34]], spread: 0.12, wrist: [-0.15, 0, 0], pole: V(1, 0.4, 0).normalize(), palm: V(0, -1, 0) };
export const REACH_LIFT = 0.1;
export const checkCam = (W, H, bc) => mkCam(W, H, bc.clone().add(V(4.6, 0.35, -1.0)), bc.clone().add(V(0, 0.05, -0.75)), 40);
// S08 (the reveal) sees the reach from behind Brody's right shoulder, high: REF's profile solve leaves its fingertips
// overlapping his beanie there (-15 px), so the frozen reach is pulled back until it ALSO clears him by 55 px in S08.
export const S08_CAM = { pos: [-3.6, 9.3, 9.8], target: [-7.0, 3.45, 1.0], fov: 70 };

// Build the monster in Milo's doorway + Brody on his spot (B07 pose). Returns everything a shot needs; the arm is left
// in the pose `armPose` asks for: 'grip' (curl k), 'creep' (k = s.creep), 'reach'.
export function stageMiloDoor(scene, { W: _W, H: _H, withBrody = true, reachS08 = true, s08Cam = S08_CAM, lift = REACH_LIFT }) {
  const W = 1080, H = 1920;                       // the solves run at 1080x1920 whatever the render size (one pose)
  const guest = makeGuestP3(); scene.add(guest);
  const D = DOORS.milo;
  doorwayPose(guest, D, MILO_DOOR_POSE);
  const r = guest.userData.rig;
  r.armR.rotation.set(-MILO_DOOR_POSE.hips + ARM_R.x, 0, ARM_R.z); if (r.armR.userData.elbow) r.armR.userData.elbow.rotation.set(ARM_R.elbow, 0, 0);
  curlGuestFingers(guest, 'R', [[0.1, 0.3, 0.42, 0.5], [0.08, 0.28, 0.4, 0.48], [0.12, 0.32, 0.44, 0.52]], { spread: 0.1 });
  guest.updateMatrixWorld(true);
  const brody = makeBrodyP3({ sandals: true });
  if (withBrody) scene.add(brody);
  const shL = r.armL.getWorldPosition(V(0, 0, 0));
  placeAlong(brody, shL, BDIR, BDIST, BYAW);
  const spot = brody.position.clone();
  brodyHug(brody, 1, { look: 0.42 });           // the B07 pose: the frozen reach and the head turn are solved against it
  const bh = brodyHeadPoints(brody);
  guestLookAt(guest, bh.centre.clone().add(V(0, 0.3, 0)), { maxYaw: 0.5 });
  const grip0 = gripFrame(guest, 'L', D, { v: GRIP.v, k: 1, edge: GRIP.edge, to: GRIP.to }); // .knuckle: REF 'hand-dark' frames on it
  const A = captureArmPose(guest, 'L');
  const tipA = guestFingertip(guest, 'L', 1);     // the middle fingertip curled round the casing (the creep's start)
  const dir = shL.clone().sub(bh.centre).normalize();
  const rgRef = reachWithGap(guest, 'L', brody, { camera: checkCam(W, H, bh.centre), W, H, dir, lift, min3D: 0.1, minPx: 55, reach: REACH });
  const s08 = mkCam(W, H, s08Cam.pos, s08Cam.target, s08Cam.fov);
  let rg = rgRef;
  if (reachS08) {
    const rg8 = reachWithGap(guest, 'L', brody, { camera: s08, W, H, dir, lift, min3D: 0.1, minPx: 55, reach: REACH });
    rg = rg8.delta > rgRef.delta ? rg8 : rgRef;
    if (rg === rgRef) reachWithGap(guest, 'L', brody, { camera: checkCam(W, H, bh.centre), W, H, dir, lift, min3D: 0.1, minPx: 55, reach: REACH });
  }
  const B = captureArmPose(guest, 'L');
  const tipB = rg.target.clone();
  // REVIEW: no upward lift (the hand crept up and over before): it peels off the casing and travels level toward him
  const creepPoint = (k) => tipA.clone().lerp(tipB, k).add(V(0, 0, 0.5 * Math.min(1, k / 0.1) * (1 - k)));
  rg.profilePx = screenGapPx(checkCam(W, H, bh.centre), W, H, guest, 'L', brody); rg.s08Px = screenGapPx(s08, W, H, guest, 'L', brody); rg.refDelta = rgRef.delta;
  const st = {
    guest, brody, D, A, B, rg, shL, spot, bh, r, tipA, tipB, creepPoint, grip0,
    // the left arm: 'grip' with curl k (0 = fingers back across the casing, 1 = curled round its edge), 'creep' k, 'reach'
    arm(mode, k = 1, gripOpts = {}) {
      if (mode === 'grip') gripFrame(guest, 'L', D, { v: GRIP.v, k, edge: GRIP.edge, to: GRIP.to, ...gripOpts });
      else if (mode === 'creep') {
        // THE CREEP (B04-B06, dark only): a slow positional path, not lib's joint-angle blend (that swings the hand down
        // past the knee on its way, never toward his face). The middle fingertip lifts off the casing and travels in a
        // shallow arc toward his face, ending exactly on the frozen reach (k 1 = B).
        if (k <= 0) gripFrame(guest, 'L', D, { v: GRIP.v, k: 1, edge: GRIP.edge, to: GRIP.to, ...gripOpts });
        else if (k >= 1) blendArmPose(guest, 'L', A, B, 1);
        else reachArm(guest, 'L', creepPoint(k), { ...REACH, maxElbow: 2.6 });
      }
      else blendArmPose(guest, 'L', A, B, 1);
      guest.updateMatrixWorld(true);
    },
    // Brody back on his spot in a beat pose: hug k (0 arms down .. 1 open), look (head tipped back, rad)
    brodyPose({ hug = 1, look = 0.42 } = {}) {
      brody.rotation.set(0, BYAW, 0); brody.position.copy(spot);
      const rb = brody.userData.rig; rb.body.rotation.set(0, 0, 0); rb.body.position.set(0, 0, 0);
      rb.legL.rotation.set(0, 0, 0); rb.legR.rotation.set(0, 0, 0);
      brodyHug(brody, hug, { look });
      if (hug <= 0) { rb.armR.rotation.set(0.05, 0, -0.08); rb.armL.rotation.set(0.05, 0, 0.08); }
      brody.updateMatrixWorld(true);
      return brodyHeadPoints(brody);
    },
  };
  return st;
}

// Point a figure's limb (arm or leg pivot: its rest direction is local -y) at a world point: the limb's straight axis
// runs from its pivot toward the target (it does not bend: the standard figures have one-piece limbs). Returns the
// distance from the pivot to the target (an arm's hand centre sits ~1.9 from its shoulder).
export function aimLimb(fig, limb, target) {
  fig.updateMatrixWorld(true);
  const piv = limb.getWorldPosition(V(0, 0, 0));
  const parentQ = limb.parent.getWorldQuaternion(new THREE.Quaternion());
  const d = target.clone().sub(piv); const dist = d.length();
  const dl = d.normalize().applyQuaternion(parentQ.invert());
  limb.quaternion.setFromUnitVectors(V(0, -1, 0), dl);
  fig.updateMatrixWorld(true);
  return dist;
}

// The light per beat state (one key; see lib/ep03-set.js LIGHT STATES).
export function light(renderer, scene, apt, name, opts) { return lightState(renderer, scene, apt, name, opts); }

// One still: the standard bake (REF-P3's settings).
export function bake(renderer, scene, camera, W, H, { focus = null, ap = 0.0004, exposure = 1.2, bloom = { strength: 0.3, radius: 0.5, threshold: 0.92 }, post = { grain: 0.05, vignette: 0.45 } } = {}) {
  return shotBake(renderer, scene, camera, W, H, { focus, aperture: ap, exposure, bloom, post });
}

export { makeApartmentP3 };
