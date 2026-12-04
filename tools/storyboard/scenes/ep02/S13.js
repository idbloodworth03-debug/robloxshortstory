// S13 (Part 2 story v2; B14 after the black (2.71 s -> 4.57 s, 'So I keep my mouth shut.') and B19 0 -> 2.986 s (cut on
// 'If' to S12)): MEDIUM on Milo in the pitch dark ('dark' ambient), sitting on the hall floor with his back against the
// coat-hook wall, the open closet beside him. A local three.js storyboard mockup (not AI output).
// Composition (review fix: near-frontal, as REF-V2-MILO-HANDS-front; was ~18 degrees off his front from the living-room
// end): the lens stands in the open closet's doorway (3.3, 4.4, -9.4), a little above his eye level, almost square to
// his front, so both arms come straight at the lens, foreshortened, and the hands meet over his mouth on his centre
// line. Milo centred and whole (head ~(554, 893) of 1080x1920; his raised knees end ~y 1620, clear of the caption
// band); the closet's louvered leaf, swung out across the hall, is a cold strip down the right edge (x ~930+); the
// coat-hook wall behind him, the hems of the hanging coats above his head at the top right (dim: the dark fill keeps
// them low so the red and dark-green blocks don't read as a flag). Brody is NOT in the hall (asleep on the couch).
// POSE (review fix): curled up: his torso pitched ~10 degrees forward about the hips (LEAN_FWD 0.17), his rigid legs
// raised off the floor toward his chest (KNEES 0.42: knees up), arms forward and in. Socks dimmed (sockAlbedo 0.3, matte
// cloth) so they don't flare in the dark; hair matte (matteHair).
// FRAMES (stills; params.tag):
//   ''     S13.png      B14 t 3.2 (between 'So' and 'shut'): the hands rising, together under his chin (k 0.56), still
//                       his worried decal, eyes on the dark closet where the beam was.
//   'end'  S13-end.png  B19 t 2.9 (just before the cut on 'If'): both hands clamped over his mouth (k 1, the scared
//                       decal: eyes wide above the hands).
// MOTION PLAN (step 4, as built; edit/timeline.json wins over the plan below it; local t = frame / 30 of each clip):
//   camera   LOCKED OFF (both uses), never shaken; the focus follows his head.
//   S13a     (B14, 57 frames from 48.167 s = B14 2.687; beat t = local + 2.687). f0 = the cut out of the black, one
//            frame before 'So': arms forward on his knees, the worried decal, eyes on the dark closet where the beam was;
//            a fast, shallow scared breath (1.5 s cycle).
//            f2 (hands-rise, 0.067): both hands start up (a Hermite on the eased progress e: 0 at f2, 0.665 at f15 =
//            the approved S13 still at B14 3.2 (k 0.5625), 1 at f29, still moving when they land). 2 sub-frames f2-f27.
//            f25 (fix pass, was f18 'mouth'): the decal swaps to scared (eyes wide) as the rising hands reach his mouth,
//            so the mouth change hides behind them (after the S13 still, which keeps the worried decal at k 0.56; the
//            old plan's swap at k 0.5 would change that approved frame).
//            0.60-0.95: his head comes square to the lens (from the closet look) as the hands arrive.
//            f29 (hands-clamp, 0.953 = 'shut'): CONTACT: the hands land over his mouth; the push carries his upper
//            body and head back 0.035 rad (the 3-8% overshoot) settling by ~f38. 3 sub-frames f27-f33.
//            then held: a smaller breath only (the S13-end pose).
//   S13b     (B19, 89 frames from 64.867 s; beat t = local - 0.003): the S13-end pose (hands clamped, eyes wide, head
//            square), DEAD STILL but for a slow, shallow held breath (2.6 s cycle, zero at f87 = the approved S13-end
//            still at B19 2.90). No head turn (timeline.json: the script says he doesn't move).
// MOTION PLAN (step 3 plan, kept for reference; B14 local seconds):
//   camera   LOCKED OFF (both uses), never shaken.
//   B14      the shot starts on 'So' (2.71, out of the black [0.3, 2.71]); the hands rise 2.75-3.55 (HANDS_UP, EASE.inOut)
//            and are clamped over his mouth by 'shut' (3.64); the decal swaps to scared at k 0.5; then held, a small
//            breath only.
//   B19      held: both hands over his mouth, eyes wide; on the first word his eyes flick toward the living-room end
//            (the bedroom door, off frame left, his right) as a head turn of ~0.15 rad, then hold.
// LIGHT: the 'dark' ambient only (darkAmbient: a faint cold soft fill from above and behind the lens; no lamp, no phone
//   light, no beam). Review fix (dark continuity): fill 0.6 / hemi 0.16, so the wall behind him sits at the dark
//   section's common level (mid-tone luma ~32, as the door in S01/S11/S12). The dead propped phone lies on the floor in
//   front of him, off frame bottom left (not a story point here).
// CHARACTER LOCKS (figures.js makeMilo): warm tan skin, messy black hair with a short fringe, charcoal hoodie (hood
//   down), black joggers, white socks, no shoes; the worried decal, the scared decal from k 0.5.
// params (still mode): { tag, beat, t, k, cam, look, fov, lean, knees, sock, fill, hemi, at, fog, exposure, ap, yaw, report }
import * as THREE from 'three';
import { setupState, proppedPhoneRig, miloHandsOverMouth, matteHair, sockAlbedo, PHONE_PROP } from '../../lib/ep02v2-set.js';
import { remap } from '../../lib/anim-g4.js';
import { setV2, darkLook, miloOnFloor, matteFace, lookAt, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';
import { setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { segOf, hermite, frameOf, subFrames, breatheUpper, lerp, clamp01, EASE } from '../../lib/ep02v2-anim-g3.js';

const CAM = V(3.3, 4.4, -9.4), LOOK = V(-2.9, 2.6, -10.0), FOV = 66; // review fix: near-frontal (was (3.2, 3.8, -8.0), ~18 deg off)
const HANDS_UP = [2.75, 3.55];               // B14 local s: from just after 'So' (2.71) to clamped before 'shut' (3.64)
const LEAN_FWD = 0.17;                       // review fix: his torso pitched ~10 degrees forward, curled over his knees
const KNEES = 0.42;                          // review fix: knees up: the rigid legs raised off the floor toward his chest
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'medium on Milo on the hall floor in the dark, the open closet beside him, hands over his mouth (locked off)' };

export default async function ({ W, H, params, renderer }) {
  if (segOf(params).anim) return animate({ W, H, params, renderer });
  const end = params.tag === 'end' || !!params.end;
  const beat = params.beat || (end ? 'B19' : 'B14');
  const t = params.t ?? (end ? 2.9 : 3.2);
  const s = setupState('S13', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene);
  const r = milo.userData.rig;
  { // curled up: torso forward about the hips (sitOnFloor's hip pivot), legs raised (knees up)
    const lean = -(params.lean ?? LEAN_FWD), kn = params.knees ?? KNEES;
    r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
    r.legL.rotation.x = -Math.PI / 2 + lean - kn; r.legR.rotation.x = -Math.PI / 2 + lean - kn;
    r.armR.rotation.set(-0.9, 0, 0.1); r.armL.rotation.set(-0.9, 0, -0.1); // the arms rest forward on the knees (before the hands come up)
    milo.updateMatrixWorld(true);
  }
  if (!end) lookAt(milo, V(3.6, 3.4, -9.0), { maxPitch: 0.3 });          // B14: at the dark closet where the beam was
  const k = params.k ?? (end ? 1 : remap(t, ...HANDS_UP)); // (miloHandsOverMouth eases it)
  const hands = miloHandsOverMouth(milo, { k, ...(end ? {} : { face: null }) }); // B14 start: still his worried decal
  if (end && params.yaw) { r.head.rotation.y = params.yaw; milo.updateMatrixWorld(true); }
  matteFace(milo); matteHair(milo); sockAlbedo(milo, params.sock ?? 0.3);
  proppedPhoneRig(scene, { cone: false }).setOn(0);                         // the dead propped phone on the floor

  const head = r.head.getWorldPosition(V(0, 0, 0));
  const dl = darkLook(renderer, scene, { camera, at: params.at ? V(...params.at) : head.clone().add(V(0, -0.5, 0)), fill: params.fill ?? 0.6, hemi: params.hemi ?? 0.16, fog: params.fog ?? 0.012 });
  dl.finish();

  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, k, gap: +hands.gap.toFixed(3), px: pixels(camera, W, H, {
    head, phone: PHONE_PROP.base.clone().add(V(0, 0.4, 0)), leafEdge: V(0.68, 3.0, -10.45), frontDoor: V(0, 4, -14), feet: V(-0.7, 0.3, -10.0),
  }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: head, aperture: params.ap ?? 0.0004, exposure: params.exposure ?? 1.25 });
}

// ============================================================================================ animation (step 4)
// S13a (B14) and S13b (B19), from edit/timeline.json. Built once (the still mode's set-up), then each frame re-poses Milo
// from his base pose: a pure function of local t (see MOTION PLAN).
const A = { rise: 2, still: 15, face: 25, clamp: 29 };               // S13a frames (fix pass: the scared swap f18 -> f25, under the rising hands)
// e = the hands' eased progress (miloHandsOverMouth eases its k with EASE.inOut; we drive e directly and invert that
// ease): moving from f2, 0.665 at f15 (= EASE.inOut(0.5625), the S13 still's remap(3.2, 2.75, 3.55)), and still
// travelling when they land on f29 (the clamp: a slap over the mouth, stopped by the face).
const E_KEYS = [[A.rise / 30, 0, 0.3], [A.still / 30, EASE.inOut(0.5625), 1.5], [A.clamp / 30, 1, 0.5]];
const invInOut = (e) => (e < 0.5 ? Math.cbrt(e / 4) : 1 - Math.cbrt(2 * (1 - e)) / 2);
const B_STILL = 87;                                                   // S13b frame of the S13-end still (B19 2.90)

async function animate({ W, H, params, renderer }) {
  const seg = segOf(params).seg || 'a';
  const beat = seg === 'b' ? 'B19' : 'B14';
  const s = setupState('S13', { beat, t: seg === 'b' ? 2.9 : 3.2 });
  const scene = new THREE.Scene();
  setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 100);
  camera.position.copy(CAM); camera.lookAt(LOOK); camera.updateMatrixWorld(true);
  const milo = miloOnFloor(scene);
  const r = milo.userData.rig;
  { // curled up (as the still mode)
    const lean = -LEAN_FWD, kn = KNEES;
    r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean));
    r.legL.rotation.x = -Math.PI / 2 + lean - kn; r.legR.rotation.x = -Math.PI / 2 + lean - kn;
    r.armR.rotation.set(-0.9, 0, 0.1); r.armL.rotation.set(-0.9, 0, -0.1);
    milo.updateMatrixWorld(true);
  }
  const look = lookAt(milo, V(3.6, 3.4, -9.0), { maxPitch: 0.3 });  // B14: at the dark closet where the beam was
  r.head.rotation.set(0, 0, 0);
  const B0 = { body: [r.body.position.clone(), r.body.rotation.x], legs: [r.legL.rotation.x, r.legR.rotation.x], head: r.head.position.clone(),
    torso: r.torso.position.clone(), arms: [r.armR.position.clone(), r.armL.position.clone()] };
  const qRest = [new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, 0, 0.1)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, 0, -0.1))];
  miloHandsOverMouth(milo, { k: 0, face: null });                     // records the base positions (r.base) on the rest pose
  matteFace(milo); matteHair(milo); sockAlbedo(milo, 0.3);
  proppedPhoneRig(scene, { cone: false }).setOn(0);
  const headAt = (k) => { // the head position the still mode measured its dark fill at (the still's k)
    r.armR.quaternion.copy(qRest[0]); r.armL.quaternion.copy(qRest[1]);
    miloHandsOverMouth(milo, { k, face: null }); return r.head.getWorldPosition(V(0, 0, 0));
  };
  const head0 = headAt(seg === 'b' ? 1 : 0.5625);
  const dl = darkLook(renderer, scene, { camera, at: head0.clone().add(V(0, -0.5, 0)), fill: 0.6, hemi: 0.16, fog: 0.012 });
  dl.finish();

  const setState = (tt) => {
    const fr = frameOf(tt);
    // base pose
    r.body.position.copy(B0.body[0]); r.legL.rotation.x = B0.legs[0]; r.legR.rotation.x = B0.legs[1];
    r.torso.position.copy(B0.torso); r.armR.position.copy(B0.arms[0]); r.armL.position.copy(B0.arms[1]);
    r.armR.quaternion.copy(qRest[0]); r.armL.quaternion.copy(qRest[1]);
    let k = 1, rec = 0, wLook = 0, br = { amt: 0.35, rate: 2.6, anchor: B_STILL / 30 };
    if (seg !== 'b') {
      k = invInOut(clamp01(hermite(E_KEYS, tt)));
      const d = tt - (A.clamp - 0.35) / 30;                            // the contact, keyed 0.35 frame early
      rec = d < 0 ? 0 : Math.sin(Math.min(1, d / 0.05) * Math.PI / 2) * Math.exp(-Math.max(0, d - 0.05) / 0.09);
      wLook = 1 - clamp01(hermite([[0.6, 0, 0], [0.95, 1, 0]], tt));
      const after = clamp01((tt - A.clamp / 30) / 0.4);
      br = { amt: lerp(0.8, 0.45, after), rate: 1.5, anchor: A.still / 30 };
    }
    // the clamp's push: upper body and head back a hair, about the hips (the legs stay put)
    const lean = B0.body[1] - 0.035 * rec;
    r.body.rotation.x = lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), -2 * Math.sin(lean));
    r.legL.rotation.x = B0.legs[0] + 0.035 * rec; r.legR.rotation.x = B0.legs[1] + 0.035 * rec;
    r.head.rotation.set(look.pitch * wLook - 0.03 * rec, look.yaw * wLook, 0);
    milo.updateMatrixWorld(true);
    miloHandsOverMouth(milo, { k, face: null });
    setFace(milo, seg === 'b' || fr >= A.face ? FACE_VARIANTS.miloScared : FACE_VARIANTS.milo);
    breatheUpper(milo, tt, br);
    milo.updateMatrixWorld(true);
    if (job.live.bokehPass) job.live.bokehPass.uniforms.focus.value = camera.position.distanceTo(r.head.getWorldPosition(V(0, 0, 0)));
  };
  const job = shotBake(renderer, scene, camera, W, H, { focus: head0, aperture: 0.0004, exposure: 1.25 });
  const SUBS = seg === 'b' ? [] : [[0.05, 0.9, 2], [0.9, 1.1, 3]];
  job.update = (t) => job.live.frame(t, setState, params.sub ?? subFrames(t, SUBS));
  return job;
}
