#!/usr/bin/env node
// npm run probe -- <project> <video-id> [--only S02,S05a] [--step 3] [--tol 0.25]
//
// Ground contact without rendering a picture: poses every shot (each --step-th frame, default 3) through the same
// shotJob path the render stage uses and measures, for every cast member, the gap between the bottom of its legs and
// the first visible solid surface straight below it (runtime.js ground()). Lists every run of frames where someone
// floats (gap > --tol, default cfg.qa.grounded.tol) or sinks (gap < -tol), and says when the member is off the ground on
// purpose (fly, jump, ride, `air: true`). Needs the audio stage (the timeline). Writes
// out/build/<project>/<video>/probe/ground.json (with --only, merged into an earlier report), with each shot's render-cache
// key so the qa check `grounded` can tell when a shot changed after it was probed; nothing in the project folder.
import fs from 'node:fs';
import path from 'node:path';
import { loadCtx, writeResolved } from './lib/project.ts';
import { ensureDir, rel, writeJson } from './lib/util.ts';
import { jobHash, shotJob } from './render/jobs.ts';
import { Worker } from './render/session.ts';

function arg(name: string, def?: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : def;
}

async function main(): Promise<number> {
  const [project, video] = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !all[i - 1]?.startsWith('--'));
  if (!project || !video) {
    console.error('usage: npm run probe -- <project> <video-id> [--only S01,S02] [--step 3] [--tol 0.25]');
    return 2;
  }
  const only = (arg('--only') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const step = Math.max(1, Number(arg('--step', '3')));
  const ctx = await loadCtx(project, video);
  writeResolved(ctx);
  const tol = Number(arg('--tol', String(ctx.cfg.qa?.grounded?.tol ?? 0.25)));
  const shots = (ctx.resolved.shots ?? []).filter((s: any) => !only.length || only.includes(s.id));
  if (!shots.length) { console.error(`no shots match --only ${only.join(',')}`); return 2; }
  const file = path.join(ensureDir(path.join(ctx.buildDir, 'probe')), 'ground.json');
  // --only re-probes those shots and keeps the rest of an earlier report made with the same --tol and --step
  let report: any = { tol, step, shots: {} };
  if (only.length && fs.existsSync(file)) {
    const old = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (old.tol === tol && old.step === step) report = { tol, step, shots: old.shots ?? {} };
  }
  const w = await Worker.open(ctx.cfg);
  let bad = 0;
  try {
    for (const shot of shots) {
      const job = shotJob(ctx, shot, 'full');
      await w.load({ ...job, w: 90, h: 160, exportSize: [job.w, job.h] }); // a tiny canvas: nothing is drawn
      const idx: number[] = [];
      for (let i = 0; i < job.frames; i += step) idx.push(i);
      if (idx[idx.length - 1] !== job.frames - 1) idx.push(job.frames - 1);
      const per: Record<string, { f: number; gap: number | null; air: string | null; on?: string | null; pos?: number[] }[]> = {};
      for (let i = 0; i < idx.length; i += 40) {
        const r = await w.probe(idx.slice(i, i + 40));
        r.forEach((p: any, j: number) => {
          for (const [k, g] of Object.entries<any>(p.ground)) (per[k] ??= []).push({ f: idx[i + j], gap: g?.gap ?? null, air: g?.air ?? null, on: g?.on ?? null, pos: p.pos?.[k] });
        });
      }
      // runs of frames off the ground (or in it), merged across the step
      const runs: any[] = [];
      for (const [k, list] of Object.entries(per)) {
        let cur: any = null;
        for (const p of list) {
          const kind = p.gap === null ? null : p.gap > tol ? 'floats' : p.gap < -tol ? 'sinks' : null;
          if (kind && cur && cur.kind === kind && cur.air === p.air) { cur.f1 = p.f; cur.worst = kind === 'floats' ? Math.max(cur.worst, p.gap!) : Math.min(cur.worst, p.gap!); continue; }
          if (cur) runs.push(cur);
          cur = kind ? { who: k, kind, air: p.air, f0: p.f, f1: p.f, worst: p.gap, on: p.on ?? null } : null;
        }
        if (cur) runs.push(cur);
      }
      report.shots[shot.id] = { frames: job.frames, set: shot.set, hash: jobHash(job, ctx.cfg), runs, gaps: per }; // hash = the clip's render-cache key (qa: stale probe)
      const real = runs.filter((r) => !r.air);
      bad += real.length;
      const txt = (r: any) => `${r.who} ${r.kind} ${r.worst === 999 ? '(nothing below)' : `${Math.abs(r.worst).toFixed(2)}`} f${r.f0}-${r.f1}${r.air ? ` [${r.air}]` : ''}${r.on ? ` (${r.on})` : ''}`;
      console.log(`  ${shot.id.padEnd(6)} ${String(shot.set ?? '').padEnd(10)} ${runs.length ? runs.map(txt).join('; ') : 'grounded'}`);
    }
  } finally { await w.close(); }
  const order = (ctx.resolved.shots ?? []).map((s: any) => s.id);
  report.shots = Object.fromEntries(order.filter((id: string) => report.shots[id]).map((id: string) => [id, report.shots[id]]));
  writeJson(file, report);
  console.log(`${bad} run(s) off the ground with no fly/jump/ride/air reason (tolerance ${tol}); ${rel(file)}`);
  return 0;
}

main().then((c) => process.exit(c), (e) => { console.error(e?.stack ?? e); process.exit(1); });
