// Stage "thumb": the thumbnail / cover. Node renders the 3D still from video.yaml `thumb:` (the shot's own job at
// thumb.at, with an optional camera-only change in thumb.camera), Python grades it and adds the hook, badge and ring.
//
//   npm run video -- <project> <video-id> thumb
//   thumb: { shot: S15, at: 0.5, hook: ["DON'T STEP", 'OUTSIDE'], badge: 'PART 4', ring: brody, camera?: { params: {...} } }
// Writes out/build/<p>/<v>/thumb/still.png + still.tracks.json, then projects/<p>/<v>/thumb/thumbnail.jpg and
// thumbnail-previews.png (engine/export/thumb.py).
import fs from 'node:fs';
import path from 'node:path';
import type { Ctx } from '../lib/project.ts';
import type { Opts } from '../cli.ts';
import { StageLog } from '../lib/log.ts';
import { pyStage } from '../lib/proc.ts';
import { deepMerge, ensureDir, exists, readJson, rel, writeJson } from '../lib/util.ts';
import { shotJob } from '../render/jobs.ts';
import { renderStillWithTracks, closeStills } from '../render/still.ts';

export default async function stage(ctx: Ctx, _opts: Opts): Promise<number> {
  const log = new StageLog(ctx.project, ctx.video, 'thumb');
  const th = ctx.resolved.thumb;
  const shot = (ctx.resolved.shots ?? []).find((s: any) => s.id === th?.shot);
  if (!th || !shot) { log.fail('thumb', th ? `thumb.shot ${th.shot} is not a shot` : 'no thumb: block in video.yaml'); return log.summary(); }
  const dir = ensureDir(path.join(ctx.buildDir, 'thumb'));
  const job = shotJob(ctx, shot, 'full');
  if (th.camera) job.camera = deepMerge(job.camera, th.camera); // camera only (Part I): the scene is never changed
  const at = Math.min(Math.max(0, +th.at || 0), shot.dur - 1 / (ctx.cfg.video?.fps ?? 30));
  const t0 = Date.now();
  try {
    const { image, tracks } = await renderStillWithTracks(job, at, [job.w, job.h], { log });
    fs.writeFileSync(path.join(dir, 'still.png'), image);
    writeJson(path.join(dir, 'still.tracks.json'), tracks);
  } catch (e: any) {
    log.fail('still', e.message.split('\n')[0]);
    await closeStills();
    return log.summary();
  } finally { await closeStills(); }
  log.pass('still', `${th.shot} at ${at.toFixed(2)} s, ${job.w}x${job.h} (${((Date.now() - t0) / 1000).toFixed(1)} s; local three.js render)`);
  const r = await pyStage(ctx.cfg, 'thumb', ctx.buildDir, [], log);
  const rep = path.join(dir, 'thumb.json');
  if (r.code > 1 || !exists(rep)) { log.fail('thumbnail', `python stopped (exit ${r.code}); see the log`); return log.summary(); }
  for (const c of readJson(rep).checks) log.check(c.ok, c.label, c.detail);
  const out = path.join(ctx.videoDir, 'thumb');
  return log.summary([`${rel(path.join(out, 'thumbnail.jpg'))}, ${rel(path.join(out, 'thumbnail-previews.png'))}`]);
}
