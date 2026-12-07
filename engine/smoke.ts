#!/usr/bin/env node
// npm run smoke [-- --draft]
//
// Proves the engine end to end on this machine, through the same code the stages use (projects/_smoke/smoke/video.yaml):
//   1. one 30-word Kokoro line: the audio stage (render, clean, align, measure)
//   2. one figure still in day light and one in night light: shotJob + renderStill
//   3. one 2 s clip: renderShots (three.js frames piped to ffmpeg), checked with ffprobe
// Reports the WebGL renderer (GPU or SwiftShader) and the measured fps. Outputs go to projects/_smoke/smoke/preview/.
// --draft renders the clip at preview size (cfg.video.preview) instead of export size.
import fs from 'node:fs';
import path from 'node:path';
import { loadCtx, writeResolved } from './lib/project.ts';
import { StageLog } from './lib/log.ts';
import { ensureDir, readJson, rel } from './lib/util.ts';
import { probeVideo, runSync } from './lib/proc.ts';
import { shotJob } from './render/jobs.ts';
import { renderStill, closeStills } from './render/still.ts';
import { renderShots } from './render/clip.ts';

const P = '_smoke', V = 'smoke';
const draft = process.argv.includes('--draft');

async function main(): Promise<number> {
  const log = new StageLog(P, V, 'smoke');
  const extra: string[] = [];

  // 1. the 30-word line through the audio stage
  let ctx = await loadCtx(P, V);
  writeResolved(ctx);
  let t0 = Date.now();
  const audio = await (await import('./stages/audio.ts')).default(ctx, { args: [] });
  const m = readJson(path.join(ctx.buildDir, 'audio', 'measured.json'))?.lines?.L01;
  const words = String(ctx.videoSpec.beats[0].lines[0].text).split(/\s+/).length;
  log.check(audio === 0 && !!m, 'kokoro-line', m ? `${words} words -> ${m.dur.toFixed(3)} s, ${m.voice}, ASR match ${Math.round(m.match * 100)}%, ${((Date.now() - t0) / 1000).toFixed(1)} s`
    : 'audio stage failed (see out/logs/_smoke/smoke/audio.log)');

  // 2. day and night stills of the same shot (the timeline is now measured)
  ctx = await loadCtx(P, V);
  writeResolved(ctx);
  const shot = ctx.resolved.shots[0];
  const out = ensureDir(path.join(ctx.videoDir, 'preview'));
  const looks: [string, any][] = [['day', shot], ['night', { ...shot, set: 'night', light: { rig: 'night.practical' } }]];
  let renderer = '';
  for (const [name, s] of looks) {
    t0 = Date.now();
    try {
      const jpg = await renderStill(shotJob(ctx, s, 'full'), 1.0, undefined, { image: 'jpeg' });
      const f = path.join(out, `still-${name}.jpg`);
      fs.writeFileSync(f, jpg);
      log.pass(`still-${name}`, `${rel(f)} (${s.set} / ${s.light.rig}), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    } catch (e: any) { log.fail(`still-${name}`, e.message.split('\n')[0]); }
  }
  await closeStills();

  // 3. a 2 s clip through the clip renderer and ffmpeg
  const fps = ctx.cfg.video?.fps ?? 30;
  const job = { ...shotJob(ctx, shot, 'full'), id: 'smoke-2s', frames: 2 * fps, dur: 2, t0: 0, f0: 0 };
  if (draft) { const sc = ctx.cfg.video?.preview?.scale ?? 0.5; job.w = Math.round(job.w * sc / 2) * 2; job.h = Math.round(job.h * sc / 2) * 2; job.scale = 1; job.quality = 'draft'; }
  t0 = Date.now();
  const [r] = await renderShots([job], ensureDir(path.join(ctx.buildDir, 'smoke')), { cfg: ctx.cfg, force: true, workers: 1, cache: false });
  if (r instanceof Error) log.fail('clip-2s', r.message.split('\n')[0]);
  else {
    renderer = r.renderer;
    const p = probeVideo(r.file);
    const dst = path.join(out, 'clip-2s.mp4');
    // the clip cache keeps a near-lossless intermediate; the copy shown to people is a normal delivery encode
    runSync('ffmpeg', ['-v', 'error', '-y', '-i', r.file, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst]);
    log.check(p.frames === job.frames && Math.abs(p.duration - 2) < 0.05, 'clip-2s',
      `${rel(dst)}: ${p.frames}/${job.frames} frames, ${p.duration.toFixed(2)} s, ${p.w}x${p.h}, ${r.fps.toFixed(2)} fps render, ${((Date.now() - t0) / 1000).toFixed(1)} s wall`);
  }
  if (renderer) extra.push(`renderer: ${/swiftshader|llvmpipe|software/i.test(renderer) ? 'SwiftShader (no GPU found)' : 'GPU'}: ${renderer}`);
  return log.summary(extra);
}

main().then((c) => process.exit(c)).catch((e) => { console.error(`FAIL ${e?.message ?? e}`); process.exit(1); });
