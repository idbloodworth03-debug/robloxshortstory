// S09 (Part 3; B08): daylight, the side-on wide: Brody limbos out under its frozen arm. A local three.js storyboard
// mockup (not AI output, not a final frame).
// START (S09.png, t 0.25, limbo 0.5): its frozen hand and sleeve lit by the day key from the window; Brody bent far
//   back from the knees, mid-limbo, grinning, sliding under its hanging fingers toward it: a clear gap of air between
//   him and its hand (reported, 3D and px). All the fast action is his. (He turns his left shoulder back as he goes,
//   clear of the kitchen chair at home.)
// END (S09-end.png, t 0.5, limbo 1): the lens panned left: out the other side, standing under its stooped head and
//   outstretched arm (0.65 clear in 3D), head tipped back, squinting up at it; its head, brass peephole and blazer lit.
// PUNCH (S09-punch.png, t 2.13, 'small'): the ~120% punch-in, here a tight frame on the too-small navy blazer: the
//   fronts that can't close on the gray V, the three tiny brass buttons on the closure line, the strain creases.
// The monster never moves (it is lit): one frozen pose (s0110-stage.js), the same reach as S08.
// LIGHT 'day': the key in from the bare window (REF head-day's numbers: intensity 42, hemi 0.38, k 0.3), aimed on it.
// params: { tag: '' | 'end' | 'punch', t, k (limbo), cam, look, fov, key, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, brodyHeadPoints } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, screenGapPx, clearance3D } from './s0110-stage.js';

// From high in the kitchen corner by the window (the light's side, so the day key visibly falls on it), across the
// action: a portrait frame can't hold a true 90-degree side view of a 7-unit move (the lens would sit in the kitchen
// counter or behind the right wall); this one is ~45 degrees off the arm, at 7.8 high (from 8.6 there the hanging
// fingers sat 43 px from him at mid-limbo; here 75 px, past the 55 px rule). The lens pans with Brody: START framed on
// him mid-limbo under its hand, END panned left onto its head with him standing under it.
const CAM = [-11.5, 7.8, 7.2], LOOK = [-5.0, 4.0, 4.6], FOV = 72;
const LOOK_END = [-5.8, 4.2, 2.8];
const END = V(-6.5, 0, 2.2);                       // beside it, under its stooped head (B09 beside): 0.65 clear of it, 0.87 of the chair
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, end: { pos: CAM, target: LOOK_END, fov: FOV }, punch: 'blazer buttons + (3.6, 1.8, 4.2) -> buttons, fov 34 (the key on the buttons)',
  label: 'daylight side-on wide: Brody limbos out under its frozen arm; the punch-in on the too-small blazer' };

// Brody's limbo: from his spot (facing it) along the floor to END; bent back from the knees (one-piece legs: the body
// pitches back about the hips while the shins tip forward), lowest at k 0.5, upright again at k 1, head tipped back.
export function limbo(st, k, END_ = END) {
  const b = st.brody, rb = b.userData.rig;
  st.brodyPose({ hug: 0, look: 0 });
  const u = Math.min(1, k / 0.8);                      // under and out by k 0.8, then he holds there
  const pos = st.spot.clone().lerp(END_, u);
  const dip = Math.sin(Math.PI * u);
  const lean = 1.0 * dip, knee = 0.55 * dip;            // body back (rad), shins forward (rad)
  b.position.copy(pos);
  b.rotation.y += 0.6 * Math.sin(Math.PI * u);         // he turns his left shoulder back as he goes (clear of the kitchen chair), square again at the end
  rb.body.rotation.set(-lean, 0, 0);
  rb.legL.rotation.set(lean - knee, 0, 0); rb.legR.rotation.set(lean - knee, 0, 0); // legs: tipped forward of vertical by `knee`
  // the body group pivots at the floor: place it so the hip sits 2 cos(knee) up and the feet land on the floor under the root
  rb.body.position.set(0, 2 * Math.cos(knee) - 2 * Math.cos(lean), 2 * Math.sin(lean) - 2 * Math.sin(knee));
  rb.armL.rotation.set(0.9 * dip, 0, 0.3 * dip); rb.armR.rotation.set(0.9 * dip, 0, -0.3 * dip); // arms back for balance, tucked (the chair)
  rb.head.rotation.set(-0.35 - 0.25 * (k >= 1 ? 1 : 0), 0, 0); // eyes up at the arm, then up at its head
  b.updateMatrixWorld(true);
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const t = params.t ?? (tag === 'end' ? 0.5 : tag === 'punch' ? 2.13 : 0.25);
  const s = setupStateP3('S09', { beat: 'B08', t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  st.arm('reach');
  const k = P(params, 'k', s.limboK);
  limbo(st, k);
  const gp = guestPointsP3(st.guest);
  const bh = brodyHeadPoints(st.brody);
  const rg = st.guest.userData.rig;
  const btn = (() => { const bb = new THREE.Box3(); for (const o of [].concat(rg.buttons || [])) if (o && o.isObject3D) bb.expandByObject(o);
    return bb.isEmpty() ? gp.hips.clone().add(V(0, 1.6, 0.6)) : bb.getCenter(V(0, 0, 0)); })();
  let pos = v3(CAM), look = v3(tag === 'end' ? LOOK_END : LOOK), fov = FOV;
  // PUNCH (REVIEW): 3/4 front, a little higher, fov 34, the day key aimed ON the closure (it was in shadow): the lit navy
  // fronts straining on the three brass buttons, the strain creases. (The hanging right cuff can't share this frame: from
  // any lens that shows the cuff, the hanging arm covers the closure; S09-end and S10 show the cuff.)
  const punchAt = btn.clone().lerp(gp.tipR, P(params, 'punchK', 0));
  if (tag === 'punch') { pos = punchAt.clone().add(v3(P(params, 'punchOff', [3.6, 1.8, 4.2]))); look = punchAt; fov = P(params, 'fov', 34); }
  const camera = mkCam(W, H, P(params, 'cam', pos), P(params, 'look', look), P(params, 'fov', fov));
  const L = lightState(renderer, scene, apt, 'day', { at: tag === 'punch' ? punchAt : gp.head.clone().lerp(gp.hips, 0.4), intensity: P(params, 'key', 42), hemi: P(params, 'hemi', 0.38), k: 0.3 });
  L.finish();
  // the near-miss: its whole left arm (shoulder -> elbow -> wrist -> fingers) against Brody's head + body
  const armPts = []; st.guest.userData.rig.armL.traverse((o) => { if (o.isMesh) { const bb = new THREE.Box3().setFromObject(o); armPts.push(bb); } });
  const bodyBoxes = []; st.brody.traverse((o) => { if (o.isMesh) bodyBoxes.push(new THREE.Box3().setFromObject(o)); });
  let minBox = Infinity; for (const a of armPts) for (const b of bodyBoxes) { const d = boxDist(a, b); if (d < minBox) minBox = d; }
  if (params.report) console.error('REPORT ' + JSON.stringify({ t, limboK: k, light: s.light, armBodyGap: +minBox.toFixed(3), gap3D: +clearance3D(st.guest, 'L', st.brody).min.toFixed(3),
    gapPx: +screenGapPx(camera, W, H, st.guest, 'L', st.brody).toFixed(1), brody: st.brody.position.toArray().map((x) => +x.toFixed(2)),
    px: pixels(camera, W, H, { brodyHead: bh.centre, head: gp.head, peep: gp.peephole, tipL: gp.tipL, shL: gp.shoulderL, tipR: gp.tipR, btn, hips: gp.hips }) }));
  return bake(renderer, scene, camera, W, H, { focus: tag === 'punch' ? btn : bh.centre.clone().lerp(gp.tipL, 0.5), exposure: P(params, 'exposure', 0.95) });
}

export function boxDist(a, b) { // distance between two axis-aligned boxes (0 if they overlap)
  const dx = Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x), dy = Math.max(0, a.min.y - b.max.y, b.min.y - a.max.y), dz = Math.max(0, a.min.z - b.max.z, b.min.z - a.max.z);
  return Math.hypot(dx, dy, dz);
}

// Surface samples of every mesh under `root` (points on each mesh's local bounding box faces, `step` apart, in world
// space): an oriented-box surface, so a rotated limb isn't inflated the way a world AABB is.
export function surfacePts(root, step = 0.18) {
  const out = []; root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry) return;
    let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) { vis = false; break; } if (!vis) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox, mn = b.min, mx = b.max, sz = b.getSize(new THREE.Vector3());
    const n = (d) => Math.max(1, Math.ceil(d / step));
    const nx = n(sz.x), ny = n(sz.y), nz = n(sz.z);
    const push = (x, y, z) => out.push(new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = mn.x + sz.x * i / nx, y = mn.y + sz.y * j / ny; push(x, y, mn.z); push(x, y, mx.z); }
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const x = mn.x + sz.x * i / nx, z = mn.z + sz.z * k / nz; push(x, mn.y, z); push(x, mx.y, z); }
    for (let j = 0; j <= ny; j++) for (let k = 0; k <= nz; k++) { const y = mn.y + sz.y * j / ny, z = mn.z + sz.z * k / nz; push(mn.x, y, z); push(mx.x, y, z); }
  });
  return out;
}
export function minDist(A, B) { // brute force, with a coarse cull on a 0.6 grid
  const key = (p) => `${Math.floor(p.x / 0.6)},${Math.floor(p.y / 0.6)},${Math.floor(p.z / 0.6)}`;
  const grid = new Map(); for (const p of B) { const k = key(p); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  let m = Infinity;
  for (const a of A) { const cx = Math.floor(a.x / 0.6), cy = Math.floor(a.y / 0.6), cz = Math.floor(a.z / 0.6);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const c = grid.get(`${cx + i},${cy + j},${cz + k}`); if (c) for (const b of c) { const d = a.distanceTo(b); if (d < m) m = d; } } }
  return m; // Infinity = nothing within ~1.2
}
