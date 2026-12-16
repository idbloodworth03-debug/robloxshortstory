// The toy medieval village kits (outdoor, bright storybook day): built inside kits.js outdoor() for kind 'village'.
//   village.square  the cobbled plaza: a ring of timber-frame cottages, the well, market stalls, a wooden stage,
//                   bunting and flags, lantern posts; hills, a castle on a hill and the old watchtower behind
//   village.gate    the palisade and the village gate across z 0; the cobbled street and cottages inside (+z); the
//                   dirt road out into the green hills outside (-z); the castle hill behind the village. river: true |
//                   { z (-28), w (12) } runs a river across the road with one stone bridge on it (anchors bridge,
//                   bridge_near, bridge_far); mountain: true | { at, r, h, ... } puts the observatory mountain behind
//                   the village instead of the castle
//   village.tower   the Great Tower on a broad hill (door toward +z), the climbers' flagpoles, chutes to hay, a path
//                   down; the town far below on the low land (y -hill). Params: hill (30), towerH (110), open (door
//                   0..1), beacon (0..1), clouds, flags: [{ color, raise, mark }], poleH, poleMark (a gold record ring on
//                   every pole, 0..1 up it)
//   (village.square also takes statue: true, the founders' statue, and greatTower: true, the Great Tower on its
//   hill in the backdrop instead of the old watchtower, with beacon 0..1; or mountain: true | { at: [x, z], r, h, top,
//   snow, lit }, a big mountain over the town with the observatory on its flat top and a path down toward the town,
//   instead of the castle and the watchtower; anchors mountain_top, observatory, path_foot)
//   village.meadow  the wilds outside town: rolling hills, a big old tree, a pond, rocks and flowers, a little camp
//                   (tent, campfire, log), a straw training post; the watchtower on its hill; the village far off
// Params (all optional): seed, stage (square, default true), market (default true), well (default true),
//   bunting (default true), open (gate 0..1, default 0), camp / post / tower / far (meadow, default true),
//   houses (false = no cottages), colors.{ grass, plaza }, props (the shared outdoor props list).
// Ring cottages hide when the camera stands behind their front (the off-camera cheat, B5). Blank everywhere.
import * as THREE from 'three';
import { matte, plastic, plane, canvasTexture, mulberry32 } from '../render/materials.js';
import { cobbleTexture } from './props-village.js';

const WALLS = ['#f3e6cc', '#f6efe0', '#f2d9cf', '#f4e3b0', '#e3e9ec', '#efe2d2', '#f1d7b8'];
const ROOFS = ['#c8553d', '#4f6d8f', '#5f8a4a', '#8a4a5a', '#c8553d', '#b86a3a', '#4f78b0'];
const SHUTTERS = ['#7aa36b', '#5a86b8', '#c0504a', '#d99a3a', '#4f8f8a'];
const DOORS = ['#7a4b2a', '#3a7d7a', '#b8443a', '#5a6aa8', '#6a4228'];
const BUNT = ['#e8504a', '#f6c23e', '#4aa3df', '#69c06a', '#f4f0e8', '#f28ab0'];

function grass(size, color) {
  const tex = canvasTexture(256, 256, (c, w, h) => {
    const b = new THREE.Color(color), r = mulberry32(17);
    c.fillStyle = `#${b.getHexString()}`; c.fillRect(0, 0, w, h);
    const rgb = (k, a) => `rgba(${Math.round(b.r * 255 * k)},${Math.round(b.g * 255 * k * 1.02)},${Math.round(b.b * 255 * k)},${a})`;
    for (let i = 0; i < 140; i++) { // soft mottling: big low-contrast patches (no pixel noise at a distance)
      const x = r() * w, y = r() * h, rad = 10 + r() * 26, g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgb(0.93 + r() * 0.14, 0.35)); g.addColorStop(1, rgb(1, 0)); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    for (let i = 0; i < 160; i++) { c.fillStyle = rgb(1.06 + r() * 0.05, 0.35); c.fillRect(r() * w, r() * h, 1.5, 3 + r() * 3); } // a few soft blades
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(size / 10, size / 10);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.name = 'GROUND'; return m;
}
const skip = () => null; // keeps the seeded rnd() sequence when a dressing pass is switched off
function flat(mesh, y = 0.02) { mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = true; return mesh; }
function cobbleMat(rep) { const t = cobbleTexture(5).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, envMapIntensity: 0.4 }); }
const dirt = (c = '#cdb183') => matte(c, 0.95);

/** A cottage that faces a point; it hides when the camera is behind its front face. */
function cottageAt(ctx, x, z, facingDeg, k, extra = {}) {
  const { g, place, walls, rnd } = ctx;
  const w = 12 + Math.floor(rnd() * 3), d = 10 + Math.floor(rnd() * 2);
  const c = place(g, 'cottage', { w, d, storeys: rnd() < 0.78 ? 2 : 1, wall: WALLS[k % WALLS.length], roof: ROOFS[(k * 3) % ROOFS.length], shutter: SHUTTERS[(k * 2) % SHUTTERS.length],
    door: DOORS[k % DOORS.length], chimney: rnd() < 0.7 ? (rnd() < 0.5 ? -1 : 1) : 0, thatch: rnd() < 0.15, seed: k + 1, lit: ctx.lit ?? 0, ...extra }, [x, z], facingDeg, 0);
  const a = (facingDeg * Math.PI) / 180, n = [Math.sin(a), 0, Math.cos(a)];
  c.userData.hide = { normal: n, line: [x + n[0] * (d / 2 + 0.6), 0, z + n[2] * (d / 2 + 0.6)] }; c.userData.mergeOwn = true;
  walls.push(c);
  return c;
}
/** The mountain over the town: the observatory on its flat top, a zigzag path down the face that looks toward `facing`
 *  (0 = +z). Anchors: mountain_top, observatory (by its door), path_foot (where the path meets the valley). */
function mountainAt(ctx, [mx, mz], facing = 0) {
  const { g, place, anchors } = ctx, M = { r: 125, h: 92, top: 11, ...(ctx.mountainParams ?? {}) };
  const f = (facing * Math.PI) / 180, fx = Math.sin(f), fz = Math.cos(f);
  place(g, 'mountain', M, [mx, mz], facing, -0.3, 'mountain');
  place(g, 'observatory', { lit: M.lit ?? 0, aim: M.aim ?? [0, 38] }, [mx, mz], facing, M.h - 0.3, 'observatory');
  anchors.mountain_top = [mx, M.h, mz]; anchors.observatory = [mx + fx * 8.5, M.h - 0.3, mz + fz * 8.5];
  anchors.path_foot = [mx + fx * M.r * 0.95, 0, mz + fz * M.r * 0.95];
}
function backdrop(ctx, { castle = [60, -215], tower = [-75, -170], great = null, mountain = null, hills = true, clouds = true, far = 1 } = {}) {
  const { g, place, rnd, anchors } = ctx;
  if (mountain) mountainAt(ctx, mountain, 0);
  if (hills) {
    const H = [[-160, -230, 90, 30, '#8cc866'], [-40, -250, 110, 34, '#7cbd58'], [100, -245, 100, 28, '#93cf6c'], [210, -200, 80, 24, '#86c460'],
      [-230, -150, 70, 20, '#90cb6a'], [200, -120, 60, 16, '#7fbf5c'], [-120, -190, 60, 18, '#9ad070']];
    for (const [x, z, r, h, c] of H) place(g, 'hill', { r: r * far, h, color: c }, [x * far, z * far], 0, -0.5);
  }
  if (castle) { place(g, 'hill', { r: 62, h: 26, color: '#86c460' }, castle, 0, -0.5); place(g, 'castle', {}, [castle[0], castle[1] - 4], 180 + 10, 24.5); anchors.castle = [castle[0], 40, castle[1]]; }
  if (tower) { place(g, 'hill', { r: 36, h: 14, color: '#8ccc66' }, tower, 0, -0.5); place(g, 'watchtower', {}, tower, 0, 13.2); anchors.tower = [tower[0], 13.2, tower[1]]; anchors.bell = [tower[0], 13.2 + 26 + 3.4, tower[1]]; }
  if (great) { place(g, 'hill', { r: 70, h: 26, color: '#8ccc66' }, great, 0, -0.5); const gt = place(g, 'greatTower', ctx.greatParams ?? {}, great, 0, 25.2, 'greatTower');
    anchors.tower = [great[0], 25.2, great[1]]; anchors.tower_top = [great[0], 25.2 + gt.userData.top[1], great[1]]; }
  for (let i = 0; i < 9; i++) (clouds ? place : skip)(g, 'cloud', { scale: 1.6 + rnd() * 1.6, seed: i + 1 }, [-200 + i * 50 + (rnd() - 0.5) * 30, -200 - rnd() * 60], rnd() * 360, 55 + rnd() * 35);
  for (let i = 0; i < 40; i++) { const a = rnd() * Math.PI * 2, r = 70 + rnd() * 50; const x = Math.cos(a) * r, z = Math.sin(a) * r - 20;
    place(g, rnd() < 0.3 ? 'pine' : 'tree', { scale: 1.3 + rnd() * 0.8, leaf: ['#4f9a45', '#5aa64a', '#3e8a3a', '#6ab055'][i % 4], seed: i }, [x, z], rnd() * 360); }
}

export function villageScene(g, S, P, ctx) {
  const { place, anchors, practicals, walls, rnd, glowList } = ctx;
  const area = ctx.area ?? 'square';
  const C = { g, place, walls, rnd, anchors, lit: S.night && S.lights ? (P.lit ?? 0.7) : 0 }; // lit: the share of cottage windows lamp-lit at night
  const ground = grass(700, P.colors?.grass ?? '#86c45e'); g.add(ground);
  if (area === 'tower') ground.position.y = -(P.hill ?? 30); // the hilltop is y 0; the land and the village lie below
  const night = S.night, lights = S.lights;
  if (area === 'square') {
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(17, 64), cobbleMat([7, 7])); flat(plaza, 0.02); plaza.position.z = -4; g.add(plaza);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(70, 7), cobbleMat([12, 1.2])); flat(road, 0.015); road.position.set(48, 0.015, -4); g.add(road);
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(6, 40), dirt()); flat(lane, 0.012); lane.position.set(-6, 0.012, -38); g.add(lane);
    let k = Number(P.seed ?? 0);
    if (P.houses !== false) {
      for (const x of [-44, -29, -14, 1, 16, 31, 46]) cottageAt(C, x + (rnd() - 0.5) * 2, -35 - rnd() * 3, 0, k++);
      for (const z of [-22, -6, 10]) cottageAt(C, -33 - rnd() * 2, z, 90, k++);
      for (const z of [-24, 14]) cottageAt(C, 33 + rnd() * 2, z, -90, k++);
      for (const x of [-40, -24, -8, 8, 24, 40]) cottageAt(C, x + (rnd() - 0.5) * 2, 27 + rnd() * 2, 180, k++);
      for (const [x, z] of [[-24, -28], [24, -29], [-26, 20], [27, 22], [-40, 4], [40, 4]]) place(g, 'tree', { scale: 1.05 + rnd() * 0.3, seed: k++, leaf: '#5aa64a' }, [x, z], rnd() * 360);
    }
    if (P.stage !== false) {
      place(g, 'stage', {}, [0, -19], 0, 0, 'stage');
      for (const s of [-1, 1]) place(g, 'flag', { h: 11, color: s < 0 ? '#e8504a' : '#4aa3df', color2: '#f6c23e' }, [s * 7.6, -16.2], s < 0 ? 0 : 180, 0);
      anchors.stage = [0, 2.2, -19]; anchors.stage_front = [0, 0, -13];
    }
    if (P.well !== false) { place(g, 'well', {}, [-14, -12], 20, 0, 'well'); anchors.well = [-14, 0, -9]; }
    if (P.market !== false) {
      place(g, 'marketStall', { cloth: '#d8453a', goods: 'apples', seed: 3 }, [-19, 2], 75, 0, 'stall1');
      place(g, 'marketStall', { cloth: '#3f86c8', goods: 'bread', seed: 4 }, [-17, 12], 115, 0, 'stall2');
      place(g, 'marketStall', { cloth: '#4f9a55', goods: 'cabbages', seed: 5 }, [19, 6], -100, 0, 'stall3');
      for (const [x, z, kind] of [[-21, -5, 'barrel'], [-22.5, -3.6, 'barrel'], [21, -12, 'hayBale'], [22, 12, 'barrel'], [-12, 17, 'hayBale'], [14, -18, 'crate']]) place(g, kind, {}, [x, z], rnd() * 360);
      anchors.market = [-15, 0, 4];
    }
    if (P.bunting !== false) {
      for (const [x, z, len, ry] of [[0, -27, 56, 0], [0, 19, 56, 0], [-24, -4, 44, 90], [24, -4, 44, 90]]) place(g, 'bunting', { len, sag: 2.0, colors: BUNT }, [x, z], ry, 12.5);
    }
    for (const [x, z] of [[-11, 8], [11, 8], [-16, -16], [16, -16]]) { const lp = place(g, 'lanternPost', { on: night && lights }, [x, z], Math.atan2(-x, -(z + 4)) * 57.3 - 90, 0);
      if (night && lights) practicals.push({ name: 'lantern', kind: 'lamp', pos: [x, 6.4, z], color: '#ffd08a', on: true, mats: glowList(lp) }); }
    for (let i = 0; i < 10; i++) { const a = rnd() * Math.PI * 2, r = 19 + rnd() * 5; place(g, 'flowers', { n: 10, r: 1.6, seed: i + 3 }, [Math.cos(a) * r, Math.sin(a) * r - 4], 0); }
    if (P.statue) { place(g, 'founderStatue', {}, [9.5, -10.5], -28, 0, 'statue'); anchors.statue = [8.2, 0, -7.6]; }
    if (P.greatTower) { C.greatParams = { lit: P.beacon ?? 0, clouds: 0.72 }; backdrop(C, { tower: null, great: [28, -190], castle: [-100, -225], clouds: P.clouds ?? !night }); }
    else if (P.mountain) { C.mountainParams = typeof P.mountain === 'object' ? P.mountain : {}; backdrop(C, { castle: null, tower: null, mountain: C.mountainParams.at ?? [-30, -250], clouds: P.clouds ?? !night }); }
    else backdrop(C, { clouds: P.clouds ?? !night }); // daytime puffs off at night (they read as white blobs on the star sky)
    Object.assign(anchors, { center: [0, 0, -2], plaza: [0, 0, -4], road_east: [26, 0, -4], spot_l: [-3.5, 0, -2], spot_r: [3.5, 0, -2] });
  } else if (area === 'gate') {
    const open = P.open ?? 0;
    place(g, 'villageGate', { open }, [0, 0], 0, 0, 'gate');
    for (const s of [-1, 1]) place(g, 'palisade', { len: 60 }, [s * 37, 0], 0, 0);
    const street = new THREE.Mesh(new THREE.PlaneGeometry(9, 70), cobbleMat([1.5, 12])); flat(street, 0.015); street.position.set(0, 0.015, 35); g.add(street);
    const curve = new THREE.CatmullRomCurve3([[0, 0, -1], [0, 0, -30], [-10, 0, -60], [6, 0, -100], [-14, 0, -150]].map((p) => new THREE.Vector3(...p)));
    const pts = curve.getPoints(80); // the dirt road out: a ribbon along the curve
    const roadGeo = new THREE.BufferGeometry(), pos = [], idx = [];
    pts.forEach((p, i) => { const t = curve.getTangent(i / 80), nx = -t.z, nz = t.x, wdt = 3.6 + (i / 80) * 1.5; pos.push(p.x + nx * wdt, 0.012, p.z + nz * wdt, p.x - nx * wdt, 0.012, p.z - nz * wdt);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); roadGeo.setIndex(idx); roadGeo.computeVertexNormals();
    const rd = new THREE.Mesh(roadGeo, dirt()); rd.receiveShadow = true; g.add(rd);
    const RV = P.river ? { z: -28, w: 12, ...(typeof P.river === 'object' ? P.river : {}) } : null;
    const wet = (z, pad = 3) => !!RV && Math.abs(z - RV.z) < RV.w / 2 + pad;
    if (RV) { // the river across the road out, one stone bridge on the road
      const bx = curve.getPointAt(Math.min(1, Math.max(0, -RV.z / 150))).x, BL = RV.w + 12;
      place(g, 'river', { len: 420, w: RV.w }, [0, RV.z], 90, 0, 'river');
      const br = place(g, 'stoneBridge', { len: BL, w: 6.5, span: RV.w + 0.5, rise: 2.6 }, [bx, RV.z], 0, 0, 'bridge');
      anchors.bridge = [bx, br.userData.crown[1], RV.z]; anchors.bridge_near = [bx, 0, RV.z + BL / 2 + 2]; anchors.bridge_far = [bx, 0, RV.z - BL / 2 - 2];
    }
    let k = Number(P.seed ?? 20);
    if (P.houses !== false) {
      for (const z of [13, 29, 45]) { cottageAt(C, -14 - rnd() * 2, z, 90, k++); cottageAt(C, 14 + rnd() * 2, z + 6, -90, k++); }
      for (const [x, z] of [[-22, 6], [22, 8]]) place(g, 'tree', { scale: 1.1, seed: k++, leaf: '#5aa64a' }, [x, z], rnd() * 360);
      for (const [x, z, kind] of [[-6.5, 4, 'barrel'], [7, 5, 'hayBale'], [-7.5, 8, 'crate']]) place(g, kind, {}, [x, z], rnd() * 360);
      place(g, 'bunting', { len: 22, sag: 1.6, colors: BUNT }, [0, 18], 0, 11.5);
    }
    for (let i = 0; i < 26; i++) { const x = (rnd() - 0.5) * 140, z = -14 - rnd() * 110; if (Math.abs(x - curve.getPointAt(Math.min(1, (-z) / 150)).x) < 9) continue;
      if (wet(z, 4)) { rnd(); rnd(); rnd(); continue; } // keep the seeded layout: the same draws as a placed tree
      place(g, rnd() < 0.35 ? 'pine' : 'tree', { scale: 0.9 + rnd() * 0.7, seed: i, leaf: ['#4f9a45', '#5aa64a', '#6ab055'][i % 3] }, [x, z], rnd() * 360); }
    for (let i = 0; i < 14; i++) { const x = (rnd() - 0.5) * 80, z = -8 - rnd() * 60; if (!wet(z)) place(g, 'flowers', { n: 12, r: 2.2, seed: i + 30 }, [x, z], 0); }
    for (let i = 0; i < 6; i++) { const sc = 0.8 + rnd() * 0.9, x = (rnd() - 0.5) * 70, z = -12 - rnd() * 50, f = rnd() * 360; if (!wet(z)) place(g, 'rock', { scale: sc, color: '#a8a39a' }, [x, z], f); }
    // hills both ways: the wilds outside (-z) and, behind the village (+z), the castle on its hill
    for (const [x, z, r, h, c] of [[-90, -170, 80, 26, '#8cc866'], [40, -190, 90, 30, '#7cbd58'], [140, -140, 70, 22, '#93cf6c'], [-160, -90, 60, 18, '#86c460']]) place(g, 'hill', { r, h, color: c }, [x, z], 0, -0.5);
    for (const [x, z, r, h, c] of [[-100, 170, 80, 24, '#8cc866'], [110, 190, 90, 26, '#93cf6c']]) place(g, 'hill', { r, h, color: c }, [x, z], 0, -0.5);
    if (P.mountain) { C.mountainParams = typeof P.mountain === 'object' ? P.mountain : {}; mountainAt(C, C.mountainParams.at ?? [10, 255], 180); }
    else { place(g, 'hill', { r: 62, h: 26, color: '#86c460' }, [20, 200], 0, -0.5); place(g, 'castle', {}, [20, 196], 10, 24.5); anchors.castle = [20, 40, 200]; }
    place(g, 'hill', { r: 36, h: 14, color: '#8ccc66' }, [-70, -130], 0, -0.5); place(g, 'watchtower', {}, [-70, -130], 0, 13.2); anchors.tower = [-70, 13.2, -130];
    for (let i = 0; i < 12; i++) (P.clouds ?? !night ? place : skip)(g, 'cloud', { scale: 1.6 + rnd() * 1.6, seed: i + 1 }, [-220 + i * 40 + (rnd() - 0.5) * 30, (i % 2 ? -1 : 1) * (190 + rnd() * 60)], rnd() * 360, 55 + rnd() * 35);
    Object.assign(anchors, { gate: [0, 0, 0], inside: [0, 0, 8], outside: [0, 0, -8], road_out: [0, 0, -30], crowd: [0, 0, 14], center: [0, 0, 6], spot_l: [-3.5, 0, 8], spot_r: [3.5, 0, 8] });
  } else if (area === 'meadow') {
    for (const [x, z, r, h, c] of [[-40, -40, 30, 7, '#8ccc66'], [45, -30, 26, 6, '#93cf6c'], [-60, 20, 28, 8, '#86c460'], [55, 30, 24, 6, '#90cb6a'], [0, -95, 50, 12, '#7cbd58']]) place(g, 'hill', { r, h, color: c }, [x, z], 0, -0.3);
    place(g, 'tree', { scale: 2.0, seed: 4, leaf: '#4f9a45' }, [-13, -14], 20, 0, 'bigtree');
    const pond = new THREE.Mesh(new THREE.CircleGeometry(6.5, 48), new THREE.MeshPhysicalMaterial({ color: '#4a9ac8', roughness: 0.06, clearcoat: 1 })); flat(pond, 0.03); pond.position.set(16, 0.03, -16); pond.scale.set(1, 0.75, 1); g.add(pond);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; place(g, 'rock', { scale: 0.35 + rnd() * 0.25, color: '#b1aca2' }, [16 + Math.cos(a) * 6.8, -16 + Math.sin(a) * 5.1], rnd() * 360); }
    for (const [x, z, sc] of [[9, -26, 1.8], [-24, -2, 1.4], [26, 2, 1.2], [4, -34, 1.1]]) place(g, 'rock', { scale: sc, color: '#a8a39a' }, [x, z], rnd() * 360);
    if (P.camp !== false) { place(g, 'tent', {}, [-17, 6], 60, 0, 'tent'); const fire = place(g, 'campfire', { on: P.fire ?? night }, [-9.5, 7], 0, 0, 'campfire');
      place(g, 'log', {}, [-9.5, 10.6], 0, 0, 'log');
      if (P.fire ?? night) practicals.push({ name: 'fire', kind: 'fire', pos: [-9.5, 1.6, 7], color: '#ff9a3a', on: true, mats: glowList(fire) });
      anchors.camp = [-15, 0, 8]; anchors.fire = [-9.5, 0, 7]; anchors.log = [-9.5, 1.3, 10.6]; }
    if (P.post !== false) { place(g, 'trainingPost', {}, [9, -5], -20, 0, 'post'); anchors.post = [9, 0, -3]; }
    for (let i = 0; i < 22; i++) place(g, 'flowers', { n: 12, r: 2.4, seed: i + 50 }, [(rnd() - 0.5) * 90, 18 - rnd() * 70], 0);
    for (let i = 0; i < 30; i++) { const a = rnd() * Math.PI * 2, r = 40 + rnd() * 50; place(g, rnd() < 0.4 ? 'pine' : 'tree', { scale: 1.1 + rnd() * 0.8, seed: i + 9, leaf: ['#4f9a45', '#5aa64a', '#3e8a3a'][i % 3] }, [Math.cos(a) * r, Math.sin(a) * r - 10], rnd() * 360); }
    if (P.far !== false) { // the village far off on its hill: a few cottages round the castle
      place(g, 'hill', { r: 70, h: 18, color: '#86c460' }, [-90, -190], 0, -0.5);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI - Math.PI, r = 30 + rnd() * 10; place(g, 'cottage', { w: 12, d: 10, storeys: 2, wall: WALLS[i % 7], roof: ROOFS[i % 7], seed: i, sideBeams: false, lit: C.lit }, [-90 + Math.cos(a) * r, -175 + Math.sin(a) * r * 0.5], rnd() * 360, 16); }
      place(g, 'castle', {}, [-95, -205], 20, 17.5); anchors.village = [-90, 20, -190];
    }
    if (P.tower !== false) { place(g, 'hill', { r: 36, h: 14, color: '#8ccc66' }, [40, -80], 0, -0.5); place(g, 'watchtower', {}, [40, -80], -20, 13.2); anchors.tower = [40, 13.2, -80]; anchors.bell = [40, 13.2 + 29.4, -80]; }
    for (let i = 0; i < 10; i++) (P.clouds ?? !night ? place : skip)(g, 'cloud', { scale: 1.6 + rnd() * 1.6, seed: i + 1 }, [-220 + i * 45 + (rnd() - 0.5) * 30, -170 - rnd() * 70], rnd() * 360, 55 + rnd() * 35);
    Object.assign(anchors, { center: [0, 0, 0], spot_l: [-3.5, 0, 0], spot_r: [3.5, 0, 0], tree: [-13, 0, -9], pond: [16, 0, -11] });
  } else if (area === 'tower') {
    // the hilltop: the Great Tower (door toward +z) on a broad grassy hill; the climbers' flagpoles in a row left of
    // the door, a dirt path down toward +z, the town far below (cottages and the castle on the low land at y -hill)
    const HH = P.hill ?? 30, hillR = 130, yAt = (d) => -HH + HH * Math.sqrt(Math.max(0, 1 - (d / hillR) ** 2));
    place(g, 'hill', { r: hillR, h: HH, color: '#8ccc66' }, [0, 0], 0, -HH);
    const TZ = -12, tw = place(g, 'greatTower', { h: P.towerH ?? 110, open: P.open ?? 0, lit: P.beacon ?? 0, clouds: P.clouds ?? 0.72 }, [0, TZ], 0, 0, 'greatTower');
    const U = tw.userData;
    if ((P.beacon ?? 0) > 0.05) practicals.push({ name: 'beacon', kind: 'fire', pos: [0, U.light[1], TZ], color: '#ff9a3a', on: true, mats: U.glow ?? [] });
    const path = new THREE.Mesh(new THREE.PlaneGeometry(6, 46), dirt()); flat(path, 0.03); path.position.set(0, 0.03, TZ + U.radius + 3 + 23); g.add(path);
    const flags = P.flags ?? [{ color: '#4aa84a' }, { color: '#d8453a' }, { color: '#9a6ad8' }, { color: '#f0a030' }, { color: '#3a8ad8' }, { color: '#f28ab0' }];
    flags.forEach((f, i) => { const x = -8.5 - i * 2.7, z = 6 + i * 0.6; place(g, 'flagpole', { h: P.poleH ?? 16, color: f.color, raise: f.raise ?? 0, mark: f.mark ?? P.poleMark ?? null }, [x, z], 20, 0, `flag_${i + 1}`); anchors[`flag_${i + 1}`] = [x, 0, z]; });
    for (const s of [-1, 1]) place(g, 'flag', { h: 10, color: s < 0 ? '#e8504a' : '#4aa3df', color2: '#f6c23e' }, [s * 7.5, TZ + U.radius + 4.5], 0, 0);
    place(g, 'bunting', { len: 15, sag: 1.4, colors: BUNT }, [0, TZ + U.radius + 4.5], 0, 9.4);
    for (let i = 0; i < 12; i++) place(g, 'flowers', { n: 10, r: 1.8, seed: i + 70 }, [(rnd() - 0.5) * 50, 4 + rnd() * 26], 0);
    // the slopes: trees and rocks at the hill's height; the town below on the low land
    for (let i = 0; i < 36; i++) { const a = rnd() * Math.PI * 2, d = 42 + rnd() * 70; const x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 8 && z > 0) continue;
      place(g, rnd() < 0.35 ? 'pine' : 'tree', { scale: 1.1 + rnd() * 0.7, seed: i + 40, leaf: ['#4f9a45', '#5aa64a', '#3e8a3a', '#6ab055'][i % 4] }, [x, z], rnd() * 360, yAt(d) - 0.3); }
    let k = 40;
    for (let i = 0; i < 26; i++) { const a = (rnd() - 0.5) * 1.6, d = 165 + rnd() * 60; const x = Math.sin(a) * d, z = Math.cos(a) * d;
      place(g, 'cottage', { w: 12, d: 10, storeys: rnd() < 0.7 ? 2 : 1, wall: WALLS[k % 7], roof: ROOFS[(k * 3) % 7], shutter: SHUTTERS[k % 5], door: DOORS[k % 5], seed: k++, sideBeams: false, lit: C.lit }, [x, z], 180 + a / 0.01745 + (rnd() - 0.5) * 30, -HH); }
    place(g, 'hill', { r: 62, h: 26, color: '#86c460' }, [90, 260], 0, -HH - 0.5); place(g, 'castle', {}, [90, 256], 200, -HH + 24.5); anchors.castle = [90, -HH + 40, 260];
    for (let i = 0; i < 30; i++) { const x = (rnd() - 0.5) * 420, z = 150 + rnd() * 160; place(g, rnd() < 0.3 ? 'pine' : 'tree', { scale: 1.2 + rnd() * 0.8, seed: i + 90, leaf: '#5aa64a' }, [x, z], rnd() * 360, -HH); }
    for (const [x, z, r, h, c] of [[-220, 150, 90, 30, '#8cc866'], [240, 120, 80, 26, '#93cf6c'], [-160, -200, 110, 40, '#7cbd58'], [180, -220, 100, 36, '#86c460']]) place(g, 'hill', { r, h, color: c }, [x, z], 0, -HH - 0.5);
    for (let i = 0; i < 12; i++) (P.clouds ?? !night ? place : skip)(g, 'cloud', { scale: 1.8 + rnd() * 1.8, seed: i + 1 }, [-240 + i * 44 + (rnd() - 0.5) * 30, (i % 2 ? -1 : 1) * (150 + rnd() * 80)], rnd() * 360, 50 + rnd() * 40);
    const door = [0, 0, TZ + U.door[2]];
    Object.assign(anchors, { tower: [0, 0, TZ], door, warden: [3.6, 0, door[2] + 1.5], path: [0, 0, door[2] + 10], crowd: [10, 0, door[2] + 9], flags: [-15, 0, 9],
      ledge: [0, U.ledgeY, TZ + U.ledgeR], ledge_y: [0, U.ledgeY, 0], top: [0, U.top[1], TZ], center: [0, 0, door[2] + 6], spot_l: [-3.5, 0, door[2] + 5], spot_r: [3.5, 0, door[2] + 5],
      chute_l: U.chuteEnds[1] ? [U.chuteEnds[0][0], 0, TZ + U.chuteEnds[0][2]] : door, chute_r: U.chuteEnds[1] ? [U.chuteEnds[1][0], 0, TZ + U.chuteEnds[1][2]] : door, town: [0, -HH, 190] });
    return { bounds: { x0: -260, x1: 260, z0: -260, z1: 320, h: 220 } };
  }
  return { bounds: { x0: -90, x1: 90, z0: -120, z1: 60, h: 60 } };
}
