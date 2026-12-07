// S10 (Part 4 "Never Dark", B10 0:36.42, the lead and 'Your nuggets were delivered.' up to the cut on 'Last'): close on the
// wall outlet on the back wall at the folding table's end, at table height (never under the table): the two plain black
// phones (PHONE lock: blank slabs, no logo) lying side by side on the table's end, each plugged in, its white cable looping
// up into the outlet. A local three.js storyboard mockup (not AI output, not a final frame). Light: 'laundromat' (the
// shadowless rig, lib/ep04-set.js laundromatLight).
//   The lead (0.5 s): the clock overlay spins 6:03 -> 6:19 (step 5); both screens light up and buzz (a plain lock screen:
//   a soft blue gradient and a plain battery shape filling, no digits, no text). Then Brody's hand (the orange wristband)
//   takes his phone (the left one, index 0); the notification is a plain light card on its screen (the words are his
//   caption, a 2D overlay at step 5: nothing readable is in the frame).
// FRAMES (params.tag):
//   ''      S10.png        B10 t 0.05: both phones charging, screens dark.
//   'b10'   S10-b10.png    B10 0.75: both screens lit; Brody's shows the plain notification card (no text).
//   'end'   S10-end.png    B10 1.9 (just before the cut on 'Last'): Brody's wristband hand lifting his phone off the table,
//                          still plugged in, the card on its screen; his body is out of frame left.
// CAMERA below. params: cam / look / fov overrides, t, report.
import * as THREE from 'three';
import { LAUND, aimLimbP4 } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, phoneScreen, phonesAtOutlet, phoneTo, plantLegs, pixels, layoutL, screenBox, V } from '../../lib/ep04-shots-laund.js';

export const CAMERA = { pos: [0.35, 4.3, -16.3], target: [0.0, 2.45, -20.9], fov: 38, label: 'S10' };
export const TAGS = { '': { beat: 'B10', t: 0.05 }, b10: { beat: 'B10', t: 0.75 }, end: { beat: 'B10', t: 1.9 } };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S10: unknown tag ' + tag);
  const t = P(params, 't', T.t);
  const { s, scene, L4, lt } = laundBase(renderer, 'S10', T.beat, t);
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { clock: s.clock, phones: s.phones, dryer: s.dryer } };
  const phones = phonesAtOutlet(L4);
  const lit = tag !== '';
  if (lit) { phoneScreen(phones[0], 'notify'); phoneScreen(phones[1], 'lit'); }
  const pts = { outlet: LAUND.outlet.clone(), phone0: phones[0].getWorldPosition(V()), phone1: phones[1].getWorldPosition(V()) };
  let brody = null;
  if (tag === 'end') {
    // Brody, standing at the table's left side by the wall (out of frame), leans in and lifts his phone with his right
    // hand: the phone comes up off the table, its lit screen (the card) turned to the lens, its cable still in the outlet
    brody = makeBrodyL(); scene.add(brody);
    brody.position.set(P(params, 'bx', -2.9), 0, P(params, 'bz', -21.35)); brody.rotation.y = P(params, 'byaw', 1.45);
    const r = brody.userData.rig; r.body.rotation.x = P(params, 'lean', 0.3); r.head.rotation.set(0.35, 0, 0);
    plantLegs(brody, [r.legR, r.legL]);
    // (review fix: the phone a little higher, its foot rolled toward the outlet, the hand on its left edge, so the white
    // cable leaving its foot shows: 'still plugged in' reads; the lit card stays clear of the hand)
    const at = v3(P(params, 'phoneAt', [-0.1, 3.4, -20.25]));
    phoneTo(L4, 0, at, v3(P(params, 'cam', CAMERA.pos)), { roll: P(params, 'roll', 0.4) });     // the screen turned to the lens
    aimLimbP4(r.armR, at.clone().add(V(P(params, 'grip', -0.85), -0.12, 0.0)));                  // the hand on its left edge
    brody.updateMatrixWorld(true);
    pts.phone0 = phones[0].getWorldPosition(V());
    pts.wristband = r.armR.localToWorld(V(0, -1.6, 0)); pts.hand = r.armR.localToWorld(V(0, -1.9, 0));
    rep.brodyFeet = plantLegs(brody, [r.legR, r.legL]);
  }
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', CAMERA.fov), W / H, 0.05, 160); c.position.copy(v3(P(params, 'cam', CAMERA.pos))); c.lookAt(v3(P(params, 'look', CAMERA.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  if (params.report) {
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, Object.keys(pts));
    rep.phoneBoxes = phones.map((p) => screenBox(camera, [p], W, H));
    if (brody) { rep.brodyBox = screenBox(camera, [brody.userData.rig.torso, brody.userData.rig.head], W, H); rep.armBox = screenBox(camera, [brody.userData.rig.armR], W, H); }
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.phone0.clone().lerp(pts.outlet, 0.4), ap: P(params, 'ap', 0.0006), vig: P(params, 'vig', 0.12) });
}
