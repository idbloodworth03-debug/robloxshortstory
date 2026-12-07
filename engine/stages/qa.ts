// Stage "qa": the core checks and every cfg.buildFail rule on the built video (engine/qa/stage.py).
//
//   npm run video -- <project> <video-id> qa
// Terminal: PASS/FAIL per check (failures and skips first); qa/qa.json and final/qa-report.md hold the measurements.
import path from 'node:path';
import type { Ctx } from '../lib/project.ts';
import type { Opts } from '../cli.ts';
import { StageLog } from '../lib/log.ts';
import { pyStage } from '../lib/proc.ts';
import { exists, readJson, rel } from '../lib/util.ts';
import { writeCarry } from './export.ts';

export default async function stage(ctx: Ctx, _opts: Opts): Promise<number> {
  const log = new StageLog(ctx.project, ctx.video, 'qa');
  writeCarry(ctx);
  const r = await pyStage(ctx.cfg, 'qa', ctx.buildDir, [], log);
  const file = path.join(ctx.buildDir, 'qa', 'qa.json');
  if (r.code > 1 || !exists(file)) { log.fail('qa', `python stopped (exit ${r.code}); see the log`); return log.summary(); }
  const qa = readJson(file);
  for (const x of qa.results) {
    const detail = `${x.status === 'skip' ? 'SKIPPED: ' : ''}${x.measured ?? ''}`;
    log.check(x.status === 'pass', x.id, detail.length > 220 ? detail.slice(0, 217) + '...' : detail);
  }
  const s = qa.summary;
  return log.summary([`${s.pass}/${s.total} passed, ${s.fail} failed, ${s.skip} skipped; report: ${rel(path.join(ctx.videoDir, 'final', 'qa-report.md'))}`]);
}
