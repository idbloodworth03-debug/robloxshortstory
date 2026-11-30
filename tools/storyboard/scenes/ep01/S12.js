// S12 (0:27.7-0:29.5): medium close-up at floor level, static.
// START FRAME (t=0): Brody (barefoot since the tackle) is already sitting up on the dark wooden floor of the entry
// hallway, holding his glowing phone in one hand (his RIGHT hand, the orange wristband catching the screen light), his
// other arm resting at his side. Printed grin decal, never changes.
// END FRAME (params.t=1, tag "end"): he has slowly raised his LEFT arm and points toward the front door off-camera right.
// LIGHT: cold blue glow from the phone is the key on his face; a faint warm rim from the light under the front door
// (off right) on his left side; deep blue-black night fill. Behind him: the hallway's left wall with the coat hooks and
// the two jackets, the baseboard and the boards (the complete apartment, only dim).
// Camera faces the hallway's left wall (-x), so the front door (-z) is off-camera RIGHT. Set cheat: the lens sits back
// beyond the hallway's right wall (hidden for this shot only, never in frame) for a longer, flatter lens. Framing: Brody
// left of centre with room on the right for the point; the front door's jamb and its warm strip sit at the right edge.
import * as THREE from 'three';
import { makeBrody } from '../../lib/figures.js';
import { LAYOUT } from '../../lib/set.js';
import { nightHall, bake, aimLimb, sitOnFloor, blankPhone, phoneGlow, wildWallRight, limbPoint } from '../../lib/helpers-g3.js';

export default async function ({ W, H, params, renderer }) {
  const t = Math.max(0, Math.min(1, params.t ?? 0));
  const scene = new THREE.Scene();
  const { apt } = nightHall(scene, renderer, { hemi: 0.2 });
  wildWallRight(scene, apt); // the lens sits back beyond the hallway's right wall (never in frame)
  // the strip's line lights reach him 4.5 units from the door: keep them a low warm edge, so the phone stays the key
  scene.traverse((o) => { if (o.isRectAreaLight && Math.abs(o.position.y - 0.07) < 1e-3) o.intensity *= params.lineK ?? 0.45; });

  const camera = new THREE.PerspectiveCamera(params.fov ?? 55, W / H, 0.05, 200);
  camera.position.set(7.4, 2.75, -9.2);

  // ---- Brody, sitting on the boards, legs straight out toward the lens, turned a little toward the door (screen right)
  const brody = makeBrody({ sandals: false });
  sitOnFloor(brody, { lean: 0.12, legSpread: 0.1 });
  const phi = Math.PI / 2 + 0.3; // facing the lens (+x), turned a little toward the front door (-z, off right)
  brody.rotation.y = phi;
  brody.position.x = -0.6; brody.position.z = -9.5;
  scene.add(brody);
  scene.updateMatrixWorld(true);
  const rig = brody.userData.rig;
  const f = new THREE.Vector3(Math.sin(phi), 0, Math.cos(phi)); // his forward
  const right = new THREE.Vector3(-f.z, 0, f.x); // his right
  const headC = new THREE.Vector3(); rig.head.getWorldPosition(headC);
  const chest = new THREE.Vector3(); rig.torso.getWorldPosition(chest);

  // the phone in his RIGHT hand, held low over his lap, screen up at his face
  const phonePos = chest.clone().addScaledVector(f, 1.55).addScaledVector(right, 0.45).setY(1.4);
  aimLimb(rig.armR, phonePos.clone().addScaledVector(right, 0.12).add(new THREE.Vector3(0, -0.12, 0)));
  const phone = blankPhone({ scale: 1.1, glow: 0x7fa8ff, intensity: params.scr ?? 1.6 });
  phone.position.copy(phonePos);
  scene.add(phone);
  phone.lookAt(headC.clone().lerp(camera.position, params.tip ?? 0.3)); // a sliver of the glowing screen turns to the lens
  phoneGlow(phone, { color: 0x9fc4ff, rect: 1.4, point: 0.45, dist: 3.0, offset: 0.4, scale: 1.1 });
  // screen spill on his RIGHT wrist so the orange wristband reads
  const wrist = limbPoint(rig.armR, 0, -1.6, 0);
  const spill = new THREE.PointLight(0xc8dcff, 1.6, 1.8, 2); spill.position.copy(wrist).lerp(camera.position, 0.12).add(new THREE.Vector3(0, 0.25, 0)); scene.add(spill);
  const faceKey = new THREE.SpotLight(0x9fc4ff, params.key ?? 16, 7, 0.5, 1.0, 1.3);
  faceKey.position.copy(phonePos).addScaledVector(f, 0.3).add(new THREE.Vector3(0, 0.2, 0));
  faceKey.target.position.copy(headC);
  scene.add(faceKey, faceKey.target);

  // his LEFT arm: resting at his side, hand on the boards by his hip (t=0) -> pointing at the front door (t=1)
  const shL = new THREE.Vector3(); rig.armL.getWorldPosition(shL);
  const rest = shL.clone().addScaledVector(right, -0.75).addScaledVector(f, 0.35).setY(0.0);
  // the point: raised ~38 degrees and brought ~37 degrees toward the lens, so the whole arm and the block hand stay in
  // frame (hand at about x 880, y 640), above the right-edge UI, and read as a point off right at the door. The lens is a
  // touch wider than the old MCU (55 vs 42) with Brody left of centre, so the point has room on the right.
  const doorAim = shL.clone().add(new THREE.Vector3(params.ax ?? 0.75, params.ay ?? 0.95, -1).normalize().multiplyScalar(2.2));
  aimLimb(rig.armL, t < 1 ? rest.clone().lerp(doorAim, t) : doorAim);
  // head: toward Milo / the lens, a touch toward the door; on the point it turns a little more to the lens
  const look = camera.position.clone().lerp(new THREE.Vector3(0.0, 3.0, LAYOUT.door.z), 0.28 - 0.18 * t).add(new THREE.Vector3(0, -0.4, 0));
  rig.head.lookAt(look);

  // warm rim from the strip under the front door (off right): low, grazing his left side and the jackets
  // (kept low and narrow: an edge on his left shoulder only, so the cold phone glow stays the key on his face/torso)
  const rim = new THREE.SpotLight(0xff9448, params.rim ?? 4, 12, 0.3, 0.9, 1.6);
  rim.position.set(0.4, 0.5, LAYOUT.door.z + 1.0); rim.target.position.copy(shL).add(new THREE.Vector3(0, 0.3, 0));
  scene.add(rim, rim.target);
  // deep blue night fill from the living room (behind / left of the lens)
  const cold = new THREE.RectAreaLight(0x5a6c9e, 0.7, 6, 4);
  cold.position.set(3.0, 7.0, -6.0); cold.lookAt(-3.6, 3.5, -10.5);
  scene.add(cold);
  // a soft cold kicker from the living-room side, high: the space above his left shoulder where the point lands, so the
  // raised arm and block hand read against the dark wall (the same light in the start frame: it only grazes the jackets)
  const kick = new THREE.SpotLight(0x8aa2d8, params.kick ?? 10, 14, 0.35, 0.9, 1.4);
  kick.position.set(4.5, 7.5, -7.5); kick.target.position.copy(shL).add(new THREE.Vector3(0.5, 1.4, -1.0));
  scene.add(kick, kick.target);

  camera.lookAt(headC.x, params.ly ?? 2.55, headC.z + (params.lz ?? -1.4));
  const focus = camera.position.distanceTo(headC);
  const out = bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0014, maxblur: 0.007 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}
