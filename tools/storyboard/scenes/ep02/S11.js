// S11 (B17 0:30.80-0:32.88; timeline segment S11, 62 frames = 2.067 s): MEDIUM on Milo sitting on the barricade
//   couch, static (locked off).
// Story: B17 "Mom? It's me. Open the door." (INSIDE-MILO: Milo's OWN voice, sweet and slow, close and dry, from right
//   behind his head through the slats). Milo has sat down on the barricade, his back to the shut closet, the phone in
//   both hands. He goes rigid, then slowly turns his head toward the slats behind him.
// Approved composition: from the living room through the hallway mouth, ~37 degrees off Milo's front-left, eye level:
//   Milo waist-up on the couch (head upper-middle, ~y 565 px, the phone glow at his chest), the white louvered closet
//   filling the background on screen left and right behind his head (its black gaps a hand's width behind his hair),
//   the throw over the couch back under the slats. Brody (seated at the far, front-door end, his
//   left hand on his thigh) stays out of frame left.
//   Nothing important below y 1450. SCREEN DIRECTION (this location): the lens looks from the living room toward the
//   front door; the closet (and Brody, off frame) screen LEFT, Milo's living-room end screen right.
// START (S11.png, local t 0.15): still, rigid, listening: eyes front (the default worried decal), the phone held at
//   his chest, its glow under his face.
// END (S11-end.png): eyes wide (the 'scared' decal), the head turned a few degrees (~13) toward the slats
//   behind his right shoulder and tipped back a hair, shoulders up; the phone unchanged.
//
// ANIMATION PLAN (local frames, f = round(t*30); events from edit/timeline.json: inside-voice f1, head-turn f33;
// INSIDE-MILO words: Mom? f1, It's f10, me. f21, Open f33, the f40, door. f45, line ends f59; camera LOCKED (static, a
// comedy-adjacent dread beat; the beat sheet says static), never shaken; no lip-sync (Milo is not the one talking))
//   f0       the last frame of his scared breathing (fear cycle 1.4 s at 1.3x, caught at the bottom of an exhale).
//   f1  inside-voice  he GOES RIGID: keyed 0.4 frame early, ~45 % of the stiffen on f1, full with a 8 % overshoot on
//            f3, settled by ~f6: he draws a sharp breath and holds it (upper body +0.025), sits up straight (lean
//            0.03 -> 0.02), shoulders up 0.03, chin up 0.035 rad. Breathing stops (amplitude 0 from f3): a
//            breath-held stillness, eyes front.
//   f6-f32   DEAD STILL body (breath held). Only the phone and the glow live: the phone and both hands tremble a
//            little (smooth noise 9 Hz, 0.010 units: C3's fear floor, the same offset on phone and hands so the grip holds), the screen
//            glow trembles +-5 % (8 Hz noise) on top of its +-4 % / 1.4 s breathing (B6); the face key, rect and point
//            lights follow the glow.
//   f27-f32  anticipation of the turn (0.2 s): the head eases a hair the other way (yaw +0.012 rad) and dips 0.01.
//   f33 head-turn  the eyes widen: the decal swaps WHOLE on f33 (default -> miloScared, sub-frame safe), and the head
//            starts its slow turn toward the slats behind his right shoulder: sine ease f33 -> f56 (0.77 s), yaw
//            0 -> -0.23 rad (~13 degrees), chin up (pitch -0.045), roll 0.03, shoulders up another 0.02, lean -0.01; an
//            8 % overshoot (~1 degree) peaks ON f56 and settles by f60 (finished by the end of the line, f59). The
//            phone tremble grows to 0.016 units with the turn (fear rising, 'roughly doubled after a scare'). DEVIATION: the C3 head-turn length is
//            1.1-1.45 s, but the event window (head-turn f33 -> end of the line f59) is only 0.87 s, so the turn takes
//            0.77 s + a 4-frame settle (reported).
//   f60-f61  the end pose (S11-end.png): head turned, eyes wide, shoulders up; only the phone trembles.
//   blinks   none (a breath-held stare; never on a sync frame).
//   motion blur: 3 sub-frames f1-f5 (the stiffen), 2 f33-f58 (the slow turn), 1 elsewhere (holds).
//   DoF: focus on Milo's head, updated every frame.
// LIGHT (one key, B6): the phone SCREEN in his hands (cold #9fc4ff, from below) on his face and chest; the flashlight is
//   OFF. A faint cold night fill from the living room (behind the lens) and a cold rim from the front-door end on his
//   hair and right shoulder; the slats read as dim blue-white louvers with pure-black gaps. Fog 0.012.
// DoF: aperture 0.0007 (the slats a touch soft). Bloom: only the screen's edge.
//
// CHARACTER LOCK (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
// params: animate.js / render_timeline: { segment: 'S11', dur, fps }; render.js (old stills): { tag: ''|'end', t, report }
import * as THREE from 'three';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, restOn, phoneInHands, screenKey, coldNight, headWorld, facePoint, partHits, vertDepth, SEAT, V, blankPhone, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { F, frameAt, rigBase, resetRig, seatedBreath, tremble, reach, sineTurn, bump, clamp01, remap, EASE } from '../../lib/ep02-anim-s11-15.js';

const CAM = V(-5.4, 5.5, -0.6), LOOK = V(1.95, 4.4, -6.0), FOV = 37;
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: 'medium on Milo on the barricade couch, the slats behind him' };
const F_IN = 1, F_TURN = 33, F_DONE = 56, F_LAST = 61; // inside-voice, head-turn (edit/timeline.json), the turn's end

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const still = params.segment ? null : (params.t ?? (params.tag === 'end' ? F(F_LAST) : 0.15)); // render.js stills
  const { scene, apt, envTex } = barricadeSet(renderer, 'B17', { fog: 0.012, hemi: params.hemi ?? 0.17, env: 0.13 });
  const couch = apt.userData.couch;

  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  const mBase = rigBase(milo);
  const dec = mr.head.getObjectByName('FACE'); dec.material.clearcoat = 0; dec.material.roughness = 0.85; dec.material.specularIntensity = 0.3;
  const phone = blankPhone({ scale: 1.1, glow: 0xa9c8ff, intensity: 1.2 }); scene.add(phone);
  const yaw = params.myaw ?? 0.0;
  // the screen aims at his face in the start pose and stays aimed there (the phone does not follow the head turn)
  seat(milo, { ...SEAT.milo, lean: 0.03, yaw }); mr.head.rotation.set(0.06, 0, 0); milo.updateMatrixWorld(true);
  const SCREEN_TO = facePoint(milo, 0.3, -0.25);

  // Brody at the far end (out of frame), for continuity and his shadow; he does not move
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  seat(brody, { ...SEAT.brody, lean: -0.05 });
  brody.userData.rig.head.rotation.set(0.15, 0.3, 0);
  restOn(brody.userData.rig.armR, V(0.8, 3.15, BARRICADE.armFrontDoor.z + 0.1), [couch]);
  restOn(brody.userData.rig.armL, V(SEAT.brody.x - 1.0, 2.9, -9.3), [couch, brody.userData.rig.legL]); // on his thigh (keeps the hand out of frame)

  // ---- the motion at local time t (pure)
  function motion(t) {
    const stiff = reach(t, F(F_IN - 0.4), F(F_IN + 2), { over: 0.08, settle: 0.12, ease: EASE.out });
    const ant = bump(t, F(27), F(F_TURN), F(F_TURN + 5));
    const k = sineTurn(t, F(F_TURN), F(F_DONE), { over: 0.08, settle: 0.13 });
    const breath = 1.3 * (1 - clamp01(stiff / 0.9));
    const trem = 0.010 + 0.006 * EASE.inOut(remap(t, F(F_TURN), F(F_DONE))); // C3 fear tremble 0.01-0.035 (step-4 review: was 0.006)
    return { stiff, ant, k, breath, trem };
  }
  const tw = V(0, 0, 0), face = V(0, 0, 0);
  let key = null, L0 = null, focus = 0;
  function setState(t) {
    const m = motion(t);
    resetRig(milo, mBase);
    seat(milo, { ...SEAT.milo, lean: 0.03 - 0.01 * m.stiff - 0.01 * m.k, yaw });
    mr.head.rotation.set(0.06 - 0.035 * m.stiff - 0.045 * m.k + 0.01 * m.ant, -(params.turn ?? 0.23) * m.k + 0.012 * m.ant, 0.03 * m.k);
    seatedBreath(milo, mBase, t, { amt: m.breath, rate: 1.4, seed: -Math.PI / 2, extra: 0.025 * m.stiff });
    const sh = 0.03 * m.stiff + 0.02 * m.k; // shoulders up as he stiffens and turns (the arm pivots ride up)
    mr.armR.position.y += sh; mr.armL.position.y += sh;
    setFace(milo, frameAt(t, fps) >= F_TURN ? FACE_VARIANTS.miloScared : FACE_VARIANTS.milo);
    milo.updateMatrixWorld(true);
    // the phone and both hands tremble together (body-local), so the grip holds
    tw.set(m.trem * tremble(t, 1, 9), m.trem * 0.8 * tremble(t, 2, 8.3), m.trem * 0.5 * tremble(t, 3, 10.1));
    phoneInHands(milo, phone, { at: [tw.x, 3.5 + tw.y, 1.62 + tw.z], hands: [[-0.3 + tw.x, 3.2 + tw.y, 1.5 + tw.z], [0.3 + tw.x, 3.25 + tw.y, 1.5 + tw.z]], screenTo: SCREEN_TO });
    if (key) {
      // the glow breathes (+-4 % / 1.4 s) and trembles a little (+-5 %, 8 Hz)
      const g = (1 + 0.04 * Math.sin(2 * Math.PI * t / 1.4)) * (1 + 0.05 * tremble(t, 7, 8));
      phone.userData.screen.material.emissiveIntensity = L0.screen * g;
      key.rect.intensity = L0.rect * g; key.point.intensity = L0.point * g; key.keys[0].intensity = L0.key * g;
      face.copy(facePoint(milo, 0.5, -0.1));
      key.update([{ at: face }]);
    }
    focus = camera ? camera.position.distanceTo(headWorld(milo)) : 0;
  }

  // ---- light
  let camera = null;
  setState(0);
  key = screenKey(scene, phone, [{ at: facePoint(milo, 0.5, -0.1), k: params.fk ?? 18 }], { rect: params.rect ?? 4, point: params.pt ?? 1.6, screen: params.scr ?? 0.9, angle: 0.4 });
  L0 = { screen: phone.userData.screen.material.emissiveIntensity, rect: key.rect.intensity, point: key.point.intensity, key: key.keys[0].intensity };
  coldNight(scene, { fill: params.fill ?? 1.8, fillPos: V(-4.0, 7.0, 1.5), fillAt: V(2.5, 4.0, -7.5), rim: params.rim ?? 14, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(1.8, 5.8, -6.2), rimAngle: 0.3 });
  const slatKick = new THREE.PointLight(0x8fb0f0, params.sk ?? 1.6, 5, 1.6); slatKick.position.set(2.2, 5.0, -7.6); scene.add(slatKick); // the screen's spill on the slats behind him
  finishMetal(scene, envTex, 2.5);

  camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.1, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK);
  camera.updateMatrixWorld(true);
  const t0 = still ?? 0;
  setState(t0);
  report(params, camera, W, H, { miloHead: headWorld(milo), phone: phone.position, slatsKnobTop: V(3.45, 7.4, -7.1), slatsHingeTop: V(3.45, 7.4, -10.1), brodyHead: headWorld(brody), seatFront: V(0.06, 2.5, -6.1) });
  if (params.report) {
    for (const f of (params.checkFrames || [0, 1, 2, 3, 6, 20, 33, 45, 56, 61])) {
      setState(F(f));
      const hp = headWorld(milo).project(camera);
      console.error(`CHECK f${f} head px (${((hp.x + 1) / 2 * W).toFixed(0)}, ${((1 - hp.y) / 2 * H).toFixed(0)}) yaw ${mr.head.rotation.y.toFixed(3)} PARTS ` + JSON.stringify(partHits('milo', milo, { couch, blanket: apt.userData.blanket, closet: apt.userData.closet })) + ' phone ' + vertDepth(phone, milo).toFixed(3) + ' head-closet ' + vertDepth(mr.head, apt.userData.closet).toFixed(3));
    }
    setState(t0);
  }
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0007, maxblur: 0.006 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 }, fps });
  const subs = (f) => (f >= F_IN && f <= F_IN + 4 ? 3 : f >= F_TURN && f <= F_DONE + 2 ? 2 : 1);
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(tt) {
      const t = still ?? tt;
      setState(t); // the focus of the frame's own time
      live.bokehPass.uniforms.focus.value = focus;
      live.frame(t, setState, params.mb ?? subs(frameAt(t, fps)));
    },
  };
}
