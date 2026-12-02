// S09 (0:20.8-0:22.6, 54 frames): overhead, looking straight down at the dark wooden floor of the entry hallway.
// Look = the approved storyboard (S09.png): Milo and Brody flat on their backs side by side, an arm's length apart,
// dazed, NEVER touching. Brody BAREFOOT from here on (the sandals land in S09B); the floor around them empty. The warm
// orange light from the gap under the front door glows along the boards at the TOP of the frame; the rest is dark.
// Screen direction: top of frame = toward the front door (-z), screen right = the closet wall (+x).
//
// MOTION PLAN (local frames; ev(f) keys an impact 0.3 frame early so it is fully in on frame f):
//   f0      WHOOSH (hard cut in): both boys are already falling the last half metre, a little tipped and rolled, arms and
//           legs flung up toward the lens, shocked faces (brodyShock / miloScared). Their long warm shadows are already on the boards.
//   f4      THUD: both bodies slap flat onto the boards: a small rebound (peak ~f7, down again ~f10, a last tick ~f12),
//           a side-to-side rock, limbs slap down and bounce once, heads bonk; a soft ring of dust puffs out from under
//           them along the boards; the sneakers on the mat hop; the cracked closet leaf (right edge) rattles in its
//           frame; the phone in Milo's open hand jumps and lands back in it. (The whole-frame shake is the edit's.)
//   f9-12   blinks out of the shock faces (Brody f9-11, Milo f11-13), back to their printed faces: dazed.
//   f13-53  dazed idle: slow breathing (chests rise), Brody's head lolls, his bare feet wiggle, Milo's head
//           rolls a little toward the lens, one more blink each (Brody f33, Milo f44), the phone glow breathes.
//   f26     "owes": a SNAP punch-in to 120% (SCRIPT edit rule 5 / SHOTS.md edit note; the edit does not add one): it
//           starts on f26 and is fully in on f27 (2-frame snap, a 5% overshoot settling by f30), held to the end.
// Framing: the approved overhead, panned 90 px (of 1920) so the composition sits lower: Milo's face clears the caption
// band (y 1150-1270) and Brody's raised arm clears the top label (y 190-230) and the tally before the punch-in; the
// 120% punch-in is centred on the frame, so after it Milo's head sits at y ~1326-1524 (between the captions and the
// platform UI) and Brody's face at y ~456+. Pan and punch-in are a lens shift (camera view offset): no re-perspective.
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACES, FACE_VARIANTS } from '../../lib/figures.js';
import { makeApartment, makePhone, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripLine, floorPool, stripHalo, tuneMaterials, closetVoid, layOnBack, entryProps } from '../../lib/helpers-g2door.js';
import { ev, liveBake, specks, rng, lerp, clamp01, EASE, wobble, blurGate } from '../../lib/anim-g2.js';
import { track } from '../../lib/anim.js';

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const T_HIT = ev(4, fps);
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22345a, ground: 0x0c0705, hemi: 0.35, fog: 0 });
  nightEnvironment(renderer, scene, { intensity: 0.15 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true }); // still open a crack (same as S08)
  scene.add(apt);
  closetVoid(scene);
  apt.traverse((o) => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && Math.abs(o.position.y - (LAYOUT.wallH - 0.3)) < 1e-3 && Math.abs(o.position.z - LAYOUT.room.z0) < 1e-3) o.material = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 1 }); });
  const { shoes } = entryProps(apt);
  [1.55, 2.12, 2.72, 3.2].forEach((x, i) => { if (shoes[i]) { shoes[i].position.x = x; shoes[i].position.z += [0.15, -0.1, 0.2, -0.05][i]; shoes[i].rotation.y = [0.12, -0.1, 0.2, 0.04][i]; } });
  const shoeBase = shoes.map((s) => ({ y: s.position.y, rx: s.rotation.x, rz: s.rotation.z }));
  await stripLine(scene, apt, { intensity: 24, spot: 30, stripGlow: 2.8 });
  floorPool(scene, { strength: 1.5, length: 6.0, width: 7.2, soft: 0.2 });
  stripHalo(scene, { strength: 0.5, width: 6.0, height: 1.0 });

  // ---- the two boys (base poses = the approved storyboard; layOnBack pivots each wrapper at the FEET)
  const BASE = {
    brody: { armR: [0, 0, 0.04], armL: [0, 0, 0.22], legR: [0, 0, -0.16], legL: [0, 0, 0.22], head: [0, 0.25, 0] },
    milo: { armR: [0, 0, -0.06], armL: [0, 0, 0.0], legR: [0, 0, -0.2], legL: [0, 0, 0.08], head: [0, -0.3, 0] },
  };
  const brody = pose(makeBrody({ sandals: false }), BASE.brody);
  const bw = layOnBack(brody, { headDir: Math.PI / 2 - 0.08, lift: 0.6 });
  bw.position.set(2.7, 0, -9.95); scene.add(bw);
  const milo = pose(makeMilo(), BASE.milo);
  const mw = layOnBack(milo, { headDir: Math.PI / 2 + 0.1, lift: 0.56 });
  mw.position.set(2.8, 0, -5.4); scene.add(mw);
  const boys = [
    { fig: brody, base: BASE.brody, lift: 0.6, h0: 1.25, pitch0: 0.1, roll0: -0.12, seed: 1, open: FACES.brody, shock: FACES.brody, shut: FACES.brody,  /* the script: Brody's printed face never changes (no shock face, no blink) */
      blinks: [ev(9, fps), ev(33, fps)], wake: ev(9, fps), towardOther: 'armR' },
    { fig: milo, base: BASE.milo, lift: 0.56, h0: 1.05, pitch0: 0.08, roll0: 0.1, seed: 2, open: FACES.milo, shock: FACE_VARIANTS.miloScared, shut: FACE_VARIANTS.miloBlink,
      blinks: [ev(11, fps), ev(44, fps)], wake: ev(11, fps), towardOther: 'armL' },
  ];
  // the phone lies in Milo's open right hand, screen up, glowing cold blue (follows the hand; jumps on the thud)
  scene.updateMatrixWorld(true);
  const handLocal = new THREE.Vector3(0, -2.0, 0);
  const hand0 = milo.userData.rig.armR.localToWorld(handLocal.clone());
  const phone = makePhone({ screenOn: true, color: 0xbcd6ff });
  const screen = phone.children[1].material; screen.emissive.set(0x2f6fe0); screen.emissiveIntensity = 1.0;
  scene.add(phone);
  const glow = new THREE.PointLight(0x8fb6ff, 7.0, 5, 2); scene.add(glow);
  const PHONE_OFF = new THREE.Vector3(0.1, 1.02 - hand0.y, 0.05);

  tuneMaterials(scene, { metalEnv: 3.0 });
  const top = new THREE.RectAreaLight(0x7f98d8, 1.35, 7, 12);
  top.position.set(-0.5, 9.3, -7.5); top.lookAt(-0.5, 0, -7.5);
  scene.add(top);
  const graze = new THREE.SpotLight(0xff9448, 85, 20, 0.85, 0.8, 1.6);
  graze.position.set(-0.6, 1.25, LAYOUT.door.z + 0.4); graze.target.position.set(-0.8, 0, -4);
  graze.castShadow = true; graze.shadow.mapSize.set(2048, 2048); graze.shadow.bias = -0.001;
  scene.add(graze, graze.target);

  const camera = new THREE.PerspectiveCamera(33.5, W / H, 0.1, 200);
  camera.up.set(0, 0, -1);
  camera.position.set(0, 25.5, -7.25);
  camera.lookAt(0, 0, -7.25);

  // dust puffing out from under both bodies along the boards on the thud
  const R = rng(77), DUST = [];
  for (const [cx, cz, hx, hz] of [[0.0, -9.95, 2.9, 1.3], [0.15, -5.4, 2.8, 1.25]]) for (let i = 0; i < 90; i++) {
    const a = R() * Math.PI * 2; const ex = Math.cos(a), ez = Math.sin(a);
    DUST.push({ x: cx + ex * hx * (0.85 + R() * 0.2), z: cz + ez * hz * (0.85 + R() * 0.25), vx: ex * (0.6 + R() * 1.6), vz: ez * (0.4 + R() * 1.1),
      up: 0.1 + R() * 0.45, s: 0.16 + R() * 0.2, life: 0.5 + R() * 0.6, a: 0.1 + R() * 0.16, t0: T_HIT + R() * 0.03 });
  }
  const dust = specks(scene, DUST.length, { color: 0xb5a08a, opacity: 0.6, camera, H, soft: 1.0 });
  const closetHinge = apt.userData.closet.userData.hinge, hinge0 = closetHinge.rotation.y;

  const chain = await liveBake(renderer, scene, camera, W, H, { bokeh: { focus: 25.0, aperture: 0.0004, maxblur: 0.004 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, freezeShadows: true, tune: params.tune || {} });

  const fall = (t, h0) => { // already falling at the cut: y(0) = h0, lands at T_HIT (cartoon gravity)
    if (t >= T_HIT) return 0; const g = 70, v0 = (h0 - 0.5 * g * T_HIT * T_HIT) / T_HIT; const u = Math.max(0, t);
    return Math.max(0, h0 - v0 * u - 0.5 * g * u * u);
  };
  const rebound = (d, amp, T = 0.17, decay = 0.13) => d < 0 ? 0 : amp * Math.exp(-d / decay) * Math.abs(Math.sin(Math.PI * d / T));

  // pan + punch-in as a view offset of the full frame (zoom about the frame centre, then the 90 px pan)
  const PAN = 90 / 1920 * H, ZOOM = 1.2, T_OWES = ev(26, fps);
  const SNAP = [[T_OWES, 0], [T_OWES + 0.05, 1.05, 'out'], [T_OWES + 0.15, 1, 'inOut']];
  const dustScale = dust.material.uniforms.scale.value;
  function frame(z) {
    camera.setViewOffset(W, H, (W / 2) * (1 - 1 / z), (H / 2) * (1 - 1 / z) - PAN, W / z, H / z);
    camera.updateProjectionMatrix();
  }
  frame(1);
  const gate = blurGate(); // full motion blur through the fall, the slap and the rebounds; the dazed idle needs none
  function update(t, info) {
    if (!gate(t, info, t < ev(15, fps) || Math.abs(t - ev(26, fps)) < 0.12)) return;
    const d = t - T_HIT;
    for (const b of boys) {
      const r = b.fig.userData.rig, base = b.base;
      const air = clamp01(fall(t, b.h0) / b.h0);                 // 1 at the cut, 0 on the floor
      const y = fall(t, b.h0) + rebound(d, 0.16);
      const rock = d > 0 ? 0.05 * Math.exp(-d / 0.25) * Math.sin(2 * Math.PI * 2.6 * d) : 0;
      // tipped and rolled in the air, flat on impact; pivot at the feet (the head end slaps down last)
      b.fig.position.y = b.lift + y;
      b.fig.rotation.set(-Math.PI / 2 + b.pitch0 * air * air, b.roll0 * air + rock, 0);
      // limbs: flung up toward the lens in the fall, slap down on the thud and bounce once, then dazed life
      const flail = air * air, slap = d > 0 ? Math.exp(-d / 0.07) * Math.abs(Math.sin(Math.PI * d / 0.12)) : 0;
      const live = clamp01((t - 0.45) / 0.5);
      const br = Math.sin(2 * Math.PI * t / 2.1 + b.seed); // breathing
      const set = (o, v) => o.rotation.set(v[0], v[1], v[2]);
      const away = (k) => (k === b.towardOther ? 0 : 1);          // limbs on the side facing the other boy never spread toward him
      set(r.armR, [base.armR[0] - 0.62 * flail - 0.28 * slap - 0.04 * live * (0.5 + 0.5 * wobble(t, b.seed * 3, 2)), base.armR[1], base.armR[2] + away('armR') * (0.35 * flail) * (b.fig === brody ? 0 : -1)]);
      set(r.armL, [base.armL[0] - 0.7 * flail - 0.3 * slap - 0.03 * live * (0.5 + 0.5 * wobble(t, b.seed * 5, 2.4)), base.armL[1], base.armL[2] + away('armL') * 0.35 * flail]);
      set(r.legR, [base.legR[0] - 0.38 * flail - 0.12 * slap, base.legR[1] + (b.fig === brody ? 0.18 * live * Math.sin(2 * Math.PI * t * 1.6) : 0), base.legR[2] - 0.12 * flail]);
      set(r.legL, [base.legL[0] - 0.32 * flail - 0.1 * slap, base.legL[1] + (b.fig === brody ? -0.18 * live * Math.sin(2 * Math.PI * t * 1.6 + 1.1) : 0), base.legL[2] + 0.1 * flail]);
      // head: bonks on impact, then lolls (Brody) / rolls a little toward the lens (Milo)
      const loll = b.fig === brody ? 0.16 * live * Math.sin(2 * Math.PI * t / 1.9 - 0.4) : 0.14 * live * EASE.inOut(clamp01((t - 0.6) / 0.9));
      r.head.rotation.set(-0.18 * flail + 0.12 * slap, base.head[1] + loll, 0.04 * rock);
      r.torso.scale.set(1, 1, 1 + 0.035 * br * live);
      // faces: shock in the fall, a blink out of it, then the printed face with one dazed blink later
      if (t < b.wake) setFace(b.fig, b.shock);
      else setFace(b.fig, b.blinks.some((k) => t >= k && t < k + 0.1) ? b.shut : b.open);
    }
    // the phone rides Milo's right hand, jumps a little on the thud and lands back in it
    scene.updateMatrixWorld(true);
    const hand = milo.userData.rig.armR.localToWorld(handLocal.clone());
    const hop = rebound(d - 0.02, 0.35, 0.2, 0.12);
    phone.position.set(hand.x + PHONE_OFF.x, hand.y + PHONE_OFF.y + hop, hand.z + PHONE_OFF.z);
    phone.rotation.set(-Math.PI / 2 + 0.25 * hop, 0, 0.5 + 0.4 * hop);
    const gb = 1 + 0.06 * Math.sin(2 * Math.PI * t / 1.5);
    screen.emissiveIntensity = 1.0 * gb; glow.intensity = 7.0 * gb;
    glow.position.set(hand.x, 1.9 + (hand.y - hand0.y), hand.z - 0.3);
    // the thud shakes the entry: sneakers hop, the cracked closet leaf rattles (stays open a crack)
    shoes.forEach((s, i) => { const h = rebound(d - 0.01 * i, 0.07 + 0.02 * (i % 2), 0.12, 0.08); s.position.y = shoeBase[i].y + h; s.rotation.x = shoeBase[i].rx + 0.25 * h * (i % 2 ? 1 : -1); s.rotation.z = shoeBase[i].rz + 0.3 * h; });
    closetHinge.rotation.y = hinge0 + (d > 0 ? -0.012 * Math.exp(-d / 0.12) * Math.cos(2 * Math.PI * 9 * d) : 0);
    // dust ring along the boards
    DUST.forEach((p, i) => {
      const u = t - p.t0;
      if (u < 0 || u > p.life) { dust.set(i, 0, -50, 0, 0, 0.001); return; }
      const k = 1 - Math.exp(-u / 0.12);                  // fast out, then hangs
      const a = Math.min(1, u / 0.03) * Math.pow(1 - u / p.life, 1.5) * p.a;
      dust.set(i, p.x + p.vx * 0.22 * k, 0.05 + p.up * (1 - Math.exp(-u / 0.2)), p.z + p.vz * 0.22 * k, a, p.s * (1 + 1.2 * u));
    });
    dust.commit();
    // "owes": a snap punch-in to 120% (2 frames, small overshoot), held; the dust specks scale with it
    const z = 1 + (ZOOM - 1) * track(SNAP, t);
    frame(z);
    dust.material.uniforms.scale.value = dustScale * z;
    chain.render();
  }
  // shadow maps are drawn ONCE, from the settled pose (the long warm shadows are already waiting on the boards at the
  // cut, so the floor light does not pop as the bodies land; the dazed idle moves are too small to show in them)
  update(1.7);
  return { scene: chain.scene, camera: chain.camera, update, motionBlur: params.mb ?? 3, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}
