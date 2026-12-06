// S14 (Part 3, B14 0:42.32-0:46.58, 4.26 s): the time-lapse, locked off from beside the TV. A local three.js storyboard
// mockup (not AI output, not a final frame).
// "Up all night. We sleep straight to sunset." After the whole night, both boys are slumped asleep sitting up on the
// couch, heads together (eyes-closed decals: Milo's closed-eye face, Brody's asleep face keeps the locked grin). On the
// coffee table in front, their two phones, plugged into the wall and still black (no power). Behind the couch, on the
// room's right wall (the TV wall, x 7), Brody's bedroom door stands open on his dark room: never pointed at (the rewatch
// plant). The monster is out of frame (still frozen in Milo's doorway, off left). The kitchen chair lies where S13 left it.
// FRAMES (params.tag):
//   ''      S14.png       B14 ~1.0 s: early morning (timelapse k 0.08: low gray-gold sun from the bare window), out cold.
//   'mid'   S14-mid.png   B14 ~2.0 s: midday (k 0.5: white sun high, the patch swept across the floor), still asleep,
//                         slumped further (Milo's head on Brody's shoulder).
//   'end'   S14-end.png   B14 2.68-2.95 ('sunset'): REVIEW: a dim warm dusk (the top of the B15 dusk ladder, DUSK_EXPOSURE), both jolt upright (Milo's eyes wide;
//                         Brody keeps his locked grin).
// The phones never light. The corner clock overlay (6:02 AM -> 5:57 PM) is the editor's (top left; kept clear).
// CAMERA: locked off, high in the corner beside the TV (on the room's right wall), looking down across the coffee table
// at the couch (see CAMERA; REVIEW: phones at about x 780, y 1056 of 1080x1920, Milo's head x 776), the boys centre. Brody's
// open door lands frame LEFT, at the edge: it is on the TV's own wall, so from beside the TV it can only be frame left.
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, makeBrodyP3, V, COFFEE_TABLE, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { BRODY_ASLEEP, matteHair } from '../../lib/ep02v2-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { meshObbs, minGap } from '../../lib/ep02v2-anim-g4.js';
import { mkCam, P, v3, sitOnCouch, CLOSED_EYES_MILO, layoutFlags, isRib, fallenChair } from './S11-S20-lib.js';
import { TIRED_MILO } from './S11-S20-lib.js';
import { FACES } from '../../lib/figures.js';
import { COUCH } from '../../lib/ep02v2-set.js';
import { timelapseColor, WINDOW } from '../../lib/ep03-set.js';
import { makeGuest, poseGuest } from '../../lib/ep03-guest-pose.js';
import { segOf, FPS, F, epTime, spline, eased, breathZ, logLerp, animBake, subsF, COUCH_RB, TABLE_RB, sdRB, EASE, remap, clamp01, lerp } from '../../lib/ep03-anim-g5.js';

// REVIEW: panned right (content ~150 px left at 1080) and tilted down so both heads sit clear of the right-side UI and the
// dead phones (moved to the table's +x end in ep03-set.js) land above the caption band
export const CAMERA = { pos: [5.6, 9.2, -3.6], target: [2.0, -0.9, 3.6], fov: 86, label: 'S14' };
const TAGS = { '': { t: 1.3, k: 0.08 }, mid: { t: 2.0, k: 0.5 }, end: { t: 2.9, k: 1 } };
export const SEATS = { milo: [0.15, 3.35], brody: [2.95, 3.35] };

export default async function ({ W, H, params, renderer }) {
  if (segOf(params, 'S14').anim) return animated({ W, H, params, renderer });
  const tag = params.tag || '';
  const T = TAGS[tag]; if (!T) throw new Error('S14: unknown tag ' + tag);
  const rep = { tag, beat: 'B14', t: T.t, k: T.k };
  const scene = new THREE.Scene();
  const s0 = setupStateP3('S14', { beat: 'B14', t: T.t });
  const apt = makeApartmentP3(s0); scene.add(apt);
  apt.userData.apply({ ...s0, phones: 'table' });
  fallenChair(apt);
  const camPos = v3(P(params, 'cam', CAMERA.pos)), camLook = v3(P(params, 'look', CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  // the boys on the couch
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  const awake = tag === 'end';
  const slump = tag === 'mid' ? 1 : tag === '' ? 0.7 : 0;
  sitOnCouch(milo, { x: SEATS.milo[0], z: SEATS.milo[1], yaw: Math.PI, lean: awake ? 0.02 : 0.2 + 0.05 * slump });
  sitOnCouch(brody, { x: SEATS.brody[0], z: SEATS.brody[1], yaw: Math.PI, lean: awake ? 0.0 : 0.22 + 0.05 * slump });
  if (!awake) {
    // asleep sitting up, heads together: Milo (left as we look, but on the couch's -x side) leans right onto Brody
    // (toward +x); Brody's head lolls back and toward Milo
    mr.body.rotation.z = -0.12 * slump - 0.04;      // the torso tips toward +x (Brody)
    mr.head.rotation.set(0.18, -0.15, -0.38 - 0.12 * slump, 'YXZ');
    br.body.rotation.z = 0.05;
    br.head.rotation.set(-0.22, 0.25, 0.3 + 0.08 * slump, 'YXZ');
    // arms limp: hands in laps / at their sides on the cushion
    mr.armR.rotation.set(-0.55, 0, 0.12); mr.armL.rotation.set(-0.5, 0, -0.18);
    br.armR.rotation.set(-0.35, 0, 0.32); br.armL.rotation.set(-0.6, 0, -0.08);
    setFace(milo, CLOSED_EYES_MILO); setFace(brody, BRODY_ASLEEP);
  } else {
    // the jolt: bolt upright, arms flung a little off the cushion (Milo eyes wide; Brody's grin never changes)
    mr.head.rotation.set(-0.05, 0.12, 0.04, 'YXZ'); br.head.rotation.set(-0.08, -0.1, -0.04, 'YXZ');
    mr.armR.rotation.set(-0.9, 0, 0.35); mr.armL.rotation.set(-0.8, 0, -0.4);
    br.armR.rotation.set(-1.0, 0, 0.45); br.armL.rotation.set(-0.85, 0, -0.5);
    setFace(milo, FACE_VARIANTS.miloScared); // Brody keeps his locked grin (VIDEO_RULES A5)
  }
  matteHair(milo);                                  // REVIEW: no hot glare on his hair
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  // checks: the two boys do not intersect each other (heads together, not through each other)
  const gap = minGap(meshObbs(milo, (o) => o.name !== 'FACE'), meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE'));
  rep.boysGap = { gap: +gap.gap.toFixed(3), pair: gap.pair };
  // light: the time-lapse sun from the bare window (k: morning .. noon .. sunset)
  // the sun's patch sweeps across the room with the time-lapse (morning: low, on the back wall behind them; noon: high,
  // on the floor and their laps; sunset: low and orange, across their faces)
  // REVIEW: 6 AM is a flat gray-gold glow (a wide soft key, more hemi), not a spotlight oval; the sun patch only from midday
  const AT = { '': [0.5, 4.2, 6.5], mid: [1.6, 2.2, 2.4], end: [1.6, 4.0, 3.2] }, KEY = { '': 420, mid: 950, end: 450 }; // REVIEW: end at the B15 dusk ladder's top (1.0), not a bright orange room
  const ANG = { '': 1.0, mid: 0.45, end: 0.45 }, HEMI = { '': 0.8, mid: 0.55, end: 0.3 };
  const light = lightState(renderer, scene, apt, tag === 'end' ? 'sunset' : 'timelapse', { k: T.k, at: v3(P(params, 'keyAt', AT[tag])),
    intensity: P(params, 'key', KEY[tag]), hemi: P(params, 'hemi', HEMI[tag]), angle: P(params, 'angle', ANG[tag]), penumbra: tag === '' ? 1 : undefined });
  light.finish();
  const mh = mr.head.getWorldPosition(V(0, 0, 0)), bh = br.head.getWorldPosition(V(0, 0, 0));
  rep.px = pixels(camera, W, H, { miloHead: mh, brodyHead: bh, table: COFFEE_TABLE.top, brodyDoor: V(6.95, 3.6, 6.2), phone0: apt.userData.props.phones[0].getWorldPosition(V(0, 0, 0)) });
  rep.layout = layoutFlags(rep.px, ['miloHead', 'brodyHead', 'phone0']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return shotBake(renderer, scene, camera, W, H, { focus: mh.clone().lerp(bh, 0.5), aperture: P(params, 'ap', 0.0002), exposure: P(params, 'exposure', tag === 'end' ? DUSK_EXPOSURE['S14-end'] : 1.0),
    bloom: { strength: 0.25, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.45 } });
}

// ============================================================================================ step 4: the animation
// STORY V3: edit/timeline.json S14 is episode f1375-f1544 (170 frames), B14 2.0033-7.67: it opens ON 'Up' and runs on
// to the cut on 'When'. The v2 plan below is kept and played 17 frames earlier (SHIFT; v3 local L = v2 f - 17): [drop] L1,
// S14.png ON L22, [asleep] L41, S14-mid.png ON L43, [jolt] on 'sunset' L63 (EASE.out), S14-end.png ON L70. After the jolt
// the v2 creep toward Milo's doorway is gone: L74-L94 both heads turn to the window (off frame right; Milo L74-L90 all
// the way, Brody L78-L94 a 3/4 turn so his grin still reads while he speaks), chins up a touch, the flung arms part way
// down; then held (a small breath only) through Brody's [stare L102] 'Bro.' and [sun-down L128] 'The sun's going down.'
// to the cut. The light holds the dusk, the orange sinking a hair L70-L169 (key -6%, sky -4%):
// mean luma (270x480) 42.0 at L70 -> 40.1 at L169, monotone, no step over 0.2.
// STORY V3.1, Brody's tell (no lip-sync): [nod L102] on 'Bro.' (onset 49.220 s = L101.6) one small chin nod, his head
// dipping toward the window: from rest after L101.2 (every frame to L101 unchanged), the dip's peak at L104.6 (3 frames
// after the onset), back up and settled by L117, well before 'The' (L127.7); Brody only, Milo holds. On 'going' (onset
// L140.3) a tiny second tilt, peak L143.2, settled by L154. S14-sundown.png = L105, the nod's peak (v3 had it at L138).
// v2: edit/timeline.json S14: episode f1270-f1396 (127 frames), B14 0.0133-4.2467. Local three.js toy-figure animation
// (not AI output). Still mode above is untouched; its lens, set, poses and light are rebuilt here as tracks through the
// three approved stills: S14.png ON f39, S14-mid.png ON f60, S14-end.png ON f87.
// THE MONSTER: off frame (frozen in Milo's doorway): poseGuest(guest, 1375 / 30 + t) every sub-frame (v3; v2 1270).
// ANIMATION PLAN (local frames, 30 fps; the lens locked off):
//   f0-f17   after the whole night: Milo sits bolt upright on his end of the couch, on watch, staring toward his doorway
//            (off frame right), fighting sleep (his tired decal; his head sinks and jerks back up); Brody stands in front of
//            his end, dead on his feet, swaying, his head nodding off and snapping up (his locked grin); f14-f18 the sag
//   f18      [drop] on 'Up all night' both drop: Brody flops backward onto the couch (up first, then back over the seat's
//            front edge, legs swinging out), landing seated f24; Milo sags back and over toward him (f18.5-f25); the
//            cushion bounce (up 0.12, f26.5; settled f32), Milo a frame behind
//   f27-f39  they sink into sleep: the slump grows, heads lolling together, arms limp; eyes shut on f30 (Milo's closed-eye
//            decal, Brody's asleep decal: the grin unchanged); S14.png ON f39 (slump 0.7)
//   f39-f60  the time-lapse sleep: a slow slide to slump 1 (S14-mid.png ON f60), a slow breath through it (zero on the stills)
//   f80      [jolt] on 'sunset' the light drops to the dim orange dusk as both bolt upright (f80-f87, EASE.out, an overshoot
//            of 12% at f84: arms flung, heads snapped up); eyes open (Milo's scared decal, Brody's grin) on f81; S14-end.png
//            ON f87; then frozen, a held breath, and their heads creep round toward Milo's doorway (off left) f98-f110
// LIGHT (no flicker: every key a monotone track through the stills' values): the window sun's k 0 (f18, 'Up') -> 0.08 (f39)
//   -> 0.5 (f60) -> 1 (f80, 'sunset'); its aim, intensity, cone, penumbra, height and the sky fill from S14 (f39) through
//   S14-mid (f60) to S14-end, landing on f80 (the time-lapse stops dead with the whirr) and held; the exposure 1.0 to f60,
//   then up to DUSK_EXPOSURE S14-end (1.98) by f80 on a log line, so the frame only darkens into the dusk (mean luma 98 at
//   f60 -> 57 at f84, measured at 135x240). The phones stay black. The off-frame monster casts no shadow into this lens.
async function animated({ W, H, params, renderer }) {
  const sg = segOf(params, 'S14'), ID = 'S14';
  // story v3: S14 opens ON 'Up' (v2 opened 17 frames before it, Brody's walk-in): every v2 key below is kept and played 17
  // frames earlier (v2 f17 = v3 L0, the drop f18 = L1, S14.png f39 = L22, S14-mid f60 = L43, the jolt f80 = L63 'sunset',
  // S14-end f87 = L70); after the jolt the v2 creep toward Milo's door is replaced by the window stare (WIN: each head's
  // final yaw, head-local, + to their left = toward the window off frame right, a small lift of the chin, and how far the
  // flung arms come down)
  const SHIFT = 17;
  // (Brody turns less than Milo: the window lies on the far side from this lens, so a full turn would hide his grin while
  // he speaks; his 3/4 grin still reads, looking off frame right with Milo)
  const WIN = { milo: P(params, 'winMilo', 1.0), brody: P(params, 'winBrody', 0.45), pitch: P(params, 'winPitch', -0.06), arms: P(params, 'winArms', 0.6) };
  // story v3.1, Brody's tell: the nod on 'Bro.' and the tiny tilt on 'going' (v3 local frames; head-local radians added
  // to his window look: + pitch = chin down, + yaw = further round toward the window, roll = the head tipping over).
  // Each curve is exactly 0 up to its first key (the frames before it render as before) and flat at both ends (PCHIP).
  const NOD = { keys: [[101.2, 0], [104.6, 1], [109.5, 0.38], [117, 0]], pitch: P(params, 'nodPitch', 0.26), yaw: P(params, 'nodYaw', 0.08), roll: 0 };
  const TILT = { keys: [[140, 0], [143.2, 1], [148, 0.35], [154, 0]], pitch: P(params, 'tiltPitch', 0.07), yaw: 0, roll: P(params, 'tiltRoll', 0.08) };
  const scene = new THREE.Scene();
  const s0 = setupStateP3('S14', { beat: 'B14', t: 1.3 });
  const apt = makeApartmentP3(s0); scene.add(apt);
  apt.userData.apply({ ...s0, phones: 'table' });
  fallenChair(apt);
  const guest = makeGuest(scene, epTime(ID, 0));
  const camera = mkCam(W, H, v3(CAMERA.pos), v3(CAMERA.target), CAMERA.fov);
  if (params.noGuest) guest.visible = false;   // (a check: the still has no guest)
  // the off-frame monster casts no shadow here: the approved stills have none, and a shadow swept by the time-lapse sun
  // would read as it moving (the window light crosses Milo's doorway into the foreground of this lens)
  guest.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody); const br = brody.userData.rig;
  matteHair(milo);
  const lerpA = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  // ---- the stills' poses (S14.js above): asleep by slump, and the jolt (awake)
  const ASLEEP = {
    milo: (sl) => ({ lean: 0.2 + 0.05 * sl, rz: -0.12 * sl - 0.04, head: [0.18, -0.15, -0.38 - 0.12 * sl], armR: [-0.55, 0, 0.12], armL: [-0.5, 0, -0.18] }),
    brody: (sl) => ({ lean: 0.22 + 0.05 * sl, rz: 0.05, head: [-0.22, 0.25, 0.3 + 0.08 * sl], armR: [-0.35, 0, 0.32], armL: [-0.6, 0, -0.08] }) };
  const AWAKE = { milo: { lean: 0.02, rz: 0, head: [-0.05, 0.12, 0.04], armR: [-0.9, 0, 0.35], armL: [-0.8, 0, -0.4] },
    brody: { lean: 0.0, rz: 0, head: [-0.08, -0.1, -0.04], armR: [-1.0, 0, 0.45], armL: [-0.85, 0, -0.5] } };
  const mixP = (a, b, k) => ({ lean: lerp(a.lean, b.lean, k), rz: lerp(a.rz, b.rz, k), head: lerpA(a.head, b.head, k), armR: lerpA(a.armR, b.armR, k), armL: lerpA(a.armL, b.armL, k) });
  // BEFORE THE DROP (f0-f17), after the whole night: Milo sits bolt upright on his end of the couch, on watch, staring off
  // toward his doorway (off frame right: the monster), fighting sleep (his tired decal; his head sinks f3-f11 and jerks back
  // up f12-f13.5); Brody stands in front of his end, dead on his feet, swaying (his head nods off f2-f9.5, snaps up f10-f11.5).
  // (Milo seated, not standing beside him: standing side by side here their arms would cross, and only this way both read
  // in the lens: Brody's spot is boxed in by the TV, the coffee table and the couch arm.)
  const WATCH = { lean: 0.0, rz: 0, head: [0.0, 0.5, 0.02], armR: [-0.75, 0, 0.22], armL: [-0.7, 0, -0.25] };
  const STAND = { lean: -0.08, rz: 0, head: [-0.04, -0.08, -0.03], armR: [0.05, 0, 0.08], armL: [0.03, 0, -0.07] };
  const STAND_AT = P(params, 'standB', [3.5, 0.92]);   // clear of the TV (x 6.0) and its stand, the table, the couch arm
  // The sit (S11-S20-lib sitOnCouch, generalised): kSit 0 = standing, 1 = the stills' couch sit (legs straight out over the
  // seat's front edge); the body's tilt keeps the hip pivots in place; the root is placed by the hips' world point.
  function poseFig(fig, { kSit, Pz, hip, sway = 0 }) {
    const r = fig.userData.rig;
    const lean = Pz.lean;
    const legX = lerp(0, -Math.PI / 2 + lean, kSit) + (1 - kSit) * lean;   // standing: legs vertical whatever the slouch
    r.legL.rotation.set(legX, 0, 0.06 * kSit); r.legR.rotation.set(legX, 0, -0.06 * kSit);
    const bx = -lean;
    r.body.rotation.set(bx, 0, 0); r.body.position.set(0, 2 - 2 * Math.cos(bx), -2 * Math.sin(bx));
    r.armR.rotation.set(...Pz.armR); r.armL.rotation.set(...Pz.armL);
    r.head.rotation.set(Pz.head[0], Pz.head[1], Pz.head[2], 'YXZ');
    fig.rotation.set(0, Math.PI, 0); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true);
    const h = r.legL.getWorldPosition(V()).add(r.legR.getWorldPosition(V())).multiplyScalar(0.5);
    fig.position.set(hip.x - h.x, hip.y - h.y, hip.z - h.z);
    r.body.rotation.z = Pz.rz + sway; fig.updateMatrixWorld(true);
  }
  const ySeat = (fig) => COUCH.seatTopY + 0.5 * fig.scale.y + 0.01;
  // ---- the tracks
  const SL = [[0, 0], [27, 0], [39, 0.7], [60, 1], [80, 1]];   // the slump (asleep)
  // the cushion bounce when Brody lands (f24): both ride it, Milo a frame later
  const bounceAt = (f) => (f < 24 ? 0 : spline([[24, 0], [26.5, 0.12], [29, 0], [30.5, 0.03], [32, 0]], F(f)));
  function boyState(who, fig, tl) {
    const tt = tl + SHIFT / FPS;                          // story v3: the v2 clock (v2 local f = v3 local f + 17)
    const f = tt * FPS - (who === 'milo' ? 1 : 0), seat = SEATS[who];
    const yC = ySeat(fig), bounce = bounceAt(f);
    const sl = clamp01(spline(SL, F(f)));
    const asleep = ASLEEP[who](sl);
    // seated and sinking: from the landing (a loose sit) into the stills' sleep, lean, head and arms toward the slump
    const settle = EASE.inOut(clamp01(remap(f, 24, 31)));
    const seated = mixP({ ...AWAKE[who], lean: 0.12, head: [0.05, 0, 0] }, asleep, settle);
    let Pz, kSit = 1, hip = V(seat[0], yC + bounce, seat[1]), sway = 0;
    if (who === 'milo') {
      // on watch -> [drop] f18: he gives up, sagging back into the cushions and over toward Brody (f18.5-f25)
      const w = { ...WATCH, head: [...WATCH.head] };
      const nod = f < 11.5 ? 0.38 * EASE.inOut(clamp01(remap(f, 3, 11.5))) : spline([[11.5, 0.38], [13.5, -0.06], [16, 0], [18, 0.1], [20, 0.25]], F(f));
      w.head[0] += nod; w.head[1] -= 0.12 * clamp01(nod / 0.38);
      w.lean += 0.03 * Math.sin(2 * Math.PI * tt / 1.1);           // a slow sway, the effort of sitting up
      Pz = mixP(w, seated, EASE.inOut(clamp01(remap(f, 18.5, 25))));
    } else {
      // standing -> [drop] f18: a sag (f14-f17.5), then he flops back onto the couch: up first, then back over the seat's
      // front edge (no clipping), legs swinging out, landing seated f24 (the cushion bounce)
      const ky = clamp01(remap(f, 18, 23)), kz = clamp01(remap(f, 19, 24));
      kSit = EASE.inOut(clamp01(remap(f, 18.5, 23.5)));
      const yS = 2 * fig.scale.y;
      // (no knees: the wind-up is a bow with the arms coming forward, never a dip of the hips, so the sandals stay on the floor)
      if (f < 24) hip = V(lerp(STAND_AT[0], seat[0], EASE.inOut(kz)), lerp(yS, yC, EASE.out(ky)) + 0.55 * Math.sin(Math.PI * kz), lerp(STAND_AT[1], seat[1], EASE.inOut(kz)));
      Pz = mixP(STAND, seated, kSit);
      if (f < 18) {
        const wind = EASE.inOut(clamp01(remap(f, 14, 17.5)));
        Pz.lean += -0.08 * wind;                                                            // the sag before the drop
        Pz.armR = [Pz.armR[0] - 0.3 * wind, Pz.armR[1], Pz.armR[2]]; Pz.armL = [Pz.armL[0] - 0.3 * wind, Pz.armL[1], Pz.armL[2]];
        const nod = f < 9.5 ? 0.42 * EASE.inOut(clamp01(remap(f, 2, 9.5))) : spline([[9.5, 0.42], [11.5, -0.08], [14, 0]], F(f));
        Pz.head = [Pz.head[0] + nod, Pz.head[1], Pz.head[2]];
        sway = 0.025 * Math.sin(2 * Math.PI * tt / 1.3);
      }
      if (f >= 18 && f < 24) Pz.lean += -0.08 * (1 - EASE.inOut(clamp01(remap(f, 18, 22))));
    }
    // the flop: the back lands a beat after the seat (the lean swings back past the settle and returns)
    Pz.lean += 0.06 * Math.sin(Math.PI * clamp01(remap(f, 23, 30)));
    // the time-lapse breath (zero on the stills)
    if (f >= 32 && f < 80) Pz.lean += breathZ(F(f), [F(39), F(60)], { amp: 0.012, period: 1.4 }) * clamp01(remap(f, 32, 38));
    // the jolt: asleep (slump 1) -> the stills' awake pose, an overshoot of 12% at f84, exact on f87
    if (f >= 80) {
      const jk = spline([[80, 0], [82, 0.75], [84, 1.12], [87, 1], [126, 1]], F(f));
      Pz = mixP(ASLEEP[who](1), AWAKE[who], jk); kSit = 1; hip = V(seat[0], yC, seat[1]);
      if (f > 87) {   // a held breath; story v3: [stare L102] both heads turn to the window (off frame right; never
        // Brody's door), Milo first (v3 L74-L90), Brody a beat behind (L78-L94), and hold it there through Brody's 'Bro.'
        // (L102) and 'The sun's going down.' (L128-L157) to the cut: nothing else moves (a held breath only)
        const L = f + (who === 'milo' ? 1 : 0) - SHIFT;
        const g = EASE.inOut(clamp01(remap(L, who === 'milo' ? 74 : 78, who === 'milo' ? 90 : 94)));
        Pz.head = [Pz.head[0] + WIN.pitch * g, lerp(Pz.head[1], WIN[who], g), Pz.head[2] * (1 - g)];
        // the jolt's flung arms come part of the way down to their laps as they turn (then held)
        const ga = WIN.arms * g, lap = ASLEEP[who](1);
        Pz.armR = lerpA(Pz.armR, lap.armR, ga); Pz.armL = lerpA(Pz.armL, lap.armL, ga);
        Pz.lean += breathZ(F(f), [F(87)], { amp: 0.006, period: 2.2 });
        // v3.1 [nod L102] Brody's chin nod toward the window on 'Bro.', and the tiny tilt on 'going' (Brody only)
        if (who === 'brody') for (const C of [NOD, TILT]) {
          if (L <= C.keys[0][0]) continue;
          const k = spline(C.keys, L / FPS);
          Pz.head = [Pz.head[0] + C.pitch * k, Pz.head[1] + C.yaw * k, Pz.head[2] + C.roll * k];
        }
      }
    }
    return { kSit, Pz, hip, sway };
  }
  let faces = {};
  function setState(tt) {
    const f = tt * FPS + SHIFT;                           // the v2 clock (the faces below)
    poseGuest(guest, epTime(ID, tt));
    poseFig(milo, boyState('milo', milo, tt));
    poseFig(brody, boyState('brody', brody, tt));
    const fm = f < 30 ? TIRED_MILO : f < 81 ? CLOSED_EYES_MILO : FACE_VARIANTS.miloScared;
    const fb = f < 30 || f >= 81 ? FACES.brody : BRODY_ASLEEP;
    if (faces.m !== fm) { setFace(milo, fm); faces.m = fm; }
    if (faces.b !== fb) { setFace(brody, fb); faces.b = fb; }
  }
  // ---- light: the stills' 'timelapse' key (S14.js above) as tracks
  // (monotone cubic tracks: no overshoot; every light key lands on f80, 'sunset', where the time-lapse stops dead, then holds)
  const AT = [[0, [0.5, 4.2, 6.5]], [39, [0.5, 4.2, 6.5]], [60, [1.6, 2.2, 2.4]], [72, [1.6, 3.3, 2.85]], [80, [1.6, 4.0, 3.2]], [126, [1.6, 4.0, 3.2]]];
  const KI = [[0, 380], [18, 380], [39, 420], [60, 950], [72, 700], [80, 450], [126, 450]];
  const HE = [[0, 0.95], [18, 0.92], [39, 0.8], [60, 0.55], [72, 0.42], [80, 0.3], [126, 0.3]];   // the sky fill falls as the sun climbs
  const AN = [[0, 1.0], [39, 1.0], [60, 0.45], [126, 0.45]], PE = [[0, 1], [39, 1], [60, 0.9], [126, 0.9]];
  const FY = [[0, 6.2], [39, 6.2], [50, 6.6], [68, 6.6], [80, 6.2], [126, 6.2]];
  const KK = [[0, 0], [18, 0], [39, 0.08], [60, 0.5], [80, 1], [126, 1]];
  const light = lightState(renderer, scene, apt, 'timelapse', { k: 0.08, at: V(...AT[1][1]), intensity: 420, hemi: 0.8, angle: 1.0, penumbra: 1 });
  light.finish();
  const key = light.key, pane = apt.userData.pane;
  function perFrame(tl, rnd) {
    const t = tl + SHIFT / FPS;                           // the v2 clock: every light key below is a v2 frame
    const k = clamp01(spline(KK, t)), tc = timelapseColor(k);
    // story v3: after the jolt (v3 L70) real time: the orange holds, sinking a hair (-6% key, -4% sky) to the cut (L169)
    const sink = remap(tl * FPS, 70, 169);
    key.color.copy(tc.key); key.intensity = spline(KI, t) * (1 - 0.06 * sink);
    key.target.position.set(...spline(AT, t)); key.target.updateMatrixWorld();
    key.position.set(WINDOW.inside.x + 0.25, spline(FY, t), 7.5);
    key.angle = spline(AN, t); key.penumbra = clamp01(spline(PE, t));
    light.fill.intensity = spline(HE, t) * (1 - 0.04 * sink);
    if (pane) { pane.material.emissive.copy(tc.pane); pane.material.emissiveIntensity = tc.paneI; }
    // the exposure rises (log) as the sun goes, f60 -> f80, so the frame only ever darkens into the dusk (no pump at the jolt)
    rnd.toneMappingExposure = logLerp(1.0, DUSK_EXPOSURE['S14-end'], spline([[0, 0], [60, 0], [80, 1], [126, 1]], t));
  }
  setState(0); perFrame(0, renderer);
  const focus = V();
  const focusF = () => focus.copy(mr.head.getWorldPosition(V())).lerp(br.head.getWorldPosition(V()), 0.5);
  // (v3 local frames: v2's ranges - 17, so the stills' frames keep their sub-frame counts; 3 on the heads' turn, 1 on the hold)
  const subs = subsF([[0, 1, 6], [2, 6, 12], [7, 16, 6], [17, 62, 2], [63, 73, 6], [74, 98, 3], [102, 118, 3], [140, 155, 3]], 1);   // 12 on the flop: no stepped ghosts; v3.1: 3 on the nod and the tilt
  if (params.report) {
    const px = (p) => { const q = pixels(camera, W, H, { p }).p; return [Math.round(q[0] * 1080 / W), Math.round(q[1] * 1080 / W)]; };
    const meshes = (fig) => { const o = []; fig.traverse((m) => { if (m.isMesh && !isRib(m) && m.name !== 'FACE') o.push(m); }); return o; };
    const mm = meshes(milo), bm = meshes(brody), v = V();
    const pen = (ms, rbs) => { let d = 0; for (const m of ms) { const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i += 2) { v.fromBufferAttribute(pos, i); m.localToWorld(v); for (const rb of rbs) d = Math.max(d, -sdRB(v, rb)); } } return +d.toFixed(2); };
    const floor = (ms) => { let y = Infinity; for (const m of ms) { const b = new THREE.Box3().setFromObject(m, true); y = Math.min(y, b.min.y); } return +y.toFixed(2); };
    const rows = [];
    for (let f = 0; f < sg.frames; f += (params.every || 1)) {
      setState(F(f));
      const lab = (fig, L) => { const r = fig.userData.rig; L.forEach((o) => { for (const k of ['head', 'armL', 'armR', 'legL', 'legR', 'body']) { let q = null; r[k].traverse((m) => { if (m === o.__m) q = k; }); if (q) { o.name = q + ':' + o.name + ':' + o.e.map((x) => x.toFixed(2)).join('/'); break; } } }); return L; };
      const obbN = (fig, flt) => { const L = []; fig.traverse((m) => { if (m.isMesh && m.visible && flt(m)) { const o = meshObbs(m)[0]; if (o) { o.__m = m; L.push(o); } } }); return lab(fig, L); };
      const g = minGap(obbN(milo, (o) => o.name !== 'FACE'), obbN(brody, (o) => !isRib(o) && o.name !== 'FACE'));
      rows.push({ f, mh: px(mr.head.getWorldPosition(V())), bh: px(br.head.getWorldPosition(V())), gap: +g.gap.toFixed(3), pair: g.pair.join('|'), couchM: pen(mm, COUCH_RB), couchB: pen(bm, COUCH_RB),
        tabM: pen(mm, TABLE_RB), tabB: pen(bm, TABLE_RB), lowM: floor(mm), lowB: floor(bm), hipM: +milo.userData.rig.legL.getWorldPosition(V()).y.toFixed(2) });
    }
    if (params.grid) {   // a placement screen for Brody's standing start: [x, z] per row
      const boxes = []; apt.traverse((m) => { if (m.isMesh && m.visible) { const bb = new THREE.Box3().setFromObject(m, true); const sz = bb.getSize(V()); if (bb.max.y > 0.08 && sz.length() < 12 && !/COUCH|CABLES/.test(m.parent?.name || '')) boxes.push([m.parent?.name + '/' + (m.name || m.geometry.type), bb]); } });
      const penBox = (ms) => { let d = 0, who = ''; for (const m of ms) { const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); m.localToWorld(v); for (const [n, bb] of boxes) { if (bb.containsPoint(v)) { const e = Math.min(v.x - bb.min.x, bb.max.x - v.x, v.y - bb.min.y, bb.max.y - v.y, v.z - bb.min.z, bb.max.z - v.z); if (e > d) { d = e; who = n; } } } } } return [+d.toFixed(2), who]; };
      for (const g of params.grid) {
        STAND_AT[0] = g[0]; STAND_AT[1] = g[1];
        let gap = 9, cm = 0, cb = 0, tm = 0, tb = 0, bxM = [0, ''], bxB = [0, ''], hp = [];
        for (const f of [0, 6, 10, 16, 18, 19, 20]) {
          setState(F(f));
          gap = Math.min(gap, minGap(meshObbs(milo, (o) => o.name !== 'FACE'), meshObbs(brody, (o) => !isRib(o) && o.name !== 'FACE')).gap);
          cm = Math.max(cm, pen(mm, COUCH_RB)); cb = Math.max(cb, pen(bm, COUCH_RB)); tm = Math.max(tm, pen(mm, TABLE_RB)); tb = Math.max(tb, pen(bm, TABLE_RB));
          const a = penBox(mm), b = penBox(bm); if (a[0] > bxM[0]) bxM = a; if (b[0] > bxB[0]) bxB = b;
          if (f === 0) hp = [px(mr.head.getWorldPosition(V())), px(br.head.getWorldPosition(V()))];
        }
        console.error('GRID ' + JSON.stringify({ g, gap: +gap.toFixed(2), cm, cb, tm, tb, bxM, bxB, hp }));
      }
    }
    if (params.probe) {   // set meshes whose boxes meet a boy's boxes (a coarse screen: then the exact checks)
      const setM = []; apt.traverse((m) => { if (m.isMesh && m.visible) { const bb = new THREE.Box3().setFromObject(m, true); if (bb.max.y > 0.08 && bb.getSize(V()).length() < 12) setM.push([m, bb]); } });
      const nm = (m) => { const o = []; for (let q = m; q && q !== apt && o.length < 3; q = q.parent) o.push(q.name || q.geometry?.type || q.type); return o.join('<'); };
      for (const f of params.probe) {
        setState(F(f)); const hits = new Set();
        for (const fig of [milo, brody]) fig.traverse((m) => { if (!m.isMesh || m.name === 'FACE' || isRib(m)) return; const bb = new THREE.Box3().setFromObject(m, true).expandByScalar(-0.03);
          for (const [sm, sb] of setM) if (sb.intersectsBox(bb)) hits.add((fig === milo ? 'M ' : 'B ') + nm(sm) + ' @' + sb.min.toArray().map((x) => x.toFixed(1)) + '..' + sb.max.toArray().map((x) => x.toFixed(1))); });
        console.error('PROBE f' + f + ' ' + JSON.stringify([...hits]));
      }
    }
    console.error('REPORT ' + JSON.stringify({ seg: ID, rows }));
    setState(0);
  }
  return animBake(renderer, scene, camera, W, H, { focus: focusF, aperture: 0.0002, exposure: 1.0,
    bloom: { strength: 0.25, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.45 }, setState, subs, perFrame });
}
