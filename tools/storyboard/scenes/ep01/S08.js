// S08 (0:16.6-0:19.7, 93 frames): medium-wide, static, from behind the couch, looking down the entry hallway.
// Look = the approved storyboard (S08.png): Brody, seen only from behind, both arms thrown up in a V, in the hallway a
// few steps from the front door (sandals ON: blue on his right foot, green on his left). On the hallway's right wall
// the white slatted closet door still stands OPEN A CRACK (pure darkness in the gap). The warm strip under the door
// silhouettes him; the dark, lived-in room in the foreground (couch back, throw, coffee table with his abandoned phone
// glowing cold blue, moonlight bars through the blinds).
// Facing -z, Brody's RIGHT side (rig.armR, the wristband) is at +x = screen right. Negative leg x = forward.
//
// MOTION PLAN (local frames; ev(f) keys a beat 0.3 frame early so it is fully in on frame f):
//   f0      the approved start pose (mid-stride, arms up), both soles down.
//   f1      COMING!: he SPRINGS: a long, low forward leap (f1-f10) that covers ~40% of the run, legs scissoring
//           under him; from f2 he pitches into a strong forward lean (the rush posture).
//   f10, f20, f28, f38, f46, f56, f64, f74, f82  STEP-1..9: an over-excited nugget-dash at the door (the shoe mat
//           and sneakers stop him ~2 m short, so the run is short: the travel goes into flat, fast forward strides,
//           not bounce). On every one of those frames a sole slaps flat onto the boards (stance foot pinned: no
//           sliding) while the other heel kicks up behind him (blue / green sole flashes at camera); a low flight
//           between steps, weight rolls side to side, arms pump overhead in his "Coming!" V. Steps shorten at the end.
//           A kicked-back leg pivots about its top-BACK edge (rigid shorts block would otherwise rise past the back of
//           the torso: no interpenetration seen from behind).
//   f54/57  RULE-2 stamp + buzzer (edit only; nothing special in picture).
//   f82-92  the last step: he plants his right foot right at the door, leans in, left heel up behind, arms
//           tipping forward over the door (he is one grab from the knob: S01b's hand slap).
// Secondary: his contact + cast shadows follow him, the phone on the table breathes its glow, cold motes drift in
// the moonlight over the table. Camera static (bokeh focus follows him). motionBlur 3 (a run).
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { makeApartment, makePhone, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripLine, stripBounce, floorPool, stripHalo, tuneMaterials, closetVoid, darkenCeiling, blindsTexture, blobShadow } from '../../lib/helpers-g2door.js';
import { track } from '../../lib/anim.js';
import { ev, liveBake, floatingMotes, lerp, clamp01, EASE } from '../../lib/anim-g2.js';

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x2a3d66, ground: 0x0c0806, hemi: 0.62, fog: 0.01 });
  const env = nightEnvironment(renderer, scene, { intensity: 0.14 });
  const apt = makeApartment({ closetOpen: -0.14, doorStrip: true }); // open a crack (continuity until 40.1 s)
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x6a6660);
  await stripLine(scene, apt, { intensity: 26, spot: 9, stripGlow: 3.2 });
  floorPool(scene, { strength: 1.45, length: 8.5, width: 7.0, soft: 0.22 });
  stripHalo(scene, { strength: 0.6, width: 5.6, height: 1.2 });
  stripBounce(scene, { intensity: 2.6, aimY: 0.8, dz: 1.0, depth: 1.8 });

  // ---------------------------------------------------------------- Brody
  const brody = makeBrody({ sandals: true });
  const rig = brody.userData.rig;
  scene.add(brody);
  const RY = Math.PI + 0.05;                       // facing the door (-z), turned a hair, as in the storyboard
  brody.rotation.y = RY;
  const FWD = new THREE.Vector3(Math.sin(RY), 0, Math.cos(RY));  // his forward in world space
  const SIDE = new THREE.Vector3(Math.cos(RY), 0, -Math.sin(RY)); // his left (+x local) in world space
  const START = new THREE.Vector3(0.12, 0, -9.6);  // storyboard position
  const footOf = (leg) => leg.children[leg.children.length - 1]; // the sandal block (last child of the leg)
  const feet = { R: footOf(rig.legR), L: footOf(rig.legL) };

  // timing
  const C = [10, 20, 28, 38, 46, 56, 64, 74, 82].map((f) => ev(f, fps)); // contacts: R, L, R, L, ... (first = right)
  const T_SPRING = ev(1, fps), T_END = 92 / fps;
  const ST = 0.13;                                   // stance time per step (s); the rest of the step is a hop
  const LEAN0 = 0.08, LEAN_RUN = 0.24, LEAN_END = 0.18;
  const KICK = 0.88;                                 // heel-kick angle behind him (sole toward camera)
  // planted foot positions along his forward axis (relative to START): the hop, then steps that shorten
  const STEP = [0.17, 0.16, 0.15, 0.14, 0.13, 0.11, 0.1, 0.08];
  const P = [0.7]; for (const s of STEP) P.push(P[P.length - 1] + s); // P[i] = plant of contact i
  const SWAY = 0.05;

  // world angle of a leg (relative to vertical; negative = foot forward) as a function of time, both legs
  // stance sweep angles: small (tiny steps); the IK pin below keeps the planted sole exactly still anyway
  const LF = 2.29;                                   // hip-to-sole length of his (scaled) legs
  const stepT = (i) => (C[i + 1] ?? C[i] + 0.3) - C[i];
  const AB = (i) => 0.5 * (ST / stepT(i)) * (i < STEP.length ? STEP[i] : 0.06) / LF; // half the stance sweep (rad)
  // swing (rigid legs have no knee, so the swing foot would brush the boards whenever it passes vertical while the
  // other sole is planted): the heel kicks up behind (+KICK) on the other foot's contact, stays behind (heel up,
  // clear of the floor) through that stance, then whips forward through vertical only in the hop (hip high), past it
  // (foot raised in front) and drops back onto the contact angle: a foot strike, never a floor-skimming drag
  const REACH = -0.34, HOLD = 0.8;  // HOLD stays above the 0.05-0.75 rad band where a rigid leg's toe dips lower than at vertical
  function legKeys(isRight) {
    const keys = [];
    if (isRight) keys.push([0, 0.3], [T_SPRING, 0.3]); else keys.push([0, -0.3], [T_SPRING, -0.3]);
    // right leg's first swing happens in the spring hop: straight to the reach + contact at C[0]
    if (!isRight) keys.push([C[0], KICK * 0.9, 'out'], [C[0] + ST, HOLD, 'inOut']);
    for (let i = isRight ? 0 : 1; i < C.length; i += 2) {
      const c = C[i];
      const flight0 = i === 0 ? T_SPRING : C[i - 1] + ST;            // the hop before this contact starts
      keys.push([c - (c - flight0) * 0.22, REACH, 'inOut']);
      keys.push([c, -AB(i), 'inOut']);
      if (i === C.length - 1) { keys.push([T_END, 0.02, 'inOut']); break; } // last plant: stays down, he leans in
      keys.push([c + ST, AB(i), 'linear']);                         // toe-off
      const c1 = C[i + 1];                                           // the other foot's contact
      if (C[i + 2] !== undefined) keys.push([c1, KICK, 'out'], [c1 + ST, HOLD, 'inOut']);
      else keys.push([c1, KICK * 0.95, 'out'], [T_END, KICK * 0.8, 'inOut']); // left heel stays up at the door
    }
    return keys;
  }
  const KR = legKeys(true), KL = legKeys(false);

  // which leg is planted at t, and since when: [{leg, t0, t1, plant}] ; null in flight
  const stances = [{ leg: 'both', t0: -1, t1: T_SPRING, plant: 0 }];
  C.forEach((c, i) => stances.push({ leg: i % 2 === 0 ? 'R' : 'L', t0: c, t1: i === C.length - 1 ? 99 : c + ST, plant: P[i] }));
  const stanceAt = (t) => stances.find((s) => t >= s.t0 && t <= s.t1) || null;

  // a leg rotated back (theta > 0) would lift the top-back corner of its rigid shorts block out past the torso's
  // rounded back face (seen from behind). Lowering the leg would drag the toe of a kicked-back rigid leg through the
  // boards, so instead the kicked leg tucks FORWARD under the torso by the minimum shift that keeps the block inside
  // the torso's silhouette (table per 0.1 rad, measured on the rbox cross-sections: torso r 0.12, leg r 0.1; <= 1 px
  // left). Off in the approved f0 pose, blended in from the spring (airborne, nothing planted) over f1-f3.
  const legBase = { R: rig.legR.position.clone(), L: rig.legL.position.clone() };
  const TUCK = [0, 0.05, 0.08, 0.08, 0.1, 0.13, 0.155, 0.205, 0.27, 0.35, 0.465, 0.645, 0.795].map((v, i) => (i ? v * 1.08 + 0.01 : 0));
  const tuck = (th) => { if (th <= 0) return 0; const x = Math.min(th, 1.19) / 0.1, i = Math.floor(x); return lerp(TUCK[i], TUCK[i + 1], x - i); };
  function setLeg(leg, base, th, rz, t) {
    const g = EASE.smooth(clamp01((t - T_SPRING) / 0.07));
    leg.rotation.set(th, 0, rz);
    leg.position.set(base.x, base.y, base.z + g * tuck(th));
  }
  // pose (everything but the root position) at time t
  function setPose(t) {
    const run = clamp01((t - T_SPRING) / 0.2) * (1 - clamp01((t - C[8]) / 0.3));
    const lean = t < C[8] ? lerp(LEAN0, LEAN_RUN, EASE.smooth(clamp01((t - T_SPRING) / 0.2))) - 0.05 * EASE.smooth(clamp01((T_SPRING - t) / 0.066)) * (t < T_SPRING ? 1 : 0)
      : lerp(LEAN_RUN, LEAN_END, EASE.inOut(clamp01((t - C[8]) / 0.3)));
    // step phase for arm pumping / weight roll (0 at each contact, 1 at the next)
    let k = C.findIndex((c) => c > t); if (k === -1) k = C.length;
    const c0 = k > 0 ? C[k - 1] : T_SPRING, c1 = k < C.length ? C[k] : c0 + 0.3;
    const ph = (k - 1 + clamp01((t - c0) / (c1 - c0)));          // steps taken (fractional)
    const side = Math.cos(Math.PI * ph);                           // +1 on right contacts, -1 on left
    rig.body.rotation.set(lean, 0.015 * side * run, -0.05 * side * run);
    // legs: world angle minus the body lean (the legs hang from the leaning body)
    setLeg(rig.legR, legBase.R, track(KR, t) - lean, 0.02, t);
    setLeg(rig.legL, legBase.L, track(KL, t) - lean, -0.02, t);
    // arms: the approved "Coming!" V, pumping alternately overhead with the steps; at the end both swing down and
    // forward toward the door (anticipating the grab in S01b)
    const pump = Math.sin(Math.PI * ph) * run, flap = Math.sin(Math.PI * 2 * ph + 0.6) * run;
    const crouch = EASE.smooth(clamp01(t / T_SPRING)) * (1 - clamp01((t - T_SPRING) / 0.1));
    const reach = EASE.inOut(clamp01((t - (C[8] - 0.04)) / 0.3));
    const armR = [-2.75 + 0.24 * pump + 0.12 * crouch, 0, -0.24 - 0.08 * flap];
    const armL = [-2.7 - 0.24 * pump + 0.12 * crouch, 0, 0.2 - 0.08 * flap];
    // the arms counter-rotate the extra rush lean (beyond the approved 0.14 / 0.12), so the V keeps its world angle and
    // the hands stay clear of the door slab at the end
    const comp = Math.max(0, lean - lerp(0.14, 0.12, reach));
    rig.armR.rotation.set(lerp(armR[0], -2.55, reach) - comp, 0, lerp(armR[2], -0.12, reach));
    rig.armL.rotation.set(lerp(armL[0], -2.5, reach) - comp, 0, lerp(armL[2], 0.14, reach));
    // head: bobs a beat behind the bounce, tips toward the door at the end
    rig.head.rotation.set(-0.06 + 0.05 * Math.sin(Math.PI * 2 * ph - 0.9) * run + 0.08 * reach, 0.04 * side * run, 0.03 * side * run);
  }

  // root position at time t. In stance the planted sole is pinned (exact: measured on the posed rig); in flight the
  // root follows a hop between the toe-off and touch-down positions.
  const _v = new THREE.Vector3();
  function pinned(t, st) {
    setPose(t);
    brody.position.set(0, 0, 0); brody.updateMatrixWorld(true);
    const legs = st.leg === 'both' ? [feet.R, feet.L] : [feet[st.leg]];
    let low = Infinity, fwd = 0;
    for (const f of legs) {
      const bb = new THREE.Box3().setFromObject(f, true); low = Math.min(low, bb.min.y);
      bb.getCenter(_v); fwd += _v.dot(FWD) / legs.length;
    }
    return { s: st.plant - fwd, y: -low };
  }
  const crouchY = (t) => -0.07 * EASE.smooth(clamp01(t / T_SPRING));
  function rootAt(t) {
    const st = stanceAt(t);
    if (st) { const r = pinned(t, st); if (st.leg === 'both') r.y += crouchY(t); return r; }
    // flight: between the stance that ended before t and the next contact
    let prev = null, next = null;
    for (const s of stances) { if (s.t1 < t) prev = s; if (s.t0 > t && !next) next = s; }
    const a = pinned(prev.t1, prev); if (prev.leg === 'both') a.y += crouchY(prev.t1);
    const b = pinned(next.t0, next);
    const k = (t - prev.t1) / (next.t0 - prev.t1);
    const hop = prev.leg === 'both' ? 0.2 : 0.07 + 0.02 * (next.t0 - prev.t1 > 0.19 ? 1 : 0);
    return { s: lerp(a.s, b.s, EASE.smooth(k) * 0.5 + k * 0.5), y: lerp(a.y, b.y, k) + hop * Math.sin(Math.PI * k) };
  }

  // contact shadow (soft blob under him) + the long shadow the low strip throws back toward us
  const blob = blobShadow(scene, { x: START.x, z: START.z + 0.15, w: 2.6, d: 2.2, opacity: 0.65 });
  const cast = castShadowToward(scene, { x: START.x + 0.05, z0: START.z - 0.35, length: 5.5, w0: 2.3, w1: 3.6, opacity: 0.82 });

  // Brody's phone on the coffee table: a blank cold-blue glow (no UI), breathing slightly
  const phone = makePhone({ screenOn: true, color: 0x6f9cf0 });
  phone.rotation.set(-Math.PI / 2, 0, 0.35); phone.position.set(LAYOUT.couch.x + 0.2, 1.52, -0.05);
  const screen = phone.children[1].material; screen.emissive.set(0x2f6fe0); screen.emissiveIntensity = 1.1;
  scene.add(phone);
  const phoneGlow = new THREE.PointLight(0x7fa6ff, 5, 4.0, 2); phoneGlow.position.set(LAYOUT.couch.x + 0.2, 2.0, -0.05); scene.add(phoneGlow);

  tuneMaterials(scene, { metalEnv: 3.0, env });

  const moon = new THREE.SpotLight(0x9db8f0, 150, 32, 0.2, 0.4, 1.2);
  moon.position.set(LAYOUT.room.x0 + 0.5, 6.4, 6.4); moon.target.position.set(-1.6, 0.0, -2.6);
  moon.map = blindsTexture({ slats: 8, duty: 0.42 });
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0008;
  scene.add(moon, moon.target);
  const sliver = new THREE.SpotLight(0xa9c6ff, 22, 40, 0.09, 0.9, 1.0);
  sliver.position.set(-6.0, 8.5, 6.0); sliver.target.position.set(LAYOUT.closet.x - 0.4, 3.8, LAYOUT.closet.z + 1.1);
  scene.add(sliver, sliver.target);
  const back = new THREE.RectAreaLight(0x6a88d0, 4.2, 3.5, 4.5);
  back.position.set(-0.6, 6.0, 1.0); back.lookAt(START.x, 3.4, START.z);
  scene.add(back);
  const backSpot = new THREE.SpotLight(0x8aa6e8, 45, 30, 0.16, 0.7, 1.5);
  backSpot.position.set(-0.3, 6.6, 2.0); backSpot.target.position.set(START.x, 3.3, START.z);
  scene.add(backSpot, backSpot.target);
  const couchMoon = new THREE.SpotLight(0x8aa4e6, 140, 20, 0.35, 1.0, 1.2);
  couchMoon.position.set(-9.0, 7.0, 9.4); couchMoon.target.position.set(0.0, 3.6, 4.6);
  scene.add(couchMoon, couchMoon.target);
  const rim = new THREE.SpotLight(0xff8a3a, 46, 12, 0.45, 0.8, 1.6);
  rim.position.set(0.6, 0.9, LAYOUT.door.z + 0.8); rim.target.position.set(START.x, 4.4, START.z);
  scene.add(rim, rim.target);

  const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 200);
  camera.position.set(-1.8, 6.8, 8.0);
  camera.lookAt(0.5, 3.0, -8.0);
  const motes = floatingMotes(scene, 36, { box: [[-4.5, 1.0], [1.4, 5.5], [-3.5, 1.5]], color: 0xa8c0ff, opacity: 0.35, size: [0.012, 0.03],
    drift: 0.2, speed: 0.3, camera, H, seed: 31 });
  const chain = await liveBake(renderer, scene, camera, W, H, { bokeh: { focus: 18.5, aperture: 0.0005, maxblur: 0.005 }, bloom: { strength: 0.5, radius: 0.55, threshold: 0.85 }, freezeShadows: true, tune: params.tune || {} });
  // (shadow maps drawn once: Brody's own shadows are the painted contact + cast decals; the shadow-casting moon and
  // the dim strip spot never put a visible shadow of him on the boards, which the additive floor glow ignores anyway)

  function update(t) {
    const r = rootAt(t);
    setPose(t);
    let k = C.findIndex((c) => c > t); if (k === -1) k = C.length;
    const c0 = k > 0 ? C[k - 1] : T_SPRING, c1 = k < C.length ? C[k] : c0 + 0.3;
    const side = Math.cos(Math.PI * (k - 1 + clamp01((t - c0) / (c1 - c0)))) * clamp01((t - T_SPRING) / 0.2);
    const pos = START.clone().addScaledVector(FWD, r.s).addScaledVector(SIDE, -SWAY * side * 0.5);
    brody.position.set(pos.x, r.y, pos.z);
    brody.updateMatrixWorld(true);
    // never let a sole dip into the boards (a rigid leg swinging back pushes its toe down at toe-off)
    const lowFoot = Math.min(new THREE.Box3().setFromObject(feet.R, true).min.y, new THREE.Box3().setFromObject(feet.L, true).min.y);
    if (lowFoot < 0) { brody.position.y -= lowFoot; brody.updateMatrixWorld(true); }
    // shadows follow; the contact blob thins while he is in the air
    const air = clamp01(r.y / 0.3);
    blob.position.set(pos.x, 0.008, pos.z + 0.15); blob.material.opacity = 0.65 * (1 - 0.45 * air);
    blob.scale.setScalar(1 + 0.15 * air);
    cast.position.set(pos.x + 0.05, 0.009, pos.z - 0.35 + 5.5 / 2); cast.material.opacity = 0.82 * (1 - 0.25 * air);
    // phone glow breathes
    const br = 1 + 0.07 * Math.sin(t * 2 * Math.PI / 1.7);
    screen.emissiveIntensity = 1.1 * br; phoneGlow.intensity = 5 * br;
    motes(t);
    if (chain.bokehPass) chain.bokehPass.uniforms.focus.value = camera.position.distanceTo(new THREE.Vector3(pos.x, 3.5, pos.z));
    if (params.report) {
      const hb = new THREE.Box3().setFromObject(rig.armR.children[rig.armR.children.length - 2]);
      const lb = new THREE.Box3().setFromObject(rig.armL.children[rig.armL.children.length - 1]);
      const fr = new THREE.Box3().setFromObject(feet.R, true), fl = new THREE.Box3().setFromObject(feet.L, true);
      console.error(`t=${t.toFixed(3)} f=${Math.round(t * fps)} root=(${pos.x.toFixed(2)},${r.y.toFixed(3)},${pos.z.toFixed(2)}) handR.minZ=${hb.min.z.toFixed(2)} handL.minZ=${lb.min.z.toFixed(2)} footR.y=${fr.min.y.toFixed(3)} z=${fr.min.z.toFixed(2)}..${fr.max.z.toFixed(2)} footL.y=${fl.min.y.toFixed(3)} z=${fl.min.z.toFixed(2)}..${fl.max.z.toFixed(2)}`);
    }
    chain.render();
  }
  update(0);
  return { scene: chain.scene, camera: chain.camera, update, motionBlur: params.mb ?? 3, post: { grain: 0.06, vignette: 0.5 }, exposure: 1.4 };
}

// A floor shadow decal that is darkest at its near end (z0, at the feet) and fades and widens toward +z (the camera):
// the shadow a low light source behind the figure throws across the boards.
function castShadowToward(scene, { x = 0, z0 = 0, length = 5, w0 = 2, w1 = 3.5, opacity = 0.8 } = {}) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d'); const img = g.createImageData(128, 256);
  const W = Math.max(w0, w1);
  for (let j = 0; j < 256; j++) {
    const v = j / 255;
    const half = (w0 + (w1 - w0) * v) / W / 2;
    const soft = 0.06 + 0.22 * v;
    const fall = Math.pow(1 - v, 1.6) * Math.min(1, v * 14 + 0.35);
    for (let i = 0; i < 128; i++) {
      const u = Math.abs(i / 127 - 0.5);
      const e = Math.max(0, Math.min(1, (half - u) / soft + 0.5));
      const a = fall * e * e * (3 - 2 * e);
      const k = (j * 128 + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 0; img.data[k + 3] = Math.round(255 * a);
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, length), new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.009, z0 + length / 2); m.renderOrder = 2;
  scene.add(m);
  return m;
}
