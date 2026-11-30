// S04 (0:05.6-0:09.8, 126 frames, 4.2 s): insert close-up of the WHOLE note taped to the fridge door, static
// locked-off. A steady white phone-flashlight beam lights it; the kitchen around it is dark. Milo's tan block thumb
// lies flat across the LEFT end of the jagged torn bottom edge, his block hand just below it and the ribbed cuff of his
// charcoal hoodie sleeve running out of frame bottom-left. The paper is completely blank (faint ruled lines). Fridge
// cue: the cream door and the freezer-door seam under the note.
// Framing for the edit: the paper spans about y 260-1250 px so the rules overlay fits; captions sit at y ~1360.
// The paper and camera never move (the edit pins the rules overlay to the paper with a fixed position).
//
// ANIMATION PLAN (local time; frame = t * 30)
//   f0-f10       the thumb rests on the left end of the rip (approved frame), breathing tremor; dust motes drift
//                through the beam; the beam is steady (a hair of hand drift only).
//   f10-f95      the thumb SLIDES slowly along the rip toward the middle (eased, slightly stick-slip), riding the
//                jagged edge; the hand and sleeve travel with it, the wrist rolling a touch.
//   f90-f97      the thumb's edge meets a small torn corner hanging from the rip and bends it outward.
//   f98 (3.250)  RIP: the corner slips free and FLUTTERS, always facing the lens and never edge-on (the edit
//                snap-punches in here, so it must read on a phone):
//                  - it snaps back flat against the fridge in 2 frames (f98-f99, already moving on f98), then
//                    bounces off it twice, smaller each time (|sin| bounces, period ~8 frames, decay 0.3 s); it only
//                    ever swings OUT toward the lens, never into the fridge door;
//                  - at the same time it swings side to side in the paper's own plane like a pendulum (first to
//                    the right, away from the thumb; ~19 frames per swing, damped over ~1 s): a big, slow, fully
//                    visible motion instead of a fast flap that strobes;
//                  - its lower half lags and curls (whip), and its shadow on the fridge slides with it.
//                The thumb lifts a hair off the paper, then rests.
//   f99-f125     hold: thumb resting, small tremor; the corner settles slightly curled outward.
//   sub-frames   8 on f98 and 6 on f99 (the snap), 4 through the bounces (to f109), 3 while the swing dies out,
//                1 elsewhere.
//   Everything that matters stays inside the edit's 125 % punch-in crop (x 108-972, y 260-1800).
import * as THREE from 'three';
import { makeApartment } from '../../lib/set.js';
import { C, plastic, matte, rbox, canvasTexture } from '../../lib/materials.js';
import { nightBase, nightEnv, metalEnv } from '../../lib/helpers-g1.js';
import { liveBake, makeTornNoteG1, motes, drift, remap, smooth, inOut, clamp01, lerp } from '../../lib/anim-g1.js';

// the small torn corner: blank yellowed paper, jagged on three sides, fibrous pale rim; two segments (top, bottom)
function cornerFlap({ w = 0.2, h = 0.15, seed = 5 } = {}) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const tex = canvasTexture(128, 96, (g, cw, ch) => {
    g.fillStyle = '#e4d39c'; g.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(150,115,55,${0.04 + rnd() * 0.05})`; g.beginPath(); g.arc(rnd() * cw, rnd() * ch, 6 + rnd() * 14, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(95,125,175,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, ch * 0.42); g.lineTo(cw, ch * 0.42); g.stroke();
    // jagged outline: left side, bottom, right side (a torn tongue of paper, narrower toward the bottom)
    const pts = [[0, 0]];
    for (let y = 8; y < ch * 0.85; y += 7 + rnd() * 6) pts.push([cw * (0.04 + 0.12 * (y / ch)) + (rnd() - 0.5) * 8, y]);
    for (let x = cw * 0.18; x < cw * 0.82; x += 7 + rnd() * 6) pts.push([x, ch * (0.86 + 0.12 * Math.sin(x / cw * Math.PI)) + (rnd() - 0.5) * 8]);
    for (let y = ch * 0.85; y > 8; y -= 7 + rnd() * 6) pts.push([cw * (0.96 - 0.14 * (y / ch)) + (rnd() - 0.5) * 8, y]);
    pts.push([cw, 0]);
    g.strokeStyle = 'rgba(250,244,222,0.95)'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = '#000'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });
  const seg = (v0, v1) => { // a plane covering texture rows v0..v1 (0 = top), hanging down from its own origin
    const hh = h * (v1 - v0);
    const geo = new THREE.PlaneGeometry(w, hh); geo.translate(0, -hh / 2, 0);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - lerp(v0, v1, 1 - uv.getY(i)));
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m;
  };
  const hinge1 = new THREE.Group(), top = seg(0, 0.5), hinge2 = new THREE.Group(), bot = seg(0.5, 1);
  hinge1.add(top); hinge2.position.y = -h * 0.5; hinge1.add(hinge2); hinge2.add(bot);
  // a hidden tab above the hinge, tucked behind the paper: when the corner swings in the paper's plane, its top edge
  // slides under the tear instead of opening a dark gap below it
  const tab = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0xe4d39c, roughness: 0.9, side: THREE.DoubleSide }));
  tab.position.y = 0.04; tab.receiveShadow = true; hinge1.add(tab);
  hinge1.name = 'TORN_CORNER';
  return { root: hinge1, hinge1, hinge2 };
}

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: 0.2, sky: 0x1f3260, fog: 0.0 });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: 0.2, cold: 1.0, coldDir: [1, 0.3, 0.2] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  scene.updateMatrixWorld(true);
  const fridge = apt.userData.fridge;
  const libNote = fridge.userData.note;
  const note = makeTornNoteG1(); note.position.copy(libNote.position).add(new THREE.Vector3(0, params.ny ?? 0.3, 0)); note.rotation.copy(libNote.rotation);
  libNote.parent.add(note); libNote.visible = false; scene.updateMatrixWorld(true);
  const toWorld = (x, y, z = 0) => new THREE.Vector3(x, y, z).applyMatrix4(note.matrixWorld);
  const toLocal = (v) => v.clone().applyMatrix4(note.matrixWorld.clone().invert());
  const paperCenter = toWorld(0, 0.14);
  const tornLeft = toWorld(-0.62, -0.69);
  const surfX = paperCenter.x;
  const tear = note.userData.tearAtX;
  // a smoothed tear line (the thumb rides the jags only a little)
  const tearS = (x) => (tear(x - 0.06) + tear(x - 0.03) + tear(x) + tear(x + 0.03) + tear(x + 0.06)) / 5;

  // ---- Milo's LEFT hand + cuff + sleeve (one group), and the separate thumb lying on the paper (as approved)
  const skin = plastic(C.miloSkin);
  const dir = new THREE.Vector3(...(params.dir || [0.62, -0.5, 0.6])).normalize();
  const hw = 0.78, hl = 0.42;
  const tipC = new THREE.Vector3(surfX + 0.02, tornLeft.y - (params.hy ?? 0.56), tornLeft.z + (params.hz ?? 0.06));
  const arm = new THREE.Group(); scene.add(arm);
  const ARM_Q = (() => { const y = dir.clone(), x = new THREE.Vector3(0, 0, -1).addScaledVector(y, y.z).normalize(), z = new THREE.Vector3().crossVectors(x, y);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); })();
  arm.quaternion.copy(ARM_Q); arm.position.copy(tipC);
  const hand = rbox(hw, hl, hw, skin, 0.1); hand.position.y = hl / 2; arm.add(hand);
  const sleeveLen = 3.2;
  const cuffM = plastic(0x2e3035, { roughness: 0.7, clearcoat: 0.15 });
  const cuff = rbox(1.0, 0.32, 1.0, cuffM, 0.1); cuff.position.y = hl + 0.14; arm.add(cuff);
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.3, 1.01), matte(0x232428, 0.8)); r.position.set(-0.42 + i * 0.14, hl + 0.14, 0); arm.add(r); }
  const sleeve = rbox(1.04, sleeveLen, 1.04, plastic(C.hoodie, { roughness: 0.62, clearcoat: 0.25 }), 0.14); sleeve.position.y = hl + 0.3 + sleeveLen / 2; arm.add(sleeve);
  arm.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const thumb = rbox(params.tl ?? 0.62, 0.26, 0.2, skin, 0.09);
  const ROOT0 = tipC.clone().add(new THREE.Vector3(0, params.ry ?? 0.3, params.rz ?? 0.1));
  const TIP0 = tornLeft.clone().add(new THREE.Vector3(0, params.ty ?? 0.13, params.tz ?? -0.24));
  scene.add(thumb);

  // ---- the slide: s = how far (note-local x) the thumb has travelled along the rip
  const X0 = -0.62, S_END = params.slide ?? 0.62, RIP = 3.25;
  const slide = (t) => {
    const k = remap(t, 0.33, 3.5);
    let s = S_END * (0.15 * k + 0.85 * inOut(k));
    s += 0.012 * Math.sin(k * Math.PI * 7) * Math.sin(k * Math.PI); // stick-slip
    return s;
  };
  // where the thumb crosses the tear line at a given slide (note-local x), for placing the corner
  const crossX = (s) => {
    const a = toLocal(ROOT0), b = toLocal(TIP0);
    let best = 0, bd = 1e9;
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = lerp(a.x, b.x, u) + s, y = lerp(a.y, b.y, u); const dd = Math.abs(y - tearS(x)); if (dd < bd) { bd = dd; best = x; } }
    return best;
  };
  const FLAP_W = 0.26, FLAP_H = 0.2;
  const flapX = crossX(slide(RIP)) + 0.13 + FLAP_W / 2; // its left edge just ahead of the thumb when it slips free
  const flap = cornerFlap({ w: FLAP_W, h: FLAP_H });
  flap.root.position.set(flapX, tearS(flapX) + 0.018, -0.004); // hinge a hair above the rip, just behind the paper
  note.add(flap.root);

  // ---- LIGHT: the steady white flashlight beam from Milo's phone, just right of and above the lens
  const flash = new THREE.SpotLight(0xf4f7ff, params.fl ?? 26, 30, 0.215, 0.72, 1.3);
  flash.position.set(paperCenter.x + 6.0, paperCenter.y + 0.75, paperCenter.z - 1.1);
  const FT = paperCenter.clone().add(new THREE.Vector3(0, -0.2, 0.1));
  flash.target.position.copy(FT);
  flash.castShadow = true; flash.shadow.mapSize.set(2048, 2048); flash.shadow.bias = -0.0006; flash.shadow.radius = 3;
  scene.add(flash, flash.target);
  const bounce = new THREE.PointLight(0x9fb6e8, 3, 7, 1.6); bounce.position.set(paperCenter.x + 2.5, paperCenter.y - 1.4, paperCenter.z + 1.5); scene.add(bounce);
  const spill = new THREE.SpotLight(0xc9d6f5, params.sp ?? 10, 12, 0.5, 1, 1.4);
  spill.position.copy(tipC).add(new THREE.Vector3(3.5, 1.5, -2.0)); spill.target.position.copy(tipC).add(new THREE.Vector3(0.6, -0.6, 0.6));
  scene.add(spill, spill.target);
  metalEnv(scene, env, 2.0);

  // ---- dust motes in the beam between the lens and the paper
  const fdir = FT.clone().sub(flash.position).normalize();
  const inBeam = (p) => {
    const v = p.clone().sub(flash.position), s = v.dot(fdir);
    if (s < 0.5) return [0, 0, 0];
    const rr = v.addScaledVector(fdir, -s).length(), R = s * Math.tan(0.2);
    const k = Math.exp(-(rr * rr) / (R * R)) * 0.9;
    return [0.9 * k, 0.93 * k, 1.0 * k];
  };
  const dustM = motes(scene, { n: 90, min: [surfX + 0.6, paperCenter.y - 1.6, paperCenter.z - 1.3], max: [surfX + 4.5, paperCenter.y + 1.4, paperCenter.z + 1.3], size: 0.02, seed: 4, speed: [0.01, -0.025, 0.02], wobble: 0.04, light: inBeam, opacity: 0.45 });

  // ---- camera: square on to the paper, locked off
  const camera = new THREE.PerspectiveCamera(params.fov || 26, W / H, 0.1, 100);
  const look = paperCenter.clone().add(new THREE.Vector3(0, ...(params.look || [-0.36, 0])));
  camera.position.copy(look).add(new THREE.Vector3(7.6, 0, 0));
  camera.lookAt(look);
  const live = liveBake(renderer, scene, camera, W, H, { scale: params.scale ?? 0.75, bloom: { strength: 0.25, radius: 0.4, threshold: 1.2 }, bokeh: null });

  const root = new THREE.Vector3(), tip = new THREE.Vector3();
  function pose(t) {
    const s = slide(t);
    const x = X0 + s;
    // travel along the rip in world space (from the note's own axes), riding the smoothed tear line
    const D = toWorld(x, tearS(x)).sub(toWorld(X0, tearS(X0)));
    const ride = 0.35 * (tear(x + 0.18) - tearS(x + 0.18)); // the thumb's pad bumps over the jags a little
    const trem = new THREE.Vector3(0, 0.004 * drift(t, 3, 5), 0.004 * drift(t, 4, 6));
    // at the rip the thumb lifts a hair off the paper (it flicked the corner), then rests back down
    const lift = 0.035 * Math.exp(-Math.max(0, t - RIP) / 0.25) * (t >= RIP - 0.0125 ? 1 : 0) * smooth(remap(t, RIP - 0.0125, RIP + 0.04));
    // hand + sleeve: follow the thumb with a little lag and a small wrist roll
    const lag = toWorld(X0 + slide(t - 0.12), tearS(X0 + slide(t - 0.12))).sub(toWorld(X0, tearS(X0)));
    arm.position.copy(tipC).add(lag).add(trem).add(new THREE.Vector3(0.5 * lift, 0, 0));
    arm.quaternion.copy(ARM_Q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.02 * drift(t, 6, 0.5), 0, -0.05 * (s / S_END) + 0.01 * drift(t, 7, 0.7))));
    // thumb: from the hand's upper right across the rip, pad on the paper
    root.copy(ROOT0).add(lag).add(trem);
    tip.copy(TIP0).add(D).add(new THREE.Vector3(0, ride, 0)).add(trem);
    thumb.position.copy(root).lerp(tip, 0.5); thumb.position.x = surfX + 0.11 + lift;
    thumb.rotation.set(Math.atan2(tip.y - root.y, -(tip.z - root.z)), Math.PI / 2, 0);
    // the torn corner: bent outward as the thumb pushes into it, slips free at the rip and flutters
    // (negative x rotation = out of the paper toward the lens; z rotation = a pendulum swing in the paper's plane)
    const d = t - (RIP - 0.0125);
    let a1, a2, sw = 0;
    const A0 = -0.87, B0 = -0.45, T1 = 0.06; // bent out under the thumb; the snap back to the fridge takes T1
    if (d < 0) { const push = smooth(remap(t, RIP - 0.3, RIP - 0.0125)); a1 = -0.12 - 0.75 * push; a2 = -0.05 - 0.4 * push; }
    else {
      const k = Math.min(1, d / T1), e = Math.max(0, d - T1);
      const curl = 0.08 * smooth(remap(d, 0.2, 1.0)); // settles slightly curled outward
      a1 = d < T1 ? lerp(A0, -0.04, k * k) : -0.04 - 0.42 * Math.exp(-e / 0.3) * Math.abs(Math.sin(Math.PI * e / 0.26)) - curl;
      a2 = d < T1 ? lerp(B0, -0.2, k) : -0.06 - (0.14 + 0.2 * Math.abs(Math.sin(Math.PI * e / 0.26 + 0.7))) * Math.exp(-e / 0.28) - 0.5 * curl;
      sw = 0.34 * Math.exp(-d / 0.5) * Math.sin(2 * Math.PI * 1.6 * d);
    }
    a1 = Math.min(a1, -0.035); a2 = Math.min(a2, -0.03); // never into the fridge door
    flap.hinge1.rotation.set(a1, 0.03 * Math.sin(t * 1.3), sw); flap.hinge2.rotation.set(a2, 0, 0);
    // the beam: steady, a hair of hand drift
    flash.target.position.copy(FT).add(new THREE.Vector3(0, 0.012 * drift(t, 11, 0.6), 0.012 * drift(t, 12, 0.6)));
    dustM.update(t);
  }
  // sub-frames: 4 through the snap and the bounces, 3 while the swing dies out, 1 on the slow slide
  // (the snap frames f98-f99 get 8 and 6, so the fast first move merges into a blur instead of stepped copies)
  const subs = (t) => params.mb ?? (Math.abs(t - 98 / 30) < 0.01 ? 8 : Math.abs(t - 99 / 30) < 0.01 ? 6
    : t > RIP - 0.03 && t < RIP + 0.4 ? 4 : t >= RIP + 0.4 && t < RIP + 0.75 ? 3 : 1);
  const update = (t) => live.frame(t, pose, subs(t));
  update(0);
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0.05, vignette: 0.5 }, exposure: 1.0 };
}
