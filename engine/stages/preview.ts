// Stage "preview": every shot as a 540x960 draft (cfg.video.preview: scale, fps, draft quality) in
// out/build/<p>/<v>/preview/<shot>.mp4, a labelled contact sheet (one frame per shot: shot id, time range, beats,
// camera, first line) at projects/<p>/<v>/preview/contact-sheet.jpg, and preview.mp4 (the drafts joined, with
// out/build/.../audio/voice.wav when the audio stage has made it) at projects/<p>/<v>/preview/preview.mp4.
import fs from 'node:fs';
import path from 'node:path';
import type { Ctx } from '../lib/project.ts';
import type { Opts } from '../cli.ts';
import { StageLog } from '../lib/log.ts';
import { ensureDir, rel } from '../lib/util.ts';
import { probeVideo, run, workerCount } from '../lib/proc.ts';
import { shotJob } from '../render/jobs.ts';
import { renderShots, grabFrame, type ClipResult } from '../render/clip.ts';
import { renderSheet, closeStills } from '../render/still.ts';

export function workersFrom(opts: Opts, cfg: any): number {
  const i = opts.args.indexOf('--workers');
  return i >= 0 ? Math.max(1, Number(opts.args[i + 1]) || 1) : workerCount(cfg.render?.workers?.max ?? 6);
}

export function shotLabel(ctx: Ctx, s: any): string[] {
  const lines = ctx.timeline.lines.filter((l) => s.beats?.includes(l.beat));
  const cam = s.camera ?? {};
  const first = lines[0] ? `${lines[0].who}: ${lines[0].text}` : '(no line)';
  return [`${s.id}  ${s.start.toFixed(2)}-${s.end.toFixed(2)} s`, `${(s.beats ?? []).join(' ') || '-'} | ${cam.preset ?? 'medium'}${cam.on ? ' on ' + cam.on : ''}`, first];
}

export default async function stage(ctx: Ctx, opts: Opts): Promise<number> {
  const log = new StageLog(ctx.project, ctx.video, 'preview');
  const cfg = ctx.cfg;
  const all = ctx.resolved.shots ?? [];
  const shots = all.filter((s: any) => !opts.only || opts.only.includes(s.id));
  const outDir = ensureDir(path.join(ctx.buildDir, 'preview'));
  const jobs: any[] = [];
  for (const s of shots) {
    try { jobs.push(shotJob(ctx, s, 'draft')); } catch (e: any) { log.fail(s.id, e.message); }
  }
  const t0 = Date.now();
  const res = await renderShots(jobs, outDir, { cfg, log, force: opts.force, workers: workersFrom(opts, cfg) });
  const wall = (Date.now() - t0) / 1000;
  let frames = 0, secs = 0, renderer = '';
  res.forEach((r, i) => {
    if (r instanceof Error) { log.fail(jobs[i].id, r.message.split('\n')[0]); return; }
    renderer ||= r.renderer;
    if (!r.cached) { frames += r.frames; secs += r.seconds; }
    log.pass(r.id, r.cached ? `${r.frames} frames (cached)` : `${r.frames} frames, ${r.fps.toFixed(2)} fps (load ${r.loadSeconds.toFixed(1)} s)`);
  });

  // the contact sheet: one frame (the middle) per shot, every shot of the video when they all exist
  const sheetDir = ensureDir(path.join(ctx.videoDir, 'preview'));
  const cells: any[] = [];
  for (const s of all) {
    const f = path.join(outDir, `${s.id}.mp4`);
    let src: string | null = null;
    if (fs.existsSync(f)) { try { src = (await grabFrame(f, Math.max(0, probeVideo(f).duration / 2 - 0.02))).toString('base64'); } catch (e: any) { log.write(`${s.id} frame grab: ${e.message}`); } }
    cells.push({ src, label: shotLabel(ctx, s) });
  }
  try {
    const W = jobs[0]?.w ?? 540, H = jobs[0]?.h ?? 960;
    const cellW = Math.round(W / 2), cellH = Math.round(H / 2);
    const jpg = await renderSheet(cfg, { cells, cols: Math.min(6, cells.length), cellW, cellH, labelH: 74, title: `${ctx.project}/${ctx.video} preview (local three.js draft render)` });
    fs.writeFileSync(path.join(sheetDir, 'contact-sheet.jpg'), jpg);
    log.pass('contact sheet', rel(path.join(sheetDir, 'contact-sheet.jpg')));
  } catch (e: any) { log.fail('contact sheet', e.message); }
  await closeStills();

  // preview.mp4: every draft joined (only when every shot has one) + the voice track when it exists
  const files = all.map((s: any) => path.join(outDir, `${s.id}.mp4`));
  if (files.every((f: string) => fs.existsSync(f))) {
    const list = path.join(outDir, 'concat.txt');
    fs.writeFileSync(list, files.map((f: string) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
    const voice = path.join(ctx.buildDir, 'audio', 'voice.wav');
    const out = path.join(sheetDir, 'preview.mp4');
    const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list];
    if (fs.existsSync(voice)) args.push('-i', voice, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '160k');
    // re-encoded at a viewing CRF: the drafts are near-lossless intermediates (grain makes them large)
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(ctx.cfg.video?.preview?.crf ?? 26), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out);
    try {
      await run('ffmpeg', args, { log });
      const p = probeVideo(out);
      const want = files.reduce((n: number, f: string) => n + probeVideo(f).frames, 0);
      log.check(p.frames === want, 'preview.mp4', `${p.frames}/${want} frames, ${p.duration.toFixed(2)} s${fs.existsSync(voice) ? ' + voice' : ' (no voice.wav yet)'} -> ${rel(out)}`);
    } catch (e: any) { log.fail('preview.mp4', e.message); }
  } else log.write('preview.mp4 skipped: not every shot has a draft (run without --only)');

  const extra = [renderer ? `WebGL: ${renderer}` : '', frames ? `draft ${jobs[0]?.w}x${jobs[0]?.h}: ${frames} frames rendered in ${secs.toFixed(1)} s of worker time (${(frames / secs).toFixed(2)} fps per worker), ${wall.toFixed(1)} s wall` : 'all drafts cached'].filter(Boolean);
  return log.summary(extra);
}
