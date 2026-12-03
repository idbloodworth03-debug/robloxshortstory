// S17 (B25 0:45.85-0:48.75, 2.90 s = 87 frames): INSERT, extreme close-up on the phone in Milo's hand, static, a hard
//   shake on the third knock.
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
// END (S17-end.png, local t 2.667 = f80, the frame the third knock lands on): the jolt mid-kick: the phone and hand
//   snapping ~12 degrees clockwise and down-left (peak ~17 degrees a frame later), the lens shaken with it, the phone
//   smeared by motion blur.
// MOTION (for the animatic): 0.0-2.65 still (only the glow breathing; on knocks 1 and 2 nothing moves, the dread is
//   that he does not move); 2.65 the jolt (0.05 s up to the peak, a damped wobble settling by ~2.9) and a hard lens
//   shake (decay 0.12 s). Motion blur: 1 sub-frame while still, 32 through the jolt (no stepped ghost edges).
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
// params: { tag: ''|'end', t (local s), report }
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, coldNight, handPhone, SEAT, V } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';

// (review fix) recomposed as Milo's POV down onto the phone held out in his right hand: the screen low in frame (lit
// glass y ~975-1405, x ~470-690), so the KNOCK sound captions (x 500, y 760-940) sit on the blank, dim coat-hook wall
// and floor beyond his legs and the knock counter (top centre, y 327-377) on the wall above, never on the phone or hand.
// B25 is a silent beat (no spoken captions), so the phone may use the caption band; nothing below y ~1420.
const P0 = V(0.35, 4.3, -7.3), SC0 = 1.15;
const CAM0 = V(2.6, 8.0, -6.9), FOV = 55;
const LOOK0 = V(-1.0, 3.44, -7.4); // above and beyond the phone: the phone sits in the lower third
export const CAMERA = { pos: CAM0.toArray(), target: LOOK0.toArray(), fov: FOV, label: "insert: Milo's POV down at the phone held out in his right hand (screen low in frame)" };
const K3 = 2.65; // the third knock lands (f79.5 -> on f80)

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? (params.tag === 'end' ? 80 / 30 : 0.4);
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
  coldNight(scene, { fill: params.fill ?? 1.2, fillPos: V(-3.5, 7.0, 1.5), fillAt: V(0.5, 3.0, -7.5), rim: params.rim ?? 6, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(0.3, 4.9, -7.3), rimAngle: 0.3 });
  // POV (review fix): the hallway floor and the coat-hook wall beyond his legs get a faint cold night fill, so the
  // KNOCK captions sit on a dim, blank part of the set rather than a black void (B6)
  if (params.amb !== 0) { const amb = new THREE.SpotLight(0x5a6c9e, params.amb ?? 8, 16, 0.75, 1, 1.2); amb.position.set(1.2, 8.8, -6.2); amb.target.position.set(-2.6, 0.6, -7.6); scene.add(amb, amb.target); }
  finishMetal(scene, envTex, 2.5);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  const camBase = () => { camera.position.copy(CAM); camera.up.set(0, 1, 0); camera.lookAt(LOOK); };
  camBase(); camera.updateMatrixWorld(true);

  // the jolt: phone-local roll (clockwise = -z), a kick down-left and toward the lens; the lens shakes with it
  const jolt = (tt) => {
    const d = tt - K3;
    if (d <= 0) return 0;
    const rise = EASE.out(Math.min(1, d / 0.05));
    return rise * Math.exp(-Math.max(0, d - 0.05) / 0.16) * Math.cos(Math.max(0, d - 0.05) * 2 * Math.PI * 3.0);
  };
  const shake = (tt) => { const d = tt - K3; return d <= 0 ? [0, 0, 0] : [Math.sin(d * 97) , Math.sin(d * 71 + 1.3), Math.sin(d * 53 + 2.1)].map((v) => v * Math.exp(-d / 0.12)); };
  const PX = V(1, 0, 0).applyQuaternion(base.q), PY = V(0, 1, 0).applyQuaternion(base.q), PZ = V(0, 0, 1).applyQuaternion(base.q);
  function setState(tt) {
    const j = jolt(tt);
    hp.rig.position.copy(base.p).addScaledVector(PX, -0.12 * j).addScaledVector(PY, -0.16 * j).addScaledVector(PZ, 0.08 * j);
    hp.rig.quaternion.copy(base.q); hp.rig.rotateZ(-(params.roll ?? 0.3) * j); hp.rig.rotateX(0.06 * j);
    // the screen breathes; a tiny flicker as the speaker overloads
    hp.phone.userData.screen.material.emissiveIntensity = (params.si ?? 0.78) * (1 + 0.02 * Math.sin(tt * 2 * Math.PI / 1.9));
    hp.rig.updateMatrixWorld(true);
    camBase();
    const s = shake(tt);
    camera.position.addScaledVector(PX, 0.05 * s[0]).addScaledVector(PY, 0.05 * s[1]);
    camera.rotateZ(0.02 * s[2]);
    camera.updateMatrixWorld(true);
  }
  setState(t);
  report(params, camera, W, H, { phone: hp.rig.position, top: hp.L(0, 0.475 * SC, 0), bottom: hp.L(0, -0.475 * SC, 0), head: milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), knee: V(-0.1, 3.0, -7.0) });
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: CAM.distanceTo(P), aperture: params.ap ?? 0.0035, maxblur: 0.012 }, bloom: { strength: 0.3, radius: 0.5, threshold: 1.1 } });
  const subs = params.mb ?? (t > K3 - 0.02 && t < K3 + 0.35 ? 32 : 1); // (review fix) 32 sub-frames: no stepped ghost edges
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, setState, subs); },
  };
}
