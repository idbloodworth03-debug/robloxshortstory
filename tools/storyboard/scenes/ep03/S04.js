// S04 (Part 3; B02 from the cut on "It's", 1.44 s): the side-on two-shot in the dark. A local three.js storyboard
// mockup (not AI output, not a final frame).
// From the hall mouth's left jamb, eye-high, across the living room: Brody small at frame left (beanie, grin, looking
// up), the shape at frame right stooped out of Milo's doorway over him, its gray head high, its hinge-side arm hanging
// with its long fingers curled; its body runs off the right edge. Nothing moves (the fingers stay curled round the
// casing, off frame right). The blazer and the peephole don't read yet (OUTLINE: the lens is on the far side of its
// head from here; the blazer is navy in the dark).
// "Side-on" in a portrait frame: the two are ~10 units apart along z, so a true 90-degree side view can't hold both
// (it would need the lens beyond the right wall); this lens is ~50 degrees off their axis, Brody at left, it at right.
// LIGHT 'dark' only: the render fill from the lens side (fill 0.6 aimed between them, hemi 0.12), exposure 2.1 (dark but readable: its head, shoulder and gripping hand).
// STAGING: s0110-stage.js (REF-P3 'milo-dark': the doorway pose, the left hand gripping the casing, curl 1; Brody on
//   REF's spot, arms down, head tipped back 0.35).
// params: { beat, t, cam, look, fov, fill, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3 } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3 } from './s0110-stage.js';

const CAM = [1.2, 5.2, -3.6], LOOK = [-6.2, 4.6, 2.0], FOV = 64;
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: 'side-on two-shot in the dark from the hall mouth: Brody small at left, the shape stooped over him out of the doorway at right' };

export default async function ({ W, H, params, renderer }) {
  const beat = params.beat || 'B02';
  const t = params.t ?? 1.8;
  const s = setupStateP3('S04', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  st.arm('grip', 1);
  st.brodyPose({ hug: s.hugK, look: 0.35 });
  const camera = mkCam(W, H, P(params, 'cam', CAM), P(params, 'look', LOOK), P(params, 'fov', FOV));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: V(-6.4, 4.4, 0.5), fill: P(params, 'fill', 0.6), hemi: P(params, 'hemi', 0.12) });
  L.finish();
  const gp = guestPointsP3(st.guest);
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, hugK: s.hugK, px: pixels(camera, W, H, { head: gp.head, top: gp.top, peep: gp.peephole, brodyHead: st.bh.centre, brodyFeet: st.spot }) }));
  return bake(renderer, scene, camera, W, H, { focus: gp.head.clone().lerp(st.bh.centre, 0.5), exposure: P(params, 'exposure', 2.0) });
}
