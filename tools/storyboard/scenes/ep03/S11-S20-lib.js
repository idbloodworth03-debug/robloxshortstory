// Shared staging for Part 3 ("It Looks Back") storyboard setups S11-S20 ONLY (the S01-S10 modules do not import it).
// Local three.js storyboard renders (not AI output, not final frames). Read-only use of lib/ep03-set.js, figures.js,
// ep02v2-set.js, ep02v2-s0813.js, ep02v2-anim-g4.js, helpers-g4.js: nothing they build is changed.
//
//   mkCam(W, H, pos, look, fov)          a 9:16 perspective camera (near 0.05).
//   placeAlong(fig, S, dir, dist, yaw)   REF-P3's helper: put a figure's head centre `dist` from S along dir.
//   frozenMiloGuest(scene, W, H)         THE FROZEN REACH in Milo's doorway (B07-B15), built exactly as REF-P3 'milo-dawn'
//                                        (doorwayPose hips 1.0 / knees 0.32 / head 0.25, the grip on the latch casing,
//                                        reachWithGap against the profile CHECK camera with a ghost Brody where he stood in
//                                        B07). Every shot of B07-B15 shows this one pose (it is frozen), so S11, S13 and S15
//                                        match the S08-S10 frames. Returns { guest, gp, grip, reach, rg, ghostHead }.
//   obbGapFigures(a, b)                  the smallest gap between two figures' mesh boxes (oriented; < 0 = overlap).
//   seen(camera, scene, p, isTarget)     is world point p visible from the camera (first ray hit belongs to isTarget)?
//   px(camera, W, H, pts)                pixel positions (1080 x 1920) for the layout report.
//   standOnChair / chairTop              Brody standing on the kitchen chair.
//   sitOnCouch(fig, ...)                 a toy sit on the couch seat (legs out over the front edge).
//   CLOSED_EYES_MILO                     Milo's asleep decal (both eye ovals become closed lines; brows and mouth kept).
import * as THREE from 'three';
import {
  makeGuestP3, doorwayPose, gripFrame, reachWithGap, guestLookAt, guestPointsP3, captureArmPose, makeBrodyP3, brodyHug,
  brodyHeadPoints, DOORS, V, curlGuestFingers, CHAIR, GUEST_HERO,
} from '../../lib/ep03-set.js';
import { FACES } from '../../lib/figures.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { sitOnFloor } from '../../lib/helpers-g4.js';
import { COUCH } from '../../lib/ep02v2-set.js';

export const mkCam = (W, H, pos, look, fov) => {
  const c = new THREE.PerspectiveCamera(fov, W / H, 0.05, 140);
  c.position.copy(pos); c.lookAt(look); c.updateMatrixWorld(true); c.updateProjectionMatrix();
  return c;
};
export const v3 = (a) => (Array.isArray(a) ? V(...a) : a.clone());
export const P = (params, k, d) => (params[k] !== undefined ? params[k] : d);

export function placeAlong(fig, S, dir, dist, yaw) {
  const d = dir.clone().setY(0).normalize();
  fig.rotation.set(0, yaw, 0); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true);
  const hc = fig.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const dy = hc.y - S.y, horiz = Math.sqrt(Math.max(0.01, dist * dist - dy * dy));
  const want = S.clone().addScaledVector(d, horiz);
  fig.position.set(want.x - hc.x, 0, want.z - hc.z); fig.updateMatrixWorld(true);
  return fig;
}

// ---------------------------------------------------------------------------------------- the frozen reach (B07-B15)
const REACH_CURL = [[0.12, 0.2, 0.26, 0.32], [0.1, 0.18, 0.24, 0.3], [0.14, 0.22, 0.28, 0.34]];
export function frozenMiloGuest(scene, W, H) {
  const guest = makeGuestP3(); scene.add(guest);
  const D = DOORS.milo;
  doorwayPose(guest, D, { hips: 1.0, knees: 0.32, head: 0.25, yaw: 0.0, u: 0.0, slide: 0, armFwd: 0.12, armIn: 0.16 });
  const r = guest.userData.rig;
  r.armR.rotation.set(-1.0 - 0.3, 0, 0.15); if (r.armR.userData.elbow) r.armR.userData.elbow.rotation.set(0.3, 0, 0);
  curlGuestFingers(guest, 'R', [[0.1, 0.3, 0.42, 0.5], [0.08, 0.28, 0.4, 0.48], [0.12, 0.32, 0.44, 0.52]], { spread: 0.1 });
  guest.updateMatrixWorld(true);
  // the ghost: Brody where he stood in B07 (arms open for the hug, looking up). Only used to solve the pose; not shown.
  const ghost = makeBrodyP3({ sandals: true });
  const shL = r.armL.getWorldPosition(V(0, 0, 0));
  placeAlong(ghost, shL, V(-0.3, 0, 1), 5.9 + 0.78, Math.PI + 0.12);
  brodyHug(ghost, 1, { look: 0.42 });
  const bh = brodyHeadPoints(ghost);
  guestLookAt(guest, bh.centre.clone().add(V(0, 0.3, 0)), { maxYaw: 0.5 });
  gripFrame(guest, 'L', D, { v: 5.0, k: 1, edge: 0.18 });
  const grip = captureArmPose(guest, 'L');
  const dir = shL.clone().sub(bh.centre).normalize();
  const reachOpts = { curl: REACH_CURL, spread: 0.12, wrist: [-0.15, 0, 0], pole: V(1, 0.4, 0).normalize(), palm: V(0, -1, 0) };
  const chk = mkCam(W, H, bh.centre.clone().add(V(4.6, 0.35, -1.0)), bh.centre.clone().add(V(0, 0.05, -0.75)), 40);
  const rg = reachWithGap(guest, 'L', ghost, { camera: chk, W, H, dir, lift: 0.1, min3D: 0.1, minPx: 55, reach: reachOpts });
  const reach = captureArmPose(guest, 'L');
  return { guest, gp: guestPointsP3(guest), grip, reach, rg, ghostHead: bh.centre.clone(), shL };
}

// ---------------------------------------------------------------------------------------- checks
export function obbGapFigures(a, b, { skipA = () => false, skipB = () => false } = {}) {
  const A = meshObbs(a, (o) => !skipA(o) && o.name !== 'FACE'), B = meshObbs(b, (o) => !skipB(o) && o.name !== 'FACE');
  return minGap(A, B);
}
export function obbGapList(a, list) { return minGap(meshObbs(a, (o) => o.name !== 'FACE'), list); }
const _ray = new THREE.Raycaster();
export function seen(camera, roots, p, isTarget) {
  const o = camera.position.clone(), d = p.clone().sub(o); const dist = d.length(); d.normalize();
  _ray.set(o, d); _ray.near = 0.05; _ray.far = dist + 0.2;
  const hit = _ray.intersectObjects(roots, true).find((h) => h.object.isMesh && vis(h.object) && h.object.name !== 'FACE' && !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5));
  if (!hit) return { ok: true, by: null };
  return { ok: isTarget(hit.object) || hit.distance > dist - 0.06, by: hit.object.name || (hit.object.parent && hit.object.parent.name) || '?', d: +(dist - hit.distance).toFixed(2) };
}
const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
export const under = (obj, root) => { for (let q = obj; q; q = q.parent) if (q === root) return true; return false; };
export function px(camera, W, H, pts) {
  camera.updateMatrixWorld(true);
  const out = {};
  for (const [k, v] of Object.entries(pts)) {
    if (!v) continue;
    const p = v.clone().project(camera);
    out[k] = [Math.round((p.x + 1) / 2 * 1080), Math.round((1 - p.y) / 2 * 1920)];
  }
  return out;
}
// the layout zones (VIDEO_RULES F1, F6, C5) at 1080 x 1920
export const ZONES = { caption: [1150, 1270], card: [715, 1275], top: 330 };
export function layoutFlags(pxs, keys, { card = false } = {}) {
  const bad = [];
  for (const k of keys) {
    const p = pxs[k]; if (!p) continue;
    if (p[1] >= ZONES.caption[0] - 10 && p[1] <= ZONES.caption[1] + 10) bad.push(`${k} in the caption band (${p[1]})`);
    if (card && p[1] >= ZONES.card[0] && p[1] <= ZONES.card[1]) bad.push(`${k} under the end card (${p[1]})`);
    if (p[0] < 60 || p[0] > 960) bad.push(`${k} near the side UI (${p[0]})`);
  }
  return bad;
}

// ---------------------------------------------------------------------------------------- poses
export const chairTop = (pos) => V(pos.x, CHAIR.seatY, pos.z);
// Brody standing on a block (feet on top at height y0): the whole figure lifted.
export function liftFig(fig, y0) { fig.position.y += y0; fig.updateMatrixWorld(true); return fig; }
// The couch seat sit: legs straight out over the front edge (toy sit), the hips on the cushion. pos: the hips (world x,
// z); yaw: facing (0 = +z; the couch faces -z, so Math.PI); lean: the torso back (+) about the hips.
export function sitOnCouch(fig, { x, z, yaw = Math.PI, lean = 0.12 } = {}) {
  sitOnFloor(fig, { lean });
  fig.rotation.set(0, yaw, 0); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true);
  const r = fig.userData.rig;
  const hip = r.legL.getWorldPosition(V(0, 0, 0)).add(r.legR.getWorldPosition(V(0, 0, 0))).multiplyScalar(0.5);
  const legHalf = 0.5 * fig.scale.y;
  fig.position.set(x - hip.x, COUCH.seatTopY + legHalf - hip.y + 0.01, z - hip.z);
  fig.updateMatrixWorld(true);
  return fig;
}
// Milo's asleep decal: his face with the eye ovals closed (flat lines), brows relaxed, mouth kept.
export function CLOSED_EYES_MILO(g, w, h) {
  const cy = h * 0.49;
  g.strokeStyle = '#111'; g.lineCap = 'round'; g.lineWidth = h * 0.042;
  for (const s of [-1, 1]) {
    const x = w / 2 + s * w * 0.085, r = w * 0.04;
    g.beginPath(); g.arc(x, cy - r * 0.55, r, 0.16 * Math.PI, 0.84 * Math.PI); g.stroke();
    g.lineWidth = h * 0.028; g.beginPath(); g.moveTo(x - w * 0.04, cy - h * 0.2); g.lineTo(x + w * 0.04, cy - h * 0.2); g.stroke(); g.lineWidth = h * 0.042;
  }
  g.lineWidth = h * 0.03; g.beginPath(); g.moveTo(w / 2 - w * 0.035, h * 0.74); g.lineTo(w / 2 + w * 0.035, h * 0.74); g.stroke();
}
// Milo's exhausted decal (B14's drop): half-lidded heavy eyes, flat mouth (the FACE_VARIANTS deadpan look, drawn here).
export function TIRED_MILO(g, w, h) {
  const cy = h * 0.48;
  for (const s of [-1, 1]) {
    const x = w / 2 + s * w * 0.085;
    g.fillStyle = '#111'; g.beginPath(); g.ellipse(x, cy, w * 0.03, h * 0.07, 0, 0, Math.PI); g.closePath(); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = h * 0.032; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w * 0.042, cy); g.lineTo(x + w * 0.042, cy); g.stroke();
  }
  g.lineWidth = h * 0.03; g.beginPath(); g.moveTo(w / 2 - w * 0.035, h * 0.75); g.lineTo(w / 2 + w * 0.035, h * 0.75); g.stroke();
}
// ---------------------------------------------------------------------------------------- figure posing
// A bow from the hips (b rad, + forward) with the legs kept vertical: the body tips about the feet, the legs swing back
// by the same angle (their pivots are the hips), so the hips move forward and the feet stay flat under them.
export function bow(fig, b) {
  const r = fig.userData.rig;
  r.body.rotation.x = b; r.legL.rotation.x = -b; r.legR.rotation.x = -b;
  fig.updateMatrixWorld(true); return fig;
}
// the feet's base: the lowest point of the legs (with the feet), at the legs' xz centre
export function feetBase(fig) {
  const r = fig.userData.rig; fig.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(r.legL).union(new THREE.Box3().setFromObject(r.legR));
  return V((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2);
}
// Turn the head (yaw then pitch, in the body's frame) so its face (+z) points along the world direction n.
export function faceDir(fig, n, { roll = 0 } = {}) {
  const r = fig.userData.rig; fig.updateMatrixWorld(true);
  const q = r.body.getWorldQuaternion(new THREE.Quaternion()).invert();
  const l = n.clone().normalize().applyQuaternion(q);
  const yaw = Math.atan2(l.x, l.z), pitch = -Math.atan2(l.y, Math.hypot(l.x, l.z));
  r.head.rotation.set(pitch, yaw, roll, 'YXZ'); fig.updateMatrixWorld(true);
  return { yaw, pitch };
}
// a point on the face (head-local; default the eye line's centre on the face's surface)
export const facePt = (fig, x = 0, y = 0.05, z = 0.62) => fig.userData.rig.head.localToWorld(V(x, y, z));
export const isRib = (o) => o.geometry && o.geometry.type === 'BoxGeometry' && Math.abs(o.geometry.parameters.width - 0.03) < 0.005 && Math.abs(o.geometry.parameters.height - 0.34) < 0.01;
export const headOf = (fig) => fig.userData.rig.head;
// ---------------------------------------------------------------------------------------- S11: the lean to the lens
// Brody on the kitchen chair, bowed from the hips, his face craned to the monster's peephole: one eye `dist` out from the
// brass along d (the lens axis tipped a rad toward +x and e rad up), his face turned phi toward the camera (about world
// up), the pinned eye at head-local x ex. The bow is solved so his feet stand on the seat (CHAIR.seatY); the chair goes
// under his feet. Returns the chair position, the pose numbers and the real head gap (Brody's head + beanie as a capped
// cylinder against its head cylinder and the brass flange).
export function realHeadGap(brody, guest) {
  const br = brody.userData.rig, gr = guest.userData.rig, HD = GUEST_HERO.head;
  const gs = gr.head.getWorldScale(V(0, 0, 0)).x, phs = gr.peephole.getWorldScale(V(0, 0, 0)).x;
  let min = 1e9, where = '';
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; for (let j = 0; j <= 10; j++) {
    const p = br.head.localToWorld(V(Math.sin(a) * 0.7, -0.575 + 1.53 * j / 10, Math.cos(a) * 0.7));
    const l = gr.head.worldToLocal(p.clone()); const rad = Math.hypot(l.x, l.z) - HD.r, dy = l.y > HD.h ? l.y - HD.h : l.y < 0 ? -l.y : 0;
    const d = (rad > 0 ? Math.hypot(rad, dy) : dy > 0 ? dy : Math.max(rad, -Math.min(HD.h - l.y, l.y))) * gs;
    if (d < min) { min = d; where = 'head'; }
    const q = gr.peephole.worldToLocal(p.clone()); const rr = Math.hypot(q.x, q.y) - 0.2, dz = q.z > 0.036 ? q.z - 0.036 : q.z < -0.03 ? -0.03 - q.z : 0;
    const dp = (rr > 0 ? Math.hypot(rr, dz) : dz) * phs; if (dp < min) { min = dp; where = 'brass'; }
  } }
  return { min, where };
}
export function leanToLens(brody, guest, { psi, a = 0, e = 0.2, dist = 0.42, phi = 0, ex = 0, cam = null, seatY = CHAIR.seatY } = {}) {
  const br = brody.userData.rig, gp = guestPointsP3(guest);
  const peep = gp.peephole, L = gp.lensDir;
  const side = new THREE.Vector3().crossVectors(V(0, 1, 0), L).normalize(), upP = new THREE.Vector3().crossVectors(L, side).normalize();
  const d = L.clone().addScaledVector(side, Math.tan(a)).addScaledVector(upP, Math.tan(e)).normalize();
  const E = peep.clone().addScaledVector(d, dist);
  const nd = d.clone().negate();
  let nf = nd;
  if (cam && phi) { const toCam = cam.clone().sub(E).setY(0).normalize(); const sg = Math.sign(nd.clone().cross(toCam).y) || 1; nf = nd.clone().applyAxisAngle(V(0, 1, 0), sg * phi); }
  const f = (bb) => { brody.position.set(0, 0, 0); brody.rotation.set(0, psi, 0); bow(brody, bb); faceDir(brody, nf); return E.y - (facePt(brody, ex).y - feetBase(brody).y); };
  let lo = -0.2, hi = 1.3; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (f(m) < seatY) lo = m; else hi = m; }
  const b = (lo + hi) / 2; f(b);
  brody.position.copy(E.clone().sub(facePt(brody, ex))); brody.updateMatrixWorld(true);
  const fb = feetBase(brody);
  return { bow: b, feet: fb, chairPos: V(fb.x, 0, fb.z), eye: E, d, faceN: nf, peep, lensDir: L };
}
// Hide the set's meshes that lie wholly inside a world box (an off-camera cheat for a lens placed inside furniture).
export function hideInside(root, min, max, { pad = 0.05 } = {}) {
  const B = new THREE.Box3(min.clone().subScalar(pad), max.clone().addScalar(pad)); let n = 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (!o.isMesh || !o.visible) return; const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty() && B.containsBox(b)) { o.visible = false; n++; } });
  return n;
}
export const UPPER_CABINETS = [V(-12.2, 6.0, -0.6), V(-10.5, 8.7, 5.6)];
// Pick each arm's pose from a list of natural ones (first that clears the monster by `min`; else the clearest).
export const ARM_CHOICES = [[0.75, 0.12], [0.5, 0.25], [0.3, 0.45], [0, 0.6], [-0.4, 0.3], [-0.7, 0.1], [0.9, 0.35], [-1.0, 0.5], [-1.4, 0.2]];
export function clearArms(fig, obbs, { min = 0.25, choices = ARM_CHOICES } = {}) {
  const r = fig.userData.rig, out = {};
  for (const k of ['armL', 'armR']) { const sg = k === 'armL' ? -1 : 1; let pick = null;
    for (const [x, z] of choices) { r[k].rotation.set(x, 0, sg * z); fig.updateMatrixWorld(true); const g = minGap(meshObbs(r[k]), obbs).gap; if (g >= min) { pick = { x, z: sg * z, g }; break; } if (!pick || g > pick.g) pick = { x, z: sg * z, g, short: true }; }
    r[k].rotation.set(pick.x, 0, pick.z); out[k] = { ...pick, g: +pick.g.toFixed(3) }; }
  fig.updateMatrixWorld(true);
  return out;
}
export { FACES };

// ---------------------------------------------------------------------------------------- S13-S19: the fallen chair
// The kitchen chair after B12, as S13-S19 show it: kicked away as Brody toppled back off it, it lies on its front along
// the kitchen side (FALLEN_CHAIR, the default below). ep03-set.js's 'tipped' state puts it at S11's chair + (1, 0, 2.5),
// which is the floor Brody falls onto, so these stills override it here (flagged in the report). Any pos/psi/push can
// still be passed.
export const S11_CHAIR = V(-5.74, 0, 3.9);
export const S11_PSI = -2.618;
// Where the kitchen chair ends up after Brody's fall (S13 onward): kicked away on its front along the kitchen side,
// clear of where he lands. ep03-set.js 'tipped' puts it where he lands, so S13-S19 place it with fallenChair instead.
export const FALLEN_CHAIR = { pos: V(-9.7, 0, 7.4), psi: 0, push: 0 };
export function fallenChair(apt, { pos = FALLEN_CHAIR.pos, psi = FALLEN_CHAIR.psi, push = FALLEN_CHAIR.push } = {}) {
  const ch = apt.userData.chair; ch.visible = true;
  const fwd = V(Math.sin(psi), 0, Math.cos(psi));
  ch.rotation.order = 'YXZ'; ch.rotation.set(Math.PI / 2, psi, 0); ch.position.set(0, 0, 0); ch.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(ch);
  const want = pos.clone().addScaledVector(fwd, push);
  const c = b.getCenter(V(0, 0, 0));
  // the seat's old centre goes `push` forward of where it stood; the whole chair rests on the floor
  ch.position.set(want.x - c.x + fwd.x * (b.max.z - b.min.z) * 0, -b.min.y, want.z - c.z); ch.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(ch);
  return { box: [b2.min.toArray().map((x) => +x.toFixed(2)), b2.max.toArray().map((x) => +x.toFixed(2))] };
}
