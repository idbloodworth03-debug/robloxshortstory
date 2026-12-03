// S08 (B11 0:19.32-0:21.12, 1.80 s = 54 frames; B13 0:22.90-0:24.94, 2.04 s = 61 frames): the two-shot at the OPEN
// closet from the front-door side, static. Two takes on one locked-off setup (S07's B12 cuts in between).
// B11: Brody, at the closet, turns and beams a big proud thumbs-up at Milo. Milo, flashlight in hand (the phone held
//   low in his right hand, its LED on Brody), slowly turns his head and gives the camera a flat look (miloDeadpan).
//   The thumbs-up is on Brody's LEFT hand (the one nearer Milo) so the rigid arm never crosses his printed grin; his
//   wristband stays on show on the hanging right arm. A block thumb is added for this one gesture (B3 keeps thumbs to
//   hand-only inserts: flagged). The tally stamp 'RULE 4: BROKEN' is a 2D overlay (not in the 3D).
// B13: Brody does the math with one pointing arm (rigid block arm, no fingers): coats ('Okay.', right arm into the
//   closet), Milo ('Which Milo', left arm), coats ('has my nuggets?'). Head tilted, genuinely puzzled in the body only
//   (his printed grin never changes). Milo watches him, flat, three-quarters to the lens. Snap punch-in to 122% on
//   'nuggets' (a digital crop, PIL, not a camera move).
// Approved composition: the camera stands near the front door by the left wall (x -3.0, z -13.6, past the coat hooks),
//   eye a little above the boys' heads (y 6.0), fov 76, looking back up the hallway toward the living room and across
//   at the closet: the open leaf (it swings toward the front door) is a slatted slab down the left edge, its knob edge
//   clear of the boys; Brody stands by the closet's knob jamb (1.9, -7.2), Milo across from him (-1.6, -6.4), both full
//   figure, heads in the upper middle (y ~0.40-0.45 of the frame), the dark living-room opening behind them. Both
//   are cheated open to the lens. Arm cheat: the thumbs-up and the Milo point aim at Milo pulled 30-40% toward the
//   lens, so on screen they point at him while the fist passes in front of him (they stand 3.5 apart; a rigid arm is
//   2.3 long). Checked contact-free (vertex hit test: Brody vs the closet, the leaf, Milo).
// START = END (static camera). Stills: S08.png = the B11 key pose (f24: the thumbs-up held, Milo's look landed in the
//   lens); S08-b13.png = B13's 'Which Milo' point (f22); S08-punch = the 'nuggets' pose (f44, back at the coats)
//   rendered with params {beat: 13, point: 'coats'} and cropped 122% on Brody (the crop is done in PIL).
// LIGHT: Milo's cold #f4f7ff flashlight (the key) from the phone at his hip onto Brody's chest and chin (he faces half
//   into it); a faint volumetric cone. Its bounce off the closet's white trim comes back softly onto Milo's face (a
//   weak cold area light at the opening). Cold night fill from the living room (behind them), a cold top light from
//   the front-door end (on their faces: they face this way). Fog on (a medium).
// DoF: focus between the two heads, a small aperture (both readable); bloom only on the phone screen and LED.
// Screen direction: we look +z (a little toward +x); screen left = +x (the closet wall), screen right = -x.
//
// ANIMATION PLAN (local time; frame = t * 30)
//   B11 f0-f6     cut on action: Brody's left-hand thumbs-up pops up from his side into place (EASE.out, a 6% overshoot, settled
//                 by f10), a proud chest-out bob (body pitches back 0.06) on f6-f12. He holds it, bobbing on his toes.
//       f0-f8     Milo is looking at Brody; f8-f24 his head turns slowly (EASE.inOut, no overshoot) to the lens and holds
//                 there to the end, flat. No blink (the look is the joke). The flashlight trembles a hair (0.01, 6 Hz).
//       'Broken' (sync, f~28): nothing moves in the 3D (the stamp is an overlay); the overlay's small shake only.
//   B13 f0-f12    Brody points at the coats (right arm snaps out, EASE.out), head tilts;
//       f14-f26   right arm drops, left arm snaps round to Milo ('Which Milo'), body turns 0.45 toward him, tilt flips;
//       f30-f60   back at the coats ('has my nuggets?'); the punch-in lands on 'nuggets' (~f44). Each point overshoots
//                 4% and settles (the 'bwip' in the mix). Milo stays flat, eyes following Brody's arm.
//   Motion blur: 2 sub-frames on the arm snaps, 1 on holds.
import * as THREE from 'three';
import { makeApartment2, flashlightRig, CLOSET } from '../../lib/ep02-set.js';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS, pose } from '../../lib/figures.js';
import { report, aimLimb, handPos, phoneGlow } from '../../lib/helpers-g4.js';
import { liveBake, wobble } from '../../lib/anim-g4.js';
import { nightLook, underlitDecal, blockThumb, phoneInHand, figBox, hits } from '../../lib/ep02-g0410.js';

export const CAMERA = { pos: [-3.0, 6.0, -13.6], target: [0.5, 4.0, -7.4], fov: 76, label: 'two-shot at the open closet from the front-door side' };
export const PUNCH = { tag: 'punch', from: 'params {beat:13, point:"coats"}', zoom: 1.22, centre: 'Brody\'s head', what: 'Brody on "nuggets"' };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const facing = (th) => V(Math.sin(th), 0, Math.cos(th));
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

export default async function ({ W, H, params, renderer }) {
  const beat = params.beat ?? 11;
  const point = params.point || 'milo';
  const scene = new THREE.Scene();
  const apt = makeApartment2(beat === 13 ? 'B13' : 'B11', { ceilingLights: false });
  scene.add(apt);
  const env = nightLook(renderer, scene, apt, { hemi: params.hemi ?? 0.25, fog: 0.012, env: 0.2 });

  const camera = new THREE.PerspectiveCamera(params.fov ?? CAMERA.fov, W / H, 0.05, 200);
  camera.position.set(...(params.cp || CAMERA.pos)); camera.lookAt(...(params.ct || CAMERA.target));
  camera.updateMatrixWorld(true);

  // ---- the boys: Brody in front of the closet's knob half, Milo across the hallway a step toward the living room
  const BP = V(...(params.bp ? [params.bp[0], 0, params.bp[1]] : [1.9, 0, -7.2]));
  const MP = V(...(params.mp ? [params.mp[0], 0, params.mp[1]] : [-1.6, 0, -6.4]));
  const brody = makeBrody({ sandals: false }); brody.position.copy(BP); scene.add(brody);
  const milo = makeMilo(); milo.position.copy(MP); scene.add(milo);
  setFace(milo, FACE_VARIANTS.miloDeadpan); underlitDecal(milo); underlitDecal(brody);
  const r = brody.userData.rig, m = milo.userData.rig;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const clampHead = (a) => Math.max(-1.15, Math.min(1.15, wrap(a)));
  const coatsPt = V(4.7, 5.1, -8.25); // the gap between the orange puffer and the charcoal parka, chest height
  const headAt = (fig) => fig.userData.rig.head.getWorldPosition(new THREE.Vector3());
  const camPos = camera.position;

  // Brody faces the lens (the front door), turned a little toward Milo on his LEFT (screen right). Rigid block arms:
  // the arm nearer the target does the action, so no arm ever crosses his printed grin. B11: LEFT-hand thumbs-up at
  // Milo (the wristband stays on show on his hanging right arm). B13: right arm at the coats (into the closet, screen
  // left), left arm at Milo; head tilted (the puzzlement is all in the body: the grin never changes).
  const toMilo = yawTo(BP, MP), toCamB = yawTo(BP, camPos);
    const bodyB = toCamB + (params.bcheat ?? (beat === 11 ? 0.5 : point === 'coats' ? -0.1 : 0.35));
  brody.rotation.y = bodyB;
  pose(brody, { legL: [0.03, 0, 0.03], legR: [-0.03, 0, -0.03], body: [beat === 11 ? -0.06 : 0.03, 0, 0], armR: [0.02, 0, -0.05], armL: point === 'coats' && beat === 13 ? [-0.2, 0, -0.04] : [0.02, 0, 0.06] });
  const between = (a, b, k) => a + wrap(b - a) * k;
  const lookB = beat === 11 ? between(toCamB, toMilo, 0.6) : point === 'coats' ? between(toCamB, toMilo, 0.45) : between(toCamB, toMilo, 0.7);
  const tilt = beat === 11 ? 0.06 : (point === 'coats' ? -0.24 : 0.24); // z-roll: the puzzled tilt in B13
  r.head.rotation.set(beat === 11 ? -0.1 : 0.03, clampHead(lookB - bodyB + (params.bhead ?? 0)), tilt);
  scene.updateMatrixWorld(true);
  let thumb = null;
  if (beat === 11) {
    // toward Milo on screen, cheated toward the lens in depth: the fist passes in FRONT of Milo (rigid arms can't bend,
    // and he's only 3.5 away), and the fist and its thumb read clear of both faces
    aimLimb(r.armL, headAt(milo).add(V(0, params.tup ?? 0.1, 0)).lerp(camPos, params.tk ?? 0.4), params.btw ?? 0);
    thumb = blockThumb(r.armL, { side: params.tside ?? -1, len: params.tlen ?? 0.5 });
  } else if (point === 'coats') {
    aimLimb(r.armR, coatsPt.clone().add(V(0, -1.0, 0)).lerp(camPos, params.ck ?? 0), 0);
  } else {
    aimLimb(r.armL, headAt(milo).add(V(0, params.py ?? -2.0, 0)).lerp(camPos, params.pk ?? 0.3), 0); // at his chest/shoulder (clear of his face), the same depth cheat as the thumbs-up
  }

  // Milo faces Brody, cheated a little to the lens; the phone held out low in his right hand, LED on Brody.
  // B11: his head turned flat into the lens; B13: watching Brody
  const toBrody = yawTo(MP, BP), toCamM = yawTo(MP, camPos);
  milo.rotation.y = toBrody + (params.mcheat ?? 0.4);
  pose(milo, { legL: [0.02, 0, 0.02], legR: [-0.02, 0, -0.02], armL: [0.02, 0, 0.06] });
  m.head.rotation.set(beat === 11 ? 0.05 : 0.02, clampHead((beat === 11 ? toCamM : toBrody + wrap(toCamM - toBrody) * 0.35) - milo.rotation.y + (params.mhead ?? 0)), 0);
  scene.updateMatrixWorld(true);
  const BEAM = V(...(params.beam || [BP.x - 0.1, 4.15, BP.z])); // Brody's chest / chin
  const msh = m.armR.getWorldPosition(new THREE.Vector3());
  aimLimb(m.armR, msh.clone().addScaledVector(BEAM.clone().sub(msh).setY(0).normalize(), params.reach ?? 0.6).add(V(0, -1.5, 0)), 0);
  const phone = phoneInHand(scene, m.armR, BEAM, { along: -0.18 });
  phoneGlow(phone, { rect: 1.2, point: 0.8, dist: 3 });
  const fl = flashlightRig(scene, phone, { target: BEAM, intensity: params.fl ?? 14, angle: 0.36, penumbra: 0.8, spill: 0.22, coneOpts: { radius: 0.4, strength: 0.05, length: 1.2 } });

  // ---- fills: the beam's bounce off the closet back onto Milo, cold fill from the living room, rim from the front door
  const bounce = new THREE.RectAreaLight(0xdfe6f4, params.bounce ?? 1.4, 3, 5); bounce.position.set(3.3, 4.6, -8.3); bounce.lookAt(MP.x, 4.6, MP.z); scene.add(bounce);
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cold ?? 2.0, 8, 6); cold.position.set(-1.5, 6.5, -2.0); cold.lookAt(0.5, 3.5, -9.0); scene.add(cold);
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 16, 18, 0.6, 0.9, 1.5); rim.position.set(-0.8, 8.6, -13.2); rim.target.position.set(0.6, 4.6, -6.9); scene.add(rim, rim.target);

  scene.updateMatrixWorld(true);
  const bHead = r.head.getWorldPosition(new THREE.Vector3()), mHead = m.head.getWorldPosition(new THREE.Vector3());
  report(params, camera, W, H, { brodyHead: bHead, miloHead: mHead, brodyHand: handPos(r.armR), phone: phone.position, leafKnob: V(0.53, 3.3, -10.77), leafTop: V(0.53, 7.4, -10.77), coats: coatsPt, brodyFeet: BP });
  if (params.report) {
    const uniq = (l) => [...new Set(l.map((h) => JSON.stringify([h[3], +h[2].toFixed(2)])))].slice(0, 6);
    const b = figBox(brody), mb = figBox(milo);
    console.error('BOX brody ' + JSON.stringify([b.min.toArray().map((v) => +v.toFixed(2)), b.max.toArray().map((v) => +v.toFixed(2))]) + ' milo ' + JSON.stringify([mb.min.toArray().map((v) => +v.toFixed(2)), mb.max.toArray().map((v) => +v.toFixed(2))]));
    console.error('HITS closet ' + JSON.stringify(uniq(hits(brody, apt.userData.closet, { verts: true }))) + ' rev ' + JSON.stringify(uniq(hits(apt.userData.closet, brody, { verts: true }))) + ' boys ' + JSON.stringify(uniq(hits(brody, milo, { verts: true }))));
  }

  const mid = bHead.clone().lerp(mHead, 0.5);
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(mid), aperture: params.ap ?? 0.0005, maxblur: 0.005 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  const tgt = new THREE.Vector3();
  function setState(t) {
    tgt.copy(BEAM).add(V(0, 0.01 * wobble(t, 2, 6), 0.01 * wobble(t, 4, 5.5)));
    fl.update(tgt);
  }
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.58 }, exposure: params.exp ?? 1.25,
    update(t) { live.frame(t, setState, 1); },
  };
}
