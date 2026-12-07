// Stage "preview": placeholder until the engine part that owns it is built (see engine/CONTRACTS.md, "Stages").
import type { Ctx } from '../lib/project.ts';
import type { Opts } from '../cli.ts';
import { StageLog } from '../lib/log.ts';

export default async function stage(ctx: Ctx, _opts: Opts): Promise<number> {
  const log = new StageLog(ctx.project, ctx.video, 'preview');
  log.fail('preview', 'not built yet');
  return log.summary();
}
