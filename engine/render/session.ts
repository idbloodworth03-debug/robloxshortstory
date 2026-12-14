// One renderer worker = one Chromium (GPU or SwiftShader, see browser.ts) + one page running engine/render/runtime.js.
//   const w = await Worker.open(cfg, log);  const info = await w.load(job);  const f = await w.frame(i);  await w.close();
// Each worker has its own browser process so parallel workers use separate cores.
import { serve, type Server } from './server.ts';
import { launchBrowser } from './browser.ts';
import type { StageLog } from '../lib/log.ts';

let server: Promise<Server> | null = null;
let serverUsers = 0;

export type Frame = { data: string; tracks: Record<string, any>; subframes: number };

export class Worker {
  browser: any; page: any = null; renderer = ''; gpu = false; cfg: any;
  private constructor(cfg: any) { this.cfg = cfg; }

  static async open(cfg: any, log?: StageLog): Promise<Worker> {
    serverUsers++;
    server ??= serve(cfg); // one shared promise: parallel workers must not each start a server
    await server;
    const w = new Worker(cfg);
    const b = await launchBrowser(cfg, log);
    w.browser = b.browser; w.renderer = b.renderer; w.gpu = b.gpu;
    return w;
  }

  /** A fresh page for the job (frees the previous shot's GPU memory), then build the shot. */
  async load(job: any): Promise<any> {
    if (this.page) await this.page.close().catch(() => {});
    this.page = await this.browser.newPage({ viewport: { width: Math.min(job.w, 1920), height: Math.min(job.h, 1920) } });
    const errors: string[] = [];
    this.page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
    this.page.on('pageerror', (e: any) => errors.push(String(e)));
    await this.page.goto((await server!).url('engine/render/page.html'));
    await this.page.waitForFunction(() => (window as any).__ready || (window as any).__error, null, { timeout: 120000 });
    const err = await this.page.evaluate(() => (window as any).__error);
    if (err) throw new Error(`runtime failed to load: ${err}`);
    const info = await this.page.evaluate((j: any) => (window as any).__load(j), job);
    if (info?.error) throw new Error(`shot ${job.id}: ${info.error}${errors.length ? '\n' + errors.slice(0, 5).join('\n') : ''}`);
    info.consoleErrors = errors;
    return info;
  }

  async frame(i: number): Promise<Frame> {
    const f = await this.page.evaluate((k: number) => (window as any).__frame(k), i);
    if (f?.error) throw new Error(f.error);
    return f;
  }

  /** Pose frames without drawing them: [{ t, tracks, ground: { <cast>: { gap, air } | null } }] (runtime.js __probe). */
  async probe(frames: number[]): Promise<any[]> {
    const r = await this.page.evaluate((fs: number[]) => (window as any).__probe(fs), frames);
    if (r?.error) throw new Error(r.error);
    return r;
  }

  /** A labelled contact sheet (see runtime.js __sheet); returns JPEG bytes. Works on any loaded page. */
  async sheet(spec: any): Promise<Buffer> {
    if (!this.page) {
      this.page = await this.browser.newPage();
      await this.page.goto((await server!).url('engine/render/page.html'));
      await this.page.waitForFunction(() => (window as any).__ready || (window as any).__error, null, { timeout: 120000 });
    }
    const b64 = await this.page.evaluate((s: any) => (window as any).__sheet(s), spec);
    return Buffer.from(b64, 'base64');
  }

  async close() {
    await this.page?.close().catch(() => {});
    await this.browser?.close().catch(() => {});
    if (--serverUsers <= 0 && server) { (await server).close(); server = null; serverUsers = 0; }
  }
}
