#!/usr/bin/env node
// npm run stills -- <project> <video-id> --only S02,S05a [--at 0.2,0.8] [--h 640]
//
// A quick framing check: a few stills per shot (at fractions of each shot's length), through the same shotJob +
// renderStill path the stages use, tiled into one labelled sheet, without rendering any clip. Use it to fix a
// camera or a blocking before re-running preview. Needs the audio stage (the timeline). Writes
// out/build/<project>/<video>/stills/<shot>@<frac>.jpg and stills/sheet.jpg; nothing in the project folder.
import fs from 'node:fs';
import path from 'node:path';
import { loadCtx, writeResolved } from './lib/project.ts';
import { ensureDir, rel } from './lib/util.ts';
import { runSync } from './lib/proc.ts';
import { shotJob } from './render/jobs.ts';
import { renderStill, closeStills } from './render/still.ts';

function arg(name: string, def?: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : def;
}

async function main(): Promise<number> {
  const [project, video] = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !all[i - 1]?.startsWith('--'));
  if (!project || !video) {
    console.error('usage: npm run stills -- <project> <video-id> --only S01,S02 [--at 0.2,0.8] [--h 640]');
    return 2;
  }
  const only = (arg('--only') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const fracs = (arg('--at', '0.2,0.8') as string).split(',').map(Number).filter((x) => x >= 0 && x <= 1);
  const H = Number(arg('--h', '640'));
  const ctx = await loadCtx(project, video);
  writeResolved(ctx);
  const shots = (ctx.resolved.shots ?? []).filter((s: any) => !only.length || only.includes(s.id));
  if (!shots.length) { console.error(`no shots match --only ${only.join(',')}`); return 2; }
  const out = ensureDir(path.join(ctx.buildDir, 'stills'));
  const files: string[] = [];
  for (const shot of shots) {
    const job = shotJob(ctx, shot, 'full');
    const w = Math.round((H * job.w) / job.h / 2) * 2;
    for (const f of fracs) {
      const t = Math.min(Math.max(f * job.dur, 0), Math.max(job.dur - 1 / (job.fps || 30), 0));
      const name = `${shot.id}@${f}`;
      try {
        const jpg = await renderStill(job, t, [w, H], { image: 'jpeg' });
        const file = path.join(out, `${name}.jpg`);
        fs.writeFileSync(file, jpg);
        files.push(file);
        console.log(`  ${name}  t ${t.toFixed(2)} s`);
      } catch (e: any) { console.log(`  ${name}  FAILED: ${String(e.message).split('\n')[0]}`); }
    }
  }
  await closeStills();
  if (!files.length) return 1;
  // the sheet: each still at half size, labelled with its shot and fraction, tiled in rows of up to 8
  const cells: string[] = [];
  for (const f of files) {
    const cell = f.replace(/\.jpg$/, '.cell.jpg'), label = path.basename(f, '.jpg').replace(/[:']/g, '');
    const r = runSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-vf',
      `scale=-2:${Math.round(H / 2)},drawtext=text='${label}':x=6:y=6:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.55`, '-q:v', '3', cell]);
    if (r.code === 0) cells.push(cell);
  }
  const cols = Math.min(8, cells.length), rows = Math.ceil(cells.length / cols);
  const list = path.join(out, 'sheet.txt');
  fs.writeFileSync(list, cells.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
  const sheet = path.join(out, 'sheet.jpg');
  const r = runSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list,
    '-vf', `tile=${cols}x${rows}:color=0x202020`, '-frames:v', '1', '-q:v', '3', sheet]);
  for (const c of cells) fs.rmSync(c, { force: true });
  console.log(r.code === 0 ? `sheet: ${rel(sheet)} (${files.length} stills)` : `sheet failed: ${r.err.split('\n')[0]}`);
  return 0;
}

main().then((c) => process.exit(c), (e) => { console.error(e?.stack ?? e); process.exit(1); });
