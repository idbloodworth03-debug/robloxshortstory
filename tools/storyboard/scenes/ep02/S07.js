// S07 (B08 0:14.02-0:15.80, 1.78 s, no voice; B12 0:21.12-0:22.90, 1.78 s): THE BACK WALL'S POINT OF VIEW, out through
// the gap between the coats at Brody in the doorway. Wide lens with a slight fisheye (a barrel pass on the baked frame),
// locked off (the knocks shake it in the edit, not here). One setup, two beats.
// Story: B08 (TEST) a breath of silence, then the back wall knocks right behind the camera: KNOCK (+0.12) ... KNOCK
// (+0.62) ...... KNOCK (+1.57, late). The coats jolt away from the lens on each knock and the hangers rattle; Brody,
// silhouetted in the doorway against Milo's beam, doesn't move: frozen mid-lean, both hands still cupped round his
// mouth (S06's B07 pose, same spot). B12 (ESCALATION) "Brody. It's me. Come closer." (Milo's voice, from behind the
// wall): the same point of view; Brody, back at the coats after S08's thumbs-up, tilts his head at his name and leans
// in, closer to the lens.
// Approved composition: the lens sits at the peephole on the back wall (5.6, 4.75, -8.6), at its height, looking out
// -x and tilted ~24 deg down (screen LEFT = +z = the knob side and the living room; screen RIGHT = -z = the front-door
// side), 100 degrees
// vertical (about 68 across the 9:16 frame) plus a barrel pass (k 0.18) for the slight fisheye. The coats hang right at
// the lens, huge, dark and soft: Brody's orange puffer on frame LEFT, Milo's charcoal parka on frame RIGHT (both nudged
// 0.1 apart on the rod to open the gap), framing a tall gap; through it, the doorway and Brody (head HIGH in the frame:
// y ~480-650 in B08, ~560-830 in B12, clear of the KNOCK captions at x 200-800, y 760-940) and, behind him at his left,
// Milo kneeling in the dark with the phone's LED burning into the lens. Nothing important below y 1450.
// B08 = S07.png (t 0.20, 80 ms after the first knock): the coats mid-jolt, swung out away from the lens; Brody frozen
//   in S06's yell, cheated 0.6 toward the middle of the doorway and turned nearly square on to the lens (S06: yaw 0.4,
//   here 0.3), his cupped hands at his chin so his eyes and grin read over them; a dim figure against the glare (a
//   faint cold kick, bodyK, from the gap fills his t-shirt and arms to match the face key).
// B12 = S07-b12.png (t 1.2): Brody back at the coats, body 3/4 (his shoulders clear the open leaf and the knob-side
//   trim), head turned to the lens and tilted, leaning in (2.9 m from the lens vs 3.9 in B08), his grin lit by the
//   beam's bounce off the closet; Milo standing behind his right shoulder (S08's spot), a dark head in the hallway.
// LIGHT: the key is Milo's cold #f4f7ff phone flashlight. B08: aimed at the lens: its LED (hot core + a wide soft halo
//   in the haze, the only bloom) glares beside Brody's hip and cuts him into a silhouette; it grazes the coats' inner
//   edges; a narrow cold kick off the lit closet catches only his eyes and grin (his hands stay dark). B12: aimed at
//   Brody's back (rim on his shoulder), a soft cold bounce from the gap on his face. Ceiling lights OFF. Fog 0.012.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// MILO (background, backlit by nothing: a dark shape behind his own LED): a young adult man as a blocky toy figure of
//   average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes,
//   thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie, hood down, no print. Black joggers,
//   white socks, no shoes.
// params: { beat: 'B08'|'B12', tag: ''|'b12', t (local s), barrel (k), report, debug } (+ tuning knobs, defaults locked)
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, nightFill, beamMotes, swingCoat, reachTo, barrel } from '../../lib/ep02-open.js';
import { aimLimb, handPos, limbPoint, kneel, report, debugCamera, glowSprite } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';

const P = CLOSET.peephole;
const CAM = new THREE.Vector3(5.6, 4.75, -8.6), LOOK = new THREE.Vector3(0.0, 2.4, -8.3); // tilted ~24 deg down: Brody's face sits high (y ~480-650), clear of the KNOCK captions (x 200-800, y 760-940)
const FOV = 100; // vertical (about 68 degrees across the 9:16 frame): the wide lens
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "The back wall's POV through the coats at Brody in the doorway (locked off, slight fisheye)" };
const KNOCKS = [0.12, 0.62, 1.57];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arr = (a, d) => (a ? V(...a) : d);

export default async function ({ W, H, params, renderer }) {
  const b12 = params.tag === 'b12' || params.beat === 'B12';
  const beat = b12 ? 'B12' : 'B08';
  const t = params.t ?? (b12 ? 1.2 : 0.2);
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: params.fog ?? 0.012, hemi: params.hemi ?? (b12 ? 0.2 : 0.1), env: params.envI ?? (b12 ? 0.18 : 0.08) });
  const apt = buildSet(scene, beat, { ceilingLights: false });
  const ud = apt.userData, coats = ud.coats;

  // ---------------------------------------------------------------- Brody
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  setFace(brody, FACE_VARIANTS.brody);
  { const fm = br.head.getObjectByName('FACE').material; fm.clearcoat = 0.15; fm.roughness = 0.75; } // a matte print: no glint across the grin
  let yaw;
  if (!b12) { // S06 B07's yell, frozen: same spot, same pose (by the knob jamb, up on his toes, leaning in, hands cupped)
    yaw = params.byaw ?? 0.3; // nearly square on to the lens (S06 had 0.4: he yelled at the closet's hinge-side half)
    brody.rotation.y = Math.PI / 2 + yaw;
    brody.position.set(params.bx ?? 1.15, 0.1, params.bz ?? -7.9); // S06's spot, cheated 0.6 toward the middle of the doorway
    pose(brody, { body: [0.13, 0, 0], head: [-0.12, 0, 0], legL: [0.02, 0, 0.02], legR: [0.02, 0, -0.02] });
  } else { // back at the coats: leaning in toward the lens, head tilted at his name
    yaw = params.byaw ?? 0.55; // body 3/4 (his shoulders clear the open leaf and the knob-side trim), head turned to the lens
    brody.rotation.y = Math.PI / 2 + yaw;
    brody.position.set(params.bx ?? 1.3, 0, params.bz ?? -8.0);
    pose(brody, { body: [params.lean ?? 0.34, 0, 0], head: [params.hx ?? -0.08, params.hy ?? -0.5, params.hz ?? 0.34], legL: [0.04, 0, 0.03], legR: [-0.06, 0, -0.03] });
  }
  scene.updateMatrixWorld(true);
  const fwd = V(Math.cos(yaw), 0, -Math.sin(yaw)), right = V(Math.sin(yaw), 0, Math.cos(yaw));
  const head = br.head.getWorldPosition(new THREE.Vector3());
  if (!b12) { // the cupped hands exactly as S06 (B07)
    const mouth = head.clone().add(V(0, -0.28, 0)).addScaledVector(fwd, 0.62);
    const cupR = mouth.clone().addScaledVector(fwd, 0.55).addScaledVector(right, 0.8).add(V(0, params.cupY ?? -0.45, 0));
    const cupL = mouth.clone().addScaledVector(fwd, 0.55).addScaledVector(right, -0.8).add(V(0, params.cupY ?? -0.45, 0));
    aimLimb(br.armR, cupR, -0.5); aimLimb(br.armL, cupL, 0.5);
  } else { // arms hanging, a little back (he leans in from the hips, hands off the coats)
    const shL = limbPoint(br.armL, 0, 0, 0), shR = limbPoint(br.armR, 0, 0, 0);
    aimLimb(br.armL, shL.clone().addScaledVector(fwd, -0.35).addScaledVector(right, -0.25).add(V(0, -2, 0)), 0.1);
    aimLimb(br.armR, shR.clone().addScaledVector(fwd, -0.35).addScaledVector(right, 0.25).add(V(0, -2, 0)), -0.1);
  }
  scene.updateMatrixWorld(true);

  // ---------------------------------------------------------------- Milo, behind Brody in the dark hallway
  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  setFace(milo, b12 ? FACE_VARIANTS.miloDeadpan || FACE_VARIANTS.milo : FACE_VARIANTS.miloScared);
  let phonePos;
  if (!b12) { // kneeling where S06 (B07) had him, his phone held out at chest height, its LED on the peephole
    kneel(milo, { lean: -0.05 });
    milo.rotation.y = Math.PI / 2 + (params.myaw ?? 0.05);
    milo.position.x = params.mx ?? -1.3; milo.position.z = params.mz ?? -10.3;
    scene.updateMatrixWorld(true);
    reachTo(milo, mr.armR, arr(params.phone, V(0.0, 1.95, -9.95)), { twist: 0.2 });
    aimLimb(mr.armL, limbPoint(mr.armL, 0, 0, 0).add(V(0.3, -2, -0.2)), 0);
    scene.updateMatrixWorld(true);
    phonePos = handPos(mr.armR, -0.12);
  } else { // standing where S08 has him (-1.6, -6.4), the phone low in his right hand, its LED on Brody
    milo.rotation.y = Math.PI / 2 + (params.myaw ?? -0.15);
    milo.position.set(params.mx ?? -1.6, 0, params.mz ?? -6.4);
    pose(milo, { head: [0, -0.1, 0] });
    scene.updateMatrixWorld(true);
    const mf = V(Math.cos(-0.15), 0, Math.sin(0.15));
    aimLimb(mr.armR, limbPoint(mr.armR, 0, 0, 0).addScaledVector(mf, 0.9).add(V(0, -1.8, 0)), 0.2);
    aimLimb(mr.armL, limbPoint(mr.armL, 0, 0, 0).add(V(0, -2, 0)), 0);
    scene.updateMatrixWorld(true);
    phonePos = handPos(mr.armR, -0.12);
  }

  // ---------------------------------------------------------------- light
  const aim = b12 ? head.clone().add(V(0.8, -0.6, -0.4)) : P.clone();
  const phone = phoneAt(scene, phonePos, aim, { intensity: 1.4 });
  const fl = flashlightRig(scene, phone, { target: aim, intensity: params.flash ?? 30, angle: 0.36, penumbra: 0.8, spill: 0.25, cone: true, coneOpts: { radius: 0.45, strength: params.cone ?? 0.1, length: 2.0 } });
  // the LED's glare in the haze, straight down the beam into the lens: a soft halo that Brody (in front of it) cuts
  // into a silhouette
  const halo = glowSprite(scene, fl.ledPos.clone(), { size: params.halo ?? (b12 ? 0.1 : 9), color: 0xdfe8ff, strength: params.haloS ?? 0.22 });
  halo.visible = !b12;
  const core = glowSprite(scene, fl.ledPos.clone().add(V(0.12, 0, 0)), { size: params.core ?? 0.7, color: 0xf4f7ff, strength: 1.6 }); // the LED's hot core
  core.visible = !b12;
  // the beam's cold bounce off the coats and the white closet onto Brody's front (very faint: he reads as a silhouette)
  const bounce = new THREE.RectAreaLight(0xb8c8ee, params.bounce ?? (b12 ? 0.6 : 0), b12 ? 2.0 : 0.8, b12 ? 3.0 : 1.6);
  bounce.position.set(b12 ? 4.4 : 5.0, b12 ? 4.6 : 4.5, -8.6); bounce.lookAt(head); scene.add(bounce); // in the gap, in front of the coats
  // B08: a narrow cold kick off the lit closet on his eyes only (his hands, off its axis, stay in silhouette)
  const eyeK = new THREE.SpotLight(0xc4d2f2, params.eyes ?? (b12 ? 0 : 7), 12, params.eyeA ?? 0.2, 1.0, 1.2);
  eyeK.position.set(5.3, 4.9, -8.6); eyeK.target.position.copy(head).add(V(0, 0.02, 0)); scene.add(eyeK, eyeK.target);
  // B08: the same cold kick, fainter, on his cupped hands and t-shirt, so his body reads as a dim figure (not a black
  // board) under the lit face; a narrow cone from the gap, so the coats at the lens stay dark
  const bodyK = new THREE.SpotLight(0xc4d2f2, params.bodyK ?? (b12 ? 0 : 3.5), 12, params.bodyA ?? 0.3, 1.0, 1.2);
  bodyK.position.set(5.3, 4.6, -8.6); bodyK.target.position.copy(br.torso.getWorldPosition(new THREE.Vector3())).add(V(0, 0.35, 0)); scene.add(bodyK, bodyK.target);
  nightFill(scene, { fillPos: V(-2.5, 6.4, -5.0), fillAt: head, fill: params.fill ?? 0.25, rimPos: V(-1.6, 8.4, -11.4), rimAt: head, rim: params.rim ?? 14 });
  finishSet(scene, env);
  for (const c of [coats.milo, coats.brody, coats.brown]) c.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) { if (m.roughness !== undefined) m.roughness = Math.max(m.roughness, 0.8); if (m.clearcoat) m.clearcoat = 0; } });
  if (params.nocoats) for (const c of [coats.milo, coats.brody, coats.brown]) c.visible = false;

  // ---------------------------------------------------------------- the coats at the lens: they jolt on each knock
  const jolt = (tt) => { // out (away from the lens), per knock: a hard kick and a damped swing back
    let a = 0;
    for (const k of KNOCKS) { const d = tt - k; if (d >= 0) a += (params.jolt ?? 0.18) * Math.exp(-d * 5.5) * Math.sin(Math.min(d * 26, Math.PI / 2) + d * 9); }
    return a;
  };
  function swing(tt) {
    const j = b12 ? 0 : jolt(tt);
    swingCoat(coats.brody, { out: j * 1.0, slide: params.ps ?? 0.1 });
    swingCoat(coats.milo, { out: j * 0.85, slide: params.pk ?? -0.1 });
    swingCoat(coats.brown, { out: j * 0.6 });
  }

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 120);
  camera.position.copy(arr(params.cam, CAM)); camera.lookAt(arr(params.look, LOOK)); camera.updateMatrixWorld(true);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), aim, { n: 90, box: [[0.2, 4.4], [2.4, 6.0], [-9.8, -7.4]], angle: 0.4, size: [0.006, 0.016], opacity: 0.5 });
  function setState(tt) {
    swing(tt);
    fl.update();
    mupd((b12 ? 21.12 : 14.02) + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  let live = null;
  setState(t);
  report(params, camera, W, H, { head, shL: limbPoint(br.armL, 0, 0, 0), shR: limbPoint(br.armR, 0, 0, 0), handL: handPos(br.armL, 0), handR: handPos(br.armR, 0), led: fl.ledPos, milo: mr.head.getWorldPosition(new THREE.Vector3()), puffer: limbPoint(coats.brody, 0, -1.5, 0), parka: limbPoint(coats.milo, 0, -1.5, 0), brown: limbPoint(coats.brown, 0, -2, 0) });
  const dbg = debugCamera(scene, params, W, H, head, camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(head), aperture: params.ap ?? 0.0012, maxblur: 0.012 }, bloom: { strength: 0.6, radius: 0.55, threshold: 0.9 } });
  barrel(live, params.barrel ?? 0.18);
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.6 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, setState, b12 ? 1 : 3); },
  };
}
