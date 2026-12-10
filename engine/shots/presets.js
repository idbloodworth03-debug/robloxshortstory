// Camera presets (C1/C2): each one is a pure function of t that places the camera for one shot.
//   import { REGISTRY, makeCamera, dofFor } from './presets.js';
//   const cam = makeCamera(spec, C);   spec = { preset, on, with, over, target, params }
//   cam(t) -> { pos: Vector3, look: Vector3, up: Vector3, fov, roll, focus: Vector3, freezeAt? }
// C (built by the runtime): { cfg, aspect (w/h), dur, cast: [keys], subject(key, t) -> { head, ground, yaw, scale } | null,
//   point(target, t) -> Vector3 | null (a cast key, '<key>.hands', 'prop:<id>', an anchor name or [x, y, z]),
//   facesCamera(key) -> bool }
// params (every preset): side (-1..1, swings the camera round the subject; + = to the viewer's right, 60 deg per unit),
//   distance | dist (x the framing distance), height (units added to the camera height), push (share of the distance
//   travelled toward the subject over the shot, eased; C1 0.06-0.15), handheld (x cfg.camera.handheld; C1: tense
//   shots only), dutch (roll in degrees; C1 says never roll in horror, other niches may), lens (vertical fov in
//   degrees; the framing distance follows so the subject keeps its size), track (0..1: how much the aim follows the
//   subject as it moves; 1 for follow / walk-with / orbit), az (absolute azimuth in degrees, 0 = camera on +z),
//   pos / look ([x, y, z] absolute overrides), screenY (where the head sits: share of the frame height above centre).
// The DOF focus is the subject's head on every frame (dofFor picks the B2 aperture class for the preset).
import * as THREE from 'three';
import { noise1, EASE } from '../figures/motion.js';

const D2R = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mid = (v, d) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v ?? d);
const yawVec = (yaw) => V(Math.sin(yaw), 0, Math.cos(yaw));
const dist = (H, fov) => H / (2 * Math.tan((fov * D2R) / 2));

// framing: H = frame height (units) at the subject for a standard figure (9:16: the frame is H x 0.56 H, so a figure's
// 2-unit torso fills an MCU's width, as in the series), k = head offset above the frame centre
// (share of H), fov = the cfg.camera.fov key, aperture = the B2 DOF class
export const FRAMING = {
  xcu: { H: 1.3, k: 0.02, fov: 'xcu', aperture: 'close' },
  cu: { H: 2.4, k: 0.1, fov: 'cu', aperture: 'close' },
  mcu: { H: 3.6, k: 0.17, fov: 'mcu', aperture: 'close' },
  medium: { H: 6.0, k: 0.22, fov: 'medium', aperture: 'wide' },
  'two-shot': { H: 6.0, k: 0.22, fov: 'medium', aperture: 'wide' },
  ots: { H: 3.6, k: 0.15, fov: 'mcu', aperture: 'close' },
  wide: { H: 15, k: 0.12, fov: 'wide', aperture: 'wide' },
  insert: { H: 1.6, k: 0, fov: 'insert', aperture: 'macro' },
  'low-pov': { H: 7, k: 0.12, fov: 'lowPov', aperture: 'wide' },
  overhead: { H: 9, k: 0, fov: 'overhead', aperture: 'wide' },
  follow: { H: 6.0, k: 0.22, fov: 'medium', aperture: 'wide' },
  'walk-with': { H: 4.4, k: 0.18, fov: 'mcu', aperture: 'close' },
  orbit: { H: 6.0, k: 0.22, fov: 'medium', aperture: 'wide' },
  freeze: { H: 3.6, k: 0.17, fov: 'mcu', aperture: 'close' },
};
const FOV_DEFAULT = { overhead: 40 };

function base(spec, C, name) {
  const P = spec.params ?? {}, F = FRAMING[name], cfg = C.cfg;
  const fov = P.lens ?? cfg.camera?.fov?.[F.fov] ?? FOV_DEFAULT[F.fov] ?? 44;
  const on = spec.on ?? C.cast[0];
  return { P, F, fov, on, scaleD: P.distance ?? P.dist ?? 1, pitch: mid(cfg.camera?.pitchDeg, 2.5) * D2R, track: P.track };
}
// the subject at t (falls back to the origin so a shot with no cast still frames something)
function subj(C, key, t) {
  return C.subject(key, t) ?? { head: V(0, 4.9, 0), ground: V(0, 0, 0), yaw: 0, scale: 1 };
}
// the azimuth the camera looks from: the subject's front at t = 0 (or +z when it faces the camera), turned by side
function azimuth(C, key, P, t0 = 0) {
  if (P.az !== undefined) return P.az * D2R;
  const s = C.subject(key, t0);
  const front = !s || C.facesCamera(key) ? 0 : s.yaw;
  return front + (P.side ?? 0) * 60 * D2R;
}
// a smoothed yaw (circular mean of recent samples) for cameras that travel with a subject; pure in t
function smoothYaw(C, key, t, span = 0.45, n = 4) {
  let sx = 0, sz = 0;
  for (let i = 0; i < n; i++) { const s = C.subject(key, Math.max(0, t - (span * i) / (n - 1))); if (s) { sx += Math.sin(s.yaw); sz += Math.cos(s.yaw); } }
  return Math.atan2(sx, sz);
}
// the shared finishing: push, handheld, dutch, overrides
function finish(o, t, C, P, extra = {}) {
  const cfg = C.cfg;
  if (P.push) {
    const k = EASE.inOut(Math.min(1, Math.max(0, t / Math.max(C.dur, 1e-3)))) * P.push;
    o.pos.lerp(o.look, k);
  }
  const hh = P.handheld ?? 0;
  if (hh) {
    const amp = (cfg.camera?.handheld?.amp ?? 0.008) * hh, hz = cfg.camera?.handheld?.speed ?? 0.7;
    const d = o.pos.distanceTo(o.look);
    const fwd = V().subVectors(o.look, o.pos).normalize(), right = V().crossVectors(fwd, V(0, 1, 0)).normalize(), up = V().crossVectors(right, fwd);
    o.look.addScaledVector(right, noise1(t, 11, hz) * amp * d).addScaledVector(up, noise1(t, 23, hz * 0.9) * amp * d * 0.8);
    o.pos.addScaledVector(right, noise1(t, 37, hz * 0.6) * amp * 2).addScaledVector(up, noise1(t, 41, hz * 0.6) * amp * 2);
  }
  if (P.pos) o.pos = V(...P.pos);
  if (P.look) o.look = V(...P.look);
  if (P.keys?.length) { // camera keys: [{ at, dur, ease, pos, look, lens }] ease from the framing before each key to its values
    let pos = o.pos.clone(), look = o.look.clone(), fov = o.fov;
    for (const k of [...P.keys].sort((a, b) => (a.at ?? 0) - (b.at ?? 0))) {
      const at = k.at ?? 0; if (t < at) break;
      const u = k.dur ? Math.min(1, (t - at) / k.dur) : 1, w = (EASE[k.ease ?? 'inOut'] ?? EASE.inOut)(u);
      if (k.pos) pos.lerp(V(...k.pos), w); if (k.look) look.lerp(V(...k.look), w); if (k.lens) fov += (k.lens - fov) * w;
    }
    o.pos = pos; o.look = look; o.fov = fov;
  }
  o.roll = (P.dutch ?? 0) * D2R;
  o.up = o.up ?? V(0, 1, 0);
  return Object.assign(o, extra);
}
// a static framing of one subject: camera placed from the subject at t = 0, aim following its head by `track`
function framed(name, { defTrack = 0.5, camY } = {}) {
  return (spec, C) => {
    const b = base(spec, C, name), P = b.P, F = b.F;
    const s0 = subj(C, b.on, 0);
    const H = F.H * s0.scale * b.scaleD;
    const d = dist(H, b.fov);
    const az = azimuth(C, b.on, P);
    const k = P.screenY ?? F.k;
    const look0 = V(s0.head.x, s0.head.y - k * H, s0.head.z);
    const dir = yawVec(az);
    const y = camY ? camY(C, s0, look0, d) : look0.y + d * Math.tan(b.pitch);
    const pos0 = V(look0.x + dir.x * d, y + (P.height ?? 0), look0.z + dir.z * d);
    const track = b.track ?? defTrack;
    return (t) => {
      const s = subj(C, b.on, t);
      const look = look0.clone().lerp(V(s.head.x, s.head.y - k * H, s.head.z), track);
      return finish({ pos: pos0.clone(), look, fov: b.fov, focus: s.head.clone() }, t, C, P);
    };
  };
}

export const REGISTRY = {
  xcu: framed('xcu', { defTrack: 0.8 }),
  cu: framed('cu', { defTrack: 0.7 }),
  mcu: framed('mcu', { defTrack: 0.6 }),
  medium: framed('medium', { defTrack: 0.5 }),
  wide: framed('wide', {
    defTrack: 0.3,
    camY: (C) => mid(C.cfg.camera?.height?.establishing, 7.2),
  }),
  'low-pov': framed('low-pov', {
    defTrack: 0.4,
    camY: (C, s0) => s0.ground.y + mid(C.cfg.camera?.height?.threatPov, 0.4),
  }),
  freeze(spec, C) {
    const P = { ...(spec.params ?? {}), handheld: 0, push: spec.params?.push ?? 0 };
    const cam = framed('freeze', { defTrack: 0 })({ ...spec, params: P }, C);
    const at = spec.params?.at ?? 0;
    return (t) => ({ ...cam(at), freezeAt: at, ...(P.push ? { pos: cam(t).pos } : {}) });
  },
  'two-shot'(spec, C) {
    const b = base(spec, C, 'two-shot'), P = b.P;
    const other = spec.with ?? C.cast.find((k) => k !== b.on) ?? b.on;
    const A0 = subj(C, b.on, 0), B0 = subj(C, other, 0);
    const midG = A0.ground.clone().add(B0.ground).multiplyScalar(0.5);
    const ab = V().subVectors(B0.ground, A0.ground).setY(0);
    const sep = ab.length();
    let n = sep > 1e-3 ? V(-ab.z, 0, ab.x).normalize() : V(0, 0, 1);
    const fa = C.facesCamera(b.on) ? V(0, 0, 1) : yawVec(A0.yaw), fb = C.facesCamera(other) ? V(0, 0, 1) : yawVec(B0.yaw);
    const lean = fa.add(fb).dot(n);
    if (lean < -1e-3 || (Math.abs(lean) <= 1e-3 && n.z < 0)) n.negate();
    if (P.az !== undefined) n = yawVec(P.az * D2R);
    n.applyAxisAngle(V(0, 1, 0), (P.side ?? 0) * 40 * D2R);
    const hs = Math.max(A0.scale, B0.scale);
    const H = Math.max(b.F.H * hs, (sep + 3.4) / C.aspect) * b.scaleD;
    const d = dist(H, b.fov);
    const headY = (A0.head.y + B0.head.y) / 2;
    const look0 = V(midG.x, headY - b.F.k * H, midG.z);
    const pos0 = look0.clone().addScaledVector(n, d); pos0.y = look0.y + d * Math.tan(b.pitch) + (P.height ?? 0);
    const track = b.track ?? 0.4;
    return (t) => {
      const A = subj(C, b.on, t), B = subj(C, other, t);
      const m = A.ground.clone().add(B.ground).multiplyScalar(0.5);
      const look = look0.clone().lerp(V(m.x, (A.head.y + B.head.y) / 2 - b.F.k * H, m.z), track);
      return finish({ pos: pos0.clone(), look, fov: b.fov, focus: A.head.clone() }, t, C, P);
    };
  },
  ots(spec, C) {
    const b = base(spec, C, 'ots'), P = b.P;
    const over = spec.over ?? C.cast.find((k) => k !== b.on) ?? b.on;
    const A0 = subj(C, b.on, 0), B0 = subj(C, over, 0);
    const dir = V().subVectors(B0.ground, A0.ground).setY(0);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    dir.normalize();
    const across = V(dir.z, 0, -dir.x); // to the viewer's right when looking from B at A
    const s = (P.side ?? 0.6) >= 0 ? 1 : -1;
    const back = 1.7 * b.scaleD;
    const pos0 = B0.head.clone().addScaledVector(dir, back).addScaledVector(across, s * (1.15 + Math.abs(P.side ?? 0.6) * 0.4)).add(V(0, 0.35 + (P.height ?? 0), 0));
    const H = b.F.H * A0.scale;
    const track = b.track ?? 0.6;
    const look0 = V(A0.head.x, A0.head.y - b.F.k * H, A0.head.z);
    return (t) => {
      const A = subj(C, b.on, t);
      const look = look0.clone().lerp(V(A.head.x, A.head.y - b.F.k * H, A.head.z), track);
      const fov = P.lens ?? 2 * Math.atan(H / 2 / pos0.distanceTo(look)) / D2R;
      return finish({ pos: pos0.clone(), look, fov: Math.min(Math.max(fov, 30), 60), focus: A.head.clone() }, t, C, P);
    };
  },
  insert(spec, C) {
    const b = base(spec, C, 'insert'), P = b.P;
    const target = spec.target ?? spec.on ?? C.cast[0];
    const owner = typeof target === 'string' ? target.split('.')[0] : null;
    const H = b.F.H * b.scaleD, d = dist(H, b.fov);
    const el = (P.elev ?? 30) * D2R;
    const az = P.az !== undefined ? P.az * D2R : owner && C.subject(owner, 0) && !C.facesCamera(owner) ? C.subject(owner, 0).yaw + (P.side ?? 0) * 60 * D2R : (P.side ?? 0) * 60 * D2R;
    const p0 = C.point(target, 0) ?? V(0, 2, 0);
    const dir = yawVec(az);
    const pos0 = p0.clone().addScaledVector(dir, d * Math.cos(el)).add(V(0, d * Math.sin(el) + (P.height ?? 0), 0));
    const track = b.track ?? 0.8;
    return (t) => {
      const p = C.point(target, t) ?? p0;
      const look = p0.clone().lerp(p, track);
      return finish({ pos: pos0.clone().add(V().subVectors(p, p0).multiplyScalar(track * 0.5)), look, fov: b.fov, focus: p.clone() }, t, C, P);
    };
  },
  overhead(spec, C) {
    const b = base(spec, C, 'overhead'), P = b.P;
    const s0 = subj(C, b.on, 0);
    const H = b.F.H * b.scaleD;
    const [lo, hi] = C.cfg.camera?.height?.overhead ?? [12, 25];
    const h = Math.min(hi, Math.max(lo, dist(H, b.fov)));
    const fov = 2 * Math.atan(H / 2 / h) / D2R;
    const up = yawVec(C.facesCamera(b.on) ? Math.PI : s0.yaw);
    up.applyAxisAngle(V(0, 1, 0), (P.side ?? 0) * 60 * D2R);
    const track = b.track ?? 0.5;
    return (t) => {
      const s = subj(C, b.on, t);
      const g = s0.ground.clone().lerp(s.ground, track);
      return finish({ pos: V(g.x, g.y + h + (P.height ?? 0), g.z + 0.001), look: g.clone(), fov, focus: s.head.clone(), up: up.clone() }, t, C, P);
    };
  },
  follow(spec, C) { // behind the subject, travelling with it; params.offset [x, y, z] (world) rides alongside instead
    const b = base(spec, C, 'follow'), P = b.P;
    const s0 = subj(C, b.on, 0);
    const H = b.F.H * s0.scale * b.scaleD, d = dist(H, b.fov);
    return (t) => {
      const s = subj(C, b.on, t);
      if (P.offset) { // a chase camera locked at a fixed world offset from the subject (flying, racing); aim at its head
        const look = V(s.head.x, s.head.y - b.F.k * H, s.head.z).add(V(...(P.aim ?? [0, 0, 0])));
        return finish({ pos: s.ground.clone().add(V(...P.offset)), look, fov: b.fov, focus: s.head.clone() }, t, C, { ...P, push: 0 });
      }
      const yaw = smoothYaw(C, b.on, t) + Math.PI + (P.side ?? 0) * 60 * D2R;
      const dir = yawVec(yaw);
      const look = V(s.head.x, s.head.y - b.F.k * H, s.head.z);
      const pos = V(s.ground.x + dir.x * d, look.y + d * Math.tan(b.pitch) + 0.6 + (P.height ?? 0), s.ground.z + dir.z * d);
      return finish({ pos, look, fov: b.fov, focus: s.head.clone() }, t, C, { ...P, push: 0 });
    };
  },
  'walk-with'(spec, C) { // in front of the subject, backing up as it walks toward the lens
    const b = base(spec, C, 'walk-with'), P = b.P;
    const s0 = subj(C, b.on, 0);
    const H = b.F.H * s0.scale * b.scaleD, d = dist(H, b.fov);
    return (t) => {
      const s = subj(C, b.on, t);
      const yaw = smoothYaw(C, b.on, t) + (P.side ?? 0) * 60 * D2R;
      const dir = yawVec(yaw);
      const look = V(s.head.x, s.head.y - b.F.k * H, s.head.z);
      const pos = V(s.ground.x + dir.x * d, look.y + d * Math.tan(b.pitch) + (P.height ?? 0), s.ground.z + dir.z * d);
      return finish({ pos, look, fov: b.fov, focus: s.head.clone() }, t, C, { ...P, push: 0 });
    };
  },
  orbit(spec, C) {
    const b = base(spec, C, 'orbit'), P = b.P;
    const s0 = subj(C, b.on, 0);
    const H = b.F.H * s0.scale * b.scaleD, d = dist(H, b.fov);
    const az0 = azimuth(C, b.on, P), speed = (P.speed ?? 24) * D2R;
    return (t) => {
      const s = subj(C, b.on, t);
      const dir = yawVec(az0 + speed * t);
      const look = V(s.head.x, s.head.y - b.F.k * H, s.head.z);
      const pos = V(s.ground.x + dir.x * d, look.y + d * Math.tan(b.pitch) + (P.height ?? 0), s.ground.z + dir.z * d);
      return finish({ pos, look, fov: b.fov, focus: s.head.clone() }, t, C, P);
    };
  },
};
export const NAMES = Object.keys(REGISTRY);

export function makeCamera(spec, C) {
  const name = spec?.preset ?? 'medium';
  const make = REGISTRY[name];
  if (!make) throw new Error(`unknown camera preset "${name}" (known: ${NAMES.join(' ')})`);
  return make(spec ?? {}, C);
}

/** B2 DOF for a preset: { aperture, maxblur } from cfg.post.dof (aperture class by preset; `params.aperture` overrides). */
export function dofFor(name, cfg, params = {}) {
  const D = cfg.post?.dof ?? {};
  const cls = FRAMING[name]?.aperture ?? 'wide';
  const ap = params.aperture ?? mid(D.aperture?.[cls], 0.001);
  const mb = D.maxblur ?? [0.004, 0.014];
  return { aperture: ap, maxblur: params.maxblur ?? (cls === 'wide' ? mb[0] * 1.5 : cls === 'macro' ? mb[1] : mid(mb, 0.009)) };
}
