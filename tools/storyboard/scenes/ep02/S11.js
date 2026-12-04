// S11 (Part 2 story v2; B15 0:50.05 -> B18 until its late third knock at 1.85 s = 0:60.89, 10.84 s in one locked
// take): MEDIUM from behind the couch's left end in the pitch dark ('dark' ambient). A local three.js storyboard
// mockup (not AI output).
// Composition (REF-V2 DARK-WIDE's angle, moved back to the living room's back wall and a little wider): the lens stands
// behind the couch, high, over its back, looking toward the hallway. Brody asleep on the couch in the foreground, his
// head on the folded throw on the left arm and turned toward the lens (the eyes-closed decal just readable, face at
// ~(402, 917) of 1080x1920, above the caption band). Review fix: the lens is 0.8 higher, Brody lies 0.7 forward on the
// seat and rolled a hair toward us, so the backrest's top now clearly overlaps his near side (his sleeve and band
// arm pass behind it) instead of kissing his silhouette (the tangent). (A cushion strip between them can't show from
// any lens behind the couch: the seat within ~1.3 units of the backrest is hidden behind its top, and he is wider.) Beyond him the black
// hall mouth (fog takes the hall's depth to black; the open closet's louvered leaf a faint shape on its right; Milo on
// the hall floor deep inside, lost in the dark; the ceiling light's dome just out of the top of frame), and Milo's bedroom door a dim shape on its LEFT, a few steps from the
// couch (the door x ~51-396, the knob's brass at ~(343, 629)). Why this far back: when Brody sits up in B18 his head
// rises over the couch's middle; from here it lands right of the hall mouth's left jamb (head ~(817, 615); the jamb
// x ~514), so the bedroom door and the left part of the hall mouth stay clear for B18's red arrow (hall mouth -> door).
// Clear zone for B17's 'RULE 4: BROKEN' stamp (~610x250 px at rest): x ~300-910, y ~240-470 (the door's upper right,
// the wall, the hall mouth's top; no heads).
// FRAMES (stills; params.tag):
//   ''     S11.png      B15 t 0: Brody asleep, eyes shut; the bedroom door PLAIN (the state has no peephole before B18).
//   'b16'  S11-b16.png  B16 t 0.9: still asleep, eyes shut, he answers ('Couch, bro.') and his LEFT arm is lifted lazily.
//   'b18'  S11-b18.png  B18 t 1.35: sat up on the second knock (sit 0.75-1.35 s). Review fix: his hips stay on the seat
//                       cushion; he swings round about them to face the bedroom door (legs out over the seat's front
//                       edge), leaning a little toward it, his head lifted to it: we see his back at 3/4, the beanie
//                       pointed at the door (screen left). The new peephole on the door (from 0.2 s) catches a little
//                       light. (His decal swaps to awake on 0.75 s; it faces the door, away from the lens.)
//   'end'  S11-end.png  B18 t 1.80: the end of the slow push-in, just before the late third knock (the cut at 1.85 s);
//                       the same pose as b18.
// MOTION PLAN (step 4):
//   camera   LOCKED OFF with a very slow linear dolly-in toward LOOK over the whole 10.84 s (PUSH of the lens-to-target
//            distance), so the long dark hold stays alive. Never shaken.
//   B15      'Bro? Where you at?' (GUEST in Brody's voice, from the closet's back wall): Brody stirs, a small head roll
//            toward the lens and back (~0.08 rad) on 'at'.
//   B16      0.8 s silence, then 'Couch, bro.': eyes stay shut (the asleep decal), the left arm lifts lazily 0.3-0.9 s and
//            stays up through the line, sinks back over B17's first second.
//   B17      the stamp on 'voice' (the edit), then a still hold; only the push moves.
//   B18      knocks at 0.20 / 0.75 / 1.85 s on the bedroom door (the leaf jolts with each: state.knock). The peephole is
//            on the door from 0.20 s (the edit's red arrow draws from the hall mouth to the door on that knock). Brody
//            sits up 0.75-1.35 s (EASE.inOut), swinging round to face the door and turning his head to it from the
//            second knock (0.75 s); the decal swaps to awake on 0.75 s; cut on the third knock.
// ANIMATION (step 4; edit/timeline.json wins over the plan above; lib/ep02v2-anim-g4.js s11Motion). S11 = episode
//   frames 1502-1826 (50.067-60.900), 325 frames, one take; beat time = local + beat_t0 (B15 +0.0167, B16 -2.3533,
//   B17 -3.8633, B18 -8.9733). The scene is built once; update(T) re-poses it (still mode is unchanged). Local frames:
//   all      the push: u = (local + 0.0167) / 10.84 (the stills' takeU), linear, focus on Brody's head every frame.
//            Asleep idle life: a 3.27 s breath (the torso 0.007 rad about the hips), 0 on f0 and f98 (the stills).
//   f9       copy-closet ('Bro?'): nothing moves.
//   f38-f57  stir: from 'you' the head rolls toward the lens, apex 0.08 rad ON f45 ('at'), back by f57; the left hand
//            shifts on the seat (f39-f50) and stays there. 2 sub-frames. Then stillness to 'Couch,'.
//   f78-f98  lazy-arm ('Couch,'): the left arm lifts lazily (sine), first moved frame f78, fully up f98 (= S11-b16);
//            eyes shut throughout (asleep decal). Held up through the line. 2 sub-frames.
//   f116-f146 arm-down: sinks back from f116 (B17 0.0), on the seat by f146 (the edit's stamp frame); then a still
//            hold, only the push and the breath move.
//   f275     knock-1: the leaf jolts (doorKnock: full on the frame, a short rattle, gone by ~f281; 3 sub-frames f275-f278)
//            and the new peephole is on the door from this frame. He sleeps on.
//   (fix pass) the knock jolt is KNOCK_AMP 7x S01's with a 0.1 s ring (it was invisible in this medium shot); the stir roll 0.15 rad
//            and the hand shift 1.65x (they read at phone size); on knock 2 the head snaps away from the lens first
//            (HEAD_AWAY 1.0 rad, f292-f296, ease-out) and the rise starts 2 frames later (f294), so the grin never lifts
//            into view facing the lens; f310 (S11-b18) and f323 (S11-end) are unchanged.
//   f292     knock-2: the leaf jolts; his decal swaps to awake ON f292 (whole decal, one frame); the breath stops.
//   f292-f310 the sit-up: the torso rises about the hips first with a startle (fast start), the swing round to the
//            door (2.35 rad about the hips) follows from f293 (his back clears the backrest: checked with oriented
//            boxes, params.check), the head turns to the door f293-f307, the hands come down to the seat f292-f306.
//            Motion blur 4 / 8 (f293-f301) / 6 (f302-f306) / 4 sub-frames. Lands ON f310 = S11-b18.
//   f310-f324 dead still (a held breath), only the push: f323 = S11-end; the cut to S01b on the late third knock.
// LIGHT: the 'dark' ambient only (darkAmbient: a faint cold soft fill from above and behind the lens, held fixed at the
//   take's start position so the light does not change with the push; no lamp, no moon, no phone light). Review fix:
//   fill 2.6 (was 1.6), so the bedroom door sits at the dark section's common level (door mid-tone luma ~30). Fog 0.05 (near
//   black) swallows the hall's depth, so the hall mouth reads black and the bedroom door a dim shape. The propped
//   phone lies dead in the hall. The bedroom door's brass (knob, and the peephole from B18) catches a little light
//   (softBrassEnv + peepholeGleam 0.6, as S01/S12).
// CHARACTER LOCKS (figures.js): Brody 1.1/1.08/1.1, red-orange beanie, yellow shirt, red shorts, white sneakers
//   (sandals: false), the orange wristband on his RIGHT wrist (along the couch back); asleep = BRODY_ASLEEP decal.
//   Milo on the hall floor against the coat-hook wall, both hands over his mouth (B14 on), a dim shape.
// params (still mode): { tag, beat, t, cam, look, fov, push, u, fill, hemi, at, fog, exposure, lazy, sit, bz, swing, lean,
//   scoot, roll, faceTo, gleam, brass, ap, report }
// params (animation, render_timeline.py): { segment: 'S11' } (+ knockAmp, stirRoll, sub, check: the collision report, report)
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { setupState, brodyAsleepPose, proppedPhoneRig, miloHandsOverMouth, peepholeGleam, BEATS_V2, PEEPHOLE_BEDROOM, BEDROOM_KNOB } from '../../lib/ep02v2-set.js';
import { softBrassEnv, litMetal } from '../../lib/ep02v2-s0107.js';
import { setV2, darkLook, miloOnFloor, matteFace, lookAt, shotBake, pixels, V, clamp01 } from '../../lib/ep02v2-s0813.js';
import { EASE, lerp } from '../../lib/anim-g4.js';
import { G4_TIMES, g4Segment, s11Motion, subFramesS11, invInOut, meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';

const CAM = V(0.0, 9.3, 9.8), LOOK = V(-3.0, 0.3, -2.5), FOV = 68; // review fix: 0.8 higher, pitched down a hair (was y 8.5, look y 1.3)
const PUSH = 0.06;                          // the dolly over the whole take, as a fraction of the CAM-LOOK distance
const BZ = -0.7;                            // Brody a little forward on the seat, off the backrest (a cushion strip shows)
const ROLL = 0.1;                           // asleep: rolled a hair toward the lens (was the lib's -0.2, chest to the room): his
                                            // right arm drops, so the backrest clearly overlaps his near side (no tangent)
const SWING = 2.35;                         // B18: the sit-up swings him about his hips to face the bedroom door
const LEAN = -0.2;                          // B18: sat up, leaning a little forward toward the door (alert)
const SCOOT = 0;                            // (spare) a shuffle along the seat as he comes up
const DOOR_LOOK = BEDROOM_KNOB.clone().lerp(PEEPHOLE_BEDROOM, 0.5); // B18: his head on the knocking door
const STIR_ROLL = 0.15, STIR_SIGN = -1;    // B15 'at': the head rolls toward the lens and back (animation; fix pass: 0.08 -> 0.15, it reads at phone size)
const HAND_SHIFT = [-0.16, -0.3];          // B15: the left hand's shift on the seat (armL rotation x, z; animation; fix pass: 1.65x, it reads)
const HEAD_AWAY = 1.0;                     // B18 knock 2 (fix pass): the head snaps away from the lens (+yaw) before he rises
const KNOCK_AMP = 7;                       // fix pass: the bedroom door's knock jolt in this medium shot (1 = S01's XCU value,
                                           // which moved the leaf ~0 px here; 7: the leaf, knob and peephole jump ~6-8 px at 1080x1920)
const BREATH_RAD = 0.007;                   // the sleeper's breath: the torso about the hips (animation)
const TAGS = { '': ['B15', 0], b16: ['B16', 0.9], b18: ['B18', 1.35], end: ['B18', 1.8] };
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'medium from behind the couch in the dark: Brody asleep, the black hall mouth, the bedroom door a dim shape on its left (locked off, slow push-in)' };

function takeU(beat, t) { // 0..1 through S11's take (B15 start -> B18 1.85 s)
  const b15 = BEATS_V2.find((b) => b.id === 'B15'), b = BEATS_V2.find((x) => x.id === beat), b18 = BEATS_V2.find((x) => x.id === 'B18');
  return clamp01((b.t0 + t - b15.t0) / (b18.t0 + 1.85 - b15.t0));
}

export default async function ({ W, H, params, renderer }) {
  const seg = g4Segment(params); // 'S11' = the animated take (render_timeline.py); null = still mode (render.js tags)
  const tag = params.tag || '';
  const [beat, t] = seg ? ['B15', 0] : [params.beat || (TAGS[tag] || TAGS[''])[0], params.t ?? (TAGS[tag] || TAGS[''])[1]];
  const s = setupState('S11', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const door = apt.userData.bedroomDoor;
  const cam0 = params.cam ? V(...params.cam) : CAM, look = params.look ? V(...params.look) : LOOK;
  const u = params.u ?? takeU(beat, t);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(cam0).lerp(look, (params.push ?? PUSH) * u); camera.lookAt(look); camera.updateMatrixWorld(true);

  // Milo deep in the hall: on the floor against the coat-hook wall, both hands over his mouth (from B14)
  const milo = miloOnFloor(scene);
  miloHandsOverMouth(milo, { k: 1 });
  // Brody on the couch
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const r = brody.userData.rig;
  // poseBrody: the still's pose maths, with the sit-up split into channels for the animation. Still mode passes
  // k = { rise: sk, swing: sk, arms: 1, head: 1 } (sk = EASE.inOut(sit)): exactly the storyboard pose.
  // a: additive life while asleep (animation only): stir (head roll toward the lens), handShift (the left hand on the
  // seat), breath (-1..1, the torso about the hips, folded into brodyAsleepPose's incline).
  function poseBrody({ lazyArm, sit, face, k, a = null }) {
    const incline = a ? 0.3 - BREATH_RAD * a.breath : undefined;
    brodyAsleepPose(brody, { couch: apt.userData.couch, faceTo: camera.position, lazyArm, sit, roll: params.roll ?? ROLL, face, ...(a ? { incline } : {}) });
    brody.position.z += params.bz ?? BZ; brody.updateMatrixWorld(true); // (review fix) a little off the backrest: a cushion strip shows between them
    if (a) { // asleep life (all 0 on the approved stills' frames)
      r.head.rotation.y += STIR_SIGN * (params.stirRoll ?? STIR_ROLL) * a.stir + (params.headAway ?? HEAD_AWAY) * (a.away || 0);
      r.head.rotation.x += 0.02 * a.stir;
      r.armL.rotation.x += HAND_SHIFT[0] * a.handShift; r.armL.rotation.z += HAND_SHIFT[1] * a.handShift;
      brody.updateMatrixWorld(true);
    }
    if (sit > 0) { // B18 (review fix): he sits up on the seat (hips on the cushion), swinging round about his hips to
      // face the bedroom door (legs out over the seat's front edge), leaning a little toward it, head lifted to it: from
      // here we see his back at 3/4 and the beanie pointed at the door (the locked grin can't play alarm, so it's hidden)
      const lean = lerp(Math.PI / 2 - 0.3 + (a ? BREATH_RAD * a.breath : 0), params.lean ?? LEAN, k.rise); // from the asleep recline to a slight forward lean
      r.legL.rotation.x = -Math.PI / 2 + lean; r.legR.rotation.x = -Math.PI / 2 + lean;
      r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean)); // (sitOnFloor's hip pivot)
      brody.updateMatrixWorld(true);
      const hip = r.legL.getWorldPosition(V(0, 0, 0)).add(r.legR.getWorldPosition(V(0, 0, 0))).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (params.swing ?? SWING) * k.swing);
      brody.position.sub(hip).applyQuaternion(q).add(hip); brody.quaternion.premultiply(q);
      brody.position.x += (params.scoot ?? SCOOT) * k.swing; // he shuffles a little toward the door end as he comes up
      brody.updateMatrixWorld(true);
      if (k.arms >= 1) { r.armL.rotation.set(-0.3, 0, -0.12); r.armR.rotation.set(-0.3, 0, 0.12); } // hands down on the seat beside him
      else for (const [arm, z] of [[r.armL, -0.12], [r.armR, 0.12]]) arm.rotation.set(lerp(arm.rotation.x, -0.3, k.arms), lerp(arm.rotation.y, 0, k.arms), lerp(arm.rotation.z, z, k.arms));
      const h0 = r.head.rotation.clone(); // the asleep head (in the body frame): it turns to the door with k.head
      lookAt(brody, params.faceTo ? V(...params.faceTo) : DOOR_LOOK, { maxYaw: 1.1, maxPitch: 0.3, minPitch: -0.3 });
      if (k.head < 1) { const h1 = r.head.rotation.clone(); r.head.rotation.set(lerp(h0.x, h1.x, k.head), lerp(h0.y, h1.y, k.head), lerp(h0.z, h1.z, k.head)); brody.updateMatrixWorld(true); }
    }
  }
  if (!seg) {
    const sit = params.sit ?? (s.brodySit || 0);
    const awake = s.brodyFace === 'awake' && sit > 0;
    const lazy = params.lazy ?? (beat === 'B16' ? clamp01((t - 0.3) / 0.6) : 0);
    const sk = EASE.inOut(clamp01(sit));
    poseBrody({ lazyArm: lazy, sit, face: awake ? 'awake' : 'asleep', k: { rise: sk, swing: sk, arms: 1, head: 1 } });
  } else poseBrody({ lazyArm: 0, sit: 0, face: 'asleep', k: null, a: { stir: 0, handShift: 0, breath: 0 } });
  matteFace(brody); matteFace(milo);
  // the dead propped phone in the hall
  proppedPhoneRig(scene, { cone: false }).setOn(0);

  const dl = darkLook(renderer, scene, { camera: { position: cam0 }, at: params.at ? V(...params.at) : V(-2.0, 3.5, -3.0), fill: params.fill ?? 2.6, hemi: params.hemi ?? 0.24, fog: params.fog ?? 0.05 });
  dl.finish();
  const brassEnv = softBrassEnv(renderer, { panel: 1.0 });
  litMetal(door.peephole, brassEnv, params.brass ?? 2.6);
  litMetal(door.knob, brassEnv, params.brass ?? 2.6);
  peepholeGleam(door.peephole, params.gleam ?? 0.6);

  const bh = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const report = (x = { beat, t, u: +u.toFixed(3) }) => console.error('REPORT ' + JSON.stringify({ ...x, cam: camera.position.toArray().map((v) => +v.toFixed(2)), px: pixels(camera, W, H, {
    brodyHead: bh, miloHead: milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), peephole: PEEPHOLE_BEDROOM, knob: BEDROOM_KNOB,
    doorTL: V(-8.1, 7.25, -3.8), doorBR: V(-5.1, 0, -3.8), mouthL: V(-3.6, 7.0, -4), mouthR: V(3.6, 7.0, -4),
  }) }));
  if (params.report && !seg) report();
  const job = shotBake(renderer, scene, camera, W, H, { focus: bh, aperture: params.ap ?? 0.0003, exposure: params.exposure ?? 1.3 });
  if (!seg) return job;

  // ---------------------------------------------------------------- animation (step 4): the take at local time T
  // (lib/ep02v2-anim-g4.js s11Motion: every channel is a pure function of T; frames from edit/timeline.json)
  const couchObbs = params.check ? meshObbs(apt.userData.couch).map((b, i) => ({ ...b, name: `c${i}@${b.c.toArray().map((v) => v.toFixed(1)).join(',')}` })) : null;
  function setState(T) {
    const m = s11Motion(T);
    camera.position.copy(cam0).lerp(look, (params.push ?? PUSH) * takeU(m.beat, m.bt)); camera.lookAt(look); camera.updateMatrixWorld(true);
    door.peephole.visible = m.peephole;
    door.knock((params.knockAmp ?? KNOCK_AMP) * m.knock);
    poseBrody({ lazyArm: invInOut(m.lazy), sit: m.sitting ? Math.max(1e-6, m.rise) : 0, face: m.awake ? 'awake' : 'asleep',
      k: { rise: m.rise, swing: m.swing, arms: m.arms, head: m.head }, a: { stir: m.stir, handShift: m.handShift, breath: m.breath, away: m.away } });
    r.head.getWorldPosition(bh);
    if (job.live.bokehPass) job.live.bokehPass.uniforms.focus.value = camera.position.distanceTo(bh);
  }
  job.update = (T) => {
    job.live.frame(T, setState, params.sub ?? subFramesS11(T));
    if (couchObbs) { // params.check: Brody's rig parts vs the couch's meshes (oriented boxes; < 0 = overlap)
      const parts = { head: r.head, armL: r.armL, armR: r.armR, legL: r.legL, legR: r.legR, torso: r.torso };
      const out = [];
      for (const [n, o] of Object.entries(parts)) { const g = minGap(meshObbs(o), couchObbs); out.push(`${n} ${g.gap.toFixed(2)}${g.gap < -0.02 ? '(' + g.pair[1] + ')' : ''}`); }
      console.error(`CHECK f${Math.round(T * 30)} ${out.join('  ')}`);
    }
    if (params.report) { const m = s11Motion(T); report({ f: m.f, beat: m.beat, bt: +m.bt.toFixed(4), u: +takeU(m.beat, m.bt).toFixed(4) }); }
  };
  return job;
}
