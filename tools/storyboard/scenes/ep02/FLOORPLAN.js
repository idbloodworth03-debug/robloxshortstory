// FLOORPLAN (Part 2 story v2 layout map, never a video frame): the v2 apartment (lib/ep02v2-set.js) from straight above
// (orthographic, the front door at the TOP, +x / the closet wall to the RIGHT: the screen direction of looking from the
// living room toward the front door), walls cut at CUT height with a clipping plane (Sims-style "walls down"), evenly
// lit. A local three.js render with a 2D overlay; not AI output.
// The set as built for v2, in the late-night state (B15-B17): the closet open wide with its real interior (rod, the
// coats, the brass peephole on the back wall at Part 1's glint height), Milo sitting on the hall floor against the
// coat-hook wall (arms resting: the figures are for scale), the dead propped phone against the black sneaker, Brody asleep on the
// couch with his head on the folded throw at its left arm, a few steps from Milo's bedroom door.
// Drawn on top (2D overlay):
//   - the marks: the closet's back-wall peephole, Milo's bedroom door and its peephole (there from B18), the couch, the
//     front door, Milo's spot on the hall floor, the propped phone and its beam to the closet peephole, Brody's other
//     spots (hall floor B11-B12, at the bedroom door B19-B20) and his walks (orange, dashed);
//   - the RED door-to-door path of the thing: (1) the front door (Brody answered it, B05) -> (2) the closet (it switched
//     doors when the light outside died, B06) -> (3) Milo's bedroom door (it switched again in the dark, B18);
//   - every v2 setup camera S01..S13 read from the shot modules' exported CAMERA {pos, target, fov (vertical, 9:16),
//     label}: a wedge (apex = the lens, opening = the horizontal fov, pointing at the target), coloured by the light
//     state of its beats; a hollow apex = the lens stands behind a wall the shot hides (B5 cheat). S05's pan (front door
//     to the closet) is a curved arrow from its start wedge to the direction it ends on (MOVES below; a module's
//     CAMERA.end wins). A wedge is shortened when another lens at a similar height stands inside it. Labels are placed
//     automatically (no overlaps, leader lines when nudged).
// Right side: two small elevation insets (second and third local renders): the open closet seen from the hall (the
// peephole between the coats) and Milo's bedroom door seen from the living room (Brody at the knob, B19-B20), each with
// a height ruler (a figure is 5.25 tall; both peepholes are at 6.21).
//   cd tools/storyboard && node render.js ../../series/dont-open-the-door/ep02/storyboard scenes/ep02/FLOORPLAN.js:1800x2250
// params: { cut (wall cut height, 5.4), labels (0 = no overlay), inset (0 = none), report (1 = camera checks to stderr) }
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeMilo, makeBrody } from '../../lib/figures.js';
import { LAYOUT } from '../../lib/set.js';
import { metalEnv, blankPhone } from '../../lib/helpers-g4.js';
import {
  makeApartmentV2, SETUPS_V2, PEEPHOLE_CLOSET, PEEPHOLE_BEDROOM, BEDROOM_DOOR, BEDROOM_KNOB, COUCH, FRONT_DOOR,
  FLOOR_SPOTS, PHONE_PROP, seatOnHallFloor, brodyAsleepPose, brodyHandOnKnob, proppedPhonePose,
} from '../../lib/ep02v2-set.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const IDS = Object.keys(SETUPS_V2).sort();  // S01..S13
const SHOT_ASPECT = 9 / 16;              // every shot is 1080x1920: CAMERA.fov is the vertical fov
const CUT = 5.4;                         // walls cut here (a figure is 5.25 tall)
const CONTENTS_CUT = 6.95;               // the closet contents are cut higher (just under the shelf) so the rod + hangers show
const FIG = 5.25;                        // a standard figure's height
const S = 70;                            // pixels per world unit
const MAP = { x0: -12.75, z0: -15.25 };  // world point at the map's top-left corner (below the header)
const HEADER = 118, BAND = 330;          // px: title band on top, legend + shot key at the bottom
// the elevation insets (right side, over the empty outside strip and Brody's room, which plays no part in Part 2)
const INSETS = [
  { id: 'closet', x: 1440, y: 790, w: 344, h: 330 },
  { id: 'door', x: 1440, y: 1330, w: 344, h: 330 },
];
const keyH = (n) => 26 + n * 29;
// the light state of each setup's beats (the wedge colour)
const GROUP = { S01: 'dark', S02: 'beam', S03: 'beam', S04: 'beam', S05: 'beam', S06: 'beam', S07: 'beam', S08: 'prop', S09: 'prop', S10: 'prop', S11: 'dark', S12: 'dark', S13: 'dark' };
const COL = { beam: '#35c9ff', prop: '#5ff08a', dark: '#c59bff' };
const GROUP_LABEL = { beam: 'phone beam in hand, 3:01 (S02-S07)', prop: 'propped phone, 3:03-5:58 (S08-S10)', dark: 'pitch dark, 5:58-5:59 (S01, S11-S13)' };
const RED = '#ff3b3b', BRASS = '#f2c55c', DOOR = '#eef6ff', COUCH_C = '#ffe2a8', MILO_C = '#f0f0f0', BRODY_C = '#ffa64d', BEAM_C = '#cfe6ff';
// short names for the key (the full setups are in beats.json / SCRIPT.md); falls back to CAMERA.label
const SHORT = {
  S01: 'XCU the bedroom-door peephole', S02: "Part 1's last frame: the closet swings open", S03: 'OTS Milo into the open closet, push-in',
  S04: 'XCU the closet peephole, coat sleeves', S05: 'down the hall, pans to the closet', S06: "two-shot from the closet's back wall",
  S07: "CU Milo from the closet's back wall", S08: 'floor-level two-shot, the propped phone', S09: 'time-lapse wide from the living room',
  S10: 'low past the propped phone (it dies)', S11: 'medium behind the couch in the dark', S12: "Brody's hand on the knob (freeze)",
  S13: 'medium Milo on the hall floor, hands up',
};
// Brody's spots outside the couch (2D marks): S08 sits him 0.5 further down the hall than FLOOR_SPOTS (its cheat);
// at the bedroom door brodyHandOnKnob stands him at (knob.x - 1.4, knob.z + 2.0), as S12 uses it.
const BRODY_FLOOR = { x: FLOOR_SPOTS.brody.x, z: FLOOR_SPOTS.brody.z - 0.5 };
// A camera move big enough to change the plan: where it ENDS (a module's CAMERA.end wins when it exports one), drawn as a
// curved arrow from the start wedge. S05 pans from the front door to the open closet (scenes/ep02/S05.js CAM1, LOOK1,
// FOV1); the S03 push, the S01/S04 push-ins and the S11 dolly are small and are not drawn.
const MOVES = { S05: { pos: [-3.2, 6.0, -7.6], target: [3.6, 4.2, -8.4], fov: 60, what: 'pan', to: 'the closet (B06)' } };
const BRODY_DOOR = { x: BEDROOM_KNOB.x - 1.4, z: BEDROOM_KNOB.z + 2.0 };

// where a lens stands (x, z on the plan): null = in a room a person could stand in; otherwise a short note
function whereIs([x, y, z]) {
  const inR = (x0, x1, z0, z1) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  if (y <= 0 || y >= LAYOUT.wallH) return 'above the ceiling or under the floor';
  if (inR(-3.6, 3.6, -14, -4) || inR(-12, 7, -4, 10)) return null;                       // hallway, living room
  if (inR(3.6, 5.7, -10.1, -7.1) || inR(3.95, 5.7, -10.3, -6.9)) return null;            // the open closet
  if (inR(-12, -3.95, -14, -4.35)) return "in Milo's room, behind the coat-hook wall";
  if (inR(3.95, 7, -14, -4.35)) return 'in the bathroom, behind the closet wall';
  if (inR(-12.35, 7.35, -14.35, 10.35)) return 'inside a wall';
  return 'outside the apartment, behind the closet wall';
}

function hideCeiling(apt) { for (const c of apt.userData.ceilingLights || []) c.visible = false; }

// a small elevation render into a 2D canvas: { canvas, items: [[text, [x, y], [dx, dy]]], ruler: [[label, y px]] }
function renderInset({ w, h }, build) {
  const r2 = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r2.setPixelRatio(1); r2.setSize(w, h);
  r2.shadowMap.enabled = true; r2.shadowMap.type = THREE.PCFSoftShadowMap;
  r2.toneMapping = THREE.ACESFilmicToneMapping; r2.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x23272e);
  const pm = new THREE.PMREMGenerator(r2);
  const { camera, items, ruler, outline = [] } = build(sc, w / h);
  metalEnv(sc, pm.fromScene(new RoomEnvironment(), 0.04).texture, 1.1);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  r2.render(sc, camera);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(r2.domElement, 0, 0);
  const at = (p) => { const v = p.clone().project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  const out = { canvas: cv, items: items.map(([t, p, d]) => [t, at(p), d || [0, 0]]), ruler: ruler.map(([t, p]) => [t, at(p)]), outline: outline.map(at) };
  pm.dispose(); r2.dispose(); r2.forceContextLoss();
  return out;
}

// The open closet seen from the hallway, square on (the v2 peephole up at Part 1's glint between the re-spaced coats).
function closetInset(sc, aspect) {
  const apt = makeApartmentV2('B06'); hideCeiling(apt); sc.add(apt);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x6a6058, 1.5));
  const key = new THREE.PointLight(0xfff4e6, 70, 30, 1.3); key.position.set(-1.0, 7.6, -7.4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; sc.add(key);
  const inner = new THREE.PointLight(0xfff4e6, 8, 4.5, 1.2); inner.position.set(4.1, 5.8, -8.6); sc.add(inner);
  const cam = new THREE.PerspectiveCamera(38, aspect, 2.7, 60);
  cam.position.set(-6.2, 4.0, -8.55); cam.lookAt(5.7, 3.85, -8.55);
  const px = PEEPHOLE_CLOSET.x;
  return {
    camera: cam,
    items: [
      ['rod', V(4.9, 6.5, -7.25), [22, -12]], ["Milo's charcoal parka", V(4.62, 4.8, -9.45)], ['old brown coat (not theirs)', V(5.45, 2.9, -9.85)],
      ["Brody's orange puffer", V(4.6, 4.8, -7.55)], ['peephole, back wall, h 6.21', PEEPHOLE_CLOSET.clone().add(V(-0.06, 0, 0)), [-30, -42]],
    ],
    ruler: [['0', V(px, 0, -10.25)], ['5.25 figure', V(px, FIG, -10.25)], ['6.21 peephole', V(px, PEEPHOLE_CLOSET.y, -10.25)]],
  };
}

// Milo's bedroom door from the living room, square on, Brody's wristband hand on its knob (B19-B20), the peephole on.
function doorInset(sc, aspect) {
  const apt = makeApartmentV2('B19'); hideCeiling(apt); sc.add(apt);
  const brody = makeBrody({ sandals: false }); sc.add(brody);
  brodyHandOnKnob(brody, { turn: 0.42 });
  sc.add(new THREE.HemisphereLight(0xffffff, 0x6a6058, 1.6));
  const key = new THREE.PointLight(0xfff4e6, 80, 30, 1.3); key.position.set(-4.0, 8.2, 2.5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; sc.add(key);
  const cam = new THREE.PerspectiveCamera(41, aspect, 1, 80);
  cam.position.set(-3.0, 4.8, 9.0); cam.lookAt(-6.3, 3.8, -3.88); // from right of the door so his beanie doesn't hide the peephole
  const bx = BEDROOM_DOOR.slabX[1] + 0.35;
  return {
    camera: cam,
    items: [
      ['peephole, h 6.21 (there from B18)', PEEPHOLE_BEDROOM.clone(), [34, -30]], ['knob, h 3.4', BEDROOM_KNOB.clone(), [52, 34]],
      ['Brody, hand on the knob (B19-B20)', brody.userData.rig.head.getWorldPosition(V(0, 0, 0)).add(V(0, -1.2, 0)), [0, 0]],
    ],
    ruler: [['0', V(bx, 0, BEDROOM_DOOR.faceZ)], ['5.25 figure', V(bx, FIG, BEDROOM_DOOR.faceZ)], ['6.21 peephole', V(bx, PEEPHOLE_BEDROOM.y, BEDROOM_DOOR.faceZ)]],
    outline: [[-8.1, 0.05], [-8.1, 7.25], [-5.1, 7.25], [-5.1, 0.05]].map(([x, y]) => V(x, y, BEDROOM_DOOR.faceZ)), // the door slab (white on a white wall)
  };
}

export default async function ({ W, H, params, renderer }) {
  // ---- the shot cameras
  const cams = [], missing = [];
  for (const id of IDS) {
    try {
      const m = await import(`./${id}.js`);
      if (m.CAMERA && m.CAMERA.pos && m.CAMERA.target) cams.push({ id, ...m.CAMERA, end: m.CAMERA.end || MOVES[id] || null });
      else missing.push(`${id} (no CAMERA export)`);
    } catch (e) { missing.push(`${id} (${String(e.message || e).slice(0, 60)})`); }
  }
  const insets = params.inset === 0 ? [] : [
    { ...INSETS[0], title: 'A: the open closet, from the hall', r: renderInset(INSETS[0], closetInset) },
    { ...INSETS[1], title: "B: Milo's bedroom door, B19-B20", r: renderInset(INSETS[1], doorInset) },
  ];

  // ---- the set: late-night state (B17), the closet open wide with its real interior, open top
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x23272e);
  const apt = makeApartmentV2('B17', { cutaway: true, bedroomPeephole: true });
  hideCeiling(apt);
  const ud = apt.userData;
  if (ud.shelf) ud.shelf.visible = false;
  renderer.localClippingEnabled = true;
  const cut = [new THREE.Plane(V(0, -1, 0), params.cut ?? CUT)];
  const cutHi = [new THREE.Plane(V(0, -1, 0), CONTENTS_CUT)];
  const inContents = new Set(); ud.contents.traverse((o) => inContents.add(o));
  apt.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    for (const m of [].concat(o.material)) {
      m.clippingPlanes = inContents.has(o) ? cutHi : cut;
      m.side = THREE.DoubleSide; // cut walls show their thickness
      m.clipShadows = true;
    }
  });
  scene.add(apt);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a6058, 1.75));
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.45); sun.position.set(6, 40, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072); sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 120 }); scene.add(sun);
  { const pm = new THREE.PMREMGenerator(renderer); metalEnv(scene, pm.fromScene(new RoomEnvironment(), 0.04).texture, 1.0); }

  // Milo on the hall floor, hands over his mouth (B15-B19); Brody asleep on the couch (B13-B18); the dead propped phone
  const milo = makeMilo(); scene.add(milo); seatOnHallFloor(milo, 'milo');
  // resting arms: the hands-over-mouth pose (B14-B20) reads from straight above as a dark diamond of sleeves, not a boy
  { const r = milo.userData.rig; r.armR.rotation.set(-0.45, 0, 0.05); r.armL.rotation.set(-0.45, 0, -0.05); }
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  brodyAsleepPose(brody, { couch: ud.couch, faceTo: V(-4, 30, 6) });
  const pose = proppedPhonePose(PHONE_PROP.base, PHONE_PROP.target);
  const phone = blankPhone({ on: false }); phone.position.copy(pose.position); phone.quaternion.copy(pose.quaternion); scene.add(phone);

  // ---- the orthographic plan camera: straight down, -z (front door) up the page, +x to the right
  const camera = new THREE.OrthographicCamera(0, 0, 0, 0, 1, 200);
  const cw = W / S, ch = H / S, cx = MAP.x0 + cw / 2, cz = MAP.z0 - HEADER / S + ch / 2;
  Object.assign(camera, { left: -cw / 2, right: cw / 2, top: ch / 2, bottom: -ch / 2 });
  camera.position.set(cx, 60, cz); camera.up.set(0, 0, -1); camera.lookAt(cx, 0, cz);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);

  // ---- geometry for the overlay (computed in 3D, drawn in 2D)
  apt.updateMatrixWorld(true);
  const couchBox = new THREE.Box3().setFromObject(ud.couch);
  const mHead = milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), bHead = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const hingeW = ud.hinge.getWorldPosition(V(0, 0, 0));
  const leafEdge = ud.leaf.localToWorld(V(LAYOUT.closet.w / 2, 0, 0));

  // ---- the camera checks
  const notes = cams.map((c) => ({ id: c.id, where: whereIs(c.pos) }));
  if (params.report) {
    console.error('FLOORPLAN cams ' + JSON.stringify(cams.map((c) => [c.id, c.pos.map((v) => +v.toFixed(2)), c.fov])));
    console.error('FLOORPLAN where ' + JSON.stringify(notes.filter((n) => n.where)));
    console.error('FLOORPLAN heads: milo ' + mHead.toArray().map((v) => v.toFixed(2)) + ' brody ' + bHead.toArray().map((v) => v.toFixed(2)) + ' | couch ' + couchBox.min.toArray().map((v) => v.toFixed(2)) + ' .. ' + couchBox.max.toArray().map((v) => v.toFixed(2)) + ' | hinge ' + hingeW.toArray().map((v) => v.toFixed(2)) + ' leaf edge ' + leafEdge.toArray().map((v) => v.toFixed(2)));
    if (missing.length) console.error('FLOORPLAN missing ' + missing.join(', '));
  }

  const overlay = (g, w, h) => {
    if (params.labels === 0) return;
    const D = { camera, cams, notes, couchBox, milo: mHead, brody: bHead, hingeW, leafEdge, missing, insets };
    drawOverlay(g, w, h, D);
    if (params.report) console.error('FLOORPLAN labels ' + JSON.stringify(D.placed));
  };
  return { scene, camera, overlay, post: { grain: 0, vignette: 0 }, exposure: 1.0 };
}

// =================================================================================================== 2D overlay
function drawOverlay(g, w, h, D) {
  const P = (x, z, y = 0) => { const v = V(x, y, z).project(D.camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  const obstacles = []; // [x0, y0, x1, y1] rects the camera labels avoid
  const rr = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect(x, y, ww, hh, r); };
  const tag = (text, x, y, { font = 'bold 24px sans-serif', fg = '#ffe2a8', bg = 'rgba(14,16,21,0.84)', border = null, pad = 9, hgt = 34, align = 'center', obstacle = true } = {}) => {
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
  const dot = ([x, y], r, fill, stroke = '#000', lw = 2.5) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); obstacles.push([x - r - 2, y - r - 2, x + r + 2, y + r + 2]); };
  const num = (n, x, y, r = 14, ring = BRASS, fill = 'rgba(10,12,16,0.92)') => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.strokeStyle = ring; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.35)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, y + 1);
    obstacles.push([x - r, y - r, x + r, y + r]);
  };
  // a label at anchor + (dx, dy) px with a leader line back to the anchor
  const callout = (text, [ax, ay], [dx, dy], opts = {}) => {
    const { color = '#ffffff', font = 'bold 21px sans-serif', hgt = 31, align = dx < -4 ? 'right' : dx > 4 ? 'left' : 'center' } = opts;
    const lx = ax + dx, ly = ay + dy;
    g.font = font; const tw = g.measureText(text).width + 18;
    const x0 = align === 'center' ? lx - tw / 2 : align === 'left' ? lx : lx - tw;
    const ex = Math.max(x0, Math.min(ax, x0 + tw)), ey = Math.max(ly - hgt / 2, Math.min(ay, ly + hgt / 2));
    if (Math.hypot(ex - ax, ey - ay) > 8) line([[ax, ay], [ex, ey]], { color, width: 2 });
    return tag(text, lx, ly, { font, fg: color, hgt, align });
  };
  const bez = (a, c, b, n = 40) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return pts; };

  // ---- header
  g.fillStyle = 'rgba(14,16,21,0.94)'; g.fillRect(0, 0, w, HEADER - 14);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = 'bold 40px sans-serif'; g.fillStyle = '#f4f4f4';
  g.fillText('Part 2 (story v2) - floor plan + camera positions (3D layout map, not AI)', 26, 52);
  g.font = '23px sans-serif'; g.fillStyle = '#c9ccd3';
  g.fillText('Local three.js render from straight above, walls cut at 5.4 (a figure is 5.25 tall). Front door at the top, closet on the right. Set: late night (B15-B17), figures for scale.', 26, 88);

  // ---- room labels (muted)
  const roomFont = 'bold 24px sans-serif', roomFg = '#d8c9a6', roomBg = 'rgba(14,16,21,0.62)';
  const rooms = [["MILO'S ROOM", -8.0, -13.35], ['ENTRY HALL', -0.9, -12.35], ['BATHROOM', 5.45, -13.3],
    ['CLOSET', 4.85, -6.25], ['LIVING ROOM', 3.4, 8.9], ['KITCHEN', -10.3, 5.2]]; // Brody's room sits under inset B
  for (const [t, x, z] of rooms) { const [px, py] = P(x, z); tag(t, px, py, { font: roomFont, fg: roomFg, bg: roomBg, hgt: 34 }); }

  // ---- the front door
  { const fd = FRONT_DOOR, a = P(fd.x - LAYOUT.door.w / 2, fd.z), b = P(fd.x + LAYOUT.door.w / 2, fd.z);
    line([a, b], { color: DOOR, width: 7 });
    tag('FRONT DOOR', P(fd.x, -14.72)[0], P(fd.x, -14.72)[1], { font: 'bold 26px sans-serif', fg: DOOR, hgt: 36 }); }

  // ---- the closet: its open leaf (a thick dashed line from the hinge to the free edge, open wide from B03) and the
  //      back-wall peephole
  { const hp = P(D.hingeW.x, D.hingeW.z), ep = P(D.leafEdge.x, D.leafEdge.z);
    line([hp, ep], { color: DOOR, width: 5, dash: [14, 7] });
    callout('closet door, open wide from B03', [(hp[0] + ep[0]) / 2, (hp[1] + ep[1]) / 2], [0, 44], { color: DOOR, font: 'bold 19px sans-serif', hgt: 28, align: 'center' }); }
  const cp = P(PEEPHOLE_CLOSET.x - 0.06, PEEPHOLE_CLOSET.z);
  dot(cp, 10, BRASS, '#000', 3);
  callout('closet peephole, back wall, h 6.21', cp, [40, -92], { color: BRASS });

  // ---- Milo's bedroom door (on the living room's front wall, left of the hall mouth) + its peephole + knob
  { const z = BEDROOM_DOOR.faceZ, a = P(BEDROOM_DOOR.slabX[0], z), b = P(BEDROOM_DOOR.slabX[1], z);
    line([a, b], { color: DOOR, width: 9 });
    const kp = P(BEDROOM_KNOB.x, BEDROOM_KNOB.z); dot(kp, 6, '#b8893a', '#000', 2);
    const pp = P(PEEPHOLE_BEDROOM.x, PEEPHOLE_BEDROOM.z); dot(pp, 10, BRASS, '#000', 3);
    callout("MILO'S BEDROOM DOOR", [a[0] + 30, a[1] - 4], [-20, -42], { color: DOOR, font: 'bold 23px sans-serif', hgt: 34, align: 'right' });
    callout('its peephole, h 6.21 (from B18)', pp, [-60, 52], { color: BRASS }); }

  // ---- the couch
  { const cb = D.couchBox, [x0, y0] = P(cb.min.x, cb.min.z), [x1, y1] = P(cb.max.x, cb.max.z);
    g.setLineDash([12, 8]); g.strokeStyle = COUCH_C; g.lineWidth = 3; g.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8); g.setLineDash([]);
    tag('COUCH', (x0 + x1) / 2 + 90, y1 + 26, { font: 'bold 24px sans-serif', fg: COUCH_C, hgt: 34 });
    callout('Brody asleep B13-B18 (head on the throw)', P(D.brody.x, D.brody.z), [-70, 104], { color: BRODY_C }); }

  // ---- the propped phone and its beam onto the closet peephole (B11-B14)
  { const ph = P(PHONE_PROP.base.x, PHONE_PROP.base.z);
    line([ph, cp], { color: BEAM_C, width: 2, dash: [6, 6] });
    dot(ph, 6, '#0b0b0d', BEAM_C, 2.5);
    callout('propped phone + its beam (B11-B14)', ph, [40, 150], { color: BEAM_C, font: 'bold 18px sans-serif', hgt: 27, align: 'center' }); }

  // ---- Milo's spot on the hall floor
  { const mp = P(D.milo.x, D.milo.z);
    g.beginPath(); g.arc(mp[0], mp[1], 40, 0, Math.PI * 2); g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 7; g.stroke(); g.strokeStyle = MILO_C; g.lineWidth = 3.5; g.stroke();
    obstacles.push([mp[0] - 42, mp[1] - 42, mp[0] + 42, mp[1] + 42]);
    callout("Milo's spot, hall floor (B11-B20)", [mp[0], mp[1] - 40], [-6, -60], { color: MILO_C, font: 'bold 22px sans-serif', hgt: 33 }); }

  // ---- Brody's other spots and his walks (orange, dashed): hall floor -> couch (B13) -> the bedroom door (B19)
  { const bf = P(BRODY_FLOOR.x, BRODY_FLOOR.z), bd = P(BRODY_DOOR.x, BRODY_DOOR.z), cpt = P(-2.2, 1.15);
    const w1 = bez(bf, P(-1.2, -2.6), cpt, 30), w2 = bez(P(-2.9, 1.3), P(-5.6, 0.9), bd, 30);
    line(w1, { color: BRODY_C, width: 3, dash: [9, 7] }); arrowHead(w1[w1.length - 3], w1[w1.length - 1], BRODY_C, 14);
    line(w2, { color: BRODY_C, width: 3, dash: [9, 7] }); arrowHead(w2[w2.length - 3], w2[w2.length - 1], BRODY_C, 14);
    dot(bf, 9, BRODY_C, '#000', 2.5); dot(bd, 9, BRODY_C, '#000', 2.5);
    callout('Brody B11-B12', bf, [-34, 40], { color: BRODY_C, font: 'bold 19px sans-serif', hgt: 28 });
    callout('Brody at the door B19-B20', bd, [-28, 44], { color: BRODY_C, font: 'bold 19px sans-serif', hgt: 28 });
    const m1 = w1[16]; tag('B13 walk', m1[0] + 62, m1[1], { font: 'bold 18px sans-serif', fg: BRODY_C, hgt: 26 });
    const m2 = w2[13]; tag('a few steps', m2[0] - 6, m2[1] + 26, { font: 'bold 18px sans-serif', fg: BRODY_C, hgt: 26 }); }

  // ---- the RED door-to-door path: front door -> closet -> Milo's bedroom door
  { const f = P(FRONT_DOOR.x + 0.6, FRONT_DOOR.z + 0.35), c = [cp[0] - 8, cp[1] - 4], b = P(PEEPHOLE_BEDROOM.x + 0.35, PEEPHOLE_BEDROOM.z + 0.15);
    const l1 = bez(f, P(4.2, -13.0), [c[0] - 4, c[1] - 14], 40), l2 = bez(c, P(1.2, -2.8), [b[0] + 6, b[1] + 2], 50);
    for (const L of [l1, l2]) { line(L, { color: RED, width: 5, dash: [16, 9], halo: 'rgba(0,0,0,0.75)' }); arrowHead(L[L.length - 4], L[L.length - 1], RED, 22); }
    num(1, f[0] - 2, f[1] + 2, 16, RED); num(2, c[0] - 30, c[1] + 26, 16, RED); num(3, b[0] + 40, b[1] + 34, 16, RED);
    const m1 = l1[20]; tag('B06: it switched doors', m1[0] + 30, m1[1] + 34, { font: 'bold 20px sans-serif', fg: RED, hgt: 30, align: 'left' });
    const m2 = l2[30]; tag('B18: in the dark, again', m2[0] + 24, m2[1] + 22, { font: 'bold 20px sans-serif', fg: RED, hgt: 30, align: 'left' }); }

  // ---- the elevation insets + their keys
  for (const I of D.insets) {
    const R = I.r;
    g.fillStyle = '#0e1015'; rr(I.x - 8, I.y - 46, I.w + 16, I.h + 54 + keyH(R.items.length), 12); g.fill();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = 'bold 21px sans-serif'; g.fillStyle = BRASS; g.fillText(I.title, I.x + 2, I.y - 24);
    g.drawImage(R.canvas, I.x, I.y);
    if (R.outline.length) { g.save(); g.beginPath(); g.rect(I.x, I.y, I.w, I.h); g.clip(); line(R.outline.map(([x, y]) => [I.x + x, I.y + y]), { color: DOOR, width: 2.5, dash: [8, 6] }); g.restore(); }
    g.strokeStyle = BRASS; g.lineWidth = 2.5; g.strokeRect(I.x, I.y, I.w, I.h);
    // height ruler (left edge of the inset, ticks at the projected heights)
    const rx = I.x + 10;
    const ys = R.ruler.map(([, [, y]]) => I.y + y);
    line([[rx, Math.min(...ys)], [rx, Math.max(...ys)]], { color: '#ffffff', width: 2.5 });
    R.ruler.forEach(([t, [, y]], i) => {
      const yy = I.y + y, col = i === 2 ? BRASS : '#ffffff';
      line([[rx - 6, yy], [rx + 10, yy]], { color: col, width: 3 });
      if (i) tag(t, rx + 14, yy + (i === 1 ? 14 : -14), { font: 'bold 16px sans-serif', fg: col, hgt: 24, align: 'left', obstacle: false });
    });
    R.items.forEach(([, [x, y], [dx, dy]], i) => {
      if (dx || dy) { const d = Math.hypot(dx, dy), k = 1 - 16 / d; line([[I.x + x + dx, I.y + y + dy], [I.x + x + dx * (1 - k), I.y + y + dy * (1 - k)]], { color: BRASS, width: 2.5 }); }
      num(i + 1, I.x + x + dx, I.y + y + dy, 13);
    });
    R.items.forEach(([t], i) => {
      const y = I.y + I.h + 24 + i * 29; num(i + 1, I.x + 14, y, 12);
      g.font = 'bold 19px sans-serif'; g.fillStyle = '#eeeeee'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, I.x + 34, y + 1);
    });
    obstacles.push([I.x - 8, I.y - 46, I.x + I.w + 8, I.y + I.h + keyH(R.items.length) + 8]);
  }

  // ---- cameras: wedges first (shortened when another lens stands inside the wedge), then labels placed around them
  const L0 = 1.35 * S;
  const geo = D.cams.map((c) => {
    const a = P(c.pos[0], c.pos[2]), t = P(c.target[0], c.target[2]);
    const dir = Math.atan2(t[1] - a[1], t[0] - a[0]);
    const half = Math.atan(Math.tan(c.fov * Math.PI / 360) * SHOT_ASPECT);
    let end = null;
    if (c.end) { // where a pan ends: its own (unshortened) wedge
      const ea = P(c.end.pos[0], c.end.pos[2]), et = P(c.end.target[0], c.end.target[2]);
      end = { a: ea, t: et, dir: Math.atan2(et[1] - ea[1], et[0] - ea[0]), half: Math.atan(Math.tan(c.end.fov * Math.PI / 360) * SHOT_ASPECT) };
    }
    return { c, a, dir, half, end, col: COL[GROUP[c.id]] || '#cccccc', wall: (D.notes.find((n) => n.id === c.id) || {}).where };
  });

  for (const q of geo) {
    let L = L0;
    for (const o of geo) {
      if (o === q || Math.abs(o.c.pos[1] - q.c.pos[1]) > 3) continue; // a lens far below/above is not in the way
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
    if (q.end) { // the pan: a curved arrow sweeping from the start direction to the direction it ends on (the end lens
      //            stands within a unit of the start, under S10's wedge, so it gets no wedge of its own)
      const e = q.end;
      let a0 = q.dir, a1 = e.dir; while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
      const R = 1.18 * L0, arc = []; for (let i = 0; i <= 24; i++) { const an = a0 + (a1 - a0) * i / 24; arc.push([q.a[0] + R * Math.cos(an), q.a[1] + R * Math.sin(an)]); }
      line(arc, { color: q.col, width: 3.5 }); arrowHead(arc[arc.length - 3], arc[arc.length - 1], q.col, 16);
      const tip = arc[arc.length - 1]; tag(`${q.c.id} ${q.c.end.what || 'move'}s to ${q.c.end.to || 'here'}`, tip[0] + 12, tip[1] + 2, { font: 'bold 18px sans-serif', fg: q.col, hgt: 26, align: 'left' });
      for (const [x, y] of arc) obstacles.push([x - 3, y - 3, x + 3, y + 3]);
    }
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
  let lx = 26; const ly = y0 + 32;
  const legendWedge = (col, label, hollow, fg = col, ly = y0 + 32) => {
    const a = [lx + 6, ly], pts = [a, [lx + 56, ly - 17], [lx + 56, ly + 17]];
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = col + '66'; g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(a[0], a[1], 9, 0, Math.PI * 2); g.fillStyle = hollow ? '#111' : col; g.fill(); g.strokeStyle = hollow ? col : '#111'; g.lineWidth = hollow ? 4 : 2; g.stroke();
    g.font = 'bold 22px sans-serif'; g.fillStyle = fg; g.fillText(label, lx + 68, ly + 1); lx += 68 + g.measureText(label).width + 30;
  };
  for (const k of ['beam', 'prop', 'dark']) legendWedge(COL[k], GROUP_LABEL[k], false);
  const ly2 = ly + 42; lx = 26;
  legendWedge('#cccccc', 'hollow dot = lens behind a wall the shot hides (B5 cheat)', true, '#e8e8e8', ly2);
  { // the red path + Brody's walk legend, the scale bar
    const lyy = ly2; g.font = 'bold 22px sans-serif';
    line([[lx, lyy], [lx + 56, lyy]], { color: RED, width: 5, dash: [14, 8] }); arrowHead([lx + 40, lyy], [lx + 60, lyy], RED, 16);
    g.fillStyle = RED; g.fillText('its path, door to door', lx + 70, lyy + 1); lx += 70 + g.measureText('its path, door to door').width + 30;
    line([[lx, lyy], [lx + 50, lyy]], { color: BRODY_C, width: 3, dash: [9, 7] });
    g.fillStyle = BRODY_C; g.fillText("Brody's walks", lx + 62, lyy + 1); lx += 62 + g.measureText("Brody's walks").width + 30;
  }
  const ly3 = ly2 + 42; lx = 26;
  { const sb = FIG * S; g.strokeStyle = '#f0f0f0'; g.lineWidth = 4; g.beginPath(); g.moveTo(lx, ly3); g.lineTo(lx + sb, ly3); g.moveTo(lx, ly3 - 10); g.lineTo(lx, ly3 + 10); g.moveTo(lx + sb, ly3 - 10); g.lineTo(lx + sb, ly3 + 10); g.stroke();
    g.font = 'bold 22px sans-serif'; g.fillStyle = '#f0f0f0'; g.fillText('5.25 = one figure tall (map scale)', lx + sb + 14, ly3 + 1);
    lx += sb + 14 + g.measureText('5.25 = one figure tall (map scale)').width + 30;
    g.fillStyle = BRASS; g.fillText('brass dots = the two peepholes (both h 6.21)', lx, ly3 + 1); lx += g.measureText('brass dots = the two peepholes (both h 6.21)').width + 30;
    if (D.cams.some((c) => c.end)) { g.fillStyle = '#e8e8e8'; g.fillText('curved arrow = a pan', lx, ly3 + 1); } }
  // shot key: id, beats, short name, lens height
  const cols = 3, colW = (w - 52) / cols, rowH = 32, ky = ly3 + 46;
  D.cams.forEach((c, i) => {
    const col = Math.floor(i / 5), row = i % 5, x = 26 + col * colW, y = ky + row * rowH;
    g.font = 'bold 22px sans-serif'; g.fillStyle = COL[GROUP[c.id]] || '#ccc'; g.fillText(c.id, x, y);
    const beats = ((SETUPS_V2[c.id] || {}).beats || []).map((b) => b.slice(1)).join(',');
    g.font = '20px sans-serif'; g.fillStyle = '#e6e6e6';
    let txt = `B${beats}  ${SHORT[c.id] || c.label}  h${c.pos[1].toFixed(1)}`;
    while (g.measureText(txt).width > colW - 58 && txt.length > 8) txt = txt.slice(0, -2) + '…';
    g.fillText(txt, x + 46, y);
  });
  if (D.missing.length) { g.font = 'bold 20px sans-serif'; g.fillStyle = '#ff7070'; g.fillText('missing: ' + D.missing.join(', '), 26, h - 14); }
}
