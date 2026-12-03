// S15 (B22 0:39.22-0:40.85; timeline segment S15, 49 frames = 1.633 s): MEDIUM CLOSE-UP on Brody on the barricade
//   couch, static (locked off; no punch-in: the last laugh never gets one).
// Story: B22 "Honestly? It does a better you." (BRODY, whispered; a tiny low 'womp' after 'you'; the ringback goes on
//   under, a third ring). Impressed: Brody leans in to Milo, one hand cupped by his mouth, then nods to himself.
// Approved composition: from the hallway's coat-hook side, level with his
//   eyes, ~10 degrees to his right (the lens behind the coat-hook wall, hidden: B5 cheat as in S14): Brody chest-up, head
//   upper-middle (~y 740 px, left of centre), leaning toward screen RIGHT (Milo's side, screen direction kept:
//   Brody LEFT / Milo RIGHT), his LEFT block hand raised beside his mouth on Milo's side, cupped (framing the grin,
//   not covering it); the grin decal almost frontal; behind him the hinge end of the shut louvered closet (dark gaps) and the plain
//   wall. Milo is off frame right (his phone, held out between them, lights Brody from below-right). Nothing important
//   below y 1450. SCREEN DIRECTION (this location, as S14): the lens looks +x from the coat-hook wall; Brody screen
//   LEFT, Milo screen RIGHT, the closet behind them.
// START (S15.png): the lean held, hand at his mouth, mid-whisper.
//
// ANIMATION PLAN (local frames, f = round(t*30); events from edit/timeline.json: whisper f1, womp f45; BRODY words:
// Honestly? f1, It f11, does f15, a f21, better f23, you. f33 (stressed), line ends f39; camera LOCKED (static), never
// shaken; no lip-sync; Brody never blinks and keeps his one decal)
//   f0       cut on the tail of his lean-in (it started off screen, 0.27 s before the cut, so the first frame keeps
//            the approved composition): the upper body all but over toward Milo (UPPER pivot at the hips: forward 0.1,
//            sideways 0.14 rad), head turned to him, the cupped LEFT hand rising the last ~25 px to his mouth (3
//            motion-blur sub-frames).
//   f1  whisper  the lean LANDS: the apex ON f1 (sine ease from f-7, 5 % overshoot on f1), the cupped hand arrives by
//            his mouth on the same frame (apex f1, 4 % overshoot; ~1.2 units from the face point, never a touch; it
//            stays beside the grin as in the approved still), both settled by ~f6. His resting right hand (off frame
//            left) is aimed at its solved spot on the armrest every frame. The phone's screen (Milo's, off frame right) pulses
//            softly with the third ring (screen, rect, point and face keys +22 %, peak ON f1, decaying over 0.3 s),
//            as S14a's rings.
//   f1-f12   "Honestly?": a small questioning lift of the head (pitch -0.03 rad, apex f6, back by f12).
//   f2-f26   the whisper held: excited breathing (2.2 s cycle, 1.0x), the hand by his mouth.
//   f25-f29  anticipation of the review (0.13 s): the head draws back a hair (pitch -0.025, roll -0.02).
//   f33 you  the review lands: a small knowing head tilt and dip, the apex ON f33 ("you", the stressed word): roll
//            +0.14 rad (from tipped toward Milo to tipped a hair away, screen left, so the grin opens away from his
//            hand), pitch +0.09, with a 7 % overshoot; the dip comes back up f34-f41 (the nod to himself) leaving the
//            tilt held.
//   f36-f44  the breathing fades out.
//   f44-f48  the COMIC HOLD: dead still (no breathing, nothing moves) from the frame before the womp (f45) to the cut;
//            only the phone glow keeps its slow +-4 % / 1.4 s breathing (B6 light life, as in S14's frozen holds).
//   motion blur: 3 sub-frames f0-f3 (the landing), 2 f27-f40 (the tilt), 1 elsewhere (holds).
//   DoF: focus on Brody's head, updated every frame.
// LIGHT (one key, B6): the phone SCREEN in Milo's hand off frame right, low (cold #9fc4ff face-key spot), on the right
//   side of his face, his cupped hand and the beanie's front; a faint cold night fill from the living room and a cold
//   rim from the front-door end on the beanie and his right shoulder; the flashlight OFF. Fog 0.012.
// DoF: aperture 0.0009. Bloom: none crosses (no practical in frame).
//
// CHARACTER LOCK (VIDEO_RULES B4; SERIES_BIBLE):
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// params: animate.js / render_timeline: { segment: 'S15', dur, fps }; render.js (old stills): { t, report }
import * as THREE from 'three';
import { makeMilo, makeBrody } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, restOn, screenKey, coldNight, upperPivot, hideLeftWall, headWorld, facePoint, partHits, vertDepth, SEAT, V, blankPhone, handPos, aimLimb, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { F, frameAt, rigBase, resetRig, seatedBreath, pulse, reach, sine, bump, keys, clamp01, remap, EASE } from '../../lib/ep02-anim-s11-15.js';

const CAM = V(-6.5, 5.8, -11.1), LOOK = V(1.4, 5.1, -9.3), FOV = 42, NEAR = 1.0;
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: 'medium close-up on Brody leaning in to whisper' };
const F_WHISPER = 1, F_YOU = 33, F_HOLD = 44, F_WOMP = 45, F_LAST = 48;

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const still = params.segment ? null : (params.t ?? 0.5); // render.js stills
  const { scene, apt, envTex } = barricadeSet(renderer, 'B22', { fog: 0.012, hemi: params.hemi ?? 0.17, env: 0.13 });
  const ud = apt.userData, couch = ud.couch;
  hideLeftWall(apt); // the lens stands behind the coat-hook wall (B5 cheat, as S14; never in frame)

  // ---- Brody: seated at the front-door end, upper body leaning toward Milo (his left, +z) and a hair forward
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  const up = upperPivot(brody);
  const bBase = rigBase(brody); // after the upper pivot (torso, head, arms now live in it)
  { const d = br.head.getObjectByName('FACE'); d.material.clearcoat = 0; d.material.roughness = 0.85; d.material.specularIntensity = 0.3; }
  const byaw = params.byaw ?? 0.0;
  const rest = V(SEAT.brody.x - 0.25, 2.6, -8.7);
  // his right hand rests on the armrest: solved once in the held lean (restOn), then re-aimed at that point each frame
  seat(brody, { ...SEAT.brody, lean: -0.04, yaw: byaw }); up.rotation.set(0.1, 0, -0.14); brody.updateMatrixWorld(true);
  restOn(br.armR, V(0.8, 3.15, BARRICADE.armFrontDoor.z + 0.1), [couch]);
  const armRT = handPos(br.armR, 0.19); // aim at the solved hand itself: as the chest breathes the hand lifts a hair, never sinks

  // ---- Milo off frame right, the phone held out between them (S14's B21/B23 pose); he does not move
  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  seat(milo, { ...SEAT.milo, lean: -0.09, yaw: -0.05 });
  mr.head.rotation.set(0.22, -0.24, -0.01);
  aimLimb(mr.armR, V(...(params.mh ?? [0.43, 3.6, -7.3])), 0); // a hair lower and closer than S14's (clears Brody's raised arm)
  const phone = blankPhone({ scale: 1.15, glow: 0x7fa6ff, intensity: 1.0 }); scene.add(phone);
  const PP = handPos(mr.armR, 0.1).add(V(-0.12, 0.62, 0));
  phone.position.copy(PP); phone.up.set(0, 0, -1); phone.lookAt(PP.clone().add(V(-Math.sin(0.8), Math.cos(0.8), 0)));
  restOn(mr.armL, V(0.9, 3.15, BARRICADE.armLiving.z - 0.05), [couch]);
  scene.updateMatrixWorld(true);
  const miloFace = facePoint(milo, 0.4, -0.1);

  // ---- the motion at local time t (pure)
  const LEAN = { fwd: params.fwd ?? 0.1, side: params.lean ?? 0.14, hy: params.hy ?? 0.1 };
  function motion(t) {
    const tl = Math.min(t, F(F_HOLD)); // the comic hold: everything stops on f44
    const lin = reach(tl, F(F_WHISPER - 8), F(F_WHISPER), { over: 0.05, settle: 0.17, ease: sine });
    const hand = reach(tl, F(F_WHISPER - 7), F(F_WHISPER), { over: 0.04, settle: 0.15, ease: sine });
    const q = bump(tl, F(1), F(6), F(12));
    const ant = bump(tl, F(25), F(29), F(F_YOU));
    const tilt = reach(tl, F(28), F(F_YOU), { over: 0.07, settle: 0.25, ease: EASE.inOut });
    const dip = keys(tl, [[F(28), 0], [F(F_YOU), 1.07, 'inOut'], [F(36), 1.0, 'out'], [F(41), 0.25, 'inOut']]);
    const amt = 1 - EASE.inOut(remap(t, F(36), F(F_HOLD)));
    return { tl, lin, hand, q, ant, tilt, dip, amt };
  }
  let key = null, L0 = null, focus = 0, camera = null, mouthL = V(0, 0, 0);
  function setState(t) {
    const m = motion(t);
    resetRig(brody, bBase);
    seat(brody, { ...SEAT.brody, lean: -0.04, yaw: byaw });
    up.rotation.set(LEAN.fwd * m.lin, 0, -LEAN.side * m.lin);
    br.head.rotation.set(0.04 - 0.03 * m.q - 0.025 * m.ant + 0.09 * m.dip, LEAN.hy * m.lin, -0.05 * m.lin - 0.02 * m.ant + (params.roll ?? 0.14) * m.tilt);
    seatedBreath(brody, bBase, m.tl, { amt: m.amt, rate: 2.2, seed: 1.1 });
    brody.updateMatrixWorld(true);
    // his LEFT hand up beside his mouth, on Milo's side: a target in the upper body's frame (shoulder at (1.5, 1.95, 0)),
    // ~1.8 from the shoulder so the rigid arm's block hand lands at mouth height just left of his face, in front of it
    mouthL = V(...(params.hm ?? [0.65, 2.45, 1.5])).applyMatrix4(up.matrixWorld);
    aimLimb(br.armL, rest.clone().lerp(mouthL, m.hand), params.tw ?? -0.6);
    aimLimb(br.armR, armRT, 0);
    brody.updateMatrixWorld(true);
    if (key) {
      const g = (1 + 0.04 * Math.sin(2 * Math.PI * t / 1.4)) * (1 + 0.22 * pulse(t, [F_WHISPER], { attack: 1, decay: 0.3 }));
      phone.userData.screen.material.emissiveIntensity = L0.screen * g;
      key.rect.intensity = L0.rect * g; key.point.intensity = L0.point * g;
      key.keys.forEach((s, i) => { s.intensity = L0.keys[i] * g; });
      spill.intensity = L0.spill * g;
      key.update([{ at: facePoint(brody, 0.45, -0.1) }, { at: miloFace }]);
    }
    focus = camera ? camera.position.distanceTo(headWorld(brody)) : 0;
  }

  // ---- light
  setState(0);
  key = screenKey(scene, phone, [{ at: facePoint(brody, 0.45, -0.1), k: params.bk ?? 26 }, { at: miloFace, k: 16 }], { rect: params.rect ?? 5, point: params.pt ?? 2.2, screen: 0.75, angle: 0.42 });
  coldNight(scene, { fill: params.fill ?? 1.8, fillPos: V(-2.5, 7.0, -1.5), fillAt: V(0.5, 3.0, -9.5), rim: params.rim ?? 14, rimPos: V(-1.0, 8.8, -13.6), rimAt: V(1.7, 5.8, -10.0), rimAngle: 0.35 });
  const spill = new THREE.PointLight(0x8fb0f0, params.spill ?? 1.6, 6, 1.6); spill.position.copy(PP).add(V(0.6, 1.9, 0)); scene.add(spill);
  // the screen's bounce off the hallway's left wall: a faint cold lift on the front of his raised hand
  const bounce = new THREE.PointLight(0x7f95c8, params.bo ?? 1.2, 3.5, 1.6); bounce.position.set(-1.4, 5.0, -9.2); scene.add(bounce);
  L0 = { screen: phone.userData.screen.material.emissiveIntensity, rect: key.rect.intensity, point: key.point.intensity, keys: key.keys.map((s) => s.intensity), spill: spill.intensity };
  finishMetal(scene, envTex, 2.5);

  camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, NEAR, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK); camera.updateMatrixWorld(true);
  const t0 = still ?? 0;
  setState(t0);
  report(params, camera, W, H, { brodyHead: headWorld(brody), mouthL, handL: handPos(br.armL, 0.2), band: handPos(br.armR, 0.6), phone: PP, miloHead: headWorld(milo), hingeTop: V(3.45, 7.4, -10.1) });
  if (params.report) {
    const px = (v) => { const p = v.clone().project(camera); return `(${((p.x + 1) / 2 * W).toFixed(0)}, ${((1 - p.y) / 2 * H).toFixed(0)})`; };
    for (const f of (params.checkFrames || [0, 1, 3, 6, 20, 29, 33, 36, 41, 44, 48])) {
      setState(F(f));
      const hand = handPos(br.armL, 0.2), face = facePoint(brody, 0.62, -0.1);
      console.error(`CHECK f${f} head ${px(headWorld(brody))} handL ${px(hand)} hand-face ${hand.distanceTo(face).toFixed(3)} PARTS ` + JSON.stringify(partHits('brody', brody, { couch, closet: ud.closet, milo })) + ' armL-head ' + vertDepth(br.armL, br.head).toFixed(3) + ' armL-milo ' + vertDepth(br.armL, milo).toFixed(3) + ' torso-couch ' + vertDepth(br.torso, couch).toFixed(3));
    }
    setState(t0);
  }
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0009, maxblur: 0.006 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.95 }, fps });
  const subs = (f) => (f <= 3 ? 3 : f >= 27 && f <= 40 ? 2 : 1);
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(tt) {
      const t = still ?? tt;
      setState(t);
      live.bokehPass.uniforms.focus.value = focus;
      live.frame(t, setState, params.mb ?? subs(frameAt(t, fps)));
    },
  };
}
