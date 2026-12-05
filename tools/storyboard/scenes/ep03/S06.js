// S06 (Part 3; B05, B06, B07): the living-room window on the left wall. A local three.js storyboard mockup (not AI
// output, not a final frame).
// B05 (S06.png, t 2.5, after the cut on 'The'): the window in the pitch dark, Part 3's full white blind SHUT (opaque),
//   the cord and pull hanging at its right (+z) end. Nobody at it yet.
// B06 JAM (S06-jam.png, t 3.6): Milo (sprinted here) at the window, his left hand on the pull, yanking: the cord jams,
//   the blind hangs crooked from the headrail, still shut.
// B06 RIP (S06-rip.png, t 5.3, ripK 0.61): both hands on the bottom of the blind, leaning back: the whole blind tearing
//   off the wall, falling toward him.
// B07 (S06-b07.png, t 0.2, the one cut to dawn): the bare window; the gray-gold dawn bursts in (the 'dawn' key from inside
//   the window, the pane glowing), Milo a dark shape against it, his right arm up against the light; the blind a heap
//   on the floor.
// FRAMING: from behind the couch across the room (12 units), the window centred, Milo at the cord end (frame left), his
//   back to the lens; the kitchen's end at frame right. The monster is not in this frame (Milo's doorway is far off the
//   lens's right edge): nothing moves but Milo.
// LIGHT: 'dark' (B05, B06: the render fill from behind the lens) / 'dawn' (B07: S08's numbers, the key aimed on the
//   monster in the doorway: this lens sees the pane and the light falling into the room).
// params: { tag: '' | 'jam' | 'rip' | 'b07', beat, t, cam, look, fov, fill, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, WINDOW } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { matteHair, sockAlbedo } from '../../lib/ep02v2-set.js';
import { mkCam, bake, P, v3, V, pixels, aimLimb } from './s0110-stage.js';

const CAM = [0.5, 6.0, 6.6], LOOK = [-12.0, 4.4, 6.8], FOV = 46; // from behind the couch, across the room
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: "the living-room window from the room: the blind shut in the dark; Milo jams the cord, rips the blind off; dawn bursts in" };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const beat = params.beat || (tag === 'b07' ? 'B07' : tag === '' ? 'B05' : 'B06');
  const t = params.t ?? (tag === 'jam' ? 3.6 : tag === 'rip' ? 5.3 : tag === 'b07' ? 0.2 : 2.5);
  const s = setupStateP3('S06', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const blind = apt.userData.blind;
  const camera = mkCam(W, H, P(params, 'cam', CAM), P(params, 'look', LOOK), P(params, 'fov', FOV));
  const rep = { beat, t, blind: s.blind, cordK: s.cordK, ripK: s.ripK, light: s.light };

  let milo = null;
  if (tag !== '') {
    milo = makeMilo(); scene.add(milo);
    const r = milo.userData.rig;
    milo.rotation.set(0, -Math.PI / 2, 0);                      // facing the window (-x)
    if (tag === 'jam') {
      milo.position.set(-10.2, 0, 8.3);
      r.body.rotation.set(-0.1, 0, 0);                            // leaning back on the yank
      const pull = blind.userData.pull.getWorldPosition(V(0, 0, 0));
      rep.reach = +aimLimb(milo, r.armL, pull.clone().add(V(0.15, -0.1, 0))).toFixed(2);
      aimLimb(milo, r.armR, milo.position.clone().add(V(-0.9, 2.2, -1.2)));
      r.legL.rotation.set(-0.25, 0, 0); r.legR.rotation.set(0.2, 0, 0);
      r.head.rotation.set(-0.25, 0.15, 0);                        // looking up at the jammed headrail
    } else if (tag === 'rip') {
      milo.position.set(-9.6, 0, 7.4);
      r.body.rotation.set(-0.2, 0, 0);
      const stackW = blind.userData.stack.getWorldPosition(V(0, 0, 0));
      const grab = V(stackW.x + 0.6, Math.max(4.3, stackW.y - 1.0), stackW.z); // hands kept above the caption band
      aimLimb(milo, r.armL, grab.clone().add(V(0, 0, 1.0))); aimLimb(milo, r.armR, grab.clone().add(V(0, 0, -1.0)));
      r.legL.rotation.set(-0.35, 0, 0); r.legR.rotation.set(0.3, 0, 0);
      r.head.rotation.set(-0.15, 0, 0);
      rep.grab = grab.toArray().map((x) => +x.toFixed(2));
    } else { // b07: the blind's down; the light hits him: right arm up over his eyes, the left hanging
      milo.position.set(-9.4, 0, 8.1);
      r.body.rotation.set(0.04, 0, 0);
      const hp = r.head.getWorldPosition(V(0, 0, 0));
      aimLimb(milo, r.armR, hp.clone().add(V(-0.9, 0.35, -0.35)));
      r.armL.rotation.set(0.05, 0, -0.1);
      r.head.rotation.set(0.1, 0.0, 0);
    }
    setFace(milo, FACE_VARIANTS.miloScared); matteHair(milo); sockAlbedo(milo, 0.3);
    milo.updateMatrixWorld(true);
    rep.milo = milo.position.toArray();
  }
  let L;
  if (beat === 'B07') L = lightState(renderer, scene, apt, 'dawn', { at: V(-6.2, 4.6, -1.2), intensity: P(params, 'key', 45), hemi: P(params, 'hemi', 0.55), angle: 0.8, penumbra: 0.8 });
  else L = lightState(renderer, scene, apt, 'dark', { camera, at: V(-10.6, 4.6, 6.6), fill: P(params, 'fill', 0.6), hemi: P(params, 'hemi', 0.12) });
  L.finish();
  const focus = milo ? milo.userData.rig.head.getWorldPosition(V(0, 0, 0)) : WINDOW.inside.clone();
  if (params.report) console.error('REPORT ' + JSON.stringify({ ...rep, px: pixels(camera, W, H, { pane: WINDOW.pane, pull: blind.userData.pull.getWorldPosition(V(0, 0, 0)), ...(milo ? { miloHead: focus } : {}) }) }));
  return bake(renderer, scene, camera, W, H, { focus, exposure: P(params, 'exposure', beat === 'B07' ? 1.0 : 1.6) });
}
