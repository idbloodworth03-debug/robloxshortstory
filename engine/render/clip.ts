// Render shot clips: frames from the renderer page piped into ffmpeg, cached by content hash.
//   const r = await renderShots(jobs, outDir, { cfg, log, force, workers });   // parallel, cached
//   r[i] = { id, file, tracks, frames, cached, seconds, fps, renderer } | Error
// A clip is cache/shots/<hash>.mp4 + <hash>.tracks.json (hash = jobHash: the resolved job, size, quality and the
// 3D engine code); outDir/<shot>.mp4 (+ .tracks.json) is a hard link to it (a copy where linking fails).
// The frame count of every encode is checked with ffprobe (must equal job.frames).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ensureDir, writeJson } from '../lib/util.ts';
import { probeVideo, workerCount } from '../lib/proc.ts';
import type { StageLog } from '../lib/log.ts';
import { Worker } from './session.ts';
import { jobHash, cacheDir } from './jobs.ts';

export type ClipResult = { id: string; file: string; tracksFile: string; frames: number; cached: boolean; seconds: number; fps: number;
  loadSeconds: number; renderer: string; subframes: number; middle?: Buffer };

function link(src: string, dst: string) {
  fs.rmSync(dst, { force: true });
  try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); }
}

function encoder(cfg: any, job: any, file: string): { proc: any; done: Promise<void>; write: (b: Buffer) => Promise<void> } {
  const I = cfg.render?.intermediate ?? {};
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(job.fps), '-c:v', job.image === 'png' ? 'png' : 'mjpeg', '-i', '-',
    '-c:v', I.codec ?? 'libx264', '-preset', I.preset ?? 'medium', '-crf', String(I.crf ?? 14), '-pix_fmt', I.pixFmt ?? 'yuv420p',
    '-r', String(job.fps), '-threads', '2', '-movflags', '+faststart', file];
  const proc = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = '';
  proc.stderr.on('data', (d: Buffer) => { err += d; });
  const done = new Promise<void>((res, rej) => proc.on('close', (code: number) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}: ${err.trim().slice(-400)}`)))));
  const write = (b: Buffer) => new Promise<void>((res, rej) => { proc.stdin.write(b, (e: any) => (e ? rej(e) : res())); });
  return { proc, done, write };
}

/** Render one job on an open worker into `file` (+ tracks json). Returns measured numbers. */
export async function renderJob(w: Worker, job: any, file: string, cfg: any, keepMiddle = false): Promise<Omit<ClipResult, 'id' | 'cached' | 'file' | 'tracksFile'> & { tracks: any; info: any }> {
  const t0 = Date.now();
  const info = await w.load(job);
  const t1 = Date.now();
  const tmp = `${file}.part.mp4`;
  const enc = encoder(cfg, job, tmp);
  const objects: Record<string, any[]> = {};
  let middle: Buffer | undefined, subs = 0;
  try {
    for (let i = 0; i < job.frames; i++) {
      const f = await w.frame(i);
      const buf = Buffer.from(f.data, 'base64');
      if (keepMiddle && i === Math.floor(job.frames / 2)) middle = buf;
      subs += f.subframes;
      for (const [k, v] of Object.entries(f.tracks)) (objects[k] ??= []).push(v);
      await enc.write(buf);
    }
  } finally { enc.proc.stdin.end(); }
  await enc.done;
  const t2 = Date.now();
  const p = probeVideo(tmp);
  if (p.frames !== job.frames) throw new Error(`${job.id}: encoded ${p.frames} frames, expected ${job.frames}`);
  fs.renameSync(tmp, file);
  const [EW, EH] = job.exportSize ?? [job.w, job.h];
  const tracks = { shot: job.id, fps: job.fps, w: EW, h: EH, frames: job.frames, objects };
  return { frames: job.frames, seconds: (t2 - t0) / 1000, loadSeconds: (t1 - t0) / 1000, fps: job.frames / Math.max(1e-3, (t2 - t1) / 1000),
    renderer: info.renderer, subframes: subs / Math.max(1, job.frames), middle, tracks, info };
}

/** One frame of an encoded clip as JPEG bytes (for contact sheets of cached clips). */
export function grabFrame(file: string, seconds: number): Promise<Buffer> {
  return new Promise((res, rej) => {
    const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-ss', seconds.toFixed(3), '-i', file, '-frames:v', '1', '-q:v', '3', '-f', 'image2pipe', '-c:v', 'mjpeg', '-'], { stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks: Buffer[] = []; let err = '';
    p.stdout.on('data', (d: Buffer) => chunks.push(d)); p.stderr.on('data', (d: Buffer) => { err += d; });
    p.on('close', (code: number) => (code === 0 && chunks.length ? res(Buffer.concat(chunks)) : rej(new Error(`frame grab failed: ${err.trim().slice(-200)}`))));
  });
}

/** Render many shot jobs in parallel (cfg.render.workers.max, at most cores - 1), reusing cached clips. */
export async function renderShots(jobs: any[], outDir: string, o: { cfg: any; log?: StageLog; force?: boolean; workers?: number; keepMiddle?: boolean; cache?: boolean }): Promise<(ClipResult | Error)[]> {
  ensureDir(outDir);
  const cdir = ensureDir(cacheDir(o.cfg));
  const useCache = o.cache !== false;
  const out: (ClipResult | Error)[] = new Array(jobs.length);
  const todo: number[] = [];
  jobs.forEach((job, i) => {
    const hash = jobHash(job, o.cfg);
    const cfile = path.join(cdir, `${hash}.mp4`), ctracks = path.join(cdir, `${hash}.tracks.json`);
    const file = path.join(outDir, `${job.id}.mp4`), tracksFile = path.join(outDir, `${job.id}.tracks.json`);
    job.__hash = hash;
    if (useCache && !o.force && fs.existsSync(cfile) && fs.existsSync(ctracks) && probeVideo(cfile).frames === job.frames) {
      link(cfile, file); link(ctracks, tracksFile);
      out[i] = { id: job.id, file, tracksFile, frames: job.frames, cached: true, seconds: 0, fps: 0, loadSeconds: 0, renderer: '', subframes: 0 };
    } else todo.push(i);
  });
  const n = Math.min(o.workers ?? workerCount(o.cfg.render?.workers?.max ?? 6), todo.length);
  let next = 0;
  const runWorker = async () => {
    const w = await Worker.open(o.cfg, o.log);
    try {
      while (next < todo.length) {
        const i = todo[next++];
        const job = jobs[i];
        const hash = job.__hash; delete job.__hash;
        const file = path.join(outDir, `${job.id}.mp4`), tracksFile = path.join(outDir, `${job.id}.tracks.json`);
        try {
          const cfile = path.join(cdir, `${hash}.mp4`), ctracks = path.join(cdir, `${hash}.tracks.json`);
          const r = await renderJob(w, job, useCache ? cfile : file, o.cfg, o.keepMiddle);
          writeJson(useCache ? ctracks : tracksFile, r.tracks);
          if (useCache) { link(cfile, file); link(ctracks, tracksFile); }
          if (r.info.warnings?.length) o.log?.write(`${job.id} warnings: ${r.info.warnings.join('; ')}`);
          o.log?.write(`${job.id}: ${r.frames} frames ${job.w}x${job.h} in ${r.seconds.toFixed(1)} s (load ${r.loadSeconds.toFixed(1)} s, ${r.fps.toFixed(2)} fps, ${r.subframes.toFixed(2)} sub-frames/frame) on ${r.renderer}`);
          out[i] = { id: job.id, file, tracksFile, frames: r.frames, cached: false, seconds: r.seconds, fps: r.fps, loadSeconds: r.loadSeconds, renderer: r.renderer, subframes: r.subframes, middle: r.middle };
        } catch (e: any) { out[i] = e instanceof Error ? e : new Error(String(e)); o.log?.write(`${job.id} FAILED: ${e?.stack ?? e}`); }
      }
    } finally { await w.close(); }
  };
  if (n > 0) await Promise.all(Array.from({ length: n }, runWorker));
  return out;
}
