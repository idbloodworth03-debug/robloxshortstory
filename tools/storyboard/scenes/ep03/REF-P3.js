// REF-P3 (Part 3 step 3 look references, NOT shots): the set states, the light states and the polished monster from
// lib/ep03-set.js, each staged once. Local three.js storyboard renders (not AI output, not final frames).
// params.view:
//   'milo-dark'      B03, 5:59 AM, 'dark' (the render fill only): stooped through Milo's doorway, feet on the threshold,
//                    its left hand curled round the latch-side casing; Brody in front with his arms open for a hug.
//   'milo-dawn'      B07, 6:00 AM, 'dawn' from the bare window (falling on it): the frozen reach, its fingertips an inch
//                    (a visible air gap) from Brody's face; the ripped blind on the floor.
//   'brody-flash'    B17, 5:59 PM, 'flashlight' (warm, from Milo off frame left, held up at about head height):
//                    stooped in Brody's doorway behind him, its left hand's fingers over the back of his head, lit; the
//                    big shadow of his head on the wall behind, its top edge a visible hair (55 px at 1080) under the
//                    fingertips (solveBeamForScreenGap measures that on screen).
//   'head-day'       S10, daylight: the head close up from a little above (the round top shows), dark glass lens.
//   'hand-dark'      S05 / B04, 'dark': close on the fingers creeping toward Brody's grin.
//   'sunset-strip'   S05 / B15, 'sunset-strip': the frozen fingers in the narrowing orange strip.
//   'living-day'     the living room in daylight from above (ceiling off): bare window, ripped blind on the floor, couch,
//                    coffee table (dead phones, remote), the chair, both bedroom doors open, the switch.
// Other params override the staging (hips, knees, head, yaw, cam, look, fov, exposure, ...). params.report prints the
// checks (doorwayCheck, air gap 3D / px, shadow gap, head luminance region) as 'REPORT {...}' on stderr.
import * as THREE from 'three';
import {
  makeApartmentP3, setupStateP3, lightState, makeGuestP3, doorwayPose, doorwayCheck, gripFrame, reachArm, reachWithGap, shadowGap,
  solveBeamForShadowGap, solveBeamForScreenGap, guestLookAt, guestPointsP3, captureArmPose, blendArmPose, makeBrodyP3, brodyHug, brodyHandsOverMouth,
  brodyHeadPoints, standAt, DOORS, doorPt, V, curlGuestFingers, guestFingertip, clearance3D, screenGapPx, beamHaze, screenShadowGap,
} from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';

const P = (params, k, d) => (params[k] !== undefined ? params[k] : d);
const v3 = (a) => (Array.isArray(a) ? V(...a) : a);

// Place a figure so its head centre sits `dist` from point S along the horizontal direction dir (y kept at its own height).
function placeAlong(fig, S, dir, dist, yaw) {
  const d = dir.clone().setY(0).normalize();
  fig.rotation.set(0, yaw, 0); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true);
  const hc = fig.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const dy = hc.y - S.y, horiz = Math.sqrt(Math.max(0.01, dist * dist - dy * dy));
  const want = S.clone().addScaledVector(d, horiz);
  fig.position.set(want.x - hc.x, 0, want.z - hc.z); fig.updateMatrixWorld(true);
  return fig;
}

// the mean of the unit directions from p to each point: aims a beam so all of them sit near its centre
const beamCentreDir = (p, pts) => pts.filter(Boolean).reduce((acc, q) => acc.add(q.clone().sub(p).normalize()), V(0, 0, 0)).normalize();

export default async function ({ W, H, params, renderer }) {
  const view = params.view || 'milo-dawn';
  const scene = new THREE.Scene();
  const rep = {};
  let camera, focus, exposure = 1.2, light = null, apt, guest, brody;
  const mkCam = (pos, look, fov) => { const c = new THREE.PerspectiveCamera(fov, W / H, 0.05, 120); c.position.copy(v3(pos)); c.lookAt(v3(look)); c.updateMatrixWorld(true); return c; };
  const cam = (pos, look, fov) => { camera = mkCam(P(params, 'cam', pos), P(params, 'look', look), P(params, 'fov', fov)); };
  // The frozen reach (B07 on) is ONE pose in 3D, the same in every view of it (B07 dawn, B08-B13 day, B15 strip; B04's
  // creep blends toward it). It is solved against a profile check camera (a medium close-up from his right, where the
  // gap between the fingertips and his face reads), so the 3D gap is about an inch and the screen gap >= 55 px there.
  // The S08 reveal (the monster whole, from behind Brody's left shoulder, high) sees the hand reach down past his head.
  const S08_CAM = [[-8.6, 8.9, 9.8], [-5.9, 5.0, 1.6], 64];
  const CHECK = (bc) => mkCam(bc.clone().add(V(4.6, 0.35, -1.0)), bc.clone().add(V(0, 0.05, -0.75)), 40);

  // ---------------------------------------------------------------------------------------- Milo's doorway
  if (view === 'milo-dark' || view === 'milo-dawn' || view === 'hand-dark' || view === 'sunset-strip' || view === 'head-day' || view === 'reach-check') {
    const beat = view === 'milo-dark' ? ['S02', 'B03', 2.0] : view === 'reach-check' ? ['S08', 'B07', 1.0] : view === 'hand-dark' ? ['S02', 'B03', 1.0] : view === 'sunset-strip' ? ['S05', 'B15', 8.4] : view === 'head-day' ? ['S10', 'B09', 1.0] : ['S08', 'B07', 1.0];
    const s = setupStateP3(beat[0], { beat: beat[1], t: beat[2] });
    apt = makeApartmentP3(s); scene.add(apt);
    guest = makeGuestP3(); scene.add(guest);
    const D = DOORS.milo;
    const pts = doorwayPose(guest, D, { hips: P(params, 'hips', 1.0), knees: P(params, 'knees', 0.32), head: P(params, 'head', 0.25), yaw: P(params, 'yaw', 0.0), u: P(params, 'u', 0.0), slide: P(params, 'slide', 0),
      armFwd: P(params, 'armFwd', 0.12), armIn: P(params, 'armIn', 0.16) });
    const r = guest.userData.rig;
    // the right arm (hinge side, by the fridge) hangs forward and in, clear of the fridge
    r.armR.rotation.set(-P(params, 'hips', 1.0) + P(params, 'armRx', -0.3), 0, P(params, 'armRz', 0.15)); if (r.armR.userData.elbow) r.armR.userData.elbow.rotation.set(P(params, 'armRe', 0.3), 0, 0);
    curlGuestFingers(guest, 'R', [[0.1, 0.3, 0.42, 0.5], [0.08, 0.28, 0.4, 0.48], [0.12, 0.32, 0.44, 0.52]], { spread: 0.1 });
    guest.updateMatrixWorld(true);
    // Brody: the latch side, a long arm's length out, looking up at it
    brody = makeBrodyP3({ sandals: true }); scene.add(brody);
    const shL = r.armL.getWorldPosition(V(0, 0, 0));
    const bdir = V(P(params, 'bdx', -0.3), 0, 1);
    const reachDist = P(params, 'bdist', 5.9);
    placeAlong(brody, shL, bdir, reachDist + 0.78, Math.PI + P(params, 'byaw', 0.12));
    brodyHug(brody, view === 'milo-dark' || view === 'hand-dark' ? 0.0 : 1, { look: P(params, 'blook', view === 'milo-dark' ? 0.5 : 0.42) });
    if (view === 'milo-dark' || view === 'hand-dark') { const br = brody.userData.rig; br.armR.rotation.set(0.05, 0, -0.08); br.armL.rotation.set(0.05, 0, 0.08); }
    const bh = brodyHeadPoints(brody);
    guestLookAt(guest, bh.centre.clone().add(V(0, 0.3, 0)), { maxYaw: 0.5 });
    // the left hand: on the frame (dark) or the frozen reach (dawn / day / strip) or between (creep)
    let tip = null;
    const gripOpts = { v: P(params, 'gripV', 5.0), k: P(params, 'curlK', 1), edge: P(params, 'edge', 0.18) };
    if (view === 'milo-dark' || view === 'hand-dark') { rep.grip = gripFrame(guest, 'L', D, gripOpts); }
    else {
      const A = (() => { gripFrame(guest, 'L', D, gripOpts); return captureArmPose(guest, 'L'); })();
      // the fingertips stop in front of his face, coming from the monster's shoulder (a little above his eyes)
      const dir = params.tdir ? v3(params.tdir).normalize() : shL.clone().sub(bh.centre).normalize();
      // the reach: palm down-forward, the fingers curled a little (the creep's shape), an inch short of his face
      const reach = { curl: [[0.12, 0.2, 0.26, 0.32], [0.1, 0.18, 0.24, 0.3], [0.14, 0.22, 0.28, 0.34]], spread: 0.12, wrist: [P(params, 'wristX', -0.15), 0, 0], pole: v3(P(params, 'pole', [1, 0.4, 0])).normalize(), palm: v3(P(params, 'palm', [0, -1, 0])).normalize() };
      const chk = CHECK(bh.centre);
      const rg = reachWithGap(guest, 'L', brody, { camera: chk, W, H, dir, lift: P(params, 'lift', 0.1), min3D: P(params, 'min3D', 0.1), minPx: P(params, 'minPx', 55), reach });
      rep.checkCam = { pos: chk.position.toArray().map((x) => +x.toFixed(2)), fov: 40 };
      // A (the grip) and the frozen reach are the creep's two ends: a shot blends them with s.creep (B04-B06)
      if (params.creep !== undefined) { const B = captureArmPose(guest, 'L'); blendArmPose(guest, 'L', A, B, params.creep); }
      rep.reach = { ok: rg.ok, gap3D: +rg.gap3D.toFixed(3), gapPxCheck: +rg.gapPx.toFixed(1), delta: +rg.delta.toFixed(3), elbow: +rg.elbow.toFixed(3), err: +rg.err.toFixed(3) };
      tip = guestFingertip(guest, 'L', 1);
    }
    const gp = guestPointsP3(guest);
    // cameras
    if (view === 'milo-dark') cam([-4.5, 5.1, 7.3], [-6.4, 6.0, -0.8], 60);
    else if (view === 'milo-dawn') cam(...S08_CAM);
    else if (view === 'reach-check') { const c = CHECK(bh.centre); cam(c.position.toArray(), bh.centre.clone().add(V(0, 0.05, -0.75)).toArray(), 40); }
    else if (view === 'hand-dark') { const k = rep.grip.knuckle; cam(k.clone().add(V(1.7, 0.6, 2.9)).toArray(), k.clone().add(V(0.25, -0.25, -0.2)).toArray(), 36); }
    else if (view === 'sunset-strip') { const t2 = guestFingertip(guest, 'L', 1); cam(t2.clone().add(V(-2.7, 0.8, 1.9)).toArray(), t2.clone().add(V(0.35, 0.05, -0.45)).toArray(), 40); }
    else if (view === 'head-day') { const ld = gp.lensDir.clone().setY(0).normalize(); cam(gp.head.clone().addScaledVector(ld, 4.8).add(V(0, 1.7, 0)).toArray(), gp.head.clone().add(V(0, -0.55, 0)).toArray(), 40); }
    if (view === 'sunset-strip' || view === 'head-day') brody.visible = false; // B09 he's beside it, off this frame; B15 he's elsewhere
    // light
    if (view === 'milo-dark' || view === 'hand-dark') light = lightState(renderer, scene, apt, 'dark', { camera, at: view === 'hand-dark' ? rep.grip.knuckle.clone() : gp.head.clone().add(V(0, -1.5, 0)), fill: P(params, 'fill', 0.6), hemi: P(params, 'hemi', 0.09) });
    else if (view === 'milo-dawn' || view === 'reach-check') light = lightState(renderer, scene, apt, 'dawn', { at: v3(P(params, 'keyAt', [-6.2, 4.6, -1.2])), intensity: P(params, 'key', 45), hemi: P(params, 'hemi', 0.55), angle: P(params, 'angle', 0.8), penumbra: 0.8 });
    else if (view === 'head-day') light = lightState(renderer, scene, apt, 'day', { at: gp.head, intensity: P(params, 'key', 42), hemi: P(params, 'hemi', 0.38), k: 0.3 });
    else if (view === 'sunset-strip') light = lightState(renderer, scene, apt, 'sunset-strip', { at: guestFingertip(guest, 'L', 1).add(V(0, 0.45, 0)), w: P(params, 'w', 0.55), slide: P(params, 'slide', 0.0),
      from: v3(P(params, 'from', [-11.2, 5.2, 5.4])), intensity: P(params, 'key', 300), angle: P(params, 'angle', 0.2) });
    exposure = P(params, 'exposure', view === 'milo-dark' ? 2.0 : view === 'hand-dark' ? 1.7 : view === 'sunset-strip' ? 1.15 : view === 'head-day' ? 0.92 : 1.05);
    focus = view === 'head-day' ? gp.peephole : view === 'milo-dark' ? gp.head : view === 'hand-dark' ? rep.grip.knuckle : tip || gp.head;
    if (params.report) {
      rep.doorway = doorwayCheck(guest, apt, D);
      if (tip && brody.visible) { rep.gap3D = +clearance3D(guest, 'L', brody).min.toFixed(3); rep.gapPx = +screenGapPx(camera, W, H, guest, 'L', brody).toFixed(1); }
      rep.px = pixels(camera, W, H, { head: gp.head, top: gp.top, peep: gp.peephole, tipL: gp.tipL, brodyHead: bh.centre, lintel: doorPt(D, 0, 7.25, 0) });
      rep.pts = { head: gp.head.toArray().map((x) => +x.toFixed(2)), top: gp.top.toArray().map((x) => +x.toFixed(2)), shL: shL.toArray().map((x) => +x.toFixed(2)), tipL: gp.tipL.toArray().map((x) => +x.toFixed(2)), brody: brody.position.toArray().map((x) => +x.toFixed(2)), brodyHead: bh.centre.toArray().map((x) => +x.toFixed(2)) };
    }
  }

  // ---------------------------------------------------------------------------------------- Brody's doorway (S19)
  if (view === 'brody-flash') {
    const s = setupStateP3('S19', { beat: 'B17', t: 2.0 });
    apt = makeApartmentP3(s); scene.add(apt);
    guest = makeGuestP3(); scene.add(guest);
    const D = DOORS.brody;
    doorwayPose(guest, D, { hips: P(params, 'hips', 0.95), knees: P(params, 'knees', 0.32), head: P(params, 'head', 0.3), yaw: P(params, 'yaw', 0.0), u: P(params, 'u', 0.2), armFwd: 0.05, armIn: 0.1 });
    const r = guest.userData.rig;
    // HS: the reaching hand. The other arm hangs back toward its doorway, out of the beam's hot spot
    const HS = params.hand || 'L', OS = HS === 'L' ? 'R' : 'L', sgn = OS === 'L' ? 1 : -1;
    r['arm' + OS].rotation.set(-P(params, 'hips', 0.95) + P(params, 'armBack', 0.9), sgn * Math.PI / 2, -sgn * P(params, 'armOz', 0.35));
    curlGuestFingers(guest, OS, 0.3, { spread: 0.08 });
    guest.updateMatrixWorld(true);
    const shH = r['arm' + HS].getWorldPosition(V(0, 0, 0)); // the reaching arm's shoulder
    brody = makeBrodyP3({ sandals: true }); scene.add(brody);
    // Brody front-on to the camera (facing -x), hands over his mouth, in front of it and to its left (+z)
    standAt(brody, V(P(params, 'bx', -1.5), 0, P(params, 'bz', 7.3)), -Math.PI / 2 + P(params, 'byaw', 0.0));
    brodyHandsOverMouth(brody, 1);
    if (P(params, 'turn', 0)) { brody.userData.rig.head.rotation.y += P(params, 'turn', 0); brody.updateMatrixWorld(true); }
    const bh = brodyHeadPoints(brody);
    guestLookAt(guest, bh.centre.clone().add(V(0, 0.2, 0)), { maxYaw: 0.6 });
    // its RIGHT hand to the back-left of his head (screen left, the beam's side), pulled back to a visible gap. The beam
    // comes from the left, nearly side-on, so his shadow is thrown to the right, off its torso and arms; the shadow's
    // left edge runs diagonally back from his head and passes a hair from the fingers (solved below)
    const dirBack = V(P(params, 'tdx', 0.2), P(params, 'tdy', 0.6), P(params, 'tdz', 0.77)).normalize();
    cam([P(params, 'cx', -10.0), P(params, 'cy', 5.8), P(params, 'cz', 6.9)], [P(params, 'lx', 2.0), P(params, 'ly', 5.6), P(params, 'lz', 7.7)], P(params, 'fov', 48));
    const reach = { curl: [[0.16, 0.3, 0.38, 0.44], [0.14, 0.28, 0.36, 0.42], [0.18, 0.32, 0.4, 0.46]], spread: 0.12, wrist: [P(params, 'wristX', -0.2), 0, 0], maxElbow: P(params, 'maxElbow', 1.6) };
    const rg = reachWithGap(guest, HS, brody, { camera, W, H, dir: dirBack, lift: P(params, 'lift', 0.25), min3D: 0.1, minPx: P(params, 'minPx', 55), reach });
    rep.reach = { ok: rg.ok, gap3D: +rg.gap3D.toFixed(3), gapPx: +rg.gapPx.toFixed(1), delta: +rg.delta.toFixed(3), elbow: +rg.elbow.toFixed(3), err: +rg.err.toFixed(3) };
    // the beam: Milo off frame left; solve its position on an arc so his shadow's edge is a hair from its fingers
    // 'a hair', but one you can see at phone size: the C2 55 px at 1080 x 1920, turned into units at the fingertip's depth
    const tipD = guestFingertip(guest, HS, 1).clone().applyMatrix4(camera.matrixWorldInverse).z * -1;
    const wantGap = P(params, 'want', null) ?? P(params, 'wantPx', 55) * 2 * tipD * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / 1920;
    rep.wantGap = +wantGap.toFixed(3);
    if (params.sweep) { // gap vs the beam's azimuth and height, for tuning
      const hc = brody.userData.rig.head.getWorldPosition(V(0, 0, 0)); rep.sweep = [];
      for (const y of params.sweep.ys || [4.6, 5.0, 5.4]) for (let az = params.sweep.a0 ?? -1.2; az <= (params.sweep.a1 ?? 0.2) + 1e-6; az += params.sweep.da ?? 0.1) {
        const R = params.sweep.R ?? 7, pos = V(hc.x - Math.cos(az) * R, y, hc.z + Math.sin(az) * R), g = shadowGap(pos, brody, guest, { side: HS });
        rep.sweep.push([y, +az.toFixed(2), +g.handGap.toFixed(3), g.handShadowed, g.bodyShadowed]);
      }
    }
    let from;
    if (params.from) from = v3(params.from);
    else if (P(params, 'screenSolve', 1)) {
      const sol = solveBeamForScreenGap(brody, guest, apt, camera, W, H, { side: HS, radius: P(params, 'beamR', 7.2), height: P(params, 'beamY', 4.6), heights: P(params, 'beamYs', [5.6, 5.8, 6.0, 6.2]), from: P(params, 'azFrom', -0.55), to: P(params, 'azTo', -0.2), wantPx: P(params, 'wantPx', 55), steps: P(params, 'steps', 5) });
      from = sol.pos; rep.beamSolve = { az: +sol.az.toFixed(3), px: +sol.px.toFixed(1), gap3D: +sol.gap3D.toFixed(3), bodyShadowed: sol.bodyShadowed, handShadowed: sol.handShadowed, pos: sol.pos.toArray().map((x) => +x.toFixed(2)), tries: sol.tries };
    } else {
      const sol = solveBeamForShadowGap(brody, guest, { side: HS, radius: P(params, 'beamR', 7.0), height: P(params, 'beamY', 4.0), from: P(params, 'azFrom', -1.45), to: P(params, 'azTo', -0.05), want: wantGap, steps: P(params, 'steps', 36), bodyWeight: P(params, 'bodyW', 0.5) });
      from = sol.pos; rep.beamSolve = { az: +sol.az.toFixed(3), gap: +sol.gap.toFixed(3), bodyShadowed: sol.bodyShadowed, handShadowed: sol.handShadowed, pos: sol.pos.toArray().map((x) => +x.toFixed(2)) };
    }
    const sg = shadowGap(from, brody, guest, { side: HS });
    if (params.report) { const t0 = Date.now(); const ss = screenShadowGap(from, brody, guest, apt, camera, W, H, { side: HS }); rep.screenShadow = { px: +ss.px.toFixed(1), at: ss.at && ss.at.map((x) => Math.round(x)), hit: ss.hit && ss.hit.toArray().map((x) => +x.toFixed(2)), obj: ss.object && [ss.object.name, ss.object.parent && ss.object.parent.name, ss.object.parent && ss.object.parent.parent && ss.object.parent.parent.name], ms: Date.now() - t0 }; }
    rep.shadow = { handGap: +sg.handGap.toFixed(3), handShadowed: sg.handShadowed, bodyShadowed: sg.bodyShadowed, of: sg.samples, bodyPts: sg.bodyPoints.map((p) => p.toArray().map((x) => +x.toFixed(2))) };
    const aim = v3(P(params, 'beamAt', null) || from.clone().add(beamCentreDir(from, [bh.centre, guestFingertip(guest, HS, 1), guestPointsP3(guest).head]).multiplyScalar(8)));
    light = lightState(renderer, scene, apt, 'flashlight', { camera, from, at: aim, intensity: P(params, 'key', 150), angle: P(params, 'angle', 0.4), penumbra: P(params, 'pen', 0.35), fill: P(params, 'fill', 0.1), hemi: P(params, 'hemi', 0.035) });
    const gp = guestPointsP3(guest);
    // dust in the beam, so the edge of his shadow shows in mid-air beside its fingers
    if (P(params, 'haze', 0)) {
      const tipW = HS === 'L' ? gp.tipL : gp.tipR;
      const fwd = V(0, 0, 0); camera.getWorldDirection(fwd);
      const near = P(params, 'hazeNear', 0.6), far = P(params, 'hazeFar', 0.6); // the stack runs through the fingertips' depth
      beamHaze(scene, camera, { along: [tipW.clone().addScaledVector(fwd, -near), tipW.clone().addScaledVector(fwd, far)], n: P(params, 'hazeN', 7),
        size: 10, opacity: P(params, 'hazeA', 0.02) });
    }
    exposure = P(params, 'exposure', 1.3);
    focus = bh.centre;
    if (params.report) {
      rep.doorway = doorwayCheck(guest, apt, D);
      rep.px = pixels(camera, W, H, { head: gp.head, peep: gp.peephole, tip: HS === 'L' ? gp.tipL : gp.tipR, brodyHead: bh.centre, from, brodyPeephole: V(6.72, 6.21, 6.2) });
      rep.pts = { head: gp.head.toArray().map((x) => +x.toFixed(2)), shoulder: shH.toArray().map((x) => +x.toFixed(2)), tip: (HS === 'L' ? gp.tipL : gp.tipR).toArray().map((x) => +x.toFixed(2)), brodyHead: bh.centre.toArray().map((x) => +x.toFixed(2)), from: from.toArray().map((x) => +x.toFixed(2)) };
    }
  }

  // ---------------------------------------------------------------------------------------- the living room from above
  if (view === 'living-day') {
    const s = setupStateP3('S14', { beat: 'B14', t: 0.3 });
    apt = makeApartmentP3({ ...s, chair: 'tipped', chairPos: V(-5.6, 0, 0.2), remote: 'closed', phones: 'table', light: 'day', window: 'day' }); scene.add(apt);
    // ceilings + roofs off for the overview
    apt.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.y - 9.5) < 0.05) o.visible = false;
      if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.position.y > 9.55) o.visible = false; });
    for (const l of (apt.userData.ceilingLights || [])) l.visible = false;
    cam([P(params, 'cx', -2.5), P(params, 'cy', 41), P(params, 'cz', 2.0)], [-2.5, 0, 2.0], 44);
    camera.up.set(1, 0, 0); camera.lookAt(v3(P(params, 'look', [-2.5, 0, 2.0]))); camera.updateMatrixWorld(true);
    light = lightState(renderer, scene, apt, 'day', { at: V(-3, 0, 2), intensity: P(params, 'key', 260), hemi: P(params, 'hemi', 0.9), angle: 1.0, from: V(-11.4, 7.2, 6.2) });
    exposure = P(params, 'exposure', 1.0);
    focus = null;
    if (params.report) rep.px = pixels(camera, W, H, { miloDoor: DOORS.milo.O, brodyDoor: DOORS.brody.O, window: V(-12, 0, 6.4), couch: V(0.5, 0, 3.3), table: V(0.5, 0, -0.4), sw: V(-4.25, 0, -3.97) });
  }

  if (light) light.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus, aperture: P(params, 'ap', 0.0004), exposure, bloom: { strength: 0.3, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 } });
}
