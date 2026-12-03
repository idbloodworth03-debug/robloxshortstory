// Part 2 helpers for the barricade-couch shots S11-S17 (B17-B29: the closet SHUT behind the boys, the flashlight OFF,
// the phone SCREEN glow from below is the key). New file, additive only: it imports helpers-g4.js / anim-g4.js /
// figures.js / materials.js / ep02-set.js read-only and changes nothing they build, so Part 1 renders identically.
//
// SEATING (verified with vertex hit tests against the barricade couch, see S14's report): a seated toy figure is as
// wide as its arms (Milo 4.0, Brody 1.1 x 4.0 = 4.4), so two of them side by side need ~4.2 between their centres; the
// couch's seat is 6.3 long between its arms. EP02 phase A's BARRICADE.seats (1.45 apart) would put the boys inside
// each other, so this group seats them shoulder to shoulder with their OUTER arms on the armrests:
//   SEAT.milo  = torso centre (1.95, -6.1), the living-room end (as in S10, where Milo held the knob end)
//   SEAT.brody = torso centre (1.78, -10.33), the front-door end
// Both face -x (the hallway's left wall, the coat hooks), their backs on the back cushion / the throw; the shut closet
// (z -10.1..-7.1) fills the space between and behind their heads. Screen direction from the living room or the
// coat-hook wall: Brody screen LEFT (front-door side), Milo screen RIGHT.
//  - barricadeSet(renderer, beat, opts): the scene + Part 1's night base (B6) + the Part 2 apartment in that beat's
//    state (closet shut, the dark void behind the slats, couch barricade, throw per beat, strip by the couch leg).
//  - seat(fig, opts): sitOnFloor() lifted onto the cushion (legs straight out, toy style), facing -x (+ yaw).
//  - phoneInHands(fig, phone, opts): the phone cupped in both block hands in front of the chest (body-local), screen
//    toward `screenTo` (his face by default); returns the hand targets.
//  - restOn(arm, target, obstacle): aim a rigid arm so its block hand rests ON a surface (armrest, thigh).
//  - screenKey(scene, phone, faces, opts): the phone screen as the ONE key (B6): rect light on the glass, a small
//    point, and a cold face-key spot per face, riding the phone; update() after moving the phone.
//  - coldNight(scene, opts): the cold #5a6c9e night fill (area light) + a cold #8aa8e8 rim, both weaker than the key.
//  - tellGlint(scene, pos, opts): the B23 brass TELL between two slats (non-billboard, faces -x like Part 1 S16's).
//  - hideLeftWall(apt): B5 cheat for lenses behind the coat-hook wall (S14, S15, S16).
//  - upperPivot(fig): lean a seated figure's upper body about the hips (S15).
//  - handPhone(scene, opts): the phone in Milo's right block hand for the inserts (S13, S17).
//  - BLANKET_FLOOR: where the throw lies from B26 on (S14, S16).
//  - headWorld / facePoint, and debug hit tests (hits, partHits, vertDepth).
import * as THREE from 'three';
import { makeApartment2, BARRICADE, CLOSET } from './ep02-set.js';
import { nightBase, nightEnv, metalEnv, darkenCeiling, floors, sitOnFloor, aimLimb, handPos, blankPhone, slatGapY } from './helpers-g4.js';
import { glint } from './anim-g4.js';
import { makeForearm } from './helpers-g1.js';
import { plastic, rbox } from './materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const SEAT = { milo: { x: 1.95, z: -6.1 }, brody: { x: 1.78, z: -10.33 }, top: BARRICADE.seatTopY };
// B26+: where the throw lies on the floor in this group's shots (in front of the couch, Brody's half: S14's two-shot
// shows it lower left, below the caption band; passed to makeApartment2 as extra.blanketFloor)
export const BLANKET_FLOOR = { x: -0.2, z: -9.2, rotY: 0.45 };

// throwTop: in the 'back' state (B16 end - B25) the throw is draped over the couch back AND pushed up the slats to this
// height (world y), its top edge tucked into a louver gap, so it reads as a gray band against the slats above the
// seated boys' shoulders (their shoulder line hides everything below y ~5.1 on the slats from the two-shot lens). The
// B26 rewatch plant needs that band to be seen there and then gone. 0 = ep02-set's own 'back' throw (top y 4.45).
export function barricadeSet(renderer, beat, { fog = 0.012, hemi = 0.18, env = 0.13, sky = 0x1d2d52, ground = 0x0a0705, extra = {}, throwTop = THROW_TOP } = {}) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky, ground, hemi, fog: fog || 0.0001 });
  if (!fog) scene.fog = null;
  const envTex = nightEnv(renderer, scene, { intensity: env, warm: 0, cold: 1.0 });
  const apt = makeApartment2(beat, { ceilingLights: false, ...extra });
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.55; }
  if (throwTop && apt.userData.blanket.userData.kind === 'back') raiseThrow(apt, { top: throwTop });
  return { scene, apt, envTex };
}

// ---------------------------------------------------------------- the throw up the slats (B17-B25)
export const THROW_TOP = 5.95;
// A cloth strip swept along a centreline path of [z, y] points (couch-local), `width` along local x (a copy of
// ep02-set's private sweptCloth, so that file stays untouched).
function sweptCloth2(path, width, thick, { steps = 40, n = 90 } = {}) {
  const curve = new THREE.SplineCurve(path.map(([z, y]) => new THREE.Vector2(z, y)));
  const pts = curve.getSpacedPoints(n);
  const a = [], b = [];
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
    const t = new THREE.Vector2().subVectors(p1, p0).normalize(), nn = new THREE.Vector2(-t.y, t.x);
    a.push(pts[i].clone().addScaledVector(nn, thick / 2)); b.push(pts[i].clone().addScaledVector(nn, -thick / 2));
  }
  const shape = new THREE.Shape([...a, ...b.reverse()]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, steps, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.012, bevelSegments: 2, curveSegments: 2 });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2); // shape x -> couch z, shape y -> couch y, extrusion -> couch x
  return geo;
}
// Couch-local group (add to the barricade couch): tucked on the seat at the front, over the back cushion, then flat up
// the shut leaf (couch-local z 1.745 = world x 3.405; the leaf face is x 3.45) to `top`, inside the frame trims
// (2.9 wide, centred on the closet). The top edge is jammed into a louver gap: the two corners a little higher than the
// middle, which sags; soft vertical folds below the tuck. Same gray as Part 1's throw.
export function makeThrowUpSlats({ top = THROW_TOP, width = 2.9 } = {}) {
  const g = new THREE.Group(); g.name = 'THROW_BLANKET'; g.userData.kind = 'back'; g.userData.top = top;
  const mat = plastic(0x8a8f99, { roughness: 0.9, clearcoat: 0 });
  const cx = BARRICADE.pos.z - CLOSET.z; // couch-local x of the closet centre (rotY PI/2: local x = -(world z - BZ))
  const W = width, zs = 1.745;
  const path = [[0.8, 2.6], [0.79, 3.0], [0.8, 3.45], [0.86, 3.75], [1.0, 3.92], [1.22, 3.98], [1.45, 3.97], [1.62, 3.9], [1.72, 3.97], [zs, 4.18], [zs, 4.45]];
  for (let y = 4.85; y < top - 0.05; y += 0.4) path.push([zs, y]);
  path.push([zs, top]);
  const geo = sweptCloth2(path, W, 0.07, { steps: 48, n: 110 });
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = x / (W / 2);
    let dz = 0, dy = 0;
    if (z < 1.0 && y < 3.7) dz -= 0.03 * (0.5 + 0.5 * Math.sin(x * 4.3 + 0.7)) * THREE.MathUtils.smoothstep(3.7 - y, 0, 0.6); // billow toward the seat
    dy -= 0.07 * Math.pow(Math.abs(u), 6) * THREE.MathUtils.smoothstep(4.0 - y, -0.5, 1.2);                                    // ends sag a little at the seat
    const up = THREE.MathUtils.smoothstep(y, 4.2, 4.7);
    if (z > 1.6) dz -= 0.055 * up * Math.pow(0.5 + 0.5 * Math.sin(x * 5.2 + 0.4), 2) * (1 - 0.6 * THREE.MathUtils.smoothstep(y, top - 0.5, top)); // folds off the slats
    if (y > top - 0.6) dy += THREE.MathUtils.smoothstep(y, top - 0.6, top) * (-0.12 * (1 - u * u) + 0.03 * Math.sin(x * 6.1 + 1.3)); // the tucked top edge: middle sags
    p.setXYZ(i, x + cx, y + dy, z + dz);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
  return g;
}
// Swap the apartment's 'back' throw for makeThrowUpSlats (in place: apt.userData.blanket stays the same group object).
export function raiseThrow(apt, opts = {}) {
  const bl = apt.userData.blanket;
  for (const c of [...bl.children]) { bl.remove(c); c.geometry?.dispose?.(); }
  for (const c of [...makeThrowUpSlats(opts).children]) bl.add(c);
  bl.userData.top = opts.top ?? THROW_TOP;
  apt.updateMatrixWorld(true);
  return bl;
}
export function finishMetal(scene, envTex, k = 2.5) { metalEnv(scene, envTex, k); }

// sitOnFloor() (hips over the leg pivots, legs straight out) raised onto the seat cushion. lean > 0 leans BACK,
// lean < 0 slumps forward (sitOnFloor's sign). yaw turns the whole figure from facing -x (positive = toward +z, i.e.
// toward his own left / the living room).
export function seat(fig, { x, z, yaw = 0, lean = 0, legSpread = 0.03, top = SEAT.top } = {}) {
  sitOnFloor(fig, { lean, legSpread });
  fig.position.y += top;
  fig.position.x = x; fig.position.z = z;
  fig.rotation.y = -Math.PI / 2 + yaw;
  fig.updateMatrixWorld(true);
  return fig;
}

// The phone cupped in both block hands in front of the chest (body-local coordinates of the figure's `body` group:
// torso y 2..4, front face z +0.5). `at` = the phone centre (body-local), `hands` = the two hand targets (body-local,
// right hand first: the figure's right is its local -x). The phone's screen (+z) turns toward `screenTo` (world).
export function phoneInHands(fig, phone, { at = [0, 3.55, 1.6], hands = [[-0.3, 3.25, 1.5], [0.3, 3.3, 1.5]], screenTo = null, roll = 0, twist = 0.3 } = {}) {
  const r = fig.userData.rig;
  fig.updateMatrixWorld(true);
  const hR = V(...hands[0]), hL = V(...hands[1]);
  r.body.localToWorld(hR); r.body.localToWorld(hL);
  aimLimb(r.armR, hR, twist); aimLimb(r.armL, hL, -twist);
  const p = V(...at); r.body.localToWorld(p);
  phone.position.copy(p);
  const look = screenTo ? screenTo.clone() : r.head.getWorldPosition(V(0, 0, 0));
  phone.lookAt(look);
  if (roll) phone.rotateZ(roll);
  phone.updateMatrixWorld(true);
  return { hR, hL, p };
}

// Aim a rigid block arm at `target`, then raise the aim until its block hand sits ON `obstacles` (no sinking in).
// Uses world AABBs of the obstacles' meshes near the target, so it is cheap and conservative.
export function restOn(arm, target, obstacles, { iters = 14, twist = 0, debug = false, side = 0.08 } = {}) {
  const tgt = target.clone(), hb = new THREE.Box3(), ob = new THREE.Box3();
  const meshes = []; for (const o of obstacles) o.traverse((m) => { if (m.isMesh && m.visible) meshes.push(m); });
  for (let i = 0; i < iters; i++) {
    aimLimb(arm, tgt, twist); arm.updateMatrixWorld(true);
    const hand = arm.children.filter((c) => c.isMesh).reduce((a, c) => (c.position.y < a.position.y ? c : a)); // the block hand (lowest)
    hb.setFromObject(hand, true);
    let pen = 0;
    let who = null;
    for (const m of meshes) {
      ob.setFromObject(m, true);
      if (!hb.intersectsBox(ob)) continue;
      const ox = Math.min(hb.max.x, ob.max.x) - Math.max(hb.min.x, ob.min.x), oz = Math.min(hb.max.z, ob.max.z) - Math.max(hb.min.z, ob.min.z);
      if (ox < side || oz < side) continue; // only grazing a side face: not resting on it
      if (ob.max.y - hb.min.y > pen) { pen = ob.max.y - hb.min.y; who = m; }
    }
    if (debug) console.error('restOn iter ' + i + ' pen ' + pen.toFixed(3) + ' ' + (who ? (who.name || who.parent?.name || who.geometry.type) + ' ' + JSON.stringify(ob.setFromObject(who, true).min.toArray().map((v) => +v.toFixed(2))) + JSON.stringify(ob.max.toArray().map((v) => +v.toFixed(2))) : '') + ' hand ' + JSON.stringify(hb.min.toArray().map((v) => +v.toFixed(2))) + JSON.stringify(hb.max.toArray().map((v) => +v.toFixed(2))));
    if (pen < 0.01) break;
    tgt.y += pen * 0.8 + 0.005;
  }
  aimLimb(arm, tgt, twist);
  return tgt;
}

// The screen as the one key light. faces: [{ at: Vector3, k: intensity }] (heads). The face keys are narrow cold spots
// that start at the glass and aim at each face (B6: a face-key spot #9fc4ff-#bcd0ff at 14-34 that follows the phone).
export function screenKey(scene, phone, faces = [], { color = 0x9fc4ff, rect = 4, point = 1.4, dist = 4.5, screen = 1.5, angle = 0.5, keyDist = 7, under = 0 } = {}) {
  const r = new THREE.RectAreaLight(color, rect, 0.44 * phone.scale.x, 0.86 * phone.scale.y);
  r.position.set(0, 0, 0.05); r.rotation.set(0, Math.PI, 0); phone.add(r); // rect lights emit along local -z: flip to +z
  const p = new THREE.PointLight(color, point, dist, 2); p.position.set(0, 0, 0.35); phone.add(p);
  if (phone.userData.screen) phone.userData.screen.material.emissiveIntensity = screen;
  const keys = faces.map((f) => { const s = new THREE.SpotLight(0xbcd0ff, f.k ?? 22, keyDist, f.angle ?? angle, 0.9, 2); scene.add(s, s.target); return s; });
  let u = null;
  if (under > 0) { u = new THREE.PointLight(0x9cbcff, under, 2.8, 2); scene.add(u); }
  const sp = V(0, 0, 0);
  function update(list = faces) {
    phone.updateWorldMatrix(true, false);
    phone.localToWorld(sp.set(0, 0, 0.12));
    keys.forEach((s, i) => { s.position.copy(sp); const f = list[i]; if (f) { s.target.position.copy(f.at); s.target.updateMatrixWorld(); } });
    if (u) { u.position.copy(sp); }
  }
  update();
  return { rect: r, point: p, keys, under: u, update, glass: sp };
}

// Cold night fill (never a pure-black void) + a cold rim on hair and shoulders.
export function coldNight(scene, { fill = 1.8, fillPos = V(-3.0, 7.2, -1.0), fillAt = V(1.8, 3.5, -8.4), fillSize = [8, 6], rim = 12, rimPos = V(-1.0, 8.8, -13.2), rimAt = V(1.9, 5.4, -8.2), rimAngle = 0.55 } = {}) {
  const cold = new THREE.RectAreaLight(0x5a6c9e, fill, fillSize[0], fillSize[1]); cold.position.copy(fillPos); cold.lookAt(fillAt); scene.add(cold);
  let r = null;
  if (rim > 0) { r = new THREE.SpotLight(0x8aa8e8, rim, 20, rimAngle, 0.9, 1.5); r.position.copy(rimPos); r.target.position.copy(rimAt); scene.add(r, r.target); }
  return { cold, rim: r };
}

// B23's TELL: one tiny brass glint between two slats (VIDEO_RULES: 6-10 px, exactly 10 frames, never pointed at).
// gap = the slat-gap index (helpers-g4 slatGapY: 0 bottom .. 29 top); z along the closet.
export function tellPos(gap = 28, z = -8.55) { return V(CLOSET.wallX - 0.012, slatGapY(gap), z); }
export function tellGlint(scene, pos, { core = 0.016, strength = 4, halo = 0 } = {}) {
  return glint(scene, pos, { core, halo, strength, haloStrength: 0.6 }); // faces -x (into the hallway)
}

export function headWorld(fig) { return fig.userData.rig.head.getWorldPosition(V(0, 0, 0)); }
// a point on the face (the decal), `fwd` in front of the head centre and `dy` above it, for focus/lights
export function facePoint(fig, fwd = 0.62, dy = 0) {
  const h = fig.userData.rig.head; h.updateWorldMatrix(true, false);
  return V(0, dy, fwd).applyMatrix4(h.matrixWorld);
}
// Debug (a copy of ep02-g0410.js's hits(), kept here so this group never imports another group's helper file):
// each mesh of `a` (its local box corners, or its real vertices with verts) tested against each mesh of `b` in b's local
// frame. Returns [[aPath, bPath, depth, bCentre], ...].
export function hits(a, b, { pad = 0.005, verts = false } = {}) {
  const list = (o) => { const out = []; o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh && m.visible && m.geometry) { m.geometry.computeBoundingBox(); out.push(m); } }); return out; };
  const path = (m) => { const n = []; for (let o = m; o && n.length < 3; o = o.parent) if (o.name) n.push(o.name); return n.join('<') || m.geometry.type; };
  const A = list(a), B = list(b), res = [], inv = new THREE.Matrix4(), c = new THREE.Vector3(), box = new THREE.Box3();
  for (const mb of B) {
    inv.copy(mb.matrixWorld).invert();
    const bb = mb.geometry.boundingBox;
    for (const ma of A) {
      const ab = ma.geometry.boundingBox; box.makeEmpty();
      for (let i = 0; i < 8; i++) { c.set(i & 1 ? ab.max.x : ab.min.x, i & 2 ? ab.max.y : ab.min.y, i & 4 ? ab.max.z : ab.min.z).applyMatrix4(ma.matrixWorld).applyMatrix4(inv); box.expandByPoint(c); }
      if (!box.intersectsBox(bb)) continue;
      if (verts) { // exact-ish: count a's real vertices that sit inside b's local box (shrunk by pad)
        const pos = ma.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, ma.matrixWorld), inner = bb.clone().expandByScalar(-pad);
        let n = 0; for (let i = 0; i < pos.count; i++) { c.fromBufferAttribute(pos, i).applyMatrix4(m); if (inner.containsPoint(c)) n++; }
        if (!n) continue;
      }
      const s = box.clone().intersect(bb).getSize(new THREE.Vector3());
      const d = Math.min(s.x, s.y, s.z);
      if (d > pad) { const wc = bb.getCenter(new THREE.Vector3()).applyMatrix4(mb.matrixWorld); res.push([path(ma), path(mb), +d.toFixed(3), wc.toArray().map((v) => +v.toFixed(2))]); }
    }
  }
  return res;
}

export { V, blankPhone, handPos, aimLimb, BARRICADE, CLOSET };

// Debug: per body part, the deepest vertex-level overlap with each named target ({name: object}). -> ['milo.legR:couch 0.07@[x,y,z]', ...]
export function partHits(name, fig, targets, { min = 0.02 } = {}) {
  const out = [];
  for (const part of ['head', 'torso', 'armL', 'armR', 'legL', 'legR']) {
    const R = fig.userData.rig[part];
    for (const [tn, tgt] of Object.entries(targets)) {
      if (!tgt) continue;
      const hs = [...hits(R, tgt, { verts: true }), ...hits(tgt, R, { verts: true })];
      const d = Math.max(0, ...hs.map((h) => h[2]));
      if (d > min) { const w = hs.find((h) => h[2] === d); out.push(`${name}.${part}:${tn} ${d.toFixed(3)} ${w[0]}|${w[1]}@${JSON.stringify(w[3])}`); }
    }
  }
  return out;
}

// B5 cheat for lenses standing behind the hallway's LEFT (coat-hook) wall: hide that wall and Milo's-bedroom block behind
// it (everything whose world box lies wholly at x < -3.55 along the hallway), and the coat rail + two jackets hanging
// on it (they would float at the frame edge). Off camera by construction: only use it
// when the lens looks +x from behind that wall. Returns the hidden meshes.
export function hideLeftWall(apt, { withHooks = true } = {}) {
  const out = [], b = new THREE.Box3();
  apt.updateMatrixWorld(true);
  apt.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    b.setFromObject(m);
    const wall = b.max.x <= -3.55 && b.min.z >= -14.6 && b.max.z <= -3.5 && b.max.y > 1;
    const hooks = withHooks && m.parent && m.parent.name === 'ENTRY' && b.max.x < -2.8 && b.min.y > 3; // rail + jackets + hoods
    if (wall || hooks) { m.visible = false; out.push(m); }
  });
  return out;
}

// Debug: the true penetration of a's vertices into b's meshes' local boxes (max over vertices of the distance to the
// nearest box face), both ways. -> depth (0 = no vertex inside).
export function vertDepth(a, b, { pad = 0.0 } = {}) {
  const list = (o) => { const out = []; o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh && m.visible && m.geometry) { m.geometry.computeBoundingBox(); out.push(m); } }); return out; };
  let best = 0; const c = new THREE.Vector3(), inv = new THREE.Matrix4(), mm = new THREE.Matrix4();
  for (const [A, B] of [[list(a), list(b)], [list(b), list(a)]]) for (const mb of B) {
    inv.copy(mb.matrixWorld).invert(); const bb = mb.geometry.boundingBox;
    for (const ma of A) {
      mm.multiplyMatrices(inv, ma.matrixWorld); const pos = ma.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        c.fromBufferAttribute(pos, i).applyMatrix4(mm);
        if (!bb.containsPoint(c)) continue;
        const d = Math.min(c.x - bb.min.x, bb.max.x - c.x, c.y - bb.min.y, bb.max.y - c.y, c.z - bb.min.z, bb.max.z - c.z);
        if (d > best) best = d;
      }
    }
  }
  return best;
}

// ---------------------------------------------------------------- phone inserts (S13, S17)
// Milo's phone in his RIGHT block hand for an extreme close-up, the screen square to the lens (the edit tracks its
// overlays onto the plain glowing screen). Modelled on Part 1 S06's hand insert (helpers-g1 makeForearm; a separate
// block thumb that pivots at the hand), with Milo's partial lock: warm tan skin, the oversized charcoal hoodie sleeve
// with its ribbed cuff. Everything that moves with the hand lives in `rig` (origin = phone centre; phone-local axes:
// x = screen right, y = screen up, z = out of the glass toward the lens).
//   P: phone centre (world); cam: the lens position (world); yaw/pitch: the screen turned off square (radians);
//   dir: the forearm from the hand toward the elbow (phone-local); returns { rig, phone, arm, thumb, setThumb, L }.
//   setThumb(spot = [x, y] on the glass (phone-local), lift >= 0): places the thumb (lift 0 = pad on the glass).
export function handPhone(scene, { P, cam, yaw = 0.1, pitch = 0, roll = 0, sc = 1.1, glow = 0xa9c8ff, intensity = 0.9, dir = [0.5, -0.75, 0.3], hand = null, skin = 0xc8925f, sleeve = 0x3d3f44, fingers = true } = {}) {
  const PZ = cam.clone().sub(P).normalize();
  const up = V(0, 1, 0);
  let PX = new THREE.Vector3().crossVectors(up, PZ).normalize();
  let PY = new THREE.Vector3().crossVectors(PZ, PX).normalize();
  const rig = new THREE.Group(); rig.position.copy(P);
  rig.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(PX, PY, PZ));
  rig.rotateY(yaw); rig.rotateX(pitch); rig.rotateZ(roll);
  scene.add(rig); rig.updateMatrixWorld(true);
  const phone = blankPhone({ scale: sc, glow, intensity }); rig.add(phone);
  const hw = 0.25 * sc, hh = 0.475 * sc;
  const arm = makeForearm({ skin, sleeve: { len: 2.6, color: sleeve }, cuff: true, skinLen: 0.22 });
  const hc = V(...(hand || [hw + 0.04, -hh + 0.26, -0.5]));
  const d = V(...dir).normalize();
  arm.position.copy(hc).addScaledVector(d, arm.userData.length - 0.19);
  { const y = d.clone(), z = V(0, 0, 1).addScaledVector(y, -y.z).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
  rig.add(arm);
  const mat = plastic(skin);
  const T_ROOT = V(hw + 0.12, -hh + 0.42, 0.04), T_LEN = 0.62;
  const thumb = rbox(0.26, T_LEN, 0.24, mat, 0.1); rig.add(thumb);
  if (fingers) { const f = rbox(0.22, 0.52, 0.26, mat, 0.1); f.position.set(-hw - 0.06, -0.3 * sc, -0.12); rig.add(f); }
  const yA = V(0, 0, 0), zA = V(0, 0, 0), xA = V(0, 0, 0), m4 = new THREE.Matrix4();
  function setThumb(spot = [0.0, -0.15], lift = 0) {
    const tipZ = 0.037 * sc + 0.13 + lift; // the pad on the glass at lift 0
    const tip = V(spot[0] + (T_ROOT.x - spot[0]) * 0.25 * Math.min(1, lift / 0.2), spot[1] + (T_ROOT.y - spot[1]) * 0.25 * Math.min(1, lift / 0.2), tipZ);
    yA.copy(tip).sub(T_ROOT);
    const hl = Math.hypot(yA.x, yA.y), el = Math.atan2(yA.z, hl), E0 = 0.66, E1 = 0.8; // never seen end-on (S06)
    yA.z = hl * Math.tan(el <= E0 ? el : E0 + (E1 - E0) * Math.tanh((el - E0) / (E1 - E0)));
    yA.normalize();
    const tipFixed = T_ROOT.clone().addScaledVector(yA, T_LEN - 0.12);
    thumb.position.copy(T_ROOT).lerp(tipFixed, 0.5);
    zA.set(0, 0, 1).addScaledVector(yA, -yA.z).normalize(); xA.crossVectors(yA, zA);
    thumb.quaternion.setFromRotationMatrix(m4.makeBasis(xA, yA, zA));
    rig.updateMatrixWorld(true);
  }
  setThumb();
  const L = (x, y, z) => V(x, y, z).applyMatrix4(rig.matrixWorld);
  return { rig, phone, arm, thumb, setThumb, L, hw, hh };
}

// A seated toy figure leaning its upper body sideways or forward about the HIPS (not its feet): torso, arms and head
// move into one group pivoting at body-local (0, 2, 0). rotation.z < 0 leans toward his own LEFT (local +x),
// rotation.x > 0 tips forward. Idempotent (returns the existing pivot on a second call).
export function upperPivot(fig) {
  const r = fig.userData.rig;
  if (r.upper) return r.upper;
  const up = new THREE.Group(); up.name = 'UPPER'; up.position.set(0, 2, 0); r.body.add(up);
  for (const p of [r.torso, r.head, r.armL, r.armR]) { p.position.y -= 2; up.add(p); }
  r.upper = up;
  return up;
}
