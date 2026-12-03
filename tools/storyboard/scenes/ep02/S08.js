// S08 (B11 0:19.32-0:21.12, 1.80 s = 54 frames; B13 0:22.90-0:24.94, 2.04 s = 61 frames): the two-shot at the OPEN
// closet from the front-door side, static. Two takes on one locked-off setup (S07's B12 cuts in between).
// B11: Brody, at the closet, turns and beams a big proud thumbs-up at Milo. Milo, flashlight in hand (the phone held
//   low in his right hand, its LED on Brody), slowly turns his head and gives the camera a flat look (miloDeadpan).
//   The thumbs-up is on Brody's LEFT hand (the one nearer Milo) so the rigid arm never crosses his printed grin; his
//   wristband stays on show on the hanging right arm. A block thumb is added for this one gesture (B3 keeps thumbs to
//   hand-only inserts: flagged). The tally stamp 'RULE 4: BROKEN' is a 2D overlay (not in the 3D).
// B13: Brody does the math with one pointing arm (rigid block arm, no fingers): coats ('Okay.', right arm into the
//   closet), Milo ('Which Milo', left arm), coats ('has my nuggets?'). Head tilted, genuinely puzzled in the body only
//   (his printed grin never changes). Milo watches him, flat, three-quarters to the lens. Snap punch-in to 122% on
//   'nuggets' (a digital crop, PIL, not a camera move).
// Approved composition: the camera stands near the front door by the left wall (x -3.0, z -13.6, past the coat hooks),
//   eye a little above the boys' heads (y 6.0), fov 76, looking back up the hallway toward the living room and across
//   at the closet: the open leaf (it swings toward the front door) is a slatted slab down the left edge, its knob edge
//   clear of the boys; Brody stands by the closet's knob jamb (1.9, -7.2), Milo across from him (-1.6, -6.4), both full
//   figure, heads in the upper middle (y ~0.40-0.45 of the frame), the dark living-room opening behind them. Both
//   are cheated open to the lens. Arm cheat: the thumbs-up and the Milo point aim at Milo pulled 30-40% toward the
//   lens, so on screen they point at him while the fist passes in front of him (they stand 3.5 apart; a rigid arm is
//   2.3 long). Checked contact-free (vertex hit test: Brody vs the closet, the leaf, Milo).
// START = END (static camera). Stills: S08.png = the B11 key pose (f24: the thumbs-up held, Milo's look landed in the
//   lens); S08-b13.png = B13's 'Which Milo' point (f22); S08-punch = the 'nuggets' pose (f44, back at the coats)
//   rendered with params {beat: 13, point: 'coats'} and cropped 122% on Brody (the crop is done in PIL).
// LIGHT: Milo's cold #f4f7ff flashlight (the key) from the phone at his hip onto Brody's chest and chin (he faces half
//   into it); a faint volumetric cone. Its bounce off the closet's white trim comes back softly onto Milo's face (a
//   weak cold area light at the opening). Cold night fill from the living room (behind them), a cold top light from
//   the front-door end (on their faces: they face this way). Fog on (a medium).
// DoF: focus between the two heads, a small aperture (both readable); bloom only on the phone screen and LED.
// Screen direction: we look +z (a little toward +x); screen left = +x (the closet wall), screen right = -x.
//
// ANIMATION PLAN (local frames at 30 fps; events from edit/timeline.json; CAMERA LOCKED OFF in both takes (comedy
// beats); DoF focus between the two heads, recomputed every frame; Brody never blinks; Milo keeps his ONE decal here
// (miloDeadpan) and does not blink: the flat look is the joke; no lip-sync)
//  S08a (B11, 54 frames) "Rule four. Broken on my behalf." (narrator)
//   f0      the cut lands mid-rise: Brody's LEFT arm (thumb block on its fist) is ~60% of the way up from his side
//           (the 0.2 s anticipation dip happened across the cut, in S06b's time); Milo's head ~92% turned to the lens
//   f1      thumbs-up APEX: the arm 6% past its aim (toward Milo, cheated toward the lens), chin up 0.1; settles to the
//           hold by f8 (EASE.inOut). Proud chest-out: body pitches back 0.06 over f3-f12, then a happy bounce of the
//           torso (0.02, 1.8 Hz) and calm breathing to the end. Brody's arm stays >= 55 px clear of Milo on screen.
//   f6      deadpan: Milo's head turn (a 1.1 s sine turn from Brody to the lens, started 0.9 s before the cut) LANDS on
//           f6 with zero velocity. The overshoot of C3 is left out on purpose: a comic look lands dead still. From f6 to
//           the last frame Milo is DEAD STILL (his whole pose, breathing and phone frozen at f6's state).
//   f20     stamp (edit only: the stamp slams on with a small shake in the edit): nothing in the 3D, no camera shake.
//   mb: f0-f2 5 (the thumbs-up snap), f3-f12 2 (settle, end of the turn), then 2 (Brody's bounce)
//  S08b (B13, 61 frames) "Okay. Which Milo has my nuggets?" (Brody). Word times: Okay f1-f9, Which f9, Milo f18,
//   has f26, my f31, nuggets f36-f50.
//   f0      neutral: arms down, body 0.1 rad toward Milo, head between the lens and Milo, a slight puzzled tilt.
//   f2-f6   "Okay." nod (head pitch +0.07, apex f5).
//   f3-f6   anticipation for point-1: the RIGHT arm draws back 12% of its swing, the body counter-turns a hair.
//   f9      point-1 APEX (bwip): the right arm (wristband) snaps out at the coats (into the closet, screen left), 5% past
//           (an in-out snap whose apex sits 0.4 frame after f9, so the arm's VISIBLE part, which ends behind the open
//           leaf, arrives ON f9, not f8; same for point-3 on f31),
//           settles by f15; body swivels to -0.05 (a 0.04 micro-hop lifts the feet while it swivels: no foot slide),
//           head tilt flips to -0.24.
//   f13-f19 the right arm drops back to his side.
//   f10-f16 anticipation for point-2 (left arm draws back);  f19 point-2 APEX (bwip): the LEFT arm snaps at Milo's chest
//           (cheated toward the lens), 5% past, settles by f25; NO CONTACT: the fist stays >= 55 px short of Milo on
//           screen on every frame (measured, params.gap: 61-67 px over f18-f26); the arm is foreshortened toward the
//           lens (85% of the way from Milo's chest to the lens) and the body swivels to +0.5, head tilt +0.24. Milo glances down
//           at the fist (head pitch +0.09, f19-f23), holds, and back up by f35.
//   f25-f31 the left arm drops;  f22-f28 anticipation for point-3;  f31 point-3 APEX (bwip): the right arm snaps back to
//           the coats, 5% past, settles by f37; body back to -0.05, tilt -0.24 (= the approved S08-punch pose).
//   f36     punch-nuggets (edit only: 122% crop on Brody) on "nuggets": a chin-up head bob (pitch -0.07, tilt -0.06)
//           APEX on f36, eased back by ~f47. Brody stays inside the punch-in crop (measured, see the report).
//   f37-f60 hold the point at the coats; calm breathing; Milo flat, breathing slowly.
//   mb: f6-f10, f16-f20, f28-f32 6 (the snaps), f0-f5, f11-f15, f21-f27, f33-f47 2, f48-f60 1 (hold)
// BLOCKING NOTE (step-4 fix): Milo holds the phone low at his hip in his right hand, as in the approved stills, but
//   standing 0.3 further from Brody (x -1.85) with a short reach (0.2 toward the beam, 0.1 toward the lens), so his
//   arm and phone read on screen (they were hidden behind his torso) and the phone stays >= 42 px clear of Brody's
//   hanging hand (measured at 1080 per frame: S08a >= 44 px, S08b 42-55 px). The phone is rolled so its LED end sits
//   out of his fist and faces halfway between Brody's chest and the lens (a 1.8x LED glint that reads at 540 px); the
//   beam still lands on Brody's chest. No part of either boy intersects the other on any checked frame.
//   Not done (polish): bringing Brody's coats arm out from behind the open leaf. Every aim that clears the leaf on
//   screen passes his fist through the leaf in 3D, so the arm keeps ending behind it.
// params (still mode, render.js): { beat: 11 } -> S08a f24; { beat: 13, point: 'milo' } -> S08b f22;
//   { beat: 13, point: 'coats' } -> S08b f44. (animate.js / render_timeline): { segment: 'S08a'|'S08b', seg, dur, fps }.
//   params.gap prints the screen gap (px at 1080x1920) between Brody's arms and Milo per frame, and Brody's box at f36.
import * as THREE from 'three';
import { makeApartment2, flashlightRig, CLOSET } from '../../lib/ep02-set.js';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS, pose } from '../../lib/figures.js';
import { report, aimLimb, handPos, phoneGlow } from '../../lib/helpers-g4.js';
import { liveBake, wobble, breath } from '../../lib/anim-g4.js';
import { nightLook, underlitDecal, blockThumb, phoneInHand, figBox, hits } from '../../lib/ep02-g0410.js';
import { F, gesture, look, hop, subframes, turnDir, restDir, aimAlong, dirTo, screenGap, screenBox, toPx, clamp01, lerp, remap, EASE } from '../../lib/ep02-anim-s04-10.js';

export const CAMERA = { pos: [-3.0, 6.0, -13.6], target: [0.5, 4.0, -7.4], fov: 76, label: 'two-shot at the open closet from the front-door side' };
export const PUNCH = { tag: 'punch', from: 'params {beat:13, point:"coats"}', zoom: 1.22, centre: 'Brody\'s head', what: 'Brody on "nuggets"' };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export default async function ({ W, H, params, renderer }) {
  // segment / still mapping
  let seg = params.seg || (params.segment === 'S08b' ? 'b' : params.segment === 'S08a' ? 'a' : null);
  let stillT = null;
  if (!seg) {
    const beat0 = params.beat ?? 11;
    seg = beat0 === 13 ? 'b' : 'a';
    stillT = params.t ?? (seg === 'a' ? F(24) : (params.point === 'coats' ? F(44) : F(22)));
  }
  const scene = new THREE.Scene();
  const apt = makeApartment2(seg === 'b' ? 'B13' : 'B11', { ceilingLights: false });
  scene.add(apt);
  nightLook(renderer, scene, apt, { hemi: params.hemi ?? 0.25, fog: 0.012, env: 0.2 });

  const camera = new THREE.PerspectiveCamera(params.fov ?? CAMERA.fov, W / H, 0.05, 200);
  camera.position.set(...(params.cp || CAMERA.pos)); camera.lookAt(...(params.ct || CAMERA.target));
  camera.updateMatrixWorld(true);
  const camPos = camera.position;

  // ---- the boys (approved blocking)
  const BP = V(1.9, 0, -7.2), MP = V(params.mx ?? -1.85, 0, params.mz ?? -6.4);
  const brody = makeBrody({ sandals: false }); brody.position.copy(BP); scene.add(brody);
  const milo = makeMilo(); milo.position.copy(MP); scene.add(milo);
  setFace(milo, FACE_VARIANTS.miloDeadpan); underlitDecal(milo); underlitDecal(brody);
  const r = brody.userData.rig, m = milo.userData.rig;
  const clampHead = (a) => Math.max(-1.15, Math.min(1.15, wrap(a)));
  const coatsPt = V(4.7, 5.1, -8.25);
  const toMilo = yawTo(BP, MP), toCamB = yawTo(BP, camPos);
  const between = (a, b, k) => a + wrap(b - a) * k;

  // ---- Milo: faces Brody cheated 0.4 to the lens; the phone in his right hand, LED on Brody's chest
  const toBrody = yawTo(MP, BP), toCamM = yawTo(MP, camPos);
  milo.rotation.y = toBrody + 0.4;
  const M_LEGS = { legL: [0.02, 0, 0.02], legR: [-0.02, 0, -0.02], armL: [0.02, 0, 0.06] };
  pose(milo, M_LEGS); scene.updateMatrixWorld(true);
  const BEAM = V(BP.x - 0.1, 4.15, BP.z);
  const msh = m.armR.getWorldPosition(new THREE.Vector3());
  const M_PHONE_AIM = msh.clone().addScaledVector(BEAM.clone().sub(msh).setY(0).normalize(), params.reach ?? 0.2).add(V(0, params.pdrop ?? -1.5, 0))
    .addScaledVector(camPos.clone().sub(msh).setY(0).normalize(), params.pcam ?? 0.1);
  aimLimb(m.armR, M_PHONE_AIM, 0);
  // the phone's back (LED) faces between Brody's chest and the lens, so the LED glint reads from here; the beam itself
  // (a separate spot from the LED) still lands on Brody's chest
  const phone = phoneInHand(scene, m.armR, BEAM.clone().lerp(camPos, params.ledk ?? 0.5), { along: params.palong ?? 0.05, roll: params.proll ?? Math.PI }); // LED end out of the fist
  m.armR.attach(phone); // it rides the hand from now on
  phoneGlow(phone, { rect: 1.2, point: 0.8, dist: 3 });
  const fl = flashlightRig(scene, phone, { target: BEAM, intensity: params.fl ?? 14, angle: 0.36, penumbra: 0.8, spill: 0.22, coneOpts: { radius: 0.4, strength: params.cone ?? 0.08, length: params.coneL ?? 1.8 } });
  if (fl.led) fl.led.scale.setScalar(params.ledS ?? 1.8); // a glint that reads at phone size
  const mYawLens = clampHead(toCamM - milo.rotation.y), mYawBrody = clampHead(toBrody - milo.rotation.y);
  const mYawB13 = clampHead(toBrody + wrap(toCamM - toBrody) * 0.35 - milo.rotation.y);

  // ---- Brody's aims (world points, fixed): computed once from the approved still poses
  const headAt = (fig) => fig.userData.rig.head.getWorldPosition(new THREE.Vector3());
  const mHead0 = headAt(milo);
  const THUMB_AIM = mHead0.clone().add(V(0, params.tup ?? 0.3, 0)).lerp(camPos, params.tk ?? 0.55);
  const COATS_AIM = coatsPt.clone().add(V(0, params.cdy ?? -1.0, 0)).lerp(camPos, params.ck ?? 0);
  const MILO_AIM = mHead0.clone().add(V(0, params.py ?? -1.0, 0)).lerp(camPos, params.pk ?? 0.85);
  const thumb = seg === 'a' ? blockThumb(r.armL, { side: params.tside ?? -1, len: params.tlen ?? 0.5 }) : null;
  const R_REST = [0.02, 0, -0.05], L_REST = [0.02, 0, params.lz ?? -0.03], L_REST_C = [params.lcx ?? -0.05, 0, -0.04];

  // ---- fills: the beam's bounce off the closet back onto Milo, cold fill from the living room, rim from the front door
  const bounce = new THREE.RectAreaLight(0xdfe6f4, params.bounce ?? 1.4, 3, 5); bounce.position.set(3.3, 4.6, -8.3); bounce.lookAt(MP.x, 4.6, MP.z); scene.add(bounce);
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cold ?? 2.0, 8, 6); cold.position.set(-1.5, 6.5, -2.0); cold.lookAt(0.5, 3.5, -9.0); scene.add(cold);
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 16, 18, 0.6, 0.9, 1.5); rim.position.set(-0.8, 8.6, -13.2); rim.target.position.set(0.6, 4.6, -6.9); scene.add(rim, rim.target);

  // ------------------------------------------------------------------ pose for time t (pure)
  const T_DEAD = F(6);
  function poseMilo(t) {
    let yaw, pitch;
    if (seg === 'a') {
      t = Math.min(t, T_DEAD); // dead still from the landed look on
      const k = look(t, T_DEAD - 1.1, T_DEAD);
      yaw = lerp(mYawBrody, mYawLens, k); pitch = lerp(0.02, 0.05, k);
    } else {
      // B13: flat, three-quarters to the lens; a glance down at the fist pointed at him, and a hair toward the coats
      const down = gesture(t, F(23), { pre: 0.0, rise: 0.13, antic: 0, over: 0.0, settle: 0.01, hold: 1, rel: [F(29), F(35)], ease: EASE.inOut });
      const toCoats = clamp01(gesture(t, F(12), { pre: 0, rise: 0.2, antic: 0, over: 0, settle: 0.01, rel: [F(17), F(23)], ease: EASE.inOut }))
        + clamp01(gesture(t, F(35), { pre: 0, rise: 0.25, antic: 0, over: 0, settle: 0.01, ease: EASE.inOut }));
      yaw = mYawB13 + 0.07 * toCoats; pitch = 0.02 + 0.09 * down;
    }
    pose(milo, { ...M_LEGS, body: [0, 0, 0] });
    m.body.position.set(0, 0, 0);
    m.head.rotation.set(pitch, yaw, 0);
    breath(milo, t, { amt: 0.7, rate: 3.3, seed: 0.8 });
    milo.updateMatrixWorld(true);
    aimLimb(m.armR, M_PHONE_AIM.clone().add(V(0, m.body.position.y, 0)), 0); // the phone hand rides the breath
  }

  // Brody: body yaw offsets (rad, relative to facing the lens), head looks, tilts
  const Y_NEU = 0.1, Y_COATS = -0.05, Y_MILO = params.ym ?? 0.5;
  const LOOK_NEU = between(toCamB, toMilo, 0.55), LOOK_COATS = between(toCamB, toMilo, 0.45), LOOK_MILO = between(toCamB, toMilo, 0.7);
  const snapOpts = { pre: 0.2, rise: 0.1, antic: 0.12, over: 0.05, settle: 0.2 };
  function poseBrody(t) {
    let bodyY, look_, tilt, pitch, lean, lift = 0;
    let kR = 0, kL = 0;
    if (seg === 'a') {
      kL = gesture(t, F(1), { pre: 0.2, rise: 0.1, antic: 0.1, over: 0.06, settle: 0.25, ease: EASE.smooth });
      bodyY = 0.5; look_ = between(toCamB, toMilo, 0.6); tilt = 0.06;
      const proud = EASE.inOut(remap(t, F(3), F(12)));
      pitch = -0.1 - 0.04 * clamp01(gesture(t, F(1), { pre: 0.1, rise: 0.08, antic: 0.2, over: 0, settle: 0.3, hold: 0 }));
      lean = -0.06 * proud - 0.02 * proud * Math.max(0, Math.sin(2 * Math.PI * 1.8 * (t - F(12))));
    } else {
      // point-1 / point-3: the coats arm ends its travel behind the open leaf, so its visible part used to land a frame
      // early (on f8 / f30). An in-out snap whose apex sits 0.4 frame after the bwip frame puts the visible arrival ON
      // f9 / f31 (99% of the apex there; the 5% overshoot settles from f10 / f32)
      const SH = (params.kshift ?? 0.4) / 30, kOpts = { ...snapOpts, ease: EASE.inOut };
      kR = gesture(t, F(9) + SH, { ...kOpts, rel: [F(13), F(19)] }) + gesture(t, F(31) + SH, kOpts);
      kL = gesture(t, F(19), { ...snapOpts, rel: [F(25), F(31)] });
      const wc = kR, wm = kL; // body and head follow the pointing arm (overshoot and anticipation included)
      bodyY = Y_NEU + (Y_COATS - Y_NEU) * wc + (Y_MILO - Y_NEU) * wm;
      // whichever way he swivels, the head follows; the puzzled tilt flips
      const cw = clamp01(wc), mw = clamp01(wm);
      look_ = LOOK_NEU + wrap(LOOK_COATS - LOOK_NEU) * cw + wrap(LOOK_MILO - LOOK_NEU) * mw;
      tilt = -0.1 + (-0.24 + 0.1) * cw + (0.24 + 0.1) * mw;
      const nod = gesture(t, F(5), { pre: 0, rise: 0.1, antic: 0, over: 0, settle: 0.2, hold: 0, ease: EASE.inOut });
      const nug = gesture(t, F(36), { pre: 0.08, rise: 0.1, antic: 0.25, over: 0, settle: 0.37, hold: 0, ease: EASE.out });
      pitch = 0.03 + 0.07 * nod - 0.07 * nug; tilt += -0.06 * nug;
      lean = 0.03;
      // micro-hop while swivelling (the feet leave the floor instead of sliding)
      lift = 0.04 * (hop(t, F(6), F(11)) + hop(t, F(16), F(21)) + hop(t, F(28), F(33)));
    }
    brody.position.set(BP.x, lift, BP.z);
    brody.rotation.y = toCamB + bodyY;
    pose(brody, { legL: [0.03, 0, 0.03], legR: [-0.03, 0, -0.03], body: [lean, 0, 0], armR: R_REST, armL: (seg === 'b' && clamp01(kR) > 0) ? L_REST.map((v, i) => lerp(v, L_REST_C[i], clamp01(kR))) : L_REST });
    r.body.position.set(0, 0, 0);
    r.head.rotation.set(pitch, clampHead(look_ - brody.rotation.y), tilt);
    breath(brody, t, { amt: 0.6, rate: 3.1, seed: 2.4 });
    brody.updateMatrixWorld(true);
    // the pointing arms: rest direction -> aim direction, blended by the gesture weight (k < 0 = anticipation)
    if (Math.abs(kL) > 1e-4) {
      const aim = seg === 'a' ? THUMB_AIM : MILO_AIM;
      aimAlong(r.armL, turnDir(restDir(r.armL, L_REST), dirTo(r.armL, aim), kL), params.btw ?? 0);
    }
    if (Math.abs(kR) > 1e-4) aimAlong(r.armR, turnDir(restDir(r.armR, R_REST), dirTo(r.armR, COATS_AIM), kR), 0);
    brody.updateMatrixWorld(true);
  }

  const tgt = new THREE.Vector3(), mid = new THREE.Vector3();
  let live = null;
  function setState(t) {
    poseMilo(t); poseBrody(t);
    fl.update(tgt.copy(BEAM));
    if (live) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(mid.copy(headAt(brody)).lerp(headAt(milo), 0.5));
  }
  setState(stillT ?? 0);
  scene.updateMatrixWorld(true);
  report(params, camera, W, H, { brodyHead: headAt(brody), miloHead: headAt(milo), brodyHandR: handPos(r.armR), brodyHandL: handPos(r.armL), phone: phone.getWorldPosition(V(0, 0, 0)), coats: coatsPt, brodyFeet: BP });
  if (params.gap) {
    const frames = params.hitf || (seg === 'a' ? [0, 1, 2, 3, 5, 8, 12, 20, 30, 53] : [0, 9, 12, 16, 17, 18, 19, 20, 21, 22, 24, 26, 28, 31, 36, 44, 60]);
    const out = [];
    for (const f of frames) {
      setState(F(f)); scene.updateMatrixWorld(true);
      const g = screenGap(camera, W, H, [r.armL, r.armR], [milo]) * 1080 / W;
      out.push(`f${f}:${g.toFixed(0)}`);
    }
    console.error('GAP brodyArms-milo (px@1080) ' + out.join(' '));
    if (params.gap > 1) { setState(F(params.gapf ?? 0)); scene.updateMatrixWorld(true);
      for (const [n, o] of Object.entries({ head: m.head, torso: m.torso, armL: m.armL, armR: m.armR, legL: m.legL, legR: m.legR, phone }))
        for (const [bn, bo] of Object.entries({ bArmL: r.armL, bArmR: r.armR, bTorso: r.torso, bHead: r.head }))
          console.error(`  ${n}-${bn}: ${(screenGap(camera, W, H, [bo], [o]) * 1080 / W).toFixed(0)}`); }
    if (seg === 'b') {
      setState(F(36)); scene.updateMatrixWorld(true);
      const bx = screenBox(camera, W, H, [brody]).map((v) => Math.round(v * 1080 / W));
      console.error('BRODY f36 box (px@1080) ' + JSON.stringify(bx) + ' head ' + JSON.stringify(toPx(camera, 1080, 1920, headAt(brody))));
    }
    const uniq = (l) => [...new Set(l.map((h) => JSON.stringify([h[0], h[1], +h[2].toFixed(2), h[3]])))].slice(0, 6);
    for (const f of frames) { setState(F(f)); console.error(`HITS f${f} closet ` + JSON.stringify(uniq(hits(brody, apt.userData.closet, { verts: true }))) + ' boys ' + JSON.stringify(uniq(hits(brody, milo, { verts: true })))); }
    setState(stillT ?? 0);
  }

  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(headAt(brody).lerp(headAt(milo), 0.5)), aperture: params.ap ?? 0.0005, maxblur: 0.005 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  const MB = seg === 'a' ? [[0, 2, 5], [3, 12, 2]] : [[6, 10, 6], [16, 20, 6], [28, 32, 6], [0, 5, 2], [11, 15, 2], [21, 27, 2], [33, 47, 2]];
  const MBDEF = seg === 'a' ? 2 : 1;
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.58 }, exposure: params.exp ?? 1.25,
    update(t) {
      const tt = stillT ?? t;
      live.frame(tt, setState, params.mb ?? (stillT !== null ? 1 : subframes(tt, MB, 30, MBDEF)));
    },
  };
}
