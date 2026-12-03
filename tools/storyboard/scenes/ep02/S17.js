// S17 (B25 0:45.85-0:48.75; timeline segment S17, 86 frames = 2.867 s): INSERT, extreme close-up on the phone in Milo's
//   hand, static (locked off), the phone jolts in his hand on the third knock (the edit shakes the frame).
// Story: B25 (no voice): 1.0 s of total digital silence; the call timer ticks on the screen (overlay) and nothing
//   moves. Then, through the phone's speaker, KNOCK (+1.00) ... KNOCK (+1.55) ...... KNOCK (+2.65, late); the third
//   overloads the tiny speaker and the phone jolts in his hand (shock). Knock counter (three rings) top-centre and the
//   KNOCK. captions are overlays.
// Approved composition (review fix, recomposed): Milo's POV down onto the phone he holds out in his RIGHT hand on
//   speaker (S16 B24's pose), the plain glowing screen square to the lens, LOW in frame (lit glass y ~975-1405,
//   x ~470-690), his warm tan block hand round its right edge with the block thumb up the edge (off the glass), two
//   fingertips round the left edge, the charcoal hoodie sleeve and ribbed cuff leaving the frame bottom right, the
//   couch's living-room arm lower left. Above the phone: the dim, blank coat-hook wall and the floor beyond his legs,
//   where the KNOCK sound captions (x 500, y 760-940) and the knock counter (top centre, y 327-377) land, never on the
//   phone or the hand (VIDEO_RULES F5). B25 has no spoken captions, so the phone may sit in the caption band; nothing
//   below y ~1420. (The first pass was straight on from the front with the screen at y 391-1142, under the KNOCKs.)
// START (S17.png, local t 0.4): dead still.
// END (S17-end.png, local t 2.667 = f80): the jolt: the phone and hand snapped ~12 degrees clockwise and down-left,
//   smeared by motion blur. (The approved still also shook the lens; the animated shot does NOT: VIDEO_RULES C1/C4,
//   the edit shakes the frame on the hit.)
// TIMELINE: S17 = B25 0:45.85-0:48.75, 86 frames (2.867 s). SCREEN DIRECTION: Milo's POV, the couch's living-room arm
//   lower left, his right forearm and cuff leaving the frame bottom right.
// ANIMATION PLAN (local frames, f = round(t*30); events from edit/timeline.json; camera LOCKED (tracked overlay), never
// shaken; the hand, forearm, thumb, fingers and phone are one rigid rig `hp.rig` that moves as a whole (no pass-through)):
//   f0-f29   DEAD STILL (1.0 s of digital silence): nothing moves, no breathing; only the screen's glow breathes +-2 %.
//   f30 knock-7  a faint tremor (the speaker buzzes): full displacement ON f30 (keyed 0.35 frame early): 0.010 units
//            across / 0.008 down + 0.4 degrees of roll, ringing at 12 Hz, gone in ~5 frames (f30-f35); the hand-side
//            light (rect + glow + spill) flares +12 % and decays over 0.1 s.
//   f46 knock-8  the same tremor, a little stronger (0.014 units, 0.6 degrees), gone by ~f51.
//   f30-f78  between the knocks the hand is still again (the dread is that he does not move).
//   f79 knock-9  the JOLT: keyed 0.35 frame early, the rise ends exactly ON f79 (full displacement on f79, its first
//            sub-frames smear from rest): the phone + hand kick ~17 degrees clockwise (roll -0.30 rad), 0.12 left,
//            0.16 down, 0.08 toward the lens; then a damped ring at 9 Hz (decay 0.065 s) for ~6 frames (f80-f85), settling
//            on the startle hold (C3: ~35 % of the pose, ~6 degrees clockwise) which holds to the end. The hand light
//            flares +60 % and decays over 0.12 s (the speaker overloads; the screen glass itself is NOT flared, so
//            the edit's call-overlay key still holds).
//   f85      the last frame: the startle hold (the ring has died to < 0.5 px).
//   motion blur: 1 sub-frame f0-f29 and f36-f45, f52-f77 (holds); 3 on the tremors f30-f35, f46-f51; 8 on the jolt
//            f78-f82; 4 on the end of the ring f83-f85.
//   DoF: focus on the screen, updated every frame (the phone moves on the jolt).
// LIGHT (one key, B6): the screen itself (cold #86adff on the glass, light blue, never white: the edit keys its call
//   overlay on B > 150, B - R > 8, G > 140), a soft rect light + small point riding the phone onto the hand and cuff; a
//   faint cold night fill from the living room. The flashlight OFF. No fog (ECU).
// DoF: focus on the screen (aperture 0.0035). Bloom 0.3 / threshold 1.1 (only the glass's edge).
// B5 cheat: the insert forearm replaces Milo's right arm (his own arms and head are hidden: the lens is his eyes, cheated
//   up and back like S13's). Milo is seated as in S16 (0.9 toward the closet centre); a faint cold night fill on the
//   floor and the coat-hook wall keeps the area above the phone from reading as a black void.
//
// CHARACTER LOCK (partial, VIDEO_RULES B4; SERIES_BIBLE):
// MILO: Warm tan skin. Oversized plain charcoal-gray hoodie with the hood down and no print.
// params: animate.js / render_timeline: { segment: 'S17', dur, fps }; render.js (old stills): { tag: ''|'end', t, report }
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, coldNight, handPhone, vertDepth, SEAT, V } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { printCorners } from '../../lib/ep02-corners.js';
import { liveBake } from '../../lib/anim-g4.js';
import { frameAt, kick, pulse } from '../../lib/ep02-anim-s14-17.js';

// (review fix) recomposed as Milo's POV down onto the phone held out in his right hand: the screen low in frame (lit
// glass y ~975-1405, x ~470-690), so the KNOCK sound captions (x 500, y 760-940) sit on the blank, dim coat-hook wall
// and floor beyond his legs and the knock counter (top centre, y 327-377) on the wall above, never on the phone or hand.
// B25 is a silent beat (no spoken captions), so the phone may use the caption band; nothing below y ~1420.
const P0 = V(0.35, 4.3, -7.3), SC0 = 1.15;
const CAM0 = V(2.6, 8.0, -6.9), FOV = 55;
const LOOK0 = V(-1.0, 3.44, -7.4); // above and beyond the phone: the phone sits in the lower third
export const CAMERA = { pos: CAM0.toArray(), target: LOOK0.toArray(), fov: FOV, label: "insert: Milo's POV down at the phone held out in his right hand (screen low in frame)" };
const F7 = 30, F8 = 46, F9 = 79; // knock-7, knock-8, knock-9 (local frames, edit/timeline.json)

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const still = params.segment ? null : (params.t ?? (params.tag === 'end' ? 80 / 30 : 0.4)); // render.js stills
  const { scene, apt, envTex } = barricadeSet(renderer, 'B25', { fog: 0, hemi: params.hemi ?? 0.15, env: 0.12 });
  const P = params.P ? V(...params.P) : P0, CAM = params.cp ? V(...params.cp) : CAM0, LOOK = params.ct ? V(...params.ct) : LOOK0, SC = params.sc ?? SC0;

  const milo = makeMilo(); scene.add(milo);
  seat(milo, { x: SEAT.milo.x, z: -7.0, lean: 0.01, yaw: 0.1 });
  for (const p of (params.head ? ['armL', 'armR'] : ['head', 'armL', 'armR'])) milo.userData.rig[p].visible = false;

  const hp = handPhone(scene, { P, cam: CAM, yaw: 0, pitch: 0, sc: SC, glow: params.glow ?? 0x86adff, intensity: params.si ?? 0.78, dir: params.dir ?? [0.35, -0.8, 0.5] });
  hp.setThumb([hp.hw + 0.14, 0.5], 0.0); // the thumb lying up along the right edge, on the bezel, clear of the call screen
  const base = { p: hp.rig.position.clone(), q: hp.rig.quaternion.clone() };

  // ---- light: the glass is the key
  const rect = new THREE.RectAreaLight(0x9fc4ff, params.rect ?? 2.2, 0.44 * SC, 0.86 * SC); rect.position.set(0, 0, 0.06); rect.rotation.set(0, Math.PI, 0); hp.rig.add(rect);
  const glow = new THREE.PointLight(0x9fc4ff, params.pt ?? 0.6, 3.5, 1.8); glow.position.set(0, 0, 0.45); hp.rig.add(glow);
  const spill = new THREE.PointLight(0xc6d8ff, params.spill ?? 0.7, 2.6, 1.6); spill.position.set(0.15, -0.3, 1.1); hp.rig.add(spill);
  const L0 = { rect: rect.intensity, glow: glow.intensity, spill: spill.intensity };
  coldNight(scene, { fill: params.fill ?? 1.2, fillPos: V(-3.5, 7.0, 1.5), fillAt: V(0.5, 3.0, -7.5), rim: params.rim ?? 6, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(0.3, 4.9, -7.3), rimAngle: 0.3 });
  // POV (review fix): the hallway floor and the coat-hook wall beyond his legs get a faint cold night fill, so the
  // KNOCK captions sit on a dim, blank part of the set rather than a black void (B6)
  if (params.amb !== 0) { const amb = new THREE.SpotLight(0x5a6c9e, params.amb ?? 8, 16, 0.75, 1, 1.2); amb.position.set(1.2, 8.8, -6.2); amb.target.position.set(-2.6, 0.6, -7.6); scene.add(amb, amb.target); }
  finishMetal(scene, envTex, 2.5);

  // the camera is LOCKED (never shaken: the edit shakes the frame on the hit, VIDEO_RULES C1/C4)
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(CAM); camera.up.set(0, 1, 0); camera.lookAt(LOOK); camera.updateMatrixWorld(true);

  // the motion of the hand + phone rig, in phone-local axes (x = screen right, y = screen up, z = toward the lens)
  const PX = V(1, 0, 0).applyQuaternion(base.q), PY = V(0, 1, 0).applyQuaternion(base.q), PZ = V(0, 0, 1).applyQuaternion(base.q);
  const tremor = (t, f, a) => a * kick(t, f, { lead: 0.35, freq: 12, decay: 0.045, hold: 0, fps });
  function motion(t) {
    const k7 = tremor(t, F7, 1), k8 = tremor(t, F8, 1.4), j = kick(t, F9, { lead: 0.35, freq: 9, decay: 0.065, hold: 0.35, fps });
    const tr = k7 + k8; // faint speaker-buzz tremors (alternating sign as they ring)
    return { tr, j };
  }
  let focus = 0;
  function setState(t) {
    const { tr, j } = motion(t);
    hp.rig.position.copy(base.p)
      .addScaledVector(PX, -0.12 * j + 0.010 * tr).addScaledVector(PY, -0.16 * j - 0.008 * tr).addScaledVector(PZ, 0.08 * j);
    hp.rig.quaternion.copy(base.q); hp.rig.rotateZ(-(params.roll ?? 0.3) * j - 0.007 * tr); hp.rig.rotateX(0.06 * j);
    hp.rig.updateMatrixWorld(true);
    // the screen breathes (+-2 %); the hand-side lights flare on the knocks (the speaker overloads on the third)
    hp.phone.userData.screen.material.emissiveIntensity = (params.si ?? 0.78) * (1 + 0.02 * Math.sin(t * 2 * Math.PI / 1.9));
    const fl = 1 + 0.12 * pulse(t, [F7, F8], { attack: 0.35, decay: 0.1 }) + 0.6 * pulse(t, [F9], { attack: 0.35, decay: 0.12 });
    rect.intensity = L0.rect * fl; glow.intensity = L0.glow * fl; spill.intensity = L0.spill * fl;
    focus = camera.position.distanceTo(hp.rig.position);
  }
  const t0 = still ?? 0;
  setState(t0);
  report(params, camera, W, H, { phone: hp.rig.position, top: hp.L(0, 0.475 * SC, 0), bottom: hp.L(0, -0.475 * SC, 0), head: milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), knee: V(-0.1, 3.0, -7.0) });
  if (params.report) {
    for (const f of (params.checkFrames || [0, 29, 30, 31, 46, 47, 78, 79, 80, 81, 82, 83, 85])) {
      setState(f / fps);
      const { tr, j } = motion(f / fps), c = hp.rig.position.clone().project(camera);
      console.error(`CHECK f${f} tremor ${tr.toFixed(3)} jolt ${j.toFixed(3)} phone px (${((c.x + 1) / 2 * W).toFixed(0)}, ${((1 - c.y) / 2 * H).toFixed(0)}) VDEPTH rig-couch ${vertDepth(hp.rig, apt.userData.couch).toFixed(3)} rig-milo ${vertDepth(hp.rig, milo).toFixed(3)}`);
    }
    setState(t0);
  }
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0035, maxblur: 0.012 }, bloom: { strength: 0.3, radius: 0.5, threshold: 1.1 }, fps });
  const subs = (f) => (f >= F9 - 1 && f <= F9 + 3 ? 8 : f > F9 + 3 ? 4 : (f >= F7 && f <= F7 + 5) || (f >= F8 && f <= F8 + 5) ? 3 : 1);
  // (step 5) the lit glass corners per frame for the edit's tracked call overlay: params.corners (stderr CORNERS JSON)
  printCorners(params, { fps, subs, setState, camera, t0, corner: (sx, sy) => hp.L(sx * 0.22 * SC, sy * 0.43 * SC, 0.037 * SC) });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp ?? 1.25,
    update(tt) {
      const t = still ?? tt;
      setState(t);
      live.bokehPass.uniforms.focus.value = focus;
      live.frame(t, setState, params.mb ?? subs(frameAt(t, fps)));
    },
  };
}
