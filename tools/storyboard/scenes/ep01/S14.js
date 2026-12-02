// S14 (0:33.3-0:36.0 and 0:38.7-0:40.1): extreme low-angle POV lying flat on the floor, looking along the floorboards
// at the gap under the front door, static.
// START FRAME (S14a, t=0): the warm orange light in the gap under the door is blocked by two dark foot shadows, one at
// each far edge of the door, impossibly far apart. Only the two still shadows and the light strip are visible in the gap.
// END FRAME (S14b, last frame): the light under the door has clicked off to black while the two shadows are still
// there (a last faint ember in the gap keeps the two dark gaps readable).
// Set: the real front door of the complete apartment (trim, deadbolt, mail slot, peephole), the hallway walls with the
// coat hooks and jackets on the left, the sneakers kicked to the walls by the tackle (the shoe mat is out of the hall).
//
// ANIMATION PLAN (local time t, frame = round(t * 30); everything is a pure function of t):
//  both segments: static POV with the faintest breathing drift of someone lying on the boards (about 2 px, slow);
//    the hallway bulb behind the door breathes a 2-3 % flicker in the strip; ~70 dust motes hang low in the warm gap
//    light and drift toward the lens; the Guest's two foot shadows never move except for the one weight shift.
//  S14a (81 f, 2.7 s; "Under the door, two shadows. Way too far apart."):
//    f 0-53   the two shadows hold dead still in the strip.
//    f 54     floor-creak: the RIGHT shadow shifts its weight ON this frame (f 53 is identical to f 52): it rolls IN
//             toward the middle of the door and spreads (heel down): its inner edge, the one that stays visible,
//             slides 0.22 inward (~60 px on the 1080 frame, a third of it by f 55) while its outer edge comes in only
//             0.11 (the lit sliver at the door's right edge sits under the platform's right-edge UI, so the beat must
//             not rely on it); easing out with a small overshoot, settled by f ~65. As the weight comes down the
//             shadow deepens (its penumbra on the sill pulses darker and stays a touch deeper), the floor-light wedge
//             it casts into the room slides with it, and the gap light dips 6 % for 3 frames as the threshold board
//             flexes under it. Motion blur 2 while it slides (f 54-59).
//    f 65-80  hold (shifted).
//  S14b (42 f, 1.4 s; "Then... the knocking stops."): the right shadow keeps its shifted place and width (x 1.235,
//    w 0.77; continuity S14a -> S15 -> S14b).
//    f 0-24   hold, strip on.
//    f 25     light-off ON this frame (step at 0.821 s, a hair before 25/30 so the whole frame is off): the strip,
//             the floor fan, the halo, the warm bounce on the lower door and the warm env reflections all go out; the
//             filament ember in the gap (redder, ~4 %) cools to ~2.5 % over ~0.4 s, so the two dark gaps stay
//             faintly readable; the cold night fill then "adapts" up over ~0.6 s (eyes adjusting to the dark), so
//             the door ends as a blue-black shape (never a void), matching the approved end frame.
// Framing: tilted ~2 degrees up from the storyboard so the strip sits at y ~1330, below the caption band (1150-1270).
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, closetVoid, doorGap, floorPool, gapHalo, darkenCeiling, entryProps, floors } from '../../lib/helpers-g3.js';
import { brass } from '../../lib/materials.js';
import { liveBake, motes, pointScale, settle, remap, smooth, lerp, noise1, flare, clamp01, grainOverlay } from '../../lib/anim-g3.js';

export default async function ({ W, H, params, renderer }) {
  // static storyboard renders (render.html): params.t 0 = S14a start, 1 = S14b end
  const seg = params.seg ?? (params.t >= 0.5 ? 'b' : 'a');
  const scene = new THREE.Scene();
  const hemi = nightBase(scene, { sky: 0x22365e, ground: 0x0b0705, hemi: 0.22, fog: 0.012 });
  const envOff = nightEnv(renderer, scene, { intensity: 0.12, warm: 0.05 });
  const envOn = nightEnv(renderer, scene, { intensity: 0.22, warm: 1.3 });
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true });
  scene.add(apt);
  closetVoid(scene);
  darkenCeiling(apt);

  const { mat, shoes } = entryProps(apt);
  if (mat) mat.visible = false; // kicked off along the boards by the tackle (out of this low frame)
  [[-3.0, 1.2, 0.5], [-2.6, 2.2, -0.3], [2.75, 1.0, -0.4], [3.05, 2.1, 0.2]].forEach(([x, dz, ry], i) => {
    if (shoes[i]) { shoes[i].position.set(x, 0.24, LAYOUT.door.z + dz); shoes[i].rotation.y = ry; }
  });

  // the gap under the door + the two foot shadows, too far apart (each right at a far edge of the door)
  const feet = [{ x: -1.42, w: 0.62 }, { x: 1.4, w: 0.66 }];
  // the right foot's weight shift (S14a f54): inner edge 1.07 -> 0.85, outer edge 1.73 -> 1.62, i.e. x 1.4 -> 1.235,
  // w 0.66 -> 0.77; kept in S15 (feet[1] = { x: 1.235, w: 0.77 }) and S14b
  const R0 = { x: 1.4, w: 0.66 }, R1 = { x: 1.235, w: 0.77 };
  const gap = doorGap(scene, apt, { level: 1, residual: 0, feet, glow: params.glow ?? 2.6, rect: 5 });
  gap.group.scale.y = 1.6; // storyboard cheat: the slot drawn 1.6x taller so the lit gap and the feet read on a phone
  for (const o of apt.userData.door.children) if (Math.abs(o.position.x) < LAYOUT.door.w / 2) o.position.y += 0.08;
  // handles: glowing back card, sill, the right foot block + its penumbra
  const backBase = gap.back.material.color.clone(), sillBase = gap.sill.material.color.clone();
  const emberBack = new THREE.Color(1, 0.55, 0.32).multiplyScalar(params.glow ?? 2.6);
  const emberSill = new THREE.Color(0xa03a10).multiplyScalar(1.6);
  const footR = gap.group.children.filter((o) => o.geometry && o.geometry.type === 'BoxGeometry' && o.position.x > 0)[0];
  const penR = gap.group.children.filter((o) => o.geometry && o.geometry.type === 'PlaneGeometry' && o.material.opacity === 0.55 && o.position.x > 0)[0];
  const footX0 = footR.position.x;
  const lineBase = gap.lines.map((l) => ({ l, i: l.intensity, x: l.position.x, w: l.width }));
  const segMid = lineBase.find((b) => b.x > -1 && b.x < 1), segRight = lineBase.find((b) => b.x > 1.5); // around the right foot
  const segMidL = segMid.x - segMid.w / 2, segRightR = segRight.x + segRight.w / 2;
  const penMat = penR.material.clone(); penR.material = penMat; // its own material: the right penumbra deepens alone

  // the floor-light wedge and the lens halo, built for the right foot before (A) and after (B) the shift and
  // cross-faded while it moves, so their notches follow the shadow (S14b: B only)
  const pool = floorPool(scene, { strength: 0.75, length: 6.5, width: 7.2, soft: 0.16, notches: [feet[0], R0], notchDepth: 0.95 });
  const poolB = floorPool(scene, { strength: 0.75, length: 6.5, width: 7.2, soft: 0.16, notches: [feet[0], R1], notchDepth: 0.95 });
  const halo = gapHalo(scene, { strength: params.halo ?? 0.4, width: 5.4, height: 0.7, feet: [feet[0], R0] });
  const haloB = gapHalo(scene, { strength: params.halo ?? 0.4, width: 5.4, height: 0.7, feet: [feet[0], R1] });
  const poolBase = pool.material.color.clone(), haloBase = halo.material.color.clone();
  const bounce = new THREE.RectAreaLight(0xff8a3a, 0.45, 3.6, 1.4);
  bounce.position.set(0, 0.05, LAYOUT.door.z + 1.0); bounce.lookAt(0, 1.0, LAYOUT.door.z);
  scene.add(bounce);
  const kiss = new THREE.PointLight(0xff9448, 0.7, 4.5, 1.7); kiss.position.set(0.3, 0.6, LAYOUT.door.z + 2.0); scene.add(kiss);
  // faint cold night fill from the living room behind the POV, so the door is a readable blue-black shape
  const cold = new THREE.RectAreaLight(0x5a6c9e, 0.75, 6, 4);
  cold.position.set(-1.0, 5.5, LAYOUT.door.z + 9); cold.lookAt(0, 2.5, LAYOUT.door.z);
  scene.add(cold);
  const coldOn = new THREE.Color(0x5a6c9e), coldOff = new THREE.Color(0x5a6584);
  // moonlight from the living room bouncing off the hallway ceiling: a faint cold sheen along the boards
  const sheen = new THREE.RectAreaLight(0x6c7aa6, 0.4, 5, 7);
  sheen.position.set(0, 8.8, LAYOUT.door.z + 5.5); sheen.lookAt(0, 0, LAYOUT.door.z + 3.0);
  scene.add(sheen);
  metalEnv(scene, envOn, 3.0);
  const metalMats = [];
  scene.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial && m.metalness > 0.5 && !metalMats.includes(m)) metalMats.push(m); });
  const fl = floors(apt);
  for (const f of fl) {
    f.material.roughness = 0.3; f.material.envMapIntensity = 0.6;
    f.material.emissive = new THREE.Color(0.4, 0.55, 1.5); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = 0.25;
  }
  const slotBrass = brass(); slotBrass.metalness = 0.55; slotBrass.roughness = 0.42; slotBrass.envMap = envOn; slotBrass.envMapIntensity = 2.5;
  const door = apt.userData.door;
  door.userData.flapPivot.traverse((o) => { if (o.isMesh) o.material = slotBrass; });
  door.children.forEach((o) => { if (o.isMesh && Math.abs(o.position.y - 2.55) < 0.01 && o.position.z < 0.2) o.material = slotBrass; }); // (as the approved frame: runs after the raise, so it keeps the default slot brass)

  // dust motes hanging low in the warm gap light, drifting slowly toward the lens
  const Z = LAYOUT.door.z;
  let level = 1; // the hallway light, 0..1 (set per frame)
  const dust = motes(scene, {
    n: 45, min: [-2.2, 0.03, Z + 0.4], max: [2.2, 0.7, Z + 3.6], size: 0.016, seed: 14, speed: [0.012, 0.01, 0.05], wobble: 0.04,
    light: (p) => { const k = level * Math.exp(-(p.z - Z) / 1.1) * Math.exp(-p.y / 0.45) * (Math.abs(p.x) < 1.95 ? 1 : 0.3); return [1.1 * k, 0.55 * k, 0.22 * k]; },
  });

  // flat on the boards, a few metres back, a longer lens on the lower door
  const camera = new THREE.PerspectiveCamera(params.fov ?? 55, W / H, 0.05, 200);
  const camBase = new THREE.Vector3(0.0, 0.18, Z + 6.8), lookBase = new THREE.Vector3(0.0, params.ly ?? 1.44, Z);
  camera.position.copy(camBase); camera.lookAt(lookBase);
  const focus = camera.position.distanceTo(new THREE.Vector3(0, 0.06, Z));
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0012, maxblur: 0.006 }, bloom: { strength: 0.45, radius: 0.45, threshold: 0.85 }, scale: params.scale ?? 0.75 });
  pointScale(dust.points, live, camera);

  const T_SHIFT = 1.8 - 0.0125; // S14a floor-creak (frame 54)
  const T_OFF = 25 / 30 - 0.0125; // S14b light-off (frame 25)
  function setState(t) {
    // ---- the hallway light: on with a faint bulb flicker; off (ember) after the click in S14b
    const flick = 1 - 0.025 * (0.5 + 0.5 * noise1(t, 3, 7)) - 0.012 * Math.max(0, noise1(t, 8, 19));
    const off = seg === 'b' && t >= T_OFF;
    const dOff = t - T_OFF;
    const shiftK = seg === 'a' ? settle(t, T_SHIFT, T_SHIFT + 0.18, { overshoot: 0.15, settleTime: 0.18 }) : 1;
    const creakDip = seg === 'a' ? 1 - 0.06 * flare(t, [1.8], { decay: 0.05 }) : 1;
    level = off ? 0 : flick * creakDip;
    const ember = off ? 0.03 * Math.exp(-dOff / 0.04) : 0;  // the filament's afterglow dies within ~4 frames: the strip AND both
    //   shadows click off to black, as the script says (no lingering ember)
    gap.back.material.color.copy(off ? emberBack : backBase).multiplyScalar(off ? ember : level);
    gap.sill.material.color.copy(off ? emberSill : sillBase).multiplyScalar(off ? ember : level);
    for (const b of lineBase) b.l.intensity = b.i * level;
    const kc = clamp01(shiftK); // the notches' cross-fade A -> B
    pool.material.color.copy(poolBase).multiplyScalar(level * (1 - kc));
    poolB.material.color.copy(poolBase).multiplyScalar(level * kc);
    const hk = off ? ember * 0.6 : level;
    halo.material.color.copy(haloBase).multiplyScalar(hk * (1 - kc));
    haloB.material.color.copy(haloBase).multiplyScalar(hk * kc);
    bounce.intensity = 0.45 * level; kiss.intensity = 0.7 * level;
    // env reflections: the warm corridor glow in the brass and the waxed boards goes with the light
    const env = off ? envOff : envOn;
    scene.environment = env; scene.environmentIntensity = off ? 0.12 : 0.22;
    for (const m of metalMats) { m.envMap = env; m.envMapIntensity = off ? 1.5 : 3.0; }
    slotBrass.envMap = env; slotBrass.envMapIntensity = off ? 1.0 : 2.5;
    // cold night fill: after the click it starts lower and the eyes adapt up to the dark-state level over ~0.6 s
    const adapt = off ? smooth(remap(dOff, 0.06, 0.5)) : 0;
    const darkK = off ? lerp(0.62, 1, adapt) : 1;
    cold.color.copy(off ? coldOff : coldOn); cold.intensity = (off ? 0.5 : 0.75) * darkK;
    sheen.intensity = (off ? 0.6 : 0.4) * darkK;
    hemi.intensity = (off ? 0.16 : 0.22) * darkK;
    for (const f of fl) f.material.emissiveIntensity = (off ? 0.42 : 0.25) * darkK;
    // ---- the right foot shadow: weight shift (S14a f54), shifted from then on (shiftK overshoots a hair past 1)
    const fx = lerp(R0.x, R1.x, shiftK), fw = lerp(R0.w, R1.w, shiftK);
    footR.position.x = footX0 + (fx - R0.x); footR.scale.x = fw / R0.w;
    penR.position.x = footR.position.x; penR.scale.x = (fw + 0.18) / (R0.w + 0.18);
    // the weight coming down: the penumbra pulses darker (peak ~f 57), then stays a touch deeper than before
    const press = seg === 'a' ? flare(t, [1.8], { decay: 0.22, attack: 0.1 }) : 0;
    penMat.opacity = Math.min(0.95, 0.55 + 0.1 * kc + 0.25 * press);
    // the line light either side of the foot follows its edges (keeps the strip's light consistent)
    const inner = fx - fw / 2, outer = fx + fw / 2;
    const setSeg = (b, l, r) => { b.l.width = Math.max(0.02, r - l); b.l.position.x = (l + r) / 2; }; // (RectAreaLight power scales with its area)
    setSeg(segMid, segMidL, inner); setSeg(segRight, outer, segRightR);
    dust.update(t, 1);
    // ---- POV breathing drift (someone lying on the boards): ~2 px, slow
    const br = Math.sin(2 * Math.PI * t / 3.6 + (seg === 'b' ? 1.7 : 0));
    camera.position.copy(camBase).add(new THREE.Vector3(0.004 * noise1(t, 21, 0.5), 0.006 * br, 0));
    camera.lookAt(lookBase.x + 0.01 * noise1(t, 22, 0.4), lookBase.y + 0.008 * br, lookBase.z);
  }

  const blurAt = (t) => (seg === 'a' && t > 1.78 && t < 1.98 ? 2 : 1); // the weight shift (f 54-59)
  const update = (t, info) => { if (info && info.renderer) info.renderer.toneMappingExposure = 1.25; live.frame(t, setState, blurAt(t)); };
  update(params.time ?? (params.t != null ? (seg === 'b' ? 1.39 : 0) : 0));
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0, vignette: 0.6 }, overlay: grainOverlay(0.06, { seed: params.segment ?? 'S14' + (params.seg ?? '') }), exposure: 1.25 };
}
