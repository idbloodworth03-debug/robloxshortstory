// Animation helpers for group G1 (S01, S02, S03, S04, S05, S06). Own file: the shared libs stay untouched.
//  - liveBake: the same HDR chain as the storyboard bake() (MSAA HalfFloat render, optional bokeh, bloom, shown on a
//    full-screen quad so animate.html applies ACES + sRGB exactly once), but re-rendered on every frame: call
//    live.render() at the end of update(t).
//  - pure-time motion: noise1 (smooth value noise), impact (a knock: full displacement ON the event frame, then a
//    damped rattle), flare (a light spike that decays), settle (eased move with a small overshoot), pulse windows
//  - doorLeaf: split a set.js front door into its fixed trim and a moving leaf (slab, panels, hardware), so a knock
//    jolts the door inside its frame
//  - motes: drifting dust motes (additive points) whose brightness follows a light-pool function, pure in t
//  - g4: a frozen snapshot of the helpers-g4.js functions the approved S03 frame was built with (that file belongs to
//    another group and may change while we work)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { C, plastic, matte, rbox, emissive, canvasTexture, brass } from './materials.js';
import { LAYOUT } from './set.js';

RectAreaLightUniformsLib.init();

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const remap = (t, t0, t1) => clamp01((t - t0) / Math.max(1e-6, t1 - t0));
export const smooth = (k) => k * k * (3 - 2 * k);
export const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const outCubic = (k) => 1 - Math.pow(1 - k, 3);
export const sine = (k) => 0.5 - 0.5 * Math.cos(Math.PI * k);

// ---------------------------------------------------------------- render
// Software GL (SwiftShader) makes a live 1080x1920 MSAA HDR frame cost seconds, so the 3D renders at `scale` of the
// output size (MSAA 4x) and the display quad upsamples it with a gentle unsharp mask (in a compressed range, so the
// hot strip light gets no halo). Motion blur is done here too, in GL: frame(t, setState, n) renders n sub-frames
// spread over a 180-degree shutter and averages them, so n can follow the action (1 on holds, 3-4 on fast moves).
// Return motionBlur: 1 (or leave it out) to animate.html when using frame().
// hooks.beforeMain / hooks.afterMain run right before / after the main colour render of every sub-frame (e.g. show a
// shadow-only blocker for the shadow maps, then hide it before the bokeh depth pass sees it). Shadow maps are
// rendered once per sub-frame (the bokeh depth pass re-renders the scene and would otherwise redo them for nothing).
class HookPass extends Pass { constructor(fn) { super(); this.fn = fn; this.needsSwap = false; } render() { this.fn && this.fn(); } }
export function liveBake(renderer, scene, camera, W, H, { bokeh = null, bloom = { strength: 0.5, radius: 0.5, threshold: 0.9 }, samples = 4, scale = 0.75, sharpen = 0.35, fps = 30, shutter = 0.5, hooks = {} } = {}) {
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const w = Math.round(W * scale / 2) * 2, h = Math.round(H * scale / 2) * 2;
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, rt);
  composer.renderToScreen = false; composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new HookPass(() => hooks.afterMain && hooks.afterMain()));
  let bokehPass = null, bloomPass = null;
  if (bokeh) { bokehPass = new BokehPass(scene, camera, { focus: bokeh.focus, aperture: bokeh.aperture ?? 0.001, maxblur: bokeh.maxblur ?? 0.006 }); composer.addPass(bokehPass); }
  if (bloom) { bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), bloom.strength, bloom.radius, bloom.threshold); composer.addPass(bloomPass); }
  // accumulation target for motion blur (running average of sub-frames)
  const acc = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blendMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, w: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, w); }',
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const blendScene = new THREE.Scene(); blendScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blendMat));
  // display: bilinear upsample + unsharp mask in a Reinhard-compressed range; renderer applies ACES + sRGB here
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: composer.readBuffer.texture }, texel: { value: new THREE.Vector2(1 / w, 1 / h) }, amount: { value: sharpen } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 texel; uniform float amount; varying vec2 vUv;
      vec3 cmp(vec3 c){ return c / (1.0 + c); }
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        vec3 n = cmp(texture2D(map, vUv + vec2(texel.x, 0.0)).rgb) + cmp(texture2D(map, vUv - vec2(texel.x, 0.0)).rgb)
               + cmp(texture2D(map, vUv + vec2(0.0, texel.y)).rgb) + cmp(texture2D(map, vUv - vec2(0.0, texel.y)).rgb);
        vec3 x = cmp(c); x = clamp(x + amount * (x - n * 0.25), 0.0, 0.995);
        gl_FragColor = vec4(x / (1.0 - x), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Scene(); const qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); qm.frustumCulled = false; quad.add(qm);
  renderer.shadowMap.autoUpdate = false;
  const main = () => { camera.updateMatrixWorld(true); if (hooks.beforeMain) hooks.beforeMain(); renderer.shadowMap.needsUpdate = true; composer.render(); };
  const render = () => { main(); mat.uniforms.map.value = composer.readBuffer.texture; };
  function frame(t, setState, n = 1) {
    n = Math.max(1, Math.round(n));
    if (n === 1) { setState(t); render(); return; }
    const auto = renderer.autoClear;
    for (let k = 0; k < n; k++) {
      setState(t + ((k + 0.5) / n - 0.5) * shutter / fps);
      main();
      blendMat.uniforms.map.value = composer.readBuffer.texture; blendMat.uniforms.w.value = 1 / (k + 1);
      renderer.autoClear = false; renderer.setRenderTarget(acc); renderer.render(blendScene, ortho); renderer.setRenderTarget(null); renderer.autoClear = auto;
    }
    mat.uniforms.map.value = acc.texture;
  }
  return { scene: quad, camera: ortho, render, frame, bokehPass, bloomPass, composer, size: [w, h] };
}

// ---------------------------------------------------------------- pure-time motion
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// Smooth value noise in [-1, 1]; `rate` = features per second.
export function noise1(t, seed = 0, rate = 1) {
  const x = t * rate + seed * 17.13, i = Math.floor(x), f = x - i;
  return lerp(hash(i + seed * 31.7), hash(i + 1 + seed * 31.7), smooth(f)) * 2 - 1;
}
// Two octaves of noise: organic idle drift.
export function drift(t, seed = 0, rate = 0.8) { return 0.7 * noise1(t, seed, rate) + 0.3 * noise1(t, seed + 5.3, rate * 2.7); }

// A knock / hit: FULL displacement at the event (so it reads on the event frame), then a damped rattle.
// `lead` puts the hit a hair before the frame time so every motion-blur sub-frame of the event frame sees it.
export function impact(t, times, { amp = 1, freq = 13, decay = 0.07, lead = 0.0125 } = {}) {
  let v = 0;
  for (const e of times) { const d = t - (e - lead); if (d >= 0 && d < decay * 9) v += amp * Math.cos(d * freq * 2 * Math.PI) * Math.exp(-d / decay); }
  return v;
}
// A one-sided spike that decays (light flares on knocks, screen flashes). 0 before the event.
export function flare(t, times, { decay = 0.12, lead = 0.0125, attack = 0 } = {}) {
  let v = 0;
  for (const e of times) { const d = t - (e - lead); if (d >= 0) v += (attack > 0 ? clamp01(d / attack) : 1) * Math.exp(-d / decay); }
  return v;
}
// 1 inside [t0, t0 + dur) with soft edges of `edge` seconds, else 0.
export function windowPulse(t, t0, dur, edge = 0) {
  if (edge <= 0) return t >= t0 && t < t0 + dur ? 1 : 0;
  return Math.min(remap(t, t0 - edge, t0), 1 - remap(t, t0 + dur, t0 + dur + edge));
}
// Eased move 0 -> 1 between t0 and t1 with a small overshoot that settles (amount = overshoot fraction).
export function settle(t, t0, t1, { overshoot = 0.08, settleTime = 0.35 } = {}) {
  if (t <= t0) return 0;
  const k = remap(t, t0, t1);
  let v = inOut(k);
  if (t > t1 - (t1 - t0) * 0.15) { // overshoot bump around the landing, decaying
    const d = t - (t1 - (t1 - t0) * 0.15);
    v += overshoot * Math.sin(Math.min(d / settleTime, 1) * Math.PI) * Math.exp(-d / settleTime) * 1.6;
  }
  return v;
}
// Critically-damped-ish spring response to a step at t0 (0 -> 1, overshoot ~ e^-damp/freq).
export function spring(t, t0, { freq = 3, damp = 6 } = {}) {
  if (t <= t0) return 0;
  const d = t - t0;
  return 1 - Math.exp(-damp * d) * Math.cos(2 * Math.PI * freq * d);
}
// Blink weight: 1 while the eyes are closed (dur seconds) at each time in `times`.
export const blinking = (t, times, dur = 0.1) => times.some((b) => t >= b && t < b + dur);

// ---------------------------------------------------------------- face decals derived from figures.js FACE_VARIANTS
// miloScared with the eyes shut: the same brows (hidden under the fringe) and the same small 'o' mouth, so a blink
// changes nothing but the eyes (FACE_VARIANTS.miloBlink is built from the default face: flat mouth, low brows).
export function miloScaredBlink(g, w, h) {
  const cy = h * 0.46;
  g.strokeStyle = '#111'; g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const x = w / 2 + s * w * 0.085;
    g.lineWidth = h * 0.028;
    g.beginPath(); g.moveTo(x - s * w * 0.045, cy - h * 0.25 + h * 0.04); g.lineTo(x + s * w * 0.04, cy - h * 0.25 - h * 0.02); g.stroke();
    g.lineWidth = h * 0.032; // closed lid: a flat line across the scared eye's width, a hair below its centre
    g.beginPath(); g.moveTo(x - w * 0.036, cy + h * 0.02); g.lineTo(x + w * 0.036, cy + h * 0.02); g.stroke();
  }
  g.fillStyle = '#111'; g.beginPath(); g.ellipse(w / 2, h * 0.76, w * 0.022, h * 0.05, 0, 0, Math.PI * 2); g.fill();
}

// ---------------------------------------------------------------- glow halo
// A soft additive glow card that sits BEHIND a light source (e.g. a phone), depth-tested, so the source's own body
// hides its middle and only the halo round its silhouette shows. Brightness is set per frame (k = 0 hides it).
let haloTex = null;
export function haloCard(parent, { w = 1, h = 1, color = 0xc8dcff, z = -0.1 } = {}) {
  if (!haloTex) {
    const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'); const img = g.createImageData(s, s);
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const u = (i / (s - 1) - 0.5) * 2, v = (j / (s - 1) - 0.5) * 2;
      const d = Math.min(1, Math.hypot(u, v)); const a = Math.pow(1 - d, 2.2);
      const k = (j * s + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * a); img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0); haloTex = new THREE.CanvasTexture(c);
  }
  const base = new THREE.Color(color);
  const mat = new THREE.MeshBasicMaterial({ map: haloTex, color: base.clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, fog: false, toneMapped: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.z = z; m.renderOrder = 3; m.name = 'HALO';
  parent.add(m);
  return { mesh: m, set(k) { m.visible = k > 1e-4; mat.color.copy(base).multiplyScalar(Math.max(0, k)); } };
}

// ---------------------------------------------------------------- set pieces
// Split a makeFrontDoor() group into fixed trim and a moving LEAF group (slab, panels, knob, deadbolt, peephole,
// mail slot). The leaf pivots at the latch side bottom so a small rotation reads as the door shifting in its frame.
export function doorLeaf(door) {
  if (door.userData.leaf) return door.userData.leaf;
  const L = LAYOUT.door;
  const leaf = new THREE.Group(); leaf.name = 'DOOR_LEAF';
  const kids = [...door.children];
  for (const c of kids) {
    const p = c.position;
    const trim = Math.abs(p.x) > L.w / 2 + 0.05 || p.y > L.h + 0.3; // side trims + head trim
    if (!trim) { door.remove(c); leaf.add(c); }
  }
  door.add(leaf);
  door.userData.leaf = leaf;
  return leaf;
}

// Soft round sprite texture for motes.
let moteTex = null;
function moteTexture() {
  if (moteTex) return moteTex;
  const s = 64, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  moteTex = new THREE.CanvasTexture(c); return moteTex;
}
// Dust motes drifting in a box. light(p) -> [r, g, b] (linear, 0..~3) says how lit a mote at p is (a beam, a pool).
// update(t) is pure in t: each mote's position is base + slow drift + wobble, wrapped inside the box.
export function motes(scene, { n = 120, min = [-1, 0, -1], max = [1, 2, 1], size = 0.03, seed = 3, speed = [0.02, -0.03, 0.01], wobble = 0.05, light = () => [1, 1, 1], opacity = 0.9 } = {}) {
  let s = seed * 9301 + 49297; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const base = [], ph = [], sz = new Float32Array(n);
  for (let i = 0; i < n; i++) { base.push([rnd(), rnd(), rnd()]); ph.push([rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, 0.5 + rnd()]); sz[i] = size * (0.5 + rnd()); }
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('psize', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: moteTexture() }, scale: { value: 900 }, opacity: { value: opacity } },
    vertexShader: `attribute float psize; attribute vec3 color; varying vec3 vC; uniform float scale;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.0, psize * scale / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float opacity; varying vec3 vC;
      void main(){ float a = texture2D(map, gl_PointCoord).r; gl_FragColor = vec4(vC * a * opacity, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 4; pts.name = 'MOTES';
  scene.add(pts);
  const span = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const wrap = (v, a, w) => a + ((((v - a) % w) + w) % w);
  const p = new THREE.Vector3();
  function update(t, k = 1) {
    for (let i = 0; i < n; i++) {
      const b = base[i], q = ph[i];
      for (let a = 0; a < 3; a++) {
        const v = min[a] + b[a] * span[a] + speed[a] * q[3] * t + wobble * Math.sin(t * (0.6 + 0.3 * a) * q[3] + q[a]);
        pos[i * 3 + a] = wrap(v, min[a], span[a]);
      }
      p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const l = light(p, t);
      const tw = 0.75 + 0.25 * Math.sin(t * 3.1 * q[3] + q[0]); // glints as they tumble
      col[i * 3] = l[0] * tw * k; col[i * 3 + 1] = l[1] * tw * k; col[i * 3 + 2] = l[2] * tw * k;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  update(0);
  return { points: pts, update, material: mat };
}

// Dust shaken loose by a knock: falls from a strip (e.g. the door's head trim) with drag, fading out. Pure in t.
export function knockDust(scene, times, { n = 40, x0 = -1.8, x1 = 1.8, y = 7.9, z = -13.5, dz = 0.25, size = 0.035, seed = 5, color = [1.0, 0.7, 0.4], life = 1.4, light = null } = {}) {
  let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const parts = [];
  for (const e of times) for (let i = 0; i < n; i++) parts.push({ e: e + rnd() * 0.05, x: lerp(x0, x1, rnd()), z: z + (rnd() - 0.5) * dz, vx: (rnd() - 0.5) * 0.25, vz: 0.15 + rnd() * 0.35, g: 1.2 + rnd() * 1.6, ph: rnd() * 6.28, sz: size * (0.5 + rnd()) });
  const N = parts.length;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N);
  parts.forEach((q, i) => { sz[i] = q.sz; });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('psize', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: moteTexture() }, scale: { value: 900 }, opacity: { value: 1 } },
    vertexShader: `attribute float psize; attribute vec3 color; varying vec3 vC; uniform float scale;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.0, psize * scale / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float opacity; varying vec3 vC;
      void main(){ float a = texture2D(map, gl_PointCoord).r; gl_FragColor = vec4(vC * a * opacity, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 4; pts.name = 'KNOCK_DUST';
  scene.add(pts);
  const p = new THREE.Vector3();
  function update(t) {
    parts.forEach((q, i) => {
      const d = t - q.e;
      if (d < 0 || d > life) { pos[i * 3 + 1] = -100; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; return; }
      // drag-limited fall: y = y0 - g * (d - (1 - e^-kd)/k) / k, k = 2.5
      const k = 2.5, fall = q.g * (d - (1 - Math.exp(-k * d)) / k) / k;
      pos[i * 3] = q.x + q.vx * d + 0.04 * Math.sin(d * 5 + q.ph);
      pos[i * 3 + 1] = y - fall;
      pos[i * 3 + 2] = q.z + q.vz * (1 - Math.exp(-2 * d));
      const fade = Math.min(1, d / 0.05) * (1 - smooth(remap(d, life * 0.5, life)));
      p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const l = light ? light(p, t) : color;
      col[i * 3] = l[0] * fade; col[i * 3 + 1] = l[1] * fade; col[i * 3 + 2] = l[2] * fade;
    });
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  update(0);
  return { points: pts, update };
}

// Store / restore an object's transform (so every frame starts from the build pose: no accumulated state).
export function keep(o) { o.userData.base = { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }; return o; }
export function reset(o) { const b = o.userData.base; o.position.copy(b.p); o.quaternion.copy(b.q); o.scale.copy(b.s); return o; }

// Orthonormal basis quaternion from a forward-ish y axis and a hint for z.
export function basisYZ(y, zHint) {
  const Y = y.clone().normalize();
  const Z = zHint.clone().addScaledVector(Y, -zHint.dot(Y)).normalize();
  const X = new THREE.Vector3().crossVectors(Y, Z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
}

// ================================================================ g4 snapshot (verbatim copies from helpers-g4.js)
const DOWN = new THREE.Vector3(0, -1, 0);
function nightBase(scene, { bg = 0x03050b, fog = 0.012, fogColor = 0x04070f, sky = 0x24385f, ground = 0x0b0806, hemi = 0.35 } = {}) {
  scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.FogExp2(fogColor, fog);
  const h = new THREE.HemisphereLight(sky, ground, hemi);
  scene.add(h);
  return h;
}
function nightEnv(renderer, scene, { intensity = 0.3, warm = 1, cold = 1, warmDir = [0, 0.05, -1], coldDir = [-1, 0.6, 0.6] } = {}) {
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
function metalEnv(root, tex, k = 2.5) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial && m.metalness > 0.5) { m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = true; }
  });
}
function aimLimb(limb, target, twist = 0) {
  limb.parent.updateWorldMatrix(true, false);
  const inv = new THREE.Matrix4().copy(limb.parent.matrixWorld).invert();
  const t = target.clone().applyMatrix4(inv).sub(limb.position).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(DOWN, t);
  if (twist) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), twist));
  limb.quaternion.copy(q);
  limb.updateWorldMatrix(false, true);
}
function handPos(limb, along = 0.19) {
  limb.updateWorldMatrix(true, true);
  const len = limb.userData.length || 2.1;
  return new THREE.Vector3(0, -(len - along), 0).applyMatrix4(limb.matrixWorld);
}
function closetVoid(scene, { color = 0x010101 } = {}) {
  const L = LAYOUT.closet;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w - 0.02, L.h - 0.02), new THREE.MeshBasicMaterial({ color }));
  m.rotation.y = -Math.PI / 2; m.position.set(L.x - 0.004, L.h / 2 + 0.01, L.z); m.name = 'CLOSET_VOID';
  scene.add(m);
  return m;
}
function radialTexture(size = 128, falloff = 2.2) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = (i / (size - 1) - 0.5) * 2, v = (j / (size - 1) - 0.5) * 2;
    const d = Math.min(1, Math.hypot(u, v));
    const a = Math.pow(1 - d, falloff);
    const k = (j * size + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * a); img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}
function blankPhone({ scale = 1, glow = 0xbcd6ff, intensity = 2.0, on = true } = {}) {
  const g = new THREE.Group(); g.name = 'PHONE';
  g.add(rbox(0.5 * scale, 0.95 * scale, 0.07 * scale, plastic(0x0b0b0d, { roughness: 0.18, clearcoat: 1 }), 0.06 * scale));
  if (on) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.44 * scale, 0.86 * scale), emissive(glow, intensity)); s.position.z = 0.037 * scale; g.add(s); g.userData.screen = s; }
  return g;
}
function phoneGlow(phone, { color = 0x9fc4ff, rect = 5, point = 3, dist = 5, offset = 0.3, scale = 1 } = {}) {
  const r = new THREE.RectAreaLight(color, rect, 0.44 * scale, 0.86 * scale);
  r.position.set(0, 0, 0.05); r.rotation.set(0, Math.PI, 0); // rect lights emit along local -z: flip to +z
  phone.add(r);
  const p = new THREE.PointLight(color, point, dist, 2); p.position.set(0, 0, offset); phone.add(p);
  return { rect: r, point: p };
}
function phoneLed(phone, { scale = 1, strength = 8 } = {}) {
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.05 * scale, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xf4f7ff).multiplyScalar(strength), fog: false }));
  led.position.set(0.14 * scale, 0.36 * scale, -0.037 * scale); led.rotation.y = Math.PI; phone.add(led);
  return led;
}
function fixNoteTexture(note) {
  const mesh = note && note.children.find((c) => c.isMesh && c.geometry.type === 'PlaneGeometry' && c.material.map);
  if (!mesh) return null;
  const tex = canvasTexture(512, 680, (g, w, h) => {
    g.fillStyle = '#e8d9a2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,120,170,0.45)'; g.lineWidth = 2;
    for (let y = 70; y < h; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = 'rgba(200,90,90,0.45)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(60, h); g.stroke();
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,120,60,${0.04 + (i % 5) / 100})`; g.beginPath(); g.arc((i * 97) % w, (i * 61) % h, 20 + (i % 7) * 6, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, h);
    for (let x = 0, i = 0; x <= w + 20; x += 9 + ((i * 29) % 15), i++) g.lineTo(Math.min(x, w), h * 0.86 + ((i * 53) % 19) - 9 + (i % 3 === 0 ? 6 : 0));
    g.lineTo(w, h); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
  });
  mesh.material = mesh.material.clone(); mesh.material.map = tex; mesh.material.alphaTest = 0.3; mesh.material.needsUpdate = true;
  return mesh;
}
function sliverTexture({ width = 0.08, soft = 0.5, x = 0.5, height = 0.8, tail = 0.15, bands = 0 } = {}) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const bw = w * width, x0 = w * x - bw / 2;
    const gr = g.createLinearGradient(x0, 0, x0 + bw, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(soft / 2, '#fff'); gr.addColorStop(1 - soft / 2, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    const y0 = h * (1 - height) / 2, y1 = h - y0;
    g.fillRect(x0, y0, bw, y1 - y0);
    // soft vertical fade at both ends
    const fade = (ya, yb, a0, a1) => { const vg = g.createLinearGradient(0, ya, 0, yb); vg.addColorStop(0, `rgba(0,0,0,${a0})`); vg.addColorStop(1, `rgba(0,0,0,${a1})`); g.fillStyle = vg; g.fillRect(x0 - 2, ya, bw + 4, yb - ya); };
    fade(y0, y0 + h * tail, 1, 0); fade(y1 - h * tail, y1, 0, 1);
    // faint blind-slat breaks across the sliver
    for (let i = 0; i < bands; i++) { const yy = y0 + (i + 0.5) * (y1 - y0) / bands; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x0 - 2, yy, bw + 4, h * 0.012); }
  });
}
function blindsTexture({ slats = 9, duty = 0.5, soft = 0.3, frame = 0.12 } = {}) {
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
function beamCone(scene, from, to, { radius = 1.2, strength = 0.22, color = 0xdfe8ff, length = null } = {}) {
  const dir = to.clone().sub(from); const len = length ?? dir.length(); dir.normalize();
  const geo = new THREE.ConeGeometry(radius, len, 48, 24, true);
  geo.translate(0, -len / 2, 0); // apex at origin, opening toward -y
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color).multiplyScalar(strength) }, uLen: { value: len } },
    vertexShader: `uniform float uLen; varying float vT; varying vec3 vN; varying vec3 vV;
      void main(){ vT = -position.y / uLen; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying float vT; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float fall = (1.0 - vT) * (1.0 - vT) * smoothstep(0.0, 0.06, vT);
        gl_FragColor = vec4(uColor * edge * fall, 1.0); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(from);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  m.renderOrder = 5; m.name = 'BEAM';
  scene.add(m);
  return m;
}
function glowSprite(scene, pos, { size = 1, color = 0x9fc4ff, strength = 0.8, depthTest = true } = {}) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(128, 2.4), color: new THREE.Color(color).multiplyScalar(strength), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest, fog: false }));
  m.scale.set(size, size, 1); m.position.copy(pos); m.renderOrder = 6;
  scene.add(m);
  return m;
}
function softSpot(scene, { color = 0xf4f7ff, intensity = 100, distance = 30, angle = 0.4, penumbra = 0.6, decay = 1.4, pos, target, shadow = true, mapSize = 2048, bias = -0.0006, normalBias = 0.02 } = {}) {
  const s = new THREE.SpotLight(color, intensity, distance, angle, penumbra, decay);
  s.position.copy(pos); s.target.position.copy(target);
  if (shadow) { s.castShadow = true; s.shadow.mapSize.set(mapSize, mapSize); s.shadow.bias = bias; s.shadow.normalBias = normalBias; }
  scene.add(s, s.target);
  return s;
}
function darkenCeiling(apt, color = 0x55524d, emissiveColor = 0x000000) {
  apt.traverse((o) => { if (o.isMesh && Math.abs(o.position.y - LAYOUT.wallH) < 1e-3 && o.geometry.type === 'PlaneGeometry') o.material = new THREE.MeshStandardMaterial({ color, roughness: 0.95, emissive: emissiveColor }); });
}
function floors(apt) {
  const out = [];
  for (const o of apt.children) if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.rotation.x + Math.PI / 2) < 1e-3 && o.position.y < 0.01) {
    o.material = o.material.clone(); out.push(o);
  }
  return out; // [living-room floor, hallway floor]
}
function fixClosetBaseboard(apt) {
  const H = LAYOUT.hall, CL = LAYOUT.closet;
  const bb = apt.children.find((o) => o.isMesh && o.geometry.type === 'BoxGeometry' && Math.abs(o.position.x - (H.x1 - 0.05)) < 1e-3 && Math.abs(o.position.y - 0.2) < 1e-3);
  if (!bb) return null;
  bb.visible = false;
  const z0 = CL.z - CL.w / 2 - 0.25, z1 = CL.z + CL.w / 2 + 0.25; // frame trims cover +-0.25 beyond the opening
  for (const [a, b] of [[H.zDoor, z0], [z1, H.zOpen]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, b - a), bb.material);
    m.position.set(bb.position.x, 0.2, (a + b) / 2); m.receiveShadow = true; apt.add(m);
  }
  return bb;
}
export const g4 = { nightBase, nightEnv, metalEnv, aimLimb, handPos, closetVoid, radialTexture, blankPhone, phoneGlow, phoneLed, fixNoteTexture, sliverTexture, blindsTexture, beamCone, glowSprite, softSpot, darkenCeiling, floors, fixClosetBaseboard };

// ================================================================ the fridge note for S04 (copy of helpers-g1.js makeTornNote, same
// seed and look, plus the exact tear line so the thumb can ride it and the torn corner can hang from it)
export function makeTornNoteG1({ tearAt = 0.84, amp = 16, seed = 11 } = {}) {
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
  // exact tear line in note-local units (plane 1.5 x 2.0 centred): y at any local x, linear between the jag points
  const tl = pts.map(([x, y]) => [(x / 512 - 0.5) * 1.5, (0.5 - y / 680) * 2.0]);
  g.userData.tearAtX = (xl) => { for (let i = 1; i < tl.length; i++) if (xl <= tl[i][0]) { const [x0, y0] = tl[i - 1], [x1, y1] = tl[i]; return y0 + (y1 - y0) * ((xl - x0) / Math.max(1e-6, x1 - x0)); } return tl[tl.length - 1][1]; };
  g.userData.tearPts = tl;
  return g;
}
