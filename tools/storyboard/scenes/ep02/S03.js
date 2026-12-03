// S03 (B03 0:03.10-0:05.36, 68 frames = 2.267 s): MEDIUM from behind Milo's right shoulder, in the hallway facing the
// closet (+x); static on the door's swing, then a slow push-in (~10%) toward the back wall once the beam settles.
// Story: B03 "Just coats. And a peephole that wasn't there." Opens on Part 1's freeze, glint and all: the brass glint
// high between the slats blinks shut (Part 1's 3-frame dip) and never comes back; the latch gives; Brody (orange
// wristband on the knob) flings the slatted door wide with a big ta-da arm; Milo, kneeling behind, lowers his reaching
// hand, then leans in after his beam, which sweeps the three coats and settles on the small brass peephole in its ring
// of cracked plaster on the back wall.
// Approved composition: Milo kneels in the left foreground, back to us (his black hair, charcoal hoodie shoulder);
// the white slatted closet fills the middle of the frame square on (looking +x: +z = screen right, so the knob edge is
// screen right and the hinge edge screen left; the door swings out toward the front door, frame left).
// START (S03.png, t = 0): the closet SHUT, Part 1's black void behind the slats; the brass glint high between two
//   slats; Brody (barefoot, off frame right) from behind at Part 1's spot, his RIGHT hand with the bright orange
//   wristband on the small brass knob, wrist half-turned; Milo frozen mid-reach (left arm up toward Brody, an arm's
//   length short), his phone low in his right hand, its beam on the slats by Brody's hand.
// END (S03-end.png, t = 2.267): the door swung wide (OPEN_WIDE, 103 deg) out toward frame left; inside: the rod, Milo's
//   charcoal parka (left), Brody's bright orange puffer (right), and at the back, on a wall hook behind the parka, an
//   old brown wool coat that isn't theirs. Milo leans in, phone arm out, the beam settled on the brass peephole between
//   the parka and the puffer. Brody has flung the door wide and stepped back out of frame right. The torn rule-eight
//   strip lies front-up on the boards by the closet's knob edge (~y 1565). ~10% pushed in, tilted a few degrees down.
//   Step-4 polish (asked for): the beam now has a HOT SPOT (a narrow core inside the soft pool) that settles ON the
//   peephole, so the brass and its plaster ring read on a phone (core intensity 24: brighter would wash the brass and
//   the cracked ring out to a pale blob).
// LIGHT: ONE key, Milo's phone flashlight (cold #f4f7ff spot from the LED on the phone's back, 2048 px shadows, plus
//   its narrow hot core), faint cold night fill from the living room, a cold rim from the front-door end. Ceiling
//   lights OFF, the front-door strip OFF. Fog 0.012.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with
//   a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
//
// ANIMATION PLAN (local frames, 30 fps; events from edit/timeline.json)
//   f0             = the approved still S03.png (Part 1's freeze): glint full, door shut, Brody's wrist half-turned.
//   f1 glint-shut  the glint's 3-frame dip: f1 25%, f2 0%, f3 30%, then dark for good from f4 (whole-frame switch).
//   f0-f4          Brody's wrist finishes the turn (-1.20 -> -1.50 rad about the forearm, eased), the hand pinned on
//                  the knob; Milo frozen mid-reach, his reaching hand and phone trembling (~8 Hz, 0.012).
//   f4 latch       the latch gives: the leaf kicks a hair (0.02 rad, full ON f4, then rides into the swing).
//   f4-f20 swing   door-swing (event f5): Brody YANKS the door (accelerating f4-f6.4, his hand on the knob, his body
//                  pulled with it), lets go at f6.4 and the door COASTS to fully open: 0 -> OPEN_WIDE (-1.8 rad) x1.04,
//                  reached ON f20 ('hangers'), then settles back to -1.8 by ~f27 (4% overshoot). Peak speed ~0.23 rad
//                  per frame at f6.4 (mb 8). The camera stays put through the swing.
//   f6.4-f16       the ta-da: Brody's released arm sweeps up and out to his right (wrist untwisting) while he steps
//                  back toward the living room; the arm leaves frame right by ~f12 (hidden from f18, fully off frame).
//   f6-f20         Milo lowers his reaching hand to his knee (eased), his head follows the door.
//   f5             the closet interior switches from Part 1's void to the real interior as the leaf starts to move
//                  (the slat gaps are near-black either way; see the step-4 check).
//   f20 hangers    the coats on the rod jolt a little (0.03 rad out, full ON f20, one-sided ring at 8 Hz) and swing
//                  (1.1 Hz, 0.035 rad, decaying ~0.5 s), each with its own phase; settled by the end.
//   f9-f27 beam    Milo's beam (and its hot core) sweeps into the closet: the orange puffer (f13), across to the
//                  charcoal parka (f18), up to the brown coat's shoulders above it (f22), and SETTLES ON THE PEEPHOLE ON
//                  f27 (beam-settles; 3% overshoot settling by f32). The key's angle tightens 0.34 -> 0.26 and its
//                  intensity rises 16 -> 24 as it goes in; the spill off the slats onto Brody crossfades to the
//                  bounce off the lit back wall (f8-f27).
//   f20-f46        Milo leans in after his beam: a knee-shuffle 0.5 toward the closet (two small hip bobs), torso lean
//                  -0.12 -> -0.32, phone arm out to shoulder height square on to the coat gap (z -8.62).
//   f27-f67 push   the slow push-in (~10% of the distance, EASE.inOut), tilting a few degrees down, focus following
//                  the back wall; before f27 the focus is on Brody's hand/knob, then pulled to the coats f20-f30.
//   f56 "there"    (no event) Milo's leaning settles, the beam steady on the peephole.
//   blinks         none (Milo's back is to the lens; Brody never blinks).
//   mb             f0-f4 2, f5-f12 8 (the yank, release and fastest swing), f13-f20 4, f21-f32 3 (beam settle, coats),
//                  f33-f67 2 (push-in, lean).
// params (still mode): { tag: ''|'end', t (local s; default 0 / 2.267 for 'end'), glint (0..1 override) }
// params (animate.js / render_timeline): { segment: 'S03', dur, fps }
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, OPEN_WIDE, STRIP_CLOSET, flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, aimPhone, nightFill, beamMotes, reachTo, poolEnv, litBrass, swingCoat } from '../../lib/ep02-open.js';
import { aimLimb, handPos, kneel, report, debugCamera, softSpot } from '../../lib/helpers-g4.js';
import { liveBake, glint, splitWrist, EASE, remap, clamp01, lerp, frameOf, swing, breath, track } from '../../lib/anim-g4.js';
import { F, ring, rattle, tremble, flingCurve, settleTail, subframes } from '../../lib/ep02-anim-open.js';

const DUR = 2.2667;
const P = CLOSET.peephole;
// The hallway is only 7.2 wide, so the camera sits 2.4 behind the hallway's LEFT wall (x -3.6) with its near plane
// past the wall (B5 cheat: "hide a wall"; nothing behind the camera is ever seen).
const CAM_S = new THREE.Vector3(-6.0, 4.3, -8.85), LOOK_S = new THREE.Vector3(4.0, 3.55, -8.6);
const CAM_E = new THREE.Vector3(-5.05, 3.95, -8.35), LOOK_E = new THREE.Vector3(5.0, 2.45, -8.45);
const FOV = 54, NEAR = 2.55;
export const CAMERA = { pos: [CAM_S.x, CAM_S.y, CAM_S.z], target: [LOOK_S.x, LOOK_S.y, LOOK_S.z], fov: FOV, label: 'Medium OTS behind Milo (camera behind the hidden left wall): shut closet + glint -> door wide, beam on the peephole (push-in 10%)' };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const T_LATCH = F(4), T_REL = F(6.4), T_OPEN = F(20), T_SETTLE = F(27);
// the door: yanked (accelerating) f4 -> f6.4, released, coasting to fully open (x1.04) ON f20, settling back to -1.8
function doorAngle(t) {
  const kick = -0.02 * ring(t, T_LATCH, { amp: 1, freq: 6, decay: 0.05, depth: 0.5 }) * (1 - clamp01((t - T_LATCH) / 0.1));
  if (t <= T_LATCH) return kick;
  const a = (T_REL - T_LATCH) / (T_OPEN - T_LATCH);
  if (t <= T_OPEN) return OPEN_WIDE * 1.04 * flingCurve(remap(t, T_LATCH, T_OPEN), a) + kick;
  return OPEN_WIDE * (1 + 0.04 * (settleTail(t, T_OPEN, { over: 1, settle: 0.24 }) - 1)) ;
}
// the beam's target path (world): slats by Brody's hand -> puffer -> parka -> brown coat's shoulders -> the peephole
const BEAM_KEYS = [
  [0, [3.45, 3.7, CLOSET.z + 0.35]],
  [F(9), [3.6, 3.75, CLOSET.z + 0.45]],
  [F(13), [4.6, 4.55, -7.75], 'inOut'],
  [F(18), [4.62, 4.75, -9.35], 'inOut'],
  [F(22), [5.25, 6.05, -9.55], 'inOut'],
  [F(27), [P.x, P.y + 0.05, P.z], 'out'],
];

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const animated = !!params.segment;
  const end = params.tag === 'end';
  const tStill = params.t ?? (end ? DUR : 0);
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0.012, hemi: 0.24, env: 0.2 });
  // the real interior is built (the door opens in this shot); Part 1's void box is switched per frame
  const apt = buildSet(scene, 'B03', { ceilingLights: true, interior: 'real' });
  const ud = apt.userData;
  if (ud.voidBox) { ud.voidBox.scale.z = 2.09 / 2.5; ud.voidBox.position.z = -1.045; } // as makeApartment2's 'dark' mode
  const setInterior = (dark) => { if (ud.voidBox) ud.voidBox.visible = dark; ud.contents.visible = !dark; };
  // Part 1 S20's storyboard cheat, kept for continuity: a slightly bigger knob whose brass reads under direct light
  ud.knob.material = new THREE.MeshPhysicalMaterial({ color: 0xc29a45, metalness: 0.55, roughness: 0.38, clearcoat: 0.4 });
  ud.knob.scale.setScalar(1.8);
  const coats = ud.coats;
  const kp = new THREE.Vector3();
  const knobAt = (ang) => { ud.hinge.rotation.y = ang; ud.hinge.updateMatrixWorld(true); return ud.knob.getWorldPosition(kp); };
  knobAt(0);
  const kp0 = kp.clone();

  // ---------------------------------------------------------------- Brody (off frame right; his arm reaches the knob)
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  const wrist = splitWrist(br.armR, -0.6);
  setFace(brody, FACE_VARIANTS.brody);
  const BRODY0 = V(params.bx ?? 1.35, 0, params.bz ?? -5.85);
  const gripOff = V(-0.2, params.gy ?? 0.3, params.gz ?? 0.22); // grips from above-right: the brass peeks out below-left
  const basePose = () => { brody.rotation.y = Math.PI + (params.byaw ?? 0.32); br.body.position.set(0, 0, 0); pose(brody, { armL: [0.05, 0, 0.12], head: [0.12, -0.35, 0.06], body: [0.06, 0, 0], legR: [-0.05, 0, 0], legL: [0.07, 0, 0] }); };
  // the release state (solved once): root + hand at the moment he lets go
  basePose(); brody.position.copy(BRODY0); brody.updateMatrixWorld(true);
  const gripAt = (ang) => knobAt(ang).clone().add(gripOff);
  reachTo(brody, br.armR, gripAt(doorAngle(T_REL)), { twist: -0.35 });
  const ROOT_REL = brody.position.clone();
  const HAND_REL = handPos(br.armR);
  const ROOT_EXIT = ROOT_REL.clone().add(V(-0.35, 0, 2.3));
  // the ta-da: the arm sweeps up and out to his right (+x side, toward the opened closet) and back (+z)
  const TADA = HAND_REL.clone().add(V(0.45, 2.0, 0.55));
  function poseBrody(tt) {
    basePose();
    if (tt <= T_REL) { // hand on the knob: the body is pulled with the yank
      brody.position.copy(BRODY0); brody.updateMatrixWorld(true);
      reachTo(brody, br.armR, gripAt(doorAngle(tt)), { twist: -0.35 });
      const turn = lerp(1.2, 1.5, EASE.inOut(remap(tt, 0, T_LATCH)));
      wrist.rotation.set(0, -turn, 0);
      breath(brody, tt, { amt: 0.5, rate: 3.0, seed: 2.2 });
    } else {
      const k = EASE.inOut(remap(tt, F(8), F(20)));
      brody.position.copy(ROOT_REL).lerp(ROOT_EXIT, k);
      br.body.rotation.x = 0.06 - 0.1 * Math.sin(Math.PI * clamp01(k * 1.3)); // the fling pulls him upright
      brody.updateMatrixWorld(true);
      const a = EASE.out(remap(tt, T_REL, F(12)));
      const tgt = HAND_REL.clone().lerp(TADA, a).add(brody.position.clone().sub(ROOT_REL));
      aimLimb(br.armR, tgt, -0.35 + 0.5 * a);
      wrist.rotation.set(0, -lerp(1.5, 0.2, a), 0);
    }
    brody.visible = !animated || tt < F(22) || params.showBrody;
  }

  // ---------------------------------------------------------------- Milo (kneeling, back to the lens)
  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  setFace(milo, FACE_VARIANTS.miloScared);
  const M0 = { x: -1.4, z: -9.5, lean: -0.12, yaw: params.myaw ?? -0.12 }, M1 = { x: -0.9, z: -9.5, lean: -0.32, yaw: -0.04 };
  const frame = (yaw) => ({ fwd: V(Math.cos(yaw), 0, -Math.sin(yaw)), side: V(Math.sin(yaw), 0, Math.cos(yaw)) }); // his front, his right
  const placeMilo = (m) => { kneel(milo, { lean: m.lean }); milo.position.x = m.x; milo.position.z = m.z; milo.rotation.y = Math.PI / 2 + m.yaw; milo.updateMatrixWorld(true); };
  // start targets
  const REACH = V(params.rx ?? 1.1, params.ry ?? 5.5, params.rz ?? -8.0);
  let f0 = frame(M0.yaw);
  const mp0 = V(M0.x, 0, M0.z);
  const PH0 = mp0.clone().addScaledVector(f0.fwd, 1.2).addScaledVector(f0.side, 1.05).setY(1.95).addScaledVector(f0.fwd, -0.05).add(V(0, 0.05, 0));
  // the door swings out at him: he snatches the phone hand back to his chest (f4-f9) so the leaf's edge clears it
  const PHB = mp0.clone().addScaledVector(f0.fwd, 0.35).addScaledVector(f0.side, 0.9).setY(2.3);
  // end targets (the step-3 solve: the LED square on to the coat gap, z ~ -8.62)
  placeMilo(M1);
  const f1 = frame(M1.yaw), mp1 = V(M1.x, 0, M1.z);
  const ph1 = mp1.clone().addScaledVector(f1.fwd, 1.75).addScaledVector(f1.side, 0.85).setY(params.py ?? 2.35);
  for (let i = 0; i < 12; i++) { aimLimb(mr.armR, ph1.clone().addScaledVector(f1.fwd, -0.12), 0.3); ph1.z += 0.6 * ((params.pz ?? -8.62) - handPos(mr.armR, -0.15).z); }
  const PH1 = ph1.clone().addScaledVector(f1.fwd, -0.12);
  const KNEE = mp1.clone().addScaledVector(f1.fwd, 0.55).addScaledVector(f1.side, -1.15).setY(1.3);
  const KNEE0 = mp0.clone().addScaledVector(f0.fwd, 0.55).addScaledVector(f0.side, -1.15).setY(1.3);
  const beamTarget = new THREE.Vector3(), phonePos = new THREE.Vector3(), headW = new THREE.Vector3();
  function beamAt(tt) {
    const v = track(BEAM_KEYS.map(([t, p, e]) => [t, p, e]), tt);
    beamTarget.set(v[0], v[1], v[2]);
    if (tt > F(27)) { // a 3% overshoot past the peephole (toward +z/up, the way it came from... settles by f32)
      const d = tt - F(27);
      beamTarget.z += 0.05 * Math.exp(-d / 0.06) * Math.sin(Math.PI * clamp01(d / 0.17));
      beamTarget.y -= 0.03 * Math.exp(-d / 0.06) * Math.sin(Math.PI * clamp01(d / 0.17));
    }
    return beamTarget;
  }
  function poseMilo(tt) {
    const lk = EASE.inOut(remap(tt, F(20), F(46)));
    const m = { x: lerp(M0.x, M1.x, lk), z: M0.z, lean: lerp(M0.lean, M1.lean, lk), yaw: lerp(M0.yaw, M1.yaw, lk) };
    placeMilo(m);
    mr.head.rotation.set(0, 0, 0);
    mr.body.position.y += 0.035 * Math.abs(Math.sin(2 * Math.PI * clamp01(remap(tt, F(22), F(44))))); // two knee-shuffles
    breath(milo, tt, { amt: 1.2, rate: 1.4, seed: 0.3 });
    // head: follows the door, then the beam (small turns; his back is to the lens)
    milo.updateMatrixWorld(true);
    mr.head.getWorldPosition(headW);
    const bt = beamAt(tt);
    const want = Math.atan2(-(bt.z - headW.z), bt.x - headW.x) - m.yaw;
    mr.head.rotation.y += clamp01(remap(tt, F(4), F(14))) * Math.max(-0.35, Math.min(0.35, want * 0.55));
    mr.head.rotation.x += -0.12 * clamp01(remap(tt, F(15), F(27))) * EASE.inOut(remap(tt, F(15), F(27)));
    milo.updateMatrixWorld(true);
    const trm = tremble(tt, 4, 8).multiplyScalar(0.012);
    // LEFT (reaching) arm: frozen mid-reach, lowered to his knee f6-f20
    const rk = EASE.inOut(remap(tt, F(6), F(20)));
    aimLimb(mr.armL, REACH.clone().add(trm).lerp(KNEE0.clone().lerp(KNEE, lk), rk), 0);
    // RIGHT arm: the phone low -> out at shoulder height toward the coat gap
    const bk = EASE.out(remap(tt, F(4), F(9))), pk = EASE.inOut(remap(tt, F(19), F(44)));
    aimLimb(mr.armR, PH0.clone().lerp(PHB, bk).lerp(PH1, pk).addScaledVector(trm, 0.8), 0.3);
    milo.updateMatrixWorld(true);
    phonePos.copy(handPos(mr.armR, -0.15));
  }

  // ---------------------------------------------------------------- the phone + light
  poseMilo(0);
  const phone = phoneAt(scene, phonePos, beamAt(0), { intensity: 1.2 });
  const fl = flashlightRig(scene, phone, { target: beamAt(0), intensity: params.flash ?? 16, angle: 0.34, penumbra: 0.85, spill: 0.25,
    coneOpts: { radius: 0.4, strength: 0.07, length: 1.3 } });
  // the beam's hot core (a real flashlight has one): narrow, so the brass peephole reads once it settles there
  const hot = softSpot(scene, { color: 0xf8faff, intensity: 0, distance: 30, angle: 0.05, penumbra: 0.6, decay: 1.45, pos: fl.ledPos.clone(), target: beamAt(0).clone(), mapSize: 1024 });
  // the screen's faint glow on his hand (the screen faces him, away from us)
  const scr = new THREE.PointLight(0x9fc4ff, 1.2, 1.6, 2); scene.add(scr);

  // ---------------------------------------------------------------- night fill + rims
  nightFill(scene, { fillPos: V(-2.8, 6.6, -3.2), fillAt: V(2.5, 3.0, -9.0), fill: 1.8, rimPos: V(-1.5, 8.4, -12.8), rimAt: V(1.0, 4.0, -7.6), rim: 14 });
  const mrim = new THREE.SpotLight(0x8aa8e8, 12, 10, 0.4, 0.9, 1.5);
  scene.add(mrim, mrim.target);
  const bounce = new THREE.PointLight(0xb8c8ee, 0, 6, 1.6); bounce.position.set(3.2, 4.2, -7.6); scene.add(bounce);
  const kick = new THREE.SpotLight(0xe8eeff, 9, 7, 0.34, 1.0, 1.6);
  kick.position.copy(kp0).add(V(-3.0, 1.6, 0.6)); kick.target.position.copy(kp0); scene.add(kick, kick.target);

  // ---------------------------------------------------------------- Part 1's glint (it blinks shut, never back)
  const gl = glint(scene, CLOSET.glintP1, { core: 0.07, halo: 0.55, strength: 7, haloStrength: 0.8, billboard: true });
  finishSet(scene, env);
  litBrass(ud.peephole, poolEnv(renderer, { dir: [-1, -0.15, 0] }), 1.0);

  const camera = new THREE.PerspectiveCamera(FOV, W / H, NEAR, 200);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), P, { n: 90, box: [[-0.2, 5.6], [2.0, 5.4], [-9.4, -7.6]], angle: 0.3, size: [0.006, 0.016], opacity: 0.6 });
  const GL = [1, 0.25, 0, 0.3];
  const focusPt = new THREE.Vector3();
  function setState(tt) {
    // camera: put through the swing, the slow push-in from beam-settles
    const push = EASE.inOut(remap(tt, T_SETTLE, DUR));
    camera.position.copy(CAM_S).lerp(CAM_E, push);
    camera.lookAt(new THREE.Vector3().copy(LOOK_S).lerp(LOOK_E, push));
    camera.updateMatrixWorld(true);
    // the door + interior
    const ang = doorAngle(tt);
    knobAt(ang);
    setInterior(animated ? frameOf(tt, fps) < 5 : tt < 0.5);
    // the glint: full, the 3-frame dip f1-f3, then gone
    const f = frameOf(tt, fps);
    gl.set(params.glint ?? (animated ? (f < 4 ? GL[Math.max(0, f)] : 0) : (tt < 0.5 ? 1 : 0)), camera);
    // coats: the hangers jolt as the door hits fully open, then swing and settle
    const j = ring(tt, T_OPEN, { amp: 0.03, freq: 8, decay: 0.08, depth: 0.5 });
    swingCoat(coats.milo, { out: j + swing(tt, T_OPEN, { amp: 0.035, freq: 1.1, decay: 0.5 }), along: rattle(tt, T_OPEN, { amp: 0.012, freq: 9, decay: 0.07 }) });
    swingCoat(coats.brody, { out: 0.8 * j + swing(tt, T_OPEN + 0.03, { amp: 0.03, freq: 1.2, decay: 0.5 }), along: rattle(tt, T_OPEN, { amp: -0.012, freq: 10, decay: 0.07 }) });
    swingCoat(coats.brown, { out: 0.4 * j + swing(tt, T_OPEN + 0.06, { amp: 0.015, freq: 0.95, decay: 0.5 }) });
    // figures
    poseBrody(tt);
    poseMilo(tt);
    const bt = beamAt(tt);
    aimPhone(phone, phonePos, bt);
    const ink = EASE.inOut(remap(tt, F(9), F(27))); // the beam goes in: tighter, brighter; the hot core comes up
    fl.spot.angle = lerp(0.34, 0.26, ink); fl.spot.intensity = lerp(16, 24, ink) * (params.flashK ?? 1);
    if (fl.spill) fl.spill.intensity = lerp(16 * 0.25, 24 * 0.16, ink);
    fl.update(bt);
    hot.position.copy(fl.ledPos); hot.target.position.copy(bt); hot.target.updateMatrixWorld();
    hot.intensity = (params.hotI ?? 24) * EASE.inOut(remap(tt, F(13), F(22))); // 24: a brighter pool on the brass that keeps its gold and the cracked ring (40 washed them out) // after the leaf has swung clear of the beam
    scr.position.copy(phonePos).add(V(-0.3, 0.1, 0));
    kick.intensity = 9 * (1 - EASE.inOut(remap(tt, F(6), F(18))));
    bounce.intensity = 5 * EASE.inOut(remap(tt, F(10), F(27)));
    const mx = milo.position.x, mz = milo.position.z;
    mrim.position.set(mx + 1.0, 6.8, mz - 3.2); mrim.target.position.set(mx, 3.0, mz); mrim.target.updateMatrixWorld();
    mupd(3.1 + tt);
    if (live && live.bokehPass) {
      const fk = EASE.inOut(remap(tt, F(18), F(30)));
      focusPt.copy(kp0).lerp(V(2.6, 3.8, -8.4), fk);
      live.bokehPass.uniforms.focus.value = camera.position.distanceTo(focusPt);
    }
  }
  let live = null;
  setState(tStill);
  report(params, camera, W, H, { peephole: P, glint: CLOSET.glintP1, strip: V(STRIP_CLOSET.x, 0, STRIP_CLOSET.z), miloHead: mr.head.getWorldPosition(V(0, 0, 0)), brodyHead: br.head.getWorldPosition(V(0, 0, 0)), brodyHandR: handPos(br.armR), brodyChest: br.torso.getWorldPosition(V(0, 0, 0)), knob: kp.clone(), phone: phonePos.clone(), beam: beamTarget.clone() });
  const dbg = debugCamera(scene, params, W, H, V(1, 2, -8.5), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { fps, bokeh: { focus: 8, aperture: 0.0005, maxblur: 0.005 }, bloom: { strength: 0.5, radius: 0.5, threshold: 0.86 } });
  const MB = [[0, 4, 2], [5, 12, 8], [13, 20, 4], [21, 32, 3]];
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.58 }, exposure: params.exp ?? 1.26,
    update(t) {
      const tt = animated ? t : tStill;
      if (params.clear && animated) { // xz clearance from Milo's phone hand (and reaching hand) to the swinging leaf
        setState(tt);
        const a = -ud.hinge.rotation.y, h = V(3.45, 0, -10.02), tip = V(3.45 - 3 * Math.sin(a), 0, -10.02 + 3 * Math.cos(a));
        const dseg = (p) => { const ab = tip.clone().sub(h), ap = V(p.x, 0, p.z).sub(h); const k = clamp01(ap.dot(ab) / ab.lengthSq()); return V(p.x, 0, p.z).distanceTo(h.clone().addScaledVector(ab, k)); };
        console.error(`CLEAR f${frameOf(tt, fps)} ang ${a.toFixed(2)} phoneHand ${dseg(handPos(mr.armR)).toFixed(2)} reachHand ${dseg(handPos(mr.armL)).toFixed(2)} y ${handPos(mr.armL).y.toFixed(2)}`);
      }
      live.frame(tt, setState, params.mb ?? (animated ? subframes(tt, MB, fps, 2) : 1));
    },
  };
}
