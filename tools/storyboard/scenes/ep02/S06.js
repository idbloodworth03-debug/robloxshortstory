// S06 (Part 2 story v2; B08 0:22.79-0:25.14, 2.35 s): TWO-SHOT of Brody and Milo kneeling side by side at the open
// closet, seen from inside it (the back wall's point of view). A local three.js storyboard mockup (not AI output).
// Composition: the lens sits behind the closet's back wall, a little below the peephole, looking straight out (-x) into
// the hall, level and just above the boys' kneeling heads, a lens shift dropping the frame 15% (screen LEFT = +z, the living-room end: Brody; screen RIGHT = -z, the
// front-door end: Milo). The back wall and the coats are behind the lens, just off frame (a storyboard cheat: the
// camera stands behind the wall and the near plane cuts through the wall, the coats and the closet's front wall, so
// the frame starts at the closet's threshold). Both boys face the lens, kneeling in the doorway, lit by the beam's
// spill off the closet's white walls; the dark hall and its coat-hook wall behind them.
// Review fix: pulled back (FOV 58 -> 64) and panned a little toward Brody (look z -7.3 -> -7.0), and his RIGHT
//   (wristband) hand rests on his thigh, forward and in, so the hand and the orange band are inside the frame (were cut
//   by the left edge).
// START (S06.png, local t 1.2, on 'Why are you in the wall?'): Brody (screen left, a step further back, head at
//   x ~0.36, y ~0.39) turned to Milo, head and shoulders swung toward him, asking, the printed grin; his right hand on
//   his thigh (x ~0.14). Milo (screen right, nearer, head at x ~0.77, y ~0.42) faces the wall, his eyes on it (on the
//   lens, a hair above it). Review fix: his RIGHT arm reaches down and forward toward the closet, the hand at belly
//   height (y ~0.60), clear of his face, the phone tilted up at the peephole: its LED a hot point at his belly, pointed
//   past the lens; the screen's spill lights his face from below. His hair is matte (matteHair): the fringe stays black.
// END (S06-end.png, local t 2.35): Milo's head has turned slowly to Brody (~41 deg, his eyes on him, the locked
//   face); Brody still turned to him. Nothing else has moved; the phone and the beam stay on the wall.
// The caption band (y 1150-1270) holds only the boys' laps and Milo's phone hand. The lower third is the dark hall floor.
// LIGHT: ONE key, Milo's phone flashlight (its pool on the back wall behind the lens); the boys take its cold bounce
//   off the white back wall and coats (a cold spot with fast falloff plus a soft area light, from the lens side, above), Milo's face also the
//   phone screen's spill from below (a small cold point under his chin: the screen itself faces his lap); Part 1's faint cold night fill from the living room on the hall behind them.
//   Ceiling lights OFF, fog 0.012.
//
// CHARACTER LOCKS (SERIES_BIBLE): BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
//   MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
//
// MOTION PLAN (for step 4; local seconds; episode 22.79 + t; the camera is locked off):
//   0.00-0.10  Brody already turned to Milo (the turn happened across the cut).
//   0.10       'Bro.' a small head bob; 0.97-1.85 'Why are you in the wall?' a 4 Hz syllable nod, a small head tilt on
//              'wall'.
//   1.20-2.20  Milo's head turns slowly to Brody (EASE.inOut, ~41 deg; his eyes lead by 0.15 s), then holds.
//   2.20-2.35  dead still (the beat before B09's cut).
// params (still mode): { tag: ''|'end', t, turn (0..1 Milo's head), brodyHead, brodyBody, brodyArm ('rest'|'thumb'),
//   cam/look/fov/near/shift overrides, grip (Milo's phone hand), brodyRest (Brody's right hand offset), chinGlow,
//   bounce, soft, fill, rim, hemi, flash, exp, report }
import * as THREE from 'three';
import { report, handPos, aimLimb } from '../../lib/helpers-g4.js';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';
import { nightFill } from '../../lib/ep02-open.js';
import { v2State, PEEPHOLE_CLOSET, matteHair } from '../../lib/ep02v2-set.js';
import { nightSetV2, boysAtCloset } from '../../lib/ep02v2-s0107.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DUR = 2.35, TURN = [1.2, 2.2];
const CAM = V(11.0, 4.0, -7.3);             // behind the back wall (x 5.7), a hair above the kneeling heads, LEVEL
const LOOK = V(1.2, 4.0, -7.0);             // straight out, between the two heads (level: the near plane stays vertical)
const FOV = 64, NEAR = 7.7;                 // the near plane cuts at x 3.3: the wall, the coats and the closet's front
const SHIFT = 0.15;                         // wall and trim are gone; a lens shift (view offset) drops the frame 15%
const BRODY_HEAD = [0, 0.62, 0];            // turned to Milo (-z)
const MILO_UP = -0.22;                      // Milo's eyes up on the wall (head tipped back)
const MILO_GRIP = V(3.0, 1.55, -8.45);      // review fix: his phone arm down and forward toward the closet, the hand at
                                            // belly height (was across his chest, the phone under his chin)
const CHIN_GLOW = 1.2;                      // the screen's spill up onto his face from below
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "Two-shot from the closet's back wall: Brody asks, Milo slowly turns his head to him (B08)" };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const t = params.t ?? (tag === 'end' ? DUR : 1.2);
  const st = v2State('B08', t);
  const scene = new THREE.Scene();
  const { apt } = nightSetV2(renderer, scene, st, { fog: 0.012, hemi: params.hemi ?? 0.12, env: 0.12 });
  const ud = apt.userData;
  if (ud.voidBox) ud.voidBox.visible = false;
  ud.contents.visible = true;
  ud.apply(st);

  const k = params.turn ?? EASE.inOut(remap(t, TURN[0], TURN[1]));
  const boys = boysAtCloset(scene, {
    miloHead: [MILO_UP * (1 - 0.6 * k), -0.72 * k, 0], brodyHead: params.brodyHead ?? BRODY_HEAD, brodyBody: params.brodyBody ?? 0.18,
    brodyArm: params.brodyArm ?? 'rest', flash: params.flash ?? 1, spill: 0.3, angle: 0.18,
    grip: params.grip ? V(...params.grip) : MILO_GRIP,
  });
  { // review fix: Brody's RIGHT (wristband) hand rests on his thigh, forward and in, so hand and band are in frame
    const br0 = boys.brody.userData.rig;
    aimLimb(br0.armR, br0.armR.getWorldPosition(V(0, 0, 0)).add(params.brodyRest ? V(...params.brodyRest) : V(1.1, -1.05, -0.35)));
    boys.brody.updateMatrixWorld(true);
  }
  matteHair(boys.milo); // review fix: hair roughness 0.45, low clearcoat: the beam no longer blows the fringe out to white
  // the phone screen's cold spill up onto his face from below (the screen faces his lap; a small cheat so the glow reads)
  const mh = boys.miloHeadPos;
  const cg = new THREE.PointLight(0xa8c8ff, params.chinGlow ?? CHIN_GLOW, 1.8, 2); cg.position.copy(mh).add(V(0.75, -1.05, 0.05)); scene.add(cg);
  // the beam's pool on the white back wall and the coats, thrown back out at the boys (from the lens side, high); it
  // falls off fast (decay 2), so the hall behind them stays dark
  const bounce = new THREE.SpotLight(0xe4eaff, params.bounce ?? 36, 0, 0.95, 1.0, 2); bounce.position.set(4.9, 5.3, -8.1); bounce.target.position.set(1.0, 3.0, -7.0);
  bounce.castShadow = true; bounce.shadow.mapSize.set(1024, 1024); bounce.shadow.bias = -0.0006; scene.add(bounce, bounce.target);
  const soft = new THREE.RectAreaLight(0xe4eaff, params.soft ?? 0.8, 2.4, 3.6); soft.position.set(3.7, 4.6, -8.0); soft.lookAt(0.8, 3.3, -7.0); scene.add(soft);
  nightFill(scene, { fillPos: V(-2.0, 7.0, 3.5), fillAt: V(0.0, 3.5, -8.0), fill: params.fill ?? 0.6, rimPos: V(-3.0, 8.5, -2.0), rimAt: V(0.5, 3.5, -7.0), rim: params.rim ?? 2 });

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, params.near ?? NEAR, 120);
  camera.position.copy(params.cam ? V(...params.cam) : CAM);
  camera.lookAt(params.look ? V(...params.look) : LOOK);
  camera.setViewOffset(W, H, 0, (params.shift ?? SHIFT) * H, W, H);
  camera.updateMatrixWorld(true);

  const br = boys.brody.userData.rig, mr = boys.milo.userData.rig;
  report(params, camera, W, H, { miloHead: boys.miloHeadPos, brodyHead: boys.brodyHeadPos, brodyTop: boys.brodyHeadPos.clone().add(V(0, 1.0, 0)), miloTop: boys.miloHeadPos.clone().add(V(0, 0.9, 0)),
    brodyHandR: handPos(br.armR), led: boys.led, phone: boys.phone.getWorldPosition(V(0, 0, 0)), brodyShR: br.armR.getWorldPosition(V(0, 0, 0)), brodyShL: br.armL.getWorldPosition(V(0, 0, 0)),
    miloShL: mr.armL.getWorldPosition(V(0, 0, 0)), miloShR: mr.armR.getWorldPosition(V(0, 0, 0)), miloKnee: V(1.75, 0.3, -8.75), peephole: PEEPHOLE_CLOSET });
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(boys.miloHeadPos), aperture: 0.0006, maxblur: 0.006 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.86 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.2,
    update() { live.frame(t, () => {}, 1); },
  };
}
