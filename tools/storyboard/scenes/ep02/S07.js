// S07 (B08 0:14.02-0:15.80, 1.78 s, no voice; B12 0:21.12-0:22.90, 1.78 s): THE BACK WALL'S POINT OF VIEW, out through
// the gap between the coats at Brody in the doorway. Wide lens with a slight fisheye (a barrel pass on the baked frame),
// locked off (the knocks shake it in the edit, not here). One setup, two beats.
// Story: B08 (TEST) a breath of silence, then the back wall knocks right behind the camera: KNOCK (+0.12) ... KNOCK
// (+0.62) ...... KNOCK (+1.57, late). The coats jolt away from the lens on each knock and the hangers rattle; Brody,
// silhouetted in the doorway against Milo's beam, doesn't move: frozen mid-lean, both hands still cupped round his
// mouth (S06's B07 pose, same spot). B12 (ESCALATION) "Brody. It's me. Come closer." (Milo's voice, from behind the
// wall): the same point of view; Brody, back at the coats after S08's thumbs-up, tilts his head at his name and leans
// in, closer to the lens.
// Approved composition: the lens sits at the peephole on the back wall (5.6, 4.75, -8.6), at its height, looking out
// -x and tilted ~24 deg down (screen LEFT = +z = the knob side and the living room; screen RIGHT = -z = the front-door
// side), 100 degrees
// vertical (about 68 across the 9:16 frame) plus a barrel pass (k 0.18) for the slight fisheye. The coats hang right at
// the lens, huge, dark and soft: Brody's orange puffer on frame LEFT, Milo's charcoal parka on frame RIGHT (both nudged
// 0.1 apart on the rod to open the gap), framing a tall gap; through it, the doorway and Brody (head HIGH in the frame:
// y ~480-650 in B08, ~560-830 in B12, clear of the KNOCK captions at x 200-800, y 760-940) and, behind him at his left,
// Milo kneeling in the dark with the phone's LED burning into the lens. Nothing important below y 1450.
// B08 = S07.png (t 0.20, 80 ms after the first knock): the coats mid-jolt, swung out away from the lens; Brody frozen
//   in S06's yell, cheated 0.6 toward the middle of the doorway and turned nearly square on to the lens (S06: yaw 0.4,
//   here 0.3), his cupped hands at his chin so his eyes and grin read over them; a dim figure against the glare (a
//   faint cold kick, bodyK, from the gap fills his t-shirt and arms to match the face key).
// B12 = S07-b12.png (t 1.2): Brody back at the coats, body 3/4 (his shoulders clear the open leaf and the knob-side
//   trim), head turned to the lens and tilted, leaning in (2.9 m from the lens vs 3.9 in B08), his grin lit by the
//   beam's bounce off the closet; Milo standing behind his right shoulder (S08's spot), a dark head in the hallway.
// LIGHT: the key is Milo's cold #f4f7ff phone flashlight. B08: aimed at the lens: its LED (hot core + a wide soft halo
//   in the haze, the only bloom) glares beside Brody's hip and cuts him into a silhouette; it grazes the coats' inner
//   edges; a narrow cold kick off the lit closet catches only his eyes and grin (his hands stay dark). B12: aimed at
//   Brody's back (rim on his shoulder), a soft cold bounce from the gap on his face. Ceiling lights OFF. Fog 0.012.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// MILO (background, backlit by nothing: a dark shape behind his own LED): a young adult man as a blocky toy figure of
//   average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes,
//   thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie, hood down, no print. Black joggers,
//   white socks, no shoes.
//
// ANIMATION PLAN (local frames, 30 fps; events from edit/timeline.json; the 3D camera is LOCKED: the knock shakes are
// added in the edit; focus on Brody's head every frame; Brody never blinks, one face decal)
//  S07a (B08, 53 frames, no voice): clock-tick f0 (edit only), knock-4 f3, knock-5 f18, knock-6 f47 (a beat late,
//    the loudest)
//   KNOCKS  the three coats at the lens jolt AWAY from the lens (out, toward the hallway): full displacement ON the event
//           frame (keyed 0.3 frame early), then a one-sided damped ring (8 Hz, depth 0.5, ~7 frames) back to rest:
//           puffer 0.08 / 0.09 / 0.12 rad (knock-6 the hardest; the parka x0.85, the brown coat x0.6; all <= 0.12 rad).
//           The event frame is the LARGEST displacement of each knock and no frame passes rest (measured, the puffer's
//           inner edge vs rest at 1080 px: f3 +44, f4 +16, f5 +12, f6 +16, f7 +12, f8 +4; f18 +50, f19 +18; f47 +62,
//           f48 +24, f49 +18, f50 +22). The hangers RATTLE on the rod, seen as a
//           small sideways jiggle of the coats that starts at rest ON THE FRAME AFTER the hit (8 Hz sine, 0.12 x the
//           jolt, ~13% of its picture shift: it adds to the ring's first swing and never fights the jolt frame).
//   Brody   FROZEN in S06a's end pose (on his toes, leaning in, hands cupped): breathing only (shallow, 2.8 s).
//   Milo    kneeling behind him, terrified: his phone (the LED glaring into the lens) trembles (9 Hz, ~0.008) and
//           flinches 0.05 up/back ON each knock (ring); the halo and the beam ride with it.
//   START = rest (before knock-4; the approved S07.png is the knock-4 jolt at f6). END = f52, knock-6's ring settling.
//   mb: f3-f6 6, f7-f10 4, f18-f21 6, f22-f25 4, f47-f50 6, f51-f52 4, else 2.
//  S07b (B12, 53 frames) "Brody. It's me. Come closer." (Milo's voice from behind the wall; word apexes "Brody" f1,
//    "Come" f26, "closer" f33); lean-in f26
//   f0-f32  HEAD TURN back to the lens: from looking back over his right shoulder at Milo (head y -1.25) to the lens
//           (-0.5): sine ease over 1.2 s, started across the cut (t -0.15), ends f31, +3 deg overshoot, settled ~f36.
//   f6-f30  the head TILT builds (z 0 -> 0.34, the curious-dog tilt at his name), x -0.02 -> -0.08.
//   f12-f17 lean anticipation (he straightens a hair, 0.14 -> 0.115); f17-f26 the lean-in (0.3 s, eased), APEX ON the
//           event f26 (0.36 = the still's 0.34 + 6% overshoot), settles 0.34 by f31; f30-f36 a small creep on "closer"
//           (+0.02, half of it kept). START: he is still upright at the coats (lean 0.14, looking back), so f0 is wider
//           than the approved S07-b12 (which is the leaned-in END).
//   arms    hang (world-down targets), swinging a little behind the lean (pendulum lag 1.6 Hz).
//   coats   rustle from f26 (his lean stirs them: 0.02-0.03 rad out, slow 1.5 Hz ring).
//   Milo    a dark head behind him: breathing; his phone beam trembles faintly.
//   END = the approved S07-b12 composition (lean 0.35, head y -0.5, tilt 0.34).
//   mb: f0-f12 3 (the turn is fastest), f18-f28 4, else 2.
// params (still mode, render.js): { beat: 'B08'|'B12', tag: ''|'b12', t (local s), barrel (k), report, debug } (+
//   tuning knobs, defaults locked); (animate.js / render_timeline): { segment: 'S07a'|'S07b', seg, dur, fps }
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, nightFill, beamMotes, swingCoat, reachTo, barrel, aimPhone } from '../../lib/ep02-open.js';
import { aimLimb, handPos, limbPoint, kneel, report, debugCamera, glowSprite } from '../../lib/helpers-g4.js';
import { liveBake, breath, swing as swingF } from '../../lib/anim-g4.js';
import { F, ring, rattle, tremble, subframes, settleTail, clamp01, lerp, remap, EASE } from '../../lib/ep02-anim-open.js';

const P = CLOSET.peephole;
const CAM = new THREE.Vector3(5.6, 4.75, -8.6), LOOK = new THREE.Vector3(0.0, 2.4, -8.3); // tilted ~24 deg down: Brody's face sits high (y ~480-650), clear of the KNOCK captions (x 200-800, y 760-940)
const FOV = 100; // vertical (about 68 degrees across the 9:16 frame): the wide lens
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: "The back wall's POV through the coats at Brody in the doorway (locked off, slight fisheye)" };
const KNOCKS = [{ f: 3, amp: 0.08 }, { f: 18, amp: 0.09 }, { f: 47, amp: 0.12 }];
// The hanger rattle: a two-sided damped sine that STARTS AT REST at t0 (keyed 0.3 frame early like the ring), so the
// knock's own frame carries the jolt alone.
const jiggle = (t, t0, { amp = 1, freq = 8, decay = 0.08, lead = 0.3, fps = 30 } = {}) => {
  const d = t - (t0 - lead / fps);
  return d <= 0 || d > decay * 10 ? 0 : amp * Math.exp(-d / decay) * Math.sin(2 * Math.PI * freq * d);
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const arr = (a, d) => (a ? V(...a) : d);

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const seg = params.seg || (params.segment === 'S07b' ? 'b' : params.segment === 'S07a' ? 'a' : (params.tag === 'b12' || params.beat === 'B12') ? 'b' : 'a');
  const b12 = seg === 'b';
  const beat = b12 ? 'B12' : 'B08';
  const animated = !!params.segment;
  const t0 = params.t ?? (b12 ? 1.2 : 0.2); // still mode: the approved stills (B08 t 0.2 = mid-jolt of knock-4; B12 t 1.2)
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: params.fog ?? 0.012, hemi: params.hemi ?? (b12 ? 0.2 : 0.1), env: params.envI ?? (b12 ? 0.18 : 0.08) });
  const apt = buildSet(scene, beat, { ceilingLights: false });
  const ud = apt.userData, coats = ud.coats;

  // ---------------------------------------------------------------- Brody
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  setFace(brody, FACE_VARIANTS.brody);
  { const fm = br.head.getObjectByName('FACE').material; fm.clearcoat = 0.15; fm.roughness = 0.75; } // a matte print: no glint across the grin
  const yaw = params.byaw ?? (b12 ? 0.55 : 0.3); // B08: nearly square on to the lens (S06 had 0.4); B12: body 3/4
  brody.rotation.y = Math.PI / 2 + yaw;
  const fwd = V(Math.cos(yaw), 0, -Math.sin(yaw)), right = V(Math.sin(yaw), 0, Math.cos(yaw));
  const head = V(0, 0, 0);
  // B12 timing
  const LEAN = params.lean ?? 0.34;
  const headTurn = (t) => { // -1.25 -> -0.5 over 1.2 s from t -0.15 (sine ease), +3 deg overshoot settling by ~f36
    const k = clamp01((t + 0.15) / 1.2);
    let y = lerp(-1.25, params.hy ?? -0.5, (1 - Math.cos(Math.PI * k)) / 2);
    const d = t - 1.05; if (d > -0.25) y += -0.052 * Math.sin(Math.PI * clamp01((d + 0.25) / 0.45)) * (d < 0.2 ? 1 : Math.max(0, 1 - (d - 0.2) / 0.1));
    return y;
  };
  const leanAt = (t) => {
    let l = lerp(0.14, 0.115, EASE.inOut(remap(t, F(12), F(17)))); // anticipation: he straightens a hair
    if (t > F(17)) l = lerp(0.115, LEAN * 1.06, EASE.inOut(remap(t, F(17), F(26)))); // the lean-in, arriving ON f26
    if (t > F(26)) l = LEAN + LEAN * 0.06 * (1 - EASE.inOut(remap(t, F(26), F(31))));
    l += 0.02 * EASE.inOut(remap(t, F(30), F(36))) * (1 - 0.5 * EASE.inOut(remap(t, F(36), F(44)))); // the creep on "closer"
    return l;
  };
  function poseBrody(t, anim = animated) {
    brody.position.set(params.bx ?? (b12 ? 1.3 : 1.15), b12 ? 0 : 0.1, params.bz ?? (b12 ? -8.0 : -7.9));
    if (!b12) { // S06 B07's yell, frozen: same spot, same pose (by the knob jamb, up on his toes, leaning in, hands cupped)
      pose(brody, { body: [0.13, 0, 0], head: [-0.12, 0, 0], legL: [0.02, 0, 0.02], legR: [0.02, 0, -0.02] });
      br.body.position.set(0, 0, 0);
      if (anim) breath(brody, t + 0.9, { amt: 0.45, rate: 2.8, seed: 0.4 }); // frozen: breathing only
      brody.updateMatrixWorld(true);
      br.head.getWorldPosition(head);
      const mouth = head.clone().add(V(0, -0.28, 0)).addScaledVector(fwd, 0.62);
      const cupR = mouth.clone().addScaledVector(fwd, 0.55).addScaledVector(right, 0.8).add(V(0, params.cupY ?? -0.45, 0));
      const cupL = mouth.clone().addScaledVector(fwd, 0.55).addScaledVector(right, -0.8).add(V(0, params.cupY ?? -0.45, 0));
      aimLimb(br.armR, cupR, -0.5); aimLimb(br.armL, cupL, 0.5);
    } else { // back at the coats: turning back to the lens, head tilting at his name, leaning in on "Come"
      const lean = anim ? leanAt(t) : LEAN;
      const hy = anim ? headTurn(t) : (params.hy ?? -0.5);
      const tilt = anim ? EASE.inOut(remap(t, F(6), F(30))) : 1;
      pose(brody, { body: [lean, 0, 0], head: [lerp(-0.02, params.hx ?? -0.08, tilt), hy, (params.hz ?? 0.34) * tilt], legL: [0.04, 0, 0.03], legR: [-0.06, 0, -0.03] });
      br.body.position.set(0, 0, 0);
      if (anim) breath(brody, t, { amt: 0.6, rate: 2.6, seed: 1.9 });
      brody.updateMatrixWorld(true);
      br.head.getWorldPosition(head);
      // arms hang (world-down targets), a little back; they swing behind the lean (pendulum lag)
      const lag = anim ? swingF(t, F(26), { amp: 0.22, freq: 1.6, decay: 0.45 }) : 0;
      const shL = limbPoint(br.armL, 0, 0, 0), shR = limbPoint(br.armR, 0, 0, 0);
      aimLimb(br.armL, shL.addScaledVector(fwd, -0.35 - lag).addScaledVector(right, -0.25).add(V(0, -2, 0)), 0.1);
      aimLimb(br.armR, shR.addScaledVector(fwd, -0.35 - lag * 0.9).addScaledVector(right, 0.25).add(V(0, -2, 0)), -0.1);
    }
    brody.updateMatrixWorld(true);
  }
  poseBrody(t0);

  // ---------------------------------------------------------------- Milo, behind Brody in the dark hallway
  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  setFace(milo, b12 ? FACE_VARIANTS.miloDeadpan || FACE_VARIANTS.milo : FACE_VARIANTS.miloScared);
  let PH0; // the phone hand's target (B08) / pose (B12)
  if (!b12) { // kneeling where S06 (B07) had him, his phone held out at chest height, its LED on the peephole
    kneel(milo, { lean: -0.05 });
    milo.rotation.y = Math.PI / 2 + (params.myaw ?? 0.05);
    milo.position.x = params.mx ?? -1.3; milo.position.z = params.mz ?? -10.3;
    scene.updateMatrixWorld(true);
    PH0 = arr(params.phone, V(0.0, 1.95, -9.95));
    reachTo(milo, mr.armR, PH0, { twist: 0.2 });
    aimLimb(mr.armL, limbPoint(mr.armL, 0, 0, 0).add(V(0.3, -2, -0.2)), 0);
  } else { // standing where S08 has him (-1.6, -6.4), the phone low in his right hand, its LED on Brody
    milo.rotation.y = Math.PI / 2 + (params.myaw ?? -0.15);
    milo.position.set(params.mx ?? -1.6, 0, params.mz ?? -6.4);
    pose(milo, { head: [0, -0.1, 0] });
    scene.updateMatrixWorld(true);
    const mf = V(Math.cos(-0.15), 0, Math.sin(0.15));
    PH0 = limbPoint(mr.armR, 0, 0, 0).addScaledVector(mf, 0.9).add(V(0, -1.8, 0));
    aimLimb(mr.armR, PH0, 0.2);
    aimLimb(mr.armL, limbPoint(mr.armL, 0, 0, 0).add(V(0, -2, 0)), 0);
  }
  scene.updateMatrixWorld(true);
  const MROOT = milo.position.clone(), MBODY = mr.body.position.clone(), MHEAD = mr.head.rotation.clone();
  const knockJerk = (t) => { let j = 0; for (const k of KNOCKS) j += ring(t, F(k.f), { amp: k.amp / 0.08, freq: 7, decay: 0.09 }); return j; };
  function poseMilo(t) {
    if (!animated) return;
    milo.position.copy(MROOT); mr.body.position.copy(MBODY); mr.head.rotation.copy(MHEAD); // (breath is additive)
    breath(milo, t + 0.4, { amt: b12 ? 0.6 : 0.9, rate: b12 ? 2.9 : 2.0, seed: 2.2 });
    const tr = tremble(t, b12 ? 41 : 17, 9).multiplyScalar(b12 ? 0.004 : 0.008);
    const target = PH0.clone().add(tr);
    if (!b12) target.add(V(-0.03, 0.05, 0).multiplyScalar(knockJerk(t))); // flinches up/back on each knock
    milo.updateMatrixWorld(true);
    aimLimb(mr.armR, target, b12 ? 0.2 : 0.2);
    milo.updateMatrixWorld(true);
  }
  poseMilo(t0);
  const phoneLed = () => handPos(mr.armR, -0.12);

  // ---------------------------------------------------------------- light
  const aimFor = () => (b12 ? head.clone().add(V(0.8, -0.6, -0.4)) : P.clone());
  poseBrody(1.2, false); // the B12 beam aim is fixed on the still's pose (Milo does not track Brody's lean)
  const AIM = aimFor();
  poseBrody(t0);
  const phone = phoneAt(scene, phoneLed(), AIM, { intensity: 1.4 });
  const fl = flashlightRig(scene, phone, { target: AIM, intensity: params.flash ?? 30, angle: 0.36, penumbra: 0.8, spill: 0.25, cone: true, coneOpts: { radius: 0.45, strength: params.cone ?? 0.1, length: 2.0 } });
  // the LED's glare in the haze, straight down the beam into the lens: a soft halo that Brody (in front of it) cuts
  // into a silhouette
  const halo = glowSprite(scene, fl.ledPos.clone(), { size: params.halo ?? (b12 ? 0.1 : 9), color: 0xdfe8ff, strength: params.haloS ?? 0.22 });
  halo.visible = !b12;
  const core = glowSprite(scene, fl.ledPos.clone().add(V(0.12, 0, 0)), { size: params.core ?? 0.7, color: 0xf4f7ff, strength: 1.6 }); // the LED's hot core
  core.visible = !b12;
  // the beam's cold bounce off the coats and the white closet onto Brody's front (very faint: he reads as a silhouette)
  const bounce = new THREE.RectAreaLight(0xb8c8ee, params.bounce ?? (b12 ? 0.6 : 0), b12 ? 2.0 : 0.8, b12 ? 3.0 : 1.6);
  bounce.position.set(b12 ? 4.4 : 5.0, b12 ? 4.6 : 4.5, -8.6); bounce.lookAt(head); scene.add(bounce); // in the gap, in front of the coats
  // B08: a narrow cold kick off the lit closet on his eyes only (his hands, off its axis, stay in silhouette)
  const eyeK = new THREE.SpotLight(0xc4d2f2, params.eyes ?? (b12 ? 0 : 7), 12, params.eyeA ?? 0.2, 1.0, 1.2);
  eyeK.position.set(5.3, 4.9, -8.6); eyeK.target.position.copy(head).add(V(0, 0.02, 0)); scene.add(eyeK, eyeK.target);
  // B08: the same cold kick, fainter, on his cupped hands and t-shirt, so his body reads as a dim figure (not a black
  // board) under the lit face; a narrow cone from the gap, so the coats at the lens stay dark
  const bodyK = new THREE.SpotLight(0xc4d2f2, params.bodyK ?? (b12 ? 0 : 3.5), 12, params.bodyA ?? 0.3, 1.0, 1.2);
  bodyK.position.set(5.3, 4.6, -8.6); bodyK.target.position.copy(br.torso.getWorldPosition(new THREE.Vector3())).add(V(0, 0.35, 0)); scene.add(bodyK, bodyK.target);
  nightFill(scene, { fillPos: V(-2.5, 6.4, -5.0), fillAt: head.clone(), fill: params.fill ?? 0.25, rimPos: V(-1.6, 8.4, -11.4), rimAt: head.clone(), rim: params.rim ?? 14 });
  finishSet(scene, env);
  for (const c of [coats.milo, coats.brody, coats.brown]) c.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) { if (m.roughness !== undefined) m.roughness = Math.max(m.roughness, 0.8); if (m.clearcoat) m.clearcoat = 0; } });
  if (params.nocoats) for (const c of [coats.milo, coats.brody, coats.brown]) c.visible = false;

  // ---------------------------------------------------------------- the coats at the lens
  const oldJolt = (tt) => { // the step-3 still's jolt curve (still mode only, so S07.png re-renders unchanged)
    let a = 0;
    for (const k of [0.12, 0.62, 1.57]) { const d = tt - k; if (d >= 0) a += (params.jolt ?? 0.18) * Math.exp(-d * 5.5) * Math.sin(Math.min(d * 26, Math.PI / 2) + d * 9); }
    return a;
  };
  function coatState(tt) {
    let out = 0, along = 0, slide = 0;
    if (!b12) {
      if (!animated) out = oldJolt(tt);
      else for (const k of KNOCKS) { // full ON the event frame, one-sided damped ring (never past rest), hanger rattle
        out += ring(tt, F(k.f), { amp: k.amp, freq: 8, decay: 0.13, depth: params.kDepth ?? 0.5, life: 9 });
        along -= jiggle(tt, F(k.f + 1), { amp: k.amp * (params.kAlong ?? 0.12), freq: 8, decay: 0.08 }); // (- = the
        // puffer's inner edge moves the same way as the jolt on the jiggle's first swing)
      }
    } else if (animated) { // his lean stirs them a little
      out = swingF(tt, F(26), { amp: 0.025, freq: 1.5, decay: 0.5 }); along = swingF(tt, F(27), { amp: 0.012, freq: 1.3, decay: 0.6 });
    }
    swingCoat(coats.brody, { out: out * 1.0, along, slide: (params.ps ?? 0.1) + slide });
    swingCoat(coats.milo, { out: out * 0.85, along: -along * 0.9, slide: (params.pk ?? -0.1) - slide * 0.8 });
    swingCoat(coats.brown, { out: out * 0.6, along: along * 0.5 });
  }

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 120);
  camera.position.copy(arr(params.cam, CAM)); camera.lookAt(arr(params.look, LOOK)); camera.updateMatrixWorld(true);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), AIM, { n: 90, box: [[0.2, 4.4], [2.4, 6.0], [-9.8, -7.4]], angle: 0.4, size: [0.006, 0.016], opacity: 0.5 });
  const LED0 = fl.ledPos.clone(), HALO0 = halo.position.clone(), CORE0 = core.position.clone();
  function setState(tt) {
    coatState(tt);
    poseBrody(tt); poseMilo(tt);
    if (animated) { // the phone rides Milo's hand; the LED glare with it
      aimPhone(phone, phoneLed(), AIM);
      fl.update(AIM);
      const d = fl.ledPos.clone().sub(LED0);
      halo.position.copy(HALO0).add(d); core.position.copy(CORE0).add(d);
    } else fl.update();
    bounce.lookAt(head);
    mupd((b12 ? 21.12 : 14.02) + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  let live = null;
  setState(t0);
  report(params, camera, W, H, { head, shL: limbPoint(br.armL, 0, 0, 0), shR: limbPoint(br.armR, 0, 0, 0), handL: handPos(br.armL, 0), handR: handPos(br.armR, 0), led: fl.ledPos, milo: mr.head.getWorldPosition(new THREE.Vector3()), puffer: limbPoint(coats.brody, 0, -1.5, 0), parka: limbPoint(coats.milo, 0, -1.5, 0), brown: limbPoint(coats.brown, 0, -2, 0) });
  const dbg = debugCamera(scene, params, W, H, head, camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { fps, bokeh: { focus: camera.position.distanceTo(head), aperture: params.ap ?? 0.0012, maxblur: 0.012 }, bloom: { strength: 0.6, radius: 0.55, threshold: 0.9 } });
  barrel(live, params.barrel ?? 0.18);
  const MB = b12 ? [[0, 12, 3], [18, 28, 4]] : [[3, 6, 6], [7, 10, 4], [18, 21, 6], [22, 25, 4], [47, 50, 6], [51, 52, 4]];
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.6 }, exposure: params.exp ?? 1.25,
    update(t) {
      const tt = animated ? t : t0;
      live.frame(tt, setState, params.mb ?? (animated ? subframes(tt, MB, fps, 2) : (b12 ? 1 : 3)));
    },
  };
}
