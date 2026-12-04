// Part 2 v2 step 5: the browser half of src/track.js (local three.js maths, not AI output).
// Builds a shot's own scene module exactly as render_timeline.py does (params { segment, seg }), steps it with the
// module's own update(t) to every requested frame (tiny render, one sub-frame), then projects world points with the
// module's OWN camera (job.camera after its setState), the way lib/ep02v2-anim-g2.js s05Track does: pixel x, y at
// 1080x1920 (origin top-left). Objects are found by the names the set and figure builders give them.
import * as THREE from 'three';
import { HALL_MOUTH, BEDROOM_KNOB, PEEPHOLE_BEDROOM } from '/lib/ep02v2-set.js';

const OW = 1080, OH = 1920;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function px(camera, p) {
  const q = p.clone().project(camera);
  return [Math.round((q.x + 1) / 2 * OW * 10) / 10, Math.round((1 - q.y) / 2 * OH * 10) / 10, +(q.z < 1 ? 1 : 0)];
}
function boxPx(camera, obj) { // screen box of an object's world bounding box (its 8 corners projected)
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  if (b.isEmpty()) return null;
  const xs = [], ys = [];
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
    const [u, v] = px(camera, V(x, y, z)); xs.push(u); ys.push(v);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => Math.round(v));
}
function meshPx(camera, obj, maxPts = 4000) { // tight screen box: every (sub-sampled) mesh vertex projected
  obj.updateMatrixWorld(true);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const v = V(0, 0, 0);
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || m.visible === false) return;
    const pos = m.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / maxPts));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      const [u, w] = px(camera, v);
      x0 = Math.min(x0, u); y0 = Math.min(y0, w); x1 = Math.max(x1, u); y1 = Math.max(y1, w);
    }
  });
  return x0 === Infinity ? null : [x0, y0, x1, y1].map((q) => Math.round(q));
}
function byName(scene, name) { let o = null; scene.traverse((c) => { if (!o && c.name === name) o = c; }); return o; }
function allByName(scene, name) { const out = []; scene.traverse((c) => { if (c.name === name) out.push(c); }); return out; }

function measure(scene, camera) {
  const out = {};
  const wp = (o) => o.getWorldPosition(V(0, 0, 0));
  // Milo's propped phone: centre, the lit screen's four corners (TL, TR, BR, BL as the screen faces it), its box
  const pp = allByName(scene, 'PHONE_PROPPED').filter((o) => o.visible !== false);
  if (pp.length) {
    const ph = pp[0]; ph.updateMatrixWorld(true);
    out.propPhone = px(camera, wp(ph));
    out.propPhoneBox = meshPx(camera, ph);
    const s = ph.userData.screen;
    if (s) {
      s.updateMatrixWorld(true);
      const g = s.geometry.parameters, hw = g.width / 2, hh = g.height / 2;
      out.propScreen = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]].map(([x, y]) => px(camera, V(x, y, 0).applyMatrix4(s.matrixWorld)).slice(0, 2));
      out.propScreenMid = px(camera, V(0, 0, 0).applyMatrix4(s.matrixWorld)).slice(0, 2);
    }
  }
  const dead = byName(scene, 'PHONE_BRODY_DEAD');
  if (dead && dead.visible) out.brodyPhoneBox = meshPx(camera, dead);
  for (const [key, name] of [['brody', 'BRODY'], ['milo', 'MILO']]) {
    const f = byName(scene, name);
    if (!f || !f.userData.rig) continue;
    const r = f.userData.rig;
    out[key + 'Head'] = px(camera, wp(r.head)).slice(0, 2);
    out[key + 'HeadBox'] = meshPx(camera, r.head);
    out[key + 'ArmLBox'] = meshPx(camera, r.armL, 1500);
    out[key + 'ArmRBox'] = meshPx(camera, r.armR, 1500);
    out[key + 'BodyBox'] = meshPx(camera, f, 1500);
  }
  const leaf = byName(scene, 'BEDROOM_DOOR_LEAF');
  if (leaf) {
    out.bedroomLeafBox = meshPx(camera, leaf, 1500);
    const ph = byName(leaf, 'PEEPHOLE_DOOR');
    out.bedroomPeephole = px(camera, ph && ph.visible ? wp(ph) : PEEPHOLE_BEDROOM.clone()).slice(0, 2);
    out.bedroomPeepholeOn = !!(ph && ph.visible);
    out.bedroomKnob = px(camera, BEDROOM_KNOB.clone()).slice(0, 2);
    // the leaf's centre (between knob and peephole height) and its middle at head height
    const lb = new THREE.Box3().setFromObject(leaf), c = lb.getCenter(V(0, 0, 0));
    out.bedroomLeafMid = px(camera, V(c.x, 4.6, lb.max.z)).slice(0, 2);
  }
  // the hall mouth (the opening from the living room into the entry hall, where the closet is): its middle at 3.5
  // high, and its two top corners as the S11 report defines them
  out.hallMouth = px(camera, V(HALL_MOUTH.x, 3.5, HALL_MOUTH.z)).slice(0, 2);
  out.hallMouthTop = [px(camera, V(-3.6, 7.0, HALL_MOUTH.z)).slice(0, 2), px(camera, V(3.6, 7.0, HALL_MOUTH.z)).slice(0, 2)];
  out.cam = camera.position.toArray().map((v) => +v.toFixed(4));
  return out;
}

window.__track = async (spec) => {
  const W = spec.W || 108, H = spec.H || 192, fps = 30;
  const params = Object.assign({ segment: spec.segment, sub: 1, dur: spec.dur, fps }, spec.seg ? { seg: spec.seg } : {});
  const mod = await import('/' + spec.scene);
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: false });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  // the module's REAL 3D scene and camera: a live-baked job hands animate.html a full-screen quad (job.scene/camera),
  // so catch the last perspective-camera render the module itself makes (its RenderPass / bokeh depth pass)
  let seen = null;
  const render0 = renderer.render.bind(renderer);
  renderer.render = (sc, cam) => { if (cam && cam.isPerspectiveCamera && sc && sc.isScene) seen = { scene: sc, camera: cam }; return render0(sc, cam); };
  const job = await mod.default({ THREE, W, H, params, renderer });
  if (job.update) job.update(0, { dur: spec.dur, fps, frame: 0, job, renderer, params });
  else if (job.camera && job.camera.isPerspectiveCamera) seen = { scene: job.scene, camera: job.camera };
  if (!seen && job.camera && job.camera.isPerspectiveCamera) seen = { scene: job.scene, camera: job.camera };
  if (!seen) throw new Error(`${spec.segment}: no perspective camera found`);
  const { scene, camera } = seen;
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const rows = [];
  for (const f of spec.frames) {
    const t = f / fps;
    if (job.update) job.update(t, { dur: spec.dur, fps, frame: f, job, renderer, params });
    camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
    rows.push({ f, t: +t.toFixed(4), fov: +camera.fov.toFixed(3), ...measure(scene, camera) });
  }
  renderer.dispose();
  return rows;
};
window.__ready = true;
