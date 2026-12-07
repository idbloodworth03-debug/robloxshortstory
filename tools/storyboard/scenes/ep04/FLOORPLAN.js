// FLOORPLAN (Part 4 "Never Dark", story v2 as approved; a layout map, never a video frame): BOTH sets from straight above
// (orthographic), walls cut at CUT height with a clipping plane (Sims-style "walls down"), evenly lit, one scale for both.
// A local three.js render with a 2D overlay; not AI output.
//   Panel A (top left): the apartment (lib/ep04-set.js makeApartmentP4), north up, as Part 3's plan (scenes/ep03/
//     FLOORPLAN.js): Milo's room, the entry hall and the front door at the TOP, Brody's door on the RIGHT wall, the bare
//     living-room window on the LEFT wall (it faces WEST, onto the street). Part 4 adds the front door (a real opening, the
//     leaf opens inward) and the building corridor behind it (its light dead since Part 1). The set in B08's state (the
//     phones gone, the flashlight standing on the TV); the front door drawn open inward as the boys leave.
//   Panel B (bottom): the laundromat across the street (lib/ep04-set.js makeLaundromat: its own world, LAUND
//     coordinates), TURNED a quarter so its glass front faces EAST, toward the apartment (so north stays up on both: the
//     washers on the south wall, the dryers on the north wall, the back wall to the west), with the sidewalk, the light's
//     clean edge, the curb and the black street. The chairs placed as the shots place them (lib/ep04-shots-laund.js
//     placeMiloChair / TABLE_SPOTS).
//   The figure: the monster (red), frozen in Brody's doorway in Part 3's freeze pose (makeFrozenGuest: ep03-guest-pose.js,
//     unchanged), feet on his threshold: where it is from B01 to B08 and after (nothing of it on screen after the cut on
//     'One', 30.43 s). The boys are 2D marks (white ring Milo, green dot Brody), one per staging the shots use.
// Drawn on top (2D overlay): the marks (doors and their swing, the window and which way it faces, the TV and the propped
// flashlight's beam on it, Milo's held beam B01-B07, the couch and coffee table, the corridor's dead lamp; the
// laundromat's door, window, washers, dryers and the running dryer, the table, the chairs, the outlet, the breaker box,
// the lit strip, the clean edge, the curb, the black street), the boys' route (front door -> corridor -> out; in from
// the street -> the glass door -> the table), Brody's last step past the light's edge and the slide he leaves, every
// Part 4 setup camera S01..S15 read from the shot modules' exported CAMERA {pos, target, fov (vertical, 9:16)} as a
// wedge (apex = the lens, opening = the horizontal fov, pointing at the target), coloured by the light of its beats; a
// second lens inside a setup (S09's CAMERA.b13) gets its own smaller dashed wedge; a push-in (CAMERA.end: S13, S14) an
// arrow from the start lens to the end lens; a lens beyond the plan's edge (S07: 12 behind the corridor's back wall)
// a long wedge from its true apex, clipped at the panel edge, with a hollow marker where it enters. Labels are placed
// automatically. A side column: where the two sets are (schematic), the monster's rules, the light, the marks.
//   cd tools/storyboard && node render.js ../../series/dont-open-the-door/ep04/storyboard scenes/ep04/FLOORPLAN.js:1800x2250
// params: { cut (wall cut height, 5.4), labels (0 = no overlay), report (1 = camera + label checks to stderr) }
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { metalEnv } from '../../lib/helpers-g4.js';
import { LAYOUT } from '../../lib/set.js';
import { COORDS, COFFEE_TABLE, MILO_BEAM_SPOT, guestPointsP3 } from '../../lib/ep03-set.js';
import {
  makeApartmentP4, makeLaundromat, makeFrozenGuest, p4State, SETUPS_P4, COORDS_P4, LAUND, SPOTS_L, FLASHLIGHT_TV, PROP_AIM,
  PROP_CONE, BULB_HELD, BEAM_AIM, BRODY_SPOT, DOORS, V, ON_SCREEN_LIMIT_P4,
} from '../../lib/ep04-set.js';
import { TABLE_SPOTS, placeMiloChair } from '../../lib/ep04-shots-laund.js';

const IDS = Object.keys(SETUPS_P4).sort();   // S01..S15
const SHOT_ASPECT = 9 / 16;                  // every shot is 1080x1920: CAMERA.fov is the vertical fov
const CUT = 5.4;                             // walls cut here (a figure is 5.25 tall)
const FIG = 5.25;
const S = 38;                                // pixels per world unit, both panels
// canvas layout (1800 x 2250)
const HEADER = 104;
const PA = { x: 12, y: 112, X0: -14.2, X1: 14.3, Z0: -20.6, Z1: 11.0 };            // apartment: world x / z range
const PB = { x: 20, y: 1328, z0: -32.5, z1: 13.8, xTop: 8.6, xBot: -8.6 };        // laundromat: LOCAL z range (west->east), local x (north->south)
const NOTES = { x: 1110, y: 112, w: 678, h: 1204 };
const BAND = 260;                            // legend + shot key at the bottom
// the light of each setup's beats (the wedge colour)
const GROUP = { S01: 'beam', S02: 'beam', S03: 'beam', S04: 'beam', S05: 'beam', S06: 'night', S07: 'night', S08: 'laund', S09: 'laund',
  S10: 'laund', S11: 'laund', S12: 'laund', S13: 'laund', S14: 'laund', S15: 'edge' };
const COL = { beam: '#ffd04a', night: '#c59bff', laund: '#4fd6ff', edge: '#ff9a3c' };
const GROUP_LABEL = { beam: 'the flashlight beam (B01-B08)', night: 'night: the bare window, the dead corridor (B06-B08)', laund: 'the laundromat, shadowless (B09-B16)', edge: 'the sidewalk at the light edge (B17-B18)' };
const RED = '#ff3b3b', DOOR = '#eef6ff', FURN = '#ffe2a8', MILO_C = '#f4f4f4', BRODY_C = '#7dff8a', BEAM_C = '#ffd98a', WIN_C = '#9fe3ff', PATH_C = '#ffffff', EDGE_C = '#fff6c8';
const SHORT = {
  S01: "Brody's doorway wide (Part 3's S19)", S02: 'the close: his shadow edge, its fingers', S03: 'Milo lifts the light (Part 3 S20)',
  S04: "side-on: 'That's my room.'", S05: 'wide, kitchen side: the TV prop', S06: 'the bare window: the far glow',
  S07: 'the front door from the corridor', S08: 'the glass door from inside', S09: 'the white floor: no shadow',
  S10: 'the outlet: two phones charging', S11: 'the folding-table two-shot', S12: 'out the window: theirs goes dark',
  S13: 'high wide from the back corner', S14: 'Milo close, looking up', S15: 'the sidewalk: the slide on the line',
};

// ---- the plan's geometry: world (x, z) -> canvas, and the laundromat's placement in that one world
const LEFT = PA.X0 - PA.x / S, TOP = PA.Z0 - PA.y / S;                           // world x / z at the canvas's top-left corner
const LT = { x: LEFT + PB.x / S - PB.z0, z: TOP + PB.y / S + PB.xTop };          // the laundromat group's world position
// local (lx, lz) -> world: rotated a quarter about y (world x = lz + LT.x, world z = -lx + LT.z): its front (+z) faces east
const L2W = (lx, lz) => [LT.x + lz, LT.z - lx];
const C = (x, z) => [(x - LEFT) * S, (z - TOP) * S];                             // world -> canvas px
const CL = (lx, lz) => C(...L2W(lx, lz));                                         // laundromat local -> canvas px
const RECT_A = [PA.x, PA.y, PA.x + (PA.X1 - PA.X0) * S, PA.y + (PA.Z1 - PA.Z0) * S];
const RECT_B = [PB.x, PB.y, PB.x + (PB.z1 - PB.z0) * S, PB.y + (PB.xTop - PB.xBot) * S];

// where a lens stands: null = where a person could stand; else a short note (a hollow apex)
function whereA([x, y, z]) {
  const inR = (x0, x1, z0, z1) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  if (y <= 0 || y >= LAYOUT.wallH) return 'above the ceiling or under the floor';
  if (inR(-3.6, 3.6, -14, -4) || inR(-12, 7, -4, 10)) return null;                       // entry hall, living room
  if (inR(-12.35, 7.35, -18.85, -14.35)) return null;                                      // the corridor
  if (z < -18.85) return "behind the corridor's back wall (S07's wild wall)";
  if (inR(-12.35, 7.35, -14.35, 10.35)) return 'inside a wall or a room off the plan';
  return 'outside the apartment';
}
function whereB([x, y, z]) {
  if (z < LAUND.zBack - LAUND.wallT) return "behind the laundromat's back wall (S13's wild wall)";
  if (x > LAUND.x0 && x < LAUND.x1 && z < 0 && z > LAUND.zBack) return y > 0 && y < LAUND.ceilY ? null : 'above the ceiling';
  return null;                                                                            // the sidewalk or the street: open air
}

// coarse samples of a figure's footprint from above (world points every ~0.8 along its meshes' centres + corners)
function bodyLine(fig) {
  const out = [];
  fig.updateMatrixWorld(true);
  fig.traverse((o) => { if (!o.isMesh || !o.visible) return; const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) return;
    const c = b.getCenter(V()); out.push(c);
    const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; if (sx > 1.2 || sz > 1.2) for (const [u, w] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out.push(V(b.min.x + u * sx, c.y, b.min.z + w * sz)); });
  const keep = []; for (const p of out) if (!keep.some((k) => Math.hypot(k.x - p.x, k.z - p.z) < 0.6)) keep.push(p);
  return keep;
}

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x23272e);
  renderer.localClippingEnabled = true;
  const cut = [new THREE.Plane(V(0, -1, 0), params.cut ?? CUT)];
  const clipAll = (root) => root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    for (const m of [].concat(o.material)) { m.clippingPlanes = cut; m.side = THREE.DoubleSide; m.clipShadows = true; }
  });

  // ---- A: the apartment in B08's state after the prop (phones gone, the flashlight on the TV), the front door open inward
  const apt = makeApartmentP4('B08', { t: 3.0 });
  const ud = apt.userData;
  for (const c of ud.ceilingLights || []) c.visible = false;
  if (ud.shelf) ud.shelf.visible = false;
  const FRONT_OPEN = 1.05;   // the set's B08 hold (S07 cheats it wider for its own lens)
  if (ud.frontDoor) ud.frontDoor.setOpen(FRONT_OPEN);
  clipAll(apt);
  scene.add(apt);
  // ---- B: the laundromat (B12's state: the phones charging at the outlet, the basket on the spare chair), turned and placed
  const L4 = makeLaundromat(p4State('B12', 1.0));
  placeMiloChair(L4);
  L4.rotation.y = Math.PI / 2; L4.position.set(LT.x, 0, LT.z);
  clipAll(L4);
  scene.add(L4);
  // ---- the monster: frozen in Brody's doorway (Part 3's freeze pose, unchanged), feet on his threshold
  const guest = makeFrozenGuest(scene);
  scene.updateMatrixWorld(true);

  // ---- light: even, from above (a plan, not a frame)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a6058, 1.6));
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.3);
  const mid = V(LEFT + W / S / 2, 0, TOP + H / S / 2);
  sun.position.set(mid.x + 6, 40, mid.z + 9); sun.target.position.copy(mid); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, far: 120 }); scene.add(sun);
  { const pm = new THREE.PMREMGenerator(renderer); metalEnv(scene, pm.fromScene(new RoomEnvironment(), 0.04).texture, 1.0); }

  // ---- the shot cameras (world for S01-S07, laundromat-local for S08-S15), the second lens, the push-ins
  const cams = [], missing = [];
  for (const id of IDS) {
    try {
      const m = await import(`./${id}.js`);
      const c = m.CAMERA, panel = SETUPS_P4[id].place === 'apartment' || SETUPS_P4[id].place === 'corridor' ? 'A' : 'B';
      if (!(c && Array.isArray(c.pos) && Array.isArray(c.target))) { missing.push(`${id} (no numeric CAMERA)`); continue; }
      const end = c.end && Array.isArray(c.end.pos) ? c.end : null;
      cams.push({ id, label: id, panel, pos: c.pos, target: c.target, fov: c.fov, end, group: GROUP[id], beats: SETUPS_P4[id].beats });
      if (c.b13 && Array.isArray(c.b13.pos)) cams.push({ id, label: `${id} b13`, panel, alt: true, pos: c.b13.pos, target: c.b13.target, fov: c.b13.fov, group: GROUP[id], beats: ['B13'] });
    } catch (e) { missing.push(`${id} (${String(e.message || e).slice(0, 60)})`); }
  }

  // ---- 3D points for the overlay
  const gp = guestPointsP3(guest);
  const gBox = new THREE.Box3().setFromObject(guest);
  const couch = new THREE.Box3().setFromObject(ud.couch);
  const leaf = (d) => { const Lf = ud.doors[d].leaf; return [Lf.localToWorld(V(-1.5, 0, 0)), Lf.localToWorld(V(1.5, 0, 0))]; };
  const fdLeaf = ud.frontDoor ? [ud.frontDoor.leaf.localToWorld(V(-1.9, 0, 0)), ud.frontDoor.leaf.localToWorld(V(1.9, 0, 0))] : null;
  const shots = {};
  for (const id of ['S04', 'S05', 'S06', 'S07', 'S09', 'S13', 'S15']) shots[id] = await import(`./${id}.js`);
  const D = {
    cams, missing, gp, gBox, couch, body: bodyLine(guest), leaves: { milo: leaf('milo'), brody: leaf('brody') }, fdLeaf,
    brody: { b01: V(...BRODY_SPOT), b04: V(...shots.S04.BRODY_S04), b05: V(...shots.S05.BRODY_S05.pos), b07: V(...shots.S06.BRODY_S06.pos), b08: V(...shots.S07.BRODY_S07.pos) },
    milo: { beam: MILO_BEAM_SPOT.clone(), tv: V(...shots.S05.MILO_TV.pos), door: V(...shots.S07.MILO_S07[''].pos) },
    laund: { floorHand: shots.S09.SPOTS_S09.brody, under: shots.S09.SPOTS_S09.milo, middle: shots.S13.MILO_MIDDLE, slide: shots.S15.SLIDE_S15 },
  };
  if (params.report) {
    const r2 = (a) => a.map((v) => +(+v).toFixed(2));
    console.error('FLOORPLAN cams ' + JSON.stringify(cams.map((c) => [c.label, c.panel, r2(c.pos), r2(c.target), c.fov, c.panel === 'A' ? whereA(c.pos) : whereB(c.pos)])));
    console.error('FLOORPLAN guest head ' + r2(gp.head.toArray()) + ' box ' + r2(gBox.min.toArray()) + ' .. ' + r2(gBox.max.toArray()) + ' | laund at ' + JSON.stringify(LT) + ' | rects ' + JSON.stringify([RECT_A, RECT_B].map((r) => r.map(Math.round))));
    if (missing.length) console.error('FLOORPLAN missing ' + missing.join(', '));
  }

  const camera = new THREE.OrthographicCamera(0, 0, 0, 0, 1, 200);
  const cw = W / S, ch = H / S, cx = LEFT + cw / 2, cz = TOP + ch / 2;
  Object.assign(camera, { left: -cw / 2, right: cw / 2, top: ch / 2, bottom: -ch / 2 });
  camera.position.set(cx, 60, cz); camera.up.set(0, 0, -1); camera.lookAt(cx, 0, cz);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);

  const overlay = (g, w, h) => {
    if (params.labels === 0) return;
    drawOverlay(g, w, h, D);
    if (params.report) console.error('FLOORPLAN labels ' + JSON.stringify(D.placed));
  };
  return { scene, camera, overlay, post: { grain: 0, vignette: 0 }, exposure: 1.0 };
}

// =================================================================================================== 2D overlay
// Order: the mask round the two panels, the header, panel A's marks, panel B's marks, the side column, the camera wedges;
// then EVERY label placed automatically inside its own panel (Part 3's placer: cost = distance + a nudge toward the
// preferred side + overlaps with other labels, marks and camera wedges); leaders under the labels, labels on top.
function drawOverlay(g, w, h, D) {
  const obstacles = [];
  const rr = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect(x, y, ww, hh, r); };
  const line = (pts, { color = '#fff', width = 2, dash = [], halo = 'rgba(0,0,0,0.65)' } = {}) => {
    for (const [c, lw] of halo ? [[halo, width + 3], [color, width]] : [[color, width]]) {
      g.strokeStyle = c; g.lineWidth = lw; g.setLineDash(dash); g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
    g.setLineDash([]);
  };
  const arrowHead = ([x0, y0], [x1, y1], color, size = 16) => {
    const a = Math.atan2(y1 - y0, x1 - x0);
    g.fillStyle = color; g.strokeStyle = 'rgba(0,0,0,0.65)'; g.lineWidth = 2; g.beginPath();
    g.moveTo(x1, y1); g.lineTo(x1 - size * Math.cos(a - 0.42), y1 - size * Math.sin(a - 0.42));
    g.lineTo(x1 - size * Math.cos(a + 0.42), y1 - size * Math.sin(a + 0.42)); g.closePath(); g.stroke(); g.fill();
  };
  const box4 = (x, y, r) => [x - r, y - r, x + r, y + r];
  const dot = ([x, y], r, fill, stroke = '#000', lw = 2.5) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); obstacles.push(box4(x, y, r + 2)); };
  const ring = ([x, y], r, color, lw = 3.5) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = lw + 3.5; g.stroke(); g.strokeStyle = color; g.lineWidth = lw; g.stroke(); obstacles.push(box4(x, y, r + 2)); };
  const num = (n, [x, y], r = 13, ringC = BRODY_C, fill = 'rgba(10,12,16,0.92)') => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.strokeStyle = ringC; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.25)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, y + 1);
    obstacles.push(box4(x, y, r + 1));
  };
  const rectStroke = (a, b, col, { dash = [8, 6], width = 2.5, fill = null } = {}) => {
    const x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]);
    if (fill) { g.fillStyle = fill; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    g.setLineDash(dash); g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = width + 3; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = col; g.lineWidth = width; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
    return [x0, y0, x1, y1];
  };
  const polyPath = (pts, color, { width = 4, dash = [14, 8], head = 18 } = {}) => {
    line(pts, { color, width, dash, halo: 'rgba(0,0,0,0.75)' });
    arrowHead(pts[pts.length - 2], pts[pts.length - 1], color, head);
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; for (let k = 0; k <= 4; k++) obstacles.push(box4(a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4, 5)); }
  };
  const labels = [];
  const label = (text, anchor, color, { font = 'bold 17px sans-serif', hgt = 26, prefer = null, r0 = 12, panel = null } = {}) => labels.push({ text, anchor, color, font, hgt, prefer, r0, panel });
  const DEG = Math.PI / 180;
  const A = (x, z) => C(x, z), Av = (p) => C(p.x, p.z);
  const B = (lx, lz) => CL(lx, lz), Bv = (p) => CL(p.x, p.z);

  // ---- the mask round the two panels (the render outside them is the other set's surroundings: hidden)
  g.save(); g.beginPath(); g.rect(0, 0, w, h);
  g.rect(RECT_A[0], RECT_A[1], RECT_A[2] - RECT_A[0], RECT_A[3] - RECT_A[1]); g.rect(RECT_B[0], RECT_B[1], RECT_B[2] - RECT_B[0], RECT_B[3] - RECT_B[1]);
  g.fillStyle = '#14161b'; g.fill('evenodd'); g.restore();
  for (const R of [RECT_A, RECT_B]) { g.strokeStyle = '#5a6070'; g.lineWidth = 2; g.strokeRect(R[0] - 1, R[1] - 1, R[2] - R[0] + 2, R[3] - R[1] + 2); }

  // ---- header
  g.fillStyle = 'rgba(14,16,21,0.96)'; g.fillRect(0, 0, w, HEADER);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = 'bold 38px sans-serif'; g.fillStyle = '#f4f4f4';
  g.fillText('Part 4 "Never Dark" - floor plan + camera positions (3D layout map, not AI)', 22, 48);
  g.font = '21px sans-serif'; g.fillStyle = '#c9ccd3';
  g.fillText('Local three.js render from straight above, walls cut at 5.4 (a figure is 5.25 tall), both sets at one scale. North is up on both panels.', 22, 84);

  // ---- panel tags
  const panelTag = (t, x, y, col = '#ffffff') => { g.font = 'bold 22px sans-serif'; const tw = g.measureText(t).width + 20; g.fillStyle = 'rgba(14,16,21,0.9)'; rr(x, y, tw, 34, 8); g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, x + 10, y + 18); obstacles.push([x, y, x + tw, y + 34]); };
  panelTag('A  THE APARTMENT, north up', RECT_A[0] + 8, RECT_A[1] + 8);
  panelTag('B  THE LAUNDROMAT, across the street: turned so its glass front faces EAST (north up)', RECT_B[0] + 8, RECT_B[1] + 8);

  // ---- room names (muted, fixed)
  const roomFont = 'bold 19px sans-serif', roomFg = '#d8c9a6', roomBg = 'rgba(14,16,21,0.62)';
  const roomTag = (t, [x, y]) => { g.font = roomFont; const tw = g.measureText(t).width + 14; g.fillStyle = roomBg; rr(x - tw / 2, y - 14, tw, 28, 7); g.fill(); g.fillStyle = roomFg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); obstacles.push([x - tw / 2, y - 14, x + tw / 2, y + 14]); };
  for (const [t, x, z] of [["MILO'S ROOM", -8.0, -12.6], ['ENTRY HALL', -1.6, -8.2], ['BATHROOM', 5.45, -12.9], ['LIVING ROOM', -4.0, 9.3], ['KITCHEN', -10.4, -2.4],
    ["BRODY'S ROOM", 10.25, 9.4], ['CORRIDOR (its light dead since Part 1)', -6.6, -17.9]]) roomTag(t, A(x, z));

  // =========================================================================================== panel A: the apartment
  // ---- the front door (opens inward, into the entry hall) + the leaf open at the set's B08 hold
  { const fd = COORDS_P4.frontDoor, a = A(fd.opening.x[0], fd.centre.z), b = A(fd.opening.x[1], fd.centre.z);
    line([a, b], { color: DOOR, width: 7 });
    if (D.fdLeaf) { const [p, q] = D.fdLeaf; line([Av(p), Av(q)], { color: DOOR, width: 4, dash: [9, 6] });
      // the swing arc from shut to open
      const hc = A(fd.hinge.x, fd.hinge.z), R = 3.8 * S, a1 = Math.atan2(Av(q)[1] - hc[1], Av(q)[0] - hc[0]);
      g.beginPath(); g.arc(hc[0], hc[1], R, Math.min(0, a1), Math.max(0, a1)); g.strokeStyle = 'rgba(238,246,255,0.55)'; g.lineWidth = 2; g.setLineDash([5, 6]); g.stroke(); g.setLineDash([]); }
    label('FRONT DOOR: opens inward (B08)', [(a[0] + b[0]) / 2 + 40, a[1]], DOOR, { prefer: 0 * DEG, r0: 20 }); }
  // ---- the corridor's dead lamp
  { const p = A(COORDS_P4.corridor.lampHouse.x, COORDS_P4.corridor.lampHouse.z); dot(p, 7, '#55575a', '#000', 2);
    label('dead lamp', p, '#b8bcc4', { font: 'bold 15px sans-serif', hgt: 23, prefer: 180 * DEG }); }
  // ---- Milo's door (open on his room), the closet
  { const DM = DOORS.milo, a = A(DM.O.x - 1.5, DM.O.z), b = A(DM.O.x + 1.5, DM.O.z);
    line([a, b], { color: DOOR, width: 6 }); const [la, lb] = D.leaves.milo; line([Av(la), Av(lb)], { color: DOOR, width: 3, dash: [9, 6] }); }
  { const x0 = COORDS.closet.opening.x, z = COORDS.closet.opening.z;
    const r = rectStroke(A(x0, z[0]), A(x0 + 2.15, z[1]), DOOR, { dash: [6, 5], width: 2 });
    label('closet', [(r[0] + r[2]) / 2, r[3]], DOOR, { font: 'bold 15px sans-serif', hgt: 23, prefer: 90 * DEG }); }
  // ---- Brody's door + its open leaf; the threshold
  { const DB = DOORS.brody, a = A(DB.O.x, DB.O.z - 1.5), b = A(DB.O.x, DB.O.z + 1.5);
    line([a, b], { color: '#ffb0b0', width: 8 });
    const [la, lb] = D.leaves.brody; line([Av(la), Av(lb)], { color: DOOR, width: 3, dash: [9, 6] });
    label("BRODY'S DOORWAY: its feet on his threshold, never past", [b[0] + 4, b[1] + 8], '#ffc9c9', { prefer: 60 * DEG, r0: 16 }); }
  // ---- the window on the left wall: faces west (the arrow out through the glass, the name in the margin)
  { const Wz = COORDS_P4.window.opening.z, a = A(-12.2, Wz[0]), b = A(-12.2, Wz[1]);
    line([a, b], { color: WIN_C, width: 9 });
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    line([[m[0] - 2, m[1]], [m[0] - 20, m[1]]], { color: WIN_C, width: 4 }); arrowHead([m[0] - 10, m[1]], [m[0] - 32, m[1]], WIN_C, 14);
    g.save(); g.translate(m[0] - 48, m[1]); g.rotate(-Math.PI / 2);
    g.font = 'bold 17px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = WIN_C; g.fillText('WINDOW faces WEST: the laundromat (S06)', 0, 0); g.restore();
    obstacles.push([m[0] - 60, m[1] - 190, m[0] - 4, m[1] + 190]); }
  // ---- the couch, the coffee table, the TV + the flashlight standing on it and its beam
  { const cb = D.couch; const r = rectStroke(A(cb.min.x, cb.min.z), A(cb.max.x, cb.max.z), FURN, { dash: [10, 7], width: 2.5 });
    label('couch', [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], FURN, { font: 'bold 16px sans-serif', hgt: 24, prefer: 90 * DEG, r0: 0 }); }
  { const T = COFFEE_TABLE; const r = rectStroke(A(T.top.x - T.size[0] / 2, T.top.z - T.size[1] / 2), A(T.top.x + T.size[0] / 2, T.top.z + T.size[1] / 2), FURN, { dash: [7, 5], width: 2 });
    label('coffee table (the phones go, B08)', [r[0], (r[1] + r[3]) / 2], FURN, { font: 'bold 15px sans-serif', hgt: 23, prefer: 180 * DEG }); }
  { const T = COORDS_P4.tv; const r = rectStroke(A(T.stand.x[0], T.stand.z[0]), A(T.stand.x[1], T.stand.z[1]), FURN, { dash: [], width: 2.5, fill: 'rgba(20,20,24,0.55)' });
    label('TV', [r[2], (r[1] + r[3]) / 2], FURN, { font: 'bold 16px sans-serif', hgt: 24, prefer: 0 }); }
  { const fb = A(FLASHLIGHT_TV.barrel.x, FLASHLIGHT_TV.barrel.z), to = A(PROP_AIM.x, PROP_AIM.z);
    const dir = Math.atan2(to[1] - fb[1], to[0] - fb[0]), core = PROP_CONE.angle * (1 - PROP_CONE.penumbra * 0.5), len = 7.4 * S;
    g.beginPath(); g.moveTo(fb[0], fb[1]); for (let i = 0; i <= 24; i++) { const an = dir - core + 2 * core * i / 24; g.lineTo(fb[0] + len * Math.cos(an), fb[1] + len * Math.sin(an)); } g.closePath();
    g.fillStyle = 'rgba(255,170,80,0.22)'; g.fill();
    for (const s of [-1, 1]) line([fb, [fb[0] + len * Math.cos(dir + s * core), fb[1] + len * Math.sin(dir + s * core)]], { color: '#ffb468', width: 2, dash: [7, 6] });
    dot(fb, 8, '#ffb468', '#000', 2.5);
    label('the flashlight propped on the TV (B08 on)', fb, '#ffc890', { font: 'bold 16px sans-serif', hgt: 24, prefer: -30 * DEG });
    label('its beam: on it head to feet', [fb[0] + 0.62 * len * Math.cos(dir + 0.45 * core), fb[1] + 0.62 * len * Math.sin(dir + 0.45 * core)], '#ffc890', { font: 'bold 15px sans-serif', hgt: 23, prefer: 120 * DEG, r0: 4 }); }
  // ---- Milo's held beam (B01-B07: held, raised B03, dimmed B05) from his spot to its fingers
  { const bulb = A(BULB_HELD.x, BULB_HELD.z), to = A(BEAM_AIM.x, BEAM_AIM.z);
    const dir = Math.atan2(to[1] - bulb[1], to[0] - bulb[0]), len = Math.hypot(to[0] - bulb[0], to[1] - bulb[1]) * 1.05, sp = 0.16;
    const e1 = [bulb[0] + len * Math.cos(dir - sp), bulb[1] + len * Math.sin(dir - sp)], e2 = [bulb[0] + len * Math.cos(dir + sp), bulb[1] + len * Math.sin(dir + sp)];
    g.beginPath(); g.moveTo(bulb[0], bulb[1]); g.lineTo(e1[0], e1[1]); g.lineTo(e2[0], e2[1]); g.closePath(); g.fillStyle = 'rgba(255,217,138,0.11)'; g.fill();
    line([bulb, e1], { color: BEAM_C, width: 2, dash: [7, 6] }); line([bulb, e2], { color: BEAM_C, width: 2, dash: [7, 6] });
    label("Milo's beam B01-B07 (raised B03, dimmed B05)", [bulb[0] + 0.45 * (to[0] - bulb[0]), bulb[1] + 0.45 * (to[1] - bulb[1])], BEAM_C, { font: 'bold 15px sans-serif', hgt: 23, prefer: 90 * DEG, r0: 8 }); }
  // ---- Milo's spots
  { const mp = Av(D.milo.beam); ring(mp, 20, MILO_C, 3);
    label('Milo + the flashlight (B01-B07)', mp, MILO_C, { prefer: 120 * DEG, r0: 22 });
    const tv = Av(D.milo.tv); ring(tv, 15, MILO_C, 3);
    label('Milo props it on the TV (B08)', tv, MILO_C, { font: 'bold 16px sans-serif', hgt: 24, prefer: -90 * DEG, r0: 16 });
    const dp = Av(D.milo.door); ring(dp, 15, MILO_C, 3);
    label('Milo pulls the door shut (B08 tail)', dp, MILO_C, { font: 'bold 16px sans-serif', hgt: 24, prefer: 0, r0: 16 }); }
  // ---- Brody's spots, numbered in story order
  const BR = [
    ['b01', "Brody B01-B03: Part 3's freeze spot, its hand over his beanie", 110],
    ['b04', "B04 'That's my room.' (S04 stands him 1.7 further in)", 160],
    ['b05', "B05 'Then we leave.' by the couch", 200],
    ['b07', 'B07 at the window with the basket (S06)', 60],
    ['b08', 'B08 out in the corridor, basket on hip (S07)', 0],
  ];
  BR.forEach(([k, t, pref], i) => { const p = Av(D.brody[k]); num(i + 1, p, 12); label(`${i + 1}  ${t}`, p, BRODY_C, { font: 'bold 15px sans-serif', hgt: 23, prefer: pref * DEG, r0: 14 }); });
  // ---- the boys' way out (B08): living room -> hall mouth -> entry hall -> front door -> corridor -> east -> stairs (unseen)
  { const pts = [A(3.6, -1.6), A(1.0, -4.6), A(0.4, -10.5), A(0.3, -13.84), A(0.4, -16.4), A(5.6, -16.9), A(7.2, -16.9)];
    polyPath(pts, PATH_C, { width: 4 });
    label("THE BOYS' WAY OUT (B08, from 'One'): hall, front door, corridor", pts[2], PATH_C, { font: 'bold 16px sans-serif', hgt: 24, prefer: 0, r0: 10 });
    label('to the stairs + the street: unseen (-> panel B)', pts[pts.length - 1], PATH_C, { font: 'bold 15px sans-serif', hgt: 23, prefer: 90 * DEG, r0: 10 }); }
  // ---- the monster: red ring on its head, its reach
  { const hd = Av(D.gp.head); ring(hd, 24, RED, 4);
    const ft = A(DOORS.brody.O.x, DOORS.brody.O.z); num('it', ft, 15, RED);
    line([ft, hd], { color: RED, width: 2.5, dash: [4, 5] });
    label(`IT: frozen in the light B01-B08 (off screen from ${ON_SCREEN_LIMIT_P4.toFixed(2)} s)`, hd, '#ff8a8a', { font: 'bold 17px sans-serif', hgt: 26, prefer: -100 * DEG, r0: 26 });
    obstacles.push(box4(hd[0], hd[1], 30));
    // its body, stooped out of the doorway (head -> shoulders -> hips -> feet): no label covers it
    for (const p of D.body) { const q = Av(p); obstacles.push(box4(q[0], q[1], 26)); } }

  // =========================================================================================== panel B: the laundromat
  const LD = LAUND;
  // ---- the sidewalk: the lit strip (flat white) to the clean edge, then the dark part of the sidewalk, the curb, the street
  { const sw = LD.sidewalk;
    const s0 = B(PB.xTop, sw.z0), s1 = B(PB.xBot, sw.edge);   // north-west .. south-east corner of the strip
    g.fillStyle = 'rgba(255,252,235,0.20)'; g.fillRect(s0[0], s0[1], s1[0] - s0[0], s1[1] - s0[1]);
    const d0 = B(PB.xTop, sw.edge), d1 = B(PB.xBot, sw.curb);
    g.fillStyle = 'rgba(0,0,0,0.72)'; g.fillRect(d0[0], d0[1], d1[0] - d0[0], d1[1] - d0[1]);
    const e0 = B(PB.xTop, sw.edge), e1 = B(PB.xBot, sw.edge); line([e0, e1], { color: EDGE_C, width: 4, halo: 'rgba(0,0,0,0.8)' });
    const c0 = B(PB.xTop, sw.curb), c1 = B(PB.xBot, sw.curb); line([c0, c1], { color: '#8a8a86', width: 3, dash: [10, 6] });
    const st0 = B(PB.xTop, sw.curb + 0.4), st1 = B(PB.xBot, PB.z1); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(st0[0], st0[1], st1[0] - st0[0], st1[1] - st0[1]);
    label('LIT STRIP: flat white', B(-5.6, (sw.z0 + sw.edge) / 2), EDGE_C, { font: 'bold 15px sans-serif', hgt: 23, prefer: 90 * DEG, r0: 0 });
    label("THE LIGHT'S EDGE: a clean line, black past it", B(6.3, sw.edge), EDGE_C, { font: 'bold 16px sans-serif', hgt: 24, prefer: -90 * DEG, r0: 8 });
    label('curb', B(-6.8, sw.curb), '#c8c8c4', { font: 'bold 14px sans-serif', hgt: 22, prefer: 0, r0: 6 });
    label('BLACK STREET (no streetlight)', B(-4.5, 11.8), '#c8c8c4', { font: 'bold 16px sans-serif', hgt: 24, prefer: 90 * DEG, r0: 0 }); }
  // ---- the glass door (opens OUT, hinge on the washer side) and its swing; the bell; the wide window
  { const d = LD.door, a = B(d.x0, 0.17), b = B(d.x1, 0.17);
    line([a, b], { color: WIN_C, width: 7 });
    const hc = B(d.hingeX, 0.3), R = d.leafW * S, a0 = Math.atan2(b[1] - hc[1], b[0] - hc[0]), a1 = a0 - 1.15;   // the leaf's swing out (B09 / B16: about 1.15 rad)
    g.beginPath(); g.arc(hc[0], hc[1], R, Math.min(a0, a1), Math.max(a0, a1)); g.strokeStyle = 'rgba(159,227,255,0.6)'; g.lineWidth = 2; g.setLineDash([5, 6]); g.stroke(); g.setLineDash([]);
    line([hc, [hc[0] + R * Math.cos(a1), hc[1] + R * Math.sin(a1)]], { color: WIN_C, width: 3, dash: [8, 6] });
    const bell = B(d.x1 - 0.7, -0.35); dot(bell, 6, '#e8c060', '#000', 2);
    label('GLASS DOOR: opens OUT (push bar inside, brass bell)', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], WIN_C, { font: 'bold 16px sans-serif', hgt: 24, prefer: -150 * DEG, r0: 18 }); }
  { const wn = LD.window, a = B(wn.x0, 0.17), b = B(wn.x1, 0.17); line([a, b], { color: WIN_C, width: 7 });
    label('WIDE WINDOW (S12: their window across the street)', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], WIN_C, { font: 'bold 15px sans-serif', hgt: 23, prefer: -160 * DEG, r0: 16 }); }
  // ---- the machines: washers (south wall), dryers (north wall), the running dryer
  { const ws = LD.washers, z0 = Math.min(...ws.z) - ws.w / 2, z1 = Math.max(...ws.z) + ws.w / 2;
    const r = rectStroke(B(ws.x, z0), B(ws.x + ws.depth, z1), FURN, { dash: [], width: 2 });
    label('6 WASHERS (doors open, drums lit)', [(r[0] + r[2]) / 2, r[1]], FURN, { font: 'bold 15px sans-serif', hgt: 23, prefer: -90 * DEG, r0: 6 }); }
  { const ds = LD.dryers, z0 = Math.min(...ds.z) - ds.w / 2, z1 = Math.max(...ds.z) + ds.w / 2;
    const r = rectStroke(B(ds.x - ds.depth, z0), B(ds.x, z1), FURN, { dash: [], width: 2 });
    label('6 DRYERS, 3 stacks of 2', [(r[0] + r[2]) / 2, r[3]], FURN, { font: 'bold 15px sans-serif', hgt: 23, prefer: 90 * DEG, r0: 6 });
    const run = B(ds.x - ds.depth / 2, ds.z[ds.z.length - 1]); dot(run, 9, '#4fd6ff', '#000', 2.5);
    label('the running dryer (top of the back stack): keeps tumbling', run, '#9fe9ff', { font: 'bold 15px sans-serif', hgt: 23, prefer: 120 * DEG, r0: 10 }); }
  // ---- the table, the chairs, the outlet, the breaker box
  { const T = LD.table; const r = rectStroke(B(T.x - T.w / 2, T.z0), B(T.x + T.w / 2, T.z1), FURN, { dash: [9, 6], width: 2.5 });
    label('FOLDING TABLE', [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], FURN, { font: 'bold 15px sans-serif', hgt: 23, prefer: 0, r0: 0 }); }
  { const mc = TABLE_SPOTS.miloChair.pos, sc = TABLE_SPOTS.spareChair.pos;
    const a = Bv(mc), b = Bv(sc);
    for (const p of [a, b]) { g.fillStyle = 'rgba(47,138,142,0.55)'; g.fillRect(p[0] - 15, p[1] - 15, 30, 30); g.strokeStyle = '#7fe0e4'; g.lineWidth = 2.5; g.strokeRect(p[0] - 15, p[1] - 15, 30, 30); obstacles.push(box4(p[0], p[1], 17)); }
    label("Milo's chair", a, '#9ff0f4', { font: 'bold 15px sans-serif', hgt: 23, prefer: -60 * DEG, r0: 16 });
    label('spare chair + the basket', b, '#9ff0f4', { font: 'bold 15px sans-serif', hgt: 23, prefer: 90 * DEG, r0: 16 }); }
  { const o = B(LD.outlet.x, LD.outlet.z + 0.15); dot(o, 8, '#ffffff', '#000', 2.5);
    label('OUTLET: both phones charge here (S10)', o, '#ffffff', { font: 'bold 15px sans-serif', hgt: 23, prefer: 160 * DEG, r0: 10 });
    const bk = B(LD.breaker.x, LD.breaker.z + 0.2); g.fillStyle = '#8e9195'; g.fillRect(bk[0] - 7, bk[1] - 9, 14, 18); g.strokeStyle = '#000'; g.lineWidth = 2; g.strokeRect(bk[0] - 7, bk[1] - 9, 14, 18); obstacles.push(box4(bk[0], bk[1], 11));
    label('breaker box (never featured)', bk, '#c4c8ce', { font: 'bold 14px sans-serif', hgt: 22, prefer: -150 * DEG, r0: 10 }); }
  // ---- the boys: spots (white rings Milo, green numbers Brody, continuing panel A's count)
  { const sp = [
      [V(2.8, 0, -0.85), 'Milo at the window (B11)', -110], [D.laund.middle, 'Milo mid-floor (B12)', 150], [D.laund.under, 'Milo under the panels (B13-B14)', 200],
      [V(2.45, 0, -2.4), 'Milo reaches for the door (B16)', -60] ];
    for (const [p, t, pref] of sp) { const q = Bv(p); ring(q, 13, MILO_C, 3); label(t, q, MILO_C, { font: 'bold 15px sans-serif', hgt: 23, prefer: pref * DEG, r0: 14 }); }
    const bsp = [
      [D.laund.floorHand, 'B09 hand over the floor: no shadow', 160], [V(TABLE_SPOTS.brody.x, 0, TABLE_SPOTS.brody.z), 'B10-B14 on the table, phone plugged in', 100],
      [V(3.2, 0, -19.9), 'B15 springs up on "That\'s"', -40] ];
    bsp.forEach(([p, t, pref], i) => { const q = Bv(p); num(i + 6, q, 12); label(`${i + 6}  ${t}`, q, BRODY_C, { font: 'bold 15px sans-serif', hgt: 23, prefer: pref * DEG, r0: 14 }); }); }
  // ---- the boys' arrival (B09): in from the black street (the crossing itself is never shown), the door, to the table
  { const pts = [B(-1.2, PB.z1 - 0.2), B(-1.2, 8.0), B(-1.2, 3.0), B(-1.2, 0.2), B(-0.6, -2.6), B(2.4, -7.0), B(3.0, -14.6)];
    polyPath(pts, PATH_C, { width: 4 });
    label("B09: the boys in from the black street (the crossing is never shown)", pts[1], PATH_C, { font: 'bold 16px sans-serif', hgt: 24, prefer: -90 * DEG, r0: 12 }); }
  // ---- Brody's last step (B16): out through the door, across the strip, his front foot past the edge -> black
  { const zFoot = LD.sidewalk.edge + 0.22, pts = [B(0.3, -1.1), B(0.6, 0.6), B(1.0, 3.75), B(1.0, zFoot)];
    polyPath(pts, BRODY_C, { width: 4, dash: [10, 6], head: 16 });
    const fx = pts[pts.length - 1]; num('9', fx, 12);
    line([[fx[0] - 9, fx[1] - 9], [fx[0] + 9, fx[1] + 9]], { color: RED, width: 3, halo: null }); line([[fx[0] - 9, fx[1] + 9], [fx[0] + 9, fx[1] - 9]], { color: RED, width: 3, halo: null });
    label('9  B16: Brody walks out; his front foot past the edge = HARD CUT TO BLACK (4.18 s in)', fx, BRODY_C, { font: 'bold 16px sans-serif', hgt: 24, prefer: 70 * DEG, r0: 16 });
    const sl = B(D.laund.slide.x, D.laund.slide.z);
    g.save(); g.translate(sl[0], sl[1]); g.rotate(-Math.PI / 2 + D.laund.slide.yaw); g.fillStyle = '#3fbf5a'; g.strokeStyle = '#000'; g.lineWidth = 2; rr(-14, -7, 28, 14, 6); g.fill(); g.stroke(); g.restore();
    obstacles.push(box4(sl[0], sl[1], 16));
    label('his green slide, left on the line (B17-B18)', sl, '#8dff9e', { font: 'bold 15px sans-serif', hgt: 23, prefer: -70 * DEG, r0: 14 }); }
  // ---- the voice from the dark (B15-B16): it, never seen
  { const q = B(4.6, 10.8); g.beginPath(); g.ellipse(q[0], q[1], 1.5 * S, 1.3 * S, 0, 0, Math.PI * 2); g.setLineDash([6, 6]); g.strokeStyle = RED; g.lineWidth = 2.5; g.stroke(); g.setLineDash([]);
    g.font = 'bold 30px sans-serif'; g.fillStyle = RED; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', q[0], q[1]);
    obstacles.push(box4(q[0], q[1], 22));
    label("B15-B16: the driver's voice from the dark (it: never on screen)", q, '#ff8a8a', { font: 'bold 15px sans-serif', hgt: 23, prefer: 90 * DEG, r0: 1.3 * S }); }

  // =========================================================================================== the side column
  { const Q = NOTES;
    g.fillStyle = 'rgba(14,16,21,0.96)'; rr(Q.x, Q.y, Q.w, Q.h, 12); g.fill(); g.strokeStyle = '#555a66'; g.lineWidth = 2; g.stroke();
    obstacles.push([Q.x - 8, Q.y - 8, Q.x + Q.w + 8, Q.y + Q.h + 8]);
    let y = Q.y + 34;
    const head = (t, col = '#f2c55c') => { g.font = 'bold 21px sans-serif'; g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(t, Q.x + 18, y); y += 29; };
    const row = (t, col = '#e8e8e8', f = '17px sans-serif') => { g.font = f; g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(t, Q.x + 18, y); y += 23; };
    head('WHERE THE TWO SETS ARE (schematic, not to scale)', '#ffffff');
    // schematic: laundromat (west) | the black street | the apartment building (east)
    const sy = y + 6, sh = 300, x0 = Q.x + 22;
    const lw = 170, swd = 54, stw = 160, bx = x0 + lw + swd + stw;
    g.fillStyle = '#e9e8e2'; g.fillRect(x0, sy + 70, lw, 150);                                   // the laundromat (lit)
    g.fillStyle = 'rgba(255,252,235,0.55)'; g.fillRect(x0 + lw, sy + 70, swd, 150);              // the lit strip
    line([[x0 + lw + swd, sy + 50], [x0 + lw + swd, sy + 240]], { color: EDGE_C, width: 3 });     // the edge
    g.fillStyle = '#050506'; g.fillRect(x0 + lw + swd + 4, sy, stw - 8, sh);                      // the black street
    g.fillStyle = '#3a3d45'; g.fillRect(bx, sy + 10, Q.x + Q.w - 22 - bx, sh - 20);               // the apartment building
    g.fillStyle = '#ffd27a'; g.fillRect(bx - 2, sy + 70, 12, 22);                                 // their window (west face, lit until B11)
    g.fillStyle = '#9fe3ff'; g.fillRect(x0 + lw - 4, sy + 100, 8, 60);                            // the laundromat's glass front (east face)
    g.font = 'bold 17px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#20242a'; g.fillText('LAUNDROMAT', x0 + lw / 2, sy + 118); g.font = '15px sans-serif'; g.fillText('panel B', x0 + lw / 2, sy + 142); g.fillText('front faces east', x0 + lw / 2, sy + 164);
    g.fillStyle = '#c9ccd3'; g.font = 'bold 16px sans-serif';
    g.save(); g.translate(x0 + lw + swd + stw / 2, sy + sh / 2 + 70); g.rotate(-Math.PI / 2); g.fillText('BLACK STREET', 0, 0); g.restore();
    const bxm = (bx + Q.x + Q.w - 22) / 2;
    g.fillStyle = '#e8e8e8'; g.font = 'bold 16px sans-serif'; g.fillText('APARTMENT', bxm, sy + 120); g.fillText('BUILDING', bxm, sy + 140);
    g.font = '15px sans-serif'; g.fillText('panel A', bxm, sy + 164); g.fillStyle = '#ffd27a'; g.fillText('their window faces west', bxm, sy + 50);
    // the sight lines: S06 (their window -> the glow), S12 (the laundromat window -> their window)
    line([[bx - 4, sy + 80], [x0 + lw + 8, sy + 112]], { color: COL.night, width: 2.5, dash: [6, 5] }); arrowHead([bx - 60, sy + 89], [x0 + lw + 8, sy + 112], COL.night, 12);
    line([[x0 + lw + 8, sy + 150], [bx - 4, sy + 86]], { color: COL.laund, width: 2.5, dash: [6, 5] }); arrowHead([x0 + lw + 70, sy + 139], [bx - 4, sy + 86], COL.laund, 12);
    g.font = 'bold 14px sans-serif'; g.textAlign = 'left'; g.fillStyle = COL.night; g.fillText('S06 looks west', x0 + lw + swd + 12, sy + 24);
    g.fillStyle = COL.laund; g.fillText('S12 looks east', x0 + lw + swd + 12, sy + 44);
    // the boys' route: out of the building, across, in at the glass door
    const route = [[bx + 30, sy + 262], [bx - 6, sy + 262], [x0 + lw + swd + 6, sy + 200], [x0 + lw + 6, sy + 150]];
    polyPath(route, PATH_C, { width: 3, dash: [9, 6], head: 13 });
    g.font = 'bold 14px sans-serif'; g.fillStyle = PATH_C; g.textAlign = 'left'; g.fillText('B08 -> B09: they cross (unseen)', x0 + 4, sy + 262);
    // the compass
    const ncx = Q.x + Q.w - 46, ncy = sy + 34;
    line([[ncx, ncy + 20], [ncx, ncy - 14]], { color: '#ffffff', width: 3 }); arrowHead([ncx, ncy - 4], [ncx, ncy - 24], '#ffffff', 14);
    g.font = 'bold 18px sans-serif'; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.fillText('N', ncx, ncy - 36);
    y = sy + sh + 34;
    head('THE MONSTER (red)', RED);
    for (const t of ['Frozen in Brody\'s doorway, feet on his threshold, in Part 3\'s', 'freeze pose (unchanged); lit the whole time: Milo\'s beam',
      '(B01-B07), then the flashlight propped on the TV (B08).', 'Never seen moving in light; never touches anyone (>= 20 px', 'at phone size); feet never past the threshold.',
      `Nothing of it on screen after the cut on 'One' (${ON_SCREEN_LIMIT_P4.toFixed(2)} s).`, 'B11: across the street, their window goes dark: it is free',
      '(unseen). B15-B16: the voice from the dark. The take is never', 'shown: B16 cuts to 1.0 s of black.']) row(t, '#ffc9c9');
    y += 8; head('LIGHT');
    for (const [t, c] of [['A: one warm beam: Milo\'s flashlight, held, raised (B03),', BEAM_C], ['   dimmed (B05), stood on the TV (B08). Window: the black', BEAM_C],
      ['   street, no streetlight. Corridor: dead since Part 1.', BEAM_C], ['B: shadowless (no light casts a shadow); the sidewalk strip', COL.laund],
      ['   lit flat to a clean edge, black past it.', COL.laund]]) row(t, c);
    y += 8; head('MARKS', '#ffffff');
    row('White ring: Milo.  Green number: Brody, in story order', '#e8e8e8');
    row('   (1-5 in the apartment, 6-9 at the laundromat).', '#e8e8e8');
    row('White dashed arrow: the boys\' route.  Green dashed: Brody\'s', '#e8e8e8');
    row('   last walk.  Red: it.  Yellow: the light\'s clean edge.', '#e8e8e8');
    row('Wedge: a setup\'s lens (colour = its light). Small dashed', '#e8e8e8');
    row('   wedge: a second lens in the setup (S09 b13). Arrow from', '#e8e8e8');
    row('   a lens: a push-in (S13, S14). Hollow dot: the lens stands', '#e8e8e8');
    row('   behind a wall the shot hides (S07, S13: wild walls).', '#e8e8e8');
    D.notesBottom = y;
  }

  // =========================================================================================== cameras
  const L0 = 1.75 * S;
  const geo = D.cams.map((c) => {
    const P2 = c.panel === 'A' ? (p) => C(p[0], p[2]) : (p) => CL(p[0], p[2]);
    const a = P2(c.pos), t = P2(c.target), dir = Math.atan2(t[1] - a[1], t[0] - a[0]);
    const half = Math.atan(Math.tan(c.fov * Math.PI / 360) * SHOT_ASPECT);
    const R = c.panel === 'A' ? RECT_A : RECT_B;
    const inside = a[0] >= R[0] && a[0] <= R[2] && a[1] >= R[1] && a[1] <= R[3];
    let entry = null, offBy = 0;
    if (!inside) { // where the centre ray enters the panel
      for (let s = 0; s < 4000; s += 2) { const p = [a[0] + s * Math.cos(dir), a[1] + s * Math.sin(dir)]; if (p[0] >= R[0] && p[0] <= R[2] && p[1] >= R[1] && p[1] <= R[3]) { entry = p; offBy = s; break; } }
    }
    const end = c.end ? { a: P2(c.end.pos), dir: (() => { const ea = P2(c.end.pos), et = P2(c.end.target); return Math.atan2(et[1] - ea[1], et[0] - ea[0]); })() } : null;
    return { c, a, dir, half, R, inside, entry, offBy, end, col: COL[c.group] || '#cccccc', wall: c.panel === 'A' ? whereA(c.pos) : whereB(c.pos) };
  });
  for (const q of geo) {
    let L = q.c.alt ? 1.15 * S : L0;
    for (const o of geo) {
      if (o === q || o.c.panel !== q.c.panel || Math.abs(o.c.pos[1] - q.c.pos[1]) > 3) continue;
      const d = Math.hypot(o.a[0] - q.a[0], o.a[1] - q.a[1]);
      let da = Math.abs(Math.atan2(o.a[1] - q.a[1], o.a[0] - q.a[0]) - q.dir); if (da > Math.PI) da = 2 * Math.PI - da;
      if (d > 1 && da < q.half + 0.35 && d < L / 0.45) L = Math.max(0.8 * S, Math.min(L, 0.45 * d));
    }
    if (!q.inside) L = q.offBy + 4.6 * S;   // off the plan: long enough to reach into the set it looks at
    q.L = L;
    q.pts = [q.a]; for (let i = 0; i <= 12; i++) { const an = q.dir - q.half + 2 * q.half * i / 12; q.pts.push([q.a[0] + L * Math.cos(an), q.a[1] + L * Math.sin(an)]); }
    const f0 = q.inside ? 0 : q.offBy / L;
    q.samples = [q.inside ? q.a : q.entry]; for (const f of [0.15, 0.35, 0.55, 0.75, 0.95]) for (const u of [-1, -0.5, 0, 0.5, 1]) { const ff = f0 + (1 - f0) * f, an = q.dir + u * q.half; q.samples.push([q.a[0] + ff * L * Math.cos(an), q.a[1] + ff * L * Math.sin(an)]); }
  }
  for (const q of geo) {
    g.save(); g.beginPath(); g.rect(q.R[0], q.R[1], q.R[2] - q.R[0], q.R[3] - q.R[1]); g.clip();
    g.beginPath(); q.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = q.col + (q.c.alt ? '40' : q.inside ? '5c' : '30'); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = 6; g.stroke();
    g.strokeStyle = q.col; g.lineWidth = q.c.alt ? 2.5 : 3; g.setLineDash(q.c.alt ? [7, 5] : []); g.stroke(); g.setLineDash([]);
    g.restore();
    if (q.end) { // a push-in: start lens -> end lens (at least 34 px long so it reads)
      let e = q.end.a; const d = Math.hypot(e[0] - q.a[0], e[1] - q.a[1]);
      if (d < 34) { const u = d > 0.5 ? [(e[0] - q.a[0]) / d, (e[1] - q.a[1]) / d] : [Math.cos(q.dir), Math.sin(q.dir)]; e = [q.a[0] + 34 * u[0], q.a[1] + 34 * u[1]]; }
      line([q.a, e], { color: '#ffffff', width: 3 }); arrowHead(q.a, e, '#ffffff', 13);
      q.samples.push(e);
    }
  }
  for (const q of geo) { // apex: solid = a person could stand there; hollow = behind a wall the shot hides (cheat); off-plan = at the edge
    const r = q.c.alt ? 7 : 9;
    if (!q.inside) {
      const p = q.entry; g.beginPath(); g.arc(p[0], p[1], r + 2, 0, Math.PI * 2); g.fillStyle = '#111'; g.fill(); g.strokeStyle = q.col; g.lineWidth = 4; g.stroke();
      const back = [p[0] - 30 * Math.cos(q.dir), p[1] - 30 * Math.sin(q.dir)]; line([[p[0] - 11 * Math.cos(q.dir), p[1] - 11 * Math.sin(q.dir)], back], { color: q.col, width: 3, dash: [4, 4] });
      continue;
    }
    g.beginPath(); g.arc(q.a[0], q.a[1], r, 0, Math.PI * 2);
    g.fillStyle = q.wall ? '#111' : q.col; g.fill(); g.strokeStyle = q.wall ? q.col : '#111'; g.lineWidth = q.wall ? 4 : 2.5; g.stroke();
  }

  // =========================================================================================== label placement
  const inPoly = (x, y, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const inRect = ([x, y], R) => x >= R[0] - 2 && x <= R[2] + 2 && y >= R[1] - 2 && y <= R[3] + 2;
  const placed = [];
  const place = (it, { own = null, ownW = 300, otherW = 140, apexW = 400, radii = [0, 12, 24, 40, 60, 84, 112, 145, 185, 230, 280, 340, 420] } = {}) => {
    g.font = it.font; const tw = g.measureText(it.text).width + 16, th = it.hgt;
    const [ax, ay] = it.anchor; let best = null;
    const R = it.panel || (inRect(it.anchor, RECT_A) ? RECT_A : RECT_B);
    for (const r0 of radii) for (let k = 0; k < 36; k++) {
      const r = r0 + (it.r0 || 0);
      const base = it.prefer ?? 0, an = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 18;
      const c = Math.cos(an), s = Math.sin(an);
      const cx = ax + c * (r + tw / 2 * Math.abs(c)), cy = ay + s * (r + th / 2 * Math.abs(s));
      const bx = [cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2];
      if (bx[0] < R[0] + 3 || bx[2] > R[2] - 3 || bx[1] < R[1] + 3 || bx[3] > R[3] - 3) continue;
      let cost = r + (it.prefer != null ? 40 * Math.ceil(k / 2) / 18 * Math.PI : 0);
      for (const o of obstacles) cost += ov(bx, o) * 3;
      for (const p of placed) cost += ov(bx, p) * 60;
      for (const o of geo) {
        let n = 0;
        for (const [sx, sy] of [[bx[0], bx[1]], [bx[2], bx[1]], [bx[0], bx[3]], [bx[2], bx[3]], [cx, cy], [cx, bx[1]], [cx, bx[3]], [bx[0], cy], [bx[2], cy]]) if (inPoly(sx, sy, o.pts) && inRect([sx, sy], o.R)) n++;
        for (const [sx, sy] of o.samples.slice(1)) if (sx > bx[0] && sx < bx[2] && sy > bx[1] && sy < bx[3]) n++;
        cost += n * (o === own ? ownW : otherW);
        const [px_, py_] = o.inside ? o.a : o.entry; if (px_ > bx[0] - 10 && px_ < bx[2] + 10 && py_ > bx[1] - 10 && py_ < bx[3] + 10) cost += apexW;
      }
      if (!best || cost < best.cost) best = { cost, box: bx, cx, cy, r };
    }
    if (!best) { const cx = Math.min(Math.max(ax, R[0] + tw / 2 + 4), R[2] - tw / 2 - 4), cy = Math.min(Math.max(ay, R[1] + th / 2 + 4), R[3] - th / 2 - 4); best = { cost: 1e9, box: [cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2], cx, cy, r: 0 }; }
    placed.push(best.box); it.at = best;
    return best;
  };
  for (const it of labels) place(it);
  const crowd = (q) => geo.filter((o) => Math.hypot(o.a[0] - q.a[0], o.a[1] - q.a[1]) < 220).length;
  const camLabels = [...geo].sort((p, q) => crowd(q) - crowd(p)).map((q) => {
    const text = q.inside ? q.c.label : `${q.c.label}: lens ${(q.offBy / S).toFixed(1)} beyond this edge`;
    const it = { text, anchor: q.inside ? q.a : q.entry, color: q.col, font: q.c.alt ? 'bold 19px sans-serif' : 'bold 26px sans-serif', hgt: q.c.alt ? 28 : 37, prefer: q.dir + Math.PI, r0: 10, cam: q, panel: q.R };
    if (!q.inside) { it.font = 'bold 21px sans-serif'; it.hgt = 30; it.prefer = q.dir - Math.PI / 2; it.r0 = 14; }
    place(it, { own: q, apexW: 0 });
    return it;
  });
  const all = [...labels, ...camLabels];
  for (const it of all) {
    const { box } = it.at, [ax, ay] = it.anchor;
    const ex = Math.max(box[0], Math.min(ax, box[2])), ey = Math.max(box[1], Math.min(ay, box[3]));
    if (Math.hypot(ex - ax, ey - ay) > 10) line([[ax, ay], [ex, ey]], { color: it.color, width: it.cam ? 3 : 2 });
  }
  for (const it of all) {
    const { box, cx, cy } = it.at;
    g.fillStyle = 'rgba(10,12,16,0.9)'; rr(box[0], box[1], box[2] - box[0], box[3] - box[1], 7); g.fill();
    if (it.cam) { g.strokeStyle = it.color; g.lineWidth = it.cam.c.alt ? 2 : 3; g.stroke(); }
    g.fillStyle = it.color; g.font = it.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.text, cx, cy + 1);
  }
  D.placed = all.filter((it) => it.at.cost > 2000).map((it) => [it.text.slice(0, 28), it.at.box.map(Math.round), Math.round(it.at.cost)]);

  // =========================================================================================== bottom band: legend + shot key
  const y0 = h - BAND;
  g.fillStyle = 'rgba(14,16,21,0.98)'; g.fillRect(0, y0, w, BAND);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  let lx = 22; const ly = y0 + 26;
  const legendWedge = (col, text, hollow, fg = col, yy = ly) => {
    const a = [lx + 6, yy], pts = [a, [lx + 48, yy - 13], [lx + 48, yy + 13]];
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = col + '66'; g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(a[0], a[1], 7, 0, Math.PI * 2); g.fillStyle = hollow ? '#111' : col; g.fill(); g.strokeStyle = hollow ? col : '#111'; g.lineWidth = hollow ? 4 : 2; g.stroke();
    g.font = 'bold 19px sans-serif'; g.fillStyle = fg; g.fillText(text, lx + 56, yy + 1); lx += 56 + g.measureText(text).width + 22;
  };
  for (const k of ['beam', 'night', 'laund', 'edge']) legendWedge(COL[k], GROUP_LABEL[k], false);
  const ly2 = ly + 34; lx = 22;
  legendWedge('#cccccc', 'hollow = lens behind a wall the shot hides', true, '#e8e8e8', ly2);
  { g.font = 'bold 19px sans-serif';
    line([[lx, ly2], [lx + 44, ly2]], { color: PATH_C, width: 4, dash: [12, 7] }); arrowHead([lx + 32, ly2], [lx + 50, ly2], PATH_C, 14);
    g.fillStyle = PATH_C; g.fillText("the boys' route", lx + 58, ly2 + 1); lx += 58 + g.measureText("the boys' route").width + 24;
    line([[lx, ly2], [lx + 40, ly2]], { color: '#ffffff', width: 3 }); arrowHead([lx + 26, ly2], [lx + 44, ly2], '#ffffff', 13);
    g.fillStyle = '#ffffff'; g.fillText('push-in (S13, S14)', lx + 52, ly2 + 1); lx += 52 + g.measureText('push-in (S13, S14)').width + 24;
    const sb = FIG * S; g.strokeStyle = '#f0f0f0'; g.lineWidth = 4; g.beginPath(); g.moveTo(lx, ly2); g.lineTo(lx + sb, ly2); g.moveTo(lx, ly2 - 9); g.lineTo(lx, ly2 + 9); g.moveTo(lx + sb, ly2 - 9); g.lineTo(lx + sb, ly2 + 9); g.stroke();
    g.fillStyle = '#f0f0f0'; g.fillText('5.25 = one figure tall (both panels)', lx + sb + 12, ly2 + 1); }
  { const ly3 = ly2 + 32; g.font = '18px sans-serif'; g.fillStyle = '#c9ccd3';
    g.fillText('Key: setup, its beats, what it is, lens height (wedge colour = the light of its beats). Lens positions from each module\'s CAMERA export.', 22, ly3); }
  const cols = 3, colW = (w - 40) / cols, rowH = 29, ky = ly2 + 66;
  D.cams.filter((c) => !c.alt).forEach((c, i) => {
    const col = Math.floor(i / 5), row = i % 5, x = 22 + col * colW, y = ky + row * rowH;
    g.font = 'bold 20px sans-serif'; g.fillStyle = COL[c.group] || '#ccc'; g.fillText(c.id, x, y);
    const beats = (c.beats || []).map((b) => b.slice(1)).join(',');
    g.font = '17px sans-serif'; g.fillStyle = '#e6e6e6';
    let txt = `B${beats}  ${SHORT[c.id] || c.label}  h${(+c.pos[1]).toFixed(1)}`;
    while (g.measureText(txt).width > colW - 56 && txt.length > 8) txt = txt.slice(0, -2) + '…';
    g.fillText(txt, x + 46, y);
  });
  if (D.missing.length) { g.font = 'bold 20px sans-serif'; g.fillStyle = '#ff7070'; g.fillText('missing: ' + D.missing.join(', '), 22, h - 10); }
}
