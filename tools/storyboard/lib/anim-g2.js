// Animation helpers for group G2 (S07, S08, S09, S09B, S10). Shared libs stay untouched; everything here is additive.
// Every function is a pure function of the local time t (seconds), so any frame renders alone (animate.html contract).
import * as THREE from 'three';
import { clamp01, lerp, remap, EASE } from './anim.js';

export { clamp01, lerp, remap, EASE };

// ------------------------------------------------------------------ timing
// Event time for a sync frame. animate.html averages motion-blur sub-frames from t - 0.25 frame to t + 0.125 frame,
// so an impact keyed 0.3 frame early is fully in on its own frame and absent from the frame before it.
export const ev = (frame, fps = 30) => (frame - 0.3) / fps;

// Damped impulse that PEAKS on its event (unlike anim.js jolt(), which starts at zero): amp * e^(-d/decay) * cos(2 pi f d).
// freq stays well under the 15 Hz Nyquist of 30 fps so the ring reads as motion, not as jitter.
export function impulse(t, times, { amp = 1, freq = 8, decay = 0.07, delay = 0 } = {}) {
  let v = 0;
  for (const e of times) {
    const d = t - e - delay;
    if (d >= 0 && d < decay * 10) v += amp * Math.exp(-d / decay) * Math.cos(2 * Math.PI * freq * d);
  }
  return v;
}
// One-sided decaying envelope (0 before the event, 1 on it, e^(-d/decay) after): flares, puffs.
export function envelope(t, times, decay = 0.1, delay = 0) {
  let v = 0;
  for (const e of times) { const d = t - e - delay; if (d >= 0) v += Math.exp(-d / decay); }
  return v;
}
// Damped pendulum swing that STARTS at rest on the event (sin): coats on hooks, hanging things.
export function swing(t, times, { amp = 0.02, freq = 1.2, decay = 0.6, delay = 0.03 } = {}) {
  let v = 0;
  for (const e of times) { const d = t - e - delay; if (d >= 0 && d < decay * 8) v += amp * Math.exp(-d / decay) * Math.sin(2 * Math.PI * freq * d); }
  return v;
}
// Smooth value noise in [-1, 1] (sum of incommensurate sines); deterministic per seed.
export function wobble(t, seed = 0, speed = 1) {
  return 0.55 * Math.sin(t * speed * 1.13 + seed * 1.7) + 0.3 * Math.sin(t * speed * 2.71 + seed * 3.1) + 0.15 * Math.sin(t * speed * 5.37 + seed * 0.7);
}
// Deterministic RNG
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// ------------------------------------------------------------------ render chain
// Like helpers-g2door bake(), but LIVE: render() re-renders the HDR chain every frame (call it at the end of update).
// The returned quad scene/camera go to animate.html, whose ACES tone mapping, sRGB output, grain and vignette run
// exactly once on top. Same look as bake() (MSAA, BokehShader depth of field, UnrealBloom), rebuilt for speed:
//  - ONE scene pass: the depth of field reads that pass's own depth texture (BokehPass re-renders the whole scene
//    for depth, and that re-render also redrew every shadow map);
//  - the DOF uses BokehShader's exact 41-tap kernel, but pixels whose blur is under a third of a pixel take one tap
//    and pixels under 2 px take a 9-tap ring (indistinguishable at those radii);
//  - shadow maps are drawn once per sub-frame (freezeShadows: once, at build time, for shots whose casters barely move;
//    staticShadows: a list of lights whose shadows are drawn once while the others stay live).
const DOF_FRAG = /* glsl */`
#include <common>
#include <packing>
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform float maxblur, aperture, nearClip, farClip, focus, aspect, resX;
#define TAP(o, s) col += texture2D(tColor, vUv + (o * ac) * s)
void main() {
  vec2 ac = vec2(1.0, aspect);
  float viewZ = perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, nearClip, farClip);
  vec2 b = vec2(clamp((focus + viewZ) * aperture, -maxblur, maxblur));
  float px = abs(b.x) * 0.4 * resX;
  if (px < 0.33) { gl_FragColor = vec4(texture2D(tColor, vUv).rgb, 1.0); return; }
  vec4 col = vec4(0.0);
  if (px < 2.0) {
    col += texture2D(tColor, vUv) * 2.0;
    vec2 r = b * 0.3;
    TAP(vec2(0.0, 1.0), r); TAP(vec2(0.0, -1.0), r); TAP(vec2(1.0, 0.0), r); TAP(vec2(-1.0, 0.0), r);
    TAP(vec2(0.707, 0.707), r); TAP(vec2(-0.707, 0.707), r); TAP(vec2(0.707, -0.707), r); TAP(vec2(-0.707, -0.707), r);
    gl_FragColor = vec4(col.rgb / 10.0, 1.0); return;
  }
  vec2 b9 = b * 0.9, b7 = b * 0.7, b4 = b * 0.4;
  col += texture2D(tColor, vUv);
  TAP(vec2(0.0, 0.4), b); TAP(vec2(0.15, 0.37), b); TAP(vec2(0.29, 0.29), b); TAP(vec2(-0.37, 0.15), b);
  TAP(vec2(0.40, 0.0), b); TAP(vec2(0.37, -0.15), b); TAP(vec2(0.29, -0.29), b); TAP(vec2(-0.15, -0.37), b);
  TAP(vec2(0.0, -0.4), b); TAP(vec2(-0.15, 0.37), b); TAP(vec2(-0.29, 0.29), b); TAP(vec2(0.37, 0.15), b);
  TAP(vec2(-0.4, 0.0), b); TAP(vec2(-0.37, -0.15), b); TAP(vec2(-0.29, -0.29), b); TAP(vec2(0.15, -0.37), b);
  TAP(vec2(0.15, 0.37), b9); TAP(vec2(-0.37, 0.15), b9); TAP(vec2(0.37, -0.15), b9); TAP(vec2(-0.15, -0.37), b9);
  TAP(vec2(-0.15, 0.37), b9); TAP(vec2(0.37, 0.15), b9); TAP(vec2(-0.37, -0.15), b9); TAP(vec2(0.15, -0.37), b9);
  TAP(vec2(0.29, 0.29), b7); TAP(vec2(0.40, 0.0), b7); TAP(vec2(0.29, -0.29), b7); TAP(vec2(0.0, -0.4), b7);
  TAP(vec2(-0.29, 0.29), b7); TAP(vec2(-0.4, 0.0), b7); TAP(vec2(-0.29, -0.29), b7); TAP(vec2(0.0, 0.4), b7);
  TAP(vec2(0.29, 0.29), b4); TAP(vec2(0.4, 0.0), b4); TAP(vec2(0.29, -0.29), b4); TAP(vec2(0.0, -0.4), b4);
  TAP(vec2(-0.29, 0.29), b4); TAP(vec2(-0.4, 0.0), b4); TAP(vec2(-0.29, -0.29), b4); TAP(vec2(0.0, 0.4), b4);
  gl_FragColor = vec4(col.rgb / 41.0, 1.0);
}`;
export async function liveBake(renderer, scene, camera, W, H, { bokeh = null, bloom = { strength: 0.45, radius: 0.5, threshold: 0.9 }, samples = 4,
  freezeShadows = false, staticShadows = [], tune = {} } = {}) {
  if (tune.samples !== undefined) samples = tune.samples;
  if (tune.bokeh === 0) bokeh = null;
  if (tune.bloom === 0) bloom = null;
  if (tune.shadows === 0) freezeShadows = true;
  const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');
  const { FullScreenQuad } = await import('three/addons/postprocessing/Pass.js');
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const depthTexture = new THREE.DepthTexture(W, H); depthTexture.type = THREE.UnsignedIntType;
  const rtMain = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples, depthTexture });
  let dof = null, rtDof = null;
  if (bokeh) {
    rtDof = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
    const uniforms = { tColor: { value: rtMain.texture }, tDepth: { value: depthTexture }, focus: { value: bokeh.focus }, aperture: { value: bokeh.aperture ?? 0.001 },
      maxblur: { value: bokeh.maxblur ?? 0.006 }, nearClip: { value: camera.near }, farClip: { value: camera.far }, aspect: { value: W / H }, resX: { value: W } };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: DOF_FRAG });
    dof = { uniforms, quad: new FullScreenQuad(mat) };
  }
  const bloomPass = bloom ? new UnrealBloomPass(new THREE.Vector2(W, H), bloom.strength, bloom.radius, bloom.threshold) : null;
  const quadMat = new THREE.MeshBasicMaterial({ map: rtMain.texture });
  const quad = new THREE.Scene();
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat));
  let first = true;
  const render = () => {
    camera.updateMatrixWorld(true);
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = first || !freezeShadows;
    for (const l of staticShadows) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = first; }
    first = false;
    renderer.setRenderTarget(rtMain); renderer.clear(); renderer.render(scene, camera);
    let out = rtMain;
    if (dof) {
      dof.uniforms.nearClip.value = camera.near; dof.uniforms.farClip.value = camera.far;
      renderer.setRenderTarget(rtDof); dof.quad.render(renderer); out = rtDof;
    }
    if (bloomPass) bloomPass.render(renderer, null, out, 0, false); // blends the bloom onto `out`
    renderer.setRenderTarget(null);
    quadMat.map = out.texture;
  };
  const bokehPass = dof ? { uniforms: dof.uniforms } : null; // same handle as job.bokehPass: uniforms.focus.value
  return { scene: quad, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), render, bokehPass, bloomPass };
}

// ------------------------------------------------------------------ particles
// Soft round specks as one Points draw call with per-point alpha and size (world units, perspective-correct).
// Sub-pixel specks are clamped to 1.6 px and dimmed by area instead, so they never shimmer or pop between frames.
// API: const p = specks(scene, n, {...}); each frame p.set(i, x, y, z, alpha, size); then p.commit().
export function specks(scene, n, { color = 0xb8a088, opacity = 1, additive = false, camera, H = 1920, depthTest = true, soft = 0.5 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('alpha', new THREE.BufferAttribute(al, 1));
  geo.setAttribute('psize', new THREE.BufferAttribute(sz, 1));
  const scale = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: opacity }, scale: { value: scale }, soft: { value: soft } },
    vertexShader: `attribute float alpha; attribute float psize; uniform float scale; varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float px = psize * scale / max(0.05, -mv.z);
        float c = max(px, 1.6);
        gl_PointSize = c;
        vA = alpha * min(1.0, (px * px) / (c * c));
      }`,
    fragmentShader: `uniform vec3 color; uniform float opacity; uniform float soft; varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float a = 1.0 - smoothstep(1.0 - soft, 1.0, r);
        if (a <= 0.0 || vA <= 0.0) discard;
        gl_FragColor = vec4(color, a * vA * opacity);
      }`,
    transparent: true, depthWrite: false, depthTest,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 5;
  scene.add(pts);
  return {
    points: pts, material: mat,
    set(i, x, y, z, a, s) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; al[i] = Math.max(0, a); sz[i] = s; },
    commit() { geo.attributes.position.needsUpdate = true; geo.attributes.alpha.needsUpdate = true; geo.attributes.psize.needsUpdate = true; },
  };
}

// Dust knocked loose from a ledge by impacts: each event releases `perEvent` specks spread along a box, which fall
// with drag toward a slow terminal velocity, sway, and fade. Pure function of t. Returns update(t).
export function fallingDust(scene, events, { perEvent = 40, x0 = -2, x1 = 2, y = 8.2, yJit = 0.15, z = -13.4, zJit = 0.35,
  vt = 0.55, v0 = 1.6, drag = 3.5, sway = 0.12, life = [1.4, 2.6], size = [0.012, 0.03], color = 0xc8ae90, opacity = 0.75,
  out = 0.25, camera, H, seed = 11 } = {}) {
  const n = perEvent * events.length;
  const p = specks(scene, n, { color, opacity, camera, H });
  const r = rng(seed); const P = [];
  for (let e = 0; e < events.length; e++) for (let k = 0; k < perEvent; k++) {
    P.push({ t0: events[e] + r() * 0.06, x: x0 + r() * (x1 - x0), y: y - r() * yJit, z: z + (r() - 0.5) * zJit,
      v: v0 * (0.4 + r() * 0.8), vt: vt * (0.6 + r() * 0.8), out: out * (0.3 + r()), life: life[0] + r() * (life[1] - life[0]),
      s: size[0] + Math.pow(r(), 2) * (size[1] - size[0]), ph: r() * 6.28, f: 0.6 + r() * 1.2 });
  }
  return (t) => {
    P.forEach((q, i) => {
      const d = t - q.t0;
      if (d < 0 || d > q.life) { p.set(i, 0, -50, 0, 0, 0.001); return; }
      // v(d) = vt + (v0 - vt) e^(-drag d)  ->  fall(d) = vt d + (v0 - vt)(1 - e^(-drag d)) / drag
      const fall = q.vt * d + (q.v - q.vt) * (1 - Math.exp(-drag * d)) / drag;
      const sx = sway * Math.sin(q.ph + d * q.f * 2.4) * Math.min(1, d * 2);
      const a = Math.min(1, d / 0.05) * Math.pow(1 - d / q.life, 1.3);
      p.set(i, q.x + sx, q.y - fall, q.z + q.out * (1 - Math.exp(-d * 2)), a, q.s);
    });
    p.commit();
  };
}

// Dust shaken loose by impacts that drifts and FADES (no build-up across events): each event releases `perEvent`
// soft specks from a box with an initial velocity that eases (drag) toward a slow terminal drift; they sway, grow a
// little and fade in over 0.06 s and out over their whole life. light(x, y, z, d) -> brightness factor (e.g. brighter
// where a light catches them). Pure function of t. Returns update(t).
export function dustBurst(scene, events, { perEvent = 20, box = [[-2, 2], [8.0, 8.2], [-13.5, -13.3]], v0 = [[-0.1, 0.1], [-1.2, -0.4], [0.1, 0.4]],
  vt = [0, -0.35, 0.05], drag = 3.0, sway = 0.06, life = [1.0, 1.5], size = [0.02, 0.032], grow = 0.3, color = 0xa88f72, opacity = 0.4,
  additive = false, soft = 1.0, light = null, amp = null, camera, H, seed = 13 } = {}) {
  const n = perEvent * events.length;
  const p = specks(scene, n, { color, opacity, camera, H, additive, soft });
  const r = rng(seed); const P = [];
  const pick = ([a, b]) => a + r() * (b - a);
  for (let e = 0; e < events.length; e++) for (let k = 0; k < perEvent; k++) {
    P.push({ t0: events[e] + r() * 0.05, x: pick(box[0]), y: pick(box[1]), z: pick(box[2]), vx: pick(v0[0]), vy: pick(v0[1]), vz: pick(v0[2]),
      tx: vt[0] * (0.5 + r()), ty: vt[1] * (0.6 + r() * 0.8), tz: vt[2] * (0.5 + r()), life: pick(life), s: size[0] + Math.pow(r(), 1.5) * (size[1] - size[0]),
      a: (amp ? amp[e] : 1) * (0.55 + 0.45 * r()), ph: r() * 6.28, f: 0.6 + r() * 1.1 });
  }
  return (t) => {
    P.forEach((q, i) => {
      const d = t - q.t0;
      if (d < 0 || d > q.life) { p.set(i, 0, -50, 0, 0, 0.001); return; }
      const k = (1 - Math.exp(-drag * d)) / drag;            // v(d) = vt + (v0 - vt) e^(-drag d)
      const sx = sway * Math.sin(q.ph + d * q.f * 2.4) * Math.min(1, d * 2);
      const x = q.x + q.tx * d + (q.vx - q.tx) * k + sx, y = q.y + q.ty * d + (q.vy - q.ty) * k, z = q.z + q.tz * d + (q.vz - q.tz) * k;
      const u = d / q.life;
      let a = q.a * Math.min(1, d / 0.06) * (1 - u * u * (3 - 2 * u));
      if (light) a *= light(x, y, z, d);
      p.set(i, x, y, z, a, q.s * (1 + grow * u));
    });
    p.commit();
  };
}

// Slow floating motes in a light beam (idle secondary life). kick(t) -> extra displacement vector (air pushed by an
// impact). Returns update(t).
export function floatingMotes(scene, n, { box = [[-2, 2], [0.1, 2.0], [-13.5, -11.5]], color = 0xffb070, opacity = 0.5, size = [0.01, 0.025],
  drift = 0.12, speed = 0.35, camera, H, seed = 5, additive = true, kick = null } = {}) {
  const p = specks(scene, n, { color, opacity, camera, H, additive });
  const r = rng(seed); const M = [];
  for (let i = 0; i < n; i++) M.push({ x: lerp(box[0][0], box[0][1], r()), y: lerp(box[1][0], box[1][1], r()), z: lerp(box[2][0], box[2][1], r()),
    s: size[0] + r() * (size[1] - size[0]), a: 0.35 + r() * 0.65, sd: r() * 100, tw: 0.4 + r() * 0.8 });
  return (t) => {
    const k = kick ? kick(t) : null;
    M.forEach((m, i) => {
      const x = m.x + drift * wobble(t, m.sd, speed), y = m.y + drift * 0.7 * wobble(t, m.sd + 17, speed * 0.8) + 0.03 * t,
        z = m.z + drift * 0.6 * wobble(t, m.sd + 41, speed * 0.9);
      const a = m.a * (0.75 + 0.25 * Math.sin(t * m.tw * 2 + m.sd));
      p.set(i, x + (k ? k.x : 0), y + (k ? k.y : 0), z + (k ? k.z : 0), a, m.s);
    });
    p.commit();
  };
}

// ------------------------------------------------------------------ set pieces
// Split makeFrontDoor() into its fixed trim (the frame) and a moving leaf (slab, panels, hardware, mail slot), so a
// knock jolts the door IN its frame. Returns the leaf group (door-local origin).
export function splitDoor(door) {
  const leaf = new THREE.Group(); leaf.name = 'DOOR_LEAF';
  const L = { w: 3.8, h: 7.8 };
  const isTrim = (o) => o.isMesh && ((Math.abs(Math.abs(o.position.x) - (L.w / 2 + 0.18)) < 1e-3 && Math.abs(o.position.y - (L.h + 0.4) / 2) < 1e-3)
    || (Math.abs(o.position.y - (L.h + 0.4)) < 1e-3 && Math.abs(o.position.x) < 1e-3));
  for (const o of [...door.children]) if (!isTrim(o)) leaf.add(o);
  door.add(leaf);
  door.userData.leaf = leaf;
  return leaf;
}

// Wrap objects in a pivot group placed at a world-space hinge point (objects keep their world placement).
export function pivotAt(parent, objects, point) {
  const pv = new THREE.Group(); pv.position.copy(point); parent.add(pv);
  for (const o of objects) { o.position.sub(point); pv.add(o); }
  return pv;
}

// The ENTRY group's jackets (body + hood pairs, sorted by z) with a pivot at their hook.
export function jacketPivots(apt) {
  const e = apt.children.find((c) => c.name === 'ENTRY');
  if (!e) return [];
  const meshes = e.children.filter((c) => c.isMesh && c.position.y > 4 && c.position.x < -2.5);
  const byZ = new Map();
  for (const m of meshes) { const k = m.position.z.toFixed(2); if (!byZ.has(k)) byZ.set(k, []); byZ.get(k).push(m); }
  // a jacket is a body + hood pair sharing one z (the hook rail is a single mesh at its own z: left alone)
  return [...byZ.entries()].filter(([, ms]) => ms.length === 2).map(([z, ms]) => pivotAt(e, ms, new THREE.Vector3(-3.6 + 0.25, 6.45, +z)));
}

// ------------------------------------------------------------------ figures
// Lowest world-space point of a set of objects (after their matrices are current).
const _b = new THREE.Box3();
export function lowestY(objs) {
  let m = Infinity;
  for (const o of objs) { o.updateWorldMatrix(true, true); _b.setFromObject(o); m = Math.min(m, _b.min.y); }
  return m;
}

// A planted run cycle for rigid toy legs. contacts: foot-contact times (alternating, first = RIGHT foot).
// Each leg: contact at -a (forward), stance sweeps back to +b (toe-off) while the hip vaults over the planted foot,
// then the swing kicks the heel up behind (+kick) and whips forward to the next contact. Root travel per step is
// distributed so the planted foot does not slide. Returns {legR, legL (x angles), lift (flight height 0..1),
// stance (0..1 into the current stance), progress (steps taken, fractional), stepIndex, stancePhase}.
export function runLegs(t, contacts, { a = 0.18, b = 0.16, kick = 1.0, stance = 0.55 } = {}) {
  // virtual contacts before/after so the cycle is defined everywhere
  const c = contacts;
  const dt0 = c[1] - c[0], dtN = c[c.length - 1] - c[c.length - 2];
  const at = (i) => (i < 0 ? c[0] + i * dt0 : i >= c.length ? c[c.length - 1] + (i - c.length + 1) * dtN : c[i]);
  let i = c.findIndex((x) => x > t); if (i === -1) i = c.length; i -= 1; // current step i: at(i) <= t < at(i+1)
  while (t < at(i)) i -= 1;
  const t0 = at(i), t1 = at(i + 1), T = t1 - t0;
  const u = clamp01((t - t0) / T);          // 0..1 through this step
  // leg whose contact was at step i is the stance leg; its stance lasts `stance` of the step, then flight
  const stanceLegIsRight = ((i % 2) + 2) % 2 === 0;
  const angStance = u < stance ? lerp(-a, b, EASE.linear(u / stance)) : b + (u - stance) / (1 - stance) * (kick * 0.35);
  // the other leg: it toed off at stance end of step i-1 and is swinging: from (b + kick*0.35) at u=0 ... kicks to
  // +kick then whips forward to -a at u=1 (its contact at step i+1)
  const sw = (x) => { // swing curve over the full step u in [0,1]
    const k0 = b + kick * 0.35;
    if (x < 0.35) return lerp(k0, kick, EASE.out(x / 0.35));
    return lerp(kick, -a, EASE.inOut((x - 0.35) / 0.65));
  };
  const angSwing = sw(u);
  const legR = stanceLegIsRight ? angStance : angSwing;
  const legL = stanceLegIsRight ? angSwing : angStance;
  const lift = u < stance ? 0 : Math.sin(Math.PI * (u - stance) / (1 - stance)); // flight arc
  return { legR, legL, lift, stance: u < stance ? u / stance : 1, progress: i + u, stepIndex: i, u, stanceLegIsRight };
}

// ------------------------------------------------------------------ adaptive motion blur
// animate.html renders job.motionBlur sub-frames for EVERY output frame. On slow stretches of a shot that is wasted
// work: gate(t, info, fast) returns false for the extra sub-frames of a frame whose motion is slow, and update() then
// returns early (the quad keeps the frame's first render, so the averaged sub-frames are identical = no blur).
// Pure per frame: a slow frame is the scene at its first sub-frame time. Stills (distinct times) always render.
export function blurGate() {
  let lastFrame = null, lastT = -1e9;
  return (t, info, fast) => {
    const fps = (info && info.fps) || 30, f = info ? info.frame : null;
    const same = f === lastFrame && Math.abs(t - lastT) < 0.6 / fps;
    if (!same) { lastFrame = f; lastT = t; return true; }
    return !!fast;
  };
}
