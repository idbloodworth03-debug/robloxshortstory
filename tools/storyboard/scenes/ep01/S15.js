// S15 (0:36.0-0:38.7): wide low-angle POV of someone lying on the entry-hallway floor, static locked-off camera.
// START FRAME: the front door is at the end of the hallway and the white slatted closet door is close by on the right
// wall in the foreground, standing open a crack with pure darkness in the gap. Only the two doors, the walls and the
// floor are in frame (no people). LIGHT: only the warm orange strip under the front door (the two foot shadows are
// still in it: the Guest is at the front door until the light dies at 0:39.53); a faint cold sliver of moonlight falls
// across the closet door so its dark gap reads.
// Set: the complete hallway: off-white walls, baseboards, the ceiling with its switched-off light, the coat hooks with
// the two jackets on the left wall, the sneakers kicked to the walls by the tackle (the shoe mat is gone, as in S14).
//
// ANIMATION PLAN (81 f, 2.7 s; local frame = round(t * 30); pure function of t). Camera locked off (the edit shakes
// the whole frame on both knocks); the physical reaction happens in the set:
//  f 0      knock-7 ON the first frame: the front door's leaf is already at full jolt (pushed into the room, racked a
//           hair in its frame), then rattles out over ~0.3 s; the brass mail-slot flap jumps and chatters; the light
//           under the door flares (+60 %, decays in ~0.1 s) and flickers as the leaf settles; a puff of threshold
//           dust kicks up into the strip light and drifts toward the lens; grit sifts down from the head trim.
//  f 16     knock-8: the same, a touch harder (hit placed ON frame 16 = 0.533 s: the sound at 0.55 s falls between
//           frames 16 and 17, and the picture must not wait for frame 17).
//  f 26-80  "Two knocks. Two is legal." Everything goes completely still: the door settles, the dust sinks and
//           fades; only a few motes drift through the moonlight sliver on the closet, and the bulb behind the front
//           door breathes its faint 2-3 % flicker. The closet stays open a crack (pure dark gap) and never moves.
//  The right foot shadow keeps the place it shifted to in S14a (continuity S14a -> S15 -> S14b).
//  Motion blur: 2 sub-frames while the leaf rattles (f 0-9, f 16-25), 1 on the hold.
//  Framing: tilted ~3.5 degrees up from the storyboard (look y 3.6 vs 3.0) so the strip under the door sits at y ~1310,
//  below the caption band (y 1150-1270, 'TWO KNOCKS' / 'TWO IS LEGAL'), as S14 does.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { brass } from '../../lib/materials.js';
import { nightBase, nightEnv, metalEnv, closetVoid, doorGap, floorPool, gapHalo, darkenCeiling, entryProps, floors, sliverTexture } from '../../lib/helpers-g3.js';
import { liveBake, impact, flare, noise1, doorLeaf, keep, reset, motes, knockDust, burst, pointScale, sliverSampler, grainOverlay } from '../../lib/anim-g3.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22365e, ground: 0x0b0705, hemi: 0.25, fog: 0.014 });
  const env = nightEnv(renderer, scene, { intensity: 0.22, warm: 1.2 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true }); // closet still open a crack
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x6a6660);

  const { mat, shoes } = entryProps(apt);
  if (mat) mat.visible = false; // kicked out of the hall by the tackle (as in S14)
  [[-3.0, 1.2, 0.5], [-2.6, 2.2, -0.3], [2.75, 1.0, -0.4], [3.05, 2.1, 0.2]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.set(x, 0.24, LAYOUT.door.z + dz); shoes[i].rotation.y = ry; }
  });

  // the light under the front door, with the two still foot shadows far apart in it (the right one where it shifted
  // its weight in S14a: rolled in toward the middle and spread, inner edge 1.07 -> 0.85, outer edge 1.73 -> 1.62)
  const feet = [{ x: -1.42, w: 0.62 }, { x: 1.235, w: 0.77 }]; // the right foot exactly as S14a leaves it
  const gap = doorGap(scene, apt, { level: 1, feet, glow: 4.5, rect: 7 });
  // its penumbra on the sill stays a touch deeper after the weight came down (as S14a / S14b: opacity 0.65)
  for (const o of gap.group.children) if (o.geometry && o.geometry.type === 'PlaneGeometry' && o.material.opacity === 0.55 && o.position.x > 0) { o.material = o.material.clone(); o.material.opacity = 0.65; }
  const pool = floorPool(scene, { strength: 0.85, length: 7.5, width: 7.2, soft: 0.16, notches: feet, notchDepth: 0.9 });
  const halo = gapHalo(scene, { strength: 0.6, width: 5.4, height: 0.8, feet });
  const bounce = new THREE.RectAreaLight(0xff8a3a, 0.6, 3.6, 1.6);
  bounce.position.set(0, 0.05, LAYOUT.door.z + 1.2); bounce.lookAt(0, 1.2, LAYOUT.door.z);
  scene.add(bounce);
  const base = { back: gap.back.material.color.clone(), sill: gap.sill.material.color.clone(), pool: pool.material.color.clone(), halo: halo.material.color.clone(), lines: gap.lines.map((l) => l.intensity) };

  // the faint cold sliver of moonlight across the closet door (through the living-room blinds, behind the POV)
  const moon = new THREE.SpotLight(0xa9c2ff, 60, 30, 0.12, 0.3, 1.0);
  moon.position.set(-7.5, 7.5, 1.5);
  moon.target.position.set(LAYOUT.closet.x, 3.9, LAYOUT.closet.z + 1.45);
  const SLIVER = { width: 0.2, soft: 0.6, angle: -0.1, length: 0.9 };
  moon.map = sliverTexture(SLIVER);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);
  const cold = new THREE.RectAreaLight(0x5a6c9e, 1.5, 6, 5);
  cold.position.set(-1.0, 6.5, -2.0); cold.lookAt(0.5, 2.5, -12);
  scene.add(cold);
  apt.traverse((o) => { if (o.isMesh && Math.abs(o.position.y - LAYOUT.wallH) < 1e-3 && o.geometry.type === 'PlaneGeometry') { o.material.emissive = new THREE.Color(0x10162a); } });
  for (const o of apt.children) if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.position.y > LAYOUT.wallH - 0.1 && o.position.z < LAYOUT.hall.zOpen) {
    if (!params.dome) { o.visible = false; continue; }
    o.scale.set(0.85, 0.32, 0.85);
    o.material = new THREE.MeshStandardMaterial({ color: 0x8a8c96, roughness: 0.5, emissive: new THREE.Color(0x1c2238) });
  }
  metalEnv(scene, env, 3.0);
  for (const f of floors(apt)) {
    f.material.roughness = 0.32; f.material.envMapIntensity = 0.6;
    f.material.emissive = new THREE.Color(0.4, 0.55, 1.5); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = 0.22;
  }
  const slotBrass = brass(); slotBrass.metalness = 0.55; slotBrass.roughness = 0.42; slotBrass.envMap = env; slotBrass.envMapIntensity = 2.5;
  const door = apt.userData.door;
  door.userData.flapPivot.traverse((o) => { if (o.isMesh) o.material = slotBrass; });
  // the moving leaf (slab, panels, knob, deadbolt, peephole, mail slot) inside its fixed trim
  const leaf = keep(doorLeaf(door));
  const flapPivot = keep(door.userData.flapPivot);

  // ---- knocks and their dust
  const KNOCKS = [0, 16 / 30]; // knock-7 f0, knock-8 f16
  const HIT = 0.006; // the hit leads the frame time by a hair (> half the blur shutter): every sub-frame sees it, near its peak
  const Z = LAYOUT.door.z, warmAt = (p) => { // how much of the strip's light reaches a point near the door
    const dz = Math.max(0, p.z - Z), k = Math.exp(-dz / 1.6) * Math.exp(-p.y / 0.9) * (Math.abs(p.x) < 1.95 ? 1 : 0.35);
    return k;
  };
  let level = 1;
  const LEAD = KNOCKS.map((k) => k - HIT); // every sub-frame of the knock frame sees the hit
  const puff = burst(scene, LEAD, {
    n: 44, min: [-1.85, 0.01, Z + 0.32], max: [1.85, 0.08, Z + 0.45], vel0: [-0.15, 0.25, 0.2], vel1: [0.15, 0.9, 1.0], drag: 3.2, sink: 0.08,
    life: 1.9, size: 0.05, seed: 17, spread: 0.015,
    light: (p) => { const k = level * warmAt(p); return [2.6 * k + 0.03, 1.3 * k + 0.04, 0.5 * k + 0.07]; },
  });
  const grit = knockDust(scene, LEAD, {
    n: 48, x0: -1.9, x1: 1.9, y: LAYOUT.door.h + 0.25, z: Z + 0.45, dz: 0.2, size: 0.042, seed: 23, life: 1.5, spread: 0.06,  // final QA: visible
    light: (p) => { const k = level * warmAt(p); return [0.16 + 2.2 * k, 0.15 + 1.1 * k, 0.17 + 0.45 * k]; },
  });
  // a few motes drifting through the moonlight sliver on the closet (lit only inside the sliver)
  const inSliver = sliverSampler(moon, SLIVER);
  const L = LAYOUT.closet;
  const moonDust = motes(scene, {
    n: 70, min: [L.x - 0.65, 2.6, L.z - 0.6], max: [L.x - 0.12, 5.4, L.z + 2.4], size: 0.03, seed: 31, speed: [-0.01, -0.035, 0.02], wobble: 0.06,
    light: (p) => { const k = inSliver(p); return [0.85 * k, 0.95 * k, 1.3 * k]; },
  });

  // low on the boards at the hallway mouth, near the left wall, looking down the hall toward the door and the closet
  const camera = new THREE.PerspectiveCamera(92, W / H, 0.05, 200);
  camera.position.set(-2.6, 0.6, -3.3);
  camera.lookAt(2.2, params.ly ?? 3.6, -11.4);
  const focus = camera.position.distanceTo(new THREE.Vector3(L.x, 2.5, L.z));
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0006, maxblur: 0.004 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.82 }, scale: params.scale ?? 0.75 });
  for (const p of [puff, grit, moonDust]) pointScale(p.points, live, camera);

  function setState(t) {
    // ---- the leaf: full jolt on each knock frame (pushed into the room, shoved toward the latch, racked), damped rattle
    reset(leaf); reset(flapPivot);
    const j = impact(t, KNOCKS, { amp: 1, freq: 11, decay: 0.06, lead: HIT });
    const hard = impact(t, [KNOCKS[1]], { amp: 0.25, freq: 11, decay: 0.06, lead: HIT }); // the second knock is a touch harder
    const jj = j + hard;
    leaf.position.z += 0.12 * jj;
    leaf.position.x += 0.055 * jj;
    leaf.position.y += 0.015 * Math.abs(jj);
    leaf.rotation.z = -0.011 * jj; // racks a hair in its frame
    leaf.rotation.y = 0.006 * jj; // latch side swings in on the hinge
    // the brass flap jumps up on the hit and chatters back down
    const fj = impact(t, KNOCKS, { amp: 1, freq: 16, decay: 0.07, lead: HIT });
    flapPivot.rotation.x = -0.16 * Math.abs(fj) - 0.03 * Math.max(0, flare(t, KNOCKS, { decay: 0.12, lead: HIT }));
    // ---- the light under the door: flares as the leaf jumps, flickers while it settles; faint bulb breathing after
    const fl = flare(t, KNOCKS, { decay: 0.09, lead: HIT });
    const chatter = 0.12 * Math.abs(impact(t, KNOCKS, { amp: 1, freq: 19, decay: 0.08, lead: HIT }));
    const breathe = 1 - 0.025 * (0.5 + 0.5 * noise1(t, 3, 7)) - 0.012 * Math.max(0, noise1(t, 8, 19));
    level = breathe * (1 + 0.6 * fl - chatter);
    gap.back.material.color.copy(base.back).multiplyScalar(level);
    gap.sill.material.color.copy(base.sill).multiplyScalar(level);
    gap.lines.forEach((l, i) => { l.intensity = base.lines[i] * level; });
    pool.material.color.copy(base.pool).multiplyScalar(level);
    halo.material.color.copy(base.halo).multiplyScalar(0.85 + 0.15 * level + 0.25 * fl);
    bounce.intensity = 0.6 * level;
    puff.update(t); grit.update(t); moonDust.update(t);
  }
  const blurAt = (t) => ((t >= 0 && t < 0.31) || (t >= 0.53 && t < 0.86) ? 2 : 1);
  const update = (t, info) => { if (info && info.renderer) info.renderer.toneMappingExposure = 1.25; live.frame(t, setState, blurAt(t)); };
  update(params.time ?? 0);
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0, vignette: 0.6 }, overlay: grainOverlay(0.06, { seed: params.segment ?? 'S15' + (params.seg ?? '') }), exposure: 1.25 };
}
