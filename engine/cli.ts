#!/usr/bin/env node
// npm run video -- <project> <video-id> <stage> [--only S01,S03] [--force]
//
// Stages: audio | preview | render | mix | qa | export | thumb | all
//   all = audio, render, mix, export, qa, thumb (preview is the look check you run on its own)
// Each stage prints a short PASS/FAIL summary; the full log is in out/logs/<project>/<video>/<stage>.log.
import { loadCtx, writeResolved } from './lib/project.ts';

export type Opts = { only?: string[]; force?: boolean; args: string[] };

const STAGES = ['audio', 'preview', 'render', 'mix', 'qa', 'export', 'thumb'];
const ALL = ['audio', 'render', 'mix', 'export', 'qa', 'thumb'];

function usage(msg?: string): never {
  if (msg) console.error(msg);
  console.error('usage: npm run video -- <project> <video-id> <audio|preview|render|mix|qa|export|thumb|all> [--only S01,S02] [--force]');
  process.exit(2);
}

async function main() {
  const argv = process.argv.slice(2);
  const [project, video, stage] = argv;
  if (!project || !video || !stage) usage();
  if (stage !== 'all' && !STAGES.includes(stage)) usage(`unknown stage "${stage}"`);
  const opts: Opts = { args: [] };
  for (let i = 3; i < argv.length; i++) {
    if (argv[i] === '--only') opts.only = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (argv[i] === '--force') opts.force = true;
    else opts.args.push(argv[i]);
  }
  for (const s of stage === 'all' ? ALL : [stage]) {
    const ctx = await loadCtx(project, video); // reloaded per stage: the audio stage changes the timeline
    if (ctx.problems.length) {
      console.log(`${s === 'audio' ? 'WARN' : 'FAIL'} ${project}/${video}: ${ctx.problems.length} problem(s) in video.yaml`);
      for (const p of ctx.problems.slice(0, 20)) console.log(`  - ${p}`);
      if (s !== 'audio') process.exit(1);
    }
    writeResolved(ctx);
    const mod = await import(`./stages/${s}.ts`);
    const code: number = await mod.default(ctx, opts);
    if (code !== 0) process.exit(code);
  }
}

main().catch((e) => { console.error(`FAIL ${e?.message ?? e}`); if (process.env.DEBUG) console.error(e?.stack); process.exit(1); });
