// S06 (0:12.5-0:14.6, 63 frames, 2.1 s): close-up on Brody's hand and phone from just behind it, looking down at
// the screen, static. Brody's RIGHT hand (pale peach, bright orange wristband) holds a plain black phone, the block
// hand cupping its right edge from behind, his blocky thumb resting just above the screen. The screen is a plain,
// evenly glowing blank rectangle (the edit tracks the app card onto it). Only his hand and the phone are in frame,
// against the dark, out-of-focus beige couch seat cushions and the couch back. Key: the screen glow.
//
// ANIMATION PLAN (local time; frame = t * 30). Hand, phone and the lights riding on them move as one rig.
//   f0-f20       idle: the phone floats a little in his hand (breathing), the thumb hovers just above the lower
//                right of the screen, drifting as if choosing; screen glow breathing.
//   f22-f27      anticipation: the thumb lifts higher.
//   f29 (0.950)  TAP-1: the thumb pad meets the glass ON this frame (the phone dips a hair under the press);
//                screen brightens for 2 frames (f29-f30); thumb springs back up.
//   f35 (1.167)  TAP-2: second contact on this frame, a little lower right; screen brightens f35-f36.
//   f38 (1.267)  CHA-CHING: a flash of light bursts OFF the phone and decays smoothly over ~0.35 s (f38-f49): a soft
//                halo round the phone's silhouette, the screen light flaring on the hand, thumb and couch. The screen
//                surface itself only brightens a little and turns a touch bluer (+25 %), because the edit keys its
//                SNACKSPRINT card onto the screen pixels (make_animatic.py PhoneApp: B > 150, B - R > 8, G > 140):
//                a near-white screen would punch holes in the card. Nothing crosses the bloom threshold, so nothing
//                pops off when the flash fades. The hand gives a pleased little wiggle (f40-f55); the thumb drifts
//                up and aside, clear of the button.
//   f56-f62      settles.
//   thumb        its pitch toward the lens is capped (~45 deg): seen end-on, the block thumb's unlit sides read as
//                black-white-black stripes. The lift reads as the thumb cocking back toward the knuckle instead.
//   camera       static. Taps are fast: 3 motion-blur sub-frames around them, 2 on the ching and the wiggle.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { C, plastic, rbox } from '../../lib/materials.js';
import { nightBase, nightEnv, metalEnv, makeForearm, blankPhone, rectLights, blindsTexture } from '../../lib/helpers-g1.js';
import { liveBake, drift, remap, smooth, inOut, clamp01, lerp, flare, windowPulse, haloCard } from '../../lib/anim-g1.js';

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
  const SCREEN_I = params.si ?? 0.95;
  const phone = blankPhone({ scale: sc, glow: 0xb4ceff, intensity: SCREEN_I });
  let PX, PY, PZ;
  {
    PZ = CAM.clone().sub(P).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), params.yaw ?? 0.12);
    const hint = new THREE.Vector3(0, 0, 1);
    PY = hint.clone().addScaledVector(PZ, -PZ.dot(hint)).normalize();
    PX = new THREE.Vector3().crossVectors(PY, PZ);
  }
  // the rig: a pivot in the phone's own frame (origin = phone centre); everything that moves with the hand lives in it
  const rig = new THREE.Group(); rig.position.copy(P); rig.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(PX, PY, PZ));
  scene.add(rig); rig.add(phone); rig.updateMatrixWorld(true);
  const hw = 0.25 * sc, hh = 0.475 * sc;
  const L = (x, y, z) => P.clone().addScaledVector(PX, x).addScaledVector(PY, y).addScaledVector(PZ, z); // phone-local -> world (build pose)

  // ---- Brody's right hand + forearm (built in world as approved, then attached to the rig)
  const k = 1.1;
  const arm = makeForearm({ skin: C.brodySkin, skinLen: 3.0, wristband: C.beanie });
  arm.scale.setScalar(k);
  const handC = L(...(params.hc || [hw - 0.02, -hh + 0.12, -0.3]));
  const dir = new THREE.Vector3(...(params.dir || [-0.45, -0.55, -0.7])).normalize();
  arm.position.copy(handC).addScaledVector(dir, (arm.userData.length - 0.19) * k);
  { const y = dir.clone(), z = PZ.clone().addScaledVector(y, -PZ.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
  scene.add(arm); rig.attach(arm);
  const skin = plastic(C.brodySkin);
  // thumb (phone-local): root at the hand round the phone's right edge, tip over the lower right of the screen
  const T_ROOT = new THREE.Vector3(hw + 0.12, -hh + 0.4, 0.04);
  const T_TIP = new THREE.Vector3(...(params.tt || [0.0, -0.2, 0.19]));
  const T_LEN = T_ROOT.distanceTo(T_TIP) + 0.12;
  const thumb = rbox(0.26 * k, T_LEN, 0.24 * k, skin, 0.1);
  rig.add(thumb);
  const fingers = rbox(0.24 * k, 0.75 * k, 0.3 * k, skin, 0.1);
  fingers.position.set(-hw - 0.06, -0.25, -0.1); rig.add(fingers);

  // ---- LIGHT: the blank screen is the key (soft area light off the glass + a small point for falloff), riding the rig
  await rectLights();
  const rect = new THREE.RectAreaLight(0xcfe0ff, params.rect ?? 1.4, 0.44 * sc, 0.86 * sc);
  rect.position.set(0, 0, 0.07); rect.lookAt(0, 0, 2); rig.add(rect);
  const glow = new THREE.PointLight(0xb8d0ff, params.glow ?? 0.5, 4.5, 1.8); glow.position.set(0, 0, 0.45); rig.add(glow);
  const spill = new THREE.PointLight(0xe6ecff, params.spill ?? 0.9, 3.0, 1.6); spill.position.set(hw * 0.2, -hh * 0.3, 1.3); rig.add(spill);
  const warm = new THREE.PointLight(0xffc89a, params.warm ?? 0.7, 1.7, 1.8); warm.position.copy(handC).add(new THREE.Vector3(0.1, -0.75, -0.1)); scene.add(warm); rig.attach(warm);
  const I0 = { rect: rect.intensity, glow: glow.intensity, spill: spill.intensity, warm: warm.intensity };
  // the cha-ching halo: a soft glow card just behind the phone (the phone body hides its middle, so the screen
  // pixels the edit keys on stay untouched); kept under the bloom threshold so it fades without popping
  const halo = haloCard(rig, { w: 3.4 * hw * 2, h: 2.5 * hh * 2, color: 0xbcd4ff, z: -0.09 * sc });
  const SCR = phone.userData.screen.material, SCR_C = SCR.emissive.clone();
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
  const live = liveBake(renderer, scene, camera, W, H, { scale: params.scale ?? 0.75, bokeh: { focus: CAM.distanceTo(P), aperture: params.ap ?? 0.004, maxblur: 0.014 }, bloom: { strength: 0.35, radius: 0.5, threshold: 1.0 } });

  const TAPS = [0.96, 1.1667], CHING = 1.2667; // contacts on f29 and f35, the flash on f38
  const tapSpots = [new THREE.Vector3(0.02, -0.2, 0), new THREE.Vector3(0.1, -0.27, 0), new THREE.Vector3(0.12, -0.12, 0)];
  // thumb height above its resting (touching) pose, and its spot on the screen, as functions of t
  const thumbAt = (t) => {
    // hover: lifted ~0.2, drifting; anticipation lift before the first tap; lifts clear after the ching
    let h = 0.2 + 0.03 * drift(t, 2, 1.3) + 0.1 * smooth(remap(t, 0.7, 0.86)) * (1 - smooth(remap(t, 0.86, 0.95)));
    for (const tp of TAPS) { // each tap: down in ~0.07 s to contact ON the frame, back up in ~0.12 s
      const dn = remap(t, tp - 0.075, tp - 0.0125), upk = remap(t, tp - 0.0125, tp + 0.13);
      if (t > tp - 0.075 && t < tp + 0.13) h *= t < tp - 0.0125 ? 1 - inOut(dn) : inOut(upk);
    }
    h += 0.05 * smooth(remap(t, 1.3, 1.6));
    const spot = new THREE.Vector3(0.0 + 0.03 * drift(t, 4, 0.9), -0.2 + 0.03 * drift(t, 5, 0.8), 0);
    const toward = (s, a) => spot.lerp(s, a);
    toward(tapSpots[0], smooth(remap(t, 0.72, 0.92)) * (1 - smooth(remap(t, 1.0, 1.12))));
    toward(tapSpots[1], smooth(remap(t, 1.0, 1.14)));
    toward(tapSpots[2], smooth(remap(t, 1.32, 1.7))); // order placed: the thumb drifts up and aside, off the button
    return { h, spot };
  };
  const yAxis = new THREE.Vector3(), zAxis = new THREE.Vector3(), xAxis = new THREE.Vector3(), m4 = new THREE.Matrix4();
  function pose(t) {
    const th = thumbAt(t);
    // the press: the phone dips a hair under each tap
    const press = TAPS.reduce((a, tp) => a + Math.exp(-Math.max(0, t - (tp - 0.0125)) / 0.06) * (t >= tp - 0.0125 ? 1 : 0), 0);
    // pleased wiggle after the ching: two quick side-to-side rolls, damped
    const wd = t - (CHING + 0.1);
    const wig = wd > 0 ? 0.06 * Math.sin(wd * 2 * Math.PI * 3.2) * Math.exp(-wd / 0.25) : 0;
    rig.position.copy(P).addScaledVector(PY, 0.015 * Math.sin(t * 2 * Math.PI / 2.4) + 0.008 * drift(t, 7, 0.8))
      .addScaledVector(PX, 0.01 * drift(t, 8, 0.7)).addScaledVector(PZ, -0.018 * press);
    rig.quaternion.setFromRotationMatrix(m4.makeBasis(PX, PY, PZ));
    rig.rotateY(wig + 0.012 * drift(t, 9, 0.6)); rig.rotateX(0.01 * drift(t, 10, 0.5) + 0.02 * press); rig.rotateZ(0.5 * wig);
    // thumb from its root to its tip, fixed length (it pivots at the hand)
    // lifting = up off the glass AND curling back toward the knuckle, so the jab reads from the lens (which looks
    // straight down the screen normal)
    const hn = th.h / 0.2;
    const tip = new THREE.Vector3(lerp(th.spot.x, T_ROOT.x, 0.25 * hn), lerp(th.spot.y, T_ROOT.y, 0.25 * hn), T_TIP.z + 1.6 * th.h);
    yAxis.copy(tip).sub(T_ROOT);
    { // cap the pitch toward the lens (soft knee from 38 deg to a 46 deg ceiling): never seen end-on
      const hl = Math.hypot(yAxis.x, yAxis.y), el = Math.atan2(yAxis.z, hl), E0 = 0.66, E1 = 0.8;
      const elc = el <= E0 ? el : E0 + (E1 - E0) * Math.tanh((el - E0) / (E1 - E0));
      yAxis.z = hl * Math.tan(elc);
    }
    yAxis.normalize();
    const tipFixed = T_ROOT.clone().addScaledVector(yAxis, T_LEN - 0.12);
    thumb.position.copy(T_ROOT).lerp(tipFixed, 0.5);
    zAxis.set(0, 0, 1).addScaledVector(yAxis, -yAxis.z).normalize(); xAxis.crossVectors(yAxis, zAxis);
    thumb.quaternion.setFromRotationMatrix(m4.makeBasis(xAxis, yAxis, zAxis));
    // the screen: breathing glow, 2-frame brightening on each tap, a light flash off the phone on the ching
    let b = 1 + 0.03 * Math.sin(t * 2 * Math.PI / 1.9), tap = 0;
    for (const tp of TAPS) tap += windowPulse(t, tp - 0.0125, 2 / 30);
    b += 0.35 * tap;
    const fl = flare(t, [CHING], { decay: 0.16 });
    // the screen surface: only +25 % and a touch bluer at the ching (the edit keys its app card on these pixels);
    // the tap brightening gets the same blue lean so it keys with margin too
    SCR.emissiveIntensity = SCREEN_I * (b + 0.25 * fl);
    const blue = Math.min(1, fl + 0.6 * tap);
    SCR.emissive.setRGB(SCR_C.r * (1 - 0.22 * blue), SCR_C.g * (1 - 0.08 * blue), SCR_C.b * (1 + 0.05 * blue));
    // the light it throws: the flash lives here (hand, thumb, couch) and in the halo round the phone
    const L = b + 1.3 * fl;
    rect.intensity = I0.rect * L; glow.intensity = I0.glow * (b + 0.6 * fl); spill.intensity = I0.spill * L; warm.intensity = I0.warm * (0.6 + 0.4 * L);
    halo.set((params.halo ?? 1.5) * fl);
  }
  // sub-frames: 3 around the taps, 2 on the ching and through the wiggle, 1 on the hover
  const subs = (t) => params.mb ?? ((t > 0.86 && t < 1.24) ? 3 : (t >= 1.24 && t < 1.85) ? 2 : 1);
  const update = (t) => live.frame(t, pose, subs(t));
  update(0);
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0.06, vignette: 0.5 }, exposure: params.exp || 1.15 };
}
