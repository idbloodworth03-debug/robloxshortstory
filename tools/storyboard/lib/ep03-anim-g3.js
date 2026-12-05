// Part 3 ('It Looks Back') step 4, group G3 (setups S08, S09, S10; beats B07-B09, B13, B16): the shared motion code for
// those shot modules. Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE ONLY: it imports the shared
// libs read-only and changes nothing they build. Every function is a pure function of time, so any frame renders alone.
// The monster is NEVER posed here: the modules pose it with lib/ep03-guest-pose.js poseGuest(guest, epT) every sub-frame.
//   SEGS / segOf(params, shot)   the G3 segments of edit/timeline.json (frame0, frames, beat offset) and which one plays
//   epT(seg, t)                  episode time of a segment-local time (frame0 / 30 + t), for poseGuest
//   g3Bake(...)                  the storyboard still bake (s0110-stage bake -> ep02v2-s0813 shotBake numbers) for a moving
//                                shot: liveBake with a per-frame setState, a per-frame sub-frame count (motion blur, 180
//                                degree shutter) and a focus point read every sub-frame. A frame whose state equals a
//                                still's renders that still's pixels (same chain, same numbers, same grain seed).
//   hermite / keys / smooth      curves (C1 piecewise cubic through [t, v, slope] keys)
//   noise1                       smooth 1D value noise (a handheld tremble)
//   headBackdrop(...)            FIX 4 proof: what lies behind the monster's head outline in a lens (ray-cast ring) and the
//                                on-screen gap from its head outline to the fridge outline
//   limboBrody(...)              S09a: Brody's limbo out from under its frozen arm (fix 1 blocking), a pure pose function
import * as THREE from 'three';
import { liveBake, EASE, remap, clamp01, lerp } from './anim-g4.js';

export { EASE, remap, clamp01, lerp };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FPS = 30;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep03/edit/timeline.json (the source of truth; the G3 check script compares these).
// beatT0: the beat-local time of the segment's local 0 (beat_t = local + beatT0).
export const SEGS = {
  S08a: { frame0: 613, frames: 82, beat: 'B07', beatT0: 0.4033 },
  S09a: { frame0: 695, frames: 64, beat: 'B08', beatT0: -0.0033 },
  S09b: { frame0: 759, frames: 27, beat: 'B08', beatT0: 2.13 },
  S10a: { frame0: 786, frames: 82, beat: 'B09', beatT0: -0.01 },
  S10b: { frame0: 1262, frames: 113, beat: 'B13', beatT0: 3.2967 },   // story v3: B13 'It' -> B14 'Up' (v2 1216, 54 frames, B13 1.7633)
  S08b: { frame0: 1934, frames: 114, beat: 'B16', beatT0: 0.0167 },   // story v3: after B15's black (v2 1703, 115 frames, B16 -0.0133)
};
// render_timeline.py passes { segment: 'S09b', seg: 'b' }; still mode (render.js) passes neither (the module keeps its
// storyboard behaviour: tag / t params). An animate.js test may pass seg alone.
export function segOf(params, shot) {
  const id = params.segment ?? (params.seg ? shot + params.seg : null);
  if (id == null) return { anim: false };
  const S = SEGS[id];
  if (!S) throw new Error(`ep03-anim-g3: unknown segment ${id} for ${shot}`);
  if (params.dur && Math.abs(params.dur * FPS - S.frames) > 0.01) throw new Error(`ep03-anim-g3: ${id} dur ${params.dur} != ${S.frames} frames`);
  return { anim: true, id, seg: id.slice(-1), ...S };
}
export const epT = (seg, t) => SEGS[seg].frame0 / FPS + t;
export const F = (f) => f / FPS;

// ------------------------------------------------------------------------------------------------ curves
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
// keys: [[t, v, slope], ...] sorted by t; clamps outside. Cubic Hermite per span (C1).
export function hermite(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1; while (t > keys[i][0]) i++;
  const [t0, v0, m0] = keys[i - 1], [t1, v1, m1] = keys[i];
  const d = t1 - t0, s = (t - t0) / d, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * (m0 || 0) * d + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * (m1 || 0) * d;
}
// keys in FRAMES: [[frame, v, slope per frame], ...] -> a function of local time (s)
export const keysF = (keys) => (t) => hermite(keys.map(([f, v, m]) => [f / FPS, v, (m || 0) * FPS]), t);
// Smooth 1D value noise in [-1, 1] (cosine-interpolated hashed lattice), for a handheld tremble.
export function noise1(x, seed = 0) {
  const h = (i) => { let n = Math.imul((i | 0) ^ Math.imul(seed + 1, 0x9e3779b1), 0x85ebca6b) >>> 0; n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35) >>> 0; n ^= n >>> 16; return n / 4294967296 * 2 - 1; };
  const i = Math.floor(x), f = x - i, u = (1 - Math.cos(Math.PI * f)) / 2;
  return h(i) * (1 - u) + h(i + 1) * u;
}

// ------------------------------------------------------------------------------------------------ render
// s0110-stage.js bake -> ep02v2-s0813.js shotBake (aperture 0.0004, maxblur 0.008, bloom 0.3/0.5/0.92, grain 0.05,
// vignette 0.45) for a moving shot. setState(tt) poses everything for time tt (pure); subs(t) is the sub-frame count of
// the output frame at local t (1 on holds); focus() returns the world point to focus on (read after setState).
export function g3Bake(renderer, scene, camera, W, H, { focus = null, aperture = 0.0004, maxblur = 0.008, exposure = 1.2,
  bloom = { strength: 0.3, radius: 0.5, threshold: 0.92 }, post = { grain: 0.05, vignette: 0.45 }, setState = () => {}, subs = () => 1 } = {}) {
  const fp = () => (typeof focus === 'function' ? focus() : focus);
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
/** Sub-frames per local frame from ranges [[fromFrame, toFrame, n], ...] (inclusive), else def. */
export const subsF = (ranges, def = 1) => (t) => { const f = Math.round(t * FPS + 1e-6); for (const [a, b, n] of ranges) if (f >= a && f <= b) return n; return def; };

// ------------------------------------------------------------------------------------------------ fix 4 proof
function hull2(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
function segD(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function polyGap(A, B) {
  for (const p of A) if (inPoly(p, B)) return 0; for (const p of B) if (inPoly(p, A)) return 0;
  let m = Infinity;
  for (const p of A) for (let i = 0; i < B.length; i++) m = Math.min(m, segD(p, B[i], B[(i + 1) % B.length]));
  for (const p of B) for (let i = 0; i < A.length; i++) m = Math.min(m, segD(p, A[i], A[(i + 1) % A.length]));
  return m;
}
/** What lies behind the monster's head in this lens: a ring 14 px (at 1080) outside the head cylinder's on-screen outline,
 * n rays, each classified by the first thing it hits ('guest' = its own blazer/arms, 'miloRoom' = the dark bedroom through
 * the doorway, 'miloDoor' = the door leaf / casing, 'fridge', 'set' = anything else); plus fridgePx: the on-screen gap
 * (px at 1080) from the head's outline to the fridge's outline (0 = touching / overlapping), and ring = the ring's screen
 * points (1080 px) for an image check. */
export function headBackdrop(camera, W, H, scene, guest, apt, { off = 14, n = 72 } = {}) {
  scene.updateMatrixWorld(true);
  const rg = guest.userData.rig, ud = apt.userData, tag = new Map();
  const mark = (root, name) => root && root.traverse((o) => { if (o.isMesh && !tag.has(o)) tag.set(o, name); });
  mark(rg.head, 'HEAD'); mark(ud.fridge, 'fridge'); mark(ud.rooms && ud.rooms.milo, 'miloRoom'); mark(ud.doors && ud.doors.milo && ud.doors.milo.group, 'miloDoor'); mark(guest, 'guest');
  const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const meshes = []; scene.traverse((o) => { if (o.isMesh && vis(o) && tag.get(o) !== 'HEAD' && !(o.material && o.material.transparent && o.material.opacity < 0.05)) meshes.push(o); });
  let main = null, best = 0;
  rg.head.traverse((o) => { if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(V()); const v = s.x * s.y * s.z; if (v > best) { best = v; main = o; } });
  const k = 1080 / W;
  const pj = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W * k, (1 - q.y) / 2 * H * k]; };
  const pa = main.geometry.attributes.position, pts = [];
  for (let i = 0; i < pa.count; i++) pts.push(pj(V().fromBufferAttribute(pa, i).applyMatrix4(main.matrixWorld)));
  const h = hull2(pts);
  const cx = h.reduce((a, p) => a + p[0], 0) / h.length, cy = h.reduce((a, p) => a + p[1], 0) / h.length;
  let per = 0; const seg = h.map((p, i) => { const q = h[(i + 1) % h.length]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); per += L; return [p, q, L]; });
  const ray = new THREE.Raycaster(), out = {}, ring = [];
  for (let i = 0; i < n; i++) {
    let d = per * i / n, j = 0; while (d > seg[j][2] && j < seg.length - 1) { d -= seg[j][2]; j++; }
    const [p, q, L] = seg[j]; const x = p[0] + (q[0] - p[0]) * d / L, y = p[1] + (q[1] - p[1]) * d / L;
    const ux = x - cx, uy = y - cy, ul = Math.hypot(ux, uy) || 1; const sx = x + ux / ul * off, sy = y + uy / ul * off;
    ring.push([Math.round(sx), Math.round(sy)]);
    ray.setFromCamera(new THREE.Vector2(sx / 1080 * 2 - 1, 1 - sy / (H * k) * 2), camera);
    const hit = ray.intersectObjects(meshes, false)[0];
    const name = hit ? (tag.get(hit.object) || 'set') : 'none';
    out[name] = (out[name] || 0) + 1;
  }
  let fridgePx = null;
  if (ud.fridge) {
    const fb = new THREE.Box3().setFromObject(ud.fridge), fc = [];
    for (const x of [fb.min.x, fb.max.x]) for (const y of [fb.min.y, fb.max.y]) for (const z of [fb.min.z, fb.max.z]) fc.push(pj(V(x, y, z)));
    fridgePx = +polyGap(h, hull2(fc)).toFixed(1);
  }
  return { ring: out, n, fridgePx, headPx: [Math.round(cx), Math.round(cy)], ringPts: ring };
}

// ------------------------------------------------------------------------------------------------ S09a: the limbo
// Brody (makeBrodyP3, one-piece block legs on hip pivots, the body group pivoting at the floor) limbos backward out from
// under its frozen arm (fix 1 blocking): he leans back from the hips with his shins tipped forward (a limbo), slides back
// along the floor on his sandals ('slides out', as the script says: both soles stay on the floor, no step), turns his
// front toward the lens as he goes (his grin to the lens at 3/4 by the end), comes up with an overshoot and settles, then
// squints up at it ('Bro.'), looks it up and down ("jacket's") and back up. Pure: limboBrody(brody, P, t) poses him for
// local time t from the plan P (frames, positions, angles; see S09.js LIMBO).
export function limboBrody(brody, P, t) {
  const r = brody.userData.rig, f = t * FPS;
  const lean = P.lean(t), knee = P.kneeK * Math.max(0, lean);
  const u = P.slide(t);
  const pos = P.from.clone().lerp(P.to, u);
  const yaw = P.yaw(t);
  brody.position.set(pos.x, 0, pos.z); brody.rotation.set(0, yaw, 0);
  // the limbo: body back by `lean` about the floor pivot, legs net-tipped forward by `knee`, feet on the root
  r.body.rotation.set(-lean, 0, P.hipRoll(t));
  r.legL.rotation.set(lean - knee, 0, 0); r.legR.rotation.set(lean - knee, 0, 0);
  r.body.position.set(0, 2 * Math.cos(knee) - 2 * Math.cos(lean), 2 * Math.sin(lean) - 2 * Math.sin(knee));
  // arms: [x, z] per side (x < 0 forward, > 0 back; z opens the arm out from the body)
  const [ax, az] = P.arms(t);
  r.armR.rotation.set(ax, 0, -az); r.armL.rotation.set(ax, 0, az);
  // head: tipped back (look), turned (headYaw, toward the monster), a sassy roll; the squint's chin jut is a forward nod
  r.head.rotation.set(-P.look(t), P.headYaw(t), P.headRoll(t));
  // idle breathing once he is up (0 before `breathFrom`): a body bob and a head nod
  if (f > P.breathFrom) {
    const w = 2 * Math.PI / P.breathRate, d = t - P.breathFrom / FPS, a = smooth(d / 0.6);
    r.body.position.y += 0.022 * a * Math.sin(w * d);
    r.head.rotation.x += 0.018 * a * Math.sin(w * d + 0.6);
  }
  brody.updateMatrixWorld(true);
  return { lean, knee, u, yaw };
}

// The minimum distance (world units) between two figures' meshes, as oriented-box surface samples (for the no-touch check
// on every frame). A coarse grid cull; returns Infinity when nothing is within ~1.2.
export function surfacePts(root, step = 0.18) {
  const out = []; root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox, mn = b.min, sz = b.getSize(V());
    const nn = (d) => Math.max(1, Math.ceil(d / step)); const nx = nn(sz.x), ny = nn(sz.y), nz = nn(sz.z);
    const push = (x, y, z) => out.push(V(x, y, z).applyMatrix4(o.matrixWorld));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = mn.x + sz.x * i / nx, y = mn.y + sz.y * j / ny; push(x, y, mn.z); push(x, y, mn.z + sz.z); }
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const x = mn.x + sz.x * i / nx, z = mn.z + sz.z * k / nz; push(x, mn.y, z); push(x, mn.y + sz.y, z); }
    for (let j = 0; j <= ny; j++) for (let k = 0; k <= nz; k++) { const y = mn.y + sz.y * j / ny, z = mn.z + sz.z * k / nz; push(mn.x, y, z); push(mn.x + sz.x, y, z); }
  });
  return out;
}
export function minDist(A, B) {
  const key = (x, y, z) => `${x},${y},${z}`, g = new Map();
  for (const p of B) { const k = key(Math.floor(p.x / 0.6), Math.floor(p.y / 0.6), Math.floor(p.z / 0.6)); if (!g.has(k)) g.set(k, []); g.get(k).push(p); }
  let m = Infinity;
  for (const a of A) { const cx = Math.floor(a.x / 0.6), cy = Math.floor(a.y / 0.6), cz = Math.floor(a.z / 0.6);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const c = g.get(key(cx + i, cy + j, cz + k)); if (c) for (const b of c) { const d = a.distanceTo(b); if (d < m) m = d; } } }
  return m;
}
