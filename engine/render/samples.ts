// Sample sheets of the 3D engine (local three.js renders, no AI): node engine/render/samples.ts [sheet ...]
//   sheets: lineup sets-day sets-night lights presets decals motion   (default: all)
// Writes engine/samples/3d/<sheet>.jpg (labelled contact sheets, JPEG) and prints the measured render times.
// Every job here is built by hand with the same shape as engine/render/jobs.ts makes from a video.yaml.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readYaml, ensureDir } from '../lib/util.ts';
import { loadCore } from '../lib/project.ts';
import { Worker } from './session.ts';
import { pickCfg } from './jobs.ts';

const OUT = ensureDir(path.join(ROOT, 'engine', 'samples', '3d'));
const VISUAL_DROP = new Set(['voice', '_file', 'lock', 'name', 'notes']);
const char = (id: string) => Object.fromEntries(Object.entries(readYaml(path.join(ROOT, 'characters', `${id}.yaml`))).filter(([k]) => !VISUAL_DROP.has(k)));

type J = { id: string; set: any; light: any; camera: any; cast?: Record<string, { c: string; at?: number[]; spot?: string; facing?: any; decal?: string; emotion?: string }>;
  actions?: any[]; props?: any[]; post?: any; w?: number; h?: number; t0?: number; frames?: number; fps?: number; quality?: 'draft' | 'full' };

function job(cfg: any, o: J): any {
  const w = o.w ?? 540, h = o.h ?? 960;
  const cast: any = {};
  for (const [k, v] of Object.entries(o.cast ?? {})) cast[k] = { spec: char(v.c), entry: { at: v.at ?? [0, 0], spot: v.spot, facing: v.facing ?? 'camera', decal: v.decal, emotion: v.emotion } };
  return { id: o.id, quality: o.quality ?? 'draft', fps: o.fps ?? 30, frames: o.frames ?? 1, t0: o.t0 ?? 0, f0: 0, dur: (o.frames ?? 1) / (o.fps ?? 30), w, h,
    exportSize: [w, h], scale: 1, image: 'jpeg', jpegQuality: 0.92, cfg: pickCfg(cfg), set: o.set, light: o.light, camera: o.camera, cast,
    actions: o.actions ?? [], props: o.props ?? [], post: o.post ?? {} };
}

let stats = { stills: 0, seconds: 0 };
/** Render frames at the given times (seconds) of one job; returns base64 JPEGs. */
async function shoot(w: Worker, j: any, times: number[] = [0]): Promise<string[]> {
  const out: string[] = [];
  const t0 = Date.now();
  // one load per job at the real frame rate (motion reads fps: run cadence, blink frames); frame i = round(t * fps)
  const fps = j.fps ?? 30;
  await w.load({ ...j, t0: 0, frames: Math.round(Math.max(...times) * fps) + 1 });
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

const want = process.argv.slice(2);
const cfg = await loadCore();
const w = await Worker.open(cfg);
console.log(`WebGL: ${w.renderer} (${w.gpu ? 'GPU' : 'SwiftShader'})`);
try {
  for (const name of want.length ? want : Object.keys(SHEETS)) {
    if (!SHEETS[name]) { console.error(`unknown sheet ${name}`); continue; }
    const t0 = Date.now(); stats = { stills: 0, seconds: 0 };
    await SHEETS[name](w, cfg);
    console.log(`${name}: ${stats.stills} frames, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
} finally { await w.close(); }
