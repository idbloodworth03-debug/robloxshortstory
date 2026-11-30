#!/usr/bin/env node
// Render an ANIMATED shot: the scene is built once and its update(t) is called for every frame.
//
//   node tools/storyboard/animate.js <scene.js> --dur 2.4 [--out clip.mp4] [--fps 30] [--size 1080x1920]
//        [--params '{"seg":"a"}'] [--from 0] [--stills 0,0.8,1.6 --stills-dir dir] [--crf 14]
//
// Paths: <scene.js> is relative to tools/storyboard/ (e.g. scenes/ep01/S07.js). --out / --stills-dir are
// relative to the current directory. Local time t runs from --from to --from+--dur (exclusive), one frame every 1/fps.
// --stills renders PNG frames at the listed local times instead of a video (fast previews; pair with a small --size).
// The scene receives params.dur and params.fps plus anything in --params (see animate.html for the contract).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1], i++;
    else o._.push(argv[i]);
  }
  return o;
}

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

(async () => {
  const a = args(process.argv.slice(2));
  const scene = a._[0];
  if (!scene || !a.dur) { console.error('usage: animate.js <scene.js> --dur <s> [--out clip.mp4] [--fps 30] [--size WxH] [--params JSON] [--from 0] [--stills t1,t2 --stills-dir dir]'); process.exit(2); }
  const fps = +(a.fps || 30), dur = +a.dur, from = +(a.from || 0);
  const [w, h] = (a.size || '1080x1920').split('x').map(Number);
  const params = a.params ? JSON.parse(a.params) : {};
  const srv = await serve();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: Math.min(w, 1920), height: Math.min(h, 1920) } });
  page.on('console', (m) => { if (m.type() === 'error') console.error(`[${scene}] ${m.text()}`); });
  page.on('pageerror', (e) => console.error(`[${scene}] ${e}`));
  const url = `http://127.0.0.1:${srv.address().port}/animate.html?scene=${encodeURIComponent(scene)}&w=${w}&h=${h}&fps=${fps}&dur=${dur}&params=${encodeURIComponent(JSON.stringify(params))}`;
  await page.goto(url);
  await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 300000 });
  const err = await page.evaluate(() => window.__error);
  if (err) { console.error(`FAIL ${scene}: ${err}`); await browser.close(); srv.close(); process.exit(1); }
  const t0 = Date.now();
  const name = path.basename(scene, '.js') + (params.seg ? `-${params.seg}` : '');

  if (a.stills) {
    const dir = a['stills-dir'] || '.';
    fs.mkdirSync(dir, { recursive: true });
    for (const s of String(a.stills).split(',').map(Number)) {
      const fr = Math.round((s - from) * fps);
      const data = await page.evaluate(([t, f]) => window.__frame(t, f, 'image/png'), [s, fr]);
      const file = path.join(dir, `${name}-t${s.toFixed(2)}.png`);
      fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
      console.log(`ok ${file}`);
    }
  } else {
    const out = a.out || `${name}.mp4`;
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(a.crf || 14), '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round(dur * fps);
    for (let i = 0; i < n; i++) {
      const data = await page.evaluate(([t, f]) => window.__frame(t, f), [from + i / fps, i]);
      if (!ff.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 15 === 0) process.stdout.write(`\r${name}: frame ${i + 1}/${n} (${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)} s/frame)`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log(`\nok ${out} (${n} frames, ${w}x${h}@${fps}, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  await browser.close();
  srv.close();
})();
