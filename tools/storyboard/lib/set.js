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

// The full apartment. Options: closetOpen (radians, 0 = shut, 0.06 = "open a crack"), doorStrip (hallway light under door on/off).
export function makeApartment({ closetOpen = 0.06, doorStrip = true, flapOpen = 0, fridgeNote = true } = {}) {
  const L = LAYOUT;
  const g = new THREE.Group(); g.name = 'APARTMENT';
  const wallMat = matte(C.wall, 0.92);
  const floorTex = woodTexture(6, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(-2, 0, -3); floor.receiveShadow = true; g.add(floor);
  // hallway walls
  const hallLen = L.hall.zOpen - L.hall.zDoor;
  const left = wall(hallLen, L.wallH, wallMat); left.rotation.y = Math.PI / 2; left.position.set(L.hall.x0, L.wallH / 2, (L.hall.zOpen + L.hall.zDoor) / 2); g.add(left);
  const right = wall(hallLen, L.wallH, wallMat); right.rotation.y = -Math.PI / 2; right.position.set(L.hall.x1, L.wallH / 2, (L.hall.zOpen + L.hall.zDoor) / 2); g.add(right);
  const end = wall(L.hall.x1 - L.hall.x0, L.wallH, wallMat); end.position.set(0, L.wallH / 2, L.hall.zDoor - 0.01); g.add(end);
  // living-room walls (front wall with the hallway opening, left wall, right wall)
  const fwL = wall(L.hall.x0 - L.room.x0, L.wallH, wallMat); fwL.position.set((L.room.x0 + L.hall.x0) / 2, L.wallH / 2, L.room.z0); g.add(fwL);
  const fwR = wall(L.room.x1 - L.hall.x1, L.wallH, wallMat); fwR.position.set((L.room.x1 + L.hall.x1) / 2, L.wallH / 2, L.room.z0); g.add(fwR);
  const lw = wall(L.room.z1 - L.room.z0, L.wallH, wallMat); lw.rotation.y = Math.PI / 2; lw.position.set(L.room.x0, L.wallH / 2, (L.room.z0 + L.room.z1) / 2); g.add(lw);
  const rw = wall(L.room.z1 - L.room.z0, L.wallH, wallMat); rw.rotation.y = -Math.PI / 2; rw.position.set(L.room.x1, L.wallH / 2, (L.room.z0 + L.room.z1) / 2); g.add(rw);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), matte(0xd9d4ca)); ceil.rotation.x = Math.PI / 2; ceil.position.set(-2, L.wallH, -3); g.add(ceil);
  // baseboards
  const bb = matte(0xf3efe6, 0.6);
  for (const [w, x, z, ry] of [[hallLen, L.hall.x0 + 0.06, (L.hall.zOpen + L.hall.zDoor) / 2, Math.PI / 2], [hallLen, L.hall.x1 - 0.06, (L.hall.zOpen + L.hall.zDoor) / 2, -Math.PI / 2]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, 0.1), bb); b.position.set(x, 0.2, z); b.rotation.y = ry; b.receiveShadow = true; g.add(b);
  }
  // front door
  const door = makeFrontDoor({ flapOpen }); door.position.set(0, 0, L.door.z + 0.16); g.add(door);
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
  // closet on the hallway's right wall, facing into the hallway (-x)
  const closet = makeClosetDoor({ open: closetOpen }); closet.rotation.y = -Math.PI / 2; closet.position.set(L.closet.x - 0.02, 0, L.closet.z); g.add(closet);
  // couch faces the door
  const couch = makeCouch(); couch.position.set(L.couch.x, 0, L.couch.z); g.add(couch);
  // kitchen corner + fridge to the left of the couch, facing the room (+x)
  const fridge = makeFridge({ note: fridgeNote }); fridge.rotation.y = Math.PI / 2; fridge.position.set(L.fridge.x, 0, L.fridge.z); g.add(fridge);
  const counter = rbox(3.0, 3.6, 5.5, plastic(0xcfc6b2, { roughness: 0.6 }), 0.1); counter.position.set(L.room.x0 + 1.5, 1.8, 2.0); g.add(counter);
  // window with blinds on the left wall (source of the cold moonlight sliver)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.5), emissive(0x2a3a5c, 0.35)); win.rotation.y = Math.PI / 2; win.position.set(L.room.x0 + 0.02, 5.2, 6.5); g.add(win);
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 4), matte(0xcfd3d8)); s.position.set(L.room.x0 + 0.08, 3.6 + i * 0.29, 6.5); g.add(s); }
  g.userData = { door, closet, couch, fridge, strip, stripLight };
  return g;
}
