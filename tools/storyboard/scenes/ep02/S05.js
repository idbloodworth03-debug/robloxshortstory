// S05 (B06 0:10.03-0:12.39, 71 frames = 2.367 s): MEDIUM from the hallway at an angle on Brody frisking the coats,
// static (comedy: the camera is locked off).
// Story: B06 "My roommate's frisking coats for his driver." (V.O.) Brody, barefoot, frisks the coats one by one like a
// bouncer: arms out, patting each one down, peeking into pockets, even the old brown one. The name tag
// 'BRODY - SURVIVAL SKILLS: -1' is a 2D overlay (not in the 3D); the dark hallway wall above-left of him is free for it.
// Composition: the lens looks across the hallway, nearly square on to the open closet, from just behind the hallway's
// LEFT wall (x -9; NEAR clips the wall) at about chest height, a little toward the living room (we look +x and a little
// -z: screen RIGHT = +z, the knob side / living room; screen LEFT = -z, the front-door side, where the open slatted leaf
// stands at the frame's left edge). Through the opening: the shelf, the rod, Milo's charcoal parka (hinge side, left),
// the old brown coat on its back-wall hook behind it, Brody's bright orange puffer (knob side, right). Brody stands in
// the doorway's knob half, side-on to us and turned three-quarters to the coats (we see his LEFT side), head in the
// upper middle (y ~800-900); nothing important below y 1450 (his shorts and legs); hands above y ~1130.
// START (S05.png): his own puffer: yanked out on its hanger (swung out toward the hallway, slid along the rod to the
//   gap), patted down with both block palms, grinning back over his shoulder at Milo.
// END (S05-end.png, set state): the puffer hangs home, Milo's parka is shoved aside on its hanger (hem swung toward the
//   puffer), which uncovers the old brown coat on its back-wall hook (Milo's beam follows: the brown wool is lit).
//   Pose deviation (timeline): the boing at f61 has him POP back out of the coats empty-handed, so the last frame shows
//   him popped upright, empty hands flung out level at chest height in a 'nothing!' spread, chin up, grinning back at
//   Milo (the still had his hand in the pocket). Step-4 fix: the earlier low shrug put his near forearm and hand
//   across the caption band (y 940-1470) under B06's last caption; both arms are now level, above the band.
// B5 cheats: the lens sits 5.4 behind the hallway's left wall (wild wall, clipped by NEAR) to get a medium on a 9:16
// frame. The coats swing / slide on their hangers (hooks stay put).
// LIGHT: Milo's cold #f4f7ff phone flashlight from the hinge end of the hallway (Milo kneels there, off frame left),
// aimed at the coat Brody is frisking (the puffer, then the parka, then the brown coat's pocket); its cold bounce off
// the white closet back onto Brody; faint cold night fill from the living room, a cold rim from the front-door end.
// Ceiling lights OFF. Fog 0.012. DoF on his head.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// PROPS: Milo's charcoal parka (hinge side), Brody's bright orange puffer (knob side), the old brown wool coat on the
//   back-wall hook behind the parka (CLOSET.coats).
//
// ANIMATION PLAN (local frames, 30 fps; events from edit/timeline.json; camera LOCKED OFF; focus on his head every frame)
//   A PAT = keyed hand poses on the coat (re-evaluated every frame, so the palm rides the moving coat): lift (f-4),
//   draw back (f-1.2, the anticipation), SLAM into contact ON the event frame (EASE.in, accelerating), rebound (f+2.2,
//   EASE.out) to a hover (f+5); the coat jolts away from the hand ON that frame (one-sided ring, 8 Hz, ~6 frames) and
//   its hanger clacks (a two-sided 11 Hz rattle along the rod). Between pats the hands travel on eased keys (no pops).
//   f0-f22   the puffer (yanked out, as the start still); he grins back over his shoulder at Milo (head held at 1.35)
//     f3  pat-1  RIGHT palm on the puffer's chest
//     f13 pat-2  LEFT palm low on its belly
//     f21 pat-3  RIGHT palm on its lower chest
//   f14-f50  head turn back to the coats (1.2 s, sine ease, 3 deg overshoot), 1.35 -> 0.30 rad.
//   f22-f30  he lets the puffer swing home (swing + 6% overshoot, settled ~f40) and sidesteps toward the parka
//            (root 0.7 toward the hinge side: right foot f23-f27, left foot f26-f30; planted feet pinned, the hips drop
//            to keep both soles on the boards).
//     f31 pat-4  RIGHT palm on the parka's chest
//     f39 pat-5  LEFT palm on the parka's hem
//   f40-f47  LEFT hand shoves the parka along the rod (EASE.out, 5% overshoot) uncovering the brown coat; second
//            sidestep (right foot f40-f44, left f43-f47); the beam follows onto the brown coat.
//     f48 pocket  RIGHT hand DIVES into the brown coat's pocket: drawn back f43-f45 (anticipation), in ON f48 (on
//            "driver"), the brown coat jolts; f48-f56 rummage (small hand jiggle, the coat twitches), he leans in to peek.
//   f57-f60  dead still (comic hold: nothing in there). No breathing.
//     f61 boing  POP: full displacement ON f61: the hand yanks out, the body snaps upright and back (lean 0.14 ->
//            -0.06, springs to -0.01), both empty hands fly out LEVEL at chest height in a 'nothing!' spread (his
//            right arm forward = screen left; his left arm back and well away from the lens = screen right,
//            foreshortened so the hand stays inside x 916); both stay under his chin so the grin reads, never toward
//            the lens, never across his face, and every hand stays ABOVE the caption band (y 1150-1270) through
//            f61-f70 while B06's last caption is up (only the near sleeve's rounded corner grazes y ~1150-1170 over
//            the yellow torso). The head pops round toward Milo, chin up in a 'ha!' (0.3 -> 0.95 rad, x -0.2, a
//            cartoon snap, deliberately faster than a head turn), then a springy 4.5 Hz ring (~8 frames) settles to
//            the hold. f66-f70 held (light breathing only).
//   light: Milo's beam stays at 28 throughout (f43 shows a one-frame specular glint as his left forearm turns through
//            the beam: toy plastic).
//   breathing: calm (3.2 s) through the frisk, off f57-f60.
//   blinks: none (Brody never blinks). decals: the one Brody face, no swaps.
//   mb: pats te-3..te+2 4; sidesteps 3; shove/dive f40-f49 4; pop f60-f63 8, f64-f68 4; else 2.
// params (still mode): { tag: ''|'end', t (local s) }; (animate.js) { segment: 'S05', dur, fps } (+ tuning knobs)
import * as THREE from 'three';
import { makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, nightFill, beamMotes, swingCoat, poolEnv, litBrass } from '../../lib/ep02-open.js';
import { aimLimb, handPos, limbPoint, report, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake, breath, EASE, remap, clamp01, lerp, swing as swingF } from '../../lib/anim-g4.js';
import { F, ring, rattle, tremble, subframes, footAt, plantLeg, settleTail, screenBox, meshBoxes } from '../../lib/ep02-anim-open.js';

const CAM = new THREE.Vector3(-9.0, 5.6, -6.6), LOOK = new THREE.Vector3(3.0, 4.3, -8.1);
const FOV = 40, NEAR = 6.5; // the lens stands behind the hallway's left wall (x -3.6..-3.95); NEAR clips the wall away
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'Medium across the hallway, near square on: Brody frisking the coats (static)' };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PATS = [3, 13, 21, 31, 39], POCKET = 48, BOING = 61;
const ROOTS = [{ p: V(2.2, 0, -6.9), yaw: 1.3 }, { p: V(2.7, 0, -7.4), yaw: 1.38 }, { p: V(3.2, 0, -7.9), yaw: 1.45 }];
const STEP1 = [F(23), F(30)], STEP2 = [F(40), F(47)];

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const animated = !!params.segment;
  const tStill = params.t ?? (params.tag === 'end' ? 2.2 : 0.25);
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0.012, hemi: 0.24, env: 0.2 });
  const apt = buildSet(scene, 'B06', { ceilingLights: false });
  const ud = apt.userData, coats = ud.coats;

  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  setFace(brody, FACE_VARIANTS.brody);
  const LEG = 2.0 * 1.08;

  // ---------------------------------------------------------------- the coats over time
  function coatState(t) {
    // the puffer: yanked out (start), let go at f22 -> swings home with an overshoot; jolts on its three pats
    const home = EASE.inOut(remap(t, F(22), F(30)));
    const tail = t > F(30) ? swingF(t, F(30), { amp: 0.06, freq: 1.3, decay: 0.3 }) : 0;
    let pOut = lerp(0.55, 0, home) - tail, pAlong = lerp(-0.1, 0.08, home), pSlide = lerp(-0.5, 0.1, home);
    for (const f of PATS.slice(0, 3)) { pOut -= ring(t, F(f), { amp: 0.05, freq: 8, decay: 0.09 }); pAlong += rattle(t, F(f), { amp: 0.025, freq: 11, decay: 0.06 }); }
    // the parka: two pats, then shoved along the rod (EASE.out + 5% overshoot), uncovering the brown coat
    const sh = remap(t, F(40), F(47));
    const shk = t < F(47) ? EASE.out(sh) : settleTail(t, F(47), { over: 0.05, settle: 0.3 });
    let kAlong = 0.5 * shk, kOut = 0.1 * shk, kSlide = 0.2 * clamp01(shk);
    for (const f of PATS.slice(3)) { kOut -= ring(t, F(f), { amp: 0.045, freq: 8, decay: 0.09 }); kAlong += rattle(t, F(f), { amp: 0.02, freq: 11, decay: 0.06 }); }
    // the brown coat: the dive jolts it, the rummage twitches it, the yank-out tugs it
    let bOut = -ring(t, F(POCKET), { amp: 0.035, freq: 8, decay: 0.1 }) + ring(t, F(BOING), { amp: 0.05, freq: 7, decay: 0.12 });
    let bAlong = t > F(POCKET) && t < F(57) ? 0.012 * tremble(t, 9, 6).x * Math.sin(Math.PI * remap(t, F(POCKET), F(57))) : 0;
    bAlong += rattle(t, F(BOING), { amp: 0.02, freq: 9, decay: 0.07 });
    swingCoat(coats.brody, { out: pOut, along: pAlong, slide: pSlide });
    swingCoat(coats.milo, { out: kOut, along: kAlong, slide: kSlide });
    swingCoat(coats.brown, { out: bOut, along: bAlong });
  }

  // ---------------------------------------------------------------- feet (solved once: start, middle, end stances)
  const stance = (r, legs) => { // the soles for root r with the approved leg splay
    brody.position.copy(r.p); brody.rotation.y = Math.PI / 2 + r.yaw; br.body.rotation.set(0, 0, 0); br.body.position.set(0, 0, 0);
    br.legL.rotation.set(...legs[0]); br.legR.rotation.set(...legs[1]); brody.updateMatrixWorld(true);
    const s = (leg) => { const p = handPos(leg, 0); p.y = 0; return p; };
    return { L: s(br.legL), R: s(br.legR) };
  };
  const S0 = stance(ROOTS[0], [[0.04, 0, 0.03], [-0.04, 0, -0.03]]);
  const S1 = stance(ROOTS[1], [[0.04, 0, 0.03], [-0.05, 0, -0.03]]);
  const S2 = stance(ROOTS[2], [[0.04, 0, 0.03], [-0.06, 0, -0.03]]);
  const stepsR = [[F(23), F(27), S1.R], [F(40), F(44), S2.R]], stepsL = [[F(26), F(30), S1.L], [F(43), F(47), S2.L]];

  // ---------------------------------------------------------------- body (pure function of t)
  const shoulder = (arm) => limbPoint(arm, 0, 0, 0);
  // Each hand follows KEYED POSES (frame, point on a coat at time t, ease into it); the points ride the coats (they are
  // re-evaluated every frame), so the hand stays on a moving coat. A pat = lift (k .6), draw back (k 1, the
  // anticipation), SLAM into contact ON the event frame (k 0, EASE.in: accelerating), rebound (EASE.out) to a hover.
  // k = how far the palm is drawn back off the coat (toward Brody and up).
  const away = (coat, x, y, z, k) => limbPoint(coat, x, y + 0.35 * k, z + 0.55 * k);
  const pt = (coat, x, y, z, k) => () => away(coat, x, y, z, k);
  const keyed = (t, keys) => {
    const f = t * fps;
    if (f <= keys[0][0]) return keys[0][1]();
    for (let n = 1; n < keys.length; n++) {
      const [f1, p1, e = EASE.inOut] = keys[n];
      if (f <= f1) { const [f0, p0] = keys[n - 1]; return p0().lerp(p1(), e(remap(f, f0, f1))); }
    }
    return keys[keys.length - 1][1]();
  };
  const pat = (f, c, x, y, z, rest = 0.3) => [ // the five keys of one pat around contact frame f
    [f - 4, pt(c, x, y, z, 0.6)], [f - 1.2, pt(c, x, y, z, 1)], [f, pt(c, x, y, z, 0), EASE.in],
    [f + 2.2, pt(c, x, y, z, 0.28), EASE.out], [f + 5, pt(c, x, y, z, rest)]];
  let KR = null, KL = null;
  function armTargets(t) {
    const C = coats;
    if (!KR) {
      const B1 = [C.brody, 0.5, -1.9, 0.45], B3 = [C.brody, 0.35, -2.5, 0.45], M4 = [C.milo, 0.25, -1.7, 0.42];
      const B2 = [C.brody, -0.2, -2.9, 0.5], M5 = [C.milo, 0.0, -2.7, 0.45], HEM = [C.milo, 0.6, -3.2, 0.45], PKT = [C.brown, 0.3, -2.75, 0.2];
      // RIGHT: pat-1 f3 (the still is mid draw-back at f0), pat-3 f21, pat-4 f31 on the parka, then the pocket dive f48
      KR = [[0, pt(...B1, 0.716)], ...pat(3, ...B1).slice(1), [15, pt(...B1, 0.3)], ...pat(21, ...B3).slice(1, 4),
        [25.5, pt(...M4, 0.55)], ...pat(31, ...M4).slice(1), [41, pt(...M4, 0.3)],
        [45, pt(...PKT, 0.9)], [POCKET, pt(...PKT, 0), EASE.in]];
      // LEFT: palm on the puffer's belly (the still), pat-2 f13, over to the parka, pat-5 f39, then the shove on the hem
      KL = [[0, pt(...B2, 0)], [7, pt(...B2, 0)], ...pat(13, ...B2, 0.25), [24, pt(...B2, 0.25)], [33, pt(...M5, 0.5)],
        ...pat(39, ...M5, 0.2).slice(1, 4), [44, pt(...HEM, 0), EASE.inOut]];
    }
    let R = null, Lt = null;
    if (t < F(BOING) - 0.3 / fps) {
      R = keyed(t, KR);
      if (t > F(POCKET) && t < F(57)) R.add(tremble(t, 12, 5).multiplyScalar(0.06 * Math.sin(Math.PI * remap(t, F(POCKET), F(57))))); // rummage
      Lt = keyed(t, KL);
    }
    return { R, L: Lt };
  }

  const head = new THREE.Vector3();
  const popAt = (t) => (t < F(BOING) - 0.3 / fps ? 0 : 1);
  function poseBrody(t) {
    // root + yaw (sidesteps)
    const k1 = EASE.inOut(remap(t, ...STEP1)), k2 = EASE.inOut(remap(t, ...STEP2));
    const p = ROOTS[0].p.clone().lerp(ROOTS[1].p, k1).lerp(ROOTS[2].p, k2);
    const yaw = lerp(lerp(ROOTS[0].yaw, ROOTS[1].yaw, k1), ROOTS[2].yaw, k2);
    // lean: frisking 0.1 -> 0.08, diving in 0.12 -> peeking 0.17, POP -0.12 (springs to -0.05)
    let lean = lerp(0.1, 0.08, k1);
    lean = lerp(lean, 0.12, EASE.inOut(remap(t, F(44), F(POCKET)))); lean = lerp(lean, 0.14, EASE.inOut(remap(t, F(POCKET), F(56))));
    const pop = popAt(t), d = t - (F(BOING) - 0.3 / fps);
    const spring = pop ? Math.exp(-d / 0.12) * Math.cos(2 * Math.PI * 4.5 * d) : 0;
    if (pop) lean = -0.01 - 0.05 * spring;
    // head: grinning back at Milo, the turn to the coats (f14-f50, sine ease + 3 deg overshoot), the pop round to Milo
    const ht = remap(t, F(14), F(50));
    const hk = (1 - Math.cos(Math.PI * ht)) / 2 + 0.05 * Math.sin(Math.PI * clamp01((t - F(44)) / 0.3)) * (t > F(44) ? 1 : 0);
    let hy = lerp(1.35, 0.3, hk), hx = lerp(-0.1, 0.25, hk), hz = lerp(0.06, 0, hk);
    if (pop) { hy = 0.95 - 0.12 * spring; hx = (params.popHx ?? -0.2) + 0.06 * spring; hz = 0.08 * spring; } // chin up: a 'ha!'
    // pat bobs: the head nods a hair on each pat (ON the frame)
    for (const f of PATS) hx += ring(t, F(f), { amp: 0.04, freq: 6, decay: 0.08 });
    brody.position.copy(p); brody.rotation.y = Math.PI / 2 + yaw;
    br.body.position.set(0, 0, 0);
    br.body.rotation.set(lean, 0, 0);
    br.head.rotation.set(hx, hy, hz);
    const still = t >= F(57) && t < F(BOING) - 0.3 / fps; // the dead-still comic hold
    if (animated && !still) breath(brody, still ? 0 : t, { amt: 0.8, rate: 3.2, seed: 1.3 });
    brody.updateMatrixWorld(true);
    // feet: planted soles stay pinned; the hips drop so both reach the boards
    const fL = footAt(t, S0.L, stepsL, 0.32), fR = footAt(t, S0.R, stepsR, 0.32);
    for (let i = 0; i < 2; i++) {
      const eL = plantLeg(br.legL, fL, LEG), eR = plantLeg(br.legR, fR, LEG);
      const liftL = fL.y > 0.01, liftR = fR.y > 0.01;
      const ex = Math.max(liftL ? -1 : eL, liftR ? -1 : eR, 0);
      br.body.position.y -= ex * 0.9; brody.updateMatrixWorld(true);
    }
    plantLeg(br.legL, fL, LEG); plantLeg(br.legR, fR, LEG);
    // arms
    const tg = armTargets(t);
    if (pop) { // the boing: both empty hands fly out in a "nothing!" spread at CHEST HEIGHT (his right arm forward =
      // screen left, his left arm back = screen right), never toward the lens and never across his face; springing.
      // Both arms stay level, so no hand enters the caption band (y 1150-1270; measured hand boxes f61-f70: near
      // <= 1110, far <= 1126) and the near hand stays inside x 916 (the right UI column); the near arm also swings well
      // AWAY from the lens (foreshortened) so it is not 400 px long on screen, and its sleeve stays under the grin.
      const fw = V(Math.cos(yaw), 0, -Math.sin(yaw)); // his front (screen left)
      const s = 1 + 0.12 * spring;
      tg.R = shoulder(br.armR).addScaledVector(fw, (params.popRf ?? 1.5) * s).add(V(0, (params.popRu ?? -0.33) + 0.2 * spring, 0));
      const rt = V(Math.sin(yaw), 0, Math.cos(yaw)); // his right (away from the lens): keeps the near arm off the lens axis
      // (the near arm springs back-and-down, not up, so its sleeve never rises over the grin on the pop frame)
      tg.L = shoulder(br.armL).addScaledVector(fw, (params.popLf ?? -0.65) * s).addScaledVector(rt, params.popLr ?? 1.5).add(V(0, (params.popLu ?? -0.1) - 0.1 * spring, 0));
      aimLimb(br.armR, tg.R, 0); aimLimb(br.armL, tg.L, 0);
    } else {
      aimLimb(br.armR, tg.R, -0.3); aimLimb(br.armL, tg.L, 0.3);
    }
    brody.updateMatrixWorld(true);
    br.head.getWorldPosition(head);
  }

  // ---------------------------------------------------------------- light: Milo's flashlight from behind the lens
  const aimAt = (t) => { // the puffer -> the parka -> the brown coat's pocket
    const a = limbPoint(coats.brody, 0, -1.8, 0.3), b = limbPoint(coats.milo, 0, -1.9, 0.3), c = limbPoint(coats.brown, 0, -2.4, 0.2);
    return a.lerp(b, EASE.inOut(remap(t, F(23), F(30)))).lerp(c, EASE.inOut(remap(t, F(41), F(49))));
  };
  coatState(tStill); poseBrody(tStill);
  const phonePos = V(-1.5, 3.4, -9.6); // Milo, kneeling at the hinge end of the hallway, off frame left
  const phone = phoneAt(scene, phonePos, aimAt(tStill), { intensity: 1.2 });
  const fl = flashlightRig(scene, phone, { target: aimAt(tStill), intensity: 28, angle: 0.4, penumbra: 0.85, spill: 0.3, cone: true, coneOpts: { radius: 0.45, strength: 0.05, length: 1.4 } });
  phone.visible = false; // in Milo's hand, off frame
  nightFill(scene, { fillPos: V(-1.0, 6.5, -2.0), fillAt: head.clone(), fill: P_(params, 'fill', 1.4), rimPos: V(-1.2, 8.4, -12.6), rimAt: head.clone(), rim: P_(params, 'rim', 12) });
  const bounce = new THREE.RectAreaLight(0xb8c8ee, P_(params, 'bounce', 2.5), 1.6, 2.6); bounce.position.set(4.3, 4.8, -8.4); bounce.lookAt(head); scene.add(bounce);
  finishSet(scene, env);
  litBrass(ud.peephole, poolEnv(renderer, { dir: [-1, -0.15, 0] }), 1.0);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, params.near ?? NEAR, 150);
  camera.position.copy(CAM); camera.lookAt(LOOK); camera.updateMatrixWorld(true);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), aimAt(0), { n: 80, box: [[-1.0, 4.6], [2.6, 5.6], [-10.0, -5.0]], angle: 0.45, size: [0.006, 0.016], opacity: 0.55 });
  function setState(tt) {
    coatState(tt);
    poseBrody(tt);
    const a = aimAt(tt).add(tremble(tt, 21, 7).multiplyScalar(0.02)); // Milo's hand trembles a little
    fl.spot.intensity = 28;
    fl.update(a);
    bounce.lookAt(head);
    mupd(10.03 + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  let live = null;
  setState(tStill);
  report(params, camera, W, H, { head, handL: handPos(br.armL), handR: handPos(br.armR), feet: brody.position.clone(), soleL: handPos(br.legL, 0), soleR: handPos(br.legR, 0) });
  const dbg = debugCamera(scene, params, W, H, head, camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { fps, bokeh: { focus: camera.position.distanceTo(head), aperture: 0.0008, maxblur: 0.008 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  const MB = [...PATS.map((f) => [f - 3, f + 2, 4]), [23, 30, 3], [40, 49, 4], [60, 63, 8], [64, 68, 4]];
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(t) {
      const tt = animated ? t : tStill;
      if (params.report && animated) {
        setState(tt); report(params, camera, W, H, { head, handL: handPos(br.armL), handR: handPos(br.armR), soleL: handPos(br.legL, 0), soleR: handPos(br.legR, 0) });
        console.error('ARMS f' + Math.round(tt * fps) + ' (1080x1920 px) L ' + screenBox(camera, 1080, 1920, [br.armL]) + ' R ' + screenBox(camera, 1080, 1920, [br.armR]) +
          (params.report === 'mesh' ? ' | L ' + JSON.stringify(meshBoxes(camera, 1080, 1920, br.armL)) + ' R ' + JSON.stringify(meshBoxes(camera, 1080, 1920, br.armR)) : ''));
      }
      live.frame(tt, setState, params.mb ?? (animated ? subframes(tt, MB, fps, 2) : 1));
    },
  };
}
function P_(p, k, d) { return p[k] ?? d; }
