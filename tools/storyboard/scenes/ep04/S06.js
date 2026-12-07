// S06 (Part 4 "Never Dark", B06 from 'So' and B07 0:21.61-0:26.34, LAUGH 2): the bare living-room window from inside, at
// night. A local three.js storyboard mockup (not AI output, not a final frame).
// ANIMATION PLAN (Part 4 step 4, segment S06): see 'step 4: the motion' at the bottom of this file. Without
// params.segment this module renders the approved stills unchanged (pixel-identical).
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
import { segOfG2, animBakeG2, hermiteF, breathe, makePath, speedProfile, walker, applyWalk, legIK, sine, smooth, remap, FPS } from '../../lib/ep04-anim-g2.js';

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

// The step-3 still (render.js; also the base every animated frame is built from: `hook` gets the built scene before the
// punch-in, the report and the bake, and the moving shot takes it from there).
async function stillS06({ W, H, params, renderer }, hook = null) {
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
    sp.target.position.copy(bh.centre.clone().add(V(0, -1.6, 0))); sp.castShadow = false; sp.name = 'S06_BOUNCE'; scene.add(sp, sp.target);
  }
  const fw = P(params, 'faceWarm', LIGHTS_S06.faceWarm);
  if (fw > 0 && bh) {   // the warm bounce on his face and beanie, from camera left (short reach: the head, not the room)
    const pl = new THREE.PointLight(0xffb27a, fw, 3.2, 2); pl.name = 'S06_FACE_WARM'; pl.castShadow = false;
    pl.position.copy(bh.centre).add(V(1.4, 0.5, 1.6)); scene.add(pl);
  }
  L.finish();
  if (hook) return hook({ scene, camera, apt, brody, L, bh });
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

// ================================================================================================ step 4: the motion
// (segment S06; render_timeline.py passes params.segment. Without it this module renders the stills above.)
// TIMELINE NOTE: the timeline puts Brody "in frame from f160 ('I'll'), b07 at f165", but S06-b07's spot is mid-frame
// (his feet ~500 px across at 1080) and about 4.7 floor units from the nearest frame edge: no readable step covers that
// in 5 frames. So he WALKS in: from off frame right (the couch / hall side he comes from, x -6 z 0.8), across the floor
// toward the window's left, into frame from about f97 (the basket first, his head by f108: the narration's "laundromat across the street": the shot's visible
// change at ~45 %), his last step (left foot) planting just before 'I'll'; on 'I'll' (f160) he hitches the basket on his
// hip and his head has come round to the glow (settled f161: the approved S06-b07 pose). Then the turn back on "bring
// my laundry": three pivot steps (right, left, right), the body turning 1.55 back toward the room (the lens / Milo) with
// the head leading it, the punch-in snapping to 120 % on 'laundry' (f172) a quarter of the way into the turn, settled on
// the grin (the S06-end pose) by f196-199, held (breathing) to the cut at f202.
// TIMING NOTE: the timeline gives S06-end at B07 4.2 (f183), i.e. an 18-frame turn (0.6 s: hands 90 px/frame at 1080,
// a blurred whip). VIDEO_RULES C3 wants head turns of 1.1-1.45 s and the creator 'NOT TOO FAST', so the head turn takes
// 1.1 s (f161-f194) and the body 1.0 s (f163-f192); the pose lands ~13 frames later than the note, still before the cut.
const F = (f) => f / FPS;
export const WALK_S06 = {
  from: [-6.0, 0, 0.8], c1: [-6.4, 0, 2.9], c2back: 1.6,   // c2 = the b07 spot 1.6 back along its yaw (the walk ends facing it)
  tStart: F(117), tStop: F(170), acc: 0.45, dec: 0.45,
  plants: [0.26, 0.51, 0.745],               // L, R, L (fractions of the path; 3 long ~1.5 strides, about 9-10 frames each
                                             // at the brisk pace), then the b07 stance (R back, L forward)
  lastTouch: 0.1,                            // the last (left) foot lands this far before the stop (path units)
  swing: 0.8, headTurn: [146, 167],          // the right arm's swing (x leg); the head comes round to the glow as he arrives
  light: [130, 156], aim: [132, 164],        // the follow lights come up with him (not before he is in frame)
};
// the turn: the head leads (f161-f194, 1.1 s, settled f199), the body twists (f163-f192, settled f196); three pivot steps keep the feet
// under him: right to a half-turned spot (midTwist), left to its end spot, right to its end spot; kick: the swing leg's
// outward tip at mid-swing (rad), so the sole clears the floor
export const TURN_S06 = { head: [171, 200], body: [172, 198], steps: [['R', 174, 183, 'mid'], ['L', 183, 191, 'end'], ['R', 191, 198, 'end']], midTwist: 0.85, kick: 0.24, punch: 172, settle: 200, end: 202 };
// on 'I'll' (f160): the basket hitched up on his hip, a small body bump
export const HITCH_S06 = { roll: [[164, 0], [168, 0.02], [170, -0.035], [173, 0.008], [176, 0]], basket: [[165, 0], [168, -0.04], [170, 0.1], [172.5, -0.015], [175, 0]] };
const kF = (k, f) => hermiteF(k.map(([a, v]) => [a, v, 0]), F(f));
const oshoot = (f, f0, f1, os, settle) => {   // 0 -> 1 between f0 and f1 with an overshoot that settles exactly by f1 + settle
  if (f <= f0) return 0; if (f < f1) { const u = (f - f0) / (f1 - f0); return sine(u) * (1 + os * Math.sin(Math.PI * u / 2) ** 2); }
  return 1 + os * (1 - sine((f - f1) / settle));
};

export default async function (args) {
  const seg = segOfG2(args.params, 'S06');
  if (!seg.anim) return stillS06(args);
  const { W, H, renderer } = args;
  return stillS06({ ...args, params: { ...args.params, tag: 'b07' } }, ({ scene, camera, brody, L }) => {
    const br = brody.userData.rig, LL = br.legL.userData.length || 2;
    const root0 = brody.position.clone(), yaw0 = brody.rotation.y;
    const basket = br.body.getObjectByName('LAUNDRY_BASKET'), bk0 = basket.position.clone(), armL0 = br.armL.rotation.clone();
    const sole = (lg) => lg.localToWorld(V(0, -LL, 0));
    // the two approved poses' head angles and feet
    brody.updateMatrixWorld(true);
    const h07 = { x: br.head.rotation.x, y: br.head.rotation.y };
    const F_R0 = sole(br.legR), F_L0 = sole(br.legL);
    br.body.rotation.y = BRODY_S06.endTwist; br.legR.rotation.x = 0.08; br.legL.rotation.x = -0.08; brody.updateMatrixWorld(true);
    lookAtP4(brody, v3(CAMERA.pos), { maxYaw: 1.3, maxPitch: 0.8 }); br.head.rotation.x += BRODY_S06.chin;
    const hEnd = { x: br.head.rotation.x, y: br.head.rotation.y };
    const F_R1 = sole(br.legR), F_L1 = sole(br.legL);
    br.body.rotation.y = TURN_S06.midTwist; brody.updateMatrixWorld(true);
    const F_Rm = sole(br.legR);
    br.body.rotation.y = 0; br.legR.rotation.x = BRODY_S06.step; br.legL.rotation.x = -BRODY_S06.step; brody.updateMatrixWorld(true);
    // the walk in
    const fwd = V(Math.sin(yaw0), 0, Math.cos(yaw0));
    const path = makePath(WALK_S06.from, WALK_S06.c1, root0.clone().addScaledVector(fwd, -WALK_S06.c2back), root0);
    const prof = speedProfile({ s0: 0, sEnd: path.len, tStart: WALK_S06.tStart, tStop: WALK_S06.tStop, acc: WALK_S06.acc, dec: WALK_S06.dec });
    const nP = WALK_S06.plants.length, sides = WALK_S06.plants.map((_, i) => ((nP - 1 - i) % 2 === 0 ? 'L' : 'R'));   // alternating, so the last one is L (then the stance's R, L)
    const walk = walker({ path, prof, L: LL, tMin: 0, tMax: 8, bob: 0.03, yawOf: (t, s) => path.heading(s), sx: brody.scale.x, sy: brody.scale.y,
      plants: [{ side: 'L', s: 0 }, { side: 'R', s: 0 }, ...WALK_S06.plants.map((k, i) => ({ side: sides[i], s: k * path.len })),
        { side: 'R', s: path.len - LL * brody.scale.x * Math.sin(BRODY_S06.step), w: F_R0 }, { side: 'L', s: path.len + LL * brody.scale.x * Math.sin(BRODY_S06.step), w: F_L0, touch: path.len - WALK_S06.lastTouch }] });
    const dipEnd = LL * brody.scale.y * (1 - Math.cos(BRODY_S06.step)), reach0 = LL * brody.scale.y, dip08 = reach0 * (1 - Math.cos(0.08));
    const fillAt0 = V(-11, 4.5, 6.4), focus0 = V(-12, 4.9, 6.4), focus = V();
    const bounce = scene.getObjectByName('S06_BOUNCE'), warm = scene.getObjectByName('S06_FACE_WARM');
    const bI = bounce ? bounce.intensity : 0, wI = warm ? warm.intensity : 0;
    const W0 = yaw0 + h07.y, W1 = yaw0 + BRODY_S06.endTwist + hEnd.y;   // the head's world yaw: out at the glow -> back at the room
    const turnStart = TURN_S06.head[0];
    // the turn's body and feet at frame f (pure): the twist, each foot pinned or swinging between its plants, the legs
    // solved onto them; rawY = the root height the planted feet ask for (relative to the stills' baselines)
    const footAt = (side, f) => {
      let p = side === 'R' ? F_R0 : F_L0;
      for (const [sd, a, b, to] of TURN_S06.steps) {
        if (sd !== side) continue;
        const q = to === 'mid' ? F_Rm : side === 'R' ? F_R1 : F_L1;
        if (f < a) break;
        if (f < b) { const u = (f - a) / (b - a); return { p: p.clone().lerp(q, sine(u)), planted: false, lift: Math.sin(Math.PI * u), dir: q.clone().sub(p).setY(0).normalize() }; }
        p = q;
      }
      return { p, planted: true, lift: 0 };
    };
    const turnPose = (f) => {
      brody.position.copy(root0); brody.rotation.set(0, yaw0, 0);
      const tw = BRODY_S06.endTwist * oshoot(f, TURN_S06.body[0], TURN_S06.body[1], 0.03, 4);
      br.body.rotation.set(0, tw, 0);
      const fr = footAt('R', f), fl = footAt('L', f);
      const ir = legIK(brody, br.legR, fr.p, LL), il = legIK(brody, br.legL, fl.p, LL);
      let dip = 0; if (fr.planted) dip = Math.max(dip, reach0 - ir.reach); if (fl.planted) dip = Math.max(dip, reach0 - il.reach);
      // the b07 stance leaves the feet dipEnd off the floor at root y 0 (the approved still), the end stance dip08
      const base = dipEnd + (dip08 - dipEnd) * smooth(remap(f, TURN_S06.body[0], TURN_S06.settle));
      return { tw, fr, fl, ir, il, rawY: -(dip - base) };
    };
    const setState = (t) => {
      const f = t * FPS;
      br.body.position.set(0, 0, 0); br.body.rotation.set(0, 0, 0); br.head.rotation.set(0, 0, 0);
      br.armL.rotation.copy(armL0); basket.position.copy(bk0);
      if (f < turnStart) {
        // the walk; the dip that the b07 stance leaves (0.03) blended out so the stop is the still's root
        const w = walk(t); applyWalk(brody, w);
        const fS = WALK_S06.tStart * FPS, fE = WALK_S06.tStop * FPS;
        brody.position.y += dipEnd * smooth(remap(f, fE - 10, fE));
        const swK = smooth(remap(f, fS + 2, fS + 16)) * (1 - smooth(remap(f, fE - 12, fE)));
        br.armR.rotation.set(0.05 + WALK_S06.swing * w.legL.x * swK, 0, -0.12);
        // the head: along the walk, then round to the glow as he arrives (f146-f167, a 3 degree overshoot settled by f170)
        const hk = oshoot(f, WALK_S06.headTurn[0], WALK_S06.headTurn[1], 0.05, 3);
        br.head.rotation.set(h07.x * hk, h07.y * hk, 0, 'YXZ');
      } else {
        // the turn back: the body twists about his root (fixed), the head leads, three pivot steps. The root height
        // follows the planted feet (rigid legs: a tilted stance leg lowers the hips), smoothed over +-3 frames so the
        // hand-over from one stance leg to the other never pops (the planted soles then rise or sink at most ~0.03)
        let ySum = 0, wSum = 0;
        for (let k = -3; k <= 3; k++) { const wk = Math.exp(-(k * k) / 4.5); ySum += wk * turnPose(f + k).rawY; wSum += wk; }
        const P = turnPose(f);
        brody.position.y = (ySum / wSum) * (1 - smooth(remap(f, TURN_S06.steps[2][2], TURN_S06.settle)));
        const hk = oshoot(f, TURN_S06.head[0], TURN_S06.head[1], 0.015, 5);
        br.head.rotation.set(h07.x + (hEnd.x - h07.x) * Math.min(1, hk), W0 + (W1 - W0) * hk - yaw0 - P.tw, 0, 'YXZ');
        // the swing foot clears the floor: the leg tips out (abducts) at mid-swing (smooth: x sin(pi u))
        if (!P.fr.planted) br.legR.rotation.z -= TURN_S06.kick * P.fr.lift;
        if (!P.fl.planted) br.legL.rotation.z += TURN_S06.kick * P.fl.lift;
        br.armR.rotation.set(0.05 + 0.18 * Math.sin(Math.PI * clamp01((f - TURN_S06.body[0]) / (TURN_S06.body[1] + 4 - TURN_S06.body[0]))), 0, -0.12);   // the free arm trails the turn
      }
      // on 'I'll': the basket hitched up on his hip
      br.body.rotation.z += kF(HITCH_S06.roll, f);   // the hip pops the basket (a roll about his feet, they stay put)
      const hb = kF(HITCH_S06.basket, f); basket.position.y = bk0.y + hb; br.armL.rotation.z = armL0.z + 0.6 * hb;
      breathe(brody, t, { rate: 2.4, amt: 1, anchor: F(TURN_S06.end) });
      brody.updateMatrixWorld(true);
      // light and focus follow him in (the S06.png look until he enters)
      const head = br.head.getWorldPosition(V(0, 0, 0)), inK = smooth(remap(f, WALK_S06.aim[0], WALK_S06.aim[1]));
      const at = fillAt0.clone().lerp(head.clone().setY(3.5), inK);
      if (L.fill) { L.fill.position.copy(camera.position).add(V(0, 2.2, 0)).addScaledVector(camera.position.clone().sub(at).setY(0).normalize(), 1.5); L.fill.lookAt(at); }
      const lk = smooth(remap(f, WALK_S06.light[0], WALK_S06.light[1]));
      if (bounce) { bounce.intensity = bI * lk; bounce.target.position.copy(head).add(V(0, -1.6, 0)); }
      if (warm) { warm.intensity = wI * lk; warm.position.copy(head).add(V(1.4, 0.5, 1.6)); }
      focus.copy(focus0).lerp(head, inK);
      // the snap punch-in on 'laundry' (by output frame: a sub-frame never straddles it)
      if (Math.round(f) >= TURN_S06.punch) punchIn(camera, W, H, PUNCH.zoom, PUNCH.at[0] * W / 1080, PUNCH.at[1] * H / 1920);
      else { camera.clearViewOffset(); camera.updateProjectionMatrix(); }
    };
    const subs = (t) => { const f = Math.round(t * FPS); return f >= 172 && f <= 198 ? 5 : f >= 126 && f <= 201 ? 3 : 1; };
    const job = animBakeG2(renderer, scene, camera, W, H, { focus: () => focus, aperture: 0.0002, maxblur: 0.008, exposure: LIGHTS_S06.exposure,
      bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, post: { grain: 0.05, vignette: 0.5 }, setState, subs });
    job.walk = walk;
    return job;
  });
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));
