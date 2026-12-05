// S19 (Part 3, B17 0:60.60 -> B18 from 'Don't' -> B19 freeze; THE PEAK): Brody front-on in the warm flashlight beam. A
// local three.js storyboard mockup (not AI output, not a final frame). Staging ported from REF-P3 'brody-flash' (the
// approved look), re-framed for the freeze.
// Brody stands front-on to us, both hands clamped over his mouth, lit by the old flashlight's warm beam from Milo, off
// frame left (MILO_BEAM_SPOT; the beam's position is solved so the edge of Brody's shadow passes a visible hair from its
// fingertips: solveBeamForScreenGap). Right behind him, the monster stoops through HIS open bedroom doorway (feet on the
// threshold), lit and frozen; its left hand's fingers stop an inch from the back of his head (reachWithGap: a 3D gap and
// >= 55 px on screen). The new brass peephole sits high on Brody's door (it appeared in the black, B15). Light holds it:
// in every frame here it is lit and does not move; only Brody's head turns.
// FRAMES (params.tag):
//   ''       S19.png        B17: the hard cut on the scare peak. Hands over his mouth, eyes front.
//   'b18'    S19-b18.png    B18 after 'Don't' (cut from S20): his head has begun a quarter turn toward it (0.2 rad);
//                           his shadow's edge creeps toward its fingers, never onto them.
//   'end'    S19-end.png    B19: the freeze (head turned 0.42 rad). The end card sits on x 85-915, y 715-1275, so his
//                           head, its fingers, its head and the gap are all above y 700.
// CAMERA: locked off (see CAMERA), front-on to Brody from the kitchen side, tilted so the action sits in the top third.
// LIGHT: 'flashlight' (the warm old bulb, ~2400 K), a very faint render fill.
import * as THREE from 'three';
import {
  makeApartmentP3, setupStateP3, lightState, makeGuestP3, doorwayPose, doorwayCheck, reachWithGap, shadowGap, solveBeamForScreenGap,
  guestLookAt, guestPointsP3, makeBrodyP3, brodyHandsOverMouth, brodyHeadPoints, standAt, DOORS, V, curlGuestFingers, guestFingertip,
  screenShadowGap, MILO_BEAM_SPOT,
} from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { mkCam, P, v3, layoutFlags, fallenChair, seen } from './S11-S20-lib.js';

export const CAMERA = { pos: [-9.6, 5.6, 9.6], target: [2.0, 2.4, 6.6], fov: 64, label: 'S19' };
export const BRODY_SPOT = [-1.5, 0, 7.3];
const TAGS = { '': { beat: 'B17', t: 1.0, turn: 0 }, b18: { beat: 'B18', t: 1.9, turn: 0.2 }, end: { beat: 'B19', t: 3.0, turn: 0.42 } };
const beamCentreDir = (p, pts) => pts.filter(Boolean).reduce((acc, q) => acc.add(q.clone().sub(p).normalize()), V(0, 0, 0)).normalize();

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S19: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: T.t };
  const scene = new THREE.Scene();
  const s = setupStateP3('S19', { beat: T.beat, t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  // Brody's door: swung a little less than the lib's BRODY_OPEN (1.62) so its living-room face, with the new brass
  // peephole high on it, turns toward the lens (still clear of the monster: doorwayCheck below)
  const doorOpen = P(params, 'doorOpen', 1.62);
  apt.userData.doors.brody.hinge.rotation.y = doorOpen; apt.updateMatrixWorld(true);
  const guest = makeGuestP3(); scene.add(guest);
  const D = DOORS.brody;
  doorwayPose(guest, D, { hips: 0.95, knees: 0.32, head: 0.3, yaw: 0.0, u: P(params, 'u', 0.2), armFwd: 0.05, armIn: 0.1 });
  const r = guest.userData.rig;
  // the reaching hand: L. The other arm hangs back toward its doorway, out of the beam's hot spot
  const HS = 'L', OS = 'R', sgn = -1;
  r['arm' + OS].rotation.set(-0.95 + 0.9, sgn * Math.PI / 2, -sgn * 0.35);
  curlGuestFingers(guest, OS, 0.3, { spread: 0.08 });
  guest.updateMatrixWorld(true);
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // Brody front-on (facing -x, toward us), hands over his mouth, in front of it
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody);
  standAt(brody, v3(P(params, 'spot', BRODY_SPOT)), -Math.PI / 2);
  brodyHandsOverMouth(brody, 1);
  const bh0 = brodyHeadPoints(brody);
  guestLookAt(guest, bh0.centre.clone().add(V(0, 0.2, 0)), { maxYaw: 0.6 });
  // its fingers to the back-left of his head, pulled back to a visible gap (solved with his head facing front: B17; the
  // hand never moves after that, so the turn below only changes his head)
  const dirBack = V(0.2, 0.6, 0.77).normalize();
  const reach = { curl: [[0.16, 0.3, 0.38, 0.44], [0.14, 0.28, 0.36, 0.42], [0.18, 0.32, 0.4, 0.46]], spread: 0.12, wrist: [-0.2, 0, 0], maxElbow: 1.6 };
  const rg = reachWithGap(guest, HS, brody, { camera, W, H, dir: dirBack, lift: 0.25, min3D: 0.1, minPx: 55, reach });
  rep.reach = { ok: rg.ok, gap3D: +rg.gap3D.toFixed(3), gapPx: +rg.gapPx.toFixed(1) };
  // the beam: Milo off frame left, solved (once, with his head front) so his shadow's edge is a visible hair from its fingers
  let from;
  if (params.from) from = v3(params.from);
  else {
    const sol = solveBeamForScreenGap(brody, guest, apt, camera, W, H, { side: HS, radius: 7.2, height: 4.6, heights: [5.6, 5.8, 6.0, 6.2], from: -0.55, to: -0.2, wantPx: 55, steps: 5 });
    from = sol.pos; rep.beamSolve = { az: +sol.az.toFixed(3), px: +sol.px.toFixed(1), gap3D: +sol.gap3D.toFixed(3), pos: sol.pos.toArray().map((x) => +x.toFixed(2)) };
  }
  // B18-B19: his head turns toward it (a quarter turn begun); it does not move
  if (T.turn) { brody.userData.rig.head.rotation.y += T.turn; brody.updateMatrixWorld(true); }
  const bh = brodyHeadPoints(brody);
  const sg = shadowGap(from, brody, guest, { side: HS });
  rep.shadow3D = { handGap: +sg.handGap.toFixed(3), handShadowed: sg.handShadowed };
  if (params.report) { const ss = screenShadowGap(from, brody, guest, apt, camera, W, H, { side: HS }); rep.screenShadowPx = +(ss.px * 1080 / W).toFixed(1); }
  const aim = from.clone().add(beamCentreDir(from, [bh.centre, guestFingertip(guest, HS, 1), guestPointsP3(guest).head]).multiplyScalar(8));
  const light = lightState(renderer, scene, apt, 'flashlight', { camera, from, at: aim, intensity: P(params, 'key', 150), angle: 0.4, penumbra: 0.35, fill: 0.1, hemi: 0.035 });
  light.finish();
  const gp = guestPointsP3(guest);
  rep.doorway = doorwayCheck(guest, apt, D).ok;
  { const ph = []; apt.traverse((o) => { if (o.name === 'PEEPHOLE_DOOR' || o.name === 'PEEPHOLE') { let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (vis) ph.push(o.getWorldPosition(V(0, 0, 0))); } });
    rep.doorPeepholes = ph.map((p) => p.toArray().map((x) => +x.toFixed(2)));
    rep.doorPeepholePx = ph.map((p) => { const q = p.clone().project(camera); return [Math.round((q.x + 1) / 2 * 1080), Math.round((1 - q.y) / 2 * 1080 * H / W)]; });
    rep.doorPeepholeSeen = ph.map((p) => seen(camera, [apt, guest, brody], p, (o) => { for (let q = o; q; q = q.parent) if (q.name === 'PEEPHOLE_DOOR' || q.name === 'PEEPHOLE') return true; return false; })); }
  rep.doorwayFull = doorwayCheck(guest, apt, D);
  rep.px = pixels(camera, W, H, { head: gp.head, peep: gp.peephole, tip: gp.tipL, brodyHead: bh.centre, brodyFace: bh.face, from, brodyPeephole: V(6.72, 6.21, 6.2) });
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.layout = layoutFlags(rep.px, ['head', 'tip', 'brodyHead', 'brodyFace', 'brodyPeephole'], { card: tag === 'end' });
  rep.miloBeamSpotDist = +V(from.x, 0, from.z).distanceTo(MILO_BEAM_SPOT).toFixed(2);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: bh.centre, aperture: P(params, 'ap', 0.0003), exposure: P(params, 'exposure', 1.3),
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.85 }, post: { grain: 0.05, vignette: 0.5 } });
}
