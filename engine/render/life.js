// Background life (sci-fi-short direction 7): silent townsfolk and animals that move behind the action for the whole
// shot, placed automatically inside the camera's view, off the cast's spots and off the line from the lens to the
// subject. Deterministic (seeded), so a shot renders the same every time and caches.
//   import { buildLife } from './life.js';
//   const life = buildLife(spec, ctx);   life.apply(t) after the cast;   life.count -> { people, animals }
// spec (a shot's `life:`; numbers are counts):
//   people: 8          townsfolk: walkers (to and fro with pauses), carriers (a basket or crate), chatting pairs, lookers
//   chickens: 0, goats: 0, dogs: 0, cats: 0, lambs: 0, piglets: 0, ducks: 0     animals (each with its own habit)
//   near, far          the band of distances from the lens they are placed in (figure units; default 0.95x to 2.6x the
//                      lens-to-subject distance: beside and behind the cast, never filling the foreground)
//   castClear: 4       how far they keep from each cast member's spots;  ground: 0, step: 2.2, slope: 1.2  the ground
//                      height, how high above it to look for the floor, how far a spot may sit off the ground height
//   climb: 0.5         the biggest step up or down a walker takes in a quarter metre (a deck lip or a river bank; a
//                      parapet or a wall is never climbed)
//   spread: 0.9        how much of the frame width they use (1 = edge to edge)
//   avoid: [[x, z, r], ...]   extra keep-out circles (automatic: the cast's spots and walk targets, the lines from the
//                             lens to each cast member, and every shot prop standing on the ground)
//   area: [x0, z0, x1, z1]    optional: only place inside this box (world x/z)
//   y: 0               the ground height they stand on (default: found under each spot by a ray)
//   kids: 0.25         share of the people who are children
//   seed: 1
//   crowds: [{ kind: queue, from: [x, z], to: [x, z], n: 12, width: 3, goats: 0, chickens: 0, carry: 0.25, step }
//            { kind: gather, at: [x, z], n: 20, r0: 4, r1: 11, arc: 120, turn: 0, face: [x, z], look: 5 }]
//       placed on purpose (only the cast's own spots are kept clear): a queue faces `to` and shuffles forward now and
//       then; a gathered crowd stands in a fan round `at` on the side toward the lens (turn: swing it, degrees) and
//       faces `face` (default `at`). step: how high above the ground to look for the floor (3.5 on a bridge deck).
//   cues: [{ at, do: look|run|walk|stop|scatter, target, who: people|animals|all, spread: 1.5 }]
//       look: everyone turns their head to the target (a point or 'prop:<id>');  run / walk: everyone heads for the
//       target (each to a spot around it, within spread);  stop: everyone stands where they are;  scatter: animals
//       bolt away from the target.  A cue holds from `at` (seconds or an anchor) to the end of the shot.
// Footing (every figure, people and animals): it stands at the highest ground under its feet, and only where there is room
// to stand: nothing within reach sticks up past the ankles (a parapet, a bank edge, a cart wheel), no foot hangs over a
// drop, no water, no wall at the knees or shins. Walks (to and fro, queue shuffles, cues, scatters) are checked step by
// step the same way (no step past `climb`, no prop at the feet) and follow the ground under them, looking 0.8 ahead along
// the path so a walker rises onto a ramp or a lip instead of kicking into it (a bridge deck, a river bank). A cued walk whose straight way would wade water or
// meet a wall goes over the set's crossing instead (an anchor pair <name>_near / <name>_far, e.g. bridge_near and
// bridge_far), and with no way round it stops short. Shot props standing on the ground count as solid (ctx.obstacles).
// Background life never speaks and never stands where a cast member starts. Its figures are not in the QA tracks
// (captions, layout), but the ground probe measures them (life:<key> in probe/ground.json; qa `grounded`).
import * as THREE from 'three';
import { buildFigure } from '../figures/figure.js';
import { makeActor } from '../figures/motion.js';
import { makeProp } from '../sets/props.js';
import { mulberry32 } from './materials.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SKIN = ['#f2d0b0', '#e8bf98', '#e2b48e', '#c8925f', '#b07a50', '#a8724a', '#8a5a3c', '#6a4028'];
const HAIR = ['#2a1a12', '#3a2414', '#5a3a22', '#8a5a2a', '#c89a5a', '#3a3634', '#8a8a86', '#d8d2c4', '#7a2e1a'];
const TOPS = ['#8aa878', '#c8553d', '#5a86b8', '#d8a43a', '#8a5a9a', '#3f7f6a', '#b86a4a', '#6a7aa8', '#e0c89a', '#9a4a4a', '#4f8a8a', '#c87a9a'];
const LEGS = ['#6a4a32', '#4a4038', '#7a6a52', '#3a3f52', '#8a7a62', '#5a4a3a', '#2f3a4a'];
const FEET = ['#3f2a1c', '#5a3a24', '#2a2420', '#6a4a30'];
const STYLES = ['short', 'curly', 'bun', 'long', 'messy', 'buzz', 'side-part', 'afro-puff', 'pigtails'];
const ANIMALS = { chickens: 'chicken', goats: 'goat', dogs: 'puppy', cats: 'kitten', lambs: 'lamb', piglets: 'piglet', ducks: 'duckling' };
const KIND = { // per kind: scale, walk speed, how far it roams, pause range (s), head-down share (pecking / grazing)
  chicken: { scale: 0.42, speed: 1.5, roam: 2.2, pause: [0.4, 1.4], peck: 0.6 },
  goat: { scale: 0.85, speed: 1.6, roam: 4, pause: [1.0, 3.0], peck: 0.55 },
  puppy: { scale: 0.95, speed: 3.6, roam: 9, pause: [0.5, 1.5], peck: 0.15 },
  kitten: { scale: 0.75, speed: 1.8, roam: 3, pause: [2.0, 5.0], peck: 0.0 },
  lamb: { scale: 0.8, speed: 1.5, roam: 3.5, pause: [1.0, 3.0], peck: 0.5 },
  piglet: { scale: 0.7, speed: 1.6, roam: 3, pause: [1.0, 2.5], peck: 0.5 },
  duckling: { scale: 0.55, speed: 1.4, roam: 2.5, pause: [0.6, 1.8], peck: 0.4 },
};
const ANIMAL_COLORS = {
  chicken: [{}, { color: '#c8743a', color2: '#e8a060' }, { color: '#3a3430', color2: '#5a524a' }],
  goat: [{}, { color: '#8a5a34', color2: '#c89a6a' }, { color: '#e8dcc8', color2: '#6a4a30' }, { color: '#3a3430', color2: '#f2ece0' }],
  puppy: [{}, { color: '#3a3430', color2: '#f2ece0', color3: '#2a2420' }, { color: '#e2c08a', color2: '#f6eedc', color3: '#b8864a' }],
  kitten: [{}, { color: '#e8823a', color2: '#f6f0e6' }, { color: '#2a2622', color2: '#f2f0ea' }],
};

/** A random villager: a full visual spec for buildFigure (storybook medieval clothes, never the default-avatar colours). */
export function townsfolkSpec(r, kid = false) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const skirt = r() < 0.4, top = pick(TOPS);
  const style = pick(STYLES);
  const print = skirt ? { type: 'dress', color: r() < 0.5 ? '#fbf8f0' : pick(TOPS), sash: '#fbf8f0' }
    : r() < 0.55 ? { type: 'tunic', neck: '#f0e2c4', lace: '#3e3a2a', belt: pick(['#5a3a22', '#3a2a1a', '#6a4a2a']) }
      : r() < 0.5 ? { type: 'two-tone', color: pick(TOPS) } : { type: 'plain' };
  const h = kid ? 0.82 + r() * 0.08 : 0.96 + r() * 0.1, w = kid ? 0.9 + r() * 0.05 : 0.96 + r() * 0.14;
  return {
    build: { height: Math.min(1.08, h), width: Math.min(1.12, w) },
    skin: pick(SKIN),
    face: {
      eyes: { shape: pick(['dot', 'dot', 'round', 'oval']), size: 1, spacing: 0.088, y: 0.46, catchlight: r() < 0.5 },
      brows: { style: pick(['flat', 'arched', 'flat', 'worried']), gap: 0.2, len: 0.07 },
      mouth: { style: pick(['smile', 'line', 'smile', 'grin']), width: 0.055 + r() * 0.02, y: 0.74 },
      extras: r() < 0.25 ? ['blush'] : r() < 0.15 ? ['freckles'] : [],
    },
    hair: { style, color: pick(HAIR) },
    headwear: r() < 0.12 ? { type: 'headband', color: pick(['#f6f2ea', '#c8553d', '#5a86b8']) } : undefined,
    torso: { color: top, material: 'fabric', print },
    arms: { sleeves: r() < 0.7 ? 'long' : 'short' },
    legs: skirt ? { type: 'skirt', color: top, skirtLength: 1.4 + r() * 0.3 } : { type: 'pants', color: pick(LEGS) },
    feet: { type: r() < 0.6 ? 'boots' : 'shoes', color: pick(FEET) },
    accessories: r() < 0.15 ? [{ type: 'scarf', color: pick(TOPS), side: r() < 0.5 ? 'R' : 'L' }] : r() < 0.1 ? [{ type: 'shoulder-bag', color: '#b98a55', side: 'L' }] : [],
    decals: ['default', 'blink'],
  };
}

/**
 * ctx: { scene, set, cfg, fps, dur, camera: { pos, look, fov, aspect }, cast: [{ x, z }], subject: { x, z } | null,
 *        solidHit(hit) -> bool, point(spec, t) -> {x,y,z} | null }
 */
/** A stand-in for a set's raycasts while life is placed: every visible, solid mesh's triangles copied into world-space
 *  tiles (size `tile`, per material), so a ray tests only the tiles it passes (a merged village is a few huge meshes, and
 *  a ray into one tests every triangle). Triangles wider than a tile go into one mesh per material. What the lens hides
 *  at the time (a cottage the camera stands behind) is left out, as is anything marked noGround; water keeps its flag. */
function tiled(root, tile = 4) {
  const out = new THREE.Group(), buckets = new Map(), loose = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || o.isSprite) return;
    for (let p = o; p; p = p.parent) if (!p.visible || p.userData?.noGround) return;
    const m = o.material;
    if (Array.isArray(m) || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position) { loose.push(o); return; }
    if (m.visible === false || (m.transparent && (m.opacity ?? 1) < 0.5)) return;
    const pos = o.geometry.attributes.position, idx = o.geometry.index, cnt = idx ? idx.count : pos.count, mw = o.matrixWorld, flip = mw.determinant() < 0;
    for (let t = 0; t + 2 < cnt; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(mw); b.fromBufferAttribute(pos, i1).applyMatrix4(mw); c.fromBufferAttribute(pos, i2).applyMatrix4(mw);
      const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
      const big = x1 - x0 > tile || z1 - z0 > tile;
      const key = `${m.uuid}|${o.userData?.water ? 1 : 0}|${big ? 'big' : `${Math.floor((x0 + x1) / 2 / tile)}|${Math.floor((z0 + z1) / 2 / tile)}`}`;
      let B = buckets.get(key); if (!B) buckets.set(key, (B = { m, water: !!o.userData?.water, p: [] }));
      // a mirrored mesh: swap two corners so its front faces stay front faces in world space
      if (flip) B.p.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z); else B.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
  });
  for (const B of buckets.values()) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    const mesh = new THREE.Mesh(g, B.m); if (B.water) mesh.userData.water = true; out.add(mesh);
  }
  out.updateMatrixWorld(true);
  // one target for the raycasters: the tiles, plus the meshes kept as they are (several materials, instanced), in place
  return { isObject3D: true, visible: true, layers: out.layers, children: [out, ...loose], raycast() {} };
}

export function buildLife(spec, ctx) {
  const L = spec ?? {};
  const r = mulberry32(Number(L.seed ?? 1) * 7919 + 17);
  const rr = (a, b) => a + (b - a) * r();
  const P = ctx.camera.pos, look = ctx.camera.look;
  const dSubj = ctx.subject ? Math.hypot(ctx.subject.x - P.x, ctx.subject.z - P.z) : 14;
  const near = L.near ?? Math.max(7, dSubj * 0.95), far = L.far ?? Math.max(near + 14, dSubj * 2.6), spread = L.spread ?? 0.9;
  const fwd = V(look.x - P.x, 0, look.z - P.z).normalize();
  const halfH = Math.atan(Math.tan((ctx.camera.fov * Math.PI) / 360) * ctx.camera.aspect) * spread;
  const keep = [...(ctx.cast ?? []).map((c) => [c.x, c.z, L.castClear ?? 4]), ...(L.avoid ?? [])];
  const lines = ctx.subjects?.length ? ctx.subjects : ctx.subject ? [ctx.subject] : [];
  ctx.set.group.updateMatrixWorld(true);
  const SET = tiled(ctx.set.group); // the set cut into small world-space tiles, so a ray only tests the geometry near it
  const down = new THREE.Raycaster(); down.camera = new THREE.PerspectiveCamera();
  const base = L.ground ?? 0;
  const gMemo = new Map(); // the set never moves while life is built: a ground ray asked twice (a leg checked, then sampled) is cast once
  const groundAt = (x, z, from = base + (L.step ?? 2.2)) => { // the first solid surface below `from` (a stall roof or awning above is never it)
    if (L.y !== undefined) return L.y;
    const key = `${Math.round(x * 50)}|${Math.round(z * 50)}|${Math.round(from * 20)}`;
    if (gMemo.has(key)) return gMemo.get(key);
    down.set(V(x, from, z), V(0, -1, 0)); down.far = from - base + 40;
    const hit = down.intersectObject(SET, true).find((h) => ctx.solidHit(h, null));
    const y = hit && hit.object.userData?.water ? NaN : hit ? hit.point.y : base; // a river or a pond: never a place to stand
    gMemo.set(key, y);
    return y;
  };
  const up = new THREE.Raycaster(); up.camera = down.camera;
  const roofed = (x, y, z) => { // something just overhead (a stall awning, a bridge, low branches): not a spot to stand in
    up.set(V(x, y + 0.3, z), V(0, 1, 0)); up.far = 4.4;
    return up.intersectObject(SET, true).some((h) => ctx.solidHit(h, null));
  };
  const across = new THREE.Raycaster(); across.camera = down.camera;
  const obstacles = ctx.obstacles ?? []; // the shot's props standing on the ground (carts, crates, stalls): never stood in or walked through
  const solids = [SET, ...obstacles];
  // every part of those props as a world box: a thin cart shaft or a wheel rim slips between sample rays, never a box
  const obBoxes = [];
  for (const o of obstacles) o.traverse((m) => {
    if (!m.isMesh) return; for (let p = m; p; p = p.parent) if (!p.visible) return;
    const bb = new THREE.Box3().setFromObject(m); if (!bb.isEmpty()) obBoxes.push(bb);
  });
  const nearProp = (x, y, z, r) => obBoxes.some((bb) => bb.min.y < y + 2.2 && bb.max.y > y - 0.2 // a part at leg height,
    && Math.hypot(Math.max(bb.min.x - x, 0, x - bb.max.x), Math.max(bb.min.z - z, 0, z - bb.max.z)) < r); // within r of the spot
  const blocked = (a, b) => { // a wall, house, well, stall or cart between two ground points (at knee height)
    const d = V(b.x - a.x, 0, b.z - a.z), len = d.length(); if (len < 1e-3) return false;
    across.set(V(a.x, (a.y ?? 0) + 1.1, a.z), d.normalize()); across.far = len + 0.8;
    return across.intersectObjects(solids, true).some((h) => ctx.solidHit(h, null) && Math.abs(h.face?.normal?.y ?? 0) < 0.7);
  };
  const wallNear = (x, y, z, dx, dz, len, s = 1) => { // a near-vertical face within `len` of a point, at knee or shin height
    for (const hgt of [1.1 * s, 0.35 * s]) {
      across.set(V(x, y + hgt, z), V(dx, 0, dz).normalize()); across.far = len;
      if (across.intersectObjects(solids, true).some((h) => ctx.solidHit(h, null) && Math.abs(h.face?.normal?.y ?? 0) < 0.7)) return true;
    }
    return false;
  };
  const SETONLY = [SET], rMemo = new Map();
  const rayY = (x, z, from, what) => { // the first solid surface below `from` among `what`: NaN over water, -Infinity over nothing
    const key = `${what === solids ? 's' : what === obstacles ? 'o' : 'g'}|${Math.round(x * 50)}|${Math.round(z * 50)}|${Math.round(from * 20)}`;
    if (rMemo.has(key)) return rMemo.get(key);
    down.set(V(x, from, z), V(0, -1, 0)); down.far = from - base + 40;
    const hit = down.intersectObjects(what, true).find((h) => ctx.solidHit(h, null));
    const y = hit && hit.object.userData?.water ? NaN : hit ? hit.point.y : -Infinity;
    rMemo.set(key, y);
    return y;
  };
  // Feet: a figure stands at the highest ground under its two feet (the centre and four points `foot` round it), so on a
  // ramp or a lip no foot sinks in. s scales the footprint (1 a person, about 0.6 an animal).
  const FEET = [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]];
  const footY = (x, z, from, s = 1) => {
    if (L.y !== undefined) return L.y;
    let y = -Infinity;
    for (const [dx, dz] of FEET) { const g = groundAt(x + dx * s, z + dz * s, from); if (!Number.isFinite(g)) return NaN; y = Math.max(y, g); }
    return y;
  };
  /** The ground for a walker heading (dx, dz): it also looks 0.8 s ahead and behind along its path, where its swinging
   *  feet reach, so it walks up onto a ramp or a lip instead of kicking into it. */
  const walkY = (x, z, from, s, dx, dz) => {
    if (L.y !== undefined) return L.y;
    const l = Math.hypot(dx, dz) || 1, ux = (dx / l) * s, uz = (dz / l) * s;
    let y = -Infinity;
    for (const [ox, oz] of [[0, 0], [ux * 0.8, uz * 0.8], [-ux * 0.8, -uz * 0.8], [-uz * 0.45, ux * 0.45], [uz * 0.45, -ux * 0.45]]) {
      const g = groundAt(x + ox, z + oz, from); if (!Number.isFinite(g)) return NaN; y = Math.max(y, g);
    }
    return y;
  };
  const CLIMB = L.climb ?? 0.35; // the biggest step up or down a walker takes in a quarter metre (a deck lip, a bank; never a wall)
  const ring = (n) => Array.from({ length: n }, (_, i) => [Math.cos((i * 2 * Math.PI) / n), Math.sin((i * 2 * Math.PI) / n)]);
  const RING8 = ring(8), RING16 = ring(16), REACH = 1.25; // how far a figure's feet and swinging legs reach (rotated, scaled)
  /** Room to stand at (x, y, z): nothing within reach (REACH s) sticks up past the ankles above the slope under the feet
   *  (a parapet, a bank edge, a cart wheel), no foot hangs over a drop (a wall top, a ledge), no water, no wall at the
   *  knees or shins. */
  function standAt(x, y, z, s = 1) {
    if (L.y !== undefined) return true;
    if (!Number.isFinite(y)) return false;
    const top = y + 2.6 * s, h = 0.45 * s;
    const gs = [[h, 0], [-h, 0], [0, h], [0, -h]].map(([dx, dz]) => rayY(x + dx, z + dz, y + 0.8 * s, SETONLY)); // the slope
    if (gs.some((g) => !Number.isFinite(g))) return false;
    const gx = (gs[0] - gs[1]) / (2 * h), gz = (gs[2] - gs[3]) / (2 * h), yc = (gs[0] + gs[1] + gs[2] + gs[3]) / 4;
    const lim = (dx, dz) => Math.max(y, yc + gx * dx + gz * dz) + 0.2; // a ramp carries on under the feet; a step above it is in the way
    if (rayY(x, z, top, solids) > y + 0.2) return false;
    if (obBoxes.length && nearProp(x, y, z, REACH * s)) return false;
    for (const [cx, cz] of RING8) {
      const g = rayY(x + cx * h, z + cz * h, top, solids);
      if (Number.isNaN(g) || g > lim(cx * h, cz * h) || g < y - 0.45) return false;
    }
    for (const [cx, cz] of RING16) {
      const dx = cx * REACH * s, dz = cz * REACH * s, g = rayY(x + dx, z + dz, top, solids);
      if (Number.isNaN(g) || g > lim(dx, dz)) return false;
    }
    for (const [cx, cz] of RING8) if (wallNear(x, y, z, cx, cz, REACH * s, s)) return false;
    return true;
  }
  /** How far along a -> b a figure gets: dry ground, no step past CLIMB, no prop at its feet, no wall ahead at the knees.
   *  Returns the last good point and whether it reached b. */
  function reach(a, b, s = 1) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.ceil(d / 0.25));
    let y = Number.isFinite(a.y) ? a.y : footY(a.x, a.z, undefined, s), last = { x: a.x, z: a.z, y }, done = 0, why = null;
    if (!Number.isFinite(y)) return { p: last, full: false, why: 'water' };
    for (let i = 1; i <= k; i++) {
      const x = a.x + ((b.x - a.x) * i) / k, z = a.z + ((b.z - a.z) * i) / k;
      const g = walkY(x, z, y + (L.step ?? 2.2) * 0.5 + 0.6, s, b.x - a.x, b.z - a.z);
      if (!Number.isFinite(g)) { why = 'water'; break; }
      if (Math.abs(g - y) > CLIMB) { why = 'step'; break; }
      if (obBoxes.length && nearProp(x, g, z, 1.0 * s)) { why = 'prop'; break; } // a prop at the feet or beside the path (a cart wheel, a shaft)
      if (wallNear(last.x, last.y, last.z, x - last.x, z - last.z, 0.25 + 0.5 * s, s)) { why = 'wall'; break; }
      y = g; last = { x, z, y }; done = i;
    }
    return { p: last, full: done === k, why };
  }
  // Crossings: a set's anchor pairs <name>_near / <name>_far (a bridge's two ends). A walk whose straight line would wade
  // a river or climb a wall goes over the nearest crossing instead.
  const anc = ctx.set.anchors ?? {};
  const crossings = Object.keys(anc).filter((k) => k.endsWith('_near') && anc[`${k.slice(0, -5)}_far`])
    .map((k) => [anc[k], anc[`${k.slice(0, -5)}_far`]].map(([x, , z]) => ({ x, z })));
  /** Waypoints for a walk from a to b: straight if it can; else in at one end of a crossing, out at the other (lat units
   *  to one side of its middle line), then on to b; else as far as it can get straight. [] = it cannot move at all. */
  function route(a, b, lat = 0, s = 1, maxD = Infinity) {
    if (L.y !== undefined) return [b];
    const D = Math.hypot(b.x - a.x, b.z - a.z), cut = D > maxD ? { x: a.x + ((b.x - a.x) * maxD) / D, z: a.z + ((b.z - a.z) * maxD) / D } : b;
    const first = reach(a, cut, s); // only the stretch walked before the shot ends matters
    if (first.full) return [b];
    // a crossing only for water in the way (the straight line, sampled coarsely past the first trouble, meets a river)
    const wet = first.why === 'water' || (() => { for (let i = 1; i <= 24; i++) { const u = i / 24; if (Number.isNaN(groundAt(a.x + (cut.x - a.x) * u, a.z + (cut.z - a.z) * u))) return true; } return false; })();
    for (const [n, f] of wet ? crossings : []) {
      for (const [e, x] of [[n, f], [f, n]]) {
        const l = Math.hypot(x.x - e.x, x.z - e.z) || 1, ux = (x.x - e.x) / l, uz = (x.z - e.z) / l, ox = -uz * lat, oz = ux * lat;
        const e2 = { x: e.x + ox, z: e.z + oz }, x2 = { x: x.x + ox, z: x.z + oz };
        const ap = { x: e2.x - ux * 4, z: e2.z - uz * 4 }, xp = { x: x2.x + ux * 4, z: x2.z + uz * 4 }; // line up with it first
        if (!reach(e2, x2, s).full) continue;
        const into = reach(a, e2, s).full ? [e2] : reach(a, ap, s).full && reach(ap, e2, s).full ? [ap, e2] : null;
        const out = reach(x2, b, s).full ? [b] : reach(x2, xp, s).full && reach(xp, b, s).full ? [xp, b] : null;
        if (into && out) return [...into, x2, ...out];
      }
    }
    const p = first.p, back = Math.hypot(p.x - a.x, p.z - a.z); // stop short of the trouble, still facing it
    if (back < 1.2) return [];
    const k = (back - 0.6) / back;
    return [{ x: a.x + (p.x - a.x) * k, z: a.z + (p.z - a.z) * k }];
  }
  const distSeg = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)); return Math.hypot(px - (ax + u * dx), pz - (az + u * dz)); };
  const clear = (x, z, pad = 0) => {
    if (L.area) { const [x0, z0, x1, z1] = L.area; if (x < Math.min(x0, x1) || x > Math.max(x0, x1) || z < Math.min(z0, z1) || z > Math.max(z0, z1)) return false; }
    for (const [cx, cz, cr] of keep) if (Math.hypot(x - cx, z - cz) < cr + pad) return false;
    for (const q of lines) if (distSeg(x, z, P.x, P.z, q.x, q.z) < 1.8 + pad) return false; // never between the lens and a cast member
    return true;
  };
  const flatEnough = (y) => (L.y !== undefined ? true : Math.abs(y - base) < (L.slope ?? 1.2));
  /** A spot in view: a distance in [near, far], an angle inside the frame width; on open, flat ground. */
  function spot(pad = 0, tries = 40, foot = 1) {
    for (let i = 0; i < tries; i++) {
      const d = near + (far - near) * Math.pow(r(), 0.8), th = (r() * 2 - 1) * halfH;
      const c = Math.cos(th), s = Math.sin(th);
      const x = P.x + d * (fwd.x * c - fwd.z * s), z = P.z + d * (fwd.z * c + fwd.x * s);
      if (!clear(x, z, pad)) continue;
      const y = footY(x, z, undefined, foot);
      if (!flatEnough(y)) continue;
      if (L.y === undefined && roofed(x, y, z)) continue;
      if (!standAt(x, y, z, foot)) continue;
      return { x, y, z };
    }
    return null;
  }
  /** A leg from a: mostly across the frame (so it reads as motion), shortened at the first obstacle. */
  function leg(a, len) {
    for (let i = 0; i < 12; i++) {
      const side = r() < 0.5 ? -1 : 1, th = (Math.PI / 2) * side + rr(-0.6, 0.6);
      const dx = fwd.x * Math.cos(th) - fwd.z * Math.sin(th), dz = fwd.z * Math.cos(th) + fwd.x * Math.sin(th);
      const b = { x: a.x + dx * len, z: a.z + dz * len };
      if (!clear(b.x, b.z)) continue;
      b.y = footY(b.x, b.z);
      if (!flatEnough(b.y) || blocked(a, b)) continue;
      let ok = true;
      for (let k = 1; k < 4 && ok; k++) { const x = a.x + (b.x - a.x) * k / 4, z = a.z + (b.z - a.z) * k / 4; if (!clear(x, z) || !flatEnough(groundAt(x, z))) ok = false; }
      if (ok && standAt(b.x, b.y, b.z) && reach(a, b).full) return b;
    }
    return null;
  }

  const actors = [], figs = [], extra = [];
  const env = ctx.env;
  let nPeople = 0, nAnimals = 0;
  function add(spec, key, entry, actions, kind, opts = {}) {
    const fig = buildFigure(spec, ctx.cfg); fig.name = `LIFE_${key}`;
    fig.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    ctx.scene.add(fig);
    const act = makeActor(key, fig, entry, actions, env);
    // every figure follows the ground under it once it moves (a cue can send even a standing pair or a looker up a ramp)
    const g = opts.g ?? new Map([[cellOf(entry.at[0], entry.at[1]), entry.floor]]);
    actors.push({ act, fig, kind, key, entry, actions, ...opts, g, floorAt: opts.floorAt ?? L.y === undefined }); figs.push(fig);
    return { act, fig };
  }
  /** The ground along a straight leg, sampled from its start (so a walker climbs onto a bridge deck step by step and
   *  never drops through it). Filled at build time, so a frame's pose never depends on which frame was drawn first. */
  const cellOf = (x, z) => `${Math.round(x * 2) / 2}|${Math.round(z * 2) / 2}`;
  function sampleLeg(map, a, b, s = 1) {
    if (L.y !== undefined) return a.y;
    const d = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.ceil(d / 0.125)), mine = new Set();
    let y = Number.isFinite(a.y) ? a.y : footY(a.x, a.z, undefined, s);
    for (let i = 0; i <= k; i++) {
      const x = a.x + ((b.x - a.x) * i) / k, z = a.z + ((b.z - a.z) * i) / k, c = cellOf(x, z);
      const g = i === 0 ? y : walkY(x, z, y + (L.step ?? 2.2) * 0.5 + 0.6, s, b.x - a.x, b.z - a.z);
      if (Number.isFinite(g) && Math.abs(g - y) <= CLIMB) y = g;
      if (!map.has(c)) { map.set(c, y); mine.add(c); } else if (mine.has(c)) map.set(c, Math.max(map.get(c), y)); // a cell takes the highest ground this leg met in it
    }
    return y;
  }
  /** to-and-fro walking with pauses over the shot; returns walk actions (and fills `ground` along the way). */
  function wander(key, a, b, speed, pause, dur, roam = null, ground = null) {
    const acts = []; let t = rr(0, pause[1]), here = a, there = b, n = 0;
    while (t < dur + 1 && n < 40) {
      let dest = there;
      if (roam) { // animals: a new nearby point each time, inside the roam radius of home
        const ang = r() * Math.PI * 2, d = rr(roam * 0.3, roam), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
        const y = footY(x, z, undefined, 0.6);
        if (!clear(x, z) || blocked(here, { x, z }) || !standAt(x, y, z, 0.6) || !reach(here, { x, z, y }, 0.6).full) { t += rr(...pause); n++; continue; }
        dest = { x, z, y };
      }
      const dist = Math.hypot(dest.x - here.x, dest.z - here.z);
      acts.push({ who: key, do: 'walk', to: [dest.x, dest.z], at: t, speed });
      if (ground) sampleLeg(ground, here, dest, roam ? 0.6 : 1);
      t += dist / speed + rr(...pause);
      if (!roam) { const tmp = here; here = there; there = tmp; } else here = dest;
      n++;
    }
    return acts;
  }

  const dur = ctx.dur ?? 4;
  // ---- people
  const nP = L.people ?? 0, kids = L.kids ?? 0.25;
  let placed = 0;
  for (let i = 0; placed < nP && i < nP * 4; i++) {
    const roll = r(), key = `life_p${i}`;
    const kid = r() < kids, spec = townsfolkSpec(r, kid);
    if (roll < 0.2 && placed + 2 <= nP) { // a chatting pair: two facing each other, nodding and gesturing
      const a = spot(1.2); if (!a) continue;
      const ang = r() * Math.PI * 2, b = { x: a.x + Math.cos(ang) * 2.3, z: a.z + Math.sin(ang) * 2.3 };
      if (!clear(b.x, b.z)) continue; b.y = footY(b.x, b.z);
      if (!Number.isFinite(b.y) || !flatEnough(b.y) || !standAt(b.x, b.y, b.z)) continue;
      const k2 = `life_p${i}b`;
      const g1 = [{ who: key, do: 'look', target: [b.x, 4.6, b.z], at: 0, dur: 0.01 }], g2 = [{ who: k2, do: 'look', target: [a.x, 4.6, a.z], at: 0, dur: 0.01 }];
      for (let t = rr(0.3, 1.5); t < dur; t += rr(1.4, 3.2)) { // they take turns: a shrug or a point at the other one
        const first = r() < 0.5, g = first ? g1 : g2, other = first ? b : a;
        g.push({ who: first ? key : k2, do: r() < 0.6 ? 'shrug' : 'point', target: [other.x, 3, other.z], at: t });
      }
      add(spec, key, { at: [a.x, a.z], floor: a.y, facing: Math.atan2(b.x - a.x, b.z - a.z) * 57.2958 }, g1, 'person', { cueable: true });
      add(townsfolkSpec(r, r() < kids), k2, { at: [b.x, b.z], floor: b.y, facing: Math.atan2(a.x - b.x, a.z - b.z) * 57.2958 }, g2, 'person', { cueable: true });
      placed += 2; nPeople += 2; continue;
    }
    const a = spot(); if (!a) continue;
    if (roll < 0.35) { // a looker: stands, looks around now and then
      const acts = []; for (let t = rr(0, 1.5); t < dur; t += rr(1.5, 3.5)) acts.push({ who: key, do: 'look', target: [a.x + rr(-8, 8), rr(3, 7), a.z + rr(-8, 8)], at: t, dur: 0.6 });
      const toCam = Math.atan2(P.x - a.x, P.z - a.z) * 57.2958;
      add(spec, key, { at: [a.x, a.z], floor: a.y, facing: toCam + rr(-75, 75) }, acts, 'person', { cueable: true });
      placed++; nPeople++; continue;
    }
    const b = leg(a, rr(5, 12)); if (!b) continue;
    const carrier = roll > 0.8;
    const ground = new Map(), acts = wander(key, a, b, rr(1.9, 2.6) * (kid ? 1.1 : 1), [0.3, 1.8], dur, null, ground);
    const { fig } = add(spec, key, { at: [a.x, a.z], floor: a.y, facing: Math.atan2(b.x - a.x, b.z - a.z) * 57.2958 }, acts, 'person', { cueable: true, floorAt: L.y === undefined, g: ground });
    if (carrier) { // a basket or crate in one hand (it rides the hand, the arm keeps its swing)
      const pr = makeProp(r() < 0.6 ? 'basket' : 'crate', {}); pr.scale.setScalar(0.45);
      const arm = fig.userData.rig.armR, slot = arm.userData.slot ?? arm; slot.add(pr); pr.position.set(0, -0.35, 0.2);
      pr.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    }
    placed++; nPeople++;
  }
  // ---- crowds: a queue along a road, or a crowd gathered facing someone (placed on purpose: only the cast's spots are kept
  // clear, not the lens line). Each person shuffles, looks about and now and then turns to a neighbour.
  let qi = 0;
  for (const C of L.crowds ?? []) {
    const n = C.n ?? 12, step = C.step ?? L.step ?? 2.2, hd = C.look ?? 5;
    const ground = (x, z, s = 1) => footY(x, z, base + step, s);
    const nCast = (ctx.cast ?? []).length;
    const okAt = (x, z) => { for (let j = 0; j < keep.length; j++) { const [cx, cz, cr] = keep[j]; if (Math.hypot(x - cx, z - cz) < (j < nCast ? cr * 0.7 : cr)) return false; } return true; };
    const facePt = C.face ?? C.to ?? C.at;
    for (let i = 0; i < n; i++) {
      let x, z, y = NaN, found = false;
      if ((C.kind ?? 'gather') === 'queue') { // along from -> to, loosely in a line two or three wide; squeezed round a cart
        const u = n > 1 ? i / (n - 1) : 0, [x0, z0] = C.from, [x1, z1] = C.to, len = Math.hypot(x1 - x0, z1 - z0) || 1;
        const nx = -(z1 - z0) / len, nz = (x1 - x0) / len, side = (r() - 0.5) * (C.width ?? 3), jx = rr(-0.4, 0.4), jz = rr(-0.4, 0.4);
        // step out to the side (alternating) until clear of the props, the cast and the walls; then a little up or down
        // the line (a cart or a parapet beside the spot), so a squeezed queue keeps its people
        for (const du of [0, 0.9, -0.9, 1.8, -1.8]) for (let k = 0; k < 7 && !found; k++) {
          const sd = side + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.1 * (side < 0 ? -1 : 1) : 0);
          x = x0 + (x1 - x0) * u + nx * sd + jx + ((x1 - x0) / len) * du; z = z0 + (z1 - z0) * u + nz * sd + jz + ((z1 - z0) / len) * du;
          if (okAt(x, z)) { y = ground(x, z); found = Number.isFinite(y) && standAt(x, y, z); }
        }
      } else { // a fan of rows round `at`, between r0 and r1, across `arc` degrees centred on the side toward the lens
        const [ax, az] = C.at, base0 = Math.atan2(P.x - ax, P.z - az) + ((C.turn ?? 0) * Math.PI) / 180;
        for (let k = 0; k < 5 && !found; k++) {
          const a = base0 + (r() - 0.5) * (((C.arc ?? 120) * Math.PI) / 180), d = rr(C.r0 ?? 4, C.r1 ?? 11);
          x = ax + Math.sin(a) * d; z = az + Math.cos(a) * d;
          if (okAt(x, z)) { y = ground(x, z); found = Number.isFinite(y) && standAt(x, y, z); }
        }
      }
      if (!found) continue;
      const kid = r() < kids, key = `life_c${qi++}`, spec = townsfolkSpec(r, kid);
      const face = Math.atan2(facePt[0] - x, facePt[1] - z) * 57.2958 + rr(-12, 12), acts = [], shuffles = [];
      for (let t = rr(0.2, 2.0); t < dur; t += rr(1.6, 3.6)) { // a glance to one side, a shrug, a point at what they face
        const roll = r();
        if (roll < 0.45) acts.push({ who: key, do: 'look', target: [x + rr(-6, 6), y + rr(3, 6), z + rr(-6, 6)], at: t, dur: 0.5 });
        else if (roll < 0.65) acts.push({ who: key, do: 'look', target: [facePt[0], y + hd, facePt[1]], at: t, dur: 0.5 });
        else if (roll < 0.8) acts.push({ who: key, do: 'shrug', at: t });
        else if (roll < 0.9 && C.kind === 'queue') { // shuffle a little way forward (the queue barely moves)
          const [x1, z1] = C.to, l = Math.hypot(x1 - x, z1 - z) || 1, s2 = rr(0.4, 0.9), to = { x: x + ((x1 - x) / l) * s2, z: z + ((z1 - z) / l) * s2 };
          const end = reach({ x, z, y }, to); // only onto room to stand (not into a cart, a parapet or the river)
          if (okAt(to.x, to.z) && end.full && standAt(to.x, end.p.y, to.z)) { acts.push({ who: key, do: 'walk', to: [to.x, to.z], at: t, speed: 1.4 }); shuffles.push(to); }
          else acts.push({ who: key, do: 'look', target: [facePt[0], y + hd, facePt[1]], at: t, dur: 0.5 });
        } else acts.push({ who: key, do: 'point', target: [facePt[0], y + hd, facePt[1]], at: t, dur: 0.9 });
      }
      const g = new Map(); g.set(cellOf(x, z), y);
      for (const to of shuffles) sampleLeg(g, { x, z, y }, to); // the shuffles follow the deck or the ramp under them
      const { fig } = add(spec, key, { at: [x, z], floor: y, facing: face }, acts, 'person', { cueable: true, floorAt: L.y === undefined, g });
      if (r() < (C.carry ?? 0.25)) { const pr = makeProp(r() < 0.5 ? 'basket' : 'crate', {}); pr.scale.setScalar(0.45);
        const arm = fig.userData.rig.armR, slot = arm.userData.slot ?? arm; slot.add(pr); pr.position.set(0, -0.35, 0.2); pr.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
      nPeople++;
    }
    for (let i = 0; i < (C.goats ?? 0) + (C.chickens ?? 0); i++) { // a few animals mixed into the crowd, staying put and grazing
      const kind = i < (C.goats ?? 0) ? 'goat' : 'chicken', K = KIND[kind];
      const [x0, z0] = C.from ?? C.at, [x1, z1] = C.to ?? C.at, u = r();
      const x00 = x0 + (x1 - x0) * u + rr(-2.5, 2.5), z00 = z0 + (z1 - z0) * u + rr(-2.5, 2.5);
      let x = x00, z = z00, y = NaN; // the spot, or the nearest of four beside it with room
      for (const [ox, oz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
        x = x00 + ox; z = z00 + oz; if (!okAt(x, z)) continue;
        y = ground(x, z, 0.6); if (Number.isFinite(y) && standAt(x, y, z, 0.6)) break; y = NaN;
      }
      if (!Number.isFinite(y)) continue;
      const colors = ANIMAL_COLORS[kind][Math.floor(r() * ANIMAL_COLORS[kind].length)];
      add({ special: 'critter', params: { kind, scale: K.scale * rr(0.9, 1.1), ...colors } }, `life_c${qi++}`, { at: [x, z], floor: y, facing: rr(0, 360) }, [], 'animal', { peck: K.peck, seed: r() * 100, cueable: true, floorAt: L.y === undefined, g: new Map([[cellOf(x, z), y]]) });
      nAnimals++;
    }
  }
  // ---- animals
  for (const [name, kind] of Object.entries(ANIMALS)) {
    const n = L[name] ?? 0, K = KIND[kind];
    // flocks: chickens and ducks gather near each other, the rest spread out
    let home = null;
    for (let i = 0; i < n; i++) {
      const key = `life_${kind}${i}`;
      let a = null;
      if ((kind === 'chicken' || kind === 'duckling') && home && r() < 0.8) {
        const ang = r() * Math.PI * 2, d = rr(0.8, 2.5), x = home.x + Math.cos(ang) * d, z = home.z + Math.sin(ang) * d;
        const y = footY(x, z, undefined, 0.6);
        if (clear(x, z) && flatEnough(y) && standAt(x, y, z, 0.6)) a = { x, z, y };
      }
      a = a ?? spot(0.5, 40, 0.6); if (!a) continue;
      home = home ?? a;
      const colors = ANIMAL_COLORS[kind] ? ANIMAL_COLORS[kind][Math.floor(r() * ANIMAL_COLORS[kind].length)] : {};
      const spec = { special: 'critter', params: { kind, scale: K.scale * rr(0.9, 1.1), ...colors } };
      const ground = new Map(), acts = kind === 'kitten' ? [] : wander(key, a, a, K.speed * rr(0.85, 1.15), K.pause, dur, K.roam, ground);
      add(spec, key, { at: [a.x, a.z], floor: a.y, facing: rr(0, 360) }, acts, 'animal', { peck: K.peck, seed: r() * 100, cueable: true, floorAt: L.y === undefined, g: ground });
      nAnimals++;
    }
  }
  // ---- cues: the whole crowd reacts (look up, run somewhere, stop, scatter)
  const cues = (L.cues ?? []).map((c) => ({ ...c, at: c.at ?? 0 }));
  for (const c of cues) {
    for (const A of actors) {
      const who = c.who ?? (c.do === 'scatter' ? 'animals' : 'people');
      if (who !== 'all' && (who === 'people') !== (A.kind === 'person')) continue;
      const jitter = r() * (c.stagger ?? 0.5);
      const tgt = typeof c.target === 'string' ? ctx.point(c.target, c.at) : Array.isArray(c.target) ? (c.target.length === 3 ? { x: c.target[0], y: c.target[1], z: c.target[2] } : { x: c.target[0], y: 0, z: c.target[1] }) : null;
      A.cues = A.cues ?? [];
      A.cues.push({ ...c, t: c.at + jitter, tgt, off: [rr(-1, 1) * (c.spread ?? 2), rr(-1, 1) * (c.spread ?? 2)] });
    }
  }
  // cue actions are appended to each actor (they need its own key) by rebuilding its actor with the extra actions
  for (const A of actors) {
    if (!A.cues?.length) continue;
    const more = [];
    for (const c of A.cues) {
      if (c.do === 'look' && c.tgt) more.push({ who: A.key, do: 'look', target: [c.tgt.x, c.tgt.y ?? 6, c.tgt.z], at: c.t, dur: 0.5 });
      if ((c.do === 'run' || c.do === 'walk') && c.tgt) { // over a crossing when the straight way wades water or meets a wall
        const s = A.act.state(c.t), to = { x: c.tgt.x + c.off[0], z: c.tgt.z + c.off[1] }, sp = c.do === 'run' ? undefined : rr(2.2, 2.8);
        const sc = A.kind === 'animal' ? 0.6 : 1, y0 = A.g?.get(cellOf(s.x, s.z)) ?? footY(s.x, s.z, undefined, sc);
        const path = route({ x: s.x, z: s.z, y: y0 }, to, Math.max(-1.6, Math.min(1.6, c.off[0] * 0.35)), sc, (dur - c.t + 0.5) * (sp ?? 6.5) + 1);
        let at = c.t, from = { x: s.x, z: s.z, y: y0 };
        for (const p of path) { // a routed run gets an explicit pace, so each leg starts as the last one ends
          const v = sp ?? (path.length > 1 ? 6.5 : undefined);
          more.push({ who: A.key, do: c.do, to: [p.x, p.z], at, speed: v });
          const y = A.g ? sampleLeg(A.g, from, p, sc) : from.y;
          at += Math.hypot(p.x - from.x, p.z - from.z) / (v ?? 6.5) + 0.05; from = { x: p.x, z: p.z, y };
        }
        if (!path.length) more.push({ who: A.key, do: 'look', target: [to.x, (y0 ?? 0) + 4.6, to.z], at: c.t, dur: 0.5 }); }
      if (c.do === 'scatter' && c.tgt) { const s = A.act.state(c.t); const dx = s.x - c.tgt.x, dz = s.z - c.tgt.z, l = Math.hypot(dx, dz) || 1;
        const sc = A.kind === 'animal' ? 0.6 : 1, y0 = A.g?.get(cellOf(s.x, s.z)) ?? footY(s.x, s.z, undefined, sc);
        const end = reach({ x: s.x, z: s.z, y: y0 }, { x: s.x + dx / l * 7, z: s.z + dz / l * 7 }, sc).p, to = { x: end.x, z: end.z }; // scatter only as far as the ground allows
        if (Math.hypot(to.x - s.x, to.z - s.z) > 0.5) { more.push({ who: A.key, do: 'walk', to: [to.x, to.z], at: c.t, speed: 4.5 }); if (A.g) sampleLeg(A.g, { x: s.x, z: s.z, y: y0 }, to, sc); } }
      A.stopAt = c.do === 'stop' || c.do === 'run' || c.do === 'walk' || c.do === 'scatter' ? Math.min(A.stopAt ?? Infinity, c.t) : A.stopAt;
    }
    A.extraActions = more;
  }
  for (const A of actors) {
    if (A.stopAt === undefined && !A.extraActions) continue;
    // drop the wandering after a cue takes over, keep the rest, add the cue's own moves
    const base = A.actions.filter((a) => !(A.stopAt !== undefined && (a.do === 'walk' || a.do === 'run') && a.at >= A.stopAt - 0.05));
    A.actions = [...base, ...(A.extraActions ?? [])];
    A.act = makeActor(A.key, A.fig, A.entry, A.actions, env);
  }
  const _q = new THREE.Vector3();
  return {
    count: { people: nPeople, animals: nAnimals },
    figs,
    probe: actors.map((A) => ({ key: A.key, fig: A.fig, kind: A.kind })), // for the ground probe (QA grounded)
    apply(t) {
      for (const A of actors) {
        A.act.apply(t);
        if (A.kind === 'animal' && A.peck) { // head down to peck or graze while standing still, now and then
          const s = A.act.state(t), moving = Math.abs(s.legR[0]) + Math.abs(s.legL[0]) > 0.02;
          const ph = Math.sin(t * (A.fig.name.includes('chicken') ? 5.5 : 0.9) + A.seed);
          const k = moving ? 0 : Math.max(0, ph - (1 - 2 * A.peck)) / (2 * A.peck || 1);
          A.fig.userData.rig.head.rotation.x += 0.8 * Math.min(1, k);
        }
        if (A.floorAt) { // follow the ground under its feet (bridges, ramps, gentle slopes): the cells its walks were sampled on
          const kk = cellOf(A.fig.position.x, A.fig.position.z);
          let gy = A.g?.get(kk);
          if (gy === undefined) { gy = footY(Math.round(A.fig.position.x * 2) / 2, Math.round(A.fig.position.z * 2) / 2, undefined, A.kind === 'animal' ? 0.6 : 1); if (!Number.isFinite(gy)) gy = A.entry.floor ?? base; }
          A.fig.position.y += gy - (A.entry.floor ?? 0);
        }
      }
    },
  };
}
