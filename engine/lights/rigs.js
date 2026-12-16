// Light rigs (B6): one motivated key from a visible practical, weaker matching cheats, never a pure-black void, and
// life (flicker, phone breathing, impact flares) as pure functions of t.
//   import { REGISTRY, buildRig } from './rigs.js';
//   const rig = buildRig(name, L);   L = { scene, renderer, set, cfg, params, quality, subject(t) -> Vector3 head,
//                                          camera(t) -> Vector3, holder(kind) -> { hand(t) -> Vector3, faces } | null, wide }
//   rig = { name, exposure, key, update(t), underlight (bool: B4 decal settings for a strong underlight) }
// Each rig sets scene.background, scene.fog, scene.environment (a PMREM of a tiny emissive room) and adds its lights.
// params (every rig): intensity (x the key), key: [x, y, z] (key position override), side (-1..1: key side
// relative to the camera), fill (x the fills), flare: [t, ...] (impact flares on the key), flicker (x the flicker).
// Night numbers come from cfg.light (base, warm, phone, flashlight, cold, moon); day rigs use DEFAULTS below, which
// cfg.light.rigs.<name> can override.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { noise1 } from '../figures/motion.js';
import { canvasTexture } from '../render/materials.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mid = (v, d) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v ?? d);
const pick = (v, k = 0.5) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * k : v);
const C = (c) => new THREE.Color(Array.isArray(c) ? c[0] : c);

export const DEFAULTS = {
  'day.exterior': { sun: '#fff1dc', sunK: 2.6, sky: '#a8d4ff', ground: '#7a8a5a', hemiK: 1.1, top: '#7fb8f0', horizon: '#dcecf8', env: 0.7, exposure: 1.0, fogNear: 90, fogFar: 260 },
  'day.interior': { sun: '#ffe9c8', sunK: 3.2, hemiK: 0.75, sky: '#dfe8f2', ground: '#8a7a64', env: 0.55, exposure: 1.05, bg: '#c9d6e2' },
  'school.fluorescent': { key: '#f2f7ff', keyK: 2.2, hemiK: 1.0, sky: '#eef4f8', ground: '#a8a49a', env: 0.6, exposure: 1.0, flicker: 0.04, bg: '#d8dde0' },
  sunset: { sun: '#ff9a4a', sunK: 3.4, sky: '#8a6aa8', ground: '#5a3a3a', hemiK: 0.6, top: '#4a3a7a', horizon: '#ff9a5a', env: 0.5, exposure: 1.1, fogNear: 60, fogFar: 220 },
  neon: { a: '#ff3aa8', b: '#3ae0ff', keyK: 60, rimK: 40, hemiK: 0.14, bg: '#07040f', fog: '#120820', fogDensity: 0.018, env: 0.25, exposure: 1.2 },
  laundromat: { sky: '#ffffff', ground: '#e2ddd4', hemiK: 0.75, room: '#b8b8b4', panel: '#f6f8fb', panelK: 2.2, env: 0.55, key: '#ffffff', keyK: 0.55, exposure: 0.95, bg: '#000000' },
  'dusk.ash': { sun: '#ffbe8a', sunK: 3.4, sky: '#9fb0b6', ground: '#4a4038', hemiK: 1.25, top: '#56626d', horizon: '#d39467', low: '#93806e', fog: '#a8968a', env: 0.7, exposure: 1.18, fogNear: 30, fogFar: 210, rim: '#ffd0a0', rimK: 1.8 },
  'night.exterior': { moon: '#bcd4ff', moonK: 1.5, sky: '#4a6aa8', ground: '#1a2238', hemiK: 1.05, top: '#0b1430', mid: '#172a55', horizon: '#2c4672', stars: 900, env: 0.55, exposure: 1.12, fogNear: 110, fogFar: 380, fillK: 0.45, lampK: 40, fireK: 60, lanternK: 22, maxPracticals: 6 },
  'night.blackout': { bg: '#000000', sky: '#1c2840', ground: '#040404', hemiK: 0.2, env: 0.14, color: '#8ea4d0', keyK: 200, exposure: 1.25 },
};

let rectInit = false;
const envCache = new Map();
/** A PMREM environment from a tiny emissive room: base colour + panels [{ color, k, pos, size, look }]. */
export function roomEnv(renderer, key, base, panels) {
  if (envCache.has(key)) return envCache.get(key);
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: base, side: THREE.BackSide }));
  room.position.y = 5; s.add(room);
  for (const p of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...p.size), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.k), side: THREE.DoubleSide }));
    m.position.set(...p.pos); m.lookAt(V(...(p.look ?? [0, 3, 0]))); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  envCache.set(key, tex);
  return tex;
}
function skyTexture(top, horizon, ground = null) {
  const t = canvasTexture(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top); gr.addColorStop(0.55, horizon); gr.addColorStop(1, ground ?? horizon);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  return t;
}
function shadowSetup(light, L, size, bias) {
  const S = L.cfg.render?.shadows ?? {};
  light.castShadow = true;
  const ms = L.quality === 'draft' ? L.cfg.render?.draft?.shadowMapSize ?? 1024 : size ?? S.mapSize?.[1] ?? 2048;
  light.shadow.mapSize.set(ms, ms);
  light.shadow.bias = bias ?? mid(S.bias, -0.001);
  light.shadow.normalBias = mid(S.normalBias, 0.0125);
}
function spot(color, k, angle, penumbra, decay, distance = 0) {
  const s = new THREE.SpotLight(color, k, distance, angle, penumbra, decay);
  return s;
}
function blindsTexture(slats, open) {
  const t = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const p = h / slats;
    g.fillStyle = '#fff';
    for (let i = 0; i < slats; i++) g.fillRect(w * 0.08, i * p + p * (1 - open) / 2, w * 0.84, p * open);
  });
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// an impact flare multiplier (B6: +60% to x2.4, decaying over 0.1-0.14 s)
function flareAt(t, times, cfg) {
  if (!times?.length) return 1;
  const F = cfg.light?.flare ?? {};
  const gain = mid(F.gain, 2), decay = mid(F.decay, 0.12);
  let m = 1;
  for (const e of times) { const d = t - e; if (d >= 0 && d < decay * 6) m = Math.max(m, 1 + (gain - 1) * Math.exp(-d / decay)); }
  return m;
}
const flick = (t, depth, seed = 1) => 1 - depth * Math.max(0, Math.sin(t * 37 + seed) * Math.sin(t * 23.3 + seed * 2) * Math.sin(t * 61.7 + seed * 3)) * 2;

/** The shared night base (B6): background, FogExp2, hemisphere, the dark env room with a warm strip and a cold window. */
function nightBase(L, { warm = 1, cold = 1, envK, hemiK } = {}) {
  const B = L.cfg.light?.base ?? {};
  L.scene.background = new THREE.Color(B.background ?? '#03050b');
  const fogD = L.params.fog ?? B.fog?.default ?? 0.012;
  L.scene.fog = fogD > 0 && !L.noFog ? new THREE.FogExp2(B.fog?.color ?? '#04070f', fogD) : null;
  const H = B.hemi ?? {};
  const hemi = new THREE.HemisphereLight(C(pick(H.sky, 0.5) ?? '#24355c'), C(pick(H.ground, 0.5) ?? '#0f0906'), hemiK ?? (L.wide ? mid(H.wide, 0.58) : mid(H.intensity, 0.25)));
  L.scene.add(hemi);
  const E = B.env ?? {};
  const w = (E.warm?.gain ?? 5) * Math.min(pick(E.warm?.scale, 0.6) ?? 1, 1.6) * warm, c = mid(E.cold?.gain, 1.35) * cold;
  L.scene.environment = roomEnv(L.renderer, `night|${w.toFixed(2)}|${c.toFixed(2)}`, E.room ?? '#060a14', [
    { color: E.warm?.color ?? '#ff8a2a', k: w, pos: [-9.9, 1.0, 0], size: [8, 1.2], look: [0, 1, 0] },
    { color: E.cold?.color ?? '#7090d0', k: c, pos: [9.9, 6.5, 0], size: [4, 3.5], look: [0, 6.5, 0] },
  ]);
  L.scene.environmentIntensity = envK ?? mid(E.intensity, 0.2);
  return hemi;
}
/** The cold cheats (B6): a night fill RectAreaLight from the camera side and a cold rim on the subject's hair and shoulders. */
function coldCheats(L, { fillK = 1, rimK = 1 } = {}) {
  if (!rectInit) { RectAreaLightUniformsLib.init(); rectInit = true; }
  const Cc = L.cfg.light?.cold ?? {};
  const fill = new THREE.RectAreaLight(C(Cc.fill?.color ?? '#5a6c9e'), mid(Cc.fill?.intensity, 2.1) * fillK * (L.params.fill ?? 1), 6, 6);
  const rim = new THREE.SpotLight(C(Cc.rim?.color ?? '#8aa8e8'), mid(Cc.rim?.intensity, 16) * rimK * (L.params.fill ?? 1), 0, 0.5, 0.8, 2);
  L.scene.add(fill, rim, rim.target);
  return {
    fill, rim,
    update(t) {
      const head = L.subject(t), cam = L.camera(t);
      const side = V().subVectors(cam, head).setY(0).normalize();
      const across = V(side.z, 0, -side.x);
      fill.position.copy(head).addScaledVector(side, 7).addScaledVector(across, -3).add(V(0, 1.2, 0)); fill.lookAt(head);
      rim.position.copy(head).addScaledVector(side, -6).addScaledVector(across, 3).add(V(0, 3.5, 0)); rim.target.position.copy(head);
    },
  };
}
// the warm practical spot (B6)
function warmSpot(L, k = 1) {
  const W = L.cfg.light?.warm?.spot ?? {};
  const s = spot(C(W.color ?? '#ff8a2a'), (W.intensity ?? 45) * k * (L.params.intensity ?? 1), Math.PI / (W.angleDiv ?? 2.4), W.penumbra ?? 0.95, W.decay ?? 2);
  shadowSetup(s, L, L.cfg.render?.shadows?.keyMapSize);
  L.scene.add(s, s.target);
  return s;
}
function findPractical(L, kinds) {
  for (const k of kinds) { const p = (L.set?.practicals ?? []).find((x) => x.kind === k && x.on !== false); if (p) return p; }
  return null;
}
// dust motes (B6): additive points, bright only inside the key's cone (a pure function of t)
function dust(L, key, n, area) {
  const geo = new THREE.BufferGeometry();
  const rnd = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  const base = new Float32Array(n * 3), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { base[i * 3] = (rnd(i, 1) - 0.5) * area; base[i * 3 + 1] = rnd(i, 2) * 8 + 0.5; base[i * 3 + 2] = (rnd(i, 3) - 0.5) * area; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.05, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; L.scene.add(pts);
  const kc = key.color.clone();
  return (t, centre) => {
    const dir = V().subVectors(key.target.position, key.position).normalize();
    for (let i = 0; i < n; i++) {
      const x = centre.x + base[i * 3] + 0.3 * Math.sin(t * 0.21 + i), y = base[i * 3 + 1] + 0.25 * Math.sin(t * 0.17 + i * 1.7), z = centre.z + base[i * 3 + 2] + 0.3 * Math.cos(t * 0.19 + i * 0.7);
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const to = V(x, y, z).sub(key.position); const cos = to.normalize().dot(dir);
      const lit = THREE.MathUtils.smoothstep(cos, Math.cos(key.angle ?? 0.6), Math.cos((key.angle ?? 0.6) * 0.5)) * 0.85 + 0.06;
      col[i * 3] = kc.r * lit; col[i * 3 + 1] = kc.g * lit; col[i * 3 + 2] = kc.b * lit;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
}

// ---- the rigs ---------------------------------------------------------------------------------------------------
export const REGISTRY = {
  'night.practical'(L) {
    nightBase(L);
    const key = warmSpot(L);
    const prac = findPractical(L, ['lamp', 'strip', 'spill', 'streetlight', 'ceiling', 'screen', 'windows']);
    const cold = coldCheats(L);
    const depth = mid(L.cfg.light?.flicker, 0.025) * (L.params.flicker ?? 1);
    const k0 = key.intensity;
    const motes = dust(L, key, Math.round(mid(L.cfg.light?.dustMotes?.normal, 50)), 16);
    const mats = prac?.mats ?? [], m0 = mats.map((m) => m.emissiveIntensity);
    return {
      key, exposure: L.cfg.render?.exposure?.default ?? 1.25,
      update(t) {
        const head = L.subject(t);
        const from = L.params.key ? V(...L.params.key) : prac ? V(...prac.pos) : head.clone().add(V(6 * (L.params.side ?? -1), 3, -4));
        key.position.copy(from); key.target.position.copy(head).add(V(0, -1.2, 0));
        const f = flick(t, depth) * flareAt(t, L.params.flare, L.cfg);
        key.intensity = k0 * f; mats.forEach((m, i) => (m.emissiveIntensity = m0[i] * f));
        cold.update(t); motes(t, head);
      },
    };
  },
  'night.phone'(L) {
    if (!rectInit) { RectAreaLightUniformsLib.init(); rectInit = true; }
    nightBase(L, { warm: 0.3 });
    const P = L.cfg.light?.phone ?? {};
    const faceKey = spot(C(pick(P.faceKey?.color, 0.5) ?? '#a8cbff'), mid(P.faceKey?.intensity, 24) * (L.params.intensity ?? 1), 0.7, 0.8, 2);
    shadowSetup(faceKey, L, L.cfg.render?.shadows?.mapSize?.[0]);
    const rect = new THREE.RectAreaLight(C(P.rect?.color ?? '#9fc4ff'), mid(P.rect?.intensity, 4.5), 0.44, 0.86);
    const pt = new THREE.PointLight(C(P.rect?.color ?? '#9fc4ff'), mid(P.point, 1.8), 6, 2);
    L.scene.add(faceKey, faceKey.target, rect, pt);
    const cold = coldCheats(L, { fillK: 0.6 });
    const B = L.cfg.light?.phoneBreath ?? {}, depth = mid(B.depth, 0.042), period = mid(B.period, 1.45);
    const k0 = faceKey.intensity, r0 = rect.intensity;
    const holder = L.holder?.('phone');
    return {
      key: faceKey, exposure: L.cfg.render?.exposure?.default ?? 1.25, underlight: true,
      update(t) {
        const head = L.subject(t);
        const phone = holder ? holder.hand(t) : head.clone().add(V(0, -1.4, 0)).addScaledVector(V().subVectors(L.camera(t), head).setY(0).normalize(), 1.1);
        const b = (1 + depth * Math.sin((2 * Math.PI * t) / period)) * flareAt(t, L.params.flare, L.cfg);
        faceKey.position.copy(phone).add(V(0, -0.1, 0)); faceKey.target.position.copy(holder ? holder.head(t) : head);
        rect.position.copy(phone); rect.lookAt(holder ? holder.head(t) : head);
        pt.position.copy(phone).add(V(0, 0.2, 0.2));
        faceKey.intensity = k0 * b; rect.intensity = r0 * b;
        if (holder?.screen) holder.screen.forEach((m) => (m.emissiveIntensity = pick(P.screenK, 0.6) * b));
        cold.update(t);
      },
    };
  },
  'night.flashlight'(L) {
    nightBase(L, { warm: 0.2 });
    const F = L.cfg.light?.flashlight ?? {};
    const key = spot(C(F.color ?? '#f4f7ff'), pick(F.intensity, 0.3) * (L.params.intensity ?? 1), mid(F.angle, 0.4), mid(F.penumbra, 0.7), mid(F.decay, 1.45));
    shadowSetup(key, L, F.mapSize ?? 2048);
    L.scene.add(key, key.target);
    const cold = coldCheats(L);
    const holder = L.holder?.('flashlight');
    const k0 = key.intensity;
    const motes = dust(L, key, Math.round(mid(L.cfg.light?.dustMotes?.beam, 100)), 14);
    return {
      key, exposure: L.cfg.render?.exposure?.default ?? 1.25,
      update(t) {
        const head = L.subject(t), cam = L.camera(t);
        const from = L.params.key ? V(...L.params.key) : holder ? holder.hand(t) : cam.clone().lerp(head, 0.25).add(V(1.2 * (L.params.side ?? 1), 0.6, 0));
        key.position.copy(from);
        key.target.position.copy(holder?.aim ? holder.aim(t) : head.clone().add(V(0, -0.8, 0)));
        key.intensity = k0 * (1 + 0.015 * noise1(t, 4, 7)) * flareAt(t, L.params.flare, L.cfg);
        cold.update(t); motes(t, head);
      },
    };
  },
  'night.moon'(L) {
    nightBase(L, { warm: 0.15, cold: 1.2 });
    const M = L.cfg.light?.moon ?? {};
    const key = spot(C(M.color ?? '#a9c6ff'), pick(M.typical, 0.5) * (L.params.intensity ?? 1), 0.32, 0.5, 2);
    shadowSetup(key, L, L.cfg.render?.shadows?.keyMapSize);
    key.map = blindsTexture(Math.round(mid(M.slats, 8.5)), L.params.open ?? mid(M.open, 0.5));
    L.scene.add(key, key.target);
    const win = findPractical(L, ['window']);
    const cold = coldCheats(L, { fillK: 1.2 });
    return {
      key, exposure: L.cfg.render?.exposure?.default ?? 1.25,
      update(t) {
        const head = L.subject(t);
        let from;
        if (L.params.key) from = V(...L.params.key);
        else if (win) from = V(...win.pos).addScaledVector(V(...win.normal), 0.8).add(V(0, 1.2, 0)); // just inside the glass: the slats are the gobo
        else from = head.clone().add(V(-10 * (L.params.side ?? 1), 14, -6));
        key.position.copy(from); key.target.position.copy(head).add(V(0, -0.8, 0));
        cold.update(t);
      },
    };
  },
  'day.exterior'(L) {
    const D = { ...DEFAULTS['day.exterior'], ...(L.cfg.light?.rigs?.['day.exterior'] ?? {}) };
    L.scene.background = skyTexture(D.top, D.horizon);
    L.scene.fog = L.noFog ? null : new THREE.Fog(D.horizon, D.fogNear, D.fogFar);
    L.scene.add(new THREE.HemisphereLight(D.sky, D.ground, D.hemiK));
    L.scene.environment = roomEnv(L.renderer, 'day.ext', D.horizon, [{ color: D.top, k: 1.2, pos: [0, 9.9, 0], size: [20, 20], look: [0, 0, 0] }, { color: '#fff4e0', k: 4, pos: [-8, 8, 6], size: [3, 3] }]);
    L.scene.environmentIntensity = D.env;
    const sun = new THREE.DirectionalLight(D.sun, D.sunK * (L.params.intensity ?? 1));
    shadowSetup(sun, L, L.cfg.render?.shadows?.keyMapSize, -0.0005);
    const SR = L.params.shadow ?? 22; // params.shadow: half-size of the sun's shadow area round the subject (wide shots with background life: 40-60)
    const sc = sun.shadow.camera; sc.left = sc.bottom = -SR; sc.right = sc.top = SR; sc.near = 1; sc.far = 120 + 2 * Math.max(0, SR - 22);
    L.scene.add(sun, sun.target);
    return {
      key: sun, exposure: D.exposure,
      update(t) {
        const head = L.subject(t);
        const off = L.params.key ? V(...L.params.key) : V(-22 * (L.params.side ?? 1), 40, 26);
        sun.position.copy(head).add(off); sun.target.position.copy(head);
      },
    };
  },
  'day.interior'(L) {
    const D = { ...DEFAULTS['day.interior'], ...(L.cfg.light?.rigs?.['day.interior'] ?? {}) };
    L.scene.background = new THREE.Color(D.bg);
    L.scene.fog = null;
    L.scene.add(new THREE.HemisphereLight(D.sky, D.ground, D.hemiK * (L.params.fill ?? 1)));
    L.scene.environment = roomEnv(L.renderer, 'day.int', '#a8a092', [{ color: '#fff6e8', k: 3, pos: [9.9, 5, 0], size: [5, 4] }, { color: '#f0ece4', k: 1.2, pos: [0, 9.9, 0], size: [12, 12], look: [0, 0, 0] }]);
    L.scene.environmentIntensity = D.env;
    const win = findPractical(L, ['window']);
    const sun = new THREE.DirectionalLight(D.sun, D.sunK * (L.params.intensity ?? 1));
    shadowSetup(sun, L, L.cfg.render?.shadows?.keyMapSize, -0.0005);
    const sc = sun.shadow.camera; sc.left = sc.bottom = -18; sc.right = sc.top = 18; sc.near = 1; sc.far = 80;
    L.scene.add(sun, sun.target);
    const cold = { update() {} };
    return {
      key: sun, exposure: D.exposure,
      update(t) {
        const head = L.subject(t);
        let dir;
        if (L.params.key) dir = V(...L.params.key).sub(head);
        else if (win) dir = V(...win.pos).sub(head).normalize().add(V(0, 0.9, 0)).multiplyScalar(30);
        else dir = V(14 * (L.params.side ?? 1), 22, 12);
        sun.position.copy(head).add(dir.normalize().multiplyScalar(30)); sun.target.position.copy(head);
        cold.update(t);
      },
    };
  },
  'school.fluorescent'(L) {
    const D = { ...DEFAULTS['school.fluorescent'], ...(L.cfg.light?.rigs?.['school.fluorescent'] ?? {}) };
    L.scene.background = new THREE.Color(D.bg); L.scene.fog = null;
    L.scene.add(new THREE.HemisphereLight(D.sky, D.ground, D.hemiK * (L.params.fill ?? 1)));
    L.scene.environment = roomEnv(L.renderer, 'fluo', '#b8bcb8', [0, 1, 2].map((i) => ({ color: '#f2f7ff', k: 5, pos: [(i - 1) * 6, 9.9, 0], size: [1.2, 10], look: [(i - 1) * 6, 0, 0] })));
    L.scene.environmentIntensity = D.env;
    const key = new THREE.DirectionalLight(D.key, D.keyK * (L.params.intensity ?? 1));
    shadowSetup(key, L, L.cfg.render?.shadows?.mapSize?.[1], -0.0006);
    const sc = key.shadow.camera; sc.left = sc.bottom = -20; sc.right = sc.top = 20; sc.near = 1; sc.far = 80;
    L.scene.add(key, key.target);
    const tubes = (L.set?.practicals ?? []).filter((p) => p.kind === 'tube').flatMap((p) => p.mats ?? []);
    const m0 = tubes.map((m) => m.emissiveIntensity), k0 = key.intensity;
    return {
      key, exposure: D.exposure,
      update(t) {
        const head = L.subject(t);
        key.position.copy(head).add(L.params.key ? V(...L.params.key) : V(3 * (L.params.side ?? 1), 20, 8)); key.target.position.copy(head);
        const f = flick(t, D.flicker * (L.params.flicker ?? 1) * 0.5, 3);
        key.intensity = k0 * (1 - (1 - f) * 0.3);
        if (tubes.length) tubes[tubes.length - 1].emissiveIntensity = m0[m0.length - 1] * f; // one tube buzzes
      },
    };
  },
  // dusk.ash (dystopian exteriors): a low amber sun through thick dust haze, a cool grey-teal sky fill so faces stay
  // readable, a warm rim from behind, and fog the colour of the horizon so far ruins melt into the haze.
  // params: intensity (x the sun), side (-1..1: which side the sun rakes from), haze (x the fog density), fill, key.
  'dusk.ash'(L) {
    const D = { ...DEFAULTS['dusk.ash'], ...(L.cfg.light?.rigs?.['dusk.ash'] ?? {}) };
    L.scene.background = skyTexture(D.top, D.horizon, D.low);
    const hz = L.params.haze ?? 1;
    L.scene.fog = L.noFog ? null : new THREE.Fog(D.fog, D.fogNear / hz, D.fogFar / hz);
    L.scene.add(new THREE.HemisphereLight(D.sky, D.ground, D.hemiK * (L.params.fill ?? 1)));
    L.scene.environment = roomEnv(L.renderer, 'dusk.ash', '#3a3430', [{ color: D.horizon, k: 2.4, pos: [-9.9, 2.5, 0], size: [8, 3], look: [0, 2.5, 0] }, { color: D.top, k: 0.9, pos: [0, 9.9, 0], size: [16, 16], look: [0, 0, 0] }]);
    L.scene.environmentIntensity = D.env;
    const sun = new THREE.DirectionalLight(D.sun, D.sunK * (L.params.intensity ?? 1));
    shadowSetup(sun, L, L.cfg.render?.shadows?.keyMapSize, -0.0005);
    const sc = sun.shadow.camera; sc.left = sc.bottom = -22; sc.right = sc.top = 22; sc.near = 1; sc.far = 140;
    const rim = new THREE.DirectionalLight(D.rim, D.rimK);
    L.scene.add(sun, sun.target, rim, rim.target);
    return {
      key: sun, exposure: D.exposure,
      update(t) {
        const head = L.subject(t), cam = L.camera(t);
        const flat = V().subVectors(cam, head).setY(0).normalize();
        const toKey = flat.clone().applyAxisAngle(V(0, 1, 0), 1.05 * (L.params.side ?? 1)); // about 60 degrees off the lens, low
        sun.position.copy(head).add(L.params.key ? V(...L.params.key) : toKey.multiplyScalar(40).add(V(0, 9, 0))); sun.target.position.copy(head);
        rim.position.copy(head).add(flat.clone().multiplyScalar(-30).add(V(-8 * (L.params.side ?? 1), 10, 0))); rim.target.position.copy(head);
      },
    };
  },
  sunset(L) {
    const D = { ...DEFAULTS.sunset, ...(L.cfg.light?.rigs?.sunset ?? {}) };
    L.scene.background = skyTexture(D.top, D.horizon, '#ffc08a');
    L.scene.fog = L.noFog ? null : new THREE.Fog(D.horizon, D.fogNear, D.fogFar);
    L.scene.add(new THREE.HemisphereLight(D.sky, D.ground, D.hemiK * (L.params.fill ?? 1)));
    L.scene.environment = roomEnv(L.renderer, 'sunset', '#3a2a4a', [{ color: D.horizon, k: 3, pos: [-9.9, 2.5, 0], size: [6, 3], look: [0, 2.5, 0] }, { color: D.top, k: 1, pos: [0, 9.9, 0], size: [16, 16], look: [0, 0, 0] }]);
    L.scene.environmentIntensity = D.env;
    const sun = new THREE.DirectionalLight(D.sun, D.sunK * (L.params.intensity ?? 1));
    shadowSetup(sun, L, L.cfg.render?.shadows?.keyMapSize, -0.0005);
    const SR = L.params.shadow ?? 22; // params.shadow: as day.exterior
    const sc = sun.shadow.camera; sc.left = sc.bottom = -SR; sc.right = sc.top = SR; sc.near = 1; sc.far = 140 + 2 * Math.max(0, SR - 22);
    L.scene.add(sun, sun.target);
    return {
      key: sun, exposure: D.exposure,
      update(t) {
        const head = L.subject(t), cam = L.camera(t);
        // a low golden sun raking across the subject from the side (about 70 degrees off the lens axis)
        const toCam = V().subVectors(cam, head).setY(0).normalize().applyAxisAngle(V(0, 1, 0), 1.2 * (L.params.side ?? 1));
        const off = L.params.key ? V(...L.params.key) : toCam.multiplyScalar(40).add(V(0, 11, 0));
        sun.position.copy(head).add(off); sun.target.position.copy(head);
      },
    };
  },
  neon(L) {
    const D = { ...DEFAULTS.neon, ...(L.cfg.light?.rigs?.neon ?? {}) };
    L.scene.background = new THREE.Color(D.bg);
    L.scene.fog = L.noFog ? null : new THREE.FogExp2(D.fog, D.fogDensity);
    L.scene.add(new THREE.HemisphereLight('#3a2a6a', '#100818', D.hemiK));
    L.scene.environment = roomEnv(L.renderer, 'neon', '#06040c', [{ color: D.a, k: 4, pos: [-9.9, 4, 0], size: [0.6, 6], look: [0, 4, 0] }, { color: D.b, k: 4, pos: [9.9, 4, 0], size: [0.6, 6], look: [0, 4, 0] }]);
    L.scene.environmentIntensity = D.env;
    const key = spot(D.a, D.keyK * (L.params.intensity ?? 1), 0.75, 0.8, 2), rim = spot(D.b, D.rimK, 0.6, 0.8, 2);
    shadowSetup(key, L, L.cfg.render?.shadows?.mapSize?.[1]);
    L.scene.add(key, key.target, rim, rim.target);
    // the visible sources: two blank glowing tubes (no text), standing where the key and rim come from
    const tube = (c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5, 12), new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: 3 })); L.scene.add(m); return m; };
    const ta = tube(D.a), tb = tube(D.b);
    const k0 = key.intensity;
    return {
      key, exposure: D.exposure,
      update(t) {
        const head = L.subject(t), cam = L.camera(t);
        const side = V().subVectors(cam, head).setY(0).normalize(), across = V(side.z, 0, -side.x);
        const s = L.params.side ?? -1;
        key.position.copy(head).addScaledVector(across, 6 * s).addScaledVector(side, 2.5).add(V(0, 0.5, 0)); key.target.position.copy(head);
        rim.position.copy(head).addScaledVector(across, -5 * s).addScaledVector(side, -5).add(V(0, 1.5, 0)); rim.target.position.copy(head);
        ta.position.copy(key.position).addScaledVector(across, 1.5 * s).add(V(0, 0.5, 0)); tb.position.copy(rim.position).add(V(0, 0.5, 0));
        key.intensity = k0 * flick(t, 0.02, 5) * flareAt(t, L.params.flare, L.cfg);
      },
    };
  },
  // A bright, flat, near-shadowless room under a ceiling of glowing panels (the laundromat: "never dark"): a white
  // hemisphere (the ceiling above, the floor's bounce below), a PMREM of the panels that the glossy plastic mirrors, and
  // one soft top light for modelling that casts no shadow (params.shadows: true gives it a faint one). The set's 'panel'
  // practicals follow flicker / flare. params: intensity, fill, side, key, flicker, flare, shadows, off (true: the lights
  // are out: this is night.blackout; give the set lights: false too).
  laundromat(L) {
    if (L.params.off) return REGISTRY['night.blackout'](L);
    const D = { ...DEFAULTS.laundromat, ...(L.cfg.light?.rigs?.laundromat ?? {}) };
    L.scene.background = new THREE.Color(D.bg);
    L.scene.fog = null;
    L.scene.add(new THREE.HemisphereLight(D.sky, D.ground, D.hemiK * (L.params.fill ?? 1)));
    L.scene.environment = roomEnv(L.renderer, 'laundromat', D.room, [
      { color: D.panel, k: D.panelK, pos: [0, 9.9, 0], size: [18, 18], look: [0, 0, 0] },
      { color: '#ffffff', k: 1.1, pos: [9.9, 5, 0], size: [10, 6] }, { color: '#ffffff', k: 1.1, pos: [-9.9, 5, 0], size: [10, 6] },
    ]);
    L.scene.environmentIntensity = D.env * (L.params.fill ?? 1);
    const key = new THREE.DirectionalLight(D.key, D.keyK * (L.params.intensity ?? 1));
    if (L.params.shadows) { shadowSetup(key, L, L.cfg.render?.shadows?.keyMapSize, -0.0006); const sc = key.shadow.camera; sc.left = sc.bottom = -16; sc.right = sc.top = 16; sc.near = 1; sc.far = 60; }
    L.scene.add(key, key.target);
    const mats = (L.set?.practicals ?? []).filter((p) => p.kind === 'panel' && p.on !== false).flatMap((p) => p.mats ?? []), m0 = mats.map((m) => m.emissiveIntensity);
    const k0 = key.intensity, depth = 0.02 * (L.params.flicker ?? 0);
    return {
      key, exposure: D.exposure,
      update(t) {
        const head = L.subject(t);
        key.position.copy(head).add(L.params.key ? V(...L.params.key) : V(3 * (L.params.side ?? 0.3), 22, 6)); key.target.position.copy(head);
        const f = flick(t, depth, 4) * flareAt(t, L.params.flare, L.cfg);
        key.intensity = k0 * f; mats.forEach((m, i) => (m.emissiveIntensity = m0[i] * f));
      },
    };
  },
  // night.exterior (sci-fi-short: the storybook night outdoors): a deep-blue star sky that turns with the camera, cool
  // moonlight as the key (soft shadows), a blue hemisphere fill strong enough that faces read on a phone, fog the
  // colour of the horizon, and warm point lights at the set's lit practicals (lantern posts, fires) and at any carried
  // light (a prop with userData.light, e.g. handLantern; it dims with the prop's lit pose). Sky moons are props
  // (skyMoon). params: intensity (x the moon), key: [x, y, z] (where the moonlight comes from, relative to the
  // subject; default high, behind-left), side (-1..1), fill (x the fills), warm (x the practical lights), stars (count),
  // haze (x the fog density), flare: [t, ...].
  'night.exterior'(L) {
    const D = { ...DEFAULTS['night.exterior'], ...(L.cfg.light?.rigs?.['night.exterior'] ?? {}) };
    const nStars = L.params.stars ?? D.stars, fogC = D.fog ?? D.horizon;
    const sky = canvasTexture(2048, 1024, (g, w, h) => { // equirectangular: row 0 is straight up, h/2 the horizon
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, D.top); gr.addColorStop(0.36, D.mid ?? D.top); gr.addColorStop(0.5, D.horizon); gr.addColorStop(1, D.ground);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      let s = 12345; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < nStars; i++) {
        const y = Math.acos(1 - r() * 0.92) / Math.PI * h; // uniform over the upper sky, thinning to the horizon
        if (y > h * 0.47) continue;
        const x = r() * w, big = r() < 0.06, a = (0.35 + r() * 0.65) * Math.min(1, (h * 0.5 - y) / (h * 0.12));
        g.fillStyle = `rgba(${r() < 0.2 ? '255,236,200' : '230,240,255'},${a.toFixed(3)})`;
        const sz = big ? 2.6 : 1.2 + r() * 0.8; g.fillRect(x, y, sz, sz * (y < h * 0.15 ? 0.5 : 1));
      }
    });
    sky.mapping = THREE.EquirectangularReflectionMapping;
    L.scene.background = sky;
    const hz = L.params.haze ?? 1;
    L.scene.fog = L.noFog ? null : new THREE.Fog(fogC, D.fogNear / hz, D.fogFar / hz);
    L.scene.add(new THREE.HemisphereLight(D.sky, D.ground, D.hemiK * (L.params.fill ?? 1)));
    L.scene.environment = roomEnv(L.renderer, 'night.ext', '#0a1226', [{ color: D.sky, k: 1.0, pos: [0, 9.9, 0], size: [20, 20], look: [0, 0, 0] }, { color: D.moon, k: 3, pos: [-8, 8, -6], size: [3, 3] }, { color: '#ffb060', k: 0.8, pos: [8, 1.5, 6], size: [4, 1.5] }]);
    L.scene.environmentIntensity = D.env;
    const moon = new THREE.DirectionalLight(D.moon, D.moonK * (L.params.intensity ?? 1));
    shadowSetup(moon, L, L.cfg.render?.shadows?.keyMapSize, -0.0006);
    const sc = moon.shadow.camera; sc.left = sc.bottom = -24; sc.right = sc.top = 24; sc.near = 1; sc.far = 140;
    const fill = new THREE.DirectionalLight(D.sky, (D.fillK ?? 0.45) * (L.params.fill ?? 1)); // the cool camera-side cheat
    L.scene.add(moon, moon.target, fill, fill.target);
    // warm pools: the set's lit practicals (nearest the middle first) and carried lights
    const warmK = L.params.warm ?? 1, maxPrac = D.maxPracticals ?? 6;
    const pracs = (L.set?.practicals ?? []).filter((p) => p.on !== false && ['lamp', 'fire', 'streetlight'].includes(p.kind))
      .sort((a, b) => Math.hypot(a.pos[0], a.pos[2]) - Math.hypot(b.pos[0], b.pos[2])).slice(0, maxPrac);
    for (const p of pracs) { const pl = new THREE.PointLight(p.color ?? '#ffc070', (p.kind === 'fire' ? D.fireK ?? 60 : D.lampK ?? 40) * warmK, 26, 2); pl.position.set(...p.pos); L.scene.add(pl); }
    const carried = [];
    for (const o of L.scene.children) {
      if (o === L.set?.group) continue;
      o.traverse((n) => { if (n.userData.light && n.userData.lightColor) { const pl = new THREE.PointLight(n.userData.lightColor, (D.lanternK ?? 22) * warmK, 18, 2); L.scene.add(pl); carried.push({ n, pl, k: pl.intensity }); } });
    }
    const flares = L.params.flare;
    return {
      key: moon, exposure: D.exposure,
      update(t) {
        const head = L.subject(t), cam = L.camera(t);
        const off = L.params.key ? V(...L.params.key) : V(-26 * (L.params.side ?? 1), 46, -30);
        moon.position.copy(head).add(off); moon.target.position.copy(head);
        moon.intensity = D.moonK * (L.params.intensity ?? 1) * flareAt(t, flares, L.cfg);
        fill.position.copy(cam).add(V(0, 6, 0)); fill.target.position.copy(head);
        for (const c of carried) { c.n.updateWorldMatrix(true, false); c.pl.position.copy(c.n.localToWorld(V(...c.n.userData.light))); c.pl.intensity = c.k * (c.n.userData.lit ?? 1) * (c.n.visible ? 1 : 0); }
      },
    };
  },
  // Lights out (any set): no practical on. The one source is a faint cold glow from outside through the set's glass (a
  // soft spot outside its first 'window' practical, aimed in and down, so the frames throw soft shadows on the floor),
  // plus a very faint sourceless fill so shapes still read on a phone (B6). Give the set lights: false. params:
  // intensity (x the glow), fill (x the fill), glow: [x, y, z] (where the glow comes from), at: [x, y, z] (where it
  // lands), color.
  'night.blackout'(L) {
    const D = { ...DEFAULTS['night.blackout'], ...(L.cfg.light?.rigs?.['night.blackout'] ?? {}) };
    L.scene.background = new THREE.Color(D.bg);
    L.scene.fog = null;
    L.scene.add(new THREE.HemisphereLight(D.sky, D.ground, D.hemiK * (L.params.fill ?? 1)));
    L.scene.environment = roomEnv(L.renderer, 'blackout', '#000000', [{ color: D.color, k: 1.0, pos: [0, 3, -9.9], size: [8, 6], look: [0, 3, 0] }]);
    L.scene.environmentIntensity = D.env * (L.params.fill ?? 1);
    const win = findPractical(L, ['window']);
    const key = spot(C(L.params.color ?? D.color), D.keyK * (L.params.intensity ?? 1), 0.8, 0.95, 2);
    shadowSetup(key, L, L.cfg.render?.shadows?.keyMapSize);
    L.scene.add(key, key.target);
    return {
      key, exposure: D.exposure, night: true,
      update(t) {
        const head = L.subject(t);
        const n = win ? V(...win.normal) : null;
        const from = L.params.glow ? V(...L.params.glow) : win ? V(...win.pos).addScaledVector(n, -7).add(V(0, 3, 0)) : head.clone().add(V(-8, 6, -8));
        const to = L.params.at ? V(...L.params.at) : win ? V(...win.pos).addScaledVector(n, 6).setY(0) : head.clone().setY(0);
        key.position.copy(from); key.target.position.copy(to);
      },
    };
  },
};
export const NAMES = Object.keys(REGISTRY);

export function buildRig(name, L) {
  const make = REGISTRY[name];
  if (!make) throw new Error(`unknown light rig "${name}" (known: ${NAMES.join(' ')})`);
  const r = make(L);
  r.name = name;
  if (L.params.exposure) r.exposure = L.params.exposure;
  return r;
}
