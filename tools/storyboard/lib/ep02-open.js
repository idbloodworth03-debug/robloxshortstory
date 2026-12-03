// Part 2 ("Your Own Voice") helpers for the OPEN-closet shots S01, S02, S03, S05, S06, S07 (Milo's phone flashlight
// is the key). Additive only: imports ep02-set.js / helpers-g4.js / anim-g4.js / figures.js read-only and changes
// nothing they build. Every function is deterministic, so a scene stays a pure function of its local time t.
//  - nightLook / buildSet / finishSet: Part 1's night look (VIDEO_RULES B2/B6) around makeApartment2()
//  - phoneAt / aimPhone: Milo's blank phone held in a hand, the flashlight LED (phone -z) aimed at a target
//  - nightFill: the cold #5a6c9e area fill from the living room + a cold #8aa8e8 rim from the front-door end
//  - beamMotes: dust motes lit only inside the flashlight cone
//  - swingCoat: swing a coat pivot (hanger hook) out toward the hallway and/or along the rod, plus a slide on the rod
//  - reachTo: move a standing figure so one block hand lands on a world point (a few aimLimb passes)
//  - barrel: a slight fisheye (barrel distortion) on liveBake's output quad, in its own shader (S07)
import * as THREE from 'three';
import { makeApartment2, CLOSET } from './ep02-set.js';
import { nightBase, nightEnv, metalEnv, darkenCeiling, floors, aimLimb, handPos, blankPhone } from './helpers-g4.js';
import { motes, coneLight } from './anim-g4.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function nightLook(renderer, scene, { fog = 0.012, hemi = 0.24, env = 0.2, sky = 0x1f3158 } = {}) {
  nightBase(scene, { sky, ground: 0x0a0705, hemi, fog: fog || 0.0001 });
  if (!fog) scene.fog = null;
  return nightEnv(renderer, scene, { intensity: env, warm: 0, cold: 1.0 });
}

// The Part 2 apartment for a beat, with Part 1's darkened ceiling and semi-gloss floors.
export function buildSet(scene, beat, extra = {}) {
  const apt = makeApartment2(beat, extra);
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }
  return apt;
}
// After every prop and figure is in the scene: brass and metal take the night env at 2.5x (B5).
export function finishSet(scene, env, k = 2.5) { metalEnv(scene, env, k); }

// A blank phone whose centre sits at `pos`, its flashlight LED side (-z) toward `target` and the screen up-ish toward
// the holder. Returns the phone (already in the scene).
export function phoneAt(scene, pos, target, { glow = 0xbcd6ff, intensity = 1.4 } = {}) {
  const phone = blankPhone({ glow, intensity });
  scene.add(phone);
  aimPhone(phone, pos, target);
  return phone;
}
export function aimPhone(phone, pos, target) {
  phone.position.copy(pos);
  phone.lookAt(pos.clone().multiplyScalar(2).sub(target)); // +z (screen) away from the target, LED (-z) toward it
  phone.updateMatrixWorld(true);
}

// Part 1's night fill (B6: "never a pure-black void"): a cold area light and a cold rim.
export function nightFill(scene, { fillPos = V(-2.5, 6.5, 2.5), fillAt = V(1.5, 3, -8), fill = 2.0, rimPos = V(-0.8, 8.6, -12.5), rimAt = V(0.6, 4.2, -6.8), rim = 14 } = {}) {
  const cold = new THREE.RectAreaLight(0x5a6c9e, fill, 8, 6); cold.position.copy(fillPos); cold.lookAt(fillAt); scene.add(cold);
  let r = null;
  if (rim > 0) { r = new THREE.SpotLight(0x8aa8e8, rim, 18, 0.6, 0.9, 1.5); r.position.copy(rimPos); r.target.position.copy(rimAt); scene.add(r, r.target); }
  return { cold, rim: r };
}

// Dust motes in a box, lit only inside the flashlight's cone (B6: 70-140 where a beam crosses the frame).
export function beamMotes(scene, camera, from, to, { n = 110, box, angle = 0.36, range = 14, size = [0.006, 0.016], opacity = 0.7, seed = 7, H = 1920 } = {}) {
  const light = coneLight(from, to, { angle, penumbra: 0.7, range });
  return motes(scene, n, { box, color: 0xe6ecff, opacity, size, drift: 0.06, speed: 0.3, camera, H, seed, light });
}

// Swing a coat on its hanger: out > 0 swings the hem OUT of the closet toward the hallway (-x, about the rod), along > 0
// swings it along the rod toward +z (the living-room side), slide moves the hook along the rod (z). Idempotent.
export function swingCoat(coat, { out = 0, along = 0, slide = 0 } = {}) {
  if (!coat.userData.base) coat.userData.base = { p: coat.position.clone(), q: coat.quaternion.clone() };
  const b = coat.userData.base;
  coat.position.copy(b.p); coat.position.z += slide;
  const qOut = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -out);
  const qAlong = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -along);
  coat.quaternion.copy(b.q).premultiply(qAlong).premultiply(qOut);
  coat.updateMatrixWorld(true);
}

// Move a (standing) figure in xz so the block hand of `arm` lands on `target`; the arm aims at the target each pass.
export function reachTo(fig, arm, target, { twist = 0, iters = 8, along = 0.19, lockY = true } = {}) {
  const d = V(0, 0, 0);
  for (let i = 0; i < iters; i++) {
    fig.updateMatrixWorld(true);
    aimLimb(arm, target, twist);
    d.copy(target).sub(handPos(arm, along)); if (lockY) d.y = 0;
    fig.position.add(d);
  }
  fig.updateMatrixWorld(true);
  aimLimb(arm, target, twist);
  return fig.position;
}

// Slight fisheye: barrel distortion of liveBake's output quad (keeps its ACES + sRGB path: the quad's own material is
// patched, so render.html still tone maps it once). k ~0.12-0.25. Corners stay corners (no black edges).
export function barrel(live, k = 0.18, aspect = 9 / 16) {
  const mat = live.scene.children[0].material;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uK = { value: k }; sh.uniforms.uAspect = { value: aspect };
    sh.fragmentShader = 'uniform float uK; uniform float uAspect;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec2 dd = vMapUv - 0.5; vec2 da = vec2(dd.x * uAspect, dd.y);
        float rc2 = 0.25 * uAspect * uAspect + 0.25;
        vec2 uvd = 0.5 + dd * (1.0 + uK * dot(da, da)) / (1.0 + uK * rc2);
        diffuseColor *= texture2D( map, uvd );
      #endif`);
  };
  mat.customProgramCacheKey = () => 'barrel' + k;
  mat.needsUpdate = true;
  return mat;
}

// A local reflection for brass that sits IN the flashlight's pool (the peephole in S01/S03): what the metal really
// mirrors there is the lit white plaster around it and the beam coming from the hallway, not the dark room the global
// night env stands for. A PMREM of a dim cold room with one soft bright panel toward `dir` (world, from the metal
// toward the light). Assign with litBrass(mesh, tex, k).
export function poolEnv(renderer, { dir = [-1, -0.2, 0], panel = 1.8, room = 0x262c38, wall = 0x8a90a0 } = {}) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: room, side: THREE.BackSide })));
  const d = new THREE.Vector3(...dir).normalize();
  const p = new THREE.Mesh(new THREE.PlaneGeometry(30, 26), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xf4f7ff).multiplyScalar(panel), side: THREE.DoubleSide }));
  p.position.copy(d).multiplyScalar(18); p.lookAt(0, 0, 0); env.add(p);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: wall, side: THREE.DoubleSide })); // the lit wall around, grazing
  ring.position.copy(d).multiplyScalar(-19.5); ring.lookAt(0, 0, 0); env.add(ring);
  const pm = new THREE.PMREMGenerator(renderer);
  return pm.fromScene(env, 0.05).texture;
}
export function litBrass(mesh, tex, k = 1.0) {
  mesh.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.metalness > 0.5) { m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = true; } });
}

export { CLOSET };
