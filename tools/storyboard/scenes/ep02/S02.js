// S02 (Part 2 story v2; B03 0:04.06, the first 1.20 s of the beat, then the cut to S03): Part 1's LAST composition,
// re-rendered on the Part 2 set (ep01 scenes/ep01/S20.js, its last frame = Part 1's freeze and cover), static. A local
// three.js storyboard mockup (not AI output).
// Composition (= ep01 S20): medium-wide from the living room behind the couch, down the dark entry hallway (looking -z;
// the closet on the hallway's RIGHT wall, its knob on the living-room edge, screen right). Brody stands at the closet
// seen from behind at 3/4, barefoot, his RIGHT hand with the bright orange wristband on the small brass knob,
// half-turned. A few steps behind him Milo kneels on the floor, 3/4 to the lens, frozen mid-reach (left arm stretched
// toward Brody, an arm's length of empty air short), his phone low in his right hand, its cold flashlight beam on the
// slats. The brass glint high between two slats. The light under the front door is OFF.
// START (S02.png, t 0 = Part 1's freeze): exactly that. The '3 HOURS EARLIER' card (edit overlay) holds over it 1.0 s.
// END (S02-end.png, t 1.20 = the cut): the latch has clicked (0.35 s) and Brody has swung the slatted door wide
//   (0.35-1.2 s): it stands open into the hallway toward the front door (OPEN_WIDE, 103 deg). Brody walked it open,
//   let go at its free edge and stands there by the front door (-0.3, -10.2), turned to Milo with a big ta-da arm
//   flung out at the open closet (his printed grin; the wristband on the right wrist, now in front of his belly, clear
//   of Milo's head in frame: review nice-fix). He stays out of
//   the beam's path and out of S03's frame (S03 looks square-on into the closet from the hall's left wall). Milo, still kneeling, has lowered his
//   reaching hand and holds his phone out at arm's length: the beam pours into the closet, over Part 1's torn scrap on
//   the closet floor (review fix: the scrap now lies at STRIP_V2 (4.05, -8.8), on the threshold mid-opening, a ~50x35 px
//   torn yellow piece in the beam's pool at ~(860, 1110); its far end is still tucked behind the near jamb casing) and
//   the hems of the dark coats. Milo's hair is matte (matteHair) in both frames. The glint is gone (it faded as the leaf moved: glintK). No
//   peephole is seen in this shot (the back wall is out of view at this angle).
// LIGHT (= S20): ONE key, Milo's cold #f4f7ff phone flashlight (soft spot + its wide spill, 2048 px shadows), Part 1's
//   cheats (cold night fill from the living room, hall kick, cold rims from the front-door end, a kick on Brody's hand
//   and beanie, the phone's screen glow on Milo). END: the lit closet spills a soft cold bounce back into the hallway
//   (B6), growing with the opening. Ceiling lights OFF, the front-door strip OFF, fog 0.012.
// Screen direction (as Part 1): the hallway runs away from the lens toward the front door; the closet is on its RIGHT
// wall; the knob on the closet's right (living-room) edge; the leaf opens out into the hallway toward the front door.
//
// CHARACTER LOCKS (SERIES_BIBLE; Brody after Part 1's tackle, his slides gone):
// BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright
//   orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow
//   t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with
//   a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
//
// MOTION PLAN (for step 4; local seconds; v2State('B03', t)):
//   0.00-0.35  Part 1's freeze holds (the card is over it): breathing only; Brody's wrist creeps the last few degrees.
//   0.35       the latch clicks: the leaf kicks a hair; the glint fades 0.35-0.60 (glintK) and never comes back; the
//              closet interior switches from Part 1's black void to the real interior as the leaf starts to move.
//   0.35-1.20  the swing (closetOpen, EASE.inOut): Brody pulls it toward himself and walks it open, backing round its
//              arc to the free edge; he lets go ~0.9 by the front door, turning to Milo, the ta-da arm up by ~1.1.
//              Milo lowers his reaching hand to his side (0.4-0.9) and pushes the phone out at arm's length (0.5-1.0);
//              the beam follows the opening edge into the closet, over the scrap on the floor and onto the coat hems.
//   1.20       cut to S03.
// params (still mode): { tag: ''|'end', t (local s), bx/bz (Brody's end spot), bRest (his right hand's offset at the
//   end), aim ([x,y,z] beam target at the end),
//   report, exp }
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { report, beamCone, nightBase, nightEnv, metalEnv, darkenCeiling, floors, softSpot, aimLimb, handPos, kneel, blankPhone, phoneGlow, phoneLed } from '../../lib/helpers-g4.js';
import { liveBake, wobble, remap, clamp01, EASE, lerp, breath, settleTo, splitWrist, glint } from '../../lib/anim-g4.js';
import { makeApartmentV2, v2State, P1_FREEZE, STRIP_V2, OPEN_WIDE, matteHair } from '../../lib/ep02v2-set.js';
import { LAYOUT } from '../../lib/set.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CUT = 1.2;
const S20_LAST = 62 / 30;       // Part 1 S20's last frame (its freeze), in S20's local time
const T_CREAK = 39 / 30;        // S20's creak (its motion is reproduced up to the freeze)
const CAMP = P1_FREEZE.camera;  // (-1.8, 7.6, 7.0) -> (0.3, 3.0, -7.0), fov 59, then 0.03 rad down
export const CAMERA = { pos: [CAMP.pos.x, CAMP.pos.y, CAMP.pos.z], target: [CAMP.lookAt.x, CAMP.lookAt.y, CAMP.lookAt.z], fov: CAMP.fov, label: "Part 1's last composition: Brody's hand on the closet knob, Milo mid-reach; the door swings wide (static)" };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const t = params.t ?? (tag === 'end' ? CUT : 0);
  const st = v2State('B03', t);
  const kOpen = clamp01(st.closetOpen / OPEN_WIDE);             // 0 shut .. 1 wide
  const kEnd = EASE.inOut(remap(t, 0.35, CUT));                  // the figures' move from the freeze to the end pose

  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: 0.25, fog: 0.012 });
  const env = nightEnv(renderer, scene, { intensity: 0.2, warm: 0, cold: 1.0 });
  const apt = makeApartmentV2(st);
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  const ud = apt.userData;
  const CL = LAYOUT.closet;
  // Part 1's black void behind the slats while the leaf is shut; the real interior once it moves
  const dark = kOpen < 1e-4;
  if (ud.voidBox) { ud.voidBox.scale.z = 2.09 / 2.5; ud.voidBox.position.z = -1.045; ud.voidBox.visible = dark; }
  ud.contents.visible = !dark;
  // Part 1 S20's storyboard cheat, kept: a slightly bigger knob whose brass reads under direct light
  const knob = ud.knob;
  knob.material = new THREE.MeshPhysicalMaterial({ color: 0xc29a45, metalness: 0.55, roughness: 0.38, clearcoat: 0.4 });
  knob.scale.setScalar(P1_FREEZE.brody.knobScale);
  scene.updateMatrixWorld(true);
  // the knob where Part 1 froze it (shut leaf): Brody's stance is solved against it
  const kp0 = V(0, 0, 0);
  { const h = ud.hinge.rotation.y; ud.hinge.rotation.y = 0; apt.updateMatrixWorld(true); knob.getWorldPosition(kp0); ud.hinge.rotation.y = h; apt.updateMatrixWorld(true); }

  // ================================================================ Brody (ep01 S20, verbatim up to its last frame)
  const yaw = P1_FREEZE.brody.yaw;
  const f = V(Math.cos(yaw), 0, -Math.sin(yaw)), rgt = V(Math.sin(yaw), 0, Math.cos(yaw));
  const brody = makeBrody({ sandals: false });
  scene.add(brody);
  const br = brody.userData.rig;
  const wrist = splitWrist(br.armR, -0.6);
  brody.rotation.y = Math.PI / 2 + yaw;
  const grip = kp0.clone().add(P1_FREEZE.brody.gripOffset);
  const SLEEVE_TWIST = P1_FREEZE.brody.sleeveTwist;
  function poseBrodyBase(tt, k) {
    const lean = 0.03 + 0.025 * k.tense + 0.012 * k.lean;
    pose(brody, { armL: [-0.3 + 0.025 * wobble(tt, 3, 0.9), 0, -0.14 - 0.01 * k.tense], head: [0.14 + 0.03 * k.tense, -0.1 - 0.05 * k.listen, 0.05 * k.listen], body: [lean, 0, 0], legR: [-0.06, 0, 0], legL: [0.08, 0, 0] });
    br.body.position.set(0, 0, 0);
    breath(brody, tt, { amt: 0.5 * (1 - 0.6 * k.tense), rate: 3.0, seed: 2.2 });
  }
  const bc = kp0.clone().addScaledVector(f, -1.72).addScaledVector(rgt, -1.62); bc.y = 0;
  brody.position.copy(bc);
  poseBrodyBase(0, { tense: 0, lean: 0, listen: 0 }); scene.updateMatrixWorld(true);
  const d = V(0, 0, 0);
  for (let i = 0; i < 8; i++) {
    aimLimb(br.armR, grip, SLEEVE_TWIST);
    d.copy(grip).sub(handPos(br.armR, 0.19)); d.y = 0;
    brody.position.add(d); scene.updateMatrixWorld(true);
  }
  bc.copy(brody.position);
  function poseBrodyFreeze(tt) { // S20's setState for Brody, at S20 time tt
    const t1 = 0.34 * EASE.inOut(remap(tt, 0.2, 1.05));
    const kick = 0.06 * EASE.out(remap(tt, T_CREAK - 0.3 / 30, T_CREAK + 0.08));
    const t2 = 0.85 * EASE.out(remap(tt, T_CREAK + 0.02, 2.05));
    const tense = EASE.inOut(remap(tt, 0.95, 1.2)) * (1 - 0.6 * EASE.inOut(remap(tt, T_CREAK, T_CREAK + 0.4)));
    const k = { tense, lean: EASE.inOut(remap(tt, 0.3, 2.0)), listen: EASE.inOut(remap(tt, 0.0, 1.6)) };
    brody.position.copy(bc); brody.rotation.set(0, Math.PI / 2 + yaw, 0);
    poseBrodyBase(tt, k);
    scene.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) {
      aimLimb(br.armR, grip, SLEEVE_TWIST);
      d.copy(grip).sub(handPos(br.armR, 0.19)); d.y = 0;
      brody.position.add(d); brody.updateMatrixWorld(true);
    }
    aimLimb(br.armR, grip, SLEEVE_TWIST);
    wrist.rotation.set(0, -(t1 + kick + t2), 0);
  }
  // END: he walked the door open with it and let go at its free edge (clear of the leaf, of Milo's beam and of S03's
  // square-on view into the closet), turned to Milo (and the lens), the ta-da: his LEFT arm flung up and out at the open
  // closet (screen right), the right (wristband) arm loose at his side, grin.
  const BEND = V(params.bx ?? -0.3, 0, params.bz ?? -10.2); // by the open leaf's free edge: out of the beam, of S03's frame and of this view of the closet
  const BYAW = params.byaw ?? -0.3; // rotation.y: 0 faces +z (the lens); negative turns him toward screen left (Milo)
  function poseBrodyEnd() {
    brody.position.copy(BEND); brody.rotation.set(0, BYAW, 0);
    pose(brody, { body: [-0.06, 0, 0.05], head: [0.04, params.bhead ?? -0.28, 0.06], legL: [0.12, 0, 0.06], legR: [-0.1, 0, -0.04], armR: [0, 0, 0], armL: [0, 0, 0] });
    br.body.position.set(0, 0, 0);
    wrist.rotation.set(0, 0, 0);
    brody.updateMatrixWorld(true);
    const sh = br.armL.getWorldPosition(V(0, 0, 0));
    aimLimb(br.armL, params.taDa ? sh.clone().add(V(...params.taDa)) : sh.clone().add(V(1.5, 1.1, 0.0)), 0.4);   // flung up and out along the leaf at the open closet: ta-da (the hand stays left of S03's frame)
    aimLimb(br.armR, br.armR.getWorldPosition(V(0, 0, 0)).add(params.bRest ? V(...params.bRest) : V(0.55, -0.85, 0.55)), -0.2); // review nice-fix: in front of his belly (was hanging loose, a little out: the wristband hand sat on Milo's head in frame)
    brody.updateMatrixWorld(true);
  }

  // ================================================================ Milo (ep01 S20, verbatim up to its last frame)
  const milo = makeMilo();
  matteHair(milo); // review fix (hair highlights): the fringe stays black (no 'goggles' at phone size)
  const mc = P1_FREEZE.milo.pos.clone();
  scene.add(milo);
  const mr = milo.userData.rig;
  const reachArm = mr.armL, phoneArm = mr.armR;
  const reachBase = V(bc.x - 1.95, 2.6, bc.z + 0.95);
  const reachDir = V(bc.x, 2.6, bc.z).sub(reachBase).setY(0).normalize();
  const phoneBase = mc.clone().add(V(1.0, 1.7, 0.3));
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: 1.6 });
  scene.add(phone);
  phoneLed(phone);
  phoneGlow(phone, { rect: 2, point: 1.5, dist: 4 });
  const screenMat = phone.userData.screen.material;
  const ledPos = V(0, 0, 0), ph = V(0, 0, 0), aim = V(0, 0, 0), tgt = V(0, 0, 0);
  function poseMiloFreeze(tt) {
    const gather = EASE.inOut(remap(tt, 0.9, 1.28)) * (1 - EASE.out(remap(tt, T_CREAK - 0.3 / 30, T_CREAK + 0.1)));
    const lunge = settleTo(tt, T_CREAK - 0.3 / 30, T_CREAK + 0.2, { over: 0.2, settle: 0.32, ease: EASE.out });
    const lean = -0.12 + 0.05 * gather - 0.05 * lunge;
    kneel(milo, { lean });
    milo.position.x = mc.x; milo.position.z = mc.z;
    milo.rotation.y = P1_FREEZE.milo.rotY;
    const roll = 0.04 * gather - 0.05 * lunge, yawB = -0.03 * gather + 0.12 * lunge;
    mr.body.rotation.set(-lean, yawB, roll);
    const trem = 0.5 + 0.5 * clamp01(lunge);
    mr.head.rotation.set(0.04 * gather - 0.12 * lunge, 0.25 - yawB - 0.1 * lunge, -0.6 * roll + 0.012 * wobble(tt, 4, 6) * trem);
    breath(milo, tt, { amt: 1.1 * (1 - 0.7 * clamp01(lunge)), rate: 1.6, seed: 0.4 });
    milo.updateMatrixWorld(true);
    aim.copy(reachBase).addScaledVector(reachDir, -0.35 * gather - 0.03 * lunge).add(V(
      0.025 * wobble(tt, 1, 9) * trem, -0.3 * gather + 1.0 * lunge + 0.02 * wobble(tt, 2, 10) * trem, -0.8 * lunge + 0.02 * wobble(tt, 3, 8.5) * trem));
    aimLimb(reachArm, aim);
    tgt.copy(phoneBase).add(V(0.012 * wobble(tt, 5, 12) + 0.12 * lunge - 0.08 * gather, 0.01 * wobble(tt, 6, 11) + 0.1 * lunge, 0.012 * wobble(tt, 7, 10.5)));
    aimLimb(phoneArm, tgt);
    ph.copy(handPos(phoneArm, -0.2));
    phone.position.copy(ph);
    phone.lookAt(ph.clone().sub(V(CL.x - ph.x, 3.4 - ph.y, CL.z - ph.z)));
    phone.updateMatrixWorld(true);
    phone.localToWorld(ledPos.set(0.14, 0.36, -0.12));
    setFace(milo, FACE_VARIANTS.miloScared);
  }
  // END: still kneeling on the same spot, the reaching hand lowered to his side, the phone pushed out at arm's length
  // (shoulder height) toward the open closet; the beam into it, over the scrap and the coat hems.
  const BEAM_END = params.aim ? V(...params.aim) : V(4.15, 1.1, -9.15); // low into the hinge half: the floor, the scrap's end, the coat hems
  function poseMiloEnd() {
    kneel(milo, { lean: -0.14 });
    milo.position.x = mc.x; milo.position.z = mc.z;
    milo.rotation.y = P1_FREEZE.milo.rotY + 0.25; // turned a touch more toward the closet
    mr.body.rotation.set(0.14, 0.12, -0.03);
    mr.head.rotation.set(-0.05, 0.12, 0.02);
    milo.updateMatrixWorld(true);
    const shL = reachArm.getWorldPosition(V(0, 0, 0));
    aimLimb(reachArm, shL.clone().add(V(0.15, -1.0, 0.35)));            // lowered, hand by his knee
    const shR = phoneArm.getWorldPosition(V(0, 0, 0));
    const out = BEAM_END.clone().sub(shR).setY(0).normalize();
    aimLimb(phoneArm, shR.clone().addScaledVector(out, 1.7).add(V(0, -0.35, 0)), 0.2); // arm's length, toward the closet
    ph.copy(handPos(phoneArm, -0.2));
    phone.position.copy(ph);
    phone.lookAt(ph.clone().multiplyScalar(2).sub(BEAM_END));
    phone.updateMatrixWorld(true);
    phone.localToWorld(ledPos.set(0.14, 0.36, -0.12));
    setFace(milo, FACE_VARIANTS.miloScared);
  }

  // ================================================================ light (= S20) + the closet's bounce once it is open
  const beamTarget0 = V(CL.x, 3.8, CL.z - 0.2);
  const flash = softSpot(scene, { intensity: 20, distance: 30, angle: 0.5, penumbra: 0.85, decay: 1.4, pos: V(0, 2, 0), target: beamTarget0.clone(), mapSize: 2048 });
  const cone = beamCone(scene, V(0, 2, 0), beamTarget0, { radius: 0.4, strength: 0.08, length: 1.1 });
  const spill = softSpot(scene, { intensity: 9, distance: 30, angle: 0.7, penumbra: 1.0, decay: 1.4, pos: V(0, 2, 0), target: V(CL.x, 3.6, CL.z), mapSize: 1024 });
  const screenGlow = new THREE.PointLight(0x9fc4ff, 4, 2.8, 2); scene.add(screenGlow);
  const armGlow = new THREE.PointLight(0xaec4ff, 7, 3.0, 2); scene.add(armGlow);
  const handKick = new THREE.SpotLight(0xe8eeff, 9, 7, 0.34, 1.0, 1.6);
  handKick.position.copy(kp0).add(V(-1.6, 1.6, 2.2)); handKick.target.position.copy(kp0); scene.add(handKick, handKick.target);
  const cold = new THREE.RectAreaLight(0x5a6c9e, 2.2, 8, 6); cold.position.set(-4.0, 7.0, 5.0); cold.lookAt(0.5, 2.0, -8); scene.add(cold);
  const hallKick = new THREE.PointLight(0x4a6aa8, 6, 9, 1.6); hallKick.position.set(-1.2, 7.2, -10.5); scene.add(hallKick);
  const rim = new THREE.SpotLight(0x8fa8e0, 22, 16, 0.6, 0.9, 1.5); rim.position.set(-0.6, 8.6, -11.5); rim.target.position.set(-0.6, 3.5, -6.8); scene.add(rim, rim.target);
  const miloRim = new THREE.SpotLight(0x8fa8e0, 10, 14, 0.35, 0.9, 1.5); miloRim.position.set(-2.6, 6.5, -12); miloRim.target.position.copy(mc).setY(2.5); scene.add(miloRim, miloRim.target);
  const beanieKick = new THREE.SpotLight(0xfff0e0, 25, 9, 0.12, 0.7, 1.5); scene.add(beanieKick, beanieKick.target);
  // the open closet's spill back into the hallway (B6): a soft cold area light in the opening, facing the hallway
  const bounce = new THREE.RectAreaLight(0xdfe6ff, 0, 2.6, 5.0); bounce.position.set(3.75, 3.6, CL.z); bounce.lookAt(-3.6, 2.4, CL.z + 1.5); scene.add(bounce);
  const glintPos = P1_FREEZE.glint.pos.clone();
  const gl = glint(scene, glintPos, { core: 0.16, halo: 1.3, strength: 8, haloStrength: 0.9, billboard: true });

  metalEnv(scene, env, 2.5);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(CAMP.fov, W / H, 0.05, 200);
  camera.position.copy(CAMP.pos); camera.lookAt(CAMP.lookAt); camera.rotateX(-CAMP.tiltX); camera.updateMatrixWorld(true);

  // ================================================================ state at t
  const coneDir = V(0, 0, 0), bh = V(0, 0, 0), miloHead = V(0, 0, 0);
  let beamTarget = beamTarget0.clone();
  function setState() {
    apt.userData.apply(st);
    if (kEnd <= 0) { poseBrodyFreeze(S20_LAST); poseMiloFreeze(S20_LAST); }
    else { poseBrodyEnd(); poseMiloEnd(); } // (stills: 0 or the end; in-between blends belong to step 4)
    beamTarget = kEnd <= 0 ? beamTarget0.clone().add(V(0, 0.03 * wobble(S20_LAST, 8, 7), 0.03 * wobble(S20_LAST, 9, 6))) : BEAM_END.clone();
    scene.updateMatrixWorld(true);
    flash.position.copy(ledPos); flash.target.position.copy(beamTarget); flash.target.updateMatrixWorld();
    spill.position.copy(ledPos); spill.target.position.copy(kEnd <= 0 ? V(CL.x, 3.6, CL.z) : beamTarget); spill.target.updateMatrixWorld();
    cone.position.copy(ledPos);
    coneDir.copy(beamTarget).sub(ledPos).normalize();
    cone.quaternion.setFromUnitVectors(V(0, -1, 0), coneDir);
    const glow = 1 + 0.04 * Math.sin(2 * Math.PI * S20_LAST / 1.2);
    screenMat.emissiveIntensity = 1.6 * glow;
    mr.head.getWorldPosition(miloHead);
    if (kEnd <= 0) { screenGlow.position.copy(miloHead).add(V(1.0, -0.6, 0.6)); screenGlow.intensity = 4 * glow; }
    else { screenGlow.position.copy(ph).lerp(miloHead, 0.45); screenGlow.intensity = 1.6 * glow; } // the screen faces him, out at arm's length
    armGlow.position.copy(handPos(reachArm)).add(V(-0.4, 1.1, 0.9)); armGlow.intensity = 7 * (1 - kEnd);
    br.head.getWorldPosition(bh);
    beanieKick.position.copy(bh).add(V(-1.6, 4.5, 3.0)); beanieKick.target.position.copy(bh).add(V(0, 0.5, 0)); beanieKick.target.updateMatrixWorld();
    // the hand kick follows Brody's ta-da hand once he lets go of the knob
    const hk = kEnd <= 0 ? kp0 : handPos(br.armL);
    handKick.position.copy(hk).add(V(-1.6, 1.6, 2.2)); handKick.target.position.copy(hk); handKick.target.updateMatrixWorld();
    bounce.intensity = (params.bounce ?? 2.4) * kOpen;
    gl.set(st.glintK * (1 + 0.12), camera);
  }
  setState();
  const stripEnds = (() => { const a = STRIP_V2.rotY, dx = Math.cos(a) * 0.75, dz = -Math.sin(a) * 0.75; return [V(STRIP_V2.x - dx, 0.02, STRIP_V2.z - dz), V(STRIP_V2.x + dx, 0.02, STRIP_V2.z + dz)]; })();
  report(params, camera, W, H, { knob: knob.getWorldPosition(V(0, 0, 0)), brodyHand: handPos(br.armR), brodyTaDa: handPos(br.armL), brodyHead: bh.clone(), miloHead: miloHead.clone(), miloHand: handPos(reachArm), phone: ph.clone(), glint: glintPos, strip: V(STRIP_V2.x, 0.02, STRIP_V2.z), stripA: stripEnds[0], stripB: stripEnds[1], frontDoor: V(0, 4, -13.8), beam: beamTarget });
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(V(bc.x, 3.5, bc.z)), aperture: 0.0005, maxblur: 0.004 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.6 }, exposure: params.exp ?? 1.28,
    update() { live.frame(t, () => {}, 1); },
  };
}
