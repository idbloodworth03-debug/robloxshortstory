// S07 (0:14.6-0:16.6, 60 frames): medium, locked-off, from the middle of the entry hallway at the front door.
// Look = the approved storyboard (S07.png / S07-knock.png): the door closed and still, the warm orange strip glowing
// steadily under it; only the door, the off-white hallway walls and the dark floor in frame (green jacket at the left
// edge, the shoe mat with two pairs of sneakers at the door). Light: the strip + a faint cold night fill from behind.
//
// MOTION PLAN (local frames, 30 fps; ev(f) keys an impact 0.3 frame early so it is fully in on frame f):
//   f0      clock-tick (edit overlay only). The door is still; warm motes drift slowly in the strip's glow.
//   f9      KNOCK-4: the door LEAF jolts in its fixed trim, pivoting on its hinge corner (bottom-left): the latch
//           side gives toward us (~2.3 deg about the hinge), the free top tips in, and the leaf racks and hops on its
//           hinges so the latch edge, knob and deadbolt jump ~8-12 px on the event frame (in-plane motion: from this
//           camera a push straight at the lens barely moves the knob, which sits near the vanishing point of the
//           push); a damped 7 Hz ring, ~4 frames. The loose knob and the deadbolt thumb-turn rattle a beat longer;
//           the strip flares (+75%) then dips and settles; the mail-slot flap clatters out and drops back; a few soft
//           warm specks of dust (12) sift down under the head trim, each fading out within 1-1.5 s (no build-up); the
//           coats swing; the warm floor motes get a puff of air.
//   f26     KNOCK-5: the same physical hit (the coats swing on).
//   f27-57  the long wait: everything settles, the last dust fades, motes drift. Nothing else moves.
//   f58     KNOCK-6 (the late one), the same hit, a touch harder; f59 is the first frame of its ring.
// No camera shake (the edit shakes the whole frame on each knock). Camera locked off.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnvironment, stripBounce, stripLine, stripHalo, floorPool, tuneMaterials, darkenCeiling, entryProps } from '../../lib/helpers-g2door.js';
import { ev, impulse, swing, liveBake, splitDoor, jacketPivots, dustBurst, floatingMotes } from '../../lib/anim-g2.js';

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const K = [ev(9, fps), ev(26, fps), ev(58, fps)];
  const KAMP = [1.0, 1.0, 1.15];
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3058, ground: 0x0c0705, hemi: 0.3, fog: 0.012 });
  const env = nightEnvironment(renderer, scene, { intensity: 0.25 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true }); // closet (off-screen) still open a crack
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  // storyboard cheat: the mat and sneakers sit 0.8 further from the door, so from eye height the strip reads above them
  const { mat, shoes } = entryProps(apt);
  for (const o of [mat, ...shoes]) if (o) o.position.z += 0.8;

  const rect = await stripLine(scene, apt, { intensity: 18, spot: 5, stripGlow: 3.0 });
  tuneMaterials(scene, { metalEnv: 3.0, env });
  const pool = floorPool(scene, { strength: 1.1, length: 6.5 });
  const halo = stripHalo(scene, { strength: 0.55, width: 5.4, height: 1.0 });
  const bounce = stripBounce(scene, { intensity: 2.1, aimY: 0.9 });
  const cold = new THREE.RectAreaLight(0x5f7fcf, 2.2, 7, 5);
  cold.position.set(-1.0, 7.2, -2.0); cold.lookAt(0.3, 3.6, LAYOUT.door.z);
  scene.add(cold);
  const moon = new THREE.SpotLight(0xa9c6ff, 40, 30, 0.1, 1.0, 1.0);
  moon.position.set(3.0, 8.6, -3.0); moon.target.position.set(-3.1, 5.2, -11.9);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);

  // ---- moving parts
  const door = apt.userData.door;
  const leaf = splitDoor(door);
  const { flapPivot, knob } = door.userData;
  const findLeaf = (y, z) => leaf.children.find((o) => o.isMesh && Math.abs(o.position.y - y) < 1e-3 && Math.abs(o.position.z - z) < 1e-3);
  const boltTurn = findLeaf(4.15, 0.26);
  const knob0 = knob.position.clone();
  // the leaf pivots on its bottom hinge corner (door-local: hinge edge x -1.9, slab bottom y 0.12, room face z 0.15)
  const HINGE = new THREE.Vector3(-LAYOUT.door.w / 2, 0.12, 0.15);
  const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _h = new THREE.Vector3();
  function placeLeaf(yaw, pitch, rack, dy, dz) {
    _e.set(pitch, yaw, rack); leaf.quaternion.setFromEuler(_e);
    leaf.position.copy(HINGE).sub(_h.copy(HINGE).applyQuaternion(leaf.quaternion)); leaf.position.y += dy; leaf.position.z += dz;
  }
  const jackets = jacketPivots(apt);
  const strip = apt.userData.strip, stripLight = apt.userData.stripLight;
  const base = { strip: strip.material.emissiveIntensity, rect: rect.intensity, spot: stripLight.intensity, bounce: bounce.intensity,
    pool: pool.material.color.clone(), halo: halo.material.color.clone() };

  const camera = new THREE.PerspectiveCamera(72, W / H, 0.1, 200);
  camera.position.set(1.2, 3.5, -4.6);
  camera.lookAt(-0.45, 3.7, LAYOUT.door.z);

  // dust: a few soft warm specks sift down under the head trim (dim: only the cold fill reaches them up there; they
  // warm a little as they fall toward the strip's glow) and fade out in 1-1.5 s, so knocks never pile them up.
  const dz = LAYOUT.door.z + 0.16;
  const dustTop = dustBurst(scene, K, { perEvent: 42, box: [[-1.9, 1.9], [8.0, 8.12], [dz + 0.32, dz + 0.6]], v0: [[-0.08, 0.08], [-1.5, -0.7], [0.05, 0.3]],
    vt: [0, -0.45, 0.04], drag: 3.2, sway: 0.07, life: [1.0, 1.5], size: [0.04, 0.068], color: 0xd9b88c, opacity: 0.9, amp: KAMP,
    light: (x, y) => 0.85 + 0.35 * Math.min(1, (8.1 - y) / 1.2), camera, H, seed: 21 });  // final QA: denser, bigger, brighter
  const puff = (t) => { let z = 0; for (const k of K) { const d = t - k; if (d > 0) z += 0.14 * (1 - Math.exp(-d / 0.28)); } return { x: 0, y: 0.02 * z, z }; };
  const motes = floatingMotes(scene, 46, { box: [[-2.3, 2.3], [0.12, 2.4], [dz + 0.3, dz + 3.0]], color: 0xffa860, opacity: 0.32,
    size: [0.008, 0.018], drift: 0.16, speed: 0.4, camera, H, seed: 9, kick: puff });

  const chain = await liveBake(renderer, scene, camera, W, H, { bokeh: { focus: 9.3, aperture: 0.0005, maxblur: 0.004 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 }, freezeShadows: true, tune: params.tune || {} });

  // report mode: projected pixel positions of door landmarks (to measure the jolt)
  const LM = { knob: () => knob.getWorldPosition(new THREE.Vector3()), peep: () => leaf.localToWorld(new THREE.Vector3(0, 5.55, 0.2)),
    latchMid: () => leaf.localToWorld(new THREE.Vector3(1.9, 4.0, 0.15)), topR: () => leaf.localToWorld(new THREE.Vector3(1.9, 7.92, 0.15)),
    topL: () => leaf.localToWorld(new THREE.Vector3(-1.9, 7.92, 0.15)), slot: () => leaf.localToWorld(new THREE.Vector3(0, 2.55, 0.2)) };
  function report(t) {
    scene.updateMatrixWorld(true);
    const out = Object.entries(LM).map(([k, f]) => { const v = f().project(camera); return `${k}=(${((v.x + 1) / 2 * W).toFixed(1)},${((1 - v.y) / 2 * H).toFixed(1)})`; });
    console.error(`t=${t.toFixed(4)} ${out.join(' ')}`);
  }
  function update(t) {
    const hit = (o) => K.reduce((v, k, i) => v + KAMP[i] * impulse(t, [k], o), 0);
    // the leaf jolts in its fixed trim: latch side gives toward us about the hinge, the free top tips in, and the
    // leaf racks + hops on its hinges (the in-plane part is what reads from this camera); rings and settles in ~4 frames
    const h = hit({ freq: 7, decay: 0.055 }), h2 = hit({ freq: 7, decay: 0.055, delay: 0.006 });
    placeLeaf(-0.04 * h, 0.011 * h2, 0.0115 * h, 0.02 * h, 0.035 * h);
    // loose hardware rattles a beat longer than the slab: the knob jiggles on its spindle, the thumb-turn flicks
    const kn = hit({ freq: 10, decay: 0.075, delay: 0.003 });
    knob.position.set(knob0.x - 0.008 * kn, knob0.y + 0.026 * kn, knob0.z);
    knob.rotation.z = 0.05 * hit({ freq: 8, decay: 0.06 });
    if (boltTurn) boltTurn.rotation.z = 0.38 * hit({ freq: 9, decay: 0.08, delay: 0.01 });
    // the flap is hung loose: it clatters OUT (toward us) and drops back onto the slot frame
    const fl = Math.max(0, hit({ freq: 6, decay: 0.07, delay: 0.012 }));
    flapPivot.rotation.x = -0.09 * fl;
    // the strip flares on the hit, dips as the leaf rebounds, settles
    const f = Math.max(0.55, 1 + 0.75 * hit({ freq: 5, decay: 0.06 }));
    strip.material.emissiveIntensity = base.strip * f;
    rect.intensity = base.rect * f; stripLight.intensity = base.spot * f; bounce.intensity = base.bounce * (1 + (f - 1) * 0.8);
    pool.material.color.copy(base.pool).multiplyScalar(1 + (f - 1) * 0.7);
    halo.material.color.copy(base.halo).multiplyScalar(f);
    // the wall shakes the coat hooks: slow damped swing along the wall, a little away from it
    jackets.forEach((j, i) => {
      j.rotation.x = swing(t, K, { amp: 0.022 - i * 0.006, freq: 1.05 + i * 0.12, decay: 0.75, delay: 0.035 + i * 0.02 });
      j.rotation.z = -swing(t, K, { amp: 0.007, freq: 1.3, decay: 0.5, delay: 0.05 });
    });
    dustTop(t);
    motes(t);
    if (params.report) report(t);
    chain.render();
  }
  update(0);
  return { scene: chain.scene, camera: chain.camera, update, motionBlur: params.mb ?? 2, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.2 };
}
