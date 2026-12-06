// Part 4 look test: THE LAUNDROMAT and its SHADOWLESS LOOK (local three.js storyboard mockup, not AI output).
// tags: wide (S13's high corner), floor-hand (S09: Brody's hand and lifted slide over the floor), two-shot (S11: Milo in a
// chair, Brody cross-legged on the table, the lit drums behind). Output names are renamed LOOK-*.png by the caller.
// params: env, hemi, key (the rig's three levels), exposure, cast (true: the same rig WITH a shadow-casting key, the
// "what it would look like with shadows" comparison), tone ("aces": the comparison curve), cam / look / fov overrides,
// report (screen positions of the heads, the door and the outlet on stderr).
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { V, makeBrodyP3, standAt } from '../../lib/ep03-set.js';
import { shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { makeLaundromat, laundromatLight, LAUND_LOOK, SPOTS_L, LAUND, p4State, sitOnSeat, brodyOnTable, brodyFloorHand, mkCam } from '../../lib/ep04-set.js';

const P = (p, k, d) => (p[k] !== undefined ? p[k] : d);
const v3 = (a) => (Array.isArray(a) ? V(...a) : a.clone());

export const LOOK_CAMS = {
  wide: { pos: [3.4, 11.6, -25.2], look: [-3.0, 0.0, -7.8], fov: 64, beat: 'B12', wild: true },
  'floor-hand': { offLocal: [3.7, 0.8, 6.0], fov: 46, beat: 'B09' },
  'two-shot': { pos: [-4.8, 4.6, -7.0], look: [1.0, 3.6, -19.2], fov: 52, beat: 'B10' },
};

export default async function ({ W, H, params, renderer }) {
  const tag = params.as || params.tag || 'wide';   // params.as: the staging to use under another output tag (the comparison renders)
  const C0 = LOOK_CAMS[tag]; if (!C0) throw new Error('look-laundromat: unknown tag ' + tag);
  const rep = { tag };
  const scene = new THREE.Scene();
  const s = p4State(C0.beat, 1.0);
  const L4 = makeLaundromat(s); scene.add(L4);
  if (C0.wild) L4.userData.wildBack(true);   // S13: shot through the back wall (a wild wall, hidden for this setup only)
  const milo = makeMilo(), brody = makeBrodyP3({ sandals: true });
  scene.add(milo, brody);
  if (tag === 'wide') {
    standAt(milo, SPOTS_L.middle, Math.PI - 0.5);                 // in the middle of the floor, turning on the spot toward the door
    milo.userData.rig.head.rotation.y = 0.25;
    brodyOnTable(brody);                                   // at the table, thumbing his phone
    brody.userData.rig.armR.rotation.set(-1.1, 0, 0.25); brody.userData.rig.armL.rotation.set(-1.1, 0, -0.25); brody.userData.rig.head.rotation.x = 0.35;
  } else if (tag === 'two-shot') {
    sitOnSeat(milo, { x: SPOTS_L.miloChair.pos.x, z: SPOTS_L.miloChair.pos.z, yaw: SPOTS_L.miloChair.yaw, seatY: 2.0, lean: 0.08 });
    milo.userData.rig.head.rotation.y = -0.1;
    milo.userData.rig.armL.rotation.set(-0.9, 0, -0.1); milo.userData.rig.armR.rotation.set(-0.9, 0, 0.1);
    brodyOnTable(brody);
    brody.userData.rig.armR.rotation.set(-1.1, 0, 0.42); brody.userData.rig.armL.rotation.set(-0.1, 0, -0.02); brody.userData.rig.head.rotation.set(0.12, 0.12, 0);
  } else {
    milo.visible = false;
    brodyFloorHand(brody, { pos: v3(P(params, 'spot', SPOTS_L.floorHand.toArray())), yaw: P(params, 'yaw', SPOTS_L.floorHandYaw), bend: P(params, 'bend', 1.3), lift: P(params, 'lift', 0.45), side: P(params, 'side', 0.35),
      hand: params.handAt ? v3(params.handAt) : null });
  }
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  let camPos, camLook;
  if (C0.offLocal) {   // floor-hand: framed on the hand and the lifted slide
    const r = brody.userData.rig, hand = r.armR.localToWorld(V(0, -1.75, 0)), foot = r.legL.localToWorld(V(0, -2.0, 0.1));
    camLook = hand.clone().lerp(foot, 0.5).setY(0.5).add(v3(P(params, 'lookShift', [0, 0, 0])));
    const yaw = brody.rotation.y, o = P(params, 'offLocal', C0.offLocal), f = V(Math.sin(yaw), 0, Math.cos(yaw)), l = V(Math.cos(yaw), 0, -Math.sin(yaw));
    camPos = camLook.clone().addScaledVector(l, o[0]).add(V(0, o[1], 0)).addScaledVector(f, o[2]);
    rep.hand = hand.toArray().map((x) => +x.toFixed(2)); rep.foot = foot.toArray().map((x) => +x.toFixed(2));
  } else { camPos = v3(P(params, 'cam', C0.pos)); camLook = v3(P(params, 'look', C0.look)); }
  const camera = mkCam(W, H, camPos, camLook, P(params, 'fov', C0.fov));
  rep.cam = { pos: camPos.toArray().map((x) => +x.toFixed(2)), look: camLook.toArray().map((x) => +x.toFixed(2)) };
  const lt = laundromatLight(renderer, scene, { env: P(params, 'env', LAUND_LOOK.env), hemi: P(params, 'hemi', LAUND_LOOK.hemi), key: P(params, 'key', LAUND_LOOK.key),
    envOpts: params.envOpts || {}, tone: P(params, 'tone', LAUND_LOOK.tone) });
  if (params.cast) {   // comparison only: a normal ceiling key WITH shadows (what this room must never look like)
    const d = new THREE.DirectionalLight(0xffffff, P(params, 'castI', 3.2)); scene.environmentIntensity *= 0.55; d.position.set(2, 20, 6); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); d.shadow.camera.updateProjectionMatrix(); d.shadow.bias = -0.0005;
    d.position.set(2, 30, -4); d.target.position.set(0, 0, -11); scene.add(d, d.target);
    scene.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !o.isInstancedMesh && new THREE.Box3().setFromObject(o).max.y < 9.5; } });   // not the ceiling
    lt.finish = ((f) => () => { const keep = d.castShadow; f(); d.castShadow = keep; })(lt.finish);
  }
  lt.finish();
  if (params.report) {
    rep.px = pixels(camera, W, H, { milo: milo.visible ? milo.userData.rig.head.getWorldPosition(V()) : null, brody: brody.userData.rig.head.getWorldPosition(V()), door: V(0, 4, 0), outlet: LAUND.outlet });
    console.error('REPORT ' + JSON.stringify(rep));
  }
  const focus = tag === 'floor-hand' ? camLook : tag === 'two-shot' ? brody.userData.rig.head.getWorldPosition(V()) : null;
  return shotBake(renderer, scene, camera, W, H, { focus, aperture: P(params, 'ap', tag === 'floor-hand' ? 0.0012 : 0.0004), maxblur: 0.008,
    exposure: P(params, 'exposure', LAUND_LOOK.exposure), bloom: LAUND_LOOK.bloom, post: { grain: 0.04, vignette: P(params, 'vig', 0.1) } });
}
