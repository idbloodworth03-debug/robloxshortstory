// The apartment set (SET / FRONT DOOR / CLOSET DOOR / FRIDGE NOTE / PHONE locks).
// Layout (seen from behind the couch, facing the front door = looking toward -z):
//   front door at the end of the hallway (z = -14), closet on the hallway's RIGHT wall (+x),
//   couch in the living room facing the door, kitchen corner with fridge to the LEFT of the couch (-x).
import * as THREE from 'three';
import { C, plastic, matte, brass, emissive, rbox, canvasTexture, woodTexture, shadowed } from './materials.js';

export const LAYOUT = {
  wallH: 9.5,
  hall: { x0: -3.6, x1: 3.6, zDoor: -14, zOpen: -4 },
  closet: { x: 3.6, z: -8.6, w: 3.0, h: 7.4 },
  door: { z: -14, w: 3.8, h: 7.8 },
  room: { x0: -12, x1: 7, z0: -4, z1: 10 },
  couch: { x: 0.5, z: 3.2 },
  fridge: { x: -9.6, z: -2.2 },
};

function wall(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; }

export function makeFrontDoor({ flapOpen = 0 } = {}) {
  const L = LAYOUT.door;
  const g = new THREE.Group(); g.name = 'FRONT_DOOR';
  const doorMat = plastic(C.door, { roughness: 0.55, clearcoat: 0.25 });
  const slab = rbox(L.w, L.h, 0.3, doorMat, 0.05); slab.position.y = L.h / 2 + 0.12; g.add(slab);
  // raised panels
  for (const [y, h] of [[L.h * 0.72, 2.6], [L.h * 0.3, 2.8]]) {
    const p = rbox(L.w * 0.7, h, 0.06, doorMat, 0.04); p.position.set(0, y, 0.17); g.add(p);
  }
  // trim
  const trimMat = plastic(C.frame, { roughness: 0.5 });
  for (const s of [-1, 1]) { const t = rbox(0.35, L.h + 0.4, 0.35, trimMat, 0.05); t.position.set(s * (L.w / 2 + 0.18), (L.h + 0.4) / 2, 0.05); g.add(t); }
  const top = rbox(L.w + 0.7, 0.35, 0.35, trimMat, 0.05); top.position.set(0, L.h + 0.4, 0.05); g.add(top);
  // round brass knob on the RIGHT side (viewer facing the door from inside: +x), deadbolt above it
  const knob = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), brass())); knob.position.set(L.w / 2 - 0.45, 3.4, 0.38); g.add(knob);
  const rose = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24), brass())); rose.rotation.x = Math.PI / 2; rose.position.set(L.w / 2 - 0.45, 3.4, 0.18); g.add(rose);
  const bolt = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 24), brass())); bolt.rotation.x = Math.PI / 2; bolt.position.set(L.w / 2 - 0.45, 4.15, 0.19); g.add(bolt);
  const boltTurn = rbox(0.08, 0.26, 0.08, brass(), 0.02); boltTurn.position.set(L.w / 2 - 0.45, 4.15, 0.26); g.add(boltTurn);
  // small round brass peephole at eye height
  const ph = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 20), brass())); ph.rotation.x = Math.PI / 2; ph.position.set(0, 5.6, 0.18); g.add(ph);
  const phLens = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.05, clearcoat: 1 })); phLens.position.set(0, 5.6, 0.225); g.add(phLens);
  // brass mail-slot flap at waist height
  const slotFrame = rbox(1.25, 0.42, 0.06, brass(), 0.03); slotFrame.position.set(0, 2.55, 0.17); g.add(slotFrame);
  const flapPivot = new THREE.Group(); flapPivot.position.set(0, 2.74, 0.22); g.add(flapPivot);
  const flap = rbox(1.1, 0.34, 0.04, brass(), 0.02); flap.position.y = -0.17; flapPivot.add(flap);
  flapPivot.rotation.x = -flapOpen; // lifts inward/up
  const slotDark = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.28), new THREE.MeshBasicMaterial({ color: 0x050302 })); slotDark.position.set(0, 2.55, 0.205); g.add(slotDark);
  g.userData = { knob, flapPivot };
  return g;
}

export function makeClosetDoor({ open = 0 } = {}) {
  const L = LAYOUT.closet;
  const g = new THREE.Group(); g.name = 'CLOSET';
  const white = plastic(0xf6f4ef, { roughness: 0.5, clearcoat: 0.3 });
  // frame
  for (const s of [-1, 1]) { const t = rbox(0.25, L.h + 0.25, 0.3, white, 0.04); t.position.set(s * (L.w / 2 + 0.12), (L.h + 0.25) / 2, 0.02); g.add(t); }
  const top = rbox(L.w + 0.5, 0.25, 0.3, white, 0.04); top.position.set(0, L.h + 0.25, 0.02); g.add(top);
  // dark interior box (pure darkness behind the slats)
  const inner = new THREE.Mesh(new THREE.BoxGeometry(L.w, L.h, 2.5), new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.BackSide }));
  inner.position.set(0, L.h / 2, -1.25); g.add(inner);
  // the door: hinged on its LEFT edge (so the knob is on the right edge)
  const hinge = new THREE.Group(); hinge.position.set(-L.w / 2, 0, 0.05); g.add(hinge);
  const leaf = new THREE.Group(); leaf.position.set(L.w / 2, 0, 0); hinge.add(leaf);
  const stileMat = white;
  for (const s of [-1, 1]) { const st = rbox(0.28, L.h, 0.16, stileMat, 0.03); st.position.set(s * (L.w / 2 - 0.14), L.h / 2, 0); leaf.add(st); }
  for (const y of [0.2, L.h / 2, L.h - 0.2]) { const r = rbox(L.w, 0.36, 0.16, stileMat, 0.03); r.position.set(0, y, 0); leaf.add(r); }
  // horizontal louvered slats with thin black gaps
  const n = 30;
  for (let i = 0; i < n; i++) {
    const y0 = 0.45 + (i / n) * (L.h - 0.9);
    const yy = i < n / 2 ? y0 : y0 + 0.0;
    if (Math.abs(yy - L.h / 2) < 0.22) continue;
    const s = new THREE.Mesh(new THREE.BoxGeometry(L.w - 0.5, 0.17, 0.06), stileMat);
    s.position.set(0, yy, 0); s.rotation.x = -0.6; s.castShadow = s.receiveShadow = true; leaf.add(s);
  }
  const knob = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), brass())); knob.position.set(L.w / 2 - 0.35, 3.3, 0.16); leaf.add(knob);
  hinge.rotation.y = open; // positive opens toward the hallway
  g.userData = { hinge, leaf, knob, slatsTopY: L.h - 0.45, slatsBottomY: 0.45 };
  return g;
}

export function makeNote({ torn = true, withStrip = false } = {}) {
  const tex = canvasTexture(512, 680, (g, w, h) => {
    g.fillStyle = '#e8d9a2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,120,170,0.45)'; g.lineWidth = 2;
    for (let y = 70; y < h; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = 'rgba(200,90,90,0.45)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(60, h); g.stroke();
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,120,60,${0.04 + (i % 5) / 100})`; g.beginPath(); g.arc((i * 97) % w, (i * 61) % h, 20 + (i % 7) * 6, 0, Math.PI * 2); g.fill(); }
    if (torn) { // jagged torn bottom edge
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.86 + ((x * 37) % 23) - 11);
      g.lineTo(w, h); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.name = 'NOTE';
  const tapeMat = new THREE.MeshStandardMaterial({ color: C.tape, transparent: true, opacity: 0.8, roughness: 0.6 });
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.16), tapeMat); t.position.set(s * 0.55, 0.95, 0.005); t.rotation.z = s * 0.5; g.add(t); }
  g.rotation.z = 0.06; // taped crookedly
  return g;
}

export function makeStrip() {
  const tex = canvasTexture(512, 120, (g, w, h) => {
    g.fillStyle = '#e8d9a2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,120,170,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 80); g.lineTo(w, 80); g.stroke();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, 0);
    for (let x = 0; x <= w; x += 16) g.lineTo(x, 22 - (((x * 37) % 23) - 11)); g.lineTo(w, 0); g.closePath(); g.fill();
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, side: THREE.DoubleSide }));
  m.receiveShadow = true; m.name = 'STRIP';
  return m;
}

export function makeFridge({ note = true } = {}) {
  const g = new THREE.Group(); g.name = 'FRIDGE';
  const body = rbox(3.0, 8.0, 2.8, plastic(C.fridge, { roughness: 0.4, clearcoat: 0.5 }), 0.35); body.position.y = 4; g.add(body);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.05, 0.02), matte(0x9c937d)); seam.position.set(0, 5.4, 1.41); g.add(seam);
  for (const y of [6.7, 3.9]) { const h = rbox(0.18, 1.2, 0.22, plastic(0xd9cfb4), 0.06); h.position.set(1.15, y, 1.5); g.add(h); }
  if (note) { const n = makeNote(); n.position.set(-0.2, 6.2, 1.42); g.add(n); g.userData.note = n; }
  return g;
}

export function makeCouch() {
  const g = new THREE.Group(); g.name = 'COUCH';
  const m = plastic(C.couch, { roughness: 0.8, clearcoat: 0.05 });
  const base = rbox(7.5, 1.6, 3.2, m, 0.3); base.position.y = 1.2; g.add(base);
  const back = rbox(7.5, 2.6, 0.9, m, 0.35); back.position.set(0, 2.6, 1.3); g.add(back);
  for (const s of [-1, 1]) { const a = rbox(0.9, 2.4, 3.2, m, 0.35); a.position.set(s * 3.6, 1.9, 0); g.add(a); }
  for (const s of [-1, 1]) { const c = rbox(3.1, 0.6, 2.4, plastic(0xbfa985, { roughness: 0.85, clearcoat: 0 }), 0.25); c.position.set(s * 1.6, 2.2, -0.2); g.add(c); }
  return g; // faces -z (toward the front door)
}

export function makePhone({ screenOn = true, color = 0x9fc4ff } = {}) {
  const g = new THREE.Group(); g.name = 'PHONE';
  g.add(rbox(0.5, 0.95, 0.07, plastic(0x0b0b0d, { roughness: 0.2, clearcoat: 1 }), 0.06));
  if (screenOn) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.86), emissive(color, 3.0)); s.position.z = 0.04; g.add(s); }
  return g; // screen faces +z
}

// ---------------------------------------------------------------- furniture & dressing (complete, lived-in home)
function interiorDoor(color = 0xf1ede4) {
  const g = new THREE.Group();
  const m = plastic(color, { roughness: 0.55, clearcoat: 0.25 });
  const slab = rbox(3.0, 7.2, 0.22, m, 0.04); slab.position.y = 3.65; g.add(slab);
  for (const [y, h] of [[5.4, 2.6], [2.0, 2.8]]) { const p = rbox(2.2, h, 0.06, m, 0.03); p.position.set(0, y, 0.13); g.add(p); }
  const trim = plastic(C.frame, { roughness: 0.5 });
  for (const s of [-1, 1]) { const tr = rbox(0.28, 7.5, 0.3, trim, 0.04); tr.position.set(s * 1.64, 3.75, 0.02); g.add(tr); }
  const top = rbox(3.6, 0.28, 0.3, trim, 0.04); top.position.set(0, 7.5, 0.02); g.add(top);
  const knob = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12), brass())); knob.position.set(1.15, 3.4, 0.2); g.add(knob);
  return g; // faces +z
}

function abstractPicture(w, h, palette, seed = 1) {
  const g = new THREE.Group();
  const frame = rbox(w + 0.25, h + 0.25, 0.12, plastic(0x2a2522, { roughness: 0.4 }), 0.03); g.add(frame);
  const tex = canvasTexture(256, Math.round(256 * h / w), (c, cw, ch) => {
    c.fillStyle = palette[0]; c.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = palette[1 + ((i + seed) % (palette.length - 1))];
      const x = ((i * 71 + seed * 37) % cw), y = ((i * 53 + seed * 19) % ch);
      if (i % 2) { c.beginPath(); c.arc(x, y, 20 + (i * 13) % 40, 0, Math.PI * 2); c.fill(); }
      else c.fillRect(x - 30, y - 20, 50 + (i * 17) % 60, 30 + (i * 11) % 50);
    }
  });
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  art.position.z = 0.065; g.add(art);
  return g; // faces +z
}

function plant(scale = 1) {
  const g = new THREE.Group();
  const pot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.0, 20), plastic(0xb5653a, { roughness: 0.6 }))); pot.position.y = 0.5; g.add(pot);
  const leaf = plastic(0x2f7d3a, { roughness: 0.5 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const l = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.8 + (i % 3) * 0.4, 6), leaf));
    l.position.set(Math.cos(a) * 0.25, 1.7 + (i % 3) * 0.2, Math.sin(a) * 0.25); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(l);
  }
  g.scale.setScalar(scale);
  return g;
}

function floorLamp() {
  const g = new THREE.Group();
  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.15, 20), plastic(0x222222))); base.position.y = 0.08; g.add(base);
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.0, 10), plastic(0x222222))); pole.position.y = 3.1; g.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 1.0, 20, 1, true), matte(0xe8dcc0, 0.9, { side: THREE.DoubleSide })); shade.position.y = 6.3; g.add(shade);
  return g;
}

function kitchen(L) {
  // base cabinets + counter along the left wall, upper cabinets, sink and stove
  const g = new THREE.Group(); g.name = 'KITCHEN';
  const cab = plastic(0x8a5a36, { roughness: 0.55, clearcoat: 0.2 });
  const top = plastic(0x3b3d42, { roughness: 0.35, clearcoat: 0.5 });
  const handle = plastic(0xd8d8d8, { roughness: 0.3 });
  const z0 = -0.45, z1 = 5.4, x0 = L.room.x0;
  const base = rbox(2.4, 3.2, z1 - z0, cab, 0.06); base.position.set(x0 + 1.2, 1.6, (z0 + z1) / 2); g.add(base);
  const ctop = rbox(2.7, 0.25, z1 - z0 + 0.1, top, 0.04); ctop.position.set(x0 + 1.35, 3.32, (z0 + z1) / 2); g.add(ctop);
  for (let z = z0 + 0.95; z < z1; z += 1.9) { // cabinet doors + handles
    const dpan = rbox(0.06, 2.6, 1.7, cab, 0.02); dpan.position.set(x0 + 2.42, 1.6, z); g.add(dpan);
    const h = rbox(0.08, 0.6, 0.1, handle, 0.02); h.position.set(x0 + 2.48, 2.5, z + 0.6); g.add(h);
  }
  const sink = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 2.0), new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 0.8, roughness: 0.25 }));
  sink.position.set(x0 + 1.35, 3.46, 1.6); g.add(sink);
  const tap = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 16, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: 0.9, roughness: 0.2 })));
  tap.position.set(x0 + 0.45, 3.9, 1.6); tap.rotation.y = Math.PI / 2; g.add(tap);
  const stove = rbox(2.3, 0.12, 2.2, plastic(0x1c1c1e, { roughness: 0.3 }), 0.03); stove.position.set(x0 + 1.35, 3.5, 4.1); g.add(stove);
  for (const [dx, dz] of [[-0.5, -0.5], [-0.5, 0.5], [0.5, -0.5], [0.5, 0.5]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 20), plastic(0x444448)); ring.rotation.x = Math.PI / 2; ring.position.set(x0 + 1.35 + dx, 3.58, 4.1 + dz); g.add(ring);
  }
  const upper = rbox(1.4, 2.4, z1 - z0, cab, 0.06); upper.position.set(x0 + 0.7, 7.3, (z0 + z1) / 2); g.add(upper);
  for (let z = z0 + 0.95; z < z1; z += 1.9) { const h = rbox(0.08, 0.5, 0.1, handle, 0.02); h.position.set(x0 + 1.44, 6.5, z + 0.6); g.add(h); }
  const kettle = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), plastic(0xc0392b))); kettle.position.set(x0 + 1.4, 3.85, 3.7); g.add(kettle);
  const bowl = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.3, 16), plastic(0x3f6fb5))); bowl.position.set(x0 + 1.5, 3.6, 0.3); g.add(bowl);
  return g;
}

function livingRoom(L, cutaway = false) {
  const g = new THREE.Group(); g.name = 'LIVING';
  // round dark-blue rug + low wooden coffee table in front of the couch
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), matte(0x1f2f5c, 0.95)); rug.rotation.x = -Math.PI / 2; rug.position.set(L.couch.x, 0.02, -0.2); rug.receiveShadow = true; g.add(rug);
  const wood = plastic(0x7a4b2a, { roughness: 0.5, clearcoat: 0.3 });
  const tt = rbox(3.6, 0.25, 1.8, wood, 0.06); tt.position.set(L.couch.x, 1.35, -0.4); g.add(tt);
  for (const [dx, dz] of [[-1.6, -0.75], [1.6, -0.75], [-1.6, 0.75], [1.6, 0.75]]) { const lg = rbox(0.22, 1.25, 0.22, wood, 0.04); lg.position.set(L.couch.x + dx, 0.62, -0.4 + dz); g.add(lg); }
  const mug = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.32, 14), plastic(0xf2f2f2))); mug.position.set(L.couch.x + 0.9, 1.64, -0.3); g.add(mug);
  const box = rbox(0.9, 0.18, 0.9, plastic(0xe0a43a), 0.04); box.position.set(L.couch.x - 0.8, 1.57, -0.5); box.rotation.y = 0.3; g.add(box); // empty snack box
  // gray throw blanket over the couch arm
  const throwB = rbox(1.2, 0.3, 2.6, plastic(0x8a8f99, { roughness: 0.9, clearcoat: 0 }), 0.12); throwB.position.set(L.couch.x - 3.5, 3.05, L.couch.z); g.add(throwB);
  // small TV on a stand against the right wall
  const stand = rbox(1.6, 1.8, 4.2, wood, 0.06); stand.position.set(L.room.x1 - 0.85, 0.9, -1.2); g.add(stand);
  const tv = rbox(0.2, 2.4, 3.8, plastic(0x0c0c0e, { roughness: 0.2, clearcoat: 1 }), 0.05); tv.position.set(L.room.x1 - 0.9, 3.2, -1.2); g.add(tv);
  // floor lamp + side table + plant
  const lamp = floorLamp(); lamp.position.set(L.room.x0 + 2.6, 0, L.room.z1 - 1.2); g.add(lamp);
  const side = rbox(1.4, 1.9, 1.4, wood, 0.06); side.position.set(L.couch.x + 4.9, 0.95, L.couch.z); g.add(side);
  const p1 = plant(1.0); p1.position.set(L.room.x1 - 1.1, 0, L.room.z1 - 1.1); g.add(p1);
  const p2 = plant(0.75); p2.position.set(L.couch.x - 5.2, 0, L.couch.z + 0.6); g.add(p2);
  // framed abstract pictures (no text)
  const pics = [
    [abstractPicture(2.4, 1.7, ['#d9cdb4', '#c2553d', '#2f4f7a', '#e2b34a'], 1), [L.room.x1 - 0.08, 6.0, -1.2], -Math.PI / 2],
    [abstractPicture(1.6, 2.2, ['#e6e1d6', '#3a7d6b', '#d98b3a', '#273248'], 3), [L.room.x1 - 0.08, 5.6, 8.0], -Math.PI / 2],
    [abstractPicture(1.3, 1.7, ['#dcd6ca', '#5b7f3a', '#c74a3a', '#2b3a55'], 2), [L.hall.x0 - 2.4, 6.2, L.room.z0 + 0.08], 0],
  ];
  if (!cutaway) pics.push([abstractPicture(2.2, 1.5, ['#efe8da', '#8c3b52', '#4a6fa5', '#f0c05a'], 5), [L.couch.x, 6.4, L.room.z1 - 0.08], Math.PI]);
  for (const [pic, pos, ry] of pics) { pic.position.set(...pos); pic.rotation.y = ry; g.add(pic); }
  return g;
}

function entryDressing(L) {
  const g = new THREE.Group(); g.name = 'ENTRY';
  // coat hooks with two jackets on the hallway's left wall, near the front door
  const rail = rbox(0.12, 0.25, 2.6, plastic(0x6b4a2e), 0.03); rail.position.set(L.hall.x0 + 0.08, 6.4, L.door.z + 2.4); g.add(rail);
  const jackets = [[0x5d6b3a, L.door.z + 1.7], [0xb03a2e, L.door.z + 3.0]];
  for (const [col, z] of jackets) {
    const j = rbox(0.55, 2.8, 1.5, plastic(col, { roughness: 0.8, clearcoat: 0.05 }), 0.2); j.position.set(L.hall.x0 + 0.35, 4.95, z); j.rotation.z = 0.04; g.add(j);
    const hood = rbox(0.5, 0.5, 0.9, plastic(col, { roughness: 0.8, clearcoat: 0.05 }), 0.2); hood.position.set(L.hall.x0 + 0.3, 6.35, z); g.add(hood);
  }
  // shoe mat + two pairs of sneakers
  const mat = rbox(4.0, 0.06, 1.6, matte(0x3a3230, 0.95), 0.02); mat.position.set(0, 0.04, L.door.z + 1.3); g.add(mat);
  for (const [x, col] of [[-1.3, 0xf2f2f2], [-0.6, 0xf2f2f2], [0.7, 0x2b2b2b], [1.35, 0x2b2b2b]]) {
    const s = rbox(0.5, 0.35, 1.1, plastic(col), 0.12); s.position.set(x, 0.24, L.door.z + 1.3); s.rotation.y = (x * 0.13); g.add(s);
  }
  return g;
}

function ceilingLight(x, y, z) {
  const m = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), plastic(0xf3f0e8, { roughness: 0.2 })));
  m.rotation.x = Math.PI; m.position.set(x, y, z);
  return m;
}

// A wall as a thick box whose INNER face sits on the given line (so room coordinates stay exact).
function solidWall(g, mat, { x0, x1, z0, z1, h, t = 0.35, out = 1 }) {
  const horizontal = Math.abs(z1 - z0) < 1e-6;
  const len = horizontal ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const geo = new THREE.BoxGeometry(horizontal ? len : t, h, horizontal ? t : len);
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = true;
  m.position.set(horizontal ? (x0 + x1) / 2 : x0 + out * t / 2, h / 2, horizontal ? z0 + out * t / 2 : (z0 + z1) / 2);
  g.add(m);
  return m;
}

// Furnished side rooms for the open-top overview (floor-plan) render: Milo's bedroom (left of the hallway),
// the bathroom with the hall closet (right of the hallway), Brody's bedroom (off the living room's right wall).
// Shot renders never see inside these rooms, so the normal (non-cutaway) apartment keeps them as closed blocks.
export const SIDE_ROOMS = {
  milo: { x0: -12, x1: -3.95, z0: -14, z1: -4.35 },
  bath: { x0: 3.95, x1: 7, z0: -14, z1: -4.35 },
  closetBox: { x0: 3.95, x1: 5.7, z0: -10.3, z1: -6.9 },
  brody: { x0: 7.35, x1: 13.15, z0: 1.35, z1: 10 },
};
function floorPlane(x0, x1, z0, z1, mat, y = 0.002) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat);
  f.rotation.x = -Math.PI / 2; f.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); f.receiveShadow = true;
  return f;
}
function bed(blanketColor, len = 6.0) {
  const g = new THREE.Group();
  const wood = plastic(0x6e4a2c, { roughness: 0.55, clearcoat: 0.2 });
  const frame = rbox(3.4, 1.0, len, wood, 0.06); frame.position.y = 0.5; g.add(frame);
  const mat = rbox(3.2, 0.6, len - 0.2, plastic(0xf1efe9, { roughness: 0.8 }), 0.12); mat.position.y = 1.3; g.add(mat);
  const blanket = rbox(3.35, 0.3, len * 0.62, plastic(blanketColor, { roughness: 0.85, clearcoat: 0.05 }), 0.1); blanket.position.set(0, 1.62, len * 0.17); g.add(blanket);
  const pillow = rbox(2.3, 0.45, 1.0, plastic(0xffffff, { roughness: 0.8 }), 0.18); pillow.position.set(0, 1.85, -len / 2 + 0.9); g.add(pillow);
  const head = rbox(3.4, 2.8, 0.25, wood, 0.06); head.position.set(0, 1.4, -len / 2 - 0.05); g.add(head);
  return g; // headboard at local -z
}
function sideRooms(L, cutaway) {
  const g = new THREE.Group(); g.name = 'SIDE_ROOMS';
  const R = SIDE_ROOMS, H = L.wallH;
  const wallMat = matte(C.wall, 0.92), outerMat = matte(0xcfc9be, 0.95);
  const wood = plastic(0x7a4b2a, { roughness: 0.5, clearcoat: 0.3 });
  const white = plastic(0xf4f4f2, { roughness: 0.3, clearcoat: 0.6 });
  // ---- Milo's bedroom
  const m = R.milo;
  g.add(floorPlane(m.x0, m.x1, m.z0, m.z1, new THREE.MeshStandardMaterial({ map: woodTexture(4, 5), roughness: 0.55 })));
  solidWall(g, wallMat, { x0: m.x0, x1: m.x0, z0: m.z0 - 0.35, z1: m.z1, h: H, out: -1 });
  solidWall(g, outerMat, { x0: m.x0 - 0.35, x1: m.x1, z0: m.z0, z1: m.z0, h: H, out: -1 });
  const b1 = bed(0x2f3b55); b1.position.set(m.x0 + 2.0, 0, m.z0 + 3.4); g.add(b1);
  const rug1 = rbox(4.2, 0.04, 3.0, matte(0x5d6b5a, 0.95), 0.02); rug1.position.set(-7.6, 0.03, -7.4); g.add(rug1);
  const desk = rbox(1.9, 0.2, 3.8, wood, 0.04); desk.position.set(m.x1 - 1.0, 3.0, -7.2); g.add(desk);
  for (const dz of [-1.7, 1.7]) { const lg = rbox(1.7, 2.9, 0.15, wood, 0.03); lg.position.set(m.x1 - 1.0, 1.45, -7.2 + dz); g.add(lg); }
  const mon = rbox(0.2, 1.4, 2.3, plastic(0x111114, { roughness: 0.2, clearcoat: 1 }), 0.04); mon.position.set(m.x1 - 0.45, 4.0, -7.2); g.add(mon);
  const chair = rbox(1.5, 0.3, 1.5, plastic(0x2b2f3a), 0.1); chair.position.set(m.x1 - 2.7, 1.9, -7.2); g.add(chair);
  const cback = rbox(0.3, 2.0, 1.5, plastic(0x2b2f3a), 0.1); cback.position.set(m.x1 - 3.5, 2.9, -7.2); g.add(cback);
  const dresser = rbox(3.0, 3.0, 1.4, wood, 0.06); dresser.position.set(-6.6, 1.5, m.z0 + 0.75); g.add(dresser);
  const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), plastic(0xd8572a))); ball.position.set(-9.0, 0.45, -5.4); g.add(ball);
  // ---- bathroom + the hall closet's depth
  const b = R.bath, cb = R.closetBox;
  g.add(floorPlane(b.x0, b.x1, b.z0, b.z1, matte(0xc4ccd2, 0.6)));
  solidWall(g, wallMat, { x0: b.x1, x1: b.x1, z0: b.z0 - 0.35, z1: b.z1, h: H, out: 1 });
  solidWall(g, outerMat, { x0: b.x0, x1: b.x1 + 0.35, z0: b.z0, z1: b.z0, h: H, out: -1 });
  g.add(floorPlane(cb.x0, cb.x1, cb.z0, cb.z1, matte(0x2a2522, 0.9), 0.004));
  solidWall(g, wallMat, { x0: cb.x0, x1: cb.x1 + 0.2, z0: cb.z0, z1: cb.z0, h: H, t: 0.2, out: -1 });
  solidWall(g, wallMat, { x0: cb.x0, x1: cb.x1 + 0.2, z0: cb.z1, z1: cb.z1, h: H, t: 0.2, out: 1 });
  solidWall(g, wallMat, { x0: cb.x1, x1: cb.x1, z0: cb.z0, z1: cb.z1, h: H, t: 0.2, out: 1 });
  const rail = rbox(0.1, 0.1, 3.2, plastic(0x9a9a9a), 0.02); rail.position.set(cb.x0 + 0.9, 6.4, -8.6); g.add(rail);
  for (const [z, col] of [[-9.4, 0x3d4a5e], [-8.4, 0x6b5a45], [-7.6, 0x4f6b4a]]) { const c = rbox(0.9, 3.0, 0.5, plastic(col, { roughness: 0.85, clearcoat: 0.05 }), 0.15); c.position.set(cb.x0 + 0.9, 4.8, z); g.add(c); }
  const tub = rbox(2.9, 1.8, 2.0, white, 0.25); tub.position.set((b.x0 + b.x1) / 2, 0.9, b.z0 + 1.05); g.add(tub);
  const water = rbox(2.4, 0.08, 1.5, plastic(0x9cc7e0, { roughness: 0.1, clearcoat: 1 }), 0.03); water.position.set((b.x0 + b.x1) / 2, 1.78, b.z0 + 1.05); g.add(water);
  const tBase = rbox(1.0, 1.2, 1.2, white, 0.2); tBase.position.set(b.x1 - 0.55, 0.6, -5.4); g.add(tBase);
  const tTank = rbox(0.5, 1.4, 1.3, white, 0.1); tTank.position.set(b.x1 - 0.27, 1.7, -5.4); g.add(tTank);
  const vanity = rbox(1.2, 2.8, 1.5, plastic(0xe9e4da, { roughness: 0.5 }), 0.06); vanity.position.set(b.x1 - 0.6, 1.4, -11.2); g.add(vanity);
  const basin = rbox(0.9, 0.12, 1.0, plastic(0xdfe8ee, { roughness: 0.1, clearcoat: 1 }), 0.04); basin.position.set(b.x1 - 0.6, 2.86, -11.2); g.add(basin);
  const mirror = rbox(0.06, 2.2, 1.3, plastic(0xb8c8d6, { roughness: 0.05, clearcoat: 1 }), 0.02); mirror.position.set(b.x1 - 0.03, 5.2, -11.2); g.add(mirror);
  const bmat = rbox(1.4, 0.04, 1.2, matte(0x3f6fb5, 0.95), 0.02); bmat.position.set(b.x0 + 0.9, 0.03, -11.2); g.add(bmat);
  // ---- Brody's bedroom
  const r = R.brody;
  g.add(floorPlane(r.x0, r.x1, r.z0, r.z1, new THREE.MeshStandardMaterial({ map: woodTexture(3, 5), roughness: 0.55 })));
  solidWall(g, outerMat, { x0: r.x0, x1: r.x1 + 0.35, z0: r.z0, z1: r.z0, h: H, out: -1 });
  solidWall(g, outerMat, { x0: r.x1, x1: r.x1, z0: r.z0 - 0.35, z1: r.z1 + 0.35, h: H, out: 1 });
  solidWall(g, outerMat, { x0: r.x0 - 0.35, x1: r.x1, z0: r.z1, z1: r.z1, h: cutaway ? 1.2 : H, out: 1 });
  const b2 = bed(0xe0662a, 5.6); b2.rotation.y = Math.PI; b2.position.set(r.x1 - 1.9, 0, r.z1 - 3.0); g.add(b2);
  const bean = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 14), plastic(0x3e9a4a, { roughness: 0.7 }))); bean.scale.set(1, 0.7, 1); bean.position.set(r.x0 + 1.4, 0.7, r.z1 - 1.6); g.add(bean);
  const dr2 = rbox(2.8, 2.6, 1.3, wood, 0.06); dr2.position.set(r.x0 + 2.4, 1.3, r.z0 + 0.7); g.add(dr2);
  const gtv = rbox(1.8, 1.1, 0.15, plastic(0x0c0c0e, { roughness: 0.2, clearcoat: 1 }), 0.03); gtv.position.set(r.x0 + 2.4, 3.2, r.z0 + 0.6); g.add(gtv);
  const rug2 = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), matte(0xc79a3a, 0.95)); rug2.rotation.x = -Math.PI / 2; rug2.position.set(r.x0 + 2.4, 0.02, 4.4); g.add(rug2);
  const bball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), plastic(0xe07a2a))); bball.position.set(r.x0 + 0.9, 0.5, r.z0 + 2.4); g.add(bball);
  for (const [x, z, ry, col] of [[r.x0 + 1.2, 6.0, 0.4, 0xd23a3a], [r.x0 + 1.6, 6.8, -0.3, 0xe8c840]]) { const s = rbox(1.2, 0.18, 0.9, plastic(col, { roughness: 0.85 }), 0.08); s.position.set(x, 0.1, z); s.rotation.y = ry; g.add(s); } // clothes on the floor
  return g;
}

// The full apartment: a complete, enclosed, lived-in home.
// Options: closetOpen (radians, 0 = shut, 0.06 = "open a crack"), doorStrip (hallway light under the door on/off),
// flapOpen, fridgeNote, cutaway (true = no ceilings, for overview shots).
export function makeApartment({ closetOpen = 0.06, doorStrip = true, flapOpen = 0, fridgeNote = true, cutaway = false } = {}) {
  const L = LAYOUT;
  const g = new THREE.Group(); g.name = 'APARTMENT';
  const wallMat = matte(C.wall, 0.92);
  const outerMat = matte(0xcfc9be, 0.95);
  const floorTex = woodTexture(5, 7);
  // floor: exactly the apartment footprint (living room + hallway)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(L.room.x1 - L.room.x0, L.room.z1 - L.room.z0), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set((L.room.x0 + L.room.x1) / 2, 0, (L.room.z0 + L.room.z1) / 2); fl.receiveShadow = true; g.add(fl);
  const hallTex = woodTexture(2, 4);
  const hf = new THREE.Mesh(new THREE.PlaneGeometry(L.hall.x1 - L.hall.x0, L.hall.zOpen - L.hall.zDoor), new THREE.MeshStandardMaterial({ map: hallTex, roughness: 0.55 }));
  hf.rotation.x = -Math.PI / 2; hf.position.set(0, 0.001, (L.hall.zOpen + L.hall.zDoor) / 2); hf.receiveShadow = true; g.add(hf);
  const H = L.wallH;
  // hallway walls (left, right) + end wall with the front door
  solidWall(g, wallMat, { x0: L.hall.x0, x1: L.hall.x0, z0: L.hall.zDoor, z1: L.hall.zOpen, h: H, out: -1 });
  solidWall(g, wallMat, { x0: L.hall.x1, x1: L.hall.x1, z0: L.hall.zDoor, z1: L.hall.zOpen, h: H, out: 1 });
  solidWall(g, wallMat, { x0: L.hall.x0 - 0.35, x1: L.hall.x1 + 0.35, z0: L.hall.zDoor, z1: L.hall.zDoor, h: H, out: -1 });
  // living-room walls: front wall (two parts around the hallway opening), left, right, back
  solidWall(g, wallMat, { x0: L.room.x0, x1: L.hall.x0, z0: L.room.z0, z1: L.room.z0, h: H, out: -1 });
  solidWall(g, wallMat, { x0: L.hall.x1, x1: L.room.x1, z0: L.room.z0, z1: L.room.z0, h: H, out: -1 });
  solidWall(g, wallMat, { x0: L.room.x0, x1: L.room.x0, z0: L.room.z0 - 0.35, z1: L.room.z1 + 0.35, h: H, out: -1 });
  solidWall(g, wallMat, { x0: L.room.x1, x1: L.room.x1, z0: L.room.z0 - 0.35, z1: L.room.z1 + 0.35, h: H, out: 1 });
  solidWall(g, wallMat, { x0: L.room.x0 - 0.35, x1: L.room.x1 + 0.35, z0: L.room.z1, z1: L.room.z1, h: cutaway ? 1.2 : H, out: 1 });
  // the rooms we never enter, as closed blocks so the plan reads as one home:
  // Milo's bedroom (left of the hallway), the bathroom + closet space (right of the hallway), Brody's bedroom (right of the living room)
  if (cutaway) g.add(sideRooms(L, cutaway)); // open-top overview: furnished rooms
  else {
    const roofMat = matte(0x9a958c, 0.95);
    for (const [x0, x1, z0, z1] of [[L.room.x0 - 0.35, L.hall.x0 - 0.35, L.hall.zDoor - 0.35, L.room.z0 - 0.35],
                                    [L.hall.x1 + 0.35, L.room.x1 + 0.35, L.hall.zDoor - 0.35, L.room.z0 - 0.35],
                                    [L.room.x1 + 0.35, L.room.x1 + 6.5, 1.0, L.room.z1 + 0.35]]) {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, H, z1 - z0), outerMat); blk.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); blk.receiveShadow = true; g.add(blk);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 0.02, 0.3, z1 - z0 + 0.02), roofMat); roof.position.set((x0 + x1) / 2, H + 0.15, (z0 + z1) / 2); g.add(roof);
    }
  }
  const ceilingLights = [];
  if (!cutaway) {
    const ceilMat = matte(0xdcd7cd, 0.95);
    const c1 = new THREE.Mesh(new THREE.PlaneGeometry(L.room.x1 - L.room.x0, L.room.z1 - L.room.z0), ceilMat); c1.rotation.x = Math.PI / 2; c1.position.set((L.room.x0 + L.room.x1) / 2, H, (L.room.z0 + L.room.z1) / 2); g.add(c1);
    const c2 = new THREE.Mesh(new THREE.PlaneGeometry(L.hall.x1 - L.hall.x0, L.hall.zOpen - L.hall.zDoor), ceilMat); c2.rotation.x = Math.PI / 2; c2.position.set(0, H, (L.hall.zOpen + L.hall.zDoor) / 2); g.add(c2);
    ceilingLights.push(ceilingLight(L.couch.x, H - 0.02, 2.5), ceilingLight(0, H - 0.02, -9.5)); // [living room, hallway]
    g.add(...ceilingLights);
  }
  // baseboards everywhere
  const bb = plastic(0xf6f3ec, { roughness: 0.5, clearcoat: 0.2 });
  const boards = [
    [L.hall.x0 + 0.05, (L.hall.zOpen + L.hall.zDoor) / 2, 0.1, L.hall.zOpen - L.hall.zDoor], [L.hall.x1 - 0.05, (L.hall.zOpen + L.hall.zDoor) / 2, 0.1, L.hall.zOpen - L.hall.zDoor],
    [L.room.x0 + 0.05, (L.room.z0 + L.room.z1) / 2, 0.1, L.room.z1 - L.room.z0], [L.room.x1 - 0.05, (L.room.z0 + L.room.z1) / 2, 0.1, L.room.z1 - L.room.z0],
  ];
  for (const [x, z, w, d] of boards) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), bb); b.position.set(x, 0.2, z); b.receiveShadow = true; g.add(b); }
  for (const [x0, x1, z] of [[L.room.x0, L.hall.x0, L.room.z0 + 0.05], [L.hall.x1, L.room.x1, L.room.z0 + 0.05], [L.room.x0, L.room.x1, L.room.z1 - 0.05]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.4, 0.1), bb); b.position.set((x0 + x1) / 2, 0.2, z); b.receiveShadow = true; g.add(b);
  }
  // trimmed opening between the living room and the entry hallway
  const trimMat = plastic(C.frame, { roughness: 0.5 });
  for (const s of [-1, 1]) { const tr = rbox(0.3, H - 0.6, 0.5, trimMat, 0.04); tr.position.set(s * (L.hall.x1 - 0.1), (H - 0.6) / 2, L.room.z0); g.add(tr); }
  const header = new THREE.Mesh(new THREE.BoxGeometry(L.hall.x1 - L.hall.x0 + 0.6, 0.6, 0.5), wallMat); header.position.set(0, H - 0.3, L.room.z0); g.add(header);
  // front door + the building corridor behind it (the warm light that leaks under the door)
  const door = makeFrontDoor({ flapOpen }); door.position.set(0, 0, L.door.z + 0.16); g.add(door);
  const corr = new THREE.Group(); corr.name = 'CORRIDOR';
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(L.room.x1 - L.room.x0 + 0.7, 4.5), matte(0x4a4440, 0.9)); cf.rotation.x = -Math.PI / 2; cf.position.set((L.room.x0 + L.room.x1) / 2, 0, L.door.z - 2.6); corr.add(cf);
  solidWall(corr, outerMat, { x0: L.room.x0 - 0.35, x1: L.room.x1 + 0.35, z0: L.door.z - 4.85, z1: L.door.z - 4.85, h: H, out: -1 });
  const lampHouse = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 1.2), doorStrip ? emissive(0xffb060, 4) : plastic(0x555555)); lampHouse.position.set(0, H - 0.4, L.door.z - 2.2); corr.add(lampHouse);
  g.add(corr);
  // the warm orange strip under the door (hallway light)
  const strip = new THREE.Mesh(new THREE.BoxGeometry(L.door.w - 0.1, 0.1, 0.05), doorStrip ? emissive(0xff9a3c, 6) : new THREE.MeshBasicMaterial({ color: 0x020100 }));
  strip.position.set(0, 0.06, L.door.z + 0.33); g.add(strip);
  let stripLight = null;
  if (doorStrip) {
    stripLight = new THREE.SpotLight(0xff8a2a, 45, 16, Math.PI / 2.4, 0.95, 2.0);
    stripLight.position.set(0, 0.08, L.door.z + 0.45); stripLight.target.position.set(0, 0, L.door.z + 8);
    stripLight.castShadow = true; stripLight.shadow.mapSize.set(1024, 1024); stripLight.shadow.bias = -0.002;
    g.add(stripLight, stripLight.target);
  }
  // closet on the hallway's right wall, facing into the hallway (-x); its depth lives inside the bathroom block
  const closet = makeClosetDoor({ open: closetOpen }); closet.rotation.y = -Math.PI / 2; closet.position.set(L.closet.x - 0.02, 0, L.closet.z); g.add(closet);
  // interior doors: Milo's bedroom (front wall, left of the opening), bathroom (front wall, right), Brody's bedroom (right wall)
  const d1 = interiorDoor(); d1.position.set(-6.6, 0, L.room.z0 + 0.12); g.add(d1);
  const d2 = interiorDoor(); d2.position.set(5.3, 0, L.room.z0 + 0.12); d2.scale.x = 0.95; g.add(d2);
  const d3 = interiorDoor(); d3.position.set(L.room.x1 - 0.12, 0, 6.2); d3.rotation.y = -Math.PI / 2; g.add(d3);
  // couch faces the door
  const couch = makeCouch(); couch.position.set(L.couch.x, 0, L.couch.z); g.add(couch);
  // kitchen corner: fridge + cabinets, counter, sink, stove
  const fridge = makeFridge({ note: fridgeNote }); fridge.rotation.y = Math.PI / 2; fridge.position.set(L.fridge.x, 0, L.fridge.z); g.add(fridge);
  const fillCab = rbox(1.0, 8.0, 3.0, plastic(0x8a5a36, { roughness: 0.55 }), 0.05); fillCab.position.set(L.room.x0 + 0.5, 4.0, L.fridge.z); g.add(fillCab);
  g.add(kitchen(L));
  g.add(livingRoom(L, cutaway));
  g.add(entryDressing(L));
  // window with half-closed white blinds and gray curtains on the left wall (source of the cold moonlight sliver)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.5), emissive(0x2a3a5c, 0.35)); win.rotation.y = Math.PI / 2; win.position.set(L.room.x0 + 0.02, 5.2, 6.4); g.add(win);
  const wf = plastic(C.frame, { roughness: 0.5 });
  for (const [dy, dz, h, d] of [[1.85, 0, 0.2, 4.4], [-1.85, 0, 0.3, 4.6], [0, 2.1, 3.9, 0.2], [0, -2.1, 3.9, 0.2]]) { const f = rbox(0.2, h, d, wf, 0.03); f.position.set(L.room.x0 + 0.1, 5.2 + dy, 6.4 + dz); g.add(f); }
  for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 4), matte(0xe8ebee)); s.position.set(L.room.x0 + 0.12, 5.0 + i * 0.19, 6.4); g.add(s); }
  for (const s of [-1, 1]) { const cu = rbox(0.25, 5.2, 1.0, plastic(0x55657a, { roughness: 0.9, clearcoat: 0 }), 0.12); cu.position.set(L.room.x0 + 0.3, 4.6, 6.4 + s * 2.6); g.add(cu); }
  g.userData = { door, closet, couch, fridge, strip, stripLight, ceilingLights };
  return g;
}
