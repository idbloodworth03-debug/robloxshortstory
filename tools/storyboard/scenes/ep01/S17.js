// S17 (0:41.9-0:46.4): low close-up at floor level on the bottom edge of the SHUT closet door, static.
// START FRAME (t=0): the torn strip of yellowed lined paper is already half out of the black gap under the closet door;
// at its far end, just inside the pitch-black gap and barely visible, one long putty-gray fingertip touches it.
// Everything except the single fingertip stays hidden in the solid black gap; the fingertip never enters the light.
// END FRAME (params.t=1, tag "end"): the strip has slid out across the lit boards toward the camera and lies still; the
// fingertip has withdrawn into the dark (gone).
// LIGHT: a white phone-flashlight beam from off-camera (Milo, behind-left of camera) lights the floor and the paper;
// the gap under the door stays black. Strip under the front door: OFF (from S16 on). Closet: SHUT.
// Screen direction: the camera is low in the hallway, near the closet wall, looking at the closet's bottom edge (+x);
// the front door is off-frame left (-z), the living room off-frame right (+z). Storyboard cheat: the closet leaf is
// lifted a little so the gap under it reads on a phone.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { canvasTexture } from '../../lib/materials.js';
import { openClosetInterior, fixClosetBaseboard, nightBase, nightEnv, metalEnv, bake, closetVoid, closetGap, darkenCeiling, floors, softSpot, guestFingertip, debugCamera, report } from '../../lib/helpers-g4.js';

// Scene-local torn strip (PROP LOCK: TORN STRIP), the other half of S04's note tear: helpers-g1 makeTornNote cuts its
// tear with a seeded random walk (seed 11, amp 16: a slow wander plus small teeth at random 6-15 px spacing) and a pale
// fibrous band along it. The same seeded profile cuts this strip's top edge, so the two halves match (the shared
// helpers-g4 floorStrip still has the old deep regular sawtooth; see the report). Long axis along local x; the torn
// edge faces local -z.
function tornStrip({ w = 1.5, d = 0.4, seed = 11, amp = 16, base = 22 } = {}) {
  let sd = seed; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const pts = []; let drift = 0;
  for (let x = 0; x <= 512; x += 6 + Math.floor(rnd() * 10)) { drift = drift * 0.7 + (rnd() - 0.5) * amp; pts.push([x, base + drift + (rnd() - 0.5) * amp * 0.6]); }
  pts.push([512, base + (rnd() - 0.5) * amp]);
  const tex = canvasTexture(512, 128, (g, cw, ch) => {
    g.fillStyle = '#e6d6a0'; g.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(150,115,55,${0.04 + (i % 4) / 60})`; g.beginPath(); g.arc((i * 89) % cw, (i * 41) % ch, 12 + (i % 5) * 5, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(95,125,175,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 86); g.lineTo(cw, 86); g.stroke();
    g.strokeStyle = 'rgba(205,95,95,0.42)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, ch); g.stroke();
    // the pale fibrous band just inside the tear (as on the note)
    g.strokeStyle = 'rgba(250,244,222,0.9)'; g.lineWidth = 6; g.lineJoin = 'round';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y + 3) : g.moveTo(x, y + 3))); g.stroke();
    // cut away everything above the tear
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, 0);
    pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(cw, 0); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
  });
  tex.anisotropy = 16;
  const geo = new THREE.PlaneGeometry(w, d, 24, 4);
  const p = geo.attributes.position; // a slight curl so it doesn't read as a decal
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2); p.setZ(i, 0.012 * x * x + 0.006 * Math.sin(x * 3)); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, roughness: 0.85, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.castShadow = true;
  const g = new THREE.Group(); g.add(m); g.name = 'TORN_STRIP';
  return g;
}

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.2, fog: 0.008 });
  const env = nightEnv(renderer, scene, { intensity: 0.18, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false }); // closet SHUT, strip OFF
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;
  fixClosetBaseboard(apt);
  const gap = closetGap(apt, params.gap ?? 0.26);
  // pure black, with real depth, inside the gap (and behind the slats)
  openClosetInterior(apt);
  scene.updateMatrixWorld(true);
  const leafFront = CL.x - 0.02 - 0.05 - 0.08; // world x of the leaf's front face (hallway side)

  // ---- the torn strip: half out of the gap (t=0), then slid out across the boards toward the camera (t=1)
  const strip = tornStrip({ w: 1.5, d: 0.4 });
  const ang = params.sa ?? 0.3; // the strip comes out turned a little toward the camera (0.3 rad off the door's normal)
  const dir = new THREE.Vector3(-Math.cos(ang), 0, Math.sin(ang)); // outward along the strip, toward the camera
  strip.rotation.y = Math.atan2(-dir.z, dir.x); // the strip's long axis (local x) along dir
  // t=0: the inner 0.55 of the strip is still under the door, its inner end just behind the leaf's front face
  const slide = (params.slide ?? 0.28) * t; // ends with its near corner still inside the frame
  const innerEnd = new THREE.Vector3(leafFront + (params.in0 ?? 0.5), 0.012, CL.z + (params.sz ?? 0.85)).addScaledVector(dir, slide); // near the knob end, so the knob-side casing sits at the right edge
  const center = innerEnd.clone().addScaledVector(dir, 0.75);
  strip.position.copy(center);
  scene.add(strip);

  // ---- the fingertip: lying on the boards inside the black gap, its tip touching the strip's inner end (t=0 only)
  if (t < 0.5) {
    const tip = guestFingertip({ level: params.fl ?? 0.1, segs: 3 });
    // points out of the gap (toward -x, slightly along the strip); the tip stays behind the leaf's front face
    // guestFingertip points along its local -x from the tip at the origin: aim it along dir (out of the gap)
    const tipPos = innerEnd.clone().addScaledVector(dir, params.fo ?? 0.07).add(new THREE.Vector3(0, 0.062, 0)); // the rounded tip resting on the paper's far end (still in the gap), pressing it
    tip.position.copy(tipPos);
    tip.rotation.y = Math.atan2(-dir.z, dir.x) + Math.PI + (params.fa ?? 0); // in line with the strip: pushing it
    // lying flat on the closet floor, it fades into the dark the deeper it goes: the tip segment is the one faint
    // gray shape (a hair of cold edge), the knuckles behind it sink into the black, so it never reads as a lit tube
    const lv = params.fl ?? 0.11, fade = params.ffade ?? 0.35;
    for (const c of tip.children) {
      const seg = Math.floor(c.position.x / 0.45); // 0 = the tip segment
      c.geometry.computeBoundingBox(); const bb = c.geometry.boundingBox;
      const k = lv * Math.pow(fade, seg) * (bb.max.x - bb.min.x < 0.08 ? 0.45 : 1); // the joint creases darker
      c.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa9a59c).multiplyScalar(k), fog: false });
    }
    scene.add(tip);
  }

  // ---- light: the phone flashlight from behind-left of the camera (Milo), lighting the boards and the paper
  const flashPos = new THREE.Vector3(params.fx ?? 0.2, params.fy ?? 2.2, params.fz ?? -6.4);
  const flash = softSpot(scene, { intensity: params.fi ?? 30, distance: 14, angle: 0.3, penumbra: 0.8, decay: 1.4,
    pos: flashPos, target: new THREE.Vector3(CL.x - 1.6, 0, CL.z + 0.9), mapSize: 2048, bias: -0.0004, normalBias: 0.005 });
  // faint cold night fill so the door's slats and frame read as blue-white shapes above the pool
  // the flashlight pool on the boards bounces a little neutral light up onto the bottom rail and lowest louvers, so the
  // leaf reads as the white closet door at floor level (the gap's interior is black and takes no light)
  const bounce = new THREE.RectAreaLight(0xf2ead8, params.bb ?? 0.5, 1.6, 1.2);
  bounce.position.set(CL.x - 1.0, 0.04, CL.z + (params.sz ?? 0.85) + 0.3); bounce.lookAt(CL.x, 0.9, CL.z + (params.sz ?? 0.85) + 0.3); scene.add(bounce);
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cf ?? 3.5, 5, 3);
  cold.position.set(0.5, 4.0, -6.5); cold.lookAt(CL.x, params.cfy ?? 1.0, CL.z); scene.add(cold);

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.4; f.material.envMapIntensity = 0.4; }

  const camera = new THREE.PerspectiveCamera(params.fov ?? 62, W / H, 0.02, 200);
  camera.position.set(...(params.cp || [1.3, 0.45, -7.35])); // low on the boards, nearly square to the door
  camera.lookAt(...(params.cl || [3.4, 0.15, -7.55])); // the strip in the middle; the leaf's bottom rail above, the knob-side casing at the right edge
  report(params, camera, W, H, { innerEnd, center, casing: new THREE.Vector3(CL.x - 0.15, 0.3, CL.z + CL.w / 2 + 0.15), baseboard: new THREE.Vector3(CL.x - 0.05, 0.2, CL.z + CL.w / 2 + 0.8), leafKnobEdgeLow: new THREE.Vector3(leafFront, 0.6, CL.z + CL.w / 2 - 0.05), leafBottom: new THREE.Vector3(leafFront, gap, CL.z), knob: new THREE.Vector3(CL.x, 3.3 + gap, CL.z + 1.15) });
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(CL.x, 0.3, CL.z), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  const focus = camera.position.distanceTo(center);
  const out2 = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.003, maxblur: 0.008 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return { ...out2, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.2 };
}
