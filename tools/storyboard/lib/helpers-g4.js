// Helpers for group g4-closet (S03, S16, S17, S18, S19, S20). Additive only: the shared libs (materials.js,
// figures.js, set.js) stay untouched, and nothing here imports another group's helper file (they change concurrently;
// the night-look chain below started as a copy of helpers-g3.js).
//  - night look: nightBase / nightEnv / metalEnv / bake (HDR chain with bloom + bokeh on a full-screen quad)
//  - posing: aimLimb / handPos / limbPoint / sitOnFloor / kneel
//  - closet: closetVoid (pure darkness behind the slats), closetGlint (brass glint between two slats),
//            closetGap (a dark gap under the closet leaf), slatGapY (y of the gap between two slats)
//  - props: blankPhone + phoneGlow, floorStrip (the torn strip lying on the boards), guestFingertip
//  - light: sliverTexture (thin vertical moonlight gobo), blindsTexture, softSpot
//  - set: subGroup / entryProps / darkenCeiling / floors / findMesh / hideCeilingLights
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { C, plastic, matte, rbox, emissive, canvasTexture, brass } from './materials.js';
import { LAYOUT } from './set.js';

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

// Debug: params.debug = 'top' | 'side' swaps in an evenly lit overview camera so blocking can be checked.
export function debugCamera(scene, params, W, H, focusPt = new THREE.Vector3(0, 0, -6), mainCam = null) {
  if (!params.debug) return null;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 2.5));
  scene.fog = null;
  if (params.debug === 'lit' && mainCam) return mainCam;
  const cam = new THREE.PerspectiveCamera(params.fov ?? 60, W / H, 0.1, 300);
  const p = params.pos || (params.debug === 'top' ? [focusPt.x, 34, focusPt.z + 0.01] : [focusPt.x - 16, 10, focusPt.z + 10]);
  cam.position.set(...p);
  cam.lookAt(...(params.look || [focusPt.x, focusPt.y, focusPt.z]));
  if (params.debug === 'top') {
    scene.traverse((o) => { if (o.isMesh && o.position.y >= LAYOUT.wallH - 0.6 && o.geometry && (o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'SphereGeometry')) o.visible = false; });
  }
  return cam;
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
// boards. lean tilts the torso back (+) or forward (-) about the hips.
// NOTE: in three.js a NEGATIVE x rotation swings a hanging limb toward the figure's front (+z).
export function sitOnFloor(fig, { lean = 0, legSpread = 0.06 } = {}) {
  const r = fig.userData.rig;
  r.legL.rotation.set(-Math.PI / 2 + lean, 0, legSpread);
  r.legR.rotation.set(-Math.PI / 2 + lean, 0, -legSpread);
  r.body.rotation.x = -lean;
  r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
  fig.position.y = -1.5 * fig.scale.y;
  return fig;
}

// Toy kneel (sitting back on the heels): the rigid legs fold straight back along the boards from the hips, so the
// hips sit low. lean tilts the torso forward (-) or back (+) about the hips.
export function kneel(fig, { lean = 0, legSpread = 0.05, hipY = 0.55 } = {}) {
  const r = fig.userData.rig;
  r.legL.rotation.set(Math.PI / 2 - 0.08, 0, legSpread);
  r.legR.rotation.set(Math.PI / 2 - 0.08, 0, -legSpread);
  r.body.rotation.x = -lean;
  r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
  fig.position.y = (hipY - 2) * fig.scale.y;
  return fig;
}

// ---------------------------------------------------------------- closet
// The closet's black interior box sits behind the hallway's solid right wall, so the slat gaps (and a gap left by an
// open leaf) would show off-white wall. This black card, a hair in front of the wall face and behind the leaf,
// restores pure darkness. With an open crack use a NEGATIVE closetOpen (that swings the knob edge into the hallway).
export function closetVoid(scene, { color = 0x010101 } = {}) {
  const L = LAYOUT.closet;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w - 0.02, L.h - 0.02), new THREE.MeshBasicMaterial({ color }));
  m.rotation.y = -Math.PI / 2; m.position.set(L.x - 0.004, L.h / 2 + 0.01, L.z); m.name = 'CLOSET_VOID';
  scene.add(m);
  return m;
}

// y of the centre of the gap just above slat i (0 = bottom slat, 29 = top) as built by set.js makeClosetDoor.
export function slatGapY(i) {
  const L = LAYOUT.closet, n = 30;
  const y0 = 0.45 + (i / n) * (L.h - 0.9), y1 = 0.45 + ((i + 1) / n) * (L.h - 0.9);
  return (y0 + y1) / 2;
}

// The brass glint between two slats: a small emissive brass core just behind the slats (so the slats occlude it
// naturally) plus an optional soft additive halo in front (the lens bloom). z is world z on the closet face.
export function closetGlint(scene, { y = 6.5, z = LAYOUT.closet.z + 0.2, core = 0.05, halo = 0.0, strength = 6, haloStrength = 0.7, color = 0xffc46a } = {}) {
  const g = new THREE.Group(); g.name = 'GLINT';
  const L = LAYOUT.closet;
  const c = new THREE.Mesh(new THREE.CircleGeometry(core, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), fog: false }));
  c.rotation.y = -Math.PI / 2; c.position.set(L.x - 0.012, y, z); g.add(c);
  // a slightly larger, dimmer brass rim so it reads as a lens/ring rather than a dot
  const rim = new THREE.Mesh(new THREE.RingGeometry(core * 1.05, core * 1.9, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc29a45).multiplyScalar(strength * 0.25), fog: false, side: THREE.DoubleSide }));
  rim.rotation.y = -Math.PI / 2; rim.position.set(L.x - 0.013, y, z); g.add(rim);
  if (halo > 0) {
    const tex = radialTexture();
    const h = new THREE.Mesh(new THREE.PlaneGeometry(halo, halo), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(color).multiplyScalar(haloStrength), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
    h.rotation.y = -Math.PI / 2; h.position.set(L.x - 0.03, y, z); h.renderOrder = 10; g.add(h);
  }
  scene.add(g);
  return g;
}

export function radialTexture(size = 128, falloff = 2.2) {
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

// Raise the closet leaf so there is a dark gap under it (the slot the strip slides out of). Returns the gap height.
export function closetGap(apt, lift = 0.24) {
  const leaf = apt.userData.closet.userData.leaf;
  leaf.position.y += lift;
  return lift;
}

// ---------------------------------------------------------------- props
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
// The flashlight LED on the back of the phone (a tiny hot dot; faces -z of the phone).
export function phoneLed(phone, { scale = 1, strength = 8 } = {}) {
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.05 * scale, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xf4f7ff).multiplyScalar(strength), fog: false }));
  led.position.set(0.14 * scale, 0.36 * scale, -0.037 * scale); led.rotation.y = Math.PI; phone.add(led);
  return led;
}

// The torn strip (PROP LOCK: TORN STRIP) lying flat on the boards: blank yellowed lined paper with a jagged torn edge
// along one long side. Long axis along local x; the torn edge faces local -z (rotate about y to aim it).
export function floorStrip({ w = 1.5, d = 0.4 } = {}) {
  const tex = canvasTexture(512, 128, (g, cw, ch) => {
    g.fillStyle = '#e8d9a2'; g.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(150,120,60,${0.05 + (i % 4) / 60})`; g.beginPath(); g.arc((i * 89) % cw, (i * 41) % ch, 12 + (i % 5) * 5, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(90,120,170,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 86); g.lineTo(cw, 86); g.stroke();
    g.strokeStyle = 'rgba(200,90,90,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(60, 0); g.lineTo(60, ch); g.stroke();
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, 0);
    let x = 0, i = 0; while (x <= cw) { g.lineTo(x, 12 + ((i * 53) % 19) + (i % 3 === 0 ? 8 : 0)); x += 9 + ((i * 29) % 15); i++; } g.lineTo(cw, 18); g.lineTo(cw, 0); g.closePath(); g.fill();
  });
  tex.anisotropy = 16;
  const geo = new THREE.PlaneGeometry(w, d, 24, 4);
  // a slight curl so it doesn't look like a decal: edges lift a hair
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2); p.setZ(i, 0.012 * x * x + 0.006 * Math.sin(x * 3)); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, roughness: 0.85, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.castShadow = true;
  const g = new THREE.Group(); g.add(m); g.name = 'TORN_STRIP';
  return g;
}

// set.js makeNote() cuts its torn bottom edge with destination-out while the fillStyle is still a ~6%-alpha stain
// colour, so the jagged edge barely cuts (the note reads as a whole sheet). Scene-local fix: repaint the note's map
// with the same look and a real jagged torn bottom edge.
export function fixNoteTexture(note) {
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

// One long putty-gray blocky fingertip (MONSTER PARTIAL LOCK: matte putty-gray, one joint too many). Points along
// local -x from the origin (the tip is at x = 0). Unlit by default (MeshBasic): it lives in the black gap and must
// never read as lit; `level` sets how much of it the eye can make out.
export function guestFingertip({ level = 0.18, lit = false, segs = 3 } = {}) {
  const g = new THREE.Group(); g.name = 'FINGERTIP';
  const col = new THREE.Color(C.guestSkin).multiplyScalar(level);
  const mat = lit ? matte(C.guestSkin, 0.9) : new THREE.MeshBasicMaterial({ color: col, fog: false });
  const jMat = lit ? matte(0x6f6c67, 0.9) : new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(0.6), fog: false });
  let x = 0;
  for (let i = 0; i < segs; i++) {
    const len = i === 0 ? 0.36 : 0.42;
    const s = rbox(len, 0.1, 0.1, mat, i === 0 ? 0.045 : 0.03); s.position.set(x + len / 2, 0, 0); g.add(s);
    x += len;
    const j = rbox(0.04, 0.115, 0.115, jMat, 0.02); j.position.set(x, 0, 0); g.add(j); // the joint crease
    x += 0.04;
  }
  return g;
}

// ---------------------------------------------------------------- light
// A thin vertical sliver for SpotLight.map: one soft-edged bright vertical band (moonlight through a gap at the side of
// the blinds). width/soft are fractions of the texture width.
export function sliverTexture({ width = 0.08, soft = 0.5, x = 0.5, height = 0.8, tail = 0.15, bands = 0 } = {}) {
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

// A faint volumetric flashlight cone (additive, no depth write): brightest at the source, fading along its length and
// toward its edges. Purely a look; pair it with a real SpotLight for the lighting.
export function beamCone(scene, from, to, { radius = 1.2, strength = 0.22, color = 0xdfe8ff, length = null } = {}) {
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

// A soft additive glow card (a lens-bloom sprite) that always faces the camera.
export function glowSprite(scene, pos, { size = 1, color = 0x9fc4ff, strength = 0.8, depthTest = true } = {}) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(128, 2.4), color: new THREE.Color(color).multiplyScalar(strength), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest, fog: false }));
  m.scale.set(size, size, 1); m.position.copy(pos); m.renderOrder = 6;
  scene.add(m);
  return m;
}

// A spot with shadows, aimed at a target. Returns the light (target already added).
export function softSpot(scene, { color = 0xf4f7ff, intensity = 100, distance = 30, angle = 0.4, penumbra = 0.6, decay = 1.4, pos, target, shadow = true, mapSize = 2048, bias = -0.0006, normalBias = 0.02 } = {}) {
  const s = new THREE.SpotLight(color, intensity, distance, angle, penumbra, decay);
  s.position.copy(pos); s.target.position.copy(target);
  if (shadow) { s.castShadow = true; s.shadow.mapSize.set(mapSize, mapSize); s.shadow.bias = bias; s.shadow.normalBias = normalBias; }
  scene.add(s, s.target);
  return s;
}

// ---------------------------------------------------------------- set access
export function subGroup(apt, name) { return apt.children.find((c) => c.name === name) || null; }
// The ENTRY dressing: shoe mat, four sneakers (white, white, black, black) and the jackets.
export function entryProps(apt) {
  const e = subGroup(apt, 'ENTRY');
  const boxes = e ? e.children.filter((c) => c.isMesh && c.position.y < 0.5) : [];
  const mat = boxes.find((c) => c.position.y < 0.1) || null;
  return { mat, shoes: boxes.filter((c) => c !== mat), group: e };
}
// Scene-local cheat: a darker ceiling so bounce light doesn't read as a lit band at the top of frame.
export function darkenCeiling(apt, color = 0x55524d, emissiveColor = 0x000000) {
  apt.traverse((o) => { if (o.isMesh && Math.abs(o.position.y - LAYOUT.wallH) < 1e-3 && o.geometry.type === 'PlaneGeometry') o.material = new THREE.MeshStandardMaterial({ color, roughness: 0.95, emissive: emissiveColor }); });
}
// The hallway floor (and/or living-room floor) of a makeApartment() group, as scene-local material clones.
export function floors(apt) {
  const out = [];
  for (const o of apt.children) if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.rotation.x + Math.PI / 2) < 1e-3 && o.position.y < 0.01) {
    o.material = o.material.clone(); out.push(o);
  }
  return out; // [living-room floor, hallway floor]
}
// The apartment's own meshes near a world point (direct children only).
export function findMesh(apt, x, z, tol = 0.6) {
  return apt.children.filter((o) => (o.isMesh || o.isGroup) && Math.abs(o.position.x - x) < tol && Math.abs(o.position.z - z) < tol);
}
// set.js runs the hallway's right-wall baseboard straight across the closet opening, hiding the bottom 0.4 of the
// closet door (and any gap under it). Scene-local fix: hide it and add two baseboard pieces either side of the closet.
export function fixClosetBaseboard(apt) {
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

// Open the closet for real (scene-local): hide the hallway's solid right wall and the bathroom block behind it, rebuild
// the wall around the closet opening, so set.js's own black interior box (BackSide) shows through the gap under the
// leaf and between the slats with real depth. Use INSTEAD of closetVoid when something must sit inside the dark.
export function openClosetInterior(apt) {
  const H = LAYOUT.hall, CL = LAYOUT.closet, L = LAYOUT;
  const wallBox = closetWallMesh(apt);
  if (!wallBox) return null;
  wallBox.visible = false;
  const mat = wallBox.material, t = 0.35, x = H.x1 + t / 2;
  const z0 = CL.z - CL.w / 2, z1 = CL.z + CL.w / 2;
  const add = (za, zb, ya, yb) => { const m = new THREE.Mesh(new THREE.BoxGeometry(t, yb - ya, zb - za), mat); m.position.set(x, (ya + yb) / 2, (za + zb) / 2); m.receiveShadow = m.castShadow = true; apt.add(m); return m; };
  add(H.zDoor, z0, 0, L.wallH); add(z1, H.zOpen, 0, L.wallH); add(z0, z1, CL.h, L.wallH);
  // the bathroom/closet block behind the hallway's right wall (its front face would show through the opening)
  for (const o of apt.children) if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.position.x > H.x1 + 1 && o.position.z < L.room.z0 && o.position.y > 1) o.visible = false;
  // a black floor and black side walls inside the closet, so nothing in there catches stray light
  const black = new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.DoubleSide });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, CL.w), black); fl.rotation.x = -Math.PI / 2; fl.position.set(H.x1 + 1.2, 0.0005, CL.z); apt.add(fl);
  return wallBox;
}

// The hallway's right wall (the closet wall) box.
export function closetWallMesh(apt) {
  return apt.children.find((o) => o.isMesh && o.geometry.type === 'BoxGeometry' && Math.abs(o.position.x - (LAYOUT.hall.x1 + 0.175)) < 0.01 && Math.abs(o.position.z - (LAYOUT.hall.zDoor + LAYOUT.hall.zOpen) / 2) < 0.01) || null;
}

// Debug: print screen positions (0..1, y down) of named world points for the given camera.
export function report(params, camera, W, H, pts) {
  if (!params.report) return;
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  const out = {};
  for (const [k, v] of Object.entries(pts)) { const p = v.clone().project(camera); out[k] = [+((p.x + 1) / 2).toFixed(3), +((1 - p.y) / 2).toFixed(3), +camera.position.distanceTo(v).toFixed(2), [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]]; }
  console.error('REPORT ' + JSON.stringify(out));
}

export { THREE, brass };
