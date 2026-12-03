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
// ANIMATION PLAN (step 4; ONE continuous clip, S10 = B15 + B16, 113 frames at 30 fps; local frame f = t * 30; events
// from edit/timeline.json, keyed LEAD = 0.3 frame early so every motion-blur sub-frame sees them). CAMERA LOCKED OFF
// (the wide above; the B16 122% punch-in from f59 is an edit crop). DoF focus on Brody's head, every frame. No lip-sync;
// Brody never blinks; Milo does not blink either (one scared decal, no blink in this shot).
//   f0      whoosh-slam (hard cut to the aftermath): the closet shut, no fingers. The couch's living-room end still
//           0.25 out (1.7 degrees off), Brody in his deep lunge, palms on the seat front (= the approved S10 START).
//           Milo already up on the seat, leaning in, both arms raised a little up and back off the slats.
//   f0-f5   Milo's palms swing in (ease-in, accelerating) and land flat on the slats ON f5 (slam): full contact on the
//           event frame, no overshoot into the door: the palms are flat by t = 4.7/30, so all 6 sub-frames of f5 see
//           them still and f5's hand centroid = f6's (his body does NOT lurch: that slid the palms). The shut leaf
//           jolts 0.03 into the frame and rings out over ~6 frames (+ a 0.006 vertical rattle); 64 dust specks
//           (0.04-0.07, opacity 0.9, lit >= 0.32) are ALL born on f5 at full opacity (impactDust, ep02-anim-g2.js),
//           burst off the head trim (already clear of the ledge on f5), then fall, sway and fade down the lit slats.
//           Milo's palms stay ON the slats from f5 (re-solved every frame: rigid arms touch the
//           slats' plane at their nearest corner). Scared breathing: 1.3 s cycle at 1.3x amplitude, head held turned
//           back to the lens.
//   f0-f35  Brody strains on the seat front (feet planted; his lean is solved every frame so his palms stay on the
//           seat; a 9 Hz effort tremble, heavy breathing 1.4 s).
//   f36-f43 anticipation: he eases back 0.05 rad (palms lift a hair off the seat: a re-grip), then
//   f44     couch-scrape: the last shove. The couch starts moving ON f44 (fast start, (1-u)^2.2), slides 0.25 and squares
//           up, PINNED by f56 (+0.4 s), a 0.006 rebound ring on contact and a small jolt in the leaf. Brody's lean
//           grows with it (palms riding the seat front, feet planted). Milo rides the couch: his lean eases 0.057 so
//           his shoulders stay put while his feet slide in under him; palms re-solved on the slats every frame.
//   f53-f59 Brody lets go and straightens (lean 0.2): his right hand first lifts straight up off the seat front (the
//           couch's near arm is right beside it), then swings forward over the arm; a 0.1 hop-step (feet off the floor
//           while they move) pulls his back leg in and brings him to the near arm: inside the punch-in crop from f59.
//   f59     punch-blanket (edit only: 122% crop, PUNCH.cropPx = [110, 63, 885, 1574], moved 48 px left of step 3's
//           [158, 63] because the approved square B16 pose is restored, not cheated into profile). Measured f59-f112 at
//           1080: the throw stays inside (its far corner reaches x 998 on f59-f62/f70, 3 px past); Brody's head, torso,
//           legs and left arm stay inside except the torso's left edge on the hop-turn f76-f78 (x 88-98, up to 22 px
//           out); his right arm, hanging at his right side, lies past the 1080 frame's own left edge (x -80) from f76,
//           exactly as the approved S10-punch.png cuts it: no 122% crop can hold the square pose (956 px) and the throw.
//   f59-f62 his right hand reaches onto the folded throw on the near arm: contact f62, grip f63. The folded block is
//           swapped on f63 for the cloth (the same geometry as the B16-B25 throw, laid out as a 4-layer accordion in
//           the block's exact place), which bunches into his fist and hangs from it.
//   f58-f63 head: a glance down at the throw (40%), the grin stays half on the lens.
//   f63-f65 wind-up: body turns toward the lens, the arm swings up over his right shoulder (sine), a 0.3 step-in.
//           (His raised right arm is between the lens and his face f64-f74: the face is hidden ~0.35 s; the head
//           stays turned to the lens, 15% toward the slats, so the grin is back the moment the arm drops.)
//   f66-f68 the whip: body turns to the slats (1.9 rad), the arm snaps overhand toward the top of the slats, APEX
//           (6% past) ON f68 (blanket-toss) = the release (motion blur 8). The cloth leaves the hand on f68 and flies
//           per vertex on a quadratic arc in front of the back cushion / slats: the top edge leads and lands first
//           (~f72), the tuck end last (~f76), ease-out (soft landing) into the final B16-B25 drape up the slats. The
//           part that ends up the slats reaches the slats on the lens side of Milo's right arm first, then spreads
//           along them under his palm; the rest passes under his arm (measured: no cloth-through-arm, a 0.02 graze f69).
//           Milo's right palm (where the cloth's top corner lands) pulls 0.2 back off the slats f65-f69, holds clear,
//           and presses back down ON the cloth f72-f76; his left palm (above the cloth) never moves.
//   f68-f71 follow-through (the arm settles 6% back);  f70-f80 Brody turns back to face the lens; f71-f79 a 0.55
//           hop-turn while his left arm swings up forward (f73.5-f78.5: clear of the seat front and of Milo's legs),
//           comes down in front of Milo's raised right arm to just above the couch back's top (f77-f80.5), slides back
//           under Milo's arm at that height (f80-f83) and drops in front of the back cushion to hover above the tuck
//           (f82.5-f85.5) (vertex-checked every half frame f70-f88: no contact). f71-f82 into the APPROVED B16 pose
//           (S10-punch.png): square to the lens (yaw 0.12) at the approved root (x -1.36, z -6.05), leaning sideways
//           toward the couch, left palm on the throw's front tuck, grinning at the lens, right arm hanging loose
//           (f70-f75 the follow-through comes down in front of his right shoulder, f74-f80 it settles to hang).
//           Fix vs step 3: the approved lean (roll 0.12) put the rigid arm's palm 0.24 into the back cushion; the lean
//           is eased to 0.025, the first roll at which the palm reaches the tuck (y 3.33) with nothing in the cushion.
//   f86-f89 the palm hovers ~52 px (1080) above and off the tuck, drops (ease-in) and lands ON f89 (pat-a); holds 1
//           frame, lifts ~53 px over 3 frames (ease-out) and drops over 3 frames (ease-in) to land ON f96 (pat-b), then
//           stays pressing the tuck. Each contact dents the throw 0.05 under the palm (squashBump: full on the
//           contact frame, a 9 Hz bounce back), 55% of the dent held after f96. Nod (head pitch 0.12) APEX f102,
//           settled by f108.
//   f109-f112 dead still (both boys frozen at f109's state; only the grain moves). f111 ding = sound only.
//   Motion blur (sub-frames): f0-f5 6 (the slap), f6-f10 2, f36-f43 2, f44-f52 3, f53-f58 4 (the hop), f59-f62 3,
//   f63-f65 4, f66-f68 7 (the whip), f69-f71 5 (the flying cloth), f72-f82 4 (landing, hop-turn), f83-f97 3 (pats), f98-f108 2,
//   else 1 (holds).
// Still-mode params kept: {beat: 15} -> f0, {beat: 15, tag: 'end'} -> f57, {beat: 16} -> f112 (render.js).
// params.chk prints, per checked frame (fractions allowed), vertex-level intersections (boys / couch / closet / cloth),
//   the screen boxes of Brody and the cloth against the punch-in crop (f59+; params.cropScan adds the boxes without his
//   right arm), and the contact distances at f5, f62, f89, f96 (+ the palm's pixel position f83-f100).
// Seams (fix): the beanie's rib boxes get a matte copy of the beanie material (no clearcoat) and the face band is pulled
//   0.002 inside the head, so no 1-px specular line shows at either edge.
import * as THREE from 'three';
import { makeApartment2, flashlightRig, BARRICADE, CLOSET } from '../../lib/ep02-set.js';
import { makeThrowUpSlats, THROW_TOP } from '../../lib/ep02-g1117.js';
import { makeMilo, makeBrody, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { report, aimLimb, handPos, blankPhone } from '../../lib/helpers-g4.js';
import { liveBake, breath, coneLight } from '../../lib/anim-g4.js';
import { impactDust, squashBump, patLift } from '../../lib/ep02-anim-g2.js';
import { nightLook, underlitDecal, hits } from '../../lib/ep02-g0410.js';
import { F, LEAD, sine, gesture, ring, rattle, tremble, hop, subframes, turnDir, restDir, aimAlong, dirTo, screenBox, toPx, clamp01, lerp, remap, EASE } from '../../lib/ep02-anim-s04-10.js';

export const CAMERA = { pos: [-1.0, 7.6, 8.5], target: [0.6, 2.75, -8.6], fov: 46, label: 'wide: the barricade from the living room, tilted down a hair so the strip clears the caption band' };
export const PUNCH = { tag: 'punch', from: 'params {beat: 16}', zoom: 1.22, centre: 'Brody and the blanket', what: 'Brody pats the throw', cropPx: [110, 63, 885, 1574] }; // crop box (x, y, w, h) in the 1080x1920 render, scaled back up to 1080x1920. Moved left from step 3's [158, 63] so the restored square pose fits (see the header)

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

  // vertices of a inside the (local) bounding boxes of b's meshes: [depth to the nearest face, where]; >= 0.02 only
  function pen(a, b, min = 0.02) {
    const A = [], B = [], c = new THREE.Vector3(), inv = new THREE.Matrix4(), m = new THREE.Matrix4(), out = [];
    a.updateMatrixWorld(true); b.updateMatrixWorld(true);
    a.traverse((o) => { if (o.isMesh && o.visible) { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (v) A.push(o); } });
    b.traverse((o) => { if (o.isMesh && o.visible) { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (v) { o.geometry.computeBoundingBox(); B.push(o); } } });
    for (const mb of B) {
      inv.copy(mb.matrixWorld).invert(); const bb = mb.geometry.boundingBox;
      for (const ma of A) {
        m.multiplyMatrices(inv, ma.matrixWorld); const pos = ma.geometry.attributes.position; let best = 0, at = null;
        for (let i = 0; i < pos.count; i += 1) {
          c.fromBufferAttribute(pos, i).applyMatrix4(m);
          if (!bb.containsPoint(c)) continue;
          const d = Math.min(c.x - bb.min.x, bb.max.x - c.x, c.y - bb.min.y, bb.max.y - c.y, c.z - bb.min.z, bb.max.z - c.z);
          if (d > best) { best = d; at = c.clone().applyMatrix4(mb.matrixWorld); }
        }
        if (best >= min) out.push([0, 0, best, at.toArray().map((v) => +v.toFixed(2))]);
      }
    }
    return out;
  }
const maxPen = (a, bs) => bs.reduce((m, b) => Math.max(m, ...pen(a, b, 0.005).map((h) => h[2])), 0);

export default async function ({ W, H, params, renderer }) {
  const animMode = !!params.segment || params.dur != null;
  const stillT = animMode ? (params.still != null ? params.still : null) : (params.beat === 16 ? F(112) : params.tag === 'end' ? F(57) : F(0));
  const scene = new THREE.Scene();
  const apt = makeApartment2('B15', { ceilingLights: false }); // the folded throw on the near arm; B16's throw is animated
  scene.add(apt);
  nightLook(renderer, scene, apt, { hemi: params.hemi ?? 0.16, fog: 0.012, env: 0.2 });
  const ud = apt.userData, couch = ud.couch, armThrow = ud.blanket;
  const CAM = V(...(params.cp || CAMERA.pos));
  const SLATS = 3.41; // the slats' / trims' front face (closet shut)
  const clampHead = (a) => Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(a), Math.cos(a))));
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // ---- the couch: k = 1 -> START (0.25 out, 1.7 degrees off), 0 -> pinned (BARRICADE)
  const T_PUSH0 = F(44) - 0.5 / 30, T_PUSH1 = F(55.5);
  const couchK = (t) => (t <= T_PUSH0 ? 1 : Math.pow(1 - remap(t, T_PUSH0, T_PUSH1), 2.2));
  function setCouch(t) {
    const k = couchK(t);
    couch.position.copy(BARRICADE.pos).add(V(-0.25 * k - 0.006 * ring(t, F(56), { decay: 0.06, depth: 0.5 }), 0, 0));
    couch.rotation.y = BARRICADE.rotY - 0.03 * k;
    couch.updateMatrixWorld(true);
    return k;
  }
  setCouch(0);

  // ---- Milo's phone face-down on the far arm (couch-local, rides the couch), LED up the slats
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: 1.2 });
  setCouch(F(60)); // place it in the pinned frame, then let it ride
  phone.position.copy(couch.worldToLocal(BARRICADE.phoneOnArm.clone().add(V(0, 0.02, 0))));
  couch.add(phone); couch.updateMatrixWorld(true);
  phone.lookAt(phone.getWorldPosition(new THREE.Vector3()).add(V(0.0, -1, 0.06)));
  phone.rotateZ(0.35); phone.updateMatrixWorld(true);
  setCouch(0);
  const fl = flashlightRig(scene, phone, { target: BARRICADE.phoneBeamTarget, intensity: params.fl ?? 130, angle: params.ang ?? 0.42, penumbra: 0.75, spill: 0.25, coneOpts: { radius: 0.3, strength: 0.05, length: 1.6 } });

  // ================================================================ Milo (solved at START exactly as the approved still)
  const milo = makeMilo(); scene.add(milo);
  setFace(milo, FACE_VARIANTS.miloScared); underlitDecal(milo);
  const mr = milo.userData.rig;
  const M_LEAN = params.mlean ?? 0.3, M_BACK = params.mback ?? 0.14;
  milo.rotation.y = Math.PI / 2 - (params.mturn ?? -0.02);
  lunge(milo, M_LEAN, { back: M_BACK, front: -0.02, floorY: BARRICADE.seatTopY });
  const off1 = couch.position.x - BARRICADE.pos.x;
  milo.position.set(1.0 + off1, milo.position.y, params.mz ?? -8.75);
  const mT = [[mr.armR, V(SLATS - 0.05, params.myr ?? 5.6, params.mzr ?? -7.35)], [mr.armL, V(SLATS - 0.05, params.myl ?? 7.2, params.mzl ?? -9.85)]];
  landHands(milo, mT);
  backOff(milo, [mr.torso, mr.legL, mr.legR, mr.head], [couch, armThrow], V(-1, 0, 0));
  for (let i = 0; i < 30; i++) {
    milo.updateMatrixWorld(true);
    const tR = touchWall(mr.armR, SLATS, mT[0][1].y, mT[0][1].z);
    if (Math.abs(tR.y - mT[0][1].y) < 0.1) break;
    milo.position.x += tR.y > mT[0][1].y ? 0.025 : -0.025;
  }
  milo.updateMatrixWorld(true);
  const M_LOCAL = couch.worldToLocal(milo.position.clone().setY(0)); // his feet ride the couch
  const M_ROTY = milo.rotation.y;
  const M_TGT = mT.map(([, tg]) => ({ y: tg.y, z: tg.z }));
  const UP = V(0, 1, 0), BACKUP = V(-0.8, 0.6, 0).normalize(), BACKDN = V(-0.8, -0.6, 0).normalize();
  const CLOTH_FACE = params.clothFace ?? 3.27; // the throw's front face on the slats where Milo's right palm lands back

  // breathing that keeps the feet planted: the body bobs, the legs are moved back by the same amount
  const breathe = (fig, t, o) => { const r = fig.userData.rig, b = breath(fig, t, o), d = 0.022 * (o.amt ?? 1) * b; r.legL.position.y = 2 - d; r.legR.position.y = 2 - d; };

  // ================================================================ the throw: folded block -> cloth in the fist -> flight
  const clothSrc = makeThrowUpSlats({});
  const cloth = clothSrc.children[0]; clothSrc.remove(cloth);
  scene.add(cloth); cloth.frustumCulled = false; cloth.visible = false;
  const geo = cloth.geometry, cpos = geo.attributes.position, NV = cpos.count;
  setCouch(F(60));
  const PF = new Float32Array(NV * 3), FD = new Float32Array(NV * 3), SN = new Float32Array(NV);
  {
    const path = [[0.8, 2.6], [0.79, 3.0], [0.8, 3.45], [0.86, 3.75], [1.0, 3.92], [1.22, 3.98], [1.45, 3.97], [1.62, 3.9], [1.72, 3.97], [1.745, 4.18], [1.745, 4.45]];
    for (let y = 4.85; y < THROW_TOP - 0.05; y += 0.4) path.push([1.745, y]);
    path.push([1.745, THROW_TOP]);
    const curve = new THREE.SplineCurve(path.map(([z, y]) => new THREE.Vector2(z, y)));
    const NS = 300, sp = curve.getSpacedPoints(NS), LEN = curve.getLength();
    const nrm = sp.map((q, i) => { const a = sp[Math.max(0, i - 1)], c = sp[Math.min(NS, i + 1)]; const tg = new THREE.Vector2().subVectors(c, a).normalize(); return new THREE.Vector2(-tg.y, tg.x); });
    const cx = BARRICADE.pos.z - CLOSET.z, HW = 2.9 / 2, NL = 4, Lf = LEN / NL;
    const v = new THREE.Vector3();
    for (let i = 0; i < NV; i++) {
      const x = cpos.getX(i), y = cpos.getY(i), z = cpos.getZ(i);
      let best = 0, bd = Infinity;
      for (let j = 0; j <= NS; j++) { const d = (sp[j].x - z) ** 2 + (sp[j].y - y) ** 2; if (d < bd) { bd = d; best = j; } }
      const s = best / NS * LEN, n = (z - sp[best].x) * nrm[best].x + (y - sp[best].y) * nrm[best].y, u = (x - cx) / HW;
      SN[i] = best / NS;
      v.set(x, y, z); couch.localToWorld(v); PF.set([v.x, v.y, v.z], i * 3);
      const li = Math.min(NL - 1, Math.floor(s / Lf)), wl = (s - li * Lf) / Lf, dir = li % 2 ? -1 : 1;
      v.set(-3.5 + dir * (wl - 0.5) * 1.1, 3.05 + (1.5 - li) * 0.068 + n * 0.9, u * 1.25); couch.localToWorld(v); FD.set([v.x, v.y, v.z], i * 3);
    }
  }
  setCouch(0);
  // the throw's front face (its lowest x) near (y, z) in the final drape: where a palm lands on it
  const clothFrontX = (y, z, r = 0.14) => { let m = Infinity; for (let i = 0; i < NV; i++) if (Math.abs(PF[i * 3 + 1] - y) < r && Math.abs(PF[i * 3 + 2] - z) < r) m = Math.min(m, PF[i * 3]); return m; };

  // ================================================================ Brody: three solved poses (START, GRAB, B16)
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  underlitDecal(brody);
  // under the phone's hard beam the beanie's thin cuff ribs (and the face band's edge) caught 1-px specular seams:
  // matte the ribs, and seat the face band 0.002 proud of the head instead of 0.004
  brody.userData.rig.head.traverse((o) => {
    if (o.isMesh && o.geometry.type === 'BoxGeometry' && Math.abs(o.geometry.parameters.width - 0.03) < 1e-6) { o.material = o.material.clone(); o.material.clearcoat = 0; o.material.roughness = 0.85; o.material.specularIntensity = 0.35; }
    if (o.name === 'FACE') { const k = (0.62 + 0.002) / (0.62 + 0.004); o.scale.set(k, 1, k); }
  });
  const br = brody.userData.rig;
  const legsMinY = () => { let m = Infinity; for (const l of [br.legL, br.legR]) m = Math.min(m, new THREE.Box3().setFromObject(l).min.y); return m; };
  // generic body: root (x, z), yaw, forward lean, sideways roll (top toward the figure's left), legs' world swing
  function applyBody(p) {
    brody.rotation.set(0, p.yaw, 0);
    br.body.rotation.set(p.lean, 0, -p.roll); br.body.position.set(0, 0, 0);
    br.legL.rotation.set(p.front - p.lean, 0, p.cl + p.roll);
    br.legR.rotation.set(p.back - p.lean, 0, p.cr + p.roll);
    brody.position.set(p.x, 0, p.z); brody.updateMatrixWorld(true);
    brody.position.y = -legsMinY() + (p.lift || 0); brody.updateMatrixWorld(true);
  }
  // START (k = 1): the approved lunge, both palms on the seat front
  setCouch(0);
  const Z1 = params.bz ?? -6.3;
  const P_A = { x: 0, z: Z1, yaw: Math.PI / 2, lean: params.blean ?? 0.26, roll: 0, front: -0.05, back: params.bback ?? 0.26, cl: 0.03, cr: -0.03 };
  P_A.x = -1.2 + off1; applyBody(P_A);
  const sx = BARRICADE.seatFrontX + off1 - 0.1 - 0.12;
  const bT = [[br.armR, V(sx, params.bhy ?? 2.25, Z1 + (params.bhz ?? 0.45))], [br.armL, V(sx, params.bhy ?? 2.25, Z1 - 0.5)]];
  landHands(brody, bT);
  backOff(brody, [br.armR, br.armL], [couch], V(-1, 0, 0), () => bT.forEach(([l, tg]) => aimLimb(l, tg)));
  P_A.x = brody.position.x;
  const B_HT = bT.map(([, tg]) => couch.worldToLocal(tg.clone())); // the palms' targets ride the couch
  const shoulderDist = () => bT.reduce((s, [l], i) => s + l.getWorldPosition(new THREE.Vector3()).distanceTo(couch.localToWorld(B_HT[i].clone())), 0) / 2;
  applyBody(P_A); const D0 = shoulderDist();
  // the lean that keeps the palms on the (moving) seat front, feet planted
  function leanA() {
    let lo = 0.05, hi = 0.6;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; applyBody({ ...P_A, lean: m }); if (shoulderDist() > D0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  // GRAB (couch pinned): square to the couch at the near arm, right hand on the folded throw's top
  setCouch(F(60));
  const GRIP_U = params.gu ?? -0.15; // where along the folded block (u = -1 is its living-room-side... near end) he grips
  const gripW = couch.localToWorld(V(-3.5, 3.19, GRIP_U * 1.25)); // the top layer of the fold
  const grabPt = gripW.clone().add(V(0, params.gy ?? 0.06, 0));
  const P_G = { x: -1.4, z: params.gz ?? -5.6, yaw: Math.PI / 2, lean: params.glean ?? 0.28, roll: 0, front: -0.03, back: 0.05, cl: 0.03, cr: -0.03 };
  applyBody(P_G);
  br.armL.rotation.set(0.05, 0, 0.12);
  for (let i = 0; i < 24; i++) {
    landHands(brody, [[br.armR, grabPt]]);
    backOff(brody, [br.torso, br.legL, br.legR, br.armL], [couch, armThrow], V(-1, 0, 0), () => aimLimb(br.armR, grabPt));
    if (maxPen(br.armR, [couch]) < 0.01 && maxPen(br.armR, [armThrow]) <= 0.06) break;
    grabPt.y += 0.03;
  }
  P_G.x = brody.position.x;
  // B16 (couch pinned): the APPROVED pat pose (S10-punch.png, step 3): turned square to the lens, leaning sideways toward
  // the couch, his LEFT palm on the throw's front tuck where it comes down the back cushion, his right arm hanging loose
  // The root is the approved one (step 3 solved it at x -1.36); the rigid arm is aimed so its farthest corner just
  // presses `press` into the throw's front face (no part of it reaches the cushion behind), like touchWall on the slats
  const P_B = { x: params.bx ?? -1.36, z: params.bz16 ?? -6.05, yaw: params.bturn ?? 0.12, lean: params.blean16 ?? 0, roll: params.broll ?? 0.12, front: 0, back: 0, cl: -0.02, cr: 0.03 };
  const R_HANG = [params.rhx ?? -0.06, 0, params.rhz ?? -0.1];
  const PZ = params.pz ?? -7.8;
  cpos.array.set(PF); cpos.needsUpdate = true; geo.computeBoundingBox(); cloth.visible = true; cloth.updateMatrixWorld(true);
  const DENT = V(1, -0.35, 0).normalize(), DENT_D = params.dent ?? 0.05; // the throw gives under the palm
  const clothPen = () => Math.max(0, ...pen(cloth, br.armL, 0.005).map((h) => h[2]));
  applyBody(P_B); br.armR.rotation.set(...R_HANG);
  backOff(brody, [br.torso, br.legL, br.legR, br.armR], [couch], V(-1, 0, 0));
  P_B.x = brody.position.x;
  // Step 3's pose put this palm 0.24 into the cushion behind the throw (rigid arm, measured). Keeping the approved root
  // and facing, his sideways lean is eased off (roll 0.12 -> whatever reaches) until the arm's farthest corner just
  // presses `PRESS` into the throw's front face at the tuck height and nothing reaches the cushion, even with the
  // pat's dent pressed in
  let PAT = null;
  const PRESS = params.press ?? 0.02, XF = clothFrontX(params.py ?? 3.4, PZ) + PRESS;
  for (let roll = P_B.roll; roll > -0.06; roll -= 0.005) {
    P_B.roll = roll; applyBody(P_B); br.armR.rotation.set(...R_HANG);
    PAT = touchWall(br.armL, XF, params.py ?? 3.4, PZ);
    const hy = handPos(br.armL, 0).y, pc = maxPen(br.armL, [couch]);
    aimLimb(br.armL, PAT.clone().addScaledVector(DENT, DENT_D)); const pcd = maxPen(br.armL, [couch]); aimLimb(br.armL, PAT);
    if (params.chk) console.error(`PAT roll ${roll.toFixed(3)} aim ${PAT.toArray().map((v) => v.toFixed(2))} hand y ${hy.toFixed(2)} pen couch ${pc.toFixed(3)} pressed ${pcd.toFixed(3)} cloth ${clothPen().toFixed(3)}`);
    if (hy > 3.3 && pc < 0.005 && pcd < 0.01) break;
  }
  cloth.visible = false;
  P_B.x = brody.position.x;
  setCouch(0);

  // ---- per-frame weights
  const T_REL = F(68) - LEAD; // the throw leaves his hand
  const wRel = (t) => sine(remap(t, F(53), F(56.5)));         // lets go of the seat, straightens
  const wRoot1 = (t) => sine(remap(t, F(54), F(58.5)));     // the hop-step to the near arm
  const wAG = (t) => EASE.inOut(remap(t, F(58.5), F(62.5)));  // the reach onto the folded throw
  const wGW = (t) => sine(remap(t, F(63), F(65.5)));
  const wWR = (t) => gesture(t, F(68), { pre: 0, rise: F(68) - F(65.5), antic: 0, over: 0.06, settle: 0.12, hold: 1, ease: EASE.smooth });
  const wRB = (t) => EASE.inOut(remap(t, F(71), F(82)));
  const wRBy = (t) => sine(remap(t, F(70), F(80)));       // spins back to face the lens (hop-turn f71-f79)
  // the pats: the palm hovers above the tuck, drops onto it ON f89 (pat-a), lifts over 3 frames, drops ON f96 (pat-b)
  // and stays pressing. LIFT moves the aim up and back off the cloth (~50 px of hand travel at 1080)
  const PATS = [F(89), F(96)];
  const LIFT = V(params.liftX ?? -0.39, params.liftY ?? 0.65, params.liftZ ?? 0.33);
  const dentK = (t) => squashBump(t, PATS, { decay: 0.06, freq: 9, depth: 0.4, hold: 0.55 });
  const hgt = (t) => patLift(t, PATS, { up: F(3), dwell: F(1), hover: 1 });
  const patAim = (t) => PAT.clone().addScaledVector(LIFT, hgt(t)).addScaledVector(DENT, DENT_D * dentK(t));
  const mix = (p, q, w, keys) => { for (const k of keys) p[k] = lerp(p[k], q[k], w); };
  const ROOTK = ['x', 'z', 'front', 'back', 'cl', 'cr'], RESTK = ['yaw', 'lean', 'roll'];
  const yawTo = (from, pt) => Math.atan2(pt.x - from.x, pt.z - from.z);
  const SLATS_AIM = V(3.6, 8.2, -9.2), LOOK_SLATS = V(3.4, 5.6, -8.6);
  const SH_L = V(0.38, 4.23, -6.26); // his left shoulder once settled in B16 (measured)

  function poseBrody(t) {
    const tb = Math.min(t, F(109));
    const rl = wRel(tb), a = wAG(tb), r1 = wRoot1(tb), g = wGW(tb), w = wWR(tb), b = wRB(tb);
    // body
    const p = { ...P_A, lift: 0 };
    if (rl < 1) {
      p.lean = leanA();
      const antic = 0.05 * (tb < F(41) ? sine(remap(tb, F(36), F(41))) : 1 - EASE.in(remap(tb, F(41), F(44) - LEAD)));
      p.lean -= antic;
    }
    p.lean = lerp(p.lean, params.rlean ?? 0.2, rl);
    mix(p, P_G, r1, ROOTK); mix(p, P_G, a, RESTK);
    p.lift = 0.1 * hop(tb, F(54), F(58.5));
    p.yaw = lerp(p.yaw, params.wyaw ?? 1.5, g); p.lean = lerp(p.lean, 0.18, g);
    p.x += (params.step ?? 0.3) * sine(remap(tb, F(63), F(66))) * (1 - b); p.lift += 0.06 * hop(tb, F(63), F(66));
    p.yaw = lerp(p.yaw, params.ryaw ?? 1.9, w); p.lean = lerp(p.lean, 0.2, w);
    mix(p, P_B, b, ROOTK); mix(p, P_B, b, ['lean', 'roll']); p.yaw = lerp(p.yaw, P_B.yaw, wRBy(tb));
    p.lift += (params.hb ?? 0.55) * hop(tb, F(params.hb0 ?? 71), F(params.hb1 ?? 79));
    // effort tremble while shoving
    if (rl < 1) p.roll += 0.005 * tremble(tb, 3, 9).x * (1 - rl);
    applyBody(p);
    // arms: each pose's direction for THIS body, blended in order (k > 1 = overshoot)
    const fwd = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), right = V(-Math.cos(p.yaw), 0, Math.sin(p.yaw));
    const tgtA = B_HT.map((h) => couch.localToWorld(h.clone()));
    let dR = dirTo(br.armR, tgtA[0]), dL = dirTo(br.armL, tgtA[1]);
    // release: the right hand first lifts straight up off the seat front (the near arm is right beside it), then swings forward
    if (rl > 0) dR = turnDir(dR, dirTo(br.armR, tgtA[0].clone().add(V(-0.2, params.rlu ?? 1.1, 0))), sine(remap(rl, 0, 0.55)));
    dR = turnDir(dR, restDir(br.armR, [params.rrx ?? -1.7, 0, 0.05]), sine(remap(rl, 0.3, 1))); dL = turnDir(dL, restDir(br.armL, [params.rlL ?? -0.3, 0, 0.12]), rl);
    dR = turnDir(dR, dirTo(br.armR, grabPt), a); dL = turnDir(dL, restDir(br.armL, [0.05, 0, 0.12]), a);
    dR = turnDir(dR, UP.clone().multiplyScalar(0.7).addScaledVector(fwd, params.wf ?? 0.35).addScaledVector(right, params.wr ?? 0.5).normalize(), g);
    dL = turnDir(dL, restDir(br.armL, [0.15, 0, 0.35]), g);
    if (w > 0) { dR = turnDir(dR, dirTo(br.armR, SLATS_AIM), w); dL = turnDir(dL, restDir(br.armL, [params.rlx ?? -0.2, 0, params.rla ?? 0.1]), Math.min(1, w)); }
    const ro = sine(remap(tb, F(70), F(75))), bR = sine(remap(tb, F(74), F(80)));
    // follow-through: the arm comes down in front of his right shoulder (toward the lens), then hangs (never swung out
    // sideways past the frame edge)
    if (ro > 0) dR = turnDir(dR, fwd.clone().multiplyScalar(params.rof ?? 0.8).addScaledVector(right, params.ror ?? 0.15).addScaledVector(UP, params.rou ?? 0.1).normalize(), ro);
    if (bR > 0) dR = turnDir(dR, restDir(br.armR, R_HANG), bR);
    // the left hand: raised forward while he is still half a step back (clear of the seat front and Milo's shins), then
    // carried over to hover above the tuck (pats from hgt())
    // (then down to WA, in front of Milo's raised arm and just above the couch back's top; back under Milo's arm at the
    // same height to WB; then down in front of the back cushion onto the hover. WA/WB are world directions from the
    // settled left shoulder, measured: shoulder (0.38, 4.23, -6.26), couch back top y 3.9 from x 2.51, Milo's right
    // arm from y 4.98 at z < -6.73)
    const l1 = sine(remap(tb, F(params.l1a ?? 73.5), F(params.l1b ?? 78.5)));
    const l2 = sine(remap(tb, F(params.l2a ?? 77), F(params.l2b ?? 80.5))), l2b = sine(remap(tb, F(params.l2c ?? 80), F(params.l2d ?? 83)));
    const l3 = sine(remap(tb, F(params.l3a ?? 82.5), F(params.l3b ?? 85.5)));
    if (l1 > 0) dL = turnDir(dL, restDir(br.armL, [params.lrx ?? -2.3, 0, params.lrz ?? 0.25]), l1);
    if (l2 > 0) dL = turnDir(dL, V(...(params.wa ?? [2.66, 4.45, -6.0])).sub(SH_L).normalize(), l2);
    if (l2b > 0) dL = turnDir(dL, V(...(params.wb ?? [2.26, 4.43, -7.58])).sub(SH_L).normalize(), l2b);
    if (l3 > 0) dL = turnDir(dL, dirTo(br.armL, patAim(tb)), l3);
    aimAlong(br.armR, dR, 0); aimAlong(br.armL, dL, 0);
    // head: grin at the room (START) -> the throw -> the slats -> the lens (B16) + nod
    const hp = brody.position.clone().add(V(0, 5.0, 0));
    const camRel = (offA) => { const r = wrap(yawTo(hp, CAM) - p.yaw); return clampHead(r + Math.sign(r) * offA); };
    let hy = camRel(0.3), hx = -0.12, hz = 0.06;
    hy = lerp(hy, lerp(camRel(0), clampHead(yawTo(hp, gripW) - p.yaw), params.lgw ?? 0.4), a); hx = lerp(hx, 0.28, a); hz = lerp(hz, 0, a); // a glance down at the throw, the grin half on the lens
    const ws = clamp01(g + w);
    hy = lerp(hy, lerp(camRel(0), clampHead(yawTo(hp, LOOK_SLATS) - p.yaw), params.lsw ?? 0.15), clamp01(ws)); hx = lerp(hx, -0.12, clamp01(ws)); // the grin stays on the lens (3/4)
    hy = lerp(hy, camRel(0), b); hx = lerp(hx, -0.12, b); hz = lerp(hz, 0.12, b);
    hx += 0.12 * gesture(tb, F(102), { pre: 0.08, rise: 0.15, antic: 0.25, over: 0, settle: 0.2, hold: 0, ease: EASE.inOut });
    br.head.rotation.set(hx, hy, hz);
    breathe(brody, tb, { amt: lerp(1.3, 0.7, b), rate: lerp(1.4, 2.2, b), seed: 1.3 });
    brody.updateMatrixWorld(true);
  }

  // ================================================================ Milo per frame
  const leafBase = ud.leaf.position.clone();
  const leafQinv = ud.leaf.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  function poseMilo(t) {
    const tm = Math.min(t, F(109));
    const k = couchK(tm);
    const lurch = (params.lurch ?? 0) * ring(t, F(5), { decay: 0.08, depth: 0.3 }); // 0: the palms stay pinned from f5
    milo.rotation.set(0, M_ROTY, 0);
    const p = couch.localToWorld(M_LOCAL.clone());
    milo.position.set(p.x, 0, p.z);
    lunge(milo, M_LEAN - 0.057 * (1 - k) + lurch, { back: M_BACK, front: -0.02, floorY: BARRICADE.seatTopY });
    mr.body.position.set(0, 0, 0);
    milo.updateMatrixWorld(true);
    turnHeadTo(milo, mr.head, CAM, { off: params.mlook ?? -0.1, tilt: -0.1 + 0.06 * ring(t, F(5), { decay: 0.07, depth: 0.5 }), roll: 0.05 });
    breathe(milo, tm, { amt: 1.3, rate: 1.3, seed: 0.7 });
    milo.updateMatrixWorld(true);
    // palms: contact solution every frame; before f5 raised up and back; the right one clears the flying cloth
    const slap = EASE.in(remap(tm, -0.06, F(5) - LEAD));
    const liftR = tm < F(72) ? sine(remap(tm, F(65), F(69))) : 1 - sine(remap(tm, F(72), F(76)));
    const faceR = lerp(SLATS, CLOTH_FACE, sine(remap(tm, F(67), F(71))));
    [[mr.armR, M_TGT[0], faceR, liftR], [mr.armL, M_TGT[1], SLATS, 0]].forEach(([limb, T, face, lift]) => {
      const aim = touchWall(limb, face - (params.liftD ?? 0.2) * lift, T.y, T.z);
      let d = dirTo(limb, aim);
      const away = d.y >= 0 ? BACKUP : BACKDN; // rotate back on the arm's own side of level: the hand only moves away
      if (slap < 1) d = turnDir(turnDir(d, away, 0.32), d, slap);
      if (lift > 0 && params.liftK) d = turnDir(d, BACKUP, params.liftK * lift);
      aimAlong(limb, d, 0);
    });
    milo.updateMatrixWorld(true);
    // the shut leaf: jolts into its frame on the slam (and a hair on the pin), rings out
    const dx = 0.03 * ring(t, F(5), { decay: 0.06, depth: 0.45 }) + 0.008 * ring(t, F(56), { decay: 0.05, depth: 0.4 });
    const dy = 0.006 * rattle(t, F(5), { freq: 13, decay: 0.05 });
    ud.leaf.position.copy(leafBase).add(V(dx, dy, 0).applyQuaternion(leafQinv));
  }

  // (the throw's final drape PF / folded block FD are built above, before Brody's poses)
  const T_GRIP = F(63) - LEAD;
  // the hand's path (centre of the block hand) sampled at 240 Hz around the toss, for the cloth in the fist
  const HP = [], HP_T0 = T_GRIP - 0.02, HP_DT = 1 / 240;
  const SH = [];
  for (let tt = HP_T0; tt <= T_REL + 0.03; tt += HP_DT) { setCouch(tt); poseBrody(tt); HP.push(handPos(br.armR, 0.19)); SH.push(br.armR.getWorldPosition(new THREE.Vector3())); }
  const samp = (L, tt) => { const f = clamp01((tt - HP_T0) / HP_DT / (L.length - 1)) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)); return L[i].clone().lerp(L[i + 1], f - i); };
  const handAt = (tt) => samp(HP, tt), shoulderAt = (tt) => samp(SH, tt);
  const H0 = handAt(T_GRIP), OFF0 = gripW.clone().sub(H0);
  let WAD_BACK = 0; for (let i = 0; i < NV; i++) WAD_BACK = Math.max(WAD_BACK, gripW.x - FD[i * 3]); WAD_BACK += 0.05;
  const XAX = V(1, 0, 0), q = new THREE.Quaternion(), tmp = new THREE.Vector3();
  function wadInto(tt, out) {
    const a1 = sine(remap(tt, T_GRIP, T_GRIP + F(2)));
    const sc = lerp(1, params.wad ?? 0.42, sine(remap(tt, T_GRIP, T_GRIP + F(2.5))));
    const hc = handAt(tt), vel = handAt(tt).sub(handAt(tt - 1 / 60)).multiplyScalar(60);
    const armDir = hc.clone().sub(shoulderAt(tt)).normalize();
    let d = turnDir(XAX, armDir, a1);
    const sp = vel.length();
    if (sp > 0.5) d = turnDir(d, vel.clone().negate().normalize(), 0.35 * clamp01(sp / 8));
    q.setFromUnitVectors(XAX, d);
    const base = hc.add(OFF0.clone().multiplyScalar(1 - a1)).addScaledVector(d, WAD_BACK * sc * a1);
    for (let i = 0; i < NV; i++) {
      tmp.set(FD[i * 3] - gripW.x, FD[i * 3 + 1] - gripW.y, FD[i * 3 + 2] - gripW.z).multiplyScalar(sc).applyQuaternion(q).add(base);
      out[i * 3] = tmp.x; out[i * 3 + 1] = tmp.y; out[i * 3 + 2] = tmp.z;
    }
  }
  const P0 = new Float32Array(NV * 3); wadInto(T_REL, P0);
  const CC = new Float32Array(NV * 3);
  for (let i = 0; i < NV; i++) {
    const fx = PF[i * 3], fy = PF[i * 3 + 1], fz = PF[i * 3 + 2], slats = fx > 3.3 && fy > 4.1;
    CC[i * 3] = fx - (slats ? (params.cxs ?? 0.05) : (params.cxb ?? 0.28));
    CC[i * 3 + 1] = fy + (slats ? (params.cys ?? -0.5) : (params.cyb ?? 0.0));
    CC[i * 3 + 2] = lerp(P0[i * 3 + 2], fz, slats ? (params.czs ?? 0) : (params.czk ?? 0.25));
  }
  const DUR0 = params.d0 ?? 0.13, DUR1 = params.d1 ?? 0.13;
  // the dent's falloff around the palm (final drape positions)
  const DW = new Float32Array(NV);
  for (let i = 0; i < NV; i++) { const r2 = (PF[i * 3 + 1] - PAT.y) ** 2 + (PF[i * 3 + 2] - PAT.z) ** 2; DW[i] = PF[i * 3] < PAT.x + 0.25 ? Math.exp(-r2 / (0.32 * 0.32)) : 0; }
  function setCloth(t) {
    const on = t >= T_GRIP;
    armThrow.visible = !on; cloth.visible = on;
    if (!on) return;
    const arr = cpos.array;
    if (t < T_REL) wadInto(t, arr);
    else {
      for (let i = 0; i < NV; i++) {
        const k = clamp01((t - T_REL) / (DUR0 + DUR1 * (1 - SN[i])));
        const e = 1 - (1 - k) * (1 - k), A = (1 - e) * (1 - e), B = 2 * e * (1 - e), C2 = e * e;
        for (let c = 0; c < 3; c++) arr[i * 3 + c] = A * P0[i * 3 + c] + B * CC[i * 3 + c] + C2 * PF[i * 3 + c];
      }
    }
    const dk = t >= F(86) ? dentK(t) : 0;
    if (dk) for (let i = 0; i < NV; i++) { const w = DW[i]; if (w > 0.01) { const a = DENT_D * dk * w; arr[i * 3] += DENT.x * a; arr[i * 3 + 1] += DENT.y * a; } }
    cpos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
  }

  // ================================================================ dust off the head trim on the slam
  const cone = coneLight(fl.ledPos.clone(), BARRICADE.phoneBeamTarget.clone(), { angle: 0.5, penumbra: 0.7, range: 10 });
  const camera = new THREE.PerspectiveCamera(params.fov ?? CAMERA.fov, W / H, 0.05, 200);
  camera.position.set(...(params.cp || CAMERA.pos)); camera.lookAt(...(params.ct || CAMERA.target));
  camera.updateMatrixWorld(true);
  const dust = impactDust(scene, F(5) - LEAD, params.dustN ?? 64, { box: [[3.2, 3.4], [7.42, 7.7], [-10.0, -7.2]], size: [0.04, 0.07], opacity: 0.9,
    burst: [-1.5, 0.45, 0], spread: 1.1, drag: 9, vt: 0.55, life: [1.1, 1.9], camera, H, seed: 23, light: (x, y, z) => Math.max(0.32, cone(x, y, z)) });

  // ---- light: the phone's beam up the slats is the key; the slats bounce it back weakly; cold room fill; rim
  const bounce = new THREE.RectAreaLight(0xdfe6f4, params.bounce ?? 1.2, 3.0, 4.0); bounce.position.set(3.3, 5.6, -8.6); bounce.lookAt(-1, 4.6, -8.2); scene.add(bounce);
  const cold = new THREE.RectAreaLight(0x5a6c9e, params.cold ?? 1.9, 9, 6); cold.position.set(-1.5, 7.0, 1.5); cold.lookAt(1.0, 3.0, -8.5); scene.add(cold);
  setCouch(0); poseMilo(0); poseBrody(0);
  const faceFill = new THREE.SpotLight(0x9db2e6, params.ff ?? 14, 40, 0.12, 0.9, 1.2);
  faceFill.position.set(-1.6, 8.8, 6.5);
  faceFill.target.position.copy(mr.head.getWorldPosition(new THREE.Vector3())).lerp(br.head.getWorldPosition(new THREE.Vector3()), 0.45);
  scene.add(faceFill, faceFill.target);
  const rim = new THREE.SpotLight(0x8aa8e8, params.rim ?? 10, 18, 0.55, 0.9, 1.5); rim.position.set(-1.0, 8.6, -13.2); rim.target.position.set(0.8, 4.0, -8.5); scene.add(rim, rim.target);

  const bHeadW = () => br.head.getWorldPosition(new THREE.Vector3());
  let live = null;
  function setState(t) {
    setCouch(t);
    fl.update();
    poseMilo(t); poseBrody(t);
    setCloth(t);
    dust(t);
    scene.updateMatrixWorld(true);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(bHeadW());
  }
  setState(stillT ?? 0);
  report(params, camera, W, H, { brodyHead: bHeadW(), miloHead: mr.head.getWorldPosition(new THREE.Vector3()), miloHandR: handPos(mr.armR, 0), miloHandL: handPos(mr.armL, 0), brodyHandR: handPos(br.armR, 0), brodyHandL: handPos(br.armL, 0) });

  if (params.chk) {
    console.error('GRAB y ' + grabPt.y.toFixed(2) + ' pen couch ' + (setState(F(62.5)), maxPen(br.armR, [couch])).toFixed(3) + ' throw ' + maxPen(br.armR, [armThrow]).toFixed(3));
    console.error('ROOTS A ' + [P_A.x, P_A.z].map((v) => v.toFixed(2)) + ' G ' + [P_G.x, P_G.z].map((v) => v.toFixed(2)) + ' B16 ' + [P_B.x, P_B.z].map((v) => v.toFixed(2)) + ' grip ' + gripW.toArray().map((v) => v.toFixed(2)));
    if (params.geo) { setState(F(params.geo)); const pb = (o) => { const b = new THREE.Box3().setFromObject(o, true); return b.min.toArray().map((v) => v.toFixed(2)) + '..' + b.max.toArray().map((v) => v.toFixed(2)); };
      couch.traverse((o) => { if (o.isMesh) console.error('COUCH ' + (o.name || o.geometry.type) + ' ' + pb(o)); });
      for (const n of ['head', 'torso', 'armR', 'armL', 'legR', 'legL']) console.error('MILO ' + n + ' ' + pb(mr[n]) + '  BRODY ' + n + ' ' + pb(br[n]));
      console.error('B shoulderL ' + br.armL.getWorldPosition(new THREE.Vector3()).toArray().map((v) => v.toFixed(2)) + ' PAT ' + PAT.toArray().map((v) => v.toFixed(2))); }
    const frames = Array.isArray(params.chk) ? params.chk : [0, 3, 4, 5, 6, 8, 20, 40, 42, 44, 46, 50, 53, 55, 56, 57, 59, 60, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 76, 78, 80, 82, 86, 89, 92, 96, 100, 104, 109, 112];
    const CP = params.crop ?? PUNCH.cropPx, CROP = [CP[0], CP[1], CP[0] + CP[2], CP[1] + CP[3]];

    const uniq = (l) => [...new Set(l.map((h) => h[2].toFixed(2) + '@' + JSON.stringify(h[3])))].slice(0, 3).join(' ');
    const sx = 1080 / W;
    for (const f of frames) {
      setState(F(f));
      const out = [];
      const add = (n, l) => { if (l.length) out.push(n + ':' + uniq(l)); };
      const PARTS = ['head', 'torso', 'armR', 'armL', 'legR', 'legL'];
      const both = (a, b) => [...pen(a, b), ...pen(b, a)];
      for (const pn of PARTS) {
        const bp = br[pn], mp = mr[pn];
        add('B.' + pn + '>couch', both(bp, couch));
        add('M.' + pn + '>couch', both(mp, couch));
        add('B.' + pn + '>milo', both(bp, milo));
        add('M.' + pn + '>closet', pen(mp, ud.closet));
        add('B.' + pn + '>closet', pen(bp, ud.closet));
        if (armThrow.visible) add('B.' + pn + '>throw', both(bp, armThrow));
        if (cloth.visible) { add('cloth>M.' + pn, pen(cloth, mp)); add('cloth>B.' + pn, pen(cloth, bp)); }
      }
      let s = `f${f}`;
      if (f >= 59) {
        const bb = screenBox(camera, W, H, [brody]).map((v) => Math.round(v * sx));
        const cb = cloth.visible ? screenBox(camera, W, H, [cloth], 2).map((v) => Math.round(v * sx)) : (armThrow.visible ? screenBox(camera, W, H, [armThrow]).map((v) => Math.round(v * sx)) : null);
        const inside = (b) => b && b[0] >= CROP[0] && b[1] >= CROP[1] && b[2] <= CROP[2] && b[3] <= CROP[3];
        if (params.cropScan) { const bx = (l) => screenBox(camera, W, H, l).map((v) => Math.round(v * sx)); const nb = bx(['head', 'torso', 'armL', 'legR', 'legL'].map((n) => br[n])); s += ` noArmR ${JSON.stringify(nb)} armR ${JSON.stringify(bx([br.armR]))}`; }
        if (bb[0] < CROP[0] + 12) s += ' [' + ['head', 'torso', 'armR', 'armL', 'legR', 'legL'].map((n) => n + ':' + Math.round(screenBox(camera, W, H, [br[n]])[0] * sx)).join(' ') + ']';
        s += ` brody ${JSON.stringify(bb)}${inside(bb) ? '' : ' OUT'} throw ${JSON.stringify(cb)}${!cb || inside(cb) ? '' : ' OUT'}`;
      }
      if (params.dbgM && f >= 66 && f <= 90) { const bx = new THREE.Box3().setFromObject(mr.armR, true); s += ' mArmR ' + bx.min.toArray().map((v) => v.toFixed(2)) + '..' + bx.max.toArray().map((v) => v.toFixed(2)) + ' sh ' + mr.armR.getWorldPosition(new THREE.Vector3()).toArray().map((v) => v.toFixed(2)) + ' bSh ' + br.armL.getWorldPosition(new THREE.Vector3()).toArray().map((v) => v.toFixed(2)); }
      if (f >= 64 && f <= 76) s += ' miloRmaxX ' + new THREE.Box3().setFromObject(mr.armR, true).max.x.toFixed(2);
      if ([4, 5, 6].includes(f)) s += ' miloPalmX ' + [mr.armR, mr.armL].map((l) => new THREE.Box3().setFromObject(l, true).max.x.toFixed(3)).join('/');
      if ([62, 63].includes(f)) s += ' grab ' + handPos(br.armR, 0).distanceTo(grabPt).toFixed(3);
      if (f >= 70 && f <= 82) s += ' hL ' + handPos(br.armL, 0).toArray().map((v) => v.toFixed(2));
      if (f >= 83 && f <= 100) s += ' pat ' + handPos(br.armL, 0).distanceTo(PAT).toFixed(3) + ' px ' + JSON.stringify(toPx(camera, 1080, 1920, handPos(br.armL, 0.21)));
      console.error(s + (out.length ? ' HITS ' + out.join(' | ') : ''));
    }
    setState(stillT ?? 0);
  }

  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(bHeadW()), aperture: params.ap ?? 0.0004, maxblur: 0.004 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  const MB = [[0, 5, 6], [6, 10, 2], [36, 43, 2], [44, 52, 3], [53, 58, 4], [59, 62, 3], [63, 65, 4], [66, 68, 7], [69, 71, 5], [72, 82, 4], [83, 97, 3], [98, 108, 2]];
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update(t) {
      const tt = stillT ?? t;
      live.frame(tt, setState, params.mb ?? (stillT !== null && !animMode ? 1 : subframes(tt, MB, 30, 1)));
    },
  };
}
