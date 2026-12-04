// Part 2 story v2, setups S01-S07 only: small shared helpers for those shot modules (scenes/ep02/S01.js .. S07.js).
// Local three.js storyboard pieces, not AI output. ADDITIVE ONLY: imports the v2 set (ep02v2-set.js) and the older
// helpers read-only and changes nothing they build. Every function is deterministic (a scene stays a pure function of
// its local time t).
//   softBrassEnv / litMetal   a dim neutral reflection for brass in the dark (no source in frame), or in the beam
//   nightSetV2                the v2 apartment for a state + Part 1's night look (darkened ceiling, semi-gloss floor)
//   CLOSET_SPOTS              where the boys kneel at the open closet in B05-B10 (side by side, facing the back wall)
//   kneelAt / miloPhoneHand   pose helpers (Milo's phone in his RIGHT hand, its LED aimed at a target)
//   miloLook(dx)              Milo's locked face decal with the eyes and brows slid sideways (dx > 0 = screen right)
import * as THREE from 'three';
import { makeApartmentV2, OPEN_WIDE } from './ep02v2-set.js';
import { nightBase, nightEnv, darkenCeiling, floors, aimLimb, handPos, kneel, blankPhone, phoneGlow } from './helpers-g4.js';
import { makeMilo, makeBrody, pose, setFace } from './figures.js';
import { flashlightRig } from './ep02-set.js';
import { PEEPHOLE_CLOSET } from './ep02v2-set.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A PMREM of a dark room with one soft neutral panel high behind the viewer: what brass mirrors when it "catches a
// little light" in the dark. dir = world direction from the metal toward the panel.
const _envCache = new Map();
export function softBrassEnv(renderer, { dir = [0.15, 0.55, 1], panel = 1.0, room = 0x07090e, color = 0xd8dce6, size = [22, 14] } = {}) {
  const key = JSON.stringify([dir, panel, room, color, size]);
  if (_envCache.has(key)) return _envCache.get(key);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: room, side: THREE.BackSide })));
  const d = new THREE.Vector3(...dir).normalize();
  const p = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(panel), side: THREE.DoubleSide }));
  p.position.copy(d).multiplyScalar(18); p.lookAt(0, 0, 0); env.add(p);
  const tex = new THREE.PMREMGenerator(renderer).fromScene(env, 0.06).texture;
  _envCache.set(key, tex);
  return tex;
}
export function litMetal(root, tex, k = 1) {
  root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && m.metalness > 0.5) { m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = true; } });
}

// The v2 apartment for a state with Part 1's night look. Returns { apt, env } (env = the night PMREM for metalEnv).
export function nightSetV2(renderer, scene, state, { fog = 0.012, hemi = 0.24, env = 0.2, sky = 0x1f3158, extra = {} } = {}) {
  nightBase(scene, { sky, ground: 0x0a0705, hemi, fog: fog || 0.0001 });
  if (!fog) scene.fog = null;
  const envTex = nightEnv(renderer, scene, { intensity: env, warm: 0, cold: 1.0 });
  const apt = makeApartmentV2(state, extra);
  scene.add(apt);
  darkenCeiling(apt, 0x4a4844);
  for (const fl of floors(apt)) { fl.material.roughness = 0.35; fl.material.envMapIntensity = 0.5; }
  return { apt, env: envTex };
}

// B05-B10: both boys kneel at the open closet, facing its back wall (+x). The figures are broad (Milo's shoulders are
// +-1.5 from his centre, Brody's +-1.65), so they kneel staggered: Milo in front on the front-door side, on the line
// square on to the coat gap (z -8.45), his left shoulder clear of the open leaf (x 0.5..3.45, z -10.1..-10.8); Brody a
// step behind him on his right (+z), shoulder to shoulder, turned a little toward him. (His left arm block still
// touches the open leaf; S05, the one shot that sees both, nudges him +0.45 z with boysAtCloset's miloDz.)
// (rotation.y = PI/2 faces +x; PI/2 + d turns the figure toward -z, PI/2 - d toward +z.)
export const CLOSET_SPOTS = {
  milo: { x: 1.75, z: -8.75, rotY: Math.PI / 2 - 0.05 },
  brody: { x: 0.2, z: -5.85, rotY: Math.PI / 2 + 0.2 },
};
export function kneelAt(fig, spot, { lean = 0 } = {}) {
  kneel(fig, { lean });
  fig.position.x = spot.x; fig.position.z = spot.z;
  fig.rotation.set(0, spot.rotY, 0);
  fig.updateMatrixWorld(true);
  return fig;
}

// Milo's locked face (FACES.milo) with the eyes + brows slid sideways on the decal: dx is a fraction of the decal's
// width (+ = toward the decal's right = screen right when he faces the lens). The mouth stays put.
export function miloLook(dx = 0.03, dy = 0) {
  return function miloLookFace(g, w, h) {
    const oval = (x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    const cy = h * (0.47 + dy);
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.085 + dx * w;
      oval(x, cy, w * 0.03, h * 0.11, '#111');
      oval(x - w * 0.008 + dx * w * 0.25, cy - h * 0.045, w * 0.01, h * 0.03, '#fff');
      g.strokeStyle = '#111'; g.lineWidth = h * 0.028; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - s * w * 0.045, cy - h * 0.2 + h * 0.035); g.lineTo(x + s * w * 0.04, cy - h * 0.2 - h * 0.025); g.stroke();
    }
    g.strokeStyle = '#111'; g.lineWidth = h * 0.03; g.lineCap = 'round';
    g.beginPath(); g.moveTo(w / 2 - w * 0.035, h * 0.74); g.lineTo(w / 2 + w * 0.035, h * 0.74); g.stroke();
  };
}

// Put Milo's blank phone in his RIGHT hand (rig.armR) at `grip`, its flashlight LED (phone -z) aimed at `target`,
// the screen (+z) back toward him. Returns the hand position.
export function miloPhoneHand(milo, phone, grip, target, { twist = 0.25, along = -0.12 } = {}) {
  const r = milo.userData.rig;
  aimLimb(r.armR, grip, twist);
  milo.updateMatrixWorld(true);
  const hp = handPos(r.armR, along);
  phone.position.copy(hp);
  phone.lookAt(hp.clone().multiplyScalar(2).sub(target));
  phone.updateMatrixWorld(true);
  return hp;
}

// B05-B10: both boys kneeling at the open closet (CLOSET_SPOTS), facing its back wall; Milo's phone out in his RIGHT
// hand at chest height, its LED on the line square on to the coat gap, the beam on the back-wall peephole (B04's
// pattern: a soft pool a hair under the lens + a narrow hot core on the brass). One function so S05, S06 and S07 agree.
//   opts: miloHead [x,y,z] / brodyHead [x,y,z] (head rotations), miloFace / brodyFace (decal fns, null = the locked
//   default), brodyArm ('rest' | 'thumb': his RIGHT thumb jabbed back at the wall, B08), brodyBody (yaw of his torso
//   toward Milo), flash (beam scale), core (hot core intensity), grip (Milo's phone hand, world), miloDz (a per-shot
//   nudge of Milo's spot along the opening; 0 = CLOSET_SPOTS.milo).
// Returns { milo, brody, phone, fl, hot, led, miloHeadPos, brodyHeadPos }.
export const CLOSET_GRIP = V(3.3, 2.6, -8.4);      // Milo's phone hand (world): his right arm out level at chest height,
// across to the coat gap's line, the phone tilted up at the peephole (below his face, so the closet POV (S06) and the
// close-up (S07) see his face over it, the screen's glow under his chin)
export function boysAtCloset(scene, { miloHead = [0, 0, 0], brodyHead = [0, 0, 0], miloFace = null, brodyFace = null,
  brodyArm = 'rest', brodyBody = 0, flash = 1, core = 30, spill = 0.16, angle = 0.16, beam = true, grip = CLOSET_GRIP, miloDz = 0 } = {}) {
  const milo = makeMilo(); scene.add(milo);
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  if (miloFace) setFace(milo, miloFace);
  if (brodyFace) setFace(brody, brodyFace);
  const mr = milo.userData.rig, br = brody.userData.rig;
  // miloDz: a per-shot nudge of Milo's spot along the closet opening (+z = toward Brody); his phone hand moves with him
  kneelAt(milo, { ...CLOSET_SPOTS.milo, z: CLOSET_SPOTS.milo.z + miloDz }, { lean: -0.12 });
  if (miloDz) grip = grip.clone().add(V(0, 0, miloDz));
  mr.head.rotation.set(...miloHead);
  milo.updateMatrixWorld(true);
  // LEFT hand on his knee
  aimLimb(mr.armL, mr.armL.getWorldPosition(V(0, 0, 0)).add(V(0.7, -1.0, 0.45)));
  // RIGHT: the phone
  const phone = blankPhone({ glow: 0xbcd6ff, intensity: 0.9 });
  scene.add(phone);
  const tgt = PEEPHOLE_CLOSET.clone();
  miloPhoneHand(milo, phone, grip, tgt, { twist: 0.3 });
  phoneGlow(phone, { rect: 1.4, point: 1.0, dist: 2.4 });
  // Brody kneeling a step back on Milo's right (+z), turned a little toward him
  kneelAt(brody, CLOSET_SPOTS.brody, { lean: -0.06 });
  br.body.rotation.y = brodyBody;
  br.head.rotation.set(...brodyHead);
  brody.updateMatrixWorld(true);
  if (brodyArm === 'thumb') { // the RIGHT (wristband) hand up by his shoulder, the thumb jabbed back at the wall (+x)
    aimLimb(br.armR, br.armR.getWorldPosition(V(0, 0, 0)).add(V(0.55, 0.15, 0.95)), -0.9);
  } else aimLimb(br.armR, br.armR.getWorldPosition(V(0, 0, 0)).add(V(0.9, -1.0, 0.1)));
  aimLimb(br.armL, br.armL.getWorldPosition(V(0, 0, 0)).add(V(0.9, -1.0, -0.1)));
  brody.updateMatrixWorld(true);
  let fl = null, hot = null;
  const led = V(0, 0, 0);
  phone.updateMatrixWorld(true); phone.localToWorld(led.set(0.14, 0.36, -0.12));
  if (beam) {
    fl = flashlightRig(scene, phone, { target: tgt.clone().add(V(0, -0.2, 0)), intensity: 12 * flash, angle, penumbra: 0.85, spill, coneOpts: { radius: 0.3, strength: 0.05, length: 1.0 } });
    hot = new THREE.SpotLight(0xf8faff, core * flash, 30, 0.075, 0.6, 1.45);
    hot.position.copy(fl.ledPos); hot.target.position.copy(tgt); hot.castShadow = true; hot.shadow.mapSize.set(1024, 1024); hot.shadow.bias = -0.0006;
    scene.add(hot, hot.target);
  }
  return { milo, brody, phone, fl, hot, led, miloHeadPos: mr.head.getWorldPosition(V(0, 0, 0)), brodyHeadPos: br.head.getWorldPosition(V(0, 0, 0)) };
}

export { OPEN_WIDE, V };
