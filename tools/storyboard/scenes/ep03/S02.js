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
// params: { tag: '' | 'end' | 'b03', beat, t, cam, look, fov, fill, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, DOORS, doorPt } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, guestFingertip } from './s0110-stage.js';

const CAM = [-3.2, 3.6, 7.8], LOOK = [-5.5, 5.0, -1.5], FOV = 67;
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: "low past Brody's right shoulder up into the dark doorway: the stooped shape, its fingers curling round the latch-side frame" };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const beat = params.beat || (tag === 'b03' ? 'B03' : 'B01');
  const t = params.t ?? (tag === 'b03' ? 1.55 : tag === 'end' ? 0.95 : 0.5);
  const s = setupStateP3('S02', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  const st = stageMiloDoor(scene, { W, H });
  st.arm('grip', s.curlK);                                    // B01: 0 -> 1 over 0.6-0.9 s; B03: 1
  const look = beat === 'B03' ? 0.5 - 0.08 * s.hugK : 0.5;      // he tips his head back on 'tall'
  st.brodyPose({ hug: s.hugK, look });
  const camera = mkCam(W, H, P(params, 'cam', CAM), P(params, 'look', LOOK), P(params, 'fov', FOV));
  const gp = guestPointsP3(st.guest);
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: gp.head.clone().add(V(0, -1.5, 0)), fill: P(params, 'fill', 0.6), hemi: P(params, 'hemi', 0.09) });
  L.finish();
  const tip = guestFingertip(st.guest, 'L', 1);
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, curlK: s.curlK, hugK: s.hugK, ...pixels(camera, W, H, { top: gp.top, peep: gp.peephole, tip, knuckle: st.grip0.knuckle, lintel: doorPt(DOORS.milo, 0, 7.25, 0), brodyHead: st.bh.centre }) }));
  return bake(renderer, scene, camera, W, H, { focus: st.grip0.knuckle, exposure: P(params, 'exposure', 2.0) });
}
