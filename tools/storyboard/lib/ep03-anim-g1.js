// Part 3 ('It Looks Back') step 4, group G1: the shared motion code for S01, S02a, S03a, S04, S02b and S03b (B01-B03,
// B05). Local three.js animation (toy-block figures rendered headless), not AI output.
//
// The scene modules keep their still mode exactly as approved (no params.segment: the same bake, the same pixels) and
// animate only when render_timeline.py passes params.segment (+ params.seg). The monster is posed ONLY through
// lib/ep03-guest-pose.js (poseGuest(guest, frame0 / 30 + t), every sub-frame); nothing here touches it.
//
//   G1            the segments' frame0 / frames / beat offsets (edit/timeline.json, checked by the scenes)
//   liveShot      shotBake with a per-frame motion-blur sub-frame count and a focus that can follow a moving point
//   cheatTable    S04's foreground cheat: the coffee table and its props out of the low lens
//   brodyFigure   Brody's rest pose (= s0110-stage brodyPose), idle life, planted feet and stepping (rigid block legs)
//   zeroOsc       an oscillation that is exactly 0 at the still's time (so a still frame matches its approved still)
import * as THREE from 'three';
import { liveBake, EASE, remap, clamp01, lerp } from './anim-g4.js';
import { aimLimb } from './helpers-g4.js';
import { footAt } from './ep02-anim-open.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FPS = 30;
// edit/timeline.json (frame0, frames, the beat each segment plays and its beat time at local 0)
export const G1 = {
  S01: { frame0: 0, frames: 15, beat: 'B01', beatT0: 0 },
  S02a: { frame0: 15, frames: 43, beat: 'B01', beatT0: 0.5 },
  S03a: { frame0: 58, frames: 43, beat: 'B02', beatT0: -0.0067 },
  S04: { frame0: 101, frames: 57, beat: 'B02', beatT0: 1.4267 },
  S02b: { frame0: 158, frames: 71, beat: 'B03', beatT0: -0.0033 },
  S03b: { frame0: 311, frames: 55, beat: 'B05', beatT0: -0.0133 },
};
export const F = (f) => f / FPS;
export const frameAt = (t) => Math.round(t * FPS + 1e-6);
/** Motion-blur sub-frames for local time t: [[fromFrame, toFrame, n], ...] (inclusive), else def. */
export const subAt = (ranges, def = 1) => (t) => { const f = frameAt(t); for (const [a, b, n] of ranges) if (f >= a && f <= b) return n; return def; };

/** shotBake (ep02v2-s0813.js) with sub = number | (t) => n and focus = Vector3 | (tt) => Vector3. Same chain, same
 * defaults (maxblur 0.008), so a frame whose state equals a still's renders the still's pixels. */
export function liveShot(renderer, scene, camera, W, H, { focus = null, ap = 0.0004, maxblur = 0.008, exposure = 1.2,
  bloom = { strength: 0.42, radius: 0.5, threshold: 0.88 }, post = { grain: 0.06, vignette: 0.55 }, setState = () => {}, sub = 1 } = {}) {
  const fAt = typeof focus === 'function' ? focus : () => focus;
  const f0 = fAt(0);
  const bokeh = f0 ? { focus: camera.position.distanceTo(f0), aperture: ap, maxblur } : null;
  const live = liveBake(renderer, scene, camera, W, H, { bokeh, bloom });
  return {
    scene: live.scene, camera: live.camera, post, exposure, live,
    update(t) {
      const n = typeof sub === 'function' ? sub(t) : sub;
      live.frame(t, (tt) => { setState(tt); const f = fAt(tt); if (f && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(f); }, n);
    },
  };
}

/** S04's cheat: the coffee table and everything on it (the mug, the remote, the tray) hidden for the low lens. */
export function cheatTable(apt) {
  apt.updateMatrixWorld(true);
  const b = new THREE.Box3(), c = V();
  apt.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    if (g.type === 'CylinderGeometry' && Math.abs(g.parameters.radiusTop - 0.16) < 1e-3 && Math.abs(g.parameters.height - 0.32) < 1e-3) { o.visible = false; return; } // the mug
    if (g.type === 'CircleGeometry') return;
    b.setFromObject(o); b.getCenter(c);
    if (c.x > -1.6 && c.x < 2.6 && c.z > -1.6 && c.z < 0.8 && b.max.y < 2.2 && b.max.x - b.min.x < 4) o.visible = false;
  });
}

/** A * sin(2 pi (T - Ts) / period + 0): exactly 0 at the still's time Ts. */
export const zeroOsc = (T, Ts, period, A = 1) => A * Math.sin(2 * Math.PI * (T - Ts) / period);
/** A one-shot bump 0 -> 1 -> 0 over [a, b] (smooth), e.g. a swallow. */
export const bump = (t, a, b) => { const k = remap(t, a, b); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k) ** 2; };

const ARM_REST_R = [0.05, 0, -0.08], ARM_REST_L = [0.05, 0, 0.08];   // s0110-stage brodyPose, hug 0
/** brodyHug's arms at hug h (ep03-set.js), blended from brodyPose's arms-down rest so h 0 -> 0.2 has no pop. */
export function hugArms(r, h, { open = 1.05, up = 0.55 } = {}) {
  const e = EASE.inOut(clamp01(h)), w = EASE.smooth(clamp01(h / 0.2));
  const R = [-up * e, 0, -open * e - 0.04], L = [-up * e, 0, open * e + 0.04];
  r.armR.rotation.set(lerp(ARM_REST_R[0], R[0], w), 0, lerp(ARM_REST_R[2], R[2], w));
  r.armL.rotation.set(lerp(ARM_REST_L[0], L[0], w), 0, lerp(ARM_REST_L[2], L[2], w));
}

/** Brody: rest pose, idle life, planted feet. Rigid block legs (pivot at the hip, 2.0 x his scale) aimed at planted soles
 * (a sole point = straight under the hip at y 0 in the rest pose: the leg block's end, the sandal under it). */
export function brodyFigure(brody) {
  const r = brody.userData.rig;
  const sc = brody.scale;                       // Brody is scaled: legs, offsets and the planted soles in world units
  const LEG = (r.legL.userData.length || 2.0) * sc.y;
  const off = { L: V(r.legL.position.x * sc.x, 0, r.legL.position.z * sc.z), R: V(r.legR.position.x * sc.x, 0, r.legR.position.z * sc.z) };
  const Y = V(0, 1, 0);
  const fig = {
    r, LEG,
    /** brodyPose's pose at (x, z, yaw): body square, legs straight, arms down (hug 0) or hugArms(h), head (-look, headYaw). */
    rest({ x, z, yaw, look = 0.42, headYaw = 0, hug = 0, rawHug = false }) {
      brody.rotation.set(0, yaw, 0); brody.position.set(x, 0, z);
      r.body.rotation.set(0, 0, 0); r.body.position.set(0, 0, 0);
      r.legL.rotation.set(0, 0, 0); r.legR.rotation.set(0, 0, 0);
      if (rawHug) { // exactly brodyPose({hug}) (for still-matching frames)
        const e = EASE.inOut(clamp01(hug));
        r.armR.rotation.set(-0.55 * e, 0, -1.05 * e - 0.04); r.armL.rotation.set(-0.55 * e, 0, 1.05 * e + 0.04);
        if (hug <= 0) { r.armR.rotation.set(...ARM_REST_R); r.armL.rotation.set(...ARM_REST_L); }
      } else hugArms(r, hug);
      r.head.rotation.set(-look, headYaw, 0);
      brody.updateMatrixWorld(true);
    },
    /** The world sole point of a foot for a root pose {x, z, yaw}. */
    soleAt(foot, R) { return off[foot].clone().applyAxisAngle(Y, R.yaw).add(V(R.x, 0, R.z)); },
    /** Idle life on top of the pose (additive): breath (zero at Ts), a slow sway of the hips, an optional swallow. */
    idle(T, { amt = 0.5, rate = 3.2, Ts = 0, sway = 0, seed = 0, swallow = null } = {}) {
      const b = zeroOsc(T, Ts, rate);
      r.body.position.y += 0.022 * amt * b;
      r.head.rotation.x += 0.018 * amt * zeroOsc(T, Ts + 0.1, rate);
      r.body.rotation.z += sway * zeroOsc(T, Ts, rate * 1.7 + seed * 0.1);
      if (swallow) r.head.rotation.x += 0.05 * bump(T, swallow[0], swallow[1]);
      brody.updateMatrixWorld(true);
    },
    /** Aim both legs at their soles (world points; default: straight under the hips at y 0) and lower the root so the
     * longer leg still reaches (no floating foot). */
    plant(soles = null) {
      brody.updateMatrixWorld(true);
      const S = soles || { L: fig.soleAt('L', { x: brody.position.x, z: brody.position.z, yaw: brody.rotation.y }), R: fig.soleAt('R', { x: brody.position.x, z: brody.position.z, yaw: brody.rotation.y }) };
      let drop = 0;
      for (const k of ['L', 'R']) { const hip = (k === 'L' ? r.legL : r.legR).getWorldPosition(V()); drop = Math.max(drop, hip.distanceTo(S[k]) - LEG); }
      if (drop > 0) { brody.position.y -= drop; brody.updateMatrixWorld(true); }
      aimLimb(r.legL, S.L, 0); aimLimb(r.legR, S.R, 0);
      brody.updateMatrixWorld(true);
      return drop;
    },
  };
  return fig;
}

/** Footsteps for a moving root: plan [{foot, t0, t1}], rootAt(T) -> {x, z, yaw}. Each foot lands on its rest sole at
 * the root's pose at t1 (lifted on a low arc between); before its first step a foot stays on rootAt(start). */
export function footsteps(fig, rootAt, plan, { start = 0, lift = 0.3 } = {}) {
  const st = { L: fig.soleAt('L', rootAt(start)), R: fig.soleAt('R', rootAt(start)) };
  const steps = { L: [], R: [] };
  for (const s of plan) steps[s.foot].push([s.t0, s.t1, fig.soleAt(s.foot, rootAt(s.t1))]);
  return (T) => ({ L: footAt(T, st.L, steps.L, lift), R: footAt(T, st.R, steps.R, lift) });
}

/** A root path between two poses {x, z, yaw} over [t0, t1] with an ease (default inOut). */
export function rootPath(A, B, t0, t1, ease = EASE.inOut) {
  return (T) => { const k = ease(remap(T, t0, t1)); return { x: lerp(A.x, B.x, k), z: lerp(A.z, B.z, k), yaw: lerp(A.yaw, B.yaw, k) }; };
}

export { EASE, remap, clamp01, lerp };
