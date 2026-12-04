// S03 (Part 2 story v2; B03 from its cut at 1.20 s to its end + B04 up to the cut on 'there': episode 0:05.26-0:09.55,
// one take of 4.29 s): OVER MILO'S SHOULDER into the open closet. A local three.js storyboard mockup (not AI output).
// Composition: medium, square on to the open closet (the camera looks +x across the hallway: +z = screen RIGHT = the
// living-room side, the knob edge; -z = screen LEFT = the hinge edge, the open leaf's louvers at the left edge). Over
// Milo's RIGHT shoulder: he kneels in the left foreground with his back to us (black hair, the back of his head, low
// in the bottom-left corner), his right arm (charcoal hoodie sleeve) reaching across the bottom right, holding the phone
// up in front of him: we see its screen's faint glow (it faces him); its LED is on the far side, the cold beam going
// into the closet. The closet fills the middle of the frame: the white trims, the shelf and the rod, Milo's charcoal
// parka (left), Brody's orange puffer (right), the old brown wool coat behind the parka (its hem below the parka's,
// never singled out), the back wall between the coats, the brass peephole high in its ring of cracked plaster, just
// under the rod.
// The camera sits behind the hallway's LEFT wall with its near plane past it (B5 cheat, "hide a wall", as v1's S03;
// nothing behind the camera is ever seen). Milo is cheated into the line square on to the coat gap (his S02 spot is
// 4 further up the hall): the peephole only shows (and the beam only reaches it) between the sleeves within ~6 deg of
// square on, so the phone is held right on that line (z ~ -8.3).
// Brody (S02's end: by the open leaf's free edge, his ta-da arm up toward the closet) is off frame LEFT and is not
// built here: at his real spot his raised hand would graze the left edge of this frame (params.brody = 1 shows him).
// START (S03.png, t 0 = the cut from S02, B03 1.20 s): review nice-fix: the beam low, on the coat hems and the mid back
//   wall between the parka and the puffer (was chest height, whose spill already lit the brass); the peephole above
//   it unlit (its brass at 0 until the hot core comes up), so B04's reveal is the beam landing on it. The phone's
//   screen, which faces Milo and so faces us, is dimmed to a dim slab (was a white card under the coats). Milo gets
//   B6's cold rim on hair and shoulder (mrim 14, was 7) and matte hair, so the over-the-shoulder reads.
// END (S03-end.png, t 4.29 = the cut on 'there'): the camera pushed in 10% and tilted up; the beam has climbed the back
//   wall above the coats and holds dead still on the peephole: brass, the lens, the ring of fresh cracked plaster,
//   exactly where Part 1's glint was (y 6.21, z -8.45).
// LIGHT: ONE key, Milo's cold #f4f7ff phone flashlight (soft spot from the LED, its spill, a narrow hot core that
//   comes up as it settles on the brass), Part 1's faint cold night fill from the living room and a cold rim from the
//   front-door end (rims Milo's hair and shoulder), the phone screen's faint glow on his hand. Ceiling lights OFF, the
//   front-door strip OFF, fog 0.012.
//
// CHARACTER LOCKS (SERIES_BIBLE): MILO: a young adult man as a blocky toy figure of average height. Warm tan skin.
//   Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small
//   flat line mouth (not seen here: his back is to us). Oversized plain charcoal-gray hoodie with the hood down and no
//   print. Black joggers, white socks, no shoes. BRODY: off frame.
//
// MOTION PLAN (for step 4; local seconds; episode time = 5.26 + t):
//   0.00-0.85  silence on the coats in the beam; the coats still sway a little from the door's swing (S02), settling.
//   0.85-1.65  'Just coats.' The beam drifts slowly across the coat hems (parka -> puffer and back to the gap).
//   1.65-2.15  the beam climbs the back wall from the hems past the coats (Milo's arm lifts), and lands on the peephole at 2.15
//              (B04 starts), a 3% overshoot settling by 2.3.
//   2.15-2.75  0.6 s of silence on it; the hot core comes up 1.9-2.4. Review nice-fix (step 4): as the beam lands
//              (2.15-2.45) the brass flares for ~0.3 s with Part 1's glint() look (core 0.16, halo 1.3, warm), then
//              settles to the normal brass: 'that glint was this'.
//   2.75-4.29  'And a peephole that was never there.' Dead still; cut on 'there'.
//   camera     a slow push-in, 10% of the distance to the back wall (EASE.inOut over 0-4.29), tilting up with the
//              beam from the coats to the peephole between 1.65 and 2.6.
// ANIMATION (step 4; edit/timeline.json wins over the plan above; lib/ep02v2-anim-g1.js): one segment, S03, 136 frames
//   (episode 5.267-9.800, from B03 1.207 to the cut 97 ms after 'there'; the take is now 4.533 s, was 4.29). The scene
//   is built once; update(t) plays local t. Local times (frames):
//   f0  0.000  coats-sway: the three coats swing a little on their hangers from the leaf's swing (S02) and settle by
//              ~0.85 (coatSway: zero displacement on f0, so f0 is the approved S03.png; ~2 deg, 0.95 Hz, decay 0.32).
//   f26 0.870  beam-drift ('Just'): the beam drifts across the hems: from the gap to the parka (1.25), across to the
//              puffer (1.645), each leg eased (Milo's hand trembles a little throughout).
//   f49 1.645  beam-climb (end of 'coats.'): Milo's arm lifts, the beam climbs the back wall from the puffer's hem past
//              the coats; the camera tilts up with it (1.645-2.60, eased; fix pass: smoothstep, half the old peak speed).
//   f64 2.133  beam-lands (B04 starts): the beam arrives on the brass ON this frame with a 3% overshoot (settleTo),
//              settled by 2.283 (B04 0.15); the brass flares with Part 1's glint look (warm core + halo, sized to
//              Part 1's on-screen glint: ~33 px core, ~130 px halo) peaking on f64 and gone by ~2.45; the hot core
//              comes up 1.88-2.38 (B04 0.25). Then dead still to the cut: breathing only.
//   camera     the push-in, 10% of the distance to the back wall, EASE.inOut over the whole 4.533 s take; focus
//              follows the beam's target, then the peephole as the camera tilts up.
//   idle       Milo's breathing and hand tremble run on a time base scaled by 4.29/4.533, so the first and last
//              frames keep the approved S03.png and S03-end.png poses exactly.
//   blur       2 motion-blur sub-frames over the climb and the landing (f47-f70), 1 elsewhere.
// params (still mode): { tag: ''|'end', t, cam/look/camE/lookE overrides, mx/mz/myaw (Milo), gx/gy/gy1/gz (phone grip),
//   fov, flash, hot, hotA, drop, ang0/ang1, spill, fill, rim, mrim, bounce, brass0, screen, exp, brody, report }
// params (animation, render_timeline.py): { segment: 'S03' } (+ the still-mode overrides)
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { report, aimLimb, handPos, blankPhone, phoneGlow, softSpot } from '../../lib/helpers-g4.js';
import { liveBake, EASE, remap, clamp01, lerp, breath, wobble, settleTo, glint } from '../../lib/anim-g4.js';
import { flashlightRig } from '../../lib/ep02-set.js';
import { nightFill, beamMotes } from '../../lib/ep02-open.js';
import { v2State, PEEPHOLE_CLOSET, COATS_V2, STRIP_V2, OPEN_WIDE, matteHair } from '../../lib/ep02v2-set.js';
import { nightSetV2, softBrassEnv, litMetal, kneelAt, miloPhoneHand } from '../../lib/ep02v2-s0107.js';
import { G1_TIMES, g1Segment, coatSway, flareK, subAt, liveBeamMotes, metalIntensity } from '../../lib/ep02v2-anim-g1.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DUR = 4.29;                 // the storyboard's take length (S03-end.png renders at t = DUR)
const EV = G1_TIMES.S03;
const DUR_A = EV.frames / 30;     // the timeline's take: 4.533 s (136 frames, cut 97 ms after 'there')
const LAND = EV.lands;            // 2.1333 = f64: the beam lands on the brass (B04 starts)
const T_CLIMB = [EV.climb, LAND]; // the beam climbs (after 'Just coats.'): 1.6453-2.1333
const P = PEEPHOLE_CLOSET.clone(); // (5.7, 6.21, -8.45)
const CAM_S = V(-6.0, 5.0, -8.1), LOOK_S = V(5.0, 4.5, -8.45);
const LOOK_E = V(5.7, 5.55, -8.48);
const PUSH = 0.10;
export const TADA = V(1.5, 1.1, 0.0); // Brody's ta-da arm aim (from his left shoulder), as S02's end
const FOV = 38, NEAR = 2.5;       // near plane past the hallway's left wall (x -3.6)
const CAM_E = CAM_S.clone().lerp(V(5.7, CAM_S.y, -8.45), PUSH);
export const CAMERA = { pos: [CAM_S.x, CAM_S.y, CAM_S.z], target: [LOOK_S.x, LOOK_S.y, LOOK_S.z], fov: FOV, label: "Over Milo's shoulder into the open closet (camera behind the hidden left wall): the coats in the beam -> the beam on the back-wall peephole (push-in 10%, tilt up)" };

// the beam's target over the take
// review nice-fix: the beam starts low, on the coat hems and the mid back wall (was chest height, y 4.2-4.7, whose
// spill already lit the brass), so the peephole sits in shadow until the beam climbs to it
// step 4: 'Just coats.' drifts it from the gap to the parka (screen left, -z) and across to the puffer (screen right,
// +z); the climb then brings it back over the gap and up onto the brass (3% overshoot, settled 0.15 s after landing)
const BEAM_KEYS = [
  [0.0, V(4.8, 3.1, -8.55)],
  [EV.drift, V(4.8, 3.1, -8.55)],
  [1.25, V(4.75, 3.25, -8.95)],
  [EV.climb, V(4.75, 3.45, -8.15)],
];
const BEAM_TOP = V(P.x, P.y + 0.02, P.z);
function beamAt(t) {
  if (t >= EV.climb) {
    const k = settleTo(t, EV.climb, LAND, { over: 0.03, settle: 0.15 });
    return BEAM_KEYS[BEAM_KEYS.length - 1][1].clone().lerp(BEAM_TOP, k);
  }
  let i = 0; while (t > BEAM_KEYS[i + 1][0]) i++;
  const [t0, a] = BEAM_KEYS[i], [t1, b] = BEAM_KEYS[i + 1];
  return a.clone().lerp(b, EASE.inOut(remap(t, t0, t1)));
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const seg = g1Segment(params);    // 'S03' when render_timeline.py animates it; null = a storyboard still
  const t = params.t ?? (tag === 'end' ? DUR : 0);
  const st = t < 2.15 ? v2State('B03', 1.2 + t) : v2State('B04', t - 2.15);
  const scene = new THREE.Scene();
  const { apt, env } = nightSetV2(renderer, scene, st, { fog: 0.012, hemi: 0.22, env: 0.2 });
  const ud = apt.userData;
  if (ud.voidBox) ud.voidBox.visible = false;
  ud.contents.visible = true;
  apt.userData.apply(st);

  // ---------------------------------------------------------------- Milo (kneeling, back to the lens, right foreground)
  const milo = makeMilo(); scene.add(milo);
  matteHair(milo); // review fix (hair highlights): the fringe stays black
  const mr = milo.userData.rig;
  setFace(milo, FACE_VARIANTS.miloScared);
  const SPOT = { x: params.mx ?? -0.6, z: params.mz ?? -9.1, rotY: Math.PI / 2 + (params.myaw ?? 0.0) };
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: params.screen ?? 0.1 }); // review nice-fix: dim (was 0.7): a dim slab, not a white card under the coats
  let bt = beamAt(t), climb = 0;
  // T: the take's local time (events); tau: the idle time base (breathing, tremble)
  function poseMilo(T, tau) {
    climb = EASE.inOut(remap(T, T_CLIMB[0], T_CLIMB[1]));
    kneelAt(milo, SPOT, { lean: -0.16 - 0.06 * climb });
    breath(milo, tau, { amt: 1.0, rate: 1.4, seed: 0.3 });
    milo.updateMatrixWorld(true);
    bt = beamAt(T);
    // head: on the beam (small turn; he looks up with it)
    const headW = mr.head.getWorldPosition(V(0, 0, 0));
    const want = Math.atan2(-(bt.z - headW.z), bt.x - headW.x) - (SPOT.rotY - Math.PI / 2);
    mr.head.rotation.set(-0.05 - 0.22 * climb, Math.max(-0.35, Math.min(0.35, want * 0.6)), 0);
    milo.updateMatrixWorld(true);
    // LEFT arm: hand on his knee
    const shL = mr.armL.getWorldPosition(V(0, 0, 0));
    aimLimb(mr.armL, shL.clone().add(V(0.55, -1.0, -0.15)));
    // RIGHT arm: the phone out at arm's length toward the closet, lifting as the beam climbs
    const shR = mr.armR.getWorldPosition(V(0, 0, 0));
    const grip = shR.clone().add(V(params.gx ?? 1.5, lerp(params.gy ?? 0.9, params.gy1 ?? 1.3, climb), params.gz ?? -0.6)).add(V(0, 0.012 * wobble(tau, 5, 7), 0.012 * wobble(tau, 6, 8)));
    miloPhoneHand(milo, phone, grip, bt, { twist: 0.3 });
  }
  poseMilo(t, t);
  scene.add(phone);
  phoneGlow(phone, { rect: 1.2, point: 0.8, dist: 2.2 });

  // ---------------------------------------------------------------- Brody (S02's end pose, held: just off frame left)
  // (= S02.js poseBrodyEnd: by the open leaf's free edge, turned to Milo, the ta-da arm up and out at the closet)
  const brody = makeBrody({ sandals: false }); if (params.brody) scene.add(brody); // off frame left: not built (see the header)
  const br = brody.userData.rig;
  brody.position.set(params.bx ?? -0.3, 0, params.bz ?? -10.2); brody.rotation.set(0, params.byaw ?? -0.3, 0);
  pose(brody, { body: [-0.06, 0, 0.05], head: [0.04, -0.28, 0.06], legL: [0.12, 0, 0.06], legR: [-0.1, 0, -0.04], armR: [0, 0, 0], armL: [0, 0, 0] });
  br.body.position.set(0, 0, 0);
  brody.updateMatrixWorld(true);
  aimLimb(br.armL, br.armL.getWorldPosition(V(0, 0, 0)).add(params.taDa ? V(...params.taDa) : TADA), 0.4);
  aimLimb(br.armR, br.armR.getWorldPosition(V(0, 0, 0)).add(V(0.55, -0.85, 0.55)), -0.2); // as S02's end
  brody.updateMatrixWorld(true);

  // ---------------------------------------------------------------- light
  const flashK = params.flash ?? 1;
  // the main pool sits a little under the lens once it climbs (its top edge would light the wall over the rod), the
  // narrow hot core right on the brass
  const mainTarget = () => bt.clone().add(V(0, -(params.drop ?? 0.6) * climb, 0));
  const beamAngle = () => lerp(params.ang0 ?? 0.24, params.ang1 ?? 0.14, climb);
  let btMain = mainTarget();
  const fl = flashlightRig(scene, phone, { target: btMain, intensity: 18 * flashK, angle: beamAngle(), penumbra: 0.85, spill: params.spill ?? 0.12,
    coneOpts: { radius: 0.34, strength: 0.06, length: 1.2 } });
  fl.update(btMain);
  const hotAt = (T) => EASE.inOut(remap(T, 1.88, 2.383)); // the hot core is up by B04 0.25
  let hotK = hotAt(t);
  const hot = softSpot(scene, { color: 0xf8faff, intensity: (params.hot ?? 34) * hotK, distance: 30, angle: params.hotA ?? 0.075, penumbra: 0.6, decay: 1.45, pos: fl.ledPos.clone(), target: bt.clone(), mapSize: 1024 });
  nightFill(scene, { fillPos: V(-2.8, 6.6, -3.2), fillAt: V(2.5, 3.0, -9.0), fill: params.fill ?? 1.1, rimPos: V(-1.5, 8.4, -12.8), rimAt: V(-1.4, 3.2, -7.6), rim: params.rim ?? 12 });
  // a cold rim on Milo's hair and shoulder from the front-door end (separates him from the dark hallway floor)
  const mrim = new THREE.SpotLight(0x8aa8e8, params.mrim ?? 14, 10, 0.4, 0.9, 1.5); // review nice-fix: 7 -> 14 (B6's 10-22), so the over-the-shoulder reads
  mrim.position.set(SPOT.x + 0.6, 6.8, SPOT.z - 3.4); mrim.target.position.set(SPOT.x, 3.0, SPOT.z); scene.add(mrim, mrim.target);
  // the lit closet bounces a little cold light back out (the white walls in the beam)
  const bounce = new THREE.PointLight(0xb8c8ee, params.bounce ?? 2.2, 6, 1.6); bounce.position.set(3.3, 4.6, -8.5); scene.add(bounce);
  env && litMetal(scene, env, 2.5);
  // the brass in the beam: it mirrors the lit hall behind the lens (the beam's source side)
  const brassAt = (k) => lerp(params.brass0 ?? 0, 1.6, k);
  litMetal(ud.closetPeephole, softBrassEnv(renderer, { dir: [-1, -0.15, 0.05], panel: 1.6, room: 0x10141c }), brassAt(hotK)); // review nice-fix: brass0 0 (was 0.45): the peephole stays dark until the beam lands

  // ---------------------------------------------------------------- camera
  const camS = params.cam ? V(...params.cam) : CAM_S, lookS = params.look ? V(...params.look) : LOOK_S;
  const camE = params.camE ? V(...params.camE) : CAM_E, lookE = params.lookE ? V(...params.lookE) : LOOK_E;
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, NEAR, 200);
  let kt = 0;
  function poseCamera(T, dur) {
    const k = params.push ?? EASE.inOut(remap(T, 0, dur));
    // fix pass (step 4 look review): in the animation the tilt eases with smoothstep (peak ~14 px/frame) instead of the
    // cubic in-out (peak ~28 px/frame, and it seemed to start 4 frames late); same window 1.645-2.60, near-identical at
    // the beam's landing (f64: 0.517 vs 0.520). Stills keep the cubic (their kt is 0 or 1 either way).
    kt = (seg ? EASE.smooth : EASE.inOut)(remap(T, EV.climb, 2.6));
    camera.position.copy(camS).lerp(camE, k);
    camera.lookAt(lookS.clone().lerp(lookE, params.tilt ?? kt));
    camera.updateMatrixWorld(true);
  }
  poseCamera(t, DUR);
  const motes = seg ? null : beamMotes(scene, camera, fl.ledPos.clone(), bt.clone(), { n: 80, box: [[-0.5, 5.6], [2.0, 6.6], [-9.3, -6.9]], angle: 0.26, size: [0.006, 0.015], opacity: 0.55 });
  const liveMotes = seg ? liveBeamMotes(scene, camera, { n: 80, box: [[-0.5, 5.6], [2.0, 6.6], [-9.3, -6.9]], angle: 0.26, size: [0.006, 0.015], opacity: 0.55 }) : null;

  const stripEnds = (() => { const a = STRIP_V2.rotY, dx = Math.cos(a) * 0.75, dz = -Math.sin(a) * 0.75; return [V(STRIP_V2.x - dx, 0.02, STRIP_V2.z - dz), V(STRIP_V2.x + dx, 0.02, STRIP_V2.z + dz)]; })();
  report(params, camera, W, H, { peephole: P, beam: bt, led: fl.ledPos.clone(), miloHead: mr.head.getWorldPosition(V(0, 0, 0)), phone: phone.position.clone(),
    brodyHead: brody.userData.rig.head.getWorldPosition(V(0, 0, 0)), brodyTaDa: handPos(br.armL), brodyShR: br.armR.getWorldPosition(V(0, 0, 0)), brodyHandR: handPos(br.armR), parka: V(COATS_V2.milo.x, 4.5, COATS_V2.milo.z), puffer: V(COATS_V2.brody.x, 4.5, COATS_V2.brody.z),
    closetTop: V(3.6, 7.8, -8.6), closetHingeFloor: V(3.6, 0, -10.1), closetKnobFloor: V(3.6, 0, -7.1), stripA: stripEnds[0], stripB: stripEnds[1] });
  const focusAt = () => bt.clone().lerp(P, kt); // the beam's target on the coats -> the peephole (stills: kt 0 / 1)
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(seg ? focusAt() : (lerp(0, 1, kt) > 0.5 ? P : bt)), aperture: 0.0006, maxblur: 0.006 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.86 } });

  // ---------------------------------------------------------------- animation (step 4)
  // Part 1's glint look on the brass as the beam lands (anim only: in the stills it is at 0, i.e. not built)
  const flare = seg ? glint(scene, V(P.x - 0.1, P.y, P.z), { core: 0.062, halo: 0.5, strength: 8, haloStrength: 0.9, billboard: true }) : null;
  const coats = [[ud.coats.milo, { out: 0.02, along: 0.035, freq: 0.95, decay: 0.32 }], [ud.coats.brody, { out: 0.025, along: -0.03, freq: 1.05, decay: 0.3 }],
    [ud.coats.brown, { out: 0.012, along: 0.02, freq: 0.88, decay: 0.34 }]];
  const brassMesh = ud.closetPeephole;
  function setState(T) {
    const tau = T * (DUR / DUR_A); // idle time base: f0 = the S03.png pose, the cut = the S03-end.png pose
    for (const [c, o] of coats) if (c) coatSway(c, T, 0, o);
    poseMilo(T, tau);
    btMain = mainTarget();
    const a = beamAngle();
    fl.spot.angle = a; if (fl.spill) fl.spill.angle = Math.min(1.2, a * 1.9);
    fl.update(btMain);
    hotK = hotAt(T);
    hot.intensity = (params.hot ?? 34) * hotK;
    hot.position.copy(fl.ledPos); hot.target.position.copy(bt); hot.target.updateMatrixWorld();
    metalIntensity(brassMesh, brassAt(hotK));
    poseCamera(T, DUR_A);
    flare.set(flareK(T, LAND, { rise: 0.05, decay: 0.09 }), camera);
    liveMotes(3.0 + tau, fl.ledPos, bt);
    if (live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(focusAt());
  }
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.58 }, exposure: params.exp ?? 1.2,
    update(tt) {
      if (!seg) { motes(3.0 + t); live.frame(t, () => {}, 1); return; } // still mode: the approved storyboard frame
      live.frame(tt, setState, subAt(tt, [[47, 70, 2]]));
    },
  };
}
