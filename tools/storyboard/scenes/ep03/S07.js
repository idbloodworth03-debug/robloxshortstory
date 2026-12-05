// S07 (Part 3; B06 0-1.6 s): tracking Milo as he sprints out of the hall mouth, round the couch's end and past the dark
// doorway toward the window. A local three.js storyboard mockup (not AI output, not a final frame).
// START (S07.png, t 0.3): Milo bursting out of the hall mouth's left side, running at the lens, scared; at frame left
//   the dark slice of the monster's stooped torso and blazer in Milo's doorway (its arm out over the room, creeping:
//   creep 0.2, the dark's only motion).
// END (S07-end.png, t 0.8): the lens has panned and eased back with him: Milo past the coffee table, mid-stride,
//   the torso slice still at frame left, him running under its outstretched arm's line toward Brody's back and the
//   window (off frame left).
// All the fast action is Milo's. The monster stays where it is (frozen but for the creep, in the dark).
// LIGHT 'dark': the render fill from behind the lens, aimed between them.
// params: { tag: '' | 'end', t, k (path 0..1), cam, look, fov, fill, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3 } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { matteHair, sockAlbedo } from '../../lib/ep02v2-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3 } from './s0110-stage.js';

const PATH = [V(-1.6, 0, -5.2), V(-4.0, 0, -0.6), V(-4.4, 0, 5.0)]; // hall mouth -> round the couch's left end -> toward Brody's back
const bez = (k) => { const a = PATH[0].clone().lerp(PATH[1], k), b = PATH[1].clone().lerp(PATH[2], k); return a.lerp(b, k); };
const CAM0 = [-1.4, 5.0, 6.2], LOOK0 = [-3.4, 3.6, -4.4], FOV = 68;
const CAM1 = [-1.6, 5.0, 6.6], LOOK1 = [-3.9, 3.5, -3.0];
export const CAMERA = { pos: CAM0, target: LOOK0, fov: FOV, end: { pos: CAM1, target: LOOK1, fov: FOV },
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
  r.body.rotation.set(0.28, 0, 0);
  r.legL.rotation.set(-0.85 * ph, 0, 0); r.legR.rotation.set(0.75 * ph, 0, 0);
  r.armR.rotation.set(-0.95 * ph, 0, 0.12); r.armL.rotation.set(0.85 * ph, 0, -0.12);
  r.head.rotation.set(-0.22, end ? 0.35 : 0.15, 0);                  // head up, eyes flicking toward the doorway
  setFace(milo, FACE_VARIANTS.miloScared); matteHair(milo); sockAlbedo(milo, 0.3);
  milo.updateMatrixWorld(true);

  const camera = mkCam(W, H, P(params, 'cam', end ? CAM1 : CAM0), P(params, 'look', end ? LOOK1 : LOOK0), P(params, 'fov', FOV));
  const gp = guestPointsP3(st.guest);
  const mh = r.head.getWorldPosition(V(0, 0, 0));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: mh.clone().lerp(V(-5.6, 4.6, -1.5), 0.4), fill: P(params, 'fill', 0.6), hemi: P(params, 'hemi', 0.12) });
  L.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify({ t, sprintK: s.sprintK, creep: s.creep, k: +k.toFixed(3), milo: p.toArray().map((x) => +x.toFixed(2)),
    px: pixels(camera, W, H, { miloHead: mh, miloFeet: p, gHead: gp.head, gShL: gp.shoulderL, gHips: gp.hips, tipL: gp.tipL, brodyHead: st.bh.centre }) }));
  return bake(renderer, scene, camera, W, H, { focus: mh, exposure: P(params, 'exposure', 1.6) });
}
