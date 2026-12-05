// S17 (Part 3, B15 3.10-4.80 s, the third of the seven wordless action segments): the coffee table. A local three.js
// storyboard mockup (not AI output, not a final frame).
// Milo, on his knees at the coffee table, has cracked the TV remote open against it: the battery cover flips off and the
// two AA batteries pop out; one lands on the table, the other rolls off the edge and away toward the couch (under it by
// 4.60). Brody is on the couch, just off frame left (he dives after it in S18). The monster is out of frame (still
// frozen in Milo's doorway, off frame left).
// FRAMES (params.tag):
//   ''     S17.png      B15 t 3.60 (crack 3.50, batteries out 3.62): the crack. The cover mid-flip, both batteries in the
//                       air above the well, Milo's right hand just lifted off the slam, his eyes up on them.
//   'end'  S17-end.png  B15 t 4.20 (the roll 3.70-4.60, shown at rollK 0.55 so it is still in view): the remote open,
//                       one battery on the table, the other on the floor rolling for the couch's front edge.
// CAMERA: high, from in front of the couch, looking down across the table at Milo (see CAMERA); the end tilts down after
// the rolling battery (END_TARGET, same position): a tilt within the shot, so the end frame is a different view.
// LIGHT: 'sunset-strip' (the room's last light; the strip itself is on its fingers, off frame) + a soft dusk spill from
// the window side so the table reads.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, V, makeBrodyP3, COFFEE_TABLE, guestFingertip, doorwayCheck, DOORS, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { kneel } from '../../lib/helpers-g4.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, layoutFlags, fallenChair, faceDir, sitOnCouch, isRib, seen, under } from './S11-S20-lib.js';

export const CAMERA = { pos: [2.0, 6.2, 2.3], target: [1.6, 2.0, -1.2], fov: 58, label: 'S17' };
export const END_TARGET = [1.7, 0.9, -0.2]; // the end: the camera tilts down after the rolling battery (same position)
export const MILO_S17 = [1.35, 0, -2.35]; // kneeling at the table's front edge, facing the couch (+z), turned a little to the lens
export const BRODY_S17 = [-0.4, 3.35];    // on the couch (x, z)
const TAGS = { '': { t: 3.6 }, end: { t: 4.2, rollK: 0.55 } };

function aimArm(fig, arm, at, len = 1.75) {
  const sh = arm.getWorldPosition(V(0, 0, 0));
  const d = at.clone().sub(sh).normalize().applyQuaternion(fig.userData.rig.body.getWorldQuaternion(new THREE.Quaternion()).invert());
  arm.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); fig.updateMatrixWorld(true);
  return { hand: arm.localToWorld(V(0, -len, 0)), miss: +(sh.distanceTo(at) - len).toFixed(2) };
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S17: unknown tag ' + tag);
  const rep = { tag, beat: 'B15', t: T.t };
  const scene = new THREE.Scene();
  const s = setupStateP3('S17', { beat: 'B15', t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(T.rollK != null ? { ...s, rollK: T.rollK } : s); fallenChair(apt);
  rep.state = { remote: s.remote, batteries: s.batteries, rollK: T.rollK ?? +s.rollK.toFixed(2) };
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest;
  const props = apt.userData.props, remote = props.remote, [b0, b1] = props.batteries;
  if (tag === '') {
    // the crack: the cover mid-flip, both batteries popping up out of the well (the lib state has them lying out)
    remote.userData.setOpen(0.55);
    const well = remote.localToWorld(V(0, 0.1, -0.25));
    b0.visible = b1.visible = true;
    b0.position.copy(well.clone().add(v3(P(params, 'pop0', [0.25, 0.95, 0.15])))); b0.rotation.set(0.5, 0.3, Math.PI / 2 - 0.6);
    b1.position.copy(well.clone().add(v3(P(params, 'pop1', [-0.3, 0.6, 0.3])))); b1.rotation.set(-0.3, 1.2, Math.PI / 2 + 0.4);
    apt.updateMatrixWorld(true);
  }
  // Milo on his knees at the table's front edge, facing the couch, turned a little toward the lens
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  kneel(milo, { lean: P(params, 'lean', -0.15) }); // negative leans him forward over the table
  const mp = v3(P(params, 'milo', MILO_S17));
  milo.position.x = mp.x; milo.position.z = mp.z; milo.rotation.set(0, P(params, 'myaw', 0), 0); milo.updateMatrixWorld(true);
  // his hands: the start, the right hand just lifted off the slam (up, off to his right), the left beside the remote's
  // end, clear of the well so the popping batteries show; the end, the right reaching after the rolling battery
  const rFront = remote.localToWorld(V(0, 0.3, 0.35)), rBack = remote.localToWorld(V(0.05, 0.3, -0.45));
  const aR = tag === 'end' ? aimArm(milo, mr.armR, b1.getWorldPosition(V(0, 0, 0)).lerp(rFront, 0.55).add(V(0, 0.9, 0)))
    : aimArm(milo, mr.armR, rFront.clone().add(v3(P(params, 'rUp', [-0.7, 1.3, -0.4]))));
  const aL = tag === 'end' ? aimArm(milo, mr.armL, rBack.clone().add(V(0.3, 0.7, -0.3))) : aimArm(milo, mr.armL, rBack.clone().add(v3(P(params, 'lSide', [0.75, 0.35, -0.35]))));
  rep.hands = { rightMiss: aR.miss, leftMiss: aL.miss };
  milo.updateMatrixWorld(true);
  const mh = mr.head.getWorldPosition(V(0, 0, 0));
  const mEye = mh.clone().add(V(0, 0.55, 0));
  // his eyes: the start, up at the batteries popping toward us (lerped to the lens so the face reads from up here); the
  // end, after the rolling one
  faceDir(milo, tag === 'end' ? b1.getWorldPosition(V(0, 0, 0)).sub(mEye)
    : b0.getWorldPosition(V(0, 0, 0)).sub(mEye).normalize().lerp(v3(P(params, 'cam', CAMERA.pos)).sub(mEye).normalize(), P(params, 'toCam', 0.85)));
  setFace(milo, FACE_VARIANTS.miloScared);
  // Brody on the couch, leaning forward, eyes on the battery
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const bs = P(params, 'brody', BRODY_S17);
  sitOnCouch(brody, { x: bs[0], z: bs[1], yaw: Math.PI, lean: tag === 'end' ? 0.45 : 0.3 });
  br.armR.rotation.set(-0.9, 0, 0.25); br.armL.rotation.set(-0.8, 0, -0.3);
  brody.updateMatrixWorld(true);
  const bh = br.head.getWorldPosition(V(0, 0, 0));
  faceDir(brody, (tag === 'end' ? b1.getWorldPosition(V(0, 0, 0)) : remote.getWorldPosition(V(0, 0, 0))).sub(bh.clone().add(V(0, 0.55, 0))));
  // Brody keeps his locked grin decal (VIDEO_RULES A5): no face change
  brody.updateMatrixWorld(true);
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', tag === 'end' ? END_TARGET : CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // checks
  const g1 = minGap(meshObbs(milo, (o) => o.name !== 'FACE'), meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'));
  rep.boysGap = +g1.gap.toFixed(3);
  // light: the room's last light (the strip itself sits on its fingers, off frame) + a dusk spill on the table
  const tip = guestFingertip(guest, 'L', 1);
  // REVIEW (B15): the dusk ladder level (S17 0.55, S17-end 0.5): the ambient, the spill and the bounce fall with it
  const level = P(params, 'level', DUSK_LADDER[tag === 'end' ? 'S17-end' : 'S17']), lk = level / 0.55; rep.level = level;
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: s.stripW, slide: s.stripSlide, from: STRIP_FROM,
    intensity: P(params, 'key', 200), level, ...(params.hemi !== undefined ? { hemi: params.hemi } : {}) });
  const spill = new THREE.SpotLight(0xffa070, P(params, 'spill', 40 * lk), 0, 0.5, 0.85, 1.2);
  spill.position.copy(v3(P(params, 'spillFrom', [-4.5, 7.2, -1.5]))); spill.target.position.copy(COFFEE_TABLE.top.clone().add(V(0.9, 0, 0.4))); scene.add(spill, spill.target);
  const bounce = new THREE.SpotLight(0xc8a08a, P(params, 'bounce', 10 * lk), 0, 0.5, 0.9, 1.2);
  bounce.position.copy(camPos.clone().add(V(0.5, 2.5, -0.5))); bounce.target.position.copy(camLook); scene.add(bounce, bounce.target);
  light.finish();
  const pts = { remote: remote.getWorldPosition(V(0, 0, 0)), b0: b0.getWorldPosition(V(0, 0, 0)), b1: b1.getWorldPosition(V(0, 0, 0)), gap: V(1.6, 0.35, 1.65), miloHead: mh, brodyHead: bh };
  rep.px = pixels(camera, W, H, pts);
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.seen = { b0: seen(camera, [apt, milo, brody, guest], pts.b0, (o) => under(o, b0)).ok, b1: seen(camera, [apt, milo, brody, guest], pts.b1, (o) => under(o, b1)).ok,
    remote: seen(camera, [apt, milo, brody, guest], pts.remote.clone().add(V(0, 0.1, 0)), (o) => under(o, remote)).ok };
  if (params.probeCams) rep.probe = params.probeCams.map((c) => { const cam = mkCam(W, H, v3(c.pos), v3(c.target), c.fov);
    const q = pixels(cam, W, H, pts); for (const k of Object.keys(q)) q[k] = q[k] && [Math.round(q[k][0] * 1080 / W), Math.round(q[k][1] * 1080 / W)];
    return { c, px: q }; });
  rep.layout = layoutFlags(rep.px, ['remote', 'b0', 'b1', 'miloHead', 'brodyHead']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  rep.world = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, v.toArray().map((x) => +x.toFixed(2))]));
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: pts.remote, aperture: P(params, 'ap', 0.0008), exposure: P(params, 'exposure', DUSK_EXPOSURE[tag === 'end' ? 'S17-end' : 'S17']),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 } });
}
