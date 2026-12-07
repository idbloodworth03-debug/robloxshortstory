// S05 (Part 4 "Never Dark", B05 from 'Then' 0:15.44 and B08 0:26.34-0:30.43): wide across the living room from the
// kitchen side. A local three.js storyboard mockup (not AI output, not a final frame).
//   B05 'Then we leave.': Brody by the couch's front (its TV end, beside the coffee table), half turned toward the hall
//       mouth, his right (wristband) arm up and out at the front door, his head turned back to Milo; far right, it stands
//       stooped in Brody's doorway, whole and frozen in Milo's raised, yellowed beam (Milo off frame, under the lens, on
//       his spot by the window); the TV at frame left (the plant for B08). Brody is outside the beam's cone (no shadow of
//       his reaches it).
//   B08 'Light holds it, even when we're gone. One minute away.': Milo stands the old flashlight on top of the TV with
//       both hands, his eyes on it, never letting the beam leave it; then steps back. The propped beam covers it head to
//       feet with nothing between them (beamCoverage / coneCovers). Brody is out of frame by the hall mouth (two
//       characters in shot: Milo and it). Cut on 'One' to S07: nothing of it on screen after that.
// FRAMES (params.tag):
//   ''     S05.png      B05 on 'Then' (3.40 s): Brody by the couch, the arm at the front door; it far right, lit.
//   'b08'  S05-b08.png  B08 0.95 s (propK 0.5): Milo setting the flashlight down on the TV top, aimed at it.
//   'end'  S05-end.png  B08 just before 'One' (4.04 s): the flashlight standing on the TV, Milo a step back, the beam on
//                       it head to feet.
// CAMERA (CAMERA below): high on the kitchen side, just in front of Milo's spot (his raised flashlight passes under the
// lens in B05, out of frame), looking along the couch at the door wall: the TV and Milo at frame left, the couch up the
// middle, Brody's doorway right of centre with it whole in it. Why here (REF-propped-beam fix): seen from the kitchen side
// at the hall end (REF's lens) or anywhere below the counter, the couch's back and right arm hide its shins and feet (a ray
// test over 22,000 samples of it, the shins y 0.3-1.6: 56 % seen from z 3.5); from z 4.5 up, 91 % (the rest is the inner
// face of its near shin, behind the couch arm from every kitchen-side lens). Its fingertips sit about 40 px into the
// right UI column at its top (y ~500 of 1920, above the buttons).
// LIGHT: B05 'beam-dim' from the bulb in Milo's raised hands (S03's raised bulb, BULB_S03; dimK from the state) + a small
// warm spill on Brody from Milo's side (BRODY_SPILL, his face reads). B08 'beam-propped' from the flashlight in his hands
// (beamFromProp(propK)) and then on the TV top, lib/ep04-set.js. CHEAT (the REF-propped-beam fix): the TV stands at its
// right side, so the beam lights the faces of it turned to the TV, away from any kitchen-side lens (from here only the
// edge of that light shows). A soft warm spot from the lens side, no shadows (WARM_CHEAT), stands in for the beam on the
// faces we see, so its head, blazer and hands read warm-lit; the real beam still casts every shadow in the room. Milo:
// the lens's warm spill on his hands and face (LENS_SPILL) and a cool fill (MILO_FILL). navyLift keeps the blazer navy.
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
import { P, v3, r2, silGapP4, contact3dP4, pxP4, layoutP4, feetP4, lookAtP4, navyLift } from '../../lib/ep04-shots-apt.js';

export const CAMERA = { pos: [-8.0, 9.2, 4.5], target: [4.6, 3.1, 3.95], fov: 81, label: 'S05 (kitchen side, high)' };
export const BULB_S03 = [-6.84, 6.11, 5.33];   // S03-raised / S03-b05: the bulb in Milo's raised hands (his real reach)
export const BRODY_S05 = { pos: [2.9, 0, 1.0], yaw: -2.45, lift: 2.4 };   // by the couch's right arm (TV end), facing Milo; the right thumb up over his right shoulder, at the front door (his right: [right, up, back] weights)
export const MILO_TV = { pos: [4.9, 0, -0.5], yaw: 0.89, back: [-0.5, 0, 0.35], endYaw: -0.7 };   // in front of the TV, the flashlight on its top at his front right; the end: a step back toward the couch's end, turned to the lens, eyes on it
export const LIGHTS_S05 = { brodySpill: 1.3, warm: { k: 1.4, from: [-6, 7.5, 2.5], angle: 0.42, at: 0.5 }, lensSpill: 5, miloFill: 1.5, navy: { B05: 0.4, B08: 0.5 } };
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
  const camera = mkCam(W, H, v3(P(params, 'cam', CAMERA.pos)), v3(P(params, 'look', CAMERA.target)), P(params, 'fov', CAMERA.fov));
  const b08 = T.beat === 'B08';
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
    const mp = v3(P(params, 'mpos', MILO_TV.pos)).add(end ? v3(P(params, 'back', MILO_TV.back)) : V(0, 0, 0));
    standAt(milo, mp, end ? P(params, 'myawEnd', MILO_TV.endYaw) : P(params, 'myaw', MILO_TV.yaw));
    if (!onTV) {
      // both hands on the barrel, either side of it
      const ax = tvp.dir.clone(), side = new THREE.Vector3().crossVectors(ax, V(0, 1, 0)).normalize();
      const mid = bulb.clone().addScaledVector(ax, -0.75);
      aimLimbP4(mr.armL, mid.clone().addScaledVector(side, 0.32)); aimLimbP4(mr.armR, mid.clone().addScaledVector(side, -0.32));
      rep.look = lookAtP4(milo, gp.head, { maxPitch: 0.5 });   // eyes on it while he sets it down (the beam never leaves it)
    } else {
      mr.armL.rotation.set(-0.45, 0, -0.1); mr.armR.rotation.set(-0.45, 0, 0.1);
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
  }
  if (!b08) { const bk = P(params, 'blift', LIGHTS_S05.brodySpill); if (bk > 0) {   // BRODY_SPILL: the beam's edge on him, from the bulb, a narrow cone on him only
    const c = brody.userData.rig.head.getWorldPosition(V(0, 0, 0)).add(V(0, -0.7, 0));
    const sp = new THREE.SpotLight(0xffc48a, bk, 0, 0.2, 0.6, 0); sp.position.copy(bulb); sp.target.position.copy(c); sp.castShadow = false; sp.name = 'S05_BRODY_SPILL'; scene.add(sp, sp.target); } }
  { const nk = P(params, 'navy', LIGHTS_S05.navy[T.beat]); if (nk > 0) navyLift(scene, guest, camera, { k: nk, part: 'body', dist: 2.4, size: 1.8 }); }
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  L.finish();
  rep.state = { light: L.name, dimK: s.dimK, propK: s.propK, flashlight: s.flashlight, phones: s.phones, bulb: r2(bulb) };
  if (params.report) {
    rep.feet = feetP4(guest, DOORS.brody);
    rep.cone = coneCovers(L.key, guest);
    rep.coverage = (({ samples, litShare, blockedBy }) => ({ samples, litShare, blockedBy }))(beamCoverage(bulb, guest, { set: [apt], people: [milo, brody] }));
    rep.silgap = silGapP4(camera, guest, [b08 ? milo : brody]);
    rep.contact3d = { BRODY: contact3dP4(guest, brody), MILO: contact3dP4(guest, milo) };
    const bh = brodyHeadPoints(brody);
    rep.px = pxP4(camera, { peep: gp.peephole, head: gp.head, tip: guestFingertip(guest, 'L', 1), footL: guest.userData.rig.legL.localToWorld(V(0, -1.9, 0)), footR: guest.userData.rig.legR.localToWorld(V(0, -1.9, 0)),
      bulb, brodyFace: bh.face, miloFace: mr.head.localToWorld(V(0, 0.05, 0.62)), tvTop: V(6.1, 4.4, -1.2) });
    rep.layout = layoutP4(rep.px, b08 ? ['peep', 'bulb', 'miloFace'] : ['peep', 'brodyFace']);
    rep.camera = { pos: r2(camera.position), target: P(params, 'look', CAMERA.target), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return shotBake(renderer, scene, camera, W, H, { focus: PROP_AIM.clone(), aperture: P(params, 'ap', 0.0002), maxblur: 0.006, exposure: P(params, 'exposure', 1.4),
    bloom: { strength: 0.32, radius: 0.5, threshold: 0.88 }, post: { grain: 0.05, vignette: 0.45 } });
}
