// Helpers for group g2-door (S07, S08, S09, S09B, S10). Shared libs stay untouched; everything here is additive.
import * as THREE from 'three';
import { C, plastic, matte, rbox, shadowed, woodTexture } from './materials.js';
import { LAYOUT } from './set.js';

// Night base: deep blue-black background + fog + a faint cold sky/ground fill so shadows are never pitch black.
export function nightBase(scene, { sky = 0x22345a, ground = 0x0a0705, hemi = 0.7, fog = 0.018, bg = 0x020307 } = {}) {
  scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.FogExp2(0x03050a, fog);
  const h = new THREE.HemisphereLight(sky, ground, hemi);
  scene.add(h);
  return h;
}

// A tiny procedural environment (dark blue room, warm strip low, cold blue panel high) so brass and clearcoat
// pick up believable night reflections instead of reading as flat black metal.
export function nightEnvironment(renderer, scene, { intensity = 0.6, warm = 1.0, cold = 1.0 } = {}) {
  if (!renderer) return null;
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(40, 20, 40), new THREE.MeshBasicMaterial({ color: 0x070b14, side: THREE.BackSide }));
  room.position.y = 8; env.add(room);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(18, 0.8, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a2a).multiplyScalar(4 * warm) }));
  strip.position.set(0, 0.2, -19); env.add(strip);
  // the warm pool on the floorboards in front of the door (what brass facing the room reflects when it looks down)
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7a3810).multiplyScalar(warm) }));
  floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(0, -1.9, 5); env.add(floorGlow);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6f8fd0).multiplyScalar(1.2 * cold) }));
  panel.position.set(-12, 10, 10); panel.lookAt(0, 4, 0); env.add(panel);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.04);
  scene.environment = rt.texture;
  scene.environmentIntensity = intensity;
  return rt.texture;
}

// Warm bounce off the floor in front of the door: a soft area light lying on the boards, facing up, so the lower
// door, the trim and the first metre of the walls glow without a point-light hotspot. Call after stripLine().
export function stripBounce(scene, { intensity = 3, width = 4.2, depth = 2.6, color = 0xff8a3a, dz = 1.5, y = 0.05, aimY = 1.2 } = {}) {
  const r = new THREE.RectAreaLight(color, intensity, width, depth);
  r.position.set(0, y, LAYOUT.door.z + dz);
  r.lookAt(0, aimY, LAYOUT.door.z); // lies on the boards, tipped up toward the door (keeps the ceiling dark)
  scene.add(r);
  return r;
}

// The strip under the door as a real line light (RectAreaLight, no shadows) plus a saturated orange strip mesh.
// `apt` is the makeApartment() group. Keeps the lib's shadow-casting spot (dimmed) for silhouettes.
let rectInit = false;
export async function stripLine(scene, apt, { intensity = 14, spot = 25, stripGlow = 2.2, on = true, width = 3.6 } = {}) {
  const { strip, stripLight } = apt.userData;
  if (!on) {
    strip.material = new THREE.MeshStandardMaterial({ color: 0x050302, roughness: 1 });
    return null;
  }
  strip.material = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff7a1e, emissiveIntensity: stripGlow });
  strip.scale.y = 0.6; strip.position.y = 0.04;
  if (stripLight) stripLight.intensity = spot;
  if (!rectInit) {
    const { RectAreaLightUniformsLib } = await import('three/addons/lights/RectAreaLightUniformsLib.js');
    RectAreaLightUniformsLib.init(); rectInit = true;
  }
  const rect = new THREE.RectAreaLight(0xff8a2e, intensity, width, 0.12);
  rect.position.set(0, 0.07, LAYOUT.door.z + 0.36);
  rect.lookAt(0, 0.0, LAYOUT.door.z + 4); // faces into the apartment, slightly down onto the boards
  scene.add(rect);
  return rect;
}

// A soft additive pool of warm light fanning out over the floorboards from the gap under the door
// (game-style light decal; the real lights still do the shading on figures).
export function floorPool(scene, { strength = 1.0, length = 5.5, width = 7.0, color = 0xff7a22, z0 = LAYOUT.door.z + 0.32, soft = 0.1 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const img = g.createImageData(512, 512);
  for (let j = 0; j < 512; j++) {
    const v = j / 511; // 0 at the door, 1 far away
    const half = 0.25 + v * 0.22; // fan widens away from the door (in normalized width units)
    const fall = Math.exp(-v * 4.2) * (1 - v);
    for (let i = 0; i < 512; i++) {
      const u = Math.abs(i / 511 - 0.5);
      const edge = Math.max(0, Math.min(1, (half - u) / (soft + v * 0.35)));
      const a = fall * edge * edge * (3 - 2 * edge);
      const k = (j * 512 + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * Math.min(1, a));
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  m.rotation.x = -Math.PI / 2; // canvas row 0 (flipY -> v=1, local +y) lands at the -z end, i.e. at the door
  m.position.set(0, 0.006, z0 + length / 2);
  m.renderOrder = 1;
  scene.add(m);
  return m;
}

// A soft additive halo hugging the gap under the door (fakes the bloom/scatter a real camera would see).
export function stripHalo(scene, { strength = 0.6, width = 6.0, height = 1.6, color = 0xff8a30, z = LAYOUT.door.z + 0.45 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 256; i++) {
    const u = (i / 255 - 0.5) * 2, v = (j / 127 - 0.5) * 2; // -1..1
    const du = Math.max(0, Math.abs(u) - 0.45) / 0.55; // flat across the door width, soft ends
    const d = Math.sqrt(du * du + v * v);
    const a = Math.max(0, 1 - d); const k = (j * 256 + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * a * a); img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.position.set(0, 0.06, z); m.renderOrder = 3;
  scene.add(m);
  return m;
}

// Boost reflections on metal (brass) so it reads in the dark. scene.environmentIntensity overrides a material's
// envMapIntensity unless the material carries its own envMap, so metals get the env texture explicitly.
// Optional metalness/roughness overrides let brass pick up warm diffuse light where a pure mirror would only show the
// dark ceiling (e.g. a low camera looking up at a vertical brass plate).
export function tuneMaterials(root, { metalEnv = 2.5, env = null, metalness = null, roughness = null } = {}) {
  const tex = env || root.environment;
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m.isMeshStandardMaterial && m.metalness > 0.5) {
      if (tex) { m.envMap = tex; m.envMapIntensity = metalEnv; }
      if (metalness !== null) m.metalness = metalness;
      if (roughness !== null) m.roughness = roughness;
      m.needsUpdate = true;
    }
  });
}

// A slide sandal: a rounded foot-shaped sole (toe and heel fully round) with one wide arched strap over the front half.
// Built at Brody's foot scale (about 1.1 x 1.8); origin on the floor under the sole's centre, toe toward +z.
function roundedRectShape(w, h, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export function makeSandal(color, { scale = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'SANDAL';
  const mat = plastic(color, { roughness: 0.34, clearcoat: 0.85 });
  const dark = plastic(new THREE.Color(color).multiplyScalar(0.6).getHex(), { roughness: 0.5, clearcoat: 0.4 });
  const soleGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.06, 1.76, 0.44), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 16 });
  soleGeo.rotateX(Math.PI / 2); // shape xy -> xz, extrusion goes down
  const sole = shadowed(new THREE.Mesh(soleGeo, mat)); sole.position.y = 0.2; g.add(sole);
  const bedGeo = new THREE.ShapeGeometry(roundedRectShape(0.9, 1.6, 0.38), 16); bedGeo.rotateX(-Math.PI / 2);
  const bed = new THREE.Mesh(bedGeo, dark); bed.position.y = 0.245; bed.receiveShadow = true; g.add(bed); // footbed, a shade darker
  // the arched strap: a half-annulus extruded across the foot, rounded by a bevel
  const arch = new THREE.Shape();
  arch.absarc(0, 0, 0.6, 0, Math.PI, false); arch.absarc(0, 0, 0.47, Math.PI, 0, true);
  const strapGeo = new THREE.ExtrudeGeometry(arch, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3, curveSegments: 24 });
  strapGeo.translate(0, 0, -0.28);
  const strap = shadowed(new THREE.Mesh(strapGeo, mat)); strap.position.set(0, 0.2, 0.3); strap.scale.set(0.98, 0.72, 1); g.add(strap);
  g.scale.setScalar(scale);
  return g;
}

// set.js's hallway right wall is one plane over the closet opening, so the closet's black interior box sits behind
// it and the "dark gap" / slat gaps show off-white wall. This black void card, a hair in front of that wall plane and
// behind the slats, restores "pure darkness" inside the closet. Use a NEGATIVE closetOpen with it: in set.js a
// positive value swings the leaf into the closet (behind the wall), a negative one swings it out into the hallway.
export function closetVoid(scene) {
  const L = LAYOUT.closet;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w - 0.02, L.h - 0.02), new THREE.MeshBasicMaterial({ color: 0x010101 }));
  m.rotation.y = -Math.PI / 2; // faces -x, into the hallway
  m.position.set(L.x - 0.004, L.h / 2, L.z);
  m.name = 'CLOSET_VOID';
  scene.add(m);
  return m;
}

// Scene-local cheat: a darker ceiling so the warm floor bounce doesn't read as a lit ceiling band at the top of frame.
export function darkenCeiling(apt, color = 0x5a5650) {
  apt.traverse((o) => { if (o.isMesh && Math.abs(o.position.y - LAYOUT.wallH) < 1e-3 && o.geometry.type === 'PlaneGeometry') o.material = new THREE.MeshStandardMaterial({ color, roughness: 0.95 }); });
}

// A soft blob shadow decal on the floor (multiplied darkening), for objects in mid-air: bigger + softer = higher.
let blobTex = null;
export function blobShadow(scene, { x = 0, z = 0, w = 1.4, d = 2.0, opacity = 0.55, rot = 0 } = {}) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.55, 'rgba(0,0,0,0.6)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -3 }));
  m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.008, z); m.renderOrder = 2;
  scene.add(m);
  return m;
}

// Lay a figure flat on its back. Returns a wrapper group; head points toward `headDir` (radians around y, 0 = -z).
export function layOnBack(fig, { headDir = 0, lift = 0.62 } = {}) {
  const wrap = new THREE.Group();
  fig.rotation.x = -Math.PI / 2; // face up, head toward -z
  fig.position.y = lift;
  wrap.add(fig);
  wrap.rotation.y = headDir;
  return wrap;
}

// A small warm glint (for brass catches). Pure emissive sprite-like sphere.
export function glint(color = 0xffc070, r = 0.04, intensity = 8) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity / 8) }));
}

// Dust specks drifting down from the top of the door frame (for the knock frames).
export function dust(scene, { n = 60, x0 = -2.2, x1 = 2.2, y0 = 6.5, y1 = 8.3, z = LAYOUT.door.z + 0.6, spread = 0.6, color = 0xb8a088, seed = 7, size = 0.008, opacity = 0.45 } = {}) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const geo = new THREE.SphereGeometry(size, 6, 4); // tiny specks
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat);
    const k = rnd(); // denser near the top of the frame, thinning as it falls
    m.position.set(x0 + rnd() * (x1 - x0), y1 - k * k * (y1 - y0), z + (rnd() - 0.5) * spread);
    m.scale.setScalar(0.6 + rnd() * 1.4);
    g.add(m);
  }
  scene.add(g);
  return g;
}

// ---------------------------------------------------------------- additions for the complete, lived-in set
// Find the dressing meshes of a makeApartment() group by their sub-group name (KITCHEN, LIVING, ENTRY, CORRIDOR).
export function subGroup(apt, name) { return apt.children.find((c) => c.name === name) || null; }

// The ENTRY dressing's shoe mat and its four sneakers (in creation order: mat, white, white, black, black).
export function entryProps(apt) {
  const e = subGroup(apt, 'ENTRY');
  const boxes = e ? e.children.filter((c) => c.isMesh && c.position.y < 0.5) : [];
  const mat = boxes.find((c) => c.position.y < 0.1) || null;
  const shoes = boxes.filter((c) => c !== mat);
  return { mat, shoes, jackets: e ? e.children.filter((c) => c.isMesh && c.position.y > 4) : [] };
}

// Moonlight through half-closed blinds: a soft-edged slatted pattern for SpotLight.map (needs castShadow = true).
export function blindsTexture({ slats = 9, duty = 0.5, soft = 0.3, frame = 0.1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  const x0 = 256 * frame, x1 = 256 * (1 - frame), y0 = 256 * frame, y1 = 256 * (1 - frame), step = (y1 - y0) / slats;
  for (let i = 0; i < slats; i++) {
    const top = y0 + i * step, bh = step * duty;
    const gr = g.createLinearGradient(0, top, 0, top + bh);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(soft, '#fff'); gr.addColorStop(1 - soft, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x0, top, x1 - x0, bh);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Render through our own HDR chain (MSAA, optional bokeh, bloom) and hand render.html a full-screen quad, so its
// ACES tone mapping + sRGB output run exactly once and its grain/vignette still apply. Bloom makes the strip glow.
export async function bake(renderer, scene, camera, W, H, { bokeh = null, bloom = { strength: 0.45, radius: 0.5, threshold: 0.9 } } = {}) {
  const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
  const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
  const { BokehPass } = await import('three/addons/postprocessing/BokehPass.js');
  const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');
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

export { C, plastic, matte, rbox, shadowed, woodTexture };
