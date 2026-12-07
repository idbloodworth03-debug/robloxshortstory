// The B2 finishing chain for one shot (browser module):
//   scene render (MSAA HalfFloat) x N sub-frames (motion blur by accumulation, 180-degree shutter)
//   -> BokehPass (DOF, focus = subject head distance each frame) -> UnrealBloomPass -> OutputPass (ACES, sRGB)
//   -> display pass on the canvas: upscale + unsharp (when rendering at the 0.75 internal scale), colour grade,
//      vignette, mono grain (mulberry32 per pixel, a new seed every frame).
//   import { makePost } from './composer.js';
//   const post = makePost(renderer, scene, camera, { w, h, scale, msaa, dof, bloom, grade, cfg });
//   post.render(t, { setTime, subframes, shutter, fps, focus, seed });
import * as THREE from 'three';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const mid = (v, d) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v ?? d);

const VERT = /* glsl */ `
in vec3 position; in vec2 uv; out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const ACCUM_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tSrc; uniform float weight; in vec2 vUv; out vec4 outColor;
void main() { outColor = texture(tSrc, vUv) * weight; }`;

const DISPLAY_FRAG = /* glsl */ `
precision highp float; precision highp int;
uniform sampler2D tSrc; uniform vec2 srcTexel; uniform float sharpen;
uniform vec3 lift; uniform vec3 gammaV; uniform vec3 gain; uniform float sat; uniform float contrast;
uniform float vigFrom; uniform float vigAlpha; uniform float grainAmp; uniform uint seed; uniform vec2 outSize;
in vec2 vUv; out vec4 outColor;
uint mulberry32(uint a) {
  a += 0x6D2B79F5u; uint t = a;
  t = (t ^ (t >> 15u)) * (t | 1u);
  t ^= t + (t ^ (t >> 7u)) * (t | 61u);
  return t ^ (t >> 14u);
}
void main() {
  vec3 c = texture(tSrc, vUv).rgb;
  if (sharpen > 0.0) {
    vec3 b = (texture(tSrc, vUv + vec2(srcTexel.x, 0.0)).rgb + texture(tSrc, vUv - vec2(srcTexel.x, 0.0)).rgb
            + texture(tSrc, vUv + vec2(0.0, srcTexel.y)).rgb + texture(tSrc, vUv - vec2(0.0, srcTexel.y)).rgb) * 0.25;
    c = c + sharpen * (c - b);
  }
  c = clamp(c, 0.0, 1.0);
  c = c * gain + lift * (1.0 - c);
  c = pow(max(c, 0.0), 1.0 / gammaV);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, sat);
  c = (c - 0.5) * contrast + 0.5;
  float r = length(vUv - 0.5) / 0.70711;
  c *= 1.0 - vigAlpha * smoothstep(vigFrom, 1.0, r);
  if (grainAmp > 0.0) {
    uvec2 p = uvec2(gl_FragCoord.xy);
    uint idx = p.y * uint(outSize.x) + p.x;
    float n = float(mulberry32(seed ^ (idx * 0x9E3779B9u))) / 4294967296.0;
    c += (n * 2.0 - 1.0) * grainAmp;
  }
  outColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export function makePost(renderer, scene, camera, o) {
  const cfg = o.cfg, w = o.w, h = o.h;
  const scale = o.scale ?? 1;
  const iw = Math.max(2, Math.round(w * scale)), ih = Math.max(2, Math.round(h * scale));
  const rt = (samples = 0) => new THREE.WebGLRenderTarget(iw, ih, { type: THREE.HalfFloatType, samples, depthBuffer: true });
  const rtScene = rt(o.msaa ?? 0), rtAcc = rt(0), rtA = rt(0), rtB = rt(0);
  const accum = new FullScreenQuad(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: ACCUM_FRAG,
    uniforms: { tSrc: { value: null }, weight: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    depthTest: false, depthWrite: false }));
  let bokeh = null, bloom = null;
  if (o.dof) {
    bokeh = new BokehPass(scene, camera, { focus: 5, aperture: o.dof.aperture, maxblur: o.dof.maxblur });
    bokeh.setSize(iw, ih);
  }
  if (o.bloom) {
    bloom = new UnrealBloomPass(new THREE.Vector2(iw, ih), o.bloom.strength, o.bloom.radius, o.bloom.threshold);
    bloom.setSize(iw, ih);
  }
  const output = new OutputPass();
  const G = o.grade, V = cfg.post?.vignette ?? {};
  const display = new FullScreenQuad(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: DISPLAY_FRAG,
    uniforms: {
      tSrc: { value: null }, srcTexel: { value: new THREE.Vector2(1 / iw, 1 / ih) },
      sharpen: { value: scale < 0.999 ? mid(cfg.render?.unsharp?.amount, 0.32) : 0 },
      lift: { value: new THREE.Vector3(...G.lift) }, gammaV: { value: new THREE.Vector3(...G.gamma) }, gain: { value: new THREE.Vector3(...G.gain) },
      sat: { value: G.sat }, contrast: { value: G.contrast },
      vigFrom: { value: V.from ?? 0.35 }, vigAlpha: { value: o.vignette === false ? 0 : mid(V.alpha, 0.55) * (G.vignette ?? 1) },
      grainAmp: { value: o.grain === false ? 0 : (cfg.post?.grain ?? 0.06) * (G.grain ?? 1) }, seed: { value: 1 },
      outSize: { value: new THREE.Vector2(w, h) },
    }, depthTest: false, depthWrite: false }));
  display.material.uniforms.tSrc.value = null;

  /**
   * Render the frame at time t onto the canvas. opts: setTime(t) (poses the scene), subframes (1 = no blur),
   * shutter (degrees), fps, focus (distance from the camera to the focus point), seed (uint grain seed).
   */
  function render(t, { setTime, subframes = 1, shutter = 180, fps = 30, focus = 5, seed = 1 }) {
    let src;
    if (subframes <= 1) {
      setTime(t);
      renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, camera);
      src = rtScene;
    } else {
      renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 0); renderer.clear();
      const span = (shutter / 360) / fps;
      for (let k = 0; k < subframes; k++) {
        setTime(t + ((k + 0.5) / subframes - 0.5) * span);
        renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, camera);
        accum.material.uniforms.tSrc.value = rtScene.texture; accum.material.uniforms.weight.value = 1 / subframes;
        renderer.setRenderTarget(rtAcc); accum.render(renderer);
      }
      setTime(t); // the DOF depth pass sees the centre pose
      src = rtAcc;
    }
    let cur = src, spare = rtA;
    if (bokeh) {
      bokeh.uniforms.focus.value = typeof focus === 'function' ? focus() : focus;
      bokeh.render(renderer, spare, cur); cur = spare; spare = cur === rtA ? rtB : rtA;
    }
    if (bloom) bloom.render(renderer, null, cur, 0, false);
    output.render(renderer, spare, cur); cur = spare;
    display.material.uniforms.tSrc.value = cur.texture;
    display.material.uniforms.seed.value = seed >>> 0;
    renderer.setRenderTarget(null);
    renderer.setViewport(0, 0, w, h);
    display.render(renderer);
  }
  function dispose() { for (const r of [rtScene, rtAcc, rtA, rtB]) r.dispose(); bokeh?.dispose?.(); bloom?.dispose?.(); }
  return { render, dispose, size: [iw, ih] };
}
