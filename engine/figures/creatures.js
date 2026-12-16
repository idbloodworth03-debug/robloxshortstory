// Toy creatures (special figures): small hatchling animals, a tiny blob monster, and big rideable mythical beasts.
// Registered in specials.js; a character yaml with `special: critter | blob | beast` and `params:` builds one.
// Every creature uses the figure rig names (root, body, head, armR/armL = front legs or wings or nubs, legR/legL =
// back legs) so every motion works on it: walk/run (a trot), jump, look, turn, emote. rig.face is null (no printed
// decal); rig.blink(k) closes the bead eyes. Glossy toy plastic, rounded shapes, bead eyes; never a real species'
// branded design, never a catalog creature.
//   critter: { kind: puppy|kitten|bunny|fox|owl|duckling|piglet|toad|lamb|snail|goat|chicken, color, color2, color3, scale }
//   blob:    { color, belly, sprout, cheek, scale, leaves (2|3) }    a knee-high lumpy blob: mismatched googly eyes, one tooth, a sprout
//   beast:   { kind: dragon|griffin, color, color2, accent, wing, scale, wings (0 folded .. 1 open), saddle, blanket,
//              eyes: 'googly'|'bead', tooth, crest }   about twice a figure's height; rig.saddle is the seat for a rider
import * as THREE from 'three';
import { plastic, matte, rbox, cyl, sphere, shadowed } from '../render/materials.js';

const G = () => new THREE.Group();
const put = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
const toy = (c, o = {}) => plastic(c, { roughness: o.roughness ?? 0.42, clearcoat: o.clearcoat ?? 0.65 });
const ball = (r, c, sx = 1, sy = 1, sz = 1, seg = 24) => { const m = sphere(r, toy(c), seg, Math.round(seg * 0.7)); m.scale.set(sx, sy, sz); return m; };
const cone = (r, h, c, seg = 16) => shadowed(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), toy(c)));

/** A bead eye (glossy black with a white catchlight) or a googly eye (white ball, black pupil). Returns a group. */
function eye(r, { googly = false, look = [0, 0], pupil = 0.5 } = {}) {
  const g = G();
  if (googly) {
    put(g, ball(r, '#fbfbf6'));
    const p = put(g, sphere(r * pupil, plastic('#0c0c0e', { roughness: 0.08, clearcoat: 1 }), 18, 12), look[0] * r * 0.35, look[1] * r * 0.35, r * (1 - pupil * 0.55));
    p.scale.z = 0.6;
    put(g, sphere(r * pupil * 0.28, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 10, 8), look[0] * r * 0.35 - r * 0.15, look[1] * r * 0.35 + r * 0.18, r * (1 - pupil * 0.55) + r * pupil * 0.45);
  } else {
    put(g, sphere(r, plastic('#0c0c0e', { roughness: 0.08, clearcoat: 1 }), 18, 12)).scale.z = 0.8;
    put(g, sphere(r * 0.3, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 10, 8), -r * 0.3, r * 0.35, r * 0.72);
  }
  return g;
}
function finishRig(root, { body, head, armR, armL, legR, legL, eyes, legLen, hipY, headY, height, legD = 0.5, scale = 1, extra = {} }) {
  root.scale.setScalar(scale);
  const rig = { root, body, head, armR, armL, legR, legL, face: null,
    parts: { head, face: head, body: root, hands: [] },
    rest: { armR: [0, 0, 0], armL: [0, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0], head: [0, 0, 0], body: [0, 0, 0] },
    restPos: { armR: armR.position.y, armL: armL.position.y, bodyY: body.position.y },
    dims: { legLen, hipY, armLen: legLen, headY, height, legD, scale: [scale, scale, scale] },
    blink: (k) => { for (const e of eyes) e.scale.y = Math.max(0.08, 1 - k); },
    ...extra };
  for (const a of [armR, armL]) { if (!a.userData.slot) { const s = G(); s.position.y = -legLen; a.add(s); a.userData.slot = s; } a.userData.length = legLen; }
  root.userData.rig = rig;
  return root;
}

// ---- critters ---------------------------------------------------------------------------------------------------
const CRITTERS = {
  puppy: { color: '#c8935a', color2: '#f4e8d4', color3: '#8a5a34', legLen: 0.75, body: [1.3, 1.1, 2.0], head: [1.3, 1.15, 1.1], ears: 'floppy', tail: 'stub', muzzle: true, nose: '#1a1414', tongue: true },
  kitten: { color: '#9aa0a8', color2: '#f4f2ee', color3: '#f2a6b4', legLen: 0.7, body: [1.1, 1.0, 1.8], head: [1.25, 1.05, 1.0], ears: 'pointy', tail: 'long', nose: '#f08aa0', blush: '#f4b4c4' },
  bunny: { color: '#f6f2ec', color2: '#ffffff', color3: '#f4b4c4', legLen: 0.5, body: [1.3, 1.2, 1.6], head: [1.2, 1.1, 1.0], ears: 'long', tail: 'puff', nose: '#f08aa0', blush: '#f4b4c4' },
  fox: { color: '#e8823a', color2: '#f6f0e6', color3: '#4a3226', legLen: 0.8, body: [1.15, 1.0, 2.0], head: [1.3, 1.05, 1.05], ears: 'pointy', tail: 'bushy', muzzle: true, nose: '#1a1414', socks: true },
  owl: { color: '#9a6a42', color2: '#f2e2c4', color3: '#f2a23a', legLen: 0.3, bird: true, body: [1.5, 1.8, 1.3], head: [1.4, 1.1, 1.1], ears: 'tufts', beak: 'hook', wings: true, eyeRing: '#f6c84a' },
  duckling: { color: '#f6d64a', color2: '#fbe892', color3: '#f28a2a', legLen: 0.35, bird: true, body: [1.3, 1.2, 1.5], head: [1.05, 1.0, 1.0], beak: 'bill', wings: true },
  piglet: { color: '#f2a8b8', color2: '#e88aa0', color3: '#d67088', legLen: 0.55, body: [1.4, 1.15, 1.9], head: [1.25, 1.1, 1.0], ears: 'flaps', tail: 'curl', snout: true },
  toad: { color: '#7a9a4a', color2: '#d8d8a0', color3: '#5a7a34', legLen: 0.35, body: [1.7, 0.8, 1.5], head: null, toad: true },
  lamb: { color: '#f6f4ee', color2: '#3a3634', color3: '#f2b8c0', legLen: 0.7, body: [1.4, 1.2, 1.8], head: [0.95, 1.0, 1.0], ears: 'side', tail: 'puff', fluffy: true, darkFace: true },
  snail: { color: '#c8b49a', color2: '#3fb3a8', color3: '#f4ead2', legLen: 0.12, body: [1.1, 0.7, 2.2], head: null, snail: true }, // color = the soft body, color2 = the shell, color3 = its spiral
  goat: { color: '#f2ece0', color2: '#e2d6c2', color3: '#8a7a68', legLen: 0.95, body: [1.25, 1.15, 1.95], head: [0.85, 1.0, 1.15], ears: 'side', tail: 'stub', horns: '#b8ab98', beard: true, nose: '#3a3030' }, // color3 = hooves
  chicken: { color: '#f6f2ea', color2: '#ffffff', color3: '#f2a23a', legLen: 0.45, bird: true, body: [1.15, 1.15, 1.35], head: [0.78, 0.85, 0.82], beak: 'peck', wings: true, comb: '#e2403a', tail: 'fan' }, // color3 = beak and feet
};

export function makeCritter({ kind = 'puppy', color, color2, color3, scale = 1, collar = null, bow = null } = {}) {
  const K = { ...(CRITTERS[kind] ?? CRITTERS.puppy) }; if (color) K.color = color; if (color2) K.color2 = color2; if (color3) K.color3 = color3;
  const root = G(); root.name = `CRITTER_${kind.toUpperCase()}`; root.rotation.order = 'YXZ';
  const L = K.legLen, [bw, bh, bl] = K.body;
  const body = G(); body.name = 'BODY'; body.position.y = L + bh / 2; root.add(body);
  const legMat = K.socks ? toy(K.color3) : toy(K.darkFace ? K.color2 : K.color);
  const hoofMat = K.horns ? toy(K.color3) : null; // goats: dark hooves at the bottom of each leg
  const leg = (x, z, front) => { const p = G(); p.position.set(x, front ? -bh / 2 + 0.05 : L, z);
    const lh = L + 0.05; put(p, rbox(K.bird ? 0.16 : 0.36, lh, K.bird ? 0.16 : 0.4, K.bird ? toy(K.color3) : legMat, K.bird ? 0.05 : 0.14), 0, -lh / 2, 0);
    if (hoofMat) put(p, rbox(0.38, 0.2, 0.42, hoofMat, 0.06), 0, -lh + 0.1, 0);
    if (K.bird) put(p, rbox(0.5, 0.1, 0.55, toy(K.color3), 0.04), 0, -lh + 0.05, 0.12);
    return p; };
  const eyes = [];
  let head, armR, armL, legR, legL;
  if (K.snail) { // a glossy toy snail: a long soft foot, a raised head with two eye stalks, a round shell with a spiral
    put(body, ball(1, K.color, bw / 2, bh / 2, bl / 2, 28), 0, -0.05, 0.1);
    head = G(); head.name = 'HEAD'; head.position.set(0, 0.32, bl / 2 - 0.15); body.add(head);
    put(head, ball(0.4, K.color, 1, 1.05, 1.1), 0, 0, 0);
    for (const s of [-1, 1]) { const st = G(); st.position.set(s * 0.16, 0.25, 0.05); st.rotation.set(-0.35, 0, -s * 0.28); head.add(st);
      put(st, cyl(0.06, 0.075, 0.62, toy(K.color), 8), 0, 0.31, 0); const e = eye(0.15); put(st, e, 0, 0.66, 0.02); eyes.push(e); }
    const mouth = put(head, rbox(0.22, 0.04, 0.04, matte('#3a2a20', 0.6), 0.015), 0, -0.1, 0.4); mouth.rotation.x = 0.2;
    const shell = G(); shell.position.set(0, bh / 2 + 0.5, -0.25); body.add(shell);
    put(shell, ball(0.72, K.color2, 0.66, 1, 1, 28));
    for (const s of [-1, 1]) [[0.52, 0, 0], [0.34, 0.05, 0.06], [0.18, 0.09, 0.1]].forEach(([rr, dy, dz]) => {
      const t = put(shell, new THREE.Mesh(new THREE.TorusGeometry(rr, 0.055, 8, 28), toy(K.color3)), s * (0.4 + (0.52 - rr) * 0.22), dy, dz); t.rotation.y = Math.PI / 2; shadowed(t); });
    for (const s of [-1, 1]) put(shell, ball(0.07, K.color3), s * 0.53, 0.11, 0.12);
    legR = G(); legR.position.set(-0.25, L, -0.5); legL = G(); legL.position.set(0.25, L, -0.5); root.add(legR, legL);
    armR = G(); armR.position.set(-0.25, -bh / 2 + 0.05, 0.6); armL = G(); armL.position.set(0.25, -bh / 2 + 0.05, 0.6); body.add(armR, armL);
  } else if (K.toad) {
    put(body, ball(1, K.color, bw / 2, bh / 2, bl / 2, 28));
    put(body, ball(1, K.color2, bw / 2.3, bh / 2.6, bl / 2.3, 24), 0, -0.12, 0.1);
    for (const [x, z, r] of [[0.4, -0.2, 0.16], [-0.45, 0.05, 0.12], [0.1, 0.35, 0.1], [-0.2, -0.45, 0.14]]) put(body, ball(r, K.color3, 1, 0.4, 1), x, bh / 2 - 0.08, z);
    head = G(); head.position.set(0, 0.1, 0.45); body.add(head);
    for (const s of [-1, 1]) { const bump = put(head, ball(0.34, K.color), s * 0.45, 0.32, 0); const e = eye(0.2); put(bump, e, 0, 0.12, 0.2); eyes.push(e); }
    const mouth = put(head, rbox(1.1, 0.06, 0.06, matte('#2a2a20', 0.6), 0.02), 0, -0.12, 0.55); mouth.rotation.x = 0.2;
    legR = leg(-0.55, -0.4, false); legL = leg(0.55, -0.4, false); root.add(legR, legL);
    for (const lg of [legR, legL]) put(lg, ball(0.32, K.color, 1.2, 0.6, 1.4), 0, -L + 0.2, 0.1);
    armR = leg(-0.6, 0.55, true); armL = leg(0.6, 0.55, true); body.add(armR, armL);
  } else {
    if (K.fluffy) { for (const [x, y, z] of [[0, 0.15, 0], [0.45, 0, 0.5], [-0.45, 0, 0.5], [0.45, 0, -0.5], [-0.45, 0, -0.5], [0, 0.4, 0.4], [0, 0.4, -0.4], [0, -0.1, 0.8], [0, -0.1, -0.8]]) put(body, ball(0.62, K.color), x, y, z); }
    else put(body, rbox(bw, bh, bl, toy(K.color), Math.min(bw, bh) * 0.42));
    if (K.bird) { body.children[0].geometry = new THREE.SphereGeometry(1, 28, 20); body.children[0].scale.set(bw / 2, bh / 2, bl / 2); }
    if (!K.darkFace) put(body, ball(1, K.color2, bw * 0.4, bh * 0.38, 0.3), 0, -bh * 0.05, bl / 2 - 0.08); // the chest patch
    head = G(); head.name = 'HEAD';
    const [hw, hh, hl] = K.head;
    if (K.bird) head.position.set(0, bh / 2 + hh * 0.2, bl * 0.12); else head.position.set(0, bh * 0.42, bl / 2 + hl * 0.1);
    body.add(head);
    const skull = put(head, K.bird ? ball(1, K.color, hw / 2, hh / 2, hl / 2, 28) : rbox(hw, hh, hl, toy(K.darkFace ? K.color2 : K.color), Math.min(hw, hh) * 0.44), 0, hh * 0.45, 0);
    if (K.fluffy) put(head, ball(0.5, K.color), 0, hh + 0.05, -0.05); // the wool top-knot
    const fz = K.bird ? hl / 2 - 0.02 : hl / 2;
    if (K.muzzle) put(head, rbox(hw * 0.55, hh * 0.42, 0.5, toy(K.color2), 0.18), 0, hh * 0.22, fz + 0.12);
    if (K.snout) { const sn = put(head, cyl(0.32, 0.34, 0.3, toy(K.color2), 20), 0, hh * 0.3, fz + 0.1); sn.rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) put(head, ball(0.07, '#8a3a50'), s * 0.12, hh * 0.3, fz + 0.26); }
    if (K.nose) put(head, ball(K.muzzle ? 0.13 : 0.1, K.nose, 1.2, 0.85, 0.9), 0, K.muzzle ? hh * 0.38 : hh * 0.36, fz + (K.muzzle ? 0.38 : 0.04));
    if (K.tongue) put(head, rbox(0.22, 0.08, 0.26, toy('#f07a8a'), 0.04), 0.05, hh * 0.04, fz + 0.32);
    if (K.beak === 'hook') { const b = put(head, cone(0.16, 0.42, K.color3), 0, hh * 0.32, fz + 0.06); b.rotation.x = Math.PI + 0.5; }
    if (K.beak === 'bill') put(head, rbox(0.62, 0.18, 0.5, toy(K.color3), 0.08), 0, hh * 0.3, fz + 0.16);
    if (K.beak === 'peck') { const b = put(head, cone(0.13, 0.32, K.color3, 4), 0, hh * 0.36, fz + 0.12); b.rotation.x = Math.PI / 2; }
    if (K.comb) { for (const [x, y, r] of [[0, 0.08, 0.15], [0, 0.2, 0.13], [0, 0.0, 0.12]]) put(head, ball(r, K.comb, 0.6, 1, 1), x, hh * 0.92 + y * 0.6, -0.15 + y);
      put(head, ball(0.1, K.comb, 0.6, 1.4, 0.8), 0, hh * 0.12, fz + 0.02); } // the comb on top, the wattle under the beak
    if (K.horns) for (const s of [-1, 1]) { const h = put(head, new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 14, Math.PI * 0.75), toy(K.horns)), s * hw * 0.22, hh + 0.02, -0.12);
      h.rotation.set(0, Math.PI / 2, Math.PI * 0.1); shadowed(h); }
    if (K.beard) put(head, cone(0.14, 0.4, K.color2, 8), 0, -0.02, fz - 0.05).rotation.x = Math.PI;
    const ey = K.bird ? hh * 0.58 : K.muzzle || K.snout ? hh * 0.62 : hh * 0.55, ex = hw * (K.bird ? 0.22 : 0.24), er = K.bird && K.eyeRing ? 0.17 : 0.13;
    for (const s of [-1, 1]) { if (K.eyeRing) put(head, ball(0.27, K.color2, 1, 1, 0.4), s * ex, ey, fz - 0.02); if (K.eyeRing) put(head, ball(0.21, K.eyeRing, 1, 1, 0.4), s * ex, ey, fz + 0.03);
      const e = eye(er); put(head, e, s * ex, ey, fz + (K.eyeRing ? 0.06 : -0.02)); eyes.push(e); }
    if (K.blush) for (const s of [-1, 1]) put(head, ball(0.1, K.blush, 1.3, 0.8, 0.4), s * hw * 0.36, hh * 0.32, fz - 0.03); // blush
    const earC = K.ears === 'pointy' && K.socks ? K.color3 : K.color;
    for (const s of [-1, 1]) {
      if (K.ears === 'floppy') { const e = put(head, rbox(0.3, 0.8, 0.5, toy(K.color3), 0.12), s * (hw / 2 + 0.08), hh * 0.55, -0.05); e.rotation.z = s * 0.25; }
      if (K.ears === 'pointy') { const e = put(head, cone(0.28, 0.6, earC, 4), s * hw * 0.3, hh + 0.2, -0.05); e.rotation.z = -s * 0.25; e.rotation.y = Math.PI / 4;
        if (!K.socks) { const i = put(head, cone(0.16, 0.36, K.color3, 4), s * hw * 0.3, hh + 0.14, 0.06); i.rotation.copy(e.rotation); } }
      if (K.ears === 'long') { const e = put(head, rbox(0.32, 1.35, 0.18, toy(K.color), 0.12), s * hw * 0.24, hh + 0.6, -0.05); e.rotation.z = -s * 0.12;
        put(e, rbox(0.18, 1.0, 0.05, toy(K.color3), 0.05), 0, 0, 0.08); }
      if (K.ears === 'tufts') { const e = put(head, cone(0.16, 0.45, K.color, 4), s * hw * 0.32, hh * 0.95, 0); e.rotation.z = -s * 0.4; }
      if (K.ears === 'flaps') { const e = put(head, cone(0.28, 0.5, K.color3, 3), s * hw * 0.32, hh * 0.95, 0.1); e.rotation.x = 0.6; }
      if (K.ears === 'side') { const e = put(head, rbox(0.55, 0.22, 0.3, toy(K.color2), 0.1), s * (hw / 2 + 0.2), hh * 0.65, 0); e.rotation.z = s * 0.3; }
    }
    // legs (birds: two legs, the wings are the arms) and tails
    if (K.bird) {
      legR = leg(-0.32, 0, false); legL = leg(0.32, 0, false); root.add(legR, legL);
      armR = G(); armR.position.set(-bw / 2 + 0.05, bh * 0.15, 0); armL = G(); armL.position.set(bw / 2 - 0.05, bh * 0.15, 0); body.add(armR, armL);
      for (const [a, s] of [[armR, -1], [armL, 1]]) { const w = put(a, ball(1, K.color, 0.18, bh * 0.36, bl * 0.36), s * 0.05, -bh * 0.22, -0.05); w.rotation.z = s * 0.15; }
    } else {
      legR = leg(-bw * 0.3, -bl * 0.3, false); legL = leg(bw * 0.3, -bl * 0.3, false); root.add(legR, legL);
      armR = leg(-bw * 0.3, bl * 0.3, true); armL = leg(bw * 0.3, bl * 0.3, true); body.add(armR, armL);
      if (K.socks) for (const a of [armR, armL]) a.children[0].material = toy(K.color3);
    }
    const tz = -bl / 2;
    if (K.tail === 'stub') { const t = put(body, rbox(0.22, 0.7, 0.22, toy(K.color), 0.1), 0, bh * 0.35, tz - 0.05); t.rotation.x = -0.6; }
    if (K.tail === 'long') for (let i = 0; i < 7; i++) put(body, ball(0.16 - i * 0.008, K.color), 0, bh * 0.1 + Math.sin(i * 0.35) * 1.1, tz - 0.1 - Math.cos(i * 0.35) * 0.4 * (i > 0 ? 1 : 0) - i * 0.12);
    if (K.tail === 'puff') put(body, ball(0.32, K.color2 === '#3a3634' ? K.color : K.color2), 0, bh * 0.1, tz);
    if (K.tail === 'bushy') { const t = put(body, ball(1, K.color, 0.42, 0.42, 0.9), 0, bh * 0.05, tz - 0.6); t.rotation.x = 0.5; put(t, ball(1, K.color2, 0.8, 0.8, 0.35), 0, 0, -0.85); }
    if (K.tail === 'fan') for (let i = -1; i <= 1; i++) { const f = put(body, ball(1, K.color, 0.12, 0.5, 0.3), i * 0.18, bh * 0.25, tz - 0.05); f.rotation.x = -0.5; f.rotation.z = i * 0.35; }
    if (K.tail === 'curl') { const t = put(body, new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12, Math.PI * 1.6), toy(K.color)), 0, bh * 0.2, tz - 0.08); t.rotation.y = Math.PI / 2; shadowed(t); }
    if (collar) put(head, new THREE.Mesh(new THREE.TorusGeometry(hw * 0.42, 0.07, 8, 24), toy(collar)), 0, 0.05, 0).rotation.x = Math.PI / 2;
    if (bow) { for (const s of [-1, 1]) { const b = put(head, cone(0.2, 0.34, bow, 4), s * 0.18, hh + 0.05, -0.1); b.rotation.z = s * Math.PI / 2; } put(head, ball(0.1, bow), 0, hh + 0.05, -0.1); }
  }
  const height = K.snail ? L + bh + 1.0 : L + bh + (K.head ? K.head[1] * 0.6 : 0.4) + (K.ears === 'long' ? 1.2 : 0);
  return finishRig(root, { body, head, armR, armL, legR, legL, eyes, legLen: L, hipY: L, headY: L + bh / 2 + bh * 0.42 + (K.head ? K.head[1] * 0.45 : 0.3), height, legD: 0.4, scale });
}

// ---- the blob: a tiny lumpy not-an-animal monster -----------------------------------------------------------------
export function makeBlob({ color = '#78d6c6', belly = '#f4ecd6', sprout = '#5fb04a', cheek = '#f5a0a8', tooth = '#fbfbf2', scale = 1, leaves = 2 } = {}) {
  const root = G(); root.name = 'BLOB'; root.rotation.order = 'YXZ';
  const L = 0.42;
  const body = G(); body.name = 'BODY'; body.position.y = L + 0.82; root.add(body);
  const lump = put(body, ball(1, color, 0.98, 0.86, 0.88, 32)); lump.rotation.z = 0.06;
  put(body, ball(0.32, color), 0.55, 0.45, -0.3); put(body, ball(0.26, color), -0.6, -0.35, -0.35); // lumps
  put(body, ball(1, belly, 0.6, 0.5, 0.32), 0, -0.3, 0.6);
  const head = G(); head.name = 'HEAD'; head.position.y = 0.05; body.add(head);
  const eyes = [];
  const eb = eye(0.33, { googly: true, look: [-0.5, -0.2], pupil: 0.55 }); put(head, eb, 0.36, 0.32, 0.66); eyes.push(eb);  // its left: big
  const es = eye(0.21, { googly: true, look: [0.6, 0.3], pupil: 0.6 }); put(head, es, -0.33, 0.4, 0.74); eyes.push(es);     // its right: small
  const mouth = put(head, ball(1, '#3a2030', 0.34, 0.1, 0.08), 0.02, -0.12, 0.84); mouth.rotation.z = -0.08;
  put(head, rbox(0.13, 0.16, 0.08, toy(tooth), 0.03), 0.1, -0.06, 0.88);   // the one tooth, sticking up
  for (const s of [-1, 1]) put(head, ball(0.14, cheek, 1.2, 0.7, 0.3), s * 0.6, 0.02, 0.62);
  for (const [x, y] of [[0.68, -0.05], [0.75, 0.08], [-0.7, 0.02]]) put(head, ball(0.035, '#4aa898'), x, y, 0.58);
  const sp = G(); sp.position.set(-0.05, 0.84, 0); head.add(sp); sp.name = 'SPROUT';
  const stem = put(sp, cyl(0.045, 0.06, 0.5, toy(sprout), 8), 0, 0.22, 0); stem.rotation.z = 0.15;
  if (leaves === 1) { const lf = put(sp, ball(1, sprout, 0.28, 0.07, 0.15), 0.16, 0.5, 0); lf.rotation.z = -0.45; } // one tiny leaf (a new hatchling)
  else for (const s of [-1, 1]) { const lf = put(sp, ball(1, sprout, 0.26, 0.07, 0.14), s * 0.2 - 0.04, 0.48, 0); lf.rotation.z = -s * 0.5; }
  if (leaves >= 3) { const lf = put(sp, ball(1, sprout, 0.22, 0.07, 0.13), 0.06, 0.62, -0.02); lf.rotation.z = 0.1; lf.rotation.x = -0.3; } // a third leaf: the sprout grew
  const nub = (s) => { const a = G(); a.position.set(s * 0.9, -0.05, 0.08); body.add(a); const m = put(a, ball(1, color, 0.17, 0.24, 0.17), s * 0.05, -0.16, 0); m.rotation.z = s * 0.4; return a; };
  const armR = nub(-1), armL = nub(1);
  const foot = (s) => { const p = G(); p.position.set(s * 0.42, L, 0); root.add(p); put(p, cyl(0.24, 0.27, L, toy(color), 14), 0, -L / 2, 0); put(p, ball(1, color, 0.3, 0.14, 0.38), 0, -L + 0.08, 0.1); return p; };
  const legR = foot(-1), legL = foot(1);
  return finishRig(root, { body, head, armR, armL, legR, legL, eyes, legLen: L, hipY: L, headY: L + 1.1, height: 2.3, legD: 0.5, scale, extra: { sprout: sp } });
}

// ---- beasts: a dragon and a griffin, big enough to ride ------------------------------------------------------------
function wing(side, { span = 9, color = '#a8ece0', bone = '#5fb8a8', feathered = false, tip = '#f4f0e6', spread = 1 }) {
  const piv = G(); piv.name = side < 0 ? 'WING_R' : 'WING_L';
  const g = G(); piv.add(g);
  if (feathered) {
    put(g, ball(1, bone, span * 0.22, 0.45, 1.0), side * span * 0.2, 0.1, -0.3);
    for (let i = 0; i < 7; i++) { // primaries fanned back from the shoulder, white at the tips
      const len = span * (1 - i * 0.09), f = G(); f.rotation.y = side * i * 0.11; g.add(f);
      const fe = put(f, rbox(len, 0.18, 0.95, toy(bone), 0.08), side * len / 2, -i * 0.02, -0.35 - i * 0.3);
      put(fe, rbox(len * 0.28, 0.19, 0.97, toy(tip), 0.08), side * len * 0.36, 0, 0);
    }
  } else {
    const pts = [[0, 0], [span * 0.45, 0.9], [span, 0.2], [span * 0.78, -1.6], [span * 0.55, -1.3], [span * 0.4, -2.6], [span * 0.22, -1.9], [0.2, -2.6]];
    const s = new THREE.Shape(); s.moveTo(0, 0); for (const [x, y] of pts.slice(1)) s.lineTo(x, y); s.closePath();
    const mem = new THREE.Mesh(new THREE.ShapeGeometry(s), plastic(color, { roughness: 0.5, clearcoat: 0.3, side: THREE.DoubleSide })); shadowed(mem);
    mem.rotation.x = Math.PI / 2; mem.scale.x = side; mem.position.y = 0.02; g.add(mem); // shape y -> world z (the trailing edge behind)
    const bm = toy(bone);
    for (const [x, y] of [[span * 0.45, 0.9], [span, 0.2], [span * 0.55, -1.3], [span * 0.22, -1.9]]) { const len = Math.hypot(x, y);
      const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, len, 8), bm)); b.rotation.z = Math.PI / 2; b.rotation.y = Math.atan2(-y, side * x);
      b.position.set(side * x / 2, 0.05, y / 2); g.add(b); }
    put(g, ball(0.32, bone), side * span * 0.45, 0.05, 0.9);
  }
  // spread 1: straight out, tips a little up; 0: swept back along the body and tipped down against the side
  piv.userData.spread = (k) => { piv.rotation.z = side * (0.22 * k - 0.55 * (1 - k)); piv.rotation.y = side * 1.25 * (1 - k); };
  piv.userData.spread(spread);
  return piv;
}

export function makeBeast({ kind = 'dragon', color, color2, accent, wingColor, crest, scale = 1, wings = 0.25, saddle = false, blanket = '#c8453a', eyes: eyeStyle, tooth = true } = {}) {
  const dragon = kind !== 'griffin';
  const C1 = color ?? (dragon ? '#78d6c6' : '#d9a55a'), C2 = color2 ?? (dragon ? '#f4ecd6' : '#f4f0e6'), AC = accent ?? (dragon ? '#f2876a' : '#f2b632');
  const WC = wingColor ?? (dragon ? '#a8ece0' : '#b8863a'), CR = crest ?? '#5fb04a';
  const root = G(); root.name = dragon ? 'DRAGON' : 'GRIFFIN'; root.rotation.order = 'YXZ';
  const L = dragon ? 3.2 : 3.0;
  const body = G(); body.name = 'BODY'; body.position.y = L + 1.9; root.add(body);
  put(body, ball(1, C1, 2.2, 2.0, 3.6, 36));
  if (dragon) { put(body, ball(1, C2, 1.85, 1.6, 3.1, 32), 0, -0.45, 0.35); for (let i = 0; i < 6; i++) put(body, rbox(2.8 - Math.abs(i - 2.5) * 0.3, 0.12, 0.3, toy(new THREE.Color(C2).multiplyScalar(0.92).getStyle()), 0.05), 0, -1.55 + Math.abs(i - 2.5) * 0.05, -1.6 + i * 0.75); }
  else { put(body, ball(1, C2, 1.9, 1.85, 1.6, 32), 0, 0.25, 2.2); for (let i = 0; i < 8; i++) { const f = put(body, ball(1, C2, 0.55, 0.32, 0.2), (i % 3 - 1) * 0.7, 0.9 - Math.floor(i / 3) * 0.55, 3.55 - Math.floor(i / 3) * 0.1); f.rotation.z = 0.4 * (i % 2 ? 1 : -1); } }
  // neck and head
  const neckPts = dragon ? [[0, 1.0, 2.6, 1.15], [0, 2.1, 3.4, 1.0], [0, 3.2, 3.9, 0.92], [0, 4.2, 4.1, 0.86]] : [[0, 1.4, 2.9, 1.15], [0, 2.4, 3.3, 1.0]];
  for (const [x, y, z, r] of neckPts) put(body, ball(r, dragon ? C1 : C2), x, y, z);
  if (dragon) for (const [y, z] of [[1.0, 3.6], [2.1, 4.3], [3.1, 4.7]]) put(body, ball(0.55, C2, 1, 0.9, 0.6), 0, y - 0.2, z);
  const head = G(); head.name = 'HEAD'; head.position.set(0, dragon ? 5.0 : 3.4, dragon ? 4.3 : 3.6); body.add(head);
  const eyes = [];
  if (dragon) {
    put(head, rbox(2.3, 1.9, 2.3, toy(C1), 0.8), 0, 0.4, 0);
    put(head, rbox(1.75, 1.05, 1.7, toy(C1), 0.48), 0, -0.05, 1.55);
    put(head, rbox(1.5, 0.35, 1.4, toy(C2), 0.15), 0, -0.48, 1.6);
    for (const s of [-1, 1]) put(head, ball(0.1, '#2a4a44', 1.3, 0.8, 0.6), s * 0.35, 0.25, 2.38);
    const mouth = put(head, rbox(1.3, 0.07, 0.08, matte('#2a3a36', 0.6), 0.03), 0, -0.32, 2.38); mouth.rotation.z = 0.05;
    if (tooth) put(head, rbox(0.2, 0.26, 0.12, toy('#fbfbf2'), 0.05), 0.2, -0.2, 2.4);
    const googly = (eyeStyle ?? 'googly') === 'googly';
    const eb = eye(0.5, { googly, look: [-0.3, -0.1], pupil: 0.55 }); put(head, eb, 0.62, 0.85, 1.0); eyes.push(eb);
    const es = eye(0.36, { googly, look: [0.4, 0.2], pupil: 0.6 }); put(head, es, -0.6, 0.92, 1.08); eyes.push(es);
    for (const s of [-1, 1]) { const h = put(head, cone(0.28, 1.6, AC), s * 0.7, 1.6, -0.6); h.rotation.x = -0.9; h.rotation.z = -s * 0.25; }
    for (let i = 0; i < 3; i++) { const lf = put(head, ball(1, CR, 0.34, 0.1, 0.8), (i - 1) * 0.4, 1.5 + (i === 1 ? 0.25 : 0), -0.2 - (i === 1 ? 0 : 0.2)); lf.rotation.x = -0.7; lf.rotation.z = (i - 1) * -0.5; }
    for (const s of [-1, 1]) put(head, ball(0.2, '#f5a0a8', 1.3, 0.7, 0.3), s * 1.0, 0.25, 1.0);
  } else {
    put(head, ball(1, C2, 1.15, 1.1, 1.2, 28), 0, 0.3, 0);
    const beak = put(head, cone(0.5, 1.3, AC, 16), 0, 0.05, 1.4); beak.rotation.x = Math.PI / 2 + 0.35;
    put(head, ball(0.3, AC, 1, 0.8, 1), 0, 0.18, 0.95);
    for (const s of [-1, 1]) { const e = eye(0.24, { googly: (eyeStyle ?? 'bead') === 'googly' }); put(head, e, s * 0.62, 0.55, 0.78); eyes.push(e);
      const brow = put(head, rbox(0.62, 0.14, 0.2, toy(C2), 0.06), s * 0.6, 0.86, 0.86); brow.rotation.z = s * 0.35;
      const tuft = put(head, cone(0.18, 0.8, C2, 6), s * 0.55, 1.25, -0.3); tuft.rotation.x = -0.6; tuft.rotation.z = -s * 0.35; }
  }
  // spines (dragon) along the back
  if (dragon) for (let i = 0; i < 6; i++) { const z = 1.0 - i * 0.9; if (saddle && z > -1.7 && z < 1.1) continue; // no spines under the saddle
    const sp = put(body, cone(0.32 - i * 0.02, 0.9, AC, 8), 0, 2.0 - i * 0.05 - Math.max(0, i - 3) * 0.35, z); sp.rotation.x = -0.35; }
  // legs: front = arms, back = legs (thick toy pillars with round feet)
  const limb = (x, y, z, front) => { const p = G(); p.position.set(x, y, z);
    const lh = L + (front ? 1.2 : 0); const lc = front && !dragon ? AC : C1;
    put(p, rbox(1.05, lh, 1.15, toy(lc), 0.4), 0, -lh / 2, 0);
    put(p, ball(1, front && !dragon ? AC : C2, 0.75, 0.38, 0.9), 0, -lh + 0.22, 0.25);
    for (const s of [-1, 0, 1]) put(p, ball(0.18, front && !dragon ? '#f6e4b0' : C2), s * 0.35, -lh + 0.18, 0.95);
    return p; };
  const armR = limb(-1.45, -0.6, 2.1, true), armL = limb(1.45, -0.6, 2.1, true); body.add(armR, armL);
  const legR = limb(-1.55, L, -2.0, false), legL = limb(1.55, L, -2.0, false); root.add(legR, legL);
  for (const lg of [legR, legL]) put(lg, ball(1, C1, 0.75, 1.0, 1.1), 0, -0.2, 0.1); // the haunch
  // the tail
  const tail = G(); tail.position.set(0, -0.1, -3.4); body.add(tail);
  let tx = 0, ty = 0, tz = 0;
  for (let i = 0; i < 8; i++) { const r = (dragon ? 1.0 : 0.38) * (1 - i * 0.1); ty -= dragon ? 0.28 : 0.1 - i * 0.06; tz -= dragon ? 0.95 : 0.7; tx += Math.sin(i * 0.5) * 0.25;
    put(tail, ball(r, C1), tx, ty, tz);
    if (dragon && i % 2 === 0 && i < 7) { const sp = put(tail, cone(0.24, 0.6, AC, 8), tx, ty + r * 0.9, tz); sp.rotation.x = -0.4; } }
  if (dragon) { const tip = put(tail, ball(1, CR, 0.75, 0.16, 1.1), tx, ty, tz - 0.8); tip.rotation.x = 0.2; }
  else put(tail, ball(0.55, '#7a4a26', 1, 1, 1.3), tx, ty + 0.2, tz - 0.4);
  // wings
  const wR = wing(-1, { span: dragon ? 9.5 : 8.5, color: WC, bone: dragon ? new THREE.Color(C1).multiplyScalar(0.85).getStyle() : WC, feathered: !dragon, spread: wings });
  const wL = wing(1, { span: dragon ? 9.5 : 8.5, color: WC, bone: dragon ? new THREE.Color(C1).multiplyScalar(0.85).getStyle() : WC, feathered: !dragon, spread: wings });
  wR.position.set(-1.5, 1.55, 0.9); wL.position.set(1.5, 1.55, 0.9); body.add(wR, wL);
  // the saddle: a seat on the back between the wings (rig.saddle is where a rider's hips go)
  const seat = G(); seat.name = 'SADDLE'; seat.position.set(0, 2.05, -0.3); body.add(seat);
  if (saddle) {
    put(seat, rbox(2.3, 0.14, 2.4, toy(blanket), 0.06), 0, -0.05, 0);
    put(seat, rbox(1.5, 0.3, 1.7, plastic('#6a3a22', { roughness: 0.5, clearcoat: 0.5 }), 0.12), 0, 0.12, 0);
    put(seat, rbox(1.4, 0.55, 0.3, plastic('#6a3a22', { roughness: 0.5, clearcoat: 0.5 }), 0.1), 0, 0.35, -0.8);
    put(seat, cyl(0.12, 0.12, 0.55, plastic('#6a3a22'), 8), 0, 0.5, 0.75);
    for (const s of [-1, 1]) { put(seat, rbox(0.1, 1.6, 0.14, plastic('#4a2a1a'), 0.03), s * 1.18, -0.85, 0); put(seat, rbox(0.4, 0.1, 0.3, metal_(), 0.03), s * 1.2, -1.65, 0); }
  }
  const rig = finishRig(root, { body, head, armR, armL, legR, legL, eyes, legLen: L, hipY: L, headY: L + 1.9 + (dragon ? 5.4 : 3.8), height: dragon ? 13 : 10.5, legD: 1.15, scale,
    extra: { wings: [wR, wL], tail, saddle: seat, kind } });
  rig.userData.rig.setWings = (k) => { wR.userData.spread(k); wL.userData.spread(k); };
  rig.userData.rig.wingsRest = wings; // the built spread: fly and wings return to it
  return rig;
}
function metal_() { return plastic('#c29a45', { roughness: 0.3, clearcoat: 0.8 }); }
