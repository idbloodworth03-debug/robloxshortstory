// S17 (0:41.9-0:46.4, 4.5 s = 135 frames): low close-up at floor level on the bottom edge of the SHUT closet door.
// Approved storyboard frames: START: the torn strip of yellowed lined paper is already half out of the black gap under
// the closet door; at its far end, just inside the pitch-black gap and barely visible, one long putty-gray fingertip
// touches it. END: the strip has slid out across the lit boards toward the camera and lies still; the fingertip has
// withdrawn into the dark. Everything except the single fingertip stays hidden in the solid black gap; the fingertip
// never enters the light. LIGHT: a white phone-flashlight beam from off-camera (Milo, behind-left of camera) lights the
// floor and the paper; the gap under the door stays black. Strip under the front door: OFF. Closet: SHUT.
// Screen direction: the camera is low in the hallway, near the closet wall, looking at the closet's bottom edge (+x);
// the front door is off-frame left (-z), the living room off-frame right (+z). Storyboard cheat: the closet leaf is
// lifted a little so the gap under it reads on a phone.
//
// MOTION PLAN (local time / frame; events from edit/timeline.json; B23 0.0-2.7 "Now something slides out from under
// the closet door.", B24 2.7-4.5 "The other half of rule eight."):
//   0.00-0.30  stillness: the strip half out, the fingertip resting on its far end in the dark. Only the beam trembles
//              (Milo's hand) and a few motes hang in it.
//   0.30-0.55  anticipation: the fingertip presses down on the paper and draws back a hair (the paper creeps 4 mm in).
//   0.55 f17   PAPER-STARTS: the strip starts sliding out toward the camera, pushed by the fingertip (it rides on the
//              paper's far end and never leaves the gap). Stick-slip push: a slow start, then an uneven steady scrape
//              (small speed pulses), the paper bowing up a hair near the gap where the finger shoves it.
//   0.70       Milo flinches off-camera: the beam jerks a little and settles (no camera move).
//   2.50 f75   PAPER-STOPS: the strip stops dead (a short skid, settled within 2 frames); the fingertip lifts off and
//              withdraws back into the black (2.50-3.05), fading out as it goes deeper; the bow relaxes.
//   2.755 f83  PAPER-FLUTTER: the strip's free outer end lifts and ripples (air from the gap), settling by ~3.2.
//   2.75-4.50  B24, "the other half of rule eight": a slow push-in onto the scrap lying still (about 125%, the edit
//              note's punch-in done in camera), the focus easing onto the scrap: faint pencil scribble along its ruled
//              line shows there is writing, soft and far too small to read. The beam keeps its tremble.
//   camera: static until 2.75, then the eased push-in. No shake. Framed ~160 px higher than the storyboard aim (a
//              0.1 rad tilt down) so the strip slides above the caption band; the push-in ends with the scrap above it.
// Motion blur: 2 sub-frames during the slide, the stop and the flutter; 1 elsewhere.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { canvasTexture } from '../../lib/materials.js';
import { openClosetInterior, fixClosetBaseboard, nightBase, nightEnv, metalEnv, closetGap, darkenCeiling, floors, softSpot, guestFingertip, debugCamera, report } from '../../lib/helpers-g4.js';
import { liveBake, track, wobble, envelope, remap, clamp01, EASE, lerp, motes, coneLight } from '../../lib/anim-g4.js';

const T_START = 0.55, T_STOP = 2.5, T_FLUTTER = 2.755, T_PUSH = 2.75;

// Scene-local torn strip (PROP LOCK: TORN STRIP), the other half of S04's note tear: helpers-g1 makeTornNote cuts its
// tear with a seeded random walk (seed 11, amp 16) and a pale fibrous band along it. The same seeded profile cuts this
// strip's top edge, so the two halves match. Long axis along local x; the torn edge faces local -z.
// scribble: faint pencil loops along the ruled line (writing that is there, never letters, never readable).
function tornStrip({ w = 1.5, d = 0.4, seed = 11, amp = 16, base = 22, scribble = true } = {}) {
  let sd = seed; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const pts = []; let drift = 0;
  for (let x = 0; x <= 512; x += 6 + Math.floor(rnd() * 10)) { drift = drift * 0.7 + (rnd() - 0.5) * amp; pts.push([x, base + drift + (rnd() - 0.5) * amp * 0.6]); }
  pts.push([512, base + (rnd() - 0.5) * amp]);
  const tex = canvasTexture(1024, 256, (g, cw, ch) => {
    g.save(); g.scale(cw / 512, ch / 128);
    g.fillStyle = '#e6d6a0'; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(150,115,55,${0.04 + (i % 4) / 60})`; g.beginPath(); g.arc((i * 89) % 512, (i * 41) % 128, 12 + (i % 5) * 5, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(95,125,175,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 86); g.lineTo(512, 86); g.stroke();
    g.strokeStyle = 'rgba(205,95,95,0.42)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.stroke();
    if (scribble) { // pencil loops sitting on the ruled line: the tail end of a handwritten line, no letterforms
      let s2 = 77; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };
      g.filter = 'blur(1.6px)'; g.strokeStyle = 'rgba(58,62,86,0.34)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round';
      let x = 84;
      while (x < 420) {
        const n = 3 + Math.floor(r2() * 4); // a "word": a run of loops
        g.beginPath(); g.moveTo(x, 82);
        for (let k = 0; k < n; k++) {
          const hgt = 9 + r2() * 10 + (r2() < 0.18 ? 10 : 0), wd = 5 + r2() * 5;
          g.bezierCurveTo(x + wd * 0.2, 82 - hgt, x + wd * 1.1, 82 - hgt * 1.05, x + wd * 0.65, 82 - hgt * 0.4);
          g.bezierCurveTo(x + wd * 0.4, 82 + 2, x + wd * 1.0, 83, x + wd * 1.3, 81);
          x += wd * 1.25;
        }
        g.stroke();
        x += 9 + r2() * 9;
      }
      g.filter = 'none';
    }
    g.strokeStyle = 'rgba(250,244,222,0.9)'; g.lineWidth = 6; g.lineJoin = 'round';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y + 3) : g.moveTo(x, y + 3))); g.stroke();
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, 0);
    pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(512, 0); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.restore();
  });
  tex.anisotropy = 16;
  const geo = new THREE.PlaneGeometry(w, d, 32, 6);
  const p = geo.attributes.position;
  const base0 = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2); base0[i] = 0.012 * x * x + 0.006 * Math.sin(x * 3); p.setZ(i, base0[i]); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, roughness: 0.85, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.castShadow = true;
  const g = new THREE.Group(); g.add(m); g.name = 'TORN_STRIP';
  g.userData = { mesh: m, base0, w, d };
  return g;
}

// The strip's travel along its slide direction (0 at rest, SLIDE at the stop): a pure function of t, integrated from a
// stick-slip speed profile (slow start, uneven scrape, dead stop with a 2-frame skid).
function slideAt(t, SLIDE) {
  const pre = -0.004 * EASE.inOut(remap(t, 0.3, 0.5)) * (1 - EASE.inOut(remap(t, 0.5, 0.62))); // anticipation creep in
  if (t <= T_START) return pre;
  const v = (u) => { // speed shape over the push (u 0..1)
    const ramp = EASE.smooth(clamp01(u / 0.16));
    const pulse = 1 + 0.38 * Math.sin(2 * Math.PI * 4.6 * u + 0.4) * Math.sin(2 * Math.PI * 1.3 * u + 1.1) + 0.12 * Math.sin(2 * Math.PI * 9.1 * u);
    const end = 1 - EASE.in(clamp01((u - 0.975) / 0.025));
    return Math.max(0.05, ramp * pulse * end + 0.02);
  };
  const N = 240, integ = (u1) => { let s = 0; const du = u1 / N; for (let i = 0; i < N; i++) s += v((i + 0.5) * du) * du; return s; };
  const total = integ(1);
  const u = remap(t, T_START, T_STOP);
  return pre + SLIDE * integ(u) / total;
}

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.2, fog: 0.008 });
  const env = nightEnv(renderer, scene, { intensity: 0.18, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false }); // closet SHUT, strip OFF
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;
  fixClosetBaseboard(apt);
  const gap = closetGap(apt, 0.26);
  openClosetInterior(apt); // pure black, with real depth, inside the gap (and behind the slats)
  scene.updateMatrixWorld(true);
  const leafFront = CL.x - 0.02 - 0.05 - 0.08; // world x of the leaf's front face (hallway side)

  // ---- the torn strip: half out of the gap at t=0, slid out toward the camera by the stop
  const strip = tornStrip({ w: 1.5, d: 0.4 });
  const ang = 0.3; // the strip comes out turned a little toward the camera (0.3 rad off the door's normal)
  const dir = new THREE.Vector3(-Math.cos(ang), 0, Math.sin(ang)); // outward along the strip, toward the camera
  strip.rotation.y = Math.atan2(-dir.z, dir.x); // the strip's long axis (local x) along dir
  const SLIDE = params.slide ?? 0.33;
  const inner0 = new THREE.Vector3(leafFront + 0.55, 0.012, CL.z + 0.85); // its far end, deep under the leaf at t=0
  scene.add(strip);
  const sm = strip.userData.mesh, sgeo = sm.geometry, spos = sgeo.attributes.position, sbase = strip.userData.base0;

  // ---- the fingertip: lying on the boards inside the black gap, its rounded tip on the strip's far end
  const tip = guestFingertip({ level: 0.11, segs: 3 });
  const tipYaw = Math.atan2(-dir.z, dir.x) + Math.PI; // in line with the strip: pushing it out
  // it fades into the dark the deeper it goes: the tip segment is the one faint gray shape, the knuckles sink into black
  const tipParts = tip.children.map((c) => {
    const seg = Math.floor(c.position.x / 0.45);
    c.geometry.computeBoundingBox(); const bb = c.geometry.boundingBox;
    const k = 0.11 * Math.pow(0.35, seg) * (bb.max.x - bb.min.x < 0.08 ? 0.45 : 1);
    c.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa9a59c).multiplyScalar(k), fog: false });
    return { c, base: c.material.color.clone() };
  });
  scene.add(tip);

  // ---- light: the phone flashlight from behind-left of the camera (Milo), lighting the boards and the paper
  const flashPos = new THREE.Vector3(0.2, 2.2, -6.4), flashTgt = new THREE.Vector3(CL.x - 1.6, 0, CL.z + 0.9);
  const flash = softSpot(scene, { intensity: 30, distance: 14, angle: 0.3, penumbra: 0.8, decay: 1.4, pos: flashPos, target: flashTgt, mapSize: 2048, bias: -0.0004, normalBias: 0.005 });
  // the pool on the boards bounces a little neutral light onto the bottom rail and lowest louvers
  const bounce = new THREE.RectAreaLight(0xf2ead8, 0.5, 1.6, 1.2);
  bounce.position.set(CL.x - 1.0, 0.04, CL.z + 0.85 + 0.3); bounce.lookAt(CL.x, 0.9, CL.z + 0.85 + 0.3); scene.add(bounce);
  const cold = new THREE.RectAreaLight(0x5a6c9e, 3.5, 5, 3);
  cold.position.set(0.5, 4.0, -6.5); cold.lookAt(CL.x, 1.0, CL.z); scene.add(cold);

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.4; f.material.envMapIntensity = 0.4; }

  // The storyboard aim, then tilted 0.1 rad down and 0.05 rad right (everything ~160 px higher, ~80 px left) so the
  // sliding strip and the fingertip play ABOVE the edit's caption band (y 1150-1270) and mostly clear of the right
  // platform-UI column; the B24 push-in adds 0.05 rad more tilt and 0.06 more yaw so it ends with the scrap centred
  // above the band (paper centroid y ~960 on the last frame).
  const CAM_TILT = params.ct ?? 0.1, CAM_TILT_END = params.ct2 ?? 0.05, CAM_YAW = params.cy ?? 0.05, CAM_YAW_END = params.cy2 ?? 0.06;
  const camera = new THREE.PerspectiveCamera(62, W / H, 0.02, 200);
  const camBase = new THREE.Vector3(1.3, 0.45, -7.35), lookBase = new THREE.Vector3(3.4, 0.15, -7.55);
  camera.position.copy(camBase); camera.lookAt(lookBase);
  const centerEnd = inner0.clone().addScaledVector(dir, SLIDE + 0.75);
  report(params, camera, W, H, { inner0, centerEnd, leafBottom: new THREE.Vector3(leafFront, gap, CL.z) });
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(CL.x, 0.3, CL.z), camera);

  // a few motes hanging low in the beam
  const beamLit = coneLight(flashPos, flashTgt, { angle: 0.34, penumbra: 0.8, range: 10 });
  const dust = motes(scene, 26, { box: [[1.9, 3.3], [0.08, 1.1], [-8.2, -6.9]], size: [0.004, 0.009], opacity: 0.55, drift: 0.05, speed: 0.3, rise: 0.008, camera, H, seed: 17, light: beamLit, color: 0xe8ecff });

  // ---- the state for time t (pure: everything set from stored bases every call)
  const inner = new THREE.Vector3(), tipPos = new THREE.Vector3(), look = new THREE.Vector3(), center = new THREE.Vector3();
  const hw = 0.75; // strip half length
  function setState(t) {
    // strip travel
    const s = slideAt(t, SLIDE);
    inner.copy(inner0).addScaledVector(dir, s);
    center.copy(inner).addScaledVector(dir, hw);
    strip.position.copy(center);
    // strip shape: the base curl + a bow near the gap while it is shoved + the flutter of the free end after the stop
    const shove = EASE.smooth(remap(t, T_START, T_START + 0.3)) * (1 - EASE.out(remap(t, T_STOP, T_STOP + 0.12)));
    const df = t - (T_FLUTTER - 0.3 / fps);
    const fl = df > 0 && df < 1.2 ? (1 - Math.exp(-df / 0.03)) * Math.exp(-df / 0.2) : 0;
    for (let i = 0; i < spos.count; i++) {
      const xn = spos.getX(i) / hw, yn = spos.getY(i) / 0.2; // -1 (far end, in the gap) .. 1 (free end); across
      let z = sbase[i];
      // bow: a soft hump about a third of the way out from the far end (where the finger shoves it)
      z += 0.012 * shove * Math.exp(-((xn + 0.45) ** 2) / 0.08) * (0.85 + 0.15 * Math.sin(2 * Math.PI * 3 * t));
      // flutter: the free end lifts and ripples along its length, a little more on the torn side
      const reach = clamp01((xn + 0.1) / 1.1) ** 1.6;
      z += fl * reach * (0.05 * Math.cos(2 * Math.PI * 3.4 * df - 1.2 * (xn + 1)) + 0.012) * (1 + 0.25 * yn);
      spos.setZ(i, Math.max(sbase[i] - 0.002, z));
    }
    spos.needsUpdate = true; sgeo.computeVertexNormals();

    // fingertip: rides the far end while pushing (pressing on the anticipation), lifts off and withdraws at the stop
    const press = EASE.inOut(remap(t, 0.3, 0.5)) * (1 - EASE.inOut(remap(t, 0.55, 0.75)));
    const wd = EASE.inOut(remap(t, T_STOP + 0.02, T_STOP + 0.55)); // withdraw 0..1
    const lift = 0.025 * EASE.out(remap(t, T_STOP, T_STOP + 0.12)) * (1 - EASE.inOut(remap(t, T_STOP + 0.3, T_STOP + 0.55)));
    tipPos.copy(inner).addScaledVector(dir, 0.07 - 0.06 * press - 0.7 * wd);
    tipPos.y = 0.062 - 0.006 * press + lift;
    tip.position.copy(tipPos);
    tip.rotation.set(0, tipYaw + 0.03 * Math.sin(2 * Math.PI * 0.7 * t) * (1 - wd), 0.02 * press - 0.03 * EASE.out(remap(t, T_STOP, T_STOP + 0.15)) * (1 - wd));
    const vis = 1 - EASE.in(remap(t, T_STOP + 0.15, T_STOP + 0.55)); // fades into the black as it goes deeper
    tip.visible = vis > 0.01;
    for (const p of tipParts) p.c.material.color.copy(p.base).multiplyScalar(vis);

    // Milo's hand: a small tremble in the beam, a flinch when the paper moves
    const flinch = envelope(t, T_START + 0.15, 0.25, { attack: 0.04 });
    flash.target.position.copy(flashTgt).add(new THREE.Vector3(0.05 * wobble(t, 1, 5.5) + 0.12 * flinch, 0, 0.05 * wobble(t, 2, 4.7) - 0.18 * flinch));
    flash.position.copy(flashPos).add(new THREE.Vector3(0, 0.015 * wobble(t, 3, 4) + 0.05 * flinch, 0.012 * wobble(t, 4, 3.6)));
    flash.intensity = 30 * (1 + 0.025 * wobble(t, 5, 2.2));
    flash.target.updateMatrixWorld();

    // camera: static, then the slow push-in onto the scrap ("the other half of rule eight")
    const pk = EASE.inOut(remap(t, T_PUSH, 4.5)) * 0.85 + 0.15 * remap(t, T_PUSH, 4.5);
    camera.position.copy(camBase).lerp(centerEnd, 0.15 * pk);
    camera.position.y = lerp(camBase.y, 0.4, pk);
    look.copy(lookBase).lerp(new THREE.Vector3(centerEnd.x + 0.25, 0.06, centerEnd.z - 0.05), 0.55 * pk);
    camera.fov = lerp(62, 55, pk);
    camera.lookAt(look);
    camera.rotateY(-(CAM_YAW + CAM_YAW_END * pk));
    camera.rotateX(-(CAM_TILT + CAM_TILT_END * pk));
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(center.clone().addScaledVector(dir, lerp(0, -0.25, pk)));
    dust(t);
  }
  let live = null;
  setState(0);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(center), aperture: params.ap ?? 0.003, maxblur: 0.008 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 }, fps });

  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.2,
    update(t) {
      const moving = (t > T_START - 0.05 && t < T_STOP + 0.15) || (t > T_FLUTTER - 0.05 && t < T_FLUTTER + 0.6);
      live.frame(t, setState, params.mb ?? (moving ? 2 : 1));
    },
  };
}
