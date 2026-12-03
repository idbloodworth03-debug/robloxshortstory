// S14 (B21 0:37.95-0:39.22, 1.27 s = 38 frames; B23 0:40.85-0:43.45, 2.60 s = 78 frames; B26 0:48.75-0:50.65, 1.90 s =
// 57 frames): MEDIUM-WIDE TWO-SHOT from the coat-hook wall (the hallway's LEFT wall), static, the same camera for all
// three beats.
// Story: B21 (no voice, two rings of the ringback; the closet's murmur stops dead on the first ring): the boys side by
//   side on the barricade couch, backs to the shut slats, the phone on speaker held between them, screen up. Nothing
//   else moves: both slowly lean away from the slats.
// B23 "Sweetie? I dropped you off six hours ago." (PHONE-MOM + INSIDE-MOM sync layer): the same two-shot; Mom answers on
//   speaker and the closet says it with her, word for word. On "six hours ago" both boys slowly turn their heads toward
//   the slats behind them. TELL plant: a 6-10 px brass glint between two slats above their heads for exactly 10
//   frames, never pointed at.
// B26 "Hold on. Someone's at my door." (PHONE-MOM; the closet does NOT say this one): both boys lean in toward the
//   phone and freeze. Rewatch plant: the throw now lies on the floor in front of the couch (it was over the back).
// Approved composition: square on to the closet from the coat-hook wall, the lens looking +x; Brody (front-door end)
//   screen LEFT, Milo (living-room end) screen RIGHT, the white louvered closet (z -10.1..-7.1) filling the space
//   between and behind their heads up to its header. Heads at y ~430-520 px, the glowing phone between them at
//   ~y 830-890 px, the couch front and the floor at the bottom.
// REWATCH PLANT (review fix): in B21/B23 the gray throw rides from the couch back up the shut leaf to y 5.95 (its top
//   tucked into a louver gap; ep02-g1117 makeThrowUpSlats via barricadeSet), so it reads as a gray cloth band across
//   the slats between their heads (y ~565-690 px, x ~320-700), above their shoulder line; in B26 that same patch is
//   plainly bare louvers, and the throw lies crumpled on the floor lower left (x ~170-560, y ~1490-1700, below the
//   caption band). A soft cold spill from the phone lifts both patches the same way in all three beats (never a
//   pointed-at pool): one up the leaf behind their heads, one down the couch front onto the boards in front of it.
// KNOWN EXCEPTION (not changed): the phone on speaker (x ~565-745, y ~815-890) overlaps the RING sound-caption zone
//   (x 500, y 760-940); the rigid toy arm cannot hold it lower without the hand sinking into the seat cushion, so the
//   edit should nudge the RING captions left/up off the phone for this beat.
// FRAMES: S14 (B21, local t 0.6: leaning a hair forward, eyes on the phone), S14-b23 (B23, local t 0.45: the TELL frame,
//   the glint on, both listening to the phone, Brody's head a few degrees toward Milo), S14-b26 (B26, local t 1.2:
//   both leaning in over the phone, frozen; Milo's eyes wide; the throw on the floor).
// LIGHT (one key, B6): the phone SCREEN (cold #9fc4ff) between them, screen up and tipped a little toward the lens,
//   lights both faces from below (a narrow cold face-key spot per face rides the phone); the flashlight is OFF. A
//   faint cold night fill from the living room (screen right), a cold rim from the front-door end on hair and
//   shoulders; the slats read as dim blue-white louvers with pure-black gaps (Part 1's void behind them). Fog 0.012.
// SET CHEAT (B5, never in frame): the lens stands behind the coat-hook wall (in Milo's bedroom block); the near plane
//   (x -3.3) cuts the wall away. Seated toy figures are as wide as their arms, so the boys sit shoulder to shoulder at
//   the two ends of the seat (ep02-g1117 SEAT), their outer arms on the armrests.
// DoF: focus on the phone plane between their heads, a small aperture (both faces sharp). Bloom: only the screen.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. (B26: the 'scared'
//   variant: wider eyes, raised brows, a small 'o' mouth.)
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// params: { beat: 'B21'|'B23'|'B26', tag: ''|'b23'|'b26', t (local s), report }
import * as THREE from 'three';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, seat, restOn, screenKey, coldNight, tellGlint, tellPos, hideLeftWall, headWorld, facePoint, hits, partHits, vertDepth, SEAT, BLANKET_FLOOR, V, blankPhone, handPos, aimLimb, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake, frameOf } from '../../lib/anim-g4.js';

const CAM = V(-11.5, 5.7, -8.2), LOOK = V(1.9, 3.4, -8.2), FOV = 50, NEAR = 1.0;
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, label: 'two-shot from the coat-hook wall: both boys on the barricade couch, phone between them' };
// the TELL: between two slats near the top of the closet, centred between their heads (B23 only)
const TELL = tellPos(29, -8.4);

export default async function ({ W, H, params, renderer }) {
  const beat = params.beat || (params.tag === 'b23' ? 'B23' : params.tag === 'b26' ? 'B26' : 'B21');
  const t = params.t ?? (beat === 'B21' ? 0.6 : beat === 'B23' ? 0.45 : 1.2);
  const { scene, apt, envTex } = barricadeSet(renderer, beat, { fog: 0.012, hemi: params.hemi ?? 0.17, env: 0.13, extra: beat === 'B26' ? { blanketFloor: BLANKET_FLOOR } : {} });
  const ud = apt.userData, couch = ud.couch;
  const hidden = hideLeftWall(apt); // the lens stands behind the coat-hook wall (B5 cheat, never in frame)

  // ---- pose numbers per beat (lean < 0 = forward, away from the slats; heads tipped toward the phone)
  const P = {
    B21: { mLean: -0.07, bLean: -0.06, mHead: [0.2, -0.22, 0.0], bHead: [0.16, 0.3, -0.04], hand: [0.45, 3.75, -7.55], tilt: 0.8 },
    B23: { mLean: -0.11, bLean: -0.12, mHead: [0.24, -0.26, -0.02], bHead: [0.2, 0.42, -0.08], hand: [0.42, 3.75, -7.55], tilt: 0.8 },
    B26: { mLean: -0.24, bLean: -0.26, mHead: [0.34, -0.3, -0.04], bHead: [0.32, 0.5, -0.1], hand: [0.35, 3.6, -7.6], tilt: 0.75 },
  }[beat];

  // ---- the boys
  const milo = makeMilo(); scene.add(milo);
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const mr = milo.userData.rig, br = brody.userData.rig;
  seat(milo, { ...SEAT.milo, lean: P.mLean, yaw: params.myaw ?? -0.05 });
  seat(brody, { ...SEAT.brody, lean: P.bLean, yaw: params.byaw ?? 0.06 });
  mr.head.rotation.set(...P.mHead); br.head.rotation.set(...P.bHead);
  setFace(milo, beat === 'B26' ? FACE_VARIANTS.miloScared : FACE_VARIANTS.milo);
  for (const f of [milo, brody]) { const d = f.userData.rig.head.getObjectByName('FACE'); d.material.clearcoat = 0; d.material.roughness = 0.85; d.material.specularIntensity = 0.3; }
  scene.updateMatrixWorld(true);

  // the phone: in Milo's RIGHT hand (toward Brody), held out between them, flat with the screen up, tipped toward the lens
  const phone = blankPhone({ scale: 1.15, glow: 0x7fa6ff, intensity: 1.0 });
  scene.add(phone);
  aimLimb(mr.armR, V(...(params.hand || P.hand)), 0);
  // the phone stands on the fist's top face, its lower edge on the knuckles, leaning back toward the lens
  const PP = handPos(mr.armR, 0.1).add(V(-0.12, 0.62, 0));
  phone.position.copy(PP);
  // lying on the palm: screen (+z) up, tipped `tilt` toward the lens (-x), long side across (along z)
  phone.up.set(0, 0, -1);
  phone.lookAt(PP.clone().add(V(-Math.sin(params.tilt ?? P.tilt), Math.cos(params.tilt ?? P.tilt), 0)));
  phone.updateMatrixWorld(true);
  // Milo's left arm on the living-room armrest; Brody's right (wristband) on the front-door armrest, his left on his thigh
  restOn(mr.armL, V(0.9, 3.15, BARRICADE.armLiving.z - 0.05), [couch]);
  restOn(br.armR, V(0.8, 3.15, BARRICADE.armFrontDoor.z + 0.1), [couch]);
  restOn(br.armL, V(SEAT.brody.x - (beat === 'B26' ? 0.5 : 0.25), 2.6, -8.7), [couch, br.legL], { debug: !!params.report });
  scene.updateMatrixWorld(true);

  // ---- light: the screen is the key
  const mFace = facePoint(milo, 0.4, -0.1), bFace = facePoint(brody, 0.45, -0.1);
  const key = screenKey(scene, phone, [{ at: mFace, k: params.mk ?? 20 }, { at: bFace, k: params.bk ?? 26 }], { rect: params.rect ?? 5, point: params.pt ?? 2.2, screen: params.scr ?? 0.75, angle: 0.42 });
  coldNight(scene, { fill: params.fill ?? 2.0, fillPos: V(-2.5, 7.0, -1.5), fillAt: V(0.5, 1.5, -8.8), rim: params.rim ?? 14, rimPos: V(-1.5, 8.8, -13.4), rimAt: V(1.9, 5.6, -8.3) });
  // the slats keep a faint cold sheen of the screen (spill) so they read as louvers, never a void
  const spill = new THREE.PointLight(0x8fb0f0, params.spill ?? 2.2, 6, 1.6); spill.position.copy(PP).add(V(0.6, 1.9, 0)); scene.add(spill);
  // the rewatch plant (review fix): the screen's spill also lifts the patch of slats between their heads, where the
  // throw rides up the leaf in B21/B23 (a gray cloth band) and is plainly gone in B26 (bare louvers); grazing from below
  // so the throw's folds read. Same light in all three beats (static shot, nothing pointed at).
  const lift = new THREE.SpotLight(0xa9c0ec, params.lift ?? 6, 9, 0.3, 1.0, 1.4); lift.position.copy(PP).add(V(0.2, 0.3, 0)); lift.target.position.set(3.4, 5.35, -8.6); scene.add(lift, lift.target);
  // the screen's spill down the couch front onto the floor in front of it, the same in all three beats: in B26 the throw
  // lies in it (findable on rewatch, never pointed at); in B21/B23 the same patch is bare boards
  { const fl = new THREE.SpotLight(0x9fb8ee, params.fls ?? 8, 8, 0.3, 1.0, 1.4); fl.position.set(PP.x - 1.6, PP.y + 0.2, BLANKET_FLOOR.z + 0.2); fl.target.position.set(BLANKET_FLOOR.x, 0.2, BLANKET_FLOOR.z); scene.add(fl, fl.target); }

  // ---- the TELL (B23 only, exactly 10 frames: local f12-f21 here, the still is on f13)
  const gl = tellGlint(scene, TELL, { core: params.gc ?? 0.013, strength: params.gs ?? 4 });
  const f = frameOf(t);
  gl.set(beat === 'B23' && f >= 12 && f <= 21 ? 1 : 0);
  finishMetal(scene, envTex, 2.5);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, params.near ?? NEAR, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK);
  camera.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  const mh = headWorld(milo), bh = headWorld(brody);
  report(params, camera, W, H, { miloHead: mh, brodyHead: bh, phone: PP, tell: TELL, floorThrow: V(BLANKET_FLOOR.x, 0.3, BLANKET_FLOOR.z), slatsTop: V(3.45, 7.4, -8.6), couchFront: V(0.06, 2.0, -8.25), brodyBand: handPos(br.armR, 0.6) });
  if (params.report) {
    const uniq = (l) => [...new Set(l.map((h) => JSON.stringify([h[0], h[1], h[2]])))].slice(0, 10);
    for (const [n, fg] of [['milo', milo], ['brody', brody]]) {
      console.error('HITS ' + n + ' couch ' + JSON.stringify(uniq(hits(fg, couch, { verts: true }))) + ' rev ' + JSON.stringify(uniq(hits(couch, fg, { verts: true }))));
      console.error('HITS ' + n + ' closet ' + JSON.stringify(uniq(hits(fg, ud.closet, { verts: true }))) + ' blanket ' + JSON.stringify(uniq(hits(fg, ud.blanket, { verts: true }))));
    }
    console.error('HITS boys ' + JSON.stringify(uniq([...hits(milo, brody, { verts: true }), ...hits(brody, milo, { verts: true })])));
    console.error('PARTS ' + JSON.stringify([...partHits('milo', milo, { couch, blanket: ud.blanket, brody, closet: ud.closet }), ...partHits('brody', brody, { couch, blanket: ud.blanket, closet: ud.closet })]));
    console.error('VDEPTH brodyTorso-blanket ' + vertDepth(br.torso, ud.blanket).toFixed(3) + ' boys ' + vertDepth(mr.armR, brody).toFixed(3) + ' brodyArmR-couch ' + vertDepth(br.armR, couch).toFixed(3) + ' brodyLegR-couch ' + vertDepth(br.legR, couch).toFixed(3) + ' miloLegL-couch ' + vertDepth(mr.legL, couch).toFixed(3) + ' phone-milo ' + vertDepth(phone, milo).toFixed(3));
    console.error('HITS phone ' + JSON.stringify(uniq([...hits(phone, milo, { verts: true }), ...hits(milo, phone, { verts: true })])));
  }
  const focusPt = mh.clone().lerp(bh, 0.5);
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(focusPt), aperture: params.ap ?? 0.0004, maxblur: 0.005 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, () => key.update(), 1); },
  };
}
