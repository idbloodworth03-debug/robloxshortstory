// S06 (Part 3; B05, B06, B07): the living-room window on the left wall. A local three.js storyboard mockup (not AI
// output, not a final frame).
// B05 (S06.png, t 2.5, after the cut on 'The'): the window in the pitch dark, Part 3's full white blind SHUT (opaque),
//   the cord and pull hanging at its right (+z) end. Nobody at it yet.
// B06 JAM (S06-jam.png, t 3.6): Milo (sprinted here) at the window, his left hand on the pull, yanking: the cord jams,
//   the blind hangs crooked from the headrail, still shut.
// B06 RIP (S06-rip.png, t 5.3, ripK 0.61): both hands on the bottom rail, leaning back a step from the wall: the whole
//   blind torn off its brackets, headrail and all, a diagonal slab in mid-air from the window top down to his chest.
// B07 (S06-b07.png, t 0.2, the one cut to dawn): the bare window; the gray-gold dawn bursts in (the 'dawn' key from inside
//   the window, the pane glowing), Milo a dark shape against it, his right arm up against the light; the blind a heap
//   on the floor at his feet.
// FRAMING (REVIEW): one lens for all four frames, from high behind the couch's left end (y 7.4) looking down across the
//   room onto the window, so the floor lamp sits at the left edge and does not cover the pane; the window fills the upper
//   half, the kitchen's end at frame right. Milo at the cord end (+z), his back to the lens, frame left of the blind.
//   The monster is not in this frame (Milo's doorway is far off the lens's right edge): nothing moves but Milo.
// LIGHT: 'dark' (B05, B06: the render fill from behind the lens, aimed at the window wall; a faint cold rim on Milo, a
//   sourceless render fill) / 'dawn' (B07: S08's numbers, the key aimed on the monster in the doorway: this lens sees the
//   pane and the light falling into the room). Exposure 2.0 in the dark.
// params: { tag: '' | 'jam' | 'rip' | 'b07', beat, t, cam, look, fov, fill, hemi, rim, key, exposure, miloBack, miloZ, report }
//
// ANIMATION PLAN (step 4; episode frames F of edit/timeline.json; B06 t = (F - 406) / 30, so the stills fall on F514
// (jam, 3.6), F565 (rip, 5.3) and F607 (B07 0.2) exactly; one lens, locked, for S06b and S06c (the same set-up either side
// of the cut at F550, so Milo and the blind run on through it); the monster is not in this lens):
//   S06a (B05, F366-405): the shut blind in the dark, nobody there: only a slow push-in (1.5% of the lens's distance
//     each side of the still, through S06.png exactly at F386).
//   S06b (B06 3.10-4.80, F499-549): F499 Milo lands his last running step at the window (the right foot planted, the
//     left coming through), the left hand up onto the pull. F503 cord-yank: he hauls the pull down (0.32, the lib's
//     jammed cord) and leans back. F512 cord-jam: the cord stops dead and the far end of the blind drops: the stack falls
//     to its 0.45 rad tilt in 2 frames (S06-jam exactly at F514), overshoots and rings out; his head snaps up to it.
//     Two more tugs (F521, F530) that only rattle it; F537-549 he lets go of the pull, shuffles half a step back (left
//     then right foot) and sets both hands on the crooked bottom rail.
//   S06c (B06 4.80 - B07 0.40, F550-612): F550 grab, a small lean in (the anticipation, peak F553). F554 rip: he throws
//     his weight back and staggers back (right, left, right); the blind tears off its brackets: the tear's progress is
//     solved each frame from his hands (straight arms keep their grip on the rail, so the rail comes out with him; it
//     never goes back), the lib's ripping pose, exactly ripK 0.6067 at F565 (S06-rip). He lets go at F566.5; the slab
//     falls from there (its slats bunching: the crumple), hits the floor at F574 (blind-down: full contact on F573.7),
//     bounces once and settles into the lib's heap by F580, while he flinches (arms up) and staggers two steps back clear
//     of it. F582-597 three steps forward to the bare, still-dark window. F601 dawn: ONE cut, dark to day (the B07
//     light rig on a second copy of the room, swapped in whole on that frame: no flicker, no fade); his right arm flies
//     up over his eyes (peak F603), he recoils and settles into S06-b07 at F607; holds, breathing hard.
//   Rigid legs: each foot sits on its floor mark (the leg's angle from the hip to the mark); a stepping leg splays out;
//     the body is lifted so no sole sinks into the floor.
//   SUB-FRAMES: 1 on holds, 3 on the yank and the tugs, 6 on the jam drop, the rip, the fall and the startle; 1 on the
//     dawn cut frame itself (it never blends the dark and the day).
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, WINDOW } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { matteHair, sockAlbedo } from '../../lib/ep02v2-set.js';
import { mkCam, bake, P, v3, V, pixels, aimLimb } from './s0110-stage.js';
import { segOf, SEGS, FPS, animBake, hermite, hermiteV, breathe, legTo, armAim, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g2.js';

const CAM = [-2.0, 7.4, 9.7], LOOK = [-11.2, 2.9, 6.2], FOV = 50;
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: "the living-room window from the room: the blind shut in the dark; Milo jams the cord, rips the blind off; dawn bursts in" };

export default async function (args) {
  if (segOf(args.params, 'S06').anim) return animated(args);
  return still(args);
}

// ------------------------------------------------------------------------------------------------ step-3 still mode
// (S06.png, S06-jam.png, S06-rip.png, S06-b07.png: unchanged; the animation passes through them, see the report)
async function still({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const beat = params.beat || (tag === 'b07' ? 'B07' : tag === '' ? 'B05' : 'B06');
  const t = params.t ?? (tag === 'jam' ? 3.6 : tag === 'rip' ? 5.3 : tag === 'b07' ? 0.2 : 2.5);
  const s = setupStateP3('S06', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const blind = apt.userData.blind;
  const camera = mkCam(W, H, P(params, 'cam', CAM), P(params, 'look', LOOK), P(params, 'fov', FOV));
  const rep = { beat, t, blind: s.blind, cordK: s.cordK, ripK: s.ripK, light: s.light };

  let milo = null;
  if (tag !== '') {
    milo = makeMilo(); scene.add(milo);
    const r = milo.userData.rig;
    milo.rotation.set(0, -Math.PI / 2, 0);                      // facing the window (-x)
    if (tag === 'jam') {
      milo.position.set(-10.2, 0, 8.3);
      r.body.rotation.set(-0.1, 0, 0);                            // leaning back on the yank
      const pull = blind.userData.pull.getWorldPosition(V(0, 0, 0));
      rep.reach = +aimLimb(milo, r.armL, pull.clone().add(V(0.15, -0.1, 0))).toFixed(2);
      aimLimb(milo, r.armR, milo.position.clone().add(V(-0.9, 2.2, -1.2)));
      r.legL.rotation.set(-0.25, 0, 0); r.legR.rotation.set(0.2, 0, 0);
      r.head.rotation.set(-0.25, 0.15, 0);                        // looking up at the jammed headrail
    } else if (tag === 'rip') { // both hands on the bottom rail (swung out into the room), leaning back, a step back
      const grab = blind.userData.bottomRail.getWorldPosition(V(0, 0, 0));
      milo.position.set(grab.x + P(params, "miloBack", 1.3), 0, P(params, "miloZ", 8.9));
      r.body.rotation.set(-0.2, 0, 0);
      milo.updateMatrixWorld(true);
      const half = blind.userData.len / 2 - 0.9;                  // each hand 0.9 in from a rail end, along the rail
      const along = V(0, 0, 1).applyQuaternion(blind.userData.bottomRail.getWorldQuaternion(new THREE.Quaternion()));
      rep.reachL = +aimLimb(milo, r.armL, grab.clone().addScaledVector(along, Math.min(half, 1.0))).toFixed(2);
      rep.reachR = +aimLimb(milo, r.armR, grab.clone().addScaledVector(along, -Math.min(half, 0.2))).toFixed(2);
      rep.grabW = grab.clone();
      r.legL.rotation.set(-0.35, 0, 0); r.legR.rotation.set(0.3, 0, 0);
      r.head.rotation.set(-0.15, 0, 0);
      rep.grab = grab.toArray().map((x) => +x.toFixed(2));
    } else { // b07: the blind's down; the light hits him: right arm up over his eyes, the left hanging
      milo.position.set(-9.4, 0, 8.1);
      r.body.rotation.set(0.04, 0, 0);
      const hp = r.head.getWorldPosition(V(0, 0, 0));
      aimLimb(milo, r.armR, hp.clone().add(V(-0.9, 0.35, -0.35)));
      r.armL.rotation.set(0.05, 0, -0.1);
      r.head.rotation.set(0.1, 0.0, 0);
    }
    setFace(milo, FACE_VARIANTS.miloScared); matteHair(milo); sockAlbedo(milo, 0.3);
    milo.updateMatrixWorld(true);
    rep.milo = milo.position.toArray();
  }
  let L;
  if (beat === 'B07') L = lightState(renderer, scene, apt, 'dawn', { at: V(-6.2, 4.6, -1.2), intensity: P(params, 'key', 45), hemi: P(params, 'hemi', 0.55), angle: 0.8, penumbra: 0.8 });
  else L = lightState(renderer, scene, apt, 'dark', { camera, at: V(-11.2, 5.2, 6.6), fill: P(params, 'fill', 0.96), hemi: P(params, 'hemi', 0.14) });
  if (milo && beat !== 'B07') { // the cold rim on Milo (from behind him, the window side), no source in the world
    const hp = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
    const rim = new THREE.SpotLight(0x7f97d8, P(params, 'rim', 18), 0, 0.5, 0.8, 1.6);
    rim.position.copy(hp.clone().add(V(-1.2, 2.2, -3.0))); rim.target.position.copy(hp.clone().add(V(0, -1.4, 0))); scene.add(rim, rim.target);
  }
  L.finish();
  const focus = milo ? milo.userData.rig.head.getWorldPosition(V(0, 0, 0)) : WINDOW.inside.clone();
  if (params.report) console.error('REPORT ' + JSON.stringify({ ...rep, px: pixels(camera, W, H, { pane: WINDOW.pane, pull: blind.userData.pull.getWorldPosition(V(0, 0, 0)), ...(milo ? { miloHead: focus } : {}), ...(rep.grabW ? { grab: rep.grabW } : {}) }) }));
  return bake(renderer, scene, camera, W, H, { focus, exposure: P(params, 'exposure', beat === 'B07' ? 1.0 : 2.0) });
}

// ------------------------------------------------------------------------------------------------ animation
const JAM = 0.45;                                          // ep03-set.js JAM_TILT
const tbOf = (F) => (F - 406) / FPS;                       // B06 time of an episode frame (F514 = 3.6, F565 = 5.3)
const ripKOf = (F) => EASE.inOut(clamp01(remap(tbOf(F), 4.95, 5.6)));   // ep03-set.js p3State B06 ripK
const F_JAM = 512, F_JAM_STILL = 514, F_RIP = 554, F_RIP_STILL = 565, F_REL = 566.5, F_DOWN = 574, F_DAWN = 601, F_B07 = 607;
// the pull's drop (the yank F503-508 to the lib's jammed 0.32; the tugs only rattle it)
const PULL_K = [[503, 0, 0], [505.5, 0.22, 0.09], [508, 0.32, 0], [521, 0.32, 0], [522, 0.36, 0], [524, 0.32, 0], [530, 0.32, 0], [531, 0.37, 0], [533, 0.32, 0]];
// Milo (root on the floor, facing -x; his left is +z): root x / z, lean (+ toward the window), head pitch / turn
const RX_K = [[499, -9.88, -0.11], [503, -10.2, 0], [537, -10.2, 0], [548, -9.75, 0], [550, -9.72, 0], [553, -9.5, 0.03], [554, -9.45, 0.05], [565, -8.12, 0.12], [568, -7.72, 0.12],
  [572, -7.24, 0.03], [582, -7.18, 0], [587, -7.95, -0.15], [592, -8.85, -0.13], [597, -9.4, 0], [612, -9.4, 0]];
const RZ_K = [[499, 8.25, 0.01], [503, 8.3, 0], [550, 8.3, 0], [554.5, 8.32, 0], [565, 8.9, 0.03], [572, 8.95, 0], [582, 8.95, 0], [597, 8.1, 0], [612, 8.1, 0]];
const LEAN_K = [[499, 0.22, 0], [502, 0.04, -0.04], [503.3, 0.07, 0], [506, -0.2, 0], [509, -0.16, 0], [512, -0.18, 0], [513, -0.06, 0], [514, -0.1, 0],
  [521, -0.1, 0], [522, -0.22, 0], [525, -0.1, 0], [530, -0.1, 0], [531, -0.26, 0], [534, -0.1, 0], [549, -0.05, 0], [553, 0.09, 0], [554, 0.06, -0.1],
  [557, -0.38, 0], [561, -0.25, 0], [565, -0.2, 0], [567, -0.24, 0], [570, -0.32, 0], [574, -0.12, 0.03], [578, 0.02, 0], [597, 0.04, 0], [601, 0.02, 0],
  [603, -0.14, 0], [607, 0.04, 0], [612, 0.04, 0]];
const HX_K = [[499, -0.05, 0], [503, -0.1, 0], [512, -0.12, 0], [514, -0.25, 0], [520, -0.25, 0], [535, -0.2, 0], [540, 0.12, 0], [549, 0.1, 0], [553, 0.05, 0],
  [556, -0.1, 0], [565, -0.15, 0], [568, -0.05, 0], [574, 0.3, 0], [580, 0.28, 0], [590, 0.0, 0], [601, -0.05, 0], [603, 0.3, 0], [607, 0.1, 0], [612, 0.1, 0]];
const HY_K = [[499, 0, 0], [512, 0, 0], [514, 0.15, 0], [530, 0.15, 0], [540, 0, 0], [601, 0, 0], [603, -0.35, 0], [607, 0, 0], [612, 0, 0]];
// the feet (x along the floor; each lands where the stills put it): [start, end, x] swings
const FOOT0 = { L: -9.3, R: -9.8 };
const STEPS = { L: [[499, 503, -10.686], [539, 544, -10.25], [556.5, 561, -8.77], [567, 571.5, -7.6], [587, 592, -9.4]],
  R: [[543, 548, -9.35], [555, 558, -8.95], [561, 565, -7.52], [566, 569.5, -6.75], [582, 587, -8.15], [592, 597, -9.4]] };
// arms: weights on their aims (the pull, the rail, the light) and free poses
const W_PULL = [[499, 0.45, 0], [502, 1, 0], [536, 1, 0], [539, 0, 0]];
const W_RAILL = [[538, 0, 0], [545, 1, 0], [566, 1, 0], [568, 0, 0]];
const W_RAISE = [[502, 0, 0], [508, 1, 0], [536, 1, 0], [539, 0, 0]];         // the right arm up toward the blind (the jam still)
const W_RAILR = [[538, 0, 0], [546, 1, 0], [566, 1, 0], [568, 0, 0]];
const W_EYES = [[601, 0, 0], [603, 1.1, 0], [605, 0.97, 0], [607, 1, 0], [612, 1, 0]];
const FREE_L = [[499, -0.9, 0], [539, -0.7, 0], [566, -1.0, 0], [569.5, -1.45, 0], [576, -0.5, 0], [582, 0.05, 0], [601, 0.05, 0], [603, -0.35, 0], [607, 0.05, 0], [612, 0.05, 0]];
const FREE_R = [[499, 0.6, 0], [539, -0.7, 0], [566, -1.0, 0], [569.5, -1.35, 0], [576, -0.4, 0], [582, 0.05, 0], [612, 0.05, 0]];
// the blind's crumple and its landing
const CRUMPLE_K = [[566.5, 1, 0], [571, 0.82, -0.05], [574, 0.62, -0.06], [576, 0.43, 0], [578, 0.47, 0], [580, 0.45, 0]];
const BOUNCE_K = [[574, 0, 0], [575.5, 0.07, 0], [577, 0, 0]];
const WOBBLE_K = [[574, 0, 0], [576, -0.02, 0], [579, 0, 0]];

// report: the separation of two parts as oriented boxes (separating-axis test over the 15 axes: > 0 apart by at least
// that much, < 0 overlapping that deep)
function obb(mesh) {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox, e = mesh.matrixWorld.elements;
  const c = bb.getCenter(V(0, 0, 0)).applyMatrix4(mesh.matrixWorld), hs = bb.getSize(V(0, 0, 0)).multiplyScalar(0.5);
  const ax = [V(e[0], e[1], e[2]), V(e[4], e[5], e[6]), V(e[8], e[9], e[10])];
  const h = [hs.x * ax[0].length(), hs.y * ax[1].length(), hs.z * ax[2].length()];
  return { c, ax: ax.map((a) => a.normalize()), h };
}
function sep(A, B) {
  const axes = [...A.ax, ...B.ax];
  for (const a of A.ax) for (const b of B.ax) { const x = a.clone().cross(b); if (x.lengthSq() > 1e-6) axes.push(x.normalize()); }
  const d = B.c.clone().sub(A.c);
  let best = -Infinity;
  for (const L of axes) {
    const rA = A.h[0] * Math.abs(A.ax[0].dot(L)) + A.h[1] * Math.abs(A.ax[1].dot(L)) + A.h[2] * Math.abs(A.ax[2].dot(L));
    const rB = B.h[0] * Math.abs(B.ax[0].dot(L)) + B.h[1] * Math.abs(B.ax[1].dot(L)) + B.h[2] * Math.abs(B.ax[2].dot(L));
    best = Math.max(best, Math.abs(d.dot(L)) - rA - rB);
  }
  return best;
}
const meshesOf = (o) => { const out = []; o.traverse((c) => { if (c.isMesh && c.visible && c.geometry) { let v = true; for (let p = c; p; p = p.parent) if (!p.visible) v = false; if (v) out.push(c); } }); return out; };
// the closest approach between two objects' parts (negative: the deepest overlap) and the pair that makes it
function gap(a, b) {
  const A = meshesOf(a).map((m) => [m, obb(m)]), B = meshesOf(b).map((m) => [m, obb(m)]);
  let d = Infinity, pair = null;
  for (const [m, oa] of A) for (const [n, ob] of B) { const s = sep(oa, ob); if (s < d) { d = s; pair = [m, n]; } }
  return { d, pair };
}

function footX(side, F) {
  let x = FOOT0[side];
  for (const [a, b, nx] of STEPS[side]) {
    if (F >= b) { x = nx; continue; }
    if (F > a) { const s = (F - a) / (b - a); return { x: lerp(x, nx, s * s * (3 - 2 * s)), swing: Math.sin(Math.PI * s) }; }
    break;
  }
  return { x, swing: 0 };
}

// The blind at episode frame F (its parts as makeBlindP3 builds them; the shut / jammed / ripping / floor poses of
// ep03-set.js setState, run continuously).
function blindAt(blind, F, eRip = 0) {
  const { stack, cord, pull, home, len } = blind.userData;
  blind.position.copy(home); blind.rotation.set(0, 0, 0); stack.rotation.set(0, 0, 0); stack.position.set(0, 0, 0); stack.scale.y = 1;
  cord.visible = pull.visible = true;
  const drop = hermite(PULL_K, F), cs = 1 + 0.12 * Math.min(drop, 0.32) / 0.32;
  cord.scale.y = cs; cord.position.y = -1.3 * cs; pull.position.y = -2.66 - drop;
  let th = 0;
  if (F >= F_JAM) th = F < F_JAM_STILL ? -JAM * ((F - F_JAM) / 2) ** 2 : -JAM - 0.05 * Math.sin(2 * Math.PI * (F - F_JAM_STILL) / 7) * Math.exp(-(F - F_JAM_STILL) / 4);
  for (const ft of [521, 530]) if (F > ft) th += -0.03 * Math.sin(2 * Math.PI * (F - ft) / 6) * Math.exp(-(F - ft) / 3);
  const zp = len / 2 - 0.15;
  const jamPos = (a) => new THREE.Vector3(0, zp * Math.sin(a) - 0.05 * (a / -JAM), zp - zp * Math.cos(a));
  stack.rotation.x = th; stack.position.copy(jamPos(th));
  if (F < F_RIP) { blind.updateMatrixWorld(true); return; }
  const e = eRip;                                            // the tear's progress (his hands drive it; frozen from F_REL)
  blind.userData.eRip = e;
  const ripPos = new THREE.Vector3(home.x + 0.25 * e, home.y - 0.72 * e, home.z + 0.2 * e);
  const ripQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12 * e, 0, 0.95 * e));
  const floorPos = new THREE.Vector3(home.x + 0.35, 0.16, home.z + 1.0);
  const floorQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.1, Math.PI / 2 - 0.08));
  const w = F <= F_REL ? 0 : Math.min(1, ((F - F_REL) / (F_DOWN - 0.3 - F_REL)) ** 2); // falling: full contact by F573.7
  blind.position.copy(ripPos).lerp(floorPos, w);
  blind.quaternion.copy(ripQ).slerp(floorQ, w);
  stack.rotation.x = lerp(th, 0.06, w); stack.position.copy(jamPos(th).multiplyScalar(1 - w));
  stack.scale.y = hermite(CRUMPLE_K, F);
  if (F >= F_DOWN - 0.3) { // on the floor: the lib's heap, after one bounce
    blind.position.y += hermite(BOUNCE_K, F);
    blind.rotation.z += hermite(WOBBLE_K, F);
    cord.visible = pull.visible = false;
  }
  blind.updateMatrixWorld(true);
}

async function animated({ W, H, params, renderer }) {
  const sg = segOf(params, 'S06'), SEG = SEGS[sg.id], f0 = SEG.frame0, part = sg.id.slice(-1);
  const camera = mkCam(W, H, P(params, 'cam', CAM), P(params, 'look', LOOK), P(params, 'fov', FOV));
  const camHome = camera.position.clone(), look = v3(P(params, 'look', LOOK));
  // one room per light state (S06c: the dark room, and the same room lit for dawn, swapped in whole at F601)
  function world(lightName, beat, t) {
    const sc = new THREE.Scene();
    const s = setupStateP3('S06', { beat, t });
    const apt = makeApartmentP3(s); sc.add(apt);
    { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
    let milo = null, rim = null;
    if (part !== 'a') { milo = makeMilo(); sc.add(milo); setFace(milo, FACE_VARIANTS.miloScared); matteHair(milo); sockAlbedo(milo, 0.3); milo.rotation.set(0, -Math.PI / 2, 0); }
    let L;
    if (lightName === 'dawn') L = lightState(renderer, sc, apt, 'dawn', { at: V(-6.2, 4.6, -1.2), intensity: P(params, 'key', 45), hemi: P(params, 'hemi', 0.55), angle: 0.8, penumbra: 0.8 });
    else L = lightState(renderer, sc, apt, 'dark', { camera, at: V(-11.2, 5.2, 6.6), fill: P(params, 'fill', 0.96), hemi: P(params, 'hemi', 0.14) });
    if (milo && lightName !== 'dawn') { rim = new THREE.SpotLight(0x7f97d8, P(params, 'rim', 18), 0, 0.5, 0.8, 1.6); sc.add(rim, rim.target); }
    L.finish();
    return { sc, apt, blind: apt.userData.blind, milo, rim, light: lightName };
  }
  const worlds = part === 'a' ? [world('dark', 'B05', 2.5)] : part === 'b' ? [world('dark', 'B06', 3.6)] : [world('dark', 'B06', 5.3), world('dawn', 'B07', 0.2)];
  const root = new THREE.Scene();
  for (const w of worlds) root.add(w.sc);
  const activeAt = (F) => (worlds.length > 1 && F >= F_DAWN ? worlds[1] : worlds[0]);
  let act = worlds[0];
  const show = (wd) => {
    act = wd;
    for (const w of worlds) w.sc.visible = w === wd;
    root.background = wd.sc.background; root.environment = wd.sc.environment; root.environmentIntensity = wd.sc.environmentIntensity ?? 1; root.fog = wd.sc.fog;
  };
  show(worlds[0]);

  // REACH_GRIP: shoulder to the rail centre with the hand's palm on the rail (hand centre 1.91, its end 2.12, the rail
  // 0.12 deep); during the rip the reach eases to the S06-rip still's own (measured at init), and the tear's progress e
  // is solved from it, so his hands carry the rail out (ripK 0.6067 exactly at F565)
  const REACH_GRIP = 2.2;
  let reachStill = null, eRel = null;
  const shoulders = (m) => { m.updateMatrixWorld(true); const r = m.userData.rig; return [r.armL.getWorldPosition(V(0, 0, 0)), r.armR.getWorldPosition(V(0, 0, 0))]; };
  const railPts = (blind) => {
    const grab = blind.userData.bottomRail.getWorldPosition(V(0, 0, 0));
    const along = V(0, 0, 1).applyQuaternion(blind.userData.bottomRail.getWorldQuaternion(new THREE.Quaternion()));
    const half = blind.userData.len / 2 - 0.9;
    // on the wall the palms take the rail from the room side and below (not through the slats); none at the still
    const off = V(0.2, -0.12, 0).multiplyScalar(1 - clamp01((blind.userData.eRip || 0) / 0.6067));
    return [grab.clone().addScaledVector(along, Math.min(half, 1.0)).add(off), grab.clone().addScaledVector(along, -Math.min(half, 0.2)).add(off)];
  };
  const meanReach = (m, blind) => { const [sL, sR] = shoulders(m), [pL, pR] = railPts(blind); return Math.min(sL.distanceTo(pL), sR.distanceTo(pR)); }; // the nearer hand
  function bodyAt(m, F, rx) {
    const r = m.userData.rig, lean = hermite(LEAN_K, F);
    m.rotation.set(0, -Math.PI / 2, 0); m.position.set(rx, 0, hermite(RZ_K, F));
    r.body.position.set(0, 0, 0); r.body.rotation.set(lean, 0, 0); r.head.rotation.set(0, 0, 0);
    m.updateMatrixWorld(true);
    return lean;
  }
  // during the rip: he backs off while still too close to tear it (no hand into the slats), else his hands carry the rail
  // out (the tear's progress e where straight arms hold it); the reach eases from the grip's to the S06-rip still's
  function ripSolve(m, F, blind, rx) {
    const k = clamp01((F - F_RIP) / (F_RIP_STILL - F_RIP)), target = lerp(REACH_GRIP, reachStill, k * k * (3 - 2 * k));
    bodyAt(m, F, rx); blindAt(blind, F, 0);
    if (meanReach(m, blind) < target) {
      let lo = rx, hi = rx + 2;
      for (let i = 0; i < 24; i++) { const mid = 0.5 * (lo + hi); bodyAt(m, F, mid); if (meanReach(m, blind) > target) hi = mid; else lo = mid; }
      return { rx: 0.5 * (lo + hi), e: 0 };
    }
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { const mid = 0.5 * (lo + hi); blindAt(blind, F, mid); if (meanReach(m, blind) > target) lo = mid; else hi = mid; }
    return { rx, e: 0.5 * (lo + hi) };
  }
  // the whole state at frame F: the blind (and its tear), then Milo on it
  function poseAll(m, F, blind) {
    const r = m.userData.rig;
    let rx = hermite(RX_K, F);
    let lean = bodyAt(m, F, rx);
    let e = 0;
    if (F < F_RIP) {
      blindAt(blind, F, 0);
      // holding the rail on the wall: never closer than straight arms allow (he backs off rather than push a hand in)
      const wg = Math.min(hermite(W_RAILL, F), hermite(W_RAILR, F));
      if (wg > 0.001 && meanReach(m, blind) < REACH_GRIP) {
        let lo = rx, hi = rx + 2;
        for (let i = 0; i < 24; i++) { const mid = 0.5 * (lo + hi); bodyAt(m, F, mid); if (meanReach(m, blind) > REACH_GRIP) hi = mid; else lo = mid; }
        rx = lerp(rx, 0.5 * (lo + hi), wg); lean = bodyAt(m, F, rx);
      }
    } else {
      if (F <= F_REL) {
        const rs = ripSolve(m, F, blind, rx);
        rx = rs.rx;
        // the tear never goes back: the furthest it has been pulled so far (sampled every half frame since F_RIP)
        e = rs.e;
        for (let f = F_RIP; f < F - 0.01; f += 0.5) e = Math.max(e, ripSolve(m, f, blind, hermite(RX_K, f)).e);
        lean = bodyAt(m, F, rx);
      } else e = eRel;
      blindAt(blind, F, e);
    }
    // legs: each foot on its floor mark (rigid legs: angle from the hip to the mark); a stepping leg splays out a little;
    // the body rides on the feet (lifted so no sole sinks)
    let low = Infinity;
    for (const side of ['L', 'R']) {
      const { x, swing } = footX(side, F);
      const leg = side === 'L' ? r.legL : r.legR;
      leg.rotation.set(legTo(-rx, lean, -x), 0, (side === 'L' ? 1 : -1) * 0.3 * swing);
      m.updateMatrixWorld(true);
      low = Math.min(low, leg.localToWorld(V(0, -2, 0)).y);
    }
    if (low < 0) m.position.y = -low;
    m.updateMatrixWorld(true);
    const [railL, railR] = railPts(blind);
    const pullW = blind.userData.pull.getWorldPosition(V(0, 0, 0)).add(V(0.15, -0.1, 0));
    const hp = r.head.getWorldPosition(V(0, 0, 0));
    const fl = [hermite(FREE_L, F), 0, -0.1], fr = [hermite(FREE_R, F), 0, 0.1];
    // left arm: the pull, then the rail, else free
    const wp = hermite(W_PULL, F), wrl = hermite(W_RAILL, F);
    if (wp > 0.001) armAim(m, r.armL, pullW, wp, fl); else armAim(m, r.armL, railL, wrl, fl);
    // right arm: up toward the blind (the jam still), then the rail, then over his eyes (dawn), else free
    const wr = hermite(W_RAISE, F), wrr = hermite(W_RAILR, F), we = hermite(W_EYES, F);
    if (we > 0.001) armAim(m, r.armR, hp.clone().add(V(-0.9, 0.35, -0.35)), we, fr);
    else if (wr > 0.001) armAim(m, r.armR, m.position.clone().add(V(-0.9, 2.2, -1.2)), wr, fr);
    else armAim(m, r.armR, railR, wrr, fr);
    r.head.rotation.set(hermite(HX_K, F), hermite(HY_K, F), 0);
    m.updateMatrixWorld(true);
    const [sL, sR] = shoulders(m);
    return { e, reachL: sL.distanceTo(railL), reachR: sR.distanceTo(railR) };
  }
  if (part === 'c') { // the still's reach at F565 (its lib pose: ripK 0.6067), and the tear where he lets go
    const wd = worlds[0];
    bodyAt(wd.milo, F_RIP_STILL, hermite(RX_K, F_RIP_STILL)); blindAt(wd.blind, F_RIP_STILL, ripKOf(F_RIP_STILL));
    reachStill = meanReach(wd.milo, wd.blind);
    eRel = poseAll(wd.milo, F_REL, wd.blind).e;
  }

  // the still's cold rim, parked where the still put it (on the head at the still's frame) so no light patch wanders over
  // the blind while he moves
  for (const wd of worlds) if (wd.rim) {
    const Fs = part === 'b' ? F_JAM_STILL : F_RIP_STILL;
    poseAll(wd.milo, Fs, wd.blind);
    const hp = wd.milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
    wd.rim.position.copy(hp.clone().add(V(-1.2, 2.2, -3.0))); wd.rim.target.position.copy(hp.clone().add(V(0, -1.4, 0))); wd.rim.target.updateMatrixWorld();
  }
  // fix phase (look must_fix, S06c): right after the slab lands (F574-F581) the top of his hand turned into the parked
  // cold rim and flared near-white for 3 frames (frame luma 12.6 -> 16.4 -> 12.6, in the caption band next to RRRIP).
  // His arms' materials go fully matte through those frames (eased in F571-F574, out F581-F584): no specular, no
  // clearcoat, the diffuse a touch lower, so the hand stays below the blind's brightness. The stills (F565, F607) are
  // untouched.
  const armMats = [];
  for (const wd of worlds) if (wd.milo && part === 'c') {
    const r = wd.milo.userData.rig;
    for (const a of [r.armL, r.armR]) a.traverse((o) => { if (o.isMesh && o.material) {
      o.material = o.material.clone();
      armMats.push({ m: o.material, rough: o.material.roughness, cc: o.material.clearcoat ?? 0, spec: o.material.specularIntensity ?? 1, col: o.material.color.clone() });
    } });
  }
  const matte = (F) => {
    const w = F <= 571 || F >= 584 ? 0 : F < 574 ? (F - 571) / 3 : F > 581 ? (584 - F) / 3 : 1;
    for (const a of armMats) {
      a.m.roughness = lerp(a.rough, 1, w);
      if ('clearcoat' in a.m) a.m.clearcoat = lerp(a.cc, 0, w);
      if ('specularIntensity' in a.m) a.m.specularIntensity = lerp(a.spec, 0, w);
      a.m.color.copy(a.col).multiplyScalar(1 - P(params, 'handDim', 0.35) * w);
    }
  };
  const setState = (t) => {
    const F = f0 + t * FPS;
    if (armMats.length) matte(F);
    if (part === 'a') { // the slow push through the still
      camera.position.copy(camHome).lerp(look, 0.015 * (F - 386) / 20); camera.lookAt(look); camera.updateMatrixWorld(true);
      return;
    }
    const wd = act;
    poseAll(wd.milo, F, wd.blind);
    if (part === 'c' && F >= 597) breathe(wd.milo, F / FPS, { amt: 1.6, rate: 1.3, anchor: F_B07 / FPS });
  };
  const fast = [[503, 510, 3], [511.5, 517, 6], [520, 524, 3], [529, 533, 3], [553.5, 581, 6], [601.5, 606, 6]];
  const subs = (t) => { const F = f0 + t * FPS; if (Math.abs(F - F_DAWN) < 0.5) return 1; for (const [a, b, n] of fast) if (F >= a && F <= b) return P(params, 'subs', n); return 1; };
  const focus = () => (act.milo ? act.milo.userData.rig.head.getWorldPosition(V(0, 0, 0)) : WINDOW.inside.clone());
  setState(part === 'a' ? (386 - f0) / FPS : 0);
  if (params.report) {
    const rows = [];
    for (let lf = 0; lf < SEG.frames; lf++) {
      const F = f0 + lf; show(activeAt(F)); setState(lf / FPS);
      const row = { lf, F };
      if (act.milo) { const rc = poseAll(act.milo, F, act.blind); row.reach = [+rc.reachL.toFixed(2), +rc.reachR.toFixed(2)]; row.e = +rc.e.toFixed(4); setState(lf / FPS); }
      if (act.milo) {
        const r = act.milo.userData.rig, b = act.blind;
        const fp = (leg) => { const q = leg.localToWorld(V(0, -2, 0)); return [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2)]; };
        Object.assign(row, { root: act.milo.position.toArray().map((x) => +x.toFixed(2)), lean: +r.body.rotation.x.toFixed(3),
          legL: +r.legL.rotation.x.toFixed(3), legR: +r.legR.rotation.x.toFixed(3), footL: fp(r.legL), footR: fp(r.legR),
          blindPos: b.position.toArray().map((x) => +x.toFixed(2)), stackRot: +b.userData.stack.rotation.x.toFixed(3), stackScale: +b.userData.stack.scale.y.toFixed(3),
          light: act.light, px: pixels(camera, W, H, { head: r.head.getWorldPosition(V(0, 0, 0)), rail: b.userData.bottomRail.getWorldPosition(V(0, 0, 0)), fL: r.legL.localToWorld(V(0, -2, 0)), fR: r.legR.localToWorld(V(0, -2, 0)) }) });
        if (part === 'c') { const bb = new THREE.Box3().setFromObject(b); const gb = gap(act.milo, b); Object.assign(row, { gapBlind: +gb.d.toFixed(3), gapPair: gb.pair.map((o) => { const n = []; for (let q = o; q && n.length < 4; q = q.parent) n.push(q.name || (q === act.milo.userData.rig.armL ? 'armL' : q === act.milo.userData.rig.armR ? 'armR' : q === act.milo.userData.rig.legL ? 'legL' : q === act.milo.userData.rig.legR ? 'legR' : q === act.milo.userData.rig.head ? 'head' : q === act.milo.userData.rig.body ? 'body' : '?')); return n.join('<'); }), gapAt: gb.pair[0].getWorldPosition(V(0, 0, 0)).toArray().map((x) => +x.toFixed(2)), blindMin: bb.min.toArray().map((x) => +x.toFixed(2)), blindMax: bb.max.toArray().map((x) => +x.toFixed(2)) }); }
      } else row.cam = camera.position.toArray().map((x) => +x.toFixed(3));
      rows.push(row);
    }
    console.error('REPORT ' + JSON.stringify(rows));
    show(worlds[0]);
  }
  const job = animBake(renderer, root, camera, W, H, { focus, exposure: 2.0, setState, subs });
  const upd = job.update;
  job.update = (t) => {
    const F = Math.round(f0 + t * FPS);
    const wd = activeAt(F); if (wd !== act) show(wd);
    renderer.toneMappingExposure = P(params, 'exposure', wd.light === 'dawn' ? 1.0 : 2.0);
    upd(t);
  };
  return job;
}
