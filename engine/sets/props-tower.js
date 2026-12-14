// Tower props: the Great Tower (a climbing rite on a hill), its flagpoles, chutes and hay, the founders' statue, the
// two-wheel round door, the beacon, a door carving, tally notches, and the trap pieces used inside the tower kit
// (swinging log, plank bridge, handhold wall with ivy, rope ladder, quit rope, tipping floor, folding stairs, a chute
// mouth, a small door, a sunbeam), plus hand props (staff, horn) and a stool and a wooden bench.
// Merged into PROPS in props.js, so every kit and shot can place them by kind. Every prop stands on y 0 and faces +z.
// Everything is blank: no signs, letters, numbers, crests or logos (the "names" are unreadable paired scratches).
// pose(): greatTower { open, lit }, flagpole { raise }, roundDoor { open, turn }, beacon { lit }, swingLog { swing },
// plankBridge { gone }, handholdWall { ivy }, ropeLadder { up }, tipFloor { tip }, foldStairs { fold }, smallDoor { glow }.
import * as THREE from 'three';
import { plastic, matte, metal, glow, rbox, cyl, sphere, shadowed, canvasTexture, mulberry32 } from '../render/materials.js';
import { stoneTexture } from './props-village.js';

const G = () => new THREE.Group();
const put = (g, m, x = 0, y = 0, z = 0, ry = 0) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m; };
const D2R = Math.PI / 180;
const toy = (c, o = {}) => plastic(c, { roughness: o.roughness ?? 0.5, clearcoat: o.clearcoat ?? 0.35 });
const wood = (c = '#7a4b2a') => plastic(c, { roughness: 0.62, clearcoat: 0.15 });
const iron = (c = '#3c3a40') => metal(c, { roughness: 0.5 });
const rope = (c = '#c9a86a') => plastic(c, { roughness: 0.8, clearcoat: 0.05 });
const dark = () => matte('#1c1916', 0.95);
const MATS = new Map();
const cmat = (k, make) => { if (!MATS.has(k)) MATS.set(k, make()); return MATS.get(k); };
const shade = (c, k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;

/** Warm toy stone with a repeat (cached per colour and repeat). */
export function stoneMat(color = '#d6cdbd', rep = [6, 6], seed = 8, side) {
  return cmat(`tstone|${color}|${rep}|${seed}|${side ?? ''}`, () => {
    const t = stoneTexture(color, seed).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.85, clearcoat: 0.05, ...(side ? { side } : {}) });
  });
}
/** A rope segment between two points. */
function ropeBetween(a, b, r = 0.07, m = rope()) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const c = shadowed(cyl(r, r, len, m, 6)); c.position.copy(A).add(B).multiplyScalar(0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return c;
}
/** Fire: stacked glowing cones (scale with k); returns { g, mats }. */
function fire(r = 1, k = 1) {
  const g = G(), mats = [glow('#ff7a1a', 3.2), glow('#ffb43a', 3.6), glow('#fff0a0', 4)];
  const rr = mulberry32(5);
  for (let i = 0; i < 9; i++) { const lvl = i % 3, c = new THREE.Mesh(new THREE.ConeGeometry(r * (0.55 - lvl * 0.13), r * (1.9 - lvl * 0.4), 7), mats[lvl]);
    const a = rr() * Math.PI * 2, d = r * (lvl === 2 ? 0.1 : 0.42) * rr(); c.position.set(Math.cos(a) * d, r * (0.9 - lvl * 0.15), Math.sin(a) * d); c.rotation.y = rr() * 3; g.add(c); }
  g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.01;
  return { g, mats };
}
/** A cloud puff material (no fog: it sits high in the sky). */
const cloudMat = () => cmat('tcloud', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#c9dcf2', emissiveIntensity: 0.35, fog: false }));
/** The founders' emblem (Gran's carving, the top door): a round door with a mitten hand on each side, no claws.
 *  Flat relief facing +z, about 2.2 * size wide. */
function handEmblem(size, m) {
  const g = G();
  const dc = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.42, size * 0.42, 0.1, 28), m); dc.rotation.x = Math.PI / 2; put(g, dc, 0, 0, 0.04);
  const hand = new THREE.Shape(), hw = size * 0.22, hh = size * 0.42;
  hand.moveTo(-hw, -hh); hand.lineTo(hw, -hh); hand.lineTo(hw, hh * 0.55); hand.quadraticCurveTo(hw, hh, 0, hh); hand.quadraticCurveTo(-hw, hh, -hw, hh * 0.55); hand.closePath();
  const thumb = new THREE.Shape(); thumb.absellipse(0, 0, hw * 0.4, hw * 0.7, 0, Math.PI * 2);
  const depth = Math.max(0.06, size * 0.04);
  for (const s of [-1, 1]) {
    const hg = new THREE.Mesh(new THREE.ExtrudeGeometry(hand, { depth, bevelEnabled: false }), m); hg.position.set(s * size * 0.62, -size * 0.02, 0); hg.rotation.z = -s * 0.35; g.add(hg);
    const tg = new THREE.Mesh(new THREE.ExtrudeGeometry(thumb, { depth, bevelEnabled: false }), m); tg.position.set(s * size * 0.45, -size * 0.12, 0); tg.rotation.z = -s * 0.6; g.add(tg);
  }
  return g;
}
/** The sunbeam's fade: bright at the window end (v = 1), gone by the far end (v = 0). */
const beamFade = () => cmat('tbeamfade', () => canvasTexture(4, 128, (c, w, h) => {
  const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#b0b0b0'); gr.addColorStop(1, '#000000');
  c.fillStyle = gr; c.fillRect(0, 0, w, h); }));
/** A soft round additive glow (a sprite: always faces the camera, no hard edge). */
function glowSprite(color, size, k) {
  const tex = cmat('tglowtex', () => canvasTexture(128, 128, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h); }));
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sp.scale.set(size, size, 1); sp.castShadow = false; sp.receiveShadow = false; return sp;
}
/** A blocky stone kid for the statue (about 4.6 tall), one arm raised. Returns the group; arm = the raised arm side (1 = +x),
 *  lift = that arm's angle from hanging (radians; about 1.5 = straight out sideways). */
function stoneKid(m, arm = 1, hair = 'short', lift = 2.2) {
  const g = G();
  for (const s of [-1, 1]) put(g, rbox(0.62, 1.7, 0.72, m, 0.12), s * 0.36, 0.85, 0);
  put(g, rbox(1.6, 1.75, 0.95, m, 0.18), 0, 2.55, 0);
  put(g, shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.15, 20), m)), 0, 4.05, 0);
  if (hair === 'braids') for (const s of [-1, 1]) put(g, sphere(0.28, m, 12, 8), s * 0.62, 3.75, -0.05);
  else put(g, rbox(1.3, 0.35, 1.3, m, 0.15), 0, 4.62, -0.02);
  for (const s of [-1, 1]) {
    const sh = G(); sh.position.set(s * 1.0, 3.3, 0); g.add(sh);
    put(sh, rbox(0.46, 1.55, 0.5, m, 0.1), 0, -0.7, 0); put(sh, rbox(0.5, 0.5, 0.52, m, 0.14), 0, -1.55, 0);
    sh.rotation.z = s === arm ? s * lift : s * 0.08;
  }
  return g;
}

export const TOWER = {
  greatTower({ h = 110, r = 11, taper = 0.8, color = '#d6cdbd', open = 0, lit = 0, ledge = 0.56, clouds = 0.72, chutes = true, slits = 34 } = {}) {
    // the Great Tower: a tapering round stone tower with a great double door (+z), arrow slits spiralling up, stone
    // courses, a narrow outside ledge with a window high up (no rail), a crenellated top with the beacon, a collar of
    // cloud, and three wooden chutes down to hay piles (the fall-out)
    const g = G(), r1 = r * taper, rAt = (y) => r + (r1 - r) * (y / h), sm = stoneMat(color, [10, h / 6]), sd = stoneMat(shade(color, 0.86), [10, 1]);
    put(g, shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r1, r, h, 44), sm)), 0, h / 2, 0);
    put(g, shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.9, r + 1.4, 2.4, 44), sd)), 0, 1.2, 0);
    for (let y = 18; y < h - 6; y += 18) put(g, shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rAt(y) + 0.4, rAt(y) + 0.4, 0.8, 44), sd)), 0, y, 0);
    // the great door: a dark arch, a stone frame, two oak leaves that swing out (pose open)
    const dz = r + 0.05, DW = 7.4, DH = 11;
    put(g, rbox(DW + 0.2, DH, 1.2, dark(), 0.1), 0, DH / 2, dz - 0.5);
    put(g, new THREE.Mesh(new THREE.CircleGeometry(DW / 2 + 0.1, 24, 0, Math.PI), dark()), 0, DH, dz + 0.11);
    const arch = shadowed(new THREE.Mesh(new THREE.TorusGeometry(DW / 2 + 0.7, 0.75, 10, 28, Math.PI), sd)); put(g, arch, 0, DH, dz + 0.15);
    for (const s of [-1, 1]) put(g, rbox(1.4, DH, 1.6, sd, 0.15), s * (DW / 2 + 0.7), DH / 2, dz + 0.15);
    const leaves = [];
    for (const s of [-1, 1]) {
      const hinge = G(); hinge.position.set(s * DW / 2, 0, dz + 0.35); g.add(hinge);
      const lf = put(hinge, rbox(DW / 2, DH - 0.4, 0.5, wood('#6a4228'), 0.1), -s * DW / 4, (DH - 0.4) / 2 + 0.1, 0);
      for (const y of [-3, 0, 3]) put(lf, rbox(DW / 2 - 0.3, 0.35, 0.15, iron(), 0.04), 0, y, 0.3);
      put(lf, new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.09, 8, 16), iron()), -s * (DW / 4 - 0.6), 0, 0.4);
      leaves.push([hinge, s]);
    }
    put(g, rbox(DW + 4, 0.6, 3.2, sd, 0.12), 0, 0.3, dz + 1.8); // the doorstep
    // arrow slits spiralling up (dark) and a few bigger windows
    for (let k = 0; k < slits; k++) { const y = 14 + (k / slits) * (h - 22), a = k * 0.83 + 0.6, rr = rAt(y) + 0.02;
      const sl = put(g, rbox(0.9, 2.6, 0.5, dark(), 0.12), Math.sin(a) * rr, y, Math.cos(a) * rr, a); sl.castShadow = false; }
    // the outside ledge: a narrow stone ring on corbels, no rail, with a window onto it (front)
    const yL = ledge * h, rL = rAt(yL);
    // a thick slab of darker stone (it must read as solid ground from below and above), a rim band, deep corbels
    const sl = stoneMat(shade(color, 0.74), [12, 1]), rim = stoneMat(shade(color, 0.6), [14, 1]);
    put(g, shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rL + 1.9, rL + 1.9, 0.95, 48), sl)), 0, yL - 0.475, 0);
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(rL + 1.96, rL + 1.96, 0.4, 48, 1, true), rim), 0, yL - 0.25, 0);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; put(g, shadowed(rbox(0.9, 1.7, 1.9, sd, 0.12)), Math.sin(a) * (rL + 0.85), yL - 1.75, Math.cos(a) * (rL + 0.85), a); }
    put(g, rbox(2.8, 4.4, 1.0, dark(), 0.2), 0, yL + 2.2, rL - 0.1);
    // the top: a parapet with merlons and the beacon in the middle
    put(g, shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r1 + 0.7, r1 + 0.7, 1.6, 44), sd)), 0, h + 0.8, 0);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; put(g, rbox(1.8, 1.8, 1.0, sd, 0.14), Math.sin(a) * (r1 + 0.2), h + 2.5, Math.cos(a) * (r1 + 0.2), a); }
    const bc = TOWER.beacon({ lit, r: 2.4 }); put(g, bc, 0, h + 1.6, 0);
    g.userData.glow = bc.userData.glow; g.userData.light = [0, h + 1.6 + bc.userData.light[1], 0];
    // the cloud collar ("the top is lost in cloud")
    if (clouds) { const yc = clouds * h, rc = rAt(yc), rnd = mulberry32(11);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + rnd() * 0.3; if (i % 5 === 2) continue; const s = 3 + rnd() * 3.2;
        const c = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), cloudMat()); c.scale.set(s * 1.3, s * 0.7, s); c.position.set(Math.sin(a) * (rc + s * 0.6), yc + (rnd() - 0.5) * 4, Math.cos(a) * (rc + s * 0.6)); g.add(c); } }
    // the chutes: a dark mouth low in the wall, a wooden trough down to a hay pile
    const chuteEnds = [];
    if (chutes) for (const deg of [-62, 62, 150]) {
      const a = deg * D2R, ch = G(); ch.rotation.y = a; g.add(ch);
      const y0 = 6.5, run = 9, len = Math.hypot(run, y0 - 1.3), tilt = Math.atan2(y0 - 1.3, run);
      put(ch, rbox(2.8, 2.6, 0.8, dark(), 0.15), 0, y0 + 0.6, r - 0.2); put(ch, rbox(3.4, 0.5, 1.0, wood('#5a3b26'), 0.08), 0, y0 + 2.1, r);
      const tr = G(); tr.position.set(0, y0, r + 0.1); tr.rotation.x = tilt; ch.add(tr);
      put(tr, rbox(2.6, 0.25, len, wood('#8a5a34'), 0.06), 0, 0, len / 2);
      for (const s of [-1, 1]) put(tr, rbox(0.25, 0.9, len, wood('#6a4228'), 0.06), s * 1.3, 0.35, len / 2);
      for (const zz of [len * 0.35, len * 0.7]) { const ph = y0 - zz * Math.sin(tilt) - 0.2; put(ch, rbox(0.3, ph, 0.3, wood('#5a3b26'), 0.05), 0, ph / 2, r + 0.1 + zz * Math.cos(tilt)); }
      const hay = TOWER.hayPile({ r: 3.0, h: 1.9, seed: deg }); put(ch, hay, 0, 0, r + run + 2.2);
      const e = new THREE.Vector3(0, 0, r + run + 2.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); chuteEnds.push([e.x, 0, e.z]);
    }
    g.userData.pose = ({ open: o = open, lit: l } = {}) => { for (const [hg, sd2] of leaves) hg.rotation.y = sd2 * o * 105 * D2R; if (l !== undefined) bc.userData.pose({ lit: l }); };
    g.userData.pose({ open });
    Object.assign(g.userData, { door: [0, 0, dz + 3], ledge: [0, yL, rL + 1.0], ledgeY: yL, ledgeR: rL + 1.0, top: [0, h + 1.6, 0], chuteEnds, height: h, radius: r });
    return g;
  },
  flagpole({ h = 16, color = '#e8504a', raise = 0, mark = null, base = '#bdb4a6' } = {}) {
    // a tall climber's pole with a plain flag that rises (pose raise 0..1 = bottom..top); faint rings every tenth,
    // an optional gold ring at `mark` (a record height); a stone foot
    const g = G();
    put(g, rbox(1.2, 0.8, 1.2, stoneMat(base, [1, 1]), 0.12), 0, 0.4, 0);
    put(g, shadowed(cyl(0.13, 0.16, h, wood('#6a4a2e'), 10)), 0, h / 2, 0);
    put(g, sphere(0.3, metal('#c59a42', { roughness: 0.3 }), 14, 10), 0, h + 0.2, 0);
    for (let i = 1; i < 10; i++) put(g, cyl(0.19, 0.19, 0.08, matte('#3a2a1c', 0.8), 10), 0, 1.6 + (i / 10) * (h - 2.8), 0);
    if (mark !== null) put(g, cyl(0.24, 0.24, 0.16, metal('#e2b23a', { roughness: 0.3 }), 12), 0, 1.6 + mark * (h - 2.8), 0);
    const fg = G(); g.add(fg);
    const shp = new THREE.Shape(); shp.moveTo(0, 0); shp.bezierCurveTo(0.9, 0.18, 1.7, -0.14, 2.6, 0.06); shp.lineTo(2.6, -1.5); shp.bezierCurveTo(1.7, -1.7, 0.9, -1.36, 0, -1.55); shp.closePath();
    const f = shadowed(new THREE.Mesh(new THREE.ShapeGeometry(shp), plastic(color, { roughness: 0.6, clearcoat: 0.1, side: THREE.DoubleSide }))); put(fg, f, 0.15, 0, 0);
    g.userData.pose = ({ raise: k = raise } = {}) => { fg.position.y = 1.6 + 1.5 + Math.max(0, Math.min(1, k)) * (h - 2.8 - 1.5); };
    g.userData.pose({ raise });
    g.userData.flagY = (k) => 1.6 + 1.5 + k * (h - 4.3);
    return g;
  },
  hayPile({ r = 3, h = 2, color = '#e6c45a', seed = 1 } = {}) {
    // a soft straw mound (a fall lands here) with loose tufts
    const g = G(), m = plastic(color, { roughness: 0.85, clearcoat: 0.05 }), m2 = plastic(shade(color, 1.08), { roughness: 0.85, clearcoat: 0.05 });
    const s = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m)); s.scale.set(r, h, r * 0.9); g.add(s);
    const rr = mulberry32(Math.abs(seed) + 3);
    for (let i = 0; i < 16; i++) { const a = rr() * Math.PI * 2, d = rr() * r * 0.8, y = h * Math.sqrt(Math.max(0, 1 - (d / r) ** 2));
      const t = put(g, new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 4), m2), Math.cos(a) * d, y + 0.2, Math.sin(a) * d * 0.9); t.rotation.set((rr() - 0.5) * 1.4, rr() * 3, (rr() - 0.5) * 1.4); }
    return g;
  },
  founderStatue({ color = '#cfc8bc' } = {}) {
    // the founders: two stone kids side by side on a plinth, each with one arm straight out and a hand flat on the face
    // of a round stone door standing on a short post between them (the same picture as the carving on Gran's door)
    const g = G(), m = stoneMat(color, [1, 1], 21), mp = stoneMat(shade(color, 0.9), [2, 1], 22), md = stoneMat(shade(color, 0.8), [1, 1], 23);
    put(g, rbox(10.6, 2.2, 4.4, mp, 0.2), 0, 1.1, 0); put(g, rbox(11.2, 0.5, 5.0, mp, 0.15), 0, 0.25, 0);
    const cy = 2.2 + 3.15;
    put(g, rbox(0.7, cy - 2.2 - 1.6, 0.6, m, 0.1), 0, 2.2 + (cy - 2.2 - 1.6) / 2, -0.35);
    const disc = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.6, 36), md)); disc.rotation.x = Math.PI / 2; put(g, disc, 0, cy, -0.35);
    put(g, new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.16, 8, 36), m), 0, cy, -0.05);
    put(g, new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.1, 8, 28), m), 0, cy, -0.04);
    const k1 = stoneKid(m, 1, 'short', 1.42); k1.position.set(-3.85, 2.2, 0.3); k1.rotation.y = 10 * D2R; g.add(k1);
    const k2 = stoneKid(m, -1, 'braids', 1.42); k2.position.set(3.85, 2.2, 0.3); k2.rotation.y = -10 * D2R; g.add(k2);
    return g;
  },
  roundDoor({ r = 5, open = 0, turn = 0, wall = true, wallW = 30, wallH = 17, color = '#cfc6b6', light = '#ffd890' } = {}) {
    // the top door: a darker round stone door carved with the two-hands emblem, in a stone wall; an iron wheel on the
    // wall at each side of it, too far apart for one person (centres 2 * (r + 2.2) apart at y 3.4). pose open rolls the
    // door aside (+x, turning as it goes); turn spins both wheels (radians).
    const g = G(), cy = r + 0.35, dm = plastic(shade(color, 0.66), { roughness: 0.85, clearcoat: 0.05 }), em = plastic(shade(color, 1.04), { roughness: 0.8, clearcoat: 0.05 });
    const wx = r + 2.2, wy = 3.4;
    if (wall) {
      const sh = new THREE.Shape(); sh.moveTo(-wallW / 2, 0); sh.lineTo(wallW / 2, 0); sh.lineTo(wallW / 2, wallH); sh.lineTo(-wallW / 2, wallH); sh.closePath();
      const hole = new THREE.Path(); hole.absarc(0, cy, r + 0.2, 0, Math.PI * 2, true); sh.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 48 });
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 5, uv.getY(i) / 4);
      const wl = shadowed(new THREE.Mesh(geo, stoneMat(color, [1, 1], 31))); wl.position.z = -1.6; g.add(wl);
      put(g, new THREE.Mesh(new THREE.TorusGeometry(r + 0.55, 0.45, 10, 48), stoneMat(shade(color, 0.85), [6, 1], 33)), 0, cy, 0.05);
      const back = put(g, new THREE.Mesh(new THREE.CircleGeometry(r + 0.2, 40), glow(light, 1.4)), 0, cy, -1.5); back.name = 'DOOR_LIGHT';
    }
    const roll = G(); roll.position.set(0, cy, 0.25); g.add(roll);
    const disc = G(); roll.add(disc);
    const d = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.3, 56), dm)); d.rotation.x = Math.PI / 2; disc.add(d);
    put(disc, new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.16, 8, 56), em), 0, 0, 0.66);
    const emb = handEmblem(r * 0.56, em); emb.position.z = 0.62; disc.add(emb);
    const wheels = [];
    for (const s of [-1, 1]) {
      const wg = G(); wg.position.set(s * wx, wy, 0); g.add(wg);
      const boss = shadowed(cyl(0.75, 0.9, 0.5, stoneMat(shade(color, 0.85), [1, 1], 37), 20)); boss.rotation.x = Math.PI / 2; put(wg, boss, 0, 0, 0.2);
      put(wg, cyl(0.17, 0.17, 1.0, iron(), 10), 0, 0, 0.75).rotation.x = Math.PI / 2;
      const wh = G(); wh.position.z = 1.15; wg.add(wh); wheels.push(wh);
      put(wh, new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.13, 8, 32), iron()), 0, 0, 0);
      for (let i = 0; i < 3; i++) { const sp = put(wh, rbox(0.14, 2.3, 0.14, iron(), 0.03), 0, 0, 0); sp.rotation.z = (i / 3) * Math.PI; }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(wh, sphere(0.17, iron(), 10, 8), Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.05); } // grips
      put(wh, sphere(0.28, iron(), 12, 8), 0, 0, 0.05);
    }
    g.userData.pose = ({ open: o = open, turn: tn = turn } = {}) => { const dx = o * (2 * r + 1.2); roll.position.x = dx; disc.rotation.z = -dx / r; for (const w of wheels) w.rotation.z = tn; };
    g.userData.pose({ open, turn });
    g.userData.wheels = [[-wx, wy, 1.3], [wx, wy, 1.3]];
    return g;
  },
  doorCarving({ size = 1.5, color = '#7a5a3c' } = {}) {
    // a small carved plaque: a round door with a mitten hand on each side (Gran's door, the hint)
    const g = G(), m = plastic(color, { roughness: 0.7, clearcoat: 0.1 }), m2 = plastic(shade(color, 0.7), { roughness: 0.7, clearcoat: 0.1 });
    put(g, rbox(size * 2.2, size * 1.5, 0.12, m, 0.05), 0, 0, 0);
    const e = handEmblem(size, m2); e.position.z = 0.06; g.add(e);
    return g;
  },
  notchMarks({ n = 4, w = 0.9, color = '#3a2414' } = {}) {
    // tally notches carved in a door or post (how high you climbed): n short vertical cuts, every fifth across
    const g = G(), m = matte(color, 0.9), rows = Math.ceil(n / 10);
    for (let i = 0; i < n; i++) { const row = Math.floor(i / 10), j = i % 10, grp = Math.floor(j / 5), k = j % 5;
      const x = -w / 2 + grp * (w * 0.55) + k * (w * 0.1), y = -row * 0.75;
      if (k === 4) { const c = put(g, rbox(w * 0.5, 0.06, 0.05, m, 0.01), x - w * 0.2, y, 0.03); c.rotation.z = -0.5; }
      else put(g, rbox(0.06, 0.55, 0.05, m, 0.01), x, y, 0.03); }
    g.userData.rows = rows; return g;
  },
  beacon({ lit = 0, r = 1.8, legs = true } = {}) {
    // an old iron fire basket on three legs; lit 0..1 grows the fire (a light source when lit)
    const g = G(), H = legs ? r * 1.4 : 0;
    const prof = [[0.1, 0], [r * 0.6, 0.05], [r, r * 0.55], [r * 1.08, r * 0.7], [r * 1.0, r * 0.74]].map(([x, y]) => new THREE.Vector2(x, y));
    put(g, shadowed(new THREE.Mesh(new THREE.LatheGeometry(prof, 24), iron('#2e2c30'))), 0, H, 0).material.side = THREE.DoubleSide;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const bar = put(g, rbox(0.12, r * 0.8, 0.12, iron(), 0.03), Math.sin(a) * r * 0.95, H + r * 0.85, Math.cos(a) * r * 0.95); bar.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25); }
    if (legs) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const lg = put(g, rbox(0.22, H + 0.3, 0.22, iron(), 0.05), Math.sin(a) * r * 0.55, H / 2, Math.cos(a) * r * 0.55); lg.rotation.set(Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2); }
    for (let i = 0; i < 7; i++) put(g, rbox(r * 0.9, 0.3, 0.3, wood('#4a3020'), 0.05), 0, H + 0.35 + (i % 2) * 0.2, 0).rotation.y = i * 0.9; // the stacked wood
    const F = fire(r * 0.95, lit); put(g, F.g, 0, H + 0.3, 0);
    const halo = put(g, glowSprite('#ffb050', r * 5, 0.5 * lit), 0, H + r * 1.1, 0);
    halo.visible = lit > 0.01;
    g.userData.glow = F.mats; g.userData.light = [0, H + r, 0];
    g.userData.pose = ({ lit: k = lit } = {}) => { F.g.scale.setScalar(Math.max(0.001, k)); F.g.visible = k > 0.01; halo.visible = k > 0.01; halo.material.opacity = 0.5 * k; for (const mm of F.mats) mm.emissiveIntensity = 3.4 * Math.min(1, k * 1.5); };
    return g;
  },
  swingLog({ len = 6.5, r = 0.75, drop = 6, hang = 1.2, swing = 0, beam = true } = {}) {
    // a log along z, its centre at y drop, hung on two ropes of length hang from a beam (the pivot at y drop + r + hang);
    // pose swing (radians) sends it across +-x
    const g = G(), top = drop + r + hang, piv = G(); piv.position.y = top; g.add(piv);
    if (beam) put(g, rbox(0.9, 0.7, len + 2, wood('#5a3b26'), 0.1), 0, top + 0.35, 0);
    const lg = shadowed(cyl(r, r, len, wood('#8a5a34'), 16)); lg.rotation.x = Math.PI / 2; put(piv, lg, 0, -top + drop, 0);
    for (const s of [-1, 1]) { put(piv, new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 16), plastic('#d9b47a', { roughness: 0.7 })), 0, -top + drop, s * (len / 2 + 0.01)).rotation.y = s > 0 ? 0 : Math.PI;
      piv.add(ropeBetween([0, 0, s * (len / 2 - 0.6)], [0, -top + drop + r, s * (len / 2 - 0.6)])); }
    g.userData.pose = ({ swing: w = swing } = {}) => { piv.rotation.z = w; };
    g.userData.pose({ swing });
    return g;
  },
  plankBridge({ len = 14, w = 2.8, n = 16, gone = 0, rail = 2.4 } = {}) {
    // a rope bridge along z (from +len/2 to -len/2, the deck at y 0): planks between two hand ropes on end posts;
    // pose gone 0..1 drops the planks from the +z end (each falls away, then hides)
    const g = G(), planks = [], pm = wood('#9a6a3e'), pm2 = wood('#86592f');
    for (let i = 0; i < n; i++) { const z = len / 2 - (i + 0.5) * (len / n); const p = put(g, rbox(w, 0.22, (len / n) * 0.78, i % 2 ? pm : pm2, 0.05), 0, -0.11, z); p.rotation.z = (i % 3 - 1) * 0.03; planks.push([p, z]); }
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) put(g, rbox(0.32, rail + 0.6, 0.32, wood('#5a3b26'), 0.06), s * (w / 2 + 0.2), (rail + 0.6) / 2 - 0.4, e * len / 2);
      const pts = []; for (let i = 0; i <= 12; i++) { const z = len / 2 - (i / 12) * len; pts.push(new THREE.Vector3(s * (w / 2 + 0.2), rail - Math.sin((i / 12) * Math.PI) * 0.5, z)); }
      put(g, shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07, 6), rope())));
      for (let i = 1; i < 12; i += 2) { const z = len / 2 - (i / 12) * len; g.add(ropeBetween([s * (w / 2 + 0.2), -0.1, z], [s * (w / 2 + 0.2), rail - Math.sin((i / 12) * Math.PI) * 0.5, z], 0.04)); }
    }
    g.userData.pose = ({ gone: k = gone } = {}) => { const cut = k * n;
      planks.forEach(([p], i) => { const f = Math.max(0, Math.min(1.5, cut - i)); p.position.y = -0.11 - f * f * 9; p.rotation.x = f * 0.8; p.visible = f < 1.45; }); };
    g.userData.pose({ gone });
    return g;
  },
  handholdWall({ w = 7, h = 16, ivy = 1, color = '#cfc6b6' } = {}) {
    // a stone wall face with two columns of worn handholds side by side; an ivy curtain over it (pose ivy: 1 covered,
    // 0 pulled away to the side)
    const g = G(), m = stoneMat(color, [w / 5, h / 5], 41), hm = plastic(shade(color, 1.1), { roughness: 0.55, clearcoat: 0.2 });
    put(g, rbox(w, h, 1.0, m, 0.1), 0, h / 2, -0.5);
    for (const x of [-1.1, 1.1]) for (let y = 1.4, i = 0; y < h - 0.6; y += 1.15, i++) { const hh = put(g, rbox(0.75, 0.32, 0.42, hm, 0.12), x + (i % 2 ? 0.18 : -0.18), y, 0.15); hh.rotation.z = (i % 2 ? 1 : -1) * 0.1; }
    const piv = G(); piv.position.set(-w / 2, h, 0.25); g.add(piv);
    const rr = mulberry32(9), greens = ['#3f8a3a', '#4f9a45', '#5aa64a', '#2f7a34'].map((c) => plastic(c, { roughness: 0.6, clearcoat: 0.2 }));
    for (let i = 0; i < 70; i++) { const x = rr() * w, y = -rr() * h * (0.6 + 0.4 * Math.sin((x / w) * Math.PI)); const s = 0.45 + rr() * 0.45;
      const lf = put(piv, sphere(s, greens[i % 4], 8, 6), x, y, 0.15 + rr() * 0.3); lf.scale.z = 0.45; }
    for (let i = 0; i < 9; i++) { const x = 0.4 + (i / 8) * (w - 0.8); piv.add(ropeBetween([x, 0, 0.1], [x + (rr() - 0.5), -h * (0.5 + rr() * 0.4), 0.15], 0.06, plastic('#3a6a2a', { roughness: 0.7 }))); }
    g.userData.pose = ({ ivy: k = ivy } = {}) => { const o = 1 - Math.max(0, Math.min(1, k)); piv.rotation.y = -o * 1.35; piv.position.z = 0.25 + o * 0.6; };
    g.userData.pose({ ivy });
    return g;
  },
  ropeLadder({ len = 9, w = 1.6, up = 0 } = {}) {
    // a rope ladder hanging from y len down to y 0; pose up 0..1 hauls it up (it shortens from the bottom)
    const g = G(), piv = G(); piv.position.y = len; g.add(piv);
    for (const s of [-1, 1]) piv.add(ropeBetween([s * w / 2, 0, 0], [s * w / 2, -len, 0], 0.07));
    for (let y = 0.6; y < len; y += 0.9) put(piv, rbox(w + 0.2, 0.16, 0.22, wood('#8a5a34'), 0.04), 0, -len + y, 0);
    put(g, rbox(w + 0.8, 0.3, 0.5, iron(), 0.05), 0, len + 0.1, 0);
    g.userData.pose = ({ up: k = up } = {}) => { piv.scale.y = Math.max(0.04, 1 - k * 0.96); };
    g.userData.pose({ up });
    return g;
  },
  quitRope({ len = 6, color = '#c8453a' } = {}) {
    // a red pull-rope on an iron ring high on the wall, a wooden handle at hand height (pull it and you slide home)
    const g = G(), y0 = len + 1.6;
    put(g, new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.08, 8, 16), iron()), 0, y0, 0.1);
    g.add(ropeBetween([0, y0 - 0.3, 0.15], [0, 2.4, 0.18], 0.09, plastic(color, { roughness: 0.6, clearcoat: 0.15 })));
    const hd = put(g, cyl(0.14, 0.14, 0.9, wood('#d9b47a'), 10), 0, 2.3, 0.18); hd.rotation.z = Math.PI / 2;
    return g;
  },
  tipFloor({ w = 9, d = 7, tip = 0 } = {}) {
    // a wooden floor section on a centre hinge along z; pose tip (radians) tilts it sideways
    const g = G(), piv = G(); piv.position.y = 0.2; g.add(piv);
    put(piv, rbox(w, 0.4, d, wood('#a07444'), 0.06), 0, 0, 0);
    for (let x = -w / 2 + 1; x < w / 2; x += 1) put(piv, rbox(0.06, 0.02, d - 0.1, matte('#6a4a2a', 0.8), 0.01), x, 0.21, 0);
    put(g, cyl(0.3, 0.3, d + 0.4, iron(), 10), 0, 0.1, 0).rotation.x = Math.PI / 2;
    g.userData.pose = ({ tip: a = tip } = {}) => { piv.rotation.z = a; };
    g.userData.pose({ tip });
    return g;
  },
  foldStairs({ n = 9, run = 0.85, rise = 0.6, w = 3.6, fold = 0, color = '#bdb4a6' } = {}) {
    // a straight stone stair up toward -z; pose fold 0..1 flattens every step into one smooth slide
    const g = G(), m = stoneMat(color, [1, 1], 51), steps = [];
    const ang = Math.atan2(rise, run), L = Math.hypot(rise, run);
    for (let i = 0; i < n; i++) { const pv = G(); pv.position.set(0, i * rise, -i * run); g.add(pv);
      const riser = put(pv, rbox(w, rise, 0.25, m, 0.04), 0, rise / 2, -0.12);
      const tread = G(); tread.position.set(0, rise, -0.0); pv.add(tread);
      put(tread, rbox(w, 0.22, run + 0.05, m, 0.05), 0, -0.11, -run / 2);
      steps.push([pv, riser, tread]); }
    // the mass under the stair: a wedge whose slope runs through every step's front edge (the slide's surface when folded)
    const wsh = new THREE.Shape(); wsh.moveTo(0, -0.3); wsh.lineTo(n * run, -0.3); wsh.lineTo(n * run, n * rise - 0.02); wsh.lineTo(0, -0.02); wsh.closePath();
    const wedge = shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(wsh, { depth: w - 0.02, bevelEnabled: false }), stoneMat(shade(color, 0.8), [1, 2], 52)));
    wedge.rotation.y = Math.PI / 2; wedge.position.set(-(w - 0.02) / 2, 0, 0); g.add(wedge);
    g.userData.pose = ({ fold: k = fold } = {}) => { for (const [, riser, tread] of steps) { riser.scale.y = Math.max(0.02, 1 - k); riser.position.y = (rise * (1 - k)) / 2;
      tread.position.y = rise * (1 - k); tread.rotation.x = k * ang; tread.scale.z = 1 + k * (L / run - 1); } };
    g.userData.pose({ fold });
    return g;
  },
  chuteMouth({ w = 3, h = 2.6 } = {}) {
    // a dark chute opening in a wall (fall in and you slide out to the hay), with a wooden lip
    const g = G(); put(g, rbox(w, h, 0.4, dark(), 0.15), 0, h / 2 + 0.1, 0);
    put(g, rbox(w + 0.6, 0.4, 0.8, wood('#5a3b26'), 0.06), 0, h + 0.3, 0.2); put(g, rbox(w + 0.6, 0.3, 1.2, wood('#8a5a34'), 0.06), 0, 0.15, 0.4);
    return g;
  },
  smallDoor({ glow: k = 1, color = '#5a3b26' } = {}) {
    // a small old door in a stone frame, a thin warm glow under it (the second door)
    const g = G(), sm = stoneMat('#b8ae9e', [1, 1], 61);
    put(g, rbox(3.8, 5.6, 0.8, sm, 0.15), 0, 2.8, -0.2);
    put(g, rbox(2.8, 4.6, 0.3, wood(color), 0.08), 0, 2.4, 0.25);
    for (const y of [1.2, 3.6]) put(g, rbox(2.6, 0.22, 0.1, iron(), 0.03), 0, y, 0.45);
    put(g, sphere(0.16, metal('#c59a42', { roughness: 0.3 }), 10, 8), 0.95, 2.4, 0.5);
    const gl = glow('#ffd890', 2.2 * k); put(g, rbox(2.6, 0.08, 0.6, gl, 0.02), 0, 0.06, 0.4);
    g.userData.glow = [gl]; g.userData.light = [0, 0.4, 0.6];
    g.userData.pose = ({ glow: kk = k } = {}) => { gl.emissiveIntensity = 2.2 * kk; };
    return g;
  },
  sunbeam({ len = 22, w = 2.2, tilt = 40, color = '#fff2c8', k = 0.16 } = {}) {
    // a soft shaft of sunlight from a window: a faint additive cone pointing down at `tilt` degrees from straight
    // down, toward +z (place it at the window, facing into the room), fading out along its length; casts no shadow
    const g = G(), inner = G(); inner.rotation.x = (90 - tilt) * D2R; g.add(inner);
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: k, alphaMap: beamFade(), blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const c = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.45, w, len, 20, 1, true), m); c.rotation.x = -Math.PI / 2; c.position.z = len / 2; inner.add(c);
    c.castShadow = false; c.receiveShadow = false; g.userData.noShadow = true;
    return g;
  },
  staff({ h = 7.6, color = '#7a5232', marks = 6 } = {}) {
    // a tall wooden staff, notched near the top, a brass cap (hand prop: the grip is the origin)
    const g = G(); put(g, shadowed(cyl(0.12, 0.14, h, wood(color), 10)), 0, h * 0.18, 0);
    put(g, sphere(0.24, metal('#c59a42', { roughness: 0.3 }), 12, 8), 0, h * 0.68, 0);
    for (let i = 0; i < marks; i++) put(g, cyl(0.15, 0.15, 0.06, matte('#2a1a10', 0.8), 10), 0, h * 0.45 + i * 0.22, 0);
    g.userData.hand = [0, 0, 0]; return g;
  },
  horn({ color = '#efe2c4', band = '#c59a42' } = {}) {
    // a curved ivory-coloured horn with brass bands (hand prop: held at the middle)
    const g = G(), pts = [[0, 0, -0.9], [0.1, 0.25, -0.2], [0.05, 0.5, 0.5], [-0.15, 0.95, 1.0]].map((p) => new THREE.Vector3(...p));
    const curve = new THREE.CatmullRomCurve3(pts), tube = shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.14, 10), plastic(color, { roughness: 0.4 }))); g.add(tube);
    const bell = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.14, 0.7, 16, 1, true), plastic(color, { roughness: 0.4, side: THREE.DoubleSide })));
    bell.position.copy(pts[3]).add(new THREE.Vector3(-0.05, 0.25, 0.15)); bell.rotation.x = 0.6; g.add(bell);
    for (const t of [0.2, 0.55]) { const p = curve.getPointAt(t); put(g, new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 14), metal(band, { roughness: 0.3 })), p.x, p.y, p.z).rotation.x = Math.PI / 2; }
    g.userData.hand = [0, 0.3, -0.2]; return g;
  },
  torch({ lit = 1, len = 2.6, color = '#7a5232' } = {}) {
    // a hand torch: a wooden handle with a wrapped head and a small fire (hand prop: the grip is the origin); pose lit 0..1
    const g = G(); put(g, shadowed(cyl(0.11, 0.14, len, wood(color), 10)), 0, len * 0.3, 0);
    put(g, cyl(0.22, 0.18, 0.5, matte('#5a3a22', 0.9), 12), 0, len * 0.8, 0);
    const F = fire(0.42, lit); put(g, F.g, 0, len * 0.8 + 0.15, 0);
    g.userData.glow = F.mats; g.userData.hand = [0, 0, 0];
    g.userData.pose = ({ lit: k = lit } = {}) => { F.g.scale.setScalar(Math.max(0.001, k)); F.g.visible = k > 0.01; };
    return g;
  },
  stool({ color = '#8a5a34', h = 1.7 } = {}) {
    // a little three-legged wooden stool (the seat at y h)
    const g = G(), m = wood(color); put(g, shadowed(cyl(0.85, 0.85, 0.25, m, 20)), 0, h - 0.12, 0);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, lg = put(g, rbox(0.2, h, 0.2, m, 0.04), Math.sin(a) * 0.55, (h - 0.2) / 2, Math.cos(a) * 0.55); lg.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); }
    g.userData.seat = h; return g;
  },
  woodBench({ len = 4.4, color = '#8a5a34' } = {}) {
    // a plain cottage bench (seat at 1.9) with a back rail
    const g = G(), m = wood(color); put(g, rbox(len, 0.3, 1.4, m, 0.06), 0, 1.75, 0);
    for (const s of [-1, 1]) { put(g, rbox(0.3, 1.7, 1.2, m, 0.05), s * (len / 2 - 0.4), 0.85, 0); put(g, rbox(0.25, 2.2, 0.25, m, 0.04), s * (len / 2 - 0.4), 2.9, -0.6); }
    put(g, rbox(len, 0.5, 0.2, m, 0.05), 0, 3.6, -0.6);
    g.userData.seat = 1.9; return g;
  },
};

/** The carved-names texture for the top chamber: pairs of short unreadable scratch marks in rows (never letters). */
export function namesTexture(seed = 7) {
  // the names chamber's wall: soft stone blocks covered in carved pairs. Each pair is two scribbled squiggles (a
  // "name", never letters) joined by a tiny ring, so the wall reads as names without anything being readable.
  return canvasTexture(512, 512, (c, w, h) => {
    const r = mulberry32(seed);
    c.fillStyle = '#cfc6b6'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 128) { // soft stone blocks (tile seamlessly)
      const k = 0.92 + r() * 0.1; c.fillStyle = `rgb(${Math.round(207 * k)},${Math.round(198 * k)},${Math.round(182 * k)})`; c.fillRect((x + ((y / 64) % 2) * 64) % w + 2, y + 2, 124, 60); }
    c.strokeStyle = 'rgba(64,48,36,0.9)'; c.lineCap = 'round'; c.lineJoin = 'round';
    const squiggle = (x0, y0, len) => { // one carved "name": a wobbly running line of loops and humps
      c.lineWidth = 3.2 + r() * 1.2; c.beginPath(); c.moveTo(x0, y0);
      let x = x0; while (x < x0 + len) { const step = 7 + r() * 7, up = (r() < 0.25 ? 14 : 6) + r() * 6;
        c.quadraticCurveTo(x + step * 0.5, y0 - up, x + step, y0 + (r() - 0.5) * 3); x += step; }
      c.stroke(); };
    for (let row = 0; row < 8; row++) {
      let x = 10 + r() * 30; const y0 = 40 + row * 62 + (r() - 0.5) * 8;
      while (x < w - 150) {
        const l1 = 36 + r() * 34, l2 = 36 + r() * 34;
        squiggle(x, y0, l1); const cx = x + l1 + 13;
        c.lineWidth = 2.6; c.beginPath(); c.arc(cx, y0 - 5, 5.5, 0, Math.PI * 2); c.stroke();
        squiggle(cx + 12, y0, l2); x = cx + 12 + l2 + 26 + r() * 20;
      }
    }
  });
}
