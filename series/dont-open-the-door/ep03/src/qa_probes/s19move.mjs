// Part 3 step 6 probe (local, no rendering, not AI): how far Brody would have to move (horizontal, world units) to clear the monster in 3D in S19.
// For the given local frames: build S19's scene, update(), take the rendered scene, then translate BRODY by d along each
// horizontal direction and take the smallest OBB separation over every monster/Brody mesh pair (> 0 = no contact).
import './stub.mjs';
import fs from 'node:fs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const W = 1080, H = 1920;
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function obb(m) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, e = m.matrixWorld;
  const c = b.getCenter(new THREE.Vector3()).applyMatrix4(e); const ax = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; e.extractBasis(ax[0], ax[1], ax[2]);
  const s = b.getSize(new THREE.Vector3()); const h = [s.x / 2 * ax[0].length(), s.y / 2 * ax[1].length(), s.z / 2 * ax[2].length()]; ax.forEach((a) => a.normalize()); return { c, ax, h }; }
function sep(A, B) { const axes = [...A.ax, ...B.ax]; for (const a of A.ax) for (const b of B.ax) { const x = new THREE.Vector3().crossVectors(a, b); if (x.lengthSq() > 1e-10) axes.push(x.normalize()); }
  const d = new THREE.Vector3().subVectors(B.c, A.c); let best = -Infinity;
  for (const L of axes) { const ra = A.h[0] * Math.abs(A.ax[0].dot(L)) + A.h[1] * Math.abs(A.ax[1].dot(L)) + A.h[2] * Math.abs(A.ax[2].dot(L));
    const rb = B.h[0] * Math.abs(B.ax[0].dot(L)) + B.h[1] * Math.abs(B.ax[1].dot(L)) + B.h[2] * Math.abs(B.ax[2].dot(L)); const s = Math.abs(d.dot(L)) - ra - rb; if (s > best) best = s; } return best; }
let SC = null, N = 0;
const noop = () => {};
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}), render(sc, cam) { if (cam && cam.isPerspectiveCamera && sc) { let n = 0; sc.traverse(() => n++); if (n > N) { SC = sc; N = n; } } } };
const R = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
const out = {};
for (const [segId, lf] of [['S19a', 30], ['S19a', 83], ['S19b', 146], ['S19c', 26], ['S19c', 99]]) {
  const s = tl.segments.find((x) => x.id === segId); SC = null; N = 0;
  const params = { segment: s.id, dur: s.dur, fps: 30 }; if (s.seg) params.seg = s.seg;
  const mod = await import(SB + '/' + s.scene + '?' + segId + lf);
  const job = await mod.default({ THREE, W, H, params, renderer: R });
  job.update(lf / 30, { dur: s.dur, fps: 30, frame: lf, job, renderer: R, params });
  const scene = SC || job.scene; scene.updateMatrixWorld(true);
  let g = null, b = null; scene.traverse((o) => { if (o.name === 'GUEST_P3' && shown(o)) g = o; if (o.name === 'BRODY' && shown(o)) b = o; });
  const ms = (root) => { const a = []; root.traverse((m) => { if (m.isMesh && shown(m) && m.geometry && m.geometry.attributes.position && !(m.material && m.material.visible === false)) a.push(m); }); return a; };
  const gm = ms(g), bm = ms(b); const gO = gm.map(obb);
  const minSep = () => { b.updateMatrixWorld(true); let best = Infinity; for (const m of bm) { const o = obb(m); for (const go of gO) { if (go.c.distanceTo(o.c) > 8) continue; const x = sep(go, o); if (x < best) best = x; } } return best; };
  const p0 = b.position.clone();
  const row = { now: +minSep().toFixed(3), brodyPos: p0.toArray().map((x) => +x.toFixed(3)), dirs: [] };
  for (let deg = 0; deg < 360; deg += 30) {
    const a = deg * Math.PI / 180, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    let need = null;
    for (let d = 0.02; d <= 1.5; d += 0.02) { b.position.copy(p0).addScaledVector(dir, d); if (minSep() >= 0.05) { need = +d.toFixed(2); break; } }
    b.position.copy(p0);
    row.dirs.push([deg, need]);
  }
  out[segId + '@' + lf] = row;
  process.stdout.write(segId + ' lf' + lf + ' ' + JSON.stringify(row) + '\n');
}
fs.writeFileSync('s19move.json', JSON.stringify(out, null, 1));
