// S01 (B01 0:00.00-0:01.47 flash-forward = S01a, 44 frames + B09 0:15.80-0:17.50 "the same take for real" = S01b,
// 51 frames): EXTREME CLOSE-UP inside the open coat closet, a very slow push-in (6% over each take), locked otherwise.
// Approved composition: the small round brass peephole sunk into the closet's back wall, in a thin ring of fresh
// cracked plaster (new), framed between two hanging coat sleeves: Milo's charcoal parka on frame LEFT, Brody's bright
// orange puffer on frame RIGHT (looking +x from the closet's threshold, +z is screen right), both soft in the
// foreground. Milo's cold flashlight beam comes over the camera through the gap between the coats and pools on the
// back wall around the peephole; dust motes hang in the beam. The peephole sits in the upper middle of the frame
// (nothing important below y 1450; the B01 corner clock is top-left and covers nothing).
// START (S01.png): t = 0, lens open (faint cold gleam + catchlight). END (S01-end.png): 6% pushed in, lens open.
// LIGHT: ONE key, Milo's phone flashlight (#f4f7ff spot from the LED on the phone's back) from the hallway behind the
// camera (Milo kneels in the hallway, phone at chest height, aimed up at the peephole); faint cold night fill.
// Closet OPEN WIDE (B01-B14). No characters in frame. Screen direction: looking +x into the closet, +z = screen right.
//
// CHARACTER LOCKS: none in frame (Milo's phone light only).
//
// ANIMATION PLAN (local frames, 30 fps; frame = round(t * 30); timeline events from edit/timeline.json)
//  Both takes: camera locked except the push-in (CAM0 -> 6% toward the peephole, EASE.inOut over the whole take);
//    focus = camera-to-peephole distance every frame. The beam trembles faintly (Milo's hand): its aim point moves by
//    smooth noise at ~7.5 Hz, 0.007 units (S01a) / 0.009 (S01b, he has just heard his own voice), so the pool's edge
//    shivers on the plaster. Motes drift in the beam. No characters, so no breathing/blinks.
//  S01a (B01, 44 frames)
//   f0  knock-1     IMPACT (quiet): the back wall + peephole push 0.012 toward the lens and 0.0035 sideways, full ON f0
//                   (keyed 0.3 frame early), one-sided damped ring at 9 Hz for ~6 frames; a puff of 50 plaster specks
//                   bursts out of the cracked ring ON f0 and sinks/fades over ~1.2 s; both sleeves start a slow sway
//                   (0.010 rad along the rod, 1.2 Hz, from rest, decaying over ~1.5 s).
//   f15 knock-2     the same, a little more: 0.016 push, 75 specks, sleeves +0.013 rad (superposed on the first sway).
//   f29 blink-1     the lens goes DARK for exactly 3 frames (f29, f30, f31: setOpen(0), catchlight off) and is back on
//                   f32 (on "voice"). Whole-frame switch (frameOf), so motion-blur sub-frames agree.
//   mb: f0-f3 3, f4-f8 2, f15-f18 3, f19-f23 2, else 1 (holds / the slow push).
//  S01b (B09, 51 frames)
//   no knocks (the wall is still; the sleeves hang at rest).
//   f33 blink-2     the lens goes DARK for f33, f34, f35 and is back on f36 (on "turn").
//   mb: 1 throughout (only the slow push and the faint beam tremble move).
// params (still mode, render.js): { beat: 'B01'|'B09', tag, t (local s), blink, push (0..1 override) }
// params (animate.js / render_timeline): { segment: 'S01a'|'S01b', seg: 'a'|'b', dur, fps }
import * as THREE from 'three';
import { CLOSET } from '../../lib/ep02-set.js';
import { flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, nightFill, beamMotes, poolEnv, litBrass, swingCoat } from '../../lib/ep02-open.js';
import { liveBake, EASE, remap, frameOf, swing, coneLight } from '../../lib/anim-g4.js';
import { report } from '../../lib/helpers-g4.js';
import { ring, rattle, tremble, ringPuff, subframes } from '../../lib/ep02-anim-open.js';

const P = CLOSET.peephole; // (5.7, 4.75, -8.6), faces -x
const CAM0 = new THREE.Vector3(3.55, 4.64, -8.6);
const LOOK = new THREE.Vector3(5.7, 4.68, -8.6);
export const CAMERA = { pos: [CAM0.x, CAM0.y, CAM0.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: 38, label: 'ECU: brass peephole between the coat sleeves (push-in 6%)' };

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const seg = params.seg || (params.beat === 'B09' ? 'b' : 'a');
  const beat = seg === 'b' ? 'B09' : 'B01';
  const dur = params.dur ?? (seg === 'b' ? 1.7 : 1.4667);
  const tag = params.tag || '';
  const t0still = params.t ?? (tag === 'end' ? dur : 0);
  const T0 = seg === 'b' ? 15.8 : 0; // the take's start on the episode clock (motes)
  const KNOCKS = seg === 'a' ? [{ f: 0, push: 0.012, side: 0.0035, n: 50, sway: 0.010, seed: 3 }, { f: 15, push: 0.016, side: 0.0045, n: 75, sway: 0.013, seed: 8 }] : [];
  const BLINK = seg === 'a' ? 29 : 33; // first dark frame (3 dark frames)

  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0, hemi: 0.2, env: 0.18 });
  const apt = buildSet(scene, beat, { ceilingLights: false });
  const ud = apt.userData;
  const ph = ud.peephole;
  ph.userData.setOpen(params.blink ? 0 : 1);
  // the back wall (the block behind the closet's back face) shudders with the peephole on each knock
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const backWall = ud.interior.children.find((o) => o.isMesh && (box.setFromObject(o), Math.abs(box.min.x - CLOSET.backX) < 0.02 && box.min.z <= CLOSET.box.z0 + 0.02 && box.max.z >= CLOSET.box.z1 - 0.02 && box.max.y > 7));
  const shakers = [ph, backWall].filter(Boolean).map((o) => ({ o, p: o.position.clone() }));

  // Milo's phone in the hallway (he kneels at about (-1.0, -8.7), phone at chest height), LED aimed at the peephole
  const phonePos = new THREE.Vector3(0.3, 2.95, -8.52);
  const aim0 = P.clone().add(new THREE.Vector3(0, 0.04, 0));
  const phone = phoneAt(scene, phonePos, P);
  // a tight beam: the pool falls off into blue-black around the peephole
  const fl = flashlightRig(scene, phone, { target: aim0, intensity: params.flash ?? 7, angle: 0.15, penumbra: 0.9, spill: 0.06, cone: false });
  nightFill(scene, { fillPos: new THREE.Vector3(-1.5, 6.0, -5.0), fillAt: new THREE.Vector3(5, 4.5, -8.6), fill: 0.5, rim: 0 });
  // the beam's own spill off the white door trim, on the sleeves' hallway faces
  const kick = new THREE.PointLight(0x9fb4ea, 0.35, 2.4, 1.8); kick.position.set(3.95, 4.2, -8.57); scene.add(kick);
  finishSet(scene, env);
  litBrass(ph, poolEnv(renderer, { dir: [-1, -0.25, 0], panel: params.panel ?? 2.2 }), params.bk ?? 1.0);

  const camera = new THREE.PerspectiveCamera(params.fov ?? 38, W / H, 0.02, 60);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), P, { n: 110, box: [[3.95, 5.6], [4.15, 5.35], [-8.95, -8.25]], angle: 0.17, size: [0.004, 0.01], opacity: 0.55 });
  // plaster dust knocked out of the cracked ring (lit by the beam, with a floor so it reads in the falloff)
  const inBeam = coneLight(fl.ledPos.clone(), P, { angle: 0.2, penumbra: 0.7, range: 14 });
  const puffs = KNOCKS.map((k) => ringPuff(scene, k.f / fps, k.n, { center: P.clone().add(new THREE.Vector3(-0.012, 0, 0)), r0: 0.11, r1: 0.2, H, seed: k.seed, size: [0.006, 0.016], out: 0.3, radial: 0.2,
    light: (x, y, z) => 0.3 + 0.7 * inBeam(x, y, z) }));
  const trem = seg === 'b' ? 0.009 : 0.007;

  const aim = new THREE.Vector3();
  function setState(tt) {
    const k = params.push ?? EASE.inOut(remap(tt, 0, dur)); // the whole take pushes in 6% (distance 2.15 -> 2.02)
    camera.position.copy(CAM0).lerp(LOOK, 0.06 * k);
    camera.lookAt(LOOK);
    camera.updateMatrixWorld(true);
    // knocks: the wall + peephole shudder (full on the event frame), the sleeves sway
    let push = 0, side = 0, up = 0, sway = 0;
    for (const kn of KNOCKS) {
      const te = kn.f / fps;
      push += ring(tt, te, { amp: kn.push, freq: 9, decay: 0.07 });
      side += rattle(tt, te, { amp: kn.side, freq: 12, decay: 0.05 });
      up += rattle(tt, te, { amp: kn.side * 0.6, freq: 10, decay: 0.05 });
      sway += swing(tt, te, { amp: kn.sway, freq: 1.2, decay: 0.6 });
    }
    for (const s of shakers) { s.o.position.copy(s.p); s.o.position.x -= push; s.o.position.z += side; s.o.position.y += up; }
    swingCoat(ud.coats.milo, { along: sway, out: 0.3 * sway });
    swingCoat(ud.coats.brody, { along: -0.8 * sway, out: 0.25 * sway });
    // the lens blink: dark for exactly 3 whole frames
    const f = frameOf(tt, fps);
    if (params.blink === undefined) ph.userData.setOpen(f >= BLINK && f < BLINK + 3 ? 0 : 1);
    // the beam's faint tremble (Milo's hand)
    const n = tremble(tt, seg === 'b' ? 5 : 2, 7.5);
    aim.copy(aim0); aim.y += n.y * trem; aim.z += n.z * trem;
    fl.update(aim);
    mupd(tt + T0);
    for (const pu of puffs) pu(tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(P);
  }
  let live = null;
  setState(t0still);
  report(params, camera, W, H, { peephole: P, gapL: new THREE.Vector3(4.9, 4.7, -8.74), gapR: new THREE.Vector3(4.9, 4.7, -8.4) });
  live = liveBake(renderer, scene, camera, W, H, { fps, bokeh: { focus: camera.position.distanceTo(P), aperture: 0.0014, maxblur: 0.012 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 } });
  const MB = seg === 'a' ? [[0, 3, 3], [4, 8, 2], [15, 18, 3], [19, 23, 2]] : [];
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.22,
    update(t) {
      const animated = params.segment || params.t === undefined && params.tag === undefined && params.beat === undefined;
      const tt = animated ? t : t0still;
      live.frame(tt, setState, params.mb ?? (animated ? subframes(tt, MB, fps) : 1));
    },
  };
}
