// The renderer page runtime: builds one shot from a JSON job (engine/render/jobs.ts) and renders any frame of it.
//   await window.__load(job)  -> { renderer, w, h, internal, frames, warnings, ... } | { error }
//   window.__frame(i)         -> { data: base64 JPEG/PNG, tracks: { '<cast>.head': [x0,y0,x1,y1]|null, ..., 'anchor:<n>': [x,y]|null } }
//                                a pure function of i (local time t = job.t0 + i / job.fps)
//   window.__sheet(spec)      -> base64 JPEG of a labelled contact sheet (no WebGL; used by the preview stage and samples)
// Order of one frame: camera(t) (pure, from the actors' states) -> actors.apply(t) -> camera placed -> set.update ->
// light rig update -> post chain (motion-blur sub-frames re-run all of it at sub-times) -> tracks from the centre pose.
import * as THREE from 'three';
import { setMaterialConfig } from './materials.js';
import { buildFigure } from '../figures/figure.js';
import { makeActor } from '../figures/motion.js';
import { buildSet } from '../sets/kits.js';
import { makeProp } from '../sets/props.js';
import { buildRig } from '../lights/rigs.js';
import { makeCamera, dofFor } from '../shots/presets.js';
import { makePost } from '../post/composer.js';
import { gradeFor } from '../post/grades.js';
import { buildLife } from './life.js';

const D2R = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mid = (v, d) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v ?? d);
const FAST = { run: 3, jump: 1.3, fall: 1.4, startle: 0.7, dance: Infinity, wave: 0.9, facepalm: 0.9, point: 0.8, shrug: 0.8 };
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** A shot cast entry's `overrides`, deep-merged into the character's visual spec for this shot only (as deepMerge in
 *  engine/lib/util.ts: objects merge key by key, arrays and values replace, null clears a key). */
function mergeSpec(a, b) {
  if (!isObj(b)) return a;
  const o = { ...(isObj(a) ? a : {}) };
  for (const [k, v] of Object.entries(b)) o[k] = isObj(v) && isObj(o[k]) ? mergeSpec(o[k], v) : v;
  return o;
}
// props: [{ attach: '<cast>.handR|handL|head|body' }] rides that part without posing the arm (hold: raises it)
const ATTACH = /^([\w-]+)\.(handR|handL|hand|head|body)$/;

/**
 * A prop that changes over the shot: `from` / `until` (seconds) show it only in that span; `keys` move it and re-pose it:
 *   keys: [{ at, dur (0 = a cut), ease, pos: [x, y, z], y, rot: [deg x, y, z], facing, scale, show: true|false, arc: h,
 *            spin: [deg x, y, z per second], pose: { crack, open, tip, ... } }]   (pose keys go to the prop's own pose())
 * Each key eases from the values before it to its own over [at, at + dur]; `arc` lifts it on a parabola on the way
 * (a throw), `spin` turns it while that key runs. Held / attached props take keys relative to their hand or part.
 */
function propAnimator(g, p) {
  const keys = (p.keys ?? []).map((k) => ({ ...k, at: k.at ?? 0 })).sort((a, b) => a.at - b.at);
  if (!keys.length && p.from === undefined && p.until === undefined) return null;
  const E = { linear: (k) => k, smooth: (k) => k * k * (3 - 2 * k), inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    out: (k) => 1 - Math.pow(1 - k, 3), in: (k) => k * k * k, snap: (k) => 1 - Math.pow(1 - k, 6),
    backOut: (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); } };
  const base = { pos: g.position.toArray(), rot: [g.rotation.x, g.rotation.y, g.rotation.z], scale: g.scale.x, pose: { ...(p.params ?? {}) } };
  const L = (a, b, k) => a + (b - a) * k;
  return (t) => {
    const pos = [...base.pos], rot = [...base.rot], pose = { ...base.pose }; let scale = base.scale, show = true;
    for (const k of keys) {
      if (t < k.at) break;
      const u = k.dur ? Math.min(1, (t - k.at) / k.dur) : 1, w = (E[k.ease ?? 'smooth'] ?? E.smooth)(u);
      const tgt = k.pos ?? (k.y !== undefined ? [pos[0], k.y, pos[2]] : null);
      if (tgt) for (let i = 0; i < 3; i++) pos[i] = L(pos[i], tgt[i] ?? pos[i], w);
      if (k.arc) pos[1] += k.arc * 4 * u * (1 - u);
      if (k.rot) for (let i = 0; i < 3; i++) rot[i] = L(rot[i], (k.rot[i] ?? 0) * D2R, w);
      if (k.facing !== undefined) rot[1] = L(rot[1], k.facing * D2R, w);
      if (k.spin) { const d = Math.min(t - k.at, k.dur ?? Infinity); for (let i = 0; i < 3; i++) rot[i] += (k.spin[i] ?? 0) * D2R * d; }
      if (k.scale !== undefined) scale = L(scale, k.scale, w);
      if (k.pose) for (const [n, v] of Object.entries(k.pose)) pose[n] = typeof v === 'number' && typeof pose[n] === 'number' ? L(pose[n], v, w) : u >= 1 ? v : pose[n] ?? v;
      if (k.show !== undefined) show = k.show;
    }
    if (p.from !== undefined && t < p.from) show = false;
    if (p.until !== undefined && t >= p.until) show = false;
    g.position.set(...pos); g.rotation.set(...rot); g.scale.setScalar(Math.max(1e-4, scale)); g.visible = show && scale > 1e-3;
    if (g.userData.pose) g.userData.pose(pose);
  };
}

let S = null; // the built shot

function build(job) {
  const cfg = job.cfg;
  setMaterialConfig(cfg);
  const w = job.w, h = job.h, draft = job.quality === 'draft';
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h; document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  const scene = new THREE.Scene();
  const warnings = [];

  // ---- set
  const set = buildSet(job.set ?? { kit: 'house.living' }, cfg);
  scene.add(set.group);

  // ---- cast and actors
  const castKeys = Object.keys(job.cast ?? {});
  const figs = {}, actors = {};
  const actions = [...(job.actions ?? [])];
  const props = {};
  for (const k of castKeys) {
    const c = job.cast[k], spec = c.entry?.overrides ? mergeSpec(c.spec, c.entry.overrides) : c.spec;
    figs[k] = buildFigure(spec, cfg); figs[k].name = `CAST_${k}`; scene.add(figs[k]);
  }
  // a prop held for the whole shot brings the arm up unless the shot already has a hold action for that hand
  for (const p of job.props ?? []) {
    if (!p.hold?.who || !figs[p.hold.who]) continue;
    const hand = p.hold.hand ?? 'R';
    if (!actions.some((a) => a.who === p.hold.who && a.do === 'hold' && (a.hand ?? 'R') === hand)) actions.push({ who: p.hold.who, do: 'hold', at: 0, hand, prop: p.id ?? p.kind, pose: p.hold.pose });
  }

  let camPos0 = null, curT = 0;
  const busy = new Set(), memo = new Map();
  const stateOf = (k, t) => {
    const key = `${k}|${t}`;
    if (memo.has(key)) return memo.get(key);
    if (busy.has(k)) return null;
    busy.add(k);
    try { const s = actors[k].state(t); if (memo.size > 512) memo.clear(); memo.set(key, s); return s; } finally { busy.delete(k); }
  };
  const baseXZ = (k) => { const at = job.cast[k].entry?.at; return Array.isArray(at) ? { x: at[0], y: 0, z: at[1] } : { x: 0, y: 0, z: 0 }; };
  function headApprox(k, s) {
    const d = actors[k].rig.dims, sy = d.scale?.[1] ?? 1, rest = actors[k].rig.rest.body?.[0] ?? 0;
    const up = ((d.headY ?? 4.6) - (d.hipY ?? 2)) * sy, lean = s.lean + rest;
    const gx = s.x + s.dx * Math.cos(s.yaw), gz = s.z - s.dx * Math.sin(s.yaw);
    const f = up * Math.sin(lean);
    return V(gx + Math.sin(s.yaw) * f, s.y + (d.hipY ?? 2) * sy + s.bob + up * Math.cos(lean), gz + Math.cos(s.yaw) * f);
  }
  function worldOf(o) { o.updateWorldMatrix(true, false); return o.getWorldPosition(V()); }
  function handWorld(k, t, which) {
    actors[k].apply(t);
    const r = actors[k].rig;
    const ps = which === 'L' ? [r.armL] : which === 'R' ? [r.armR] : [r.armR, r.armL];
    const out = V(); for (const a of ps) out.add(worldOf(a.userData.slot ?? a)); return out.multiplyScalar(1 / ps.length);
  }
  // a point in the world for a spec: [x, z] | [x, y, z] | {x, z} | cast key | 'camera' | anchor | 'anchor:<n>' | 'prop:<id>'
  function point(spec, t, kind = 'ground') {
    if (spec === undefined || spec === null) return null;
    if (Array.isArray(spec)) return spec.length >= 3 ? { x: spec[0], y: spec[1], z: spec[2] } : { x: spec[0], y: 0, z: spec[1] };
    if (typeof spec === 'object') return { x: spec.x ?? 0, y: spec.y ?? 0, z: spec.z ?? 0 };
    const str = String(spec);
    if (str === 'camera') return camPos0 ? { x: camPos0.x, y: camPos0.y, z: camPos0.z } : { x: 0, y: 5, z: 20 };
    const sm = /^([\w-]+)\.saddle$/.exec(str);
    if (sm && actors[sm[1]]) { // a mount's saddle from its pure state (yaw only; the rider's apply then matches it exactly)
      const r = actors[sm[1]].rig, s = stateOf(sm[1], t);
      if (!s) return baseXZ(sm[1]);
      const sc = (r.dims.scale?.[1] ?? 1) * (s.size ?? 1), seat = r.saddle?.position ?? V(0, 2.05, -0.3);
      const ly = ((r.restPos?.bodyY ?? 0) + s.bob + seat.y) * sc, lz = seat.z * sc;
      return { x: s.x + Math.sin(s.yaw) * lz, y: s.y + ly, z: s.z + Math.cos(s.yaw) * lz, yaw: s.yaw };
    }
    if (actors[str]) {
      const s = stateOf(str, t);
      if (!s) return baseXZ(str);
      if (kind === 'head') { const hd = headApprox(str, s); return { x: hd.x, y: hd.y, z: hd.z }; }
      return { x: s.x, y: s.y, z: s.z };
    }
    const an = str.startsWith('anchor:') ? str.slice(7) : str;
    if (set.anchors[an]) { const [x, y, z] = set.anchors[an]; return { x, y: kind === 'ground' ? 0 : y, z }; }
    if (str.startsWith('prop:') && props[str.slice(5)]) { const p = worldOf(props[str.slice(5)].g); return { x: p.x, y: p.y, z: p.z }; }
    warnings.push(`unknown point "${str}"`);
    return null;
  }
  function facing(spec, t, s) {
    if (spec === undefined || spec === null) return undefined;
    if (typeof spec === 'number') return spec * D2R;
    if (spec === 'camera' || spec === 'away') {
      const c = camPos0 ?? V(0, 5, 20);
      const y = Math.atan2(c.x - s.x, c.z - s.z);
      return spec === 'away' ? y + Math.PI : y;
    }
    const p = point(spec, t, 'ground');
    if (!p) return undefined;
    return Math.atan2(p.x - s.x, p.z - s.z);
  }
  const _mq = new THREE.Quaternion(), _ms = new THREE.Vector3();
  function mountFrame(on, t) { // where a rider's hips go: the mount's saddle (or root, or '<key>.head') at t, scale dropped
    const [k, part] = String(on).split('.');
    if (!actors[k]) return null;
    actors[k].apply(t);
    const node = part === 'head' ? actors[k].rig.head : actors[k].rig.saddle ?? figs[k];
    node.updateWorldMatrix(true, false);
    const pos = V(); node.matrixWorld.decompose(pos, _mq, _ms);
    return { pos, quat: _mq.clone() };
  }
  const env = { cfg, fps: job.fps, point, facing, mountFrame };
  for (const k of castKeys) {
    const entry = { ...(job.cast[k].entry ?? {}) };
    if (typeof entry.spot === 'string' && set.anchors[entry.spot]) {
      const [x, y, z] = set.anchors[entry.spot]; entry.at = [x, z];
      if (entry.floor === undefined && y) entry.floor = y;            // stand on the anchor's floor (e.g. the street's road)
    }
    // a set with params.ground (uneven ground: a hill) stands everyone without a floor of their own on it
    if (entry.floor === undefined && job.set?.params?.ground && Array.isArray(entry.at)) entry.floor = 'ground';
    if (entry.floor === 'ground') { // stand on the first solid surface below `at`, looking down from groundFrom (default 10)
      set.group.updateMatrixWorld(true);
      const [x, z] = Array.isArray(entry.at) ? entry.at : [0, 0], rc = new THREE.Raycaster(V(x, entry.groundFrom ?? 10, z), V(0, -1, 0), 0, 400);
      rc.camera = new THREE.PerspectiveCamera(); // sprites (flares) need one; solidHit skips them anyway
      const hit = rc.intersectObject(set.group, true).find((h) => solidHit(h, null));
      entry.floor = hit ? Math.round(hit.point.y * 1000) / 1000 : 0;
      if (!hit) warnings.push(`${k}: floor: ground found nothing under [${x}, ${z}]`);
    }
    actors[k] = makeActor(k, figs[k], entry, actions, env);
    if (actors[k].unknown.length) warnings.push(`${k}: unknown moves ${actors[k].unknown.join(', ')}`);
  }

  // ---- props: held ones ride the hand slot, the rest stand where they are put
  for (const p of job.props ?? []) {
    const id = p.id ?? p.kind;
    const params = { ...(p.params ?? {}) };
    for (const k of ['screen', 'on', 'color']) if (p[k] !== undefined) params[k] = p[k];
    const g = makeProp(p.kind, params);
    const att = typeof p.attach === 'string' ? ATTACH.exec(p.attach) : null;
    let who = null;
    if (p.attach && !(att && figs[att[1]])) warnings.push(`prop ${id}: attach "${p.attach}" is not <cast>.handR|handL|head|body`);
    if (p.hold?.who && figs[p.hold.who]) {
      const r = figs[p.hold.who].userData.rig;
      const arm = (p.hold.hand ?? 'R') === 'R' ? r.armR : r.armL;
      const slot = arm.userData.slot ?? arm;
      if (p.kind === 'phone') { g.rotation.x = -Math.PI / 2; g.position.set(0, 0, 0.25); }
      else if (p.kind === 'flashlight') { g.rotation.x = Math.PI / 2; g.position.set(0, -0.2, 0); }
      g.scale.setScalar(p.scale ?? 1);
      slot.add(g); who = p.hold.who;
    } else if (att && figs[att[1]]) { // ride a part as it moves; the pose is the shot's own (no hold action is added)
      const r = figs[att[1]].userData.rig, part = att[2];
      const arm = part === 'handL' ? r.armL : r.armR;
      const node = part === 'head' ? r.skull ?? r.head : part === 'body' ? r.torso ?? r.body : arm.userData.slot ?? arm;
      const hand = part.startsWith('hand');
      if (p.rot) g.rotation.set(...p.rot.map((d) => (d ?? 0) * D2R));
      else if (hand && p.kind === 'phone') g.rotation.x = -Math.PI / 2;
      else if (hand && p.kind === 'flashlight') g.rotation.x = Math.PI / 2;
      g.scale.setScalar(p.scale ?? 1);
      if (p.offset) g.position.set(...p.offset);
      else if (hand && p.kind === 'phone') g.position.set(0, 0, 0.25);
      else if (hand && g.userData.hand) { const gp = new THREE.Vector3(...g.userData.hand).multiplyScalar(p.scale ?? 1).applyEuler(g.rotation); g.position.copy(gp.negate()); } // its grip in the hand
      node.add(g); who = att[1];
    } else {
      const at = point(p.pos ?? (Array.isArray(p.at) ? p.at : null) ?? [0, 0], 0, 'raw') ?? { x: 0, y: 0, z: 0 };
      g.position.set(at.x, p.y ?? at.y ?? 0, at.z); g.rotation.y = (p.facing ?? 0) * D2R; g.scale.setScalar(p.scale ?? 1);
      scene.add(g);
    }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    props[id] = { g, spec: p, kind: p.kind, who, animate: propAnimator(g, p) };
  }

  // ---- camera
  const aspect = w / h;
  const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 400);
  const camSpec = job.camera ?? { preset: 'medium' };
  const C = {
    cfg, aspect, dur: job.dur, cast: castKeys,
    subject(k, t) {
      if (!actors[k]) return null;
      const s = stateOf(k, t);
      if (!s) { const b = baseXZ(k); return { head: V(b.x, 4.7, b.z), ground: V(b.x, 0, b.z), yaw: 0, scale: 1 }; }
      const d = actors[k].rig.dims;
      return { head: headApprox(k, s), ground: V(s.x, s.y, s.z), yaw: s.yaw, scale: actors[k].rig.face === null ? 1 : d.scale?.[1] ?? 1 };
    },
    point(target, t) {
      if (target === undefined || target === null) return null;
      const str = typeof target === 'string' ? target : null;
      const m = str && /^([\w-]+)\.(hands?|handR|handL|head|face|features|body)$/.exec(str);
      if (m && actors[m[1]]) {
        if (m[2].startsWith('hand')) return handWorld(m[1], t, m[2] === 'handR' ? 'R' : m[2] === 'handL' ? 'L' : null);
        const s = stateOf(m[1], t); if (!s) return null;
        return m[2] === 'body' ? V(s.x, s.y + 2.6, s.z) : headApprox(m[1], s);
      }
      if (str && actors[str]) { const s = stateOf(str, t); return s ? headApprox(str, s) : null; }
      if (str && str.startsWith('prop:') && props[str.slice(5)]) {
        const pr = props[str.slice(5)];
        if (pr.who && actors[pr.who]) actors[pr.who].apply(t);
        return worldOf(pr.g);
      }
      const p = point(target, t, 'raw');
      return p ? V(p.x, p.y, p.z) : null;
    },
    facesCamera: (k) => job.cast[k]?.entry?.facing === 'camera',
  };
  const cam = makeCamera(camSpec, C);
  camPos0 = cam(0).pos.clone();
  memo.clear(); // states computed before camPos0 existed faced the default direction

  // ---- background life (a shot's `life:`): silent townsfolk and animals placed in view, off the cast's spots and paths
  let life = null;
  if (job.life && (set.outdoor || job.life.indoor)) {
    const c0 = cam(0), keepOut = [], starts = [];
    camera.position.copy(c0.pos); camera.updateMatrixWorld(true); set.update?.(0, camera); // hide what the lens hides first (a cottage
    // the camera stands behind), so nobody is placed on a floor that is not drawn
    for (const k of castKeys) { // where each cast member starts and every place it walks to
      const b = baseXZ(k), e = job.cast[k].entry ?? {};
      const p0 = typeof e.spot === 'string' && set.anchors[e.spot] ? { x: set.anchors[e.spot][0], z: set.anchors[e.spot][2] } : b;
      keepOut.push(p0); starts.push(p0);
      for (const a of actions) if (a.who === k && (a.do === 'walk' || a.do === 'run') && a.to) { const q = point(a.to, a.at ?? 0, 'ground'); if (q) keepOut.push({ x: q.x, z: q.z }); }
    }
    const subject = starts.length ? { x: starts.reduce((a, p) => a + p.x, 0) / starts.length, z: starts.reduce((a, p) => a + p.z, 0) / starts.length } : { x: c0.look.x, z: c0.look.z };
    const avoid = [...(job.life.avoid ?? [])]; // and never inside a shot prop standing on the ground (a cart, a stall, a crate)
    const bx = new THREE.Box3(), obstacles = []; // obstacles: the same props, for the life layer's foot and path checks
    for (const pr of Object.values(props)) {
      if (pr.who || pr.g.parent !== scene || pr.g.userData.billboard) continue;
      bx.setFromObject(pr.g); if (bx.isEmpty() || bx.min.y > 3.5) continue;
      obstacles.push(pr.g);
      const hx = (bx.max.x - bx.min.x) / 2, hz = (bx.max.z - bx.min.z) / 2, cx = (bx.min.x + bx.max.x) / 2, cz = (bx.min.z + bx.max.z) / 2;
      const rS = Math.min(hx, hz), long = Math.max(hx, hz) - rS, n = Math.max(1, Math.ceil((2 * long) / Math.max(0.5, rS)) + 1);
      for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; // a row of circles along a long prop (a cart and its shafts)
        avoid.push([cx + (hx > hz ? u * long : 0), cz + (hz >= hx ? u * long : 0), rS + 0.7]); }
    }
    life = buildLife({ ...job.life, avoid }, { scene, set, cfg, env, dur: job.dur, point,
      camera: { pos: c0.pos, look: c0.look, fov: c0.fov, aspect }, cast: keepOut, subject, subjects: starts, solidHit, obstacles });
    const crowds = job.life.crowds ?? [];
    const askP = (job.life.people ?? 0) + crowds.reduce((n, c) => n + (c.n ?? 12), 0);
    const askA = ['chickens', 'goats', 'dogs', 'cats', 'lambs', 'piglets', 'ducks'].reduce((n, k) => n + (job.life[k] ?? 0), 0) + crowds.reduce((n, c) => n + (c.goats ?? 0) + (c.chickens ?? 0), 0);
    if (job.life.warn !== false && (life.count.people < askP || life.count.animals < askA))
      warnings.push(`life: placed ${life.count.people} of ${askP} people and ${life.count.animals} of ${askA} animals (no more open ground in view)`);
  }

  // ---- light rig
  const lightSpec = job.light ?? { rig: set.night ? 'night.practical' : 'day.interior' };
  const lp = { ...(lightSpec.params ?? {}) };
  if (lp.flare) lp.flare = lp.flare.map((x) => (typeof x === 'object' ? x.at : x));
  const onKey = camSpec.on ?? castKeys[0];
  const L = {
    scene, renderer, set, cfg, params: lp, quality: job.quality,
    wide: ['wide', 'overhead'].includes(camSpec.preset), noFog: !!lightSpec.noFog,
    subject: () => (actors[onKey] ? worldOf(actors[onKey].rig.parts.head) : V(0, 4.6, 0)),
    camera: () => camera.position.clone(),
    holder(kind) {
      const pr = Object.values(props).find((p) => p.kind === kind);
      if (!pr) return null;
      const who = pr.who;
      const hd = () => (who && actors[who] ? worldOf(actors[who].rig.parts.head) : worldOf(pr.g).add(V(0, 1.2, 0)));
      const beam = pr.g.userData.beam;
      return {
        hand: () => (beam ? pr.g.localToWorld(V(...beam.from)) : worldOf(pr.g)),
        head: hd,
        aim: beam ? () => pr.g.localToWorld(V(...beam.from)).add(V(...beam.dir).transformDirection(pr.g.matrixWorld).multiplyScalar(10)) : null,
        screen: pr.g.userData.glow ?? [],
      };
    },
  };
  const rig = buildRig(lightSpec.rig, L);
  if (rig.underlight) for (const k of castKeys) actors[k].rig.face?.underlight(true);

  // ---- post
  const post = job.post ?? {};
  const RD = cfg.render?.draft ?? {};
  const night = String(lightSpec.rig).startsWith('night') || lightSpec.rig === 'neon' || rig.night === true; // rig.night: a dark look under another name (laundromat off)
  const B = cfg.post?.bloom ?? {};
  let bloom = null;
  if (post.bloom !== false && !(draft && RD.bloom === false)) {
    const bright = !night;
    bloom = { strength: typeof post.bloom === 'number' ? post.bloom : mid(bright ? B.bright?.strength : B.strength, 0.45),
      radius: mid(B.radius, 0.5), threshold: mid(bright ? B.bright?.threshold : B.threshold, 0.9) };
  }
  const dofOn = post.dof !== false && !(draft && RD.dof === false);
  const dof = dofOn ? dofFor(camSpec.preset ?? 'medium', cfg, typeof post.dof === 'object' ? post.dof : {}) : null;
  const scale = job.scale ?? 1;
  const msaa = draft ? RD.msaa ?? 0 : cfg.render?.msaa ?? 4;
  const grade = gradeFor(post.grade, cfg);
  const fx = makePost(renderer, scene, camera, { w, h, scale, msaa, dof, bloom, grade, cfg, grain: post.grain, vignette: post.vignette });
  renderer.toneMappingExposure = post.exposure ?? rig.exposure ?? cfg.render?.exposure?.default ?? 1.25;
  // set the shadow quality once (B2)
  const MB = cfg.post?.motionBlur ?? {};
  const blurOff = post.motionBlur === false || (draft && RD.motionBlur === false);
  const fastSpans = actions.filter((a) => FAST[a.do] !== undefined).map((a) => [a.at - 0.25, a.at + (a.dur ?? FAST[a.do])]);
  function subframesAt(t) {
    if (blurOff) return 1;
    if (typeof post.motionBlur === 'number') return Math.max(1, Math.round(post.motionBlur));
    if (post.motionBlur === 'snap') return Math.round(mid(MB.subframes?.snap, 8));
    if (post.motionBlur === 'normal') return Math.round(mid(MB.subframes?.normal, 3));
    return fastSpans.some(([a, b]) => t >= a && t <= b) ? Math.round(mid(MB.subframes?.normal, 3)) : (MB.subframes?.hold ?? 1);
  }

  let focusDist = 5;
  // Indoors the camera never leaves the room: a framing that would put it behind a wall (a wide two-shot in 9:16) is
  // pulled in along its line of sight to stay inside, and the lens widens to keep the same framing (capped).
  const CB = !set.outdoor && set.bounds && camSpec.params?.clamp !== false ? set.bounds : null;
  function keepInside(o) {
    if (!CB) return o;
    const m = 0.45, x0 = CB.x0 + m, x1 = CB.x1 - m, z0 = CB.z0 + m, z1 = CB.z1 - m, y1 = (CB.h ?? 9.5) - m;
    const L = o.look, P = o.pos, inside = (v) => v.x >= x0 && v.x <= x1 && v.z >= z0 && v.z <= z1 && v.y <= y1;
    if (inside(P) || !inside(L)) return o;
    let s = 1;
    const lim = (a, b, lo, hi) => { const d = b - a; if (b > hi && d > 0) s = Math.min(s, (hi - a) / d); if (b < lo && d < 0) s = Math.min(s, (lo - a) / d); };
    lim(L.x, P.x, x0, x1); lim(L.z, P.z, z0, z1); lim(L.y, P.y, -Infinity, y1);
    s = Math.max(0.05, s);
    const fov = Math.min(cfg.camera?.clampMaxFov ?? 70, (2 * Math.atan(Math.tan((o.fov * Math.PI) / 360) / s) * 180) / Math.PI);
    return { ...o, pos: L.clone().lerp(P, s), fov };
  }
  const riders = new Set(actions.filter((a) => a.do === 'ride' && a.on).map((a) => a.who));
  const applyOrder = [...castKeys.filter((k) => !riders.has(k)), ...castKeys.filter((k) => riders.has(k))];
  function setTime(t) {
    const o = keepInside(cam(t));
    const te = o.freezeAt ?? t;
    for (const k of applyOrder) actors[k].apply(te);
    if (life) life.apply(te);
    for (const pr of Object.values(props)) if (pr.animate) pr.animate(te);
    for (const pr of Object.values(props)) if (pr.g.userData.tick) pr.g.userData.tick(te); // props that move on their own (birds, a twinkle)
    camera.position.copy(o.pos); camera.up.copy(o.up ?? V(0, 1, 0)); camera.fov = o.fov; camera.aspect = aspect;
    camera.lookAt(o.look); if (o.roll) camera.rotateZ(o.roll);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const fwd = V(); camera.getWorldDirection(fwd);
    focusDist = Math.max(0.2, V().subVectors(o.focus ?? o.look, camera.position).dot(fwd));
    for (const pr of Object.values(props)) if (pr.g.userData.billboard && pr.g.visible) pr.g.quaternion.copy(camera.quaternion); // flares face the lens
    set.update(te, camera);
    rig.update(te);
    curT = t;
  }

  // ---- tracks
  const EW = job.exportSize?.[0] ?? w, EH = job.exportSize?.[1] ?? h;
  const _b = new THREE.Box3(), _v = new THREE.Vector3(), _c = new THREE.Vector3();
  function boxOf(objs) {
    _b.makeEmpty();
    for (const o of objs) if (o) _b.expandByObject(o);
    if (_b.isEmpty()) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, any = false;
    const inv = camera.matrixWorldInverse;
    for (let i = 0; i < 8; i++) {
      _v.set(i & 1 ? _b.max.x : _b.min.x, i & 2 ? _b.max.y : _b.min.y, i & 4 ? _b.max.z : _b.min.z);
      _c.copy(_v).applyMatrix4(inv);
      if (_c.z > -camera.near) continue; // behind the lens
      _v.project(camera); any = true;
      x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y);
    }
    if (!any) return null;
    x0 = Math.max(-1, x0); x1 = Math.min(1, x1); y0 = Math.max(-1, y0); y1 = Math.min(1, y1);
    if (x0 >= x1 || y0 >= y1) return null;
    const r = (v) => Math.round(v * 10) / 10;
    return [r(((x0 + 1) / 2) * EW), r(((1 - y1) / 2) * EH), r(((x1 + 1) / 2) * EW), r(((1 - y0) / 2) * EH)];
  }
  function pointOf(xyz) {
    _v.set(...xyz); _c.copy(_v).applyMatrix4(camera.matrixWorldInverse);
    if (_c.z > -camera.near) return null;
    _v.project(camera);
    if (Math.abs(_v.x) > 1 || Math.abs(_v.y) > 1) return null;
    return [Math.round(((_v.x + 1) / 2) * EW * 10) / 10, Math.round(((1 - _v.y) / 2) * EH * 10) / 10];
  }
  // ---- ground contact (QA "grounded", engine/probe.ts): per cast member and per background-life figure (keyed
  // life:<key>), the gap in world units between the lowest
  // point of its legs and the first visible, solid surface straight below (the set and free props; never another figure). Five
  // rays per leg (centre and four corners of its footprint); the smallest gap wins, so a foot half over a step edge
  // still stands. > 0 floats, < 0 sinks; 999 = nothing below at all; null = hidden. `air` names why a member is off
  // the ground on purpose at that moment (fly, jump, ride, or a shot cast entry's / action's `air: true`). `on` names
  // the surface under the lowest foot (the nearest named parent: SET_<kit>, PROP_<kind>, river...), to say what it sank into.
  const _rc = new THREE.Raycaster(), _gb = new THREE.Box3(), _down = V(0, -1, 0), _o = V();
  const airSpans = {};
  for (const a of actions) {
    if (!a.who) continue;
    const air = a.do === 'jump' ? a.air ?? a.dur ?? cfg.acting?.jump?.air ?? 0.55 : null;
    const span = a.do === 'fly' ? [a.at, Infinity, 'fly'] : a.do === 'ride' ? [a.at, Infinity, 'ride'] : air !== null ? [a.at, a.at + air, 'jump']
      : a.air === true ? [a.at ?? 0, a.at + (a.dur ?? Infinity), 'air'] : null;
    if (span) (airSpans[a.who] ??= []).push(span);
  }
  for (const k of castKeys) if (job.cast[k].entry?.air === true) (airSpans[k] ??= []).push([-Infinity, Infinity, 'air']);
  function solidHit(h, self) {
    if (!h.object.isMesh || h.object.isSprite) return false; // flares, dust points, lines are not floors
    const m = Array.isArray(h.object.material) ? h.object.material[h.face?.materialIndex ?? 0] : h.object.material;
    if (!m || m.visible === false || (m.transparent && (m.opacity ?? 1) < 0.5)) return false;
    for (let p = h.object; p; p = p.parent) if (!p.visible || p === self || p.userData?.noGround) return false;
    return true;
  }
  function ground(t) {
    scene.updateMatrixWorld(true); // a probe never renders, so nothing else has placed the moved parts yet
    const out = {}, targets = [set.group, ...Object.values(props).filter((p) => p.g.parent === scene && p.g.visible).map((p) => p.g)]; // not other figures: riders are exempt anyway
    const who = castKeys.map((k) => [k, figs[k], actors[k].rig]); // the cast, then the background life as life:<key>
    for (const L of life?.probe ?? []) who.push([`life:${L.key}`, L.fig, L.fig.userData?.rig ?? {}]);
    for (const [k, f, r] of who) {
      if (!f.visible) { out[k] = null; continue; }
      const legs = [r.legR, r.legL].filter(Boolean);
      let best = Infinity, on = null;
      for (const part of legs.length ? legs : [f]) {
        _gb.setFromObject(part);
        if (_gb.isEmpty()) continue;
        const y = _gb.min.y, cx = (_gb.min.x + _gb.max.x) / 2, cz = (_gb.min.z + _gb.max.z) / 2;
        const hx = (_gb.max.x - _gb.min.x) * 0.35, hz = (_gb.max.z - _gb.min.z) * 0.35;
        for (const [dx, dz] of [[0, 0], [hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]]) {
          _rc.set(_o.set(cx + dx, y + 0.6, cz + dz), _down); _rc.far = 400; _rc.camera = camera;
          const h = _rc.intersectObjects(targets, true).find((x) => solidHit(x, f));
          if (h && y - h.point.y < best) { best = y - h.point.y; on = h.object; }
        }
      }
      const why = (airSpans[k] ?? []).find(([a, b]) => t >= a && t < b)?.[2] ?? null;
      let nm = null; for (let o = on; o && !nm; o = o.parent) nm = o.name || null; // the named surface under the lowest foot
      out[k] = { gap: best === Infinity ? 999 : Math.round(best * 100) / 100, air: why, on: nm };
    }
    return out;
  }
  function tracks() {
    const out = {};
    for (const k of castKeys) {
      const p = actors[k].rig.parts ?? {};
      if (!figs[k].visible) { for (const n of ['head', 'face', 'features', 'body', 'hands']) out[`${k}.${n}`] = null; continue; }
      out[`${k}.head`] = boxOf([p.head]); out[`${k}.face`] = boxOf([p.face]); out[`${k}.features`] = boxOf([p.features ?? p.face]); out[`${k}.body`] = boxOf([figs[k]]);
      out[`${k}.hands`] = boxOf(p.hands ?? []);
    }
    for (const [id, pr] of Object.entries(props)) out[`prop:${id}`] = pr.g.visible ? boxOf([pr.g]) : null;
    for (const [n, xyz] of Object.entries(set.anchors)) out[`anchor:${n}`] = pointOf(xyz);
    return out;
  }

  const seedBase = 2166136261; // the grain seed depends only on the global frame index (job.f0 + i), never the shot id
  function frameAt(t, i) {
    fx.render(t, { setTime, subframes: subframesAt(t), shutter: MB.shutterDeg ?? 180, fps: job.fps, focus: () => focusDist,
      seed: (seedBase ^ Math.imul((job.f0 ?? 0) + i + 1, 2654435761)) >>> 0 });
    const png = job.image === 'png';
    const url = canvas.toDataURL(png ? 'image/png' : 'image/jpeg', job.jpegQuality ?? cfg.render?.frame?.quality ?? 0.95);
    return { data: url.slice(url.indexOf(',') + 1), tracks: tracks(), subframes: subframesAt(t) };
  }
  const info = { renderer: rendererName, w, h, internal: fx.size, frames: job.frames, msaa, dof: !!dof, bloom: !!bloom, grade: grade.name,
    exposure: renderer.toneMappingExposure, warnings, anchors: Object.keys(set.anchors), cast: castKeys, merge: set.merge, rig: rig.name };
  /** The frame's pose, tracks and ground contact without drawing it (engine/probe.ts). */
  function probeAt(t) {
    setTime(t);
    const pos = Object.fromEntries([...castKeys.map((k) => [k, figs[k]]), ...(life?.probe ?? []).map((L) => [`life:${L.key}`, L.fig])]
      .map(([k, f]) => [k, f.getWorldPosition(V()).toArray().map((v) => Math.round(v * 100) / 100)]));
    return { t, tracks: tracks(), ground: ground(t), pos };
  }
  return { job, frameAt, probeAt, info };
}

window.__load = async (job) => {
  try { S = build(job); return S.info; } catch (e) { return { error: String(e && e.stack || e) }; }
};
window.__frame = (i) => {
  try { return S.frameAt((S.job.t0 ?? 0) + i / S.job.fps, i); } catch (e) { return { error: String(e && e.stack || e) }; }
};
/** Pose frame i (or each frame in a list) and return { t, tracks, ground } without rendering pixels. */
window.__probe = (is) => {
  try { return (Array.isArray(is) ? is : [is]).map((i) => S.probeAt((S.job.t0 ?? 0) + i / S.job.fps)); } catch (e) { return { error: String(e && e.stack || e) }; }
};

/** A labelled contact sheet: { cells: [{ src: base64 jpeg|png, label: [lines], mime }], cols, cellW, cellH, title, quality }. */
window.__sheet = async (o) => {
  const cols = o.cols, rows = Math.ceil(o.cells.length / cols), pad = o.pad ?? 12, lab = o.labelH ?? 64, top = o.title ? 70 : 0;
  const W = cols * (o.cellW + pad) + pad, H = top + rows * (o.cellH + lab + pad) + pad;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = o.bg ?? '#16181c'; g.fillRect(0, 0, W, H);
  if (o.title) {
    // shrink the title until it fits the sheet width (narrow sheets, e.g. a two-shot preview)
    let px = 34; g.font = `700 ${px}px Inter, sans-serif`;
    while (px > 14 && g.measureText(o.title).width > W - 2 * pad - 8) { px -= 2; g.font = `700 ${px}px Inter, sans-serif`; }
    g.fillStyle = '#f2f2f2'; g.fillText(o.title, pad + 4, 46);
  }
  const load = (src, mime) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = `data:${mime ?? 'image/jpeg'};base64,${src}`; });
  for (let i = 0; i < o.cells.length; i++) {
    const cell = o.cells[i], x = pad + (i % cols) * (o.cellW + pad), y = top + pad + Math.floor(i / cols) * (o.cellH + lab + pad);
    if (cell.src) { const im = await load(cell.src, cell.mime); g.drawImage(im, x, y, o.cellW, o.cellH); }
    else { g.fillStyle = '#400'; g.fillRect(x, y, o.cellW, o.cellH); }
    const lines = Array.isArray(cell.label) ? cell.label : [cell.label ?? ''];
    lines.forEach((l, j) => {
      g.fillStyle = j === 0 ? '#ffffff' : '#b8bcc4'; g.font = j === 0 ? '700 22px Inter, sans-serif' : '500 17px Inter, sans-serif';
      let s = String(l); while (s.length > 3 && g.measureText(s).width > o.cellW) s = s.slice(0, -2);
      g.fillText(s === String(l) ? s : s + '…', x + 2, y + o.cellH + 24 + j * 21);
    });
  }
  const url = c.toDataURL('image/jpeg', o.quality ?? 0.85);
  return url.slice(url.indexOf(',') + 1);
};
