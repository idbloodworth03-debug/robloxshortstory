// S12 (B18 0:32.88-0:34.35 + B19 0:34.35-0:36.14, 3.26 s = 98 frames): CLOSE-UP on Milo on the barricade couch, static.
// Story: B18 "It's practicing me. For Mom." (NARRATOR, whispered; the closet's murmur in his own voice under it).
//   Cold realization: his hands tighten on the phone, his shoulders rise. B19 "She's four hours away. Probably fine."
//   Same close-up: one small, unconvinced nod to himself (deadpan), as if that settles it. It doesn't.
// Approved composition: from the living room through the hallway mouth, ~42 degrees off Milo's front-left, just
//   under eye level, fov 42.5 so the shut louvered closet fills the background behind his head: head upper-middle
//   (hair top ~y 150, eyes ~y 420 px), his face lit from below, the phone's back and both block hands gripping it at
//   his upper chest (review fix: hands raised and the frame set higher, so the whole grip sits at y ~600-1110, above
//   the caption band; the screen toward his face), dark slats behind his hair and the plain wall past the knob end
//   (right). Nothing important below y 1450.
// B5 cheats: Milo sits 0.35 toward the closet and turned 9 degrees to the lens (legs and hips off frame); Brody is left
//   out of this close-up (on the long lens only a sliver of his yellow shoulder would cut the left frame edge).
// START (S12.png, B18, local t 0.5): eyes wide (the 'scared' decal, continuing S11's end), head dipped toward the
//   phone, shoulders up, both hands gripping the phone at his chest, the glow under his chin.
// B19 (S12-b19.png, local t 2.3 = B19 +0.83): the deadpan decal (flat eyes), the head dipped at the bottom of his one
//   nod (chin down ~16 degrees), shoulders back down a hair; the phone unchanged.
// MOTION (for the animatic): B18 0.0-0.4 the grip tightens (hands in 0.04, shoulders up 0.05); B19 +0.6..+1.1 one nod
//   (down 0.25 s, up 0.25 s), decal flips to deadpan on B19's first frame; 1 sub-frame.
// LIGHT (one key, B6): the phone SCREEN (cold #9fc4ff, from below) on his chin, cheeks and the underside of his
//   fringe; the flashlight OFF. A faint cold night fill from the living room (behind the lens), a cold rim from the
//   front-door end on his hair and right shoulder; the slats dim blue-white with pure-black gaps. Fog 0.01.
// DoF: focus on Milo's head (aperture 0.0012: the slats soft but readable). Bloom: only the screen's edge.
//
// CHARACTER LOCK (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
// params: { beat: 'B18'|'B19', tag: ''|'b19', t (local s), report }
import * as THREE from 'three';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, restOn, phoneInHands, screenKey, coldNight, headWorld, facePoint, partHits, vertDepth, SEAT, V, blankPhone, handPos, aimLimb, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';

const CAM = V(-3.2, 5.3, -1.4), LOOK = V(1.5, 4.25, -6.25), FOV = 42.5;
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: 'close-up on Milo, the shut slats behind him' };
const B19 = 1.47; // B19 starts 1.47 s into the shot

export default async function ({ W, H, params, renderer }) {
  const beat = params.beat ?? (params.tag === 'b19' ? 'B19' : 'B18');
  const t = params.t ?? (beat === 'B19' ? 2.3 : 0.5);
  const grip = EASE.out(remap(t, 0, 0.4));
  const nt = t - B19 - 0.6; // the nod: 0..0.5 s
  const nod = nt < 0 ? 0 : nt < 0.25 ? EASE.inOut(nt / 0.25) : nt < 0.5 ? 1 - EASE.inOut((nt - 0.25) / 0.25) : 0;
  const relax = EASE.inOut(remap(t, B19, B19 + 0.6));

  const { scene, apt, envTex } = barricadeSet(renderer, beat, { fog: 0.01, hemi: params.hemi ?? 0.17, env: 0.13 });
  const couch = apt.userData.couch;

  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  seat(milo, { x: SEAT.milo.x, z: SEAT.milo.z - (params.dz ?? 0.35), lean: 0.01, yaw: params.myaw ?? 0.15 }); // B5: 0.35 toward the closet, turned 9 deg to the lens (legs off frame)
  const up = 0.05 * grip - 0.025 * relax; // shoulders
  mr.armR.position.y += up; mr.armL.position.y += up;
  mr.head.rotation.set(0.1 + 0.28 * nod, (params.hy ?? 0.08) + 0.04 * relax, 0.02);
  setFace(milo, t >= B19 ? FACE_VARIANTS.miloDeadpan : FACE_VARIANTS.miloScared);
  const dec = mr.head.getObjectByName('FACE'); dec.material.clearcoat = 0; dec.material.roughness = 0.85; dec.material.specularIntensity = 0.3;
  milo.updateMatrixWorld(true);
  const phone = blankPhone({ scale: 1.1, glow: 0xa9c8ff, intensity: 1.2 }); scene.add(phone);
  const g = 0.04 * grip;
  const A = params.at ?? [0.2, 3.85, 1.85], HR = params.hr ?? [-0.12, 3.5, 1.65], HL = params.hl ?? [0.6, 3.55, 1.65]; // (review fix) grip raised to his upper chest
  phoneInHands(milo, phone, { at: A, hands: [[HR[0] + g, HR[1], HR[2]], [HL[0] - g, HL[1], HL[2]]], screenTo: facePoint(milo, 0.3, -0.25) });

  // Brody at the far end: B5 cheat, left out of this close-up (on the long lens only a sliver of his yellow shoulder
  // would cut the left frame edge); params.brody = true puts him back.
  const brody = makeBrody({ sandals: false }); if (params.brody) scene.add(brody);
  seat(brody, { ...SEAT.brody, lean: -0.05 });
  brody.userData.rig.head.rotation.set(0.15, 0.3, 0);
  restOn(brody.userData.rig.armR, V(0.8, 3.15, BARRICADE.armFrontDoor.z + 0.1), [couch]);
  restOn(brody.userData.rig.armL, V(SEAT.brody.x - 1.0, 2.9, -9.3), [couch, brody.userData.rig.legL]);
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
  report(params, camera, W, H, { miloHead: mh, phone: phone.position, handR: handPos(mr.armR, 0.5), handL: handPos(mr.armL, 0.5), chin: facePoint(milo, 0.6, -0.6), slatsKnobTop: V(3.45, 7.4, -7.1), slatsKnobBot: V(3.45, 3.0, -7.1), brodyHead: headWorld(brody) });
  if (params.report) console.error('PARTS ' + JSON.stringify(partHits('milo', milo, { couch, blanket: apt.userData.blanket, closet: apt.userData.closet })) + ' phone ' + vertDepth(phone, milo).toFixed(3) + ' armR-head ' + vertDepth(mr.armR, mr.head).toFixed(3) + ' armL-couch ' + vertDepth(mr.armL, couch).toFixed(3));
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(mh), aperture: params.ap ?? 0.0012, maxblur: 0.007 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, () => key.update(), 1); },
  };
}
