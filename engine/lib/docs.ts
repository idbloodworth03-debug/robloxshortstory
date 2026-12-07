// Generated deliverables: BEAT_SHEET.md, SCRIPT.md and SHOTS.md in projects/<p>/<v>/, from video.yaml and the measured
// timeline (the audio stage calls writeDocs after it rebuilds the timeline). Never hand-edit them: they are rewritten
// on every audio run.
//
//   import { writeDocs } from '../lib/docs.ts';
//   const files = writeDocs(ctx, report);   // report = out/build/.../audio/report.json (optional: voice, speed, ASR)
import path from 'node:path';
import { writeText, rel } from './util.ts';
import { beatSheet } from './timeline.ts';
import type { Ctx } from './project.ts';

const HEAD = (title: string, ctx: Ctx) =>
  `<!-- generated from video.yaml, do not edit (npm run video -- ${ctx.project} ${ctx.video} audio rewrites it) -->\n` +
  `# ${title}: ${ctx.videoSpec.title ?? ctx.video}\n\n`;
const s2 = (x: number) => x.toFixed(2);
const nWords = (s: string) => (s.match(/[A-Za-z0-9']+/g) ?? []).length;
const cell = (s: unknown) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

/** Words per second of each speaker over all their lines (measured clip lengths). */
export function speakerPace(ctx: Ctx): Record<string, { words: number; seconds: number; wps: number }> {
  const out: Record<string, { words: number; seconds: number; wps: number }> = {};
  for (const l of ctx.timeline.lines) {
    const o = (out[l.who] ??= { words: 0, seconds: 0, wps: 0 });
    o.words += nWords(l.text); o.seconds += l.dur;
  }
  for (const o of Object.values(out)) o.wps = o.seconds ? o.words / o.seconds : 0;
  return out;
}

export function writeDocs(ctx: Ctx, report?: any): string[] {
  const tl = ctx.timeline, v = ctx.videoSpec;
  const rep: Record<string, any> = Object.fromEntries((report?.lines ?? []).map((r: any) => [r.id, r]));
  const status = tl.estimated ? '**ESTIMATED** (some lines are not measured yet)' : 'measured from the rendered voice lines';
  const files: string[] = [];
  const put = (name: string, body: string) => { const f = path.join(ctx.videoDir, name); writeText(f, body); files.push(rel(f)); };

  // BEAT_SHEET.md
  const pace = speakerPace(ctx);
  let b = HEAD('Beat sheet', ctx);
  b += `${s2(tl.duration)} s, ${tl.frames} frames at ${tl.fps} fps, ${tl.beats.length} beats, ${tl.lines.length} lines, ${tl.shots.length} shots; times ${status}.\n\n`;
  b += `Pace: ${Object.entries(pace).map(([k, p]) => `${k} ${p.wps.toFixed(2)} w/s (${p.words} words in ${s2(p.seconds)} s)`).join(', ') || 'no lines'}.\n\n`;
  b += '| beat | slot | start | end | length | words | w/s | lines |\n|---|---|---:|---:|---:|---:|---:|---|\n';
  for (const bt of tl.beats) {
    const ls = tl.lines.filter((l) => l.beat === bt.id);
    const words = ls.reduce((n, l) => n + nWords(l.text), 0), speech = ls.reduce((n, l) => n + l.dur, 0);
    b += `| ${bt.id} | ${cell(bt.label)} | ${s2(bt.start)} | ${s2(bt.end)} | ${s2(bt.end - bt.start)} | ${words} | ${speech ? (words / speech).toFixed(2) : '-'} | ${cell(ls.map((l) => `${l.who}: ${l.text}`).join(' / '))} |\n`;
  }
  b += '\n```\n' + beatSheet(tl) + '\n```\n';
  put('BEAT_SHEET.md', b);

  // SCRIPT.md
  let s = HEAD('Script', ctx);
  s += `Every spoken line with its speaker, place on the timeline and how it was voiced. Times ${status}.\n\n`;
  for (const bt of tl.beats) {
    s += `## ${bt.id}${bt.label ? ` (${bt.label})` : ''}: ${s2(bt.start)}-${s2(bt.end)} s\n\n`;
    const ls = tl.lines.filter((l) => l.beat === bt.id);
    if (!ls.length) s += '_(no lines)_\n\n';
    for (const l of ls) {
      const r = rep[l.id];
      const wps = l.dur ? (nWords(l.text) / l.dur).toFixed(2) : '-';
      s += `- **${l.id}** ${l.who.toUpperCase()} (${s2(l.t0)}-${s2(l.t1)} s, ${s2(l.dur)} s, ${wps} w/s): "${l.text}"\n`;
      if (r) s += `  - voice ${r.voice}; ASR ${(r.match * 100).toFixed(0)}% heard "${r.heard}"${r.notes?.length ? `; ${r.notes.join('; ')}` : ''}\n`;
    }
    s += '\n';
  }
  put('SCRIPT.md', s);

  // SHOTS.md
  let h = HEAD('Shots', ctx);
  h += `${tl.shots.length} shots; times ${status}.\n\n| shot | start | end | frames | beats | set | camera | light |\n|---|---:|---:|---:|---|---|---|---|\n`;
  const specs: any[] = ctx.resolved.shots ?? [];
  for (const sh of specs) {
    const cam = sh.camera ? `${sh.camera.preset ?? ''}${sh.camera.on ? ' on ' + sh.camera.on : ''}` : '';
    const set = typeof sh.set === 'string' ? sh.set : sh.set?.kit ?? '';
    h += `| ${sh.id} | ${s2(sh.start)} | ${s2(sh.end)} | ${sh.frames} | ${cell((sh.beats ?? []).join(' '))} | ${cell(set)} | ${cell(cam)} | ${cell(sh.light?.rig)} |\n`;
  }
  for (const sh of specs) {
    const acts = sh.actions ?? [];
    if (!acts.length && !sh.fx?.length) continue;
    h += `\n### ${sh.id}\n`;
    for (const a of acts) h += `- ${typeof a.at === 'number' ? `+${s2(a.at)} s` : ''}${a.at_src ? ` (${a.at_src})` : ''}: ${a.who ?? ''} ${a.do}${a.target ? ' ' + a.target : ''}${a.name ? ' ' + a.name : ''}\n`;
    for (const f of sh.fx ?? []) h += `- fx ${f.do}${typeof f.at === 'number' ? ` at +${s2(f.at)} s` : ''}${f.at_src ? ` (${f.at_src})` : ''}\n`;
  }
  put('SHOTS.md', h);
  return files;
}
