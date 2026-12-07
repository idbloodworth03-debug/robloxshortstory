// S03 (Part 4 "Never Dark", B03 0:04.56 until the cut on 'His', and B05 0:12.03 until the cut on 'Then'): Milo behind
// the old flashlight (Part 3's S20 re-staged), the beam toward the lens with a soft warm flare off the old bulb. A local
// three.js storyboard mockup (not AI output, not a final frame). The monster and Brody are behind the lens.
//   B03 'So I lift the light over my head.': Milo goes up on his toes and lifts the flashlight from his chest to over his
//       head; the flare climbs with it. The beam never leaves its fingers (it is aimed at BEAM_AIM all the way up).
//   B05 'Remote batteries. Twenty minutes, maybe.': arms still high; the flare yellows and dims a touch, then steadies,
//       weaker ('beam-dim'); Milo gives the flashlight one flat look (deadpan decal, head tipped up to it).
// THE RIG LIMIT (reported): the toy's arms are rigid, 3 units apart at the shoulders, 1.91 long, 1 thick; the barrel is
// 0.32 across. Two hands can't meet on it over his head without one arm passing through his head (and BULB_RAISED's y
// 7.15 is ~0.9 above anything he can reach on his toes). So, as in Part 3's S20, the flashlight is in his LEFT hand
// (screen right), that arm locked straight up; his right arm rises with it, mirrored, open hand high beside it: both arms
// up, the stretch reads. The bulb here sits where his hand can hold it (rep.bulb; the off-screen beam in S01/S02/S04
// keeps the set's BULB_RAISED / closeCheat: a lighting cheat, the same light from further back and higher).
// FRAMES (params.tag):
//   ''        S03.png         B03 t 0: the flashlight at his chest, Part 3's S20 pose (bulb = BULB_HELD exactly).
//   'end'     S03-end.png     B03 just before the cut on 'His' (raiseK ~0.64): on his toes, the light at head height and rising.
//   'raised'  S03-raised.png  B05 t 0: the flashlight over his head (raiseK 1), the beam not yet dimmed.
//   'b05'     S03-b05.png     B05 just before the cut on 'Then': the flare yellowed and dimmer (dimK 1), the flat look up.
// CAMERA: S20's position, pulled wider and tilted up so the raised light stays in frame (CAMERA below).
// LIGHT: 'beam-raised' (B03) / 'beam-dim' (B05) from lib/ep04-set.js with `from` = the bulb in his hand; S20's faint warm
// bounce on his face (no shadows); the flare in the overlay pass (flareOverlay: S20's halo, streak and ghost).
import * as THREE from 'three';
import { makeFlashlightP3, MILO_BEAM_SPOT } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { shotBake } from '../../lib/ep02v2-s0813.js';
import { setupStateP4, makeApartmentP4, lightStateP4, BULB_HELD, BEAM_AIM, BEAM_HELD, BEAM_DIM, BEATS_P4, WORDS_P4, mkCam, V } from '../../lib/ep04-set.js';
import { P, v3, r2, pxP4, layoutP4, flareOverlay } from '../../lib/ep04-shots-apt.js';
import { faceDir, seen, under, facePt } from '../ep03/S11-S20-lib.js';

export const CAMERA = { pos: [-0.7, 5.3, 5.6], target: [-8.5, 4.55, 5.95], fov: 50, label: 'S03 (S20 widened)' };
const B05_THEN = WORDS_P4.B05.Then;
export const TAGS = {
  '': { beat: 'B03', t: 0 }, end: { beat: 'B03', t: WORDS_P4.B03.His - 0.001 },
  raised: { beat: 'B05', t: 0 }, b05: { beat: 'B05', t: B05_THEN - 0.001 },
};
const GRIP = V(0, -0.24, -0.15);   // S20: the hand's centre under the barrel's middle (flashlight-local)
const REACH = 1.75;                 // S20: shoulder to that grip point with the arm straight
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const slerpV = (a, b, k) => { const q = new THREE.Quaternion().setFromUnitVectors(a, b); return a.clone().applyQuaternion(new THREE.Quaternion().slerp(q, k)); };

// the flashlight with the grip point at `grip`, its axis on BEAM_AIM (a few passes: the bulb moves as it turns)
function placeOnGrip(fl, grip, aim) {
  let axis = aim.clone().sub(grip).normalize();
  for (let i = 0; i < 4; i++) {
    fl.quaternion.setFromUnitVectors(V(0, 0, 1), axis);
    fl.position.copy(grip).sub(GRIP.clone().applyQuaternion(fl.quaternion)); fl.updateMatrixWorld(true);
    axis = aim.clone().sub(fl.localToWorld(V(0, 0, 0.93))).normalize();
  }
  return fl.localToWorld(V(0, 0, 0.93));
}
function aimArm(fig, arm, dirW, len) {   // the arm (pivot at the shoulder) pointing along the world direction dirW
  arm.parent.updateWorldMatrix(true, false);
  const q = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  arm.quaternion.setFromUnitVectors(V(0, -1, 0), dirW.clone().normalize().applyQuaternion(q)); fig.updateMatrixWorld(true);
  return arm.localToWorld(V(0, -len, 0));
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S03: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: +T.t.toFixed(3) };
  const scene = new THREE.Scene();
  const s = setupStateP4('S03', { beat: T.beat, t: P(params, 't', T.t) });
  const apt = makeApartmentP4(s); scene.add(apt);
  const k = P(params, 'raise', s.raiseK), dimK = P(params, 'dim', s.dimK || 0);
  const fl = makeFlashlightP3(); scene.add(fl); fl.userData.setSlot(true); fl.userData.setBatteryDoor(false);
  // 1. the held solve (S20): bulb BULB_HELD on the beam, Milo slid until his straight left arm reaches the grip
  const axis0 = BEAM_AIM.clone().sub(BULB_HELD).normalize();
  fl.quaternion.setFromUnitVectors(V(0, 0, 1), axis0); fl.position.copy(BULB_HELD).addScaledVector(axis0, -0.93); fl.updateMatrixWorld(true);
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  const yaw = Math.atan2(axis0.x, axis0.z);
  const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), up = V(0, 1, 0);
  milo.position.set(0, 0, 0); milo.rotation.set(0, yaw, 0); milo.updateMatrixWorld(true);
  const g0 = fl.localToWorld(GRIP.clone()), sh0 = mr.armL.getWorldPosition(V(0, 0, 0));
  const dy = g0.y - sh0.y, horiz = Math.sqrt(Math.max(0, REACH * REACH - dy * dy));
  const shWant = g0.clone().addScaledVector(fwd, -horiz);
  milo.position.set(shWant.x - sh0.x, 0, shWant.z - sh0.z); milo.updateMatrixWorld(true);
  const dirL0 = g0.clone().sub(mr.armL.getWorldPosition(V(0, 0, 0))).normalize();
  rep.miloAt = r2(milo.position); rep.toBeamSpot = +V(milo.position.x, 0, milo.position.z).distanceTo(MILO_BEAM_SPOT).toFixed(2);
  // S20's right arm: tucked across in front of him (fist by his hip)
  mr.armR.rotation.set(-0.3, 0, 0.7); milo.updateMatrixWorld(true);
  const dirR0 = mr.armR.localToWorld(V(0, -1, 0)).sub(mr.armR.getWorldPosition(V(0, 0, 0))).normalize();
  // 2. the raise: up on his toes; the left arm swings from the held line to straight up (a 9-degree forward lean), the
  //    flashlight riding on the hand, re-aimed at BEAM_AIM all the way; the right arm untucks, then rises mirrored.
  const lift = 0.28 * smooth(0, 0.6, k);
  milo.position.y = lift; milo.updateMatrixWorld(true);
  const side = V(Math.cos(yaw), 0, -Math.sin(yaw));   // his left (rig +x) in world
  // straight up, a 9-degree lean forward and P(inward) in over his head (the arm's axis stays > 1.12 from his head's)
  const inward = P(params, 'inward', 0.17);
  const dirL1 = fwd.clone().multiplyScalar(Math.sin(0.16)).addScaledVector(up, Math.cos(0.16)).addScaledVector(side, -Math.sin(inward)).normalize();
  const dirL = slerpV(dirL0, dirL1, smooth(0, 1, k));
  const shL = mr.armL.getWorldPosition(V(0, 0, 0));
  aimArm(milo, mr.armL, dirL, 1.91);
  const grip = shL.clone().addScaledVector(dirL, REACH);
  const bulb = placeOnGrip(fl, grip, BEAM_AIM);
  // the right arm: the mirror of the left (across his body's centre plane), blended in from the tuck over k 0..0.3
  const mirror = dirL.clone().addScaledVector(side, -2 * dirL.dot(side));
  const dirR = k > 0 ? slerpV(dirR0, mirror, smooth(0, 0.3, k)) : dirR0;
  if (k > 0) aimArm(milo, mr.armR, dirR, 1.91);
  milo.updateMatrixWorld(true);
  const eye = facePt(milo);
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  // 3. the face: scared, eyes down the beam on Brody (a touch toward the lens, as S20); B05's end: the flat look up at it
  const flat = T.beat === 'B05' && tag === 'b05';
  if (flat) { faceDir(milo, bulb.clone().add(V(0, 0.1, 0)).sub(eye).normalize().lerp(camPos.clone().sub(eye).normalize(), 0.25)); setFace(milo, FACE_VARIANTS.miloDeadpan); }
  else { faceDir(milo, BEAM_AIM.clone().sub(eye).normalize().lerp(camPos.clone().sub(eye).normalize(), 0.3)); setFace(milo, FACE_VARIANTS.miloScared); }
  milo.updateMatrixWorld(true);
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // 4. light: the beam from the bulb in his hand; B05 yellowed and dimmer
  const L = T.beat === 'B05' ? lightStateP4(renderer, scene, apt, 'beam-dim', { camera, from: bulb, dim: dimK })
    : lightStateP4(renderer, scene, apt, 'beam-raised', { camera, from: bulb });
  const dimI = 1 + (BEAM_DIM.k - 1) * (T.beat === 'B05' ? dimK : 0);
  fl.userData.setOn(dimI);
  if (T.beat === 'B05') fl.userData.bulb.material.emissive.set(BEAM_HELD.color).lerp(new THREE.Color(BEAM_DIM.color), dimK);
  // S20's faint warm bounce off the lit room onto his face (no shadows; cut off just past him)
  const axis = BEAM_AIM.clone().sub(bulb).normalize();
  const bounceAt = eye.clone().add(V(0, -0.35, 0)), bounceFrom = bulb.clone().addScaledVector(axis, 4).add(V(0, 0.6, 0));
  const bounceCol = new THREE.Color(0xd8a27a).lerp(new THREE.Color(0xd89a50), T.beat === 'B05' ? dimK : 0);
  const bounce = new THREE.SpotLight(bounceCol, P(params, 'bounce', 14) * dimI, bounceFrom.distanceTo(bounceAt) + 1.4, 0.34, 0.9, 1.2);
  bounce.position.copy(bounceFrom); bounce.target.position.copy(bounceAt); scene.add(bounce, bounce.target);
  // the lit room's glow back onto him (the beam lands 14 units away and the room bounces it): a broad warm panel out in
  // front of him, low, so his raised arms, his hands and the flashlight's body read against the dark kitchen (no shadows)
  // (a spot with a range: it stops 1.2 past him, so the kitchen wall behind him stays dark, as S20's bounce)
  const mid = milo.position.clone().add(V(0, 4.9, 0));
  const roomFrom = mid.clone().addScaledVector(fwd, 4.5).add(V(0, -0.9, 0)).addScaledVector(side, -0.6);
  const room = new THREE.SpotLight(new THREE.Color(0xc8946a).lerp(new THREE.Color(0xc8903c), T.beat === 'B05' ? dimK : 0), P(params, 'room', 9) * dimI,
    roomFrom.distanceTo(mid) + 1.2, 0.55, 1.0, 1.0);
  room.position.copy(roomFrom); room.target.position.copy(mid); scene.add(room, room.target);
  L.finish();
  // checks: the bulb and his face seen, nothing of him in the counter / cabinets / lamp, the layout
  { const hits = new Set(); const ob = apt.userData.obstacles || {};
    milo.traverse((o) => { if (!o.isMesh || o.name === 'FACE') return; const bb = new THREE.Box3().setFromObject(o); for (const [n, box] of Object.entries(ob)) if (box.intersectsBox(bb)) hits.add(params.dbg ? n + ':' + (o.name || o.parent.name) + ':' + r2(bb.min) + '/' + r2(bb.max) + ' box ' + r2(box.min) + '/' + r2(box.max) : n); });
    const fb = new THREE.Box3().setFromObject(fl); for (const [n, box] of Object.entries(ob)) if (box.intersectsBox(fb)) hits.add('flashlight:' + n);
    rep.overlaps = [...hits]; }
  // the arms clear of his head (the rig limit above): the smallest distance from the head's axis to each arm's axis
  const hc = mr.head.getWorldPosition(V(0, 0, 0));
  const armClear = (arm) => { const a = arm.getWorldPosition(V(0, 0, 0)), b = arm.localToWorld(V(0, -2.1, 0)); const ab = b.clone().sub(a);
    let best = 1e9; for (let i = 0; i <= 20; i++) { const p = a.clone().addScaledVector(ab, i / 20); if (p.y < hc.y - 0.6 || p.y > hc.y + 0.9) continue; best = Math.min(best, Math.hypot(p.x - hc.x, p.z - hc.z)); }
    return +best.toFixed(2); };
  rep.state = { light: L.name, raiseK: +k.toFixed(3), dimK: +(T.beat === 'B05' ? dimK : 0).toFixed(3), lift: +lift.toFixed(3) };
  rep.bulb = r2(bulb); rep.grip = r2(grip); rep.armAxisToHeadAxis = { L: armClear(mr.armL), R: armClear(mr.armR), need: 0.62 + 0.5 };
  rep.seen = { bulb: seen(camera, [apt, milo, fl], bulb.clone().addScaledVector(axis, 0.03), (o) => under(o, fl)).ok, face: seen(camera, [apt, milo, fl], eye, (o) => under(o, milo)).ok };
  rep.px = pxP4(camera, { bulb, eye, headTop: mr.head.localToWorld(V(0, 0.9, 0)), handL: mr.armL.localToWorld(V(0, -1.91, 0)), handR: mr.armR.localToWorld(V(0, -1.91, 0)) });
  rep.layout = layoutP4(rep.px, ['bulb', 'eye']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  const job = shotBake(renderer, scene, camera, W, H, { focus: eye, aperture: P(params, 'ap', 0.0006), maxblur: 0.008, exposure: P(params, 'exposure', 1.25),
    bloom: { strength: 0.5, radius: 0.6, threshold: 0.8 }, post: { grain: 0.05, vignette: 0.5 } });
  // the soft warm flare at the bulb (S20's); B05 yellows and weakens it
  const F = P(params, 'flare', 1) * (T.beat === 'B05' ? 1 - 0.4 * dimK : 1) * (0.55 + 0.45 * Math.max(0, axis.dot(camPos.clone().sub(bulb).normalize())) ** 6);
  job.overlay = flareOverlay(camera, W, H, bulb, F, { warm: T.beat === 'B05' ? dimK : 0 });
  rep.flareK = +F.toFixed(2);
  return job;
}
