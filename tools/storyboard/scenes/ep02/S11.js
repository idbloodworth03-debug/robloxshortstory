// S11 (B17 0:30.80-0:32.88, 2.08 s = 62 frames): MEDIUM on Milo sitting on the barricade couch, static.
// Story: B17 "Mom? It's me. Open the door." (INSIDE-MILO: Milo's OWN voice, sweet and slow, close and dry, from right
//   behind his head through the slats). Milo has sat down on the barricade, his back to the shut closet, the phone in
//   both hands. He goes rigid, then slowly turns his head toward the slats behind him.
// Approved composition: from the living room through the hallway mouth, ~37 degrees off Milo's front-left, eye level:
//   Milo waist-up on the couch (head upper-middle, ~y 565 px, the phone glow at his chest), the white louvered closet
//   filling the background on screen left and right behind his head (its black gaps a hand's width behind his hair),
//   the throw over the couch back under the slats. Brody (seated at the far, front-door end, his
//   left hand on his thigh) stays out of frame left.
//   Nothing important below y 1450.
// START (S11.png, local t 0.15): still, rigid, listening: eyes front (the default worried decal), the phone held at
//   his chest, its glow under his face.
// END (S11-end.png, local t 2.0): eyes wide (the 'scared' decal), the head turned a few degrees (~13) toward the slats
//   behind his right shoulder and tipped back a hair, shoulders up; the phone unchanged.
// MOTION (for the animatic): 0.0-0.9 frozen (breath held, phone glow breathing); 0.9-2.0 the slow head turn (EASE.inOut),
//   the eyes widening on the cut to f48 ("door"); 1 sub-frame (slow move).
// LIGHT (one key, B6): the phone SCREEN in his hands (cold #9fc4ff, from below) on his face and chest; the flashlight is
//   OFF. A faint cold night fill from the living room (behind the lens) and a cold rim from the front-door end on his
//   hair and right shoulder; the slats read as dim blue-white louvers with pure-black gaps. Fog 0.012.
// DoF: focus on Milo's head (aperture 0.0007: the slats a touch soft). Bloom: only the screen's edge.
//
// CHARACTER LOCK (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
// params: { tag: ''|'end', t (local s), report }
import * as THREE from 'three';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, restOn, phoneInHands, screenKey, coldNight, headWorld, facePoint, partHits, vertDepth, SEAT, V, blankPhone, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';

const CAM = V(-5.4, 5.5, -0.6), LOOK = V(1.95, 4.4, -6.0), FOV = 37;
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: 'medium on Milo on the barricade couch, the slats behind him' };

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? (params.tag === 'end' ? 2.0 : 0.15);
  const k = EASE.inOut(remap(t, 0.9, 2.0)); // the head turn
  const { scene, apt, envTex } = barricadeSet(renderer, 'B17', { fog: 0.012, hemi: params.hemi ?? 0.17, env: 0.13 });
  const couch = apt.userData.couch;

  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  seat(milo, { ...SEAT.milo, lean: 0.03 - 0.02 * k, yaw: params.myaw ?? 0.0 });
  // shoulders up a hair as he stiffens (the arm pivots ride up), head turned toward the slats (his right = -yaw)
  mr.armR.position.y += 0.05 * k; mr.armL.position.y += 0.05 * k;
  mr.head.rotation.set(0.06 - 0.08 * k, -(params.turn ?? 0.23) * k, 0.03 * k);
  setFace(milo, k > 0.5 ? FACE_VARIANTS.miloScared : FACE_VARIANTS.milo);
  const dec = mr.head.getObjectByName('FACE'); dec.material.clearcoat = 0; dec.material.roughness = 0.85; dec.material.specularIntensity = 0.3;
  milo.updateMatrixWorld(true);
  const phone = blankPhone({ scale: 1.1, glow: 0xa9c8ff, intensity: 1.2 }); scene.add(phone);
  phoneInHands(milo, phone, { at: [0, 3.5, 1.62], hands: [[-0.3, 3.2, 1.5], [0.3, 3.25, 1.5]], screenTo: facePoint(milo, 0.3, -0.25) });

  // Brody at the far end (out of frame), for continuity and his shadow
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  seat(brody, { ...SEAT.brody, lean: -0.05 });
  brody.userData.rig.head.rotation.set(0.15, 0.3, 0);
  restOn(brody.userData.rig.armR, V(0.8, 3.15, BARRICADE.armFrontDoor.z + 0.1), [couch]);
  restOn(brody.userData.rig.armL, V(SEAT.brody.x - 1.0, 2.9, -9.3), [couch, brody.userData.rig.legL]); // on his thigh (keeps the hand out of frame)
  scene.updateMatrixWorld(true);

  // ---- light
  const face = facePoint(milo, 0.5, -0.1);
  const key = screenKey(scene, phone, [{ at: face, k: params.fk ?? 18 }], { rect: params.rect ?? 4, point: params.pt ?? 1.6, screen: params.scr ?? 0.9, angle: 0.4 });
  coldNight(scene, { fill: params.fill ?? 1.8, fillPos: V(-4.0, 7.0, 1.5), fillAt: V(2.5, 4.0, -7.5), rim: params.rim ?? 14, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(1.8, 5.8, -6.2), rimAngle: 0.3 });
  const slatKick = new THREE.PointLight(0x8fb0f0, params.sk ?? 1.6, 5, 1.6); slatKick.position.set(2.2, 5.0, -7.6); scene.add(slatKick); // the screen's spill on the slats behind him
  finishMetal(scene, envTex, 2.5);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.1, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK);
  camera.updateMatrixWorld(true);
  const mh = headWorld(milo);
  report(params, camera, W, H, { miloHead: mh, phone: phone.position, slatsKnobTop: V(3.45, 7.4, -7.1), slatsHingeTop: V(3.45, 7.4, -10.1), brodyHead: headWorld(brody), seatFront: V(0.06, 2.5, -6.1) });
  if (params.report) console.error('PARTS ' + JSON.stringify(partHits('milo', milo, { couch, blanket: apt.userData.blanket, closet: apt.userData.closet })) + ' phone ' + vertDepth(phone, milo).toFixed(3));
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(mh), aperture: params.ap ?? 0.0007, maxblur: 0.006 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, () => key.update(), 1); },
  };
}
