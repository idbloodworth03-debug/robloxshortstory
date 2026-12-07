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
import * as THREE from 'three';
import { LAUND, SPOTS_L, brodyOnTable, sitOnSeat, aimLimbP4 } from '../../lib/ep04-set.js';
import { silGapP4 } from '../../lib/ep04-shots-apt.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, phoneScreen, phonesAtOutlet, TABLE_SPOTS, placeMiloChair, phoneOnTable, holdPhone, plantLegs, feetY, standAt,
  pixels, layoutL, screenBox, wordAt, V } from '../../lib/ep04-shots-laund.js';

export const CAMERA = { pos: [-7.0, 6.8, -16.0], target: [1.6, 3.2, -17.9], fov: 66, label: 'S11' };
// B15 (its own cut, on 'That's'): the same lens a little wider and pitched further down, so Brody's raised hands stay in
// frame and both phones on the table (the clue: his stays, plugged in) sit above the caption band
export const CAMERA_B15 = { pos: CAMERA.pos, target: [1.6, 2.65, -18.0], fov: 71 };
export const TAGS = {
  '': { beat: 'B10', t: wordAt('B10', 'Last') + 0.3 }, end: { beat: 'B10', t: wordAt('B10', 'here') + 0.2 },
  b14: { beat: 'B14', t: wordAt('B14', 'Brody') + 0.6 }, b15: { beat: 'B15', t: wordAt('B15', 'Thats') + 0.35 },
};

export default async function ({ W, H, params, renderer }) {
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
