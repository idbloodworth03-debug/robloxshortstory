// S11 (Part 2 story v2; B15 0:50.05 -> B18 until its late third knock at 1.85 s = 0:60.89, 10.84 s in one locked
// take): MEDIUM from behind the couch's left end in the pitch dark ('dark' ambient). A local three.js storyboard
// mockup (not AI output).
// Composition (REF-V2 DARK-WIDE's angle, moved back to the living room's back wall and a little wider): the lens stands
// behind the couch, high, over its back, looking toward the hallway. Brody asleep on the couch in the foreground, his
// head on the folded throw on the left arm and turned toward the lens (the eyes-closed decal just readable, face at
// ~(402, 917) of 1080x1920, above the caption band). Review fix: the lens is 0.8 higher, Brody lies 0.7 forward on the
// seat and rolled a hair toward us, so the backrest's top now clearly overlaps his near side (his sleeve and band
// arm pass behind it) instead of kissing his silhouette (the tangent). (A cushion strip between them can't show from
// any lens behind the couch: the seat within ~1.3 units of the backrest is hidden behind its top, and he is wider.) Beyond him the black
// hall mouth (fog takes the hall's depth to black; the open closet's louvered leaf a faint shape on its right; Milo on
// the hall floor deep inside, lost in the dark; the ceiling light's dome just out of the top of frame), and Milo's bedroom door a dim shape on its LEFT, a few steps from the
// couch (the door x ~51-396, the knob's brass at ~(343, 629)). Why this far back: when Brody sits up in B18 his head
// rises over the couch's middle; from here it lands right of the hall mouth's left jamb (head ~(817, 615); the jamb
// x ~514), so the bedroom door and the left part of the hall mouth stay clear for B18's red arrow (hall mouth -> door).
// Clear zone for B17's 'RULE 4: BROKEN' stamp (~610x250 px at rest): x ~300-910, y ~240-470 (the door's upper right,
// the wall, the hall mouth's top; no heads).
// FRAMES (stills; params.tag):
//   ''     S11.png      B15 t 0: Brody asleep, eyes shut; the bedroom door PLAIN (the state has no peephole before B18).
//   'b16'  S11-b16.png  B16 t 0.9: still asleep, eyes shut, he answers ('Couch, bro.') and his LEFT arm is lifted lazily.
//   'b18'  S11-b18.png  B18 t 1.35: sat up on the second knock (sit 0.75-1.35 s). Review fix: his hips stay on the seat
//                       cushion; he swings round about them to face the bedroom door (legs out over the seat's front
//                       edge), leaning a little toward it, his head lifted to it: we see his back at 3/4, the beanie
//                       pointed at the door (screen left). The new peephole on the door (from 0.2 s) catches a little
//                       light. (His decal swaps to awake on 0.75 s; it faces the door, away from the lens.)
//   'end'  S11-end.png  B18 t 1.80: the end of the slow push-in, just before the late third knock (the cut at 1.85 s);
//                       the same pose as b18.
// MOTION PLAN (step 4):
//   camera   LOCKED OFF with a very slow linear dolly-in toward LOOK over the whole 10.84 s (PUSH of the lens-to-target
//            distance), so the long dark hold stays alive. Never shaken.
//   B15      'Bro? Where you at?' (GUEST in Brody's voice, from the closet's back wall): Brody stirs, a small head roll
//            toward the lens and back (~0.08 rad) on 'at'.
//   B16      0.8 s silence, then 'Couch, bro.': eyes stay shut (the asleep decal), the left arm lifts lazily 0.3-0.9 s and
//            stays up through the line, sinks back over B17's first second.
//   B17      the stamp on 'voice' (the edit), then a still hold; only the push moves.
//   B18      knocks at 0.20 / 0.75 / 1.85 s on the bedroom door (the leaf jolts with each: state.knock). The peephole is
//            on the door from 0.20 s (the edit's red arrow draws from the hall mouth to the door on that knock). Brody
//            sits up 0.75-1.35 s (EASE.inOut), swinging round to face the door and turning his head to it from the
//            second knock (0.75 s); the decal swaps to awake on 0.75 s; cut on the third knock.
// LIGHT: the 'dark' ambient only (darkAmbient: a faint cold soft fill from above and behind the lens, held fixed at the
//   take's start position so the light does not change with the push; no lamp, no moon, no phone light). Review fix:
//   fill 2.6 (was 1.6), so the bedroom door sits at the dark section's common level (door mid-tone luma ~30). Fog 0.05 (near
//   black) swallows the hall's depth, so the hall mouth reads black and the bedroom door a dim shape. The propped
//   phone lies dead in the hall. The bedroom door's brass (knob, and the peephole from B18) catches a little light
//   (softBrassEnv + peepholeGleam 0.6, as S01/S12).
// CHARACTER LOCKS (figures.js): Brody 1.1/1.08/1.1, red-orange beanie, yellow shirt, red shorts, white sneakers
//   (sandals: false), the orange wristband on his RIGHT wrist (along the couch back); asleep = BRODY_ASLEEP decal.
//   Milo on the hall floor against the coat-hook wall, both hands over his mouth (B14 on), a dim shape.
// params (still mode): { tag, beat, t, cam, look, fov, push, u, fill, hemi, at, fog, exposure, lazy, sit, bz, swing, lean,
//   scoot, roll, faceTo, gleam, brass, ap, report }
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { setupState, brodyAsleepPose, proppedPhoneRig, miloHandsOverMouth, peepholeGleam, BEATS_V2, PEEPHOLE_BEDROOM, BEDROOM_KNOB } from '../../lib/ep02v2-set.js';
import { softBrassEnv, litMetal } from '../../lib/ep02v2-s0107.js';
import { setV2, darkLook, miloOnFloor, matteFace, lookAt, shotBake, pixels, V, clamp01 } from '../../lib/ep02v2-s0813.js';
import { EASE, lerp } from '../../lib/anim-g4.js';

const CAM = V(0.0, 9.3, 9.8), LOOK = V(-3.0, 0.3, -2.5), FOV = 68; // review fix: 0.8 higher, pitched down a hair (was y 8.5, look y 1.3)
const PUSH = 0.06;                          // the dolly over the whole take, as a fraction of the CAM-LOOK distance
const BZ = -0.7;                            // Brody a little forward on the seat, off the backrest (a cushion strip shows)
const ROLL = 0.1;                           // asleep: rolled a hair toward the lens (was the lib's -0.2, chest to the room): his
                                            // right arm drops, so the backrest clearly overlaps his near side (no tangent)
const SWING = 2.35;                         // B18: the sit-up swings him about his hips to face the bedroom door
const LEAN = -0.2;                          // B18: sat up, leaning a little forward toward the door (alert)
const SCOOT = 0;                            // (spare) a shuffle along the seat as he comes up
const DOOR_LOOK = BEDROOM_KNOB.clone().lerp(PEEPHOLE_BEDROOM, 0.5); // B18: his head on the knocking door
const TAGS = { '': ['B15', 0], b16: ['B16', 0.9], b18: ['B18', 1.35], end: ['B18', 1.8] };
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'medium from behind the couch in the dark: Brody asleep, the black hall mouth, the bedroom door a dim shape on its left (locked off, slow push-in)' };

function takeU(beat, t) { // 0..1 through S11's take (B15 start -> B18 1.85 s)
  const b15 = BEATS_V2.find((b) => b.id === 'B15'), b = BEATS_V2.find((x) => x.id === beat), b18 = BEATS_V2.find((x) => x.id === 'B18');
  return clamp01((b.t0 + t - b15.t0) / (b18.t0 + 1.85 - b15.t0));
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const [beat, t] = [params.beat || (TAGS[tag] || TAGS[''])[0], params.t ?? (TAGS[tag] || TAGS[''])[1]];
  const s = setupState('S11', { beat, t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const door = apt.userData.bedroomDoor;
  const cam0 = params.cam ? V(...params.cam) : CAM, look = params.look ? V(...params.look) : LOOK;
  const u = params.u ?? takeU(beat, t);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(cam0).lerp(look, (params.push ?? PUSH) * u); camera.lookAt(look); camera.updateMatrixWorld(true);

  // Milo deep in the hall: on the floor against the coat-hook wall, both hands over his mouth (from B14)
  const milo = miloOnFloor(scene);
  miloHandsOverMouth(milo, { k: 1 });
  // Brody on the couch
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const sit = params.sit ?? (s.brodySit || 0);
  const awake = s.brodyFace === 'awake' && sit > 0;
  const lazy = params.lazy ?? (beat === 'B16' ? clamp01((t - 0.3) / 0.6) : 0);
  brodyAsleepPose(brody, { couch: apt.userData.couch, faceTo: camera.position, lazyArm: lazy, sit, roll: params.roll ?? ROLL, face: awake ? 'awake' : 'asleep' });
  brody.position.z += params.bz ?? BZ; brody.updateMatrixWorld(true); // (review fix) a little off the backrest: a cushion strip shows between them
  if (sit > 0) { // B18 (review fix): he sits up on the seat (hips on the cushion), swinging round about his hips to
    // face the bedroom door (legs out over the seat's front edge), leaning a little toward it, head lifted to it: from
    // here we see his back at 3/4 and the beanie pointed at the door (the locked grin can't play alarm, so it's hidden)
    const sk = EASE.inOut(clamp01(sit));
    const r = brody.userData.rig;
    const lean = lerp(Math.PI / 2 - 0.3, params.lean ?? LEAN, sk); // from the asleep recline to a slight forward lean
    r.legL.rotation.x = -Math.PI / 2 + lean; r.legR.rotation.x = -Math.PI / 2 + lean;
    r.body.rotation.x = -lean; r.body.position.set(0, 2 - 2 * Math.cos(lean), 2 * Math.sin(lean)); // (sitOnFloor's hip pivot)
    brody.updateMatrixWorld(true);
    const hip = r.legL.getWorldPosition(V(0, 0, 0)).add(r.legR.getWorldPosition(V(0, 0, 0))).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (params.swing ?? SWING) * sk);
    brody.position.sub(hip).applyQuaternion(q).add(hip); brody.quaternion.premultiply(q);
    brody.position.x += (params.scoot ?? SCOOT) * sk; // he shuffles a little toward the door end as he comes up
    brody.updateMatrixWorld(true);
    r.armL.rotation.set(-0.3, 0, -0.12); r.armR.rotation.set(-0.3, 0, 0.12); // hands down on the seat beside him
    lookAt(brody, params.faceTo ? V(...params.faceTo) : DOOR_LOOK, { maxYaw: 1.1, maxPitch: 0.3, minPitch: -0.3 });
  }
  matteFace(brody); matteFace(milo);
  // the dead propped phone in the hall
  proppedPhoneRig(scene, { cone: false }).setOn(0);

  const dl = darkLook(renderer, scene, { camera: { position: cam0 }, at: params.at ? V(...params.at) : V(-2.0, 3.5, -3.0), fill: params.fill ?? 2.6, hemi: params.hemi ?? 0.24, fog: params.fog ?? 0.05 });
  dl.finish();
  const brassEnv = softBrassEnv(renderer, { panel: 1.0 });
  litMetal(door.peephole, brassEnv, params.brass ?? 2.6);
  litMetal(door.knob, brassEnv, params.brass ?? 2.6);
  peepholeGleam(door.peephole, params.gleam ?? 0.6);

  const bh = brody.userData.rig.head.getWorldPosition(V(0, 0, 0));
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, u: +u.toFixed(3), sit, awake, cam: camera.position.toArray().map((v) => +v.toFixed(2)), px: pixels(camera, W, H, {
    brodyHead: bh, miloHead: milo.userData.rig.head.getWorldPosition(V(0, 0, 0)), peephole: PEEPHOLE_BEDROOM, knob: BEDROOM_KNOB,
    doorTL: V(-8.1, 7.25, -3.8), doorBR: V(-5.1, 0, -3.8), mouthL: V(-3.6, 7.0, -4), mouthR: V(3.6, 7.0, -4),
  }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: bh, aperture: params.ap ?? 0.0003, exposure: params.exposure ?? 1.3 });
}
