// Sample sheets of the 3D engine (local three.js renders, no AI): node engine/render/samples.ts [sheet ...]
//   or: node engine/render/samples.ts series <project>   (the NEW SERIES step: cast line-up + set views, see seriesSheets)
//   sheets: lineup sets-day sets-night lights presets decals motion ep-kit-additions   (default: all)
// Writes engine/samples/3d/<sheet>.jpg (labelled contact sheets, JPEG) and prints the measured render times.
// Every job here is built by hand with the same shape as engine/render/jobs.ts makes from a video.yaml.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readYaml, ensureDir, deepMerge } from '../lib/util.ts';
import { loadCore, loadFormat, findCharacter } from '../lib/project.ts';
import { Worker } from './session.ts';
import { pickCfg } from './jobs.ts';
import { run } from '../lib/proc.ts';

const OUT = ensureDir(path.join(ROOT, 'engine', 'samples', '3d'));
const VISUAL_DROP = new Set(['voice', '_file', 'lock', 'name', 'notes']);
const char = (id: string) => Object.fromEntries(Object.entries(readYaml(path.join(ROOT, 'characters', `${id}.yaml`))).filter(([k]) => !VISUAL_DROP.has(k)));

type J = { id: string; set: any; light: any; camera: any; cast?: Record<string, { c: string; at?: number[]; spot?: string; facing?: any; decal?: string; emotion?: string; overrides?: any; still?: boolean; floor?: any; groundFrom?: number }>;
  actions?: any[]; props?: any[]; post?: any; life?: any; w?: number; h?: number; t0?: number; frames?: number; fps?: number; quality?: 'draft' | 'full' };

function job(cfg: any, o: J): any {
  const w = o.w ?? 540, h = o.h ?? 960;
  const cast: any = {};
  for (const [k, v] of Object.entries(o.cast ?? {})) cast[k] = { spec: char(v.c), entry: { at: v.at ?? [0, 0], spot: v.spot, facing: v.facing ?? 'camera', decal: v.decal, emotion: v.emotion, overrides: v.overrides, still: v.still, floor: v.floor, groundFrom: v.groundFrom } };
  return { id: o.id, quality: o.quality ?? 'draft', fps: o.fps ?? 30, frames: o.frames ?? 1, t0: o.t0 ?? 0, f0: 0, dur: (o.frames ?? 1) / (o.fps ?? 30), w, h,
    exportSize: [w, h], scale: 1, image: 'jpeg', jpegQuality: 0.92, cfg: pickCfg(cfg), set: o.set, light: o.light, camera: o.camera, cast,
    actions: o.actions ?? [], props: o.props ?? [], post: o.post ?? {}, life: o.life ?? null };
}

let stats = { stills: 0, seconds: 0 };
/** Render frames at the given times (seconds) of one job; returns base64 JPEGs. */
async function shoot(w: Worker, j: any, times: number[] = [0]): Promise<string[]> {
  const out: string[] = [];
  const t0 = Date.now();
  // one load per job at the real frame rate (motion reads fps: run cadence, blink frames); frame i = round(t * fps)
  const fps = j.fps ?? 30;
  const info: any = await w.load({ ...j, t0: 0, frames: Math.round(Math.max(...times) * fps) + 1 });
  for (const m of info?.warnings ?? []) console.log(`  ${j.id}: ${m}`);
  for (const t of times) out.push((await w.frame(Math.round(t * fps))).data);
  stats.stills += times.length; stats.seconds += (Date.now() - t0) / 1000;
  return out;
}
async function sheet(w: Worker, name: string, title: string, cells: any[], cols: number, cellW: number, cellH: number) {
  const jpg = await w.sheet({ cells, cols, cellW, cellH, labelH: 56, title, quality: 0.82 });
  const f = path.join(OUT, `${name}.jpg`);
  fs.writeFileSync(f, jpg);
  console.log(`wrote ${path.relative(ROOT, f)} (${(jpg.length / 1024).toFixed(0)} KB)`);
}

const KITS = ['house.living', 'house.bedroom', 'house.kitchen', 'house.hallway', 'school.classroom', 'school.hallway', 'school.cafeteria', 'store', 'street', 'park', 'forest', 'terrain', 'obby'];
const RIGS: [string, string, any][] = [
  ['night.practical', 'house.living', {}], ['night.phone', 'house.bedroom', { phone: true }], ['night.flashlight', 'house.hallway', {}],
  ['night.moon', 'house.bedroom', {}], ['day.interior', 'house.living', {}], ['day.exterior', 'park', {}], ['school.fluorescent', 'school.classroom', {}],
  ['sunset', 'street', {}], ['neon', 'street', {}],
];
const PRESETS = ['xcu', 'cu', 'mcu', 'medium', 'two-shot', 'ots', 'wide', 'insert', 'low-pov', 'overhead', 'follow', 'walk-with', 'orbit', 'freeze'];

const SHEETS: Record<string, (w: Worker, cfg: any) => Promise<void>> = {
  async lineup(w, cfg) {
    const ids = ['milo', 'brody', 'mom', 'jun', 'teacher', 'guest'];
    const cast: any = {};
    ids.forEach((id, i) => { cast[id] = { c: id, at: [(i - 2.5) * 4.3 + (id === 'guest' ? 0.8 : 0), 0], facing: 'camera' }; });
    const j = job(cfg, { id: 'lineup', w: 1600, h: 1000, set: { kit: 'park', night: false }, light: { rig: 'day.exterior', params: { side: -0.6 } },
      camera: { preset: 'wide', on: 'mom', params: { pos: [0, 5.6, 25], look: [0, 4.4, 0], lens: 46 } }, cast, post: { dof: false } });
    const [img] = await shoot(w, j);
    await sheet(w, 'lineup', 'Cast line-up: milo, brody, mom, jun, teacher, guest (day.exterior, park) - local three.js render', [{ src: img, label: ['characters/*.yaml', 'milo brody mom jun teacher guest (left to right)'] }], 1, 1600, 1000);
  },
  async 'sets-day'(w, cfg) { await setSheet(w, cfg, false); },
  async 'sets-night'(w, cfg) { await setSheet(w, cfg, true); },
  async lights(w, cfg) {
    const cells: any[] = [];
    for (const [rig, kit, o] of RIGS) {
      const night = rig.startsWith('night') || rig === 'neon';
      const props = o.phone ? [{ kind: 'phone', id: 'ph', hold: { who: 'milo', hand: 'R' } }] : o.flashlight ? [{ kind: 'flashlight', id: 'fl', hold: { who: 'milo', hand: 'R' } }] : [];
      const j = job(cfg, { id: rig, set: { kit, night }, light: { rig }, camera: { preset: 'mcu', on: 'milo', params: { side: 0.25 } }, cast: { milo: { c: 'milo', at: [0, 0], facing: 'camera' } },
        props, post: { grade: night ? 'night' : rig === 'sunset' ? 'sunset' : rig === 'neon' ? 'neon' : 'neutral' } });
      const [img] = await shoot(w, j, [0.5]);
      cells.push({ src: img, label: [rig, `${kit}${night ? ' (night)' : ''}`] });
    }
    await sheet(w, 'lights', 'Light rigs on one figure (mcu on milo) - local three.js renders', cells, 5, 270, 480);
  },
  async presets(w, cfg) {
    const cells: any[] = [];
    for (const p of PRESETS) {
      const moving = ['follow', 'walk-with', 'orbit'].includes(p);
      const actions = moving ? [{ who: 'milo', do: 'walk', to: [0, 8], at: 0.2, speed: 2.2 }] : [{ who: 'milo', do: 'wave', at: 0.6, dur: 1.0 }];
      const camera: any = { preset: p, on: 'milo', params: {} };
      if (p === 'two-shot') camera.with = 'brody';
      if (p === 'ots') camera.over = 'brody';
      if (p === 'insert') camera.target = 'prop:ph';
      if (p === 'freeze') camera.params.at = 0.9;
      const j = job(cfg, { id: p, set: { kit: 'house.living', night: false }, light: { rig: 'day.interior' }, camera,
        cast: { milo: { c: 'milo', at: moving ? [0, -6] : [0, 0], facing: moving ? 0 : 'camera' }, brody: { c: 'brody', at: [3, 3.5], facing: 'milo' } },
        actions: p === 'insert' ? [] : actions, props: p === 'insert' ? [{ kind: 'phone', id: 'ph', hold: { who: 'milo', hand: 'R' } }] : [] });
      const [img] = await shoot(w, j, [moving ? 1.6 : 0.9]);
      cells.push({ src: img, label: [p, moving ? 'milo walking (t 1.6 s)' : p === 'insert' ? 'on prop:ph (milo holds a phone)' : 'milo waving, brody at [3, 3.5]'] });
    }
    await sheet(w, 'presets', 'Camera presets (house.living, day.interior) - local three.js renders', cells, 7, 270, 480);
  },
  async decals(w, cfg) {
    const cells: any[] = [];
    for (const c of ['milo', 'jun']) {
      for (const d of ['default', 'blink', 'happy', 'sad', 'angry', 'scared', 'deadpan', 'shocked']) {
        const j = job(cfg, { id: `${c}-${d}`, w: 360, h: 480, set: { kit: 'house.living', night: false }, light: { rig: 'day.interior', params: { side: 0.4 } },
          camera: { preset: 'cu', on: c, params: { lens: 36 } }, cast: { [c]: { c, at: [0, 0], facing: 'camera', decal: d } }, post: { dof: false } });
        const [img] = await shoot(w, j, [0]);
        cells.push({ src: img, label: [`${c}: ${d}`] });
      }
    }
    await sheet(w, 'decals', 'Face decals: 8 expressions on milo and jun - local three.js renders', cells, 8, 240, 320);
  },
  async motion(w, cfg) {
    const rows: [string, string, any[], number[]][] = [
      ['walk', 'milo', [{ who: 'milo', do: 'walk', to: [4, 0], at: 0.1, speed: 2.2 }], [0.5, 0.8, 1.1, 1.4, 1.7, 2.0]],
      ['run', 'jun', [{ who: 'jun', do: 'run', to: [5, 0], at: 0.1 }], [0.2, 0.4, 0.6, 0.8, 1.0, 1.2]],
      ['jump', 'brody', [{ who: 'brody', do: 'jump', at: 0.4 }], [0.2, 0.35, 0.55, 0.75, 0.95, 1.2]],
      ['dance loop1', 'jun', [{ who: 'jun', do: 'dance', name: 'loop1', at: 0 }], [0.25, 0.5, 0.75, 1.0, 1.25, 1.5]],
      ['dance loop2', 'milo', [{ who: 'milo', do: 'dance', name: 'loop2', at: 0 }], [0.25, 0.5, 0.75, 1.0, 1.25, 1.5]],
      ['dance loop3', 'brody', [{ who: 'brody', do: 'dance', name: 'loop3', at: 0 }], [0.4, 0.9, 1.4, 1.9, 2.4, 2.9]],
    ];
    const cells: any[] = [];
    for (const [label, c, actions, times] of rows) {
      const moving = label === 'walk' || label === 'run';
      const j = job(cfg, { id: label, w: 432, h: 768, set: { kit: 'park', night: false }, light: { rig: 'day.exterior' },
        camera: { preset: 'medium', on: c, params: moving ? { pos: [0, 3.3, 16], look: [0, 2.6, 0], lens: 44 } : { lens: 50, distance: 1.25 } },
        cast: { [c]: { c, at: moving ? [-4.5, 0] : [0, 0], facing: moving ? 90 : 'camera' } }, actions, post: { dof: false, motionBlur: false } });
      const imgs = await shoot(w, j, times);
      imgs.forEach((src, i) => cells.push({ src, label: [`${label} t=${times[i].toFixed(2)} s`, c] }));
    }
    await sheet(w, 'motion', 'Motion: walk, run, jump and 3 dance loops (pure functions of t) - local three.js renders', cells, 6, 216, 384);
  },
  // the laundromat kit (lights on / off), the breaker box, a hallway from params.doors, the guest's frozen reach, the
  // new props, attach: and per-shot cast overrides
  async 'ep-kit-additions'(w, cfg) {
    const shop = { kit: 'laundromat', night: true }, two = { milo: { c: 'milo', at: [-3.4, -6.4], facing: 140 }, brody: { c: 'brody', at: [-0.6, -4.4], facing: 'milo' } };
    const wideCam = { preset: 'wide', on: 'milo', params: { pos: [5.0, 8.6, 10.4], look: [-1.6, 2.8, -7], lens: 62, clamp: false } };
    const doors = [
      { wall: 'back', at: -1.6, kind: 'entry', name: 'front', mailSlot: true, peephole: 'eye' },
      { wall: 'left', at: -9, kind: 'interior', name: 'milo_door', peephole: true },
      { wall: 'right', at: -1, kind: 'interior', name: 'brody_door', peephole: true },
      { wall: 'left', at: 4, kind: 'interior', name: 'bath', peephole: true },
      { wall: 'right', at: -10.5, kind: 'closet', name: 'closet' },
    ];
    const rows: [string, string, J][] = [
      ['laundromat, lights on', 'rig laundromat | milo + brody', { id: 'on', set: shop, light: { rig: 'laundromat' }, camera: wideCam, cast: two }],
      ['same angle, lights off', 'lights: false | laundromat off: true', { id: 'off', set: { ...shop, params: { lights: false } }, camera: wideCam, cast: two,
        light: { rig: 'laundromat', params: { off: true, glow: [-1, 8, -19], at: [-1.5, 0, -4.5], intensity: 1.3 } }, post: { dof: false, grade: 'night' } }],
      ['breaker box close', 'milo reach R -> breaker_box', { id: 'breaker', set: shop, light: { rig: 'laundromat' }, cast: { milo: { c: 'milo', at: [-5.9, -1.3], facing: -125 } },
        camera: { preset: 'insert', on: 'milo', params: { pos: [-3.8, 4.8, -9.2], look: [-6.6, 3.6, -2.4], lens: 54 } }, actions: [{ who: 'milo', do: 'reach', target: 'breaker_box', hand: 'R', at: 0, rise: 0, short: 0.15 }] }],
      ['hallway from params.doors', 'night.phone | peepholes, mail slot, closet, fridge', { id: 'hall', set: { kit: 'house.hallway', night: true, params: { doors, props: [{ kind: 'fridge', at: [2.75, -15.5], name: 'fridge' }] } },
        light: { rig: 'night.phone' }, camera: { preset: 'wide', on: 'milo', params: { pos: [1.3, 5.6, 14.5], look: [-0.2, 4.0, -14], lens: 58 } },
        cast: { milo: { c: 'milo', at: [0.4, -3.0], facing: 'camera' } }, props: [{ kind: 'phone', id: 'ph', hold: { who: 'milo', hand: 'R' } }], post: { dof: false, grade: 'night' } }],
      ['guest frozen mid-reach', 'reach -> milo, rise 0, still', { id: 'reach', set: { kit: 'house.hallway', night: true, params: { doors: doors.map((d) => (d.name === 'brody_door' ? { ...d, open: 1, h: 9.0 } : d)) } },
        light: { rig: 'night.flashlight' }, camera: { preset: 'medium', on: 'guest', params: { pos: [-3.2, 4.6, 9.0], look: [3.2, 6.0, -1.0], lens: 55 } },
        cast: { guest: { c: 'guest', at: [6.0, -1], facing: -90, still: true }, milo: { c: 'milo', at: [-1.6, 3.2], facing: 'guest', emotion: 'fear' } },
        actions: [{ who: 'guest', do: 'reach', target: 'milo', hand: 'R', at: 0, rise: 0 }], props: [{ kind: 'flashlight', id: 'fl', hold: { who: 'milo', hand: 'R' } }], post: { dof: false, grade: 'night' } }],
      ['props', 'breakerBox on:false, takeoutBox, sandal (+ tipped)', { id: 'props', set: shop, light: { rig: 'laundromat' }, camera: { preset: 'insert', params: { pos: [1.6, 7.0, 13.5], look: [0, 2.8, 3.8], lens: 36 } },
        props: [{ kind: 'breakerBox', id: 'bb', at: [-0.4, 2.4], y: 3.3, facing: 10, params: { on: false } }, { kind: 'takeoutBox', id: 'tb', at: [0.6, 3.4], y: 2.55, facing: 20 },
          { kind: 'sandal', id: 's1', at: [0.6, 5.4], y: 2.55, facing: -15 }, { kind: 'sandal', id: 's2', at: [-0.7, 4.3], y: 2.55, facing: 90, params: { tipped: true } }] }],
      ['brody, one sandal missing', 'overrides feet.colors [blue, null] | attach handL', { id: 'brody', set: shop, light: { rig: 'laundromat' }, camera: { preset: 'wide', on: 'brody', params: { pos: [0.4, 3.2, -1.8], look: [0, 2.6, -8.5], lens: 60 } },
        cast: { brody: { c: 'brody', at: [0, -8.5], facing: 'camera', overrides: { feet: { colors: ['#2f6fe0', null] } } } },
        props: [{ kind: 'takeoutBox', id: 'food', attach: 'brody.handL' }, { kind: 'sandal', id: 'lost', at: [-0.9, -7.3], facing: 30, params: { color: '#2fb35a', tipped: true } }] }],
    ];
    const cells: any[] = [];
    for (const [a, b, o] of rows) {
      const [src] = await shoot(w, job(cfg, { post: { dof: false }, ...o }), [0]);
      cells.push({ src, label: [a, b] });
    }
    await sheet(w, 'ep-kit-additions', 'Kit additions: laundromat (on/off), breaker, hallway doors, guest reach, props, overrides - local three.js renders (no AI)', cells, 4, 324, 576);
  },
};

async function setSheet(w: Worker, cfg: any, night: boolean) {
  const cells: any[] = [];
  for (const kit of KITS) {
    const outdoor = ['street', 'park', 'forest', 'terrain', 'obby'].includes(kit);
    const rig = night ? (outdoor ? 'night.moon' : 'night.practical') : kit.startsWith('school') ? 'school.fluorescent' : outdoor ? 'day.exterior' : 'day.interior';
    const j = job(cfg, { id: kit, set: { kit, night }, light: { rig }, camera: { preset: 'wide', on: 'milo', params: {} },
      cast: { milo: { c: 'milo', spot: 'center', facing: 'camera' } }, post: { grade: night ? 'night' : 'neutral', dof: false } });
    const [img] = await shoot(w, j, [0]);
    cells.push({ src: img, label: [kit, `${night ? 'night' : 'day'} | ${rig}`] });
  }
  await sheet(w, night ? 'sets-night' : 'sets-day', `Set kits, ${night ? 'night' : 'day'} (wide, milo for scale) - local three.js renders`, cells, 7, 216, 384);
}

// NEW SERIES: the cast line-up and the set views of one project, from project.yaml's cast and its `lineup:` block:
//   lineup: { set: { kit, night, params }, light: { rig, params }, grade, camera?: { pos, look, lens },
//             views: [{ name, set, light, grade, camera: { pos, look, lens }, cast?: { <key>: { at, facing, decal } } }] }
// Writes projects/<p>/preview/lineup.jpg (1600x1000, the cast left to right in project.yaml order, facing the lens)
// and one 1080x1920 full-quality still per view (projects/<p>/preview/<name>.jpg). Local three.js renders, no AI.
async function seriesSheets(w: Worker, cfg: any, project: string) {
  const pdir = path.join(ROOT, 'projects', project);
  const py = readYaml(path.join(pdir, 'project.yaml'));
  if (py.format) cfg = deepMerge<any>(cfg, await loadFormat(py.format), py.overrides ?? {}); // the series' own look (format + project overrides)
  const L = py.lineup ?? {}, keys: string[] = L.keys ?? Object.keys(py.cast ?? {}); // lineup.keys: who stands in the main line-up (default: the whole cast)
  if (!keys.length) throw new Error(`projects/${project}/project.yaml has no cast`);
  const spec = (k: string, id?: string) => Object.fromEntries(Object.entries(findCharacter(project, id ?? py.cast[k].character)).filter(([x]) => !VISUAL_DROP.has(x)));
  const out = ensureDir(path.join(pdir, 'preview'));
  const mk = (o: any) => ({ ...job(cfg, { ...o, cast: {} }), cast: Object.fromEntries(Object.entries(o.cast ?? {}).map(([k, v]: any) =>
    [k, { spec: spec(v.character ? '' : k, v.character), entry: { at: v.at ?? [0, 0], facing: v.facing ?? 'camera', decal: v.decal, floor: v.floor, groundFrom: v.groundFrom, emotion: v.emotion, still: v.still } }])) });
  const camOf = (c: any, on: string) => ({ preset: 'wide', on, params: { pos: c.pos, look: c.look, lens: c.lens } });
  const gap = L.gap ?? 4.3, cast: any = {}; // lineup.gap: spacing between line-up spots (small creatures stand closer)
  keys.forEach((k, i) => { cast[k] = { at: [(i - (keys.length - 1) / 2) * gap, L.z ?? 0.5] }; });
  const cam = L.camera ?? { pos: [0, 5.2, 7 + keys.length * 4], look: [0, 4.2, 0], lens: 44 };
  const only = (process.env.VIEWS ?? '').split(',').filter(Boolean); // VIEWS=a,b: only those views (and no line-up)
  if (!only.length) {
  const j = mk({ id: 'lineup', w: 1600, h: 1000, quality: 'full', set: L.set ?? { kit: 'park', night: false }, light: L.light ?? { rig: 'day.exterior' },
    camera: camOf(cam, keys[0]), cast, post: { dof: false, grade: L.grade ?? 'neutral' } });
  const [img] = await shoot(w, j);
  const names = keys.map((k) => py.cast[k].character).join(', ');
  const jpg = await w.sheet({ cells: [{ src: img, label: [`projects/${project}/characters`, `${names} (left to right)`] }], cols: 1, cellW: 1600, cellH: 1000, labelH: 56,
    title: `${py.name ?? project}: cast line-up (${(L.light ?? {}).rig ?? 'day.exterior'}, ${(L.set ?? {}).kit ?? 'park'}) - local three.js render`, quality: 0.88 });
  fs.writeFileSync(path.join(out, 'lineup.jpg'), jpg); console.log(`wrote projects/${project}/preview/lineup.jpg`);
  }
  for (const v of L.views ?? []) {
    if (only.length && !only.includes(v.name)) continue;
    const vc = v.cast ?? {}, on = Object.keys(vc)[0] ?? keys[0];
    // a view may set w/h (default 1080x1920), actions (sit, ride, point...) and props (eggs, nests...); a cast entry may name `character:` (a second copy)
    const vj = mk({ id: v.name, w: v.w ?? 1080, h: v.h ?? 1920, quality: 'full', set: v.set, light: v.light, camera: camOf(v.camera, on), cast: vc, actions: v.actions, props: v.props, life: v.life, post: { grade: v.grade ?? L.grade ?? 'neutral', dof: v.dof ?? true } });
    const [vi] = await shoot(w, vj, [v.t ?? 0]); // a view may show a moment later than 0 (t: seconds), e.g. walkers mid-stride
    fs.writeFileSync(path.join(out, `${v.name}.jpg`), Buffer.from(vi, 'base64')); console.log(`wrote projects/${project}/preview/${v.name}.jpg`);
    const clip = Number(process.env.CLIP ?? v.clip ?? 0); // CLIP=seconds: also a short draft MP4 of the view (540x960, 15 fps) to see it move
    if (clip > 0) {
      const fps = 15, n = Math.round(clip * fps), cj = { ...vj, w: 540, h: 960, quality: 'draft', fps };
      const frames = await shoot(w, cj, Array.from({ length: n }, (_, i) => i / fps));
      const tmp = ensureDir(path.join(ROOT, 'out', 'build', project, 'clips', v.name));
      frames.forEach((f, i) => fs.writeFileSync(path.join(tmp, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(f, 'base64')));
      const mp4 = path.join(out, `${v.name}.mp4`);
      await run('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(tmp, 'f%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', mp4]);
      console.log(`wrote projects/${project}/preview/${v.name}.mp4 (${clip} s draft)`);
    }
  }
}

const want = process.argv.slice(2);
const cfg = await loadCore();
const w = await Worker.open(cfg);
console.log(`WebGL: ${w.renderer} (${w.gpu ? 'GPU' : 'SwiftShader'})`);
try {
  if (want[0] === 'series') { if (!want[1]) throw new Error('usage: node engine/render/samples.ts series <project>'); await seriesSheets(w, cfg, want[1]); want.length = 0; want.push('--done'); }
  for (const name of want[0] === '--done' ? [] : want.length ? want : Object.keys(SHEETS)) {
    if (!SHEETS[name]) { console.error(`unknown sheet ${name}`); continue; }
    const t0 = Date.now(); stats = { stills: 0, seconds: 0 };
    await SHEETS[name](w, cfg);
    console.log(`${name}: ${stats.stills} frames, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
} finally { await w.close(); }
