// S13 (B20 0:36.14-0:37.95; timeline segment S13, 54 frames = 1.8 s): INSERT, extreme close-up on the phone in Milo's
//   hand, static (LOCKED OFF: the edit tracks the call overlay onto the screen).
// Story: B20 "I call my real mom. Immediately." (NARRATOR, whispered). Deadpan urgency: Milo's thumb jabs the screen
//   twice; the edit then tracks the made-up call overlay onto the blank screen (Mom's round contact photo, 'MOM -
//   calling...', corner clock '3:04 AM'). Two screen taps in sync with the thumb.
// Approved composition: Milo's point of view from just above his right shoulder, looking down at the phone held at
//   his chest: the plain glowing screen square to the lens, upper-middle of the frame (its centre ~y 760 px, ~36 % of
//   the frame height), his warm tan block hand round its right edge from behind, the block thumb on the glass, the
//   charcoal hoodie sleeve and ribbed cuff leaving the frame bottom right, two fingertips round the left edge. Behind:
//   his black joggers and the dark hallway floor, far out of focus. Nothing important below y 1450.
//   SCREEN DIRECTION: Milo's POV, his right forearm and cuff leaving the frame bottom right.
// START / TAP (S13.png): TAP-1, the thumb pad ON the glass, lower middle of the screen (the 'MOM' row); the screen a
//   touch brighter for this frame and the next.
//
// ANIMATION PLAN (local frames, f = round(t*30); events from edit/timeline.json: tap-1 f20, tap-2 f34; NARRATOR words:
// I f2, call f3, my f7, real f12, mom. f20, Immediately. f34 (stressed) to f51; the camera is LOCKED (tracked
// overlay), never shaken; the phone, hand, forearm, fingers and thumb are one rig `hp.rig`, the thumb a separate block
// pivoting at the hand (it never enters the glass: its pad stops ON the glass at lift 0))
//   f0-f11   the thumb hovers ~0.2 above the 'MOM' row (spot [-0.03, -0.2] on the glass), a faint urgent tremor
//            (smooth noise 9 Hz, 0.008 units); the phone is still.
//   f12-f17  anticipation (0.2 s): the thumb draws back up to 0.3.
//   f17-f20  the JAB: accelerating down (EASE.in), the pad lands ON the glass at f19.7 so f20 (all its motion-blur
//            sub-frames) shows contact.
//   f20 tap-1  contact on f20 and f21; the screen BRIGHTENS x1.25 on exactly f20-f21 (the hand-side lights x1.15),
//            per output frame, sub-frame safe; the phone dips a hair under the press (0.02 away from the lens, 0.004
//            down: full ON f20, keyed 0.35 frame early, a damped ring at 10 Hz gone by ~f25).
//   f22-f25  release: the thumb springs back up to 0.22 (EASE.out) and settles at 0.2 by f28, sliding to the second
//            spot ([0.0, -0.3], the call button below) f22-f28.
//   f28-f31  anticipation: up to 0.3.     f31-f34 the second JAB, contact at f33.7.
//   f34 tap-2  contact on f34 and f35 ("Immediately", the stressed word); the screen brightens x1.25 on exactly
//            f34-f35; the same small dip and ring (gone by ~f39). The call overlay appears in the edit on f34.
//   f36-f40  the thumb lifts clear (to 0.3, EASE.out), then f38-f47 it travels off the glass past the right edge and
//            settles out beside the phone over the hand (spot [hw + 0.26, -0.1], lift 0), clear of the lit glass so
//            the overlay reads whole.
//   f47-f53  hold: nothing moves (the phone has been dead still since ~f40).
//   blinks / faces: none (no face in shot).
//   motion blur: 8 sub-frames f18-f20 and f32-f34 (the jabs), 4 on f21-f25, f35-f39 (releases) and f40-f46 (the move
//            off the glass), 2 on f12-f17 and f28-f31 (anticipations), 1 elsewhere (holds).
//   DoF: focus on the phone, updated every frame (it dips under the presses).
//   SCREEN CORNERS (for the tracked overlay): printed per frame with params.corners (stderr 'CORNERS' JSON).
// LIGHT (one key, B6): the screen itself (cold #a9c8ff on the glass; a soft rect light + small point riding the phone)
//   lights the thumb, the hand and the cuff from the front; a faint cold night fill from the living room (behind the
//   lens). The flashlight is OFF. The screen stays light blue, never white, even on the tap frames (the edit keys its
//   overlay on B > 150, B - R > 8, G > 140). No fog (ECU).
// DoF: aperture 0.0035 (the lap and floor melt away). Bloom 0.3 / threshold 1.1 (only the glass).
// B5 cheat: Milo's own head and arms are hidden (the lens sits where his head is; the insert forearm replaces his arm).
//
// CHARACTER LOCK (partial, VIDEO_RULES B4; SERIES_BIBLE):
// MILO: Warm tan skin. Oversized plain charcoal-gray hoodie with the hood down and no print.
// params: animate.js / render_timeline: { segment: 'S13', dur, fps, corners? }; render.js (old stills): { t, report }
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, coldNight, handPhone, vertDepth, SEAT, V } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { F, frameAt, tremble, kick, keys, clamp01, remap, EASE, mix } from '../../lib/ep02-anim-s11-15.js';

const P = V(0.45, 4.7, -6.2);
const CAM = V(2.93, 8.32, -6.48), FOV = 36;
const LOOK = V(0.69, 4.53, -6.23); // below the phone centre along the screen: the screen sits upper-middle, clear of the captions
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: "insert: Milo's POV down at the phone in his right hand" };
const F_TAP1 = 20, F_TAP2 = 34, F_LAST = 53;
const SC = 1.5; // the insert phone (Part 1 S06 cheated its insert phone up the same way against the block hand)

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const still = params.segment ? null : (params.t ?? F(F_TAP1)); // render.js stills
  const { scene, apt, envTex } = barricadeSet(renderer, 'B20', { fog: 0, hemi: params.hemi ?? 0.15, env: 0.12 });

  // Milo on the couch: only his lap and legs can show behind the phone
  const milo = makeMilo(); scene.add(milo);
  seat(milo, { ...SEAT.milo, lean: 0.01 });
  for (const p of ['head', 'armL', 'armR']) milo.userData.rig[p].visible = false;

  const SI = params.si ?? 0.78;
  const hp = handPhone(scene, { P, cam: CAM, yaw: params.yaw ?? 0.08, pitch: params.pitch ?? 0.0, sc: SC, glow: params.glow ?? 0x86adff, intensity: SI, dir: params.dir ?? [0.5, -0.85, 0.0] });
  const base = { p: hp.rig.position.clone(), q: hp.rig.quaternion.clone() };
  const PY = V(0, 1, 0).applyQuaternion(base.q), PZ = V(0, 0, 1).applyQuaternion(base.q);
  const screen = hp.phone.userData.screen.material;

  // ---- light: the glass is the key
  const rect = new THREE.RectAreaLight(0xa9c8ff, params.rect ?? 2.2, 0.44 * SC, 0.86 * SC); rect.position.set(0, 0, 0.06); rect.rotation.set(0, Math.PI, 0); hp.rig.add(rect);
  const glow = new THREE.PointLight(0xa9c8ff, params.pt ?? 0.6, 3.5, 1.8); glow.position.set(0, 0, 0.45); hp.rig.add(glow);
  const spill = new THREE.PointLight(0xc6d8ff, params.spill ?? 0.7, 2.6, 1.6); spill.position.set(0.15, -0.2, 1.1); hp.rig.add(spill);
  const L0 = { rect: rect.intensity, glow: glow.intensity, spill: spill.intensity };
  coldNight(scene, { fill: params.fill ?? 1.2, fillPos: V(-3.5, 7.0, 1.5), fillAt: V(0.5, 3.0, -7.0), rim: params.rim ?? 6, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(0.4, 4.6, -6.3), rimAngle: 0.3 });
  finishMetal(scene, envTex, 2.5);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK); camera.updateMatrixWorld(true);

  // ---- the thumb and the phone at local time t (pure)
  const S1 = [-0.03, -0.2], S2 = [0.0, -0.3], BEZEL = [hp.hw + (params.bx ?? 0.26), params.by ?? -0.1];
  const LIFT = [
    [F(0), 0.2], [F(12), 0.2], [F(17), 0.3, 'inOut'], [F(F_TAP1 - 0.3), 0.0, 'in'], [F(F_TAP1 + 1.6), 0.0], [F(25.5), 0.22, 'out'], [F(28), 0.2, 'inOut'],
    [F(31), 0.3, 'inOut'], [F(F_TAP2 - 0.3), 0.0, 'in'], [F(F_TAP2 + 1.6), 0.0], [F(40), 0.3, 'out'], [F(47), 0.0, 'inOut'],
  ];
  function motion(t) {
    let lift = keys(t, LIFT);
    lift += 0.008 * tremble(t, 4, 9) * clamp01((lift - 0.08) / 0.1) * (1 - remap(t, F(36), F(40))); // the urgent hover tremor
    const toS2 = EASE.inOut(remap(t, F(22), F(28))), toBezel = EASE.inOut(remap(t, F(38), F(47)));
    const spot = mix(mix(S1, S2, toS2), BEZEL, toBezel);
    const dip = kick(t, F_TAP1, { lead: 0.35, freq: 10, decay: 0.05 }) + kick(t, F_TAP2, { lead: 0.35, freq: 10, decay: 0.05 });
    const fr = frameAt(t, fps);
    const lit = (fr >= F_TAP1 && fr <= F_TAP1 + 1) || (fr >= F_TAP2 && fr <= F_TAP2 + 1) ? 1 : 0;
    return { lift: Math.max(0, lift), spot, dip, lit };
  }
  let focus = 0;
  function setState(t) {
    const m = motion(t);
    hp.rig.position.copy(base.p).addScaledVector(PZ, -0.02 * m.dip).addScaledVector(PY, -0.004 * m.dip);
    hp.rig.quaternion.copy(base.q);
    hp.rig.updateMatrixWorld(true);
    hp.setThumb(m.spot, m.lift);
    screen.emissiveIntensity = SI * (1 + 0.25 * m.lit) * (1 + 0.02 * Math.sin(2 * Math.PI * t / 1.6));
    const fl = 1 + 0.15 * m.lit;
    rect.intensity = L0.rect * fl; glow.intensity = L0.glow * fl; spill.intensity = L0.spill * fl;
    focus = camera.position.distanceTo(hp.rig.position);
  }
  const corners = () => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => { // TL, TR, BR, BL of the lit glass
    const p = hp.L(sx * 0.22 * SC, sy * 0.43 * SC, 0.037 * SC).project(camera);
    return [+((p.x + 1) / 2 * W).toFixed(1), +((1 - p.y) / 2 * H).toFixed(1)];
  });
  const t0 = still ?? 0;
  setState(t0);
  report(params, camera, W, H, { phone: hp.rig.position, top: hp.L(0, 0.52, 0), bottom: hp.L(0, -0.52, 0), thumb: hp.thumb.getWorldPosition(V(0, 0, 0)) });
  if (params.corners || params.report) {
    const n = Math.round((params.dur ?? 1.8) * fps), all = [];
    for (let f = 0; f < n; f++) { setState(F(f)); all.push(corners()); }
    console.error('CORNERS ' + JSON.stringify({ size: [W, H], order: 'TL,TR,BR,BL', frames: all }));
    if (params.report) for (const f of [0, 17, 19, 20, 21, 25, 34, 40, 47, 53]) { setState(F(f)); const m = motion(F(f)); console.error(`CHECK f${f} lift ${m.lift.toFixed(3)} dip ${m.dip.toFixed(3)} lit ${m.lit} thumb-phone ${vertDepth(hp.thumb, hp.phone).toFixed(3)}`); }
    setState(t0);
  }
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0035, maxblur: 0.012 }, bloom: { strength: 0.3, radius: 0.5, threshold: 1.1 }, fps });
  const subs = (f) => ((f >= 18 && f <= 20) || (f >= 32 && f <= 34) ? 8 : (f >= 21 && f <= 25) || (f >= 35 && f <= 46) ? 4 : (f >= 12 && f <= 17) || (f >= 28 && f <= 31) ? 2 : 1);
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
