// Part 4 ("Never Dark") step 4, group G2 (setups S05, S06, S07; segments S05a, S05b, S06, S07 of ep04/edit/timeline.json):
// motion helpers for those shot modules. Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE ONLY:
// it imports the shared libs read-only and changes nothing they build. Every function is a pure function of time, so
// any frame renders alone. The monster is NEVER posed or moved here: the modules build it once with makeFrozenGuest.
//   SEGS_G2 / segOfG2(params, shot)  the G2 segments (frame0, frames, epT0, beat offsets) and which one a module plays
//   beatT(seg, t)                    a segment-local time as beat time (local + beat_t0 from timeline.json)
//   animBakeG2(...)                  the step-3 still bake (ep02v2-s0813.js shotBake: anim-g4 liveBake, same bokeh,
//                                    bloom, exposure, post) for a moving shot: a per-frame setState, a per-frame
//                                    sub-frame count (motion blur) and a focus point read after every setState
//   hermite(keys, t)                 piecewise cubic Hermite through [t, value, slope] keys (C1)
//   keyed(keys, t)                   piecewise eased keys [t, v, ease] (anim.js track, re-exported)
//   breathe(fig, t, o)               additive idle breathing (body bob, head nod, sway), 0 at `anchor`
//   makePath(points)                 a cubic bezier path on the floor with an arc-length table
//   speedProfile(o)                  s(t) along a path: accelerate, cruise, decelerate to a stop (C1)
//   walker(o)                        a rigid-leg toy walk with PINNED stance feet: explicit foot plants along a path,
//                                    the swing foot eased between plants, the hip dipping so the planted foot stays on
//                                    the floor; returns the root position, leg angles (x: fore/aft, z: sideways) and
//                                    the touchdown times (the footstep sound frames)
//   handOnPlane(sh, len, P0, n, want) the hand centre of a rigid arm (length len from the shoulder) on a plane (a door's
//                                    face, offset by the hand's half thickness): the point of the reach sphere on the
//                                    plane nearest `want`, or null when the plane is out of reach
//   aimLimbTo(fig, limb, p)          a rigid limb (pivot at its top, hanging along -y) aimed at the world point p
import * as THREE from 'three';
import { liveBake } from './anim-g4.js';
import { EASE, remap, clamp01, lerp, track } from './anim.js';

export { EASE, remap, clamp01, lerp, track as keyed };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FPS = 30;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep04/edit/timeline.json (the source of truth; ep04/src/qa_probes checks these numbers
// against it). beatT0 = the segment's beats[].beat_t0 (beat time = local + beatT0).
export const SEGS_G2 = {
  S05a: { frame0: 463, frames: 31, epT0: 15.433333, beats: [{ beat: 'B05', from: 0, beatT0: 3.3933 }] },
  S05b: { frame0: 790, frames: 122, epT0: 26.333333, beats: [{ beat: 'B08', from: 0, beatT0: -0.0067 }] },
  S06: { frame0: 587, frames: 203, epT0: 19.566667, beats: [{ beat: 'B06', from: 0, beatT0: 3.1167 }, { beat: 'B07', from: 2.0333, beatT0: -2.0433 }] },
  S07: { frame0: 912, frames: 47, epT0: 30.4, beats: [{ beat: 'B08', from: 0, beatT0: 4.06 }] },
};
// render_timeline.py passes { segment: 'S05b', seg: 'b' } (+ dur, fps); animate.js tests may pass either. Still mode
// (render.js) passes neither: then the module keeps its step-3 storyboard behaviour (tag / t params).
export function segOfG2(params, shot) {
  const id = params.segment ?? (params.seg ? shot + params.seg : null);
  if (id == null) return { anim: false };
  const S = SEGS_G2[id]; if (!S) throw new Error(`${shot}: unknown segment ${id}`);
  return { anim: true, id, ...S };
}
// the beat and beat time at segment-local time t
export function beatT(seg, t) {
  let b = seg.beats[0]; for (const x of seg.beats) if (t >= x.from - 1e-9) b = x;
  return { beat: b.beat, t: t + b.beatT0 };
}
export const frameT = (f) => f / FPS;

// ------------------------------------------------------------------------------------------------ render
// The step-3 still bake (ep02v2-s0813.js shotBake -> anim-g4 liveBake with { bokeh, bloom }) for a moving shot.
// setState(tt) poses everything for time tt (pure); subs(t) gives the sub-frames for the output frame at t (1 on holds,
// 2-4 on moves, 5-8 on the fastest; 180-degree shutter); focus() returns the world point to focus on (read after
// setState, every sub-frame).
export function animBakeG2(renderer, scene, camera, W, H, { focus = null, aperture = 0.0004, maxblur = 0.008, exposure = 1.2,
  bloom = { strength: 0.42, radius: 0.5, threshold: 0.88 }, post = { grain: 0.06, vignette: 0.55 }, setState = () => {}, subs = () => 1 } = {}) {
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

// ------------------------------------------------------------------------------------------------ curves
// keys: [[t, v, slope], ...] sorted by t; clamps outside. Cubic Hermite per span (C1 continuous).
export function hermite(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1; while (t > keys[i][0]) i++;
  const [t0, v0, m0] = keys[i - 1], [t1, v1, m1] = keys[i];
  const d = t1 - t0, s = (t - t0) / d, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * (m0 || 0) * d + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * (m1 || 0) * d;
}
// keys in frames (local frame numbers) instead of seconds; slopes per frame
export const hermiteF = (keys, t) => hermite(keys.map(([f, v, m]) => [f / FPS, v, (m || 0) * FPS]), t);
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const sine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
// a move from 0 to 1 between t0 and t1 with a small overshoot `os` (fraction) that settles by t1 + settle
export function overshoot(t, t0, t1, { os = 0.05, settle = 0.25 } = {}) {
  if (t <= t0) return 0;
  if (t < t1) { const u = (t - t0) / (t1 - t0); return sine(u) * (1 + os * Math.sin(Math.PI * u / 2) ** 2); }
  const u = clamp01((t - t1) / settle);
  return 1 + os * (1 - sine(u));
}

// ------------------------------------------------------------------------------------------------ acting
// Additive idle breathing (VIDEO_RULES C3: body bob 0.022-0.025, head nod ~0.02 rad on a 3.0-3.4 s calm cycle; fear:
// 1.15-1.6 s at 1.3x) and a slow weight drift (sway). Every term is 0 at `anchor`, so an approved still's pose is exact at
// its time. Call AFTER the pose is set, once per frame (it adds to body.position.y, head.rotation.x/z, body.rotation.z and
// SETS the legs' pivot heights so the soles stay put).
export function breathe(fig, t, { amt = 1, rate = 3.2, anchor = 0, sway = 0.006, drift = 0.004 } = {}) {
  const r = fig.userData.rig, w = 2 * Math.PI / rate;
  const s = (x) => Math.sin(w * (t - anchor) + x) - Math.sin(x);
  // the bob lifts the torso, head and arms; the legs (children of the body) are held down by the same amount so the
  // soles stay on the floor
  const dy = 0.023 * amt * s(0);
  r.body.position.y += dy;
  for (const lg of [r.legL, r.legR]) if (lg) { if (lg.userData.y0 === undefined) lg.userData.y0 = lg.position.y; lg.position.y = lg.userData.y0 - dy; }
  r.head.rotation.x += 0.018 * amt * s(0.6);
  r.head.rotation.z += sway * amt * (Math.sin(w * 0.67 * (t - anchor) + 1.3) - Math.sin(1.3));
  r.body.rotation.z += drift * (Math.sin(2 * Math.PI * (t - anchor) / 5.3 + 0.4) - Math.sin(0.4));
}

// ------------------------------------------------------------------------------------------------ paths + walking
// A cubic bezier on the floor (y ignored) through P0 -> P3 with controls P1, P2, and an arc-length table.
export function makePath(P0, P1, P2, P3, n = 400) {
  const P = [P0, P1, P2, P3].map((p) => V(p[0] ?? p.x, 0, p[2] ?? p.z));
  const at = (k) => { const u = 1 - k; return P[0].clone().multiplyScalar(u * u * u).addScaledVector(P[1], 3 * u * u * k).addScaledVector(P[2], 3 * u * k * k).addScaledVector(P[3], k * k * k); };
  const S = [0]; let prev = at(0);
  for (let i = 1; i <= n; i++) { const p = at(i / n); S.push(S[i - 1] + p.distanceTo(prev)); prev = p; }
  const len = S[n];
  const kOf = (s) => { s = Math.max(0, Math.min(len, s)); let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m; else hi = m; } const f = (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo]); return (lo + f) / n; };
  const point = (s) => at(kOf(s));
  const dir = (s) => { const a = at(Math.max(0, kOf(s) - 0.002)), b = at(Math.min(1, kOf(s) + 0.002)); return b.sub(a).setY(0).normalize(); };
  const heading = (s) => { const d = dir(s); return Math.atan2(d.x, d.z); };
  return { len, point, dir, heading, kOf };
}
// s(t): from rest at s0 (or already moving at v if tStart is null) to rest at sEnd at tStop, accelerating over `acc` s and
// decelerating over `dec` s, constant speed between (C1). Returns { s(t), v }.
export function speedProfile({ s0 = 0, sEnd, tStart = null, tStop, acc = 0.3, dec = 0.35, v = null }) {
  const D = sEnd - s0;
  let vel;
  if (tStart == null) vel = v;                             // already walking at v when the shot starts (no start ramp)
  else vel = D / Math.max(1e-6, (tStop - tStart) - acc / 2 - dec / 2);
  const tCruiseEnd = tStop - dec;
  const s = (t) => {
    if (t >= tStop) return sEnd;
    if (t > tCruiseEnd) { const u = tStop - t; return sEnd - vel * u * u / (2 * dec); }
    const sAtCruiseEnd = sEnd - vel * dec / 2;
    if (tStart == null) return sAtCruiseEnd - vel * (tCruiseEnd - t);
    if (t <= tStart) return s0;
    if (t < tStart + acc) { const u = t - tStart; return s0 + vel * u * u / (2 * acc); }
    return s0 + vel * acc / 2 + vel * (t - tStart - acc);
  };
  return { s, v: vel };
}
// A rigid-leg toy walk with pinned stance feet.
//   path:   makePath(...) (the line the root travels on the floor); prof: speedProfile(...) (s along it over time)
//   plants: [{ side: 'L'|'R', s, lat? }, ...]: the first two are where the feet stand at the start, every later entry is
//           a step of that foot to a new plant. A plant at s sits under that foot's hip when the root is at s (the
//           path point plus the body's own left axis x (+-half + lat), the body's yaw taken at the plant's touchdown),
//           so forward, backward and sideways steps all work (the legs swing about x and z as needed).
//   L:      leg length (hip pivot to the sole); half: the hips' half spacing (figures.js: legs at x +-0.5)
//   yawOf(t, s): the body's yaw (rad, standAt convention: 0 faces +z) (default: the path heading)
//   liftFrac: when a foot lifts, as a fraction of the step (0 = as soon as the other foot touches down)
//   touch (per plant, optional): the root's s when this foot lands (default: halfway between the two feet); yaw (per
//           plant, optional): the body yaw the plant is placed for (default: the yaw at its touchdown); w (per plant,
//           optional): the plant's world point (overrides s / lat / yaw for its position; s still times the step)
// Returns walk(t) -> { pos (root; y = the hip dip that keeps the planted foot on the floor), yaw, s, legL: {x, z},
// legR: {x, z}, swing: 'L'|'R'|null, dip } and walk.touchdowns: [{ side, t, s }] (the footstep sound frames).
export function walker({ path, prof, plants, L = 2, half = 0.5, yawOf = null, liftFrac = 0.12, clearance = 0.06, bob = 0.03, tMin = -5, tMax = 30, sx = 1, sy = 1 }) {
  // sx, sy: the figure root's scale (Brody's root is 1.1 x 1.08 x 1.1): the hips' spacing and the leg's reach in world units
  const Lh = L * sx, hh = half * sx;
  const yaw = (t, s) => (yawOf ? yawOf(t, s) : path.heading(s));
  const tAtS = (sv) => { let lo = tMin, hi = tMax; if (prof.s(hi) < sv - 1e-6) return Infinity; if (prof.s(lo) >= sv) return lo; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (prof.s(m) < sv) lo = m; else hi = m; } return hi; };
  const leftOf = (y) => V(Math.cos(y), 0, -Math.sin(y));
  const feet = { L: [], R: [] };
  const last = {};
  plants.forEach((p, j) => {
    let sTouch = -Infinity, tTouch = tMin;
    if (j >= 2) {
      const other = last[p.side === 'L' ? 'R' : 'L'];
      sTouch = p.touch ?? (p.s + other.s) / 2;
      tTouch = tAtS(sTouch);
    }
    const y = p.yaw ?? yaw(tTouch, p.s);   // p.yaw: the body's yaw this foot is placed for (e.g. the end pose's)
    const w = p.w ? V(p.w.x ?? p.w[0], 0, p.w.z ?? p.w[2]) : path.point(p.s).addScaledVector(leftOf(y), (p.side === 'L' ? hh : -hh) + (p.lat || 0));
    const st = { s: p.s, sTouch, tTouch, w, sLiftAfter: j >= 2 ? last[p.side === 'L' ? 'R' : 'L'].sTouch : null };
    feet[p.side].push(st); last[p.side] = st;
  });
  const sStart = prof.s(tMin);
  for (const side of ['L', 'R']) for (let k = 1; k < feet[side].length; k++) {
    const st = feet[side][k], a = Number.isFinite(st.sLiftAfter) ? st.sLiftAfter : sStart;
    st.sLift = Math.min(st.sTouch - 1e-4, a + liftFrac * Math.max(1e-4, st.sTouch - a));
  }
  const touchdowns = [];
  for (const side of ['L', 'R']) for (let k = 1; k < feet[side].length; k++) touchdowns.push({ side, s: +feet[side][k].s.toFixed(3), t: feet[side][k].tTouch });
  touchdowns.sort((a, b) => a.t - b.t);
  function walk(t) {
    const s = prof.s(t), y = yaw(t, s), hipC = path.point(s);
    const f = V(Math.sin(y), 0, Math.cos(y)), l = leftOf(y);
    const out = { s, yaw: y, swing: null };
    let dip = 0, swingU = 0;
    for (const side of ['L', 'R']) {
      const seq = feet[side];
      let k = 0; while (k + 1 < seq.length && s >= seq[k + 1].sLift) k++;   // the latest step that has lifted
      let foot, planted = true, u = 0;
      if (k >= 1 && s < seq[k].sTouch) {   // swinging from seq[k - 1] to seq[k]
        u = (s - seq[k].sLift) / (seq[k].sTouch - seq[k].sLift);
        foot = seq[k - 1].w.clone().lerp(seq[k].w, sine(u)); planted = false; out.swing = side; swingU = u;
      } else foot = seq[k].w.clone();
      const hip = hipC.clone().addScaledVector(l, side === 'L' ? hh : -hh);
      const d = foot.sub(hip); const fwd = d.dot(f), lat = d.dot(l);
      // Euler XYZ on a leg hanging along -y: sole = L (sin z, -cos z cos x, -cos z sin x) in body axes (+x left, +z fwd)
      const z = Math.asin(Math.max(-0.999, Math.min(0.999, lat / Lh)));
      const x = -Math.asin(Math.max(-0.999, Math.min(0.999, fwd / (Lh * Math.cos(z)))));
      out['leg' + side] = { x, z, planted, u };
      if (planted) dip = Math.max(dip, L * sy * (1 - Math.cos(z) * Math.cos(x)));
    }
    // mid-swing clearance: the root rises a hair while a foot swings (the planted foot keeps its place on the floor
    // plan and leaves the floor by at most `bob`), and the swing leg tips out a little
    const lift = out.swing ? Math.sin(Math.PI * swingU) : 0;
    out.dip = dip;
    out.pos = hipC.clone().setY(-dip + bob * lift);
    if (out.swing) out['leg' + out.swing].z += (out.swing === 'L' ? 1 : -1) * clearance * lift;
    return out;
  }
  walk.touchdowns = touchdowns;
  walk.feet = feet;
  return walk;
}
// A rigid leg (pivot at its top, hanging along -y, Euler XYZ, a child of the body) turned so its sole sits over the
// world point `foot` (x, z; the body's current transform, twist and lean included). Returns { x, z, reach }: reach is
// how far below the hip pivot the sole then is (world units; the straight leg's reach when it hangs straight), so a
// planted foot needs the root lowered by (straight reach - reach). Works in the body's own units (a scaled root is fine).
export function legIK(fig, leg, foot, L = 2) {
  fig.updateMatrixWorld(true);
  const piv = leg.getWorldPosition(V(0, 0, 0));
  const inv = leg.parent.matrixWorld.clone().invert();   // the body frame (+x left, +z forward), in its own units (scale)
  const d = V(foot.x, piv.y - L, foot.z).applyMatrix4(inv).sub(leg.position);
  const z = Math.asin(Math.max(-0.999, Math.min(0.999, d.x / L)));
  const x = -Math.asin(Math.max(-0.999, Math.min(0.999, d.z / (L * Math.cos(z)))));
  leg.rotation.set(x, 0, z); leg.updateMatrixWorld(true);
  return { x, z, reach: piv.y - leg.localToWorld(V(0, -L, 0)).y };
}
// Apply a walk(t) result to a figure (root position + yaw, leg angles). Arms/head are the caller's.
export function applyWalk(fig, w, { yawAdd = 0 } = {}) {
  const r = fig.userData.rig;
  fig.position.copy(w.pos); fig.rotation.set(0, w.yaw + yawAdd, 0);
  r.legL.rotation.set(w.legL.x, 0, w.legL.z); r.legR.rotation.set(w.legR.x, 0, w.legR.z);
}

// ------------------------------------------------------------------------------------------------ hands
// The hand centre of a rigid arm of length len from the shoulder sh, ON the plane (P0, unit normal n): the point of the
// reach sphere's circle on the plane nearest `want`; null when the plane is further than len.
export function handOnPlane(sh, len, P0, n, want) {
  const dist = sh.clone().sub(P0).dot(n);   // signed distance shoulder -> plane
  if (Math.abs(dist) > len) return null;
  const c = sh.clone().addScaledVector(n, -dist);   // the circle's centre on the plane
  const r = Math.sqrt(len * len - dist * dist);
  const w = want.clone().sub(c); w.addScaledVector(n, -w.dot(n));
  if (w.lengthSq() < 1e-9) w.set(0, -1, 0).addScaledVector(n, -n.y);
  return c.addScaledVector(w.normalize(), r);
}
// A rigid limb (pivot at its top, hanging along -y) aimed at the world point p, optionally blended (w 0..1) from its
// current rotation. The figure's matrices must be current.
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _qp = new THREE.Quaternion();
export function aimLimbTo(fig, limb, p, w = 1) {
  fig.updateMatrixWorld(true);
  _q0.copy(limb.quaternion);
  const piv = limb.getWorldPosition(V(0, 0, 0));
  limb.parent.getWorldQuaternion(_qp);
  const dl = p.clone().sub(piv).normalize().applyQuaternion(_qp.invert());
  _q1.setFromUnitVectors(V(0, -1, 0), dl);
  limb.quaternion.slerpQuaternions(_q0, _q1, w);
  fig.updateMatrixWorld(true);
}
