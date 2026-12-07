// S11 (Part 4 "Never Dark", B10 from the cut on 'Last' 0:38.54, B14 0:55.66, B15 from the cut on 'That's' 1:05.81): the
// two-shot at the folding table's end, from the front (the room side), the lit open drums of the dryer wall behind them:
// Milo in a molded plastic chair, Brody 'cross-legged' on the table (a toy: his legs out in a wide V along the top). On the
// back wall behind them the outlet with both phones' cables and, small beside it, the plain gray breaker box: present,
// never featured (no light on it, never centred, never pointed at). One dryer (the top of the back stack) tumbles with its
// door shut; every other drum is open and lit. A local three.js storyboard mockup (not AI output, not a final frame).
// Light: 'laundromat' (the shadowless rig).
//   B10 'Last night, to our front door.' Brody holds his phone (still plugged in) up by his face in his RIGHT hand (the
//       wristband hand: S10-end lifts it with that hand, so it never swaps hands across the cut), delighted; Milo just looks
//       at him. On 'Forty more.' two hard thumb taps; on 'To here.' he points down at the table with his LEFT hand, the
//       phone still in his right.
//   B14 'The plan: one second of dark, Brody as bait.' Milo's slow head turn to Brody on 'Brody'; Brody, head down,
//       happily thumbs his phone and doesn't look up. Nothing in the room changes.
//   B15 'That's my nuggets!' Brody springs off the table, both arms up; his phone drops onto the table, still plugged in
//       (no light goes out of the door with him); Milo's head snaps to the door (toward the lens's side, frame right).
// Review fixes: the lens pitched about 3 degrees down (target y 3.7 -> 3.2) and panned 0.3 toward Milo, and Milo's chair
// moved 0.9 further from Brody (TABLE_SPOTS, shared with S13), so Brody's arm no longer overlaps Milo's face (the gap is
// 23-33 px at phone size). B15 has its own, wider lens pitched further down: both phones end above y 1050 (the caption
// band starts at 1150) with Brody's white cable running off toward the outlet across open table, and Brody stands a step
// further from Milo's chair, arms straight up, Milo's hands in to his thighs: a 22 px gap at phone size. The white blocks
// below Milo's lap are his socks (the bible: 'black joggers, white socks, no shoes'; a toy's seated legs point at the
// lens), so they stay.
// FRAMES (params.tag):
//   ''      S11.png       B10 'Last' + 0.3: Brody's phone up by his face (right hand, the wristband), grinning; Milo
//                         looking at him.
//   'end'   S11-end.png   B10 'here' + 0.2: Brody pointing down at the table with his left hand, the arm swung out from
//                         his side (the hand 49 px clear of his torso), the phone still in his right hand.
//   'b14'   S11-b14.png   B14 'Brody' + 0.6: Milo's head turned to Brody, working it out; Brody head down on his phone.
//   'b15'   S11-b15.png   B15 'Thats' + 0.35: Brody up off the table, arms high; the phone on the table, plugged in;
//                         Milo's head snapped toward the door.
// CAMERA below. params: cam / look / fov overrides, t, report.
// ANIMATION (Part 4 step 4, segments S11a, S11b, S11c): see 'step 4: the motion' at the bottom of this file. Without
// params.segment this module renders the approved stills unchanged (pixel-identical).
import * as THREE from 'three';
import { LAUND, SPOTS_L, brodyOnTable, sitOnSeat, aimLimbP4 } from '../../lib/ep04-set.js';
import { silGapP4 } from '../../lib/ep04-shots-apt.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, phoneScreen, phonesAtOutlet, TABLE_SPOTS, placeMiloChair, phoneOnTable, holdPhone, plantLegs, feetY, standAt,
  pixels, layoutL, screenBox, wordAt, V } from '../../lib/ep04-shots-laund.js';
import { routeCable } from '../../lib/ep04-shots-laund.js';
import { segOfG4, animBakeL, driveDryer, subsOf, F, seq, seqQ, hermite, pulse, overshootEase, breath, applyBreath, aimQ, sine, easeOut, clamp01, smooth, leanAtHips } from '../../lib/ep04-anim-g4.js';

export const CAMERA = { pos: [-7.0, 6.8, -16.0], target: [1.6, 3.2, -17.9], fov: 66, label: 'S11' };
// B15 (its own cut, on 'That's'): the same lens a little wider and pitched further down, so Brody's raised hands stay in
// frame and both phones on the table (the clue: his stays, plugged in) sit above the caption band
export const CAMERA_B15 = { pos: CAMERA.pos, target: [1.6, 2.65, -18.0], fov: 71 };
export const TAGS = {
  '': { beat: 'B10', t: wordAt('B10', 'Last') + 0.3 }, end: { beat: 'B10', t: wordAt('B10', 'here') + 0.2 },
  b14: { beat: 'B14', t: wordAt('B14', 'Brody') + 0.6 }, b15: { beat: 'B15', t: wordAt('B15', 'Thats') + 0.35 },
};

// The step-3 still (render.js; also the base every animated frame is built from: `hook` gets the built scene right
// after lt.finish(), before the report and the bake, and the moving shot takes it from there).
async function stillS11({ W, H, params, renderer }, hook = null) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S11: unknown tag ' + tag);
  const t = P(params, 't', T.t);
  const { s, scene, L4, lt } = laundBase(renderer, 'S11', T.beat, t);
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { dryer: s.dryer, phones: s.phones, clock: s.clock } };
  const phones = phonesAtOutlet(L4);
  phoneScreen(phones[1], 'lit');                       // Milo's, charging on the table
  const milo = makeMiloL(), brody = makeBrodyL(); scene.add(milo, brody);
  // Milo in his chair (the set's chair spot), sitting back, hands on his knees
  placeMiloChair(L4); const ch = TABLE_SPOTS.miloChair;
  sitOnSeat(milo, { x: ch.pos.x, z: ch.pos.z, yaw: ch.yaw, seatY: 2.0, lean: 0.06, spread: 0.06 });
  const mr = milo.userData.rig; mr.armL.rotation.set(-0.75, 0, 0.05); mr.armR.rotation.set(-0.75, 0, -0.05);
  const br = brody.userData.rig;
  const pts = {};
  const CAM = T.beat === 'B15' ? CAMERA_B15 : CAMERA;
  const CAMPOS = v3(P(params, 'cam', CAM.pos)), toLens = (k) => (eye) => eye.clone().lerp(CAMPOS, k);   // the screen turned part-way to the lens
  if (T.beat === 'B15') {
    // off the table on the dryer side (behind Milo's chair), on his feet, arms straight up; the phone dropped on the table top
    // where he sat (face up, lit, the cable still running back to the outlet)
    standAt(brody, v3(P(params, 'brodyAt', [3.2, 0, -20.2])), P(params, 'brodyYaw', -0.3));   // turned toward the door (frame right)
    const up = P(params, 'armsUp', 3.14); br.armR.rotation.set(0, 0, -up); br.armL.rotation.set(0, 0, up); br.head.rotation.set(-0.2, 0, 0);
    br.legL.rotation.set(-0.12, 0, 0.06); br.legR.rotation.set(0.1, 0, -0.06);
    rep.brodyFeet = plantLegs(brody, [br.legR, br.legL]);
    // (where he sat, its port to the outlet: the white cable runs from it across the top toward the outlet, in the open)
    phoneOnTable(L4, 0, { x: P(params, 'px', 0.9), z: P(params, 'pz', -19.5), yaw: P(params, 'pyaw', 3.0) }); phoneScreen(phones[0], 'notify');
    // Milo's head snapped round to the door (the front, +z): over his right shoulder toward the lens's side
    mr.head.rotation.set(-0.05, P(params, 'miloHead', 1.0), 0);
    // his hands in to his thighs (startled), clear of Brody behind him (C2: a gap of at least 20 px at phone size)
    const ma = P(params, 'miloArms', [-0.3, 0, -0.12]); mr.armR.rotation.set(...ma); mr.armL.rotation.set(ma[0], -ma[1], -ma[2]);
  } else {
    brodyOnTable(brody, TABLE_SPOTS.brody);
    phoneScreen(phones[0], 'notify');
    if (tag === '') {           // phone up at face height in his RIGHT hand (the wristband hand: S10-end lifted it with
      // that hand, so it doesn't swap hands across the cut), screen to his eyes, his grin to the lens; the cable runs back
      // to the outlet on that side
      holdPhone(brody, L4, 0, { both: false, side: 'R', out: P(params, 'pout', 1.15), down: P(params, 'pdown', 0.05), across: P(params, 'pacross', -0.8), grip: 0.72, look: toLens(P(params, 'pface', 0.5)) });
      aimLimbP4(br.armL, brody.localToWorld(V(...P(params, 'restL', [1.0, 2.6, 1.3]))));   // the free hand down on his left thigh
      br.head.rotation.set(-0.05, P(params, 'bhead', 0.22), 0);
    } else if (tag === 'end') { // the phone still in his right hand at his chest; the LEFT arm points down at the table top,
      // its forearm swung up and out from his side so the point reads clear of his body (aimed between his legs, at the
      // phones' end of the table)
      holdPhone(brody, L4, 0, { both: false, side: 'R', out: 1.3, down: 1.2, across: -0.55, grip: 0.5, look: toLens(P(params, 'pface', 0.45)) });
      aimLimbP4(br.armL, brody.localToWorld(V(...P(params, 'point', [1.6, 0, 1.8]))).setY(LAUND.table.topY + P(params, 'pointY', 0.15)));
      br.head.rotation.set(0.25, 0, 0);
    } else {                    // B14: head down over the phone in his lap, both thumbs on it
      holdPhone(brody, L4, 0, { both: true, out: 1.05, down: 1.9, look: toLens(P(params, 'pface', 0.4)) });
      br.head.rotation.set(0.55, 0, 0);
    }
    // Milo looks at Brody (B10) or has turned his head to him (B14: slower, eyes narrowed in thought: a slight tilt)
    const look = br.head.getWorldPosition(V());
    const mh = mr.head.getWorldPosition(V()), d = look.clone().sub(mh);
    const yawTo = Math.atan2(d.x, d.z) - milo.rotation.y;
    mr.head.rotation.set(T.beat === 'B14' ? 0.08 : 0.02, P(params, 'miloHead', yawTo), T.beat === 'B14' ? -0.12 : 0);
    if (T.beat === 'B14') aimLimbP4(mr.armL, milo.localToWorld(V(...P(params, 'chin', [0.5, 4.0, 1.9]))));   // his far hand up toward his chin: thinking
  }
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  pts.brodyFace = br.head.localToWorld(V(0, 0, 0.62)); pts.miloFace = mr.head.localToWorld(V(0, 0, 0.62));
  pts.brodyWrist = br.armR.localToWorld(V(0, -1.6, 0)); pts.phone0 = phones[0].getWorldPosition(V());
  pts.breaker = LAUND.breaker.clone(); pts.outlet = LAUND.outlet.clone();
  pts.runDryer = L4.userData.running ? L4.userData.running.group.getWorldPosition(V()) : null;
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', CAM.fov), W / H, 0.05, 160); c.position.copy(CAMPOS); c.lookAt(v3(P(params, 'look', CAM.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  if (hook) return hook({ scene, camera, L4, lt, s, milo, brody, phones, CAM, CAMPOS, toLens, T, tag });
  if (params.report) {
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, ['brodyFace', 'miloFace', 'phone0']);
    rep.brodyBox = screenBox(camera, [brody], W, H); rep.miloBox = screenBox(camera, [milo], W, H);
    rep.phoneBox = phones.map((ph) => screenBox(camera, [ph], W, H)); rep.cableBox = (L4.userData.cables || []).map((c) => screenBox(camera, [c], W, H));
    rep.silgap = silGapP4(camera, milo, [brody], { W, H }); rep.faceGap = silGapP4(camera, mr.head, [brody], { W, H });
    if (tag === 'end') { const nm = (o, n) => { o.name = n; return o; };
      const handL = br.armL.children[br.armL.children.length - 1];   // the hand block (limb(): the segments, then the hand)
      rep.pointClear = silGapP4(camera, handL, [nm(br.torso, 'torso'), nm(br.legL, 'legL'), nm(br.legR, 'legR'), nm(br.head, 'head')], { W, H }); }
    rep.miloFeet = feetY(milo); rep.brodySeat = +new THREE.Box3().setFromObject(br.body).min.y.toFixed(3);
    rep.world = { brodyFace: r2(pts.brodyFace), miloFace: r2(pts.miloFace), phone0: r2(pts.phone0) };
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.brodyFace.clone().lerp(pts.miloFace, 0.5), ap: P(params, 'ap', 0.0004), vig: P(params, 'vig', 0.12) });
}

// ================================================================================================ step 4: the motion
// (segments S11a, S11b, S11c; render_timeline.py passes params.segment. Without it this module renders the stills above.)
// Local frames f (30 fps) from each segment's first frame; the events are edit/timeline.json's.
// S11a (118 f, B10 from the cut on 'Last'): f0-f9 Brody's phone finishes the lift S10 began (his RIGHT, wristband hand)
//   and settles by his grin (S11.png at f9); a small happy head waggle under Milo's 'Last night, to our front door.';
//   f48-f56 his eyes drop to the phone; two hard thumb taps (a toy has no thumb: the phone jolts down in his right hand,
//   1 frame down, 3 back) on 'Forty' (f58) and 'more.' (f65), the phone in view the whole time; f68-f76 he looks back
//   up; f70-f84 the phone comes down to his chest (S11-end's hold) while his LEFT hand lifts a little in front of his
//   chest (f72-f84, on 'To': never out toward Milo's face); f84-f99 it drops to point at the table top: apex on 'here'
//   (f93, a 7 % overshoot), settling to the S11-end pose at f99, held to the cut (the chime f104: nothing new). Milo
//   watches him the whole time (his head follows Brody's head), breathing. The phone never leaves the right hand.
// S11b (96 f, B14): Milo, a hand at his chin, eyes up (on the panels, as in S14a), turns his head slowly to Brody:
//   f38-f74 (1.2 s, sine), passing the middle on 'Brody', the S11-b14 pose at f74, a 2-degree overshoot settling by
//   f88. Brody, head down, thumbs his phone in both hands (small taps, a happy sway); he never looks up.
// S11c (31 f, B15 from the cut on 'That's'): CUT ON THE ACTION (see S11C): at f0 Brody is already in the air off the
//   table's far edge (the take-off is in the cut), at the top of his spring, legs swinging down, arms going up, turning
//   to the door; he drops on a ballistic arc and touches down at f10 (the torso sinks 0.07 and is back at f11): the
//   S11-b15 pose at f11; one cheer pump on 'nuggets' (f15-f21) and a lean toward the door from the hips into the cut
//   (f22-f30, the soles planted). The phone, let go at the take-off, falls onto the table where he sat (lands f6, a small
//   rock, flat by f9), still plugged in, its cable re-routed every frame. Milo: f3-f7 his head snaps toward the door (the
//   lens side, a 6 % overshoot settled by f10) and his hands drop from his chin and knee to his thighs (startled, f3-f10).
// The running dryer turns from EPISODE time in every frame and sub-frame (lib/ep04-anim-g4.js driveDryer).
const SEAT_MILO = () => { const ch = TABLE_SPOTS.miloChair; return { x: ch.pos.x, z: ch.pos.z, yaw: ch.yaw, seatY: 2.0, lean: 0.06, spread: 0.06 }; };
// reset what the pose helpers do not set themselves (the body's twist and roll, the legs' pivot positions)
function resetRig(fig) {
  const r = fig.userData.rig;
  r.body.rotation.y = 0; r.body.rotation.z = 0;
  r.legL.position.set(0.5, 2, 0); r.legR.position.set(-0.5, 2, 0);
}
function seatMilo(milo) { resetRig(milo); sitOnSeat(milo, SEAT_MILO()); }
function seatBrody(brody) { resetRig(brody); brodyOnTable(brody, TABLE_SPOTS.brody); }
// Milo's head yaw (relative to his body) that looks at Brody's head (the stills' rule)
function yawToBrody(milo, brody) {
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  const look = brody.userData.rig.head.getWorldPosition(V()), mh = milo.userData.rig.head.getWorldPosition(V()), d = look.sub(mh);
  return Math.atan2(d.x, d.z) - milo.rotation.y;
}
const lerpA = (a, b, e) => a.map((x, i) => x + (b[i] - x) * e);
const faceOf = (fig) => fig.userData.rig.head.localToWorld(V(0, 0, 0.62));

// ------------------------------------------------------------------------------------------------ S11a
export const S11A = {
  // the phone in his right hand: holdPhone's [out, down, across, grip, pface]
  P_IN: [1.02, 0.62, -0.92, 0.72, 0.5],   // f0: still rising (the lift S10-end began)
  P_S11: [1.15, 0.05, -0.8, 0.72, 0.5],   // S11.png
  P_END: [1.3, 1.2, -0.55, 0.5, 0.45],    // S11-end.png
  // the head: on Milo / the lens (S11.png), a glance at the phone for the taps, back up on 'To', down to the spot
  H_S11: [-0.05, 0.22, 0], H_PH: [0.16, -0.12, 0], H_TO: [0.0, 0.18, 0], H_END: [0.25, 0, 0],
  // the left arm (points in Brody's own frame): resting in front of him; the small lift before the point (in front of
  // his chest, never out toward Milo's face); the point, down onto the table top
  REST_L: [1.0, 2.6, 1.3], COCK_L: [0.9, 3.5, 1.7], POINT_L: [1.6, 0, 1.8],
  taps: [58, 65],   // 'Forty', 'more.': two hard thumb taps (the phone jolts down in his hand; it stays in view)
};
function playS11a(seg, { L4, milo, brody, phones, toLens }) {
  const br = brody.userData.rig, mr = milo.userData.rig, A = S11A;
  const qL = new THREE.Quaternion();
  const PH = [[0, A.P_IN], [9, A.P_S11, 'o'], [70, A.P_S11], [84, A.P_END], [117, A.P_END]];
  const HD = [[0, A.H_S11], [48, A.H_S11], [56, A.H_PH], [68, A.H_PH], [76, A.H_TO], [90, A.H_END]];
  const rest = () => aimQ(br.armL, brody.localToWorld(V(...A.REST_L)));
  const cock = () => aimQ(br.armL, brody.localToWorld(V(...A.COCK_L)));
  const point = () => aimQ(br.armL, brody.localToWorld(V(...A.POINT_L)).setY(LAUND.table.topY + 0.15));
  // rest; the lift (f72-f84, 'To'); the point down (apex f93 with a 7 % overshoot, settled on S11-end at f99)
  const LEFT = [[0, rest], [72, rest], [84, cock], [99, point, overshootEase(0.07, 9 / 15)], [117, point]];
  // a small happy waggle of the head under Milo's line (head roll), zero outside f15-f36
  const waggle = (f) => 0.06 * Math.sin(Math.PI * clamp01((f - 15) / 21)) * Math.sin(2 * Math.PI * clamp01((f - 15) / 21) * 1.5);
  const setState = (t) => {
    const f = t * 30;
    driveDryer(L4, seg.ep(t));
    // Brody
    seatBrody(brody);
    const h = seq(HD, f); br.head.rotation.set(h[0], h[1], h[2] + waggle(f));
    applyBreath(brody, breath(t, { rate: 1.5, anchor: F(9), amt: 0.7 }));
    const p = seq(PH, f), tap = pulse(f, A.taps[0], { up: 1, down: 3 }) + pulse(f, A.taps[1], { up: 1, down: 3 });
    holdPhone(brody, L4, 0, { both: false, side: 'R', out: p[0] - 0.03 * tap, down: p[1] + 0.13 * tap, across: p[2], grip: p[3], look: toLens(p[4]) });
    br.armL.quaternion.copy(seqQ(LEFT, f, qL)); brody.updateMatrixWorld(true);
    // Milo: in his chair, hands on his knees, his head on Brody's
    seatMilo(milo);
    mr.armL.rotation.set(-0.75, 0, 0.05); mr.armR.rotation.set(-0.75, 0, -0.05);
    mr.head.rotation.set(0.02, yawToBrody(milo, brody), 0);
    applyBreath(milo, breath(t, { rate: 3.0, anchor: F(9), amt: 1.0 }));
    milo.updateMatrixWorld(true);
  };
  const focus = () => faceOf(brody).lerp(faceOf(milo), 0.5);
  return { setState, focus, subs: subsOf([[0, 10, 3], [56, 69, 4], [84, 98, 5]], 2) };
}

// ------------------------------------------------------------------------------------------------ S11b
export const S11B = { H0: [-0.24, 0.04, -0.05], turn: [38, 74], taps: [5, 10, 14, 19, 27, 31, 36, 46, 50, 55, 61, 82, 86, 91] };
function playS11b(seg, { L4, milo, brody, phones, toLens }) {
  const br = brody.userData.rig, mr = milo.userData.rig, B = S11B;
  const [f0, f1] = B.turn;
  // the head turn: 0 -> 1 (sine-like, still moving a little at f74 = S11-b14) -> 1.03 overshoot (f80) -> 1 (f88)
  const TURN = [[f0, 0, 0], [f1, 1, 0.006], [f1 + 6, 1.03, 0], [f1 + 14, 1, 0]];
  const setState = (t) => {
    const f = t * 30;
    driveDryer(L4, seg.ep(t));
    // Brody: head down over the phone in both hands, thumbing (small taps, alternating thumbs), a happy sway
    seatBrody(brody);
    let tap = 0, side = 0; B.taps.forEach((a, i) => { const k = pulse(f, a, { up: 1, down: 3 }); tap += k; side += (i % 2 ? 1 : -1) * k; });
    const sw = Math.sin(2 * Math.PI * (t - F(74)) / 2.4);
    br.head.rotation.set(0.55 + 0.02 * tap, 0, 0.03 * sw);   // the sway is in his head only (a body roll would tip his seated legs into the table)
    applyBreath(brody, breath(t, { rate: 1.6, anchor: F(74), amt: 0.6 }));
    holdPhone(brody, L4, 0, { both: true, out: 1.05, down: 1.9 + 0.035 * tap, across: 0.03 * side, look: toLens(0.4) });
    // Milo: a hand at his chin, eyes up, then the slow turn to Brody
    seatMilo(milo);
    mr.armR.rotation.set(-0.75, 0, -0.05); mr.armL.rotation.set(-0.75, 0, 0.05);
    const e = hermite(TURN, f), H1 = [0.08, yawToBrody(milo, brody), -0.12];
    const hh = lerpA(B.H0, H1, e); mr.head.rotation.set(hh[0], hh[1], hh[2]);
    applyBreath(milo, breath(t, { rate: 3.2, anchor: F(74), amt: 1.0 }));
    aimLimbP4(mr.armL, milo.localToWorld(V(0.5, 4.0, 1.9)));
    milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  };
  const focus = () => faceOf(brody).lerp(faceOf(milo), 0.5);
  return { setState, focus, subs: subsOf([[f0, f1 + 14, 3]], 2) };
}

// ------------------------------------------------------------------------------------------------ S11c
// the pose a figure's rig holds now (root, body, legs, arms, head), to set back exactly
function capture(fig) {
  const r = fig.userData.rig; fig.updateMatrixWorld(true);
  const c = (o) => ({ p: o.position.clone(), q: o.quaternion.clone() });
  return { root: c(fig), body: c(r.body), legL: c(r.legL), legR: c(r.legR), armL: c(r.armL), armR: c(r.armR), head: c(r.head) };
}
function applyCap(fig, C) {
  const r = fig.userData.rig;
  for (const [o, k] of [[fig, 'root'], [r.body, 'body'], [r.legL, 'legL'], [r.legR, 'legR'], [r.armL, 'armL'], [r.armR, 'armR'], [r.head, 'head']]) { o.position.copy(C[k].p); o.quaternion.copy(C[k].q); }
  fig.updateMatrixWorld(true);
}
function blendCap(fig, A, B, w) {   // w: a number or { root, body, legs, arms, head } weights
  const r = fig.userData.rig, W = typeof w === 'number' ? { root: w, body: w, legs: w, arms: w, head: w } : w;
  const one = (o, k, e) => { o.position.lerpVectors(A[k].p, B[k].p, e); o.quaternion.slerpQuaternions(A[k].q, B[k].q, e); };
  one(fig, 'root', W.root); one(r.body, 'body', W.body); one(r.legL, 'legL', W.legs); one(r.legR, 'legR', W.legs);
  one(r.armL, 'armL', W.arms); one(r.armR, 'armR', W.arms); one(r.head, 'head', W.head);
  fig.updateMatrixWorld(true);
}
export const S11C = {
  // CUT ON THE ACTION: on 'That's' he is already up off the table (the spring's take-off falls in the cut, from S08b's
  // empty strip): his hips just short of the top of the spring, past the table's far edge, the legs swinging down past
  // it, the arms going up, his phone dropping onto the table where he sat. The take-off itself cannot be shown here: the
  // approved S11-b15 puts the phone exactly where he sits, and his level legs cover that spot (and the far edge) until
  // his hips are 2.2 units back, so any on-screen take-off puts the phone or his legs through each other or the table.
  // From f0 he flies on a plain ballistic arc (constant horizontal speed, g ~ the real 34 units/s^2) to touch down at f10.
  // x0: how far along the seat->stand hip line at f0; dz0: off that line, away from Milo (back to 0 at the landing)
  air: { x0: 0.85, dz0: -0.8, apexF: 1, apexY: 3.7, land: 10, g: null },
  legs0: 0.8, legsF: 6, spreadF: 3, head0: 0.35, yaw0: 0.1, yawF: 9,
  // the arms: at f0 flung up and out at his sides (never across his face), swinging on up to S11-b15's by f9
  armsSideL: [-0.9, 2.4], armsSideR: [-0.5, 2.7], armsF: 9,   // his left (Milo's side) clear of Milo; his right in frame
  still: 11,
  phone: { p0: [0.78, 3.7, -19.38], v0: -2.6, land: 6, tilt0: 0.5 },   // in the air at f0 (let go at the take-off), lands f6, rocks to f8
  miloH0: [-0.14, 0.05, -0.05],    // f0: Milo thinking (eyes up, a hand at his chin), as in S11b / S14
  snap: [3, 7], pump: [15, 21], lean: [22, 30], leanA: 0.02,   // a small lean (more brings his raised arm within 20 px of Milo at phone size)
};
function playS11c(seg, { L4, milo, brody, phones, toLens }) {
  const br = brody.userData.rig, mr = milo.userData.rig, C = S11C, ph = phones[0];
  // the approved end pose (S11-b15), as the still built it
  const END = capture(brody), MEND = capture(milo);
  const phEnd = { p: ph.position.clone(), q: ph.quaternion.clone() };
  // the seated pose he sprang from (B14's sit, the phone in both hands): the source of the in-air limb angles
  seatBrody(brody); br.head.rotation.set(-0.12, 0.62, 0); holdPhone(brody, L4, 0, { both: true, out: 1.05, down: 1.9, look: toLens(0.4) });
  const SEAT = capture(brody); const phSeatQ = ph.quaternion.clone();
  const hipsOf = () => { brody.updateMatrixWorld(true); return br.legL.getWorldPosition(V()).add(br.legR.getWorldPosition(V())).multiplyScalar(0.5); };
  applyCap(brody, SEAT); const hipSeat = hipsOf();
  applyCap(brody, END); const hipEnd = hipsOf();
  // Milo's start: thinking, his left hand at his chin, the right on his knee
  seatMilo(milo); mr.armR.rotation.set(-0.75, 0, -0.05); mr.armL.rotation.set(-0.75, 0, 0.05); mr.head.rotation.set(...C.miloH0);
  aimLimbP4(mr.armL, milo.localToWorld(V(0.5, 4.0, 1.9))); const M0 = capture(milo);
  const hipNow = V(), shift = V(), q = new THREE.Quaternion(), ZAX = V(0, 0, 1);
  const LEG_FWD = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.1, 0, 0));   // a leg straight out in front
  const armsAt = (f) => { const e = easeOut(f / C.armsF);
    const SIDE_L = q.setFromEuler(new THREE.Euler(C.armsSideL[0], 0, C.armsSideL[1])).clone(), SIDE_R = q.setFromEuler(new THREE.Euler(C.armsSideR[0], 0, -C.armsSideR[1])).clone();
    br.armL.quaternion.slerpQuaternions(SIDE_L, END.armL.q, e); br.armR.quaternion.slerpQuaternions(SIDE_R, END.armR.q, e); };
  const air = (f) => {   // the hip centre on its arc (world)
    const A = C.air, x0 = hipSeat.clone().lerp(hipEnd, A.x0);
    const g = A.g ?? 2 * (A.apexY - hipEnd.y) / ((A.land - A.apexF) / 30) ** 2;
    const u = clamp01(f / A.land), dt = (f - A.apexF) / 30;
    hipNow.lerpVectors(x0, hipEnd, u); hipNow.z += (A.dz0 || 0) * (1 - u);
    hipNow.y = f >= A.land ? hipEnd.y : A.apexY - 0.5 * g * dt * dt;
    return g;
  };
  const setState = (t) => {
    const f = t * 30;
    driveDryer(L4, seg.ep(t));
    // ---- Brody
    if (f < C.air.land) {                      // in the air
      const w = (a0, fEnd, ease = smooth) => a0 + (1 - a0) * ease(f / fEnd);
      const legs = w(C.legs0, C.legsF), head = w(C.head0, C.still, sine), yaw = w(C.yaw0, C.yawF);
      blendCap(brody, SEAT, END, { root: 0, body: 1, legs, arms: 1, head }); armsAt(f);
      // the legs: from straight out in front (his sit without its V) down to the stance; the V of the sit closes
      // (a sideways splay of what is left of it, never a splay of a hanging leg toward the table or Milo)
      const splay = 0.42 * (1 - legs) * (1 - smooth(f / C.spreadF));
      for (const [lg, k, sg] of [[br.legL, 'legL', 1], [br.legR, 'legR', -1]]) {
        lg.quaternion.slerpQuaternions(LEG_FWD, END[k].q, legs).multiply(q.setFromAxisAngle(ZAX, sg * splay));
      }
      brody.position.copy(END.root.p); brody.quaternion.slerpQuaternions(SEAT.root.q, END.root.q, yaw);
      air(f); shift.copy(hipNow).sub(hipsOf()); brody.position.add(shift);
      brody.updateMatrixWorld(true);
    } else {                                   // landed: the S11-b15 pose; the cheer pump; the lean to the door
      applyCap(brody, END);
      // the touch-down: the torso sinks 0.07 into the hips at f10 and is back at f11 (the soles stay planted)
      const sink = f < C.still ? 0.07 * (1 - (f - C.air.land) / (C.still - C.air.land)) : 0;
      // (the arms reached S11-b15's at f9: armsF)
      // one cheer pump on 'nuggets' (both arms dip 0.32 rad and come back up)
      const pump = 0.32 * Math.sin(Math.PI * clamp01((f - C.pump[0]) / (C.pump[1] - C.pump[0])));
      br.armL.rotation.z -= pump; br.armR.rotation.z += pump;
      // into the cut: leaning toward the door from the hips (the soles stay put), his head turning to it: the start of the run
      const go = sine((f - C.lean[0]) / (C.lean[1] - C.lean[0]));
      leanAtHips(brody, C.leanA * go); br.head.rotation.y += 0.25 * go; br.head.rotation.x += 0.06 * go;
      applyBreath(brody, { dy: -sink + breath(t, { rate: 0.9, anchor: F(C.still), amt: 1.1 }).dy, nod: 0, sway: 0 });
      brody.updateMatrixWorld(true);
    }
    // ---- the phone: let go at the take-off, it drops onto the table where he sat (lands f6), rocks once, lies still
    { const P = C.phone, p0 = V(...P.p0), fl = Math.min(f, P.land) / 30, T = P.land / 30;
      // y: from p0.y with the downward speed v0 under the same g, solved to touch the table at P.land
      const gP = 2 * (phEnd.p.y - p0.y - P.v0 * T) / (-T * T);
      ph.position.lerpVectors(p0, phEnd.p, Math.min(1, f / P.land));
      ph.position.y = f >= P.land ? phEnd.p.y : p0.y + P.v0 * fl - 0.5 * gP * fl * fl;
      q.slerpQuaternions(phSeatQ, phEnd.q, 1 - P.tilt0); ph.quaternion.slerpQuaternions(q, phEnd.q, smooth(f / P.land));
      if (f > P.land) { const k = (f - P.land) / 2.5, rock = k < 1 ? 0.07 * Math.sin(Math.PI * k) : 0; ph.position.y = phEnd.p.y + 0.5 * rock; ph.rotateX(rock); }
    }
    ph.updateMatrixWorld(true);
    routeCable(L4, 0, V(0, -0.47, 0).applyMatrix4(ph.matrixWorld));
    // ---- Milo: thinking, then the snap to the door (f3-f7, a 6 % overshoot settled by f10), hands to his thighs
    const sn = (f - C.snap[0]) / (C.snap[1] - C.snap[0]);
    const eH = f <= C.snap[0] ? 0 : f < C.snap[1] ? 1.06 * sine(sn) : 1 + 0.06 * (1 - sine((f - C.snap[1]) / 3));
    const eA = sine((f - C.snap[0]) / 7);   // his hands drop over 7 frames (f3-f10)
    applyCap(milo, M0);
    mr.armL.quaternion.slerpQuaternions(M0.armL.q, MEND.armL.q, eA); mr.armR.quaternion.slerpQuaternions(M0.armR.q, MEND.armR.q, eA);
    const h0 = new THREE.Euler().setFromQuaternion(M0.head.q), h1 = new THREE.Euler().setFromQuaternion(MEND.head.q);
    mr.head.rotation.set(h0.x + (h1.x - h0.x) * eH, h0.y + (h1.y - h0.y) * eH, h0.z + (h1.z - h0.z) * eH);
    applyBreath(milo, breath(t, { rate: 1.3, anchor: F(C.still), amt: 0.8 + 0.4 * smooth((f - C.snap[0]) / 5) }));   // quickening after the snap
    milo.updateMatrixWorld(true);
  };
  const focus = () => faceOf(brody).lerp(faceOf(milo), 0.5);
  return { setState, focus, subs: subsOf([[0, 11, 6], [12, 30, 3]], 3), air };
}

export default async function (args) {
  const seg = segOfG4(args.params, 'S11');
  if (!seg.anim) return stillS11(args);
  const { W, H, renderer } = args;
  return stillS11({ ...args, params: { ...args.params, tag: seg.tag } }, (b) => {
    const play = seg.id === 'S11a' ? playS11a : seg.id === 'S11b' ? playS11b : playS11c;
    const { setState, focus, subs } = play(seg, b);
    const job = animBakeL(renderer, b.scene, b.camera, W, H, { focus, ap: 0.0004, vig: 0.12, setState, subs });
    job.g4 = { seg, setState, ...b };   // for the node probes (gaps, contacts)
    return job;
  });
}
