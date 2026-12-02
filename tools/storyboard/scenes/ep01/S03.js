// S03 (0:03.2-0:05.6, 72 frames, 2.4 s): medium shot from beside the old fridge in the dark kitchen corner, looking
// back across the living room at Milo, slow push-in.
// The approved frame (S03.png): Milo a few steps from the fridge, phone at chest height, its flashlight beam on the
// fridge door at the LEFT EDGE of frame (the taped note's torn edge lit in the left foreground), spill on his face
// and hoodie. Deep in the soft background, in the entry hallway, the white slatted closet door stands OPEN A CRACK
// with pure darkness in the gap; a thin cold vertical sliver of moonlight from the living-room blinds falls across it
// so the gap reads. The warm strip under the front door is ON (small, far).
// Screen direction: Milo faces screen left (toward the fridge); the hallway opening is behind him, screen right.
// Storyboard cheat (kept): the fridge is pulled forward and turned toward Milo so note and closet fit one frame.
//
// ANIMATION PLAN (local time; frame = t * 30)
//   f0-f8        Milo holds the phone low at his chest, head tipped down to the glowing screen (screen glow only on
//                his face, flashlight OFF, the fridge and note dark), small breathing.
//   f9  (0.310)  FLASHLIGHT-ON: the LED snaps on and the cold white beam appears on this frame, pointing down at
//                the floor between him and the fridge (beam cone, a hot spot on the boards, cold bounce on him).
//   f12-f38      he RAISES the phone toward the fridge (eased, slight overshoot, settles by ~f44); the beam's hot
//                spot slides across the floor and up the fridge door onto the note's torn edge (the note lights up
//                as the beam arrives); his head comes up with the beam.
//   f44-f71      hold: breathing, a slow weight shift, a faint hand tremor that makes the beam breathe on the note;
//                one blink at f57-f59; dust motes drift through the beam.
//   camera       slow dolly-in (about 0.35 units over the shot) + very subtle handheld drift (tense).
//   continuity   closet OPEN A CRACK (dark gap) the whole shot; warm strip under the front door ON.
import * as THREE from 'three';
import { makeMilo, pose as figPose, setFace, FACE_VARIANTS as FV } from '../../lib/figures.js';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { g4, liveBake, motes, drift, remap, smooth, inOut, settle, clamp01, lerp, blinking } from '../../lib/anim-g1.js';
const { nightBase, nightEnv, metalEnv, closetVoid, fixClosetBaseboard, fixNoteTexture, darkenCeiling, floors, softSpot, aimLimb, handPos, blankPhone, phoneGlow, phoneLed, sliverTexture, beamCone } = g4;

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
  if (apt.userData.stripLight) apt.userData.stripLight.intensity = params.strip ?? 18;

  // ---- camera geometry first (everything is placed relative to the line of sight to the closet's gap)
  const Cpos = new THREE.Vector3(...(params.cp || [-8.0, 5.4, 3.4]));
  const gapPt = new THREE.Vector3(CL.x - 0.15, 3.4, CL.z + CL.w / 2 - 0.1);
  const d = gapPt.clone().sub(Cpos).setY(0).normalize();
  const right = new THREE.Vector3(-d.z, 0, d.x);
  const at = (dist, side) => Cpos.clone().setY(0).addScaledVector(d, dist).addScaledVector(right, side);

  // ---- the fridge, pulled forward beside the camera
  const fridge = apt.userData.fridge;
  const fa = params.fa ?? 1.42;
  const front = d.clone().negate().applyAxisAngle(new THREE.Vector3(0, 1, 0), fa);
  const doorC = at(params.fd ?? 4.8, params.fs ?? -1.75);
  const fp = doorC.clone().addScaledVector(front, -1.4);
  fridge.position.set(fp.x, 0, fp.z);
  fridge.rotation.y = Math.atan2(front.x, front.z);
  const note = fridge.userData.note; fixNoteTexture(note);
  note.position.x = params.nx ?? 0.2;

  // ---- Milo, a few steps from the fridge, facing it (3/4 toward the camera)
  const milo = makeMilo();
  // (0.12 further screen-left than the still: with his idle sway the moon sliver must never graze his face)
  const mp = at(params.md ?? 10.0, params.ms ?? -1.47);
  milo.position.set(mp.x, 0, mp.z);
  scene.add(milo);
  const toFridge = doorC.clone().sub(mp).setY(0).normalize();
  const RY = Math.atan2(toFridge.x, toFridge.z) + (params.my ?? -0.15);
  milo.rotation.y = RY;
  const r = milo.userData.rig;
  const BODY_Y = r.body.position.y;
  figPose(milo, { armL: [0.06, 0, 0.06], head: [0.05, params.mh ?? -0.2, 0] });
  scene.updateMatrixWorld(true);
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: params.si ?? 0.7 });
  scene.add(phone);
  const ledMesh = phoneLed(phone, { strength: 4 });
  const LED_COL = ledMesh.material.color.clone();
  phoneGlow(phone, { color: 0x9fc4ff, rect: 1.2, point: 0, dist: 3 });
  scene.updateMatrixWorld(true);
  const noteW = new THREE.Vector3(); note.getWorldPosition(noteW);
  const beamTarget = noteW.clone().add(new THREE.Vector3(0, -0.85, 0));            // the approved aim (torn edge)
  const floorPt = mp.clone().lerp(doorC, 0.55).setY(0.05);                         // before the raise: the boards

  // ---- light (as approved; the flashlight pieces are re-aimed every frame)
  const flash = softSpot(scene, { intensity: params.fi ?? 16, distance: 20, angle: 0.3, penumbra: 0.55, decay: 1.4, pos: new THREE.Vector3(), target: beamTarget, mapSize: 2048 });
  const FLASH_I = flash.intensity;
  const keyPos = at((params.fd ?? 4.8) + 1.8, (params.fs ?? -1.75) + 2.2).setY(4.9);
  const noteKey = softSpot(scene, { intensity: params.nk ?? 5, distance: 12, angle: 0.2, penumbra: 0.75, decay: 1.4, pos: keyPos, target: noteW.clone().add(new THREE.Vector3(0, -0.6, 0)), mapSize: 1024 });
  const NOTEKEY_I = noteKey.intensity;
  const cone = beamCone(scene, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1, 0), { radius: 0.7, strength: params.bs ?? 0.05, length: 1 });
  const CONE_COL = cone.material.uniforms.uColor.value.clone();
  const bounce = new THREE.PointLight(0xdfe6ff, params.bo ?? 3, 6, 1.6); scene.add(bounce);
  const BOUNCE_I = bounce.intensity;
  const glow = new THREE.PointLight(0x9fc4ff, params.gl ?? 2.5, 2.5, 2); scene.add(glow);
  const GLOW_I = glow.intensity;
  // the moonlight sliver across the closet's crack (+ the shadow-only card that keeps it off Milo's arm). The cone has a
  // hair of penumbra: with penumbra 0 three.js evaluates smoothstep(e, e, x), undefined in GLSL, and SwiftShader drew a
  // razor-thin moonlit line down Milo's cheek (also visible in the approved still) that flickered as he moved
  const win = new THREE.Vector3(LAYOUT.room.x0 + 0.4, 6.2, 6.4 + 1.6);
  const moonT = new THREE.Vector3(CL.x - 0.2, 3.6, CL.z + CL.w / 2 - 0.45);
  const moon = softSpot(scene, { color: 0xa9c6ff, intensity: params.mi ?? 300, distance: 40, angle: 0.1, penumbra: params.mpen ?? 0.03, decay: 1.0, pos: win, target: moonT, mapSize: 2048, bias: -0.0002, normalBias: 0.01 });
  moon.map = sliverTexture({ width: params.mw ?? 0.1, soft: 0.6, height: 0.92, tail: 0.25, bands: 6 });
  {
    const ab = new THREE.Box3().setFromObject(r.armL), ac = ab.getCenter(new THREE.Vector3());
    const toWin = win.clone().sub(ac).setY(0).normalize();
    const top = ab.max.y + 0.06;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.5, top), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    card.position.copy(ac).addScaledVector(toWin, 0.75).setY(top / 2);
    card.lookAt(card.position.clone().add(toWin));
    card.castShadow = true; card.name = 'MOON_BLOCK';
    scene.add(card);
  }
  const fill = new THREE.RectAreaLight(0x40548a, params.nf ?? 3.0, 8, 6); fill.position.set(-4, 7.5, 6); fill.lookAt(0, 2, -6); scene.add(fill);
  const winFill = new THREE.PointLight(0x5a74b0, params.wf ?? 6, 9, 1.4); winFill.position.set(LAYOUT.room.x0 + 1.5, 6.0, 5.5); scene.add(winFill);
  const hallFill = new THREE.PointLight(0x4a6aa8, params.hf ?? 8, 9, 1.6); hallFill.position.set(-1.5, 7.5, -9.5); scene.add(hallFill);
  metalEnv(scene, env, 2.5);
  for (const f of floors(apt)) { f.material.roughness = 0.35; f.material.envMapIntensity = 0.5; }

  // ---- dust motes: only visible where the beam passes
  const beam = { on: 0, from: new THREE.Vector3(), dir: new THREE.Vector3(0, -1, 0), len: 5 };
  const inBeam = (p) => {
    if (beam.on <= 0) return [0, 0, 0];
    const v = p.clone().sub(beam.from), s = v.dot(beam.dir);
    if (s < 0.2 || s > beam.len) return [0, 0, 0];
    const rr = v.addScaledVector(beam.dir, -s).length(), R = 0.12 + s * Math.tan(0.3) * 0.8;
    const k = beam.on * Math.exp(-(rr * rr) / (R * R)) * (1.6 / (1 + 0.25 * s));
    return [0.85 * k, 0.9 * k, 1.0 * k];
  };
  const dustBox = mp.clone().lerp(doorC, 0.5);
  const dustM = motes(scene, { n: 140, min: [dustBox.x - 3.2, 0.2, dustBox.z - 3.2], max: [dustBox.x + 3.2, 5.6, dustBox.z + 3.2], size: 0.03, seed: 21, speed: [0.03, -0.02, 0.02], wobble: 0.08, light: inBeam, opacity: 0.6 });

  // ---- camera + live render
  const camera = new THREE.PerspectiveCamera(params.fov ?? 56, W / H, 0.05, 200);
  const LOOK = new THREE.Vector3(...(params.cl || [0.8, 3.4, -6.4]));
  camera.position.copy(Cpos); camera.lookAt(LOOK);
  const head = new THREE.Vector3();
  r.head.getWorldPosition(head);
  // shadow-only helpers, present only for the shadow maps of the main render (hidden before the bokeh depth pass):
  // fillers behind the fridge door handles (they sit on the body's rounded corner with a hair of air behind them)
  const fillers = [];
  for (const h of fridge.children) {
    const p = h.geometry && h.geometry.parameters;
    if (!h.isMesh || !p || Math.abs(p.width - 0.18) > 1e-3 || Math.abs(p.height - 1.2) > 1e-3) continue;
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.3, 0.5), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    f.position.copy(h.position).add(new THREE.Vector3(0, 0, -0.18)); f.castShadow = true; f.visible = false; f.name = 'HANDLE_SLOT_FILL';
    fridge.add(f); fillers.push(f);
  }
  // the real moon sliver passes right beside his head and, with his idle motion, grazes his cheek: a head-sized
  // shadow-only card on the window side of his head (it follows the head) stops only rays the head itself would stop
  const faceBlock = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.5), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
  faceBlock.castShadow = true; faceBlock.visible = false; faceBlock.name = 'FACE_MOON_BLOCK'; scene.add(faceBlock);
  fillers.push(faceBlock);
  const hooks = { beforeMain: () => { for (const f of fillers) f.visible = true; }, afterMain: () => { for (const f of fillers) f.visible = false; } };
  const live = liveBake(renderer, scene, camera, W, H, { hooks, scale: params.scale ?? 0.75, bokeh: { focus: Cpos.distanceTo(head), aperture: params.ap ?? 0.0009, maxblur: 0.007 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 } });

  const ON = 0.31, dur = params.dur ?? 2.4;
  const HAND0 = new THREE.Vector3(-0.32, 2.85, 1.2), HAND1 = new THREE.Vector3(-0.25, 3.35, 1.55);
  const tgt = new THREE.Vector3(), led = new THREE.Vector3(), handW = new THREE.Vector3();
  function pose(t) {
    const breath = 1.3 * Math.sin(t * 2 * Math.PI / 1.3 + 1.0);  // NERVOUS (beat 3): quick, shallow breathing
    // ... and one quick nervous glance back over his shoulder toward the hallway (and the front door) during "Then he
    // vanished.", out and back in ~0.6 s
    const glance = smooth(remap(t, 1.55, 1.7)) * (1 - smooth(remap(t, 1.98, 2.18)));
    // the raise: aim 0 (floor) -> 1 (the note's torn edge), with a small overshoot that settles
    const a = settle(t, 0.4, 1.3, { overshoot: 0.05, settleTime: 0.3 });
    const lift = smooth(remap(t, 0.36, 1.2)); // the hand leads the beam a touch
    // body: breathing + slow weight shift toward the fridge as he lifts
    milo.rotation.y = RY + 0.012 * drift(t, 3, 0.5) - 0.03 * lift;
    r.body.position.set(0.012 * drift(t, 5, 0.6), BODY_Y + 0.02 * breath, 0.04 * lift);
    r.body.rotation.set(0.01 * breath + 0.03 * lift, 0, 0.012 * drift(t, 6, 0.6));
    r.armL.rotation.set(0.06 + 0.02 * breath, 0, 0.06 + 0.01 * drift(t, 7));
    // head: down at the screen, then up with the beam
    r.head.rotation.set(lerp(0.24, 0.05, smooth(remap(t, 0.45, 1.25))) + 0.012 * breath - 0.04 * glance,
      (params.mh ?? -0.2) + 0.015 * drift(t, 8, 0.7) + (params.glance ?? 1.15) * glance, 0.01 * drift(t, 9));
    milo.updateMatrixWorld(true);
    // right hand, phone at the end of it
    handW.copy(HAND0).lerp(HAND1, lift).add(new THREE.Vector3(0.013 * drift(t, 11, 7), 0.013 * drift(t, 12, 6.5), 0));  // trembling hand
    r.body.localToWorld(handW);
    aimLimb(r.armR, handW, 0.2);
    const ph = handPos(r.armR, 0.32);
    tgt.copy(floorPt).lerp(beamTarget, a).add(new THREE.Vector3(0, 0.06 * drift(t, 14, 4) * clamp01(t - 1.2), 0.05 * drift(t, 15, 3.5) * clamp01(t - 1.2)));  // the beam trembles on the note
    phone.position.copy(ph);
    phone.lookAt(ph.clone().multiplyScalar(2).sub(tgt)); // screen toward Milo, back (LED) toward the target
    phone.updateMatrixWorld(true);
    led.set(0.14, 0.36, -0.1); phone.localToWorld(led);
    // the flashlight: off until f9, then on (no fade: an LED)
    const on = t >= ON - 0.0125 ? 1 : 0;
    const dirB = tgt.clone().sub(led).normalize();
    flash.position.copy(led).addScaledVector(dirB, 0.45); flash.target.position.copy(tgt);
    flash.intensity = FLASH_I * on;
    noteKey.intensity = NOTEKEY_I * on * smooth(remap(a, 0.75, 1.0));
    ledMesh.material.color.copy(LED_COL).multiplyScalar(on ? 1 : 0.02);
    cone.visible = on > 0;
    cone.position.copy(led); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dirB);
    const blen = led.distanceTo(tgt); cone.scale.set(1, blen, 1); cone.material.uniforms.uLen.value = 1;
    cone.material.uniforms.uColor.value.copy(CONE_COL).multiplyScalar(on);
    bounce.position.copy(tgt).lerp(mp.clone().setY(4.2), 0.45); bounce.intensity = BOUNCE_I * on * (0.4 + 0.6 * a);
    glow.position.copy(ph).add(new THREE.Vector3(0, 0.6, 0)).addScaledVector(toFridge, -0.3); glow.intensity = GLOW_I;
    beam.on = on; beam.from.copy(led); beam.dir.copy(dirB); beam.len = blen;
    dustM.update(t);
    // face: worried default, one blink
    setFace(milo, blinking(t, [1.05], 0.1) ? FV.miloBlink : FV.milo);
    // camera: slow dolly-in + subtle handheld drift
    const k = smooth(remap(t, -0.5, dur + 0.5));
    camera.position.copy(Cpos).addScaledVector(LOOK.clone().sub(Cpos).normalize(), 0.35 * k).add(new THREE.Vector3(0.012 * drift(t, 31, 0.6), 0.01 * drift(t, 32, 0.5), 0.008 * drift(t, 33, 0.5)));
    camera.lookAt(LOOK.clone().add(new THREE.Vector3(0.02 * drift(t, 34, 0.4), 0.015 * drift(t, 35, 0.4), 0)));
    r.head.getWorldPosition(head);
    { const toW = win.clone().sub(head).normalize(); faceBlock.position.copy(head).addScaledVector(toW, 0.72); faceBlock.lookAt(faceBlock.position.clone().add(toW)); }
    live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  // sub-frames: 2 while the phone swings up, 1 otherwise
  const subs = (t) => params.mb ?? (t > 0.45 && t < 1.3 ? 2 : 1);
  const update = (t) => live.frame(t, pose, subs(t));
  update(0);
  return { scene: live.scene, camera: live.camera, update, post: { grain: 0.06, vignette: 0.55 }, exposure: params.ex ?? 1.25 };
}
