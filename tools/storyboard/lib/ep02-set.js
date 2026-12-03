// Part 2 ("Your Own Voice") shared set pieces: the apartment per beat (closet OPEN with a real interior, or SHUT with the
// couch barricade), the coats, the brass peephole in its ring of cracked plaster, the throw blanket, the torn strip, the
// Late Guest's three fingers, and phone light rigs. Everything is ADDITIVE: set.js / materials.js / helpers-g4.js are
// imported read-only and nothing here changes how Part 1 renders (Part 1 meshes are only hidden or replaced inside the
// Part 2 apartment instance).
//
// UNITS / AXES: a standard figure is 5.25 tall, walls 9.5. Looking from the living room toward the front door = looking
// toward -z; +x is to the RIGHT (the closet wall), +y up. Figures face +z (rotation.y = -PI/2 makes one face -x).
//
// ============================================================================================ API
// EP02_STATE[Bxx] (B01..B29) -> { t0, t1, shot, closetOpen, closetOpenStart?, couch, blanket, blanketStart?, strip,
//     flashlight, phone, key, fingers, tell, glintStart?, note? }
//   closetOpen: closet hinge.rotation.y in radians. NEGATIVE = swung OUT into the hallway (set.js's own sign: Part 1's
//     "open a crack" was -0.13). Wide open = OPEN_WIDE (-1.8 rad = 103 deg; usable -1.66..-1.92 = 95..110 deg).
//     Positive values swing the leaf INTO the closet (wrong for this show).
//   couch: 'room' (Part 1 place, (0.5, 0, 3.2), facing -z) | 'barricade' (see BARRICADE)
//   blanket: 'arm' (folded on the couch's local -x arm, as Part 1) | 'back' (draped over the couch back, up against the
//     slats) | 'floor' (crumpled on the floor in front of the barricade). blanketStart = the state at the beat's start
//     (B16: 'arm' -> 'back', Brody spreads it on screen).
//   strip: 'closet' (Part 1's resting place on the hallway floor by the closet) | 'couchLeg' (by the barricade's
//     living-room-end front leg). Front side up; its back is never shown. Blank paper: writing is a 2D overlay.
//   flashlight: Milo's phone flashlight is the key (B01-B16). phone: 'hand' | 'couchArm' (B15-B16: face-down on the
//     barricade's front-door-end arm, flashlight up). key: 'flashlight' | 'screen' (B17+: the screen glow from below).
//   fingers: the Late Guest's fingers on the knob-side jamb (B14 only). tell: B23's 6-10 px brass glint between two
//     slats above the boys' heads (place a glint at CLOSET.tellGlint for exactly 10 frames).
//   glintStart: B03 opens on Part 1's freeze: the glint at CLOSET.glintP1 blinks shut (3-frame dip) and never returns.
// beatState(id) -> a copy of EP02_STATE[id].
//
// makeApartment2(stateOrBeatId = 'B06', extra = {}) -> THREE.Group (the full apartment in that state; add it to the
//   scene). stateOrBeatId: 'B01'..'B29' or a state object (merged over B06). extra overrides any state field plus:
//     cutaway (bool, floor-plan overview), ceilingLights (bool, default true), legs (couch legs, default true),
//     blanketFloor {x, z, rotY}, stripPos {x, z, rotY}, coatsVisible (default true),
//     interior: 'real' | 'dark'. Default: 'real' while open (B01-B14) and in the cutaway; 'dark' once SHUT (B15+):
//       Part 1's black void behind the slats (fitted inside, x 3.6..5.69) and the closet contents hidden, so the slat
//       gaps read pure black as in Part 1 (B23's tell is a glint sprite, not the peephole). Pass 'real' to see in.
//   userData handles:
//     closet (set.js CLOSET group), hinge, leaf, knob (set hinge.rotation.y to animate the swing; the hinge pin is moved
//       to the leaf's hallway face so a wide swing clears the frame trim; identical when shut),
//     interior (CLOSET_INTERIOR group: the rebuilt walls + contents), contents (CLOSET_CONTENTS: floor, shelf, rod,
//       coats, peephole, crumbs), interiorMode ('real' | 'dark'), voidBox (Part 1's black BackSide box),
//     peephole (group; peephole.userData.setOpen(k): 1 = lens open (faint gleam + catchlight), 0 = dark (the blink);
//       peephole.userData.lens / .catchlight / .ring / .head / .decal),
//     coats {milo, brody, brown}: pivot groups whose origin is the hanger hook on the rod (rotate them to swing a coat:
//       rotation.x = toward/away from the back wall, rotation.z = along the rod),
//     rod, shelf, couch (legged couch group; couch.userData.legs, .seatTopY), blanket (group in its state),
//     strip (the torn rule-eight strip group), doorStrip (Part 1's warm strip under the front door: OFF here),
//     door (front door), fridge, ceilingLights, state (the merged state), interiorLightTargets {peephole, coatGap,
//     backWall, coatsMid, shelf, knobJamb, hingeJamb, slatsMid, slatsHigh} (THREE.Vector3, world).
//
// makeGuestFingers({ curl = 1, side = 'knob', y = CLOSET.fingersY, spread = 0.165, knuckles = true, place = true })
//   -> THREE.Group 'GUEST_FINGERS': three extra-long putty-gray fingers (4 segments 0.1 x 0.42 x 0.1 each, matte
//   C.guestSkin roughness 0.9, darker crease blocks at the joints = one joint too many) plus a narrow knuckle bar
//   (the hand's edge, world x 4.27..4.47, just in front of the orange puffer, in the dark).
//   curl 1 = wrapped around the jamb: segments 1-2 come out of the dark closet along the jamb's inner face (z -7.155),
//   segment 3 wraps onto the frame trim's front face (x 3.36), segment 4 angles back so the tip rests by the hallway
//   wall at about (3.55, y, -6.3); on the trim face the three fan slightly (top up, bottom down).
//   curl 0 = straight out into the hallway. side 'knob' (z -7.1, living-room side; default: the open leaf hides the
//   hinge side). place=false leaves it in the edge frame (origin = the trim's front-inner corner, local +x into the
//   closet, local +z around the edge). Default height 5.72 (Brody's beanie). Static in B14: never animate them.
//
// flashlightRig(scene, phone, { target, intensity = 34, angle = 0.42, penumbra = 0.8, decay = 1.45, distance = 30,
//   spill = 0.28, cone = true, coneOpts, led = true, mapSize = 2048 }) -> { spot, spill, cone, led, ledPos,
//   update(target?) }: the cold #f4f7ff flashlight from the LED on the phone's back (blankPhone from helpers-g4: screen
//   faces the phone's +z, LED on -z). Call update() after moving/posing the phone each frame.
// screenGlowRig(scene, phone, { face, color = 0x9fc4ff, rect = 4, point = 1.6, dist = 4, faceKey = 22, angle = 0.55,
//   screen = 1.6 }) -> { rect, point, key, update(face?) }: the screen as the key (B17+): rect + point on the screen and
//   a face-key spot that follows the phone toward `face`.
// makeCouch2({ legs = true }) -> set.js makeCouch() plus four short wooden legs (the couch base sits at y 0.4).
// makeThrowBlanket(kind) -> 'arm' | 'back' (couch-local groups) | 'floor' (world group at its own origin).
// makeCoat('milo' | 'brody' | 'brown') -> coat pivot group (origin = hook on the rod; front faces local +z).
// makePeephole() -> the brass peephole group (faces local -x... built facing -x, origin on the wall surface).
// checkSet(apt) -> array of strings: bounding-box overlaps between the Part 2 props and walls (debug).
//
// ============================================================================================ COORDINATES
// Hallway x -3.6..3.6, z -14 (front door) .. -4 (living-room opening; its trims x +-3.35..3.65, z -4.25..-3.75).
// Right hallway wall x 3.6..3.95. CLOSET (right wall, centred z -8.6): opening z -10.1 (HINGE, front-door side) ..
//   -7.1 (KNOB, living-room side), y 0..7.4. Frame trims: front face x 3.41, hinge trim z -10.345..-10.095, knob trim
//   z -7.105..-6.855, up to y 7.65. Leaf (shut): hallway face x 3.45, knob centre (3.37, 3.3, -7.45).
//   Interior (SIDE_ROOMS.closetBox): x 3.95..5.7, z -10.3..-6.9, floor y 0, ceiling y 8.0; back wall x 5.7 faces -x.
//   Rod x 4.9, y 6.5 (along z). Shelf top y 7.1 (x 4.55..5.7). Hangers hook on the rod at y 6.5.
//   Coats, all hanging facing OUT of the closet (fronts toward the hallway, rotY -PI/2), pivot = hanger hook:
//     milo  (charcoal parka, hood down the back, zip, flap pockets): (4.9, 6.5, -9.52); x 4.61..5.28, z -10.30..-8.74,
//           hem y ~3.6 (the front-door side of the gap)
//     brody (bright orange puffer, 5 baffles, puffy hood): (4.9, 6.5, -7.65); x 4.57..5.37, z -8.40..-6.90, hem ~3.8
//     brown (old wool, not theirs; on an iron hook on the back wall BEHIND the parka, its shoulders show above it and
//           its long hem below it): hook (5.5, 6.85, -9.55); x 5.29..5.70, z -10.29..-8.81, hem y ~2.8
//   The gap between the charcoal and the orange coats: z -8.74..-8.40 at the fronts (CLOSET.coatGapZ -8.8..-8.4).
//   PEEPHOLE: (5.7, 4.75, -8.6) on the back wall, centred in the gap (from the living-room side of the hallway the
//   orange coat's edge hides it: frame from the hinge side or square on, camera z <= ~-7.8 at x -2.5). Domed brass
//   head r 0.107 at the wall, 0.077 proud; lens r 0.049; jagged raised plaster ring r ~0.11..0.18; cracked-plaster
//   decal with hairline cracks out to r ~0.45. ~50 px in a medium from the hallway, fills the frame in S01's close-up.
//   Fingers (B14): knob jamb, y 5.55 / 5.72 / 5.89 (Brody's beanie height).
//   Glints: CLOSET.glintP1 (Part 1's freeze glint, B03 start), CLOSET.tellGlint (B23 TELL).
// BARRICADE (B15+): the couch turned lengthwise down the hallway against the right wall: centre (1.66, 0, -8.25),
//   rotation.y = PI/2 (seat faces the hallway's LEFT wall, -x; couch-local +x -> world -z). Back's outer face x 3.41 =
//   touching the closet frame trims and 0.04 off the leaf (pins y 1.3..3.9, the lower half of the shut door; the brass
//   knob sinks into the back cushion, unseen). Footprint x 0.06..3.41, z -12.3..-4.2 (arms), base y 0.4..2.0 on four
//   legs; seat cushion top y 2.5, back top y 3.9, arm top y 3.1. Front-door-end arm z -11.85, living-room-end arm
//   z -4.65 (the blanket's 'arm' spot). Seats (torso centre on the cushion, facing -x): BARRICADE.seats.
//   Clear of: the hall opening trim (0.25), the shoe mat and sneakers (base bottom y 0.4 above them), the wall (x 3.6).
import * as THREE from 'three';
import { makeApartment, makeCouch, LAYOUT, SIDE_ROOMS } from './set.js';
import { C, plastic, matte, brass, rbox, canvasTexture, woodTexture, shadowed } from './materials.js';
import { phoneGlow, phoneLed, softSpot, beamCone, slatGapY, floorStrip, subGroup, closetWallMesh } from './helpers-g4.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = LAYOUT, CL = LAYOUT.closet, CB = SIDE_ROOMS.closetBox;

// ============================================================================================ constants
export const OPEN_WIDE = -1.8; // hinge.rotation.y: ~103 deg out into the hallway

export const CLOSET = {
  wallX: L.hall.x1, innerX: CB.x0, backX: CB.x1, z: CL.z, w: CL.w, h: CL.h,
  hingeZ: CL.z - CL.w / 2, knobZ: CL.z + CL.w / 2,           // opening edges: -10.1 (hinge), -7.1 (knob)
  box: { ...CB }, ceilingY: 8.0,
  leafFrontX: 3.45, trimFrontX: 3.41,
  trim: { hinge: [-10.345, -10.095], knob: [-7.105, -6.855], top: 7.65 },
  knobEdge: V(3.41, 0, -7.105), hingeEdge: V(3.41, 0, -10.095), // the trims' front-inner corners (y free)
  openWide: OPEN_WIDE, openRange: [-1.66, -1.92],
  rod: { x: 4.9, y: 6.5, z0: CB.z0, z1: CB.z1 },
  shelfY: 7.1,
  peephole: V(CB.x1, 4.75, -8.6),
  coatGapZ: [-8.8, -8.4],
  // pivots: milo/brody = the hanger hook on the rod; brown = the hanger hook on an iron wall hook on the back wall.
  // All three hang facing OUT of the closet (fronts toward the hallway, -x); rotY = their rotation.y.
  coats: { milo: { x: 4.9, y: 6.5, z: -9.52, rotY: -Math.PI / 2 }, brody: { x: 4.9, y: 6.5, z: -7.65, rotY: -Math.PI / 2 },
    brown: { x: 5.5, y: 6.85, z: -9.55, rotY: -Math.PI / 2 } },
  fingersY: 5.72,
  glintP1: V(CL.x - 0.012, slatGapY(26) + 0.02, CL.z + 0.15), // Part 1 S19/S20's glint between the slats
  tellGlint: V(CL.x - 0.012, slatGapY(27), CL.z + 0.3),       // B23: above the seated boys' heads
};

const BX = 1.66, BZ = -8.25;
export const BARRICADE = {
  pos: V(BX, 0, BZ), rotY: Math.PI / 2,
  backFaceX: 3.41, seatFrontX: BX - 1.6, seatTopY: 2.5, backTopY: 3.9, armTopY: 3.1, baseBottomY: 0.4,
  zEnds: [BZ - 4.05, BZ + 4.05],                               // arms' outer faces: -12.3 (front door) .. -4.2
  armFrontDoor: V(BX, 3.1, BZ - 3.6), armLiving: V(BX, 3.1, BZ + 3.6),
  legs: [[-1.3, -3.4], [-1.3, 3.4], [1.3, -3.4], [1.3, 3.4]].map(([dx, dz]) => V(BX + dx, 0, BZ + dz)),
  seats: { frontDoorSide: V(2.0, 2.5, -9.3), livingSide: V(2.0, 2.5, -7.85) }, // torso centre x 2.0, facing -x
  phoneOnArm: V(2.55, 3.17, BZ - 3.6), phoneBeamTarget: V(3.45, 6.2, -8.4),       // B15-B16 (face-down, LED up)
  blanketFloor: { x: -0.75, z: -10.85, rotY: 0.35 },
  strip: { x: -0.32, z: -5.35, rotY: -0.42 },
};
// the torn strip where Part 1 S17 left it (front up), on the hallway floor by the closet's knob edge
export const STRIP_CLOSET = { x: 2.949, z: -7.43, rotY: Math.atan2(-Math.sin(0.3), -Math.cos(0.3)) };

// ============================================================================================ per-beat state
const TIMES = [[0, 1.47], [1.47, 3.1], [3.1, 5.36], [5.36, 7.95], [7.95, 10.03], [10.03, 12.39], [12.39, 14.02], [14.02, 15.8], [15.8, 17.5],
  [17.5, 19.32], [19.32, 21.12], [21.12, 22.9], [22.9, 24.94], [24.94, 27.04], [27.04, 29.0], [29.0, 30.8], [30.8, 32.88], [32.88, 34.35],
  [34.35, 36.14], [36.14, 37.95], [37.95, 39.22], [39.22, 40.85], [40.85, 43.45], [43.45, 45.85], [45.85, 48.75], [48.75, 50.65],
  [50.65, 52.55], [52.55, 53.05], [53.05, 57.25]];
const SHOTS = ['S01', 'S02', 'S03', 'S04', 'S04', 'S05', 'S06', 'S07', 'S01', 'S06', 'S08', 'S07', 'S08', 'S09', 'S10', 'S10', 'S11', 'S12',
  'S12', 'S13', 'S14', 'S15', 'S14', 'S16', 'S17', 'S14', 'S16', 'S16', 'S16'];
const OPEN = { closetOpen: OPEN_WIDE, couch: 'room', blanket: 'arm', strip: 'closet', flashlight: true, phone: 'hand', key: 'flashlight', fingers: false, tell: false };
const SHUT = { closetOpen: 0, couch: 'barricade', strip: 'couchLeg', fingers: false, tell: false };
const SCREEN = { flashlight: false, phone: 'hand', key: 'screen' };
const PER = {
  B01: { ...OPEN, note: 'flash-forward: the same take as B09 (peephole blink on "voice")' },
  B02: { ...OPEN }, B03: { ...OPEN, closetOpenStart: 0, glintStart: true, note: 'opens SHUT on Part 1\'s freeze; Brody flings it wide' },
  B04: { ...OPEN, note: 'fridge-note insert, lit by the beam from off-screen' }, B05: { ...OPEN },
  B06: { ...OPEN }, B07: { ...OPEN }, B08: { ...OPEN }, B09: { ...OPEN }, B10: { ...OPEN }, B11: { ...OPEN }, B12: { ...OPEN }, B13: { ...OPEN },
  B14: { ...OPEN, fingers: true },
  B15: { ...SHUT, blanket: 'arm', flashlight: true, phone: 'couchArm', key: 'flashlight', note: 'the slam is never shown' },
  B16: { ...SHUT, blanket: 'back', blanketStart: 'arm', flashlight: true, phone: 'couchArm', key: 'flashlight' },
  B17: { ...SHUT, ...SCREEN, blanket: 'back' }, B18: { ...SHUT, ...SCREEN, blanket: 'back' }, B19: { ...SHUT, ...SCREEN, blanket: 'back' },
  B20: { ...SHUT, ...SCREEN, blanket: 'back' }, B21: { ...SHUT, ...SCREEN, blanket: 'back' }, B22: { ...SHUT, ...SCREEN, blanket: 'back' },
  B23: { ...SHUT, ...SCREEN, blanket: 'back', tell: true },
  B24: { ...SHUT, ...SCREEN, blanket: 'back' }, B25: { ...SHUT, ...SCREEN, blanket: 'back', note: 'the blanket slips to the floor unseen (by B26)' },
  B26: { ...SHUT, ...SCREEN, blanket: 'floor' }, B27: { ...SHUT, ...SCREEN, blanket: 'floor' }, B28: { ...SHUT, ...SCREEN, blanket: 'floor' },
  B29: { ...SHUT, ...SCREEN, blanket: 'floor' },
};
export const EP02_STATE = Object.fromEntries(Object.entries(PER).map(([id, s], i) => [id, Object.freeze({ t0: TIMES[i][0], t1: TIMES[i][1], shot: SHOTS[i], ...s })]));
export function beatState(id) { return { ...EP02_STATE[id] }; }

// ============================================================================================ couch + blanket
export function makeCouch2({ legs = true } = {}) {
  const g = makeCouch(); g.name = 'COUCH2';
  const legList = [];
  if (legs) {
    const wood = plastic(0x3a2416, { roughness: 0.45, clearcoat: 0.4 });
    for (const [x, z] of [[-3.4, -1.3], [3.4, -1.3], [-3.4, 1.3], [3.4, 1.3]]) {
      const lg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.44, 14), wood));
      lg.position.set(x, 0.22, z); g.add(lg); legList.push(lg);
    }
  }
  g.userData = { legs: legList, seatTopY: 2.5, backTopY: 3.9, armTopY: 3.1 };
  return g; // faces local -z; back at local +z (outer face z 1.75); arms at local x +-3.6
}

const blanketMat = () => plastic(0x8a8f99, { roughness: 0.9, clearcoat: 0 }); // Part 1's gray throw

// A cloth strip swept along a centreline path given as [z, y] points (couch-local), `width` along local x.
function sweptCloth(path, width, thick, { steps = 40 } = {}) {
  const curve = new THREE.SplineCurve(path.map(([z, y]) => new THREE.Vector2(z, y)));
  const pts = curve.getSpacedPoints(56);
  const a = [], b = [];
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
    const t = new THREE.Vector2().subVectors(p1, p0).normalize(), n = new THREE.Vector2(-t.y, t.x);
    a.push(pts[i].clone().addScaledVector(n, thick / 2)); b.push(pts[i].clone().addScaledVector(n, -thick / 2));
  }
  const shape = new THREE.Shape([...a, ...b.reverse()]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, steps, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.012, bevelSegments: 2, curveSegments: 2 });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2); // shape x -> couch z, shape y -> couch y, extrusion -> couch x
  return geo;
}

export function makeThrowBlanket(kind = 'arm') {
  const g = new THREE.Group(); g.name = 'THROW_BLANKET'; g.userData.kind = kind;
  const mat = blanketMat();
  if (kind === 'arm') { // exactly Part 1's folded throw on the couch's local -x arm
    const b = rbox(1.2, 0.3, 2.6, mat, 0.12); b.position.set(-3.5, 3.05, 0); g.add(b);
  } else if (kind === 'back') {
    // over the back cushion: tucked on the seat at the front, over the top, then pressed UP against the slats behind.
    // Width 2.9 along the couch, centred on the closet (couch-local x 0.35 = world z -8.6), inside the frame trims.
    const W = 2.9, cx = BZ - CL.z;
    const geo = sweptCloth([[0.8, 2.6], [0.79, 3.0], [0.8, 3.45], [0.86, 3.75], [1.0, 3.92], [1.22, 3.98], [1.45, 3.97], [1.62, 3.9], [1.72, 3.97], [1.745, 4.18], [1.745, 4.45]], W, 0.07);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = x / (W / 2);
      let dz = 0, dy = 0;
      if (z < 1.0 && y < 3.7) dz -= 0.03 * (0.5 + 0.5 * Math.sin(x * 4.3 + 0.7)) * THREE.MathUtils.smoothstep(3.7 - y, 0, 0.6); // billow toward the seat
      dy -= 0.07 * Math.pow(Math.abs(u), 6) * THREE.MathUtils.smoothstep(4.0 - y, -0.5, 1.2);                                    // ends sag a little
      if (y > 4.0) dy += 0.05 * Math.sin(x * 3.3 + 1.1) * THREE.MathUtils.smoothstep(y, 4.0, 4.5);                                // wavy top edge on the slats
      p.setXYZ(i, x + cx, y + dy, z + dz);
    }
    geo.computeVertexNormals();
    const m = shadowed(new THREE.Mesh(geo, mat)); g.add(m);
  } else if (kind === 'floor') { // crumpled heap, edges flat on the boards
    const geo = new THREE.PlaneGeometry(2.4, 1.9, 72, 60); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const bump = (x, z, cx, cz, r, h) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i);
      const u = x / 1.2, v = z / 0.95;
      const ang = Math.atan2(v, u), rad = Math.hypot(u, v);
      const pull = 1 - 0.16 * (0.5 + 0.5 * Math.sin(3 * ang + 0.6)) * THREE.MathUtils.smoothstep(rad, 0.5, 1.2); // irregular outline
      x *= pull; z *= pull;
      const env = THREE.MathUtils.smoothstep(1.0 - Math.max(Math.abs(u), Math.abs(v)), 0.0, 0.35);
      let h = 0.05 + 0.13 * Math.abs(Math.sin(2.1 * x + 0.9 * z + 0.3)) + 0.1 * Math.abs(Math.sin(3.1 * z - 1.3 * x + 1.7));
      h += bump(x, z, -0.25, 0.1, 0.5, 0.22) + bump(x, z, 0.45, -0.2, 0.4, 0.16) + bump(x, z, 0.1, 0.35, 0.3, 0.1);
      p.setXYZ(i, x, 0.012 + h * env, z);
    }
    geo.computeVertexNormals();
    const fm = mat.clone(); fm.side = THREE.DoubleSide;
    const m = new THREE.Mesh(geo, fm); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}

// ============================================================================================ coats
function part(parent, w, h, d, mat, [x, y, z], r = 0.12, rot = null) {
  const m = rbox(w, h, d, mat, r); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); parent.add(m); return m;
}
// A hanger whose hook wraps the support (rod or wall-hook arm) running along the coat's local x, at the origin.
function hanger(g, { wood = false } = {}) {
  const wire = new THREE.MeshPhysicalMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.32 });
  const hook = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 24, Math.PI * 1.5), wire));
  hook.rotation.y = Math.PI / 2; g.add(hook); // open quadrant at the back-bottom, the neck leaves from the bottom
  const neck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), wire)); neck.position.set(0, -0.15, 0); g.add(neck);
  const bm = wood ? plastic(0x6b4426, { roughness: 0.5 }) : wire;
  for (const s of [-1, 1]) { const bar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(wood ? 0.035 : 0.013, wood ? 0.035 : 0.013, 0.62, 8), bm)); bar.position.set(s * 0.28, -0.3, 0); bar.rotation.z = s * (Math.PI / 2 - 0.25); g.add(bar); }
}
// A coat on its hanger: origin = the hook's support point, front faces local +z, shoulders along local x
// (placed with rotation.y = -PI/2: front toward the hallway, local +x = world +z).
export function makeCoat(kind) {
  const g = new THREE.Group(); g.name = `COAT_${kind.toUpperCase()}`;
  if (kind === 'milo') { // Milo's charcoal parka: standing collar, hood down the back with a pale trim, zipper, flap pockets
    const m = plastic(0x363a41, { roughness: 0.66, clearcoat: 0.12 }), dk = plastic(0x23252a, { roughness: 0.7, clearcoat: 0.1 });
    const trim = plastic(0x8f8a82, { roughness: 0.92, clearcoat: 0 });
    hanger(g);
    part(g, 1.12, 0.4, 0.52, m, [0, -0.42, 0], 0.17);
    part(g, 1.06, 2.3, 0.5, m, [0, -1.72, 0], 0.15);
    part(g, 1.08, 0.16, 0.53, dk, [0, -2.84, 0], 0.07);
    part(g, 0.6, 0.32, 0.46, m, [0, -0.2, 0.02], 0.12);                      // standing collar
    part(g, 0.7, 0.4, 0.2, m, [0, -0.34, -0.24], 0.1, [0.2, 0, 0]);         // hood, down the back
    part(g, 0.68, 0.11, 0.12, trim, [0, -0.13, -0.27], 0.05);                // its pale trim peeking over the collar
    part(g, 0.045, 2.4, 0.02, dk, [0, -1.62, 0.255], 0.01);                 // zipper
    part(g, 0.28, 0.09, 0.05, dk, [0.3, -0.98, 0.255], 0.03);               // chest pocket flap
    for (const s of [-1, 1]) {
      part(g, 0.34, 0.1, 0.05, dk, [s * 0.28, -2.05, 0.26], 0.03);          // pocket flaps
      part(g, 0.28, 1.95, 0.34, m, [s * 0.6, -1.38, -0.02], 0.12, [0, 0, -s * 0.03]);
      part(g, 0.3, 0.14, 0.36, dk, [s * 0.63, -2.34, -0.02], 0.06);
    }
  } else if (kind === 'brody') { // Brody's bright orange puffer: quilted baffles on the body and sleeves, puffy collar
    const m = plastic(0xff7a1a, { roughness: 0.55, clearcoat: 0.3 }), dk = plastic(0x2a2522, { roughness: 0.6 });
    hanger(g);
    part(g, 1.14, 0.38, 0.62, m, [0, -0.4, 0], 0.16);
    for (let i = 0; i < 5; i++) part(g, 1.12, 0.5, 0.64, m, [0, -0.68 - i * 0.43, 0], 0.14);
    part(g, 0.64, 0.32, 0.56, m, [0, -0.2, 0.02], 0.14);                    // puffy collar
    part(g, 0.7, 0.42, 0.26, m, [0, -0.36, -0.3], 0.12, [0.2, 0, 0]);       // puffy hood, down the back
    part(g, 0.045, 2.3, 0.02, dk, [0, -1.55, 0.325], 0.01);                 // zipper
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) part(g, 0.32, 0.5, 0.4, m, [s * 0.59, -0.64 - j * 0.44, 0], 0.13);
      part(g, 0.26, 0.12, 0.32, dk, [s * 0.59, -2.25, 0], 0.05);
    }
  } else { // 'brown': an old brown wool overcoat that isn't theirs: long, squared shoulders, notched lapels, double-breasted
    const m = plastic(0x5a3a24, { roughness: 0.78, clearcoat: 0.06 }), dk = plastic(0x472d1b, { roughness: 0.8, clearcoat: 0.05 });
    const btn = plastic(0x22150c, { roughness: 0.4, clearcoat: 0.5 });
    hanger(g, { wood: true });
    part(g, 1.16, 0.34, 0.38, m, [0, -0.4, 0], 0.1);
    part(g, 1.1, 3.55, 0.36, m, [0, -2.25, 0], 0.11);
    part(g, 0.68, 0.24, 0.4, dk, [0, -0.22, 0.0], 0.09);
    for (const s of [-1, 1]) {
      part(g, 0.22, 0.95, 0.04, dk, [s * 0.18, -0.92, 0.19], 0.02, [0, 0, s * 0.3]);   // notched lapels
      for (const y of [-1.5, -1.95, -2.4]) { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14), btn)); b.rotation.x = Math.PI / 2; b.position.set(s * 0.19, y, 0.19); g.add(b); }
      part(g, 0.32, 0.09, 0.04, dk, [s * 0.3, -2.75, 0.19], 0.02);         // pocket flaps
      part(g, 0.28, 2.2, 0.32, m, [s * 0.58, -1.52, 0], 0.11, [0, 0, -s * 0.02]);
    }
    part(g, 0.03, 1.55, 0.02, dk, [0.13, -3.25, 0.19], 0.01);              // the overlapped front edge, down to the hem
    part(g, 1.12, 0.12, 0.38, dk, [0, -3.98, 0], 0.05);                    // hem
    for (const y of [-2.85, -3.3]) { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14), btn)); b.rotation.x = Math.PI / 2; b.position.set(0.19, y, 0.19); g.add(b); }
  }
  return g;
}

// ============================================================================================ peephole + cracked plaster
let _crackTex = null;
function crackTexture() { // 1024 px over 1.1 world units, centred on the peephole; cached
  if (_crackTex) return _crackTex;
  _crackTex = canvasTexture(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, S = w / 1.1; // 1 world unit = S px
    let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const P = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    // a fresh, slightly grayer plaster patch with a rough edge, under the raised broken ring
    g.beginPath();
    for (let i = 0; i <= 96; i++) { const [x, y] = P((i / 96) * Math.PI * 2, S * (0.225 + 0.03 * Math.sin((i / 96) * Math.PI * 10 + 1) + 0.025 * (rnd() - 0.5))); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fillStyle = 'rgba(200,192,178,0.9)'; g.fill();
    for (let i = 0; i < 600; i++) { const [x, y] = P(rnd() * Math.PI * 2, S * 0.23 * Math.sqrt(rnd())); g.fillStyle = `rgba(${rnd() < 0.5 ? '120,110,96' : '240,236,226'},${0.1 + rnd() * 0.2})`; g.beginPath(); g.arc(x, y, 1 + rnd() * 2.2, 0, Math.PI * 2); g.fill(); }
    // the dark gap where the plaster broke away around the brass head
    const rg = g.createRadialGradient(cx, cy, S * 0.1, cx, cy, S * 0.14);
    rg.addColorStop(0, 'rgba(22,18,15,0.95)'); rg.addColorStop(1, 'rgba(30,25,21,0)'); g.fillStyle = rg;
    g.beginPath(); g.arc(cx, cy, S * 0.14, 0, Math.PI * 2); g.fill();
    // hairline cracks running out from the broken ring, tapering, with small branches (a light lip + a dark line)
    const lines = [];
    const crack = (x, y, a, len, wd, depth) => {
      const pts = [[x, y]]; const n = 7 + Math.floor(rnd() * 4);
      for (let k = 1; k <= n; k++) {
        a += (rnd() - 0.5) * 0.75; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; pts.push([x, y]);
        if (depth > 0 && k > 1 && rnd() < 0.25) crack(x, y, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), len * 0.4, wd * (1 - k / n * 0.6) * 0.7, depth - 1);
      }
      lines.push({ pts, wd });
    };
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + rnd() * 0.4; crack(...P(a, S * 0.165), a, S * (0.17 + rnd() * 0.24), 4.6, 1); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, dx, extra] of [['rgba(255,252,244,0.5)', 1.6, 1.4], ['rgba(52,44,38,0.85)', 0, 0]]) {
      g.strokeStyle = col;
      for (const { pts, wd } of lines) for (let k = 1; k < pts.length; k++) {
        g.lineWidth = Math.max(1.2, wd * (1 - 0.65 * k / pts.length)) + extra;
        g.beginPath(); g.moveTo(pts[k - 1][0] + dx, pts[k - 1][1] + dx); g.lineTo(pts[k][0] + dx, pts[k][1] + dx); g.stroke();
      }
    }
    g.strokeStyle = 'rgba(46,39,33,0.7)'; g.lineWidth = 3; g.beginPath(); // a broken ring crack around the patch
    for (let i = 0; i <= 120; i++) { const [x, y] = P((i / 120) * Math.PI * 2, S * (0.235 + 0.02 * Math.sin((i / 120) * Math.PI * 14))); if (i % 26 < 17) { if (i % 26 === 0) g.moveTo(x, y); else g.lineTo(x, y); } }
    g.stroke();
    for (let i = 0; i < 40; i++) { const [x, y] = P(rnd() * Math.PI * 2, S * (0.2 + rnd() * 0.08)); g.fillStyle = 'rgba(248,245,238,0.7)'; g.beginPath(); g.arc(x, y, 1.5 + rnd() * 3, 0, Math.PI * 2); g.fill(); } // chipped flecks
  });
  _crackTex.anisotropy = 8;
  return _crackTex;
}

// the raised, broken lip of fresh plaster around the hole: a jagged flat ring (hole r ~0.11, outer r ~0.19)
function plasterRingGeometry() {
  let seed = 11; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const sh = new THREE.Shape(), N = 90;
  for (let i = 0; i < N; i++) { // an irregular, broken-off edge: low-frequency wobble plus a few shallow chips
    const a = (i / N) * Math.PI * 2;
    const r = 0.168 + 0.014 * Math.sin(a * 3 + 0.5) + 0.009 * Math.sin(a * 7 + 2.1) + 0.006 * (rnd() - 0.5) - (Math.sin(a * 5 + 1.3) > 0.82 ? 0.014 : 0);
    i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const hole = new THREE.Path();
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = 0.126 + 0.006 * (rnd() - 0.5); i ? hole.lineTo(Math.cos(a) * r, Math.sin(a) * r) : hole.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  sh.holes.push(hole);
  return new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 3, curveSegments: 4 });
}

// The brass peephole sunk into the closet's back wall. Built facing -x (into the closet) with its origin ON the wall
// surface: a domed brass head (r 0.107 at the wall, 0.077 proud) with a glass lens (r 0.049) in its crown, in a jagged
// raised ring of broken fresh plaster (outer r ~0.18) and a cracked-plaster decal (cracks reach r ~0.45).
// userData.setOpen(k): 1 = open lens (a faint cold gleam + catchlight), 0 = dark (the blink).
export function makePeephole() {
  const g = new THREE.Group(); g.name = 'PEEPHOLE';
  const prof = [[0.107, 0], [0.106, 0.012], [0.103, 0.026], [0.097, 0.042], [0.088, 0.056], [0.076, 0.067], [0.063, 0.074], [0.053, 0.077], [0.049, 0.077]];
  const headMat = brass(); headMat.side = THREE.DoubleSide;
  const head = shadowed(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 56), headMat));
  head.rotation.z = Math.PI / 2; g.add(head); // lathe axis (y) -> -x, out of the wall
  const seat = new THREE.Mesh(new THREE.RingGeometry(0.046, 0.054, 40), new THREE.MeshBasicMaterial({ color: 0x050403 }));
  seat.rotation.y = -Math.PI / 2; seat.position.x = -0.0775; g.add(seat);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0f16, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x8aa0c4, emissiveIntensity: 0.3 });
  const LR = 0.075, LT = Math.asin(0.049 / LR); // a shallow glass dome: r 0.049 at the crown, bulging ~0.018
  const lens = new THREE.Mesh(new THREE.SphereGeometry(LR, 40, 12, 0, Math.PI * 2, 0, LT), lensMat);
  lens.rotation.z = Math.PI / 2; lens.position.x = -0.077 + LR * Math.cos(LT); g.add(lens);
  const cat = new THREE.Mesh(new THREE.CircleGeometry(0.009, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.4) }));
  cat.rotation.y = -Math.PI / 2; cat.position.set(-0.0935, 0.016, 0.015); g.add(cat);
  const ring = shadowed(new THREE.Mesh(plasterRingGeometry(), matte(0xcdc5b4, 0.95)));
  ring.rotation.y = -Math.PI / 2; ring.position.x = -0.001; g.add(ring); // extrude +z -> -x: up to ~0.013 proud of the wall
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ map: crackTexture(), transparent: true, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  decal.rotation.y = -Math.PI / 2; decal.position.x = -0.003; decal.receiveShadow = true; decal.renderOrder = 1; g.add(decal);
  const base = { color: lensMat.color.clone(), em: lensMat.emissiveIntensity };
  g.userData = {
    lens, catchlight: cat, ring, decal, head, flange: head,
    setOpen(k) {
      k = Math.max(0, Math.min(1, k));
      lensMat.color.copy(base.color).multiplyScalar(k); lensMat.emissiveIntensity = base.em * k;
      lensMat.roughness = 0.06 + 0.9 * (1 - k); lensMat.clearcoat = k; lensMat.specularIntensity = k;
      cat.visible = k > 0.5;
    },
  };
  return g;
}

// ============================================================================================ fingers
// Three extra-long putty-gray fingers, one joint too many, curled around the closet frame's knob-side edge (see header).
export function makeGuestFingers({ curl = 1, side = 'knob', y = CLOSET.fingersY, spread = 0.165, knuckles = true, place = true, droop = 0, arch = 0 } = {}) {
  // droop (0..1): the fingers on the trim face hook DOWN like a hand hanging onto an edge; arch (0..1): the middle knuckle
  // lifts off the trim and the tip digs back in (a grip, not a flat rod). Both 0 = the original straight fingers.
  const g = new THREE.Group(); g.name = 'GUEST_FINGERS';
  const skin = matte(C.guestSkin, 0.9), crease = matte(0x6f6c67, 0.9);
  const s = side === 'hinge' ? -1 : 1, off = 0.05, P = 0.45, X1 = V(1, 0, 0);
  const segTo = (a, b, tip) => {
    const d = b.clone().sub(a); const len = d.length(); d.normalize();
    const m = rbox(0.42, 0.1, 0.1, skin, tip ? 0.045 : 0.03);
    m.position.copy(a).addScaledVector(d, len / 2); m.quaternion.setFromUnitVectors(X1, d); g.add(m); return m;
  };
  const joint = (p, d) => { const j = rbox(0.04, 0.115, 0.115, crease, 0.02); j.position.copy(p); j.quaternion.setFromUnitVectors(X1, d); g.add(j); };
  const wrap = (Math.PI / 2) * curl;
  [[-1, 0, 0.4], [0, 0.012, 0.46], [1, -0.01, 0.36]].forEach(([f, dy, tipBend]) => {
    const fy = f * spread + dy;
    const J2 = V(-off, fy, -s * off), J1 = J2.clone().add(V(P, 0, 0)), J0 = J1.clone().add(V(P, 0, 0));
    // on the trim face the three fingers fan very slightly (top one up, bottom one down) like a real grip
    const dr = droop * (1 + 0.25 * f); // the bottom finger hooks a little less, the top one a little more
    const d3 = V(-Math.cos(wrap) - 0.42 * arch, f * 0.1 * curl - 0.55 * dr, s * Math.sin(wrap)).normalize(), a4 = wrap + tipBend * curl;
    const d4 = V(-Math.cos(a4) + 0.75 * arch, f * 0.17 * curl - 1.25 * dr, s * Math.sin(a4)).normalize();
    const J3 = J2.clone().addScaledVector(d3, P), J4 = J3.clone().addScaledVector(d4, P - 0.03);
    const dA = V(-1, 0, 0);
    segTo(J0.clone().addScaledVector(dA, 0.015), J1.clone().addScaledVector(dA, -0.015)); joint(J1, dA);
    segTo(J1.clone().addScaledVector(dA, 0.015), J2.clone().addScaledVector(dA, -0.015)); joint(J2, d3);
    segTo(J2.clone().addScaledVector(d3, 0.015), J3.clone().addScaledVector(d3, -0.015)); joint(J3, d4);
    segTo(J3.clone().addScaledVector(d4, 0.015), J4, true);
  });
  if (knuckles) { // just the hand's edge, in the dark just inside the closet
    const kb = rbox(0.2, 0.58, 0.15, skin, 0.06); kb.position.set(2 * P - off + 0.11, 0, -s * off); g.add(kb); // world x 4.27..4.47
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  if (place) { const e = s > 0 ? CLOSET.knobEdge : CLOSET.hingeEdge; g.position.set(e.x, y, e.z); }
  g.userData = { side, curl, y };
  return g;
}

// ============================================================================================ phone light rigs
const LED_LOCAL = V(0.14, 0.36, -0.12); // just off the flashlight LED on the phone's back (blankPhone: screen = +z)
export function flashlightRig(scene, phone, { target = V(CB.x1, 4.75, CL.z), intensity = 34, angle = 0.42, penumbra = 0.8, decay = 1.45, distance = 30,
  spill = 0.28, cone = true, coneOpts = {}, led = true, mapSize = 2048 } = {}) {
  const ledMesh = led ? phoneLed(phone) : null;
  const ledPos = V(0, 0, 0);
  phone.updateWorldMatrix(true, false); phone.localToWorld(ledPos.copy(LED_LOCAL));
  const spot = softSpot(scene, { color: 0xf4f7ff, intensity, distance, angle, penumbra, decay, pos: ledPos.clone(), target: target.clone(), mapSize });
  const spillL = spill > 0 ? softSpot(scene, { color: 0xeef2ff, intensity: intensity * spill, distance, angle: Math.min(1.2, angle * 1.9), penumbra: 1, decay, pos: ledPos.clone(), target: target.clone(), shadow: false }) : null;
  const beam = cone ? beamCone(scene, ledPos.clone(), target.clone(), { radius: 0.42, strength: 0.08, length: 1.3, ...coneOpts }) : null;
  const down = V(0, -1, 0), dir = V(0, 0, 0);
  function update(tgt = spot.target.position) {
    phone.updateWorldMatrix(true, false); phone.localToWorld(ledPos.copy(LED_LOCAL));
    for (const l of [spot, spillL]) if (l) { l.position.copy(ledPos); l.target.position.copy(tgt); l.target.updateMatrixWorld(); }
    if (beam) { beam.position.copy(ledPos); beam.quaternion.setFromUnitVectors(down, dir.copy(tgt).sub(ledPos).normalize()); }
  }
  update(target);
  return { spot, spill: spillL, cone: beam, led: ledMesh, ledPos, update };
}
export function screenGlowRig(scene, phone, { face = null, color = 0x9fc4ff, rect = 4, point = 1.6, dist = 4, faceKey = 22, angle = 0.55, screen = 1.6 } = {}) {
  const { rect: r, point: p } = phoneGlow(phone, { color, rect, point, dist });
  if (phone.userData.screen) phone.userData.screen.material.emissiveIntensity = screen;
  const key = new THREE.SpotLight(0xbcd0ff, faceKey, 6, angle, 0.9, 2); scene.add(key, key.target);
  const sp = V(0, 0, 0);
  function update(f = face) {
    phone.updateWorldMatrix(true, false); phone.localToWorld(sp.set(0, -0.1, 0.12));
    key.position.copy(sp); if (f) { key.target.position.copy(f); key.target.updateMatrixWorld(); }
  }
  update(face);
  return { rect: r, point: p, key, update };
}

// ============================================================================================ the apartment
function box(parent, mat, x0, x1, y0, y1, z0, z1, name) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; if (name) m.name = name;
  parent.add(m); return m;
}
const near = (o, x, y, z, tol = 0.02) => Math.abs(o.position.x - x) < tol && Math.abs(o.position.y - y) < tol && Math.abs(o.position.z - z) < tol;

function buildInterior(apt, { cutaway, coatsVisible }) {
  const g = new THREE.Group(); g.name = 'CLOSET_INTERIOR';
  const H = L.wallH, wallMat = matte(C.wall, 0.92), white = plastic(0xf4f1ea, { roughness: 0.5, clearcoat: 0.25 });
  const z0 = CLOSET.hingeZ, z1 = CLOSET.knobZ, x0 = CB.x0, x1 = CB.x1;
  // the hallway's right wall, rebuilt around the opening (header above it)
  const wallBox = closetWallMesh(apt);
  if (wallBox) {
    wallBox.visible = false;
    box(g, wallBox.material, L.hall.x1, x0, 0, H, L.hall.zDoor, z0); box(g, wallBox.material, L.hall.x1, x0, 0, H, z1, L.hall.zOpen);
    box(g, wallBox.material, L.hall.x1, x0, CL.h, H, z0, z1, 'HEADER');
  }
  // the right-wall baseboard ran straight across the opening: split it around the frame trims
  const bb = apt.children.find((o) => o.isMesh && o.geometry.type === 'BoxGeometry' && near(o, L.hall.x1 - 0.05, 0.2, (L.hall.zDoor + L.hall.zOpen) / 2));
  if (bb) { bb.visible = false; box(g, bb.material, L.hall.x1 - 0.1, L.hall.x1, 0, 0.4, L.hall.zDoor, CLOSET.trim.hinge[0]); box(g, bb.material, L.hall.x1 - 0.1, L.hall.x1, 0, 0.4, CLOSET.trim.knob[1], L.hall.zOpen); }
  if (!cutaway) {
    // the bathroom/closet block behind the wall: replaced by blocks around the closet's real volume (wall-coloured faces inside)
    const blk = apt.children.find((o) => o.isMesh && o.geometry.type === 'BoxGeometry' && near(o, (L.hall.x1 + 0.35 + L.room.x1 + 0.35) / 2, H / 2, (L.hall.zDoor - 0.35 + L.room.z0 - 0.35) / 2));
    if (blk) {
      blk.visible = false;
      const bx0 = L.hall.x1 + 0.35, bx1 = L.room.x1 + 0.35, bz0 = L.hall.zDoor - 0.35, bz1 = L.room.z0 - 0.35;
      box(g, wallMat, bx0, bx1, 0, H, bz0, CB.z0); box(g, wallMat, bx0, bx1, 0, H, CB.z1, bz1);
      box(g, wallMat, CB.x1, bx1, 0, H, CB.z0, CB.z1); box(g, wallMat, bx0, CB.x1, CLOSET.ceilingY, H, CB.z0, CB.z1, 'CLOSET_CEILING');
    }
  } else {
    // cutaway overview: hide Part 1's simple cutaway rail + coats (ours replace them); its closet walls stay
    const side = subGroup(apt, 'SIDE_ROOMS');
    if (side) for (const o of side.children) if (o.isMesh && Math.abs(o.position.x - (CB.x0 + 0.9)) < 0.02 && (Math.abs(o.position.y - 6.4) < 0.02 || Math.abs(o.position.y - 4.8) < 0.02)) o.visible = false;
  }
  // everything IN the closet (not the walls) goes in CONTENTS, so a shut closet can show Part 1's black void instead
  const cg = new THREE.Group(); cg.name = 'CLOSET_CONTENTS'; g.add(cg);
  // floor (threshold + closet), wood like the hallway
  const ft = woodTexture(1, 2); const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - L.hall.x1, CB.z1 - CB.z0), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.55 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set((L.hall.x1 + x1) / 2, 0.006, (CB.z0 + CB.z1) / 2); fl.receiveShadow = true; cg.add(fl);
  // baseboards inside (back + sides)
  box(cg, white, x1 - 0.08, x1, 0, 0.32, CB.z0, CB.z1); box(cg, white, x0, x1, 0, 0.32, CB.z0, CB.z0 + 0.08); box(cg, white, x0, x1, 0, 0.32, CB.z1 - 0.08, CB.z1);
  // shelf above the rod, with cleats, a blank cardboard box and a folded stack
  const shelf = box(cg, white, 4.55, x1, CLOSET.shelfY - 0.1, CLOSET.shelfY, CB.z0, CB.z1, 'SHELF');
  for (const z of [CB.z0 + 0.04, CB.z1 - 0.04]) box(cg, white, 4.6, x1, CLOSET.shelfY - 0.3, CLOSET.shelfY - 0.1, z - 0.04, z + 0.04);
  const cb = rbox(0.95, 0.62, 0.85, plastic(0x9c7a4e, { roughness: 0.8, clearcoat: 0.05 }), 0.04); cb.position.set(5.12, CLOSET.shelfY + 0.31, -9.55); cb.rotation.y = 0.06; cg.add(cb);
  const lid = rbox(0.97, 0.05, 0.87, plastic(0x8d6c43, { roughness: 0.8, clearcoat: 0.05 }), 0.02); lid.position.set(5.12, CLOSET.shelfY + 0.64, -9.55); lid.rotation.y = 0.06; cg.add(lid);
  for (let i = 0; i < 3; i++) { const f = rbox(0.9, 0.15, 0.7, plastic([0x56627a, 0x6d7a93, 0x4b566b][i], { roughness: 0.85, clearcoat: 0 }), 0.06); f.position.set(5.15, CLOSET.shelfY + 0.08 + i * 0.15, -7.65); f.rotation.y = 0.05 * (i - 1); cg.add(f); }
  // the rod with end brackets
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xc3c7cc, metalness: 0.85, roughness: 0.3 });
  const rod = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, CB.z1 - CB.z0, 16), metal));
  rod.rotation.x = Math.PI / 2; rod.position.set(CLOSET.rod.x, CLOSET.rod.y, (CB.z0 + CB.z1) / 2); rod.name = 'ROD'; cg.add(rod);
  for (const z of [CB.z0 + 0.015, CB.z1 - 0.015]) { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 18), metal)); b.rotation.x = Math.PI / 2; b.position.set(CLOSET.rod.x, CLOSET.rod.y, z); cg.add(b); }
  // the coats, facing out: Milo's parka and Brody's puffer on the rod either side of the gap, the brown wool coat on an
  // iron hook on the back wall behind the parka (its shoulders and long hem show above and below it)
  const iron = plastic(0x1e1c1a, { roughness: 0.45, clearcoat: 0.3 }), B = CLOSET.coats.brown;
  part(cg, 0.04, 0.22, 0.12, iron, [CB.x1 - 0.02, B.y - 0.05, B.z], 0.015);
  const arm = part(cg, 0.24, 0.035, 0.05, iron, [CB.x1 - 0.12, B.y - 0.01, B.z], 0.012); arm.rotation.z = -0.25;
  const coats = {};
  for (const k of ['brown', 'milo', 'brody']) {
    const c = makeCoat(k), P = CLOSET.coats[k];
    c.position.set(P.x, P.y, P.z); c.rotation.y = P.rotY; c.visible = coatsVisible; cg.add(c); coats[k] = c;
  }
  // the peephole in its ring of cracked plaster, on the back wall, plus a few fresh plaster crumbs on the floor below it
  const ph = makePeephole(); ph.position.copy(CLOSET.peephole); cg.add(ph);
  const crumb = matte(0xd9d2c3, 0.95);
  [[5.6, -8.42, 0.035], [5.52, -8.66, 0.028], [5.64, -8.72, 0.022], [5.47, -8.5, 0.02], [5.58, -8.3, 0.018], [5.4, -8.61, 0.015]].forEach(([x, z, r], i) => {
    const m = shadowed(new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), crumb)); m.position.set(x, r * 0.7 + 0.006, z); m.rotation.set(i, i * 2.1, i * 0.7); cg.add(m);
  });
  apt.add(g);
  return { group: g, contents: cg, coats, peephole: ph, rod, shelf };
}

export function makeApartment2(stateOrBeat = 'B06', extra = {}) {
  const base = typeof stateOrBeat === 'string' ? EP02_STATE[stateOrBeat] : { ...EP02_STATE.B06, ...stateOrBeat };
  if (!base) throw new Error(`makeApartment2: unknown beat ${stateOrBeat}`);
  const st = { ...base, ...extra };
  const cutaway = !!st.cutaway;
  const apt = makeApartment({ closetOpen: 0, doorStrip: false, cutaway });
  apt.name = 'APARTMENT_EP02';
  const ud = apt.userData;
  // ---- closet: hide Part 1's black BackSide void box, move the hinge pin to the leaf's hallway face, set the angle
  const closet = ud.closet, { hinge, leaf, knob } = closet.userData;
  const voidBox = closet.children.find((o) => o.isMesh && o.material && o.material.side === THREE.BackSide);
  hinge.position.z += 0.08; leaf.position.z -= 0.08; // identical when shut
  hinge.rotation.y = st.closetOpen ?? 0;
  const inside = buildInterior(apt, { cutaway, coatsVisible: st.coatsVisible ?? true });
  // interior: 'real' (the coats, shelf, peephole) or 'dark' (Part 1's black void behind the slats, contents hidden).
  // Default: real while the closet is open (B01-B14), dark once it's shut (B15+), real in the cutaway.
  const interior = st.interior || (!cutaway && !st.closetOpen && st.closetOpenStart === undefined ? 'dark' : 'real');
  if (voidBox) {
    voidBox.visible = interior === 'dark';
    if (interior === 'dark') { voidBox.scale.z = 2.09 / 2.5; voidBox.position.z = -1.045; } // fits inside: x 3.6..5.69
  }
  inside.contents.visible = interior !== 'dark';
  // ---- Part 1's couch + its folded throw are replaced by the legged couch (+ the blanket in its state)
  ud.couch.visible = false;
  const living = subGroup(apt, 'LIVING');
  if (living) for (const o of living.children) if (o.isMesh && near(o, L.couch.x - 3.5, 3.05, L.couch.z)) o.visible = false;
  const couch = makeCouch2({ legs: st.legs ?? true });
  if (st.couch === 'barricade') { couch.position.copy(BARRICADE.pos); couch.rotation.y = BARRICADE.rotY; }
  else couch.position.set(L.couch.x, 0, L.couch.z);
  apt.add(couch);
  let blanket;
  if (st.blanket === 'floor') {
    blanket = makeThrowBlanket('floor');
    const bf = st.blanketFloor || BARRICADE.blanketFloor; blanket.position.set(bf.x, 0, bf.z); blanket.rotation.y = bf.rotY; apt.add(blanket);
  } else { blanket = makeThrowBlanket(st.blanket === 'back' ? 'back' : 'arm'); couch.add(blanket); }
  // ---- the torn strip, front side up
  const strip = floorStrip({ w: 1.5, d: 0.4 });
  const sp = st.stripPos || (st.strip === 'couchLeg' ? BARRICADE.strip : STRIP_CLOSET);
  strip.position.set(sp.x, 0.012, sp.z); strip.rotation.y = sp.rotY; apt.add(strip);
  if (st.ceilingLights === false) for (const c of ud.ceilingLights || []) c.visible = false;
  apt.updateMatrixWorld(true);
  const T = {
    peephole: CLOSET.peephole.clone(), coatGap: V(4.9, 4.9, (CLOSET.coatGapZ[0] + CLOSET.coatGapZ[1]) / 2), backWall: V(CB.x1, 3.8, CL.z),
    coatsMid: V(4.9, 5.0, CL.z), shelf: V(5.1, CLOSET.shelfY + 0.3, CL.z), knobJamb: V(3.5, CLOSET.fingersY, CLOSET.knobZ - 0.05),
    hingeJamb: V(3.5, 5.0, CLOSET.hingeZ + 0.05), slatsMid: V(CLOSET.leafFrontX, 3.7, CL.z), slatsHigh: V(CLOSET.leafFrontX, 6.0, CL.z),
  };
  Object.assign(ud, {
    state: st, interiorMode: interior, voidBox, contents: inside.contents, closet, hinge, leaf, knob, interior: inside.group, peephole: inside.peephole, coats: inside.coats, rod: inside.rod, shelf: inside.shelf,
    couch, blanket, strip, doorStrip: ud.strip, interiorLightTargets: T,
  });
  return apt;
}

// ============================================================================================ debug
// Bounding-box overlaps between the Part 2 props (coats, couch, blanket, strip) and each other / the closet walls.
export function checkSet(apt) {
  apt.updateMatrixWorld(true);
  const ud = apt.userData, out = [], bb = (o) => new THREE.Box3().setFromObject(o);
  const items = { ...Object.fromEntries(Object.entries(ud.coats).map(([k, c]) => [`coat:${k}`, c])) };
  const coatBoxes = Object.entries(items).map(([k, o]) => [k, bb(o)]);
  for (let i = 0; i < coatBoxes.length; i++) {
    const [k, b] = coatBoxes[i];
    if (b.max.x > CB.x1) out.push(`${k} pokes through the back wall by ${(b.max.x - CB.x1).toFixed(3)}`);
    if (b.min.z < CB.z0 || b.max.z > CB.z1) out.push(`${k} crosses a side wall (${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)})`);
    for (let j = i + 1; j < coatBoxes.length; j++) if (b.intersectsBox(coatBoxes[j][1])) {
      const o = b.clone().intersect(coatBoxes[j][1]); const s = o.getSize(V(0, 0, 0));
      out.push(`${k} x ${coatBoxes[j][0]} AABB overlap ${s.x.toFixed(2)}x${s.y.toFixed(2)}x${s.z.toFixed(2)}`);
    }
    out.push(`${k}: x ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)} y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)} z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)}`);
  }
  const c = bb(ud.couch); out.push(`couch: x ${c.min.x.toFixed(2)}..${c.max.x.toFixed(2)} y ${c.min.y.toFixed(2)}..${c.max.y.toFixed(2)} z ${c.min.z.toFixed(2)}..${c.max.z.toFixed(2)}`);
  const bl = bb(ud.blanket); out.push(`blanket: x ${bl.min.x.toFixed(2)}..${bl.max.x.toFixed(2)} y ${bl.min.y.toFixed(2)}..${bl.max.y.toFixed(2)} z ${bl.min.z.toFixed(2)}..${bl.max.z.toFixed(2)}`);
  const s = bb(ud.strip); out.push(`strip: x ${s.min.x.toFixed(2)}..${s.max.x.toFixed(2)} z ${s.min.z.toFixed(2)}..${s.max.z.toFixed(2)}`);
  const lf = bb(ud.leaf); out.push(`leaf: x ${lf.min.x.toFixed(2)}..${lf.max.x.toFixed(2)} z ${lf.min.z.toFixed(2)}..${lf.max.z.toFixed(2)}`);
  return out;
}
