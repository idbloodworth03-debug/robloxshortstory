// S04 (Part 4 "Never Dark", B04 0:09.45-0:12.03, LAUGH 1): side-on in the raised beam. A local three.js storyboard mockup
// (not AI output, not a final frame).
//   "Bro. That's my room." Brody has finished his turn: he faces it, under its frozen arm and hand, his head tipped way
//   back to look up at it; on 'room' he jabs his right (wristband) arm down and forward at his doorway, between its
//   feet on his threshold; in the 0.5 s tail he ducks out to his left (toward the living room), never touching it. It
//   doesn't move: Part 3's freeze pose, unchanged, lit by Milo's raised beam (off frame left). His shadow falls low on
//   the wall beside his door (z 9.24), 0.9 below the shadow of its fingertips (wallShadowTop drop).
// FRAMES (params.tag):
//   ''     S04.png      B04 on 'room' (1.77 s): the jab, his head back, looking up at it.
//   'end'  S04-end.png  B04 tail (2.53 s): ducking out: the whole body leaning to his left, head down, eyes up at it.
// STAGING: the space he has is a pocket 2.5 deep between its raised arm (z 7.5) and the front wall (z 10), closed by
// the door wall (x 7) and by its shoulder (x 3, y 5.2-6.2). Turned to face it (yaw PI) he can't stay on Part 3's spot
// (BRODY_SPOT, x 5.6): his right arm would be in the door wall; he stands at BRODY_S04 (1.7 further into the room, the
// cut from S03 hides the cheat), with his head 0.6 clear of its arm (Part 3's contact3d) and 73 px clear on screen at
// 1080 (Part 3's silgap; 24 px at phone size). Every jab toward the doorway at chest height or above crosses its arm or
// torso on screen (searched: 60 directions, node probes), so the jab points down and forward, at its feet in his
// doorway. A toy can't bend at the knees, and bending forward would put his head into its arm: the duck is the whole
// torso leaning out sideways about the hips (lean), with a step along the wall (DUCK_S04).
// CAMERA: in the room on the kitchen side, at head height of it, looking along its stooped back toward the door wall
// (CAMERA below): Brody in profile, its arm rising over him, its head with the brass peephole nearest the lens.
// LIGHT: 'beam-raised' (raise 1) with the bulb at SHADOW_P4.closeCheat as in S02-b03 (Milo off screen), lib/ep04-set.js:
// the warm beam, the Brody-only cold fill, its blazer rim, the touch on its third fingertip; plus a soft cool lift on
// its blazer (lib/ep04-shots-apt.js navyLift, k 0.5) so it reads navy, not charcoal.
// CHECKS (params.report): Part 3's silhouette gap and 3D contact (lib/ep04-shots-apt.js silGapP4 / contact3dP4, and the
// Part 3 probes copied to series/dont-open-the-door/ep04/src/qa_probes: silgap.mjs, contact3d.mjs), its feet on the
// threshold, the beam on it, the shadow edge, the walls (searched in node: no part of Brody in a wall).
import * as THREE from 'three';
import { makeBrodyP3, standAt, brodyHeadPoints, guestFingertip, guestPointsP3 } from '../../lib/ep03-set.js';
import { shotBake } from '../../lib/ep02v2-s0813.js';
import {
  setupStateP4, makeApartmentP4, makeFrozenGuest, lightStateP4, shadowEdgeP4, wallShadowTop, beamCoverage, coneCovers,
  mkCam, DOORS, BEATS_P4, WORDS_P4, aimLimbP4, V, SHADOW_P4,
} from '../../lib/ep04-set.js';
import { P, v3, r2, silGapP4, contact3dP4, pxP4, layoutP4, feetP4, lookAtP4, navyLift, guestColourPts } from '../../lib/ep04-shots-apt.js';

// Review fix (look: the jab and the duck sat in the caption band): the lens pitched down ~7.5 degrees (target y 5.3 ->
// 3.9): his face at y ~700 (S04) / ~850 (S04-end), the jab hand and the wristband above y 1100, its fingertips below
// the top overlays.
export const CAMERA = { pos: [-7.5, 7.0, 8.4], target: [4.0, 3.9, 7.6], fov: 50, label: 'S04 (side-on)' };
export const BRODY_S04 = [3.9, 0, 8.95];
export const BRODY_S04_YAW = Math.PI;   // facing -z: its stooped flank and the arm rising over him; his back to the front wall (z 10)
export const JAB_S04 = [0.171, -0.866, -0.47];   // his right arm: down and forward, at the doorway between its feet (his room)
export const DUCK_S04 = [4.5, 0, 9.05];   // the end: a step along the wall, the whole body leaning out to his left (toward the living room), head down
const B04_END = BEATS_P4[3].t1 - BEATS_P4[3].t0;
export const TAGS = { '': { beat: 'B04', t: WORDS_P4.B04.room }, end: { beat: 'B04', t: B04_END - 0.05 } };

// the toy bend (brodyFloorHand's): the torso tips forward about the hips, the legs stay straight down
function bend(fig, a) {
  const r = fig.userData.rig;
  r.body.rotation.set(a, 0, 0); r.body.position.set(0, 2 - 2 * Math.cos(a), -2 * Math.sin(a));
  r.legR.rotation.set(-a, 0, r.legR.rotation.z); r.legL.rotation.set(-a, 0, r.legL.rotation.z);
  fig.updateMatrixWorld(true);
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S04: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: +T.t.toFixed(3) };
  const scene = new THREE.Scene();
  const s = setupStateP4('S04', { beat: T.beat, t: P(params, 't', T.t) });
  const apt = makeApartmentP4(s); scene.add(apt);
  const guest = makeFrozenGuest(scene);
  const gr = guest.userData.rig, gp = guestPointsP3(guest);
  const handL = gr.wristL.getWorldPosition(V(0, 0, 0)).lerp(guestFingertip(guest, 'L', 1), 0.5);
  // Brody
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  brody.userData.rig.head.traverse((o) => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width < 0.05 && o.material) {
    o.material = o.material.clone(); o.material.roughness = 0.95; if ('clearcoat' in o.material) o.material.clearcoat = 0; } });   // S19's matte beanie ribs
  const duck = tag === 'end';
  const pos = v3(P(params, 'bpos', duck ? DUCK_S04 : BRODY_S04)), yaw = P(params, 'byaw', BRODY_S04_YAW);
  standAt(brody, pos, yaw);
  if (!duck) {
    // the look up at it, the head way back; the jab down and forward at his doorway, between its feet
    rep.look = lookAtP4(brody, v3(P(params, 'lookAt', [3.2, 7.2, 7.4])), { maxPitch: P(params, 'pitch', 0.6) });   // up at its shoulder and the arm rising from it
    { const sh = br.armR.getWorldPosition(V(0, 0, 0)); aimLimbP4(br.armR, sh.clone().add(v3(P(params, 'jabDir', JAB_S04)).normalize().multiplyScalar(2)), P(params, 'jabTwist', 0)); }
    br.armL.rotation.set(0.05, 0, 0.1);
  } else {
    // ducking out to his left: the torso leaning out sideways about the hips, arms in, eyes still up on it
    bend(brody, P(params, 'bend', 0));
    { const lr = P(params, 'lean', -0.45); if (lr) { const b = br.body; b.rotation.z = lr; b.position.x += 2 * Math.sin(lr); b.position.y += 2 - 2 * Math.cos(lr); } }
    br.legL.rotation.z = P(params, 'splay', 0.3) - P(params, 'lean', -0.45); br.legR.rotation.z = -0.06 - P(params, 'lean', -0.45);
    br.head.rotation.set(P(params, 'headDown', -0.15), 0.1, 0);
    br.armR.rotation.set(-0.3, 0, -0.12); br.armL.rotation.set(-0.3, 0, 0.12);
    brody.updateMatrixWorld(true);
    const fb = new THREE.Box3().setFromObject(br.legR); brody.position.y -= fb.min.y; brody.updateMatrixWorld(true);
  }
  const camera = mkCam(W, H, v3(P(params, 'cam', CAMERA.pos)), v3(P(params, 'look', CAMERA.target)), P(params, 'fov', CAMERA.fov));
  // the raised beam; the bulb at SHADOW_P4.closeCheat as in S02-b03 just before (the same cheat: the edge stays low)
  const L = lightStateP4(renderer, scene, apt, 'beam-raised', { camera, guest, brody, raise: 1, to: P(params, 'to', 'cheat') === 'cheat' ? SHADOW_P4.closeCheat : undefined });
  const nk = P(params, 'navy', 0.5); if (nk > 0) navyLift(scene, guest, camera, { k: nk, part: P(params, 'navyPart', 'body'), dist: 2.4, size: 1.8 });
  L.finish();
  const bh = brodyHeadPoints(brody), tip1 = guestFingertip(guest, 'L', 1);
  rep.state = { light: L.name, raiseK: s.raiseK, turnK: s.turnK, from: r2(L.from) };
  if (params.report) {
    rep.feet = feetP4(guest, DOORS.brody);
    rep.cone = coneCovers(L.key, guest);
    rep.coverage = (({ samples, litShare, blockedBy }) => ({ samples, litShare, blockedBy }))(beamCoverage(L.from, guest, { set: [apt], people: [brody] }));
    rep.silgap = silGapP4(camera, guest, [brody]);
    rep.contact3d = contact3dP4(guest, brody);
    rep.shadow = shadowEdgeP4(L.from, brody, guest, apt, camera, W, H, { maxPx: 900 });
    rep.wall = wallShadowTop(L.from, brody, guest);
    rep.px = pxP4(camera, { ...guestColourPts(guest), peep: gp.peephole, head: gp.head, tip: tip1, handL, brodyFace: bh.face, brodyTop: bh.top, wristband: br.armR.localToWorld(V(0, -1.6, 0)) });
    rep.layout = layoutP4(rep.px, ['peep', 'tip', 'brodyFace']);
    rep.camera = { pos: r2(camera.position), target: P(params, 'look', CAMERA.target), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return shotBake(renderer, scene, camera, W, H, { focus: bh.centre.clone().lerp(tip1, 0.5), aperture: P(params, 'ap', 0.0003), maxblur: 0.008, exposure: P(params, 'exposure', 1.3),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.5 } });
}
