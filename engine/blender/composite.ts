// Finish Blender frames with the engine's own post chain: the engine loads the shot exactly as for a render, and where
// it would draw the 3D scene into its HDR buffer it draws Blender's linear EXR instead. Everything after that is the
// engine's: depth of field (from the engine's own depth of the same posed scene), glow (bloom), ACES at the shot's
// exposure, the colour grade, vignette and grain. So a Blender frame and an engine frame differ only in the lighting.
//   node engine/blender/composite.ts <project> <video> <shot>@<t> ...      (out/blender/<p>/<v>/<shot>@<t>.exr -> .final.png)
//   node engine/blender/composite.ts <project> <video> --anim S08 ...       (<shot>.anim.frames/*.exr -> <shot>.anim.final/*.png -> <shot>.blender.mp4)
// Lives outside ENGINE_3D_DIRS: it changes no render code, so the clip cache stays valid.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadCtx } from '../lib/project.ts';
import { shotJob } from '../render/jobs.ts';
import { Worker } from '../render/session.ts';
import { abs } from '../lib/util.ts';

/** Install the swap on a loaded page (once per page): returns after one throw-away frame that catches the renderer. */
export async function installSwap(worker: Worker): Promise<void> {
  const r = await worker.page.evaluate(async () => {
    const THREE: any = await import('/three/build/three.module.js');
    const W: any = window as any;
    const { EXRLoader }: any = await import('/three/examples/jsm/loaders/EXRLoader.js');
    W.__bl = { loader: new EXRLoader(), tex: null, renderer: null, main: null };
    const quadScene = new THREE.Scene();
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, depthTest: false, depthWrite: false });
    quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const origOBR = THREE.Scene.prototype.onBeforeRender;
    THREE.Scene.prototype.onBeforeRender = function (renderer: any) {
      if (this !== quadScene && !W.__bl.renderer) {
        W.__bl.renderer = renderer; W.__bl.main = this;
        const orig = renderer.render;
        renderer.render = function (sc: any, cam: any) {
          // the beauty pass only: the depth-of-field pass renders the same scene with an override material, keep it
          if (sc === W.__bl.main && !sc.overrideMaterial && W.__bl.tex) { mat.map = W.__bl.tex; mat.needsUpdate = true; return orig.call(this, quadScene, quadCam); }
          return orig.call(this, sc, cam);
        };
      }
      return origOBR.apply(this, arguments as any);
    };
    const f = W.__frame(0);
    return { ok: !!W.__bl.renderer, error: f?.error };
  });
  if (!r.ok) throw new Error(`could not catch the renderer${r.error ? ': ' + r.error : ''}`);
}

/** Composite one Blender EXR as frame i of the loaded job; returns PNG bytes. */
export async function compositeFrame(worker: Worker, exr: Buffer, i: number): Promise<Buffer> {
  const r = await worker.page.evaluate(async ([b64, k]: [string, number]) => {
    const W: any = window as any, THREE: any = await import('/three/build/three.module.js');
    const bin = atob(b64), u8 = new Uint8Array(bin.length);
    for (let j = 0; j < bin.length; j++) u8[j] = bin.charCodeAt(j);
    const d = W.__bl.loader.parse(u8.buffer);
    const tex = new THREE.DataTexture(d.data, d.width, d.height, d.format, d.type);
    tex.colorSpace = THREE.LinearSRGBColorSpace; tex.flipY = false; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    W.__bl.tex?.dispose(); W.__bl.tex = tex;
    const f = W.__frame(k);
    return f?.error ? { error: f.error } : { data: f.data, size: [d.width, d.height] };
  }, [exr.toString('base64'), i] as [string, number]);
  if (r.error) throw new Error(r.error);
  return Buffer.from(r.data, 'base64');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const ANIM = args.includes('--anim');
  const [project, video, ...picks] = args.filter((a) => !a.startsWith('--'));
  if (!project || !video || !picks.length) { console.error('usage: node engine/blender/composite.ts <project> <video> <shot>@<t> ...  |  --anim <shot> ...'); process.exit(2); }
  const ctx = await loadCtx(project, video);
  const dir = abs(path.join('out', 'blender', project, video));
  const worker = await Worker.open(ctx.cfg);
  let failed = 0;
  try {
    for (const pick of picks) {
      const [id, ts] = pick.split('@');
      const shot = (ctx.resolved.shots ?? []).find((s: any) => s.id === id);
      if (!shot) { console.error(`  FAIL ${pick}: no such shot`); failed++; continue; }
      const job = shotJob(ctx, shot, 'full');
      if (!ANIM) {
        const exr = path.join(dir, `${pick}.exr`);
        if (!fs.existsSync(exr)) { console.error(`  FAIL ${pick}: no ${path.basename(exr)}`); failed++; continue; }
        await worker.load({ ...job, frames: 1, t0: Number(ts), image: 'png', scale: 1 });
        await installSwap(worker);
        fs.writeFileSync(path.join(dir, `${pick}.final.png`), await compositeFrame(worker, fs.readFileSync(exr), 0));
        console.log(`  ok   ${pick}.final.png`);
        continue;
      }
      // a whole shot: <shot>.anim.frames/0000.exr ... -> <shot>.anim.final/0000.png ... -> <shot>.blender.mp4
      const src = path.join(dir, `${id}.anim.frames`), dst = path.join(dir, `${id}.anim.final`);
      const have = fs.existsSync(src) ? fs.readdirSync(src).filter((f) => f.endsWith('.exr')).sort() : [];
      if (!have.length) { console.error(`  FAIL ${id}: no frames in ${path.relative(process.cwd(), src)}`); failed++; continue; }
      fs.mkdirSync(dst, { recursive: true });
      await worker.load({ ...job, image: 'png', scale: 1 });
      await installSwap(worker);
      const t0 = Date.now();
      for (const f of have) {
        const i = Number(f.slice(0, 4));
        fs.writeFileSync(path.join(dst, `${f.slice(0, 4)}.png`), await compositeFrame(worker, fs.readFileSync(path.join(src, f)), i));
      }
      const missing = job.frames - have.length;
      console.log(`  ok   ${id}: ${have.length} frames composited in ${((Date.now() - t0) / 1000).toFixed(0)} s${missing ? ` (${missing} not rendered yet)` : ''}`);
      if (!missing) {
        const mp4 = path.join(dir, `${id}.blender.mp4`);
        const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(job.fps), '-i', path.join(dst, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'slow', mp4]);
        if (r.status) { console.error(`  FAIL ${id}: ffmpeg ${r.stderr}`); failed++; } else console.log(`  ok   ${path.basename(mp4)}`);
      }
    }
  } finally { await worker.close(); }
  process.exit(failed ? 1 : 0);
}
