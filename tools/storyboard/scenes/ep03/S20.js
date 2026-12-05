// S20 (Part 3, B18 1:07.00, until the cut on 'Don't' to S19): Milo behind the old flashlight. A local three.js
// storyboard mockup (not AI output, not a final frame).
// "Brody. Don't turn around." Milo holds the beam rock steady on Brody (and on it, behind Brody in his doorway). We look
// back down the beam at him: the beam comes toward the lens with a soft warm flare off the old bulb; Milo's face is just
// behind it, left of centre, the flashlight held out in his left hand at his chest (screen right). He says it out loud
// (no lip-sync: his mouth decal never moves).
// The bulb is S19's BULB, (-5.4, 4.6, 5.45) (REVIEW RESTAGE: lowered to his chest so Brody's head shadow sits just under
// its fingertips on the wall in S19), so the beam is the same beam. He holds it out one-handed at chest height, straight
// arm; he is slid along the floor until the arm reaches, which puts his feet at (-8.47, 0, 6.21) (rep.world.mp), the
// library's MILO_BEAM_SPOT: clear of the kitchen counter's end, the upper cabinets and the floor lamp (rep.overlaps []),
// his right arm tucked in front of him so it stays clear of the lamp.
// The monster and Brody are behind the lens (it stays lit by this beam: frozen).
// FRAMES: ''  S20.png  B18 t 0.30 (on 'Brody.'; the cut to S19 is on 'Don't'). One frame: the shot does not move.
// ANIMATION (step 4, segment S20 of edit/timeline.json: story v3 f2318-f2352 (v2 f2010-f2044, the same clip), 35 frames; lib/ep03-anim-g6.js miloAt):
//   camera locked off; the flashlight and its beam never move (rock steady: the left arm is re-aimed at the same grip
//   every frame); no lip-sync (the mouth decal never changes). Speech is carried by ONE head gesture on 'Brody.' (onset
//   local 0.22 s = f6.6, the apex on f7): f0-f4 the head lifted a hair and back (the inhale), f4-f7 a small nod down and
//   forward onto the word, held f7-f10 (S20.png at f9 IS that apex pose, exactly), then it relaxes ~35% by f34. Fear
//   breathing under it (shoulders and head rise 0.02 on a 1.3 s cycle, zero at f9). Sub-frames: 1 (slow moves only).
// CAMERA: locked off, about 5 out along the beam from the bulb, 12 degrees off its axis (see CAMERA).
// LIGHT: 'flashlight' (the warm old bulb, ~2400 K) from the bulb toward Brody, night window, a faint warm bounce on Milo's
// face and a little floor spill up his raised arm (both cut off just past him, so no pool on the wall behind); the flare
// is drawn in the overlay pass at the bulb's screen position (soft halo, a faint horizontal streak, a faint ghost).
import * as THREE from 'three';
import { makeApartmentP3, setupStateP3, lightState, V, makeFlashlightP3, MILO_BEAM_SPOT } from '../../lib/ep03-set.js';
import { makeMilo, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { mkCam, P, v3, layoutFlags, fallenChair, faceDir, seen, under } from './S11-S20-lib.js';
import { animBake } from '../../lib/ep03-anim-g4.js';
import { segOf, miloAt } from '../../lib/ep03-anim-g6.js';

export const BULB_S19 = [-5.4, 4.6, 5.45];           // S19's BULB (the same beam)
export const BEAM_AT = [5.7, 5.9, 8.4];              // toward Brody's head (BRODY_SPOT in S19), the beam's centre line
export const CAMERA = { pos: [-0.7, 5.1, 5.6], target: [-8.5, 4.6, 6.3], fov: 42, label: 'S20' };

function aimArm(fig, arm, at, len = 1.75) {
  const sh = arm.getWorldPosition(V(0, 0, 0));
  const d = at.clone().sub(sh).normalize().applyQuaternion(fig.userData.rig.body.getWorldQuaternion(new THREE.Quaternion()).invert());
  arm.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); fig.updateMatrixWorld(true);
  return { hand: arm.localToWorld(V(0, -len, 0)), miss: +(sh.distanceTo(at) - len).toFixed(2) };
}

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  if (tag !== '') throw new Error('S20: unknown tag ' + tag);
  const rep = { tag, beat: 'B18', t: 0.3 };
  const scene = new THREE.Scene();
  const s = setupStateP3('S20', { beat: 'B18', t: 0.3 });
  const apt = makeApartmentP3(s); scene.add(apt);
  apt.userData.apply(s); fallenChair(apt);
  const bulb = v3(P(params, 'bulb', BULB_S19)), at = v3(P(params, 'beamAt', BEAM_AT));
  const axis = at.clone().sub(bulb).normalize();
  // the flashlight: its bulb (local z 0.93) on the solved spot, pointing down the beam
  const fl = makeFlashlightP3(); scene.add(fl);
  fl.userData.setOn(1); fl.userData.setSlot(true); fl.userData.setBatteryDoor(false);
  fl.quaternion.setFromUnitVectors(V(0, 0, 1), axis);
  fl.position.copy(bulb.clone().addScaledVector(axis, -0.93)); fl.updateMatrixWorld(true);
  // Milo behind it, facing down the beam. He is a kid with wide-set shoulders and straight arms: two hands can't meet up
  // at the S19 bulb height (5.8, above his eyes), so he holds it up in his left hand (an underhand grip on the barrel's
  // middle, his arm raised forward), the flashlight up beside his head on his left (screen right); his right arm down and
  // a little forward, fist by his hip. He is slid along the floor (the bulb stays put) until the straight arm reaches.
  const milo = makeMilo(); scene.add(milo); const mr = milo.userData.rig;
  const yaw = Math.atan2(axis.x, axis.z) + P(params, 'dyaw', 0);
  const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), right = V(-Math.cos(yaw), 0, Math.sin(yaw)); // his right = rig local -x
  milo.position.set(0, 0, 0); milo.rotation.set(0, yaw, 0); milo.updateMatrixWorld(true);
  const gL = fl.localToWorld(V(0, -P(params, 'gripDown', 0.24), P(params, 'gripZ', -0.15)));
  const shL0 = mr.armL.getWorldPosition(V(0, 0, 0));
  const dy = gL.y - shL0.y, horiz = Math.sqrt(Math.max(0, 1.75 * 1.75 - dy * dy));
  const shWant = gL.clone().addScaledVector(fwd, -horiz).addScaledVector(right, -P(params, 'out', 0.0));
  if (params.milo) milo.position.copy(v3(params.milo)); else milo.position.set(shWant.x - shL0.x, 0, shWant.z - shL0.z);
  milo.updateMatrixWorld(true);
  const aL = aimArm(milo, mr.armL, gL);
  mr.armR.rotation.set(...P(params, 'armR', [-0.3, 0, 0.7]));
  rep.hands = { leftMiss: aL.miss, gripY: +gL.y.toFixed(2) };
  milo.updateMatrixWorld(true);
  const mp = milo.position.clone();
  const mh = mr.head.getWorldPosition(V(0, 0, 0)), eye = mh.clone().add(V(0, 0.55, 0));
  // eyes down the beam on Brody (a touch toward the lens so the face reads); scared but steady
  const camPos0 = v3(P(params, 'cam', CAMERA.pos));
  faceDir(milo, at.clone().sub(eye).normalize().lerp(camPos0.clone().sub(eye).normalize(), P(params, 'toCam', 0.3)));
  setFace(milo, FACE_VARIANTS.miloScared);
  milo.updateMatrixWorld(true);
  // the still pose = the gesture's apex (S20.png); the clip keys relative to it (lib/ep03-anim-g6.js miloAt)
  const seg = segOf(params, 'S20');
  const base = { head: mr.head.position.clone(), headRot: mr.head.rotation.clone(), armR: mr.armR.position.clone(), armL: mr.armL.position.clone() };
  const setMilo = (t) => {
    const m = miloAt(t);
    mr.head.position.copy(base.head).add(V(0, m.rise, m.fwd));
    mr.head.rotation.set(base.headRot.x + m.pitch, base.headRot.y, base.headRot.z, base.headRot.order);
    mr.armR.position.copy(base.armR); mr.armR.position.y += m.rise * 0.8;
    mr.armL.position.copy(base.armL); mr.armL.position.y += m.rise * 0.8;
    milo.updateMatrixWorld(true);
    aimArm(milo, mr.armL, gL);                       // the hand stays on the barrel; the flashlight is never moved
  };
  // clear of the kitchen counter, the upper cabinets, the floor lamp (per mesh, world AABBs)
  { const hits = new Set(); const ob = apt.userData.obstacles || {};
    milo.traverse((o) => { if (!o.isMesh || o.name === 'FACE') return; const bb = new THREE.Box3().setFromObject(o);
      for (const [k, box] of Object.entries(ob)) if (box.intersectsBox(bb)) hits.add(params.dbg ? k + ':' + (o.name || o.parent.name) + ':' + bb.min.toArray().map((x) => x.toFixed(1)) + '/' + bb.max.toArray().map((x) => x.toFixed(1)) : k); });
    const fb = new THREE.Box3().setFromObject(fl); for (const [k, box] of Object.entries(ob)) if (box.intersectsBox(fb)) hits.add('flashlight:' + k);
    rep.overlaps = [...hits]; }
  rep.world = Object.fromEntries(Object.entries({ mp, mh, eye, shL: mr.armL.getWorldPosition(V(0, 0, 0)), gL, bulb, tail: fl.localToWorld(V(0, 0, -0.66)) }).map(([k, v]) => [k, v.toArray().map((x) => +x.toFixed(2))]));
  rep.miloToBeamSpot = +V(mp.x, 0, mp.z).distanceTo(MILO_BEAM_SPOT).toFixed(2);
  const camPos = camPos0, camLook = v3(P(params, 'look', CAMERA.target));
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', CAMERA.fov));
  rep.camOffAxisDeg = +THREE.MathUtils.radToDeg(camPos.clone().sub(bulb).normalize().angleTo(axis)).toFixed(1);
  const light = lightState(renderer, scene, apt, 'flashlight', { camera, from: bulb, at: bulb.clone().addScaledVector(axis, 8), intensity: P(params, 'key', 150), angle: 0.4, penumbra: 0.35, fill: 0.1, hemi: 0.035 });
  // a faint warm bounce back off the lit room onto Milo's face (no shadows)
  // (cut off just past him, so it leaves no pool on the wall behind his head)
  const bounceAt = eye.clone().add(V(0, -0.35, 0)), bounceFrom = bulb.clone().addScaledVector(axis, 4).add(V(0, 0.6, 0));
  const bounce = new THREE.SpotLight(0xd8a27a, P(params, 'bounce', 14), bounceFrom.distanceTo(bounceAt) + P(params, 'cutPast', 1.4), 0.24, 0.9, 1.2);
  bounce.position.copy(bounceFrom); bounce.target.position.copy(bounceAt); scene.add(bounce, bounce.target);
  // and a little of the beam's spill off the floor up onto his raised arm and the hand round the barrel
  const armMid = mr.armL.getWorldPosition(V(0, 0, 0)).lerp(gL, 0.6);
  const spillFrom = armMid.clone().addScaledVector(axis, 3.2).add(V(0, -2.4, 0));
  const spillUp = new THREE.SpotLight(0xd89a6a, P(params, 'armFill', 11), spillFrom.distanceTo(armMid) + P(params, 'cutPast', 1.4), 0.3, 0.9, 1.2);
  spillUp.position.copy(spillFrom); spillUp.target.position.copy(armMid); scene.add(spillUp, spillUp.target);
  light.finish();
  rep.px = pixels(camera, W, H, { bulb, miloHead: mh, eye, tail: fl.localToWorld(V(0, 0, -0.66)), hand: gL });
  for (const k of Object.keys(rep.px)) rep.px[k] = rep.px[k] && [Math.round(rep.px[k][0] * 1080 / W), Math.round(rep.px[k][1] * 1080 / W), rep.px[k][2]];
  rep.seen = { bulb: seen(camera, [apt, milo, fl], bulb.clone().addScaledVector(axis, 0.03), (o) => under(o, fl)).ok, face: seen(camera, [apt, milo, fl], eye, (o) => under(o, milo)).ok };
  rep.layout = layoutFlags(rep.px, ['bulb', 'miloHead']);
  rep.camera = { pos: camPos.toArray(), target: camLook.toArray(), fov: camera.fov };
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  const bakeOpts = { focus: eye, aperture: P(params, 'ap', 0.0006), maxblur: 0.008, exposure: P(params, 'exposure', 1.25),
    bloom: { strength: 0.5, radius: 0.6, threshold: 0.8 }, post: { grain: 0.05, vignette: 0.5 } };
  const job = seg.anim ? animBake(renderer, scene, camera, W, H, { ...bakeOpts, setState: setMilo, subs: () => 1 }) : shotBake(renderer, scene, camera, W, H, bakeOpts);
  // the soft warm flare: the beam comes toward the lens, so the bulb blooms; a halo and a faint streak, low key
  const q = bulb.clone().project(camera), fx = (q.x + 1) / 2 * W, fy = (1 - q.y) / 2 * H, k = W / 1080, F = P(params, 'flare', 1);
  job.overlay = (g) => {
    if (F <= 0) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    let r = g.createRadialGradient(fx, fy, 0, fx, fy, 260 * k);
    r.addColorStop(0, `rgba(255,214,150,${0.55 * F})`); r.addColorStop(0.18, `rgba(255,170,90,${0.22 * F})`); r.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = r; g.beginPath(); g.arc(fx, fy, 260 * k, 0, Math.PI * 2); g.fill();
    const st = g.createLinearGradient(fx - 520 * k, fy, fx + 520 * k, fy);
    st.addColorStop(0, 'rgba(255,170,90,0)'); st.addColorStop(0.5, `rgba(255,200,130,${0.22 * F})`); st.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = st; g.fillRect(fx - 520 * k, fy - 3 * k, 1040 * k, 6 * k);
    // a small ghost on the far side of the frame centre
    const gx = W - fx * 0.85 + W * 0.075, gy = H - fy * 0.85 + H * 0.075;
    r = g.createRadialGradient(gx, gy, 0, gx, gy, 46 * k); r.addColorStop(0, `rgba(255,190,120,${0.08 * F})`); r.addColorStop(1, 'rgba(255,190,120,0)');
    g.fillStyle = r; g.beginPath(); g.arc(gx, gy, 46 * k, 0, Math.PI * 2); g.fill();
    g.restore();
  };
  return job;
}
