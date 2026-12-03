// S05 (B06 0:10.03-0:12.39, 2.36 s): MEDIUM from the hallway at an angle on Brody frisking the coats, static. Comedy.
// Story: B06 "My roommate's frisking coats for his driver." (V.O.) Brody, barefoot, frisks the coats one by one like a
// bouncer: arms out, patting each one down, peeking into pockets, even the old brown one. The name tag
// 'BRODY - SURVIVAL SKILLS: -1' is a 2D overlay (not in the 3D); the dark hallway wall above-left of him is free for it.
// Composition: the lens looks across the hallway, nearly square on to the open closet, from just behind the hallway's
// LEFT wall (x -9; NEAR clips the wall) at about chest height, a little toward the living room (we look +x and a little
// -z: screen RIGHT = +z, the knob side / living room; screen LEFT = -z, the front-door side, where the open slatted leaf
// stands at the frame's left edge). Through the opening: the shelf, the rod, Milo's charcoal parka (hinge side, left),
// the old brown coat on its back-wall hook behind it, Brody's bright orange puffer (knob side, right). Brody stands in
// the doorway's knob half, side-on to us and turned three-quarters to the coats (we see his LEFT side), head in the
// upper middle (y ~800-900); nothing important below y 1450 (his shorts and legs); hands above y ~1130.
// START (S05.png, t 0.25): his own puffer first: he has yanked it out on its hanger (it hangs swung out toward the
//   hallway, slid along the rod to the gap) and pats it down with BOTH block palms (right on its chest, left low on its
//   belly so his near arm clears his face), grinning back over his shoulder at Milo (the bouncer's "you're clear").
// END (S05-end.png, t 2.2): on to the old brown coat: the puffer hangs home, Milo's parka is shoved aside on its hanger
//   (hem swung toward the puffer), which uncovers the old brown coat on its back-wall hook (Milo's beam follows: the
//   brown wool is lit), and his RIGHT hand (orange wristband) is in its knob-side pocket while his left shoves the
//   parka's hem; he leans in after it, side-on, peeking (his near arm hides his mouth; the action is the hand).
// B5 cheats: the lens sits 5.4 behind the hallway's left wall (wild wall, clipped by NEAR) to get a medium on a 9:16
// frame. The coats swing / slide on their hangers (hooks stay put).
// LIGHT: Milo's cold #f4f7ff phone flashlight from the hinge end of the hallway (Milo kneels there, off frame left),
// aimed at the coat Brody is frisking (start: the puffer; end: the brown coat's pocket); its cold bounce off the
// white closet back onto Brody; faint cold night fill from the living room, a cold rim from the front-door end.
// Ceiling lights OFF. Fog 0.012. DoF on his head.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// PROPS: Milo's charcoal parka (hinge side), Brody's bright orange puffer (knob side), the old brown wool coat on the
//   back-wall hook behind the parka (CLOSET.coats).
// params: { tag: ''|'end', t (local s) } (+ tuning knobs, defaults locked)
import * as THREE from 'three';
import { makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, nightFill, beamMotes, swingCoat, poolEnv, litBrass, reachTo } from '../../lib/ep02-open.js';
import { aimLimb, handPos, limbPoint, report, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';

const CAM = new THREE.Vector3(-9.0, 5.6, -6.6), LOOK = new THREE.Vector3(3.0, 4.3, -8.1);
const FOV = 40, NEAR = 6.5; // the lens stands behind the hallway's left wall (x -3.6..-3.95); NEAR clips the wall away
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'Medium across the hallway, near square on: Brody frisking the coats (static)' };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arr = (a, d) => (a ? V(...a) : d);
const P = (p, k, d) => (p[k] ?? d);

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end';
  const t = params.t ?? (end ? 2.2 : 0.25);
  const late = t > 1.2;
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0.012, hemi: 0.24, env: 0.2 });
  const apt = buildSet(scene, 'B06', { ceilingLights: false });
  const ud = apt.userData, coats = ud.coats;

  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  setFace(brody, FACE_VARIANTS.brody);
  let yaw, tgtL, tgtR, aim;
  if (!late) {
    // his own puffer, yanked out on its hanger into the doorway; both palms on it; a grin back over his shoulder
    swingCoat(coats.brody, { out: P(params, 'out', 0.55), along: P(params, 'along', -0.1), slide: P(params, 'slide', -0.5) });
    yaw = P(params, 'byaw', 1.3);
    brody.rotation.y = Math.PI / 2 + yaw;
    brody.position.set(P(params, 'bx', 2.2), 0, P(params, 'bz', -6.9));
    pose(brody, { body: [P(params, 'lean', 0.1), 0, 0], head: [P(params, 'hx', -0.1), P(params, 'hy', 1.35), P(params, 'hz', 0.06)], legL: [0.04, 0, 0.03], legR: [-0.04, 0, -0.03] });
    scene.updateMatrixWorld(true);
    tgtL = limbPoint(coats.brody, P(params, 'lx', -0.2), P(params, 'ly', -2.9), P(params, 'lz', 0.5)); // the puffer's belly (his near arm, kept low so it clears his grin)
    tgtR = limbPoint(coats.brody, P(params, 'rx', 0.5), P(params, 'ry', -1.9), P(params, 'rz', 0.45)); // its chest
    if (params.solve) reachTo(brody, br.armL, tgtL, { twist: 0.3 });
    aimLimb(br.armL, tgtL, P(params, 'twL', 0.3));
    aim = limbPoint(coats.brody, 0, -1.8, 0.3);
  } else {
    // on to the old brown coat: the parka shoved along the rod toward the puffer, the brown coat's pocket
    swingCoat(coats.brody, { out: P(params, 'out', 0.0), along: P(params, 'along', 0.08), slide: P(params, 'slide', 0.1) });
    swingCoat(coats.milo, { along: P(params, 'palong', 0.5), out: P(params, 'pout', 0.1), slide: P(params, 'pslide', 0.2) });
    yaw = P(params, 'byaw', 1.45);
    brody.rotation.y = Math.PI / 2 + yaw;
    brody.position.set(P(params, 'bx', 3.2), 0, P(params, 'bz', -7.9));
    pose(brody, { body: [P(params, 'lean', 0.05), 0, 0], head: [P(params, 'hx', 0.25), P(params, 'hy', 0.3), P(params, 'hz', 0.0)], legL: [0.04, 0, 0.03], legR: [-0.06, 0, -0.03] });
    scene.updateMatrixWorld(true);
    tgtR = limbPoint(coats.brown, P(params, 'rx', 0.3), P(params, 'ry', -2.75), P(params, 'rz', 0.2)); // the brown coat's pocket
    tgtL = params.tgtLw ? V(...params.tgtLw) : limbPoint(coats.milo, P(params, 'lx', 0.6), P(params, 'ly', -3.2), P(params, 'lz', 0.45)); // low, shoving the parka's hem aside
    if (params.solve) reachTo(brody, br.armR, tgtR, { twist: -0.3 });
    aimLimb(br.armL, tgtL, P(params, 'twL', 0.3));
    aim = limbPoint(coats.brown, 0, -2.4, 0.2);
  }
  aimLimb(br.armR, tgtR, P(params, 'twR', -0.3));
  scene.updateMatrixWorld(true);
  const head = br.head.getWorldPosition(new THREE.Vector3());

  // ---------------------------------------------------------------- light: Milo's flashlight from behind the lens
  const phonePos = arr(params.phone, V(-1.5, 3.4, -9.6)); // Milo, kneeling at the hinge end of the hallway, off frame left
  const phone = phoneAt(scene, phonePos, aim, { intensity: 1.2 });
  const fl = flashlightRig(scene, phone, { target: aim, intensity: P(params, 'flash', late ? 40 : 28), angle: 0.4, penumbra: 0.85, spill: 0.3, cone: true, coneOpts: { radius: 0.45, strength: 0.05, length: 1.4 } });
  phone.visible = false; // in Milo's hand, off frame
  nightFill(scene, { fillPos: V(-1.0, 6.5, -2.0), fillAt: head, fill: P(params, 'fill', 1.4), rimPos: V(-1.2, 8.4, -12.6), rimAt: head, rim: P(params, 'rim', 12) });
  const bounce = new THREE.RectAreaLight(0xb8c8ee, P(params, 'bounce', 2.5), 1.6, 2.6); bounce.position.set(4.3, 4.8, -8.4); bounce.lookAt(head); scene.add(bounce);
  finishSet(scene, env);
  litBrass(ud.peephole, poolEnv(renderer, { dir: [-1, -0.15, 0] }), 1.0);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, params.near ?? NEAR, 150);
  camera.position.copy(arr(params.cam, CAM)); camera.lookAt(arr(params.look, LOOK)); camera.updateMatrixWorld(true);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), aim, { n: 80, box: [[-1.0, 4.6], [2.6, 5.6], [-10.0, -5.0]], angle: 0.45, size: [0.006, 0.016], opacity: 0.55 });
  function setState(tt) {
    fl.update();
    mupd(10.03 + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  let live = null;
  setState(t);
  report(params, camera, W, H, { head, shL: limbPoint(br.armL, 0, 0, 0), shR: limbPoint(br.armR, 0, 0, 0), handL: handPos(br.armL), handR: handPos(br.armR), tgtL, tgtR, knobTrim: V(3.41, 4.5, -7.1), hingeTrim: V(3.41, 4.5, -10.1), feet: brody.position.clone(), brownPocket: limbPoint(coats.brown, 0.3, -2.75, 0.2), brownHem: limbPoint(coats.brown, 0, -3.9, 0.2), gapL: V(handPos(br.armL).distanceTo(tgtL), 0, 0), gapR: V(handPos(br.armR).distanceTo(tgtR), 0, 0) });
  const dbg = debugCamera(scene, params, W, H, head, camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(head), aperture: 0.0008, maxblur: 0.008 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, setState, 1); },
  };
}
