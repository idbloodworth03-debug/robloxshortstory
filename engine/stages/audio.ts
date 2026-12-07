// Stage "audio": render, clean and align every voice line (Python, cached), rebuild the timeline from the measured
// clips, write the voice track and the generated docs (BEAT_SHEET.md, SCRIPT.md, SHOTS.md).
//
//   npm run video -- <project> <video-id> audio [--force] [--verbose]
//   --force re-renders every line (ignores cache/tts/lines); --verbose prints the full beat sheet.
// Terminal: lines, cached vs rendered, runtime, words/s per speaker, lines the ASR heard below cfg.qa.asrMatch and the
// beats that moved more than cfg.timing.beatMovedWarn (the full beat sheet only then); the log has everything.
import path from 'node:path';
import type { Ctx } from '../lib/project.ts';
import type { Opts } from '../cli.ts';
import { StageLog } from '../lib/log.ts';
import { loadCtx, writeResolved } from '../lib/project.ts';
import { pyStage } from '../lib/proc.ts';
import { readJson, exists } from '../lib/util.ts';
import { beatSheet, movedBeats } from '../lib/timeline.ts';
import { writeDocs, speakerPace } from '../lib/docs.ts';

export default async function stage(ctx: Ctx, opts: Opts): Promise<number> {
  const log = new StageLog(ctx.project, ctx.video, 'audio');
  const verbose = opts.args.includes('--verbose');
  const prev = ctx.timeline; // the timeline before this run (estimated, or from the previous measurements)

  const r1 = await pyStage(ctx.cfg, 'audio', ctx.buildDir, opts.force ? ['--force'] : [], log);
  const repFile = path.join(ctx.buildDir, 'audio', 'report.json');
  if (r1.code > 1 || !exists(repFile)) { log.fail('lines', `python crashed (exit ${r1.code}); see the log`); return log.summary(); }
  const rep = readJson(repFile);
  log.check(!rep.errors.length, 'lines', `${rep.lines.length} lines: ${rep.rendered} rendered, ${rep.cached} cached (${rep.tts_renders} Kokoro renders, ${rep.seconds} s)`);
  for (const e of rep.errors) log.fail('line', e);

  const next = await loadCtx(ctx.project, ctx.video); // now built from audio/measured.json
  writeResolved(next);
  log.check(!next.timeline.estimated, 'timeline', next.timeline.estimated ? 'still estimated (a line failed)' : `measured: ${next.timeline.duration.toFixed(2)} s, ${next.timeline.frames} frames`);
  if (next.problems.length) log.fail('video.yaml', next.problems.slice(0, 6).join('; '));

  const r2 = await pyStage(next.cfg, 'voicetrack', next.buildDir, [], log);
  log.check(r2.code === 0, 'voice.wav', r2.code === 0 ? 'every line placed at its t0' : 'a line runs past the end (see the log)');

  const files = writeDocs(next, rep);
  log.pass('docs', files.map((f) => path.basename(f)).join(', '));

  const extra: string[] = [];
  const pace = speakerPace(next);
  extra.push(`runtime ${next.timeline.duration.toFixed(2)} s (${next.timeline.frames} frames); w/s: ${Object.entries(pace).map(([k, p]) => `${k} ${p.wps.toFixed(2)}`).join(', ')}`);
  const asrMin = next.cfg.qa?.asrMatch ?? 0.99;
  const low = rep.lines.filter((l: any) => l.match < asrMin);
  for (const l of low) extra.push(`ASR ${(l.match * 100).toFixed(0)}% on ${l.id} (${l.who}): "${l.text}" heard "${l.heard}"`);
  for (const l of rep.lines.filter((x: any) => x.notes?.length)) log.write(`${l.id}: ${l.notes.join('; ')}`);

  const moved = movedBeats(prev, next.timeline, next.cfg.timing.beatMovedWarn);
  const sheet = beatSheet(next.timeline);
  log.write('', sheet);
  if (moved.length) extra.push(`${moved.length} beat(s) moved more than ${next.cfg.timing.beatMovedWarn} s${prev.estimated ? ' vs the word-count estimate' : ''}: ${moved.join(', ')}`);
  else extra.push(`no beat moved more than ${next.cfg.timing.beatMovedWarn} s`);
  if (moved.length || verbose) extra.push('', ...sheet.split('\n'));
  return log.summary(extra);
}
