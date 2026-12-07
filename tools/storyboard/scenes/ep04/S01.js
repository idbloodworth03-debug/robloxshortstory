// S01 (Part 4 "Never Dark", B01 0:00 and B06 0:16.45): Brody's doorway, wide and front-on: the frame Part 3 froze on.
// A local three.js storyboard mockup (not AI output, not a final frame).
//   B01 'Brody is turning around.': Part 3's last frame rebuilt (REF-freeze-continuity): Brody front-on in the warm beam
//       from Milo off frame left, hands over his mouth, his right elbow tucked (Part 3 STEP 6 item 1); behind him, stooped
//       out of his open doorway, it stands whole and frozen in Part 3's freeze pose (lib/ep03-guest-pose.js, unchanged),
//       its three long fingers an inch over his beanie, feet on his threshold. Brody starts to turn toward his door (turnK
//       0 -> 0.35, the waist twist of lib/ep03-anim-g6.js) and flinches down and away from it (CREEP_P4 dip and lean,
//       lib/ep04-set.js, reached 0.3 s in): the gap between its fingertips and his beanie opens from Part 3's ~33 px to
//       ~75 px at 1080 (>= 60 px by 0.3 s and at S01-end), his shadow's top drops away from its fingers. Frame 1 alone
//       keeps Part 3's gap (about 11 px at phone size), exempt for continuity (OUTLINE.md, Monster section).
//   B06 'In the dark, it comes for him. Anywhere.': the same lens, it alone in the beam (Milo's raised, dimmed beam:
//       'beam-dim', the bulb at BULB_RAISED), whole and frozen, still reaching into the empty air where Brody stood.
// FRAMES (params.tag):
//   ''     S01.png      B01 t 0: Part 3's freeze frame exactly (turnK 0). NOTE FOR THE EDIT: Part 3's final MP4 ends on
//                       its freeze punch-in (ep03/edit/tracks.json: 1.13x about (993.9, 1276.0)); open S01 on that crop.
//   'end'  S01-end.png  B01 end (1.73 s): the turn on (turnK 0.35), the flinch held: its fingertips 74 px over his beanie,
//                       his shadow's edge 94 px under them (the climb toward them is S02's).
//   'b06'  S01-b06.png  B06 t 1.0 (before the cut on 'So'): Brody gone; it alone in the dimmed, raised beam.
// CAMERA: Part 3's S19 wide, unchanged (CAMERA below). LIGHT: 'beam-held' (B01) / 'beam-dim' (B06), lib/ep04-set.js.
// ANIMATION (step 4; edit/timeline.json; lib/ep04-anim-g1.js; local three.js renders, not AI). The monster is built once
// (makeFrozenGuest) and never touched again: no breath, no drift, no blink, the same frozen pose in every frame.
//   S01a  f0-f51 (52 f, B01): frame 0 IS Part 3's last picture (S19c f99 under Part 3's 1.13x freeze punch-in), rebuilt
//         in 3D: this camera plus the view offset of edit/timeline.json frame1_match (punchIn 1.13 about (993.9, 1276.0)
//         at 1080), held for all of S01a (the frame-1 gap, about 11 px at phone size, is the documented exemption).
//         Brody (brodyB13): the flinch down and away f0-f9 (smoothstep; 'gap-open' on f9: its fingertips >= 60 px over his
//         beanie on screen, 20 px at phone size), held; the head-led waist turn runs on through the cut (turnK 0 -> 0.35,
//         feet planted). The fill follows his head (liveBeam.aim). Sub-frames 3 on the flinch (f1-f10), 1 after.
//   S01b  f494-f586 (93 f, B06): the approved S01 framing (no offset); it alone in the dimmed raised beam; nothing moves;
//         the lens creeps in along its axis (pushS01b, 0.3 units over the shot), exactly CAMERA on S01-b06's frame (f30).
// CHECKS (params.report): the silhouette gap to Brody (Part 3's silgap math, px at 1080 and at phone size), the 3D
// contact (Part 3's contact3d math), the threshold (doorwayCheck), the shadow edge (shadowEdgeP4), the beam on it.
import * as THREE from 'three';
import { brodyHeadPoints, guestFingertip, doorwayCheck, guestPointsP3 } from '../../lib/ep03-set.js';
import { shotBake, punchIn } from '../../lib/ep02v2-s0813.js';
import {
  setupStateP4, makeApartmentP4, makeFrozenGuest, makeBrodyAtFreeze, lightStateP4, shadowEdgeP4, beamCoverage, coneCovers,
  S19_CAMERA, mkCam, DOORS, BEATS_P4, setBrodyTurnP4,
} from '../../lib/ep04-set.js';
import { P, v3, r2, silGapP4, contact3dP4, pxP4, layoutP4, feetP4, guestColourPts } from '../../lib/ep04-shots-apt.js';
import { segOfG1, brodyB13, liveBeam, pushS01b, subsG1, FPS } from '../../lib/ep04-anim-g1.js';
import { animBake } from '../../lib/ep03-anim-g4.js';

export const CAMERA = { pos: S19_CAMERA.pos.slice(), target: S19_CAMERA.target.slice(), fov: S19_CAMERA.fov, label: 'S01' };
const B01_END = BEATS_P4[0].t1 - BEATS_P4[0].t0;
export const TAGS = { '': { beat: 'B01', t: 0 }, end: { beat: 'B01', t: B01_END - 0.001 }, b06: { beat: 'B06', t: 1.0 } };

export default async function ({ W, H, params, renderer }) {
  const seg = segOfG1(params, 'S01');   // the clips (render_timeline.py); still mode keeps the tag stills exactly
  const tag = seg.anim ? (seg.seg === 'b' ? 'b06' : '') : (params.tag || ''); const T = TAGS[tag]; if (!T) throw new Error('S01: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: T.t, segment: seg.anim ? seg.id : null };
  const scene = new THREE.Scene();
  const s = setupStateP4('S01', { beat: T.beat, t: seg.anim ? Math.max(0, seg.bt(0)) : P(params, 't', T.t) });
  const apt = makeApartmentP4(s); scene.add(apt);
  const guest = makeFrozenGuest(scene);
  const withBrody = T.beat === 'B01';
  const brody = withBrody ? makeBrodyAtFreeze(scene, { turnK: P(params, 'turnK', s.turnK), dip: P(params, 'dip', s.dipP4), lean: P(params, 'lean', s.leanP4) }) : null;
  const camera = mkCam(W, H, v3(P(params, 'cam', CAMERA.pos)), v3(P(params, 'look', CAMERA.target)), P(params, 'fov', CAMERA.fov));
  const L = withBrody ? lightStateP4(renderer, scene, apt, 'beam-held', { camera, guest, brody })
    : lightStateP4(renderer, scene, apt, 'beam-dim', { camera, guest, brody: null, dim: s.dimK, raise: s.raiseK });
  L.finish();
  const tip0 = guestFingertip(guest, 'L', 1), gp = guestPointsP3(guest);
  const focus = brody ? brodyHeadPoints(brody).centre.clone().lerp(tip0, 0.5) : gp.head.clone().lerp(tip0, 0.5);
  rep.state = { light: L.name, turnK: brody ? +s.turnK.toFixed(3) : null, dip: +(s.dipP4 || 0).toFixed(3), lean: +(s.leanP4 || 0).toFixed(3), dimK: s.dimK, raiseK: s.raiseK, from: r2(L.from) };
  if (params.report) {
    rep.feet = feetP4(guest, DOORS.brody);
    rep.doorway = doorwayCheck(guest, apt, DOORS.brody);   // = Part 3's S19-end report (the freeze pose's arm/leg samples vs the casing boxes), unchanged
    rep.cone = coneCovers(L.key, guest);
    rep.coverage = (({ samples, litShare, blockedBy, setHits }) => ({ samples, litShare, blockedBy, setHits }))(beamCoverage(L.from, guest, { set: [apt], people: brody ? [brody] : [] }));
    if (brody) {
      rep.shadow = shadowEdgeP4(L.from, brody, guest, apt, camera, W, H);
      rep.silgap = silGapP4(camera, guest, [brody]);
      rep.tipBeanie = silGapP4(camera, guest.userData.rig.armL, [brody.userData.rig.head]);   // its reaching arm and fingers vs his head and beanie
      rep.contact3d = contact3dP4(guest, brody);
    }
    const bh = brody ? brodyHeadPoints(brody) : null;
    rep.px = pxP4(camera, { ...guestColourPts(guest), peep: gp.peephole, head: gp.head, tip: tip0, tipR: gp.tipR, brodyFace: bh && bh.face, brodyTop: bh && bh.top });
    rep.layout = layoutP4(rep.px, ['peep', 'tip', 'brodyFace']);
    rep.camera = { pos: r2(camera.position), target: CAMERA.target, fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  const bake = { focus, aperture: P(params, 'ap', 0.0003), maxblur: 0.008, exposure: P(params, 'exposure', withBrody ? 1.3 : 1.45),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.5 } };
  if (!seg.anim) return shotBake(renderer, scene, camera, W, H, bake);
  // ---------------------------------------------------------------------------------------- the clips
  const camPos = camera.position.clone(), camDir = v3(CAMERA.target).sub(camPos).normalize();
  if (seg.id === 'S01a') punchIn(camera, W, H, MATCH_P3.zoom, MATCH_P3.fix[0] * W / 1080, MATCH_P3.fix[1] * H / 1920);   // frame 1 = Part 3's last picture
  const beam = brody ? liveBeam(scene, L, guest, brody) : null;
  const setState = (t) => {
    if (brody) { const b = brodyB13(seg.ep(t)); setBrodyTurnP4(brody, b.turnK, { dip: b.dip, lean: b.lean }); beam.aim(); }
    if (seg.id === 'S01b') { camera.position.copy(camPos).addScaledVector(camDir, pushS01b(t, seg.frames)); camera.updateMatrixWorld(true); }
  };
  const focusFn = brody ? () => brodyHeadPoints(brody).centre.lerp(tip0, 0.5) : () => focus;
  return animBake(renderer, scene, camera, W, H, { ...bake, focus: focusFn, setState, subs: seg.id === 'S01a' ? subsG1([[1, 10, 3]], 1) : () => 1 });
}
// edit/timeline.json frame1_match: Part 3's freeze punch-in (ep03/edit/tracks.json), 1.13x about (993.9, 1276.0) at 1080
export const MATCH_P3 = { zoom: 1.13, fix: [993.9, 1276.0] };
