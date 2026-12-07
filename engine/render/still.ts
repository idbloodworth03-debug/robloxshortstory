// One 3D still from a shot job (thumbnails, sheets, samples).
//   import { renderStill, closeStills } from '../render/still.ts';
//   const png: Buffer = await renderStill(job, t, [w, h]);   // t = seconds from the shot start; size defaults to the job's
//   await closeStills();                                     // when done (one browser is kept open between calls)
// `job` is a shot job from jobs.ts (shotJob) or any object of the same shape; it is not modified.
import { Worker } from './session.ts';

let worker: Worker | null = null;

export async function renderStill(job: any, t = 0, size?: [number, number], o: { image?: 'png' | 'jpeg'; log?: any } = {}): Promise<Buffer> {
  if (!worker) worker = await Worker.open(job.cfg, o.log);
  const [w, h] = size ?? [job.w, job.h];
  const j = { ...job, frames: 1, t0: t, w, h, image: o.image ?? 'png', exportSize: job.exportSize ?? [w, h] };
  await worker.load(j);
  const f = await worker.frame(0);
  return Buffer.from(f.data, 'base64');
}

/** The same, plus that frame's tracks. */
export async function renderStillWithTracks(job: any, t = 0, size?: [number, number], o: { image?: 'png' | 'jpeg'; log?: any } = {}): Promise<{ image: Buffer; tracks: any }> {
  if (!worker) worker = await Worker.open(job.cfg, o.log);
  const [w, h] = size ?? [job.w, job.h];
  await worker.load({ ...job, frames: 1, t0: t, w, h, image: o.image ?? 'png', exportSize: job.exportSize ?? [w, h] });
  const f = await worker.frame(0);
  return { image: Buffer.from(f.data, 'base64'), tracks: f.tracks };
}

/** A labelled contact sheet as JPEG bytes (see runtime.js __sheet for the spec). */
export async function renderSheet(cfg: any, spec: any): Promise<Buffer> {
  if (!worker) worker = await Worker.open(cfg);
  return worker.sheet(spec);
}

export async function closeStills() { await worker?.close(); worker = null; }
