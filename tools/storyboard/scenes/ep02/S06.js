// S06 (B07 0:12.39-0:14.02 + B10 0:17.50-0:19.32): MEDIUM CLOSE-UP on Brody from the closet's LEFT edge (the hinge
// side, as seen from the hallway), static. One setup, two beats.
// Story: B07 "Sir? I tipped you twenty percent!" Brody pulls his head out of the coats, cups both hands round his mouth
// and leans into the coats on his toes, politely offended, yelling at the back wall. B10 "He's busy, bro! Leave a
// message!" The same setup: Brody leans back into the coats like a receptionist, his RIGHT hand (orange wristband)
// cupped at his mouth, his LEFT arm waving Milo off behind his back (swung back past his hip); Milo, in the hallway
// behind Brody's left shoulder (off frame right), lunges a hand up for Brody's shoulder and stops short: NO contact.
// Approved composition: the lens looks out of the closet from its hinge-side back corner, past where the coats hang,
// at Brody standing by the knob jamb in the doorway, turned into the closet toward the lens (his face ~15 deg off it;
// looking out -x, tilted ~5.5 deg down: screen LEFT = +z, the knob side / living room; screen RIGHT = -z, toward the
// front door). Brody head to knees, his head upper left of centre (head centre ~x 0.35, y 0.32 = 620 px), his block
// hands at mouth height on both sides of the open grin (a megaphone), ending above y ~1140 (the caption band); the dark
// hallway behind him; the hinge jamb's edge at the far right. Nothing important below y 1450.
// START (S06.png, B07, local t 0.6): both hands cupped round his mouth, up on his toes, leaning in.
// B10 (S06-b10.png, local t 1.2): Brody half a step toward the knob side (head ~x 0.25), right hand cupped, left arm
//   swung back behind his hip (waving Milo off behind his back); Milo's tan block hand and charcoal cuff reach in large
//   from frame right, high (x ~850-1075, y ~400-625), grabbing for Brody's left shoulder and stopping clearly short of
//   it, caught by the edge of the beam. Milo himself stays off frame right.
// LIGHT: the closet is lit by Milo's phone flashlight from the hallway behind Brody (cold #f4f7ff; the phone itself
// is off frame), which rims his beanie and back; his face, turned into the closet, takes the beam's cold bounce off the
// white back wall and the coats (soft, from the lens side). Faint cold night fill, cold rim; ceiling lights OFF.
// Fog 0.012. DoF on Brody's head.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// MILO (B10, crouched behind Brody, face + reaching hand): a young adult man as a blocky toy figure of average height.
//   Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat
//   eyebrows, small flat line mouth (the 'scared' variant). Oversized plain charcoal-gray hoodie with the hood down
//   and no print. Black joggers, white socks, no shoes.
//
// ANIMATION PLAN (local frames, 30 fps; events from edit/timeline.json; camera LOCKED OFF; focus on Brody's head every
// frame; Brody never blinks, one face decal; Milo's face never enters frame)
//  S06a (B07, 49 frames) "Sir? I tipped you twenty percent!" (word apexes: "Sir?" f2, "percent" f27, line ends f40)
//   f0   the cut lands mid-rise (the anticipation happened across the cut): hands already cupped at his mouth, half up
//               on his toes (0.55 of the move), a sharp frame (mb 1)
//   f2   yell   APEX: up on his toes (0.1, +8% overshoot), lean 0.13 into the coats, head tipped up (-0.12), the cupped
//               hands pushed forward (megaphone); settles to the hold (= the approved still) over 0.3 s
//   f2-f38      talking: a 4.5 Hz syllable nod of the head (+ the cupped hands with it), 0.02 rad, faded in/out
//   f20-f27     "percent": anticipation dip (f20-f24, he sinks and draws the hands in), PUNCH ON f27 (lean +0.06, toes
//               +0.05, head up 0.08, hands thrust 0.12), +15% overshoot, settles by ~f37
//   f37-f40     DEAD STILL (the comic hold before the ka-ching f40, edit only): every motion channel, breath included, is
//               frozen; f41-f48 breathing resumes from the frozen phase (no pop); he stays frozen in the yell pose
//               (S07a continuity: on his toes, hands cupped). Corner pop 'NOPE.' (x<=920, y~1040) covers nothing vital.
//   mb: f0 1, f1-f4 4, f20-f30 3, f31-f36 2, f37-f48 1, else 2.
//  S06b (B10, 55 frames) "He's busy, bro! Leave a message!" (word apexes: "bro" f14, "message" f30, line ends ~f43)
//   Brody: the B10 stance (half a step toward the knob side), RIGHT hand (orange wristband) cupped at his mouth, LEFT arm
//     swung back behind his hip waving Milo off WITHOUT looking: flicks (out-and-up 3 frames, back 5 frames) with
//     apexes f5 (small), f14 "bro" (big), f21 (small), f30 "message" (big); talk punches on f14 and f30
//     (lean +0.03, head up 0.05, the cupped hand thrust, hold 0); 4.5 Hz syllable nod f0-f42.
//   f35-f40     after the last flick the waving hand tucks in behind his back (a prim receptionist; hidden by his torso,
//               clear of the corner-pop area x 560-920, y 1000-1080, at f40 and f46). The flicks swing the arm OUT and back, barely up, so his upper arm never
//               rises toward Milo's hand (C2 gap >= 55 px on every frame, measured with params.gap).
//   Milo's hand (tan block + charcoal cuff), from frame right: off frame f0-f8; f8-f14 the LUNGE (EASE.out, fast),
//     APEX ON f14 "grab": 0.03 past the stop point (still >= 55 px short of Brody on screen, C2), recoils to the stop
//     point by f19; trembles (9 Hz, 0.018 -> 0.008); flinches back 0.25 from Brody's big flick at f30 (peak f32), creeps
//     back in by f40. Milo slides (reachTo) so his rigid arm reaches; he stays off frame right; his phone (the key
//     light) follows his body at 35% (damped), so the beam shifts a little with the lunge.
//   f44-f46     DEAD STILL (both of them, tremble and breath included) before the beep f46 (edit only, corner pop
//               'BRODY NO.'); f47-f54 the tremble and breathing resume from the frozen phase.
//   END = the approved S06-b10 composition (Milo's hand stopped short at the right, Brody's right hand cupped), except
//     his left hand tucked behind his back (corner-pop clearance).
//   FIRST frame: no Milo hand yet (it enters on 'grab', as the timeline says).
//   mb: f8-f16 6, f28-f34 3, f44-f46 1, else 2.
// params (still mode, render.js): { beat: 'B07'|'B10', tag: ''|'b10', t (local s) } -> the approved stills (B07 t 0.6
//   ~ the settled yell hold; B10 t 1.2). (animate.js / render_timeline): { segment: 'S06a'|'S06b', seg, dur, fps };
//   params.gap prints the Milo-hand-to-Brody screen gap (px) per frame.
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, nightFill, beamMotes, poolEnv, litBrass, reachTo } from '../../lib/ep02-open.js';
import { aimLimb, handPos, limbPoint, report, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake, breath } from '../../lib/anim-g4.js';
import { F, gesture, tremble, subframes, screenGap, clamp01, lerp, remap, EASE } from '../../lib/ep02-anim-open.js';

const P = CLOSET.peephole;
// The lens sits at the closet's LEFT (hinge-side) back corner, where Milo's parka and the old brown coat hang, looking
// out past the hinge jamb at Brody. B5 cheats ("hide a wall"): the lens stands just outside the corner (the closet is
// only 1.75 deep, too shallow for an MCU on a 1.1-scale figure whose rigid arms reach 1.3 in front of his face), its
// near plane cuts away the back and hinge-side walls, and the two coats at the lens (the parka and the brown coat) are
// hidden for this setup; the orange puffer at the knob side stays (off frame left).
const CAM = new THREE.Vector3(6.6, 6.1, -10.2), LOOK = new THREE.Vector3(1.6, 3.85, -8.1); // tilted ~5.5 deg down: B07's cupped hands end above the caption band
const FOV = 62, NEAR = 1.6;
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'MCU on Brody from the closet hinge edge (static)' };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// a quick flick: rises to 1 over `up` frames (EASE.out), apex ON frame f, falls back over `down` frames (EASE.inOut)
function flick(t, f, { up = 3, down = 5, fps = 30 } = {}) {
  const d = t * fps - f;
  if (d < -up || d > down) return 0;
  return d <= 0 ? EASE.out(remap(d, -up, 0)) : 1 - EASE.inOut(remap(d, 0, down));
}
// pause time inside [a, b) (seconds): returns the "living" clock, which stops at a and resumes at b from where it stopped
const paused = (t, a, b) => t - Math.min(Math.max(t - a, 0), b - a);

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const seg = params.seg || (params.segment === 'S06b' ? 'b' : params.segment === 'S06a' ? 'a' : (params.tag === 'b10' || params.beat === 'B10') ? 'b' : 'a');
  const b10 = seg === 'b';
  const beat = b10 ? 'B10' : 'B07';
  const animated = !!params.segment;
  // still mode: the approved stills were posed statically; t_still maps them onto the animation's settled holds
  const tStill = params.t !== undefined && animated ? params.t : (b10 ? 1.2 : 0.6);
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0.012, hemi: 0.24, env: 0.2 });
  const apt = buildSet(scene, beat, { ceilingLights: false });
  const ud = apt.userData;
  if (!params.coats) { ud.coats.milo.visible = false; ud.coats.brown.visible = false; } // at the lens (cheat above)

  // ---------------------------------------------------------------- Brody at the threshold, facing into the closet
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  const yaw = params.byaw ?? (b10 ? 0.5 : 0.4); // facing into the closet, turned toward the hinge-side coats (the lens): his face ~15 deg off the lens
  brody.rotation.y = Math.PI / 2 + yaw;
  const ROOT = V(params.bx ?? (b10 ? 1.25 : 1.15), 0, params.bz ?? (b10 ? -6.85 : -7.3));
  setFace(brody, FACE_VARIANTS.brody);
  const fwd = V(Math.cos(yaw), 0, -Math.sin(yaw)), right = V(Math.sin(yaw), 0, Math.cos(yaw)); // his front, his right
  const head = V(0, 0, 0), mouth = V(0, 0, 0);

  // the B07 yell: v = the yell gesture (anticipation at f0, apex ON f2, hold 1); p = the "percent" punch (apex ON f27)
  // (the anticipation happened across the cut: f0 lands mid-rise at 0.55, sharp; the apex 1.08 is ON f2)
  const yellV = (t) => gesture(t, F(2), { pre: 0.2, rise: F(2), antic: -0.55, over: 0.08, settle: 0.3, hold: 1 });
  const punchP = (t) => gesture(t, F(27), { pre: 0.12, rise: 0.1, antic: 0.5, over: 0.15, settle: 0.33, hold: 0 });
  // B10: talk punches ("bro" f14, "message" f30), the wave-off flicks
  const talkA = (t) => gesture(t, F(14), { pre: 0.1, rise: 0.1, antic: 0.3, over: 0.1, settle: 0.25, hold: 0 }) + gesture(t, F(30), { pre: 0.1, rise: 0.1, antic: 0.3, over: 0.1, settle: 0.25, hold: 0 });
  const waveW = (t) => 0.55 * flick(t, 5) + flick(t, 14) + 0.55 * flick(t, 21) + flick(t, 30);
  const syll = (t, a, b) => 0.02 * Math.sin(2 * Math.PI * 4.5 * (t - a)) * clamp01(remap(t, a, a + 0.1)) * (1 - clamp01(remap(t, b - 0.15, b)));

  function poseBrody(t, anim = animated) {
    let lean, toes, hx, hy = 0, hz = 0, cf, cy, cw = params.cw ?? 0.8;
    if (!b10) {
      const tl = paused(t, F(37), 9); // the living clock stops at f37 (dead still into the ka-ching, then frozen)
      const v = anim ? yellV(tl) : 1, p = anim ? punchP(tl) : 0;
      lean = 0.03 + 0.10 * v + 0.06 * p;
      toes = Math.max(0, 0.1 * Math.min(v, 1.1) + 0.05 * p);
      hx = -0.05 - 0.07 * v - 0.08 * p + (anim ? syll(tl, F(2), F(38)) : 0);
      cf = 0.43 + 0.12 * v + 0.12 * p; cy = -0.3 + 0.05 * p;
    } else {
      const tl = paused(t, F(44), F(47));
      const a = anim ? (params.ta ?? 1) * talkA(tl) : 0;
      lean = 0.08 + 0.03 * a; toes = 0;
      hx = -0.06 - 0.05 * a + (anim ? syll(tl, F(0) - 0.2, F(43)) : 0); hy = 0.08; hz = -0.07;
      cf = 0.55 + 0.06 * a; cy = -0.2;
    }
    brody.position.copy(ROOT); brody.position.y = toes;
    pose(brody, { body: [lean, 0, 0], head: [hx, hy, hz], legL: [0.02, 0, 0.02], legR: [0.02, 0, -0.02] });
    br.body.position.set(0, 0, 0);
    // breathing on the living clock (stopped in the dead-still holds, resumed from the same phase after)
    if (anim) breath(brody, b10 ? paused(t, F(44), F(47)) : paused(t, F(37), F(41)), { amt: 0.55, rate: 2.6, seed: 0.7 });
    brody.updateMatrixWorld(true);
    br.head.getWorldPosition(head);
    mouth.copy(head).add(V(0, -0.28, 0)).addScaledVector(fwd, 0.62);
    // cupped hands: the block hands flank his mouth like a megaphone (rigid toy arms: they land ~1.3 out in front of his
    // face, so they are aimed wide and at mouth height, framing the grin instead of covering it)
    const cupR = mouth.clone().addScaledVector(fwd, params.cf ?? cf).addScaledVector(right, cw).add(V(0, params.cy ?? cy, 0));
    aimLimb(br.armR, cupR, -0.5);
    if (!b10) {
      const cupL = mouth.clone().addScaledVector(fwd, params.cf ?? cf).addScaledVector(right, -cw).add(V(0, params.cy ?? cy, 0));
      aimLimb(br.armL, cupL, 0.5);
    } else { // the LEFT arm swung back behind his hip, flapping Milo off behind his back (palm back, not looking)
      const tl = paused(t, F(44), F(47));
      const w = anim ? waveW(tl) : 0;
      const up = anim ? EASE.inOut(remap(tl, F(35), F(40))) : 0; // the end hold
      const shL = limbPoint(br.armL, 0, 0, 0);
      // a flick swings the arm OUT (to his left) and further back, barely up, so the upper arm never rises toward
      // Milo's hand; the end hold tucks the hand behind his back (prim receptionist), hidden by his torso and clear of
      // the corner-pop area
      const base = V(params.wf ?? -1.4, params.wr ?? 0.0, params.wu ?? -1.9), fl = V(params.ff ?? -0.6, params.fr ?? -0.3, params.fu ?? 0);
      const endP = V(params.ef ?? -1.6, params.er ?? 0.5, params.eu ?? -1.2);
      const o = base.clone().addScaledVector(fl, w).lerp(endP, up);
      aimLimb(br.armL, shL.addScaledVector(fwd, o.x).addScaledVector(right, o.y).add(V(0, o.z, 0)), (params.wt ?? 0.3) + (params.wtw ?? 0.4) * w);
    }
    brody.updateMatrixWorld(true);
  }
  poseBrody(tStill);

  // ---------------------------------------------------------------- Milo (B10: only his lunging hand and cuff enter frame right, high)
  let milo = null, mr = null, sleeve = null, grabT = null;
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, params.near ?? NEAR, 120);
  camera.position.set(...(params.cam || [CAM.x, CAM.y, CAM.z])); camera.lookAt(...(params.look || [LOOK.x, LOOK.y, LOOK.z])); camera.updateMatrixWorld(true);
  const camRight = V(1, 0, 0).applyQuaternion(camera.quaternion);
  let MILO0 = null, PHONE0 = null;
  const phoneHand = () => handPos(mr.armR, -0.1);
  function poseMilo(t) {
    if (!b10) return;
    // the stop point: above and behind Brody's left shoulder, a clear gap above his sleeve (no contact)
    // (0.12 further to screen right than the approved still's reach, Milo pitched back to upright: his forearm runs down beside Brody's shoulder, and
    // Brody's flicks swing that arm out, so this keeps the C2 gap >= 55 px on every frame)
    const stop = grabT.clone().addScaledVector(camRight, params.sr ?? 0.12).add(V(0, params.sy ?? 0, 0));
    let target;
    if (!animated) target = stop;
    else {
      const tl = paused(t, F(44), F(47));
      const off = stop.clone().addScaledVector(camRight, params.offR ?? 2.3).add(V(0, -0.5, 0)); // off frame right, low
      const toward = sleeve.clone().sub(stop).normalize();
      target = off.lerp(stop, EASE.out(remap(t, F(8), F(14)))); // the lunge, decelerating onto the stop point
      const over = t <= F(14) ? EASE.in(remap(t, F(11), F(14))) : 1 - EASE.inOut(remap(t, F(14), F(19)));
      target.addScaledVector(toward, (params.over ?? 0.03) * over); // ...0.03 past it ON f14, recoiling by f19
      // the flinch from Brody's big flick on "message", then creeping back in
      const fl = t < F(32) ? EASE.out(remap(t, F(30), F(32))) : 1 - EASE.inOut(remap(t, F(32), F(40)));
      target.addScaledVector(camRight, 0.25 * fl).add(V(0, 0.05 * fl, 0));
      // trembling (stopped in the dead-still hold)
      const amp = t < F(14) ? 0 : 0.008 + 0.01 * Math.exp(-(tl - F(14)) / 0.35);
      target.add(tremble(tl, 31, 9).multiplyScalar(amp));
    }
    milo.position.copy(MILO0);
    reachTo(milo, mr.armL, target, { twist: params.mtw ?? -0.2, iters: 12 });
    const shR = limbPoint(mr.armR, 0, 0, 0); const mf = V(Math.cos(milo.rotation.y - Math.PI / 2), 0, -Math.sin(milo.rotation.y - Math.PI / 2));
    aimLimb(mr.armR, shR.addScaledVector(mf, -0.8).add(V(0, -2, 0)), 0); // the phone hand swung back behind him
    milo.updateMatrixWorld(true);
  }
  if (b10) {
    milo = makeMilo(); scene.add(milo);
    mr = milo.userData.rig;
    // standing, lunging in from the front-door side of the hallway (off frame right, clear of the open leaf), body
    // pitched forward toward Brody; only his LEFT forearm (charcoal sleeve) and tan block hand enter the frame
    pose(milo, { body: [params.mlean ?? -0.1, 0, 0], legL: [-0.25, 0, 0], legR: [0.2, 0, 0], head: [0.05, 0, 0] });
    milo.position.set(params.mx ?? -1.0, 0, params.mz ?? -10.6);
    milo.rotation.y = Math.PI / 2 + (params.myaw ?? -1.45); // facing +z, up the hallway at Brody
    setFace(milo, FACE_VARIANTS.miloScared);
    scene.updateMatrixWorld(true);
    // what he lunges for: the t-shirt sleeve of Brody's waving LEFT arm (just under the shoulder), at the approved pose
    poseBrody(1.2, false);
    sleeve = limbPoint(br.armL, 0, params.grabAt ?? -0.3, 0);
    grabT = sleeve.clone().add(V(params.gx ?? -0.35, params.gy ?? 1.35, params.gz ?? -0.95));
    MILO0 = milo.position.clone();
    poseMilo(1.2);
    MILO0 = milo.position.clone(); // the reach solved at the stop point; each frame re-solves from here
    PHONE0 = phoneHand();
    poseBrody(tStill); poseMilo(tStill);
  }

  // ---------------------------------------------------------------- light
  // Milo's flashlight from the hallway behind Brody, aimed at the peephole: it rims Brody and spills into the closet
  // (B07: Milo kneels off frame behind Brody; B10: the phone is in his right hand, swung back behind him. Either way
  // the phone itself is never in frame, so its body is hidden and only its light plays.)
  const phonePos = b10 ? PHONE0.clone() : V(params.px ?? -0.2, 3.0, params.pz ?? -9.6);
  const phone = phoneAt(scene, phonePos, P, { intensity: 1.2 });
  const fl = flashlightRig(scene, phone, { target: P, intensity: 26, angle: 0.36, penumbra: 0.85, spill: 0.25, cone: false });
  phone.visible = false;
  // the beam's cold bounce off the white back wall and the coats, onto his face (from frame left)
  const bounce = new THREE.RectAreaLight(0xb8c8ee, params.bounce ?? 4.0, 1.6, 2.4);
  bounce.position.set(4.3, 4.6, -8.2); bounce.lookAt(head); scene.add(bounce);
  nightFill(scene, { fillPos: V(-2.5, 6.4, -5.0), fillAt: head.clone(), fill: 1.2, rimPos: V(-1.2, 8.4, -11.8), rimAt: head.clone(), rim: 10 });
  let mk = null;
  if (b10) { // the same bounce catches Milo's reaching hand
    mk = new THREE.PointLight(0xb8c8ee, params.mkick ?? 3.0, 3.5, 1.8); mk.position.copy(handPos(mr.armL)).add(V(1.4, 0.4, -0.6)); scene.add(mk);
  }
  finishSet(scene, env);
  litBrass(ud.peephole, poolEnv(renderer, { dir: [-1, -0.15, 0] }), 1.0);

  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), P, { n: 70, box: [[2.6, 5.4], [3.0, 6.2], [-9.6, -7.6]], angle: 0.4, size: [0.006, 0.014], opacity: 0.5 });
  const MK0 = mk ? mk.position.clone() : null, HAND0 = b10 ? handPos(mr.armL) : null;
  function setState(tt) {
    poseBrody(tt); poseMilo(tt);
    if (b10) { // the phone (key light) follows Milo's body at 35%; the hand kick light rides with the hand
      phone.position.copy(PHONE0).lerp(phoneHand(), 0.35); phone.updateMatrixWorld(true);
      mk.position.copy(MK0).add(handPos(mr.armL).sub(HAND0));
    }
    fl.update(P);
    bounce.lookAt(head);
    mupd((b10 ? 17.5 : 12.39) + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  let live = null;
  setState(tStill);
  const pts = { head, mouth, cupR: handPos(br.armR), cupL: handPos(br.armL), knobTrim: V(3.41, 4.5, -7.1), hingeTrim: V(3.41, 4.5, -10.1), brodyRoot: brody.position.clone() };
  if (b10) Object.assign(pts, { sleeve, miloHand: handPos(mr.armL), miloPos: milo.position.clone(), miloHead: mr.head.getWorldPosition(V(0, 0, 0)), handL: handPos(br.armL) });
  report(params, camera, W, H, pts);
  const dbg = debugCamera(scene, params, W, H, head, camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { fps, bokeh: { focus: camera.position.distanceTo(head), aperture: 0.0012, maxblur: 0.01 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  const MB = b10 ? [[8, 16, 6], [28, 34, 3], [44, 46, 1]] : [[0, 0, 1], [1, 4, 4], [20, 30, 3], [31, 36, 2], [37, 48, 1]];
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(t) {
      const tt = animated ? t : tStill;
      if (params.gap && b10 && animated) {
        setState(tt);
        camera.aspect = W / H; camera.updateProjectionMatrix();
        const g = screenGap(camera, 1080, 1920, [mr.armL], [brody]); // measured at the delivery size
        const hp = handPos(br.armL).project(camera), mp = handPos(mr.armL).project(camera);
        console.error(`GAP f${Math.round(tt * fps)} ${g.toFixed(1)}px  brodyHandL ${((hp.x + 1) / 2 * 1080).toFixed(0)},${((1 - hp.y) / 2 * 1920).toFixed(0)}  miloHand ${((mp.x + 1) / 2 * 1080).toFixed(0)},${((1 - mp.y) / 2 * 1920).toFixed(0)}  closest milo ${screenGap.last.slice(0, 2).map(Math.round)} brody ${screenGap.last.slice(2).map(Math.round)}`);
      }
      live.frame(tt, setState, params.mb ?? (animated ? subframes(tt, MB, fps, 2) : 1));
    },
  };
}
