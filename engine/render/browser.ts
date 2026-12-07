// Chromium for the renderer: GPU WebGL first, SwiftShader as the fallback.
//   const b = await launchBrowser(cfg, log);   b = { browser, renderer: 'ANGLE (...)', gpu: boolean, args }
// cfg.render.gpu: 'auto' (try the GPU flag sets, then SwiftShader) | 'gpu' (GPU only, fail if none) | 'swiftshader'.
// A GPU launch is kept only if a WebGL2 context comes up and UNMASKED_RENDERER_WEBGL is not a software rasteriser
// (SwiftShader, llvmpipe, softpipe); otherwise the browser is closed and relaunched with cfg.render.chromiumArgs.
// The probe result is remembered for the process, so parallel workers do not each probe again.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import type { StageLog } from '../lib/log.ts';

const require = createRequire(import.meta.url);
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software/i;
export const GPU_TRIES: string[][] = [
  ['--use-gl=angle', '--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist'],
  ['--use-gl=angle', '--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'],
  ['--use-gl=angle', '--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan'],
];
const SWIFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export type Launched = { browser: any; renderer: string; gpu: boolean; args: string[] };
let chosen: { args: string[]; renderer: string; gpu: boolean } | null = null;

// Playwright is used from the project if installed there, else from the global npm folder (no NODE_PATH needed).
export function chromium(): any {
  try { return require('playwright').chromium; } catch { /* not local */ }
  let root = '';
  try { root = execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch { /* no npm */ }
  try { return createRequire(path.join(root, 'noop.js'))('playwright').chromium; } catch { /* not global either */ }
  throw new Error(`Playwright not found (looked in the project and ${root || 'the global npm folder'})`);
}

async function probe(browser: any): Promise<string> {
  const page = await browser.newPage();
  try {
    return await page.evaluate(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') as WebGL2RenderingContext | null;
      if (!gl) return '';
      const e = gl.getExtension('WEBGL_debug_renderer_info');
      return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    });
  } finally { await page.close(); }
}

let probing: Promise<Launched> | null = null;
/** Launch a browser; the first call probes (GPU flag sets, then SwiftShader), concurrent and later calls reuse its choice. */
export async function launchBrowser(cfg: any, log?: StageLog): Promise<Launched> {
  if (!chosen && probing) { await probing.catch(() => {}); }
  if (!chosen) { probing = launchProbe(cfg, log); return probing; }
  const browser = await chromium().launch({ args: chosen.args });
  return { browser, ...chosen };
}

async function launchProbe(cfg: any, log?: StageLog): Promise<Launched> {
  const mode = cfg.render?.gpu ?? 'auto';
  const swift = cfg.render?.chromiumArgs ?? SWIFT;
  if (mode !== 'swiftshader') {
    for (const args of GPU_TRIES) {
      let browser: any;
      try {
        browser = await chromium().launch({ args });
        const r = await probe(browser);
        log?.write(`gpu probe ${args.join(' ')} -> ${r || 'no WebGL2'}`);
        if (r && !SOFTWARE.test(r)) {
          chosen = { args, renderer: r, gpu: true };
          log?.note(`WebGL: ${r} (GPU)`);
          return { browser, ...chosen };
        }
      } catch (e: any) { log?.write(`gpu probe ${args.join(' ')} failed: ${e.message}`); }
      await browser?.close().catch(() => {});
    }
    if (mode === 'gpu') throw new Error('cfg.render.gpu is "gpu" but no GPU WebGL2 context came up');
  }
  const browser = await chromium().launch({ args: swift });
  const r = await probe(browser);
  if (!r) { await browser.close(); throw new Error('no WebGL2 context, even with SwiftShader'); }
  chosen = { args: swift, renderer: r, gpu: !SOFTWARE.test(r) };
  log?.note(`WebGL: ${r} (${chosen.gpu ? 'GPU' : 'SwiftShader'})`);
  return { browser, ...chosen };
}
