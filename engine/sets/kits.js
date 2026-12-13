// Set kits: complete, enclosed, lived-in toy-scale sets (B5) built from a room builder and the prop library.
//   import { REGISTRY, buildSet } from './kits.js';
//   const set = buildSet({ kit: 'house.living', night: true, params: { door: 0.3, lights: true } }, cfg);
//   set = { group, anchors: { name: [x, y, z] }, practicals: [{ name, kind, pos, color, on, normal?, size? }],
//           bounds: { x0, x1, z0, z1, h }, outdoor, update(t, camera) }
// Axes: the floor is y 0, rooms are centred on the origin, the default camera looks toward -z (the back wall);
// facing 0 = toward +z. B5 units from cfg.set (doors, wall height). Everything is blank: no posters, signs or text.
// Common params: night (bool, also the kit's own key), lights (practicals on; default = night), door (main door open
// 0..1), props: [{ kind, at: [x, z], facing, y, params }], hide: [dressing names], colors: { wall, floor, accent }.
// update(t, camera) hides any wall (and the ceiling) the camera is behind: an off-camera cheat that never shows (B5).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plastic, fabric, matte, metal, glow, wallMat, floorMat, rbox, box, cyl, sphere, plane, shadowed, planksTexture, tilesTexture, canvasTexture, mulberry32 } from '../render/materials.js';
import { makeProp } from './props.js';
import { villageScene } from './kits-village.js';
import { towerFloor } from './kits-tower.js';

const D2R = Math.PI / 180;

function place(g, kind, params = {}, at = [0, 0], facing = 0, y = 0, name) {
  const p = makeProp(kind, params);
  p.position.set(at[0], y, at[1]); p.rotation.y = facing * D2R;
  if (name) p.name = name;
  g.add(p);
  return p;
}

// ---- the room builder -------------------------------------------------------------------------------------------
// openings: [{ wall: back|left|right|front, at: offset along the wall (x for back/front, z for left/right), w, h, y0,
//   kind: door|window|gap, main: true (the lit space behind it), open: 0..1, color,
//   doors only: peephole, mailSlot, knob, slats (props.door), prop: 'glassDoor' (+ leaves, swing, bell, frame) }]
// Every door opening gives three anchors: <name> (2.2 inside the room), <name>_sill (the threshold) and <name>_out
// (1.4 past the door, outside the room). Set params patch any kit's openings by name: `openings: { closet: { open:
// 0.4, peephole: true } }`, and `open: { closet: 0.4, door2: 1 }` opens any named door (not only the main one).
function room(S, P) {
  const patch = S.params?.openings ?? {}, openMap = S.params?.open ?? {};
  P = { ...P, openings: (P.openings ?? []).map((o) => {
    const n = o.name ?? (o.kind === 'door' ? 'door' : 'window'), q = { ...o, ...(patch[n] ?? {}) };
    if (typeof openMap === 'object' && openMap[n] !== undefined) q.open = openMap[n];
    return q;
  }) };
  const g = new THREE.Group(); g.name = 'ROOM';
  const { w, d } = P, h = P.h ?? S.cfg.set?.wallHeight ?? 9.5, t = 0.35;
  const wm = wallMat(P.wallColor ?? '#e9e4da');
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), P.floorMat ?? floorMat('#ffffff', planksTexture(undefined, [w / 6, d / 6])));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; fl.name = 'FLOOR'; g.add(fl);
  const sides = {
    back: { len: w, pos: (u, v, ww, hh) => [u - w / 2 + ww / 2, v + hh / 2, -d / 2 - t / 2], size: (ww, hh) => [ww, hh, t], normal: [0, 0, 1], line: [0, 0, -d / 2] },
    front: { len: w, pos: (u, v, ww, hh) => [w / 2 - u - ww / 2, v + hh / 2, d / 2 + t / 2], size: (ww, hh) => [ww, hh, t], normal: [0, 0, -1], line: [0, 0, d / 2] },
    left: { len: d, pos: (u, v, ww, hh) => [-w / 2 - t / 2, v + hh / 2, d / 2 - u - ww / 2], size: (ww, hh) => [t, hh, ww], normal: [1, 0, 0], line: [-w / 2, 0, 0] },
    right: { len: d, pos: (u, v, ww, hh) => [w / 2 + t / 2, v + hh / 2, u - d / 2 + ww / 2], size: (ww, hh) => [t, hh, ww], normal: [-1, 0, 0], line: [w / 2, 0, 0] },
  };
  // where an opening's centre sits in world space, and the rotation that faces into the room
  const frame = (side, at) => {
    if (side === 'back') return { p: [at, 0, -d / 2], ry: 0 };
    if (side === 'front') return { p: [at, 0, d / 2], ry: Math.PI };
    if (side === 'left') return { p: [-w / 2, 0, at], ry: Math.PI / 2 };
    return { p: [w / 2, 0, at], ry: -Math.PI / 2 };
  };
  const walls = [];
  const practicals = [], anchors = {};
  for (const [side, sd] of Object.entries(sides)) {
    const wg = new THREE.Group(); wg.name = `WALL_${side}`; wg.userData.hide = { normal: sd.normal, line: sd.line }; g.add(wg); walls.push(wg);
    // openings in wall coordinates (u along the wall from its left end seen from inside)
    const ops = (P.openings ?? []).filter((o) => o.wall === side).map((o) => {
      const u = side === 'back' ? o.at + w / 2 : side === 'front' ? w / 2 - o.at : side === 'left' ? d / 2 - o.at : o.at + d / 2;
      return { ...o, u0: u - o.w / 2, u1: u + o.w / 2, v0: o.y0 ?? 0, v1: (o.y0 ?? 0) + o.h };
    }).sort((a, b) => a.u0 - b.u0);
    let u = 0;
    const piece = (u0, u1, v0, v1) => { if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) return; const m = new THREE.Mesh(new THREE.BoxGeometry(...sd.size(u1 - u0, v1 - v0)), wm); m.position.set(...sd.pos(u0, v0, u1 - u0, v1 - v0)); shadowed(m); wg.add(m); };
    for (const o of ops) { piece(u, o.u0, 0, h); piece(o.u0, o.u1, o.v1, h); piece(o.u0, o.u1, 0, o.v0); u = o.u1; }
    piece(u, sd.len, 0, h);
    // baseboard (broken at floor-level openings, so nobody walks through it in a doorway)
    let b0 = 0;
    for (const [s0, s1] of [...ops.filter((o) => o.v0 < 0.4).map((o) => [o.u0, o.u1]), [sd.len, sd.len]]) {
      if (s0 - b0 > 1e-3) {
        const bb = new THREE.Mesh(new THREE.BoxGeometry(...sd.size(s0 - b0, 0.4).map((x, i) => (i === (side === 'left' || side === 'right' ? 0 : 2) ? 0.1 : x))), plastic(P.trim ?? '#f6f3ec', { roughness: 0.5, clearcoat: 0.2 }));
        const bp = sd.pos(b0, 0, s0 - b0, 0.4); bb.position.set(bp[0] + sd.normal[0] * (t / 2 + 0.05), 0.2, bp[2] + sd.normal[2] * (t / 2 + 0.05)); bb.receiveShadow = true; wg.add(bb);
      }
      b0 = Math.max(b0, s1);
    }
  }
  // doors, windows and the lit spaces behind them
  for (const o of P.openings ?? []) {
    const f = frame(o.wall, o.at);
    if (o.kind === 'door') {
      const dp = { w: o.w, h: o.h, open: o.open ?? 0, color: o.color, depth: t };
      for (const k of ['peephole', 'mailSlot', 'knob', 'slats', 'leaves', 'swing', 'bell', 'frame']) if (o[k] !== undefined) dp[k] = o[k];
      const dr = makeProp(o.prop ?? 'door', dp);
      dr.position.set(...f.p); dr.rotation.y = f.ry; g.add(dr); dr.userData.dynamic = true;
      const nrm = sides[o.wall].normal, nm = o.name ?? 'door';
      anchors[nm] = [f.p[0] + nrm[0] * 2.2, 0, f.p[2] + nrm[2] * 2.2];
      anchors[`${nm}_sill`] = [f.p[0] - nrm[0] * t / 2, 0, f.p[2] - nrm[2] * t / 2];
      anchors[`${nm}_out`] = [f.p[0] - nrm[0] * 1.4, 0, f.p[2] - nrm[2] * 1.4];
      if (o.main) { // the lit space behind the main door (B5), and the light strip under the door at night
        const out = new THREE.Group(); out.rotation.y = f.ry; out.position.set(...f.p); g.add(out);
        const back = new THREE.Mesh(new THREE.BoxGeometry(o.w + 6, h, 6), matte('#4a4440', 0.9, { side: THREE.BackSide })); back.position.set(0, h / 2, -3.2); out.add(back);
        const lit = S.lights;
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), lit ? glow('#ffb060', 4) : plastic('#555555')); panel.rotation.x = Math.PI / 2; panel.position.set(0, h - 0.05, -2.4); out.add(panel);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(o.w - 0.1, 0.1, 0.05), lit ? glow('#ff9a3c', 6) : matte('#020100'));
        strip.position.set(0, 0.06, 0.33); out.add(strip);
        const wp = new THREE.Vector3(0, 0.1, 0.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), f.ry).add(new THREE.Vector3(...f.p));
        practicals.push({ name: 'door', kind: 'strip', pos: wp.toArray(), normal: nrm, color: '#ff8a2a', on: lit && (o.open ?? 0) < 0.05, open: o.open ?? 0, mats: lit ? [panel.material, strip.material] : [] });
        if ((o.open ?? 0) > 0.05) practicals.push({ name: 'doorway', kind: 'spill', pos: [f.p[0], 4, f.p[2]], normal: nrm, color: '#ffb070', on: lit, open: o.open });
      }
    } else if (o.kind === 'window') {
      const wg = new THREE.Group(); wg.position.set(...f.p); wg.rotation.y = f.ry; g.add(wg);
      const y0 = o.y0 ?? 3, cy = y0 + o.h / 2;
      const night = S.night;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), glow(night ? '#22314f' : '#cfe6ff', night ? 0.35 : 1.4)); pane.position.set(0, cy, -0.25); wg.add(pane);
      const wf = plastic('#f4f1ea', { roughness: 0.5 });
      for (const [dy, dw, hh] of [[o.h / 2, o.w + 0.4, 0.22], [-o.h / 2, o.w + 0.6, 0.3]]) { const b = rbox(dw, hh, 0.45, wf, 0.04); b.position.set(0, cy + dy, 0); wg.add(b); }
      for (const s of [-1, 1]) { const b = rbox(0.22, o.h, 0.45, wf, 0.04); b.position.set(s * o.w / 2, cy, 0); wg.add(b); }
      const mull = rbox(0.12, o.h, 0.12, wf, 0.03); mull.position.set(0, cy, -0.2); wg.add(mull);
      if (o.blinds) { const sm = matte('#e8ebee'); const n = 9; for (let i = 0; i < n; i++) { const s = box(o.w, 0.1, 0.18, sm); s.position.set(0, cy + o.h / 2 - 0.25 - i * (o.h * (1 - (o.blinds ?? 0.5) * 0.4)) / n, -0.05); s.rotation.x = 0.6; wg.add(s); } }
      if (o.curtains) for (const s of [-1, 1]) { const c = rbox(1.0, o.h + 1.4, 0.25, fabric(o.curtains), 0.12); c.position.set(s * (o.w / 2 + 0.5), cy, 0.3); wg.add(c); }
      const nrm = sides[o.wall].normal;
      anchors[o.name ?? 'window'] = [f.p[0] + nrm[0] * 0.5, cy, f.p[2] + nrm[2] * 0.5];
      practicals.push({ name: o.name ?? 'window', kind: 'window', pos: [f.p[0], cy, f.p[2]], normal: nrm, size: [o.w, o.h], color: night ? '#a9c6ff' : '#fff1d8', on: true, mats: [pane.material], blinds: o.blinds ?? 0 });
    }
  }
  // ceiling with a light fixture (switched off unless lights are on and the kit says the ceiling is lit)
  let ceiling = null;
  if (P.ceiling !== false) {
    ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w + 1, d + 1), matte(P.ceilingColor ?? '#dcd7cd', 0.95)); ceiling.rotation.x = Math.PI / 2; ceiling.position.y = h; ceiling.name = 'CEILING';
    ceiling.userData.hide = { normal: [0, -1, 0], line: [0, h, 0] }; g.add(ceiling);
  }
  return { group: g, walls, ceiling, practicals, anchors, bounds: { x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2, h }, frame };
}

function ceilingFixtures(R, S, list, kind = 'ceilingLight', on = S.lights) {
  for (const [x, z] of list) {
    const f = makeProp(kind, { on, len: 4 }); f.position.set(x, R.bounds.h - (kind === 'tubeLight' ? 0.25 : 0.02), z); R.group.add(f);
    R.practicals.push({ name: kind === 'tubeLight' ? 'tube' : 'ceiling', kind: kind === 'tubeLight' ? 'tube' : 'ceiling', pos: [x, R.bounds.h - 0.4, z], color: kind === 'tubeLight' ? '#eef4ff' : '#fff2dc', on, mats: f.userData.glow ?? [] });
  }
}
function glowList(p) { return p.userData.glow ?? []; }

// params.doors -> room() openings (house.hallway; see the kit)
function hallwayDoors(S, P) {
  let mainSet = false;
  return P.doors.map((d, i) => {
    const kind = S.doors[d.kind] ? d.kind : 'interior', [dw, dh] = S.doors[kind];
    const main = d.main ?? (!mainSet && kind === 'entry');
    if (main) mainSet = true;
    const o = { wall: d.wall ?? 'left', at: d.at ?? 0, w: d.w ?? dw, h: d.h ?? dh, kind: 'door', main, open: d.open ?? (main ? P.door ?? 0 : 0),
      name: d.name ?? (main ? 'door' : `door${i + 1}`), color: d.color ?? (kind === 'closet' ? '#f6f4ef' : undefined),
      slats: d.slats ?? (kind === 'closet' ? true : undefined) };
    for (const k of ['peephole', 'mailSlot', 'knob', 'prop']) if (d[k] !== undefined) o[k] = d[k];
    return o;
  });
}

// the laundromat's far street view: a flat backdrop, a faint sky glow over dark building shapes (no signs, no windows)
function streetBackdrop(night, k) {
  const tex = canvasTexture(512, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, '#05070d'); gr.addColorStop(0.55, '#1a2236'); gr.addColorStop(1, '#0c1018'); }
    else { gr.addColorStop(0, '#9cc4ea'); gr.addColorStop(0.6, '#dcecf8'); gr.addColorStop(1, '#c8ccd0'); }
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = night ? '#06080c' : '#8a8e94';
    let x = 0, s = 5;
    while (x < w) { s = (s * 16807) % 2147483647; const bw = 40 + (s % 60), bh = 70 + (s % 90); c.fillRect(x, h - bh, bw, bh); x += bw + 2; }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(240, 100), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(k, k, k), fog: false }));
  m.name = 'STREET_BACKDROP';
  return m;
}
function concreteMat(lit, glowColor = '#ffffff', glowK = 0.12) {
  const tex = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#bdbbb4'; c.fillRect(0, 0, w, h);
    let r = 11; for (let i = 0; i < 2500; i++) { r = (r * 16807) % 2147483647; const x = r % w; r = (r * 16807) % 2147483647; const y = r % h;
      c.fillStyle = r % 2 ? 'rgba(90,90,88,0.12)' : 'rgba(235,233,228,0.12)'; c.fillRect(x, y, 2, 2); }
    c.fillStyle = 'rgba(70,70,66,0.5)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); // the slab joints
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: lit ? glowColor : '#000000', emissiveMap: lit ? tex : null, emissiveIntensity: lit ? glowK : 0 });
}

// ---- the kits ---------------------------------------------------------------------------------------------------
export const REGISTRY = {
  'house.living'(S, P) {
    const R = room(S, { w: 26, d: 22, wallColor: P.colors?.wall ?? '#e9e4da', floorMat: floorMat('#ffffff', planksTexture([96, 62, 36], [5, 4])),
      openings: [
        { wall: 'back', at: -8.5, w: S.doors.entry[0], h: S.doors.entry[1], kind: 'door', main: true, open: P.door ?? 0, name: 'door' },
        { wall: 'right', at: 1.5, w: 5, h: 4, y0: 2.8, kind: 'window', blinds: P.blinds ?? 0.5, curtains: '#55657a', name: 'window' },
        { wall: 'left', at: 6, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', name: 'door2' },
      ] });
    const g = R.group, A = R.anchors;
    place(g, 'couch', { color: P.colors?.accent ?? '#c9b694' }, [1, -8.6], 0, 0, 'couch');
    place(g, 'rug', { color: '#1f2f5c', r: 3.8 }, [1, -4.2]);
    place(g, 'coffeeTable', {}, [1, -4.6], 0, 0, 'table');
    place(g, 'cup', {}, [1.9, -4.5], 0, 1.48);
    const lamp = place(g, 'floorLamp', { on: S.lights }, [-4.6, -9.2], 0, 0, 'lamp');
    place(g, 'plant', { scale: 0.9 }, [6.4, -9.4], 0, 0, 'plant');
    place(g, 'picture', { w: 2.6, h: 1.8, seed: 1 }, [1, -10.9], 0, 6.2);
    place(g, 'bookshelf', {}, [-12.3, -2], 90, 0, 'shelf');
    const tv = place(g, 'tv', { on: S.night && S.lights && P.tv !== false }, [2, 10.3], 180, 0, 'tv');
    place(g, 'armchair', {}, [-9, 3], 60, 0, 'armchair');
    place(g, 'picture', { w: 1.6, h: 2.2, seed: 3, palette: ['#e6e1d6', '#3a7d6b', '#d98b3a', '#273248'] }, [12.9, 5.6, 7], -90, 0);
    ceilingFixtures(R, S, [[0, -1]], 'ceilingLight', S.lights && P.ceiling === true);
    Object.assign(A, { center: [0, 0, 0], couch: [1, 2.5, -8.0], table: [1, 1.5, -4.6], tv: [2, 3.2, 10.2], lamp: [-4.6, 6.1, -9.2], shelf: [-11.5, 0, -2], spot_l: [-3.5, 0, 0], spot_r: [3.5, 0, 0], entry: [-8.5, 0, -8] });
    R.practicals.push({ name: 'lamp', kind: 'lamp', pos: [-4.6, 6.1, -9.2], color: '#ffb062', on: S.lights, mats: glowList(lamp) });
    if (glowList(tv).length) R.practicals.push({ name: 'tv', kind: 'screen', pos: [2, 3.2, 10.0], normal: [0, 0, -1], color: '#6f9cff', on: true, mats: glowList(tv) });
    return R;
  },
  'house.bedroom'(S, P) {
    const R = room(S, { w: 22, d: 20, wallColor: P.colors?.wall ?? '#d9e2e8', floorMat: floorMat('#ffffff', planksTexture([110, 78, 50], [4, 4])),
      openings: [
        { wall: 'back', at: -5, w: 4.5, h: 3.6, y0: 3.2, kind: 'window', blinds: P.blinds ?? 0.6, curtains: '#3d4a5e', name: 'window' },
        { wall: 'right', at: -4, w: S.doors.closet[0], h: S.doors.closet[1], kind: 'door', name: 'closet', color: '#f6f4ef' },
        { wall: 'left', at: 5, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', main: true, open: P.door ?? 0, name: 'door' },
      ] });
    const g = R.group;
    place(g, 'bed', { color: P.colors?.accent ?? '#2f3b55' }, [5.5, -6.3], 0, 0, 'bed');
    const ns = place(g, 'nightstand', {}, [1.7, -8.6]);
    const lamp = place(g, 'tableLamp', { on: S.lights }, [1.7, -8.6], 0, 1.9, 'lamp');
    place(g, 'desk', {}, [-9.6, 0], 90, 0, 'desk');
    const mon = place(g, 'monitor', { on: S.night && S.lights }, [-10.2, 0], 90, 3.1);
    place(g, 'chair', {}, [-7.6, 0], -90, 0, 'chair');
    place(g, 'dresser', {}, [-6.5, -9.2], 0);
    place(g, 'rug', { color: '#5d6b5a', w: 6, d: 4.4 }, [0, 0]);
    place(g, 'ball', { color: '#d8572a' }, [-3, -6]);
    place(g, 'picture', { w: 2.0, h: 1.4, seed: 5 }, [5.5, -9.9], 0, 5.6);
    ceilingFixtures(R, S, [[0, 0]], 'ceilingLight', S.lights && P.ceiling === true);
    Object.assign(R.anchors, { center: [0, 0, 0], bed: [5.5, 1.6, -5.0], desk: [-7.6, 2.05, 0], chair: [-7.6, 2.05, 0], lamp: [1.7, 3.05, -8.6], spot_l: [-3, 0, 2], spot_r: [3, 0, 2] });
    R.practicals.push({ name: 'lamp', kind: 'lamp', pos: [1.7, 3.05, -8.6], color: '#ffb062', on: S.lights, mats: glowList(lamp) });
    if (glowList(mon).length) R.practicals.push({ name: 'monitor', kind: 'screen', pos: [-9.9, 4.1, 0], normal: [1, 0, 0], color: '#7aa8ff', on: true, mats: glowList(mon) });
    return R;
  },
  'house.kitchen'(S, P) {
    const R = room(S, { w: 24, d: 20, wallColor: P.colors?.wall ?? '#f0e6d2', floorMat: floorMat('#ffffff', tilesTexture('#e8e2d4', '#cfc6b4', 4, [6, 5])),
      openings: [
        { wall: 'back', at: -3, w: 4, h: 3, y0: 4.2, kind: 'window', blinds: P.blinds ?? 0.3, name: 'window' },
        { wall: 'left', at: 2, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', main: true, open: P.door ?? 0, name: 'door' },
      ] });
    const g = R.group;
    place(g, 'counter', { len: 12, color: P.colors?.accent ?? '#8a5a36' }, [-2, -8.7], 0, 0, 'counter');
    place(g, 'upperCabinets', { len: 5 }, [-8.5, -9.3]);
    place(g, 'upperCabinets', { len: 3 }, [3.0, -9.3]);
    place(g, 'fridge', {}, [8.9, -8.4], 0, 0, 'fridge');
    place(g, 'kitchenTable', {}, [4, 2], 0, 0, 'table');
    for (const [x, z, f] of [[2.5, 0, 0], [5.5, 0, 0], [2.5, 4, 180], [5.5, 4, 180]]) place(g, 'chair', { color: '#b5653a' }, [x, z], f);
    place(g, 'plant', { scale: 0.7 }, [-10.6, 8.6]);
    ceilingFixtures(R, S, [[0, -1]], 'ceilingLight', S.lights);
    Object.assign(R.anchors, { center: [0, 0, 0], fridge: [8.9, 0, -6.4], stove: [1, 3.5, -8.6], sink: [-5, 3.5, -8.6], table: [4, 3.2, 2], counter: [-2, 0, -6.6], spot_l: [-3.5, 0, 0], spot_r: [3.5, 0, 0] });
    return R;
  },
  // params.doors replaces the default doors with a project's own layout: [{ wall: back|left|right|front, at, kind:
  // entry|interior|closet, name, open, peephole, mailSlot, color, knob, slats, main }]. The first entry door is the main
  // one (the lit space behind it, the light under it; `door:` opens it); closets are louvered unless slats: false.
  'house.hallway'(S, P) {
    const W = 9, Dp = 34;
    const custom = Array.isArray(P.doors) ? hallwayDoors(S, P) : null;
    const R = room(S, { w: W, d: Dp, wallColor: P.colors?.wall ?? '#e9e4da', floorMat: floorMat('#ffffff', planksTexture([96, 62, 36], [2, 6])),
      openings: custom ?? [
        { wall: 'back', at: 0, w: S.doors.entry[0], h: S.doors.entry[1], kind: 'door', main: true, open: P.door ?? 0, name: 'door' },
        { wall: 'left', at: -8, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', name: 'door_l1' },
        { wall: 'right', at: -5, w: S.doors.closet[0], h: S.doors.closet[1], kind: 'door', name: 'closet', color: '#f6f4ef' },
        { wall: 'left', at: 6, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', name: 'door_l2' },
        { wall: 'right', at: 8, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', name: 'door_r2' },
      ] });
    const g = R.group;
    const clear = (wall, z) => !(custom ?? []).some((o) => o.wall === wall && Math.abs(o.at - z) < o.w / 2 + 1.2);
    place(g, 'rug', { color: '#6a2f2f', w: 3.6, d: 26 }, [0, 0]);
    if (clear('left', 1)) place(g, 'picture', { w: 1.4, h: 1.8, seed: 2 }, [-4.43, 1], 90, 5.6);
    if (clear('right', 1)) place(g, 'picture', { w: 1.6, h: 1.2, seed: 4 }, [4.43, 1], -90, 5.8);
    ceilingFixtures(R, S, [[0, -9], [0, 3]], 'ceilingLight', S.lights && P.ceiling !== false && !S.night);
    Object.assign(R.anchors, { center: [0, 0, 0], end: [0, 0, -14], near: [0, 0, 10], spot_l: [-1.6, 0, 0], spot_r: [1.6, 0, 0] });
    return R;
  },
  'school.classroom'(S, P) {
    const R = room(S, { w: 30, d: 26, h: 10.5, wallColor: P.colors?.wall ?? '#e8eadf', floorMat: floorMat('#ffffff', tilesTexture('#d8d4c4', '#c8c2b0', 4, [8, 7])),
      openings: [
        { wall: 'left', at: -6, w: 6, h: 4.5, y0: 3, kind: 'window', name: 'window' },
        { wall: 'left', at: 3, w: 6, h: 4.5, y0: 3, kind: 'window', name: 'window2' },
        { wall: 'right', at: 9, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', main: true, open: P.door ?? 0, name: 'door' },
      ] });
    const g = R.group;
    place(g, 'whiteboard', {}, [0, -12.85], 0, 5.4, 'board');
    place(g, 'teacherDesk', {}, [-6, -8.5], 0, 0, 'teacher');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) place(g, 'schoolDesk', { color: P.colors?.accent ?? '#d9b27a' }, [(c - 1) * 7, -2.5 + r * 5.5], 180);
    place(g, 'bookshelf', { w: 5, h: 4 }, [14.3, -2], -90);
    place(g, 'plant', { scale: 0.8 }, [13.5, -11.5]);
    ceilingFixtures(R, S, [[-7, -6], [7, -6], [-7, 4], [7, 4]], 'tubeLight', S.lights || !S.night);
    Object.assign(R.anchors, { center: [3.5, 0, 0.5], board: [0, 5.4, -12.6], teacher: [-6, 0, -6], front: [0, 0, -7], desk_mid: [0, 2.05, -0.8], aisle: [3.5, 0, 2], spot_l: [-3.5, 0, -6], spot_r: [3.5, 0, -6] });
    return R;
  },
  'school.hallway'(S, P) {
    const W = 12, Dp = 40;
    const R = room(S, { w: W, d: Dp, h: 10, wallColor: P.colors?.wall ?? '#e4e8e0', floorMat: floorMat('#ffffff', tilesTexture('#e6e4dc', '#d2cfc4', 2, [3, 10])),
      openings: [
        { wall: 'back', at: 0, w: S.doors.entry[0] + 1.6, h: S.doors.entry[1], kind: 'door', main: true, open: P.door ?? 0, name: 'door' },
        { wall: 'left', at: -10, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', name: 'door_l1', color: '#8ab0d8' },
        { wall: 'right', at: 4, w: S.doors.interior[0], h: S.doors.interior[1], kind: 'door', name: 'door_r1', color: '#8ab0d8' },
      ] });
    const g = R.group, lockerCol = P.colors?.accent ?? '#3f6fb5';
    for (const [x, z0, z1, f] of [[-5.2, -18, -12, 90], [-5.2, -7.8, 18, 90], [5.2, -18, 2, -90], [5.2, 6, 18, -90]]) {
      const n = Math.floor((z1 - z0) / 1.62); const l = place(g, 'locker', { color: lockerCol, n }, [x, (z0 + z1) / 2], f);
    }
    const cork = rbox(5, 3, 0.12, matte('#b98a55', 0.95), 0.04); cork.position.set(-5.9, 5.8, -3.8); cork.rotation.y = Math.PI / 2; g.add(cork); // blank board
    ceilingFixtures(R, S, [[0, -12], [0, 0], [0, 12]], 'tubeLight', S.lights || !S.night);
    Object.assign(R.anchors, { center: [0, 0, 0], end: [0, 0, -16], near: [0, 0, 12], lockers_l: [-3.6, 0, 4], lockers_r: [3.6, 0, -6], spot_l: [-2, 0, 0], spot_r: [2, 0, 0] });
    return R;
  },
  'school.cafeteria'(S, P) {
    const R = room(S, { w: 34, d: 30, h: 11, wallColor: P.colors?.wall ?? '#efe6cf', floorMat: floorMat('#ffffff', tilesTexture('#e2d8c0', '#cdbf9e', 4, [9, 8])),
      openings: [
        { wall: 'right', at: -6, w: 7, h: 5, y0: 2.8, kind: 'window', name: 'window' },
        { wall: 'right', at: 4, w: 7, h: 5, y0: 2.8, kind: 'window', name: 'window2' },
        { wall: 'left', at: 8, w: S.doors.entry[0] + 1, h: S.doors.entry[1], kind: 'door', main: true, open: P.door ?? 0, name: 'door' },
      ] });
    const g = R.group;
    place(g, 'counter', { len: 16, color: '#b8bcc0', top: '#d8dcde', sink: false, stove: false }, [0, -13.6], 0, 0, 'serving');
    for (let i = 0; i < 4; i++) place(g, 'tubeLight', { on: false, len: 2.4, color: '#ffd9a0' }, [-6 + i * 4, -13.6], 0, 4.6); // the warming lamps
    for (const [x, z] of [[-8, -4], [8, -4], [-8, 5], [8, 5]]) place(g, 'cafeteriaTable', { color: '#e6e0d2' }, [x, z], 0, 0);
    place(g, 'trashCan', {}, [-15.5, 12]);
    ceilingFixtures(R, S, [[-8, -6], [8, -6], [-8, 6], [8, 6]], 'tubeLight', S.lights || !S.night);
    Object.assign(R.anchors, { center: [0, 0, 0.5], serving: [0, 0, -11], table1: [-8, 1.9, -6], table2: [8, 1.9, -6], spot_l: [-3, 0, 0.5], spot_r: [3, 0, 0.5] });
    return R;
  },
  store(S, P) {
    const R = room(S, { w: 30, d: 28, h: 11, wallColor: P.colors?.wall ?? '#f2f2ee', floorMat: floorMat('#ffffff', tilesTexture('#ecebe6', '#dcdad2', 2, [8, 8])),
      openings: [{ wall: 'left', at: 8, w: 7, h: 7.8, kind: 'door', main: true, open: P.door ?? 0, name: 'door' }] });
    const g = R.group;
    for (const x of [-9, 0, 9]) { place(g, 'storeShelf', {}, [x, -2], 90); place(g, 'storeShelf', {}, [x + 0.01, -2], -90); }
    place(g, 'freezer', { len: 8, on: S.lights || !S.night }, [-9, -12.6], 0);
    place(g, 'freezer', { len: 8, on: S.lights || !S.night }, [3, -12.6], 0);
    place(g, 'checkout', { color: P.colors?.accent ?? '#4a5058' }, [-9, 9], 0, 0, 'checkout');
    place(g, 'crate', {}, [12, 10]); place(g, 'crate', { s: 1.2 }, [12.4, 11.6]);
    ceilingFixtures(R, S, [[-9, -8], [0, -8], [9, -8], [-9, 4], [0, 4], [9, 4]], 'tubeLight', S.lights || !S.night);
    Object.assign(R.anchors, { center: [-4.5, 0, 4], aisle1: [-4.5, 0, -2], aisle2: [4.5, 0, -2], checkout: [-9, 0, 7.5], freezer: [-9, 0, -10.5], spot_l: [-7, 0, 4], spot_r: [-2, 0, 4] });
    return R;
  },
  // A small, empty corner laundromat at street level that never goes dark. From the default camera (looking toward -z)
  // you face its glass front: a glass double door with push bars and a small bell (centre) and a wide window (left)
  // onto the street; six white front-load washers along the right wall, three stacks of two dryers along the left wall
  // (round glass doors propped open, drums lit inside), a long white folding table down the middle with two teal
  // plastic chairs, a plain gray breaker box on the left wall at hand height (a side lever), a ceiling of square glowing
  // panels edge to edge, white walls, white square floor tiles. Outside the glass: a sidewalk strip lit to a clean edge,
  // black beyond, a faint far street (`night: true` for the night street; the front wall never hides, so a camera on
  // the sidewalk sees the shop front; give it camera params.clamp: false when it looks in).
  // Light it with rig `laundromat` (bright, soft, near-shadowless). Lights OFF (e.g. one second of blackout): set
  // `lights: false` (panels dead, drums dark, the strip unlit, the breaker lever down) with rig `laundromat` +
  // params.off: true (= night.blackout): black but for the faint street glow through the glass.
  // params: lights, door (0..1, the glass door open, outward), breaker (lever up = on; default = lights), machines
  // (0..1 the machine doors' swing; default 1, propped open), running (default true: the top dryer of the back stack
  // shut with clothes in it), street (x the far glow; default 0.35 lit, 4 dark), strip (the lit strip's depth, 5.4),
  // lampK (lights off: the faint street-lamp glow on the sidewalk, default 0.3; 0 = none), colors: { wall, accent (the chairs) }. Props are named washer1..6, dryers1..3, table, chair1, chair2, breaker (hide:).
  // anchors: center door door_sill door_out outside edge breaker (stand here to work it) breaker_box table (the top)
  //   chair1 chair2 (seats) dryers washers window aisle_l aisle_r spot_l spot_r
  laundromat(S, P) {
    const W = 15, D = 22, H = 12, on = P.lights !== false, night = S.night;
    const R = room(S, { w: W, d: D, h: H, wallColor: P.colors?.wall ?? '#eeece6', trim: '#d2d3d0', ceilingColor: '#e5e4df',
      floorMat: floorMat('#ffffff', tilesTexture('#efeee9', '#ebe9e3', 4, [W / 5, D / 5], 'rgba(140,140,134,0.5)')),
      openings: [
        { wall: 'back', at: 0, w: 3.9, h: 8.0, kind: 'door', prop: 'glassDoor', open: P.door ?? 0, name: 'door' },
        { wall: 'back', at: -4.8, w: 4.4, h: 7.3, y0: 1.3, kind: 'gap', name: 'window' },
      ] });
    const g = R.group, alu = plastic('#5d6168', { roughness: 0.32, clearcoat: 0.4, metalness: 0.5 });
    const front = R.walls.find((w) => w.name === 'WALL_back'); // the shop front never hides (outside shots look at it)
    R.walls.splice(R.walls.indexOf(front), 1); delete front.userData.hide;
    // the ceiling: square glowing panels edge to edge on a light T-bar grid (hides with the ceiling)
    const cg = new THREE.Group(); cg.name = 'CEILING_PANELS'; cg.userData.hide = R.ceiling.userData.hide; g.add(cg); R.walls.push(cg);
    const panelMat = on ? glow('#f6f8fb', P.panelK ?? 2.4) : matte('#b9bbbe', 0.5);
    const nx = 6, nz = 9, pw = W / nx, pd = D / nz;
    const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(pw - 0.16, pd - 0.16), panelMat, nx * nz); inst.frustumCulled = false;
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) inst.setMatrixAt(i * nz + j, mtx.compose(new THREE.Vector3(-W / 2 + (i + 0.5) * pw, H - 0.03, -D / 2 + (j + 0.5) * pd), q, one));
    cg.add(inst);
    const tbar = plastic('#dcdcd7', { roughness: 0.4, clearcoat: 0.2 });
    for (let i = 0; i <= nx; i++) { const b = box(0.16, 0.1, D, tbar); b.position.set(-W / 2 + i * pw, H - 0.05, 0); cg.add(b); }
    for (let j = 0; j <= nz; j++) { const b = box(W, 0.1, 0.16, tbar); b.position.set(0, H - 0.05, -D / 2 + j * pd); cg.add(b); }
    R.practicals.push({ name: 'panels', kind: 'panel', pos: [0, H - 0.1, 0], normal: [0, -1, 0], size: [W, D], color: '#f6f8fb', on, mats: on ? [panelMat] : [] });
    // the wide front window: a metal frame with one mullion, clear glass, a sill
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.08, roughness: 0.03, clearcoat: 0.4, envMapIntensity: 0.15, depthWrite: false, side: THREE.DoubleSide });
    const wx0 = -7.0, wx1 = -2.6, wy0 = 1.3, wy1 = 8.6, zc = -D / 2 - 0.175;
    for (const [x0, x1, y0, y1] of [[wx0, wx1, wy0, wy0 + 0.16], [wx0, wx1, wy1 - 0.16, wy1], [wx0, wx0 + 0.16, wy0, wy1], [wx1 - 0.16, wx1, wy0, wy1], [-4.87, -4.73, wy0, wy1]]) {
      const b = rbox(x1 - x0, y1 - y0, 0.3, alu, 0.02); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, zc); g.add(b);
    }
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(wx1 - wx0, wy1 - wy0), glassM); pane.position.set((wx0 + wx1) / 2, (wy0 + wy1) / 2, zc); g.add(pane);
    const sill = rbox(4.7, 0.1, 0.45, plastic('#eeece6', { roughness: 0.5 }), 0.03); sill.position.set((wx0 + wx1) / 2, wy0 - 0.05, -D / 2 + 0.2); g.add(sill);
    R.practicals.push({ name: 'window', kind: 'window', pos: [(wx0 + wx1) / 2, (wy0 + wy1) / 2, -D / 2], normal: [0, 0, 1], size: [wx1 - wx0, wy1 - wy0], color: night ? '#9fb0d8' : '#fff1d8', on: true, mats: [] },
      { name: 'doorGlass', kind: 'window', pos: [0, 4.2, -D / 2], normal: [0, 0, 1], size: [3.9, 8.0], color: night ? '#9fb0d8' : '#fff1d8', on: true, mats: [] });
    // outside: the shop front's gray facade, the sidewalk strip lit to a clean edge, black beyond, the far street
    const out = new THREE.Group(); out.name = 'OUTSIDE'; g.add(out);
    const zf = -D / 2 - 0.35, edge = zf - (P.strip ?? 5.4), curb = zf - 8;
    const fac = matte('#8b8e93', 0.88);
    for (const [x0, x1, y0, y1] of [[-W / 2 - 0.35, wx0, 0, H], [wx1, -2.15, 0, H], [2.15, W / 2 + 0.35, 0, H], [-2.15, 2.15, 8.22, H], [wx0, wx1, 0, wy0], [wx0, wx1, wy1, H], [-W / 2 - 0.35, W / 2 + 0.35, H, H + 9]]) {
      const b = box(x1 - x0, y1 - y0, 0.04, fac); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, zf - 0.03); out.add(b);
    }
    const band = rbox(W + 0.2, 1.1, 0.12, matte('#3a3c40', 0.7), 0.03); band.position.set(0, 10.2, zf - 0.1); out.add(band); // blank, no sign
    const sm = on ? concreteMat(true) : concreteMat((P.lampK ?? 0.3) > 0, '#9fb0d8', P.lampK ?? 0.3); sm.map.repeat.set(26 / 4.5, (zf - edge) / 4.5);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(26, 0.2, zf - edge), sm); strip.position.set(0, -0.1, (zf + edge) / 2); strip.receiveShadow = true; strip.name = 'SIDEWALK_LIT'; out.add(strip);
    const dark = matte('#0b0c0e', 0.9);
    const rest = new THREE.Mesh(new THREE.BoxGeometry(26, 0.2, edge - curb), dark); rest.position.set(0, -0.1, (edge + curb) / 2); rest.receiveShadow = true; out.add(rest);
    const cb = box(26, 0.4, 0.4, matte('#111214', 0.9)); cb.position.set(0, -0.2, curb - 0.2); out.add(cb);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(260, 80), matte('#07080a', 0.9)); st.rotation.x = -Math.PI / 2; st.position.set(0, -0.4, curb - 40.4); out.add(st);
    const far = streetBackdrop(night, P.street ?? (on ? 0.35 : 4)); far.position.set(0, 30, curb - 70); out.add(far);
    // the machines, the table, the chairs, the breaker box
    const mopen = P.machines ?? 1;
    for (let i = 0; i < 6; i++) place(g, 'washer', { open: mopen, lit: on }, [W / 2 - 1.32, -7.0 + i * 2.35], -90, 0, `washer${i + 1}`);
    [2.4, 5.15, 7.9].forEach((z, i) => {
      const run = P.running !== false && i === 2;
      place(g, 'dryer', { stack: 2, open: run ? [mopen, 0] : mopen, clothes: run ? [false, true] : false, lit: on }, [-W / 2 + 1.32, z], 90, 0, `dryers${i + 1}`);
    });
    place(g, 'foldingTable', { len: 12.6 }, [0, 3.8], 90, 0, 'table');
    place(g, 'plasticChair', { color: P.colors?.accent ?? '#2f8a8e' }, [2.6, 1.5], -90, 0, 'chair1');
    place(g, 'plasticChair', { color: P.colors?.accent ?? '#2f8a8e' }, [-2.6, 6.5], 90, 0, 'chair2');
    place(g, 'breakerBox', { on: P.breaker ?? on }, [-W / 2, -3], 90, 3.5, 'breaker');
    Object.assign(R.anchors, { center: [0, 0, -5], outside: [0, 0, zf - 2.2], edge: [0, 0, edge], breaker: [-W / 2 + 2.0, 0, -3], breaker_box: [-W / 2 + 0.3, 3.5, -3],
      table: [0, 2.55, 6], chair1: [2.6, 2.0, 1.5], chair2: [-2.6, 2.0, 6.5], dryers: [-3.4, 0, 5.15], washers: [3.4, 0, -1.2], window: [(wx0 + wx1) / 2, (wy0 + wy1) / 2, -D / 2 + 0.5],
      aisle_l: [-3.2, 0, 1], aisle_r: [3.2, 0, 1], spot_l: [-2.4, 0, -5], spot_r: [2.4, 0, -5] });
    return R;
  },
  street(S, P) { return outdoor(S, P, 'street'); },
  park(S, P) { return outdoor(S, P, 'park'); },
  forest(S, P) { return outdoor(S, P, 'forest'); },
  terrain(S, P) { return outdoor(S, P, 'terrain'); },
  obby(S, P) { return outdoor(S, P, 'obby'); },
  ruins(S, P) { return outdoor(S, P, 'ruins'); },
  'village.square'(S, P) { return outdoor(S, P, 'village', 'square'); },   // the toy medieval village (kits-village.js)
  'village.gate'(S, P) { return outdoor(S, P, 'village', 'gate'); },
  'village.meadow'(S, P) { return outdoor(S, P, 'village', 'meadow'); },
  'village.tower'(S, P) { return outdoor(S, P, 'village', 'tower'); },     // the Great Tower on its hill above the village (kits-village.js)
  'tower.floor'(S, P) { return towerFloor(S, P); },                       // one round floor inside the Great Tower, with a trap (kits-tower.js)
};

// ---- outdoor kits -----------------------------------------------------------------------------------------------
function ground(size, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.name = 'GROUND'; return m; }

function building(w, h, d, color, night, rnd, lit = 0.45) {
  const g = new THREE.Group();
  g.add(Object.assign(rbox(w, h, d, matte(color, 0.85), 0.2), { name: 'facade' }));
  g.children[0].position.y = h / 2;
  const winOn = glow('#ffd59a', 1.4), winOff = plastic(night ? '#1a2234' : '#9cc4e4', { roughness: 0.1, clearcoat: 1 });
  const glows = [];
  for (let y = 4.5; y < h - 1.5; y += 3.6) for (let x = -w / 2 + 1.6; x < w / 2 - 1.2; x += 2.8) {
    const on = night && rnd() < lit;
    const m = rbox(1.6, 2.0, 0.12, on ? winOn : winOff, 0.05); m.position.set(x + 0.4, y, d / 2 + 0.02); g.add(m);
    if (on) glows.push(winOn);
  }
  const door = rbox(2.4, 4.0, 0.2, plastic('#5a3a24', { roughness: 0.5 }), 0.06); door.position.set(-w / 4, 2.0, d / 2 + 0.06); g.add(door);
  const aw = rbox(4.0, 0.3, 1.6, plastic(['#c84a3a', '#3a7a5a', '#3a5a9a'][Math.floor(rnd() * 3)], { roughness: 0.5 }), 0.1); aw.position.set(-w / 4, 4.6, d / 2 + 0.7); aw.rotation.x = 0.25; g.add(aw);
  g.userData.glow = glows.length ? [winOn] : [];
  return g;
}

// ---- ruins helpers ----------------------------------------------------------------------------------------------
// A burned-out concrete husk: empty dark window holes (no glass, no glow), a jagged broken top, one exposed floor
// slab. Blank: no signs, no marks.
function husk(w, h, d, color, rnd) {
  const g = new THREE.Group(), mat = matte(color, 0.92), hole = matte('#15120f', 0.95), slabM = matte('#9a948a', 0.9);
  const body = rbox(w, h, d, mat, 0.15); body.position.y = h / 2; g.add(body);
  for (let i = 0, x = -w / 2; i < 3; i++) { // the broken top: stepped chunks of uneven height
    const cw = w / 3, ch = 1 + rnd() * 3.5;
    if (rnd() < 0.75) { const c = rbox(cw - 0.2, ch, d - 0.4, mat, 0.15); c.position.set(x + cw / 2, h + ch / 2 - 0.1, 0); c.rotation.z = (rnd() - 0.5) * 0.08; g.add(c); }
    x += cw;
  }
  for (let y = 3.6; y < h - 1.2; y += 3.4) for (let x = -w / 2 + 1.5; x < w / 2 - 1.1; x += 2.6) {
    if (rnd() < 0.12) continue; // a filled-in or collapsed bay
    const m = rbox(1.4, 1.9, 0.3, hole, 0.04); m.position.set(x + 0.35, y, d / 2 - 0.05); g.add(m);
  }
  const fy = 3 + Math.floor(rnd() * Math.max(1, (h - 6) / 3.4)) * 3.4; // one floor slab sticking out of a blown-out bay
  const slab = rbox(w * 0.45, 0.4, 2.4, slabM, 0.08); slab.position.set((rnd() - 0.5) * w * 0.4, fy, d / 2 + 0.6); slab.rotation.z = (rnd() - 0.5) * 0.18; g.add(slab);
  return g;
}
// The far ruined skyline: jagged silhouettes on a transparent canvas (the rig's sky shows through), toned to the haze.
function ruinSkyline(night, tone) {
  const tex = canvasTexture(1024, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = tone ?? (night ? '#07080b' : '#6b5d50');
    let x = 0, s = 9;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    while (x < w) {
      const bw = 30 + r() * 70, bh = 50 + r() * 150; c.beginPath(); c.moveTo(x, h);
      c.lineTo(x, h - bh); const steps = 2 + Math.floor(r() * 4);
      for (let k = 1; k <= steps; k++) c.lineTo(x + (bw * k) / steps, h - bh + (r() - 0.3) * 40);
      c.lineTo(x + bw, h); c.closePath(); c.fill(); x += bw + r() * 6;
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(360, 90), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.2, fog: false }));
  m.name = 'RUIN_SKYLINE'; return m;
}
// A soft smoke column (static): stacked soft blobs widening as they rise, on a transparent plane.
function smokePlume(color = '#4a4440') {
  const tex = canvasTexture(128, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { const y = h - 20 - i * 34, r = 18 + i * 3.4, x = w / 2 + Math.sin(i * 0.7) * (4 + i * 1.6);
      const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color + 'cc'); gr.addColorStop(1, color + '00');
      c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 88), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  m.name = 'SMOKE'; return m;
}

function outdoor(S, P, kind, area) {
  const g = new THREE.Group(); g.name = kind.toUpperCase();
  const anchors = { center: [0, 0, 0], spot_l: [-3.5, 0, 0], spot_r: [3.5, 0, 0] }, practicals = [], walls = [];
  const rnd = mulberry32(P.seed ?? 7);
  const night = S.night, lights = S.lights;
  if (kind === 'street') { // the near sidewalk top is y 0 (figures stand on it); the road is 0.4 lower, past a curb
    const gr = ground(160, matte('#5a5d62', 0.9)); gr.position.y = -0.4; g.add(gr);
    const road = plane(160, 12, floorMat('#3a3c40')); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.39, -9); g.add(road);
    for (let x = -70; x < 70; x += 6) { const ln = plane(3, 0.25, matte('#e8e0c0', 0.6)); ln.rotation.x = -Math.PI / 2; ln.position.set(x, -0.38, -9); g.add(ln); }
    for (const [z, d] of [[0.6, 6], [-18.6, 6]]) { const sw = rbox(160, 0.4, d, matte('#b8b4aa', 0.8), 0.1); sw.position.set(0, -0.2, z); g.add(sw); }
    const cols = ['#c8a882', '#9a6a5a', '#d8cbb0', '#7a8a9a', '#b07a5a', '#e0d4bc'];
    let x = -60;
    while (x < 60) { const w = 9 + Math.floor(rnd() * 6), h = 12 + Math.floor(rnd() * 14);
      const b = building(w, h, 10, cols[Math.floor(rnd() * cols.length)], night, rnd, lights ? 0.45 : 0); b.position.set(x + w / 2, -0.4, -27); g.add(b); // lights: false = no lit windows either
      // the camera-side row hides whenever the camera stands behind its front face (an off-camera cheat, B5)
      const b2 = building(w, h * 0.8, 10, cols[Math.floor(rnd() * cols.length)], night, rnd, lights ? 0.45 : 0); b2.position.set(x + w / 2, -0.4, 9); b2.rotation.y = Math.PI; g.add(b2);
      b2.userData.hide = { normal: [0, 0, -1], line: [0, 0, 4] }; walls.push(b2);
      practicals.push(...b.userData.glow.map((m) => ({ name: 'windows', kind: 'windows', pos: [x + w / 2, 6, -22], color: '#ffd59a', on: true, mats: [m] })));
      x += w + 0.4; }
    for (const lx of [-16, 0, 16]) { const sl = place(g, 'streetlight', { on: night && lights }, [lx, -2.4], 0, 0); practicals.push({ name: 'streetlight', kind: 'streetlight', pos: [lx, 11.0, -0.2], color: '#ffd9a0', on: night && lights, mats: glowList(sl) }); }
    place(g, 'car', { color: P.colors?.accent ?? '#d23a3a' }, [-8, -5.5], 90, -0.4);
    place(g, 'car', { color: '#3a6ad2' }, [14, -12.5], -90, -0.4);
    place(g, 'hydrant', {}, [6, -1.8], 0, 0); place(g, 'trashCan', {}, [-12, 2.5], 0, 0);
    for (const tx of [-24, 24]) place(g, 'tree', { scale: 0.75 }, [tx, 2.2], 0, 0);
    Object.assign(anchors, { center: [0, 0, 0.5], road: [0, -0.4, -9], across: [0, 0, -18], car: [-8, -0.4, -5.5], streetlight: [0, 0, -2.4], spot_l: [-3.5, 0, 0.5], spot_r: [3.5, 0, 0.5] });
  } else if (kind === 'park') {
    g.add(ground(200, matte('#5f9a48', 0.85)));
    const path = new THREE.Mesh(new THREE.RingGeometry(9, 13, 64), matte('#c8b48a', 0.8)); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.015, -10); path.receiveShadow = true; g.add(path);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.MeshPhysicalMaterial({ color: '#3a7aa8', roughness: 0.08, clearcoat: 1 })); pond.rotation.x = -Math.PI / 2; pond.position.set(-16, 0.03, -14); g.add(pond);
    place(g, 'bench', {}, [-4, -4], 0, 0, 'bench'); place(g, 'bench', {}, [6, -20], 200);
    place(g, 'swingSet', {}, [14, -12], -20); place(g, 'slide', {}, [20, -2], -70);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + rnd() * 0.3, r = 26 + rnd() * 14; place(g, rnd() < 0.3 ? 'pine' : 'tree', { scale: 0.8 + rnd() * 0.5, seed: i }, [Math.cos(a) * r, Math.sin(a) * r - 10], rnd() * 360); }
    for (let i = 0; i < 8; i++) { const a = rnd() * Math.PI * 2, r = 16 + rnd() * 8; place(g, 'bush', { scale: 0.8 + rnd() * 0.6 }, [Math.cos(a) * r, Math.sin(a) * r - 6]); }
    place(g, 'fence', { len: 30 }, [0, -34]);
    for (const lx of [-10, 10]) { const sl = place(g, 'streetlight', { on: night && lights }, [lx, -2], 0); practicals.push({ name: 'lamp', kind: 'streetlight', pos: [lx, 11.4, 0.2], color: '#ffd9a0', on: night && lights, mats: glowList(sl) }); }
    Object.assign(anchors, { bench: [-4, 2.0, -3.6], swings: [14, 0, -9], slide: [17, 0, -2], pond: [-16, 0, -8], path: [0, 0, 1] });
  } else if (kind === 'forest') {
    g.add(ground(200, matte('#4a5e34', 0.9)));
    const path = plane(4, 80, matte('#7a6448', 0.9)); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.012, -20); path.rotation.z = 0.12; g.add(path);
    for (let i = 0; i < 70; i++) {
      const x = (rnd() - 0.5) * 90, z = -rnd() * 70 + 22;
      if (Math.abs(x - (z + 20) * -0.12) < 7 && z > -40) continue; // keep the clearing and the path open
      place(g, rnd() < 0.55 ? 'pine' : 'tree', { scale: 0.9 + rnd() * 0.8, leaf: rnd() < 0.5 ? '#2f6a45' : '#3a7a3a', seed: i }, [x, z], rnd() * 360);
    }
    for (let i = 0; i < 12; i++) { const x = (rnd() - 0.5) * 40, z = -rnd() * 40 + 10; if (Math.abs(x) < 5) continue; place(g, ['rock', 'bush', 'stump', 'log'][i % 4], { scale: 0.7 + rnd() * 0.6 }, [x, z], rnd() * 360); }
    place(g, 'log', {}, [-4.5, -3], 70, 0, 'log');
    Object.assign(anchors, { log: [-4.5, 1.3, -3], path: [0, 0, -12], deep: [0, 0, -30] });
  } else if (kind === 'terrain') { // a flat blocky-terrain world of smooth rounded tiles (never voxel cubes)
    const T = 4, N = 22, tileGeo = new THREE.BoxGeometry(1, 1, 1);
    const rounded = rbox(T - 0.08, 1, T - 0.08, plastic('#ffffff', { roughness: 0.55, clearcoat: 0.25 }), 0.35).geometry;
    const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
    const inst = new THREE.InstancedMesh(rounded, mat, N * N); inst.castShadow = inst.receiveShadow = true;
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    let k = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = (i - N / 2 + 0.5) * T, z = (j - N / 2 + 0.5) * T - 10;
      const water = Math.hypot(x + 22, z + 28) < 11, sand = !water && Math.hypot(x + 22, z + 28) < 15;
      const terrace = !water && (x > 14 && z < -14) ? 1 : (x > 24 && z < -24) ? 2 : 0;
      const top = water ? -0.35 : terrace * 1.0;
      m4.makeScale(1, 1, 1).setPosition(x, top - 0.5, z); inst.setMatrixAt(k, m4);
      const v = (rnd() - 0.5) * 0.06;
      c.set(water ? '#3a86c8' : sand ? '#e0cc8a' : terrace ? '#6aa84a' : '#78b850').offsetHSL(0, 0, v); inst.setColorAt(k, c); k++;
    }
    g.add(inst);
    for (let i = 0; i < 14; i++) { const x = (rnd() - 0.5) * 70, z = -rnd() * 60 + 14; if (Math.abs(x) < 8 && z > -14) continue; if (Math.hypot(x + 22, z + 28) < 14) continue; place(g, 'tree', { scale: 0.7 + rnd() * 0.5, seed: i, leaf: '#3e9a3a' }, [x, z], rnd() * 360, (x > 14 && z < -14) ? 1 : 0); }
    for (let i = 0; i < 6; i++) place(g, 'rock', { scale: 0.6 + rnd() * 0.8 }, [(rnd() - 0.5) * 50, -rnd() * 40], rnd() * 360);
    Object.assign(anchors, { water: [-22, 0, -20], hill: [20, 1, -20] });
  } else if (kind === 'ruins') { // a broken city street after the collapse: husks, rubble, a wreck, barriers, a far wall
    // params: wall (the far city wall with its towers, default true), fence (default true), car (default true),
    // ring (a lamp-ring safe zone: true | [x, z]; ringR, ringOn, ringGap), barrel / rubble (false = leave out),
    // fire (a burning barrel at `barrel`, default = night), smoke (far plumes, default true), seed, colors.{ground, accent}
    const gr = ground(200, matte(P.colors?.ground ?? '#6e665a', 0.95)); gr.position.y = -0.4; g.add(gr);
    const road = plane(160, 12, matte('#403e3a', 0.9)); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.39, -9); g.add(road);
    for (let i = 0; i < 26; i++) { const cr = plane(0.12, 1.5 + rnd() * 4, matte('#24221f', 0.95)); cr.rotation.x = -Math.PI / 2; cr.rotation.z = rnd() * Math.PI;
      cr.position.set((rnd() - 0.5) * 60, -0.38, -9 + (rnd() - 0.5) * 10); g.add(cr); } // cracks in the asphalt
    for (const [z, d] of [[0.6, 6], [-18.6, 6]]) for (let x = -70; x < 70; x += 5) { // broken sidewalk slabs, some tipped
      if (rnd() < 0.08) continue;
      const sl = rbox(4.8, 0.4, d - 0.2, matte(rnd() < 0.5 ? '#a49e92' : '#948e82', 0.9), 0.08); sl.position.set(x + 2.5, -0.2, z);
      if (Math.abs(x) > 8 && rnd() < 0.18) { sl.rotation.z = (rnd() - 0.5) * 0.12; sl.rotation.x = (rnd() - 0.5) * 0.08; }
      g.add(sl);
    }
    const cols = ['#78756f', '#67645f', '#86827b', '#5c5b59', '#7b7067'];
    let x = -64;
    while (x < 64) { const w = 9 + Math.floor(rnd() * 6), h = 10 + Math.floor(rnd() * 16);
      const b = husk(w, h, 10, cols[Math.floor(rnd() * cols.length)], rnd); b.position.set(x + w / 2, -0.4, -28); g.add(b);
      const b2 = husk(w, h * 0.7, 10, cols[Math.floor(rnd() * cols.length)], rnd); b2.position.set(x + w / 2, -0.4, 9); b2.rotation.y = Math.PI; g.add(b2);
      b2.userData.hide = { normal: [0, 0, -1], line: [0, 0, 4] }; walls.push(b2);
      x += w + (rnd() < 0.25 ? 3 + rnd() * 4 : 0.4); } // gaps where a building came down
    if (P.rubble !== false) for (const [rx, rz, sc, sd] of [[-16, -21.5, 1.6, 2], [9, -22, 1.3, 3], [-5, 3.2, 0.8, 4], [19, 2.8, 1.0, 5], [-27, -14, 1.2, 6], [27, -6, 1.1, 7]])
      place(g, 'rubble', { scale: sc, seed: sd }, [rx, rz], rnd() * 360, rz > -1 ? 0 : -0.4);
    if (P.car !== false) place(g, 'wreck', { color: P.colors?.accent ?? '#6a4632' }, [-9, -6], 78, -0.4, 'wreck');
    for (const [bx, bf] of [[7, 4], [11.4, -6], [15.8, 3]]) place(g, 'barrier', { len: 4 }, [bx, -9 + (bf % 2)], bf, -0.4, null);
    if (P.fence !== false) place(g, 'chainFence', { len: 30, h: 5, torn: 4 }, [2, -20.6], 0, 0, 'fence');
    for (const [tx, tz, sd] of [[-22, 2.6, 1], [23, 2.4, 2], [-12, -19.8, 3]]) place(g, 'deadTree', { scale: 0.9 + rnd() * 0.3, seed: sd }, [tx, tz], rnd() * 360);
    for (const [lx, lean] of [[-22, 0], [-13, 0.2], [24, 0]]) { const sl = place(g, 'streetlight', { on: false }, [lx, -2.4], 0, 0); sl.rotation.z = lean; }
    if (P.ring) { // a safe zone: a lamp ring (ring: true | [x, z]; ringR, ringOn default true, ringGap: a post index left out)
      const [rx, rz] = Array.isArray(P.ring) ? P.ring : [0, 0.5], ringOn = P.ringOn ?? true;
      const ring = place(g, 'lampRing', { r: P.ringR ?? 5, on: ringOn, gap: P.ringGap ?? null }, [rx, rz], 0, 0, 'ring');
      const rr = P.ringR ?? 5; // the warm key comes from the camera-side lamp (+z), low and in front, never from the centre (a hot spot)
      if (ringOn) practicals.push({ name: 'ring', kind: 'lamp', pos: [rx, 3.4, rz + rr * 0.9], color: '#ffc27a', on: true, mats: glowList(ring) });
      anchors.ring = [rx, 0, rz];
    }
    const fire = P.fire ?? night;
    const barrel = P.barrel === false ? null : place(g, 'fireBarrel', { on: fire }, [5.5, 2.2], 0, 0, 'barrel');
    if (fire && barrel) practicals.push({ name: 'fire', kind: 'fire', pos: [5.5, 3.4, 2.2], color: '#ff8a3a', on: true, mats: glowList(barrel) });
    if (P.wall !== false) { // the far wall: one long blank concrete wall with squat towers, lit at night
      const wm = matte('#77726a', 0.92);
      const wall = rbox(260, 24, 3, wm, 0.3); wall.position.set(0, 11.6, -78); g.add(wall);
      for (let tx = -100; tx <= 100; tx += 40) { const tw = rbox(9, 34, 9, wm, 0.4); tw.position.set(tx, 16.6, -76); g.add(tw);
        const lamp = rbox(3, 1.2, 0.6, night ? glow('#ffe2b0', 4) : matte('#2a2826', 0.6), 0.2); lamp.position.set(tx, 30, -71.4); g.add(lamp);
        if (night) practicals.push({ name: 'tower', kind: 'tower', pos: [tx, 30, -71], color: '#ffe2b0', on: true, mats: [lamp.material] }); }
    }
    const sky = ruinSkyline(night, P.colors?.skyline); sky.position.set(0, 40, -140); g.add(sky);
    if (P.smoke !== false) for (const [sx, sz] of [[-38, -110], [30, -125]]) { const sm = smokePlume(night ? '#151417' : '#5a5048'); sm.position.set(sx, 40, sz); g.add(sm); }
    Object.assign(anchors, { center: [0, 0, 0.5], road: [0, -0.4, -9], across: [0, 0, -18], wreck: [-9, -0.4, -6], barrier: [11, -0.4, -9], fence: [2, 0, -19.6],
      gap: [6, 0, -19.6], barrel: [5.5, 0, 2.2], rubble: [-5, 0, 3.2], wall: [0, 0, -76], spot_l: [-3.5, 0, 0.5], spot_r: [3.5, 0, 0.5] });
  } else if (kind === 'village') { // the bright toy medieval village: square, gate or meadow (engine/sets/kits-village.js)
    const vb = villageScene(g, S, P, { place, anchors, practicals, walls, rnd, glowList, area });
    if (vb?.bounds) g.userData.bounds = vb.bounds;
  } else if (kind === 'obby') { // obstacle-course platforms floating over a void
    const cols = P.colors?.platforms ?? ['#e84a4a', '#f0a030', '#f0d040', '#4ac070', '#3a9ae8', '#9a5ae8'];
    const plat = (w, d, x, y, z, ci, name) => { const p = rbox(w, 1.0, d, plastic(cols[ci % cols.length], { roughness: 0.3, clearcoat: 0.8 }), 0.3); p.position.set(x, y - 0.5, z); g.add(p); if (name) anchors[name] = [x, y, z]; return p; };
    plat(12, 12, 0, 0, 0, 4, 'start');
    const pad = rbox(4, 0.2, 4, glow('#7af0a0', 0.6), 0.1); pad.position.set(0, 0.1, 2.5); g.add(pad);
    const steps = [[0, 1.0, -10], [4, 2.0, -16], [-1, 3.0, -22], [-6, 4.0, -27], [-2, 5.0, -33]];
    steps.forEach(([x, y, z], i) => plat(4, 4, x, y, z, i, `step${i + 1}`));
    plat(1.2, 12, 4, 5.0, -44, 2, 'beam');
    plat(10, 10, 4, 5.0, -56, 3, 'checkpoint');
    const cp = rbox(3.6, 0.2, 3.6, glow('#7af0a0', 0.8), 0.1); cp.position.set(4, 5.1, -56); g.add(cp);
    const mover = plat(4, 4, 4, 6.0, -66, 5, 'mover'); mover.userData.dynamic = true;
    plat(12, 12, 4, 7.0, -78, 0, 'finish');
    const pole = cyl(0.15, 0.15, 6, plastic('#f2f2f2'), 10); pole.position.set(8, 10, -80); g.add(pole);
    const flag = rbox(2.4, 1.5, 0.1, plastic('#e84a4a'), 0.04); flag.position.set(9.2, 12.2, -80); g.add(flag); // a plain flag, no mark
    // the void below: a far, soft floor so the shadowless depth still reads
    const voidG = ground(400, matte(night ? '#0a0f1e' : '#8ab8e8', 1)); voidG.position.y = -60; g.add(voidG);
    g.userData.mover = mover;
    Object.assign(anchors, { center: [0, 0, 0], spot_l: [-3, 0, 0], spot_r: [3, 0, 0] });
  }
  for (const pr of P.props ?? []) { // dressing; practical: a light kind (lamp, spill, streetlight, screen) makes it a night light source; anchor: a name
    const p = place(g, pr.kind, pr.params ?? {}, pr.at ?? [0, 0], pr.facing ?? 0, pr.y ?? 0, pr.anchor);
    if (pr.anchor) anchors[pr.anchor] = [pr.at?.[0] ?? 0, pr.y ?? 0, pr.at?.[1] ?? 0];
    if (pr.practical && p.userData.light && (p.userData.glow ?? []).length) {
      p.updateMatrixWorld(true); const wp = new THREE.Vector3(...p.userData.light).applyMatrix4(p.matrixWorld);
      practicals.push({ name: pr.anchor ?? pr.kind, kind: pr.practical, pos: wp.toArray(), color: pr.color ?? '#ffe2b0', on: true, mats: glowList(p) });
    }
  }
  return { group: g, walls, ceiling: null, practicals, anchors, bounds: g.userData.bounds ?? { x0: -60, x1: 60, z0: -60, z1: 30, h: 40 }, outdoor: true };
}

// ---- static merge: one mesh per material for everything that never moves (fewer draw calls in SwiftShader) --------
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), drop = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    for (let p = o; p && p !== root; p = p.parent) if (p.userData.dynamic || p.userData.hide || !p.visible) return; // hidden (hide:) stays out
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv || !geo.attributes.normal) return;
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}`;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
    buckets.get(key).geos.push(geo); drop.push(o);
  });
  for (const o of drop) o.parent.remove(o);
  let n = 0;
  for (const b of buckets.values()) {
    const merged = mergeGeometries(b.geos, false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; root.add(m); n++;
  }
  return { before: drop.length, after: n };
}

/** Build a set instance: { kit, night, params } (params may also carry night). */
export function buildSet(spec, cfg) {
  const kit = spec?.kit ?? 'house.living';
  const make = REGISTRY[kit];
  if (!make) throw new Error(`unknown set kit "${kit}" (known: ${Object.keys(REGISTRY).join(' ')})`);
  const P = { ...(spec.params ?? {}) };
  const night = spec.night ?? P.night ?? false;
  const S = { cfg, night, lights: P.lights ?? night, doors: cfg.set?.doors ?? { entry: [3.8, 7.8], interior: [3.0, 7.2], closet: [3.0, 7.4] }, params: P };
  const R = make(S, P);
  if (!R.outdoor) for (const pr of P.props ?? []) place(R.group, pr.kind, pr.params ?? {}, pr.at ?? [0, 0], pr.facing ?? 0, pr.y ?? 0, pr.name);
  for (const name of P.hide ?? []) { const o = R.group.getObjectByName(name); if (o) o.visible = false; }
  R.group.name = `SET_${kit}`;
  R.merge = mergeStatic(R.group);
  for (const w of R.walls ?? []) if (w.userData?.mergeOwn) mergeStatic(w); // a big hideable group (a cottage) merges inside itself
  R.kit = kit; R.night = night;
  const hideables = [...(R.walls ?? []), ...(R.ceiling ? [R.ceiling] : [])];
  const mover = R.group.userData.mover;
  R.update = (t, camera) => {
    if (camera) for (const w of hideables) {
      const { normal: n, line: l } = w.userData.hide;
      const c = camera.position;
      w.visible = (c.x - l[0]) * n[0] + (c.y - l[1]) * n[1] + (c.z - l[2]) * n[2] > -0.05; // hide when the camera is behind it
    }
    if (mover) mover.position.x = 4 + 5 * Math.sin(t * (P.moverSpeed ?? 1.2));
  };
  return R;
}
export const NAMES = Object.keys(REGISTRY);
