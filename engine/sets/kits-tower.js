// The Great Tower's inside (kits.js 'tower.floor'): one round stone floor of the climb, bright storybook day.
// A ring of stone wall (hidden segment by segment when the camera stands outside it, so wide shots can look in), a
// stone-flag floor, a spiral stair hugging the wall up through a wooden ceiling, arrow-slit windows with soft
// sunbeams, a red quit rope and a chute mouth, and one trap set by `trap`:
//   stairs   just the room and its stair (the first steps, the race up)
//   tip      a wooden floor on a centre hinge over a dark pit (params.tip, radians; < 0 tips toward the +x chute)
//   fold     a straight stone stair up to a back landing that folds flat into a slide (params.fold 0..1)
//   ladder   a high back ledge (y 8) with a rope ladder (params.up 0..1 = hauled up; params.rail: a rail along its edge)
//   ivy      the back wall: two columns of old handholds under an ivy curtain (params.ivy 1 covered .. 0 pulled away)
//   logs     a deep shaft with a stone pillar in it; swinging logs over the gaps (params.swing radians, one per log)
//   bridge   a deep shaft crossed by a plank bridge along z (params.gone 0..1 drops planks from the +z end)
//   door     the top landing: the round two-wheel door in a wall across the back (params.open, params.turn)
//   chamber  the top room behind the door: walls of carved paired marks, the beacon (params.lit), a small second
//            door at the back (params.glow), the rolled-open round door at the front
// Params: r (17; chamber 13: the tower narrows at the top), h (34; chamber 26): a tall hollow storey, the stair winding
// up the wall more than once; play (13): the radius the traps are laid out on (the shaft, the ladder ledge's front edge,
// the ivy pier, the door walls), so a bigger r or h widens and heightens the room round the same action; trap, stairs
// ('up' | 'down' | 'none'), rail (false: a handrail on the stair), wallH (ivy: the handhold pier's height, 16.4),
// beamY (logs: the beams the logs hang from, 11.9), sun (degrees round from +z where the slits light comes from,
// default 110), colors.{ wall, floor }. Upper storeys of slit windows (glowing, no beams) every 8 up the wall. Anchors: center, stair_foot, stair_top, quit, chute,
// window, plus the trap's own (see the end of towerFloor). Units: figures are 5.25 tall; facing 0 = +z.
import * as THREE from 'three';
import { plastic, matte, glow, rbox, cyl, shadowed, mulberry32 } from '../render/materials.js';
import { makeProp } from './props.js';
import { stoneMat, namesTexture } from './props-tower.js';

const D2R = Math.PI / 180;
const at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];

export function towerFloor(S, P) {
  const g = new THREE.Group(); g.name = 'TOWER_FLOOR';
  const trap = P.trap ?? 'stairs';
  const R = P.r ?? (trap === 'chamber' ? 13 : 17), H = P.h ?? (trap === 'chamber' ? 26 : 34), play = P.play ?? 13;
  const anchors = { center: [0, 0, 0], spot_l: [-3.5, 0, 2], spot_r: [3.5, 0, 2] }, practicals = [], walls = [];
  const place = (kind, params, x, z, facing = 0, y = 0, name) => { const p = makeProp(kind, params); p.position.set(x, y, z); p.rotation.y = facing * D2R; if (name) p.name = name; return p; };
  const wallCol = P.colors?.wall ?? '#cfc6b6';
  const shaft = trap === 'logs' || trap === 'bridge', shaftR = play * 0.58;
  const stairs0 = P.stairs ?? (trap === 'door' || trap === 'chamber' ? 'down' : trap === 'fold' || trap === 'ladder' || trap === 'ivy' ? 'none' : 'up'), stairs = stairs0;

  // ---- the floor (a ring around the shaft, or solid), with a stairwell gap when the stair goes down
  const fm = stoneMat(P.colors?.floor ?? '#bfb6a6', [R / 3, R / 3], 71);
  const floorShape = new THREE.Shape(); floorShape.absarc(0, 0, R + 0.4, 0, Math.PI * 2, false);
  if (shaft) { const h = new THREE.Path(); h.absarc(0, 0, shaftR, 0, Math.PI * 2, true); floorShape.holes.push(h); }
  const stairA0 = (P.stairStart ?? 200) * D2R, steps = Math.ceil(H / 0.62), dA = ((270 / 21) * D2R * (13 - 1.85)) / (R - 1.85); // 2.5 of wall per tread
  const stairBase = stairs0 === 'down' ? stairA0 + 270 * D2R - steps * dA : stairA0, stairEnd = stairBase + steps * dA; // tread k at stairBase + (k + 0.5) dA
  const bandHole = (a0, a1, zs = -1) => { const h = new THREE.Path(), r0 = R - 3.7, r1 = R + 0.1; // an annular sector (shape coords: x, zs * z)
    h.moveTo(Math.sin(a0) * r0, zs * Math.cos(a0) * r0); for (let k = 0; k <= 12; k++) { const a = a0 + ((a1 - a0) * k) / 12; h.lineTo(Math.sin(a) * r1, zs * Math.cos(a) * r1); }
    for (let k = 12; k >= 0; k--) { const a = a0 + ((a1 - a0) * k) / 12; h.lineTo(Math.sin(a) * r0, zs * Math.cos(a) * r0); } h.closePath(); return h; };
  if (stairs === 'down') floorShape.holes.push(bandHole(stairEnd - 100 * D2R, stairEnd + 4 * D2R));
  const tipX = 2.4, tipZ = 0.5, tipW = 9.2, tipD = 7.2; // the tipping floor sits in a pit (shape coords: x, -z)
  if (trap === 'tip') { const h = new THREE.Path(); h.moveTo(tipX - tipW / 2, -(tipZ - tipD / 2)); h.lineTo(tipX - tipW / 2, -(tipZ + tipD / 2)); h.lineTo(tipX + tipW / 2, -(tipZ + tipD / 2)); h.lineTo(tipX + tipW / 2, -(tipZ - tipD / 2)); h.closePath(); floorShape.holes.push(h); }
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(floorShape, 48), fm);
  { const uv = floor.geometry.attributes.uv, pos = floor.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 6, pos.getY(i) / 6); }
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = 'FLOOR'; g.add(floor);
  if (shaft) { // the shaft: a dark stone well down, its far bottom catching a little light
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(shaftR, shaftR, 46, 40, 1, true), stoneMat('#8f877c', [8, 8], 72, THREE.BackSide)); sw.position.y = -23; g.add(sw);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(shaftR, 0.35, 8, 48), stoneMat('#a89f90', [10, 1], 73)); lip.rotation.x = Math.PI / 2; lip.position.y = -0.1; g.add(lip);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(shaftR, 40), matte('#3a342e', 0.95)); bot.rotation.x = -Math.PI / 2; bot.position.y = -45; g.add(bot);
    const fog = new THREE.Mesh(new THREE.CircleGeometry(shaftR - 0.2, 40), new THREE.MeshBasicMaterial({ color: '#20242c', transparent: true, opacity: 0.55, depthWrite: false })); fog.rotation.x = -Math.PI / 2; fog.position.y = -9; g.add(fog);
  }

  // ---- the wall: segments of an inside-facing stone ring, each with its own stair steps and windows
  const N = 20, wm = trap === 'chamber' ? (() => { const t = namesTexture(P.seed ?? 7); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, (H + 1.2) / 4.1); return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.85, clearcoat: 0.05, side: THREE.BackSide }); })()
    : stoneMat(wallCol, [(3 * R) / 13, (H + 1) / 5], 74, THREE.BackSide);
  const segs = [];
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, am = a0 + Math.PI / N, sg = new THREE.Group(); sg.name = `WALL_${i}`;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H + 1.2, 4, 1, true, a0, (Math.PI * 2) / N + 0.004), wm); m.position.y = (H + 1.2) / 2 - 0.1; m.receiveShadow = true; sg.add(m);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.2, R + 1.2, H + 1.2, 4, 1, true, a0, (Math.PI * 2) / N + 0.004), stoneMat(wallCol, [(3 * R) / 13, (H + 1) / 5], 75)); ob.position.y = m.position.y; sg.add(ob); // the outer face
    const [nx, nz] = [-Math.sin(am), -Math.cos(am)], [lx, lz] = at(am, R);
    sg.userData.hide = { normal: [nx, 0, nz], line: [lx, 0, lz] }; sg.userData.mergeOwn = true;
    g.add(sg); walls.push(sg); segs.push(sg);
  }
  const segOf = (a) => segs[Math.floor((((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / ((Math.PI * 2) / N)) % N];
  // stone courses on the inside, every 4.5 (a slightly darker ring band), part of each segment
  const sm = stoneMat('#bdb4a4', [1, 1], 76);
  for (let y = 4.5; y < H; y += 4.5) for (let i = 0; i < N; i++) { const am = ((i + 0.5) / N) * Math.PI * 2, [x, z] = at(am, R - 0.15);
    const b = rbox((2 * Math.PI * R) / N + 0.1, 0.45, 0.35, sm, 0.05); b.position.set(x, y, z); b.rotation.y = am; segs[i].add(b); }

  // ---- the spiral stair (cantilevered steps along the wall), up through the ceiling or down through the floor
  if (stairs !== 'none') {
    const stm = stoneMat('#c9c0b0', [1, 1], 77);
    for (let k = 0; k < steps; k++) {
      const a = stairBase + (k + 0.5) * dA, y = stairs === 'up' ? (k + 1) * 0.62 : -(steps - k - 1) * 0.62;
      const [x, z] = at(a, R - 1.85);
      const st = shadowed(rbox(1.75, 0.5, 3.6, stm, 0.08)); st.position.set(x, y - 0.25, z); st.rotation.y = a; segOf(a).add(st);
      if (stairs === 'up' && k === 0) anchors.stair_foot = [...(() => { const [fx, fz] = at(a - dA * 1.5, R - 2.2); return [fx, 0, fz]; })()];
    }
    // optional handrail (params.rail): iron posts on the stair's inner edge and a wooden rail 2.6 above the treads,
    // in pieces per step so it hides with its wall segment (a figure on the stair can grip it: see anchors.rail_<k>)
    if (P.rail) {
      const rr = R - 3.4, hR = 2.6, iron = matte('#3b3a3e', 0.6), wd = plastic('#7a5232', { roughness: 0.55, clearcoat: 0.2 });
      const top = (k) => (stairs === 'up' ? (k + 1) * 0.62 : -(steps - k - 1) * 0.62);
      const helixY = (u) => top(0) + hR + (u - 0.5) * 0.62;
      const pt = (u) => { const a = stairBase + u * dA, [x, z] = at(a, rr); return new THREE.Vector3(x, helixY(u), z); };
      const bar = (pa, pb, r, m) => { const d = new THREE.Vector3().subVectors(pb, pa), c = cyl(r, r, d.length(), m, 10);
        c.position.copy(pa).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return c; };
      for (let k = 0; k < steps; k++) {
        const u0 = k === 0 ? 0.1 : k, u1 = k + 1, mid = stairBase + (k + 0.5) * dA;
        segOf(mid).add(bar(pt(u0), pt(u1), 0.13, wd));
        if (k % 2 === 0) { const a = stairBase + (k + 0.5) * dA, [x, z] = at(a, rr), yT = top(k);
          const post = cyl(0.08, 0.08, helixY(k + 0.5) - yT, iron, 8); post.position.set(x, (helixY(k + 0.5) + yT) / 2, z); segOf(a).add(post);
          anchors['rail_' + k] = [x, helixY(k + 0.5), z]; }
      }
      const a0 = stairBase + 0.1 * dA, [nx, nz] = at(a0, rr), newel = cyl(0.14, 0.16, helixY(0.1) + 0.15 - top(0) + 0.5, iron, 10);
      newel.position.set(nx, top(0) - 0.5 + (helixY(0.1) + 0.15 - top(0) + 0.5) / 2, nz); segOf(a0).add(newel);
    }
    const aTop = stairEnd - dA * 0.5, [tx, tz] = at(aTop, R - 1.85);
    anchors.stair_top = stairs === 'up' ? [tx, H, tz] : [tx, 0, tz];
    if (stairs === 'down') { const [bx, bz] = at(stairEnd + 10 * D2R, R - 2.6); anchors.stair_foot = [bx, 0, bz]; }
  }

  // ---- the ceiling (the next floor's planks) with the stairwell gap; the chamber gets a beamed roof with an oculus
  let ceiling = null;
  if (P.ceiling !== false) {
    const cs = new THREE.Shape(); cs.absarc(0, 0, R + 0.2, 0, Math.PI * 2, false);
    if (stairs === 'up') cs.holes.push(bandHole(stairEnd - 100 * D2R, stairEnd + 4 * D2R, 1));
    if (trap === 'chamber') { const o = new THREE.Path(); o.absarc(0, 0, 3.4, 0, Math.PI * 2, true); cs.holes.push(o); }
    if (shaft) { const o = new THREE.Path(); o.absarc(0, 0, shaftR * 0.85, 0, Math.PI * 2, true); cs.holes.push(o); }
    const cg = new THREE.ShapeGeometry(cs, 48);
    ceiling = new THREE.Mesh(cg, plastic('#8a6038', { roughness: 0.7, clearcoat: 0.1, side: THREE.DoubleSide })); ceiling.rotation.x = Math.PI / 2; ceiling.position.y = H + (trap === 'chamber' ? 1 : 0); ceiling.name = 'CEILING';
    for (let x = -R + 4; x <= R - 4; x += 3.2) { const len = 2 * Math.sqrt(Math.max(0, (R - 3.9) ** 2 - x * x)); if (len < 2) continue; const bm = rbox(0.7, 0.7, len, plastic('#5a3b26', { roughness: 0.7, clearcoat: 0.1 }), 0.06); bm.position.set(x, 0, 0.35); bm.rotation.x = -Math.PI / 2; ceiling.add(bm); }
    if (trap !== 'chamber') { // the floor above, dark through the stairwell (and shaft) gaps instead of showing sky (local -z = up)
      const dark = new THREE.MeshBasicMaterial({ color: '#17120e', side: THREE.DoubleSide });
      const well = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.2, R + 0.2, 6, 40, 1, true), dark); well.rotation.x = Math.PI / 2; well.position.z = -3; ceiling.add(well);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(R + 0.2, 40), dark); cap.position.z = -6; ceiling.add(cap);
    }
    ceiling.userData.hide = { normal: [0, -1, 0], line: [0, ceiling.position.y, 0] }; g.add(ceiling);
    if (trap === 'chamber') { const sky = new THREE.Mesh(new THREE.CircleGeometry(3.6, 32), glow('#ffb47a', 1.2)); sky.rotation.x = Math.PI / 2; sky.position.y = H + 3; g.add(sky); }
  }

  // ---- arrow-slit windows on the sun side, each with a soft sunbeam into the room (and a window practical)
  const sun = (P.sun ?? 110) * D2R, warm = trap === 'door' || trap === 'chamber' || P.sunset;
  const paneCol = warm ? '#ffcf8a' : '#fff4d8';
  for (const [da, y] of [[-34, 6.2], [0, 7.4], [34, 6.0]].map(([d, y]) => [d * D2R, Math.min(y, H - 3)])) {
    const a = sun + da, [x, z] = at(a, R - 0.05), seg = segOf(a);
    const fr = rbox(1.6, 3.6, 0.5, stoneMat('#a89f90', [1, 1], 78), 0.1); fr.position.set(x, y, z); fr.rotation.y = a; seg.add(fr);
    const pane = rbox(0.9, 2.8, 0.3, glow(paneCol, 1.8), 0.08); const [px, pz] = at(a, R - 0.25); pane.position.set(px, y, pz); pane.rotation.y = a; seg.add(pane);
    const beam = place('sunbeam', { len: R * 1.9, w: 2.4, tilt: 52, color: paneCol, k: warm ? 0.1 : 0.11 }, px, pz, a / D2R + 180, y + 0.6); g.add(beam);
    practicals.push({ name: 'window', kind: 'window', pos: [x, y, z], normal: [-Math.sin(a), 0, -Math.cos(a)], size: [0.9, 2.8], color: paneCol, on: true, mats: [pane.material] });
    if (da === 0) anchors.window = [px * 0.9, y, pz * 0.9];
  }

  // upper storeys of slits (glow only, no beams): they show how far the room goes up
  for (let y = 15, row = 0; y < H - 4; y += 8, row++) for (const d of [-60, 0, 60]) {
    const a = sun + (d + 35 * (row + 1)) * D2R, [x, z] = at(a, R - 0.05), seg = segOf(a);
    const fr = rbox(1.4, 3.2, 0.5, stoneMat('#a89f90', [1, 1], 78), 0.1); fr.position.set(x, y, z); fr.rotation.y = a; seg.add(fr);
    const pane = rbox(0.8, 2.5, 0.3, glow(paneCol, 1.4), 0.08); const [px, pz] = at(a, R - 0.25); pane.position.set(px, y, pz); pane.rotation.y = a; seg.add(pane);
  }

  // ---- the quit rope and a chute mouth (every floor has both)
  const qa = (P.quitAt ?? (trap === 'ivy' ? 140 : 60)) * D2R, [qx, qz] = at(qa, R - 0.6);
  segOf(qa).add(place('quitRope', { len: 5.5 }, qx, qz, qa / D2R + 180, 0, 'quit')); { const [ax, az] = at(qa, R - 2.2); anchors.quit = [ax, 0, az]; }
  if (trap !== 'door' && trap !== 'chamber') { const ca = (P.chuteAt ?? (trap === 'tip' ? 90 : 300)) * D2R, [cx, cz] = at(ca, R - 0.35);
    segOf(ca).add(place('chuteMouth', {}, cx, cz, ca / D2R + 180, 0, 'chute')); const [ax, az] = at(ca, R - 2.6); anchors.chute = [ax, 0, az]; }

  // ---- the trap
  const dyn = (p, name) => { p.name = name; p.userData.dynamic = true; g.add(p); return p; };
  if (trap === 'tip') {
    // the floor tips about its long hinge (along z): params.tip < 0 drops the +x side toward the chute wall
    dyn(place('tipFloor', { w: 9, d: 7, tip: P.tip ?? 0 }, tipX, tipZ, 0), 'tipFloor'); anchors.tip = [tipX, 0.4, tipZ];
    const pit = new THREE.Mesh(new THREE.BoxGeometry(tipW, 9, tipD), new THREE.MeshBasicMaterial({ color: '#17120e', side: THREE.BackSide })); pit.position.set(tipX, -4.5, tipZ); g.add(pit);
  } else if (trap === 'fold') {
    dyn(place('foldStairs', { n: 9, run: 0.85, rise: 0.6, w: 3.6, fold: P.fold ?? 0 }, 0, 5.2, 0), 'foldStairs');
    const ld = R - 0.1 - 2.5; // from the stair head (z -2.5) back into the wall
    const land = shadowed(rbox(11, 5.4, ld, stoneMat('#bdb4a6', [3, 2], 79), 0.1)); land.position.set(0, 2.7, -2.5 - ld / 2); g.add(land);
    anchors.fold_foot = [0, 0, 6.4]; anchors.fold_top = [0, 5.4, -3.6];
  } else if (trap === 'ladder') {
    const z0 = -play * 0.35; // the ledge's front edge
    const ledge = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 0.8, 40, 1, false, Math.PI / 2, Math.PI), stoneMat('#bdb4a6', [4, 1], 80)); ledge.position.set(0, 7.6, z0); ledge.scale.z = (R - 0.4 + z0) / (R - 0.1); g.add(ledge);
    for (const x of [-6, 0, 6]) { const c = shadowed(rbox(1.2, 7.6, 1.2, stoneMat('#b0a796', [1, 2], 81), 0.1)); c.position.set(x, 3.8, z0 - 0.6); g.add(c); }
    if (P.rail) { // params.rail: a wooden rail along the ledge's front edge on iron posts, with a gap for the ladder head
      const iron = matte('#3b3a3e', 0.6), wd = plastic('#7a5232', { roughness: 0.55, clearcoat: 0.2 }), zR = z0 - 0.2;
      for (const s of [-1, 1]) {
        const x0 = s * 1.1, x1 = s * (R - 1.2), len = Math.abs(x1 - x0), n = Math.round(len / 2.2);
        const bar = cyl(0.13, 0.13, len, wd, 10); bar.rotation.z = Math.PI / 2; bar.position.set((x0 + x1) / 2, 10.6, zR); g.add(bar);
        for (let k = 0; k <= n; k++) { const p = cyl(0.08, 0.08, 2.6, iron, 8); p.position.set(x0 + ((x1 - x0) * k) / n, 9.3, zR); g.add(p); }
      }
    }
    dyn(place('ropeLadder', { len: 7.8, up: P.up ?? 0 }, 0, z0 + 0.25, 0), 'ladder');
    anchors.ladder_foot = [0, 0, z0 + 1.6]; anchors.ladder_top = [0, 8, z0 - 1.5];
  } else if (trap === 'ivy') {
    const wz = -play + 1.5, hw = Math.min(P.wallH ?? 16.4, H - 0.6), pd = R - 0.1 - (play - 0.6);
    dyn(place('handholdWall', { w: 7, h: hw, ivy: P.ivy ?? 1 }, 0, wz, 0), 'ivyWall');
    if (pd > 0.3) { const pier = shadowed(rbox(8.6, hw + 0.6, pd, stoneMat(wallCol, [2, (hw + 0.6) / 5], 84), 0.1)); pier.position.set(0, (hw + 0.6) / 2, -(play - 0.6) - pd / 2); g.add(pier); }
    anchors.wall_foot = [0, 0, -play + 4]; anchors.wall_l = [-1.1, 0, -play + 2.4]; anchors.wall_r = [1.1, 0, -play + 2.4];
  } else if (trap === 'logs') {
    const pil = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.6, 46, 20), stoneMat('#b8af9f', [2, 10], 82))); pil.position.y = -23; g.add(pil);
    const top = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.5, 24), stoneMat('#c9c0b0', [1, 1], 83))); top.position.y = -0.25; g.add(top);
    const sw = [].concat(P.swing ?? [0.5, -0.4]);
    // each log hangs at body height (centre y 3.2) over a gap, on long ropes from a beam just under the ceiling
    const yB = P.beamY ?? 11.9; // the logs' pivot (their own short beams sit on it); two long beams across the room carry them
    [shaftR * 0.55, -shaftR * 0.55].forEach((z, i) => {
      dyn(place('swingLog', { len: 4.2, r: 0.75, drop: 3.2, hang: yB - 3.2 - 0.75, swing: sw[i] ?? 0 }, 0, z, 0, 0), `log${i + 1}`);
      const L = 2 * Math.sqrt(R * R - z * z) + 0.8, bm = shadowed(rbox(L, 0.9, 1.0, plastic('#5a3b26', { roughness: 0.7, clearcoat: 0.1 }), 0.08)); bm.position.set(0, yB + 0.7 + 0.45, z); g.add(bm);
    });
    anchors.log_start = [0, 0, shaftR + 1.6]; anchors.pillar = [0, 0, 0]; anchors.log_far = [0, 0, -shaftR - 1.4];
  } else if (trap === 'bridge') {
    dyn(place('plankBridge', { len: shaftR * 2 + 1.2, w: 2.8, n: 16, gone: P.gone ?? 0 }, 0, 0, 0), 'bridge');
    anchors.bridge_a = [0, 0, shaftR + 1.6]; anchors.bridge_mid = [0, 0, 0]; anchors.bridge_b = [0, 0, -shaftR - 1.6];
  } else if (trap === 'door') {
    const dz = -play * 0.5; dyn(place('roundDoor', { r: 5, open: P.open ?? 0, turn: P.turn ?? 0, wallW: 2 * R + 4, wallH: H + 1 }, 0, dz, 0), 'roundDoor');
    anchors.door = [0, 0, dz + 3]; anchors.wheel_l = [-7.2, 0, dz + 2.6]; anchors.wheel_r = [7.2, 0, dz + 2.6]; anchors.landing = [0, 0, play * 0.35];
  } else if (trap === 'chamber') {
    const bc = dyn(place('beacon', { lit: P.lit ?? 0, r: 1.9 }, 0, -4.5, 0), 'beacon');
    practicals.push({ name: 'beacon', kind: 'fire', pos: [0, 4, -4.5], color: '#ff9a3a', on: (P.lit ?? 0) > 0.05, mats: bc.userData.glow ?? [] });
    dyn(place('smallDoor', { glow: P.glow ?? 1 }, 0, -R + 0.9, 0), 'door2');
    dyn(place('roundDoor', { r: 5, open: 1, wallW: 2 * R + 4, wallH: H + 1 }, 0, play * 0.55, 180), 'roundDoor');
    anchors.beacon = [0, 0, -4.5]; anchors.door2 = [0, 0, -R + 3]; anchors.names = [-R * 0.6, 3, -R * 0.55]; anchors.doorway = [0, 0, play * 0.55 - 2.5];
  }
  const B = R + 18;
  return { group: g, walls, ceiling, practicals, anchors, bounds: { x0: -B, x1: B, z0: -B, z1: B, h: H + 24 } };
}
