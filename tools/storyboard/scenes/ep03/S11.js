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
import { frozenMiloGuest, mkCam, P, v3, leanToLens, realHeadGap, bow, faceDir, isRib, under, layoutFlags, hideInside, UPPER_CABINETS, clearArms } from './S11-S20-lib.js';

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
