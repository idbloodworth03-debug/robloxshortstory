// Printed face decals (B4): flat 2D faces painted on a 1024x512 canvas, drawn from a character's `face:` params.
//   REGISTRY[name](face) -> the face params for that expression (default blink happy sad angry scared deadpan shocked)
//   makeFace(spec.face, spec.decals, cfg) -> { mesh, set(name), name, materials }   (the band mesh goes on the head)
// An expression is a whole-decal swap on one frame (set(name) swaps the material): never a morph. A character may lock
// its set (`decals: [default]`): asking for anything else shows `default`. Positions are fractions of the canvas
// (x of the width, y of the height from the top); every default comes from cfg.face.
import * as THREE from 'three';
import { canvasTexture } from '../render/materials.js';

const mid = (v) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v);

/** The full face params: cfg.face defaults <- the character's face block. */
export function faceParams(face = {}, cfg = {}) {
  const F = cfg.face ?? {};
  const e = F.eye ?? {}, m = F.mouth ?? {}, cl = F.catchlight ?? {};
  const size = face.eyes?.size ?? 1;
  return {
    ink: face.ink ?? F.ink ?? '#111111',
    eyes: { shape: 'oval', catchlight: true, ...face.eyes, rx: (face.eyes?.rx ?? e.rx ?? 0.03) * size, ry: (face.eyes?.ry ?? e.ry ?? 0.11) * size,
      dx: face.eyes?.spacing ?? face.eyes?.dx ?? mid(e.dx ?? 0.0875), y: face.eyes?.y ?? mid(e.y ?? 0.445), mode: 'open' },
    catch: { rx: cl.rx ?? 0.01, ry: cl.ry ?? 0.03, dx: cl.dx ?? -0.008, dy: cl.dy ?? -0.045 },
    brows: { style: 'flat', gap: 0.2, len: 0.085, thickness: 0.028, tilt: 0.03, lift: 0, ...face.brows },
    mouth: { style: 'line', ...face.mouth, w: face.mouth?.width ?? face.mouth?.w ?? m.w ?? 0.07, y: face.mouth?.y ?? m.y ?? 0.74, stroke: face.mouth?.stroke ?? m.stroke ?? 0.03 },
    extras: face.extras ?? [],
    colors: { blush: '#e88f8f', freckles: '#7a4a30', tongue: '#e0505a', mouth: '#1a0d0d', ...face.colors },
  };
}

const eyesWith = (f, o) => ({ ...f, eyes: { ...f.eyes, ...o } });
const browsWith = (f, o) => ({ ...f, brows: { ...f.brows, ...o } });
const mouthWith = (f, o) => ({ ...f, mouth: { ...f.mouth, ...o } });

export const REGISTRY = {
  default: (f) => f,
  blink: (f) => eyesWith(f, { mode: 'closed' }),
  happy: (f) => mouthWith(browsWith(eyesWith(f, { mode: f.eyes.shape === 'half' ? 'open' : 'smile' }), { style: 'flat', lift: 0.03 }),
    { style: f.mouth.style === 'big-grin' ? 'big-grin' : 'grin' }),
  sad: (f) => mouthWith(browsWith(eyesWith(f, { ry: f.eyes.ry * 0.82, shape: f.eyes.shape === 'half' ? 'oval' : f.eyes.shape }), { style: 'worried', tilt: 0.045 }),
    { style: 'frown' }),
  angry: (f) => mouthWith(browsWith(eyesWith(f, { mode: 'glare', shape: 'oval' }), { style: 'angry', tilt: 0.04, thickness: f.brows.thickness * 1.25 }),
    { style: 'frown', w: f.mouth.w * 0.8 }),
  scared: (f) => mouthWith(browsWith(eyesWith(f, { rx: f.eyes.rx * 1.2, ry: f.eyes.ry * 1.18, shape: 'oval' }), { style: 'worried', lift: 0.05, tilt: 0.035 }),
    { style: 'o' }),
  deadpan: (f) => mouthWith(browsWith(eyesWith(f, { mode: 'lidded', shape: 'oval' }), { style: 'flat', lift: -0.01 }), { style: 'line' }),
  shocked: (f) => mouthWith(browsWith(eyesWith(f, { rx: f.eyes.rx * 1.35, ry: f.eyes.ry * 1.05, shape: 'oval' }), { style: 'flat', lift: 0.08 }),
    { style: 'open' }),
};
export const NAMES = Object.keys(REGISTRY);

function ellipse(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2); g.fill(); }

/** Paint one expression of a face (params from faceParams) on a 2D canvas context. */
export function drawFace(g, w, h, f) {
  const ink = f.ink, E = f.eyes;
  g.clearRect(0, 0, w, h);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const ey = E.y * h, rx = E.rx * w, ry = E.ry * h;
  // extras under the features
  if (f.extras.includes('blush')) for (const s of [-1, 1]) ellipse(g, w / 2 + s * (E.dx + 0.035) * w, ey + ry * 1.25, w * 0.03, h * 0.045, f.colors.blush + '99');
  if (f.extras.includes('freckles')) for (const s of [-1, 1]) for (const [ox, oy] of [[0.01, 0.0], [0.03, 0.025], [0.045, -0.01], [0.025, -0.03]])
    ellipse(g, w / 2 + s * (E.dx + ox) * w, ey + ry * 1.3 + oy * h, w * 0.004, h * 0.008, f.colors.freckles);
  for (const s of [-1, 1]) {
    const x = w / 2 + s * E.dx * w;
    // eyes
    if (E.mode === 'closed') {
      g.strokeStyle = ink; g.lineWidth = h * 0.03;
      g.beginPath(); g.moveTo(x - rx * 1.25, ey + ry * 0.15); g.lineTo(x + rx * 1.25, ey + ry * 0.15); g.stroke();
    } else if (E.mode === 'smile') { // happy: the eye with its lower part pushed up by the cheek
      g.save(); g.beginPath(); g.rect(0, 0, w, h); g.ellipse(x, ey + ry * 0.95, rx * 1.6, ry * 0.75, 0, 0, Math.PI * 2); g.clip('evenodd');
      ellipse(g, x, ey, rx, ry, ink); g.restore();
    } else if (E.shape === 'half' && E.mode === 'open') { // half-lidded happy eyes: the lower half and a lid line
      g.fillStyle = ink; g.beginPath(); g.ellipse(x, ey, rx * 1.07, ry * 0.73, 0, Math.PI, 0, true); g.closePath(); g.fill();
      g.strokeStyle = ink; g.lineWidth = h * 0.03; g.beginPath(); g.moveTo(x - rx * 1.33, ey); g.lineTo(x + rx * 1.33, ey); g.stroke();
    } else if (E.mode === 'lidded' || E.mode === 'glare') { // deadpan: top cut flat; glare: cut on a slant toward the nose
      // a lid line through the eye: flat for deadpan, slanted (inner end lower) for glare
      g.save();
      const yIn = ey - ry * 0.05 + (E.mode === 'glare' ? ry * 0.35 : 0), yOut = ey - ry * 0.05 - (E.mode === 'glare' ? ry * 0.15 : 0);
      const xi = x - s * rx * 1.6, xo = x + s * rx * 1.6;
      g.beginPath(); g.moveTo(xi, yIn); g.lineTo(xo, yOut); g.lineTo(xo, h); g.lineTo(xi, h); g.closePath(); g.clip();
      ellipse(g, x, ey, rx, ry, ink); g.restore();
      g.strokeStyle = ink; g.lineWidth = h * 0.028; g.beginPath(); g.moveTo(xi + s * rx * 0.25, yIn + (yOut - yIn) * 0.08); g.lineTo(xo - s * rx * 0.25, yOut - (yOut - yIn) * 0.08); g.stroke();
    } else if (E.shape === 'dot' || E.shape === 'round') {
      const r = E.shape === 'dot' ? Math.min(rx, ry * w / h) * 0.8 : rx * 1.15;
      ellipse(g, x, ey, r, r * (E.shape === 'round' ? 1.6 : 1), ink);
      if (E.catchlight) ellipse(g, x + f.catch.dx * w, ey + f.catch.dy * h * 0.6, f.catch.rx * w, f.catch.ry * h, '#ffffff');
    } else {
      ellipse(g, x, ey, rx, ry, ink);
      if (E.catchlight) ellipse(g, x + f.catch.dx * w * (rx / (0.03 * w) || 1), ey + f.catch.dy * h * (ry / (0.11 * h) || 1), f.catch.rx * w, f.catch.ry * h, '#ffffff');
    }
    if (f.extras.includes('lashes') && E.mode !== 'closed') {
      g.strokeStyle = ink; g.lineWidth = h * 0.014;
      for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(x + s * rx * (0.55 + k * 0.3), ey - ry * (0.85 - k * 0.25)); g.lineTo(x + s * rx * (1.15 + k * 0.3), ey - ry * (1.15 - k * 0.2)); g.stroke(); }
    }
    if (f.extras.includes('tired')) {
      g.strokeStyle = 'rgba(80,50,40,0.6)'; g.lineWidth = h * 0.015;
      g.beginPath(); g.arc(x, ey + ry * 1.33, w * 0.025, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    }
    // brows (canvas y runs down: a worried brow has the SMALLER y at its inner end, B4)
    const B = f.brows;
    if (B.style !== 'none') {
      const by = ey - (B.gap + B.lift) * h, L = (B.len / 2) * w, t = B.tilt * h;
      const xi = x - s * L, xo = x + s * L;
      let yi = by, yo = by;
      if (B.style === 'worried') { yi = by - t; yo = by + t * 0.6; }
      if (B.style === 'angry') { yi = by + t; yo = by - t * 0.6; }
      g.strokeStyle = ink; g.lineWidth = B.thickness * h;
      g.beginPath(); g.moveTo(xi, yi);
      if (B.style === 'arched') g.quadraticCurveTo(x, by - t * 1.5, xo, yo); else g.lineTo(xo, yo);
      g.stroke();
    }
  }
  // mouth
  const M = f.mouth, my = M.y * h, mw = M.w * w, lw = M.stroke * h;
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = lw;
  switch (M.style) {
    case 'line': g.beginPath(); g.moveTo(w / 2 - mw / 2, my); g.lineTo(w / 2 + mw / 2, my); g.stroke(); break;
    case 'smile': g.beginPath(); g.arc(w / 2, my - mw * 1.3, mw * 0.85, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); break;
    case 'frown': g.beginPath(); g.arc(w / 2, my + mw * 1.55, mw * 0.85, 1.22 * Math.PI, 1.78 * Math.PI); g.stroke(); break;
    case 'smirk': g.beginPath(); g.moveTo(w / 2 - mw / 2, my + h * 0.01); g.quadraticCurveTo(w / 2 + mw * 0.2, my + h * 0.015, w / 2 + mw * 0.6, my - h * 0.03); g.stroke(); break;
    case 'o': ellipse(g, w / 2, my + h * 0.02, w * 0.022, h * 0.05, ink); break;
    case 'open': ellipse(g, w / 2, my + h * 0.02, w * 0.045, h * 0.12, f.colors.mouth);
      ellipse(g, w / 2, my + h * 0.09, w * 0.028, h * 0.035, f.colors.tongue); break;
    case 'grin': case 'big-grin': { // a filled D grin: flat top, round bottom, a teeth strip
      const big = M.style === 'big-grin';
      const hw = big ? w * 0.13 : Math.max(mw, w * 0.075), top = big ? h * 0.6 : my - h * 0.07, bot = big ? h * 0.93 : my + h * 0.12;
      g.fillStyle = f.colors.mouth; g.beginPath(); g.moveTo(w / 2 - hw, top); g.lineTo(w / 2 + hw, top);
      g.quadraticCurveTo(w / 2 + hw * 0.92, bot, w / 2, bot); g.quadraticCurveTo(w / 2 - hw * 0.92, bot, w / 2 - hw, top); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(w / 2 - hw * 0.88, top, hw * 1.76, (bot - top) * 0.18);
      ellipse(g, w / 2, bot - (bot - top) * 0.2, hw * 0.46, (bot - top) * 0.15, f.colors.tongue);
      break;
    }
    default: g.beginPath(); g.moveTo(w / 2 - mw / 2, my); g.lineTo(w / 2 + mw / 2, my); g.stroke();
  }
}

/** The decal band for one character: every allowed expression pre-painted; set(name) swaps the whole decal. */
export function makeFace(face, allowed, cfg, { radius, height }) {
  const F = cfg.face ?? {};
  const [cw, ch] = F.canvas ?? [1024, 512];
  const base = faceParams(face, cfg);
  const names = (allowed?.length ? allowed : NAMES).filter((n) => REGISTRY[n]);
  if (!names.includes('default')) names.unshift('default');
  const mats = {};
  const body = cfg.figure?.material?.body ?? {};
  const make = (name) => {
    const tex = canvasTexture(cw, ch, (g, w, h) => drawFace(g, w, h, REGISTRY[name](base)));
    return new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      roughness: body.roughness ?? 0.36, clearcoat: body.clearcoat ?? 0.7, clearcoatRoughness: body.clearcoatRoughness ?? 0.22 });
  };
  for (const n of names) mats[n] = make(n);
  const theta = ((F.arcDeg ?? 171) * Math.PI) / 180;
  const geo = new THREE.CylinderGeometry(radius + (F.proud ?? 0.004), radius + (F.proud ?? 0.004), height * (F.heightFrac ?? 0.78), 48, 1, true, -theta / 2, theta);
  const mesh = new THREE.Mesh(geo, mats.default);
  mesh.name = 'FACE'; mesh.renderOrder = 2; mesh.receiveShadow = true;
  const api = {
    mesh, materials: mats, names, name: 'default',
    /** Swap to an expression (locked sets fall back to default). Returns the name actually shown. */
    set(name) {
      const n = mats[name] ? name : 'default';
      if (n !== api.name) { mesh.material = mats[n]; api.name = n; }
      return n;
    },
    /** B4 strong-underlight settings (phone below the face): no highlight whites out an eye. */
    underlight(on) {
      const u = F.underlight ?? {};
      for (const m of Object.values(mats)) {
        m.clearcoat = on ? u.clearcoat ?? 0 : body.clearcoat ?? 0.7; m.roughness = on ? u.roughness ?? 0.85 : body.roughness ?? 0.36;
        m.specularIntensity = on ? u.specular ?? 0.3 : 1;
      }
    },
  };
  return api;
}
