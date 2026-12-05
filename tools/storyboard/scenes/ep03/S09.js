// S09 (Part 3; B08): daylight. Brody limbos out from under its frozen arm, then the punch-in on its too-small blazer.
// A local three.js storyboard mockup / animation (not AI output, not a final frame).
// FIX 1 (approved, step 4): re-blocked so the monster stays frame RIGHT, as in S08 (the step-3 lens sat west of the
//   line, in the kitchen corner, and flipped it to frame left). The lens is now EAST of the line (x -6.6): high (8.9, just
//   under the ceiling) on the far side of the living room, south of the couch, looking west across his spot. Its frozen
//   reach comes in from frame RIGHT (the navy sleeve, the too-short cuff, the bare forearm, the hand; its hanging right
//   arm and blazer at the right edge; its head is above frame right). Brody is frame left: he bends back from the knees
//   and slides out from under the hand to frame LEFT and toward the lens (sideways first, into the open floor, then back
//   along the floor; both sandals on the floor, riding up on toes / heels as the shins tip), turning his front to the lens
//   as he comes up, so his grin reads at 3/4 (50 degrees off the lens) when he squints up at it. The couch's end is a dark
//   foreground at the bottom right. No limb of his comes near it: a gap of air every frame (whole figures >= 0.9 in 3D,
//   hand to Brody >= 67 px at 1080; report 'frames'), and he clears the kitchen chair (>= 0.077), the lamp and the wall.
// FIX 4 (approved, step 4; S09b): the punch-in on 'small' is a tighter rendered lens on the same (east) side, lower and
//   closer, under the reach: the bare putty-gray forearm past the too-short navy cuff (its left, reaching) in the SAME
//   frame as the strained closure and its three tiny brass buttons (all three and the forearm ray-cast visible, reported;
//   the buttons at y ~1050, above the caption band).
// SCREEN DIRECTION: the lens stays east of the monster-Brody line (as S08): the monster frame right, Brody frame left;
//   he exits frame-left-ward. S10 is on the lens axis (neutral).
// LIGHT 'day': the key in from the bare window (west), aimed on it (REF head-day: intensity 42, hemi 0.38, k 0.3). This
//   lens looks INTO that light, so two soft camera-side fills (no visible source, no shadow): one on Brody's path, one
//   narrow on its reach (so the hand never goes to silhouette); the couch in the foreground stays dark.
// ANIMATION PLAN (local frames, 30 fps; LIMBO below holds every key):
//   S09a (64 f, B08 -0.0033-2.13; episode f695-758): locked off (a comedy beat). f0 the cut on action, about a third into
//     the limbo (from S08's frozen B07 pose): he is already bending back, his arms coming in. Lean peaks 0.56 rad at f7.5
//     (S09.png = f8; shins tipped 0.62 of it), arms in close (the chair is at his left); the sideways slide (1.4 toward the
//     lens) leads (80% by f7, done f13), the backward slide (1.15) trails (done f15); upright by f14.5, overshoot (chest
//     out, 0.04 rad) at f17, settled by f22 (0.25 s). His body turns 0.85 rad toward the lens, mostly as he rises (f8-15).
//     S09-end.png = f15 (up, out from under it, looking up at it). f16 'Bro.' (23.69): the squint lands: a chin jut (the
//     head drops 0.06 rad in 1 f, then settles 0.02 back) and a sassy 0.09 rad head tilt; he is dead still on f15 (the
//     frame before the line) apart from the settle. Idle breathing from f24 (0.022 bob, 0.018 nod, 3.2 s). "jacket's"
//     (24.738 = f47): his eyes run down it (an up-tick f41-44, the anticipation, then down onto the blazer, landing f47);
//     f52-58 back up to its head. Sub-frames: 4 on f0-f14 (the limbo), 2 on f15-f22 (the settle) and f41-f58 (the look).
//   S09b (27 f, B08 2.13-3.03; episode f759-785): the snap punch-in on 'small' (f0); locked off; NOTHING moves (the monster
//     is frozen in the light; Brody is out of this frame). f10 the bwomp: no picture change. S09-punch.png = f0. 1 sub-frame.
//   The monster: poseGuest(frame0 / 30 + t) every sub-frame (frozen: guestAtMiloDoor).
// params: { tag: '' | 'end' | 'punch', t, segment, seg, cam, look, fov, key, hemi, fill, exposure, report ('frames' adds the
//   per-frame clearance table) }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, brodyHeadPoints } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, screenGapPx, clearance3D } from './s0110-stage.js';
import { poseGuest } from '../../lib/ep03-guest-pose.js';
import { segOf, g3Bake, subsF, keysF, limboBrody, surfacePts, minDist, F, FPS } from '../../lib/ep03-anim-g3.js';

// FIX 1 lens: east of the line, high, south of the couch, looking west across his spot
export const S09_VIEW = { pos: [3.4, 8.9, 5.9], target: [-6.3, 4.4, 4.9], fov: 76 };
// FIX 4 punch lens (S09b): closer and lower on the same (east) side, under the reach: the closure and the left forearm
export const S09_PUNCH = { pos: [-2.5, 6.6, 7.3], target: [-5.7, 5.4, 0.0], fov: 42 };
export const CAMERA = { pos: S09_VIEW.pos, target: S09_VIEW.target, fov: S09_VIEW.fov, punch: S09_PUNCH,
  label: 'daylight side-on (fix 1): the monster frame right, frozen; Brody limbos out under its reach to frame left and squints up at it; the punch-in on the too-small blazer (fix 4)' };
const STILL_F = { '': 8, end: 15, punch: 0 };

// The limbo plan (local S09a frames; S09b continues it at f64+). Values: lean (rad, body back), slide (0..1 of the
// path), yaw (body), arms [x (> 0 back), z (open)], look (head back), headYaw (toward it), headRoll (the sassy tilt).
export const LIMBO = {
  back: 1.15, side: 1.4,                            // the slide: back along his facing and toward the lens (the lean takes his head further)
  sideK: keysF([[0, 0.14, 0.07], [7, 0.8, 0.05], [13, 1, 0]]),   // the sideways part goes first (into the open floor, off the chair and the lamp)
  kneeK: 0.62,                                       // shins tip forward by 0.62 of the lean (a limbo, not a fall)
  lean: keysF([[0, 0.22, 0.055], [7.5, 0.56, 0], [14.5, 0.0, -0.052], [17, -0.04, 0], [22, 0, 0]]),
  slide: keysF([[0, 0.04, 0.02], [7.5, 0.28, 0.055], [15, 1, 0]]),  // the backward part (along his B07 facing)
  yaw: keysF([[0, -0.15, -0.02], [8, -0.4, -0.05], [15, -0.85, 0], [22, -0.85, 0]]),   // added to his B07 facing (pi + 0.12): toward the lens
  arms: [keysF([[0, -0.2, -0.03], [7.5, -0.55, 0], [15, -0.1, 0.01], [19, -0.04, 0], [24, 0, 0]]),
    keysF([[0, 0.28, -0.02], [7.5, 0.12, 0], [15, 0.1, 0], [24, 0.06, 0]])],
  look: keysF([[0, 0.32, 0], [8, 0.3, 0], [13, 0.34, 0.005], [15, 0.36, 0], [16, 0.30, 0], [18, 0.32, 0],
    [41, 0.32, 0], [44, 0.36, 0], [47, 0.1, 0], [52, 0.1, 0], [58, 0.32, 0], [64, 0.32, 0]]),
  headYaw: keysF([[0, 0.05, 0], [14, 0.15, 0], [41, 0.15, 0], [47, 0.1, 0], [52, 0.1, 0], [58, 0.15, 0]]),
  headRoll: keysF([[0, 0, 0], [13, 0, 0], [16, 0.09, 0], [18, 0.08, 0]]),
  hipRoll: () => 0,
  breathFrom: 24, breathRate: 3.2,
};

export default async function ({ W, H, params, renderer }) {
  const sg = segOf(params, 'S09');
  const tag = params.tag || '';
  const punch = sg.anim ? sg.id === 'S09b' : tag === 'punch';
  const F0 = punch ? 759 : 695;
  const tStill = params.t ?? F(STILL_F[tag] ?? 8);
  const s = setupStateP3('S09', { beat: 'B08', t: (punch ? 2.13 : -0.0033) + tStill });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const st = stageMiloDoor(scene, { W, H });
  const rg = st.guest.userData.rig;
  // his plan in world terms: from his B07 spot, back along his facing (away from it) and a little toward the lens
  const yaw0 = st.brody.rotation.y, fwd = V(Math.sin(yaw0), 0, Math.cos(yaw0)), side = V(-fwd.z, 0, fwd.x);
  const PL = { ...LIMBO, from: st.spot.clone(), to: st.spot.clone().addScaledVector(fwd, -LIMBO.back).addScaledVector(side, LIMBO.side),
    yaw: (t) => yaw0 + LIMBO.yaw(t), arms: (t) => [LIMBO.arms[0](t), LIMBO.arms[1](t)] };
  // S09b runs on from S09a's clock (Brody keeps breathing out of frame)
  const tB = (tt) => (punch ? F(64) : 0) + tt;
  // one-piece legs: tipping them forward for the limbo dips the sandal corners below the floor, so he rides up on them
  // (onto his toes / heels, as a limbo is done): lift = the legs' rest low point minus their low point now (no breath)
  const legsMinY = () => { let m = Infinity; const rb = st.brody.userData.rig; for (const leg of [rb.legL, rb.legR]) leg.traverse((o) => { if (!o.isMesh) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox;
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) m = Math.min(m, V(x, y, z).applyMatrix4(o.matrixWorld).y); }); return m; };
  const PL0 = { ...PL, breathFrom: 1e9 };
  limboBrody(st.brody, { ...PL0, lean: () => 0 }, 0); const restY = legsMinY();
  // his feet: the two parts of the slide on their own clocks (limboBrody's single lerp is overridden here)
  const place = (t) => { const p = st.spot.clone().addScaledVector(fwd, -LIMBO.back * LIMBO.slide(t)).addScaledVector(side, LIMBO.side * LIMBO.sideK(t));
    st.brody.position.x = p.x; st.brody.position.z = p.z; st.brody.updateMatrixWorld(true); };
  const pose = (tt) => {
    poseGuest(st.guest, F0 / 30 + tt);
    st.brodyPose({ hug: 0, look: 0 });
    limboBrody(st.brody, PL0, tB(tt)); place(tB(tt));
    const lift = Math.max(0, restY - legsMinY());
    limboBrody(st.brody, PL, tB(tt)); place(tB(tt));
    if (lift > 0) { st.brody.position.y += lift; st.brody.updateMatrixWorld(true); }
  };
  pose(tStill);
  const gp = guestPointsP3(st.guest);
  const btn = (() => { const bb = new THREE.Box3(); for (const o of [].concat(rg.buttons || [])) if (o && o.isObject3D) bb.expandByObject(o);
    return bb.isEmpty() ? gp.hips.clone().add(V(0, 1.6, 0.6)) : bb.getCenter(V(0, 0, 0)); })();
  const view = punch ? S09_PUNCH : S09_VIEW;
  const camera = mkCam(W, H, P(params, 'cam', view.pos), P(params, 'look', view.target), P(params, 'fov', view.fov));
  // the left cuff / forearm (the reaching arm: the too-short sleeve)
  let cuff = null, fa = null;
  rg.armL.traverse((o) => { if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const sz = o.geometry.boundingBox.getSize(V(0, 0, 0));
    if (Math.abs(sz.x - 0.84) < 0.03 && sz.y < 0.1) cuff = o; if (Math.abs(sz.x - 0.58) < 0.03 && sz.y > 0.8 && sz.y < 1.2) fa = o; });
  const cen = (o) => (o ? new THREE.Box3().setFromObject(o).getCenter(V(0, 0, 0)) : null);
  const keyAt = punch ? btn.clone().lerp(cen(fa) || btn, 0.4) : gp.head.clone().lerp(gp.hips, 0.4);
  const L = lightState(renderer, scene, apt, 'day', { at: keyAt, intensity: P(params, 'key', 42), hemi: P(params, 'hemi', 0.38), k: 0.3 });
  L.finish();
  // the camera-side fill: soft, warm-neutral, no shadow, no visible source (the lens looks into the window light)
  const fillI = P(params, 'fill', punch ? 6 : 20);
  if (fillI > 0) {
    const f = new THREE.SpotLight(0xf1ece4, fillI, 0, punch ? 0.5 : 0.36, 1, 1.0);
    // aimed on his path (between his B07 spot and where he comes up), narrow enough to leave the couch in the foreground dark
    f.position.copy(camera.position).add(V(0, 1.2, 0)); f.target.position.copy(punch ? btn : st.spot.clone().add(V(0.8, 4.4, 0.8)));
    f.castShadow = false; scene.add(f); scene.add(f.target); f.target.updateMatrixWorld(true);
    if (!punch) {   // and one on its reach (the hand, forearm and sleeve against the bright window), so it never goes to silhouette
      const g = new THREE.SpotLight(0xf1ece4, P(params, 'fillArm', 16), 0, 0.2, 1, 1.0);
      g.position.copy(f.position); g.target.position.copy(gp.tipL.clone().lerp(cen(cuff) || gp.tipL, 0.55));
      g.castShadow = false; scene.add(g); scene.add(g.target); g.target.updateMatrixWorld(true);
    }
  }
  const focus = punch ? btn.clone().lerp(cen(cuff) || btn, 0.5) : () => brodyHeadPoints(st.brody).centre.clone().lerp(gp.tipL, 0.35);
  const rep = { seg: punch ? 'S09b' : 'S09a', still: !sg.anim, t: tStill, light: s.light };
  if (params.report) {
    const bh = brodyHeadPoints(st.brody);
    const ray = new THREE.Raycaster(), meshes = [];
    scene.traverse((o) => { if (!o.isMesh) return; for (let q = o; q; q = q.parent) if (!q.visible) return; if (o.material && o.material.transparent && o.material.opacity < 0.05) return; meshes.push(o); });
    const under = (o, root) => { for (let q = o; q; q = q.parent) if (q === root) return true; return false; };
    const seen = (obj, p) => { if (!obj) return null; const d = p.clone().sub(camera.position), Ld = d.length(); ray.set(camera.position, d.normalize()); ray.far = Ld + 0.5; const h = ray.intersectObjects(meshes, false)[0]; return h && under(h.object, obj) ? 1 : 0; };
    const faPts = fa ? [0.2, 0.5, 0.8].map((k) => V(0, fa.geometry.boundingBox.min.y + k * (fa.geometry.boundingBox.max.y - fa.geometry.boundingBox.min.y), 0.29).applyMatrix4(fa.matrixWorld)) : [];
    Object.assign(rep, { gapPx: +screenGapPx(camera, W, H, st.guest, 'L', st.brody).toFixed(1), gap3D: +clearance3D(st.guest, 'L', st.brody).min.toFixed(3),
      brody: st.brody.position.toArray().map((x) => +x.toFixed(2)),
      seen: { buttons: (rg.buttons || []).map((b) => seen(b, b.getWorldPosition(V(0, 0, 0)))), cuff: seen(cuff, cen(cuff)), forearm: faPts.map((p) => seen(fa, p)) },
      px: pixels(camera, W, H, { brodyHead: bh.centre, brodyFace: bh.face, head: gp.head, peep: gp.peephole, tipL: gp.tipL, btn, cuff: cen(cuff), forearm: cen(fa), hips: gp.hips }) });
    if (params.report === 'frames' && !punch) {
      // every frame of S09a: the whole-figure 3D gap (Brody's meshes vs its meshes) and the hand-to-Brody screen gap
      const G = surfacePts(st.guest, 0.15), rows = [];
      let worst3 = Infinity, worstPx = Infinity, worstSet = Infinity, worstMesh = Infinity, worstMeshName = ''; const OB = apt.userData.obstacles || {};
      // the real furniture near his path (each mesh's own oriented box, not the room's coarse obstacle AABBs)
      const near = []; { const c = st.spot.clone().add(V(0, 0, 1.5)); apt.traverse((o) => { if (!o.isMesh) return; for (let q = o; q; q = q.parent) if (!q.visible) return;
        const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(V()); if (Math.max(sz.x, sz.y, sz.z) > 6 || bb.distanceToPoint(c) > 4.5) return;
        let nm = o.name || ''; for (let q = o.parent; q && !nm; q = q.parent) nm = q.name || ''; if (/CHAIR|LAMP|PLANT|KITCHEN|COUCH|TABLE/i.test(nm)) near.push([nm, surfacePts(o, 0.12)]); }); }
      for (let f = 0; f < 64; f++) {
        pose(F(f));
        const BP = surfacePts(st.brody, 0.15), d3 = minDist(BP, G), px = screenGapPx(camera, W, H, st.guest, 'L', st.brody);
        let dSet = Infinity, setName = ''; for (const [nm, bx] of Object.entries(OB)) for (const p of BP) { const d = bx.distanceToPoint(p); if (d < dSet) { dSet = d; setName = nm; } }
        let minY = Infinity; for (const p of BP) { if (10 - p.z < dSet) { dSet = 10 - p.z; setName = 'southWall'; } minY = Math.min(minY, p.y); }
        worstSet = Math.min(worstSet, dSet);
        let dM = Infinity, mName = ''; for (const [nm, pts] of near) { const d = minDist(BP, pts); if (d < dM) { dM = d; mName = nm; } }
        if (dM < worstMesh) { worstMesh = dM; worstMeshName = mName + ' f' + f; }
        worst3 = Math.min(worst3, d3); worstPx = Math.min(worstPx, px);
        const r = st.brody.userData.rig, faceDir = V(0, 0, 1).applyQuaternion(r.head.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
        const toCam = camera.position.clone().sub(brodyHeadPoints(st.brody).centre).setY(0).normalize();
        const hc = brodyHeadPoints(st.brody).centre, hp = hc.clone().project(camera);
        rows.push([f, +d3.toFixed(2), +px.toFixed(0), Math.round(Math.acos(Math.max(-1, Math.min(1, faceDir.dot(toCam)))) * 180 / Math.PI), hc.toArray().map((x) => +x.toFixed(2)), [Math.round((hp.x + 1) / 2 * 1080), Math.round((1 - hp.y) / 2 * 1920)], setName, +dSet.toFixed(2), +minY.toFixed(3), mName, dM === Infinity ? 9 : +dM.toFixed(2)]);
      }
      Object.assign(rep, { frames: rows, worst3D: +worst3.toFixed(3), worstPx: +worstPx.toFixed(1), worstSet: +worstSet.toFixed(2), worstMesh: worstMesh === Infinity ? '>1.2' : +worstMesh.toFixed(3), worstMeshName, nearNames: [...new Set(near.map((n) => n[0]))] });
      pose(tStill);
    }
    console.error('REPORT ' + JSON.stringify(rep));
  }
  const exposure = P(params, 'exposure', punch ? 1.0 : 0.95);
  if (!sg.anim) return bake(renderer, scene, camera, W, H, { focus: typeof focus === 'function' ? focus() : focus, exposure });
  return g3Bake(renderer, scene, camera, W, H, { focus, exposure, setState: pose, subs: punch ? () => 1 : subsF([[0, 14, 4], [15, 22, 2], [41, 58, 2]]) });
}
