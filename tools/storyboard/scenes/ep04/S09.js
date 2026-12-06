// S09 (Part 4 "Never Dark", B09 'Bro. Where's my shadow?' from the cut on 'Bro.' 0:34.30, and B13 'Not even a shadow.'
// 0:51.17): close on the white floor. A local three.js storyboard mockup (not AI output, not a final frame). Light:
// 'laundromat' (the shadowless rig: nothing casts a shadow, lib/ep04-set.js laundromatLight).
//   B09: Brody has set the basket down (beside him, behind his legs), bent over, waving his RIGHT hand (the orange
//       wristband) palm-down over the white floor: no shadow under it. Then, his hand braced on his right thigh, he lifts
//       his left foot (the green slide) sole to the lens and looks under it: no shadow under that either. Low lens from his
//       right-front; his face is cropped at the top edge (the grin is in S08/S11).
//   B13: Milo's feet (white socks: the MILO lock has no shoes; toes out a little) on the white floor, no shadow under them,
//       as he looks down; a low three-quarter lens, the grout line running under the near sock.
// THE FEET MUST READ AS STANDING ON THE FLOOR with no shadow: geometry contact (each sole sunk 0.006 into the floor, never
// a gap: plantLegs), a low lens so the soles sit on the floor plane in perspective, and each standing foot set across a
// floor-tile grout line so the line runs under it and out the other side (the tiles are 1.25 units; grout at multiples).
// Brody's slides are SLIDES (lib/ep04-shots-laund.js slideFeet: Part 1's rounded sole, the strap a band over the toe),
// so the one left on the line in S15 is recognisably his.
// FRAMES (params.tag):
//   ''     S09.png      B09 at 'Bro.' + 0.1: the wristband hand palm-down over the floor, both slides on it.
//   'end'  S09-end.png  B09 4.2: the green slide lifted off the floor sole to the lens, the hand braced on his thigh.
//   'b13'  S09-b13.png  B13 0.8: Milo's white socks on the white floor, no shadow, the joggers above.
// CAMERA below (B09) and CAMERA.b13. params: cam / look / fov overrides, t, report.
import * as THREE from 'three';
import { brodyFloorHand, LAUND, makeLaundryBasket, aimLimbP4 } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, groundFig, plantLegs, feetY, standAt, pixels, layoutL, wordAt, V } from '../../lib/ep04-shots-laund.js';

// the floor tiles: 8 per 10 units (repeat (15/10, 22/10) on a 15 x 22 plane centred at x 0, z -11): grout every 1.25
const TILE = 1.25, GX = (k) => -7.5 + k * TILE, GZ = (k) => 0 - k * TILE;
export const SPOTS_S09 = { brody: V(GX(9) + 0.05, 0, GZ(8) + 0.05), brodyYaw: 0.25, milo: V(GX(7) + 0.48, 0, GZ(5) + 0.34), miloYaw: 0.3 };
export const CAMERA = { pos: [-0.9, 1.15, -5.3], target: [3.6, 0.45, -8.7], fov: 66, label: 'S09',
  b13: { pos: [-0.5, 1.5, -2.3], target: [1.8, -0.25, -6.0], fov: 60 } };
export const TAGS = { '': { beat: 'B09', t: wordAt('B09', 'Bro') + 0.1 }, end: { beat: 'B09', t: 4.2 }, b13: { beat: 'B13', t: 0.8 } };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S09: unknown tag ' + tag);
  const t = P(params, 't', T.t);
  const { s, scene, L4, lt } = laundBase(renderer, 'S09', T.beat, t);
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { dryer: s.dryer, clock: s.clock } };
  const C0 = tag === 'b13' ? CAMERA.b13 : CAMERA;
  const pts = {}; let focus, keys;
  if (T.beat === 'B09') {
    const brody = makeBrodyL(); scene.add(brody);
    const lifted = tag === 'end';
    brodyFloorHand(brody, { pos: v3(P(params, 'spot', SPOTS_S09.brody.toArray())), yaw: P(params, 'yaw', SPOTS_S09.brodyYaw), bend: P(params, 'bend', lifted ? 1.2 : 1.25),
      lift: 0, side: 0.0, look: lifted ? -0.05 : -0.2 });
    const r = brody.userData.rig;
    r.legR.rotation.z = 0; r.legL.rotation.z = 0;
    // the lifted foot: the whole toy leg swung forward and up off the floor (no knee), the green sole turned to his face
    if (lifted) r.legL.rotation.set(r.legL.rotation.x - P(params, 'lift', 1.1), 0, P(params, 'side', -0.15));
    // his right hand palm-down a hand's height over the floor, out in front and to his right (the wave)
    // start: the hand out under him; end: the hand braced on his right thigh while the left foot comes up (clear of it)
    const hand = lifted ? brody.localToWorld(V(P(params, 'hx', -0.78), P(params, 'hy', 2.0), P(params, 'hz', 0.45)))
      : brody.localToWorld(V(P(params, 'hx', -0.8), 0, P(params, 'hz', 1.9))).setY(P(params, 'hy', 0.62));
    aimLimbP4(r.armR, hand);
    if (lifted) r.head.rotation.set(-0.05, 0.0, -0.25);   // peering down and under the lifted slide
    brody.updateMatrixWorld(true);
    rep.feet = lifted ? plantLegs(brody, [brody.userData.rig.legR]) : plantLegs(brody, [brody.userData.rig.legR, brody.userData.rig.legL]);
    if (params.dbg) { rep.dbg = []; for (const leg of [r.legR, r.legL]) leg.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); rep.dbg.push([leg === r.legR ? 'R' : 'L', o.name || o.geometry.type, o.visible, +b.min.y.toFixed(3), +b.max.y.toFixed(3)]); } }); }
    // the basket, set down on the floor beside him (it goes to the spare chair later)
    const basket = makeLaundryBasket(); basket.scale.setScalar(0.82); basket.position.copy(brody.localToWorld(V(2.3, 0, -0.5)).setY(0)); basket.rotation.y = brody.rotation.y + 0.3; scene.add(basket);
    const lfoot = r.legL.userData.slide, rfoot = r.legR.userData.slide;
    pts.wristband = r.armR.localToWorld(V(0, -1.6, 0)); pts.hand = r.armR.localToWorld(V(0, -1.9, 0)); pts.face = r.head.localToWorld(V(0, 0, 0.62));
    pts.greenSlide = lfoot.getWorldPosition(V()); pts.blueSlide = rfoot.getWorldPosition(V());
    pts.handFloor = pts.hand.clone().setY(0);
    rep.handHeight = +(new THREE.Box3().setFromObject(r.armR).min.y).toFixed(3);
    rep.greenSlideLow = +(new THREE.Box3().setFromObject(lfoot).min.y).toFixed(3);
    focus = pts.hand.clone().lerp(pts.greenSlide, 0.5);
    keys = ['wristband', 'hand', 'face', 'greenSlide', 'blueSlide'];
  } else {
    const milo = makeMiloL(); scene.add(milo);
    standAt(milo, v3(P(params, 'spot', SPOTS_S09.milo.toArray())), P(params, 'yaw', SPOTS_S09.miloYaw));
    const mr = milo.userData.rig; mr.head.rotation.set(0.5, 0, 0); mr.armL.rotation.set(0.04, 0, 0.05); mr.armR.rotation.set(0.04, 0, -0.05);
    mr.legL.rotation.set(0, P(params, 'splay', 0.22), 0); mr.legR.rotation.set(0, -P(params, 'splay', 0.22), 0);   // toes out a little: the feet flat, their sides to the lens
    rep.feet = plantLegs(milo, [mr.legR, mr.legL]);
    pts.sockL = mr.legL.localToWorld(V(0, -1.9, 0.5)); pts.sockR = mr.legR.localToWorld(V(0, -1.9, 0.5));
    focus = pts.sockL.clone().lerp(pts.sockR, 0.5).setY(0.3);
    keys = ['sockL', 'sockR'];
  }
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', C0.fov), W / H, 0.05, 160); c.position.copy(v3(P(params, 'cam', C0.pos))); c.lookAt(v3(P(params, 'look', C0.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  if (params.report) {
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, keys); rep.world = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, r2(v)]));
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus, ap: P(params, 'ap', 0.0009), vig: P(params, 'vig', 0.12) });
}
