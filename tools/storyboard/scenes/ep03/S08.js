// S08 (Part 3; B07 THE REVEAL, reused dark and empty for B16). A local three.js storyboard mockup / animation (not AI
// output, not a final frame).
// B07 (from the 0.4 s cut, held 0.9 s silent before the line): Milo's bedroom doorway from the living room, high and
//   just behind Brody, a hair to the east of the line between them (so it stays on the S09 side). The monster whole in
//   the gray-gold dawn (the one key, from inside the bare window, aimed ON it: its head, shoulders and hinge-side arm catch
//   it), stooped in the doorway with its feet on the threshold, FROZEN mid-reach over Brody: the fingers stop a visible
//   gap short of his head (80 px at 1080 in this lens; 0.48 in 3D). Brody (the B07 pose: arms still open, head tipped
//   back, eyes on the fingertips) is the one in danger, frozen too.
// B16 (tag 'b16', 'b16-end'): the SAME framing, dark, the door open on the black room, EMPTY. The warm flashlight beam
//   (from Milo off frame, BULB) lands on the doorway on frame 1 (b16), then drifts right off it in the silence (b16-end).
//   Brody is not here (he's at his own door), and neither is it: it is in Brody's doorway (guestAtBrodyDoor), behind
//   this lens.
// FIX 4 (approved, step 4): the step-3 lens (S08_VIEW_STEP3) put its head against the fridge's top corner (they
//   touched on screen). The new lens is closer and nearly on the line, so the head sits inside the dark doorway: its
//   outline is backed by the dark bedroom beyond and its own navy shoulders, clear of the fridge (headBackdrop(): ring
//   hits 0 of 72 on the fridge, the head-to-fridge gap ~10 px, reported). Brody is nearer the lens (his beanie and shoulders bottom left).
// SCREEN DIRECTION (the living room at Milo's doorway, B02-B09): the lens stays EAST of the monster-Brody line (x -6.6):
//   the monster frame right / up, Brody frame left / down. S09 holds it; S10 is on the lens axis (neutral).
// ANIMATION PLAN (local frames, 30 fps):
//   S08a (82 f, B07 0.4033-3.1366; episode f613-694): locked off, static. f0 the reveal (sub hit on the cut). The
//     monster: poseGuest(613/30 + t), frozen every frame. Brody: dead still f0-f33 (the held breath: the 0.9 s silent hold
//     and 'It can't'), then a shallow breath (0.35 of the calm amplitude, 3.2 s cycle) eases in from f34 (fix phase: and
//     from f76 the limbo's knee dip and lean back begin, so S09a's cut lands on the move); before f76 it never moves
//     his head more than 0.006 rad. S08.png = f18 (dead still: exact). 1 sub-frame, 2 on f76-f81 (the limbo's start).
//   S08b (114 f, B16 0.0167-3.8167; episode f1934-2047; story v3, re-timed: v2 115 f from f1703): locked off. f0 CLICK:
//     the beam snaps on at full on frame 0 (no ramp) on the empty doorway. A scared hand: the aim trembles (smooth noise
//     7 + 11 Hz, 0.05 units at the doorway) and wanders slowly (0.6 Hz, 0.06). f80 (2.6503 s, the end of 'doors.',
//     67.117 s; v2 2.6803, the same beat time B16 2.667): the drift starts, EASE.inOut to the doorway's right, on the wall
//     toward the hall, settled on f113 (the last frame = S08-b16-end). S08-b16 = f1. 2 sub-frames on the drift
//     (f80-f113), 1 elsewhere. The monster: poseGuest(1934/30 + t) at Brody's door, off this lens.
// params: { tag: '' | 'b16' | 'b16-end', beat, t, segment, seg, cam, look, fov, key, keyAt, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, DOORS, doorPt } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, screenGapPx, clearance3D, S08_CAM } from './s0110-stage.js';
import { poseGuest, makeGuest, guestPoints } from '../../lib/ep03-guest-pose.js';
import { segOf, g3Bake, subsF, headBackdrop, EASE, remap, noise1, F, SEGS } from '../../lib/ep03-anim-g3.js';

// Milo's flashlight bulb, held out at his chest (S19.js BULB, the same beam in S19 / S20; copied, not imported)
const BULB = [-5.4, 4.6, 5.45];
// FIX 4 lens (see above). The step-3 lens is kept for the record.
export const S08_VIEW = { pos: [-6.4, 9.3, 8.0], target: [-7.1, 3.6, -1.0], fov: 72 };
export const S08_VIEW_STEP3 = { pos: [-4.6, 9.3, 9.8], target: [-6.9, 3.3, -1.0], fov: 74 };
export const CAMERA = { pos: S08_VIEW.pos, target: S08_VIEW.target, fov: S08_VIEW.fov,
  label: "THE REVEAL: high, just behind Brody, into Milo's doorway; the monster whole in the dawn, frozen mid-reach, its head against the dark doorway (B07); dark and empty in the beam (B16)" };
// the still frames of each appearance (local frames; edit/timeline.json 'stills')
// story v3: S08-b16 at B16 0.05 = local f1, S08-b16-end = the last frame f113 (v2: f2, f114)
const STILL_F = { '': 18, b16: 1, 'b16-end': SEGS.S08b.frames - 1 };
// the drift: from the end of 'doors.' (B16 2.667 = local 2.6503) to the last frame (v2 [2.6803, 3.8])
const B16 = { drift: [2.6503, (SEGS.S08b.frames - 1) / 30], tremble: 0.05, wander: 0.06 };

export default async function ({ W, H, params, renderer }) {
  const sg = segOf(params, 'S08');
  const tag = params.tag || '';
  const b16 = sg.anim ? sg.id === 'S08b' : tag.startsWith('b16');
  const seg = b16 ? 'S08b' : 'S08a';
  const F0 = b16 ? SEGS.S08b.frame0 : 613;          // story v3: S08b from f1934 (v2 1703)
  // still mode = the animation's frame at the still's time
  const tStill = F(STILL_F[b16 ? (tag === 'b16-end' ? 'b16-end' : 'b16') : '']);
  const beat = b16 ? 'B16' : 'B07';
  const s = setupStateP3('S08', { beat, t: b16 ? SEGS.S08b.beatT0 + tStill : 0.4033 + tStill });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  const camera = mkCam(W, H, P(params, 'cam', S08_VIEW.pos), P(params, 'look', S08_VIEW.target), P(params, 'fov', S08_VIEW.fov));
  const rep = { seg, beat, still: !sg.anim, light: s.light };
  let focus, L, setState, subs = () => 1, exposure;
  if (!b16) {
    const st = stageMiloDoor(scene, { W, H });
    const pose = (tt) => {
      poseGuest(st.guest, F0 / 30 + tt);
      st.brodyPose({ hug: 1, look: 0.42 });   // B07: arms still open, looking up at the fingertips
      if (tt > F(34)) {                        // the held breath lets go after 'It can't' (dead still before; S08.png f18 exact)
        const r = st.brody.userData.rig, d = tt - F(34), a = Math.min(1, d / 0.8), w = 2 * Math.PI / 3.2;
        r.body.position.y += 0.022 * 0.35 * a * Math.sin(w * d);
        r.head.rotation.x += 0.018 * 0.35 * a * Math.sin(w * d + 0.6);
        st.brody.updateMatrixWorld(true);
      }
      if (tt > F(75.5)) {                      // fix phase (sync must_fix 4): the limbo starts here, on screen
        // the knee dip and the lean back begin in S08a's last 6 frames (ease-in), so the cut to S09a (its f0: lean 0.22,
        // a third into the limbo) lands on the move, not after it: lean 0 -> ~0.16 rad by f81 (the limbo's own build-up,
        // S09's lean keys run backwards at ~0.055 rad a frame), knees by LIMBO.kneeK, head tipping back, arms coming in
        const r = st.brody.userData.rig, a = Math.min(1, ((tt - F(75.5)) / F(6.5)) ** 2), lean = 0.22 * a, knee = 0.62 * lean;
        r.body.rotation.x -= lean;
        r.legL.rotation.x += lean - knee; r.legR.rotation.x += lean - knee;
        r.body.position.y += 2 * Math.cos(knee) - 2 * Math.cos(lean); r.body.position.z += 2 * Math.sin(lean) - 2 * Math.sin(knee);
        r.head.rotation.x -= 0.12 * a;
        r.armL.rotation.z *= 1 - 0.3 * a; r.armR.rotation.z *= 1 - 0.3 * a;
        st.brody.updateMatrixWorld(true);
      }
    };
    pose(tStill);
    const gp = guestPointsP3(st.guest);
    focus = gp.head.clone().lerp(st.bh.centre, 0.5);
    L = lightState(renderer, scene, apt, 'dawn', { at: v3(P(params, 'keyAt', [-6.2, 4.6, -1.2])), intensity: P(params, 'key', 45), hemi: P(params, 'hemi', 0.55), angle: 0.8, penumbra: 0.8 });
    L.finish();
    setState = pose;
    subs = subsF([[76, 81, 2]]);
    exposure = P(params, 'exposure', 1.1);
    if (params.report) {
      const hb = headBackdrop(camera, W, H, scene, st.guest, apt);
      Object.assign(rep, { gapPx: +screenGapPx(camera, W, H, st.guest, 'L', st.brody).toFixed(1), gap3D: +clearance3D(st.guest, 'L', st.brody).min.toFixed(3),
        backdrop: { ring: hb.ring, n: hb.n, fridgePx: hb.fridgePx, headPx: hb.headPx }, ringPts: params.report > 1 ? hb.ringPts : undefined,
        px: pixels(camera, W, H, { top: gp.top, peep: gp.peephole, tipL: gp.tipL, brodyHead: st.bh.centre, sillL: doorPt(DOORS.milo, -1.5, 0, 0), sillR: doorPt(DOORS.milo, 1.5, 0, 0), lintel: doorPt(DOORS.milo, 0, 7.25, 0) }) });
    }
  } else {
    // B16: the beam from Milo (off frame, at BULB) on the empty doorway, then drifting right off it
    const D = DOORS.milo;
    const guest = makeGuest(scene, F0 / 30 + tStill);   // in Brody's doorway now (behind this lens): posed by the module only
    const at0 = doorPt(D, 0, 5.4, -0.6), at1 = doorPt(D, 3.3, 5.4, 0.4); // the doorway -> the wall right of it (toward the hall)
    const aim = (tt) => {
      const k = EASE.inOut(remap(tt, B16.drift[0], B16.drift[1]));
      const p = at0.clone().lerp(at1, k);
      // a scared hand: a fast tremble (7 + 11 Hz) and a slow wander (0.6 Hz), in the doorway's plane
      const tx = 0.6 * noise1(tt * 7, 1) + 0.4 * noise1(tt * 11, 2), ty = 0.6 * noise1(tt * 7, 3) + 0.4 * noise1(tt * 11, 4);
      p.x += B16.tremble * tx + B16.wander * noise1(tt * 0.6, 5);
      p.y += B16.tremble * ty + B16.wander * noise1(tt * 0.6, 6);
      return p;
    };
    const at = aim(tStill);
    focus = doorPt(D, 0, 4.0, 0);
    L = lightState(renderer, scene, apt, 'flashlight', { camera, from: v3(P(params, 'from', BULB)), at, intensity: P(params, 'key', 150), angle: P(params, 'angle', 0.26), penumbra: 0.35, fill: P(params, 'fill', 0.2), hemi: P(params, 'hemi', 0.05) });
    L.finish();
    setState = (tt) => {
      poseGuest(guest, F0 / 30 + tt);
      L.key.target.position.copy(aim(tt)); L.key.target.updateMatrixWorld(true);
    };
    subs = subsF([[80, SEGS.S08b.frames - 1, 2]]);
    exposure = P(params, 'exposure', 1.45);
    if (params.report) {
      const gpt = guestPoints(F0 / 30 + tStill);
      Object.assign(rep, { drift: +EASE.inOut(remap(tStill, B16.drift[0], B16.drift[1])).toFixed(3),
        px: pixels(camera, W, H, { bulb: v3(BULB), at, at0, at1, sillL: doorPt(D, -1.5, 0, 0), sillR: doorPt(D, 1.5, 0, 0), lintel: doorPt(D, 0, 7.25, 0), itHead: V(...gpt.head), itTip: V(...gpt.tipL[1]) }) });
    }
  }
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  if (!sg.anim) return bake(renderer, scene, camera, W, H, { focus, exposure });
  return g3Bake(renderer, scene, camera, W, H, { focus, exposure, setState, subs });
}
