// S01 (0:00.0-0:01.45, reused 0:19.7-0:20.8): flash-forward hook. Extreme close-up on the front doorknob,
// locked-off with a very slow push-in. Brody's RIGHT hand (orange wristband) rests on the round brass knob,
// knob not yet turned. Only this one hand and forearm are in frame. The only light is the warm orange strip under
// the door, rim-lighting the hand and the brass from below; everything else is near-black (deep blue-black).
// params.t: 0 = start frame (knob untouched), 1 = end frame (knob a quarter turn, slight push-in).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, makeForearm, aimLimb, bake } from '../../lib/helpers-g1.js';
import { C, plastic, rbox } from '../../lib/materials.js';

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0;
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: 0.16, sky: 0x1d2d52, fog: 0.0 });
  const env = nightEnv(renderer, scene, { intensity: 0.22, warm: 1.6, cold: 0.7, warmDir: [0.1, -0.8, 0.5], coldDir: [-0.5, 0.8, 0.6], floor: 0x7a4418 });

  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const door = apt.userData.door;
  const knob = door.userData.knob;
  knob.scale.setScalar(1.3); // storyboard cheat: the brass reads better next to a block hand
  scene.updateMatrixWorld(true);
  const knobW = new THREE.Vector3(); knob.getWorldPosition(knobW); // ~ (1.45, 3.4, -13.46)

  // Brody's right forearm + hand (hand-only insert), built around the knob so the end frame can turn it as one.
  // The block hand grips the knob from the right, a block thumb hooks over the top; the forearm runs back and up
  // toward his right shoulder. Pale peach skin, bright orange wristband on the RIGHT wrist.
  const arm = makeForearm({ skin: C.brodySkin, skinLen: 1.9, wristband: C.beanie });
  arm.scale.setScalar(1.1);
  const handAt = knobW.clone().add(new THREE.Vector3(0.47, 0.03, 0.06));
  const dir = new THREE.Vector3(0.32, 0.42, 0.86).normalize(); // toward his right shoulder: up and back
  const len = (arm.userData.length - 0.19) * 1.1;
  arm.position.copy(handAt).addScaledVector(dir, len);
  scene.add(arm);
  aimLimb(arm, handAt, -0.2);
  // block thumb hooked over the top-front of the knob, molded onto the hand (moves with the wrist)
  const thumb = rbox(0.5, 0.25, 0.28, plastic(C.brodySkin), 0.11);
  thumb.position.copy(knobW).add(new THREE.Vector3(0.12, 0.23, 0.15)); thumb.rotation.set(0.35, 0, -0.3);
  scene.add(thumb); scene.updateMatrixWorld(true);
  arm.userData.hand.attach(thumb);
  // end frame: the wrist rolls (pronates) about the forearm axis, turning the knob; the forearm barely moves
  aimLimb(arm, handAt, -0.2 - t * 0.6);
  knob.rotation.z = t * -1.57;

  // LIGHT: warm uplight from the gap under the door (grazes the door, rims the underside of hand + brass)
  const up = new THREE.SpotLight(0xff8a2a, 16, 9, 0.8, 0.9, 1.5);
  up.position.set(1.3, 0.12, LAYOUT.door.z + 0.6);
  up.target.position.set(1.6, 4.2, LAYOUT.door.z + 0.6);
  up.castShadow = true; up.shadow.mapSize.set(2048, 2048); up.shadow.bias = -0.0006; up.shadow.radius = 4;
  scene.add(up, up.target);
  const bounce = new THREE.PointLight(0xff7a22, 2.0, 4.5, 1.8);
  bounce.position.set(1.8, 0.5, LAYOUT.door.z + 1.8); scene.add(bounce);
  // faint cold night fill from the living room so the dark side of the arm reads (deep blue-black, not void)
  const cold = new THREE.SpotLight(0x5a78c0, 9, 20, 0.5, 1, 1.4);
  cold.position.set(-2.2, 6.5, -8.0); cold.target.position.copy(knobW); scene.add(cold, cold.target);
  // the strip's bounce kissing the underside of the brass (a practical, not a new source)
  const kiss = new THREE.PointLight(0xff9a40, 0.9, 1.6, 2); kiss.position.copy(knobW).add(new THREE.Vector3(-0.25, -0.75, 0.55)); scene.add(kiss);
  metalEnv(scene, env, 4.5);

  const camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 100);
  // camera left-front of the knob, a touch below it: the brass sits in front of the hand, the forearm runs off right
  const look = knobW.clone().add(new THREE.Vector3(0.55, 0.15, 0.3));
  const camPos = look.clone().add(new THREE.Vector3(-0.7, -0.1, 0.7).normalize().multiplyScalar(5.3));
  camera.position.copy(camPos).lerp(look, t * 0.07); // very slow push-in
  camera.lookAt(look);
  if (params.debug) { for (const c of apt.children) if (c !== door) c.visible = false; camera.position.set(9, 5, -9); camera.lookAt(1, 3, -12); scene.add(new THREE.AmbientLight(0xffffff, 1.5)); }
  const focus = camera.position.distanceTo(knobW);
  const out = bake(renderer, scene, camera, W, H, { bloom: { strength: 0.5, radius: 0.55, threshold: 0.85 }, bokeh: { focus, aperture: 0.0025, maxblur: 0.007 } });
  return { ...out, post: { grain: 0.06, vignette: 0.6 }, exposure: 1.2 };
}
