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
// FIX PHASE (look must_fix, fix 2 still did not read at phone size): the lens drops to the floor (y 0.45) in front of
//   the couch's west end and swings ~25 degrees round toward its face: its gray head and the brass disc loom at the top
//   right over Brody, who is fully in frame at lower left looking up at it; its hanging hand and long curled fingers
//   at right. Two cold kickers (no source in the world): a rim on its head from behind and above, and a small one on
//   the brass disc. Cheats for this lens: the couch (right behind it) is out; the fridge is ~40% darker. The casing grip
//   is now off frame right (the pose is unchanged). The head is silhouetted against the dark, not the fridge or the door
//   leaf: from the floor that close, no lens puts the fridge (top at y 8) or the leaf (inside Milo's room) behind it.
//   Screen gap 211 px (was 75).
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

// fix phase (look must_fix: fix 2 did not read at phone size): a WORM'S-EYE lens on the floor in front of the couch's
// west end, swung ~25 degrees round toward its face (was side-on from the east: 4.5, 1.1, -1.6 / -6.6, 5.0, -1.3 / 70),
// so its head sits high in frame over a small Brody, fully in frame at lower left, and the brass disc reads
const CAM = [-2.6, 0.45, 1.45], LOOK = [-11.64, 5.0, 2.9], FOV = 84;
const STILL_T = 0.3733; // S04.png = local f11
const SPOT = { u: -2.8, w: 7.5 }, YAW_OFF = 0.5, HEAD_YAW = -0.45, LOOK_UP = 0.4;
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: 'worm\'s-eye two-shot in the dark from the floor: the shape\'s head looms high at right, its brass peephole caught by a cold kick, rimmed against the black; Brody at left, grinning up (fix phase re-block)' };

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
  // fix phase cheats for the worm's-eye lens: the couch (right behind the lens; its west arm filled frame left) is out;
  // the fridge is cheated ~40% darker so its pale face is no longer the brightest shape; its head's edge is
  for (const nm of ['COUCH', 'COUCH2']) { const c = apt.getObjectByName(nm); if (c) c.visible = false; }
  { const fr = apt.getObjectByName('FRIDGE'); const k = P(params, 'fridgeDim', 0.6);
    if (fr) fr.traverse((o) => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(k); } }); }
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
  // fix phase: two cold kickers with no source in the world: a rim on its head from behind and above (its edge against
  // the dark is the strongest contrast in frame), and a small one from Brody's side on the brass disc
  { const COLD = 0x8fa6e0, head = gp.head, peep = gp.peephole;
    const rim = new THREE.SpotLight(COLD, P(params, 'headRim', 60), 6, 0.35, 0.7, 1.0);
    rim.position.copy(head.clone().add(V(...P(params, 'rimOff', [-2.6, 2.2, -1.6])))); rim.target.position.copy(head); scene.add(rim, rim.target); rim.target.updateMatrixWorld();
    const kick = new THREE.SpotLight(COLD, P(params, 'discKick', 10), 3.5, 0.18, 0.6, 1.0);
    kick.position.copy(peep.clone().add(V(...P(params, 'kickOff', [0.9, -0.6, 2.2])))); kick.target.position.copy(peep); scene.add(kick, kick.target); kick.target.updateMatrixWorld(); }
  const bh = () => st.brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t: seg.beatT0 + t0, gapPx: +screenGap(camera, W, H, [st.brody], [st.guest]).toFixed(1),
    ...pixels(camera, W, H, { head: gp.head, top: gp.top, peep: gp.peephole, grip: gp.tipL, brodyHead: bh(), brodyFeet: st.brody.position }),
    world: { head: gp.head.toArray().map((x) => +x.toFixed(2)), peep: gp.peephole.toArray().map((x) => +x.toFixed(2)), lensDir: gp.lensDir ? gp.lensDir.toArray().map((x) => +x.toFixed(2)) : null,
      brodyHead: bh().toArray().map((x) => +x.toFixed(2)), brodyFeet: st.brody.position.toArray().map((x) => +x.toFixed(2)), grip: gp.tipL.toArray().map((x) => +x.toFixed(2)),
      fridge: apt.userData.fridge ? new THREE.Box3().setFromObject(apt.userData.fridge).min.toArray().concat(new THREE.Box3().setFromObject(apt.userData.fridge).max.toArray()).map((x) => +x.toFixed(2)) : null } }));
  const focus = gp.head.clone().lerp(bh(), 0.5);
  if (!anim) return bake(renderer, scene, camera, W, H, { focus, exposure: P(params, 'exposure', 2.2) });
  return liveShot(renderer, scene, camera, W, H, {
    focus, exposure: P(params, 'exposure', 2.2), ap: 0.0004, bloom: { strength: 0.3, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 },
    sub: 1,
    setState(tt) { poseGuest(st.guest, seg.frame0 / 30 + tt); poseBrody(tt); },
  });
}
