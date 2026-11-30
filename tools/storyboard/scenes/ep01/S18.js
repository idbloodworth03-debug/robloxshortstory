// S18 (0:46.4-0:48.7, 2.3 s = 69 frames): close-up, static.
// Approved storyboard frames: START: Milo kneels on the dark floor of the entry hallway holding his phone; its cold
// blue glow lights his face from below. He faces the camera, his head not yet turned. END: he has turned his head over
// his LEFT shoulder toward the closet behind him on screen right. (The printed decal only changes through the provided
// expression variants: the fear is in the stillness, the slow head turn and the widened eyes on "inside".)
// LIGHT: cold blue phone glow is the only key. Behind him, soft and dark, the hallway: the shut white slatted closet on
// the right wall, the front door at the end (no light under it: OFF since 0:39.53), the coats on the left wall.
// Screen direction as from the couch: camera in the living room looking down the hallway (-z); the closet wall is
// screen right, the front door at the far end.
//
// MOTION PLAN (local time / frame; B25 whisper "If the knocking stops... it's already inside." with the rule-eight
// overlay building over him; the edit punch-zooms 120% about (390, 720) px from "inside" on):
//   0.00-0.40  frozen listening: shallow, quick nervous breathing, the phone trembling a hair in his hands, its glow
//              breathing on his face.
//   0.35-0.55  anticipation: a small swallow (chin dips, shoulders rise a hair).
//   0.55-1.65  "...it's already": the slow head turn over his LEFT shoulder toward the closet (screen right), eased in
//              and out, the shoulders following a little; one blink mid-turn (0.95-1.06, f29-31).
//   1.75 f52   INSIDE: his eyes widen (miloScared) on frame 52; an involuntary flinch over 3-4 frames (shoulders hunch
//              up, the head jerks back a hair and a touch further round), then he freezes.
//   1.80-2.30  frozen, breath held: only a very slow creep of the turn and the phone's tremble (hum-cut at 2.10 is
//              sound only; nothing marks it).
//   camera: static with a barely-there handheld drift (tense shot); no shake. Focus stays on his eyes.
// Motion blur: 2 sub-frames through the turn and the flinch, 1 elsewhere.
import * as THREE from 'three';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, closetVoid, darkenCeiling, floors, kneel, aimLimb, blankPhone, phoneGlow, glowSprite, debugCamera, report } from '../../lib/helpers-g4.js';
import { liveBake, track, wobble, envelope, remap, clamp01, EASE, frameOf, breath, settleTo } from '../../lib/anim-g4.js';

const F_INSIDE = 52, T_INSIDE = F_INSIDE / 30;

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.2, fog: 0.02, fogColor: 0x03050c });
  const env = nightEnv(renderer, scene, { intensity: 0.18, warm: 0, cold: 1.0 });
  const apt = makeApartment({ closetOpen: 0, doorStrip: false }); // closet SHUT, strip OFF
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;

  // ---- Milo kneeling in the hallway, a little toward the living room from the closet, facing the camera (+z)
  const milo = makeMilo();
  const mp = [1.85, -6.2];
  scene.add(milo);
  const r = milo.userData.rig;
  const phone = blankPhone({ glow: 0xa9c8ff, intensity: 1.2 });
  scene.add(phone);
  const screenMat = phone.userData.screen.material;
  phoneGlow(phone, { color: 0x8fb6ff, rect: 4, point: 0 });
  const under = new THREE.PointLight(0x9cbcff, 4.5, 2.6, 2); scene.add(under);
  const bloom = glowSprite(scene, new THREE.Vector3(), { size: 1.1, color: 0x8fb6ff, strength: 0.25 });
  const bloomBase = bloom.material.color.clone();

  // ---- background: a faint cold night fill down the hall so the closet slats and the door read as soft shapes
  const hall = new THREE.PointLight(0x4a6aa8, 5, 10, 1.4); hall.position.set(0.5, 6.8, -10.5); scene.add(hall);
  const slats = new THREE.SpotLight(0x7f9ad8, 14, 12, 0.5, 0.9, 1.4);
  slats.position.set(-2.0, 5.5, -5.0); slats.target.position.set(CL.x, 3.4, CL.z); scene.add(slats, slats.target);
  const rim = new THREE.SpotLight(0x9fb4ea, 9, 9, 0.35, 0.9, 1.5);
  rim.position.set(mp[0] - 1.0, 6.4, mp[1] - 3.2); rim.target.position.set(mp[0], 3.6, mp[1]); scene.add(rim, rim.target);

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.4; f.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(42, W / H, 0.05, 200);
  const camBase = new THREE.Vector3(mp[0] - 1.6, 3.1, mp[1] + 6.4), look = new THREE.Vector3(mp[0] + 0.5, 2.45, mp[1]);
  camera.position.copy(camBase); camera.lookAt(look);

  // ---- the pose for time t (pure: every value set from scratch)
  const hR = new THREE.Vector3(), hL = new THREE.Vector3(), pp = new THREE.Vector3(), headW = new THREE.Vector3(), fwd = new THREE.Vector3();
  function poseMilo(t) {
    const fl = envelope(t, T_INSIDE, 0.16, { attack: 0.05 }) ; // the flinch on "inside" (0 before, peaks ~f53, decays)
    const flHold = EASE.out(remap(t, T_INSIDE, T_INSIDE + 0.12)); // what the flinch leaves behind (a frozen hunch)
    const swallow = Math.sin(Math.PI * remap(t, 0.35, 0.6)) * (t > 0.35 && t < 0.6 ? 1 : 0);
    kneel(milo, { lean: -0.1 + 0.02 * swallow - 0.015 * flHold });
    milo.position.x = mp[0]; milo.position.z = mp[1];
    milo.rotation.y = -0.12;
    // shoulders follow the turn a little; the hunch rises on the flinch
    const turn = settleTo(t, 0.55, 1.65, { over: 0.03, settle: 0.3 }); // 0..1
    const by = 0.09 * turn + 0.02 * flHold;
    r.body.rotation.set(0.1 - 0.02 * swallow + 0.015 * flHold, by, 0.01 * turn);
    r.body.position.y += 0.025 * swallow + 0.05 * fl + 0.02 * flHold;
    // head: faces camera, swallow dip, slow turn over his LEFT shoulder (+y), the flinch jerk, a slow creep after
    const hy = 0.58 * turn + 0.07 * flHold + 0.05 * fl + 0.12 * EASE.inOut(remap(t, T_INSIDE + 0.1, 2.3)) - by;
    const hx = 0.08 + 0.035 * swallow - 0.05 * fl - 0.015 * flHold + 0.02 * turn;
    r.head.rotation.set(hx, hy, -0.025 * turn);
    // breathing: shallow and quick, then held after "inside"
    const held = 1 - 0.85 * EASE.out(remap(t, T_INSIDE, T_INSIDE + 0.2));
    breath(milo, t, { amt: 1.15 * held, rate: 1.7, seed: 1.1 });
    scene.updateMatrixWorld(true);
    // both hands hold the phone low in front of his chest; a small tremble (more after "inside")
    const tr = 0.006 + 0.008 * flHold;
    const tx = tr * wobble(t, 2, 11), ty = tr * wobble(t, 5, 13);
    hR.set(-0.3 + tx, 3.3 + ty, 1.5); hL.set(0.3 + tx, 3.35 + ty, 1.5);
    r.body.localToWorld(hR); r.body.localToWorld(hL);
    aimLimb(r.armR, hR, 0.3); aimLimb(r.armL, hL, -0.3);
    pp.set(tx, 3.62 + ty, 1.62); r.body.localToWorld(pp);
    phone.position.copy(pp);
    r.head.getWorldPosition(headW);
    phone.lookAt(headW); // screen faces his face; the camera sees the plain black back
    const glow = 1 + 0.04 * Math.sin(2 * Math.PI * t / 1.3 + 0.7) + 0.015 * wobble(t, 9, 3);
    screenMat.emissiveIntensity = 1.2 * glow;
    fwd.set(0, 0, 1).applyQuaternion(milo.quaternion);
    under.position.copy(pp).addScaledVector(fwd, -0.55).add(new THREE.Vector3(0, -0.15, 0));
    under.intensity = 4.5 * glow;
    bloom.position.copy(pp).add(new THREE.Vector3(0, 0.2, -0.1));
    bloom.material.color.copy(bloomBase).multiplyScalar(glow);
    // face: one blink mid-turn; the eyes widen on frame 52 and stay wide
    const f = frameOf(t, fps);
    setFace(milo, f >= F_INSIDE ? FACE_VARIANTS.miloScared : (t >= 0.95 && t < 1.06 ? FACE_VARIANTS.miloBlink : FACE_VARIANTS.milo));
  }
  poseMilo(0);
  report(params, camera, W, H, { head: headW.clone(), phone: pp.clone() });
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(1, 2, -7), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };

  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(headW), aperture: 0.0016, maxblur: 0.01 }, bloom: { strength: 0.5, radius: 0.5, threshold: 0.85 }, fps });

  function setState(t) {
    poseMilo(t);
    camera.position.copy(camBase).add(new THREE.Vector3(0.012 * wobble(t, 3, 0.9), 0.009 * wobble(t, 7, 0.75), 0.006 * wobble(t, 11, 0.8)));
    camera.lookAt(look);
    if (live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(headW);
  }

  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.5 }, exposure: 1.4,
    update(t) {
      const moving = (t > 0.6 && t < 1.6) || (t > T_INSIDE - 0.5 / fps && t < T_INSIDE + 0.2);
      live.frame(t, setState, params.mb ?? (moving ? 2 : 1));
    },
  };
}
