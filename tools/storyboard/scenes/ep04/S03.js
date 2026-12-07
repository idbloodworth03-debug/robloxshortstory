// S03 (Part 4 "Never Dark", B03 0:04.56 until the cut on 'His', and B05 0:12.03 until the cut on 'Then'): Milo behind
// the old flashlight (Part 3's S20 re-staged), the beam toward the lens with a soft warm flare off the old bulb. A local
// three.js storyboard mockup (not AI output, not a final frame). The monster and Brody are behind the lens.
// ANIMATION (step 4, edit/timeline.json; lib/ep04-anim-g1.js): one pose function serves the stills and the clips (a frame
// at a still's time is the still exactly). S03a (B03 to the cut on 'His'): held still to the 'raise' event (f9), a small
// gather down (anticipation, f3-f16), then up on his toes and the light up on the state's raiseK (EASE.inOut [0.3,
// 'hand']), still rising at the cut (S03-end's look). S03b (B05 to the cut on 'Then'): the light held up (raiseK 1), the
// dim on f9 (dimK, EASE.out over 0.3-1.3 s: the flare yellows and sags, then steadies weaker), the flat look on 'maybe'
// (eyes and head up to the bulb f65-f73, deadpan from f70), held to the cut (S03-b05). The lights follow the bulb and
// his head every frame (the key, the bounce, the room glow, the cold rim and fill); the flare overlay follows the bulb.
//   B03 'So I lift the light over my head.': Milo goes up on his toes and lifts the flashlight from his chest to over his
//       head; the flare climbs with it. The beam never leaves its fingers (it is aimed at BEAM_AIM all the way up).
//   B05 'Remote batteries. Twenty minutes, maybe.': arms still high; the flare yellows and dims a touch, then steadies,
//       weaker ('beam-dim'); Milo gives the flashlight one flat look (deadpan decal, head tipped up to it).
// THE RIG LIMIT (reported): the toy's arms are rigid, 3 units apart at the shoulders, 1.91 long, 1 thick; the barrel is
// 0.32 across. Two hands can't meet on it over his head without one arm passing through his head (and BULB_RAISED's y
// 7.15 is ~0.9 above anything he can reach on his toes). So, as in Part 3's S20, the flashlight is in his LEFT hand
// (screen right), that arm locked straight up and leaning in over his head (RAISE_S03: the shoulder shrugged, his head
// tipped away from it), the bulb above and beside his hair; his free right fist comes in to his chest (a two-hand grip on
// the barrel up there is out of reach: shoulders 3 apart, the hand 1.91 out, his hair 1.65 over the shoulder pivots).
// The bulb here sits where his hand can hold it (rep.bulb; the off-screen beam in S01/S02/S04 keeps the set's
// BULB_RAISED / closeCheat: a lighting cheat, the same light from further back and higher).
// FRAMES (params.tag):
//   ''        S03.png         B03 t 0: the flashlight at his chest, Part 3's S20 pose (bulb = BULB_HELD exactly).
//   'end'     S03-end.png     B03 just before the cut on 'His' (raiseK ~0.64): on his toes, the light at head height and rising.
//   'raised'  S03-raised.png  B05 t 0: the flashlight over his head (raiseK 1), the beam not yet dimmed.
//   'b05'     S03-b05.png     B05 just before the cut on 'Then': the flare yellowed and dimmer (dimK 1), the flat look up.
// CAMERA: S20's position, pulled wider and tilted up so the raised light stays in frame (CAMERA below).
// LIGHT: 'beam-raised' (B03) / 'beam-dim' (B05) from lib/ep04-set.js with `from` = the bulb in his hand; S20's faint warm
// bounce on his face (no shadows); COLD_S03 (review fix: the frame read as a black void): a cold rim from behind, screen
// left, and a cold RectAreaLight fill from the window side; the flare in the overlay pass (flareOverlay: S20's halo,
// streak and ghost).
import * as THREE from 'three';
import { makeFlashlightP3, MILO_BEAM_SPOT } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { shotBake } from '../../lib/ep02v2-s0813.js';
import { animBake } from '../../lib/ep03-anim-g4.js';
import { segOfG1, raiseAtS03, dimAt, flatLookAt, bump, subsG1 } from '../../lib/ep04-anim-g1.js';
import { setupStateP4, makeApartmentP4, lightStateP4, BULB_HELD, BEAM_AIM, BEAM_HELD, BEAM_DIM, BEATS_P4, WORDS_P4, mkCam, V } from '../../lib/ep04-set.js';
import { P, v3, r2, pxP4, layoutP4, flareOverlay } from '../../lib/ep04-shots-apt.js';
import { faceDir, seen, under, facePt } from '../ep03/S11-S20-lib.js';

export const CAMERA = { pos: [-0.7, 5.3, 5.6], target: [-8.5, 4.55, 5.95], fov: 50, label: 'S03 (S20 widened)' };
const B05_THEN = WORDS_P4.B05.Then;
export const TAGS = {
  '': { beat: 'B03', t: 0 }, end: { beat: 'B03', t: WORDS_P4.B03.His - 0.001 },
  raised: { beat: 'B05', t: 0 }, b05: { beat: 'B05', t: B05_THEN - 0.001 },
};
// Review fix (S03 raise): one straight arm, the light at the top of it (see THE RIG LIMIT above): inward (rad) the arm's
// lean in over his head, roll (rad) his head tipped away from it, shrug the shoulder's lift, chest the free fist's
// direction from his right shoulder ([left, up, forward] weights in his frame).
export const RAISE_S03 = { inward: 0.27, roll: 0.16, shrug: 0.14, chest: [1.3, -0.65, 0.9] };
// Review fix (look, the black void): a cold rim from behind him, screen left (the laundromat's far glow through the
// window behind him), on his hair, shoulders and both arms; a cold night fill from the window side. No shadows.
export const COLD_S03 = { rim: 13, rimHex: 0x8aa8e8, fill: 1.5, fillHex: 0x5a6c9e };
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
  const seg = segOfG1(params, 'S03');
  const tag = seg.anim ? (seg.seg === 'b' ? 'raised' : '') : (params.tag || ''); const T = TAGS[tag]; if (!T) throw new Error('S03: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: +T.t.toFixed(3) };
  const isB05 = T.beat === 'B05';
  const scene = new THREE.Scene();
  const s = setupStateP4('S03', { beat: T.beat, t: P(params, 't', T.t) });
  const apt = makeApartmentP4(s); scene.add(apt);
  const k0 = P(params, 'raise', s.raiseK), dim0 = P(params, 'dim', s.dimK || 0);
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
  const armLy0 = mr.armL.position.y;
  const side = V(Math.cos(yaw), 0, -Math.sin(yaw));   // his left (rig +x) in world
  // straight up, a 9-degree lean forward and P(inward) in over his head (the arm's axis stays > 1.12 from his head's)
  const inward = P(params, 'inward', RAISE_S03.inward), shrug = P(params, 'shrug', RAISE_S03.shrug), roll = P(params, 'roll', RAISE_S03.roll);
  const dirL1 = fwd.clone().multiplyScalar(Math.sin(0.16)).addScaledVector(up, Math.cos(0.16)).addScaledVector(side, -Math.sin(inward)).normalize();
  // the right (free) hand: from S20's tuck to a fist held in front of his chest (review fix: no empty hand up in the dark,
  // which read as a shrug or a surrender; the one straight arm with the light at the top of it reads as the lift)
  const chest = side.clone().multiplyScalar(RAISE_S03.chest[0]).addScaledVector(up, RAISE_S03.chest[1]).addScaledVector(fwd, RAISE_S03.chest[2]).normalize();
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  // 2. the raise (one pose function: the stills and every clip frame). k: raiseK; look: 0 eyes down the beam, 1 the flat
  //    look up at the bulb; deadpan: the face; sink: the gather before he pushes up (world units, <= 0).
  //    Up on his toes; the left arm swings from the held line to straight up (a 9-degree forward lean), the flashlight
  //    riding on the hand, re-aimed at BEAM_AIM all the way; the right arm untucks to the fist at his chest.
  function pose(k, { look = 0, deadpan = false, sink = 0 } = {}) {
    const lift = 0.28 * smooth(0, 0.6, k);
    milo.position.y = sink ? lift + sink : lift;
    mr.armL.position.y = armLy0 + shrug * smooth(0.3, 1, k);   // the shoulder lifts into the reach
    milo.updateMatrixWorld(true);
    // the head tips away from the raised arm (his right), so the arm can pass in over it and the light sits over his head
    const headRoll = roll * smooth(0.2, 1, k);
    mr.head.rotation.set(0, 0, headRoll, 'XYZ'); milo.updateMatrixWorld(true);
    const dirL = slerpV(dirL0, dirL1, smooth(0, 1, k));
    const shL = mr.armL.getWorldPosition(V(0, 0, 0));
    aimArm(milo, mr.armL, dirL, 1.91);
    const grip = shL.clone().addScaledVector(dirL, REACH);
    const bulb = placeOnGrip(fl, grip, BEAM_AIM);
    mr.armR.rotation.set(-0.3, 0, 0.7);
    const dirR = k > 0 ? slerpV(dirR0, chest, smooth(0, 0.45, k)) : dirR0;
    if (k > 0) aimArm(milo, mr.armR, dirR, 1.91);
    milo.updateMatrixWorld(true);
    const eye = facePt(milo);
    // 3. the face: scared, eyes down the beam on Brody (a touch toward the lens, as S20); B05's end: the flat look up at it
    const toCam = camPos.clone().sub(eye).normalize();
    const dBeam = () => BEAM_AIM.clone().sub(eye).normalize().lerp(toCam, 0.3);
    const dBulb = () => bulb.clone().add(V(0, 0.1, 0)).sub(eye).normalize().lerp(toCam, 0.25);
    const dir = look <= 0 ? dBeam() : look >= 1 ? dBulb() : dBeam().normalize().lerp(dBulb().normalize(), look);
    faceDir(milo, dir, { roll: headRoll }); setFace(milo, deadpan ? FACE_VARIANTS.miloDeadpan : FACE_VARIANTS.miloScared);
    milo.updateMatrixWorld(true);
    return { k, lift, grip, bulb, eye, axis: BEAM_AIM.clone().sub(bulb).normalize() };
  }
  // the clips' timing (lib/ep04-anim-g1.js): S03a the state's raise (+ the gather), S03b the dim and the flat look
  const GATHER = { f: [3, 16], depth: 0.07 };
  const stateAt = (t) => {
    if (!seg.anim) return { k: k0, dimK: isB05 ? dim0 : 0, look: tag === 'b05' ? 1 : 0, deadpan: tag === 'b05', sink: 0 };
    const bt = seg.bt(t), fl2 = flatLookAt(seg, t);
    return { k: raiseAtS03(T.beat, bt), dimK: dimAt(T.beat, bt), look: fl2.k, deadpan: fl2.deadpan,
      sink: seg.id === 'S03a' ? -GATHER.depth * bump(t * 30, GATHER.f[0], GATHER.f[1]) : 0 };
  };
  const st0 = stateAt(0);
  let p = pose(st0.k, st0);
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // 4. light: the beam from the bulb in his hand; B05 yellowed and dimmer
  const L = isB05 ? lightStateP4(renderer, scene, apt, 'beam-dim', { camera, from: p.bulb, dim: st0.dimK })
    : lightStateP4(renderer, scene, apt, 'beam-raised', { camera, from: p.bulb });
  // S20's faint warm bounce off the lit room onto his face (no shadows; cut off just past him)
  const bounce = new THREE.SpotLight(0xffffff, 0, 1, 0.34, 0.9, 1.2); scene.add(bounce, bounce.target);
  // the lit room's glow back onto him (the beam lands 14 units away and the room bounces it): a broad warm panel out in
  // front of him, low, so his raised arms, his hands and the flashlight's body read against the dark kitchen (no shadows)
  // (a spot with a range: it stops 1.2 past him, so the kitchen wall behind him stays dark, as S20's bounce)
  const room = new THREE.SpotLight(0xffffff, 0, 1, 0.55, 1.0, 1.0); scene.add(room, room.target);
  const rk = P(params, 'rim', COLD_S03.rim), fk = P(params, 'cfill', COLD_S03.fill);
  let rim = null, cfill = null;
  if (rk > 0) {   // COLD_RIM: from behind him, screen left, high (no shadow)
    rim = new THREE.SpotLight(COLD_S03.rimHex, rk, 0, 0.5, 0.7, 1.2); rim.castShadow = false; rim.name = 'S03_COLD_RIM'; scene.add(rim, rim.target); }
  if (fk > 0) {   // COLD_FILL: the night through the window, soft, broad
    cfill = new THREE.RectAreaLight(COLD_S03.fillHex, fk, 4, 6); cfill.name = 'S03_COLD_FILL'; scene.add(cfill); }
  const cWarm = [new THREE.Color(0xd8a27a), new THREE.Color(0xd89a50)], cRoom = [new THREE.Color(0xc8946a), new THREE.Color(0xc8903c)];
  const cKey = [new THREE.Color(BEAM_HELD.color), new THREE.Color(BEAM_DIM.color)];
  function lightAt(p, dimK, { key = true } = {}) {
    const dk = isB05 ? dimK : 0, dimI = 1 + (BEAM_DIM.k - 1) * dk;
    if (key) {   // the key spot rides the bulb ('beam-dim': lightStateP4's own colour and intensity for dimK)
      L.key.position.copy(p.bulb); L.key.updateMatrixWorld(true);
      if (isB05) { L.key.color.copy(cKey[0]).lerp(cKey[1], dk); L.key.intensity = BEAM_HELD.intensity * (1 + (BEAM_DIM.k - 1) * dk); }
    }
    fl.userData.setOn(dimI);
    if (isB05) fl.userData.bulb.material.emissive.set(BEAM_HELD.color).lerp(cKey[1], dk);
    const bounceAt = p.eye.clone().add(V(0, -0.35, 0)), bounceFrom = p.bulb.clone().addScaledVector(p.axis, 4).add(V(0, 0.6, 0));
    bounce.color.copy(cWarm[0]).lerp(cWarm[1], dk); bounce.intensity = P(params, 'bounce', 14) * dimI; bounce.distance = bounceFrom.distanceTo(bounceAt) + 1.4;
    bounce.position.copy(bounceFrom); bounce.target.position.copy(bounceAt);
    const mid = milo.position.clone().add(V(0, 4.9, 0));
    const roomFrom = mid.clone().addScaledVector(fwd, 4.5).add(V(0, -0.9, 0)).addScaledVector(side, -0.6);
    room.color.copy(cRoom[0]).lerp(cRoom[1], dk); room.intensity = P(params, 'room', 9) * dimI; room.distance = roomFrom.distanceTo(mid) + 1.2;
    room.position.copy(roomFrom); room.target.position.copy(mid);
    if (rim) { const at = mr.head.getWorldPosition(V(0, 0, 0)).add(V(0, -0.6, 0)).addScaledVector(side, 0.4);
      rim.position.copy(at).addScaledVector(fwd, -4.0).addScaledVector(side, -2.6).add(V(0, 2.6, 0)); rim.target.position.copy(at); }
    if (cfill) { const at = milo.position.clone().add(V(0, 4.2, 0));
      cfill.position.copy(at).addScaledVector(fwd, -2.5).addScaledVector(side, -3.0).add(V(0, 1.0, 0)); cfill.lookAt(at); }
    for (const o of [bounce, bounce.target, room, room.target, rim, rim && rim.target, cfill]) if (o) o.updateMatrixWorld(true);
  }
  lightAt(p, st0.dimK, { key: false });
  L.finish();
  const { bulb, eye, grip, axis } = p, k = st0.k, dimK = st0.dimK, lift = p.lift;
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
  rep.state = { light: L.name, raiseK: +k.toFixed(3), dimK: +(isB05 ? dimK : 0).toFixed(3), lift: +lift.toFixed(3) };
  rep.bulb = r2(bulb); rep.grip = r2(grip); rep.armAxisToHeadAxis = { L: armClear(mr.armL), R: armClear(mr.armR), need: 0.62 + 0.5 };
  rep.seen = { bulb: seen(camera, [apt, milo, fl], bulb.clone().addScaledVector(axis, 0.03), (o) => under(o, fl)).ok, face: seen(camera, [apt, milo, fl], eye, (o) => under(o, milo)).ok };
  rep.px = pxP4(camera, { bulb, eye, headTop: mr.head.localToWorld(V(0, 0.9, 0)), handL: mr.armL.localToWorld(V(0, -1.91, 0)), handR: mr.armR.localToWorld(V(0, -1.91, 0)) });
  rep.layout = layoutP4(rep.px, ['bulb', 'eye']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  const bake = { focus: eye, aperture: P(params, 'ap', 0.0006), maxblur: 0.008, exposure: P(params, 'exposure', 1.25),
    bloom: { strength: 0.5, radius: 0.6, threshold: 0.8 }, post: { grain: 0.05, vignette: 0.5 } };
  // the soft warm flare at the bulb (S20's); B05 yellows and weakens it
  const flareK = (p, dk) => P(params, 'flare', 1) * (isB05 ? 1 - 0.4 * dk : 1) * (0.55 + 0.45 * Math.max(0, p.axis.dot(camPos.clone().sub(p.bulb).normalize())) ** 6);
  if (!seg.anim) {
    const job = shotBake(renderer, scene, camera, W, H, bake);
    const F = flareK(p, dimK);
    job.overlay = flareOverlay(camera, W, H, bulb, F, { warm: isB05 ? dimK : 0 });
    rep.flareK = +F.toFixed(2);
    return job;
  }
  // the clip: every (sub-)frame re-poses Milo and moves the lights with him; the flare follows the bulb
  const setState = (t) => { const st = stateAt(t); p = pose(st.k, st); lightAt(p, st.dimK); };
  const job = animBake(renderer, scene, camera, W, H, { ...bake, focus: () => p.eye, setState,
    subs: seg.id === 'S03b' ? subsG1([[64, 74, 3]], 1) : subsG1([[2, 17, 2]], 1) });
  job.overlay = (g, W2, H2, t) => { const st = stateAt(t); const q = pose(st.k, st); lightAt(q, st.dimK);
    flareOverlay(camera, W2, H2, q.bulb, flareK(q, st.dimK), { warm: isB05 ? st.dimK : 0 })(g); };
  return job;
}
