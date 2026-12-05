// Part 3 look test: shared set + pose helpers for the Late Guest reveal frames (LOOK-*.js). Local three.js renders,
// not AI output. ADDITIVE: builds on the Part 2 v2 apartment (lib/ep02v2-set.js via lib/ep02v2-s0813.js setV2) and
// changes it only inside the scene that calls these (scene-local cheats); no shared module is edited.
//
//  openBedroom(apt, { open, win })   Milo's bedroom door OPEN: the front-wall segment rebuilt with a 3.0 x 7.25 opening,
//                                    the leaf hinged at its hinge edge (x -8.1) and swung into the bedroom (open: rad,
//                                    + = into the room), the closed block behind it replaced by a dark furnished
//                                    bedroom (bed, dresser, desk, rug, ball) with a window on its outer wall (x -12)
//                                    whose pane glows per `win`: 'night' | 'predawn' (faint cold) | 'dawn' (gray-gold).
//                                    Returns { hinge, opening, window: { pane, pos } }.
//  bowGuest(guest, { pos, yaw, hips, head, legs })  the hero Guest (makeGuestHero) placed and bowed: hips = the upper
//                                    body's pitch (rad), head = the head's pitch relative to the WORLD (0 = level, + =
//                                    chin down), legs = splay (rad each, lowers the hips). Returns world points
//                                    { head, peephole, shoulderR, shoulderL, hips, top }.
//  reachTo(guest, side, target, { twist, wrist, curl })  aim an arm so the middle fingertip lands on `target`
//                                    (iterated: the arm, then the hand and fingers ride along). Returns the fingertip.
//  dawnWindowLight(scene, ...)       the low gray-gold sun through the living-room window's blinds (one key).
//  bedroomWindowLight(scene, mode)   the bedroom window's faint light (a rim from behind / the side).
// COORDINATES: Milo's bedroom door centre (-6.6, 0, -3.88), opening x -8.1..-5.1, y 0..7.25, the wall z -4.35..-4.0.
//   The bedroom: x -12..-3.95, z -14..-4.35 (walls 9.5). Living-room window: x -12, (y 5.2, z 6.4).
import * as THREE from 'three';
import { C, plastic, matte, rbox, woodTexture, shadowed, emissive } from '../../lib/materials.js';
import { blindsTexture } from '../../lib/helpers-g4.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { aimLimb } from '../../lib/helpers-g4.js';
import { curlGuestFingers, guestFingertip, GUEST_HERO } from '../../lib/figures.js';

RectAreaLightUniformsLib.init();
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const DOOR = { x: -6.6, z: -3.88, x0: -8.1, x1: -5.1, top: 7.25, wallZ0: -4.35, wallZ1: -4.0 };
export const ROOM = { x0: -12, x1: -3.95, z0: -14, z1: -4.35, H: 9.5 };
export const BED_WINDOW = { x: -12, y: 5.4, z: -11.4, w: 3.4, h: 3.4 };
export const LR_WINDOW = { x: -12, y: 5.2, z: 6.4 };

const isBox = (o, w, h, d, tol = 0.02) => o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' &&
  Math.abs(o.geometry.parameters.width - w) < tol && Math.abs(o.geometry.parameters.height - h) < tol && Math.abs(o.geometry.parameters.depth - d) < tol;

export function openBedroom(apt, { open = 1.75, win = 'predawn' } = {}) {
  const H = ROOM.H;
  // ---- the front-wall segment (x -12..-3.6 at z -4) -> three pieces around the opening
  const wall = apt.children.find((o) => isBox(o, 8.4, H, 0.35) && Math.abs(o.position.x + 7.8) < 0.05 && Math.abs(o.position.z + 4.175) < 0.05);
  if (!wall) throw new Error('openBedroom: front wall segment not found');
  const wm = wall.material; wall.visible = false;
  const piece = (x0, x1, y0, y1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.35), wm); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -4.175); m.castShadow = m.receiveShadow = true; apt.add(m); return m; };
  piece(-12, DOOR.x0, 0, H); piece(DOOR.x1, -3.6, 0, H); piece(DOOR.x0, DOOR.x1, DOOR.top, H);
  // the opening's jamb faces (the wall's raw cut, in the door-frame trim colour) and a threshold
  const trim = plastic(C.frame, { roughness: 0.5 });
  for (const x of [DOOR.x0 + 0.03, DOOR.x1 - 0.03]) { const j = rbox(0.06, DOOR.top, 0.36, trim, 0.02); j.position.set(x, DOOR.top / 2, -4.175); apt.add(j); }
  const head = rbox(3.0, 0.06, 0.36, trim, 0.02); head.position.set(DOOR.x, DOOR.top - 0.03, -4.175); apt.add(head);
  const sill = rbox(3.0, 0.04, 0.4, plastic(0x6e4a2c, { roughness: 0.5 }), 0.015); sill.position.set(DOOR.x, 0.02, -4.175); apt.add(sill);
  // ---- dressing that was buried inside the shut slab (the living-room picture at (-6.0, 6.2, -3.92)) would float in
  //      the opening: hide anything (other than the door itself) whose centre lies in the opening's volume
  apt.traverse((o) => {
    if (o === apt || !o.parent || o.name.startsWith('BEDROOM_DOOR')) return;
    let q = o; while (q && q !== apt) { if (q.name && q.name.startsWith('BEDROOM_DOOR')) return; q = q.parent; }
    const p = o.getWorldPosition(V(0, 0, 0));
    if ((o.isMesh || o.isGroup) && p.x > DOOR.x0 + 0.05 && p.x < DOOR.x1 - 0.05 && p.y > 0.3 && p.y < DOOR.top - 0.05 && p.z > -4.4 && p.z < -3.6 && o.parent === apt) o.visible = false;
  });
  apt.traverse((o) => { if (o.parent && o.parent !== apt && o.parent.parent === apt && !o.parent.name.startsWith('BEDROOM_DOOR')) {
    const p = o.getWorldPosition(V(0, 0, 0));
    if (p.x > DOOR.x0 + 0.05 && p.x < DOOR.x1 - 0.05 && p.y > 0.3 && p.y < DOOR.top - 0.05 && p.z > -4.4 && p.z < -3.6) o.visible = false; } });
  // ---- the closed block over Milo's bedroom (and its roof) goes; a furnished dark bedroom goes in
  for (const o of [...apt.children]) {
    if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && Math.abs(o.position.x + 8.15) < 0.06 && Math.abs(o.position.z + 9.35) < 0.06) o.visible = false;
  }
  const room = new THREE.Group(); room.name = 'MILO_BEDROOM'; apt.add(room);
  const R = ROOM;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), new THREE.MeshStandardMaterial({ map: woodTexture(4, 5), roughness: 0.5 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set((R.x0 + R.x1) / 2, 0.001, (R.z0 + R.z1) / 2); fl.receiveShadow = true; room.add(fl);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), matte(0x4a4844, 0.95)); ceil.rotation.x = Math.PI / 2; ceil.position.set((R.x0 + R.x1) / 2, H, (R.z0 + R.z1) / 2); room.add(ceil);
  const wallMat = matte(0xd9d3c8, 0.92);
  const box = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, H, z1 - z0), wallMat); m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); m.receiveShadow = m.castShadow = true; room.add(m); return m; };
  // outer wall (x -12) with a window hole, back wall (z -14); the hall wall's outer face (x -3.95) and the front wall's
  // back face (z -4.35) already exist
  const W = BED_WINDOW;
  box(R.x0 - 0.35, R.x0, R.z0, W.z - W.w / 2); box(R.x0 - 0.35, R.x0, W.z + W.w / 2, R.z1);
  { const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, W.y - W.h / 2, W.w), wallMat); b.position.set(R.x0 - 0.175, (W.y - W.h / 2) / 2, W.z); b.receiveShadow = true; room.add(b);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.35, H - (W.y + W.h / 2), W.w), wallMat); t.position.set(R.x0 - 0.175, (H + W.y + W.h / 2) / 2, W.z); t.receiveShadow = true; room.add(t); }
  box(R.x0 - 0.35, R.x1, R.z0 - 0.35, R.z0);
  const bb = plastic(0xf6f3ec, { roughness: 0.5, clearcoat: 0.2 });
  for (const [x, z, w, d] of [[R.x0 + 0.05, (R.z0 + R.z1) / 2, 0.1, R.z1 - R.z0], [(R.x0 + R.x1) / 2, R.z0 + 0.05, R.x1 - R.x0, 0.1], [R.x1 - 0.05, (R.z0 + R.z1) / 2, 0.1, R.z1 - R.z0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), bb); b.position.set(x, 0.2, z); room.add(b);
  }
  // the window: pane (emissive per mode), frame, half-closed blinds, curtains
  const paneCol = { night: [0x0d1118, 0], predawn: [0x3a4a6a, 0.55], dawn: [0xd9c4a0, 1.6] }[win] || [0x0d1118, 0];
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(W.w, W.h), emissive(paneCol[0], paneCol[1])); pane.rotation.y = Math.PI / 2; pane.position.set(R.x0 - 0.3, W.y, W.z); room.add(pane);
  const wf = plastic(C.frame, { roughness: 0.5 });
  for (const [dy, dz, h, d] of [[W.h / 2, 0, 0.2, W.w + 0.4], [-W.h / 2, 0, 0.3, W.w + 0.6], [0, W.w / 2, W.h, 0.2], [0, -W.w / 2, W.h, 0.2]]) { const f = rbox(0.4, h, d, wf, 0.03); f.position.set(R.x0 - 0.1, W.y + dy, W.z + dz); room.add(f); }
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, W.w), matte(0xe8ebee)); s.position.set(R.x0 + 0.08, W.y - W.h / 2 + 0.2 + i * 0.27, W.z); s.rotation.z = 0.5; s.castShadow = true; room.add(s); }
  for (const s of [-1, 1]) { const cu = rbox(0.25, 5.6, 1.0, plastic(0x4b5a48, { roughness: 0.9, clearcoat: 0 }), 0.12); cu.position.set(R.x0 + 0.3, 4.6, W.z + s * (W.w / 2 + 0.6)); room.add(cu); }
  // furniture (as set.js sideRooms' Milo's bedroom, simplified)
  const wood = plastic(0x6e4a2c, { roughness: 0.55, clearcoat: 0.2 });
  const bed = new THREE.Group(); room.add(bed);
  { const len = 6.0; const fr = rbox(3.4, 1.0, len, wood, 0.06); fr.position.y = 0.5; bed.add(fr);
    const mt = rbox(3.2, 0.6, len - 0.2, plastic(0xf1efe9, { roughness: 0.8 }), 0.12); mt.position.y = 1.3; bed.add(mt);
    const bl = rbox(3.35, 0.3, len * 0.62, plastic(0x2f3b55, { roughness: 0.85, clearcoat: 0.05 }), 0.1); bl.position.set(0, 1.62, len * 0.17); bed.add(bl);
    const pl = rbox(2.3, 0.45, 1.0, plastic(0xffffff, { roughness: 0.8 }), 0.18); pl.position.set(0, 1.85, -len / 2 + 0.9); bed.add(pl);
    const hb = rbox(3.4, 2.8, 0.25, wood, 0.06); hb.position.set(0, 1.4, -len / 2 - 0.05); bed.add(hb); }
  bed.position.set(R.x0 + 2.0, 0, R.z0 + 3.4);
  const dresser = rbox(3.0, 3.0, 1.4, wood, 0.06); dresser.position.set(-7.2, 1.5, R.z0 + 0.75); room.add(dresser);
  const DZ = -6.3; // the desk on the hall-side wall near the door (clear of a figure standing mid-room)
  const desk = rbox(1.9, 0.2, 3.0, wood, 0.04); desk.position.set(R.x1 - 1.0, 3.0, DZ); room.add(desk);
  for (const dz of [-1.35, 1.35]) { const lg = rbox(1.7, 2.9, 0.15, wood, 0.03); lg.position.set(R.x1 - 1.0, 1.45, DZ + dz); room.add(lg); }
  const mon = rbox(0.2, 1.4, 2.1, plastic(0x111114, { roughness: 0.2, clearcoat: 1 }), 0.04); mon.position.set(R.x1 - 0.45, 4.0, DZ); room.add(mon);
  const rug = rbox(4.2, 0.04, 3.0, matte(0x5d6b5a, 0.95), 0.02); rug.position.set(-7.4, 0.03, -8.2); room.add(rug);
  const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), plastic(0xd8572a))); ball.position.set(-10.6, 0.45, -5.6); room.add(ball);
  room.traverse((o) => { if (o.isMesh && o !== fl && o !== ceil && o !== pane) { o.castShadow = true; o.receiveShadow = true; } });
  // ---- the leaf on a hinge at its hinge edge, swung into the bedroom
  const d1 = apt.getObjectByName('BEDROOM_DOOR_MILO');
  const leaf = d1.getObjectByName('BEDROOM_DOOR_LEAF');
  const hinge = new THREE.Group(); hinge.name = 'BEDROOM_DOOR_HINGE'; hinge.position.set(-1.5, 0, -0.06); d1.add(hinge);
  hinge.add(leaf); leaf.position.set(1.5, 0, 0.06);
  hinge.rotation.y = open;
  apt.updateMatrixWorld(true);
  return { hinge, leaf, room, window: { pane, pos: V(R.x0, W.y, W.z) } };
}

// ---------------------------------------------------------------------------------------------- the Guest
export function bowGuest(guest, { pos = V(-6.6, 0, -8), yaw = 0, hips = 0.2, head = 0.25, legs = 0, armsHang = true } = {}) {
  const r = guest.userData.rig;
  guest.position.copy(pos); guest.rotation.set(0, yaw, 0);
  r.body.rotation.set(hips, 0, 0);
  r.head.rotation.set(head - hips, 0, 0); // relative to the body: world pitch = head
  if (legs) { r.legR.rotation.z = -legs; r.legL.rotation.z = legs; guest.position.y = pos.y - GUEST_HERO.hipY * (1 - Math.cos(legs)); }
  if (armsHang) { r.armR.rotation.set(-hips, -Math.PI / 2, 0.05); r.armL.rotation.set(-hips, Math.PI / 2, -0.05); }
  guest.updateMatrixWorld(true);
  return guestPoints(guest);
}
export function guestPoints(guest) {
  const r = guest.userData.rig; guest.updateMatrixWorld(true);
  const w = (o, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(o.matrixWorld);
  const HD = GUEST_HERO.head;
  return {
    head: w(r.head, 0, HD.h / 2, 0), top: w(r.head, 0, HD.h, 0), peephole: r.peephole.getWorldPosition(V(0, 0, 0)),
    shoulderR: r.armR.getWorldPosition(V(0, 0, 0)), shoulderL: r.armL.getWorldPosition(V(0, 0, 0)), hips: r.body.getWorldPosition(V(0, 0, 0)),
    backTop: w(r.body, 0, GUEST_HERO.torso.h, -0.44),
  };
}
// Aim an arm (side 'R' | 'L') so the middle fingertip lands on target. The hand and fingers keep their own pose
// (set curl / wrist first, or pass them). twist rolls the arm about its own axis.
export function reachTo(guest, side, target, { twist = 0, wrist = null, curl = null, iters = 6 } = {}) {
  const r = guest.userData.rig;
  const arm = side === 'R' ? r.armR : r.armL, wr = side === 'R' ? r.wristR : r.wristL;
  if (curl !== null) curlGuestFingers(guest, side, curl);
  if (wrist) wr.rotation.set(...wrist);
  let aim = target.clone();
  for (let i = 0; i < iters; i++) {
    aimLimb(arm, aim, twist); guest.updateMatrixWorld(true);
    const tip = guestFingertip(guest, side, 1);
    aim.add(target.clone().sub(tip));
  }
  aimLimb(arm, aim, twist); guest.updateMatrixWorld(true);
  return guestFingertip(guest, side, 1);
}

// ---------------------------------------------------------------------------------------------- light
// The low sun at 6:00 through the living-room window's half-closed blinds: a gray-gold spot with a slatted cookie,
// aimed at `at`. The window pane glows the same colour. Returns { spot, pane }.
export function dawnWindowLight(scene, apt, { at = V(-6.6, 5, -3.5), from = null, color = 0xe9cf9e, intensity = 260, angle = 0.36, penumbra = 0.55, slats = 9, duty = 0.55, paneK = 1.4 } = {}) {
  const pane = apt.children.find((o) => o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.x - (LR_WINDOW.x + 0.02)) < 0.02 && Math.abs(o.position.z - LR_WINDOW.z) < 0.02);
  if (pane) { pane.material = pane.material.clone(); pane.material.emissive = new THREE.Color(0xd9c49c); pane.material.emissiveIntensity = paneK; pane.material.color.setHex(0x000000); }
  const spot = new THREE.SpotLight(color, intensity, 0, angle, penumbra, 1.2);
  spot.position.copy(from || V(LR_WINDOW.x + 0.35, LR_WINDOW.y + 1.2, LR_WINDOW.z + 0.3)); // just inside the glass (the wall behind the pane is solid)
  spot.target.position.copy(at);
  spot.map = blindsTexture({ slats, duty, soft: 0.28, frame: 0.06 });
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02;
  scene.add(spot, spot.target);
  return { spot, pane };
}
// The bedroom window's light: 'predawn' a faint cold glow (a rim on whatever stands in the room), 'dawn' gray-gold.
export function bedroomWindowLight(scene, mode = 'predawn', { at = V(-6.6, 6, -7.5), intensity = null } = {}) {
  const col = mode === 'dawn' ? 0xd8c4a2 : 0x7f9cd6;
  const I = intensity ?? (mode === 'dawn' ? 30 : 14);
  const rect = new THREE.RectAreaLight(col, I, BED_WINDOW.w * 0.9, BED_WINDOW.h * 0.9);
  rect.position.set(ROOM.x0 + 0.15, BED_WINDOW.y, BED_WINDOW.z); rect.lookAt(at);
  scene.add(rect);
  return rect;
}

// Debug: a straight-down view of the blocking (the near plane clips the ceiling and roofs), flat bright light.
// Use as `if (params.top) return debugTop(scene, W, H, params.top)` with top = [cx, cz, halfHeight].
export function debugTop(scene, W, H, [cx = -6, cz = -5, half = 9] = []) {
  const cam = new THREE.OrthographicCamera(-half * W / H, half * W / H, half, -half, 20.3, 60);
  cam.position.set(cx, 30, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); cam.updateProjectionMatrix();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 2.5));
  scene.fog = null;
  return { scene, camera: cam, post: { grain: 0, vignette: 0 }, exposure: 1.0 };
}
