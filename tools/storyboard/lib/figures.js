// Blocky toy-figure characters built from the series locks (production/locks.txt).
// Units: a standard figure is ~5.25 units tall (legs 2, torso 2, head 1.15). Feet at y = 0.
import * as THREE from 'three';
import { C, plastic, matte, brass, rbox, roundedCylinderGeometry, canvasTexture, shadowed } from './materials.js';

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
