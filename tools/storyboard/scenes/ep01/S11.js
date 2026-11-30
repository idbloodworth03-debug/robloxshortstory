// S11 (0:25.6-0:27.7): close-up at floor level, static.
// START FRAME (t=0): Milo lies on the dark wooden floor propped up on one elbow, holding his phone, his head turned
// three-quarters away from the camera (toward the front door end of the hall, where the voice came through the mail
// slot): we see the back of his molded hair and the nape.
// END FRAME (last frame): he has slowly turned his head to look straight into the camera and holds still (deadpan).
// LIGHT: cold blue phone glow from below is the key. Behind him, soft and far, the hallway of the complete apartment:
// the front door (knob, deadbolt, mail slot) with the warm strip under it, which also rims his hair. The closet is
// off-frame right (still open a crack in the set). Milo gets a scene-local molded hair shell (helpers-g3 miloHairWrap).
//
// ANIMATION PLAN (63 f, 2.1 s; narrator: "Real moms don't knock. They text 'outside.'"; local frame = round(t * 30)):
//  f 0-9    he is still listening toward the door: head turned away, tiny listening drift; breathing on his elbows
//           (chest rises and falls ~3 % of a breath cycle, hips and both hands stay planted).
//  f 9-15   anticipation: the head eases a hair FURTHER toward the door (he gives up on it)...
//  f 15-58  ...then the slow, even head turn to the lens (sine ease), the phone glow catching more of the face as it
//           comes round; the chin lifts a touch as he levels his look at us.
//  f 49-51  a slow blink as the face comes into view; the eyes reopen half-lidded (miloDeadpan): the deadpan.
//  f 58-62  the turn overshoots the lens by ~3 degrees and settles; bwomp: the look LANDS dead still on f 62.
//  Phone screen breathes ~4 %; a few warm motes drift out of focus in the strip light down the hall behind him.
//  Camera locked off. Motion blur 2 while the head turns fastest (f 26-49), else 1.
import * as THREE from 'three';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, closetVoid, doorGap, floorPool, gapHalo, darkenCeiling, entryProps, floors, aimLimb, blankPhone, phoneGlow, miloHairWrap } from '../../lib/helpers-g3.js';
import { liveBake, settle, sine, remap, smooth, noise1, motes, pointScale, blinking, grainOverlay } from '../../lib/anim-g3.js';

export default async function ({ W, H, params, renderer }) {
  const DUR = 63 / 30;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22365e, ground: 0x0b0705, hemi: 0.3, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: 1.0, warmDir: [0.1, 0.05, -1] });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x5a5650);
  const { shoes } = entryProps(apt);
  [[-3.0, 1.2, 0.5], [-2.6, 2.2, -0.3], [2.75, 1.0, -0.4], [3.05, 2.1, 0.2]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.set(x, 0.24, LAYOUT.door.z + dz); shoes[i].rotation.y = ry; }
  });
  doorGap(scene, apt, { level: 1, glow: 4.5, rect: 8 });
  floorPool(scene, { strength: 0.8, length: 7.0, width: 7.2, soft: 0.16 });
  gapHalo(scene, { strength: 0.6, width: 5.4, height: 0.8 });

  // ---- Milo, prone across the hallway, head toward the left wall (-x), chest propped up on his elbows
  const THETA = 0.5; // torso incline
  const milo = makeMilo();
  miloHairWrap(milo);
  const rig = milo.userData.rig;
  const wrap = new THREE.Group(); wrap.add(milo);
  wrap.rotation.y = -Math.PI / 2; // head toward -x
  wrap.position.set(1.0, 0, -6.2);
  scene.add(wrap);
  const lie = (theta) => {
    milo.rotation.set(Math.PI / 2 - theta, 0, 0);
    milo.position.set(0, 0.5 - 2 * Math.sin(theta), -2 * Math.cos(theta)); // hips on the boards at the wrapper origin
    rig.legL.rotation.set(theta, 0, 0.08); rig.legR.rotation.set(theta, 0, -0.05); // legs flat along the floor
    scene.updateMatrixWorld(true);
  };
  lie(THETA);

  const camera = new THREE.PerspectiveCamera(48, W / H, 0.05, 200);
  camera.position.set(-3.6, 2.45, -0.1);
  const headC0 = new THREE.Vector3(); rig.head.getWorldPosition(headC0);
  // the phone: in his LEFT hand (camera side), low on the boards in front of his chin, screen tipped up at his face
  const phonePos = headC0.clone().add(new THREE.Vector3(params.px ?? -0.85, -1.42, 0.15));
  const phone = blankPhone({ scale: 1.0, glow: 0x8fb8ff, intensity: 0.8 });
  phone.position.copy(phonePos);
  scene.add(phone);
  phone.lookAt(headC0.clone().lerp(camera.position, 0.05).add(new THREE.Vector3(0, -0.2, 0)));
  const glow = phoneGlow(phone, { color: 0x9fc4ff, rect: 3.0, point: 1.6, dist: 3.0, offset: 0.4 });
  const screenMat = phone.userData.screen.material, screenBase = screenMat.color.clone();
  const faceKey = new THREE.SpotLight(0x9fc4ff, 14, 7, 0.45, 1.0, 1.3);
  faceKey.position.copy(phonePos).add(new THREE.Vector3(-0.2, 0.3, 0.35)); faceKey.target.position.copy(headC0).add(new THREE.Vector3(-0.3, 0.1, 0.1));
  scene.add(faceKey, faceKey.target);
  // hand targets fixed in the world (the hands stay planted while he breathes)
  const handL = phonePos.clone().add(new THREE.Vector3(0.38, -0.12, 0.12));
  const shR0 = new THREE.Vector3(); rig.armR.getWorldPosition(shR0);
  const elbowR = new THREE.Vector3(shR0.x - 1.0, 0.0, shR0.z - 0.2);

  const rim = new THREE.PointLight(0xff9a50, params.rim ?? 6, 9, 1.6); rim.position.set(-0.6, 1.2, -10.5); scene.add(rim);
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cold ?? 0.9, 5, 4);
  cold.position.set(-1.5, 6.0, 1.0); cold.lookAt(0, 2.0, -9);
  scene.add(cold);
  const backRim = new THREE.SpotLight(0xffa060, params.br ?? 40, 14, 0.42, 0.85, 1.4);
  backRim.position.set(params.brx ?? 0.6, params.bry ?? 4.6, -12.0); backRim.target.position.set(0.2, 1.6, -6.0);
  backRim.castShadow = true; backRim.shadow.mapSize.set(1024, 1024); backRim.shadow.bias = -0.002;
  scene.add(backRim, backRim.target);
  const front = new THREE.RectAreaLight(0x6f84c0, params.ff ?? 2.5, 4, 3);
  front.position.set(-5.5, 3.2, 1.5); front.lookAt(0.5, 1.4, -6.0);
  scene.add(front);

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) {
    f.material.roughness = 0.36; f.material.envMapIntensity = 0.6;
    f.material.emissive = new THREE.Color(0.4, 0.55, 1.5); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = 0.2;
  }
  // warm motes drifting in the strip light down the hall behind him (out of focus)
  const dust = motes(scene, {
    n: 36, min: [-2.6, 0.4, -11.5], max: [2.6, 3.6, -7.6], size: 0.03, seed: 7, speed: [0.01, -0.02, 0.03], wobble: 0.06,
    light: (p) => { const k = Math.exp(-p.y / 1.6) * Math.exp(-(p.z + 14) / 4); return [0.9 * k, 0.45 * k, 0.16 * k]; },
  });

  const camLook = new THREE.Vector3(headC0.x + 0.05, headC0.y - 0.35, headC0.z);
  camera.lookAt(camLook);
  const focus = camera.position.distanceTo(headC0);
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0016, maxblur: 0.008 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 }, scale: params.scale ?? 0.75 });
  pointScale(dust.points, live, camera);

  const BLINK = [48 / 30 + 0.005];
  const UP = new THREE.Vector3(0, 1, 0);
  function setState(t) {
    // ---- breathing on his elbows: the torso incline rises and falls, hips planted
    const br = Math.sin(2 * Math.PI * t / 3.1 - 0.4);
    lie(THETA + 0.011 * br);
    aimLimb(rig.armL, handL, 0.0);
    aimLimb(rig.armR, elbowR, 0.0);
    scene.updateMatrixWorld(true);
    // ---- the head turn: listening drift -> anticipation (a hair further away) -> slow turn -> overshoot -> settle f62
    const k = settle(t, 0.5, 1.95, { overshoot: 0.03, settleTime: 0.11, ease: sine });
    const antic = 0.05 * smooth(remap(t, 0.3, 0.5)) * (1 - smooth(remap(t, 0.5, 0.95)));
    const listen = (1 - smooth(remap(t, 0.3, 0.8))) * 0.02 * noise1(t, 4, 1.3);
    const headC = new THREE.Vector3(); rig.head.getWorldPosition(headC);
    const toCam = camera.position.clone().sub(headC).setY(0).normalize();
    const turn = (params.turn ?? -1.6) * (1 - k) - antic + listen;
    const dir = toCam.clone().applyAxisAngle(UP, turn);
    const look = headC.clone().addScaledVector(dir, 6).add(new THREE.Vector3(0, -0.4 + 0.24 * Math.min(1, k) + 0.04 * br, 0));
    rig.head.lookAt(look);
    // ---- face: default (hidden) -> slow blink -> deadpan half-lids
    setFace(milo, blinking(t, BLINK, 0.12) ? FACE_VARIANTS.miloBlink : t >= BLINK[0] ? FACE_VARIANTS.miloDeadpan : FACE_VARIANTS.milo);
    // ---- the phone light: breathes a little; the face key comes up as the face turns into the glow
    const pb = 1 + 0.04 * Math.sin(2 * Math.PI * t / 1.7) + 0.015 * noise1(t, 11, 3);
    screenMat.color.copy(screenBase).multiplyScalar(pb);
    glow.rect.intensity = 3.0 * pb; glow.point.intensity = 1.6 * pb;
    faceKey.intensity = (14 + 20 * Math.min(1, Math.max(0, k))) * pb;
    dust.update(t);
  }
  const blurAt = (t) => (t > 0.85 && t < 1.65 ? 2 : 1);
  const update = (t, info) => { if (info && info.renderer) info.renderer.toneMappingExposure = 1.25; live.frame(t, setState, blurAt(t)); };
  update(params.time ?? (params.t != null ? params.t * (DUR - 1 / 30) : 0));
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0, vignette: 0.55 }, overlay: grainOverlay(0.06, { seed: params.segment ?? 'S11' }), exposure: 1.25 };
}
