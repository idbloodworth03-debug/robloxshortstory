// Time anchors: every time in video.yaml is either a number (seconds) or an anchor string tied to the voice track,
// so shots, sound and overlays follow the lines when a voice is re-rendered.
//
//   start | end                     the video's first / last instant
//   B03 | L05 | S02                 a beat, line or shot start (any id in beats, lines, shots or marks)
//   B03.end | L05.end | S02.mid     its end / middle (.start is the default)
//   L05@door | L05@door.end         the first word "door" in line L05 (case and punctuation ignored): onset / end
//   L05#3 | L05#3.end               the 3rd word of line L05 (1-based)
//   any of the above +0.25 / -0.1   offset in seconds
//   12.5                            absolute seconds (global lists) or seconds from the shot start (inside a shot)
import type { Timeline } from './timeline.ts';

const RX = /^\s*([A-Za-z_][\w-]*|start|end)(?:(@)([^#.+\-\s]+)|#(\d+))?(?:\.(start|end|mid))?\s*(?:([+-])\s*(\d+(?:\.\d+)?))?\s*$/;
const normWord = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '').replace(/'/g, '');

export function anchorSeconds(a: string | number, tl: Timeline): number {
  if (typeof a === 'number') return a;
  const s = String(a).trim();
  if (/^[+-]?\d+(\.\d+)?$/.test(s)) return Number(s);
  const m = RX.exec(s);
  if (!m) throw new Error(`bad time anchor "${s}"`);
  const [, id, at, word, nth, part, sign, off] = m;
  let t: number;
  if (id === 'start') t = 0;
  else if (id === 'end') t = tl.duration;
  else if (at || nth) {
    const line = tl.lines.find((l) => l.id === id);
    if (!line) throw new Error(`anchor "${s}": no line ${id}`);
    const ws = line.words ?? [];
    let w;
    if (nth) w = ws[Number(nth) - 1];
    else w = ws.find((x) => normWord(x.w) === normWord(word));
    if (!w) throw new Error(`anchor "${s}": line ${id} has no word ${nth ? '#' + nth : '"' + word + '"'} (words: ${ws.map((x) => x.w).join(' ')})`);
    t = part === 'end' ? w.t1 : part === 'mid' ? (w.t0 + w.t1) / 2 : w.t0;
  } else {
    const span = tl.lines.find((l) => l.id === id) ?? tl.beats.find((b) => b.id === id) ?? tl.shots.find((x) => x.id === id)
      ?? (tl.marks?.[id] !== undefined ? { t0: tl.marks[id], t1: tl.marks[id] } : undefined);
    if (!span) throw new Error(`anchor "${s}": no beat, line, shot or mark called ${id}`);
    const t0 = (span as any).t0 ?? (span as any).start, t1 = (span as any).t1 ?? (span as any).end;
    t = part === 'end' ? t1 : part === 'mid' ? (t0 + t1) / 2 : t0;
  }
  if (sign) t += (sign === '-' ? -1 : 1) * Number(off);
  return t;
}

const GLOBAL_KEYS = new Set(['at', 'from', 'to', 'until']);
const LOCAL_KEYS = new Set(['at', 'from', 'until']); // inside a shot, `to` is usually a destination, so it is never a time

/** Replace every time key in a global list item (overlays, sfx, music, ambience, silence) with absolute seconds. */
export function resolveGlobal<T>(item: T, tl: Timeline): T {
  return walk(item, (k, v) => (GLOBAL_KEYS.has(k) && (typeof v === 'string' || typeof v === 'number')) ? anchorSeconds(v, tl) : undefined);
}

/** Replace every time key inside a shot's actions / fx / props / camera keys with seconds from the shot start. */
export function resolveLocal<T>(item: T, tl: Timeline, shotStart: number): T {
  return walk(item, (k, v) => {
    if (!LOCAL_KEYS.has(k)) return undefined;
    if (typeof v === 'number') return v;
    if (typeof v === 'string') return anchorSeconds(v, tl) - shotStart;
    return undefined;
  });
}

function walk(v: any, fn: (k: string, v: any) => any): any {
  if (Array.isArray(v)) return v.map((x) => walk(x, fn));
  if (v && typeof v === 'object') {
    const o: any = {};
    for (const [k, x] of Object.entries(v)) {
      const r = fn(k, x);
      o[k] = r !== undefined ? r : walk(x, fn);
      if (r !== undefined && typeof x === 'string') o[`${k}_src`] = x; // keep the anchor text for reports
    }
    return o;
  }
  return v;
}
