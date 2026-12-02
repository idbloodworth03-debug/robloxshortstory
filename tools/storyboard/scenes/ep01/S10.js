// S10 (a: 0:23.2-0:25.6, 72 frames, DOOR-MOM; b: 0:29.5-0:31.5, 60 frames, DOOR-BRODY): low angle from the hallway
// floor up at the front door's mail slot, static. Look = the approved storyboard (S10.png closed, S10-end.png open): the
// whole door, its trim, the hallway walls and ceiling in frame, the shoe mat glowing at the bottom edge, the slot at
// frame centre. Light: warm orange hallway light leaking under the door; everything else dark. The closet (off-screen)
// is still open a crack. params.seg 'b' is the second use: a tighter angle (the old 115% punch-in, done in camera) that
// creeps in a little further while the door talks in Brody's voice.
//
// The flap is the door's MOUTH. MOTION PLAN (local frames; ev(f) keys a beat 0.3 frame early so it is fully in on f):
//  a  f0-1   flap shut, still.             b  f0-1   flap shut, still.
//     f2     FLAP-UP-1: it starts to lift     f2     FLAP-UP-2: it starts to lift
//            by itself (the squeak): the latch lets go and it POPS open ~15 deg between f1 and f2 (an instant
//            unlatch, so f2 shows a crisp dark gap + warm lip and f1 shows nothing), settles back a little, hangs a beat
//            (the rusty hitch), then lifts slowly, open a few cm by ~f19, a small settle;
//            darkness behind it, a thin warm rim of corridor light leaking around the edges of the slot, a dim warm
//            spill on the mat below. While the voice talks, the flap trembles very slightly with each word (it
//            breathes the words) and a few warm motes puff out of the slot on each word.
//     f66    it lifts a hair (released),  b  f43    the same,
//     f69    FLAP-DOWN-1: it SLAMS shut:      f46    FLAP-DOWN-2: it slams shut (CLACK on that frame),
//            two little metal rebounds over ~4 frames, then still; the rim light and the spill die with it, and the
//            last breathed motes fade out as it drops (none left hanging on the shut flap).
// Word times (audio/word_times.json as of the 15:59 timeline, local to each segment) drive the tremble and the puffs;
// re-copy them (and the up/down frames) here if the voices change again.
// Idle life: warm motes drift low in the strip's glow. Camera static (b: a slow 4% creep in). motionBlur 3 only on
// the lift and the slam (blurGate), one render per frame elsewhere.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { brass } from '../../lib/materials.js';
import { track } from '../../lib/anim.js';
import { nightBase, nightEnvironment, stripLine, stripBounce, floorPool, stripHalo, tuneMaterials, darkenCeiling, entryProps } from '../../lib/helpers-g2door.js';
import { ev, liveBake, specks, floatingMotes, rng, lerp, clamp01, EASE, blurGate } from '../../lib/anim-g2.js';

const SEG = {
  a: { up: 2, down: 69, words: [[0.047, 0.47], [0.47, 0.91], [0.91, 1.19], [1.19, 1.51], [1.51, 1.83], [1.83, 2.03], [2.03, 2.39]] },
  b: { up: 2, down: 46, words: [[0.056, 0.205], [0.205, 0.39], [0.39, 0.75], [0.75, 0.91], [0.91, 1.07], [1.07, 1.433]] },
};

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const seg = params.seg === 'b' ? 'b' : 'a', S = SEG[seg];
  const T_UP = ev(S.up, fps), T_DOWN = ev(S.down, fps);
  const OPEN = 0.62;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1c2b4c, ground: 0x0c0705, hemi: 0.28, fog: 0.01 });
  const env = nightEnvironment(renderer, scene, { intensity: 0.2, warm: 1.4 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true, flapOpen: 0 }); // closet (off-screen) still open a crack
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  const { shoes } = entryProps(apt);
  [[-3.05, -0.4, 0.2], [-3.15, 0.5, -0.1], [3.0, -0.3, -0.15], [3.15, 0.6, 0.12]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.x = x; shoes[i].position.z += dz; shoes[i].rotation.y = ry; }
  });

  await stripLine(scene, apt, { intensity: 18, spot: 6, stripGlow: 3.0 });
  floorPool(scene, { strength: 1.3, length: 4.5, width: 6.0, soft: 0.2 });
  stripHalo(scene, { strength: 0.6, width: 5.0, height: 0.6 });
  stripBounce(scene, { intensity: 1.05, aimY: 0.7, dz: 0.8, depth: 1.2, width: 3.8 });
  tuneMaterials(scene, { metalEnv: 3.2, env, metalness: 0.7, roughness: 0.36 });
  const door = apt.userData.door;
  const { flapPivot } = door.userData;
  const slotBrass = brass(); slotBrass.metalness = 0.55; slotBrass.roughness = 0.4; slotBrass.envMap = env; slotBrass.envMapIntensity = 3.0;
  flapPivot.traverse((o) => { if (o.isMesh) o.material = slotBrass; });
  door.children.forEach((o) => { if (o.isMesh && Math.abs(o.position.y - 2.55) < 0.01 && o.position.z < 0.2) o.material = slotBrass; });
  const kiss = new THREE.PointLight(0xff9a48, 3.0, 5.5, 1.6); kiss.position.set(0.1, 0.9, LAYOUT.door.z + 2.6); scene.add(kiss);
  const cold = new THREE.RectAreaLight(0x5f7fcf, 1.4, 6, 5);
  cold.position.set(-1.5, 6.5, -6.0); cold.lookAt(0.2, 3.5, LAYOUT.door.z);
  scene.add(cold);

  // ---- the mouth's light: a thin warm rim leaking around the dark slot (behind the flap, hidden while it is shut),
  // and a dim warm spill falling through it onto the mat
  const DZ = LAYOUT.door.z + 0.16; // door group z
  const rimTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); const img = g.createImageData(256, 64);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 256; i++) {
      const u = i / 255, v = j / 63; // v = 0 top row
      const ex = Math.min(u, 1 - u) * 4.5, ey = Math.min(v, 1 - v) * 2.2; // distance to the nearest edge (normalised)
      const e = Math.max(0, 1 - Math.min(ex * 6.0, ey * 9.0));      // a thin line hugging the slot's edges
      const bottom = Math.pow(v, 18) * 0.7;                          // the corridor light catches the lower lip most
      const a = Math.min(1, Math.pow(e, 2.0) * 0.75 + bottom);
      const k = (j * 256 + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * a); img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); return t;
  })();
  const rimBase = new THREE.Color(0xff8a34).multiplyScalar(1.1);
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.28), new THREE.MeshBasicMaterial({ map: rimTex, color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  rim.position.set(0, 2.55, 0.207); door.add(rim);
  const spill = new THREE.SpotLight(0xff9448, 0, 7, 0.32, 0.85, 1.6);
  spill.position.set(0, 2.62, DZ + 0.25); spill.target.position.set(0, 0, DZ + 1.6);
  scene.add(spill, spill.target);
  const SPILL = 26;
  // the warm corridor light seen THROUGH the open slot (script: "warm light spills through"): a glowing opening behind
  // the flap (hidden while it is shut) and a small warm light just outside the slot that lights the door face below it
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, '#6a2a08'); gr.addColorStop(0.55, '#ff9a48'); gr.addColorStop(1, '#ffd29a');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 32); return new THREE.CanvasTexture(c);
  })();
  const glowBase = new THREE.Color(0xffffff).multiplyScalar(0.9);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.2), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.set(0, 2.55, 0.12); door.add(glow);
  const throughLight = new THREE.PointLight(0xff9a50, 0, 2.2, 2);
  throughLight.position.set(0, 2.52, DZ + 0.3); scene.add(throughLight);
  const THROUGH = 1.6;

  // camera: low on the boards, tilted up at the slot; b = the tighter second angle, creeping in
  const camera = new THREE.PerspectiveCamera(78, W / H, 0.05, 200);
  camera.position.set(0.35, 0.28, LAYOUT.door.z + 5.0);
  camera.lookAt(0.15, 2.7, LAYOUT.door.z);
  const FOV_A = 78, FOV_B0 = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(FOV_A / 2)) / 1.15));
  const FOV_B1 = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(FOV_A / 2)) / 1.2));

  // warm motes: drifting low in the strip glow (idle), and a few breathed out of the slot on each word
  const motes = floatingMotes(scene, 34, { box: [[-2.2, 2.2], [0.1, 1.6], [DZ + 0.4, DZ + 3.2]], color: 0xffa860, opacity: 0.3, size: [0.006, 0.014],
    drift: 0.12, speed: 0.35, camera, H, seed: seg === 'b' ? 4 : 3 });
  const R = rng(seg === 'b' ? 91 : 19), BREATH = [];
  for (const [w0] of S.words) for (let i = 0; i < 3; i++) BREATH.push({ t0: w0 + R() * 0.08, x: (R() - 0.5) * 0.8, y: 2.36 + R() * 0.05, vz: 0.4 + R() * 0.5, vy: -0.08 - R() * 0.14, vx: (R() - 0.5) * 0.25, s: 0.01 + R() * 0.008, life: 0.9 + R() * 0.7, a: 0.3 + R() * 0.35 });
  const breath = specks(scene, BREATH.length, { color: 0xff9a4c, opacity: 0.4, camera, H, additive: true, soft: 1.0 });

  const chain = await liveBake(renderer, scene, camera, W, H, { bokeh: { focus: 5.2, aperture: 0.0006, maxblur: 0.004 }, bloom: { strength: 0.5, radius: 0.5, threshold: 0.85 }, freezeShadows: true, tune: params.tune || {} });
  const focus = camera.position.distanceTo(new THREE.Vector3(0, 2.55, LAYOUT.door.z + 0.2));
  if (chain.bokehPass) chain.bokehPass.uniforms.focus.value = focus;

  // the flap angle (0 shut .. OPEN): lift with one rusty hitch + settle; word tremble; release, slam, two rebounds
  // the latch lets go: the flap CRACKS open ~9 degrees on the up frame itself (dark gap + warm lip visible on that frame),
  // hangs there a beat (the rusty hitch), then lifts slowly the rest of the way and settles
  // (the pop completes 0.05 frame after T_UP, before f2's first motion-blur sub-frame at -0.25 frame: crisp on f2)
  const lift = [[T_UP, 0], [T_UP + 0.0015, 0.42, 'linear'], [T_UP + 0.05, 0.355, 'out'], [T_UP + 0.17, 0.37, 'inOut'], [T_UP + 0.52, 1.035, 'inOut'], [T_UP + 0.68, 1.0, 'inOut']];
  const words = (t) => S.words.reduce((v, [a, b]) => v + (t < a ? 0 : t < a + 0.05 ? (t - a) / 0.05 : Math.exp(-(t - a - 0.05) / Math.max(0.08, (b - a) * 0.6))), 0);
  function flapAt(t) {
    if (t < T_UP) return 0;
    const fall0 = T_DOWN - 0.1;
    if (t < fall0) {
      const breathe = 0.012 * Math.sin(2 * Math.PI * (t - T_UP) / 1.3);
      const released = 0.04 * EASE.inOut(clamp01((t - (fall0 - 0.12)) / 0.1));
      return OPEN * track(lift, t) + clamp01((t - T_UP - 0.4) / 0.2) * (0.038 * Math.min(1.4, words(t)) + breathe) + released;
    }
    if (t < T_DOWN) { const k = (t - fall0) / 0.1; return flapAt(fall0 - 1e-6) * (1 - k * k); } // gravity: accelerates shut
    const d = t - T_DOWN; return 0.075 * Math.exp(-d / 0.035) * Math.abs(Math.sin(Math.PI * d / 0.05)); // metal rebounds
  }

  const gate = blurGate();
  function update(t, info) {
    const fast = (t > T_UP - 0.05 && t < T_UP + 0.75) || (t > T_DOWN - 0.25 && t < T_DOWN + 0.2);
    if (!gate(t, info, fast)) return;
    const a = flapAt(t);
    flapPivot.rotation.x = -a;
    const k = clamp01(a / OPEN);
    rim.material.color.copy(rimBase).multiplyScalar(Math.pow(k, 0.8) * (1 + 0.15 * Math.min(1, words(t))));
    spill.intensity = SPILL * Math.pow(k, 1.2);
    glow.material.color.copy(glowBase).multiplyScalar(Math.pow(k, 0.7) * (1 + 0.1 * Math.min(1, words(t))));
    throughLight.intensity = THROUGH * Math.pow(k, 1.1);
    if (seg === 'b') { camera.fov = lerp(FOV_B0, FOV_B1, EASE.inOut(clamp01(t / (params.dur || 2.0)))); camera.updateProjectionMatrix(); }
    motes(t);
    BREATH.forEach((p, i) => {
      const u = t - p.t0;
      if (u < 0 || u > p.life || t > T_DOWN + 0.6) { breath.set(i, 0, -50, 0, 0, 0.001); return; }
      const kk = 1 - Math.exp(-u / 0.35);
      const hush = 1 - EASE.smooth(clamp01((t - (T_DOWN - 0.14)) / 0.16)); // the mouth shuts: the breath is gone
      breath.set(i, p.x + p.vx * kk, p.y + p.vy * u, DZ + 0.24 + p.vz * kk, hush * p.a * Math.min(1, u / 0.06) * Math.pow(1 - u / p.life, 1.5), p.s * 1.3);
    });
    breath.commit();
    chain.render();
  }
  update(0);
  return { scene: chain.scene, camera: chain.camera, update, motionBlur: params.mb ?? 3, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.25 };
}
