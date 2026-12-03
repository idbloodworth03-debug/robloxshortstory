// S02 (B02 0:01.47-0:03.10, 1.63 s): CLOSE-UP on Milo's face and shoulders at the open closet, static (a reaction shot).
// Story: B02 "And it says it's my turn." (V.O.) Cut on the late third knock: Milo, kneeling in the hallway square on to
// the open coat closet, flinches (shoulders jump, the beam jerks) and freezes rigid, the beam trembling in his hand.
// Approved composition: the closet's point of view, square on, looking back out at Milo (-x: +z = screen LEFT, so his
// RIGHT hand, at +z, is screen left as it should be facing the lens), on a long lens. His face sits in the upper middle
// of the frame (head centre ~y 830, chin ~y 1115); his shoulders run off both sides; his RIGHT arm comes down-forward to
// the phone held low in front of him (below frame), its LED aimed past the lens at the peephole. Behind him: the dark
// hallway's left wall in cold night fill. Nothing important below y 1450 (the B02 top label and the corner tally sit up top and
// cover nothing: the face is below y 500).
// START = the only still (S02.png, t = 0): the flinch on the third knock, frozen: FACE scared (wide eyes, small 'o'),
// head pulled back a touch, his free LEFT hand half up at chest height; the phone tilted off the peephole by the jerk.
// The rest of the take is the freeze with a fine tremble in the beam (params.t renders it; 3-sample motion blur).
// LIGHT: Milo lit from BELOW by his own flashlight: the phone's screen glow and the LED's side spill on his chin and
// under his brows (cold #bcd0ff), plus the beam's soft bounce back off the white closet behind the lens (cold, low, on
// his face front); a cold rim from the front-door end on his hair and shoulder (B6). The beam itself goes over the
// lens into the closet (Milo aims it at the peephole). Ceiling lights OFF. Fog 0.008 (close-up, not an ECU).
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with
//   a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth (here the 'scared'
//   variant: eyes wider, brows higher, small 'o' mouth). Oversized plain charcoal-gray hoodie with the hood down and no
//   print. Black joggers, white socks, no shoes.
// params: { t (local s, default 0), tremble (0..1, default 1), exp }
import * as THREE from 'three';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, flashlightRig, screenGlowRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, aimPhone, nightFill, beamMotes } from '../../lib/ep02-open.js';
import { aimLimb, handPos, kneel, report, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake, wobble, envelope } from '../../lib/anim-g4.js';

const DUR = 1.63;
const P = CLOSET.peephole;
const MILO = new THREE.Vector3(-0.75, 0, -8.7); // kneeling square on to the closet, about where S01's beam comes from
// B5 cheat ("hide a wall"): a long lens from behind the closet's back wall, its near plane cutting away the closet (the
// back wall, the coats, the rod) so only the hallway in front of the threshold is seen; the long lens keeps his
// rigid toy arm from ballooning toward the lens.
const CAM = new THREE.Vector3(7.4, 3.36, -8.46), LOOK = new THREE.Vector3(-0.88, 2.93, -8.69);
const FOV = 27, NEAR = 3.9;
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'CU: Milo at the open closet, lit from below by his phone flashlight (static)' };

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0;
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0.008, hemi: 0.22, env: 0.2 });
  buildSet(scene, 'B02', { ceilingLights: false });

  // ---------------------------------------------------------------- Milo
  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  kneel(milo, { lean: 0.05 }); // the flinch: rocked back on his heels a touch
  milo.position.x = MILO.x; milo.position.z = MILO.z;
  const yaw = params.myaw ?? 0.06; // facing +x (the closet), a hair toward the lens side
  milo.rotation.y = Math.PI / 2 + yaw;
  mr.head.rotation.set(-0.06, 0.04, 0.03); // head pulled back, chin up a hair
  setFace(milo, FACE_VARIANTS.miloScared);
  // the printed face under an underlight: a matte print (no clearcoat sheen across the eyes)
  const fm = mr.head.getObjectByName('FACE').material; fm.clearcoat = 0.15; fm.roughness = 0.75;
  scene.updateMatrixWorld(true);
  const fwd = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), right = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); // his front, his right (+z)
  const base = MILO.clone();
  // RIGHT hand: the phone low under his chin, a little to his right, aimed past the lens at the peephole
  const grip = base.clone().addScaledVector(fwd, params.fx ?? 1.35).addScaledVector(right, params.side ?? 0.55).setY(params.py ?? 1.45);
  aimLimb(mr.armR, grip, 0.25);
  // LEFT hand: dropped to his thigh, fingers splayed in the jump (block hand), clear of his face
  aimLimb(mr.armL, base.clone().addScaledVector(fwd, 0.95).addScaledVector(right, -1.35).setY(0.95), -0.2);
  scene.updateMatrixWorld(true);
  const head = mr.head.getWorldPosition(new THREE.Vector3());
  const phonePos = handPos(mr.armR, -0.12);
  const jerk = new THREE.Vector3(0, -0.35, 0.25); // the beam jerked off the peephole on the flinch (down and to his right)
  const aim = P.clone().add(jerk);
  const phone = phoneAt(scene, phonePos, aim, { intensity: 1.3 });
  const fl = flashlightRig(scene, phone, { target: aim, intensity: 16, angle: 0.3, penumbra: 0.85, spill: 0.2, cone: false });
  // LIT FROM BELOW: the screen glow (it faces him) and the LED's side spill come up under his chin and brows
  const sg = screenGlowRig(scene, phone, { face: head.clone().add(new THREE.Vector3(0, 0.15, 0)), faceKey: params.under ?? 80, angle: 0.45, rect: 3, point: 1.2, screen: 1.4 });

  // ---------------------------------------------------------------- the beam's bounce + night fill + rim
  // the white closet behind the lens throws a little of the beam back out at him (low, cold, soft)
  const bounce = new THREE.RectAreaLight(0xc8d4f0, params.bounce ?? 0.6, 2.4, 1.6);
  bounce.position.set(3.3, 1.4, -8.6); bounce.lookAt(head); scene.add(bounce);
  nightFill(scene, { fillPos: new THREE.Vector3(2.5, 6.0, -4.0), fillAt: head, fill: params.fill ?? 0.2, rim: 0 });
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 16, 10, 0.35, 0.9, 1.5);
  rim.position.set(-2.6, 6.6, -11.6); rim.target.position.copy(head).add(new THREE.Vector3(0, 0.3, 0)); scene.add(rim, rim.target);
  finishSet(scene, env);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, NEAR, 80);
  camera.position.copy(CAM); camera.lookAt(LOOK); camera.updateMatrixWorld(true);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), aim, { n: 80, box: [[phonePos.x + 0.4, 3.4], [2.3, 4.2], [-9.1, -8.1]], angle: 0.3, size: [0.005, 0.012], opacity: 0.5 });

  const tr = params.tremble ?? 1;
  function setState(tt) {
    // the jerk on the knock (t = 0) settles a little, then the fine tremble of a frozen hand (~7 Hz)
    const j = 0.55 + 0.45 * envelope(tt, 0, 0.18);
    const shake = new THREE.Vector3(0, wobble(tt, 3, 44) * 0.06 * tr, wobble(tt, 7, 47) * 0.06 * tr);
    aimPhone(phone, phonePos, P.clone().addScaledVector(jerk, j).add(shake));
    fl.update(P.clone().addScaledVector(jerk, j).add(shake));
    sg.update();
    mupd(1.47 + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  let live = null;
  setState(t);
  report(params, camera, W, H, { head, chin: head.clone().setY(head.y - 0.6), phone: phonePos, led: fl.ledPos, peephole: P });
  const dbg = debugCamera(scene, params, W, H, head, camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(head), aperture: 0.0009, maxblur: 0.01 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.9 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, setState, 3); },
  };
}
