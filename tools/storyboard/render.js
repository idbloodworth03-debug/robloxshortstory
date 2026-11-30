#!/usr/bin/env node
// Render storyboard frames: node tools/storyboard/render.js <out_dir> <scene.js[:WxH][@paramsJSON]> ...
//   e.g. node tools/storyboard/render.js series/dont-open-the-door/ep01/storyboard scenes/ep01/S03.js
// Each scene module (under tools/storyboard/) exports default async ({THREE, W, H, params}) => ({scene, camera, bokeh?, post?, overlay?}).
// Output: <out_dir>/<scene basename>[-<params.tag>].png
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = __dirname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };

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
  const [outDir, ...jobs] = process.argv.slice(2);
  if (!outDir || !jobs.length) { console.error('usage: render.js <out_dir> <scene.js[:WxH][@params]> ...'); process.exit(2); }
  fs.mkdirSync(outDir, { recursive: true });
  const srv = await serve();
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let failed = 0;
  for (const spec of jobs) {
    const [left, paramStr] = spec.split('@');
    const [scene, size] = left.split(':');
    const [w, h] = (size || '1080x1920').split('x').map(Number);
    const params = paramStr ? JSON.parse(paramStr) : {};
    const page = await browser.newPage({ viewport: { width: Math.min(w, 1920), height: Math.min(h, 1920) } });
    page.on('console', (m) => { if (m.type() === 'error') console.error(`[${scene}] ${m.text()}`); });
    const url = `http://127.0.0.1:${port}/render.html?scene=${encodeURIComponent(scene)}&w=${w}&h=${h}&params=${encodeURIComponent(JSON.stringify(params))}`;
    const t0 = Date.now();
    await page.goto(url);
    await page.waitForFunction(() => window.__result || window.__error, null, { timeout: 300000 });
    const err = await page.evaluate(() => window.__error);
    const base = path.basename(scene, '.js') + (params.tag ? `-${params.tag}` : '');
    if (err) { console.error(`FAIL ${base}: ${err}`); failed++; }
    else {
      const data = await page.evaluate(() => window.__result);
      const file = path.join(outDir, base + '.png');
      fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
      console.log(`ok ${file} (${w}x${h}, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
    await page.close();
  }
  await browser.close();
  srv.close();
  process.exit(failed ? 1 : 0);
})();
