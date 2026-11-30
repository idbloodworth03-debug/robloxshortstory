// S06 (0:12.5-0:14.6): close-up on Brody's hand and phone from just behind it, looking down at the screen, static.
// Brody's RIGHT hand (pale peach, bright orange wristband) holds a plain black phone, the block hand cupping its right
// edge from behind, his blocky thumb resting just above the screen. The screen is a plain, evenly glowing blank
// rectangle (white-blue, unclipped, square-on enough to track the app card onto it). Only his hand and the phone are
// in frame, against the dark, out-of-focus beige couch seat cushions and the couch back. Key: the screen glow.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { C, plastic, rbox } from '../../lib/materials.js';
import { nightBase, nightEnv, metalEnv, makeForearm, blankPhone, rectLights, blindsTexture, bake } from '../../lib/helpers-g1.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: params.hemi ?? 0.22, sky: 0x223864, ground: 0x0c0806, fog: 0.0 });
  const env = nightEnv(renderer, scene, { intensity: 0.22, warm: 0.15, cold: 1.0, coldDir: [0, 1, 0.3] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const cx = LAYOUT.couch.x, cz = LAYOUT.couch.z;

  // ---- the phone, held over the seat cushions, tipped toward his eyes (the camera)
  const CAM = new THREE.Vector3(...(params.cam || [cx + 0.9, 8.6, cz - 3.6]));
  const P = new THREE.Vector3(...(params.pp || [cx + 0.3, 3.9, cz + 0.2]));
  const sc = params.ps ?? 1.65;
  const phone = blankPhone({ scale: sc, glow: 0xb4ceff, intensity: params.si ?? 0.95 });
  phone.position.copy(P);
  let PX, PY, PZ;
  { // screen normal toward the camera (a little off-axis so the slab reads as a phone), long axis away from him
    PZ = CAM.clone().sub(P).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), params.yaw ?? 0.12);
    const hint = new THREE.Vector3(0, 0, 1);
    PY = hint.clone().addScaledVector(PZ, -PZ.dot(hint)).normalize();
    PX = new THREE.Vector3().crossVectors(PY, PZ);
    phone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(PX, PY, PZ));
  }
  scene.add(phone);
  const hw = 0.25 * sc, hh = 0.475 * sc; // phone half-width / half-height
  const L = (x, y, z) => P.clone().addScaledVector(PX, x).addScaledVector(PY, y).addScaledVector(PZ, z); // phone-local -> world

  // ---- Brody's right hand + forearm: the block hand cups the phone's right edge from behind, the forearm runs back
  // toward his elbow (down, toward camera, screen right) and out of frame; orange wristband on this RIGHT wrist.
  const k = 1.1;
  const arm = makeForearm({ skin: C.brodySkin, skinLen: 3.0, wristband: C.beanie });
  arm.scale.setScalar(k);
  const handC = L(...(params.hc || [hw - 0.02, -hh + 0.12, -0.3]));
  const dir = new THREE.Vector3(...(params.dir || [-0.45, -0.55, -0.7])).normalize(); // hand -> elbow (world)
  arm.position.copy(handC).addScaledVector(dir, (arm.userData.length - 0.19) * k);
  { // local +y back along the forearm; local z (one flat face) as close to the phone's normal as possible
    const y = dir.clone(), z = PZ.clone().addScaledVector(y, -PZ.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
  scene.add(arm);
  // the thumb: from the hand round the phone's right edge, hovering just above the lower right of the screen
  const skin = plastic(C.brodySkin);
  const tRoot = L(hw + 0.12, -hh + 0.4, 0.04), tTip = L(...(params.tt || [0.0, -0.2, 0.19]));
  const tLen = tRoot.distanceTo(tTip) + 0.12;
  const thumb = rbox(0.26 * k, tLen, 0.24 * k, skin, 0.1);
  thumb.position.copy(tRoot).lerp(tTip, 0.5);
  { const y = tTip.clone().sub(tRoot).normalize(), z = PZ.clone().addScaledVector(y, -PZ.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    thumb.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
  scene.add(thumb);
  // fingertips curling round the phone's left edge from behind (a sliver, so the grip reads)
  const fingers = rbox(0.24 * k, 0.75 * k, 0.3 * k, skin, 0.1);
  fingers.position.copy(L(-hw - 0.06, -0.25, -0.1)); fingers.quaternion.copy(phone.quaternion); scene.add(fingers);

  // ---- LIGHT: the blank screen is the key (soft area light off the glass + a small point for falloff)
  await rectLights();
  const rect = new THREE.RectAreaLight(0xcfe0ff, params.rect ?? 1.4, 0.44 * sc, 0.86 * sc);
  rect.position.copy(L(0, 0, 0.07)); rect.lookAt(L(0, 0, 2)); scene.add(rect);
  const glow = new THREE.PointLight(0xb8d0ff, params.glow ?? 0.5, 4.5, 1.8); glow.position.copy(L(0, 0, 0.45)); scene.add(glow);
  // the screen's spill onto the thumb and the back of the hand (neutral cold white, so the peach skin stays peach)
  const spill = new THREE.PointLight(0xe6ecff, params.spill ?? 0.9, 3.0, 1.6); spill.position.copy(L(hw * 0.2, -hh * 0.3, 1.3)); scene.add(spill);
  // the glow bouncing back off the beige seat cushion: a faint warm lift under the hand and wrist
  const warm = new THREE.PointLight(0xffc89a, params.warm ?? 0.7, 1.7, 1.8); warm.position.copy(handC).add(new THREE.Vector3(0.1, -0.75, -0.1)); scene.add(warm);
  // faint cold moonlight slats from the window raking across the seat cushions behind (so they read, out of focus)
  const moon = new THREE.SpotLight(0xa9c6ff, params.moon ?? 110, 40, 0.2, 0.4, 1.0);
  moon.position.set(LAYOUT.room.x0 + 0.3, 6.6, 6.4); moon.target.position.set(cx - 1.6, 2.6, cz + 0.6);
  moon.map = blindsTexture({ slats: 8, duty: 0.45 }); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.001;
  scene.add(moon, moon.target);
  const fill = new THREE.PointLight(0x40609e, params.fill ?? 5, 12, 1.4); fill.position.set(cx + 1, 7.5, cz - 2.5); scene.add(fill);
  metalEnv(scene, env, 2.0);

  // ---- CAMERA: just behind his hand, looking down at the screen; phone in the middle of frame
  const camera = new THREE.PerspectiveCamera(params.fov || 34, W / H, 0.05, 100);
  const look = L(...(params.look || [0.18, -0.25, 0]));
  camera.position.copy(CAM);
  camera.lookAt(look);
  if (params.lit) scene.add(new THREE.AmbientLight(0xffffff, 1.2));
  const out = bake(renderer, scene, camera, W, H, { bokeh: params.nob ? null : { focus: camera.position.distanceTo(P), aperture: params.ap ?? 0.004, maxblur: 0.014 }, bloom: { strength: 0.35, radius: 0.5, threshold: 1.0 } });
  return { ...out, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp || 1.15 };
}
