// Part 2 v2 shot helpers for the setups S08-S13 (B11-B20: the propped phone, the time-lapse, the dark section and the
// freeze). Local three.js storyboard mockups only. ADDITIVE: imports ep02v2-set.js, ep02-open.js, helpers-g4.js,
// anim-g4.js and figures.js read-only and changes nothing they build. Every function is deterministic, so a shot stays
// a pure function of (beat, local t).
//
//  setV2(scene, state)                    the v2 apartment in a beat state (Part 1's darkened ceiling, semi-gloss floors)
//  propLook(renderer, scene, opts)        the B11-B14 night look: the propped phone is the key (its flashlight on the
//                                         closet's back-wall peephole, the lit closet's bounce back into the hall) plus
//                                         a faint cold cheat fill; returns { rig, env, finish() }
//  darkLook(renderer, scene, opts)        the 'dark' ambient (B14 after 0.3 s to B20): no in-world source; returns finish()
//  miloOnFloor / brodyOnFloor             the two boys sitting against the coat-hook wall (FLOOR_SPOTS), arms resting
//  lookAt(fig, point)                     turn a figure's head toward a world point (limited, in the body frame)
//  brodyFlick(brody, k)                   B11: his RIGHT (wristband) hand up on the wall switch
//  brodyDeadPhone(brody, scene, camPos)   B12: his dead black phone held up in both hands, screen to the lens, shoulders sagging
//  brodyWalk(brody, pos, yaw, phase)      B13: a mid-stride walk pose (legs and arms swing opposite)
//  shotBake(renderer, scene, camera, W, H, opts)   liveBake with focus-following DoF and bloom -> the render.html job
//  pixels(camera, W, H, pts)              world points -> pixel coords (for the safe-zone checks in params.report)
import * as THREE from 'three';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from './figures.js';
import { darkenCeiling, floors, metalEnv, aimLimb, handPos } from './helpers-g4.js';
import { liveBake, clamp01, lerp } from './anim-g4.js';
import { nightLook, nightFill, beamMotes } from './ep02-open.js';
import {
  makeApartmentV2, darkAmbient, proppedPhoneRig, deadPhone, seatOnHallFloor, FLOOR_SPOTS, SWITCH, PHONE_PROP, PEEPHOLE_CLOSET,
} from './ep02v2-set.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;

// ------------------------------------------------------------------------------------------------ set + light
export function setV2(scene, state) {
  const apt = makeApartmentV2(state);
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }
  return apt;
}

// The propped phone's night look (B11-B14 until it dies). The flashlight (on the closet's back-wall peephole) is the one
// key; the closet's bounce back into the hall and a faint cold fill (no visible source) keep the shadows blue-black.
// beamLen: the visible beam cone's length (a shaft of light rising toward the closet), beamK its strength.
export function propLook(renderer, scene, { on = 1, hemi = 0.2, env = 0.18, fill = 0.8, fillPos = null, fillAt = null, rim = 0, rimPos = null, rimAt = null,
  intensity = 30, bounce = 2.2, beamLen = 5.5, beamK = 0.05, beamR = 1.0, screen = 0.9, glow = 1 } = {}) {
  const envTex = nightLook(renderer, scene, { hemi, env });
  nightFill(scene, { fill, rim, ...(fillPos ? { fillPos } : {}), ...(fillAt ? { fillAt } : {}), ...(rimPos ? { rimPos } : {}), ...(rimAt ? { rimAt } : {}) });
  const rig = proppedPhoneRig(scene, { intensity, bounce, screen, glow, coneOpts: { radius: beamR, strength: beamK, length: beamLen } });
  rig.setOn(on);
  return { rig, env: envTex, finish: () => metalEnv(scene, envTex, 2.5) };
}

// Dust motes in the propped phone's beam (VIDEO_RULES B6: 70-140 where a beam crosses the frame). Returns update(t).
export function propMotes(scene, camera, rig, { n = 110, H = 1920, seed = 7 } = {}) {
  const from = rig.flash.ledPos.clone(), to = PEEPHOLE_CLOSET.clone();
  const box = [[Math.min(from.x, to.x) - 0.3, Math.max(from.x, to.x)], [0.3, 7.2], [-10.0, -6.9]];
  return beamMotes(scene, camera, from, to, { n, box, angle: 0.26, range: 11, H, seed });
}

export function darkLook(renderer, scene, opts = {}) {
  const amb = darkAmbient(renderer, scene, opts);
  return { amb, finish: () => amb.finish(scene) };
}

// ------------------------------------------------------------------------------------------------ figures
export function lookAt(fig, target, { maxYaw = 1.1, maxPitch = 0.5, minPitch = -0.5, gain = 1, roll = 0 } = {}) {
  const r = fig.userData.rig;
  r.head.rotation.set(0, 0, 0); fig.updateMatrixWorld(true);
  const hp = r.head.getWorldPosition(V(0, 0, 0));
  const local = r.body.worldToLocal(target.clone()).sub(r.body.worldToLocal(hp.clone()));
  const yaw = clamp(Math.atan2(local.x, local.z) * gain, -maxYaw, maxYaw);
  const pitch = clamp(-Math.atan2(local.y, Math.hypot(local.x, local.z)) * gain, minPitch, maxPitch);
  r.head.rotation.set(pitch, yaw, roll);
  fig.updateMatrixWorld(true);
  return { yaw, pitch };
}

// Sitting against the coat-hook wall, arms resting forward on the thighs (as the REF-V2 floor still).
export function miloOnFloor(scene) {
  const milo = makeMilo(); scene.add(milo); seatOnHallFloor(milo, 'milo');
  const r = milo.userData.rig;
  r.armR.rotation.set(-0.45, 0, 0.05); r.armL.rotation.set(-0.45, 0, -0.05);
  milo.updateMatrixWorld(true);
  return milo;
}
export function brodyOnFloor(scene) {
  const brody = makeBrody({ sandals: false }); scene.add(brody); seatOnHallFloor(brody, 'brody');
  const r = brody.userData.rig;
  r.armR.rotation.set(-0.42, 0, 0.06); r.armL.rotation.set(-0.42, 0, -0.06);
  brody.updateMatrixWorld(true);
  return brody;
}
// Under a strong cold underlight/sidelight the decal stays matte (VIDEO_RULES B4), so no highlight whites out an eye.
export function matteFace(fig) {
  const d = fig.userData.rig.head.getObjectByName('FACE');
  if (d) { d.material.clearcoat = 0; d.material.roughness = 0.85; d.material.specularIntensity = 0.3; }
}

// B11: Brody's RIGHT hand (the orange wristband, his +z side when he faces the closet) up on the wall switch above his
// right shoulder; k 0..1 = from resting to on the toggle. Returns the hand centre.
export function brodyFlick(brody, k = 1, { at = null } = {}) {
  const r = brody.userData.rig;
  const tgt = at || SWITCH.clone().add(V(0.2, 0.02, 0.02)); // the block hand's centre just proud of the plate
  const q0 = r.armR.quaternion.clone();
  aimLimb(r.armR, tgt, -0.5);
  const q1 = r.armR.quaternion.clone();
  r.armR.quaternion.slerpQuaternions(q0, q1, clamp01(k));
  brody.updateMatrixWorld(true);
  return handPos(r.armR);
}

// B12: his dead black phone held up in both hands in front of his face, the black screen toward `toward` (the lens),
// shoulders sagging, head tipped down at it. Returns { phone, hands, mid }.
export function brodyDeadPhone(brody, scene, toward, { fwd = 1.75, up = 3.75, side = 0.0, sag = 0.1, scale = 1.15, headDown = 0.12 } = {}) {
  const r = brody.userData.rig;
  r.body.rotation.x += sag; // a slump forward (the torso tips toward the closet a hair)
  brody.updateMatrixWorld(true);
  const s = FLOOR_SPOTS.brody;
  const mid = V(s.x + fwd, up, s.z + side);
  for (const [arm, dz] of [[r.armR, 0.36], [r.armL, -0.36]]) aimLimb(arm, mid.clone().add(V(0, 0, dz)), 0);
  brody.updateMatrixWorld(true);
  const hR = handPos(r.armR), hL = handPos(r.armL);
  const c = hR.clone().add(hL).multiplyScalar(0.5);
  const phone = deadPhone({ scale }); phone.name = 'PHONE_BRODY_DEAD'; scene.add(phone);
  phone.position.copy(c).add(V(0.12, 0.32, 0)); // pinched between the two block hands, standing up out of them
  phone.lookAt(toward); phone.updateMatrixWorld(true);
  lookAt(brody, phone.position, { maxPitch: 0.45 });
  r.head.rotation.x += headDown;
  brody.updateMatrixWorld(true);
  return { phone, hands: [hR, hL], mid: c };
}

// B13: standing, mid-stride (rigid legs swing from the hips, arms opposite). phase -1..1 picks the stride side.
export function brodyWalk(brody, pos, yaw, { phase = 1, stride = 0.42, armSwing = 0.38, lean = 0.06 } = {}) {
  const r = brody.userData.rig;
  brody.position.set(pos.x, 0, pos.z); brody.rotation.set(0, yaw, 0);
  r.body.position.set(0, 0, 0); r.body.rotation.set(-lean * 0, 0, 0);
  r.legL.rotation.set(-stride * phase, 0, 0.02); r.legR.rotation.set(stride * phase, 0, -0.02);
  r.armL.rotation.set(armSwing * phase, 0, -0.08); r.armR.rotation.set(-armSwing * phase, 0, 0.08);
  r.torso.rotation.set(0, 0.05 * phase, 0);
  r.head.rotation.set(0.04, -0.06 * phase, 0);
  // the swung legs lift the hips a hair less than straight legs: drop the figure so the lower foot touches the floor
  const drop = 2 * (1 - Math.cos(stride)) * brody.scale.y;
  brody.position.y = -drop;
  brody.updateMatrixWorld(true);
  return brody;
}

// ------------------------------------------------------------------------------------------------ render
// liveBake (HDR, MSAA, DoF + bloom) around a per-frame setState(t). focus: a world point (re-measured every frame).
export function shotBake(renderer, scene, camera, W, H, { focus = null, aperture = 0.0006, maxblur = 0.008, bloom = { strength: 0.42, radius: 0.5, threshold: 0.88 },
  setState = () => {}, exposure = 1.2, post = { grain: 0.06, vignette: 0.55 }, sub = 1 } = {}) {
  const bokeh = focus ? { focus: camera.position.distanceTo(focus), aperture, maxblur } : null;
  const live = liveBake(renderer, scene, camera, W, H, { bokeh, bloom });
  return {
    scene: live.scene, camera: live.camera, post, exposure, live,
    update(t) {
      live.frame(t, (tt) => { setState(tt); if (focus && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(focus); }, sub);
    },
  };
}

// A snap punch-in as an exact crop of the base frame (the edit's 120% zoom, rendered at full resolution): zoom about
// the pixel (cx, cy) of the base frame, clamped so the crop stays inside it.
export function punchIn(camera, W, H, zoom, cx, cy) {
  const w = W / zoom, h = H / zoom;
  const x = clamp(cx - (cx / W) * w, 0, W - w), y = clamp(cy - (cy / H) * h, 0, H - h);
  camera.setViewOffset(W, H, x, y, w, h);
  camera.updateProjectionMatrix();
  return { x, y, w, h };
}

export function pixels(camera, W, H, pts) {
  camera.updateMatrixWorld(true);
  const out = {};
  for (const [k, v] of Object.entries(pts)) {
    if (!v) continue;
    const p = v.clone().project(camera);
    out[k] = [Math.round((p.x + 1) / 2 * W), Math.round((1 - p.y) / 2 * H), +camera.position.distanceTo(v).toFixed(2)];
  }
  return out;
}

export { PHONE_PROP, PEEPHOLE_CLOSET, SWITCH, FLOOR_SPOTS, setFace, FACE_VARIANTS, lerp, clamp01 };
