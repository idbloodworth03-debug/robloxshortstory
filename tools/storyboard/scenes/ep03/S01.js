// S01 (Part 3; B01 0-0.5 s, the hook): Part 2's last shot continued (ep02/S12's composition, the same lens): close on
// Milo's bedroom door from Brody's side in the pitch dark, the new brass peephole high on the leaf, Brody's wristband
// hand on the knob. The latch clicks on frame 1 and the door swings in (0.05-0.5 s), away from his hand, onto black.
// A local three.js storyboard mockup (not AI output, not a final frame).
// START (S01.png, B01 t 0): the freeze pose from Part 2 (hand closed on the knob, wrist a quarter turned), door shut.
// END (S01-end.png, B01 t 0.5): the door swung in (MILO_OPEN), black beyond; his hand still up where the knob was,
//   open (the door left it). Nothing in the black reads: its shape is there in S02, not here (it stands deep in the
//   doorway's black; in the next shot it is stooped out over him, see the report's continuity note).
// LIGHT 'dark' only (no in-world source): the render fill far back behind the lens (Part 2's numbers), the faint cold
//   kick on his forearm and band, the band's own faint glow (Part 2's cheat), the brass catching a little light.
// CHEATS (as Part 2 S12, VIDEO_RULES B5): knob 1.8x, peephole 1.4x; the fridge note and the light switch hidden.
// CHARACTER: Brody (makeBrodyP3, sandals: Part 3's look), the orange wristband on his RIGHT wrist; seen from behind at
//   3/4, his face not in frame.
// ANIMATION (step 4; params.segment 'S01', 15 frames, B01 0-0.5; the still mode is unchanged): f0 = S01.png (the
//   latch). The wrist takes the latch's last few degrees (f0-f2), the door swings in (the state: miloDoorSwing 0.05-0.5,
//   EASE.out) and pulls the knob out of his hand: the hand follows it a hair (f2-f5), then the wrist eases back and the
//   arm drops (overshoot, settled by f12); a startle in the head (f2-f10) and his first step back (0.5, right foot then
//   left, planted soles, f4-f12, a lean back) so the last frame (f14) is S01-end.png. The cold kick on his forearm
//   follows the hand and fades 25 -> 14 as in the stills. Motion blur f1-f12. The monster is not in this frame (the
//   room behind the opening is black).
// params: { tag: '' | 'end', t, cam, look, fov, shift, fill, hemi, kick, exposure, report; animation: segment }
import * as THREE from 'three';
import { setupStateP3, makeApartmentP3, lightState, makeBrodyP3, V } from '../../lib/ep03-set.js';
import { brodyHandOnKnob, peepholeGleam } from '../../lib/ep02v2-set.js';
import { handPos } from '../../lib/helpers-g4.js';
import { softBrassEnv, litMetal } from '../../lib/ep02v2-s0107.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { P, v3, mkCam } from './s0110-stage.js';
import { G1, liveShot, subAt, bump, brodyFigure, footsteps, EASE, remap, lerp } from '../../lib/ep03-anim-g1.js';
import { settleTo } from '../../lib/anim-g4.js';

const CAM = [0.2, 3.6, 0.56], LOOK = [-5.6, 3.6, -3.8], FOV = 74, SHIFT = 0.17; // ep02/S12
const KNOB_S = 1.8, PEEP_S = 1.4, TURN = 0.42;
const STANCE = { bx: -1.4, bz: 2.0, yaw: -0.15 }, GRIP = V(-0.6, 0.1, 0.12), TWIST = -0.6, STEP_BACK = 0.5;
export const CAMERA = { pos: CAM, target: LOOK, fov: FOV, label: "close on Milo's door from Brody's side (Part 2 S12's lens): his wristband hand on the knob; the door swings in onto black" };

export default async function ({ W, H, params, renderer }) {
  if (params.segment === 'S01') return animate({ W, H, params, renderer });
  const end = params.tag === 'end';
  const t = params.t ?? (end ? 0.5 : 0);
  const s = setupStateP3('S01', { beat: 'B01', t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  const door = apt.userData.doors.milo;
  // the knob's spot with the door SHUT (his hand closed on it at t 0; it stays there when the door swings away)
  apt.userData.apply({ ...s, miloDoorOpen: 0 }); apt.updateMatrixWorld(true);
  door.knob.scale.setScalar(KNOB_S); door.peephole.scale.setScalar(PEEP_S);
  apt.updateMatrixWorld(true);
  const knob = door.knob.getWorldPosition(V(0, 0, 0));
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  if (apt.userData.switchP3) apt.userData.switchP3.group.visible = false; // REVIEW: the dead switch is out of this frame's business (S15)
  const camera = mkCam(W, H, P(params, 'cam', CAM), P(params, 'look', LOOK), P(params, 'fov', FOV), { shift: P(params, 'shift', SHIFT) });

  const brody = makeBrodyP3({ sandals: true }); scene.add(brody);
  brody.position.set(knob.x + STANCE.bx, 0, knob.z + STANCE.bz);
  const grip = knob.clone().add(GRIP);
  brodyHandOnKnob(brody, { knob, turn: TURN, yaw: STANCE.yaw, grip, twist: TWIST });
  const r = brody.userData.rig;
  r.head.rotation.set(0.1, -0.35, 0);
  // END (REVIEW): the door pulled away from his hand: the wrist eases back, the hand opens off the knob and starts down,
  // and he takes his first step back (STEP_BACK away from the door), so S02's backing-away Brody follows on
  if (end) { r.wrist.rotation.set(0, -TURN * 0.4, 0); r.armR.rotation.x += 0.22; brody.position.z += P(params, 'stepBack', STEP_BACK); }
  brody.updateMatrixWorld(true);
  // now the door swings in to this frame's angle (t 0: shut, the latch clicking; t 0.5: open on the black)
  apt.userData.apply(s); apt.updateMatrixWorld(true);
  // 'black beyond' (CHEAT, noted): his dark bedroom has no light at 5:59 and the render fill would show its far wall
  // and furniture; for this shot the room behind the opening reads as pure black (the shape inside is unseen).
  if (apt.userData.rooms && apt.userData.rooms.milo) apt.userData.rooms.milo.visible = false;

  const L = lightState(renderer, scene, apt, 'dark', { camera: { position: V(-4.0, 3.6, 8.5) }, at: V(-6.2, 4.4, -3.8), fill: P(params, 'fill', 1.0), hemi: P(params, 'hemi', 0.2) });
  r.armR.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0xff6a13) {
    o.material = o.material.clone(); o.material.emissive.setHex(0xff6a10); o.material.emissiveIntensity = 0.12; } });
  const handW = handPos(r.armR);
  const kick = new THREE.SpotLight(0x8aa8e8, P(params, 'kick', end ? 14 : 25), 0, 0.14, 1.0, 2);
  kick.position.copy(handW.clone().add(V(4.0, 3.0, 3.0))); kick.target.position.copy(handW); scene.add(kick, kick.target);
  L.finish();
  const brassEnv = softBrassEnv(renderer, { panel: 1.0 });
  litMetal(door.peephole, brassEnv, 2.6); litMetal(door.knob, brassEnv, 2.6); peepholeGleam(door.peephole, 0.6);
  if (params.report) console.error('REPORT ' + JSON.stringify({ t, doorOpen: +s.miloDoorOpen.toFixed(3), ...pixels(camera, W, H, { knob, hand: handW, peephole: door.peephole.getWorldPosition(V(0, 0, 0)), head: r.head.getWorldPosition(V(0, 0, 0)) }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: knob, aperture: 0.0005, exposure: P(params, 'exposure', 1.2) });
}

// ------------------------------------------------------------------------------------------------ step 4: animation
async function animate({ W, H, params, renderer }) {
  const s0 = setupStateP3('S01', { beat: 'B01', t: 0 });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s0); scene.add(apt);
  const door = apt.userData.doors.milo;
  apt.userData.apply({ ...s0, miloDoorOpen: 0 }); apt.updateMatrixWorld(true);
  door.knob.scale.setScalar(KNOB_S); door.peephole.scale.setScalar(PEEP_S);
  apt.updateMatrixWorld(true);
  const knob = door.knob.getWorldPosition(V(0, 0, 0));
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  if (apt.userData.switchP3) apt.userData.switchP3.group.visible = false;
  const camera = mkCam(W, H, CAM, LOOK, FOV, { shift: SHIFT });
  const brody = makeBrodyP3({ sandals: true }); scene.add(brody);
  brody.position.set(knob.x + STANCE.bx, 0, knob.z + STANCE.bz);
  const grip = knob.clone().add(GRIP);
  brodyHandOnKnob(brody, { knob, turn: TURN, yaw: STANCE.yaw, grip, twist: TWIST });
  const r = brody.userData.rig;
  r.head.rotation.set(0.1, -0.35, 0);
  brody.updateMatrixWorld(true);
  // the latch pose (S01.png), captured; the end pose (S01-end.png) is this + the wrist back, the arm down, 0.5 back
  const P0 = brody.position.clone(), arm0 = r.armR.rotation.clone(), body0 = r.body.rotation.clone(), head0 = r.head.rotation.clone();
  const legL0 = r.legL.rotation.clone(), legR0 = r.legR.rotation.clone();
  const fig = brodyFigure(brody);
  const sole0 = { L: V(0, -fig.LEG / brody.scale.y, 0).applyMatrix4(r.legL.matrixWorld), R: V(0, -fig.LEG / brody.scale.y, 0).applyMatrix4(r.legR.matrixWorld) };
  sole0.L.y = 0; sole0.R.y = 0;
  const BACK = STEP_BACK;
  const rootAt = (tt) => ({ x: P0.x, z: P0.z + BACK * settleTo(tt, 0.12, 0.4, { over: 0.06, settle: 0.12, ease: EASE.inOut }), yaw: brody.rotation.y });
  const steps = { R: [0.12, 0.27], L: [0.24, 0.4] };
  const footAtT = (k, tt) => { const [a, b] = steps[k]; const e = EASE.inOut(remap(tt, a, b)); const p = sole0[k].clone(); p.z += BACK * e; p.y = 0.28 * Math.sin(Math.PI * e); return p; };
  const pose = (tt) => {
    const R = rootAt(tt);
    brody.position.set(R.x, 0, R.z);
    r.body.rotation.copy(body0); r.body.position.set(0, 0, 0); r.head.rotation.copy(head0);
    r.legL.rotation.copy(legL0); r.legR.rotation.copy(legR0);
    // the wrist: the latch's last degrees (f0-f2), then it lets go and eases back to the end pose's -TURN*0.4
    const latch = 0.06 * EASE.out(remap(tt, 0, 0.07)) * (1 - EASE.inOut(remap(tt, 0.08, 0.2)));
    const rel = settleTo(tt, 0.1, 0.34, { over: 0.12, settle: 0.12, ease: EASE.out });
    r.wrist.rotation.set(0, -TURN - latch + TURN * 0.6 * rel, 0);
    // the arm: pulled a hair after the knob (f2-f5), then it drops 0.22 (overshoot, settle)
    const drop = settleTo(tt, 0.12, 0.36, { over: 0.15, settle: 0.12, ease: EASE.inOut });
    r.armR.rotation.set(arm0.x - 0.07 * bump(tt, 0.04, 0.22) + 0.22 * drop, arm0.y, arm0.z);
    // startle: the head jerks back and up a little (f2-f10); the body leans back with the step
    r.head.rotation.x -= 0.12 * bump(tt, 0.05, 0.36);
    r.body.rotation.x -= 0.06 * bump(tt, 0.1, 0.5);
    r.armL.rotation.set(0.05 - 0.08 * bump(tt, 0.12, 0.46), 0, -0.06 - 0.1 * bump(tt, 0.12, 0.46));
    brody.updateMatrixWorld(true);
    fig.plant({ L: footAtT('L', tt), R: footAtT('R', tt) });
  };
  const doorAt = (tt) => { const s = setupStateP3('S01', { beat: 'B01', t: tt }); apt.userData.apply(s); return s; };
  doorAt(0); apt.updateMatrixWorld(true);
  if (apt.userData.rooms && apt.userData.rooms.milo) apt.userData.rooms.milo.visible = false;
  pose(0);
  const L = lightState(renderer, scene, apt, 'dark', { camera: { position: V(-4.0, 3.6, 8.5) }, at: V(-6.2, 4.4, -3.8), fill: P(params, 'fill', 1.0), hemi: P(params, 'hemi', 0.2) });
  r.armR.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0xff6a13) {
    o.material = o.material.clone(); o.material.emissive.setHex(0xff6a10); o.material.emissiveIntensity = 0.12; } });
  const kick = new THREE.SpotLight(0x8aa8e8, 25, 0, 0.14, 1.0, 2);
  const kickAt = (tt) => { const h = handPos(r.armR); kick.position.copy(h.clone().add(V(4.0, 3.0, 3.0))); kick.target.position.copy(h); kick.target.updateMatrixWorld(true); kick.intensity = lerp(25, 14, EASE.inOut(remap(tt, 0.1, 0.4))); };
  kickAt(0); scene.add(kick, kick.target);
  L.finish();
  const brassEnv = softBrassEnv(renderer, { panel: 1.0 });
  litMetal(door.peephole, brassEnv, 2.6); litMetal(door.knob, brassEnv, 2.6); peepholeGleam(door.peephole, 0.6);
  return liveShot(renderer, scene, camera, W, H, {
    focus: knob, ap: 0.0005, exposure: P(params, 'exposure', 1.2),
    sub: subAt([[1, 12, 3]]),
    setState(tt) { doorAt(tt); pose(tt); kickAt(tt); },
  });
}
