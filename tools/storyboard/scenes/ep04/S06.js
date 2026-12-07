// S06 (Part 4 "Never Dark", B06 from 'So' and B07 0:21.61-0:26.34, LAUGH 2): the bare living-room window from inside, at
// night. A local three.js storyboard mockup (not AI output, not a final frame).
//   B06 'So we go where it's never dark.': the window alone (no blind since Part 3: it lies on the floor under the sill;
//       the window faces west, onto the street). The street below is black, no streetlight on this block; across it, at
//       street level, one wide white glow: the laundromat, lit edge to edge, small and far (lib/ep04-set.js
//       STREET_VIEW_APT, the flat far backdrop).
//   B07 'The laundromat across the street never goes dark.' / BRODY 'I'll bring my laundry.': on 'I'll' Brody steps in at
//       frame left with the plain plastic basket heaped with clothes on his left hip (makeLaundryBasket / basketOnHip)
//       and looks out at the glow, chin up. A snap punch-in to 120% on 'laundry' (not a cut).
// FRAMES (params.tag):
//   ''     S06.png      B06 on 'So' (3.14 s): the window alone, the black street, the far white glow; the empty floor in
//                       front of it (the room Brody steps into).
//   'b07'  S06-b07.png  B07 just after 'I'll' (3.45 s): Brody has stepped in at frame left with the basket, his back to
//                       us, looking out at the glow (his head just under it on screen).
//   'end'  S06-end.png  B07 after 'laundry' (4.2 s): the 120% punch-in (setViewOffset, the same lens): he has turned back
//                       toward the room (Milo, off frame) on the line, the body leading (endTwist) and the head the
//                       rest (43 degrees), chin up, the grin.
// CAMERA: high at the back of the living room (CAMERA below), looking west over the floor and out of the window, so that
// Brody's head sits under the glow on screen and everything stays out of the caption band and the UI zones. The lens is
// in front of all of it (its nearest point, the reaching hand, is at x 1.1; the lens at x 0.8): the report counts its
// vertices inside the frustum (0), though it is not built here.
// CHEATS: Milo is not in the scene. In B06-B07 he holds the raised beam on it from his spot (MILO_BEAM_SPOT, 3.5 in front
// of this window, his back to it), between this lens and the glass, and Brody stands about where Milo would be; the cut
// hides both (as REF-window-laundromat, which also leaves Milo out). The raised beam's warm bounce is a narrow spot on
// Brody's back (no shadow), so he reads against the cold glow.
// LIGHT: 'street-night' { where: 'window' } (lib/ep04-set.js): the laundromat's far cold glow through the bare glass (the
// key, low, from the window), the cold render fill from the lens side aimed at Brody (fill 0.65), the room dark.
import * as THREE from 'three';
import { makeBrodyP3, standAt, brodyHeadPoints } from '../../lib/ep03-set.js';
import { shotBake, punchIn } from '../../lib/ep02v2-s0813.js';
import { setupStateP4, makeApartmentP4, makeFrozenGuest, lightStateP4, makeLaundryBasket, basketOnHip, mkCam, WORDS_P4, V } from '../../lib/ep04-set.js';
import { P, v3, r2, pxP4, layoutP4, lookAtP4 } from '../../lib/ep04-shots-apt.js';

export const CAMERA = { pos: [0.8, 8.5, 5.4], target: [-30.0, -9.0, 8.6], fov: 62, label: 'S06 (the window from inside, high)' };
// between the floor lamp (-9.4, 8.8) and the fallen kitchen chair (x <= -9.75 with chairDx, z 5.4-7.5); body toward the
// window's left, the basket (his left hip) toward the lens; the head turned out at the glow
// endTwist: on 'laundry' his whole body turns 1.55 back toward the room and the head the rest (about 0.76, 43 degrees:
// the review's 60/40 split, so the neck never twists hard against the shoulders; it was 0.4 body + 1.3 head, clamped)
// chairDx: (review fix) Part 3's tipped kitchen chair slid 0.8 back toward the window in every S06 frame (it stays in
// view in S06.png), so in B07 its legs no longer poke out beside his body
export const BRODY_S06 = { pos: [-8.0, 0, 6.6], yaw: -0.6, look: [-64, -4, 5.5], step: 0.18, endTwist: 1.55, chin: -0.1, chairDx: -0.8 };
// faceWarm: a little warm bounce from camera left on his face and beanie (the review: he read murky, the beanie about 0.1)
export const LIGHTS_S06 = { fill: 0.65, bounce: 0.3, bounceFrom: [3, 8, 3], exposure: 1.35, faceWarm: 6 };
export const LAUNDROMAT_C = [-64, -6.4, 6.0];   // STREET_VIEW_APT: the lit front's centre (for the report)
export const PUNCH = { zoom: 1.2, at: [700, 600] };
export const TAGS = { '': { beat: 'B06', t: WORDS_P4.B06.So }, b07: { beat: 'B07', t: 3.45 }, end: { beat: 'B07', t: 4.2 } };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S06: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: +T.t.toFixed(3) };
  const scene = new THREE.Scene();
  const s = setupStateP4('S06', { beat: T.beat, t: P(params, 't', T.t) });
  const apt = makeApartmentP4(s); scene.add(apt);
  const camera = mkCam(W, H, v3(P(params, 'cam', CAMERA.pos)), v3(P(params, 'look', CAMERA.target)), P(params, 'fov', CAMERA.fov));
  // (review fix) Part 3's tipped kitchen chair slid back toward the window (away from the lens), in every S06 frame, so in
  // B07 its legs no longer poke out beside Brody's body
  { const kc = apt.getObjectByName('KITCHEN_CHAIR'); if (kc) { kc.position.x += P(params, 'chairDx', BRODY_S06.chairDx); kc.position.z += P(params, 'chairDz', 0); kc.updateMatrixWorld(true); } }
  let brody = null, bh = null;
  if (T.beat === 'B07') {
    brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
    standAt(brody, v3(P(params, 'bpos', BRODY_S06.pos)), P(params, 'byaw', BRODY_S06.yaw));
    basketOnHip(brody, makeLaundryBasket());
    // the step in: the trailing leg still back
    const st = P(params, 'step', tag === 'b07' ? BRODY_S06.step : 0.08);
    br.legR.rotation.x = st; br.legL.rotation.x = -st;
    br.armR.rotation.set(P(params, 'armRx', 0.05), 0, P(params, 'armRz', -0.12));
    // out at the glow; on 'laundry' the shoulders and head turned back toward the room (Milo), chin up, the grin
    const tw = P(params, 'twist', tag === 'end' ? BRODY_S06.endTwist : 0);
    if (tw) { br.body.rotation.y += tw; brody.updateMatrixWorld(true); }
    rep.look = lookAtP4(brody, v3(P(params, 'blook', tag === 'end' ? CAMERA.pos : BRODY_S06.look)), { maxYaw: 1.3, maxPitch: 0.8 });
    const chin = P(params, 'chin', tag === 'end' ? BRODY_S06.chin : 0); if (chin) br.head.rotation.x += chin;
    brody.updateMatrixWorld(true);
    bh = brodyHeadPoints(brody);
  }
  const L = lightStateP4(renderer, scene, apt, 'street-night', { camera, where: 'window', at: bh ? bh.centre.clone().setY(3.5) : undefined, fill: P(params, 'fill', LIGHTS_S06.fill), glow: P(params, 'glow', 2.4) });
  const bb = P(params, 'bounce', LIGHTS_S06.bounce);
  if (bb > 0 && bh) {   // CHEAT: the raised beam's warm bounce off the far wall, on his back (a narrow spot, no shadow)
    const sp = new THREE.SpotLight(0xffb070, bb, 0, 0.16, 0.7, 0); sp.position.copy(v3(P(params, 'bFrom', LIGHTS_S06.bounceFrom)));
    sp.target.position.copy(bh.centre.clone().add(V(0, -1.6, 0))); sp.castShadow = false; scene.add(sp, sp.target);
  }
  const fw = P(params, 'faceWarm', LIGHTS_S06.faceWarm);
  if (fw > 0 && bh) {   // the warm bounce on his face and beanie, from camera left (short reach: the head, not the room)
    const pl = new THREE.PointLight(0xffb27a, fw, 3.2, 2); pl.name = 'S06_FACE_WARM'; pl.castShadow = false;
    pl.position.copy(bh.centre).add(V(1.4, 0.5, 1.6)); scene.add(pl);
  }
  L.finish();
  let crop = null;
  if (tag === 'end') {
    const c = P(params, 'punchPx', PUNCH.at);   // the punch-in's anchor (px at 1080): keeps his face, the whole glow and the top clear
    crop = punchIn(camera, W, H, PUNCH.zoom, c[0] * W / 1080, c[1] * H / 1920);
  }
  rep.state = { light: L.name, basket: s.basket, brody: s.brody, milo: s.milo, crop: crop && { x: Math.round(crop.x * 1080 / W), y: Math.round(crop.y * 1920 / H), w: Math.round(crop.w * 1080 / W), h: Math.round(crop.h * 1920 / H) } };
  if (params.report) {
    const pts = { laundromat: v3(LAUNDROMAT_C), laundL: V(-64, -6.4, 14.5), laundR: V(-64, -6.4, -2.5), laundTop: V(-64, -2.3, 6), winTL: V(-12, 6.95, 8.4), winBR: V(-12, 3.45, 4.4) };
    if (brody) { const br = brody.userData.rig; Object.assign(pts, { brodyFace: bh.face, brodyTop: bh.top, brodyHead: bh.centre, wristband: br.armR.localToWorld(V(0, -1.6, 0)), basket: br.body.getObjectByName('LAUNDRY_BASKET').getWorldPosition(V(0, 0, 0)) }); }
    rep.px = pxP4(camera, pts);
    rep.layout = layoutP4(rep.px, brody ? ['laundromat', 'brodyFace', 'brodyHead'] : ['laundromat']);
    rep.itInFrame = itInFrame(camera);   // nothing of it on screen (it stands at Brody's door, behind the lens)
    rep.camera = { pos: r2(camera.position), target: P(params, 'look', CAMERA.target), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return shotBake(renderer, scene, camera, W, H, { focus: bh ? bh.centre.clone() : V(-12, 4.9, 6.4), aperture: P(params, 'ap', 0.0002), maxblur: 0.008, exposure: P(params, 'exposure', LIGHTS_S06.exposure),
    bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, post: { grain: 0.05, vignette: 0.5 } });
}

// its vertices inside this lens's frustum (built off-scene, never rendered): 0 = nothing of it in frame
function itInFrame(camera) {
  const g = makeFrozenGuest(null); g.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const v = new THREE.Vector3(); let n = 0, all = 0;
  g.traverse((m) => { if (!m.isMesh || !m.geometry.attributes.position) return; const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { all++; v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(camera); if (v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) n++; } });
  return { inFrame: n, vertices: all };
}
