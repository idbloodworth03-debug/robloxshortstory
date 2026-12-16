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
//                      height, how high a step they climb, how far a spot may sit off the ground height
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
// Background life never speaks and never stands where a cast member starts. Its figures are not in the QA tracks.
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
  const down = new THREE.Raycaster(); down.camera = new THREE.PerspectiveCamera();
  const base = L.ground ?? 0;
  const groundAt = (x, z, from = base + (L.step ?? 2.2)) => { // the first solid surface below `from` (a stall roof or awning above is never it)
    if (L.y !== undefined) return L.y;
    down.set(V(x, from, z), V(0, -1, 0)); down.far = from - base + 40;
    const hit = down.intersectObject(ctx.set.group, true).find((h) => ctx.solidHit(h, null));
    if (hit && hit.object.userData?.water) return NaN; // a river or a pond: never a place to stand
    return hit ? hit.point.y : base;
  };
  const up = new THREE.Raycaster(); up.camera = down.camera;
  const roofed = (x, y, z) => { // something just overhead (a stall awning, a bridge, low branches): not a spot to stand in
    up.set(V(x, y + 0.3, z), V(0, 1, 0)); up.far = 4.4;
    return up.intersectObject(ctx.set.group, true).some((h) => ctx.solidHit(h, null));
  };
  const across = new THREE.Raycaster(); across.camera = down.camera;
  const blocked = (a, b) => { // a wall, house, well or stall between two ground points (at knee height)
    const d = V(b.x - a.x, 0, b.z - a.z), len = d.length(); if (len < 1e-3) return false;
    across.set(V(a.x, (a.y ?? 0) + 1.1, a.z), d.normalize()); across.far = len + 0.8;
    return across.intersectObject(ctx.set.group, true).some((h) => ctx.solidHit(h, null) && Math.abs(h.face?.normal?.y ?? 0) < 0.7);
  };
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
  function spot(pad = 0, tries = 40) {
    for (let i = 0; i < tries; i++) {
      const d = near + (far - near) * Math.pow(r(), 0.8), th = (r() * 2 - 1) * halfH;
      const c = Math.cos(th), s = Math.sin(th);
      const x = P.x + d * (fwd.x * c - fwd.z * s), z = P.z + d * (fwd.z * c + fwd.x * s);
      if (!clear(x, z, pad)) continue;
      const y = groundAt(x, z);
      if (!flatEnough(y)) continue;
      if (L.y === undefined && roofed(x, y, z)) continue;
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
      b.y = groundAt(b.x, b.z);
      if (!flatEnough(b.y) || blocked(a, b)) continue;
      let ok = true;
      for (let k = 1; k < 4 && ok; k++) { const x = a.x + (b.x - a.x) * k / 4, z = a.z + (b.z - a.z) * k / 4; if (!clear(x, z) || !flatEnough(groundAt(x, z))) ok = false; }
      if (ok) return b;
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
    actors.push({ act, fig, kind, key, entry, actions, ...opts }); figs.push(fig);
    return { act, fig };
  }
  /** The ground along a straight leg, sampled from its start (so a walker climbs onto a bridge deck step by step and
   *  never drops through it). Filled at build time, so a frame's pose never depends on which frame was drawn first. */
  const cellOf = (x, z) => `${Math.round(x * 2) / 2}|${Math.round(z * 2) / 2}`;
  function sampleLeg(map, a, b) {
    if (L.y !== undefined) return;
    const d = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.ceil(d / 0.25));
    let y = Number.isFinite(a.y) ? a.y : groundAt(a.x, a.z);
    for (let i = 0; i <= k; i++) {
      const x = a.x + ((b.x - a.x) * i) / k, z = a.z + ((b.z - a.z) * i) / k, c = cellOf(x, z);
      const g = groundAt(x, z, y + (L.step ?? 2.2) * 0.5 + 0.6);
      if (Number.isFinite(g) && Math.abs(g - y) < 1.2) y = g;
      if (!map.has(c)) map.set(c, y);
    }
  }
  /** to-and-fro walking with pauses over the shot; returns walk actions (and fills `ground` along the way). */
  function wander(key, a, b, speed, pause, dur, roam = null, ground = null) {
    const acts = []; let t = rr(0, pause[1]), here = a, there = b, n = 0;
    while (t < dur + 1 && n < 40) {
      let dest = there;
      if (roam) { // animals: a new nearby point each time, inside the roam radius of home
        const ang = r() * Math.PI * 2, d = rr(roam * 0.3, roam), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
        if (!clear(x, z) || blocked(here, { x, z })) { t += rr(...pause); n++; continue; }
        dest = { x, z, y: groundAt(x, z) };
      }
      const dist = Math.hypot(dest.x - here.x, dest.z - here.z);
      acts.push({ who: key, do: 'walk', to: [dest.x, dest.z], at: t, speed });
      if (ground) sampleLeg(ground, here, dest);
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
      if (!clear(b.x, b.z)) continue; b.y = groundAt(b.x, b.z);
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
    const ground = (x, z) => groundAt(x, z, base + step);
    const nCast = (ctx.cast ?? []).length;
    const okAt = (x, z) => { for (let j = 0; j < keep.length; j++) { const [cx, cz, cr] = keep[j]; if (Math.hypot(x - cx, z - cz) < (j < nCast ? cr * 0.7 : cr)) return false; } return true; };
    const facePt = C.face ?? C.to ?? C.at;
    for (let i = 0; i < n; i++) {
      let x, z, y = NaN, found = false;
      if ((C.kind ?? 'gather') === 'queue') { // along from -> to, loosely in a line two or three wide; squeezed round a cart
        const u = n > 1 ? i / (n - 1) : 0, [x0, z0] = C.from, [x1, z1] = C.to, len = Math.hypot(x1 - x0, z1 - z0) || 1;
        const nx = -(z1 - z0) / len, nz = (x1 - x0) / len, side = (r() - 0.5) * (C.width ?? 3), jx = rr(-0.4, 0.4), jz = rr(-0.4, 0.4);
        for (let k = 0; k < 7 && !found; k++) { // step out to the side (alternating) until clear of the props and the cast
          const sd = side + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.1 * (side < 0 ? -1 : 1) : 0);
          x = x0 + (x1 - x0) * u + nx * sd + jx; z = z0 + (z1 - z0) * u + nz * sd + jz;
          if (okAt(x, z)) { y = ground(x, z); found = Number.isFinite(y); }
        }
      } else { // a fan of rows round `at`, between r0 and r1, across `arc` degrees centred on the side toward the lens
        const [ax, az] = C.at, base0 = Math.atan2(P.x - ax, P.z - az) + ((C.turn ?? 0) * Math.PI) / 180;
        for (let k = 0; k < 5 && !found; k++) {
          const a = base0 + (r() - 0.5) * (((C.arc ?? 120) * Math.PI) / 180), d = rr(C.r0 ?? 4, C.r1 ?? 11);
          x = ax + Math.sin(a) * d; z = az + Math.cos(a) * d;
          if (okAt(x, z)) { y = ground(x, z); found = Number.isFinite(y); }
        }
      }
      if (!found) continue;
      const kid = r() < kids, key = `life_c${qi++}`, spec = townsfolkSpec(r, kid);
      const face = Math.atan2(facePt[0] - x, facePt[1] - z) * 57.2958 + rr(-12, 12), acts = [];
      for (let t = rr(0.2, 2.0); t < dur; t += rr(1.6, 3.6)) { // a glance to one side, a shrug, a point at what they face
        const roll = r();
        if (roll < 0.45) acts.push({ who: key, do: 'look', target: [x + rr(-6, 6), y + rr(3, 6), z + rr(-6, 6)], at: t, dur: 0.5 });
        else if (roll < 0.65) acts.push({ who: key, do: 'look', target: [facePt[0], y + hd, facePt[1]], at: t, dur: 0.5 });
        else if (roll < 0.8) acts.push({ who: key, do: 'shrug', at: t });
        else if (roll < 0.9 && C.kind === 'queue') { // shuffle a little way forward (the queue barely moves)
          const [x1, z1] = C.to, l = Math.hypot(x1 - x, z1 - z) || 1, s2 = rr(0.4, 0.9);
          acts.push({ who: key, do: 'walk', to: [x + ((x1 - x) / l) * s2, z + ((z1 - z) / l) * s2], at: t, speed: 1.4 });
        } else acts.push({ who: key, do: 'point', target: [facePt[0], y + hd, facePt[1]], at: t, dur: 0.9 });
      }
      const g = new Map(); g.set(cellOf(x, z), y);
      const { fig } = add(spec, key, { at: [x, z], floor: y, facing: face }, acts, 'person', { cueable: true, floorAt: false, g });
      if (r() < (C.carry ?? 0.25)) { const pr = makeProp(r() < 0.5 ? 'basket' : 'crate', {}); pr.scale.setScalar(0.45);
        const arm = fig.userData.rig.armR, slot = arm.userData.slot ?? arm; slot.add(pr); pr.position.set(0, -0.35, 0.2); pr.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
      nPeople++;
    }
    for (let i = 0; i < (C.goats ?? 0) + (C.chickens ?? 0); i++) { // a few animals mixed into the crowd, staying put and grazing
      const kind = i < (C.goats ?? 0) ? 'goat' : 'chicken', K = KIND[kind];
      const [x0, z0] = C.from ?? C.at, [x1, z1] = C.to ?? C.at, u = r();
      const x = x0 + (x1 - x0) * u + rr(-2.5, 2.5), z = z0 + (z1 - z0) * u + rr(-2.5, 2.5);
      if (!okAt(x, z)) continue; const y = ground(x, z); if (!Number.isFinite(y)) continue;
      const colors = ANIMAL_COLORS[kind][Math.floor(r() * ANIMAL_COLORS[kind].length)];
      add({ special: 'critter', params: { kind, scale: K.scale * rr(0.9, 1.1), ...colors } }, `life_c${qi++}`, { at: [x, z], floor: y, facing: rr(0, 360) }, [], 'animal', { peck: K.peck, seed: r() * 100, cueable: true, floorAt: false });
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
        if (clear(x, z)) a = { x, z, y: groundAt(x, z) };
      }
      a = a ?? spot(0.5); if (!a) continue;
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
      if ((c.do === 'run' || c.do === 'walk') && c.tgt) { const s = A.act.state(c.t), to = { x: c.tgt.x + c.off[0], z: c.tgt.z + c.off[1] };
        more.push({ who: A.key, do: c.do, to: [to.x, to.z], at: c.t, speed: c.do === 'run' ? undefined : rr(2.2, 2.8) }); if (A.g) sampleLeg(A.g, { x: s.x, z: s.z, y: s.y }, to); }
      if (c.do === 'scatter' && c.tgt) { const s = A.act.state(c.t); const dx = s.x - c.tgt.x, dz = s.z - c.tgt.z, l = Math.hypot(dx, dz) || 1;
        const to = { x: s.x + dx / l * 7, z: s.z + dz / l * 7 };
        more.push({ who: A.key, do: 'walk', to: [to.x, to.z], at: c.t, speed: 4.5 }); if (A.g) sampleLeg(A.g, { x: s.x, z: s.z, y: s.y }, to); }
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
          if (gy === undefined) { gy = groundAt(Math.round(A.fig.position.x * 2) / 2, Math.round(A.fig.position.z * 2) / 2); if (!Number.isFinite(gy)) gy = A.entry.floor ?? base; }
          A.fig.position.y += gy - (A.entry.floor ?? 0);
        }
      }
    },
  };
}
