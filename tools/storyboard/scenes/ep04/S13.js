// S13 (Part 4 "Never Dark", B12 'Nothing comes.' / 'In here, there is no dark.' 0:46.98): the high wide from the back
// top corner of the laundromat (washer side), through the wild back wall: the white floor, the open lit drums along both
// walls, the folding table, Milo standing in the middle of the floor watching the door, Brody on the table at its outlet
// end thumbing the phone in his right (wristband) hand, grinning, oblivious (turned so his face reads three-quarter from
// here), both white cables running taut along the table top and over its end toward the outlet (cut there: the wild wall
// takes the outlet and the plugs with it), the glass door and the black street at frame top. The 1.0 s lead is the wait:
// nothing happens anywhere. A slow push-in. A local three.js storyboard mockup (not AI output, not a final frame). Light:
// 'laundromat' (the shadowless rig).
// FRAMES (params.tag):
//   ''     S13.png      B12 t 0.2: the wide at the start of the push.
//   'end'  S13-end.png  B12 t 4.0: the end of the slow push-in (Milo turned a little further on the spot).
// CAMERA below (start) and CAMERA.end (the push-in's last frame). params: cam / look / fov overrides, k (push 0..1), t, report.
// ANIMATION (Part 4 step 4, segment S13): see 'step 4: the motion' at the bottom of this file. Without params.segment
// this module renders the approved stills unchanged (pixel-identical).
import * as THREE from 'three';
import { LAUND, brodyOnTable } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, phoneScreen, phonesAtOutlet, TABLE_SPOTS, placeMiloChair, holdPhone, plantLegs,
  feetY, standAt, pixels, layoutL, screenBox, V } from '../../lib/ep04-shots-laund.js';
import { segOfG4, animBakeL, driveDryer, subsOf, F, sine, smooth, clamp01, pulse, breath, applyBreath, soleAt, aimLegTo } from '../../lib/ep04-anim-g4.js';

export const CAMERA = { pos: [-3.0, 11.5, -31.0], target: [2.2, 0.0, -6.0], fov: 50, label: 'S13',
  end: { pos: [-2.75, 11.15, -29.0], target: [2.1, 0.0, -6.0], fov: 47 } };
export const TAGS = { '': { beat: 'B12', t: 0.2, k: 0 }, end: { beat: 'B12', t: 4.0, k: 1 } };
// Milo mid-floor, 2.4 units further from the door than at first ((0.9, -5.4) read as 'at the door' from this lens), and
// off the line of the table so its far end doesn't cut across his legs
export const MILO_MIDDLE = V(2.4, 0, -7.4);
// Brody on the table at the same spot as in S11, turned 86 degrees from his S11 facing (in S11's facing he shows this lens
// only his back), so his face is about 33 degrees off the lens: the grin reads three-quarter from the high corner. (Turned
// 120-150 degrees, as the look review suggested, his legs point into the lens and his slides fill the foreground.)
export const BRODY_TURN_S13 = -1.5;
// The wild back wall takes the outlet with it, so each white cable is cut at the table's end edge: its run up the wall and
// the plug go with the wall, and the cable lies taut along the table top and over its end, toward the outlet out of frame
// (no plug floating in the air past the table).
function cableToTableEnd(L4, i) {
  const cb = L4.userData.cables[i]; if (!cb || !cb.geometry.parameters || !cb.geometry.parameters.path) return;
  const zEdge = LAUND.table.z1, top = LAUND.table.topY + 0.035;
  const pts = cb.geometry.parameters.path.points.filter((q) => q.z > zEdge + 0.2);
  if (!pts.length) return;
  pts.unshift(V(pts[0].x, top - 0.07, zEdge - 0.03), V(pts[0].x, top, zEdge + 0.08));   // a short lip down over the edge
  for (const c of cb.children) c.visible = false;                                          // the plug head
  cb.geometry.dispose(); cb.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.035, 6, false);
}

// The step-3 still (render.js; also the base every animated frame is built from: `hook` gets the built scene right
// after lt.finish(), before the report and the bake).
async function stillS13({ W, H, params, renderer }, hook = null) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S13: unknown tag ' + tag);
  const t = P(params, 't', T.t), k = P(params, 'k', T.k);
  const { s, scene, L4, lt } = laundBase(renderer, 'S13', T.beat, t, { wild: true });
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { dryer: s.dryer, aptWindow: s.aptWindow, door: +(s.laundromatDoorOpen || 0).toFixed(3) } };
  const phones = phonesAtOutlet(L4); phoneScreen(phones[1], 'lit'); phoneScreen(phones[0], 'notify');
  placeMiloChair(L4);
  const milo = makeMiloL(), brody = makeBrodyL(); scene.add(milo, brody);
  // Milo in the middle of the floor, facing the door, turning slowly on the spot (start: a quarter left; end: square on)
  standAt(milo, v3(P(params, 'milo', MILO_MIDDLE.toArray())), P(params, 'miloYaw', 0.35 - 0.3 * k));
  const mr = milo.userData.rig; mr.head.rotation.set(-0.05, 0.25 - 0.2 * k, 0); mr.armL.rotation.set(0.02, 0, 0.04); mr.armR.rotation.set(0.02, 0, -0.04);
  plantLegs(milo, [mr.legR, mr.legL]);
  // Brody on the table at its outlet end, turned to this lens, head tipped down over the phone in his RIGHT hand (the
  // wristband hand; still plugged in), his grin readable three-quarter from the corner
  const bs = TABLE_SPOTS.brody; brodyOnTable(brody, { x: bs.x, z: bs.z, yaw: bs.yaw + P(params, 'bturn', BRODY_TURN_S13) });
  const brr = brody.userData.rig;
  const lensNow = v3(P(params, 'cam', CAMERA.pos.map((x, i) => x + (CAMERA.end.pos[i] - x) * k)));   // the screen turned half-way to the lens
  holdPhone(brody, L4, 0, { both: false, side: 'R', out: P(params, 'pout', 1.25), down: P(params, 'pdown', 1.2), across: P(params, 'pacross', -0.35), grip: 0.45,
    look: (eye) => eye.clone().lerp(lensNow, P(params, 'pface', 0.45)) });
  brr.armL.rotation.set(-0.45, 0, -0.05);                                    // the free hand down on his thigh
  brr.head.rotation.set(P(params, 'bhead', 0.22), P(params, 'bheadYaw', -0.1), 0);
  for (const i of [0, 1]) cableToTableEnd(L4, i);
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  const lerp = (a, b) => a.map((x, i) => x + (b[i] - x) * k);
  const C0 = { pos: lerp(CAMERA.pos, CAMERA.end.pos), target: lerp(CAMERA.target, CAMERA.end.target), fov: CAMERA.fov + (CAMERA.end.fov - CAMERA.fov) * k };
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', C0.fov), W / H, 0.05, 200); c.position.copy(v3(P(params, 'cam', C0.pos))); c.lookAt(v3(P(params, 'look', C0.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  if (hook) return hook({ scene, camera, L4, lt, s, milo, brody, phones, k });
  const pts = { miloHead: mr.head.getWorldPosition(V()), brodyHead: brody.userData.rig.head.getWorldPosition(V()), brodyFace: brody.userData.rig.head.localToWorld(V(0, 0, 0.62)),
    doorTop: V(0, LAUND.door.top, 0), doorBot: V(0, 0, 0), edge: V(0, 0, LAUND.sidewalk.edge), runDryer: L4.userData.running.group.getWorldPosition(V()) };
  if (params.report) {
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, ['miloHead', 'brodyHead', 'doorBot']);
    rep.miloBox = screenBox(camera, [milo], W, H); rep.brodyBox = screenBox(camera, [brody], W, H);
    { const fwd = V(0, 0, 1).transformDirection(brody.userData.rig.head.matrixWorld), toCam = camera.position.clone().sub(pts.brodyFace).normalize();
      rep.brodyFaceToLens = +(Math.acos(Math.min(1, fwd.dot(toCam))) * 180 / Math.PI).toFixed(1); }   // 0 = full face, 90 = profile
    rep.phoneBox = L4.userData.phones.map((ph) => screenBox(camera, [ph], W, H)); rep.cableBox = L4.userData.cables.map((c) => screenBox(camera, [c], W, H));
    rep.miloFeet = feetY(milo); rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.miloHead, ap: P(params, 'ap', 0.0002), vig: P(params, 'vig', 0.12) });
}

// ================================================================================================ step 4: the motion
// (segment S13; render_timeline.py passes params.segment. Without it this module renders the stills above.)
// S13 (126 f, B12): the high wide; the slow push-in runs over the whole shot (CAMERA -> CAMERA.end, a sine ease over
// f0-f125, exactly CAMERA at S13.png f6 and CAMERA.end at S13-end f120). The 1.0 s lead (f0-f30) is the wait: nothing
// happens anywhere (the boys only breathe; the dryer tumbles).
//   Milo, mid-floor facing the door: f31-f50 his head turns first (toward the door); then he turns on the spot in two
//   small steps (yaw 0.35 -> 0.05, a sine over f46-f82): f46-f62 his left foot lifts and steps round while his right
//   foot, planted, pivots in place under him (the sock squeak, f62); f66-f82 the right foot steps round to its place,
//   the left now planted; a slight weight shift onto the standing foot in each step; settled (S13-end's pose) from f82,
//   his head on the door by f90. No sole ever slides: a planted foot only turns about its own centre.
//   Brody, on the table: from f36 he thumbs his phone (right hand, short taps, the phone jolting under each), a small
//   happy sway of the head, oblivious; the cable (cut at the table's end, as in the stills) follows the phone.
// The running dryer turns from EPISODE time in every frame and sub-frame (driveDryer).
export const S13A = {
  push: { span: 125, f0: 6, f1: 120 },
  headLead: [31, 50], headMid: 0.17, headEnd: 90,
  turn: [46, 82], step1: [46, 62], step2: [66, 82], lift: 0.09, shift: 0.06,
  taps: [38, 43, 49, 56, 70, 75, 81, 94, 99, 106],
  sway: { from: 31, ramp: 14, period: 1.9 },
};
function playS13(seg, { L4, milo, brody, phones, camera }) {
  const A = S13A, mr = milo.userData.rig, br = brody.userData.rig;
  // the camera push: k(f) = 0 at f6 (S13.png), 1 at f120 (S13-end)
  const sp = (f) => sine(f / A.push.span), kAt = (f) => (sp(f) - sp(A.push.f0)) / (sp(A.push.f1) - sp(A.push.f0));
  const lerpA = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const look = V();
  const camAt = (k) => {
    camera.position.set(...lerpA(CAMERA.pos, CAMERA.end.pos, k)); look.set(...lerpA(CAMERA.target, CAMERA.end.target, k));
    camera.fov = CAMERA.fov + (CAMERA.end.fov - CAMERA.fov) * k; camera.lookAt(look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  };
  // Milo's rest poses at the start and end yaw: where each sole stands
  const Y0 = 0.35, Y1 = 0.05;
  const miloRest = (yaw) => { standAt(milo, MILO_MIDDLE, yaw); mr.legL.position.set(0.5, 2, 0); mr.legR.position.set(-0.5, 2, 0); mr.legL.quaternion.identity(); mr.legR.quaternion.identity(); milo.updateMatrixWorld(true); };
  miloRest(Y0); const I_L = soleAt(mr.legL), I_R = soleAt(mr.legR);
  miloRest(Y1); const F_L = soleAt(mr.legL), F_R = soleAt(mr.legR);
  const yawAt = (f) => Y0 + (Y1 - Y0) * sine((f - A.turn[0]) / (A.turn[1] - A.turn[0]));
  const ph = (f, [a, b]) => clamp01((f - a) / (b - a));
  const tgt = V(), shiftV = V(), miloBody = mr.body.position.clone();
  const setState = (t) => {
    const f = t * 30;
    driveDryer(L4, seg.ep(t));
    const k = kAt(f); camAt(k);
    // ---- Milo
    const Y = yawAt(f), p1 = ph(f, A.step1), p2 = ph(f, A.step2);
    // the weight shift: toward the standing foot during each step (right in step 1, left in step 2), back to centre
    const w1 = Math.sin(Math.PI * p1), w2 = Math.sin(Math.PI * p2);
    shiftV.copy(I_R).sub(MILO_MIDDLE).setY(0).normalize().multiplyScalar(A.shift * w1)
      .add(V().copy(F_L).sub(MILO_MIDDLE).setY(0).normalize().multiplyScalar(A.shift * w2));
    standAt(milo, MILO_MIDDLE.clone().add(shiftV), Y);
    mr.body.position.copy(miloBody); mr.legL.position.set(0.5, 2, 0); mr.legR.position.set(-0.5, 2, 0);
    // the head leads, then rides the body round onto the door
    const hRel = f < A.headLead[1] ? 0.25 + (A.headMid - 0.25) * sine(ph(f, A.headLead)) : A.headMid + (0.05 - A.headMid) * sine((f - A.headLead[1]) / (A.headEnd - A.headLead[1]));
    mr.head.rotation.set(-0.05, hRel, 0);
    // the arms: a small counter-swing with each step (zero outside the steps)
    mr.armL.rotation.set(0.02 - 0.05 * w1 + 0.04 * w2, 0, 0.04); mr.armR.rotation.set(0.02 + 0.04 * w1 - 0.05 * w2, 0, -0.04);
    milo.updateMatrixWorld(true);
    // the feet: left steps in step 1 (lifted, I_L -> F_L, turning to the end yaw); right pivots in place (its yaw = the
    // body's) until step 2, then steps I_R -> F_R; a planted foot keeps its own yaw
    const e1 = sine(p1), e2 = sine(p2);
    const footL = tgt.copy(I_L).lerp(F_L, e1), liftL = A.lift * w1;
    const yawL = Y0 + (Y1 - Y0) * e1;
    aimLegTo(milo, mr.legL, footL, yawL - Y);
    const yawR = f < A.step2[0] ? Y : yawAt(A.step2[0]) + (Y1 - yawAt(A.step2[0])) * e2;
    aimLegTo(milo, mr.legR, V().copy(I_R).lerp(F_R, e2), yawR - Y);
    const liftR = A.lift * w2;
    applyBreath(milo, breath(t, { rate: 3.8, anchor: F(6), amt: 1.0 }));
    plantLegs(milo, [mr.legR], liftR); plantLegs(milo, [mr.legL], liftL);
    // ---- Brody: thumbing his phone (from f36), the head's happy sway, oblivious
    let tap = 0; A.taps.forEach((a) => { tap += pulse(f, a, { up: 1, down: 3 }); });
    const env = smooth((f - A.sway.from) / A.sway.ramp), sw = env * Math.sin(2 * Math.PI * (t - F(6)) / A.sway.period);
    br.head.rotation.set(0.22 + 0.03 * tap, -0.1 + 0.05 * sw, 0.03 * sw);
    br.body.position.y = brodyBodyY; br.legL.position.y = brodyLegY[0]; br.legR.position.y = brodyLegY[1];
    applyBreath(brody, breath(t, { rate: 1.9, anchor: F(6), amt: 0.6 }));
    const lensNow = camera.position.clone();
    holdPhone(brody, L4, 0, { both: false, side: 'R', out: 1.25, down: 1.2 + 0.05 * tap, across: -0.35, grip: 0.45, look: (eye) => eye.clone().lerp(lensNow, 0.45) });
    cableToTableEnd(L4, 0);
    brody.updateMatrixWorld(true);
  };
  const brodyBodyY = br.body.position.y, brodyLegY = [br.legL.position.y, br.legR.position.y];
  return { setState, focus: () => mr.head.getWorldPosition(V()), subs: subsOf([[36, 110, 2]], 1), feet: { I_L, I_R, F_L, F_R } };
}

export default async function (args) {
  const seg = segOfG4(args.params, 'S13');
  if (!seg.anim) return stillS13(args);
  const { W, H, renderer } = args;
  return stillS13({ ...args, params: { ...args.params, tag: seg.tag } }, (b) => {
    const { setState, focus, subs, feet } = playS13(seg, b);
    const job = animBakeL(renderer, b.scene, b.camera, W, H, { focus, ap: 0.0002, vig: 0.12, setState, subs });
    job.g4 = { seg, setState, feet, ...b };
    return job;
  });
}
