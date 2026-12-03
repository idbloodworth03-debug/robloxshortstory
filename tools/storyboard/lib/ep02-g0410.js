// Part 2 helpers for the S04 / S08 / S09 / S10 group (new file; additive only: nothing here changes a shared lib or
// how Part 1 renders). Read-only imports of helpers-g4.js / figures.js / ep02-set.js.
//  - nightLook(renderer, scene, opts): Part 1's night base + cold env (B6 numbers), with the ceiling darkened and the
//    floors semi-gloss, plus metalEnv so brass glints. Returns the env texture.
//  - underlitDecal(fig): B4's decal fix under a strong phone underlight (clearcoat 0, roughness 0.85, specular 0.3).
//  - blockThumb(arm, opts): a small rounded block thumb on a figure's block hand (Brody's thumbs-up in S08 only).
//  - pinHand(fig, arm, target, opts): aim an arm at a world point and slide the figure (in x/z) until the block hand's
//    centre lands on it (a few iterations), so hands rest ON things instead of floating or sinking in.
//  - phoneInHand(scene, arm, aim, opts): Milo's blank phone held in a block hand, LED (back, -z) toward `aim`, screen
//    toward the holder; returns the phone (flashlightRig / screenGlowRig from ep02-set.js light it).
//  - figBox(fig): world AABB of a figure (debug: intersections with the set).
import * as THREE from 'three';
import { nightBase, nightEnv, metalEnv, darkenCeiling, floors, aimLimb, handPos, blankPhone } from './helpers-g4.js';
import { plastic, rbox, C } from './materials.js';

export function nightLook(renderer, scene, apt, { hemi = 0.25, sky = 0x1f3158, ground = 0x0a0705, fog = 0.012, env = 0.2, warm = 0, cold = 1.0, metal = 2.5 } = {}) {
  nightBase(scene, { sky, ground, hemi, fog });
  const tex = nightEnv(renderer, scene, { intensity: env, warm, cold });
  if (apt) {
    darkenCeiling(apt, 0x4a4844);
    for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.55; }
  }
  metalEnv(scene, tex, metal);
  return tex;
}

export function underlitDecal(fig) {
  const f = fig.userData.rig.head.getObjectByName('FACE');
  if (f) { f.material.clearcoat = 0; f.material.roughness = 0.85; f.material.specularIntensity = 0.3; f.material.needsUpdate = true; }
  return fig;
}

// A block thumb on the hand of `arm` (a figures.js limb pivot). side: +1 = the hand's local +x face, -1 = -x.
// The thumb stands UP out of the fist's top-front edge when the arm is raised forward (a thumbs-up).
export function blockThumb(arm, { side = 1, color = C.brodySkin, len = 0.36 } = {}) {
  const L = arm.userData.length || 2.1;
  const th = rbox(0.22, len, 0.24, plastic(color), 0.09);
  // the hand block spans local y -(L-0.38)..-L; the thumb sits on its side face, near the knuckle end, pointing along
  // the hand's local +z (which a raised-forward arm turns to point UP)
  th.position.set(side * 0.2, -(L - 0.28), 0.36 + len / 2 - 0.12);
  th.rotation.x = Math.PI / 2;
  th.name = 'THUMB';
  arm.add(th);
  return th;
}

export function pinHand(fig, arm, target, { twist = 0, along = 0.19, iters = 8, y = false } = {}) {
  const d = new THREE.Vector3();
  for (let i = 0; i < iters; i++) {
    fig.updateMatrixWorld(true);
    aimLimb(arm, target, twist);
    d.copy(target).sub(handPos(arm, along)); if (!y) d.y = 0;
    fig.position.add(d);
  }
  fig.updateMatrixWorld(true);
  aimLimb(arm, target, twist);
  return fig;
}

export function phoneInHand(scene, arm, aim, { along = -0.2, glow = 0xbcd6ff, intensity = 1.6, roll = 0 } = {}) {
  const phone = blankPhone({ glow, intensity });
  scene.add(phone);
  const p = handPos(arm, along);
  phone.position.copy(p);
  phone.lookAt(p.clone().multiplyScalar(2).sub(aim)); // +z (the screen) away from `aim`: the LED side faces it
  if (roll) phone.rotateZ(roll);
  phone.updateMatrixWorld(true);
  return phone;
}

export function figBox(fig) { fig.updateMatrixWorld(true); return new THREE.Box3().setFromObject(fig); }

// Debug: world-AABB overlaps between the meshes of a (e.g. a figure) and the meshes of b (e.g. the closet leaf, the
// couch). Returns [[aName, bName, overlapSize], ...] for every pair whose boxes overlap by more than `pad` on all axes.
export function overlaps(a, b, { pad = 0.01 } = {}) {
  const boxes = (o) => { const out = []; o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh && m.visible && m.geometry) { m.geometry.computeBoundingBox(); out.push([m, m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)]); } }); return out; };
  const A = boxes(a), B = boxes(b), res = [], s = new THREE.Vector3();
  for (const [ma, ba] of A) for (const [mb, bb] of B) {
    if (!ba.intersectsBox(bb)) continue;
    ba.clone().intersect(bb).getSize(s);
    if (s.x > pad && s.y > pad && s.z > pad) res.push([ma.name || ma.parent?.name || '?', mb.name || mb.parent?.name || '?', s.toArray().map((v) => +v.toFixed(2))]);
  }
  return res;
}

// Debug, tighter than overlaps(): each mesh of `a` (its local bounding box, 8 corners) is taken into the LOCAL frame of
// each mesh of `b` and tested against b's own local bounding box, so rotated props (an open door leaf) are not
// over-reported. Returns [[aPath, bPath, depth], ...] (depth = the smallest overlap, in b's local units).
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
