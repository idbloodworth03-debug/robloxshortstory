// S13 (0:31.5-0:33.3): medium close-up at floor level, slow push-in.
// START FRAME (t=0): Brody (barefoot) sits on the dark wooden floor of the entry hallway with his glowing phone lying in
// his lap, both blocky hands resting on his knees. Printed grin decal, never changes.
// END FRAME (params.t=1, tag "end"): the push-in has landed; he has slowly raised his RIGHT hand (orange wristband) and
// points at his own face, then freezes with his head tilted back slightly ("Wait. Is my voice that deep?").
// LIGHT: cold blue glow from the phone in his lap is the key, from below; a faint warm rim from the light under the
// front door (off right); deep blue-black night fill. Same setup as S12 (the hallway's left wall with the coat hooks and
// the jackets behind him), orbited ~20 degrees round to his right so the raised right arm reads in three-quarter
// profile beside his head. Set cheat as in S12: the hallway's right wall is wild for this lens. Tuning params (defaults
// are the approved values): hr/hu/hf (hand aim point right/up/forward of the head centre), cy/cz (camera start before
// the orbit), orbit (radians), push (dolly fraction at t=1), tilt (head tilt back), ay/az (aim drift at t=1).
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { LAYOUT } from '../../lib/set.js';
import { nightHall, bake, aimLimb, sitOnFloor, blankPhone, phoneGlow, wildWallRight, limbPoint } from '../../lib/helpers-g3.js';

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const scene = new THREE.Scene();
  const { apt } = nightHall(scene, renderer, { hemi: 0.2 });
  wildWallRight(scene, apt);

  // ---- Brody, sitting on the boards facing the lens (+x), a little toward the door
  const brody = makeBrody({ sandals: false });
  sitOnFloor(brody, { lean: 0.14 - 0.08 * t, legSpread: 0.12 });
  const phi = Math.PI / 2 + 0.18;
  brody.rotation.y = phi;
  brody.position.set(-0.6, brody.position.y, -9.5);
  scene.add(brody);
  scene.updateMatrixWorld(true);
  const rig = brody.userData.rig;
  const f = new THREE.Vector3(Math.sin(phi), 0, Math.cos(phi)); // his forward
  const right = new THREE.Vector3(-f.z, 0, f.x); // his right
  const hip = new THREE.Vector3(); brody.getWorldPosition(hip); hip.y = 0;

  // head: level at the lens (t=0) -> tilted back slightly, frozen (t=1)
  rig.head.rotation.set(-0.06 - (params.tilt ?? 0.2) * t, 0, 0.06 * t);
  scene.updateMatrixWorld(true);
  const headC = new THREE.Vector3(); rig.head.getWorldPosition(headC);

  // the phone lying in his lap (on his thighs), screen up, tipped toward his face
  const lapTop = 0.56 + 0.55; // hip height + half the leg depth (scaled)
  const phonePos = hip.clone().addScaledVector(f, 1.05).addScaledVector(right, 0.05).setY(lapTop + 0.06);
  const phone = blankPhone({ scale: 1.1, glow: 0x8fb8ff, intensity: 0.75 });
  phone.position.copy(phonePos);
  phone.rotation.set(0, phi, 0); phone.rotateX(-Math.PI / 2 + 0.3); phone.rotateZ(0.25);
  scene.add(phone);
  phoneGlow(phone, { color: 0x9fc4ff, rect: 1.6, point: 0.5, dist: 3.0, offset: 0.4, scale: 1.1 });
  const faceKey = new THREE.SpotLight(0x9fc4ff, 15, 7, 0.55, 1.0, 1.3);
  faceKey.position.copy(phonePos).addScaledVector(f, 0.5).add(new THREE.Vector3(0, 0.3, 0));
  faceKey.target.position.copy(headC);
  scene.add(faceKey, faceKey.target);

  // hands resting on the knees: find the point on top of each leg that the hand reaches at full arm length
  const restOnKnee = (arm, side) => {
    const sh = new THREE.Vector3(); arm.getWorldPosition(sh);
    const L = arm.userData.length * 1.08 - 0.2;
    let best = null;
    for (let d = 0.2; d < 3.2; d += 0.02) {
      const p = hip.clone().addScaledVector(f, d).addScaledVector(right, side * 0.62).setY(lapTop + 0.22);
      if (!best || Math.abs(p.distanceTo(sh) - L) < Math.abs(best.distanceTo(sh) - L)) best = p;
    }
    aimLimb(arm, best);
  };
  restOnKnee(rig.armL, -1);
  if (t < 1) restOnKnee(rig.armR, 1);
  else {
    // RIGHT hand raised beside his head on his right (screen left), a little forward, the arm angled back in at his
    // head: a rigid toy arm, so aim it at a point beside the temple and let it run its full length (the block hand lands
    // beside the beanie, clear of the decal: the whole grin stays visible). hr/hu/hf: aim point right/up/forward of the
    // head centre.
    const sh = new THREE.Vector3(); rig.armR.getWorldPosition(sh);
    const aimAt = headC.clone().addScaledVector(right, params.hr ?? 1.6).addScaledVector(f, params.hf ?? 0.9).add(new THREE.Vector3(0, params.hu ?? 0.25, 0));
    aimLimb(rig.armR, aimAt, params.tw ?? 0.35);
  }
  scene.updateMatrixWorld(true);
  // screen spill on the RIGHT wrist so the orange wristband reads
  const wrist = limbPoint(rig.armR, 0, -1.6, 0);

  // ---- camera: same side as S12, a touch more frontal; slow push-in from t=0 to t=1
  // orbited ~20 degrees round toward his RIGHT side (+z, screen left) about his seat, so the raised right arm reads in
  // three-quarter profile, angled back at his head, with the block hand beside the face (not a fist at the lens)
  const seat = new THREE.Vector3(brody.position.x, 0, brody.position.z);
  const camStart = new THREE.Vector3(7.4, params.cy ?? 2.85, params.cz ?? -10.8).sub(seat).applyAxisAngle(new THREE.Vector3(0, 1, 0), -(params.orbit ?? 0.35)).add(seat);
  const aim = new THREE.Vector3(headC.x, 2.75, headC.z - 0.2);
  const camera = new THREE.PerspectiveCamera(44, W / H, 0.05, 200);
  camera.position.copy(camStart).lerp(aim, (params.push ?? 0.1) * t);
  // (on the raised hand, far from the phone, only a whisper of it, so the block hand doesn't blow out)
  const spill = new THREE.PointLight(0xc8dcff, t < 1 ? 1.4 : (params.sp ?? 0.25), 1.8, 2); spill.position.copy(wrist).lerp(camera.position, 0.12).add(new THREE.Vector3(0, 0.25, 0)); scene.add(spill);

  // warm rim from the strip under the front door (off right)
  const rim = new THREE.SpotLight(0xff9448, 9, 12, 0.55, 0.9, 1.6);
  rim.position.set(0.4, 0.5, LAYOUT.door.z + 1.0); rim.target.position.set(headC.x, 2.2, headC.z);
  scene.add(rim, rim.target);
  const cold = new THREE.RectAreaLight(0x5a6c9e, 0.7, 6, 4);
  cold.position.set(3.0, 7.0, -6.0); cold.lookAt(-3.6, 3.5, -10.5);
  scene.add(cold);

  // the push-in drifts a touch to screen left as it lands (az), so the raised hand has room beside his head
  camera.lookAt(aim.x, aim.y + (params.ay ?? 0.6) * t, aim.z + (params.az ?? 0.6) * t);
  const focus = camera.position.distanceTo(headC);
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0014, maxblur: 0.007 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}
