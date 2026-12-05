// S05 (Part 3; B04, B06, B15): close on its three long fingers. A local three.js storyboard mockup / animation (not AI
// output).
// B04 START (S05.png, t 0, creep 0): low and right of its hand, in the room: the three gray fingers, one joint too
//   many, lying across the latch-side casing in the dark (REF-P3 'hand-dark' is closer still: its lens can't hold the
//   hand once it lifts off, so this lens is pulled back and lower to hold both frames, and wide enough (fov 52) that the
//   fingertips sit inside the frame, clear of the right UI: tips at x ~800, y ~870 of 1080x1920).
// B04 END (S05-end.png, t 2.7, creep 0.15): the same lens: the hand has peeled off the casing and crept out a hand's
//   width (about 1.9 units of its huge hand) into the room toward Brody (off frame, behind the lens's left), the
//   fingers hanging and curled like a spider's legs.
// B06 (S05-b06.png, step 4 FIX 2, B06 3.0 = S05b local f42): its fingers and Brody's grin in ONE frame. The lens stands
//   behind the hall wall just right of Milo's doorway (the near plane cuts the wall away: a storyboard cheat, never in
//   frame), at the creeping hand's height, looking out along the creep into the room: the three jointed gray fingers big
//   across the top of the frame, hanging down beside Brody's head, and Brody's open-armed grin square to the lens at frame
//   left below them; the fingers creep toward his face (screen gap 140 -> 105 px at 1080 wide over the shot, never
//   touching: REPORT).
// B15 (S05-b15.png, step 4 FIX 3, S05c local f10: v2 B15 8.52, story v3 9.2333): the frozen reach in the last strip of sun, seen from in
//   front of the fingertips and above (on the strip's side of the room) so the three fingers stand apart (the old lens
//   looked along the row of fingers and they read as one orange bar): sunlit GRAY fingers, every joint, a narrow warm
//   band ACROSS them (its angle computed from the hand as the strip's source sees it) that runs on across the casing and
//   the door behind (lit, no emissive look), sliding off the fingertips; outside the band a dim warm-gray bounce keeps
//   them gray in the dusk shadow; the tips stay above the caption band (lowest y 1076). Brody is at his own door.
// LIGHT: 'dark' (B04, B06: the render fill, sourceless); 'sunset-strip' (B15: the dusk ladder level, the strip from
//   STRIP_FROM, its colour and power lowered and its slit turned across the fingers (fix 3)).
// SCREEN DIRECTION: B04/B06 on the living-room (+x) side of the Brody-monster line (S08's side: the monster right of
//   Brody); B15 on the kitchen (-x) side (S10 carries the switch; S11, S13, S15 sit there).
//
// ANIMATION PLAN (step 4; local frames of edit/timeline.json; the monster ONLY through lib/ep03-guest-pose.js
// poseGuest(guest, frame0 / 30 + t) on every sub-frame; the timeline wins over the step-3 state):
//   S05a (B04, f229-f310, 82 f): the lens locked off (S05.png / S05-end.png). f0 creep-start: the hand peels off the
//     casing (the module's HIDDEN PEEL, fix phase: its arm stays out of this lens, the wrist rising through the dark
//     doorway beside its own body and sliding along the top of frame while the hand turns and the fingers uncurl, one
//     even slow move over all 82 frames into S05-end; 2 sub-frames throughout). f56 door-hold: the 0.9 s after 'door',
//     the same slow slide carries on. Brody is off frame (still in the scene, in his B07 pose). Nothing else moves.
//   S05b (B06 1.60-3.10, f454-f498, 45 f, FIX 2): f0 creep-closer: k 0.235 -> 0.30 (the module), the fingers an inch
//     closer to his grin; a slow push-in 0 -> 3% of the lens's distance (eased, focus on the fingertips); Brody breathes
//     (calm, 3.0 s cycle, anchored at f42 = the still) with his arms open and his grin locked; 1 sub-frame (slow).
//   S05c (story v3: B15 8.9-10.0667, f1869-f1903, 35 f; v2 B15 8.19-9.19, f1643-f1672, 30 f; FIX 3): the monster FROZEN
//     (the module returns the same pose every frame); the lens locked off; L2 strip-slide: the warm band slides across
//     and off the fingertips (B15 8.95 -> 9.95, linear, the timeline's slide; v2 8.25 -> 9.15), L8 'Too late.' over it,
//     L32 strip-off: the fingertips in the dusk shadow for the last 3 frames, then the cut to black. Only the light
//     moves. 1 sub-frame. S05-b15.png = local L10.
//   S05d (story v3, NEW: B14 7.67-9.57, f1545-f1601, 57 f, 'When the light goes, it moves.'): S05c's lens and frozen
//     fingers one dusk step earlier: a WIDE deep-orange strip (0.22 of the cookie, S05c 0.09) on the fingers' middle
//     joints, drifting very slowly toward the tips (centre 0.30 -> 0.40 of the way bases -> tips, linear over the shot)
//     and narrowing a hair (x0.92); the key sinks 10%. f0 cut-when; f28 moves (S05-b14.png). The fingers never move; the
//     frame's mean luma (270x480) 36.1 -> 35.4, below S14's last frame (40.1). 1 sub-frame.
// params (still mode): { tag: '' | 'end' | 'b06' | 'b15', beat, t, k (creep), cam, look, fov, fill, hemi, exposure, slide, w, wrap, report }
//   (animation mode, from render_timeline.py: { segment: 'S05a' | 'S05b' | 'S05c' | 'S05d', seg }; cam/look/fov/... still override)
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE, brodyHeadPoints } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, guestFingertip, screenGapPx, clearance3D } from './s0110-stage.js';
import { poseGuest, guestAt, frozenPoints } from '../../lib/ep03-guest-pose.js';
import { segOf, SEGS, FPS, animBake, breathe, stripCookie, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g2.js';

export const CAMERA = { pos: [-1.6, 4.4, 1.6], target: [-4.0, 4.7, -2.85], fov: 52,
  b06: { pos: [-2.5, 4.4, -5.5], target: [-7.78, 4.9, 5.27], fov: 46, near: 2.25 }, // behind the front wall: the near plane cuts it away (a storyboard cheat, never in frame)
  b15: { pos: [-6.5, 6.5, 9.6], target: [-6.0, 5.1, 4.0], fov: 36 },   // in front of the fingertips, from above the strip's side
  label: "close on its three fingers: curled on the casing, creeping toward Brody (dark); B06 along the creep toward his grin; B15 the last warm strip sliding off them" };
// still tags that are now animation frames (the approved fixes): [segment, local frame]
const FIXED = { b06: ['S05b', 42], b15: ['S05c', 10] };

export default async function (args) {
  const { params } = args;
  const sg = segOf(params, 'S05');
  const tag = params.tag || '';
  if (sg.anim) return animated(args, sg.id, null);
  if (FIXED[tag]) return animated(args, FIXED[tag][0], FIXED[tag][1] / FPS);
  return still(args);
}

// ------------------------------------------------------------------------------------------------ step-3 still mode
// (S05.png, S05-end.png: unchanged; the animation passes through them, see the report)
async function still({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const beat = params.beat || 'B04';
  const t = params.t ?? (tag === 'end' ? 2.7 : 0);
  const s = setupStateP3('S05', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  const k = P(params, 'k', s.creep);
  st.arm('creep', k, params.wrap ? { to: params.wrap } : {}); st.brodyPose({ hug: 1, look: 0.42 });
  const kn = st.grip0.knuckle, tip = guestFingertip(st.guest, 'L', 1);
  const camera = mkCam(W, H, P(params, 'cam', v3(CAMERA.pos)), P(params, 'look', v3(CAMERA.target)), P(params, 'fov', CAMERA.fov));
  const L = lightState(renderer, scene, apt, 'dark', { camera, at: kn.clone(), fill: P(params, 'fill', 0.6), hemi: P(params, 'hemi', 0.09) });
  L.finish();
  const gp = guestPointsP3(st.guest);
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, creep: +k.toFixed(3), light: s.light,
    gapPx: +screenGapPx(camera, W, H, st.guest, 'L', st.brody).toFixed(1), gap3D: +clearance3D(st.guest, 'L', st.brody).min.toFixed(3),
    px: pixels(camera, W, H, { tip, knuckle: kn, brodyHead: st.bh.centre, head: gp.head }) }));
  return bake(renderer, scene, camera, W, H, { focus: tip, exposure: P(params, 'exposure', 1.7) });
}

// ------------------------------------------------------------------------------------------------ animation
async function animated({ W, H, params, renderer }, id, stillT) {
  const SEG = SEGS[id], f0 = SEG.frame0, part = id.slice(-1);
  const beat = SEG.beat;
  // the beat-local time of a segment-local t (beats.json starts: B04 7.64, B06 13.53, B15 46.58)
  const B0 = { B04: 7.64, B06: 13.53, B15: 46.58 }[beat];
  const tMid = stillT ?? (SEG.frames / 2) / FPS;
  // (story v3 'd', B14: S05 is not a B14 setup in ep03-set.js; its set is B15's at t 0: the same dusk room, Brody off frame)
  // (story v3 'c', S05c: ep03-set.js's B15 table is still v2's (its black from 9.2), so S05c's set is read at the v2
  // segment's time, B15 8.19 + tMid: the same set as the approved v2 frames)
  const s = part === 'd' ? setupStateP3('S05', { beat: 'B15', t: 0 }) : setupStateP3('S05', { beat, t: id === 'S05c' ? 8.19 + tMid : f0 / FPS + tMid - B0 });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  const g = st.guest;
  const pose = (t) => poseGuest(g, f0 / FPS + t);
  pose(tMid);
  const tipNow = () => guestFingertip(g, 'L', 1);
  let camera, L, setState, subs = () => 1, exposure, focus;

  if (part === 'a') { // ---------------------------------------------------------------- B04: the peel and the creep
    st.brodyPose({ hug: 1, look: 0.42 });
    camera = mkCam(W, H, P(params, 'cam', v3(CAMERA.pos)), P(params, 'look', v3(CAMERA.target)), P(params, 'fov', CAMERA.fov));
    L = lightState(renderer, scene, apt, 'dark', { camera, at: st.grip0.knuckle.clone(), fill: P(params, 'fill', 0.6), hemi: P(params, 'hemi', 0.09) });
    setState = (t) => pose(t);
    subs = () => 2;   // fix phase: the hand slides at an even ~15-20 px a frame over the whole shot
    exposure = P(params, 'exposure', 1.7); focus = tipNow;
  } else if (part === 'b') { // ---------------------------------------------------------- B06: an inch closer (FIX 2)
    const c0 = v3(P(params, 'cam', CAMERA.b06.pos)), lk = v3(P(params, 'look', CAMERA.b06.target)), fov = P(params, 'fov', CAMERA.b06.fov);
    const push = P(params, 'push', 0.03);
    camera = mkCam(W, H, c0, lk, fov);
    camera.near = P(params, 'near', CAMERA.b06.near ?? 0.05); camera.updateProjectionMatrix();
    const bh0 = st.brodyPose({ hug: 1, look: 0.42 });
    const at = tipNow().lerp(bh0.face, 0.5);
    L = lightState(renderer, scene, apt, 'dark', { camera, at, fill: P(params, 'fill', 0.75), hemi: P(params, 'hemi', 0.1) });
    const anchor = 42 / FPS;
    setState = (t) => {
      pose(t);
      st.brodyPose({ hug: 1, look: 0.42 });
      breathe(st.brody, t, { amt: 1, rate: 3.0, anchor });
      const k = EASE.inOut(clamp01(t / ((SEG.frames - 1) / FPS)));
      camera.position.copy(c0).lerp(lk, push * k); camera.lookAt(lk); camera.updateMatrixWorld(true);
    };
    exposure = P(params, 'exposure', 2.0); focus = tipNow;
  } else { // ------------------------------------------------------------------------------ B15: the last strip (FIX 3)
    // story v3 'd' (S05d, B14 7.67-9.57, 'When the light goes, it moves.'): the same lens, the same frozen fingers, one dusk
    // step EARLIER than S05c: a WIDE warm strip (D5 below) higher on the fingers (nearer their bases), sliding very slowly
    // toward the tips and narrowing a hair; the key sinks a hair; the fingers never move (lit). 1 sub-frame.
    const D = part === 'd';
    // (the frame's mean luma 36.1 -> 35.4 at 270x480: below S14's last frame (40.1) and above S15's first (~31), so the light only
    // ever leaves across B14 -> B15; a deep orange key and a brighter warm dusk ambient than S05c's)
    const D5 = { level: P(params, 'level', 0.9), key: P(params, 'key', 170), color: P(params, 'color', 0xff8444), hemi: P(params, 'hemi', 1.0), w: P(params, 'w', 0.22),
      on: P(params, 'onD', [0.3, 0.4]), narrow: P(params, 'narrow', 0.92), fade: P(params, 'fade', 0.1), exposure: P(params, 'exposure', 0.85) };
    st.brody.visible = false;                          // Brody is at his own door (S05d: on the couch, off frame)
    const fp = frozenPoints().milo;
    const tip = V(...fp.tipL[1]);
    camera = mkCam(W, H, v3(P(params, 'cam', CAMERA.b15.pos)), v3(P(params, 'look', CAMERA.b15.target)), P(params, 'fov', CAMERA.b15.fov));
    const level = D ? D5.level : P(params, 'level', DUSK_LADDER['S05-b15']);
    L = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(v3(P(params, 'stripAt', [0, 0.2, 0]))), w: 1, slide: 0, from: STRIP_FROM,
      intensity: D ? D5.key : P(params, 'key', 115), color: D ? D5.color : P(params, 'color', 0xffb27a), level, ...(params.hemi !== undefined ? { hemi: params.hemi } : D ? { hemi: D5.hemi } : {}) });
    // the strip's slit, turned ACROSS the fingers and slid per frame toward and off the fingertips (the lib's cookie is a
    // vertical slit). The angle and the slide's ends come from the frozen hand seen from the strip's source: the band's
    // normal runs along the fingers (mean base -> tip in the cookie), slide0 puts the band's centre on the last joints
    // (`on` of the way from the bases to the tips), slide1 puts its trailing edge past the furthest tip.
    const W0 = D ? D5.w : P(params, 'w', 0.09), SOFT = P(params, 'soft', 0.02);
    const lc = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * L.key.angle), 1, 0.5, 40);
    lc.position.copy(L.key.position); lc.lookAt(L.key.target.position); lc.updateMatrixWorld(true);
    const cv = (p) => { const q = p.clone().project(lc); return new THREE.Vector2(q.x * 0.5 + 0.5, 0.5 - q.y * 0.5); }; // canvas units (0..1, y down)
    const fl = g.userData.rig.fingersL, bases = [], tips = [];
    for (let i = 0; i < 3; i++) { fl[i][0].updateWorldMatrix(true, false); bases.push(cv(new THREE.Vector3().setFromMatrixPosition(fl[i][0].matrixWorld))); tips.push(cv(guestFingertip(g, 'L', i))); }
    const dir = new THREE.Vector2(); for (let i = 0; i < 3; i++) dir.add(tips[i].clone().sub(bases[i])); dir.normalize();
    const ang = params.angle ?? Math.atan2(dir.y, dir.x);
    const nrm = new THREE.Vector2(Math.cos(ang), Math.sin(ang)), C = new THREE.Vector2(0.5, 0.5);
    const along = (q) => q.clone().sub(C).dot(nrm);
    const on = P(params, 'on', 0.62);
    const sAt = (k) => [0, 1, 2].reduce((a, i) => a + along(bases[i].clone().lerp(tips[i], k)), 0) / 3;   // the band's centre `k` of the way bases -> tips
    const sOn = sAt(on);
    const sOff = Math.max(...tips.map(along)) + W0 / 2 + SOFT + 0.01;
    const cookie = stripCookie({ width: W0, angle: ang, soft: SOFT });
    L.key.map = cookie.texture;
    // the dusk bounce: a dim, warm-gray sourceless fill on the hand from the lens side (like the dark state's render fill),
    // so the fingers outside the band read as GRAY in the dusk shadow, not black (fix 3); small next to the frame's mean
    const handMid = new THREE.Vector3();
    for (let i = 0; i < 3; i++) handMid.add(new THREE.Vector3().setFromMatrixPosition(fl[i][0].matrixWorld)).add(guestFingertip(g, 'L', i));
    handMid.multiplyScalar(1 / 6);
    const bounce = new THREE.SpotLight(P(params, 'bounceColor', 0xc9b4a2), P(params, 'bounce', 30), 0, P(params, 'bAng', 0.16), 1.0, 1.4);
    bounce.position.copy(camera.position.clone().add(V(0.4, 1.2, 0.3))); bounce.target.position.copy(handMid); scene.add(bounce, bounce.target);
    const key0 = L.key.intensity, FADE = P(params, 'fade', 0.2);
    // story v3 (S05c): the slide 8.95-9.95 of B15 (timeline.json strip-slide; v2 8.25-9.15), 'Too late.' over it
    const SLIDE = P(params, 'slideT', [8.95, 9.95]), S0 = P(params, 'slide0', sOn), S1 = P(params, 'slide1', sOff);
    if (params.report) console.error('STRIP ' + JSON.stringify({ ang: +ang.toFixed(3), sOn: +sOn.toFixed(3), sOff: +sOff.toFixed(3), tips: tips.map((q) => q.toArray().map((x) => +x.toFixed(3))), bases: bases.map((q) => q.toArray().map((x) => +x.toFixed(3))) }));
    setState = (t) => {
      pose(t);
      if (D) {   // S05d: one slow linear drift over the whole shot (centre D5.on[0] -> [1] of the way to the tips), a hair narrower
        const u = clamp01(t / ((SEG.frames - 1) / FPS));
        cookie.set(params.slide ?? sAt(lerp(D5.on[0], D5.on[1], u)), W0 * lerp(1, D5.narrow, u));
        L.key.intensity = key0 * (1 - D5.fade * u);
        return;
      }
      const bt = SEG.beatT0 + t;   // (story v3: the beat-local time from timeline.json's beat_t0, B15 8.9 at S05c's local 0)
      const u = clamp01(remap(bt, SLIDE[0], SLIDE[1]));
      cookie.set(params.slide ?? lerp(S0, S1, u));
      L.key.intensity = key0 * (1 - FADE * u);            // the sun going down as the strip leaves: the light only ever leaves
    };
    // exposure: the dusk ladder's mean for this frame (44 x 0.25 = 11 at 270x480; it must fall below S16-end's 14.3 at
    // the cut): the bounce on the hand and the narrower band need less than DUSK_EXPOSURE's 0.448 (measured 10.8-11.8)
    exposure = D ? D5.exposure : P(params, 'exposure', 0.26); focus = () => tip;
  }
  L.finish();
  if (params.report) {
    const rows = [];
    for (const lf of (params.reportFrames || [0, Math.floor(SEG.frames / 2), SEG.frames - 1])) {
      setState(lf / FPS);
      const ga = part === 'c' || part === 'd' ? null : +screenGapPx(camera, W, H, g, 'L', st.brody).toFixed(1);
      const gp = guestPointsP3(g);
      rows.push({ lf, ep: f0 + lf, phase: guestAt(f0 / FPS + lf / FPS).phase, creep: +(guestAt(f0 / FPS + lf / FPS).creep ?? 1).toFixed(3), gapPx: ga,
        gap3D: part === 'c' || part === 'd' ? null : +clearance3D(g, 'L', st.brody).min.toFixed(3),
        px: pixels(camera, W, H, { tip: guestFingertip(g, 'L', 1), tip0: guestFingertip(g, 'L', 0), tip2: guestFingertip(g, 'L', 2), peep: gp.peephole,
          base0: new THREE.Vector3().setFromMatrixPosition(g.userData.rig.fingersL[0][0].matrixWorld), base2: new THREE.Vector3().setFromMatrixPosition(g.userData.rig.fingersL[2][0].matrixWorld),
          ...(part === 'c' || part === 'd' ? {} : { brodyFace: brodyHeadPoints(st.brody).face, brodyTop: brodyHeadPoints(st.brody).top }) }) });
    }
    console.error('REPORT ' + JSON.stringify({ id, cam: camera.position.toArray().map((x) => +x.toFixed(2)), rows }));
  }
  const job = animBake(renderer, scene, camera, W, H, { focus, exposure, setState, subs });
  if (stillT != null) { const u = job.update; job.update = () => u(stillT); }
  return job;
}
