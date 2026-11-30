// Helpers for group g3-voices (S11, S12, S13, S14, S15). Additive only: the shared libs (materials.js, figures.js,
// set.js) stay untouched, and nothing here imports another group's helper file (they change concurrently).
//  - night look: nightBase / nightEnv / metalEnv / bake (HDR chain with bloom + bokeh, shown on a full-screen quad)
//  - posing: aimLimb / handPos / sitOnFloor / lieProne
//  - set fixes: closetVoid (pure darkness in the closet gap), doorGap (a real light gap under the front door with
//    optional foot-shadow occluders), floorPool (warm light fan on the boards, with optional shadow notches)
//  - props: blankPhone + phoneGlow (PHONE lock: plain black slab, blank glowing screen), blindsTexture
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { plastic, rbox, emissive, canvasTexture } from './materials.js';
import { LAYOUT, makeApartment as makeApartmentRef } from './set.js';

RectAreaLightUniformsLib.init();

// ---------------------------------------------------------------- night look
export function nightBase(scene, { bg = 0x03050b, fog = 0.012, fogColor = 0x04070f, sky = 0x24385f, ground = 0x0b0806, hemi = 0.35 } = {}) {
  scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.FogExp2(fogColor, fog);
  const h = new THREE.HemisphereLight(sky, ground, hemi);
  scene.add(h);
  return h;
}

// Small procedural night environment so brass and clearcoat pick up believable reflections in the dark.
export function nightEnv(renderer, scene, { intensity = 0.3, warm = 1, cold = 1, warmDir = [0, 0.05, -1], coldDir = [-1, 0.6, 0.6] } = {}) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x060a14, side: THREE.BackSide })));
  const place = (m, dir, d = 18) => { m.position.copy(new THREE.Vector3(...dir).normalize().multiplyScalar(d)); m.lookAt(0, 0, 0); env.add(m); };
  if (warm > 0) place(new THREE.Mesh(new THREE.PlaneGeometry(16, 1.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a2a).multiplyScalar(5 * warm), side: THREE.DoubleSide })), warmDir);
  if (cold > 0) place(new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7090d0).multiplyScalar(1.3 * cold), side: THREE.DoubleSide })), coldDir);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x0c0806, side: THREE.DoubleSide }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -12; env.add(fl);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.035).texture;
  scene.environment = tex;
  scene.environmentIntensity = intensity;
  return tex;
}

export function metalEnv(root, tex, k = 2.5) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial && m.metalness > 0.5) { m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = true; }
  });
}

// Render through our own HDR chain (MSAA, optional bokeh, bloom); render.html then applies ACES + sRGB once and
// adds its grain and vignette on top.
export function bake(renderer, scene, camera, W, H, { bokeh = null, bloom = { strength: 0.5, radius: 0.5, threshold: 0.88 } } = {}) {
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.renderToScreen = false; composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  if (bokeh) composer.addPass(new BokehPass(scene, camera, { focus: bokeh.focus, aperture: bokeh.aperture ?? 0.001, maxblur: bokeh.maxblur ?? 0.006 }));
  if (bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), bloom.strength, bloom.radius, bloom.threshold));
  composer.render();
  const quad = new THREE.Scene();
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: composer.readBuffer.texture })));
  return { scene: quad, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
}

// ---------------------------------------------------------------- posing
const DOWN = new THREE.Vector3(0, -1, 0);
// Rotate a limb pivot so its hanging axis (-y) points at a world-space target; twist spins it about its own axis.
export function aimLimb(limb, target, twist = 0) {
  limb.parent.updateWorldMatrix(true, false);
  const inv = new THREE.Matrix4().copy(limb.parent.matrixWorld).invert();
  const t = target.clone().applyMatrix4(inv).sub(limb.position).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(DOWN, t);
  if (twist) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), twist));
  limb.quaternion.copy(q);
  limb.updateWorldMatrix(false, true);
}
// World position of the centre of a limb's block hand (or foot).
export function handPos(limb, along = 0.19) {
  limb.updateWorldMatrix(true, true);
  const len = limb.userData.length || 2.1;
  return new THREE.Vector3(0, -(len - along), 0).applyMatrix4(limb.matrixWorld);
}
// A point in a limb's local frame, in world space.
export function limbPoint(limb, x, y, z) { limb.updateWorldMatrix(true, true); return new THREE.Vector3(x, y, z).applyMatrix4(limb.matrixWorld); }

// Toy "Roblox sit" on the floor: legs straight out in front (rigid legs have no knees), the legs' underside on the
// boards. lean tilts the torso back (+) or forward (-) about the hips. Returns the figure (root moved down).
export function sitOnFloor(fig, { lean = 0, legSpread = 0.06 } = {}) {
  const r = fig.userData.rig;
  // NOTE: in three.js a NEGATIVE x rotation swings a hanging limb toward the figure's front (+z)
  r.legL.rotation.set(-Math.PI / 2 + lean, 0, legSpread);
  r.legR.rotation.set(-Math.PI / 2 + lean, 0, -legSpread);
  r.body.rotation.x = -lean;
  // body pivots about the hip line (y = 2): keep the hips put while the torso leans
  r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
  fig.position.y = -1.5 * fig.scale.y; // leg block underside (hip y 2 - half leg depth 0.5) lands on y = 0
  return fig;
}

// ---------------------------------------------------------------- set fixes
// The closet's black interior box sits behind the hallway's solid right wall, so the "open a crack" gap would show
// off-white wall. This black card, a hair in front of the wall face and behind the leaf, restores pure darkness.
// Use a NEGATIVE closetOpen with it (a negative angle swings the knob edge out into the hallway).
export function closetVoid(scene) {
  const L = LAYOUT.closet;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w - 0.02, L.h - 0.02), new THREE.MeshBasicMaterial({ color: 0x010101 }));
  m.rotation.y = -Math.PI / 2; m.position.set(L.x - 0.004, L.h / 2, L.z); m.name = 'CLOSET_VOID';
  scene.add(m);
  return m;
}

// A real light gap under the front door. set.js's strip is a glowing bar in FRONT of the door (nothing can stand in
// it), so this hides it and builds the gap instead: a warm emissive card at the back of the 0.12-high slot under the
// slab (the lit corridor floor seen through the gap), optional dark foot occluders standing in that slot, and a
// faint warm line light into the room. level 0..1 dims everything (0 = the light under the door is off).
//   feet: [{x, w}] centre x and width of each foot shadow, in the gap.
export function doorGap(scene, apt, { level = 1, feet = [], glow = 5.0, rect = 14, color = 0xff8a2e, residual = 0 } = {}) {
  const { strip, stripLight } = apt.userData;
  strip.visible = false;
  if (stripLight) { stripLight.intensity = 0; stripLight.visible = false; }
  const z = LAYOUT.door.z; // wall face; the door slab spans z -13.99..-13.69, its underside at y 0.12
  const g = new THREE.Group(); g.name = 'DOOR_GAP';
  // the glowing back of the slot: brighter at the floor (the corridor boards catch the lamp), with a soft top
  const tex = canvasTexture(512, 32, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgb(140,60,18)'); gr.addColorStop(0.45, 'rgb(255,170,90)'); gr.addColorStop(1, 'rgb(255,210,140)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const sx = c.createLinearGradient(0, 0, w, 0); // a little hotter under the middle of the corridor lamp
    sx.addColorStop(0, 'rgba(0,0,0,0.35)'); sx.addColorStop(0.5, 'rgba(0,0,0,0)'); sx.addColorStop(1, 'rgba(0,0,0,0.35)');
    c.fillStyle = sx; c.fillRect(0, 0, w, h);
  });
  const k = Math.max(level, residual);
  const tint = level > 0 ? new THREE.Color(1, 1, 1) : new THREE.Color(1, 0.55, 0.32); // a dying ember is redder
  const backMat = new THREE.MeshBasicMaterial({ map: tex, color: tint.multiplyScalar(glow * k), fog: false });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(LAYOUT.door.w + 0.1, 0.125), backMat);
  back.position.set(0, 0.0625, z + 0.004); g.add(back);
  // the slot's floor seen through the gap: a thin warm sliver of corridor floor
  const sill = new THREE.Mesh(new THREE.PlaneGeometry(LAYOUT.door.w + 0.1, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(level > 0 ? 0xff9a48 : 0xa03a10).multiplyScalar(1.6 * k), fog: false }));
  sill.rotation.x = -Math.PI / 2; sill.position.set(0, 0.0015, z + 0.15); g.add(sill);
  // the foot shadows: near-black blocks standing in the slot, right against the glowing back
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x050302, fog: false });
  for (const f of feet) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(f.w, 0.125, 0.12), shadowMat);
    b.position.set(f.x, 0.0625, z + 0.07); g.add(b);
    // soft penumbra on the sill on both sides of the foot
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(f.w + 0.18, 0.3), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, fog: false }));
    pen.rotation.x = -Math.PI / 2; pen.position.set(f.x, 0.002, z + 0.15); g.add(pen);
  }
  scene.add(g);
  // the line light into the room, split around the feet so their shadows also break the reflection on the boards
  const lines = [];
  if (level > 0) {
    const half = (LAYOUT.door.w - 0.1) / 2;
    const cuts = feet.map((f) => [f.x - f.w / 2, f.x + f.w / 2]).sort((a, b) => a[0] - b[0]);
    let x = -half; const segs = [];
    for (const [a, b] of cuts) { if (a > x) segs.push([x, a]); x = Math.max(x, b); }
    if (x < half) segs.push([x, half]);
    const total = segs.reduce((s2, [a, b]) => s2 + (b - a), 0);
    for (const [a, b] of segs) {
      if (b - a < 0.05) continue;
      const l = new THREE.RectAreaLight(color, rect * level * (2 * half) / total, b - a, 0.12);
      l.position.set((a + b) / 2, 0.07, z + 0.32);
      l.lookAt((a + b) / 2, 0.0, z + 4);
      scene.add(l); lines.push(l);
    }
  }
  return { group: g, lines, back, sill };
}

// A soft glow hugging the gap (the scatter a real lens sees around a bright slit), dark where the feet stand.
export function gapHalo(scene, { strength = 0.6, width = 5.0, height = 0.9, color = 0xff8a30, z = LAYOUT.door.z + 0.35, y = 0.07, feet = [], doorW = LAYOUT.door.w } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  const img = g.createImageData(512, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 512; i++) {
    const u = (i / 511 - 0.5) * 2, v = (j / 127 - 0.5) * 2;
    const xw = (i / 511 - 0.5) * width; // world x
    const du = Math.max(0, Math.abs(xw) - doorW / 2 + 0.2) / (width / 2 - doorW / 2 + 0.2);
    const d = Math.sqrt(du * du + v * v);
    let a = Math.max(0, 1 - d); a *= a;
    for (const f of feet) { const dd = Math.abs(xw - f.x) / (f.w / 2 + 0.12); a *= Math.min(1, 0.12 + 0.88 * Math.max(0, dd - 0.55) / 0.45); }
    const k = (j * 512 + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * a); img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.position.set(0, y, z); m.renderOrder = 3;
  scene.add(m);
  return m;
}

// The hallway floor (and/or living-room floor) of a makeApartment() group, as scene-local material clones.
export function floors(apt) {
  const out = [];
  for (const o of apt.children) if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.rotation.x + Math.PI / 2) < 1e-3 && o.position.y < 0.01) {
    o.material = o.material.clone(); out.push(o);
  }
  return out; // [living-room floor, hallway floor]
}

// A soft additive fan of warm light on the floorboards in front of the door (a game-style light decal; the real
// lights still shade the figures). notches: [{x, w}] darken the fan behind each foot (shadow wedges into the room).
export function floorPool(scene, { strength = 1.0, length = 5.5, width = 7.0, color = 0xff7a22, z0 = LAYOUT.door.z + 0.3, soft = 0.12, notches = [], notchDepth = 0.9 } = {}) {
  const N = 512;
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  for (let j = 0; j < N; j++) {
    const v = j / (N - 1); // 0 at the door, 1 far away
    const half = 0.27 + v * 0.22;
    const fall = Math.exp(-v * 4.0) * (1 - v);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1) - 0.5;
      const edge = Math.max(0, Math.min(1, (half - Math.abs(u)) / (soft + v * 0.35)));
      let a = fall * edge * edge * (3 - 2 * edge);
      for (const nt of notches) { // a shadow wedge that widens as it travels away from the foot
        const cx = nt.x / width * (1 + v * 0.9); // spreads outward with distance (light comes from a wide line)
        const hw = (nt.w / width) * 0.5 * (1 + v * 1.6);
        const d = Math.abs(u - cx) / hw;
        const s = Math.max(0, Math.min(1, (1.0 - d) / 0.35));
        a *= 1 - notchDepth * s * (1 - v * 0.6);
      }
      const k = (j * N + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * Math.min(1, a)); img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  m.rotation.x = -Math.PI / 2; // texture row 0 (v = 0) lands at the -z end, at the door
  m.position.set(0, 0.006, z0 + length / 2);
  m.renderOrder = 1;
  scene.add(m);
  return m;
}

// Soft additive halo hugging the gap (the scatter a real lens would see around a bright slit).
export function stripHalo(scene, { strength = 0.6, width = 5.0, height = 0.9, color = 0xff8a30, z = LAYOUT.door.z + 0.4, y = 0.07 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 256; i++) {
    const u = (i / 255 - 0.5) * 2, v = (j / 127 - 0.5) * 2;
    const du = Math.max(0, Math.abs(u) - 0.5) / 0.5;
    const d = Math.sqrt(du * du + v * v);
    const a = Math.max(0, 1 - d); const k = (j * 256 + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * a * a); img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.position.set(0, y, z); m.renderOrder = 3;
  scene.add(m);
  return m;
}

// Scene-local cheat: a darker ceiling so bounce light doesn't read as a lit band at the top of frame.
export function darkenCeiling(apt, color = 0x55524d) {
  apt.traverse((o) => { if (o.isMesh && Math.abs(o.position.y - LAYOUT.wallH) < 1e-3 && o.geometry.type === 'PlaneGeometry') o.material = new THREE.MeshStandardMaterial({ color, roughness: 0.95 }); });
}

export function subGroup(apt, name) { return apt.children.find((c) => c.name === name) || null; }
// The ENTRY dressing: shoe mat, four sneakers (white, white, black, black) and the jackets.
export function entryProps(apt) {
  const e = subGroup(apt, 'ENTRY');
  const boxes = e ? e.children.filter((c) => c.isMesh && c.position.y < 0.5) : [];
  const mat = boxes.find((c) => c.position.y < 0.1) || null;
  return { mat, shoes: boxes.filter((c) => c !== mat), group: e };
}

// ---------------------------------------------------------------- props + light
// PHONE lock: a plain black slab with a blank glowing screen. Screen faces +z.
export function blankPhone({ scale = 1, glow = 0xbcd6ff, intensity = 2.0, on = true } = {}) {
  const g = new THREE.Group(); g.name = 'PHONE';
  g.add(rbox(0.5 * scale, 0.95 * scale, 0.07 * scale, plastic(0x0b0b0d, { roughness: 0.18, clearcoat: 1 }), 0.06 * scale));
  if (on) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.44 * scale, 0.86 * scale), emissive(glow, intensity)); s.position.z = 0.037 * scale; g.add(s); g.userData.screen = s; }
  return g;
}
// The screen as a light: a soft rect light on the screen plus a point light for falloff on the face.
export function phoneGlow(phone, { color = 0x9fc4ff, rect = 5, point = 3, dist = 5, offset = 0.3, scale = 1 } = {}) {
  const r = new THREE.RectAreaLight(color, rect, 0.44 * scale, 0.86 * scale);
  r.position.set(0, 0, 0.05); r.rotation.set(0, Math.PI, 0); // rect lights emit along local -z: flip to +z
  phone.add(r);
  const p = new THREE.PointLight(color, point, dist, 2); p.position.set(0, 0, offset); phone.add(p);
  return { rect: r, point: p };
}

// Moonlight through half-closed blinds: a soft-edged slatted pattern for SpotLight.map (needs castShadow = true).
export function blindsTexture({ slats = 9, duty = 0.5, soft = 0.3, frame = 0.12 } = {}) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const x0 = w * frame, x1 = w * (1 - frame), y0 = h * frame, y1 = h * (1 - frame), step = (y1 - y0) / slats;
    for (let i = 0; i < slats; i++) {
      const top = y0 + i * step, bh = step * duty;
      const gr = g.createLinearGradient(0, top, 0, top + bh);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(soft, '#fff'); gr.addColorStop(1 - soft, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x0, top, x1 - x0, bh);
    }
  });
}

export { THREE };

// Scene-local fix for Milo's molded hair: figures.js gives him a top cap, a fringe and a narrow band at the back, so
// on three-quarter-back angles the back of his head reads as bare skin. This adds a molded hair shell over the back
// of the head, from the band down to just above the neck (the face decal side stays clear).
export function miloBackHair(fig, color = 0x141414) {
  const head = fig.userData.rig.head;
  const R = 0.62 * 1.055, top = 0.47, back = -0.38, side = 0.12;
  const t0 = Math.PI * 0.53, tl = Math.PI * 0.94;
  const geo = new THREE.CylinderGeometry(R, R * 0.98, top - back, 48, 6, true, t0, tl);
  // a molded hairline: high above the ear at the sides, sweeping down to the nape at the back
  const pos = geo.attributes.position, h = top - back;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let th = Math.atan2(x, z); if (th < 0) th += Math.PI * 2;
    const u = Math.min(1, Math.abs(th - Math.PI) / (tl / 2)); // 0 at the back, 1 at the side edges
    const w = u * u * (3 - 2 * u);
    const bottom = back + (side - back) * w; // local hairline height at this angle
    const k = (y + h / 2) / h; // 0 bottom row .. 1 top row
    const yy = bottom + (top - bottom) * k;
    pos.setY(i, yy - (top + back) / 2);
  }
  geo.computeVertexNormals();
  const mat = plastic(color, { roughness: 0.3 }); mat.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(geo, mat);
  shell.position.y = (top + back) / 2; shell.castShadow = true; shell.receiveShadow = true;
  head.add(shell);
  return shell;
}

// The night hallway for the floor-level coverage (S12, S13): the complete apartment with the closet open a crack
// (pure darkness in the gap), the light on under the front door, the sneakers kicked to the walls by the tackle,
// waxed boards with a whisper of cold ambient, brass with night reflections. Returns { apt, env }.
export function nightHall(scene, renderer, { closetOpen = -0.13, strip = true, feet = [], hemi = 0.28, fog = 0.012, floorAmbient = 0.2 } = {}) {
  nightBase(scene, { sky: 0x22365e, ground: 0x0b0705, hemi, fog });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: strip ? 1.0 : 0.05 });
  const apt = makeApartmentRef({ closetOpen, doorStrip: strip });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x5a5650);
  const { shoes } = entryProps(apt);
  [[-3.0, 1.2, 0.5], [-2.6, 2.2, -0.3], [2.75, 1.0, -0.4], [3.05, 2.1, 0.2]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.set(x, 0.24, LAYOUT.door.z + dz); shoes[i].rotation.y = ry; }
  });
  if (strip) {
    doorGap(scene, apt, { level: 1, feet, glow: 4.5, rect: 8 });
    floorPool(scene, { strength: 0.8, length: 7.0, width: 7.2, soft: 0.16, notches: feet });
    gapHalo(scene, { strength: 0.6, width: 5.4, height: 0.8, feet });
  } else {
    doorGap(scene, apt, { level: 0, feet: [] });
  }
  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) {
    f.material.roughness = 0.36; f.material.envMapIntensity = 0.6;
    f.material.emissive = new THREE.Color(0.4, 0.55, 1.5); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = floorAmbient;
  }
  return { apt, env };
}

// "Wild wall" (a standard set cheat): hide the hallway's RIGHT wall run (the wall, its baseboard, the closet and the
// bathroom block behind it) so a lens can sit back beyond it and look across the hallway at the left wall with a
// longer focal length. Only for shots whose frame never shows that wall.
export function wildWallRight(scene, apt) {
  const near = (a, b, e = 0.06) => Math.abs(a - b) < e;
  for (const o of apt.children) {
    if (!o.isMesh) continue;
    const p = o.position;
    if (near(p.x, LAYOUT.hall.x1 + 0.175) && p.z < LAYOUT.hall.zOpen) o.visible = false; // the right hallway wall
    if (near(p.x, LAYOUT.hall.x1 - 0.05) && p.z < LAYOUT.hall.zOpen) o.visible = false; // its baseboard
    if (p.x > LAYOUT.hall.x1 + 0.3 && p.x < LAYOUT.room.x1 + 0.4 && p.z < LAYOUT.room.z0 - 0.3) o.visible = false; // bathroom block + roof
  }
  if (apt.userData.closet) apt.userData.closet.visible = false;
  const v = scene.getObjectByName('CLOSET_VOID'); if (v) v.visible = false;
}

// One soft sliver of moonlight (a gap between two blind slats) for SpotLight.map: a single soft-edged band.
export function sliverTexture({ width = 0.16, soft = 0.5, angle = -0.12, length = 0.8 } = {}) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2); g.rotate(angle);
    const bh = h * width;
    const gr = g.createLinearGradient(0, -bh / 2, 0, bh / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(soft / 2, '#fff'); gr.addColorStop(1 - soft / 2, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(-w * length / 2, -bh / 2, w * length, bh);
    // soften the two ends
    const ex = g.createLinearGradient(-w * length / 2, 0, w * length / 2, 0);
    ex.addColorStop(0, 'rgba(0,0,0,1)'); ex.addColorStop(0.2, 'rgba(0,0,0,0)'); ex.addColorStop(0.8, 'rgba(0,0,0,0)'); ex.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = ex; g.fillRect(-w * length / 2, -bh / 2, w * length, bh);
    g.restore();
  });
}

// A fuller molded hair shell for Milo (S11's three-quarter-away start frame): it wraps from the fringe at one temple,
// round the back, to the other temple, so his head reads as a molded hairdo from any angle, not a skin cylinder with a
// black back patch. The hairline is high at the temples (it tucks under the fringe), above the ears at the sides and
// down to the nape at the back. front: half-angle of the open face zone (radians from the face centre).
export function miloHairWrap(fig, { color = 0x141414, front = 0.8, temple = 0.3, ear = 0.08, nape = -0.36 } = {}) {
  const head = fig.userData.rig.head;
  const R = 0.62 * 1.05, top = 0.5;
  const t0 = front, tl = Math.PI * 2 - 2 * front;
  const geo = new THREE.CylinderGeometry(R, R * 0.985, 1, 72, 8, true, t0, tl);
  const pos = geo.attributes.position;
  const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let th = Math.atan2(x, z); if (th < 0) th += Math.PI * 2; // 0 = face centre
    const a = Math.min(th, Math.PI * 2 - th); // angle from the face centre, 0..PI
    // hairline height: temple (a = front) -> above the ear (a = PI/2) -> nape (a = PI)
    const bottom = a < Math.PI / 2
      ? temple + (ear - temple) * sm(front, Math.PI / 2, a)
      : ear + (nape - ear) * sm(Math.PI / 2, Math.PI, a);
    const k = y + 0.5; // 0 bottom row .. 1 top row
    pos.setY(i, bottom + (top - bottom) * k);
  }
  geo.computeVertexNormals();
  const mat = plastic(color, { roughness: 0.3 }); mat.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(geo, mat);
  shell.castShadow = true; shell.receiveShadow = true;
  head.add(shell);
  return shell;
}
