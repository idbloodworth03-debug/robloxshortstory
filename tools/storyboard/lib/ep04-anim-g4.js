// Part 4 ("Never Dark") step 4, group G4 (setups S11, S12, S13; segments S11a, S11b, S11c, S12, S13 of
// ep04/edit/timeline.json): the motion helpers for those three shot modules. Local three.js toy-figure animation (not AI
// output). OWN FILE, ADDITIVE ONLY: it imports the shared libs read-only and changes nothing they build. Every function
// is a pure function of time, so any frame renders alone. The monster is never in these setups (never in the
// laundromat): nothing here builds or poses it.
//   SEGS_G4 / segOfG4(params, shot)  the G4 segments (frame0, frames, episode time of frame 0, beat offset) and which one
//                                    a module plays (render_timeline.py passes { segment, seg, dur, fps }; still mode
//                                    (render.js) passes neither: the module then renders its approved stills unchanged)
//   animBakeL(...)                   bakeL (lib/ep04-shots-laund.js: the laundromat look, LAUND_LOOK) for a moving shot: a
//                                    per-frame setState, per-frame motion-blur sub-frames, a focus point read after
//                                    every setState
//   driveDryer(L4, epT)              the running dryer at EPISODE time (lib/ep04-set.js dryerAngleAt): continuous across
//                                    every cut, every frame and sub-frame
//   F, sine, smooth, easeOut, easeIn, hermite, seq, seqQ   timing and curves (frame keys)
//   breath(t, o)                     a calm breathing cycle that is EXACTLY zero at `anchor` + any whole number of periods
//                                    (so an approved still's pose is exact on its frame); applyBreath(fig, b, o) adds it
//   snapQ(obj)                       a quaternion snapshot; aimQ(limb, p) the quaternion that aims a rigid limb at p
//   pulse(f, at, o)                  a short tap / dip bump (0 -> 1 -> 0) around frame `at`
//   leanAtHips(fig, a)               a standing figure's upper body leaned about its hip line (the soles stay put)
//   soleAt(leg) / aimLegTo(fig, leg, p, twist)   a rigid toy leg's sole point; the leg aimed so its sole is over p (world),
//                                    turned `twist` rad about its own axis (a planted foot pivoting in place)
import * as THREE from 'three';
import { liveBake } from './anim-g4.js';
import { LAUND_LOOK, dryerAngleAt, OPEN_P4, aimLimbP4 } from './ep04-set.js';

export const FPS = 30;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const F = (f) => f / FPS;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep04/edit/timeline.json (the source of truth): frame0, frames, the beat and its beat_t0
// (beat time = local + beatT0), and the still each segment builds from (its tag in the module's TAGS).
export const SEGS_G4 = {
  S11a: { frame0: 1156, frames: 118, beat: 'B10', beatT0: 2.1033, tag: '' },     // B10 from the cut on 'Last'
  S11b: { frame0: 1670, frames: 96, beat: 'B14', beatT0: 0.0167, tag: 'b14' },   // B14 to the cut on 'It'
  S11c: { frame0: 1974, frames: 31, beat: 'B15', beatT0: 4.12, tag: 'b15' },    // B15 from the cut on 'That's'
  S12: { frame0: 1274, frames: 135, beat: 'B11', beatT0: -0.0033, tag: '' },     // B11: their window goes dark (f62)
  S13: { frame0: 1409, frames: 126, beat: 'B12', beatT0: -0.0133, tag: '' },     // B12: the wait, the slow push-in
};
export function segOfG4(params, shot) {
  const id = params.segment ?? (params.seg ? shot + params.seg : null);
  if (id == null) return { anim: false };
  const s = SEGS_G4[id];
  if (!s || !id.startsWith(shot)) throw new Error(`${shot}: unknown segment ${id}`);
  if (params.dur && Math.abs(params.dur * FPS - s.frames) > 0.02) throw new Error(`${id}: dur ${params.dur} != ${s.frames} frames (edit/timeline.json)`);
  const epT0 = s.frame0 / FPS;
  return { anim: true, id, ...s, epT0, ep: (t) => epT0 + t, bt: (t) => t + s.beatT0 };
}
// motion-blur sub-frames for the output frame at local t: ranges [[f0, f1, n], ...] (inclusive local frames), else def
export const subsOf = (ranges, def = 1) => (t) => { const f = Math.round(t * FPS + 1e-6); for (const [a, b, n] of ranges) if (f >= a && f <= b) return n; return def; };

// ------------------------------------------------------------------------------------------------ render
// bakeL's numbers (lib/ep04-shots-laund.js: shotBake with LAUND_LOOK's exposure and panel-only bloom, maxblur 0.008,
// grain, vignette) through anim-g4 liveBake, with a per-frame setState, sub-frame count and focus.
export function animBakeL(renderer, scene, camera, W, H, { focus = null, ap = 0.0004, vig = 0.1, exposure = LAUND_LOOK.exposure, grain = 0.04,
  setState = () => {}, subs = () => 1 } = {}) {
  const fp = () => (typeof focus === 'function' ? focus() : focus);
  setState(0);
  const f0 = fp();
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: f0 ? { focus: camera.position.distanceTo(f0), aperture: ap, maxblur: 0.008 } : null, bloom: LAUND_LOOK.bloom });
  return {
    scene: live.scene, camera: live.camera, post: { grain, vignette: vig }, exposure, live,
    update(t) {
      live.frame(t, (tt) => {
        setState(tt);
        const f = fp();
        if (f && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(f);
      }, subs(t));
    },
  };
}
// the running dryer (Q14 'tumble'): its drum angle from EPISODE time, so it turns on continuously across the cuts
export function driveDryer(L4, epT) { if (L4 && L4.userData.setDryer) L4.userData.setDryer(dryerAngleAt(epT, OPEN_P4.q14)); }

// ------------------------------------------------------------------------------------------------ curves
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const sine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const easeOut = (x) => { x = clamp01(x); return 1 - (1 - x) * (1 - x); };
export const easeIn = (x) => { x = clamp01(x); return x * x; };
export const lin = (x) => clamp01(x);
const EASES = { io: sine, o: easeOut, i: easeIn, l: lin, s: smooth, h: (x) => (x < 1 ? 0 : 1) };
// cubic Hermite through [f, value, slope-per-frame] keys (C1); values may be numbers or arrays
export function hermite(keys, f) {
  const n = keys.length;
  if (f <= keys[0][0]) return keys[0][1];
  if (f >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1; while (f > keys[i][0]) i++;
  const [f0, v0, m0 = 0] = keys[i - 1], [f1, v1, m1 = 0] = keys[i];
  const d = f1 - f0, s = (f - f0) / d, s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  const one = (a, b, ma, mb) => h00 * a + h10 * ma * d + h01 * b + h11 * mb * d;
  if (Array.isArray(v0)) return v0.map((a, k) => one(a, v1[k], Array.isArray(m0) ? m0[k] : m0, Array.isArray(m1) ? m1[k] : m1));
  return one(v0, v1, m0, m1);
}
// keys [[f, value, ease?], ...]: holds the first / last value outside; between two keys the value runs with the SECOND
// key's ease ('io' default, 'o', 'i', 'l', 's', 'h' = hold then step). Values: numbers or arrays (component-wise).
export function seq(keys, f) {
  const n = keys.length;
  if (f <= keys[0][0]) return keys[0][1];
  if (f >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1; while (f > keys[i][0]) i++;
  const [a, va] = keys[i - 1], [b, vb, ez = 'io'] = keys[i];
  const e = (typeof ez === 'function' ? ez : EASES[ez])((f - a) / (b - a));
  return Array.isArray(va) ? va.map((x, k) => x + (vb[k] - x) * e) : va + (vb - va) * e;
}
// the same for quaternion keys [[f, q | () => q, ease?], ...] (slerp), written into `out`
export function seqQ(keys, f, out = new THREE.Quaternion()) {
  const n = keys.length, get = (k) => (typeof k[1] === 'function' ? k[1]() : k[1]);
  if (f <= keys[0][0]) return out.copy(get(keys[0]));
  if (f >= keys[n - 1][0]) return out.copy(get(keys[n - 1]));
  let i = 1; while (f > keys[i][0]) i++;
  const [a] = keys[i - 1], [b, , ez = 'io'] = keys[i];
  const e = (typeof ez === 'function' ? ez : EASES[ez])((f - a) / (b - a));
  return out.slerpQuaternions(get(keys[i - 1]), get(keys[i]), e);
}
// an ease from 0 to 1 that overshoots by `os` (fraction) near its end and settles back to exactly 1 at x = 1
export const overshootEase = (os = 0.06, at = 0.72) => (x) => {
  x = clamp01(x);
  if (x < at) return (1 + os) * sine(x / at);
  return 1 + os * (1 - sine((x - at) / (1 - at)));
};
// a short bump 0 -> 1 -> 0: rises over `up` frames to `at`, falls over `down` frames
export function pulse(f, at, { up = 2, down = 3 } = {}) {
  if (f <= at - up || f >= at + down) return 0;
  return f <= at ? sine((f - (at - up)) / up) : 1 - sine((f - at) / down);
}

// ------------------------------------------------------------------------------------------------ acting
// Breathing (VIDEO_RULES C3: body bob ~0.023, head nod ~0.018 rad; calm cycle 3.0-3.4 s, faster when excited). Every
// term is sin(w (t - anchor) + x) - sin(x): zero at the anchor and at every WHOLE period after or before it, so a module
// picks `rate` so that its approved stills sit a whole number of periods apart and their poses stay exact.
export function breath(t, { rate = 3.2, anchor = 0, amt = 1, sway = 0 } = {}) {
  const w = 2 * Math.PI / rate, u = w * (t - anchor);
  const s = (x) => Math.sin(u + x) - Math.sin(x);
  return { dy: 0.023 * amt * s(0), nod: 0.018 * amt * s(0.6), sway: sway * s(1.3) };
}
// Add a breath to a posed figure: the torso, head and arms rise by dy; the legs (children of the body) are lowered by the
// same amount in body space so the soles (standing) or the hips on the seat (sitting) stay where they are.
export function applyBreath(fig, b) {
  const r = fig.userData.rig;
  r.body.position.y += b.dy;
  for (const lg of [r.legL, r.legR]) if (lg) lg.position.y -= b.dy / (r.body.scale ? r.body.scale.y : 1);
  r.head.rotation.x += b.nod;
  r.head.rotation.z += b.sway;
  fig.updateMatrixWorld(true);
}
export const snapQ = (o) => o.quaternion.clone();
// the quaternion that aims a rigid limb (pivot at its top, hanging along -y) at world point p (aimLimbP4), leaving the
// limb as it was
export function aimQ(limb, p) {
  const q0 = limb.quaternion.clone();
  aimLimbP4(limb, p);
  const q = limb.quaternion.clone();
  limb.quaternion.copy(q0); limb.updateWorldMatrix(false, true);
  return q;
}
export const v3a = (a) => V(a[0], a[1], a[2]);
export { V };
// Lean a STANDING figure's upper body forward by `a` rad about its hip line (the body group carries the legs, so the
// body turns about the hips and the legs turn back by the same angle: the soles stay exactly where they are).
export function leanAtHips(fig, a) {
  if (!a) return;
  const r = fig.userData.rig, h = (r.legL.position.y + r.legR.position.y) / 2;
  const c = Math.cos(a), s = Math.sin(a);
  // the hip line (y = h) must map to itself: body.position = Rx(base) hip - Rx(base + a) hip, here with base 0
  r.body.position.y += h - h * c; r.body.position.z += -h * s;
  r.body.rotation.x += a;
  r.legL.rotation.x -= a; r.legR.rotation.x -= a;
  fig.updateMatrixWorld(true);
}

// A rigid toy leg (pivot at its top, hanging along -y, `length` long): the point under the middle of its sole (world)
export function soleAt(leg) { leg.updateWorldMatrix(true, false); return leg.localToWorld(V(0, -(leg.userData.length || 2), 0)); }
// Aim a rigid leg so its sole sits over world point p (x, z; the caller plants it in y), then turn the leg by `twist` rad
// about its own long axis (the foot's yaw relative to the body: a planted foot twisting on the spot). Pure: the result
// depends only on the figure's pose and the arguments.
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _y = V(0, 1, 0), _down = V(0, -1, 0);
export function aimLegTo(fig, leg, p, twist = 0) {
  leg.quaternion.identity(); fig.updateMatrixWorld(true);
  const piv = leg.getWorldPosition(V()), L = leg.userData.length || 2;
  const d = V(p.x - piv.x, 0, p.z - piv.z), h = Math.sqrt(Math.max(1e-9, L * L - d.lengthSq()));
  const u = V(d.x, -h, d.z).normalize();                                   // the leg's world direction (sole at length L)
  leg.parent.getWorldQuaternion(_q); u.applyQuaternion(_q.invert());       // into the leg's parent space
  leg.quaternion.setFromUnitVectors(_down, u).multiply(_q2.setFromAxisAngle(_y, twist));
  fig.updateMatrixWorld(true);
}
