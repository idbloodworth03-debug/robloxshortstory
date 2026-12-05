// S02 (Part 3; B01 from 0.5 s, and B03): low past Brody's right shoulder, up into Milo's dark doorway. The stooped,
// door-wide shape fills the doorway (REF-P3 'milo-dark' staging), its LEFT hand on the latch-side casing: three long
// gray fingers, one joint too many, curl round the frame (B01 0.6-0.9 s, slowly, in the dark: its only motion here).
// A local three.js storyboard mockup (not AI output, not a final frame).
// START (S02.png, B01 t 0.5): the fingers lie back across the casing (curl 0).
// END (S02-end.png, B01 t 0.95): curled round its edge (curl 1).
// B03 (S02-b03.png, B03 t 1.55, 'tall'): Brody tips his head back and swings his arms open for a hug (mid-swing, hug 0.5:
//   at 1.0 his right arm, wristband and all, fills this lens); it doesn't move.
// FRAMING: the lens sits low and right of Brody, so only his right shoulder and arm are a foreground edge at frame left;
//   the fingers lie across the latch-side casing at frame right (y ~990 at 1080x1920, tips x ~870, clear of the right
//   UI); its head and peephole at frame left (x ~220, y ~580).
// LIGHT 'dark' only: the render fill from the lens side (REF milo-dark: fill 0.6 at its chest, hemi 0.09), exposure 2.0.
//   No lit window in Milo's room (bible: any in-world light would hold it).
// NOTE (report): from a lens this low, its ducked head projects ABOVE the door head (its head is 4.4 units out into the
//   room, under the ceiling, not under the trim); the door head reads behind its shoulders.
// REVIEW (step 3): B01 (S02, S02-end): Brody is 3.8 out from the threshold and 2.4 to its hinge side (frame left),
//   backing away after S01-end's first step back (no teleport from the knob to his spot); B03 he is back on his spot.
//   The curl starts lifted off the casing and splayed, then wraps joint by joint (gripFrame from/spread). Fill 0.8,
//   centred between its chest and the hand. B03: the lens back and right (CAM_B03), hug 0.8, so his arms read in
//   silhouette and no limb is within 1.5 of the lens.
// ANIMATION (step 4; params.segment 'S02a' | 'S02b'; the still mode above is unchanged and renders the approved stills):
//   S02a (B01 0.5-1.93, 43 frames): the monster through poseGuest only (the curl f18-f27 = local f3-f12; nothing else of
//     it moves). Brody (STEP 4 FIX, the monster rule): the stills' 3.8 out puts his right arm INSIDE its hanging right
//     hand (3D overlap, measured) and his beanie under its chin; he is moved back to 6.3 -> 6.9 out (>= 0.5 clear of
//     it in 3D at every frame) and the lens pulled back 1.8 (CAM_A, near the room's south wall) and tightened (fov 62)
//     so the framing still reads as S02.png: his wristband hand the foreground edge at frame left (~1.0 further to the
//     hinge side, so his hand is clear of its hanging right hand on screen, not 'holding' it as in the stills), the
//     shape filling the doorway, its fingers on the latch-side casing at frame right. He is still recoiling from the door (S01-end's
//     first step back carried on): two quick steps back f0-f12 (motion blur), a lean back, then he plants and calls
//     'Milo?' (f14, a chin-up push of the head and shoulders with its apex on the onset), then holds, breathing.
//   S02b (B03 0-2.37, 71 frames): 'S02 again': S02a's lens (S02-end's framing) on the cut; he starts where S04 left him
//     (7.5 out, 2.8 to the hinge side, turned to the lens) and on 'Bro.' (f7) tips his head back, looking up and up
//     (overshoot, settle); then he backpedals to his spot in six quick steps (f9-f32, motion blur) and the lens trucks
//     right and up with him (f9-f37, EASE.inOut) onto the B03 lens (CAM_B03, S02-b03's), locked from f38; a breath-in
//     anticipation (arms tuck, a small dip) and on 'tall' (f41) swings his arms open for the hug (EASE.inOut to 1 with
//     a 6% overshoot, S02-b03's 0.8 on f47, settled ~f60, held to the cut with breath). The shape doesn't move.
// params: { tag: '' | 'end' | 'b03', beat, t, cam, look, fov, fill, hemi, exposure, backTo, side, hug, report;
//           animation: segment, seg, camA, lookA, fovA }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, DOORS, doorPt } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, guestFingertip } from './s0110-stage.js';
import { poseGuest } from '../../lib/ep03-guest-pose.js';
import { screenGap, gesture } from '../../lib/ep02-anim-open.js';
import { settleTo } from '../../lib/anim-g4.js';
import { G1, liveShot, brodyFigure, footsteps, rootPath, subAt, zeroOsc, bump, hugArms, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g1.js';

const CAM = [-3.2, 3.6, 7.8], LOOK = [-5.5, 5.0, -1.5], FOV = 67;
// B03 (REVIEW): the lens back and right so his swinging arms read as a silhouette (no limb within 1.5 of it), hug 0.8
const CAM_B03 = [-0.4, 4.8, 9.8], LOOK_B03 = [-6.0, 4.8, -1.5], FOV_B03 = 62, HUG_B03 = 0.8;
const CURL_FROM = [-0.3, -0.12, 0.05, 0.05], BACK_TO = 3.8, SIDE = -2.4;
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: "low past Brody's right shoulder up into the dark doorway: the stooped shape, its fingers curling round the latch-side frame" };

// S02a's lens (STEP 4 FIX): CAM pulled back toward the south wall and tightened, so he can stand clear of its reach
const CAM_A = [-3.2, 3.4, 9.6], LOOK_A = [-6.2, 5.0, 0.0], FOV_A = 62;
const A_FROM = { u: -3.5, w: 6.3 }, A_TO = { u: -3.4, w: 6.9 };   // S02a: still backing away (>= 0.5 clear of it in 3D; his
// hand clear of its hanging right hand on screen)
const AU = (params) => P(params, 'au', 0);   // (tuning) extra hinge-side offset for S02a
const B_FROM = { u: -2.8, w: 7.5, yawOff: 0.5, headYaw: -0.45, look: 0.4 }; // S02b f0 = S04's Brody

export default async function ({ W, H, params, renderer }) {
  if (params.segment === 'S02a' || params.segment === 'S02b') return animate({ W, H, params, renderer });
  const tag = params.tag || '';
  const beat = params.beat || (tag === 'b03' ? 'B03' : 'B01');
  const t = params.t ?? (tag === 'b03' ? 1.55 : tag === 'end' ? 0.95 : 0.5);
  const s = setupStateP3('S02', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  const st = stageMiloDoor(scene, { W, H });
  // REVIEW: the curl starts with the fingers lifted off the casing and splayed (not flat), then wraps joint by joint
  // round its edge (gripFrame's solved wrap at curl 1)
  st.arm('grip', s.curlK, { from: CURL_FROM, spread: 0.14 * (1 - s.curlK) }); // B01: 0 -> 1 over 0.6-0.9 s; B03: 1
  const look = beat === 'B03' ? 0.5 - 0.08 * s.hugK : 0.5;      // he tips his head back on 'tall'
  const hug = beat === 'B03' ? P(params, 'hug', HUG_B03) : s.hugK;
  st.brodyPose({ hug, look });
  // B01 (REVIEW: no teleport from S01's knob): he is backing away from the threshold, 3.5 out from it (S01-end's first
  // step back carried on); in B03 he is back on his spot (S02-b03, S04, S05-b06, S08 keep it)
  const D = DOORS.milo, out0 = st.brody.position.clone().sub(doorPt(D, 0, 0, 0)).dot(D.n);
  if (beat === 'B01') { st.brody.position.addScaledVector(D.n.clone().setY(0).normalize(), P(params, 'backTo', BACK_TO) - out0).addScaledVector(D.t, P(params, 'side', SIDE)); st.brody.updateMatrixWorld(true); }
  const brodyOut = st.brody.position.clone().sub(doorPt(D, 0, 0, 0)).dot(D.n);
  const b03 = beat === 'B03';
  const camera = mkCam(W, H, P(params, 'cam', b03 ? CAM_B03 : CAM), P(params, 'look', b03 ? LOOK_B03 : LOOK), P(params, 'fov', b03 ? FOV_B03 : FOV));
  const gp = guestPointsP3(st.guest);
  // REVIEW: the fill a little up (0.8) and centred lower, between its chest and the hand on the casing, so the curl reads
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: gp.head.clone().add(V(0, -1.5, 0)).lerp(st.grip0.knuckle, 0.6), fill: P(params, 'fill', 0.8), hemi: P(params, 'hemi', 0.09) });
  L.finish();
  const tip = guestFingertip(st.guest, 'L', 1);
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, curlK: s.curlK, hugK: hug, brodyOut: +brodyOut.toFixed(2), camToBrody: +camera.position.distanceTo(st.bh.centre).toFixed(2), ...pixels(camera, W, H, { top: gp.top, peep: gp.peephole, tip, knuckle: st.grip0.knuckle, lintel: doorPt(DOORS.milo, 0, 7.25, 0), brodyHead: st.bh.centre }) }));
  return bake(renderer, scene, camera, W, H, { focus: st.grip0.knuckle, exposure: P(params, 'exposure', 2.0) });
}

// ------------------------------------------------------------------------------------------------ step 4: animation
async function animate({ W, H, params, renderer }) {
  const id = params.segment, seg = G1[id], A = id === 'S02a';
  const s = setupStateP3('S02', { beat: seg.beat, t: seg.beatT0 });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  const st = stageMiloDoor(scene, { W, H });
  const epT = (tt) => seg.frame0 / 30 + tt;
  poseGuest(st.guest, epT(0));
  const D = DOORS.milo, BYAW = st.brody.rotation.y;
  const fig = brodyFigure(st.brody), r = fig.r;
  const gp = guestPointsP3(st.guest);
  const at = (u, w) => doorPt(D, u, 0, w);
  const camA = [P(params, 'camA', CAM_A), P(params, 'lookA', LOOK_A), P(params, 'fovA', FOV_A)];
  const camera = mkCam(W, H, ...camA);
  // S02b: S02a's lens (S02-end's framing) until he starts back, then it trucks right and up with him onto the B03 lens
  const TRUCK = [0.3, 1.25];
  const camAt = (tt) => {
    if (A) return;
    const k = EASE.inOut(remap(tt, TRUCK[0], TRUCK[1]));
    camera.position.copy(v3(camA[0])).lerp(v3(CAM_B03), k);
    camera.fov = lerp(camA[2], FOV_B03, k);
    camera.lookAt(v3(camA[1]).lerp(v3(LOOK_B03), k)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  };
  let poseBrody;
  if (A) {
    // --- S02a: two quick steps back (f0-f12), plant, 'Milo?' at f14, hold
    const p0 = at(A_FROM.u + AU(params), A_FROM.w), p1 = at(A_TO.u + AU(params), A_TO.w);
    const root = rootPath({ x: p0.x, z: p0.z, yaw: BYAW }, { x: p1.x, z: p1.z, yaw: BYAW + 0.04 }, 0, 0.4, EASE.out);
    const feet = footsteps(fig, root, [{ foot: 'R', t0: -0.04, t1: 0.2 }, { foot: 'L', t0: 0.16, t1: 0.4 }], { start: 0, lift: 0.28 });
    const CALL = 0.467;
    poseBrody = (tt) => {
      const R = root(tt);
      fig.rest({ x: R.x, z: R.z, yaw: R.yaw, look: 0.5 });
      const back = Math.sin(Math.PI * remap(tt, -0.1, 0.45));                          // recoil lean, eased out by f13
      r.body.rotation.x -= 0.07 * back;
      r.armR.rotation.z -= 0.12 * back; r.armL.rotation.z += 0.12 * back;              // arms out for balance
      r.armR.rotation.x += 0.1 * Math.sin(Math.PI * 2 * remap(tt, -0.04, 0.4)); r.armL.rotation.x -= 0.1 * Math.sin(Math.PI * 2 * remap(tt, -0.04, 0.4));
      const call = gesture(tt, CALL, { pre: 0.1, rise: 0.12, antic: 0.25, over: 0.15, settle: 0.3, hold: 0.25 }); // 'Milo?'
      r.head.rotation.x -= 0.06 * call; r.body.rotation.x += 0.035 * call; r.body.position.y += 0.03 * call;
      fig.idle(tt, { amt: 0.6, Ts: 0, rate: 2.6 });
      fig.plant(feet(tt));
    };
  } else {
    // --- S02b: square up, 'Bro.' look-up (f7), backpedal to the spot (f9-f32), anticipation, the hug on 'tall' (f41)
    const p0 = at(B_FROM.u, B_FROM.w), spot = st.spot;
    const to = gp.head.clone().sub(V(p0.x, 0, p0.z));
    const yaw0 = Math.atan2(to.x, to.z) + B_FROM.yawOff;
    const BRO = 0.2233, TALL = 1.3533, STILL = 1.5533;
    const root = rootPath({ x: p0.x, z: p0.z, yaw: yaw0 }, { x: spot.x, z: spot.z, yaw: BYAW }, 0.28, 1.08, EASE.inOut);
    const plan = [{ foot: 'L', t0: 0.28, t1: 0.46 }, { foot: 'R', t0: 0.4, t1: 0.58 }, { foot: 'L', t0: 0.52, t1: 0.7 }, { foot: 'R', t0: 0.64, t1: 0.82 }, { foot: 'L', t0: 0.76, t1: 0.94 }, { foot: 'R', t0: 0.88, t1: 1.08 }];
    const feet = footsteps(fig, root, plan, { start: 0, lift: 0.3 });
    const hugState = (tt) => EASE.inOut(remap(tt + seg.beatT0, 1.35, 1.75));     // the state's hugK (S02-b03's look)
    poseBrody = (tt) => {
      const R = root(tt);
      // his face stays on its head while he moves (the head turns, the body follows the root), then squares to S02-b03
      const toH = gp.head.clone().sub(V(R.x, 0, R.z));
      const faceYaw = Math.atan2(toH.x, toH.z);
      const yaw = R.yaw;
      const headYaw = (faceYaw - yaw) * (1 - EASE.inOut(remap(tt, 0.95, 1.25)));
      const bro = gesture(tt, BRO, { pre: 0.08, rise: 0.14, antic: 0.2, over: 0.22, settle: 0.3, hold: 1 }); // 'Bro.'
      const look = lerp(B_FROM.look, 0.5, bro) - 0.08 * hugState(tt);
      const h = settleTo(tt, TALL, 1.68, { over: 0.06, settle: 0.3, ease: EASE.inOut });
      fig.rest({ x: R.x, z: R.z, yaw, look, headYaw, hug: h });
      const walk = Math.sin(Math.PI * remap(tt, 0.28, 1.12));
      r.body.rotation.x -= 0.06 * walk;                                              // leaning back as he backpedals
      const sw = Math.sin(Math.PI * 2 * remap(tt, 0.28, 1.08) * 2) * walk;           // arm swing with the steps
      if (h < 0.02) { r.armR.rotation.x += 0.18 * sw; r.armL.rotation.x -= 0.18 * sw; r.armR.rotation.z -= 0.08 * walk; r.armL.rotation.z += 0.08 * walk; }
      // anticipation: a breath in, the arms tuck in and down (1.18-1.35), then the swing
      const ant = Math.sin(Math.PI * remap(tt, 1.16, 1.4)) * (tt < 1.4 ? 1 : 0);
      r.armR.rotation.z += 0.1 * ant; r.armL.rotation.z -= 0.1 * ant; r.armR.rotation.x += 0.12 * ant; r.armL.rotation.x += 0.12 * ant;
      r.body.position.y -= 0.05 * ant; r.head.rotation.x += 0.04 * ant;
      r.body.rotation.x -= 0.03 * Math.sin(Math.PI * remap(tt, 1.4, 1.95));           // the chest opens with the swing
      fig.idle(tt, { amt: 0.5, Ts: STILL, rate: 2.8 });
      fig.plant(feet(tt));
    };
  }
  poseBrody(0); camAt(0);
  // the fill where the approved stills had it (it hangs off the lens position): S02a from S02.png's lens (its lens is
  // pulled back, the light is not), S02b from S02-b03's (so f47 matches S02-b03)
  const fillFrom = { position: v3(A ? CAM : CAM_B03).clone() };
  const fillAt = gp.head.clone().add(V(0, -1.5, 0)).lerp(st.grip0.knuckle, 0.6);
  const L = lightState(renderer, scene, apt, 'dark', { camera: fillFrom, at: fillAt, fill: P(params, 'fill', 0.8), hemi: P(params, 'hemi', 0.09) });
  L.finish();
  // fix phase (look must_fix, S02a -> S02b): the same lens came back ~30% darker at f158 (the fill pinned to S02-b03's
  // lens from S02b's first frame). S02b's fill now starts where S02a's hangs (off S02.png's lens: darkAmbient's rule,
  // 2.2 up and 1.5 back from the lens) and slides to the B03 pin over the truck (local f9 -> f37, eased), so f158
  // matches f57 and f47 still matches S02-b03.png.
  let fillSlide = () => {};
  if (!A && L.fill) {
    const fromOf = (c) => v3(c).add(V(0, 2.2, 0)).addScaledVector(v3(c).sub(fillAt).setY(0).normalize(), 1.5);
    const fA = fromOf(CAM), fB = fromOf(CAM_B03);
    fillSlide = (tt) => { L.fill.position.copy(fA).lerp(fB, EASE.inOut(remap(tt * 30, 9, 37))); L.fill.lookAt(fillAt); L.fill.updateMatrixWorld(); };
    fillSlide(0);
  }
  if (params.report) console.error('REPORT ' + JSON.stringify({ id, cam: camera.position.toArray() }));
  const report = (tt) => { if (!params.report) return; console.error('GAP ' + tt.toFixed(3) + ' ' + screenGap(camera, W, H, [st.brody], [st.guest]).toFixed(1) + ' px@' + W + ' his right arm vs its right hand ' + screenGap(camera, W, H, [st.brody.userData.rig.armR], [st.guest.userData.rig.armR.getObjectByName('WRIST') || st.guest.userData.rig.armR]).toFixed(1) + ' brody ' + st.brody.position.toArray().map((x) => +x.toFixed(2))); };
  return liveShot(renderer, scene, camera, W, H, {
    focus: st.grip0.knuckle, ap: 0.0004, exposure: P(params, 'exposure', 2.0), bloom: { strength: 0.3, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 },
    sub: A ? subAt([[0, 12, 3]]) : subAt([[5, 8, 2], [9, 56, 3]]),
    setState(tt) { camAt(tt); fillSlide(tt); poseGuest(st.guest, epT(tt)); poseBrody(tt); report(tt); },
  });
}
