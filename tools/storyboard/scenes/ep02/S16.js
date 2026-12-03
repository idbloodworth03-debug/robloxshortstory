// S16 (B24 0:43.45-0:45.85, 2.40 s = 72 frames; B27 0:50.65-0:52.55, 1.90 s = 57 frames, the FINAL shot): MEDIUM
//   CLOSE-UP on Milo on the barricade couch, the shut slats right behind him, static, the same camera for both beats, pitched
//   about 1.7 degrees down (camera.rotateX(-0.03), as Part 1's final S20).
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
// FRAMES: S16 (B24, local t 0.8): frozen mid-turn, head turned ~35 degrees toward the slats (his right), eyes wide
//   (the 'scared' decal), the phone held out at chest height in his right hand, screen tipped up toward the lens; the
//   throw still over the couch back (B24). S16-end (B27, local t 1.85, the freeze + cover frame): the phone up in front
//   of his mouth, screen to the lens, shoulders up, head square to the lens and a hair down, eyes wide over the phone;
//   the throw now on the floor (B26+, off frame here).
// MOTION (for the animatic): B24 0.0-2.4 frozen (only the screen's glow breathing). B27 0.0-0.25 the snap up (EASE.snap,
//   3 motion-blur sub-frames), 0.25-1.9 held, a tiny breath in (shoulders +0.04) over 0.4-1.2.
// LIGHT (one key, B6): the phone SCREEN (cold #9fc4ff). B24: in his hand below his face, a narrow cold face-key spot
//   from the glass on his face. B27: the glass faces the lens, so his face gets the screen's spill from under the
//   phone's bottom edge (the key spot from behind the phone, 80 %); the phone's screen is the brightest thing in
//   frame. A faint cold night fill from the living room (behind the lens) and a cold rim from the front-door end on his hair. The flashlight OFF; the
//   closet knob is dulled (env 0.6) so nothing in frame can read as a glint. Fog 0.01.
// DoF: focus on Milo's eyes (aperture 0.0012). Bloom 0.32 / threshold 1.05: only the screen's edge.
// B5 cheats: Milo sits 0.9 toward the closet centre (z -7.0) and turned 6 degrees to the lens, so the slats are right
//   behind him; Brody is left out (his shoulder would cut the left frame edge); the lens stands behind the coat-hook
//   wall line (that wall and its hooks hidden, never in frame).
//
// CHARACTER LOCK (VIDEO_RULES B4; SERIES_BIBLE):
// MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. (Both beats: the
//   'scared' variant: wider eyes, raised brows, a small 'o' mouth.)
// params: { beat: 'B24'|'B27', tag: ''|'end', t (local s), report }
import * as THREE from 'three';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { barricadeSet, finishMetal, hideLeftWall, seat, restOn, screenKey, coldNight, headWorld, facePoint, partHits, vertDepth, SEAT, BLANKET_FLOOR, V, blankPhone, handPos, aimLimb, BARRICADE } from '../../lib/ep02-g1117.js';
import { report } from '../../lib/helpers-g4.js';
import { liveBake, EASE, remap } from '../../lib/anim-g4.js';

const SEAT16 = { x: SEAT.milo.x, z: -7.0, yaw: 0.1 }; // B5: 0.9 toward the closet centre (Brody is out of this close-up)
const CAM = V(-5.2, 5.75, -4.2), LOOK = V(1.6, 3.48, -7.0), FOV = 50, PITCH = -0.03; // (review fix) framed ~100 px higher and a hair wider: the B27 screen sits at y ~370-640
export const CAMERA = { pos: CAM.toArray(), target: LOOK.toArray(), fov: FOV, pitch: PITCH, label: 'close-up on Milo, the shut slats behind him (pitched 1.7 deg down)' };

export default async function ({ W, H, params, renderer }) {
  const beat = params.beat ?? (params.tag === 'end' ? 'B27' : 'B24');
  const t = params.t ?? (beat === 'B27' ? 1.85 : 0.8);
  const B27 = beat === 'B27';
  const snap = B27 ? EASE.snap(remap(t, 0, 0.25)) : 0;
  const breath = B27 ? 0.04 * EASE.inOut(remap(t, 0.4, 1.2)) : 0;

  const { scene, apt, envTex } = barricadeSet(renderer, beat, { fog: 0.01, hemi: params.hemi ?? 0.17, env: 0.13, extra: B27 ? { blanketFloor: BLANKET_FLOOR } : {} });
  const ud = apt.userData, couch = ud.couch;
  hideLeftWall(apt); // the lens stands behind the coat-hook wall (B5 cheat, as S14/S15; never in frame)

  const milo = makeMilo(); scene.add(milo);
  const mr = milo.userData.rig;
  seat(milo, { x: SEAT16.x, z: SEAT16.z, lean: 0.01 - 0.03 * snap, yaw: SEAT16.yaw });
  const up = 0.05 * snap + breath; mr.armR.position.y += up; mr.armL.position.y += up;
  // head: B24 turned toward the slats (his right, -yaw), B27 square to the lens (+yaw toward it), a hair down
  const hB24 = [-0.04, -(params.turn ?? 0.62), -0.02], hB27 = params.h27 ?? [0.06, 0.16, 0.0];
  mr.head.rotation.set(...hB24.map((v, i) => v + (hB27[i] - v) * snap));
  setFace(milo, FACE_VARIANTS.miloScared);
  { const d = mr.head.getObjectByName('FACE'); d.material.clearcoat = 0; d.material.roughness = 0.85; d.material.specularIntensity = 0.3; }
  restOn(mr.armL, V(0.9, 3.15, BARRICADE.armLiving.z - 0.05), [couch]);
  milo.updateMatrixWorld(true);

  // ---- the phone in his RIGHT hand. Body-local targets (body: torso y 2..4, front face z +0.5; his right = -x)
  const body = mr.body;
  const L = (a) => body.localToWorld(V(...a));
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 1.0, 200);
  camera.position.copy(params.cp ? V(...params.cp) : CAM); camera.lookAt(params.ct ? V(...params.ct) : LOOK);
  camera.rotateX(PITCH); camera.updateMatrixWorld(true);
  const phone = blankPhone({ scale: params.psc ?? 1.0, glow: params.glow ?? 0x86adff, intensity: params.si ?? 0.85 }); scene.add(phone);
  // B24: held out in front of his chest, lying back on the palm, the screen tipped up toward the lens.
  // B27: upright in front of his mouth and chin ON the lens->mouth line (0.75 in front of the face), screen square to
  //   the lens; the fist under its bottom edge.
  const mouth = facePoint(milo, 0.62, -0.32);
  const p27 = mouth.clone().add(camera.position.clone().sub(mouth).normalize().multiplyScalar(params.d27 ?? 0.45)).add(V(0, -(params.drop27 ?? 0.3), 0));
  const handB24 = L(params.hand24 ?? [-0.45, 3.2, 1.75]), handB27 = p27.clone().add(V(0.05, -(params.hd27 ?? 0.8), 0)).addScaledVector(camera.position.clone().sub(p27).normalize(), -(params.hb27 ?? 0.3)); // the fist under the phone and a hair behind it (never over the glass)
  aimLimb(mr.armR, handB24.clone().lerp(handB27, snap), 0);
  milo.updateMatrixWorld(true);
  const hp = handPos(mr.armR, 0.1);
  const p24 = hp.clone().add(V(...(params.off24 ?? [-0.12, 0.6, 0.1])));
  phone.position.copy(p24.clone().lerp(p27, snap));
  {
    const toCam = camera.position.clone().sub(phone.position).normalize();
    const look24 = phone.position.clone().add(toCam.clone().lerp(V(0, 1, 0), 0.5).normalize());
    const look27 = phone.position.clone().add(toCam);
    phone.up.set(0, 1, 0);
    phone.lookAt(look24.lerp(look27, snap));
    if (!B27) phone.rotateZ(params.roll24 ?? 0.2);
  }
  phone.updateMatrixWorld(true);

  // ---- light
  const face = facePoint(milo, 0.5, -0.1);
  const key = screenKey(scene, phone, [{ at: face, k: (params.fk ?? 18) * (1 - 0.2 * snap) }], { rect: params.rect ?? 4, point: params.pt ?? 1.6, screen: params.scr ?? 0.85, angle: 0.4 });
  coldNight(scene, { fill: params.fill ?? 1.3, fillPos: V(-4.0, 7.0, 1.5), fillAt: V(2.5, 4.0, -7.5), rim: params.rim ?? 14, rimPos: V(-0.5, 8.8, -13.0), rimAt: V(1.8, 5.8, -6.4), rimAngle: 0.3 });
  const slatKick = new THREE.PointLight(0x8fb0f0, params.sk ?? 1.4, 5, 1.6); slatKick.position.set(2.2, 5.0, -7.7); scene.add(slatKick);
  // B27: the glass faces the lens, so the face key and a small spill ride the phone's bottom edge from BEHIND it (a spot
  // starting in front of the glass would light the glass itself; anything in front would put a highlight on the phone)
  const spill = B27 ? new THREE.PointLight(0x9fc4ff, params.sp ?? 0.6, 2.2, 1.8) : null; if (spill) scene.add(spill);
  const keyUpdate = () => {
    key.update();
    phone.updateWorldMatrix(true, false);
    if (!B27) { key.keys[0].position.copy(phone.localToWorld(V(0, 0.1, 0.5))); return; } // clear of the tilted glass
    phone.updateWorldMatrix(true, false);
    key.keys[0].position.copy(phone.localToWorld(V(0, -0.6, -0.15))); // from under the phone's bottom edge, behind the glass
    spill.position.copy(phone.localToWorld(V(0, -0.3, -0.35)));
  };
  keyUpdate();
  finishMetal(scene, envTex, 2.5);
  ud.closet.traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) if (mt.metalness > 0.5) mt.envMapIntensity = 0.6; }); // no glint (the knob stays dull)

  const mh = headWorld(milo);
  report(params, camera, W, H, { miloHead: mh, eyes: facePoint(milo, 0.6, 0.1), phone: phone.position, phoneTop: phone.localToWorld(V(0, 0.47, 0)), phoneBot: phone.localToWorld(V(0, -0.47, 0)), knob: V(3.37, 3.3, -7.45), knobTop: V(3.45, 7.4, -7.1) });
  if (params.report) console.error('PARTS ' + JSON.stringify(partHits('milo', milo, { couch, blanket: ud.blanket, closet: ud.closet })) + ' phone ' + vertDepth(phone, milo).toFixed(3) + ' armR-head ' + vertDepth(mr.armR, mr.head).toFixed(3) + ' armR-torso ' + vertDepth(mr.armR, mr.torso).toFixed(3));
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(facePoint(milo, 0.6, 0.1)), aperture: params.ap ?? 0.0012, maxblur: 0.007 }, bloom: { strength: 0.32, radius: 0.5, threshold: 1.05 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, keyUpdate, 1); },
  };
}
