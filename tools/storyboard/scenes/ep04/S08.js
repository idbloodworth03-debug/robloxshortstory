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
//       (his right, the blue slide, on the lens's side) crosses the edge, the green one trailing: hard cut to black.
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
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, groundFig, feetY, standAt, pixels, layoutL, screenBox, wordAt, V } from '../../lib/ep04-shots-laund.js';

export const CAMERA = { pos: [-4.5, 4.6, -7.0], target: [1.0, 2.0, 4.0], fov: 72, label: 'S08' };
export const TAGS = {
  '': { beat: 'B09', t: 0.42 }, end: { beat: 'B09', t: 2.2 }, b15: { beat: 'B15', t: 1.6 },
  b16: { beat: 'B16', t: wordAt('B16', 'walk') + 0.25 }, 'b16-end': { beat: 'B16', t: 4.15 },
};
const walkPose = (fig, k = 1, { arms = 1 } = {}) => {   // a toy stride: k -1..1 (which leg leads)
  const r = fig.userData.rig; r.legL.rotation.set(-0.38 * k, 0, 0); r.legR.rotation.set(0.38 * k, 0, 0);
  r.armL.rotation.set(0.3 * k * arms, 0, 0.04); r.armR.rotation.set(-0.3 * k * arms, 0, -0.04); fig.updateMatrixWorld(true);
};

export default async function ({ W, H, params, renderer }) {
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
    standAt(brody, v3(P(params, 'brody', [0.75, 0, 4.6])), Math.PI + 0.12); walkPose(brody, -1, { arms: 0.4 });
    basketOnHip(brody, makeLaundryBasket());
    brody.userData.rig.head.rotation.set(-0.1, -0.15, 0);
    groundFig(milo); groundFig(brody);
    focus = milo.userData.rig.head.getWorldPosition(V());
    keys.push('miloFace', 'brodyFace');
  } else if (T.beat === 'B09') {
    // just inside (the door still open behind them); Milo's shoulders drop (arms hang, head level, a breath out); Brody beside him,
    // the basket on his hip, looking round the room
    milo.visible = brody.visible = true;
    standAt(milo, v3(P(params, 'milo', [-2.0, 0, -1.7])), Math.PI + 0.5);
    const mr = milo.userData.rig; mr.armL.rotation.set(0.05, 0, 0.02); mr.armR.rotation.set(0.05, 0, -0.02); mr.body.position.y = -0.06; mr.head.rotation.set(0.12, 0, 0);
    standAt(brody, v3(P(params, 'brody', [0.3, 0, -1.1])), Math.PI + 0.3);
    basketOnHip(brody, makeLaundryBasket());
    brody.userData.rig.head.rotation.set(-0.18, 0.3, 0);
    groundFig(milo); groundFig(brody);
    focus = milo.userData.rig.head.getWorldPosition(V());
    keys.push('miloFace', 'brodyFace');
  } else if (T.beat === 'B16') {
    // Brody out on the strip, back to us, waving at the dark with his right (wristband) hand; his front foot is the green
    // (left) one. Milo's arm shoots in from frame left for the door (only the arm and sleeve in frame).
    brody.visible = true;
    const zFront = tag === 'b16-end' ? LAUND.sidewalk.edge + P(params, 'past', 0.22) : P(params, 'zFront', 3.75);
    standAt(brody, V(P(params, 'bx', 1.0), 0, zFront - 0.78), P(params, 'byaw', -0.12));
    walkPose(brody, -1, { arms: 0.3 });   // his right leg (the blue slide, on the camera's side) leading; the green one trails
    const br = brody.userData.rig; br.armR.rotation.set(-0.25, 0, -2.8); br.head.rotation.set(-0.12, 0, 0);   // the wave: his right (wristband) arm up high
    br.legL.rotation.z = 0.12; br.legR.rotation.z = -0.1;   // a wide step: both slides read
    groundFig(brody);
    // put the leading foot's toe exactly at zFront (b16-end: just past the line, into the black)
    const toe = new THREE.Box3().setFromObject(br.legR).max.z; brody.position.z += zFront - toe; brody.updateMatrixWorld(true);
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
    const bl = new THREE.Box3().setFromObject(brody.userData.rig.legR); pts.brodyFrontToe = V((bl.min.x + bl.max.x) / 2, 0.05, bl.max.z); }
  lt.finish();
  if (params.report) {
    rep.px = pixels(camera, W, H, pts);
    rep.layout = layoutL(rep.px, keys);
    if (milo.visible) { rep.miloFeet = feetY(milo); rep.miloBox = screenBox(camera, [milo.userData.rig.body], W, H); rep.miloTorsoBox = screenBox(camera, [milo.userData.rig.torso, milo.userData.rig.head], W, H); }
    if (brody.visible) { rep.brodyFeet = feetY(brody); rep.brodyBox = screenBox(camera, [brody], W, H); }
    rep.camera = { pos: r2(camera.position), target: P(params, 'look', CAMERA.target), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus, ap: P(params, 'ap', 0.0003), vig: P(params, 'vig', 0.12) });
}
