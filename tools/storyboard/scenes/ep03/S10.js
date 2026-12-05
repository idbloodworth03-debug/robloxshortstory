// S10 (Part 3; B09, B13-B14): extreme close-up of its head in daylight, from a little above (the cylinder's round top shows),
// the small brass door peephole sunk where a face should be, its glass lens DARK (never glowing). A local three.js
// storyboard mockup / animation (not AI output, not a final frame).
// START (S10.png, B09 t 1.0): REF-P3 'head-day' (the same direction and light), the lens pulled back a little and aimed
//   just below the head: the brass ring sits at y ~980 of 1920 (above the caption band, y < 1150) and the band above the
//   head's round top (y 160-510) is left clear for the 'RULE 3' strip, inside the overlay safe zone (x 80-920, y 160-1420).
// END (S10-end.png, B09 t 2.5): a slow push-in (the lens 1.2 units closer, 0.4 lower), the ring at y ~1000, the top at
//   y ~385: the room above kept.
// BLINK (S10-blink.png, B13 t 4.1967; v2 2.67): pushed in on the peephole (the lens BLINK_BACK from it, a touch above), so the brass
//   ring is ~400 px across at 1080 wide, and the lid FULLY shut (the putty-gray lid flush in the ring): the blink, its only
//   motion in the light (allowed: it is held otherwise).
// The head reads putty-gray (~#85837e), not white: key 29, a cool-neutral day key, exposure 0.92.
// Brody is off this frame (B09 beside it; B13 on the floor). SCREEN DIRECTION: on the lens axis (neutral), from the
//   east-of-line side like S08 / S09.
// LIGHT 'day' (REF head-day direction: intensity 29 at its head, hemi 0.3, k 0.3; exposure 0.92).
// ANIMATION PLAN (local frames, 30 fps). The monster: poseGuest(frame0 / 30 + t) every sub-frame (frozen: guestAtMiloDoor;
//   the lid from blinkAt). NOTHING on it moves except the B13 blink; the camera does all the moving.
//   S10a (82 f, B09 -0.01-2.7233; episode f786-867): a very slow, eased push-in on its head (one smoothstep over the whole
//     shot, the focus held on the peephole): push p = 0 exactly on f30 (S10.png) and 1 exactly on f75 (S10-end.png); p runs
//     -0.46 (f0) to 1.02 (f81). f0 the rule-3 strip lands (edit only). 1 sub-frame (the move is 0.02 units a frame).
//   S10b (story v3: 113 f, B13 3.2967 -> B14 2.0033; episode f1262-1374; v2 was 54 f from f1216): f0 the cut on 'It'
//     (42.067 s) to S10's framing (= S10.png exactly). f0-f24 the push-in from START to the BLINK framing (EASE.inOut,
//     position and aim, focus on the peephole; 3 sub-frames), settled and dead still on f24 = the onset of 'anywhere'
//     (42.85 s, f1286): the blink f24-f29 (blinkAt, the 3D lid per frame [0.45, 0.1, 0, 0, 0.1, 0.45]), S10-blink.png =
//     f27. Then DEAD STILL to the end (f112): [held-day f59] its head frozen in the daylight, the lens open, no second
//     blink, over 'All day, the light holds it.' (B14 from f53); the cut on 'Up' ends it. 1 sub-frame.
// params: { tag: '' | 'end' | 'blink', beat, t, segment, seg, back, up, aim, fov, key, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3 } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3 } from './s0110-stage.js';
import { poseGuest } from '../../lib/ep03-guest-pose.js';
import { segOf, SEGS, g3Bake, subsF, smooth, EASE, remap, F } from '../../lib/ep03-anim-g3.js';

const DIST = 5.6, LIFT = 2.0, AIM = -0.5, FOV = 40, BLINK_BACK = 2.4, BLINK_UP = 0.25;  // REF head-day's direction; pulled back and aimed below the head so it sits low, the ring above y 1150
export const CAMERA = { pos: `head + lensDir_h * ${DIST} + (0, ${LIFT}, 0)`, target: `head + (0, ${AIM}, 0)`, fov: FOV,
  end: { pos: `head + lensDir_h * ${DIST - 1.2} + (0, ${LIFT - 0.4}, 0)`, target: `head + (0, ${AIM}, 0)`, fov: FOV },
  blink: { pos: `peephole + lensDir_h * ${BLINK_BACK} + (0, ${BLINK_UP}, 0)`, target: 'peephole + (0, -0.05, 0)', fov: FOV },
  label: 'extreme close-up of its head in daylight from a little above: round top, brass peephole, dark lens; room above for the rule strip; B13 the lens blinks' };
// the still frames (local frames of each segment)
const STILL = { '': ['S10a', 30], end: ['S10a', 75], blink: ['S10b', 27] };
// S10a push: one smoothstep over f0-f81, rescaled so p(f30) = 0 and p(f75) = 1 exactly
const Q = (f) => smooth(f / 81), Q30 = Q(30), Q75 = Q(75);
export const pushA = (t) => (Q(t * 30) - Q30) / (Q75 - Q30);
// S10b push: START -> BLINK framing over f0-f24
const PUSH_B = [0, 24];

export default async function ({ W, H, params, renderer }) {
  const sg = segOf(params, 'S10');
  const tag = params.tag || '';
  const [segId, fStill] = sg.anim ? [sg.id, 0] : (STILL[tag] || STILL['']);
  const F0 = SEGS[segId].frame0;   // edit/timeline.json (v3: S10b 1262; S10a 786 unchanged)
  const tStill = params.t ?? F(fStill);
  const beat = segId === 'S10b' ? 'B13' : 'B09';
  const s = setupStateP3('S10', { beat, t: SEGS[segId].beatT0 + tStill });   // (S10a -0.01; S10b v3 3.2967: the same B13 set as v2's 1.7633)
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  st.brody.visible = false;
  poseGuest(st.guest, F0 / 30 + tStill);
  const gp = guestPointsP3(st.guest);
  const ld = gp.lensDir.clone().setY(0).normalize();
  // the framings: START (push 0), END (push 1) and BLINK; a push p in between (or past) START -> END
  const startEnd = (p) => {
    const dist = P(params, 'back', DIST - 1.2 * p), up = P(params, 'up', LIFT - 0.4 * p), aim = P(params, 'aim', AIM);
    return [gp.head.clone().addScaledVector(ld, dist).add(V(0, up, 0)), gp.head.clone().add(V(0, aim, 0))];
  };
  const blinkView = () => [gp.peephole.clone().addScaledVector(ld, P(params, 'back', BLINK_BACK)).add(V(0, P(params, 'up', BLINK_UP), 0)), gp.peephole.clone().add(V(0, -0.05, 0))];
  const view = (tt) => {
    if (segId === 'S10a') return startEnd(pushA(tt));
    const k = EASE.inOut(remap(tt * 30, PUSH_B[0], PUSH_B[1]));
    const [p0, l0] = startEnd(0), [p1, l1] = blinkView();
    return [p0.lerp(p1, k), l0.lerp(l1, k)];
  };
  const [pos, look] = view(tStill);
  const camera = mkCam(W, H, P(params, 'cam', pos), P(params, 'look', look), P(params, 'fov', FOV));
  const L = lightState(renderer, scene, apt, 'day', { at: gp.head, intensity: P(params, 'key', 29), hemi: P(params, 'hemi', 0.3), k: 0.3, color: P(params, 'keyColor', 0xe6eaef) });
  L.finish();
  // the lid: set AFTER finish() (finish() re-applies the brass gleam to any peephole and would re-open it), so pose again
  const setState = (tt) => {
    poseGuest(st.guest, F0 / 30 + tt);
    if (!params.cam) { const [p, l] = view(tt); camera.position.copy(p); camera.lookAt(l); camera.updateMatrixWorld(true); }
  };
  setState(tStill);
  if (params.report) {
    const k = segId === 'S10b' ? EASE.inOut(remap(tStill * 30, PUSH_B[0], PUSH_B[1])) : pushA(tStill);
    console.error('REPORT ' + JSON.stringify({ seg: segId, beat, t: tStill, frame: F0 + Math.round(tStill * 30), push: +k.toFixed(4), lid: st.guest.userData.rig.peephole.userData.open ?? null,
      cam: camera.position.toArray().map((x) => +x.toFixed(3)), look: look.toArray().map((x) => +x.toFixed(2)),
      px: pixels(camera, W, H, { top: gp.top, head: gp.head, peep: gp.peephole, chin: gp.head.clone().add(V(0, -(gp.top.y - gp.head.y), 0)) }) }));
  }
  const exposure = P(params, 'exposure', 0.92);
  if (!sg.anim) return bake(renderer, scene, camera, W, H, { focus: gp.peephole, exposure });
  return g3Bake(renderer, scene, camera, W, H, { focus: gp.peephole, exposure, setState,
    subs: segId === 'S10b' ? subsF([[1, 23, 3]]) : () => 1 });
}
