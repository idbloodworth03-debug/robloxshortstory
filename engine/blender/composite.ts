// Finish Blender frames with the engine's own post chain: the engine loads the shot exactly as for a render, and where
// it would draw the 3D scene into its HDR buffer it draws Blender's linear EXR instead. Everything after that is the
// engine's: depth of field (from the engine's own depth of the same posed scene), glow (bloom), ACES at the shot's
// exposure, the colour grade, vignette and grain. So a Blender frame and an engine frame differ only in the lighting.
//   node engine/blender/composite.ts <project> <video> <shot>@<t> ...      (out/blender/<p>/<v>/<shot>@<t>.exr -> .final.png)
// Lives outside ENGINE_3D_DIRS: it changes no render code, so the clip cache stays valid.
import fs from 'node:fs';
import path from 'node:path';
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
  const [project, video, ...picks] = process.argv.slice(2);
  if (!project || !video || !picks.length) { console.error('usage: node engine/blender/composite.ts <project> <video> <shot>@<t> ...'); process.exit(2); }
  const ctx = await loadCtx(project, video);
  const dir = abs(path.join('out', 'blender', project, video));
  const worker = await Worker.open(ctx.cfg);
  let failed = 0;
  try {
    for (const pick of picks) {
      const [id, ts] = pick.split('@');
      const shot = (ctx.resolved.shots ?? []).find((s: any) => s.id === id);
      const exr = path.join(dir, `${pick}.exr`);
      if (!shot || !fs.existsSync(exr)) { console.error(`  FAIL ${pick}: ${shot ? 'no ' + path.basename(exr) : 'no such shot'}`); failed++; continue; }
      const job = shotJob(ctx, shot, 'full');
      await worker.load({ ...job, frames: 1, t0: Number(ts), image: 'png', scale: 1 });
      await installSwap(worker);
      fs.writeFileSync(path.join(dir, `${pick}.final.png`), await compositeFrame(worker, fs.readFileSync(exr), 0));
      console.log(`  ok   ${pick}.final.png`);
    }
  } finally { await worker.close(); }
  process.exit(failed ? 1 : 0);
}
