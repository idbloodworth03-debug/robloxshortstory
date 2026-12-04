// S05 (Part 2 story v2; B05 0:11.77-0:14.83 static + B06 0:14.83-0:19.62 the pan; one take of 7.85 s): EYE LEVEL DOWN
// THE ENTRY HALL. A local three.js storyboard mockup (not AI output).
// Composition: the camera stands in the hall on its LEFT side (by the coat-hook wall), a step short of the closet, at
// about a toy figure's eye height, looking down the hall (-z) to the front door. Screen direction as S02: the hall runs
// away from the lens to the front door; the closet is on the hall's RIGHT wall, its louvered leaf standing open into
// the hall toward the front door.
// START (S05.png, B05, static): the front door big in the left two-thirds, shut: its two panels, the brass knob, deadbolt
//   and mail slot, its own peephole; the gap under it BLACK (the building hallway's light died in Part 1: doorStrip
//   off) at y ~1370 of 1920. The right third is the open closet leaf (white louvers, its edge catching the beam's cold
//   spill): both doors are in this frame. The rule 2 strip slides in over the door's upper half.
//   (Milo's white sock just enters the bottom-right corner, outside the safe zone: he kneels at the closet, just off
//   the right edge; Brody is out of frame further right.)
// ARROW (S05-arrow.png, t 4.73 = 'switched doors', episode 0:16.5, mid-pan): the front door's knob side at the left,
//   the open leaf in the middle; the red circle lands on the front door, the arrow arcs through the air over the hall
//   to the closet leaf, the second circle lands on it. Plan the arrow on this frame (or on the start frame, which also
//   holds both doors). The end frame cannot hold the front door: it is behind the lens's left edge by then.
//   Review fix: Milo kneels a half step toward Brody in this shot (MILO_DZ 0.45 via boysAtCloset's miloDz; his phone
//   hand moves with him), because at CLOSET_SPOTS his left arm passed through the open leaf and cut a jagged, stepped
//   notch into the slats; now his left shoulder is a clean dark block at the right edge, given B6's cold rim (#8aa8e8,
//   20: a narrow, shadow-casting spot from above on the shoulder only, so no pool lands on the slats). The leaf's upper
//   half (y ~350-800), where the arrow's second circle lands, is clean slats. His hair is matte (matteHair).
// END (S05-end.png, B06, after the pan): the open closet glowing with Milo's beam, nearly square on: the white trims, the
//   back wall lit around the peephole between the charcoal parka and the orange puffer, the shelf above; Milo kneels in
//   front of it seen from behind (black hair, charcoal hoodie, his phone up and lit), Brody's mustard shoulder in the
//   bottom-right corner. 'It only moves in the dark.' lands here.
// LIGHT: ONE key, Milo's phone flashlight inside the closet (its pool on the back-wall peephole, hot core), the closet's
//   cold bounce back into the hall, Part 1's faint cold night fill from the living room and a faint cold kick from the
//   hall-mouth side so the front door's panels read. Ceiling lights OFF, the front-door strip OFF, fog 0.012.
//
// CHARACTER LOCKS (SERIES_BIBLE): BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
//   MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair
//   with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain
//   charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. (Both seen from behind.)
//
// MOTION PLAN (for step 4; local seconds; episode 11.767 + t; edit/timeline.json segment S05, 236 frames = 7.867 s):
//   0.00-3.30  B05 (beat_t0 -0.003): locked off on the shut front door; the strip slides in (edit, f0), the red circle
//              on 'let it in' (edit, f59), the strip slides off 3.067-3.30 (edit, f92). Nothing moves; the beam's spill
//              (the flashlight, its spill, the closet's bounce and inner fill) flickers +-1.5% (hand tremor, ~7 Hz).
//   3.30-7.40  the pan right (pan-start f99 .. pan-lands f222), ~54 deg of yaw while the camera drifts 0.8 down the
//              hall and rises 1.0, fov 66 -> 60. TIMELINE FIX: the plan's EASE.inOut is at 60% of the pan when
//              'doors.' ends (5.50, the front door already out of frame); the curve is now S05_PAN (lib
//              ep02v2-anim-g2.js), a C1 Hermite: k 0.147 at 'switched' (4.623, f139, circle on the front door), k 0.170
//              at 4.733 (f142 = S05-arrow, unchanged), k 0.247 at 'doors.' (5.063, f152, the arrow lands on the leaf),
//              k 0.37 at 5.50 (f165: the front door's knob side still ~200 px in frame), k 0.53 at 'It' (5.92), then
//              the rest through 'It only moves in the dark.' (peak ~24 deg/s at ~6.2 s), landing at 7.40 (f222,
//              S05-end) with zero speed. The focus eases from the front door to the closet over k 0.30-0.75.
//              Motion blur: 1-4 sub-frames by yaw speed (1 under 1.5 deg/s, 4 over 16 deg/s).
//   7.40-7.87  hold on the closet (f222-f235); the beam's flicker goes on.
//   (storyboard/anim/S05-track.json: per-frame pixel positions of the front door's knob and the leaf, for the
//   edit's tracked circles and arrow.)
// params (still mode): { tag: ''|'arrow'|'end', pan (0..1), t, cam/cam1/look0/look1/fov overrides, fill, rim, door,
//   inner, bounce, spill, flash, miloDz, rim2/rimA/rimAim/rimOff/rimT (Milo's cold rim), exp, hide (debug), report }
import * as THREE from 'three';
import { report, handPos } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';
import { segOf, s05PanK, s05Camera, hermiteSlope, S05_PAN, tremor, subFrames, EASE, remap, lerp } from '../../lib/ep02v2-anim-g2.js';
import { nightFill } from '../../lib/ep02-open.js';
import { v2State, PEEPHOLE_CLOSET, FRONT_DOOR, matteHair } from '../../lib/ep02v2-set.js';
import { nightSetV2, softBrassEnv, litMetal, boysAtCloset } from '../../lib/ep02v2-s0107.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DUR = 7.85;                           // the take (the timeline cuts it at 7.867); the pan spans 3.30-7.40 (S05_PAN)
const CAM = V(-3.1, 5.0, -6.8);            // START: down the hall on its LEFT side (the coat-hook wall), a toy figure's eye height
const CAM1 = V(-3.2, 6.0, -7.6);            // END: drifted 0.8 further down the wall, across from the closet, raised 1.0 (to see over Milo)
const LOOK0 = V(0.9, 2.45, -13.84);          // the front door (its bottom gap at y ~0.74, inside the safe zone)
const LOOK1 = V(3.6, 4.2, -8.4);            // the open closet, nearly square on, over Milo's head
const FOV = 66, FOV1 = 60;                  // a hair tighter by the end of the pan
const MILO_DZ = 0.45;                       // review fix: Milo a half step toward Brody, so his left arm clears the open leaf
const RIM = 20;                             // review fix: Milo's cold rim (#8aa8e8, B6's 10-22)
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK0.x, LOOK0.y, LOOK0.z], fov: FOV, label: 'Eye level down the hall: the shut front door (B05), then a slow pan right to the open closet glowing with the beam (B06)' };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const { anim } = segOf(params);                // animation (render_timeline.py) vs still mode (render.js tags)
  const t = params.t ?? (tag === 'end' ? DUR : tag === 'arrow' ? 4.73 : 0); // 'arrow' = 'switched doors' (episode 16.5)
  const beat = t < 3.06 ? 'B05' : 'B06';
  const st = v2State(beat, beat === 'B05' ? t : t - 3.06);
  const scene = new THREE.Scene();
  const { apt, env } = nightSetV2(renderer, scene, st, { fog: 0.012, hemi: 0.22, env: 0.2 });
  const ud = apt.userData;
  if (ud.voidBox) ud.voidBox.visible = false;
  ud.contents.visible = true;
  ud.apply(st);

  // ---------------------------------------------------------------- the boys at the closet, the beam on the peephole
  const boys = boysAtCloset(scene, { miloHead: [-0.1, 0, 0], brodyHead: [0, 0.25, 0], flash: params.flash ?? 1, spill: params.spill ?? 0.42, angle: 0.2, miloDz: params.miloDz ?? MILO_DZ });
  for (const n of params.hide || []) boys[n].visible = false; // debug: hide 'milo' / 'brody' / 'phone'
  // the beam's light off the closet's white back wall and side walls: a soft cold fill on the coats' fronts
  const inner = new THREE.RectAreaLight(0xe6ecff, params.inner ?? 0.75, 2.8, 4.5); inner.position.set(3.9, 4.6, -8.6); inner.lookAt(6.0, 4.4, -8.6); scene.add(inner);
  // the closet's cold bounce back into the hall (its lit white walls)
  const bounce = new THREE.RectAreaLight(0xdfe6ff, params.bounce ?? 2.2, 2.6, 5.0); bounce.position.set(3.75, 3.8, -8.6); bounce.lookAt(-3.0, 2.6, -7.2); scene.add(bounce);
  nightFill(scene, { fillPos: V(-2.0, 7.0, 3.5), fillAt: V(0.0, 3.5, -12.0), fill: params.fill ?? 1.6, rimPos: V(-3.2, 8.8, -12.6), rimAt: V(0.0, 3.5, -10.0), rim: params.rim ?? 3.5 });
  // the front door's panels and knob catch a faint cold kick (it has to read in the dark, B05)
  const doorKick = new THREE.SpotLight(0x8aa0d0, params.door ?? 7, 20, 0.32, 0.95, 1.4);
  doorKick.position.set(-1.8, 7.5, -2.5); doorKick.target.position.set(0.0, 3.6, -13.8); scene.add(doorKick, doorKick.target);
  // review fix (S05-arrow): B6's cold rim on Milo's left shoulder (the beam's spill off the closet's white walls), so his
  // silhouette against the leaf reads as a person's shoulder, not a notch in the slats: a narrow, shadow-casting spot
  // from above on the shoulder only (his body shadows the leaf behind him, so no pool lands on the slats)
  matteHair(boys.milo);
  { const mh = boys.miloHeadPos, ms = boys.milo.userData.rig.armL.getWorldPosition(V(0, 0, 0));
    const aim = mh.clone().lerp(ms, params.rimAim ?? 0.85);
    const rim = new THREE.SpotLight(0x8aa8e8, params.rim2 ?? RIM, 0, params.rimA ?? 0.14, 0.8, 0);
    rim.position.copy(aim).add(params.rimOff ? V(...params.rimOff) : V(0.6, 2.6, 0.4)); rim.target.position.copy(aim); scene.add(rim, rim.target);
    rim.castShadow = true; rim.shadow.mapSize.set(1024, 1024); rim.shadow.bias = -0.0006; // he shadows the leaf behind him: the rim stays on him
    if (params.rimT) rim.target.position.add(V(...params.rimT)); }
  litMetal(scene, env, 2.5);
  litMetal(ud.closetPeephole, softBrassEnv(renderer, { dir: [-1, -0.2, 0.05], panel: 1.6, room: 0x10141c }), 1.4);

  // ---------------------------------------------------------------- camera: a pan (yaw only) about a fixed point
  // (s05Camera = this module's original pan maths; the progress k follows S05_PAN, see the MOTION PLAN)
  const camO = { cam: params.cam ? V(...params.cam) : CAM, cam1: params.cam1 ? V(...params.cam1) : CAM1, look0: params.look0 ? V(...params.look0) : LOOK0, look1: params.look1 ? V(...params.look1) : LOOK1, fov: params.fov };
  const panK = (tt) => params.pan ?? s05PanK(tt);
  const k = panK(t);
  const camera = s05Camera(k, new THREE.PerspectiveCamera(FOV, W / H, 0.1, 120), camO);
  const FD = FRONT_DOOR.clone();
  const leafBox = new THREE.Box3().setFromObject(ud.leaf);
  report(params, camera, W, H, { frontKnob: ud.door.userData.knob.getWorldPosition(V(0, 0, 0)), leafMin: leafBox.min, leafMax: leafBox.max, frontDoor: V(FD.x, 4.0, FD.z), frontDoorL: V(FD.x - 1.9, 4.0, FD.z), frontDoorR: V(FD.x + 1.9, 4.0, FD.z), doorGap: V(FD.x, 0.02, FD.z), doorTop: V(FD.x, 7.8, FD.z),
    leafFree: V(0.53, 4.0, -10.78), closetHinge: V(3.6, 4.0, -10.1), closetKnob: V(3.6, 4.0, -7.1), closetTop: V(3.6, 7.8, -8.6), peephole: PEEPHOLE_CLOSET, miloHead: boys.miloHeadPos, brodyHead: boys.brodyHeadPos, led: boys.led,
    brodyShL: boys.brody.userData.rig.armL.getWorldPosition(V(0, 0, 0)), brodyHandL: handPos(boys.brody.userData.rig.armL), brodyTorso: boys.brody.userData.rig.body.getWorldPosition(V(0, 0, 0)), miloShL: boys.milo.userData.rig.armL.getWorldPosition(V(0, 0, 0)), miloHandL: handPos(boys.milo.userData.rig.armL), miloFootL: handPos(boys.milo.userData.rig.legL), miloFootR: handPos(boys.milo.userData.rig.legR), miloHipL: boys.milo.userData.rig.legL.getWorldPosition(V(0, 0, 0)) });
  const CLOSET_FOCUS = V(3.6, 4, -8.6);
  const focusAt = (kk) => anim ? lerp(camera.position.distanceTo(FD), camera.position.distanceTo(CLOSET_FOCUS), EASE.smooth(remap(kk, 0.3, 0.75)))
    : camera.position.distanceTo(kk < 0.5 ? FD : CLOSET_FOCUS);
  const live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: focusAt(k), aperture: 0.0004, maxblur: 0.004 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.86 } });
  // the beam's life (animation only): Milo's hand tremor flickers everything the flashlight lights by +-1.5%
  const beamLights = [boys.fl && boys.fl.spot, boys.fl && boys.fl.spill, boys.hot, inner, bounce].filter(Boolean).map((l) => [l, l.intensity]);
  const setState = (tt) => {
    const kk = panK(tt);
    s05Camera(kk, camera, camO);
    const f = anim ? 1 + 0.015 * tremor(tt, 3, 7) : 1;
    for (const [l, i0] of beamLights) l.intensity = i0 * f;
    if (live.bokehPass) live.bokehPass.uniforms.focus.value = focusAt(kk);
  };
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.58 }, exposure: params.exp ?? 1.25,
    update(tu) {
      if (!anim) { live.frame(t, setState, 1); return; }
      const yawSpeed = params.pan != null ? 0 : hermiteSlope(S05_PAN, tu) * 53.7; // deg/s
      live.frame(tu, setState, subFrames(yawSpeed, [1.5, 8, 16]));
    },
  };
}
