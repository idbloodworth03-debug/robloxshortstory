// S07 (Part 3; B06 0-1.6 s): tracking Milo as he sprints out of the hall mouth, round the couch's end and past the dark
// doorway toward the window. A local three.js storyboard mockup (not AI output, not a final frame).
// START (S07.png, t 0.3): Milo bursting out of the hall mouth's left side, sprinting at the lens, scared; at frame left
//   the dark slice of the monster's stooped torso and blazer in Milo's doorway, its arm out over the room, the creeping
//   fingers on the frame-left edge (creep 0.2, the dark's only motion), well clear of his head.
// END (S07-end.png, t 0.8): the lens has swung round to his side as he passes (a fast arc past the couch's end): Milo in
//   profile mid-stride, under its outstretched arm's line, running toward Brody's back and the window (off frame left).
// REVIEW: both lenses low (2.6 / 3.8) so his legs and the stride show, no couch back in front of him; the creeping hand
//   477 px (start) / 640 px (end) from his head at 1080 wide. The reviewer's (-4.8, 2.6, 6.0) is inside Brody's body
//   (he stands at (-6.58, 6.02), his right side out to x -3.8), so the start lens sits 2.4 nearer the door.
// All the fast action is Milo's. The monster stays where it is (frozen but for the creep, in the dark).
// LIGHT 'dark': the render fill from behind the lens (0.8), aimed between them.
// params: { tag: '' | 'end', t, k (path 0..1), lean, kneeUp, push, pump, cam, look, fov, fill, hemi, exposure, report }
//
// ANIMATION PLAN (step 4; S07 = B06 0-1.6 s, f406-f453, 48 frames; local frame lf = B06 t x 30; the monster ONLY through
// lib/ep03-guest-pose.js poseGuest(guest, 406 / 30 + t), on every sub-frame):
//   lf0-3   the scramble: Milo low in a lunge at the hall mouth, both feet planted, both hands just off the floor; he
//           winds up (the torso dips deeper, the right arm swings back) = the 0.1 s anticipation. Both feet stay put.
//   lf3-9   the launch: he drives off the planted right foot (its world angle solved so the foot never slides), the
//           torso comes up from 1.1 to the sprint's 0.35 lean, the left knee drives up, the arms pump; off the floor at
//           lf7 and airborne into the still (S07.png at lf9 exactly).
//   lf9-47  the sprint along the path (k = 0.08 + 0.84 t / 1.6, the step-3 path): 5-frame steps (the stills at lf9 and
//           lf24 are extremes three steps apart), forward lean 0.35, knees up (front leg -0.9 rad in world, back leg
//           +1.05), arms pumping opposite the legs (+-1.1 rad), head up against the lean. Each step: the front leg comes
//           down and STANDS for two frames (it sweeps back at exactly his speed over the floor, so the foot does not
//           slide), pushes off, and he flies two frames while the other leg swings through (clear of the floor).
//           FOOT CONTACTS (local frames; the sound's footsteps): push-off right lf3-7 (scuff at lf4), then left lf11-12,
//           right lf16-17, left lf21-22, right lf26-27, left lf31-32, right lf36-37, left lf41-42, right lf46-47.
//   CAMERA  locked on CAM0 to lf9 (he bursts at the lens), then the fast arc: round the couch's left end and along its
//           front (never through it: z < 1.6 in front of it, see REPORT clearance) to CAM1 at lf24 (S07-end exactly),
//           easing on a little after; he runs out of the left of frame before lf47. The render fill follows the lens.
//   SUB-FRAMES  2 on the scramble (lf0-3), 6 from the launch on (the sprint and the whip), 12 on the burst at the lens
//               (lf9.5-12.5).
//   The monster's creeping fingers stay at the frame-left edge, >= 150 px from his head (REPORT gapPx, every frame).
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3 } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { matteHair, sockAlbedo } from '../../lib/ep02v2-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3 } from './s0110-stage.js';
import { poseGuest, guestAt } from '../../lib/ep03-guest-pose.js';
import { segOf, SEGS, FPS, animBake, darkFillFollow, hermite, hermiteV, lowestY, headSil, bez3, bez3d, clamp01, lerp } from '../../lib/ep03-anim-g2.js';
import { screenGapPx } from '../../lib/ep03-set.js';
import { guestHandPoints } from '../../lib/figures.js';

const PATH = [V(-1.6, 0, -5.2), V(-4.0, 0, -0.6), V(-4.4, 0, 5.0)]; // hall mouth -> round the couch's left end -> toward Brody's back
const bez = (k) => { const a = PATH[0].clone().lerp(PATH[1], k), b = PATH[1].clone().lerp(PATH[2], k); return a.lerp(b, k); };
const CAM0 = [-4.4, 2.6, 3.6], LOOK0 = [-2.6, 3.9, -4.5], FOV = 64;
const CAM1 = [5.0, 3.8, 1.2], LOOK1 = [-4.0, 3.2, 0.2], FOV1 = 56;
export const CAMERA = { pos: CAM0, target: LOOK0, fov: FOV, end: { pos: CAM1, target: LOOK1, fov: FOV1 },
  label: "tracking Milo sprinting out of the hall mouth past the dark doorway, the monster's torso slice at frame left" };

export default async function (args) {
  if (segOf(args.params, 'S07').anim) return animated(args);
  return still(args);
}

// fix phase (look must_fix, B06's dark end): after the burst the sprint fell to frame luma 6.5-8 and his exit read as
// dark blocks among its limbs. Three cold lights with no source in the world (the S06 rim's colour):
//   rim:   on Milo from behind him (away from the lens, high), following his head, in over the burst (lf11-14)
//   back:  a soft pool on the kitchen's back wall at frame left (x -12), so his silhouette crosses a lit patch as he
//          leaves frame left; in during the whip (lf14-22)
//   edge:  a narrow, short-range cold edge on its frozen hands and fingers (both, from behind and screen right) for
//          the final hold; in lf14-22
// S07-end.png (lf24) is re-rendered with them; S07.png (lf9, before any of them) is unchanged.
const COLD = 0x7f97d8;
function coldLights(scene, guest, params) {
  const rim = new THREE.SpotLight(COLD, 0, 0, 0.5, 0.8, 1.6); scene.add(rim, rim.target);
  const back = new THREE.SpotLight(COLD, 0, 0, P(params, 'backAngle', 0.5), 0.95, 1.0);
  back.position.set(...P(params, 'backFrom', [-6.5, 9.0, 6.5])); back.target.position.set(...P(params, 'backAt', [-12, 4.4, 2.8])); scene.add(back, back.target);
  const gp = guestPointsP3(guest);
  const edge = [gp.tipL, gp.tipR].map((tip) => { const l = new THREE.SpotLight(COLD, 0, P(params, 'edgeRange', 3.4), 0.22, 0.6, 1.0);   // short range: it stops at the hand
    l.position.copy(tip.clone().add(V(...P(params, 'edgeOff', [-1.2, 0.8, -1.8])))); l.target.position.copy(tip); scene.add(l, l.target); return l; });
  for (const l of [rim, back, ...edge]) l.target.updateMatrixWorld();
  // k: 0..1 how far in; head: Milo's head (world), cam: the lens position
  const set = (kRim, kOn, head, cam) => {
    rim.intensity = P(params, 'rim', 22) * kRim; back.intensity = P(params, 'back', 30) * kOn;
    for (const l of edge) l.intensity = P(params, 'edge', 40) * kOn;
    if (head) { const away = head.clone().sub(cam).setY(0).normalize();
      rim.position.copy(head).addScaledVector(away, 3.0).add(V(0, 2.2, 0)); rim.target.position.copy(head).add(V(0, -1.4, 0)); rim.target.updateMatrixWorld(); }
  };
  return { set };
}

// ------------------------------------------------------------------------------------------------ step-3 still mode
// (S07.png, S07-end.png: unchanged; the animation passes through them at lf9 / lf24, see the report)
async function still({ W, H, params, renderer }) {
  const end = params.tag === 'end';
  const t = params.t ?? (end ? 0.8 : 0.3);
  const s = setupStateP3('S07', { beat: 'B06', t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  st.arm('creep', s.creep);
  st.brodyPose({ hug: 1, look: 0.42 });

  const k = P(params, 'k', 0.08 + 0.84 * (s.sprintK ?? 0));
  const milo = makeMilo(); scene.add(milo);
  const p = bez(k), p2 = bez(Math.min(1, k + 0.02)), dir = p2.clone().sub(p).setY(0).normalize();
  milo.position.copy(p); milo.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
  const r = milo.userData.rig, ph = end ? -1 : 1;                 // stride phase flips between the two frames
  // REVIEW: a sprint pose: a 0.35 forward lean, one knee driven high, the other leg pushing off behind, the arms pumping
  r.body.rotation.set(P(params, 'lean', 0.35), 0, 0);
  const kneeUp = P(params, 'kneeUp', 1.25), push = P(params, 'push', 0.7), pump = P(params, 'pump', 1.25);
  if (ph > 0) { r.legL.rotation.set(-kneeUp, 0, 0); r.legR.rotation.set(push, 0, 0); } else { r.legR.rotation.set(-kneeUp, 0, 0); r.legL.rotation.set(push, 0, 0); }
  if (ph > 0) { r.armR.rotation.set(-pump, 0, 0.12); r.armL.rotation.set(0.95, 0, -0.12); } else { r.armL.rotation.set(-pump, 0, -0.12); r.armR.rotation.set(0.95, 0, 0.12); }
  milo.position.y += 0.25;                                          // airborne between strides
  r.head.rotation.set(-0.3, end ? 0.35 : 0.15, 0);                  // head up against the lean, eyes flicking to the doorway
  setFace(milo, FACE_VARIANTS.miloScared); matteHair(milo); sockAlbedo(milo, 0.3);
  milo.updateMatrixWorld(true);

  const camera = mkCam(W, H, P(params, 'cam', end ? CAM1 : CAM0), P(params, 'look', end ? LOOK1 : LOOK0), P(params, 'fov', end ? FOV1 : FOV));
  const gp = guestPointsP3(st.guest);
  const mh = r.head.getWorldPosition(V(0, 0, 0));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: mh.clone().lerp(V(-5.6, 4.6, -1.5), 0.4), fill: P(params, 'fill', 0.8), hemi: P(params, 'hemi', 0.12) });
  L.finish();
  if (end) coldLights(scene, st.guest, params).set(1, 1, mh, camera.position);   // fix phase: the dark end's cold lights
  if (params.report) console.error('REPORT ' + JSON.stringify({ t, sprintK: s.sprintK, creep: s.creep, k: +k.toFixed(3), milo: p.toArray().map((x) => +x.toFixed(2)),
    px: pixels(camera, W, H, { miloHead: mh, miloFeet: p, gTipR: gp.tipR, gHead: gp.head, gShL: gp.shoulderL, gHips: gp.hips, tipL: gp.tipL, brodyHead: st.bh.centre }) }));
  return bake(renderer, scene, camera, W, H, { focus: mh, exposure: P(params, 'exposure', 1.6) });
}

// ------------------------------------------------------------------------------------------------ animation (S07, B06 0-1.6)
const LEAN = 0.35, FRONT = -0.9, BACK = 1.05;            // the stills: lean 0.35, legs -1.25 / +0.7 from the body
const ARM_F = -1.25, ARM_B = 0.95;                        // the stills' pump
const STEP = 5, LF_S = 9;                                 // 5-frame steps from the still at lf9 (lf24 = 3 steps on)
const kLin = (lf) => 0.08 + 0.84 * (lf / FPS) / 1.6;      // the step-3 path parameter (sprintK linear over 0-1.6)
const KDOT = 0.84 / 1.6 / FPS;                            // its rate per frame
// the launch (lf0-9): path parameter (rest, a tiny anticipation dip back, then constant acceleration into the run)
const K_LAUNCH = [[0, 0.1862, 0], [3, 0.1842, 0], [9, kLin(9), KDOT]];
// launch pose keys [lf, value, slope per frame]: lean, left leg (world angle), arms (from the body), head pitch
const LEAN_K = [[0, 0.95, 0], [3, 1.1, 0], [6, 0.72, -0.1], [9, LEAN, 0.025 * 2 * Math.PI / STEP]];
const LEGL_K = [[0, -0.5, 0], [3, -0.5, 0], [6, -0.66, -0.1], [9, FRONT, 0]];
const ARMR_K = [[0, -1.15, 0], [3, -0.25, 0], [6, -0.95, -0.12], [9, ARM_F, 0]];
const ARML_K = [[0, -1.15, 0], [3, -0.95, 0], [6, 0.45, 0.14], [9, ARM_B, 0]];
const HEADX_K = [[0, -0.85, 0], [3, -0.92, 0], [6, -0.55, 0.06], [9, -0.3, 0]];
const HEADY_K = [[0, 0.0, 0], [9, 0.15, 0.012], [24, 0.35, 0], [36, 0.15, -0.01], [47, 0.05, 0]];
const R_PLANT0 = 0.5, T_OFF = 7;
// the duck (extra lean) as he passes under its arm: 0 at the stills (lf9, lf24)
// fix phase (look must_fix, no-touch): a quicker duck out of the still (lf10: his head was 16 px INTO its knuckles on
// screen) and straightening earlier (lf18-22: its arm passed 4 px behind his neck in the whip); hand-to-head screen
// gaps now >= 28 px from lf10 on (left hand) and >= 53 px (right hand) at 1080. lf9 = S07.png is unchanged (6 px)
const DUCK_K = [[9, 0, 0.6], [11, 0.6, 0], [17, 0.3, -0.05], [20, 0, -0.02], [24, 0, 0]];
// the lens: locked to lf9, the arc round the couch's left end and along its front, CAM1 at lf24, easing on after
// the arc (lf9-24): round him on an orbit centred on his path (eased from rest at CAM0 to rest at CAM1), rising over the
// couch's back (its top is y 3.9) between its ends, so the lens never passes through it
const CAM_Y = [[9, CAM0[1], 0], [11, 4.8, 0.6], [13, 5.7, 0.2], [16, 5.9, 0], [19, 5.0, -0.4], [22, 4.05, -0.2], [24, CAM1[1], 0]];   // fix phase: lf11 4.3 -> 4.8 (rises off the knuckles quicker)
const ANG_P = 1.6;   // the orbit's angle lags its travel (it climbs first, then swings round): measured best for the screen gaps
// the aim: the keys (LOOK0 to lf9, LOOK1 at lf24) plus, between them, his chest's departure from where it is in the two
// stills (so the whip keeps him framed); exactly the stills' aims at lf9 and lf24
const LOOK_K = [[0, LOOK0, 0], [9, LOOK0, 0], [24, LOOK1, 0], [47, LOOK1, 0]];
const TRACK_K = [[0, 0, 0], [7, 0, 0], [12, 1, 0], [22, 1, 0], [30, 0, 0], [47, 0, 0]];
const FOV_K = [[0, FOV, 0], [9, FOV, 0], [24, FOV1, 0], [47, FOV1, 0]];

async function animated({ W, H, params, renderer }) {
  const SEG = SEGS.S07, f0 = SEG.frame0;
  const s = setupStateP3('S07', { beat: 'B06', t: 0.8 });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  const g = st.guest;
  st.brodyPose({ hug: 1, look: 0.42 });
  const milo = makeMilo(); scene.add(milo);
  setFace(milo, FACE_VARIANTS.miloScared); matteHair(milo); sockAlbedo(milo, 0.3);
  const r = milo.userData.rig;
  const legs = [r.legL, r.legR], arms = [r.armL, r.armR];
  const camera = mkCam(W, H, CAM0, LOOK0, FOV);

  // ---- the pose for a (fractional) local frame lf
  const tmp = new THREE.Vector3();
  const heading = (k) => { const d = bez3d(PATH, k).setY(0).normalize(); return d; };
  const hipOff = (lean) => 2 * Math.sin(lean);            // the hip pivot's lead over the root (the body pivots at the feet)
  // the sprint's step template (u = 0..5 frames from a front extreme): F = the leg in front at u0, B = the one behind
  const speedAt = (k) => bez3d(PATH, k).setY(0).length() * KDOT;          // world units per frame
  function stepAngles(u, k) {
    const rr = speedAt(k) / 2;                             // the stance sweep that matches his speed (leg length 2)
    const aF = hermite([[0, FRONT, 0], [2, -rr / 2, rr], [3, rr / 2, rr], [5, BACK, 0]], u);
    const aB = hermite([[0, BACK, 0], [3, 0.5, -0.3], [5, FRONT, 0]], u);
    return { aF, aB };
  }
  let yC = null;                                           // the stance height (the root's y with a foot flat on the floor)
  function place(k, lean, y) {                             // hip-led root position on the path
    const p = bez3(PATH, k), h = heading(k);
    milo.position.set(p.x, y, p.z).addScaledVector(h, hipOff(LEAN) - hipOff(lean));
    milo.rotation.set(0, Math.atan2(h.x, h.z), 0);
  }
  function setRig(lean, aL, aR, armL, armR, hx, hy) {
    r.body.rotation.set(lean, 0, 0);
    r.legL.rotation.set(aL - lean, 0, 0); r.legR.rotation.set(aR - lean, 0, 0);
    r.armL.rotation.set(armL, 0, -0.12); r.armR.rotation.set(armR, 0, 0.12);
    r.head.rotation.set(hx, hy, 0);
  }
  const ground = (objs) => { milo.position.y = 0; milo.updateMatrixWorld(true); return -lowestY(objs); };
  // the launch's planted right foot: its world position along the heading at lf0 (from the lf0 pose)
  let plantS = null;
  function rightAngleFromPlant(k, lean) {
    const p = bez3(PATH, k), h = heading(k);
    const hipS = p.clone().addScaledVector(h, hipOff(LEAN)).dot(h);       // the hip's along-track position (hip-led root)
    return Math.asin(Math.max(-1, Math.min(1, (hipS - plantS) / 2)));    // the foot 2 below the hip, at the plant
  }
  {
    const k = hermite(K_LAUNCH, 0), h = heading(k), p = bez3(PATH, k);
    plantS = p.clone().addScaledVector(h, hipOff(LEAN)).dot(h) - 2 * Math.sin(R_PLANT0);
  }
  function poseAt(lf) {
    const t = lf / FPS;
    const hy = hermite(HEADY_K, lf);
    if (lf < LF_S) {                                       // the scramble and the launch
      const k = hermite(K_LAUNCH, lf), lean = hermite(LEAN_K, lf);
      let aR;
      if (lf <= T_OFF) aR = rightAngleFromPlant(k, lean);
      else { const a7 = rightAngleFromPlant(hermite(K_LAUNCH, T_OFF), hermite(LEAN_K, T_OFF)), a7b = rightAngleFromPlant(hermite(K_LAUNCH, T_OFF - 0.05), hermite(LEAN_K, T_OFF - 0.05));
        aR = hermite([[T_OFF, a7, (a7 - a7b) / 0.05], [LF_S, BACK, 0]], lf); }
      place(k, lean, 0);
      setRig(lean, hermite(LEGL_K, lf), aR, hermite(ARML_K, lf), hermite(ARMR_K, lf), hermite(HEADX_K, lf), hy);
      const gy = ground([...legs, ...arms]);
      let y = gy;
      if (lf > T_OFF) y = Math.max(gy, hermite([[T_OFF, OFF.y, OFF.v], [LF_S, 0.25, 0]], lf)); // off the floor, up into the still's flight
      milo.position.y = y;
    } else {                                               // the sprint
      const k = kLin(lf);
      const n = Math.floor((lf - LF_S) / STEP), u = (lf - LF_S) - n * STEP;
      const { aF, aB } = stepAngles(u, k);
      const leftFront = n % 2 === 0;
      const duck = hermite(P(params, 'duckK', DUCK_K), lf);        // he ducks under its arm as he passes (0 at the stills)
      const lean = LEAN + 0.025 * Math.sin(2 * Math.PI * u / STEP) + duck;
      const armF = -0.15 - 1.1 * Math.cos(Math.PI * u / STEP), armB = -0.15 + 1.1 * Math.cos(Math.PI * u / STEP);
      place(k, lean, 0);
      setRig(lean, leftFront ? aF : aB, leftFront ? aB : aF, leftFront ? armB : armF, leftFront ? armF : armB, -0.3 - 0.7 * duck + 0.04 * Math.sin(2 * Math.PI * u / STEP), hy);
      const gy = ground(legs);
      // the hop is the HIP's (the body pivots at the feet: more lean lowers the hip, so the root rises by as much)
      const gq = (0.25 - yC) / 4, hipLift = 2 * Math.cos(LEAN) - 2 * Math.cos(lean);
      const fy = (u <= 2 ? 0.25 - gq * u * u : u >= 3 ? 0.25 - gq * (u - 5) * (u - 5) : yC - 0.03) + hipLift;
      milo.position.y = Math.max(gy, fy);
    }
    milo.updateMatrixWorld(true);
  }
  function groundAt(lf) { // the grounded root height at a launch frame, and its rate (per frame)
    const a = (x) => { const k = hermite(K_LAUNCH, x), lean = hermite(LEAN_K, x); place(k, lean, 0);
      setRig(lean, hermite(LEGL_K, x), rightAngleFromPlant(k, lean), hermite(ARML_K, x), hermite(ARMR_K, x), hermite(HEADX_K, x), 0); return ground([...legs, ...arms]); };
    const y = a(lf), y0 = a(lf - 0.05);
    return { y, v: (y - y0) / 0.05 };
  }
  function stanceHeight() { // the root's y when the stance leg is vertical-ish (u 2.5), the flight curve's floor
    const { aF, aB } = stepAngles(2.5, kLin(20));
    setRig(LEAN, aF, aB, ARM_F, ARM_B, -0.3, 0);
    return ground(legs);
  }

  const OFF = groundAt(T_OFF);                             // the take-off height and rate
  yC = stanceHeight();
  // ---- camera, light
  const chest = () => r.torso.getWorldPosition(V(0, 0, 0));
  poseAt(LF_S); const ch9 = chest(); poseAt(24); const ch24 = chest();
  const m9 = bez3(PATH, kLin(LF_S)), m24 = bez3(PATH, kLin(24));
  const polar = (c, m) => [Math.atan2(c[0] - m.x, c[2] - m.z), Math.hypot(c[0] - m.x, c[2] - m.z)];
  const [A0, R0] = polar(CAM0, m9), [A1, R1] = polar(CAM1, m24);
  const camPos = (lf) => {
    if (lf <= LF_S) return V(...CAM0);
    if (lf >= 24) return V(...CAM1);
    const e = hermite([[LF_S, 0, 0], [24, 1, 0]], lf);    // smooth 0 -> 1 (rest to rest)
    const c = m9.clone().lerp(m24, e);                     // the orbit's centre: his path, eased
    const ea = Math.pow(e, P(params, 'angP', ANG_P));
    const a = lerp(A0, A1, ea), rad = lerp(R0, R1, e) + P(params, 'bulge', 0) * Math.sin(Math.PI * e);
    return V(c.x + rad * Math.sin(a), hermite(P(params, 'camY', CAM_Y), lf), c.z + rad * Math.cos(a));
  };
  const camAt = (lf) => { // call after poseAt(lf)
    camera.position.copy(camPos(lf)); camera.fov = hermite(FOV_K, lf);
    const ref = ch9.clone().lerp(ch24, clamp01((lf - LF_S) / 15)), w = hermite(TRACK_K, lf);
    tmp.fromArray(hermiteV(LOOK_K, lf)).addScaledVector(chest().sub(ref), w);
    camera.lookAt(tmp); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  };
  poseAt(LF_S); camAt(LF_S);
  const mh0 = r.head.getWorldPosition(V(0, 0, 0));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: mh0.clone().lerp(V(-5.6, 4.6, -1.5), 0.4), fill: P(params, 'fill', 0.8), hemi: P(params, 'hemi', 0.12) });
  L.finish();
  poseGuest(g, f0 / FPS + 0.8);
  const cold = coldLights(scene, g, params);
  const ramp = (x, a, b) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const setState = (t) => {
    const lf = t * FPS;
    poseGuest(g, f0 / FPS + t);
    poseAt(lf); camAt(lf);
    const mh = r.head.getWorldPosition(V(0, 0, 0));
    cold.set(ramp(lf, 11, 14), ramp(lf, 14, 22), mh.clone(), camera.position);
    darkFillFollow(L.fill, camera, mh.lerp(V(-5.6, 4.6, -1.5), 0.4));
  };
  // 12 where he bursts at the lens (lf9.5-12.5: his face crosses ~150 px a frame; 6 strobes the eyes into dashes)
  const subs = (t) => { const lf = t * FPS; return lf < 3.5 ? 2 : lf >= 9.5 && lf <= 12.5 ? P(params, 'subsBurst', 12) : P(params, 'subs', 6); };
  if (params.report) {
    const rows = [];
    const couch = new THREE.Box3(V(-3.55, 0, 1.6), V(4.55, 3.9, 4.95));
    for (let lf = 0; lf < SEG.frames; lf++) {
      setState(lf / FPS);
      const sil = headSil(milo);
      const fl = new THREE.Vector3(), fr = new THREE.Vector3();
      const foot = (leg) => { const b = new THREE.Box3().setFromObject(leg), q = leg.localToWorld(V(0, -2, 0)); return [+b.min.y.toFixed(3), +q.x.toFixed(3), +q.z.toFixed(3)]; };
      if (params.debugLf === lf) {
        const pr = (q) => { const v = q.clone().project(camera); return [Math.round((v.x + 1) / 2 * W), Math.round((1 - v.y) / 2 * H)]; };
        const sp = sil.map(pr), xs = sp.map((a) => a[0]), ys = sp.map((a) => a[1]);
        const fyy = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
        let best = null;
        for (const { p: hp, r: rr } of guestHandPoints(g, 'L', { n: 6 })) { const q = pr(hp); const depth = -hp.clone().applyMatrix4(camera.matrixWorldInverse).z; const rp = rr * fyy / Math.max(0.1, depth);
          for (const a of sp) { const d = Math.hypot(a[0] - q[0], a[1] - q[1]) - rp; if (!best || d < best.d) best = { d, q, a, rp, depth }; } }
        console.error('DEBUG best ' + JSON.stringify(best));
        const hpts = guestHandPoints(g, 'L', { n: 3 }); let b3 = null;
        for (const { p: hp } of hpts) for (const q of sil) { const d = q.distanceTo(hp); if (!b3 || d < b3.d) b3 = { d, hand: hp.toArray().map((x) => +x.toFixed(2)), head: q.toArray().map((x) => +x.toFixed(2)) }; }
        console.error('DEBUG 3D ' + JSON.stringify(b3) + ' miloPos ' + JSON.stringify(milo.position.toArray().map((x) => +x.toFixed(2))));
        console.error('DEBUG sil bbox ' + JSON.stringify([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]) + ' head ' + JSON.stringify(pr(r.head.getWorldPosition(V(0, 0, 0)))) + ' headW ' + JSON.stringify(r.head.getWorldPosition(V(0, 0, 0)).toArray()));
      }
      rows.push({ lf, ep: f0 + lf, k: +(lf < LF_S ? hermite(K_LAUNCH, lf) : kLin(lf)).toFixed(4), rootY: +milo.position.y.toFixed(3),
        footL: foot(r.legL), footR: foot(r.legR), handMinY: +lowestY(arms).toFixed(3),
        gap3: +Math.min(...guestHandPoints(g, 'L', { n: 3 }).map(({ p: hp, r: rr }) => Math.min(...sil.map((q) => q.distanceTo(hp))) - rr)).toFixed(2),
        gapL: +screenGapPx(camera, W, H, g, 'L', null, { sil }).toFixed(0), gapR: +screenGapPx(camera, W, H, g, 'R', null, { sil }).toFixed(0),
        camCouch: +couch.distanceToPoint(camera.position).toFixed(2), cam: camera.position.toArray().map((x) => +x.toFixed(2)),
        px: pixels(camera, W, H, { head: r.head.getWorldPosition(V(0, 0, 0)), feet: milo.position.clone(), tipL: guestPointsP3(g).tipL, tipR: guestPointsP3(g).tipR, gHead: guestPointsP3(g).head }) });
    }
    console.error('REPORT ' + JSON.stringify(rows));
  }
  const job = animBake(renderer, scene, camera, W, H, { focus: () => r.head.getWorldPosition(V(0, 0, 0)), exposure: P(params, 'exposure', 1.6), setState, subs });
  return job;
}
