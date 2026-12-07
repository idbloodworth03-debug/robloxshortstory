// S05 (Part 4 "Never Dark", B05 from 'Then' 0:15.44 and B08 0:26.34-0:30.43): wide across the living room from the
// kitchen side. A local three.js storyboard mockup (not AI output, not a final frame).
//   B05 'Then we leave.': Brody by the couch's front (its TV end, beside the coffee table), half turned toward the hall
//       mouth, his right (wristband) arm up and out at the front door, his head turned back to Milo; far right, it stands
//       stooped in Brody's doorway, whole and frozen in Milo's raised, yellowed beam (Milo off frame, under the lens, on
//       his spot by the window); the TV at frame left (the plant for B08). Brody is outside the beam's cone (no shadow of
//       his reaches it).
//   B08 'Light holds it, even when we're gone. One minute away.': Milo, at the TV's near end, lowers the old flashlight
//       onto the TV top with both hands, his eyes on it, never letting the beam leave it; then backs right off it (to
//       between the coffee table and the couch, MILO_TV.end), hands down, still watching it. The propped beam covers it
//       head to feet with nothing between them (beamCoverage / coneCovers); a faint warm haze cone with motes shows the
//       beam's line from the lens to its doorway. Brody is out of frame by the hall mouth (two characters in shot: Milo
//       and it). Cut on 'One' to S07: nothing of it on screen after that.
// FRAMES (params.tag):
//   ''     S05.png      B05 on 'Then' (3.40 s): Brody by the couch, the arm at the front door; it far right, lit.
//   'b08'  S05-b08.png  B08 0.95 s (propK 0.5): Milo lowering the flashlight onto the TV top, both hands, aimed at it.
//   'end'  S05-end.png  B08 just before 'One' (4.04 s): the flashlight standing on the TV (its top clear, >= 40 px long
//                       at phone size), Milo backed off, hands down, the beam on it head to feet.
// CAMERA (CAMERA below): high on the kitchen side, just in front of Milo's spot (his raised flashlight passes under the
// lens in B05, out of frame), looking along the couch at the door wall: the TV and Milo at frame left, the couch up the
// middle, Brody's doorway right of centre with it whole in it. Why here (REF-propped-beam fix): seen from the kitchen side
// at the hall end (REF's lens) or anywhere below the counter, the couch's back and right arm hide its shins and feet (a ray
// test over 22,000 samples of it, the shins y 0.3-1.6: 56 % seen from z 3.5); from z 4.5 up, 91 % (the rest is the inner
// face of its near shin, behind the couch arm from every kitchen-side lens). Its fingertips sit about 40 px into the
// right UI column at its top (y ~500 of 1920, above the buttons). B08 (CAMERA_B08): the same lens, fov 81 -> 74, so the
// flashlight on the TV is 128 px long at 1080 (43 px at phone size); its raised hand runs off the right edge.
// LIGHT: B05 'beam-dim' from the bulb in Milo's raised hands (S03's raised bulb, BULB_S03; dimK from the state) + a small
// warm spill on Brody from Milo's side (BRODY_SPILL, his face reads; narrowed, so no warm pool on the wall) and a small
// warm lift on his raised hand (HAND_WARM: skin and the orange band, not cold gray). B08 'beam-propped' from the flashlight in his hands
// (beamFromProp(propK)) and then on the TV top, lib/ep04-set.js. CHEAT (the REF-propped-beam fix): the TV stands at its
// right side, so the beam lights the faces of it turned to the TV, away from any kitchen-side lens (from here only the
// edge of that light shows). A soft warm spot from the lens side, no shadows (WARM_CHEAT), stands in for the beam on the
// faces we see, so its head, blazer and hands read warm-lit; the real beam still casts every shadow in the room. Milo:
// the lens's warm spill on his hands and face (LENS_SPILL) and a cool fill (MILO_FILL). navyLift keeps the blazer navy.
// HAZE_S05 (looks only, no light): the haze cone and its motes, a bigger glint on the lens, a warm rim on the TV top.
// CHECKS (params.report): its feet on the threshold, the cone and the line of sight (nothing between), Part 3's
// silhouette gap and 3D contact for the boys in shot, the layout zones.
import * as THREE from 'three';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { makeBrodyP3, standAt, makeFlashlightP3, guestFingertip, guestPointsP3, brodyHeadPoints } from '../../lib/ep03-set.js';
import { shotBake } from '../../lib/ep02v2-s0813.js';
import {
  setupStateP4, makeApartmentP4, makeFrozenGuest, lightStateP4, beamCoverage, coneCovers, tvFlashlightPose, beamFromProp,
  mkCam, DOORS, BEATS_P4, WORDS_P4, aimLimbP4, V, PROP_AIM, makeLaundryBasket, basketOnHip, BEAM_DIM, BEAM_HELD, COORDS_P4,
} from '../../lib/ep04-set.js';
import { beamCone, glowSprite, radialTexture } from '../../lib/helpers-g4.js';
import { P, v3, r2, silGapP4, contact3dP4, pxP4, layoutP4, feetP4, lookAtP4, navyLift, guestColourPts } from '../../lib/ep04-shots-apt.js';

export const CAMERA = { pos: [-8.0, 9.2, 4.5], target: [4.6, 3.1, 3.95], fov: 81, label: 'S05 (kitchen side, high)' };
// B08 (b08, end): the same lens a little tighter (review fix: the flashlight on the TV >= 40 px long at phone size)
export const CAMERA_B08 = { pos: CAMERA.pos, target: [4.4, 3.2, 3.7], fov: 74, label: 'S05 B08 (the same lens, tighter)' };
export const BULB_S03 = [-6.84, 6.11, 5.33];   // S03-raised / S03-b05: the bulb in Milo's raised hands (his real reach)
export const BRODY_S05 = { pos: [2.9, 0, 1.0], yaw: -2.45, lift: 2.4 };   // by the couch's right arm (TV end), facing Milo; the right thumb up over his right shoulder, at the front door (his right: [right, up, back] weights)
// Review fix: b08 he stands at the TV's near end (screen left of the flashlight, so its top reads), both hands
// lowering it; the end: backed right off it, between the coffee table and the couch (end), hands down, eyes on it, his
// head well under the TV top on screen. From this lens no spot near the TV clears it: screen left of it is off frame,
// screen right is the couch or the beam's path (a test at the couch's end blocked 349 of its 1016 beam samples).
export const MILO_TV = { pos: [4.75, 0, -1.25], yaw: 0.8, end: [0.6, 0, 1.05], endYaw: -0.5 };
// The propped beam's look (review fix): a faint warm haze cone from the lens toward its doorway, dust motes in it, a
// bigger glint on the lens, a warm rim on the TV case's top edge from the flashlight's own spill.
export const HAZE_S05 = { strength: 0.07, radius: 2.6, length: 7.2, motes: 110, glint: 0.85, tvRim: 3.2 };
export const LIGHTS_S05 = { brodySpill: 1.3, spillAngle: 0.14, handWarm: 0.25, warm: { k: 1.4, from: [-6, 7.5, 2.5], angle: 0.42, at: 0.5 }, lensSpill: 5, miloFill: 1.5, navy: { B05: 0.4, B08: 0.5 } };
const dur = (i) => BEATS_P4[i].t1 - BEATS_P4[i].t0;
export const TAGS = { '': { beat: 'B05', t: WORDS_P4.B05.Then }, b08: { beat: 'B08', t: 0.95 }, end: { beat: 'B08', t: WORDS_P4.B08.One - 0.05 } };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S05: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: +T.t.toFixed(3) };
  const scene = new THREE.Scene();
  const s = setupStateP4('S05', { beat: T.beat, t: P(params, 't', T.t) });
  const apt = makeApartmentP4(s); scene.add(apt);
  const guest = makeFrozenGuest(scene);
  const gp = guestPointsP3(guest);
  const b08 = T.beat === 'B08', CAM = b08 ? CAMERA_B08 : CAMERA;
  const camera = mkCam(W, H, v3(P(params, 'cam', CAM.pos)), v3(P(params, 'look', CAM.target)), P(params, 'fov', CAM.fov));
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  let L, fl = null, bulb;
  if (!b08) {
    // B05: Brody by the couch; Milo on his spot by the window with the raised flashlight (under the lens, off frame)
    standAt(brody, v3(P(params, 'bpos', BRODY_S05.pos)), P(params, 'byaw', BRODY_S05.yaw));
    { const sh = br.armR.getWorldPosition(V(0, 0, 0));   // the right arm up and out at the front door (through the hall mouth)
      const d = COORDS_P4.frontDoor.centre.clone().setY(sh.y).sub(sh).normalize(); d.y = P(params, 'lift', BRODY_S05.lift); d.normalize();
      aimLimbP4(br.armR, sh.clone().add(d.multiplyScalar(2))); }
    br.armL.rotation.set(-0.15, 0, 0.1);
    rep.look = lookAtP4(brody, v3(BULB_S03).add(V(-1.0, -1.2, 0.6)), { maxPitch: 0.3 });   // at Milo
    bulb = v3(P(params, 'bulb', BULB_S03));
    standAt(milo, V(-8.49, 0, 6.11), -1.9); aimLimbP4(mr.armL, bulb.clone().add(V(0, -0.2, 0))); aimLimbP4(mr.armR, bulb.clone().add(V(0, -0.2, 0)));
    fl = makeFlashlightP3(); scene.add(fl); fl.userData.setOn(1);
    fl.quaternion.setFromUnitVectors(V(0, 0, 1), v3([5.6889, 5.3846, 8.7429]).sub(bulb).normalize()); fl.position.copy(bulb).addScaledVector(v3([5.6889, 5.3846, 8.7429]).sub(bulb).normalize(), -0.93);
    fl.userData.bulb.material.emissive.set(BEAM_HELD.color).lerp(new THREE.Color(BEAM_DIM.color), s.dimK);
    L = lightStateP4(renderer, scene, apt, 'beam-dim', { camera, guest, brody: null, from: bulb, dim: s.dimK, raise: 1 });
  } else {
    // B08: Brody out of frame by the hall mouth with the basket; Milo at the TV, the flashlight in both hands, then on the TV
    standAt(brody, V(-2.4, 0, -3.6), 0.4); basketOnHip(brody, makeLaundryBasket());
    const k = s.propK, onTV = s.flashlight === 'tv';
    const tvp = tvFlashlightPose();
    bulb = onTV ? tvp.bulb : beamFromProp(k);
    if (!onTV) {
      fl = makeFlashlightP3(); scene.add(fl); fl.userData.setOn(1);
      fl.quaternion.copy(tvp.quaternion); fl.position.copy(tvp.position).add(bulb.clone().sub(tvp.bulb));
      fl.updateMatrixWorld(true);
    }
    const end = tag === 'end';   // he backs away from the TV after letting go
    const mp = end ? v3(P(params, 'mend', MILO_TV.end)) : v3(P(params, 'mpos', MILO_TV.pos));
    standAt(milo, mp, end ? P(params, 'myawEnd', MILO_TV.endYaw) : P(params, 'myaw', MILO_TV.yaw));
    if (!onTV) {
      // both hands on the barrel, either side of it
      const ax = tvp.dir.clone(), side = new THREE.Vector3().crossVectors(ax, V(0, 1, 0)).normalize();
      const mid = bulb.clone().addScaledVector(ax, -0.75);
      aimLimbP4(mr.armL, mid.clone().addScaledVector(side, 0.32)); aimLimbP4(mr.armR, mid.clone().addScaledVector(side, -0.32));
      rep.look = lookAtP4(milo, gp.head, { maxPitch: 0.5 });   // eyes on it while he sets it down (the beam never leaves it)
    } else {
      mr.armL.rotation.set(-0.12, 0, -0.12); mr.armR.rotation.set(-0.18, 0, 0.12);   // hands off it, down
      rep.look = lookAtP4(milo, gp.head, { maxPitch: 0.4 });   // eyes on it, backing off
    }
    setFace(milo, FACE_VARIANTS.miloScared);
    L = lightStateP4(renderer, scene, apt, 'beam-propped', { camera, guest, from: bulb, intensity: P(params, 'pint', 1) * BEAM_HELD.intensity * BEAM_DIM.k });
    const W8 = LIGHTS_S05.warm, wk = P(params, 'warm', W8.k); if (wk > 0) {   // WARM_CHEAT: the beam on the faces we see (see LIGHT above)
      const at = gp.head.clone().lerp(guest.userData.rig.body.getWorldPosition(V(0, 0, 0)), P(params, 'warmAt', W8.at));
      const sp = new THREE.SpotLight(BEAM_DIM.color, wk, 0, P(params, 'warmAng', W8.angle), 0.6, 0); sp.position.copy(v3(P(params, 'warmFrom', W8.from))); sp.target.position.copy(at);
      sp.castShadow = false; sp.name = 'S05_WARM_CHEAT'; scene.add(sp, sp.target); }
    const fk = P(params, 'mfill', LIGHTS_S05.miloFill); if (fk > 0) { const c = mr.head.getWorldPosition(V(0, 0, 0)).add(V(0, -1.2, 0)); const l = new THREE.RectAreaLight(0x8fa6d8, 4 * fk, 1.6, 1.6);
      l.position.copy(c).add(camera.position.clone().sub(c).setY(0).normalize().multiplyScalar(2.4)).add(V(0, 0.8, 0)); l.lookAt(c); l.name = 'S05_MILO_FILL'; scene.add(l); }
    const mk = P(params, 'mlift', LIGHTS_S05.lensSpill); if (mk > 0) { const pl = new THREE.PointLight(BEAM_DIM.color, mk, 4.5, 2); pl.position.copy(bulb).addScaledVector(tvFlashlightPose().dir, -0.5).add(V(0, 0.15, 0)); pl.name = 'S05_LENS_SPILL'; scene.add(pl); }
    hazeS05(scene, camera, bulb, tvFlashlightPose().dir, params);
  }
  if (!b08) { const bk = P(params, 'blift', LIGHTS_S05.brodySpill); if (bk > 0) {   // BRODY_SPILL: the beam's edge on him, from the bulb, a narrow cone on him only
    const c = brody.userData.rig.head.getWorldPosition(V(0, 0, 0)).add(V(0, -0.7, 0));
    // review fix: narrowed 0.2 -> 0.14 rad (no warm pool on the wall behind him; 0.12 lost his beanie)
    const sp = new THREE.SpotLight(0xffc48a, bk, 0, P(params, 'spillAng', LIGHTS_S05.spillAngle), 0.6, 0); sp.position.copy(bulb); sp.target.position.copy(c); sp.castShadow = false; sp.name = 'S05_BRODY_SPILL'; scene.add(sp, sp.target); }
    // review fix: his raised hand read gray under the cold fill; a small warm lift on it (skin and the orange band read)
    const hk = P(params, 'handWarm', LIGHTS_S05.handWarm); if (hk > 0) { const h = brody.userData.rig.armR.localToWorld(V(0, -1.75, 0)); const pl = new THREE.PointLight(0xffc48a, hk, 1.8, 2);
      pl.position.copy(h).add(camera.position.clone().sub(h).normalize().multiplyScalar(0.7)); pl.name = 'S05_HAND_WARM'; scene.add(pl); } }
  { const nk = P(params, 'navy', LIGHTS_S05.navy[T.beat]); if (nk > 0) navyLift(scene, guest, camera, { k: nk, part: 'body', dist: 2.4, size: 1.8 }); }
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  L.finish();
  rep.camera0 = CAM.label;
  rep.state = { light: L.name, dimK: s.dimK, propK: s.propK, flashlight: s.flashlight, phones: s.phones, bulb: r2(bulb) };
  if (params.report) {
    rep.feet = feetP4(guest, DOORS.brody);
    rep.cone = coneCovers(L.key, guest);
    rep.coverage = (({ samples, litShare, blockedBy }) => ({ samples, litShare, blockedBy }))(beamCoverage(bulb, guest, { set: [apt], people: [milo, brody] }));
    rep.silgap = silGapP4(camera, guest, [b08 ? milo : brody]);
    rep.contact3d = { BRODY: contact3dP4(guest, brody), MILO: contact3dP4(guest, milo) };
    const bh = brodyHeadPoints(brody);
    rep.px = pxP4(camera, { ...guestColourPts(guest), peep: gp.peephole, head: gp.head, tip: guestFingertip(guest, 'L', 1), footL: guest.userData.rig.legL.localToWorld(V(0, -1.9, 0)), footR: guest.userData.rig.legR.localToWorld(V(0, -1.9, 0)),
      bulb, brodyFace: bh.face, miloFace: mr.head.localToWorld(V(0, 0.05, 0.62)), tvTop: V(6.1, 4.4, -1.2),
      ...(b08 ? (() => { const f = fl || apt.userData.flashlightTV; f.updateMatrixWorld(true); return { flTail: f.localToWorld(V(0, 0, -0.68)), flHead: f.localToWorld(V(0, 0, 0.93)) }; })() : {}) });
    rep.layout = layoutP4(rep.px, b08 ? ['peep', 'bulb', 'miloFace'] : ['peep', 'brodyFace']);
    rep.camera = { pos: r2(camera.position), target: P(params, 'look', CAM.target), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return shotBake(renderer, scene, camera, W, H, { focus: PROP_AIM.clone(), aperture: P(params, 'ap', 0.0002), maxblur: 0.006, exposure: P(params, 'exposure', 1.4),
    bloom: { strength: 0.32, radius: 0.5, threshold: 0.88 }, post: { grain: 0.05, vignette: 0.45 } });
}

// HAZE_S05: the propped beam made visible (B08): a faint warm cone from the lens toward its doorway, motes in it, the
// glint on the lens, and the warm rim on the TV case's top edge. Looks only: no light of these reaches it.
function hazeS05(scene, camera, bulb, dir, params) {
  const H5 = HAZE_S05, k = P(params, 'haze', 1); if (k <= 0) return;
  const d = dir.clone().normalize(), from = bulb.clone().addScaledVector(d, 0.05);
  beamCone(scene, from, from.clone().addScaledVector(d, H5.length), { radius: H5.radius, strength: H5.strength * k, color: 0xffd6a0 });
  // the motes: seeded, spread through the cone, brighter near the lens
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const up = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), a = new THREE.Vector3().crossVectors(d, up).normalize(), b = new THREE.Vector3().crossVectors(d, a).normalize();
  const n = Math.round(P(params, 'motes', H5.motes)), geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = 0.06 + 0.9 * Math.pow(rnd(), 0.8), r = H5.radius * t * Math.sqrt(rnd()) * 0.9, th = rnd() * Math.PI * 2;
    const p = from.clone().addScaledVector(d, t * H5.length).addScaledVector(a, r * Math.cos(th)).addScaledVector(b, r * Math.sin(th));
    pos.set([p.x, p.y, p.z], i * 3); const c = (0.35 + 0.65 * rnd()) * (1 - 0.6 * t); col.set([c, c * 0.84, c * 0.62], i * 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, map: radialTexture(64, 2.0), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false }));
  motes.name = 'S05_MOTES'; motes.renderOrder = 6; scene.add(motes);
  const gl = glowSprite(scene, bulb.clone().addScaledVector(d, 0.04), { size: H5.glint, color: 0xffc070, strength: 1.1 * k }); gl.name = 'S05_GLINT';
  // the TV case's top edge, warm from the flashlight's own spill (a short point light just over the edge, lens side)
  const rim = new THREE.PointLight(0xffb060, P(params, 'tvRim', H5.tvRim), 2.4, 2); rim.position.set(5.55, 4.95, -0.35); rim.name = 'S05_TV_RIM'; scene.add(rim);
}
