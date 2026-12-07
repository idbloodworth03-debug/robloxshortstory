// S08 (Part 4 "Never Dark", B09 0:31.97, B15 1:01.68, B16 1:06.82): the laundromat's glass door from inside, low
// three-quarter: the door, its push bar and the small brass bell, the lit strip of sidewalk outside and the black street
// beyond. A local three.js storyboard mockup (not AI output, not a final frame). Light: 'laundromat' (the shadowless rig,
// lib/ep04-set.js laundromatLight; outside, the strip lit flat to the clean edge at z 5.4, black past it).
//   B09 'Not one dark corner.': in the 0.6 s lead the door swings open (outward; the bell) and the boys step in out of the
//       black, Milo first, Brody behind with the laundry basket on his hip; Milo, just inside, lets his shoulders drop.
//   B15 (lead + 'SnackSprint. Forty nuggets for Brody.'): the empty lit strip under the voice; nobody there, black beyond.
//       (The dryer keeps tumbling under the voice, question 14: sound only, it is not in this frame.)
//   B16 'It heard last night's driver. Real drivers walk in.': the door bangs open (bell), Brody is out on the lit strip,
//       his back to us, walking to the edge, waving at the dark, hands empty (his phone stays on the table, plugged in);
//       on 'walk' Milo's arm and sleeve shoot in from frame left for the door as it swings shut; at 4.18 s his front foot
//       (his left, the GREEN slide, the one left on the line in S15) is half its length into the black, seen through the
//       swinging door's glass: hard cut to black. Review fixes: in b16 he is out past the swinging leaf (it cut through
//       him; rep.leafVsBrody counts his vertices either side of it), 0.4 further from the hinge; b16-end: the green foot
//       leads, both legs splayed so it reads past the blue one.
// FRAMES (params.tag):
//   ''         S08.png         B09 t 0.42: the door swung open, the bell swinging, Milo stepping over the threshold, Brody behind.
//   'end'      S08-end.png     B09 t 2.2 (just before the cut on 'Bro.'): both inside, Milo's shoulders down; the door still
//                              standing open behind them (the state table: it swings out on the bell and stays out in B09).
//   'b15'      S08-b15.png     B15 t 1.6: the empty lit strip, the door shut, the black street; nobody.
//   'b16'      S08-b16.png     B16 'walk' + 0.25: Brody out on the strip waving at the dark, Milo's arm in from frame left.
//   'b16-end'  S08-b16-end.png B16 4.15 (the last frame before the black): his front foot at the edge, going into the black.
// CAMERA below (CAMERA.pos/target/fov). params: cam / look / fov overrides, t, report.
import * as THREE from 'three';
import { makeLaundryBasket, basketOnHip, LAUND, aimLimbP4 } from '../../lib/ep04-set.js';
import { EASE, remap } from '../../lib/anim-g4.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, groundFig, feetY, plantLegs, standAt, pixels, layoutL, screenBox, wordAt, V } from '../../lib/ep04-shots-laund.js';
import { p4State, dryerAngleAt, OPEN_P4 } from '../../lib/ep04-set.js';
import { segOfG3, beatT, animBakeG3, snapRig, gaitFeet, poseWalk, aimArm, breathe, keysF, hermiteF, sine, smooth, overshoot, clamp01, lerp, frameOf, F, FPS, meshPoints, localBox, hitsBox, makeGait, frontWallHits, minGap } from '../../lib/ep04-anim-g3.js';

export const CAMERA = { pos: [-4.5, 4.6, -7.0], target: [1.0, 2.0, 4.0], fov: 72, label: 'S08' };
export const TAGS = {
  '': { beat: 'B09', t: 0.42 }, end: { beat: 'B09', t: 2.2 }, b15: { beat: 'B15', t: 1.6 },
  b16: { beat: 'B16', t: wordAt('B16', 'walk') + 0.25 }, 'b16-end': { beat: 'B16', t: 4.15 },
};
const walkPose = (fig, k = 1, { arms = 1 } = {}) => {   // a toy stride: k -1..1 (which leg leads)
  const r = fig.userData.rig; r.legL.rotation.set(-0.38 * k, 0, 0); r.legR.rotation.set(0.38 * k, 0, 0);
  r.armL.rotation.set(0.3 * k * arms, 0, 0.04); r.armR.rotation.set(-0.3 * k * arms, 0, -0.04); fig.updateMatrixWorld(true);
};

async function stillS08({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S08: unknown tag ' + tag);
  const t = P(params, 't', T.t);
  const { s, scene, L4, lt } = laundBase(renderer, 'S08', T.beat, t);
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { door: +(s.laundromatDoorOpen || 0).toFixed(3), bell: +s.bell.toFixed(3), aptWindow: s.aptWindow, dryer: s.dryer, phones: s.phones, clock: s.clock } };
  const milo = makeMiloL(), brody = makeBrodyL(); scene.add(milo, brody);
  milo.visible = brody.visible = false;
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', CAMERA.fov), W / H, 0.05, 160); c.position.copy(v3(P(params, 'cam', CAMERA.pos))); c.lookAt(v3(P(params, 'look', CAMERA.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  let focus = V(0, 3.6, 0.2), keys = ['pushBar', 'bell', 'edgeC'];
  const pts = { pushBar: null, bell: null, edgeC: V(0, 0, LAUND.sidewalk.edge) };

  if (T.beat === 'B09' && tag === '') {
    // the arrival: Milo over the threshold (left foot leading), Brody a step behind him on the strip, the basket on his hip
    milo.visible = brody.visible = true;
    standAt(milo, v3(P(params, 'milo', [0.55, 0, -0.75])), Math.PI + 0.3); walkPose(milo, 1);
    milo.userData.rig.head.rotation.set(-0.12, 0.2, 0);   // eyes up: the white room
    // Brody a few steps behind, still out on the lit strip (clear of the open leaf), the basket on his left hip
    standAt(brody, v3(P(params, 'brody', [1.7, 0, 5.3])), P(params, 'byaw', 3.0));   // review fix: turned so the basket on his left hip reads in the doorway, clear of the open leaf (rep.leafVsBrody) walkPose(brody, -1, { arms: 0.4 });
    basketOnHip(brody, makeLaundryBasket());
    brody.userData.rig.head.rotation.set(-0.1, -0.15, 0);
    groundFig(milo); groundFig(brody);
    focus = milo.userData.rig.head.getWorldPosition(V());
    keys.push('miloFace', 'brodyFace');
  } else if (T.beat === 'B09') {
    // just inside (the door still open behind them); Milo's shoulders drop (arms hang, head level, a breath out); Brody beside him,
    // the basket on his hip, looking round the room
    milo.visible = brody.visible = true;
    standAt(milo, v3(P(params, 'milo', [-3.0, 0, -2.1])), Math.PI + 0.5);
    const mr = milo.userData.rig; mr.armL.rotation.set(0.05, 0, 0.02); mr.armR.rotation.set(0.05, 0, -0.02); mr.body.position.y = -0.06; mr.head.rotation.set(0.12, 0, 0);
    standAt(brody, v3(P(params, 'brody', [0.6, 0, -1.0])), P(params, 'byaw', 2.6));   // review fix: his left hip (the basket) turned to the lens, Milo a step right of it
    basketOnHip(brody, makeLaundryBasket());
    brody.userData.rig.head.rotation.set(-0.18, 0.3, 0);
    groundFig(milo); groundFig(brody);
    focus = milo.userData.rig.head.getWorldPosition(V());
    keys.push('miloFace', 'brodyFace');
  } else if (T.beat === 'B16') {
    // Brody out on the strip, back to us, waving at the dark with his right (wristband) hand; his front foot is the green
    // (left) one. Milo's arm shoots in from frame left for the door (only the arm and sleeve in frame).
    brody.visible = true;
    // review fixes: he walks 0.4 further from the hinge side (bx 1.0 -> 1.4, clear of the swinging leaf); b16-end: the
    // GREEN (left) slide leads, more than half its length past the edge (past 0.55), seen through the open glass
    const endF = tag === 'b16-end', lead = endF ? 'legL' : 'legR';
    const zFront = endF ? LAUND.sidewalk.edge + P(params, 'past', 0.55) : P(params, 'zFront', 5.0);   // b16: 3.75 -> 5.0, past the swinging leaf (it cut through him)
    standAt(brody, V(P(params, 'bx', endF ? 1.4 : 1.4), 0, zFront - 0.78), P(params, 'byaw', -0.12));
    walkPose(brody, endF ? 1 : -1, { arms: 0.3 });   // b16: his right leg leading; b16-end: the left (green slide) steps into the black
    const br = brody.userData.rig; br.armR.rotation.set(-0.25, 0, -2.8); br.head.rotation.set(-0.12, 0, 0);   // the wave: his right (wristband) arm up high
    br.legL.rotation.z = endF ? P(params, 'splay', 0.3) : 0.12; br.legR.rotation.z = endF ? -P(params, 'splayR', 0.32) : -0.1;   // a wide step: both slides read (b16-end: the green one out from behind the blue)
    groundFig(brody);
    // put the leading foot's toe exactly at zFront (b16-end: just past the line, into the black)
    const toe = new THREE.Box3().setFromObject(br[lead]).max.z; brody.position.z += zFront - toe; brody.updateMatrixWorld(true);
    rep.lead = lead;
    milo.visible = true;
    const late = tag === 'b16-end';
    standAt(milo, v3(P(params, 'milo', late ? [2.3, 0, -2.1] : [2.6, 0, -2.7])), P(params, 'miloYaw', -0.35)); walkPose(milo, 0.8);
    aimLimbP4(milo.userData.rig.armR, v3(P(params, 'reach', late ? [0.9, 3.65, -0.25] : [1.15, 3.7, -0.35])));
    milo.userData.rig.head.rotation.set(0.0, 0, 0); milo.updateMatrixWorld(true);
    focus = V(0.3, 3.4, 1.8);
    keys.push('brodyHead', 'brodyFrontToe', 'miloHand');
  }
  const leaf = L4.userData.door.leaf;
  pts.pushBar = leaf.localToWorld(V(LAUND.door.leafW / 2, 3.6, -0.42));
  pts.bell = L4.userData.bell.group.getWorldPosition(V()).add(V(0, -0.2, 0));
  if (milo.visible) { pts.miloFace = milo.userData.rig.head.localToWorld(V(0, 0, 0.62)); pts.miloHand = milo.userData.rig.armR.localToWorld(V(0, -1.9, 0)); }
  if (brody.visible) { pts.brodyFace = brody.userData.rig.head.localToWorld(V(0, 0, 0.62)); pts.brodyHead = brody.userData.rig.head.getWorldPosition(V());
    const bl = new THREE.Box3().setFromObject(brody.userData.rig[rep.lead || 'legR']); pts.brodyFrontToe = V((bl.min.x + bl.max.x) / 2, 0.05, bl.max.z);
    pts.brodyFrontHeel = V((bl.min.x + bl.max.x) / 2, 0.05, bl.min.z); }
  lt.finish();
  if (params.report) {
    rep.px = pixels(camera, W, H, pts);
    rep.layout = layoutL(rep.px, keys);
    if (milo.visible) { rep.miloFeet = feetY(milo); rep.miloBox = screenBox(camera, [milo.userData.rig.body], W, H); rep.miloTorsoBox = screenBox(camera, [milo.userData.rig.torso, milo.userData.rig.head], W, H); }
    if (brody.visible) { const bk = brody.getObjectByName('LAUNDRY_BASKET') || brody.userData.rig.body.children.find((o) => o.name && /BASKET/i.test(o.name)); if (bk) rep.basketBox = screenBox(camera, [bk], W, H);
      rep.brodyFeet = feetY(brody); rep.brodyBox = screenBox(camera, [brody], W, H);
      rep.brodySoles = Object.fromEntries(['legL', 'legR'].map((k) => { const b = new THREE.Box3().setFromObject(brody.userData.rig[k]); return [k, [+((b.min.x + b.max.x) / 2).toFixed(3), +((b.min.z + b.max.z) / 2).toFixed(3), +b.min.z.toFixed(3), +b.max.z.toFixed(3)]]; }));
      rep.brodyRoot = brody.position.toArray().map((x) => +x.toFixed(4)); rep.brodyLegEnds = Object.fromEntries(['legL', 'legR'].map((k) => [k, brody.userData.rig[k].localToWorld(V(0, -2, 0)).toArray().map((x) => +x.toFixed(4))])); rep.brodyLegs = { L: [brody.userData.rig.legL.rotation.x, brody.userData.rig.legL.rotation.z].map((x) => +x.toFixed(3)), R: [brody.userData.rig.legR.rotation.x, brody.userData.rig.legR.rotation.z].map((x) => +x.toFixed(3)) };
      // the leaf vs Brody in 3D: his mesh vertices in the leaf's frame, over the leaf's own extent (both signs = a clip)
      const inv = new THREE.Matrix4().copy(leaf.matrixWorld).invert(), lb = new THREE.Box3(); leaf.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); lb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().copy(inv).multiply(o.matrixWorld))); } });
      const side = { front: 0, back: 0, minAbs: 99 }, v = new THREE.Vector3();
      brody.traverse((o) => { if (!o.isMesh || !o.visible) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
        if (v.x < lb.min.x || v.x > lb.max.x || v.y < lb.min.y || v.y > lb.max.y) continue; if (v.z > lb.max.z) side.front++; else if (v.z < lb.min.z) side.back++; else { side.inside = (side.inside || 0) + 1; let q = o; while (q && !['armL', 'armR', 'legL', 'legR', 'head', 'torso', 'body'].some((k) => brody.userData.rig[k] === q)) q = q.parent; const nm = q ? Object.keys(brody.userData.rig).find((k) => brody.userData.rig[k] === q) : '?'; (side.parts = side.parts || {})[nm] = 1; } side.minAbs = Math.min(side.minAbs, Math.abs(v.z - (lb.min.z + lb.max.z) / 2)); } });
      rep.leafVsBrody = { ...side, minAbs: +side.minAbs.toFixed(3), leafEnd: r2(leaf.localToWorld(V(3.7, 0, 0))), leafHinge: r2(leaf.localToWorld(V(0, 0, 0))), brodyAt: r2(brody.position) }; }
    rep.camera = { pos: r2(camera.position), target: P(params, 'look', CAMERA.target), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus, ap: P(params, 'ap', 0.0003), vig: P(params, 'vig', 0.12) });
}

// ================================================================================================ ANIMATION (step 4, G3)
// S08a (B09, f0-69): f0 Milo, outside on the latch side, yanks the door open by its pull (the state table swings it OUT,
//   0 -> 1.15 rad over 0.6 s; the bell on 0.05 s; his hand off it by f3) and hurries in round the swinging leaf. The open
//   leaf leaves a 3.36-wide gap to the latch jamb and he is 4.0 wide, so he goes through side-on, facing the glass, head
//   turned into the room: in the doorway on f13 (S08.png's moment: there he is already inside; the outward door sweeps the
//   spot he would need to stand on, so the clip is about 3 frames later), over the threshold on f16, curving to his spot
//   by the washers (S08-end) by f46; f39 'corner': his shoulders drop (arms to a hang, a breath out, his head tips down).
//   Brody comes out of the black with the basket on his hip, stands on the strip f10-14 (S08.png: feet together, looking
//   in), goes out wide of the leaf's edge, then side-steps through the gap basket hip first, in by f49, turns to the room
//   and settles by the jamb (S08-end) on f65.
// S08b (B15, f0-123): nobody, the door shut, the black street; nothing moves; from f48 (S08-b15) a slow creep 1.00 ->
//   1.07 toward the edge (an exact viewport punch, no resampling) to the last frame.
// S08c (B16, f0-124): f0 Brody's hands hit the push bar (the door bangs OUT, 0 -> 1.15 rad over 0.35 s), he shoulders
//   through side-on and walks out on the lit strip, back to us, keeping clear of the open leaf (it swings back toward
//   shut from 'walk' - 0.2 s), waving at the dark (right, wristband arm up from f52); f91 'walk': Milo's arm and sleeve
//   shoot in from frame left for the door; f124 his green (left) slide lands half its length past the light's edge.
// The dryer is driven every sub-frame (not in this frame). Report mode (params.report) prints per frame: clearance of
// each boy against the leaf (+ push bar, pull handle) and the front wall / jambs, the boy-boy gap, the touchdowns.
const PI = Math.PI;
const S08_ANIM = {
  milo_a: {   // the grip on the pull (f0-2), round the swinging leaf, side-on (facing the glass) down the 3.36-wide gap between leaf and jamb, over the threshold ~f16; then (Fix phase, look review: he ran at the lens in ~9 frames with 5-frame steps and stepped in place after) he slows to a calm walk: three 8-10-frame steps (L f16, R f24, L f34, R f44) curving in to his spot by the washers, a closing step (L f52), still from f54
    x: [[0, 3.1], [2, 3.07], [4, 2.72], [7, 1.85], [10, 1.05], [13, 0.4], [16, 0.1], [20, 0.02], [25, -0.1], [31, -0.7], [38, -1.65], [45, -2.5], [50, -2.9], [54, -3]],
    z: [[0, 2.7], [2, 2.72], [4, 2.68], [7, 2.45], [10, 1.95], [13, 1.1], [16, 0.35], [20, -0.5], [25, -1.35], [31, -2.15], [38, -2.45], [45, -2.35], [50, -2.15], [54, -2.1]],
    yaw: [[0, 4.49], [3, 4.55], [7, 4.75], [10, 5], [13, 5.13], [16, 5.05], [20, 4.8], [25, 4.45], [31, 4.2], [38, 3.95], [45, 3.75], [50, 3.66], [54, 3.64]],
    lean: [[0, -0.06], [2, -0.08], [4, 0.06], [8, 0.12], [14, 0.08], [22, 0.05], [36, 0.03], [48, 0]],
    steps: [
      { side: 'L', up: 2, tm: 0 }, { side: 'R', up: 7, tm: 0 }, { side: 'L', down: 6, up: 12 }, { side: 'R', down: 11, up: 17 },
      { side: 'L', down: 16, up: 26 }, { side: 'R', down: 24, up: 36 }, { side: 'L', down: 34, up: 46 },
      { side: 'R', down: 44, tm: 56 }, { side: 'L', down: 52, tm: 56 }],
    lift: 0.3, track: 0.5,
  },
  brody_a: {   // on the strip f10-14 (S08.png), out wide of the leaf's edge with the basket, then side-on (basket hip first) through the gap, in on ~f47, the turn to the room
    x: [[0, 2], [5, 1.84], [10, 1.7], [14, 1.7], [18, 2.72], [22, 3.25], [26, 2.8], [30, 1.85], [33, 1.5], [37, 1.2], [41, 0.85], [45, 0.48], [49, 0.12], [53, -0.08], [56, -0.08], [59, 0.12], [62, 0.38], [65, 0.6]],
    z: [[0, 7.15], [5, 6.15], [10, 5.3], [14, 5.3], [18, 4.85], [22, 4], [26, 3.1], [30, 2.4], [33, 1.98], [37, 1.45], [41, 0.9], [45, 0.35], [49, -0.2], [53, -0.85], [56, -1.3], [59, -1.45], [62, -1.25], [65, -1]],
    yaw: [[0, 3.05], [10, 3], [14, 3], [18, 3.05], [22, 3.05], [26, 2.8], [30, 2.4], [33, 2.15], [37, 2.1], [49, 2.12], [53, 2.2], [56, 2.3], [59, 2.42], [62, 2.53], [65, 2.6]],
    lean: [[0, 0.04], [10, 0], [15, 0], [21, 0.04], [56, 0.03], [64, 0]],
    steps: [
      { side: 'L', up: -3, tm: -6 }, { side: 'R', up: 2, tm: -1 }, { side: 'L', down: 4, up: 15, tm: 13 }, { side: 'R', down: 10, up: 19, tm: 13 },
      { side: 'L', down: 18, up: 23 }, { side: 'R', down: 22, up: 27 }, { side: 'L', down: 26, up: 31 }, { side: 'R', down: 30, up: 35 },
      { side: 'L', down: 34, up: 39 }, { side: 'R', down: 38, up: 43 }, { side: 'L', down: 42, up: 47 }, { side: 'R', down: 46, up: 51 },
      { side: 'L', down: 50, up: 55 }, { side: 'R', down: 54, up: 58 }, { side: 'L', down: 57, up: 61 }, { side: 'R', down: 60, tm: 70 },
      { side: 'L', down: 64, tm: 70 }],
    lift: 0.2, track: 0.55,
  },
  creep: { from: 48, to: 123, zoom: 1.07 },
  wave: { fwd: 48, from: 92, ramp: 6, c: -2.85, a: 0.18, ref: 98.58 },   // armR.z = c - a sin(2 pi (f - ref) / 13): -2.80 on f98 and f124 (the stills)
  brody_c: {
    x: [[0, 0], [6, 0], [12, 0.05], [18, 0.15], [23, 0.7], [28, 1.35], [34, 1.9], [44, 2.3], [56, 2.45], [71, 2.42], [84, 2.4], [98, 2.25], [110, 1.97], [124, 1.82]],
    z: [[0, -2.3], [6, -1.55], [12, -0.6], [18, 0.45], [23, 0.95], [28, 1.35], [34, 1.85], [44, 2.4], [56, 2.75], [71, 3.05], [84, 3.75], [98, 4.1], [110, 4.32], [124, 4.5]],
    yaw: [[0, 0], [4, -0.3], [9, -1], [14, -1.1], [19, -1.05], [24, -0.8], [29, -0.45], [35, -0.2], [44, -0.05], [60, 0], [84, -0.1], [98, -0.12], [124, -0.12]],
    lean: [[0, 0.1], [4, 0.14], [10, 0.1], [24, 0.05], [40, 0.02], [60, 0]],
    steps: [{ side: 'R', up: 6, tm: -2 }, { side: 'L', up: -4, tm: -9 }, { side: 'L', down: 4, up: 12 },
      { side: 'R', down: 11, up: 19 }, { side: 'L', down: 18, up: 26 }, { side: 'R', down: 25, up: 34 },
      { side: 'L', down: 33, up: 43 }, { side: 'R', down: 42, up: 53 }, { side: 'L', down: 52, up: 63 },
      { side: 'R', down: 62, up: 73 }, { side: 'L', down: 71, up: 109, at: [2.75, 3.2] }, { side: 'R', down: 84, up: 101, at: [1.3, 4.0] },
      { side: 'R', down: 109, at: [0.7, 3.7] }, { side: 'L', down: 124, at: [2.95, 5.3] }],   // (Fix phase, sync review: on f124 the green slide was hidden behind the
      // door's stile and his own right leg) once the leaf has swung back past him (f100) his path eases 0.4 to frame right
      // and two last steps open into the approved S08-b16-end stance: the right (blue) foot out to his right (f101-109),
      // the left (green) foot forward and out to his left (f109-124: the last slap lands on f124, the event), half its
      // length past the light's clean edge (z 5.4), clear of the stile and the right leg; the green reads in the clear glass f118-124
    lift: 0.22, track: 0.55,
  },
  milo_c: {
    x: [[0, 6.5], [80, 4.6], [91, 3.25], [98, 2.6], [124, 2.3]],
    z: [[0, -4.6], [80, -3.9], [91, -3.1], [98, -2.7], [124, -2.1]],
    yaw: [[0, -0.3], [98, -0.35], [124, -0.35]],
    lean: [[0, 0], [86, 0.05], [96, 0.12], [124, 0.1]],
    steps: [{ side: 'L', up: 82, tm: 70 }, { side: 'R', up: 87, tm: 76 }, { side: 'L', down: 88, up: 95 }, { side: 'R', down: 94, up: 104 },
      { side: 'L', down: 103 }, { side: 'R', down: 116 }],
    lift: 0.25, track: 0.5,
  },
};

async function animS08({ W, H, params, renderer }, seg) {
  const id = seg.id, b0 = beatT(seg, 0), rp = params.report;
  const { scene, L4, lt } = laundBase(renderer, 'S08', b0.beat, Math.max(0, b0.t));
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, W / H, 0.05, 160);
  camera.position.copy(v3(CAMERA.pos)); camera.lookAt(v3(CAMERA.target)); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
  const milo = makeMiloL(), brody = makeBrodyL(); scene.add(milo, brody);
  const door = L4.userData.door, leaf = door.leaf, bell = L4.userData.bell;
  const A = { ...S08_ANIM, ...(params.anim || {}) };
  if (id === 'S08a') basketOnHip(brody, makeLaundryBasket());
  milo.visible = id !== 'S08b'; brody.visible = id !== 'S08b';
  const resetM = snapRig(milo), resetB = snapRig(brody);
  const mr = milo.userData.rig, br = brody.userData.rig;
  const fr = (tt) => tt * FPS;
  const world = (tt) => {
    const b = beatT(seg, tt), st = p4State(b.beat, b.t);
    door.setOpen(st.laundromatDoorOpen || 0); bell.setSwing(st.bell || 0);
    L4.userData.setDryer(dryerAngleAt(seg.epT0 + tt, OPEN_P4.q14));
    L4.updateMatrixWorld(true);
    return st;
  };
  const hs = (fig, x, y, z) => { fig.userData.rig.head.rotation.set(x, y, z); };
  let focus = V(0, 3.6, 0.2), crop = null, cropAt = null, subs = () => 1;
  let setFigs = () => {};
  const gM = id === 'S08a' ? makeGait(A.milo_a) : id === 'S08c' ? makeGait(A.milo_c) : null;
  const gB = id === 'S08a' ? makeGait(A.brody_a) : id === 'S08c' ? makeGait(A.brody_c) : null;

  if (id === 'S08a') {
    const edgeL = V(LAUND.door.leafW - 0.45, 3.75, 0.65);   // in front of the outside pull (leaf frame): Milo's grip
    setFigs = (tt) => {
      const f = fr(tt);
      // Milo: the yank (f0-2 his right hand hooked on the leaf's edge, let go by f4), the hurried entry, the stop
      resetM(); const pm = gM.pose(tt);
      poseWalk(milo, { ...pm, armK: lerp(0.5, 1.0, smooth((f - 3) / 6)) * (1 - 0.75 * smooth((f - 42) / 10)), arms: { L: true, R: true } });
      const hook = 1 - smooth((f - 1) / 2.5);
      if (hook > 0) aimArm(milo, mr.armR, leaf.localToWorld(edgeL.clone()), hook);
      // 'corner' (Fix phase: f45, as the last step settles; was f39 mid-stride): the shoulders drop (arms to the still's
      // hang, a breath out); breathing from f50, 0 at f66 (S08-end)
      const drop = smooth((f - 45) / 9);
      if (drop > 0) {
        const qa = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, 0.02)), qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, -0.02));
        mr.armL.quaternion.slerp(qa, drop); mr.armR.quaternion.slerp(qb, drop);
      }
      // the head: on the pull, then turned to his right (into the room) through the side-on squeeze, round to the room, down on 'corner'
      const down = smooth((f - 45) / 12);
      hs(milo, lerp(keysF([[0, 0.05], [8, -0.05], [20, -0.12]], tt), 0.12, down), lerp(keysF([[0, -0.2], [6, -0.55], [14, -0.75], [19, -0.35], [25, 0.2]], tt), 0, down), 0);
      const sag = -0.05 * Math.sin(Math.PI * clamp01((f - 44) / 20)) ** 2;   // the breath out, back by f64
      mr.body.position.y += sag; mr.legL.position.y -= sag; mr.legR.position.y -= sag;
      if (f >= 50) breathe(milo, tt, { amt: smooth((f - 50) / 10), anchor: F(66) });
      milo.updateMatrixWorld(true);
      // Brody: out of the black, a stop on the strip (f10-17), the basket in first, the turn to the room
      resetB(); const pb = gB.pose(tt);
      poseWalk(brody, { ...pb, armK: 0.55 * (1 - smooth((f - 27) / 7)), arms: { L: false, R: true } });   // arms still for the side-steps
      const around = smooth((f - 24) / 36);
      hs(brody, lerp(-0.1, -0.18, around), lerp(-0.15, 0.3, around) + 0.45 * Math.sin(Math.PI * clamp01((f - 22) / 40)), 0);   // looks into the room as he side-steps
      if (f >= 60) breathe(brody, tt, { amt: smooth((f - 60) / 8), anchor: F(66), rate: 3.0 });
      brody.updateMatrixWorld(true);
      focus = mr.head.getWorldPosition(V());
    };
    subs = (t) => { const f = frameOf(t); return f <= 13 ? 4 : f <= 56 ? 8 : f <= 62 ? 3 : 1; };   // (Fix phase) 8 sub-frames while he walks up near the lens: the legs smear, no see-through copies
  } else if (id === 'S08b') {
    const C = A.creep;
    crop = (tt) => 1 + (C.zoom - 1) * sine((fr(tt) - C.from) / (C.to - C.from));
    cropAt = pixels(camera, W, H, { e: V(0, 0, LAUND.sidewalk.edge) }).e.slice(0, 2);
  } else if (id === 'S08c') {
    const bar = (dx) => V(LAUND.door.leafW / 2 + dx, 3.6, -0.6);   // the hands' aim: just short of the bar's face (contact, not into it)
    setFigs = (tt) => {
      const f = fr(tt);
      resetB(); const pb = gB.pose(tt);
      poseWalk(brody, { ...pb, armK: 0.6 * smooth((f - 4) / 8), arms: { L: true, R: true } });
      // (Fix phase) both soles down in the wide stances: the rigid legs left the farther planted sole 0.04-0.08 over the
      // floor; that leg's hip pivot drops by its own error (plantLegs: hidden inside the shorts)
      const hover = ['L', 'R'].filter((sd) => pb.feet[sd].planted && feetY(brody)[sd] > 0.002).map((sd) => (sd === 'L' ? br.legL : br.legR));
      if (hover.length) plantLegs(brody, hover);
      // f0: both hands on the push bar (the bang), released as the door outruns them (gone by f6)
      const push = 1 - smooth((f - 1) / 5);
      if (push > 0) { aimArm(brody, br.armL, leaf.localToWorld(bar(0.75)), push); aimArm(brody, br.armR, leaf.localToWorld(bar(-0.75)), push); }
      // the wave: his right (wristband) arm up from f50, side to side (13-frame cycle), at the stills' -2.8 on f98 and f124
      // first up forward toward the dark (from f`fwd`, a small side-to-side wave: clear of the open leaf), then out to the
      // stills' sideways wave as the leaf swings away (f from .. from+9)
      const W8 = A.wave, ph = Math.sin((2 * PI / 13) * (f - W8.ref));
      const up1 = smooth((f - W8.fwd) / 9), up2 = smooth((f - W8.from) / (W8.ramp || 9));
      if (up1 > 0) {
        const fz = 0.05 - 0.2 * ph * smooth((f - W8.fwd - 6) / 8);
        br.armR.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-2.4, 0, fz)), up1);
        if (up2 > 0) br.armR.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, W8.c - W8.a * ph)), up2);
      }
      hs(brody, -0.12 * smooth((f - 24) / 20), 0, 0);
      brody.updateMatrixWorld(true);
      // Milo: off frame left until his arm shoots in on 'walk' (f91), the still's reach on f98, a little further by f124
      resetM(); const pm = gM.pose(tt);
      poseWalk(milo, { ...pm, armK: 0.6, arms: { L: true, R: true } });
      const reach = overshoot(tt, F(87), F(95), { os: 0.06, settle: F(4) });
      if (reach > 0) {
        const tgt = V(1.15, 3.7, -0.35).lerp(V(0.9, 3.65, -0.25), smooth((f - 98) / 26));
        aimArm(milo, mr.armR, tgt, Math.min(1, reach)); if (reach > 1) aimArm(milo, mr.armR, tgt.clone().add(V(-0.25 * (reach - 1) / 0.06, 0.15 * (reach - 1) / 0.06, 0)), 1);
      }
      hs(milo, 0, 0, 0); milo.updateMatrixWorld(true);
      focus = V(0.3, 3.4, 1.8).lerp(br.head.getWorldPosition(V()), 0.5);
    };
    subs = (t) => { const f = frameOf(t); return f <= 14 ? 8 : f >= 86 && f <= 100 ? 6 : f >= 124 ? 1 : 2; };   // (Fix phase) 8 on the bang-open step (no see-through slide copies), 6 on Milo's arm-in, the last frame before the black sharp
  }
  const setState = (tt) => { world(tt); setFigs(tt); };
  setState(0);
  lt.finish();

  if (rp) {
    // the leaf as its three solid parts (its bounding box would count the push bar's depth over the whole height)
    const B3 = (a, b) => new THREE.Box3(V(...a), V(...b));
    const parts = [B3([0, 0.05, -0.14], [3.7, 7.75, 0]), B3([0.33, 3.45, -0.49], [3.37, 3.75, -0.12]), B3([3.19, 3.2, -0.03], [3.31, 4.6, 0.26])];
    const leafHit = (pts) => parts.reduce((a, bx) => { const h = hitsBox(pts, leaf, bx); return { n: a.n + h.n, deep: Math.max(a.deep, h.deep) }; }, { n: 0, deep: 0 });
    const out = [];
    for (let f = 0; f < seg.frames; f++) {
      const tt = F(f); setState(tt);
      const row = { f, door: +(world(tt).laundromatDoorOpen || 0).toFixed(3) };
      for (const [nm, fig] of [['m', milo], ['b', brody]]) {
        if (!fig.visible) continue;
        const pts = meshPoints(fig, 2), hl = leafHit(pts), hw = frontWallHits(pts);
        const who = (fn) => Object.fromEntries(['head', 'torso', 'armL', 'armR', 'legL', 'legR'].map((k) => [k, fn(meshPoints(fig.userData.rig[k], 2)).n]).filter((e) => e[1] > 0));
        if (hl.n) row[nm + 'Leaf'] = { ...hl, by: who(leafHit) }; if (hw.n) row[nm + 'Wall'] = { ...hw, by: who(frontWallHits) };
        if (params.report > 2) { const r = fig.userData.rig, q = (v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; row[nm + 'Arm'] = { sR: q(r.armR.getWorldPosition(V())), hR: q(r.armR.localToWorld(V(0, -1.9, 0))), sL: q(r.armL.getWorldPosition(V())) }; }
        if (hl.n && params.report > 1) { const bad = pts.filter((p) => leafHit([p]).n); const bb = new THREE.Box3().setFromPoints(bad); row[nm + 'LeafBox'] = [bb.min, bb.max].map((v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); }
        if (hw.n && params.report > 1) { const bad = pts.filter((p) => frontWallHits([p]).n); const bb = new THREE.Box3().setFromPoints(bad); row[nm + 'WallBox'] = [bb.min, bb.max].map((v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); }
        row[nm + 'At'] = [+fig.position.x.toFixed(2), +fig.position.z.toFixed(2), +fig.rotation.y.toFixed(2)];
        const fy = feetY(fig); row[nm + 'Feet'] = [fy.L, fy.R];
      }
      if (milo.visible && brody.visible && (f % 3 === 0)) row.gap = minGap(meshPoints(milo, 4), meshPoints(brody, 4));
      if (id === 'S08c') { const h = mr.armR.localToWorld(V(0, -1.9, 0)); row.mHandPx = pixels(camera, W, H, { h }).h.slice(0, 2); row.bHeadPx = pixels(camera, W, H, { h: br.head.getWorldPosition(V()) }).h.slice(0, 2);
        // the green (left) slide vs the leaf's free stile on screen, and the slide's toe/heel against the light's clean edge
        const gs = br.legL.userData.slide, gb = new THREE.Box3().setFromObject(gs), bb = new THREE.Box3().setFromObject(br.legR.userData.slide);
        const q = pixels(camera, W, H, { g: gb.getCenter(V()), b: bb.getCenter(V()), st0: leaf.localToWorld(V(LAUND.door.leafW, 0.2, 0)), st1: leaf.localToWorld(V(LAUND.door.leafW, 1.2, 0)) });
        row.green = { px: q.g.slice(0, 2), z: [+gb.min.z.toFixed(2), +gb.max.z.toFixed(2)], y: +gb.min.y.toFixed(2) }; row.bluePx = q.b.slice(0, 2); row.stilePx = [q.st0.slice(0, 2), q.st1.slice(0, 2)]; }
      if (id === 'S08a') { row.mFacePx = pixels(camera, W, H, { h: mr.head.localToWorld(V(0, 0, 0.62)) }).h.slice(0, 2); row.bFacePx = pixels(camera, W, H, { h: br.head.localToWorld(V(0, 0, 0.62)) }).h.slice(0, 2); }
      out.push(row);
    }
    console.error('REPORT ' + JSON.stringify({ id, rows: out, downsB: gB && gB.downs(), downsM: gM && gM.downs(), cropAt }));
  }
  const job = animBakeG3(renderer, scene, camera, W, H, { focus: () => focus, ap: 0.0003, vig: 0.12, setState, subs, crop, cropAt });
  return job;
}

export default async function (args) {
  const seg = segOfG3(args.params || {}, 'S08');
  if (!seg.anim) return stillS08(args);
  return animS08(args, seg);
}
