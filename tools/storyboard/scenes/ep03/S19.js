// S19 (Part 3, B17 1:00.60 -> B18 from 'Don't' -> B19 freeze; THE PEAK): Brody front-on in the warm flashlight beam,
// his back a step from the pale right wall, just past the latch side of his own open doorway; the monster stooped out of
// that doorway on his right (frame left), frozen in the beam, its gray head and peephole turned toward the beam, its long
// left arm crooked out to its side and over his beanie, its three long fingers draped over the top of his head, behind
// it and above it, in front of the pale wall. A local three.js storyboard mockup (not AI output, not a final frame).
// REVIEW RESTAGE (step-3 review, both lenses): the first staging had Brody 8.5 units out in the room, so his shadow fell
// on its dark navy torso (invisible) and the head turn changed nothing. Here:
//   - Brody stands where S18-end left him, beside his door on the latch side (BRODY_SPOT), facing the room and the beam.
//     The picture that hung on the right wall is taken down for this setup (hidden), so the wall behind the fingers is
//     clean. The monster's feet stay on its threshold (doorwayCheck ok); its head is ~690 px clear of his.
//   - The beam comes from Milo, off frame left (BULB, held out at his chest; S20 is the same beam), low, past Brody's
//     head. Brody's shadow falls back and to the right on the pale wall; its top edge lies a visible gap under the
//     fingertips (screenShadowGap setOnly, at 1080 wide: B17 ~60 px, B18 ~48, the freeze ~28; never 0); no part of the
//     hand is in it (shadow3D.handShadowed 0).
//   - B18 / B19: he begins to turn toward his door (toward it): his body turns (0.12 rad at B18, 0.25 at the freeze),
//     his head more (0.25, then 0.5), his shoulders come up (the hunch, 0.06 then 0.13): his head's shadow climbs the wall
//     toward its fingertips and the gap narrows. It does not move (lit). If he turns, his shadow hits its hand.
//   - Its arm (the sleeve) passes in front of and over his beanie (camera side), 0.6+ clear of him (rep.armClear3D); the
//     fingertips are 0.4 (B17) to 0.25 (freeze) clear of his head (rep.gap).
//   - Brody's door leaf at BRODY_OPEN: its new brass peephole (B15's black) shows through the top of the doorway past
//     its stooped back (rep.doorPeepholeSeen). The beam's soft edge spills on the casing; a faint cold rim (a sourceless
//     render fill, no in-world source) on its blazer so the door-wide torso reads navy, not a black hole.
// FRAMES (params.tag):
//   ''       S19.png        B17: the hard cut on the scare peak. Hands over his mouth, eyes front.
//   'b18'    S19-b18.png    B18 after 'Don't' (cut from S20): the turn begun.
//   'end'    S19-end.png    B19: the freeze. The end card sits on x 85-915, y 715-1275: his face, its fingers, its head
//                           and the gap are all above y 700.
// LIGHT: 'flashlight' (the warm old bulb, ~2400 K) + the faint render fill + the cold rim on the blazer (no source).
import * as THREE from 'three';
import {
  makeApartmentP3, setupStateP3, lightState, makeGuestP3, doorwayPose, doorwayCheck, shadowGap, reachArm, clearance3D, screenGapPx,
  guestLookAt, guestPointsP3, makeBrodyP3, brodyHandsOverMouth, brodyHeadPoints, standAt, DOORS, V, curlGuestFingers, guestFingertip,
  screenShadowGap, MILO_BEAM_SPOT,
} from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { mkCam, P, v3, layoutFlags, fallenChair, seen } from './S11-S20-lib.js';

export const CAMERA = { pos: [-7.5, 6.8, 9.8], target: [5.0, 3.35, 6.95], fov: 44, label: 'S19' };
export const BRODY_SPOT = [5.6, 0, 8.4];              // beside his door (latch side), his back a step from the wall
export const BRODY_YAW = -Math.PI / 2 + 0.15;          // facing the room and the beam, a little toward the lens
export const BULB = [-5.4, 4.6, 5.45];                 // Milo's flashlight bulb, held out at his chest (S20 uses the same beam)
export const GUEST_POSE = { hips: 1.1, knees: 0.45, head: 0.3, yaw: 0.0, u: -0.05, armFwd: 0.05, armIn: 0.1 };
export const ARM_R = [0.62, -0.3, 0.35];                // its right arm: swing back from hanging, in toward the body, elbow
export const ARM_POLE = [0, 0, -1];                      // the left arm's elbow: out to its side (toward the hinge), so the forearm
                                                       // comes over his beanie from frame left and the fingers drape over it
export const ARM_PALM = [0, -1, 0];
export const DOOR_OPEN = 1.62;                         // Brody's leaf (BRODY_OPEN 1.62): its room face toward the lens
// the fingertip target from the top of his beanie (world): behind (+x), up, a little toward the wall side
export const TIP_FROM_TOP = [0.55, 0.7, 0.12];
export const GUEST_LOOK = [-3, 4.5, 9];               // its peephole turned toward the beam / the lens
const TAGS = { '': { beat: 'B17', t: 1.0, body: 0, head: 0, hunch: 0 }, b18: { beat: 'B18', t: 1.9, body: 0.12, head: 0.25, hunch: 0.06 },
  end: { beat: 'B19', t: 3.0, body: 0.25, head: 0.5, hunch: 0.13 } };

// Brody's turn: the whole figure turns `body` toward his door (behind him on his right: - yaw from facing the room),
// the head turns `head` more, and the shoulders hunch up `hunch` (the arms' pivots and the head rise together).
export function brodyTurn(brody, { body = 0, head = 0, hunch = 0 } = {}) {
  const r = brody.userData.rig;
  brody.rotation.y -= body;
  if (!r.hunchBase) r.hunchBase = { head: r.head.position.y, armR: r.armR.position.y, armL: r.armL.position.y };
  r.head.position.y = r.hunchBase.head + hunch; r.armR.position.y = r.hunchBase.armR + hunch * 0.8; r.armL.position.y = r.hunchBase.armL + hunch * 0.8;
  r.head.rotation.y -= head;
  brody.updateMatrixWorld(true);
}

// The staging (also used by FLOORPLAN.js): the set state applied, the monster in Brody's doorway with its left arm over
// his head, Brody on his spot (B17 pose unless `turn` is given). Returns { guest, brody, D, reach, tipTarget }.
export function stageS19(scene, apt, { spot = BRODY_SPOT, yaw = BRODY_YAW, pose = GUEST_POSE, tipFromTop = TIP_FROM_TOP, turn = null, doorOpen = DOOR_OPEN, lookAt = null, armR = ARM_R, pole = ARM_POLE, palm = ARM_PALM } = {}) {
  if (apt.userData.doors.brody) { apt.userData.doors.brody.hinge.rotation.y = doorOpen; apt.updateMatrixWorld(true); }
  const D = DOORS.brody;
  const guest = makeGuestP3(); scene.add(guest);
  doorwayPose(guest, D, pose);
  const r = guest.userData.rig;
  // its right arm (the hinge side) hangs forward out of the doorway, fingers loosely curled
  r.armR.rotation.set(-pose.hips + armR[0], -Math.PI / 2, armR[1]); if (r.armR.userData.elbow) r.armR.userData.elbow.rotation.set(armR[2], 0, 0);
  curlGuestFingers(guest, 'R', [[0.2, 0.35, 0.45, 0.5], [0.18, 0.33, 0.43, 0.48], [0.22, 0.37, 0.47, 0.52]], { spread: 0.1 });
  guest.updateMatrixWorld(true);
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody);
  standAt(brody, v3(spot), yaw);
  brodyHandsOverMouth(brody, 1);
  const bh0 = brodyHeadPoints(brody);
  guestLookAt(guest, lookAt ? v3(lookAt) : bh0.top.clone().add(V(0, 0.4, 0)), { maxYaw: 0.7, maxPitch: 0.9 });
  // the left arm: arched up over his beanie (the elbow toward the ceiling), the middle fingertip hanging behind its top
  const tipTarget = bh0.top.clone().add(v3(tipFromTop));
  const reach = reachArm(guest, 'L', tipTarget, { curl: [[0.32, 0.42, 0.5, 0.55], [0.3, 0.4, 0.48, 0.52], [0.34, 0.44, 0.52, 0.57]], spread: 0.16,
    wrist: [0.55, 0, 0], maxElbow: 1.6, pole: v3(pole).normalize(), palm: v3(palm).normalize(), poleW: 1, palmW: 0.8 });
  if (turn) brodyTurn(brody, turn);
  return { guest, brody, D, reach, tipTarget };
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const T = TAGS[tag] || (tag.startsWith('x') ? TAGS[params.as || ''] : null); if (!T) throw new Error('S19: unknown tag ' + tag); // x*: trial renders
  const rep = { tag, beat: T.beat, t: T.t };
  const scene = new THREE.Scene();
  const s = setupStateP3('S19', { beat: T.beat, t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  // the right-wall picture (z 9.0) is taken down for this setup: the wall behind its fingers is clean
  { const living = apt.getObjectByName('LIVING'); if (living) for (const o of living.children) if (o.isGroup && Math.abs(o.position.x - 6.92) < 0.06 && Math.abs(o.position.z - 9.0) < 0.06) o.visible = false; }
  const turn = { body: P(params, 'body', T.body), head: P(params, 'head', T.head), hunch: P(params, 'hunch', T.hunch) };
  const st = stageS19(scene, apt, { spot: P(params, 'spot', BRODY_SPOT), yaw: P(params, 'yaw', BRODY_YAW), pose: { ...GUEST_POSE, ...(params.pose || {}) },
    tipFromTop: P(params, 'tipFromTop', TIP_FROM_TOP), doorOpen: P(params, 'doorOpen', DOOR_OPEN), lookAt: P(params, 'gLook', GUEST_LOOK), armR: P(params, 'armR', ARM_R), pole: P(params, 'pole', ARM_POLE), palm: P(params, 'palm', ARM_PALM) });
  const { guest, brody, D } = st;
  rep.reach = { err: +st.reach.err.toFixed(3), elbow: +st.reach.elbow.toFixed(2) };
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // the no-contact gap (3D and on screen), measured in the B17 pose and again after the turn
  rep.gapB17 = { gap3D: +clearance3D(guest, 'L', brody).min.toFixed(3), gapPx: +screenGapPx(camera, W, H, guest, 'L', brody).toFixed(1) };
  brodyTurn(brody, turn);
  rep.gap = { gap3D: +clearance3D(guest, 'L', brody).min.toFixed(3), gapPx: +screenGapPx(camera, W, H, guest, 'L', brody).toFixed(1) };
  // the arm (upper arm and sleeve, not the hand): its clearance from his head and body (corners of each block)
  { const pts = []; const wr = guest.userData.rig.wristL;
    guest.userData.rig.armL.traverse((m) => { if (!m.isMesh) return; for (let q = m; q; q = q.parent) if (q === wr) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push({ p: m.localToWorld(V(x, y, z)), r: 0 }); });
    rep.armClear3D = +clearance3D(guest, 'L', brody, { pts }).min.toFixed(3); }
  const from = v3(P(params, 'from', BULB));
  const bh = brodyHeadPoints(brody);
  const sg = shadowGap(from, brody, guest, { side: 'L' });
  rep.shadow3D = { handGap: +sg.handGap.toFixed(3), handShadowed: sg.handShadowed, bodyShadowed: sg.bodyShadowed };
  if (params.report || params.measure) {
    const ss = screenShadowGap(from, brody, guest, apt, camera, W, H, { side: 'L', setOnly: true, maxPx: 300 });
    rep.screenShadowPx = Number.isFinite(ss.px) ? +ss.px.toFixed(1) : null; rep.shadowAt = ss.at && ss.at.map((x) => Math.round(x * 1080 / W)); rep.shadowOn = ss.object && (ss.object.name || ss.object.parent && ss.object.parent.name);
  }
  const gp = guestPointsP3(guest);
  // the beam: aimed between Brody's head and its fingertips; wider than the lib default so its soft edge spills on the
  // doorway's casing and threshold (the opening reads)
  const tip = guestFingertip(guest, 'L', 1);
  const aim = v3(P(params, 'aim', bh.centre.clone().lerp(tip, 0.35).add(V(0, -0.2, 0)).toArray()));
  const light = lightState(renderer, scene, apt, 'flashlight', { camera, from, at: aim, intensity: P(params, 'key', 150), angle: P(params, 'angle', 0.55), penumbra: 0.45,
    fill: P(params, 'fill', 0.1), hemi: 0.035 });
  // the faint cold rim on its blazer (a sourceless render fill from behind it, so the navy torso reads; no in-world light)
  const rimI = P(params, 'rim', 0.5);
  if (rimI > 0) {
    const rim = new THREE.RectAreaLight(0x6f86c8, rimI * 10, 5, 7);
    rim.position.copy(gp.hips.clone().add(V(-0.5, 4.5, -4.5))); rim.lookAt(gp.hips.clone().lerp(gp.neck, 0.6)); scene.add(rim);
  }
  light.finish();
  rep.doorway = doorwayCheck(guest, apt, D);
  { const ph = []; apt.traverse((o) => { if (o.name === 'PEEPHOLE_DOOR' || o.name === 'PEEPHOLE') { let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (vis) ph.push(o.getWorldPosition(V(0, 0, 0))); } });
    const isPh = (o) => { for (let q = o; q; q = q.parent) if (q.name === 'PEEPHOLE_DOOR' || q.name === 'PEEPHOLE') return true; return false; };
    const bp = ph.filter((p) => p.x > 6.5);
    rep.brodyPeephole = bp.map((p) => p.toArray().map((x) => +x.toFixed(2)));
    rep.doorPeepholeSeen = bp.map((p) => seen(camera, [apt, guest, brody], p, isPh)); rep.brodyPeepholeW = bp[0]; }
  const pts = { head: gp.head, peep: gp.peephole, tip, brodyHead: bh.centre, brodyTop: bh.top, brodyFace: bh.face, from, neck: gp.neck, hips: gp.hips, brodyPeephole: rep.brodyPeepholeW };
  delete rep.brodyPeepholeW;
  rep.px = pixels(camera, W, H, pts);
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.layout = layoutFlags(rep.px, ['head', 'tip', 'brodyHead', 'brodyFace', 'brodyPeephole'], { card: tag === 'end' });
  rep.headsApartPx = rep.px.head && rep.px.brodyHead ? Math.round(Math.hypot(rep.px.head[0] - rep.px.brodyHead[0], rep.px.head[1] - rep.px.brodyHead[1])) : null;
  rep.miloBeamSpotDist = +V(from.x, 0, from.z).distanceTo(MILO_BEAM_SPOT).toFixed(2);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: bh.centre.clone().lerp(tip, 0.5), aperture: P(params, 'ap', 0.0003), exposure: P(params, 'exposure', 1.3),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.5 } });
}
