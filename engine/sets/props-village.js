// Village and storybook props: a bright toy medieval village (timber-frame cottages, a well, market stalls, bunting,
// barrels, hay, a wooden stage, a palisade and gate, a watchtower with a bell, a backdrop castle, hills and clouds),
// plus the hatching set pieces (a straw nest on a pedestal and a patterned egg that cracks and opens).
// Merged into PROPS in props.js, so every kit and shot can place them by kind. Every prop stands on y 0 and faces +z.
// Everything is blank: no signs, letters, crests, logos or symbols on banners, flags, cloth or walls.
import * as THREE from 'three';
import { plastic, fabric, matte, metal, glow, rbox, box, cyl, sphere, rcyl, plane, shadowed, canvasTexture, mulberry32, planksTexture } from '../render/materials.js';

const G = () => new THREE.Group();
const put = (g, m, x = 0, y = 0, z = 0, ry = 0) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m; };
const D2R = Math.PI / 180;

// ---- shared textures (cached: one canvas per look) ---------------------------------------------------------------
const TEX = new Map();
const tex = (key, make) => { if (!TEX.has(key)) TEX.set(key, make()); return TEX.get(key); };
function rep(t, r) { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(r[0], r[1]); return c; }

/** Irregular stone blocks with soft grout (walls, the well, towers). */
export function stoneTexture(base = '#cfc6b8', seed = 3) {
  return tex(`stone|${base}|${seed}`, () => canvasTexture(256, 256, (c, w, h) => {
    const r = mulberry32(seed), b = new THREE.Color(base);
    c.fillStyle = '#8f877c'; c.fillRect(0, 0, w, h);
    const rowH = 32;
    for (let y = 0, row = 0; y < h; y += rowH, row++) {
      let x = -((row % 2) * 22) - r() * 10;
      while (x < w) {
        const bw = 38 + r() * 34, k = 0.86 + r() * 0.2;
        c.fillStyle = `rgb(${Math.round(b.r * 255 * k)},${Math.round(b.g * 255 * k)},${Math.round(b.b * 255 * k)})`;
        const rr = 7; const x0 = x + 2, y0 = y + 2, ww = bw - 4, hh = rowH - 4;
        c.beginPath(); c.moveTo(x0 + rr, y0); c.arcTo(x0 + ww, y0, x0 + ww, y0 + hh, rr); c.arcTo(x0 + ww, y0 + hh, x0, y0 + hh, rr);
        c.arcTo(x0, y0 + hh, x0, y0, rr); c.arcTo(x0, y0, x0 + ww, y0, rr); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x0 + 4, y0 + 3, ww - 8, 4);
        x += bw;
      }
    }
  }));
}
/** Round cobbles in warm greys (the plaza). */
export function cobbleTexture(seed = 5) {
  return tex(`cobble|${seed}`, () => canvasTexture(512, 512, (c, w, h) => {
    const r = mulberry32(seed);
    c.fillStyle = '#8c8478'; c.fillRect(0, 0, w, h);
    const cols = ['#c9c0b2', '#bdb4a6', '#d3cbbd', '#b3ab9e', '#c4b8a4'];
    for (let y = 14; y < h + 20; y += 26) for (let x = ((y / 26) % 2) * 15; x < w + 20; x += 30) {
      const rx = 11 + r() * 3, ry = 9 + r() * 3;
      c.fillStyle = cols[Math.floor(r() * cols.length)];
      c.beginPath(); c.ellipse(x + (r() - 0.5) * 4, y + (r() - 0.5) * 4, rx, ry, r() * 0.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.ellipse(x - 3, y - 3, rx * 0.5, ry * 0.4, 0, 0, Math.PI * 2); c.fill();
    }
  }));
}
/** Rows of rounded roof tiles (scallops) in one colour, lighter at the top of each tile. */
function roofTexture(color) {
  return tex(`roof|${color}`, () => canvasTexture(256, 256, (c, w, h) => {
    const b = new THREE.Color(color), rgb = (k) => `rgb(${Math.min(255, Math.round(b.r * 255 * k))},${Math.min(255, Math.round(b.g * 255 * k))},${Math.min(255, Math.round(b.b * 255 * k))})`;
    c.fillStyle = rgb(0.7); c.fillRect(0, 0, w, h);
    const tw = 32, th = 32;
    for (let row = 0; row < h / th + 1; row++) for (let x = -(row % 2) * tw / 2; x < w + tw; x += tw) {
      const y = row * th;
      const gr = c.createLinearGradient(0, y, 0, y + th); gr.addColorStop(0, rgb(1.08)); gr.addColorStop(1, rgb(0.86));
      c.fillStyle = gr; c.beginPath(); c.moveTo(x + 1, y); c.lineTo(x + tw - 1, y); c.lineTo(x + tw - 1, y + th * 0.55);
      c.arc(x + tw / 2, y + th * 0.55, tw / 2 - 1, 0, Math.PI); c.closePath(); c.fill();
    }
  }));
}
/** Straw: golden streaks (thatch, hay, nests). */
function strawTexture() {
  return tex('straw', () => canvasTexture(128, 128, (c, w, h) => {
    const r = mulberry32(9); c.fillStyle = '#d9ad4e'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { c.strokeStyle = ['#e8c46a', '#c4953a', '#f0d27a', '#b88a34'][i % 4]; c.lineWidth = 1 + r() * 1.5;
      const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 8, y + 10 + r() * 14); c.stroke(); }
  }));
}
/** Vertical stripes of two colours (awnings, the stage skirt). */
function stripeTexture(a, b, n = 8) {
  return tex(`stripe|${a}|${b}|${n}`, () => canvasTexture(256, 64, (c, w, h) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect((i * w) / n, 0, w / n + 1, h); } }));
}
const toy = (c, o = {}) => plastic(c, { roughness: o.roughness ?? 0.5, clearcoat: o.clearcoat ?? 0.35 });
const wood = (c = '#7a4b2a') => plastic(c, { roughness: 0.62, clearcoat: 0.15 });
const texMat = (t, o = {}) => new THREE.MeshPhysicalMaterial({ map: t, roughness: o.roughness ?? 0.6, clearcoat: o.clearcoat ?? 0.2, clearcoatRoughness: 0.4, color: o.color ?? 0xffffff });
const MATS = new Map();
const cmat = (key, make) => { if (!MATS.has(key)) MATS.set(key, make()); return MATS.get(key); };

// a solid prism with a triangular cross-section in the y-z plane (a gable), extruded along x, centred on x
function gableGeo(w, d, h) {
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  geo.rotateY(Math.PI / 2); geo.translate(-w / 2, 0, 0);
  return geo;
}
// a pitched roof over a w x d box: two tiled slabs meeting at a ridge along x, overhanging by o; returns the group
function pitchedRoof(w, d, rh, color, o = 0.9, t = 0.45) {
  const g = G(), hd = d / 2, ang = Math.atan2(rh, hd), run = hd + o, L = run / Math.cos(ang);
  const m = cmat(`roofm|${color}`, () => texMat(rep(roofTexture(color), [Math.max(1, (w + 2 * o) / 3.2), Math.max(1, L / 3.2)]), { roughness: 0.55, clearcoat: 0.35 }));
  for (const s of [-1, 1]) { // each slab's underside runs from the ridge (z 0, y rh) down past the eave by o
    const slab = rbox(w + 2 * o, t, L, m, 0.12);
    slab.rotation.x = s * ang;
    slab.position.set(0, rh - (run / 2) * Math.tan(ang) + (t / 2) * Math.cos(ang), s * (run / 2 + (t / 2) * Math.sin(ang)));
    g.add(slab);
  }
  const ridge = cyl(0.32, 0.32, w + 2 * o + 0.2, toy(new THREE.Color(color).multiplyScalar(0.75).getStyle()), 12); ridge.rotation.z = Math.PI / 2; put(g, ridge, 0, rh + t * 0.9, 0);
  return g;
}

function windowUnit({ w = 2.2, h = 2.6, shutter = '#7aa36b', frame = '#f4efe4', glass = '#5f8fb8', box: flowerBox = null, seed = 1 }) {
  const g = G(), fm = toy(frame);
  put(g, rbox(w + 0.4, h + 0.4, 0.3, fm, 0.08), 0, 0, 0.05);
  put(g, rbox(w, h, 0.2, plastic(glass, { roughness: 0.08, clearcoat: 1 }), 0.04), 0, 0, 0.14);
  put(g, rbox(0.14, h, 0.12, fm, 0.03), 0, 0, 0.27); put(g, rbox(w, 0.14, 0.12, fm, 0.03), 0, 0.1, 0.27);
  if (shutter) for (const s of [-1, 1]) { const sh = put(g, rbox(w * 0.52, h + 0.3, 0.18, toy(shutter), 0.06), s * (w / 2 + w * 0.3), 0, 0.16);
    for (const y of [-h / 4, h / 4]) put(sh, rbox(w * 0.4, 0.08, 0.06, toy(new THREE.Color(shutter).multiplyScalar(0.8).getStyle()), 0.02), 0, y, 0.1); }
  if (flowerBox) {
    put(g, rbox(w + 0.5, 0.55, 0.7, wood('#6a4228'), 0.08), 0, -h / 2 - 0.4, 0.45);
    const r = mulberry32(seed);
    for (let i = 0; i < 7; i++) { const x = -w / 2 + 0.1 + (i / 6) * w;
      put(g, sphere(0.32, toy('#4f9a45'), 10, 8), x, -h / 2 - 0.05, 0.5);
      if (i % 2 === 0 || r() < 0.4) put(g, sphere(0.2, toy(flowerBox[Math.floor(r() * flowerBox.length)]), 10, 8), x + (r() - 0.5) * 0.2, -h / 2 + 0.22, 0.62); }
  }
  return g;
}

export const VILLAGE = {
  cottage({ w = 13, d = 11, storeys = 2, wall = '#f3e6cc', beam = '#5a3b26', roof = '#c8553d', door = '#7a4b2a', shutter = '#7aa36b',
    flowers = ['#f06a8a', '#ffd34a', '#ffffff'], chimney = 1, thatch = false, seed = 1, sideBeams = true } = {}) {
    // a timber-frame cottage: a stone plinth, a plaster ground floor with dark beams, an overhanging upper floor with
    // cross braces, a steep tiled (or thatched) roof, shuttered windows with flower boxes, a plank door, a stone chimney
    const g = G(), r = mulberry32(seed);
    const wm = matte(wall, 0.92), bm = wood(beam), stone = cmat(`stone|plinth`, () => texMat(rep(stoneTexture('#c6bcae', 4), [3, 0.5]), { roughness: 0.85, clearcoat: 0.05 }));
    const h1 = 8.2, h2 = storeys > 1 ? 6.6 : 0, jet = storeys > 1 ? 0.5 : 0, plinth = 0.9;
    put(g, rbox(w + 0.5, plinth, d + 0.5, stone, 0.12), 0, plinth / 2, 0);
    put(g, rbox(w, h1, d, wm, 0.1), 0, plinth + h1 / 2, 0);
    const y1 = plinth + h1;
    if (h2) put(g, rbox(w + 2 * jet, h2, d + 2 * jet, wm, 0.1), 0, y1 + h2 / 2 + 0.3, 0);
    const top = y1 + (h2 ? h2 + 0.3 : 0);
    // beams: sills and plates on the front and sides, corner posts, studs, and braces on the upper floor
    const fz = d / 2 + 0.06, fz2 = d / 2 + jet + 0.06;
    const hb = (len, x, y, z, ry = 0) => put(g, rbox(len, 0.42, 0.24, bm, 0.06), x, y, z, ry);
    const vb = (hh, x, y, z) => put(g, rbox(0.42, hh, 0.24, bm, 0.06), x, y, z);
    hb(w, 0, plinth + 0.2, fz); hb(w, 0, y1 - 0.1, fz);
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) vb(h1, x, plinth + h1 / 2, fz);
    if (sideBeams) for (const s of [-1, 1]) {
      const sx = s * (w / 2 + 0.06);
      const sb = put(g, rbox(0.24, 0.42, d, bm, 0.06), sx, y1 - 0.1, 0); sb.castShadow = true;
      put(g, rbox(0.24, 0.42, d, bm, 0.06), sx, plinth + 0.2, 0);
      for (const z of [-d / 2 + 0.2, 0, d / 2 - 0.2]) put(g, rbox(0.24, h1, 0.42, bm, 0.06), sx, plinth + h1 / 2, z);
    }
    if (h2) {
      hb(w + 2 * jet, 0, y1 + 0.35, fz2); hb(w + 2 * jet, 0, top - 0.15, fz2);
      const posts = [-w / 2 - jet + 0.2, -w / 6, w / 6, w / 2 + jet - 0.2];
      for (const x of posts) put(g, rbox(0.42, h2, 0.24, bm, 0.06), x, y1 + 0.3 + h2 / 2, fz2);
      { const x0 = posts[1], x1 = posts[2], bl = Math.hypot(x1 - x0, h2 - 0.8); // an X brace in the middle bay
        for (const sg of [-1, 1]) { const br = put(g, rbox(0.34, bl, 0.2, bm, 0.05), 0, y1 + 0.3 + h2 / 2, fz2 - 0.02); br.rotation.z = sg * Math.atan2(x1 - x0, h2 - 0.8); } }
      if (sideBeams) for (const s of [-1, 1]) put(g, rbox(0.24, 0.42, d + 2 * jet, bm, 0.06), s * (w / 2 + jet + 0.06), top - 0.15, 0);
    }
    // the roof (ridge along x) with plaster gables on the sides
    const rh = Math.min(7.5, d * 0.62), rw = w + 2 * jet, rd = d + 2 * jet;
    if (thatch) {
      const tm = cmat('thatch', () => texMat(rep(strawTexture(), [4, 2]), { roughness: 0.9, clearcoat: 0 }));
      const th = new THREE.Mesh(gableGeo(rw + 1.6, rd + 2.2, rh + 1.0), tm); shadowed(th); put(g, th, 0, top - 0.4, 0);
    } else {
      const gab = new THREE.Mesh(gableGeo(rw - 0.1, rd - 0.1, rh - 0.2), wm); shadowed(gab); put(g, gab, 0, top, 0);
      put(g, pitchedRoof(rw, rd, rh, roof), 0, top, 0);
    }
    if (chimney) { const cx = chimney * (w / 2 - 1.6); const ch = put(g, rbox(1.6, rh + 3.2, 1.6, stone, 0.15), cx, top + (rh + 3.2) / 2 - 0.5, -d / 4);
      put(g, rbox(1.9, 0.4, 1.9, stone, 0.1), cx, top + rh + 2.8, -d / 4); ch.castShadow = true; }
    // door and windows on the front
    const dm = wood(door);
    const dw = 3.4, dh = 6.6, dx = (r() - 0.5) * 0.6;
    put(g, rbox(dw + 0.6, dh + 0.4, 0.3, bm, 0.08), dx, plinth + (dh + 0.4) / 2, d / 2 + 0.05);
    const dr = put(g, rbox(dw, dh, 0.32, dm, 0.1), dx, plinth + dh / 2, d / 2 + 0.12);
    for (let i = -1; i <= 1; i++) put(dr, rbox(0.06, dh - 0.4, 0.06, wood(new THREE.Color(door).multiplyScalar(0.75).getStyle()), 0.02), i * dw / 3.4, 0, 0.17);
    put(dr, sphere(0.16, metal(), 12, 8), dw / 2 - 0.5, -0.2, 0.22);
    const wx = Math.max(4.05, w * 0.31);
    for (const s of [-1, 1]) { const wu = windowUnit({ w: 1.8, h: 2.4, shutter, box: null, seed: seed + s }); put(g, wu, s * wx, plinth + 4.4, d / 2 + 0.02); }
    if (h2) for (const s of [-1, 1]) { const wu = windowUnit({ w: 1.9, h: 2.2, shutter, box: flowers, seed: seed * 7 + s }); put(g, wu, s * (w / 6 + (w / 2 + jet - w / 6) / 2), y1 + 0.3 + h2 / 2 + 0.2, d / 2 + jet + 0.02); }
    g.userData.size = [w, top + rh, d];
    return g;
  },
  well({ color = '#c9c0b2', roof = '#c8553d', post = '#6a4228' } = {}) {
    // the village well: a round stone wall with dark water, two posts, a crank, a little tiled roof and a bucket
    const g = G(), stone = cmat(`wellstone|${color}`, () => texMat(rep(stoneTexture(color, 6), [4, 1]), { roughness: 0.8, clearcoat: 0.08 }));
    put(g, rcyl(2.5, 2.6, stone, 0.25, 40), 0, 1.3, 0);
    put(g, cyl(2.0, 2.0, 0.1, plastic('#2f6a8a', { roughness: 0.05, clearcoat: 1 }), 32), 0, 2.45, 0);
    const lip = shadowed(new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.3, 10, 40), stone)); lip.rotation.x = Math.PI / 2; put(g, lip, 0, 2.62, 0);
    const pm = wood(post);
    for (const s of [-1, 1]) put(g, rbox(0.45, 5.4, 0.45, pm, 0.08), s * 2.1, 2.6 + 2.7, 0);
    const crank = cyl(0.2, 0.2, 4.6, pm, 12); crank.rotation.z = Math.PI / 2; put(g, crank, 0, 6.2, 0);
    put(g, rbox(0.14, 0.7, 0.14, pm, 0.04), 2.45, 5.95, 0);
    put(g, cyl(0.03, 0.03, 2.2, matte('#d9c39a', 0.9), 6), 0, 5.05, 0);
    const bucket = put(g, cyl(0.42, 0.34, 0.7, wood('#8a5a34'), 16), 0, 3.75, 0);
    put(bucket, cyl(0.44, 0.44, 0.08, metal('#7a7a7a', { roughness: 0.5 }), 16), 0, 0.2, 0);
    put(g, pitchedRoof(5.0, 3.6, 1.8, roof, 0.4, 0.3), 0, 7.9, 0);
    return g;
  },
  marketStall({ cloth = '#d8453a', cloth2 = '#f6ecd8', goods = 'apples', w = 7, seed = 2 } = {}) {
    // a market stall: four posts, a plank counter, a striped awning sloping to the front, goods in baskets
    const g = G(), pm = wood('#7a4b2a'), r = mulberry32(seed), d = 3.4;
    for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) put(g, rbox(0.35, z < 0 ? 7.6 : 6.6, 0.35, pm, 0.06), x, (z < 0 ? 7.6 : 6.6) / 2, z);
    const plank = cmat('stallplank', () => texMat(rep(planksTexture([138, 92, 56], [1, 1], 4), [1, 1]), { roughness: 0.6 }));
    put(g, rbox(w + 0.4, 0.4, d + 0.4, plank, 0.08), 0, 3.2, 0);
    put(g, rbox(w, 3.0, 0.2, wood('#6a4228'), 0.05), 0, 1.6, d / 2);
    const aw = cmat(`awning|${cloth}|${cloth2}`, () => new THREE.MeshPhysicalMaterial({ map: stripeTexture(cloth, cloth2, 8), roughness: 0.7, clearcoat: 0.1, side: THREE.DoubleSide }));
    const awn = put(g, rbox(w + 1.2, 0.18, d + 1.6, aw, 0.06), 0, 7.2, 0.3); awn.rotation.x = 0.22;
    for (let i = 0; i < 8; i++) { const fl = put(g, new THREE.Mesh(new THREE.CircleGeometry(0.45, 12, 0, Math.PI), aw), -w / 2 - 0.2 + (i + 0.5) * (w + 0.4) / 8, 6.6, d / 2 + 1.3); fl.rotation.z = Math.PI; fl.rotation.x = 0.22; }
    const fruit = { apples: ['#d8362e', '#c42a24', '#7ab83a'], oranges: ['#f39a2a', '#f0a83a'], cabbages: ['#7ac05a', '#8acb6a'], bread: ['#d8a35a', '#c89048'] }[goods] ?? ['#d8362e'];
    for (const bx of [-w / 4 - 0.5, 0.4, w / 4 + 0.6]) {
      put(g, cyl(1.0, 0.8, 0.7, cmat('basket', () => texMat(rep(strawTexture(), [3, 1]), { roughness: 0.9, clearcoat: 0 })), 16), bx, 3.75, 0.3);
      for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, rr = r() * 0.6;
        if (goods === 'bread') { const b = put(g, rbox(0.75, 0.38, 0.4, toy(fruit[i % 2]), 0.18), bx + Math.cos(a) * rr, 4.25 + (i % 3) * 0.12, 0.3 + Math.sin(a) * rr); b.rotation.y = r() * 3; }
        else put(g, sphere(goods === 'cabbages' ? 0.42 : 0.3, toy(fruit[Math.floor(r() * fruit.length)]), 12, 10), bx + Math.cos(a) * rr, 4.25 + (i % 3) * 0.16, 0.3 + Math.sin(a) * rr); }
    }
    put(g, rbox(1.6, 1.3, 1.3, wood('#9a6a3a'), 0.08), w / 2 + 1.2, 0.65, 0.6);
    return g;
  },
  bunting({ len = 20, sag = 1.6, colors = ['#e8504a', '#f6c23e', '#4aa3df', '#69c06a', '#f4f0e8'], posts = false, h = 10, size = 1.0 } = {}) {
    // a string of triangle pennants along x (y 0 = the string's ends; place the prop at the height you want),
    // sagging in the middle; posts: true stands it on two wooden poles of height h
    const g = G(), y0 = posts ? h : 0;
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, x = -len / 2 + u * len; pts.push(new THREE.Vector3(x, y0 - sag * 4 * u * (1 - u), 0)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    put(g, shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.05, 6, false), matte('#f2ead8', 0.8))));
    const n = Math.max(3, Math.round(len / (1.25 * size)));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, p = curve.getPointAt(u);
      const s = new THREE.Shape(); s.moveTo(-0.45 * size, 0); s.lineTo(0.45 * size, 0); s.lineTo(0, -1.1 * size); s.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), plastic(colors[i % colors.length], { roughness: 0.6, clearcoat: 0.1, side: THREE.DoubleSide }));
      shadowed(m); m.position.copy(p); m.rotation.x = (i % 2 ? 0.08 : -0.06); m.rotation.y = (i % 3 - 1) * 0.12; g.add(m);
    }
    if (posts) for (const s of [-1, 1]) put(g, rbox(0.4, h + 0.4, 0.4, wood('#6a4228'), 0.08), s * len / 2, (h + 0.4) / 2, 0);
    return g;
  },
  barrel({ color = '#8a5a34', hoop = '#5c5c5c' } = {}) {
    const g = G();
    const prof = [[0, 0], [0.9, 0], [1.05, 0.5], [1.12, 1.15], [1.05, 1.8], [0.9, 2.3], [0, 2.3]].map(([x, y]) => new THREE.Vector2(x, y));
    put(g, shadowed(new THREE.Mesh(new THREE.LatheGeometry(prof, 24), wood(color))));
    for (const y of [0.45, 1.85]) { const h = shadowed(new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.07, 6, 24), metal(hoop, { roughness: 0.5 }))); h.rotation.x = Math.PI / 2; put(g, h, 0, y, 0); }
    return g;
  },
  hayBale({ w = 2.6 } = {}) {
    const g = G(), m = cmat('hay', () => texMat(rep(strawTexture(), [2, 1]), { roughness: 0.92, clearcoat: 0 }));
    put(g, rbox(w, 1.4, 1.6, m, 0.25), 0, 0.7, 0);
    for (const x of [-w / 4, w / 4]) put(g, rbox(0.1, 1.46, 1.66, matte('#a07a3a', 0.9), 0.03), x, 0.7, 0);
    return g;
  },
  lanternPost({ on = false, h = 8, color = '#ffd08a' } = {}) {
    // a wooden post with an arm and a hanging lantern (a practical when lit)
    const g = G(), pm = wood('#5a3b26');
    put(g, rbox(0.45, h, 0.45, pm, 0.08), 0, h / 2, 0);
    put(g, rbox(1.6, 0.3, 0.3, pm, 0.06), 0.7, h - 0.4, 0);
    const lamp = G(); put(g, lamp, 1.3, h - 1.6, 0);
    put(lamp, rbox(0.8, 0.12, 0.8, metal('#3a3a3a', { roughness: 0.5 }), 0.04), 0, 0.55, 0);
    const lm = on ? glow(color, 3.2) : plastic('#f4e7c8', { roughness: 0.2, clearcoat: 0.8 });
    put(lamp, rbox(0.6, 0.9, 0.6, lm, 0.08), 0, 0, 0);
    put(lamp, cyl(0.05, 0.05, 0.6, metal('#3a3a3a'), 6), 0, 0.9, 0);
    g.userData.glow = on ? [lm] : []; g.userData.light = [1.3, h - 1.6, 0];
    return g;
  },
  flag({ h = 10, color = '#e8504a', color2 = '#f6c23e', w = 3.2, fly = 1.0, swallow = true } = {}) {
    // a pole with a plain two-tone pennant flying toward +x (no crest, no symbol)
    const g = G();
    put(g, cyl(0.12, 0.15, h, wood('#6a4228'), 10), 0, h / 2, 0);
    put(g, sphere(0.25, metal(), 12, 8), 0, h + 0.15, 0);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w * fly, -0.35); if (swallow) s.lineTo(w * fly * 0.78, -0.9); s.lineTo(w * fly, -1.5); s.lineTo(0, -1.8); s.closePath();
    const half = new THREE.Shape(); half.moveTo(0, 0); half.lineTo(w * fly * 0.55, -0.2); half.lineTo(w * fly * 0.55, -1.62); half.lineTo(0, -1.8); half.closePath();
    const m1 = new THREE.Mesh(new THREE.ShapeGeometry(s), plastic(color, { roughness: 0.6, clearcoat: 0.1, side: THREE.DoubleSide }));
    const m2 = new THREE.Mesh(new THREE.ShapeGeometry(half), plastic(color2, { roughness: 0.6, clearcoat: 0.1, side: THREE.DoubleSide }));
    shadowed(m1); shadowed(m2); put(g, m1, 0.1, h - 0.2, 0); put(g, m2, 0.1, h - 0.2, 0.01);
    return g;
  },
  stage({ w = 14, d = 7, h = 2.2, skirt = ['#e8504a', '#f6ecd8'] } = {}) {
    // a wooden stage: a plank deck on posts, a striped cloth skirt on the front, three steps at the front centre
    const g = G(), plank = cmat('stagedeck', () => texMat(rep(planksTexture([150, 100, 60], [1, 1], 8), [w / 6, d / 6]), { roughness: 0.55, clearcoat: 0.2 }));
    put(g, rbox(w, 0.45, d, plank, 0.1), 0, h - 0.22, 0);
    for (const [x, z] of [[-w / 2 + 0.4, -d / 2 + 0.4], [w / 2 - 0.4, -d / 2 + 0.4], [-w / 2 + 0.4, d / 2 - 0.4], [w / 2 - 0.4, d / 2 - 0.4]]) put(g, rbox(0.5, h, 0.5, wood('#5a3b26'), 0.08), x, h / 2, z);
    const sk = cmat(`stageskirt|${skirt}`, () => new THREE.MeshPhysicalMaterial({ map: stripeTexture(skirt[0], skirt[1], 14), roughness: 0.75, clearcoat: 0.05 }));
    put(g, rbox(w - 0.2, h - 0.45, 0.12, sk, 0.04), 0, (h - 0.45) / 2, d / 2 - 0.1);
    for (let i = 0; i < 3; i++) put(g, rbox(3.6, (h * (i + 1)) / 4, 0.9, plank, 0.06), 0, (h * (i + 1)) / 8, d / 2 + 0.45 + (2 - i) * 0.9);
    return g;
  },
  palisade({ len = 30, h = 9, color = '#8a5a34' } = {}) {
    // a wall of upright logs with pointed tops along x, a rail behind at two heights
    const g = G(), lm = wood(color), tip = wood(new THREE.Color(color).multiplyScalar(1.12).getStyle()), r = mulberry32(len | 0);
    for (let x = -len / 2 + 0.5; x <= len / 2; x += 1.0) { const hh = h - 0.4 + r() * 0.8;
      put(g, cyl(0.5, 0.5, hh, lm, 10), x, hh / 2, 0);
      put(g, shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 10), tip)), x, hh + 0.55, 0); }
    for (const y of [2.2, h - 2.2]) put(g, rbox(len, 0.5, 0.5, wood('#6a4228'), 0.1), 0, y, -0.55);
    return g;
  },
  villageGate({ w = 9, h = 11, open = 0, color = '#7a4b2a', roof = '#c8553d' } = {}) {
    // the village gate: two square timber towers, a beam with a little roof over the opening, two plank doors that
    // swing inward (toward +z) as open goes 0 -> 1. The opening is w wide and h tall at x 0.
    const g = G(), tm = wood('#6a4228'), dm = wood(color);
    for (const s of [-1, 1]) { put(g, rbox(2.4, h + 3.6, 2.4, tm, 0.15), s * (w / 2 + 1.2), (h + 3.6) / 2, 0);
      put(g, shadowed(new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.6, 4), toy(roof))), s * (w / 2 + 1.2), h + 3.6 + 1.3, 0).rotation.y = Math.PI / 4; }
    put(g, rbox(w + 4.8, 1.0, 1.4, tm, 0.15), 0, h + 0.5, 0);
    put(g, pitchedRoof(w + 2.4, 2.4, 1.6, roof, 0.4, 0.3), 0, h + 1.0, 0);
    for (const s of [-1, 1]) {
      const hinge = G(); put(g, hinge, s * (w / 2), 0, 0.3);
      const leaf = put(hinge, rbox(w / 2 - 0.1, h - 0.3, 0.45, dm, 0.08), -s * (w / 4), (h - 0.3) / 2, 0);
      for (const y of [-h / 3, 0, h / 3]) put(leaf, rbox(w / 2 - 0.3, 0.35, 0.12, tm, 0.04), 0, y, 0.26);
      put(leaf, sphere(0.22, metal('#4a4a4a', { roughness: 0.4 }), 12, 8), s * (w / 4 - 0.6), 0, 0.36);
      hinge.rotation.y = -s * open * 100 * D2R;
    }
    return g;
  },
  watchtower({ h = 26, color = '#d8d0c2', roof = '#4f6d8f', bell = '#c59a42' } = {}) {
    // an old round stone watchtower: a tapering stone shaft, a crenellated top with an open bell loft under a cone
    // roof, and one big brass bell (the race's finish)
    const g = G(), sm = cmat(`towerstone|${color}`, () => texMat(rep(stoneTexture(color, 8), [6, h / 5]), { roughness: 0.85, clearcoat: 0.05 }));
    put(g, shadowed(new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.0, h, 28), sm)), 0, h / 2, 0);
    put(g, rcyl(5.2, 1.2, sm, 0.2, 28), 0, h + 0.6, 0);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put(g, rbox(1.3, 1.4, 0.9, sm, 0.1), Math.sin(a) * 4.8, h + 1.9, Math.cos(a) * 4.8, a); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; put(g, rbox(0.8, 6.2, 0.8, wood('#5a3b26'), 0.1), Math.sin(a) * 3.2, h + 4.3, Math.cos(a) * 3.2); }
    put(g, shadowed(new THREE.Mesh(new THREE.ConeGeometry(5.4, 6.5, 28), toy(roof))), 0, h + 7.4 + 3.2, 0);
    put(g, flagPole(4, '#e8504a'), 0, h + 13.8, 0);
    const prof = [[0.05, 0], [1.6, 0], [1.7, 0.2], [1.3, 0.75], [1.0, 2.0], [0.9, 2.9], [0.5, 3.3], [0.05, 3.4]].map(([x, y]) => new THREE.Vector2(x, y));
    put(g, shadowed(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), metal(bell, { roughness: 0.3 }))), 0, h + 3.4, 0);
    for (let k = 0; k < 6; k++) { const wy = 6 + k * ((h - 10) / 5), a = k * 1.3, rr = 5.0 - (0.8 * wy) / h + 0.04; const sl = put(g, rbox(0.9, 1.8, 0.4, matte('#2b2a33', 0.6), 0.1), Math.sin(a) * rr, wy, Math.cos(a) * rr, a); sl.castShadow = false; }
    g.userData.bell = [0, h + 3.4, 0];
    return g;
  },
  castle({ color = '#e2dbcf', roof = '#4f78b0', flag = '#e8504a' } = {}) {
    // a backdrop toy castle (place it far off on a hill): a crenellated curtain wall, four round corner towers with
    // cone roofs, a square keep with its own towers, a gatehouse; plain flags, dark window slots, no crest
    const g = G(), sm = cmat(`castlestone|${color}`, () => texMat(rep(stoneTexture(color, 12), [10, 3]), { roughness: 0.85, clearcoat: 0.05 })), rm = toy(roof);
    const W = 56, D = 36, WH = 14;
    for (const [x, z, len, ry] of [[0, D / 2, W, 0], [0, -D / 2, W, 0], [W / 2, 0, D, Math.PI / 2], [-W / 2, 0, D, Math.PI / 2]]) {
      const wl = put(g, rbox(len, WH, 3.2, sm, 0.3), x, WH / 2, z, ry);
      for (let u = -len / 2 + 1.5; u < len / 2 - 1; u += 3) put(wl, rbox(1.6, 1.6, 3.4, sm, 0.15), u, WH / 2 + 0.8, 0);
    }
    const tower = (x, z, r, th) => { put(g, shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, th, 24), sm)), x, th / 2, z);
      put(g, shadowed(new THREE.Mesh(new THREE.ConeGeometry(r * 1.3, r * 2.4, 24), rm)), x, th + r * 1.2, z);
      put(g, flagPole(3, flag), x, th + r * 2.4, z);
      for (let k = 0; k < 3; k++) put(g, rbox(0.9, 2.0, 0.5, matte('#2b2a33', 0.6), 0.1), x, th * (0.35 + k * 0.2), z + r * 0.98); };
    for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) tower(x, z, 5, 24);
    put(g, rbox(22, 30, 16, sm, 0.4), 0, 15, -2);
    put(g, shadowed(new THREE.Mesh(new THREE.ConeGeometry(14, 12, 4), rm)), 0, 36, -2).rotation.y = Math.PI / 4;
    tower(-11, 6, 3.6, 38); tower(11, 6, 3.6, 38);
    for (const x of [-6, 0, 6]) for (const y of [14, 22]) put(g, rbox(1.4, 2.8, 0.5, matte('#2b2a33', 0.6), 0.15), x, y, 6.1);
    put(g, rbox(10, 16, 6, sm, 0.3), 0, 8, D / 2 + 1); put(g, rbox(5, 7, 0.6, wood('#5a3b26'), 0.3), 0, 3.5, D / 2 + 4.1);
    return g;
  },
  hill({ r = 40, h = 10, color = '#7cc05a' } = {}) {
    // a smooth grassy dome (a flattened half sphere) for the backdrop and the meadow
    const g = G(), m = cmat(`hill|${color}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, clearcoat: 0.05 }));
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
    s.scale.set(r, h, r); s.receiveShadow = true; s.castShadow = false; g.add(s);
    return g;
  },
  cloud({ scale = 1, seed = 1 } = {}) {
    // a puffy toy cloud: a flat-bottomed cluster of soft white spheres
    const g = G(), m = cmat('cloud', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#c9dcf2', emissiveIntensity: 0.35, fog: false })), r = mulberry32(seed);
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m), rr = 2.2 + r() * 2.2;
      s.scale.set(rr, rr * 0.8, rr); s.position.set((i - 3) * 2.6 + (r() - 0.5), rr * 0.25 + (i % 2) * 0.8, (r() - 0.5) * 2.5); g.add(s); }
    g.scale.setScalar(scale); return g;
  },
  flowers({ n = 14, r = 3, colors = ['#f06a8a', '#ffd34a', '#ffffff', '#b58cf0'], seed = 3 } = {}) {
    // a patch of little toy flowers on short stems (dressing for grass)
    const g = G(), rnd = mulberry32(seed), stem = toy('#4f9a45');
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d, hh = 0.4 + rnd() * 0.5;
      put(g, cyl(0.05, 0.05, hh, stem, 5), x, hh / 2, z);
      put(g, sphere(0.2, toy(colors[Math.floor(rnd() * colors.length)]), 8, 6), x, hh + 0.1, z).scale.y = 0.7; }
    return g;
  },
  tent({ color = '#d9c7a0', color2 = '#b8553a' } = {}) {
    // a small canvas camp tent (an A-frame) with a striped flap
    const g = G(), m = cmat(`tent|${color}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.8, clearcoat: 0.05, side: THREE.DoubleSide }));
    const t = new THREE.Mesh(gableGeo(7, 6, 4.6), m); shadowed(t); t.rotation.y = Math.PI / 2; put(g, t, 0, 0, 0);
    put(g, new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2), matte('#3a2e24', 0.9)), 0, 1.6, 3.52);
    put(g, rbox(0.3, 0.3, 7.6, wood('#6a4228'), 0.06), 0, 4.7, 0);
    put(g, rbox(0.25, 5.2, 0.25, wood('#6a4228'), 0.06), 0, 2.6, 3.7); put(g, rbox(0.25, 5.2, 0.25, wood('#6a4228'), 0.06), 0, 2.6, -3.7);
    return g;
  },
  campfire({ on = true } = {}) {
    const g = G(), sm = plastic('#8a8580', { roughness: 0.8, clearcoat: 0.05 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; put(g, rbox(0.7, 0.5, 0.6, sm, 0.2), Math.cos(a) * 1.2, 0.25, Math.sin(a) * 1.2, a); }
    for (let i = 0; i < 3; i++) { const l = put(g, cyl(0.18, 0.18, 1.8, wood('#6a4228'), 8), 0, 0.5, 0); l.rotation.z = Math.PI / 2 - 0.4; l.rotation.y = (i / 3) * Math.PI * 2; }
    const fm = on ? glow('#ff9a3a', 3.2) : matte('#3a3530', 0.9);
    if (on) { put(g, shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 8), fm), false, false), 0, 1.2, 0); put(g, shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.0, 8), glow('#ffd27a', 4)), false, false), 0.25, 1.0, 0.1); }
    g.userData.glow = on ? [fm] : []; g.userData.light = [0, 1.4, 0];
    return g;
  },
  trainingPost({ color = '#d9ad4e', ring = '#e8504a' } = {}) {
    // a straw training post: a wooden pole with a straw-wrapped body, a round target board (plain rings, no marks)
    const g = G(), m = cmat('strawpost', () => texMat(rep(strawTexture(), [2, 2]), { roughness: 0.9, clearcoat: 0 }));
    put(g, rbox(0.4, 6, 0.4, wood('#6a4228'), 0.08), 0, 3, 0);
    put(g, rcyl(0.9, 2.6, m, 0.3, 16), 0, 3.8, 0);
    const b = G(); put(g, b, 0, 4.0, 0.95);
    for (const [rr, c] of [[1.1, '#f4efe4'], [0.75, ring], [0.4, '#f4efe4'], [0.16, ring]]) { const d = put(b, cyl(rr, rr, 0.12, toy(c), 24), 0, 0, (1.2 - rr) * 0.05); d.rotation.x = Math.PI / 2; }
    put(g, rbox(2.4, 0.3, 0.3, wood('#6a4228'), 0.06), 0, 5.4, 0);
    return g;
  },
  nest({ color = '#d9ad4e', pedestal = '#8a5a34', h = 2.4 } = {}) {
    // a straw nest on a short wooden pedestal: the hatching stand. An egg sits on it at y = h + 0.25.
    const g = G(), sm = cmat('neststraw', () => texMat(rep(strawTexture(), [6, 1]), { roughness: 0.92, clearcoat: 0 }));
    put(g, rcyl(0.9, h - 0.3, wood(pedestal), 0.15, 20), 0, (h - 0.3) / 2, 0);
    put(g, rcyl(1.4, 0.3, wood(pedestal), 0.1, 24), 0, h - 0.3, 0);
    const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.42, 10, 28), sm)); ring.rotation.x = Math.PI / 2; ring.scale.z = 0.8; put(g, ring, 0, h + 0.05, 0);
    put(g, cyl(1.0, 0.9, 0.3, sm, 20), 0, h - 0.05, 0);
    g.userData.egg = [0, h - 0.02, 0];
    return g;
  },
  egg({ color = '#f2e4c4', color2 = '#d97a5a', pattern = 'speckle', crack = 0, open = 0, size = 1.0, lumpy = 0, sheen = 0, glowColor = null, glowK = 0.8, seed = 1, tip = 0 } = {}) {
    // a big patterned egg (2.1 tall at size 1) that cracks along a zigzag and opens: `crack` 0..1 draws the crack,
    // `open` 0..1 lifts and tips the top shell off to the side. Patterns: plain, speckle, spots, band, zigzag, stripes.
    // lumpy: 0..1 dents the shell (the odd egg); sheen: a metallic gold glint; glowColor: a soft inner glow.
    // userData.pose({ crack, open, tip }) re-poses it in place (for an animated hatch).
    const g = G(), H = 2.1, R = 0.78, cut = 0.6; // the zigzag cut at 60% of the height
    const map = canvasTexture(512, 256, (c, w, h) => {
      c.fillStyle = color; c.fillRect(0, 0, w, h);
      const rnd = mulberry32(seed), c2 = color2;
      if (pattern === 'speckle') for (let i = 0; i < 260; i++) { c.fillStyle = c2; c.globalAlpha = 0.55 + rnd() * 0.45; c.beginPath(); c.arc(rnd() * w, rnd() * h, 1.5 + rnd() * 4.5, 0, Math.PI * 2); c.fill(); }
      if (pattern === 'spots') for (let i = 0; i < 26; i++) { c.fillStyle = c2; c.beginPath(); c.ellipse(rnd() * w, 20 + rnd() * (h - 40), 12 + rnd() * 14, 9 + rnd() * 10, rnd(), 0, Math.PI * 2); c.fill(); }
      if (pattern === 'band') { c.fillStyle = c2; c.fillRect(0, h * 0.44, w, h * 0.14); c.fillStyle = 'rgba(255,255,255,0.6)'; for (let x = 0; x < w; x += 32) { c.beginPath(); c.arc(x + 16, h * 0.51, 5, 0, Math.PI * 2); c.fill(); } }
      if (pattern === 'zigzag') { c.strokeStyle = c2; c.lineWidth = 14; for (const y0 of [0.32, 0.62]) { c.beginPath(); for (let x = 0; x <= w; x += 32) c.lineTo(x, h * y0 + ((x / 32) % 2 ? 14 : -14)); c.stroke(); } }
      if (pattern === 'stripes') { c.fillStyle = c2; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 26, h); }
      c.globalAlpha = 1;
    });
    const mat = new THREE.MeshPhysicalMaterial({ map, roughness: sheen ? 0.25 : 0.35, metalness: sheen ? 0.55 * sheen : 0, clearcoat: 0.9, clearcoatRoughness: 0.15,
      ...(glowColor ? { emissive: new THREE.Color(glowColor), emissiveIntensity: glowK } : {}), side: THREE.DoubleSide });
    // the profile (radius by height) of an egg: wider low, pointed high
    const prof = (y) => { const u = y / H; return R * Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 0.86, 2) / Math.pow(u < 0.43 ? 0.86 : 1.14, 2))) * (u < 0.43 ? 1 : 1); };
    const seg = 40, rows = 36;
    const shell = (y0, y1, teethDir) => { // a lathe-like shell between heights, its open edge cut in a zigzag
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        let y = y0 + (y1 - y0) * (j / rows);
        if (teethDir && ((teethDir > 0 && j === rows) || (teethDir < 0 && j === 0))) y += ((i % 2) ? 0.09 : -0.09);
        const rr = prof(Math.min(H - 1e-4, Math.max(1e-4, y))) * (1 + lumpy * 0.07 * Math.sin(a * 3 + seed) * Math.sin(y * 4.1 + seed));
        pos.push(Math.sin(a) * rr, y, Math.cos(a) * rr); uv.push(i / seg, y / H);
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      return shadowed(new THREE.Mesh(geo, mat));
    };
    const body = G(); g.add(body); body.scale.setScalar(size);
    const bottom = shell(0, H * cut, 1); body.add(bottom);
    const topPivot = G(); topPivot.position.set(R * 0.9, H * cut, 0); body.add(topPivot);
    const top = shell(H * cut, H, -1); top.position.set(-R * 0.9, -H * cut, 0); topPivot.add(top);
    // the crack: a dark zigzag line drawn round the cut (scaled in by `crack`)
    const crackMat = new THREE.MeshBasicMaterial({ color: '#2a1a10' });
    const crackPts = []; for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, y = H * cut + ((i % 2) ? 0.09 : -0.09), rr = prof(y) * 1.004 + 0.004; crackPts.push(new THREE.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr)); }
    const crackLine = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crackPts, true, 'catmullrom', 0.0), 160, 0.03, 4, true), crackMat); body.add(crackLine);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(prof(H * cut) * 0.96, 32), new THREE.MeshStandardMaterial({ color: glowColor ?? '#fff6dc', emissive: glowColor ?? '#fff0c0', emissiveIntensity: glowColor ? 1.6 : 0.6 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = H * cut - 0.02; body.add(inner);
    g.userData.pose = ({ crack: ck = crack, open: op = open, tip: tp = tip } = {}) => {
      crackLine.visible = ck > 0.02 && op < 0.98; crackLine.scale.set(1, 1, 1);
      inner.visible = op > 0.02;
      topPivot.rotation.z = -op * 1.35; topPivot.position.y = H * cut + op * 0.5; topPivot.position.x = R * 0.9 + op * 0.4;
      body.rotation.z = tp;
    };
    g.userData.pose({ crack, open, tip });
    g.userData.glow = glowColor ? [mat] : [];
    return g;
  },
};

function flagPole(h, color) {
  const g = G(); put(g, cyl(0.1, 0.12, h, wood('#5a3b26'), 8), 0, h / 2, 0);
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(2.2, -0.45); s.lineTo(0, -0.9); s.closePath();
  const f = new THREE.Mesh(new THREE.ShapeGeometry(s), plastic(color, { roughness: 0.6, clearcoat: 0.1, side: THREE.DoubleSide })); shadowed(f); put(g, f, 0.1, h - 0.1, 0);
  return g;
}
