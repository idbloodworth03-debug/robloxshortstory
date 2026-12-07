// Run external tools (python, ffmpeg, ffprobe) with output going to the stage log, plus a small worker pool.
import { spawn, spawnSync } from 'node:child_process';
import os from 'node:os';
import { ROOT, abs } from './util.ts';
import type { StageLog } from './log.ts';

export type RunOpts = { cwd?: string; env?: Record<string, string>; log?: StageLog; input?: string; quiet?: boolean };

/** Run a command; resolves with stdout. Rejects with the tail of stderr on a non-zero exit. Output is logged. */
export function run(cmd: string, args: string[], o: RunOpts = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd: o.cwd ?? ROOT, env: { ...process.env, ...(o.env ?? {}) } });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; o.log?.write(String(d).trimEnd()); });
    p.stderr.on('data', (d) => { err += d; o.log?.write(String(d).trimEnd()); });
    if (o.input !== undefined) { p.stdin.write(o.input); p.stdin.end(); }
    p.on('error', reject);
    p.on('close', (code) => code === 0 ? resolve(out)
      : reject(new Error(`${cmd} ${args.slice(0, 3).join(' ')} ... exited ${code}: ${err.trim().split('\n').slice(-6).join('\n')}`)));
  });
}

export function runSync(cmd: string, args: string[]): { code: number; out: string; err: string } {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8' });
  return { code: r.status ?? 1, out: r.stdout ?? '', err: r.stderr ?? '' };
}

/** The engine's Python (the venv from tools/animatic, which has Kokoro, sherpa-onnx, numpy, soundfile, Pillow). */
export function python(cfg: any): string { return abs(cfg?.paths?.python ?? 'tools/animatic/.venv/bin/python'); }

/** Run a Python stage: engine/py.py <stage> <build_dir> [args...]. Exit code 0 = pass, 1 = checks failed, other = crash. */
export async function pyStage(cfg: any, stage: string, buildDir: string, args: string[] = [], log?: StageLog): Promise<{ code: number }> {
  return new Promise((resolve, reject) => {
    const p = spawn(python(cfg), ['engine/py.py', stage, buildDir, ...args], {
      cwd: ROOT, env: { ...process.env, OMP_NUM_THREADS: process.env.OMP_NUM_THREADS ?? '2', PYTHONUNBUFFERED: '1' },
    });
    const pipe = (d: Buffer) => {
      for (const line of String(d).split('\n')) {
        if (!line) continue;
        log?.write(line);
        if (line.startsWith('@@ ')) process.stdout.write(`  ${line.slice(3)}\n`); // progress lines meant for the terminal
      }
    };
    p.stdout.on('data', pipe); p.stderr.on('data', pipe);
    p.on('error', reject);
    p.on('close', (code) => resolve({ code: code ?? 1 }));
  });
}

/** Render/encode workers: CPU cores minus 1, at most `max` (core config render.workers.max, default 6), at least 1. */
export function workerCount(max = 6): number { return Math.max(1, Math.min(max, os.cpus().length - 1)); }

/** Run async jobs with at most n in flight. Results keep input order; a failed job yields an Error in its slot. */
export async function pool<T, R>(items: T[], n: number, fn: (item: T, i: number) => Promise<R>): Promise<(R | Error)[]> {
  const out: (R | Error)[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try { out[i] = await fn(items[i], i); } catch (e) { out[i] = e instanceof Error ? e : new Error(String(e)); }
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}

/** Frame count and duration of a video file (ffprobe, counting packets). */
export function probeVideo(file: string): { frames: number; duration: number; w: number; h: number } {
  const r = runSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries',
    'stream=nb_read_packets,width,height:format=duration', '-of', 'json', file]);
  const j = JSON.parse(r.out || '{}');
  const s = j.streams?.[0] ?? {};
  return { frames: +s.nb_read_packets || 0, duration: +j.format?.duration || 0, w: +s.width || 0, h: +s.height || 0 };
}
