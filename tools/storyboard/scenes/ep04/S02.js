// S02 (Part 4 "Never Dark", B02 0:01.73 and B03 from 'His'): the close. Part 3's S19 close lens (the same camera
// position as S01, a 19-degree lens turned onto the gap): its three long gray fingers lit by the beam, in front of the
// pale wall beside Brody's door, and under them the top edge of Brody's head shadow on that wall. A local three.js
// storyboard mockup (not AI output, not a final frame). Nothing of it moves: it is lit.
//   B02 'If his shadow hits its hand, it moves.': Brody's turn goes on (turnK 0.35 -> 0.7, the waist twist) and he
//       straightens out of B01's flinch and leans back into the turn (CREEP_P4): the top edge of his head shadow climbs
//       the pale wall from 169 px under its lowest lit fingertip to 61 px, never onto it (shadowEdgeP4). Review fixes:
//       its forearm and sleeve cast no shadow in this lens (excludeFromShadow on the key; their shadow hid his edge), the
//       Brody-only cold fill +0.5 stop (FILL_K: his shadow's edge reads across the door slab too), its fingertips >= 72 px
//       over his beanie.
//   B03 from 'His' 'His shadow drops below its hand.': Milo has lifted the flashlight over his head; in this close the
//       bulb rises to SHADOW_P4.closeCheat (Milo is off screen; the cheat gives the full hand's width), so the shadow's
//       top edge slides down the wall below the fingers, which stay lit (turnK 0.7 -> 0.8).
// FRAMES (params.tag):
//   ''     S02.png      B02 t 0: the edge well under the fingers, 169 px (turnK 0.35, the flinch).
//   'end'  S02-end.png  B02 end: the nearest it comes, 61 px (turnK 0.7), still short of the fingertips.
//   'b03'  S02-b03.png  B03 end ('hand'): the bulb at closeCheat, the edge a hand's width below the fingers (turnK 0.8).
// CAMERA: S19_CAMERA's position; the close look and fov (CAMERA below; S19's CLOSE fov 19, look solved once from the
// freeze staging: between the lowest fingertip and Brody's beanie top, plus a shift down so the B03 drop stays in frame).
// LIGHT: 'beam-held' (B02) / 'beam-raised' to SHADOW_P4.closeCheat (B03), lib/ep04-set.js: the warm old bulb from Milo
// off frame left, the Brody-only cold fill (his shadow reads inside its arm's shadow), the touch on its third fingertip.
// ANIMATION (step 4; edit/timeline.json; lib/ep04-anim-g1.js; local three.js renders, not AI). The lens is locked off (the
// shadow's edge is the move). The monster is built once (makeFrozenGuest) and never touched again.
//   S02a  f52-f136 (85 f, B02): THE CREEP, Brody's own move (brodyB13): from the cut he straightens out of the flinch and
//         leans back into the turn (dip -0.15 -> -0.09, lean -0.16 -> -0.02, smoothstep, turnK 0.35 -> 0.7 on the same
//         PCHIP as S01a, continuous through the cut) to 'nearest' on local f57 ('it moves.'): the top edge of his head
//         shadow climbs the pale wall from 169 px under its lowest lit fingertip to 61 px, never onto it; then he holds
//         still to the cut (S02-end = the last frame's look). The cold fill follows his head (liveBeam.aim). Sub-frames 1.
//   S02b  f217-f283 (67 f, B03 from the cut on 'His'): Milo's raise goes on off screen: (Fix phase) the close's cheat
//         bulb runs on its own local curve (lib/ep04-anim-g1.js bulbS02bLocal): it opens where the held beam had it
//         (the edge at S02-end's height, 61 px under the fingertips) and rises EASE.inOut over local f0-f42 to
//         SHADOW_P4.closeCheat, landing on 'hand' (local f42) (liveBeam.from: the key, the fill and the fingertip
//         touch move with it), so the edge visibly slides DOWN the wall below its fingers on screen, a hand's width
//         under them by 'hand', held (S02-b03 = local f65). Brody's turn eases on (B03 0.7 -> 0.8). Sub-frames 1.
import * as THREE from 'three';
import { brodyHeadPoints, guestFingertip } from '../../lib/ep03-set.js';
import { shotBake } from '../../lib/ep02v2-s0813.js';
import {
  setupStateP4, makeApartmentP4, makeFrozenGuest, makeBrodyAtFreeze, lightStateP4, shadowEdgeP4, wallShadowTop, SHADOW_P4,
  S19_CAMERA, mkCam, BEATS_P4, WORDS_P4, excludeFromShadow, forearmMeshes,
} from '../../lib/ep04-set.js';
import { P, v3, r2, r3, pxP4, layoutP4, silGapP4, navyLift, guestColourPts } from '../../lib/ep04-shots-apt.js';
import { segOfG1, brodyB13, setBrodyB13, liveBeam, bulbS02bLocal, raiseB03 } from '../../lib/ep04-anim-g1.js';
import { animBake } from '../../lib/ep03-anim-g4.js';

export const CAMERA = { pos: S19_CAMERA.pos.slice(), target: [5.64, 5.29, 8.62], fov: 28, label: 'S02 (the close, S19 position)' };
const dur = (i) => BEATS_P4[i].t1 - BEATS_P4[i].t0;
const FILL_K = 1.41;   // the Brody-only cold fill +0.5 stop (story review): his shadow's edge also reads where it crosses the door
export const TAGS = { '': { beat: 'B02', t: 0 }, end: { beat: 'B02', t: dur(1) - 0.001 }, b03: { beat: 'B03', t: dur(2) - 0.05 } };

export default async function ({ W, H, params, renderer }) {
  const seg = segOfG1(params, 'S02');   // the clips (render_timeline.py); still mode keeps the tag stills exactly
  const tag = seg.anim ? (seg.seg === 'b' ? 'b03' : '') : (params.tag || ''); const T = TAGS[tag]; if (!T) throw new Error('S02: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: +T.t.toFixed(3), segment: seg.anim ? seg.id : null };
  const scene = new THREE.Scene();
  const s = setupStateP4('S02', { beat: T.beat, t: seg.anim ? seg.bt(0) : P(params, 't', T.t) });
  if (seg.anim) { const b = brodyB13(seg.ep(0)); Object.assign(s, { turnK: b.turnK, dipP4: b.dip, leanP4: b.lean }); if (seg.seg === 'b') s.raiseK = raiseB03(seg.bt(0)); }
  const apt = makeApartmentP4(s); scene.add(apt);
  const guest = makeFrozenGuest(scene);
  const brody = makeBrodyAtFreeze(scene, { turnK: P(params, 'turnK', s.turnK), dip: P(params, 'dip', s.dipP4), lean: P(params, 'lean', s.leanP4) });
  const camera = mkCam(W, H, v3(P(params, 'cam', CAMERA.pos)), v3(P(params, 'look', CAMERA.target)), P(params, 'fov', CAMERA.fov));
  const raised = T.beat === 'B03';
  const L = raised ? lightStateP4(renderer, scene, apt, 'beam-raised', { camera, guest, brody, raise: P(params, 'raise', s.raiseK), to: SHADOW_P4.closeCheat })
    : lightStateP4(renderer, scene, apt, 'beam-held', { camera, guest, brody });
  const nk = P(params, 'navy', 1); if (nk > 0) navyLift(scene, guest, camera, { k: nk });
  if (P(params, 'armShadow', 0) === 0) excludeFromShadow(L.key, forearmMeshes(guest, 'L'));   // CHEAT (look review): its reaching forearm and sleeve cast no shadow in this close
  if (L.brodyFill) L.brodyFill.intensity *= P(params, 'fillK', FILL_K);
  L.finish();
  const tips = [0, 1, 2].map((f) => guestFingertip(guest, 'L', f)), tipLow = tips.slice().sort((a, b) => a.y - b.y)[0];
  const bh = brodyHeadPoints(brody);
  rep.state = { light: L.name, turnK: +s.turnK.toFixed(3), dip: +P(params, 'dip', s.dipP4).toFixed(3), lean: +P(params, 'lean', s.leanP4).toFixed(3), raiseK: +s.raiseK.toFixed(3), from: r2(L.from), hisAt: WORDS_P4.B03.His };
  if (params.report) {
    rep.lookSolve = r3(tipLow.clone().lerp(bh.top, 0.5).add(V3(0, -0.1, 0.05)));
    rep.shadowWide = shadowEdgeP4(L.from, brody, guest, apt, mkCam(W, H, v3(S19_CAMERA.pos), v3(S19_CAMERA.target), S19_CAMERA.fov), W, H);
    rep.shadowClose = shadowEdgeP4(L.from, brody, guest, apt, camera, W, H, { maxPx: 900 });
    rep.wall = wallShadowTop(L.from, brody, guest);
    rep.silgap = silGapP4(camera, guest, [brody]);
    rep.tipBeanie = silGapP4(camera, guest.userData.rig.armL, [brody.userData.rig.head]);
    rep.px = pxP4(camera, { ...guestColourPts(guest), tip0: tips[0], tip1: tips[1], tip2: tips[2], brodyTop: bh.top, brodyFace: bh.face });
    rep.layout = layoutP4(rep.px, ['tip0', 'tip1', 'tip2']);
    rep.camera = { pos: r2(camera.position), target: P(params, 'look', CAMERA.target), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  const bake = { focus: tipLow.clone().lerp(bh.top, 0.35), aperture: P(params, 'ap', 0.0003), maxblur: 0.008, exposure: P(params, 'exposure', 1.3),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.5 } };
  if (!seg.anim) return shotBake(renderer, scene, camera, W, H, bake);
  // ---------------------------------------------------------------------------------------- the clips
  const beam = liveBeam(scene, L, guest, brody);
  const setState = (t) => {
    setBrodyB13(brody, seg.ep(t)); beam.aim();
    if (raised) beam.from(bulbS02bLocal(t));   // (Fix phase) the cheat bulb's own local rise f0-f42: the slide is on screen
  };
  return animBake(renderer, scene, camera, W, H, { ...bake, focus: () => tipLow.clone().lerp(brodyHeadPoints(brody).top, 0.35), setState, subs: () => 1 });
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
