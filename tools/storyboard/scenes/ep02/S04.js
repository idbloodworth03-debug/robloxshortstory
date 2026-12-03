// S04 (B04 0:05.36-0:07.95, 2.59 s + B05 0:07.95-0:10.03, 2.08 s; one locked-off take of 4.67 s = 140 frames):
// cheated insert of the fridge rules note, lit by Milo's flashlight beam from off-screen. The note and the closet are
// NEVER in one wide (the beam "swings off the closet" in the cut; the insert is cheated, the beam's real path from the
// hallway is blocked by the living-room wall).
// Approved composition: square on to the WHOLE note taped to the cream fridge door, EXACTLY Part 1 S04's camera and paper
// placement (Part 1's makeTornNoteG1, 0.3 above the set's note, camera 7.6 out, fov 26), so the paper spans about
// y 260-1250 px and Part 1's tracked rules overlay (make_animatic.py PAPER: text left edge x 240, ruled line 0's baseline
// y 430, pitch 55 px, slope -0.06) lands on the same pixels. The paper is completely blank (faint ruled lines); rule 8
// is torn off at the bottom as in Part 1. No hand this time: Milo is across the room at the closet. Fridge cue: the
// cream door and the freezer-door seam under the note.
// Rules overlay layout (Part 1's RulesNote): rule 4 sits on ruled lines 6-7 (baselines y 760 and 815 at x ~260), its
// text centre about (560, 775) px. S04-punch (B05, the edit's snap punch-in 100 -> 122%) is a 122% PIL crop of S04.png
// centred on that point; the crop box is clamped to the frame, so it runs x 118-1003, y 0-1574 (rule 4 then lands at
// about y 945 of the punched frame).
// START = END: the camera, the paper and the beam never move (the edit pins the overlay to the paper).
// LIGHT (one key): Milo's cold #f4f7ff phone flashlight, from off-screen RIGHT and BELOW (toward the hallway, where Milo
// stands at the open closet holding the phone at chest height), so the pool rakes up across the door: an oval pool
// around the whole paper, its soft edge visible all round. Cheat: the source sits ~7 units out at the living-room side
// of the hallway opening on the same bearing (the real line from the closet is blocked by the living-room wall). Cold night fill only; fog off
// (flat insert); dust motes drift through the beam right in front of the paper. No DoF (flat insert).
// Screen direction: we look -x at the fridge (which faces +x into the living room); screen right = -z = toward the
// hallway and the closet (where the beam comes from).
//
// ANIMATION PLAN (local time; frame = t * 30; 140 frames)
//   f0-f139  locked off. The beam holds on the paper with a hair of hand tremble (0.01 units at the paper, 0.6 Hz):
//            Milo is holding it from across the room. Motes drift (90 of them, lit only inside the beam).
//            f0-f4: the beam has just arrived: it settles the last 4 cm onto the paper (eased), so the cut reads as the
//            beam "landing" (the whoosh in the mix).
//   B05 (f78 = 2.59 s): the edit's snap punch-in; the 3D is unchanged.
//   Motion blur: 1 sub-frame (a hold); 2 on f0-f4 (the beam settle).
import * as THREE from 'three';
import { makeApartment2 } from '../../lib/ep02-set.js';
import { nightBase, nightEnv, metalEnv } from '../../lib/helpers-g4.js';
import { liveBake, remap, EASE } from '../../lib/anim-g4.js';
import { makeTornNoteG1, motes, drift } from '../../lib/anim-g1.js';

export const CAMERA = { pos: [-0.58, 6.28, -1.99], target: [-8.18, 6.28, -1.99], fov: 26, label: 'fridge note insert (blank paper, beam from off-screen right)' };
export const PUNCH = { tag: 'punch', from: 'S04.png', zoom: 1.22, centre: [560, 775], what: 'rule 4 (ruled lines 6-7 of the overlay)' };

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: 0.16, sky: 0x1f3260, ground: 0x0a0705, fog: 0 });
  const env = nightEnv(renderer, scene, { intensity: 0.16, warm: 0, cold: 1.0, coldDir: [1, 0.3, -0.4] });
  const apt = makeApartment2('B04', { ceilingLights: false });
  scene.add(apt);
  scene.updateMatrixWorld(true);
  // Part 1's S04 note, at Part 1's S04 place (same seed, tear and tape)
  const fridge = apt.userData.fridge, libNote = fridge.userData.note;
  const note = makeTornNoteG1(); note.position.copy(libNote.position).add(new THREE.Vector3(0, 0.3, 0)); note.rotation.copy(libNote.rotation);
  libNote.parent.add(note); libNote.visible = false; scene.updateMatrixWorld(true);
  const toWorld = (x, y, z = 0) => new THREE.Vector3(x, y, z).applyMatrix4(note.matrixWorld);
  const paperCenter = toWorld(0, 0.14);
  const surfX = paperCenter.x;

  // ---- the key: Milo's flashlight from across the room (cheated: the real line of sight is blocked by the wall)
  const SRC = paperCenter.clone().add(new THREE.Vector3(...(params.src || [6.5, -2.4, -1.8])));
  const FT = paperCenter.clone().add(new THREE.Vector3(0, ...(params.ft || [-0.12, -0.12])));
  const flash = new THREE.SpotLight(0xf4f7ff, params.fl ?? 26, 40, params.ang ?? 0.165, params.pen ?? 0.55, 1.45);
  flash.position.copy(SRC); flash.target.position.copy(FT);
  flash.castShadow = true; flash.shadow.mapSize.set(2048, 2048); flash.shadow.bias = -0.0006; flash.shadow.normalBias = 0.01;
  scene.add(flash, flash.target);
  // the beam's wide soft spill (same source): the dim halo around the pool on the fridge door
  const spill = new THREE.SpotLight(0xe8eeff, params.sp ?? 7, 40, 0.3, 1.0, 1.45);
  spill.position.copy(SRC); spill.target.position.copy(FT); scene.add(spill, spill.target);
  // cold night fill from the living room (the window side), very low
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cold ?? 1.2, 6, 6);
  cold.position.set(surfX + 6, 7.5, 4.0); cold.lookAt(surfX, 5.5, -2.0); scene.add(cold);
  metalEnv(scene, env, 2.5);

  // ---- dust motes drifting through the beam just in front of the paper
  const fdir = FT.clone().sub(SRC).normalize();
  const inBeam = (p) => {
    const v = p.clone().sub(SRC), s = v.dot(fdir);
    if (s < 0.5) return [0, 0, 0];
    const rr = v.addScaledVector(fdir, -s).length(), R = s * Math.tan(0.13);
    const k = Math.exp(-(rr * rr) / (R * R)) * 1.1;
    return [0.9 * k, 0.93 * k, 1.0 * k];
  };
  const dust = motes(scene, { n: 110, min: [surfX + 0.3, paperCenter.y - 1.7, paperCenter.z - 1.3], max: [surfX + 4.0, paperCenter.y + 1.4, paperCenter.z + 1.2], size: 0.018, seed: 9, speed: [0.01, -0.02, 0.015], wobble: 0.04, light: inBeam, opacity: 0.4 });

  // ---- camera: Part 1 S04's, square on to the paper, locked off
  const camera = new THREE.PerspectiveCamera(26, W / H, 0.1, 100);
  const look = paperCenter.clone().add(new THREE.Vector3(0, -0.36, 0));
  camera.position.copy(look).add(new THREE.Vector3(7.6, 0, 0));
  camera.lookAt(look);
  if (params.report) console.error('REPORT ' + JSON.stringify({ cam: camera.position.toArray().map((v) => +v.toFixed(3)), look: look.toArray().map((v) => +v.toFixed(3)), src: SRC.toArray().map((v) => +v.toFixed(2)) }));

  const live = liveBake(renderer, scene, camera, W, H, { bokeh: null, bloom: { strength: 0.3, radius: 0.4, threshold: 1.1 } });
  const ftBase = FT.clone();
  function setState(t) {
    const land = 1 - EASE.out(remap(t, 0, 4 / 30)); // the beam settles the last 4 cm on the first frames
    flash.target.position.copy(ftBase).add(new THREE.Vector3(0, 0.01 * drift(t, 11, 0.6) - 0.04 * land, 0.01 * drift(t, 12, 0.6) - 0.03 * land));
    flash.target.updateMatrixWorld();
    dust.update(t);
  }
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.05,
    update(t) { live.frame(t, setState, t < 5 / 30 ? 2 : 1); },
  };
}
