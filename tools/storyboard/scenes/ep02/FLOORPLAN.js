// FLOORPLAN (Part 2 layout map, never a video frame): the apartment from straight above (orthographic, the front door
// at the TOP, +x / the closet wall to the RIGHT: the screen direction of looking from the living room toward the front
// door), walls cut at CUT height with a clipping plane (Sims-style "walls down"), evenly lit. Part 2's barricade state
// (B17: closet SHUT, the couch lengthwise down the hallway against the slats, the throw over its back, the torn strip
// by the couch leg) with the closet's real interior drawn in (rod, the three coats, the brass peephole on the back
// wall) and Milo + Brody seated on the barricade for scale. Drawn on top (2D overlay): a dashed ghost of the couch's
// living-room spot ("couch until B15"), the closet door's open position B03-B14 as a dashed swing arc, and every shot
// camera S01..S17 read from the shot modules' exported CAMERA {pos, target, fov (vertical, 9:16), label}: a wedge
// (apex = lens, opening = the horizontal fov, pointing at the target), colour-coded by part of the episode; a hollow
// apex = the lens stands behind a wall the shot hides (B5 cheat). Labels are placed automatically (no overlaps,
// leader lines when nudged).
// Top right: an inset of the OPEN closet (B03-B14) seen from the hallway, a second local three.js render (rod, the three
// coats, the peephole between the charcoal and orange sleeves), numbered and keyed below it.
//   cd tools/storyboard && node render.js ../../series/dont-open-the-door/ep02/storyboard scenes/ep02/FLOORPLAN.js:1800x2250
// params: { cut (wall cut height, 5.4), labels (0 = no overlay), inset (0 = none), report (1 = camera checks to stderr) }
import * as THREE from 'three';
import { makeMilo, makeBrody } from '../../lib/figures.js';
import { makeApartment2, makeCouch2, EP02_STATE, CLOSET, BARRICADE, OPEN_WIDE } from '../../lib/ep02-set.js';
import { seat, SEAT } from '../../lib/ep02-g1117.js';
import { LAYOUT } from '../../lib/set.js';
import { metalEnv } from '../../lib/helpers-g1.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const IDS = Array.from({ length: 17 }, (_, i) => `S${String(i + 1).padStart(2, '0')}`);
const SHOT_ASPECT = 9 / 16;              // every shot is 1080x1920: CAMERA.fov is the vertical fov
const CUT = 5.4;                         // walls cut here (a figure is 5.25 tall)
const CONTENTS_CUT = 6.95;               // the closet contents are cut higher (just under the shelf) so the rod + hangers show
const S = 70;                            // pixels per world unit
const MAP = { x0: -12.75, z0: -15.25 };  // world point at the map's top-left corner (below the header)
const HEADER = 118, BAND = 326;          // px: title band on top, legend + shot key at the bottom
const INSET = { x: 1444, y: 132, w: 344, h: 430 }; // px: the open-closet inset (top right, outside the apartment)
const COL = { open: '#35c9ff', barricade: '#ff5aa8' };
const DOOR = '#9ff0c0', COUCH = '#ffe2a8', BRASS = '#f2c55c';
const groupOf = (id) => (+id.slice(1) <= 9 ? 'open' : 'barricade');
// short names for the key (the full setups are in beats.json / BEAT_SHEET.md); falls back to CAMERA.label
const SHORT = {
  S01: 'ECU peephole, coat gap', S02: 'CU Milo at the open closet', S03: 'OTS Milo: closet swings open',
  S04: 'fridge-note insert (cheated)', S05: 'Brody frisking the coats', S06: 'MCU Brody from the hinge edge',
  S07: "back wall's POV out at Brody", S08: 'two-shot from the front-door side', S09: 'CU the three gray fingers',
  S10: 'wide: the barricade', S11: 'Milo on the barricade couch', S12: 'CU Milo, slats behind',
  S13: "insert: Milo's POV at the phone", S14: 'two-shot from the coat-hook wall', S15: 'MCU Brody whispering',
  S16: 'CU Milo (the freeze)', S17: 'ECU the phone screen',
};

// where a lens stands (x, z on the plan): null = in a room a person could stand in; otherwise a short note
function whereIs([x, y, z]) {
  const inR = (x0, x1, z0, z1) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  if (y <= 0 || y >= LAYOUT.wallH) return 'above the ceiling or under the floor';
  if (inR(-3.6, 3.6, -14, -4) || inR(-12, 7, -4, 10)) return null;                       // hallway, living room
  if (inR(3.6, 5.7, -10.1, -7.1) || inR(3.95, 5.7, -10.3, -6.9)) return null;            // the (open) closet
  if (inR(-12, -3.95, -14, -4.35)) return "in Milo's room, behind the coat-hook wall";
  if (inR(3.95, 7, -14, -4.35)) return 'in the bathroom, behind the closet wall';
  if (inR(-12.35, 7.35, -14.35, 10.35)) return 'inside a wall';
  return 'outside the apartment';
}

// The open closet (B06 state) from the hallway, square on, rendered by its own small renderer into a 2D canvas.
function renderInset() {
  const { w: IW, h: IH } = INSET;
  const r2 = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r2.setPixelRatio(1); r2.setSize(IW, IH);
  r2.shadowMap.enabled = true; r2.shadowMap.type = THREE.PCFSoftShadowMap;
  r2.toneMapping = THREE.ACESFilmicToneMapping; r2.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x23272e);
  const apt = makeApartment2('B06', { ceilingLights: false });
  sc.add(apt);
  const pm = new THREE.PMREMGenerator(r2);
  metalEnv(sc, pm.fromScene(new RoomEnvironment(), 0.04).texture, 1.1);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x6a6058, 1.5));
  const key = new THREE.PointLight(0xfff4e6, 70, 30, 1.3); key.position.set(-1.0, 7.6, -7.4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; sc.add(key);
  const inner = new THREE.PointLight(0xfff4e6, 7, 4.5, 1.2); inner.position.set(4.1, 5.6, -8.6); sc.add(inner);
  const cam = new THREE.PerspectiveCamera(30, IW / IH, 2.7, 60);
  cam.position.set(-6.2, 4.9, -8.6); cam.lookAt(5.7, 4.75, -8.6); cam.updateMatrixWorld(true);
  r2.render(sc, cam);
  const cv = document.createElement('canvas'); cv.width = IW; cv.height = IH;
  cv.getContext('2d').drawImage(r2.domElement, 0, 0);
  const at = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * IW, (1 - v.y) / 2 * IH]; };
  const items = [
    ['rod', at(V(4.9, 6.5, -8.57)), [0, 0]],
    ["Milo's charcoal parka", at(V(4.62, 5.0, -9.6)), [0, 0]],
    ['old brown coat (not theirs)', at(V(5.45, 3.15, -9.75)), [0, 0]],
    ["Brody's orange puffer", at(V(4.6, 5.0, -7.7)), [0, 0]],
    ['peephole, back wall, y 4.75', at(V(5.7, 4.75, -8.6)), [4, 118]], // marker below the coats, leader up to it
  ];
  pm.dispose(); r2.dispose(); r2.forceContextLoss();
  return { canvas: cv, items };
}

export default async function ({ W, H, params, renderer }) {
  // ---- the shot cameras
  const cams = [], missing = [];
  for (const id of IDS) {
    try {
      const m = await import(`./${id}.js`);
      if (m.CAMERA && m.CAMERA.pos && m.CAMERA.target) cams.push({ id, ...m.CAMERA });
      else missing.push(`${id} (no CAMERA export)`);
    } catch (e) { missing.push(`${id} (${String(e.message || e).slice(0, 60)})`); }
  }
  const beatsOf = {};
  for (const [b, st] of Object.entries(EP02_STATE)) (beatsOf[st.shot] ||= []).push(b);
  const inset = params.inset === 0 ? null : renderInset();

  // ---- the set: barricade state, closet interior real, open top
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x23272e);
  const apt = makeApartment2('B17', { cutaway: true, interior: 'real', ceilingLights: false });
  const ud = apt.userData;
  if (ud.shelf) ud.shelf.visible = false;
  renderer.localClippingEnabled = true;
  const cut = [new THREE.Plane(V(0, -1, 0), params.cut ?? CUT)];
  const cutHi = [new THREE.Plane(V(0, -1, 0), CONTENTS_CUT)];
  const inContents = new Set(); ud.contents.traverse((o) => inContents.add(o));
  apt.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    o.material.clippingPlanes = inContents.has(o) ? cutHi : cut;
    o.material.side = THREE.DoubleSide; // cut walls show their thickness
    o.material.clipShadows = true;
  });
  scene.add(apt);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a6058, 1.75));
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.45); sun.position.set(6, 40, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 120 }); scene.add(sun);

  // Milo + Brody seated on the barricade (S14's seats: Brody at the front-door end, Milo at the living-room end)
  const milo = makeMilo(); seat(milo, { ...SEAT.milo }); scene.add(milo);
  const brody = makeBrody({ sandals: false }); seat(brody, { ...SEAT.brody }); scene.add(brody);

  // ---- the orthographic plan camera: straight down, -z (front door) up the page, +x to the right
  const camera = new THREE.OrthographicCamera(0, 0, 0, 0, 1, 200);
  const cw = W / S, ch = H / S, cx = MAP.x0 + cw / 2, cz = MAP.z0 - HEADER / S + ch / 2;
  Object.assign(camera, { left: -cw / 2, right: cw / 2, top: ch / 2, bottom: -ch / 2 });
  camera.position.set(cx, 60, cz); camera.up.set(0, 0, -1); camera.lookAt(cx, 0, cz);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);

  // ---- geometry for the overlay (computed in 3D, drawn in 2D)
  apt.updateMatrixWorld(true);
  const ghost = makeCouch2(); ghost.position.set(LAYOUT.couch.x, 0, LAYOUT.couch.z); ghost.updateMatrixWorld(true);
  const ghostBox = new THREE.Box3().setFromObject(ghost);
  const { hinge, leaf } = ud;
  const hingeW = hinge.getWorldPosition(V(0, 0, 0));
  const leafEdge = (ang) => { // the leaf's free (knob) edge at hinge angle `ang`
    const keep = hinge.rotation.y; hinge.rotation.y = ang; hinge.updateMatrixWorld(true);
    const p = leaf.localToWorld(V(LAYOUT.closet.w / 2, 0, 0)); hinge.rotation.y = keep; hinge.updateMatrixWorld(true);
    return p;
  };
  const shutEdge = leafEdge(0), openEdge = leafEdge(OPEN_WIDE);
  const mHead = milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), bHead = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));

  // ---- the camera checks
  const notes = cams.map((c) => ({ id: c.id, where: whereIs(c.pos) }));
  if (params.report) {
    console.error('FLOORPLAN cams ' + JSON.stringify(cams.map((c) => [c.id, c.pos.map((v) => +v.toFixed(2)), c.fov])));
    console.error('FLOORPLAN where ' + JSON.stringify(notes.filter((n) => n.where)));
    console.error('FLOORPLAN seated head y: milo ' + mHead.y.toFixed(2) + ' brody ' + bHead.y.toFixed(2) + ' | hinge ' + hingeW.toArray().map((v) => v.toFixed(2)) + ' shut edge ' + shutEdge.toArray().map((v) => v.toFixed(2)) + ' open edge ' + openEdge.toArray().map((v) => v.toFixed(2)));
    if (missing.length) console.error('FLOORPLAN missing ' + missing.join(', '));
  }

  const overlay = (g, w, h) => {
    if (params.labels === 0) return;
    drawOverlay(g, w, h, { camera, cams, notes, beatsOf, ghostBox, hingeW, shutEdge, openEdge, milo: mHead, brody: bHead, missing, inset });
  };
  return { scene, camera, overlay, post: { grain: 0, vignette: 0 }, exposure: 1.0 };
}

// =================================================================================================== 2D overlay
function drawOverlay(g, w, h, D) {
  const P = (x, z, y = 0) => { const v = V(x, y, z).project(D.camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  const obstacles = []; // [x0, y0, x1, y1] rects the camera labels avoid
  const rr = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect(x, y, ww, hh, r); };
  const tag = (text, x, y, { font = 'bold 24px sans-serif', fg = '#ffe2a8', bg = 'rgba(14,16,21,0.82)', border = null, pad = 9, hgt = 34, align = 'center', obstacle = true } = {}) => {
    g.font = font; const tw = g.measureText(text).width + pad * 2;
    const x0 = align === 'center' ? x - tw / 2 : align === 'left' ? x : x - tw;
    g.fillStyle = bg; rr(x0, y - hgt / 2, tw, hgt, 8); g.fill();
    if (border) { g.strokeStyle = border; g.lineWidth = 2.5; g.stroke(); }
    g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, x0 + pad, y + 1);
    const box = [x0, y - hgt / 2, x0 + tw, y + hgt / 2];
    if (obstacle) obstacles.push(box);
    return box;
  };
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
  const num = (n, x, y, r = 14) => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = 'rgba(10,12,16,0.92)'; g.fill(); g.strokeStyle = BRASS; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.35)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, y + 1);
  };

  // ---- header
  g.fillStyle = 'rgba(14,16,21,0.94)'; g.fillRect(0, 0, w, HEADER - 14);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = 'bold 40px sans-serif'; g.fillStyle = '#f4f4f4';
  g.fillText('Part 2 - floor plan + camera positions (3D layout map, not AI)', 26, 52);
  g.font = '23px sans-serif'; g.fillStyle = '#c9ccd3';
  g.fillText('Local three.js render seen from straight above, walls cut at 5.4 (a figure is 5.25 tall). Front door at the top, closet on the right.', 26, 88);

  // ---- room labels (muted)
  const roomFont = 'bold 24px sans-serif', roomFg = '#d8c9a6', roomBg = 'rgba(14,16,21,0.62)';
  const rooms = [["MILO'S ROOM", -8.0, -13.35], ['FRONT DOOR', 0, -14.72], ['ENTRY HALL', -1.75, -9.55], ['BATHROOM', 5.45, -13.3],
    ['CLOSET', 4.85, -6.15], ['LIVING ROOM', 2.4, 8.9], ['KITCHEN', -10.3, 5.2], ["BRODY'S ROOM", 10.25, 2.2]];
  for (const [t, x, z] of rooms) { const [px, py] = P(x, z); tag(t, px, py, { font: roomFont, fg: roomFg, bg: roomBg, hgt: 34 }); }

  // ---- the couch's living-room spot until B15 (dashed ghost) + where it went
  const gb = D.ghostBox, [gx0, gy0] = P(gb.min.x, gb.min.z), [gx1, gy1] = P(gb.max.x, gb.max.z);
  g.fillStyle = 'rgba(255,226,168,0.10)'; g.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
  line([[gx0, gy0], [gx1, gy0], [gx1, gy1], [gx0, gy1], [gx0, gy0]], { color: COUCH, width: 3, dash: [14, 9] });
  tag('couch until B15', (gx0 + gx1) / 2, (gy0 + gy1) / 2 - 16, { font: 'bold 28px sans-serif', fg: COUCH, hgt: 40 });
  tag('B15: turned + pushed into the hall', (gx0 + gx1) / 2, (gy0 + gy1) / 2 + 30, { font: 'bold 21px sans-serif', fg: COUCH, hgt: 30 });
  const mv0 = P(2.6, gb.min.z - 0.2), mv1 = P(2.2, BARRICADE.zEnds[1] + 0.3), mvc = [(mv0[0] + mv1[0]) / 2 + 60, (mv0[1] + mv1[1]) / 2];
  const curve = []; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; curve.push([u * u * mv0[0] + 2 * u * t * mvc[0] + t * t * mv1[0], u * u * mv0[1] + 2 * u * t * mvc[1] + t * t * mv1[1]]); }
  line(curve, { color: COUCH, width: 3, dash: [10, 8] }); arrowHead(curve[curve.length - 3], curve[curve.length - 1], COUCH);
  tag('barricade B15-B29', P(BARRICADE.pos.x, -4.95)[0], P(BARRICADE.pos.x, -4.95)[1], { font: 'bold 22px sans-serif', fg: COUCH, hgt: 32 });

  // ---- the closet door: shut (B15+); its open position B03-B14 as a dashed swing arc around the hinge
  const hz = D.hingeW, a0 = Math.atan2(D.shutEdge.z - hz.z, D.shutEdge.x - hz.x);
  let a1 = Math.atan2(D.openEdge.z - hz.z, D.openEdge.x - hz.x);
  while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a1 - a0 < -Math.PI) a1 += 2 * Math.PI; // the short way: out into the hallway
  const rad = Math.hypot(D.shutEdge.x - hz.x, D.shutEdge.z - hz.z);
  const arc = []; for (let i = 0; i <= 48; i++) { const a = a0 + (a1 - a0) * i / 48; arc.push(P(hz.x + rad * Math.cos(a), hz.z + rad * Math.sin(a))); }
  line(arc, { color: DOOR, width: 3, dash: [10, 8] });
  arrowHead(arc[arc.length - 4], arc[arc.length - 1], DOOR, 18);
  line([P(hz.x, hz.z), P(D.openEdge.x, D.openEdge.z)], { color: DOOR, width: 8, dash: [18, 8] });
  const hp = P(hz.x, hz.z); g.beginPath(); g.arc(hp[0], hp[1], 6, 0, Math.PI * 2); g.fillStyle = DOOR; g.fill();
  const oe = P(D.openEdge.x, D.openEdge.z);
  const dl = tag('closet door open wide B03-B14', oe[0] - 26, oe[1] - 34, { font: 'bold 22px sans-serif', fg: DOOR, hgt: 32, align: 'right' });
  const sl = P(3.3, -12.95); tag('door shut B15+', sl[0], sl[1], { font: 'bold 22px sans-serif', fg: DOOR, hgt: 30, align: 'right' });
  line([[sl[0] - 4, sl[1] + 14], P(3.42, -10.35)], { color: DOOR, width: 2 });
  // the closet interior outline + the peephole on its back wall (brass dot)
  { const [x0, y0] = P(CLOSET.box.x0, CLOSET.box.z0), [x1, y1] = P(CLOSET.box.x1, CLOSET.box.z1);
    g.setLineDash([5, 5]); g.strokeStyle = BRASS; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
    const [px, py] = P(CLOSET.peephole.x - 0.06, CLOSET.peephole.z); g.fillStyle = '#c29a45'; g.strokeStyle = '#000'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(px, py, 9, 0, Math.PI * 2); g.fill(); g.stroke(); num(5, px + 1, py + 24, 12); }
  // numbered closet items on the plan (same numbers as the inset key)
  num(1, ...P(4.9, -8.57), 12); num(2, ...P(4.95, -9.6), 12); num(3, ...P(5.5, -10.05), 12); num(4, ...P(4.95, -7.4), 12);

  // ---- the boys
  for (const [t, p, fg] of [['Milo', D.milo, '#f0f0f0'], ['Brody', D.brody, '#ffb067']]) {
    const a = P(p.x, p.z), l = P(p.x - (t === 'Brody' ? 2.5 : 1.75), p.z);
    const box = tag(t, l[0], l[1], { font: 'bold 24px sans-serif', fg, hgt: 32, align: 'right' });
    line([[box[2], l[1]], [a[0] - 22, a[1]]], { color: fg, width: 2 });
  }

  // ---- the open-closet inset (top right) + its key
  if (D.inset) {
    const I = INSET;
    g.fillStyle = 'rgba(14,16,21,0.95)'; rr(I.x - 8, I.y - 6, I.w + 16, I.h + 236, 12); g.fill();
    g.drawImage(D.inset.canvas, I.x, I.y);
    g.strokeStyle = BRASS; g.lineWidth = 2.5; g.strokeRect(I.x, I.y, I.w, I.h);
    D.inset.items.forEach(([, [x, y], [dx, dy]], i) => {
      if (dx || dy) { const d = Math.hypot(dx, dy), k = 1 - 17 / d; line([[I.x + x + dx, I.y + y + dy], [I.x + x + dx * (1 - k), I.y + y + dy * (1 - k)]], { color: BRASS, width: 2.5 }); }
      num(i + 1, I.x + x + dx, I.y + y + dy);
    });
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = 'bold 21px sans-serif'; g.fillStyle = BRASS;
    g.fillText('INSET: closet OPEN (B03-B14),', I.x + 2, I.y + I.h + 22);
    g.fillText('seen from the hallway', I.x + 2, I.y + I.h + 47);
    D.inset.items.forEach(([t], i) => {
      const y = I.y + I.h + 84 + i * 30; num(i + 1, I.x + 14, y, 12);
      g.font = 'bold 21px sans-serif'; g.fillStyle = '#eeeeee'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, I.x + 34, y + 1);
    });
    obstacles.push([I.x - 8, I.y - 6, I.x + I.w + 8, I.y + I.h + 230]);
  }

  // ---- cameras: wedges first (shortened when another lens stands inside the wedge), then labels placed around them
  const L0 = 1.35 * S;
  const geo = D.cams.map((c) => {
    const a = P(c.pos[0], c.pos[2]), t = P(c.target[0], c.target[2]);
    const dir = Math.atan2(t[1] - a[1], t[0] - a[0]);
    const half = Math.atan(Math.tan(c.fov * Math.PI / 360) * SHOT_ASPECT);
    return { c, a, dir, half, col: COL[groupOf(c.id)], wall: D.notes.find((n) => n.id === c.id).where };
  });
  for (const q of geo) {
    let L = L0;
    for (const o of geo) {
      if (o === q) continue;
      const d = Math.hypot(o.a[0] - q.a[0], o.a[1] - q.a[1]);
      let da = Math.abs(Math.atan2(o.a[1] - q.a[1], o.a[0] - q.a[0]) - q.dir); if (da > Math.PI) da = 2 * Math.PI - da;
      if (da < q.half + 0.35 && d < L / 0.45) L = Math.max(0.6 * S, Math.min(L, 0.45 * d));
    }
    q.pts = [q.a]; for (let i = 0; i <= 12; i++) { const an = q.dir - q.half + 2 * q.half * i / 12; q.pts.push([q.a[0] + L * Math.cos(an), q.a[1] + L * Math.sin(an)]); }
    q.samples = [q.a]; for (const f of [0.15, 0.35, 0.55, 0.75, 0.95]) for (const u of [-1, -0.5, 0, 0.5, 1]) { const an = q.dir + u * q.half; q.samples.push([q.a[0] + f * L * Math.cos(an), q.a[1] + f * L * Math.sin(an)]); }
  }
  for (const q of geo) {
    g.beginPath(); q.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = q.col + '66'; g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = 6; g.stroke();
    g.strokeStyle = q.col; g.lineWidth = 3; g.stroke();
  }
  for (const q of geo) { // apex: solid = the lens is in the room; hollow = behind a hidden wall (B5 cheat)
    g.beginPath(); g.arc(q.a[0], q.a[1], 9, 0, Math.PI * 2);
    g.fillStyle = q.wall ? '#111' : q.col; g.fill(); g.strokeStyle = q.wall ? q.col : '#111'; g.lineWidth = q.wall ? 4 : 2.5; g.stroke();
    obstacles.push([q.a[0] - 11, q.a[1] - 11, q.a[0] + 11, q.a[1] + 11]);
  }
  // label placement: candidates on rings around the apex; cost = distance + overlaps (labels, obstacles, wedges)
  g.font = 'bold 32px sans-serif';
  const inPoly = (x, y, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const crowd = (q) => geo.filter((o) => Math.hypot(o.a[0] - q.a[0], o.a[1] - q.a[1]) < 220).length;
  const order = [...geo].sort((p, q) => crowd(q) - crowd(p));
  const placed = [];
  for (const q of order) {
    const tw = g.measureText(q.c.id).width + 22, th = 44;
    let best = null;
    for (const r of [26, 44, 66, 92, 122, 156, 195, 240, 290]) for (let k = 0; k < 24; k++) {
      const an = q.dir + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12;
      const cx = q.a[0] + (r + tw / 2) * Math.cos(an), cy = q.a[1] + (r + th / 2) * Math.sin(an);
      const box = [cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2];
      if (box[0] < 6 || box[2] > w - 6 || box[1] < HEADER || box[3] > h - BAND - 6) continue;
      let cost = r;
      for (const o of obstacles) cost += ov(box, o) * 3;
      for (const p of placed) cost += ov(box, p) * 60;
      for (const o of geo) {
        let n = 0;
        for (const [sx, sy] of [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]], [cx, cy], [cx, box[1]], [cx, box[3]], [box[0], cy], [box[2], cy]]) if (inPoly(sx, sy, o.pts)) n++;
        for (const [sx, sy] of o.samples) if (sx > box[0] && sx < box[2] && sy > box[1] && sy < box[3]) n++;
        cost += n * (o === q ? 300 : 140);
      }
      if (!best || cost < best.cost) best = { cost, box, cx, cy, r };
    }
    placed.push(best.box); q.label = best;
  }
  for (const q of geo) { // leaders first so no line crosses a label
    const { box, r } = q.label;
    if (r > 26) {
      const ex = Math.max(box[0], Math.min(q.a[0], box[2])), ey = Math.max(box[1], Math.min(q.a[1], box[3]));
      line([q.a, [ex, ey]], { color: q.col, width: 3 });
    }
  }
  for (const q of geo) {
    const { box, cx, cy } = q.label;
    g.fillStyle = 'rgba(10,12,16,0.92)'; rr(box[0], box[1], box[2] - box[0], box[3] - box[1], 9); g.fill();
    g.strokeStyle = q.col; g.lineWidth = 3; g.stroke();
    g.fillStyle = q.col; g.font = 'bold 32px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.c.id, cx, cy + 2);
  }
  D.placed = geo.map((q) => [q.c.id, q.label.box.map(Math.round)]);

  // ---- bottom band: legend + shot key
  const y0 = h - BAND;
  g.fillStyle = 'rgba(14,16,21,0.96)'; g.fillRect(0, y0, w, BAND);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  let lx = 26; const ly = y0 + 34;
  const legendWedge = (col, label, hollow, fg = col) => {
    const a = [lx + 6, ly], pts = [a, [lx + 56, ly - 17], [lx + 56, ly + 17]];
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = col + '66'; g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(a[0], a[1], 9, 0, Math.PI * 2); g.fillStyle = hollow ? '#111' : col; g.fill(); g.strokeStyle = hollow ? col : '#111'; g.lineWidth = hollow ? 4 : 2; g.stroke();
    g.font = 'bold 24px sans-serif'; g.fillStyle = fg; g.fillText(label, lx + 70, ly + 1); lx += 70 + g.measureText(label).width + 36;
  };
  legendWedge(COL.open, 'closet open: S01-S09', false);
  legendWedge(COL.barricade, 'barricade: S10-S17', false);
  legendWedge('#cccccc', 'hollow dot = lens behind a wall the shot hides (B5 cheat)', true, '#e8e8e8');
  const ly2 = ly + 44; lx = 26;
  g.setLineDash([12, 8]); g.strokeStyle = COUCH; g.lineWidth = 3; g.strokeRect(lx, ly2 - 13, 52, 26); g.setLineDash([]);
  g.font = 'bold 24px sans-serif'; g.fillStyle = COUCH; g.fillText('couch spot until B15', lx + 66, ly2 + 1); lx += 66 + g.measureText('couch spot until B15').width + 36;
  g.setLineDash([10, 7]); g.strokeStyle = DOOR; g.lineWidth = 3; g.beginPath(); g.arc(lx, ly2 + 16, 32, -Math.PI / 2, 0); g.stroke(); g.setLineDash([]);
  g.fillStyle = DOOR; g.fillText('closet door swing (open B03-B14)', lx + 46, ly2 + 1); lx += 46 + g.measureText('closet door swing (open B03-B14)').width + 36;
  const sb = 5.25 * S; g.strokeStyle = '#f0f0f0'; g.lineWidth = 4; g.beginPath(); g.moveTo(lx, ly2); g.lineTo(lx + sb, ly2); g.moveTo(lx, ly2 - 10); g.lineTo(lx, ly2 + 10); g.moveTo(lx + sb, ly2 - 10); g.lineTo(lx + sb, ly2 + 10); g.stroke();
  g.fillStyle = '#f0f0f0'; g.fillText('5.25 = one figure tall', lx + sb + 14, ly2 + 1);
  // shot key: id, beats, short name, lens height
  const cols = 3, colW = (w - 52) / cols, rowH = 34, ky = ly2 + 50;
  D.cams.forEach((c, i) => {
    const col = Math.floor(i / 6), row = i % 6, x = 26 + col * colW, y = ky + row * rowH;
    g.font = 'bold 24px sans-serif'; g.fillStyle = COL[groupOf(c.id)]; g.fillText(c.id, x, y);
    const beats = (D.beatsOf[c.id] || []).map((b) => b.slice(1)).join(',');
    g.font = '22px sans-serif'; g.fillStyle = '#e6e6e6';
    let txt = `B${beats}  ${SHORT[c.id] || c.label}${/push-in/.test(c.label || '') ? ' + push-in' : ''}  h${c.pos[1].toFixed(1)}`;
    while (g.measureText(txt).width > colW - 64 && txt.length > 8) txt = txt.slice(0, -2) + '…';
    g.fillText(txt, x + 50, y);
  });
  if (D.missing.length) { g.font = 'bold 20px sans-serif'; g.fillStyle = '#ff7070'; g.fillText('missing: ' + D.missing.join(', '), 26, h - 14); }
}
