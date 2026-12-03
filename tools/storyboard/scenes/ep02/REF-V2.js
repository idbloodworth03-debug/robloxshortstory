// REF-V2: Part 2 v2 reference stills (NOT shots): local three.js renders that check the v2 set state and the new pieces
// from lib/ep02v2-set.js before the 13 setups are built. Output REF-V2-<tag>.png (pass params.tag).
//   cd tools/storyboard && node render.js ../../series/dont-open-the-door/ep02/storyboard 'scenes/ep02/REF-V2.js:1080x1920@{"view":"door","tag":"BEDROOM-DOOR"}'
// params.view:
//   'door'         Milo's bedroom door with its new peephole high in cracked paint, Brody's wristband hand on the knob for
//                  scale (B19 state), neutral test light.            params.dark = 1: the same frame in the 'dark' ambient.
//   'door-xcu'     S01-style extreme close-up of the bedroom-door peephole in the 'dark' ambient (params.dark = 0: neutral).
//   'hands'        Milo on the hall floor against the coat-hook wall, both hands clamped over his mouth (B19), neutral
//                  light. params.angle: 'front' (default) | '34'.
//   'asleep'       Brody asleep on the couch, the eyes-closed decal toward the lens (B15), neutral light (params.dark = 1).
//   'propped'      the propped-phone rig: Milo's phone on the hall floor against the black sneaker, its beam on the
//                  back-wall peephole between the coat sleeves (B11 night look: the rig is the only key).
//   'floor'        S08 blocking seen from the closet side: both boys sitting against the coat-hook wall, the propped
//                  phone in front of Milo, Brody holding up his dead phone beside his face (B12 night look; the propped
//                  rig and its closet bounce are the only light). params.px/py/pz move his phone hand target.
//   'dark-wide'    readability test in the 'dark' ambient (B17, S11-like): from behind the couch's left end, Brody asleep
//                  in the foreground (eyes-closed decal toward the lens), the bedroom door left of the black hall mouth
//                  (plain until B18), Milo a dim shape deep in the hall.
//   'closet'       the open closet in neutral light: the peephole moved up to Part 1's glint, the re-spaced coats with the
//                  brown wool coat behind, Part 1's strip on the closet floor.
//   'top'          debug: evenly lit top view of the hallway + living room blocking (B17 + B12 figures).
// params.beat / params.t override the beat state; params.cam / look / fov override a view's camera; params.fill / hemi /
// exposure override the dark ambient; params.report = 1 prints positions.
// The committed stills (storyboard/REF-V2-*.png) are: door -> BEDROOM-DOOR, door dark -> BEDROOM-DOOR-dark,
// door-xcu -> BEDROOM-DOOR-XCU-dark, hands -> MILO-HANDS-front, hands 34 -> MILO-HANDS-34, asleep -> BRODY-ASLEEP,
// propped -> PROPPED-PHONE, floor -> HALL-FLOOR, dark-wide -> DARK-WIDE, closet -> CLOSET, top -> LAYOUT-top.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { nightEnv, metalEnv, aimLimb, handPos, darkenCeiling, floors } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { nightLook, nightFill } from '../../lib/ep02-open.js';
import {
  makeApartmentV2, v2State, darkAmbient, proppedPhoneRig, deadPhone, seatOnHallFloor, miloHandsOverMouth, brodyAsleepPose,
  brodyHandOnKnob, BEDROOM_KNOB, PEEPHOLE_BEDROOM, PEEPHOLE_CLOSET, COUCH, FLOOR_SPOTS, SWITCH, BEDROOM_DOOR,
} from '../../lib/ep02v2-set.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function neutral(renderer, scene, { key, keyAt, keyI = 55, fills = [], hemi = 1.25 }) {
  scene.background = new THREE.Color(0x05070c);
  nightEnv(renderer, scene, { intensity: 0.35, warm: 0.4, cold: 1 });
  scene.add(new THREE.HemisphereLight(0x8fa6d6, 0x2a2118, hemi));
  const k = new THREE.SpotLight(0xdde4ff, keyI, 40, 0.75, 0.8, 1.4); k.position.copy(key); k.target.position.copy(keyAt);
  k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0005; scene.add(k, k.target);
  for (const [p, i, d] of fills) { const f = new THREE.PointLight(0xe8ecff, i, d, 1.5); f.position.copy(p); scene.add(f); }
  return () => { const pm = new THREE.PMREMGenerator(renderer); metalEnv(scene, pm.fromScene(new RoomEnvironment(), 0.04).texture, 0.9); };
}

export default async function ({ W, H, params, renderer }) {
  const view = params.view || 'door';
  const dark = params.dark !== undefined ? !!params.dark : view === 'dark-wide' || view === 'door-xcu';
  const beat = params.beat || { door: 'B19', 'door-xcu': 'B18', hands: 'B19', asleep: 'B15', propped: 'B11', floor: 'B12', 'dark-wide': 'B17', closet: 'B06', top: 'B12' }[view];
  const st = v2State(beat, params.t ?? (beat === 'B18' ? 2.5 : 0));
  const scene = new THREE.Scene();
  const apt = makeApartmentV2(st);
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }
  const ud = apt.userData;
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.03, 200);
  let finish = null, live = false, exposure = 1.1, post = { grain: 0.03, vignette: 0.35 }, bloom = { strength: 0.45, radius: 0.5, threshold: 0.85 };
  const rep = {};

  // ---------------------------------------------------------------- figures per view
  const milo = makeMilo(), brody = makeBrody({ sandals: false });
  const wantMilo = ['hands', 'floor', 'dark-wide', 'top'].includes(view);
  const wantBrody = ['door', 'asleep', 'floor', 'dark-wide', 'top'].includes(view) || (view === 'door-xcu' && params.brody);
  if (wantMilo) {
    scene.add(milo); seatOnHallFloor(milo, 'milo');
    const r = milo.userData.rig;
    r.armR.rotation.set(-0.45, 0, 0.05); r.armL.rotation.set(-0.45, 0, -0.05); r.head.rotation.set(0.05, 0, 0);
    if (st.miloHands === 'overMouth' || view === 'hands') rep.hands = miloHandsOverMouth(milo, { k: params.k ?? 1, ...(params.twist !== undefined ? { twist: params.twist } : {}), ...(params.hy !== undefined ? { handY: params.hy } : {}), ...(params.hx !== undefined ? { handX: params.hx } : {}) });
    else if (view === 'floor') { r.head.rotation.set(0.15, -0.55, 0); }
    else if (view === 'propped') { r.head.rotation.set(-0.15, 0, 0); }
  }
  let held = null;
  if (wantBrody) {
    scene.add(brody);
    if (view === 'door') {
      ud.bedroomDoor.knob.scale.setScalar(1.5);
      rep.knob = brodyHandOnKnob(brody, { turn: params.turn ?? 0.35, grip: params.grip ? BEDROOM_KNOB.clone().add(V(...params.grip)) : null });
      if (params.body === 0) { // only his right arm (for an S12-style crop)
        const r = brody.userData.rig;
        for (const o of [r.head, r.torso, r.armL, r.legL, r.legR]) o.visible = false;
      }
    }
    else if (view === 'asleep' || view === 'dark-wide') { /* posed after the camera exists (faceTo) */ }
    else if (view === 'floor' || view === 'top') {
      seatOnHallFloor(brody, 'brody');
      const r = brody.userData.rig;
      r.armR.rotation.set(-0.4, 0, 0.05); r.head.rotation.set(0.12, 0.35, 0);
      // B12: his LEFT hand holds his dead phone up in front of him, toward Milo, screen out
      const tgt = V(FLOOR_SPOTS.brody.x + (params.px ?? 1.6), params.py ?? 3.4, FLOOR_SPOTS.brody.z + (params.pz ?? -1.1));
      aimLimb(r.armL, tgt, 0.0);
      held = deadPhone({ scale: 1.1 }); scene.add(held);
      const hp = handPos(r.armL, -0.15);
      held.position.copy(hp);
      held.lookAt(hp.clone().add(V(0.9, 0.25, 0.25))); // screen (+z) out toward the closet side / Milo
      held.updateMatrixWorld(true);
    }
  }

  // ---------------------------------------------------------------- cameras + light per view
  if (view === 'door') {
    camera.fov = params.fov ?? 42; camera.position.set(...(params.cam || [-1.0, 4.9, 2.2])); camera.lookAt(...(params.look || [-6.1, 4.5, -3.85]));
    if (!dark) finish = neutral(renderer, scene, { key: V(-2.0, 8.6, 3.0), keyAt: V(-6.4, 4.6, -3.8), keyI: 60, fills: [[V(-6.0, 6.5, 0.5), 10, 7]] });
  } else if (view === 'door-xcu') {
    camera.fov = 30; camera.position.set(-6.45, 6.05, -1.55); camera.lookAt(PEEPHOLE_BEDROOM);
    if (!dark) finish = neutral(renderer, scene, { key: V(-4.5, 8.5, 1.0), keyAt: PEEPHOLE_BEDROOM, keyI: 40, fills: [[V(-6.6, 6.4, -1.8), 4, 4]] });
  } else if (view === 'hands') {
    const m = FLOOR_SPOTS.milo, head = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
    camera.fov = params.fov ?? 40;
    if (params.angle === '34') camera.position.set(m.x + 5.2, head.y + 0.5, m.z + 3.9); else camera.position.set(m.x + 6.0, head.y + 0.4, m.z);
    camera.lookAt(head.clone().add(V(0.3, -1.0, 0)));
    finish = neutral(renderer, scene, { key: V(m.x + 4.5, 7.5, m.z + 2.5), keyAt: head, keyI: 45, fills: [[V(m.x + 3.0, 3.5, m.z - 2.0), 6, 6]] });
  } else if (view === 'asleep') {
    camera.fov = params.fov ?? 46; camera.position.set(...(params.cam || [3.6, 9.2, 0.4])); camera.lookAt(...(params.look || [-1.6, 3.1, 2.9]));
  } else if (view === 'propped') {
    camera.fov = params.fov ?? 80; camera.position.set(...(params.cam || [-3.3, 2.3, -8.9])); camera.lookAt(...(params.look || [1.6, 1.9, -8.75]));
  } else if (view === 'floor') {
    camera.fov = params.fov ?? 80; camera.position.set(...(params.cam || [3.5, 4.2, -6.6])); camera.lookAt(...(params.look || [-2.8, 2.4, -7.7]));
  } else if (view === 'dark-wide') {
    camera.fov = params.fov ?? 60; camera.position.set(...(params.cam || [1.2, 6.6, 8.8])); camera.lookAt(...(params.look || [-3.4, 3.1, -2.0]));
  } else if (view === 'closet') {
    camera.fov = 60; camera.position.set(-2.6, 5.2, -7.6); camera.lookAt(4.6, 4.6, -8.5);
    finish = neutral(renderer, scene, { key: V(-1.5, 8.2, -5.0), keyAt: V(4.6, 4.5, -8.5), keyI: 55, fills: [[V(3.2, 6.6, -8.6), 9, 6], [V(0, 8.5, -11.5), 18, 16]] });
  } else if (view === 'top') {
    camera.fov = 60; camera.position.set(-1.5, 30, -2.5); camera.lookAt(-1.5, 0, -2.51);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 2.6)); scene.background = new THREE.Color(0x101418);
    apt.traverse((o) => { if (o.isMesh && o.position.y >= 9 && o.geometry && (o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'SphereGeometry' || o.geometry.type === 'BoxGeometry')) o.visible = false; });
    for (const o of apt.children) if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height >= 9 && o.position.y > 4) o.scale.y = 0.4;
  }
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);

  // Brody asleep needs the camera for faceTo
  if (wantBrody && (view === 'asleep' || view === 'dark-wide' || view === 'top')) {
    if (view !== 'top') brodyAsleepPose(brody, { couch: ud.couch, faceTo: camera.position, lazyArm: params.lazy ?? 0, sit: params.sit ?? 0 });
  }
  if (view === 'top') { const b2 = makeBrody({ sandals: false }); scene.add(b2); brodyAsleepPose(b2, { couch: ud.couch, faceTo: V(-4, 8, 6) }); }

  // light rigs that need the scene built
  if (view === 'propped' || view === 'floor') {
    const env = nightLook(renderer, scene, { hemi: 0.24, env: 0.2 });
    nightFill(scene, { fill: 0.9, rim: 0 });
    const rig = proppedPhoneRig(scene, { intensity: params.int ?? 30 });
    rig.setOn(params.on ?? 1);
    rep.phone = rig.phone.position.clone(); rep.led = rig.flash.ledPos.clone();
    finish = () => metalEnv(scene, env, 2.5);
    live = true; exposure = 1.25; post = { grain: 0.05, vignette: 0.5 };
  } else if (view === 'asleep' && !dark) {
    finish = neutral(renderer, scene, { key: V(-4.0, 8.5, 0.5), keyAt: V(-2.4, 3.6, 3.0), keyI: 50, fills: [[V(-5.0, 5.5, 1.5), 8, 7]] });
  }
  if (dark || view === 'dark-wide') {
    const at = { door: V(-6.4, 4.6, -3.8), 'door-xcu': PEEPHOLE_BEDROOM, asleep: V(-2.4, 3.6, 3.0), 'dark-wide': V(-2.0, 3.5, -3.0) }[view] || V(0, 3, -6);
    const amb = darkAmbient(renderer, scene, { camera, at, fill: params.fill ?? (view === 'door-xcu' ? 0.5 : undefined), hemi: params.hemi ?? undefined });
    finish = () => amb.finish(scene);
    live = true; exposure = params.exposure ?? 1.2; post = { grain: 0.05, vignette: 0.5 };
    // the propped phone is dead from B14: it still lies there, the screen black
    if (st.phone === 'propped') { const rig = proppedPhoneRig(scene, { cone: false }); rig.setOn(0); }
  }
  if (finish) finish();

  if (params.report) {
    const P = (v) => v && [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
    const out = { view, beat, knob: P(BEDROOM_KNOB), peepholeBedroom: P(PEEPHOLE_BEDROOM), peepholeCloset: P(PEEPHOLE_CLOSET), switch: P(SWITCH), door: P(BEDROOM_DOOR.pos),
      milo: wantMilo ? P(milo.position) : null, miloHead: wantMilo ? P(milo.userData.rig.head.getWorldPosition(V(0, 0, 0))) : null,
      brody: wantBrody ? P(brody.position) : null, brodyHead: wantBrody ? P(brody.userData.rig.head.getWorldPosition(V(0, 0, 0))) : null,
      handGap: rep.hands ? +rep.hands.gap.toFixed(3) : null, grip: rep.knob ? P(rep.knob.hand) : null, phone: P(rep.phone), led: P(rep.led), sneaker: P(ud.sneaker && ud.sneaker.position) };
    if (wantBrody) { const bb = new THREE.Box3().setFromObject(brody); out.brodyBox = [P(bb.min), P(bb.max)]; }
    if (wantMilo) { const mb = new THREE.Box3().setFromObject(milo); out.miloBox = [P(mb.min), P(mb.max)]; }
    console.error('REPORT ' + JSON.stringify(out));
  }
  if (!live) return { scene, camera, post, exposure };
  const lb = liveBake(renderer, scene, camera, W, H, { bloom });
  return { scene: lb.scene, camera: lb.camera, post, exposure, update(t) { lb.frame(t, () => {}, 1); } };
}
