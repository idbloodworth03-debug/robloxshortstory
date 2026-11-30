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
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7a3810).multiplyScalar(warm) }));
  floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(0, -1.9, 4); env.add(floorGlow);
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
export function floorPool(scene, { strength = 1.0, length = 5.5, width = 7.0, color = 0xff7a22, z0 = LAYOUT.door.z + 0.32 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const img = g.createImageData(512, 512);
  for (let j = 0; j < 512; j++) {
    const v = j / 511; // 0 at the door, 1 far away
    const half = 0.25 + v * 0.22; // fan widens away from the door (in normalized width units)
    const fall = Math.exp(-v * 4.2) * (1 - v);
    for (let i = 0; i < 512; i++) {
      const u = Math.abs(i / 511 - 0.5);
      const edge = Math.max(0, Math.min(1, (half - u) / (0.1 + v * 0.25)));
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

// Boost reflections on metal (brass) so it reads in the dark. scene.environmentIntensity overrides a material's
// envMapIntensity unless the material carries its own envMap, so metals get the env texture explicitly.
export function tuneMaterials(root, { metalEnv = 2.5, env = null } = {}) {
  const tex = env || root.environment;
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m.isMeshStandardMaterial && m.metalness > 0.5 && tex) { m.envMap = tex; m.envMapIntensity = metalEnv; m.needsUpdate = true; }
  });
}

// A slide sandal: a foot-shaped sole with a wide arched strap. Built at Brody's foot scale (about 1.15 x 1.6).
export function makeSandal(color, { scale = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'SANDAL';
  const mat = plastic(color, { roughness: 0.38, clearcoat: 0.8 });
  const dark = plastic(new THREE.Color(color).multiplyScalar(0.62).getHex(), { roughness: 0.5, clearcoat: 0.4 });
  const sole = rbox(1.15, 0.2, 1.75, mat, 0.09); sole.position.y = 0.1; g.add(sole);
  const bed = rbox(1.0, 0.05, 1.6, dark, 0.02); bed.position.y = 0.205; g.add(bed); // footbed, a shade darker
  // arched strap over the front half: two side walls + a rounded top band
  for (const s of [-1, 1]) { const w = rbox(0.16, 0.36, 0.72, mat, 0.06); w.position.set(s * 0.5, 0.36, 0.28); g.add(w); }
  const top = rbox(1.16, 0.18, 0.74, mat, 0.08); top.position.set(0, 0.56, 0.28); g.add(top);
  const under = rbox(0.86, 0.04, 0.6, new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 }), 0.01); under.position.set(0, 0.46, 0.28); g.add(under);
  g.scale.setScalar(scale);
  return g;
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

export { C, plastic, matte, rbox, shadowed, woodTexture };
