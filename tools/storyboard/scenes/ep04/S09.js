// S09 (Part 4 "Never Dark", B09 'Bro. Where's my shadow?' from the cut on 'Bro.' 0:34.30, and B13 'Not even a shadow.'
// 0:51.17): the boys on the white floor. A local three.js storyboard mockup (not AI output, not a final frame). Light:
// 'laundromat' (the shadowless rig: nothing casts a shadow, lib/ep04-set.js laundromatLight).
// RE-STAGE A (approved for step 4; replaces the close floor framing):
//   B09 (S09a): Brody WHOLE, head to feet, standing on the white tile with clean bright floor all round him, the basket
//       on his LEFT hip as he comes in (S08a's carry). He stands three-quarter on, turned 45 deg to the lens's right, his
//       head turned back to it. The lens about hip-to-waist height (3.25), 11 units off in the room's front-left corner,
//       tilted down a little (0.7 deg), FOV 58: the floor runs from under the lens to past his heels, nothing dark
//       anywhere under or round him. On 'Bro.' he pitches his head down at his feet (f0-6, the grin to the lens; S09.png on
//       f3, the basket still on his hip). FIX PHASE re-key (sync + look reviews): from f2 he folds over at the hips,
//       slower and shallower than before (0.98 rad, 56 deg, by f16; was 1.3 by f21), dipping to his left (0.36 rad on
//       f13) as his left hand lowers the basket from the hip to the tile beside his left foot: the arm swings down to hang
//       under the shoulder, the basket hanging from his grip on its near rail; he lets go a hand's breadth over the tile on
//       f14 (it drops the last few centimetres, down on f16) and the hand comes up off the rail. The right (wristband)
//       arm hangs from the shoulder as he folds, reaches forward and down to the tile in front of his toes (f10-19) and
//       waves palm-down across the frame, one slow cycle (f16-30, the hand at most 55 px/frame at 1080), his grin three-
//       quarter to the lens, the face turned down toward the hand. The toy has rigid legs (no knee), so at this fold the
//       hand's underside is 0.9-1.0 over the tile (the hand at y ~1300-1350, below the caption band), not 0.3-0.5. He comes
//       up over f26-41 (15 frames), both arms out a little for balance, and lifts his GREEN (left) slide off the tile: the
//       rigid leg swung forward at the hip, the hip hitched so the heel clears (0.38 at the apex on 'shadow?', f39, a
//       small overshoot settled by f45; the toe pitched 0.32, clear of the caption band), and looks down under it; held to
//       the cut (the bloop, f53: nothing new), breathing; S09-end.png on f56 (the basket on the tile beside his left foot).
//   B13 (S09b): Milo from the shirt hem down in his white socks on the white floor, the clean floor round and in front of
//       his feet the main subject (the lower half of the frame is floor; the joggers about a fifth of it): the lens 4.3
//       up in the room's front-right corner, pitched down 35 deg at the floor just in front of him. He looks down on
//       'Not' (f10; the head is out of frame; Fix phase: he tips forward 0.2 rad from the hips over f8-18, so the hem and
//       the hands at the frame edges tip toward the lens), S09-b13 on f24; from f37 he slowly straightens and draws himself
//       up (still rising on f54) as he lifts his chin, the lift carried over the cut into S14a.
//       His spot and yaw (SPOTS_S09.milo, 0.3) are S14's.
// THE FEET MUST READ AS STANDING ON THE FLOOR with no shadow: geometry contact (each standing sole sunk 0.006 into the
// floor, never a gap: plantLegs). Brody's slides are SLIDES (lib/ep04-shots-laund.js slideFeet).
// FRAMES (params.tag) = the clips' frames (one pose function for both: S09a f3 / f56, S09b f24):
//   ''     S09.png      B09 at 'Bro.' + 0.1 (S09a f3): Brody whole, three-quarter on, looking down at his feet, the basket still on his left hip.
//   'end'  S09-end.png  B09 4.2 (S09a f56): the green slide lifted off the tile (forward, heel 0.38 up), arms out a little, looking under it, the basket on the tile beside him.
//   'b13'  S09-b13.png  B13 0.8 (S09b f24): Milo from the hem down, white socks on the white floor, no shadow, high lens.
// ANIMATION (params.segment 'S09a' / 'S09b', lib/ep04-anim-g3.js): update(t) poses everything for local time t (pure),
// motion-blur sub-frames on the moves, the running dryer driven every sub-frame (out of frame in both).
// CAMERA below (B09) and CAMERA.b13. params: cam / look / fov overrides, t, report.
import * as THREE from 'three';
import { makeLaundryBasket, aimLimbP4, dryerAngleAt, OPEN_P4 } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, plantLegs, feetY, standAt, pixels, layoutL, screenBox, wordAt, V } from '../../lib/ep04-shots-laund.js';
import { segOfG3, beatT, animBakeG3, snapRig, breathe, keysF, smooth, sine, overshoot, frameOf, F, FPS, meshPoints, localBox, hitsBox } from '../../lib/ep04-anim-g3.js';

// the floor tiles: 8 per 10 units (repeat (15/10, 22/10) on a 15 x 22 plane centred at x 0, z -11): grout every 1.25
const TILE = 1.25, GX = (k) => -7.5 + k * TILE, GZ = (k) => 0 - k * TILE;
// re-stage A: Brody in the open floor by the table's near end, three-quarter on (Milo's spot and yaw are S14's: kept)
export const SPOTS_S09 = { brody: V(GX(9), 0, GZ(7) + 0.55), brodyYaw: -0.08, milo: V(GX(7) + 0.48, 0, GZ(5) + 0.34), miloYaw: 0.3 };
export const HAND_S09 = { footLift: 0.38 };   // the green slide's lift (its heel's height over the tile at the apex)
export const CAMERA = { pos: [-4.7, 3.25, -1.0], target: [4.15, 3.12, -7.73], fov: 58, label: 'S09',
  b13: { pos: [6.42, 4.3, -0.98], target: [2.15, 0, -5.48], fov: 50 } };
export const TAGS = { '': { beat: 'B09', t: wordAt('B09', 'Bro') + 0.1, seg: 'S09a', f: 3 }, end: { beat: 'B09', t: 4.2, seg: 'S09a', f: 56 },
  b13: { beat: 'B13', t: 0.8, seg: 'S09b', f: 24 } };

// ------------------------------------------------------------------------------------------------ the choreography (frames)
export const S09_ANIM = {
  // S09a (Fix phase re-key, see the header): head pitch (+ down) / turn (+ his left) / roll, relative to the body; the fold at
  // the hips; the side dip (+ his left shoulder down); the basket set-down; the wave; the rise; the lift
  headX: [[0, 0.25], [6, 0.62], [9, 0.4], [13, 0.0], [27, 0.0], [36, 0.5], [40, 0.58], [46, 0.55]],
  headY: [[0, -0.55], [10, -0.55], [18, -0.45], [28, -0.45], [36, -0.12], [46, -0.12]],
  headZ: [[0, 0], [30, 0], [38, -0.12], [46, -0.12]],
  bend: [[0, 0], [2, 0], [16, 0.98], [26, 0.98], [41, 0.1], [46, 0.1]],
  dip: [[0, 0], [2, 0], [13, 0.36], [16, 0.24], [22, -0.08], [26, -0.08], [38, 0], [46, 0]],
  basket: { from: 2, low: 14, yaw: 0.3, out: 0.0, release: [14, 20] },
  reach: [10, 19], wave: { from: 16, to: 30, amp: 0.5, period: 14, fwd: 2.35, mid: 1.3, ax: [0.75, -0.66], aimY: 0, look: 0.22 },
  armOut: [28, 38], balance: [30, 38],
  lift: { from: 31, apex: 39, os: 0.06, settle: 6, pitch: 0.32, side: 0.06, back: 0.2 },
  // S09b: Milo's head pitch (+ down): down on 'Not' (f10), the chin lift from f40 (carried over the cut)
  miloHead: [[0, 0.1], [10, 0.1], [18, 0.5], [40, 0.5], [55, 0.12]],
};

// the basket on his left hip (lib/ep04-set.js basketOnHip, S08a's carry): body-local place, turn, scale; and the left arm
const HIP_BASKET = { pos: [1.95, 2.05, 0.35], rot: [0, 0.15, 0.12], scale: 0.82 / 1.1, armL: [-0.25, 0, 0.55] };
const BASKET_RIM = [-0.92, 1.0, 0];   // the top rail of the basket's near side wall (basket-local): his grip to set it down
const G_FALL = 0.0436;   // gravity, world units per frame squared (a toy unit ~0.25 m at 30 fps)

// Brody's pose for S09a local time tt (seconds): pure (every call starts from the rig as built)
function rigS09a(brody, basket, A) {
  const r = brody.userData.rig, reset = snapRig(brody);
  const spot = SPOTS_S09.brody, yaw = SPOTS_S09.brodyYaw;
  const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), left = V(Math.cos(yaw), 0, -Math.sin(yaw)), right = left.clone().negate(), up = V(0, 1, 0);
  const at = (a, b, c) => spot.clone().addScaledVector(fwd, a).addScaledVector(right, b).addScaledVector(up, c);
  const aimQ = (limb, p) => { aimLimbP4(limb, p); return limb.quaternion.clone(); };
  // an arm hanging from its shoulder (in the world, whatever the fold), leading a little forward and out
  const hangQ = (arm, side, ahead = 0.35, out = 0.2) => aimQ(arm, arm.getWorldPosition(V()).addScaledVector(up, -3).addScaledVector(fwd, ahead).addScaledVector(side, out));
  const st = { handLow: 0, slideLow: 0, basketLow: 0 };
  // the fold at the hips and the side dip (the roll first, then the fold; the hips' middle stays put)
  const bodyAt = (tt) => {
    r.body.rotation.set(keysF(A.bend, tt), 0, -keysF(A.dip, tt));
    const piv = V(0, 2, 0); r.body.position.copy(piv).sub(piv.clone().applyEuler(r.body.rotation)); brody.updateMatrixWorld(true);
  };
  standAt(brody, spot, yaw);
  const qRest = { R: r.armR.quaternion.clone(), L: r.armL.quaternion.clone() };
  const qArmHip = new THREE.Quaternion().setFromEuler(new THREE.Euler(...HIP_BASKET.armL));
  const qOnBody = new THREE.Quaternion().setFromEuler(new THREE.Euler(...HIP_BASKET.rot));
  const bScale = 0.82, B = A.basket;
  // the hip basket's world matrix for the body as it is posed now
  const hipM = () => { brody.updateMatrixWorld(true); return r.body.matrixWorld.clone().multiply(new THREE.Matrix4().compose(v3(HIP_BASKET.pos), qOnBody, V(1, 1, 1).multiplyScalar(HIP_BASKET.scale))); };
  // the carry grip: where his left hand is on the hip basket (basket-local), on the rest pose
  r.armL.quaternion.copy(qArmHip); brody.updateMatrixWorld(true);
  const gripHip = r.armL.localToWorld(V(0, -1.9, 0)).applyMatrix4(hipM().invert()), gripRim = v3(BASKET_RIM);
  // where the hand goes: the tile straight under his left shoulder (a little out) at the let-go (f B.low)
  bodyAt(F(B.low)); const ground = r.armL.getWorldPosition(V()).addScaledVector(left, B.out).setY(0);
  reset(); standAt(brody, spot, yaw);
  const qFloor = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + B.yaw, 0));
  const placeBasket = (p, q, sc = bScale) => { basket.position.copy(p); basket.quaternion.copy(q); basket.scale.setScalar(sc); basket.updateMatrixWorld(true); };
  // the sweep (+ toward screen right: forward and to his left): one slow cycle, faded in and out
  const sweep = (f) => { const W8 = A.wave; return W8.amp * Math.sin(2 * Math.PI * (f - W8.from) / W8.period) * smooth((f - W8.from + 2) / 4) * (1 - smooth((f - W8.to + 3) / 4)); };
  // the wave: the rigid arm aimed at a point on the tile in front of his toes (forward and a little to his right), swept
  // across the frame along A.wave.ax [forward, right]
  const waveP = (f) => { const s = sweep(f), [ax, ar] = A.wave.ax; return at(A.wave.fwd + ax * s, A.wave.mid + ar * s, A.wave.aimY); };
  let landed = null;   // the basket's pose when he lets it go (f B.low), worked out once (pure: the same every call)
  const pose = (tt, held = false) => {
    const f = tt * FPS;
    reset(); standAt(brody, spot, yaw);
    bodyAt(tt);
    // the legs counter-turned so they stay upright and planted (no foot slides)
    const qInv = r.body.quaternion.clone().invert();
    const L = A.lift, lk = overshoot(tt, F(L.from), F(L.apex), { os: L.os, settle: F(L.settle) });
    r.legR.quaternion.copy(qInv).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.02)));
    r.legL.quaternion.copy(qInv).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-L.pitch * lk, 0, 0.02 + L.side * Math.min(1, lk))));
    brody.updateMatrixWorld(true);
    plantLegs(brody, [r.legR, r.legL]);
    // the lift: the whole (rigid) leg swung forward at the hip (a toy has no knee), the toe tipped up, and
    // the hip hitched: the leg drawn up 0.3 and back 0.25 so the heel clears the tile and its top stays inside the shirt,
    // which is 2 % fuller for it (eased in) so no face of the leg's top lies in a face of the shirt
    if (lk > 0) {
      r.legL.position.y += P(A, 'footLift', HAND_S09.footLift) * lk / 1.08; r.legL.position.z -= (L.back || 0) * lk / 1.1;
      const sw = 1 + 0.02 * Math.min(1, lk * 6); r.torso.scale.set(sw, 1, sw); brody.updateMatrixWorld(true);
    }
    r.head.rotation.set(keysF(A.headX, tt), keysF(A.headY, tt) + A.wave.look * sweep(f) / A.wave.amp, keysF(A.headZ, tt));   // eyes follow the hand
    // breathing while he stands (anchored at the stills' frames: 0 on f3 and f56)
    const still = 1 - smooth((f - 4) / 3) + smooth((f - 42) / 6);
    if (still > 0) breathe(brody, tt, { amt: Math.min(1, still) * 0.8, anchor: f < 25 ? F(3) : F(56), rate: 3.0 });
    brody.updateMatrixWorld(true);
    // the right (wristband) arm: hangs from the shoulder as he folds (f2-6 on), reaches forward and down to the tile in
    // front of his toes (f10-19), waves over it (f16-30), then out to the side as he comes up (f28-38)
    const [r0, r1] = A.reach, [b0, b1] = A.armOut;
    const qR = qRest.R.clone().slerp(hangQ(r.armR, right, 0.8, 0.55), smooth((f - 2) / 5));
    if (f > r0) qR.slerp(aimQ(r.armR, waveP(Math.min(f, b1))), smooth((f - r0) / (r1 - r0)));
    if (f > b0) qR.slerp(aimQ(r.armR, at(0.4, 2.2, 1.6)), smooth((f - b0) / (b1 - b0)));
    r.armR.quaternion.copy(qR);
    // the left arm + the basket: on the hip (f0-2); as he folds and dips to his left (f2-13) the arm swings down from
    // the carry to hang straight under the shoulder, the basket hanging from the hand (his grip moves from the carry to
    // the near side's top rail, the basket turns level); he lets go a hand's breadth over the tile on f13 (it drops the
    // last few centimetres, down on ~f16); the hand comes up off the rail and hangs in front of his left leg (f13-19),
    // then goes out to the side for balance as the foot comes up (f30-38)
    const k = smooth((f - B.from) / (B.low - B.from));
    if (f <= B.low || held) {
      r.armL.quaternion.copy(qArmHip); brody.updateMatrixWorld(true);
      const hand0 = r.armL.localToWorld(V(0, -1.9, 0));
      r.armL.quaternion.copy(qArmHip.clone().slerp(aimQ(r.armL, hand0.lerp(ground, k)), 1)); brody.updateMatrixWorld(true);
      const pH = V(), qB = new THREE.Quaternion(), sH = V(); hipM().decompose(pH, qB, sH); qB.slerp(qFloor, k);
      const sc = sH.x + (bScale - sH.x) * k, grip = gripHip.clone().lerp(gripRim, k), hand = r.armL.localToWorld(V(0, -1.9, 0));
      placeBasket(hand.clone().sub(grip.multiplyScalar(sc).applyQuaternion(qB)), qB, sc);
    } else {
      if (!landed) { pose(F(B.low), true); landed = { p: basket.position.clone(), q: basket.quaternion.clone(), rim: basket.localToWorld(gripRim.clone()) }; return pose(tt); }
      const dt = f - B.low, y = Math.max(0, landed.p.y - 0.5 * G_FALL * dt * dt);
      placeBasket(landed.p.clone().setY(y), landed.q);
      const rimW = basket.localToWorld(gripRim.clone()).addScaledVector(up, 0.12 * smooth((f - B.low) / 3));
      const [h0, h1] = B.release, [l0, l1] = A.balance;
      const offRim = landed.rim.clone().addScaledVector(left, -0.6).addScaledVector(fwd, 0.25).setY(0);   // up off the rail, hanging in toward his leg
      const qL = aimQ(r.armL, rimW).slerp(aimQ(r.armL, offRim), smooth((f - h0) / (h1 - h0)));
      if (f > l0) qL.slerp(aimQ(r.armL, at(0.6, -2.4, 2.0)), smooth((f - l0) / (l1 - l0)));
      r.armL.quaternion.copy(qL);
    }
    brody.updateMatrixWorld(true);
    st.handLow = new THREE.Box3().setFromObject(r.armR).min.y;
    st.slideLow = new THREE.Box3().setFromObject(r.legL.userData.slide).min.y;
    st.basketLow = new THREE.Box3().setFromObject(basket).min.y;
    return st;
  };
  return { pose, st, fwd, left };
}

// Milo's pose for S09b local time tt
function rigS09b(milo, A) {
  const r = milo.userData.rig, reset = snapRig(milo);
  return (tt) => {
    const f = tt * FPS;
    reset(); standAt(milo, SPOTS_S09.milo, SPOTS_S09.miloYaw);
    const hx = keysF(A.miloHead, tt);
    // (Fix phase, sync review: the look-down and the chin lift read only as a 2-6 px hem dip) the head moves get a body
    // echo this framing shows: on 'Not' (f10) he tips forward from the hips 0.2 rad to look at his socks (f8-f18: the hem
    // and the hands at the frame edges tip toward the lens), and from f37 he straightens and draws himself up, slowly
    // (a 22-frame sine to a little past upright, -0.06), still rising on the last frame (f54) so the cut on 'If' into
    // S14a (the chin lift 73 % done) is a cut on the action. The arms hang from the shoulders (70 % counter-turned: the
    // hands swing a little with him); the legs stay upright and planted (no shadow under him, nothing slides).
    const b = 0.2 * smooth((f - 8) / 10) - 0.26 * sine((f - 37) / 22);
    r.body.rotation.set(b, 0, 0); r.body.position.set(0, 2 - 2 * Math.cos(b), -2 * Math.sin(b));
    r.armL.rotation.set(0.04 - 0.7 * b, 0, 0.05); r.armR.rotation.set(0.04 - 0.7 * b, 0, -0.05);
    r.legL.rotation.set(-b, 0.22, 0); r.legR.rotation.set(-b, -0.22, 0);   // toes out a little
    r.head.rotation.set(hx - b, 0, 0);
    milo.updateMatrixWorld(true);
    plantLegs(milo, [r.legR, r.legL]);
    breathe(milo, tt, { amt: 0.8, anchor: F(24), rate: 3.4 });
    milo.updateMatrixWorld(true);
  };
}

// the running dryer's visibility (the re-stage widened the lens): 75 points over its front; in the frustum, and how many
// are the first thing a ray from the lens hits
function dryerSeen(scene, L4, camera) {
  const run = L4.userData.running; if (!run) return null;
  scene.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(run.group), pts = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++)
    pts.push(V(b.min.x + (k + 0.5) / 3 * (b.max.x - b.min.x) * 0.3, b.min.y + (i + 0.5) / 5 * (b.max.y - b.min.y), b.min.z + (j + 0.5) / 5 * (b.max.z - b.min.z)));
  const ray = new THREE.Raycaster(); let inF = 0, hits = 0;
  const meshes = []; scene.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });
  const isRun = (o) => { for (let q = o; q; q = q.parent) if (q === run.group) return true; return false; };
  for (const p of pts) {
    const n = p.clone().project(camera); if (Math.abs(n.x) > 1 || Math.abs(n.y) > 1 || n.z > 1) continue; inF++;
    ray.set(camera.position, p.clone().sub(camera.position).normalize()); const h = ray.intersectObjects(meshes, false)[0];
    if (h && isRun(h.object)) hits++;
  }
  return `${inF}/75 in the frustum, ${hits} first hits`;
}

function makeCamera(params, C0, W, H) {
  const c = new THREE.PerspectiveCamera(P(params, 'fov', C0.fov), W / H, 0.05, 160);
  c.position.copy(v3(P(params, 'cam', C0.pos))); c.lookAt(v3(P(params, 'look', C0.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c;
}

// builds the shot (stills and clips): returns { scene, L4, lt, camera, setPose(tt), focus(), report() }
function build({ W, H, params, renderer }, segId, beat, t) {
  const A = { ...S09_ANIM, ...(params.anim || {}) };
  const { s, scene, L4, lt } = laundBase(renderer, 'S09', beat, t);
  const C0 = segId === 'S09b' ? CAMERA.b13 : CAMERA;
  const camera = makeCamera(params, C0, W, H);
  const pts = {}; let setPose, focus, keys, figs;
  if (segId === 'S09a') {
    const brody = makeBrodyL(); scene.add(brody);
    const basket = makeLaundryBasket(); scene.add(basket);
    const rg = rigS09a(brody, basket, A); const r = brody.userData.rig;
    setPose = (tt) => {
      rg.pose(tt);
      pts.face = r.head.localToWorld(V(0, 0, 0.62)); pts.wristband = r.armR.localToWorld(V(0, -1.6, 0)); pts.hand = r.armR.localToWorld(V(0, -1.9, 0));
      pts.greenSlide = r.legL.userData.slide.getWorldPosition(V()); pts.blueSlide = r.legR.userData.slide.getWorldPosition(V()); pts.basket = basket.getWorldPosition(V());
      focus = r.torso.getWorldPosition(V()).lerp(pts.hand, 0.3);
    };
    keys = ['face', 'wristband', 'hand', 'greenSlide', 'blueSlide']; figs = { brody, basket, rg };
  } else {
    const milo = makeMiloL(); scene.add(milo); const r = milo.userData.rig;
    const pose = rigS09b(milo, A);
    setPose = (tt) => {
      pose(tt);
      pts.sockL = r.legL.localToWorld(V(0, -1.9, 0.5)); pts.sockR = r.legR.localToWorld(V(0, -1.9, 0.5));
      focus = pts.sockL.clone().lerp(pts.sockR, 0.5).setY(0.3);
    };
    keys = ['sockL', 'sockR']; figs = { milo };
  }
  const report = (tt) => {
    setPose(tt);
    scene.updateMatrixWorld(true);
    const rep = { segment: segId, f: Math.round(tt * FPS), beat, state: { dryer: s.dryer, clock: s.clock } };
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, keys); rep.world = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, r2(v)]));
    if (figs.brody) {
      const r = figs.brody.userData.rig;
      rep.figBox = screenBox(camera, [figs.brody], W, H); rep.headBox = screenBox(camera, [r.head], W, H); rep.basketBox = screenBox(camera, [figs.basket], W, H);
      rep.greenSlideBox = screenBox(camera, [r.legL.userData.slide], W, H); rep.armRBox = screenBox(camera, [r.armR], W, H);
      rep.handLow = +figs.rg.st.handLow.toFixed(3); rep.basketLow = +figs.rg.st.basketLow.toFixed(3); rep.greenSlideLow = +figs.rg.st.slideLow.toFixed(3); rep.feet = feetY(figs.brody);
      if (params.report > 1) {   // contacts (report only): arm points (below the shoulder) inside the legs / shirt / basket
        const armPts = (arm) => { const inv = arm.matrixWorld.clone().invert(); return meshPoints(arm).filter((q) => q.clone().applyMatrix4(inv).y < -0.7); };
        const aR = armPts(r.armR), aL = armPts(r.armL), legLP = meshPoints(r.legL), boxes = {};
        for (const [nm, o] of [['legL', r.legL], ['legR', r.legR], ['torso', r.torso], ['basket', figs.basket]]) boxes[nm] = [o, localBox(o)];
        const hit = (pp, nm) => { const h = hitsBox(pp, ...boxes[nm]); return h.n ? h : 0; };
        rep.hits = { armR_legL: hit(aR, 'legL'), armR_legR: hit(aR, 'legR'), armR_torso: hit(aR, 'torso'), armR_basket: hit(aR, 'basket'),
          armL_legL: hit(aL, 'legL'), armL_torso: hit(aL, 'torso'), armL_basket: hit(aL, 'basket'), legL_basket: hit(legLP, 'basket') };
      }
    } else {
      const r = figs.milo.userData.rig;
      rep.figBox = screenBox(camera, [figs.milo], W, H); rep.legsBox = screenBox(camera, [r.legL, r.legR], W, H); rep.feet = feetY(figs.milo);
    }
    rep.dryerSeen = dryerSeen(scene, L4, camera);
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    return rep;
  };
  return { scene, L4, lt, camera, setPose: (tt) => setPose(tt), focus: () => focus, report };
}

async function stillS09(args) {
  const { params } = args;
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S09: unknown tag ' + tag);
  const t = P(params, 't', T.t);
  const sh = build(args, T.seg, T.beat, t);
  sh.setPose(F(P(params, 'f', T.f)));
  sh.lt.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify({ tag, t: +t.toFixed(3), ...sh.report(F(P(params, 'f', T.f))) }));
  return bakeL(args.renderer, sh.scene, sh.camera, args.W, args.H, { focus: sh.focus(), ap: P(params, 'ap', 0.0004), vig: P(params, 'vig', 0.12) });
}

async function animS09(args, seg) {
  const b0 = beatT(seg, 0);
  const sh = build(args, seg.id, b0.beat, Math.max(0, b0.t));
  const setState = (tt) => { sh.L4.userData.setDryer(dryerAngleAt(seg.epT0 + tt, OPEN_P4.q14)); sh.setPose(tt); };
  setState(0);
  sh.lt.finish();
  if (args.params.report) {
    const rows = []; for (let f = 0; f < seg.frames; f++) { const r = sh.report(F(f)); delete r.state; rows.push(r); }
    console.error('REPORT ' + JSON.stringify({ id: seg.id, rows }));
  }
  const subs = seg.id === 'S09a' ? (t) => { const f = frameOf(t); return f >= 3 && f <= 41 ? 5 : f <= 46 ? 3 : 1; } : () => 1;   // (Fix phase) 5 on the fold, the set-down, the wave and the rise
  return animBakeG3(args.renderer, sh.scene, sh.camera, args.W, args.H, { focus: sh.focus, ap: 0.0004, vig: 0.12, setState, subs });
}

export default async function (args) {
  const seg = segOfG3(args.params || {}, 'S09');
  if (!seg.anim) return stillS09(args);
  return animS09(args, seg);
}
