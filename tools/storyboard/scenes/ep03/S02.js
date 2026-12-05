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
// params: { tag: '' | 'end' | 'b03', beat, t, cam, look, fov, fill, hemi, exposure, backTo, side, hug, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, DOORS, doorPt } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, guestFingertip } from './s0110-stage.js';

const CAM = [-3.2, 3.6, 7.8], LOOK = [-5.5, 5.0, -1.5], FOV = 67;
// B03 (REVIEW): the lens back and right so his swinging arms read as a silhouette (no limb within 1.5 of it), hug 0.8
const CAM_B03 = [-0.4, 4.8, 9.8], LOOK_B03 = [-6.0, 4.8, -1.5], FOV_B03 = 62, HUG_B03 = 0.8;
const CURL_FROM = [-0.3, -0.12, 0.05, 0.05], BACK_TO = 3.8, SIDE = -2.4;
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: "low past Brody's right shoulder up into the dark doorway: the stooped shape, its fingers curling round the latch-side frame" };

export default async function ({ W, H, params, renderer }) {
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
