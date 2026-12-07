// Part 4 step 6 probe (local, no rendering, not AI): S01a's opening flinch, frame by frame. Frame 0 is Part 3's freeze
// (its fingertip about 11 px from Brody's head at phone size, exempt for continuity: OUTLINE.md, the monster rules); from
// there Brody flinches down and away and the gap opens "to at least 60 px at 1080 by about 0.3 s". This prints and
// writes the gap between its hands (each arm, wrist and the three fingers per side; silgap.mjs maths, the smallest over
// every render call of the frame) and the whole of Brody, per frame, at 1080x1920 and at phone size (/3).
//   cd series/dont-open-the-door/ep04/src/qa_probes && node s01a_flinch.mjs [frames] [out.json]
import './stub.mjs';
import fs from 'node:fs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const { measure } = await import(new URL('./silgap.mjs', import.meta.url).href);
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const N = +(process.argv[2] || 15);
const outPath = process.argv[3] || 's01a_flinch.json';
const HAND = /^(armL|armR|wristL|wristR|fingersL|fingersR)/;
const s = tl.segments.find((x) => x.id === 'S01a');
const W = 1080, H = 1920, noop = () => {};
let calls = [];
const target = { capabilities: { isWebGL2: true, getMaxAnisotropy: () => 1, maxTextureSize: 4096, maxSamples: 4 }, shadowMap: { enabled: true, autoUpdate: true },
  domElement: { width: W, height: H }, getPixelRatio: () => 1, getSize: (v) => (v ? v.set(W, H) : { x: W, y: H }), toneMappingExposure: 1, autoClear: true,
  getRenderTarget: () => null, getContext: () => ({}),
  render(sc, cam) { if (cam && cam.isPerspectiveCamera && sc) { sc.updateMatrixWorld(true); cam.updateMatrixWorld(true); calls.push(measure(sc, cam, { only: (g) => HAND.test(g) }).BRODY); } } };
const R = new Proxy(target, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
const params = { segment: s.id, dur: s.dur, fps: 30 }; if (s.seg) params.seg = s.seg;
const mod = await import(SB + '/' + s.scene);
const job = await mod.default({ THREE, W, H, params, renderer: R });
const rows = [];
for (let lf = 0; lf < Math.min(N, s.frames); lf++) {
  calls = [];
  job.update(lf / 30, { dur: s.dur, fps: 30, frame: lf, job, renderer: R, params });
  if (!calls.length) { job.scene.updateMatrixWorld(true); job.camera.updateMatrixWorld(true); calls.push(measure(job.scene, job.camera, { only: (g) => HAND.test(g) }).BRODY); }
  const ds = calls.filter(Boolean); const m = ds.reduce((a, b) => (b.d < a.d ? b : a));
  rows.push({ f: s.frame0 + lf, t_s: +(lf / 30).toFixed(3), calls: ds.length, px_1080: +m.d.toFixed(1), phone_px: +(m.d / 3).toFixed(1), parts: m.g + '/' + m.b });
  console.log(JSON.stringify(rows[rows.length - 1]));
}
const firstOk = rows.find((r) => r.f > 0 && r.px_1080 >= 60);
const out = { how: 'src/qa_probes/s01a_flinch.mjs (step 6): its hand parts vs the whole of Brody, silgap.mjs, px at 1080x1920 (phone px = /3)',
  frames: rows, first_frame_at_or_over_60px_after_f0: firstOk ? firstOk.f : null, frames_under_60px_after_f0: rows.filter((r) => r.f > 0 && r.px_1080 < 60).map((r) => r.f) };
fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
