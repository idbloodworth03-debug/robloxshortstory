// Part 3 step 6 probe (local, no rendering, not AI): S11 (the hop) monster skull vs Brody's head, exact: every vertex ray-parity both ways + the nearest
// vertex-to-vertex distance, on every render call of the frames around the closest OBB frame.
import './stub.mjs';
import fs from 'node:fs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const W = 1080, H = 1920;
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const partOf = (o, root) => { const r = root.userData.rig || {}; const names = new Map(); for (const [k, v] of Object.entries(r)) if (v && v.isObject3D && k !== 'root' && k !== 'body') names.set(v, k); for (let q = o; q && q !== root; q = q.parent) if (names.has(q)) return names.get(q); return 'body'; };
const rc = new THREE.Raycaster(); const dir = new THREE.Vector3(0.5773, 0.5774, 0.5775).normalize(); const q = new THREE.Vector3();
const inside = (A, B) => { const side = A.material.side; A.material.side = THREE.DoubleSide; const pos = B.geometry.attributes.position; let n = 0;
  for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).applyMatrix4(B.matrixWorld); rc.set(q, dir); if (rc.intersectObject(A, false).length % 2 === 1) n++; } A.material.side = side; return n; };
const verts = (m) => { const p = m.geometry.attributes.position, v = []; for (let i = 0; i < p.count; i++) v.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); return v; };
const res = []; let lfNow = 0;
function measure(scene) {
  scene.updateMatrixWorld(true);
  let g = null, b = null; scene.traverse((o) => { if (o.name === 'GUEST_P3' && shown(o)) g = o; if (o.name === 'BRODY' && shown(o)) b = o; });
  if (!g || !b) return;
  const gm = [], bm = []; g.traverse((m) => { if (m.isMesh && shown(m) && ['skull', 'head', 'neck'].includes(partOf(m, g))) gm.push(m); });
  b.traverse((m) => { if (m.isMesh && shown(m) && ['head'].includes(partOf(m, b))) bm.push(m); });
  let nIn = 0, dmin = Infinity;
  for (const A of gm) for (const B of bm) { nIn += inside(A, B) + inside(B, A); const va = verts(A), vb = verts(B); for (const x of va) for (const y of vb) { const d = x.distanceTo(y); if (d < dmin) dmin = d; } }
  res.push([868 + lfNow, nIn, +dmin.toFixed(3), gm.length, bm.length]);
}
const noop = () => {};
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}), render(sc, cam) { if (cam && cam.isPerspectiveCamera && sc) measure(sc); } };
const R = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
const s = tl.segments.find((x) => x.id === 'S11');
const params = { segment: s.id, dur: s.dur, fps: 30 };
const mod = await import(SB + '/' + s.scene);
const job = await mod.default({ THREE, W, H, params, renderer: R });
for (let lf = 40; lf <= 62; lf++) { lfNow = lf; job.update(lf / 30, { dur: s.dur, fps: 30, frame: lf, job, renderer: R, params }); }
const worst = res.reduce((a, r) => (r[2] < a[2] ? r : a), res[0]);
process.stdout.write('calls ' + res.length + ' | any vertex inside: ' + res.filter((r) => r[1] > 0).length + ' | nearest vertex pair ' + JSON.stringify(worst) + '\n');
process.stdout.write(res.filter((_, i) => i % 3 === 0).map((r) => r.join(' ')).join(' | ') + '\n');
