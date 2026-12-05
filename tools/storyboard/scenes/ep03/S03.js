// S03 (Part 3; B02 and B05): MEDIUM on Milo in the pitch dark, sitting on the hall floor with his back against the
// coat-hook wall, the open closet beside him: Part 2's S13 composition (the same lens, the same curled-up pose), now on
// the Part 3 set. A local three.js storyboard mockup (not AI output, not a final frame).
// START (S03.png, B02 t 0.7): both hands clamped over his mouth (k 1), the scared decal, eyes wide, head square to the
//   lens: he heard 'Brody?' go out into the dark and can't make a sound.
// B05 (S03-b05.png, B05 t 0.7, before 'six'): his hands coming down off his mouth (state
//   miloHandsK, about halfway), his eyes going to the living-room window (off frame left, past the hall mouth): the idea.
// LIGHT 'dark' only (the render fill from behind the lens, REVIEW: fill 0.84 (Part 2 S13's 0.6 + 40%), hemi 0.16, and a
//   faint cold rim on his hands from frame left, sourceless; no lamp, no phone light, no beam). The monster and Brody are not in this hall (they're at Milo's doorway in the living room).
// CHARACTER LOCKS (figures.js makeMilo, as Part 2): tan skin, messy black hair, charcoal hoodie, black joggers, white
//   socks (dimmed, matte), no shoes.
// ANIMATION (step 4; params.segment 'S03a' | 'S03b'; the still mode is unchanged and renders the approved stills):
//   S03a (B02 0-1.43, 43 frames): dead still but a held breath: a slow held-in rise of the chest and shoulders, a
//     fine tremble in the clamped hands and head (no blink, no face change). S03.png = local f21.
//   S03b (B05 0-1.83, 55 frames): the idea. His eyes and head snap to the living-room window (off frame left) f3-f10
//     (fast, a 10% overshoot, settled by f16); his hands come off his mouth on the state's handsDown 0.3-1.1 (k 0.5 on
//     f21 = S03-b05.png) with a shaky exhale; then breathing fast, he gathers himself: a lean forward, hands to his
//     knees (anticipation for S07's scramble), the hands kept above the caption band.
//   params (animation): segment, seg
import * as THREE from 'three';
import { setupStateP3, makeApartmentP3, lightState, WINDOW } from '../../lib/ep03-set.js';
import { matteHair, sockAlbedo, miloHandsOverMouth } from '../../lib/ep02v2-set.js';
import { miloOnFloor, matteFace, lookAt, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';
import { setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { P, v3 } from './s0110-stage.js';
import { G1, liveShot, subAt, zeroOsc, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g1.js';
import { settleTo } from '../../lib/anim-g4.js';
import { tremble } from '../../lib/ep02-anim-open.js';

const CAM = [3.3, 4.4, -9.4], LOOK = [-2.9, 0.8, -10.0], FOV = 66; // ep02/S13's lens, tilted down ~12 deg: his face and hands sit above the
// caption band (head ~y 540, hands over his mouth ~y 700-900, hands at k 0.5 ~y 960-1120 of 1920; Part 2's framing put
// the hands at 1100-1320, in the 1150-1270 band). The bottom third is the dark hall floor (under the UI anyway).
const LEAN_FWD = 0.17, KNEES = 0.42;                                   // ep02/S13: curled up, knees raised
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: 'medium on Milo on the hall floor in the dark by the open closet (Part 2 S13\'s lens): hands over his mouth; B05 they come down' };

export default async function ({ W, H, params, renderer }) {
  if (params.segment === 'S03a' || params.segment === 'S03b') return animate({ W, H, params, renderer });
  const b05 = params.tag === 'b05';
  const beat = params.beat || (b05 ? 'B05' : 'B02');
  const t = params.t ?? 0.7;
  const s = setupStateP3('S03', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const camera = new THREE.PerspectiveCamera(P(params, 'fov', FOV), W / H, 0.05, 100);
  camera.position.copy(v3(P(params, 'cam', CAM))); camera.lookAt(v3(P(params, 'look', LOOK))); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene);
  const r = milo.userData.rig;
  { // curled up (ep02/S13): torso forward about the hips, legs raised toward his chest
    const lean = -LEAN_FWD, kn = KNEES;
    r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
    r.legL.rotation.x = -Math.PI / 2 + lean - kn; r.legR.rotation.x = -Math.PI / 2 + lean - kn;
    r.armR.rotation.set(-0.9, 0, 0.1); r.armL.rotation.set(-0.9, 0, -0.1);
    milo.updateMatrixWorld(true);
  }
  // B05: eyes (head) toward the window, off frame left through the hall mouth
  const look = b05 ? lookAt(milo, WINDOW.inside.clone(), { maxYaw: 0.75, maxPitch: 0.2 }) : null;
  const k = P(params, 'k', s.miloHandsK);
  const hands = miloHandsOverMouth(milo, { k, face: null });
  setFace(milo, FACE_VARIANTS.miloScared);
  matteFace(milo); matteHair(milo); sockAlbedo(milo, 0.3);
  milo.updateMatrixWorld(true);

  const head = r.head.getWorldPosition(V(0, 0, 0));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: head.clone().add(V(0, -0.5, 0)), fill: P(params, 'fill', 0.84), hemi: P(params, 'hemi', 0.16), fog: 0.012 });
  { // REVIEW: a faint cold rim on his hands and face from the hall-mouth side (frame left), sourceless like the fill
    const rim = new THREE.SpotLight(0x7f97d8, P(params, 'rim', 14), 0, 0.45, 0.8, 1.6);
    rim.position.copy(head.clone().add(V(0.6, 2.2, 2.6))); rim.target.position.copy(head.clone().add(V(0.2, -0.8, 0))); scene.add(rim, rim.target);
  }
  L.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, k, look, gap: hands && hands.gap !== undefined ? +hands.gap.toFixed(3) : null,
    px: pixels(camera, W, H, { head, feet: V(-0.7, 0.3, -10.0), leafEdge: V(0.68, 3.0, -10.45) }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: head, aperture: 0.0004, exposure: P(params, 'exposure', 1.25) });
}

// ------------------------------------------------------------------------------------------------ step 4: animation
async function animate({ W, H, params, renderer }) {
  const id = params.segment, seg = G1[id], b05 = id === 'S03b';
  const STILL = b05 ? 0.7133 : 0.7067;                      // S03-b05.png / S03.png (local)
  const s = setupStateP3('S03', { beat: seg.beat, t: seg.beatT0 + STILL });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 100);
  camera.position.copy(v3(CAM)); camera.lookAt(v3(LOOK)); camera.updateMatrixWorld(true);
  const milo = miloOnFloor(scene);
  const r = milo.userData.rig;
  const head0 = r.head.rotation.clone();
  const curl = (extra = 0) => { // the still's curled-up pose (+ an extra forward lean)
    const lean = -(LEAN_FWD + extra), kn = KNEES;
    r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));   // as the still (x only)
    r.legL.rotation.x = -Math.PI / 2 + lean - kn; r.legR.rotation.x = -Math.PI / 2 + lean - kn;
    r.armR.rotation.set(-0.9, 0, 0.1); r.armL.rotation.set(-0.9, 0, -0.1);
    r.head.rotation.copy(head0);
    milo.updateMatrixWorld(true);
  };
  curl();
  const look = b05 ? lookAt(milo, WINDOW.inside.clone(), { maxYaw: 0.75, maxPitch: 0.2 }) : null;
  r.head.rotation.copy(head0);
  setFace(milo, FACE_VARIANTS.miloScared); matteFace(milo); matteHair(milo); sockAlbedo(milo, 0.3);
  const handsK = (tt) => (b05 ? 1 - EASE.inOut(remap(tt + seg.beatT0, 0.3, 1.1)) : 1);   // the state's miloHandsK
  const poseMilo = (tt) => {
    const gather = b05 ? EASE.inOut(remap(tt, 1.15, 1.75)) : 0;                         // lean in, hands to knees
    curl(0.07 * gather);
    if (look) { // the idea: eyes and head snap to the window, overshoot, settle
      const k = settleTo(tt, 0.08, 0.34, { over: 0.1, settle: 0.22, ease: EASE.out });
      r.head.rotation.set(lerp(head0.x, look.pitch, k), lerp(head0.y, look.yaw, k), head0.z);
    }
    // as the hands come down they land on his knees, not in his lap (kept above the caption band): the arms' rest
    // swings 0.32 further forward after the still (f21), then 0.24 more as he leans in (the lean would drop them)
    const knees = b05 ? 0.32 * EASE.inOut(remap(tt, 0.75, 1.2)) + 0.24 * gather : 0;
    r.armR.rotation.x -= knees; r.armL.rotation.x -= knees;
    miloHandsOverMouth(milo, { k: handsK(tt), face: null });
    // breath: held in S03a (a slow held-in rise + a fine tremble); S03b exhales as the hands drop, then quick breaths
    if (!b05) {
      r.body.position.y += 0.012 * EASE.inOut(remap(tt, 0, 1.43)) - 0.012 * EASE.inOut(remap(STILL, 0, 1.43));
      const tk = P(params, 'trem', 1), q = tremble(tt, 3, 7).multiplyScalar(0.006 * tk), q2 = tremble(tt, 9, 6).multiplyScalar(0.004 * tk);
      r.armR.rotation.x += q.x; r.armL.rotation.x += q.y; r.head.rotation.x += q2.x; r.head.rotation.y += q2.y;
    } else {
      const ex = Math.sin(Math.PI * remap(tt, 0.3, 1.15));
      r.body.position.y -= 0.015 * ex;
      r.body.position.y += 0.02 * zeroOsc(tt, STILL, 0.9) * remap(tt, 0.6, 1.2);
      const q = tremble(tt, 5, 8).multiplyScalar(0.012 * remap(tt, 0.2, 0.5) * (1 - 0.6 * remap(tt, 1.1, 1.6)));
      r.armR.rotation.x += q.x; r.armL.rotation.x += q.y;
    }
    milo.updateMatrixWorld(true);
  };
  poseMilo(STILL);
  const head = r.head.getWorldPosition(V(0, 0, 0));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: head.clone().add(V(0, -0.5, 0)), fill: P(params, 'fill', 0.84), hemi: P(params, 'hemi', 0.16), fog: 0.012 });
  {
    const rim = new THREE.SpotLight(0x7f97d8, P(params, 'rim', 14), 0, 0.45, 0.8, 1.6);
    rim.position.copy(head.clone().add(V(0.6, 2.2, 2.6))); rim.target.position.copy(head.clone().add(V(0.2, -0.8, 0))); scene.add(rim, rim.target);
  }
  L.finish();
  const handsPx = () => { const p = []; for (const a of [r.armR, r.armL]) { const q = V(0, -((a.userData.length || 2.1) - 0.19), 0).applyMatrix4(a.matrixWorld).project(camera); p.push(Math.round((1 - q.y) / 2 * H)); } return p; };
  return liveShot(renderer, scene, camera, W, H, {
    focus: () => r.head.getWorldPosition(V(0, 0, 0)), ap: 0.0004, exposure: P(params, 'exposure', 1.25),
    sub: b05 ? subAt([[2, 12, 3], [13, 36, 2]]) : 1,
    setState(tt) { poseMilo(tt); if (params.report) console.error('HANDS ' + tt.toFixed(3) + ' y ' + JSON.stringify(handsPx()) + ' k ' + handsK(tt).toFixed(3)); },
  });
}
