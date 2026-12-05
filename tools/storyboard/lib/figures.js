// Blocky toy-figure characters built from the series locks (production/locks.txt).
// Units: a standard figure is ~5.25 units tall (legs 2, torso 2, head 1.15). Feet at y = 0.
import * as THREE from 'three';
import { C, plastic, matte, brass, rbox, roundedCylinderGeometry, canvasTexture, shadowed } from './materials.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const HEAD_R = 0.62, HEAD_H = 1.15;

// ---------- face decals (flat printed 2D faces) ----------
function oval(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }

export const FACES = {
  milo(g, w, h) { // big worried oval eyes, thin flat eyebrows, small flat line mouth
    const cy = h * 0.47;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.085;
      oval(g, x, cy, w * 0.03, h * 0.11, '#111');
      oval(g, x - w * 0.008, cy - h * 0.045, w * 0.01, h * 0.03, '#fff');
      g.strokeStyle = '#111'; g.lineWidth = h * 0.028; g.lineCap = 'round';
      g.beginPath(); // worried brows: inner ends raised
      g.moveTo(x - s * w * 0.045, cy - h * 0.2 + h * 0.035); g.lineTo(x + s * w * 0.04, cy - h * 0.2 - h * 0.025); g.stroke();
    }
    g.strokeStyle = '#111'; g.lineWidth = h * 0.03;
    g.beginPath(); g.moveTo(w / 2 - w * 0.035, h * 0.74); g.lineTo(w / 2 + w * 0.035, h * 0.74); g.stroke();
  },
  brody(g, w, h) { // huge open-mouth grin, half-lidded happy eyes
    const cy = h * 0.42;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.09;
      g.fillStyle = '#111';
      g.beginPath(); g.ellipse(x, cy, w * 0.032, h * 0.08, 0, Math.PI, 0, true); g.closePath(); g.fill(); // lower half: half-lidded
      g.strokeStyle = '#111'; g.lineWidth = h * 0.03; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - w * 0.04, cy); g.lineTo(x + w * 0.04, cy); g.stroke();
    }
    // huge open grin (D shape)
    g.fillStyle = '#1a0d0d';
    g.beginPath(); g.moveTo(w / 2 - w * 0.13, h * 0.6); g.lineTo(w / 2 + w * 0.13, h * 0.6);
    g.quadraticCurveTo(w / 2 + w * 0.12, h * 0.93, w / 2, h * 0.93); g.quadraticCurveTo(w / 2 - w * 0.12, h * 0.93, w / 2 - w * 0.13, h * 0.6); g.fill();
    g.fillStyle = '#fff'; g.fillRect(w / 2 - w * 0.115, h * 0.6, w * 0.23, h * 0.06);
    g.fillStyle = '#e0505a'; g.beginPath(); g.ellipse(w / 2, h * 0.86, w * 0.06, h * 0.05, 0, 0, Math.PI * 2); g.fill();
  },
  mom(g, w, h) { // kind tired smile, soft oval eyes (glasses are geometry)
    const cy = h * 0.46;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.085;
      oval(g, x, cy, w * 0.022, h * 0.075, '#222');
      oval(g, x - w * 0.006, cy - h * 0.03, w * 0.007, h * 0.02, '#fff');
      g.strokeStyle = 'rgba(80,50,40,0.6)'; g.lineWidth = h * 0.015; // tired lines
      g.beginPath(); g.arc(x, cy + h * 0.1, w * 0.025, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    }
    g.strokeStyle = '#222'; g.lineWidth = h * 0.028; g.lineCap = 'round';
    g.beginPath(); g.arc(w / 2, h * 0.66, w * 0.06, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  },
};

function faceDecal(drawFn) {
  const tex = canvasTexture(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); drawFn(g, w, h); });
  tex.userData = { draw: drawFn };
  const theta = Math.PI * 0.95;
  const geo = new THREE.CylinderGeometry(HEAD_R + 0.004, HEAD_R + 0.004, HEAD_H * 0.78, 48, 1, true, -theta / 2, theta);
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.36, clearcoat: 0.7, depthWrite: false });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 2;
  m.name = 'FACE';
  return m;
}

// Swap a figure's printed face (for blinks and expressions in animated shots). drawFn(g, w, h) paints the decal,
// like the FACES entries; FACE_VARIANTS has ready-made blinks and expressions. Cheap: only redraws when it changes.
export function setFace(fig, drawFn) {
  const r = fig.userData.rig;
  const m = r && r.head.getObjectByName('FACE');
  if (!m) return fig;
  const tex = m.material.map;
  if (tex.userData.current === drawFn) return fig;
  const c = tex.image, g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height); drawFn(g, c.width, c.height);
  tex.userData.current = drawFn; tex.needsUpdate = true;
  return fig;
}

function closedEyes(g, w, h, cy, dx, lw = 0.03) { // two flat closed-eye lines
  g.strokeStyle = '#111'; g.lineWidth = h * lw; g.lineCap = 'round';
  for (const s of [-1, 1]) { const x = w / 2 + s * w * dx; g.beginPath(); g.moveTo(x - w * 0.035, cy); g.lineTo(x + w * 0.035, cy); g.stroke(); }
}
function strip(draw, keep) { // run a FACES painter, then wipe everything above or below a line (keep: 'mouth' | 'eyes')
  return (g, w, h, cut) => {
    draw(g, w, h);
    g.save(); g.globalCompositeOperation = 'destination-out';
    if (keep === 'mouth') g.fillRect(0, 0, w, h * cut); else g.fillRect(0, h * cut, w, h);
    g.restore();
  };
}
export const FACE_VARIANTS = {
  miloBlink(g, w, h) { strip(FACES.milo, 'mouth')(g, w, h, 0.6); closedEyes(g, w, h, h * 0.49, 0.085);
    g.strokeStyle = '#111'; g.lineWidth = h * 0.028; g.lineCap = 'round';
    for (const s of [-1, 1]) { const x = w / 2 + s * w * 0.085; g.beginPath(); g.moveTo(x - s * w * 0.045, h * 0.305); g.lineTo(x + s * w * 0.04, h * 0.245); g.stroke(); } },
  miloScared(g, w, h) { // eyes wider, brows higher, small open 'o' mouth
    const cy = h * 0.46;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.085;
      oval(g, x, cy, w * 0.036, h * 0.13, '#111'); oval(g, x - w * 0.009, cy - h * 0.05, w * 0.011, h * 0.033, '#fff');
      g.strokeStyle = '#111'; g.lineWidth = h * 0.028; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - s * w * 0.045, cy - h * 0.25 + h * 0.04); g.lineTo(x + s * w * 0.04, cy - h * 0.25 - h * 0.02); g.stroke();
    }
    oval(g, w / 2, h * 0.76, w * 0.022, h * 0.05, '#111');
  },
  miloDeadpan(g, w, h) { // half-lidded unimpressed eyes, flat mouth
    const cy = h * 0.47;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.085;
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(x, cy, w * 0.03, h * 0.08, 0, 0, Math.PI); g.closePath(); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = h * 0.03; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w * 0.04, cy); g.lineTo(x + w * 0.04, cy); g.stroke();
    }
    g.lineWidth = h * 0.03; g.beginPath(); g.moveTo(w / 2 - w * 0.04, h * 0.74); g.lineTo(w / 2 + w * 0.04, h * 0.74); g.stroke();
  },
  brodyBlink(g, w, h) { strip(FACES.brody, 'mouth')(g, w, h, 0.55); closedEyes(g, w, h, h * 0.42, 0.09); },
  brodyConfused(g, w, h) { // one brow up, small flat 'o' mouth
    const cy = h * 0.42;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.09;
      oval(g, x, cy, w * 0.028, h * 0.085, '#111');
      g.strokeStyle = '#111'; g.lineWidth = h * 0.028; g.lineCap = 'round';
      const up = s > 0 ? h * 0.06 : 0;
      g.beginPath(); g.moveTo(x - w * 0.04, cy - h * 0.15 - up); g.lineTo(x + w * 0.04, cy - h * 0.17 - up); g.stroke();
    }
    oval(g, w / 2, h * 0.75, w * 0.035, h * 0.06, '#1a0d0d');
  },
  brodyShock(g, w, h) { // wide round eyes, open mouth
    const cy = h * 0.42;
    for (const s of [-1, 1]) { const x = w / 2 + s * w * 0.09; oval(g, x, cy, w * 0.034, h * 0.1, '#111'); oval(g, x - w * 0.009, cy - h * 0.04, w * 0.01, h * 0.03, '#fff'); }
    g.fillStyle = '#1a0d0d'; g.beginPath(); g.ellipse(w / 2, h * 0.76, w * 0.07, h * 0.13, 0, 0, Math.PI * 2); g.fill();
  },
  brodySad(g, w, h) { // devastated: droopy eyes, frown
    const cy = h * 0.43;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.09;
      oval(g, x, cy, w * 0.026, h * 0.07, '#111');
      g.strokeStyle = '#111'; g.lineWidth = h * 0.028; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - s * w * 0.04, cy - h * 0.13); g.lineTo(x + s * w * 0.04, cy - h * 0.18); g.stroke();
    }
    g.strokeStyle = '#1a0d0d'; g.lineWidth = h * 0.035; g.beginPath(); g.arc(w / 2, h * 0.86, w * 0.06, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
  },
};
FACE_VARIANTS.milo = FACES.milo; FACE_VARIANTS.brody = FACES.brody; FACE_VARIANTS.mom = FACES.mom;

// ---------- limbs ----------
// A limb hangs from a pivot at its top. segs: [{h, color, mat?}] from top to bottom. Optional block hand / foot.
function limb(segs, { w = 1, d = 1, hand = null, foot = null } = {}) {
  const pivot = new THREE.Group();
  let y = 0;
  for (const s of segs) {
    const m = rbox(w, s.h, d, s.mat || plastic(s.color), 0.1);
    m.position.y = y - s.h / 2;
    pivot.add(m);
    y -= s.h;
  }
  if (hand) { // simple square block hand
    const hm = rbox(w * 0.78, 0.42, d * 0.78, plastic(hand), 0.1);
    hm.position.y = y - 0.19; pivot.add(hm); y -= 0.38;
  }
  if (foot) {
    const fm = rbox(w * 1.02, 0.16, d * 1.18, foot.mat || plastic(foot.color, { roughness: 0.5 }), 0.06);
    fm.position.set(0, y - 0.04, 0.08); pivot.add(fm);
  }
  pivot.userData.length = -y;
  return pivot;
}

function head(skin, face) {
  const hg = new THREE.Group();
  const h = shadowed(new THREE.Mesh(roundedCylinderGeometry(HEAD_R, HEAD_H, 0.16), plastic(skin)));
  hg.add(h);
  if (face) { const f = faceDecal(face); f.position.y = -0.02; hg.add(f); }
  return hg;
}

function assemble({ name, skin, face, torso, armSegs, legSegs, hand, feet, extras }) {
  const root = new THREE.Group(); root.name = name;
  const body = new THREE.Group(); root.add(body);
  const T = torso || {};
  // torso
  const tor = rbox(2, 2, 1, T.mat || plastic(T.color), 0.12);
  tor.position.y = 3; body.add(tor);
  if (T.decal) { T.decal(tor); }
  // head
  const hd = head(skin, face); hd.position.y = 4 + 0.08 + HEAD_H / 2; body.add(hd);
  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const a = limb(armSegs, { hand });
    a.position.set(s * 1.5, 3.95, 0); body.add(a); arms.push(a);
  }
  // legs
  const legs = [];
  for (const [i, s] of [-1, 1].entries()) {
    const l = limb(legSegs, { foot: feet ? feet[i] : null });
    l.position.set(s * 0.5, 2, 0); body.add(l); legs.push(l);
  }
  // facing +z, the character's own RIGHT side is at -x (screen left)
  const rig = { root, body, head: hd, armR: arms[0], armL: arms[1], legR: legs[0], legL: legs[1], torso: tor };
  if (extras) extras(rig);
  root.userData.rig = rig;
  return root;
}

// ---------- characters ----------
export function makeMilo() {
  return assemble({
    name: 'MILO', skin: C.miloSkin, face: FACES.milo,
    torso: { color: C.hoodie, decal: (tor) => { // hood down: a rolled hood behind the neck + front pocket
      const hood = rbox(1.7, 0.45, 0.75, plastic(C.hoodie), 0.2); hood.position.set(0, 1.02, -0.22); tor.add(hood);
      const pocket = rbox(1.2, 0.5, 0.06, plastic(0x36383d), 0.04); pocket.position.set(0, -0.55, 0.51); tor.add(pocket);
    } },
    armSegs: [{ h: 1.72, color: C.hoodie }], hand: C.miloSkin,
    legSegs: [{ h: 1.62, color: C.joggers }, { h: 0.38, color: C.sock }],
    extras: (r) => { // messy black molded hair with a short fringe
      const hairMat = plastic(C.miloHair, { roughness: 0.3 });
      const cap = shadowed(new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hairMat));
      cap.scale.set(1, 0.55, 1); cap.position.y = HEAD_H / 2 - 0.12; r.head.add(cap);
      const band = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(HEAD_R * 1.06, HEAD_R * 1.06, 0.3, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76), hairMat));
      band.position.y = HEAD_H / 2 - 0.25; r.head.add(band);
      for (let i = -2; i <= 2; i++) { // fringe spikes
        const sp = rbox(0.24, 0.32, 0.18, hairMat, 0.07);
        sp.position.set(i * 0.2, HEAD_H / 2 - 0.2 - Math.abs(i) * 0.02, HEAD_R * 0.98); sp.rotation.z = i * 0.12; sp.rotation.x = -0.3; r.head.add(sp);
      }
      for (let i = 0; i < 7; i++) { // messy tufts on top
        const t = rbox(0.28, 0.2, 0.28, hairMat, 0.08);
        const a = i * 0.9; t.position.set(Math.cos(a) * 0.32, HEAD_H / 2 + 0.12, Math.sin(a) * 0.3 - 0.05); t.rotation.set(0.3 * Math.sin(a), a, 0.25); r.head.add(t);
      }
    },
  });
}

export function makeBrody({ sandals = true } = {}) {
  const fig = assemble({
    name: 'BRODY', skin: C.brodySkin, face: FACES.brody,
    torso: { color: C.tee, decal: (tor) => { // plain nugget-shaped graphic
      const tex = canvasTexture(256, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.fillStyle = '#b8741c';
        g.beginPath(); g.moveTo(60, 120); g.bezierCurveTo(50, 50, 140, 40, 175, 80); g.bezierCurveTo(215, 110, 205, 190, 150, 200); g.bezierCurveTo(90, 215, 65, 180, 60, 120); g.fill();
        g.fillStyle = 'rgba(255,220,140,0.5)'; g.beginPath(); g.ellipse(110, 95, 30, 14, -0.4, 0, Math.PI * 2); g.fill();
      });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.5, clearcoat: 0.4 }));
      p.position.set(0, 0.1, 0.505); tor.add(p);
    } },
    armSegs: [{ h: 0.62, color: C.tee }, { h: 1.1, color: C.brodySkin }], hand: C.brodySkin,
    legSegs: [{ h: 1.15, color: C.shorts }, { h: 0.85, color: C.brodySkin }],
    feet: sandals ? [{ color: C.sandalBlue }, { color: C.sandalGreen }] : null,
    extras: (r) => {
      // bright orange molded beanie
      const bm = plastic(C.beanie, { roughness: 0.55, clearcoat: 0.2 });
      const dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), bm));
      dome.scale.set(1, 0.85, 1); dome.position.y = HEAD_H / 2 - 0.2; r.head.add(dome);
      const cuff = shadowed(new THREE.Mesh(roundedCylinderGeometry(HEAD_R * 1.12, 0.36, 0.1), bm));
      cuff.position.y = HEAD_H / 2 - 0.22; r.head.add(cuff);
      // ribbing lines on cuff
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.02), plastic(0xe05a0c, { roughness: 0.6 }));
        rib.position.set(Math.sin(a) * HEAD_R * 1.13, HEAD_H / 2 - 0.22, Math.cos(a) * HEAD_R * 1.13); rib.rotation.y = a; r.head.add(rib);
      }
      // bright orange wristband on his RIGHT wrist (character's right = screen left when facing camera = -x)
      const wb = rbox(1.08, 0.22, 1.08, plastic(C.beanie, { roughness: 0.6 }), 0.06);
      wb.position.y = -1.6; r.armR.add(wb);
    },
  });
  fig.scale.set(1.1, 1.08, 1.1); // tall, broad
  return fig;
}

export function makeMom() {
  return assemble({
    name: 'MOM', skin: C.momSkin, face: FACES.mom,
    torso: { color: C.cardigan, mat: plastic(C.cardigan, { roughness: 0.75, clearcoat: 0.1 }), decal: (tor) => {
      const tee = rbox(0.6, 1.9, 0.08, plastic(C.momTee), 0.03); tee.position.set(0, 0, 0.49); tor.add(tee);
      const strap = rbox(0.12, 2.4, 0.12, plastic(0x7a5530), 0.04); strap.position.set(0.25, 0.1, 0.56); strap.rotation.z = 0.62; tor.add(strap);
    } },
    armSegs: [{ h: 1.72, mat: plastic(C.cardigan, { roughness: 0.75, clearcoat: 0.1 }) }], hand: C.momSkin,
    legSegs: [{ h: 1.85, color: C.jeans }, { h: 0.15, color: 0x5a4636 }],
    extras: (r) => {
      const hm = plastic(C.momHair, { roughness: 0.4 });
      for (let i = 0; i < 26; i++) { // short curly auburn hair
        const a = (i / 26) * Math.PI * 2, ring = i % 3;
        const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hm));
        const rr = HEAD_R * (0.85 + ring * 0.12);
        const yy = HEAD_H / 2 + 0.05 - ring * 0.18;
        if (Math.cos(a) > 0.55 && ring > 0) continue; // keep the face clear
        ball.position.set(Math.sin(a) * rr, yy, Math.cos(a) * rr * (ring ? 1 : 0.6)); r.head.add(ball);
      }
      const top = shadowed(new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 0.95, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hm));
      top.scale.y = 0.5; top.position.y = HEAD_H / 2 - 0.02; r.head.add(top);
      // round black glasses
      const gm = plastic(0x111111);
      for (const s of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 32), gm);
        ring.position.set(s * 0.21, 0.0, HEAD_R + 0.03); r.head.add(ring);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), gm); bridge.position.set(0, 0.03, HEAD_R + 0.04); r.head.add(bridge);
      // tan shoulder purse on her left hip
      const purse = rbox(0.8, 0.6, 0.3, plastic(C.purse), 0.1); purse.position.set(1.1, 1.9, 0.35); r.body.add(purse);
    },
  });
}

// The Late Guest: twice a figure's height, stooping, door-shaped torso, navy blazer, putty-gray, peephole face.
export function makeGuest() {
  const root = new THREE.Group(); root.name = 'GUEST';
  const skin = matte(C.guestSkin, 0.9);
  const blazer = plastic(C.blazer, { roughness: 0.6, clearcoat: 0.15 });
  const body = new THREE.Group(); root.add(body);
  // long legs
  for (const s of [-1, 1]) {
    const l = rbox(0.75, 4.6, 0.75, matte(0x23263a, 0.7), 0.1); l.position.set(s * 0.55, 2.3, 0); body.add(l);
  }
  // door-shaped torso, slightly too-small blazer
  const tor = rbox(2.3, 4.0, 0.62, blazer, 0.08); tor.position.y = 6.6; body.add(tor);
  const panelMat = plastic(0x141b33, { roughness: 0.6 });
  for (const [y, h] of [[0.85, 1.6], [-0.95, 1.6]]) { // door panels
    const p = rbox(1.5, h, 0.06, panelMat, 0.03); p.position.set(0, y, 0.32); tor.add(p);
  }
  for (let i = 0; i < 3; i++) { const b = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), brass())); b.position.set(0.7, 0.6 - i * 0.45, 0.36); tor.add(b); }
  // arms with extra-long fingers (one joint too many)
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 1.45, 8.4, 0); body.add(a);
    const sleeve = rbox(0.6, 3.4, 0.6, blazer, 0.08); sleeve.position.y = -1.7; a.add(sleeve);
    const hand = rbox(0.5, 0.45, 0.5, skin, 0.08); hand.position.y = -3.6; a.add(hand);
    for (let f = 0; f < 3; f++) {
      let y = -3.85; const x = (f - 1) * 0.15;
      for (let j = 0; j < 4; j++) { const seg = rbox(0.1, 0.42, 0.1, skin, 0.04); seg.position.set(x, y - 0.21, 0); a.add(seg); y -= 0.45; }
    }
    arms.push(a);
  }
  // head: blank putty-gray cylinder (no face decal) with one brass peephole
  const hd = new THREE.Group(); hd.position.y = 9.25; body.add(hd);
  hd.add(shadowed(new THREE.Mesh(roundedCylinderGeometry(HEAD_R * 1.05, HEAD_H * 1.1, 0.16), skin)));
  const ph = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 32), brass()));
  ph.rotation.x = Math.PI / 2; ph.position.set(0, 0.05, HEAD_R * 1.05); hd.add(ph);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, metalness: 0.2, roughness: 0.05, clearcoat: 1 }));
  lens.position.set(0, 0.05, HEAD_R * 1.05 + 0.065); hd.add(lens);
  body.rotation.x = 0.12; // stoop
  hd.rotation.x = 0.2;
  root.userData.rig = { root, body, head: hd, armL: arms[0], armR: arms[1], torso: tor };
  return root;
}

// Pose helpers (radians). Rigs face +z. A NEGATIVE x rotation swings a hanging limb FORWARD (toward +z, e.g. raising
// an arm in front of the chest or lifting a leg to sit); positive x swings it backward. Negative head x tips the chin up.
// z rotation swings a limb out to the side. For animation, see lib/anim.js (poseAt, walk, breathe, blinks).
export function pose(fig, p = {}) {
  const r = fig.userData.rig;
  const set = (o, v) => { if (o && v) o.rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); };
  set(r.armL, p.armL); set(r.armR, p.armR); set(r.legL, p.legL); set(r.legR, p.legR);
  if (p.head) set(r.head, p.head);
  if (p.body) set(r.body, p.body);
  return fig;
}

// ================================================================================================================
// The Late Guest, HERO model (Part 3 look test, first on-screen reveal). ADDITIVE: makeGuest() above is unchanged, so
// every Part 1 / Part 2 caller renders exactly as before. Built to the MONSTER LOCK point by point (bible section 6):
//   - towering, about twice a figure's height: 10.27 upright (1.96 x the standard 5.25), ~10.0 at the default stoop;
//   - stooping: the upper body pitches forward from the hips (rig.body) and the head nods forward on its neck (rig.head);
//   - a broad, flat torso shaped like a door: a 2.8 x 4.8 x 0.72 putty-gray slab (door proportions) with molded raised
//     door panels; the legs are short for its height (4.0) so the long part of it is the door;
//   - matte putty-gray unpainted-toy skin (roughness 0.9), everywhere the blazer doesn't cover (legs included);
//   - a dark-navy blazer ONE SIZE TOO SMALL: the hem rides up over the torso's lower door panel, the sleeves stop well
//     short of the wrists (bare gray forearms), the fronts can't close (lapels open on a gray V), strain creases;
//   - tiny brass buttons (three, r 0.06) on the closure line;
//   - three extra-long gray fingers per hand, each with ONE JOINT TOO MANY: four segments (three crease joints plus the
//     knuckle), every joint a pivot so they can curl;
//   - a blank putty-gray cylinder head (a toy head with its face decal missing: nothing printed on it) with one small
//     round brass door peephole sunk in where the face should be (a low brass flange with the lens recessed inside it,
//     the plastic around it dimpled, with a few faint stress marks, painted into the head's own texture).
// Not Slender Man (bible section 13): broad (door-wide), short-legged and putty-gray, never thin, black-suited or
// white-faced; and the head is a toy cylinder, never a box with a lens.
// RIG (faces +z; the character's RIGHT side is -x, as assemble()): root -> legR / legL (hip pivots at y 4.0) and body
// (the stoop pivot at the hips) -> torso, blazer, armR / armL (shoulder pivots) -> wristR / wristL (the hand) ->
// fingersR / fingersL: [3][4] joint pivots (j0 = the knuckle); body -> neck (the head's base) -> head (rig.head, the
// group that nods). rig.peephole.userData.setOpen(k): 1 = open lens (faint cold gleam + catchlight), 0 = the blink.
// pose(guest, {...}) works on it (armL / armR / legL / legR / head / body). arm.userData.length = shoulder -> hand centre.
// OPTIONS: { stoop = 0.2 (rad, hips), neck = 0.32 (rad, head nod), headFwd = 0.18, legs = 'putty' | 'trousers',
//   curl = 0.22 (the resting finger curl), fingerW = 0.16 }
export const GUEST_HERO = {
  hipY: 4.0, torso: { w: 2.8, h: 4.8, d: 0.72 }, blazer: { w: 2.96, d: 0.88, hem: 1.45, top: 4.84, vBot: 3.15 },
  shoulder: { x: 1.9, y: 4.66 }, sleeve: 2.75, forearm: [2.55, 3.6], wristY: 3.56, hand: { w: 0.78, h: 0.62, d: 0.6 },
  fingerX: [-0.25, 0, 0.25], fingerSegs: [0.52, 0.49, 0.46, 0.44], head: { r: 0.74, h: 1.37, gap: 0.1 }, peepY: 0.06,
};

// The brass peephole sunk into the Guest's head, built facing +z with its origin ON the head's front surface: a low,
// slightly domed brass door-viewer flange (outer r 0.2, 0.036 proud at its inner lip) whose inner wall drops into a dark
// well, and a shallow glass lens dome down in the well (r 0.075, its crown 0.024 below the lip: sunk in) with a
// catchlight. The dimple and stress marks in the plastic around it are painted into the head's own texture
// (guestHeadTexture), so they light and shadow exactly like the head.
// OPTIONS (Part 3 production, additive; the defaults build exactly the look-test peephole):
//   glow (default true): the lens's faint cold emissive gleam (0.3). glow: false = plain dark glass, no emissive at all
//     (CHECK-v2 section 5: a glowing lens drifts toward a one-eyed game entity / a camera lens).
//   catchlight (default 1): the painted catchlight's brightness (0 hides it); catchR (default 0.012) its radius.
export function makeHeadPeephole({ glow = true, catchlight = 1, catchR = 0.012 } = {}) {
  const g = new THREE.Group(); g.name = 'PEEPHOLE_HEAD';
  const prof = [[0.2, -0.03], [0.199, 0.0], [0.194, 0.012], [0.184, 0.02], [0.165, 0.026], [0.145, 0.03], [0.128, 0.034], [0.118, 0.036], [0.11, 0.031], [0.104, 0.014], [0.1, -0.02]];
  const flMat = brass(); flMat.side = THREE.DoubleSide;
  const flange = shadowed(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 64), flMat));
  flange.rotation.x = Math.PI / 2; g.add(flange); // lathe axis (y) -> +z, out of the face
  const well = new THREE.Mesh(new THREE.CircleGeometry(0.102, 40), new THREE.MeshBasicMaterial({ color: 0x030303 }));
  well.position.z = -0.012; g.add(well);
  const lensMat = glow
    ? new THREE.MeshPhysicalMaterial({ color: 0x0b0f16, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x8aa0c4, emissiveIntensity: 0.3 })
    : new THREE.MeshPhysicalMaterial({ color: 0x07090c, roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x000000, emissiveIntensity: 0 });
  const LR = 0.11, LT = Math.asin(0.075 / LR);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(LR, 40, 12, 0, Math.PI * 2, 0, LT), lensMat);
  lens.rotation.x = Math.PI / 2; lens.position.z = 0.012 - LR; g.add(lens); // crown at z 0.012 (the flange lip is 0.036)
  const cat = new THREE.Mesh(new THREE.CircleGeometry(catchR, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.4 * catchlight) }));
  cat.position.set(-0.022, 0.026, 0.01); cat.visible = catchlight > 0; g.add(cat);
  const base = { color: lensMat.color.clone(), em: lensMat.emissiveIntensity };
  g.userData = {
    flange, lens, catchlight: cat, well,
    setOpen(k) {
      k = Math.max(0, Math.min(1, k));
      lensMat.color.copy(base.color).multiplyScalar(k); lensMat.emissiveIntensity = base.em * k;
      lensMat.roughness = 0.05 + 0.9 * (1 - k); lensMat.clearcoat = k; lensMat.specularIntensity = k;
      cat.visible = k > 0.5 && catchlight > 0;
    },
  };
  return g;
}

// The Guest's head skin as a texture (u around the cylinder with the front at u 0.5, v up its height, ~440 px per unit
// both ways): flat putty-gray, plus a soft dimple where the plastic is pressed in around the peephole and a few faint,
// short, DARK strain hairlines running around the dimple (never radial or light: a light radial ring reads as lashes).
// Use with guestHeadGeometry (which carries the matching UVs).
// Part 3 options (additive; the defaults paint exactly the look-test texture): fill (the putty-gray base, a CSS colour);
// seam (default false): a toy's faint mold part line down both sides (u 0.25 / 0.75) that also runs across the round top
// cap (the cap samples the texture's top row by angle), so a close-up reads as a moulded toy cylinder, never a box.
export function guestHeadTexture({ r = GUEST_HERO.head.r, h = GUEST_HERO.head.h, peepY = GUEST_HERO.peepY, fill = '#8d8a85', seam = false } = {}) {
  const W = 2048, H = Math.round(W * h / (2 * Math.PI * r)), S = W / (2 * Math.PI * r);
  return canvasTexture(W, H, (c, w, hh) => {
    c.fillStyle = fill; c.fillRect(0, 0, w, hh);
    if (seam) for (const u of [0.25, 0.75]) { // the part line: a hair-thin darker groove with a lighter lip beside it
      c.fillStyle = 'rgba(70,67,62,0.55)'; c.fillRect(w * u - 1.5, 0, 3, hh);
      c.fillStyle = 'rgba(178,174,166,0.35)'; c.fillRect(w * u + 1.5, 0, 2, hh);
    }
    const cx = w / 2, cy = (1 - (h / 2 + peepY) / h) * hh;
    const rg = c.createRadialGradient(cx, cy, S * 0.19, cx, cy, S * 0.36);
    rg.addColorStop(0, 'rgba(52,49,45,0.6)'); rg.addColorStop(0.4, 'rgba(70,67,62,0.28)'); rg.addColorStop(1, 'rgba(70,67,62,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, S * 0.36, 0, Math.PI * 2); c.fill();
    let seed = 41; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    c.lineCap = 'round';
    for (const a0 of [0.35, 1.5, 2.2, 3.4, 4.3, 5.6]) { // a few short, irregular stress marks: DARK hairlines that run
      // AROUND the dimple (strain rings in pressed plastic), never radial and never light (a light radial ring reads as lashes)
      const rr = S * (0.22 + rnd() * 0.08); let th = a0 + rnd() * 0.3, x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr;
      let a = th + Math.PI / 2 * (rnd() < 0.5 ? 1 : -1);
      const len = S * (0.04 + rnd() * 0.06), n = 6;
      c.strokeStyle = 'rgba(66,62,57,0.3)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < n; k++) { a += (rnd() - 0.5) * 0.5; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; c.lineTo(x, y); }
      c.stroke();
    }
  });
}
export function guestHeadGeometry({ r = GUEST_HERO.head.r, h = GUEST_HERO.head.h } = {}) {
  const geo = roundedCylinderGeometry(r, h, 0.18, 96);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const u = Math.hypot(x, z) < 1e-6 ? 0.5 : 0.5 + Math.atan2(x, z) / (2 * Math.PI);
    uv.setXY(i, u, (y + h / 2) / h);
  }
  uv.needsUpdate = true;
  return geo;
}

function guestFinger(skin, crease, fw, segs) {
  const joints = [];
  let parent = null;
  segs.forEach((len, i) => {
    const j = new THREE.Group(); j.name = `J${i}`;
    if (parent) { j.position.y = -segs[i - 1]; parent.add(j); }
    const tip = i === segs.length - 1;
    const s = rbox(fw * (tip ? 0.84 : 1), len - 0.04, fw * (tip ? 0.84 : 1), skin, tip ? 0.066 : 0.045);
    s.position.y = -len / 2 - 0.02; j.add(s);
    const band = rbox(fw * 1.16, 0.055, fw * 1.16, crease, 0.022); // the joint crease (the knuckle at j0)
    band.position.y = -0.006; j.add(band);
    joints.push(j); parent = j;
  });
  return joints; // joints[0] is the root (add it to the hand)
}

// Part 3 finger (makeGuestHero({ jointCaps: true })): the same four-segment, three-crease finger, but closed for close-ups:
// each segment runs the full length from its joint (no 0.04 gap), every joint carries a round skin cap along the curl
// axis (x) of the finger's own thickness, so a curl of any size shows a rounded knuckle, never a gap between blocks,
// and the segments taper toward the tip (taper[i] x the finger width).
function guestFingerP3(skin, crease, fw, segs, taper = [1, 0.95, 0.9, 0.82]) {
  const joints = [];
  let parent = null;
  segs.forEach((len, i) => {
    const j = new THREE.Group(); j.name = `J${i}`;
    if (parent) { j.position.y = -segs[i - 1]; parent.add(j); }
    const w = fw * taper[i], tip = i === segs.length - 1;
    const s = rbox(w, len + (tip ? 0 : 0.02), w, skin, tip ? Math.min(0.07, w * 0.45) : 0.045);
    s.position.y = -len / 2 - (tip ? 0 : -0.01); j.add(s);
    const capR = (i ? fw * taper[i - 1] : w) * 0.5;
    const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(capR, capR, w * 0.97, 20), skin)); cap.rotation.z = Math.PI / 2; cap.name = 'KNUCKLE_CAP'; j.add(cap);
    const band = rbox(w * 1.1, 0.04, w * 1.1, crease, 0.018); band.position.y = -0.012; j.add(band); // the joint crease
    joints.push(j); parent = j;
  });
  return joints;
}

// A hand block narrowed toward the wrist (the top, +y) and a hair thinner there, so the hand tapers into the forearm
// instead of reading as a cube: x (across the fingers) 1 -> wristX at the wrist, z (thickness) 1 -> wristZ.
function taperedHandGeometry(w, h, d, r, wristX = 0.8, wristZ = 0.86) {
  const geo = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = THREE.MathUtils.clamp(p.getY(i) / h + 0.5, 0, 1); // 0 at the knuckle end, 1 at the wrist
    p.setX(i, p.getX(i) * THREE.MathUtils.lerp(1, wristX, k)); p.setZ(i, p.getZ(i) * THREE.MathUtils.lerp(1, wristZ, k));
  }
  geo.computeVertexNormals();
  return geo;
}

// PART 3 OPTIONS (additive: every default below builds exactly the look-test model, so LOOK-*.js render unchanged).
// GUEST_P3 (below) is the production set, used by lib/ep03-set.js makeGuestP3().
//   skin (hex, default C.guestSkin): the putty-gray; headFill (CSS colour) the head texture's base; seam: the head's mold line.
//   lens: 'glow' (default, the look test's faint cold emissive) | 'glass' (dark glass, no emissive, a small catchlight;
//     catchlight / catchR scale and size it).
//   blazer / lapel (hex): the blazer shell and lapel colours (default C.blazer / 0x24305a); sheen (0..1, default 0): a
//     soft fabric sheen (MeshPhysical sheen, cold navy) that rims the blazer at grazing angles so it reads navy, not black,
//     at night; sheenColor.
//   knees (default false): each leg splits at mid-height into thigh + shin on a knee pivot (leg.userData.knee; rotate its
//     x: + swings the shin back), with a round knee cap so a bend shows no gap.
//   elbows (default false): each arm splits just inside the too-short cuff (2.6 below the shoulder) on an elbow pivot
//     (arm.userData.elbow; + x bends the forearm toward the palm side), with a gray cap inside the sleeve mouth;
//     arm.userData.upper = 2.6, arm.userData.lower = the elbow -> wrist distance.
//   hands: 'block' (default) | 'tapered' (the hand narrows into the wrist, three knuckle bumps across its back).
//   jointCaps (default false): closed, tapering fingers (guestFingerP3): no gap between segments at any curl.
//   neckLift (default 0): raises the head's pivot above the collar so a head tipped back on a deep stoop clears it.
export function makeGuestHero({ stoop = 0.2, neck = 0.32, headFwd = 0.18, legs = 'putty', curl = 0.22, fingerW = 0.16,
  skin: skinCol = null, headFill = '#8d8a85', seam = false, lens = 'glow', catchlight = 1, catchR = 0.012,
  blazer: blazerCol = null, lapel: lapelCol = null, sheen = 0, sheenColor = 0x6a7fbf, knees = false, elbows = false,
  hands = 'block', jointCaps = false, neckLift = 0 } = {}) {
  const G = GUEST_HERO;
  const root = new THREE.Group(); root.name = 'GUEST_HERO';
  const skin = matte(skinCol ?? C.guestSkin, 0.9);
  const crease = matte(0x6a6762, 0.9);
  const panelEdge = matte(0x76736e, 0.92);
  const sheenX = sheen > 0 ? { extra: { sheen, sheenColor: new THREE.Color(sheenColor), sheenRoughness: 0.55 } } : {};
  const blazerMat = plastic(blazerCol ?? C.blazer, { roughness: 0.6, clearcoat: 0.15, ...sheenX });
  const lapelMat = plastic(lapelCol ?? 0x24305a, { roughness: 0.5, clearcoat: 0.2, ...sheenX });
  const seamMat = matte(0x0c1022, 0.8);
  const legMat = legs === 'trousers' ? matte(0x23263a, 0.7) : skin;
  // ---- legs (rigid blocks on hip pivots; knees: optional)
  const legArr = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.75, G.hipY, 0); root.add(l);
    if (!knees) { const m = rbox(1.0, G.hipY, 0.82, legMat, 0.1); m.position.y = -G.hipY / 2; l.add(m); }
    else {
      const KY = G.hipY / 2;
      const th = rbox(1.0, KY + 0.06, 0.82, legMat, 0.1); th.position.y = -KY / 2 + 0.03; l.add(th);
      const kn = new THREE.Group(); kn.name = 'KNEE'; kn.position.y = -KY; l.add(kn);
      const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.98, 28), legMat)); cap.rotation.z = Math.PI / 2; kn.add(cap);
      const sh = rbox(1.0, KY, 0.82, legMat, 0.1); sh.position.y = -KY / 2; kn.add(sh);
      const kc = rbox(1.04, 0.04, 0.86, crease, 0.02); kc.position.y = -0.02; kn.add(kc);
      l.userData.knee = kn; l.userData.thigh = KY; l.userData.shin = KY;
    }
    l.userData.length = G.hipY; legArr.push(l);
  }
  // ---- body: the stoop pivot at the hips
  const body = new THREE.Group(); body.name = 'BODY'; body.position.y = G.hipY; root.add(body);
  const T = G.torso;
  const tor = rbox(T.w, T.h, T.d, skin, 0.1); tor.position.y = T.h / 2; body.add(tor);
  // molded door panels on the gray torso (raised, with a darker edge): the lower one shows under the riding-up hem
  for (const [y, h] of [[3.35, 2.4], [0.78, 1.0]]) {
    const edge = rbox(1.94, h + 0.06, 0.03, panelEdge, 0.02); edge.position.set(0, y - T.h / 2, T.d / 2 + 0.005); tor.add(edge);
    const p = rbox(1.84, h - 0.04, 0.06, skin, 0.025); p.position.set(0, y - T.h / 2, T.d / 2 + 0.02); tor.add(p);
  }
  // ---- the blazer, one size too small
  const B = G.blazer, bh = B.top - B.hem;
  const blazer = new THREE.Group(); blazer.name = 'BLAZER'; body.add(blazer);
  const shell = rbox(B.w, bh, B.d, blazerMat, 0.1); shell.position.y = B.hem + bh / 2; blazer.add(shell);
  const fz = B.d / 2; // the blazer's front face
  const vTop = B.top - 0.02, vBot = B.vBot, vHalf = 0.6;
  { // the gray V where the fronts can't close (the torso showing between the lapels)
    const sh = new THREE.Shape(); sh.moveTo(-vHalf, vTop); sh.lineTo(vHalf, vTop); sh.lineTo(0, vBot); sh.closePath();
    const v = new THREE.Mesh(new THREE.ShapeGeometry(sh), skin); v.position.z = fz + 0.004; v.receiveShadow = true; blazer.add(v);
  }
  const vLen = Math.hypot(vHalf, vTop - vBot), vAng = Math.atan2(vHalf, vTop - vBot);
  for (const s of [-1, 1]) { // lapels along the V's edges
    const lp = rbox(0.34, vLen, 0.07, lapelMat, 0.03);
    const nx = Math.cos(vAng), ny = -Math.sin(vAng); // outward normal of the right edge
    lp.position.set(s * (vHalf / 2 + nx * 0.17), (vTop + vBot) / 2 + ny * 0.17, fz + 0.025); lp.rotation.z = -s * vAng; blazer.add(lp);
  }
  const collar = rbox(1.55, 0.3, 0.5, lapelMat, 0.08); collar.position.set(0, B.top + 0.02, -0.16); blazer.add(collar);
  const closure = rbox(0.03, vBot - B.hem - 0.04, 0.02, seamMat, 0.01); closure.position.set(0, (vBot + B.hem) / 2, fz + 0.006); blazer.add(closure);
  const buttons = [];
  for (let i = 0; i < 3; i++) { // tiny brass buttons, with strain creases pulling out from each
    const y = vBot - 0.3 - i * 0.42;
    const b = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), brass())); b.position.set(0.1, y, fz + 0.03); b.scale.z = 0.6; blazer.add(b); buttons.push(b);
    for (const s of [-1, 1]) { const cr = rbox(0.42, 0.026, 0.016, seamMat, 0.008); cr.position.set(0.1 + s * 0.3, y + 0.05, fz + 0.006); cr.rotation.z = s * 0.28; blazer.add(cr); }
  }
  for (const s of [-1, 1]) { const flap = rbox(0.72, 0.09, 0.05, lapelMat, 0.02); flap.position.set(s * 0.86, B.hem + 0.5, fz + 0.02); blazer.add(flap); }
  const welt = rbox(0.46, 0.07, 0.04, lapelMat, 0.015); welt.position.set(0.98, B.top - 0.75, fz + 0.015); blazer.add(welt); // breast pocket, his left
  const hemLine = rbox(B.w - 0.1, 0.035, 0.02, seamMat, 0.01); hemLine.position.set(0, B.hem + 0.09, fz + 0.004); blazer.add(hemLine);
  // ---- arms: too-short sleeves, bare gray forearms, block hands, three long fingers with a joint too many
  const arms = [], wrists = [], fingers = [];
  const EY = 2.6; // the elbow pivot (elbows: true), 0.1 inside the sleeve's mouth (the sleeve ends at 2.7)
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * G.shoulder.x, G.shoulder.y, 0); body.add(a);
    const sleeve = rbox(0.8, G.sleeve, 0.8, blazerMat, 0.09); sleeve.position.y = 0.05 - G.sleeve / 2; a.add(sleeve);
    const cuff = rbox(0.84, 0.05, 0.84, seamMat, 0.02); cuff.position.y = 0.05 - G.sleeve + 0.22; a.add(cuff);
    let low = a, off = 0; // the forearm's parent and the parent's offset below the shoulder
    if (elbows) {
      const el = new THREE.Group(); el.name = 'ELBOW'; el.position.y = -EY; a.add(el); low = el; off = EY;
      const ec = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.56, 24), skin)); ec.rotation.z = Math.PI / 2; el.add(ec);
      a.userData.elbow = el; a.userData.upper = EY; a.userData.lower = G.wristY - EY;
    }
    const fa = rbox(0.58, G.forearm[1] - G.forearm[0], 0.58, skin, 0.08); fa.position.y = -(G.forearm[0] + G.forearm[1]) / 2 + off; low.add(fa);
    const w = new THREE.Group(); w.name = 'WRIST'; w.position.y = -G.wristY + off; low.add(w);
    const wc = rbox(0.64, 0.05, 0.64, crease, 0.02); wc.position.y = 0.0; w.add(wc); // the wrist crease (forearm | hand)
    const H = G.hand;
    let hand;
    if (hands === 'tapered') {
      hand = shadowed(new THREE.Mesh(taperedHandGeometry(H.w, H.h, H.d, 0.09), skin)); hand.position.y = -H.h / 2 - 0.01; w.add(hand);
      for (const x of G.fingerX) { // knuckle bumps across the back of the hand (+z: the curl closes toward -z, the palm)
        const kb = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), skin)); kb.scale.set(1.05, 0.8, 0.55); kb.position.set(x, -H.h + 0.1, H.d / 2 - 0.02); w.add(kb);
      }
    } else { hand = rbox(H.w, H.h, H.d, skin, 0.09); hand.position.y = -H.h / 2 - 0.01; w.add(hand); }
    const fs = G.fingerX.map((x) => { const j = jointCaps ? guestFingerP3(skin, crease, fingerW, G.fingerSegs) : guestFinger(skin, crease, fingerW, G.fingerSegs); j[0].position.set(x, -H.h + 0.01, 0); w.add(j[0]); return j; });
    a.userData.length = G.wristY + H.h / 2;
    arms.push(a); wrists.push(w); fingers.push(fs);
  }
  // ---- neck + head: a blank putty-gray toy cylinder with the brass peephole sunk in where the face should be
  const HD = G.head;
  const neckG = new THREE.Group(); neckG.name = 'NECK'; neckG.position.set(0, T.h + HD.gap + neckLift, 0); body.add(neckG);
  const hd = new THREE.Group(); hd.name = 'HEAD'; neckG.add(hd);
  const headTex = (headFill === '#8d8a85' && !seam) ? guestHeadTexture(HD) : guestHeadTexture({ ...HD, fill: headFill, seam });
  const skull = shadowed(new THREE.Mesh(guestHeadGeometry(HD), matte(0xffffff, 0.9, { map: headTex }))); skull.position.y = HD.h / 2; hd.add(skull);
  const ph = lens === 'glass' ? makeHeadPeephole({ glow: false, catchlight, catchR }) : makeHeadPeephole();
  ph.position.set(0, HD.h / 2 + G.peepY, HD.r); hd.add(ph);
  // ---- default stance: the stoop
  body.rotation.x = stoop;
  neckG.position.z = headFwd; hd.rotation.x = neck;
  // arms hang straight down (the stoop cancelled), twisted so the fingers' curl turns in toward the body
  arms[0].rotation.set(-stoop, -Math.PI / 2, 0.05); arms[1].rotation.set(-stoop, Math.PI / 2, -0.05);
  const rig = { root, body, neck: neckG, head: hd, torso: tor, blazer, buttons, peephole: ph,
    armR: arms[0], armL: arms[1], wristR: wrists[0], wristL: wrists[1], fingersR: fingers[0], fingersL: fingers[1], legR: legArr[0], legL: legArr[1],
    skull, materials: { skin, blazer: blazerMat, lapel: lapelMat, head: skull.material } };
  root.userData.rig = rig;
  curlGuestFingers(root, 'both', curl);
  return root;
}

// Bend a hero Guest's fingers. side 'R' | 'L' | 'both'. curl: a number (every joint), [f0, f1, f2] (per finger, every
// joint) or [[j0..j3] x 3] (per joint). Positive curls toward the wrist group's -z (with the arms' default twist, in
// toward the body; when the arm is aimed forward with no twist, down). spread (rad) fans the three fingers at the knuckle.
export function curlGuestFingers(guest, side = 'both', curl = 0.2, { spread = 0.06 } = {}) {
  const r = guest.userData.rig;
  const sets = side === 'both' ? [r.fingersR, r.fingersL] : [side === 'R' ? r.fingersR : r.fingersL];
  for (const fs of sets) fs.forEach((joints, f) => joints.forEach((j, k) => {
    const c = Array.isArray(curl) ? (Array.isArray(curl[f]) ? curl[f][k] : curl[f]) : curl;
    j.rotation.set(c, 0, k === 0 ? (f - 1) * spread : 0);
  }));
  guest.updateMatrixWorld(true);
  return guest;
}

// World position of a hero Guest fingertip (side 'R' | 'L', finger 0..2): the end of its fourth segment.
export function guestFingertip(guest, side = 'R', f = 1) {
  const fs = (side === 'R' ? guest.userData.rig.fingersR : guest.userData.rig.fingersL)[f];
  const last = fs[fs.length - 1];
  last.updateWorldMatrix(true, false);
  return new THREE.Vector3(0, -GUEST_HERO.fingerSegs[GUEST_HERO.fingerSegs.length - 1], 0).applyMatrix4(last.matrixWorld);
}

// ================================================================================================================
// Part 3 production polish (additive). GUEST_P3: the makeGuestHero options for every Part 3 shot (lib/ep03-set.js
// makeGuestP3 uses it), each one a fix from ep03/CHECK-v2.md section 5:
//   - lens 'glass': dark glass with a small painted catchlight, no emissive glow (a lit dot read as a one-eyed entity);
//   - seam: the toy's mold line down both sides and across the round top, so a close-up reads as a moulded cylinder;
//   - blazer one shade lighter than C.blazer and a cold fabric sheen, so it stays navy (not black) at night;
//   - tapered hands with knuckle bumps, closed tapering fingers (no gaps between segments at any curl);
//   - knees and elbows (the elbow hides in the too-short cuff) so it can stoop through a 7.2 door and reach short;
//   - neckLift so the head can tip back on a deep stoop without sinking into the collar.
// The head stays putty-gray (C.guestSkin); keeping it off white is the lighting's job (lib/ep03-set.js light states).
export const GUEST_P3 = {
  stoop: 0.2, neck: 0.32, headFwd: 0.22, curl: 0.22, fingerW: 0.16,
  lens: 'glass', catchlight: 0.55, catchR: 0.009, seam: true,
  blazer: 0x22305a, lapel: 0x2c3c6e, sheen: 0.7, sheenColor: 0x6f86c8,
  hands: 'tapered', jointCaps: true, knees: true, elbows: true, neckLift: 0.08,
};

// The sequential curl (CHECK-v2 section 5.8: curl the joints one after another, never all at once). k 0..1 is the
// curl's progress; returns a [[j0..j3] x 3] array for curlGuestFingers. Each joint starts `stagger` after the one before
// (knuckle first, the tip last), each finger `fingerLag` after the previous one (index order `order`), each eased.
// from / to: a number or [j0..j3] per joint. Use it for the B01 curl round the frame and the B04 creep.
export function guestCurlSeq(k, { from = 0.05, to = [0.25, 0.5, 0.62, 0.7], stagger = 0.16, fingerLag = 0.07, order = [1, 0, 2] } = {}) {
  const A = (v, j) => (Array.isArray(v) ? v[j] : v);
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const span = 1 - 3 * stagger - 2 * fingerLag;
  return [0, 1, 2].map((f) => [0, 1, 2, 3].map((j) => {
    const t0 = j * stagger + order.indexOf(f) * fingerLag;
    const p = ease((k - t0) / Math.max(0.05, span));
    return A(from, j) + (A(to, j) - A(from, j)) * p;
  }));
}

// World sample points over a hero Guest's hand (the hand block and every finger segment), each with the local
// half-thickness r, for clearance and air-gap checks: [{ p: Vector3, r }]. side 'R' | 'L'. n: samples per segment.
export function guestHandPoints(guest, side = 'L', { n = 4 } = {}) {
  const rig = guest.userData.rig, G = GUEST_HERO;
  const fs = side === 'R' ? rig.fingersR : rig.fingersL, w = side === 'R' ? rig.wristR : rig.wristL;
  guest.updateMatrixWorld(true);
  const out = [];
  fs.forEach((joints) => joints.forEach((j, i) => {
    const len = G.fingerSegs[i];
    for (let s = 0; s <= n; s++) out.push({ p: new THREE.Vector3(0, -len * s / n, 0).applyMatrix4(j.matrixWorld), r: 0.075 });
  }));
  const H = G.hand;
  for (const x of [-0.3, 0, 0.3]) for (const y of [-0.1, -0.35, -0.6]) out.push({ p: new THREE.Vector3(x, y, 0).applyMatrix4(w.matrixWorld), r: H.d / 2 });
  return out;
}
