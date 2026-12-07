// Part 4 ("Never Dark") step 3: shared staging and checks for the laundromat and sidewalk setups S08-S15 (scenes/ep04/
// S08.js .. S15.js). Local three.js storyboard mockups only (not AI output, not final frames). READ-ONLY use of
// lib/ep04-set.js (makeLaundromat, laundromatLight, the state table), lib/ep03-set.js, lib/figures.js and
// lib/helpers-g2door.js (makeSandal: Brody's slide as Part 1 built it): nothing they build is changed here.
//
//   laundBase(renderer, sid, beat, t, opts)  the laundromat in the beat's state (setupStateP4 + makeLaundromat) under the
//                                            shadowless rig (laundromatLight). Call finishL(lt) after posing, last.
//   bakeL(renderer, scene, camera, W, H, o)   shotBake with the look's numbers (LAUND_LOOK: Neutral curve, panel-only
//                                            bloom, grain 0.04, a light vignette).
//   makeBrodyL() / makeMiloL()               the boys; Brody's feet carry slideFeet().
//   slideFeet(brody)                         Brody's slides as SLIDES, not blocks: the box soles are swapped for Part 1's
//                                            rounded foot-shaped sole (helpers-g2door makeSandal, his blue on the right
//                                            foot, his green on the left), with the strap a band over the toe of the
//                                            block foot. The one left on the line in S15 is makeSandal itself (the same
//                                            green, the same sole; empty, its strap stands as the arch), so it is
//                                            recognisably his.
//   loneSlide()                              that empty green slide (S15).
//   groundFig(fig, y)                        puts the lowest point of a figure's feet exactly on the floor (y, minus a
//                                            hair: geometry contact, never a gap, never a shadow).
//   plantLegs(fig, legs)                     plants each standing leg's sole exactly on the floor (no hair-gap on either).
//   feetY(fig)                               the lowest point of each leg (world y): the "nothing floating" check.
//   phoneScreen(phone, mode)                 'dark' | 'lit' | 'notify': the PHONE lock's blank slab with a plain lit
//                                            screen (a soft gradient and a plain battery shape, no text) or a plain light
//                                            notification card on it (the words are a 2D overlay at step 5).
//   phoneTo(L4, i, pos, look)                moves phone i (0 = Brody's, 1 = Milo's) and re-routes its white cable from
//                                            the outlet so it stays plugged in.
//   TABLE_SPOTS, placeMiloChair(L4)          Brody's spot on the table and Milo's chair (S11, S13).
//   phonesAtOutlet(L4)                       both phones charging side by side at the table's end, port to the outlet.
//   holdPhone(fig, L4, i, opts)              the phone in a boy's hands, screen toward his eyes, cable to the outlet.
//   layoutL(px, keys, { endCard })           VIDEO_RULES F1: the caption band (y 1150-1270), the top overlays (y < 330),
//                                            the side UI columns (x < 60, x > 960); endCard: x 85-915, y 715-1275.
import * as THREE from 'three';
import { V, standAt, makeBrodyP3 } from './ep03-set.js';
import { makeMilo } from './figures.js';
import { makeSandal } from './helpers-g2door.js';
import { C, plastic, rbox, canvasTexture } from './materials.js';
import { shotBake, pixels } from './ep02v2-s0813.js';
import { setupStateP4, makeLaundromat, laundromatLight, LAUND_LOOK, LAUND, SPOTS_L, aimLimbP4, BEATS_P4, WORDS_P4 } from './ep04-set.js';

export const P = (p, k, d) => (p[k] !== undefined ? p[k] : d);
export const v3 = (a) => (Array.isArray(a) ? V(...a) : a.clone());
export const r2 = (v) => (v && v.isVector3 ? v.toArray().map((x) => +x.toFixed(2)) : v);
export const beatLen = (id) => { const b = BEATS_P4.find((x) => x.id === id); return b.t1 - b.t0; };
export const wordAt = (id, w) => (WORDS_P4[id] || {})[w];
export { pixels, V, standAt };

// ---------------------------------------------------------------------------------------------------- the set + look
export function laundBase(renderer, sid, beat, t, { wild = false, state = {} } = {}) {
  const s = { ...setupStateP4(sid, { beat, t }), ...state };
  const scene = new THREE.Scene();
  const L4 = makeLaundromat(s); scene.add(L4);
  if (wild) L4.userData.wildBack(true);
  const lt = laundromatLight(renderer, scene, {});
  return { s, scene, L4, lt };
}
export function bakeL(renderer, scene, camera, W, H, { focus = null, ap = 0.0004, vig = 0.1, exposure = LAUND_LOOK.exposure, grain = 0.04 } = {}) {
  return shotBake(renderer, scene, camera, W, H, { focus, aperture: ap, maxblur: 0.008, exposure, bloom: LAUND_LOOK.bloom, post: { grain, vignette: vig } });
}

// ---------------------------------------------------------------------------------------------------- the boys
const isFootBox = (o) => o.isMesh && o.geometry && o.geometry.parameters && Math.abs(o.geometry.parameters.height - 0.16) < 1e-3 &&
  Math.abs(o.geometry.parameters.width - 1.02) < 1e-3;
export const SLIDE_FIT = { sx: 1.06, sy: 0.75, sz: 0.76, fwd: 0.07 };   // makeSandal (1.06 x 1.76 sole) fitted under the 1 x 1 toy foot
export function slideFeet(brody) {
  const r = brody.userData.rig;
  for (const [leg, color] of [[r.legR, C.sandalBlue], [r.legL, C.sandalGreen]]) {
    const box = leg.children.find(isFootBox); if (box) box.visible = false;
    const len = leg.userData.length || 2.0;
    const sd = makeSandal(color); sd.name = color === C.sandalGreen ? 'SLIDE_GREEN_WORN' : 'SLIDE_BLUE_WORN';
    // the strap: the toy foot fills it, so it is a band round the toe of the block foot, not the empty arch
    const strapArch = sd.children[2]; if (strapArch) strapArch.visible = false;
    sd.scale.set(SLIDE_FIT.sx, SLIDE_FIT.sy, SLIDE_FIT.sz);
    const bedTop = 0.245 * SLIDE_FIT.sy;
    sd.position.set(0, -len - bedTop + 0.004, SLIDE_FIT.fwd);
    leg.add(sd);
    const band = rbox(1.1, 0.27, 0.5, plastic(color, { roughness: 0.34, clearcoat: 0.85 }), 0.07);
    band.position.set(0, -len + 0.135, 0.5 - 0.25 + 0.03); band.name = 'SLIDE_STRAP_BAND'; leg.add(band);
    leg.userData.slide = sd;
  }
  brody.updateMatrixWorld(true);
  return brody;
}
export function loneSlide() {
  const g = new THREE.Group(); g.name = 'GREEN_SLIDE_LONE';
  const sd = makeSandal(C.sandalGreen); sd.scale.set(SLIDE_FIT.sx, SLIDE_FIT.sy, SLIDE_FIT.sz); g.add(sd);
  g.userData.sandal = sd;
  return g;
}
export function makeBrodyL() { const b = makeBrodyP3({ sandals: true }); slideFeet(b); return b; }
export function makeMiloL() { return makeMilo(); }
const legBottom = (leg) => { const b = new THREE.Box3(); leg.updateWorldMatrix(true, true);
  leg.traverse((o) => { if (o.isMesh && o.visible && o.geometry) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); return b.min.y; };
export function feetY(fig) { const r = fig.userData.rig; fig.updateMatrixWorld(true); return { R: +legBottom(r.legR).toFixed(3), L: +legBottom(r.legL).toFixed(3) }; }
// plant the given legs exactly on the floor one by one (moves each leg's hip pivot straight down/up in WORLD y by its own
// error: a few hundredths at most, invisible at the hip, but no standing sole is ever left a hair above the floor)
export function plantLegs(fig, legs, y = 0, sink = 0.006) {
  for (const leg of legs) { fig.updateMatrixWorld(true); const m = legBottom(leg); const p = leg.getWorldPosition(V()); p.y -= m - (y - sink);
    leg.position.copy(leg.parent.worldToLocal(p)); }
  fig.updateMatrixWorld(true); return feetY(fig);
}
export function groundFig(fig, y = 0, sink = 0.006) {
  const f = feetY(fig); fig.position.y += y - Math.min(f.R, f.L) - sink; fig.updateMatrixWorld(true); return feetY(fig);
}

// ---------------------------------------------------------------------------------------------------- the phones
function screenTex(mode) {
  return canvasTexture(220, 430, (g, w, h) => {
    if (mode === 'dark') { g.fillStyle = '#050607'; g.fillRect(0, 0, w, h); return; }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fc0e6'); gr.addColorStop(1, '#6f8fc9');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // a plain battery shape filling (no digits), centred low
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 7; const bx = w / 2 - 34, by = h * 0.72;
    g.strokeRect(bx, by, 68, 32); g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(bx + 68, by + 9, 7, 14); g.fillStyle = '#7fe08a'; g.fillRect(bx + 6, by + 6, 40, 20);
    if (mode === 'notify') {   // a plain light card, no text (the words are the step-5 overlay)
      g.fillStyle = 'rgba(250,251,253,0.97)';
      const x = 14, y = h * 0.12, cw = w - 28, ch = h * 0.2, r = 18;
      g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + cw, y, x + cw, y + ch, r); g.arcTo(x + cw, y + ch, x, y + ch, r); g.arcTo(x, y + ch, x, y, r); g.arcTo(x, y, x + cw, y, r); g.fill();
      g.fillStyle = '#f0a43a'; g.beginPath(); g.arc(x + 30, y + ch / 2, 14, 0, Math.PI * 2); g.fill();   // a plain round badge (no logo)
    }
  });
}
export function phoneScreen(phone, mode = 'lit') {
  const scr = phone.userData.screen; if (!scr) return phone;
  if (mode === 'dark') return phone;
  scr.material = new THREE.MeshBasicMaterial({ map: screenTex(mode), toneMapped: false });
  scr.material.color.setScalar(mode === 'notify' ? 1.0 : 0.95);
  phone.userData.screenMode = mode;
  return phone;
}
const LD = LAUND;
export function plugPoint(i) { return V(LD.outlet.x + (i ? 0.06 : -0.06), LD.outlet.y + (i ? -0.15 : 0.15), LD.outlet.z + 0.12); }
// re-route cable i from the outlet to `end` (world): down the wall onto the table's end, along the top, then to the phone
export function routeCable(L4, i, end, { lift = 0.0 } = {}) {
  const cb = L4.userData.cables[i]; if (!cb) return;
  const plug = plugPoint(i), top = LD.table.topY + 0.04;
  const onTable = end.y < top + 0.25;
  const pts = [plug, V(plug.x, top + 0.22, LD.outlet.z + 0.32), V(plug.x * 0.6 + end.x * 0.4, top + 0.035, LD.table.z1 + 0.45)];
  if (onTable && end.z < LD.table.z1 + 0.5) {   // a phone lying port-to-the-wall at the table's end: a short slack loop
    pts.length = 2; pts[1] = V(plug.x * 0.8 + end.x * 0.2, top + 0.26, LD.outlet.z + 0.3);
    pts.push(V(plug.x * 0.45 + end.x * 0.55, top + 0.035, (LD.table.z1 + end.z) / 2 - 0.08), end);
  } else if (onTable) pts.push(V((end.x + pts[2].x) / 2, top + 0.035, (end.z + pts[2].z) / 2 - 0.25), end);
  else {
    const a = pts[2], d = end.clone().sub(a), drop = V(a.x + d.x * 0.45, top + 0.035, a.z + d.z * 0.45);
    pts.push(drop, V(a.x + d.x * 0.8, Math.max(top + 0.05, end.y - 0.9 - lift), a.z + d.z * 0.8), end);
  }
  const head = cb.children[0];
  cb.geometry.dispose(); cb.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.035, 6, false);
  if (head) cb.add(head);
}
export function phoneTo(L4, i, pos, look = null, { roll = 0 } = {}) {
  const ph = L4.userData.phones[i];
  ph.position.copy(pos);
  if (look) { ph.lookAt(look); if (roll) ph.rotateZ(roll); }
  ph.updateMatrixWorld(true);
  const bottom = V(0, -0.47, 0).applyMatrix4(ph.matrixWorld);
  routeCable(L4, i, bottom);
  return ph;
}
// the boys at the table (S11 and S13 share these): Brody 'cross-legged' on the table near its outlet end, turned to face the
// washer side (the S11 lens); Milo's molded chair moved off the back corner to the table's dryer side, angled to Brody and
// the lens, so the lit drums of the dryer wall stand behind them both (the chair 0.9 further toward the front than at
// first: in the S11 two-shot Brody's arm then stays clear of Milo's face). (lib/ep04-set.js SPOTS_L keeps the look test's spots.)
export const TABLE_SPOTS = { brody: { x: 1.0, z: -19.2, yaw: -Math.PI / 2 + 0.5 }, miloChair: { pos: V(3.95, 0, -16.2), yaw: -1.78 },
  spareChair: { pos: V(-3.1, 0, -12.6), yaw: Math.PI / 2 } };
// both chairs to their spots (the spare one, the basket still on it, moved up the washer side out of the S11 lens)
export function placeMiloChair(L4) {
  const [c, sp] = L4.userData.chairs, b = L4.userData.basket, T = TABLE_SPOTS;
  c.position.copy(T.miloChair.pos); c.rotation.y = T.miloChair.yaw;
  if (sp) { const d = T.spareChair.pos.clone().sub(sp.position); sp.position.copy(T.spareChair.pos); sp.rotation.y = T.spareChair.yaw; if (b) b.position.add(d.setY(0)); }
  L4.updateMatrixWorld(true); return c;
}
// the two phones charging at the table's end, side by side, screen up, each lying with its port to the outlet (yaw ~ PI:
// the cable leaves the phone's wall end and loops up into the outlet). S10, S11, S13 all use this (one continuity).
export const PHONES_AT_OUTLET = [{ x: -0.31, z: -20.5, yaw: Math.PI + 0.07 }, { x: 0.31, z: -20.44, yaw: Math.PI - 0.09 }];
export function phonesAtOutlet(L4, only = [0, 1]) { for (const i of only) phoneOnTable(L4, i, PHONES_AT_OUTLET[i]); return L4.userData.phones; }
// lying on the table, screen up, near the outlet end (the set's spot), or anywhere on the top (x, z, yaw)
export function phoneOnTable(L4, i, { x, z, yaw = 0 } = {}) {
  const ph = L4.userData.phones[i];
  ph.rotation.set(-Math.PI / 2, 0, yaw); ph.position.set(x, LD.table.topY + 0.04, z); ph.updateMatrixWorld(true);
  routeCable(L4, i, V(0, -0.47, 0).applyMatrix4(ph.matrixWorld));
  return ph;
}
const hand = (arm) => arm.localToWorld(V(0, -(arm.userData.length || 2.1) + 0.2, 0));
export const handPoint = (fig, side = 'R') => { fig.updateMatrixWorld(true); return hand(side === 'R' ? fig.userData.rig.armR : fig.userData.rig.armL); };
export const eyePoint = (fig) => { fig.updateMatrixWorld(true); return fig.userData.rig.head.localToWorld(V(0, 0.1, 0.62)); };
// the phone held in front of the face: both hands on it (two-handed) or one hand (side), screen to his eyes (or, with
// `look`, to that point instead: e.g. halfway between his eyes and the lens, so the lit screen reads in the frame and the
// phone is never seen edge-on as a black stick)
export function holdPhone(fig, L4, i, { at = null, both = true, side = 'R', out = 1.45, down = 1.05, across = 0, roll = 0, grip = 0, look = null } = {}) {
  fig.updateMatrixWorld(true);
  const r = fig.userData.rig, head = r.head.getWorldPosition(V());
  const fwd = V(0, 0, 1).transformDirection(fig.matrixWorld).setY(0).normalize(), left = V(1, 0, 0).transformDirection(fig.matrixWorld).setY(0).normalize();
  const p = at ? at.clone() : head.clone().addScaledVector(fwd, out).add(V(0, -down, 0)).addScaledVector(left, across);
  if (both) { aimLimbP4(r.armR, p.clone().addScaledVector(left, -0.25)); aimLimbP4(r.armL, p.clone().addScaledVector(left, 0.25)); }
  else aimLimbP4(side === 'R' ? r.armR : r.armL, p.clone().add(V(0, -grip, 0)));   // grip > 0: the hand holds its lower end, the phone stands up out of it
  fig.updateMatrixWorld(true);
  phoneTo(L4, i, p, look ? (typeof look === 'function' ? look(eyePoint(fig)) : look) : eyePoint(fig), { roll });
  return p;
}

// ---------------------------------------------------------------------------------------------------- checks
export const ZONES = { caption: [1150, 1270], top: 330, left: 60, right: 960, endCard: { x: [85, 915], y: [715, 1275] } };
export function layoutL(px, keys, { endCard = false } = {}) {
  const out = {};
  for (const k of keys) {
    const p = px[k]; if (!p) continue;
    const [x, y] = p; const f = [];
    if (y >= ZONES.caption[0] && y <= ZONES.caption[1]) f.push('caption band');
    if (y < ZONES.top) f.push('top overlays');
    if (x < ZONES.left || x > ZONES.right) f.push('side UI');
    if (y < 0 || y > 1920 || x < 0 || x > 1080) f.push('off frame');
    if (endCard && x >= ZONES.endCard.x[0] && x <= ZONES.endCard.x[1] && y >= ZONES.endCard.y[0] && y <= ZONES.endCard.y[1]) f.push('end card');
    out[k] = f.length ? f.join(', ') : 'clear';
  }
  return out;
}
// the screen-space box of a set of objects (px at 1080 x 1920): every visible mesh's vertices, clipped to the frame
export function screenBox(camera, objs, W = 1080, H = 1920) {
  const b = [1e9, 1e9, -1e9, -1e9]; const v = new THREE.Vector3();
  for (const root of objs) root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    const pos = o.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 300));
    for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).project(camera); if (v.z > 1) continue;
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  });
  return b.map((x) => Math.round(x));
}
