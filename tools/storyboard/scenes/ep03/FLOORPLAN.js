// FLOORPLAN (Part 3 "It Looks Back", story v2 as approved; a layout map, never a video frame): the Part 3 apartment
// (lib/ep03-set.js makeApartmentP3) from straight above (orthographic, Milo's room and the entry hall at the TOP, +x /
// Brody's door to the RIGHT: the screen direction of looking from the living room toward Milo's doorway; north is up,
// so the living-room window on the left wall faces WEST), walls cut at CUT height with a clipping plane (Sims-style
// "walls down"), evenly lit. A local three.js render with a 2D overlay; not AI output.
// The set as built for Part 3, in its last state (B17-B19, after sunset): both bedroom doors open on their dark rooms,
// the blind on the floor under the bare window, the phones and the opened remote on the coffee table, the kitchen chair
// tipped where Brody's fall kicked it (S11-S20-lib FALLEN_CHAIR). Figures for scale:
//   - the monster stooped in BRODY'S doorway (B16-B19: S19's staging, feet on the threshold, its left hand over the back
//     of Brody's head), Brody front-on in the beam on S19's spot, Milo at S20's spot behind the flashlight;
//   - a faded GHOST of the monster where it stood B01-B15: stooped in MILO'S doorway in the one frozen reach
//     (s0110-stage stageMiloDoor, as S05, S08, S09 and S10 stage it: REF-P3 'milo-dawn'), its arm out over the room
//     toward where Brody stood in B07.
// Drawn on top (2D overlay):
//   - the marks: both bedroom doors, the three high brass door peepholes (Milo's door, the closet's back wall, Brody's
//     door: the new one, there from B15's black), the window (faces west), the couch, the coffee table, the kitchen
//     chair (home, where Brody stands on it B10-B11, where it fell), the dead switch, the closet, Milo's spot on the hall
//     floor (B01-B05), the flashlight's place on the counter, Brody's spots, the warm beam (S19's solved bulb to Brody);
//   - the RED path of the monster: (1) Milo's doorway (B01-B15; frozen in light from B07) -> (2) Brody's doorway (B16-B19),
//     moved in the one second of black (B15 9.2-10.2 s), unseen;
//   - every Part 3 setup camera S01..S20 read from the shot modules' exported CAMERA {pos, target, fov (vertical, 9:16)}
//     as a wedge (apex = the lens, opening = the horizontal fov, pointing at the target), coloured by the light state
//     of its beats. Second lenses inside a setup (ALT: S05's B06 and B15 lenses, S18's dive lens) get their own smaller
//     wedge; pans (a module's CAMERA.end: S07, S09) a curved arrow. CAMERA values given as formulas (S10's, S05's b15)
//     are worked out here from the frozen ghost exactly as the modules do. Labels are placed automatically.
//   cd tools/storyboard && node render.js ../../series/dont-open-the-door/ep03/storyboard scenes/ep03/FLOORPLAN.js:1800x2250
// params: { cut (wall cut height, 5.4), labels (0 = no overlay), ghost (0 = no ghost in Milo's doorway), report (1 =
//   camera checks to stderr) }
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeMilo } from '../../lib/figures.js';
import { LAYOUT } from '../../lib/set.js';
import { metalEnv } from '../../lib/helpers-g4.js';
import { PEEPHOLE_CLOSET, FLOOR_SPOTS } from '../../lib/ep02v2-set.js';
import {
  makeApartmentP3, SETUPS_P3, DOORS, COORDS, SWITCH_P3, WINDOW, COFFEE_TABLE, CHAIR, FLASHLIGHT_HOME, MILO_BEAM_SPOT,
  makeGuestP3, doorwayPose, reachWithGap, guestLookAt, guestPointsP3, makeBrodyP3, brodyHandsOverMouth, brodyHeadPoints,
  standAt, curlGuestFingers, guestFingertip, V,
} from '../../lib/ep03-set.js';
import { fallenChair, mkCam, FALLEN_CHAIR, S11_CHAIR } from './S11-S20-lib.js';
import { stageMiloDoor } from './s0110-stage.js';

const IDS = Object.keys(SETUPS_P3).sort();  // S01..S20
const SHOT_ASPECT = 9 / 16;              // every shot is 1080x1920: CAMERA.fov is the vertical fov
const CUT = 5.4;                         // walls cut here (a figure is 5.25 tall)
const FIG = 5.25;                        // a standard figure's height
const S = 62;                            // pixels per world unit (the whole set, with a margin for labels left and below)
const MAP = { x0: -14.0, z0: -15.0 };    // world point at the map's top-left corner (below the header)
const HEADER = 118, BAND = 356;          // px: title band on top, legend + shot key at the bottom
// the side panel over the empty outside strip right of the bathroom (x > 7.35, z < 1.0)
const PANEL = { x: 1352, y: 134, w: 434, h: 944 };
// the light state of each setup's beats (the wedge colour); S06 ends on B07's dawn, S08 returns dark in B16's beam, S14
// runs morning to sunset: the key says so
const GROUP = { S01: 'dark', S02: 'dark', S03: 'dark', S04: 'dark', S05: 'dark', S06: 'dark', S07: 'dark', S08: 'day', S09: 'day',
  S10: 'day', S11: 'day', S12: 'day', S13: 'day', S14: 'sunset', S15: 'sunset', S16: 'sunset', S17: 'sunset', S18: 'sunset', S19: 'beam', S20: 'beam' };
const COL = { dark: '#c59bff', day: '#4fd6ff', sunset: '#ff9a3c', beam: '#ffe04a' };
const GROUP_LABEL = { dark: 'pitch dark, 5:59 AM (B01-B06)', day: 'dawn + daylight (B07-B13)', sunset: 'time-lapse, sunset strip (B14-B15)', beam: 'flashlight beam (B16-B19)' };
const RED = '#ff3b3b', BRASS = '#f2c55c', DOOR = '#eef6ff', COUCH_C = '#ffe2a8', MILO_C = '#f4f4f4', BRODY_C = '#7dff8a', BEAM_C = '#ffd98a', WIN_C = '#9fe3ff';
// short names for the key (the full setups are in beats.json / SCRIPT.md); the light note when it changes in the setup
const SHORT = {
  S01: "Milo's door swings in", S02: 'low past Brody, up into the doorway', S03: 'Milo on the hall floor',
  S04: 'dark two-shot, Brody small', S05: 'its fingers (dark; B15 the strip)', S06: 'the window, the blind (B07 dawn)',
  S07: "tracking Milo's sprint", S08: 'THE REVEAL (B16 empty, beam)', S09: 'Brody limbos under its arm',
  S10: 'XCU its head, the blink', S11: 'Brody on the chair at its lens', S12: 'POV into its peephole',
  S13: 'low from the floor: Brody falls', S14: 'time-lapse beside the TV', S15: 'Milo slaps the dead switch',
  S16: 'the flashlight: slot, battery', S17: 'the remote cracked open', S18: 'the dive, pop-up by his door',
  S19: 'THE PEAK: Brody in the beam', S20: 'Milo behind the flashlight',
};
// a second lens inside a setup that stands somewhere else on the plan (its own smaller wedge). Positions as the
// modules use them: S05 CAMERA.b06 / CAMERA.b15 (tip-relative: worked out from the frozen fingertip below), S18
// START_CAMERA (the dive, before the crane-and-pan to CAMERA).
const ALT = [
  { id: 'S05', tag: 'b06', group: 'dark', from: (m) => m.CAMERA.b06 },
  { id: 'S05', tag: 'b15', group: 'sunset', from: (m, X) => ({ pos: X.tip.clone().add(V(-2.7, 0.8, 1.9)).toArray(), target: X.tip.clone().add(V(0.35, -0.35, -0.45)).toArray(), fov: 40 }) },
  { id: 'S18', tag: 'dive', group: 'sunset', from: (m) => m.START_CAMERA },
];
// CAMERA values the modules give as formulas (string pos/target), worked out the way the module does
const FORMULA = {
  S10: (m, X) => { const ld = X.gp.lensDir.clone().setY(0).normalize(); return { pos: X.gp.head.clone().addScaledVector(ld, 5.6).add(V(0, 2.0, 0)).toArray(), target: X.gp.head.clone().add(V(0, -0.5, 0)).toArray() }; },
};
// S19 / S20 staging numbers (scenes/ep03/S19.js, S20.js)
const S19 = { brody: V(-1.5, 0, 7.3), u: 0.2, bulb: V(-8.79, 5.8, 5.62), miloFeet: V(-10.78, 0, 6.7) };

// where a lens stands (x, z on the plan): null = in a room a person could stand in; otherwise a short note
function whereIs([x, y, z]) {
  const inR = (x0, x1, z0, z1) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  if (y <= 0 || y >= LAYOUT.wallH) return 'above the ceiling or under the floor';
  if (inR(-3.6, 3.6, -14, -4) || inR(-12, 7, -4, 10)) return null;                       // hallway, living room
  if (inR(3.6, 5.7, -10.1, -7.1)) return null;                                             // the open closet
  if (inR(-12, -3.95, -14, -4.35)) return "in Milo's bedroom";
  if (inR(7.35, 13.15, 1.35, 10)) return "in Brody's bedroom";
  if (inR(3.95, 7, -14, -4.35)) return 'in the bathroom, behind the closet wall';
  if (inR(-12.35, 7.35, -14.35, 10.35)) return 'inside a wall';
  return 'outside the apartment';
}

function hideCeiling(apt) { for (const c of apt.userData.ceilingLights || []) c.visible = false; }

// the monster in Brody's doorway with Brody front-on in front of it: S19.js's staging (B17, his head front)
function stageBrodyDoor(scene) {
  const W = 1080, H = 1920;
  const guest = makeGuestP3(); scene.add(guest);
  const D = DOORS.brody;
  doorwayPose(guest, D, { hips: 0.95, knees: 0.32, head: 0.3, yaw: 0.0, u: S19.u, armFwd: 0.05, armIn: 0.1 });
  const r = guest.userData.rig;
  r.armR.rotation.set(-0.95 + 0.9, -Math.PI / 2, 0.35);
  curlGuestFingers(guest, 'R', 0.3, { spread: 0.08 });
  guest.updateMatrixWorld(true);
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody);
  standAt(brody, S19.brody, -Math.PI / 2);
  brodyHandsOverMouth(brody, 1);
  const bh = brodyHeadPoints(brody);
  guestLookAt(guest, bh.centre.clone().add(V(0, 0.2, 0)), { maxYaw: 0.6 });
  const camera = mkCam(W, H, V(-9.6, 5.6, 9.6), V(2.0, 2.4, 6.6), 64);
  const reach = { curl: [[0.16, 0.3, 0.38, 0.44], [0.14, 0.28, 0.36, 0.42], [0.18, 0.32, 0.4, 0.46]], spread: 0.12, wrist: [-0.2, 0, 0], maxElbow: 1.6 };
  const rg = reachWithGap(guest, 'L', brody, { camera, W, H, dir: V(0.2, 0.6, 0.77).normalize(), lift: 0.25, min3D: 0.1, minPx: 55, reach });
  return { guest, brody, bh, rg, gp: guestPointsP3(guest), tip: guestFingertip(guest, 'L', 1) };
}

// fade a figure to a ghost (its own material copies)
function ghostOf(root, opacity = 0.42) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material = [].concat(o.material).map((m) => { const c = m.clone(); c.transparent = true; c.opacity = opacity; c.depthWrite = false; return c; });
    if (o.material.length === 1) o.material = o.material[0];
    o.castShadow = false;
  });
}

export default async function ({ W, H, params, renderer }) {
  // ---- the set: B17 (after sunset), both doors open, open top
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x23272e);
  const apt = makeApartmentP3('B17');
  apt.userData.apply('B17', 1.0);
  fallenChair(apt);
  hideCeiling(apt);
  const ud = apt.userData;
  if (ud.shelf) ud.shelf.visible = false;
  renderer.localClippingEnabled = true;
  const cut = [new THREE.Plane(V(0, -1, 0), params.cut ?? CUT)];
  apt.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    for (const m of [].concat(o.material)) {
      m.clippingPlanes = cut;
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

  // ---- figures: the ghost in Milo's doorway (B01-B15), the monster + Brody at Brody's door (B16-B19), Milo at S20's spot
  // the one frozen reach (B07-B15), staged exactly as S05 and S10 stage it, so their formula lenses come out the same
  const st = stageMiloDoor(scene, { W: 1080, H: 1920, withBrody: false });
  st.arm('reach');
  const F = { guest: st.guest, gp: guestPointsP3(st.guest), ghostHead: st.bh.centre.clone() };
  if (params.ghost === 0) F.guest.visible = false; else ghostOf(F.guest);
  const B = stageBrodyDoor(scene);
  const milo = makeMilo(); scene.add(milo);
  standAt(milo, S19.miloFeet, Math.atan2(S19.brody.x - S19.miloFeet.x, S19.brody.z - S19.miloFeet.z));
  const X = { gp: F.gp, tip: guestFingertip(F.guest, 'L', 1) };

  // ---- the shot cameras (+ the second lenses, the formula ones worked out)
  const cams = [], missing = [];
  for (const id of IDS) {
    try {
      const m = await import(`./${id}.js`);
      let c = m.CAMERA;
      if (c && (typeof c.pos === 'string' || typeof c.target === 'string') && FORMULA[id]) c = { ...c, ...FORMULA[id](m, X), formula: true };
      if (c && Array.isArray(c.pos) && Array.isArray(c.target)) cams.push({ ...c, id, label: id, end: c.end && Array.isArray(c.end.pos) && Array.isArray(c.end.target) ? c.end : null, group: GROUP[id] });
      else missing.push(`${id} (no numeric CAMERA)`);
      for (const a of ALT.filter((q) => q.id === id)) {
        const ac = a.from(m, X);
        if (ac && Array.isArray(ac.pos) && Array.isArray(ac.target)) cams.push({ id, label: `${id} ${a.tag}`, alt: true, pos: ac.pos, target: ac.target, fov: ac.fov, group: a.group });
        else missing.push(`${id} ${a.tag}`);
      }
    } catch (e) { missing.push(`${id} (${String(e.message || e).slice(0, 60)})`); }
  }

  // ---- the orthographic plan camera: straight down, -z (Milo's room, the hall) up the page, +x to the right
  const camera = new THREE.OrthographicCamera(0, 0, 0, 0, 1, 200);
  const cw = W / S, ch = H / S, cx = MAP.x0 + cw / 2, cz = MAP.z0 - HEADER / S + ch / 2;
  Object.assign(camera, { left: -cw / 2, right: cw / 2, top: ch / 2, bottom: -ch / 2 });
  camera.position.set(cx, 60, cz); camera.up.set(0, 0, -1); camera.lookAt(cx, 0, cz);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);

  // ---- geometry for the overlay (computed in 3D, drawn in 2D)
  apt.updateMatrixWorld(true);
  const couchBox = new THREE.Box3().setFromObject(ud.couch);
  const wp = (o) => o.getWorldPosition(V(0, 0, 0));
  const peep = { milo: wp(ud.doors.milo.peephole), brody: ud.doors.brody && ud.doors.brody.peephole ? wp(ud.doors.brody.peephole) : COORDS.brodyDoor.peepholeShut.clone(), closet: PEEPHOLE_CLOSET.clone() };
  const leaf = (d, half = 1.5) => { const L = ud.doors[d].leaf; const a = L.localToWorld(V(-half, 0, 0)), b = L.localToWorld(V(half, 0, 0)); return [a, b]; };
  const leaves = { milo: leaf('milo'), brody: leaf('brody') };
  const miloHead = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));

  const notes = cams.map((c) => ({ label: c.label, where: whereIs(c.pos) }));
  if (params.report) {
    console.error('FLOORPLAN cams ' + JSON.stringify(cams.map((c) => [c.label, c.pos.map((v) => +(+v).toFixed(2)), c.target.map((v) => +(+v).toFixed(2)), c.fov])));
    console.error('FLOORPLAN where ' + JSON.stringify(notes.filter((n) => n.where)));
    console.error('FLOORPLAN peepholes ' + JSON.stringify(Object.fromEntries(Object.entries(peep).map(([k, p]) => [k, p.toArray().map((v) => +v.toFixed(2))]))));
    console.error('FLOORPLAN leaves ' + JSON.stringify(Object.fromEntries(Object.entries(leaves).map(([k, [a, b]]) => [k, [a.toArray().map((v) => +v.toFixed(2)), b.toArray().map((v) => +v.toFixed(2))]]))));
    console.error('FLOORPLAN ghost head ' + F.gp.head.toArray().map((v) => v.toFixed(2)) + ' tip ' + X.tip.toArray().map((v) => v.toFixed(2)) + ' B07 Brody head ' + F.ghostHead.toArray().map((v) => v.toFixed(2)) +
      ' | S19 head ' + B.gp.head.toArray().map((v) => v.toFixed(2)) + ' tip ' + B.tip.toArray().map((v) => v.toFixed(2)) + ' reach ' + JSON.stringify({ ok: B.rg.ok, gap3D: +B.rg.gap3D.toFixed(3), gapPx: +B.rg.gapPx.toFixed(1) }) +
      ' | couch ' + couchBox.min.toArray().map((v) => v.toFixed(2)) + ' .. ' + couchBox.max.toArray().map((v) => v.toFixed(2)) + ' | milo head ' + miloHead.toArray().map((v) => v.toFixed(2)));
    if (missing.length) console.error('FLOORPLAN missing ' + missing.join(', '));
  }

  const overlay = (g, w, h) => {
    if (params.labels === 0) return;
    const D = { camera, cams, notes, couchBox, peep, leaves, missing, ghost: F, S19: B, milo: miloHead, tipMilo: X.tip };
    drawOverlay(g, w, h, D);
    if (params.report) console.error('FLOORPLAN labels ' + JSON.stringify(D.placed));
  };
  return { scene, camera, overlay, post: { grain: 0, vignette: 0 }, exposure: 1.0 };
}

// =================================================================================================== 2D overlay
// Order: header, marks (lines, dots, rings, the path, the beam), the side panel, the camera wedges; then EVERY label
// (the marks' callouts first, the camera ids after) placed automatically around its anchor: cost = distance + a nudge
// toward the preferred side + overlaps with other labels, marks, figures, camera wedges and apexes; leaders drawn under
// the labels, labels drawn last (on top of the wedges).
function drawOverlay(g, w, h, D) {
  const P = (x, z, y = 0) => { const v = V(x, y, z).project(D.camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  const Pv = (p) => P(p.x, p.z);
  const obstacles = []; // [x0, y0, x1, y1] rects labels avoid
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
  const sq = ([x, y], col) => { g.fillStyle = 'rgba(10,12,16,0.85)'; g.fillRect(x - 9, y - 9, 18, 18); g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(x - 9, y - 9, 18, 18); obstacles.push(box4(x, y, 11)); };
  const num = (n, x, y, r = 14, ringC = BRASS) => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = 'rgba(10,12,16,0.92)'; g.fill(); g.strokeStyle = ringC; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.35)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, y + 1);
    obstacles.push(box4(x, y, r));
  };
  const bez = (a, c, b, n = 40) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return pts; };
  const labels = []; // { text, anchor, color, font, hgt, prefer (rad, screen), r0 (min distance), border }
  const label = (text, anchor, color, { font = 'bold 19px sans-serif', hgt = 28, prefer = null, r0 = 14, border = null } = {}) => labels.push({ text, anchor, color, font, hgt, prefer, r0, border });
  const DEG = Math.PI / 180;

  // ---- header
  g.fillStyle = 'rgba(14,16,21,0.94)'; g.fillRect(0, 0, w, HEADER - 14);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = 'bold 40px sans-serif'; g.fillStyle = '#f4f4f4';
  g.fillText('Part 3 "It Looks Back" - floor plan + camera positions (3D layout map, not AI)', 26, 52);
  g.font = '23px sans-serif'; g.fillStyle = '#c9ccd3';
  g.fillText('Local three.js render from straight above, walls cut at 5.4 (a figure is 5.25 tall). North up. Set: after sunset (B17-B19), figures for scale.', 26, 88);
  obstacles.push([0, 0, w, HEADER]);

  // ---- room names (muted, fixed)
  const roomFont = 'bold 22px sans-serif', roomFg = '#d8c9a6', roomBg = 'rgba(14,16,21,0.62)';
  const roomTag = (t, [x, y]) => { g.font = roomFont; const tw = g.measureText(t).width + 16; g.fillStyle = roomBg; rr(x - tw / 2, y - 16, tw, 32, 8); g.fill(); g.fillStyle = roomFg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); obstacles.push([x - tw / 2, y - 16, x + tw / 2, y + 16]); };
  for (const [t, x, z] of [["MILO'S ROOM (dark)", -8.0, -13.5], ['ENTRY HALL', -1.2, -13.0], ['BATHROOM', 5.45, -13.3],
    ['LIVING ROOM', 3.0, 9.35], ['KITCHEN', -10.6, -2.7], ["BRODY'S ROOM (dark)", 10.25, 9.4]]) roomTag(t, P(x, z));

  // ---- the closet (open, as Part 2 left it) and its back-wall peephole
  { const [x0, y0] = P(3.6, -10.1), [x1, y1] = P(5.75, -7.1);
    g.setLineDash([8, 6]); g.strokeStyle = DOOR; g.lineWidth = 2.5; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
    label('CLOSET (open, as Part 2 left it)', [(x0 + x1) / 2, y1], DOOR, { font: 'bold 20px sans-serif', hgt: 30, prefer: 100 * DEG }); }
  const cp = Pv(D.peep.closet);
  dot(cp, 9, BRASS, '#000', 3);
  label('peephole 1: the closet\'s back wall', cp, BRASS, { prefer: 200 * DEG });

  // ---- Milo's bedroom door (front wall of the living room) + its open leaf + its peephole (on the leaf)
  { const DM = DOORS.milo, a = P(DM.O.x - 1.5, DM.O.z), b = P(DM.O.x + 1.5, DM.O.z);
    line([a, b], { color: DOOR, width: 8 });
    const [la, lb] = D.leaves.milo; line([Pv(la), Pv(lb)], { color: DOOR, width: 4, dash: [10, 6] });
    label("MILO'S BEDROOM DOOR, open from B01", [(a[0] + b[0]) / 2 + 30, a[1] - 4], DOOR, { font: 'bold 20px sans-serif', hgt: 30, prefer: -60 * DEG });
    const pp = Pv(D.peep.milo); dot(pp, 9, BRASS, '#000', 3);
    label('peephole 2: on Milo\'s open door', pp, BRASS, { prefer: -20 * DEG }); }

  // ---- Brody's bedroom door (right wall) + its open leaf + the NEW peephole
  { const DB = DOORS.brody, a = P(DB.O.x, DB.O.z - 1.5), b = P(DB.O.x, DB.O.z + 1.5);
    line([a, b], { color: DOOR, width: 8 });
    const [la, lb] = D.leaves.brody; line([Pv(la), Pv(lb)], { color: DOOR, width: 4, dash: [10, 6] });
    label("BRODY'S BEDROOM DOOR, open", [a[0] + 4, a[1] + 6], DOOR, { font: 'bold 20px sans-serif', hgt: 30, prefer: -45 * DEG });
    const pp = Pv(D.peep.brody); dot(pp, 9, BRASS, '#000', 3);
    label('peephole 3 (NEW, from B15\'s black)', pp, BRASS, { prefer: 70 * DEG }); }

  // ---- the window on the left wall: it faces west (the arrow out through the glass, the name in the margin)
  { const a = P(WINDOW.pane.x + 0.05, WINDOW.z[0]), b = P(WINDOW.pane.x + 0.05, WINDOW.z[1]);
    line([a, b], { color: WIN_C, width: 9 });
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    line([[m[0] - 2, m[1]], [m[0] - 40, m[1]]], { color: WIN_C, width: 4 }); arrowHead([m[0] - 20, m[1]], [m[0] - 52, m[1]], WIN_C, 16);
    g.save(); g.translate(m[0] - 74, m[1]); g.rotate(-Math.PI / 2);
    g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = WIN_C; g.fillText('WINDOW, faces WEST', 0, 0); g.restore();
    obstacles.push([m[0] - 90, m[1] - 140, m[0] - 4, m[1] + 140]); }

  // ---- the couch, the coffee table
  { const cb = D.couchBox, [x0, y0] = P(cb.min.x, cb.min.z), [x1, y1] = P(cb.max.x, cb.max.z);
    g.setLineDash([12, 8]); g.strokeStyle = COUCH_C; g.lineWidth = 3; g.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8); g.setLineDash([]);
    label('COUCH (both asleep here, B14)', [x1 - 60, (y0 + y1) / 2], COUCH_C, { font: 'bold 20px sans-serif', hgt: 30, prefer: 90 * DEG, r0: 0 }); }
  { const T = COFFEE_TABLE, [x0, y0] = P(T.top.x - T.size[0] / 2, T.top.z - T.size[1] / 2), [x1, y1] = P(T.top.x + T.size[0] / 2, T.top.z + T.size[1] / 2);
    g.setLineDash([8, 6]); g.strokeStyle = COUCH_C; g.lineWidth = 2.5; g.strokeRect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6); g.setLineDash([]);
    label('COFFEE TABLE: dead phones, the remote (B15)', [x1, (y0 + y1) / 2], COUCH_C, { font: 'bold 18px sans-serif', hgt: 27, prefer: 0 }); }

  // ---- the kitchen chair: home -> under its head (B10-B11) -> tipped (B12 on); the flashlight on the counter; the switch
  { const home = Pv(CHAIR.home.pos), at = Pv(S11_CHAIR), fell = Pv(FALLEN_CHAIR.pos);
    line([home, at], { color: COUCH_C, width: 2.5, dash: [6, 6] }); line([at, fell], { color: COUCH_C, width: 2.5, dash: [6, 6] });
    arrowHead(home, at, COUCH_C, 12); arrowHead(at, fell, COUCH_C, 12);
    sq(home, COUCH_C); sq(at, COUCH_C); sq(fell, COUCH_C);
    label('chair, home', home, COUCH_C, { font: 'bold 17px sans-serif', hgt: 26, prefer: 180 * DEG });
    label('chair spot: Brody on it (B10-B11)', at, COUCH_C, { font: 'bold 17px sans-serif', hgt: 26, prefer: -30 * DEG });
    label('chair tipped (B12 on)', fell, COUCH_C, { font: 'bold 17px sans-serif', hgt: 26, prefer: 120 * DEG }); }
  { const fp = Pv(FLASHLIGHT_HOME.pos); dot(fp, 7, BEAM_C, '#000', 2.5);
    label('flashlight on the counter (until B15)', fp, BEAM_C, { font: 'bold 17px sans-serif', hgt: 26, prefer: 200 * DEG }); }
  { const sp = P(SWITCH_P3.x, SWITCH_P3.z + 0.12); dot(sp, 8, '#ffffff', '#000', 2.5);
    label('dead switch (B15)', sp, '#ffffff', { font: 'bold 17px sans-serif', hgt: 26, prefer: 45 * DEG }); }

  // ---- Milo's spot on the hall floor (B01-B05)
  { const mp = P(FLOOR_SPOTS.milo.x, FLOOR_SPOTS.milo.z);
    ring(mp, 30, MILO_C);
    label("Milo's spot, hall floor (B01-B05)", mp, MILO_C, { font: 'bold 20px sans-serif', hgt: 30, prefer: 160 * DEG, r0: 34 }); }

  // ---- Brody: under its reach (B02-B08, where the frozen reach was solved), in the beam (B17-B19)
  { const b7 = Pv(D.ghost.ghostHead), b17 = Pv(D.S19.bh.centre);
    dot(b7, 8, BRODY_C, '#000', 2.5); dot(b17, 8, BRODY_C, '#000', 2.5);
    label('Brody under its reach (B02-B08)', b7, BRODY_C, { font: 'bold 18px sans-serif', hgt: 27, prefer: 60 * DEG });
    label('Brody in the beam (B17-B19)', b17, BRODY_C, { font: 'bold 18px sans-serif', hgt: 27, prefer: 100 * DEG }); }

  // ---- the warm beam (S19's solved bulb -> Brody's head) and Milo behind it (S20)
  { const bulb = Pv(S19.bulb), to = Pv(D.S19.bh.centre);
    const dir = Math.atan2(to[1] - bulb[1], to[0] - bulb[0]), len = Math.hypot(to[0] - bulb[0], to[1] - bulb[1]) * 1.12, sp = 0.2;
    const e1 = [bulb[0] + len * Math.cos(dir - sp), bulb[1] + len * Math.sin(dir - sp)], e2 = [bulb[0] + len * Math.cos(dir + sp), bulb[1] + len * Math.sin(dir + sp)];
    g.beginPath(); g.moveTo(bulb[0], bulb[1]); g.lineTo(e1[0], e1[1]); g.lineTo(e2[0], e2[1]); g.closePath();
    g.fillStyle = 'rgba(255,217,138,0.12)'; g.fill();
    line([bulb, e1], { color: BEAM_C, width: 2, dash: [7, 6] }); line([bulb, e2], { color: BEAM_C, width: 2, dash: [7, 6] });
    dot(bulb, 7, BEAM_C, '#000', 2.5);
    const mp = Pv(D.milo); ring(mp, 24, MILO_C, 3);
    label('Milo + the flashlight (S20), B16-B19', mp, MILO_C, { font: 'bold 18px sans-serif', hgt: 27, prefer: 110 * DEG, r0: 26 });
    label('the warm beam (B16-B19)', [bulb[0] + 0.5 * (to[0] - bulb[0]), bulb[1] + 0.5 * (to[1] - bulb[1])], BEAM_C, { font: 'bold 17px sans-serif', hgt: 26, prefer: -90 * DEG, r0: 6 }); }

  // ---- the RED path: Milo's doorway (B01-B15) -> Brody's doorway (B16-B19), in the one second of black
  { const a = Pv(D.ghost.gp.head), b = Pv(D.S19.gp.head);
    const pa = P(DOORS.milo.O.x + 0.6, DOORS.milo.O.z + 1.1), pb = P(DOORS.brody.O.x - 1.0, DOORS.brody.O.z - 0.6);
    const L = bez(pa, P(5.6, -2.9), pb, 50);
    line(L, { color: RED, width: 5, dash: [16, 9], halo: 'rgba(0,0,0,0.75)' }); arrowHead(L[L.length - 4], L[L.length - 1], RED, 22);
    for (const [x, y] of L.filter((_, i) => i % 3 === 0)) obstacles.push(box4(x, y, 5));
    // its reach in both doorways: head -> fingertips (thin red)
    line([a, Pv(D.tipMilo)], { color: RED, width: 2.5, dash: [4, 5] }); line([b, Pv(D.S19.tip)], { color: RED, width: 2.5, dash: [4, 5] });
    num(1, pa[0], pa[1], 15, RED); num(2, pb[0], pb[1], 15, RED);
    label('1: it, B01-B15 (faded); frozen in light B07-B15', [pa[0], pa[1]], RED, { prefer: 10 * DEG, r0: 18 });
    label('2: it, B16-B19', [pb[0], pb[1]], RED, { prefer: -100 * DEG, r0: 18 });
    label('B15: in 1 s of black it switched doors (unseen)', L[30], RED, { font: 'bold 18px sans-serif', hgt: 27, prefer: -60 * DEG, r0: 8 }); }
  // the figures' heads: no label covers them
  for (const p of [D.S19.gp.head, D.ghost.gp.head, D.S19.bh.centre, D.milo]) { const q = Pv(p); obstacles.push(box4(q[0], q[1], 22)); }

  // ---- side panel: north arrow, heights, the monster, what the marks mean
  { const Q = PANEL;
    g.fillStyle = 'rgba(14,16,21,0.93)'; rr(Q.x, Q.y, Q.w, Q.h, 12); g.fill(); g.strokeStyle = '#555a66'; g.lineWidth = 2; g.stroke();
    obstacles.push([Q.x - 8, Q.y - 8, Q.x + Q.w + 8, Q.y + Q.h + 8]);
    const cx = Q.x + 76, cy = Q.y + 92; // the compass
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 44, 0, Math.PI * 2); g.stroke();
    line([[cx, cy + 32], [cx, cy - 28]], { color: '#ffffff', width: 4 }); arrowHead([cx, cy - 10], [cx, cy - 38], '#ffffff', 18);
    line([[cx + 28, cy], [cx - 28, cy]], { color: WIN_C, width: 3 }); arrowHead([cx - 10, cy], [cx - 38, cy], WIN_C, 14);
    g.font = 'bold 25px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.fillText('N', cx, cy - 62); g.fillStyle = WIN_C; g.fillText('W', cx - 62, cy);
    g.textAlign = 'left'; g.font = 'bold 20px sans-serif'; g.fillStyle = '#ffffff';
    g.fillText('North is up the page.', cx + 62, cy - 34);
    g.fillStyle = WIN_C; g.font = '19px sans-serif';
    for (const [i, t] of ['The window faces west: gray-gold', 'glow at dawn (B07), the sun to', 'sunset, the last orange strip (B15).'].entries()) g.fillText(t, cx + 62, cy - 6 + i * 25);
    let y = Q.y + 186;
    const head = (t, col = BRASS) => { g.font = 'bold 21px sans-serif'; g.fillStyle = col; g.fillText(t, Q.x + 18, y); y += 30; };
    const row = (t, col = '#e8e8e8') => { g.font = '18px sans-serif'; g.fillStyle = col; g.fillText(t, Q.x + 18, y); y += 25; };
    head('HEIGHTS (a figure is 5.25 tall)');
    row('Door openings: 3.0 wide, 7.25 high.');
    row('The three brass door peepholes, all h 6.21:', BRASS);
    row('  1 the closet\'s back wall (Part 1), 2 Milo\'s', BRASS);
    row('  door (Part 2), 3 Brody\'s door (new, B15).', BRASS);
    row('Its head top, stooped: 7.5 in Milo\'s door,');
    row('  7.8 in Brody\'s (10.3 standing straight).');
    row('The flashlight bulb (S19, S20): h 5.8.');
    y += 10; head('THE MONSTER (red)', RED);
    for (const t of ['Feet on the threshold, never past it: a', 'deep hip bend brings its head and arm', 'out under the door head into the room.',
      'Frozen whenever light is on it; in the dark', 'only its fingers creep or curl. It changes', 'doors only in B15\'s one second of black',
      '(55.8-56.8 s), never on screen. The faded', 'figure is where it stood B01-B15.']) row(t, '#ffc9c9');
    y += 10; head('MARKS', '#ffffff');
    row('White ring: Milo.  Green dot: Brody.');
    row('Squares: the kitchen chair (it moves).', COUCH_C);
    row('Dashed small wedge: a second lens in the', '#e8e8e8');
    row('  setup (S05 b06 / b15, S18 dive).', '#e8e8e8');
    row('Curved arrow: a pan (S07, S09).', '#e8e8e8');
    row('S12 sits at its lens: Brody\'s eye (POV).', '#e8e8e8');
    D.panelBottom = y;
  }

  // ---- cameras: wedges (shortened when another lens stands inside the wedge)
  const L0 = 1.3 * S;
  const geo = D.cams.map((c) => {
    const a = P(c.pos[0], c.pos[2]), t = P(c.target[0], c.target[2]);
    const dir = Math.atan2(t[1] - a[1], t[0] - a[0]);
    const half = Math.atan(Math.tan(c.fov * Math.PI / 360) * SHOT_ASPECT);
    let end = null;
    if (c.end) { const ea = P(c.end.pos[0], c.end.pos[2]), et = P(c.end.target[0], c.end.target[2]); end = { dir: Math.atan2(et[1] - ea[1], et[0] - ea[0]) }; }
    return { c, a, dir, half, end, col: COL[c.group] || '#cccccc', wall: (D.notes.find((n) => n.label === c.label) || {}).where };
  });
  for (const q of geo) {
    let L = q.c.alt ? 0.95 * S : L0;
    for (const o of geo) {
      if (o === q || Math.abs(o.c.pos[1] - q.c.pos[1]) > 3) continue; // a lens far below/above is not in the way
      const d = Math.hypot(o.a[0] - q.a[0], o.a[1] - q.a[1]);
      let da = Math.abs(Math.atan2(o.a[1] - q.a[1], o.a[0] - q.a[0]) - q.dir); if (da > Math.PI) da = 2 * Math.PI - da;
      if (da < q.half + 0.35 && d < L / 0.45) L = Math.max(0.6 * S, Math.min(L, 0.45 * d));
    }
    q.L = L;
    q.pts = [q.a]; for (let i = 0; i <= 12; i++) { const an = q.dir - q.half + 2 * q.half * i / 12; q.pts.push([q.a[0] + L * Math.cos(an), q.a[1] + L * Math.sin(an)]); }
    q.samples = [q.a]; for (const f of [0.15, 0.35, 0.55, 0.75, 0.95]) for (const u of [-1, -0.5, 0, 0.5, 1]) { const an = q.dir + u * q.half; q.samples.push([q.a[0] + f * L * Math.cos(an), q.a[1] + f * L * Math.sin(an)]); }
  }
  for (const q of geo) {
    g.beginPath(); q.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = q.col + (q.c.alt ? '40' : '66'); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = 6; g.stroke();
    g.strokeStyle = q.col; g.lineWidth = q.c.alt ? 2.5 : 3; g.setLineDash(q.c.alt ? [7, 5] : []); g.stroke(); g.setLineDash([]);
    if (q.end && Math.abs(q.end.dir - q.dir) > 0.05) { // a pan: a curved arrow sweeping from the start direction to the end one
      let a0 = q.dir, a1 = q.end.dir; while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
      const R = 1.2 * q.L, arc = []; for (let i = 0; i <= 24; i++) { const an = a0 + (a1 - a0) * i / 24; arc.push([q.a[0] + R * Math.cos(an), q.a[1] + R * Math.sin(an)]); }
      line(arc, { color: q.col, width: 3.5 }); arrowHead(arc[arc.length - 3], arc[arc.length - 1], q.col, 14);
      q.samples.push(...arc.filter((_, i) => i % 4 === 0));
    }
  }
  for (const q of geo) { // apex: solid = the lens is in a room; hollow = behind a wall the shot hides (cheat)
    const r = q.c.alt ? 7 : 9;
    g.beginPath(); g.arc(q.a[0], q.a[1], r, 0, Math.PI * 2);
    g.fillStyle = q.wall ? '#111' : q.col; g.fill(); g.strokeStyle = q.wall ? q.col : '#111'; g.lineWidth = q.wall ? 4 : 2.5; g.stroke();
  }

  // ---- label placement (all labels): candidates on rings around the anchor
  const inPoly = (x, y, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const placed = [];
  const place = (it, { own = null, ownW = 300, otherW = 140, apexW = 400, radii = [0, 12, 24, 40, 60, 84, 112, 145, 185, 230, 280, 340] } = {}) => {
    g.font = it.font; const tw = g.measureText(it.text).width + 18, th = it.hgt;
    const [ax, ay] = it.anchor; let best = null;
    for (const r0 of radii) for (let k = 0; k < 36; k++) {
      const r = r0 + (it.r0 || 0);
      const base = it.prefer ?? 0, an = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 18;
      const c = Math.cos(an), s = Math.sin(an);
      const cx = ax + c * (r + tw / 2 * Math.abs(c)) , cy = ay + s * (r + th / 2 * Math.abs(s) + (Math.abs(c) > 0.3 ? 0 : 0));
      const bx = [cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2];
      if (bx[0] < 4 || bx[2] > w - 4 || bx[1] < HEADER + 2 || bx[3] > h - BAND - 4) continue;
      let cost = r + (it.prefer != null ? 40 * Math.ceil(k / 2) / 18 * Math.PI : 0);
      for (const o of obstacles) cost += ov(bx, o) * 3;
      for (const p of placed) cost += ov(bx, p) * 60;
      for (const o of geo) {
        let n = 0;
        for (const [sx, sy] of [[bx[0], bx[1]], [bx[2], bx[1]], [bx[0], bx[3]], [bx[2], bx[3]], [cx, cy], [cx, bx[1]], [cx, bx[3]], [bx[0], cy], [bx[2], cy]]) if (inPoly(sx, sy, o.pts)) n++;
        for (const [sx, sy] of o.samples.slice(1)) if (sx > bx[0] && sx < bx[2] && sy > bx[1] && sy < bx[3]) n++;
        cost += n * (o === own ? ownW : otherW);
        const [px_, py_] = o.a; if (px_ > bx[0] - 10 && px_ < bx[2] + 10 && py_ > bx[1] - 10 && py_ < bx[3] + 10) cost += apexW * (o === own ? 1 : 1);
      }
      if (!best || cost < best.cost) best = { cost, box: bx, cx, cy, r };
    }
    placed.push(best.box); it.at = best;
    return best;
  };
  for (const it of labels) place(it);
  // camera ids: the crowded ones first
  const crowd = (q) => geo.filter((o) => Math.hypot(o.a[0] - q.a[0], o.a[1] - q.a[1]) < 220).length;
  const camLabels = [...geo].sort((p, q) => crowd(q) - crowd(p)).map((q) => {
    const it = { text: q.c.label, anchor: q.a, color: q.col, font: q.c.alt ? 'bold 21px sans-serif' : 'bold 29px sans-serif', hgt: q.c.alt ? 31 : 41, prefer: q.dir + Math.PI, r0: 10, cam: q };
    place(it, { own: q, apexW: 0 });
    return it;
  });
  // leaders (under every label), then the labels
  const all = [...labels, ...camLabels];
  for (const it of all) {
    const { box } = it.at, [ax, ay] = it.anchor;
    const ex = Math.max(box[0], Math.min(ax, box[2])), ey = Math.max(box[1], Math.min(ay, box[3]));
    if (Math.hypot(ex - ax, ey - ay) > 10) line([[ax, ay], [ex, ey]], { color: it.color, width: it.cam ? 3 : 2 });
  }
  for (const it of all) {
    const { box, cx, cy } = it.at;
    g.fillStyle = 'rgba(10,12,16,0.9)'; rr(box[0], box[1], box[2] - box[0], box[3] - box[1], 8); g.fill();
    if (it.cam) { g.strokeStyle = it.color; g.lineWidth = it.cam.c.alt ? 2 : 3; g.stroke(); }
    g.fillStyle = it.color; g.font = it.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.text, cx, cy + 1);
  }
  D.placed = all.map((it) => [it.text.slice(0, 24), it.at.box.map(Math.round), Math.round(it.at.cost)]);

  // ---- bottom band: legend + shot key
  const y0 = h - BAND;
  g.fillStyle = 'rgba(14,16,21,0.96)'; g.fillRect(0, y0, w, BAND);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  let lx = 26; const ly = y0 + 30;
  const legendWedge = (col, text, hollow, fg = col, yy = ly) => {
    const a = [lx + 6, yy], pts = [a, [lx + 52, yy - 15], [lx + 52, yy + 15]];
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = col + '66'; g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(a[0], a[1], 8, 0, Math.PI * 2); g.fillStyle = hollow ? '#111' : col; g.fill(); g.strokeStyle = hollow ? col : '#111'; g.lineWidth = hollow ? 4 : 2; g.stroke();
    g.font = 'bold 21px sans-serif'; g.fillStyle = fg; g.fillText(text, lx + 62, yy + 1); lx += 62 + g.measureText(text).width + 26;
  };
  for (const k of ['dark', 'day', 'sunset', 'beam']) legendWedge(COL[k], GROUP_LABEL[k], false);
  const ly2 = ly + 38; lx = 26;
  if (geo.some((q) => q.wall)) legendWedge('#cccccc', 'hollow dot = lens behind a wall (cheat)', true, '#e8e8e8', ly2);
  { g.font = 'bold 21px sans-serif';
    line([[lx, ly2], [lx + 52, ly2]], { color: RED, width: 5, dash: [14, 8] }); arrowHead([lx + 38, ly2], [lx + 58, ly2], RED, 16);
    const t1 = 'its path, door to door (only in the black)';
    g.fillStyle = RED; g.fillText(t1, lx + 68, ly2 + 1); lx += 68 + g.measureText(t1).width + 30;
    line([[lx, ly2], [lx + 46, ly2]], { color: BEAM_C, width: 2.5, dash: [7, 6] });
    g.fillStyle = BEAM_C; g.fillText('the flashlight beam', lx + 56, ly2 + 1); lx += 56 + g.measureText('the flashlight beam').width + 30;
    g.fillStyle = BRASS; g.fillText('brass dots 1-3: the door peepholes', lx, ly2 + 1); }
  const ly3 = ly2 + 38; lx = 26;
  { const sb = FIG * S; g.strokeStyle = '#f0f0f0'; g.lineWidth = 4; g.beginPath(); g.moveTo(lx, ly3); g.lineTo(lx + sb, ly3); g.moveTo(lx, ly3 - 10); g.lineTo(lx, ly3 + 10); g.moveTo(lx + sb, ly3 - 10); g.lineTo(lx + sb, ly3 + 10); g.stroke();
    g.font = 'bold 21px sans-serif'; g.fillStyle = '#f0f0f0'; g.fillText('5.25 = one figure tall (map scale)', lx + sb + 14, ly3 + 1);
    lx += sb + 14 + g.measureText('5.25 = one figure tall (map scale)').width + 34;
    g.fillStyle = '#c9ccd3'; g.font = '20px sans-serif'; g.fillText('Key: setup, its beats, what it is, lens height (wedge colour = the light of its beats).', lx, ly3 + 1); }
  // shot key: id, beats, short name, lens height (4 columns of 5)
  const cols = 4, colW = (w - 40) / cols, rowH = 31, ky = ly3 + 44;
  D.cams.filter((c) => !c.alt).forEach((c, i) => {
    const col = Math.floor(i / 5), row = i % 5, x = 22 + col * colW, y = ky + row * rowH;
    g.font = 'bold 21px sans-serif'; g.fillStyle = COL[c.group] || '#ccc'; g.fillText(c.id, x, y);
    const beats = ((SETUPS_P3[c.id] || {}).beats || []).map((b) => b.slice(1)).join(',');
    g.font = '17px sans-serif'; g.fillStyle = '#e6e6e6';
    let txt = `B${beats}  ${SHORT[c.id] || c.label}  h${(+c.pos[1]).toFixed(1)}`;
    while (g.measureText(txt).width > colW - 52 && txt.length > 8) txt = txt.slice(0, -2) + '…';
    g.fillText(txt, x + 46, y);
  });
  if (D.missing.length) { g.font = 'bold 20px sans-serif'; g.fillStyle = '#ff7070'; g.fillText('missing: ' + D.missing.join(', '), 26, h - 12); }
}
