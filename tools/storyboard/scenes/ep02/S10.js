// S10 (B15 0:27.04-0:29.00, 1.96 s = 59 frames; B16 0:29.00-0:30.80, 1.80 s = 54 frames): the aftermath, wide from the
// living room into the hallway, static. Hard cut: the slam itself is never shown.
// B15: the closet is SHUT and the fingers are gone (the slats' gaps pure black, Part 1's void). The couch has been turned
//   lengthwise down the hallway; Brody, barefoot on the floor at its LIVING-ROOM end (the end still out), shoves it the
//   last inch with both palms on the seat front until its back pins the lower half of the door (BARRICADE), grinning
//   at the room. Milo stands UP ON THE SEAT CUSHION, centred on the door, square to the slats and leaning in, both arms
//   up and both palms flat on the slats (the near/right one at chest height by the knob-side trim, the far/left one
//   high toward the hinge), holding the door shut, his scared face (miloScared) turned back over his right shoulder to
//   the room. The torn strip lies front-up by the couch's living-room-end front leg. Milo's phone lies face-down on
//   the far (front-door-end) arm, its flashlight shining straight up the slats: the key (the phone sits behind Milo's
//   legs from here; its pool on the slats reads). The gray throw is still folded on the near arm.
// B16: snap punch-in (edit, 122%): the throw is over the couch back against the slats (blanket 'back'); Brody, still on
//   the floor at the living-room end of the seat front, turns square to us, leans sideways and reaches in over the
//   seat, his left palm on the throw's front tuck where it comes down the back cushion (patting it in), grinning at
//   us, his right arm hanging loose; nothing sits between the lens and his hand, and his face is clear of both arms.
//   Milo holds his place. Rendered as its own params state ({beat: 16}) and cropped 122% on Brody and the throw in PIL
//   -> S10-punch.png.
// Blocking change vs the beat sheet (flagged): the sheet puts Brody at the front-door (hinge) end. From any living-room
//   lens that end sits behind Milo's legs, so Brody's patting hand and the throw were hidden. He works from the
//   living-room end instead and is at his front-door-end seat by S11 (B17, off-screen move). Milo is centred on the
//   door (right palm by the knob-side trim) instead of standing at the knob edge, which leaves Brody's arm a clear
//   3D path to the throw in front of Milo's shins.
// START (B15 f0): Brody mid-shove (the couch's living-room end still 0.25 out from the wall and 1.7 degrees off
//   parallel, Brody in a forward lunge, back leg out), Milo already up on the seat, braced (he rides it in).
// END (B15 f58): the couch pinned (BARRICADE.pos), Brody's lunge eased up, hands still on the seat's front edge.
// Composition: from the living room, eye y 7.6, 17 units back from the closet, looking down the hallway (fov 46, the
//   target tilted to y 2.75): the couch runs from the lower right toward the front door, the lit slats above its back
//   on the right, Milo's head and arms against the slats in the upper middle (head ~y 390 px), Brody at the couch's
//   living-room end on the left (head ~y 730 px), the front door at the far end; the strip on the floor by the near
//   leg (~y 1480 px, below the top of the caption band); the coffee table soft in the foreground under the captions.
// Blocking cheat (flagged): the couch covers the whole closet front (z -12.3..-4.2), so nobody can stand on the floor
//   against the door; Milo stands on the seat cushion instead (feet on the cushion, legs clear of the back cushion).
//   Rigid block arms: the palms touch the slats' plane at their nearest corner (no elbows); vertex-level hit tests show
//   no contact between the boys, the couch, the closet, the walls, the coats or the sneakers (B16: Brody's palm presses
//   into the soft throw a little, as a pat would).
// LIGHT (one key): the phone's cold #f4f7ff flashlight from the far arm, aimed up the slats (BARRICADE.phoneBeamTarget):
//   a hard, bright pool on the slats around Milo's hands. The slats bounce a weak cold fill back across the couch (area
//   light), a low cold night fill from the living room (behind the lens), a narrow cold face fill from the same side
//   on the boys' faces, a cold rim from the front-door end; fog on.
// DoF: focus on Brody's head, a small aperture (Milo readable too). Bloom only on the lit slats / LED.
// Screen direction: we look -z toward the front door; screen right = +x (the closet wall).
//
// ANIMATION PLAN (local time; frame = t * 30)
//   B15 f0-f8   Brody's last shove: the couch slides 0.25 to the wall and squares up (EASE.out); Milo rides it on the
//               seat, his arms easing from reaching to braced. On contact (f8, the couch-leg scrape ends): a 2-frame
//               jolt on the couch (0.02) and the slats (shadow shake), Milo's head bobs.
//       f8-f58  hold: Brody straightens from the lunge (f8-f20, EASE.inOut), dusts his hands, still grinning at the
//               room; Milo stays braced, breathing fast (amp 0.8, 1.2 s). The flashlight never moves (it lies on the arm).
//   B16 f0-f54  (under the punch-in) Brody whips the throw off the near arm and over the back in one swept toss
//               (blanketStart 'arm' -> 'back', f0-f14, a cheated reach: the cloth flies the last metre on its own,
//               motion blur 3), leans in over the seat and smooths the front tuck (f14-f32), pats it twice (f34, f42: the 'pats' in
//               the mix; the hand lifts 0.25 and drops, EASE.in), nods to camera (f44-f52).
//   Motion blur: 2 sub-frames on the shove (f0-f8) and the pats, 1 on holds.
import * as THREE from 'three';
import { makeApartment2, flashlightRig, BARRICADE } from '../../lib/ep02-set.js';
import { raiseThrow } from '../../lib/ep02-g1117.js';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { report, aimLimb, handPos, blankPhone } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { nightLook, underlitDecal, figBox, hits } from '../../lib/ep02-g0410.js';

export const CAMERA = { pos: [-1.0, 7.6, 8.5], target: [0.6, 2.75, -8.6], fov: 46, label: 'wide: the barricade from the living room, tilted down a hair so the strip clears the caption band' };
export const PUNCH = { tag: 'punch', from: 'params {beat: 16}', zoom: 1.22, centre: 'Brody and the blanket', what: 'Brody pats the throw', cropPx: [158, 63, 885, 1574] }; // crop box (x, y, w, h) in the 1080x1920 {beat:16} render, scaled back up to 1080x1920

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// slide a figure along x until the ends of its block arms land on their targets (rigid arms: the figure moves, not the
// hands). arms = [[limb, target], ...]; along = 0 is the hand's end face.
function landHands(fig, arms, { iters = 10, twist = 0 } = {}) {
  for (let i = 0; i < iters; i++) {
    fig.updateMatrixWorld(true);
    let dx = 0;
    for (const [limb, tgt] of arms) { aimLimb(limb, tgt, twist); dx += tgt.x - handPos(limb, 0).x; }
    fig.position.x += dx / arms.length;
  }
  fig.updateMatrixWorld(true);
  for (const [limb, tgt] of arms) aimLimb(limb, tgt, twist);
}

// a stiff toy lunge: the whole body tilts forward about the hips' line, the front leg near vertical, the back leg
// straight out behind; then the figure is dropped so its lowest leg corner sits on the floor
function lunge(fig, lean, { back = 0.45, front = -0.05, floorY = 0 } = {}) {
  const r = fig.userData.rig;
  // body: a POSITIVE x rotation tips its top toward the figure's front (+z); a hanging limb's world swing is the body's
  // plus its own, and a NEGATIVE limb rotation swings it forward
  r.body.rotation.set(lean, 0, 0);
  r.legL.rotation.set(front - lean, 0, 0.03);
  r.legR.rotation.set(back - lean, 0, -0.03);
  fig.position.y = 0; fig.updateMatrixWorld(true);
  let minY = Infinity;
  for (const leg of [r.legL, r.legR]) minY = Math.min(minY, new THREE.Box3().setFromObject(leg).min.y);
  fig.position.y = floorY - minY;
  fig.updateMatrixWorld(true);
}

// slide a figure along x so that `part`'s precise world box ends at maxX
function clearX(fig, part, maxX) {
  fig.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(part, true);
  fig.position.x += maxX - b.max.x; fig.updateMatrixWorld(true);
}

// a rigid block arm whose hand presses on a wall at x = xFace: aim at (xFace, y, z), then raise / lower the aim until
// the arm's nearest corner just touches the plane (with no elbow, the elevation is the only freedom). Returns the aim.
function touchWall(limb, xFace, y0, z, { iters = 16 } = {}) {
  const tgt = V(xFace, y0, z), b = new THREE.Box3();
  limb.parent.updateWorldMatrix(true, false);
  const sy = limb.getWorldPosition(new THREE.Vector3()).y, sg = y0 >= sy ? 1 : -1; // keep the arm on its side of level
  for (let i = 0; i < iters; i++) { aimLimb(limb, tgt); b.setFromObject(limb, true); tgt.y += sg * (b.max.x - xFace) * 1.5; }
  aimLimb(limb, tgt);
  return tgt;
}

// a hand resting ON a surface below it: lower / raise the aim until the arm's lowest corner sits on the obstacle's top
function settleOn(limb, tgt, obstacles, { iters = 10 } = {}) {
  for (let i = 0; i < iters; i++) {
    aimLimb(limb, tgt); limb.updateMatrixWorld(true);
    let d = 0; for (const o of obstacles) for (const h of [...hits(limb, o, { verts: true }), ...hits(o, limb, { verts: true })]) d = Math.max(d, h[2]);
    if (d < 0.01) break;
    tgt.y += d + 0.01;
  }
  aimLimb(limb, tgt);
}

// move a figure along `dir` until `parts` stop intersecting `obstacles` (vertex-level), re-aiming after each step
function backOff(fig, parts, obstacles, dir, reaim, { iters = 60, step = 0.04 } = {}) {
  for (let i = 0; i < iters; i++) {
    fig.updateMatrixWorld(true);
    let d = 0;
    for (const p of parts) for (const o of obstacles) for (const h of [...hits(p, o, { verts: true }), ...hits(o, p, { verts: true })]) d = Math.max(d, h[2]);
    if (d < 0.01) return;
    fig.position.addScaledVector(dir, Math.min(d + 0.01, step)); fig.updateMatrixWorld(true);
    if (reaim) reaim();
  }
}

// turn a head (yaw about the neck) toward a world point, minus `off` rad (positive off = turned less far, toward the
// figure's front); figures face (sin a, 0, cos a) for rotation.y = a
function turnHeadTo(fig, head, pt, { off = 0, tilt = 0, roll = 0 } = {}) {
  const hp = head.getWorldPosition(new THREE.Vector3());
  let yaw = Math.atan2(pt.x - hp.x, pt.z - hp.z) - fig.rotation.y;
  yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  yaw -= Math.sign(yaw) * off;
  head.rotation.set(tilt, yaw, roll);
  fig.updateMatrixWorld(true);
}

export default async function ({ W, H, params, renderer }) {
  const beat = params.beat ?? 15;
  const scene = new THREE.Scene();
  const apt = makeApartment2(beat === 16 ? 'B16' : 'B15', { ceilingLights: false });
  // B16: the throw goes up the slats to the same height as in B17-B25 (S11-S16), its top tucked into a louver gap
  if (beat === 16 && (params.raise ?? 1)) raiseThrow(apt);
  scene.add(apt);
  const env = nightLook(renderer, scene, apt, { hemi: params.hemi ?? 0.16, fog: 0.012, env: 0.2 });
  const ud = apt.userData, couch = ud.couch;

  // ---- the couch: START = 0.35 out from the wall, 2 degrees off; END / B16 = pinned
  const k = params.push ?? (beat === 15 && params.tag !== 'end' ? 1 : 0);
  couch.position.copy(BARRICADE.pos).add(V(-0.25 * k, 0, 0));
  couch.rotation.y = BARRICADE.rotY - 0.03 * k; // the living-room end (where Brody shoves) is the one still out
  couch.updateMatrixWorld(true);
  const off = couch.position.x - BARRICADE.pos.x;

  // ---- Milo's phone face-down on the far arm (couch-local, so it rides the couch), LED up the slats
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: 1.2 });
  const PP = BARRICADE.phoneOnArm.clone().add(V(off, 0.02, 0));
  phone.position.copy(couch.worldToLocal(PP.clone()));
  couch.add(phone); couch.updateMatrixWorld(true);
  phone.lookAt(phone.getWorldPosition(new THREE.Vector3()).add(V(0.0, -1, 0.06))); // screen down, a hair tipped
  phone.rotateZ(0.35); phone.updateMatrixWorld(true);
  const fl = flashlightRig(scene, phone, { target: BARRICADE.phoneBeamTarget, intensity: params.fl ?? 130, angle: params.ang ?? 0.42, penumbra: 0.75, spill: 0.25, coneOpts: { radius: 0.3, strength: 0.05, length: 1.6 } });

  const CAM = V(...(params.cp || CAMERA.pos));
  const SLATS = 3.41; // the slats' / trims' front face (closet shut)

  // ---- Milo standing on the seat cushion on the knob side of the door, leaning his weight into it: both palms high on
  // the slats (the near/right one level with his shoulder right by the knob-side trim, the far/left one higher toward
  // the hinge), his feet toward the seat's front edge (a clear channel between his shins and the back cushion), his
  // scared face turned back over his right shoulder to the room
  const milo = makeMilo(); scene.add(milo);
  setFace(milo, FACE_VARIANTS.miloScared); underlitDecal(milo);
  const mr = milo.userData.rig;
  milo.rotation.y = Math.PI / 2 - (params.mturn ?? -0.02); // square to the slats (both palms land on them)
  lunge(milo, params.mlean ?? 0.3, { back: params.mback ?? 0.14, front: -0.02, floorY: BARRICADE.seatTopY });
  const mz = params.mz ?? -8.75;
  milo.position.set(1.0 + off, milo.position.y, mz);
  const mT = [[mr.armR, V(SLATS - 0.05, params.myr ?? 5.6, params.mzr ?? -7.35)], [mr.armL, V(SLATS - 0.05, params.myl ?? 7.2, params.mzl ?? -9.85)]];
  landHands(milo, mT);
  backOff(milo, [mr.torso, mr.legL, mr.legR, mr.head], [couch, ud.blanket].filter(Boolean), V(-1, 0, 0));
  // rigid arms (no elbows): the palms' heights follow from his distance to the door (the near arm angles down as much
  // as the far one angles up). Slide him in x until the near palm sits at chest height, below his face from the lens
  for (let i = 0; i < 30; i++) {
    milo.updateMatrixWorld(true);
    const tR = touchWall(mr.armR, SLATS, mT[0][1].y, mT[0][1].z);
    if (Math.abs(tR.y - mT[0][1].y) < 0.1) break;
    milo.position.x += tR.y > mT[0][1].y ? 0.025 : -0.025;
  }
  milo.updateMatrixWorld(true);
  const mPalms = mT.map(([l, tg]) => [l, touchWall(l, SLATS, tg.y, tg.z)]);
  turnHeadTo(milo, mr.head, CAM, { off: params.mlook ?? -0.1, tilt: params.mtilt ?? -0.1, roll: 0.05 });

  // ---- Brody, at the couch's LIVING-ROOM end (the end that was still out), on the floor at the seat front
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  underlitDecal(brody);
  const br = brody.userData.rig;
  let bHands;
  if (beat === 16) {
    // turned square to us, beaming, leaning sideways toward the couch: his LEFT arm reaching in over the seat, the palm
    // on the throw's front tuck where it comes down the back cushion (in front of Milo's shins: nothing between it and
    // the lens, the throw rising past it up the slats); his right arm hangs loose; his grin well clear of both arms
    const bz = params.bz ?? -6.05, roll = params.broll ?? 0.12;
    brody.rotation.y = params.bturn ?? 0.12; // faces +z (the lens), a hair toward the couch
    br.body.rotation.set(0, 0, -roll);       // top toward +x (the couch)
    br.legL.rotation.set(0, 0, roll - 0.02); br.legR.rotation.set(0, 0, roll + 0.03);
    brody.position.set(params.bx ?? -1.3, 0, bz); brody.updateMatrixWorld(true);
    let minY = Infinity; for (const l of [br.legL, br.legR]) minY = Math.min(minY, new THREE.Box3().setFromObject(l, true).min.y);
    brody.position.y -= minY; brody.updateMatrixWorld(true);
    const pat = V(params.px ?? 2.35, (params.py ?? 3.4) + (params.pat ?? 0), params.pz ?? -7.8); // the throw's front tuck
    // the right arm hangs a little out from his side (set before any contact test)
    br.armR.rotation.set(-0.06, 0, -0.1);
    landHands(brody, [[br.armL, pat]]);
    backOff(brody, [br.torso, br.legL, br.legR, br.armR], [couch], V(-1, 0, 0), () => aimLimb(br.armL, pat));
    brody.updateMatrixWorld(true);
    bHands = [[br.armL, pat]];
  } else {
    // B15: facing the couch, both palms on the seat front, shoving with his whole body (START: a deep lunge)
    brody.rotation.y = Math.PI / 2;
    const bz = params.bz ?? (k > 0.5 ? -6.3 : -6.2);
    const lean = params.blean ?? (k > 0.5 ? 0.26 : 0.12);
    lunge(brody, lean, { back: params.bback ?? (k > 0.5 ? 0.26 : 0.12), front: -0.05 });
    brody.position.set(-1.2 + off, brody.position.y, bz);
    const sx = BARRICADE.seatFrontX + off - 0.1 - 0.12 * k; // the couch's living-room end is 0.12 further out at START
    bHands = [[br.armR, V(sx, params.bhy ?? 2.25, bz + 0.55)], [br.armL, V(sx, params.bhy ?? 2.25, bz - 0.5)]]; // far palm clear of Milo's feet
    landHands(brody, bHands);
    // rigid block hands: back the whole figure off until the hands' corners just touch the seat front
    backOff(brody, [br.armR, br.armL], [couch], V(-1, 0, 0), () => bHands.forEach(([l, tg]) => aimLimb(l, tg)));
  }
  if (beat === 16) { br.head.rotation.set(params.btilt ?? -0.12, params.byaw ?? -0.1, params.bheadroll ?? 0.12); brody.updateMatrixWorld(true); }
  else turnHeadTo(brody, br.head, CAM, { off: params.blook ?? -0.3, tilt: params.btilt ?? -0.12, roll: 0.06 });

  // ---- light: the phone's beam up the slats is the key; the slats bounce it back weakly; cold room fill; rim
  const bounce = new THREE.RectAreaLight(0xdfe6f4, params.bounce ?? 1.2, 3.0, 4.0); bounce.position.set(3.3, 5.6, -8.6); bounce.lookAt(-1, 4.6, -8.2); scene.add(bounce);
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cold ?? 1.9, 9, 6); cold.position.set(-1.5, 7.0, 1.5); cold.lookAt(1.0, 3.0, -8.5); scene.add(cold);
  // a soft cold face fill from the living-room window side (behind the lens), narrow, on the boys' faces only
  const faceFill = new THREE.SpotLight(0x9db2e6, params.ff ?? 14, 40, 0.12, 0.9, 1.2);
  faceFill.position.set(-1.6, 8.8, 6.5);
  faceFill.target.position.copy(mr.head.getWorldPosition(new THREE.Vector3())).lerp(br.head.getWorldPosition(new THREE.Vector3()), 0.45);
  scene.add(faceFill, faceFill.target);
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 10, 18, 0.55, 0.9, 1.5); rim.position.set(-1.0, 8.6, -13.2); rim.target.position.set(0.8, 4.0, -8.5); scene.add(rim, rim.target);

  const camera = new THREE.PerspectiveCamera(params.fov ?? CAMERA.fov, W / H, 0.05, 200);
  camera.position.set(...(params.cp || CAMERA.pos)); camera.lookAt(...(params.ct || CAMERA.target));
  camera.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  const bHead = br.head.getWorldPosition(new THREE.Vector3()), mHead = mr.head.getWorldPosition(new THREE.Vector3());
  report(params, camera, W, H, { brodyHead: bHead, miloHead: mHead, miloHandR: handPos(mr.armR, 0), miloHandL: handPos(mr.armL, 0), brodyHandR: handPos(br.armR, 0), phone: PP, strip: V(BARRICADE.strip.x, 0, BARRICADE.strip.z), brodyBack: figBox(brody).min.clone().setY(0.3), slatsTop: V(3.45, 7.4, -8.6), couchNear: V(1.66 + off, 3.1, -4.2) });
  if (params.report) {
    const hz = new THREE.Vector3(0, 0, 1).transformDirection(mr.head.matrixWorld), bz2 = new THREE.Vector3(0, 0, 1).transformDirection(br.head.matrixWorld);
    console.error('FACEDIR milo ' + hz.toArray().map((v) => +v.toFixed(2)) + ' brody ' + bz2.toArray().map((v) => +v.toFixed(2)));
    const uniq = (l) => [...new Set(l.map((h) => JSON.stringify(params.report > 1 ? [h[0], h[1], h[3], +h[2].toFixed(2)] : [h[3], +h[2].toFixed(2)])))].slice(0, 8);
    const box = (f) => { const b = figBox(f); return [b.min.toArray().map((v) => +v.toFixed(2)), b.max.toArray().map((v) => +v.toFixed(2))]; };
    console.error('BOX milo ' + JSON.stringify(box(milo)) + ' brody ' + JSON.stringify(box(brody)) + ' hands M ' + JSON.stringify(mPalms.map(([l]) => handPos(l, 0).toArray().map((v) => +v.toFixed(2)))) + ' B ' + JSON.stringify(bHands.map(([l]) => handPos(l, 0).toArray().map((v) => +v.toFixed(2)))));
    for (const [n, f] of [['milo', milo], ['brody', brody]]) {
      console.error('HITS ' + n + ' couch ' + JSON.stringify(uniq(hits(f, couch, { verts: true }))) + ' rev ' + JSON.stringify(uniq(hits(couch, f, { verts: true }))) + ' closet ' + JSON.stringify(uniq(hits(f, ud.closet, { verts: true }))));
    }
    console.error('HITS boys ' + JSON.stringify(uniq(hits(brody, milo, { verts: true }))));
    if (params.report > 1) for (const [n, f] of [['milo', milo], ['brody', brody]]) {
      const hs = hits(f, apt, { verts: true }).filter((h) => h[3][1] > 0.05 || h[2] > 0.05).filter((h) => !/COUCH2|CLOSET/.test(h[1]));
      console.error('APT ' + n + ' ' + JSON.stringify([...new Set(hs.map((h) => h[1] + '@' + JSON.stringify(h[3]) + ':' + h[2]))].slice(0, 8)));
    }
    if (params.report > 1) { const tb = new THREE.Box3().setFromObject(mr.torso); console.error('MTORSO ' + JSON.stringify([tb.min.toArray().map((v) => +v.toFixed(2)), tb.max.toArray().map((v) => +v.toFixed(2))]) + ' shR ' + mr.armR.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) + ' shL ' + mr.armL.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) + ' armLen ' + (mr.armR.userData.length) + ' scale ' + milo.scale.toArray()); }
    if (params.report > 1) for (const [n, f] of [['milo', milo], ['brody', brody]]) for (const part of ['head', 'torso', 'armL', 'armR', 'legL', 'legR']) {
      const R = f.userData.rig[part], out = [];
      for (const [tn, tgt] of [['couch', couch], ['closet', ud.closet], [n === 'milo' ? 'brody' : 'milo', n === 'milo' ? brody : milo]]) {
        const a = hits(R, tgt, { verts: true }), b = hits(tgt, R, { verts: true });
        if (a.length || b.length) out.push(tn + ':' + Math.max(0, ...a.map((h) => h[2])).toFixed(2) + '/' + Math.max(0, ...b.map((h) => h[2])).toFixed(2) + '@' + JSON.stringify((a[0] || b[0])[3]));
      }
      if (out.length) console.error('PART ' + n + '.' + part + ' ' + out.join(' '));
    }
  }

  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(bHead), aperture: params.ap ?? 0.0004, maxblur: 0.004 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  function setState(t) { fl.update(); }
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(t) { live.frame(t, setState, 1); },
  };
}
