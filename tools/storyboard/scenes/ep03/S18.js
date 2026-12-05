// S18 (Part 3, B15 4.80-7.00 s, the fourth of the seven wordless action segments): Brody's dive. A local three.js
// storyboard mockup (not AI output, not a final frame).
// Brody launches off the couch end full length, flat in the air, arms out, and slides under the couch after the battery;
// he comes out the back, pops up beside his own open bedroom door (the room's right wall; no peephole on it yet: that
// appears in the black, 9.20) and tosses the battery across the room to Milo (off frame left, by the kitchen counter).
// The monster is out of frame (still frozen in Milo's doorway, off left); all the fast action is the boys'.
// FRAMES (params.tag):
//   ''     S18.png      B15 t 5.05 (the dive 4.90-6.20): Brody flat out in the air a foot off the floor, arms
//                       reaching for the dark gap under the couch's front edge, his slide sandals kicked up behind.
//   'end'  S18-end.png  B15 t 6.90 (the toss 6.55-7.15): up on his feet behind the couch beside his open door, his left
//                       arm flung out high toward Milo (off frame right), the battery just out of his hand; his right
//                       arm (the orange wristband) at his side.
// CAMERA: two set-ups joined by a fast crane-and-pan as he comes out the far side (so the end frame is its own view):
// the start from high behind him, looking down on the dive (START_CAMERA); the end from the coffee table, looking past
// the couch's right end at him and his open door (CAMERA).
// LIGHT: 'sunset-strip' (the room's last light; the strip itself is on its fingers, off frame) + a soft dusk spill from
// the window side and a faint bounce so both boys read.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, V, makeBrodyP3, guestFingertip, BRODY_OPEN, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
// (no face import: Brody keeps his locked grin decal, VIDEO_RULES A5)
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, layoutFlags, fallenChair, faceDir, isRib, seen, under } from './S11-S20-lib.js';
import { makeGuest, poseGuest } from '../../lib/ep03-guest-pose.js';
import { segOf, FPS, F, beatTime, epTime, eased, spline, duskLevel, logLerp, animBake, subsF, ballistic, TOSS, COUCH_RB, TABLE_RB, sdRB, maskCounter, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g5.js';

export const CAMERA = { pos: [0.5, 5.0, -1.0], target: [4.6, 3.7, 5.8], fov: 56, label: 'S18' }; // the end (pop-up); the start uses START_CAMERA
export const BRODY_POPUP = [5.6, 0, 5.9]; // beside his open door (the doorway is x 7, z 4.7-7.7), behind the couch's right end
const TAGS = { '': { t: 5.6 }, end: { t: 6.9 } };
export const START_CAMERA = { pos: [-1.4, 7.0, -3.5], target: [-2.1, 1.0, 1.4], fov: 62 }; // the dive: high, from behind him

export default async function ({ W, H, params, renderer }) {
  if (segOf(params, 'S18').anim) return animated({ W, H, params, renderer });
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S18: unknown tag ' + tag);
  const rep = { tag, beat: 'B15', t: T.t };
  const scene = new THREE.Scene();
  const s = setupStateP3('S18', { beat: 'B15', t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  rep.state = { brody: s.brody, diveK: +s.diveK.toFixed(2), tossK: +s.tossK.toFixed(2), brodyDoorOpen: BRODY_OPEN };
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest;
  const props = apt.userData.props, [, b1] = props.batteries;
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  let battery = b1.getWorldPosition(V(0, 0, 0));
  if (tag === '') {
    // the dive: full length over the coffee table, face down, arms out past his head, head first for the gap under
    // the couch's front edge (he went off the table's far side; lands and slides under at 5.4)
    br.armR.rotation.set(-Math.PI + 0.25, 0, -0.18); br.armL.rotation.set(-Math.PI + 0.2, 0, 0.18); // arms out past his head
    br.legR.rotation.set(P(params, 'legKick', 0.7), 0, -0.06); br.legL.rotation.set(P(params, 'legKick', 0.7) - 0.3, 0, 0.06); // sandals kicked up
    br.head.rotation.set(-0.6, 0, 0); // chin up, eyes on the gap
    const headDir = v3(P(params, 'headDir', [0.15, -0.05, 1])).normalize(); // feet -> head
    const yaw = Math.atan2(headDir.x, headDir.z), pitch = Math.asin(-headDir.y);
    brody.rotation.order = 'YXZ'; brody.rotation.set(Math.PI / 2 + pitch, yaw, 0); brody.position.set(0, 0, 0); brody.updateMatrixWorld(true);
    const hp = br.head.getWorldPosition(V(0, 0, 0));
    const want = v3(P(params, 'headAt', [-2.3, 0.8, 1.5])); // his head at the couch's front edge (z 1.6), left of the table
    brody.position.copy(want.clone().sub(hp)); brody.updateMatrixWorld(true);
    // his locked grin decal stays (VIDEO_RULES A5)
  } else {
    // up beside his door, three-quarters to us, turned toward Milo (off frame right of the lens): his far (left) arm
    // flung out high toward Milo with the battery just out of his hand, so nothing crosses his face; his right arm (the
    // orange wristband) down at his side
    const pp = v3(P(params, 'popup', BRODY_POPUP));
    brody.position.copy(pp); brody.rotation.set(0, P(params, 'byaw', -2.1), 0); brody.updateMatrixWorld(true);
    br.armL.rotation.set(...P(params, 'armL', [-1.7, 0, -0.25]));
    br.armR.rotation.set(...P(params, 'armR', [0.35, 0, -0.2]));
    br.legR.rotation.set(-0.25, 0, 0); br.legL.rotation.set(0.2, 0, 0);
    brody.updateMatrixWorld(true);
    const hand = br.armL.localToWorld(V(0, -2.0, 0));
    const toMilo = V(-8.6, 3.6, 3.0).sub(hand).normalize();
    battery = hand.clone().addScaledVector(toMilo, P(params, 'battOut', 0.35));
    b1.visible = true; b1.position.copy(battery); b1.rotation.set(0.4, 0.8, 1.1); b1.updateMatrixWorld(true);
    const bh0 = br.head.getWorldPosition(V(0, 0, 0));
    faceDir(brody, V(-8.6, 4.8, 3.0).sub(bh0).normalize().lerp(v3(P(params, 'cam', CAMERA.pos)).sub(bh0).normalize(), P(params, 'toCam', 0.35)));
    // his locked grin decal stays (VIDEO_RULES A5)
  }
  brody.updateMatrixWorld(true);
  const C0 = tag === '' ? START_CAMERA : CAMERA;
  const camPos = v3(P(params, 'cam', C0.pos)), camLook = v3(P(params, 'look', C0.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', C0.fov));
  // checks: Brody clear of the couch, the table and the door (and of it)
  const bObbs = meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE');
  rep.gapIt = +minGap(bObbs, meshObbs(guest)).gap.toFixed(3);
  { const bb = new THREE.Box3().setFromObject(brody); const ob = apt.userData.obstacles || {};
    rep.overlaps = Object.entries(ob).filter(([, box]) => box.intersectsBox(bb)).map(([k]) => k);
    rep.brodyBox = [bb.min.toArray().map((x) => +x.toFixed(2)), bb.max.toArray().map((x) => +x.toFixed(2))]; }
  // light
  const tip = guestFingertip(guest, 'L', 1);
  // REVIEW (B15): the dusk ladder level (S18 0.45, S18-end 0.42; S18-end was brighter than S17): ambient, spill, bounce
  const level = P(params, 'level', DUSK_LADDER[tag === 'end' ? 'S18-end' : 'S18']), lk = level / 0.55; rep.level = level;
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: s.stripW, slide: s.stripSlide, from: STRIP_FROM,
    intensity: P(params, 'key', 200), level, ...(params.hemi !== undefined ? { hemi: params.hemi } : {}) });
  const focusP = tag === 'end' ? br.head.getWorldPosition(V(0, 0, 0)) : br.body.getWorldPosition(V(0, 0, 0)).lerp(br.head.getWorldPosition(V(0, 0, 0)), P(params, 'spillToHead', 0.7));
  const spill = new THREE.SpotLight(0xffa070, P(params, 'spill', (tag === '' ? 45 : 40) * lk), 0, 0.5, 0.85, 1.2);
  spill.position.copy(v3(P(params, 'spillFrom', tag === '' ? [-1.0, 8.5, -1.0] : [-5.5, 8.0, 2.0]))); spill.target.position.copy(focusP); scene.add(spill, spill.target);
  const bounce = new THREE.SpotLight(0xc8a08a, P(params, 'bounce', 14 * lk), 0, 0.45, 0.9, 1.2);
  bounce.position.copy(camPos.clone().add(V(0.6, 2.2, 0.4))); bounce.target.position.copy(focusP); scene.add(bounce, bounce.target);
  light.finish();
  const bh = br.head.getWorldPosition(V(0, 0, 0));
  const pts = { brodyHead: bh, battery, gap: V(1.4, 0.5, 1.6), door: V(6.95, 3.6, 6.2), couchBackR: V(4.25, 3.9, 4.95), feet: br.legL.localToWorld(V(0, -2, 0)), handR: br.armR.localToWorld(V(0, -2, 0)), handL: br.armL.localToWorld(V(0, -2, 0)) };
  rep.px = pixels(camera, W, H, pts);
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.seen = { brodyFace: seen(camera, [apt, brody, guest], bh.clone().add(V(0, 0.5, 0)), (o) => under(o, brody)).ok,
    battery: seen(camera, [apt, brody, guest], battery, (o) => under(o, b1)).ok };
  if (params.probeCams) rep.probe = params.probeCams.map((c) => { const cam = mkCam(W, H, v3(c.pos), v3(c.target), c.fov);
    const q = pixels(cam, W, H, pts); for (const k of Object.keys(q)) q[k] = q[k] && [Math.round(q[k][0] * 1080 / W), Math.round(q[k][1] * 1080 / W)];
    return { c, px: q }; });
  rep.world = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, v.toArray().map((x) => +x.toFixed(2))]));
  rep.layout = layoutFlags(rep.px, ['brodyHead', 'battery']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: focusP, aperture: P(params, 'ap', 0.0005), exposure: P(params, 'exposure', DUSK_EXPOSURE[tag === 'end' ? 'S18-end' : 'S18']),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 } });
}

// ============================================================================================ step 4: the animation
// edit/timeline.json S18: episode f1541-f1606 (66 frames), B15 4.7867-6.9867. Local three.js toy-figure animation (not AI
// output). Still mode above is untouched; the stills' staging, lenses, lights and props are rebuilt here.
// THE MONSTER: off frame (frozen in Milo's doorway): poseGuest(guest, 1541 / 30 + t) every sub-frame.
// ANIMATION PLAN (local frames, 30 fps; every flight in this shot and the toss on one gravity, TOSS.g):
//   f0-f3    START_CAMERA (high, behind him): Brody coiled in a sprinter's crouch at the bottom right of the frame (he
//            came out of the hall mouth behind the lens), the dark gap under the couch ahead (the battery rolled under it)
//   f3       [dive] the push-off (his slide sandal slaps the floor): f3-f13 two hard strides down the lane
//   f13      the take-off: f13-f19 he tips from the run into the flat dive (arms swinging up past his head, chin up,
//            sandals kicking up behind); one ballistic arc through S18.png ON f24
//   f24.4    the dive thump (his chest and chin hit the floor; the first frame on the floor is f25); f24.3-f26.5 he flattens
//            (a cartoon squash of his thickness to 0.35, so he fits the 0.4 gap: nothing passes through the couch), his
//            legs slap down flat behind him and he slides on in under the couch's front edge, head first, arms out
//   f28-f40  the crane-and-pan (6 sub-frames, motion blur): START_CAMERA -> CAMERA (from the coffee table, past the couch's
//            right end at his open door). His sliding legs leave the frame by about f32; from there, out of sight (the
//            couch hides him from every lens on the move), he scoots on under the couch on the diagonal, picks up the
//            battery where it stopped rolling (S17's roll, carried on here), comes out behind the couch's right end,
//            un-squashes and crouches there, the battery in his left hand
//   f42      [pop-up] he springs up beside his door (a hop up and out to his spot, an overshoot of 0.3, settled by f46),
//            the battery held up high in his left hand, a little brandish; his grin decal never changes (no lip-sync)
//   f53      [toss] the wind-up (his left arm swings down and back, the body turns away) f53-f57.5; the underhand throw
//            f57.5-f63 (fastest mid-swing); the release on f62.7 onto lib TOSS (one ballistic flight to Milo's palm in
//            S16b); S18-end.png ON f63 (the battery 0.35 out of his hand); f63-f65 the follow-through, the battery off frame
// LIGHT: the stills' (the strip on its fingers off frame, the dusk spill, the bounce from the lens side), the spill and
//   bounce carried with the crane; levels on duskLevel(); exposure DUSK_EXPOSURE S18 -> S18-end on a log line along the
//   crane.
async function animated({ W, H, params, renderer }) {
  const sg = segOf(params, 'S18'), ID = 'S18';
  const scene = new THREE.Scene();
  const s = setupStateP3('S18', { beat: 'B15', t: 5.6 });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  const guest = makeGuest(scene, epTime(ID, 0));
  const props = apt.userData.props, [b0, b1] = props.batteries;
  b0.position.y += 0.075;   // (on the dead phone's corner, as S17 left it: out of both lenses)
  const G = TOSS.g;
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const SC = brody.scale.clone(), HIP = 2 * SC.y;   // the leg pivots (his hips) sit 2 rig units up
  const lerpA = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const qa = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  const hipOf = (q) => V(0, HIP, 0).applyQuaternion(q);
  // ---- the stills' two poses
  const headDir = V(0.15, -0.05, 1).normalize(), yawD = Math.atan2(headDir.x, headDir.z), pitchD = Math.asin(-headDir.y);
  const DIVE = { armR: [-Math.PI + 0.25, 0, -0.18], armL: [-Math.PI + 0.2, 0, 0.18], legR: [0.7, 0, -0.06], legL: [0.4, 0, 0.06], head: [-0.6, 0, 0] };
  const END = { armL: [-1.7, 0, -0.25], armR: [0.35, 0, -0.2], legR: [-0.25, 0, 0], legL: [0.2, 0, 0] };
  const QD = qa(Math.PI / 2 + pitchD, yawD, 0);
  const SUPER = { armR: [-Math.PI - 0.08, 0, -0.08], armL: [-Math.PI - 0.12, 0, 0.04] };   // mid-flight: arms out ahead
  // behind the couch: kneeling, bent low toward Milo's side, his shins flat on the floor behind him (hidden by the couch back)
  const KN = P(params, 'kneel', [-2.1, 1.35]), KNEEL = { yaw: KN[0], lean: KN[1], legR: [Math.PI / 2 - KN[1] + 0.05, 0, -0.04], legL: [Math.PI / 2 - KN[1], 0, 0.04], armR: [-0.1, 0, -0.1], armL: [-0.3, 0, -0.1] };
  const LEAN0 = 1.05, LEAN13 = 0.92;   // the crouch's and the charge's forward lean (low: his back to the lens, head down)
  // the take-off (rig angles at LEAN13): the back leg kicking out behind, the front foot planted, both arms swung forward
  const OFF = { legR: [1.15 - LEAN13, 0, -0.06], legL: [-0.35 - LEAN13, 0, 0.06], armR: [-1.25 - LEAN13, 0, -0.15], armL: [-1.45 - LEAN13, 0, 0.15] };
  const setLimbs = (L) => { for (const k of ['armR', 'armL', 'legR', 'legL']) if (L[k]) br[k].rotation.set(...L[k]); };
  brody.quaternion.copy(QD); brody.position.set(0, 0, 0); setLimbs(DIVE); br.head.rotation.set(...DIVE.head); brody.updateMatrixWorld(true);
  const HD = V(-2.3, 0.8, 1.5).sub(br.head.getWorldPosition(V())).add(hipOf(QD));   // S18.png's hip point (f24)
  const QEND = qa(0, -2.1, 0), HE = v3(BRODY_POPUP).add(hipOf(QEND));                // S18-end's (f63)
  const lane = V(Math.sin(yawD), 0, Math.cos(yawD));
  // ---- the run and the dive (u: along the lane, 0 at S18.png's hip)
  const t3 = F(3), t13 = F(13), t24 = F(24);
  const u0 = (P(params, 'zStart', -3.5) - HD.z) / lane.z;
  const VF = -u0 / ((t13 - t3) / 2 + (t24 - t13));          // the speed at the take-off (a steady push from rest)
  const u13 = u0 + VF * (t13 - t3) / 2;
  const uOf = (t) => t <= t3 ? u0 : t <= t13 ? u0 + 0.5 * (VF / (t13 - t3)) * (t - t3) ** 2 : u13 + VF * (t - t13);
  const laneAt = (u) => HD.clone().addScaledVector(lane, u);
  const SQ = 0.36 / (1.36 * SC.z);                          // the squash: his head (the thickest part, 1.5) -> 0.36
  // ---- the hidden crossing and the crouch behind the couch's right end, the pop-up
  const fHide = P(params, 'fHide', 34.8), tHide = F(fHide), CR = v3(P(params, 'CR', [4.3, 0, 7.8]));   // CR: the kneel spot (hidden by the couch back)
  const SIT = P(params, 'hide', [[0, 0], [2, 0.45], [3.5, 0.85], [4.6, 1]]).map(([a, b]) => [a + fHide, b]);
  const u32 = uOf(tHide), P32 = laneAt(u32), PB = v3(P(params, 'PB', [3.3, 0, 6.7]));   // under the couch on the diagonal, out behind it
  // ---- the toss (S18-end's battery on f63 = TOSS.A at TOSS.tA)
  const toss = ballistic(V(...TOSS.A), TOSS.tA, V(...TOSS.B), TOSS.tB, G);
  const tRel = F(62.7);
  const palm = () => br.armL.localToWorld(V(0, -2.0, 0));
  const grip = () => br.armL.localToWorld(V(0, -2.24, 0));   // the battery in his fist, its far half out past his knuckles
  const QB_END = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0.8, 1.1)), qArm = new THREE.Quaternion();
  // ---- S17's roll carried on: b1 slows to a stop under the couch (S17: T1 + u1 * s, s = d1 + v1 t - DEC t^2 / 2 from S17 f33)
  const axE = V(-Math.cos(3.6), 0, Math.sin(3.6)), u1 = V(-axE.z, 0, axE.x), T1 = V(1.341, 0.075, 0.069);
  const b1Roll = (tt) => { const T = Math.min(tt + F(18), 2.4 / 1.8); return T1.clone().addScaledVector(u1, 0.94 + 2.4 * T - 0.9 * T * T); };
  const tGrab = F(35.5);
  // ---- the lens
  const camS = { pos: v3(START_CAMERA.pos), look: v3(START_CAMERA.target), fov: START_CAMERA.fov }, camE = { pos: v3(CAMERA.pos), look: v3(CAMERA.target), fov: CAMERA.fov };
  const camera = mkCam(W, H, camS.pos, camS.look, camS.fov);
  const craneK = (f) => EASE.inOut(clamp01(remap(f, 28, 40)));
  const look = V(), focus = V();
  // ---- ground solves
  const box = new THREE.Box3(), tmpB = new THREE.Box3();
  const meshesOf = (root, skip) => { const out = []; root.traverse((o) => { if (o.isMesh && !isRib(o) && o.name !== 'FACE' && !(skip && skip(o))) out.push(o); }); return out; };
  const underArm = (o) => { for (let p = o; p; p = p.parent) if (p === br.armL || p === br.armR) return true; return false; };
  const bodyMeshes = meshesOf(brody, underArm), allMeshes = meshesOf(brody), armMeshes = allMeshes.filter(underArm);
  const coreMeshes = allMeshes.filter((o) => { for (let p = o; p; p = p.parent) if (p === br.head || p === br.torso) return true; return false; });
  const lowY = (ms) => { let y = Infinity; for (const m of ms) { tmpB.setFromObject(m, true); y = Math.min(y, tmpB.min.y); } return y; };
  const legTip = () => { let y = Infinity; for (const l of [br.legL, br.legR]) for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) y = Math.min(y, l.localToWorld(V(sx, -2, sz)).y); return y; };
  const place = (Hp, Q) => { brody.quaternion.copy(Q); brody.position.copy(Hp).sub(hipOf(Q)); brody.updateMatrixWorld(true); };
  let squash = 1, phase = '';
  function poseBrody(tt) {
    const f = tt * FPS;
    let Q, L, head = [0, 0, 0];
    squash = 1; brody.scale.copy(SC);
    if (f < 13) {   // the crouch, the push-off, two strides; his leading leg tip on the floor, a bound between strides
      phase = 'run';
      const run = EASE.inOut(clamp01(remap(f, 3, 5.5)));
      const ph = 2 * Math.PI * 3.0 * Math.max(0, tt - t3);
      const sw = Math.sin(ph) * run, coil = f < 3 ? 0.07 * EASE.inOut(clamp01(remap(f, 0, 3))) : 0;
      const lean = lerp(LEAN0 + coil, LEAN13, EASE.inOut(clamp01(remap(f, 2.5, 9))));
      Q = qa(lean, yawD, 0);
      // (limb angles: the world angle from straight down minus the lean = the rig's rotation; a low charging run)
      const wide = 0.1 * EASE.inOut(clamp01(remap(f, 0, 3)));   // the coil: his stance sinks wider before the push
      const crouch = { legR: [-0.75 - wide - lean, 0, -0.06], legL: [0.7 + wide - lean, 0, 0.06], armR: [-0.55 - lean, 0, -0.12], armL: [0.55 - lean, 0, 0.0] };   // (his left arm back: clear of the table's end)
      const runL = { legR: [-0.75 * sw - 0.05 - lean, 0, -0.06], legL: [0.75 * sw - 0.05 - lean, 0, 0.06], armR: [0.8 * sw - 0.5 * lean, 0, -0.15], armL: [0.55 - 0.65 * sw - lean, 0, 0.0] };   // (his left arm never forward over the table's end)
      const kOff = EASE.inOut(clamp01(remap(f, 10, 13)));   // the last stride into the take-off pose
      L = {}; for (const k of Object.keys(crouch)) L[k] = lerpA(lerpA(crouch[k], runL[k], run), OFF[k], kOff);
      head = [lerp(-0.75, -0.6, run), 0, 0];   // (chin up: eyes on the gap)
      setLimbs(L); br.head.rotation.set(...head);
      const Hp = laneAt(uOf(tt)); Hp.y = 2; place(Hp, Q);
      const lift = 0.16 * Math.abs(Math.sin(ph)) * run;
      Hp.y = 2 - legTip() + lift; place(Hp, Q);
    } else if (tt < t24 + F(0.01)) {   // the take-off and the flight
      phase = 'fly';
      const k = EASE.inOut(clamp01(remap(f, 13, 19))), kl = EASE.inOut(clamp01(remap(f, 13, 21)));
      Q = qa(lerp(LEAN13, Math.PI / 2 + pitchD, k), yawD, 0);
      L = { legR: lerpA(OFF.legR, DIVE.legR, kl), legL: lerpA(OFF.legL, DIVE.legL, kl),
        armR: eased([[13, OFF.armR], [19, SUPER.armR], [24, DIVE.armR]], tt), armL: eased([[13, OFF.armL], [19, SUPER.armL], [24, DIVE.armL]], tt) };
      head = lerpA([-0.6, 0, 0], DIVE.head, k);
      setLimbs(L); br.head.rotation.set(...head);
      const Hp = laneAt(uOf(tt)); Hp.y = yFly(tt); place(Hp, Q);
    } else if (tt < tHide) {   // the thump, the squash, the slide in under the couch
      phase = 'slide';
      const kc = EASE.out(clamp01(remap(f, 24.4, 26.5))), kl = EASE.inOut(clamp01(remap(f, 24.6, 27.2)));
      Q = qa(Math.PI / 2 + pitchD * (1 - kc), yawD, 0);
      L = { armR: lerpA(DIVE.armR, [-Math.PI + 0.03, 0, -0.14], kc), armL: lerpA(DIVE.armL, [-Math.PI + 0.03, 0, 0.14], kc),
        legR: lerpA(DIVE.legR, [0.04, 0, -0.04], kl), legL: lerpA(DIVE.legL, [0.03, 0, 0.04], kl) };
      head = lerpA(DIVE.head, [0.05, 0, 0], kc);
      squash = lerp(1, SQ, EASE.inOut(clamp01(remap(f, 24.3, 26.5))));
      setLimbs(L); br.head.rotation.set(...head); brody.scale.set(SC.x, SC.y, SC.z * squash);
      const Hp = laneAt(uOf(tt)); Hp.y = 3; place(Hp, Q);
      const yG = Hp.y - lowY(f > 26.5 ? allMeshes : bodyMeshes);
      Hp.y = Math.max(yFly(tt), yG); place(Hp, Q);
    } else if (f < 40) {   // hidden: on under the couch (the diagonal), out behind its right end, up into a crouch
      phase = 'hidden';
      const k = clamp01(spline(SIT, tt));
      const yawP = lerp(Math.atan2(PB.x - P32.x, PB.z - P32.z), Math.PI / 2, EASE.inOut(clamp01(remap(f, fHide + 2.5, fHide + 4.6))));
      const Hp = k < 1 ? P32.clone().lerp(PB, k) : PB.clone();
      const ku = EASE.inOut(clamp01(remap(f, 38.6, 40)));
      Hp.lerp(CR, ku);
      const flat = qa(Math.PI / 2, lerp(yawD, yawP, EASE.inOut(clamp01(remap(f, fHide, fHide + 2)))), 0);
      Q = flat.slerp(qa(KNEEL.lean, KNEEL.yaw, 0), ku);
      L = { armR: lerpA([-Math.PI + 0.03, 0, -0.14], KNEEL.armR, ku), armL: lerpA([-Math.PI + 0.03, 0, 0.14], KNEEL.armL, ku),
        legR: lerpA([0.04, 0, -0.04], KNEEL.legR, ku), legL: lerpA([0.03, 0, 0.04], KNEEL.legL, ku) };
      head = lerpA([0.05, 0, 0], [-0.7, 0, 0], ku);
      squash = lerp(SQ, 1, EASE.inOut(clamp01(remap(f, 38.4, 39.6))));
      setLimbs(L); br.head.rotation.set(...head); brody.scale.set(SC.x, SC.y, SC.z * squash);
      Hp.y = 3; place(Hp, Q);
      Hp.y = 3 - lowY(allMeshes); place(Hp, Q);
    } else {   // the crouch, the pop-up, the brandish, the toss
      phase = 'up';
      const kr = EASE.inOut(clamp01(remap(f, 40.6, 43)));
      // the hop: from the crouch up and out to his spot, an overshoot over it (f43), down by f44.5, a dip, settled f46.5
      const yK = spline([[40, 0], [41, 0.05], [42, 0.7], [43, 1.3], [44.5, 1], [45.3, 0.94], [46.5, 1]], tt);
      const wind = spline([[52, 0], [53, 0], [57.5, 1], [62, 0], [63, 0], [66, -0.12]], tt);
      Q = qa(lerp(KNEEL.lean, 0, kr) + 0.12 * Math.max(0, wind) - 0.05 * EASE.out(clamp01(remap(f, 63, 66))), lerp(KNEEL.yaw, -2.1, kr) + 0.3 * wind, 0);
      const shake = 0.13 * Math.sin(2 * Math.PI * 4 * (tt - F(44))) * bumpK(f, 44, 50.5);
      const TAU = 2 * Math.PI;   // (up and over from behind as he rises; the wind-up back down behind him, the underhand throw)
      const aL = spline([[40, KNEEL.armL[0]], [42.2, TAU - 2.9], [46, TAU - 2.75], [53, TAU - 2.75], [57.5, 0.95], [61, -0.9], [63, END.armL[0]], [66, -2.0]], tt) + shake;
      L = { armL: [aL, 0, lerp(-0.15, END.armL[2], clamp01(remap(f, 53, 62)))], armR: lerpA(KNEEL.armR, END.armR, kr),
        legR: lerpA(KNEEL.legR, END.legR, kr), legL: lerpA(KNEEL.legL, END.legL, kr) };
      if (f > 53) { const dip = 0.25 * Math.max(0, wind); L.legR = [END.legR[0] - dip, 0, 0]; L.legL = [END.legL[0] - dip * 0.6, 0, 0]; }
      setLimbs(L);
      const Hc = CR.clone(); Hc.y = 0;
      const Hp = Hc.lerp(V(HE.x, 0, HE.z), EASE.inOut(clamp01(remap(f, 40.8, 43.5))));
      Hp.y = 3; place(Hp, Q);
      Hp.y = yK <= 1 ? lerp(yCrouch, HE.y, yK) : HE.y + (yK - 1) * 1.0; place(Hp, Q);   // standing: S18-end's height
      if (f < 46.5) { const lo = Math.min(legTip() + 0.07, lowY(coreMeshes), lowY(armMeshes)); if (lo < 0) { Hp.y -= lo; place(Hp, Q); } }   // (his legs never in the floor)
      const bh = br.head.getWorldPosition(V());
      faceDir(brody, V(-8.6, 4.8, 3.0).sub(bh).normalize().lerp(camE.pos.clone().sub(bh).normalize(), 0.35));
      const kk = EASE.inOut(clamp01(remap(f, 40.5, 42.5)));
      if (kk < 1) { const r = br.head.rotation; br.head.rotation.set(lerp(-0.7, r.x, kk), r.y * kk, 0); }
      brody.updateMatrixWorld(true);
      return;
    }
  }
  const bumpK = (f, a, b) => { const k = remap(f, a, b); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
  // the run's take-off height and the flight (one arc through S18.png's hip on f24)
  poseBrody(t13 - 1e-4); const y13 = brody.localToWorld(V(0, 2, 0)).y;
  const vy13 = (HD.y - y13 + 0.5 * G * (t24 - t13) ** 2) / (t24 - t13);
  function yFly(t) { return y13 + vy13 * (t - t13) - 0.5 * G * (t - t13) ** 2; }
  // the crouch height behind the couch (the leg tips on the floor)
  let yCrouch = 0;
  { poseBrody(F(39.999)); yCrouch = brody.localToWorld(V(0, 2, 0)).y; }
  function poseBattery(tt) {
    const f = tt * FPS;
    if (tt < tGrab) { b1.visible = true; b1.position.copy(b1Roll(tt)); b1.rotation.set(0, Math.atan2(u1.x, u1.z), Math.PI / 2); b1.updateMatrixWorld(true); return; }
    if (tt < tRel) {
      const k = EASE.inOut(clamp01(remap(f, 61.8, 62.7)));
      b1.position.copy(grip()).lerp(toss.at(epTime(ID, tRel)), k);
      br.armL.getWorldQuaternion(qArm); b1.quaternion.copy(qArm).slerp(QB_END, k); b1.updateMatrixWorld(true);
    } else {
      const ep = epTime(ID, tt);
      b1.position.copy(toss.at(ep));
      b1.rotation.set(0.4 + 22 * (ep - TOSS.tA), 0.8, 1.1); b1.updateMatrixWorld(true);
    }
  }
  function setState(tt) {
    const f = tt * FPS;
    poseGuest(guest, epTime(ID, tt));
    poseBrody(tt);
    poseBattery(tt);
    const k = craneK(f);
    camera.position.copy(camS.pos).lerp(camE.pos, k);
    look.copy(camS.look).lerp(camE.look, k);
    camera.fov = lerp(camS.fov, camE.fov, k); camera.updateProjectionMatrix();
    camera.lookAt(look); camera.updateMatrixWorld(true);
    // the spill and bounce: the stills' at the two ends, aimed at him (the dive's body-to-head point, then his head)
    const bh = br.head.getWorldPosition(V()), bb = br.body.getWorldPosition(V());
    const fS = HD.clone().sub(hipOf(QD)).lerp(V(-2.3, 0.8, 1.5), 0.7), fE = v3(BRODY_POPUP).add(V(0, (4.08 + 0.575) * SC.y, 0));   // (the stills' aims, fixed: no wobble)
    focus.copy(fS).lerp(fE, k);
    spill.position.set(...lerpA([-1.0, 8.5, -1.0], [-5.5, 8.0, 2.0], k)); spill.target.position.copy(focus); spill.target.updateMatrixWorld();
    bounce.position.copy(camera.position).add(V(0.6, 2.2, 0.4)); bounce.target.position.copy(focus); bounce.target.updateMatrixWorld();
  }
  // ---- light
  const tip = guestFingertip(guest, 'L', 1);
  const lv0 = duskLevel(beatTime(ID, 0));
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: s.stripW, slide: s.stripSlide, from: STRIP_FROM, intensity: 200, level: lv0 });
  const spill = new THREE.SpotLight(0xffa070, 45 * lv0 / 0.55, 0, 0.5, 0.85, 1.2); scene.add(spill, spill.target);
  const bounce = new THREE.SpotLight(0xc8a08a, 14 * lv0 / 0.55, 0, 0.45, 0.9, 1.2); scene.add(bounce, bounce.target);
  light.finish();
  setState(0);
  function perFrame(t, rnd) {
    const f = t * FPS, lv = duskLevel(beatTime(ID, t)), lk = lv / 0.55, k = craneK(f);
    light.fill.intensity = 0.3 * lv; spill.intensity = lerp(45, 40, k) * lk; bounce.intensity = 14 * lk;
    rnd.toneMappingExposure = logLerp(DUSK_EXPOSURE.S18, DUSK_EXPOSURE['S18-end'], k);
  }
  const subs = subsF([[0, 2, 2], [3, 12, 6], [13, 23, 6], [24, 27, 6], [28, 40, 10], [41, 44, 12], [45, 46, 6], [47, 52, 2], [53, 65, 6]], 2);   // 10 on the crane, 12 on the pop-up: no stepped ghosts
  if (params.report) {
    const rows = [], px = (p) => { const q = pixels(camera, W, H, { p }).p; return [Math.round(q[0] * 1080 / W), Math.round(q[1] * 1080 / W)]; };
    const count = maskCounter(renderer, scene, 108, 192);
    const partOf = (m) => { for (let o = m; o; o = o.parent) for (const k of ['head', 'armL', 'armR', 'legL', 'legR', 'torso']) if (o === br[k]) return k; return 'body'; };
    const pen = (rbs) => { let d = 0, who = ''; for (const m of allMeshes) { const pos = m.geometry.attributes.position, v = V();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); m.localToWorld(v); for (const rb of rbs) { const sd = sdRB(v, rb); if (-sd > d) { d = -sd; who = partOf(m) + '@' + v.toArray().map((x) => x.toFixed(2)).join(','); } } } }
      return [+d.toFixed(2), who]; };
    for (let f = 0; f < sg.frames; f++) {
      setState(F(f));
      const lo = lowY(allMeshes);
      const parts = f >= 36 && f <= 43 && f !== 42 ? { hd: br.head.getWorldPosition(V()).toArray().map((x) => +x.toFixed(2)), cam: camera.position.toArray().map((x) => +x.toFixed(2)), k: +craneK(f).toFixed(3) } : undefined;
      const parts0 = f >= 36 && f <= 43 ? Object.fromEntries(['head', 'armL', 'armR', 'legL', 'legR', 'torso'].map((k) => [k, count(camera, [br[k]])])) : undefined;
      rows.push({ f, parts, parts0, ph: phase, head: px(br.head.getWorldPosition(V())), minY: +lo.toFixed(2), sq: +squash.toFixed(2), hip: brody.localToWorld(V(0, 2, 0)).toArray().map((x) => +x.toFixed(2)),
        couch: pen(COUCH_RB), table: pen(TABLE_RB), vis: count(camera, [brody]), bat: count(camera, [b1]), batPx: px(b1.position), aL: +br.armL.rotation.x.toFixed(2) });
    }
    console.error('REPORT ' + JSON.stringify({ seg: ID, HD: HD.toArray().map((x) => +x.toFixed(2)), HE: HE.toArray().map((x) => +x.toFixed(2)), u0: +u0.toFixed(2), VF: +VF.toFixed(2), y13: +y13.toFixed(2), vy13: +vy13.toFixed(2),
      apexF: +((t13 + vy13 / G) * FPS).toFixed(1), yCrouch: +yCrouch.toFixed(2), relGap: (setState(tRel - 1e-4), +palm().distanceTo(toss.at(epTime(ID, tRel))).toFixed(3)), rows }));
    setState(0);
  }
  return animBake(renderer, scene, camera, W, H, { focus: () => focus, aperture: 0.0005, exposure: DUSK_EXPOSURE.S18,
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 }, setState, subs, perFrame });
}
