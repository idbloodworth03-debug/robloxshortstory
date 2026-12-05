// S11 (Part 3, B10 0:28.92 -> B11 0.52 s, 3.61 s): Brody and the kitchen chair at its frozen head, DAYLIGHT. A local
// three.js storyboard mockup (not AI output, not a final frame).
// The monster is the one frozen reach of B07-B15 (S11-S20-lib frozenMiloGuest = REF-P3 'milo-dawn', the same numbers as
// S08-S10): stooped through Milo's doorway, feet on the threshold, its head out in the room at (-6.6, 6.93, 0.4), the
// brass peephole facing down-forward (lens axis (0, -0.39, 0.92)); its left arm still reaching where Brody stood in B07.
// It is lit (daylight from the bare window) and never moves.
// FRAMES (params.tag):
//   ''     S11.png      B10 t 0.64 ('peephole'): Brody on the floor under its head, beside the kitchen chair he has
//                       dragged over, ONE FINGER UP (the rules-lawyer): his left arm raised, a finger on the block hand
//                       (the right arm with the wristband hangs, out of shot); he grins up at its head. The name tag
//                       goes left of his head, over its dark sleeve.
//   'end'  S11-end.png  B11 t 0.40 (also B10 from 2.05 s, the same pose): he has stepped up on the chair and leans in from
//                       the hips, his face craned to its brass peephole, one eye a finger's width off the brass (the
//                       real gap, Brody's head and beanie against its head and flange, is reported: >= 0.15 everywhere).
//                       His arms: the first pose that clears its arm by 0.25 (clearArms). Perfectly still. Cut on
//                       'Pitch' to S12.
// CAMERA: from the kitchen side. Start (START_CAM): low and level, Brody's face above the caption band; on 'face' it
// cranes up with him to the lens height (CAMERA), a near-profile two-shot along the gap (see CAMERA): its
// head frame left, the brass lens on its right side, Brody's face frame right, the air between them against the room.
// (The beat sheet places Brody's line frame left, pan -0.2: from frame left you would look into his back or through its
// arm.) The upper kitchen cabinets around the lens are hidden (an off-camera cheat).
// LIGHT: 'day' (k 0.3), the key from the bare window at z 6.6 (outside the cabinets), the day hemi fill on his face.
import * as THREE from 'three';
import {
  makeApartmentP3, setupStateP3, lightState, makeBrodyP3, V, guestPointsP3, CHAIR, doorwayCheck, DOORS,
} from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, leanToLens, realHeadGap, bow, faceDir, isRib, under, layoutFlags, hideInside, UPPER_CABINETS, clearArms, facePt } from './S11-S20-lib.js';
import { makeGuest, poseGuest } from '../../lib/ep03-guest-pose.js';
import {
  segOf, SEGS, FPS, F, spline, eased, zeroWave, bump, animBake, subsFor, restSoles, plantLegs, footPath, feetBase, placeFeet, setJoints,
  lerpAngle, aimBlend, EASE, remap, clamp01, lerp,
} from '../../lib/ep03-anim-g4.js';

export const CAMERA = { pos: [-11.9, 6.3, 1.2], target: [-6.6, 6.0, 1.4], fov: 62, label: 'S11' };
// the start frame (B10, Brody on the floor): lower and wider; the camera cranes up to CAMERA as he steps up on 'face'
export const START_CAM = { pos: [-11.9, 4.8, 1.2], target: [-6.6, 4.9, 1.4], fov: 70 };
// the lean (solved once; the chair stands where his feet land)
export const LEAN = { psi: -2.618, a: -0.45, e: 0.15, dist: 0.42, phi: 0.8, ex: -0.18 };
const TAGS = { '': { beat: 'B10', t: 0.64 }, end: { beat: 'B11', t: 0.4 } };

// a finger on Brody's block hand (the rules-lawyer's one finger up): a small skin box out of the hand's end
function addFinger(brody, side = 'R') {
  const arm = brody.userData.rig['arm' + side];
  let hand = null; arm.traverse((o) => { if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (Math.abs(b.max.y - b.min.y - 0.42) < 0.03 && (!hand || o.position.y < hand.position.y)) hand = o; });
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.2), hand.material); f.name = 'FINGER';
  f.position.set(0.12, hand.position.y - 0.21 - 0.22, 0.12); f.castShadow = true; arm.add(f);
  return f;
}

export default async function ({ W, H, params, renderer }) {
  if (segOf(params, 'S11').anim) return animated({ W, H, params, renderer });
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S11: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: T.t };
  const scene = new THREE.Scene();
  const s0 = setupStateP3('S11', { beat: T.beat, t: T.t });
  const apt = makeApartmentP3(s0); scene.add(apt);
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest, gr = guest.userData.rig, gp = F.gp;
  // REVIEW: from this lens the left (reaching) sleeve's dark cuff band is seen edge-on and drew a thin black rod from its
  // sleeve down to Brody's beanie (read as a string joining them). Hidden for S11 only; the sleeve mouth stays navy.
  if (tag !== 'end') gr.armL.children.forEach((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x0c1022) o.visible = false; });
  const C0 = tag === 'end' ? CAMERA : START_CAM;
  const camPos = v3(P(params, 'cam', C0.pos)), camLook = v3(P(params, 'look', C0.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', C0.fov));
  // Brody: solve the lean (both frames: the chair stands where his feet land in it)
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const lean = { ...LEAN, ...(params.lean || {}) };
  const sol = leanToLens(brody, guest, { ...lean, cam: camPos });
  const chairRotY = lean.psi; // the seat's front the way he faces, the back behind his heels
  const s = { ...s0, chair: 'doorway', chairPos: sol.chairPos.clone(), chairRotY };
  apt.userData.apply(s);
  rep.lean = { ...lean, bow: +sol.bow.toFixed(3), chair: sol.chairPos.toArray().map((x) => +x.toFixed(2)) };
  if (tag === 'end') {
    // the arms: behind his back if they clear its hand by 0.25, else the first natural pose that does
    rep.arms = clearArms(brody, meshObbs(guest));
  } else {
    // on the floor beside the chair, looking up at its head, the right arm (the wristband) up with one finger raised
    const spot = v3(P(params, 'spot', [-6.4, 0, 2.0]));
    brody.position.copy(spot); brody.rotation.set(0, P(params, 'byaw', -1.9), 0); bow(brody, 0);
    // the finger goes up on his LEFT hand (his right arm, with the orange wristband, hangs on the camera side)
    const fs = P(params, 'fside', 'L'), hang = fs === 'L' ? br.armR : br.armL, up = fs === 'L' ? br.armL : br.armR;
    hang.rotation.set(0.1, 0, fs === 'L' ? 0.08 : -0.08);
    up.rotation.set(P(params, 'fx', -2.8), 0, P(params, 'fz', -0.35) * (fs === 'L' ? 1 : -1)); addFinger(brody, fs);
    brody.updateMatrixWorld(true);
    const hc = br.head.getWorldPosition(V(0, 0, 0));
    faceDir(brody, gp.peephole.clone().sub(hc).lerp(camPos.clone().sub(hc).normalize().multiplyScalar(gp.peephole.distanceTo(hc)), P(params, 'toCam', 0.6)));
  }
  // checks: no contact (oriented boxes, the real head gap), the chair clear of it
  const gAll = meshObbs(guest);
  const bodyGap = minGap(meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE' && !under(o, br.head)), gAll);
  const headRest = minGap(meshObbs(br.head, (o) => !isRib(o) && o.name !== 'FACE'), meshObbs(guest, (o) => !under(o, gr.head)));
  const hg = realHeadGap(brody, guest);
  const chairGap = minGap(meshObbs(apt.userData.chair), gAll);
  rep.gaps = { body: +bodyGap.gap.toFixed(3), bodyPair: bodyGap.pair, headToArm: +headRest.gap.toFixed(3), head: +hg.min.toFixed(3), headWhere: hg.where, chair: +chairGap.gap.toFixed(3) };
  if (tag === 'end') rep.eyeToBrass = +sol.eye.distanceTo(gp.peephole).toFixed(3);
  // the upper kitchen cabinets: the lens stands in them (an off-camera cheat, behind the camera)
  rep.hidden = hideInside(apt, ...UPPER_CABINETS);
  // light: daylight from the bare window
  const light = lightState(renderer, scene, apt, 'day', { at: v3(P(params, 'keyAt', [-6.7, 6.2, 1.2])), intensity: P(params, 'key', 60), hemi: P(params, 'hemi', 0.6), k: 0.3,
    from: v3(P(params, 'from', [-11.3, 6.7, 6.6])), angle: P(params, 'angle', 0.6), penumbra: 0.8 });
  light.finish();
  const bh = br.head.getWorldPosition(V(0, 0, 0));
  rep.px = pixels(camera, W, H, { brodyHead: bh, brodyEye: tag === 'end' ? sol.eye : null, peep: gp.peephole, head: gp.head, top: gp.top, shL: gp.shoulderL, shR: gp.shoulderR, tipL: gp.tipL, chair: sol.chairPos.clone().setY(CHAIR.seatY), handR: br.armR.localToWorld(V(0, -1.9, 0)), handL: br.armL.localToWorld(V(0, -1.9, 0)) });
  { const hc = br.head.getWorldPosition(V(0, 0, 0)), fn = V(0, 0, 1).transformDirection(br.head.matrixWorld); rep.faceToCamDeg = +THREE.MathUtils.radToDeg(fn.angleTo(camPos.clone().sub(hc).normalize())).toFixed(0); rep.faceN = fn.toArray().map((x) => +x.toFixed(2)); }
  rep.layout = layoutFlags(rep.px, ['brodyHead', 'brodyEye', 'peep', 'head', 'handR', 'handL']);
  rep.doorway = doorwayCheck(guest, apt, DOORS.milo, { ignore: ['chair'] }).ok;
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: tag === 'end' ? sol.eye : bh, aperture: P(params, 'ap', 0.0004), exposure: P(params, 'exposure', 0.95),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 } });
}

// ============================================================================================ step 4: the animation
// The S11 segment of edit/timeline.json (episode f868-f974, 107 frames: B10 and B11's first 0.49 s, cut on 'Pitch').
// Local three.js toy-figure animation (not AI output). Still mode above is untouched (render.js passes no segment).
// THE MONSTER is posed only by lib/ep03-guest-pose.js poseGuest(guest, 868 / 30 + t), every sub-frame: the frozen S08
// reveal pose throughout (it never moves; head, peephole and feet are the stills' to the pixel; its reaching hand is
// where the S08 reveal put it, which the timeline's reconciliation says wins over frozenMiloGuest's).
// Its frozen left arm hangs over the chair (about y 6.2 above the seat) and its head over his spot: Brody can never
// stand up straight on the chair, and the straight way up onto the seat is blocked at every height. A search over his
// yaw and bow per half frame (along candidate feet paths) found one way that stays clear: two steps back and round to
// face the lens, then a hop up BESIDE the chair (x -7.4) and across onto the seat, bowed under its arm the whole way.
// Clearances (3D, every half frame): body to it >= 0.13, beanie to its head >= 0.17, head to its arm >= 0.18.
// BRODY (local frames; timeline events in brackets):
//   f0-f8    [chair-scrape f0] standing on his spot under its head, he hooks the kitchen chair's front leg with his left
//            foot (looking back over his shoulder at it) and hauls it the last half unit into place; it stops dead at f8
//   f8-f12   the foot comes back down to his stance; he snaps round to look up at it
//   f9-f19   the left arm swings up and ONE FINGER pops out of the block hand [finger-up f19 'peephole' = S11.png
//            exactly], overshoot f22, a second little jab f29 (the rules-lawyer), idle breath (zero at f19)
//   f36-f45  the finger folds; two quick steps back (left f38-f41.5, right f41-f44.5), turning to face the lens and
//            ducking into a crouch (bow 0.4: his legs are rigid), arms swung back
//   f47-f55  [step-up f53 'face'] push-off f47: up beside the chair, the bow deepening under its arm (1.0 at the top,
//            f52-f54), legs tucked, across onto the seat on 'face', feet down f55; the crane rises with him (f44-f64,
//            its aim drawn toward his head f40-f60 so the hop stays in frame). Fix phase: the hop arc runs nearer the
//            lens and further right (hopShift), and its head takes no shadow f48-f55 (his body crossed the key's line)
//   f55-f61  [eye-at-lens f61] bows in from the hips, slowing over the last finger's width: his eye 0.42 off the brass
//            (never touching), = S11-end.png's pose; then DEAD STILL to the cut (S11-end at f104)
const A11 = { hook: 8, plant: 12, finger: 19, duck: 38, step1: 45, takeoff: 47, land: 55, lens: 61, craneA: 44, craneB: 64, cuffOn: 49 };
const END_ARMS = { armL: [0, 0, -0.6], armR: [-0.7, 0, 0.1] };   // S11-end.png's arms (they clear the S08 pose too)
const PULL = 0.45;                                                // the last bit of the drag (world units)

export function stageS11Anim(scene, W, H, params = {}) {
  const seg = SEGS.S11;
  const s0 = setupStateP3('S11', { beat: 'B10', t: 0.64 });
  const apt = makeApartmentP3(s0); scene.add(apt);
  const guest = makeGuest(scene, seg.frame0 / FPS);
  const gr = guest.userData.rig, gp = guestPointsP3(guest);
  // the S11.png REVIEW cheat (the reaching sleeve's dark cuff band seen edge-on drew a rod to Brody's beanie): off while
  // the lens is low, back on (as S11-end has it) from f49, where it is out of sight behind him: no visible switch
  const cuffBand = []; gr.armL.children.forEach((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x0c1022) cuffBand.push(o); });
  // fix phase (look must_fix): mid-hop his body crosses the key's line to its head and darkened it for 5 frames; its
  // head (skull + peephole) takes no shadow f48-f55 (the hop only: before f48 and from f55 his shadow is off it or the
  // still's own ~2%, so the switch is invisible)
  const headMeshes = []; for (const k of ['skull', 'peephole']) if (gr[k]) gr[k].traverse((o) => { if (o.isMesh && !headMeshes.includes(o)) { o.userData.rs0 = o.receiveShadow; headMeshes.push(o); } });
  const camS = { pos: v3(START_CAM.pos), look: v3(START_CAM.target), fov: START_CAM.fov };
  const camE = { pos: v3(CAMERA.pos), look: v3(CAMERA.target), fov: CAMERA.fov };
  const camera = mkCam(W, H, camS.pos, camS.look, camS.fov);
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  // ---- END (f61-f106): the S11-end solve, the still's numbers
  const sol = leanToLens(brody, guest, { ...LEAN, cam: camS.pos });
  const psi = LEAN.psi;
  const END = { yaw: psi, bow: sol.bow, head: [br.head.rotation.x, br.head.rotation.y], feet: feetBase(brody), eye: sol.eye.clone() };
  const C = sol.chairPos.clone();
  apt.userData.apply({ ...s0, chair: 'doorway', chairPos: C.clone(), chairRotY: psi });
  const chair = apt.userData.chair;
  // ---- START (f19): S11.png's pose, built the still's way
  const spot = v3(P(params, 'spot', [-6.4, 0, 2.0])), byaw = P(params, 'byaw', -1.9);
  brody.position.copy(spot); brody.rotation.set(0, byaw, 0); bow(brody, 0);
  br.armR.rotation.set(0.1, 0, 0.08); br.armL.rotation.set(-2.8, 0, -0.35);
  const finger = addFinger(brody, 'L'); const fingerY = finger.position.y;
  brody.updateMatrixWorld(true);
  { const hc = br.head.getWorldPosition(V(0, 0, 0));
    faceDir(brody, gp.peephole.clone().sub(hc).lerp(camS.pos.clone().sub(hc).normalize().multiplyScalar(gp.peephole.distanceTo(hc)), 0.6)); }
  const ST = { head: [br.head.rotation.x, br.head.rotation.y], armL: [-2.8, 0, -0.35], armR: [0.1, 0, 0.08] };
  const stance = feetBase(brody);
  const soles = restSoles(brody, 0);
  // ---- the drag: the chair starts PULL further along the line from Brody to it; his left foot hooks its nearer front
  // leg (from inside) and hauls it to C by f8
  const pullDir = C.clone().sub(spot).setY(0).normalize();
  const chairAt = (t) => { const k = EASE.out(remap(t * FPS, 0, A11.hook)); return { p: C.clone().addScaledVector(pullDir, PULL * (1 - k)), yaw: psi + 0.06 * (1 - k) }; };
  const setChair = (t) => { const c = chairAt(t); chair.position.copy(c.p); chair.rotation.set(0, c.yaw, 0); chair.updateMatrixWorld(true); };
  setChair(F(A11.hook));
  const hipL = br.legL.getWorldPosition(V());
  const posts = [V(0.62, 0, 0.6), V(-0.62, 0, 0.6)];
  const postL = posts.map((p) => chair.localToWorld(p.clone())).reduce((a, p, i) => (p.distanceTo(hipL) < a.d ? { d: p.distanceTo(hipL), i } : a), { d: 1e9, i: 0 }).i;
  const hookLocal = posts[postL].clone().multiplyScalar(0.72);       // just inside the post, toward the chair's middle
  const LEG = 2.0 * brody.scale.y;
  const hookAt = () => { const h = chair.localToWorld(hookLocal.clone()), hip = br.legL.getWorldPosition(V()); const dxz = Math.hypot(h.x - hip.x, h.z - hip.z);
    h.y = Math.max(0.12, hip.y - Math.sqrt(Math.max(0, LEG * LEG - dxz * dxz))); return h; };
  // ---- the back-step (f38-f45) and the hop (f47-f55): the path a harness search found clear of its frozen arm and
  // head at every half frame (his body faces the lens the whole way: yaw psi from f45)
  const TAKE = v3(P(params, 'take', [-7.25, 0, 2.85])); TAKE.y = stance.y;   // (the feet base sits 0.13 under the sole points)
  // fix phase (look must_fix): the mid-hop keys pushed by hopShift (per-key weights hopW) toward the lens, up and to
  // screen right, so his head stays clear of its head on screen: >= 49 px at 1080 every half frame f44-f62 (was -207,
  // flush at f50-f54); 3D his head to its skull >= 0.32 (was 0.21); his legs to the chair as before (-0.17 on the
  // blurred landing half-frame f54.5, the approved end pose itself sits 0.10 into its back post); f55-f106 unchanged
  const HS = v3(P(params, 'hopShift', [-0.4, 0.3, 0.75])), HW = P(params, 'hopW', [0.6, 1, 0.6, 0.15]);
  const hk = (p, w) => V(...p).addScaledVector(HS, w).toArray();
  const HOP = [[A11.takeoff, TAKE.toArray()], [50, hk([-7.4, 1.55, 3.1], HW[0])], [52, hk([-7.0, 2.5, 3.45], HW[1])], [53.5, hk([-6.35, 2.4, 3.75], HW[2])],
    [54.4, hk([END.feet.x - 0.08, END.feet.y + 0.11, END.feet.z - 0.01], HW[3])], [A11.land, END.feet.toArray()]];
  // the soles at the take-off spot (yaw psi, the crouch bow, legs straight)
  const takeBow = 0.4;
  setJoints(brody, { yaw: psi, bow: takeBow }); brody.position.set(0, 0, 0); placeFeet(brody, TAKE);
  const solesT = restSoles(brody, takeBow);
  // ---- joints over time (spline keys in local frames)
  const K = {
    bow: [[0, 0.07], [A11.hook, 0.05], [A11.plant, 0], [A11.duck, 0], [44, 0.36], [A11.step1, takeBow], [49, takeBow], [52, 1.0], [54, 1.0], [A11.land, P(params, 'landBow', 0.72)],
      [A11.lens, END.bow], [70, END.bow]],
    // from the back-step on he faces the lens; a hair of twist at the top of the hop keeps his beanie off its skull
    yaw: [[A11.step1, psi], [50, psi], [51.5, psi - 0.08], [52.5, psi], [53.5, psi + 0.12], [54.5, psi + 0.1], [A11.land, psi], [70, psi]],
    head: [[0, [0.38, 1.05]], [A11.hook, [0.33, 0.95]], [14, ST.head], [37, ST.head], [A11.takeoff, [-0.45, -0.05]], [A11.land, [-0.85, -0.25]], [A11.lens, END.head], [70, END.head]],
    // the finger arm: out for balance, up on f19 (the still), overshoot, a second jab, folds, swings back, the end pose
    armL: [[0, [0.05, 0, 0.32]], [A11.hook, [0.1, 0, 0.3]], [13, [-1.3, 0, -0.15]], [A11.finger, ST.armL], [22, [-3.0, 0, -0.4]], [26, ST.armL], [29, [-2.93, 0, -0.38]], [33, ST.armL],
      [37, ST.armL], [42, [-0.4, 0, -0.1]], [A11.takeoff, [0.35, 0, -0.06]], [51, [0.15, 0, -0.05]], [A11.land, [0.1, 0, -0.1]], [A11.lens, END_ARMS.armL], [70, END_ARMS.armL]],
    armR: [[0, [0.15, 0, -0.22]], [A11.hook, [0.2, 0, -0.18]], [14, [0.0, 0, 0.04]], [A11.finger, ST.armR], [23, [0.05, 0, 0.08]], [27, ST.armR], [40, ST.armR],
      [A11.takeoff, [0.35, 0, 0.06]], [51, [0.15, 0, 0.05]], [A11.land, [-0.1, 0, 0.06]], [A11.lens, END_ARMS.armR], [70, END_ARMS.armR]],
    legSwing: [[A11.takeoff, 0], [50, P(params, 'tuck', -0.3)], [53, P(params, 'tuck', -0.3) * 0.4], [54.2, 0], [70, 0]],
    finger: [[11, 0], [16, 1, 'out'], [36, 1], [40, 0, 'in']],
  };
  // the hop: the feet base flies from the take-off spot (f47) up beside the chair and across onto the seat (f55)
  const anchorAt = (t) => { const f = t * FPS; if (f <= A11.takeoff) return TAKE.clone(); if (f >= A11.land) return END.feet.clone(); return V(...spline(HOP, t)); };
  const yawAt = (t) => { const f = t * FPS; return f < A11.duck ? byaw : lerpAngle(byaw, psi, EASE.inOut(remap(f, A11.duck, A11.step1))); };
  const camAt = (t) => { const k = EASE.inOut(remap(t * FPS, A11.craneA, A11.craneB)); return { pos: camS.pos.clone().lerp(camE.pos, k), look: camS.look.clone().lerp(camE.look, k), fov: lerp(camS.fov, camE.fov, k) }; };
  function setState(t) {
    const f = t * FPS;
    poseGuest(guest, seg.frame0 / FPS + t);
    for (const o of cuffBand) o.visible = f >= P(params, 'cuffOn', A11.cuffOn);
    const hopLit = f >= P(params, 'litA', 48) && f < P(params, 'litB', 55);
    for (const o of headMeshes) o.receiveShadow = o.userData.rs0 && !hopLit;
    setChair(t);
    // Brody
    br.body.position.set(0, 0, 0);
    const bw = spline(K.bow, t), arms = { armL: spline(K.armL, t), armR: spline(K.armR, t) }, head = spline(K.head, t);
    if (f < A11.plant) {
      // feet: the right planted, the left on the chair's leg (f0-f8), then stepping back to its sole (f8-f12)
      brody.position.copy(spot); setJoints(brody, { yaw: byaw, bow: bw, ...arms, head });
      // (from f8 the chair stands at C, so hookAt() is the f8 hook point)
      const left = f < A11.hook ? hookAt() : footPath(t, hookAt(), [[A11.hook, A11.plant, soles.L]], 0.25);
      aimLimbW(br.legR, soles.R);   // the right sole stays under its hip (the bow is at most 0.07: no visible slide)
      aimLimbW(br.legL, left);
    } else if (f < A11.takeoff) {
      // standing (f12-f38), then two quick steps back and round to face the lens (left f38-f41.5, right f41-f44.5),
      // ducking into the crouch: the hips glide, the soles stay planted between steps (plantLegs drops the hips if needed)
      setJoints(brody, { yaw: yawAt(t), bow: bw, ...arms, head });
      brody.position.set(0, 0, 0); placeFeet(brody, stance.clone().lerp(TAKE, EASE.inOut(remap(f, A11.duck, A11.step1))));
      if (f > A11.duck) plantLegs(brody, { L: footPath(t, soles.L, [[A11.duck, 41.5, solesT.L]], 0.3), R: footPath(t, soles.R, [[41, 44.5, solesT.R]], 0.3) });
    } else {
      const sw = spline(K.legSwing, t), sp = 0.06 * Math.sin(Math.PI * remap(f, A11.takeoff, 54.2));
      setJoints(brody, { yaw: spline(K.yaw, t), bow: bw, ...arms, head, legL: [-bw + sw, 0, sp], legR: [-bw + sw * 0.85, 0, -sp] });
      brody.position.set(0, 0, 0); placeFeet(brody, anchorAt(t));
    }
    // idle: a breath and the grin's little bob while the finger is up (exactly 0 at f19 = S11.png)
    const life = clamp01(remap(f, A11.finger, A11.finger + 3)) * (1 - remap(f, 36, 40));
    if (life > 0) {
      br.body.position.y += 0.03 * life * zeroWave(t, F(A11.finger), { period: 1.4 });
      br.head.rotation.x += 0.03 * life * zeroWave(t, F(A11.finger), { period: 1.9, ratio: 1.21 });
    }
    // the finger grows out of the block hand (and folds back into it)
    const fs = clamp01(eased(K.finger, t));
    finger.visible = fs > 0.02; finger.scale.y = Math.max(0.02, fs); finger.position.y = fingerY + 0.25 * (1 - fs);
    brody.updateMatrixWorld(true);
    // the crane
    // the crane, its aim drawn a little toward his head while he steps and hops (zero, with zero slope, at f40 and f60)
    const c = camAt(t), fw = P(params, 'follow', 0.45) * bump(f, 40, 60);
    if (fw > 0) c.look.lerp(br.head.getWorldPosition(V(0, 0, 0)), fw);
    camera.position.copy(c.pos); camera.fov = c.fov; camera.lookAt(c.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  // aim the left leg's sole at a world point (rigid: its length is fixed, the point is on its line)
  function aimLimbW(leg, p) { brody.updateMatrixWorld(true); const keep = leg.rotation.clone(); leg.rotation.set(0, 0, 0); aimBlend(brody, leg, p, 1); if (!isFinite(leg.quaternion.x)) leg.rotation.copy(keep); }
  // focus: his head, then his eye (facePt, = sol.eye at the end) from the hop
  const focus = () => br.head.getWorldPosition(V(0, 0, 0));
  const focusAt = (t) => { const k = EASE.inOut(remap(t * FPS, A11.takeoff, 58)); const h = focus(); return k <= 0 ? h : h.lerp(facePt(brody, LEAN.ex), k); };
  return { apt, guest, brody, chair, camera, setState, focus: focusAt, END, ST, sol, A: A11, K, gp, cuffBand, hookAt, stance, soles };
}

async function animated({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  const st = stageS11Anim(scene, W, H, params);
  st.setState(0);
  hideInside(st.apt, ...UPPER_CABINETS);   // the upper kitchen cabinets: the lens stands in them (the stills' cheat)
  // light: S11's daylight from the bare window (the still's numbers)
  const light = lightState(renderer, scene, st.apt, 'day', { at: v3(P(params, 'keyAt', [-6.7, 6.2, 1.2])), intensity: P(params, 'key', 60), hemi: P(params, 'hemi', 0.6), k: 0.3,
    from: v3(P(params, 'from', [-11.3, 6.7, 6.6])), angle: P(params, 'angle', 0.6), penumbra: 0.8 });
  light.finish();
  let cur = 0;
  const subs = subsFor([[0, 18, 4], [19, 36, 2], [37, 46, 3], [47, 61, P(params, 'subsHop', 6)]], 1);
  return animBake(renderer, scene, st.camera, W, H, { focus: () => st.focus(cur), aperture: P(params, 'ap', 0.0004), exposure: P(params, 'exposure', 0.95),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 }, setState: (tt) => { cur = tt; st.setState(tt); }, subs });
}
