// S01 (B01 0:00.00-0:01.47 flash-forward + B09 0:15.80-0:17.50 "the same take for real"): EXTREME CLOSE-UP inside the
// open coat closet, a very slow push-in (about 6% over the take), locked otherwise.
// Approved composition: the small round brass peephole sunk into the closet's back wall, in a thin ring of fresh
// cracked plaster (new), framed between two hanging coat sleeves: Milo's charcoal parka on frame LEFT, Brody's bright
// orange puffer on frame RIGHT (looking +x from the closet's threshold, +z is screen right), both soft in the
// foreground. Milo's cold flashlight beam comes over the camera through the gap between the coats and pools on the
// back wall around the peephole; dust motes hang in the beam. The peephole sits in the upper middle of the frame
// (nothing important below y 1450; the B01 corner clock is top-left and covers nothing).
// START (S01.png): t = 0, lens open (faint cold gleam + catchlight). END (S01-end.png): ~6% pushed in, lens open.
// Story beats on this take (not in the stills): B01 'voice' -> the lens goes dark for 3 frames (the blink) and comes
// back; B09 'turn' -> the same blink. params.blink = 1 renders the dark-lens frame.
// LIGHT: ONE key, Milo's phone flashlight (#f4f7ff spot from the LED on the phone's back) from the hallway behind the
// camera (Milo kneels in the hallway, phone at chest height, aimed up at the peephole); faint cold night fill.
// Closet OPEN WIDE (B01-B14). No characters in frame.
//
// CHARACTER LOCKS: none in frame (Milo's phone light only).
// params: { beat: 'B01'|'B09', tag, t (local s), blink, push (0..1 override) }
import * as THREE from 'three';
import { CLOSET } from '../../lib/ep02-set.js';
import { flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, nightFill, beamMotes, poolEnv, litBrass } from '../../lib/ep02-open.js';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';
import { report } from '../../lib/helpers-g4.js';

const P = CLOSET.peephole; // (5.7, 4.75, -8.6), faces -x
const CAM0 = new THREE.Vector3(3.55, 4.64, -8.6);
const LOOK = new THREE.Vector3(5.7, 4.68, -8.6);
export const CAMERA = { pos: [CAM0.x, CAM0.y, CAM0.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: 38, label: 'ECU: brass peephole between the coat sleeves (push-in 6%)' };

export default async function ({ W, H, params, renderer }) {
  const beat = params.beat || 'B01';
  const dur = beat === 'B09' ? 1.7 : 1.47;
  const tag = params.tag || '';
  const t = params.t ?? (tag === 'end' ? dur : 0);
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0, hemi: 0.2, env: 0.18 });
  const apt = buildSet(scene, beat, { ceilingLights: false });
  const ph = apt.userData.peephole;
  ph.userData.setOpen(params.blink ? 0 : 1);

  // Milo's phone in the hallway (he kneels at about (-1.0, -8.7), phone at chest height), LED aimed at the peephole
  const phone = phoneAt(scene, new THREE.Vector3(0.3, 2.95, -8.52), P);
  // a tight beam: the pool falls off into blue-black around the peephole
  const fl = flashlightRig(scene, phone, { target: P.clone().add(new THREE.Vector3(0, 0.04, 0)), intensity: params.flash ?? 7, angle: 0.15, penumbra: 0.9, spill: 0.06, cone: false });
  nightFill(scene, { fillPos: new THREE.Vector3(-1.5, 6.0, -5.0), fillAt: new THREE.Vector3(5, 4.5, -8.6), fill: 0.5, rim: 0 });
  // the beam's own spill off the white door trim, on the sleeves' hallway faces
  const kick = new THREE.PointLight(0x9fb4ea, 0.35, 2.4, 1.8); kick.position.set(3.95, 4.2, -8.57); scene.add(kick);
  finishSet(scene, env);
  litBrass(ph, poolEnv(renderer, { dir: [-1, -0.25, 0], panel: params.panel ?? 2.2 }), params.bk ?? 1.0);

  const camera = new THREE.PerspectiveCamera(params.fov ?? 38, W / H, 0.02, 60);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), P, { n: 110, box: [[3.95, 5.6], [4.15, 5.35], [-8.95, -8.25]], angle: 0.17, size: [0.004, 0.01], opacity: 0.55 });

  function setState(tt) {
    const k = params.push ?? EASE.inOut(remap(tt, 0, dur)); // the whole take pushes in ~6% (distance 2.15 -> 2.02)
    camera.position.copy(CAM0).lerp(LOOK, 0.06 * k);
    camera.lookAt(LOOK);
    camera.updateMatrixWorld(true);
    fl.update();
    mupd(tt + (beat === 'B09' ? 15.8 : 0));
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(P);
  }
  let live = null;
  setState(t);
  report(params, camera, W, H, { peephole: P, gapL: new THREE.Vector3(4.9, 4.7, -8.74), gapR: new THREE.Vector3(4.9, 4.7, -8.4) });
  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(P), aperture: 0.0014, maxblur: 0.012 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.22,
    update() { live.frame(t, setState, 1); },
  };
}
