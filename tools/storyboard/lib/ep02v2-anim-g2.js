// Part 2 v2 step 4, group G2 (setups S04 / S05 / S06 / S07, beats B04-B10): motion helpers for those shot modules.
// Local three.js storyboard animation (not AI output). OWN FILE, ADDITIVE ONLY: imports the shared libs read-only and
// changes nothing they build. Every function is a pure function of local time t (seconds), so any frame renders alone.
//   segOf(params)                 which appearance a module plays: { anim, seg, id } from params.segment / params.seg
//   hermite(keys, t)              piecewise cubic Hermite through [t, value, slope] keys (C1, no overshoot if slopes agree)
//   S05_PAN / s05PanK(t)          S05's pan curve: holds both doors in frame through 'switched doors.' (to local 5.50),
//                                 passes the approved S05-arrow frame at 4.733 and lands on S05-end at 7.40 (f222)
//   s05Camera(k, camera?)         S05's camera for pan progress k (the module's own maths, shared with the track dump)
//   lensBlink(frame, f0)          S04's slow blink, per output frame: closes over f0..f0+1, dark 6, opens over 2
//   breathe(fig, t, opts)         calm idle breathing (body bob 0.022, head nod 0.015, sway), all terms 0 at `anchor`
//   tremor(t, seed, hz)           smooth hand-tremor noise in about [-1, 1] (three incommensurate sines)
//   lookFace(dx, dy)              Milo's locked face with the eyes slid sideways (miloLook), cached per 1/400 step
//   poseClosetBoys(boys, o)       re-poses boysAtCloset's two figures + phone + beam IN PLACE for this frame (the
//                                 same maths as boysAtCloset, so with no breathing/tremor it reproduces the still)
//   liveFrame(live, t, set, n)    live.frame wrapper that also runs a per-sub-frame focus callback
import * as THREE from 'three';
import { EASE, remap, clamp01, lerp, frameOf } from './anim-g4.js';
import { kneelAt, miloLook, CLOSET_SPOTS, CLOSET_GRIP } from './ep02v2-s0107.js';
import { aimLimb, handPos } from './helpers-g4.js';
import { PEEPHOLE_CLOSET } from './ep02v2-set.js';

export { EASE, remap, clamp01, lerp, frameOf };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FPS = 30;

// ------------------------------------------------------------------------------------------------ appearance
// render_timeline.py passes { segment: 'S04a', seg: 'a' }; animate.js tests may pass either. Still mode (render.js)
// passes neither: then the module keeps its storyboard behaviour (tag / t params) exactly.
export function segOf(params) {
  const id = params.segment ?? null, seg = params.seg ?? (id && /[a-z]$/.test(id) ? id.slice(-1) : null);
  return { anim: id != null || params.seg != null || params.anim === 1, seg, id };
}

// ------------------------------------------------------------------------------------------------ curves
// keys: [[t, v, slope], ...] sorted by t; clamps outside. Cubic Hermite per span (C1 continuous).
export function hermite(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1; while (t > keys[i][0]) i++;
  const [t0, v0, m0] = keys[i - 1], [t1, v1, m1] = keys[i];
  const d = t1 - t0, s = (t - t0) / d, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * m0 * d + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * m1 * d;
}
export function hermiteSlope(keys, t, h = 1e-3) { return (hermite(keys, t + h) - hermite(keys, t - h)) / (2 * h); }

// S05's pan (local seconds). The plan's EASE.inOut over 3.30-7.40 is at k 0.60 when 'doors.' ends (5.50): the front
// door is out of frame by then. This curve keeps the approved S05-arrow frame (k 0.170 at 4.733, = the plan's value),
// reaches only k 0.37 at 5.50 (the front door's knob side still ~200 px in frame, the leaf in the middle), then carries
// the rest of the yaw through 'It only moves in the dark.' and settles on the closet at 7.40 (f222). Monotone, C1,
// zero speed at both ends; peak ~0.44/s (~24 deg/s of yaw) at ~6.1 s.
export const S05_PAN = [[3.3, 0, 0], [4.7333, 0.170, 0.22], [5.5, 0.37, 0.32], [7.4, 1, 0]];
export const s05PanK = (t) => clamp01(hermite(S05_PAN, t));

// S05's camera (as scenes/ep02/S05.js builds it): a pan (yaw + pitch interpolated) about a camera that drifts 0.8
// down the hall and rises 1.0, fov 66 -> 60.
export const S05_CAM = { cam0: V(-3.1, 5.0, -6.8), cam1: V(-3.2, 6.0, -7.6), look0: V(0.9, 2.45, -13.84), look1: V(3.6, 4.2, -8.4), fov0: 66, fov1: 60 };
export function s05Camera(k, camera = null, o = {}) {
  const c0 = o.cam ?? S05_CAM.cam0, c1 = o.cam1 ?? S05_CAM.cam1, l0 = o.look0 ?? S05_CAM.look0, l1 = o.look1 ?? S05_CAM.look1;
  const cam = c0.clone().lerp(c1, k);
  const d0 = l0.clone().sub(cam), d1 = l1.clone().sub(cam);
  const yaw0 = Math.atan2(d0.x, -d0.z), yaw1 = Math.atan2(d1.x, -d1.z);
  const pit0 = Math.atan2(d0.y, Math.hypot(d0.x, d0.z)), pit1 = Math.atan2(d1.y, Math.hypot(d1.x, d1.z));
  const yaw = yaw0 + (yaw1 - yaw0) * k, pit = pit0 + (pit1 - pit0) * k;
  camera = camera || new THREE.PerspectiveCamera(60, 1080 / 1920, 0.1, 120);
  camera.fov = o.fov ?? (S05_CAM.fov0 + (S05_CAM.fov1 - S05_CAM.fov0) * k);
  camera.position.copy(cam);
  camera.lookAt(cam.clone().add(V(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit))));
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  return camera;
}

// S04's slow blink, by OUTPUT frame (all motion-blur sub-frames of a frame share it): the lens closes over 2 frames
// (f0, f0+1), stays dark 6 frames (f0+2 .. f0+7), opens over 2 (f0+8, f0+9), open again from f0+10.
const BLINK = [0.55, 0.18, 0, 0, 0, 0, 0, 0, 0.35, 0.78];
export function lensBlink(frame, f0) { const i = frame - f0; return i < 0 || i >= BLINK.length ? 1 : BLINK[i]; }

// Smooth tremor noise in about [-1, 1]: three incommensurate sines around `hz` (deterministic per seed).
export function tremor(t, seed = 0, hz = 7) {
  const w = 2 * Math.PI * hz;
  return 0.55 * Math.sin(w * t + seed * 1.7) + 0.3 * Math.sin(w * 1.618 * t + seed * 3.1) + 0.15 * Math.sin(w * 2.414 * t + seed * 0.7);
}

// Calm idle breathing (VIDEO_RULES C3: body bob 0.022-0.025, head nod ~0.02 rad, 3.0-3.4 s cycle). Every term is 0 at
// t = anchor, so the frame at an approved still's time matches the still. Call AFTER the frame's base pose is set.
export function breathe(fig, t, { amt = 1, rate = 3.4, anchor = 0 } = {}) {
  if (!amt) return 0;
  const r = fig.userData.rig, ph = 2 * Math.PI * (t - anchor) / rate, b = Math.sin(ph);
  r.body.position.y += 0.022 * amt * b;
  r.head.rotation.x += 0.015 * amt * b;
  r.head.rotation.z += 0.008 * amt * Math.sin(ph / 1.5);
  return b;
}

// Milo's locked face with the eyes (+ brows) slid sideways, one cached painter per 1/400 of the decal's width (so
// setFace only redraws when the eyes really move). dx > 0 = screen right when he faces the lens.
const _looks = new Map();
export function lookFace(dx = 0, dy = 0) {
  const q = Math.round(dx * 400) / 400, key = `${q}|${dy}`;
  if (!_looks.has(key)) _looks.set(key, miloLook(q, dy));
  return _looks.get(key);
}
// decal fraction per radian of gaze: the decal band covers ~171 deg of the head (VIDEO_RULES B4)
export const DECAL_PER_RAD = 1 / (171 * Math.PI / 180);

// Re-pose boysAtCloset's figures for this frame, in place (no new objects). Same maths as boysAtCloset (lib
// ep02v2-s0107.js) for the base pose; then additive life. o: miloHead [x,y,z], brodyHead [x,y,z], brodyBody,
// brodyArmR (world-offset from his right shoulder for the hand, or null = boysAtCloset's 'rest'), brodyArmRTwist,
// miloGrip (world, the phone hand; default CLOSET_GRIP), miloDz, breathMilo/breathBrody ({amt, rate, anchor} | null),
// t, phone ('beam': boysAtCloset's phone-on-the-peephole placement | a function(milo, phone) that places it itself).
// Returns { miloHeadPos, brodyHeadPos }.
const _tgt = PEEPHOLE_CLOSET.clone();
export function poseClosetBoys(boys, o = {}) {
  const { milo, brody, phone } = boys;
  const mr = milo.userData.rig, br = brody.userData.rig, t = o.t ?? 0, miloDz = o.miloDz ?? 0;
  // Milo
  kneelAt(milo, { ...CLOSET_SPOTS.milo, z: CLOSET_SPOTS.milo.z + miloDz }, { lean: -0.12 });
  mr.head.rotation.set(...(o.miloHead ?? [0, 0, 0]));
  if (o.breathMilo) breathe(milo, t, o.breathMilo);
  milo.updateMatrixWorld(true);
  aimLimb(mr.armL, mr.armL.getWorldPosition(V(0, 0, 0)).add(V(0.7, -1.0, 0.45)));
  if (typeof o.phone === 'function') o.phone(milo, phone);
  else {
    const grip = (o.miloGrip ?? CLOSET_GRIP).clone().add(V(0, 0, miloDz));
    aimLimb(mr.armR, grip, 0.3);
    milo.updateMatrixWorld(true);
    const hp = handPos(mr.armR, -0.12);
    phone.position.copy(hp);
    phone.lookAt(hp.clone().multiplyScalar(2).sub(_tgt));
    phone.updateMatrixWorld(true);
  }
  // Brody
  kneelAt(brody, CLOSET_SPOTS.brody, { lean: -0.06 });
  br.body.rotation.y = o.brodyBody ?? 0;
  br.head.rotation.set(...(o.brodyHead ?? [0, 0, 0]));
  if (o.breathBrody) breathe(brody, t, o.breathBrody);
  brody.updateMatrixWorld(true);
  aimLimb(br.armR, br.armR.getWorldPosition(V(0, 0, 0)).add(o.brodyArmR ?? V(0.9, -1.0, 0.1)), o.brodyArmRTwist ?? 0);
  aimLimb(br.armL, br.armL.getWorldPosition(V(0, 0, 0)).add(V(0.9, -1.0, -0.1)));
  brody.updateMatrixWorld(true);
  // the beam follows the phone
  if (boys.fl) { boys.fl.update(); if (boys.hot) boys.hot.position.copy(boys.fl.ledPos); }
  return { miloHeadPos: mr.head.getWorldPosition(V(0, 0, 0)), brodyHeadPos: br.head.getWorldPosition(V(0, 0, 0)) };
}

// live.frame with a per-sub-frame hook (e.g. the focus following a head): setState(tt) then focus(tt) -> distance.
export function liveFrame(live, t, setState, n = 1, focus = null) {
  live.frame(t, (tt) => { setState(tt); if (focus && live.bokehPass) live.bokehPass.uniforms.focus.value = focus(tt); }, n);
}

// Motion-blur sub-frames from a speed (any unit/s) and thresholds: 1 on holds, then 2, 3, 4 (VIDEO_RULES B2).
export function subFrames(speed, steps = [0.02, 0.15, 0.35]) {
  let n = 1; for (const s of steps) if (Math.abs(speed) > s) n++;
  return n;
}

// S05's tracking data for the edit's red circles and arrow (pure camera maths, no render): per output frame, the pixel
// position (1080x1920) of the front door's brass knob and of a point on the open closet leaf's upper half (30% in from
// its free edge, where the second circle lands), plus the pan progress. Points measured in the built set (S05 report).
export const S05_TRACK_PTS = { frontKnob: V(1.45, 3.4, -13.46), leafCircle: V(1.41, 5.5, -10.58) };
export function s05Track(frames = 236, { W = 1080, H = 1920, fps = FPS } = {}) {
  const cam = new THREE.PerspectiveCamera(60, W / H, 0.1, 120), out = [];
  for (let f = 0; f < frames; f++) {
    const t = f / fps, k = s05PanK(t);
    s05Camera(k, cam);
    const row = { f, t: +t.toFixed(4), k: +k.toFixed(4) };
    for (const [n, p] of Object.entries(S05_TRACK_PTS)) {
      const q = p.clone().project(cam);
      row[n] = [Math.round((q.x + 1) / 2 * W * 10) / 10, Math.round((1 - q.y) / 2 * H * 10) / 10];
    }
    out.push(row);
  }
  return out;
}
