#!/usr/bin/env node
// Part 2 v2 step 5: measure the tracked overlay anchors from the 3D scene cameras (local three.js maths, not AI output).
//
//   node series/dont-open-the-door/ep02/src/track.js [SEG ...]     -> render/track/<SEG>.json (raw per-frame rows)
//
// For each shot it loads the shot's own scene module (tools/storyboard/scenes/ep02/...) in headless Chromium exactly as
// render_timeline.py does (params { segment, seg }), steps it frame by frame with the module's own update(t) (a tiny
// 108x192 render, one sub-frame, so the state is the module's own), and projects world points with the module's own
// camera (src/track_page.js): Milo's propped phone and its lit screen, the boys' heads and arms, Brody's dead phone,
// the bedroom door leaf, its peephole and knob, the hall mouth. src/edit.py --tracks turns these rows into
// edit/tracks.json. Frame numbers are the segment's local frames (edit/timeline.json).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const EP = path.resolve(__dirname, '..');
const SB = path.resolve(EP, '..', '..', '..', 'tools', 'storyboard');
const OUT = path.join(EP, 'render', 'track');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><script type="importmap">
{ "imports": { "three": "/node_modules/three/build/three.module.js", "three/addons/": "/node_modules/three/examples/jsm/" } }
</script></head><body><script type="module" src="/__ep02/track_page.js"></script></body></html>`;

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (u === '/__ep02/track.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(PAGE); }
      const p = u === '/__ep02/track_page.js' ? path.join(__dirname, 'track_page.js') : path.join(SB, u);
      if (!(p.startsWith(SB) || p === path.join(__dirname, 'track_page.js')) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

(async () => {
  const tl = JSON.parse(fs.readFileSync(path.join(EP, 'edit', 'timeline.json'), 'utf8'));
  const want = process.argv.slice(2);
  const segs = tl.segments.filter((s) => s.kind === 'clip' && (!want.length || want.includes(s.id)));
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const s of segs) {
    const page = await browser.newPage({ viewport: { width: 108, height: 192 } });
    page.on('pageerror', (e) => console.error(`[${s.id}] ${e}`));
    await page.goto(`http://127.0.0.1:${srv.address().port}/__ep02/track.html`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    const t0 = Date.now();
    const frames = [...Array(s.frames).keys()];
    const rows = await page.evaluate((spec) => window.__track(spec), { scene: s.scene, segment: s.id, seg: s.seg || null, dur: s.dur, frames });
    fs.writeFileSync(path.join(OUT, `${s.id}.json`), JSON.stringify({ segment: s.id, scene: s.scene, frames: s.frames, rows }));
    console.log(`ok ${s.id}: ${rows.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    await page.close();
  }
  await browser.close();
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
