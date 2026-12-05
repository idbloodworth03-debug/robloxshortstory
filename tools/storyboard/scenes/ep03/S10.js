// S10 (Part 3; B09, B13): extreme close-up of its head in daylight, from a little above (the cylinder's round top shows),
// the small brass door peephole sunk where a face should be, its glass lens DARK (never glowing). A local three.js
// storyboard mockup (not AI output, not a final frame).
// START (S10.png, B09 t 1.0): REF-P3 'head-day' (the same direction and light), the lens pulled back a little and aimed
//   just below the head: the brass ring sits at y ~980 of 1920 (above the caption band, y < 1150) and the band above the
//   head's round top (y 160-510) is left clear for the 'RULE 3' strip, inside the overlay safe zone (x 80-920, y 160-1420).
// END (S10-end.png, B09 t 2.5): a slow push-in (the lens 1.2 units closer, 0.4 lower), the ring at y ~1000, the top at
//   y ~385: the room above kept.
// BLINK (S10-blink.png, B13 t 2.67): REVIEW: pushed in on the peephole (the lens BLINK_BACK from it, a touch above), so
//   the brass ring is ~400 px across at 1080 wide, and the lid FULLY shut (setOpen(0), the putty-gray lid flush in the
//   ring): the blink, its only motion in the light (allowed: it is held otherwise). Between 1.79 and 2.57 the B13 shot
//   pushes in from START to this.
// REVIEW (look): the head read near-white: the key is 30% lower (42 -> 29) and the sky fill a little lower, so the
//   putty-gray head reads gray (~#85837e), not white, with no warm cast.
// Brody is off this frame (B09 beside it; B13 on the floor). The monster is frozen: one pose (s0110-stage.js).
// LIGHT 'day' (REF head-day direction: intensity 29 at its head, hemi 0.3, k 0.3; exposure 0.92).
// params: { tag: '' | 'end' | 'blink', beat, t, back, up, fov, key, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3 } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3 } from './s0110-stage.js';

const DIST = 5.6, LIFT = 2.0, AIM = -0.5, FOV = 40, BLINK_BACK = 2.4, BLINK_UP = 0.25;  // REF head-day's direction; pulled back and aimed below the head so it sits low, the ring above y 1150
export const CAMERA = { pos: `head + lensDir_h * ${DIST} + (0, ${LIFT}, 0)`, target: `head + (0, ${AIM}, 0)`, fov: FOV,
  end: { pos: `head + lensDir_h * ${DIST - 1.2} + (0, ${LIFT - 0.4}, 0)`, target: `head + (0, ${AIM}, 0)`, fov: FOV },
  blink: { pos: `peephole + lensDir_h * ${BLINK_BACK} + (0, ${BLINK_UP}, 0)`, target: 'peephole + (0, -0.05, 0)', fov: FOV },
  label: 'extreme close-up of its head in daylight from a little above: round top, brass peephole, dark lens; room above for the rule strip; B13 the lens blinks' };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const beat = params.beat || (tag === 'blink' ? 'B13' : 'B09');
  const t = params.t ?? (tag === 'blink' ? 2.67 : tag === 'end' ? 2.5 : 1.0);
  const s = setupStateP3('S10', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  st.arm('reach'); st.brody.visible = false;
  const rg = st.guest.userData.rig;
  if (rg.peephole && rg.peephole.userData.setOpen) rg.peephole.userData.setOpen(s.lensOpen ?? 1);
  st.guest.updateMatrixWorld(true);
  const gp = guestPointsP3(st.guest);
  const ld = gp.lensDir.clone().setY(0).normalize();
  const push = tag === 'end' ? 1 : 0;
  const dist = P(params, 'back', DIST - 1.2 * push), up = P(params, 'up', LIFT - 0.4 * push), aim = P(params, 'aim', AIM);
  let pos = gp.head.clone().addScaledVector(ld, dist).add(V(0, up, 0)), look = gp.head.clone().add(V(0, aim, 0));
  if (tag === 'blink') { pos = gp.peephole.clone().addScaledVector(ld, P(params, 'back', BLINK_BACK)).add(V(0, P(params, 'up', BLINK_UP), 0)); look = gp.peephole.clone().add(V(0, -0.05, 0)); }
  const camera = mkCam(W, H, P(params, 'cam', pos), P(params, 'look', look), P(params, 'fov', FOV));
  const L = lightState(renderer, scene, apt, 'day', { at: gp.head, intensity: P(params, 'key', 29), hemi: P(params, 'hemi', 0.3), k: 0.3, color: P(params, 'keyColor', 0xe6eaef) });
  L.finish();
  // the blink: set the lens after finish() (finish() re-applies the brass gleam to any peephole and would re-open it)
  const lensK = tag === 'blink' ? 0 : (s.lensOpen ?? 1);
  if (rg.peephole && rg.peephole.userData.setOpen) rg.peephole.userData.setOpen(lensK);
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, lensOpen: lensK, cam: camera.position.toArray().map((x) => +x.toFixed(2)), look: v3(look).toArray().map((x) => +x.toFixed(2)),
    px: pixels(camera, W, H, { top: gp.top, head: gp.head, peep: gp.peephole, chin: gp.head.clone().add(V(0, -(gp.top.y - gp.head.y), 0)) }) }));
  return bake(renderer, scene, camera, W, H, { focus: gp.peephole, exposure: P(params, 'exposure', 0.92) });
}
