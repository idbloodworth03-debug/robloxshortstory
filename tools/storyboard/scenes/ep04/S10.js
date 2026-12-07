// S10 (Part 4 "Never Dark", B10 0:36.42, the lead and 'Your nuggets were delivered.' up to the cut on 'Last'): close on the
// wall outlet on the back wall at the folding table's end, at table height (never under the table): the two plain black
// phones (PHONE lock: blank slabs, no logo) lying side by side on the table's end, each plugged in, its white cable looping
// up into the outlet. A local three.js storyboard mockup (not AI output, not a final frame). Light: 'laundromat' (the
// shadowless rig, lib/ep04-set.js laundromatLight).
//   The lead (0.5 s): the clock overlay spins 6:03 -> 6:19 (step 5); both screens light up and buzz (a plain lock screen:
//   a soft blue gradient and a plain battery shape filling, no digits, no text). Then Brody's hand (the orange wristband)
//   takes his phone (the left one, index 0); the notification is a plain light card on its screen (the words are his
//   caption, a 2D overlay at step 5: nothing readable is in the frame).
// FRAMES (params.tag):
//   ''      S10.png        B10 t 0.05: both phones charging, screens dark.
//   'b10'   S10-b10.png    B10 0.75: both screens lit; Brody's shows the plain notification card (no text).
//   'end'   S10-end.png    B10 1.9 (just before the cut on 'Last'): Brody's wristband hand lifting his phone off the table,
//                          still plugged in, the card on its screen; his body is out of frame left.
// CAMERA below. params: cam / look / fov overrides, t, report.
import * as THREE from 'three';
import { LAUND, aimLimbP4 } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, phoneScreen, phonesAtOutlet, phoneTo, phoneOnTable, routeCable, PHONES_AT_OUTLET, plantLegs, pixels, layoutL, screenBox, V } from '../../lib/ep04-shots-laund.js';
import { lightEdgeMask, dryerAngleAt, OPEN_P4 } from '../../lib/ep04-set.js';
import { segOfG3, animBakeG3, meshPoints, keysF, sine, smooth, overshoot, remap, clamp01, frameOf, F, FPS } from '../../lib/ep04-anim-g3.js';

export const CAMERA = { pos: [0.35, 4.3, -16.3], target: [0.0, 2.45, -20.9], fov: 38, label: 'S10' };
export const TAGS = { '': { beat: 'B10', t: 0.05 }, b10: { beat: 'B10', t: 0.75 }, end: { beat: 'B10', t: 1.9 } };

async function stillS10({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S10: unknown tag ' + tag);
  const t = P(params, 't', T.t);
  const { s, scene, L4, lt } = laundBase(renderer, 'S10', T.beat, t);
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { clock: s.clock, phones: s.phones, dryer: s.dryer } };
  const phones = phonesAtOutlet(L4);
  const lit = tag !== '';
  if (lit) { phoneScreen(phones[0], 'notify'); phoneScreen(phones[1], 'lit'); }
  const pts = { outlet: LAUND.outlet.clone(), phone0: phones[0].getWorldPosition(V()), phone1: phones[1].getWorldPosition(V()) };
  let brody = null;
  if (tag === 'end') {
    // Brody, standing at the table's left side by the wall (out of frame), leans in and lifts his phone with his right
    // hand: the phone comes up off the table, its lit screen (the card) turned to the lens, its cable still in the outlet
    brody = makeBrodyL(); scene.add(brody);
    brody.position.set(P(params, 'bx', -2.9), 0, P(params, 'bz', -21.35)); brody.rotation.y = P(params, 'byaw', 1.45);
    const r = brody.userData.rig; r.body.rotation.x = P(params, 'lean', 0.3); r.head.rotation.set(0.35, 0, 0);
    plantLegs(brody, [r.legR, r.legL]);
    // (review fix: the phone a little higher, its foot rolled toward the outlet, the hand on its left edge, so the white
    // cable leaving its foot shows: 'still plugged in' reads; the lit card stays clear of the hand)
    const at = v3(P(params, 'phoneAt', [-0.1, 3.4, -20.25]));
    phoneTo(L4, 0, at, v3(P(params, 'cam', CAMERA.pos)), { roll: P(params, 'roll', 0.4) });     // the screen turned to the lens
    aimLimbP4(r.armR, at.clone().add(V(P(params, 'grip', -0.85), -0.12, 0.0)));                  // the hand on its left edge
    brody.updateMatrixWorld(true);
    pts.phone0 = phones[0].getWorldPosition(V());
    pts.wristband = r.armR.localToWorld(V(0, -1.6, 0)); pts.hand = r.armR.localToWorld(V(0, -1.9, 0));
    rep.brodyFeet = plantLegs(brody, [r.legR, r.legL]);
  }
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', CAMERA.fov), W / H, 0.05, 160); c.position.copy(v3(P(params, 'cam', CAMERA.pos))); c.lookAt(v3(P(params, 'look', CAMERA.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  if (params.report) {
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, Object.keys(pts));
    rep.phoneBoxes = phones.map((p) => screenBox(camera, [p], W, H));
    if (brody) { rep.brodyBox = screenBox(camera, [brody.userData.rig.torso, brody.userData.rig.head], W, H); rep.armBox = screenBox(camera, [brody.userData.rig.armR], W, H); }
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.phone0.clone().lerp(pts.outlet, 0.4), ap: P(params, 'ap', 0.0006), vig: P(params, 'vig', 0.12) });
}

// ================================================================================================ step 4: the motion
// ANIMATION PLAN (segment S10, 63 frames, B10 0.0033-2.1033; render_timeline.py passes params.segment; without it this
// module renders the approved stills above, unchanged). Local frames; the camera is locked off (an insert).
//   f0-f11   charging: nothing moves (S10.png at f1).
//   f12      Brody's phone (index 0, left) lights on its frame: the plain notification card (no text: the words are the
//            step-5 overlay over the screen's own pixels) and a buzz: a 2-pulse shimmy on the table (f12-f15, f17-f19,
//            0.012 units / 0.03 rad, its cable following); 3 sub-frames.
//   f14      Milo's phone (index 1) lights (the plain lock screen) and buzzes (f14-f17, f19-f21).
//   f22      both at rest, both lit (S10-b10).
//   f36-f48  Brody's wristband (RIGHT) hand comes in from frame left (his body stays out of frame: he leans in from the
//            table's side), hovers over his phone's left edge and lands on it at f48 (take-phone); 4 sub-frames.
//   f48-f57  he lifts it off the table, still plugged in (the cable re-routed every sub-frame), the lit card turning to the
//            lens; S10-end's pose at f57 (3 % overshoot, settled by f61); held to the cut (f62).
// The ding (f49) is sound only. The clock spin (f0-f12) is the edit's overlay. The dryer is not in frame (driven anyway).
export const S10_ANIM = {
  buzz: [{ i: 0, on: 12, pulses: [[12, 15.5], [17, 19.5]] }, { i: 1, on: 14, pulses: [[14, 17.5], [19, 21.5]] }],
  reach: [33, 48], lift: [48, 57], settle: 4,
  landLow: 2.665, cornerX: -0.5, cornerZ: -20.45,   // the hand's lowest corner when it lands: on the phone's top, over its left end
  // the hand path (world) before it lands: from where it hangs (out of frame left) over the phone's left edge, then down
  hover: [-0.38, 0.14, 0.05], land: [-0.83, 3.0, -20.5],   // hover: an offset over the landing
};
function buzzOff(i, t) {
  const B = S10_ANIM.buzz[i], f = t * FPS;
  let env = 0;
  for (const [a, b] of B.pulses) if (f >= a - 0.25 && f <= b) env = Math.max(env, Math.min(1, (f - a + 0.25) / 0.6) * Math.min(1, (b - f) / 0.8));
  if (env <= 0) return { dx: 0, dz: 0, dy: 0 };
  const w = 2 * Math.PI * t;   // a fast irregular shimmy (sum of incommensurate sines; motion blur smears it)
  return { dx: env * 0.012 * Math.sin(w * 43 + i), dz: env * 0.01 * Math.sin(w * 37 + 2 * i + 1), dy: env * 0.03 * Math.sin(w * 51 + 3 * i) };
}
async function animS10({ W, H, params, renderer }, seg) {
  const { scene, L4, lt } = laundBase(renderer, 'S10', 'B10', 0.0033);
  const phones = phonesAtOutlet(L4);
  // the screens: the dark originals, and the lit / notify materials (made now so the edge mask patches them with the rest)
  const dark = phones.map((p) => p.userData.screen.material);
  phoneScreen(phones[0], 'notify'); phoneScreen(phones[1], 'lit');
  const lit = phones.map((p) => p.userData.screen.material);
  const holders = lit.map((m) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), m); h.visible = false; scene.add(h); return h; });
  phones.forEach((p, i) => { p.userData.screen.material = dark[i]; });
  // Brody (out of frame left at the table's side), as in S10-end
  const brody = makeBrodyL(); scene.add(brody);
  brody.position.set(-2.9, 0, -21.35); brody.rotation.y = 1.45;
  const r = brody.userData.rig;
  const camera = (() => { const c = new THREE.PerspectiveCamera(CAMERA.fov, W / H, 0.05, 160); c.position.copy(v3(CAMERA.pos)); c.lookAt(v3(CAMERA.target)); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  const rest = { body: r.body.quaternion.clone(), head: r.head.quaternion.clone(), armR: r.armR.quaternion.clone(), legR: r.legR.position.clone(), legL: r.legL.position.clone() };
  // the phone's poses: on the table (index 0's spot) and S10-end's (lookAt the lens, roll 0.4: phoneTo's own maths)
  const ph = phones[0];
  phoneOnTable(L4, 0, PHONES_AT_OUTLET[0]); const qTable = ph.quaternion.clone(), pTable = ph.position.clone();
  const pEnd = V(-0.1, 3.4, -20.25); ph.position.copy(pEnd); ph.lookAt(v3(CAMERA.pos)); ph.rotateZ(0.4); const qEnd = ph.quaternion.clone();
  phoneOnTable(L4, 0, PHONES_AT_OUTLET[0]);
  // S10-end's hand (the still's pose: lean 0.3, the arm aimed at pEnd + (-0.85, -0.12, 0)) -> its grip in the phone's frame
  const poseBrody = (lean) => { r.body.quaternion.copy(rest.body); r.body.rotation.x = lean; r.head.rotation.set(0.35, 0, 0); r.legR.position.copy(rest.legR); r.legL.position.copy(rest.legL); plantLegs(brody, [r.legR, r.legL]); };
  const handOf = () => r.armR.localToWorld(V(0, -1.9, 0));
  poseBrody(0.3); aimLimbP4(r.armR, pEnd.clone().add(V(-0.85, -0.12, 0))); brody.updateMatrixWorld(true);
  const hEnd = handOf(), armLen = hEnd.distanceTo(r.armR.getWorldPosition(V()));
  const mEnd = new THREE.Matrix4().compose(pEnd, qEnd, V(1, 1, 1)), gEnd = hEnd.clone().applyMatrix4(mEnd.clone().invert());
  // where the hand hangs before the reach (lean 0.15, the arm as built)
  poseBrody(0.15); r.armR.quaternion.copy(rest.armR); brody.updateMatrixWorld(true); const hRest = handOf();
  // the lean that puts the rigid arm's hand on h (bisection on |h - shoulder(lean)| = armLen); clamped 0..0.7
  const leanFor = (h) => { let a = 0, b = 0.7; const dist = (l) => { poseBrody(l); return h.distanceTo(r.armR.getWorldPosition(V())) - armLen; };
    const da = dist(a), db = dist(b); if (da * db > 0) return Math.abs(da) < Math.abs(db) ? a : b;
    for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (dist(m) * da > 0) a = m; else b = m; } return (a + b) / 2; };
  // the landing (f48): the hand's lowest corner just on the phone's top at its left edge (the block hand on the phone's
  // left end): a 2-D search on the aim point (its height for the corner's height, its x for the corner's x)
  const lowCorner = () => { const pts = meshPoints(r.armR); let lo = pts[0]; for (const q of pts) if (q.y < lo.y) lo = q; return lo; };
  const land = v3(S10_ANIM.land);
  const settleLand = () => { let a = 2.6, b = 3.8; for (let i = 0; i < 20; i++) { land.y = (a + b) / 2; poseBrody(leanFor(land)); aimLimbP4(r.armR, land); brody.updateMatrixWorld(true);
      if (lowCorner().y > S10_ANIM.landLow) b = land.y; else a = land.y; } land.y = b; poseBrody(leanFor(land)); aimLimbP4(r.armR, land); brody.updateMatrixWorld(true); return lowCorner(); };
  for (let k = 0; k < 6; k++) { const c = settleLand(); land.x += S10_ANIM.cornerX - c.x; land.z += S10_ANIM.cornerZ - c.z; }
  const cornerAt = settleLand();
  // the lift: the hand rides the phone's centre (a world offset sliding from the landing's to S10-end's); the phone turns
  // in the hand (no grip swinging round with its rotation)
  const dLand = land.clone().sub(pTable), dEnd = hEnd.clone().sub(pEnd);
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const focus = V(); let lastLean = 0;
  const setState = (t) => {
    const f = t * FPS;
    L4.userData.setDryer(dryerAngleAt(seg.epT0 + t, OPEN_P4.q14));
    // screens: each on its event frame (exact: every sub-frame of the event frame sees it)
    const fr = frameOf(t);
    phones[0].userData.screen.material = fr >= seg.ev.screen1 ? lit[0] : dark[0];
    phones[1].userData.screen.material = fr >= seg.ev.screen2 ? lit[1] : dark[1];
    // Milo's phone: on the table, buzzing after it lights
    { const b = buzzOff(1, t), s0 = PHONES_AT_OUTLET[1]; phoneOnTable(L4, 1, { x: s0.x + b.dx, z: s0.z + b.dz, yaw: s0.yaw + b.dy }); }
    // Brody's phone and hand
    const [r0, r1] = S10_ANIM.reach, [l0, l1] = S10_ANIM.lift;
    let h;
    if (f < l0) {
      const b = buzzOff(0, t), s0 = PHONES_AT_OUTLET[0]; phoneOnTable(L4, 0, { x: s0.x + b.dx, z: s0.z + b.dz, yaw: s0.yaw + b.dy });
      // the hand: hangs (out of frame) until r0, then in over the phone's left edge and down onto it at l0
      const u = remap(f, r0, l0 - 4), d = remap(f, l0 - 4, l0);
      h = hRest.clone().lerp(land.clone().add(v3(S10_ANIM.hover)), sine(u)); if (d > 0) h.lerp(land, smooth(d));
      // a little arc on the way in (over the table edge)
      h.y += 0.25 * Math.sin(Math.PI * u) * (1 - d);
    } else {
      // the lift: the phone's pose eased from the table to S10-end's (an arc up, 3 % overshoot, settled by l1 + settle)
      const k = overshoot(t, F(l0), F(l1), { os: 0.03, settle: F(S10_ANIM.settle) });
      const kc = Math.min(1, k);
      const pos = pTable.clone().lerp(pEnd, k); pos.y += 0.12 * Math.sin(Math.PI * kc);   // up off the table first
      qb.copy(qTable).slerp(qEnd, sine(remap(f, l0 + 1, l1)) + (k - kc));
      ph.position.copy(pos); ph.quaternion.copy(qb); ph.updateMatrixWorld(true);
      routeCable(L4, 0, V(0, -0.47, 0).applyMatrix4(ph.matrixWorld));
      // the hand rides the phone: its grip slides from the landing (left edge, on top) to S10-end's (behind its lower left)
      h = ph.position.clone().add(dLand.clone().lerp(dEnd, smooth(remap(f, l0, l1))));
    }
    // the lean: as built until the hand is near the table (it hangs, out of frame), then whatever puts the rigid arm's hand
    // on its path (solved; clamped 0.1-0.45 so his head and shoulder never lean into the frame)
    const lean = Math.min(0.45, Math.max(0.1, 0.15 + (leanFor(h) - 0.15) * smooth(remap(f, r0 + 4, r0 + 10))));
    lastLean = lean;
    poseBrody(lean);
    if (f < r0) r.armR.quaternion.copy(rest.armR); else aimLimbP4(r.armR, h);
    brody.updateMatrixWorld(true);
    focus.copy(ph.position).lerp(LAUND.outlet, 0.4);
  };
  const subs = (t) => { const f = frameOf(t); return f >= 36 && f <= 60 ? 4 : (f >= 12 && f <= 21 ? 3 : 1); };
  const job = animBakeG3(renderer, scene, camera, W, H, { focus: () => focus, ap: 0.0006, vig: 0.12, setState, subs });
  if (params.report) {
    const rep = { segment: seg.id, land: land.toArray().map((x) => +x.toFixed(3)), cornerAt: cornerAt.toArray().map((x) => +x.toFixed(3)), frames: [] };
    for (const f of [0, 1, 12, 14, 22, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 57, 60, 62]) {
      setState(F(f));
      const tb = new THREE.Box3().setFromObject(r.armR), pb = new THREE.Box3().setFromObject(ph);
      rep.frames.push({ f, lean: +lastLean.toFixed(3), low: lowCorner().toArray().map((x) => +x.toFixed(2)), hand: handOf().toArray().map((x) => +x.toFixed(3)), armLowY: +tb.min.y.toFixed(3), phoneLowY: +pb.min.y.toFixed(3),
        bodyBox: screenBox(camera, [r.torso, r.head, r.legL, r.legR], W, H), armBox: screenBox(camera, [r.armR], W, H), phoneBox: screenBox(camera, [ph], W, H) });
    }
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return job;
}
export default async function (args) {
  const seg = segOfG3(args.params, 'S10');
  if (!seg.anim) return stillS10(args);
  return animS10(args, seg);
}
