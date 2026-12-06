// Part 3 ('It Looks Back') step 4, group G6 (setups S19, S20; beats B17-B19, the peak and the freeze): motion helpers
// for those two shot modules. Local three.js toy-figure animation (not AI output). OWN FILE, ADDITIVE ONLY: it imports
// the shared libs read-only and changes nothing they build. Every function is a pure function of time, so any frame
// renders alone. The monster is NEVER posed here: S19.js poses it with lib/ep03-guest-pose.js poseGuest(guest, epT) on
// every sub-frame (in Brody's doorway it is the one frozen S19 pose, f1934 to the end; story v3 frames).
// STORY v3 (creator-approved second-half dialogue): the segments re-timed to edit/timeline.json v3 (S19a and S20 moved
// as they were; S19b 154 frames from the gap before 'Light'; S19c 100 frames from 'Don't', Brody still through 'Don't
// turn around.' and his own 'Why?', the turn on 'behind', 20 frames, dead still for the last 4).
//
//   SEGS / segOf(params, shot)   the G6 segments of edit/timeline.json (frame0, frames); which one a module plays
//   brodyAt(epT)                 Brody's state on S19 at episode time epT: { body, head, hunch, nod, breath }
//                                B17 (S19a/S19b): breath held for 0.6 s after the scare peak, then tiny fear breathing
//                                (zero at S19.png's frame); B18 from 'Don't' (S19c, FIX 5): still (breath only) through
//                                'Don't turn around.' and 'Why?', the breath held on "What's", then on 'behind' (local
//                                f76) the quarter turn toward his door (head and shoulders, the shoulders hunching up),
//                                through S19-b18's numbers at local f84, a ~3 degree head overshoot, dead still f96-f99 on
//                                S19-end's numbers (the freeze frame)
//   setBrody(brody, st)          apply a state ABSOLUTELY (rebuilds from the staged base every call; sub-frame safe).
//                                The turn is a waist twist: the body node turns, the legs counter-turn about the same
//                                axis and keep their world pivots, so the feet stay planted (no foot slide)
//   brodyOnlyFill(...)           FIX 5/6 READABILITY: a dim cold light from the flashlight's bulb whose shadow map the
//                                monster never enters (its meshes skip that light's shadow pass), so the wall inside the
//                                monster's own arm shadow is lifted a little and Brody's head shadow stays dark: the edge
//                                of HIS shadow reads inside ITS shadow (see the note on the function)
//   fineShadowGap(...)           ep03-set.js screenShadowGap at 1 px steps (the step-3 reports used 4 px steps)
//   miloAt(t)                    S20: Milo's head gesture on 'Brody.' (apex on its frame, f7; S20.png at f9) + breathing
//                                (v3: 'Brody.' onset local 0.213 s, f6.4; v2 0.22 s: the same gesture, the clip as v2)
import * as THREE from 'three';
import { EASE, remap, clamp01, lerp } from './anim.js';
import { spline } from './ep03-anim-g4.js';
import { screenShadowGap } from './ep03-set.js';

export { EASE, remap, clamp01, lerp, spline };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FPS = 30;

// ------------------------------------------------------------------------------------------------ the segments
// From series/dont-open-the-door/ep03/edit/timeline.json (the source of truth; segOf asserts params.dur against it).
// story v3 (v2 frame0/frames in the comments): beat_t0 = the beat time of local 0.
export const SEGS = {
  S19a: { frame0: 2048, frames: 116, seg: 'a', beat: 'B17', beatT0: -0.0033 },  // the hard cut on the scare peak, wide (v2 1818, moved +230)
  S19b: { frame0: 2164, frames: 154, seg: 'b', beat: 'B17', beatT0: 3.8633 },   // FIX 6: the close, from the gap before 'Light' (v2 1934, 76 f)
  S20: { frame0: 2318, frames: 35, seg: null, beat: 'B18', beatT0: 0.0067 },    // Milo behind the flashlight, 'Brody.' (v2 2010, moved +308)
  S19c: { frame0: 2353, frames: 100, seg: 'c', beat: 'B18', beatT0: 1.1733 },   // FIX 5: from 'Don't'; the turn on 'behind'; its last frame is the freeze (v2 2045, 42 f)
};
// render_timeline.py passes { segment: 'S19c', seg: 'c' }. Still mode (render.js) passes neither: the module then keeps
// its storyboard behaviour (tag params) and renders a still.
export function segOf(params, shot) {
  let id = params.segment ?? null;
  if (id == null && params.anim && params.seg) id = shot + params.seg;
  if (id == null && params.anim) id = shot;
  if (id == null) return { anim: false };
  const s = SEGS[id];
  if (!s || !id.startsWith(shot)) throw new Error(`${shot}: unknown segment ${id}`);
  if (params.dur && Math.abs(params.dur * FPS - s.frames) > 0.01) throw new Error(`${id}: dur ${params.dur} != ${s.frames} frames (edit/timeline.json)`);
  return { anim: true, id, ...s };
}
export const epTime = (id, t) => SEGS[id].frame0 / FPS + t;

// ------------------------------------------------------------------------------------------------ Brody on S19
// The approved stills' turn numbers (S19.js TAGS): '' B17 (0, 0, 0), 'b18' (0.12, 0.25, 0.06), 'end' (0.25, 0.5, 0.13).
// FIX PHASE (step-4 look review, nice): the body twist +0.06 rad at the end (0.12 -> 0.15 at b18, 0.25 -> 0.31 at the
// freeze), so the shoulders read the turn faster at phone size.
export const TURN = { b17: { body: 0, head: 0, hunch: 0 }, b18: { body: 0.15, head: 0.25, hunch: 0.06 }, end: { body: 0.31, head: 0.5, hunch: 0.13 } };
// Episode frames of the approved stills on screen (story v3): S19.png = B17 t 1.0 (S19a local f30); S19-close.png = S19b
// local f6 (on 'Light'); S19-b18.png = S19c local f84 (the last frame of 'behind'); S19-end.png = S19c local f99 (the
// clip's last frame, which the FREEZE holds). v2: s19 1848, close 1968, b18 2067, end 2086.
export const STILL_FRAMES = { s19: 2078, close: 2170, b18: 2437, end: 2452 };
// Fear breathing (VIDEO_RULES C3: 1.15-1.6 s cycle at ~1.3x the calm amplitude): the shoulders and head rise and fall
// (the hunch channel) and the head nods a hair. Tiny on purpose: 'nothing moves in B17 except tiny breathing'.
const BREATH = { period: 1.4, hunch: 0.022, nod: 0.012 };
// After the scare peak (f2048) the breath is HELD (C3: a breath-held stillness after a scare), the breathing eases in
// over B17 local 0.6-1.4 s; it is exactly 0 at S19.png's frame (the sine is anchored there). It runs on through S19b
// (the close: 'Light holds it. Shadows don't. If he turns...') and S19c's 'Don't turn around.' and 'Why?' (he stands
// still, breath only); in S19c it fades out over local f66-f78 (he holds his breath on "What's", as the turn starts on
// 'behind') so S19-b18 (f84) and S19-end (f99) are exact.
const S19C0 = SEGS.S19c.frame0;
const B17_IN = [SEGS.S19a.frame0 + 18, SEGS.S19a.frame0 + 42];
const B18_OUT = [S19C0 + 66, S19C0 + 78];
export function breathAt(epT) {
  const f = epT * FPS;
  let env = 0;
  if (f >= B17_IN[0] && f < S19C0) env = EASE.smooth(remap(f, B17_IN[0], B17_IN[1]));
  else if (f >= S19C0) env = 1 - EASE.smooth(remap(f, B18_OUT[0], B18_OUT[1]));
  return env * Math.sin(2 * Math.PI * (epT - STILL_FRAMES.s19 / FPS) / BREATH.period);
}
// THE TURN (S19c local frames; FIX 5; story v3). Starts on 'behind' (local f76; the onset 80.970 s is 3 ms after f76's
// time), passes S19-b18's numbers at f84 exactly (the last frame of 'behind'), the head overshoots ~3 degrees at f91 and
// settles, and everything is exactly S19-end's numbers from f96 (dead still f96-f99: the freeze frame is sharp; 'me?'
// ends at f91.3). The shoulders lead a little (the hunch comes up first: the flinch), the head leads the body. PCHIP
// keys (flat at the first and last key): monotone between keys, no overshoot except the keyed one.
// v2 (42-frame S19c): the same keys from 'Don't', at f1 / f6 / f9 / f22 / f31 / f37.
export const TURN_START_FRAME = 76;
export const TURN_KEYS = {
  hunch: [[76, 0], [80, 0.03], [84, TURN.b18.hunch], [96, TURN.end.hunch]],
  head: [[76, 0], [84, TURN.b18.head], [91, TURN.end.head + 0.052], [96, TURN.end.head]],
  body: [[76, 0], [78, 0.008], [84, TURN.b18.body], [96, TURN.end.body]],
};
export const TURN_END_FRAME = 96;
export function turnAt(localT) {
  return { body: spline(TURN_KEYS.body, localT), head: spline(TURN_KEYS.head, localT), hunch: spline(TURN_KEYS.hunch, localT) };
}
/** Brody's whole state on S19 at episode time epT (B17 from f2048, B18 from f2353 on S19; story v3). */
export function brodyAt(epT) {
  const f = epT * FPS, b = breathAt(epT);
  const turn = f >= S19C0 - 1e-6 ? turnAt(epT - S19C0 / FPS) : { ...TURN.b17 };
  return { ...turn, hunch: turn.hunch + b * BREATH.hunch, nod: b * BREATH.nod, breath: b };
}

// setBrody: the staged base is captured once (after stageS19: standAt + brodyHandsOverMouth); every call rebuilds from it.
//   body  : the turn toward his door (- yaw), as a waist twist: r.body turns, each leg turns back by the same angle about
//           the same vertical axis and keeps its world pivot (the soles stay where they stand). mode 'whole' instead turns
//           the whole figure (the step-3 stills' brodyTurn: the feet pivot on the spot).
//   head  : the head's extra turn (- yaw) on top;  hunch: the shoulders and head rise (arms' pivots 0.8x);  nod: + pitch.
export function setBrody(brody, { body = 0, head = 0, hunch = 0, nod = 0 } = {}, { mode = 'twist' } = {}) {
  const r = brody.userData.rig;
  let B = brody.userData.g6Base;
  if (!B) {
    B = brody.userData.g6Base = { rootYaw: brody.rotation.y, bodyYaw: r.body.rotation.y, head: r.head.position.clone(), headRot: r.head.rotation.clone(),
      armR: r.armR.position.clone(), armL: r.armL.position.clone(), legR: r.legR.position.clone(), legL: r.legL.position.clone(),
      legRRot: r.legR.rotation.clone(), legLRot: r.legL.rotation.clone() };
  }
  brody.rotation.y = B.rootYaw - (mode === 'whole' ? body : 0);
  const tw = mode === 'whole' ? 0 : body;
  r.body.rotation.y = B.bodyYaw - tw;
  // the legs: counter-turned (+tw) about the body's vertical axis through its origin (the root), pivots kept in world
  const c = Math.cos(tw), s = Math.sin(tw);
  for (const [leg, p0, q0] of [[r.legR, B.legR, B.legRRot], [r.legL, B.legL, B.legLRot]]) {
    leg.position.set(p0.x * c + p0.z * s, p0.y, -p0.x * s + p0.z * c);   // R_y(+tw) p0
    leg.rotation.set(q0.x, q0.y + tw, q0.z);
  }
  r.head.position.copy(B.head); r.head.position.y += hunch;
  r.armR.position.copy(B.armR); r.armR.position.y += hunch * 0.8;
  r.armL.position.copy(B.armL); r.armL.position.y += hunch * 0.8;
  r.head.rotation.set(B.headRot.x + nod, B.headRot.y - head, B.headRot.z);
  brody.updateMatrixWorld(true);
  return brody;
}

// ------------------------------------------------------------------------------------------------ the shadow fill
// FIX 5 / FIX 6 READABILITY. Measured on the approved S19 stills: Brody's head shadow on the pale wall lies INSIDE the
// monster's own arm-and-hand shadow (debug renders with one figure's shadow switched off), so the edge of HIS shadow was
// invisible: both are the same blue-black. A dim cold light from the flashlight's bulb, aimed down the beam, whose shadow
// map holds the set and Brody but NOT the monster (its meshes are collapsed to nothing for that light's shadow pass only,
// via onBeforeShadow): the wall in its shadow is lifted a little (still cold, still the dark blue mass of the approved
// look), while Brody's shadow gets neither light and stays the deepest blue: a crisp head-shaped edge right under its
// fingertips. Lit areas gain only a faint cold tint (the fill is about 4% of the key). No in-world source (like the
// approved sourceless render fill and the cold rim on its blazer).
export function brodyOnlyFill(scene, { from, at, exclude = [], color = 0x6c80b8, intensity = 6, angle = 0.5, penumbra = 0.6, decay = 1.5, mapSize = 2048, radius = 2 } = {}) {
  const s = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  s.position.copy(from); s.target.position.copy(at); s.name = 'G6_BRODY_ONLY_FILL';
  s.castShadow = true; s.shadow.mapSize.set(mapSize, mapSize); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.015; s.shadow.radius = radius;
  s.shadow.camera.near = 0.5; s.shadow.camera.far = 40;
  scene.add(s, s.target);
  const sc = s.shadow.camera, zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const root of exclude) root.traverse((o) => {
    if (!o.isMesh) return;
    const prev = o.onBeforeShadow;
    o.onBeforeShadow = function (renderer, object, camera, shadowCamera, ...rest) {
      if (shadowCamera === sc) object.modelViewMatrix.copy(zero);   // not in this light's shadow map
      else if (prev) prev.call(this, renderer, object, camera, shadowCamera, ...rest);
    };
  });
  return s;
}

// ------------------------------------------------------------------------------------------------ measuring
/** screenShadowGap (setOnly) at 1 px steps; px at 1080 wide; at = render px of the shadow pixel found. */
export function fineShadowGap(from, brody, guest, apt, camera, W, H, { dirs = 36, maxPx = 140 } = {}) {
  return screenShadowGap(from, brody, guest, apt, camera, W, H, { side: 'L', setOnly: true, stepPx: 1, dirs, maxPx, points: 10 });
}

// ------------------------------------------------------------------------------------------------ Milo on S20
// "Brody." out loud (v3 onset 77.480 = S20 local 0.213, f6.4; v2 67.22 = local 0.22; no lip-sync): speech is carried by one gesture on the stressed
// word (C3), apex on its frame. S20.png (local f9) IS the apex pose, so the gesture is keyed relative to it: before the
// word his head is lifted a hair (the inhale, f0-f4), it pushes down and forward to the apex at f7, holds through f9
// (the still), then relaxes about 35% by the cut (f34). Fear breathing under it (the shoulders; a 1.3 s cycle, zero at
// f9). The flashlight never moves (rock steady): the left arm is re-aimed at the same grip every frame.
export const MILO_KEYS = {
  pitch: [[0, -0.05], [4, -0.06], [7, 0], [10, 0], [34, -0.02]],    // + = nod down (head pitch), 0 = S20.png
  fwd: [[0, -0.03], [4, -0.035], [7, 0], [10, 0], [34, -0.012]],    // head pushed toward the beam (units, head local z)
};
const MILO_BREATH = { period: 1.3, rise: 0.02 };
export function miloAt(t) {
  const b = Math.sin(2 * Math.PI * (t - 0.3) / MILO_BREATH.period);
  return { pitch: spline(MILO_KEYS.pitch, t), fwd: spline(MILO_KEYS.fwd, t), rise: b * MILO_BREATH.rise };
}

// ------------------------------------------------------------------------------------------------ the beam's touch
// APPROVED ROUGH-CUT CHANGE 3 (the creator approved the rough cut 'with your recommendations', which included this one):
// a touch of the flashlight beam on its THIRD fingertip (rig.fingersL[2], the lowest one, the one Brody's head shadow is
// a hair from). In the approved look that fingertip was the only one the beam missed: measured with ray casts from
// S19.js BULB, its own left arm (rig.armL, its sleeve) stands in the beam 3.3 units before the tip, so the tip sat in
// the monster's OWN shadow (luma ~12 on the freeze frame), and at phone size the freeze circle round it held a small
// dark tick, not a fingertip. It is not Brody's shadow (debug renders with his shadow switched off change nothing there).
// The touch is a light change only (no pose, no camera, the monster frozen as before; Brody's shadow and its gap to the
// fingers are the key's and do not change):
//   - one small spot ON THE BEAM'S OWN RAY to the fingertip (the same direction as the key, so the fingertip is shaded
//     exactly as the beam would shade it), set `back` units before the fingertip: past the arm that blocks the key, so
//     the arm is behind it and gets none of its light;
//   - shaped by a gobo (its light map) to the fingertip segment's own silhouette as seen from that spot, with a soft
//     inner margin, so its light lands on the fingertip and nothing else: the wall, the casing and Brody's beanie get
//     none of it (it casts shadows too, the fingertip included);
//   - the beam's strength there: the key's intensity over distance^decay, times the key's cone falloff and cookie at
//     the fingertip's angle off the beam's axis (what the beam would give the tip if the arm were not in the way), times
//     `k`; no falloff of its own (decay 0: the far bulb's even light, not a near point's).
// Static: the light, the monster (frozen) and the gobo never change, so the touch is the same on every frame (nothing
// pops). Returns the light (userData.touch: the numbers).
export function beamTouch(scene, key, part, { from, k = 1, back = 1.2, margin = 1.3, tex = 2048, edge = [10, 22], mapSize = 2048 } = {}) {
  part.updateMatrixWorld(true);
  const pts = [], tris = [];
  part.traverse((m) => {
    if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
    const pos = m.geometry.attributes.position, idx = m.geometry.index, base = pts.length;
    for (let i = 0; i < pos.count; i++) pts.push(V().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) tris.push([0, 1, 2].map((j) => base + (idx ? idx.getX(i + j) : i + j)));
  });
  const bb = new THREE.Box3().setFromPoints(pts), c = bb.getCenter(V());
  const dir = c.clone().sub(from), dKey = dir.length();
  dir.normalize();
  const at = c.clone().addScaledVector(dir, -back);
  // the beam's strength at c
  key.updateMatrixWorld(true); key.target.updateMatrixWorld(true);
  const kp = key.getWorldPosition(V()), axis = key.target.getWorldPosition(V()).sub(kp).normalize();
  const theta = axis.angleTo(c.clone().sub(kp).normalize());
  const cosO = Math.cos(key.angle), cosI = Math.cos(key.angle * (1 - key.penumbra));
  const sm = (x) => { const t = Math.min(1, Math.max(0, (x - cosO) / (cosI - cosO))); return t * t * (3 - 2 * t); };
  const cone = sm(Math.cos(theta));
  // the key's cookie (ep03-set.js beamCookie, an sRGB canvas over black): its radial stops, value = mean(rgb) x alpha
  const stops = [[0, 1], [0.32, 0.95 * 248.3 / 255], [0.45, 0.62 * 186.7 / 255], [0.52, 0.75 * 221.7 / 255], [0.8, 0.25 * 108.3 / 255], [1, 0]];
  const r = Math.tan(theta) / Math.tan(key.angle);
  let ck = 0;
  for (let i = 0; i < stops.length - 1; i++) if (r >= stops[i][0] && r <= stops[i + 1][0]) { const u = (r - stops[i][0]) / (stops[i + 1][0] - stops[i][0]); ck = stops[i][1] + u * (stops[i + 1][1] - stops[i][1]); }
  const lin = (s) => (s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4));
  const intensity = key.intensity * cone * lin(ck) / Math.pow(dKey, key.decay) * k;
  // the spot: on the ray, aimed at the fingertip, its cone just wider than the segment
  let maxA = 0;
  for (const p of pts) maxA = Math.max(maxA, dir.angleTo(p.clone().sub(at)));
  const s = new THREE.SpotLight(key.color, intensity, 0, Math.min(1.2, maxA * margin), 0, 0);
  s.name = 'G6_BEAM_TOUCH';
  s.position.copy(at); s.target.position.copy(c);
  s.castShadow = true; s.shadow.mapSize.set(mapSize, mapSize); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.001; s.shadow.radius = 1;
  s.shadow.camera.near = 0.05; s.shadow.camera.far = back + 6;
  scene.add(s, s.target);
  s.updateMatrixWorld(true); s.target.updateMatrixWorld(true);
  s.shadow.updateMatrices(s);
  // the gobo: the segment's exact silhouette from the spot (every triangle through the spot's own map projection, filled
  // and thresholded), then a soft inner edge from a chamfer distance transform (3-4 weights, ~Euclidean): 0 within
  // edge[0] texels of the silhouette, rising smoothly to 1 at edge[1] texels in (at 2048 texels across the spot's cone
  // about 0.0012 and 0.005 units on the fingertip). No ray of the touch passes the fingertip's edge, so none reaches the
  // wall behind it (a convex hull bridged past the tapered segment and drew two hairlines there; an unshrunk soft edge
  // drew one round its shadow), and the lit side fades to the unlit one like the beam's own shading (a square erosion
  // left a hard band and a step on the tip in the S19b close)
  const uv = pts.map((p) => { const q = p.clone().applyMatrix4(s.shadow.matrix); return [q.x * tex, (1 - q.y) * tex]; });
  const cv = document.createElement('canvas'); cv.width = cv.height = tex;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, tex, tex);
  g.fillStyle = '#fff';
  for (const t of tris) { g.beginPath(); g.moveTo(...uv[t[0]]); g.lineTo(...uv[t[1]]); g.lineTo(...uv[t[2]]); g.closePath(); g.fill(); }
  const clampT = (x) => Math.max(0, Math.min(tex, Math.round(x)));
  const X0 = clampT(Math.min(...uv.map((q) => q[0])) - 2), X1 = clampT(Math.max(...uv.map((q) => q[0])) + 3);
  const Y0 = clampT(Math.min(...uv.map((q) => q[1])) - 2), Y1 = clampT(Math.max(...uv.map((q) => q[1])) + 3);
  const w = Math.max(1, X1 - X0), h = Math.max(1, Y1 - Y0);
  const img = g.getImageData(X0, Y0, w, h), px = img.data;
  const INF = 1e9, dist = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) dist[i] = px[4 * i] > 76 ? INF : 0;
  const at_ = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : dist[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!dist[i]) continue;
    dist[i] = Math.min(dist[i], at_(x - 1, y) + 3, at_(x, y - 1) + 3, at_(x - 1, y - 1) + 4, at_(x + 1, y - 1) + 4);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!dist[i]) continue;
    dist[i] = Math.min(dist[i], at_(x + 1, y) + 3, at_(x, y + 1) + 3, at_(x + 1, y + 1) + 4, at_(x - 1, y + 1) + 4);
  }
  let area = 0;
  for (let i = 0; i < w * h; i++) {
    const t = Math.max(0, Math.min(1, (dist[i] / 3 - edge[0]) / (edge[1] - edge[0]))), vv = Math.round(255 * t * t * (3 - 2 * t));
    px[4 * i] = px[4 * i + 1] = px[4 * i + 2] = vv; px[4 * i + 3] = 255; if (vv >= 255) area++;
  }
  g.putImageData(img, X0, Y0);
  const map = new THREE.CanvasTexture(cv);   // linear values (white = 1): the light's colour x the gobo
  s.map = map;
  s.userData.touch = { at: at.toArray().map((x) => +x.toFixed(3)), centre: c.toArray().map((x) => +x.toFixed(3)), distFromBulb: +dKey.toFixed(3),
    thetaOffAxis: +theta.toFixed(4), cone: +cone.toFixed(3), cookie: +ck.toFixed(3), intensity: +intensity.toFixed(4), angle: +s.angle.toFixed(4),
    goboTexels: area, triangles: tris.length };
  return s;
}
