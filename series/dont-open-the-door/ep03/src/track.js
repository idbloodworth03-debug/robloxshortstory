#!/usr/bin/env node
// Part 3 ("It Looks Back", story v3) step 5: measure the tracked overlay anchors and keep-clear areas from the 3D scene cameras
// (local three.js maths, not AI output). Adapted from Part 2's src/track.js.
//
//   node series/dont-open-the-door/ep03/src/track.js [SEG ...]     -> render/track/<SEG>.json (raw per-frame rows)
//
// For each clip segment of edit/timeline.json it loads the shot's own scene module (tools/storyboard/scenes/ep03/...)
// in headless Chromium exactly as render_timeline.py does (params { segment, seg, dur, fps }), steps it frame by frame
// with the module's own update(t) (a tiny 108x192 render, so the state is the module's own), and projects world points
// with the module's own camera (src/track_page.js): the boys' heads, printed faces, arms and bodies; the monster's head,
// brass peephole, hands (whole, and one box per mesh: the palm, each finger segment), forearms (one box per mesh: the
// bare forearm, the elbow cap; step 6 item 14) and fingertips; the old flashlight's
// open tail (S16); on S19c's last frame (the freeze frame) the edge of Brody's head shadow nearest
// its fingers. src/edit.py --tracks turns these rows into edit/tracks.json. Frames are the segment's local frames.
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
</script></head><body><script type="module" src="/__ep03/track_page.js"></script></body></html>`;
const PAGE_JS = path.join(__dirname, 'track_page.js');

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (u === '/__ep03/track.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(PAGE); }
      const p = u === '/__ep03/track_page.js' ? PAGE_JS : path.join(SB, u);
      if (!(p.startsWith(SB) || p === PAGE_JS) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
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
    await page.goto(`http://127.0.0.1:${srv.address().port}/__ep03/track.html`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
    const t0 = Date.now();
    const frames = [...Array(s.frames).keys()];
    // the shadow edge: S19c's last frame (the freeze frame) and a few frames of S19a/S19b for the record
    const shadowFrames = s.id === 'S19c' ? [0, 22, s.frames - 1] : s.id.startsWith('S19') ? [0, s.frames - 1] : [];
    const res = await page.evaluate((spec) => window.__track(spec), { scene: s.scene, segment: s.id, seg: s.seg || null, dur: s.dur, frames, shadowFrames });
    fs.writeFileSync(path.join(OUT, `${s.id}.json`), JSON.stringify({ segment: s.id, scene: s.scene, frames: s.frames, note: res.note || null, rows: res.rows }));
    console.log(`ok ${s.id}: ${res.rows.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s${res.note ? ' (' + res.note + ')' : ''}`);
    await page.close();
  }
  await browser.close();
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
