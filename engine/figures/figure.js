// The B3 standard figure, built from a character yaml spec (characters/<id>.yaml; schema in characters/README.md).
//   import { buildFigure } from './figure.js';
//   const fig = buildFigure(spec, cfg);   // THREE.Group, feet at y 0, facing +z; fig.userData.rig = the rig below
// RIG (local units, before the build scale; the character's RIGHT side is -x, screen left when facing the camera):
//   root -> hips (y = leg height) -> legR / legL (hip pivots), body (the lean pivot at the hips) -> torso,
//   armR / armL (shoulder pivots; each has .userData.slot, the hand's hold point), neck -> head (rotates at the neck).
//   rig.face: the decal api (set(name), underlight(on)); rig.dims: legLen, armLen, headY, hipY, scale [w, h, w];
//   rig.parts: { head, face, body, hands: [meshes] } for screen tracks; rig.rest: each limb's rest rotation.
// A spec with `special: <name>` is built by specials.js instead (non-standard figures, e.g. the series threat).
import * as THREE from 'three';
import { plastic, fabric, hairMat, matte, glow, metal, rbox, box, cyl, sphere, rcyl, roundedCylinderGeometry, canvasTexture, shadowed } from '../render/materials.js';
import { makeFace } from './decals.js';
import { buildSpecial } from './specials.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const darker = (c, k = 0.8) => new THREE.Color(c).multiplyScalar(k);

export function buildFigure(spec, cfg) {
  if (spec.special) return buildSpecial(spec.special, spec, cfg);
  const F = cfg.figure;
  const [legW, legH, legD] = F.leg.size, [hipX, hipY] = F.leg.hip;
  const [torW, torH, torD] = F.torso.size;
  const [armW, armH, armD] = F.arm.size, [shX, shY] = F.arm.shoulder;
  const HR = F.head.r, HH = F.head.h, R = F.round;
  const skin = spec.skin ?? '#c8925f';
  const skinM = plastic(skin);
  const T = spec.torso ?? {};
  const topCol = T.color ?? '#5a6270';
  const topM = T.material === 'fabric' ? fabric(topCol) : plastic(topCol);

  const root = new THREE.Group(); root.name = (spec.id ?? 'figure').toUpperCase();
  root.rotation.order = 'YXZ';
  const hips = new THREE.Group(); hips.name = 'HIPS'; hips.position.y = hipY; root.add(hips);
  const body = new THREE.Group(); body.name = 'BODY'; hips.add(body);

  // ---- torso (+ its print)
  const torso = rbox(torW, torH, torD, topM, R.torso); torso.position.y = F.torso.y - hipY; body.add(torso);
  addPrint(torso, T, topCol, { torW, torH, torD });

  // ---- legs: segments from the hip down (+ the leg top hidden inside the torso so a breath never opens a gap)
  const Lg = spec.legs ?? {}, Ft = spec.feet ?? {};
  const legCol = Lg.color ?? '#30343c';
  const footCols = Array.isArray(Ft.colors) ? Ft.colors : [Ft.color ?? '#f2f2f2', Ft.color ?? '#f2f2f2'];
  // per foot [right, left]: feet.types overrides feet.type; a null / 'none' colour leaves that foot bare
  const footType = (i) => (footCols[i] === null || footCols[i] === 'none' ? 'barefoot' : (Array.isArray(Ft.types) ? Ft.types[i] : null) ?? Ft.type ?? 'shoes');
  const legs = [-1, 1].map((s, i) => {
    const pivot = new THREE.Group(); pivot.name = s < 0 ? 'LEG_R' : 'LEG_L'; pivot.position.x = s * hipX;
    const Fi = { ...Ft, type: footType(i) };
    const segs = legSegments(Lg, Fi, skin, legCol, footCols[i], legH);
    let y = 0.08; // the hidden top
    segs.forEach((sg, k) => {
      const h = sg.h + (k === 0 ? 0.08 : 0);
      const m = rbox(legW, h, legD, sg.mat, R.limb); m.position.y = y - h / 2; pivot.add(m); y -= h;
    });
    addFoot(pivot, Fi, footCols[i], legW, legD, legH, R);
    hips.add(pivot);
    return pivot;
  });
  if (Lg.type === 'skirt') { // a flared skirt on the hips (over the leg tops)
    const len = Lg.skirtLength ?? 1.0; // 1 = the knee skirt; up to about 1.9 = a gown to the ankles (the top stays at the hips)
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.32 + (len - 1) * 0.3, len, 4, 1), plastic(Lg.skirtColor ?? legCol));
    sk.rotation.y = Math.PI / 4; sk.scale.set(1.0, 1, 0.62); sk.position.y = 0.12 - len / 2; shadowed(sk); hips.add(sk);
    if (Lg.hem) { const hm = new THREE.Mesh(new THREE.CylinderGeometry(1.32 + (len - 1) * 0.3 + 0.03, 1.32 + (len - 1) * 0.3 + 0.05, 0.16, 4, 1), plastic(Lg.hem));
      hm.rotation.y = Math.PI / 4; hm.scale.set(1.0, 1, 0.62); hm.position.y = 0.12 - len + 0.08; shadowed(hm); hips.add(hm); }
  }

  // ---- arms with block hands; each hand carries a hold slot
  const A = spec.arms ?? {};
  const sleeveCol = A.color ?? topCol;
  const sleeveM = T.material === 'fabric' ? fabric(sleeveCol) : plastic(sleeveCol);
  const handH = F.hand.h, handW = armW * F.hand.widthRatio;
  const hands = [];
  const arms = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.name = s < 0 ? 'ARM_R' : 'ARM_L'; pivot.position.set(s * shX, shY - hipY, 0);
    const segs = A.sleeves === 'none' ? [{ h: armH, mat: skinM }] : A.sleeves === 'short' ? [{ h: 0.62, mat: sleeveM }, { h: armH - 0.62, mat: skinM }] : [{ h: armH, mat: sleeveM }];
    let y = 0;
    for (const sg of segs) { const m = rbox(armW, sg.h, armD, sg.mat, R.limb); m.position.y = y - sg.h / 2; pivot.add(m); y -= sg.h; }
    if (A.cuffs && A.sleeves !== 'none') { const c = rbox(armW * 1.04, 0.14, armD * 1.04, plastic(A.cuffs), 0.04); c.position.y = (A.sleeves === 'short' ? -0.62 : -armH) + 0.07; pivot.add(c); }
    const hand = rbox(handW, handH, armD * F.hand.widthRatio, skinM, R.limb); hand.position.y = y - handH / 2 + 0.04; pivot.add(hand); hands.push(hand);
    const slot = new THREE.Group(); slot.name = 'SLOT'; slot.position.set(0, y - handH / 2, armD * 0.42); pivot.add(slot);
    pivot.userData.slot = slot; pivot.userData.length = -y + handH;
    body.add(pivot);
    return pivot;
  });

  // ---- head on a neck pivot (B3: a gap instead of a neck); the skull group holds the head centred at its origin
  const neck = new THREE.Group(); neck.name = 'NECK'; neck.position.y = (F.torso.y + torH / 2) - hipY + F.neckGap; body.add(neck);
  const head = new THREE.Group(); head.name = 'HEAD'; neck.add(head);
  const skull = new THREE.Group(); skull.position.y = HH / 2; head.add(skull);
  const headMesh = shadowed(new THREE.Mesh(roundedCylinderGeometry(HR, HH, F.head.bevel), skinM)); skull.add(headMesh);
  const face = makeFace(spec.face ?? {}, spec.decals, cfg, { radius: HR, height: HH });
  face.mesh.position.y = -0.02; skull.add(face.mesh);
  const geo = { HR, HH, eyeY: eyeLocalY(spec.face, cfg, HH), eyeAng: eyeAngle(spec.face, cfg) };
  addHair(skull, spec.hair, spec.headwear, geo, F);
  addHeadwear(skull, spec.headwear, geo, topCol);
  const features = featuresMarker(spec.face, cfg, geo); skull.add(features);

  const rig = { root, hips, body, torso, neck, head, skull, armR: arms[0], armL: arms[1], legR: legs[0], legL: legs[1], face,
    parts: { head: skull, face: face.mesh, features, body: root, hands },
    rest: { armR: [0, 0, 0], armL: [0, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0], head: [0, 0, 0], body: [0, 0, 0] },
    restPos: { armR: arms[0].position.y, armL: arms[1].position.y },
    dims: { legLen: legH, hipY, armLen: armH + handH, headY: neck.position.y + hipY + HH / 2, height: F.height, legD } };
  addAccessories(rig, spec.accessories ?? [], geo, { torW, torH, torD, armW, armH, armD }, F);

  // ---- build scale (B3: within cfg.figure.scale)
  const [smin, smax] = F.scale ?? [0.85, 1.15];
  const sh = clamp(spec.build?.height ?? 1, smin, smax), sw = clamp(spec.build?.width ?? 1, smin, smax);
  root.scale.set(sw, sh, sw);
  rig.dims.scale = [sw, sh, sw];
  root.userData.rig = rig;
  root.userData.spec = spec;
  return root;
}

// An invisible box over the printed eyes and mouth only (not the decal strip under hair or caps):
// the <cast>.features screen track that captions and overlays keep clear of.
function featuresMarker(face, cfg, geo) {
  const band = geo.HH * (cfg.face?.heightFrac ?? 0.78);
  const ey = face?.eyes?.y ?? ((cfg.face?.eye?.y?.[0] ?? 0.42) + (cfg.face?.eye?.y?.[1] ?? 0.47)) / 2;
  const my = face?.mouth?.y ?? cfg.face?.mouth?.y ?? 0.74;
  const top = -0.02 + band / 2 - (ey - 0.12) * band, bot = -0.02 + band / 2 - (my + 0.09) * band;
  const ang = Math.min(geo.eyeAng * 1.8, ((cfg.face?.arcDeg ?? 171) * Math.PI / 180) / 2);
  const w = 2 * geo.HR * Math.sin(ang), d = geo.HR * (1 - Math.cos(ang)) + 0.01;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, top - bot, d), new THREE.MeshBasicMaterial());
  m.name = 'FEATURES'; m.visible = false; m.position.set(0, (top + bot) / 2, geo.HR - d / 2 + 0.005);
  return m;
}

// Where the eyes sit on the head (head-centre coordinates): used for glasses.
function eyeLocalY(face, cfg, HH) {
  const ey = face?.eyes?.y ?? ((cfg.face?.eye?.y?.[0] ?? 0.42) + (cfg.face?.eye?.y?.[1] ?? 0.47)) / 2;
  const band = HH * (cfg.face?.heightFrac ?? 0.78);
  return -0.02 + band / 2 - ey * band;
}
function eyeAngle(face, cfg) {
  const dx = face?.eyes?.spacing ?? face?.eyes?.dx ?? ((cfg.face?.eye?.dx?.[0] ?? 0.085) + (cfg.face?.eye?.dx?.[1] ?? 0.09)) / 2;
  return dx * ((cfg.face?.arcDeg ?? 171) * Math.PI / 180);
}

function legSegments(Lg, Ft, skin, legCol, footCol, legH) {
  const type = Lg.type ?? 'pants';
  const sole = { sandals: 0, sneakers: 0.3, boots: 0.75, shoes: 0.15, socks: 0.38, barefoot: 0 }[Ft.type ?? 'shoes'] ?? 0.15;
  const footMat = Ft.type === 'socks' ? plastic(Ft.color ?? '#f2f2f2') : plastic(footCol, { roughness: 0.5 });
  const segs = [];
  const avail = legH - sole;
  if (type === 'shorts') { const sh = Math.min(avail, Lg.length ?? 1.15); segs.push({ h: sh, mat: plastic(legCol) }, { h: avail - sh, mat: plastic(skin) }); }
  else if (type === 'skirt') { segs.push({ h: avail, mat: plastic(Lg.tights ?? skin) }); }
  else segs.push({ h: avail, mat: plastic(legCol, { roughness: Lg.denim ? 0.55 : undefined, clearcoat: Lg.denim ? 0.3 : undefined }) });
  if (sole > 0) segs.push({ h: sole, mat: footMat });
  return segs.filter((s) => s.h > 0.01);
}

function addFoot(pivot, Ft, c, w, d, legH, R) {
  const type = Ft.type ?? 'shoes';
  if (type === 'sandals') { // a slide sandal: a thin sole block under a bare foot, a strap over the top
    const m = plastic(c, { roughness: 0.5 });
    const s = rbox(w * 1.02, 0.12, d * 1.16, m, R.feet); s.position.set(0, -legH + 0.06, 0.07); pivot.add(s);
    const st = rbox(w * 1.04, 0.16, d * 0.42, m, 0.05); st.position.set(0, -legH + 0.2, 0.18); pivot.add(st);
  } else if (type === 'sneakers' || type === 'boots') { // a toe block forward and a pale sole
    const toe = rbox(w * 0.98, type === 'boots' ? 0.3 : 0.24, 0.3, plastic(c, { roughness: 0.5 }), R.feet); toe.position.set(0, -legH + 0.15, d / 2 + 0.07); pivot.add(toe);
    const sole = rbox(w * 1.03, 0.08, d * 1.2, plastic(Ft.sole ?? (type === 'boots' ? '#3a2a20' : '#f4f4f0'), { roughness: 0.6 }), 0.03);
    sole.position.set(0, -legH + 0.04, 0.1); pivot.add(sole);
  }
}

// ---- torso prints: geometry or a blank graphic (never text or logos)
function addPrint(torso, T, base, { torW, torH, torD }) {
  const P = T.print ?? { type: 'plain' };
  const c2 = P.color ?? '#f2f2f2';
  const proud = (w, h, d, c, x, y, z) => { const m = rbox(w, h, d, plastic(c), 0.05); m.position.set(x, y, z); torso.add(m); return m; };
  switch (P.type) {
    case 'stripe': { const n = P.count ?? 1, hgt = P.width ?? 0.32;
      for (let i = 0; i < n; i++) proud(torW + 0.02, hgt, torD + 0.02, c2, 0, (P.y ?? 0.15) - i * hgt * 2, 0); break; }
    case 'two-tone': proud(torW + 0.02, torH * (P.split ?? 0.5), torD + 0.02, c2, 0, torH / 2 - (torH * (P.split ?? 0.5)) / 2, 0); break;
    case 'pocket': proud(1.2, 0.5, 0.06, P.color ?? darker(base, 0.88), 0, -0.55, torD / 2 + 0.01); break;
    case 'hoodie': {
      const hood = rbox(1.7, 0.45, 0.75, plastic(base), 0.2); hood.position.set(0, torH / 2 + 0.02, -0.22); torso.add(hood);
      proud(1.2, 0.5, 0.06, P.pocket ?? darker(base, 0.88), 0, -0.55, torD / 2 + 0.01);
      if (P.drawstrings !== false) for (const s of [-1, 1]) { const ds = cyl(0.035, 0.035, 0.6, plastic(P.strings ?? '#f0f0f0'), 8); ds.position.set(s * 0.22, torH / 2 - 0.35, torD / 2 + 0.05); torso.add(ds); }
      break;
    }
    case 'cardigan': proud(0.6, torH * 0.95, 0.08, c2, 0, 0, torD / 2 - 0.01); break;
    case 'collar': for (const s of [-1, 1]) { const k = rbox(0.55, 0.12, 0.35, plastic(c2), 0.04); k.position.set(s * 0.32, torH / 2 - 0.02, torD / 2 - 0.12); k.rotation.z = s * 0.35; torso.add(k); } break;
    case 'tunic': { // a belted tunic: a laced V at the neck, a belt with a brass buckle, an optional hem band (P.hem)
      const neck = new THREE.Shape(); neck.moveTo(-0.32, 0); neck.lineTo(0.32, 0); neck.lineTo(0, -0.55); neck.closePath();
      const v = new THREE.Mesh(new THREE.ShapeGeometry(neck), plastic(P.neck ?? '#f2e8d6')); v.position.set(0, torH / 2 - 0.01, torD / 2 + 0.012); torso.add(v);
      for (const sg of [-1, 1]) { const l = rbox(0.42, 0.045, 0.03, plastic(P.lace ?? darker(base, 0.6)), 0.01); l.position.set(0, torH / 2 - 0.2 - (sg + 1) * 0.08, torD / 2 + 0.03); l.rotation.z = sg * 0.5; torso.add(l); }
      proud(torW + 0.04, 0.3, torD + 0.04, P.belt ?? '#5a3b26', 0, -torH / 2 + 0.42, 0);
      const bk = rbox(0.34, 0.26, 0.06, metal(P.buckle), 0.04); bk.position.set(0, -torH / 2 + 0.42, torD / 2 + 0.04); torso.add(bk);
      if (P.hem) proud(torW + 0.03, 0.16, torD + 0.03, P.hem, 0, -torH / 2 + 0.08, 0);
      break;
    }
    case 'dress': { // a bodice: a laced front panel (P.color) and a sash at the waist (P.sash); pair with legs: skirt
      proud(0.7, torH * 0.82, 0.06, c2, 0, 0.05, torD / 2 + 0.01);
      for (let i = 0; i < 4; i++) { const l = rbox(0.5, 0.04, 0.03, plastic(P.lace ?? darker(c2, 0.6)), 0.01); l.position.set(0, torH / 2 - 0.35 - i * 0.32, torD / 2 + 0.05); l.rotation.z = (i % 2 ? 1 : -1) * 0.4; torso.add(l); }
      proud(torW + 0.04, 0.26, torD + 0.04, P.sash ?? darker(base, 0.8), 0, -torH / 2 + 0.2, 0);
      break;
    }
    case 'shape': case 'graphic': {
      const tex = canvasTexture(256, 256, (g, w, h) => drawShape(g, w, h, P.shape ?? 'circle', P.color ?? '#ffffff', P.color2));
      const p = new THREE.Mesh(new THREE.PlaneGeometry(P.size ?? 0.95, P.size ?? 0.95), new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.5, clearcoat: 0.4, depthWrite: false }));
      p.position.set(0, P.y ?? 0.1, torD / 2 + 0.006); p.receiveShadow = true; torso.add(p); break;
    }
    default: break;
  }
}
function drawShape(g, w, h, shape, c, c2) {
  g.clearRect(0, 0, w, h); g.fillStyle = c;
  const cx = w / 2, cy = h / 2, r = w * 0.36;
  g.beginPath();
  if (shape === 'star') for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  else if (shape === 'heart') { g.moveTo(cx, cy + r * 0.8); g.bezierCurveTo(cx - r * 1.4, cy - r * 0.1, cx - r * 0.6, cy - r * 1.1, cx, cy - r * 0.35); g.bezierCurveTo(cx + r * 0.6, cy - r * 1.1, cx + r * 1.4, cy - r * 0.1, cx, cy + r * 0.8); }
  else if (shape === 'bolt') { for (const [x, y] of [[0.1, -1], [-0.45, 0.1], [0, 0.1], [-0.15, 1], [0.45, -0.15], [0, -0.15], [0.25, -1]]) g.lineTo(cx + x * r, cy + y * r); }
  else if (shape === 'triangle') { g.moveTo(cx, cy - r); g.lineTo(cx + r, cy + r * 0.8); g.lineTo(cx - r, cy + r * 0.8); }
  else if (shape === 'blob') { // the series' plain nugget graphic
    g.moveTo(60, 120); g.bezierCurveTo(50, 50, 140, 40, 175, 80); g.bezierCurveTo(215, 110, 205, 190, 150, 200); g.bezierCurveTo(90, 215, 65, 180, 60, 120);
  } else g.arc(cx, cy, r, 0, Math.PI * 2);
  g.closePath(); g.fill();
  if (shape === 'blob') { g.fillStyle = c2 ?? 'rgba(255,220,140,0.5)'; g.beginPath(); g.ellipse(110, 95, 30, 14, -0.4, 0, Math.PI * 2); g.fill(); }
  else if (c2) { g.fillStyle = c2; g.beginPath(); g.arc(cx, cy, r * 0.4, 0, Math.PI * 2); g.fill(); }
}

// ---- molded hair (B3: a flattened half-sphere about 1.06x the head radius + block fringe spikes or tufts)
function addHair(skull, hair, headwear, { HR, HH }, F) {
  if (!hair || !hair.style || hair.style === 'none' || hair.style === 'bald') return;
  const hidden = ['beanie', 'hood', 'bucket', 'visor-helmet'].includes(headwear?.type); // the top is under the hat: keep only what shows
  const m = hairMat(hair.color ?? '#141414');
  const k = F.hairScale ?? 1.06;
  const cap = (sy = 0.55, kk = k) => { const c = shadowed(new THREE.Mesh(new THREE.SphereGeometry(HR * kk, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), m)); c.scale.set(1, sy, 1); c.position.y = HH / 2 - 0.12; skull.add(c); return c; };
  const band = (h = 0.3, from = 0.62, len = 0.76) => { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(HR * k, HR * k, h, 40, 1, true, Math.PI * from, Math.PI * len), m)); b.position.y = HH / 2 - 0.12 - h / 2 + 0.02; skull.add(b); return b; };
  const st = hair.style;
  if (!hidden) {
    if (st !== 'curly') cap(st === 'buzz' ? 0.38 : 0.55, st === 'buzz' ? 1.02 : k);
  }
  if (st === 'messy') { // the series hero's messy hair with a short fringe
    band();
    for (let i = -2; i <= 2; i++) { const sp = rbox(0.24, 0.32, 0.18, m, 0.07); sp.position.set(i * 0.2, HH / 2 - 0.2 - Math.abs(i) * 0.02, HR * 0.98); sp.rotation.set(-0.3, 0, i * 0.12); skull.add(sp); }
    if (!hidden) for (let i = 0; i < 7; i++) { const t = rbox(0.28, 0.2, 0.28, m, 0.08); const a = i * 0.9; t.position.set(Math.cos(a) * 0.32, HH / 2 + 0.12, Math.sin(a) * 0.3 - 0.05); t.rotation.set(0.3 * Math.sin(a), a, 0.25); skull.add(t); }
  } else if (st === 'short') {
    band(0.34);
    const capped = /cap/.test(headwear?.type ?? ''); // under a cap only the back and sides show (a fringe reads as goggles)
    if (!capped) { const fr = rbox(1.0, 0.2, 0.22, m, 0.08); fr.position.set(0, HH / 2 - 0.14, HR * 0.9); fr.rotation.x = -0.25; skull.add(fr); }
  } else if (st === 'spiky') {
    band(0.3);
    if (!hidden) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const sp = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 6), m));
      sp.position.set(Math.sin(a) * 0.32, HH / 2 + 0.22, Math.cos(a) * 0.32); sp.rotation.set(Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55); skull.add(sp); }
    for (let i = -1; i <= 1; i++) { const sp = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 6), m)); sp.position.set(i * 0.25, HH / 2 - 0.08, HR * 0.95); sp.rotation.x = 1.1; skull.add(sp); }
  } else if (st === 'curly') { // the series adult's short curly hair (rings of balls, the face kept clear)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, ring = i % 3;
      if (Math.cos(a) > 0.55 && ring > 0) continue;
      if (hidden && ring === 0) continue;
      const ball = sphere(0.24, m, 16, 12); const rr = HR * (0.85 + ring * 0.12);
      ball.position.set(Math.sin(a) * rr, HH / 2 + 0.05 - ring * 0.18, Math.cos(a) * rr * (ring ? 1 : 0.6)); skull.add(ball);
    }
    if (!hidden) { const top = shadowed(new THREE.Mesh(new THREE.SphereGeometry(HR * 0.95, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), m)); top.scale.y = 0.5; top.position.y = HH / 2 - 0.02; skull.add(top); }
  } else if (st === 'bun') {
    band(0.36);
    if (!hidden) { const bun = sphere(0.33, m, 20, 14); bun.position.set(0, HH / 2 + 0.12, -0.42); skull.add(bun); }
  } else if (st === 'long') {
    band(0.4, 0.55, 0.9);
    const back = rbox(1.3, 1.5, 0.34, m, 0.15); back.position.set(0, -0.15, -HR * 0.85); skull.add(back);
    for (const s of [-1, 1]) { const sd = rbox(0.24, 1.25, 0.72, m, 0.1); sd.position.set(s * HR * 0.98, -0.05, -0.2); skull.add(sd); }
  } else if (st === 'buzz') {
    band(0.22);
  } else if (st === 'side-part') {
    band(0.34);
    const sw = rbox(0.95, 0.3, 0.8, m, 0.14); sw.position.set(hair.side === 'L' ? 0.2 : -0.2, HH / 2 + 0.1, 0.25); sw.rotation.set(-0.2, 0, hair.side === 'L' ? -0.25 : 0.25); skull.add(sw);
  } else if (st === 'pigtails') { // two puffy bunches low at the sides (braids), a short top
    band(0.32);
    for (const s of [-1, 1]) { const p = sphere(0.36, m, 18, 12); p.position.set(s * (HR + 0.16), HH / 2 - 0.3, -0.14); p.scale.set(0.85, 1.2, 0.9); skull.add(p);
      const tie = sphere(0.12, m, 10, 8); tie.position.set(s * (HR + 0.02), HH / 2 - 0.05, -0.12); skull.add(tie); }
  } else if (st === 'afro-puff') {
    band(0.3);
    if (!hidden) { const p = sphere(0.58, m, 24, 16); p.position.set(0, HH / 2 + 0.38, -0.12); p.scale.set(1, 0.85, 1); skull.add(p); }
  }
}

function addHeadwear(skull, hw, { HR, HH }, topCol) {
  if (!hw || !hw.type || hw.type === 'none') return;
  const c = hw.color ?? '#d04030';
  switch (hw.type) {
    case 'beanie': { // knit cap with rib lines (the series friend's)
      const bm = fabric(c, { roughness: 0.55, clearcoat: 0.2 });
      const dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(HR * 1.1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), bm)); dome.scale.set(1, 0.85, 1); dome.position.y = HH / 2 - 0.2; skull.add(dome);
      const cuff = shadowed(new THREE.Mesh(roundedCylinderGeometry(HR * 1.12, 0.36, 0.1), bm)); cuff.position.y = HH / 2 - 0.22; skull.add(cuff);
      const ribM = plastic(hw.rib ?? darker(c, 0.85), { roughness: 0.6 });
      const ribG = new THREE.BoxGeometry(0.03, 0.34, 0.02);
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; const rib = new THREE.Mesh(ribG, ribM); rib.position.set(Math.sin(a) * HR * 1.13, HH / 2 - 0.22, Math.cos(a) * HR * 1.13); rib.rotation.y = a; skull.add(rib); }
      break;
    }
    case 'cap': case 'backwards-cap': case 'backwards cap': {
      const m = plastic(c, { roughness: 0.5, clearcoat: 0.3 });
      const dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(HR * 1.08, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), m)); dome.scale.set(1, 0.62, 1); dome.position.y = HH / 2 - 0.14; skull.add(dome);
      const band = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.08, HR * 1.08, 0.16, 40, 1, true), m)); band.position.y = HH / 2 - 0.2; skull.add(band);
      const back = hw.type !== 'cap';
      const brim = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 28, 1, false, -Math.PI / 2, Math.PI), plastic(hw.brim ?? c, { roughness: 0.5 })));
      brim.scale.set(1.0, 1, 1.15); brim.position.set(0, HH / 2 - 0.23, (back ? -1 : 1) * HR * 0.92); brim.rotation.set(back ? -0.08 : 0.08, back ? Math.PI : 0, 0); skull.add(brim);
      break;
    }
    case 'bucket': case 'bucket-hat': {
      const m = fabric(c);
      const crown = shadowed(new THREE.Mesh(roundedCylinderGeometry(HR * 1.02, 0.5, 0.12), m)); crown.scale.set(1, 1, 1); crown.position.y = HH / 2 + 0.05; skull.add(crown);
      const brim = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.12, HR * 1.6, 0.18, 40, 1, true), fabric(c, { roughness: 0.7 })));
      brim.material = brim.material.clone(); brim.material.side = THREE.DoubleSide; brim.position.y = HH / 2 - 0.25; skull.add(brim);
      break;
    }
    case 'hood': case 'hood-up': { // the hood up: a shell around the head, open at the face
      const m = fabric(hw.color ?? topCol);
      const g = new THREE.SphereGeometry(HR * 1.22, 32, 20, Math.PI * 0.35 + Math.PI / 2, Math.PI * 1.3);
      const shell = shadowed(new THREE.Mesh(g, m)); shell.material = m.clone(); shell.material.side = THREE.DoubleSide;
      shell.scale.set(1, 0.98, 1.02); shell.position.y = 0.05; skull.add(shell);
      const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(HR * 1.02, 0.1, 10, 32), m)); rim.position.set(0, 0.05, HR * 0.62); rim.scale.set(0.92, 1.05, 1); skull.add(rim);
      break;
    }
    case 'visor-helmet': { // a faceless patrol helmet: a matte shell, a black glossy visor over the face, an optional
      // small round lamp on the brow (hw.glow, hw.glowK: the [TELL]). Pair it with `decals: []` (QA then expects no face).
      const shellM = plastic(c, { roughness: 0.6, clearcoat: 0.15 });
      const shell = shadowed(new THREE.Mesh(roundedCylinderGeometry(HR * 1.12, HH * 1.08, 0.2), shellM)); shell.position.y = 0.04; skull.add(shell);
      const vm = new THREE.MeshPhysicalMaterial({ color: hw.visor ?? '#0b0c0f', roughness: 0.08, clearcoat: 1, metalness: 0.3 });
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.15, HR * 1.15, HH * 0.62, 40, 1, true, -1.15, 2.3), vm);
      visor.material.side = THREE.DoubleSide; visor.position.y = -0.02; shadowed(visor); skull.add(visor);
      if (hw.glow) { // one small round lamp on the brow, above the visor (static; the [TELL] glint)
        const gm = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(hw.glow), emissiveIntensity: hw.glowK ?? 3, roughness: 0.5 });
        const lamp = rcyl(0.09, 0.07, gm, 0.02, 20); lamp.rotation.x = Math.PI / 2; lamp.position.set(0, HH * 0.36, HR * 1.12 + 0.02); lamp.name = 'TELL'; skull.add(lamp);
        skull.userData.glow = [gm];
      }
      const ridge = rbox(0.18, 0.12, HR * 2.0, shellM, 0.05); ridge.position.y = HH / 2 + 0.12; skull.add(ridge);
      break;
    }
    case 'headband': { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.025, HR * 1.025, 0.16, 40, 1, true), fabric(c))); b.position.y = HH / 2 - 0.2; skull.add(b); break; }
    case 'headphones': {
      const m = plastic(c, { roughness: 0.3 });
      const arc = shadowed(new THREE.Mesh(new THREE.TorusGeometry(HR * 1.15, 0.07, 10, 32, Math.PI), m)); arc.position.y = 0.05; skull.add(arc);
      for (const s of [-1, 1]) { const cup = rcyl(0.27, 0.22, plastic(hw.cups ?? c, { roughness: 0.35 }), 0.06, 24); cup.rotation.z = Math.PI / 2; cup.position.set(s * (HR + 0.1), 0.05, 0); skull.add(cup); }
      break;
    }
  }
}

function addAccessories(rig, list, { HR, eyeY, eyeAng }, D, F) {
  for (const a of list) {
    const side = a.side === 'L' ? 1 : -1; // rig: the character's right is -x
    const arm = side < 0 ? rig.armR : rig.armL;
    const c = a.color ?? '#202020';
    switch (a.type) {
      case 'glasses': {
        const m = plastic(c, { roughness: 0.3 });
        for (const s of [-1, 1]) {
          const x = s * HR * Math.sin(eyeAng), z = HR * Math.cos(eyeAng) + 0.04;
          let ring;
          if (a.shape === 'square') { // a thin square frame (four bars), open in the middle so the printed eye shows
            ring = new THREE.Group();
            for (const [bw, bh, bx, by] of [[0.34, 0.045, 0, 0.125], [0.34, 0.045, 0, -0.125], [0.045, 0.27, 0.15, 0], [0.045, 0.27, -0.15, 0]]) {
              const bar = box(bw, bh, 0.04, m); bar.position.set(bx, by, 0); ring.add(bar);
            }
          } else ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 32), m));
          ring.position.set(x, eyeY, z); ring.rotation.y = s * eyeAng * 0.8; rig.skull.add(ring);
        }
        const bridge = box(HR * Math.sin(eyeAng) * 2 - 0.3, 0.03, 0.03, m); bridge.position.set(0, eyeY + 0.03, HR + 0.04); rig.skull.add(bridge);
        break;
      }
      case 'backpack': {
        const m = plastic(c, { roughness: 0.55, clearcoat: 0.2 });
        const pack = rbox(1.5, 1.7, 0.72, m, 0.2); pack.position.set(0, -0.05, -D.torD / 2 - 0.36); rig.torso.add(pack);
        const pocket = rbox(1.0, 0.6, 0.2, plastic(a.color2 ?? darker(c, 0.85)), 0.08); pocket.position.set(0, -0.45, -D.torD / 2 - 0.78); rig.torso.add(pocket);
        for (const s of [-1, 1]) { const st = rbox(0.22, 1.9, 0.06, plastic(a.straps ?? darker(c, 0.7)), 0.03); st.position.set(s * 0.55, 0.0, D.torD / 2 + 0.02); rig.torso.add(st);
          const top = rbox(0.22, 0.06, 1.1, plastic(a.straps ?? darker(c, 0.7)), 0.03); top.position.set(s * 0.55, D.torH / 2 + 0.02, -0.02); rig.torso.add(top); }
        break;
      }
      case 'wristband': { // glow: a lit band (a race band's light), else fabric
        const wb = rbox(D.armW * 1.08, 0.22, D.armD * 1.08, a.glow ? glow(a.glow, a.glowK ?? 2.2) : fabric(c, { roughness: 0.6 }), 0.06); wb.position.y = -1.6; arm.add(wb); break; }
      case 'watch': {
        const wb = rbox(D.armW * 1.06, 0.16, D.armD * 1.06, plastic(a.strap ?? '#2a2a2a'), 0.05); wb.position.y = -1.6; arm.add(wb);
        const face = rbox(0.42, 0.28, 0.08, plastic(c, { roughness: 0.2 }), 0.03); face.position.set(0, -1.6, D.armD / 2 + 0.05); arm.add(face);
        break;
      }
      case 'shoulder-bag': case 'shoulder bag': case 'purse': {
        const strap = rbox(0.12, 2.4, 0.12, plastic(a.strap ?? darker(c, 0.66)), 0.04); strap.position.set(-side * 0.25, 0.1, D.torD / 2 + 0.06); strap.rotation.z = -side * 0.62; rig.torso.add(strap);
        const bag = rbox(0.8, 0.6, 0.3, plastic(c), 0.1); bag.position.set(side * 1.1, -1.1, 0.35); rig.torso.add(bag);
        break;
      }
      case 'scarf': {
        const m = fabric(c);
        const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.2, 10, 28), m)); ring.rotation.x = Math.PI / 2; ring.scale.set(1.15, 0.85, 1); ring.position.y = D.torH / 2 + 0.06; rig.torso.add(ring);
        const tail = rbox(0.36, 1.0, 0.14, m, 0.06); tail.position.set(side * 0.35, D.torH / 2 - 0.5, D.torD / 2 + 0.1); tail.rotation.z = side * 0.06; rig.torso.add(tail);
        break;
      }
      case 'goggles': { // pushed up on the forehead (never over the printed eyes): a strap round the head, two lens cups
        const y = eyeY + (a.lift ?? 0.36); // head units above the eye line, clear of the brows
        const strap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.03, HR * 1.03, 0.13, 40, 1, true), fabric(a.strap ?? '#2a2622')));
        strap.position.y = y; rig.skull.add(strap);
        const frame = plastic(c, { roughness: 0.45 }), lens = new THREE.MeshPhysicalMaterial({ color: a.lens ?? '#c87a3a', roughness: 0.05, clearcoat: 1, metalness: 0.1 });
        for (const s of [-1, 1]) {
          const ang = s * eyeAng * 1.05, g = new THREE.Group();
          g.position.set(HR * 1.04 * Math.sin(ang), y, HR * 1.04 * Math.cos(ang)); g.rotation.y = ang; rig.skull.add(g);
          const cup = rcyl(0.17, 0.15, frame, 0.04, 24); cup.rotation.x = Math.PI / 2; g.add(cup);
          const glass = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), lens); glass.position.z = 0.08; g.add(glass);
        }
        const br = box(HR * Math.sin(eyeAng * 1.05) * 2 - 0.3, 0.05, 0.05, frame); br.position.set(0, y, HR * 1.06); rig.skull.add(br);
        break;
      }
      case 'cape': { // a cape from the shoulders to the knees, a clasp at the collar (length: 1 = knees)
        const len = (a.length ?? 1) * 3.6, m = fabric(c);
        const cp = rbox(D.torW + 0.55, len, 0.14, m, 0.06); cp.position.set(0, D.torH / 2 - len / 2 + 0.05, -D.torD / 2 - 0.12); cp.rotation.x = 0.06; rig.torso.add(cp);
        if (a.lining) { const ln = rbox(D.torW + 0.45, len - 0.1, 0.04, fabric(a.lining), 0.02); ln.position.set(0, D.torH / 2 - len / 2 + 0.05, -D.torD / 2 - 0.04); ln.rotation.x = 0.06; rig.torso.add(ln); }
        const col = rbox(D.torW + 0.3, 0.3, D.torD + 0.3, fabric(a.collar ?? c), 0.12); col.position.set(0, D.torH / 2 + 0.02, -0.05); rig.torso.add(col);
        for (const s of [-1, 1]) { const k = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), metal(a.clasp))); k.position.set(s * 0.5, D.torH / 2 - 0.1, D.torD / 2 + 0.06); rig.torso.add(k); }
        break;
      }
      case 'beard': { // a big soft beard over the chin and the lower face, with a moustache (covers the printed mouth)
        const m = plastic(c, { roughness: 0.55, clearcoat: 0.3 });
        const b = rbox(HR * 1.7, 1.05, 0.5, m, 0.22); b.position.set(0, -0.62, HR * 0.72); rig.skull.add(b);
        const tip = rbox(HR * 1.1, 0.5, 0.42, m, 0.18); tip.position.set(0, -1.2, HR * 0.78); rig.skull.add(tip);
        for (const s of [-1, 1]) { const mo = rbox(0.42, 0.16, 0.2, m, 0.07); mo.position.set(s * 0.2, -0.12, HR + 0.08); mo.rotation.z = s * -0.25; rig.skull.add(mo); }
        break;
      }
      case 'flower-crown': { // a ring of little flowers round the top of the head
        const g = new THREE.Group(); g.position.y = (a.y ?? 0.42); rig.skull.add(g);
        const vine = shadowed(new THREE.Mesh(new THREE.TorusGeometry(HR * 1.02, 0.05, 6, 32), plastic(a.leaf ?? '#5f9a4a'))); vine.rotation.x = Math.PI / 2; g.add(vine);
        const cols = a.colors ?? ['#f6c8d8', '#ffffff', '#f6d86a'];
        for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2, f = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), plastic(cols[i % cols.length], { roughness: 0.4 })));
          f.position.set(Math.sin(an) * HR * 1.03, 0.03, Math.cos(an) * HR * 1.03); f.scale.y = 0.7; g.add(f); }
        break;
      }
      case 'lanyard': { // a cord and a blank card (no text)
        const cord = rbox(0.06, 1.0, 0.04, plastic(c), 0.02);
        for (const s of [-1, 1]) { const k = cord.clone(); k.position.set(s * 0.3, D.torH / 2 - 0.45, D.torD / 2 + 0.03); k.rotation.z = s * -0.35; rig.torso.add(k); }
        const card = rbox(0.42, 0.55, 0.04, plastic(a.card ?? '#f4f4f0', { roughness: 0.4 }), 0.03); card.position.set(0, -0.2, D.torD / 2 + 0.04); rig.torso.add(card);
        break;
      }
      case 'chain': { // a chain of office: a U of round links over the shoulders and down the chest, a big medallion (color = metal)
        const m = metal(a.color ?? '#d8b04a'), n = a.links ?? 13, top = D.torH / 2 - 0.02, dip = a.dip ?? 0.95;
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1), x = (u * 2 - 1) * (D.torW / 2 - 0.2), yy = top - dip * Math.sin(Math.PI * u);
          const k = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), m)); k.rotation.x = Math.PI / 2;
          k.position.set(x, yy, D.torD / 2 + 0.04); rig.torso.add(k);
        }
        for (const s of [-1, 1]) for (let j = 1; j <= 2; j++) { // over the shoulder tops, toward the back
          const k = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), m));
          k.position.set(s * (D.torW / 2 - 0.2), top + 0.02, D.torD / 2 - j * 0.32); rig.torso.add(k);
        }
        const md = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 28), m)); md.rotation.x = Math.PI / 2;
        md.position.set(0, top - dip - 0.24, D.torD / 2 + 0.06); rig.torso.add(md);
        if (a.gem) { const g = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), plastic(a.gem, { roughness: 0.2, clearcoat: 1 }))); g.position.set(0, top - dip - 0.24, D.torD / 2 + 0.12); g.scale.z = 0.6; rig.torso.add(g); }
        break;
      }
      case 'whistle': { // a whistle on a cord round the neck (color = the cord; metal = the whistle)
        const cord = rbox(0.05, 0.85, 0.04, plastic(c), 0.02);
        for (const s of [-1, 1]) { const k = cord.clone(); k.position.set(s * 0.24, D.torH / 2 - 0.38, D.torD / 2 + 0.03); k.rotation.z = s * -0.3; rig.torso.add(k); }
        const wm = metal(a.metal ?? '#c8ccd4');
        const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.36, 16), wm)); w.rotation.z = Math.PI / 2; w.position.set(0.06, D.torH / 2 - 0.86, D.torD / 2 + 0.1); rig.torso.add(w);
        const bell = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), wm)); bell.position.set(0.2, D.torH / 2 - 0.9, D.torD / 2 + 0.1); rig.torso.add(bell);
        break;
      }
    }
  }
}
