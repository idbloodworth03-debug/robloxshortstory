// Part 4 ("Never Dark", story v2) step 5: the browser half of src/track.js (local three.js maths, not AI output). Adapted
// from Part 3's src/track_page.js.
// Builds a shot's own scene module exactly as render_timeline.py does (params { segment, seg, dur, fps }), steps it with
// the module's own update(t) to every requested frame (a tiny render), then projects world points with the module's OWN
// camera (the last perspective-camera render the module makes: its main pass; its projection matrix carries any view
// offset the module set: S01a's frame-1 match, S06's punch-in): pixel x, y at 1080x1920 (origin top-left). Objects are
// found by the names the set and figure builders give them (BRODY, MILO, GUEST_P3, PHONE_0 / PHONE_1, SIGN_PANEL_BLANK,
// GREEN_SLIDE_LONE). The camera's projection depends only on its aspect (1080/1920 = the tiny render's), so the numbers
// are full-size pixels whatever the render size.
import * as THREE from 'three';
import { guestFingertip } from '/lib/ep03-set.js';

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
  // sleeve and above the wrist (as Part 3's step 6 item 14), one tight screen box each (on screen ones only)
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
const inFrame = (p) => p[2] && p[0] >= 0 && p[0] <= OW && p[1] >= 0 && p[1] <= OH;

// share of a grid of points on a surface the camera really sees (the first ray hit from the lens is that surface)
function visibleShare(scene, camera, target, pts) {
  const rc = new THREE.Raycaster();
  const cam = camera.getWorldPosition(V(0, 0, 0));
  let n = 0, seen = 0;
  for (const p of pts) {
    const ndc = p.clone().project(camera);
    if (ndc.z >= 1 || Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) continue;
    n++;
    const d = p.clone().sub(cam), dist = d.length();
    rc.set(cam, d.normalize()); rc.far = dist + 0.2;
    const hit = rc.intersectObject(scene, true).find((h) => h.object.isMesh && shown(h.object) && !(h.object.material && h.object.material.visible === false));
    if (!hit) continue;
    let under = false; for (let q = hit.object; q; q = q.parent) if (q === target) { under = true; break; }
    if (under || Math.abs(hit.distance - dist) < 0.08) seen++;
  }
  return { inFrustum: n, seen, share: n ? +(seen / pts.length).toFixed(3) : 0 };
}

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
  // the monster (GUEST_P3, posed by makeFrozenGuest): its head, the brass lens (its 'face'), both hands (wrist group: hand
  // + three fingers; whole, and one box per mesh), its forearms (one box per mesh), the fingertips, its whole box
  const g = first(scene, 'GUEST_P3');
  if (g && g.userData.rig) {
    const r = g.userData.rig;
    g.updateMatrixWorld(true);
    out.guestHeadBox = meshPx(camera, r.head);
    out.guestPeep = px(camera, wp(r.peephole)).slice(0, 2);
    out.guestPeepBox = meshPx(camera, r.peephole);
    out.guestHandLBox = meshPx(camera, r.wristL);
    out.guestHandRBox = meshPx(camera, r.wristR);
    out.guestHandLParts = partsPx(camera, r.wristL);
    out.guestHandRParts = partsPx(camera, r.wristR);
    out.guestForearmLParts = forearmPartsPx(camera, r.armL, r.wristL);
    out.guestForearmRParts = forearmPartsPx(camera, r.armR, r.wristR);
    out.guestTipsL = [0, 1, 2].map((k) => px(camera, guestFingertip(g, 'L', k)).slice(0, 2));
    out.guestTipsR = [0, 1, 2].map((k) => px(camera, guestFingertip(g, 'R', k)).slice(0, 2));
    out.guestBox = meshPx(camera, g, 1500);
  }
  // the phones (S10): each lit/dark screen's four corners (TL, TR, BR, BL as the screen reads, upright) and the plain
  // notification card on Brody's (PHONE_0: lib/ep04-shots-laund.js screenTex 'notify': x 14-206 of 220, y 0.12-0.32 of
  // the 430 px canvas, mapped onto the 0.44 x 0.86 screen plane), the card's centre and the phone's whole box
  for (const i of [0, 1]) {
    const ph = first(scene, 'PHONE_' + i);
    if (!ph || !ph.userData.screen || !shown(ph.userData.screen)) continue;
    const scr = ph.userData.screen; scr.updateMatrixWorld(true);
    const q = (x, y) => px(camera, scr.localToWorld(V(x, y, 0.001)));
    out['phone' + i + 'Box'] = meshPx(camera, ph, 1500);
    out['phone' + i + 'Screen'] = [q(-0.22, 0.43), q(0.22, 0.43), q(0.22, -0.43), q(-0.22, -0.43)].map((p) => p.slice(0, 2));
    if (i === 0) {
      const cx0 = -0.22 + 14 / 220 * 0.44, cx1 = -0.22 + 206 / 220 * 0.44, cy0 = 0.43 - 0.12 * 0.86, cy1 = 0.43 - 0.32 * 0.86;
      out.cardQuad = [q(cx0, cy0), q(cx1, cy0), q(cx1, cy1), q(cx0, cy1)].map((p) => p.slice(0, 2));
      out.cardCentre = q((cx0 + cx1) / 2, (cy0 + cy1) / 2).slice(0, 2);
      out.screenMode = scr.material && scr.material.map ? 'lit' : 'dark';
      // the screen faces the lens? (cos between the screen's +z and the direction to the camera)
      const n = V(0, 0, 1).transformDirection(scr.matrixWorld), c = scr.getWorldPosition(V(0, 0, 0));
      out.cardCos = +n.dot(camPos.clone().sub(c).normalize()).toFixed(3);
    }
  }
  // the blank back-wall sign panel (lib/ep04-set.js SIGN_PANEL_BLANK: the 'OPEN 24 HOURS' overlay goes there): its inner
  // face's corners (TL, TR, BR, BL) and how much of it the lens really sees (a 9 x 3 ray-cast grid), when in the frustum
  const sg = first(scene, 'SIGN_PANEL_BLANK');
  if (sg) {
    sg.updateMatrixWorld(true);
    const hw = 2.4, hh = 0.55, z = 0.065;
    const corners = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]].map(([x, y]) => sg.localToWorld(V(x, y, z)));
    const cp = corners.map((p) => px(camera, p));
    if (cp.some(inFrame)) {
      const grid = [];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) grid.push(sg.localToWorld(V(-hw + 2 * hw * (i + 0.5) / 9, -hh + 2 * hh * (j + 0.5) / 3, z)));
      out.signQuad = cp.map((p) => p.slice(0, 2));
      out.signVis = visibleShare(scene, camera, sg, grid);
    } else out.signVis = { inFrustum: 0, seen: 0, share: 0 };
  }
  // the lone green slide on the light's edge (S15): its tight box and its centre (the world box centre projected)
  const sl = first(scene, 'GREEN_SLIDE_LONE');
  if (sl) {
    sl.updateMatrixWorld(true);
    out.slideBox = meshPx(camera, sl, 4000);
    out.slideCentre = px(camera, new THREE.Box3().setFromObject(sl).getCenter(V(0, 0, 0))).slice(0, 2);
  }
  out.cam = camera.position.toArray().map((v) => +v.toFixed(4));
  out.fov = +camera.fov.toFixed(3);
  if (camera.view && camera.view.enabled) out.viewOffset = [camera.view.fullWidth, camera.view.fullHeight, camera.view.offsetX, camera.view.offsetY, camera.view.width, camera.view.height].map((v) => +v.toFixed(3));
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
