// Export posed shots as glTF (.glb) for rendering in Blender (engine/blender/render.py).
//   node engine/blender/export.ts <project> <video> S12 S10@1.5 ...     one frame each (@t = seconds from the shot start; default mid-shot)
//   node engine/blender/export.ts <project> <video> --anim S08 ...      whole shots, every frame at the render fps
//   add --draft to record at the preview fps and size; --probe records and reports what moves, writing no files
// Still: out/blender/<project>/<video>/<shot>@<t>.glb, the engine's own render of that frame (.engine.png) and a .json
// sidecar with what glTF cannot carry (background, fog, hemisphere/ambient/rect-area lights, exposure, the lens).
// Anim: <shot>.anim.glb (the scene at frame 0, plus every object that shows up later) and <shot>.anim.json, the same
// sidecar plus per-frame tracks: world matrices of everything that moves, visibility, face-decal swaps (expressions,
// blinks and mouths swap a mesh's material), light strengths and colours, the hemisphere strength and the lens.
// The engine poses every frame exactly as the renderer does (same job, same times); Blender only renders it. Lives
// outside ENGINE_3D_DIRS on purpose: it changes no render code, so the clip cache stays valid.
import fs from 'node:fs';
import path from 'node:path';
import { loadCtx } from '../lib/project.ts';
import { shotJob } from '../render/jobs.ts';
import { Worker } from '../render/session.ts';
import { ensureDir, abs } from '../lib/util.ts';

/** Page-side helpers, installed once per loaded job as window.__bx. */
async function pageLib() {
  const W: any = window as any;
  const THREE: any = await import('/three/build/three.module.js');
  const { GLTFExporter }: any = await import('/three/examples/jsm/exporters/GLTFExporter.js');
  const hex = (c: any) => (c && c.isColor ? '#' + c.getHexString() : null);
  const r5 = (x: number) => Math.round(x * 1e5) / 1e5;
  const bx: any = (W.__bx = { scene: null, camera: null, objs: [], frames: [], mats: new Map(), matList: [] });
  const aimLights = () => {
    const tp = new THREE.Vector3();
    bx.scene.traverse((o: any) => { if ((o.isDirectionalLight || o.isSpotLight) && o.target) { o.target.updateMatrixWorld(true); o.target.getWorldPosition(tp); o.lookAt(tp); } });
    bx.scene.updateMatrixWorld(true); bx.camera.updateMatrixWorld(true);
  };
  // pose frame i (the renderer renders it too) and, the first time, catch the scene and camera the closure keeps
  bx.frame = (i: number) => {
    const scenes = new Set<any>(), cams = new Set<any>();
    const orig = THREE.Object3D.prototype.updateMatrixWorld;
    if (!bx.scene) THREE.Object3D.prototype.updateMatrixWorld = function (force: boolean) {
      if (this.isScene) scenes.add(this); else if (this.isPerspectiveCamera && !this.parent) cams.add(this);
      return orig.call(this, force);
    };
    const f = W.__frame(i);
    THREE.Object3D.prototype.updateMatrixWorld = orig;
    if (f?.error) return f;
    if (!bx.scene) {
      const count = (o: any) => { let n = 0; o.traverse(() => n++); return n; };
      bx.scene = [...scenes].sort((a, b) => count(b) - count(a))[0];
      bx.camera = [...cams][0];
      if (!bx.scene || !bx.camera) return { error: 'could not catch the scene or the camera' };
      bx.camera.name = 'SHOT_CAMERA';
      bx.scene.traverse((o: any) => bx.objs.push(o));
      if (!bx.camera.parent) bx.objs.push(bx.camera);
      bx.nid = new Map(bx.objs.map((o: any, k: number) => [o, k]));
    }
    aimLights();
    return f;
  };
  const matIdx = (m: any) => { if (!bx.mats.has(m)) { bx.mats.set(m, bx.matList.length); bx.matList.push(m); } return bx.mats.get(m); };
  const matKey = (o: any) => [].concat(o.material).map((m: any) => (m ? matIdx(m) : -1)).join(',');
  const matSig = (m: any) => [hex(m.color), hex(m.emissive), m.emissiveIntensity ?? null, m.opacity, m.visible].join('|');
  // record the posed frame: world matrices, effective visibility, materials per mesh, lights, lens
  bx.record = () => {
    const vis = new Map<any, boolean>();
    let n = 0;
    bx.scene.traverse(() => n++);
    const fr: any = { m: [], v: [], mk: [], ms: null, li: [], fov: bx.camera.fov, graph: n + (bx.camera.parent ? 0 : 1), fog: JSON.stringify(bx.scene.fog ?? null), bg: hex(bx.scene.background) ?? String(bx.scene.background?.uuid ?? null) };
    for (const o of bx.objs) {
      const pv = o.parent ? vis.get(o.parent) ?? true : true;
      const v = !!o.visible && pv; vis.set(o, v);
      fr.m.push(Float32Array.from(o.matrixWorld.elements));
      fr.v.push(v ? 1 : 0);
      fr.mk.push(o.isMesh || o.isPoints ? matKey(o) : '');
      fr.li.push(o.isLight ? [o.intensity, hex(o.color), hex(o.groundColor)] : null);
      if (o.isPoints) { const g = o.geometry.attributes; fr.pt ??= {}; fr.pt[bx.nid.get(o)] = [Float32Array.from(g.position.array), g.color ? Float32Array.from(g.color.array) : null]; }
    }
    fr.ms = bx.matList.map(matSig);
    bx.frames.push(fr);
    return { objs: bx.objs.length, graph: fr.graph };
  };
  // what changes across the recorded frames
  bx.tracks = () => {
    const F = bx.frames, f0 = F[0], out: any = { frames: F.length, nodes: {}, vis: {}, swaps: {}, lights: {}, matprops: {}, warn: [] };
    const same = (a: Float32Array, b: Float32Array) => a.every((x, j) => Math.abs(x - b[j]) < 1e-5);
    bx.ever = new Set<number>();
    bx.objs.forEach((o: any, k: number) => {
      if (F.some((fr: any) => fr.v[k])) bx.ever.add(k);
      if (!bx.ever.has(k)) return;
      if (F.some((fr: any) => !same(fr.m[k], f0.m[k]))) out.nodes[k] = F.map((fr: any) => Array.from(fr.m[k], r5));
      if (F.some((fr: any) => fr.v[k] !== f0.v[k])) out.vis[k] = F.map((fr: any) => fr.v[k]);
      if (F.some((fr: any) => fr.mk[k] !== f0.mk[k])) out.swaps[k] = F.map((fr: any) => fr.mk[k]);
      if (o.isLight && F.some((fr: any) => JSON.stringify(fr.li[k]) !== JSON.stringify(f0.li[k]))) out.lights[k] = F.map((fr: any) => fr.li[k]);
    });
    // point sprites (dust motes, embers): their size, and their positions and colours per frame when they drift
    out.points = {};
    for (const k of bx.ever) {
      const o = bx.objs[k];
      if (!o.isPoints) continue;
      const P: any = out.points[k] = { size: o.material.size, atten: o.material.sizeAttenuation !== false, additive: o.material.blending === THREE.AdditiveBlending, n: o.geometry.attributes.position.count };
      const r4 = (x: number) => Math.round(x * 1e4) / 1e4;
      if (F.some((fr: any) => !same(fr.pt[k][0], f0.pt[k][0]))) P.pos = F.map((fr: any) => Array.from(fr.pt[k][0], r4));
      if (f0.pt[k][1] && F.some((fr: any) => !same(fr.pt[k][1], f0.pt[k][1]))) P.col = F.map((fr: any) => Array.from(fr.pt[k][1], r4));
    }
    const nm = F[F.length - 1].ms.length;
    for (let j = 0; j < nm; j++) {
      const sigs = F.map((fr: any) => fr.ms[j] ?? null);
      if (sigs.some((s: any) => s !== sigs[0] && s !== null && sigs[0] !== null)) out.matprops[j] = sigs;
    }
    if (F.some((fr: any) => fr.fov !== f0.fov)) out.fov = F.map((fr: any) => fr.fov);
    if (F.some((fr: any) => fr.graph !== f0.graph)) out.warn.push(`the scene graph changes size (${f0.graph} -> ${F.map((fr: any) => fr.graph).filter((g: number) => g !== f0.graph)[0]} objects): objects added after frame 0 are not exported`);
    if (F.some((fr: any) => fr.fog !== f0.fog)) out.warn.push('the fog changes during the shot: Blender keeps frame 0\'s');
    if (F.some((fr: any) => fr.bg !== f0.bg)) out.warn.push('the background changes during the shot: Blender keeps frame 0\'s');
    const kinds: any = {};
    for (const k of Object.keys(out.nodes)) { const o = bx.objs[+k]; const t = o.isCamera ? 'camera' : o.isLight ? 'light' : o.isMesh ? 'mesh' : o.isPoints ? 'points' : 'group'; kinds[t] = (kinds[t] ?? 0) + 1; }
    out.summary = { moving: kinds, visChanges: Object.keys(out.vis).length, swaps: Object.keys(out.swaps).length, swapNames: [...new Set(Object.keys(out.swaps).map((k) => bx.objs[+k].name || bx.objs[+k].type))], points: Object.keys(out.points).length, lights: Object.keys(out.lights).length, matprops: Object.keys(out.matprops).length, fov: !!out.fov };
    return out;
  };
  // the glTF of the posed scene (+ sidecar facts). anim: also export objects that only show up later and one hidden
  // proxy per material a mesh swaps to, so every face decal is in the file; each node carries its index as extras.bl
  bx.glb = async (anim: boolean) => {
    const scene = bx.scene, camera = bx.camera, undo: Array<() => void> = [];
    if (anim) for (const k of bx.ever) { const o = bx.objs[k]; if (!o.visible) { o.visible = true; undo.push(() => (o.visible = false)); } }
    const proxies: any[] = [];
    if (anim && bx.swapTargets) for (const [k, keys] of bx.swapTargets) {
      const o = bx.objs[k];
      for (const key of keys) {
        const ms = key.split(',').map((j: string) => bx.matList[+j]);
        const p = new THREE.Mesh(o.geometry, ms.length > 1 ? ms : ms[0]); p.name = '__matproxy'; scene.add(p); proxies.push(p);
      }
    }
    // unique material names (Blender maps a swap by name); no-fog materials say so at the end of the name
    scene.traverse((o: any) => { if (o.isMesh || o.isPoints) for (const m of [].concat(o.material) as any[]) if (m) matIdx(m); });
    for (const [m, j] of bx.mats) {
      if (!m.__blName) { m.__blName = `m${j}|${String(m.name || m.type).slice(0, 30)}${m.fog === false ? '__nofog' : ''}`; m.name = m.__blName; }
    }
    const extra: any = { lights: [], skipped: [] };
    scene.traverse((o: any) => {
      if (!o.visible) return;
      if (o.isHemisphereLight) extra.lights.push({ type: 'hemi', sky: hex(o.color), ground: hex(o.groundColor), intensity: o.intensity, nid: bx.nid.get(o) });
      else if (o.isAmbientLight) extra.lights.push({ type: 'ambient', color: hex(o.color), intensity: o.intensity, nid: bx.nid.get(o) });
      else if (o.isRectAreaLight) {
        const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.getWorldPosition(p); o.getWorldQuaternion(q);
        extra.lights.push({ type: 'area', color: hex(o.color), intensity: o.intensity, width: o.width, height: o.height, pos: p.toArray(), quat: q.toArray(), name: o.name, nid: bx.nid.get(o) });
      }
      if (o.isMesh) for (const m of [].concat(o.material) as any[]) if (m?.isShaderMaterial) extra.skipped.push(o.name || o.type);
    });
    extra.background = scene.background?.isColor ? hex(scene.background) : scene.background ? 'texture' : null;
    const bgi = scene.background?.isTexture ? scene.background.image : null; // a flat sky card drawn behind everything
    if (bgi && bgi.width) { const c = document.createElement('canvas'); c.width = bgi.width; c.height = bgi.height; c.getContext('2d')!.drawImage(bgi, 0, 0); extra.backgroundImage = c.toDataURL('image/png'); }
    extra.fog = scene.fog ? (scene.fog.isFogExp2 ? { color: hex(scene.fog.color), density: scene.fog.density } : { color: hex(scene.fog.color), near: scene.fog.near, far: scene.fog.far }) : null;
    extra.camera = { fov: camera.fov, aspect: camera.aspect, near: camera.near, far: camera.far, pos: camera.position.toArray(), quat: camera.quaternion.toArray(), nid: bx.nid.get(camera) };
    extra.points = 0; scene.traverse((o: any) => { if (o.isPoints && o.visible) extra.points++; });
    const saved = bx.objs.map((o: any) => o.userData);
    bx.objs.forEach((o: any, k: number) => (o.userData = { bl: k }));
    for (const p of proxies) p.userData = { bl: -1 };
    let glb: ArrayBuffer;
    try { glb = await new GLTFExporter().parseAsync([scene, camera], { binary: true, onlyVisible: true, maxTextureSize: 2048 }); }
    finally { bx.objs.forEach((o: any, k: number) => (o.userData = saved[k])); for (const p of proxies) scene.remove(p); for (const u of undo) u(); }
    if (anim) extra.materials = bx.matList.map((m: any) => m.__blName);
    const u8 = new Uint8Array(glb); let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000) as any);
    return { glb: btoa(s), extra };
  };
  return true;
}

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const [project, video, ...picks] = args.filter((a) => !a.startsWith('--'));
const PROBE = flags.has('--probe'), ANIM = flags.has('--anim') || PROBE, DRAFT = flags.has('--draft');
if (!project || !video || !picks.length) { console.error('usage: node engine/blender/export.ts <project> <video> [--anim] [--draft] <shot>[@t] ...'); process.exit(2); }
const ctx = await loadCtx(project, video);
const shots: any[] = ctx.resolved.shots ?? [];
const outDir = ensureDir(abs(path.join('out', 'blender', project, video)));
const worker = await Worker.open(ctx.cfg);
let failed = 0;
const ev = <T,>(fn: any, arg?: any): Promise<T> => worker.page.evaluate(fn, arg) as Promise<T>;
try {
  for (const pick of picks) {
    const [id, ts] = pick.split('@');
    const shot = shots.find((s) => s.id === id);
    if (!shot) { console.error(`  FAIL ${id}: no such shot`); failed++; continue; }
    const job: any = shotJob(ctx, shot, DRAFT ? 'draft' : 'full');
    const t = ts !== undefined ? Number(ts) : +(shot.dur / 2).toFixed(2);
    const info: any = ANIM
      ? await worker.load({ ...job }) // every frame of the shot, from its own start
      : await worker.load({ ...job, frames: 1, t0: t, image: 'png' });
    await ev(pageLib);
    const base = path.join(outDir, ANIM ? `${id}.anim` : `${id}@${t}`);
    let still: string | null = null, tracks: any = null, subframes: number[] = [];
    if (ANIM) {
      const t0 = Date.now();
      for (let i = 0; i < job.frames; i++) {
        const r: any = await ev((k: number) => { const f = (window as any).__bx.frame(k); if (f?.error) return f; (window as any).__bx.record(); return { subframes: f.subframes }; }, i);
        if (r.error) throw new Error(`frame ${i}: ${r.error}`);
        subframes.push(r.subframes ?? 1);
      }
      tracks = await ev(() => { const bx = (window as any).__bx; const t = bx.tracks(); bx.swapTargets = Object.entries(t.swaps).map(([k, keys]: any) => [+k, [...new Set(keys.filter((x: string) => x !== keys[0]))]]); return t; });
      const r: any = await ev(() => (window as any).__bx.frame(0)); // back to frame 0 for the file
      if (r?.error) throw new Error(r.error);
      console.log(`       ${id}: recorded ${job.frames} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s; moving ${JSON.stringify(tracks.summary.moving)}, ${tracks.summary.swaps} decal swaps (${tracks.summary.swapNames.join(', ') || '-'}), ${tracks.summary.visChanges} visibility changes, ${tracks.summary.points} point sprites, ${tracks.summary.lights} lights and ${tracks.summary.matprops} materials that change${tracks.summary.fov ? ', the lens zooms' : ''}`);
      for (const w of tracks.warn) console.log(`  warn ${id}: ${w}`);
      if (PROBE) continue;
    } else {
      const r: any = await ev(() => (window as any).__bx.frame(0));
      if (r?.error) { console.error(`  FAIL ${id}@${t}: ${r.error}`); failed++; continue; }
      still = r.data;
    }
    const r: any = await ev((anim: boolean) => (window as any).__bx.glb(anim), ANIM);
    fs.writeFileSync(base + '.glb', Buffer.from(r.glb, 'base64'));
    if (still) fs.writeFileSync(base + '.engine.png', Buffer.from(still, 'base64')); // the engine's own render of the same frame, to compare
    if (r.extra.backgroundImage) { const u = r.extra.backgroundImage; fs.writeFileSync(base + '.sky.png', Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')); r.extra.backgroundImage = path.basename(base + '.sky.png'); }
    const side: any = { project, video, shot: id, t: ANIM ? null : t, w: job.w, h: job.h, exposure: info.exposure, grade: info.grade, rig: info.rig, light: job.light, ...r.extra };
    if (ANIM) {
      const { summary, warn, ...rest } = tracks;
      side.anim = { fps: job.fps, frames: job.frames, t0: job.t0 ?? 0, f0: job.f0 ?? 0, draft: DRAFT, subframes, summary, warn, ...rest };
    }
    fs.writeFileSync(base + '.json', ANIM ? JSON.stringify(side) : JSON.stringify(side, null, 1));
    const pts = r.extra.points && !ANIM ? `, ${r.extra.points} point sprites (embers): only the --anim export carries them` : '';
    console.log(`  ok   ${path.basename(base)}: ${(fs.statSync(base + '.glb').size / 1e6).toFixed(1)} MB glb${ANIM ? `, ${(fs.statSync(base + '.json').size / 1e6).toFixed(1)} MB tracks` : ''}${r.extra.skipped.length ? `, ${r.extra.skipped.length} shader-material meshes left out` : ''}${pts}`);
  }
} catch (e: any) { console.error(`  FAIL ${e.message ?? e}`); failed++; }
finally { await worker.close(); }
process.exit(failed ? 1 : 0);
