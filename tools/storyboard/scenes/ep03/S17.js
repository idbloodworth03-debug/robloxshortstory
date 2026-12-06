// S17 (Part 3, B15 3.10-4.80 s, the third of the seven wordless action segments): the coffee table. A local three.js
// storyboard mockup (not AI output, not a final frame). (Story v3: the animated clip runs B15 4.0667-5.6667, its stills
// on local L5 and L24; the still-mode times below are the v2 storyboard's. See step 4.)
// Milo, on his knees at the coffee table, has cracked the TV remote open against it: the battery cover flips off and the
// two AA batteries pop out; one lands on the table, the other rolls off the edge and away toward the couch (under it by
// 4.60). Brody is on the couch, just off frame left (he dives after it in S18). The monster is out of frame (still
// frozen in Milo's doorway, off frame left).
// FRAMES (params.tag):
//   ''     S17.png      B15 t 3.60 (crack 3.50, batteries out 3.62): the crack. The cover mid-flip, both batteries in the
//                       air above the well, Milo's right hand just lifted off the slam, his eyes up on them.
//   'end'  S17-end.png  B15 t 4.20 (the roll 3.70-4.60, shown at rollK 0.55 so it is still in view): the remote open,
//                       one battery on the table, the other on the floor rolling for the couch's front edge.
// CAMERA: high, from in front of the couch, looking down across the table at Milo (see CAMERA); the end tilts down after
// the rolling battery (END_TARGET, same position): a tilt within the shot, so the end frame is a different view.
// LIGHT: 'sunset-strip' (the room's last light; the strip itself is on its fingers, off frame) + a soft dusk spill from
// the window side so the table reads.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, V, makeBrodyP3, COFFEE_TABLE, guestFingertip, doorwayCheck, DOORS, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { kneel } from '../../lib/helpers-g4.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { frozenMiloGuest, mkCam, P, v3, layoutFlags, fallenChair, faceDir, sitOnCouch, isRib, seen, under } from './S11-S20-lib.js';
import { makeGuest, poseGuest } from '../../lib/ep03-guest-pose.js';
import { segOf, FPS, F, beatTime, epTime, eased, spline, qtrack, breathZ, impactRing, duskLevel, logLerp, animBake, subsF, qE, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g5.js';

export const CAMERA = { pos: [2.0, 6.2, 2.3], target: [1.6, 2.0, -1.2], fov: 58, label: 'S17' };
export const END_TARGET = [1.7, 0.9, -0.2]; // the end: the camera tilts down after the rolling battery (same position)
export const MILO_S17 = [1.35, 0, -2.35]; // kneeling at the table's front edge, facing the couch (+z), turned a little to the lens
export const BRODY_S17 = [-0.4, 3.35];    // on the couch (x, z)
const TAGS = { '': { t: 3.6 }, end: { t: 4.2, rollK: 0.55 } };

function aimArm(fig, arm, at, len = 1.75) {
  const sh = arm.getWorldPosition(V(0, 0, 0));
  const d = at.clone().sub(sh).normalize().applyQuaternion(fig.userData.rig.body.getWorldQuaternion(new THREE.Quaternion()).invert());
  arm.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); fig.updateMatrixWorld(true);
  return { hand: arm.localToWorld(V(0, -len, 0)), miss: +(sh.distanceTo(at) - len).toFixed(2) };
}

export default async function ({ W, H, params, renderer }) {
  if (segOf(params, 'S17').anim) return animated({ W, H, params, renderer });
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S17: unknown tag ' + tag);
  const rep = { tag, beat: 'B15', t: T.t };
  const scene = new THREE.Scene();
  const s = setupStateP3('S17', { beat: 'B15', t: T.t });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(T.rollK != null ? { ...s, rollK: T.rollK } : s); fallenChair(apt);
  rep.state = { remote: s.remote, batteries: s.batteries, rollK: T.rollK ?? +s.rollK.toFixed(2) };
  const F = frozenMiloGuest(scene, W, H);
  const guest = F.guest;
  const props = apt.userData.props, remote = props.remote, [b0, b1] = props.batteries;
  if (tag === '') {
    // the crack: the cover mid-flip, both batteries popping up out of the well (the lib state has them lying out)
    remote.userData.setOpen(0.55);
    const well = remote.localToWorld(V(0, 0.1, -0.25));
    b0.visible = b1.visible = true;
    b0.position.copy(well.clone().add(v3(P(params, 'pop0', [0.25, 0.95, 0.15])))); b0.rotation.set(0.5, 0.3, Math.PI / 2 - 0.6);
    b1.position.copy(well.clone().add(v3(P(params, 'pop1', [-0.3, 0.6, 0.3])))); b1.rotation.set(-0.3, 1.2, Math.PI / 2 + 0.4);
    apt.updateMatrixWorld(true);
  }
  // Milo on his knees at the table's front edge, facing the couch, turned a little toward the lens
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  kneel(milo, { lean: P(params, 'lean', -0.15) }); // negative leans him forward over the table
  const mp = v3(P(params, 'milo', MILO_S17));
  milo.position.x = mp.x; milo.position.z = mp.z; milo.rotation.set(0, P(params, 'myaw', 0), 0); milo.updateMatrixWorld(true);
  // his hands: the start, the right hand just lifted off the slam (up, off to his right), the left beside the remote's
  // end, clear of the well so the popping batteries show; the end, the right reaching after the rolling battery
  const rFront = remote.localToWorld(V(0, 0.3, 0.35)), rBack = remote.localToWorld(V(0.05, 0.3, -0.45));
  const aR = tag === 'end' ? aimArm(milo, mr.armR, b1.getWorldPosition(V(0, 0, 0)).lerp(rFront, 0.55).add(V(0, 0.9, 0)))
    : aimArm(milo, mr.armR, rFront.clone().add(v3(P(params, 'rUp', [-0.7, 1.3, -0.4]))));
  const aL = tag === 'end' ? aimArm(milo, mr.armL, rBack.clone().add(V(0.3, 0.7, -0.3))) : aimArm(milo, mr.armL, rBack.clone().add(v3(P(params, 'lSide', [0.75, 0.35, -0.35]))));
  rep.hands = { rightMiss: aR.miss, leftMiss: aL.miss };
  milo.updateMatrixWorld(true);
  const mh = mr.head.getWorldPosition(V(0, 0, 0));
  const mEye = mh.clone().add(V(0, 0.55, 0));
  // his eyes: the start, up at the batteries popping toward us (lerped to the lens so the face reads from up here); the
  // end, after the rolling one
  faceDir(milo, tag === 'end' ? b1.getWorldPosition(V(0, 0, 0)).sub(mEye)
    : b0.getWorldPosition(V(0, 0, 0)).sub(mEye).normalize().lerp(v3(P(params, 'cam', CAMERA.pos)).sub(mEye).normalize(), P(params, 'toCam', 0.85)));
  setFace(milo, FACE_VARIANTS.miloScared);
  // Brody on the couch, leaning forward, eyes on the battery
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const bs = P(params, 'brody', BRODY_S17);
  sitOnCouch(brody, { x: bs[0], z: bs[1], yaw: Math.PI, lean: tag === 'end' ? 0.45 : 0.3 });
  br.armR.rotation.set(-0.9, 0, 0.25); br.armL.rotation.set(-0.8, 0, -0.3);
  brody.updateMatrixWorld(true);
  const bh = br.head.getWorldPosition(V(0, 0, 0));
  faceDir(brody, (tag === 'end' ? b1.getWorldPosition(V(0, 0, 0)) : remote.getWorldPosition(V(0, 0, 0))).sub(bh.clone().add(V(0, 0.55, 0))));
  // Brody keeps his locked grin decal (VIDEO_RULES A5): no face change
  brody.updateMatrixWorld(true);
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', tag === 'end' ? END_TARGET : CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // checks
  const g1 = minGap(meshObbs(milo, (o) => o.name !== 'FACE'), meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'));
  rep.boysGap = +g1.gap.toFixed(3);
  // light: the room's last light (the strip itself sits on its fingers, off frame) + a dusk spill on the table
  const tip = guestFingertip(guest, 'L', 1);
  // REVIEW (B15): the dusk ladder level (S17 0.55, S17-end 0.5): the ambient, the spill and the bounce fall with it
  const level = P(params, 'level', DUSK_LADDER[tag === 'end' ? 'S17-end' : 'S17']), lk = level / 0.55; rep.level = level;
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: s.stripW, slide: s.stripSlide, from: STRIP_FROM,
    intensity: P(params, 'key', 200), level, ...(params.hemi !== undefined ? { hemi: params.hemi } : {}) });
  const spill = new THREE.SpotLight(0xffa070, P(params, 'spill', 40 * lk), 0, 0.5, 0.85, 1.2);
  spill.position.copy(v3(P(params, 'spillFrom', [-4.5, 7.2, -1.5]))); spill.target.position.copy(COFFEE_TABLE.top.clone().add(V(0.9, 0, 0.4))); scene.add(spill, spill.target);
  const bounce = new THREE.SpotLight(0xc8a08a, P(params, 'bounce', 10 * lk), 0, 0.5, 0.9, 1.2);
  bounce.position.copy(camPos.clone().add(V(0.5, 2.5, -0.5))); bounce.target.position.copy(camLook); scene.add(bounce, bounce.target);
  light.finish();
  const pts = { remote: remote.getWorldPosition(V(0, 0, 0)), b0: b0.getWorldPosition(V(0, 0, 0)), b1: b1.getWorldPosition(V(0, 0, 0)), gap: V(1.6, 0.35, 1.65), miloHead: mh, brodyHead: bh };
  rep.px = pixels(camera, W, H, pts);
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.seen = { b0: seen(camera, [apt, milo, brody, guest], pts.b0, (o) => under(o, b0)).ok, b1: seen(camera, [apt, milo, brody, guest], pts.b1, (o) => under(o, b1)).ok,
    remote: seen(camera, [apt, milo, brody, guest], pts.remote.clone().add(V(0, 0.1, 0)), (o) => under(o, remote)).ok };
  if (params.probeCams) rep.probe = params.probeCams.map((c) => { const cam = mkCam(W, H, v3(c.pos), v3(c.target), c.fov);
    const q = pixels(cam, W, H, pts); for (const k of Object.keys(q)) q[k] = q[k] && [Math.round(q[k][0] * 1080 / W), Math.round(q[k][1] * 1080 / W)];
    return { c, px: q }; });
  rep.layout = layoutFlags(rep.px, ['remote', 'b0', 'b1', 'miloHead', 'brodyHead']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  rep.world = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, v.toArray().map((x) => +x.toFixed(2))]));
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: pts.remote, aperture: P(params, 'ap', 0.0008), exposure: P(params, 'exposure', DUSK_EXPOSURE[tag === 'end' ? 'S17-end' : 'S17']),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 } });
}

// ============================================================================================ step 4: the animation
// edit/timeline.json S17 (story v3): episode f1724-f1771 (48 frames), B15 4.0667-5.6667. Local three.js toy-figure
// animation (not AI output). Still mode above is untouched; the stills' staging, lens, lights and props are rebuilt here.
// (v2 was f1490-f1540, 51 frames: the same action, re-timed: the cut now lands on the top of the wind-up.)
// THE MONSTER: off frame (frozen in Milo's doorway): poseGuest(guest, 1724 / 30 + t) every sub-frame.
// ANIMATION PLAN (local frames, 30 fps):
//   L0-L3    Milo, on his knees at the table, the right fist cocked high (held one frame at the cut), then the slam:
//            down hard (EASE.in) on the remote's back (the battery cover; the set's mug sits on its front end);
//            L3 [remote-crack] contact (14 sub-frames L1-L3): the cover snaps off (setOpen 0 -> 0.55 by L5 -> 1 by L8),
//            the remote's back springs up 0.09 rad as the fist leaves and drops back by L5.2
//   L3-L5    both batteries pop out of the well (one gravity for the shot, G 80): S17.png on L5 (the cover mid-flip,
//            both in the air, his fist rebounding up off the slam, his eyes up on them)
//   L6       [batteries-pop] both clear of the remote, b1 at its apex; b1 (the lower) drops onto the left-hand dead
//            phone (L8.85, a small hop: the ping); b0 (the higher) tumbles end over end, lands on the right-hand
//            phone's corner (L12.7), hops twice and lies still by L20 (S17-end's spot)
//   L9-L24   [battery-roll] b1 rolls along the phone (spinning about its own axis, rolling, not sliding; the roll line is
//            perpendicular to S17-end's battery axis), off the phone's end (L18.1), clear past the table's edge and
//            drops to the floor, landing at S17-end's spot ON L24 (the timing is solved: T1 on the line); the camera
//            tilts down after it (CAMERA.target -> END_TARGET, L10-L22, EASE.inOut); S17-end.png = L24
//   L24-L47  b1 rolls on (the landing keeps 0.6 of its speed, then decelerates) for the couch's front lip: in sight,
//            with a small warm glint on the can, until L34, under the lip from L35 (the roll's 5.25 s); Milo leans
//            after it, his eyes stop at the lip; Brody (on the couch, off frame) leans forward to go after it (S18)
// LIGHT: the stills' (the strip on its fingers off frame, the dusk spill on the table, the bounce from the lens side),
//   every level on duskLevel(); exposure 0.88 (S17) -> 0.54 (S17-end) on a log line over L5-L24 (EASE.inOut).
async function animated({ W, H, params, renderer }) {
  const sg = segOf(params, 'S17'), ID = 'S17';
  // story v3 (local frames): the crack on L3, S17.png on L5, the pop (b1's apex) on L6, the roll from L9, S17-end on L24
  const A = { crack: 3, still: 5, pop: 6, roll: 9, b0Rest: 20, end: 24, under: P(params, 'under', 35) };
  const scene = new THREE.Scene();
  const s = setupStateP3('S17', { beat: 'B15', t: 3.6 });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  const guest = makeGuest(scene, epTime(ID, 0));
  const props = apt.userData.props, remote = props.remote, [b0, b1] = props.batteries;
  // ONE gravity for every flight in this shot: G 80 units/s^2 (v3: b1's apex on L6, three frames after the crack, and on
  // the floor at S17-end's spot on L24 after a hop onto the dead phone, a roll off its end and a 1.55 drop; v2 was 60
  // over a frame-longer pop: a snappy, light prop)
  const T = COFFEE_TABLE.top, G = P(params, 'g', 80), R = 0.075, FLOOR_Y = R;
  // ---- the remote at rest (the lib's spot) and its points (the stills' formulas)
  remote.userData.setOpen(0); remote.updateMatrixWorld(true);
  const remP0 = remote.position.clone(), remQ0 = remote.quaternion.clone();
  const rFront = remote.localToWorld(V(0, 0.3, 0.35)), rBack = remote.localToWorld(V(0.05, 0.3, -0.45));
  const well = remote.localToWorld(V(0, 0.1, -0.25));
  const pivotL = V(0, 0, 0.575), pivotW = remote.localToWorld(pivotL.clone());   // its front edge
  // the slam lands on the remote's back half (the battery cover; the set's mug sits on its front end): the fist rebounds
  // up faster (33 units/s) than the batteries pop (13), so they clear it
  const rTop = remote.localToWorld(V(0, 0.1, -0.12));
  // ---- the dead phones' tops (the batteries land on them, not through them): centre, long axis, half sizes, top y
  const slab = (ph) => { let m = null; ph.traverse((o) => { if (!m && o.isMesh && o.geometry.type === 'BoxGeometry') m = o; });
    m.updateMatrixWorld(true); m.geometry.computeBoundingBox(); const gb = m.geometry.boundingBox, g = { width: gb.max.x - gb.min.x, height: gb.max.y - gb.min.y },
      o = m.localToWorld(V()), ly = m.localToWorld(V(0, 1, 0)).sub(o), lx = m.localToWorld(V(1, 0, 0)).sub(o);   // (a RoundedBoxGeometry: its own parameters read 1)
    const top = new THREE.Box3().setFromObject(m).max.y;
    return { c: o.setY(0), hl: g.height / 2 * ly.length(), hw: g.width / 2 * lx.length(), l: ly.setY(0).normalize(), w: lx.setY(0).normalize(), y: top + R }; };
  const PH0 = slab(props.phones[0]), PH1 = slab(props.phones[1]);
  // ---- the batteries' still poses
  // (v3: on L5, two frames after the crack: b1 0.38 above its start so its apex falls on L6, the pop; b0 higher)
  const B0_15 = well.clone().add(V(0.22, 0.65, 0.13)), Q0_15 = qE(0.5, 0.3, Math.PI / 2 - 0.6);
  const B1_15 = well.clone().add(V(-0.25, P(params, 'b1lift', 0.32), 0.25)), Q1_15 = qE(-0.3, 1.2, Math.PI / 2 + 0.4);
  // b0's rest: S17-end's spot, lying on the right-hand phone's corner (its centre over the phone: y the phone's top + R)
  const B0_REST = V(T.x + 1.55, PH1.y, T.z - 0.05), Q0_REST = qE(0, 0.2, Math.PI / 2);
  const E1 = V(lerp(T.x + 1.45, 1.6, 0.55), FLOOR_Y, lerp(T.z - 0.2, 2.15, 0.55)), TH_E = 0.3 + 6 * 0.55;   // S17-end: rollK 0.55
  const qWell = remQ0.clone().multiply(qE(Math.PI / 2, 0, 0));    // lying in the well along the remote
  const tC = F(A.crack), t15 = F(A.still), t33 = F(A.end);
  // a launch from inside the well through the still's point (L5), down onto a surface at yL (after the apex)
  const launch = (y0, y15, yL) => { const d = t15 - tC, vy = (y15 - y0 + 0.5 * G * d * d) / d; const a = 0.5 * G, b = -vy, c = yL - y0;
    return { vy, tl: tC + (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), y: (t) => y0 + vy * (t - tC) - 0.5 * G * (t - tC) ** 2 }; };
  const S0 = well.clone().add(V(0.06, -0.06, -0.04)), S1 = well.clone().add(V(-0.06, -0.06, 0.04));
  const L0 = launch(S0.y, B0_15.y, PH1.y), L1 = launch(S1.y, B1_15.y, PH0.y);
  // b1: lands on the left-hand phone at T1, rolls along it (perpendicular to its own axis: S17-end's axis, so the roll
  // line is fixed), off the phone's end (s_p), falls (G) clear past the table's edge, and lands ON S17-end's spot on f33;
  // then on along the floor, decelerating (DEC), under the couch's front edge. T1 = E1 - u1 * d, d solved for the timing.
  const axE = V(-Math.cos(TH_E), 0, Math.sin(TH_E)), u1 = V(-axE.z, 0, axE.x);
  // (v3: the floor landing on L24 keeps KEEP of the roll's speed, then DEC: under the couch's lip ~L35, the roll's 5.25 s)
  const Tf = Math.sqrt(2 * (PH0.y - FLOOR_Y) / G), DEC = P(params, 'dec', 1.3), KEEP = P(params, 'keep', 0.6);
  const sOff = (P0) => { const o = P0.clone().setY(0).sub(PH0.c), ul = u1.dot(PH0.l); return (Math.sign(ul) * PH0.hl - o.dot(PH0.l)) / ul; };   // to the phone's far end
  let d1 = 0.9;
  for (let it = 0, lo = 0.5, hi = 2.0; it < 50; it++) {   // tL1 + s_p / v + Tf = t33 with v = (d - s_p) / Tf
    d1 = (lo + hi) / 2; const sp = sOff(E1.clone().addScaledVector(u1, -d1)), v = (d1 - sp) / Tf;
    if (L1.tl + sp / v + Tf > t33) hi = d1; else lo = d1;   // (v is fixed by the phone's end -> E1 distance; a later T1 lands later)
  }
  const T1 = E1.clone().addScaledVector(u1, -d1).setY(PH0.y), sP = sOff(T1), v1 = (d1 - sP) / Tf, tOff = L1.tl + sP / v1;
  const vF = v1 * KEEP, t1Stop = vF / DEC;
  { const o = T1.clone().setY(0).sub(PH0.c); if (Math.abs(o.dot(PH0.l)) > PH0.hl || Math.abs(o.dot(PH0.w)) > PH0.hw) console.error(`WARN S17: b1 lands off the phone (T1 ${T1.toArray().map((x) => x.toFixed(2))})`); }
  const s1 = (t) => (t <= t33 ? v1 * (t - L1.tl) : d1 + vF * Math.min(t - t33, t1Stop) - 0.5 * DEC * Math.min(t - t33, t1Stop) ** 2);
  const rollQ = (th, phi, out) => out.setFromEuler(new THREE.Euler(0, th, Math.PI / 2)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), phi));
  // b0: lands (L0.tl) a little short of its rest spot, two small hops, a skid onto the rest spot by L20
  const b0Land = B0_REST.clone().add(V(-0.05, 0, -0.08));
  const hop = (t, tl, vLand, e = 0.2) => {  // the two hops after a landing at tl (restitution e, then 0.4 of that): height above the surface
    let v = Math.abs(vLand) * e, t0 = tl;
    for (let i = 0; i < 2; i++) { const T2 = 2 * v / G; if (t < t0 + T2) return Math.max(0, v * (t - t0) - 0.5 * G * (t - t0) ** 2); t0 += T2; v *= 0.4; }
    return 0;
  };
  // ---- Milo on his knees (the stills' spot), Brody on the couch (off frame left)
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  setFace(milo, FACE_VARIANTS.miloScared);
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const camPos = v3(CAMERA.pos), look0 = v3(CAMERA.target), look1 = v3(END_TARGET);
  const camera = mkCam(W, H, camPos, look0, CAMERA.fov);
  const placeMilo = (lean, dy = 0) => { kneel(milo, { lean }); milo.position.x = MILO_S17[0]; milo.position.z = MILO_S17[2]; milo.position.y += dy; milo.rotation.set(0, 0, 0); milo.updateMatrixWorld(true); };
  // the slam's lean: the fist's far face (2.14 down the arm) just meets the remote's front end on the crack (L3)
  let leanImp = -0.15;
  for (let it = 0, lo = -0.9, hi = 0.2; it < 40; it++) {
    leanImp = (lo + hi) / 2; placeMilo(leanImp);
    const d = mr.armR.getWorldPosition(V()).distanceTo(rTop);
    if (d > 2.14) hi = leanImp; else lo = leanImp;   // more forward (more negative) brings the shoulder closer
  }
  const A15 = rFront.clone().add(V(-0.7, 1.3, -0.4)), AE = E1.clone().lerp(rFront, 0.55).add(V(0, 0.9, 0));
  // (v3: the cut lands on the top of the wind-up: the fist held there one frame, then down on L3)
  const armRK = [[0, rFront.clone().add(V(-0.45, 2.7, -0.95)).toArray()], [A.crack, rTop.toArray(), 'in'],
    [A.still, A15.toArray(), 'out'], [10, A15.clone().lerp(AE, 0.25).add(V(0, 0.15, 0)).toArray()], [21, AE.toArray()], [A.end, AE.toArray()],
    [36, AE.clone().add(V(0.15, -0.25, 0.6)).toArray()], [47, AE.clone().add(V(0.15, -0.25, 0.6)).toArray()]];
  const L15 = rBack.clone().add(V(0.75, 0.35, -0.35)), LE = rBack.clone().add(V(0.3, 0.7, -0.3));
  const armLK = [[0, L15.clone().add(V(0.08, 0.22, -0.05)).toArray()], [A.crack, L15.clone().add(V(0, -0.08, 0)).toArray(), 'in'],
    [A.still, L15.toArray(), 'out'], [A.end, LE.toArray()], [38, LE.clone().add(V(0.1, -0.1, 0.3)).toArray()]];
  const leanK = [[0, 0.03], [A.crack, leanImp, 'in'], [A.still, -0.15, 'out'], [A.end, -0.15], [37, -0.3, 'inOut']];
  const brodyLeanK = [[0, 0.26], [A.still, 0.3], [A.end, 0.45], [47, 0.62]];
  const anchors = [t15, t33];
  const pa = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const look = V(), camDir = V();
  let d15 = null;   // the still's eye line at f15 (b0 lerped 0.85 to the lens), computed from the f15 pose
  function poseBatteries(tt) {
    const f = tt * FPS, out = tt >= tC;
    b0.visible = b1.visible = out;
    if (!out) return;
    // b0: the pop, end over end, onto the right-hand phone's corner
    if (tt <= L0.tl) {
      b0.position.set(spline([[A.crack, S0.x], [A.still, B0_15.x], [L0.tl * FPS, b0Land.x]], tt), L0.y(tt), spline([[A.crack, S0.z], [A.still, B0_15.z], [L0.tl * FPS, b0Land.z]], tt));
      if (f <= A.still) b0.quaternion.slerpQuaternions(qWell, Q0_15, EASE.out(remap(f, A.crack, A.still)));
      else { const k = remap(f, A.still, L0.tl * FPS); b0.quaternion.slerpQuaternions(Q0_15, qE(0, 0.5, Math.PI / 2), k).multiply(qb.setFromAxisAngle(V(1, 0, 0), -2 * Math.PI * k)); }
    } else {
      const k = EASE.out(clamp01(remap(f, L0.tl * FPS, A.b0Rest)));
      b0.position.copy(b0Land).lerp(B0_REST, k); b0.position.y = PH1.y + hop(tt, L0.tl, L0.vy - G * (L0.tl - tC));
      b0.quaternion.slerpQuaternions(qE(0, 0.5, Math.PI / 2), Q0_REST, k);
    }
    // b1: the pop onto the left-hand phone, the roll, the drop, the floor
    if (tt <= L1.tl) {
      b1.position.set(spline([[A.crack, S1.x], [A.still, B1_15.x], [L1.tl * FPS, T1.x]], tt), L1.y(tt), spline([[A.crack, S1.z], [A.still, B1_15.z], [L1.tl * FPS, T1.z]], tt));
      if (f <= A.still) b1.quaternion.slerpQuaternions(qWell, Q1_15, EASE.out(remap(f, A.crack, A.still)));
      else b1.quaternion.slerpQuaternions(Q1_15, rollQ(TH_E, -d1 / R, qa), EASE.inOut(remap(f, A.still, L1.tl * FPS)));
    } else {
      const sN = s1(tt);
      b1.position.copy(T1).addScaledVector(u1, sN);
      b1.position.y = tt <= tOff ? PH0.y + hop(tt, L1.tl, L1.vy - G * (L1.tl - tC), 0.15)
        : tt < t33 ? PH0.y - 0.5 * G * (tt - tOff) ** 2 : FLOOR_Y + hop(tt, t33, G * Tf, 0.1);
      rollQ(TH_E, (sN - d1) / R, b1.quaternion);
    }
  }
  function setState(tt) {
    const f = tt * FPS;
    poseGuest(guest, epTime(ID, tt));
    // the remote: pressed flat by the slam, its back end springs up as the fist leaves (a pivot on its front edge) and
    // drops back by L5.2
    const tilt = f < 3.2 ? 0 : f < 5.2 ? 0.09 * Math.sin(Math.PI * remap(f, 3.2, 5.2)) ** 1.5 : f < 6.4 ? 0.012 * Math.sin(Math.PI * remap(f, 5.2, 6.4)) : 0;
    remote.quaternion.copy(remQ0).multiply(qa.setFromAxisAngle(V(1, 0, 0), tilt));
    remote.position.copy(pivotW).sub(pivotL.clone().applyQuaternion(remote.quaternion));
    remote.userData.setOpen(f < A.crack ? 0 : f < A.still ? 0.55 * EASE.out(remap(f, A.crack, A.still)) : 0.55 + 0.45 * EASE.inOut(clamp01(remap(f, A.still, 8))));
    remote.updateMatrixWorld(true);
    poseBatteries(tt);
    placeGlint(tt);
    // Milo
    placeMilo(eased(leanK, tt), breathZ(tt, anchors, { amp: 0.02, period: 1.2 }));
    aimArm(milo, mr.armR, V(...eased(armRK, tt)));
    aimArm(milo, mr.armL, V(...eased(armLK, tt)).add(V(0, impactRing(tt, tC, { amp: -0.06, freq: 7, decay: 0.06 }), 0)));
    milo.updateMatrixWorld(true);
    const eye = mr.head.getWorldPosition(V()).add(V(0, 0.55, 0));
    const toCam = camPos.clone().sub(eye).normalize();
    let dir;
    const atRemote = rTop.clone().sub(eye).normalize().lerp(toCam, lerp(0.55, 0.45, EASE.out(clamp01(remap(f, 0, 2.5)))));   // down to the slam
    if (f <= A.crack) dir = atRemote;
    else {
      const still = B0_15.clone().sub(eye).normalize().lerp(toCam, 0.85);
      if (f <= A.still) dir = atRemote.lerp(still, EASE.out(remap(f, A.crack, A.still)));
      else {
        const b1p = f <= A.under ? b1.position.clone() : (poseBatteries(F(A.under)), b1.position.clone());   // his eyes stop at the couch's lip
        if (f > A.under) poseBatteries(tt);
        dir = still.lerp(b1p.sub(eye).normalize(), EASE.inOut(clamp01(remap(f, A.still, 13))));
      }
    }
    faceDir(milo, dir);
    // Brody (off frame left): leaning in, eyes on the remote, then after the rolling battery
    sitOnCouch(brody, { x: BRODY_S17[0], z: BRODY_S17[1], yaw: Math.PI, lean: spline(brodyLeanK, tt) });
    br.armR.rotation.set(-0.9, 0, 0.25); br.armL.rotation.set(-0.8, 0, -0.3);
    brody.updateMatrixWorld(true);
    const beye = br.head.getWorldPosition(V()).add(V(0, 0.55, 0));
    faceDir(brody, remote.getWorldPosition(V()).sub(beye).normalize().lerp(b1.position.clone().sub(beye).normalize(), EASE.inOut(clamp01(remap(f, A.still, 17)))));
    brody.updateMatrixWorld(true);
    // the lens: locked, then the tilt down after b1
    look.copy(look0).lerp(look1, EASE.inOut(clamp01(remap(f, 10, 22))));
    camera.lookAt(look); camera.updateMatrixWorld(true);
    bounce.target.position.copy(look); bounce.target.updateMatrixWorld();
  }
  // ---- light (the stills'), the levels on the dusk line
  const tip = guestFingertip(guest, 'L', 1);
  const lv0 = duskLevel(beatTime(ID, 0));
  const light = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: s.stripW, slide: s.stripSlide, from: STRIP_FROM, intensity: 200, level: lv0 });
  const spill = new THREE.SpotLight(0xffa070, 40 * lv0 / 0.55, 0, 0.5, 0.85, 1.2);
  spill.position.set(-4.5, 7.2, -1.5); spill.target.position.copy(T.clone().add(V(0.9, 0, 0.4))); scene.add(spill, spill.target);
  const bounce = new THREE.SpotLight(0xc8a08a, 10 * lv0 / 0.55, 0, 0.5, 0.9, 1.2);
  bounce.position.copy(camPos.clone().add(V(0.5, 2.5, -0.5))); bounce.target.position.copy(look0); scene.add(bounce, bounce.target);
  light.finish();
  // a small warm glint on b1 once it is on the floor (the dusk spill off its metal can), so the eye rides it to the
  // couch's lip: an additive soft dot just proud of the can on the lens side, depth-tested, so the couch hides it with
  // the can; it pulses a little with the roll
  const gTex = (() => { const n = 64, d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - r) ** 2.2, i = 4 * (y * n + x);
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const tx = new THREE.DataTexture(d, n, n); tx.needsUpdate = true; return tx; })();
  const glintMat = new THREE.SpriteMaterial({ map: gTex, color: 0xffc890, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: true, fog: false });
  const glintS = new THREE.Sprite(glintMat); glintS.scale.setScalar(P(params, 'glintSize', 0.16)); glintS.renderOrder = 5; scene.add(glintS);
  const glintK = (f) => EASE.smooth(clamp01(remap(f, 21, 25)));
  function placeGlint(tt) {
    const k = glintK(tt * FPS); glintS.visible = k > 1e-3; if (!glintS.visible) return;
    const toC = camPos.clone().sub(b1.position).normalize();
    glintS.position.copy(b1.position).addScaledVector(toC, R * 1.15).add(V(0, R * 0.45, 0));
  }
  setState(0);
  function perFrame(t, rnd) {
    const lv = duskLevel(beatTime(ID, t)), lk = lv / 0.55;
    light.fill.intensity = 0.3 * lv; spill.intensity = 40 * lk; bounce.intensity = 10 * lk;
    { const f = t * FPS, phi = t > t33 ? (s1(t) - d1) / R : 0;
      glintMat.color.setHex(0xffc890).multiplyScalar(P(params, 'glint', 1.4) * lk * glintK(f) * (0.8 + 0.2 * Math.cos(2 * phi))); }
    rnd.toneMappingExposure = logLerp(DUSK_EXPOSURE.S17, DUSK_EXPOSURE['S17-end'], EASE.inOut(clamp01(remap(t * FPS, A.still, A.end))));
  }
  const subs = subsF([[0, 0, 4], [1, 4, 32], [5, 9, 4], [10, 12, 8], [13, 18, 16], [19, 25, 8], [26, 47, 4]], 2);   // v3 FIX: 32 on the strike (f1-f4, was 14/8: the fist read as stepped copies), 16 on the fastest tilt frames: no stepped ghosts
  if (params.report) {
    const rows = [];
    const ray = new THREE.Raycaster(); ray.camera = camera;
    const b1Seen = () => {   // is b1's centre (and its top) the first thing the lens ray meets?
      if (!b1.visible) return null;
      scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
      const hitB1 = (p) => { ray.set(camera.position, p.clone().sub(camera.position).normalize());
        const h = ray.intersectObjects(scene.children, true).find((o) => o.object.visible && !o.object.isSprite && o.object.type !== 'Line' && (() => { for (let q = o.object; q; q = q.parent) if (q.visible === false) return false; return true; })());
        if (!h) return false; for (let q = h.object; q; q = q.parent) if (q === b1) return true; return false; };
      return [hitB1(b1.position), hitB1(b1.position.clone().add(V(0, R * 0.9, 0)))].map(Number).join('');
    };
    const px = (p) => { const q = pixels(camera, W, H, { p }).p; return [Math.round(q[0] * 1080 / W), Math.round(q[1] * 1080 / W)]; };
    for (let f = 0; f < sg.frames; f++) {
      setState(F(f));
      const fist = mr.armR.localToWorld(V(0, -2.14, 0));
      const g = minGap(meshObbs(milo, (o) => o.name !== 'FACE'), meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'));
      rows.push({ f, b0: b0.visible ? [...px(b0.position), +b0.position.y.toFixed(3)] : null, b1: b1.visible ? [...px(b1.position), +b1.position.y.toFixed(3)] : null,
        fistY: +fist.y.toFixed(3), fistToTop: +fist.distanceTo(rTop).toFixed(3), lean: +eased(leanK, F(f)).toFixed(3), boys: +g.gap.toFixed(2),
        exp: +logLerp(DUSK_EXPOSURE.S17, DUSK_EXPOSURE['S17-end'], EASE.inOut(clamp01(remap(f, A.still, A.end)))).toFixed(3), b1seen: b1Seen(), b1y: +b1.position.y.toFixed(3) });
    }
    const bx = (o) => { const b = new THREE.Box3().setFromObject(o); return [b.min.toArray().map((x) => +x.toFixed(2)), b.max.toArray().map((x) => +x.toFixed(2))]; };
    if (params.boxes) console.error('BOXES ' + JSON.stringify({ phone0: bx(props.phones[0]), phone1: bx(props.phones[1]), remote: bx(remote), strip: bx(props.strip), cables: bx(props.cables),
      meshes: (() => { const out = []; props.phones[0].traverse((o) => { if (o.isMesh) out.push([o.geometry.type, bx(o)]); }); return out; })(),
      onTable: (() => { const out = []; const tb = new THREE.Box3(V(-1.3, 1.49, -1.3), V(2.3, 2.6, 0.6)); scene.traverse((o) => { if (!o.isMesh || !o.visible) return; let vis = true; for (let q = o; q; q = q.parent) if (q.visible === false) vis = false; if (!vis) return;
        const b = new THREE.Box3().setFromObject(o); if (b.intersectsBox(tb) && b.max.y < 3 && (b.max.x - b.min.x) < 2) { let n = o.name; for (let q = o.parent; q && !n; q = q.parent) n = q.name; out.push([n || o.geometry.type, bx(o)]); } }); return out; })() }));
    console.error('REPORT ' + JSON.stringify({ seg: ID, leanImp: +leanImp.toFixed(3), L0: { vy: +L0.vy.toFixed(2), land: +(L0.tl * FPS).toFixed(2) }, L1: { vy: +L1.vy.toFixed(2), land: +(L1.tl * FPS).toFixed(2) },
      roll: { short: [T1, T1.clone().addScaledVector(u1, sP)].map((p) => +p.clone().setY(0).sub(PH0.c).dot(PH0.w).toFixed(3)), v: +v1.toFixed(3), d: +d1.toFixed(3), sP: +sP.toFixed(3), offF: +(tOff * FPS).toFixed(2), T1: T1.toArray().map((x) => +x.toFixed(3)), stopF: +((t33 + t1Stop) * FPS).toFixed(1) },
      phones: { PH0: { c: PH0.c.toArray().map((x) => +x.toFixed(3)), l: PH0.l.toArray().map((x) => +x.toFixed(3)), hl: PH0.hl, hw: PH0.hw, y: +PH0.y.toFixed(3) }, PH1y: +PH1.y.toFixed(3) }, rows }));
    setState(0);
  }
  return animBake(renderer, scene, camera, W, H, { focus: () => remote.position, aperture: 0.0008, exposure: DUSK_EXPOSURE.S17,
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.97 }, post: { grain: 0.05, vignette: 0.5 }, setState, subs, perFrame });
}
