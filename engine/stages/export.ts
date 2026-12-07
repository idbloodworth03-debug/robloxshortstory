// Stage "export": join the rendered clips, apply the 2D edit fx, draw the overlays and spoken captions, encode per
// cfg.export (Part G) and mux the mix -> projects/<p>/<v>/final/<project>-<video>.mp4 + final/keyframes.jpg.
//
//   npm run video -- <project> <video-id> export
// Node reads projects/<p>/carry.yaml (the tally etc. carried from the previous video; Python has no YAML) into
// out/build/<p>/<v>/carry.json, then runs engine/export/stage.py. Terminal: clips, picture fps, final size, problems.
import path from 'node:path';
import type { Ctx } from '../lib/project.ts';
import type { Opts } from '../cli.ts';
import { StageLog } from '../lib/log.ts';
import { pyStage } from '../lib/proc.ts';
import { exists, readJson, readYaml, writeJson, rel } from '../lib/util.ts';

/** projects/<p>/carry.yaml -> <build>/carry.json (empty object when there is none). Shared with the qa stage. */
export function writeCarry(ctx: Ctx): string {
  const src = path.join(ctx.projectDir, 'carry.yaml');
  const out = path.join(ctx.buildDir, 'carry.json');
  writeJson(out, exists(src) ? readYaml(src) ?? {} : {});
  return out;
}

export default async function stage(ctx: Ctx, _opts: Opts): Promise<number> {
  const log = new StageLog(ctx.project, ctx.video, 'export');
  writeCarry(ctx);
  const r = await pyStage(ctx.cfg, 'export', ctx.buildDir, [], log);
  const repFile = path.join(ctx.buildDir, 'edit', 'export.json');
  if (r.code > 1 || !exists(repFile)) { log.fail('export', `python stopped (exit ${r.code}); see the log`); return log.summary(); }
  const rep = readJson(repFile);
  log.check(rep.frames_out === rep.frames, 'picture', `${rep.frames_out}/${rep.frames} frames at ${rep.fps} fps (edit/picture.mp4)`);
  log.check(!rep.fails.length, 'final', `${rel(rep.final)} ${rep.mb.toFixed(2)} MB${rep.audio ? ' with the mix' : ''}`);
  if (!rep.audio) log.fail('sound', 'no mix/mix.wav yet: the final MP4 is picture only (run the mix stage, then export again)');
  log.check(!rep.problems.length, 'overlays', rep.problems.length ? rep.problems.slice(0, 4).join('; ') : `${rep.captions} caption chunks, every overlay built`);
  for (const f of rep.fails) log.fail('export', f);
  for (const n of rep.notes) log.write(`note: ${n}`);
  return log.summary([`key frames: ${rep.sheet.map((s: string) => rel(s)).join(', ')}`]);
}
