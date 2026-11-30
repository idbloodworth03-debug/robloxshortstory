// S01 (0:00.0-0:01.45, reused 0:19.7-0:20.8): flash-forward hook. Close-up on the front doorknob, locked-off with a
// very slow push-in. Brody's RIGHT hand (pale peach, bright orange wristband) grips the round brass knob the natural
// way: palm against the knob's right side, block thumb over the top; knob not yet turned. Only this one hand and
// forearm are in frame (the forearm runs out of frame right). The key is the warm orange strip under the door,
// rim-lighting the hand and the brass from below; the rest is deep blue-black, but the home still reads: the
// panelled off-white front door, brass deadbolt and mail-slot flap, door trim, floorboards and the glowing gap.
// params.t: 0 = start frame (knob untouched), 1 = end frame (knob a quarter turn, wrist rolled, slight push-in).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, makeForearm, bake } from '../../lib/helpers-g1.js';
import { C, plastic, rbox, shadowed } from '../../lib/materials.js';

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0;
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: params.hemi ?? 0.16, sky: 0x1d2d52, ground: 0x140b06, fog: 0.0 });
  const env = nightEnv(renderer, scene, { intensity: params.envI ?? 0.14, warm: 1.6, cold: 0.6, warmDir: [0.1, -0.8, 0.5], coldDir: [-0.5, 0.8, 0.6], floor: 0x7a4418 });

  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const door = apt.userData.door;
  const knob = door.userData.knob;
  knob.scale.setScalar(params.ks || 1.35); // storyboard cheat: the brass reads better next to a block hand
  apt.userData.strip.material.emissiveIntensity = 7;
  scene.updateMatrixWorld(true);
  const knobW = new THREE.Vector3(); knob.getWorldPosition(knobW); // ~ (1.45, 3.4, -13.46)
  const kr = 0.2 * (params.ks || 1.35);

  // ---- Brody's right hand + forearm, in a "wrist" frame centred on the knob (z = the door normal), so the end frame
  // can roll hand and knob together about the knob's own axis.
  const wrist = new THREE.Group(); wrist.position.copy(knobW); scene.add(wrist);
  const k = 1.1; // Brody is a broad figure (makeBrody scales 1.1)
  const arm = makeForearm({ skin: C.brodySkin, skinLen: 3.4, wristband: C.beanie }); // long: its far end is off frame
  arm.scale.setScalar(k);
  const dir = new THREE.Vector3(...(params.dir || [0.42, 0.3, 0.86])).normalize(); // toward his elbow: back, up, right
  const handLen = (arm.userData.length - 0.19) * k; // pivot -> hand centre
  const hw = 0.78 * k; // hand block width
  const handC = new THREE.Vector3(...(params.hc || [kr * 0.55 + hw / 2, 0.06, 0.16]));
  // end frame: the knob turns a quarter (clockwise seen from inside) and the grip (block hand, thumb, curled fingers)
  // turns with it about the knob's axis, so the thumb travels from 12 to about 2 o'clock. The elbow stays pinned: the
  // forearm only leans a touch to follow the wrist and rolls part of the way, like a toy wrist joint, so the arm
  // barely moves while the hand visibly turns the knob.
  const roll = -t * (params.roll ?? 0.9);
  const R = new THREE.Matrix4().makeRotationZ(roll);
  const skinL = 3.4 * k; // elbow -> wrist
  const elbow = handC.clone().addScaledVector(dir, handLen); // fixed
  const basis = (y, r) => { // local +y back along the forearm, local x as close to world x as possible, rolled by r
    const x = new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x).normalize();
    x.applyAxisAngle(y, r * Math.sign(y.z));
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
  };
  // the hand: its t = 0 pose, carried round the knob by the grip group below
  const hand = arm.userData.hand; arm.remove(hand);
  const hand0 = new THREE.Object3D(); hand0.position.copy(elbow); hand0.quaternion.copy(basis(dir, 0)); hand0.scale.setScalar(k);
  hand0.add(hand); // hand keeps its arm-local offset
  // the forearm: pinned at the elbow, aimed at the turned wrist
  const wrist1 = elbow.clone().addScaledVector(dir, -skinL).applyMatrix4(R);
  const dir1 = elbow.clone().sub(wrist1).normalize();
  arm.position.copy(wrist1).addScaledVector(dir1, skinL);
  arm.quaternion.copy(basis(dir1, roll * (params.armRoll ?? 0.35)));
  wrist.add(arm);
  const grip = new THREE.Group(); grip.rotation.z = roll; wrist.add(grip); grip.add(hand0);
  // block thumb from the top of the hand, laid over the top of the knob
  const thumb = rbox(0.62 * k, 0.26 * k, 0.32 * k, plastic(C.brodySkin), 0.11);
  thumb.position.set(...(params.th || [kr * 0.3 + 0.12, kr + 0.1, 0.12])); thumb.rotation.set(0.1, -0.15, -0.22); grip.add(thumb);
  // fingers curling round under the front of the knob (shorter than the thumb, so it reads as a grip, not a clamp)
  const curl = rbox(0.42 * k, 0.24 * k, 0.34 * k, plastic(C.brodySkin), 0.1);
  curl.position.set(kr * 0.45 + 0.1, -kr - 0.04, 0.16); curl.rotation.set(-0.15, 0.1, 0.3); grip.add(curl);
  knob.rotation.z = -t * Math.PI / 2;
  // a brass thumb-turn grip ridge across the knob's face, so the knob's own turn reads (horizontal -> vertical)
  { const ks = params.ks || 1.35, r = 0.2; // knob-local units (the ridge is parented to the scaled knob)
    const ridge = shadowed(rbox(1.2 * r, 0.12 / ks, 0.08 / ks + 0.25 * r, door.userData.knob.material, 0.02));
    ridge.position.set(0, 0, 0.86 * r); knob.add(ridge); }

  // ---- LIGHT
  // the gap's light: the set's strip light already throws a warm pool along the floor. A narrow warm uplight from the
  // floor in front of the door rims the underside of the brass and the hand and leaves a soft halo on the door
  // round the knob; a low warm bounce gives the lower door a gentle gradient up from the gap.
  const up = new THREE.SpotLight(0xff8a2a, params.up ?? 22, 10, 0.13, 1.0, 1.3);
  up.position.set(1.0, 0.15, LAYOUT.door.z + 2.6);
  up.target.position.copy(knobW).add(new THREE.Vector3(0.25, params.upY ?? -0.05, 0));
  up.castShadow = true; up.shadow.mapSize.set(2048, 2048); up.shadow.bias = -0.0006; up.shadow.radius = 5;
  scene.add(up, up.target);
  const bounce = new THREE.PointLight(0xff7a26, params.bounce ?? 3, 4.0, 1.6); bounce.position.set(0.8, 0.35, LAYOUT.door.z + 1.0); scene.add(bounce);
  // neutral kick on the wristband from the camera side, so the band reads bright orange, not red, under the hot orange
  // uplight; short range (cut off before the door) so it never washes the door face
  const bandC = arm.position.clone().addScaledVector(dir1, -3.24 * k).add(knobW); // the wristband's centre
  // a narrow spot from the lens side, low and to the left of the band, aimed at its camera-facing (-x) face; its spill
  // behind the band falls in the band's own shadow, and it is cut off before it reaches the door
  const fromL = new THREE.Vector3(...(params.bandDir || [-0.8, -0.05, 0.6])).normalize();
  const bandFace = bandC.clone().add(new THREE.Vector3(-0.45, 0, 0.05));
  const band = new THREE.SpotLight(0xfff0e0, params.band ?? 5.0, 2.3, params.bandA ?? 0.34, 1.0, 2);
  band.position.copy(bandFace).addScaledVector(fromL, 1.7); band.target.position.copy(bandFace);
  band.castShadow = true; band.shadow.mapSize.set(1024, 1024); band.shadow.bias = -0.001;
  scene.add(band, band.target);
  // cold night fill from the living room behind camera: door, trim and floor read as deep blue-black, not void
  const cold = new THREE.SpotLight(0x5a78c0, params.cold ?? 7, 30, 0.6, 1, 1.2);
  cold.position.set(-2.0, 7.5, -4.0); cold.target.position.set(0.8, 2.4, LAYOUT.door.z); scene.add(cold, cold.target);
  // the strip's bounce kissing the underside of the brass and the hand
  const kiss = new THREE.PointLight(0xff9a40, params.kiss ?? 1.6, 1.3, 2); kiss.position.copy(knobW).add(new THREE.Vector3(-0.1, -0.7, 0.9)); scene.add(kiss); // short range: brass + hand only
  metalEnv(scene, env, 4.0);

  // ---- CAMERA: front-left of the knob, a little above it; knob + hand in the upper-middle, the glowing gap low.
  const camera = new THREE.PerspectiveCamera(params.fov || 42, W / H, 0.05, 100);
  const look = knobW.clone().add(new THREE.Vector3(...(params.look || [0.15, -1.0, 0.1])));
  const camPos = knobW.clone().add(new THREE.Vector3(...(params.cam || [-3.4, 1.5, 5.8])));
  camera.position.copy(camPos).lerp(look, t * 0.06); // very slow push-in
  camera.lookAt(look);
  if (params.lit) scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const focus = camera.position.distanceTo(knobW);
  const out = bake(renderer, scene, camera, W, H, { bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 }, bokeh: params.nob ? null : { focus, aperture: 0.0012, maxblur: 0.005 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp || 1.05 };
}
