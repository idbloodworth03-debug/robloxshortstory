// Part 4 step 6 probe (local, no rendering, not AI): the monster rules on EVERY frame and every render call (motion-blur
// sub-frames) of every clip segment of edit/timeline.json, on the scene modules that rendered the clips (built in node,
// DOM and renderer stubbed: nothing is drawn). Adapted from Part 3's src/qa_probes/frozen.mjs, allgaps.mjs, contact3d.mjs
// and feet.mjs; the gap and contact maths are this folder's silgap.mjs / contact3d.mjs (Part 3's, unchanged).
//   frozen     every visible monster (GUEST_P3) mesh's world matrix, rounded to 1e-5, against its first sighting in the
//              episode: Part 4's monster never moves at all (lit in every frame it is in)
//   no-touch   the 2D silhouette gap (silgap.mjs, px at 1080x1920; the rule: >= 60 px = 20 px at phone size 360x640,
//              frame 0 exempt) and the 3D oriented-box test (contact3d.mjs: separation; penetration > 0.005 = touching)
//              between the monster and each boy
//   on screen  how many of the monster's visible mesh vertices project inside the frame (x 0-1080, y 0-1920, in front of
//              the lens): the rule is nothing of it on screen from f912 (30.400 s) to the end
//   feet       its soles (vertices under y 0.2) along Brody's door normal (feetP4: w; the casing front is +0.29)
//   cd series/dont-open-the-door/ep04/src/qa_probes && node monster_all.mjs [SEG,SEG..] [out.json]
import './stub.mjs';
import fs from 'node:fs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const { measure: gapMeasure } = await import(new URL('./silgap.mjs', import.meta.url).href);
const { measure: contactMeasure } = await import(new URL('./contact3d.mjs', import.meta.url).href);
const { feetP4 } = await import(SB + '/lib/ep04-shots-apt.js');
const { DOORS } = await import(SB + '/lib/ep04-set.js');
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const W = 1080, H = 1920, OFF_FROM = 912, GAP_MIN = 60;
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null;
const outPath = process.argv[3] || 'monster_all.json';
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const _v = new THREE.Vector3();

let calls = [];
function grab(scene, cam) {
  scene.updateMatrixWorld(true); cam.updateMatrixWorld(true);
  let g = null, gAny = false;
  scene.traverse((o) => { if (o.name === 'GUEST_P3') { gAny = true; if (shown(o)) g = o; } });
  const c = { guestInScene: gAny, guest: !!g };
  if (g) {
    const keys = []; let inFrame = 0, total = 0;
    g.traverse((m) => {
      if (!m.isMesh) return;
      const path = []; for (let q = m; q && q !== g; q = q.parent) path.push(q.name || q.type);
      keys.push({ path: path.join('<'), vis: shown(m), key: m.matrixWorld.elements.map((x) => Math.round(x * 1e5)).join(',') });
      if (!shown(m) || (m.material && m.material.visible === false)) return;
      const pos = m.geometry.attributes.position; if (!pos) return;
      const step = Math.max(1, Math.floor(pos.count / 200));
      for (let i = 0; i < pos.count; i += step) {
        _v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); const q = _v.project(cam); total++;
        if (q.z > -1 && q.z < 1 && q.x >= -1 && q.x <= 1 && q.y >= -1 && q.y <= 1) inFrame++;
      }
    });
    c.keys = keys; c.inFrame = inFrame; c.total = total;
    c.gap = gapMeasure(scene, cam);
    c.contact = contactMeasure(scene);
    c.feet = feetP4(g, DOORS.brody);
  }
  calls.push(c);
}
const noop = () => {};
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}), render(sc, cam) { if (cam && cam.isPerspectiveCamera && sc) grab(sc, cam); } };
const R = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });

const ref = new Map();        // mesh index -> its first world matrix in the episode
const out = { how: 'src/qa_probes/monster_all.mjs (step 6), every frame and render call of every clip segment; px at 1080x1920 (phone px = /3)',
  segments: {}, moved: [], first_ref: null };
const t00 = Date.now();
for (const s of tl.segments) {
  if (s.kind !== 'clip' || (only && !only.includes(s.id))) continue;
  const t0 = Date.now();
  const params = { segment: s.id, dur: s.dur, fps: 30 }; if (s.seg) params.seg = s.seg;
  const mod = await import(SB + '/' + s.scene + '?' + s.id);
  const job = await mod.default({ THREE, W, H, params, renderer: R });
  if (typeof job.update !== 'function') job.update = () => {};
  const r = { frames: s.frames, f0: s.frame0, calls: 0, guest_in_scene_frames: 0, guest_visible_frames: 0, on_screen_frames: [], max_in_frame_vertices: 0,
    distinct_poses: 0, moved_meshes: 0, gap: {}, contact: {}, feet: null, feet_changes: 0 };
  const poses = new Set(); let feetKey = null;
  for (let lf = 0; lf < s.frames; lf++) {
    calls = [];
    job.update(lf / 30, { dur: s.dur, fps: 30, frame: lf, job, renderer: R, params });
    if (!calls.length) grab(job.scene, job.camera);
    const f = s.frame0 + lf;
    let inScene = false, vis = false, onScr = 0;
    for (const c of calls) {
      r.calls++;
      inScene = inScene || c.guestInScene;
      if (!c.guest) continue;
      vis = true; onScr = Math.max(onScr, c.inFrame);
      poses.add(c.keys.map((k) => k.key).join('|'));
      c.keys.forEach((k, i) => {
        if (!ref.has(i)) { ref.set(i, { key: k.key, path: k.path, at: s.id + '@f' + f }); if (!out.first_ref) out.first_ref = s.id + '@f' + f; }
        else if (ref.get(i).key !== k.key && out.moved.length < 50) out.moved.push({ mesh: i, path: k.path, seg: s.id, f });
      });
      for (const boy of ['BRODY', 'MILO']) {
        const gp = c.gap[boy];
        if (gp) {
          const x = r.gap[boy] = r.gap[boy] || { frames: new Set(), min: Infinity, at: null, f0_min: null, under60: new Set(), min_excl_f0: Infinity, at_excl_f0: null };
          x.frames.add(f);
          if (gp.d < x.min) { x.min = gp.d; x.at = { f, g: gp.g, b: gp.b }; }
          if (f === 0) x.f0_min = x.f0_min === null ? gp.d : Math.min(x.f0_min, gp.d);
          else if (gp.d < x.min_excl_f0) { x.min_excl_f0 = gp.d; x.at_excl_f0 = { f, g: gp.g, b: gp.b }; }
          if (gp.d < GAP_MIN) x.under60.add(f);
        }
        const ct = c.contact[boy];
        if (ct) {
          const y = r.contact[boy] = r.contact[boy] || { sep_min: Infinity, at: null, pen_max: 0, touching: new Set() };
          if (ct.d < y.sep_min) { y.sep_min = ct.d; y.at = { f, g: ct.g, b: ct.b }; }
          if (ct.pen && ct.pen.depth > y.pen_max) y.pen_max = ct.pen.depth;
          if (ct.pen && ct.pen.depth > 0.005) y.touching.add(f);
        }
      }
      const fk = c.feet.soleW.join(',');
      if (feetKey === null) { feetKey = fk; r.feet = c.feet; } else if (fk !== feetKey) r.feet_changes++;
    }
    if (inScene) r.guest_in_scene_frames++;
    if (vis) r.guest_visible_frames++;
    if (onScr > 0) r.on_screen_frames.push(f);
    r.max_in_frame_vertices = Math.max(r.max_in_frame_vertices, onScr);
  }
  r.distinct_poses = poses.size;
  const ons = r.on_screen_frames; r.on_screen = ons.length ? [ons[0], ons[ons.length - 1], ons.length] : []; delete r.on_screen_frames;
  for (const [boy, x] of Object.entries(r.gap)) {
    const u = [...x.under60].sort((a, b) => a - b);
    r.gap[boy] = { frames: x.frames.size, min_px: +x.min.toFixed(1), at: x.at, min_px_excl_f0: x.min_excl_f0 === Infinity ? null : +x.min_excl_f0.toFixed(1),
      at_excl_f0: x.at_excl_f0, phone_px_excl_f0: x.min_excl_f0 === Infinity ? null : +(x.min_excl_f0 / 3).toFixed(1),
      f0_px: x.f0_min === null ? null : +x.f0_min.toFixed(1), f0_phone_px: x.f0_min === null ? null : +(x.f0_min / 3).toFixed(1),
      under60_frames: u.length, under60_first_last: u.length ? [u[0], u[u.length - 1]] : [] };
  }
  for (const [boy, y] of Object.entries(r.contact)) {
    const tt = [...y.touching].sort((a, b) => a - b);
    r.contact[boy] = { sep_min_units: +y.sep_min.toFixed(3), at: y.at, pen_max_units: +y.pen_max.toFixed(4), touching_frames: tt.length, touching_first_last: tt.length ? [tt[0], tt[tt.length - 1]] : [] };
  }
  r.secs = +((Date.now() - t0) / 1000).toFixed(1);
  out.segments[s.id] = r;
  console.log(s.id, JSON.stringify(r));
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
}
out.moved_meshes = new Set(out.moved.map((m) => m.mesh)).size;
out.secs = +((Date.now() - t00) / 1000).toFixed(1);
fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
console.log('MOVED meshes vs first sighting', out.first_ref, ':', out.moved_meshes, JSON.stringify(out.moved.slice(0, 6)));
