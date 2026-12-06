// Part 3 step 6 probe (local, no rendering, not AI): where on screen (1080x1920) Brody's right-arm vertices that sit inside the monster's blazer box land,
// for S19a lf83 (f2131), S19b lf146 (f2310), S19c lf91 (f2444) and lf99 (f2452 = the freeze source).
import './stub.mjs';
import fs from 'node:fs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const W = 1080, H = 1920;
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const partOf = (o, root) => { const r = root.userData.rig || {}; const names = new Map(); for (const [k, v] of Object.entries(r)) if (v && v.isObject3D && k !== 'root' && k !== 'body') names.set(v, k); for (let q = o; q && q !== root; q = q.parent) if (names.has(q)) return names.get(q); return 'body'; };
let SC = null, CAM = null, N = 0;
const noop = () => {};
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}), render(sc, cam) { if (cam && cam.isPerspectiveCamera && sc) { let n = 0; sc.traverse(() => n++); if (n >= N) { SC = sc; CAM = cam; N = n; } } } };
const R = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
const res = {};
for (const [segId, lf] of [['S19a', 83], ['S19b', 146], ['S19c', 91], ['S19c', 99]]) {
  const s = tl.segments.find((x) => x.id === segId); SC = null; CAM = null; N = 0;
  const params = { segment: s.id, dur: s.dur, fps: 30, seg: s.seg };
  const mod = await import(SB + '/' + s.scene + '?' + segId + lf);
  const job = await mod.default({ THREE, W, H, params, renderer: R });
  job.update(lf / 30, { dur: s.dur, fps: 30, frame: lf, job, renderer: R, params });
  SC.updateMatrixWorld(true); CAM.updateMatrixWorld(true);
  let g = null, b = null; SC.traverse((o) => { if (o.name === 'GUEST_P3' && shown(o)) g = o; if (o.name === 'BRODY' && shown(o)) b = o; });
  const blz = []; g.traverse((m) => { if (m.isMesh && shown(m) && /Box/.test(m.geometry.type)) { let q = m; let inB = false; for (; q; q = q.parent) if (q.name === 'BLAZER') inB = true; if (inB) blz.push(m); } });
  const pts = [], inside = [], armAll = [];
  const v = new THREE.Vector3();
  b.traverse((m) => { if (!m.isMesh || !shown(m) || partOf(m, b) !== 'armR') return; const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) { const w = v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).clone(); const p = w.clone().project(CAM); const px = [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H];
      armAll.push(px);
      for (const A of blz) { if (!A.geometry.boundingBox) A.geometry.computeBoundingBox(); const q = w.clone().applyMatrix4(new THREE.Matrix4().copy(A.matrixWorld).invert()); if (A.geometry.boundingBox.containsPoint(q)) { inside.push(px); break; } } } });
  const bb = (a) => a.length ? [Math.min(...a.map((p) => p[0])), Math.min(...a.map((p) => p[1])), Math.max(...a.map((p) => p[0])), Math.max(...a.map((p) => p[1]))].map(Math.round) : null;
  res[s.frame0 + lf] = { seg: segId, lf, inside_n: inside.length, inside_bbox: bb(inside), armR_bbox: bb(armAll) };
  process.stdout.write((s.frame0 + lf) + ' ' + JSON.stringify(res[s.frame0 + lf]) + '\n');
}
fs.writeFileSync('s19px.json', JSON.stringify(res, null, 1));
