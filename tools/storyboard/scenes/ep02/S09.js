// S09 (B14 0:24.94-0:27.04, 2.10 s = 63 frames): close-up on the inside edge of the OPEN closet's door frame (the
// knob-side jamb, living-room side), the back of Brody's orange beanie soft at frame LEFT, still turned away toward the
// coats, oblivious. Three extra-long putty-gray fingers (the Late Guest's: 3 fingers x 4 segments, matte, one joint too
// many) are ALREADY curled around the frame edge at the height of his beanie, perfectly still: they come out of the
// dark closet along the jamb, wrap the white trim and rest their tips on the hallway wall. Nothing else of it, ever.
// Behind them, in the dark of the closet, the edge of Brody's own orange puffer.
// START (f0, 24.94 s): Milo's flashlight beam is just arriving, swinging UP from below right onto the frame: the
//   fingers sit in the beam's soft edge, half lit (the lowest tips in light, the knuckles in the dark).
// END (f62): the beam has settled square on them (it lands by f6 and holds): fully lit, horribly clear, every crease.
// LIGHT (one key): Milo's cold #f4f7ff phone flashlight from just behind-right of the lens and BELOW (Milo stands a step
// behind Brody holding the phone at chest height), so the fingers are lit from below and throw long shadows UP the
// trim and the wall. Faint cold night fill from the living room, a cold rim on the beanie from the front-door end.
// DoF: focus on the fingers (the key prop), the beanie soft in front. Fog very light (close-up).
// Camera: from the hallway's far (left-wall) side, just behind Brody's left shoulder at beanie height, looking east (+x)
// square on to the knob-side trim, fov 40: the back of the beanie and his shoulder fill the lower left, the white trim
// with the three fingers across it sits centre-right in the upper middle, the dark closet and his orange puffer between.
// Screen direction: screen right = toward the living room (+z); the front door is off frame left.
// Blocking: Brody stands at (1.7, -8.05) facing ENE into the closet (turned 0.45 rad toward the hinge side), arms
// hanging: checked clear of the open leaf (slats at z ~-10.4) and the knob trim (vertex-level hit test).
// Set state (ep02-set B14): closet OPEN WIDE (hinge -1.8), interior 'real' (coats, peephole), fingers on, couch in the
// room, blanket on its arm, flashlight on (in Milo's hand), strip by the closet (out of frame). Brody barefoot.
//
// ANIMATION PLAN (segment S09, local frames at 30 fps; 63 frames = 2.10 s; events from edit/timeline.json)
//   f0      the cut: Milo's beam is still swinging UP from below right (on Brody's shoulder / the puffer), the fingers in
//           its soft edge, half lit (= the approved S09.png).
//   f0-f6   the beam swings up and onto the fingers, eased out; it ARRIVES ON f6 = beam-fingers (string sting, the
//           heartbeat starts): the overshoot apex (4% past them) is keyed on f6, then it settles back by ~f10.
//           The light moves; nothing else does.
//   FINGERS: never move, not one frame (no transform is ever touched).
//   f6-f62  hold, fully lit (= the approved S09-end.png): the beam trembles a hair (0.012 units at 7 Hz: Milo's hand
//           shakes). Brody, oblivious, breathes slow and calm (3.2 s cycle, amp 0.5): the beanie rises and nods very
//           slightly. Brody never blinks (his face is unseen anyway). No figure gestures, no sync frames to dodge.
//   CAMERA: static setup with a tiny handheld drift (tense shot, C1): 0.005 units of smooth noise at 0.7 Hz on the
//           position (0.003 on the aim). No push-in. DoF: focus on the fingers, recomputed every frame (it follows
//           the drift).
//   Motion blur: 4 sub-frames f0-f6 (the beam swing), 2 on f7-f10 (its settle), 1 from f11 (hold).
import * as THREE from 'three';
import { makeApartment2, makeGuestFingers, flashlightRig, CLOSET } from '../../lib/ep02-set.js';
import { makeBrody, pose } from '../../lib/figures.js';
import { report, blankPhone } from '../../lib/helpers-g4.js';
import { liveBake, remap, EASE, wobble, breath, settleTo } from '../../lib/anim-g4.js';
import { nightLook, figBox, overlaps, hits } from '../../lib/ep02-g0410.js';
import { F, handheld, subframes } from '../../lib/ep02-anim-s04-10.js';

export const CAMERA = { pos: [-1.3, 6.1, -7.1], target: [3.4, 5.45, -7.2], fov: 40, label: 'close-up: three gray fingers on the knob-side jamb, Brody\'s beanie at left' };

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  const apt = makeApartment2('B14', { ceilingLights: false });
  scene.add(apt);
  const env = nightLook(renderer, scene, apt, { hemi: params.hemi ?? 0.2, fog: 0.006, env: 0.18 });
  const fingers = makeGuestFingers({ droop: params.droop ?? 0.55, arch: params.arch ?? 0.6 }); scene.add(fingers); // hooked and gripping, not straight rods
  const FT = new THREE.Vector3(3.45, CLOSET.fingersY, -6.85); // the middle of the grip on the trim

  // ---- Brody, a step back from the doorway, turned into the closet toward the coats (away from the lens)
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const bp = params.bp || [1.7, -8.05], yaw = params.yaw ?? 0.45;
  brody.position.set(bp[0], 0, bp[1]);
  brody.rotation.y = Math.PI / 2 + yaw; // faces +x (into the closet); a positive yaw turns him toward -z (the hinge side)
  const BASE = { armL: [-0.12, 0, -0.05], armR: [-0.06, 0, 0.05], head: [0.08, 0.1, 0], body: [0.06, 0, 0], legL: [0.02, 0, 0], legR: [-0.03, 0, 0] };
  pose(brody, BASE);

  // ---- Milo's phone (Milo himself is off-screen, behind-right of the lens): the flashlight is the key
  const PH = new THREE.Vector3(...(params.ph || [-0.9, 4.1, -6.6]));
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: 1.6 }); phone.position.copy(PH);
  phone.lookAt(PH.clone().multiplyScalar(2).sub(FT)); scene.add(phone);
  const fl = flashlightRig(scene, phone, { target: FT, intensity: params.fl ?? 9, angle: params.ang ?? 0.2, penumbra: 0.55, decay: 1.45, spill: 0.12, cone: false, led: false });

  // ---- night fill (cold, from the living room) + a faint cold rim on the beanie from the front-door end (kept low: the
  // beanie stays in deep shadow, darker than the puffer behind it)
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cold ?? 1.6, 8, 6); cold.position.set(-2.0, 6.5, 0.5); cold.lookAt(2.5, 4.5, -8.0); scene.add(cold);
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 6, 14, 0.35, 0.9, 1.5); rim.position.set(0.4, 8.4, -12.2); rim.target.position.set(2.2, 5.6, -8.5); scene.add(rim, rim.target);

  // ---- camera: behind Brody's left shoulder, at the beanie's height, square on to the knob-side trim
  const camera = new THREE.PerspectiveCamera(params.fov ?? CAMERA.fov, W / H, 0.05, 100);
  camera.position.set(...(params.cp || CAMERA.pos)); camera.lookAt(...(params.ct || CAMERA.target));
  camera.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  const r = brody.userData.rig;
  report(params, camera, W, H, { beanieTop: r.head.localToWorld(new THREE.Vector3(0, 0.95, 0)), head: r.head.getWorldPosition(new THREE.Vector3()), fingerMid: FT, tip: new THREE.Vector3(3.55, CLOSET.fingersY, -6.3), knuckles: new THREE.Vector3(4.37, CLOSET.fingersY, -7.2), jambTop: new THREE.Vector3(3.41, 7.4, -7.105) });
  if (params.report) {
    const b = figBox(brody); console.error('BRODY ' + JSON.stringify([b.min.toArray().map((v) => +v.toFixed(2)), b.max.toArray().map((v) => +v.toFixed(2))]));
    const uniq = (l) => [...new Set(l.map((h) => JSON.stringify([h[0], h[1], h[3], +h[2].toFixed(2)])))].slice(0, 8);
    console.error('HITS closet ' + JSON.stringify(uniq(hits(brody, apt.userData.closet, { verts: true }))) + ' rev ' + JSON.stringify(uniq(hits(apt.userData.closet, brody, { verts: true }))) + ' interior ' + JSON.stringify(uniq(hits(brody, apt.userData.interior))) + ' fingers ' + JSON.stringify(uniq(hits(brody, fingers))));
  }

  const focus = camera.position.distanceTo(FT);
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0018, maxblur: 0.008 }, bloom: { strength: 0.42, radius: 0.5, threshold: 0.9 } });
  const START = FT.clone().add(new THREE.Vector3(...(params.start || [0, -0.75, 0.5]))); // on Brody's shoulder / the coat
  const tgt = new THREE.Vector3();
  const camBase = camera.position.clone(), camAim = new THREE.Vector3(...(params.ct || CAMERA.target));
  const HH = params.hh ?? 0.005;
  function setState(t) {
    camera.position.copy(camBase).addScaledVector(handheld(t, 2.1, 0.7), HH);
    camera.lookAt(camAim.clone().addScaledVector(handheld(t, 7.3, 0.62), HH * 0.6));
    camera.updateMatrixWorld(true);
    live.bokehPass.uniforms.focus.value = camera.position.distanceTo(FT);
    const k = settleTo(t, 0, 6 / 30, { over: 0.04, settle: 0.12, ease: EASE.out });
    tgt.copy(START).lerp(FT, k).add(new THREE.Vector3(0, 0.012 * wobble(t, 3, 7), 0.012 * wobble(t, 5, 6.5)));
    fl.update(tgt);
    pose(brody, BASE); r.body.position.set(0, 0, 0);
    breath(brody, t, { amt: 0.5, rate: 3.2, seed: 1.3 });
  }
  const T_END = 62 / 30;
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.58 }, exposure: params.exp ?? 1.25,
    update(t) {
      const tt = params.tag === 'end' && params.time === undefined ? T_END : t;
      live.frame(tt, setState, params.mb ?? subframes(tt, [[0, 6, 4], [7, 10, 2]]));
    },
  };
}
