// S05 (Part 4 "Never Dark", B05 from 'Then' 0:15.44 and B08 0:26.34-0:30.43): wide across the living room from the
// kitchen side. A local three.js storyboard mockup (not AI output, not a final frame).
// ANIMATION PLAN (Part 4 step 4, segments S05a + S05b): see 'step 4: the motion' at the bottom of this file. Without
// params.segment this module renders the approved stills unchanged (pixel-identical).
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
import { segOfG2, beatT, animBakeG2, hermite, hermiteF, breathe, makePath, speedProfile, walker, applyWalk, sine, smooth, remap, FPS } from '../../lib/ep04-anim-g2.js';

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

// The step-3 still (render.js; also the base every animated frame is built from: `hook` gets the built scene before the
// report and the bake, and the moving shot takes it from there).
async function stillS05({ W, H, params, renderer }, hook = null) {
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
  let L, fl = null, bulb, haze = [];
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
    { const n0 = scene.children.length; hazeS05(scene, camera, bulb, tvFlashlightPose().dir, params); haze = scene.children.slice(n0); }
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
  if (hook) return hook({ scene, camera, apt, guest, gp, brody, milo, fl, bulb, L, s, haze });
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

// ================================================================================================ step 4: the motion
// (segments S05a, S05b; render_timeline.py passes params.segment. Without it this module renders the stills above.)
const F = (f) => f / FPS;
const BAKE_S05 = { aperture: 0.0002, maxblur: 0.006, exposure: 1.4, bloom: { strength: 0.32, radius: 0.5, threshold: 0.88 }, post: { grain: 0.05, vignette: 0.45 } };
// S05a: Brody's thumb pump at the front door on 'leave' (local f8). Keys in local frames: lift (rad, the arm's aim tipped
// up (+) / down (-) about its own line), twist (rad, the body turned toward the door), nod (rad, chin down +), roll (rad).
export const PUMP_S05 = {
  lift: [[0, 0], [2, 0], [5.5, 0.18], [8, -0.14], [10.5, 0.03], [13, 0]],
  twist: [[0, 0], [3, 0], [5.5, -0.03], [8, 0.07], [11, -0.012], [14, 0]],
  nod: [[0, 0], [3, 0], [6, -0.03], [8.5, 0.08], [12, -0.012], [15, 0]],
  roll: [[0, 0], [4, 0], [6, -0.012], [8.5, 0.02], [12, -0.004], [15, 0]],   // a small roll into the jab (the body pivots at the floor)
};
// S05b: Milo lowers the flashlight onto the TV (B08 0.3-1.6 s, local f9-f48, the state's propK), lets go of it (f48-f62:
// the hands hover off it, then down), and backs off it to his end spot between the coffee table and the couch (a walk
// of four steps and a close, f52-f114, along PATH round the table's far corner; the body turns from the TV (0.8) to the
// end yaw (-0.5) while his eyes stay on it), settling into the S05-end pose by f114 (breathing anchored at f121).
export const MILO_S05B = {
  path: [MILO_TV.pos, [4.1, 0, 0.1], [2.6, 0, 1.3], MILO_TV.end],
  walk: { tStart: F(52), tStop: F(114), acc: 0.42, dec: 0.5 },
  plants: [['R', 0.12], ['L', 0.37], ['R', 0.62], ['L', 0.86], ['R', 1], ['L', 1]],   // fractions of the path length
  yaw: [[0, 0.8], [50, 0.8], [64, 0.1], [80, -0.55], [100, -0.62], [112, -0.5]],
  lean: [[0, 0], [30, 0], [46, 0.05], [58, 0]],
  hover: { up: 0.3, back: 0.25, f: [48, 53], down: [53, 63] },
  swing: 0.35,
};
const keysF = (k, f) => hermiteF(k.map(([a, v]) => [a, v, 0]), F(f));

export default async function (args) {
  const seg = segOfG2(args.params, 'S05');
  if (!seg.anim) return stillS05(args);
  return seg.id === 'S05a' ? animS05a(args) : animS05b(args, seg);
}

function animS05a(args) {
  const { W, H, renderer } = args;
  return stillS05({ ...args, params: { ...args.params, tag: '' } }, ({ scene, camera, brody }) => {
    const br = brody.userData.rig, armL0 = br.armL.rotation.clone();
    const spill = scene.getObjectByName('S05_BRODY_SPILL'), hand = scene.getObjectByName('S05_HAND_WARM');
    const door = COORDS_P4.frontDoor.centre.clone(), look = v3(BULB_S03).add(V(-1.0, -1.2, 0.6));
    // the twist's sign: toward the door (his body's yaw to it)
    const bq = brody.quaternion.clone().invert(), dl = door.clone().sub(brody.position).applyQuaternion(bq), sgn = Math.sign(Math.atan2(dl.x, dl.z)) || 1;
    const setState = (t) => {
      const f = t * FPS, K = (k) => keysF(k, f);
      br.body.rotation.set(0, sgn * K(PUMP_S05.twist), sgn * K(PUMP_S05.roll)); br.body.position.set(0, 0, 0);
      br.armL.rotation.copy(armL0); br.head.rotation.set(0, 0, 0);
      brody.updateMatrixWorld(true);
      const sh = br.armR.getWorldPosition(V(0, 0, 0));
      const d = door.clone().setY(sh.y).sub(sh).normalize(); d.y = BRODY_S05.lift; d.normalize();
      d.applyAxisAngle(new THREE.Vector3().crossVectors(d, V(0, 1, 0)).normalize(), K(PUMP_S05.lift));
      aimLimbP4(br.armR, sh.clone().add(d.multiplyScalar(2)));
      lookAtP4(brody, look, { maxPitch: 0.3 });
      br.head.rotation.x += K(PUMP_S05.nod);
      breathe(brody, t, { rate: 1.6, amt: 1, anchor: 0 });
      brody.updateMatrixWorld(true);
      if (spill) spill.target.position.copy(br.head.getWorldPosition(V(0, 0, 0)).add(V(0, -0.7, 0)));
      if (hand) { const h = br.armR.localToWorld(V(0, -1.75, 0)); hand.position.copy(h).add(camera.position.clone().sub(h).normalize().multiplyScalar(0.7)); }
    };
    const subs = (t) => { const f = Math.round(t * FPS); return f >= 5 && f <= 10 ? 4 : f >= 3 && f <= 14 ? 3 : 1; };
    return animBakeG2(renderer, scene, camera, W, H, { focus: PROP_AIM.clone(), ...BAKE_S05, setState, subs });
  });
}

function animS05b(args, seg) {
  const { W, H, renderer } = args;
  return stillS05({ ...args, params: { ...args.params, tag: 'b08' } }, ({ scene, camera, apt, guest, gp, milo, fl, bulb: b0, L, haze }) => {
    const mr = milo.userData.rig, M = MILO_S05B, tvp = tvFlashlightPose(), flTV = apt.userData.flashlightTV;
    const lens = scene.getObjectByName('S05_LENS_SPILL'), fill = scene.getObjectByName('S05_MILO_FILL');
    const hazeBase = haze.map((o) => o.position.clone());
    const I0 = L.key.intensity, d0 = b0.distanceTo(L.aim);
    // the walk
    const path = makePath(...M.path), prof = speedProfile({ s0: 0, sEnd: path.len, ...M.walk });
    const yawK = M.yaw.map(([f, v]) => [F(f), v, 0]);
    const plants = M.plants.map(([side, k], i) => ({ side, s: k * path.len, ...(k === 1 ? { yaw: MILO_TV.endYaw } : {}), ...(i === M.plants.length - 1 ? { touch: path.len } : {}) }));
    const walk = walker({ path, prof, plants: [{ side: 'L', s: 0 }, { side: 'R', s: 0 }, ...plants], L: 2, half: 0.5, yawOf: (t) => hermite(yawK, t), tMin: 0, tMax: 5, bob: 0.025 });
    const downL = new THREE.Euler(-0.12, 0, -0.12), downR = new THREE.Euler(-0.18, 0, 0.12);
    const qa = new THREE.Quaternion(), qd = new THREE.Quaternion();
    const ax = tvp.dir.clone(), side = new THREE.Vector3().crossVectors(ax, V(0, 1, 0)).normalize();
    const setState = (t) => {
      const f = t * FPS, bt = beatT(seg, t).t;
      const st = setupStateP4('S05', { beat: 'B08', t: Math.max(0, bt) });
      const onTV = st.flashlight === 'tv', bulb = onTV ? tvp.bulb.clone() : beamFromProp(st.propK);
      // the flashlight: in his hands until it stands on the TV
      fl.visible = !onTV; fl.position.copy(tvp.position).add(bulb.clone().sub(tvp.bulb)); fl.updateMatrixWorld(true);
      flTV.visible = onTV; if (onTV) flTV.userData.setOn(1);
      // its beam, lens spill and haze go with it
      L.key.position.copy(bulb); L.key.intensity = I0 * Math.pow(bulb.distanceTo(L.aim) / d0, 1.5);
      if (lens) lens.position.copy(bulb).addScaledVector(tvp.dir, -0.5).add(V(0, 0.15, 0));
      haze.forEach((o, i) => o.position.copy(hazeBase[i]).add(bulb.clone().sub(b0)));
      // Milo: the walk (standing until f52), the lean as he sets it down, the hands, the eyes on it
      const w = walk(t); applyWalk(milo, w);
      mr.body.position.set(0, 0, 0); mr.body.rotation.set(keysF(M.lean, f), 0, 0); mr.head.rotation.set(0, 0, 0);
      milo.updateMatrixWorld(true);
      const mid = bulb.clone().addScaledVector(ax, -0.75);
      const hv = sine(remap(f, M.hover.f[0], M.hover.f[1]));
      const away = milo.position.clone().sub(mid).setY(0).normalize();
      const grip = (sg) => mid.clone().addScaledVector(side, sg * 0.32).add(V(0, M.hover.up * hv, 0)).addScaledVector(away, M.hover.back * hv);
      const wd = sine(remap(f, M.hover.down[0], M.hover.down[1]));
      const legSw = (w.legL.x - w.legR.x) / 2, swK = M.swing * smooth(remap(f, 56, 66));
      for (const [arm, sg, dn, sw] of [[mr.armL, 1, downL, -legSw], [mr.armR, -1, downR, legSw]]) {
        aimLimbP4(arm, grip(sg)); qa.copy(arm.quaternion);
        qd.setFromEuler(new THREE.Euler(dn.x + sw * swK, dn.y, dn.z));
        arm.quaternion.slerpQuaternions(qa, qd, wd);
      }
      milo.updateMatrixWorld(true);
      lookAtP4(milo, gp.head, { maxPitch: f < 48 ? 0.5 : 0.4 });
      breathe(milo, t, { rate: 1.4, amt: 1.2, anchor: F(121) });
      milo.updateMatrixWorld(true);
      if (fill) { const c = mr.head.getWorldPosition(V(0, 0, 0)).add(V(0, -1.2, 0)); fill.position.copy(c).add(camera.position.clone().sub(c).setY(0).normalize().multiplyScalar(2.4)).add(V(0, 0.8, 0)); fill.lookAt(c); }
    };
    setState.walk = walk;
    const subs = (t) => { const f = Math.round(t * FPS); return f < 9 ? 1 : f < 48 ? 2 : f <= 116 ? 4 : 2; };
    const job = animBakeG2(renderer, scene, camera, W, H, { focus: PROP_AIM.clone(), ...BAKE_S05, setState, subs });
    job.walk = walk;
    return job;
  });
}
