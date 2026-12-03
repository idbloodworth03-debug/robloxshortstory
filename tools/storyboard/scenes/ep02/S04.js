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
// ANIMATION PLAN (segment S04, local frames at 30 fps; 140 frames = 4.667 s; events from edit/timeline.json)
//   CAMERA: locked off for the whole take (a tracked-overlay shot, C1): Part 1 S04's camera, square on to the paper.
//     The paper NEVER moves (the edit pins the rules overlay to it): only its torn bottom band (below ruled line 13,
//     where no ink sits) flutters, and the light moves.
//   f0   beam-note (whoosh + paper flutter): the cut lands as the beam's pool slides in from frame RIGHT: on f0 the pool
//        centre is 1.55 units right of its rest (only its soft left edge on the paper's right third); EASE.out to rest
//        by f6 with a 4% overshoot, settled by f12 (the light only: Milo swinging his phone across the room).
//        The torn bottom band flutters from f0: a burst that peaks ~f2-f3 (2-3 px lift of the jagged edge, its shading
//        flickering in the raking beam), 7.5 Hz, rippling along the edge, decaying (0.22 s); still by ~f30.
//   f1   circle-rule4 (edit only: the red circle draws over 0.4 s): nothing in the 3D.
//   f46  piano (sound only): nothing.  f77 punch-rule4 (edit only: 122% crop on rule 4): the paper is still.
//   f116 dun (sound only): nothing.
//   f12-f139 the hold: the paper NEVER moves; the beam is hand-held from across the room: a slow drift of the pool
//        (0.02 units at 0.6 Hz, ~8-9 px of pool centroid movement at 1080 over the take), a fine hand tremble
//        (0.006 units ~ 3 px, 8 Hz) and a +-2.5% flicker of its strength; 110 dust motes (0.026, opacity 0.85, 0.03-0.07
//        units/s, i.e. ~15-40 px/s) drift and tumble through the beam in front of the paper (lit only inside it).
//   No figures (no blinks / breathing). No DoF (flat insert). Grain 0.06, vignette 0.55.
//   Motion blur: 4 sub-frames f0-f6 (the beam slide), 2 on f7-f14 (settle + flutter), 1 from f15 (hold).
//   NOTE CORNERS (1080x1920 px, the paper plane's corners; the bottom ones lie below the tear), params.report:
//     TL [102, 318], TR [921, 269], BR [987, 1361], BL [168, 1410]; tear ends L [156, 1222], R [976, 1179].
import * as THREE from 'three';
import { makeApartment2 } from '../../lib/ep02-set.js';
import { nightBase, nightEnv, metalEnv } from '../../lib/helpers-g4.js';
import { liveBake, remap, EASE } from '../../lib/anim-g4.js';
import { makeTornNoteG1, motes, drift } from '../../lib/anim-g1.js';
import { F, LEAD, subframes, toPx, tremble } from '../../lib/ep02-anim-s04-10.js';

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
  // the paper plane, subdivided so its torn bottom band can flutter (the band below ruled line 13: local y < -0.6)
  const paper = note.children.find((o) => o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.height === 2.0);
  paper.geometry.dispose(); paper.geometry = new THREE.PlaneGeometry(1.5, 2.0, 30, 100);
  const pp = paper.geometry.attributes.position, base = Float32Array.from(pp.array);
  const FLUT_TOP = params.flutTop ?? -0.6, FLUT_FULL = -0.74;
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
  const dust = motes(scene, { n: 110, min: [surfX + 0.3, paperCenter.y - 1.7, paperCenter.z - 1.3], max: [surfX + 4.0, paperCenter.y + 1.4, paperCenter.z + 1.2], size: params.moteS ?? 0.026, seed: 9, speed: params.moteV ?? [0.03, -0.07, 0.05], wobble: 0.09, light: inBeam, opacity: params.moteO ?? 0.85 });

  // ---- camera: Part 1 S04's, square on to the paper, locked off
  const camera = new THREE.PerspectiveCamera(26, W / H, 0.1, 100);
  const look = paperCenter.clone().add(new THREE.Vector3(0, -0.36, 0));
  camera.position.copy(look).add(new THREE.Vector3(7.6, 0, 0));
  camera.lookAt(look);
  if (params.report) console.error('REPORT ' + JSON.stringify({ cam: camera.position.toArray().map((v) => +v.toFixed(3)), look: look.toArray().map((v) => +v.toFixed(3)), src: SRC.toArray().map((v) => +v.toFixed(2)) }));

  if (params.report) {
    scene.updateMatrixWorld(true);
    const c = [[-0.75, 1.0], [0.75, 1.0], [0.75, -1.0], [-0.75, -1.0]].map(([x, y]) => toPx(camera, 1080, 1920, paper.localToWorld(new THREE.Vector3(x, y, 0))));
    const tp = note.userData.tearPts, te = [tp[0], tp[tp.length - 1]].map(([x, y]) => toPx(camera, 1080, 1920, note.localToWorld(new THREE.Vector3(x, y, 0))));
    console.error('CORNERS 1080x1920 TL,TR,BR,BL ' + JSON.stringify(c) + ' tear ends L,R ' + JSON.stringify(te));
  }

  const live = liveBake(renderer, scene, camera, W, H, { bokeh: null, bloom: { strength: 0.3, radius: 0.4, threshold: 1.1 } });
  const ftBase = FT.clone(), spillBase = FT.clone(), FL0 = flash.intensity, SP0 = spill.intensity;
  const SLIDE = params.slide ?? 1.55; // units to screen right (-z) at f0
  // the beam slide: 0 -> 1 by f6 (EASE.out) with a 4% overshoot, settled by ~f12
  const slideK = (t) => {
    const t1 = F(6), k = Math.min(1, Math.max(0, t) / t1);
    if (t < t1) return EASE.out(k) * (1 + 0.04 * Math.pow(Math.sin(Math.PI / 2 * k), 4));
    const d = t - t1; return 1 + 0.04 * Math.exp(-d / 0.09) * Math.cos(Math.PI * d / 0.2 * 0.9);
  };
  // the torn band's flutter: a burst from f0 (a hair early), 7.5 Hz, rippling along the edge, gone by ~1 s
  const flutter = (t, x) => {
    const d = t + LEAD; if (d <= 0 || d > 1.2) return 0;
    const env = (1 - Math.exp(-d / 0.03)) * Math.exp(-d / 0.22) * (1 - remap(d, 0.9, 1.2));
    return env * Math.sin(2 * Math.PI * 7.5 * d - 2.4 * x + 0.6);
  };
  let lastFl = null;
  function setState(t) {
    const k = slideK(t);
    // the hold: a slow handheld drift of the pool (DR units ~ 10 px), a fine hand tremble (TR units ~ 3 px at 8 Hz) and
    // a +-2.5% flicker of the beam's strength; the paper never moves
    const DR = params.drift ?? 0.02, TR = params.trem ?? 0.006, tr = tremble(t, 5, params.tremHz ?? 8);
    const off = new THREE.Vector3(0, DR * drift(t, 11, 0.6) + TR * tr.y, -SLIDE * (1 - k) + DR * drift(t, 12, 0.6) + TR * tr.z);
    const fk = 1 + (params.flick ?? 0.025) * drift(t, 21, 1.1);
    flash.intensity = FL0 * fk; spill.intensity = SP0 * fk;
    flash.target.position.copy(ftBase).add(off); flash.target.updateMatrixWorld();
    spill.target.position.copy(spillBase).add(off); spill.target.updateMatrixWorld();
    fdir.copy(flash.target.position).sub(SRC).normalize();
    // flutter: z (out of the paper, toward the lens) + a hair of lift, only in the torn band
    const amp = params.flut ?? 0.12;
    const key = Math.round(t * 3000);
    if (key !== lastFl) {
      lastFl = key;
      let any = false;
      for (let i = 0; i < pp.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        let dz = 0, dy = 0;
        if (y < FLUT_TOP) {
          const w = Math.pow(remap(-y, -FLUT_TOP, -FLUT_FULL), 1.6);
          const f = flutter(t, x) * w * amp;
          dz = Math.abs(f) * 0.6 + f * 0.4; dy = 0.22 * Math.abs(f); any = any || Math.abs(f) > 1e-5;
        }
        pp.setXYZ(i, x, y + dy, base[i * 3 + 2] + dz);
      }
      pp.needsUpdate = true; paper.geometry.computeVertexNormals();
    }
    dust.update(t);
  }
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.05,
    update(t) { live.frame(t, setState, params.mb ?? subframes(t, [[0, 6, 4], [7, 14, 2]])); },
  };
}
