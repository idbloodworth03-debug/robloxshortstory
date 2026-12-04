// S07 (Part 2 story v2; B09 0:25.14-0:29.86, 4.72 s): CLOSE-UP on Milo kneeling at the open closet, from inside it
// (the back wall's point of view, S06's axis, tighter). A local three.js storyboard mockup (not AI output).
// Composition: the lens at the closet's back wall, level with Milo's eyes, looking straight out (-x) at him (screen
// LEFT = +z: Brody's side, off frame; screen RIGHT = -z: down the hall toward the front door). The same storyboard
// cheat as S06: the camera stands behind the wall and the near plane cuts through the wall, the coats and the closet's
// front wall. Milo's head fills the upper middle (head centre ~y 0.40); review fix: his phone hand is down at chest
// height, close in (the phone's top ~1.0 below the mouth line, so its silhouette never crosses the decal; nothing is cut
// by the near plane), the screen tilted up 35 deg toward his face so its cold glow lights him from below; we see the
// phone's black back and the block hand round its lower half at the bottom of the frame; the LED on its back points
// down and away from the lens and is hidden (no hot dot); the dark hall behind him, soft.
// START (S07.png, local t 0.6, 'Not me.'): his eyes on the wall: straight at the lens, a hair above it (the peephole).
// DOOR (S07-door.png, local t 2.57, on 'door'): his eyes slid toward the front door (screen right), his head following
//   a little (~11 deg); back to the wall on 'too' (= the start frame again).
// The line is V.O.: his mouth stays the locked flat line throughout.
// LIGHT: Milo's phone: the screen's cold glow from below (a rect light on the screen, a soft key up onto his face and a
//   point between screen and chin: the dominant light on his face); the beam's cold bounce off the closet's white back
//   wall from the lens side, above (soft, falls off fast). CU cheat: the beam itself (off frame, behind the lens) stays
//   on the peephole; its cone and LED are hidden here.
//   Part 1's faint cold night fill on the hall behind him. Ceiling lights OFF, fog 0.012.
//
// CHARACTER LOCKS (SERIES_BIBLE): MILO: a young adult man as a blocky toy figure of average height. Warm tan skin.
//   Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small
//   flat line mouth (here with the eyes slid sideways on the decal, miloLook; the mouth stays put). Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
//   (Brody kneels at his right, off frame left.)
//
// MOTION PLAN (for step 4; local seconds; episode 25.14 + t; the camera is locked off, a 2% push over the beat):
//   0.15 'Not me.' (V.O.)  eyes on the wall, dead still (a slow breath).
//   1.25-2.86 'I said that to Mom at our door.'  on 'door' (from 2.57) the eyes slide right (3 frames), the head follows
//              ~11 deg over 0.4 s (EASE.out).
//   3.26-4.22 'It heard her too.'  on 'too' (~3.9) the eyes snap back to the wall (2 frames), the head eases back over
//              0.5 s. Hold to the cut.
// params (still mode): { tag: ''|'door', t, look (eye slide, decal fraction), yaw (head), cam/at/fov/near overrides,
//   glow, glowD, glowRect, faceKey, pgrip, ptwist, tilt, along, pup, bounce, fill, exp, report }
import * as THREE from 'three';
import { report, aimLimb, handPos } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { nightFill } from '../../lib/ep02-open.js';
import { v2State, matteHair } from '../../lib/ep02v2-set.js';
import { setFace } from '../../lib/figures.js';
import { nightSetV2, boysAtCloset, miloLook, CLOSET_SPOTS } from '../../lib/ep02v2-s0107.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CAM = V(8.6, 3.35, -8.7);              // behind the back wall, level with Milo's eyes
const AT = V(2.0, 3.35, -8.7);               // straight out at his face (level: the near plane stays vertical)
const FOV = 30, NEAR = 5.3;                  // the near plane cuts at x 3.3, just in front of the closet's threshold
const SHIFT = 0.14;                          // lens shift: drops the frame 14% so his head sits high
const DOOR = { look: 0.075, yaw: 0.19 };     // on 'door': eyes slid toward the front door (screen right), head following
const MILO_UP = -0.12;                       // eyes on the wall (head tipped back a little)
const PHONE_GRIP = V(2.6, 1.5, -8.6);        // review fix: the phone hand at chest height, close in (was at his chin)
const FACE_KEY = 14;
const TILT = 35;                             // review fix: the screen tilted up 35 deg toward his face (the glow from below)
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [AT.x, AT.y, AT.z], fov: FOV, label: 'CU Milo from the back wall, phone glow under his face; on "door" his eyes slide to the front door (B09)' };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const t = params.t ?? (tag === 'door' ? 2.57 : 0.6);
  const st = v2State('B09', t);
  const scene = new THREE.Scene();
  const { apt } = nightSetV2(renderer, scene, st, { fog: 0.012, hemi: params.hemi ?? 0.12, env: 0.12 });
  const ud = apt.userData;
  if (ud.voidBox) ud.voidBox.visible = false;
  ud.contents.visible = true;
  ud.apply(st);

  const door = tag === 'door';
  const look = params.look ?? (door ? DOOR.look : 0), yaw = params.yaw ?? (door ? DOOR.yaw : 0);
  const boys = boysAtCloset(scene, { miloHead: [MILO_UP, yaw, 0], brodyHead: [0, 0.62, 0], brodyBody: 0.18, flash: params.flash ?? 1, spill: 0.3, angle: 0.18 });
  setFace(boys.milo, miloLook(look, 0));
  matteHair(boys.milo); // review fix (hair highlights): the fringe stays black, as S06
  // review fix: the phone dropped to chest height (its top well under the mouth line, never across the decal), the
  // screen tilted up toward his face so its glow comes from below; the LED on its back points down and away from the
  // lens and is hidden (no hot dot); the beam itself stays off frame on the peephole behind the lens (a CU cheat).
  const mr = boys.milo.userData.rig, phone = boys.phone;
  aimLimb(mr.armR, params.pgrip ? V(...params.pgrip) : PHONE_GRIP, params.ptwist ?? 0.3);
  boys.milo.updateMatrixWorld(true);
  const ry = CLOSET_SPOTS.milo.rotY, tilt = (params.tilt ?? TILT) * Math.PI / 180;
  const fwd = V(Math.sin(ry), 0, Math.cos(ry)), n = fwd.clone().multiplyScalar(-Math.cos(tilt)).add(V(0, Math.sin(tilt), 0));
  phone.position.copy(handPos(mr.armR, params.along ?? -0.05));
  phone.lookAt(phone.position.clone().add(n));
  phone.updateMatrixWorld(true);
  phone.position.add(V(0, params.pup ?? 0.22, 0).applyQuaternion(phone.quaternion)); // the hand holds its lower half
  phone.updateMatrixWorld(true);
  if (boys.fl) { boys.fl.update(); if (boys.fl.led) boys.fl.led.visible = false; if (boys.fl.cone) boys.fl.cone.visible = false; }
  if (boys.hot) boys.hot.position.copy(boys.fl.ledPos);
  const scr = phone.localToWorld(V(0, 0, 0.04));
  // the phone screen's glow, from just under his chin (the screen faces him, tilted down toward his chest)
  const glow = new THREE.PointLight(0xa8c8ff, params.glow ?? 2.0, 2.6, 2); glow.position.copy(scr).addScaledVector(n, params.glowD ?? 0.8); scene.add(glow);
  const glowRect = new THREE.RectAreaLight(0xa8c8ff, params.glowRect ?? 9, 0.5, 0.9); glowRect.position.copy(scr).addScaledVector(n, 0.05); glowRect.lookAt(boys.miloHeadPos.clone().add(V(0, 0.1, 0))); scene.add(glowRect);
  // the screen's soft key up onto his face (as screenGlowRig's faceKey): the face reads, lit from below
  const fk = new THREE.SpotLight(0xbcd0ff, params.faceKey ?? FACE_KEY, 6, 0.55, 0.9, 2); fk.position.copy(scr).addScaledVector(n, 0.12);
  fk.target.position.copy(boys.miloHeadPos).add(V(0.3, -0.1, 0)); scene.add(fk, fk.target);
  // the beam's pool on the white back wall, thrown back at him (from the lens side, high; it falls off fast)
  const bounce = new THREE.SpotLight(0xe4eaff, params.bounce ?? 14, 0, 0.9, 1.0, 2); bounce.position.set(...(params.bpos ?? [4.6, 6.6, -7.3])); bounce.target.position.set(1.6, 3.0, -8.6);
  bounce.castShadow = true; bounce.shadow.mapSize.set(1024, 1024); bounce.shadow.bias = -0.0006; scene.add(bounce, bounce.target);
  nightFill(scene, { fillPos: V(-2.0, 7.0, 3.5), fillAt: V(0.0, 3.5, -8.0), fill: params.fill ?? 0.6, rimPos: V(-3.0, 8.5, -2.0), rimAt: V(0.5, 3.5, -8.5), rim: params.rim ?? 2 });

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, params.near ?? NEAR, 120);
  camera.position.copy(params.cam ? V(...params.cam) : CAM);
  camera.lookAt(params.at ? V(...params.at) : AT);
  camera.setViewOffset(W, H, 0, (params.shift ?? SHIFT) * H, W, H);
  camera.updateMatrixWorld(true);

  const hp = boys.miloHeadPos;
  report(params, camera, W, H, { miloHead: hp, miloTop: hp.clone().add(V(0, 0.9, 0)), miloChin: hp.clone().add(V(0.5, -0.5, 0)), miloL: hp.clone().add(V(0.5, 0, -0.6)), miloR: hp.clone().add(V(0.5, 0, 0.6)), led: boys.fl ? boys.fl.ledPos : boys.led, phoneTop: phone.localToWorld(V(0, 0.475, 0)), phoneBot: phone.localToWorld(V(0, -0.475, 0)), hand: handPos(mr.armR), brodyHead: boys.brodyHeadPos, brodyShL: boys.brody.userData.rig.armL.getWorldPosition(V(0, 0, 0)) });
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(hp) - 0.5, aperture: 0.0016, maxblur: 0.008 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.86 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.6 }, exposure: params.exp ?? 1.2,
    update() { live.frame(t, () => {}, 1); },
  };
}
