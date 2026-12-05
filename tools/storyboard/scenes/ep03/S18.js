// S18 (Part 3, B15 4.80-7.00 s, the fourth of the seven wordless action segments): Brody's dive. A local three.js
// storyboard mockup (not AI output, not a final frame).
// Brody launches off the couch end full length, flat in the air, arms out, and slides under the couch after the battery;
// he comes out the back, pops up beside his own open bedroom door (the room's right wall; no peephole on it yet: that
// appears in the black, 9.20) and tosses the battery across the room to Milo (off frame left, by the kitchen counter).
// The monster is out of frame (still frozen in Milo's doorway, off left); all the fast action is the boys'.
// FRAMES (params.tag):
//   ''     S18.png      B15 t 5.05 (the dive 4.90-6.20): Brody flat out in the air a foot off the floor, arms
//                       reaching for the dark gap under the couch's front edge, his slide sandals kicked up behind.
//   'end'  S18-end.png  B15 t 6.90 (the toss 6.55-7.15): up on his feet behind the couch beside his open door, his left
//                       arm flung out high toward Milo (off frame right), the battery just out of his hand; his right
//                       arm (the orange wristband) at his side.
// CAMERA: two set-ups joined by a fast crane-and-pan as he comes out the far side (so the end frame is its own view):
// the start from high behind him, looking down on the dive (START_CAMERA); the end from the coffee table, looking past
// the couch's right end at him and his open door (CAMERA).
// LIGHT: 'sunset-strip' (the room's last light; the strip itself is on its fingers, off frame) + a soft dusk spill from
// the window side and a faint bounce so both boys read.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, V, makeBrodyP3, guestFingertip, BRODY_OPEN, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
// (no face import: Brody keeps his locked grin decal, VIDEO_RULES A5)
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, layoutFlags, fallenChair, faceDir, isRib, seen, under } from './S11-S20-lib.js';

export const CAMERA = { pos: [0.5, 5.0, -1.0], target: [4.6, 3.7, 5.8], fov: 56, label: 'S18' }; // the end (pop-up); the start uses START_CAMERA
export const BRODY_POPUP = [5.6, 0, 5.9]; // beside his open door (the doorway is x 7, z 4.7-7.7), behind the couch's right end
const TAGS = { '': { t: 5.6 }, end: { t: 6.9 } };
export const START_CAMERA = { pos: [-1.4, 7.0, -3.5], target: [-2.1, 1.0, 1.4], fov: 62 }; // the dive: high, from behind him

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S18: unknown tag ' + tag);
  const rep = { tag, beat: 'B15', t: T.t };
  const scene = new THREE.Scene();
  const s = setupStateP3('S18', { beat: 'B15', t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  rep.state = { brody: s.brody, diveK: +s.diveK.toFixed(2), tossK: +s.tossK.toFixed(2), brodyDoorOpen: BRODY_OPEN };
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest;
  const props = apt.userData.props, [, b1] = props.batteries;
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  let battery = b1.getWorldPosition(V(0, 0, 0));
  if (tag === '') {
    // the dive: full length over the coffee table, face down, arms out past his head, head first for the gap under
    // the couch's front edge (he went off the table's far side; lands and slides under at 5.4)
    br.armR.rotation.set(-Math.PI + 0.25, 0, -0.18); br.armL.rotation.set(-Math.PI + 0.2, 0, 0.18); // arms out past his head
    br.legR.rotation.set(P(params, 'legKick', 0.7), 0, -0.06); br.legL.rotation.set(P(params, 'legKick', 0.7) - 0.3, 0, 0.06); // sandals kicked up
    br.head.rotation.set(-0.6, 0, 0); // chin up, eyes on the gap
    const headDir = v3(P(params, 'headDir', [0.15, -0.05, 1])).normalize(); // feet -> head
    const yaw = Math.atan2(headDir.x, headDir.z), pitch = Math.asin(-headDir.y);
    brody.rotation.order = 'YXZ'; brody.rotation.set(Math.PI / 2 + pitch, yaw, 0); brody.position.set(0, 0, 0); brody.updateMatrixWorld(true);
    const hp = br.head.getWorldPosition(V(0, 0, 0));
    const want = v3(P(params, 'headAt', [-2.3, 0.8, 1.5])); // his head at the couch's front edge (z 1.6), left of the table
    brody.position.copy(want.clone().sub(hp)); brody.updateMatrixWorld(true);
    // his locked grin decal stays (VIDEO_RULES A5)
  } else {
    // up beside his door, three-quarters to us, turned toward Milo (off frame right of the lens): his far (left) arm
    // flung out high toward Milo with the battery just out of his hand, so nothing crosses his face; his right arm (the
    // orange wristband) down at his side
    const pp = v3(P(params, 'popup', BRODY_POPUP));
    brody.position.copy(pp); brody.rotation.set(0, P(params, 'byaw', -2.1), 0); brody.updateMatrixWorld(true);
    br.armL.rotation.set(...P(params, 'armL', [-1.7, 0, -0.25]));
    br.armR.rotation.set(...P(params, 'armR', [0.35, 0, -0.2]));
    br.legR.rotation.set(-0.25, 0, 0); br.legL.rotation.set(0.2, 0, 0);
    brody.updateMatrixWorld(true);
    const hand = br.armL.localToWorld(V(0, -2.0, 0));
    const toMilo = V(-8.6, 3.6, 3.0).sub(hand).normalize();
    battery = hand.clone().addScaledVector(toMilo, P(params, 'battOut', 0.35));
    b1.visible = true; b1.position.copy(battery); b1.rotation.set(0.4, 0.8, 1.1); b1.updateMatrixWorld(true);
    const bh0 = br.head.getWorldPosition(V(0, 0, 0));
    faceDir(brody, V(-8.6, 4.8, 3.0).sub(bh0).normalize().lerp(v3(P(params, 'cam', CAMERA.pos)).sub(bh0).normalize(), P(params, 'toCam', 0.35)));
    // his locked grin decal stays (VIDEO_RULES A5)
  }
  brody.updateMatrixWorld(true);
  const C0 = tag === '' ? START_CAMERA : CAMERA;
  const camPos = v3(P(params, 'cam', C0.pos)), camLook = v3(P(params, 'look', C0.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', C0.fov));
  // checks: Brody clear of the couch, the table and the door (and of it)
  const bObbs = meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE');
  rep.gapIt = +minGap(bObbs, meshObbs(guest)).gap.toFixed(3);
  { const bb = new THREE.Box3().setFromObject(brody); const ob = apt.userData.obstacles || {};
    rep.overlaps = Object.entries(ob).filter(([, box]) => box.intersectsBox(bb)).map(([k]) => k);
    rep.brodyBox = [bb.min.toArray().map((x) => +x.toFixed(2)), bb.max.toArray().map((x) => +x.toFixed(2))]; }
  // light
  const tip = guestFingertip(guest, 'L', 1);
  // REVIEW (B15): the dusk ladder level (S18 0.45, S18-end 0.42; S18-end was brighter than S17): ambient, spill, bounce
  const level = P(params, 'level', DUSK_LADDER[tag === 'end' ? 'S18-end' : 'S18']), lk = level / 0.55; rep.level = level;
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: s.stripW, slide: s.stripSlide, from: STRIP_FROM,
    intensity: P(params, 'key', 200), level, ...(params.hemi !== undefined ? { hemi: params.hemi } : {}) });
  const focusP = tag === 'end' ? br.head.getWorldPosition(V(0, 0, 0)) : br.body.getWorldPosition(V(0, 0, 0)).lerp(br.head.getWorldPosition(V(0, 0, 0)), P(params, 'spillToHead', 0.7));
  const spill = new THREE.SpotLight(0xffa070, P(params, 'spill', (tag === '' ? 45 : 40) * lk), 0, 0.5, 0.85, 1.2);
  spill.position.copy(v3(P(params, 'spillFrom', tag === '' ? [-1.0, 8.5, -1.0] : [-5.5, 8.0, 2.0]))); spill.target.position.copy(focusP); scene.add(spill, spill.target);
  const bounce = new THREE.SpotLight(0xc8a08a, P(params, 'bounce', 14 * lk), 0, 0.45, 0.9, 1.2);
  bounce.position.copy(camPos.clone().add(V(0.6, 2.2, 0.4))); bounce.target.position.copy(focusP); scene.add(bounce, bounce.target);
  light.finish();
  const bh = br.head.getWorldPosition(V(0, 0, 0));
  const pts = { brodyHead: bh, battery, gap: V(1.4, 0.5, 1.6), door: V(6.95, 3.6, 6.2), couchBackR: V(4.25, 3.9, 4.95), feet: br.legL.localToWorld(V(0, -2, 0)), handR: br.armR.localToWorld(V(0, -2, 0)), handL: br.armL.localToWorld(V(0, -2, 0)) };
  rep.px = pixels(camera, W, H, pts);
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.seen = { brodyFace: seen(camera, [apt, brody, guest], bh.clone().add(V(0, 0.5, 0)), (o) => under(o, brody)).ok,
    battery: seen(camera, [apt, brody, guest], battery, (o) => under(o, b1)).ok };
  if (params.probeCams) rep.probe = params.probeCams.map((c) => { const cam = mkCam(W, H, v3(c.pos), v3(c.target), c.fov);
    const q = pixels(cam, W, H, pts); for (const k of Object.keys(q)) q[k] = q[k] && [Math.round(q[k][0] * 1080 / W), Math.round(q[k][1] * 1080 / W)];
    return { c, px: q }; });
  rep.world = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, v.toArray().map((x) => +x.toFixed(2))]));
  rep.layout = layoutFlags(rep.px, ['brodyHead', 'battery']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: focusP, aperture: P(params, 'ap', 0.0005), exposure: P(params, 'exposure', DUSK_EXPOSURE[tag === 'end' ? 'S18-end' : 'S18']),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 } });
}
