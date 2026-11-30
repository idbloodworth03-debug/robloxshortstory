// S09B (0:22.6-0:23.2, insert, 18 frames): overhead, looking straight down at the dark wooden floor of the entry
// hallway, static. Look = the approved storyboard (S09B.png start, S09B-end.png end): Brody's blue (right) and green
// (left) slide sandals, flung off in the tackle, drop onto the empty boards and bounce; only the two sandals and the
// floorboards in frame. The warm light from the gap under the nearby front door glows along the TOP of the frame.
// Same screen direction as S09: top of frame = toward the front door (-z).
//
// MOTION PLAN (local frames; ev(f) keys an impact 0.3 frame early so it is fully in on frame f):
//   f0      SANDAL-1: the blue one SLAPS onto the boards heel-first (it fell in from above the lens): rubbery
//           squash, a small dust puff, then it bounces up (~0.35) tumbling a little, lands again ~f8, a last small
//           hop to its rest ~f12, rocks and settles right side up, skewed (the approved end pose).
//   f0-6    the green one is still in the air, high and close to the lens at the top of the frame (the approved
//           start), falling fast and tumbling; its blurred shadow on the boards shrinks and darkens as it drops.
//   f7      SANDAL-2: the green one strikes the boards on its edge: squash, puff, it kicks up (~0.3) and flips over
//           in the air, landing SOLE-UP ~f14 on its strap and heel rim, rocks and settles by f17 (the end pose).
// Real shadows from the soft top light + blob contact shadows that tighten as each sandal nears the floor.
// Camera static; the focus racks from the falling green sandal down to the boards. motionBlur 4 (fast).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { C } from '../../lib/materials.js';
import { nightBase, nightEnvironment, stripLine, makeSandal, blobShadow } from '../../lib/helpers-g2door.js';
import { ev, liveBake, specks, rng, lerp, clamp01, EASE } from '../../lib/anim-g2.js';

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const T1 = ev(0, fps), T2 = ev(7, fps);
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22345a, ground: 0x0c0705, hemi: 0.35, fog: 0 });
  nightEnvironment(renderer, scene, { intensity: 0.15 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true });
  scene.add(apt);
  await stripLine(scene, apt, { intensity: 26, spot: 12, stripGlow: 2.8 });
  warmBoards(scene, { strength: 1.35, length: 7.0, width: 12.0 });

  const SS = 0.7; // Brody's foot scale, as in the storyboard
  const mk = (color) => {
    const wrap = new THREE.Group(); const s = makeSandal(color, { scale: SS }); s.rotation.order = 'YXZ';
    s.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    wrap.add(s); scene.add(wrap); return { wrap, s };
  };
  const blue = mk(C.sandalBlue), green = mk(C.sandalGreen);

  // resting orientations: the blue right side up (approved end pose); the green SOLE-UP, flipped about its own width
  // axis and tipped onto its strap arch + heel rim (the tilt that puts its centre of mass lowest), yaw as approved
  const restY = (o, rot) => { o.rotation.set(...rot); o.position.set(0, 0, 0); o.updateMatrixWorld(true); return -new THREE.Box3().setFromObject(o, true).min.y; };
  const comH = (o, rot) => { const y = restY(o, rot); const c = new THREE.Vector3(0, 0.12 * SS, 0).applyMatrix4(o.matrixWorld); return c.y + y; };
  let best = { a: 0, h: Infinity };
  for (let a = -0.6; a <= 0.6; a += 0.01) { const h = comH(green.s, [Math.PI + a, 0.4, 0]); if (h < best.h) best = { a, h }; }
  const BLUE_REST = [0, 0.55, 0], GREEN_REST = [Math.PI + best.a, 0.4, 0];

  // paths: [{t0, t1, p0:[x,z], p1:[x,z], h (arc height), r0, r1 (YXZ euler)}]; y is a parabola between contacts
  const G = 40; // cartoon gravity (units/s^2)
  const arc = (T) => G * T * T / 8;
  const B = [
    { t0: T1, t1: ev(8, fps), p0: [-0.72, -9.35], p1: [-0.63, -8.88], r0: [0.32, 0.25, -0.12], r1: [-0.12, 0.47, 0.06] },
    { t0: ev(8, fps), t1: ev(12, fps), p0: [-0.63, -8.88], p1: [-0.6, -8.7], r0: [-0.12, 0.47, 0.06], r1: BLUE_REST },
  ];
  B.forEach((s) => { s.h = arc(s.t1 - s.t0); });
  const GR = [
    { t0: T2, t1: ev(14, fps), p0: [0.68, -8.3], p1: [0.62, -7.5], r0: [-0.42, -0.55, 0.38], r1: GREEN_REST },
  ];
  GR.forEach((s) => { s.h = arc(s.t1 - s.t0) * 0.85; });
  // the green one before its impact: falling from the approved start (high, top of frame) onto its impact point
  const G_START = { p: [0.75, -9.45], y: 2.5, r: [-0.32, -0.7, 0.28] };
  const v0 = (G_START.y - 0.5 * G * T2 * T2) / T2;

  const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  // height of the sandal origin that puts its lowest point on the boards, for an orientation (measured on the mesh)
  const lowOff = (o, r) => { o.wrap.position.set(0, 0, 0); o.wrap.scale.set(1, 1, 1); o.s.position.set(0, 0, 0); o.s.rotation.set(r[0], r[1], r[2]);
    o.wrap.updateMatrixWorld(true); return -new THREE.Box3().setFromObject(o.s, true).min.y; };
  // path -> {x, z, clear (lowest point above the floor), r}; then a contact squash and a damped rock after the last landing
  function place(o, t, segs, rest, pre) {
    let x, z, clear, r, squash = 0;
    const s = segs.find((q) => t >= q.t0 && t < q.t1);
    if (t < segs[0].t0) ({ x, z, clear, r } = pre(t));
    else if (s) {
      const k = (t - s.t0) / (s.t1 - s.t0);
      x = lerp(s.p0[0], s.p1[0], k); z = lerp(s.p0[1], s.p1[1], k);
      clear = 4 * s.h * k * (1 - k); r = lerp3(s.r0, s.r1, EASE.inOut(k));
    } else {
      const L = segs[segs.length - 1], d = t - L.t1; x = L.p1[0]; z = L.p1[1]; clear = 0;
      const rk = Math.exp(-d / 0.08) * Math.sin(2 * Math.PI * 6 * d); r = [rest[0] + 0.12 * rk, rest[1], rest[2] + 0.06 * rk];
    }
    segs.forEach((q, i) => { const d = t - q.t0; if (d >= 0 && d < 0.2) squash += (i ? 0.55 : 1) * Math.exp(-d / 0.035) * Math.cos(2 * Math.PI * 7 * d); });
    { const d = t - segs[segs.length - 1].t1; if (d >= 0 && d < 0.2) squash += 0.45 * Math.exp(-d / 0.035) * Math.cos(2 * Math.PI * 7 * d); }
    const y = clear + lowOff(o, r);
    const sq = Math.max(-1, Math.min(1, squash));
    o.wrap.position.set(x, 0, z);
    o.wrap.scale.set(1 + 0.12 * Math.max(0, sq), 1 - 0.24 * Math.max(0, sq) + 0.06 * Math.max(0, -sq), 1 + 0.12 * Math.max(0, sq));
    o.s.position.set(0, y, 0); o.s.rotation.set(r[0], r[1], r[2]);
    return { x, y: clear, z };
  }
  const greenPre = (t) => {
    const u = Math.max(0, t), k = clamp01(u / T2);
    return { x: lerp(G_START.p[0], GR[0].p0[0], k), z: lerp(G_START.p[1], GR[0].p0[1], k), clear: Math.max(0, G_START.y - v0 * u - 0.5 * G * u * u),
      r: lerp3(G_START.r, GR[0].r0, EASE.inOut(k)) };
  };
  const bluePre = (t) => ({ x: B[0].p0[0], z: B[0].p0[1], clear: Math.max(0, B[0].t0 - t) * 8, r: B[0].r0 });

  // the cold top light (moon bounce) casts their real shadows; blob shadows keep the contact read on the boards
  const top = new THREE.RectAreaLight(0x7f98d8, 1.35, 7, 12);
  top.position.set(-0.5, 9.3, -7.5); top.lookAt(-0.5, 0, -7.5);
  scene.add(top);
  const topKey = new THREE.SpotLight(0x7f98d8, 7, 30, 0.42, 0.9, 1.3);
  topKey.position.set(-1.2, 9.2, -5.6); topKey.target.position.set(0, 0, -8.4);
  topKey.castShadow = true; topKey.shadow.mapSize.set(2048, 2048); topKey.shadow.bias = -0.0008; topKey.shadow.radius = 6;
  scene.add(topKey, topKey.target);
  const warm = new THREE.PointLight(0xff9448, 8, 6.5, 1.6);
  warm.position.set(0.1, 1.6, -12.6);
  scene.add(warm);
  const blobs = [blobShadow(scene, { w: 1.0, d: 1.45, opacity: 0.55 }), blobShadow(scene, { w: 1.0, d: 1.45, opacity: 0.6 })];

  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);
  camera.up.set(0, 0, -1);
  camera.position.set(0, 12.0, -7.5);
  camera.lookAt(0, 0, -7.5);

  // a small puff of dust where each sandal slaps down
  const R = rng(5), PUFF = [];
  for (const [t0, x, z] of [[T1, -0.72, -9.35], [T2, 0.68, -8.3], [ev(8, fps), -0.63, -8.88], [ev(14, fps), 0.62, -7.5]]) {
    const n = t0 === T1 || t0 === T2 ? 16 : 7;
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2; PUFF.push({ t0, x, z, vx: Math.cos(a), vz: Math.sin(a), r: 0.35 + R() * 0.3, s: 0.08 + R() * 0.1, a: 0.12 + R() * 0.14, life: 0.3 + R() * 0.3 }); }
  }
  const puff = specks(scene, PUFF.length, { color: 0xb5a08a, opacity: 0.65, camera, H, soft: 1.0 });

  const chain = await liveBake(renderer, scene, camera, W, H, { bokeh: { focus: 9.4, aperture: 0.0012, maxblur: 0.006 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 }, tune: params.tune || {} });

  function update(t) {
    const pb = place(blue, t, B, BLUE_REST, bluePre);
    const pg = place(green, t, GR, GREEN_REST, greenPre);
    // blob shadows: offset down-right of an airborne sandal as in the approved start frame (the soft cold bounce comes
    // from up-left), softer and lighter the higher it is, tight under it on contact
    [pb, pg].forEach((p, i) => {
      const h = p.y;
      blobs[i].position.set(p.x + 0.12 * h, 0.008, p.z + 0.4 * h);
      blobs[i].scale.setScalar(1 + 0.14 * h);
      blobs[i].material.opacity = (i ? 0.62 : 0.58) / (1 + 0.16 * h);
      blobs[i].rotation.z = (i ? -0.4 : 0.55);
    });
    PUFF.forEach((q, i) => {
      const u = t - q.t0;
      if (u < 0 || u > q.life) { puff.set(i, 0, -50, 0, 0, 0.001); return; }
      const k = 1 - Math.exp(-u / 0.08);
      puff.set(i, q.x + q.vx * q.r * k, 0.04 + 0.12 * k, q.z + q.vz * q.r * k * 1.3, Math.min(1, u / 0.02) * Math.pow(1 - u / q.life, 1.4) * q.a, q.s * (1 + 1.5 * u));
    });
    puff.commit();
    // focus racks from the falling green sandal down to the boards as it lands
    if (chain.bokehPass) chain.bokehPass.uniforms.focus.value = lerp(camera.position.y - pg.y, 12.0, EASE.inOut(clamp01((t - 0.05) / (T2 + 0.05))));
    chain.render();
  }
  update(0);
  return { scene: chain.scene, camera: chain.camera, update, motionBlur: params.mb ?? 4, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}

// The warm glow from the gap fading down the boards, as an additive decal like floorPool, but with a half-float
// texture: at this close, dark exposure the 8-bit canvas of floorPool showed its fade as visible U-shaped bands.
function warmBoards(scene, { strength = 2.0, length = 7, width = 12, color = 0xff7a22, z0 = LAYOUT.door.z + 0.32 } = {}) {
  const NW = 64, NH = 256; const data = new Uint16Array(NW * NH * 4);
  for (let j = 0; j < NH; j++) {
    const v = 1 - j / (NH - 1);
    const fall = Math.exp(-v * 3.6) * (1 - v) * (1 - v);
    for (let i = 0; i < NW; i++) {
      const u = Math.abs(i / (NW - 1) - 0.5) * 2;
      const edge = 1 - Math.pow(u, 3);
      const a = THREE.DataUtils.toHalfFloat(Math.max(0, fall * edge));
      const k = (j * NW + i) * 4; data[k] = data[k + 1] = data[k + 2] = a; data[k + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const tex = new THREE.DataTexture(data, NW, NH, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.006, z0 + length / 2); m.renderOrder = 1;
  scene.add(m);
  return m;
}
