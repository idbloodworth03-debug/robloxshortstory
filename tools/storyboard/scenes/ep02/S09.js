// S09 (Part 2 story v2; B13 0:41.92-45.48): the time-lapse wide from the living room, locked off, 3:03 racing to
// 5:58. The propped phone's night look. A local three.js storyboard mockup (not AI output).
// Composition: high in the living room's back corner behind the couch's left end (near the ceiling, looking down the
// length of the room into the hall). Foreground (lower middle): the couch back, its left end under Brody's head.
// Upper left: Milo's bedroom door on the living room's front wall, just left of the hall mouth: the WHOLE door, PLAIN
// (no peephole: the rewatch plant for B18), its brass knob catching a little light. Upper middle: the hall mouth and,
// deep in the hall, Milo sitting on the floor against the coat-hook wall in the closet's glow, awake; the propped
// phone's beam (a cold shaft and motes) into the open closet, whose white louvred leaf glows at the hall's right; the
// shut front door at the end. The hall's ceiling fixture (off) hangs at the top.
// START (S09.png, B13 t 0.5, mid-walk): Brody up and walking out of the hall toward the couch's left end, seen over
//   the couch back from the waist up, facing us, mid-stride; he passes right of Milo's line so Milo stays clear.
// END (S09-end.png, B13 t 1.75 = the hard cut on 'asleep', held to the end): Brody asleep on his back on the couch,
//   head on the folded throw on the left arm, turned to us: the eyes-closed decal readable in the foreground. Milo
//   unchanged deep in the hall, awake; the beam still on the closet.
// LIGHT: propLook only: the propped phone's flashlight on the closet's back wall and the lit closet's bounce are the
//   one source (the hall glows, the living room is dark); a faint cold cheat fill from high behind the camera (no
//   visible source) so the door, the couch and Brody's face read. No lamp: the power is out.
//
// CHARACTER LOCKS (figures.js): Milo: brown skin, black curly hair, black hoodie, dark jeans, white sneakers. Brody
//   1.1/1.08/1.1: red-orange beanie, yellow nugget shirt, red shorts, white sneakers (sandals: false), orange wristband
//   on his RIGHT wrist; the printed grin awake, BRODY_ASLEEP (eyes-closed) decal asleep.
//
// MOTION PLAN (step 4; local seconds of B13; the camera LOCKED OFF all beat):
//   0.0-1.0   Brody gets up from the hall floor, walks out of the hall (right of Milo's line, around the propped
//             phone) to the couch's left end and flops onto it (no voice). The edit's clock and battery start racing.
//   1.0-1.7   the line; Brody lies still, eyes open (his printed grin), settling.
//   ~1.7      'asleep': a hard cut to the same frame with his eyes-closed decal (BRODY_ASLEEP), held to 3.56 (0.85 s
//             on Brody asleep after the line). Milo and the beam never change; motes drift.
// Review fixes: Milo's hair is matte (matteHair: the fringe no longer reads as white goggles), and a little cold glow
//   from the propped phone's screen lights his face (faceGlow 2.0), so his open eyes read. Not changed: the red hall
//   jacket still rises behind his head (a tangent): it hangs a unit beyond him on the same wall, so shifting him along
//   the hall barely moves it in frame; clearing it needs a re-blocked camera (a lower, longer-lens try put Brody over
//   Milo and cut the bedroom door).
// params (still mode): { tag: ''|'end', t, cam, look, fov, bpos [x, z], byaw, fill, fillPos, fillAt, bounce, beamK,
//   faceGlow, ap, exposure, report }
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { setupState, brodyAsleepPose, PEEPHOLE_BEDROOM, matteHair } from '../../lib/ep02v2-set.js';
import { setV2, propLook, propMotes, miloOnFloor, brodyWalk, lookAt, matteFace, shotBake, pixels, V } from '../../lib/ep02v2-s0813.js';

const CAM = V(-2.0, 7.0, 9.6), LOOK = V(-3.0, 0.5, -3.0), FOV = 80;
const FACE_GLOW = 2.0; // review nice-fix: the phone screen's glow on his face
const WALK = { pos: [-1.0, 0.6], yaw: -0.73 }; // B13 t 0.5: between the hall mouth and the couch, heading for its left end
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'time-lapse wide from the living room (locked off): the couch, the plain bedroom door, Milo deep in the hall' };

export default async function ({ W, H, params, renderer }) {
  const end = params.tag === 'end' || !!params.end;
  const t = params.t ?? (end ? 1.75 : 0.5);
  const s = setupState('S09', { beat: 'B13', t });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, 0.05, 100);
  camera.position.copy(params.cam ? V(...params.cam) : CAM); camera.lookAt(params.look ? V(...params.look) : LOOK); camera.updateMatrixWorld(true);

  const milo = miloOnFloor(scene);
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const pl = propLook(renderer, scene, { fill: params.fill ?? 1.3, fillPos: V(...(params.fillPos || [-2.5, 8.5, 8.0])), fillAt: V(...(params.fillAt || [-5.0, 3.0, -1.0])),
    bounce: params.bounce ?? 2.2, beamLen: 7.5, beamK: params.beamK ?? 0.05, beamR: 1.2 });
  lookAt(milo, pl.rig.phone.position, { maxPitch: 0.4 });
  if (end) brodyAsleepPose(brody, { couch: apt.userData.couch, faceTo: camera.position, face: 'asleep' });
  else { const p = params.bpos || WALK.pos; brodyWalk(brody, V(p[0], 0, p[1]), params.byaw ?? WALK.yaw, { phase: 1 }); }
  pl.finish();
  matteFace(milo); matteFace(brody); matteHair(milo); // review fix (hair highlights): his fringe stays black
  { // review nice-fix: a little cold glow on his face from the propped phone's screen, so his open eyes read
    const mh0 = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
    const fg = new THREE.PointLight(0x9fc4ff, params.faceGlow ?? FACE_GLOW, 2.4, 2); fg.position.copy(mh0).lerp(pl.rig.phone.position, 0.3).add(V(0, -0.3, 0)); scene.add(fg); }
  const motes = propMotes(scene, camera, pl.rig, { H });

  const bh = brody.userData.rig.head.getWorldPosition(V(0, 0, 0)), mh = milo.userData.rig.head.getWorldPosition(V(0, 0, 0));
  if (params.report) console.error('REPORT ' + JSON.stringify(pixels(camera, W, H, { brodyHead: bh, miloHead: mh, peepholeSpot: PEEPHOLE_BEDROOM, doorTL: V(-8.1, 7.25, -3.8), doorBR: V(-5.1, 0, -3.8), phone: pl.rig.phone.position, closet: V(3.6, 3.0, -8.6) })));
  return shotBake(renderer, scene, camera, W, H, { focus: end ? bh : V(-2.6, 3, -4), aperture: params.ap ?? 0.0003, exposure: params.exposure ?? 1.25, setState: (tt) => motes(tt) });
}
