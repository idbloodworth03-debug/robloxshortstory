// S13 (Part 3, B12 0:35.76 -> B13 'It' 0:42.07 (story v3; v2 0:40.56); 6.3 s in two pieces): low from the floor in
// DAYLIGHT. A local three.js storyboard mockup (not AI output, not a final frame).
// Brody jerks back from its lens and topples off the kitchen chair onto his back, on the floor between the kitchen and
// the couch; high above him, the monster's peephole head, frozen in the same reach as S08-S12 (frozenMiloGuest =
// REF-P3 'milo-dawn'), faces down the room at him, its reaching hand over him. It never moves: the bare window lights it.
// Staging: he lands head toward its doorway, legs toward the back wall (he twists as he goes over), his face turned to
// the lens (the camera), so the grin reads sideways at the bottom of the frame and its head is high above at the top.
// The chair lies on its front by the kitchen counter, kicked away as he fell (S11-S20-lib fallenChair; ep03-set.js
// 'tipped' would put it where he lands: flagged in the report).
// FRAMES (params.tag):
//   ''      S13.png        B12 t 0.30: he falls into frame, tipped back about 75 degrees in the air, arms flung up, one
//                          leg kicked up. Grin decal (the locked face) as he falls.
//   'back'  S13-back.png   B12 t 0.54 (the stamp lands on 'back'): on his back, head and shoulders lifted off the boards
//                          (REVIEW: prop 0.32) to stare up at it, arms back on the floor, eyes on it; his face at about
//                          y 640-830 of 1920, clear of the caption band. The 'RULE 3: BROKEN' stamp slams centre: the
//                          centre of the frame is empty wall (no heads).
//   'end'   S13-end.png    B13 t 0.6-1.79: REVIEW: rolled onto his side toward the lens (roll -1.2 about his long axis),
//                          knees drawn up, both block hands clamped over his mouth (Milo's move from Part 2, the hands
//                          set a little low so his eyes stay clear), face about y 690-990 of 1920. Cut on 'It'.
//   (story v3.1: S13-leave.png, B13 t 2.6633, the hands down on his chest and his head lifted on 'leave', is rendered
//    from the animation below (animate.js --stills, local f170); v3 had it at t 2.2 / f156; not by this still mode)
// CAMERA: locked off, low (1.1) near the back wall by the window, looking up the room at its head (see CAMERA). The
// couch-side plant stands at the lens and is hidden (an off-camera cheat).
// LIGHT: 'day' (k 0.35), the bare window key on both of them.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, makeBrodyP3, V, CHAIR, doorwayCheck, DOORS, FACES, guestPointsP3 } from '../../lib/ep03-set.js';
import { makeGuest, poseGuest } from '../../lib/ep03-guest-pose.js';
import { segOf, SEGS, FPS, spline, zeroWave, animBake, subsFor, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g4.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { miloHandsOverMouth } from '../../lib/ep02v2-set.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, faceDir, isRib, layoutFlags, hideInside, UPPER_CABINETS, fallenChair, FALLEN_CHAIR, S11_CHAIR } from './S11-S20-lib.js';

export const CAMERA = { pos: [-8.2, 1.1, 9.7], target: [-6.4, 1.35, 1.8], fov: 82, label: 'S13' };
const TAGS = { '': { beat: 'B12', t: 0.3 }, back: { beat: 'B12', t: 0.54 }, end: { beat: 'B13', t: 1.2 } };

// lay a figure on its back (tilt -PI/2) or part way (falling), head toward `headDir` (xz), the hips at `hips` (xz),
// the lowest point at y0
function layBack(fig, { tilt, headDir, hips, y0, roll = 0 }) {
  const d = headDir.clone().setY(0).normalize();
  const yaw = Math.atan2(-d.x, -d.z); // Ry(yaw) * (0, 0, -1) = d
  fig.rotation.order = 'YXZ'; fig.rotation.set(tilt, yaw, 0); fig.position.set(0, 0, 0);
  if (roll) fig.rotateOnWorldAxis(d, roll);                       // onto his side about his long axis
  fig.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(fig);
  const hp = fig.userData.rig.body.getWorldPosition(V(0, 0, 0));
  fig.position.set(hips.x - hp.x, y0 - b.min.y, hips.z - hp.z); fig.updateMatrixWorld(true);
  return fig;
}

export default async function ({ W, H, params, renderer }) {
  if (segOf(params, 'S13').anim) return animated({ W, H, params, renderer });
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S13: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: T.t };
  const scene = new THREE.Scene();
  const s0 = setupStateP3('S13', { beat: T.beat, t: T.t });
  const apt = makeApartmentP3(s0); scene.add(apt);
  apt.userData.apply({ ...s0, chair: 'tipped', chairPos: S11_CHAIR.clone() });
  rep.chair = fallenChair(apt, { pos: v3(P(params, 'chairAt', FALLEN_CHAIR.pos.toArray())), psi: P(params, 'chairPsi', FALLEN_CHAIR.psi), push: FALLEN_CHAIR.push });
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest, gp = F.gp;
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const headDir = v3(P(params, 'headDir', [-1, 0, -0.5]));
  const hips = v3(P(params, 'hips', [-1.6, 0, 7.44]));
  if (tag === '') {
    // mid-fall: tipped back ~50 degrees, arms flung up, the right leg kicked up
    br.armR.rotation.set(-2.5, 0, -0.45); br.armL.rotation.set(-2.2, 0, 0.5);
    br.legR.rotation.set(-0.9, 0, 0); br.legL.rotation.set(-0.25, 0, 0);
    layBack(brody, { tilt: P(params, 'tilt', -1.3), headDir, hips: hips.clone().add(headDir.clone().normalize().multiplyScalar(-0.6)), y0: P(params, 'air', 0.7) });
  } else if (tag === 'back') {
    br.legR.rotation.set(-0.1, 0, -P(params, 'splay', 0.32)); br.legL.rotation.set(0.05, 0, P(params, 'splay', 0.32));
    // flat on his back, winded, arms flat at his sides (nothing between his face and the lens)
    // REVIEW: his head and shoulders lifted off the boards to stare up at it ('prop' rad), arms back on the floor, so his
    // face clears the caption band
    br.armR.rotation.set(0.05 + P(params, 'prop', 0.32), 0, -0.42); br.armL.rotation.set(0.05 + P(params, 'prop', 0.32), 0, 0.42);
    layBack(brody, { tilt: -Math.PI / 2 + P(params, 'prop', 0.32), headDir, hips, y0: 0.0 });
  }
  if (tag === 'end') {
    // REVIEW (B13): rolled onto his side toward the lens ('roll' about his long axis), knees drawn up, head straight on his
    // body, both block hands clamped over his mouth (as S19, the hands set a little low so the eyes stay clear from this
    // low lens). (On his back with the head turned to the lens, the hands landed on top of his face.)
    br.legR.rotation.set(-0.9, 0, -0.1); br.legL.rotation.set(-0.75, 0, 0.1);
    layBack(brody, { tilt: -Math.PI / 2, headDir, hips, y0: 0.0, roll: P(params, 'roll', -1.2) });
    miloHandsOverMouth(brody, { k: 1, face: FACES.brody, handY: P(params, 'handY', 3.8), headFwd: 0.12 });
    brody.updateMatrixWorld(true);
  }
  // his eyes up at its head (lerped toward the camera so the face reads); hands over the mouth in B13
  brody.updateMatrixWorld(true);
  const hc = br.head.getWorldPosition(V(0, 0, 0));
  const up = gp.head.clone().sub(hc).normalize(), toCam = camPos.clone().sub(hc).normalize();
  if (tag !== 'end') faceDir(brody, up.lerp(toCam, P(params, 'toCam', tag === '' ? 0.6 : 0.85)).normalize());
  // checks: no contact with it or the tipped chair
  const gAll = meshObbs(guest);
  const g1 = minGap(meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'), gAll);
  const g2 = minGap(meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'), meshObbs(apt.userData.chair));
  rep.gaps = { it: +g1.gap.toFixed(3), itPair: g1.pair, chair: +g2.gap.toFixed(3) };
  { const cb = new THREE.Box3().setFromObject(apt.userData.chair), bb = new THREE.Box3().setFromObject(brody);
    rep.chairBox = [cb.min.toArray().map((x) => +x.toFixed(2)), cb.max.toArray().map((x) => +x.toFixed(2))];
    rep.brodyBox = [bb.min.toArray().map((x) => +x.toFixed(2)), bb.max.toArray().map((x) => +x.toFixed(2))]; }
  rep.hidden = hideInside(apt, ...UPPER_CABINETS);
  // the couch-side plant stands where the lens is (an off-camera cheat: it is behind the camera)
  rep.hiddenPlant = hideInside(apt, V(-8.4, -0.1, 8.4), V(-6.8, 3.2, 10.1));
  const light = lightState(renderer, scene, apt, 'day', { k: 0.35, at: v3(P(params, 'keyAt', [-6.6, 3.5, 4.0])), intensity: P(params, 'key', 80), hemi: P(params, 'hemi', 0.55),
    from: v3(P(params, 'from', [-11.3, 6.4, 6.8])), angle: P(params, 'angle', 0.75), penumbra: 0.8 });
  light.finish();
  const bh = br.head.getWorldPosition(V(0, 0, 0));
  rep.px = pixels(camera, W, H, { brodyHead: bh, peep: gp.peephole, head: gp.head, top: gp.top, tipL: gp.tipL, chair: apt.userData.chair.getWorldPosition(V(0, 0, 0)), hips: br.body.getWorldPosition(V(0, 0, 0)) });
  { const fn = V(0, 0, 1).transformDirection(br.head.matrixWorld); rep.faceToCamDeg = +THREE.MathUtils.radToDeg(fn.angleTo(camPos.clone().sub(bh).normalize())).toFixed(0); }
  { // screen boxes (y px at render size) of his head and of the two hands (the arms' lowest blocks)
    const sb = (o) => { const b = new THREE.Box3().setFromObject(o); const ys = [], xs = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const q = V(x, y, z).project(camera); xs.push((q.x + 1) / 2 * W); ys.push((1 - q.y) / 2 * H); } return [Math.round(Math.min(...xs)), Math.round(Math.min(...ys)), Math.round(Math.max(...xs)), Math.round(Math.max(...ys))]; };
    rep.box = { head: sb(br.head), armL: sb(br.armL), armR: sb(br.armR) };
  }
  rep.layout = layoutFlags(rep.px, ['brodyHead', 'peep', 'head']);
  rep.doorway = doorwayCheck(guest, apt, DOORS.milo, { ignore: ['chair'] }).ok;
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: bh, aperture: P(params, 'ap', 0.0003), exposure: P(params, 'exposure', 0.95),
    bloom: { strength: 0.25, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 } });
}

// ============================================================================================ step 4: the animation
// The S13 segment of edit/timeline.json (story v3: episode f1073-f1261, 189 frames: B12 from 'It' and B13 to 'It', cut
// to S10b; v2 was 143 frames to f1215: f0-f142 below are v2's, B13's new lines add f131-f188).
// Local three.js toy-figure animation (not AI output). Still mode above is untouched (render.js passes no segment).
// THE MONSTER: lib/ep03-guest-pose.js poseGuest(guest, 1073 / 30 + t) every sub-frame, the frozen S08 reveal pose (its
// head, peephole and feet are the stills'; its reaching left hand is where S08 put it, about 49 px from the stills'
// frozenMiloGuest hand: the timeline's reconciliation says the S08 pose wins). It never moves.
// BRODY (local frames; timeline events in brackets), every pose through the stills' own layBack():
//   f0-f9    [fall f0, the chair's clatter on the cut] he falls into frame backwards, tipping from about 30 to 75
//            degrees, arms flung up, the right leg kicking: f9 = S13.png exactly
//   f9-f13   [land f15, the thud] the arms come down, he hits the boards at f13 (fix phase: was f15; the lowest point
//            reaches the floor still falling: no ease into the floor); f13-f16 the shoulders bounce up off it (eased,
//            3 frames, 6 sub-frames), f16-f21 a small sag and settle under the pant (the thud stamp stays at f15)
//   f16      [stamp f16 'back', edit only] = S13-back.png exactly: head and shoulders up, staring at it; all the
//            impact accents are exactly 0 here
//   f16-f88  winded: a small fast pant (exactly 0 at f16, gone by f88), otherwise still
//   f90-f108 [hands-mouth f108] B13 0.0-0.6: he rolls onto his side toward the lens, knees drawn up, and clamps both
//            hands over his mouth (miloHandsOverMouth, EASE.inOut over local 3.0-3.6 s, the timeline's numbers)
//   f108-f149 DEAD STILL (S13-end.png at f126 exactly), hands clamped over his mouth on 'Silence won't hide him.' and
//            through the 0.62 s gap after it (story v3.1: they stay up until Brody speaks; v3 lowered them f131-f147)
//   f150-f166 [hands-lower f150 = leave f150, on 'Then'] story v3.1, Brody's tell (no lip-sync): the hands come down off
//            his mouth to his chest and the boards while he says 'Then I'll just' (EASE.inOut, 3 sub-frames, the script's
//            '(lowering his hands from his mouth)'), his head tipping a little up toward it and his body settling onto
//            the lower hand; down on f166, the onset of 'leave' (v3: the same move f131-f147, before the line)
//   f162-f175 on 'leave' (f166) a small head lift: his head tips up off the boards (LIFT, head-local roll -0.3, the
//            grin still to the lens), up from f162, a hair past it at f168.5, held from f175
//   f166-f188 then he holds, breathing only (BREATH: a slow rocking of his tilt from 0, exactly still before f166) to the
//            cut on 'It' (S13-leave.png = f170, the head up, the hands down)
// THE CHAIR: it tumbles onto its front at its fallen spot off the left of frame (fallenChair) by f9, then lies still.
const A13 = { still: 9, land: 13, back: 16, pantEnd: 88, roll0: 90, hands: 108, end: 126,   // fix phase: contact f15 -> f13
  lower0: 150, lower1: 166, leave: 150, lift: 166, leaveStill: 170 };   // story v3.1: lowered on 'Then' (f150) -> 'leave' (f166)
// v3.1 'leave' (f166 = 41.300 s): the head lift (LIFT.roll rad of head-local roll on the lowered head: it tips up off the
// boards, the crown rising on screen, the face still to the lens) and the breath after it (tilt rad, 1 - cos: 0 with zero
// slope at its start, so every frame before it is unchanged; its sign rocks his head away from its blazer on screen,
// never into the boards: lowest point >= 0.006)
const LIFT = { keys: [[162, 0], [168.5, 1.12], [175, 1]], roll: -0.3 };
const BREATH = { from: 166, amp: -0.009, period: 1.7 };
export function stageS13Anim(scene, W, H, params = {}) {
  const seg = SEGS.S13;
  const s0 = setupStateP3('S13', { beat: 'B12', t: 0.3 });
  const apt = makeApartmentP3(s0); scene.add(apt);
  apt.userData.apply({ ...s0, chair: 'tipped', chairPos: S11_CHAIR.clone() });
  const chair = apt.userData.chair;
  fallenChair(apt, { pos: FALLEN_CHAIR.pos, psi: FALLEN_CHAIR.psi, push: FALLEN_CHAIR.push });
  const chairEnd = { pos: chair.position.clone(), rot: chair.rotation.clone() };
  const chairEndC = new THREE.Box3().setFromObject(chair).getCenter(V(0, 0, 0));
  const guest = makeGuest(scene, seg.frame0 / FPS);
  const gp = guestPointsP3(guest);
  const camPos = v3(CAMERA.pos), camLook = v3(CAMERA.target);
  const camera = mkCam(W, H, camPos, camLook, CAMERA.fov);
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const headDir = v3([-1, 0, -0.5]), dN = headDir.clone().normalize();
  const hips = v3([-1.6, 0, 7.44]);
  const TB = -Math.PI / 2 + 0.32;
  // the stills' head turns (faceDir toward its head, lerped to the lens), measured on the stills' own poses
  const headOf = (toCamK) => { brody.updateMatrixWorld(true); const hc = br.head.getWorldPosition(V(0, 0, 0));
    const up = gp.head.clone().sub(hc).normalize(), toCam = camPos.clone().sub(hc).normalize();
    faceDir(brody, up.lerp(toCam, toCamK).normalize()); const r = br.head.rotation; const out = [r.x, r.y, r.z]; r.set(0, 0, 0); return out; };
  const resetJoints = () => { for (const k of ['armL', 'armR', 'legL', 'legR', 'head']) br[k].rotation.set(0, 0, 0); };
  resetJoints(); br.armR.rotation.set(-2.5, 0, -0.45); br.armL.rotation.set(-2.2, 0, 0.5); br.legR.rotation.set(-0.9, 0, 0); br.legL.rotation.set(-0.25, 0, 0);
  layBack(brody, { tilt: -1.3, headDir, hips: hips.clone().add(dN.clone().multiplyScalar(-0.6)), y0: 0.7 });
  const H9 = headOf(0.6);
  resetJoints(); br.legR.rotation.set(-0.1, 0, -0.32); br.legL.rotation.set(0.05, 0, 0.32); br.armR.rotation.set(0.37, 0, -0.42); br.armL.rotation.set(0.37, 0, 0.42);
  layBack(brody, { tilt: TB, headDir, hips, y0: 0 });
  const H16 = headOf(0.85);
  resetJoints();
  // ---- keys (local frames). FALL keys run to the landing (the spline ends there, still moving); POST from the landing
  const K = {
    tilt: [[0, -0.5], [4, -0.86], [A13.still, -1.3], [11, -1.47], [A13.land, -1.4]],
    // fix phase (look must_fix): the rebound off the boards spread over f13 -> f16 (was one frame, f15 -> f16), then a
    // small sag and settle f16 -> f21 under the pant; f16 is the rebound's peak (PCHIP: zero slope there) = S13-back
    tiltPost: [[A13.land, -1.4], [A13.back, TB], [18, TB - 0.035], [20.5, TB - 0.004], [22, TB], [A13.roll0, TB], [A13.hands, -Math.PI / 2], [150, -Math.PI / 2]],
    back: [[0, 1.2], [A13.still, 0.6], [A13.land, 0]],                // the hips' distance back along his length
    y0: [[0, 1.7], [5, 1.35], [A13.still, 0.7], [11, 0.24], [A13.land, 0]],
    roll: [[A13.roll0, 0], [A13.hands, -1.2], [150, -1.2]],
    armR: [[0, [-1.0, 0, -0.25]], [5, [-2.1, 0, -0.4]], [A13.still, [-2.5, 0, -0.45]], [11, [-1.2, 0, -0.5]], [14, [0.2, 0, -0.44]], [A13.back, [0.37, 0, -0.42]],
      [A13.roll0, [0.37, 0, -0.42]], [A13.hands, [0, 0, 0]], [150, [0, 0, 0]]],
    armL: [[0, [-0.8, 0, 0.25]], [5, [-1.9, 0, 0.45]], [A13.still, [-2.2, 0, 0.5]], [11, [-1.0, 0, 0.5]], [14, [0.2, 0, 0.44]], [A13.back, [0.37, 0, 0.42]],
      [A13.roll0, [0.37, 0, 0.42]], [A13.hands, [0, 0, 0]], [150, [0, 0, 0]]],
    legR: [[0, [-0.35, 0, 0]], [A13.still, [-0.9, 0, 0]], [11, [-0.7, 0, -0.15]], [A13.land, [-0.28, 0, -0.3]], [A13.back, [-0.1, 0, -0.32]],
      [A13.roll0, [-0.1, 0, -0.32]], [A13.hands, [-0.9, 0, -0.1]], [150, [-0.9, 0, -0.1]]],
    legL: [[0, [-0.1, 0, 0]], [A13.still, [-0.25, 0, 0]], [11, [-0.32, 0, 0.18]], [A13.land, [-0.1, 0, 0.3]], [A13.back, [0.05, 0, 0.32]],
      [A13.roll0, [0.05, 0, 0.32]], [A13.hands, [-0.75, 0, 0.1]], [150, [-0.75, 0, 0.1]]],
    head: [[0, [H9[0] + 0.3, H9[1] - 0.1, H9[2]]], [A13.still, H9], [A13.land, [H16[0] + 0.12, H16[1], H16[2]]], [A13.back, H16], [A13.roll0, H16], [A13.hands, [0, 0, 0]], [150, [0, 0, 0]]],
  };
  const pose = (t, armsAtRest) => {
    const f = t * FPS, fall = f <= A13.land;
    resetJoints();
    // (miloHandsOverMouth moved the head and arm pivots last frame: back to their rest places before layBack's bounds)
    if (br.base) { br.head.position.copy(br.base.head); br.armR.position.copy(br.base.armR); br.armL.position.copy(br.base.armL); }
    br.legR.rotation.set(...spline(K.legR, t)); br.legL.rotation.set(...spline(K.legL, t));
    if (!armsAtRest) { br.armR.rotation.set(...spline(K.armR, t)); br.armL.rotation.set(...spline(K.armL, t)); }
    let tilt = fall ? spline(K.tilt, t) : spline(K.tiltPost, t);
    // winded: a small fast pant, exactly 0 (and still) at f16, gone by f88
    if (f > A13.back && f < A13.pantEnd) tilt += P(params, 'pant', 0.012) * (1 - EASE.inOut(remap(f, 70, A13.pantEnd))) * zeroWave(t, A13.back / FPS, { period: 0.55, ratio: 1.13 });
    // v3.1: after the hands are down, a slow breath (0 and still at f166, so nothing before it changes)
    if (f > BREATH.from) tilt += P(params, 'breath', BREATH.amp) * 0.5 * (1 - Math.cos(2 * Math.PI * (t - BREATH.from / FPS) / BREATH.period));
    const off = fall ? spline(K.back, t) : 0;
    layBack(brody, { tilt, headDir, hips: hips.clone().add(dN.clone().multiplyScalar(-off)), y0: fall ? Math.max(0, spline(K.y0, t)) : 0, roll: f > A13.roll0 ? spline(K.roll, t) : 0 });
    return brody.position.clone();
  };
  function setState(t) {
    const f = t * FPS;
    poseGuest(guest, seg.frame0 / FPS + t);
    // the chair: tipping onto its front and skidding the last of the way to its fallen spot (off the left of frame)
    if (f < A13.still) { const k = remap(f, 0, A13.still), kr = EASE.in(k);
      chair.rotation.set(lerp(0.35, Math.PI / 2, kr), FALLEN_CHAIR.psi, 0, 'YXZ'); chair.position.set(0, 0, 0); chair.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(chair), c = b.getCenter(V(0, 0, 0)), want = chairEndC.clone().add(V(0.3, 0, -0.45).multiplyScalar(1 - EASE.out(k)));
      chair.position.set(want.x - c.x, -b.min.y, want.z - c.z); }
    else { chair.position.copy(chairEnd.pos); chair.rotation.copy(chairEnd.rot); }
    chair.updateMatrixWorld(true);
    // Brody: the stills' order (legs and arms, layBack, then the head turn / the hands)
    const kr = EASE.inOut(remap(f, A13.roll0, A13.hands));
    let pos = pose(t, false);
    if (kr > 0) { const pRest = pose(t, true); pos = pos.lerp(pRest, kr); pose(t, false); brody.position.copy(pos); brody.updateMatrixWorld(true); }
    br.head.rotation.set(...spline(K.head, t), 'YXZ');
    // B13 0.0-0.6 (local 3.0-3.6 s): both hands over his mouth (miloHandsOverMouth eases it), from wherever the arms are
    const kl = f > A13.lower0 ? EASE.inOut(clamp01(remap(f, A13.lower0, A13.lower1))) : 0;
    if (kl === 0) miloHandsOverMouth(brody, { k: clamp01(remap(t, 3.0, 3.6)), face: FACES.brody, handY: 3.8, headFwd: 0.12 });
    else {
      // v3.1 [hands-lower f150, on 'Then'] the hands come down off his mouth to his chest while he says 'Then I'll
      // just' (the same reach as v3, its hand point slid down the front of the torso and out to the shoulders' width),
      // the head back on his neck and tipped up toward it, down on 'leave' (f166); then the lift and the breath only
      miloHandsOverMouth(brody, { k: 1, face: FACES.brody, handY: lerp(3.8, LOWER.handY, kl), handX: lerp(0.33, LOWER.handX, kl), headFwd: lerp(0.12, 0, kl),
        headDown: lerp(0.07, 0, kl), pivotBack: lerp(0.16, LOWER.pivotBack, kl) });
      if (H_UP) { const h = br.head.rotation; h.set(lerp(h.x, H_UP[0], kl), lerp(h.y, H_UP[1], kl), lerp(h.z, H_UP[2], kl), 'YXZ'); }
      // v3.1: on 'leave' the small head lift (head-local roll, exactly 0 before f162), then held to the cut
      const kh = H_LIFT && f > LIFT.keys[0][0] ? spline(LIFT.keys, t) : 0;
      if (kh) { const h = br.head.rotation; h.set(lerp(h.x, H_LIFT[0], kh), lerp(h.y, H_LIFT[1], kh), lerp(h.z, H_LIFT[2], kh), 'YXZ'); }
      if (SETTLE) brody.position.y -= kl * SETTLE;
    }
    brody.updateMatrixWorld(true);
    // during the roll his height eases straight from the back pose's (f90) to S13-end.png's (f108; its layBack grounds
    // him with the arms at rest, so once the hands are up his side sits ~0.4 off the boards); never into the boards
    if (kr > 0 && kr < 1 && rollY) { brody.position.y = lerp(rollY[0], rollY[1], kr); brody.updateMatrixWorld(true);
      const lo = new THREE.Box3().setFromObject(brody, true).min.y; if (lo < 0) { brody.position.y -= lo; brody.updateMatrixWorld(true); } }
  }
  let rollY = null;
  { setState(A13.roll0 / FPS); const y0 = brody.position.y; setState(A13.hands / FPS); rollY = [y0, brody.position.y]; }
  // v3: the lowered hands (the reach's hand point on the front of his chest) and the head's turn up toward it ('headUp' of
  // the way from S13-end's head-on-the-body to its head), measured on the lowered pose itself
  const LOWER = { handY: P(params, 'lowY', 3.0), handX: P(params, 'lowX', 0.75), pivotBack: P(params, 'lowBack', 0.05) };   // the hands clear his torso (>= 0.15)
  let H_UP = null, H_LIFT = null, SETTLE = 0;
  { setState(A13.lower1 / FPS); brody.updateMatrixWorld(true);
    const hc = br.head.getWorldPosition(V(0, 0, 0)), fwd = V(0, 0, 1).transformDirection(br.head.matrixWorld);
    const dir = fwd.lerp(gp.head.clone().sub(hc).normalize(), P(params, 'headUp', 0.12)).normalize();
    const keep = br.head.rotation.clone(); faceDir(brody, dir); H_UP = [br.head.rotation.x, br.head.rotation.y, br.head.rotation.z]; br.head.rotation.copy(keep);
    // v3.1: the lift on 'leave': the lowered head tipped up off the boards about its own face axis (head-local roll,
    // LIFT.roll), so the grin stays turned to the lens (turning the face further toward its head hid the grin)
    H_LIFT = [H_UP[0], H_UP[1], H_UP[2] + P(params, 'liftRoll', LIFT.roll)];
    if (params.headUp === 0) H_UP = null;
    if (params.headUp === 0 || params.liftRoll === 0) H_LIFT = null;
    // and as the arms relax he sags onto the lower one: the body settles until that hand rests on the boards
    SETTLE = P(params, 'settle', 1) * Math.max(0, new THREE.Box3().setFromObject(brody, true).min.y - 0.01); }
  const focus = () => br.head.getWorldPosition(V(0, 0, 0));
  return { apt, guest, gp, brody, chair, camera, setState, focus, K, A: A13, H9, H16 };
}

async function animated({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  const st = stageS13Anim(scene, W, H, params);
  st.setState(0);
  hideInside(st.apt, ...UPPER_CABINETS);
  hideInside(st.apt, V(-8.4, -0.1, 8.4), V(-6.8, 3.2, 10.1));   // the couch-side plant at the lens (the stills' cheat)
  const light = lightState(renderer, scene, st.apt, 'day', { k: 0.35, at: v3(P(params, 'keyAt', [-6.6, 3.5, 4.0])), intensity: P(params, 'key', 80), hemi: P(params, 'hemi', 0.55),
    from: v3(P(params, 'from', [-11.3, 6.4, 6.8])), angle: P(params, 'angle', 0.75), penumbra: 0.8 });
  light.finish();
  const subs = subsFor([[0, 16, 6], [17, 30, 2], [88, 110, 3], [130, 188, 3]], 1);   // v3.1: 3 on the hands coming down (f150-f166), the lift and the breath
  if (params.report) {   // v3 checks per frame: his lowest point (the boards are y 0), each arm vs his torso / head, him vs it
    const rows = [], br = st.brody.userData.rig, noRib = (o) => !isRib(o) && o.name !== 'FACE';
    for (const f of (params.reportFrames || [108, 126, 131, 149, 150, 154, 158, 162, 166, 169, 170, 176, 188])) {
      st.setState(f / FPS);
      const lo = new THREE.Box3().setFromObject(st.brody, true).min.y;
      const body = [...meshObbs(br.torso), ...meshObbs(br.head, noRib)];
      const hand = (arm) => { const m = arm.children.filter((o) => o.isMesh); return meshObbs(m[m.length - 1]); };   // limb(): the hand block is the last
      const lowOf = (objs) => { const b = new THREE.Box3(); for (const o of objs) b.union(new THREE.Box3().setFromObject(o, true)); return +b.min.y.toFixed(3); };
      rows.push({ f, lowY: +lo.toFixed(3), lowBody: lowOf([br.torso, br.head, br.legL, br.legR]), lowArmR: lowOf([br.armR]), lowArmL: lowOf([br.armL]),
        handR: +minGap(hand(br.armR), body).gap.toFixed(3), handL: +minGap(hand(br.armL), body).gap.toFixed(3),
        hands: +minGap(hand(br.armR), hand(br.armL)).gap.toFixed(3), it: +minGap(meshObbs(st.brody, noRib), meshObbs(st.guest)).gap.toFixed(3),
        head: br.head.rotation.toArray().slice(0, 3).map((x) => +x.toFixed(3)) });
    }
    console.error('REPORT ' + JSON.stringify({ seg: 'S13', rows }));
    st.setState(0);
  }
  return animBake(renderer, scene, st.camera, W, H, { focus: st.focus, aperture: P(params, 'ap', 0.0003), exposure: P(params, 'exposure', 0.95),
    bloom: { strength: 0.25, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 }, setState: st.setState, subs });
}
