// S12 (B18 0:32.88-0:34.35 + B19 0:34.35-0:36.14; timeline segment S12, 98 frames = 3.267 s): CLOSE-UP on Milo on the
//   barricade couch, static (locked off: it ends on a comedy beat).
// Story: B18 "It's practicing me. For Mom." (NARRATOR, whispered; the closet's murmur in his own voice under it).
//   Cold realization: his hands tighten on the phone, his shoulders rise. B19 "She's four hours away. Probably fine."
//   Same close-up: one small, unconvinced nod to himself (deadpan), as if that settles it. It doesn't. A tiny low
//   'bwomp' right after "fine".
// Approved composition: from the living room through the hallway mouth, ~42 degrees off Milo's front-left, just
//   under eye level, fov 42.5 so the shut louvered closet fills the background behind his head: head upper-middle
//   (hair top ~y 150, eyes ~y 420 px), his face lit from below, the phone's back and both block hands gripping it at
//   his upper chest (review fix: hands raised and the frame set higher, so the whole grip sits at y ~600-1110, above
//   the caption band; the screen toward his face), dark slats behind his hair and the plain wall past the knob end
//   (right). Nothing important below y 1450. SCREEN DIRECTION (this location): as S11, the lens looks from the
//   living room toward the front door; the closet behind him screen left.
// B5 cheats: Milo sits 0.35 toward the closet and turned 9 degrees to the lens (legs and hips off frame); Brody is left
//   out of this close-up (on the long lens only a sliver of his yellow shoulder would cut the left frame edge).
// START (S12.png, B18): eyes wide (the 'scared' decal, continuing S11's end), head dipped toward the phone, shoulders
//   up, both hands gripping the phone at his chest, the glow under his chin.
// B19 (S12-b19.png): the deadpan decal (flat eyes), the head dipped at the bottom of his one nod (chin down ~16
//   degrees), shoulders back down a hair; the phone unchanged. END: the deadpan, the head back up, dead still.
//
// ANIMATION PLAN (local frames, f = round(t*30); events from edit/timeline.json: grip f7, nod f73, bwomp f94; NARRATOR
// (Milo) words: It's f2, practicing f7, me. f18, For f24, Mom. f30 (stressed), B19 starts f44, She's f46, four f52,
// hours f57, away. f62, Probably f73, fine. f85 (stressed), line ends f95; camera LOCKED (static), never shaken; no
// lip-sync: the stressed words get body gestures)
//   f0       the S11 end state carried over: shoulders up 0.03 (rigid), eyes wide, head dipped to the phone; fear
//            breathing (1.4 s cycle at 1.3x amplitude: the chest rises 0.031, the head nods 0.023 rad).
//   f1-f5    anticipation of the grip (0.15 s): the hands ease open a hair (0.012 each side) and the phone sinks 0.01.
//   f7  grip   the hands SQUEEZE the phone: both block hands in 0.04 each side, the apex ON f7 with an 8 % overshoot,
//            settled by ~f12; the phone jolts up 0.012 on f7 (full on the frame, keyed 0.35 frame early) and rings out
//            (11 Hz, ~5 frames); shoulders up another 0.01. The GLOW SHIVERS: screen, rect, point and face key +14 %
//            on f7, ringing at 13 Hz and gone by ~f13.
//   f8-f40   fear: breathing as above, the phone and hands tremble (smooth noise 9 Hz, 0.014 units, the same offset on
//            phone and hands so the grip holds), the glow breathes +-4 % over 1.5 s.
//   f20-f30  "Mom." (stressed): the cold realization: the shoulders rise another 0.015 and the chin dips 0.04 rad,
//            the apex ON f30 with a 7 % overshoot, settling by ~f37, held.
//   f41-f43  the ONE blink (miloBlink, 3 frames; no sync frame), covering the expression change: miloScared before,
//            miloDeadpan from f44 (B19's first frame), each decal whole on its frame.
//   f44-f62  B19, rules-lawyering: the shoulders settle down 0.03 (EASE.inOut) and the head turns 0.04 rad toward the
//            lens; the breathing slows to a 2.3 s cycle at 0.9x, the tremble eases to 0.010 (C3's fear floor: it doesn't settle it).
//   f67-f73  anticipation of the nod (0.2 s): the chin lifts 0.035 rad (a little intake "as if that settles it").
//   f73 nod  one slow nod: from the lifted chin down to +0.28 rad (16 degrees, S12-b19.png's pose) at f85, ON "fine."
//            (the stressed word: the apex of the gesture), EASE.inOut; back up f85 -> f91 with a smoothstep (starts
//            from rest: no velocity pop out of the bottom of the nod, peak ~4 degrees a frame on f88) to 1 degree past
//            level (a 5 % overshoot), settling to level f91 -> f93 (smoothstep). (Step-4 review fix: the return was
//            EASE.out, which jumped ~7 degrees on the single frame f85 -> f86.)
//   f86-f93  breathing, tremble and glow breathing fade to nothing.
//   f93-f97  the DEADPAN HOLD: dead still (no breathing, no tremble, no glow change) from the frame before the bwomp
//            (f94) to the cut.
//   motion blur: 2 sub-frames f3-f12 (the grip), f22-f32 (the shoulder rise), f67-f85 and f92 (the nod down, the
//            settle); 3 on f86-f91 (the faster return); 1 elsewhere.
//   DoF: focus on Milo's head, updated every frame.
// LIGHT (one key, B6): the phone SCREEN (cold #9fc4ff, from below) on his chin, cheeks and the underside of his
//   fringe; the flashlight OFF. A faint cold night fill from the living room (behind the lens), a cold rim from the
//   front-door end on his hair and right shoulder; the slats dim blue-white with pure-black gaps. Fog 0.01.
// DoF: aperture 0.0012 (the slats soft but readable). Bloom: only the screen's edge.
//
// CHARACTER LOCK (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
// params: animate.js / render_timeline: { segment: 'S12', dur, fps }; render.js (old stills): { beat: 'B18'|'B19',
//   tag: ''|'b19', t, report }
import * as THREE from 'three';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, restOn, phoneInHands, screenKey, coldNight, headWorld, facePoint, partHits, vertDepth, SEAT, V, blankPhone, handPos, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { F, frameAt, rigBase, resetRig, seatedBreath, breathPhase, tremble, kick, shiver, reach, bump, keys, clamp01, remap, EASE } from '../../lib/ep02-anim-s11-15.js';

const CAM = V(-3.2, 5.3, -1.4), LOOK = V(1.5, 4.25, -6.25), FOV = 42.5;
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: 'close-up on Milo, the shut slats behind him' };
const F_GRIP = 7, F_MOM = 30, F_BLINK = 41, F_B19 = 44, F_NOD = 73, F_FINE = 85, F_HOLD = 93, F_BWOMP = 94, F_LAST = 97;

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const beat = params.beat ?? (params.tag === 'b19' ? 'B19' : 'B18');
  const still = params.segment ? null : (params.t ?? F(beat === 'B19' ? F_FINE : 15)); // render.js stills
  const { scene, apt, envTex } = barricadeSet(renderer, 'B18', { fog: 0.01, hemi: params.hemi ?? 0.17, env: 0.13 });
  const couch = apt.userData.couch;

  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  const mBase = rigBase(milo);
  const dec = mr.head.getObjectByName('FACE'); dec.material.clearcoat = 0; dec.material.roughness = 0.85; dec.material.specularIntensity = 0.3;
  const phone = blankPhone({ scale: 1.1, glow: 0xa9c8ff, intensity: 1.2 }); scene.add(phone);
  const SEAT12 = { x: SEAT.milo.x, z: SEAT.milo.z - (params.dz ?? 0.35), yaw: params.myaw ?? 0.15 }; // B5: 0.35 toward the closet, turned 9 deg to the lens
  const HY = params.hy ?? 0.08;
  // the screen aims at his face in the start pose and stays aimed there
  seat(milo, { ...SEAT12, lean: 0.01 }); mr.head.rotation.set(0.1, HY, 0.02); milo.updateMatrixWorld(true);
  const SCREEN_TO = facePoint(milo, 0.3, -0.25);

  // Brody at the far end: B5 cheat, left out of this close-up; params.brody = true puts him back
  const brody = makeBrody({ sandals: false }); if (params.brody) scene.add(brody);
  seat(brody, { ...SEAT.brody, lean: -0.05 });
  brody.userData.rig.head.rotation.set(0.15, 0.3, 0);
  restOn(brody.userData.rig.armR, V(0.8, 3.15, BARRICADE.armFrontDoor.z + 0.1), [couch]);
  restOn(brody.userData.rig.armL, V(SEAT.brody.x - 1.0, 2.9, -9.3), [couch, brody.userData.rig.legL]);

  // ---- the motion at local time t (pure)
  const BREATH = [[F(F_B19), 1.4], [F(62), 2.3]];
  function motion(t) {
    const tl = Math.min(t, F(F_HOLD)); // the deadpan hold: everything stops on f93
    const open = bump(tl, F(1), F(4.5), F(F_GRIP));
    const grip = reach(tl, F(4.5), F(F_GRIP), { over: 0.08, settle: 0.18, ease: EASE.out });
    const jolt = kick(tl, F_GRIP, { lead: 0.35, freq: 11, decay: 0.05 });
    const mom = reach(tl, F(20), F(F_MOM), { over: 0.07, settle: 0.25, ease: EASE.inOut });
    const relax = EASE.inOut(remap(tl, F(F_B19), F(62)));
    const ant = bump(tl, F(67), F(F_NOD), F(F_NOD + 4));
    const nod = keys(tl, [[F(F_NOD), 0], [F(F_FINE), 1, 'inOut'], [F(91), -0.05, 'smooth'], [F(F_HOLD), 0, 'smooth']]);
    const fade = 1 - EASE.inOut(remap(t, F(86), F(F_HOLD)));
    const amt = (1.3 - 0.4 * relax) * fade;
    const trem = (0.014 - 0.004 * relax) * fade; // C3 fear tremble 0.01-0.035 (step-4 review: was 0.010 -> 0.005)
    const glowLife = fade;
    return { tl, open, grip, jolt, mom, relax, ant, nod, amt, trem, glowLife };
  }
  const tw = V(0, 0, 0);
  let key = null, L0 = null, focus = 0, camera = null;
  function setState(t) {
    const m = motion(t);
    resetRig(milo, mBase);
    seat(milo, { ...SEAT12, lean: 0.01 });
    mr.head.rotation.set(0.1 + 0.04 * m.mom - 0.035 * m.ant + 0.28 * m.nod, HY + 0.04 * m.relax, 0.02);
    seatedBreath(milo, mBase, m.tl, { amt: m.amt, phase: breathPhase(m.tl, BREATH), seed: 0.3 });
    const sh = 0.03 + 0.01 * clamp01(m.grip) + 0.015 * m.mom - 0.03 * m.relax; // shoulders (the arm pivots)
    mr.armR.position.y += sh; mr.armL.position.y += sh;
    const fr = frameAt(t, fps);
    setFace(milo, fr < F_BLINK ? FACE_VARIANTS.miloScared : fr < F_B19 ? FACE_VARIANTS.miloBlink : FACE_VARIANTS.miloDeadpan);
    milo.updateMatrixWorld(true);
    // the grip: hands open a hair (anticipation), then squeeze in; the phone and hands tremble together
    const g = 0.04 * m.grip - 0.012 * m.open;
    tw.set(m.trem * tremble(m.tl, 1, 9), m.trem * 0.8 * tremble(m.tl, 2, 8.3) + 0.012 * m.jolt - 0.01 * m.open, m.trem * 0.5 * tremble(m.tl, 3, 10.1));
    const A = params.at ?? [0.2, 3.85, 1.85], HR = params.hr ?? [-0.12, 3.5, 1.65], HL = params.hl ?? [0.6, 3.55, 1.65]; // (review fix) grip raised to his upper chest
    phoneInHands(milo, phone, { at: [A[0] + tw.x, A[1] + tw.y, A[2] + tw.z], hands: [[HR[0] + g + tw.x, HR[1] + tw.y, HR[2] + tw.z], [HL[0] - g + tw.x, HL[1] + tw.y, HL[2] + tw.z]], screenTo: SCREEN_TO });
    if (key) {
      // the glow breathes (+-4 % / 1.5 s) and shivers on the grip (+14 % on f7, ringing out)
      const gl = (1 + 0.04 * m.glowLife * Math.sin(2 * Math.PI * m.tl / 1.5)) * (1 + 0.14 * shiver(m.tl, F_GRIP, { freq: 13, decay: 0.06 }));
      phone.userData.screen.material.emissiveIntensity = L0.screen * gl;
      key.rect.intensity = L0.rect * gl; key.point.intensity = L0.point * gl; key.keys[0].intensity = L0.key * gl;
      key.update([{ at: facePoint(milo, 0.5, -0.1) }]);
    }
    focus = camera ? camera.position.distanceTo(headWorld(milo)) : 0;
  }

  // ---- light
  setState(0);
  key = screenKey(scene, phone, [{ at: facePoint(milo, 0.5, -0.1), k: params.fk ?? 18 }], { rect: params.rect ?? 4, point: params.pt ?? 1.6, screen: params.scr ?? 0.9, angle: 0.4 });
  L0 = { screen: phone.userData.screen.material.emissiveIntensity, rect: key.rect.intensity, point: key.point.intensity, key: key.keys[0].intensity };
  coldNight(scene, { fill: params.fill ?? 1.8, fillPos: V(-4.0, 7.0, 1.5), fillAt: V(2.5, 4.0, -7.5), rim: params.rim ?? 14, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(1.8, 5.8, -6.2), rimAngle: 0.3 });
  const slatKick = new THREE.PointLight(0x8fb0f0, params.sk ?? 1.6, 5, 1.6); slatKick.position.set(2.2, 5.0, -7.6); scene.add(slatKick); // the screen's spill on the slats behind him
  finishMetal(scene, envTex, 2.5);

  camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.1, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK);
  camera.updateMatrixWorld(true);
  const t0 = still ?? 0;
  setState(t0);
  report(params, camera, W, H, { miloHead: headWorld(milo), phone: phone.position, handR: handPos(mr.armR, 0.5), handL: handPos(mr.armL, 0.5), chin: facePoint(milo, 0.6, -0.6), slatsKnobTop: V(3.45, 7.4, -7.1), slatsKnobBot: V(3.45, 3.0, -7.1), brodyHead: headWorld(brody) });
  if (params.report) {
    for (const f of (params.checkFrames || [0, 4, 7, 9, 30, 44, 62, 70, 73, 85, 91, 93, 97])) {
      setState(F(f));
      const px = (v) => { const p = v.clone().project(camera); return `(${((p.x + 1) / 2 * W).toFixed(0)}, ${((1 - p.y) / 2 * H).toFixed(0)})`; };
      console.error(`CHECK f${f} head ${px(headWorld(milo))} chin ${px(facePoint(milo, 0.6, -0.6))} handR ${px(handPos(mr.armR, 0.5))} handL ${px(handPos(mr.armL, 0.5))} PARTS ` + JSON.stringify(partHits('milo', milo, { couch, closet: apt.userData.closet })) + ' phone ' + vertDepth(phone, milo).toFixed(3) + ' armR-head ' + vertDepth(mr.armR, mr.head).toFixed(3) + ' armL-head ' + vertDepth(mr.armL, mr.head).toFixed(3) + ' phone-head ' + vertDepth(phone, mr.head).toFixed(3));
    }
    setState(t0);
  }
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0012, maxblur: 0.007 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 }, fps });
  const subs = (f) => (f >= 86 && f <= 91 ? 3 : (f >= 3 && f <= 12) || (f >= 22 && f <= 32) || (f >= 67 && f <= 92) ? 2 : 1);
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
