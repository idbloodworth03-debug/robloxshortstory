// Part 3 ('It Looks Back') step 4, group G4 (setups S11, S12, S13; beats B10-B13): motion helpers for those shot modules.
// Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE ONLY: it imports the shared libs read-only and
// changes nothing they build. Every function is a pure function of time, so any frame renders alone. The monster is
// NEVER posed here: the modules pose it with lib/ep03-guest-pose.js poseGuest(guest, frame0 / 30 + t), every sub-frame.
//
//   SEGS / segOf(params, shot)   the G4 segments of edit/timeline.json (frame0, frames) and which one a module plays
//   spline(keys, t)              monotone cubic (PCHIP) through [frame, value | [values]] keys at local time t (s): it
//                                passes exactly through every key (the approved stills sit on keys) and never overshoots
//   eased(keys, t)               piecewise eased keys [frame, value, ease] (anim.js track, keyed in frames)
//   animBake(...)                the storyboard bake (shotBake numbers) for a moving shot: liveBake with a per-frame
//                                setState, a per-frame sub-frame count (motion blur) and a focus that follows a point
//   zeroWave(t, anchor, ...)     a wobble that is exactly 0 at `anchor` (an approved still's time) and its slope too
//   soleOf / restSoles / plantLegs / footPath   rigid block legs: planted soles, steps without sliding
//   placeFeet(fig, target)       move a posed figure so its feet base (figures' lowest leg point, legs' xz centre) is at
//                                target (how S11-S20-lib leanToLens stands Brody on the chair)
//   lidCover(epT)                S12's 2D lid: the covered fraction of the glass on this frame (1 - blinkAt)
import * as THREE from 'three';
import { liveBake } from './anim-g4.js';
import { EASE, remap, clamp01, lerp, track } from './anim.js';
import { aimLimb } from './helpers-g4.js';
import { blinkAt } from './ep03-guest-pose.js';

export { EASE, remap, clamp01, lerp };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FPS = 30;
export const F = (f) => f / FPS;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep03/edit/timeline.json (the source of truth; the modules assert params.dur against it).
export const SEGS = {
  S11: { frame0: 868, frames: 107, beat: 'B10' },
  S12: { frame0: 975, frames: 98, beat: 'B11' },
  S13: { frame0: 1073, frames: 189, beat: 'B12' },   // story v3: B12 + B13 to 'It' (f1073-f1261; v2 143 frames to f1215)
};
// render_timeline.py passes { segment: 'S13' } (these three setups play once each: no seg letter). Still mode (render.js)
// passes neither: the module then keeps its storyboard behaviour (tag params) and renders the approved still.
export function segOf(params, shot) {
  const id = params.segment ?? (params.anim ? shot : null);
  if (id == null) return { anim: false };
  const s = SEGS[id];
  if (!s) throw new Error(`${shot}: unknown segment ${id}`);
  if (params.dur && Math.abs(params.dur * FPS - s.frames) > 0.01) throw new Error(`${id}: dur ${params.dur} != ${s.frames} frames (edit/timeline.json)`);
  return { anim: true, id, ...s };
}
export const epTime = (id, t) => SEGS[id].frame0 / FPS + t;

// ------------------------------------------------------------------------------------------------ curves
function pchipSlopes(xs, ys) {
  const n = xs.length, h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  return { h, m };
}
function pchip1(xs, ys, x) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  const { h, m } = pchipSlopes(xs, ys);
  let i = 0; while (x > xs[i + 1]) i++;
  const s = (x - xs[i]) / h[i], s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h[i] * m[i + 1];
}
/** keys [[frame, v], ...] (v a number or an array), t in seconds (local). Flat (zero slope) at the first and last key. */
export function spline(keys, t) {
  const x = t * FPS, xs = keys.map((k) => k[0]);
  const v0 = keys[0][1];
  if (Array.isArray(v0)) return v0.map((_, j) => pchip1(xs, keys.map((k) => k[1][j]), x));
  return pchip1(xs, keys.map((k) => k[1]), x);
}
/** keys [[frame, v, ease?], ...]: anim.js track keyed in frames (each ease shapes the move INTO its key). */
export const eased = (keys, t) => track(keys.map(([f, v, e]) => (e ? [F(f), v, e] : [F(f), v])), t);
/** A sum of two sines that is exactly 0 at `anchor`, with its slope also 0 there (so a still frame is exact and the
 * motion through it is smooth). */
export function zeroWave(t, anchor, { amp = 1, period = 3, ratio = 1.37 } = {}) {
  const w = 2 * Math.PI / period, d = t - anchor;
  return amp * Math.sin(w * d) * Math.sin(ratio * w * d);   // value 0 and slope 0 at d = 0, two-signed after
}
/** 0 before t0, a smooth 0 -> 1 -> 0 bump over [t0, t1]. */
export const bump = (t, t0, t1) => { const k = remap(t, t0, t1); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k) ** 2; };

// ------------------------------------------------------------------------------------------------ render
// The step-3 still bake (ep02v2-s0813.js shotBake: maxblur 0.008, bloom, grain, vignette) for a moving shot. setState(tt)
// poses everything for time tt (pure); subs(t) gives the sub-frames for the output frame at t (1 on holds, more on fast
// moves); focus() returns the world point to focus on (read after setState, every sub-frame).
export function animBake(renderer, scene, camera, W, H, { focus = null, aperture = 0.0004, maxblur = 0.008, exposure = 0.95,
  bloom = { strength: 0.3, radius: 0.5, threshold: 0.92 }, post = { grain: 0.05, vignette: 0.45 }, setState = () => {}, subs = () => 1 } = {}) {
  const fp = () => (typeof focus === 'function' ? focus() : focus);
  setState(0);
  const f0 = fp();
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: f0 ? { focus: camera.position.distanceTo(f0), aperture, maxblur } : null, bloom });
  return {
    scene: live.scene, camera: live.camera, post, exposure, live,
    update(t) {
      live.frame(t, (tt) => {
        setState(tt);
        const f = fp();
        if (f && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(f);
      }, subs(t));
    },
  };
}
/** Sub-frame count for the output frame of local time t: ranges [[fromFrame, toFrame, n], ...] (inclusive), else def. */
export const subsFor = (ranges, def = 1) => (t) => { const f = Math.round(t * FPS + 1e-6); for (const [a, b, n] of ranges) if (f >= a && f <= b) return n; return def; };

// ------------------------------------------------------------------------------------------------ rigid legs
// Brody's legs are rigid blocks hung at the hip (figures.js: userData.length 2.0 local below the hip pivot, the sandal
// under): the sole point is the leg's local (0, -2.0, 0), on the floor (y 0) in the rest pose.
export const SOLE_Y = -2.0;
export const soleOf = (leg) => { leg.updateWorldMatrix(true, false); return V(0, SOLE_Y, 0).applyMatrix4(leg.matrixWorld); };
/** The soles of a posed figure with both legs hanging straight under the hips (world vertical: rotation -bow). */
export function restSoles(fig, bow = 0) {
  const r = fig.userData.rig, keep = [r.legL.rotation.clone(), r.legR.rotation.clone()];
  r.legL.rotation.set(-bow, 0, 0); r.legR.rotation.set(-bow, 0, 0); fig.updateMatrixWorld(true);
  const out = { L: soleOf(r.legL), R: soleOf(r.legR) };
  r.legL.rotation.copy(keep[0]); r.legR.rotation.copy(keep[1]); fig.updateMatrixWorld(true);
  return out;
}
/** Aim both legs at world soles; lower the root so the farther one still reaches (returns the drop). */
export function plantLegs(fig, soles, { twist = 0 } = {}) {
  const r = fig.userData.rig; fig.updateMatrixWorld(true);
  const L = -SOLE_Y * fig.scale.y;
  let drop = 0;
  for (const k of ['L', 'R']) { const hip = r['leg' + k].getWorldPosition(V()); drop = Math.max(drop, hip.distanceTo(soles[k]) - L); }
  if (drop > 0) { fig.position.y -= drop; fig.updateMatrixWorld(true); }
  aimLimb(r.legL, soles.L, twist); aimLimb(r.legR, soles.R, -twist);
  fig.updateMatrixWorld(true);
  return drop;
}
/** One foot's sole over time: start, then steps [[f0, f1, to(Vector3)], ...] (frames), lifted on a low arc between. */
export function footPath(t, start, steps, lift = 0.3) {
  const x = t * FPS;
  let p = start.clone();
  for (const [a, b, to] of steps) {
    if (x <= a) return p;
    if (x < b) { const k = remap(x, a, b), e = EASE.inOut(k); const q = p.clone().lerp(to, e); q.y += lift * Math.sin(Math.PI * k); return q; }
    p = to.clone();
  }
  return p;
}
/** Feet base of a posed figure (S11-S20-lib feetBase): the legs' lowest point, at their xz centre. */
const _b1 = new THREE.Box3(), _b2 = new THREE.Box3();
export function feetBase(fig) {
  const r = fig.userData.rig; fig.updateMatrixWorld(true);
  _b1.setFromObject(r.legL); _b2.setFromObject(r.legR); _b1.union(_b2);
  return V((_b1.min.x + _b1.max.x) / 2, _b1.min.y, (_b1.min.z + _b1.max.z) / 2);
}
export function placeFeet(fig, target) {
  const fb = feetBase(fig);
  fig.position.add(target.clone().sub(fb)); fig.updateMatrixWorld(true);
  return fig;
}

// ------------------------------------------------------------------------------------------------ posing
/** Set a figure's joints from a plain pose object (all optional): yaw, bow (body x, legs -bow unless given), legL/legR,
 * armL/armR ([x, y, z] Euler), head ([pitch, yaw] in 'YXZ' as faceDir sets it, or [pitch, yaw, roll]). */
export function setJoints(fig, p) {
  const r = fig.userData.rig;
  if (p.yaw !== undefined) fig.rotation.set(0, p.yaw, 0);
  if (p.bow !== undefined) { r.body.rotation.x = p.bow; r.legL.rotation.set(-p.bow, 0, 0); r.legR.rotation.set(-p.bow, 0, 0); }
  if (p.legL) r.legL.rotation.set(...p.legL);
  if (p.legR) r.legR.rotation.set(...p.legR);
  if (p.armL) r.armL.rotation.set(...p.armL);
  if (p.armR) r.armR.rotation.set(...p.armR);
  if (p.head) r.head.rotation.set(p.head[0], p.head[1], p.head[2] || 0, 'YXZ');
  fig.updateMatrixWorld(true);
  return fig;
}
/** Shortest-way angle interpolation. */
export const lerpAngle = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
/** Aim a limb's -y axis at a world point, blended from its current rotation by w (0 = keep, 1 = aimed). */
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qp = new THREE.Quaternion();
export function aimBlend(fig, limb, target, w = 1) {
  if (w <= 0) return;
  fig.updateMatrixWorld(true);
  _qa.copy(limb.quaternion);
  const piv = limb.getWorldPosition(V());
  limb.parent.getWorldQuaternion(_qp);
  const dl = target.clone().sub(piv).normalize().applyQuaternion(_qp.invert());
  _qb.setFromUnitVectors(V(0, -1, 0), dl);
  limb.quaternion.slerpQuaternions(_qa, _qb, Math.min(1, w));
  fig.updateMatrixWorld(true);
}

// ------------------------------------------------------------------------------------------------ S12
/** The covered fraction of the peephole glass on the frame of episode time epT: 0 open, LID's 1 - k during a blink. */
export const lidCover = (epT) => 1 - blinkAt(epT);
