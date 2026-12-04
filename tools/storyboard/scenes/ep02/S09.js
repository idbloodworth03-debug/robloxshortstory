// S09 (Part 2 story v2; B13 0:41.92-45.48): the time-lapse wide from the living room, locked off, 3:03 racing to
// 5:58. The propped phone's night look. A local three.js storyboard mockup (not AI output).
// Composition: high in the living room's back corner behind the couch's left end (near the ceiling, looking down the
// length of the room into the hall). Foreground (lower middle): the couch back, its left end under Brody's head.
// Upper left: Milo's bedroom door on the living room's front wall, just left of the hall mouth: the WHOLE door, PLAIN
// (no peephole: the rewatch plant for B18), its brass knob catching a little light. Upper middle: the hall mouth and,
// deep in the hall, Milo sitting on the floor against the coat-hook wall in the closet's glow, awake; the propped
// phone's beam (a cold shaft and motes) into the open closet, whose white louvred leaf glows at the hall's right; the
// shut front door at the end. The hall's ceiling fixture (off) hangs at the top.
// START (S09.png, B13 t 0.5, mid-walk): Brody up and walking out of the hall toward the couch's left end, seen over
//   the couch back from the waist up, facing us, mid-stride; he passes right of Milo's line so Milo stays clear.
// END (S09-end.png, B13 t 1.75 = the hard cut on 'asleep', held to the end): Brody asleep on his back on the couch,
//   head on the folded throw on the left arm, turned to us: the eyes-closed decal readable in the foreground. Milo
//   unchanged deep in the hall, awake; the beam still on the closet.
// LIGHT: propLook only: the propped phone's flashlight on the closet's back wall and the lit closet's bounce are the
//   one source (the hall glows, the living room is dark); a faint cold cheat fill from high behind the camera (no
//   visible source) so the door, the couch and Brody's face read. No lamp: the power is out.
//
// CHARACTER LOCKS (figures.js): Milo: brown skin, black curly hair, black hoodie, dark jeans, white sneakers. Brody
//   1.1/1.08/1.1: red-orange beanie, yellow nugget shirt, red shorts, white sneakers (sandals: false), orange wristband
//   on his RIGHT wrist; the printed grin awake, BRODY_ASLEEP (eyes-closed) decal asleep.
//
// MOTION PLAN (step 4, as built; edit/timeline.json segment S09 wins: 106 frames = 3.533 s from 41.933 s; beat t =
//   local + 0.013; local t = frame / 30). Camera LOCKED OFF. A time-lapse, so Brody moves fast (and blurred), the
//   room does not. Milo, the propped phone, its beam and the plain bedroom door never change; motes drift.
//   FIX PASS (step 4 look review): the blended moves below are replaced by a STEP-PRINTED time-lapse (key poses held
//            3-4 frames, hard changes, no blends, no motion blur): f0-3 seated on the hall floor, f4-7 standing,
//            f8-11 striding, f12-15 mid-hall (f15 = the S09 still), f16-19 nearer the couch, f20-23 at its end,
//            f24-26 half-way down on it, f27-29 nearly down, f30 lying (the flop; S09-end's pose), the asleep decal
//            on f49, f52 = S09-end; then the slow sleeping breath. The focus steps with the poses.
//   (as first built, kept for reference:)
//   f0-f4    (race-start f0 is the edit's clock / battery) Brody, sitting on the hall floor under the switch as in S08,
//            gets up (sitting -> standing, turning toward the living room). 3 sub-frames.
//   f4-f19   he walks out of the hall, right of Milo's line, curving toward the couch's left end: stride phase tied to
//            the distance walked (feet roughly pinned), fast then slowing; f15 (0.500) = the approved S09 still (mid-
//            stride at (-1.0, 0.6), heading -0.73). 3 sub-frames, 2 around f15.
//   f19-f25  he turns to face along the couch and hops up onto the seat (half sat back, legs along it, face to the lens).
//   f25-f30  flop (f30, 1.000): he falls back into the asleep pose, his head on the folded throw on the left arm, face
//            to the lens, EYES OPEN (his printed grin); a small cushion bounce settles by f40. 3 sub-frames.
//   f49      'asleep' (1.627): the decal swaps to BRODY_ASLEEP on the word's frame (no camera cut), held to the end;
//            f52 (1.733) = the approved S09-end still. Then a slow sleeping breath (zero at f52).
//   focus    the hall mouth (the S09 still) until 0.55, then pulled to Brody's head as he lands (the S09-end still).
//   (race-lands f81 is the edit's: the clock lands on 5:58, the battery on 1%.)
// MOTION PLAN (step 3 plan, kept for reference; local seconds of B13; the camera LOCKED OFF all beat):
//   0.0-1.0   Brody gets up from the hall floor, walks out of the hall (right of Milo's line, around the propped
//             phone) to the couch's left end and flops onto it (no voice). The edit's clock and battery start racing.
//   1.0-1.7   the line; Brody lies still, eyes open (his printed grin), settling.
//   ~1.7      'asleep': a hard cut to the same frame with his eyes-closed decal (BRODY_ASLEEP), held to 3.56 (0.85 s
//             on Brody asleep after the line). Milo and the beam never change; motes drift.
// Review fixes: Milo's hair is matte (matteHair: the fringe no longer reads as white goggles), and a little cold glow
//   from the propped phone's screen lights his face (faceGlow 2.0), so his open eyes read. Not changed: the red hall
//   jacket still rises behind his head (a tangent): it hangs a unit beyond him on the same wall, so shifting him along
//   the hall barely moves it in frame; clearing it needs a re-blocked camera (a lower, longer-lens try put Brody over
//   Milo and cut the bedroom door).
// params (still mode): { tag: ''|'end', t, cam, look, fov, bpos [x, z], byaw, fill, fillPos, fillAt, bounce, beamK,
//   faceGlow, ap, exposure, report }
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { setupState, brodyAsleepPose, PEEPHOLE_BEDROOM, matteHair } from '../../lib/ep02v2-set.js';
import { setV2, propLook, propMotes, miloOnFloor, brodyOnFloor, brodyWalk, lookAt, matteFace, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';
import { setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { BRODY_ASLEEP } from '../../lib/ep02v2-set.js';
import { segOf, hermite, frameOf, subFrames, breatheUpper, snapPose, setPose, blendPose, walkPose, lerp, clamp01, remap, EASE } from '../../lib/ep02v2-anim-g3.js';

const CAM = V(-2.0, 7.0, 9.6), LOOK = V(-3.0, 0.5, -3.0), FOV = 80;
const FACE_GLOW = 2.0; // review nice-fix: the phone screen's glow on his face
const WALK = { pos: [-1.0, 0.6], yaw: -0.73 }; // B13 t 0.5: between the hall mouth and the couch, heading for its left end
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'time-lapse wide from the living room (locked off): the couch, the plain bedroom door, Milo deep in the hall' };

export default async function ({ W, H, params, renderer }) {
  if (segOf(params).anim) return animate({ W, H, params, renderer });
  const end = params.tag === 'end' || !!params.end;
  const t = params.t ?? (end ? 1.75 : 0.5);
  const s = setupState('S09', { beat: 'B13', t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene);
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const pl = propLook(renderer, scene, { fill: params.fill ?? 1.3, fillPos: V(...(params.fillPos || [-2.5, 8.5, 8.0])), fillAt: V(...(params.fillAt || [-5.0, 3.0, -1.0])),
    bounce: params.bounce ?? 2.2, beamLen: 7.5, beamK: params.beamK ?? 0.05, beamR: 1.2 });
  lookAt(milo, pl.rig.phone.position, { maxPitch: 0.4 });
  if (end) brodyAsleepPose(brody, { couch: apt.userData.couch, faceTo: camera.position, face: 'asleep' });
  else { const p = params.bpos || WALK.pos; brodyWalk(brody, V(p[0], 0, p[1]), params.byaw ?? WALK.yaw, { phase: 1 }); }
  pl.finish();
  matteFace(milo); matteFace(brody); matteHair(milo); // review fix (hair highlights): his fringe stays black
  { // review nice-fix: a little cold glow on his face from the propped phone's screen, so his open eyes read
    const mh0 = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
    const fg = new THREE.PointLight(0x9fc4ff, params.faceGlow ?? FACE_GLOW, 2.4, 2); fg.position.copy(mh0).lerp(pl.rig.phone.position, 0.3).add(V(0, -0.3, 0)); scene.add(fg); }
  const motes = propMotes(scene, camera, pl.rig, { H });

  const bh = brody.userData.rig.head.getWorldPosition(V(0, 0, 0)), mh = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
  if (params.report) console.error('REPORT ' + JSON.stringify(pixels(camera, W, H, { brodyHead: bh, miloHead: mh, peepholeSpot: PEEPHOLE_BEDROOM, doorTL: V(-8.1, 7.25, -3.8), doorBR: V(-5.1, 0, -3.8), phone: pl.rig.phone.position, closet: V(3.6, 3.0, -8.6) })));
  return shotBake(renderer, scene, camera, W, H, { focus: end ? bh : V(-2.6, 3, -4), aperture: params.ap ?? 0.0003, exposure: params.exposure ?? 1.25, setState: (tt) => motes(tt) });
}

// ============================================================================================ animation (step 4)
// Built once (the still mode's set-up, both stills' lights), then every frame poses Brody from scratch: a pure
// function of local t (see MOTION PLAN).
const F = { still: 15, flop: 30, asleep: 49, end: 52 };              // frames
const STAND = [0, 0.14], HOP = [0.62, 0.82], FALL = [0.82, 1.0];     // local seconds
const LEG = 2 * 1.08;                                                // Brody's leg (hip pivot to sole), scaled
// the walk's floor-plan curve (u 0..1 per span: [x, z], tangent) and its distance-time profile
const CURVE = [[V(-2.55, 0, -5.45), V(2.6, 0, 6.0)], [V(-1.0, 0, 0.6), V(-0.667, 0, 0.745).multiplyScalar(4.5)], [V(-1.2, 0, 0.82), V(-0.667, 0, 0.745).multiplyScalar(0.4)]];
function curveAt(u) { // u 0..2 over the two spans; cubic Hermite in space
  const i = Math.min(1, Math.floor(u)), s = u - i, [p0, m0] = CURVE[i], [p1, m1] = CURVE[i + 1];
  const s2 = s * s, s3 = s2 * s;
  return p0.clone().multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(m0, s3 - 2 * s2 + s).addScaledVector(p1, -2 * s3 + 3 * s2).addScaledVector(m1, s3 - s2);
}
const TABLE = (() => { const n = 400, pts = [], len = [0]; for (let i = 0; i <= n; i++) pts.push(curveAt(2 * i / n)); for (let i = 1; i <= n; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1])); return { n, pts, len }; })();
const S_STILL = TABLE.len[TABLE.n / 2], S_END = TABLE.len[TABLE.n];
function atDistance(sd) { // point + heading at arc length sd
  const { n, pts, len } = TABLE; sd = Math.max(0, Math.min(S_END, sd));
  let i = 1; while (i < n && len[i] < sd) i++;
  const k = (sd - len[i - 1]) / Math.max(1e-9, len[i] - len[i - 1]);
  const p = pts[i - 1].clone().lerp(pts[i], k), d = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 2)]);
  return { p, yaw: Math.atan2(d.x, d.z) };
}
const DIST = [[STAND[1], 0, 0], [F.still / 30, S_STILL, 5.0], [HOP[0], S_END, 0]];   // arc length vs t
const STRIDE = [[STAND[1], 0.5, 0], [0.42, 0.5, 0], [F.still / 30, 0.42, 0]];

async function animate({ W, H, params, renderer }) {
  const s = setupState('S09', { beat: 'B13', t: 0.5 });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 100);
  camera.position.copy(CAM); camera.lookAt(LOOK); camera.updateMatrixWorld(true);
  const milo = miloOnFloor(scene);
  const pl = propLook(renderer, scene, { fill: 1.3, fillPos: V(-2.5, 8.5, 8.0), fillAt: V(-5.0, 3.0, -1.0), bounce: 2.2, beamLen: 7.5, beamK: 0.05, beamR: 1.2 });
  lookAt(milo, pl.rig.phone.position, { maxPitch: 0.4 });
  // Brody's key poses (snapshots): on the hall floor (S08's sit, without S08's dz cheat), standing up, half sat back
  // on the couch (brodyAsleepPose sit 0.7: the top of the flop), asleep (the S09-end pose)
  const brody = brodyOnFloor(scene);
  const P_FLOOR = snapPose(brody);
  const couch = apt.userData.couch;
  brodyAsleepPose(brody, { couch, faceTo: camera.position, sit: 0.7, face: false });
  const P_SIT = snapPose(brody);
  brodyAsleepPose(brody, { couch, faceTo: camera.position, sit: 0.35, face: false });
  const P_HALF = snapPose(brody);                                    // (fix pass) the flop's steps: half-way down ...
  brodyAsleepPose(brody, { couch, faceTo: camera.position, sit: 0.15, face: false });
  const P_LOW = snapPose(brody);                                     // ... and nearly down (P_SIT, sat up at the arm, looms at the lens: unused)
  brodyAsleepPose(brody, { couch, faceTo: camera.position, face: false });
  const P_LIE = snapPose(brody);
  const s0 = atDistance(0);
  walkPose(brody, s0.p, s0.yaw, { phase: 0, stride: 0.5 });
  const P_UP = snapPose(brody);
  pl.finish();
  matteFace(milo); matteFace(brody); matteHair(milo);
  { const mh0 = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
    const fg = new THREE.PointLight(0x9fc4ff, FACE_GLOW, 2.4, 2); fg.position.copy(mh0).lerp(pl.rig.phone.position, 0.3).add(V(0, -0.3, 0)); scene.add(fg); }
  const motes = propMotes(scene, camera, pl.rig, { H });
  const br = brody.userData.rig;
  setPose(brody, P_LIE);
  const headLie = br.head.getWorldPosition(V(0, 0, 0));
  const fHall = camera.position.distanceTo(V(-2.6, 3, -4)), fLie = camera.position.distanceTo(headLie);
  const walkAt = (tt) => {
    const sd = hermite(DIST, tt), a = atDistance(sd), stride = hermite(STRIDE, tt);
    const phase = Math.cos(Math.PI * (sd - S_STILL) / (2 * LEG * Math.sin(stride))) * (1 - clamp01((tt - 0.55) / (HOP[0] - 0.55)));
    walkPose(brody, a.p, a.yaw, { phase, stride });
  };
  // fix pass (step 4 look review, option b): a STEP-PRINTED time-lapse. Brody's key poses are held 3-4 frames each
  // with hard pose changes and no blends (the blended stand-up, hop and flop read as glitches): seated on the hall
  // floor, standing, a stride, mid-hall (= the S09 still, held f12-f15), nearer the couch, at the couch's end, half-way
  // down on it, nearly down, then lying (f30, the flop) = the S09-end pose; the asleep decal on f49. (Sat up at the
  // couch's arm, his head looms at the lens, so that step is skipped.)
  // [first frame, pose, focus time] (the focus steps with the poses: the hall until he reaches the couch, then his head)
  let P_WEND = null;
  const STEPS = [[0, 'floor', 0], [4, 'up', 0.14], [8, 0.32, 0.32], [12, 0.5, 0.5], [16, 0.575, 0.575], [20, 'wend', 0.62], [24, 'half', 0.8], [27, 'low', 0.9], [F.flop, 'lie', 1.0]];
  const stepAt = (fr) => { let i = 0; while (i + 1 < STEPS.length && fr >= STEPS[i + 1][0]) i++; return STEPS[i]; };
  const setState = (tt) => {
    const fr = frameOf(tt);
    const [, key, tf] = stepAt(fr);
    if (key === 'floor') setPose(brody, P_FLOOR);
    else if (key === 'up') setPose(brody, P_UP);
    else if (typeof key === 'number') walkAt(key);
    else if (key === 'wend') { if (!P_WEND) { walkAt(HOP[0]); P_WEND = snapPose(brody); } setPose(brody, P_WEND); }
    else if (key === 'sit') setPose(brody, P_SIT);
    else if (key === 'half') setPose(brody, P_HALF);
    else if (key === 'low') setPose(brody, P_LOW);
    else {
      setPose(brody, P_LIE);
      breatheUpper(brody, tt, { amt: 0.6 * clamp01((tt - 1.3) / 0.4), rate: 3.0, anchor: F.end / 30, axis: 'z', nod: 0.004 });
    }
    brody.updateMatrixWorld(true);
    setFace(brody, fr >= F.asleep ? BRODY_ASLEEP : FACE_VARIANTS.brody);
    if (job.live.bokehPass) job.live.bokehPass.uniforms.focus.value = lerp(fHall, fLie, EASE.inOut(remap(tf, 0.55, 1.0)));
    motes(tt);
  };
  const job = shotBake(renderer, scene, camera, W, H, { focus: V(-2.6, 3, -4), aperture: 0.0003, exposure: 1.25 });
  job.update = (t) => job.live.frame(t, setState, params.sub ?? 1); // step-printed: every frame a crisp held pose (no blur)
  return job;
}
