// S06 (B07 0:12.39-0:14.02 + B10 0:17.50-0:19.32): MEDIUM CLOSE-UP on Brody from the closet's LEFT edge (the hinge
// side, as seen from the hallway), static. One setup, two beats.
// Story: B07 "Sir? I tipped you twenty percent!" Brody pulls his head out of the coats, cups both hands round his mouth
// and leans into the coats on his toes, politely offended, yelling at the back wall. B10 "He's busy, bro! Leave a
// message!" The same setup: Brody leans back into the coats like a receptionist, his RIGHT hand (orange wristband)
// cupped at his mouth, his LEFT arm waving Milo off behind his back (swung back past his hip); Milo, in the hallway
// behind Brody's left shoulder (off frame right), lunges a hand up for Brody's shoulder and stops short: NO contact.
// Approved composition: the lens looks out of the closet from its hinge-side back corner, past where the coats hang,
// at Brody standing by the knob jamb in the doorway, turned into the closet toward the lens (his face ~15 deg off it;
// looking out -x, tilted ~5.5 deg down: screen LEFT = +z, the knob side / living room; screen RIGHT = -z, toward the
// front door). Brody head to knees, his head upper left of centre (head centre ~x 0.35, y 0.32 = 620 px), his block
// hands at mouth height on both sides of the open grin (a megaphone), ending above y ~1140 (the caption band); the dark
// hallway behind him; the hinge jamb's edge at the far right. Nothing important below y 1450.
// START (S06.png, B07, local t 0.6): both hands cupped round his mouth, up on his toes, leaning in.
// B10 (S06-b10.png, local t 1.2): Brody half a step toward the knob side (head ~x 0.25), right hand cupped, left arm
//   swung back behind his hip (waving Milo off behind his back); Milo's tan block hand and charcoal cuff reach in large
//   from frame right, high (x ~850-1075, y ~400-625), grabbing for Brody's left shoulder and stopping clearly short of
//   it, caught by the edge of the beam. Milo himself stays off frame right.
// LIGHT: the closet is lit by Milo's phone flashlight from the hallway behind Brody (cold #f4f7ff; the phone itself
// is off frame), which rims his beanie and back; his face, turned into the closet, takes the beam's cold bounce off the
// white back wall and the coats (soft, from the lens side). Faint cold night fill, cold rim; ceiling lights OFF.
// Fog 0.012. DoF on Brody's head.
//
// CHARACTER LOCKS (VIDEO_RULES B4; SERIES_BIBLE):
// BRODY (after the tackle, slides gone): a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright
//   orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded
//   happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. Barefoot.
// MILO (B10, crouched behind Brody, face + reaching hand): a young adult man as a blocky toy figure of average height.
//   Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat
//   eyebrows, small flat line mouth (the 'scared' variant). Oversized plain charcoal-gray hoodie with the hood down
//   and no print. Black joggers, white socks, no shoes.
// params: { beat: 'B07'|'B10', tag: ''|'b10', t (local s) }
import * as THREE from 'three';
import { makeMilo, makeBrody, pose, setFace, FACE_VARIANTS } from '../../lib/figures.js';
import { CLOSET, flashlightRig } from '../../lib/ep02-set.js';
import { nightLook, buildSet, finishSet, phoneAt, nightFill, beamMotes, poolEnv, litBrass, reachTo } from '../../lib/ep02-open.js';
import { aimLimb, handPos, limbPoint, kneel, report, debugCamera } from '../../lib/helpers-g4.js';
import { liveBake } from '../../lib/anim-g4.js';

const P = CLOSET.peephole;
// The lens sits at the closet's LEFT (hinge-side) back corner, where Milo's parka and the old brown coat hang, looking
// out past the hinge jamb at Brody. B5 cheats ("hide a wall"): the lens stands just outside the corner (the closet is
// only 1.75 deep, too shallow for an MCU on a 1.1-scale figure whose rigid arms reach 1.3 in front of his face), its
// near plane cuts away the back and hinge-side walls, and the two coats at the lens (the parka and the brown coat) are
// hidden for this setup; the orange puffer at the knob side stays (off frame left).
const CAM = new THREE.Vector3(6.6, 6.1, -10.2), LOOK = new THREE.Vector3(1.6, 3.85, -8.1); // tilted ~5.5 deg down: B07's cupped hands end above the caption band
const FOV = 62, NEAR = 1.6;
export const CAMERA = { pos: [CAM.x, CAM.y, CAM.z], target: [LOOK.x, LOOK.y, LOOK.z], fov: FOV, label: 'MCU on Brody from the closet hinge edge (static)' };

export default async function ({ W, H, params, renderer }) {
  const b10 = params.tag === 'b10' || params.beat === 'B10';
  const beat = b10 ? 'B10' : 'B07';
  const t = params.t ?? (b10 ? 1.2 : 0.6);
  const scene = new THREE.Scene();
  const env = nightLook(renderer, scene, { fog: 0.012, hemi: 0.24, env: 0.2 });
  const apt = buildSet(scene, beat, { ceilingLights: false });
  const ud = apt.userData;
  if (!params.coats) { ud.coats.milo.visible = false; ud.coats.brown.visible = false; } // at the lens (cheat above)

  // ---------------------------------------------------------------- Brody at the threshold, facing into the closet
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  const br = brody.userData.rig;
  const yaw = params.byaw ?? (b10 ? 0.5 : 0.4); // facing into the closet, turned toward the hinge-side coats (the lens): his face ~15 deg off the lens
  brody.rotation.y = Math.PI / 2 + yaw;
  // by the knob jamb (S08 continuity); B07: up on his toes. B10: half a step further toward the knob side (frame left),
  // which leaves the frame-right third (beside his left shoulder) clear for Milo's lunging hand
  brody.position.set(params.bx ?? (b10 ? 1.25 : 1.15), b10 ? 0 : 0.1, params.bz ?? (b10 ? -6.85 : -7.3));
  const lean = b10 ? (params.lean ?? 0.08) : (params.lean ?? 0.13); // both lean in toward the coats
  pose(brody, { body: [lean, 0, 0], head: b10 ? [-0.06, 0.08, -0.07] : [-0.12, 0, 0], legL: [0.02, 0, 0.02], legR: [0.02, 0, -0.02] });
  setFace(brody, FACE_VARIANTS.brody);
  scene.updateMatrixWorld(true);
  const fwd = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), right = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); // his front, his right
  const head = br.head.getWorldPosition(new THREE.Vector3());
  const mouth = head.clone().add(new THREE.Vector3(0, -0.28, 0)).addScaledVector(fwd, 0.62);
  // cupped hands: the block hands flank his mouth like a megaphone (rigid toy arms: they land ~1.3 out in front of his
  // face, so they are aimed wide and at mouth height, framing the grin instead of covering it)
  const cw = params.cw ?? 0.8, cy = params.cy ?? (b10 ? -0.2 : -0.3), cf = params.cf ?? 0.55;
  const cupR = mouth.clone().addScaledVector(fwd, cf).addScaledVector(right, cw).add(new THREE.Vector3(0, cy, 0));
  const cupL = mouth.clone().addScaledVector(fwd, cf).addScaledVector(right, -cw).add(new THREE.Vector3(0, cy, 0));
  aimLimb(br.armR, cupR, -0.5);
  if (!b10) aimLimb(br.armL, cupL, 0.5);
  else { // B10: the LEFT arm swung back behind his hip, flapping Milo off behind his back (palm back, not looking)
    const shL = limbPoint(br.armL, 0, 0, 0);
    aimLimb(br.armL, shL.clone().addScaledVector(fwd, params.wf ?? -1.4).addScaledVector(right, params.wr ?? 0.0).add(new THREE.Vector3(0, params.wu ?? -1.9, 0)), params.wt ?? 0.3);
  }
  scene.updateMatrixWorld(true);

  // ---------------------------------------------------------------- Milo (B10: only his lunging hand and cuff enter frame right, high)
  let milo = null, miloHand = null, sleeve = null;
  if (b10) {
    milo = makeMilo(); scene.add(milo);
    const mr = milo.userData.rig;
    // lunging in from the hallway on the front-door side (frame right): up off his heels, body pitched forward; only
    // his LEFT forearm and hand enter the frame
    // standing, lunging in from the front-door side of the hallway (off frame right, clear of the open leaf), body
    // pitched forward toward Brody; only his LEFT forearm (charcoal sleeve) and tan block hand enter the frame
    pose(milo, { body: [params.mlean ?? 0.12, 0, 0], legL: [-0.25, 0, 0], legR: [0.2, 0, 0], head: [0.05, 0, 0] });
    milo.position.set(params.mx ?? -1.0, 0, params.mz ?? -10.6);
    milo.rotation.y = Math.PI / 2 + (params.myaw ?? -1.45); // facing +z, up the hallway at Brody
    setFace(milo, FACE_VARIANTS.miloScared);
    scene.updateMatrixWorld(true);
    // what he lunges for: the t-shirt sleeve of Brody's waving LEFT arm (just under the shoulder)
    sleeve = limbPoint(br.armL, 0, params.grabAt ?? -0.3, 0);
    // his hand stops short of it, above and behind Brody's left shoulder (toward Milo, the front-door side): on screen
    // a big tan block on a charcoal forearm reaching in from frame right, a clear dark gap above the yellow sleeve
    // (NO contact), well above the caption band. The rigid arm is fixed-length, so Milo himself is slid (reachTo)
    // until his hand sits there (he stays off frame right, clear of the open leaf on screen).
    const grabT = sleeve.clone().add(new THREE.Vector3(params.gx ?? -0.35, params.gy ?? 1.35, params.gz ?? -0.95));
    reachTo(milo, mr.armL, grabT, { twist: params.mtw ?? -0.2, iters: 12 });
    { const shR = limbPoint(mr.armR, 0, 0, 0); const mf = new THREE.Vector3(Math.cos(milo.rotation.y - Math.PI / 2), 0, -Math.sin(milo.rotation.y - Math.PI / 2));
      aimLimb(mr.armR, shR.clone().addScaledVector(mf, -0.8).add(new THREE.Vector3(0, -2, 0)), 0); } // the phone hand swung back behind him
    scene.updateMatrixWorld(true);
    miloHand = handPos(mr.armL);
  }

  // ---------------------------------------------------------------- light
  // Milo's flashlight from the hallway behind Brody, aimed at the peephole: it rims Brody and spills into the closet
  // (B07: Milo kneels off frame behind Brody; B10: the phone is in his right hand, swung back behind him. Either way
  // the phone itself is never in frame, so its body is hidden and only its light plays.)
  const phonePos = b10 ? handPos(milo.userData.rig.armR, -0.1) : new THREE.Vector3(params.px ?? -0.2, 3.0, params.pz ?? -9.6);
  const phone = phoneAt(scene, phonePos, P, { intensity: 1.2 });
  const fl = flashlightRig(scene, phone, { target: P, intensity: 26, angle: 0.36, penumbra: 0.85, spill: 0.25, cone: false });
  phone.visible = false;
  // the beam's cold bounce off the white back wall and the coats, onto his face (from frame left)
  const bounce = new THREE.RectAreaLight(0xb8c8ee, params.bounce ?? 4.0, 1.6, 2.4);
  bounce.position.set(4.3, 4.6, -8.2); bounce.lookAt(head); scene.add(bounce);
  nightFill(scene, { fillPos: new THREE.Vector3(-2.5, 6.4, -5.0), fillAt: head, fill: 1.2, rimPos: new THREE.Vector3(-1.2, 8.4, -11.8), rimAt: head, rim: 10 });
  if (b10) { // the same bounce catches Milo's reaching hand and his face peeking past Brody's side
    const mk = new THREE.PointLight(0xb8c8ee, params.mkick ?? 3.0, 3.5, 1.8); mk.position.copy(miloHand).add(new THREE.Vector3(1.4, 0.4, -0.6)); scene.add(mk);
  }
  finishSet(scene, env);
  litBrass(ud.peephole, poolEnv(renderer, { dir: [-1, -0.15, 0] }), 1.0);

  const camera = new THREE.PerspectiveCamera(params.fov ?? FOV, W / H, params.near ?? NEAR, 120);
  camera.position.set(...(params.cam || [CAM.x, CAM.y, CAM.z])); camera.lookAt(...(params.look || [LOOK.x, LOOK.y, LOOK.z])); camera.updateMatrixWorld(true);
  const mupd = beamMotes(scene, camera, fl.ledPos.clone(), P, { n: 70, box: [[2.6, 5.4], [3.0, 6.2], [-9.6, -7.6]], angle: 0.4, size: [0.006, 0.014], opacity: 0.5 });
  function setState(tt) {
    fl.update();
    mupd((b10 ? 17.5 : 12.39) + tt);
    if (live && live.bokehPass) live.bokehPass.uniforms.focus.value = camera.position.distanceTo(head);
  }
  let live = null;
  setState(t);
  const pts = { head, mouth, cupR: handPos(br.armR), cupL: handPos(br.armL), knobTrim: new THREE.Vector3(3.41, 4.5, -7.1), hingeTrim: new THREE.Vector3(3.41, 4.5, -10.1),
    parkaFront: new THREE.Vector3(4.58, 4.5, -9.6), sideWall: new THREE.Vector3(4.2, 4.5, -10.3), puffer: new THREE.Vector3(4.58, 4.5, -7.65), brodyRoot: brody.position.clone() };
  if (b10) Object.assign(pts, { sleeve, miloHand, miloPos: milo.position.clone(), miloSh: limbPoint(milo.userData.rig.armL, 0, 0, 0), miloHead: milo.userData.rig.head.getWorldPosition(new THREE.Vector3()), shL: limbPoint(br.armL, 0, 0, 0), handL: handPos(br.armL), gap: new THREE.Vector3(sleeve.distanceTo(miloHand), 0, 0) });
  report(params, camera, W, H, pts);
  const dbg = debugCamera(scene, params, W, H, head, camera);
  if (dbg) return { scene, camera: dbg, post: { grain: 0, vignette: 0 } };
  live = liveBake(renderer, scene, camera, W, H, { bokeh: { focus: camera.position.distanceTo(head), aperture: 0.0012, maxblur: 0.01 }, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 } });
  return {
    scene: live.scene, camera: live.camera, post: { grain: 0.06, vignette: 0.55 }, exposure: params.exp ?? 1.25,
    update() { live.frame(t, setState, 1); },
  };
}
