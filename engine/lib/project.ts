// Load one video: core config <- format pack <- project.yaml overrides <- video.yaml overrides, plus its cast,
// its timeline (measured or estimated) and every anchor resolved to seconds. Writes resolved.json for the
// browser and Python stages, which never parse YAML or anchors themselves.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, abs, readYaml, readJson, writeJson, deepMerge, exists, ensureDir, rel } from './util.ts';
import { buildTimeline, timelineProblems, type Timeline, type Measured } from './timeline.ts';
import { resolveGlobal, resolveLocal } from './anchors.ts';

export type Ctx = {
  project: string; video: string; formatName: string;
  projectDir: string; videoDir: string; buildDir: string;
  cfg: any; projectSpec: any; videoSpec: any;
  cast: Record<string, { character: string; role: string; spec: any }>;
  timeline: Timeline; resolved: any; problems: string[];
};

export async function loadCore(): Promise<any> {
  return (await import(pathToFileURL(path.join(ROOT, 'engine', 'core.config.ts')).href)).default;
}
export async function loadFormat(name: string): Promise<any> {
  const p = path.join(ROOT, 'formats', name, 'format.config.ts');
  if (!exists(p)) throw new Error(`no format pack formats/${name}/ (format.config.ts missing)`);
  return (await import(pathToFileURL(p).href)).default;
}

/** Find a character spec: projects/<p>/characters/<id>.yaml first, then the shared characters/ library. */
export function findCharacter(project: string, id: string): any {
  for (const p of [path.join(ROOT, 'projects', project, 'characters', `${id}.yaml`), path.join(ROOT, 'characters', `${id}.yaml`)]) {
    if (exists(p)) return { ...readYaml(p), _file: rel(p) };
  }
  throw new Error(`character "${id}" not found in projects/${project}/characters/ or characters/`);
}

export async function loadCtx(project: string, video: string): Promise<Ctx> {
  const projectDir = path.join(ROOT, 'projects', project);
  const videoDir = path.join(projectDir, video);
  const pFile = path.join(projectDir, 'project.yaml'), vFile = path.join(videoDir, 'video.yaml');
  if (!exists(pFile)) throw new Error(`missing ${rel(pFile)}`);
  if (!exists(vFile)) throw new Error(`missing ${rel(vFile)} (start one with: npm run new -- ${project} ${video})`);
  const projectSpec = readYaml(pFile), videoSpec = readYaml(vFile);
  const formatName = videoSpec.format ?? projectSpec.format;
  if (!formatName) throw new Error('no format: set `format:` in project.yaml');
  const core = await loadCore(), format = await loadFormat(formatName);
  const cfg = deepMerge<any>(core, format, projectSpec.overrides, videoSpec.overrides, { format: formatName });

  // cast: the project's default cast, then the video's (a video entry may override outfit/voice fields).
  // A video entry under a key the project doesn't have (a template's role keys: hero, friend...) takes the place of the
  // project member with the same role; a missing or [PLACEHOLDER] character is filled from that member.
  const pc: any = projectSpec.cast ?? {}, vc: any = videoSpec.cast ?? {};
  const castSpec: any = { ...pc };
  for (const [k, c] of Object.entries<any>(vc)) {
    const byRole = !pc[k] && c?.role ? Object.keys(pc).find((pk) => pc[pk]?.role === c.role && !(pk in vc)) : undefined;
    const base = pc[k] ?? (byRole ? pc[byRole] : {});
    if (byRole) delete castSpec[byRole];
    const merged = deepMerge<any>(base, c ?? {});
    if (!c?.character || /^\[.*\]$/.test(String(c.character))) merged.character = base.character ?? c?.character;
    castSpec[k] = merged;
  }
  const cast: Ctx['cast'] = {};
  for (const [key, c] of Object.entries<any>(castSpec)) {
    const id = c.character ?? key;
    cast[key] = { character: id, role: c.role ?? 'extra', spec: deepMerge(findCharacter(project, id), c.overrides ?? {}) };
  }

  const buildDir = ensureDir(path.join(ROOT, 'out', 'build', project, video));
  const mFile = path.join(buildDir, 'audio', 'measured.json');
  const measured: Measured | undefined = exists(mFile) ? readJson(mFile) : undefined;
  const timeline = buildTimeline(videoSpec, cfg, measured);
  const problems = timelineProblems(timeline, videoSpec);
  const resolved = resolveVideo(videoSpec, timeline, problems);
  return { project, video, formatName, projectDir, videoDir, buildDir, cfg, projectSpec, videoSpec, cast, timeline, resolved, problems };
}

/** Every anchor in the video turned into seconds: global lists get absolute seconds, shot internals get local seconds. */
function resolveVideo(v: any, tl: Timeline, problems: string[]): any {
  const safe = <T>(what: string, fn: () => T, fallback: T): T => { try { return fn(); } catch (e: any) { problems.push(`${what}: ${e.message}`); return fallback; } };
  const out: any = { ...v };
  out.shots = (v.shots ?? []).map((s: any, i: number) => {
    const ts = tl.shots[i];
    const r: any = { ...s, start: ts.start, end: ts.end, f0: ts.f0, f1: ts.f1, frames: ts.frames, dur: ts.end - ts.start, beats: ts.beats };
    for (const k of ['actions', 'fx', 'props', 'camera', 'light', 'set', 'cast', 'life']) if (s[k] !== undefined) r[k] = safe(`${s.id}.${k}`, () => resolveLocal(s[k], tl, ts.start), s[k]);
    return r;
  });
  for (const k of ['overlays', 'sfx', 'music', 'ambience', 'silence']) out[k] = (v[k] ?? []).map((x: any, i: number) => safe(`${k}[${i}]`, () => resolveGlobal(x, tl), x));
  if (v.thumb?.shot) {
    const ts = tl.shots.find((s) => s.id === v.thumb.shot);
    out.thumb = ts ? safe('thumb', () => resolveLocal(v.thumb, tl, ts.start), v.thumb) : v.thumb;
  }
  return out;
}

/** Write out/build/<p>/<v>/resolved.json and timeline.json (what the browser and Python stages read). */
export function writeResolved(ctx: Ctx): string {
  const file = path.join(ctx.buildDir, 'resolved.json');
  writeJson(file, {
    project: ctx.project, video: ctx.video, format: ctx.formatName, cfg: ctx.cfg, cast: ctx.cast, timeline: ctx.timeline,
    spec: ctx.resolved,
    paths: {
      root: ROOT, build: ctx.buildDir, video: ctx.videoDir, project: ctx.projectDir,
      preview: path.join(ctx.videoDir, 'preview'), final: path.join(ctx.videoDir, 'final'), thumb: path.join(ctx.videoDir, 'thumb'),
      cache: abs(ctx.cfg.paths.cache), models: abs(ctx.cfg.paths.models), fonts: Object.fromEntries(Object.entries<string>(ctx.cfg.paths.fonts).map(([k, v]) => [k, abs(v)])),
      formatDir: path.join(ROOT, 'formats', ctx.formatName),
    },
  });
  writeJson(path.join(ctx.buildDir, 'timeline.json'), ctx.timeline);
  return file;
}

export function previousTimeline(ctx: Ctx): Timeline | undefined {
  const p = path.join(ctx.buildDir, 'timeline.json');
  return fs.existsSync(p) ? readJson(p) : undefined;
}
