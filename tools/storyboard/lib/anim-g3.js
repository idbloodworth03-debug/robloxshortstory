// Animation helpers for group G3 (S11, S12, S13, S14, S15). Own file: the shared libs stay untouched, and nothing
// here imports another group's helper file (they change concurrently); the pieces taken from anim-g1.js are copies.
//  - liveBake: the storyboard bake() HDR chain (MSAA HalfFloat render, bokeh, bloom, shown on a full-screen quad so
//    animate.html applies ACES + sRGB exactly once), re-rendered on every frame, with in-GL motion blur whose
//    sub-frame count can follow the action (1 on holds, 3-4 on fast moves): frame(t, setState, n).
//  - pure-time motion: noise1 / drift (smooth value noise), impact (a knock: full displacement ON the event frame,
//    then a damped rattle), flare (a light spike that decays), settle (eased move with a small overshoot), spring
//  - limb blending: aimQuat (the quaternion aimLimb would set) + slerp between two aims, so an arm swings on an arc
//    instead of lerping its target through the body
//  - doorLeaf: split a set.js front door into its fixed trim and a moving leaf, so a knock jolts the door in its frame
//  - motes (drifting dust, brightness from a light function) and knockDust (dust shaken loose by a knock), pure in t
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { LAYOUT } from './set.js';

RectAreaLightUniformsLib.init();

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const remap = (t, t0, t1) => clamp01((t - t0) / Math.max(1e-6, t1 - t0));
export const smooth = (k) => k * k * (3 - 2 * k);
export const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const inOutQuad = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
export const outCubic = (k) => 1 - Math.pow(1 - k, 3);
export const inCubic = (k) => k * k * k;
export const sine = (k) => 0.5 - 0.5 * Math.cos(Math.PI * k);

// ---------------------------------------------------------------- render
// SwiftShader makes a live 1080x1920 MSAA HDR frame cost seconds, so the 3D renders at `scale` of the output size
// (MSAA 4x) and the display quad upsamples it with a gentle unsharp mask (in a compressed range, so hot lights get
// no halo). frame(t, setState, n) renders n sub-frames over a 180-degree shutter and averages them in GL (return no
// motionBlur to animate.html when using it). Shadow maps are redrawn once per sub-frame.
export function liveBake(renderer, scene, camera, W, H, { bokeh = null, bloom = { strength: 0.5, radius: 0.5, threshold: 0.9 }, samples = 4, scale = 0.8, sharpen = 0.3, fps = 30, shutter = 0.5 } = {}) {
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const w = Math.round(W * scale / 2) * 2, h = Math.round(H * scale / 2) * 2;
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, rt);
  composer.renderToScreen = false; composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  let bokehPass = null, bloomPass = null;
  if (bokeh) { bokehPass = new BokehPass(scene, camera, { focus: bokeh.focus, aperture: bokeh.aperture ?? 0.001, maxblur: bokeh.maxblur ?? 0.006 }); composer.addPass(bokehPass); }
  if (bloom) { bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), bloom.strength, bloom.radius, bloom.threshold); composer.addPass(bloomPass); }
  const acc = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blendMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, w: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, w); }',
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const blendScene = new THREE.Scene(); const bm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blendMat); bm.frustumCulled = false; blendScene.add(bm);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: composer.readBuffer.texture }, texel: { value: new THREE.Vector2(1 / w, 1 / h) }, amount: { value: scale < 0.999 ? sharpen : 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 texel; uniform float amount; varying vec2 vUv;
      vec3 cmp(vec3 c){ return c / (1.0 + c); }
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        vec3 n = cmp(texture2D(map, vUv + vec2(texel.x, 0.0)).rgb) + cmp(texture2D(map, vUv - vec2(texel.x, 0.0)).rgb)
               + cmp(texture2D(map, vUv + vec2(0.0, texel.y)).rgb) + cmp(texture2D(map, vUv - vec2(0.0, texel.y)).rgb);
        vec3 x = cmp(max(c, vec3(0.0))); x = clamp(x + amount * (x - n * 0.25), 0.0, 0.995);
        gl_FragColor = vec4(x / (1.0 - x), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Scene(); const qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); qm.frustumCulled = false; quad.add(qm);
  renderer.shadowMap.autoUpdate = false;
  const main = () => { camera.updateMatrixWorld(true); renderer.shadowMap.needsUpdate = true; composer.render(); };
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
// Two octaves of noise: organic idle drift in about [-1, 1].
export function drift(t, seed = 0, rate = 0.8) { return 0.7 * noise1(t, seed, rate) + 0.3 * noise1(t, seed + 5.3, rate * 2.7); }

// A knock / hit: FULL displacement at the event (so it reads on the event frame), then a damped rattle.
// `lead` puts the hit a hair before the frame time so every motion-blur sub-frame of the event frame sees it.
export function impact(t, times, { amp = 1, freq = 13, decay = 0.07, lead = 0.0125 } = {}) {
  let v = 0;
  for (const e of times) { const d = t - (e - lead); if (d >= 0 && d < decay * 9) v += amp * Math.cos(d * freq * 2 * Math.PI) * Math.exp(-d / decay); }
  return v;
}
// A one-sided spike that decays (light flares on knocks). 0 before the event.
export function flare(t, times, { decay = 0.12, lead = 0.0125, attack = 0 } = {}) {
  let v = 0;
  for (const e of times) { const d = t - (e - lead); if (d >= 0) v += (attack > 0 ? clamp01(d / attack) : 1) * Math.exp(-d / decay); }
  return v;
}
// Eased move 0 -> 1 between t0 and t1 that overshoots by `overshoot` and settles back to 1 by t1 + settleTime.
export function settle(t, t0, t1, { overshoot = 0.08, settleTime = 0.3, ease = outCubic } = {}) {
  if (t <= t0) return 0;
  if (t <= t1) return (1 + overshoot) * ease(remap(t, t0, t1));
  return 1 + overshoot * (1 - smooth(remap(t, t1, t1 + settleTime)));
}
// Damped spring response to a step at t0 (0 -> 1).
export function spring(t, t0, { freq = 3, damp = 6 } = {}) {
  if (t <= t0) return 0;
  const d = t - t0;
  return 1 - Math.exp(-damp * d) * Math.cos(2 * Math.PI * freq * d);
}
// true while the eyes are closed at one of the blink times.
export const blinking = (t, times, dur = 0.1) => times.some((b) => t >= b && t < b + dur);

// ---------------------------------------------------------------- limbs
const DOWN = new THREE.Vector3(0, -1, 0);
// The local quaternion aimLimb() would give `limb` so its hanging axis points at a world target (does not apply it).
export function aimQuat(limb, target, twist = 0) {
  limb.parent.updateWorldMatrix(true, false);
  const inv = new THREE.Matrix4().copy(limb.parent.matrixWorld).invert();
  const d = target.clone().applyMatrix4(inv).sub(limb.position).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(DOWN, d);
  if (twist) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), twist));
  return q;
}
// Blend a limb between two local quaternions (k may overshoot past 1 for a settle).
// (three.js slerp extrapolates along the same great arc for k > 1.)
export function slerpLimb(limb, qa, qb, k) {
  limb.quaternion.slerpQuaternions(qa, qb, Math.max(0, k));
  limb.updateWorldMatrix(false, true);
}

// Store / restore an object's transform (so every frame starts from the build pose: no accumulated state).
export function keep(o) { o.userData.base = { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }; return o; }
export function reset(o) { const b = o.userData.base; o.position.copy(b.p); o.quaternion.copy(b.q); o.scale.copy(b.s); return o; }

// ---------------------------------------------------------------- set pieces
// Split a makeFrontDoor() group into fixed trim and a moving LEAF group (slab, panels, knob, deadbolt, peephole,
// mail slot). Returns the leaf; jolt it with small position / rotation offsets (store its base with keep()).
export function doorLeaf(door) {
  if (door.userData.leaf) return door.userData.leaf;
  const L = LAYOUT.door;
  const leaf = new THREE.Group(); leaf.name = 'DOOR_LEAF';
  for (const c of [...door.children]) {
    const p = c.position;
    const trim = Math.abs(p.x) > L.w / 2 + 0.05 || p.y > L.h + 0.3; // side trims + head trim
    if (!trim) { door.remove(c); leaf.add(c); }
  }
  door.add(leaf);
  door.userData.leaf = leaf;
  return leaf;
}

let moteTex = null;
function moteTexture() {
  if (moteTex) return moteTex;
  const s = 64, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  moteTex = new THREE.CanvasTexture(c); return moteTex;
}
function pointsMaterial(opacity, scale) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: moteTexture() }, scale: { value: scale }, opacity: { value: opacity } },
    vertexShader: `attribute float psize; attribute vec3 color; varying vec3 vC; uniform float scale;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.0, psize * scale / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float opacity; varying vec3 vC;
      void main(){ float a = texture2D(map, gl_PointCoord).r; gl_FragColor = vec4(vC * a * opacity, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
}
// Dust motes drifting in a box. light(p, t) -> [r, g, b] (linear) says how lit a mote at p is.
// update(t, k) is pure in t: each mote's position is base + slow drift + wobble, wrapped inside the box.
// scale: point size in px per world unit at distance 1 (about the render height / (2 tan(fov/2))).
export function motes(scene, { n = 120, min = [-1, 0, -1], max = [1, 2, 1], size = 0.03, seed = 3, speed = [0.02, -0.03, 0.01], wobble = 0.05, light = () => [1, 1, 1], opacity = 0.9, scale = 900 } = {}) {
  let s = seed * 9301 + 49297; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const base = [], ph = [], sz = new Float32Array(n);
  for (let i = 0; i < n; i++) { base.push([rnd(), rnd(), rnd()]); ph.push([rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, 0.5 + rnd()]); sz[i] = size * (0.5 + rnd()); }
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('psize', new THREE.BufferAttribute(sz, 1));
  const pts = new THREE.Points(geo, pointsMaterial(opacity, scale)); pts.frustumCulled = false; pts.renderOrder = 4; pts.name = 'MOTES';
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
      // fade near the box faces, so a mote wrapping round never pops in or out
      let edge = 1;
      for (let a = 0; a < 3; a++) { const u = (pos[i * 3 + a] - min[a]) / span[a]; edge *= smooth(clamp01(Math.min(u, 1 - u) / 0.12)); }
      const tw = (0.75 + 0.25 * Math.sin(t * 3.1 * q[3] + q[0])) * edge * k; // glints as they tumble
      col[i * 3] = l[0] * tw; col[i * 3 + 1] = l[1] * tw; col[i * 3 + 2] = l[2] * tw;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  update(0);
  return { points: pts, update };
}

// Dust shaken loose by a knock: falls from a strip (e.g. the door's head trim) with drag, fading out. Pure in t.
// Particles exist from the start (hidden before their knock); light(p, t) -> [r, g, b] colours them.
export function knockDust(scene, times, { n = 40, x0 = -1.8, x1 = 1.8, y = 7.9, z = -13.5, dz = 0.25, size = 0.035, seed = 5, life = 1.4, light = () => [1, 0.7, 0.4], scale = 900, spread = 0.05 } = {}) {
  let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const parts = [];
  for (const e of times) for (let i = 0; i < n; i++) parts.push({ e: e + rnd() * spread, x: lerp(x0, x1, rnd()), z: z + (rnd() - 0.5) * dz, vx: (rnd() - 0.5) * 0.25, vz: 0.15 + rnd() * 0.35, g: 1.2 + rnd() * 1.6, ph: rnd() * 6.28, sz: size * (0.5 + rnd()) });
  const N = parts.length;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N);
  parts.forEach((q, i) => { sz[i] = q.sz; });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('psize', new THREE.BufferAttribute(sz, 1));
  const pts = new THREE.Points(geo, pointsMaterial(1, scale)); pts.frustumCulled = false; pts.renderOrder = 4; pts.name = 'KNOCK_DUST';
  scene.add(pts);
  const p = new THREE.Vector3();
  function update(t) {
    parts.forEach((q, i) => {
      const d = t - q.e;
      if (d < 0 || d > life) { pos[i * 3 + 1] = -100; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; return; }
      const k = 2.5, fall = q.g * (d - (1 - Math.exp(-k * d)) / k) / k; // drag-limited fall
      pos[i * 3] = q.x + q.vx * d + 0.04 * Math.sin(d * 5 + q.ph);
      pos[i * 3 + 1] = y - fall;
      pos[i * 3 + 2] = q.z + q.vz * (1 - Math.exp(-2 * d));
      const fade = Math.min(1, d / 0.05) * (1 - smooth(remap(d, life * 0.5, life)));
      p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const l = light(p, t);
      col[i * 3] = l[0] * fade; col[i * 3 + 1] = l[1] * fade; col[i * 3 + 2] = l[2] * fade;
    });
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  update(0);
  return { points: pts, update };
}

// A puff of dust kicked up by an impact (e.g. off the threshold when the door bangs): particles start in a box at
// their event time with a random velocity, slow down with air drag, sink slowly and fade. Pure in t.
export function burst(scene, times, { n = 30, min = [-1, 0, 0], max = [1, 0.1, 0.1], vel0 = [-0.2, 0.2, 0.1], vel1 = [0.2, 0.7, 0.5], drag = 3.0, sink = 0.05, life = 1.6, size = 0.02, seed = 9, light = () => [1, 0.7, 0.4], scale = 900, spread = 0.03 } = {}) {
  let s = seed * 7919 + 31; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const parts = [];
  for (const e of times) for (let i = 0; i < n; i++) {
    parts.push({ e: e + rnd() * spread, p: [0, 1, 2].map((a) => lerp(min[a], max[a], rnd())), v: [0, 1, 2].map((a) => lerp(vel0[a], vel1[a], rnd())), ph: rnd() * 6.28, sz: size * (0.5 + rnd()), l: life * (0.6 + 0.4 * rnd()) });
  }
  const N = parts.length;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N);
  parts.forEach((q, i) => { sz[i] = q.sz; });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('psize', new THREE.BufferAttribute(sz, 1));
  const pts = new THREE.Points(geo, pointsMaterial(1, scale)); pts.frustumCulled = false; pts.renderOrder = 4; pts.name = 'BURST';
  scene.add(pts);
  const p = new THREE.Vector3();
  function update(t) {
    parts.forEach((q, i) => {
      const d = t - q.e;
      if (d < 0 || d > q.l) { pos[i * 3 + 1] = -100; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; return; }
      const f = (1 - Math.exp(-drag * d)) / drag; // integrated drag-damped velocity
      for (let a = 0; a < 3; a++) pos[i * 3 + a] = q.p[a] + q.v[a] * f;
      pos[i * 3 + 1] -= sink * d * d * 0.5 + 0.0;
      pos[i * 3] += 0.015 * Math.sin(d * 4 + q.ph);
      pos[i * 3 + 1] = Math.max(0.004, pos[i * 3 + 1]);
      const fade = Math.min(1, d / 0.04) * (1 - smooth(remap(d, q.l * 0.4, q.l)));
      p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const l = light(p, t);
      col[i * 3] = l[0] * fade; col[i * 3 + 1] = l[1] * fade; col[i * 3 + 2] = l[2] * fade;
    });
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  update(0);
  return { points: pts, update };
}

// Point-sprite size scale for motes / knockDust / burst: pixels per world unit at distance 1 for this render.
export function pointScale(pts, live, camera) {
  pts.material.uniforms.scale.value = live.size[1] / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}

// How much of a helpers-g3 sliverTexture() spot light (moonlight through one blind gap) reaches world point p:
// projects p into the spot's map and evaluates the same soft band the texture paints (0..1, times the cone falloff).
export function sliverSampler(spot, { width = 0.2, soft = 0.6, angle = -0.1, length = 0.9 } = {}) {
  const cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * spot.angle), 1, 0.5, 100);
  cam.position.copy(spot.position); cam.lookAt(spot.target.position); cam.updateMatrixWorld(true);
  const v = new THREE.Vector3(), ca = Math.cos(angle), sa = Math.sin(angle);
  const bandW = width, endL = length;
  return (p) => {
    v.copy(p).applyMatrix4(cam.matrixWorldInverse);
    if (v.z > -0.1) return 0;
    v.applyMatrix4(cam.projectionMatrix);
    const u = v.x * 0.5 + 0.5, w = v.y * 0.5 + 0.5;
    if (u < 0 || u > 1 || w < 0 || w > 1) return 0;
    const dx = u - 0.5, dy = (1 - w) - 0.5; // canvas space (y down)
    const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
    const fy = (ly + bandW / 2) / bandW; // 0..1 across the band
    if (fy <= 0 || fy >= 1) return 0;
    const across = fy < soft / 2 ? fy / (soft / 2) : fy > 1 - soft / 2 ? (1 - fy) / (soft / 2) : 1;
    const fx = (lx + endL / 2) / endL;
    if (fx <= 0 || fx >= 1) return 0;
    const ends = Math.min(1, fx / 0.2, (1 - fx) / 0.2);
    return across * ends;
  };
}

// ---------------------------------------------------------------- film grain (stand-in for animate.html's)
// The shared grain in animate.html steps `s = (s * 1103515245 + 12345) & 0x7fffffff` in doubles: the product
// passes 2^53 and loses its low bits, so every seed falls into one shared orbit and frame 31's seed lands in a
// 313-value cycle (diagonal stripes, mean +0.5 code values for that frame). G3 may not edit that file, so its
// scenes return post.grain = 0 and draw the same grain here, in overlay() (which animate.html calls right after
// its vignette, where its own grain would have gone): uniform mono noise of +-amount/2 x 255 added to R, G and B
// (the canvas clamps), from mulberry32, which is exact in 32-bit integer maths. A new pattern on every frame,
// seeded by the frame number and a per-segment seed (so cuts between G3 clips never repeat a pattern).
// Usage: return { ..., post: { grain: 0, vignette }, overlay: grainOverlay(0.06, { seed: params.segment }) }.
export function grainOverlay(amount = 0.06, { seed = 0, fps = 30 } = {}) {
  let sd = 0;
  for (const ch of String(seed)) sd = (Math.imul(sd, 31) + ch.charCodeAt(0)) | 0;
  const amp = 255 * amount;
  return (g, W, H, t) => {
    const frame = Math.round(t * fps);
    const img = g.getImageData(0, 0, W, H), d = img.data;
    let a = (0x9e3779b9 ^ Math.imul(sd + 1, 0x85ebca6b) ^ Math.imul(frame + 1, 0xc2b2ae35)) >>> 0;
    for (let i = 0; i < d.length; i += 4) {
      a = (a + 0x6d2b79f5) | 0;
      let z = Math.imul(a ^ (a >>> 15), 1 | a);
      z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
      const n = (((z ^ (z >>> 14)) >>> 0) / 4294967296 - 0.5) * amp;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
  };
}

export { THREE };
