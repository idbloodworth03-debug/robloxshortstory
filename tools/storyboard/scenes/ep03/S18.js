// S18 (Part 3, B15 4.80-7.00 s, the fourth of the seven wordless action segments): Brody's dive. A local three.js
// storyboard mockup (not AI output, not a final frame). (Story v3: the animated clip runs B15 5.6667-7.7, its stills on
// local L15 and L51; the still-mode times below are the v2 storyboard's. See step 4.)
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
// edit/timeline.json S18 (story v3): episode f1772-f1832 (61 frames), B15 5.6667-7.7. Local three.js toy-figure
// animation (not AI output). Still mode above is untouched; the stills' staging, lenses, lights and props are rebuilt here.
// (v2 was f1541-f1606, 66 frames, with a run-up: v3 cuts in on the take-off stride, the dive is quicker, the toss is on
// 'Catch!'. The limbs keep v2's moves on a time-warp to v2's frames; the dive's path is re-solved in v3 time.)
// THE MONSTER: off frame (frozen in Milo's doorway): poseGuest(guest, 1772 / 30 + t) every sub-frame.
// ANIMATION PLAN (local frames, 30 fps):
//   L0       the start lens (START_CAMERA's aim from 1.4 higher, 0.5 further back: high, behind him): Brody low in his
//            last stride, charging the dark gap under the couch's front edge (the battery rolled under it in S17)
//   L1       [dive] the take-off (the sandal slap): flat out, arms swinging up past his head, chin up, sandals kicking
//            up behind; one ballistic arc (the dive's own gravity GD, a low hard launch) down to the floor
//   L5.4     the floor contact (the thump, before 'I' at L7.5): his hands touch down first, short of the couch's lip, and
//            he flattens in 1.2 frames (a cartoon squash of his thickness to 0.36, so he fits the 0.4 gap: nothing passes
//            through the couch or the table; the lane runs 0.35 left of v2's, yawed off the table's end, arms tucked in),
//            his legs slap down flat and he slides on in under the couch's front edge, head first, arms out, slowing
//   L7       [got-it] 'I got it!' (voice only, no lip-sync) as he slides in; S18.png ON L15 (head and arms under the
//            couch, his legs and sandals sticking out behind)
//   L16-L28  the crane-and-pan (10 sub-frames, motion blur): START_CAMERA -> CAMERA (from the coffee table, past the couch's
//            right end at his open door). From L22.8, out of sight (the couch hides him from every lens on the move), he
//            scoots on under the couch on the diagonal, picks up the battery where S17's roll stopped, comes out behind
//            the couch's right end, un-squashes and crouches there, the battery in his left hand
//   L30      [pop-up] he springs up beside his door (a hop up and out to his spot, an overshoot, settled by L34.5),
//            the battery held up high in his left hand, a little brandish (L32-L35.5); his grin decal never changes
//   L43.1    [toss] the wind-up (his left arm swings down and back, the body turns away) L35.5-L39; the underhand throw
//            L39-L43.1, slowing into the release ON L43.1 ('Catch!') with the arm on its way up (high enough to clear the
//            couch back), onto lib TOSS (A: 0.35 out of his hand; one ballistic lob to Milo's palm in S16b; in this lens
//            on L43-L44, then out right); the follow-through to L46 (the arm also swinging 0.2 out to his side, so its
//            flat hand end never mirrors the spill into the lens), then his arm stays flung out after it (S18-end.png
//            ON L51) and slowly lowers to the cut
// LIGHT: the stills' (the strip on its fingers off frame, the dusk spill, the bounce from the lens side), the spill and
//   bounce carried with the crane; levels on duskLevel(); exposure DUSK_EXPOSURE S18 -> S18-end on a log line along the
//   crane.
// v3 FIX: the dive lens's pitch (degrees down, C1 allows 1.5-3.5 to clear the caption band) and the dive's light lift:
// the raised v3 start lens put the bounce (it rides 2.2 above the lens) further from him, so the dive went ~30% darker
// than v2's (mean luma 13.7 vs 19.7 at 360x640): DIVE_LIGHT scales the spill and the bounce on the start lens, easing
// back to 1 with the crane (craneK), so the pop-up end (and its L50-L54 hand-flare fix) is unchanged.
const DIVE_PITCH = 3.5, DIVE_LIGHT = 1.5;
function pitchDown(pos, look, deg) {
  if (!deg) return look;
  const d = look.clone().sub(pos), right = new THREE.Vector3().crossVectors(d, V(0, 1, 0)).normalize();
  return pos.clone().add(d.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(right, -deg * Math.PI / 180)));
}
async function animated({ W, H, params, renderer }) {
  const sg = segOf(params, 'S18'), ID = 'S18';
  const scene = new THREE.Scene();
  const s = setupStateP3('S18', { beat: 'B15', t: 5.6 });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  const guest = makeGuest(scene, epTime(ID, 0));
  const props = apt.userData.props, [b0, b1] = props.batteries;
  b0.position.y += 0.075;   // (on the dead phone's corner, as S17 left it: out of both lenses)
  const G = TOSS.g, GD = P(params, 'gd', 80);   // GD: the dive's flight (a low, hard launch: 4.4 frames in the air)
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const SC = brody.scale.clone(), HIP = 2 * SC.y;   // the leg pivots (his hips) sit 2 rig units up
  const lerpA = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const qa = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  const hipOf = (q) => V(0, HIP, 0).applyQuaternion(q);
  // ---- story v3 (local frames) and the warp to v2's frames (the limbs keep v2's moves)
  const K = { off: 1, con: 5.4, still: 15, hide: 22.8, up: 28, popup: 30, rel: 43.1, end: 51 };
  const lin = (keys, x) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], remap(x, keys[i - 1][0], keys[i][0])); return keys[keys.length - 1][1]; };
  const WARP_FLY = [[0, 12], [1, 13], [5.4, 24.4]], WARP_SLIDE = [[5.4, 24.4], [6.6, 26.5], [7.6, 27.2], [22.8, 34.8]];   // (the squash on the thump in 1.2 frames)
  // (the up phase: the hop as v2, the brandish's hold squeezed, the wind-up L35.5-L39, the throw L39-L43.1, then on)
  const WARP_UP = [[26, 38], [28, 40], [30, 42], [34.5, 46.5], [35.5, 52.5], [39, 57.5], [43.1, 62.7], [46, 66], [60, 80], [62, 82]];
  const fvOf = (tt) => { const f = tt * FPS; return f < K.con ? lin(WARP_FLY, f) : f < K.hide ? lin(WARP_SLIDE, f) : f < K.up ? f + 12 : spline(WARP_UP, tt); };
  // ---- the stills' two poses
  // (v3: the lane yawed off the table's left end and moved 0.3 left, the arms tucked in a little in the air and the slide:
  // v2's left hand swept through the table's corner and leg)
  const headDir = V(0.15, -0.05, 1).normalize(), yawD = P(params, 'yaw', -0.06), pitchD = Math.asin(-headDir.y);
  const TUCK = P(params, 'tuck', 0.55), tucked = (L, k) => { if (L.armL) L.armL = [L.armL[0], L.armL[1], L.armL[2] - TUCK * k]; if (L.armR) L.armR = [L.armR[0], L.armR[1], L.armR[2] + TUCK * k]; return L; };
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
  const HD = V(-2.3, 0.8, 1.5).sub(br.head.getWorldPosition(V())).add(hipOf(QD)).add(V(P(params, 'laneDX', -0.35), 0, 0));   // v2 S18.png's hip point, moved (the lane's origin)
  const QEND = qa(0, -2.1, 0), HE = v3(BRODY_POPUP).add(hipOf(QEND));                // S18-end's
  const lane = V(Math.sin(yawD), 0, Math.cos(yawD));
  // ---- the dive's path in v3 time (u along the lane): the stride at VF into the take-off (L1), the flight to the floor
  // contact (L5.4: his head and hands short of the couch's lip), then a slide slowing (AS) to the hidden point (L22.8)
  const t1 = F(K.off), tCon = F(K.con), tHide = F(K.hide);
  const uOff = P(params, 'uOff', -2.77), uCon = P(params, 'uCon', -1.8), uHide = P(params, 'uHide', 1.53);
  const VF = (uCon - uOff) / (tCon - t1), TS = tHide - tCon, AS = 2 * (VF * TS - (uHide - uCon)) / (TS * TS);
  const uOf = (t) => (t < tCon ? uOff + VF * (t - t1) : uCon + VF * (t - tCon) - 0.5 * AS * (t - tCon) ** 2);
  const laneAt = (u) => HD.clone().addScaledVector(lane, u);
  const SQ = 0.36 / (1.36 * SC.z);                          // the squash: his head (the thickest part, 1.5) -> 0.36
  // ---- the hidden crossing (v2's, on v2's frames) and the crouch behind the couch's right end, the pop-up
  const fHide2 = 34.8, CR = v3(P(params, 'CR', [4.3, 0, 7.8]));   // CR: the kneel spot (hidden by the couch back)
  const SIT = P(params, 'hide', [[0, 0], [2, 0.45], [3.5, 0.85], [4.6, 1]]).map(([a, b]) => [a + fHide2, b]);
  const P32 = laneAt(uOf(tHide)), PB = v3(P(params, 'PB', [3.3, 0, 6.7]));   // under the couch on the diagonal, out behind it
  // ---- the toss (the battery 0.35 out of his hand on the release = TOSS.A at TOSS.tA)
  const toss = ballistic(V(...TOSS.A), TOSS.tA, V(...TOSS.B), TOSS.tB, G);
  const tRel = F(K.rel);
  const palm = () => br.armL.localToWorld(V(0, -2.0, 0));
  const grip = () => br.armL.localToWorld(V(0, -2.24, 0));   // the battery in his fist, its far half out past his knuckles
  const QB_END = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0.8, 1.1)), qArm = new THREE.Quaternion();
  // ---- S17's roll carried on (S17 v3's report: T1 (1.138, -0.342), d 1.399, the floor landing on S17 L24 = this shot's
  // L-24 with 0.6 of v 2.771, DEC 1.3): b1 slows to a stop under the couch, 0.27 in from its lip
  const axE = V(-Math.cos(3.6), 0, Math.sin(3.6)), u1 = V(-axE.z, 0, axE.x), T1 = V(1.138, 0.075, -0.342), VB = 2.771 * 0.6, DB = 1.3;
  const b1Roll = (tt) => { const T = Math.min(tt + F(24), VB / DB); return T1.clone().addScaledVector(u1, 1.399 + VB * T - 0.5 * DB * T * T); };
  const tGrab = F(23.5);
  // ---- the lens
  // (v3: the start lens 1.4 higher and 0.5 further back than the still's START_CAMERA, so his take-off, now closer to the
  // lens, does not fill the frame)
  // (v3 FIX, VIDEO_RULES F1/C1: the start lens pitched DIVE_PITCH degrees down about its own right axis, C1's caption-
  // clearing pitch, so his beanie and reaching hands ride up out of the caption band (y 1150-1270) under 'I got it!')
  const startPos = v3(P(params, 'startPos', [-1.4, 8.4, -4.0]));
  const startLook = params.startLook ? v3(params.startLook) : pitchDown(startPos, v3(START_CAMERA.target), P(params, 'divePitch', DIVE_PITCH));
  const camS = { pos: startPos, look: startLook, fov: P(params, 'startFov', START_CAMERA.fov) }, camE = { pos: v3(CAMERA.pos), look: v3(CAMERA.target), fov: CAMERA.fov };
  const camera = mkCam(W, H, camS.pos, camS.look, camS.fov);
  const craneK = (f) => EASE.inOut(clamp01(remap(f, 16, 28)));
  const look = V(), focus = V();
  // ---- ground solves
  const tmpB = new THREE.Box3();
  const meshesOf = (root, skip) => { const out = []; root.traverse((o) => { if (o.isMesh && !isRib(o) && o.name !== 'FACE' && !(skip && skip(o))) out.push(o); }); return out; };
  const underArm = (o) => { for (let p = o; p; p = p.parent) if (p === br.armL || p === br.armR) return true; return false; };
  const bodyMeshes = meshesOf(brody, underArm), allMeshes = meshesOf(brody), armMeshes = allMeshes.filter(underArm);
  const legMeshes = allMeshes.filter((o) => { for (let p = o; p; p = p.parent) if (p === br.legL || p === br.legR) return true; return false; });
  const coreMeshes = allMeshes.filter((o) => { for (let p = o; p; p = p.parent) if (p === br.head || p === br.torso) return true; return false; });
  const lowY = (ms) => { let y = Infinity; for (const m of ms) { tmpB.setFromObject(m, true); y = Math.min(y, tmpB.min.y); } return y; };
  const legTip = () => { let y = Infinity; for (const l of [br.legL, br.legR]) for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) y = Math.min(y, l.localToWorld(V(sx, -2, sz)).y); return y; };
  const place = (Hp, Q) => { brody.quaternion.copy(Q); brody.position.copy(Hp).sub(hipOf(Q)); brody.updateMatrixWorld(true); };
  let squash = 1, phase = '', yFly = () => -Infinity;
  function poseBrody(tt) {
    const f = tt * FPS, fv = fvOf(tt), tv = fv / FPS;   // f: v3's frame; fv / tv: v2's (the limbs' moves)
    let Q, L, head = [0, 0, 0];
    squash = 1; brody.scale.copy(SC);
    if (f < K.off) {   // the last stride (v2 f12-f13): his front sandal on the floor
      phase = 'run';
      const run = EASE.inOut(clamp01(remap(fv, 3, 5.5)));
      const ph = 2 * Math.PI * 3.0 * Math.max(0, tv - F(3));
      const sw = Math.sin(ph) * run;
      const lean = lerp(LEAN0, LEAN13, EASE.inOut(clamp01(remap(fv, 2.5, 9))));
      Q = qa(lean, yawD, 0);
      const runL = { legR: [-0.75 * sw - 0.05 - lean, 0, -0.06], legL: [0.75 * sw - 0.05 - lean, 0, 0.06], armR: [0.8 * sw - 0.5 * lean, 0, -0.15], armL: [0.55 - 0.65 * sw - lean, 0, 0.0] };
      const kOff = EASE.inOut(clamp01(remap(fv, 10, 13)));   // the last stride into the take-off pose
      L = {}; for (const k of Object.keys(runL)) L[k] = lerpA(runL[k], OFF[k], kOff);
      head = [-0.6, 0, 0];   // (chin up: eyes on the gap)
      setLimbs(L); br.head.rotation.set(...head);
      const Hp = laneAt(uOf(tt)); Hp.y = 2; place(Hp, Q);
      Hp.y = 2 - lowY(legMeshes) + 0.16 * Math.abs(Math.sin(ph)) * run; place(Hp, Q);   // (the sandal soles on the floor)
    } else if (f < K.con) {   // the take-off and the flight
      phase = 'fly';
      const k = EASE.inOut(clamp01(remap(fv, 13, 19))), kl = EASE.out(clamp01(remap(fv, 13, P(params, 'legTuck', 17.5))));   // (v3: the legs swing up behind faster: off the floor)
      Q = qa(lerp(LEAN13, Math.PI / 2 + pitchD, k), yawD, 0);
      L = { legR: lerpA(OFF.legR, DIVE.legR, kl), legL: lerpA(OFF.legL, DIVE.legL, kl),
        armR: eased([[13, OFF.armR], [19, SUPER.armR], [24, DIVE.armR]], tv), armL: eased([[13, OFF.armL], [19, SUPER.armL], [24, DIVE.armL]], tv) };
      tucked(L, EASE.inOut(clamp01(remap(fv, 13, 17))));
      head = lerpA([-0.6, 0, 0], DIVE.head, k);
      setLimbs(L); br.head.rotation.set(...head);
      const Hp = laneAt(uOf(tt)); Hp.y = 3; place(Hp, Q);
      const yG = Hp.y - lowY(allMeshes);
      Hp.y = Math.max(yFly(tt), yG); place(Hp, Q);   // (nothing below the floor: the hands touch down first)
    } else if (f < K.hide) {   // the thump, the squash, the slide in under the couch
      phase = 'slide';
      const kc = EASE.out(clamp01(remap(fv, 24.4, 26.5))), kl = EASE.inOut(clamp01(remap(fv, 24.6, 27.2)));
      Q = qa(Math.PI / 2 + pitchD * (1 - kc), yawD, 0);
      L = { armR: lerpA(DIVE.armR, [-Math.PI + 0.03, 0, -0.14], kc), armL: lerpA(DIVE.armL, [-Math.PI + 0.03, 0, 0.14], kc),
        legR: lerpA(DIVE.legR, [0.04, 0, -0.04], kl), legL: lerpA(DIVE.legL, [0.03, 0, 0.04], kl) };
      tucked(L, 1);
      head = lerpA(DIVE.head, [0.05, 0, 0], kc);
      squash = lerp(1, SQ, EASE.inOut(clamp01(remap(fv, 24.3, 26.5))));
      setLimbs(L); br.head.rotation.set(...head); brody.scale.set(SC.x, SC.y, SC.z * squash);
      const Hp = laneAt(uOf(tt)); Hp.y = 3; place(Hp, Q);
      const yG = Hp.y - lowY(allMeshes);
      Hp.y = Math.max(yFly(tt), yG); place(Hp, Q);
    } else if (f < K.up) {   // hidden: on under the couch (the diagonal), out behind its right end, up into a crouch
      phase = 'hidden';
      const k = clamp01(spline(SIT, tv));
      const yawP = lerp(Math.atan2(PB.x - P32.x, PB.z - P32.z), Math.PI / 2, EASE.inOut(clamp01(remap(fv, fHide2 + 2.5, fHide2 + 4.6))));
      const Hp = k < 1 ? P32.clone().lerp(PB, k) : PB.clone();
      const ku = EASE.inOut(clamp01(remap(fv, 38.6, 40)));
      Hp.lerp(CR, ku);
      const flat = qa(Math.PI / 2, lerp(yawD, yawP, EASE.inOut(clamp01(remap(fv, fHide2, fHide2 + 2)))), 0);
      Q = flat.slerp(qa(KNEEL.lean, KNEEL.yaw, 0), ku);
      L = { armR: lerpA([-Math.PI + 0.03, 0, -0.14], KNEEL.armR, ku), armL: lerpA([-Math.PI + 0.03, 0, 0.14], KNEEL.armL, ku),
        legR: lerpA([0.04, 0, -0.04], KNEEL.legR, ku), legL: lerpA([0.03, 0, 0.04], KNEEL.legL, ku) };
      tucked(L, 1 - ku);
      head = lerpA([0.05, 0, 0], [-0.7, 0, 0], ku);
      squash = lerp(SQ, 1, EASE.inOut(clamp01(remap(fv, 38.4, 39.6))));
      setLimbs(L); br.head.rotation.set(...head); brody.scale.set(SC.x, SC.y, SC.z * squash);
      Hp.y = 3; place(Hp, Q);
      Hp.y = 3 - lowY(allMeshes); place(Hp, Q);
    } else {   // the crouch, the pop-up, the brandish, the toss, the follow-through held (v2's moves on WARP_UP)
      phase = 'up';
      const kr = EASE.inOut(clamp01(remap(fv, 40.6, 43)));
      // the hop: from the crouch up and out to his spot, an overshoot over it (L31), down by L32.5, a dip, settled L34.5
      const yK = spline([[40, 0], [41, 0.05], [42, 0.7], [43, 1.3], [44.5, 1], [45.3, 0.94], [46.5, 1]], tv);
      const wind = spline([[52, 0], [53, 0], [57.5, 1], [62, 0], [63, 0], [66, -0.12], [72, -0.04], [80, 0]], tv);
      const follow = spline([[62.7, 0], [66, -0.05], [72, -0.03], [80, -0.01]], tv);
      Q = qa(lerp(KNEEL.lean, 0, kr) + 0.12 * Math.max(0, wind) + follow, lerp(KNEEL.yaw, -2.1, kr) + 0.3 * wind, 0);
      const shake = 0.13 * Math.sin(2 * Math.PI * 4 * (tt - F(32))) * bumpK(f, 32, 35.5);   // the brandish (in v3 time)
      const TAU = 2 * Math.PI;   // (up and over from behind as he rises; the wind-up back down behind him, the underhand throw)
      // (v3: the release on the arm's way up at -1.45, high enough to clear the couch back for the lens; the arm slows into
      // it, so the hand is no faster than the battery (the lob is 0.66 s); then on up to -1.9, and back to S18-end's -1.76,
      // flung out after it, and slowly down)
      const aL = spline([[40, KNEEL.armL[0]], [42.2, TAU - 2.9], [46, TAU - 2.75], [53, TAU - 2.75], [57.5, 0.95], [60.2, -0.5], [62.7, -1.45], [66, -1.9],
        [71, -1.76], [74, -1.72], [80, -1.4]], tv) + shake;
      // (after the release the flung arm also swings 0.2 out to his side, toward Milo off frame right: held square to the
      // lens, its flat hand end mirrored the spill into the lens for 5 frames, L50-L54, a glowing block)
      L = { armL: [aL, 0, lerp(-0.15, END.armL[2], clamp01(remap(fv, 53, 62))) + P(params, 'flingZ', 0.2) * EASE.inOut(clamp01(remap(fv, 62.7, 68)))], armR: lerpA(KNEEL.armR, END.armR, kr),
        legR: lerpA(KNEEL.legR, END.legR, kr), legL: lerpA(KNEEL.legL, END.legL, kr) };
      if (fv > 53) { const dip = 0.25 * Math.max(0, wind); L.legR = [END.legR[0] - dip, 0, 0]; L.legL = [END.legL[0] - dip * 0.6, 0, 0]; }
      setLimbs(L);
      const Hc = CR.clone(); Hc.y = 0;
      const Hp = Hc.lerp(V(HE.x, 0, HE.z), EASE.inOut(clamp01(remap(fv, 40.8, 43.5))));
      Hp.y = 3; place(Hp, Q);
      Hp.y = yK <= 1 ? lerp(yCrouch, HE.y, yK) : HE.y + (yK - 1) * 1.0; place(Hp, Q);   // standing: S18-end's height
      if (fv < 46.5) { const lo = Math.min(legTip() + 0.07, lowY(coreMeshes), lowY(armMeshes)); if (lo < 0) { Hp.y -= lo; place(Hp, Q); } }   // (his legs never in the floor)
      const bh = br.head.getWorldPosition(V());
      faceDir(brody, V(-8.6, 4.8, 3.0).sub(bh).normalize().lerp(camE.pos.clone().sub(bh).normalize(), 0.35));
      const kk = EASE.inOut(clamp01(remap(fv, 40.5, 42.5)));
      if (kk < 1) { const r = br.head.rotation; br.head.rotation.set(lerp(-0.7, r.x, kk), r.y * kk, 0); }
      brody.updateMatrixWorld(true);
      return;
    }
  }
  const bumpK = (f, a, b) => { const k = remap(f, a, b); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
  // the dive's arc: from the stride's hip height on the take-off (L1) down to the slide's ground-solved height ON the contact
  poseBrody(t1 - 1e-4); const y1 = brody.localToWorld(V(0, 2, 0)).y;
  poseBrody(tCon); const yCon = brody.localToWorld(V(0, 2, 0)).y;   // (yFly still -Infinity: the ground solve alone)
  const vy1 = (yCon - y1 + 0.5 * GD * (tCon - t1) ** 2) / (tCon - t1);
  yFly = (t) => y1 + vy1 * (t - t1) - 0.5 * GD * (t - t1) ** 2;
  // the crouch height behind the couch (the leg tips on the floor)
  let yCrouch = 0;
  { poseBrody(F(K.up) - 1e-4); yCrouch = brody.localToWorld(V(0, 2, 0)).y; }
  function poseBattery(tt) {
    const fv = fvOf(tt);
    if (tt < tGrab) { b1.visible = true; b1.position.copy(b1Roll(tt)); b1.rotation.set(0, Math.atan2(u1.x, u1.z), Math.PI / 2); b1.updateMatrixWorld(true); return; }
    if (tt < tRel) {
      const k = EASE.inOut(clamp01(remap(fv, 61.8, 62.7)));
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
    const lift = lerp(P(params, 'diveLight', DIVE_LIGHT), 1, k);   // v3 FIX: DIVE_LIGHT on the start lens, 1 by the crane's end
    light.fill.intensity = 0.3 * lv; spill.intensity = lerp(45, 40, k) * lk * lift; bounce.intensity = 14 * lk * lift;
    rnd.toneMappingExposure = logLerp(DUSK_EXPOSURE.S18, DUSK_EXPOSURE['S18-end'], k);
  }
  const subs = subsF([[0, 0, 6], [1, 5, 8], [6, 9, 6], [10, 15, 3], [16, 28, 10], [29, 33, 12], [34, 36, 6], [37, 46, 8], [47, 60, 3]], 2);   // 10 on the crane, 12 on the pop-up: no stepped ghosts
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
      rows.push({ f, fv: +fvOf(F(f)).toFixed(2), ph: phase, head: px(br.head.getWorldPosition(V())), minY: +lo.toFixed(2), sq: +squash.toFixed(2), hip: brody.localToWorld(V(0, 2, 0)).toArray().map((x) => +x.toFixed(2)),
        couch: pen(COUCH_RB), table: pen(TABLE_RB), vis: count(camera, [brody]), bat: count(camera, [b1]), batPx: px(b1.position), aL: +br.armL.rotation.x.toFixed(2),
        hL: palm().toArray().map((x) => +x.toFixed(2)), hR: br.armR.localToWorld(V(0, -2, 0)).toArray().map((x) => +x.toFixed(2)), sh: br.armL.getWorldPosition(V()).toArray().map((x) => +x.toFixed(2)) });
    }
    // the release: the hand's speed and the battery's (TOSS) at L43.1
    const pA = (setState(tRel - F(0.5)), palm()), pB = (setState(tRel), palm());
    const handV = pB.clone().sub(pA).multiplyScalar(2 * FPS), tossV = toss.vel(TOSS.tA);
    console.error('REPORT ' + JSON.stringify({ seg: ID, HD: HD.toArray().map((x) => +x.toFixed(2)), HE: HE.toArray().map((x) => +x.toFixed(2)), VF: +VF.toFixed(2), AS: +AS.toFixed(2), vEnd: +(VF - AS * TS).toFixed(2),
      y1: +y1.toFixed(2), yCon: +yCon.toFixed(2), vy1: +vy1.toFixed(2), yCrouch: +yCrouch.toFixed(2), relGap: (setState(tRel - 1e-4), +palm().distanceTo(toss.at(epTime(ID, tRel))).toFixed(3)),
      grip: (setState(tRel - 1e-4), grip().toArray().map((x) => +x.toFixed(3))), handV: handV.toArray().map((x) => +x.toFixed(1)), tossV: tossV.toArray().map((x) => +x.toFixed(1)), rows }));
    setState(0);
  }
  return animBake(renderer, scene, camera, W, H, { focus: () => focus, aperture: 0.0005, exposure: DUSK_EXPOSURE.S18,
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 }, setState, subs, perFrame });
}
