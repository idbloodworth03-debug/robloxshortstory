// S03 (0:03.2-0:05.6): medium shot from beside the old fridge in the dark kitchen corner, looking back across the
// living room at Milo, slow push-in.
// START FRAME: Milo stands a few steps from the fridge, phone at chest height, its flashlight on: the white beam hits
// the fridge door at the LEFT EDGE of frame (the taped note's edge lit in the left foreground) and spills back onto his
// face and hoodie. Deep in the soft background, in the entry hallway, the white slatted closet door on the hallway's
// right wall stands OPEN A CRACK with pure darkness in the gap; a thin cold vertical sliver of moonlight from the
// living-room blinds falls across it so the gap reads. The warm strip under the front door at the end of the hall is
// ON (continuity: on until 0:39.3), small and far.
// Screen direction: Milo faces screen left (toward the fridge); the hallway opening is behind him, screen right.
// Storyboard cheat: the fridge is pulled forward out of its corner and turned toward Milo, so the note and the closet
// fit in one vertical frame (in the real layout they are ~70 degrees apart from any camera beside the fridge).
import * as THREE from 'three';
import { makeMilo, pose } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { nightBase, nightEnv, metalEnv, bake, closetVoid, fixClosetBaseboard, fixNoteTexture, darkenCeiling, floors, softSpot, aimLimb, handPos, blankPhone, phoneGlow, phoneLed, sliverTexture, beamCone, glowSprite, debugCamera, report } from '../../lib/helpers-g4.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x1f3158, ground: 0x0a0705, hemi: params.hemi ?? 0.28, fog: 0.016, fogColor: 0x03060d });
  const env = nightEnv(renderer, scene, { intensity: 0.2, warm: 0.6, cold: 1.0, warmDir: [0.6, 0.05, -1] });
  const apt = makeApartment({ closetOpen: -(params.crack ?? 0.16), doorStrip: true }); // open a crack (into the hall)
  scene.add(apt);
  closetVoid(scene);
  fixClosetBaseboard(apt);
  darkenCeiling(apt, 0x4a4844);
  const CL = LAYOUT.closet;
  // the warm strip under the far front door: on, but small and quiet here (the flashlight is the key)
  if (apt.userData.stripLight) apt.userData.stripLight.intensity = params.strip ?? 18;

  // ---- camera geometry first (everything is placed relative to the line of sight to the closet's gap)
  const C = new THREE.Vector3(...(params.cp || [-8.0, 5.4, 3.4]));
  const gapPt = new THREE.Vector3(CL.x - 0.15, 3.4, CL.z + CL.w / 2 - 0.1);
  const d = gapPt.clone().sub(C).setY(0).normalize();
  const right = new THREE.Vector3(-d.z, 0, d.x);
  const at = (dist, side) => C.clone().setY(0).addScaledVector(d, dist).addScaledVector(right, side);

  // ---- the fridge, pulled forward beside the camera: its door is a grazing sliver along the left edge of frame,
  // angled toward Milo so his beam rakes across it and the note's torn lower edge
  const fridge = apt.userData.fridge;
  const fa = params.fa ?? 1.42; // door normal: rotated from "facing the camera" toward screen right
  const front = d.clone().negate().applyAxisAngle(new THREE.Vector3(0, 1, 0), fa);
  const doorC = at(params.fd ?? 4.8, params.fs ?? -1.75);
  const fp = doorC.clone().addScaledVector(front, -1.4);
  fridge.position.set(fp.x, 0, fp.z);
  fridge.rotation.y = Math.atan2(front.x, front.z);
  const note = fridge.userData.note; fixNoteTexture(note);
  note.position.x = params.nx ?? 0.2; // cheat: the note sits a little toward the handle side so its torn edge shows at the frame edge

  // ---- Milo, a few steps from the fridge, facing it (3/4 toward the camera), phone up at chest height
  const milo = makeMilo();
  const mp = at(params.md ?? 10.0, params.ms ?? -1.35); // screen-left of the closet's crack, so his hair clears the gap and the knob edge
  milo.position.set(mp.x, 0, mp.z);
  scene.add(milo);
  const toFridge = doorC.clone().sub(mp).setY(0).normalize();
  milo.rotation.y = Math.atan2(toFridge.x, toFridge.z) + (params.my ?? -0.15);
  const r = milo.userData.rig;
  pose(milo, { armL: [0.06, 0, 0.06], head: [0.05, params.mh ?? -0.2, 0] });
  scene.updateMatrixWorld(true);
  // RIGHT hand up at chest height, forearm forward, the phone's back (flashlight) toward the fridge
  const hand = new THREE.Vector3(-0.25, 3.35, 1.55); r.body.localToWorld(hand);
  aimLimb(r.armR, hand, 0.2);
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: params.si ?? 0.7 });
  const ph = handPos(r.armR, 0.32);
  phone.position.copy(ph);
  const noteW = new THREE.Vector3(); note.getWorldPosition(noteW);
  const beamTarget = noteW.clone().add(new THREE.Vector3(0, -0.85, 0));
  phone.lookAt(ph.clone().multiplyScalar(2).sub(beamTarget)); // screen toward Milo, back (LED) toward the fridge
  scene.add(phone);
  phoneLed(phone, { strength: 4 });
  phoneGlow(phone, { color: 0x9fc4ff, rect: 1.2, point: 0, dist: 3 });
  scene.updateMatrixWorld(true);
  const led = new THREE.Vector3(0.14, 0.36, -0.1); phone.localToWorld(led);

  // ---- light
  // the phone flashlight: the key, raking the fridge door and the lower edge of the note at the left of frame
  // (the light sits a hair in front of the LED, clear of Milo's own block hand, or the hand would shadow the beam)
  const flashPos = led.clone().addScaledVector(beamTarget.clone().sub(led).normalize(), 0.45);
  const flash = softSpot(scene, { intensity: params.fi ?? 16, distance: 20, angle: 0.3, penumbra: 0.55, decay: 1.4, pos: flashPos, target: beamTarget, mapSize: 2048 });
  // storyboard cheat: from the phone the beam only grazes the door, so a second spot from a little to Milo's left
  // lays the beam's hot spot across the note's torn lower edge and the fridge door at the left edge of frame
  const keyPos = at((params.fd ?? 4.8) + 1.8, (params.fs ?? -1.75) + 2.2).setY(4.9);
  const noteKey = softSpot(scene, { intensity: params.nk ?? 5, distance: 12, angle: 0.2, penumbra: 0.75, decay: 1.4, pos: keyPos, target: noteW.clone().add(new THREE.Vector3(0, -0.6, 0)), mapSize: 1024 });
  beamCone(scene, led, beamTarget, { radius: 0.7, strength: params.bs ?? 0.05 });
  // the beam's cold bounce off the cream fridge back onto Milo's face and hoodie
  const bounce = new THREE.PointLight(0xdfe6ff, params.bo ?? 3, 6, 1.6);
  bounce.position.copy(beamTarget).lerp(mp.clone().setY(4.2), 0.45); scene.add(bounce);
  const glow = new THREE.PointLight(0x9fc4ff, params.gl ?? 2.5, 2.5, 2); glow.position.copy(ph).add(new THREE.Vector3(0, 0.6, 0)).addScaledVector(toFridge, -0.3); scene.add(glow);
  // the moonlight: a thin vertical sliver through the gap at the side of the living-room blinds (window on the left
  // wall at z 6.4), falling across the closet door right where the crack is, so the dark gap reads
  const win = new THREE.Vector3(LAYOUT.room.x0 + 0.4, 6.2, 6.4 + 1.6); // the window's far end (the line clears Milo)
  const moonT = new THREE.Vector3(CL.x - 0.2, 3.6, CL.z + CL.w / 2 - 0.45); // across the leaf's knob edge, the gap and the frame
  const moon = softSpot(scene, { color: 0xa9c6ff, intensity: params.mi ?? 300, distance: 40, angle: 0.1, penumbra: 0.0, decay: 1.0, pos: win, target: moonT, mapSize: 2048, bias: -0.0002, normalBias: 0.01 });
  moon.map = sliverTexture({ width: params.mw ?? 0.1, soft: 0.6, height: 0.92, tail: 0.25, bands: 6 });
  // storyboard cheat: Milo now stands left of the crack, and the sliver's vertical plane grazes his left (screen-right)
  // arm, laying a hot moon stripe down his sleeve. A shadow-only card (invisible to the camera) just on the window
  // side of that arm keeps the stripe on the closet leaf only. Its top sits at the shoulder line, so it blocks only rays
  // that Milo's body would already stop.
  if (params.moonBlock ?? true) {
    const ab = new THREE.Box3().setFromObject(r.armL), ac = ab.getCenter(new THREE.Vector3());
    const toWin = win.clone().sub(ac).setY(0).normalize();
    const top = ab.max.y + 0.06;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.5, top), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    card.position.copy(ac).addScaledVector(toWin, 0.75).setY(top / 2);
    card.lookAt(card.position.clone().add(toWin));
    card.castShadow = true; card.name = 'MOON_BLOCK';
    scene.add(card);
  }
  // the night fill: deep blue-black, but the walls, doors and furniture stay readable shapes
  const fill = new THREE.RectAreaLight(0x40548a, params.nf ?? 3.0, 8, 6); fill.position.set(-4, 7.5, 6); fill.lookAt(0, 2, -6); scene.add(fill);
  // the window's cold glow on the fridge's side and the kitchen corner, so the fridge reads as a cream shape
  const winFill = new THREE.PointLight(0x5a74b0, params.wf ?? 6, 9, 1.4); winFill.position.set(LAYOUT.room.x0 + 1.5, 6.0, 5.5); scene.add(winFill);
  const hallFill = new THREE.PointLight(0x4a6aa8, params.hf ?? 8, 9, 1.6); hallFill.position.set(-1.5, 7.5, -9.5); scene.add(hallFill);

  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.35; f.material.envMapIntensity = 0.5; }

  const camera = new THREE.PerspectiveCamera(params.fov ?? 56, W / H, 0.05, 200);
  camera.position.copy(C);
  camera.lookAt(...(params.cl || [0.8, 3.4, -6.4])); // a touch wider and panned right: the hallway opening's trim and header frame the right edge, so the closet reads deep down the hall
  const head = r.head.getWorldPosition(new THREE.Vector3());
  const lArm = handPos(r.armL);
  const fEdge = fridge.localToWorld(new THREE.Vector3(1.5, 5.0, 1.4)), fEdgeLow = fridge.localToWorld(new THREE.Vector3(1.5, 1.0, 1.4));
  report(params, camera, W, H, { fEdge, fEdgeLow, lArm, head, miloFeet: mp, phone: ph, note: noteW, noteEdge: noteW.clone().add(new THREE.Vector3(0, -1.0, 0)), gap: gapPt, closetTop: new THREE.Vector3(CL.x, CL.h, CL.z), door: new THREE.Vector3(0, 0.1, LAYOUT.door.z), trimR: new THREE.Vector3(3.5, 4, -4), trimL: new THREE.Vector3(-3.5, 4, -4), coats: new THREE.Vector3(-3.25, 5, -11.6), knob: new THREE.Vector3(3.3, 3.3, -7.3), fridge: doorC.clone().setY(4) });
  const dbg = debugCamera(scene, params, W, H, new THREE.Vector3(-2, 2, -3), camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(head), aperture: params.ap ?? 0.0009, maxblur: 0.007 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: params.ex ?? 1.25 };
}
