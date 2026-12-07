// Shared materials and geometry for the toy look (browser module, used by figures/, sets/, lights/).
//   import { M, plastic, matte, fabric, rbox, cyl, sphere, roundedCylinderGeometry, canvasTexture } from '../render/materials.js';
// Call setMaterialConfig(cfg) once per page (runtime.js does) so every material reads the B3/B5 numbers from cfg.
// Materials are cached by their settings, so equal-looking parts share one material (fewer programs, mergeable sets).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

let CFG = null;
const cache = new Map();
export function setMaterialConfig(cfg) { CFG = cfg; cache.clear(); }
const fig = () => CFG?.figure?.material ?? {};
const mid = (v, d) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v ?? d);

export const col = (c) => (c instanceof THREE.Color ? c : new THREE.Color(c ?? '#888888'));

function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

/** Glossy body plastic (B3: roughness 0.36, clearcoat 0.7, clearcoat roughness 0.22 from cfg.figure.material.body). */
export function plastic(c, o = {}) {
  const b = fig().body ?? {};
  const p = { roughness: o.roughness ?? b.roughness ?? 0.36, clearcoat: o.clearcoat ?? b.clearcoat ?? 0.7,
    clearcoatRoughness: o.clearcoatRoughness ?? b.clearcoatRoughness ?? 0.22, metalness: o.metalness ?? 0 };
  const key = `p|${col(c).getHexString()}|${JSON.stringify(p)}|${o.emissive ?? ''}|${o.side ?? ''}`;
  return cached(key, () => new THREE.MeshPhysicalMaterial({ color: col(c), ...p,
    ...(o.emissive ? { emissive: col(o.emissive), emissiveIntensity: o.emissiveIntensity ?? 1 } : {}), ...(o.side ? { side: o.side } : {}) }));
}
/** Molded hair: body plastic with cfg.figure.material.hair.roughness. */
export const hairMat = (c) => plastic(c, { roughness: fig().hair?.roughness ?? 0.3 });
/** Knit / fabric (B3: roughness 0.55-0.75, clearcoat 0.1-0.2; the middle of each range). */
export function fabric(c, o = {}) {
  const f = fig().fabric ?? {};
  return plastic(c, { roughness: o.roughness ?? mid(f.roughness, 0.65), clearcoat: o.clearcoat ?? mid(f.clearcoat, 0.15), clearcoatRoughness: 0.5 });
}
/** Matte (walls, the threat's putty skin). */
export function matte(c, roughness, o = {}) {
  const r = roughness ?? fig().matte?.roughness ?? 0.9;
  const key = `m|${col(c).getHexString()}|${r}|${o.side ?? ''}|${o.envMapIntensity ?? ''}`;
  return cached(key, () => new THREE.MeshStandardMaterial({ color: col(c), roughness: r, metalness: 0, ...(o.side ? { side: o.side } : {}),
    ...(o.envMapIntensity !== undefined ? { envMapIntensity: o.envMapIntensity } : {}) }));
}
/** Metal hardware (B5 brass by default: cfg.set.metal). */
export function metal(c, o = {}) {
  const m = CFG?.set?.metal ?? {};
  const color = c ?? m.color ?? '#c29a45';
  const key = `x|${col(color).getHexString()}|${o.roughness ?? ''}`;
  return cached(key, () => new THREE.MeshPhysicalMaterial({ color: col(color), metalness: m.metalness ?? 0.95,
    roughness: o.roughness ?? m.roughness ?? 0.28, clearcoat: 0.3, envMapIntensity: mid(m.envIntensity, 2.5) }));
}
/** A light-emitting surface (lamp shades, screens, windows at night). Not cached: rigs animate the intensity. */
export function glow(c, intensity = 2.5) {
  return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col(c), emissiveIntensity: intensity, roughness: 0.6 });
}
/** Semi-gloss floor (B5: roughness 0.35, env intensity 0.5-0.6). */
export function floorMat(c, map = null) {
  const f = CFG?.set?.floor ?? {};
  return new THREE.MeshStandardMaterial({ color: col(c), map, roughness: f.roughness ?? 0.35, envMapIntensity: mid(f.envIntensity, 0.55) });
}
export const wallMat = (c) => matte(c, CFG?.set?.wall?.roughness ?? 0.92);

export function shadowed(m, cast = true, receive = true) { m.castShadow = cast; m.receiveShadow = receive; return m; }

const geoCache = new Map();
function geo(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }

/** A rounded box (B3 rounding: RoundedBoxGeometry with 3 segments). Geometry is shared between equal boxes. */
export function rbox(w, h, d, mat, r = 0.08, seg) {
  const s = seg ?? CFG?.figure?.round?.segments ?? 3;
  const rr = Math.max(0.001, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  const g = geo(`rb|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${rr.toFixed(3)}|${s}`, () => new RoundedBoxGeometry(w, h, d, s, rr));
  return shadowed(new THREE.Mesh(g, mat));
}
export function box(w, h, d, mat) {
  return shadowed(new THREE.Mesh(geo(`b|${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d)), mat));
}
export function cyl(rTop, rBot, h, mat, seg = 24, open = false) {
  return shadowed(new THREE.Mesh(geo(`c|${rTop}|${rBot}|${h}|${seg}|${open}`, () => new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open)), mat));
}
export function sphere(r, mat, ws = 20, hs = 14) {
  return shadowed(new THREE.Mesh(geo(`s|${r}|${ws}|${hs}`, () => new THREE.SphereGeometry(r, ws, hs)), mat));
}
export function plane(w, h, mat) {
  const m = new THREE.Mesh(geo(`pl|${w}|${h}`, () => new THREE.PlaneGeometry(w, h)), mat);
  m.receiveShadow = true;
  return m;
}

/** A cylinder with softly rounded top and bottom edges (the toy head). */
export function roundedCylinderGeometry(radius, height, bevel = 0.12, radial = 48) {
  return geo(`rc|${radius}|${height}|${bevel}|${radial}`, () => {
    const pts = [new THREE.Vector2(0, -height / 2)];
    const seg = 8;
    for (let i = 0; i <= seg; i++) {
      const a = -Math.PI / 2 + (i / seg) * (Math.PI / 2);
      pts.push(new THREE.Vector2(radius - bevel + Math.cos(a) * bevel, -height / 2 + bevel + Math.sin(a) * bevel));
    }
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * (Math.PI / 2);
      pts.push(new THREE.Vector2(radius - bevel + Math.cos(a) * bevel, height / 2 - bevel + Math.sin(a) * bevel));
    }
    pts.push(new THREE.Vector2(0, height / 2));
    return new THREE.LatheGeometry(pts, radial);
  });
}
export function rcyl(radius, height, mat, bevel = 0.1, radial = 32) {
  return shadowed(new THREE.Mesh(roundedCylinderGeometry(radius, height, Math.min(bevel, height / 2 - 1e-3, radius - 1e-3), radial), mat));
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Plank floor texture (blank: no text, just boards). */
export function planksTexture(base = [96, 62, 36], rep = [4, 4], planks = 8) {
  const t = canvasTexture(512, 512, (g, w, h) => {
    for (let i = 0; i < planks; i++) {
      const v = (i * 37) % 22;
      g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.7},${base[2] + v * 0.4})`;
      g.fillRect(0, (i * h) / planks, w, h / planks);
      for (let k = 0; k < 24; k++) {
        const y = (i * h) / planks + ((k * 53) % (h / planks));
        g.strokeStyle = `rgba(30,15,5,${0.04 + ((k * 7) % 10) / 160})`;
        g.lineWidth = 1 + (k % 2);
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 2, w * 0.6, y - 2, w, y + 1); g.stroke();
      }
      g.fillStyle = 'rgba(10,5,2,0.6)';
      g.fillRect(0, ((i + 1) * h) / planks - 2, w, 2);
      g.fillRect((i * 311) % w, (i * h) / planks, 2, h / planks);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  return t;
}
/** Square tiles (school, store, kitchen floors). */
export function tilesTexture(a = '#d8d4ca', b = '#c9c4b8', n = 4, rep = [6, 6], grout = 'rgba(0,0,0,0.18)') {
  const t = canvasTexture(256, 256, (g, w, h) => {
    const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
    g.strokeStyle = grout; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  return t;
}

/** mulberry32: the engine's one small PRNG (deterministic dressing, grain seeds). */
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}
