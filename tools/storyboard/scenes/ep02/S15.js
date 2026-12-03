// S15 (B22 0:39.22-0:40.85, 1.63 s = 49 frames): MEDIUM CLOSE-UP on Brody on the barricade couch, static (no punch-in:
//   the last laugh never gets one).
// Story: B22 "Honestly? It does a better you." (BRODY, whispered; a tiny low 'womp' after 'you'; the ringback goes on
//   under, a third ring). Impressed: Brody leans in to Milo, one hand cupped by his mouth, then nods to himself.
// Approved composition: from the hallway's coat-hook side, level with his
//   eyes, ~10 degrees to his right (the lens behind the coat-hook wall, hidden: B5 cheat as in S14): Brody chest-up, head
//   upper-middle (~y 740 px, left of centre), leaning toward screen RIGHT (Milo's side, screen direction kept:
//   Brody LEFT / Milo RIGHT), his LEFT block hand raised beside his mouth on Milo's side, cupped (framing the grin,
//   not covering it); the grin decal almost frontal; behind him the hinge end of the shut louvered closet (dark gaps) and the plain
//   wall. Milo is off frame right (his phone, held out between them, lights Brody from below-right). Nothing important
//   below y 1450.
// START (S15.png, local t 0.5): the lean held, hand at his mouth, mid-whisper.
// MOTION (for the animatic): 0.0-0.3 he leans in (upper body ~8 degrees toward Milo, head turned to him) and the hand
//   comes up; 0.3-1.1 the whisper; 1.1-1.5 he settles back a little and gives himself one small nod (down 0.15 s, up
//   0.2 s), the hand dropping; 1 sub-frame.
// LIGHT (one key, B6): the phone SCREEN in Milo's hand off frame right, low (cold #9fc4ff face-key spot), on the right
//   side of his face, his cupped hand and the beanie's front; a faint cold night fill from the living room and a cold
//   rim from the front-door end on the beanie and his right shoulder; the flashlight OFF. Fog 0.012.
// DoF: focus on Brody's head (aperture 0.0009). Bloom: none crosses (no practical in frame).
//
// CHARACTER LOCK (VIDEO_RULES B4; SERIES_BIBLE):
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// params: { t (local s), report }
import * as THREE from 'three';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, restOn, screenKey, coldNight, upperPivot, hideLeftWall, headWorld, facePoint, partHits, vertDepth, SEAT, V, blankPhone, handPos, aimLimb, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';

const CAM = V(-6.5, 5.8, -11.1), LOOK = V(1.4, 5.1, -9.3), FOV = 42, NEAR = 1.0;
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: 'medium close-up on Brody leaning in to whisper' };

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0.5;
  const lin = EASE.inOut(remap(t, 0, 0.3)) * (1 - 0.35 * EASE.inOut(remap(t, 1.1, 1.4)));
  const nt = t - 1.15, nod = nt < 0 ? 0 : nt < 0.15 ? EASE.inOut(nt / 0.15) : nt < 0.35 ? 1 - EASE.inOut((nt - 0.15) / 0.2) : 0;
  const handUp = EASE.inOut(remap(t, 0.05, 0.3)) * (1 - EASE.inOut(remap(t, 1.1, 1.45)));

  const { scene, apt, envTex } = barricadeSet(renderer, 'B22', { fog: 0.012, hemi: params.hemi ?? 0.17, env: 0.13 });
  const ud = apt.userData, couch = ud.couch;
  hideLeftWall(apt); // the lens stands behind the coat-hook wall (B5 cheat, as S14; never in frame)

  // ---- Brody: seated at the front-door end, upper body leaning toward Milo (his left, +z) and a hair forward
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  seat(brody, { ...SEAT.brody, lean: -0.04, yaw: params.byaw ?? 0.0 });
  const up = upperPivot(brody);
  up.rotation.set((params.fwd ?? 0.1) * lin, 0, -(params.lean ?? 0.14) * lin);
  br.head.rotation.set(0.04 + 0.22 * nod, (params.hy ?? 0.1) * lin, -0.05 * lin);
  { const d = br.head.getObjectByName('FACE'); d.material.clearcoat = 0; d.material.roughness = 0.85; d.material.specularIntensity = 0.3; }
  brody.updateMatrixWorld(true);
  // his LEFT hand up beside his mouth, on Milo's side: a target in the upper body's frame (shoulder at (1.5, 1.95, 0)),
  // ~1.8 from the shoulder so the rigid arm's block hand lands at mouth height just left of his face, in front of it
  // (the lens sits ~10 degrees to his right, so the hand frames the grin instead of covering it)
  const mouthL = V(...(params.hm ?? [0.65, 2.45, 1.5])).applyMatrix4(up.matrixWorld);
  const rest = V(SEAT.brody.x - 0.25, 2.6, -8.7);
  aimLimb(br.armL, rest.clone().lerp(mouthL, handUp), params.tw ?? -0.6);
  restOn(br.armR, V(0.8, 3.15, BARRICADE.armFrontDoor.z + 0.1), [couch]);

  // ---- Milo off frame right, the phone held out between them (S14's B21/B23 pose)
  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  seat(milo, { ...SEAT.milo, lean: -0.09, yaw: -0.05 });
  mr.head.rotation.set(0.22, -0.24, -0.01);
  aimLimb(mr.armR, V(...(params.mh ?? [0.43, 3.6, -7.3])), 0); // a hair lower and closer than S14's (clears Brody's raised arm)
  const phone = blankPhone({ scale: 1.15, glow: 0x7fa6ff, intensity: 1.0 }); scene.add(phone);
  const PP = handPos(mr.armR, 0.1).add(V(-0.12, 0.62, 0));
  phone.position.copy(PP); phone.up.set(0, 0, -1); phone.lookAt(PP.clone().add(V(-Math.sin(0.8), Math.cos(0.8), 0)));
  restOn(mr.armL, V(0.9, 3.15, BARRICADE.armLiving.z - 0.05), [couch]);
  scene.updateMatrixWorld(true);

  // ---- light
  const bFace = facePoint(brody, 0.45, -0.1);
  const key = screenKey(scene, phone, [{ at: bFace, k: params.bk ?? 26 }, { at: facePoint(milo, 0.4, -0.1), k: 16 }], { rect: params.rect ?? 5, point: params.pt ?? 2.2, screen: 0.75, angle: 0.42 });
  coldNight(scene, { fill: params.fill ?? 1.8, fillPos: V(-2.5, 7.0, -1.5), fillAt: V(0.5, 3.0, -9.5), rim: params.rim ?? 14, rimPos: V(-1.0, 8.8, -13.6), rimAt: V(1.7, 5.8, -10.0), rimAngle: 0.35 });
  const spill = new THREE.PointLight(0x8fb0f0, params.spill ?? 1.6, 6, 1.6); spill.position.copy(PP).add(V(0.6, 1.9, 0)); scene.add(spill);
  // the screen's bounce off the hallway's left wall: a faint cold lift on the front of his raised hand
  const bounce = new THREE.PointLight(0x7f95c8, params.bo ?? 1.2, 3.5, 1.6); bounce.position.set(-1.4, 5.0, -9.2); scene.add(bounce);
  finishMetal(scene, envTex, 2.5);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, NEAR, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK); camera.updateMatrixWorld(true);
  const bh = headWorld(brody);
  report(params, camera, W, H, { brodyHead: bh, mouthL, handL: handPos(br.armL, 0.2), band: handPos(br.armR, 0.6), phone: PP, miloHead: headWorld(milo), hingeTop: V(3.45, 7.4, -10.1) });
  if (params.report) console.error('PARTS ' + JSON.stringify(partHits('brody', brody, { couch, blanket: ud.blanket, closet: ud.closet, milo })) + ' armL-head ' + vertDepth(br.armL, br.head).toFixed(3) + ' armL-milo ' + vertDepth(br.armL, milo).toFixed(3) + ' torso-blanket ' + vertDepth(br.torso, ud.blanket).toFixed(3) + ' torso-couch ' + vertDepth(br.torso, couch).toFixed(3));
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(bh), aperture: params.ap ?? 0.0009, maxblur: 0.006 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.95 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, () => key.update(), 1); },
  };
}
