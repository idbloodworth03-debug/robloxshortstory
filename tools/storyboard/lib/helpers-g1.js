// Helpers for group g1-open (S01, S02, S04, S05, S06). Additive only: the shared libs stay untouched.
//  - nightBase / nightEnv / metalEnv: deep blue-black night look with believable brass and clearcoat reflections
//  - aimLimb / reach: point a single-segment toy limb at a world target (no guessing rotation signs)
//  - makeForearm / addThumb: hand-only inserts (S01, S04, S06) with a sleeve cuff, wristband and a block thumb
//  - blindsTexture: projected moonlight through window blinds (SpotLight.map)
//  - bake: our own HDR pass chain (MSAA render, optional bokeh, bloom) shown on a full-screen quad, so the
//    renderer in render.html applies ACES tone mapping + sRGB exactly once and still adds its grain/vignette.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { C, plastic, matte, rbox, emissive, shadowed, canvasTexture } from './materials.js';

// ---------- night look ----------
export function nightBase(scene, { bg = 0x03050b, fog = 0.016, fogColor = 0x04070f, sky = 0x223660, ground = 0x0a0706, hemi = 0.35 } = {}) {
  scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.FogExp2(fogColor, fog);
  const h = new THREE.HemisphereLight(sky, ground, hemi);
  scene.add(h);
  return h;
}

// Small procedural night environment: dark blue room, a warm strip low on one side, a cold window panel high
// on the other, a cold phone-glow patch. Brass and clearcoat pick up night reflections instead of going black.
export function nightEnv(renderer, scene, { intensity = 0.35, warm = 1, cold = 1, warmDir = [0, 0.1, -1], coldDir = [-1, 0.6, 0.6], floor = 0x0c0806 } = {}) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x060a14, side: THREE.BackSide })));
  const place = (m, dir, d = 18) => { const v = new THREE.Vector3(...dir).normalize().multiplyScalar(d); m.position.copy(v); m.lookAt(0, 0, 0); env.add(m); };
  if (warm > 0) place(new THREE.Mesh(new THREE.PlaneGeometry(16, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a2a).multiplyScalar(5 * warm), side: THREE.DoubleSide })), warmDir);
  if (cold > 0) place(new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7090d0).multiplyScalar(1.4 * cold), side: THREE.DoubleSide })), coldDir);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: floor, side: THREE.DoubleSide }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -12; env.add(fl);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.035).texture;
  scene.environment = tex;
  scene.environmentIntensity = intensity;
  return tex;
}

// Metals get the env texture explicitly (scene.environmentIntensity would otherwise flatten them).
export function metalEnv(root, tex, k = 2.5) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial && m.metalness > 0.5) { m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = true; }
  });
}

// ---------- posing ----------
const DOWN = new THREE.Vector3(0, -1, 0);
// Rotate a limb pivot so its hanging axis (-y) points at a world-space target. twist spins it about its own axis.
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
export function handPos(limb) {
  limb.updateWorldMatrix(true, true);
  const len = limb.userData.length || 2.1;
  return new THREE.Vector3(0, -(len - 0.19), 0).applyMatrix4(limb.matrixWorld);
}
// Aim the limb at target and slide the whole figure (x/z only unless freeY) so the hand lands on it.
export function reach(fig, limb, target, { iters = 4, freeY = false, twist = 0 } = {}) {
  for (let i = 0; i < iters; i++) {
    aimLimb(limb, target, twist);
    const d = target.clone().sub(handPos(limb));
    fig.position.x += d.x; fig.position.z += d.z; if (freeY) fig.position.y += d.y;
    fig.updateWorldMatrix(true, true);
  }
  aimLimb(limb, target, twist);
}

// The block hand mesh of a figure limb (the last child at the bottom).
export function handMesh(limb) {
  let best = null;
  for (const c of limb.children) if (c.isMesh && (!best || c.position.y < best.position.y)) best = c;
  return best;
}

// A molded block thumb on a block hand (hand-only inserts). side: +1/-1 = which face of the hand (local x).
export function addThumb(hand, color, { side = 1, size = 1, tilt = 0.35, out = 0.0, along = 0.02 } = {}) {
  const p = hand.geometry.parameters || { width: 0.78, height: 0.42, depth: 0.78 };
  const t = rbox(0.24 * size, 0.42 * size, 0.26 * size, plastic(color), 0.1);
  t.position.set(side * (p.width / 2 + 0.06 * size + out), -p.height * 0.1 + along, p.depth * 0.18);
  t.rotation.z = side * tilt;
  hand.add(t);
  return t;
}

// A standalone forearm for hand-only inserts. Pivot at the elbow end, hand hangs along -y (like figure limbs).
//   sleeve: { color, len } (Milo's hoodie), skin: { color, len } (Brody's bare forearm), cuff, wristband, thumb
export function makeForearm({ skin = C.miloSkin, sleeve = null, skinLen = 0, cuff = false, wristband = null, thumb = null, w = 1, d = 1 } = {}) {
  const pivot = new THREE.Group();
  let y = 0;
  if (sleeve) {
    const s = rbox(w, sleeve.len, d, plastic(sleeve.color, { roughness: 0.62, clearcoat: 0.25 }), 0.12);
    s.position.y = y - sleeve.len / 2; pivot.add(s); y -= sleeve.len;
    if (cuff) { // ribbed hoodie cuff: a slightly narrower, darker band at the sleeve end
      const cm = plastic(0x2e3035, { roughness: 0.7, clearcoat: 0.15 });
      const c = rbox(w * 0.96, 0.3, d * 0.96, cm, 0.1); c.position.y = y + 0.1; pivot.add(c);
      for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.28, d * 0.97), matte(0x232428, 0.8)); r.position.set(-w * 0.42 + i * w * 0.14, y + 0.1, 0); pivot.add(r); }
    }
  }
  if (skinLen) { const s = rbox(w, skinLen, d, plastic(skin), 0.1); s.position.y = y - skinLen / 2; pivot.add(s); y -= skinLen; }
  if (wristband) { const wb = rbox(w * 1.08, 0.24, d * 1.08, plastic(wristband, { roughness: 0.6 }), 0.06); wb.position.y = y + 0.16; pivot.add(wb); }
  const hand = rbox(w * 0.78, 0.42, d * 0.78, plastic(skin), 0.1);
  hand.position.y = y - 0.19; pivot.add(hand); y -= 0.38;
  if (thumb) addThumb(hand, skin, thumb);
  pivot.userData = { length: -y, hand };
  return pivot;
}

// ---------- light ----------
// Moonlight through blinds: a soft-edged slatted pattern for SpotLight.map (needs castShadow = true).
export function blindsTexture({ slats = 9, duty = 0.55, soft = 0.25, frame = 0.12 } = {}) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const x0 = w * frame, x1 = w * (1 - frame), y0 = h * frame, y1 = h * (1 - frame);
    const step = (y1 - y0) / slats;
    for (let i = 0; i < slats; i++) {
      const top = y0 + i * step, bh = step * duty;
      const gr = g.createLinearGradient(0, top, 0, top + bh);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(soft, '#fff'); gr.addColorStop(1 - soft, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x0, top, x1 - x0, bh);
    }
  });
}

let rectReady = false;
export async function rectLights() {
  if (rectReady) return;
  const { RectAreaLightUniformsLib } = await import('three/addons/lights/RectAreaLightUniformsLib.js');
  RectAreaLightUniformsLib.init(); rectReady = true;
}

// Phone screen as a light: a soft RectAreaLight on the screen face plus a small point light for falloff on
// nearby surfaces. `phone` is a makePhone() group (screen faces its local +z).
export async function phoneGlow(scene, phone, { color = 0x9fc4ff, rect = 6, point = 3, dist = 5, offset = 0.25, scale = 1 } = {}) {
  await rectLights();
  phone.updateWorldMatrix(true, true);
  const r = new THREE.RectAreaLight(color, rect, 0.44 * scale, 0.86 * scale);
  r.position.set(0, 0, 0.05); r.rotation.y = 0; // RectAreaLight emits along its local -z; flip to +z
  r.rotation.set(0, Math.PI, 0);
  phone.add(r);
  const p = new THREE.PointLight(color, point, dist, 2);
  p.position.set(0, 0, offset); phone.add(p);
  return { rect: r, point: p };
}

// A plain-black phone slab with a blank glowing screen (PHONE lock), at any scale. Screen faces +z.
export function blankPhone({ scale = 1, glow = 0xbcd6ff, intensity = 2.2, on = true } = {}) {
  const g = new THREE.Group(); g.name = 'PHONE';
  g.add(rbox(0.5 * scale, 0.95 * scale, 0.07 * scale, plastic(0x0b0b0d, { roughness: 0.18, clearcoat: 1 }), 0.06 * scale));
  if (on) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.44 * scale, 0.86 * scale), emissive(glow, intensity)); s.position.z = 0.037 * scale; g.add(s); g.userData.screen = s; }
  return g;
}

// ---------- render ----------
// Render the scene through our own HDR chain and hand render.html a full-screen quad of the result.
export function bake(renderer, scene, camera, W, H, { bokeh = null, bloom = { strength: 0.6, radius: 0.5, threshold: 0.9 } } = {}) {
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.renderToScreen = false;
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  if (bokeh) composer.addPass(new BokehPass(scene, camera, { focus: bokeh.focus, aperture: bokeh.aperture ?? 0.001, maxblur: bokeh.maxblur ?? 0.006 }));
  if (bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), bloom.strength, bloom.radius, bloom.threshold));
  composer.render();
  const quad = new THREE.Scene();
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: composer.readBuffer.texture })));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return { scene: quad, camera: cam };
}

export { THREE };

// ---------- props ----------
// The fridge note for close inserts: one sheet of yellowed lined notebook paper, BLANK (faint ruled lines and a
// faint margin only), with a clearly jagged torn bottom edge and a pale fibrous tear line. Same 1.5 x 2.0 footprint
// and two crooked tape strips as set.js makeNote(), so it drops in at the same transform.
export function makeTornNote({ tearAt = 0.84, amp = 16, seed = 11 } = {}) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const pts = [];
  let drift = 0;
  for (let x = 0; x <= 512; x += 6 + Math.floor(rnd() * 10)) { drift = drift * 0.7 + (rnd() - 0.5) * amp; pts.push([x, 680 * tearAt + drift + (rnd() - 0.5) * amp * 0.6]); }
  pts.push([512, 680 * tearAt + (rnd() - 0.5) * amp]);
  const tex = canvasTexture(512, 680, (g, w, h) => {
    g.fillStyle = '#e6d6a0'; g.fillRect(0, 0, w, h);
    const grd = g.createRadialGradient(w * 0.5, h * 0.45, 50, w * 0.5, h * 0.45, w * 0.8);
    grd.addColorStop(0, 'rgba(255,250,225,0.25)'); grd.addColorStop(1, 'rgba(150,115,50,0.28)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(95,125,175,0.42)'; g.lineWidth = 2;
    for (let y = 78; y < h; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = 'rgba(205,95,95,0.4)'; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, h); g.stroke();
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(150,115,55,${0.03 + rnd() * 0.05})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 12 + rnd() * 40, 0, Math.PI * 2); g.fill(); }
    // pale fibrous band just above the tear
    g.strokeStyle = 'rgba(250,244,222,0.9)'; g.lineWidth = 6; g.lineJoin = 'round';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y - 3) : g.moveTo(x, y - 3))); g.stroke();
    // cut away everything below the jagged tear
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, h);
    pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(w, h); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide }));
  m.receiveShadow = true; m.castShadow = true;
  const g = new THREE.Group(); g.add(m); g.name = 'NOTE';
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xe2d08c, transparent: true, opacity: 0.85, roughness: 0.5 });
  for (const sgn of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.17), tapeMat); t.position.set(sgn * 0.55, 0.95, 0.006); t.rotation.z = sgn * 0.5; g.add(t); }
  g.rotation.z = 0.06; // taped crookedly
  g.userData.tearY = (u) => 1.0 - 2.0 * tearAt; // approx local y of the tear line
  return g;
}
