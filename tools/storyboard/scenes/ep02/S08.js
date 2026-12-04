// S08 (Part 2 story v2; B11 0:34.77-39.17 + B12 0:39.17-41.92, one take): floor-level two-shot in the hallway at 3:03,
// the propped phone's night look. A local three.js storyboard mockup (not AI output).
// Composition: from inside the open closet's doorway (the knob side of the opening), at a sitting kid's knee height
// looking across the hall at the coat-hook wall. Both boys sit against it, facing the closet (= the lens): Brody
// screen LEFT (nearer the living room, under the wall switch), Milo screen RIGHT (further down the hall, toward the
// front door). Between them on the floor, Milo's phone stands propped against the black sneaker, its flashlight LED
// burning straight at us: its beam goes up past the lens onto the closet's back-wall peephole (behind the camera);
// the lit closet's bounce is what lights the boys' faces. The coats hang on the hooks above Milo.
// Why this angle: it is the only one that holds both faces, the switch above Brody and the propped phone; the switch
// sits at the frame's left (x ~160 of 1080) and Milo's head at x ~840, clear of the right UI rail. The closet's back-
// wall peephole itself is NOT in frame (it is behind the lens; from the living-room end the closet jamb hides it).
// Wide lens (fov 88): the switch-to-Milo span is 5.4 units seen from 7.5.
// Review fix: the lens is 0.4 lower (y 1.0) so the propped phone and its LED sit above y 1100 (LED ~(529, 978)); the
//   phone's beam (beamK 0.14, motes) now reads as a cold shaft rising from the LED out of the top of frame.
// CHEATS: Brody sits 0.65 further down the hall than FLOOR_SPOTS (z -6.25, not -5.6), so his beanie clears the
//   switch from this side; the switch plate is scaled 2x so it reads in a wide frame (as Part 1 S20's 1.8x knob).
// START (S08.png, B11 t 0.15, the first click): Brody's RIGHT (wristband) arm straight up the wall, his block hand
//   BESIDE the switch plate on its far side (review fix: the plate and its toggle fully clear, ~(116-194, 452-579)),
//   his head near level, turned to the switch (his grin in profile); Milo looking down at his propped phone. Nothing
//   lights.
// B12 (S08-b12.png, B12 t 0.3, 'Mine's dead'): Brody holds his own phone up in his LEFT hand beside his head, the
//   black dead screen to the lens; Milo looks at it.
// PUNCH (S08-punch.png, B12 t 1.79, 'nuggets'): the edit's snap punch-in, rendered as the exact 120% crop of the base
//   frame centred between Brody's head and his phone (room for the name tag beside his head).
// LIGHT: propLook: the propped phone's flashlight is the one key (on the closet's back wall), the lit closet's cold
//   bounce back into the hall, a faint cold fill; no warm practical (the power is out). Dust motes in the beam.
//   Review fixes: a cold rim (#8aa8e8, 14) on Milo's hair and right shoulder from above and behind him on the
//   front-door side; the propped phone's screen glow as a faint bounce up on his face (1.0); Milo's hair matte
//   (matteHair: no white fringe); both boys' socks matte and dimmed (sockAlbedo 0.3), so the faces outrank them.
//
// CHARACTER LOCKS (figures.js): Milo: brown skin, black curly hair, black hoodie, dark jeans, white sneakers, the
//   scared/neutral face decal. Brody 1.1/1.08/1.1: red-orange beanie, yellow shirt with the nugget print, red shorts,
//   white sneakers (sandals: false), the orange wristband on his RIGHT wrist, the printed grin.
//
// MOTION PLAN (step 4, as built; edit/timeline.json segment S08 wins over the plan above it: 215 frames = 7.167 s from
//   34.767 s; local t = frame / 30; B11 = local 0-4.40, B12 = local 4.40-7.167 (B12 beat t = local - 4.403)):
//   camera   locked off all take. The B12 120% snap punch-in on 'nuggets' (f186, about pixel (468, 444)) is the EDIT's
//            (timeline.json punch_ins, edit_only): the clip is rendered un-punched; its f186 cropped 120% about that
//            pixel is the approved S08-punch frame.
//   f0-f3    Brody's right (wristband) arm is already swinging up (cut into the action: k 0.35 at f0, up by f3, hand a
//            hair above the toggle), his head turning to the switch (60% round at f0, there by f4). 3 sub-frames f0-f5.
//   f5       click-1 (0.167): the hand presses down beside the plate, the toggle goes DOWN on this frame; nothing lights.
//            = the approved S08 still (B11 0.15).
//   f13-f15  click-2 (0.500): a small dip (anticipation), then the hand flicks up and the toggle goes UP on f15. Nothing.
//   0.55-0.83 Brody's head comes back round (to his B12 look, between the lens and Milo) by 'No' (0.823).
//   0.75-1.40 the arm comes down to his thigh; the SHRUG rises 0.88-1.083 (apex f33 on 'power': both shoulders up 0.12,
//            head tilt 0.09 rad) and settles by 1.45. 2 sub-frames 0.5-1.45.
//   0.8-3.95 the line: both breathe (3.02 s cycle, zero at f5 and f141), Milo looks at his propped phone.
//   3.45-3.93 (fix pass) Brody's left hand goes to his shorts pocket; his dead phone is in it from f118 (3.933), half
//            hidden by his thigh.
//   3.95-4.70 Milo's head turns from his propped phone to Brody's phone (lands f141).
//   4.00-4.70 (fix pass) phone-up: from f120 (after the narrator's 'sunrise.') a 0.12 s anticipation dip deeper into
//            the pocket, then the left hand brings the phone out and up beside his head, easing out, screen to the lens, a
//            2.5% overshoot at 4.63 settling ON f141 (4.70) = the approved S08-b12 still (B12 0.3). 3 sub-frames on the
//            dip, 8 on the fast rise (4.15-4.50), 4 on the landing.
//   0.52-0.86 (fix pass) Brody's head comes back round from the switch over 10 frames (was ~6).
//   4.70-4.95 sag (f145 'dead'): shoulders and head drop, the torso slumps forward 0.07 rad (mostly down by f145).
//   5.45-6.05 he perks back up through 'I was tracking my' (the phone rises with him) to the B12 pose: dead still from
//            f185 (no breath) through the punch-in (f186) and the womp (f202) to the cut (the comic look holds).
//   always   the propped phone's beam and LED steady (no flicker); motes drift in the beam.
// MOTION PLAN (step 3 plan, kept for reference; local seconds of the take, B11 0 = 0:34.77):
//   camera  locked off. B12 1.79 ('nuggets'): the edit's snap punch-in to 120% (no camera move).
//   B11 0.0-0.12  Brody's right arm swings up beside the switch, his head turning to it; 0.15 click (toggle down),
//                 0.5 click (toggle up); nothing lights; his head comes back round by 0.8 (the line starts).
//   B11 0.8-4.4   Milo looks at his propped phone through the line; Brody's arm comes down by 1.4.
//   B12 0.0-0.3   Brody's left hand brings his phone up beside his head, screen to us; Milo looks at it; hold.
//   the beam and the phone's LED are steady (no flicker); motes drift slowly in the beam.
// params (still mode): { tag: ''|'b12'|'punch', beat, t, cam, look, fov, bdz, hoff, yawMax, dir, pscale, bounce, fill,
//   beamK, rim, rimX, rimY, faceBounce, sock, swScale, ap, exposure, report }
import * as THREE from 'three';
import { setupState, deadPhone, matteHair, sockAlbedo, SWITCH } from '../../lib/ep02v2-set.js';
import { aimLimb, handPos } from '../../lib/helpers-g4.js';
import { setV2, propLook, propMotes, miloOnFloor, brodyOnFloor, brodyFlick, lookAt, matteFace, shotBake, punchIn, pixels, V } from '../../lib/ep02v2-s0813.js';
import { segOf, hermite, bump, frameOf, subFrames, breatheUpper, lerp, clamp01 } from '../../lib/ep02v2-anim-g3.js';

const CAM = V(4.25, 1.0, -9.0), LOOK = V(-3.0, 0.75, -7.9), FOV = 88; // review fix: 0.4 lower (was y 1.4, look y 1.25): the phone and its LED sit above y 1100
const BRODY_DZ = -0.65;            // (review fix: was -0.5) his beanie clear of the switch plate
const FLICK = [0.3, -0.1, 0.9];    // review fix: the hand centre relative to the switch: BESIDE the plate on its far side (his arm goes straight up
                                   // past it, never across it), at the toggle's height: the plate and its toggle fully clear
const BEAM_K = 0.14;               // review fix: a visible cold shaft (with motes) rising from the LED out of the top of frame (was 0.05)
const RIM = 14;                    // review fix: B6 cold rim (#8aa8e8) on Milo's hair and shoulder, from high on the front-door side
const BOUNCE_FACE = 1.0;           // review fix: the propped phone's screen bounce on Milo's face (he looks down at it in B11)
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'floor-level two-shot from the closet doorway: Brody under the switch, Milo, the propped phone (B12 punch-in 120%)' };

// B12: his LEFT hand (toward Milo) holds his dead phone up beside his face, the black screen to the lens.
function offerPhone(brody, scene, camPos, params) {
  const r = brody.userData.rig;
  r.armL.updateWorldMatrix(true, false);
  const sh = r.armL.getWorldPosition(V(0, 0, 0));
  aimLimb(r.armL, sh.clone().add(V(...(params.dir || [1.0, 1.35, -0.75]))), 0);
  brody.updateMatrixWorld(true);
  const hp = handPos(r.armL, -0.1);
  const phone = deadPhone({ scale: params.pscale ?? 1.25 }); phone.name = 'PHONE_BRODY_DEAD'; scene.add(phone);
  phone.position.copy(hp).add(V(0.05, 0.42, 0));
  phone.lookAt(camPos.clone().setY(phone.position.y + 0.4)); phone.updateMatrixWorld(true);
  phone.userData.screen.material.envMapIntensity = 0.25; // a black glass screen, not a mirror of the lit closet
  return { phone, hand: hp };
}

export default async function ({ W, H, params, renderer }) {
  if (segOf(params).anim) return animate({ W, H, params, renderer });
  const tag = params.tag || '';
  const beat = params.beat || (tag === '' || tag.startsWith('b11') ? 'B11' : 'B12');
  const t = params.t ?? (beat === 'B11' ? 0.15 : tag === 'b12' ? 0.3 : 1.79);
  const s = setupState('S08', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  apt.userData.wallSwitch.group.scale.setScalar(params.swScale ?? 2.0);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene), brody = brodyOnFloor(scene);
  brody.position.z += params.bdz ?? BRODY_DZ; brody.updateMatrixWorld(true);
  const pl = propLook(renderer, scene, { fill: params.fill ?? 0.8, bounce: params.bounce ?? 1.2, beamLen: 7.5, beamK: params.beamK ?? BEAM_K, beamR: 1.2 });
  let held = null;
  if (beat === 'B11') {
    brodyFlick(brody, 1, { at: SWITCH.clone().add(V(...(params.hoff || FLICK))) });
    lookAt(brody, SWITCH, { maxYaw: params.yawMax ?? 0.8, maxPitch: 0.2, minPitch: -0.3 }); // review fix: turned to the switch, head near level (was tipped back at the ceiling light)
    lookAt(milo, pl.rig.phone.position, { maxPitch: 0.5 });
  } else {
    held = offerPhone(brody, scene, camera.position, params);
    lookAt(brody, camera.position.clone().lerp(milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), 0.5), { gain: 0.8 });
    lookAt(milo, held.phone.position, { maxPitch: 0.3 });
  }
  pl.finish();
  matteFace(milo); matteFace(brody); matteHair(milo); sockAlbedo(milo, params.sock ?? 0.3); sockAlbedo(brody, params.sock ?? 0.3); // review fix: matte, dimmed socks (the faces outrank them)
  const mh0 = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? RIM, 0, 0.28, 0.8, 0);
  rim.position.copy(mh0).add(V(params.rimX ?? -0.6, params.rimY ?? 2.0, -3.6)); rim.target.position.copy(mh0).add(V(0, -0.6, 0)); scene.add(rim, rim.target); // from above and behind him, front-door side
  const sb = new THREE.PointLight(0x9fc4ff, params.faceBounce ?? BOUNCE_FACE, 3.6, 2); // the screen's cold glow up on his face
  sb.position.copy(pl.rig.phone.position).lerp(mh0, 0.35); scene.add(sb);
  const motes = propMotes(scene, camera, pl.rig, { H });

  const mh = milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), bh = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  let crop = null;
  if (tag === 'punch') { const p = pixels(camera, W, H, { c: held.phone.position.clone().lerp(bh, 0.5) }).c; crop = punchIn(camera, W, H, 1.2, p[0], p[1]); }
  if (params.report) console.error('REPORT ' + JSON.stringify({ crop, px: pixels(camera, W, H, { miloHead: mh, brodyHead: bh, switch: SWITCH, plateTL: SWITCH.clone().add(V(0.05, 0.54, 0.34)), plateBR: SWITCH.clone().add(V(0.05, -0.54, -0.34)),
    hand: handPos(brody.userData.rig.armR), phone: pl.rig.phone.position, led: pl.rig.flash.ledPos, held: held && held.phone.position }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: bh.clone().lerp(mh, 0.5), aperture: params.ap ?? 0.0005, exposure: params.exposure ?? 1.25, setState: (tt) => motes(tt) });
}

// ============================================================================================ animation (step 4)
// One take, B11 + B12 (edit/timeline.json S08). Built once in the B11 still's set-up, then every frame re-poses the
// figures from their base pose (a pure function of local t; see MOTION PLAN). The B11 still (f5) and the B12 still (f141)
// come out of the same maths as the still mode above.
const T = { click1: 5, click2: 15, b12: 141, punch: 186 };         // frames
const ANCHOR = T.click1 / 30, RATE = (T.b12 - T.click1) / 30 / 1.5; // breathing: zero at f5 and f141 (3.02 s cycle)
const UP = [[0, 0.35, 7], [0.1, 1, 0], [0.75, 1, 0], [1.4, 0, 0]];  // right arm: 0 = rest on the thigh, 1 = up at the switch
const DY = [[0, 0.14, 0], [0.12, 0.14, 0], [0.1667, 0, 0], [0.40, 0, 0], [0.4333, -0.05, 0], [0.5, 0.14, 0]]; // the hand's press (world y)
const LOOKSW = [[0, 0.6, 6], [0.13, 1, 0], [0.52, 1, 0], [0.86, -0.03, 0], [1.0, 0, 0]];                     // Brody's head: 1 = at the switch (fix pass: the return eased over 10 frames)
// fix pass (step 4 reviews, B12's cause and effect): the hand goes to the shorts pocket earlier (3.45-3.93, under the
// narrator's line) and the dead phone is in it, half hidden by the thigh, from L118; the lift starts at L120 (4.00, after
// 'sunrise.' ends 38.717) with a 0.12 s anticipation dip (deeper into the pocket), then rises and eases out over ~0.58 s
// (peak ~3.5/s, half the old snap) into the approved S08-b12 pose ON L141 (4.70) with a 2.5% overshoot; 8 sub-frames on
// the fast part (no ghost copies).
const POCKET = [[3.45, 0, 0], [3.9333, 1, 0]], OFFER = [[4.0, 0, 0], [4.12, -0.05, 0], [4.42, 0.78, 2.6], [4.63, 1.025, 0], [4.7, 1, 0]];
const MILOTURN = [[3.95, 0, 0], [4.7, 1, 0]];
const SAG = [[4.7, 0, 0], [4.8233, 0.85, 3.2], [4.95, 1, 0], [5.45, 1, 0], [6.05, 0, 0]];
const PHONE_FROM = 118;                                             // the dead phone is in his hand (in the pocket) from this frame (3.933)
const OFFER_FROM = 4.0;                                             // the lift (with its anticipation dip) starts here (L120)

async function animate({ W, H, params, renderer }) {
  const s = setupState('S08', { beat: 'B11', t: 0.15 });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const sw = apt.userData.wallSwitch; sw.group.scale.setScalar(params.swScale ?? 2.0);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(CAM); camera.lookAt(LOOK); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene), brody = brodyOnFloor(scene);
  brody.position.z += BRODY_DZ; brody.updateMatrixWorld(true);
  const pl = propLook(renderer, scene, { fill: 0.8, bounce: 1.2, beamLen: 7.5, beamK: BEAM_K, beamR: 1.2 });
  const br = brody.userData.rig, mr = milo.userData.rig;
  const base = (f) => { const r = f.userData.rig; return { body: [r.body.position.clone(), r.body.rotation.clone()], head: r.head.position.clone(), armL: r.armL.position.clone(), armR: r.armR.position.clone(),
    torso: r.torso.position.clone(), qL: r.armL.quaternion.clone(), qR: r.armR.quaternion.clone(), legs: [r.legL.rotation.x, r.legR.rotation.x] }; };
  const B0 = base(brody), M0 = base(milo);

  // the B12 offer pose and the dead phone, exactly as the still's offerPhone(); then expressed in the arm's frame
  const held = offerPhone(brody, scene, camera.position, params);
  const qOffer = br.armL.quaternion.clone();
  const armQ = new THREE.Quaternion(), tmpQ = new THREE.Quaternion();
  br.armL.getWorldQuaternion(armQ);
  const hand0 = handPos(br.armL);
  const offOffer = held.phone.position.clone().sub(hand0).applyQuaternion(armQ.clone().invert());
  const qPhoneOffer = armQ.clone().invert().multiply(held.phone.quaternion);
  const offPocket = V(0, 0.15, 0.5), qPhonePocket = new THREE.Quaternion();
  const qPocket = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08, 0, -0.2));
  // head angles (the still mode's lookAt targets), measured on the base pose
  const headB12 = lookAt(brody, camera.position.clone().lerp(mr.head.getWorldPosition(V(0, 0, 0)), 0.5), { gain: 0.8 });
  const headSw = lookAt(brody, SWITCH, { maxYaw: 0.8, maxPitch: 0.2, minPitch: -0.3 });
  const miloAtProp = lookAt(milo, pl.rig.phone.position, { maxPitch: 0.5 });
  const miloAtHeld = lookAt(milo, held.phone.position, { maxPitch: 0.3 });
  br.armL.quaternion.copy(B0.qL); br.head.rotation.set(0, 0, 0); mr.head.rotation.set(0, 0, 0); brody.updateMatrixWorld(true);

  pl.finish();
  matteFace(milo); matteFace(brody); matteHair(milo); sockAlbedo(milo, 0.3); sockAlbedo(brody, 0.3);
  const mh0 = mr.head.getWorldPosition(V(0, 0, 0));
  const rim = new THREE.SpotLight(0x8aa8e8, RIM, 0, 0.28, 0.8, 0);
  rim.position.copy(mh0).add(V(-0.6, 2.0, -3.6)); rim.target.position.copy(mh0).add(V(0, -0.6, 0)); scene.add(rim, rim.target);
  const sb = new THREE.PointLight(0x9fc4ff, BOUNCE_FACE, 3.6, 2);
  sb.position.copy(pl.rig.phone.position).lerp(mh0, 0.35); scene.add(sb);
  const motes = propMotes(scene, camera, pl.rig, { H });
  const focus = br.head.getWorldPosition(V(0, 0, 0)).lerp(mh0, 0.5);

  const reset = (f, b0) => {
    const r = f.userData.rig;
    r.body.position.copy(b0.body[0]); r.body.rotation.copy(b0.body[1]); r.torso.position.copy(b0.torso); r.head.position.copy(b0.head);
    r.armL.position.copy(b0.armL); r.armR.position.copy(b0.armR); r.armL.quaternion.copy(b0.qL); r.armR.quaternion.copy(b0.qR);
    r.legL.rotation.x = b0.legs[0]; r.legR.rotation.x = b0.legs[1]; r.head.rotation.set(0, 0, 0);
  };
  const setState = (tt) => {
    const fr = frameOf(tt);
    // ---- Brody: body (shrug, sag), head, breath
    reset(brody, B0);
    const shrug = bump(tt, 0.88, 1.0833, 1.0833, 1.45);
    const sag = hermite(SAG, tt), slump = 0.07 * sag;
    br.body.rotation.x = slump; br.body.position.set(0, 2 - 2 * Math.cos(slump), -2 * Math.sin(slump)); // about the hips
    br.legL.rotation.x -= slump; br.legR.rotation.x -= slump;                                           // legs stay on the floor
    for (const a of [br.armL, br.armR]) a.position.y += 0.12 * shrug - 0.06 * sag;
    br.head.position.y -= 0.025 * shrug;
    const wS = hermite(LOOKSW, tt);
    br.head.rotation.set(lerp(headB12.pitch, headSw.pitch, wS) + 0.1 * sag, lerp(headB12.yaw, headSw.yaw, wS), 0.09 * shrug);
    const still = clamp01((tt - 5.75) / 0.35);                       // dead still from ~f183 (the comic look)
    breatheUpper(brody, tt, { amt: 1 - still, rate: RATE, anchor: ANCHOR });
    brody.updateMatrixWorld(true);
    // right arm: up to the switch (a hand press per click), then down to the thigh
    const kUp = clamp01(hermite(UP, tt));
    if (kUp > 1e-4) brodyFlick(brody, kUp, { at: SWITCH.clone().add(V(...FLICK)).add(V(0, hermite(DY, tt), 0)) });
    // left arm: rest -> pocket -> offer
    const kP = hermite(POCKET, tt), kO = hermite(OFFER, tt);
    if (tt >= OFFER_FROM) br.armL.quaternion.copy(qPocket).slerp(qOffer, kO); else br.armL.quaternion.copy(B0.qL).slerp(qPocket, kP);
    brody.updateMatrixWorld(true);
    // the dead phone rides the left hand (pocket pose -> the still's offer placement)
    held.phone.visible = fr >= PHONE_FROM;
    if (held.phone.visible) {
      br.armL.getWorldQuaternion(armQ);
      const k = clamp01(kO), off = offPocket.clone().lerp(offOffer, k);
      held.phone.position.copy(handPos(br.armL)).add(off.applyQuaternion(armQ));
      held.phone.quaternion.copy(armQ).multiply(tmpQ.copy(qPhonePocket).slerp(qPhoneOffer, k));
      held.phone.updateMatrixWorld(true);
    }
    // ---- Milo: at his propped phone, then at Brody's; breath
    reset(milo, M0);
    const wM = hermite(MILOTURN, tt);
    mr.head.rotation.set(lerp(miloAtProp.pitch, miloAtHeld.pitch, wM), lerp(miloAtProp.yaw, miloAtHeld.yaw, wM), 0);
    breatheUpper(milo, tt, { amt: -0.9, rate: RATE, anchor: ANCHOR }); // antiphase to Brody (zero at both stills too)
    milo.updateMatrixWorld(true);
    // ---- the switch: up before click-1, down from f5, up from f15 (frame-exact; all sub-frames agree)
    sw.setToggle(fr < T.click1 || fr >= T.click2);
    // fix pass (sync review nice): mid-turn (f126-f140) Milo's head side faced the cold rim and blew out; the rim dips
    // to 50% over the turn (sine, 0 at f124 and f141, so both stills keep the full rim)
    const rd = tt > 4.1333 && tt < 4.7 ? Math.sin(Math.PI * (tt - 4.1333) / (4.7 - 4.1333)) : 0;
    rim.intensity = RIM * (1 - 0.5 * rd);
    motes(tt);
  };
  const job = shotBake(renderer, scene, camera, W, H, { focus, aperture: 0.0005, exposure: 1.25 });
  const SUBS = [[0, 0.2, 3], [0.38, 0.55, 2], [0.5, 1.45, 2], [3.4, 3.98, 2], [3.98, 4.15, 3], [4.15, 4.5, 8], [4.5, 4.72, 4], [4.72, 5.0, 2], [5.45, 6.05, 2]];
  job.update = (t) => job.live.frame(t, setState, params.sub ?? subFrames(t, SUBS));
  return job;
}
