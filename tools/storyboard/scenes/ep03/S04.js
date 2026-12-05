// S04 (Part 3; B02 from the cut on "It's", 1.44 s): the side-on two-shot in the dark, RE-BLOCKED for approved fix 2
// ("a dark side-on two-shot where the stooped shape clearly towers over a small Brody: its head, peephole and casing
// grip readable"). A local three.js storyboard mockup / animation (not AI output, not a final frame).
// THE LENS: low (y 1.1, below his knees) and side-on from the east, near the hall mouth, looking up across the living
//   room at Milo's doorway: the shape towers at frame centre, stooped out of the doorway over him, its gray head high,
//   its hinge-side arm hanging with its long fingers curled; its LEFT arm runs back to the latch-side casing at frame
//   right, the three fingers curled round it (the grip held since the curl). Brody small at frame left, in the doorway's
//   mouth (still backing away since S01's first step back: 7.5 out from the threshold, 2.8 to its hinge side), turned
//   a little toward the lens, his grin up at it. Nothing of it moves.
// FIX 2 (step 4): the old lens (hall mouth, eye-high, ~50 degrees off their axis) made Brody as big as it. The peephole
//   faces Brody (it looks at him), so a side-on lens sees it nearly edge-on: it reads as the nub on the front of the
//   head, not as a disc (open issue in the step-4 report; the disc reads in S05b/S08).
// CHEATS (noted): the coffee table and its props (mug, remote, tray) are out of this lens's foreground (they hid his
//   legs and the shape's hanging hand); the fridge note hidden as in every Part 3 shot.
// LIGHT 'dark' only: the render fill from the lens side aimed between them (fill 0.7, hemi 0.12), exposure 2.2.
// THE GAP (the monster rule): >= 55 px at 1080 between any part of him and any part of it in this lens (screenGap,
//   reported: 75 px); in 3D he is 1.8+ units clear of it.
// ANIMATION (params.segment 'S04', 57 frames, local 0-1.9 s = B02 1.4267-3.3267): locked off. It doesn't move
//   (poseGuest: the grip, curl 1). Brody holds, small: a shallow held breath, a slow unsteady sway on his planted feet,
//   one swallow (a small head dip and back, ~0.9-1.3 s); no step (he backs away again in S02b).
// params: { beat, t (still: B02 time), segment, cam, look, fov, fill, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, DOORS, doorPt } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3 } from './s0110-stage.js';
import { poseGuest } from '../../lib/ep03-guest-pose.js';
import { screenGap } from '../../lib/ep02-anim-open.js';
import { G1, liveShot, cheatTable, brodyFigure } from '../../lib/ep03-anim-g1.js';

const CAM = [4.5, 1.1, -1.6], LOOK = [-6.6, 5.0, -1.3], FOV = 70;
const STILL_T = 0.3733; // S04.png = local f11
const SPOT = { u: -2.8, w: 7.5 }, YAW_OFF = 0.5, HEAD_YAW = -0.45, LOOK_UP = 0.4;
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: 'low side-on two-shot in the dark: the shape towering, stooped out of the doorway over a small Brody at left; its fingers curled round the casing at right' };

export default async function ({ W, H, params, renderer }) {
  const anim = params.segment === 'S04';
  const seg = G1.S04;
  const beat = params.beat || 'B02';
  const t0 = anim ? 0 : P(params, 't', 1.8) - seg.beatT0;     // the still: B02 1.8 = local 0.3733 (f11)
  const s = setupStateP3('S04', { beat, t: seg.beatT0 + t0 });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  cheatTable(apt);
  const st = stageMiloDoor(scene, { W, H });
  poseGuest(st.guest, seg.frame0 / 30 + t0);
  // Brody in the doorway's mouth, facing its head, his body turned a little toward the lens, head back to it
  const D = DOORS.milo;
  const pos = doorPt(D, SPOT.u, 0, SPOT.w);
  st.brodyPose({ hug: 0, look: LOOK_UP });
  const gp = guestPointsP3(st.guest);
  const to = gp.head.clone().sub(V(pos.x, 0, pos.z)); to.y = 0;
  const yaw = Math.atan2(to.x, to.z) + YAW_OFF;
  const fig = brodyFigure(st.brody);
  const poseBrody = (tt) => {
    fig.rest({ x: pos.x, z: pos.z, yaw, look: LOOK_UP, headYaw: HEAD_YAW });
    if (anim) { fig.idle(tt, { amt: 0.55, Ts: STILL_T, sway: 0.012, seed: 1.3, swallow: [0.9, 1.3] }); fig.plant(); }
  };
  poseBrody(t0);
  const camera = mkCam(W, H, P(params, 'cam', CAM), P(params, 'look', LOOK), P(params, 'fov', FOV));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: V(-8.0, 5.0, 1.6), fill: P(params, 'fill', 0.7), hemi: P(params, 'hemi', 0.12) });
  L.finish();
  const bh = () => st.brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t: seg.beatT0 + t0, gapPx: +screenGap(camera, W, H, [st.brody], [st.guest]).toFixed(1),
    ...pixels(camera, W, H, { head: gp.head, top: gp.top, peep: gp.peephole, grip: gp.tipL, brodyHead: bh(), brodyFeet: st.brody.position }) }));
  const focus = gp.head.clone().lerp(bh(), 0.5);
  if (!anim) return bake(renderer, scene, camera, W, H, { focus, exposure: P(params, 'exposure', 2.2) });
  return liveShot(renderer, scene, camera, W, H, {
    focus, exposure: P(params, 'exposure', 2.2), ap: 0.0004, bloom: { strength: 0.3, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 },
    sub: 1,
    setState(tt) { poseGuest(st.guest, seg.frame0 / 30 + tt); poseBrody(tt); },
  });
}
