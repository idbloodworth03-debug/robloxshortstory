// Part 3 step 6 probe (local, no rendering, not AI): is the monster frozen in light? For every clip segment, every frame and every render call (motion-blur
// sub-frames), the world matrix of every visible monster (GUEST_P3) mesh, rounded to 1e-5; the peephole lid's own meshes
// (hidden or shown for a blink) are counted separately. Reports, per segment: frames seen, distinct body poses, the
// lid-shown frames; and across segments, distinct body poses from f601 to f1903 and from f1934 to f2600.
import './stub.mjs';
import fs from 'node:fs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const W = 1080, H = 1920;
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const inLid = (o, ph) => { for (let q = o; q; q = q.parent) { if (q.userData && q.userData.isLid) return true; if (q.name && /lid/i.test(q.name)) return true; } return false; };
let calls = [];
function grab(scene) {
  scene.updateMatrixWorld(true);
  let g = null; scene.traverse((o) => { if (o.name === 'GUEST_P3' && shown(o)) g = o; });
  if (!g) { calls.push(null); return; }
  const per = []; let i = 0;
  g.traverse((m) => { if (!m.isMesh) return; const nm = []; for (let q = m; q && q !== g; q = q.parent) nm.push(q.name || q.type); per.push({ i: i++, path: nm.join('<'), vis: shown(m), key: m.matrixWorld.elements.map((x) => Math.round(x * 1e5)).join(',') }); });
  calls.push(per);
}
const noop = () => {};
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}), render(sc, cam) { if (cam && cam.isPerspectiveCamera && sc) grab(sc); } };
const R = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });

const ref = new Map();   // per mesh index: first matrix seen per door
const moved = {}, vis = {};
for (const s of tl.segments) {
  if (s.kind !== 'clip' || s.frame1 <= 601) continue;
  const params = { segment: s.id, dur: s.dur, fps: 30 }; if (s.seg) params.seg = s.seg;
  const mod = await import(SB + '/' + s.scene + '?' + s.id);
  const job = await mod.default({ THREE, W, H, params, renderer: R });
  if (typeof job.update !== 'function') job.update = () => {};
  let n = 0;
  for (let lf = 0; lf < s.frames; lf++) {
    calls = [];
    job.update(lf / 30, { dur: s.dur, fps: 30, frame: lf, job, renderer: R, params });
    const f = s.frame0 + lf, door = f < 1904 ? 'milo' : 'brody';
    for (const c of calls) { if (!c) continue; n++;
      for (const m of c) {
        const k = door + ':' + m.i;
        if (!ref.has(k)) ref.set(k, { key: m.key, path: m.path, at: s.id + '@' + f });
        else if (ref.get(k).key !== m.key) { const x = moved[k] = moved[k] || { path: m.path, segs: new Set(), frames: [] }; x.segs.add(s.id); if (x.frames.length < 4) x.frames.push(f); }
        const vk = door + ':' + m.i; const v = vis[vk] = vis[vk] || { path: m.path, shown: new Set(), hidden: new Set() }; (m.vis ? v.shown : v.hidden).add(s.id);
      } }
  }
  process.stdout.write(s.id + ' calls ' + n + '\n');
}
process.stdout.write('MOVED meshes (world matrix differs from its first sighting at the same door): ' + Object.keys(moved).length + '\n');
for (const [k, x] of Object.entries(moved)) process.stdout.write('  ' + k + ' ' + x.path + ' segs ' + [...x.segs].join(',') + ' frames ' + x.frames.join(',') + '\n');
process.stdout.write('VISIBILITY changes:\n');
for (const [k, v] of Object.entries(vis)) if (v.hidden.size && v.shown.size) process.stdout.write('  ' + k + ' ' + v.path + ' shown in ' + [...v.shown].join(',') + ' | hidden in ' + [...v.hidden].join(',') + '\n');
fs.writeFileSync('frozen2.json', JSON.stringify({ moved: Object.fromEntries(Object.entries(moved).map(([k, x]) => [k, { ...x, segs: [...x.segs] }])), visibility: Object.fromEntries(Object.entries(vis).filter(([k, v]) => v.hidden.size && v.shown.size).map(([k, v]) => [k, { path: v.path, shown: [...v.shown], hidden: [...v.hidden] }])) }, null, 1));
