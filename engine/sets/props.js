// The shared prop library: chunky low-poly props from rounded blocks, spheres and cylinders in the toy materials.
//   import { PROPS, makeProp } from './props.js';   makeProp('couch', { color: '#c9b694' }) -> THREE.Group
// Every prop stands on y 0 and faces +z. Everything is blank: screens, papers, boards and boxes carry no text or logos.
// Shots can place any of these with `props: [{ kind: couch, at: [x, z], facing: 0 }]`; kits use them for dressing.
// Props with `screen` / `lit` parts glow (night practicals); their emissive materials are in group.userData.glow.
import * as THREE from 'three';
import { plastic, fabric, matte, metal, glow, rbox, box, cyl, sphere, rcyl, plane, shadowed, canvasTexture } from '../render/materials.js';
import { VILLAGE } from './props-village.js';
import { TOWER } from './props-tower.js';
import { SCIFI } from './props-scifi.js';
import { IMPACT } from './props-impact.js';

const G = () => new THREE.Group();
const put = (g, m, x = 0, y = 0, z = 0, ry = 0) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m; };
const C = { wood: '#7a4b2a', woodDark: '#5a3a24', white: '#f2f0ea', black: '#141416', steel: '#b9bec4', screen: '#0c0c0e' };

function screenMesh(w, h, on, color = '#7aa8ff', k = 1.4) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), on ? glow(color, k) : plastic(C.screen, { roughness: 0.15, clearcoat: 1 }));
  m.userData.glow = on; return m;
}
function abstractArt(w, h, palette, seed = 1) {
  const tex = canvasTexture(256, Math.round(256 * h / w), (c, cw, ch) => {
    c.fillStyle = palette[0]; c.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = palette[1 + ((i + seed) % (palette.length - 1))];
      const x = (i * 71 + seed * 37) % cw, y = (i * 53 + seed * 19) % ch;
      if (i % 2) { c.beginPath(); c.arc(x, y, 20 + (i * 13) % 40, 0, Math.PI * 2); c.fill(); } else c.fillRect(x - 30, y - 20, 50 + (i * 17) % 60, 30 + (i * 11) % 50);
    }
  });
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
}

// door hardware (local: the face toward +z, centred on the origin)
function doorPeephole() { // a small brass flange round a dark glass lens
  const g = G();
  const fl = cyl(0.11, 0.13, 0.06, metal(), 24); fl.rotation.x = Math.PI / 2; put(g, fl, 0, 0, 0.03);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), plastic('#07090c', { roughness: 0.05, clearcoat: 1 })); put(g, lens, 0, 0, 0.062);
  return g;
}
function mailSlotMesh() { // a horizontal brass plate with a dark slot and a hinged flap over it
  const g = G();
  put(g, rbox(1.3, 0.38, 0.05, metal(), 0.03), 0, 0, 0.025);
  put(g, box(1.02, 0.12, 0.02, matte('#050505')), 0, 0.02, 0.055);
  put(g, rbox(1.08, 0.13, 0.04, metal(), 0.02), 0, 0.075, 0.07).rotation.x = -0.12;
  return g;
}
function doorSlats(leaf, w, h, m) { // louvered slats over a dark gap, in a frame
  const sw = w * 0.74, top = h - 0.5, bot = 0.45, n = Math.floor((top - bot) / 0.3);
  put(leaf, box(sw, top - bot, 0.02, matte('#0a0a0b')), 0, (top + bot) / 2, 0.112);
  for (let i = 0; i < n; i++) put(leaf, rbox(sw, 0.2, 0.05, m, 0.02), 0, bot + 0.15 + i * ((top - bot - 0.3) / Math.max(1, n - 1)), 0.14).rotation.x = 0.55;
  for (const sd of [-1, 1]) put(leaf, rbox(0.16, top - bot + 0.1, 0.08, m, 0.03), sd * (sw / 2 + 0.06), (top + bot) / 2, 0.14);
}
let steelTex = null;
function drumSteel(lit) { // a drum's perforated steel, lit inside (no dark corner)
  steelTex ??= canvasTexture(512, 256, (c, W, H) => {
    c.fillStyle = '#c9ccd1'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(120,124,132,0.55)';
    for (let y = 10; y < H; y += 22) for (let x = (y / 22) % 2 ? 6 : 17; x < W; x += 22) { c.beginPath(); c.arc(x, y, 3.2, 0, Math.PI * 2); c.fill(); }
  });
  return new THREE.MeshStandardMaterial({ map: steelTex, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide, emissive: lit ? '#dfe6ee' : '#000000', emissiveIntensity: lit ? 0.22 : 0 });
}
// a front-loading machine (washer / dryer): front +z, width along x, on y 0; a round glass door hinged on its left edge
function frontLoader({ w, h, d, doorY, doorR, drumDepth, color = '#f3f2ee', open = 1, lit = true, clothes = false }) {
  const g = G(), body = plastic(color, { roughness: 0.32, clearcoat: 0.5 }), fp = 0.12, dd = drumDepth, cd = d - dd - fp;
  put(g, rbox(w, h, cd, body, 0.06), 0, h / 2, -d / 2 + cd / 2);
  for (const s of [-1, 1]) put(g, rbox(0.08, h, dd + fp, body, 0.03), s * (w / 2 - 0.04), h / 2, d / 2 - (dd + fp) / 2);
  for (const y of [h - 0.04, 0.04]) put(g, rbox(w, 0.08, dd + fp, body, 0.03), 0, y, d / 2 - (dd + fp) / 2);
  const hw = w / 2, rr = 0.1, sh = new THREE.Shape();
  sh.moveTo(-hw + rr, 0); sh.lineTo(hw - rr, 0); sh.quadraticCurveTo(hw, 0, hw, rr); sh.lineTo(hw, h - rr); sh.quadraticCurveTo(hw, h, hw - rr, h);
  sh.lineTo(-hw + rr, h); sh.quadraticCurveTo(-hw, h, -hw, h - rr); sh.lineTo(-hw, rr); sh.quadraticCurveTo(-hw, 0, -hw + rr, 0);
  const hole = new THREE.Path(); hole.absarc(0, doorY, doorR + 0.02, 0, Math.PI * 2, true); sh.holes.push(hole);
  put(g, shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: fp, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 40 }), body)), 0, 0, d / 2 - fp);
  put(g, rbox(w - 0.3, 0.42, 0.12, plastic('#e2e2de', { roughness: 0.4, clearcoat: 0.3 }), 0.04), 0, h - 0.38, d / 2 + 0.02); // a blank control strip
  const steel = drumSteel(lit), drum = G(); put(g, drum, 0, doorY, d / 2 - fp - dd / 2);
  const dc = new THREE.Mesh(new THREE.CylinderGeometry(doorR, doorR, dd, 40, 1, true), steel); dc.rotation.x = Math.PI / 2; drum.add(dc);
  put(drum, new THREE.Mesh(new THREE.CircleGeometry(doorR, 40), steel), 0, 0, -dd / 2 + 0.01);
  for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3; const lf = put(drum, rbox(0.22, 0.16, dd * 0.9, plastic('#d5d7db', { roughness: 0.4 }), 0.05), Math.sin(a) * (doorR - 0.08), Math.cos(a) * (doorR - 0.08), 0); lf.rotation.z = -a; }
  if (clothes) for (const [c, a] of [['#4d6a95', 0.4], ['#b8433a', 2.3], ['#e8e6e0', 4.1], ['#6d7078', 5.4]]) { const cl = put(drum, rbox(0.48, 0.32, dd * 0.55, plastic(c, { roughness: 0.85, clearcoat: 0.05 }), 0.13), Math.sin(a) * (doorR - 0.32), Math.cos(a) * (doorR - 0.32), 0); cl.rotation.z = -a - 0.4; }
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd0, metalness: 0.9, roughness: 0.22 });
  const hinge = G(); put(g, hinge, -(doorR + 0.08), doorY, d / 2 + 0.05);
  const door = G(); put(hinge, door, doorR + 0.08, 0, 0);
  door.add(shadowed(new THREE.Mesh(new THREE.TorusGeometry(doorR + 0.02, 0.1, 14, 48), chrome)));
  const R2 = doorR / Math.sin(0.9), bowl = G(); bowl.rotation.x = Math.PI / 2; bowl.scale.y = 0.5; door.add(bowl); // the glass bowl, its rim in the ring
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R2, 32, 10, 0, Math.PI * 2, 0, 0.9), new THREE.MeshPhysicalMaterial({ color: 0xe8f0f6, transparent: true, opacity: 0.22, roughness: 0.04, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.y = -R2 * Math.cos(0.9); bowl.add(glass);
  put(door, rbox(0.12, 0.5, 0.12, chrome, 0.04), doorR + 0.02, 0, 0.08);
  hinge.rotation.y = -open * 1.9; // swings out toward the viewer, about its left edge
  g.userData.drum = drum; g.userData.glow = lit ? [steel] : [];
  return g;
}
const C_ALU = '#5d6168';
const glassPane = () => new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.08, roughness: 0.03, clearcoat: 0.4, envMapIntensity: 0.15, depthWrite: false, side: THREE.DoubleSide });

export const PROPS = {
  couch({ color = '#c9b694', cushion } = {}) {
    const g = G(), m = fabric(color, { roughness: 0.8, clearcoat: 0.05 }), cm = fabric(cushion ?? new THREE.Color(color).multiplyScalar(0.92), { roughness: 0.85, clearcoat: 0 });
    put(g, rbox(7.5, 1.6, 3.2, m, 0.3), 0, 1.2, 0); put(g, rbox(7.5, 2.6, 0.9, m, 0.35), 0, 2.6, -1.3);
    for (const s of [-1, 1]) { put(g, rbox(0.9, 2.4, 3.2, m, 0.35), s * 3.6, 1.9, 0); put(g, rbox(3.1, 0.6, 2.4, cm, 0.25), s * 1.6, 2.2, 0.2); }
    g.userData.seat = 2.5; return g;
  },
  armchair({ color = '#8a6f9a' } = {}) {
    const g = G(), m = fabric(color);
    put(g, rbox(3.4, 1.6, 3.0, m, 0.3), 0, 1.2, 0); put(g, rbox(3.4, 2.6, 0.8, m, 0.3), 0, 2.6, -1.1);
    for (const s of [-1, 1]) put(g, rbox(0.7, 2.2, 3.0, m, 0.3), s * 1.55, 1.8, 0);
    g.userData.seat = 2.0; return g;
  },
  coffeeTable({ color = C.wood } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.5, clearcoat: 0.3 });
    put(g, rbox(3.6, 0.25, 1.8, m, 0.06), 0, 1.35, 0);
    for (const [x, z] of [[-1.6, -0.75], [1.6, -0.75], [-1.6, 0.75], [1.6, 0.75]]) put(g, rbox(0.22, 1.25, 0.22, m, 0.04), x, 0.62, z);
    return g;
  },
  rug({ color = '#1f2f5c', r = 3.6, w, d } = {}) {
    const g = G();
    const m = new THREE.Mesh(w ? new THREE.PlaneGeometry(w, d) : new THREE.CircleGeometry(r, 48), matte(color, 0.95));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.receiveShadow = true; g.add(m); return g;
  },
  tv({ on = false, color = '#6f9cff' } = {}) {
    const g = G(), wood = plastic(C.wood, { roughness: 0.5, clearcoat: 0.3 });
    put(g, rbox(4.2, 1.8, 1.6, wood, 0.06), 0, 0.9, 0);
    put(g, rbox(3.8, 2.4, 0.2, plastic(C.screen, { roughness: 0.2, clearcoat: 1 }), 0.05), 0, 3.2, 0);
    const s = put(g, screenMesh(3.5, 2.1, on, color, 1.2), 0, 3.2, 0.105);
    g.userData.glow = on ? [s.material] : []; g.userData.screen = [0, 3.2, 0.2]; return g;
  },
  floorLamp({ on = false, color = '#ffb062' } = {}) {
    const g = G(), dark = plastic('#222222');
    put(g, cyl(0.5, 0.55, 0.15, dark, 20), 0, 0.08, 0); put(g, cyl(0.06, 0.06, 6.0, dark, 10), 0, 3.1, 0);
    const shade = put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 1.0, 20, 1, true), on ? glow(color, 1.6) : matte('#e8dcc0', 0.9, { side: THREE.DoubleSide })), 0, 6.3, 0);
    shade.material.side = THREE.DoubleSide;
    g.userData.glow = on ? [shade.material] : []; g.userData.light = [0, 6.1, 0]; return g;
  },
  tableLamp({ on = false, color = '#ffb062' } = {}) {
    const g = G();
    put(g, rcyl(0.3, 0.9, plastic('#c86a3a'), 0.1, 20), 0, 0.45, 0);
    const shade = put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 0.7, 20, 1, true), on ? glow(color, 1.6) : matte('#efe6d0', 0.9)), 0, 1.2, 0);
    shade.material.side = THREE.DoubleSide;
    g.userData.glow = on ? [shade.material] : []; g.userData.light = [0, 1.15, 0]; return g;
  },
  plant({ scale = 1, pot = '#b5653a', leaf = '#2f7d3a' } = {}) {
    const g = G();
    put(g, cyl(0.55, 0.42, 1.0, plastic(pot, { roughness: 0.6 }), 20), 0, 0.5, 0);
    const lm = plastic(leaf, { roughness: 0.5 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const l = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.8 + (i % 3) * 0.4, 6), lm));
      l.position.set(Math.cos(a) * 0.25, 1.7 + (i % 3) * 0.2, Math.sin(a) * 0.25); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(l); }
    g.scale.setScalar(scale); return g;
  },
  bookshelf({ color = C.wood, w = 3.6, h = 6.5 } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.5 });
    put(g, rbox(w, h, 1.2, m, 0.05), 0, h / 2, -0.1);
    const cols = ['#b03a2e', '#2f5d8a', '#e0b040', '#3e8a4a', '#6b4a8a', '#d8d0c0'];
    for (let r = 0; r < 4; r++) { const y = 0.6 + r * (h - 0.8) / 4;
      put(g, rbox(w - 0.3, 0.12, 1.0, plastic(new THREE.Color(color).multiplyScalar(0.7)), 0.02), 0, y - 0.06, 0.15);
      let x = -w / 2 + 0.3; let i = r * 3;
      while (x < w / 2 - 0.5) { const bw = 0.18 + ((i * 7) % 3) * 0.06, bh = 0.9 + ((i * 5) % 4) * 0.12; put(g, rbox(bw, bh, 0.75, plastic(cols[i % cols.length]), 0.03), x + bw / 2, y + bh / 2, 0.2); x += bw + 0.03; i++; } }
    return g;
  },
  picture({ w = 2.2, h = 1.5, seed = 1, palette = ['#efe8da', '#8c3b52', '#4a6fa5', '#f0c05a'] } = {}) { // abstract shapes, no text
    const g = G(); put(g, rbox(w + 0.25, h + 0.25, 0.12, plastic('#2a2522', { roughness: 0.4 }), 0.03), 0, 0, 0);
    const a = new THREE.Mesh(new THREE.PlaneGeometry(w, h), abstractArt(w, h, palette, seed)); a.position.z = 0.065; g.add(a); return g;
  },
  bed({ color = '#2f3b55', len = 6.0 } = {}) {
    const g = G(), wood = plastic('#6e4a2c', { roughness: 0.55, clearcoat: 0.2 });
    put(g, rbox(3.4, 1.0, len, wood, 0.06), 0, 0.5, 0); put(g, rbox(3.2, 0.6, len - 0.2, fabric('#f1efe9'), 0.12), 0, 1.3, 0);
    put(g, rbox(3.35, 0.3, len * 0.62, fabric(color), 0.1), 0, 1.62, len * 0.17); put(g, rbox(2.3, 0.45, 1.0, fabric('#ffffff'), 0.18), 0, 1.85, -len / 2 + 0.9);
    put(g, rbox(3.4, 2.8, 0.25, wood, 0.06), 0, 1.4, -len / 2 - 0.05);
    g.userData.seat = 1.6; return g;
  },
  desk({ color = C.wood, w = 4.0 } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.5, clearcoat: 0.3 });
    put(g, rbox(w, 0.2, 2.0, m, 0.04), 0, 3.0, 0);
    for (const s of [-1, 1]) put(g, rbox(0.15, 2.9, 1.8, m, 0.03), s * (w / 2 - 0.15), 1.45, 0);
    return g;
  },
  chair({ color = '#2b2f3a' } = {}) {
    const g = G(), m = plastic(color);
    put(g, rbox(1.6, 0.3, 1.6, m, 0.1), 0, 1.9, 0); put(g, rbox(1.6, 2.0, 0.3, m, 0.1), 0, 2.95, -0.7);
    for (const [x, z] of [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]]) put(g, rbox(0.18, 1.8, 0.18, m, 0.04), x, 0.9, z);
    g.userData.seat = 2.05; return g;
  },
  monitor({ on = false, color = '#7aa8ff' } = {}) {
    const g = G(); const k = plastic('#111114', { roughness: 0.2, clearcoat: 1 });
    put(g, rbox(2.3, 1.4, 0.18, k, 0.04), 0, 1.0, 0); put(g, rbox(0.2, 0.5, 0.2, k, 0.04), 0, 0.25, -0.05); put(g, rbox(0.9, 0.06, 0.6, k, 0.02), 0, 0.03, 0);
    const s = put(g, screenMesh(2.1, 1.2, on, color, 1.3), 0, 1.0, 0.095); g.userData.glow = on ? [s.material] : []; return g;
  },
  dresser({ color = C.wood } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.5 }); put(g, rbox(3.0, 3.0, 1.4, m, 0.06), 0, 1.5, 0);
    for (let i = 0; i < 3; i++) { put(g, rbox(2.6, 0.75, 0.06, plastic(new THREE.Color(color).multiplyScalar(1.08)), 0.03), 0, 0.55 + i * 0.95, 0.72); put(g, rbox(0.5, 0.1, 0.1, metal(), 0.03), 0, 0.6 + i * 0.95, 0.78); }
    return g;
  },
  nightstand({ color = C.wood } = {}) { const g = G(); put(g, rbox(1.4, 1.9, 1.4, plastic(color, { roughness: 0.5 }), 0.06), 0, 0.95, 0); return g; },
  fridge({ color = '#eee3c4' } = {}) {
    const g = G(); put(g, rbox(3.0, 8.0, 2.8, plastic(color, { roughness: 0.4, clearcoat: 0.5 }), 0.35), 0, 4, 0);
    put(g, box(2.9, 0.05, 0.02, matte('#9c937d')), 0, 5.4, 1.41);
    for (const y of [6.7, 3.9]) put(g, rbox(0.18, 1.2, 0.22, plastic('#d9cfb4'), 0.06), 1.15, y, 1.5);
    return g;
  },
  counter({ len = 8, color = '#8a5a36', top = '#3b3d42', sink = true, stove = true } = {}) { // a counter run along x, front at +z
    const g = G(), cab = plastic(color, { roughness: 0.55, clearcoat: 0.2 }), handle = plastic('#d8d8d8', { roughness: 0.3 });
    put(g, rbox(len, 3.2, 2.4, cab, 0.06), 0, 1.6, 0); put(g, rbox(len + 0.1, 0.25, 2.7, plastic(top, { roughness: 0.35, clearcoat: 0.5 }), 0.04), 0, 3.32, 0.15);
    for (let x = -len / 2 + 0.95; x < len / 2; x += 1.9) { put(g, rbox(1.7, 2.6, 0.06, cab, 0.02), x, 1.6, 1.22); put(g, rbox(0.6, 0.08, 0.1, handle, 0.02), x + 0.4, 2.5, 1.28); }
    if (sink) { put(g, box(2.0, 0.1, 1.6, new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 0.8, roughness: 0.25 })), -len / 4, 3.46, 0.1);
      const tap = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 16, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: 0.9, roughness: 0.2 }))); put(g, tap, -len / 4, 3.9, -0.75); }
    if (stove) { put(g, rbox(2.2, 0.12, 2.0, plastic('#1c1c1e', { roughness: 0.3 }), 0.03), len / 4, 3.5, 0.1);
      for (const [dx, dz] of [[-0.5, -0.45], [-0.5, 0.45], [0.5, -0.45], [0.5, 0.45]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 20), plastic('#444448')); r.rotation.x = Math.PI / 2; put(g, r, len / 4 + dx, 3.58, 0.1 + dz); } }
    return g;
  },
  upperCabinets({ len = 8, color = '#8a5a36' } = {}) {
    const g = G(), cab = plastic(color, { roughness: 0.55, clearcoat: 0.2 }); put(g, rbox(len, 2.4, 1.4, cab, 0.06), 0, 7.3, 0);
    for (let x = -len / 2 + 0.95; x < len / 2; x += 1.9) put(g, rbox(0.6, 0.08, 0.1, plastic('#d8d8d8'), 0.02), x + 0.4, 6.5, 0.72);
    return g;
  },
  kitchenTable({ color = '#c08a58' } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.45, clearcoat: 0.3 });
    put(g, rbox(5.0, 0.25, 3.2, m, 0.06), 0, 3.1, 0);
    for (const [x, z] of [[-2.2, -1.3], [2.2, -1.3], [-2.2, 1.3], [2.2, 1.3]]) put(g, rbox(0.25, 3.0, 0.25, m, 0.05), x, 1.5, z);
    return g;
  },
  locker({ color = '#3f6fb5', n = 1 } = {}) {
    const g = G();
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.62;
      put(g, rbox(1.55, 7.0, 1.6, plastic(color, { roughness: 0.4 }), 0.05), x, 3.5, 0);
      for (let k = 0; k < 4; k++) put(g, box(0.9, 0.06, 0.02, matte('#203050')), x, 6.2 - k * 0.15, 0.81);
      put(g, rbox(0.12, 0.5, 0.12, metal('#c8cdd2'), 0.03), x + 0.5, 3.6, 0.84); }
    return g;
  },
  schoolDesk({ color = '#d9b27a', frame = '#4a5a6a' } = {}) {
    const g = G(), f = plastic(frame, { roughness: 0.3 });
    put(g, rbox(2.6, 0.18, 1.8, plastic(color, { roughness: 0.45 }), 0.05), 0, 2.75, 0);
    for (const [x, z] of [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]]) put(g, rbox(0.14, 2.7, 0.14, f, 0.04), x, 1.35, z);
    const ch = PROPS.chair({ color: '#c8573a' }); ch.position.set(0, 0, 1.7); ch.rotation.y = Math.PI; g.add(ch);
    return g;
  },
  teacherDesk({ color = '#7a5a3a' } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.5 });
    put(g, rbox(5.0, 0.25, 2.4, m, 0.06), 0, 3.0, 0); put(g, rbox(4.8, 2.9, 0.15, m, 0.04), 0, 1.45, -1.05);
    for (const s of [-1, 1]) put(g, rbox(1.4, 2.9, 2.2, m, 0.05), s * 1.75, 1.45, 0);
    put(g, rbox(0.8, 0.5, 0.6, plastic('#d0443a'), 0.12), 1.4, 3.4, 0.2); // a plain apple-red block
    return g;
  },
  whiteboard({ w = 9, h = 3.6 } = {}) { // blank
    const g = G(); put(g, rbox(w + 0.3, h + 0.3, 0.15, plastic('#9aa2aa', { roughness: 0.3 }), 0.04), 0, 0, 0);
    put(g, plane(w, h, new THREE.MeshPhysicalMaterial({ color: '#f6f7f8', roughness: 0.15, clearcoat: 0.8 })), 0, 0, 0.08);
    put(g, rbox(w * 0.8, 0.12, 0.35, plastic('#9aa2aa'), 0.03), 0, -h / 2 - 0.15, 0.2); return g;
  },
  cafeteriaTable({ color = '#e6e0d2', len = 9 } = {}) {
    const g = G(), top = plastic(color, { roughness: 0.4, clearcoat: 0.4 }), fr = plastic('#5a6470', { roughness: 0.3 });
    put(g, rbox(len, 0.2, 2.6, top, 0.06), 0, 2.8, 0);
    for (const s of [-1, 1]) { put(g, rbox(len, 0.2, 1.0, plastic('#3f6fb5'), 0.06), 0, 1.8, s * 2.0); put(g, rbox(0.2, 2.7, 0.2, fr, 0.04), s * (len / 2 - 0.6), 1.35, 0);
      for (const z of [-2, 2]) put(g, rbox(0.18, 1.7, 0.18, fr, 0.04), s * (len / 2 - 0.6), 0.85, z); }
    for (let i = 0; i < 3; i++) put(g, rbox(1.3, 0.1, 0.9, plastic(['#e07a3a', '#4aa36a', '#d8c040'][i]), 0.04), (i - 1) * 2.6, 2.95, (i % 2 ? 0.6 : -0.6));
    g.userData.seat = 1.9; return g;
  },
  storeShelf({ len = 8, color = '#e8e8e4' } = {}) { // shelves of blank coloured boxes
    const g = G(), m = plastic(color, { roughness: 0.35 });
    put(g, rbox(len, 6.0, 0.3, m, 0.04), 0, 3.0, -0.9);
    const cols = ['#d84a3a', '#3a7ad8', '#e8c040', '#4ab070', '#e07ab0', '#f0f0f0', '#8a5ad0'];
    for (let r = 0; r < 4; r++) { const y = 0.4 + r * 1.45;
      put(g, rbox(len, 0.12, 1.8, m, 0.03), 0, y, 0);
      for (let x = -len / 2 + 0.5, i = r; x < len / 2 - 0.4; x += 0.95, i++) { const bh = 0.8 + ((i * 3) % 3) * 0.15; put(g, rbox(0.8, bh, 1.0, plastic(cols[i % cols.length], { roughness: 0.45 }), 0.06), x + 0.2, y + 0.06 + bh / 2, 0.1); } }
    return g;
  },
  checkout({ color = '#4a5058' } = {}) {
    const g = G(); put(g, rbox(6.0, 3.0, 2.2, plastic(color, { roughness: 0.4 }), 0.08), 0, 1.5, 0);
    put(g, rbox(6.1, 0.15, 2.4, plastic('#c8ccd0', { roughness: 0.2, clearcoat: 0.6 }), 0.04), 0, 3.05, 0);
    put(g, rbox(1.4, 1.0, 1.0, plastic('#1a1a1c'), 0.06), 1.8, 3.6, -0.3); return g;
  },
  freezer({ len = 6, on = true } = {}) {
    const g = G(); put(g, rbox(len, 7.0, 2.4, plastic('#e6e8ea', { roughness: 0.35 }), 0.08), 0, 3.5, -0.2);
    const gl = put(g, plane(len - 0.6, 5.8, on ? glow('#cfe6ff', 0.6) : plastic('#9fb0c0', { roughness: 0.1, clearcoat: 1 })), 0, 3.7, 1.02);
    g.userData.glow = on ? [gl.material] : []; return g;
  },
  car({ color = '#d23a3a' } = {}) {
    const g = G(), body = plastic(color, { roughness: 0.3, clearcoat: 0.9 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x1a2a3a, roughness: 0.05, clearcoat: 1, metalness: 0.2 });
    put(g, rbox(4.4, 1.6, 9.0, body, 0.5), 0, 1.5, 0); put(g, rbox(4.0, 1.5, 5.0, body, 0.45), 0, 2.9, -0.4);
    put(g, rbox(4.05, 1.0, 4.6, glass, 0.3), 0, 3.0, -0.4);
    for (const [x, z] of [[-2.1, -3], [2.1, -3], [-2.1, 3], [2.1, 3]]) { const w = rcyl(0.8, 0.6, plastic('#1a1a1a', { roughness: 0.7 }), 0.15, 24); w.rotation.z = Math.PI / 2; put(g, w, x, 0.8, z); }
    for (const s of [-1, 1]) put(g, rbox(0.8, 0.4, 0.1, glow('#fff4d0', 0.8), 0.08), s * 1.5, 1.7, 4.5);
    return g;
  },
  streetlight({ on = false } = {}) {
    const g = G(), m = plastic('#3a3f46', { roughness: 0.4 });
    put(g, cyl(0.18, 0.24, 12, m, 12), 0, 6, 0); put(g, rbox(0.25, 0.25, 2.4, m, 0.08), 0, 11.9, 1.1);
    const lamp = put(g, rbox(1.0, 0.3, 1.2, on ? glow('#ffd9a0', 3) : plastic('#d8d8d0', { roughness: 0.3 }), 0.1), 0, 11.7, 2.2);
    g.userData.glow = on ? [lamp.material] : []; g.userData.light = [0, 11.4, 2.2]; return g;
  },
  tree({ scale = 1, leaf = '#3e8a3a', trunk = '#6e4a2c', seed = 1 } = {}) { // a rounded canopy of soft blobs
    const g = G(), lm = plastic(leaf, { roughness: 0.55, clearcoat: 0.2 });
    put(g, rcyl(0.55, 5.0, plastic(trunk, { roughness: 0.7, clearcoat: 0.1 }), 0.2, 16), 0, 2.5, 0);
    for (let i = 0; i < 5; i++) { const a = i * 2.4 + seed, r = i === 0 ? 2.6 : 1.9; const s = sphere(r, lm, 20, 14);
      put(g, s, i === 0 ? 0 : Math.cos(a) * 1.7, i === 0 ? 6.8 : 6.0 + (i % 2) * 1.2, i === 0 ? 0 : Math.sin(a) * 1.7); }
    g.scale.setScalar(scale); return g;
  },
  pine({ scale = 1, leaf = '#2f6a45' } = {}) {
    const g = G(), lm = plastic(leaf, { roughness: 0.6, clearcoat: 0.15 });
    put(g, rcyl(0.45, 2.4, plastic('#5a3a24', { roughness: 0.7 }), 0.15, 12), 0, 1.2, 0);
    for (let i = 0; i < 3; i++) { const c = shadowed(new THREE.Mesh(new THREE.ConeGeometry(2.6 - i * 0.7, 3.4, 10), lm)); put(g, c, 0, 3.4 + i * 1.9, 0); }
    g.scale.setScalar(scale); return g;
  },
  bush({ scale = 1, leaf = '#4a9a42' } = {}) {
    const g = G(), lm = plastic(leaf, { roughness: 0.55 });
    for (const [x, y, z, r] of [[0, 0.9, 0, 1.2], [0.9, 0.7, 0.2, 0.9], [-0.9, 0.7, -0.1, 0.9]]) put(g, sphere(r, lm, 16, 12), x, y, z);
    g.scale.setScalar(scale); return g;
  },
  rock({ scale = 1, color = '#8a8a86' } = {}) { const g = G(); const r = put(g, rbox(2.0, 1.2, 1.6, plastic(color, { roughness: 0.8, clearcoat: 0.05 }), 0.45), 0, 0.55, 0); r.rotation.y = 0.5; g.scale.setScalar(scale); return g; },
  bench({ color = '#8a5a36' } = {}) {
    const g = G(), w = plastic(color, { roughness: 0.55 }), f = plastic('#2c3036', { roughness: 0.4 });
    for (let i = 0; i < 3; i++) put(g, rbox(6.0, 0.18, 0.5, w, 0.05), 0, 1.9, -0.6 + i * 0.6);
    for (let i = 0; i < 2; i++) put(g, rbox(6.0, 0.5, 0.18, w, 0.05), 0, 2.8 + i * 0.7, -1.05);
    for (const s of [-1, 1]) put(g, rbox(0.2, 1.9, 1.8, f, 0.05), s * 2.6, 0.95, -0.2);
    g.userData.seat = 2.0; return g;
  },
  fence({ len = 10, color = '#f2efe6' } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.5 });
    for (let x = -len / 2; x <= len / 2 + 1e-6; x += 1.0) put(g, rbox(0.35, 3.0, 0.2, m, 0.06), x, 1.5, 0);
    for (const y of [0.9, 2.2]) put(g, rbox(len, 0.25, 0.15, m, 0.05), 0, y, -0.15);
    return g;
  },
  trashCan({ color = '#3a6a4a' } = {}) { const g = G(); put(g, rcyl(0.9, 2.8, plastic(color, { roughness: 0.4 }), 0.12, 20), 0, 1.4, 0); put(g, rcyl(1.0, 0.25, plastic('#2a2a2a'), 0.08, 20), 0, 2.85, 0); return g; },
  hydrant({ color = '#d23a2e' } = {}) { const g = G(), m = plastic(color, { roughness: 0.35 }); put(g, rcyl(0.45, 2.0, m, 0.1, 16), 0, 1.0, 0); put(g, sphere(0.48, m, 16, 10), 0, 2.0, 0); for (const s of [-1, 1]) { const n = cyl(0.18, 0.18, 0.4, m, 12); n.rotation.z = Math.PI / 2; put(g, n, s * 0.55, 1.3, 0); } return g; },
  swingSet({ color = '#d84a3a' } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.35 });
    for (const s of [-1, 1]) for (const z of [-1, 1]) { const l = put(g, cyl(0.15, 0.15, 7.4, m, 10), s * 4, 3.5, z * 1.2); l.rotation.x = -z * 0.33; }
    const top = cyl(0.18, 0.18, 8.4, m, 10); top.rotation.z = Math.PI / 2; put(g, top, 0, 7.0, 0);
    for (const x of [-1.6, 1.6]) { for (const s of [-0.5, 0.5]) put(g, cyl(0.03, 0.03, 4.4, plastic('#7a7a7a'), 6), x + s, 4.8, 0); put(g, rbox(1.3, 0.15, 0.6, plastic('#2a2a2a'), 0.05), x, 2.6, 0); }
    return g;
  },
  slide({ color = '#3a7ad8' } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.3, clearcoat: 0.8 }), f = plastic('#e8c040', { roughness: 0.4 });
    put(g, rbox(2.4, 0.3, 2.4, f, 0.08), 0, 4.0, -2.5); for (const [x, z] of [[-1, -3.5], [1, -3.5], [-1, -1.5], [1, -1.5]]) put(g, cyl(0.12, 0.12, 4, f, 8), x, 2, z);
    const ch = put(g, rbox(2.0, 0.2, 6.0, m, 0.08), 0, 2.1, 0.9); ch.rotation.x = 0.62;
    for (let i = 0; i < 5; i++) put(g, rbox(2.0, 0.12, 0.3, f, 0.04), 0, 0.6 + i * 0.75, -3.9);
    return g;
  },
  log({ color = '#7a5232' } = {}) { const g = G(); const l = rcyl(0.7, 5, plastic(color, { roughness: 0.75, clearcoat: 0.05 }), 0.2, 16); l.rotation.z = Math.PI / 2; put(g, l, 0, 0.7, 0); return g; },
  stump({ color = '#7a5232' } = {}) { const g = G(); put(g, rcyl(0.9, 1.4, plastic(color, { roughness: 0.75 }), 0.2, 16), 0, 0.7, 0); g.userData.seat = 1.4; return g; },
  // a hinged leaf in a trimmed frame (hinge on the left edge). peephole: true | 'high' (a small brass peephole high on
  // the leaf, at the height of something very tall) | 'eye' (eye height) | a height in units; mailSlot: true | a height
  // (a horizontal brass flap, default waist height); slats: true (a louvered closet leaf). Both faces get the hardware.
  door({ w = 3.0, h = 7.2, color = '#f1ede4', open = 0, knob = 'R', peephole = false, mailSlot = false, slats = false } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.55, clearcoat: 0.25 }), trim = plastic('#f4f1ea', { roughness: 0.5 });
    const hinge = new THREE.Group(); hinge.position.set(-w / 2, 0, 0); g.add(hinge); hinge.userData.dynamic = true;
    const leaf = new THREE.Group(); leaf.position.x = w / 2; hinge.add(leaf);
    put(leaf, rbox(w - 0.08, h - 0.06, 0.22, m, 0.04), 0, h / 2, 0);
    const panels = slats ? [] : [[h * 0.72, h * 0.34], [h * 0.3, h * 0.38]];
    for (const [y, hh] of panels) put(leaf, rbox(w * 0.72, hh, 0.06, m, 0.03), 0, y, 0.13);
    if (slats) doorSlats(leaf, w, h, m);
    put(leaf, sphere(0.15, metal(), 18, 12), (knob === 'R' ? 1 : -1) * (w / 2 - 0.4), h * 0.47, 0.2);
    const onPanel = (y) => panels.some(([py, hh]) => Math.abs(y - py) < hh / 2);
    if (peephole) {
      const py = typeof peephole === 'number' ? peephole : peephole === 'eye' ? Math.min(h - 0.9, 4.75) : h - 0.75;
      for (const sd of [1, -1]) { const p = doorPeephole(); p.position.set(0, py, sd * (sd > 0 && onPanel(py) ? 0.16 : 0.11)); if (sd < 0) p.rotation.y = Math.PI; leaf.add(p); }
    }
    if (mailSlot) {
      const my = typeof mailSlot === 'number' ? mailSlot : Math.min(h * 0.36, 2.8);
      for (const sd of [1, -1]) { const s = mailSlotMesh(); s.position.set(0, my, sd * (sd > 0 && onPanel(my) ? 0.16 : 0.11)); if (sd < 0) s.rotation.y = Math.PI; leaf.add(s); }
    }
    for (const s of [-1, 1]) put(g, rbox(0.28, h + 0.3, 0.36, trim, 0.04), s * (w / 2 + 0.14), (h + 0.3) / 2, 0);
    put(g, rbox(w + 0.6, 0.28, 0.36, trim, 0.04), 0, h + 0.3, 0);
    hinge.rotation.y = -open * 1.6; // opens toward +z (into the room)
    g.userData.hinge = hinge; return g;
  },
  phone({ screen = true, color = '#9fc4ff' } = {}) { // a plain featureless black slab; the screen glows blank
    const g = G(); put(g, rbox(0.5, 0.95, 0.07, plastic('#0b0b0d', { roughness: 0.2, clearcoat: 1 }), 0.06), 0, 0, 0);
    if (screen) { const s = put(g, plane(0.44, 0.86, glow(color, 1.6)), 0, 0, 0.04); g.userData.glow = [s.material]; g.userData.screen = s; }
    g.userData.hand = [0, -0.25, 0]; return g;
  },
  flashlight({ on = true } = {}) {
    const g = G(), m = plastic('#2a2d33', { roughness: 0.35 });
    const b = cyl(0.16, 0.16, 1.4, m, 16); b.rotation.x = Math.PI / 2; put(g, b, 0, 0, 0);
    const hd = cyl(0.26, 0.18, 0.45, m, 16); hd.rotation.x = Math.PI / 2; put(g, hd, 0, 0, 0.9);
    const lens = put(g, new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), on ? glow('#f4f7ff', 4) : plastic('#cfd6e0', { roughness: 0.1 })), 0, 0, 1.13);
    g.userData.glow = on ? [lens.material] : []; g.userData.beam = { from: [0, 0, 1.15], dir: [0, 0, 1] }; return g;
  },
  cup({ color = '#f2f2f2' } = {}) { const g = G(); put(g, cyl(0.16, 0.14, 0.32, plastic(color), 14), 0, 0.16, 0); return g; },
  book({ color = '#2f5d8a' } = {}) { const g = G(); put(g, rbox(0.9, 0.18, 1.2, plastic(color, { roughness: 0.5 }), 0.03), 0, 0.09, 0); return g; },
  ball({ color = '#e07a2a', r = 0.5 } = {}) { const g = G(); put(g, sphere(r, plastic(color), 20, 14), 0, r, 0); return g; },
  crate({ color = '#c8a06a', s = 1.6 } = {}) { const g = G(); put(g, rbox(s, s, s, plastic(color, { roughness: 0.7, clearcoat: 0.05 }), 0.08), 0, s / 2, 0); return g; },
  backpack({ color = '#d8573a' } = {}) { const g = G(); put(g, rbox(1.4, 1.7, 0.7, plastic(color, { roughness: 0.55 }), 0.2), 0, 0.85, 0); put(g, rbox(1.0, 0.6, 0.2, plastic(new THREE.Color(color).multiplyScalar(0.85)), 0.08), 0, 0.5, 0.42); return g; },
  ceilingLight({ on = false, color = '#fff2dc' } = {}) {
    const g = G(); const m = put(g, shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), on ? glow(color, 2.2) : plastic('#f3f0e8', { roughness: 0.2 })), false), 0, 0, 0);
    m.rotation.x = Math.PI; g.userData.glow = on ? [m.material] : []; return g;
  },
  tubeLight({ on = true, len = 4, color = '#eef4ff' } = {}) { // a fluorescent fixture
    const g = G(); put(g, rbox(len + 0.4, 0.2, 1.2, plastic('#d8dadc'), 0.05), 0, 0.1, 0);
    const t = put(g, rbox(len, 0.12, 0.8, on ? glow(color, 2.4) : plastic('#f0f0f0'), 0.05), 0, -0.04, 0);
    g.userData.glow = on ? [t.material] : []; return g;
  },
  // A glass shop door in a metal frame, standing in a wall opening (origin = the wall's inner face, +z = inside):
  // `leaves` 1|2, push bars inside, pulls outside, an optional small brass bell at the head. open: 0..1 or [left,
  // right]; swing: 'out' (away from +z, the default for a shop) | 'in'. Room openings use it with `prop: glassDoor`.
  glassDoor({ w = 3.9, h = 8.0, open = 0, leaves = 2, frame = C_ALU, swing = 'out', bell = true, depth = 0.35 } = {}) {
    const g = G(), alu = plastic(frame, { roughness: 0.32, clearcoat: 0.4, metalness: 0.5 }), zc = -depth / 2, wall = depth;
    for (const s of [-1, 1]) put(g, rbox(0.2, h + 0.2, wall + 0.06, alu, 0.03), s * (w / 2 + 0.1), (h + 0.2) / 2, zc);
    put(g, rbox(w + 0.4, 0.22, wall + 0.06, alu, 0.03), 0, h + 0.11, zc);
    put(g, box(w, 0.04, wall, metal('#b9bcc1')), 0, 0.02, zc);
    const n = leaves === 1 ? 1 : 2, lw = w / n, opens = Array.isArray(open) ? open : [open, open], dir = swing === 'in' ? -1 : 1;
    const hinges = [];
    for (let i = 0; i < n; i++) {
      const sx = i === 0 ? 1 : -1; // the leaf runs from its hinge toward the middle
      const hinge = G(); put(g, hinge, i === 0 ? -w / 2 : w / 2, 0, zc); hinge.userData.dynamic = true; hinges.push(hinge);
      const lf = G(); hinge.add(lf);
      for (const [x0, x1, y0, y1] of [[0, 0.22, 0.04, h - 0.04], [lw - 0.22, lw - 0.02, 0.04, h - 0.04], [0, lw - 0.02, h - 0.34, h - 0.04], [0, lw - 0.02, 0.04, 0.62]])
        put(lf, rbox(x1 - x0, y1 - y0, 0.14, alu, 0.02), sx * (x0 + x1) / 2, (y0 + y1) / 2, 0);
      put(lf, new THREE.Mesh(new THREE.PlaneGeometry(lw - 0.46, h - 0.98), glassPane()), sx * (lw - 0.02) / 2, 0.62 + (h - 0.96) / 2, 0);
      const bar = cyl(0.07, 0.07, lw - 0.7, alu, 14); bar.rotation.z = Math.PI / 2; put(lf, bar, sx * lw / 2, 3.6, 0.42); // the push bar (inside)
      for (const x of [0.4, lw - 0.4]) put(lf, rbox(0.14, 0.3, 0.36, alu, 0.04), sx * x, 3.6, 0.25);
      put(lf, cyl(0.06, 0.06, 1.4, alu, 12), sx * (lw - 0.45), 3.9, -0.3); // the pull (outside)
      for (const y of [3.3, 4.5]) put(lf, rbox(0.1, 0.1, 0.24, alu, 0.03), sx * (lw - 0.45), y, -0.17);
      hinge.rotation.y = sx * dir * (opens[i] ?? 0) * 1.5;
    }
    if (bell) { // a small brass bell on a bracket at the head, inside, on the latch side of the first leaf
      put(g, rbox(0.06, 0.06, 0.4, alu, 0.02), (n === 1 ? w / 2 : 0) - 0.6, h - 0.2, 0.2);
      put(g, cyl(0.07, 0.17, 0.26, metal(), 18), (n === 1 ? w / 2 : 0) - 0.6, h - 0.45, 0.38);
      put(g, sphere(0.07, metal(), 12, 8), (n === 1 ? w / 2 : 0) - 0.6, h - 0.3, 0.38);
    }
    g.userData.hinge = hinges[0]; g.userData.hinges = hinges; return g;
  },
  // Front-loading machines with blank fronts and a round glass door (open 0..1, propped open by default; lit: the drum
  // lit inside; clothes: a few clothes in the drum). dryer: stack (1|2) on a plinth `base` high; open/clothes may be
  // [bottom, top] per stack level.
  washer({ color = '#f3f2ee', open = 1, lit = true, clothes = false } = {}) {
    return frontLoader({ w: 2.2, h: 3.1, d: 2.6, doorY: 1.72, doorR: 0.72, drumDepth: 1.55, color, open, lit, clothes });
  },
  dryer({ color = '#f3f2ee', open = 1, lit = true, clothes = false, stack = 1, base = 0.25 } = {}) {
    const g = G(), H = 2.95, per = (v, i) => (Array.isArray(v) ? v[i] ?? v[0] : v);
    for (let i = 0; i < stack; i++) put(g, frontLoader({ w: 2.6, h: H, d: 2.6, doorY: 1.5, doorR: 0.85, drumDepth: 1.95, color, open: per(open, i), lit, clothes: per(clothes, i) }), 0, base + i * (H + 0.05), 0);
    if (base > 0) put(g, rbox(2.5, base, 2.45, plastic('#d9dad7', { roughness: 0.4 }), 0.03), 0, base / 2, -0.05);
    g.userData.glow = []; g.traverse((o) => { if (o !== g && o.userData.glow) g.userData.glow.push(...o.userData.glow); });
    return g;
  },
  foldingTable({ len = 12, w = 3.0, h = 2.55, color = '#e9e6df' } = {}) { // a long folding table along x, metal legs
    const g = G(), steel = metal('#b6b9be', { roughness: 0.3 });
    put(g, rbox(len, 0.16, w, plastic(color, { roughness: 0.4, clearcoat: 0.3 }), 0.06), 0, h - 0.08, 0);
    put(g, rbox(len + 0.04, 0.08, w + 0.04, plastic('#bfc2c6', { roughness: 0.4 }), 0.03), 0, h - 0.18, 0);
    for (const x of [-len / 2 + 1.2, 0, len / 2 - 1.2]) {
      for (const s of [-1, 1]) put(g, cyl(0.07, 0.07, h - 0.26, steel, 10), x, (h - 0.26) / 2, s * (w / 2 - 0.25));
      const bar = cyl(0.05, 0.05, w - 0.5, steel, 8); bar.rotation.x = Math.PI / 2; put(g, bar, x, 0.5, 0);
    }
    g.userData.seat = h; return g;
  },
  plasticChair({ color = '#2f8a8e' } = {}) { // a molded plastic chair on metal legs, seat front +z
    const g = G(), pl = plastic(color, { roughness: 0.38, clearcoat: 0.45 }), steel = metal('#b9bcc1', { roughness: 0.3 });
    put(g, rbox(1.6, 0.16, 1.5, pl, 0.07), 0, 1.92, 0.05).rotation.x = -0.05;
    put(g, rbox(1.6, 1.55, 0.14, pl, 0.07), 0, 2.95, -0.72).rotation.x = -0.14;
    for (const [x, z] of [[-0.66, -0.6], [0.66, -0.6], [-0.66, 0.62], [0.66, 0.62]]) put(g, cyl(0.055, 0.055, 1.88, steel, 10), x, 0.94, z);
    g.userData.seat = 2.0; return g;
  },
  // A small plain gray metal breaker box for a wall (centred on its origin, back at z 0: place it with y = its centre
  // height): a blank door and a side lever (on: up, off: down).
  breakerBox({ on = true, color = '#8e9195' } = {}) {
    const g = G(), bm = plastic(color, { roughness: 0.45, clearcoat: 0.25, metalness: 0.35 });
    put(g, rbox(1.1, 1.5, 0.24, bm, 0.04), 0, 0, 0.12);
    put(g, box(0.98, 1.38, 0.01, matte('#6e7175', 0.6)), 0, 0, 0.245);
    put(g, rbox(0.92, 1.3, 0.04, bm, 0.02), 0, 0, 0.26);
    put(g, rbox(0.08, 0.22, 0.06, bm, 0.02), 0.34, 0, 0.3);
    const pivot = G(); put(g, pivot, 0.62, 0.05, 0.14);
    put(pivot, cyl(0.1, 0.1, 0.12, bm, 16), 0, 0, 0).rotation.z = Math.PI / 2;
    put(pivot, rbox(0.1, 0.62, 0.12, bm, 0.03), 0.06, 0.31, 0);
    put(pivot, rbox(0.16, 0.24, 0.18, plastic('#202124', { roughness: 0.6 }), 0.06), 0.06, 0.62, 0);
    pivot.rotation.x = on ? 0.4 : Math.PI - 0.4; // the handle tips up (on) or down (off), out from the wall
    g.userData.lever = pivot; return g;
  },
  takeoutBox({ color = '#f4f1ea', handle = true } = {}) { // a small blank paper food box: a tapered pail, folded flaps, a wire handle
    const g = G(), m = plastic(color, { roughness: 0.45, clearcoat: 0.4 });
    const geo = new THREE.CylinderGeometry(0.55, 0.4, 0.7, 4, 1).toNonIndexed(); geo.computeVertexNormals();
    const pail = put(g, shadowed(new THREE.Mesh(geo, m)), 0, 0.35, 0); pail.rotation.y = Math.PI / 4; pail.scale.set(1, 1, 0.8);
    for (const s of [-1, 1]) put(g, rbox(0.76, 0.035, 0.34, m, 0.015), 0, 0.78, s * 0.14).rotation.x = s * 0.5;
    for (const s of [-1, 1]) put(g, rbox(0.035, 0.16, 0.5, m, 0.015), s * 0.37, 0.76, 0);
    if (handle) put(g, shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 6, 24, Math.PI), metal('#b9bec4', { roughness: 0.3 }))), 0, 0.72, 0);
    g.userData.hand = [0, 1.0, 0]; return g;
  },
  sandal({ color = '#2fb35a', tipped = false } = {}) { // a toy slide sandal (sole + strap); tipped: lying on its side
    const g = G(), inner = G(), m = plastic(color, { roughness: 0.5 });
    put(inner, rbox(1.0, 0.16, 1.22, m, 0.06), 0, 0.08, 0);
    put(inner, rbox(1.04, 0.13, 0.46, m, 0.05), 0, 0.6, 0.15);
    for (const s of [-1, 1]) put(inner, rbox(0.13, 0.5, 0.46, m, 0.04), s * 0.455, 0.36, 0.15);
    if (tipped) { inner.rotation.z = Math.PI / 2; inner.position.set(0.0, 0.52, 0); }
    g.add(inner); return g;
  },

  // ---- ruins dressing (the `ruins` kit, any wasteland or end-of-the-world street); all blank, no marks or text ----
  // A concrete road barrier: a sloped profile run along x, chipped corners.
  barrier({ len = 4, color = '#a8a296' } = {}) {
    const g = G(), sh = new THREE.Shape();
    sh.moveTo(-0.6, 0); sh.lineTo(0.6, 0); sh.lineTo(0.42, 0.35); sh.lineTo(0.24, 1.55); sh.lineTo(-0.24, 1.55); sh.lineTo(-0.42, 0.35); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
    geo.translate(0, 0, -len / 2); geo.rotateY(Math.PI / 2);
    put(g, shadowed(new THREE.Mesh(geo, plastic(color, { roughness: 0.85, clearcoat: 0.05 }))), 0, 0, 0);
    const chip = rbox(0.5, 0.4, 0.5, matte('#6e695f', 0.9), 0.12); put(g, chip, len / 2 - 0.3, 1.45, 0.05).rotation.set(0.4, 0.3, 0.2);
    return g;
  },
  // A chain-link fence along x: posts, a top rail and a see-through diamond mesh; torn: a gap peeled back at x ~ torn.
  chainFence({ len = 12, h = 5, color = '#8e908a', torn = null } = {}) {
    const g = G(), m = metal(color, { roughness: 0.5 });
    for (let x = -len / 2; x <= len / 2 + 1e-6; x += 3) put(g, cyl(0.1, 0.1, h + 0.2, m, 10), x, (h + 0.2) / 2, 0);
    const rail = cyl(0.07, 0.07, len, m, 8); rail.rotation.z = Math.PI / 2; put(g, rail, 0, h, 0);
    const tex = canvasTexture(128, 128, (c, w) => {
      c.clearRect(0, 0, w, w); c.strokeStyle = color; c.lineWidth = 5;
      for (let i = -w; i < w * 2; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + w, w); c.stroke(); c.beginPath(); c.moveTo(i + w, 0); c.lineTo(i, w); c.stroke(); }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const meshMat = (rx) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx / 1.2, h / 1.2);
      return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }); };
    const span = (x0, x1, lean = 0) => { const w = x1 - x0; if (w <= 0.05) return; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h - 0.2), meshMat(w)); p.castShadow = true;
      put(g, p, (x0 + x1) / 2, (h - 0.2) / 2 + 0.1, 0).rotation.x = lean; };
    if (torn == null) span(-len / 2, len / 2);
    else { span(-len / 2, torn - 1.2); span(torn + 1.4, len / 2); span(torn - 1.2, torn + 1.4, 0.0); g.children[g.children.length - 1].scale.y = 0.45; g.children[g.children.length - 1].position.y = h * 0.78; }
    return g;
  },
  // A bare dead tree: a leaning trunk and a few thin forked branches.
  deadTree({ scale = 1, color = '#4a3e34', seed = 1 } = {}) {
    const g = G(), m = plastic(color, { roughness: 0.85, clearcoat: 0.05 });
    let s = seed * 9301 + 49297; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const trunk = put(g, cyl(0.3, 0.55, 6.5, m, 10), 0, 3.25, 0); trunk.rotation.z = (r() - 0.5) * 0.16;
    for (let i = 0; i < 5; i++) {
      const len = 1.6 + r() * 2.0, a = r() * Math.PI * 2, tilt = 0.6 + r() * 0.5, y = 3.6 + i * 0.6;
      const b = new THREE.Group(); b.position.set(0, y, 0); b.rotation.set(0, a, tilt); g.add(b);
      put(b, cyl(0.06, 0.16, len, m, 6), 0, len / 2, 0);
      const tw = cyl(0.03, 0.07, len * 0.5, m, 5); put(b, tw, 0, len * 0.8, 0).rotation.z = -0.7;
    }
    g.scale.setScalar(scale); return g;
  },
  // A low pile of broken rounded slabs (never a cube grid): a mound of n chunks.
  rubble({ scale = 1, color = '#8a8478', seed = 1, n = 8, r = 2.2 } = {}) {
    const g = G();
    let s = seed * 7919 + 17; const rn = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const tones = [color, '#6e6a62', '#a39d90', '#5e5a54'];
    for (let i = 0; i < n; i++) {
      const w = 0.8 + rn() * 1.8, h = 0.25 + rn() * 0.7, d = 0.6 + rn() * 1.4, a = rn() * Math.PI * 2, rr = rn() * r * (i < 3 ? 0.4 : 1);
      const chunk = rbox(w, h, d, plastic(tones[i % tones.length], { roughness: 0.9, clearcoat: 0.03 }), Math.min(h, 0.18));
      put(g, chunk, Math.cos(a) * rr, h / 2 + (i < 3 ? 0.25 : 0), Math.sin(a) * rr).rotation.set((rn() - 0.5) * 0.6, rn() * 3, (rn() - 0.5) * 0.5);
    }
    const rod = cyl(0.04, 0.04, 2.2, metal('#6a4a36', { roughness: 0.7 }), 6); put(g, rod, 0.3, 0.9, -0.2).rotation.set(0.5, 0, 0.9); // a bent bar sticking out
    g.scale.setScalar(scale); return g;
  },
  // A rusted drum with a fire in it (static flames; the light flickers in the rig). on: false = cold ashes.
  fireBarrel({ on = true, color = '#5e3a26' } = {}) {
    const g = G(), rust = plastic(color, { roughness: 0.8, clearcoat: 0.05 });
    put(g, rcyl(0.8, 2.6, rust, 0.08, 20), 0, 1.3, 0);
    for (const y of [0.6, 1.9]) put(g, rcyl(0.84, 0.14, plastic('#4a2e20', { roughness: 0.8 }), 0.04, 20), 0, y, 0);
    const mats = [];
    if (on) {
      const ember = glow('#ff7a2a', 3.2); mats.push(ember); put(g, cyl(0.72, 0.72, 0.1, ember, 20), 0, 2.58, 0);
      [[0, 0.95, 0, '#ffb040', 4], [0.28, 0.65, 0.12, '#ff7a24', 3.5], [-0.26, 0.7, -0.1, '#ff8a2a', 3.5]].forEach(([x, hh, z, c, k], i) => {
        const fm = glow(c, k); fm.transparent = true; fm.opacity = 0.92; mats.push(fm);
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.32 - i * 0.05, hh, 8), fm); put(g, f, x, 2.6 + hh / 2, z);
      });
    } else put(g, cyl(0.72, 0.72, 0.1, matte('#2a2622', 0.9)), 0, 2.4, 0);
    g.userData.glow = mats; g.userData.light = [0, 3.4, 0]; return g;
  },
  // A burned-out car shell: matte rust, empty dark windows, flat tyres, sitting low.
  wreck({ color = '#6a4632' } = {}) {
    const g = G(), body = plastic(color, { roughness: 0.85, clearcoat: 0.05 }), dark = matte('#141210', 0.95);
    put(g, rbox(4.4, 1.5, 9.0, body, 0.45), 0, 1.15, 0); put(g, rbox(4.0, 1.4, 5.0, body, 0.4), 0, 2.45, -0.4);
    put(g, rbox(4.06, 0.95, 4.6, dark, 0.28), 0, 2.55, -0.4);
    put(g, rbox(3.2, 0.12, 2.2, matte('#3a2a20', 0.9), 0.05), 0, 1.92, 3.0).rotation.x = -0.25; // the hood sprung open
    for (const [x, z] of [[-2.1, -3], [2.1, -3], [-2.1, 3], [2.1, 3]]) { const w = rcyl(0.8, 0.6, plastic('#1c1a18', { roughness: 0.9 }), 0.15, 24); w.rotation.z = Math.PI / 2; w.scale.set(1, 1, 0.8); put(g, w, x, 0.55, z); }
    return g;
  },
  lampRing({ r = 5, n = 10, on = true, color = '#ffc27a', post = '#3a3f46', gap = null } = {}) {
    // a safe zone: a ring of short lamp posts joined by a sagging cable. Posts reach 0.4 below the origin so they
    // stand on uneven ground; caps glow when on (userData.glow), pale otherwise. gap: a post index left out (an exit).
    const g = G(), pm = plastic(post, { roughness: 0.45 }), cm = matte('#1e2024', 0.7);
    const capM = on ? glow(color, 3.2) : plastic('#7e786c', { roughness: 0.35 }); // off: a dull frosted grey
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r;
      pts.push([x, z]);
      if (i === gap) continue;
      put(g, rcyl(0.16, 2.6, pm, 0.05, 12), x, 0.9, z);
      put(g, rcyl(0.3, 0.32, capM, 0.08, 16), x, 2.36, z);
      put(g, rcyl(0.36, 0.08, pm, 0.03, 16), x, 2.56, z);
    }
    for (let i = 0; i < n; i++) { // the cable from post i to post i+1 (none across the gap)
      const j = (i + 1) % n; if (i === gap || j === gap) continue;
      const [x0, z0] = pts[i], [x1, z1] = pts[j];
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 1.7, z0), new THREE.Vector3((x0 + x1) / 2, 1.2, (z0 + z1) / 2), new THREE.Vector3(x1, 1.7, z1));
      g.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.045, 6), cm)));
    }
    g.userData.glow = on ? [capM] : []; g.userData.light = [0, 4.5, 0]; return g;
  },
  // ---- race-course dressing (a televised race through ruins): all blank, no marks, numbers or text ----
  checkPost({ taps = 10, lit = 10, on = true, color = '#7dffb0', body = '#8a857c' } = {}) {
    // a concrete pylon with a column of tap lights (lit of taps glow, the rest are dead) and a round tap pad at hand
    // height; a runner taps a band on the pad. The lights go dark from the top down as runners tap.
    const g = G(), bm = matte(body, 0.9), dead = plastic('#3a3c3a', { roughness: 0.35, clearcoat: 0.6 });
    put(g, shadowed(rbox(1.5, 5.0, 1.1, bm, 0.12)), 0, 2.1, 0);
    put(g, shadowed(rbox(1.9, 0.4, 1.5, bm, 0.1)), 0, 4.75, 0);
    put(g, rbox(1.9, 0.5, 1.5, matte('#6e6961', 0.92), 0.1), 0, -0.15, 0);
    const litM = on ? glow(color, 3.0) : dead, mats = [];
    const n = Math.max(1, taps), top = 4.25, bot = 2.95, step = (top - bot) / Math.max(1, n - 1);
    for (let i = 0; i < n; i++) { const on_i = on && i < lit; const m = put(g, rbox(0.5, Math.min(0.1, step * 0.7), 0.08, on_i ? litM : dead, 0.02), 0, bot + i * step, 0.56); if (on_i) mats.push(m.material); }
    const pad = put(g, rcyl(0.36, 0.1, on ? glow(color, 2.2) : dead, 0.03, 24), 0, 2.15, 0.6); pad.rotation.x = Math.PI / 2;
    if (on) mats.push(pad.material);
    g.userData.glow = mats.length ? [...new Set(mats)] : []; g.userData.light = [0, 3.4, 1.6]; g.userData.hand = [0, 2.15, 0.7];
    return g;
  },
  startGate({ w = 14, h = 9, open = 0, lamps = 3, lit = 0, color = '#ffcf7a', wall = '#77726a' } = {}) {
    // a gate in a wall: two pillars and a lintel, a slatted shutter that rolls up (open 0..1), and a row of round
    // countdown lamps on the lintel (lit of lamps glow)
    const g = G(), wm = matte(wall, 0.92), sm = metal('#5c5f62', { roughness: 0.55 });
    put(g, shadowed(rbox(2.4, h + 1.6, 2.6, wm, 0.2)), -w / 2 - 1.2, (h + 1.6) / 2, 0);
    put(g, shadowed(rbox(2.4, h + 1.6, 2.6, wm, 0.2)), w / 2 + 1.2, (h + 1.6) / 2, 0);
    put(g, shadowed(rbox(w + 4.8, 2.2, 2.8, wm, 0.2)), 0, h + 1.1, 0);
    const shut = G(), sh = h * (1 - Math.min(1, Math.max(0, open)));
    for (let y = 0.35; y < sh; y += 0.7) put(shut, shadowed(rbox(w, 0.62, 0.3, sm, 0.05)), 0, y, 0);
    put(g, shut, 0, h - sh, -0.4);
    const litM = glow(color, 3.2), off = plastic('#2a2826', { roughness: 0.3, clearcoat: 0.8 });
    for (let i = 0; i < lamps; i++) { const x = (i - (lamps - 1) / 2) * 2.2; const l = put(g, rcyl(0.55, 0.25, i < lit ? litM : off, 0.06, 24), x, h + 1.1, 1.45); l.rotation.x = Math.PI / 2; }
    g.userData.glow = lit > 0 ? [litM] : []; g.userData.light = [0, h + 1.1, 2.5];
    return g;
  },
  floodTower({ h = 16, on = true, color = '#f4f0e0', steel = '#4a4e54' } = {}) {
    // a tall steel mast with braces and a bank of six lamps facing +z, tipped down toward the course
    const g = G(), m = metal(steel, { roughness: 0.5 });
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const leg = put(g, cyl(0.09, 0.12, h, m, 8), x * 0.8, h / 2, z * 0.8); leg.rotation.z = -x * 0.02; leg.rotation.x = z * 0.02; }
    for (let y = 2; y < h - 1; y += 2.5) { put(g, rbox(1.2, 0.08, 0.08, m, 0.02), 0, y, 0.48); put(g, rbox(1.2, 0.08, 0.08, m, 0.02), 0, y, -0.48); put(g, rbox(0.08, 0.08, 1.2, m, 0.02), 0.48, y, 0); put(g, rbox(0.08, 0.08, 1.2, m, 0.02), -0.48, y, 0); }
    const head = G(); put(head, rbox(3.6, 2.4, 0.5, m, 0.08), 0, 0, 0);
    const lm = on ? glow(color, 4.5) : plastic('#c8c6be', { roughness: 0.3 });
    for (let i = 0; i < 6; i++) { const l = put(head, rcyl(0.5, 0.3, lm, 0.06, 20), -1.15 + (i % 3) * 1.15, i < 3 ? 0.55 : -0.55, 0.3); l.rotation.x = Math.PI / 2; }
    put(g, head, 0, h + 1.0, 0.4); head.rotation.x = 0.35;
    g.userData.glow = on ? [lm] : []; g.userData.light = [0, h + 0.8, 1.6];
    return g;
  },
  camDrone({ color = '#2c2f35', tally = true } = {}) {
    // a small hovering camera drone: a body, four rotor rings, a dark round lens at the front and a small red tally
    // light (on = it is broadcasting). Place it in the air with the prop's y.
    const g = G(), bm = plastic(color, { roughness: 0.35, clearcoat: 0.7 }), rm = plastic('#5a5e66', { roughness: 0.4 });
    put(g, rbox(0.9, 0.34, 0.9, bm, 0.12), 0, 0, 0);
    for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) {
      const arm = put(g, rbox(0.12, 0.08, 0.9, bm, 0.03), x * 0.55, 0.05, z * 0.55); arm.rotation.y = Math.atan2(x, z);
      put(g, cyl(0.42, 0.42, 0.05, rm, 20, true), x, 0.14, z);
      put(g, cyl(0.06, 0.06, 0.12, rm, 8), x, 0.1, z);
    }
    const lens = put(g, sphere(0.2, plastic('#07090c', { roughness: 0.05, clearcoat: 1 })), 0, -0.08, 0.46); lens.scale.set(1, 1, 0.6);
    const tl = tally ? glow('#ff3a2a', 4) : plastic('#4a1a16', { roughness: 0.4 });
    put(g, sphere(0.07, tl, 12, 8), 0.3, 0.2, 0.36);
    g.userData.glow = tally ? [tl] : []; g.userData.dynamic = true;
    return g;
  },
  courseLine({ len = 40, w = 0.35, color = '#e6e2d6' } = {}) {
    // the painted edge of the course: a long flat chalk-white strip along x, worn in a few places
    const g = G(), m = matte(color, 0.85);
    let x = -len / 2;
    while (x < len / 2) { const seg = Math.min(len / 2 - x, 3 + ((x * 7.3) % 1 + 1) % 1 * 5); const s = put(g, plane(seg, w, m), x + seg / 2, 0.02, 0); s.rotation.x = -Math.PI / 2; s.receiveShadow = true; x += seg + 0.25; }
    return g;
  },
  bellTower({ h = 42, color = '#7a756c', bell = '#a07a3a' } = {}) {
    // the far landmark: a tall square concrete tower with an open belfry (four corner posts, a roof slab) and a big
    // bell hanging in it. The bell rings once.
    const g = G(), m = matte(color, 0.92);
    put(g, rbox(7, h, 7, m, 0.3), 0, h / 2, 0);
    for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(g, rbox(1.2, 7, 1.2, m, 0.15), x, h + 3.5, z);
    put(g, rbox(8.4, 1.2, 8.4, m, 0.2), 0, h + 7.6, 0);
    put(g, rbox(5.2, 3.0, 5.2, m, 0.3), 0, h + 9.6, 0);
    const prof = [[0.05, 0], [2.0, 0], [2.1, 0.25], [1.6, 0.9], [1.25, 2.4], [1.1, 3.6], [0.6, 4.1], [0.05, 4.2]].map(([x, y]) => new THREE.Vector2(x, y));
    const b = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), metal(bell, { roughness: 0.35 })); put(g, b, 0, h + 1.6, 0);
    return g;
  },
  bigScreen({ w = 16, h = 9, lift = 6, on = true, color = '#a9c2d8', k = 1.3, frame = '#2e3136' } = {}) {
    // a big blank broadcast screen on two legs (lift = leg height): the city watches the race on it (never text or a
    // picture with text)
    const g = G(), fm = plastic(frame, { roughness: 0.45 });
    put(g, shadowed(rbox(w + 0.8, h + 0.8, 0.6, fm, 0.15)), 0, h / 2 + lift, 0);
    for (const x of [-w / 3, w / 3]) put(g, shadowed(rbox(0.6, lift + 0.2, 0.6, fm, 0.1)), x, lift / 2, -0.2);
    const scr = screenMesh(w, h, on, color, k); put(g, scr, 0, h / 2 + lift, 0.31);
    g.userData.glow = on ? [scr.material] : []; g.userData.light = [0, h / 2 + lift, 3];
    return g;
  },
  radio({ on = true, color = '#4a4f3a' } = {}) { // a chunky handheld radio: a body, a grille, one dial light, an antenna
    const g = G(), body = plastic(color, { roughness: 0.55 }), dark = matte('#1a1b1d', 0.8);
    put(g, rbox(0.42, 0.66, 0.2, body, 0.07), 0, 0, 0);
    put(g, rbox(0.32, 0.26, 0.04, dark, 0.03), 0, -0.1, 0.1);
    const dial = put(g, rcyl(0.05, 0.04, on ? glow('#ffb24a', 2.4) : plastic('#5a4a30'), 0.01, 12), 0.1, 0.18, 0.1); dial.rotation.x = Math.PI / 2;
    put(g, cyl(0.03, 0.025, 0.55, dark, 8), -0.12, 0.6, 0);
    g.userData.glow = on ? [dial.material] : []; g.userData.hand = [0, -0.22, 0]; return g;
  },
  sock({ color = '#a8483c', cuff = '#d6cfbf', size = 1.6 } = {}) { // one soft toy sock held by its cuff so it dangles (a dry-joke prop); blank knit
    const g = G(), knit = fabric(color), rib = fabric(cuff), k = size;
    put(g, rcyl(0.13 * k, 0.12 * k, rib, 0.04 * k, 16), 0, 0.5 * k, 0);           // the ribbed cuff (top)
    put(g, rcyl(0.12 * k, 0.36 * k, knit, 0.05 * k, 16), 0, 0.27 * k, 0);         // the leg
    put(g, rbox(0.23 * k, 0.2 * k, 0.36 * k, knit, 0.09 * k), 0, 0.06 * k, 0.09 * k); // the foot, toe pointing forward
    g.userData.hand = [0, 0.52 * k, 0]; return g;
  },
  ...VILLAGE,                                    // the toy medieval village and the hatching props (props-village.js)
  ...TOWER,                                      // the Great Tower, its flagpoles, chutes, round door, beacon and traps (props-tower.js)
  ...SCIFI,                                      // the storybook-night sky moons and the hand lantern (props-scifi.js)
  ...IMPACT,                                     // the impact story: new star, meteor, birds, observatory, mountain, river, bridge, cart (props-impact.js)
};

/** Build a prop by kind (unknown kinds throw with the list). */
export function makeProp(kind, params = {}) {
  const make = PROPS[kind];
  if (!make) throw new Error(`unknown prop "${kind}" (known: ${Object.keys(PROPS).join(' ')})`);
  const g = make(params);
  g.name = `PROP_${kind}`;
  return g;
}
