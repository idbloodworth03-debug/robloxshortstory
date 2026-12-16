// Build the JSON job the renderer page runs for one shot, from the loaded video (ctx) and one resolved shot.
//   shotJob(ctx, shot, 'draft' | 'full') -> job      jobHash(job) -> cache key      ENGINE_3D_DIRS (hashed into it)
// Times inside the job are seconds from the shot start (Node resolved every anchor). Draft jobs run at
// cfg.video.preview.fps and size x cfg.video.preview.scale; their frame grid is aligned to the global timeline so
// the joined drafts line up with the voice track.
import path from 'node:path';
import { sha, hashTree, abs } from '../lib/util.ts';
import type { Ctx } from '../lib/project.ts';

export const ENGINE_3D_DIRS = ['engine/figures', 'engine/sets', 'engine/lights', 'engine/shots', 'engine/post', 'engine/render'];
const CFG_KEYS = ['video', 'render', 'post', 'figure', 'face', 'set', 'light', 'camera', 'acting'];
const VISUAL_DROP = new Set(['voice', '_file', 'lock', 'name', 'notes']);

let engineHash = '';
/** Hash of the 3D engine code (JS/TS/HTML under ENGINE_3D_DIRS, not Python) plus the three.js version. */
export function engineCodeHash(cfg: any): string {
  if (!engineHash) engineHash = sha(hashTree(ENGINE_3D_DIRS, ['.js', '.ts', '.html']), abs(cfg.paths?.three ?? ''));
  return engineHash;
}

export function exportSize(cfg: any, aspect?: string): [number, number] {
  const a = aspect ?? cfg.video?.aspect ?? '9:16';
  return (cfg.video?.sizes?.[a] ?? [1080, 1920]) as [number, number];
}
const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

export function pickCfg(cfg: any): any {
  const o: any = {};
  for (const k of CFG_KEYS) if (cfg[k] !== undefined) o[k] = cfg[k];
  return o;
}
function visualSpec(spec: any): any {
  const o: any = {};
  for (const [k, v] of Object.entries(spec ?? {})) if (!VISUAL_DROP.has(k)) o[k] = v;
  return o;
}

/** The set instance a shot uses: a key of video.yaml `sets:` or an inline { kit, night, params }. */
export function shotSet(ctx: Ctx, shot: any): any {
  const s = typeof shot.set === 'string' ? ctx.resolved.sets?.[shot.set] : shot.set;
  if (typeof shot.set === 'string' && !s) throw new Error(`${shot.id}: set "${shot.set}" is not in sets:`);
  return s ?? { kit: 'house.living' };
}

export function shotJob(ctx: Ctx, shot: any, quality: 'draft' | 'full'): any {
  const cfg = ctx.cfg;
  const [W, H] = exportSize(cfg, ctx.timeline?.aspect);
  const fps = cfg.video?.fps ?? 30;
  let w = W, h = H, jfps = fps, frames = shot.frames, t0 = 0, f0 = shot.f0;
  if (quality === 'draft') {
    const P = cfg.video?.preview ?? {};
    w = even(W * (P.scale ?? 0.5)); h = even(H * (P.scale ?? 0.5)); jfps = P.fps ?? 15;
    const pf0 = Math.round((shot.f0 * jfps) / fps), pf1 = Math.round((shot.f1 * jfps) / fps);
    frames = Math.max(1, pf1 - pf0); t0 = pf0 / jfps - shot.start; f0 = pf0;
  }
  const set = { ...shotSet(ctx, shot) };
  const light = shot.light ?? { rig: set.night ? 'night.practical' : 'day.interior' };
  if (set.night === undefined) set.night = String(light.rig ?? '').startsWith('night') || light.rig === 'neon';
  const castIn = shot.cast ?? Object.fromEntries(Object.keys(ctx.cast).map((k, i) => [k, { at: [i * 3 - (Object.keys(ctx.cast).length - 1) * 1.5, 0], facing: 'camera' }]));
  const cast: any = {};
  for (const [k, entry] of Object.entries<any>(castIn)) {
    const c = ctx.cast[k];
    if (!c) throw new Error(`${shot.id}: cast key "${k}" is not in the cast (project.yaml / video.yaml cast:)`);
    cast[k] = { spec: visualSpec(c.spec), entry: entry ?? {} };
  }
  return {
    id: shot.id, quality, fps: jfps, frames, t0, f0, dur: shot.dur, w, h, exportSize: [W, H],
    scale: quality === 'draft' ? 1 : cfg.render?.internalScale ?? 1,
    image: 'jpeg', jpegQuality: cfg.render?.frame?.quality ?? 0.95,
    cfg: pickCfg(cfg), set, light, camera: shot.camera ?? { preset: 'medium' }, cast,
    actions: shot.actions ?? [], props: shot.props ?? [], post: shot.post ?? {}, life: shot.life ?? null,
  };
}

/** Cache key for a clip: the resolved job (minus its id), the size, the quality and the 3D engine code. */
export function jobHash(job: any, cfg: any): string {
  const { id, ...rest } = job;
  return sha(rest, engineCodeHash(cfg));
}

export const cacheDir = (cfg: any) => path.join(abs(cfg.paths?.cache ?? 'cache'), 'shots');
