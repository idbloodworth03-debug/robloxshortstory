// Part 3 ("It Looks Back") step 5: the browser half of src/track.js (local three.js maths, not AI output). Adapted from
// Part 2's src/track_page.js.
// Builds a shot's own scene module exactly as render_timeline.py does (params { segment, seg, dur, fps }), steps it
// with the module's own update(t) to every requested frame (a tiny render), then projects world points with the
// module's OWN camera (the last perspective-camera render the module makes: its main pass): pixel x, y at 1080x1920
// (origin top-left). Objects are found by the names the set and figure builders give them (BRODY, MILO, GUEST_P3,
// APARTMENT_EP03). The camera's projection depends only on its aspect (1080/1920 = the tiny render's), so the numbers
// are full-size pixels whatever the render size.
import * as THREE from 'three';
import { guestFingertip } from '/lib/ep03-set.js';
import { fineShadowGap } from '/lib/ep03-anim-g6.js';
import { BULB } from '/scenes/ep03/S19.js';

const OW = 1080, OH = 1920;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const r1 = (v) => Math.round(v * 10) / 10;

function px(camera, p) {
  const q = p.clone().project(camera);
  return [r1((q.x + 1) / 2 * OW), r1((1 - q.y) / 2 * OH), +(q.z < 1 ? 1 : 0)];
}
function shown(o) { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; }
function meshPx(camera, obj, maxPts = 4000, skip = null) { // tight screen box: every (sub-sampled) visible mesh vertex projected
  obj.updateMatrixWorld(true);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const v = V(0, 0, 0);
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || !shown(m) || (skip && skip(m))) return;
    const pos = m.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / maxPts));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      const q = v.clone().project(camera);
      if (q.z >= 1) continue; // behind the camera
      const u = (q.x + 1) / 2 * OW, w = (1 - q.y) / 2 * OH;
      x0 = Math.min(x0, u); y0 = Math.min(y0, w); x1 = Math.max(x1, u); y1 = Math.max(y1, w);
    }
  });
  return x0 === Infinity ? null : [x0, y0, x1, y1].map((q) => Math.round(q));
}
function partsPx(camera, obj, maxPts = 600) { // one tight screen box per visible mesh under obj (on screen ones only)
  const out = [];
  obj.updateMatrixWorld(true);
  obj.traverse((m) => {
    if (!m.isMesh || !shown(m)) return;
    const b = meshPx(camera, m, maxPts, (q) => q !== m);
    if (b && b[2] > 0 && b[0] < OW && b[3] > 0 && b[1] < OH) out.push(b);
  });
  return out;
}
function forearmPartsPx(camera, arm, wrist, maxPts = 600) { // the forearm: every visible mesh of the arm below the
  // sleeve and above the wrist (the elbow cap and the bare forearm block: under arm.userData.elbow when the arm has an
  // elbow, else the arm's own meshes after its sleeve and cuff), one tight screen box each (on screen ones only)
  const out = [];
  const el = arm.userData.elbow;
  const under = (m, g) => { for (let q = m; q; q = q.parent) { if (q === g) return true; if (q === arm) return false; } return false; };
  const keep = (m) => !under(m, wrist) && (el ? under(m, el) : m.parent === arm && arm.children.indexOf(m) >= 2);
  arm.updateMatrixWorld(true);
  arm.traverse((m) => {
    if (!m.isMesh || !shown(m) || !keep(m)) return;
    const b = meshPx(camera, m, maxPts, (q) => q !== m);
    if (b && b[2] > 0 && b[0] < OW && b[3] > 0 && b[1] < OH) out.push(b);
  });
  return out;
}
function allByName(scene, name) { const out = []; scene.traverse((c) => { if (c.name === name) out.push(c); }); return out; }
function first(scene, name) { return allByName(scene, name).find(shown) || null; }

function measure(scene, camera, spec, f) {
  const out = {};
  const wp = (o) => o.getWorldPosition(V(0, 0, 0));
  const camPos = camera.getWorldPosition(V(0, 0, 0));
  // the boys: head centre, tight head box, face decal box and how squarely the printed face looks at the lens (cos of the
  // angle between the head's +z, where the decal is, and the direction to the camera), arms and body boxes
  for (const [key, name] of [['brody', 'BRODY'], ['milo', 'MILO']]) {
    const fig = first(scene, name);
    if (!fig || !fig.userData.rig) continue;
    const r = fig.userData.rig;
    fig.updateMatrixWorld(true);
    const hc = wp(r.head);
    out[key + 'Head'] = px(camera, hc).slice(0, 2);
    out[key + 'HeadBox'] = meshPx(camera, r.head);
    const face = r.head.getObjectByName('FACE');
    if (face && shown(face)) {
      out[key + 'FaceBox'] = meshPx(camera, face);
      const n = V(0, 0, 1).transformDirection(r.head.matrixWorld);
      out[key + 'FaceCos'] = +n.dot(camPos.clone().sub(hc).normalize()).toFixed(3);
    }
    out[key + 'ArmLBox'] = meshPx(camera, r.armL, 1500);
    out[key + 'ArmRBox'] = meshPx(camera, r.armR, 1500);
    out[key + 'BodyBox'] = meshPx(camera, fig, 1500);
  }
  // the monster (GUEST_P3): its head, the brass peephole (its 'face'), both hands (wrist group: hand + three fingers),
  // its forearms (below the sleeve, above the wrist), the fingertips, its whole box
  const g = first(scene, 'GUEST_P3');
  if (g && g.userData.rig) {
    const r = g.userData.rig;
    g.updateMatrixWorld(true);
    out.guestHeadBox = meshPx(camera, r.head);
    out.guestPeep = px(camera, wp(r.peephole)).slice(0, 2);
    out.guestPeepBox = meshPx(camera, r.peephole);
    out.guestHandLBox = meshPx(camera, r.wristL);
    out.guestHandRBox = meshPx(camera, r.wristR);
    // the same hands as one tight box per mesh (the palm, each finger segment): a long diagonal finger's bounding box
    // covers empty wall, so the keep-clear for its hands (where they are the subject) is the union of these
    out.guestHandLParts = partsPx(camera, r.wristL);
    out.guestHandRParts = partsPx(camera, r.wristR);
    // STEP 6, ITEM 14: its forearms too (the bare gray forearm and the elbow cap at the sleeve's mouth), one box per
    // mesh: with the hands above, every hand part (fingers, palm, forearm) the HUD must keep clear of in every shot
    out.guestForearmLParts = forearmPartsPx(camera, r.armL, r.wristL);
    out.guestForearmRParts = forearmPartsPx(camera, r.armR, r.wristR);
    out.guestTipsL = [0, 1, 2].map((k) => px(camera, guestFingertip(g, 'L', k)).slice(0, 2));
    // each left fingertip's last segment (the one the beam lights; S19's third is lit by its beam touch, approved
    // rough-cut change 3): its centre (the world box centre of its meshes) and its tight screen box
    out.guestTipSegsL = r.fingersL.map((fs) => { const seg = fs[fs.length - 1]; seg.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(seg); return { c: px(camera, bb.getCenter(V(0, 0, 0))).slice(0, 2), box: meshPx(camera, seg) }; });
    out.guestTipsR = [0, 1, 2].map((k) => px(camera, guestFingertip(g, 'R', k)).slice(0, 2));
    out.guestBox = meshPx(camera, g, 1500);
    const top = r.head.localToWorld(V(0, 0, 0));
    out.guestHeadBase = px(camera, top).slice(0, 2);
  }
  // the old flashlight (S16a/S16b): its whole box and its tail (the battery door, the slot and the cell: every mesh of
  // FLASHLIGHT_P3 whose centre sits in the last 0.4 units of the barrel, local z < -0.4), the keep-clear for the empty slot
  const fl = first(scene, 'FLASHLIGHT_P3');
  if (fl) {
    fl.updateMatrixWorld(true);
    out.flashBox = meshPx(camera, fl, 1500);
    const inv = new THREE.Matrix4().copy(fl.matrixWorld).invert();
    out.flashTailBox = meshPx(camera, fl, 1500, (m) => m.getWorldPosition(V(0, 0, 0)).applyMatrix4(inv).z > -0.4); // incl. the door
    // the open tail itself (the ribbed end and the slot hole: FLASHLIGHT_P3's own meshes at local z < -0.55, not the
    // hanging battery door): the plot clue in S16a ('has no batteries')
    out.flashSlotBox = meshPx(camera, fl, 1500, (m) => m.parent !== fl || m.position.z >= -0.55);
  }
  // S19: the edge of Brody's head shadow on the set nearest its fingers (ep03-set.js screenShadowGap at 1 px steps, the
  // scene's own beam position S19.js BULB), on the frames asked for (slow: thousands of ray casts)
  if (spec.shadowFrames && spec.shadowFrames.includes(f)) {
    const brody = first(scene, 'BRODY'), apt = first(scene, 'APARTMENT_EP03');
    if (brody && g && apt) {
      const ss = fineShadowGap(V(...BULB), brody, g, apt, camera, OW, OH, { maxPx: 320 });
      out.shadowGapPx = Number.isFinite(ss.px) ? r1(ss.px) : null;
      out.shadowEdge = ss.at ? ss.at.map(r1) : null;
      out.shadowOn = ss.object ? (ss.object.name || (ss.object.parent && ss.object.parent.name) || '') : null;
    }
  }
  out.cam = camera.position.toArray().map((v) => +v.toFixed(4));
  out.fov = +camera.fov.toFixed(3);
  return out;
}

window.__track = async (spec) => {
  const W = spec.W || 108, H = spec.H || 192, fps = 30;
  const params = Object.assign({ segment: spec.segment, dur: spec.dur, fps }, spec.seg ? { seg: spec.seg } : {});
  const mod = await import('/' + spec.scene);
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: false });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  // the module's REAL 3D scene and camera: a live-baked job hands animate.html a full-screen quad (job.scene/camera), so
  // catch the last perspective-camera render the module itself makes (its main pass)
  let seen = null;
  const render0 = renderer.render.bind(renderer);
  renderer.render = (sc, cam) => { if (cam && cam.isPerspectiveCamera && sc && sc.isScene) seen = { scene: sc, camera: cam }; return render0(sc, cam); };
  const job = await mod.default({ THREE, W, H, params, renderer });
  if (job.update) job.update(0, { dur: spec.dur, fps, frame: 0, job, renderer, params });
  if (!seen && job.camera && job.camera.isPerspectiveCamera) seen = { scene: job.scene, camera: job.camera };
  if (!seen) return { rows: [], note: 'no perspective camera (a 2D comp)' };
  const { scene, camera } = seen;
  const rows = [];
  for (const f of spec.frames) {
    const t = f / fps;
    if (job.update) job.update(t, { dur: spec.dur, fps, frame: f, job, renderer, params });
    camera.updateMatrixWorld(true);
    rows.push({ f, t: +t.toFixed(4), ...measure(scene, camera, spec, f) });
  }
  renderer.dispose();
  return { rows };
};
window.__ready = true;
