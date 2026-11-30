// S01 (0:00.0-0:01.45 as S01a, reused 0:19.7-0:20.8 as S01b): flash-forward hook. Close-up on the front doorknob,
// locked-off with a very slow push-in. Brody's RIGHT hand (pale peach, bright orange wristband) grips the round brass
// knob the natural way: palm against the knob's right side, block thumb over the top. Only this one hand and forearm
// are in frame (the forearm runs out of frame right). The key is the warm orange strip under the door, rim-lighting
// the hand and the brass from below; the rest is deep blue-black, but the home still reads: the panelled off-white
// front door, brass deadbolt and mail-slot flap, door trim, floorboards and the glowing gap.
// The approved frames: S01.png (knob untouched) and S01-end.png (knob a quarter turn, wrist rolled, slight push-in).
//
// ANIMATION PLAN (local time; frame = t * 30). Same camera, light and framing in both segments, so S01b reads as
// the hook coming back. Idle on every frame: micro tremor in the wrist, dust motes drifting through the warm light.
//  S01a (44 frames, 1.467 s)
//   f0  (0.000)  KNOCK-1 (quiet): the door leaf shudders faintly in its frame (full displacement ON f0, rattle
//                ~6 frames); the hand TENSES: fingers and thumb squeeze in, the forearm twitches; a few dust specks
//                shaken off the door face; the gap light pulses a touch.
//   f3  (0.100)  KNOB-TURN starts: slow, slightly uneven (stick-slip) turn through the whole segment, the grip and
//                wrist rolling with it about the knob's axis, elbow pinned; ~0.97 of a quarter turn by the last frame.
//   f15 (0.500)  KNOCK-2: second faint shudder + squeeze.
//   camera       locked-off, very slow push-in (6 % of the way over the hook). No camera shake (edit shakes).
//  S01b (33 frames, 1.1 s)
//   f0-f5        the open hand drives in fast along its own forearm from off-frame right (accelerating, mb 4).
//   f6  (0.210)  GRAB-KNOB: the hand SLAPS onto the knob: hard stop, 2-frame squash, the knob and door leaf jolt;
//                fingers and thumb snap closed round the brass f5-f9 (already wrapping as the palm lands).
//   f0-f5        a shadow-only stand-in of the resting hand (plus a blocker over the latch-side trim) keeps the
//                area the hand will cover as dark as in S01a, switched off per sub-frame as the real hand lands.
//   f9-f18       he twists hard and fast (half the turn by f18).
//   f19 (0.630)  DEADBOLT: he YANKS: hand, knob and leaf pull toward the room until the deadbolt stops them (hard
//                stop + rattle), the deadbolt thumb-turn rattles back and forth, the forearm jerks.
//   f20-f32      straining: tremor in the wrist, the knob creeps on toward the full quarter turn; second small tug.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, makeForearm } from '../../lib/helpers-g1.js';
import { C, plastic, rbox, shadowed } from '../../lib/materials.js';
import { liveBake, impact, flare, drift, remap, smooth, inOut, clamp01, lerp, doorLeaf, motes, knockDust } from '../../lib/anim-g1.js';

export default async function ({ W, H, params, renderer }) {
  const seg = params.seg || 'a';
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: params.hemi ?? 0.16, sky: 0x1d2d52, ground: 0x140b06, fog: 0.0 });
  const env = nightEnv(renderer, scene, { intensity: params.envI ?? 0.14, warm: 1.6, cold: 0.6, warmDir: [0.1, -0.8, 0.5], coldDir: [-0.5, 0.8, 0.6], floor: 0x7a4418 });

  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  const door = apt.userData.door;
  const leaf = doorLeaf(door);
  const knob = door.userData.knob;
  const ks = params.ks || 1.35;
  knob.scale.setScalar(ks); // storyboard cheat: the brass reads better next to a block hand
  const STRIP_I = 7; apt.userData.strip.material.emissiveIntensity = STRIP_I;
  const stripLight = apt.userData.stripLight, STRIP_L = stripLight.intensity;
  scene.updateMatrixWorld(true);
  const knobW = new THREE.Vector3(); knob.getWorldPosition(knobW); // ~ (1.45, 3.4, -13.46)
  const kr = 0.2 * ks;
  // the deadbolt's brass thumb-turn (rattles in S01b)
  const boltTurn = leaf.children.find((c) => c.isMesh && Math.abs(c.position.y - 4.15) < 1e-3 && Math.abs(c.position.z - 0.26) < 1e-3);
  const bolt = leaf.children.find((c) => c.isMesh && Math.abs(c.position.y - 4.15) < 1e-3 && Math.abs(c.position.z - 0.19) < 1e-3);
  const BOLT_Z = bolt ? bolt.position.z : 0;

  // ---- Brody's right hand + forearm, in a "wrist" frame centred on the knob (z = the door normal)
  const wrist = new THREE.Group(); wrist.position.copy(knobW); scene.add(wrist);
  const k = 1.1; // Brody is a broad figure (makeBrody scales 1.1)
  const arm = makeForearm({ skin: C.brodySkin, skinLen: 3.4, wristband: C.beanie });
  arm.scale.setScalar(k);
  const dir = new THREE.Vector3(...(params.dir || [0.42, 0.3, 0.86])).normalize(); // toward his elbow: back, up, right
  const handLen = (arm.userData.length - 0.19) * k;
  const handC = new THREE.Vector3(...(params.hc || [kr * 0.55 + 0.78 * k / 2, 0.06, 0.16]));
  const skinL = 3.4 * k;
  const elbow = handC.clone().addScaledVector(dir, handLen);
  const basis = (y, r) => {
    const x = new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x).normalize();
    x.applyAxisAngle(y, r * Math.sign(y.z));
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
  };
  const hand = arm.userData.hand; arm.remove(hand);
  const hand0 = new THREE.Object3D(); hand0.position.copy(elbow); hand0.quaternion.copy(basis(dir, 0)); hand0.scale.setScalar(k);
  hand0.add(hand);
  wrist.add(arm);
  const grip = new THREE.Group(); wrist.add(grip); grip.add(hand0);
  const thumb = rbox(0.62 * k, 0.26 * k, 0.32 * k, plastic(C.brodySkin), 0.11);
  const TH = new THREE.Vector3(...(params.th || [kr * 0.3 + 0.12, kr + 0.1, 0.12]));
  grip.add(thumb);
  const curl = rbox(0.42 * k, 0.24 * k, 0.34 * k, plastic(C.brodySkin), 0.1);
  const CU = new THREE.Vector3(kr * 0.45 + 0.1, -kr - 0.04, 0.16);
  grip.add(curl);
  { const r = 0.2; // brass thumb-turn ridge across the knob's face (knob-local units), so the knob's own turn reads
    const ridge = shadowed(rbox(1.2 * r, 0.12 / ks, 0.08 / ks + 0.25 * r, knob.material, 0.02));
    ridge.position.set(0, 0, 0.86 * r); knob.add(ridge); }

  // ---- LIGHT (as approved)
  const KISS_I = params.kiss ?? 1.6;
  const up = new THREE.SpotLight(0xff8a2a, params.up ?? 22, 10, 0.13, 1.0, 1.3);
  up.position.set(1.0, 0.15, LAYOUT.door.z + 2.6);
  up.target.position.copy(knobW).add(new THREE.Vector3(0.25, params.upY ?? -0.05, 0));
  up.castShadow = true; up.shadow.mapSize.set(2048, 2048); up.shadow.bias = -0.0006; up.shadow.radius = 5;
  scene.add(up, up.target);
  const UP_I = up.intensity;
  const bounce = new THREE.PointLight(0xff7a26, params.bounce ?? 3, 4.0, 1.6); bounce.position.set(0.8, 0.35, LAYOUT.door.z + 1.0); scene.add(bounce);
  const BOUNCE_I = bounce.intensity;
  const fromL = new THREE.Vector3(...(params.bandDir || [-0.8, -0.05, 0.6])).normalize();
  const band = new THREE.SpotLight(0xfff0e0, params.band ?? 5.0, 2.3, params.bandA ?? 0.34, 1.0, 2);
  const BAND_I = band.intensity;
  band.castShadow = true; band.shadow.mapSize.set(1024, 1024); band.shadow.bias = -0.001;
  scene.add(band, band.target);
  const cold = new THREE.SpotLight(0x5a78c0, params.cold ?? 7, 30, 0.6, 1, 1.2);
  cold.position.set(-2.0, 7.5, -4.0); cold.target.position.set(0.8, 2.4, LAYOUT.door.z); scene.add(cold, cold.target);
  const kiss = new THREE.PointLight(0xff9a40, KISS_I, 1.3, 2); kiss.position.copy(knobW).add(new THREE.Vector3(-0.1, -0.7, 0.9)); scene.add(kiss);
  metalEnv(scene, env, 4.0);

  // ---- secondary: dust motes drifting in the warm light in front of the door; specks shaken off by the knocks
  const DZ = LAYOUT.door.z;
  const warmAt = (p) => { // brightness of the gap's warm light at p: strong low, a cone round the knob from the uplight
    const low = Math.exp(-p.y / 1.1) * 1.6;
    const dk = Math.hypot(p.x - knobW.x - 0.2, p.y - knobW.y + 0.4) ; const cone = Math.exp(-dk * dk / 0.5) * 0.9;
    const v = (low + cone) * (p.z < DZ + 0.3 ? 0 : 1);
    return [1.0 * v, 0.55 * v, 0.22 * v];
  };
  const dustM = motes(scene, { n: 70, min: [-0.6, 0.05, DZ + 0.5], max: [3.6, 5.2, DZ + 3.2], size: 0.022, seed: 11, speed: [0.03, -0.035, 0.015], wobble: 0.06, light: warmAt, opacity: 0.55 });
  const KN = seg === 'a' ? [0, 0.5] : [0.21];
  const specks = knockDust(scene, KN, { n: 10, x0: knobW.x - 1.2, x1: knobW.x + 0.9, y: knobW.y + 1.0, z: DZ + 0.62, dz: 0.15, size: 0.018, seed: seg === 'a' ? 7 : 9, life: 1.2, light: (p) => warmAt(p).map((v) => v * 0.9 + 0.05) });

  // ---- CAMERA
  const camera = new THREE.PerspectiveCamera(params.fov || 42, W / H, 0.05, 100);
  const look = knobW.clone().add(new THREE.Vector3(...(params.look || [0.15, -1.0, 0.1])));
  const camPos = knobW.clone().add(new THREE.Vector3(...(params.cam || [-3.4, 1.5, 5.8])));
  camera.position.copy(camPos); camera.lookAt(look);
  const live = liveBake(renderer, scene, camera, W, H, { scale: params.scale ?? 0.75, bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 }, bokeh: { focus: camPos.distanceTo(knobW), aperture: 0.0012, maxblur: 0.005 } });

  // ---- per-segment motion curves (all pure functions of t)
  const dur = params.dur ?? (seg === 'a' ? 1.467 : 1.1);
  const curves = seg === 'a' ? (t) => {
    const kk = remap(t, 0.1, 1.5);
    let turn = 0.55 * kk + 0.45 * smooth(kk);                         // slow, steady creak
    turn += 0.018 * Math.sin(kk * Math.PI * 5) * kk * (1 - kk) * 4;   // stick-slip unevenness
    const sq = flare(t, [0, 0.5], { decay: 0.16 }) * 0.9;             // tense squeeze on each knock
    const leafZ = impact(t, [0, 0.5], { amp: 0.018, freq: 10, decay: 0.05 });
    const leafX = impact(t, [0, 0.5], { amp: 0.007, freq: 13, decay: 0.045 });
    return { turn: clamp01(turn), approach: 0, open: 0, sq, squash: 0, pull: 0, leafZ, leafX, boltRot: 0, glow: 0.18 * flare(t, [0, 0.5], { decay: 0.12 }), push: 0.06 * smooth(remap(t, -0.4, dur + 0.4)) };
  } : (t) => {
    const G = 0.195, Y = 0.63; // contact lands inside frame 6 (0.2 s), the yank on frame 19
    const p = clamp01(t / G);
    const approach = t < G ? 3.4 * (1 - p * p) : 0;                    // accelerating in along the forearm
    // fingers snap closed f5-f9: the grip starts wrapping just before the palm lands, so on the slap frame (f6) the
    // thumb is already coming down over the knob instead of sticking up into the dark above it
    const open = 1 - inOut(remap(t, G - 0.045, G + 0.085));
    const squash = t >= G - 0.0125 ? Math.exp(-(t - G) / 0.04) * (t < G + 0.15 ? 1 : 0) : 0;
    let turn = 0.5 * inOut(remap(t, G + 0.08, Y - 0.02)) + 0.42 * smooth(remap(t, Y + 0.06, 1.15));
    turn += 0.03 * impact(t, [Y], { amp: 1, freq: 9, decay: 0.05 });
    // the yank: a fast pull toward the room that the deadbolt stops dead, then a smaller second tug at ~0.9 s
    const yk = (t0, a) => { const d = t - (t0 - 0.0125); if (d < 0) return 0; const rise = clamp01(d / 0.035); return a * (rise - impact(t, [t0 + 0.035], { amp: 0.55, freq: 12, decay: 0.05 }) * (d > 0.035 ? 1 : 0)) * Math.exp(-Math.max(0, d - 0.2) / 0.25); };
    const pull = yk(Y, 0.07) + yk(0.93, 0.035);
    const leafZ = pull + impact(t, [G], { amp: -0.012, freq: 11, decay: 0.04 });
    const leafX = impact(t, [Y, 0.93], { amp: 0.008, freq: 14, decay: 0.05 });
    const boltRot = impact(t, [Y + 0.02, 0.95], { amp: 0.55, freq: 8, decay: 0.1 });
    const sq = 0.5 * (t > G ? 1 : 0) + 0.6 * flare(t, [Y, 0.93], { decay: 0.2 });
    return { turn: clamp01(turn), approach, open, sq, squash, pull, leafZ, leafX, boltRot, glow: 0.15 * flare(t, [G, Y], { decay: 0.12 }), push: 0.045 * smooth(remap(t, -0.4, dur + 0.4)) };
  };

  // S01b: the hand drives in from off-frame RIGHT (screen right at the knob is about +x, a little toward the lens),
  // never across the lens
  const APP = new THREE.Vector3(...(params.app || [0.95, 0.3, 0.1])).normalize();
  const bandC = new THREE.Vector3(), tmp = new THREE.Vector3();
  function pose(t) {
    const c = curves(t);
    // door leaf in its frame; knob turn; deadbolt thumb-turn rattle
    leaf.position.set(c.leafX, 0.3 * c.leafX, c.leafZ);
    leaf.rotation.set(0, 0, 0);
    knob.rotation.z = -c.turn * Math.PI / 2;
    if (boltTurn) boltTurn.rotation.z = c.boltRot;
    if (bolt) bolt.position.z = BOLT_Z + 0.15 * Math.abs(c.boltRot) * 0.02;
    // the grip rolls with the knob about its axis; tremor; tense squeeze; open/close
    const trem = 0.006 * drift(t, 3, 7) + (seg === 'b' ? 0.006 * drift(t, 4, 11) * clamp01((t - 0.65) * 4) : 0);
    const roll = -c.turn * (params.roll ?? 0.9) + trem;
    const R = new THREE.Matrix4().makeRotationZ(roll);
    grip.rotation.set(0, 0, roll);
    grip.scale.set(1 + 0.05 * c.squash, 1 + 0.05 * c.squash, 1 - 0.1 * c.squash);
    // thumb: over the top of the knob; lifted + swung open while the hand comes in; pressed in on the squeeze
    thumb.position.copy(TH).add(new THREE.Vector3(0.1 * c.open, 0.14 * c.open - 0.02 * c.sq, 0.1 * c.open - 0.015 * c.sq));
    thumb.rotation.set(0.1 - 0.4 * c.open, -0.15, -0.22 - 0.3 * c.open);
    // fingers curling round under the front of the knob: open = swung down and out
    curl.position.copy(CU).add(new THREE.Vector3(0.1 * c.open, -0.18 * c.open + 0.012 * c.sq, 0.18 * c.open - 0.01 * c.sq));
    curl.rotation.set(-0.15 + 0.6 * c.open, 0.1, 0.3 - 0.4 * c.open + 0.05 * c.sq);
    // forearm pinned at the elbow, aimed at the turned wrist (the toy wrist rolls part of the way)
    const wrist1 = elbow.clone().addScaledVector(dir, -skinL).applyMatrix4(R);
    const dir1 = elbow.clone().sub(wrist1).normalize();
    arm.position.copy(wrist1).addScaledVector(dir1, skinL);
    arm.quaternion.copy(basis(dir1, roll * (params.armRoll ?? 0.35)));
    // the whole hand + forearm: rides the knob (the door's shudder and the yank), comes in along its own axis in S01b,
    // twitches when tense
    wrist.position.copy(knobW).add(new THREE.Vector3(c.leafX * 0.9, 0.3 * c.leafX * 0.9, c.leafZ)).addScaledVector(APP, c.approach);
    wrist.position.y += 0.25 * Math.sin(Math.PI * clamp01(c.approach / 3.4)) * clamp01(c.approach / 3.4);
    wrist.position.x += 0.01 * c.sq * Math.sin(t * 60);
    wrist.rotation.set(0.02 * c.sq + 0.004 * drift(t, 5, 3), -0.05 * clamp01(c.approach / 3.4), 0);
    // lights that ride the arm / the door
    scene.updateMatrixWorld(true);
    bandC.set(0, -3.24, 0); arm.localToWorld(bandC); // the wristband's centre (arm-local, scaled by k inside)
    const bandFace = tmp.copy(bandC).add(new THREE.Vector3(-0.45, 0, 0.05));
    band.position.copy(bandFace).addScaledVector(fromL, 1.7); band.target.position.copy(bandFace);
    band.intensity = BAND_I * (1 - smooth(clamp01(c.approach / 0.8))); // the band's kick rides in with the hand only
    up.intensity = UP_I * (1 + c.glow); bounce.intensity = BOUNCE_I * (1 + c.glow);
    apt.userData.strip.material.emissiveIntensity = STRIP_I * (1 + 1.5 * c.glow); stripLight.intensity = STRIP_L * (1 + c.glow);
    // camera: very slow push-in
    camera.position.copy(camPos).lerp(look, c.push);
    camera.lookAt(look);
    live.bokehPass.uniforms.focus.value = camera.position.distanceTo(knobW);
    dustM.update(t); specks.update(t);
  }
  // sub-frames: 2 on the knocks, 4 on S01b's drive-in and slap, 3 on the yank, 1 on the slow creak
  const subs = (t) => params.mb ?? (seg === 'a' ? ((t < 0.12 || (t > 0.47 && t < 0.62)) ? 2 : 1)
    : (t < 0.1 ? 1 : t < 0.3 ? 4 : (t > 0.6 && t < 0.78) || (t > 0.9 && t < 1.0) ? 3 : (t > 0.27 && t < 0.6) ? 2 : 1));
  // S01b: before the hand arrives, the cheat uplight (aimed at the knob) would paint a pale pool on the latch-side
  // trim that the hand always shades in the approved frames. A shadow-only stand-in of the resting hand + forearm
  // (invisible to the lens: no colour, no depth) keeps that area exactly as dark as in S01a until the hand lands.
  let stand = null;
  if (seg === 'b') {
    pose(0.5); scene.updateMatrixWorld(true);
    stand = new THREE.Group(); stand.name = 'HAND_SHADOW_STANDIN';
    const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    for (const src of [hand, ...arm.children, thumb, curl]) {
      if (!src.isMesh) continue;
      const m = new THREE.Mesh(src.geometry, ghost); src.updateWorldMatrix(true, false);
      src.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.castShadow = true; m.receiveShadow = false; stand.add(m);
    }
    { const fillBox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.2, 0.9), ghost); // closes the gap between knob and palm
      fillBox.position.copy(knobW).add(new THREE.Vector3(0.55, 0.0, 0.25)); fillBox.castShadow = true; stand.add(fillBox); }
    { // the latch-side trim edge beside the knob: the uplight still reached it UNDER the boxes above and lit a pale
      // wedge there (with no hand in front of it yet, it read as a stray shard). A blocker low in the uplight's path,
      // below and in front of the knob, keeps the trim edge as dark as the hand keeps it in S01a; the knob's own
      // light is unchanged (checked: only the wedge and the glow under it change).
      const trimBox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.4), ghost);
      trimBox.position.set(knobW.x + 0.27, knobW.y - 0.7, LAYOUT.door.z + 1.1); trimBox.castShadow = true; stand.add(trimBox); }
    scene.add(stand);
  }
  // the stand-in is switched per motion-blur sub-frame (pose gets the sub-frame time), so it is gone exactly when the
  // real hand is in place
  const poseB = (t) => { if (stand) stand.visible = curves(t).approach > 1e-3; pose(t); };
  const update = (t) => live.frame(t, poseB, subs(t));
  update(0);
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp || 1.05 };
}
