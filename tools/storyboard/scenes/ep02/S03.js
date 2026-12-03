// S03 (B03 0:03.10-0:05.36, 2.26 s): MEDIUM from behind Milo's right shoulder, in the hallway facing the closet (+x);
// static on the door's swing, then a slow push-in (~10%) toward the back wall once the door is open.
// Story: B03 "Just coats. And a peephole that wasn't there." Opens on Part 1's freeze, glint and all: the brass glint
// high between the slats blinks shut (Part 1's 3-frame dip) and never comes back; the latch gives; Brody (orange
// wristband on the knob) flings the slatted door wide with a big ta-da arm; Milo, kneeling behind, lowers his reaching
// hand, then leans in after his beam, which sweeps the three coats and settles on the small brass peephole in its ring
// of cracked plaster on the back wall.
// Approved composition: Milo kneels in the left foreground, back to us (his black hair, charcoal hoodie shoulder);
// the white slatted closet fills the middle of the frame square on (looking +x: +z = screen right, so the knob edge is
// screen right and the hinge edge screen left; the door swings out toward the front door, frame left).
// START (S03.png, t = 0): the closet SHUT, Part 1's black void behind the slats; the brass glint high between two
//   slats above Brody's beanie; Brody (barefoot) from behind at Part 1's spot, his RIGHT hand with the bright orange
//   wristband on the small brass knob, wrist half-turned; Milo frozen mid-reach (left arm up toward Brody's back, an
//   arm's length short), his phone low in his right hand, its beam on the slats by Brody's hand.
// END (S03-end.png, t = 2.26): the door swung wide (OPEN_WIDE, 103 deg) out toward frame left; inside: the rod, Milo's
//   charcoal parka (left), Brody's bright orange puffer (right), and at the back, on a wall hook behind the parka, an
//   old brown wool coat that isn't theirs (its shoulders above the parka, its long hem below). Milo leans in, phone
//   arm out, the beam settled on the brass peephole between the parka and the puffer (it reads gold on a phone). Brody
//   has flung the door wide (ta-da, mid-shot) and stepped back out of frame right, so nothing of him crosses the
//   opening or the beam. The torn rule-eight strip lies front-up on the boards by the closet's knob edge (it sits low,
//   ~y 1565: the threshold floor and the back-wall peephole cannot both clear y 1450 in this medium). ~10% pushed in,
//   tilted a few degrees down.
// LIGHT: ONE key, Milo's phone flashlight (cold #f4f7ff spot from the LED on the phone's back, 2048 px shadows),
//   faint cold night fill from the living room, a cold rim from the front-door end. Ceiling lights OFF, the front-door
//   strip OFF. Fog 0.012.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with
//   a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts.
// params: { tag: ''|'end', t (local s; default 0 / 2.26 for 'end'), glint (0..1 override) }
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, OPEN_WIDE, STRIP_CLOSET, flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, aimPhone, nightFill, beamMotes, reachTo, poolEnv, litBrass } from '../../lib/ep02-open.js';
import { aimLimb, handPos, kneel, report, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake, glint, splitWrist, EASE, remap, clamp01 } from '../../lib/anim-g4.js';

const DUR = 2.26;
const P = CLOSET.peephole;
// The hallway is only 7.2 wide, so the camera sits 2.4 behind the hallway's LEFT wall (x -3.6) with its near plane
// past the wall (B5 cheat: "hide a wall"; nothing behind the camera is ever seen).
const CAM_S = new THREE.Vector3(-6.0, 4.3, -8.85), LOOK_S = new THREE.Vector3(4.0, 3.55, -8.6);
const CAM_E = new THREE.Vector3(-5.05, 3.95, -8.35), LOOK_E = new THREE.Vector3(5.0, 2.45, -8.45);
const FOV = 54, NEAR = 2.55;
export const CAMERA = { pos: [CAM_S.x, CAM_S.y, CAM_S.z], target: [LOOK_S.x, LOOK_S.y, LOOK_S.z], fov: FOV, label: 'Medium OTS behind Milo (camera behind the hidden left wall): shut closet + glint -> door wide, beam on the peephole (push-in 10%)' };

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end';
  const t = params.t ?? (end ? DUR : 0);
  const open = t > 0.5; // the stills: shut at the start, wide open at the end
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0.012, hemi: 0.24, env: 0.2 });
  const apt = buildSet(scene, 'B03', { ceilingLights: true, interior: open ? 'real' : 'dark' });
  const ud = apt.userData;
  ud.hinge.rotation.y = open ? OPEN_WIDE : 0;
  // Part 1 S20's storyboard cheat, kept for continuity: a slightly bigger knob whose brass reads under direct light
  ud.knob.material = new THREE.MeshPhysicalMaterial({ color: 0xc29a45, metalness: 0.55, roughness: 0.38, clearcoat: 0.4 });
  ud.knob.scale.setScalar(1.8);
  scene.updateMatrixWorld(true);
  const kp = ud.knob.getWorldPosition(new THREE.Vector3());

  // ---------------------------------------------------------------- Brody
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  const wrist = splitWrist(br.armR, -0.6);
  if (!open) {
    // Part 1's freeze, re-angled: Brody stands just past the closet's knob edge (body off frame right, the cut cheats
    // him ~2 units toward the living room so he never blocks the slats), facing down the hallway, and his RIGHT arm
    // with the bright orange wristband comes in from frame right to the brass knob, wrist half-turned.
    brody.rotation.y = Math.PI + (params.byaw ?? 0.32);
    pose(brody, { armL: [0.05, 0, 0.12], head: [0.12, -0.35, 0.06], body: [0.06, 0, 0], legR: [-0.05, 0, 0], legL: [0.07, 0, 0] });
    brody.position.set(params.bx ?? 1.35, 0, params.bz ?? -5.85);
    reachTo(brody, br.armR, kp.clone().add(new THREE.Vector3(-0.2, params.gy ?? 0.3, params.gz ?? 0.22)), { twist: -0.35 }); // grips from above-right: the brass peeks out below-left of the hand
    wrist.rotation.set(0, -1.2, 0);
  } else {
    // he flung it wide with the ta-da arm (mid-shot) and has stepped back out of frame right, past the knob edge,
    // toward the living room: at the END the frame belongs to the closet, Milo and his beam. (Kept in the scene for
    // his shadow and continuity; standing turned toward Milo, grinning.)
    brody.visible = false; // out of frame (no limb may poke in)
    brody.position.set(params.bx ?? 1.2, 0, params.bz ?? -4.9);
    brody.rotation.y = params.bry ?? -2.2;
    pose(brody, { armL: [0.1, 0, 0.12], armR: [-0.1, 0, -0.15], legR: [-0.05, 0, -0.04], legL: [0.06, 0, 0.05], head: [-0.06, 0.25, 0.1] });
  }
  setFace(brody, FACE_VARIANTS.brody);

  // ---------------------------------------------------------------- Milo (kneeling, back to the lens)
  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  const mpos = new THREE.Vector3(params.mx ?? (open ? -0.9 : -1.4), 0, params.mz ?? (open ? -9.5 : -9.5));
  kneel(milo, { lean: open ? -0.32 : -0.12 });
  milo.position.x = mpos.x; milo.position.z = mpos.z;
  const myaw = open ? -0.04 : (params.myaw ?? -0.12); // at the start his torso is still twisted toward Brody (front-right)
  milo.rotation.y = Math.PI / 2 + myaw;
  setFace(milo, FACE_VARIANTS.miloScared);
  scene.updateMatrixWorld(true);
  const fwd = new THREE.Vector3(Math.cos(myaw), 0, -Math.sin(myaw)), side = new THREE.Vector3(Math.sin(myaw), 0, Math.cos(myaw)); // his front, his right
  let beamTarget, phonePos;
  if (!open) {
    // frozen mid-reach toward Brody's back (LEFT arm, Part 1), an arm's length short; the phone low in his RIGHT hand,
    // its beam on the slats by Brody's hand (Part 1's S20 light)
    aimLimb(mr.armL, new THREE.Vector3(params.rx ?? 1.1, params.ry ?? 5.5, params.rz ?? -8.0), 0); // up and out toward Brody's arm, short of it
    phonePos = mpos.clone().addScaledVector(fwd, 1.2).addScaledVector(side, 1.05).setY(1.95);
    aimLimb(mr.armR, phonePos.clone().addScaledVector(fwd, -0.05).add(new THREE.Vector3(0, 0.05, 0)), 0.3);
    beamTarget = new THREE.Vector3(3.45, 3.7, CLOSET.z + 0.35);
  } else {
    // leaning in after his beam: phone arm out toward the closet at shoulder height, the other hand lowered to his knee
    // aim the phone arm so the LED ends up square on to the coat gap (z ~ -8.62): only then does the beam reach the
    // peephole between the parka and the puffer instead of the parka's sleeve
    phonePos = mpos.clone().addScaledVector(fwd, 1.75).addScaledVector(side, 0.85).setY(params.py ?? 2.35);
    for (let i = 0; i < 12; i++) {
      aimLimb(mr.armR, phonePos.clone().addScaledVector(fwd, -0.12), 0.3);
      phonePos.z += 0.6 * ((params.pz ?? -8.62) - handPos(mr.armR, -0.15).z);
    }
    aimLimb(mr.armR, phonePos.clone().addScaledVector(fwd, -0.12), 0.3);
    aimLimb(mr.armL, mpos.clone().addScaledVector(fwd, 0.55).addScaledVector(side, -1.15).setY(1.3), 0);
    beamTarget = P.clone().add(new THREE.Vector3(0, 0.05, 0));
  }
  scene.updateMatrixWorld(true);
  const hp = handPos(mr.armR, -0.15);
  phonePos.copy(hp);
  const phone = phoneAt(scene, phonePos, beamTarget, { intensity: 1.2 });
  const fl = flashlightRig(scene, phone, { target: beamTarget, intensity: params.flash ?? (open ? 24 : 16), angle: open ? 0.26 : 0.34, penumbra: 0.85, spill: open ? 0.16 : 0.25,
    coneOpts: { radius: open ? 0.36 : 0.4, strength: 0.07, length: 1.3 } });
  // the screen's faint glow on his hand (the screen faces him, away from us)
  const scr = new THREE.PointLight(0x9fc4ff, 1.2, 1.6, 2); scr.position.copy(phonePos).add(new THREE.Vector3(-0.3, 0.1, 0)); scene.add(scr);

  // ---------------------------------------------------------------- night fill + rims
  nightFill(scene, { fillPos: new THREE.Vector3(-2.8, 6.6, -3.2), fillAt: new THREE.Vector3(2.5, 3.0, -9.0), fill: 1.8, rimPos: new THREE.Vector3(-1.5, 8.4, -12.8), rimAt: new THREE.Vector3(1.0, 4.0, -7.6), rim: 14 });
  // a cold rim on Milo's hair and shoulders from the front-door end (B6), so his back reads against the lit closet
  const mrim = new THREE.SpotLight(0x8aa8e8, 12, 10, 0.4, 0.9, 1.5);
  mrim.position.set(mpos.x + 1.0, 6.8, mpos.z - 3.2); mrim.target.position.set(mpos.x, 3.0, mpos.z); scene.add(mrim, mrim.target);
  if (open) { // the beam's bounce off the lit back wall and the white trim, back out onto Brody's front
    const bounce = new THREE.PointLight(0xb8c8ee, 5, 6, 1.6); bounce.position.set(3.2, 4.2, -7.6); scene.add(bounce);
  } else { // the beam's spill off the slats onto Brody's back / beanie (as Part 1's S20 handKick)
    const kick = new THREE.SpotLight(0xe8eeff, 9, 7, 0.34, 1.0, 1.6);
    kick.position.copy(kp).add(new THREE.Vector3(-3.0, 1.6, 0.6)); kick.target.position.copy(kp); scene.add(kick, kick.target);
  }

  // ---------------------------------------------------------------- Part 1's glint (start only; it blinks shut, never back)
  const gl = glint(scene, CLOSET.glintP1, { core: 0.07, halo: 0.55, strength: 7, haloStrength: 0.8, billboard: true });
  finishSet(scene, env);
  litBrass(ud.peephole, poolEnv(renderer, { dir: [-1, -0.15, 0] }), 1.0);

  const camera = new THREE.PerspectiveCamera(FOV, W / H, NEAR, 200);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), beamTarget, { n: 90, box: [[phonePos.x + 0.5, 5.6], [2.0, 5.4], [-9.4, -7.6]], angle: 0.3, size: [0.006, 0.016], opacity: 0.6 });
  function setState(tt) {
    const push = EASE.inOut(remap(tt, 0.9, DUR)); // the push-in starts once the door is open
    camera.position.copy(CAM_S).lerp(CAM_E, push);
    camera.lookAt(new THREE.Vector3().copy(LOOK_S).lerp(LOOK_E, push));
    camera.updateMatrixWorld(true);
    // the glint: on at the first frame, Part 1's 3-frame dip (f1-f3), then gone for good
    const f = Math.round(tt * 30);
    gl.set(params.glint ?? (f === 0 ? 1 : 0), camera);
    fl.update(beamTarget);
    mupd(3.1 + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(open ? new THREE.Vector3(2.6, 3.8, -8.4) : brody.position.clone().setY(4.6));
  }
  let live = null;
  setState(t);
  report(params, camera, W, H, { peephole: P, glint: CLOSET.glintP1, strip: new THREE.Vector3(STRIP_CLOSET.x, 0, STRIP_CLOSET.z), miloHead: mr.head.getWorldPosition(new THREE.Vector3()), brodyHead: br.head.getWorldPosition(new THREE.Vector3()), brodyHandR: handPos(br.armR), knob: kp, phone: phonePos });
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(1, 2, -8.5), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: 8, aperture: 0.0005, maxblur: 0.005 }, bloom: { strength: 0.5, radius: 0.5, threshold: 0.86 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.58 }, exposure: params.exp ?? 1.26,
    update() { live.frame(t, setState, 1); },
  };
}
