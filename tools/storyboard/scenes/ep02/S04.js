// S04 (Part 2 story v2; three beats, one setup): EXTREME CLOSE-UP of the closet's back-wall peephole in Milo's beam,
// framed between two coat sleeves. A local three.js storyboard mockup (not AI output).
//   B04 0:09.55-0:11.77 (from S03's cut on 'there'): the lens blinks once, slowly (dark 6 frames) in the pause after
//       the sentence, then holds dead still. 'It's behind that wall.'                 -> S04.png, S04-blink.png
//   B07 0:19.62-0:22.79: a tighter frame. Milo's own voice comes out of the wall ('Love you, Mom. Drive safe.'). The lens
//       doesn't move.                                                                 -> S04-b07.png
//   B10 0:29.86-0:34.77: B04's framing again, waiting; the rule 4 strip (edit overlay) slides in ABOVE the peephole.
//                                                                                      -> S04-b10.png
// Composition: square on to the back wall (the camera looks +x from the hallway, long lens, level with the peephole):
// the charcoal parka's sleeve and shoulder fill the LEFT of frame, the orange puffer's sleeve the RIGHT (both soft,
// out of focus, their inner edges caught by the beam's edge); between them a vertical slot of back wall lit by the
// beam, the rod across it just above, and in the slot the small round brass peephole: domed brass head, the dark
// glass lens with a cold catchlight, a ring of fresh cracked plaster (crazing out past the sleeves' edges).
// The peephole sits at y ~840 of 1920 (B04/B10; its plaster ring from ~560 to ~1120): above it, y ~200-540 is dark
// (the shelf's underside, the rod at ~595) and clear of anything important, for the rule-4 strip in B10; the caption
// band (y 1150-1270) holds only lit wall and the sleeves. B07 is tighter (the brass about 1.6x larger, at y ~905).
// LIGHT: ONE key, Milo's cold #f4f7ff phone flashlight from just under the lens (B04: his phone where S03 ended, in
//   the hall; B07/B10: he kneels at the closet now (boysAtCloset), the phone held out at chest height under his face,
//   so the beam comes up at the wall from below: the pool stretches up past the rod, whose shadow bars it; main 7 there),
//   its narrow hot core on the brass; the beam's spill on the sleeves' inner edges.
//   No fill on the wall outside the pool: the sleeves fall off to near black at the frame edges. No other source.
//
// CHARACTER LOCKS: none in frame (the coats are props: Milo's charcoal parka, Brody's orange puffer).
//
// MOTION PLAN (for step 4; local seconds per use):
//   B04 (2.22 s)  locked off, a very slow push-in (3%); the blink at 0.20-0.40 s: the lens closes over 2 frames,
//                 dark 6 frames, opens over 2 (setOpen 1 -> 0 -> 1, a dry brass tick on the close); then dead still.
//   B07 (3.17 s)  the tighter frame, locked off, 2% push; nothing moves (the beam holds; a 1-2 px hand tremor at most).
//   B10 (4.91 s)  B04's framing, locked off; nothing moves; 0.5 s hold after 'So I don't.'
// params (still mode): { tag: ''|'blink'|'b07'|'b10', open (0..1), beam ('b04'|'closet'), cam/look/fov overrides,
//   flash, hot, exp, report }
import * as THREE from 'three';
import { report, softSpot } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { v2State, PEEPHOLE_CLOSET, COATS_V2 } from '../../lib/ep02v2-set.js';
import { nightSetV2, softBrassEnv, litMetal } from '../../lib/ep02v2-s0107.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = PEEPHOLE_CLOSET.clone();       // (5.7, 6.21, -8.45)
// the framings (camera on the square-on line through the sleeve gap, a hair under the lens, long lens)
const FRAMES = {
  b04: { cam: V(0.3, 6.05, -8.47), look: V(P.x, 6.03, -8.47), fov: 30 },  // the brass at y ~840, the rod above it
  b07: { cam: V(0.3, 6.08, -8.46), look: V(P.x, 6.16, -8.46), fov: 19 },  // tighter
};
// the beam's source (the LED) per use
const LED = {
  b04: V(1.37, 4.23, -8.11),             // where S03 ended: Milo in the hall, his phone up at arm's length
  closet: V(3.35, 2.91, -8.54),          // B07/B10: Milo kneeling at the closet (boysAtCloset: CLOSET_SPOTS.milo + CLOSET_GRIP), his phone out
};
export const CAMERA = { pos: [FRAMES.b04.cam.x, FRAMES.b04.cam.y, FRAMES.b04.cam.z], target: [FRAMES.b04.look.x, FRAMES.b04.look.y, FRAMES.b04.look.z], fov: FRAMES.b04.fov, label: 'XCU: the back-wall peephole in the beam between the coat sleeves (B04/B10; B07 tighter), locked off' };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const beat = tag === 'b07' ? 'B07' : tag === 'b10' ? 'B10' : 'B04';
  const st = v2State(beat, 0);
  const scene = new THREE.Scene();
  const { apt } = nightSetV2(renderer, scene, st, { fog: 0.012, hemi: params.hemi ?? 0.12, env: 0.12 });
  const ud = apt.userData;
  if (ud.voidBox) ud.voidBox.visible = false;
  ud.contents.visible = true;
  ud.apply(st);
  const ph = ud.closetPeephole;

  // ---------------------------------------------------------------- the beam
  const led = params.led ? V(...params.led) : LED[params.beam ?? (beat === 'B04' ? 'b04' : 'closet')];
  const k = params.flash ?? 1;
  // the main pool (soft), centred a hair under the lens; the brass gets the hot core
  const main = softSpot(scene, { color: 0xf4f7ff, intensity: (params.main ?? (beat === 'B04' ? 10 : 7)) * k, distance: 30, angle: params.ang ?? 0.14, penumbra: 0.85, decay: 1.45, pos: led.clone(), target: P.clone().add(V(0, -(params.drop ?? 0.2), 0)), mapSize: 2048 });
  const spill = softSpot(scene, { color: 0xeef2ff, intensity: (params.spill ?? 1.6) * k, distance: 30, angle: 0.3, penumbra: 1, decay: 1.45, pos: led.clone(), target: P.clone().add(V(0, -0.6, 0)), shadow: false });
  const hot = softSpot(scene, { color: 0xf8faff, intensity: (params.hot ?? 30) * k, distance: 30, angle: params.hotA ?? 0.075, penumbra: 0.6, decay: 1.45, pos: led.clone(), target: P.clone(), mapSize: 1024 });
  // the brass in the beam mirrors the lit hall behind the lens
  litMetal(ph, softBrassEnv(renderer, { dir: [-1, -0.2, 0.05], panel: 1.6, room: 0x10141c }), params.brass ?? 1.4);
  const open = params.open ?? (tag === 'blink' ? 0 : 1);
  ph.userData.setOpen(open);

  // ---------------------------------------------------------------- camera
  const F = FRAMES[beat === 'B07' ? 'b07' : 'b04'];
  const camera = new THREE.PerspectiveCamera(params.fov ?? F.fov, W / H, 0.1, 60);
  camera.position.copy(params.cam ? V(...params.cam) : F.cam);
  camera.lookAt(params.look ? V(...params.look) : F.look);
  camera.updateMatrixWorld(true);

  report(params, camera, W, H, { peephole: P, ringTop: P.clone().add(V(0, 0.42, 0)), ringBot: P.clone().add(V(0, -0.42, 0)), rod: V(COATS_V2.milo.x, COATS_V2.milo.y, -8.45),
    parkaEdge: V(4.9, 6.0, -8.64), pufferEdge: V(4.9, 6.0, -8.35), shelf: V(4.9, 7.0, -8.45), led });
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(P), aperture: params.ap ?? 0.0025, maxblur: 0.012 }, bloom: { strength: 0.35, radius: 0.5, threshold: 0.9 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.62 }, exposure: params.exp ?? 1.2,
    update() { live.frame(0, () => {}, 1); },
  };
}
