// Part 2 step 4 review fixes for S14a-c / S16a-b / S17 (group g3b). Own file, additive only: it imports three.js
// read-only and changes nothing any other file builds, so Part 1 and the other Part 2 scenes render identically.
//  - silGap(camera, W, H, A, B): the SCREEN-SPACE clearance (px) between the silhouettes of two objects (each mesh's
//    projected vertex hull, convex for the toy blocks), by separating axes. > 0: a sliver of background shows between
//    them at least that wide; <= 0: they overlap on screen by that much (C2: two characters must never read as
//    touching). Also returns the depth gap (camera space) at the closest pair, so an overlap that is plainly one in
//    front of the other can be told from a touch.
//  - S15_END: Brody's pose on S15's last frame (its comic hold, f44-f48), copied from S15.js's motion() at t = f44, so
//    S14b can start in it (the cut S15 -> S14b has continuous audio).
import * as THREE from 'three';

export const S15_END = {
  lean: -0.04, yaw: 0.0,                  // seat()
  up: [0.1, 0, -0.14],                    // upperPivot: forward 0.1, sideways 0.14 toward his LEFT (Milo)
  head: [0.0625, 0.1, 0.0899],            // 0.04 + 0.09 * dip(0.25), hy * lin, -0.05 * lin + 0.14 * tilt
  mouth: [0.65, 2.45, 1.5], twist: -0.6,  // the cupped LEFT hand target in the upper body's frame, and its twist
};

const _v = new THREE.Vector3();
function hulls(obj, camera, W, H) {
  const out = [];
  obj.updateMatrixWorld(true);
  obj.traverse((m) => {
    if (!m.isMesh || !m.visible || !m.geometry?.attributes?.position) return;
    const pos = m.geometry.attributes.position, pts = [];
    let zc = 0;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      const d = _v.clone().applyMatrix4(camera.matrixWorldInverse).z;
      _v.project(camera);
      pts.push([(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H]); zc += d;
    }
    out.push({ name: m.name || m.parent?.name || m.geometry.type, hull: convexHull(pts), depth: -zc / pos.count });
  });
  return out;
}
function convexHull(p) {
  const s = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of s) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = s.length - 1; i >= 0; i--) { const q = s[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
// separating-axis value of two convex polygons: > 0 = separated by at least that much, <= 0 = overlap (min penetration)
function sat(a, b) {
  let best = -Infinity;
  for (const [P, Q] of [[a, b], [b, a]]) {
    for (let i = 0; i < P.length; i++) {
      const p0 = P[i], p1 = P[(i + 1) % P.length];
      let nx = p1[1] - p0[1], ny = p0[0] - p1[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const q of P) { const d = q[0] * nx + q[1] * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
      for (const q of Q) { const d = q[0] * nx + q[1] * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      best = Math.max(best, Math.max(b0 - a1, a0 - b1));
    }
  }
  return best;
}
export function silBoxes(camera, W, H, A) { // debug: each mesh's projected bbox [x0, y0, x1, y1] and mean depth
  return hulls(A, camera, W, H).map((h) => [h.name, ...[Math.min(...h.hull.map((q) => q[0])), Math.min(...h.hull.map((q) => q[1])), Math.max(...h.hull.map((q) => q[0])), Math.max(...h.hull.map((q) => q[1]))].map((v) => Math.round(v)), +h.depth.toFixed(2)]);
}
export function silGap(camera, W, H, A, B) {
  camera.updateMatrixWorld(true);
  const ha = hulls(A, camera, W, H), hb = hulls(B, camera, W, H);
  let best = { px: Infinity, a: '', b: '', dz: 0 };
  for (const x of ha) for (const y of hb) {
    if (x.hull.length < 3 || y.hull.length < 3) continue;
    const g = sat(x.hull, y.hull);
    if (g < best.px) best = { px: g, a: x.name, b: y.name, dz: y.depth - x.depth, da: x.depth, db: y.depth };
  }
  return best;
}
