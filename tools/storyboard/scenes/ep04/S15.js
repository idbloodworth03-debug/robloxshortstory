// S15 (Part 4 "Never Dark", B17 'One step past the light. Brody is gone.' 1:12.00, and B18, the freeze under the end card
// 1:16.02): low on the sidewalk outside the laundromat, looking back along the light's edge: the glass door at frame left
// (still swinging outward on frame 1, slowing, settling shut), the white light pooled flat on the concrete up to the clean
// edge, the black street in front of the lens. Exactly on the line, one green slide (Brody's left one: makeSandal, the same
// green and the same sole as the one on his foot) fallen on its side across the line, half in the light: its sole edge and
// the foot of its strap's arch on the concrete, its footbed and strap turned to the lens, the toe in the black. Nobody in frame; nothing in the dark, ever (the
// thing is never on screen in S08-S15). A local three.js storyboard mockup (not AI output, not a final frame). Light:
// 'street-night' at the sidewalk = the laundromat's shadowless rig seen from outside (lib/ep04-set.js laundromatLight:
// the strip lit flat to the clean edge at z 5.4, black past it).
// FRAMES (params.tag):
//   ''     S15.png      B17 t 0.05 (frame 1, the scare peak): the door swung out (0.35 rad), slowing; the slide on the line.
//   'end'  S15-end.png  B18 t 0 (the freeze, S15's last frame): the door shut; the same slide. The end card covers
//                       x 85-915, y 715-1275 and the red marker circle goes round the slide, so the slide sits ABOVE the
//                       card (y 430-690): nothing that matters is inside the card's box.
// CAMERA below. params: cam / look / fov overrides, t, report; the slide: slideAt [x, z], slideYaw, slideTilt.
// ANIMATION (Part 4 step 4, segment S15): see 'step 4: the motion' at the bottom of this file. Without params.segment
// this module renders the approved stills unchanged (pixel-identical).
import * as THREE from 'three';
import { LAUND } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, loneSlide, pixels, layoutL, screenBox, V } from '../../lib/ep04-shots-laund.js';
import { segOfG5, animBakeL, driveDryer, subsOf, doorSettleS15, DOOR_S15 } from '../../lib/ep04-anim-g5.js';

export const CAMERA = { pos: [-3.5, 2.2, 12.5], target: [-1.16, -0.73, 7.82], fov: 74, label: 'S15' };
export const TAGS = { '': { beat: 'B17', t: 0.05 }, end: { beat: 'B18', t: 0.0 } };
// where the slide lies: on the edge line (z 5.4), a little right of the door's centre, its length turned ~40 degrees off
// the line; fallen on its side (resting on its sole's edge and the foot of the strap's arch: both touch the concrete),
// the footbed and the strap turned to the lens. The heel and the footbed are in the light; the toe and the far side of
// the strap reach over the line into the black (the edge cuts across it: half in the light).
// (review fix: z 4.85 -> 5.3, its middle now on the line at z 5.41: the footbed half lit, the strap half in the black)
export const SLIDE_S15 = { x: 0.75, z: 5.3, yaw: Math.PI / 2 - 0.7, tilt: 1.19 };

// lay the lone slide on its side: rotate the sandal about its own long axis by `tilt`, then drop it so its lowest point
// touches the ground (geometry contact: a hair into the concrete, never a gap)
function laySlide(slide, { x, z, yaw, tilt, y = 0, sink = 0.004 }) {
  const sd = slide.userData.sandal;
  slide.position.set(x, 0, z); slide.rotation.set(0, yaw, 0); sd.rotation.set(0, 0, tilt); sd.position.set(0, 0, 0);
  slide.updateMatrixWorld(true);
  const b = new THREE.Box3(); slide.traverse((o) => { if (o.isMesh && o.visible) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  slide.position.y = y - b.min.y - sink; slide.updateMatrixWorld(true);
  return slide;
}
// the lowest point of each of the sandal's parts (sole, footbed, strap): which ones touch the concrete
function partMins(slide) {
  const sd = slide.userData.sandal, out = [];
  for (const o of sd.children) { if (!o.isMesh) continue; o.geometry.computeBoundingBox(); out.push(+o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).min.y.toFixed(3)); }
  return out;
}

// The step-3 still (render.js; also the base every animated frame is built from: `hook` gets the built scene right
// after lt.finish(), before the report and the bake).
async function stillS15({ W, H, params, renderer }, hook = null) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S15: unknown tag ' + tag);
  const t = P(params, 't', T.t);
  const { s, scene, L4, lt } = laundBase(renderer, 'S15', T.beat, t);
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { place: s.place, light: s.light, door: +(s.laundromatDoorOpen || 0).toFixed(3), slide: s.slide, aptWindow: s.aptWindow, clock: s.clock } };
  // the set's own stand-in slide (a block) is replaced by Brody's real one (makeSandal, the green, his sole)
  if (L4.userData.slide) L4.userData.slide.visible = false;
  const slide = loneSlide(); scene.add(slide);
  const at = P(params, 'slideAt', [SLIDE_S15.x, SLIDE_S15.z]);
  laySlide(slide, { x: at[0], z: at[1], yaw: P(params, 'slideYaw', SLIDE_S15.yaw), tilt: P(params, 'slideTilt', SLIDE_S15.tilt) });
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', CAMERA.fov), W / H, 0.05, 200); c.position.copy(v3(P(params, 'cam', CAMERA.pos))); c.lookAt(v3(P(params, 'look', CAMERA.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  if (hook) return hook({ scene, camera, L4, lt, s, slide });
  const door = L4.userData.door; door.hinge.updateMatrixWorld(true);
  const pts = { slide: new THREE.Box3().setFromObject(slide).getCenter(V()), doorFree: door.hinge.localToWorld(V(LAUND.door.leafW, 3.6, 0)), doorHinge: V(LAUND.door.hingeX, 3.6, 0.3),
    doorBot: V(0, 0, 0.3), edgeL: V(-6, 0, LAUND.sidewalk.edge), edgeR: V(6, 0, LAUND.sidewalk.edge), winL: V(LAUND.window.x0, 3, 0), winR: V(LAUND.window.x1, 3, 0) };
  if (params.report) {
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, ['slide'], { endCard: true });
    rep.slideBox = screenBox(camera, [slide], W, H); rep.slideParts = partMins(slide); rep.slideWorld = r2(pts.slide);
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.slide, ap: P(params, 'ap', 0.0005), vig: P(params, 'vig', 0.3) });
}

// ================================================================================================ step 4: the motion
// (segment S15; render_timeline.py passes params.segment. Without it this module renders the stills above.)
// S15 (121 f, B17 from the black at 72.000; its LAST frame, local f120, is the B18 freeze image): the camera is LOCKED
// OFF (VIDEO_RULES C1: the final shot becomes the freeze). Frame 1 (f0) is the scare peak: the hard cut from the black
// onto the glass door at frame left still swung OUT (0.35 rad) and swinging back. Nothing else moves, ever: nobody, the
// slide never moves, the street stays black. The door (lib/ep04-anim-g5.js doorSettleS15 = p4State's B17 'settle',
// 0.35 e^(-1.2t) cos^2(2.2t)): it swings back and touches shut at 0.714 s (f21), rebounds 0.063 rad (f43) and touches
// shut at 2.142 s (f64), rebounds 0.011 rad (f86) and touches shut at 3.570 s (f107), where the latch holds it at
// exactly 0 to the end: shut on S15-end (f120). Its bell stays still (B17 has no bell swing). The running dryer turns,
// tiny, through the glass from EPISODE time (driveDryer; its sound is the edit's call: none after the black). Two
// motion-blur sub-frames while the door is moving fastest (f0-f24).
export const S15A = { subs: [[0, 24, 2]], doorLatchF: Math.ceil(DOOR_S15.latch * 30) };
function playS15(seg, { L4 }) {
  const door = L4.userData.door;
  const setState = (t) => {
    driveDryer(L4, seg.ep(t));
    door.setOpen(doorSettleS15(t));
    L4.updateMatrixWorld(true);
  };
  return { setState, subs: subsOf(S15A.subs, 1) };
}

export default async function (args) {
  const seg = segOfG5(args.params, 'S15');
  if (!seg.anim) return stillS15(args);
  const { W, H, renderer, params } = args;
  // the base: the approved S15 still's build (tag '': B17 state; the door and the dryer are then driven per frame)
  return stillS15({ ...args, params: { ...params, tag: '' } }, (b) => {
    const { setState, subs } = playS15(seg, b);
    const focus = new THREE.Box3().setFromObject(b.slide).getCenter(V());
    const job = animBakeL(renderer, b.scene, b.camera, W, H, { focus, ap: P(params, 'ap', 0.0005), vig: P(params, 'vig', 0.3), setState, subs });
    if (params.report) {
      const up = job.update;
      job.update = (t, info) => { up(t, info); const f = Math.round(t * 30); console.error('REPORT ' + JSON.stringify({ seg: seg.id, f, door: +doorSettleS15(t).toFixed(5),
        slideBox: screenBox(b.camera, [b.slide], W, H), doorBox: screenBox(b.camera, [L4door(b)], W, H), dryerBox: screenBox(b.camera, [b.L4.userData.running.group], W, H) })); };
    }
    job.g5 = { seg, setState, ...b };
    return job;
  });
}
const L4door = (b) => b.L4.userData.door.hinge;
