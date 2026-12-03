// S14 (three appearances of ONE locked setup, timeline segments S14a/S14b/S14c): MEDIUM-WIDE TWO-SHOT from the
// coat-hook wall (the hallway's LEFT wall), static (locked off: the call overlay is tracked onto the phone in the edit),
// the same camera, light and framing for all three.
//   S14a = B21 0:37.95-0:39.22, 39 frames (1.30 s)     S14b = B23 0:40.85-0:43.45, 78 frames (2.60 s)
//   S14c = B26 0:48.75-0:50.65, 58 frames (1.933 s)
// Story: B21 (no voice, two rings of the ringback; the closet's murmur stops dead on the first ring): the boys side by
//   side on the barricade couch, backs to the shut slats, the phone on speaker held between them, screen up. Nothing
//   else moves: both slowly lean away from the slats.
// B23 "Sweetie? I dropped you off six hours ago." (PHONE-MOM + INSIDE-MOM sync layer): the same two-shot; Mom answers on
//   speaker and the closet says it with her, word for word. On "six hours ago" both boys slowly turn their heads toward
//   the slats behind them. TELL plant: a 6-10 px brass glint between two slats above their heads for exactly 10
//   frames, never pointed at.
// B26 "Hold on. Someone's at my door." (PHONE-MOM; the closet does NOT say this one): both boys lean in toward the
//   phone and freeze. Rewatch plant: the throw now lies on the floor in front of the couch (it was over the back).
// Approved composition: square on to the closet from the coat-hook wall, the lens looking +x; Brody (front-door end)
//   screen LEFT, Milo (living-room end) screen RIGHT, the white louvered closet (z -10.1..-7.1) filling the space
//   between and behind their heads up to its header. Heads at y ~430-520 px, the glowing phone between them at
//   ~y 830-890 px, the couch front and the floor at the bottom. SCREEN DIRECTION (this location): Brody screen LEFT,
//   Milo screen RIGHT, the closet between and behind them; the lens looks +x from the coat-hook wall.
// REWATCH PLANT (review fix): in B21/B23 the gray throw rides from the couch back up the shut leaf to y 5.95 (its top
//   tucked into a louver gap; ep02-g1117 makeThrowUpSlats via barricadeSet), so it reads as a gray cloth band across
//   the slats between their heads (y ~565-690 px, x ~320-700), above their shoulder line; in B26 that same patch is
//   plainly bare louvers, and the throw lies crumpled on the floor lower left (x ~170-560, y ~1490-1700, below the
//   caption band). A soft cold spill from the phone lifts both patches the same way in all three beats (never a
//   pointed-at pool): one up the leaf behind their heads, one down the couch front onto the boards in front of it.
// KNOWN EXCEPTION (not changed): the phone on speaker (x ~565-745, y ~815-890) overlaps the RING sound-caption zone
//   (x 500, y 760-940); the rigid toy arm cannot hold it lower without the hand sinking into the seat cushion, so the
//   edit should nudge the RING captions left/up off the phone for this beat.
// LIGHT (one key, B6): the phone SCREEN (cold #9fc4ff) between them, screen up and tipped a little toward the lens,
//   lights both faces from below (a narrow cold face-key spot per face rides the phone and follows the faces); the
//   flashlight is OFF. A faint cold night fill from the living room (screen right), a cold rim from the front-door end
//   on hair and shoulders; the slats read as dim blue-white louvers with pure-black gaps (Part 1's void behind them).
//   Fog 0.012. The screen glow breathes +-4 % over 1.4 s (B6) in every appearance.
// SET CHEAT (B5, never in frame): the lens stands behind the coat-hook wall (in Milo's bedroom block); the near plane
//   (x -3.3) cuts the wall away. Seated toy figures are as wide as their arms, so the boys sit shoulder to shoulder at
//   the two ends of the seat (ep02-g1117 SEAT), their outer arms on the armrests.
// DoF: focus on the midpoint of their two heads, updated every frame; small aperture (both faces sharp). Bloom: only
//   the screen (and the TELL).
//
// ANIMATION PLAN (local frames, f = round(t*30); events from edit/timeline.json; camera LOCKED in all three; no lip-sync;
// Brody never blinks; arms on the armrests stay planted (their hand targets are solved once per pose with restOn and
// blended, so no hand sinks into the couch); Milo's phone hand is aimed at a world target, the phone stands on his fist)
// C2 (review fix): the boys never touch: each upper body leans 1.4 degrees away from the other (2.1 in B26), so a sliver
//   of the couch back shows between Brody's left arm and Milo's phone arm on every frame (measured with silGap in the
//   report: >= 7.8 px at 1080x1920 in all three appearances; it was a 3-11 px overlap). The seats cannot slide apart:
//   each torso already meets its armrest.
//  S14a (B21, 39 frames, the still S14.png = f18):
//   f0-f38   nothing moves but breathing (fear: Milo 1.45 s, Brody 1.55 s cycles, ~1.0x amplitude: chest rises, head
//            nods) and a very slow lean AWAY from the slats over the whole shot (Milo -0.055 -> -0.085 rad, Brody
//            -0.045 -> -0.075, smooth; the beat's "slowly lean away"); heads stay on the phone. No blink.
//   f1  ring-1   the screen pulses softly: screen, rect, point, face keys and spill +22 %, peak ON f1 (1-frame rise),
//            decaying over ~0.3 s.     f21 ring-2   the same pulse, peak ON f21.
//   motion blur: 1 sub-frame throughout (holds). Focus follows the head midpoint.
//  S14b (B23, 78 frames, the still S14-b23.png = the TELL):
//   f0-f1    (review fix: the cut S15 -> S14b has continuous audio) Brody still in S15's held whisper pose: upper
//            body leaned toward Milo (forward 0.1, sideways 0.08: S15's 0.14 eased for this wider lens so his shoulder
//            clears Milo's arm), head (0.06, 0.10, 0.09), his LEFT hand cupped by his mouth (S15's target, twist -0.6),
//            dead still (S15 ends in a dead-still comic hold); Milo (off screen in S15) as S15 has him, the phone a
//            hair lower and closer to him, his upper body leaned a little away from Brody's whisper.
//   f2  pickup   both LEAN IN over the phone: the move starts ON f2 (keyed 0.35 frame early), eased out to the APEX on
//            f9 (lean -0.19/-0.20, heads dipped to the phone, Milo's head tipped toward it), then eases back into the
//            B23 pose (lean -0.11/-0.12) f9-f18, settled before the TELL. Brody's cupped hand comes down f2-f14 at
//            arm's length (sine ease): it swings out in front of his chest and down beside his thigh (it un-tucks
//            sideways only while passing 80 -> 50 degrees from straight down, so it never crosses Milo's arm or the
//            phone on screen and never cuts through his leg); his head follows the hand (it turns and dips to the
//            phone once the hand has left his mouth). Milo keeps the phone where it was until the apex, then brings
//            it out between them (f9-f18). Brody's breathing fades back in f2-f16. On screen: Brody's beanie travels
//            ~50 px (1080x1920) toward the phone and dips, his hand ~340 px down.
//            (No room for a 0.2 s anticipation in the 2 frames before the click.)
//   f15-f17  Milo's one blink (miloBlink, 3 frames; not a sync frame, before the TELL).
//   f21 tell     the [TELL]: a brass glint (6-10 px core at 1080x1920, no halo) between the two top slats, between
//            and above their heads, ON for exactly 10 frames f21-f30: pops on with a +45 % flare (f21 1.45, f22 1.19,
//            f23 1.08), full, the 3-frame blink dip f26-f28 (25 %, 0 %, 30 %), full f29-f30, gone from f31. Nobody
//            looks at it; nothing points at it; it is drawn per frame index (sub-frame safe).
//   f33-f38  a breath in (anticipation of the turn): the chests rise a hair, the heads dip ~1 degree toward the phone.
//   f39 "six"    both start to TURN THEIR HEADS toward the slats behind them (sine ease, 1.17 s, f39 -> f74, ~3 degrees
//            overshoot, settling into f77): Milo's head yaw -0.26 -> -0.95 rad (to his right), pitch 0.24 -> -0.06 (chin up);
//            Brody's yaw 0.42 -> 1.05 (to his left), pitch 0.20 -> -0.06; their bodies stay square (a body twist
//            pushed Brody's back into the throw) and sit up a hair (lean -0.11/-0.12 -> -0.10/-0.11). Milo's
//            phone hand starts to tremble (fear: 9 Hz, up to 0.012 units) and (review polish) lifts the phone 0.3
//            with the turn, toward its height in S16a. Milo ends half-turned toward the slats,
//            which S16a picks up (frozen mid-turn).
//   breathing through the shot: fear cycle (1.3/1.4 s) at 0.8x.
//   motion blur: 8 sub-frames f4-f9 (the hand's fast swing), 4 f2-f3 and f10-f12 (the lean-in), 2 f13-f18 and
//   f39-f77 (the settle, the slow turn), 1 elsewhere (holds, the TELL frames).
//  S14c (B26, 58 frames, the still S14-b26.png = f36): the throw on the floor lower left (set state), Milo's 'scared'
//   decal for the whole shot (swapped on the cut).
//   f0-f1    both already staring at the phone (as Milo did in S17), leaning in part way (lean -0.17/-0.18).
//   f2  hold-on  they LEAN IN further toward the phone: the move starts ON f2 (keyed 0.35 frame early), eased out to
//            the B26 pose (lean -0.24/-0.26, heads down over the phone) with a 5 % overshoot peaking on f12, settled
//            by ~f18.
//   f18-f57  FROZEN: breath held, nothing moves (no breathing, no tremble); only the screen glow breathes.
//   motion blur: 3 sub-frames f2-f17, 1 from f18.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. (B26: the 'scared'
//   variant: wider eyes, raised brows, a small 'o' mouth.)
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// params: animate.js / render_timeline: { segment: 'S14a'|'S14b'|'S14c', seg: 'a'|'b'|'c', dur, fps }
//         render.js (old stills): { beat: 'B21'|'B23'|'B26', tag: ''|'b23'|'b26', t (local s), report }
import * as THREE from 'three';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, restOn, screenKey, coldNight, tellGlint, tellPos, hideLeftWall, headWorld, facePoint, hits, partHits, vertDepth, SEAT, BLANKET_FLOOR, V, blankPhone, handPos, aimLimb, BARRICADE, upperPivot } from '../../lib/ep02-g1117.js';
import { silGap, silBoxes, S15_END } from '../../lib/ep02-anim-g3b.js';
import { report } from '../../lib/helpers-g4.js';
import { printCorners } from '../../lib/ep02-corners.js';
import { liveBake } from '../../lib/anim-g4.js';
import { F, frameAt, rigBase, resetRig, seatedBreath, tremble, pulse, reach, sineTurn, sine, mix, remap, EASE, clamp01 } from '../../lib/ep02-anim-s14-17.js';

const CAM = V(-11.5, 5.7, -8.2), LOOK = V(1.9, 3.4, -8.2), FOV = 50, NEAR = 1.0;
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: 'two-shot from the coat-hook wall: both boys on the barricade couch, phone between them' };
// the TELL: between two slats near the top of the closet, centred between their heads (B23 only)
const TELL = tellPos(29, -8.4);
const SEG_BEAT = { a: 'B21', b: 'B23', c: 'B26' };

// ---- poses (lean < 0 = forward, away from the slats; heads tipped toward the phone; yaw: Milo - = to his right
// (toward Brody / the closet centre), Brody + = to his left (toward Milo / the closet centre))
// (review fix) bUp / mUp: each boy's upper body about his hips (upperPivot, as S15: [forward, 0, sideways]; z < 0 leans
// toward his own LEFT). C2 (never two characters touching): the seated toy figures are as wide as the couch allows
// (each torso already meets its armrest), so instead of sliding them apart each boy's upper body leans 1.4 degrees
// AWAY from the other (Milo to his left, Brody to his right): their shoulders, and so Brody's left arm and Milo's phone
// arm, part by ~0.1, a sliver of the couch back between them on every frame, the composition otherwise unchanged.
// bTw: the twist of Brody's left arm; mouth 1 = his left hand cupped by his mouth (S15), 0 = resting on his thigh
const SIDE = 0.024;
// S15's cupped-hand target (in his upper body's frame, S15_END.mouth)
const MOUTH = S15_END.mouth;
const BODY0 = { bUp: [0, 0, SIDE], mUp: [0, 0, -SIDE], bTw: 0, mouth: 0 };
// B26 leans deepest over the phone (the shoulders converge most): a little more lean apart, and the phone 0.06 further
// toward Milo, so the phone and Milo's arm stay clear of Brody's arm on screen
const SIDE26 = { bUp: [0, 0, 0.036], mUp: [0, 0, -0.036] };
const POSE = {
  B21: { mLean: -0.07, bLean: -0.06, mHead: [0.2, -0.22, 0.0], bHead: [0.16, 0.3, -0.04], hand: [0.45, 3.75, -7.55], tilt: 0.8, myaw: -0.05, byaw: 0.06, bArm: 0.25, ...BODY0 },
  B23: { mLean: -0.11, bLean: -0.12, mHead: [0.24, -0.26, -0.02], bHead: [0.2, 0.42, -0.08], hand: [0.42, 3.75, -7.55], tilt: 0.8, myaw: -0.05, byaw: 0.06, bArm: 0.25, ...BODY0 },
  B26: { mLean: -0.24, bLean: -0.26, mHead: [0.34, -0.3, -0.04], bHead: [0.32, 0.5, -0.1], hand: [0.35, 3.6, -7.54], tilt: 0.75, myaw: -0.05, byaw: 0.06, bArm: 0.5, ...BODY0, ...SIDE26 },
};
const P = (base, o) => ({ ...POSE[base], ...o });
// per-appearance key poses
const K = {
  a0: P('B21', { mLean: -0.055, bLean: -0.045 }),
  a1: P('B21', { mLean: -0.085, bLean: -0.075 }),
  bT: P('B23', { mLean: -0.1, bLean: -0.11, mHead: [-0.06, -0.95, 0.03], bHead: [-0.06, 1.05, -0.02], hand: [0.4, 4.05, -7.45] }), // heads turned to the slats; (review polish) Milo lifts the phone 0.3 with the turn, toward its S16a height
  c0: P('B26', { mLean: -0.17, bLean: -0.18, mHead: [0.29, -0.28, -0.03], bHead: [0.26, 0.46, -0.09], hand: [0.38, 3.68, -7.52], tilt: 0.78, bArm: 0.38 }),
};
// (review fix) S14b starts in S15's last pose for Brody (the whisper lean toward Milo, his left hand cupped by his
// mouth: the cut S15 -> S14b has continuous audio), Milo as he ended S14a (off screen in S15)
// Milo in S15's (off-screen) pose: the phone a hair lower and closer to him than in S14a, clear of Brody's raised arm,
// his upper body leaned a little away from the whisper (4 degrees); Brody's lean toward Milo eased from S15's 0.14 to
// 0.08 sideways for this wider lens (his shoulder would cover Milo's arm), forward 0.1 as S15
const s15Pose = (params) => ({ ...K.a1, mLean: -0.09, mHead: [0.22, -0.24, -0.01], hand: params.mh15 ?? [0.43, 3.6, -7.15], mUp: params.mUp15 ?? [0, 0, -0.07], bLean: S15_END.lean, byaw: S15_END.yaw, bHead: S15_END.head, bUp: params.bUp15 ?? [0.1, 0, -0.08], bTw: S15_END.twist, mouth: 1 });
// the pickup lean-in APEX (f9): both lean further in over the phone than the B23 pose, heads dipped to it, Milo's head
// tipped toward it (screen left); Milo still holds the phone where it was (he brings it out between them f9-f18) and
// keeps a hair of his lean away, so Brody's swinging hand clears his arm and the phone
K.bIn = P('B23', { mLean: -0.19, bLean: -0.2, mHead: [0.36, -0.34, 0.08], bHead: [0.35, 0.44, -0.06], bUp: [0.0, 0, SIDE], byaw: 0.07, hand: [0.43, 3.6, -7.15], mUp: [0, 0, -0.04] });

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  K.s15 = s15Pose(params);
  const seg = params.seg || (params.tag === 'b23' || params.beat === 'B23' ? 'b' : params.tag === 'b26' || params.beat === 'B26' ? 'c' : 'a');
  const beat = SEG_BEAT[seg];
  const still = params.segment ? null : (params.t ?? (beat === 'B21' ? 0.6 : beat === 'B23' ? 0.7 : 1.2)); // render.js stills (B23: the TELL frame f21)
  const { scene, apt, envTex } = barricadeSet(renderer, beat, { fog: 0.012, hemi: params.hemi ?? 0.17, env: 0.13, extra: beat === 'B26' ? { blanketFloor: BLANKET_FLOOR } : {} });
  const ud = apt.userData, couch = ud.couch;
  hideLeftWall(apt); // the lens stands behind the coat-hook wall (B5 cheat, never in frame)

  // ---- the boys
  const milo = makeMilo(); scene.add(milo);
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const mr = milo.userData.rig, br = brody.userData.rig;
  // (review fix) both upper bodies pivot at the hips (S15's whisper lean; the C2 lean apart): see BODY0
  const bUp = upperPivot(brody), mUp = upperPivot(milo);
  const mBase = rigBase(milo), bBase = rigBase(brody);
  for (const f of [milo, brody]) { const d = f.userData.rig.head.getObjectByName('FACE'); d.material.clearcoat = 0; d.material.roughness = 0.85; d.material.specularIntensity = 0.3; }
  setFace(milo, beat === 'B26' ? FACE_VARIANTS.miloScared : FACE_VARIANTS.milo);

  const phone = blankPhone({ scale: 1.15, glow: 0x7fa6ff, intensity: 1.0 });
  scene.add(phone);

  // the body pose (no arms) for a key pose blend
  function bodyPose(p, life) {
    resetRig(milo, mBase); resetRig(brody, bBase);
    seat(milo, { ...SEAT.milo, lean: p.mLean, yaw: p.myaw });
    seat(brody, { ...SEAT.brody, lean: p.bLean, yaw: p.byaw });
    bUp.rotation.set(...p.bUp); mUp.rotation.set(...p.mUp);
    mr.head.rotation.set(...p.mHead); br.head.rotation.set(...p.bHead);
    if (life) life();
    scene.updateMatrixWorld(true);
  }
  // arm targets on the armrests / thigh, solved once per key pose (restOn lifts each block hand onto its surface)
  const ARM_T = {
    mL: () => V(0.9, 3.15, BARRICADE.armLiving.z - 0.05),
    bR: () => V(0.8, 3.15, BARRICADE.armFrontDoor.z + 0.1),
    bL: (p) => V(SEAT.brody.x - p.bArm, 2.6, -8.7),
  };
  const solved = new Map();
  function solve(p) {
    if (solved.has(p)) return solved.get(p);
    bodyPose(p);
    // the cupped hand by his mouth: S15's target in the upper body's frame
    const bL = p.mouth === 1 ? V(...(params.mouth ?? MOUTH)).applyMatrix4(bUp.matrixWorld) : restOn(br.armL, ARM_T.bL(p), [couch, br.legL], { debug: !!params.report && !!params.debugRest });
    const s = { mL: restOn(mr.armL, ARM_T.mL(), [couch]), bR: restOn(br.armR, ARM_T.bR(), [couch]), bL };
    solved.set(p, s); return s;
  }
  for (const p of Object.values(K)) solve(p);
  for (const b of ['B21', 'B23', 'B26']) solve(POSE[b]);
  // S15's cupped-hand aim as a rotation in Brody's upper-body frame (the target lives in that frame, so it is pose-free)
  // S14b's hand drop: the rigid arm's direction in his upper body's frame (+x his left, +z forward) goes from S15's
  // cupped-by-the-mouth aim to the resting aim: it swings down at arm's length (its angle from straight down
  // eased over the whole move) and un-tucks sideways only while it passes 80 -> 50 degrees: the hand stays in front of
  // his own chest while it is high and near the lens (screen left of Milo's arm and the phone), and is beside his thigh
  // before it is low enough to touch it (a straight target path, or a plain slerp, cut through his leg)
  const DOWN = V(0, -1, 0), YAX = V(0, 1, 0), mInv = new THREE.Matrix4(), qTw = new THREE.Quaternion();
  const TH1 = (params.th1 ?? 80) * Math.PI / 180, TH2 = (params.th2 ?? 50) * Math.PI / 180;
  function armDrop(k, restWorld) {
    const arm = br.armL, par = arm.parent; par.updateWorldMatrix(true, false);
    mInv.copy(par.matrixWorld).invert();
    const dR = restWorld.clone().applyMatrix4(mInv).sub(arm.position).normalize();
    const dM = V(...(params.mouth ?? MOUTH)).sub(arm.position).normalize();
    const th = mix(Math.atan2(dM.z, -dM.y), Math.atan2(dR.z, -dR.y), k);
    const lat = mix(dM.x, dR.x, EASE.inOut(1 - remap(th, TH2, TH1))), r = Math.sqrt(Math.max(0, 1 - lat * lat));
    arm.quaternion.setFromUnitVectors(DOWN, V(lat, -Math.cos(th) * r, Math.sin(th) * r));
    arm.quaternion.multiply(qTw.setFromAxisAngle(YAX, mix(S15_END.twist, 0, k)));
    arm.updateMatrixWorld(true);
  }

  // ---- the pose at local time t: blend of key poses (k: 0..1 along a -> b), plus life
  function blend(a, b, k) {
    const o = {};
    for (const key of Object.keys(a)) o[key] = mix(a[key], b[key], k);
    const sa = solve(a), sb = solve(b);
    o.arms = { mL: sa.mL.clone().lerp(sb.mL, clamp01(k)), bR: sa.bR.clone().lerp(sb.bR, clamp01(k)), bL: sa.bL.clone().lerp(sb.bL, clamp01(k)) };
    return o;
  }
  function chain(...stages) { // stages: [poseFrom, poseTo, k] applied in order (later stages start from the previous result)
    let cur = null;
    for (const [a, b, k] of stages) {
      const A = cur || a;
      const o = {};
      for (const key of Object.keys(b)) if (key !== 'arms') o[key] = mix(A[key], b[key], k);
      const sa = cur ? cur.arms : solve(a), sb = solve(b);
      o.arms = { mL: sa.mL.clone().lerp(sb.mL, clamp01(k)), bR: sa.bR.clone().lerp(sb.bR, clamp01(k)), bL: sa.bL.clone().lerp(sb.bL, clamp01(k)) };
      cur = o;
    }
    return cur;
  }
  // per appearance: { pose, life: {mAmt, bAmt, mRate, bRate}, tremble, blink }
  const Tf = (f) => F(f, fps);
  function state(t) {
    if (seg === 'a') {
      const k = EASE.smooth(remap(t, 0, Tf(38)));
      return { pose: blend(K.a0, K.a1, k), mAmt: 1.0, bAmt: 1.0, mRate: 1.45, bRate: 1.55, trem: 0, pulse: pulse(t, [1, 21], { attack: 1, decay: 0.3 }) };
    }
    if (seg === 'b') {
      // (review fix) the pickup: from S15's held pose, both lean IN over the phone (apex ON f9), then settle back into
      // the B23 pose by f18 (before the TELL on f21); Brody's cupped hand comes down to his thigh f2-f14 on its own curve
      const kIn = EASE.out(remap(t, Tf(2 - 0.35), Tf(9)));
      const kSet = EASE.inOut(remap(t, Tf(9), Tf(18)));
      const pre = EASE.inOut(remap(t, Tf(33), Tf(39))) * (1 - EASE.inOut(remap(t, Tf(39), Tf(46))));
      const turn = sineTurn(t, Tf(39), Tf(74), { over: 0.08, settle: 0.2 });
      const p = chain([K.s15, K.bIn, kIn], [K.bIn, POSE.B23, kSet], [POSE.B23, K.bT, turn]);
      // the hand drop (before the head turn's own arm blend starts): the arm's rotation in his upper body's frame
      // swings (slerp) from S15's cupped-by-the-mouth aim to the resting aim, so the block hand sweeps forward and
      // down at arm's length and lands on his thigh from above (a straight target path would push it through the leg)
      if (t < Tf(39)) {
        p.drop = sine(remap(t, Tf(2 - 0.35), Tf(14))); p.arms.bL = solve(K.bIn).bL.clone().lerp(solve(POSE.B23).bL, kSet); p.bTw = 0;
        { const kd = EASE.smooth(clamp01((p.drop - 0.05) / 0.45)); for (const i of [0, 1, 2]) p.bHead[i] = mix(K.s15.bHead[i], p.bHead[i], kd); } // his head dips and turns to the phone only once the hand has left his mouth
      }
      p.mHead = p.mHead.map((v, i) => v + [0.02, 0, 0][i] * pre); p.bHead = p.bHead.map((v, i) => v + [0.02, 0, 0][i] * pre);
      // Brody's breathing fades back in after S15's dead-still comic hold (S15 f44-f48 -> S14b f0-f1 still)
      return { pose: p, mAmt: 0.8, bAmt: 0.8 * EASE.smooth(remap(t, Tf(2), Tf(16))), mRate: 1.3, bRate: 1.4, inhale: 0.012 * pre, trem: 0.012 * EASE.inOut(remap(t, Tf(39), Tf(60))), blink: t >= Tf(15) - 0.5 / fps && t < Tf(18) - 0.5 / fps };
    }
    // c
    const lean = reach(t, Tf(2 - 0.35), Tf(12), { over: 0.05, settle: 0.2, ease: EASE.out });
    const p = chain([K.c0, POSE.B26, lean]);
    const held = Tf(18);
    return { pose: p, mAmt: 0.7, bAmt: 0.7, mRate: 1.3, bRate: 1.4, trem: 0, freezeAt: held };
  }

  // ---- light: the screen is the key
  scene.updateMatrixWorld(true);
  const facesNow = () => [{ at: facePoint(milo, 0.4, -0.1), k: params.mk ?? 20 }, { at: facePoint(brody, 0.45, -0.1), k: params.bk ?? 26 }];
  bodyPose(K.a0);
  const key = screenKey(scene, phone, facesNow(), { rect: params.rect ?? 5, point: params.pt ?? 2.2, screen: params.scr ?? 0.75, angle: 0.42 });
  coldNight(scene, { fill: params.fill ?? 2.0, fillPos: V(-2.5, 7.0, -1.5), fillAt: V(0.5, 1.5, -8.8), rim: params.rim ?? 14, rimPos: V(-1.5, 8.8, -13.4), rimAt: V(1.9, 5.6, -8.3) });
  // the slats keep a faint cold sheen of the screen (spill) so they read as louvers, never a void
  const spill = new THREE.PointLight(0x8fb0f0, params.spill ?? 2.2, 6, 1.6); scene.add(spill);
  // the rewatch plant (review fix): the screen's spill also lifts the patch of slats between their heads, where the
  // throw rides up the leaf in B21/B23 (a gray cloth band) and is plainly gone in B26 (bare louvers); grazing from below
  // so the throw's folds read. Same light in all three beats (static shot, nothing pointed at).
  const lift = new THREE.SpotLight(0xa9c0ec, params.lift ?? 6, 9, 0.3, 1.0, 1.4); lift.target.position.set(3.4, 5.35, -8.6); scene.add(lift, lift.target);
  // the screen's spill down the couch front onto the floor in front of it, the same in all three beats
  const fl = new THREE.SpotLight(0x9fb8ee, params.fls ?? 8, 8, 0.3, 1.0, 1.4); fl.target.position.set(BLANKET_FLOOR.x, 0.2, BLANKET_FLOOR.z); scene.add(fl, fl.target);
  const L0 = { rect: key.rect.intensity, point: key.point.intensity, screen: phone.userData.screen.material.emissiveIntensity, keys: key.keys.map((s) => s.intensity), spill: spill.intensity, lift: lift.intensity, fl: fl.intensity };

  // ---- the TELL (B23 only): exactly 10 frames from the 'tell' event (f21-f30)
  const gl = tellGlint(scene, TELL, { core: params.gc ?? 0.013, strength: params.gs ?? 4 });
  const F_TELL = 21;
  const TELL_K = (f) => { const i = f - F_TELL; if (i < 0 || i > 9) return 0; return [1.45, 1.19, 1.08, 1.0, 1.0, 0.25, 0.0, 0.3, 1.0, 1.0][i]; };
  finishMetal(scene, envTex, 2.5);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, params.near ?? NEAR, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK);
  camera.updateMatrixWorld(true);

  const PP = V(0, 0, 0), mid = V(0, 0, 0), tw = V(0, 0, 0);
  let focus = 0;
  function setState(t) {
    const S = state(t);
    const tl = S.freezeAt !== undefined ? Math.min(t, S.freezeAt) : t; // life stops dead (breath held) after freezeAt
    const p = S.pose;
    bodyPose(p, () => {
      seatedBreath(milo, mBase, tl, { amt: S.mAmt, rate: S.mRate, seed: 0.4 });
      seatedBreath(brody, bBase, tl, { amt: S.bAmt, rate: S.bRate, seed: 2.1 });
      if (S.inhale) { for (const [f, b] of [[milo, mBase], [brody, bBase]]) { const r = f.userData.rig; r.torso.position.y += S.inhale; r.head.position.y += S.inhale; r.armL.position.y += S.inhale; r.armR.position.y += S.inhale; } }
    });
    setFace(milo, beat === 'B26' ? FACE_VARIANTS.miloScared : (S.blink ? FACE_VARIANTS.miloBlink : FACE_VARIANTS.milo));
    // arms: the resting hands stay planted; the phone hand on its world target (+ the tremble)
    aimLimb(mr.armL, p.arms.mL, 0); aimLimb(br.armR, p.arms.bR, 0); aimLimb(br.armL, p.arms.bL, p.bTw);
    if (p.drop !== undefined && p.drop < 1) armDrop(p.drop, p.arms.bL);
    tw.set(S.trem * tremble(tl, 1, 9), S.trem * 0.8 * tremble(tl, 2, 8.3), S.trem * 0.6 * tremble(tl, 3, 10.1));
    aimLimb(mr.armR, V(...p.hand).add(tw), 0);
    scene.updateMatrixWorld(true);
    // the phone stands on the fist's top face, its lower edge on the knuckles, leaning back toward the lens:
    // screen (+z) up, tipped `tilt` toward the lens (-x), long side across (along z)
    PP.copy(handPos(mr.armR, 0.1)).add(V(-0.12, 0.62, 0));
    phone.position.copy(PP);
    phone.up.set(0, 0, -1);
    phone.lookAt(PP.clone().add(V(-Math.sin(p.tilt), Math.cos(p.tilt), 0)));
    phone.updateMatrixWorld(true);
    // light: glow breathing (+-4 % / 1.4 s) and the ring pulses; the keys ride the phone and follow the faces
    const g = (1 + 0.04 * Math.sin(2 * Math.PI * t / 1.4)) * (1 + 0.22 * (S.pulse || 0));
    phone.userData.screen.material.emissiveIntensity = L0.screen * g;
    key.rect.intensity = L0.rect * g; key.point.intensity = L0.point * g;
    key.keys.forEach((s, i) => { s.intensity = L0.keys[i] * g; });
    spill.intensity = L0.spill * g; lift.intensity = L0.lift * g; fl.intensity = L0.fl * g;
    spill.position.copy(PP).add(V(0.6, 1.9, 0));
    lift.position.copy(PP).add(V(0.2, 0.3, 0)); lift.target.updateMatrixWorld();
    fl.position.set(PP.x - 1.6, PP.y + 0.2, BLANKET_FLOOR.z + 0.2); fl.target.updateMatrixWorld();
    key.update(facesNow());
    // the TELL, per output frame (sub-frame safe)
    gl.set(beat === 'B23' ? TELL_K(frameAt(t, fps)) : 0);
    // focus on the midpoint of the heads (every frame)
    mid.copy(headWorld(milo)).lerp(headWorld(brody), 0.5);
    focus = camera.position.distanceTo(mid);
  }
  const t0 = still ?? 0;
  setState(t0);
  const mh = headWorld(milo), bh = headWorld(brody);
  report(params, camera, W, H, { miloHead: mh, brodyHead: bh, phone: PP, tell: TELL, floorThrow: V(BLANKET_FLOOR.x, 0.3, BLANKET_FLOOR.z), slatsTop: V(3.45, 7.4, -8.6), couchFront: V(0.06, 2.0, -8.25), brodyBand: handPos(br.armR, 0.6) });
  if (params.report) {
    const uniq = (l) => [...new Set(l.map((h) => JSON.stringify([h[0], h[1], h[2]])))].slice(0, 10);
    const check = (tt) => {
      setState(tt);
      const parts = [...partHits('milo', milo, { couch, blanket: ud.blanket, brody, closet: ud.closet }), ...partHits('brody', brody, { couch, blanket: ud.blanket, closet: ud.closet })];
      console.error(`HITS t=${tt.toFixed(3)} f${Math.round(tt * fps)} ` + JSON.stringify(parts) + ' VDEPTH phone-milo ' + vertDepth(phone, milo).toFixed(3) + ' boys ' + vertDepth(milo, brody).toFixed(3) + ' brodyTorso-couch ' + vertDepth(br.torso, couch).toFixed(3) + ' miloTorso-couch ' + vertDepth(mr.torso, couch).toFixed(3) + ' brodyArmR-couch ' + vertDepth(br.armR, couch).toFixed(3) + ' brodyArmL-couch ' + vertDepth(br.armL, couch).toFixed(3) + ' miloArmL-couch ' + vertDepth(mr.armL, couch).toFixed(3) + ' brodyArmL-legL ' + vertDepth(br.armL, br.legL).toFixed(3) + ' heads-closet ' + Math.max(vertDepth(mr.head, ud.closet), vertDepth(br.head, ud.closet)).toFixed(3)
        + ' brodyArmL-torso ' + vertDepth(br.armL, br.torso).toFixed(3) + ' brodyArmL-head ' + vertDepth(br.armL, br.head).toFixed(3) + ' brodyArmL-milo ' + vertDepth(br.armL, milo).toFixed(3) + ' brodyArmL-phone ' + vertDepth(br.armL, phone).toFixed(3));
      // C2 (review fix): the screen-space clearance between the two boys (px at this render size; > 0 = a sliver of background)
      const gA = silGap(camera, W, H, br.armL, mr.armR), gB = silGap(camera, W, H, brody, milo), gP = silGap(camera, W, H, brody, phone);
      if (params.boxes) console.error('BOXES brodyArmL ' + JSON.stringify(silBoxes(camera, W, H, br.armL)) + ' miloArmR ' + JSON.stringify(silBoxes(camera, W, H, mr.armR)));
      const px = (v) => { const q = v.clone().project(camera); return `${((q.x + 1) / 2 * W).toFixed(0)},${((1 - q.y) / 2 * H).toFixed(0)}`; };
      if (params.heads) console.error(`HEADS f${Math.round(tt * fps)} brody ${px(headWorld(brody))} beanieTop ${px(br.head.localToWorld(V(0, 1.0, 0)))} milo ${px(headWorld(milo))} brodyHand ${px(handPos(br.armL, 0.2))}`);
      console.error(`GAP f${Math.round(tt * fps)} brodyArmL|miloArmR ${gA.px.toFixed(1)}px dz ${gA.dz.toFixed(2)} | brody|milo ${gB.px.toFixed(1)}px dz ${gB.dz.toFixed(2)} (${gB.a}/${gB.b}) | brody|phone ${gP.px.toFixed(1)}px`);
    };
    for (const f of (params.checkFrames || [0, 2, 9, 20, 40, 60, 74, 77])) if (f / fps < (params.dur ?? 3)) check(f / fps);
    setState(t0);
  }
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0004, maxblur: 0.005 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 }, fps });
  // motion-blur sub-frames per local frame (see the plan)
  const subs = (f) => (seg === 'a' ? 1 : seg === 'b' ? (f >= 4 && f <= 9 ? 8 : f >= 2 && f <= 12 ? 4 : f >= 13 && f <= 18 ? 2 : f >= 39 ? 2 : 1) : (f >= 2 && f <= 17 ? 3 : 1));
  // (step 5) the lit glass corners per frame for the edit's tracked call overlay: params.corners (stderr CORNERS JSON)
  printCorners(params, { fps, subs, setState, camera, t0, corner: (sx, sy) => phone.localToWorld(V(sx * 0.22 * 1.15, sy * 0.43 * 1.15, 0.037 * 1.15)) });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(tt) {
      const t = still ?? tt;
      setState(t); // the focus of the frame's own time
      live.bokehPass.uniforms.focus.value = focus;
      live.frame(t, setState, params.mb ?? subs(frameAt(t, fps)));
    },
  };
}
