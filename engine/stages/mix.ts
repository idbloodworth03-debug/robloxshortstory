// Stage "mix": voices, sfx, ambience and music on three stems, ducking, silences and the master (Python, engine/audio/mix.py).
//
//   npm run video -- <project> <video-id> mix
// Writes mix/mix.wav (48 kHz 24-bit stereo, the picture's length), mix/stems/{voice,fx,music}.wav and mix/cues.json.
// Terminal: integrated LUFS, true peak, master gain and limiting, music under the voice per line, and every failed rule;
// the log has every cue.
import path from 'node:path';
import type { Ctx } from '../lib/project.ts';
import type { Opts } from '../cli.ts';
import { StageLog } from '../lib/log.ts';
import { pyStage } from '../lib/proc.ts';
import { readJson, exists } from '../lib/util.ts';

export default async function stage(ctx: Ctx, opts: Opts): Promise<number> {
  const log = new StageLog(ctx.project, ctx.video, 'mix');
  if (!exists(path.join(ctx.buildDir, 'audio', 'measured.json'))) { log.fail('voices', 'no audio/measured.json: run the audio stage first'); return log.summary(); }
  if (ctx.timeline.estimated) log.write('WARN timeline estimated (a line has no measurement): the mix follows the word-count estimate');

  const r = await pyStage(ctx.cfg, 'mix', ctx.buildDir, opts.args, log);
  const file = path.join(ctx.buildDir, 'mix', 'cues.json');
  if (r.code > 1 || !exists(file)) { log.fail('mix', `python crashed (exit ${r.code}); see the log`); return log.summary(); }
  const doc = readJson(file);
  const M = ctx.cfg.mix, S = ctx.cfg.sound;
  const fm = doc.master.measured_file;
  const errs: string[] = doc.errors;
  const has = (re: RegExp) => errs.filter((e) => re.test(e));

  log.check(Math.abs(fm.I - M.lufs) <= M.lufsTol, 'loudness', `${fm.I.toFixed(2)} LUFS integrated (target ${M.lufs} +- ${M.lufsTol}); LRA ${fm.LRA.toFixed(1)} LU`);
  log.check(fm.TP <= M.truePeakWav + 0.05, 'true peak', `${fm.TP.toFixed(2)} dBTP (ceiling ${M.truePeakWav}); master ${doc.master.gain_db >= 0 ? '+' : ''}${doc.master.gain_db} dB, limiter ${doc.master.limiter_max_gr_db} dB, ${doc.master.passes} pass(es)`);
  const rng = doc.music_under_voice_range_db;
  const muv = has(/music .* under the voice/);
  log.check(!muv.length, 'music under voice', rng ? `${rng[0].toFixed(1)}-${rng[1].toFixed(1)} dB under every line (rule ${S.musicUnderVoiceDb.join('-')})` : 'no music under any line');
  for (const e of muv) log.fail('music under voice', e);
  const stems = has(/^stem /);
  log.check(!stems.length, 'stems', Object.entries(doc.stem_peaks_dbfs).map(([k, v]) => `${k} ${v}`).join(', ') + ' dBFS peak');
  for (const e of stems) log.fail('stems', e);
  const sil = has(/^silence /);
  if (doc.silences.length || sil.length) log.check(!sil.length, 'silences', `${doc.silences.length} window(s), fx and music exactly 0`);
  const cues = has(/^(sfx|ambience|music)\[|^sfx /);
  const nSfx = doc.cues.filter((c: any) => c.kind === 'sfx').length, nMus = doc.cues.filter((c: any) => c.kind === 'music').length;
  const nAmb = doc.cues.filter((c: any) => c.kind === 'ambience').length;
  log.check(!cues.length, 'cues', `${nSfx} sfx, ${nAmb} ambience, ${nMus} music; ${doc.hard_cuts.length} hard cut(s)`);
  for (const e of cues) log.fail('cue', e);
  for (const e of has(/^integrated|^true peak/)) log.write(e);

  const quiet: any[] = doc.cues.filter((c: any) => c.kind === 'sfx' && c.audible_db != null && c.audible_db < S.audibilityDb);
  for (const c of quiet) log.write(`WARN audibility ${c.id} at ${c.t.toFixed(2)} s stands only ${c.audible_db} dB out of the mix (E2: +${S.audibilityDb} in some band)`);
  for (const c of doc.cues) log.write(`${c.kind.padEnd(8)} ${String(c.id).padEnd(16)} ${c.t.toFixed(3)}-${c.end.toFixed(3)} s peak ${c.peak_dbfs} dBFS` +
    (c.audible_db != null ? `, +${c.audible_db} dB @ ${c.audible_band_hz} Hz` : '') + (c.note ? ` (${c.note})` : ''));
  for (const l of doc.lines) log.write(`${l.line} ${l.who}: voice ${l.voice_rms_db} dB, music ${l.music_under_voice_db ?? '-'} dB under, fx ${l.fx_under_voice_db ?? '-'} dB under`);
  if (doc.music_duck_adjustments.length) log.write(`music held in range at: ${doc.music_duck_adjustments.join(', ')}`);

  const extra = [`mix.wav ${doc.duration.toFixed(3)} s (${doc.samples} samples at ${doc.sr} Hz), stems in mix/stems/, cue sheet mix/cues.json`];
  for (const l of doc.lines) if (l.music_under_voice_db != null) extra.push(`${l.line}: music ${l.music_under_voice_db.toFixed(1)} dB under the voice${l.faint_only ? ' (faint bed)' : ''}`);
  return log.summary(extra);
}
