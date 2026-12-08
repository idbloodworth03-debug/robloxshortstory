// Export posed shot frames as glTF (.glb) for rendering in Blender (engine/blender/render.py).
//   node engine/blender/export.ts <project> <video> S12 S10@1.5 ...   (@t = seconds from the shot start; default mid-shot)
// Writes out/blender/<project>/<video>/<shot>@<t>.glb, the engine's own render of that frame (.engine.png) and a .json sidecar with what glTF cannot carry (background,
// fog, hemisphere/ambient/rect-area lights, exposure, the camera's lens, the scene's emissive and unlit materials).
// The engine poses the frame exactly as the renderer does (same job, same time); Blender only renders it. Lives outside
// ENGINE_3D_DIRS on purpose: it changes no render code, so the clip cache stays valid.
import fs from 'node:fs';
import path from 'node:path';
import { loadCtx } from '../lib/project.ts';
import { shotJob } from '../render/jobs.ts';
import { Worker } from '../render/session.ts';
import { ensureDir, abs } from '../lib/util.ts';

const [project, video, ...picks] = process.argv.slice(2);
if (!project || !video || !picks.length) { console.error('usage: node engine/blender/export.ts <project> <video> <shot>[@t] ...'); process.exit(2); }
const ctx = await loadCtx(project, video);
const shots: any[] = ctx.resolved.shots ?? [];
const outDir = ensureDir(abs(path.join('out', 'blender', project, video)));
const worker = await Worker.open(ctx.cfg);
let failed = 0;
try {
  for (const pick of picks) {
    const [id, ts] = pick.split('@');
    const shot = shots.find((s) => s.id === id);
    if (!shot) { console.error(`  FAIL ${id}: no such shot`); failed++; continue; }
    const job = shotJob(ctx, shot, 'full');
    const t = ts !== undefined ? Number(ts) : +(shot.dur / 2).toFixed(2);
    const info = await worker.load({ ...job, frames: 1, t0: t, image: 'png' });
    const r = await worker.page.evaluate(async () => {
      const THREE: any = await import('/three/build/three.module.js');
      const { GLTFExporter }: any = await import('/three/examples/jsm/exporters/GLTFExporter.js');
      // the renderer keeps the scene and camera in a closure: catch them as the frame renders them
      const scenes = new Set<any>(), cams = new Set<any>();
      const orig = THREE.Object3D.prototype.updateMatrixWorld;
      THREE.Object3D.prototype.updateMatrixWorld = function (force: boolean) {
        if (this.isScene) scenes.add(this); else if (this.isPerspectiveCamera && !this.parent) cams.add(this);
        return orig.call(this, force);
      };
      const f = (window as any).__frame(0);
      THREE.Object3D.prototype.updateMatrixWorld = orig;
      if (f?.error) return { error: f.error };
      const count = (o: any) => { let n = 0; o.traverse(() => n++); return n; };
      const scene = [...scenes].sort((a, b) => count(b) - count(a))[0];
      const camera = [...cams][0];
      if (!scene || !camera) return { error: 'could not catch the scene or the camera' };
      camera.name = 'SHOT_CAMERA';
      // glTF carries a light's direction only as its rotation: aim each directional/spot light at its target
      const tp = new THREE.Vector3();
      scene.traverse((o: any) => { if ((o.isDirectionalLight || o.isSpotLight) && o.target) { o.target.updateMatrixWorld(true); o.target.getWorldPosition(tp); o.lookAt(tp); o.updateMatrixWorld(true); } });
      // materials three draws without fog (sky cards, far skyline) keep that flag in their name for Blender
      scene.traverse((o: any) => { if (o.isMesh) for (const m of [].concat(o.material) as any[]) if (m && m.fog === false && !String(m.name).endsWith('__nofog')) m.name = (m.name || 'mat') + '__nofog'; });
      const hex = (c: any) => (c && c.isColor ? '#' + c.getHexString() : null);
      const extra: any = { lights: [], emissive: [], unlit: [], skipped: [] };
      scene.traverse((o: any) => {
        if (!o.visible) return;
        if (o.isHemisphereLight) extra.lights.push({ type: 'hemi', sky: hex(o.color), ground: hex(o.groundColor), intensity: o.intensity });
        else if (o.isAmbientLight) extra.lights.push({ type: 'ambient', color: hex(o.color), intensity: o.intensity });
        else if (o.isRectAreaLight) {
          const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.getWorldPosition(p); o.getWorldQuaternion(q);
          extra.lights.push({ type: 'area', color: hex(o.color), intensity: o.intensity, width: o.width, height: o.height, pos: p.toArray(), quat: q.toArray(), name: o.name });
        }
        if (o.isMesh) for (const m of [].concat(o.material)) {
          const mm: any = m;
          if (mm?.isShaderMaterial) extra.skipped.push(o.name || o.type);
        }
      });
      extra.background = scene.background?.isColor ? hex(scene.background) : scene.background ? 'texture' : null;
      const bgi = scene.background?.isTexture ? scene.background.image : null; // a flat sky card drawn behind everything
      if (bgi && bgi.width) { const c = document.createElement('canvas'); c.width = bgi.width; c.height = bgi.height; c.getContext('2d')!.drawImage(bgi, 0, 0); extra.backgroundImage = c.toDataURL('image/png'); }
      extra.fog = scene.fog ? (scene.fog.isFogExp2 ? { color: hex(scene.fog.color), density: scene.fog.density } : { color: hex(scene.fog.color), near: scene.fog.near, far: scene.fog.far }) : null;
      extra.camera = { fov: camera.fov, aspect: camera.aspect, near: camera.near, far: camera.far, pos: camera.position.toArray(), quat: camera.quaternion.toArray() };
      const glb: ArrayBuffer = await new GLTFExporter().parseAsync([scene, camera], { binary: true, onlyVisible: true, maxTextureSize: 2048 });
      const u8 = new Uint8Array(glb); let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000) as any);
      return { glb: btoa(s), extra, still: f.data };
    });
    if (r.error) { console.error(`  FAIL ${id}@${t}: ${r.error}`); failed++; continue; }
    const base = path.join(outDir, `${id}@${t}`);
    fs.writeFileSync(base + '.glb', Buffer.from(r.glb, 'base64'));
    fs.writeFileSync(base + '.engine.png', Buffer.from(r.still, 'base64')); // the engine's own render of the same frame, to compare
    if (r.extra.backgroundImage) { const u = r.extra.backgroundImage; fs.writeFileSync(base + '.sky.png', Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')); r.extra.backgroundImage = path.basename(base + '.sky.png'); }
    const side = { project, video, shot: id, t, w: job.w, h: job.h, exposure: info.exposure, grade: info.grade, rig: info.rig, light: job.light, ...r.extra };
    fs.writeFileSync(base + '.json', JSON.stringify(side, null, 1));
    console.log(`  ok   ${id}@${t}: ${(fs.statSync(base + '.glb').size / 1e6).toFixed(1)} MB${r.extra.skipped.length ? `, ${r.extra.skipped.length} shader-material meshes left out` : ''}`);
  }
} finally { await worker.close(); }
process.exit(failed ? 1 : 0);
