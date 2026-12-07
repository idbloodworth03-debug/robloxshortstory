// Part 4 step 3: Part 3's 3D contact probe (ep03/src/qa_probes/contact3d.mjs), run on a storyboard still (local, no
// rendering, not AI). The math below is Part 3's, copied unchanged: every visible mesh of the monster (GUEST_P3) and of
// each boy (BRODY, MILO) becomes an oriented box (its geometry's bounding box through its world matrix); for every
// monster/boy mesh pair the separating-axis test (15 axes) gives the largest separation along any axis: > 0 = the two
// boxes do not touch and are at least that far apart (world units; a figure's head is 1.15 tall); <= 0 = the boxes
// overlap: then each mesh's vertices are tested against the other's box: 'pen' = the deepest vertex inside.
// 'touching' = a penetration deeper than 0.005. The runner builds the scene module with the params, renderer stubbed.
//   cd series/dont-open-the-door/ep04/src/qa_probes && node contact3d.mjs scenes/ep04/S04.js '{"tag":"end"}'
import './stub.mjs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const W = 1080, H = 1920;
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function partOf(o, root) {
  const r = root.userData.rig || {}; const names = new Map();
  for (const [k, v] of Object.entries(r)) if (v && v.isObject3D && k !== 'root' && k !== 'body') names.set(v, k);
  for (const [k, v] of Object.entries(r)) if (Array.isArray(v)) v.forEach((x, i) => { if (x && x.isObject3D) names.set(x, k + i); else if (Array.isArray(x)) x.forEach((y) => y && y.isObject3D && names.set(y, k + i)); });
  for (let q = o; q && q !== root; q = q.parent) if (names.has(q)) return names.get(q);
  return 'body';
}
function obb(m) {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  const b = m.geometry.boundingBox; const e = m.matrixWorld;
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
  const d = new THREE.Vector3().subVectors(B.c, A.c);
  let best = -Infinity;
  for (const L of axes) {
    const ra = A.h[0] * Math.abs(A.ax[0].dot(L)) + A.h[1] * Math.abs(A.ax[1].dot(L)) + A.h[2] * Math.abs(A.ax[2].dot(L));
    const rb = B.h[0] * Math.abs(B.ax[0].dot(L)) + B.h[1] * Math.abs(B.ax[1].dot(L)) + B.h[2] * Math.abs(B.ax[2].dot(L));
    const s = Math.abs(d.dot(L)) - ra - rb; if (s > best) best = s;
  }
  return best;
}
const _inv = new THREE.Matrix4(), _q = new THREE.Vector3(), _sc = new THREE.Vector3(), _p = new THREE.Vector3(), _qq = new THREE.Quaternion();
function penetration(A, B) {   // B's vertices inside A's geometry box: how many, and the deepest (world units, to A's nearest face)
  if (!A.geometry.boundingBox) A.geometry.computeBoundingBox();
  const bb = A.geometry.boundingBox; _inv.copy(A.matrixWorld).invert(); A.matrixWorld.decompose(_p, _qq, _sc);
  const pos = B.geometry.attributes.position; let n = 0, depth = 0;
  for (let i = 0; i < pos.count; i++) {
    _q.fromBufferAttribute(pos, i).applyMatrix4(B.matrixWorld).applyMatrix4(_inv);
    if (_q.x <= bb.min.x || _q.x >= bb.max.x || _q.y <= bb.min.y || _q.y >= bb.max.y || _q.z <= bb.min.z || _q.z >= bb.max.z) continue;
    n++;
    const d = Math.min((_q.x - bb.min.x) * Math.abs(_sc.x), (bb.max.x - _q.x) * Math.abs(_sc.x), (_q.y - bb.min.y) * Math.abs(_sc.y),
      (bb.max.y - _q.y) * Math.abs(_sc.y), (_q.z - bb.min.z) * Math.abs(_sc.z), (bb.max.z - _q.z) * Math.abs(_sc.z));
    if (d > depth) depth = d;
  }
  return { n, depth };
}
const _rc = new THREE.Raycaster(); const _dir = new THREE.Vector3(0.5773, 0.5774, 0.5775).normalize();
const isBox = (m) => /Box/.test(m.geometry.type);
function parity(A, B, step = 3) {   // B's vertices (every step-th) inside A's closed mesh: odd ray crossings
  const side = A.material.side; A.material.side = THREE.DoubleSide;
  const pos = B.geometry.attributes.position; let n = 0;
  for (let i = 0; i < pos.count; i += step) {
    _q.fromBufferAttribute(pos, i).applyMatrix4(B.matrixWorld);
    _rc.set(_q, _dir); const hits = _rc.intersectObject(A, false);
    if (hits.length % 2 === 1) n++;
  }
  A.material.side = side; return n;
}
export function measure(scene) {
  scene.updateMatrixWorld(true);
  const F = {};
  scene.traverse((o) => { if (['GUEST_P3', 'BRODY', 'MILO'].includes(o.name) && shown(o)) (F[o.name] = F[o.name] || []).push(o); });
  const boxes = {};
  for (const [name, roots] of Object.entries(F)) for (const root of roots) root.traverse((m) => {
    if (!m.isMesh || !shown(m) || (m.material && m.material.visible === false)) return;
    if (m.material && m.material.transparent && m.material.opacity < 0.05) return;
    if (!m.geometry || !m.geometry.attributes.position) return;
    (boxes[name] = boxes[name] || []).push({ o: obb(m), part: partOf(m, root), m });
  });
  const out = {};
  for (const boy of ['BRODY', 'MILO']) {
    if (!boxes.GUEST_P3 || !boxes[boy]) continue;
    let best = { d: Infinity }, pen = { depth: 0 };
    for (const g of boxes.GUEST_P3) for (const b of boxes[boy]) {
      if (g.o.c.distanceTo(b.o.c) > Math.max(best.d, 0) + 20) continue;
      const s = sep(g.o, b.o); if (s < best.d) best = { d: s, g: g.part, b: b.part };
      if (s <= 0) {
        if (isBox(g.m) && isBox(b.m)) {
          const p1 = penetration(g.m, b.m), p2 = penetration(b.m, g.m);
          const p = Math.max(p1.depth, p2.depth);
          if (p > pen.depth) pen = { depth: p, n: p1.n + p2.n, g: g.part, b: b.part, how: 'box' };
        } else {
          const n = parity(g.m, b.m) + parity(b.m, g.m);
          if (n && pen.depth < 0.0051) pen = { depth: 0.0051, n, g: g.part, b: b.part, how: 'parity (' + g.m.geometry.type + '/' + b.m.geometry.type + ')' };
        }
      }
    }
    out[boy] = { ...best, pen };
  }
  return out;
}
let caps = [];
const noop = () => {};
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}),
  render(scene, cam) { if (!cam || !cam.isPerspectiveCamera || !scene) return; caps.push(measure(scene)); } };
const rendererStub = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
export async function runStill(scenePath, params = {}) {
  const mod = await import(SB + '/' + scenePath);
  const job = await mod.default({ THREE, W, H, params: { tag: '', ...params }, renderer: rendererStub });
  caps = [];
  if (typeof job.update === 'function') job.update(0, { dur: 0, fps: 30, frame: 0, job, renderer: rendererStub, params });
  if (!caps.length) caps.push(measure(job.scene));
  const out = {};
  for (const boy of ['BRODY', 'MILO']) for (const c of caps) if (c[boy]) {
    const x = out[boy] = out[boy] || { min: Infinity, touching: false };
    if (c[boy].d < x.min) Object.assign(x, { min: +c[boy].d.toFixed(3), g: c[boy].g, b: c[boy].b });
    if (c[boy].pen.depth > 0.005) x.touching = true;
    if (c[boy].pen.depth > (x.pen ? x.pen.depth : 0)) x.pen = { depth: +c[boy].pen.depth.toFixed(4), verts: c[boy].pen.n, g: c[boy].pen.g, b: c[boy].pen.b, how: c[boy].pen.how };
  }
  return out;
}
if (process.argv[1] && process.argv[1].endsWith('contact3d.mjs') && process.argv[2]) {
  console.log(process.argv[2], process.argv[3] || '{}', JSON.stringify(await runStill(process.argv[2], process.argv[3] ? JSON.parse(process.argv[3]) : {})));
}
