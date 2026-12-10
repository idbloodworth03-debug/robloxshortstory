// Non-standard figures, registered by name. A character yaml with `special: <name>` (and optional `params:`) is built
// here instead of as the B3 standard figure.
//   import { buildSpecial, REGISTRY } from './specials.js';   REGISTRY['late-guest'](spec, cfg) -> THREE.Group (rig in userData)
// The rig follows figure.js where it can (root, body, head, armR/armL, legR/legL, parts, rest, dims) so the motion
// registry and the screen tracks work on it; rig.face is null (no printed face) and rig.blink(k) closes the peephole.
//
// late-guest: "The Late Guest", the threat of the series "Don't Open the Door", ported from tools/storyboard/lib/
// figures.js makeGuestHero with the Part 3 production options (GUEST_P3): towering (about twice a figure's height),
// stooping, a door-shaped putty-gray torso with molded panels, a navy blazer one size too small, tiny brass buttons,
// three extra-long gray fingers with one joint too many, a blank putty-gray cylinder head with a brass peephole.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { plastic, matte, metal, rbox, shadowed, roundedCylinderGeometry, canvasTexture } from '../render/materials.js';

import { makeCritter, makeBlob, makeBeast } from './creatures.js';

// creatures.js: small hatchling animals (critter), the tiny blob monster (blob), rideable dragon / griffin (beast)
export const REGISTRY = { 'late-guest': makeLateGuest, critter: makeCritter, blob: makeBlob, beast: makeBeast };

export function buildSpecial(name, spec, cfg) {
  const make = REGISTRY[name];
  if (!make) throw new Error(`unknown special figure "${name}" (known: ${Object.keys(REGISTRY).join(', ')})`);
  const fig = make({ skin: spec.skin, ...(spec.params ?? {}) }, cfg, spec);
  fig.userData.spec = spec;
  return fig;
}

const G = {
  hipY: 4.0, torso: { w: 2.8, h: 4.8, d: 0.72 }, blazer: { w: 2.96, d: 0.88, hem: 1.45, top: 4.84, vBot: 3.15 },
  shoulder: { x: 1.9, y: 4.66 }, sleeve: 2.75, forearm: [2.55, 3.6], wristY: 3.56, hand: { w: 0.78, h: 0.62, d: 0.6 },
  fingerX: [-0.25, 0, 0.25], fingerSegs: [0.52, 0.49, 0.46, 0.44], head: { r: 0.74, h: 1.37, gap: 0.1 }, peepY: 0.06,
};

function peephole({ catchlight = 0.55, catchR = 0.009 } = {}) {
  const g = new THREE.Group(); g.name = 'PEEPHOLE_HEAD';
  const prof = [[0.2, -0.03], [0.199, 0.0], [0.194, 0.012], [0.184, 0.02], [0.165, 0.026], [0.145, 0.03], [0.128, 0.034], [0.118, 0.036], [0.11, 0.031], [0.104, 0.014], [0.1, -0.02]];
  const flMat = metal().clone(); flMat.side = THREE.DoubleSide;
  const flange = shadowed(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 64), flMat));
  flange.rotation.x = Math.PI / 2; g.add(flange);
  const well = new THREE.Mesh(new THREE.CircleGeometry(0.102, 40), new THREE.MeshBasicMaterial({ color: 0x030303 })); well.position.z = -0.012; g.add(well);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x07090c, roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 });
  const LR = 0.11, LT = Math.asin(0.075 / LR);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(LR, 40, 12, 0, Math.PI * 2, 0, LT), lensMat); lens.rotation.x = Math.PI / 2; lens.position.z = 0.012 - LR; g.add(lens);
  const cat = new THREE.Mesh(new THREE.CircleGeometry(catchR, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.4 * catchlight) }));
  cat.position.set(-0.022, 0.026, 0.01); g.add(cat);
  const base = lensMat.color.clone();
  g.userData.setOpen = (k) => { k = Math.max(0, Math.min(1, k)); lensMat.color.copy(base).multiplyScalar(k); lensMat.roughness = 0.05 + 0.9 * (1 - k); lensMat.clearcoat = k; cat.visible = k > 0.5; };
  return g;
}

function headTexture({ r, h, peepY, fill }) {
  const W = 2048, H = Math.round(W * h / (2 * Math.PI * r)), S = W / (2 * Math.PI * r);
  return canvasTexture(W, H, (c, w, hh) => {
    c.fillStyle = fill; c.fillRect(0, 0, w, hh);
    for (const u of [0.25, 0.75]) { c.fillStyle = 'rgba(70,67,62,0.55)'; c.fillRect(w * u - 1.5, 0, 3, hh); c.fillStyle = 'rgba(178,174,166,0.35)'; c.fillRect(w * u + 1.5, 0, 2, hh); }
    const cx = w / 2, cy = (1 - (h / 2 + peepY) / h) * hh;
    const rg = c.createRadialGradient(cx, cy, S * 0.19, cx, cy, S * 0.36);
    rg.addColorStop(0, 'rgba(52,49,45,0.6)'); rg.addColorStop(0.4, 'rgba(70,67,62,0.28)'); rg.addColorStop(1, 'rgba(70,67,62,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, S * 0.36, 0, Math.PI * 2); c.fill();
    let seed = 41; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    c.lineCap = 'round';
    for (const a0 of [0.35, 1.5, 2.2, 3.4, 4.3, 5.6]) {
      const rr = S * (0.22 + rnd() * 0.08); const th = a0 + rnd() * 0.3; let x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr;
      let a = th + Math.PI / 2 * (rnd() < 0.5 ? 1 : -1); const len = S * (0.04 + rnd() * 0.06), n = 6;
      c.strokeStyle = 'rgba(66,62,57,0.3)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < n; k++) { a += (rnd() - 0.5) * 0.5; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; c.lineTo(x, y); }
      c.stroke();
    }
  });
}
function headGeometry({ r, h }) {
  const geo = roundedCylinderGeometry(r, h, 0.18, 96).clone();
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv.setXY(i, Math.hypot(x, z) < 1e-6 ? 0.5 : 0.5 + Math.atan2(x, z) / (2 * Math.PI), (y + h / 2) / h);
  }
  uv.needsUpdate = true;
  return geo;
}
function finger(skin, crease, fw, segs, taper = [1, 0.95, 0.9, 0.82]) {
  const joints = []; let parent = null;
  segs.forEach((len, i) => {
    const j = new THREE.Group(); if (parent) { j.position.y = -segs[i - 1]; parent.add(j); }
    const w = fw * taper[i], tip = i === segs.length - 1;
    const s = rbox(w, len + (tip ? 0 : 0.02), w, skin, tip ? Math.min(0.07, w * 0.45) : 0.045); s.position.y = -len / 2 + (tip ? 0 : 0.01); j.add(s);
    const capR = (i ? fw * taper[i - 1] : w) * 0.5;
    const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(capR, capR, w * 0.97, 20), skin)); cap.rotation.z = Math.PI / 2; j.add(cap);
    const band = rbox(w * 1.1, 0.04, w * 1.1, crease, 0.018); band.position.y = -0.012; j.add(band);
    joints.push(j); parent = j;
  });
  return joints;
}
function taperedHand(w, h, d, r, wx = 0.8, wz = 0.86) {
  const geo = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.clamp(p.getY(i) / h + 0.5, 0, 1); p.setX(i, p.getX(i) * THREE.MathUtils.lerp(1, wx, k)); p.setZ(i, p.getZ(i) * THREE.MathUtils.lerp(1, wz, k)); }
  geo.computeVertexNormals();
  return geo;
}

/** The Late Guest (Part 3 production model). params: stoop, neck, headFwd, curl, skin, blazer, lapel, sheen, legs ('putty'|'trousers'). */
export function makeLateGuest({ stoop = 0.2, neck = 0.32, headFwd = 0.22, curl = 0.22, fingerW = 0.16, skin: skinCol = '#8d8a85', headFill = '#8d8a85',
  blazer: blazerCol = '#22305a', lapel: lapelCol = '#2c3c6e', sheen = 0.7, sheenColor = '#6f86c8', legs = 'putty', neckLift = 0.08 } = {}) {
  const root = new THREE.Group(); root.name = 'LATE_GUEST'; root.rotation.order = 'YXZ';
  const skin = matte(skinCol, 0.9), crease = matte('#6a6762', 0.9), panelEdge = matte('#76736e', 0.92);
  const sheenX = { sheen, sheenColor: new THREE.Color(sheenColor), sheenRoughness: 0.55 };
  const blazerMat = new THREE.MeshPhysicalMaterial({ color: blazerCol, roughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.22, ...sheenX });
  const lapelMat = new THREE.MeshPhysicalMaterial({ color: lapelCol, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.22, ...sheenX });
  const seamMat = matte('#0c1022', 0.8);
  const legMat = legs === 'trousers' ? matte('#23263a', 0.7) : skin;
  // legs: rigid blocks with a knee pivot
  const legArr = [-1, 1].map((s) => {
    const l = new THREE.Group(); l.position.set(s * 0.75, G.hipY, 0); root.add(l);
    const KY = G.hipY / 2;
    const th = rbox(1.0, KY + 0.06, 0.82, legMat, 0.1); th.position.y = -KY / 2 + 0.03; l.add(th);
    const kn = new THREE.Group(); kn.position.y = -KY; l.add(kn);
    const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.98, 28), legMat)); cap.rotation.z = Math.PI / 2; kn.add(cap);
    const sh = rbox(1.0, KY, 0.82, legMat, 0.1); sh.position.y = -KY / 2; kn.add(sh);
    l.userData.knee = kn; return l;
  });
  const body = new THREE.Group(); body.name = 'BODY'; body.position.y = G.hipY; root.add(body);
  const T = G.torso;
  const tor = rbox(T.w, T.h, T.d, skin, 0.1); tor.position.y = T.h / 2; body.add(tor);
  for (const [y, h] of [[3.35, 2.4], [0.78, 1.0]]) {
    const edge = rbox(1.94, h + 0.06, 0.03, panelEdge, 0.02); edge.position.set(0, y - T.h / 2, T.d / 2 + 0.005); tor.add(edge);
    const p = rbox(1.84, h - 0.04, 0.06, skin, 0.025); p.position.set(0, y - T.h / 2, T.d / 2 + 0.02); tor.add(p);
  }
  // the blazer, one size too small
  const B = G.blazer, bh = B.top - B.hem;
  const blz = new THREE.Group(); body.add(blz);
  const shell = rbox(B.w, bh, B.d, blazerMat, 0.1); shell.position.y = B.hem + bh / 2; blz.add(shell);
  const fz = B.d / 2, vTop = B.top - 0.02, vBot = B.vBot, vHalf = 0.6;
  { const sh = new THREE.Shape(); sh.moveTo(-vHalf, vTop); sh.lineTo(vHalf, vTop); sh.lineTo(0, vBot); sh.closePath();
    const v = new THREE.Mesh(new THREE.ShapeGeometry(sh), skin); v.position.z = fz + 0.004; v.receiveShadow = true; blz.add(v); }
  const vLen = Math.hypot(vHalf, vTop - vBot), vAng = Math.atan2(vHalf, vTop - vBot);
  for (const s of [-1, 1]) { const lp = rbox(0.34, vLen, 0.07, lapelMat, 0.03); const nx = Math.cos(vAng), ny = -Math.sin(vAng);
    lp.position.set(s * (vHalf / 2 + nx * 0.17), (vTop + vBot) / 2 + ny * 0.17, fz + 0.025); lp.rotation.z = -s * vAng; blz.add(lp); }
  const collar = rbox(1.55, 0.3, 0.5, lapelMat, 0.08); collar.position.set(0, B.top + 0.02, -0.16); blz.add(collar);
  const closure = rbox(0.03, vBot - B.hem - 0.04, 0.02, seamMat, 0.01); closure.position.set(0, (vBot + B.hem) / 2, fz + 0.006); blz.add(closure);
  for (let i = 0; i < 3; i++) {
    const y = vBot - 0.3 - i * 0.42;
    const b = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), metal())); b.position.set(0.1, y, fz + 0.03); b.scale.z = 0.6; blz.add(b);
    for (const s of [-1, 1]) { const cr = rbox(0.42, 0.026, 0.016, seamMat, 0.008); cr.position.set(0.1 + s * 0.3, y + 0.05, fz + 0.006); cr.rotation.z = s * 0.28; blz.add(cr); }
  }
  for (const s of [-1, 1]) { const flap = rbox(0.72, 0.09, 0.05, lapelMat, 0.02); flap.position.set(s * 0.86, B.hem + 0.5, fz + 0.02); blz.add(flap); }
  const welt = rbox(0.46, 0.07, 0.04, lapelMat, 0.015); welt.position.set(0.98, B.top - 0.75, fz + 0.015); blz.add(welt);
  const hemLine = rbox(B.w - 0.1, 0.035, 0.02, seamMat, 0.01); hemLine.position.set(0, B.hem + 0.09, fz + 0.004); blz.add(hemLine);
  // arms: too-short sleeves, bare forearms on an elbow pivot, tapered hands, three long fingers with a joint too many
  const arms = [], hands = [], fingers = [];
  const EY = 2.6;
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * G.shoulder.x, G.shoulder.y, 0); body.add(a);
    const sleeve = rbox(0.8, G.sleeve, 0.8, blazerMat, 0.09); sleeve.position.y = 0.05 - G.sleeve / 2; a.add(sleeve);
    const cuff = rbox(0.84, 0.05, 0.84, seamMat, 0.02); cuff.position.y = 0.05 - G.sleeve + 0.22; a.add(cuff);
    const el = new THREE.Group(); el.position.y = -EY; a.add(el);
    const ec = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.56, 24), skin)); ec.rotation.z = Math.PI / 2; el.add(ec);
    const fa = rbox(0.58, G.forearm[1] - G.forearm[0], 0.58, skin, 0.08); fa.position.y = -(G.forearm[0] + G.forearm[1]) / 2 + EY; el.add(fa);
    const w = new THREE.Group(); w.position.y = -G.wristY + EY; el.add(w);
    const wc = rbox(0.64, 0.05, 0.64, crease, 0.02); w.add(wc);
    const H = G.hand;
    const hand = shadowed(new THREE.Mesh(taperedHand(H.w, H.h, H.d, 0.09), skin)); hand.position.y = -H.h / 2 - 0.01; w.add(hand); hands.push(hand);
    for (const x of G.fingerX) { const kb = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), skin)); kb.scale.set(1.05, 0.8, 0.55); kb.position.set(x, -H.h + 0.1, H.d / 2 - 0.02); w.add(kb); }
    const fs = G.fingerX.map((x) => { const j = finger(skin, crease, fingerW, G.fingerSegs); j[0].position.set(x, -H.h + 0.01, 0); w.add(j[0]); return j; });
    const slot = new THREE.Group(); slot.position.y = -H.h; w.add(slot);
    a.userData = { elbow: el, slot, length: G.wristY + H.h / 2 };
    arms.push(a); fingers.push(fs);
  }
  // neck + head: the blank cylinder with the peephole where the face should be
  const HD = G.head;
  const neckG = new THREE.Group(); neckG.position.set(0, T.h + HD.gap + neckLift, headFwd); body.add(neckG);
  const hd = new THREE.Group(); neckG.add(hd);
  const skull = shadowed(new THREE.Mesh(headGeometry(HD), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, map: headTexture({ ...HD, peepY: G.peepY, fill: headFill }) })));
  skull.position.y = HD.h / 2; hd.add(skull);
  const ph = peephole(); ph.position.set(0, HD.h / 2 + G.peepY, HD.r); hd.add(ph);
  body.rotation.x = stoop; hd.rotation.x = neck;
  arms[0].rotation.set(-stoop, -Math.PI / 2, 0.05); arms[1].rotation.set(-stoop, Math.PI / 2, -0.05);
  for (const fs of fingers) fs.forEach((joints, f) => joints.forEach((j, k) => j.rotation.set(curl, 0, k === 0 ? (f - 1) * 0.06 : 0)));
  const rig = { root, body, neck: neckG, head: hd, skull, torso: tor, armR: arms[0], armL: arms[1], legR: legArr[0], legL: legArr[1], face: null, peephole: ph,
    fingersR: fingers[0], fingersL: fingers[1],
    parts: { head: hd, face: ph, body: root, hands },
    rest: { armR: [-stoop, -Math.PI / 2, 0.05], armL: [-stoop, Math.PI / 2, -0.05], legR: [0, 0, 0], legL: [0, 0, 0], head: [neck, 0, 0], body: [stoop, 0, 0] },
    restPos: { armR: arms[0].position.y, armL: arms[1].position.y, bodyY: G.hipY },
    dims: { legLen: G.hipY, hipY: G.hipY, armLen: G.wristY + G.hand.h, headY: G.hipY + T.h + HD.gap + HD.h / 2, height: 10.27, legD: 0.82, scale: [1, 1, 1],
      reach: G.wristY + G.hand.h + G.fingerSegs.reduce((x, y) => x + y, 0) * 0.85 }, // shoulder to curled fingertips (motion `reach`)
    curl, // the fingers' rest curl per joint (motion `reach` curls them further)
    blink: (k) => ph.userData.setOpen(1 - k) };
  root.userData.rig = rig;
  return root;
}
