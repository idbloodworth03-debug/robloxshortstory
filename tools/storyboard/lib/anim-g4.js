// Animation helpers for group G4 (S16, S17, S18, S19, S20). Own file: the shared libs (figures.js, set.js,
// materials.js, anim.js, helpers-*.js) stay untouched; the scenes keep importing helpers-g4.js read-only for the
// approved storyboard look (night base, env, closet void, posing helpers...).
// Every function here is a pure function of the local time t (seconds), so any frame renders alone.
//  - liveBake: the storyboard bake() look (MSAA HalfFloat render, depth of field, UnrealBloom, shown on a full-screen
//    quad so animate.html applies ACES + sRGB exactly once), re-rendered every frame in one scene pass, with its own
//    in-GL motion blur: frame(t, setState, n) renders n sub-frames over a 180-degree shutter and averages them.
//  - timing: frameOf (sub-frame safe frame index), impact (peaks ON its event), envelope, swing, wobble, rng
//  - particles: specks (one Points draw call), motes (drifting dust lit by a light function), fallingDust
//  - rigs: splitWrist (a forearm that twists about the arm axis, sleeve fixed), breath (additive idle life)
//  - glint: a brass lens glint (core + ring + soft bloom card) whose intensity is set per frame, billboarded
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { clamp01, lerp, remap, EASE, track } from './anim.js';
import { radialTexture } from './helpers-g4.js';

export { clamp01, lerp, remap, EASE, track };

// ---------------------------------------------------------------- timing
// The output frame a (sub-)frame time belongs to. Motion-blur sub-frames stay within +-0.25 frame of the frame time,
// so rounding gives the same index for all of them: use it for things that must be on for EXACT frames (glints).
export const frameOf = (t, fps = 30) => Math.round(t * fps + 1e-6);
// Deterministic RNG
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
// Smooth organic noise in about [-1, 1] (sum of incommensurate sines), deterministic per seed.
export function wobble(t, seed = 0, speed = 1) {
  return 0.55 * Math.sin(t * speed * 1.13 + seed * 1.7) + 0.3 * Math.sin(t * speed * 2.71 + seed * 3.1) + 0.15 * Math.sin(t * speed * 5.37 + seed * 0.7);
}
// A hit: FULL displacement on the event (a step, so it reads on the event frame), then a damped ring.
// `lead` (frames) keys it a hair early so every motion-blur sub-frame of the event frame sees it.
export function impact(t, t0, { amp = 1, freq = 9, decay = 0.08, lead = 0.3, fps = 30, phase = 0 } = {}) {
  const d = t - (t0 - lead / fps);
  if (d < 0 || d > decay * 10) return 0;
  return amp * Math.exp(-d / decay) * Math.cos(2 * Math.PI * freq * d + phase);
}
// One-sided decaying envelope: 0 before the event, 1 on it, e^(-d/decay) after (flares, flinches).
export function envelope(t, t0, decay = 0.1, { lead = 0.3, fps = 30, attack = 0 } = {}) {
  const d = t - (t0 - lead / fps);
  if (d < 0) return 0;
  return (attack > 0 ? clamp01(d / attack) : 1) * Math.exp(-d / decay);
}
// Damped swing that starts at rest on the event (sin): hanging things, secondary sway.
export function swing(t, t0, { amp = 0.02, freq = 1.2, decay = 0.6 } = {}) {
  const d = t - t0;
  if (d < 0 || d > decay * 8) return 0;
  return amp * Math.exp(-d / decay) * Math.sin(2 * Math.PI * freq * d);
}
// Eased 0 -> 1 between t0 and t1 that overshoots by `over` and settles back over `settle` seconds.
export function settleTo(t, t0, t1, { over = 0.06, settle = 0.3, ease = EASE.inOut } = {}) {
  if (t <= t0) return 0;
  if (t < t1) return ease(remap(t, t0, t1)) * (1 + over * Math.sin(Math.PI / 2 * remap(t, t0, t1)) ** 4);
  const d = t - t1;
  return 1 + over * Math.exp(-d / (settle * 0.45)) * Math.cos(Math.PI * d / settle * 0.9);
}

// ---------------------------------------------------------------- render
// The storyboard chain (MSAA HalfFloat scene render, depth of field, UnrealBloom, shown on a full-screen quad so
// animate.html applies ACES + sRGB once), live and faster: ONE scene pass per sub-frame, the depth of field reads that
// pass's own depth texture with BokehShader's exact 41-tap kernel (BokehPass would re-render the whole scene for depth,
// and redraw every shadow map), with cheap paths for pixels that are in focus (copied as-is) or barely blurred.
// update(t) calls live.frame(t, setState, n): setState(t') poses the scene for time t' (pure), and n sub-frames are
// rendered over a 180-degree shutter and averaged in GL (n can follow the action). Leave motionBlur out of the job.
// live.bokehPass.uniforms.focus.value animates the focus (same handle as animate.html's job.bokehPass).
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
const QUAD_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export function liveBake(renderer, scene, camera, W, H, { bokeh = null, bloom = { strength: 0.5, radius: 0.5, threshold: 0.88 }, samples = 4, fps = 30, shutter = 0.5 } = {}) {
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const depthTexture = new THREE.DepthTexture(W, H); depthTexture.type = THREE.UnsignedIntType;
  const rtMain = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples, depthTexture });
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadScene = (mat) => { const s = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; s.add(m); return s; };
  let dof = null, rtDof = null;
  if (bokeh) {
    rtDof = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
    const uniforms = { tColor: { value: rtMain.texture }, tDepth: { value: depthTexture }, focus: { value: bokeh.focus }, aperture: { value: bokeh.aperture ?? 0.001 },
      maxblur: { value: bokeh.maxblur ?? 0.006 }, nearClip: { value: camera.near }, farClip: { value: camera.far }, aspect: { value: W / H }, resX: { value: W } };
    dof = { uniforms, scene: quadScene(new THREE.ShaderMaterial({ uniforms, vertexShader: QUAD_VERT, fragmentShader: DOF_FRAG, depthTest: false, depthWrite: false, toneMapped: false })) };
  }
  const bloomPass = bloom ? new UnrealBloomPass(new THREE.Vector2(W, H), bloom.strength, bloom.radius, bloom.threshold) : null;
  const acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
  const blendMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, w: { value: 1 } }, vertexShader: QUAD_VERT,
    fragmentShader: 'uniform sampler2D map; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, w); }',
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const blendScene = quadScene(blendMat);
  const quadMat = new THREE.MeshBasicMaterial({ map: rtMain.texture }); // tone mapped (ACES) + sRGB once, by animate.html's draw
  const quad = quadScene(quadMat);
  renderer.shadowMap.autoUpdate = false;
  const main = () => { // one sub-frame: scene -> (dof) -> (bloom); returns the target holding the picture
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(rtMain); renderer.clear(); renderer.render(scene, camera);
    let out = rtMain;
    if (dof) {
      dof.uniforms.nearClip.value = camera.near; dof.uniforms.farClip.value = camera.far;
      renderer.setRenderTarget(rtDof); renderer.render(dof.scene, ortho); out = rtDof;
    }
    if (bloomPass) bloomPass.render(renderer, null, out, 0, false); // adds the bloom onto `out`
    renderer.setRenderTarget(null);
    return out;
  };
  function frame(t, setState, n = 1) {
    n = Math.max(1, Math.round(n));
    if (n === 1) { setState(t); quadMat.map = main().texture; return; }
    const auto = renderer.autoClear;
    for (let k = 0; k < n; k++) {
      setState(t + ((k + 0.5) / n - 0.5) * shutter / fps);
      blendMat.uniforms.map.value = main().texture; blendMat.uniforms.w.value = 1 / (k + 1);
      renderer.autoClear = false; renderer.setRenderTarget(acc); renderer.render(blendScene, ortho); renderer.setRenderTarget(null); renderer.autoClear = auto;
    }
    quadMat.map = acc.texture;
  }
  const bokehPass = dof ? { uniforms: dof.uniforms } : null;
  return { scene: quad, camera: ortho, frame, bokehPass, bloomPass };
}

// ---------------------------------------------------------------- particles
// Soft round specks as one Points draw call with per-point alpha and size (world units, perspective-correct).
// Sub-pixel specks are clamped to 1.6 px and dimmed by area instead, so they never shimmer or pop between frames.
// API: const p = specks(scene, n, {...}); each frame p.set(i, x, y, z, alpha, size); then p.commit().
export function specks(scene, n, { color = 0xb8a088, opacity = 1, additive = false, camera, H = 1920, depthTest = true, soft = 0.6 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('alpha', new THREE.BufferAttribute(al, 1));
  geo.setAttribute('psize', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: opacity }, scale: { value: 1 }, soft: { value: soft } },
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
        gl_FragColor = vec4(color * (${additive ? 'a * vA * opacity' : '1.0'}), ${additive ? '1.0' : 'a * vA * opacity'});
      }`,
    transparent: true, depthWrite: false, depthTest, fog: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 5;
  pts.onBeforeRender = (r, s, cam) => { mat.uniforms.scale.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov ?? 50) / 2)); };
  scene.add(pts);
  return {
    points: pts, material: mat,
    set(i, x, y, z, a, s) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; al[i] = Math.max(0, a); sz[i] = s; },
    commit() { geo.attributes.position.needsUpdate = true; geo.attributes.alpha.needsUpdate = true; geo.attributes.psize.needsUpdate = true; },
  };
}

// Slow drifting dust motes inside a box; brightness = light(x, y, z) (0..1, e.g. inside a beam). kick(t) -> {x,y,z}
// extra displacement (air pushed by an impact) or null. Returns update(t).
export function motes(scene, n, { box = [[-1, 1], [0, 2], [-1, 1]], color = 0xdfe6ff, opacity = 0.6, size = [0.008, 0.02], drift = 0.08,
  speed = 0.35, rise = 0.01, camera, H = 1920, seed = 5, light = () => 1, kick = null } = {}) {
  const p = specks(scene, n, { color, opacity, camera, H, additive: true });
  const r = rng(seed); const M = [];
  for (let i = 0; i < n; i++) M.push({ x: lerp(box[0][0], box[0][1], r()), y: lerp(box[1][0], box[1][1], r()), z: lerp(box[2][0], box[2][1], r()),
    s: size[0] + Math.pow(r(), 2) * (size[1] - size[0]), a: 0.35 + r() * 0.65, sd: r() * 100, tw: 0.4 + r() * 0.8 });
  return (t) => {
    const k = kick ? kick(t) : null;
    M.forEach((m, i) => {
      const x = m.x + drift * wobble(t, m.sd, speed) + (k ? k.x : 0);
      const y = m.y + drift * 0.7 * wobble(t, m.sd + 17, speed * 0.8) + rise * t + (k ? k.y : 0);
      const z = m.z + drift * 0.6 * wobble(t, m.sd + 41, speed * 0.9) + (k ? k.z : 0);
      const a = m.a * (0.75 + 0.25 * Math.sin(t * m.tw * 2 + m.sd)) * light(x, y, z);
      p.set(i, x, y, z, a, m.s);
    });
    p.commit();
  };
}

// Dust shaken loose by an impact at t0: specks start along a box (a ledge / the slats), fall with drag toward a slow
// terminal velocity, sway and fade; brightness = light(x, y, z). Returns update(t).
export function fallingDust(scene, t0, n, { box = [[-1, 1], [7, 7.3], [-0.1, 0.1]], color = 0xd8d2c4, opacity = 0.8, size = [0.008, 0.024],
  v0 = 1.2, vt = 0.45, drag = 3.5, sway = 0.08, out = [-0.25, 0, 0], life = [1.2, 2.4], spread = 0.05, camera, H = 1920, seed = 11, light = () => 1, additive = true } = {}) {
  const p = specks(scene, n, { color, opacity, camera, H, additive });
  const r = rng(seed); const P = [];
  for (let i = 0; i < n; i++) P.push({ t0: t0 + r() * spread, x: lerp(box[0][0], box[0][1], r()), y: lerp(box[1][0], box[1][1], r()), z: lerp(box[2][0], box[2][1], r()),
    v: v0 * (0.3 + r() * 0.9), vt: vt * (0.6 + r() * 0.8), o: 0.3 + r() * 0.9, life: life[0] + r() * (life[1] - life[0]),
    s: size[0] + Math.pow(r(), 2) * (size[1] - size[0]), ph: r() * 6.28, f: 0.6 + r() * 1.2 });
  return (t) => {
    P.forEach((q, i) => {
      const d = t - q.t0;
      if (d < 0 || d > q.life) { p.set(i, 0, -50, 0, 0, 0.001); return; }
      const fall = q.vt * d + (q.v - q.vt) * (1 - Math.exp(-drag * d)) / drag;
      const e = 1 - Math.exp(-d * 3);
      const sx = sway * Math.sin(q.ph + d * q.f * 2.4) * Math.min(1, d * 2);
      const x = q.x + out[0] * q.o * e, y = q.y - fall, z = q.z + out[2] * q.o * e + sx;
      const a = Math.min(1, d / 0.04) * Math.pow(1 - d / q.life, 1.3);
      p.set(i, x, Math.max(0.01, y), z, y > 0.02 ? a * light(x, y, z) : 0, q.s);
    });
    p.commit();
  };
}

// Brightness of a point inside a spot cone (soft edge), with distance falloff: for lighting motes "in the beam".
export function coneLight(from, to, { angle = 0.4, penumbra = 0.6, range = 12 } = {}) {
  const dir = to.clone().sub(from).normalize(), v = new THREE.Vector3();
  const cOut = Math.cos(angle), cIn = Math.cos(angle * (1 - penumbra));
  return (x, y, z) => {
    v.set(x - from.x, y - from.y, z - from.z);
    const d = v.length(); if (d < 1e-4) return 0;
    const c = v.dot(dir) / d;
    const k = clamp01((c - cOut) / Math.max(1e-4, cIn - cOut));
    return k * k * (3 - 2 * k) * clamp01(1 - d / range);
  };
}

// ---------------------------------------------------------------- rigs
// A twisting forearm: the arm's children below `cut` (local y, e.g. the sleeve's bottom) move into a WRIST group that
// rotates about the arm's own long axis (local y), so the hand + wristband turn while the sleeve stays put.
export function splitWrist(arm, cut = -0.6) {
  const wrist = new THREE.Group(); wrist.name = 'WRIST';
  for (const c of [...arm.children]) if (c.position.y < cut) wrist.add(c);
  arm.add(wrist);
  return wrist;
}
// Additive idle life: breathing (torso rise, head nod) and a slow sway. Call AFTER the pose was set this frame
// (nothing is stored: the caller resets rotations/positions every frame).
export function breath(fig, t, { amt = 1, rate = 3.4, seed = 0 } = {}) {
  const r = fig.userData.rig;
  const b = Math.sin(t * 2 * Math.PI / rate + seed);
  r.body.position.y += 0.022 * amt * b;
  r.head.rotation.x += 0.018 * amt * Math.sin(t * 2 * Math.PI / rate + seed + 0.6);
  r.head.rotation.z += 0.01 * amt * Math.sin(t * 2 * Math.PI / (rate * 1.5) + seed * 2);
  return b;
}

// ---------------------------------------------------------------- glint
// A round brass lens glint between two closet slats: a hot core, a dimmer brass ring and a soft additive bloom card,
// all billboarded toward the camera every frame; set(k) scales its intensity (0 = gone). pos: world position (just
// behind the slats so they occlude it naturally).
// billboard = false keeps it flat on the closet plane (facing the hallway, -x), as closetGlint() does.
export function glint(scene, pos, { core = 0.07, halo = 0.5, strength = 7, haloStrength = 0.8, color = 0xffc46a, ring = 0xc29a45, billboard = false } = {}) {
  const g = new THREE.Group(); g.name = 'GLINT'; g.position.copy(pos);
  if (!billboard) g.rotation.y = -Math.PI / 2;
  const cMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), fog: false, transparent: true });
  const c = new THREE.Mesh(new THREE.CircleGeometry(core, 24), cMat); g.add(c);
  const rMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(ring).multiplyScalar(strength * 0.25), fog: false, side: THREE.DoubleSide, transparent: true });
  const rm = new THREE.Mesh(new THREE.RingGeometry(core * 1.05, core * 1.9, 32), rMat); rm.position.z = -0.001; g.add(rm);
  let hMat = null;
  if (halo > 0) {
    hMat = new THREE.MeshBasicMaterial({ map: radialTexture(), color: new THREE.Color(color).multiplyScalar(haloStrength), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false });
    const h = new THREE.Mesh(new THREE.PlaneGeometry(halo, halo), hMat); h.position.z = 0.02; h.renderOrder = 10; g.add(h);
  }
  const base = { c: cMat.color.clone(), r: rMat.color.clone(), h: hMat ? hMat.color.clone() : null };
  scene.add(g);
  return {
    group: g,
    set(k, camera) {
      g.visible = k > 1e-3;
      cMat.color.copy(base.c).multiplyScalar(k); rMat.color.copy(base.r).multiplyScalar(Math.min(1, k));
      if (hMat) hMat.color.copy(base.h).multiplyScalar(k);
      if (camera && billboard) g.lookAt(camera.position);
    },
  };
}
