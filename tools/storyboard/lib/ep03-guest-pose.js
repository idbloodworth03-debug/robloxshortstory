// Part 3 ('It Looks Back', story v3), step 4: THE MONSTER'S POSE over the whole episode. The ONE shared source: every
// animated shot poses the monster through this file, nobody poses it by hand. (Local three.js toy-block figures.)
//
// USE (in a scene module's update(t, info)):
//   const epT = SEG_FRAME0 / 30 + t;            // SEG_FRAME0: the segment's frame0 in edit/timeline.json
//   poseGuest(guest, epT);                       // guest: any makeGuestP3() guest (stageMiloDoor's / stageS19's / makeGuest())
// poseGuest() sets every joint of the guest (root, legs, body, arms, wrists, fingers, neck, head) from the table below
// and the head peephole's lid (blinkAt); call it every frame, including motion-blur sub-frames (epT +- 0.25 frame).
// It never touches materials or the light look (headPeepholeLook keeps working: it reads the lid's visibility).
//
// THE MONSTER RULE (bible section 6, rule 6, locked) and how this file keeps it, in EPISODE FRAMES (30 fps; the numbers
// come from edit/timeline.json, which src/timeline.py builds from the measured voice track; the self-test checks them):
//   f0-f17      Milo's door, the dark: the left hand on the latch-side casing, fingers back across it (curl 0, S02.png)
//   f18-f27     THE CURL (B01 0.60-0.90 s, smoothstep): the fingers wrap round the casing (curl 1 at f27, S02-end.png)
//   f27-f229    held curled (S02-b03, S04); f229 = B04's first frame (S05.png)
//   f229-f600   THE CREEP (B04 0.0 -> B07 0.0, the dark): the hand peels off the casing and creeps along ONE smooth path
//               (creepPoint) toward Brody's face, k 0 -> 1 on a monotone schedule (CREEP_KNOTS), ending at f600.5 exactly
//               on the frozen reach of the approved S08 reveal with zero speed. Seen: S05a (k 0 -> 0.15, S05-end at k
//               0.15), S07 (k ~0.2), S05b (k 0.235 -> 0.30); the rest (k 0.30 -> 1, f499-f600) is off screen (S06's window
//               lens never sees Milo's doorway).
//   f601-f1903  FROZEN: the S08 reveal pose, the SAME numbers every frame (B07's light frame to B15's black: S08, S09,
//               S10, S11, S12 (POV), S13, S10b, S05d (v3: the B14 sunset), S15, S16-S18 where seen, S05c). Only the
//               peephole lid moves, twice (BLINKS: f1038 in S12, f1286 in S10b on 'anywhere').
//   f1904-f1933 B15's black (edit-made): not on screen. It changes doors here (and only here).
//   f1934-f2600 FROZEN in Brody's doorway: the S19 pose (unseen in B16's beam on Milo's empty doorway, seen from B17's
//               first frame, f2048, to the freeze).
// STORY v3 (creator-approved, the second half re-timed to 86.67 s): only the frame table moved (black, Brody's door, the
// 'anywhere' blink, EPISODE_FRAMES); every pose of f0-f1072 (B01-B12, the finished clips, incl. the S12 blink f1038-f1043)
// is unchanged (the v3 self-test compares every frame and sub-frame with the v2 module). v2's table: black [1673, 1703],
// brody 1703, blinks [1038, 1240], 2235 frames.
// Arms, torso, head and feet never move otherwise: in Milo's doorway only the LEFT arm (curl + creep) changes between
// f0 and f600; the feet stay on the threshold (doorwayPose). It never touches anyone: the frozen reach keeps the gap
// reachWithGap solved (55 px in REF's profile check and in S08's lens, >= 0.1 in 3D).
//
// The two solves are copies of the approved step-3 staging, the same numbers in the same order:
//   Milo's door  = scenes/ep03/s0110-stage.js stageMiloDoor (MILO_DOOR_POSE, the grip, Brody's B07 spot and pose, the
//                  reach solved against REF's check camera and S08's lens) -> S02, S04, S05, S07, S08, S09, S10 match it
//                  exactly. S11-S18 were staged with S11-S20-lib.js frozenMiloGuest (REF's profile solve only): its left
//                  hand sits up to 0.27 off this one (fingertips; 0.40 at a sleeve corner). THE S08 REVEAL WINS: those
//                  shots now use this pose (see the self-test's reconciliation table).
//   Brody's door = scenes/ep03/S19.js stageS19 with S19's defaults (GUEST_POSE, ARM_R, GUEST_LOOK, TIP_FROM_TOP, ARM_POLE,
//                  ARM_PALM; Brody at BRODY_SPOT, hands over his mouth): S19, S19-b18, S19-end.
// A runtime guard compares the solves with the stored fingertips (SOLVED_TIPS) and throws if a lib change moved them.
import * as THREE from 'three';
import {
  makeGuestP3, doorwayPose, gripFrame, reachWithGap, reachArm, guestLookAt, guestPointsP3, captureArmPose, blendArmPose,
  makeBrodyP3, brodyHug, brodyHeadPoints, brodyHandsOverMouth, standAt, curlGuestFingers, guestFingertip, DOORS, V,
} from './ep03-set.js';
import { EASE, remap } from './anim-g4.js';

// ------------------------------------------------------------------------------------------------ the frame table
export const FPS = 30;
export const EPISODE_FRAMES = 2601;   // ceil(86.67 * 30), story v3 (v2: 2235)
/** The episode frame of an episode time (round half up; motion-blur sub-frames stay on their frame). */
export const frameOf = (epT) => Math.floor(epT * FPS + 0.5 + 1e-6);
/** Episode time of a segment-local time: frame0 from edit/timeline.json. */
export const epTime = (frame0, localT) => frame0 / FPS + localT;
export const FRAMES = {
  curl: [18, 27],            // B01 0.60-0.90 s: the curl 0 -> 1
  creep: [229, 600.5],       // B04's first frame -> half a frame before B07's light frame
  frozen: 601,               // B07's first frame (20.0333 s): the light lands, the S08 pose from here
  black: [1904, 1934],       // B15 10.05-11.05 s (63.467-64.467 s): the edit's black (it changes doors)
  brody: 1934,               // B16's first frame (64.467 s): Brody's doorway from here
  blinks: [1038, 1286],      // the onset frames of 'blinks' (B11, 34.600 s) and 'anywhere' (B13, 42.850 s)
};
/** The lid per frame of a blink (1 = open): 6 frames, closing, shut 2 frames, opening. setOpen(k) shows the 3D lid
 * while k < 0.5 (all 6 frames); S12's 2D POV lid covers (1 - k) of the glass (55% on the first frame = S12-blink). */
export const LID = [0.45, 0.1, 0, 0, 0.1, 0.45];
// THE CREEP SCHEDULE: [episode frame, k]; monotone cubic (PCHIP, zero slope at both ends) through these knots.
//   B04 (S05a, f229-f310): timed by the fingertip's arc length and the arm's joint rotation, half each, after a 0.9 s
//   ease-in, so neither bursts (the peel turns the arm a lot while the tip moves little, then the reverse): the tip at
//   most 0.047 units a frame, a joint at most 0.10 rad a frame; k 0.15 at f311 (S05-end at f310 = k 0.148). f318 keeps
//   that pace through the cut; B05 is off screen (it slows down there).
//   f406 B06 0.0 k 0.2 (S07, its fingers at the frame edge) | f454 S05b f0 k 0.235 | f499 S05b's end k 0.30 ('an inch
//   closer': 0.6 units in 1.5 s) | f600.5 k 1 (off screen from f499: S06b/S06c never see Milo's doorway)
export const CREEP_KNOTS = [[229, 0], [236, 0.0012], [243, 0.0097], [250, 0.0272], [257, 0.05], [264, 0.0684], [272, 0.0845],
  [280, 0.096], [288, 0.1066], [296, 0.1176], [304, 0.1306], [311, 0.15], [318, 0.1694], [406, 0.2], [454, 0.235], [499, 0.3], [600.5, 1]];

// ------------------------------------------------------------------------------------------------ step-3 numbers
// Milo's door (s0110-stage.js; REF-P3 'milo-dawn')
export const MILO_DOOR_POSE = { hips: 1.0, knees: 0.32, head: 0.25, yaw: 0, u: 0, slide: 0, armFwd: 0.12, armIn: 0.16 };
const ARM_R = { x: -0.3, z: 0.15, elbow: 0.3 };
const CURL_R = [[0.1, 0.3, 0.42, 0.5], [0.08, 0.28, 0.4, 0.48], [0.12, 0.32, 0.44, 0.52]];
const BDIR = V(-0.3, 0, 1), BDIST = 5.9 + 0.78, BYAW = Math.PI + 0.12;
const GRIP = { v: 5.0, edge: 0.18, to: [0.35, 0.5, 0.6, 0.6] };
const CURL_FROM = [-0.3, -0.12, 0.05, 0.05];   // S02: the curl starts lifted off the casing and splayed (spread 0.14)
const REACH = { curl: [[0.12, 0.2, 0.26, 0.32], [0.1, 0.18, 0.24, 0.3], [0.14, 0.22, 0.28, 0.34]], spread: 0.12, wrist: [-0.15, 0, 0], pole: V(1, 0.4, 0).normalize(), palm: V(0, -1, 0) };
const REACH_LIFT = 0.1;
const S08_CAM = { pos: [-3.6, 9.3, 9.8], target: [-7.0, 3.45, 1.0], fov: 70 };
// Brody's door (S19.js)
// FIX PHASE (step-4 review, sync must_fix 1): on screen its left sleeve sat on Brody's beanie (no gap at phone size) from
// B17 to the freeze: its left shoulder is almost in line with his head from S19's lens, so no arm pose could clear it.
// Restaged with small moves (S19.js also lowers the wide 0.7, opens it 44 -> 50 degrees and pans it a hair left): it
// stands 0.55 further toward the hinge in its doorway (u -0.05 -> -0.6), Brody 0.22 further toward the latch side
// (z 8.4 -> 8.62), and the fingertip target sits 0.04 lower and 0.18 further toward the latch side (tipFromTop
// [0.55, 0.7, 0.12] -> [0.55, 0.66, 0.3]), so its sleeve clears his beanie and its fingers clear his head by >= 20 px at
// 1080 in every S19 frame, and fix 5's shadow gap still closes. (Its right arm and right leg now dip into the hinge-side
// casing/leaf volumes: hidden behind its own body and the couch from S19's lens; S08b never sees this doorway's monster.)
export const S19_GUEST_POSE = { hips: 1.1, knees: 0.45, head: 0.3, yaw: 0.0, u: -0.6, armFwd: 0.05, armIn: 0.1 };
const S19 = { armR: [0.62, -0.3, 0.35], pole: [0, 0, -1], palm: [0, -1, 0], tipFromTop: [0.55, 0.66, 0.3], look: [-3, 4.5, 9],
  brodySpot: [5.6, 0, 8.62], brodyYaw: -Math.PI / 2 + 0.15,
  curlR: [[0.2, 0.35, 0.45, 0.5], [0.18, 0.33, 0.43, 0.48], [0.22, 0.37, 0.47, 0.52]],
  curlL: [[0.32, 0.42, 0.5, 0.55], [0.3, 0.4, 0.48, 0.52], [0.34, 0.44, 0.52, 0.57]] };
// The fixed world points the edit and the animators need (measured with makeApartmentP3; the self-test re-measures):
// the three brass DOOR peepholes (Brody's leaf open 1.62 = BRODY_OPEN / S19's DOOR_OPEN; it is on his door from f1934).
export const DOOR_PEEPHOLES = { milo: [-7.999, 6.212, -5.453], brody: [8.449, 6.212, 4.846], closet: [5.7, 6.212, -8.45] };
// The guard: the middle fingertips of the solves when this file was written (world units).
const SOLVED_TIPS = { gripL: [-4.6043, 5.0125, -4.7438], frozenL: [-6.2138, 5.3801, 4.7924], s19L: [5.8672, 6.6432, 8.9627] };   // s19L: fix phase restage (was [5.8672, 6.6832, 8.5627])

// The creep's arm roll about the shoulder->fingertip line, per k (step 1/200), in the pure reach shape: the continuous
// optimum of reachArm's own score (pole 1, palm 0.6), followed from k 0 (no 2*PI/72 steps, so no pops). Regenerate
// with solveCreepRolls() (the self-test does, and asserts it matches).
export const CREEP_ROLL_STEP = 1 / 200;
export const CREEP_ROLL = [
  3.8242, 3.8311, 3.8388, 3.8468, 3.8552, 3.8638, 3.8724, 3.8811, 3.8897, 3.8981, 3.9063, 3.9144, 3.9221, 3.9296, 3.9367,
  3.9436, 3.95, 3.9561, 3.9618, 3.967, 3.9718, 3.9763, 3.9809, 3.9855, 3.9901, 3.9948, 3.9996, 4.0045, 4.0095, 4.0145,
  4.0197, 4.0249, 4.0303, 4.0359, 4.0416, 4.0474, 4.0534, 4.0597, 4.0661, 4.0728, 4.0797, 4.0869, 4.0944, 4.1022, 4.1103,
  4.1189, 4.1279, 4.1373, 4.1472, 4.1577, 4.1688, 4.1805, 4.193, 4.2062, 4.2203, 4.2354, 4.2516, 4.2689, 4.2875, 4.3075,
  4.3291, 4.3525, 4.3778, 4.4054, 4.4353, 4.468, 4.5037, 4.5428, 4.5857, 4.6329, 4.6849, 4.7422, 4.8045, 4.8637, 4.9283,
  4.999, 5.0764, 5.1614, 5.2547, 5.3575, 5.4706, 5.5952, 5.7324, 5.8833, 6.0489, 6.2297, 6.4256, 6.6361, 6.8591, 7.0918,
  7.3301, 7.5697, 7.8062, 8.0359, 8.256, 8.4647, 8.6608, 8.844, 9.0144, 9.1723, 9.3182, 9.4529, 9.577, 9.6463, 9.7076,
  9.7627, 9.8123, 9.8571, 9.8976, 9.9343, 9.9675, 9.9976, 10.0249, 10.0498, 10.0723, 10.0928, 10.1113, 10.1282, 10.1434, 10.1571,
  10.1694, 10.1805, 10.1903, 10.199, 10.2066, 10.2132, 10.2188, 10.2235, 10.2273, 10.2302, 10.2323, 10.2337, 10.2342, 10.2339, 10.2329,
  10.2312, 10.2287, 10.2255, 10.2216, 10.2169, 10.2115, 10.2054, 10.1985, 10.1909, 10.1825, 10.1734, 10.1634, 10.1527, 10.1411, 10.1286,
  10.1153, 10.1011, 10.0859, 10.0698, 10.0527, 10.0345, 10.0153, 9.9949, 9.9734, 9.9506, 9.9266, 9.9012, 9.8745, 9.8463, 9.8166,
  9.7854, 9.7524, 9.7178, 9.6814, 9.6432, 9.603, 9.5608, 9.5166, 9.4702, 9.4216, 9.3708, 9.3178, 9.2623, 9.2046, 9.1445,
  9.0821, 9.0174, 8.9505, 8.8815, 8.8105, 8.7376, 8.663, 8.587, 8.5098, 8.4316, 8.3528, 8.2736, 8.1944, 8.1154, 8.037,
  7.9595, 7.8832, 7.8083, 7.7352, 7.664, 7.595,
];

// ------------------------------------------------------------------------------------------------ small maths
const smooth01 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a, b, k) => a + (b - a) * k;
const v3 = (a) => (Array.isArray(a) ? V(...a) : a.clone());
function pchip(knots) {
  const n = knots.length, h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = knots[i + 1][0] - knots[i][0]; d[i] = (knots[i + 1][1] - knots[i][1]) / h[i]; }
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  return (x) => {
    if (x <= knots[0][0]) return knots[0][1];
    if (x >= knots[n - 1][0]) return knots[n - 1][1];
    let i = 0; while (x > knots[i + 1][0]) i++;
    const t = (x - knots[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * knots[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * knots[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
  };
}
const creepOfFrame = pchip(CREEP_KNOTS);
function mkCam(W, H, pos, look, fov) {
  const c = new THREE.PerspectiveCamera(fov, W / H, 0.05, 120);
  c.position.copy(v3(pos)); c.lookAt(v3(look)); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return c;
}
function placeAlong(fig, S, dir, dist, yaw) {   // s0110-stage.js placeAlong
  const d = dir.clone().setY(0).normalize();
  fig.rotation.set(0, yaw, 0); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true);
  const hc = fig.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const dy = hc.y - S.y, horiz = Math.sqrt(Math.max(0.01, dist * dist - dy * dy));
  const want = S.clone().addScaledVector(d, horiz);
  fig.position.set(want.x - hc.x, 0, want.z - hc.z); fig.updateMatrixWorld(true);
  return fig;
}

// ------------------------------------------------------------------------------------------------ the schedule
/** B01's curl, 0 (fingers back across the casing) -> 1 (wrapped round it). */
export function curlAt(epT) { return EASE.smooth(remap(epT * FPS, FRAMES.curl[0], FRAMES.curl[1])); }
/** The creep, 0 (the grip) -> 1 (the frozen S08 reach). */
export function creepAt(epT) { return creepOfFrame(epT * FPS); }
/** The head peephole's lid: 1 open, LID[i] on frame i of a blink. */
export function blinkAt(epT) {
  const f = frameOf(epT);
  for (const b of FRAMES.blinks) if (f >= b && f < b + LID.length) return LID[f - b];
  return 1;
}
/** 'grip' | 'curl' | 'creep' | 'frozen' (Milo's door) | 'black' (not on screen) | 'brody' (Brody's door, frozen). */
export function guestPhase(epT) {
  const f = frameOf(epT);
  if (f >= FRAMES.brody) return 'brody';
  if (f >= FRAMES.black[0]) return 'black';
  if (f >= FRAMES.frozen) return 'frozen';
  if (epT * FPS > FRAMES.creep[0]) return 'creep';
  if (epT * FPS > FRAMES.curl[0] && epT * FPS < FRAMES.curl[1]) return 'curl';
  return 'grip';
}

// ------------------------------------------------------------------------------------------------ snapshots
// A pose is every node's position, quaternion and scale (guest.traverse order), addressed by child-index paths, so
// children a shot adds to its guest later do not disturb it.
let PATHS = null;
function nodePaths(guest) {
  const out = [];
  const walk = (o, p) => { out.push(p); o.children.forEach((c, i) => walk(c, [...p, i])); };
  walk(guest, []);
  return out;
}
const NODES = new WeakMap();
function nodesOf(guest) {
  let n = NODES.get(guest);
  if (!n) {
    n = PATHS.map((p) => { let o = guest; for (const i of p) { o = o.children[i]; if (!o) throw new Error('ep03-guest-pose: not a makeGuestP3() guest'); } return o; });
    NODES.set(guest, n);
  }
  return n;
}
function snap(guest) {
  guest.updateMatrixWorld(true);
  const ns = nodesOf(guest), a = new Float64Array(ns.length * 10);
  ns.forEach((o, i) => { const j = i * 10; a.set([o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.scale.x, o.scale.y, o.scale.z], j); });
  return a;
}
function applyXf(guest, xf) {
  const ns = nodesOf(guest);
  ns.forEach((o, i) => { const j = i * 10; o.position.set(xf[j], xf[j + 1], xf[j + 2]); o.quaternion.set(xf[j + 3], xf[j + 4], xf[j + 5], xf[j + 6]); o.scale.set(xf[j + 7], xf[j + 8], xf[j + 9]); });
  guest.updateMatrixWorld(true);
}

// ------------------------------------------------------------------------------------------------ the solves
let MILO = null, BRODY = null;
const near = (p, q, eps = 2e-3) => p.distanceTo(v3(q)) < eps;

function solveMilo() {
  if (MILO) return MILO;
  const W = 1080, H = 1920;               // the solves run at 1080x1920 (as in step 3), whatever the render size
  const guest = makeGuestP3();
  PATHS = PATHS || nodePaths(guest);
  const D = DOORS.milo;
  doorwayPose(guest, D, MILO_DOOR_POSE);
  const r = guest.userData.rig;
  r.armR.rotation.set(-MILO_DOOR_POSE.hips + ARM_R.x, 0, ARM_R.z); if (r.armR.userData.elbow) r.armR.userData.elbow.rotation.set(ARM_R.elbow, 0, 0);
  curlGuestFingers(guest, 'R', CURL_R, { spread: 0.1 });
  guest.updateMatrixWorld(true);
  // the ghost Brody (never rendered): his B07 spot and pose, which the head turn and the frozen reach are solved against
  const brody = makeBrodyP3({ sandals: true });
  const shL = r.armL.getWorldPosition(V(0, 0, 0));
  placeAlong(brody, shL, BDIR, BDIST, BYAW);
  const brodySpot = brody.position.clone();
  brodyHug(brody, 1, { look: 0.42 });
  const bh = brodyHeadPoints(brody);
  guestLookAt(guest, bh.centre.clone().add(V(0, 0.3, 0)), { maxYaw: 0.5 });
  const grip0 = gripFrame(guest, 'L', D, { v: GRIP.v, k: 1, edge: GRIP.edge, to: GRIP.to });
  const A = captureArmPose(guest, 'L');
  const tipA = guestFingertip(guest, 'L', 1);
  const dir = shL.clone().sub(bh.centre).normalize();
  const check = mkCam(W, H, bh.centre.clone().add(V(4.6, 0.35, -1.0)), bh.centre.clone().add(V(0, 0.05, -0.75)), 40);
  const rgRef = reachWithGap(guest, 'L', brody, { camera: check, W, H, dir, lift: REACH_LIFT, min3D: 0.1, minPx: 55, reach: REACH });
  const s08 = mkCam(W, H, S08_CAM.pos, S08_CAM.target, S08_CAM.fov);
  const rg8 = reachWithGap(guest, 'L', brody, { camera: s08, W, H, dir, lift: REACH_LIFT, min3D: 0.1, minPx: 55, reach: REACH });
  const rg = rg8.delta > rgRef.delta ? rg8 : rgRef;
  if (rg === rgRef) reachWithGap(guest, 'L', brody, { camera: mkCam(W, H, bh.centre.clone().add(V(4.6, 0.35, -1.0)), bh.centre.clone().add(V(0, 0.05, -0.75)), 40), W, H, dir, lift: REACH_LIFT, min3D: 0.1, minPx: 55, reach: REACH });
  const B = captureArmPose(guest, 'L');
  const tipB = rg.target.clone();
  // snapshots: the grip (curl 1) and the frozen reach, exactly as stageMiloDoor's arm('grip', 1) / arm('reach') leave it
  gripFrame(guest, 'L', D, { v: GRIP.v, k: 1, edge: GRIP.edge, to: GRIP.to });
  const xfGrip = snap(guest);
  blendArmPose(guest, 'L', A, B, 1);
  const xfFrozen = snap(guest);
  // the reach shape (fingers + wrist) the creep blends into
  curlGuestFingers(guest, 'L', REACH.curl, { spread: REACH.spread }); r.wristL.rotation.set(...REACH.wrist);
  const R = captureArmPose(guest, 'L');
  MILO = { guest, brody, D, A, B, R, tipA, tipB, rg, grip0, brodySpot, bh, xfGrip, xfFrozen };
  // the guard
  applyXf(guest, xfGrip);
  if (!near(guestFingertip(guest, 'L', 1), SOLVED_TIPS.gripL)) throw new Error('ep03-guest-pose: the grip solve moved (lib changed?) ' + guestFingertip(guest, 'L', 1).toArray());
  applyXf(guest, xfFrozen);
  if (!near(guestFingertip(guest, 'L', 1), SOLVED_TIPS.frozenL)) throw new Error('ep03-guest-pose: the frozen reach moved (lib changed?) ' + guestFingertip(guest, 'L', 1).toArray());
  applyXf(guest, xfGrip);
  MILO.WA = r.wristL.getWorldPosition(V(0, 0, 0)); MILO.QA = r.wristL.getWorldQuaternion(new THREE.Quaternion());
  return MILO;
}

function solveBrody() {
  if (BRODY) return BRODY;
  const guest = makeGuestP3();
  PATHS = PATHS || nodePaths(guest);
  const D = DOORS.brody, pose = S19_GUEST_POSE;
  doorwayPose(guest, D, pose);
  const r = guest.userData.rig;
  r.armR.rotation.set(-pose.hips + S19.armR[0], -Math.PI / 2, S19.armR[1]); if (r.armR.userData.elbow) r.armR.userData.elbow.rotation.set(S19.armR[2], 0, 0);
  curlGuestFingers(guest, 'R', S19.curlR, { spread: 0.1 });
  guest.updateMatrixWorld(true);
  const brody = makeBrodyP3({ sandals: true });
  standAt(brody, v3(S19.brodySpot), S19.brodyYaw);
  brodyHandsOverMouth(brody, 1);
  const bh0 = brodyHeadPoints(brody);
  guestLookAt(guest, v3(S19.look), { maxYaw: 0.7, maxPitch: 0.9 });
  const tipTarget = bh0.top.clone().add(v3(S19.tipFromTop));
  const reach = reachArm(guest, 'L', tipTarget, { curl: S19.curlL, spread: 0.16, wrist: [0.55, 0, 0], maxElbow: 1.6,
    pole: v3(S19.pole).normalize(), palm: v3(S19.palm).normalize(), poleW: 1, palmW: 0.8 });
  const xfFrozen = snap(guest);
  if (!near(guestFingertip(guest, 'L', 1), SOLVED_TIPS.s19L)) throw new Error('ep03-guest-pose: the S19 solve moved (lib changed?) ' + guestFingertip(guest, 'L', 1).toArray());
  BRODY = { guest, brody, D, reach, tipTarget, xfFrozen };
  return BRODY;
}

// ------------------------------------------------------------------------------------------------ the creep
/** The creep's fingertip path (the middle fingertip): from the grip straight toward the frozen reach, bowed out into
 * the room (+z, 0.5 at most) so it peels off the casing and travels level toward his face; k 1 = the frozen reach. */
export function creepPoint(k) {
  const M = solveMilo();
  return M.tipA.clone().lerp(M.tipB, k).add(V(0, 0, 0.5 * smooth01(k / 0.1) * (1 - k)));
}
// THE PEEL (k 0 -> KB, B04 f229-f310; since the fix phase it is only the exact pose at k 0.148 = f310 = S05-end and
// the last hair f310 -> f311; S05a runs THE HIDDEN PEEL below): the hand goes from the grip (S05: fingers wrapped round
// the casing, arm straight, forearm in from frame left) to the reach (S05-end: elbow bent ~2 rad, forearm in from the top of frame). The approved
// stills ask for that whole change inside S05a, so the forearm does swing up across S05's frame over B04. Blended in HAND
// space, not joint space (a joint blend loops the fingertips ~2 units up and back): the fingers' curl and the hand's world
// orientation blend grip -> reach; the wrist aims PEEL_BETA of the way from the plain wrist blend toward the point that
// puts the fingertip exactly on creepPoint; the elbow is the bend that distance needs, mixed (PEEL_EVEN) with an
// even-paced bend; the arm's roll stays closest to the joint-space blend. Exactly the grip at k 0, exactly the reach
// solve at k >= KB. Measured (self-test): the fingertip moves steadily forward, never back into the wall, at most ~0.66
// off creepPoint mid-peel; the fastest joint (the elbow, ~f247) turns 0.11 rad a frame.
const KB = 0.15;          // the peel ends on S05a's last frames (S05-end, k 0.15, is the pure reach shape)
const PEEL_BETA = 0.6, PEEL_EVEN = 0.1;
const KE = 0.96;          // k 0.96 -> 1: the last hair blends into the frozen reach's exact numbers (off screen)
const scoreOf = (guest) => {   // reachArm's own score (pole 1, palm 0.6)
  const r = guest.userData.rig, arm = r.armL, wr = r.wristL;
  guest.updateMatrixWorld(true);
  const S = arm.getWorldPosition(V(0, 0, 0));
  const ew = V(0, -arm.userData.upper, 0).applyMatrix4(arm.matrixWorld).sub(S).normalize();
  const pw = V(0, 0, -1).transformDirection(wr.matrixWorld);
  return ew.dot(REACH.pole) + 0.6 * pw.dot(REACH.palm);
};
function setShape(guest, A, R, w) {   // fingers + wrist of the left hand, A (w 0) -> R (w 1)
  const r = guest.userData.rig;
  r.wristL.quaternion.slerpQuaternions(A.wrist, R.wrist, w);
  r.fingersL.forEach((js, f) => js.forEach((j, i) => { const a = A.fingers[f][i], b = R.fingers[f][i]; j.rotation.set(lerp(a.x, b.x, w), lerp(a.y, b.y, w), lerp(a.z, b.z, w)); }));
  guest.updateMatrixWorld(true);
}
const ikAt = (guest, target, roll) => reachArm(guest, 'L', target, { maxElbow: 2.6, pole: REACH.pole, palm: REACH.palm, twist: roll });
/** Regenerates CREEP_ROLL (the self-test compares). Pure reach shape, k 0 .. 1 step 1/200. */
export function solveCreepRolls() {
  const M = solveMilo(), g = M.guest;
  applyXf(g, M.xfGrip); setShape(g, M.A, M.R, 1);
  const out = [];
  let prev = null;
  for (let i = 0; i <= 200; i++) {
    const k = i * CREEP_ROLL_STEP, T = creepPoint(k);
    let c, span, step;
    if (prev === null) { c = reachArm(g, 'L', T, { maxElbow: 2.6, pole: REACH.pole, palm: REACH.palm }).roll; span = 0.1; step = 0.002; }
    else { c = prev; span = 0.3; step = 0.01; }
    let best = null;
    for (let d = -span; d <= span + 1e-9; d += step) { ikAt(g, T, c + d); const s = scoreOf(g); if (!best || s > best.s) best = { a: c + d, s }; }
    for (let s2 = step / 2; s2 > 1e-5; s2 /= 2) for (const a of [best.a - s2, best.a + s2]) { ikAt(g, T, a); const s = scoreOf(g); if (s > best.s) best = { a, s }; }
    out.push(+best.a.toFixed(4)); prev = best.a;
  }
  applyXf(g, M.xfGrip);
  return out;
}
let ROLLS = null;
function rollC(k) {   // Catmull-Rom through the table
  if (!ROLLS) ROLLS = CREEP_ROLL.length === 201 ? CREEP_ROLL : solveCreepRolls();
  const x = Math.min(200, Math.max(0, k / CREEP_ROLL_STEP)), i = Math.min(199, Math.floor(x)), t = x - i;
  const p0 = ROLLS[Math.max(0, i - 1)], p1 = ROLLS[i], p2 = ROLLS[i + 1], p3 = ROLLS[Math.min(200, i + 2)];
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}
function peel(k) {   // k in (0, KB): leaves the guest's left arm posed (see THE PEEL)
  const M = solveMilo(), g = M.guest, r = g.userData.rig, arm = r.armL, wr = r.wristL, el = arm.userData.elbow;
  const w = smooth01(k / KB), T = creepPoint(k);
  // the reach solve at k (the pure reach shape, the continuous roll)
  applyXf(g, M.xfGrip); setShape(g, M.A, M.R, 1); ikAt(g, T, rollC(k));
  const P = captureArmPose(g, 'L'), WR = wr.getWorldPosition(V(0, 0, 0)), QR = wr.getWorldQuaternion(new THREE.Quaternion());
  // back on the grip; the fingers' curl at w; the hand's world orientation Q; the arm's joint-space blend qB
  applyXf(g, M.xfGrip);
  r.fingersL.forEach((js, f) => js.forEach((j, i) => { const a = M.A.fingers[f][i], b = P.fingers[f][i]; j.rotation.set(lerp(a.x, b.x, w), lerp(a.y, b.y, w), lerp(a.z, b.z, w)); }));
  g.updateMatrixWorld(true);
  const Q = M.QA.clone().slerp(QR, w), qB = M.A.arm.clone().slerp(P.arm, w);
  const off = wr.worldToLocal(guestFingertip(g, 'L', 1));                       // the fingertip in the wrist's frame
  const Wexact = T.clone().sub(off.applyQuaternion(Q));                          // the wrist that puts the tip on T
  // the wrist's target: part of the way from the plain wrist blend (grip -> reach) toward Wexact; the elbow: between the
  // bend that target needs (it rises like sqrt off the straight arm) and an even-paced bend grip -> reach
  const Wb = M.WA.clone().lerp(WR, w).lerp(Wexact, PEEL_BETA);
  const S = arm.getWorldPosition(V(0, 0, 0)), want = S.distanceTo(Wb);
  arm.quaternion.identity(); wr.quaternion.identity(); arm.updateMatrixWorld(true);
  const wl = () => arm.worldToLocal(wr.getWorldPosition(V(0, 0, 0)));
  const wLen = (x) => { el.rotation.set(x, 0, 0); arm.updateMatrixWorld(true); return wl().length(); };
  let eb = 0;
  if (wLen(0) > want) { let lo = 0, hi = 2.6; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (wLen(m) > want) lo = m; else hi = m; } eb = (lo + hi) / 2; }
  const e = lerp(eb, lerp(M.A.elbow, P.elbow, w), PEEL_EVEN);
  el.rotation.set(e, 0, 0); arm.updateMatrixWorld(true);
  const Wt = S.clone().add(Wb.clone().sub(S).setLength(wl().length()));
  const dl = wl().normalize();
  const pInv = new THREE.Matrix4().copy(arm.parent.matrixWorld).invert();
  const tP = Wt.clone().applyMatrix4(pInv).sub(arm.position).normalize();
  const q0 = new THREE.Quaternion().setFromUnitVectors(dl, tP), qa = new THREE.Quaternion();
  const dist = (a) => qa.setFromAxisAngle(tP, a).multiply(q0).angleTo(qB);
  let best = { a: 0, d: Infinity };
  for (let i = 0; i < 720; i++) { const a = i / 720 * Math.PI * 2, d = dist(a); if (d < best.d) best = { a, d }; }
  for (let st = 0.005; st > 1e-8; st /= 2) for (const a of [best.a - st, best.a + st]) { const d = dist(a); if (d < best.d) best = { a, d }; }
  arm.quaternion.setFromAxisAngle(tP, best.a).multiply(q0); arm.updateMatrixWorld(true);
  const pq = wr.parent.getWorldQuaternion(new THREE.Quaternion()); wr.quaternion.copy(pq.invert().multiply(Q));
  g.updateMatrixWorld(true);
}
// THE HIDDEN PEEL (fix phase, sync must_fix 2; S05a f229-f310 only, k 0 -> 0.148): the review saw the peel above swing
// the whole forearm and sleeve up across S05's lens as a dark block (~20% of the frame, a leading edge ~30 px a frame).
// Now its arm stays out of the lens: the wrist rises through the dark doorway beside its own dark body and then slides
// along the top of frame (PEEL_PATH: the wrist per frame, solved offline against S05's lens, CAMERA [-1.6, 4.4, 1.6] ->
// [-4.0, 4.7, -2.85], fov 52), the elbow and sleeve kept off frame or over the black doorway by the arm's roll about
// shoulder -> wrist (PEEL_PATH's 4th number, at most 0.1 rad a frame), while the hand turns evenly from the grip to the
// reach and the fingers uncurl off the casing (a trapezoid ease: 10% in, 3% out, so the motion fills all 82 frames).
// Exactly the grip at f229 and exactly the old peel's pose at f310 (k 0.148 = S05-end), so the approved stills S05.png
// and S05-end.png and every frame from f310 on are unchanged. Measured at 1080x1920 (scratch probe): the sleeve +
// forearm cover at most ~5% of the frame (the grip itself, S05.png, has 4%), at most 4% over the pale wall and casing
// (the old peel: 20% sleeve + 11% forearm, mostly over the wall); fingertips <= 9.6 px a frame; the fastest hand vertex
// (the palm's wrist edge) <= 20.5 px a frame (the old peel: 36). The palm has to cross ~1150 px of frame between the two
// approved poses, so 82 frames cannot hold it under ~14 px a frame.
const PEEL_PATH = [
  [-5.8787, 5.0125, -3.3503, 5.0615], [-5.8769, 5.0153, -3.3490, 5.1615], [-5.8715, 5.0238, -3.3453, 5.2615],
  [-5.8627, 5.0379, -3.3392, 5.3615], [-5.8503, 5.0576, -3.3305, 5.4615], [-5.8346, 5.0829, -3.3192, 5.5615],
  [-5.8154, 5.1136, -3.3054, 5.6615], [-5.7929, 5.1496, -3.2891, 5.7615], [-5.7671, 5.1909, -3.2701, 5.8615],
  [-5.7394, 5.2350, -3.2496, 5.9615], [-5.7118, 5.2787, -3.2291, 6.0615], [-5.6843, 5.3220, -3.2086, 6.1615],
  [-5.6568, 5.3648, -3.1880, 6.2615], [-5.6294, 5.4073, -3.1675, 6.3615], [-5.6020, 5.4492, -3.1470, 6.4615],
  [-5.5747, 5.4907, -3.1264, 6.5615], [-5.5474, 5.5318, -3.1059, 6.6615], [-5.5202, 5.5725, -3.0854, 6.7615],
  [-5.4929, 5.6127, -3.0649, 6.8615], [-5.4657, 5.6524, -3.0444, 6.9615], [-5.4385, 5.6917, -3.0240, 7.0615],
  [-5.4113, 5.7305, -3.0036, 7.1615], [-5.3841, 5.7689, -2.9832, 7.2607], [-5.3569, 5.8069, -2.9628, 7.3552],
  [-5.3296, 5.8443, -2.9425, 7.4380], [-5.3023, 5.8813, -2.9223, 7.5052], [-5.2750, 5.9179, -2.9021, 7.5607],
  [-5.2476, 5.9540, -2.8820, 7.6115], [-5.2201, 5.9896, -2.8619, 7.6615], [-5.1926, 6.0247, -2.8419, 7.7115],
  [-5.1649, 6.0594, -2.8220, 7.7615], [-5.1371, 6.0935, -2.8023, 7.8115], [-5.1091, 6.1272, -2.7826, 7.8615],
  [-5.0809, 6.1603, -2.7632, 7.9115], [-5.0524, 6.1929, -2.7439, 7.9615], [-5.0235, 6.2249, -2.7248, 8.0115],
  [-4.9942, 6.2563, -2.7060, 8.0615], [-4.9651, 6.2874, -2.6871, 8.1115], [-4.9363, 6.3180, -2.6682, 8.1615],
  [-4.9075, 6.3482, -2.6492, 8.2115], [-4.8789, 6.3780, -2.6301, 8.2615], [-4.8503, 6.4073, -2.6111, 8.3115],
  [-4.8216, 6.4361, -2.5922, 8.3615], [-4.7928, 6.4645, -2.5733, 8.4115], [-4.7638, 6.4923, -2.5546, 8.4615],
  [-4.7345, 6.5195, -2.5361, 8.5115], [-4.7047, 6.5461, -2.5179, 8.5615], [-4.6745, 6.5720, -2.5000, 8.6115],
  [-4.6437, 6.5971, -2.4824, 8.6615], [-4.6122, 6.6215, -2.4653, 8.7115], [-4.5799, 6.6450, -2.4487, 8.7615],
  [-4.5467, 6.6674, -2.4326, 8.8115], [-4.5125, 6.6888, -2.4171, 8.8615], [-4.4774, 6.7090, -2.4022, 8.9115],
  [-4.4412, 6.7280, -2.3880, 8.9615], [-4.4041, 6.7455, -2.3744, 9.0115], [-4.3660, 6.7616, -2.3614, 9.0615],
  [-4.3269, 6.7762, -2.3490, 9.1115], [-4.2868, 6.7890, -2.3373, 9.1615], [-4.2454, 6.7996, -2.3264, 9.2115],
  [-4.2033, 6.8083, -2.3161, 9.2615], [-4.1606, 6.8154, -2.3061, 9.3115], [-4.1176, 6.8211, -2.2965, 9.3615],
  [-4.0745, 6.8256, -2.2870, 9.4115], [-4.0312, 6.8291, -2.2776, 9.4615], [-3.9880, 6.8316, -2.2682, 9.5115],
  [-3.9449, 6.8333, -2.2589, 9.5615], [-3.9018, 6.8342, -2.2496, 9.6115], [-3.8590, 6.8345, -2.2402, 9.6615],
  [-3.8163, 6.8342, -2.2308, 9.7115], [-3.7739, 6.8333, -2.2213, 9.7615], [-3.7317, 6.8319, -2.2117, 9.8115],
  [-3.6897, 6.8301, -2.2019, 9.8607], [-3.6481, 6.8279, -2.1921, 9.9060], [-3.6067, 6.8253, -2.1821, 9.9435],
  [-3.5657, 6.8225, -2.1719, 9.9732], [-3.5251, 6.8195, -2.1616, 9.9997], [-3.4848, 6.8164, -2.1510, 10.0294],
  [-3.4450, 6.8134, -2.1402, 10.0668], [-3.4072, 6.8109, -2.1295, 10.1112], [-3.3834, 6.8097, -2.1224, 10.1577],
  [-3.3756, 6.8095, -2.1200, 10.2033]];
const PEEL_F = [229, 310], PEEL_RAMP = [0.1, 0.03];
let PEEL_KEND = null, PEEL_A = null, PEEL_E = null;
function trapEase(u, a, b) {   // a trapezoid velocity profile: ease in over a, out over b (fractions of the shot)
  if (u <= 0) return 0; if (u >= 1) return 1;
  const v = 1 / (1 - a / 2 - b / 2);
  if (u < a) return v * u * u / (2 * a);
  if (u > 1 - b) return 1 - v * (1 - u) * (1 - u) / (2 * b);
  return v * (a / 2 + (u - a));
}
function frameOfCreep(k) {   // the episode frame (fractional) where the creep schedule reaches k, in [f229, f311]
  let lo = PEEL_F[0], hi = 311;
  for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (creepOfFrame(m) < k) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
function peelEnds() {
  if (PEEL_A) return;
  const M = solveMilo(), g = M.guest, r = g.userData.rig;
  PEEL_KEND = creepOfFrame(PEEL_F[1]);
  applyXf(g, M.xfGrip); PEEL_A = captureArmPose(g, 'L');
  peel(PEEL_KEND); PEEL_E = { Q: r.wristL.getWorldQuaternion(new THREE.Quaternion()), P: captureArmPose(g, 'L') };
  applyXf(g, M.xfGrip);
}
function peelHidden(k) {   // k in (0, PEEL_KEND): leaves the guest's left arm posed (see THE HIDDEN PEEL)
  peelEnds();
  const M = solveMilo(), g = M.guest, r = g.userData.rig, arm = r.armL, wr = r.wristL, el = arm.userData.elbow;
  const x = Math.min(PEEL_F[1], Math.max(PEEL_F[0], frameOfCreep(k))) - PEEL_F[0], n = PEEL_PATH.length - 1;
  const i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const cr = (c) => { const p0 = PEEL_PATH[Math.max(0, i - 1)][c], p1 = PEEL_PATH[i][c], p2 = PEEL_PATH[i + 1][c], p3 = PEEL_PATH[Math.min(n, i + 2)][c];
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t); };
  const Wt = V(cr(0), cr(1), cr(2)), roll = cr(3), s = trapEase(x / n, PEEL_RAMP[0], PEEL_RAMP[1]);
  const Q = M.QA.clone().slerp(PEEL_E.Q, s);
  applyXf(g, M.xfGrip);
  r.fingersL.forEach((js, f) => js.forEach((j, q) => { const a = PEEL_A.fingers[f][q], b = PEEL_E.P.fingers[f][q]; j.rotation.set(lerp(a.x, b.x, s), lerp(a.y, b.y, s), lerp(a.z, b.z, s)); }));
  arm.quaternion.identity(); wr.quaternion.identity(); g.updateMatrixWorld(true);
  // the elbow: the bend that puts the wrist at Wt's distance; the arm: that wrist direction, rolled about it by `roll`
  const S = arm.getWorldPosition(V(0, 0, 0)), want = S.distanceTo(Wt);
  const wl = () => arm.worldToLocal(wr.getWorldPosition(V(0, 0, 0)));
  const wLen = (e) => { el.rotation.set(e, 0, 0); arm.updateMatrixWorld(true); return wl().length(); };
  let eb = 0;
  if (wLen(0) > want) { let lo = 0, hi = 2.6; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (wLen(m) > want) lo = m; else hi = m; } eb = (lo + hi) / 2; }
  el.rotation.set(eb, 0, 0); arm.updateMatrixWorld(true);
  const dl = wl().normalize();
  const tP = Wt.clone().applyMatrix4(new THREE.Matrix4().copy(arm.parent.matrixWorld).invert()).sub(arm.position).normalize();
  arm.quaternion.setFromAxisAngle(tP, roll).multiply(new THREE.Quaternion().setFromUnitVectors(dl, tP)); arm.updateMatrixWorld(true);
  const pq = wr.parent.getWorldQuaternion(new THREE.Quaternion()); wr.quaternion.copy(pq.invert().multiply(Q));
  g.updateMatrixWorld(true);
}
function creepXf(k) {
  const M = solveMilo(), g = M.guest;
  if (k <= 0) return M.xfGrip;
  if (k >= 1) return M.xfFrozen;
  if (k < KB) { peelEnds(); if (k < PEEL_KEND) peelHidden(k); else peel(k); }   // fix phase: the hidden peel (S05a)
  else {
    applyXf(g, M.xfGrip); setShape(g, M.A, M.R, 1);
    ikAt(g, creepPoint(k), rollC(k));
    if (k > KE) { const P = captureArmPose(g, 'L'); blendArmPose(g, 'L', P, M.B, smooth01((k - KE) / (1 - KE))); }
  }
  const xf = snap(g);
  applyXf(g, M.xfGrip);
  return xf;
}
function curlXf(c) {
  const M = solveMilo(), g = M.guest;
  if (c >= 1) return M.xfGrip;
  applyXf(g, M.xfGrip);
  gripFrame(g, 'L', M.D, { v: GRIP.v, k: c, edge: GRIP.edge, to: GRIP.to, from: CURL_FROM, spread: 0.14 * (1 - c) });
  const xf = snap(g);
  applyXf(g, M.xfGrip);
  return xf;
}

// ------------------------------------------------------------------------------------------------ the API
const CACHE = new Map();
const pose = (door, phase, epT, extra, xf) => Object.freeze({ door, phase, epT, frame: frameOf(epT), lid: blinkAt(epT), ...extra, xf });

/** Milo's doorway, B01 to B15's black (episode frames 0-1903). Returns { door: 'milo', phase, frame, curl, creep, lid,
 * xf }: apply it with applyGuestPose(guest, pose). From f601 the SAME xf object every frame. */
export function guestAtMiloDoor(epT) {
  const f = frameOf(epT);
  if (f >= FRAMES.black[0]) throw new Error(`guestAtMiloDoor: frame ${f} is in/after B15's black (it is at Brody's door from f${FRAMES.brody})`);
  const M = solveMilo();
  if (f >= FRAMES.frozen) return pose('milo', 'frozen', epT, { curl: 1, creep: 1 }, M.xfFrozen);
  const key = Math.round(epT * 1e6);
  let p = CACHE.get(key);
  if (p) return p;
  const fx = epT * FPS;
  if (fx > FRAMES.creep[0]) { const k = creepAt(epT); p = pose('milo', 'creep', epT, { curl: 1, creep: k }, creepXf(k)); }
  else { const c = curlAt(epT); p = pose('milo', c > 0 && c < 1 ? 'curl' : 'grip', epT, { curl: c, creep: 0 }, curlXf(c)); }
  if (CACHE.size > 600) CACHE.clear();
  CACHE.set(key, p);
  return p;
}
/** Brody's doorway, B16 on (episode frames 1934-2600): the S19 pose, constant (the same xf object every frame). */
export function guestAtBrodyDoor(epT) {
  const f = frameOf(epT);
  if (f < FRAMES.brody) throw new Error(`guestAtBrodyDoor: frame ${f} is before B16 (f${FRAMES.brody}); it is in Milo's doorway`);
  return pose('brody', 'frozen', epT, { curl: 1, creep: 1 }, solveBrody().xfFrozen);
}
/** Whichever door it is at; during B15's black { door: null, phase: 'black' } (not on screen, nothing to pose). */
export function guestAt(epT) {
  const f = frameOf(epT);
  if (f >= FRAMES.brody) return guestAtBrodyDoor(epT);
  if (f >= FRAMES.black[0]) return Object.freeze({ door: null, phase: 'black', epT, frame: f, lid: 1, xf: null });
  return guestAtMiloDoor(epT);
}
/** The creep's pose at k (0..1) as an xf (for tests and tools). */
export function _creepXf(k) { return creepXf(k); }
/** Set a makeGuestP3() guest to a pose (joints + the peephole lid). During the black it hides the guest. */
export function applyGuestPose(guest, p) {
  if (!PATHS) solveMilo();
  if (!p.xf) { guest.visible = false; return guest; }
  applyXf(guest, p.xf);
  const ph = guest.userData.rig.peephole;
  if (ph && ph.userData.setOpen) ph.userData.setOpen(p.lid);
  return guest;
}
/** THE call: pose a guest for the episode time epT (= segment frame0 / 30 + local t). */
export function poseGuest(guest, epT) { return applyGuestPose(guest, guestAt(epT)); }
/** A new guest in the scene, posed for epT. */
export function makeGuest(scene, epT) { const g = makeGuestP3(); if (scene) scene.add(g); poseGuest(g, epT); return g; }

/** World points of the pose at epT: tipL (3 fingertips, index 1 = the middle one: the 'fingertip' of every gap check),
 * tipR, wristL, knuckleL, peephole (its head's brass lens centre), lensDir, head, top, neck, shoulderL/R, hips, feet. */
export function guestPoints(epT) {
  const p = guestAt(epT);
  if (!p.xf) return null;
  return pointsOfXf(p.door === 'brody' ? solveBrody().guest : solveMilo().guest, p.xf);
}
function pointsOfXf(g, xf) {
  const keep = snap(g);
  applyXf(g, xf);
  const r = g.userData.rig, gp = guestPointsP3(g);
  const arr = (v) => v.toArray().map((x) => +x.toFixed(4));
  const foot = (leg) => { const b = new THREE.Box3().setFromObject(leg); return [+((b.min.x + b.max.x) / 2).toFixed(4), +b.min.y.toFixed(4), +((b.min.z + b.max.z) / 2).toFixed(4)]; };
  const out = {
    tipL: [0, 1, 2].map((f) => arr(guestFingertip(g, 'L', f))), tipR: arr(gp.tipR),
    wristL: arr(r.wristL.getWorldPosition(V(0, 0, 0))), knuckleL: arr(r.fingersL[1][0].getWorldPosition(V(0, 0, 0))),
    peephole: arr(gp.peephole), lensDir: arr(gp.lensDir), head: arr(gp.head), top: arr(gp.top), neck: arr(gp.neck),
    shoulderL: arr(gp.shoulderL), shoulderR: arr(gp.shoulderR), hips: arr(gp.hips), feet: [foot(r.legL), foot(r.legR)],
  };
  applyXf(g, keep);
  return out;
}
/** The two frozen poses' world points (Milo's doorway f601-f1903, Brody's f1934-f2600) + the door peepholes. */
export function frozenPoints() {
  return { milo: pointsOfXf(solveMilo().guest, solveMilo().xfFrozen), brody: pointsOfXf(solveBrody().guest, solveBrody().xfFrozen), doorPeepholes: DOOR_PEEPHOLES };
}
/** The solves' extras: the ghost Brodys (where each pose was solved against) and the reach numbers. */
export function solveInfo() {
  const M = solveMilo(), Bd = solveBrody();
  return {
    milo: { brodySpot: M.brodySpot.toArray(), brodyYaw: BYAW, brodyPose: 'brodyHug(1, { look: 0.42 })', tipA: M.tipA.toArray(), tipB: M.tipB.toArray(),
      reachDelta: M.rg.delta },
    brody: { brodySpot: S19.brodySpot, brodyYaw: S19.brodyYaw, brodyPose: 'brodyHandsOverMouth(1)', tipTarget: Bd.tipTarget.toArray(), reachErr: Bd.reach.err },
  };
}
/** The internal solve guests (read-only; for the self-test). */
export function _solveGuests() { return { milo: solveMilo(), brody: solveBrody() }; }
