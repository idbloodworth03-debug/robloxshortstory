// Stage "render": every shot at full quality (export size, cfg.video.fps, cfg.render) into
// out/build/<p>/<v>/clips/<shot>.mp4 + <shot>.tracks.json. Only shots whose content hash changed are rendered
// (cache/shots/); --force renders them anyway, --only S01,S03 limits the shots, --workers N sets the parallel workers.
// Every clip's frame count is checked against the shot (f1 - f0).
import path from 'node:path';
import type { Ctx } from '../lib/project.ts';
import type { Opts } from '../cli.ts';
import { StageLog } from '../lib/log.ts';
import { ensureDir } from '../lib/util.ts';
import { probeVideo } from '../lib/proc.ts';
import { shotJob } from '../render/jobs.ts';
import { renderShots } from '../render/clip.ts';
import { workersFrom } from './preview.ts';

export default async function stage(ctx: Ctx, opts: Opts): Promise<number> {
  const log = new StageLog(ctx.project, ctx.video, 'render');
  const cfg = ctx.cfg;
  const shots = (ctx.resolved.shots ?? []).filter((s: any) => !opts.only || opts.only.includes(s.id));
  const outDir = ensureDir(path.join(ctx.buildDir, 'clips'));
  const jobs: any[] = [];
  for (const s of shots) {
    try { jobs.push(shotJob(ctx, s, 'full')); } catch (e: any) { log.fail(s.id, e.message); }
  }
  const t0 = Date.now();
  const res = await renderShots(jobs, outDir, { cfg, log, force: opts.force, workers: workersFrom(opts, cfg) });
  const wall = (Date.now() - t0) / 1000;
  let frames = 0, secs = 0, renderer = '';
  res.forEach((r, i) => {
    if (r instanceof Error) { log.fail(jobs[i].id, r.message.split('\n')[0]); return; }
    renderer ||= r.renderer;
    const p = probeVideo(r.file);
    const ok = p.frames === jobs[i].frames && p.w === jobs[i].w && p.h === jobs[i].h;
    if (!r.cached) { frames += r.frames; secs += r.seconds; }
    log.check(ok, r.id, `${p.frames}/${jobs[i].frames} frames ${p.w}x${p.h}${r.cached ? ' (cached)' : `, ${r.fps.toFixed(2)} fps, ${r.subframes.toFixed(1)} sub-frames/frame`}`);
  });
  const extra = [renderer ? `WebGL: ${renderer}` : '',
    frames ? `full ${jobs[0]?.w}x${jobs[0]?.h}: ${frames} frames in ${secs.toFixed(1)} s of worker time (${(frames / secs).toFixed(2)} fps per worker), ${wall.toFixed(1)} s wall` : 'all clips cached'].filter(Boolean);
  return log.summary(extra);
}
