// S13 (Part 3, B12 0:35.76 -> B13 'It' 0:40.56; 4.8 s in two pieces): low from the floor in DAYLIGHT. A local three.js
// storyboard mockup (not AI output, not a final frame).
// Brody jerks back from its lens and topples off the kitchen chair onto his back, on the floor between the kitchen and
// the couch; high above him, the monster's peephole head, frozen in the same reach as S08-S12 (frozenMiloGuest =
// REF-P3 'milo-dawn'), faces down the room at him, its reaching hand over him. It never moves: the bare window lights it.
// Staging: he lands head toward its doorway, legs toward the back wall (he twists as he goes over), his face turned to
// the lens (the camera), so the grin reads sideways at the bottom of the frame and its head is high above at the top.
// The chair lies on its front by the kitchen counter, kicked away as he fell (S11-S20-lib fallenChair; ep03-set.js
// 'tipped' would put it where he lands: flagged in the report).
// FRAMES (params.tag):
//   ''      S13.png        B12 t 0.30: he falls into frame, tipped back about 75 degrees in the air, arms flung up, one
//                          leg kicked up. Grin decal (the locked face) as he falls.
//   'back'  S13-back.png   B12 t 0.54 (the stamp lands on 'back'): flat on his back, arms at his sides, eyes on it. The
//                          'RULE 3: BROKEN' stamp slams centre: the centre of the frame is empty wall (no heads).
//   'end'   S13-end.png    B13 t 0.6-1.79: both hands clamped over his mouth (Milo's move from Part 2). Cut on 'It'.
// CAMERA: locked off, low (1.1) near the back wall by the window, looking up the room at its head (see CAMERA). The
// couch-side plant stands at the lens and is hidden (an off-camera cheat).
// LIGHT: 'day' (k 0.35), the bare window key on both of them.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, makeBrodyP3, V, CHAIR, brodyHandsOverMouth, doorwayCheck, DOORS } from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, faceDir, isRib, layoutFlags, hideInside, UPPER_CABINETS, fallenChair, FALLEN_CHAIR, S11_CHAIR } from './S11-S20-lib.js';

export const CAMERA = { pos: [-8.2, 1.1, 9.7], target: [-6.4, 1.35, 1.8], fov: 82, label: 'S13' };
const TAGS = { '': { beat: 'B12', t: 0.3 }, back: { beat: 'B12', t: 0.54 }, end: { beat: 'B13', t: 1.2 } };

// lay a figure on its back (tilt -PI/2) or part way (falling), head toward `headDir` (xz), the hips at `hips` (xz),
// the lowest point at y0
function layBack(fig, { tilt, headDir, hips, y0 }) {
  const d = headDir.clone().setY(0).normalize();
  const yaw = Math.atan2(-d.x, -d.z); // Ry(yaw) * (0, 0, -1) = d
  fig.rotation.order = 'YXZ'; fig.rotation.set(tilt, yaw, 0); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(fig);
  const hp = fig.userData.rig.body.getWorldPosition(V(0, 0, 0));
  fig.position.set(hips.x - hp.x, y0 - b.min.y, hips.z - hp.z); fig.updateMatrixWorld(true);
  return fig;
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S13: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: T.t };
  const scene = new THREE.Scene();
  const s0 = setupStateP3('S13', { beat: T.beat, t: T.t });
  const apt = makeApartmentP3(s0); scene.add(apt);
  apt.userData.apply({ ...s0, chair: 'tipped', chairPos: S11_CHAIR.clone() });
  rep.chair = fallenChair(apt, { pos: v3(P(params, 'chairAt', FALLEN_CHAIR.pos.toArray())), psi: P(params, 'chairPsi', FALLEN_CHAIR.psi), push: FALLEN_CHAIR.push });
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest, gp = F.gp;
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const headDir = v3(P(params, 'headDir', [-1, 0, -0.5]));
  const hips = v3(P(params, 'hips', [-1.6, 0, 7.44]));
  if (tag === '') {
    // mid-fall: tipped back ~50 degrees, arms flung up, the right leg kicked up
    br.armR.rotation.set(-2.5, 0, -0.45); br.armL.rotation.set(-2.2, 0, 0.5);
    br.legR.rotation.set(-0.9, 0, 0); br.legL.rotation.set(-0.25, 0, 0);
    layBack(brody, { tilt: P(params, 'tilt', -1.3), headDir, hips: hips.clone().add(headDir.clone().normalize().multiplyScalar(-0.6)), y0: P(params, 'air', 0.7) });
  } else {
    br.legR.rotation.set(-0.1, 0, -P(params, 'splay', 0.32)); br.legL.rotation.set(0.05, 0, P(params, 'splay', 0.32));
    // flat on his back, winded, arms flat at his sides (nothing between his face and the lens)
    if (tag === 'back') { br.armR.rotation.set(0.05, 0, -0.42); br.armL.rotation.set(0.05, 0, 0.42); }
    layBack(brody, { tilt: -Math.PI / 2, headDir, hips, y0: 0.0 });
  }
  // his eyes up at its head (lerped toward the camera so the face reads); hands over the mouth in B13
  brody.updateMatrixWorld(true);
  const hc = br.head.getWorldPosition(V(0, 0, 0));
  const up = gp.head.clone().sub(hc).normalize(), toCam = camPos.clone().sub(hc).normalize();
  faceDir(brody, up.lerp(toCam, P(params, 'toCam', tag === '' ? 0.6 : 0.85)).normalize());
  if (tag === 'end') {
    brodyHandsOverMouth(brody, 1);
    // keep the eyes on it after the hands' head nudge
    brody.updateMatrixWorld(true);
  }
  // checks: no contact with it or the tipped chair
  const gAll = meshObbs(guest);
  const g1 = minGap(meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'), gAll);
  const g2 = minGap(meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'), meshObbs(apt.userData.chair));
  rep.gaps = { it: +g1.gap.toFixed(3), itPair: g1.pair, chair: +g2.gap.toFixed(3) };
  { const cb = new THREE.Box3().setFromObject(apt.userData.chair), bb = new THREE.Box3().setFromObject(brody);
    rep.chairBox = [cb.min.toArray().map((x) => +x.toFixed(2)), cb.max.toArray().map((x) => +x.toFixed(2))];
    rep.brodyBox = [bb.min.toArray().map((x) => +x.toFixed(2)), bb.max.toArray().map((x) => +x.toFixed(2))]; }
  rep.hidden = hideInside(apt, ...UPPER_CABINETS);
  // the couch-side plant stands where the lens is (an off-camera cheat: it is behind the camera)
  rep.hiddenPlant = hideInside(apt, V(-8.4, -0.1, 8.4), V(-6.8, 3.2, 10.1));
  const light = lightState(renderer, scene, apt, 'day', { k: 0.35, at: v3(P(params, 'keyAt', [-6.6, 3.5, 4.0])), intensity: P(params, 'key', 80), hemi: P(params, 'hemi', 0.55),
    from: v3(P(params, 'from', [-11.3, 6.4, 6.8])), angle: P(params, 'angle', 0.75), penumbra: 0.8 });
  light.finish();
  const bh = br.head.getWorldPosition(V(0, 0, 0));
  rep.px = pixels(camera, W, H, { brodyHead: bh, peep: gp.peephole, head: gp.head, top: gp.top, tipL: gp.tipL, chair: apt.userData.chair.getWorldPosition(V(0, 0, 0)), hips: br.body.getWorldPosition(V(0, 0, 0)) });
  { const fn = V(0, 0, 1).transformDirection(br.head.matrixWorld); rep.faceToCamDeg = +THREE.MathUtils.radToDeg(fn.angleTo(camPos.clone().sub(bh).normalize())).toFixed(0); }
  rep.layout = layoutFlags(rep.px, ['brodyHead', 'peep', 'head']);
  rep.doorway = doorwayCheck(guest, apt, DOORS.milo, { ignore: ['chair'] }).ok;
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: bh, aperture: P(params, 'ap', 0.0003), exposure: P(params, 'exposure', 0.95),
    bloom: { strength: 0.25, radius: 0.5, threshold: 0.92 }, post: { grain: 0.05, vignette: 0.45 } });
}
