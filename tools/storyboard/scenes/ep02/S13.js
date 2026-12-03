// S13 (B20 0:36.14-0:37.95, 1.81 s = 54 frames): INSERT, extreme close-up on the phone in Milo's hand, static.
// Story: B20 "I call my real mom. Immediately." (NARRATOR, whispered). Deadpan urgency: Milo's thumb jabs the screen
//   twice; the edit then tracks the made-up call overlay onto the blank screen (Mom's round contact photo, 'MOM -
//   calling...', corner clock '3:04 AM'). Two screen taps in sync with the thumb.
// Approved composition: Milo's point of view from just above his right shoulder, looking down at the phone held at
//   his chest: the plain glowing screen square to the lens, upper-middle of the frame (its centre ~y 760 px, ~36 % of
//   the frame height), his warm tan block hand round its right edge from behind, the block thumb on the glass, the
//   charcoal hoodie sleeve and ribbed cuff leaving the frame bottom right, two fingertips round the left edge. Behind:
//   his black joggers and the dark hallway floor, far out of focus. Nothing important below y 1450.
// START (S13.png, local t 0.6 = f18): TAP-1, the thumb pad ON the glass, lower middle of the screen (the 'MOM' row);
//   the screen a touch brighter for this frame and the next.
// MOTION (for the animatic): f0-f12 the thumb hovers ~0.2 above the glass; f18 TAP-1 contact, f26 TAP-2 contact (each
//   down in ~0.07 s, back up in ~0.12 s; the phone dips a hair under each press); then the thumb lifts clear of the
//   screen so the overlay reads. 3 motion-blur sub-frames around the taps, 1 otherwise.
// LIGHT (one key, B6): the screen itself (cold #a9c8ff on the glass; a soft rect light + small point riding the phone)
//   lights the thumb, the hand and the cuff from the front; a faint cold night fill from the living room (behind the
//   lens). The flashlight is OFF. The screen stays light blue, never white (the edit keys its overlay on B > 150,
//   B - R > 8, G > 140). No fog (ECU).
// DoF: focus on the screen (aperture 0.0035: the lap and floor melt away). Bloom 0.3 / threshold 1.1 (only the glass).
// B5 cheat: Milo's own head and arms are hidden (the lens sits where his head is; the insert forearm replaces his arm).
//
// CHARACTER LOCK (partial, VIDEO_RULES B4; SERIES_BIBLE):
// MILO: Warm tan skin. Oversized plain charcoal-gray hoodie with the hood down and no print.
// params: { t (local s), report }
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, coldNight, handPhone, SEAT, V } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';

const P = V(0.45, 4.7, -6.2);
const CAM = V(2.93, 8.32, -6.48), FOV = 36;
const LOOK = V(0.69, 4.53, -6.23); // below the phone centre along the screen: the screen sits upper-middle, clear of the captions
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: "insert: Milo's POV down at the phone in his right hand" };
const TAPS = [0.6, 0.867];
const SC = 1.5; // the insert phone (Part 1 S06 cheated its insert phone up the same way against the block hand)

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0.6;
  const { scene, apt, envTex } = barricadeSet(renderer, 'B20', { fog: 0, hemi: params.hemi ?? 0.15, env: 0.12 });

  // Milo on the couch: only his lap and legs can show behind the phone
  const milo = makeMilo(); scene.add(milo);
  seat(milo, { ...SEAT.milo, lean: 0.01 });
  for (const p of ['head', 'armL', 'armR']) milo.userData.rig[p].visible = false;

  // thumb: hover, two jabs, then up and clear
  let lift = 0.2 + 0.02 * Math.sin(t * 5.1);
  for (const tp of TAPS) {
    if (t > tp - 0.075 && t < tp + 0.13) lift *= t < tp - 0.0125 ? 1 - EASE.inOut(remap(t, tp - 0.075, tp - 0.0125)) : EASE.inOut(remap(t, tp - 0.0125, tp + 0.13));
  }
  lift += 0.12 * EASE.inOut(remap(t, 1.0, 1.3));
  const spot = t < 0.75 ? [-0.03, -0.2] : [0.0, -0.26];
  const press = TAPS.reduce((a, tp) => a + (t >= tp - 0.0125 ? Math.exp(-(t - (tp - 0.0125)) / 0.06) : 0), 0);
  const tapLit = TAPS.reduce((a, tp) => a + (t >= tp - 0.0125 && t < tp + 2 / 30 - 0.0125 ? 1 : 0), 0);

  const hp = handPhone(scene, { P: P.clone().add(V(0.012, 0.018, 0).multiplyScalar(-press)), cam: CAM, yaw: params.yaw ?? 0.08, pitch: params.pitch ?? 0.0, sc: SC, glow: params.glow ?? 0x86adff, intensity: (params.si ?? 0.78) * (1 + 0.25 * tapLit), dir: params.dir ?? [0.5, -0.85, 0.0] });
  hp.setThumb(spot, lift);

  // ---- light: the glass is the key
  const sc = SC;
  const rect = new THREE.RectAreaLight(0xa9c8ff, params.rect ?? 2.2, 0.44 * sc, 0.86 * sc); rect.position.set(0, 0, 0.06); rect.rotation.set(0, Math.PI, 0); hp.rig.add(rect);
  const glow = new THREE.PointLight(0xa9c8ff, params.pt ?? 0.6, 3.5, 1.8); glow.position.set(0, 0, 0.45); hp.rig.add(glow);
  const spill = new THREE.PointLight(0xc6d8ff, params.spill ?? 0.7, 2.6, 1.6); spill.position.set(0.15, -0.2, 1.1); hp.rig.add(spill);
  coldNight(scene, { fill: params.fill ?? 1.2, fillPos: V(-3.5, 7.0, 1.5), fillAt: V(0.5, 3.0, -7.0), rim: params.rim ?? 6, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(0.4, 4.6, -6.3), rimAngle: 0.3 });
  finishMetal(scene, envTex, 2.5);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK); camera.updateMatrixWorld(true);
  report(params, camera, W, H, { phone: hp.rig.position, top: hp.L(0, 0.52, 0), bottom: hp.L(0, -0.52, 0), thumb: hp.thumb.getWorldPosition(V(0, 0, 0)) });
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: CAM.distanceTo(P), aperture: params.ap ?? 0.0035, maxblur: 0.012 }, bloom: { strength: 0.3, radius: 0.5, threshold: 1.1 } });
  const subs = TAPS.some((tp) => Math.abs(t - tp) < 0.12) ? 3 : 1;
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, () => {}, params.mb ?? subs); },
  };
}
