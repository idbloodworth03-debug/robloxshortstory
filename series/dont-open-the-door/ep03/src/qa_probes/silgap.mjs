// On-screen silhouette gap probe (Part 3 step 4 fix phase; the creator's no-touch measure, >= 20 px). Builds a timeline segment's scene in node (DOM stubbed, no rendering),
// calls update(t) at the given local frames, catches every 3D render call (each motion-blur sub-frame) and measures, at
// 1080x1920, the 2D distance between the projected convex hulls of every visible mesh of the monster (GUEST_P3) and of
// each boy (BRODY / MILO). Negative = the silhouettes overlap (depth -> the penetration along the best separating axis).
//   node silgap.mjs SEG lf0,lf1,..|all [params-json]
import './stub.mjs';
import fs from 'node:fs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const W = 1080, H = 1920;
const PAIR_MAX = +(process.env.PAIR_MAX || 60);

const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function hull(pts) {   // monotone chain
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
const _v = new THREE.Vector3();
function meshHull(m, cam) {
  const pos = m.geometry.attributes.position; if (!pos) return null;
  const step = Math.max(1, Math.floor(pos.count / 400));
  const pts = [];
  for (let i = 0; i < pos.count; i += step) {
    _v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
    const q = _v.project(cam);
    if (q.z < -1 || q.z > 1) continue;
    pts.push([(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]);
  }
  if (pts.length < 3) return null;
  const h = hull(pts);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of h) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  return { h, bb: [x0, y0, x1, y1] };
}
function segDist(p, q, a, b) {   // distance point p to segment ab
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function polyDist(A, B) {
  // SAT: max over axes of the separation (negative = overlap depth)
  let best = -Infinity;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny); if (!l) continue; nx /= l; ny /= l;
    let amin = 1e9, amax = -1e9, bmin = 1e9, bmax = -1e9;
    for (const p of A) { const d = p[0] * nx + p[1] * ny; amin = Math.min(amin, d); amax = Math.max(amax, d); }
    for (const p of B) { const d = p[0] * nx + p[1] * ny; bmin = Math.min(bmin, d); bmax = Math.max(bmax, d); }
    const sep = Math.max(bmin - amax, amin - bmax); if (sep > best) best = sep;
  }
  if (best < 0) return best;
  let d = Infinity;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
    d = Math.min(d, segDist(A[i], null, B[j], B[(j + 1) % B.length]), segDist(B[j], null, A[i], A[(i + 1) % A.length]));
  }
  return d;
}
function partOf(o, root) {
  const r = root.userData.rig || {}; const names = new Map();
  for (const [k, v] of Object.entries(r)) if (v && v.isObject3D && k !== 'root' && k !== 'body') names.set(v, k);
  for (const [k, v] of Object.entries(r)) if (Array.isArray(v)) v.forEach((x, i) => { if (x && x.isObject3D) names.set(x, k + i); else if (Array.isArray(x)) x.forEach((y, j) => y && y.isObject3D && names.set(y, k + i)); });
  for (let q = o; q && q !== root; q = q.parent) if (names.has(q)) return names.get(q);
  return 'body';
}
export function figures(scene) {
  const F = {};
  scene.traverse((o) => { if (['GUEST_P3', 'BRODY', 'MILO'].includes(o.name) && shown(o)) (F[o.name] = F[o.name] || []).push(o); });
  return F;
}
export function measure(scene, cam, { only = null } = {}) {
  scene.updateMatrixWorld(true); cam.updateMatrixWorld(true);
  const F = figures(scene);
  const hulls = {};
  for (const [name, roots] of Object.entries(F)) for (const root of roots) {
    root.traverse((m) => { if (!m.isMesh || !shown(m) || (m.material && m.material.visible === false)) return; if (m.material && m.material.transparent && m.material.opacity < 0.05) return;
      const h = meshHull(m, cam); if (!h) return; h.part = partOf(m, root); (hulls[name] = hulls[name] || []).push(h); });
  }
  const out = {};
  const G = hulls.GUEST_P3 || [];
  for (const boy of ['BRODY', 'MILO']) {
    const Bh = hulls[boy]; if (!Bh || !G.length) continue;
    let best = { d: Infinity }; const pairs = {};
    for (const g of G) for (const b of Bh) {
      if (only && !only(g.part, b.part)) continue;
      const dx = Math.max(0, g.bb[0] - b.bb[2], b.bb[0] - g.bb[2]), dy = Math.max(0, g.bb[1] - b.bb[3], b.bb[1] - g.bb[3]);
      if (Math.hypot(dx, dy) >= Math.max(best.d, PAIR_MAX)) continue;
      const d = polyDist(g.h, b.h); if (d < best.d) best = { d, g: g.part, b: b.part };
      const k = g.part + '/' + b.part; if (d < PAIR_MAX && (!(k in pairs) || d < pairs[k])) pairs[k] = +d.toFixed(1);
    }
    out[boy] = { d: +best.d.toFixed(1), g: best.g, b: best.b, pairs };
  }
  return out;
}
// ---------------------------------------------------------------------------------------------------- runner
let caps = [];
const noop = () => {};
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}),
  render(scene, cam) { if (!cam || !cam.isPerspectiveCamera || !scene) return; caps.push(measure(scene, cam)); } };
export const rendererStub = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });

export async function run(segId, lfs, extra = {}) {
  const s = tl.segments.find((x) => x.id === segId);
  const params = { segment: s.id, dur: s.dur, fps: 30, ...extra };
  if (s.seg) params.seg = s.seg;
  const mod = await import(SB + '/' + s.scene + '?' + Date.now());
  const job = await mod.default({ THREE, W, H, params, renderer: rendererStub });
  const frames = lfs === 'all' ? [...Array(s.frames).keys()] : lfs;
  const rows = [];
  for (const lf of frames) {
    caps = [];
    job.update(lf / 30, { dur: s.dur, fps: 30, frame: lf, job, renderer: rendererStub, params });
    if (!caps.length) caps.push(measure(job.scene, job.camera));
    const row = { lf, f: s.frame0 + lf };
    for (const boy of ['BRODY', 'MILO']) { const ds = caps.map((c) => c[boy]).filter(Boolean); if (ds.length) { const m = ds.reduce((a, b) => (b.d < a.d ? b : a)); const pairs = {}; for (const c of ds) for (const [k, v] of Object.entries(c.pairs)) pairs[k] = Math.min(pairs[k] ?? Infinity, v); row[boy] = { ...m, pairs }; } }
    rows.push(row);
  }
  return rows;
}
if (process.argv[1] && process.argv[1].endsWith('silgap.mjs') && process.argv[2]) {
  const seg = process.argv[2];
  const lfs = process.argv[3] === 'all' || !process.argv[3] ? 'all' : process.argv[3].split(',').map(Number);
  const extra = process.argv[4] ? JSON.parse(process.argv[4]) : {};
  const rows = await run(seg, lfs, extra);
  for (const r of rows) console.log(r.lf, r.f, r.BRODY ? `B ${r.BRODY.d} ${JSON.stringify(r.BRODY.pairs)}` : '', r.MILO ? `M ${r.MILO.d} ${JSON.stringify(r.MILO.pairs)}` : '');
}
