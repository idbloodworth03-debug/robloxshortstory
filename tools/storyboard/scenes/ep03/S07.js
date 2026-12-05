// S07 (Part 3; B06 0-1.6 s): tracking Milo as he sprints out of the hall mouth, round the couch's end and past the dark
// doorway toward the window. A local three.js storyboard mockup (not AI output, not a final frame).
// START (S07.png, t 0.3): Milo bursting out of the hall mouth's left side, sprinting at the lens, scared; at frame left
//   the dark slice of the monster's stooped torso and blazer in Milo's doorway, its arm out over the room, the creeping
//   fingers on the frame-left edge (creep 0.2, the dark's only motion), well clear of his head.
// END (S07-end.png, t 0.8): the lens has swung round to his side as he passes (a fast arc past the couch's end): Milo in
//   profile mid-stride, under its outstretched arm's line, running toward Brody's back and the window (off frame left).
// REVIEW: both lenses low (2.6 / 3.8) so his legs and the stride show, no couch back in front of him; the creeping hand
//   477 px (start) / 640 px (end) from his head at 1080 wide. The reviewer's (-4.8, 2.6, 6.0) is inside Brody's body
//   (he stands at (-6.58, 6.02), his right side out to x -3.8), so the start lens sits 2.4 nearer the door.
// All the fast action is Milo's. The monster stays where it is (frozen but for the creep, in the dark).
// LIGHT 'dark': the render fill from behind the lens (0.8), aimed between them.
// params: { tag: '' | 'end', t, k (path 0..1), lean, kneeUp, push, pump, cam, look, fov, fill, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3 } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { matteHair, sockAlbedo } from '../../lib/ep02v2-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3 } from './s0110-stage.js';

const PATH = [V(-1.6, 0, -5.2), V(-4.0, 0, -0.6), V(-4.4, 0, 5.0)]; // hall mouth -> round the couch's left end -> toward Brody's back
const bez = (k) => { const a = PATH[0].clone().lerp(PATH[1], k), b = PATH[1].clone().lerp(PATH[2], k); return a.lerp(b, k); };
const CAM0 = [-4.4, 2.6, 3.6], LOOK0 = [-2.6, 3.9, -4.5], FOV = 64;
const CAM1 = [5.0, 3.8, 1.2], LOOK1 = [-4.0, 3.2, 0.2], FOV1 = 56;
export const CAMERA = { pos: CAM0, target: LOOK0, fov: FOV, end: { pos: CAM1, target: LOOK1, fov: FOV1 },
  label: "tracking Milo sprinting out of the hall mouth past the dark doorway, the monster's torso slice at frame left" };

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end';
  const t = params.t ?? (end ? 0.8 : 0.3);
  const s = setupStateP3('S07', { beat: 'B06', t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  st.arm('creep', s.creep);
  st.brodyPose({ hug: 1, look: 0.42 });

  const k = P(params, 'k', 0.08 + 0.84 * (s.sprintK ?? 0));
  const milo = makeMilo(); scene.add(milo);
  const p = bez(k), p2 = bez(Math.min(1, k + 0.02)), dir = p2.clone().sub(p).setY(0).normalize();
  milo.position.copy(p); milo.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
  const r = milo.userData.rig, ph = end ? -1 : 1;                 // stride phase flips between the two frames
  // REVIEW: a sprint pose: a 0.35 forward lean, one knee driven high, the other leg pushing off behind, the arms pumping
  r.body.rotation.set(P(params, 'lean', 0.35), 0, 0);
  const kneeUp = P(params, 'kneeUp', 1.25), push = P(params, 'push', 0.7), pump = P(params, 'pump', 1.25);
  if (ph > 0) { r.legL.rotation.set(-kneeUp, 0, 0); r.legR.rotation.set(push, 0, 0); } else { r.legR.rotation.set(-kneeUp, 0, 0); r.legL.rotation.set(push, 0, 0); }
  if (ph > 0) { r.armR.rotation.set(-pump, 0, 0.12); r.armL.rotation.set(0.95, 0, -0.12); } else { r.armL.rotation.set(-pump, 0, -0.12); r.armR.rotation.set(0.95, 0, 0.12); }
  milo.position.y += 0.25;                                          // airborne between strides
  r.head.rotation.set(-0.3, end ? 0.35 : 0.15, 0);                  // head up against the lean, eyes flicking to the doorway
  setFace(milo, FACE_VARIANTS.miloScared); matteHair(milo); sockAlbedo(milo, 0.3);
  milo.updateMatrixWorld(true);

  const camera = mkCam(W, H, P(params, 'cam', end ? CAM1 : CAM0), P(params, 'look', end ? LOOK1 : LOOK0), P(params, 'fov', end ? FOV1 : FOV));
  const gp = guestPointsP3(st.guest);
  const mh = r.head.getWorldPosition(V(0, 0, 0));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: mh.clone().lerp(V(-5.6, 4.6, -1.5), 0.4), fill: P(params, 'fill', 0.8), hemi: P(params, 'hemi', 0.12) });
  L.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify({ t, sprintK: s.sprintK, creep: s.creep, k: +k.toFixed(3), milo: p.toArray().map((x) => +x.toFixed(2)),
    px: pixels(camera, W, H, { miloHead: mh, miloFeet: p, gTipR: gp.tipR, gHead: gp.head, gShL: gp.shoulderL, gHips: gp.hips, tipL: gp.tipL, brodyHead: st.bh.centre }) }));
  return bake(renderer, scene, camera, W, H, { focus: mh, exposure: P(params, 'exposure', 1.6) });
}
