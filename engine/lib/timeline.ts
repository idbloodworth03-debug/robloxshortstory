// The timeline: beats, lines and shots laid out in seconds and frames from the measured voice clips
// (or from word-count estimates before the audio stage has run).
//
// Layout of one beat (all numbers from config.timing unless the beat overrides them):
//   start = previous beat's end
//   first line at start + lead; each later line after `pause_before` (default timing.lineGap)
//   end = last line end + tail + hold   (a beat with no lines lasts `dur` seconds)
//   end = max(end, start + min)          when the beat sets `min`
import { anchorSeconds } from './anchors.ts';

export type Word = { w: string; t0: number; t1: number };
export type TLine = { id: string; beat: string; who: string; text: string; t0: number; t1: number; f0: number; f1: number;
  dur: number; estimated: boolean; words: Word[]; wav?: string };
export type TBeat = { id: string; label?: string; start: number; end: number; f0: number; f1: number; lines: string[] };
export type TShot = { id: string; start: number; end: number; f0: number; f1: number; frames: number; beats: string[] };
export type Timeline = { fps: number; w: number; h: number; aspect: string; duration: number; frames: number;
  estimated: boolean; beats: TBeat[]; lines: TLine[]; shots: TShot[]; marks: Record<string, number> };

export type Measured = { lines: Record<string, { dur: number; wav?: string; words?: Word[] }> };

const nWords = (s: string) => (s.match(/[A-Za-z0-9']+/g) ?? []).length;

/** Estimated words with even spacing, so word anchors work before the audio stage. */
function estimateWords(text: string, dur: number): Word[] {
  const ws = text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
  const letters = ws.map((w) => Math.max(2, w.replace(/[^A-Za-z0-9]/g, '').length + 1));
  const total = letters.reduce((a, b) => a + b, 0);
  let t = 0;
  return ws.map((w, i) => { const d = (dur * letters[i]) / total; const o = { w, t0: t, t1: t + d * 0.85 }; t += d; return o; });
}

export function buildTimeline(video: any, cfg: any, measured?: Measured): Timeline {
  const fps = cfg.video.fps;
  const aspect = video.aspect ?? cfg.video.aspect;
  const [w, h] = cfg.video.sizes[aspect];
  const T = cfg.timing;
  const f = (t: number) => Math.round(t * fps);
  const beats: TBeat[] = [], lines: TLine[] = [];
  let estimated = false, t = 0;

  for (const b of video.beats ?? []) {
    const start = t;
    const ls = b.lines ?? [];
    let cur = start + (b.lead ?? T.beatLead);
    ls.forEach((l: any, i: number) => {
      if (i > 0) cur += l.pause_before ?? T.lineGap;
      else if (l.pause_before) cur += l.pause_before;
      const m = measured?.lines?.[l.id];
      const wps = l.wps ?? T.estimateWps;
      const dur = m?.dur ?? nWords(l.text) / wps + 0.12;
      if (!m) estimated = true;
      const words = m?.words?.length ? m.words : estimateWords(l.text, dur);
      lines.push({ id: l.id, beat: b.id, who: l.who, text: l.text, t0: cur, t1: cur + dur, f0: f(cur), f1: f(cur + dur), dur,
        estimated: !m, wav: m?.wav, words: words.map((x) => ({ w: x.w, t0: cur + x.t0, t1: cur + x.t1 })) });
      cur += dur;
    });
    let end = ls.length ? cur + (b.tail ?? T.beatTail) + (b.hold ?? 0) : start + (b.dur ?? T.silentBeat);
    if (b.min) end = Math.max(end, start + b.min);
    beats.push({ id: b.id, label: b.label, start, end, f0: f(start), f1: f(end), lines: ls.map((l: any) => l.id) });
    t = end;
  }
  const duration = t + (video.tail ?? 0);
  const tl: Timeline = { fps, w, h, aspect, duration, frames: f(duration), estimated, beats, lines, shots: [], marks: {} };

  // named marks (any anchor), usable by later anchors
  for (const [k, v] of Object.entries(video.marks ?? {})) tl.marks[k] = anchorSeconds(v as any, tl);

  // shots: explicit from/to, else their beats, else they butt against their neighbours
  const specs = video.shots ?? [];
  const starts: (number | undefined)[] = specs.map((s: any, i: number) =>
    s.from !== undefined ? anchorSeconds(s.from, tl) : s.beats?.length ? tl.beats.find((b) => b.id === s.beats[0])?.start : i === 0 ? 0 : undefined);
  const ends: (number | undefined)[] = specs.map((s: any) =>
    s.to !== undefined ? anchorSeconds(s.to, tl) : s.beats?.length ? tl.beats.find((b) => b.id === s.beats[s.beats.length - 1])?.end : undefined);
  specs.forEach((s: any, i: number) => {
    const start = starts[i] ?? ends[i - 1] ?? 0;
    const end = ends[i] ?? starts[i + 1] ?? (i === specs.length - 1 ? duration : start);
    const beatsIn = tl.beats.filter((b) => b.end > start + 1e-6 && b.start < end - 1e-6).map((b) => b.id);
    tl.shots.push({ id: s.id, start, end, f0: f(start), f1: f(end), frames: f(end) - f(start), beats: s.beats ?? beatsIn });
  });
  return tl;
}

/** Problems with the shot list: gaps, overlaps, empty shots, unknown ids. */
export function timelineProblems(tl: Timeline, video: any): string[] {
  const p: string[] = [];
  const ids = new Set<string>();
  for (const x of [...(video.beats ?? []), ...(video.beats ?? []).flatMap((b: any) => b.lines ?? []), ...(video.shots ?? [])]) {
    if (!x.id) p.push(`an item has no id: ${JSON.stringify(x).slice(0, 80)}`);
    else if (ids.has(x.id)) p.push(`duplicate id ${x.id}`); else ids.add(x.id);
  }
  tl.shots.forEach((s, i) => {
    if (s.frames <= 0) p.push(`${s.id} has ${s.frames} frames`);
    const prevEnd = i === 0 ? 0 : tl.shots[i - 1].f1;
    if (s.f0 !== prevEnd) p.push(`${s.id} starts on frame ${s.f0} but the previous shot ends on ${prevEnd} (${s.f0 > prevEnd ? 'gap' : 'overlap'})`);
  });
  if (tl.shots.length && tl.shots[tl.shots.length - 1].f1 !== tl.frames) p.push(`the last shot ends on frame ${tl.shots[tl.shots.length - 1].f1}, the video on ${tl.frames}`);
  return p;
}

/** Beats whose start moved by more than `limit` seconds since the previous timeline. */
export function movedBeats(prev: Timeline | undefined, next: Timeline, limit: number): string[] {
  if (!prev) return [];
  return next.beats.flatMap((b) => {
    const o = prev.beats.find((x) => x.id === b.id);
    return o && Math.abs(o.start - b.start) > limit ? [`${b.id} moved ${(b.start - o.start >= 0 ? '+' : '')}${(b.start - o.start).toFixed(2)} s`] : [];
  });
}

/** The beat sheet as plain text (terminal + BEAT_SHEET.md). */
export function beatSheet(tl: Timeline): string {
  const rows = tl.beats.map((b) => {
    const ls = tl.lines.filter((l) => l.beat === b.id);
    const words = ls.reduce((n, l) => n + nWords(l.text), 0);
    const speech = ls.reduce((n, l) => n + l.dur, 0);
    const wps = speech ? (words / speech).toFixed(2) : '-';
    return `${b.id.padEnd(5)} ${b.start.toFixed(2).padStart(6)}-${b.end.toFixed(2).padEnd(6)} ${(b.end - b.start).toFixed(2).padStart(5)} s  ${String(words).padStart(3)} w  ${wps.padStart(4)} w/s  ${b.label ?? ''}  ${ls.map((l) => `${l.who}: ${l.text}`).join(' / ')}`;
  });
  return [`${tl.duration.toFixed(2)} s, ${tl.frames} frames${tl.estimated ? ' (ESTIMATED: run the audio stage for measured times)' : ''}`, ...rows].join('\n');
}
