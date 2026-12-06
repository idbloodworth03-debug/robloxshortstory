// S15 (Part 3, B15 0.00-1.50 s, the first of the seven wordless action segments): Milo slaps the dead wall switch beside
// his bedroom doorway. A local three.js storyboard mockup (not AI output, not a final frame).
// The monster is the one frozen reach (frozenMiloGuest, as S08-S13): stooped through Milo's doorway, its left hand out in
// the room where Brody stood in B07. The last sun comes through the bare window as a narrowing orange strip lying on its
// frozen fingers ('sunset-strip'; the cheat noted in ep03-set.js: the strip is aimed at its fingers). They are lit, so
// they never move. Milo stands with his back to the wall beside the doorway, eyes on it, and slaps the switch beside
// him with his right hand: nothing (no power). Its fingers are out in the room, so they hang over and behind him in this
// view, not literally an arm's length away (the frozen reach is fixed by S08-S13).
// FRAMES (params.tag):
//   ''     S15.png      B15 t 0.05: the slap: his right hand flat on the switch plate (the toggle under it, still down);
//                       the strip wide (stripW 1.0, from the B15 state).
//   'end'  S15-end.png  B15 t 1.45: nothing. The toggle is up (switchAt 0.6), no light; his hand has dropped off the
//                       plate so the flipped toggle shows; the strip narrower (stripW 0.6). Cut to S16 at 1.50.
// CAMERA (REVIEW: lower and closer): locked off, from the back corner by the window (see CAMERA): its peephole head upper
// left, its arm across the top of frame to the frozen fingers in the orange strip (upper right, nearer the lens), Milo
// at the switch below them, centre. The hand's top edge is on the toggle, so the pale plate's upper half shows (S15);
// at the end the toggle is up and his hand hangs just under the plate (S15-end). Milo's arm has no elbow, so he is slid
// along the floor until the straight arm lands on the plate (rep.handToSwitch 0).
// LIGHT (REVIEW): 'sunset-strip' from STRIP_FROM: a hard-edged orange band through its fingers and on across the casing,
// the wall, Milo and his hand at the switch (lit, not glowing: bloom threshold 0.97), a warm dusk ambient at the B15
// ladder level (DUSK_LADDER: S15 0.8, S15-end 0.72) and a faint dusk bounce on Milo scaled with it.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, V, SWITCH_P3, guestFingertip, guestPointsP3, doorwayCheck, DOORS, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, layoutFlags, fallenChair, faceDir, hideInside, seen, under } from './S11-S20-lib.js';
import { makeGuest, poseGuest } from '../../lib/ep03-guest-pose.js';
import { segOf, FPS, F, beatTime, epTime, eased, qtrack, breathZ, impactRing, bump, duskLevel, logLerp, stripMap, animBake, subsF, aimArmAt, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g5.js';

// REVIEW: lower and closer (was pos [-10.5, 5.0, 9.5], target [-3.0, 4.0, -1.8], fov 52)
export const CAMERA = { pos: [-9.8, 4.2, 8.2], target: [-3.2, 4.3, -2.2], fov: 50, label: 'S15' };
export const MILO_AT_SWITCH = [-2.6, 0, -2.75]; // the start; slid so the straight arm lands on the plate
// v3 FIX (the monster gap): where the end of his straight right arm lands, from the switch centre. Was [0.04, -0.45, 0.12]
// (his fist over the whole plate): its top-left corner then crossed the diagonal lower edge of the monster's near-foreground
// blazer on screen (silhouette gap -8 px over the 'Still no power.' hold). Landed 0.2 further along the wall (away from the
// doorway) and 0.17 lower, the fist sits on the plate's lower right corner: the camera stays the approved one, the gap is
// >= 26 px at 1080 wide on every frame, and the plate and its toggle now show beside his fist (the dead switch reads).
export const HAND_ON_PLATE = [0.24, -0.62, 0.12];
const TAGS = { '': { t: 0.05, up: false }, end: { t: 1.45, up: true, drop: [0.15, -0.75, 0.35] } }; // strip width from the B15 state (1.0 -> 0.6)

export default async function ({ W, H, params, renderer }) {
  if (segOf(params, 'S15').anim) return animated({ W, H, params, renderer });
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S15: unknown tag ' + tag);
  const rep = { tag, beat: 'B15', t: T.t };
  const scene = new THREE.Scene();
  const s = setupStateP3('S15', { beat: 'B15', t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply({ ...s, switchUp: T.up }); fallenChair(apt);
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest, gp = F.gp;
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // Milo: back to the wall beside the doorway, facing into the room (+z, toward it), his right hand slapped on the switch
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  milo.position.copy(v3(P(params, 'milo', MILO_AT_SWITCH))); milo.rotation.set(0, P(params, 'myaw', 0.35), 0); milo.updateMatrixWorld(true);
  // aim his right arm (pivot at the shoulder) at the switch plate
  // the heel of his hand on the plate's lower half, so the toggle (down at the start, flipped up at the end) still shows
  const sw = SWITCH_P3.clone().add(v3(P(params, 'swOff', HAND_ON_PLATE))); // v3 FIX: the fist on the plate's lower right, the toggle beside it
  // the arm is straight (no elbow), so slide him along the floor until the arm's length lands the hand flat on the plate
  const len = 2.0 * milo.scale.y;
  for (let it = 0; it < 4; it++) {
    milo.updateMatrixWorld(true);
    const sh = mr.armR.getWorldPosition(V(0, 0, 0));
    const d = sw.clone().sub(sh).normalize().applyQuaternion(mr.body.getWorldQuaternion(new THREE.Quaternion()).invert());
    // the arm hangs along -y local: rotate -y onto d
    mr.armR.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); milo.updateMatrixWorld(true);
    const miss = sh.distanceTo(sw) - len;
    rep.handToSwitch = +miss.toFixed(3);
    if (Math.abs(miss) < 0.01 || params.milo) break;
    const away = sh.clone().sub(sw).setY(0).normalize();
    const flat = Math.hypot(sh.x - sw.x, sh.z - sw.z), dy = sh.y - sw.y;
    const wantFlat = Math.sqrt(Math.max(0.01, len * len - dy * dy));
    milo.position.addScaledVector(away, -(flat - wantFlat));
  }
  rep.miloAt = milo.position.toArray().map((x) => +x.toFixed(2));
  // the end: the toggle is up and nothing happened; his hand has dropped off the plate (he stays where he is) so the
  // flipped toggle shows
  if (T.drop) {
    const sh = mr.armR.getWorldPosition(V(0, 0, 0));
    const at = SWITCH_P3.clone().add(v3(P(params, 'dropOff', T.drop)));
    const d = at.sub(sh).normalize().applyQuaternion(mr.body.getWorldQuaternion(new THREE.Quaternion()).invert());
    mr.armR.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); milo.updateMatrixWorld(true);
  }
  mr.armL.rotation.set(0.05, 0, 0.1);
  // his eyes on it (its head and hand); scared
  milo.updateMatrixWorld(true);
  const mh = mr.head.getWorldPosition(V(0, 0, 0));
  faceDir(milo, (tag === 'end' ? sw.clone().lerp(gp.head, 0.7) : gp.head.clone().lerp(gp.tipL, 0.4)).sub(mh));
  setFace(milo, FACE_VARIANTS.miloScared);
  // checks: Milo clear of it
  const g = minGap(meshObbs(milo, (o) => o.name !== 'FACE'), meshObbs(guest));
  rep.miloGap = { gap: +g.gap.toFixed(3), pair: g.pair };
  rep.hiddenPlant = hideInside(apt, V(-8.4, -0.1, 8.4), V(-6.8, 3.2, 10.1));
  // light: the strip on its fingers; a faint dusk fill
  const tip = guestFingertip(guest, 'L', 1);
  // REVIEW (B15): the dusk ladder level (S15 0.8, S15-end 0.72): the ambient and the bounce fall with it
  const level = P(params, 'level', DUSK_LADDER[tag === 'end' ? 'S15-end' : 'S15']);
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: P(params, 'w', s.stripW), slide: 0, from: v3(P(params, 'from', STRIP_FROM.toArray())),
    intensity: P(params, 'key', 200), level, ...(params.hemi !== undefined ? { hemi: params.hemi } : {}) });
  rep.level = level;
  // a faint dusk bounce on Milo (the room's last light off the orange strip and the walls), so he reads; no shadows
  const mfI = P(params, 'mfill', 18 * level / 0.55);
  if (mfI > 0) {
    const mf = new THREE.SpotLight(0xd09a78, mfI, 0, P(params, 'mfAngle', 0.3), 0.9, 1.2);
    mf.position.copy(v3(P(params, 'mfFrom', [-1.2, 7.4, 4.2]))); mf.target.position.copy(mh.clone().add(V(-0.4, -0.9, -0.3)));
    scene.add(mf, mf.target);
  }
  light.finish();
  rep.world = { miloHead: mh, switch: sw, tip, head: gp.head, shoulderL: gp.shoulderL, miloHand: mr.armR.localToWorld(V(0, -2.0, 0)) };
  for (const k of Object.keys(rep.world)) rep.world[k] = rep.world[k] && rep.world[k].toArray().map((x) => +x.toFixed(2));
  rep.px = pixels(camera, W, H, { miloHead: mh, switch: sw, tip, head: gp.head, peep: gp.peephole });
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.stripW = +s.stripW.toFixed(2);
  rep.layout = layoutFlags(rep.px, ['miloHead', 'switch', 'tip']);
  // is the switch (its toggle) and his hand on it in clear view (not behind its body)?
  const swG = apt.getObjectByName('WALL_SWITCH_P3');
  const toggleP = SWITCH_P3.clone().add(V(0, 0.1, 0.06)), handP = mr.armR.localToWorld(V(0, -1.85, 0));
  const vis = (cam) => ({ toggle: seen(cam, [apt, guest, milo], toggleP, (o) => under(o, swG)), toggleNoMilo: seen(cam, [apt, guest], toggleP, (o) => under(o, swG)), hand: seen(cam, [apt, guest, milo], handP, (o) => under(o, mr.armR)),
    tip: seen(cam, [apt, guest, milo], tip, (o) => under(o, guest)), face: seen(cam, [apt, guest, milo], mh.clone().add(V(0, 0.5, 0)), (o) => under(o, milo)) });
  rep.seen = vis(camera);
  if (params.probeCams) rep.probe = params.probeCams.map((c) => { const cam = mkCam(W, H, v3(c.pos), v3(c.target), c.fov);
    const q = pixels(cam, W, H, { miloHead: mh, switch: sw, tip, head: gp.head }); for (const k of Object.keys(q)) q[k] = q[k] && [Math.round(q[k][0] * 1080 / W), Math.round(q[k][1] * 1080 / W)];
    const v = vis(cam); return { c, px: q, seen: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.ok ? 1 : x.by])) }; });
  rep.doorway = doorwayCheck(guest, apt, DOORS.milo).ok;
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: sw.clone().lerp(mh, 0.5), aperture: P(params, 'ap', 0.0012), exposure: P(params, 'exposure', DUSK_EXPOSURE[tag === 'end' ? 'S15-end' : 'S15']),
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 } });
}

// ============================================================================================ step 4: the animation
// The S15 segment of edit/timeline.json (story v3: episode f1602-f1658, 57 frames; B15 0.0-1.9 s; cut to S16a in the gap
// after 'power.'). Local three.js toy-figure animation (not AI output). Still mode above is untouched (render.js passes
// no segment).
// THE MONSTER: lib/ep03-guest-pose.js poseGuest(guest, 1602 / 30 + t) every sub-frame: the frozen S08 reveal pose (its
// head, peephole and feet are the stills'; its reaching left hand sits where S08 put it, about 0.27 off the stills'
// frozenMiloGuest hand: the timeline's reconciliation says the S08 pose wins). It is lit: it never moves. The strip is
// aimed at ITS fingertip (this pose's), so the band lies on its fingers as in the stills.
// ANIMATION PLAN (local frames, 30 fps; the stills: S15.png = f2, S15-end.png = f44; the line 'Still no power.' runs
//   f22-f52, the cut at f57):
//   f0-f2    [switch-slap f2, the slap of his palm] his right arm swings up from his side (already 2/3 of the way at f0)
//            and lands flat on the plate on f2, accelerating into it (EASE.in: the hard stop is the slap); 6 sub-frames
//            on f0-f1, the contact frame f2 crisp (1 sub-frame) = S15.png's pose
//   f2-f6    the recoil: the hand bounces 0.08 off the plate and back (a damped ring, 9 Hz)
//   f12-f15  anticipation: the hand slides down off the toggle (0.08)
//   f15-f18  [switch-click f18, the dead click] the flick: the hand snaps up over the toggle (EASE.out); the toggle is up
//            from f18 (one-frame click); his eyes snap down to the switch with it (f13-f17)
//   f18-f30  NOTHING: dead still, his hand up on the dead toggle, eyes on it [no-power f22: 'Still no power.' starts
//            over the hand still on the toggle]
//   f26-f35  on 'no', his eyes go back up to it (a 0.3 s head turn, sine ease, to S15-end's look)
//   f30-f42  on 'power', his hand comes off the plate (pulled off the wall by f34, so it never passes through it) and
//            drops to S15-end's pose; f42-f56 held: S15-end.png = f44 (the hold carries 0.18 s past 'power.' to the cut)
//   all the way: fear breathing (a 1.4 s cycle, 0.03 bob, exactly 0 on f2 and f44) and a fine tremble in his free left
//            hand (8 Hz, 0.02 rad, windowed to 0 on f2 and f44, then on again to the cut)
// LIGHT: the strip narrows with the B15 state (stripW 1.0 -> 0.6, EASE.inOut over B15 0-1.5 s, the cookie redrawn per
//   frame; then held); the dusk level falls along duskLevel() the whole shot (0.8 at f2 -> 0.72 at f44 -> on down to the
//   cut: the hemi 0.3 x level and Milo's bounce 18 x level / 0.55); the exposure blends 1.04 -> 1.56 (DUSK_EXPOSURE S15 ->
//   S15-end) in stops with the strip's ease.
// params: { segment: 'S15' (or anim: true), report: true (per-frame clearance + hand/toggle table on stderr) }
async function animated({ W, H, params, renderer }) {
  const sg = segOf(params, 'S15'), ID = 'S15', A = { slap: 2, ringEnd: 6, dip0: 12, dip: 15, click: 18, look0: 26, look1: 35, off0: 30, off: 34, drop: 42, end: 44 };
  const scene = new THREE.Scene();
  const s = setupStateP3('S15', { beat: 'B15', t: 0.05 });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply({ ...s, switchUp: false }); fallenChair(apt);
  const sw0 = apt.userData.switchP3;
  const guest = makeGuest(scene, epTime(ID, 0));
  const gp = guestPointsP3(guest);
  const camera = mkCam(W, H, v3(P(params, 'cam', CAMERA.pos)), v3(P(params, 'look', CAMERA.target)), P(params, 'fov', CAMERA.fov));
  // Milo: the stills' solve (slid along the floor until the straight right arm lands flat on the plate)
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  milo.position.copy(v3(MILO_AT_SWITCH)); milo.rotation.set(0, 0.35, 0); milo.updateMatrixWorld(true);
  const sw = SWITCH_P3.clone().add(v3(P(params, 'swOff', HAND_ON_PLATE)));   // v3 FIX: see HAND_ON_PLATE
  const len = 2.0 * milo.scale.y;
  for (let it = 0; it < 4; it++) {
    milo.updateMatrixWorld(true);
    const sh = mr.armR.getWorldPosition(V(0, 0, 0));
    const d = sw.clone().sub(sh).normalize().applyQuaternion(mr.body.getWorldQuaternion(new THREE.Quaternion()).invert());
    mr.armR.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); milo.updateMatrixWorld(true);
    const miss = sh.distanceTo(sw) - len;
    if (Math.abs(miss) < 0.01) break;
    const away = sh.clone().sub(sw).setY(0).normalize();
    const flat = Math.hypot(sh.x - sw.x, sh.z - sw.z), dy = sh.y - sw.y;
    const wantFlat = Math.sqrt(Math.max(0.01, len * len - dy * dy));
    milo.position.addScaledVector(away, -(flat - wantFlat));
  }
  const base = milo.position.clone();
  // the right arm's key poses (arm-local quaternions, all aimed the stills' way)
  const Q = {
    plate: mr.armR.quaternion.clone(),                                              // S15.png: flat on the plate
    off: aimArmAt(milo, mr.armR, sw.clone().add(V(0.0, 0.03, 0.09))),               // the recoil: a hand's depth off it
    low: aimArmAt(milo, mr.armR, sw.clone().add(V(0, -0.08, 0.005))),               // the anticipation (down off the toggle)
    up: aimArmAt(milo, mr.armR, sw.clone().add(V(0, 0.16, 0.005))),                 // the flick (up over the toggle)
    pull: aimArmAt(milo, mr.armR, sw.clone().add(V(0.02, 0.0, 0.24))),              // pulled off the wall
    drop: aimArmAt(milo, mr.armR, SWITCH_P3.clone().add(V(0.15, -0.75, 0.35))),     // S15-end.png
    side: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.15, 0, -0.3)),     // the swing's start (at his side)
  };
  mr.armR.quaternion.copy(Q.plate);
  mr.armL.rotation.set(0.05, 0, 0.1);
  milo.updateMatrixWorld(true);
  const mh = mr.head.getWorldPosition(V(0, 0, 0));
  const look = (target) => { const r = faceDir(milo, target.clone().sub(mh)); return [r.pitch, r.yaw]; };
  const HEAD = { it: look(gp.head.clone().lerp(gp.tipL, 0.4)), end: look(sw.clone().lerp(gp.head, 0.7)) };
  // the glance down at the switch: half way from its head to the plate (a full turn swings his face into the strip)
  HEAD.sw = look(gp.head.clone().lerp(gp.tipL, 0.4).lerp(SWITCH_P3, 0.5));
  setFace(milo, FACE_VARIANTS.miloScared);
  const armKeys = [[-4, Q.side], [A.slap, Q.plate, 'in'], [A.dip0, Q.plate], [A.dip, Q.low], [A.click, Q.up, 'out'], [A.off0, Q.up],
    [A.off, Q.pull, 'inOut'], [A.drop, Q.drop, 'inOut'], [A.end, Q.drop]];
  const headKeys = [[0, HEAD.it], [A.dip0 + 1, HEAD.it], [A.click - 1, HEAD.sw, 'out'], [A.look0, HEAD.sw], [A.look1 - 2, [HEAD.end[0] - 0.03, HEAD.end[1] + 0.03], 'inOut'],
    [A.look1 + 3, HEAD.end, 'inOut'], [A.end, HEAD.end]];
  const qa = new THREE.Quaternion();
  const anchors = [F(A.slap), F(A.end)];
  // (v3: the hold after S15-end runs 0.4 s to the cut: the tremble comes back on from f44, 0 with zero slope there)
  const win = (t) => { const k = remap(t, anchors[0], anchors[1]); if (k >= 1) return Math.sin(0.5 * Math.PI * clamp01((t - anchors[1]) / 0.4)) ** 2; return k <= 0 ? 0 : Math.sin(Math.PI * k) ** 2; };
  function setState(tt) {
    const fr = Math.round(tt * FPS + 1e-6);
    poseGuest(guest, epTime(ID, tt));
    // body: fear breathing, 0 on the stills' frames
    milo.position.set(base.x, base.y + breathZ(tt, anchors, { amp: 0.03, period: 1.4 }), base.z);
    // the right arm
    qtrack(armKeys, tt, qa);
    const ring = impactRing(tt, F(A.slap), { amp: 1, freq: 9, decay: 0.06 });
    if (ring > 0) qa.slerp(Q.off, Math.min(1, ring));
    mr.armR.quaternion.copy(qa);
    // the free left hand: a fine tremble
    const tr = 0.02 * win(tt);
    mr.armL.rotation.set(0.05 + tr * Math.sin(2 * Math.PI * 8 * tt), 0, 0.1 + tr * 0.6 * Math.sin(2 * Math.PI * 7.1 * tt + 1.3));
    const h = eased(headKeys, tt);
    mr.head.rotation.set(h[0], h[1], 0, 'YXZ');
    sw0.set(fr >= A.click);
    milo.updateMatrixWorld(true);
  }
  setState(0);
  hideInside(apt, V(-8.4, -0.1, 8.4), V(-6.8, 3.2, 10.1));   // the stills' cheat (the plant at the lens)
  // light: the strip on its fingertip (this pose's), the dusk level per frame
  const tip = guestFingertip(guest, 'L', 1);
  const strip = stripMap();
  const stripW = (bt) => lerp(s.strip ? s.strip[0] : 1.0, s.strip ? s.strip[1] : 0.6, EASE.inOut(remap(bt, 0, 1.5)));
  const level0 = duskLevel(beatTime(ID, 0));
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: stripW(beatTime(ID, 0)), slide: 0, from: STRIP_FROM.clone(), intensity: 200, level: level0 });
  light.key.map = strip.draw(stripW(beatTime(ID, 0)), 0);
  const mf = new THREE.SpotLight(0xd09a78, 18 * level0 / 0.55, 0, 0.3, 0.9, 1.2);
  mf.position.set(-1.2, 7.4, 4.2); mf.target.position.copy(mh.clone().add(V(-0.4, -0.9, -0.3)));
  scene.add(mf, mf.target);
  light.finish();
  const EXP = [DUSK_EXPOSURE.S15, DUSK_EXPOSURE['S15-end']];
  function perFrame(t, rnd) {
    const bt = beatTime(ID, t), lv = duskLevel(bt);
    light.key.map = strip.draw(stripW(bt), 0);
    light.fill.intensity = 0.3 * lv;
    mf.intensity = 18 * lv / 0.55;
    rnd.toneMappingExposure = logLerp(EXP[0], EXP[1], EASE.inOut(clamp01(remap(t, F(A.slap), F(A.end)))));
  }
  const subs = subsF([[0, 1, 6], [2, 2, 1], [3, 6, 3], [13, 19, 4], [26, 43, 3]], 1);
  if (params.report) {
    const rows = [];
    for (let f = 0; f < sg.frames; f++) {
      setState(F(f));
      const g = minGap(meshObbs(milo, (o) => o.name !== 'FACE'), meshObbs(guest));
      const hand = mr.armR.localToWorld(V(0, -1.85, 0));
      rows.push({ f, gap: +g.gap.toFixed(3), handZ: +(hand.z - SWITCH_P3.z).toFixed(3), handY: +(hand.y - SWITCH_P3.y).toFixed(3), lvl: +duskLevel(beatTime(ID, F(f))).toFixed(3), w: +stripW(beatTime(ID, F(f))).toFixed(3) });
    }
    console.error('REPORT ' + JSON.stringify({ seg: ID, miloAt: base.toArray().map((x) => +x.toFixed(3)), tip: tip.toArray().map((x) => +x.toFixed(3)),
      px: pixels(camera, W, H, { tip, head: gp.head, miloHead: mh, switch: sw }), minGap: Math.min(...rows.map((r) => r.gap)), rows }));
    setState(0);
  }
  return animBake(renderer, scene, camera, W, H, { focus: sw.clone().lerp(mh, 0.5), aperture: 0.0012, exposure: EXP[0],
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 }, setState, subs, perFrame });
}
