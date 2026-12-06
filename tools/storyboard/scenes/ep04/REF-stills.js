// Part 4 REF stills (local three.js storyboard mockups, not AI output): one reference frame per new look the shot agents
// build on. tags (output REF-stills-<tag>.png, renamed REF-<tag>.png by the caller):
//   freeze-continuity  S01 at B01 0.0 s: Part 3's last frame (S19-end) rebuilt from lib/ep04-set.js (the same camera,
//                      the monster's freeze pose from ep03-guest-pose.js, Brody's tucked elbow, the held beam)
//   propped-beam       S05 at B08: the flashlight standing on the TV, nobody holding it, the beam on it head to feet (from the
//                      kitchen side, S05's angle; the couch hides it below the knees from here; Milo has backed off frame left)
//   window-laundromat  S06 at B07 (before Brody steps in): the bare window, the black street, the far white glow
//   laundromat-wide    S13 at B12: the high wide from the back corner (through the wild back wall)
//   floor-no-shadow    S09 at B13: Milo's sneakers on the white floor, no shadow
//   sidewalk-edge      S15 at B17: the white pool, the clean edge, black beyond, one green slide on its side on the line
//   building-front     S12 at B11: through the front window, the building's dark front, one window faintly yellow
//                      (params.dark: its black state, after 'dark')
//   corridor-dark      S07 at B08 after 'One': the front door from the dead building corridor, open inward, the boys
//                      backing out, the living room's glow far down the entry hall
// params: report (measurements on stderr), cam / look / fov overrides, t (local beat time), exposure.
//   freeze-continuity, measuring only (the REF is the default): turnK (B02's turn, 0..1), raise (B03, 0..1: 'beam-raised'),
//   from (a bulb position), cheat (raise to SHADOW_P4.closeCheat), handSize (its left palm on screen). SHADOW_P4 has the numbers.
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { V, makeBrodyP3, standAt, brodyHeadPoints, guestFingertip, doorwayCheck, DOORS } from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import {
  setupStateP4, makeApartmentP4, makeFrozenGuest, makeBrodyAtFreeze, lightStateP4, makeLaundromat, laundromatLight, LAUND_LOOK, SPOTS_L, LAUND,
  sitOnSeat, brodyOnTable, beamCoverage, coneCovers, tvFlashlightPose, shadowEdgeP4, wallShadowTop, BULB_HELD, PROP_AIM, S19_CAMERA, mkCam, aimLimbP4,
  makeLaundryBasket, basketOnHip, FREEZE_EPT, SHADOW_P4,
} from '../../lib/ep04-set.js';
import { brodyOnlyFill } from '../../lib/ep03-anim-g6.js';

const P = (p, k, d) => (p[k] !== undefined ? p[k] : d);
const v3 = (a) => (Array.isArray(a) ? V(...a) : a.clone());
const r2 = (v) => v.toArray().map((x) => +x.toFixed(2));

export const REF_CAMS = {
  'freeze-continuity': { pos: S19_CAMERA.pos, look: S19_CAMERA.target, fov: S19_CAMERA.fov },
  'propped-beam': { pos: [-7.6, 7.4, -2.8], look: [4.76, 3.6, 3.77], fov: 62 },
  'window-laundromat': { pos: [-5.2, 5.8, 7.0], look: [-30.0, -0.5, 6.2], fov: 46 },
  'laundromat-wide': { pos: [3.4, 11.6, -25.2], look: [-3.0, 0.0, -7.8], fov: 64 },
  'floor-no-shadow': { pos: [3.8, 2.0, -0.6], look: [3.0, 0.4, -7.5], fov: 44 },
  'sidewalk-edge': { pos: [-4.6, 1.5, 10.4], look: [0.3, 1.2, 4.0], fov: 46 },
  'building-front': { pos: [6.9, 6.6, -3.2], look: [3.5, 12.5, 62.0], fov: 50 },
  'corridor-dark': { pos: [-1.0, 5.6, -26.0], look: [-0.5, 4.0, -8.0], fov: 56 },
};

export default async function ({ W, H, params, renderer }) {
  const tag = params.as || params.tag || 'freeze-continuity';
  const C0 = REF_CAMS[tag]; if (!C0) throw new Error('REF-stills: unknown tag ' + tag);
  const rep = { tag };
  const scene = new THREE.Scene();
  const cam = () => mkCam(W, H, v3(P(params, 'cam', C0.pos)), v3(P(params, 'look', C0.look)), P(params, 'fov', C0.fov));
  let camera, bake = { exposure: 1.3, bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.5 }, aperture: 0.0003, focus: null };

  if (tag === 'freeze-continuity') {
    const s = setupStateP4('S01', { beat: 'B01', t: 0 });
    const apt = makeApartmentP4(s); scene.add(apt);
    // measuring only (never the REF): params.turnK (B02's turn past the freeze, 0..1) and params.raise (B03's lift, 0..1)
    const turnK = P(params, 'turnK', s.turnK), raise = P(params, 'raise', 0);
    const guest = makeFrozenGuest(scene), brody = makeBrodyAtFreeze(scene, { turnK });
    camera = cam();
    const L = raise > 0 ? lightStateP4(renderer, scene, apt, 'beam-raised', { camera, guest, brody, raise, from: params.from ? v3(params.from) : undefined, to: params.cheat ? SHADOW_P4.closeCheat : undefined }) : lightStateP4(renderer, scene, apt, 'beam-held', { camera, guest, brody });
    L.finish();
    const bh0 = brodyHeadPoints(brody), tip0 = guestFingertip(guest, 'L', 1);
    bake.focus = bh0.centre.clone().lerp(tip0, 0.5);
    rep.state = { turnK, raise, light: raise > 0 ? 'beam-raised' : s.light, epT: FREEZE_EPT };
    if (params.report) { rep.shadow = shadowEdgeP4(L.from, brody, guest, apt, camera, W, H); rep.wall = wallShadowTop(L.from, brody, guest); rep.doorway = doorwayCheck(guest, apt, DOORS.brody);
      rep.coverage = beamCoverage(L.from, guest, { set: [apt], people: [brody] }); rep.cone = coneCovers(L.key, guest);
      if (params.handSize) {   // its left hand (wrist group) in world units and on screen (1080 wide), against the gap
        const bb = new THREE.Box3().setFromObject(guest.userData.rig.wristL), sz = bb.getSize(V()); const xs = [], ys = [];
        for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const q = V(x, y, z).project(camera); xs.push((q.x + 1) / 2 * 1080); ys.push((1 - q.y) / 2 * 1920); }
        const wr = guest.userData.rig.wristL, pa = wr.localToWorld(V(-0.39, -0.31, 0)).project(camera), pb = wr.localToWorld(V(0.39, -0.31, 0)).project(camera);
        rep.hand = { world: r2(sz), screenW: Math.round(Math.max(...xs) - Math.min(...xs)), screenH: Math.round(Math.max(...ys) - Math.min(...ys)),
          palmPx1080: Math.round(Math.hypot((pa.x - pb.x) / 2 * 1080, (pa.y - pb.y) / 2 * 1920)) };
      } }
  } else if (tag === 'propped-beam') {
    const s = setupStateP4('S05', { beat: 'B08', t: P(params, 't', 2.2) });
    const apt = makeApartmentP4(s); scene.add(apt);
    const guest = makeFrozenGuest(scene);
    // Milo has backed off frame left toward the hall mouth (params.milo puts him in: [x, 0, z], facing the beam)
    const milo = makeMilo(); milo.visible = !!params.milo; scene.add(milo);
    standAt(milo, v3(P(params, 'milo', [1.2, 0, -2.8])), P(params, 'miloYaw', 0.45));
    const mr = milo.userData.rig; mr.armL.rotation.set(-0.7, 0, -0.25); mr.armR.rotation.set(-0.7, 0, 0.25); milo.updateMatrixWorld(true);
    camera = cam();
    const lt = { ...(params.lt || {}) }; if (lt.aim) lt.aim = v3(lt.aim);
    const L = lightStateP4(renderer, scene, apt, 'beam-propped', { camera, guest, ...lt });
    if (params.noCookie) L.key.map = null;
    L.finish();
    bake.focus = PROP_AIM.clone(); bake.exposure = P(params, 'exposure', 1.3);
    const fl = tvFlashlightPose();
    rep.bulb = r2(fl.bulb); rep.state = { light: s.light, flashlight: s.flashlight, phones: s.phones, propK: s.propK };
    rep.coverage = beamCoverage(fl.bulb, guest, { set: [apt], people: milo.visible ? [milo] : [] });   // physical line of sight (self = its own arm/shoulder, cheated: it receives no shadow here)
    rep.cone = coneCovers(L.key, guest);
    rep.doorway = doorwayCheck(guest, apt, DOORS.brody);
  } else if (tag === 'window-laundromat') {
    const s = setupStateP4('S06', { beat: 'B07', t: P(params, 't', 1.0) });
    const apt = makeApartmentP4(s); scene.add(apt);
    camera = cam();
    const L = lightStateP4(renderer, scene, apt, 'street-night', { camera, where: 'window' });
    L.finish();
    bake = { ...bake, exposure: P(params, 'exposure', 1.25), bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, focus: V(-12, 4.9, 6.4), aperture: 0.0002 };
    rep.state = { light: s.light, basket: s.basket };
  } else if (['laundromat-wide', 'floor-no-shadow', 'building-front', 'sidewalk-edge'].includes(tag)) {
    const beat = { 'laundromat-wide': ['S13', 'B12', 1.5], 'floor-no-shadow': ['S09', 'B13', 1.0], 'building-front': ['S12', 'B11', 1.0], 'sidewalk-edge': ['S15', 'B17', 1.5] }[tag];
    const s = setupStateP4(beat[0], { beat: beat[1], t: P(params, 't', beat[2]) });
    if (tag === 'building-front' && params.dark) s.aptWindow = 'dark';
    const L4 = makeLaundromat(s); scene.add(L4);
    rep.state = { light: s.light, aptWindow: s.aptWindow, dryer: s.dryer, door: +(s.laundromatDoorOpen || 0).toFixed(3), slide: s.slide };
    const milo = makeMilo(), brody = makeBrodyP3({ sandals: true });
    if (tag === 'laundromat-wide') {
      L4.userData.wildBack(true);
      scene.add(milo, brody);
      standAt(milo, SPOTS_L.middle, Math.PI - 0.5); milo.userData.rig.head.rotation.y = 0.25;
      brodyOnTable(brody); const br = brody.userData.rig;
      br.armR.rotation.set(-1.1, 0, 0.3); br.armL.rotation.set(-1.1, 0, -0.3); br.head.rotation.x = 0.35;
    } else if (tag === 'floor-no-shadow') {
      scene.add(milo);
      standAt(milo, v3(P(params, 'milo', [3.0, 0, -7.5])), P(params, 'miloYaw', 0.35)); milo.userData.rig.head.rotation.x = 0.45;   // in the right aisle, looking down at his own feet
    } else if (tag === 'building-front') {
      // Milo at the window, his left palm flat on the glass at frame right (only his shoulder, arm and hand in frame)
      scene.add(milo);
      standAt(milo, v3(P(params, 'milo', [5.1, 0, -0.6])), 0);
      aimLimbP4(milo.userData.rig.armL, v3(P(params, 'palm', [6.6, 6.0, -0.05])));
      milo.userData.rig.head.rotation.x = -0.15;
      milo.updateMatrixWorld(true); rep.palm = r2(milo.userData.rig.armL.localToWorld(V(0, -1.75, 0))); rep.shoulder = r2(milo.userData.rig.armL.getWorldPosition(V()));
    }
    milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
    camera = cam();
    const lt = laundromatLight(renderer, scene, { tone: LAUND_LOOK.tone });
    lt.finish();
    bake = { exposure: P(params, 'exposure', LAUND_LOOK.exposure), bloom: LAUND_LOOK.bloom, post: { grain: 0.04, vignette: 0.1 }, aperture: 0.0004, focus: null };
    if (tag === 'floor-no-shadow') { bake.focus = V(3.0, 0.3, -7.5); bake.aperture = 0.001; }
    if (tag === 'building-front') { bake.focus = V(3.4, 13, 62); bake.aperture = 0.0002; bake.post.vignette = 0.25; }
    if (tag === 'sidewalk-edge') { bake.focus = SPOTS_L.slide.clone(); bake.aperture = 0.0006; bake.post.vignette = 0.3; }
  } else if (tag === 'corridor-dark') {
    const s = setupStateP4('S07', { beat: 'B08', t: P(params, 't', 4.7) });
    const apt = makeApartmentP4(s); scene.add(apt);
    // the boys back out into the black, facing the apartment (their backs to the lens): Brody already out with the basket,
    // Milo last, in the doorway, eyes on the apartment, his right hand back for the knob. Shot through the corridor's
    // wild back wall (S07 only), square on to the door; the hall glows far behind them.
    apt.userData.corridorWild(true);
    const milo = makeMilo(), brody = makeBrodyP3({ sandals: true }); scene.add(milo, brody);
    standAt(milo, v3(P(params, 'milo', [0.9, 0, -14.7])), P(params, 'miloYaw', 0));
    milo.userData.rig.armR.rotation.set(-0.5, 0, 0.15);
    standAt(brody, v3(P(params, 'brody', [-3.6, 0, -16.6])), P(params, 'brodyYaw', 0.3));
    const basket = makeLaundryBasket(); basketOnHip(brody, basket);
    camera = cam();
    const L = lightStateP4(renderer, scene, apt, 'corridor-dark', { camera, open: s.frontDoorOpen || 1.05 });
    L.finish();
    rep.state = { light: s.light, frontDoorOpen: s.frontDoorOpen, place: s.place, clock: s.clock };
    bake = { ...bake, exposure: P(params, 'exposure', 1.35), focus: V(0.4, 4.5, -14.6), aperture: 0.0003 };
  }
  if (params.report) { rep.camera = { pos: r2(camera.position), fov: camera.fov }; console.error('REPORT ' + JSON.stringify(rep)); }
  return shotBake(renderer, scene, camera, W, H, { focus: bake.focus, aperture: bake.aperture, maxblur: 0.008, exposure: P(params, 'exposure', bake.exposure), bloom: bake.bloom, post: bake.post });
}
