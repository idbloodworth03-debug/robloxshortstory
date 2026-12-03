// S02 (B02 0:01.47-0:03.10, 49 frames = 1.633 s): CLOSE-UP on Milo's face and shoulders at the open closet, static (a
// reaction shot).
// Story: B02 "And it says it's my turn." (V.O.) Cut on the late third knock: Milo, kneeling in the hallway square on to
// the open coat closet, flinches (shoulders jump, the beam jerks) and freezes rigid, the beam trembling in his hand.
// Approved composition: the closet's point of view, square on, looking back out at Milo (-x: +z = screen LEFT, so his
// RIGHT hand, at +z, is screen left as it should be facing the lens), on a long lens. His face sits in the upper middle
// of the frame (head centre ~y 830, chin ~y 1115); his shoulders run off both sides; his RIGHT arm comes down-forward to
// the phone held low in front of him (below frame), its LED aimed past the lens at the peephole. Behind him: the dark
// hallway's left wall in cold night fill. Nothing important below y 1450 (the B02 top label and the corner tally sit up
// top and cover nothing: the face is below y 500).
// START = the approved still (S02.png, t = 0): the flinch on the third knock: FACE scared (wide eyes, small 'o'), head
// pulled back a touch, the phone tilted off the peephole by the jerk. The rest of the take is the freeze.
// LIGHT: Milo lit from BELOW by his own flashlight: the phone's screen glow and the LED's side spill on his chin and
// under his brows (cold #bcd0ff), plus the beam's soft bounce back off the white closet behind the lens (cold, low, on
// his face front); a cold rim from the front-door end on his hair and shoulder (B6). The beam itself goes over the
// lens into the closet (Milo aims it at the peephole). Ceiling lights OFF. Fog 0.008 (close-up, not an ECU).
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with
//   a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth (here the 'scared'
//   variant: eyes wider, brows higher, small 'o' mouth). Oversized plain charcoal-gray hoodie with the hood down and no
//   print. Black joggers, white socks, no shoes.
//
// ANIMATION PLAN (local frames, 30 fps; the camera is LOCKED OFF: a reaction shot; focus = camera-to-head every frame)
//   f0  knock-3     the cut lands ON the knock. STARTLE s(t): already 0.9 of the flinch on f0 (= the approved still's
//                   pose), PEAKS at 1.0 + 6% on f1 (within 3 frames of the hit), then relaxes (critically damped,
//                   ~0.25 s) to HOLD 35% of the flinch from ~f10 on. The flinch = shoulders jump (+0.12 body rise),
//                   rocked back on his heels (lean +0.10), chin pulled up/back (head x -0.09), the free LEFT hand jerks
//                   up off his thigh (stays below the frame edge), the phone hand jerks (the beam
//                   jerks down-right off the peephole and only partly comes back: 0.97 -> 0.55 of the jerk).
//   tremble         the phone hand (and so the arm block at frame left and the underlight on his face) trembles with
//                   smooth noise at ~9 Hz: 0.032 units right after the knock, decaying to 0.013 by ~f25 (fear).
//   breathing       held for the startle, then fast shallow fear breathing (1.3 s cycle, 1.2x amplitude) from ~f12.
//   f29 "turn"      (word, no event) his shoulders creep up a hair and the chin tucks (a hunch: +0.03 rise, head
//                   +0.03 rad), apex ON f29, eased in from f22, held.
//   blinks          none: the eyes stay wide (frozen fear; the scared decal has no blink, and a blink would soften it).
//   decals          miloScared throughout (no swaps).
//   mb              f0-f3 6 sub-frames (the snap), f4-f9 3 (the settle), then 2 (the 9 Hz tremble).
// params (still mode): { t (local s, default 0), tremble (0..1, default 1), exp }
// params (animate.js / render_timeline): { segment: 'S02', dur, fps }
import * as THREE from 'three';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, flashlightRig, screenGlowRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, aimPhone, nightFill, beamMotes } from '../../lib/ep02-open.js';
import { aimLimb, handPos, kneel, report, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake, breath, clamp01, EASE, remap } from '../../lib/anim-g4.js';
import { F, gesture, tremble, subframes } from '../../lib/ep02-anim-open.js';

const DUR = 1.6333;
const P = CLOSET.peephole;
const MILO = new THREE.Vector3(-0.75, 0, -8.7); // kneeling square on to the closet, about where S01's beam comes from
// B5 cheat ("hide a wall"): a long lens from behind the closet's back wall, its near plane cutting away the closet (the
// back wall, the coats, the rod) so only the hallway in front of the threshold is seen; the long lens keeps his
// rigid toy arm from ballooning toward the lens.
const CAM = new THREE.Vector3(7.4, 3.36, -8.46), LOOK = new THREE.Vector3(-0.88, 2.93, -8.69);
const FOV = 27, NEAR = 3.9;
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'CU: Milo at the open closet, lit from below by his phone flashlight (static)' };

// The startle: 0.9 on f0 (the approved still), peak 1.06 on f1, then a critically damped relax to a 35% hold.
const TP = F(1);
function startle(t) {
  if (t < TP) return lerpN(0.9, 1.06, EASE.out(remap(t, 0, TP))); // (sub-frames before f0 hold 0.9: the cut)
  const d = t - TP, tau = 0.075;
  return 0.35 + 0.71 * (1 + d / tau) * Math.exp(-d / tau);
}
const lerpN = (a, b, k) => a + (b - a) * k;

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const animated = !!params.segment;
  const tStill = params.t ?? 0;
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0.008, hemi: 0.22, env: 0.2 });
  buildSet(scene, 'B02', { ceilingLights: false });

  // ---------------------------------------------------------------- Milo
  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  const yaw = params.myaw ?? 0.06; // facing +x (the closet), a hair toward the lens side
  setFace(milo, FACE_VARIANTS.miloScared);
  // the printed face under an underlight: a matte print (no clearcoat sheen across the eyes)
  const fm = mr.head.getObjectByName('FACE').material; fm.clearcoat = 0.15; fm.roughness = 0.75;
  const fwd = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), right = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); // his front, his right (+z)
  const base = MILO.clone();
  const grip0 = base.clone().addScaledVector(fwd, params.fx ?? 1.35).addScaledVector(right, params.side ?? 0.55).setY(params.py ?? 1.45);
  const thigh = base.clone().addScaledVector(fwd, 0.95).addScaledVector(right, -1.35).setY(0.95);
  const chest = base.clone().addScaledVector(fwd, 0.95).addScaledVector(right, -1.5).setY(1.1); // a small jerk up off the thigh, out to the side: it stays out of frame
  const jerk = new THREE.Vector3(0, -0.35, 0.25); // the beam jerked off the peephole on the flinch (down and to his right)
  const tr = params.tremble ?? 1;
  const head = new THREE.Vector3(), phonePos = new THREE.Vector3(), grip = new THREE.Vector3(), aim = new THREE.Vector3();

  // pose for time t; s = the startle (0.9 = the approved still)
  function poseMilo(tt) {
    const s = animated ? startle(tt) : 0.9;
    const u = s - 0.9; // offset from the approved still's pose
    const hunch = animated ? gesture(tt, F(29), { pre: 0.0, rise: 0.23, antic: 0, over: 0.05, settle: 0.3, hold: 1, ease: EASE.inOut }) : 0;
    kneel(milo, { lean: 0.05 + 0.10 * u });
    milo.position.x = MILO.x; milo.position.z = MILO.z;
    milo.rotation.y = Math.PI / 2 + yaw;
    mr.body.position.y += 0.12 * u + 0.03 * hunch;
    mr.head.rotation.set(-0.06 - 0.09 * u + 0.03 * hunch, 0.04, 0.03);
    if (animated) breath(milo, tt, { amt: 1.2 * clamp01((tt - 0.3) / 0.25), rate: 1.3, seed: 0.8 });
    milo.updateMatrixWorld(true);
    // RIGHT hand: the phone low under his chin, a little to his right, trembling (fear: ~9 Hz, doubled after the knock)
    const ta = animated ? 0.013 + 0.019 * Math.exp(-Math.max(0, tt) / 0.3) : 0;
    const n = tremble(tt, 3, 9);
    grip.copy(grip0).addScaledVector(n, ta * tr);
    grip.y += 0.06 * Math.max(0, u + 0.2) * 0.5; // the hand jerks up with the shoulders
    aimLimb(mr.armR, grip, 0.25);
    // LEFT hand: on his thigh; it jerks up toward his chest on the flinch and drops back to ~35%
    const lk = clamp01(0.25 + 0.75 * (s - 0.35) / 0.65) * (animated ? 1 : 0);
    aimLimb(mr.armL, thigh.clone().lerp(chest, lk), -0.2);
    milo.updateMatrixWorld(true);
    mr.head.getWorldPosition(head);
    phonePos.copy(handPos(mr.armR, -0.12));
    const j = animated ? 0.55 + 0.42 * clamp01((s - 0.35) / 0.55) : 1;
    const sh = tremble(tt, 7, 8.5).multiplyScalar(animated ? ta * 2.2 * tr : 0);
    aim.copy(P).addScaledVector(jerk, j).add(sh);
    return s;
  }
  poseMilo(tStill);
  scene.updateMatrixWorld(true);
  const phone = phoneAt(scene, phonePos, aim, { intensity: 1.3 });
  const fl = flashlightRig(scene, phone, { target: aim, intensity: 16, angle: 0.3, penumbra: 0.85, spill: 0.2, cone: false });
  // LIT FROM BELOW: the screen glow (it faces him) and the LED's side spill come up under his chin and brows
  const faceAim = head.clone().add(new THREE.Vector3(0, 0.15, 0));
  const sg = screenGlowRig(scene, phone, { face: faceAim, faceKey: params.under ?? 80, angle: 0.45, rect: 3, point: 1.2, screen: 1.4 });

  // ---------------------------------------------------------------- the beam's bounce + night fill + rim
  const bounce = new THREE.RectAreaLight(0xc8d4f0, params.bounce ?? 0.6, 2.4, 1.6);
  bounce.position.set(3.3, 1.4, -8.6); bounce.lookAt(head); scene.add(bounce);
  nightFill(scene, { fillPos: new THREE.Vector3(2.5, 6.0, -4.0), fillAt: head.clone(), fill: params.fill ?? 0.2, rim: 0 });
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 16, 10, 0.35, 0.9, 1.5);
  rim.position.set(-2.6, 6.6, -11.6); rim.target.position.copy(head).add(new THREE.Vector3(0, 0.3, 0)); scene.add(rim, rim.target);
  finishSet(scene, env);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, NEAR, 80);
  camera.position.copy(CAM); camera.lookAt(LOOK); camera.updateMatrixWorld(true);
  const p0 = phonePos.clone();
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), aim.clone(), { n: 80, box: [[p0.x + 0.4, 3.4], [2.3, 4.2], [-9.1, -8.1]], angle: 0.3, size: [0.005, 0.012], opacity: 0.5 });

  function setState(tt) {
    poseMilo(tt);
    aimPhone(phone, phonePos, aim);
    fl.update(aim);
    sg.update(faceAim.copy(head).add(new THREE.Vector3(0, 0.15, 0)));
    mupd(1.47 + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  let live = null;
  setState(tStill);
  report(params, camera, W, H, { head, chin: head.clone().setY(head.y - 0.6), phone: phonePos, led: fl.ledPos, peephole: P });
  const dbg = debugCamera(scene, params, W, H, head, camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { fps, bokeh: { focus: camera.position.distanceTo(head), aperture: 0.0009, maxblur: 0.01 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.9 } });
  const MB = [[0, 3, 6], [4, 9, 3]];
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(t) {
      const tt = animated ? t : tStill;
      live.frame(tt, setState, params.mb ?? (animated ? subframes(tt, MB, fps, 2) : 3));
    },
  };
}
