// S13 (Part 2 story v2; B14 after the black (2.71 s -> 4.57 s, 'So I keep my mouth shut.') and B19 0 -> 2.986 s (cut on
// 'If' to S12)): MEDIUM on Milo in the pitch dark ('dark' ambient), sitting on the hall floor with his back against the
// coat-hook wall, the open closet beside him. A local three.js storyboard mockup (not AI output).
// Composition (review fix: near-frontal, as REF-V2-MILO-HANDS-front; was ~18 degrees off his front from the living-room
// end): the lens stands in the open closet's doorway (3.3, 4.4, -9.4), a little above his eye level, almost square to
// his front, so both arms come straight at the lens, foreshortened, and the hands meet over his mouth on his centre
// line. Milo centred and whole (head ~(554, 893) of 1080x1920; his raised knees end ~y 1620, clear of the caption
// band); the closet's louvered leaf, swung out across the hall, is a cold strip down the right edge (x ~930+); the
// coat-hook wall behind him, the hems of the hanging coats above his head at the top right (dim: the dark fill keeps
// them low so the red and dark-green blocks don't read as a flag). Brody is NOT in the hall (asleep on the couch).
// POSE (review fix): curled up: his torso pitched ~10 degrees forward about the hips (LEAN_FWD 0.17), his rigid legs
// raised off the floor toward his chest (KNEES 0.42: knees up), arms forward and in. Socks dimmed (sockAlbedo 0.3, matte
// cloth) so they don't flare in the dark; hair matte (matteHair).
// FRAMES (stills; params.tag):
//   ''     S13.png      B14 t 3.2 (between 'So' and 'shut'): the hands rising, together under his chin (k 0.56), still
//                       his worried decal, eyes on the dark closet where the beam was.
//   'end'  S13-end.png  B19 t 2.9 (just before the cut on 'If'): both hands clamped over his mouth (k 1, the scared
//                       decal: eyes wide above the hands).
// MOTION PLAN (step 4; B14 local seconds):
//   camera   LOCKED OFF (both uses), never shaken.
//   B14      the shot starts on 'So' (2.71, out of the black [0.3, 2.71]); the hands rise 2.75-3.55 (HANDS_UP, EASE.inOut)
//            and are clamped over his mouth by 'shut' (3.64); the decal swaps to scared at k 0.5; then held, a small
//            breath only.
//   B19      held: both hands over his mouth, eyes wide; on the first word his eyes flick toward the living-room end
//            (the bedroom door, off frame left, his right) as a head turn of ~0.15 rad, then hold.
// LIGHT: the 'dark' ambient only (darkAmbient: a faint cold soft fill from above and behind the lens; no lamp, no phone
//   light, no beam). Review fix (dark continuity): fill 0.6 / hemi 0.16, so the wall behind him sits at the dark
//   section's common level (mid-tone luma ~32, as the door in S01/S11/S12). The dead propped phone lies on the floor in
//   front of him, off frame bottom left (not a story point here).
// CHARACTER LOCKS (figures.js makeMilo): warm tan skin, messy black hair with a short fringe, charcoal hoodie (hood
//   down), black joggers, white socks, no shoes; the worried decal, the scared decal from k 0.5.
// params (still mode): { tag, beat, t, k, cam, look, fov, lean, knees, sock, fill, hemi, at, fog, exposure, ap, yaw, report }
import * as THREE from 'three';
import { setupState, proppedPhoneRig, miloHandsOverMouth, matteHair, sockAlbedo, PHONE_PROP } from '../../lib/ep02v2-set.js';
import { remap } from '../../lib/anim-g4.js';
import { setV2, darkLook, miloOnFloor, matteFace, lookAt, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';

const CAM = V(3.3, 4.4, -9.4), LOOK = V(-2.9, 2.6, -10.0), FOV = 66; // review fix: near-frontal (was (3.2, 3.8, -8.0), ~18 deg off)
const HANDS_UP = [2.75, 3.55];               // B14 local s: from just after 'So' (2.71) to clamped before 'shut' (3.64)
const LEAN_FWD = 0.17;                       // review fix: his torso pitched ~10 degrees forward, curled over his knees
const KNEES = 0.42;                          // review fix: knees up: the rigid legs raised off the floor toward his chest
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'medium on Milo on the hall floor in the dark, the open closet beside him, hands over his mouth (locked off)' };

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end' || !!params.end;
  const beat = params.beat || (end ? 'B19' : 'B14');
  const t = params.t ?? (end ? 2.9 : 3.2);
  const s = setupState('S13', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene);
  const r = milo.userData.rig;
  { // curled up: torso forward about the hips (sitOnFloor's hip pivot), legs raised (knees up)
    const lean = -(params.lean ?? LEAN_FWD), kn = params.knees ?? KNEES;
    r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
    r.legL.rotation.x = -Math.PI / 2 + lean - kn; r.legR.rotation.x = -Math.PI / 2 + lean - kn;
    r.armR.rotation.set(-0.9, 0, 0.1); r.armL.rotation.set(-0.9, 0, -0.1); // the arms rest forward on the knees (before the hands come up)
    milo.updateMatrixWorld(true);
  }
  if (!end) lookAt(milo, V(3.6, 3.4, -9.0), { maxPitch: 0.3 });          // B14: at the dark closet where the beam was
  const k = params.k ?? (end ? 1 : remap(t, ...HANDS_UP)); // (miloHandsOverMouth eases it)
  const hands = miloHandsOverMouth(milo, { k, ...(end ? {} : { face: null }) }); // B14 start: still his worried decal
  if (end && params.yaw) { r.head.rotation.y = params.yaw; milo.updateMatrixWorld(true); }
  matteFace(milo); matteHair(milo); sockAlbedo(milo, params.sock ?? 0.3);
  proppedPhoneRig(scene, { cone: false }).setOn(0);                         // the dead propped phone on the floor

  const head = r.head.getWorldPosition(V(0, 0, 0));
  const dl = darkLook(renderer, scene, { camera, at: params.at ? V(...params.at) : head.clone().add(V(0, -0.5, 0)), fill: params.fill ?? 0.6, hemi: params.hemi ?? 0.16, fog: params.fog ?? 0.012 });
  dl.finish();

  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, k, gap: +hands.gap.toFixed(3), px: pixels(camera, W, H, {
    head, phone: PHONE_PROP.base.clone().add(V(0, 0.4, 0)), leafEdge: V(0.68, 3.0, -10.45), frontDoor: V(0, 4, -14), feet: V(-0.7, 0.3, -10.0),
  }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: head, aperture: params.ap ?? 0.0004, exposure: params.exposure ?? 1.25 });
}
