// S14 (Part 3, B14 0:42.32-0:46.58, 4.26 s): the time-lapse, locked off from beside the TV. A local three.js storyboard
// mockup (not AI output, not a final frame).
// "Up all night. We sleep straight to sunset." After the whole night, both boys are slumped asleep sitting up on the
// couch, heads together (eyes-closed decals: Milo's closed-eye face, Brody's asleep face keeps the locked grin). On the
// coffee table in front, their two phones, plugged into the wall and still black (no power). Behind the couch, on the
// room's right wall (the TV wall, x 7), Brody's bedroom door stands open on his dark room: never pointed at (the rewatch
// plant). The monster is out of frame (still frozen in Milo's doorway, off left). The kitchen chair lies where S13 left it.
// FRAMES (params.tag):
//   ''      S14.png       B14 ~1.0 s: early morning (timelapse k 0.08: low gray-gold sun from the bare window), out cold.
//   'mid'   S14-mid.png   B14 ~2.0 s: midday (k 0.5: white sun high, the patch swept across the floor), still asleep,
//                         slumped further (Milo's head on Brody's shoulder).
//   'end'   S14-end.png   B14 2.68-2.95 ('sunset'): REVIEW: a dim warm dusk (the top of the B15 dusk ladder, DUSK_EXPOSURE), both jolt upright (Milo's eyes wide;
//                         Brody keeps his locked grin).
// The phones never light. The corner clock overlay (6:02 AM -> 5:57 PM) is the editor's (top left; kept clear).
// CAMERA: locked off, high in the corner beside the TV (on the room's right wall), looking down across the coffee table
// at the couch (see CAMERA; REVIEW: phones at about x 780, y 1056 of 1080x1920, Milo's head x 776), the boys centre. Brody's
// open door lands frame LEFT, at the edge: it is on the TV's own wall, so from beside the TV it can only be frame left.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, makeBrodyP3, V, COFFEE_TABLE, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { BRODY_ASLEEP, matteHair } from '../../lib/ep02v2-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { mkCam, P, v3, sitOnCouch, CLOSED_EYES_MILO, layoutFlags, isRib, fallenChair } from './S11-S20-lib.js';

// REVIEW: panned right (content ~150 px left at 1080) and tilted down so both heads sit clear of the right-side UI and the
// dead phones (moved to the table's +x end in ep03-set.js) land above the caption band
export const CAMERA = { pos: [5.6, 9.2, -3.6], target: [2.0, -0.9, 3.6], fov: 86, label: 'S14' };
const TAGS = { '': { t: 1.3, k: 0.08 }, mid: { t: 2.0, k: 0.5 }, end: { t: 2.9, k: 1 } };
export const SEATS = { milo: [0.15, 3.35], brody: [2.95, 3.35] };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S14: unknown tag ' + tag);
  const rep = { tag, beat: 'B14', t: T.t, k: T.k };
  const scene = new THREE.Scene();
  const s0 = setupStateP3('S14', { beat: 'B14', t: T.t });
  const apt = makeApartmentP3(s0); scene.add(apt);
  apt.userData.apply({ ...s0, phones: 'table' });
  fallenChair(apt);
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // the boys on the couch
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const awake = tag === 'end';
  const slump = tag === 'mid' ? 1 : tag === '' ? 0.7 : 0;
  sitOnCouch(milo, { x: SEATS.milo[0], z: SEATS.milo[1], yaw: Math.PI, lean: awake ? 0.02 : 0.2 + 0.05 * slump });
  sitOnCouch(brody, { x: SEATS.brody[0], z: SEATS.brody[1], yaw: Math.PI, lean: awake ? 0.0 : 0.22 + 0.05 * slump });
  if (!awake) {
    // asleep sitting up, heads together: Milo (left as we look, but on the couch's -x side) leans right onto Brody
    // (toward +x); Brody's head lolls back and toward Milo
    mr.body.rotation.z = -0.12 * slump - 0.04;      // the torso tips toward +x (Brody)
    mr.head.rotation.set(0.18, -0.15, -0.38 - 0.12 * slump, 'YXZ');
    br.body.rotation.z = 0.05;
    br.head.rotation.set(-0.22, 0.25, 0.3 + 0.08 * slump, 'YXZ');
    // arms limp: hands in laps / at their sides on the cushion
    mr.armR.rotation.set(-0.55, 0, 0.12); mr.armL.rotation.set(-0.5, 0, -0.18);
    br.armR.rotation.set(-0.35, 0, 0.32); br.armL.rotation.set(-0.6, 0, -0.08);
    setFace(milo, CLOSED_EYES_MILO); setFace(brody, BRODY_ASLEEP);
  } else {
    // the jolt: bolt upright, arms flung a little off the cushion (Milo eyes wide; Brody's grin never changes)
    mr.head.rotation.set(-0.05, 0.12, 0.04, 'YXZ'); br.head.rotation.set(-0.08, -0.1, -0.04, 'YXZ');
    mr.armR.rotation.set(-0.9, 0, 0.35); mr.armL.rotation.set(-0.8, 0, -0.4);
    br.armR.rotation.set(-1.0, 0, 0.45); br.armL.rotation.set(-0.85, 0, -0.5);
    setFace(milo, FACE_VARIANTS.miloScared); // Brody keeps his locked grin (VIDEO_RULES A5)
  }
  matteHair(milo);                                  // REVIEW: no hot glare on his hair
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  // checks: the two boys do not intersect each other (heads together, not through each other)
  const gap = minGap(meshObbs(milo, (o) => o.name !== 'FACE'), meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'));
  rep.boysGap = { gap: +gap.gap.toFixed(3), pair: gap.pair };
  // light: the time-lapse sun from the bare window (k: morning .. noon .. sunset)
  // the sun's patch sweeps across the room with the time-lapse (morning: low, on the back wall behind them; noon: high,
  // on the floor and their laps; sunset: low and orange, across their faces)
  // REVIEW: 6 AM is a flat gray-gold glow (a wide soft key, more hemi), not a spotlight oval; the sun patch only from midday
  const AT = { '': [0.5, 4.2, 6.5], mid: [1.6, 2.2, 2.4], end: [1.6, 4.0, 3.2] }, KEY = { '': 420, mid: 950, end: 450 }; // REVIEW: end at the B15 dusk ladder's top (1.0), not a bright orange room
  const ANG = { '': 1.0, mid: 0.45, end: 0.45 }, HEMI = { '': 0.8, mid: 0.55, end: 0.3 };
  const light = lightState(renderer, scene, apt, tag === 'end' ? 'sunset' : 'timelapse', { k: T.k, at: v3(P(params, 'keyAt', AT[tag])),
    intensity: P(params, 'key', KEY[tag]), hemi: P(params, 'hemi', HEMI[tag]), angle: P(params, 'angle', ANG[tag]), penumbra: tag === '' ? 1 : undefined });
  light.finish();
  const mh = mr.head.getWorldPosition(V(0, 0, 0)), bh = br.head.getWorldPosition(V(0, 0, 0));
  rep.px = pixels(camera, W, H, { miloHead: mh, brodyHead: bh, table: COFFEE_TABLE.top, brodyDoor: V(6.95, 3.6, 6.2), phone0: apt.userData.props.phones[0].getWorldPosition(V(0, 0, 0)) });
  rep.layout = layoutFlags(rep.px, ['miloHead', 'brodyHead', 'phone0']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: mh.clone().lerp(bh, 0.5), aperture: P(params, 'ap', 0.0002), exposure: P(params, 'exposure', tag === 'end' ? DUSK_EXPOSURE['S14-end'] : 1.0),
    bloom: { strength: 0.25, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.45 } });
}
