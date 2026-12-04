// S01 (Part 2 story v2; B01 0:00.00-0:02.48 + B02 0:02.48-0:04.06 = the hook, one 4.06 s take; the SAME take again in
// B18 after the cut on the late third knock, 1.85 s into B18): CLOSE-UP of Milo's bedroom door's upper panel in the pitch
// dark ('dark' ambient, 5:59 AM). A local three.js storyboard mockup (not AI output).
// Composition: square on to the door's upper panel (the door faces +z: looking -z from the living room, +x = screen
// RIGHT, the hinge stile screen LEFT), the camera 1.76 below the peephole (about a toy figure's eye height) looking
// up at it (~22 deg). Review fix: pulled back ~1.3x and panned right, so the frame shows the door as a door: the lens
// on the left third (~(326, 897) of 1080x1920), the upper raised panel's moulding (its top rail above the lens and its
// latch-side edge down the right of frame) and the door's top edge with the head casing across the top (~y 330). (The
// door's latch EDGE itself is 1.5 units from the lens, about a full frame width at this size: putting it in would need
// ~1.9x the distance and a peephole half this size, so the panel's latch-side moulding stands in for it.) The small
// round brass peephole that was never there sits high on the door (y 6.21, the closet peephole's height, well above a
// toy figure's head), in a ring of chipped paint and crazing cracks (review fix: shallower, pale raw wood, not a black
// crater; ep02v2-set crackedPaintTexture). Clear of the top-left corner clock and of the caption band y 1150-1270.
// Nothing else: no figure, no hand.
// START (S01.png, t 0 = B01 frame 0, the late third knock: the leaf is mid-jolt, invisible in a still).
// BLINK (S01-blink.png, t 1.66 = 'me' in B01): the lens dark (setOpen 0); 4 frames in the cut.
// END (S01-end.png, t 4.06 = B02's last frame): the very slow push-in done (10% of the distance, eased).
// LIGHT: the 'dark' ambient (darkAmbient: no in-world source at all: no lamp, no moon, no dawn): a blue-black base, a
// very faint cold area fill from the camera side and a cold hemisphere. Review fix (dark continuity): the door is no
// longer evenly lit at ~48; a soft, wide cold pool from just above the lens (no hotspot, no visible source) falls off
// from the peephole: door mid-tone ~25-30 around it (the section's common level, as S11/S12/S13), under ~12 toward the
// frame edges. The brass catches a little light: its own dim neutral reflection (a soft panel high behind the lens in a
// dark room), so the brass head is the brightest thing in frame and reads as brass, not as a lamp. No bloom on
// anything but the gleam.
//
// CHARACTER LOCKS: none in frame.
//
// MOTION PLAN (for step 4; local seconds of the take; the same take is used in B01-B02 and in B18 from its cut):
//   camera   locked off, one straight push toward the peephole: 10% of the distance (EASE.inOut over 4.06 s), focus on
//            the brass every frame.
//   f0       the late third knock: the leaf jolts toward the lens (apt.apply: state.knock), full on f1, gone by ~f6.
//   'me'     (B01 'me' at 1.66 s; in B18 the same take's 'me' falls at take time 1.71 s) the lens goes dark for exactly
//            4 frames from the word's onset and comes back: setOpen(0).
//   no other movement.
// ANIMATION (step 4, edit/timeline.json wins over the plan above; lib/ep02v2-anim-g1.js): the scene is built once and
//   update(t) plays the take at local t (take time = local time, in both uses). S01a = B01-B02, 122 frames (episode
//   0.000-4.067); S01b = B18 from its cut on the late third knock, 119 frames (60.900-64.867), the SAME take (frame for
//   frame the same picture as S01a) except the blink, which follows its own word:
//   f0        knock-hook / knock-3: the leaf jolts toward the lens. doorKnock(): the state machine's knockJolt value
//             on f0 (0.79, = the approved S01.png) with a short 8 Hz rattle back in its stops: f1 0.33, f2 0.12,
//             f3 0.14, f4 0.11, gone by f6 (the edit adds the scare-peak frame shake). 2 motion-blur sub-frames f0-f3.
//   blink     S01a: frames 50-53 (1.667-1.767, from 'me' at 1.660); S01b: frames 51-54 (from 'me' at 1.700): the lens
//             dark (setOpen 0) for exactly 4 frames, then open again. Never the knock frames.
//   camera    the one straight push toward the peephole, 10% of the distance, EASE.inOut over the 4.06 s take (S01b
//             ends 0.1 s before the take's end: 99.7% of the push), focus on the brass every frame. No other motion.
// params (still mode): { tag: ''|'blink'|'end', t (take seconds), blink (0|1), push (0..1), cam, look, fill, hemi,
//   env, pool, poolA, panel, brass, gleam, exp, fov, report }
// params (animation, render_timeline.py): { segment: 'S01a'|'S01b', seg: 'a'|'b' } (+ knockAmp, a scale on the jolt)
import * as THREE from 'three';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';
import { report, darkenCeiling, floors } from '../../lib/helpers-g4.js';
import { makeApartmentV2, v2State, darkAmbient, peepholeGleam, PEEPHOLE_BEDROOM, BEDROOM_DOOR } from '../../lib/ep02v2-set.js';
import { softBrassEnv, litMetal } from '../../lib/ep02v2-s0107.js';
import { G1_TIMES, g1Segment, doorKnock, frameWindow, subAt } from '../../lib/ep02v2-anim-g1.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAKE = 4.06;                      // B01 + B02 (the B18 use is the same take, 3.98 s of it)
const P = PEEPHOLE_BEDROOM.clone();     // (-6.6, 6.21, -3.72), facing +z
const LOOK = V(P.x + 0.34, 6.1, P.z);   // review fix: pulled back ~1.3x and panned right: the lens on the left third
const CAM0 = V(P.x + 0.4, 4.45, P.z + 4.07); // below the lens (a toy figure's eye height is ~5), looking up at it
const POOL = 0.32, POOL_A = 0.36;         // the falloff: a soft cold pool on the lens, dark toward the frame edges
const PUSH = 0.10;
const FOV = 38;
export const CAMERA = { pos: [CAM0.x, CAM0.y, CAM0.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "CU: the new peephole high on Milo's bedroom door (its panel moulding, top edge and head casing in), pitch dark, falling off from the lens (push-in 10%)" };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const t = params.t ?? (tag === 'end' ? TAKE : tag === 'blink' ? 1.66 : 0);
  const beat = t < 2.48 ? 'B01' : 'B02';
  const st = v2State(beat, beat === 'B01' ? t : t - 2.48);
  const scene = new THREE.Scene();
  const apt = makeApartmentV2(st);
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }
  const ud = apt.userData;
  const ph = ud.bedroomPeephole;

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 80);
  const k = params.push ?? EASE.inOut(remap(t, 0, TAKE));
  const cam0 = params.cam ? V(...params.cam) : CAM0, look = params.look ? V(...params.look) : LOOK;
  camera.position.copy(cam0).lerp(look, PUSH * k);
  camera.lookAt(look);
  camera.updateMatrixWorld(true);

  const amb = darkAmbient(renderer, scene, { camera, at: P, fill: params.fill ?? 0.12, hemi: params.hemi ?? 0.05, env: params.env ?? 0.06, fog: 0 });
  // review fix (dark continuity): the faint cold fill falls off from the lens (door mid-tone ~25-30 around it, under 12
  // toward the frame edges): a soft, wide cold pool from just above the lens (no source in frame, no hotspot)
  const pool = new THREE.SpotLight(0x5a6c9e, params.pool ?? POOL, 0, params.poolA ?? POOL_A, 1.0, 0);
  pool.position.copy(cam0).add(V(0, 0.3, 0.2)); pool.target.position.copy(P).add(V(0, 0.3, 0)); scene.add(pool, pool.target);
  amb.finish(scene);
  // the brass catches a little light: a dim neutral reflection (no source in frame), so it reads as brass
  litMetal(ph, softBrassEnv(renderer, { panel: params.panel ?? 1.0 }), params.brass ?? 2.6);
  peepholeGleam(ph, params.gleam ?? 0.6);
  const blink = params.blink ?? (tag === 'blink' ? 1 : 0);
  ph.userData.setOpen(blink ? 0 : 1);

  report(params, camera, W, H, { peephole: P, doorTop: V(P.x, 7.25, P.z), knob: ud.bedroomDoor.knob.getWorldPosition(V(0, 0, 0)), slabL: V(BEDROOM_DOOR.slabX[0], 6.2, P.z), slabR: V(BEDROOM_DOOR.slabX[1], 6.2, P.z) });
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(P), aperture: 0.0012, maxblur: 0.008 }, bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 } });

  // ---------------------------------------------------------------- animation (step 4): the take at local time T
  const seg = g1Segment(params);
  const ev = seg ? G1_TIMES[seg] : null;
  function setState(T) {
    const kk = params.push ?? EASE.inOut(remap(T, 0, TAKE));
    camera.position.copy(cam0).lerp(look, PUSH * kk);
    camera.lookAt(look);
    camera.updateMatrixWorld(true);
    if (live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(P);
    ud.bedroomDoor.knock((params.knockAmp ?? 1) * doorKnock(T, ev.knock / 30));
    ph.userData.setOpen(frameWindow(T, ev.blink, ev.blink + 3) ? 0 : 1);
  }
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.05, vignette: 0.5 }, exposure: params.exp ?? 1.2,
    update(tt) {
      if (!seg) { live.frame(t, () => {}, 1); return; } // still mode: the approved storyboard frame, unchanged
      live.frame(tt, setState, subAt(tt, [[0, 3, 2]]));
    },
  };
}
