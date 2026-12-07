// Part 4 step 6 probe (local, no rendering, not AI): the no-touch rule part by part, in every shot that has the monster
// and a boy (every frame and render call). monster_all.mjs measures the whole silhouettes; where they overlap on screen this
// says which parts overlap, who is in front, and how far apart those parts are in 3D:
//   hand gap   the 2D gap (silgap.mjs maths, px at 1080x1920; phone px = /3) between its hands (each arm, wrist and the
//              three fingers per side) and the whole boy: the creator's rule, >= 60 px at 1080 = 20 px at phone size,
//              frame 0 exempt (Part 3's own ~11 px)
//   pairs      every monster part / boy part pair closer than 60 px on screen: its smallest 2D gap, the smallest 3D
//              oriented-box separation of the two parts (world units; a figure is 5.25 tall), and the depth order (the
//              parts' vertex distances to the lens: 'boy in front' when every boy vertex is nearer than every monster
//              vertex of the pair, 'it in front' the other way, else 'interleaved')
//   cd series/dont-open-the-door/ep04/src/qa_probes && node monster_pairs.mjs [SEG,SEG..] [out.json]
import './stub.mjs';
import fs from 'node:fs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const { measure: gapMeasure } = await import(new URL('./silgap.mjs', import.meta.url).href);
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const W = 1080, H = 1920;
const SEGS = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : ['S01a', 'S02a', 'S02b', 'S04', 'S05a', 'S01b', 'S05b', 'S07'];
const outPath = process.argv[3] || 'monster_pairs.json';
const HAND = /^(armL|armR|wristL|wristR|fingersL|fingersR)/;
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function partOf(o, root) {   // silgap.mjs / contact3d.mjs naming, unchanged
  const r = root.userData.rig || {}; const names = new Map();
  for (const [k, v] of Object.entries(r)) if (v && v.isObject3D && k !== 'root' && k !== 'body') names.set(v, k);
  for (const [k, v] of Object.entries(r)) if (Array.isArray(v)) v.forEach((x, i) => { if (x && x.isObject3D) names.set(x, k + i); else if (Array.isArray(x)) x.forEach((y) => y && y.isObject3D && names.set(y, k + i)); });
  for (let q = o; q && q !== root; q = q.parent) if (names.has(q)) return names.get(q);
  return 'body';
}
function obb(m) {   // contact3d.mjs, unchanged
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
const _v = new THREE.Vector3();
function parts(root) {
  const P = {};
  root.traverse((m) => {
    if (!m.isMesh || !shown(m) || (m.material && m.material.visible === false)) return;
    if (m.material && m.material.transparent && m.material.opacity < 0.05) return;
    if (!m.geometry || !m.geometry.attributes.position) return;
    (P[partOf(m, root)] = P[partOf(m, root)] || []).push(m);
  });
  return P;
}
function depthRange(meshes, cam) {
  const cp = cam.getWorldPosition(new THREE.Vector3()); let lo = Infinity, hi = -Infinity;
  for (const m of meshes) { const pos = m.geometry.attributes.position; const step = Math.max(1, Math.floor(pos.count / 300));
    for (let i = 0; i < pos.count; i += step) { const d = _v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).distanceTo(cp); lo = Math.min(lo, d); hi = Math.max(hi, d); } }
  return [lo, hi];
}
let calls = [];
function grab(scene, cam) {
  scene.updateMatrixWorld(true); cam.updateMatrixWorld(true);
  const F = {}; scene.traverse((o) => { if (['GUEST_P3', 'BRODY', 'MILO'].includes(o.name) && shown(o)) F[o.name] = o; });
  if (!F.GUEST_P3) { calls.push(null); return; }
  const all = gapMeasure(scene, cam);
  const hand = gapMeasure(scene, cam, { only: (g) => HAND.test(g) });
  const GP = parts(F.GUEST_P3);
  const c = {};
  for (const boy of ['BRODY', 'MILO']) {
    if (!F[boy] || !all[boy]) continue;
    const BP = parts(F[boy]);
    const pr = {};
    for (const [k, d] of Object.entries(all[boy].pairs || {})) {
      const [g, b] = k.split('/'); if (!GP[g] || !BP[b]) continue;
      let s3 = Infinity; for (const gm of GP[g]) for (const bm of BP[b]) s3 = Math.min(s3, sep(obb(gm), obb(bm)));
      const dg = depthRange(GP[g], cam), db = depthRange(BP[b], cam);
      const front = db[1] < dg[0] ? 'boy in front' : dg[1] < db[0] ? 'it in front' : 'interleaved';
      pr[k] = { d2: d, s3, front, gNear: dg[0], bNear: db[0] };
    }
    c[boy] = { all: all[boy].d, hand: hand[boy] ? hand[boy].d : null, handParts: hand[boy] ? hand[boy].g + '/' + hand[boy].b : null, pairs: pr };
  }
  calls.push(c);
}
const noop = () => {};
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}), render(sc, cam) { if (cam && cam.isPerspectiveCamera && sc) grab(sc, cam); } };
const R = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
const out = { how: 'src/qa_probes/monster_pairs.mjs (step 6); px at 1080x1920 (phone px = /3); 3D in world units', segments: {} };
for (const id of SEGS) {
  const s = tl.segments.find((x) => x.id === id); if (!s) continue;
  const params = { segment: s.id, dur: s.dur, fps: 30 }; if (s.seg) params.seg = s.seg;
  const mod = await import(SB + '/' + s.scene + '?' + s.id);
  const job = await mod.default({ THREE, W, H, params, renderer: R });
  if (typeof job.update !== 'function') job.update = () => {};
  const res = {};
  for (let lf = 0; lf < s.frames; lf++) {
    calls = [];
    job.update(lf / 30, { dur: s.dur, fps: 30, frame: lf, job, renderer: R, params });
    if (!calls.length) grab(job.scene, job.camera);
    const f = s.frame0 + lf;
    for (const c of calls) { if (!c) continue;
      for (const [boy, x] of Object.entries(c)) {
        const r = res[boy] = res[boy] || { hand_min: Infinity, hand_at: null, hand_min_excl_f0: Infinity, hand_at_excl_f0: null, hand_f0: null, hand_under60: new Set(), all_min: Infinity, pairs: {} };
        if (x.hand !== null) {
          if (x.hand < r.hand_min) { r.hand_min = x.hand; r.hand_at = { f, parts: x.handParts }; }
          if (f === 0) r.hand_f0 = r.hand_f0 === null ? x.hand : Math.min(r.hand_f0, x.hand);
          else { if (x.hand < r.hand_min_excl_f0) { r.hand_min_excl_f0 = x.hand; r.hand_at_excl_f0 = { f, parts: x.handParts }; } if (x.hand < 60) r.hand_under60.add(f); }
        }
        r.all_min = Math.min(r.all_min, x.all);
        for (const [k, p] of Object.entries(x.pairs)) {
          const q = r.pairs[k] = r.pairs[k] || { d2_min: Infinity, d2_at: null, s3_min: Infinity, s3_at: null, front: {}, overlap_frames: new Set() };
          if (p.d2 < q.d2_min) { q.d2_min = p.d2; q.d2_at = f; }
          if (p.s3 < q.s3_min) { q.s3_min = p.s3; q.s3_at = f; }
          if (p.d2 < 0) { q.overlap_frames.add(f); q.front[p.front] = (q.front[p.front] || 0) + 1; }
        }
      } }
  }
  for (const [boy, r] of Object.entries(res)) {
    const u = [...r.hand_under60].sort((a, b) => a - b);
    res[boy] = { hand_min_px: +r.hand_min.toFixed(1), hand_at: r.hand_at, hand_f0_px: r.hand_f0 === null ? null : +r.hand_f0.toFixed(1),
      hand_min_px_excl_f0: r.hand_min_excl_f0 === Infinity ? null : +r.hand_min_excl_f0.toFixed(1), hand_phone_px_excl_f0: r.hand_min_excl_f0 === Infinity ? null : +(r.hand_min_excl_f0 / 3).toFixed(1),
      hand_at_excl_f0: r.hand_at_excl_f0, hand_under60_frames_excl_f0: u.length, hand_under60_first_last: u.length ? [u[0], u[u.length - 1]] : [],
      whole_min_px: +r.all_min.toFixed(1),
      pairs: Object.fromEntries(Object.entries(r.pairs).sort((a, b) => a[1].d2_min - b[1].d2_min).map(([k, q]) => {
        const o = [...q.overlap_frames].sort((a, b) => a - b);
        return [k, { d2_min_px: +q.d2_min.toFixed(1), at: q.d2_at, s3_min_units: +q.s3_min.toFixed(3), s3_at: q.s3_at, overlap_frames: o.length, overlap_first_last: o.length ? [o[0], o[o.length - 1]] : [], front_when_overlapping: q.front }];
      })) };
  }
  out.segments[id] = res;
  console.log(id, JSON.stringify(res));
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
}
