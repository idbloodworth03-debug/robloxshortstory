// S09 (Part 4 "Never Dark", B09 'Bro. Where's my shadow?' from the cut on 'Bro.' 0:34.30, and B13 'Not even a shadow.'
// 0:51.17): the boys on the white floor. A local three.js storyboard mockup (not AI output, not a final frame). Light:
// 'laundromat' (the shadowless rig: nothing casts a shadow, lib/ep04-set.js laundromatLight).
// RE-STAGE A (approved for step 4; replaces the close floor framing):
//   B09 (S09a): Brody WHOLE, head to feet, standing on the white tile with clean bright floor all round him, the basket
//       set down on the floor beside him (behind his right hip). He stands three-quarter on, turned 45 deg to the
//       lens's right, his head turned back to it. The lens about hip-to-waist height (3.25), 11 units off in the room's
//       front-left corner, tilted down a little (0.7 deg), FOV 58: the floor runs from under the lens to past his heels,
//       nothing dark anywhere under or round him. On 'Bro.' he looks down at his feet (the grin to the lens from under
//       the beanie, S09.png on f3); from f6 he folds over at the hips (full by f21, 1.3 rad), both arms leading the fold
//       down in front of him, and from f13 waves his RIGHT (wristband) hand palm-down low over the tile in front of his
//       feet (its lowest point 0.36-0.6 over the floor), one slow cycle across the frame (f17-31), his eyes on it; from
//       f27 he comes up (f38), both arms out a little for balance, and lifts his GREEN (left) slide off the tile: the
//       rigid leg swung forward at the hip, the hip hitched so the heel clears (0.38 at the apex on 'shadow?', f39, a
//       small overshoot settled by f45), and looks down under it; held to the cut (the bloop, f53: nothing new),
//       breathing; S09-end.png on f56.
//   B13 (S09b): Milo from the shirt hem down in his white socks on the white floor, the clean floor round and in front of
//       his feet the main subject (the lower half of the frame is floor; the joggers about a fifth of it): the lens 4.3
//       up in the room's front-right corner, pitched down 35 deg at the floor just in front of him. He looks down on
//       'Not' (f10; the head is out of frame: his shoulders round a little, the shirt's hem dips), S09-b13 on f24; from
//       f40 he slowly lifts his chin (the hem rises as his back straightens), the lift carried over the cut into S14a.
//       His spot and yaw (SPOTS_S09.milo, 0.3) are S14's.
// THE FEET MUST READ AS STANDING ON THE FLOOR with no shadow: geometry contact (each standing sole sunk 0.006 into the
// floor, never a gap: plantLegs). Brody's slides are SLIDES (lib/ep04-shots-laund.js slideFeet).
// FRAMES (params.tag) = the clips' frames (one pose function for both: S09a f3 / f56, S09b f24):
//   ''     S09.png      B09 at 'Bro.' + 0.1 (S09a f3): Brody whole, three-quarter on, looking down at his feet, the basket beside him.
//   'end'  S09-end.png  B09 4.2 (S09a f56): the green slide lifted off the tile (forward, heel 0.38 up), arms out a little, looking under it.
//   'b13'  S09-b13.png  B13 0.8 (S09b f24): Milo from the hem down, white socks on the white floor, no shadow, high lens.
// ANIMATION (params.segment 'S09a' / 'S09b', lib/ep04-anim-g3.js): update(t) poses everything for local time t (pure),
// motion-blur sub-frames on the moves, the running dryer driven every sub-frame (out of frame in both).
// CAMERA below (B09) and CAMERA.b13. params: cam / look / fov overrides, t, report.
import * as THREE from 'three';
import { makeLaundryBasket, aimLimbP4, dryerAngleAt, OPEN_P4 } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, plantLegs, feetY, standAt, pixels, layoutL, screenBox, wordAt, V } from '../../lib/ep04-shots-laund.js';
import { segOfG3, beatT, animBakeG3, snapRig, breathe, keysF, smooth, overshoot, frameOf, F, FPS, meshPoints, localBox, hitsBox } from '../../lib/ep04-anim-g3.js';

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
  // S09a: head pitch (+ down) / turn (+ his left) / roll; the fold at the hips; the wave; the lift
  headX: [[0, 0.3], [4, 0.5], [8, 0.5], [20, -0.62], [28, -0.62], [36, 0.5], [40, 0.58], [46, 0.55]],
  headY: [[0, -0.55], [8, -0.55], [20, -0.3], [28, -0.3], [36, -0.12], [46, -0.12]],
  headZ: [[0, 0], [30, 0], [38, -0.12], [46, -0.12]],
  bend: [[0, 0], [6, 0], [21, 1.3], [27, 1.3], [38, 0.1], [46, 0.1]],
  reach: [6, 17], wave: { from: 17, to: 31, amp: 1.1, period: 14, fwd: 3.0, mid: 0.6, ax: [0.5, -0.87], aimY: 0, look: 0.22 }, armOut: [29, 37], hang: [6, 18], balance: [30, 38],
  lift: { from: 31, apex: 39, os: 0.06, settle: 6, pitch: 0.42, side: 0.06, back: 0.2 },
  // S09b: Milo's head pitch (+ down): down on 'Not' (f10), the chin lift from f40 (carried over the cut)
  miloHead: [[0, 0.1], [10, 0.1], [18, 0.5], [40, 0.5], [55, 0.12]],
};

// Brody's pose for S09a local time tt (seconds): pure (every call starts from the rig as built)
function rigS09a(brody, basket, A) {
  const r = brody.userData.rig, reset = snapRig(brody);
  const spot = SPOTS_S09.brody, yaw = SPOTS_S09.brodyYaw;
  const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), left = V(Math.cos(yaw), 0, -Math.sin(yaw)), right = left.clone().negate(), up = V(0, 1, 0);
  basket.position.copy(spot).addScaledVector(right, 0.05).addScaledVector(fwd, -2.3).setY(0); basket.rotation.y = yaw + 0.35;
  standAt(brody, spot, yaw);
  const qRest = { R: r.armR.quaternion.clone(), L: r.armL.quaternion.clone() };
  const at = (a, b, c) => spot.clone().addScaledVector(fwd, a).addScaledVector(right, b).addScaledVector(up, c);
  const aimQ = (limb, p) => { aimLimbP4(limb, p); return limb.quaternion.clone(); };
  const st = { handLow: 0, slideLow: 0 };
  // the sweep (+ to his right): one slow cycle out and back, faded in and out
  const sweep = (f) => { const W8 = A.wave; return W8.amp * Math.sin(2 * Math.PI * (f - W8.from) / W8.period) * smooth((f - W8.from + 2) / 4) * (1 - smooth((f - W8.to + 3) / 4)); };
  // the wave: the rigid arm aimed at a point on the tile in front of his feet, swept side to side (the hand swings on the
  // arm's arc: lowest, about 0.75 over the tile, in the middle of the sweep, a little higher at its ends)
  // an arm's aim worked out with the body at its full fold, so the arm lifts forward with the torso as he folds (aimed
  // with the body half-folded, the floor point lies behind the torso line and the arm would swing back into the leg)
  const bendMax = Math.max(...A.bend.map((k) => k[1]));
  const foldQ = (limb, p) => {
    const q0 = r.body.quaternion.clone(), p0 = r.body.position.clone();
    r.body.rotation.set(bendMax, 0, 0); r.body.position.set(0, 2 - 2 * Math.cos(bendMax), -2 * Math.sin(bendMax));
    const q = aimQ(limb, p); r.body.quaternion.copy(q0); r.body.position.copy(p0); brody.updateMatrixWorld(true); return q;
  };
  // (the aim starts on his shoulder line and moves in to the sweep's middle as the hand comes down in front of the legs)
  // (the sweep runs along A.wave.ax [forward, right]: across the frame)
  const waveQ = (f) => { const s = sweep(f), [ax, ar] = A.wave.ax;
    return foldQ(r.armR, at(A.wave.fwd + ax * s, A.wave.mid + (1.7 - A.wave.mid) * (1 - smooth((f - 15) / 6)) + ar * s, A.wave.aimY)); };
  const pose = (tt) => {
    const f = tt * FPS;
    reset(); standAt(brody, spot, yaw);
    // the fold at the hips (the legs counter-turned so they stay upright and planted: no foot slides)
    const bend = keysF(A.bend, tt);
    r.body.rotation.set(bend, 0, 0); r.body.position.set(0, 2 - 2 * Math.cos(bend), -2 * Math.sin(bend));
    const L = A.lift, lk = overshoot(tt, F(L.from), F(L.apex), { os: L.os, settle: F(L.settle) });
    r.legR.rotation.set(-bend, 0, -0.02);
    r.legL.rotation.set(-bend - L.pitch * lk, 0, 0.02 + L.side * Math.min(1, lk));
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
    // the right (wristband) arm: hangs, reaches down (f13-20), waves over the tile (f17-31), then out to the side (f29-37)
    const [r0, r1] = A.reach, [b0, b1] = A.armOut;
    let qR = qRest.R.clone();
    if (f > r0) {
      const qw = waveQ(Math.min(f, b1));
      qR = qRest.R.clone().slerp(qw, smooth((f - r0) / (r1 - r0)));
      if (f > b0) qR.slerp(aimQ(r.armR, at(0.4, 2.2, 1.6)), smooth((f - b0) / (b1 - b0)));
    }
    r.armR.quaternion.copy(qR);
    // the left arm: hangs down in front as he folds, then out to the side for balance as the foot comes up
    const [k0, k1] = A.hang, [l0, l1] = A.balance;
    let qL = qRest.L.clone();
    if (f > k0) {
      qL.slerp(foldQ(r.armL, at(1.8, -1.75, 0)), smooth((f - k0) / (k1 - k0)));
      if (f > l0) qL.slerp(aimQ(r.armL, at(0.9, -2.0, 2.2)), smooth((f - l0) / (l1 - l0)));
    }
    r.armL.quaternion.copy(qL);
    brody.updateMatrixWorld(true);
    st.handLow = new THREE.Box3().setFromObject(r.armR).min.y;
    st.slideLow = new THREE.Box3().setFromObject(r.legL.userData.slide).min.y;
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
    // the shoulders round a little as he looks down, straighten with the chin lift (a pitch at the hips, legs upright)
    const b = 0.05 * smooth((f - 10) / 8) - 0.07 * smooth((f - 40) / 15);
    r.body.rotation.set(b, 0, 0); r.body.position.set(0, 2 - 2 * Math.cos(b), -2 * Math.sin(b));
    r.armL.rotation.set(0.04 - b, 0, 0.05); r.armR.rotation.set(0.04 - b, 0, -0.05);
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
    const basket = makeLaundryBasket(); basket.scale.setScalar(0.82); scene.add(basket);
    const rg = rigS09a(brody, basket, A); const r = brody.userData.rig;
    setPose = (tt) => {
      rg.pose(tt);
      pts.face = r.head.localToWorld(V(0, 0, 0.62)); pts.wristband = r.armR.localToWorld(V(0, -1.6, 0)); pts.hand = r.armR.localToWorld(V(0, -1.9, 0));
      pts.greenSlide = r.legL.userData.slide.getWorldPosition(V()); pts.blueSlide = r.legR.userData.slide.getWorldPosition(V());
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
      rep.handLow = +figs.rg.st.handLow.toFixed(3); rep.greenSlideLow = +figs.rg.st.slideLow.toFixed(3); rep.feet = feetY(figs.brody);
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
  const subs = seg.id === 'S09a' ? (t) => { const f = frameOf(t); return f >= 5 && f <= 46 ? 3 : 1; } : () => 1;
  return animBakeG3(args.renderer, sh.scene, sh.camera, args.W, args.H, { focus: sh.focus, ap: 0.0004, vig: 0.12, setState, subs });
}

export default async function (args) {
  const seg = segOfG3(args.params || {}, 'S09');
  if (!seg.anim) return stillS09(args);
  return animS09(args, seg);
}
