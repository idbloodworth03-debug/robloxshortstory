// S13 (Part 2 story v2; B14 after the black (1.3 s -> 4.57 s, 'So I keep my mouth shut.') and B19 0 -> 2.986 s (cut on
// 'If' to S12)): MEDIUM on Milo in the pitch dark ('dark' ambient), sitting on the hall floor with his back against the
// coat-hook wall, the open closet beside him. A local three.js storyboard mockup (not AI output).
// Composition: from the hall, in front of the open closet's doorway (the lens stands where the closet opens into the
// hall, a little above Milo's eye level, ~18 degrees off his front toward the living-room end), so his face and both
// hands read nearly frontal. Milo left of centre, whole (head ~(385, 659) of 1080x1920, well above the caption band;
// his white socks at ~y 1430); the open closet's louvered leaf, swung out across the hall at his depth, stands along
// the right edge of the frame (its free edge at x ~990, from y ~600 down); the coat-hook wall behind him with the
// hanging coats above his head, the hall floor in front of him. Brody is NOT in the hall (asleep on the couch from B13).
// Why not tighter / why the leaf only at the edge: the leaf stands 3.6 units in front of Milo, across the hall, and a
// portrait frame is only ~40 degrees wide at this lens; a near-frontal medium (needed for the hands over the mouth to
// read) holds Milo plus the leaf's free edge, not the whole closet.
// FRAMES (stills; params.tag):
//   ''     S13.png      B14 t 1.6 ('So I keep...'): the hands coming up, together under his chin (k 0.68), eyes front
//                       (his default decal: the scared swap comes as they reach the mouth), looking at the dark closet.
//   'end'  S13-end.png  B19 t 2.9 (just before the cut on 'If'): both hands clamped over his mouth (k 1, the scared
//                       decal: eyes wide above the hands).
// MOTION PLAN (step 4):
//   camera   LOCKED OFF (both uses), never shaken.
//   B14      from the black (1.3 s) the hands rise 1.4-2.3 s (EASE.inOut) and clamp on 'shut'; the decal swaps to scared
//            at k 0.5; then held, a small breath only.
//   B19      held: both hands over his mouth, eyes wide; on the first word his eyes flick toward the living-room end
//            (the bedroom door, out of frame right-behind the lens) as a head turn of ~0.15 rad, then hold.
// LIGHT: the 'dark' ambient only (darkAmbient: a faint cold soft fill from above and behind the lens; no lamp, no phone
//   light, no beam). The propped phone lies dead on the floor in front of him, a black shape bottom left (~(180, 1632),
//   under the bottom UI: not a story point here).
// CHARACTER LOCKS (figures.js makeMilo): warm tan skin, messy black hair with a short fringe, charcoal hoodie (hood
//   down), black joggers, white socks, no shoes; the worried decal, the scared decal from k 0.5.
// params (still mode): { tag, beat, t, k, cam, look, fov, fill, hemi, at, fog, exposure, ap, yaw, report }
import * as THREE from 'three';
import { setupState, proppedPhoneRig, miloHandsOverMouth, PHONE_PROP } from '../../lib/ep02v2-set.js';
import { setV2, darkLook, miloOnFloor, matteFace, lookAt, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';

const CAM = V(3.2, 3.8, -8.0), LOOK = V(-1.5, 2.0, -10.2), FOV = 72;
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'medium on Milo on the hall floor in the dark, the open closet beside him, hands over his mouth (locked off)' };

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end' || !!params.end;
  const beat = params.beat || (end ? 'B19' : 'B14');
  const t = params.t ?? (end ? 2.9 : 1.6);
  const s = setupState('S13', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene);
  const r = milo.userData.rig;
  if (!end) lookAt(milo, V(3.6, 3.4, -9.0), { maxPitch: 0.3 });          // B14: at the dark closet where the beam was
  const k = params.k ?? (end ? 1 : 0.68);
  const hands = miloHandsOverMouth(milo, { k, ...(end ? {} : { face: null }) }); // B14 start: still his worried decal
  if (end && params.yaw) { r.head.rotation.y = params.yaw; milo.updateMatrixWorld(true); }
  matteFace(milo);
  proppedPhoneRig(scene, { cone: false }).setOn(0);                         // the dead propped phone on the floor

  const head = r.head.getWorldPosition(V(0, 0, 0));
  const dl = darkLook(renderer, scene, { camera, at: params.at ? V(...params.at) : head.clone().add(V(0, -0.5, 0)), fill: params.fill ?? 1.0, hemi: params.hemi ?? 0.24, fog: params.fog ?? 0.012 });
  dl.finish();

  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, k, gap: +hands.gap.toFixed(3), px: pixels(camera, W, H, {
    head, phone: PHONE_PROP.base.clone().add(V(0, 0.4, 0)), leafEdge: V(0.68, 3.0, -10.45), frontDoor: V(0, 4, -14), feet: V(-0.7, 0.3, -10.0),
  }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: head, aperture: params.ap ?? 0.0004, exposure: params.exposure ?? 1.25 });
}
