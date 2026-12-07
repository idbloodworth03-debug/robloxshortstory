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
// ANIMATION (step 4, edit/timeline.json S04, 77 frames; lib/ep04-anim-g1.js S04_KEYS / s04Pose): a cut on action out of
// S02b: the end of his turn in the 0.5 s lead (the waist comes round onto it by f14, each foot stepping, never sliding;
// the hands already on their way down from his mouth, by his sides, at his sides by f12), the look up already half way
// on f0 and landing on 'Bro.' (f15, a small dip before and overshoot after), the puff on 'That's', the jab on 'room'
// (wind-up f43-f48, arriving on f53 = S04.png, a small rebound, settled by f59), the duck in the tail (f62-f76, S04-end
// but for the planted near foot: the figure rides 0.37 higher so that foot never sinks into the floor). The keys are
// built here from the stills' own pose code (base, hands over mouth, S04.png, S04-end); the monster is never touched
// (makeFrozenGuest once); the Brody-only fill follows his head (liveBeam.aim) every frame. Gap to it >= 64 px at 1080
// (21 px phone) on every frame (qa_probes silgap, every motion-blur sub-frame).
// CHECKS (params.report): Part 3's silhouette gap and 3D contact (lib/ep04-shots-apt.js silGapP4 / contact3dP4, and the
// Part 3 probes copied to series/dont-open-the-door/ep04/src/qa_probes: silgap.mjs, contact3d.mjs), its feet on the
// threshold, the beam on it, the shadow edge, the walls (searched in node: no part of Brody in a wall).
import * as THREE from 'three';
import { makeBrodyP3, standAt, brodyHeadPoints, guestFingertip, guestPointsP3, brodyHandsOverMouth } from '../../lib/ep03-set.js';
import { shotBake } from '../../lib/ep02v2-s0813.js';
import { animBake } from '../../lib/ep03-anim-g4.js';
import { brodyTuckR, TUCK_R } from '../ep03/S19.js';
import { segOfG1, subsG1, liveBeam, rigSnap, rigApply, s04Pose, S04_KEYS } from '../../lib/ep04-anim-g1.js';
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
  const seg = segOfG1(params, 'S04');
  const tag = seg.anim ? '' : (params.tag || ''); const T = TAGS[tag]; if (!T) throw new Error('S04: unknown tag ' + tag);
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
  const base = seg.anim ? rigSnap(brody) : null;   // the clip's keys start from the bare stance
  // ducking out to his left: the torso leaning out sideways about the hips, arms in, eyes still up on it
  const duckPose = () => {
    bend(brody, P(params, 'bend', 0));
    { const lr = P(params, 'lean', -0.45); if (lr) { const b = br.body; b.rotation.z = lr; b.position.x += 2 * Math.sin(lr); b.position.y += 2 - 2 * Math.cos(lr); } }
    br.legL.rotation.z = P(params, 'splay', 0.3) - P(params, 'lean', -0.45); br.legR.rotation.z = -0.06 - P(params, 'lean', -0.45);
    br.head.rotation.set(P(params, 'headDown', -0.15), 0.1, 0);
    br.armR.rotation.set(-0.3, 0, -0.12); br.armL.rotation.set(-0.3, 0, 0.12);
    brody.updateMatrixWorld(true);
    const fb = new THREE.Box3().setFromObject(br.legR); brody.position.y -= fb.min.y; brody.updateMatrixWorld(true);
  };
  if (!duck) {
    // the look up at it, the head way back; the jab down and forward at his doorway, between its feet
    rep.look = lookAtP4(brody, v3(P(params, 'lookAt', [3.2, 7.2, 7.4])), { maxPitch: P(params, 'pitch', 0.6) });   // up at its shoulder and the arm rising from it
    { const sh = br.armR.getWorldPosition(V(0, 0, 0)); aimLimbP4(br.armR, sh.clone().add(v3(P(params, 'jabDir', JAB_S04)).normalize().multiplyScalar(2)), P(params, 'jabTwist', 0)); }
    br.armL.rotation.set(0.05, 0, 0.1);
  } else duckPose();
  // the clip's keys (lib/ep04-anim-g1.js s04Pose): every one from the stills' own pose code on this same figure
  let keys = null;
  if (seg.anim) {
    const jab = rigSnap(brody);
    rigApply(brody, base); brodyHandsOverMouth(brody, 1); brodyTuckR(brody, TUCK_R); const mouth = rigSnap(brody);   // S02's hands over his mouth
    mouth.head.p.copy(base.head.p);   // the head stays over his shoulders (pushed forward it would be inside 20 px of its arm here)
    rigApply(brody, base); standAt(brody, v3(P(params, 'bpos', DUCK_S04)), yaw); duckPose(); const end = rigSnap(brody);
    rigApply(brody, base);
    const restLow = new THREE.Box3().setFromObject(br.legL).min.y;
    const sh = br.armR.getWorldPosition(V(0, 0, 0)), jd = v3(JAB_S04).normalize(), wd = v3(S04_KEYS.windDir).normalize();
    const armQ = (d) => { aimLimbP4(br.armR, sh.clone().addScaledVector(d, 2), 0); return br.armR.quaternion.clone(); };
    const wind = armQ(wd), over = armQ(jd.clone().applyAxisAngle(wd.clone().cross(jd).normalize(), -S04_KEYS.over));   // the rebound (toward the wind-up, away from its legs)
    const hangR = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, -0.1));
    const side = (d) => new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), v3(d).normalize());   // out by his side (body frame)
    const sideR = side(S04_KEYS.sideR), sideL = side(S04_KEYS.sideL);
    keys = { base, mouth, jab, end, hangR, sideR, sideL, wind, over, lean: P(params, 'lean', -0.45), splayL: P(params, 'splay', 0.3), splayR: -0.06, restLow };
    rigApply(brody, jab);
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
  const bake = { focus: bh.centre.clone().lerp(tip1, 0.5), aperture: P(params, 'ap', 0.0003), maxblur: 0.008, exposure: P(params, 'exposure', 1.3),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.5 } };
  if (!seg.anim) return shotBake(renderer, scene, camera, W, H, bake);
  // the clip: Brody re-posed from the keys every (sub-)frame; the Brody-only fill re-aimed at his head; nothing else moves
  const beam = liveBeam(scene, L, guest, brody);
  const setState = (t) => { s04Pose(brody, keys, t * 30); beam.aim(); };
  return animBake(renderer, scene, camera, W, H, { ...bake, focus: () => brodyHeadPoints(brody).centre.lerp(tip1, 0.5), setState,
    subs: subsG1([[1, 16, 3], [43, 59, 3], [62, 76, 3]], 1) });
}
