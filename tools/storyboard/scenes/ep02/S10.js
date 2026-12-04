// S10 (Part 2 story v2; B14 0:45.48, the first 0.3 s, then the hard cut to black): Milo's propped phone at 1%, its
// beam on the closet peephole, 5:58 AM. A local three.js storyboard mockup (not AI output).
// Composition (review fix: S10 is now the LINK from S08's propped phone to the closet peephole, after
// REF-V2-PROPPED-PHONE; it was an XCU of the blank screen at floor level with the closet a blur behind it): low on the
// hall floor on Milo's side (his knee a dark shape at the left edge), on the beam's axis, looking up along it into the
// open closet. In the lower frame the propped phone leaning on the black sneaker (white midsole, laces, heel collar:
// it reads as a sneaker): the phone's top edge and the flashlight LED's corner glow at ~y 957, its blank glowing
// screen above the sneaker (y ~960-1150, clear of the caption band; the edit's battery '1%' goes on the screen). From
// the LED a cold shaft (beamK 0.14) rises across the frame into the lit closet; in the upper third, small, the brass
// peephole in the beam's pool on the closet's back wall, between the two coats (~(634, 204)). (The phone leans ~44
// degrees back to aim at the peephole 6 units up, so from the only side the peephole can be seen, along the beam,
// its screen is foreshortened. Creator pass: the lens is dropped to 0.35 so the screen faces it more, and the screen
// carries a plain lock screen (lockScreenTexture: rounded corners, camera pill, dock), so it reads as a phone, not a laptop.)
// START (S10.png, B14 t 0): the phone on: screen, LED, shaft and pool lit.
// END (S10-end.png, B14 t 0.35, just after it dies at 0.3): the same frame in the 'dark' ambient: the LED, the shaft
//   and the pool go out together with the screen (one cut: setOn 0); only dim shapes remain. (The edit hard-cuts to
//   full black on the death frame; this frame is the 3D reference for it.)
// LIGHT: start: propLook (the flashlight and its shaft with motes, the closet bounce, the screen glow, a faint cold
//   fill). End: darkAmbient only (no in-world source). The death is one cut: no flicker, no fade.
//
// CHARACTER LOCKS: Milo (behind the lens; his knee at the left edge, unlit).
//
// MOTION PLAN (step 4, as built; edit/timeline.json segment S10: 9 frames = 0.300 s from 45.467 s; beat t = local -
//   0.013): camera locked off, focus on the phone. f0-f8: the phone ON (screen, LED, shaft, pool), motes drift slowly in
//   the shaft; nothing else moves (the edit's battery '1%' blinks on the screen). The phone dies on f9 = local 0.30, the
//   first frame AFTER this clip: the edit's hard cut to full black (BLACK, f1373). For a longer render the module does the
//   death itself on that frame: the LED, the shaft and its motes, the pool, the screen and the closet bounce all go out
//   in ONE frame (no flicker, no fade) into the 'dark' ambient of S10-end.
// MOTION PLAN (step 3 plan, kept for reference; local seconds of B14): camera locked off, focus on the phone. 0.0-0.3: the phone on (the edit's
//   battery '1%' blinks on its screen), motes drift in the shaft. 0.3: the LED, shaft, pool and screen all off in one
//   frame (setOn 0 + the dark ambient), then the edit's black (0.3-2.71). Nothing else moves.
// params (still mode): { tag: ''|'end', t, cam, look, fov, fill, hemi, screen, beamK, beamLen, beamR, ap, exposure, report }
import * as THREE from 'three';
import { setupState, proppedPhoneRig, PEEPHOLE_CLOSET } from '../../lib/ep02v2-set.js';
import { setV2, propLook, propMotes, darkLook, miloOnFloor, matteFace, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';
import { segOf, frameOf, lightSet } from '../../lib/ep02v2-anim-g3.js';

const CAM = V(-2.6, 0.35, -7.75), LOOK = V(2.32, 0.9, -8.6), FOV = 86; // creator pass: lens dropped 0.85 -> 0.35 so the screen faces it more (it read as a laptop)
const BEAM_K = 0.14;                         // the shaft's density (S08's beamK was 0.05: too faint to read as the link)
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "low behind Milo's propped phone: its beam rising across the hall into the lit closet, the brass peephole in its pool; it all dies at 0.3 s" };

export default async function ({ W, H, params, renderer }) {
  if (segOf(params).anim) return animate({ W, H, params, renderer });
  const end = params.tag === 'end' || !!params.end;
  const t = params.t ?? (end ? 0.35 : 0.0);
  const s = setupState('S10', { beat: 'B14', t });
  const on = !!s.phoneOn;
  const scene = new THREE.Scene();
  setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.02, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);
  const milo = miloOnFloor(scene); // out of frame (behind the lens), here for his shadow and the bounce
  let rig, finish, motes = () => {};
  if (on) {
    const pl = propLook(renderer, scene, { fill: params.fill ?? 0.5, bounce: 2.2, beamLen: params.beamLen ?? 7.5, beamK: params.beamK ?? BEAM_K, beamR: params.beamR ?? 1.2, screen: params.screen ?? 0.9 });
    rig = pl.rig; finish = pl.finish; motes = propMotes(scene, camera, rig, { H });
  } else {
    const dl = darkLook(renderer, scene, { camera, at: LOOK, fill: params.fill ?? 0.5, hemi: params.hemi ?? 0.2 }); // the dark section's common level (back wall ~28)
    rig = proppedPhoneRig(scene, { cone: false }); rig.setOn(0); finish = dl.finish;
  }
  finish(); matteFace(milo);
  if (params.report) console.error('REPORT ' + JSON.stringify({ on, px: pixels(camera, W, H, { phone: rig.phone.position, led: rig.flash.ledPos, peephole: PEEPHOLE_CLOSET,
    phoneTop: rig.phone.localToWorld(V(0, 0.475, 0)), phoneBot: rig.phone.localToWorld(V(0, -0.475, 0)), jambNear: V(3.35, 7.4, -7.1), jambFar: V(3.35, 7.4, -10.1) }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: rig.phone.position, aperture: params.ap ?? 0.0015, maxblur: 0.01, exposure: params.exposure ?? 1.2, setState: (tt) => motes(tt) });
}

// ============================================================================================ animation (step 4)
// Both looks are built once (the still mode's ON look, then its dark look) and switched per frame: frame-exact, all
// motion-blur sub-frames of a frame agree.
const DIES = 9; // local frame (0.300 s): the first dark frame (= the edit's BLACK)

async function animate({ W, H, params, renderer }) {
  const s = setupState('S10', { beat: 'B14', t: 0 });
  const scene = new THREE.Scene();
  setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.02, 100);
  camera.position.copy(CAM); camera.lookAt(LOOK); camera.updateMatrixWorld(true);
  const milo = miloOnFloor(scene);
  let rig, motes;
  const before = new Set(scene.children);
  const on = lightSet(scene, () => {
    const pl = propLook(renderer, scene, { fill: 0.5, bounce: 2.2, beamLen: 7.5, beamK: BEAM_K, beamR: 1.2, screen: 0.9 });
    rig = pl.rig; return pl;
  });
  motes = propMotes(scene, camera, rig, { H });
  const moteObjs = scene.children.filter((o) => !before.has(o) && o.isPoints);
  const dark = lightSet(scene, () => darkLook(renderer, scene, { camera, at: LOOK, fill: 0.5, hemi: 0.2 }));
  matteFace(milo);
  let state = null;
  const apply = (isOn) => {
    if (state === isOn) return;
    state = isOn;
    dark.apply(false); on.apply(false);
    (isOn ? on : dark).apply(true);
    rig.setOn(isOn ? 1 : 0);
    for (const o of moteObjs) o.visible = isOn;
    (isOn ? on.out.finish : dark.out.finish)();
  };
  apply(true);
  const job = shotBake(renderer, scene, camera, W, H, { focus: rig.phone.position, aperture: 0.0015, maxblur: 0.01, exposure: 1.2 });
  job.update = (t) => job.live.frame(t, (tt) => { const isOn = frameOf(tt) < DIES; apply(isOn); if (isOn) motes(tt); }, 1);
  return job;
}
