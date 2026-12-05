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
import { makeApartmentP3, setupStateP3, lightState, V, SWITCH_P3, guestFingertip, doorwayCheck, DOORS, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, layoutFlags, fallenChair, faceDir, hideInside, seen, under } from './S11-S20-lib.js';

// REVIEW: lower and closer (was pos [-10.5, 5.0, 9.5], target [-3.0, 4.0, -1.8], fov 52)
export const CAMERA = { pos: [-9.8, 4.2, 8.2], target: [-3.2, 4.3, -2.2], fov: 50, label: 'S15' };
export const MILO_AT_SWITCH = [-2.6, 0, -2.75]; // the start; slid so the straight arm lands on the plate
const TAGS = { '': { t: 0.05, up: false }, end: { t: 1.45, up: true, drop: [0.15, -0.75, 0.35] } }; // strip width from the B15 state (1.0 -> 0.6)

export default async function ({ W, H, params, renderer }) {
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
  const sw = SWITCH_P3.clone().add(v3(P(params, 'swOff', [0.04, -0.45, 0.12]))); // REVIEW: the hand's top on the toggle, the plate's upper half clear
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
