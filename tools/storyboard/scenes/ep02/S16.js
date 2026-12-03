// S16 (two appearances of ONE locked setup, the FINAL shot; timeline segments S16a/S16b):
//   S16a = B24 0:43.45-0:45.85, 72 frames (2.40 s)     S16b = B27 0:50.65-0:52.55, 56 frames (1.867 s); B28-B29
//   (0:52.55-0:57.25) are a freeze of S16b's LAST frame made in the edit (red flash, 120 % punch-in on the phone, the
//   red circle, the CTA card), so that frame is also the cover image.
// MEDIUM CLOSE-UP on Milo on the barricade couch, the shut slats right behind him, static (locked off: the call overlay
//   is tracked onto the screen and it is the final shot), the same camera for both, pitched about 1.7 degrees down
//   (camera.rotateX(-0.03), as Part 1's final S20).
// Story: B24 "Word for word. Same second. From our closet." (NARRATOR, near-whisper; on 'closet' everything cuts dead):
//   terror; Milo holds the phone out away from his ear, frozen half-turned toward the slats; the call timer keeps
//   running on the screen (overlay). B27 "And it'll sound exactly like me." (NARRATOR, whispered; Mom's slippers
//   shuffle away through the phone): dread, one second too late; Milo snaps the phone up in front of his mouth,
//   speakerphone-style, the SCREEN TOWARD US (call screen 'MOM 0:11', overlay), chest drawn in to shout her name; the
//   slats behind him dark and still. NO glint anywhere. The episode freezes on this frame and the cover goes over it.
// Approved composition: from the hallway mouth on the living-room side, ~25 degrees off Milo's front-left (the lens
//   behind the coat-hook wall line: hideLeftWall, B5 as S14/S15), a medium close-up (fov 50): the white louvered closet
//   behind his head and shoulders (black gaps) on the left, the plain wall past the knob end on the right, his head high
//   in frame (hair top ~y 30, eyes ~y 290 px), the phone (scale 1.0) in his right hand. B27: the phone's glowing screen
//   square to the lens in front of his mouth and chin, ON the lens-to-mouth line, the lit screen spanning y ~370-641 px,
//   x ~483-623 (review fix: framed ~100 px higher than the first pass; bezel bottom ~y 655, so after the edit's 120 %
//   freeze punch-in on the phone its bottom lands at ~y 685, above the 'phone above y 700' CTA limit), his wide eyes
//   fully visible just above its top edge. Nothing important below y 1450 (the CTA card and its captions go over his body).
//   SCREEN DIRECTION (this location): the closet is behind Milo on screen LEFT, the living-room end on screen right.
// LIGHT (one key, B6): the phone SCREEN (cold #9fc4ff). B24: in his hand below his face, a narrow cold face-key spot
//   from the glass on his face. B27: the glass faces the lens, so his face gets the screen's spill from under the
//   phone's bottom edge (the key spot from behind the phone, 80 %); the phone's screen is the brightest thing in
//   frame; the key moves from the one placement to the other WITH the whip (blended by the same curve). A faint cold
//   night fill from the living room (behind the lens) and a cold rim from the front-door end on his hair. The
//   flashlight OFF; the closet knob is dulled (env 0.6) so nothing in frame can read as a glint. Fog 0.01. The screen
//   glow breathes +-4 % over 1.4 s (B6) until the shot's final hold, where it stops with everything else.
// DoF: focus on Milo's eyes (aperture 0.0012), updated every frame. Bloom 0.32 / threshold 1.05: only the screen's edge.
// B5 cheats: Milo sits 0.9 toward the closet centre (z -7.0) and turned 6 degrees to the lens, so the slats are right
//   behind him; Brody is left out (his shoulder would cut the left frame edge); the lens stands behind the coat-hook
//   wall line (that wall and its hooks hidden, never in frame).
//
// ANIMATION PLAN (local frames, f = round(t*30); events from edit/timeline.json; camera LOCKED; no lip-sync; no blink
// in either appearance (S16a is a breath-held freeze, S16b ends on the freeze frame); Milo's 'scared' decal throughout)
//  S16a (B24, 72 frames; the still S16.png): frozen mid-turn: head turned ~35 degrees toward the slats (yaw -0.62), the
//   phone held out at chest height in his right hand, screen tipped up toward the lens; the throw still up the slats.
//   f0-f53   breath-held fear: shallow quick breaths (1.2 s cycle, 0.35x: the chest barely moves) and a trembling
//            phone hand (smooth noise ~9 Hz, 0.012 units: the phone and fist shiver a few px). Nothing else moves.
//   f54 dead-air (on 'closet')   EVERYTHING STOPS DEAD on this frame: breathing, tremble and the screen's glow
//            breathing are frozen at their f54 values (no pop), so f54-f71 are the identical picture (grain only).
//   motion blur: 2 sub-frames f0-f53 (the tremble), 1 from f54.
//  S16b (B27, 56 frames; the end still S16-end.png = the LAST frame f55 = the freeze/cover):
//   f0       as he was in S14c: staring down at the phone held out at chest height (head yaw -0.32, pitch 0.22).
//   f1-f4    ANTICIPATION (0.13 s, f0.5-f4.5): the phone hand dips 0.14 down and back toward his chest, the shoulders
//            drop 0.02, the head dips 2 degrees.
//   f4-f9    the WHIP: the phone snaps up in front of his mouth, screen turning square to the lens (sine ease over
//            5 frames: review polish, the old 3-frame cubic snap ghosted into separate copies even at 8 sub-frames),
//            the shoulders come up 0.05 and he leans in a hair; the APEX (+7 % overshoot, a hair above and
//            past its rest) lands ON f9 = 'phone-up' (the cloth whip); it settles back f9-f17.
//   f3-f11   the head comes up with it, square to the lens (yaw -0.32 -> 0.16, pitch 0.22 -> 0.06, sine ease, ~3
//            degrees overshoot, settled ~f16): part of the snap, so faster than a 1.1 s look (see deviations). The
//            phone's target is the mouth line of the head's FINAL aim, so the phone lands cleanly on f9.
//   f12-f40  a faint fear tremble in the phone hand (0.007 units, ~9 Hz), fading out by f44.
//   f31-f39  the DRAWN BREATH: chest, head and shoulders rise 0.05 (shoulders +0.015 more), a hair of lean back; the
//            top (+4 % overshoot) lands ON f39 = 'breath'; settled by ~f46; the phone rides up with his mouth.
//   f47-f55  ROCK STILL: every time-dependent value is frozen at f47 (pose, tremble, glow), so the last 9 frames are
//            the identical picture (grain only); the last frame is rendered with 1 sub-frame (no motion blur).
//   motion blur: 1 f0, 3 f1-f3, 8 f4-f10 (the snap), 4 f11-f17, 2 f18-f46, 1 f47-f55.
//
// CHARACTER LOCK (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. (Both beats: the
//   'scared' variant: wider eyes, raised brows, a small 'o' mouth.)
// params: animate.js / render_timeline: { segment: 'S16a'|'S16b', seg: 'a'|'b', dur, fps }
//         render.js (old stills): { beat: 'B24'|'B27', tag: ''|'end', t (local s), report }
import * as THREE from 'three';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, hideLeftWall, seat, restOn, screenKey, coldNight, headWorld, facePoint, partHits, vertDepth, SEAT, BLANKET_FLOOR, V, blankPhone, handPos, aimLimb, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { printCorners } from '../../lib/ep02-corners.js';
import { liveBake } from '../../lib/anim-g4.js';
import { F, frameAt, rigBase, resetRig, lift, tremble, reach, sine, mix, remap, EASE, clamp01 } from '../../lib/ep02-anim-s14-17.js';

const SEAT16 = { x: SEAT.milo.x, z: -7.0, yaw: 0.1 }; // B5: 0.9 toward the closet centre (Brody is out of this close-up)
const CAM = V(-5.2, 5.75, -4.2), LOOK = V(1.6, 3.48, -7.0), FOV = 50, PITCH = -0.03; // (review fix) framed ~100 px higher and a hair wider: the B27 screen sits at y ~370-640
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, pitch: PITCH, label: 'close-up on Milo, the shut slats behind him (pitched 1.7 deg down)' };

const H24 = [-0.04, -0.62, -0.02], H27 = [0.06, 0.16, 0.0], HLOOK = [0.22, -0.32, -0.02];

export default async function ({ W, H, params, renderer }) {
  const fps = params.fps || 30;
  const seg = params.seg || (params.beat === 'B27' || params.tag === 'end' ? 'b' : 'a');
  const B27 = seg === 'b', beat = B27 ? 'B27' : 'B24';
  const still = params.segment ? null : (params.t ?? (B27 ? 1.85 : 0.8)); // render.js stills
  const Tf = (f) => F(f, fps);

  const { scene, apt, envTex } = barricadeSet(renderer, beat, { fog: 0.01, hemi: params.hemi ?? 0.17, env: 0.13, extra: B27 ? { blanketFloor: BLANKET_FLOOR } : {} });
  const ud = apt.userData, couch = ud.couch;
  hideLeftWall(apt); // the lens stands behind the coat-hook wall (B5 cheat, as S14/S15; never in frame)

  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig, mBase = rigBase(milo);
  setFace(milo, FACE_VARIANTS.miloScared);
  { const d = mr.head.getObjectByName('FACE'); d.material.clearcoat = 0; d.material.roughness = 0.85; d.material.specularIntensity = 0.3; }
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 1.0, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK);
  camera.rotateX(PITCH); camera.updateMatrixWorld(true);
  const phone = blankPhone({ scale: params.psc ?? 1.0, glow: params.glow ?? 0x86adff, intensity: params.si ?? 0.85 }); scene.add(phone);
  // the left hand on the living-room armrest: solved once on the rest pose (restOn lifts the block hand onto it)
  seat(milo, { x: SEAT16.x, z: SEAT16.z, lean: 0.01, yaw: SEAT16.yaw });
  const ARM_L = restOn(mr.armL, V(0.9, 3.15, BARRICADE.armLiving.z - 0.05), [couch]);

  // ---- the performance curves at local time t
  function curves(t) {
    if (!B27) {
      const tl = Math.min(t, Tf(54)); // dead-air: everything stops ON f54
      return { tl, snap: 0, antic: 0, head: 0, breath: 0, idle: { amt: 0.35, rate: 1.2 }, trem: 0.012, glowT: tl };
    }
    const tl = Math.min(t, Tf(47)); // the final hold: rock still from f47
    // (review polish: the 3-frame cubic snap moved the phone ~100 % of its travel on one frame, so even 8 sub-frames
    // showed separate copies) the whip now takes 5 frames on a sine ease (peak ~31 % of the travel per frame), the
    // anticipation moved 1.5 frames earlier to make room; the apex still lands ON f9
    const antic = EASE.inOut(remap(tl, Tf(0.5), Tf(4.5))) * (1 - EASE.inOut(remap(tl, Tf(4.5), Tf(7.5))));
    const snap = reach(tl, Tf(4), Tf(9), { over: 0.07, settle: 0.22, ease: sine });
    const head = reach(tl, Tf(3), Tf(11), { over: 0.07, settle: 0.2, ease: sine });
    const breath = reach(tl, Tf(31), Tf(39), { over: 0.04, settle: 0.2, ease: EASE.inOut });
    const trem = 0.007 * EASE.inOut(remap(tl, Tf(10), Tf(16))) * (1 - EASE.inOut(remap(tl, Tf(38), Tf(44))));
    return { tl, snap, antic, head, breath, idle: null, trem, glowT: tl };
  }

  // ---- light
  const key = screenKey(scene, phone, [{ at: facePoint(milo, 0.5, -0.1), k: params.fk ?? 18 }], { rect: params.rect ?? 4, point: params.pt ?? 1.6, screen: params.scr ?? 0.85, angle: 0.4 });
  coldNight(scene, { fill: params.fill ?? 1.3, fillPos: V(-4.0, 7.0, 1.5), fillAt: V(2.5, 4.0, -7.5), rim: params.rim ?? 14, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(1.8, 5.8, -6.4), rimAngle: 0.3 });
  const slatKick = new THREE.PointLight(0x8fb0f0, params.sk ?? 1.4, 5, 1.6); slatKick.position.set(2.2, 5.0, -7.7); scene.add(slatKick);
  // B27: the glass faces the lens, so the face key and a small spill ride the phone's bottom edge from BEHIND it (a spot
  // starting in front of the glass would light the glass itself; anything in front would put a highlight on the phone)
  const spill = new THREE.PointLight(0x9fc4ff, 0, 2.2, 1.8); scene.add(spill);
  const L0 = { rect: key.rect.intensity, point: key.point.intensity, screen: phone.userData.screen.material.emissiveIntensity, key: key.keys[0].intensity };
  finishMetal(scene, envTex, 2.5);
  ud.closet.traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) if (mt.metalness > 0.5) mt.envMapIntensity = 0.6; }); // no glint (the knob stays dull)

  const body = mr.body;
  const L = (a) => body.localToWorld(V(...a));
  const toCam = V(0, 0, 0), tw = V(0, 0, 0);
  let focus = 0, s = 0;
  function setState(t) {
    const C = curves(t);
    s = C.snap;
    resetRig(milo, mBase);
    seat(milo, { x: SEAT16.x, z: SEAT16.z, lean: 0.01 - 0.03 * s + 0.01 * C.antic - 0.012 * C.breath, yaw: SEAT16.yaw });
    // chest: the whip's shoulders, the anticipation's drop, the drawn breath, the idle breath (B24)
    const idle = C.idle ? 0.024 * C.idle.amt * (0.5 + 0.5 * Math.sin(C.tl * 2 * Math.PI / C.idle.rate + 0.4)) : 0;
    const chest = 0.05 * C.breath + idle;
    lift(milo, mBase, chest, { shoulders: 0.05 * s - 0.02 * C.antic + 0.015 * C.breath + 0.4 * idle });
    // head: B24 turned to the slats; B27 from looking down at the phone to square to the lens (with the whip)
    const h = B27 ? mix(HLOOK, params.h27 ?? H27, C.head) : H24;
    mr.head.rotation.set(h[0] + 0.035 * C.antic - 0.02 * C.breath + (C.idle ? 0.018 * C.idle.amt * Math.sin(C.tl * 2 * Math.PI / C.idle.rate + 1.0) : 0), h[1], h[2]);
    aimLimb(mr.armL, ARM_L, 0);
    milo.updateMatrixWorld(true);
    // ---- the phone in his RIGHT hand. Body-local targets (body: torso y 2..4, front face z +0.5; his right = -x)
    // B24: held out in front of his chest, lying back on the palm, the screen tipped up toward the lens.
    // B27: upright in front of his mouth and chin ON the lens->mouth line (0.45 in front of the face), screen square to
    //   the lens; the fist under its bottom edge (never over the glass).
    // the mouth line is taken from the head's FINAL aim (square to the lens) with this frame's chest lift, so the phone
    // lands cleanly on f9 while the head is still finishing its turn behind it
    let mouth = facePoint(milo, 0.62, -0.32);
    if (B27) {
      const hr = mr.head.rotation.clone(), hf = params.h27 ?? H27;
      mr.head.rotation.set(hf[0] - 0.02 * C.breath, hf[1], hf[2]); mr.head.updateMatrixWorld(true);
      mouth = facePoint(milo, 0.62, -0.32);
      mr.head.rotation.copy(hr); mr.head.updateMatrixWorld(true);
    }
    const p27 = mouth.clone().add(camera.position.clone().sub(mouth).normalize().multiplyScalar(params.d27 ?? 0.45)).add(V(0, -(params.drop27 ?? 0.37), 0)); // (0.37: the drawn breath lifts the head ~0.05; the final screen stays inside y ~370-650)
    const handB24 = L(params.hand24 ?? [-0.45, 3.2, 1.75]).add(V(0, -0.14 * C.antic, 0)).add(L([0, 0, 0]).sub(L([0, 0, 0.12])).multiplyScalar(C.antic));
    const handB27 = p27.clone().add(V(0.05, -(params.hd27 ?? 0.8), 0)).addScaledVector(camera.position.clone().sub(p27).normalize(), -(params.hb27 ?? 0.3));
    tw.set(C.trem * tremble(C.tl, 1, 9), C.trem * 0.8 * tremble(C.tl, 2, 8.3), C.trem * 0.6 * tremble(C.tl, 3, 10.1));
    // where the fist ends up at the B27 pose (this frame), so the phone can travel WITH the fist (no pass-through)
    aimLimb(mr.armR, handB27.clone().add(tw), 0); milo.updateMatrixWorld(true);
    const off27 = p27.clone().sub(handPos(mr.armR, 0.1));
    aimLimb(mr.armR, handB24.clone().lerp(handB27, s).add(tw), 0);
    milo.updateMatrixWorld(true);
    const hp = handPos(mr.armR, 0.1);
    const off24 = V(...(params.off24 ?? [-0.12, 0.6, 0.1]));
    const p24 = hp.clone().add(off24);
    // the phone rides the fist until the whip, then goes to the mouth line; the overshoot carries it a hair past;
    // in front of the mouth it shivers with the fist
    phone.position.copy(hp).add(off24.clone().lerp(off27, clamp01(s))).add(p27.clone().sub(p24).multiplyScalar(s - clamp01(s))); // rides the fist (overshoot: along the move)
    toCam.copy(camera.position).sub(phone.position).normalize();
    const look24 = phone.position.clone().add(toCam.clone().lerp(V(0, 1, 0), 0.5).normalize());
    const look27 = phone.position.clone().add(toCam);
    phone.up.set(0, 1, 0);
    phone.lookAt(look24.lerp(look27, clamp01(s)));
    phone.rotateZ((params.roll24 ?? 0.2) * (1 - clamp01(s)));
    phone.updateMatrixWorld(true);
    // ---- light: glow breathing; the key moves from under the face (B24) to behind the phone's bottom edge (B27)
    const g = 1 + 0.04 * Math.sin(2 * Math.PI * C.glowT / 1.4);
    phone.userData.screen.material.emissiveIntensity = L0.screen * g;
    key.rect.intensity = L0.rect * g; key.point.intensity = L0.point * g;
    key.update([{ at: facePoint(milo, 0.5, -0.1) }]);
    const k = clamp01(s);
    key.keys[0].intensity = L0.key * (1 - 0.2 * k) * g;
    key.keys[0].position.copy(phone.localToWorld(V(0, 0.1, 0.5)).lerp(phone.localToWorld(V(0, -0.6, -0.15)), k));
    spill.intensity = (params.sp ?? 0.6) * k * g;
    spill.position.copy(phone.localToWorld(V(0, -0.3, -0.35)));
    focus = camera.position.distanceTo(facePoint(milo, 0.6, 0.1));
  }
  const t0 = still ?? 0;
  setState(t0);

  // reports: the screen's pixel box (its four lit corners), hits
  const screenBox = () => {
    const sc = params.psc ?? 1.0, xs = [], ys = [];
    for (const [x, y] of [[-0.22, -0.43], [0.22, -0.43], [0.22, 0.43], [-0.22, 0.43]]) {
      const p = phone.localToWorld(V(x * sc, y * sc, 0.037 * sc)).project(camera);
      xs.push((p.x + 1) / 2 * W); ys.push((1 - p.y) / 2 * H);
    }
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };
  if (params.report) {
    report(params, camera, W, H, { miloHead: headWorld(milo), eyes: facePoint(milo, 0.6, 0.1), phone: phone.position, knob: V(3.37, 3.3, -7.45) });
    for (const f of (params.checkFrames || (B27 ? [0, 4, 6, 7, 8, 9, 10, 12, 17, 39, 55] : [0, 30, 54, 71]))) {
      if (f / fps > (params.dur ?? 3)) continue;
      setState(f / fps);
      const b = screenBox();
      console.error(`CHECK f${f} screen px x ${b.x0.toFixed(0)}-${b.x1.toFixed(0)} y ${b.y0.toFixed(0)}-${b.y1.toFixed(0)} centre (${((b.x0 + b.x1) / 2).toFixed(0)}, ${((b.y0 + b.y1) / 2).toFixed(0)}) | ` + JSON.stringify(partHits('milo', milo, { couch, blanket: ud.blanket, closet: ud.closet })) + ' VDEPTH phone-milo ' + vertDepth(phone, milo).toFixed(3) + ' phone-head ' + vertDepth(phone, mr.head).toFixed(3) + ' armR-head ' + vertDepth(mr.armR, mr.head).toFixed(3) + ' armR-torso ' + vertDepth(mr.armR, mr.torso).toFixed(3) + ' armL-couch ' + vertDepth(mr.armL, couch).toFixed(3) + ' phone-armR ' + vertDepth(phone, mr.armR).toFixed(3));
    }
    setState(t0);
  }
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: params.ap ?? 0.0012, maxblur: 0.007 }, bloom: { strength: 0.32, radius: 0.5, threshold: 1.05 }, fps });
  const subs = (f) => (!B27 ? (f < 54 ? 2 : 1) : f <= 0 ? 1 : f <= 3 ? 3 : f <= 10 ? 8 : f <= 17 ? 4 : f <= 46 ? 2 : 1);
  // (step 5) the lit glass corners per frame for the edit's tracked call overlay: params.corners (stderr CORNERS JSON)
  printCorners(params, { fps, subs, setState, camera, t0, corner: (sx, sy) => phone.localToWorld(V(sx * 0.22 * (params.psc ?? 1.0), sy * 0.43 * (params.psc ?? 1.0), 0.037 * (params.psc ?? 1.0))) });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(tt) {
      const t = still ?? tt;
      setState(t);
      live.bokehPass.uniforms.focus.value = focus;
      live.frame(t, setState, params.mb ?? subs(frameAt(t, fps)));
    },
  };
}
