// S08 (Part 2 story v2; B11 0:34.77-39.17 + B12 0:39.17-41.92, one take): floor-level two-shot in the hallway at 3:03,
// the propped phone's night look. A local three.js storyboard mockup (not AI output).
// Composition: from inside the open closet's doorway (the knob side of the opening), at a sitting kid's knee height
// looking across the hall at the coat-hook wall. Both boys sit against it, facing the closet (= the lens): Brody
// screen LEFT (nearer the living room, under the wall switch), Milo screen RIGHT (further down the hall, toward the
// front door). Between them on the floor, Milo's phone stands propped against the black sneaker, its flashlight LED
// burning straight at us: its beam goes up past the lens onto the closet's back-wall peephole (behind the camera);
// the lit closet's bounce is what lights the boys' faces. The coats hang on the hooks above Milo.
// Why this angle: it is the only one that holds both faces, the switch above Brody and the propped phone; the switch
// sits at the frame's left (x ~160 of 1080) and Milo's head at x ~840, clear of the right UI rail. The closet's back-
// wall peephole itself is NOT in frame (it is behind the lens; from the living-room end the closet jamb hides it).
// Wide lens (fov 88): the switch-to-Milo span is 5.4 units seen from 7.5.
// Review fix: the lens is 0.4 lower (y 1.0) so the propped phone and its LED sit above y 1100 (LED ~(529, 978)); the
//   phone's beam (beamK 0.14, motes) now reads as a cold shaft rising from the LED out of the top of frame.
// CHEATS: Brody sits 0.65 further down the hall than FLOOR_SPOTS (z -6.25, not -5.6), so his beanie clears the
//   switch from this side; the switch plate is scaled 2x so it reads in a wide frame (as Part 1 S20's 1.8x knob).
// START (S08.png, B11 t 0.15, the first click): Brody's RIGHT (wristband) arm straight up the wall, his block hand
//   BESIDE the switch plate on its far side (review fix: the plate and its toggle fully clear, ~(116-194, 452-579)),
//   his head near level, turned to the switch (his grin in profile); Milo looking down at his propped phone. Nothing
//   lights.
// B12 (S08-b12.png, B12 t 0.3, 'Mine's dead'): Brody holds his own phone up in his LEFT hand beside his head, the
//   black dead screen to the lens; Milo looks at it.
// PUNCH (S08-punch.png, B12 t 1.79, 'nuggets'): the edit's snap punch-in, rendered as the exact 120% crop of the base
//   frame centred between Brody's head and his phone (room for the name tag beside his head).
// LIGHT: propLook: the propped phone's flashlight is the one key (on the closet's back wall), the lit closet's cold
//   bounce back into the hall, a faint cold fill; no warm practical (the power is out). Dust motes in the beam.
//   Review fixes: a cold rim (#8aa8e8, 14) on Milo's hair and right shoulder from above and behind him on the
//   front-door side; the propped phone's screen glow as a faint bounce up on his face (1.0); Milo's hair matte
//   (matteHair: no white fringe); both boys' socks matte and dimmed (sockAlbedo 0.3), so the faces outrank them.
//
// CHARACTER LOCKS (figures.js): Milo: brown skin, black curly hair, black hoodie, dark jeans, white sneakers, the
//   scared/neutral face decal. Brody 1.1/1.08/1.1: red-orange beanie, yellow shirt with the nugget print, red shorts,
//   white sneakers (sandals: false), the orange wristband on his RIGHT wrist, the printed grin.
//
// MOTION PLAN (step 4; local seconds of the take, B11 0 = 0:34.77):
//   camera  locked off. B12 1.79 ('nuggets'): the edit's snap punch-in to 120% (no camera move).
//   B11 0.0-0.12  Brody's right arm swings up beside the switch, his head turning to it; 0.15 click (toggle down),
//                 0.5 click (toggle up); nothing lights; his head comes back round by 0.8 (the line starts).
//   B11 0.8-4.4   Milo looks at his propped phone through the line; Brody's arm comes down by 1.4.
//   B12 0.0-0.3   Brody's left hand brings his phone up beside his head, screen to us; Milo looks at it; hold.
//   the beam and the phone's LED are steady (no flicker); motes drift slowly in the beam.
// params (still mode): { tag: ''|'b12'|'punch', beat, t, cam, look, fov, bdz, hoff, yawMax, dir, pscale, bounce, fill,
//   beamK, rim, rimX, rimY, faceBounce, sock, swScale, ap, exposure, report }
import * as THREE from 'three';
import { setupState, deadPhone, matteHair, sockAlbedo, SWITCH } from '../../lib/ep02v2-set.js';
import { aimLimb, handPos } from '../../lib/helpers-g4.js';
import { setV2, propLook, propMotes, miloOnFloor, brodyOnFloor, brodyFlick, lookAt, matteFace, shotBake, punchIn, pixels, V } from '../../lib/ep02v2-s0813.js';

const CAM = V(4.25, 1.0, -9.0), LOOK = V(-3.0, 0.75, -7.9), FOV = 88; // review fix: 0.4 lower (was y 1.4, look y 1.25): the phone and its LED sit above y 1100
const BRODY_DZ = -0.65;            // (review fix: was -0.5) his beanie clear of the switch plate
const FLICK = [0.3, -0.1, 0.9];    // review fix: the hand centre relative to the switch: BESIDE the plate on its far side (his arm goes straight up
                                   // past it, never across it), at the toggle's height: the plate and its toggle fully clear
const BEAM_K = 0.14;               // review fix: a visible cold shaft (with motes) rising from the LED out of the top of frame (was 0.05)
const RIM = 14;                    // review fix: B6 cold rim (#8aa8e8) on Milo's hair and shoulder, from high on the front-door side
const BOUNCE_FACE = 1.0;           // review fix: the propped phone's screen bounce on Milo's face (he looks down at it in B11)
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'floor-level two-shot from the closet doorway: Brody under the switch, Milo, the propped phone (B12 punch-in 120%)' };

// B12: his LEFT hand (toward Milo) holds his dead phone up beside his face, the black screen to the lens.
function offerPhone(brody, scene, camPos, params) {
  const r = brody.userData.rig;
  r.armL.updateWorldMatrix(true, false);
  const sh = r.armL.getWorldPosition(V(0, 0, 0));
  aimLimb(r.armL, sh.clone().add(V(...(params.dir || [1.0, 1.35, -0.75]))), 0);
  brody.updateMatrixWorld(true);
  const hp = handPos(r.armL, -0.1);
  const phone = deadPhone({ scale: params.pscale ?? 1.25 }); phone.name = 'PHONE_BRODY_DEAD'; scene.add(phone);
  phone.position.copy(hp).add(V(0.05, 0.42, 0));
  phone.lookAt(camPos.clone().setY(phone.position.y + 0.4)); phone.updateMatrixWorld(true);
  phone.userData.screen.material.envMapIntensity = 0.25; // a black glass screen, not a mirror of the lit closet
  return { phone, hand: hp };
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const beat = params.beat || (tag === '' || tag.startsWith('b11') ? 'B11' : 'B12');
  const t = params.t ?? (beat === 'B11' ? 0.15 : tag === 'b12' ? 0.3 : 1.79);
  const s = setupState('S08', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  apt.userData.wallSwitch.group.scale.setScalar(params.swScale ?? 2.0);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene), brody = brodyOnFloor(scene);
  brody.position.z += params.bdz ?? BRODY_DZ; brody.updateMatrixWorld(true);
  const pl = propLook(renderer, scene, { fill: params.fill ?? 0.8, bounce: params.bounce ?? 1.2, beamLen: 7.5, beamK: params.beamK ?? BEAM_K, beamR: 1.2 });
  let held = null;
  if (beat === 'B11') {
    brodyFlick(brody, 1, { at: SWITCH.clone().add(V(...(params.hoff || FLICK))) });
    lookAt(brody, SWITCH, { maxYaw: params.yawMax ?? 0.8, maxPitch: 0.2, minPitch: -0.3 }); // review fix: turned to the switch, head near level (was tipped back at the ceiling light)
    lookAt(milo, pl.rig.phone.position, { maxPitch: 0.5 });
  } else {
    held = offerPhone(brody, scene, camera.position, params);
    lookAt(brody, camera.position.clone().lerp(milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), 0.5), { gain: 0.8 });
    lookAt(milo, held.phone.position, { maxPitch: 0.3 });
  }
  pl.finish();
  matteFace(milo); matteFace(brody); matteHair(milo); sockAlbedo(milo, params.sock ?? 0.3); sockAlbedo(brody, params.sock ?? 0.3); // review fix: matte, dimmed socks (the faces outrank them)
  const mh0 = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? RIM, 0, 0.28, 0.8, 0);
  rim.position.copy(mh0).add(V(params.rimX ?? -0.6, params.rimY ?? 2.0, -3.6)); rim.target.position.copy(mh0).add(V(0, -0.6, 0)); scene.add(rim, rim.target); // from above and behind him, front-door side
  const sb = new THREE.PointLight(0x9fc4ff, params.faceBounce ?? BOUNCE_FACE, 3.6, 2); // the screen's cold glow up on his face
  sb.position.copy(pl.rig.phone.position).lerp(mh0, 0.35); scene.add(sb);
  const motes = propMotes(scene, camera, pl.rig, { H });

  const mh = milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), bh = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  let crop = null;
  if (tag === 'punch') { const p = pixels(camera, W, H, { c: held.phone.position.clone().lerp(bh, 0.5) }).c; crop = punchIn(camera, W, H, 1.2, p[0], p[1]); }
  if (params.report) console.error('REPORT ' + JSON.stringify({ crop, px: pixels(camera, W, H, { miloHead: mh, brodyHead: bh, switch: SWITCH, plateTL: SWITCH.clone().add(V(0.05, 0.54, 0.34)), plateBR: SWITCH.clone().add(V(0.05, -0.54, -0.34)),
    hand: handPos(brody.userData.rig.armR), phone: pl.rig.phone.position, led: pl.rig.flash.ledPos, held: held && held.phone.position }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: bh.clone().lerp(mh, 0.5), aperture: params.ap ?? 0.0005, exposure: params.exposure ?? 1.25, setState: (tt) => motes(tt) });
}
