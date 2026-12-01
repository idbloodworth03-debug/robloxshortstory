// S19 (0:48.7-0:51.9, 3.2 s = 96 frames): medium shot of the SHUT closet door in the pitch-dark hallway, very slow
// push-in. Approved storyboard frame: the white slatted closet door fully shut, thin black gaps between the slats, a
// low white phone-flashlight beam from off-camera left (Milo, kneeling) the only light; the brass glint high up.
// Strip under the front door: OFF (died at 0:39.53). Closet: SHUT (from 0:40.1 on). No creature, no eyes, ever.
//
// MOTION PLAN (local time / frame; events from edit/timeline.json):
//   0.00-3.20  camera: very slow push-in (dolly ~0.75 units toward the slats, ~8%), ease-in start, plus a barely-there
//              handheld drift. Focus follows the closet face.
//   0.00-0.99  dead silence: the door perfectly still. Only the flashlight beam trembles a little (Milo's hand).
//   1.00 f30   CLOSET-KNOCK (from INSIDE): on frame 30 the leaf is already shoved out into the hallway in its frame
//              (translation + a hair of hinge swing), then rings out in ~0.45 s; every slat rattles with its own
//              phase and decays; the knob jiggles; dust shaken off the header and the louvers falls through the beam
//              (lit only where the beam is). Milo flinches off-camera: the beam jerks up-right on f30 and settles
//              back over ~0.5 s with a stronger tremble afterwards. NO camera shake (the edit shakes the frame).
//   1.45-1.70  everything perfectly still again (the dust keeps falling).
//   1.70 f51   GLINT-2: a round brass glint pops on high between two slats (slat gap 26, ~6.6 units up: the height
//              of something very tall): full on frame 51 with a short flare (the brass "tick"), settles by f56.
//   2.60 f78   GLINT-BLINK: one blink, a 3-frame dip (f78 0.25, f79 0.0, f80 0.3), back to full on f81.
//   2.61-3.20  hold: the glint steady (tiny shimmer), the push-in continues, the beam trembles.
// Motion blur: 4 sub-frames over the rattle (f29-f44), 1 elsewhere (slow push, crisp glint frames).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, closetVoid, slatGapY, darkenCeiling, floors, softSpot, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake, impact, envelope, wobble, rng, frameOf, fallingDust, motes, coneLight, glint, remap, EASE, lerp } from '../../lib/anim-g4.js';

const T_KNOCK = 1.0, F_GLINT = 51, F_BLINK = 78;

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.22, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: 0.18, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;
  const closet = apt.userData.closet, { hinge, leaf, knob } = closet.userData;
  const leafBase = leaf.position.clone();
  // the louvers only: the stiles and rails are RoundedBoxGeometry, whose .type is ALSO 'BoxGeometry' (it extends it),
  // so pick the slats by their real size (2.5 x 0.17 x 0.06); the stiles and rails never rattle in their own leaf.
  const slats = leaf.children.filter((c) => c.isMesh && c.geometry.type === 'BoxGeometry' && c.geometry.parameters.width > 2 && c.geometry.parameters.height < 0.2);
  const r = rng(7);
  // amplitude capped at 0.12 rad: about -0.6 +- 0.12 the slat's rotated section (0.17 x 0.06) stays inside the 0.16-deep
  // stiles it is housed in (half-depth 0.085 sin r + 0.03 cos r <= 0.079 < 0.08), so the ends never poke out of them
  const slatK = slats.map((s) => ({ s, x0: s.rotation.x, y0: s.position.y, amp: 0.07 + r() * 0.05, f: 7 + r() * 4, ph: (r() - 0.5) * 1.2, dec: 0.1 + r() * 0.08, dl: r() * 0.02 }));
  const knobBase = knob.position.clone();

  // the flashlight: low, from Milo kneeling off-camera left, a little tilted (the "shaky" beam)
  const flashPos = new THREE.Vector3(-1.4, 1.5, -5.0), flashTgt = new THREE.Vector3(CL.x, 1.9, CL.z + 0.4);
  const flash = softSpot(scene, { intensity: 70, distance: 26, angle: 0.4, penumbra: 0.9, decay: 1.5, pos: flashPos, target: flashTgt });
  flash.map = null;
  // faint cold night fill so the walls stay blue-black shapes, never pitch black
  const cold = new THREE.RectAreaLight(0x5a6c9e, 1.1, 6, 4);
  cold.position.set(-2.5, 7.0, -3.0); cold.lookAt(3.6, 2.5, -10.5); scene.add(cold);
  // the flashlight's bounce off the boards and the slats (soft, cold)
  const bounce = new THREE.PointLight(0xc8d4ff, 2.0, 6, 1.6); bounce.position.set(1.8, 0.6, -7.6); scene.add(bounce);

  // the brass glint between two slats, high up (same placement and size as the storyboard's closetGlint)
  const gl = glint(scene, new THREE.Vector3(CL.x - 0.012, slatGapY(26) + 0.02, CL.z + 0.15), { core: 0.07, halo: 0.5, strength: 7, haloStrength: 0.8 });

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.35; f.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(64, W / H, 0.05, 200);
  const camBase = new THREE.Vector3(-3.1, 2.7, -4.6), look = new THREE.Vector3(CL.x, 4.1, CL.z - 0.35);
  const pushDir = look.clone().sub(camBase).normalize();
  camera.position.copy(camBase); camera.lookAt(look);
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(CL.x, 3, CL.z), camera);
  // dust shaken off the closet header and the louvers by the knock, pushed out into the hallway, lit by the beam
  const beamLight = coneLight(flashPos, flashTgt, { angle: 0.55, penumbra: 0.9, range: 16 });
  const lit = (x, y, z) => 0.22 + 0.9 * beamLight(x, y, z);  // final QA: the dust must read outside the beam too
  const dustTop = fallingDust(scene, T_KNOCK - 0.3 / fps, 110, { box: [[CL.x - 0.32, CL.x - 0.12], [CL.h + 0.05, CL.h + 0.35], [CL.z - 1.5, CL.z + 1.5]], out: [-0.35, 0, 0],
    v0: 0.9, vt: 0.55, life: [1.6, 2.3], size: [0.018, 0.045], opacity: 1.0, camera, H, seed: 21, light: lit });
  const dustSlats = fallingDust(scene, T_KNOCK - 0.3 / fps, 90, { box: [[CL.x - 0.22, CL.x - 0.1], [1.2, CL.h - 0.4], [CL.z - 1.2, CL.z + 1.2]], out: [-0.25, 0, 0],
    v0: 0.5, vt: 0.4, life: [1.2, 2.0], size: [0.014, 0.034], opacity: 0.9, camera, H, seed: 33, light: lit });
  // a few slow motes always hanging in the beam (idle life in the dead silence); the knock's air push nudges them
  const floatMotes = motes(scene, 40, { box: [[0.0, 3.2], [0.6, 4.2], [CL.z - 1.8, CL.z + 2.6]], size: [0.008, 0.018], opacity: 0.45, drift: 0.09, speed: 0.3, camera, H, seed: 4,
    light: beamLight, kick: (t) => ({ x: -0.12 * envelope(t, T_KNOCK, 0.5) * (t > T_KNOCK ? 1 - Math.exp(-(t - T_KNOCK) * 6) : 0), y: 0, z: 0 }) });

  const live = dbg ? null : liveBake(renderer, scene, camera, W, H, { bokeh: params.nobokeh ? null : { focus: camBase.distanceTo(new THREE.Vector3(CL.x, 4, CL.z)), aperture: 0.0005, maxblur: 0.004 }, bloom: params.nobloom ? null : { strength: 0.6, radius: 0.5, threshold: 0.85 }, fps, samples: params.samples ?? 4 });
  if (params.noshadow) renderer.shadowMap.enabled = false;

  function setState(t) {
    // ---- camera: very slow push-in (+ a barely-there drift); no shake on the knock (the edit shakes the frame)
    const kp = remap(t, 0, 3.2), push = 0.75 * (0.5 * kp + 0.5 * kp * kp); // soft start, then a steady creep
    camera.position.copy(camBase).addScaledVector(pushDir, push)
      .add(new THREE.Vector3(0.006 * wobble(t, 3, 0.9), 0.005 * wobble(t, 8, 0.7), 0.004 * wobble(t, 13, 0.8)));
    camera.lookAt(look);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(new THREE.Vector3(CL.x, 4, CL.z));

    // ---- the knock from inside: the leaf shoved out into the hallway in its frame, ringing out
    const kn = impact(t, T_KNOCK, { amp: 1, freq: 7.5, decay: 0.075 });
    const kn2 = impact(t, T_KNOCK, { amp: 1, freq: 11, decay: 0.05, phase: 0.7 });
    leaf.position.copy(leafBase);
    leaf.position.z += 0.13 * kn + 0.025 * kn2;        // closet-local +z = out into the hallway
    leaf.position.y += 0.02 * Math.abs(kn2);           // the leaf jumps on its latch
    hinge.rotation.y = 0.014 * kn;                    // a hair of swing about the hinges
    leaf.rotation.z = 0.004 * kn2;                    // racks in its frame
    for (const k of slatK) {
      k.s.rotation.x = k.x0 + impact(t, T_KNOCK + k.dl, { amp: k.amp, freq: k.f, decay: k.dec, phase: k.ph });
      k.s.position.y = k.y0 + 0.004 * impact(t, T_KNOCK + k.dl, { amp: 1, freq: k.f * 1.3, decay: k.dec * 0.8, phase: k.ph + 1 });
    }
    knob.position.copy(knobBase); knob.position.z += 0.02 * impact(t, T_KNOCK, { amp: 1, freq: 13, decay: 0.06, phase: 0.4 });

    // ---- the flashlight in Milo's shaking hand: a small tremble, a flinch on the knock, more tremble after
    const fl = envelope(t, T_KNOCK, 0.22, { attack: 0.02 });
    const shakeAmt = 0.035 + 0.05 * Math.min(1, remap(t, T_KNOCK, T_KNOCK + 0.2)) * (0.6 + 0.4 * Math.exp(-(t - T_KNOCK) / 1.2));
    flash.target.position.copy(flashTgt).add(new THREE.Vector3(0,
      shakeAmt * wobble(t, 1, 7) + 0.55 * fl, shakeAmt * wobble(t, 2, 6.3) + 0.35 * fl));
    flash.position.copy(flashPos).add(new THREE.Vector3(0, 0.03 * wobble(t, 5, 5) + 0.12 * fl, 0.02 * wobble(t, 6, 4.4)));
    flash.target.updateMatrixWorld();

    // ---- the glint: pops on at f51 with a short flare, one 3-frame blink at f78
    const f = frameOf(t, fps);
    let g = 0;
    if (f >= F_GLINT) {
      g = 1 + 0.45 * Math.exp(-(t - F_GLINT / fps) / 0.06) + 0.04 * Math.sin(t * 9.3) * Math.sin(t * 5.1);
      const dip = { [F_BLINK]: 0.25, [F_BLINK + 1]: 0.0, [F_BLINK + 2]: 0.3 }[f];
      if (dip !== undefined) g = dip;
    }
    gl.set(g, camera);

    dustTop(t); dustSlats(t); floatMotes(t);
  }

  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 }, update(t) { setState(t); } };
  return {
    scene: live.scene, camera: live.camera, post: { grain: params.nograin ? 0 : 0.06, vignette: 0.6 }, exposure: 1.2,
    update(t) {
      const fast = t > T_KNOCK - 1.5 / fps && t < T_KNOCK + 0.48;
      live.frame(t, setState, params.mb ?? (fast ? 4 : 1));
    },
  };
}
