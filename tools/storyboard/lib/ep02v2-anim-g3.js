// Part 2 v2 step 4, group G3 (setups S08 / S09 / S10 / S13, beats B11-B14 and B19): motion helpers for those shot
// modules. Local three.js storyboard animation (not AI output). OWN FILE, ADDITIVE ONLY: imports the shared libs
// read-only and changes nothing they build. Every function is a pure function of local time t (seconds), so any frame
// renders alone (the animation can be sampled at any time, in any order).
//   segOf(params)                 which appearance a module plays: { anim, seg, id } from params.segment / params.seg
//   hermite(keys, t)              piecewise cubic Hermite through [t, value, slope] keys (C1)
//   frameOf(t)                    the output frame a (sub-)frame time belongs to (sync switches land on exact frames)
//   subFrames(t, spans)           motion-blur sub-frame count for this frame: spans [[t0, t1, n], ...] (max wins, else 1)
//   breathe(fig, t, opts)         calm idle breathing (VIDEO_RULES C3), every term 0 at `anchor` (an approved still's time)
//   breatheUpper(fig, t, opts)    the same on the torso, head and arms only (seated / lying figures: the legs stay put)
//   snapPose(fig) / setPose(fig, snap) / blendPose(fig, A, B, k)
//                                 capture / restore / blend a figure's root + rig transforms (position + quaternion)
//   walkPose(fig, pos, yaw, o)    a mid-stride walk pose (brodyWalk's maths; the hip drop follows the CURRENT leg
//                                 angle, so the feet stay on the floor at every phase, not only at the stride's ends)
//   pathAt(keys, t)               a 2D (x, z) Hermite path: keys [[t, x, z, vx, vz], ...] -> { x, z, vx, vz }
//   arcLength(keys, t0, t1)       numeric arc length of that path (for stride phase tied to distance: pinned feet)
//   lightSet(scene, fn)           run fn(); return the lights it added + the scene-level look it set, so a shot can
//                                 switch between two looks in ONE frame (S10: the phone dies)
import * as THREE from 'three';
import { EASE, remap, clamp01, lerp } from './anim-g4.js';

export { EASE, remap, clamp01, lerp };
export const FPS = 30;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------------------------------------ appearance
// render_timeline.py passes { segment: 'S13a', seg: 'a' }; animate.js tests may pass either. Still mode (render.js)
// passes neither: then the module keeps its storyboard behaviour (tag / t params) exactly.
export function segOf(params) {
  const id = params.segment ?? null, seg = params.seg ?? (id && /[a-z]$/.test(id) ? id.slice(-1) : null);
  return { anim: id != null || params.seg != null || params.anim === 1, seg, id };
}

// ------------------------------------------------------------------------------------------------ timing
export const frameOf = (t, fps = FPS) => Math.round(t * fps + 1e-6);
export function subFrames(t, spans) {
  let n = 1;
  for (const [a, b, k] of spans) if (t >= a && t <= b) n = Math.max(n, k);
  return n;
}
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
// A smooth 0 -> 1 -> 0 bump: rises over [a, b] (sine ease), holds to c, falls over [c, d].
export function bump(t, a, b, c, d) {
  if (t <= a || t >= d) return 0;
  if (t < b) return 0.5 - 0.5 * Math.cos(Math.PI * (t - a) / (b - a));
  if (t <= c) return 1;
  return 0.5 + 0.5 * Math.cos(Math.PI * (t - c) / (d - c));
}

// ------------------------------------------------------------------------------------------------ figures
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

// The same, for a figure on the floor or a couch: the bob goes to the torso, head and arms only (the legs, children of
// the body, stay planted). axis 'z' = along the body's front (a figure lying on its back: the chest rises).
export function breatheUpper(fig, t, { amt = 1, rate = 3.4, anchor = 0, axis = 'y', nod = 0.015 } = {}) {
  if (!amt) return 0;
  const r = fig.userData.rig, ph = 2 * Math.PI * (t - anchor) / rate, b = Math.sin(ph), d = 0.022 * amt * b;
  for (const k of ['torso', 'head', 'armL', 'armR']) if (r[k]) r[k].position[axis] += d;
  r.head.rotation.x += nod * amt * b;
  r.head.rotation.z += 0.008 * amt * Math.sin(ph / 1.5);
  return b;
}

const NODES = ['body', 'torso', 'head', 'armL', 'armR', 'legL', 'legR'];
export function snapPose(fig) {
  const r = fig.userData.rig, s = { root: [fig.position.clone(), fig.quaternion.clone()] };
  for (const k of NODES) if (r[k]) s[k] = [r[k].position.clone(), r[k].quaternion.clone()];
  return s;
}
export function setPose(fig, s) {
  const r = fig.userData.rig;
  fig.position.copy(s.root[0]); fig.quaternion.copy(s.root[1]);
  for (const k of NODES) if (r[k] && s[k]) { r[k].position.copy(s[k][0]); r[k].quaternion.copy(s[k][1]); }
  fig.updateMatrixWorld(true);
  return fig;
}
export function blendPose(fig, A, B, k) {
  const r = fig.userData.rig;
  fig.position.lerpVectors(A.root[0], B.root[0], k); fig.quaternion.slerpQuaternions(A.root[1], B.root[1], k);
  for (const n of NODES) if (r[n] && A[n] && B[n]) { r[n].position.lerpVectors(A[n][0], B[n][0], k); r[n].quaternion.slerpQuaternions(A[n][1], B[n][1], k); }
  fig.updateMatrixWorld(true);
  return fig;
}

// brodyWalk (ep02v2-s0813.js) with the hip drop following the current leg angle (|phase| * stride): at phase +-1 it is
// exactly brodyWalk's pose (the approved S09 still), at phase 0 both legs hang straight and the soles touch the floor.
export function walkPose(fig, pos, yaw, { phase = 1, stride = 0.42, armSwing = 0.38 } = {}) {
  const r = fig.userData.rig;
  fig.position.set(pos.x, 0, pos.z); fig.rotation.set(0, yaw, 0);
  r.body.position.set(0, 0, 0); r.body.rotation.set(0, 0, 0);
  r.legL.rotation.set(-stride * phase, 0, 0.02); r.legR.rotation.set(stride * phase, 0, -0.02);
  r.armL.rotation.set(armSwing * phase, 0, -0.08); r.armR.rotation.set(-armSwing * phase, 0, 0.08);
  r.torso.rotation.set(0, 0.05 * phase, 0);
  r.head.rotation.set(0.04, -0.06 * phase, 0);
  fig.position.y = -2 * (1 - Math.cos(stride * Math.abs(phase))) * fig.scale.y;
  fig.updateMatrixWorld(true);
  return fig;
}

// ------------------------------------------------------------------------------------------------ paths
// keys [[t, x, z, vx, vz], ...]: a C1 path in the floor plane (Hermite per axis); clamps outside.
export function pathAt(keys, t) {
  const kx = keys.map(([tt, x, , vx]) => [tt, x, vx]), kz = keys.map(([tt, , z, , vz]) => [tt, z, vz]);
  const h = 1e-3;
  return { x: hermite(kx, t), z: hermite(kz, t), vx: (hermite(kx, t + h) - hermite(kx, t - h)) / (2 * h), vz: (hermite(kz, t + h) - hermite(kz, t - h)) / (2 * h) };
}
export function arcLength(keys, t0, t1, n = 200) {
  if (t1 <= t0) return -arcLength(keys, t1, t0, n);
  let s = 0, p = pathAt(keys, t0);
  for (let i = 1; i <= n; i++) { const q = pathAt(keys, t0 + (t1 - t0) * i / n); s += Math.hypot(q.x - p.x, q.z - p.z); p = q; }
  return s;
}

// ------------------------------------------------------------------------------------------------ light looks
// Run fn() (a look builder that adds lights and sets scene.background / fog / environment), and return a handle that
// can switch that look on or off in one frame: { lights, apply(on) }. Lights are toggled by .visible (no shader
// recompile), the scene-level fields are restored from what fn() set.
export function lightSet(scene, fn) {
  const before = new Set();
  scene.traverse((o) => { if (o.isLight) before.add(o); });
  const out = fn();
  const lights = [];
  scene.traverse((o) => { if (o.isLight && !before.has(o)) lights.push(o); });
  const look = { background: scene.background, fog: scene.fog, environment: scene.environment, environmentIntensity: scene.environmentIntensity };
  return {
    out, lights, look,
    apply(on) {
      for (const l of lights) l.visible = on;
      if (on) Object.assign(scene, look);
    },
  };
}

export { V };
