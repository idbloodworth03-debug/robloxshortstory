// Part 4 ("Never Dark") step 3: shared staging and checks for the apartment and corridor setups S01-S07 (scenes/ep04/
// S01.js .. S07.js). Local three.js storyboard mockups only (not AI output, not final frames). READ-ONLY use of
// lib/ep04-set.js, lib/ep03-set.js, lib/figures.js, scenes/ep03/S11-S20-lib.js: nothing they build is changed here.
//
//   silGapP4(camera, guest, figs, { W, H })  Part 3's silhouette-gap probe (ep03/src/qa_probes/silgap.mjs), the same
//                                            math in the shot itself: every visible mesh of the monster and of each boy
//                                            becomes its projected convex hull; the smallest 2D distance between the
//                                            monster's hulls and a boy's hulls, in px at 1080 x 1920 (negative = the
//                                            silhouettes overlap) and at phone size (360 x 640: / 3).
//   contact3dP4(guest, fig)                  Part 3's 3D contact probe (ep03/src/qa_probes/contact3d.mjs): every mesh as an
//                                            oriented box, the largest separating-axis gap per pair; the smallest pair
//                                            (world units; <= 0 the boxes overlap, then the deepest vertex inside).
//   pxP4(camera, pts)                        pixel positions at 1080 x 1920.
//   layoutP4(px, keys)                       VIDEO_RULES F1: the caption band (y 1150-1270), the top overlays (y < 330),
//                                            the side UI columns (x < 60, x > 960).
//   holdFlashlight(fig, fl, { bulb, dir }) the flashlight placed with its bulb at `bulb`, pointing along `dir`.
//   aimArmTo(fig, arm, p)                    a toy arm (pivot at the shoulder) aimed so the hand's centre goes toward p;
//                                            returns the miss (world units, > 0 = short of p).
//   flareOverlay(camera, W, H, bulb, k)      Part 3's S20 lens flare (halo, streak, ghost) at the bulb's screen point,
//                                            drawn in the 2D overlay pass; k scales it, warm tints it (B05: yellowed).
//   miloRaised(milo, { lift })               B03-B05: Milo up on his toes, both arms up, holding the flashlight over his head.
//   navyLift(scene, guest, camera, { k })    a small cool area light from the lens side onto its sleeve: the navy reads.
import * as THREE from 'three';
import { V } from './ep03-set.js';

export const P = (p, k, d) => (p[k] !== undefined ? p[k] : d);
export const v3 = (a) => (Array.isArray(a) ? V(...a) : a.clone());
export const r2 = (v) => (v && v.isVector3 ? v.toArray().map((x) => +x.toFixed(2)) : v);
export const r3 = (v) => (v && v.isVector3 ? v.toArray().map((x) => +x.toFixed(3)) : v);
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

// ---------------------------------------------------------------------------------------------------- the silhouette gap
function hull(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
const _v = new THREE.Vector3();
function meshHull(m, cam, W, H) {
  const pos = m.geometry && m.geometry.attributes.position; if (!pos) return null;
  const step = Math.max(1, Math.floor(pos.count / 400)); const pts = [];
  for (let i = 0; i < pos.count; i += step) {
    _v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
    const q = _v.project(cam); if (q.z < -1 || q.z > 1) continue;
    pts.push([(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]);
  }
  if (pts.length < 3) return null;
  const h = hull(pts); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of h) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  return { h, bb: [x0, y0, x1, y1] };
}
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function polyDist(A, B) {
  let best = -Infinity;
  for (const Pp of [A, B]) for (let i = 0; i < Pp.length; i++) {
    const a = Pp[i], b = Pp[(i + 1) % Pp.length]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny); if (!l) continue; nx /= l; ny /= l;
    let amin = 1e9, amax = -1e9, bmin = 1e9, bmax = -1e9;
    for (const p of A) { const d = p[0] * nx + p[1] * ny; amin = Math.min(amin, d); amax = Math.max(amax, d); }
    for (const p of B) { const d = p[0] * nx + p[1] * ny; bmin = Math.min(bmin, d); bmax = Math.max(bmax, d); }
    best = Math.max(best, Math.max(bmin - amax, amin - bmax));
  }
  if (best < 0) return best;
  let d = Infinity;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) d = Math.min(d, segDist(A[i], B[j], B[(j + 1) % B.length]), segDist(B[j], A[i], A[(i + 1) % A.length]));
  return d;
}
function partOf(o, root) {
  const r = root.userData.rig || {}; const names = new Map();
  for (const [k, v] of Object.entries(r)) if (v && v.isObject3D && k !== 'root' && k !== 'body') names.set(v, k);
  for (const [k, v] of Object.entries(r)) if (Array.isArray(v)) v.forEach((x, i) => { if (x && x.isObject3D) names.set(x, k + i); else if (Array.isArray(x)) x.forEach((y) => y && y.isObject3D && names.set(y, k + i)); });
  for (let q = o; q && q !== root; q = q.parent) if (names.has(q)) return names.get(q);
  return 'body';
}
// clip a convex polygon to the frame (Sutherland-Hodgman): only what is on screen can touch on screen
function clipToFrame(poly, W, H) {
  let out = poly;
  for (const [ax, lim, keepGreater] of [[0, 0, true], [0, W, false], [1, 0, true], [1, H, false]]) {
    const inp = out; out = []; if (!inp.length) break;
    const inside = (p) => (keepGreater ? p[ax] >= lim : p[ax] <= lim);
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length], ia = inside(a), ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) { const t = (lim - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
    }
  }
  return out;
}
function hullsOf(root, cam, W, H) {
  const out = [];
  root.traverse((m) => { if (!m.isMesh || !shown(m) || (m.material && m.material.visible === false)) return; if (m.material && m.material.transparent && m.material.opacity < 0.05) return;
    const h = meshHull(m, cam, W, H); if (!h) return;
    const c = clipToFrame(h.h, W, H); if (c.length < 3) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of c) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    out.push({ h: c, bb: [x0, y0, x1, y1], part: partOf(m, root) }); });
  return out;
}
export function silGapP4(camera, guest, figs, { W = 1080, H = 1920 } = {}) {
  guest.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const G = hullsOf(guest, camera, W, H), out = {};
  for (const fig of figs) {
    if (!fig || !shown(fig)) continue;
    fig.updateMatrixWorld(true);
    const B = hullsOf(fig, camera, W, H); let best = { d: Infinity };
    for (const g of G) for (const b of B) {
      const dx = Math.max(0, g.bb[0] - b.bb[2], b.bb[0] - g.bb[2]), dy = Math.max(0, g.bb[1] - b.bb[3], b.bb[1] - g.bb[3]);
      if (Math.hypot(dx, dy) >= best.d) continue;
      const d = polyDist(g.h, b.h); if (d < best.d) best = { d, g: g.part, b: b.part };
    }
    out[fig.name] = { px1080: +best.d.toFixed(1), phonePx: +(best.d * 360 / W).toFixed(1), g: best.g, b: best.b, ok20: best.d * 360 / W >= 20 };
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------- the 3D contact
function obb(m) {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  const b = m.geometry.boundingBox, e = m.matrixWorld;
  const c = b.getCenter(new THREE.Vector3()).applyMatrix4(e);
  const ax = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; e.extractBasis(ax[0], ax[1], ax[2]);
  const size = b.getSize(new THREE.Vector3());
  const h = [size.x / 2 * ax[0].length(), size.y / 2 * ax[1].length(), size.z / 2 * ax[2].length()];
  ax.forEach((a) => a.normalize());
  return { c, ax, h };
}
function sep(A, B) {
  const axes = [...A.ax, ...B.ax];
  for (const a of A.ax) for (const b of B.ax) { const x = new THREE.Vector3().crossVectors(a, b); if (x.lengthSq() > 1e-10) axes.push(x.normalize()); }
  const d = new THREE.Vector3().subVectors(B.c, A.c); let best = -Infinity;
  for (const L of axes) {
    const ra = A.h[0] * Math.abs(A.ax[0].dot(L)) + A.h[1] * Math.abs(A.ax[1].dot(L)) + A.h[2] * Math.abs(A.ax[2].dot(L));
    const rb = B.h[0] * Math.abs(B.ax[0].dot(L)) + B.h[1] * Math.abs(B.ax[1].dot(L)) + B.h[2] * Math.abs(B.ax[2].dot(L));
    best = Math.max(best, Math.abs(d.dot(L)) - ra - rb);
  }
  return best;
}
function boxesOf(root) {
  const out = []; root.updateMatrixWorld(true);
  root.traverse((m) => { if (!m.isMesh || !shown(m) || m.name === 'FACE' || !m.geometry || !m.geometry.attributes.position) return;
    if (m.material && m.material.transparent && m.material.opacity < 0.05) return; out.push({ o: obb(m), part: partOf(m, root) }); });
  return out;
}
export function contact3dP4(guest, fig) {
  const G = boxesOf(guest), B = boxesOf(fig); let best = { d: Infinity };
  for (const g of G) for (const b of B) { if (g.o.c.distanceTo(b.o.c) > Math.max(best.d, 0) + 20) continue; const s = sep(g.o, b.o); if (s < best.d) best = { d: s, g: g.part, b: b.part }; }
  return { d: +best.d.toFixed(3), g: best.g, b: best.b, touching: best.d <= 0 };
}

// ---------------------------------------------------------------------------------------------------- the threshold
// Part 3's feet probe (ep03/src/qa_probes/feet.mjs): its soles (leg vertices under y 0.2) along the doorway's normal
// (w: the wall is w -0.35..0, the casings stand proud to +0.29). On the threshold = every sole point at w <= 0.29.
export function feetP4(guest, D) {
  guest.updateMatrixWorld(true); const r = guest.userData.rig; let mx = -1e9, mn = 1e9;
  for (const leg of [r.legL, r.legR]) leg.traverse((m) => { if (!m.isMesh) return; const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) { _v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); if (_v.y >= 0.2) continue;
      const w = _v.clone().sub(D.O).dot(D.n); mx = Math.max(mx, w); mn = Math.min(mn, w); } });
  return { soleW: [+mn.toFixed(3), +mx.toFixed(3)], onThreshold: mx <= 0.29 };
}

// ---------------------------------------------------------------------------------------------------- the colour lock check
// Points on its surface for the colour-lock measure (the review targets: head saturation <= 0.35, blazer hue 215-240):
// the head's side above the peephole, the blazer's chest, the reaching sleeve's middle. px via pxP4; sampled on the PNG.
export function guestColourPts(guest) {
  const r = guest.userData.rig; guest.updateMatrixWorld(true);
  return { gHead: r.head.localToWorld(V(0.35, 0.95, 0.55)), gBlazer: r.body.localToWorld(V(0.7, 3.6, 0.5)), gSleeve: r.armL.localToWorld(V(0, -1.2, 0.4)) };
}

// ---------------------------------------------------------------------------------------------------- layout
export function pxP4(camera, pts) {
  camera.updateMatrixWorld(true); const out = {};
  for (const [k, v] of Object.entries(pts)) { if (!v) continue; const p = v.clone().project(camera); out[k] = [Math.round((p.x + 1) / 2 * 1080), Math.round((1 - p.y) / 2 * 1920)]; }
  return out;
}
export function layoutP4(px, keys) {
  const bad = [];
  for (const k of keys) { const p = px[k]; if (!p) continue;
    if (p[1] >= 1140 && p[1] <= 1280) bad.push(`${k} in the caption band (y ${p[1]})`);
    if (p[1] < 330) bad.push(`${k} under the top overlays (y ${p[1]})`);
    if (p[0] < 60 || p[0] > 960) bad.push(`${k} near the side UI (x ${p[0]})`);
    if (p[1] > 1420) bad.push(`${k} below the safe zone (y ${p[1]})`); }
  return bad;
}

// ---------------------------------------------------------------------------------------------------- props + limbs
export function holdFlashlight(fl, { bulb, dir }) {
  const d = dir.clone().normalize();
  fl.quaternion.setFromUnitVectors(V(0, 0, 1), d);
  fl.position.copy(bulb).addScaledVector(d, -0.93);
  fl.updateMatrixWorld(true);
  return fl;
}
const _DOWN = V(0, -1, 0);
// the hand's centre sits `len` down the limb from its pivot (figures.js: arm 1.72 + the 0.38 hand: centre ~1.91)
export function aimArmTo(fig, arm, p, { len = 1.91, twist = 0 } = {}) {
  arm.parent.updateWorldMatrix(true, false);
  const t = p.clone().applyMatrix4(arm.parent.matrixWorld.clone().invert()).sub(arm.position).normalize();
  arm.quaternion.setFromUnitVectors(_DOWN, t);
  if (twist) arm.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), twist));
  fig.updateMatrixWorld(true);
  const sh = arm.getWorldPosition(V(0, 0, 0)), s = fig.scale.y;
  return { miss: +(sh.distanceTo(p) - len * s).toFixed(3), hand: arm.localToWorld(V(0, -len, 0)) };
}
// a toy figure's head (yaw, then pitch, in its body frame) toward the world point p
export function lookAtP4(fig, p, { maxYaw = 1.2, maxPitch = 0.8 } = {}) {
  const r = fig.userData.rig; fig.updateMatrixWorld(true);
  const hc = r.head.getWorldPosition(V(0, 0, 0));
  const q = r.body.getWorldQuaternion(new THREE.Quaternion()).invert();
  const l = p.clone().sub(hc).applyQuaternion(q);
  const yaw = THREE.MathUtils.clamp(Math.atan2(l.x, l.z), -maxYaw, maxYaw), pitch = THREE.MathUtils.clamp(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -maxPitch, maxPitch);
  r.head.rotation.set(pitch, yaw, 0, 'YXZ'); fig.updateMatrixWorld(true);
  return { yaw: +yaw.toFixed(3), pitch: +pitch.toFixed(3) };
}

// ---------------------------------------------------------------------------------------------------- the flare
// Part 3's S20 overlay flare (soft halo, a faint horizontal streak, a small ghost), at the bulb's screen point. k scales
// it; warm 0..1 pushes it from the fresh warm white toward the yellowed, dimmer B05 bulb.
export function flareOverlay(camera, W, H, bulb, k = 1, { warm = 0 } = {}) {
  const q = bulb.clone().project(camera), fx = (q.x + 1) / 2 * W, fy = (1 - q.y) / 2 * H, s = W / 1080;
  const mix = (a, b) => a.map((x, i) => Math.round(x + (b[i] - x) * warm));
  const core = mix([255, 214, 150], [255, 186, 92]), mid = mix([255, 170, 90], [235, 132, 40]), st = mix([255, 200, 130], [250, 170, 80]);
  return (g) => {
    if (k <= 0) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    const R = 260 * s * (0.75 + 0.25 * k);
    let r = g.createRadialGradient(fx, fy, 0, fx, fy, R);
    r.addColorStop(0, `rgba(${core},${0.55 * k})`); r.addColorStop(0.18, `rgba(${mid},${0.22 * k})`); r.addColorStop(1, `rgba(${mid},0)`);
    g.fillStyle = r; g.beginPath(); g.arc(fx, fy, R, 0, Math.PI * 2); g.fill();
    const L = 520 * s * (0.6 + 0.4 * k), sg = g.createLinearGradient(fx - L, fy, fx + L, fy);
    sg.addColorStop(0, `rgba(${mid},0)`); sg.addColorStop(0.5, `rgba(${st},${0.22 * k})`); sg.addColorStop(1, `rgba(${mid},0)`);
    g.fillStyle = sg; g.fillRect(fx - L, fy - 3 * s, 2 * L, 6 * s);
    const gx = W - fx * 0.85 + W * 0.075, gy = H - fy * 0.85 + H * 0.075;
    r = g.createRadialGradient(gx, gy, 0, gx, gy, 46 * s); r.addColorStop(0, `rgba(${st},${0.08 * k})`); r.addColorStop(1, `rgba(${st},0)`);
    g.fillStyle = r; g.beginPath(); g.arc(gx, gy, 46 * s, 0, Math.PI * 2); g.fill();
    g.restore();
  };
}

// ---------------------------------------------------------------------------------------------------- Milo, raised
// Up on his toes (the whole figure lifted `lift`, his feet are never in these frames), both arms up: his LEFT hand
// under the barrel's middle (arm nearly straight up), his RIGHT hand under the tail end (the arm angled in across his
// head). The flashlight is placed by the caller (holdFlashlight); this aims the arms at its two grips.
export function miloRaised(milo, fl, { lift = 0.28, gripMid = -0.12, gripTail = -0.55, under = 0.2 } = {}) {
  const r = milo.userData.rig;
  milo.position.y += lift; milo.updateMatrixWorld(true);
  const gm = fl.localToWorld(V(0, -under, gripMid)), gt = fl.localToWorld(V(0, -under, gripTail));
  const a = aimArmTo(milo, r.armL, gm), b = aimArmTo(milo, r.armR, gt);
  return { left: a, right: b, gripMid: gm, gripTail: gt };
}

// navyLift(scene, guest, camera, { k, part, dist, size }): its blazer's camera-side faces are away from the beam in
// some lenses (S02's close sees the unlit side of its reaching sleeve: a warm brown-black block). A small cool area
// light next to the lens, aimed at that part, lets the navy read (bible: the blazer reads navy, never black). Small and
// close, so its solid-angle fall-off keeps it off the wall behind (the shadow edges stay the beam's). No shadows.
export function navyLift(scene, guest, camera, { k = 1, part = 'armL', dist = 1.6, size = 1.1, color = 0x7d93d6 } = {}) {
  const r = guest.userData.rig; guest.updateMatrixWorld(true);
  const a = (part === 'armL' ? r.armL : part === 'armR' ? r.armR : r.body).getWorldPosition(V(0, 0, 0));
  const b = part === 'armL' ? r.wristL.getWorldPosition(V(0, 0, 0)) : part === 'armR' ? r.wristR.getWorldPosition(V(0, 0, 0)) : r.neck.getWorldPosition(V(0, 0, 0));
  const at = a.clone().lerp(b, 0.5);
  const l = new THREE.RectAreaLight(color, 4 * k, size, size);
  l.position.copy(at.clone().add(camera.position.clone().sub(at).normalize().multiplyScalar(dist))); l.lookAt(at); l.name = 'P4_NAVY_LIFT';
  scene.add(l);
  return l;
}
