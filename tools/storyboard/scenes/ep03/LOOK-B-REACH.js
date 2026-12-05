// LOOK-B-REACH (Part 3 look test, NOT a shot): 6:00 AM, gray-gold dawn. The Late Guest has stepped out of Milo's open
// bedroom doorway (the open door and the dark room behind it) and stands stooped under the living-room ceiling, its long
// straight arm out, the three-fingered hand frozen about an inch (0.09-0.1 units) off Brody's cheek, NOT touching.
// Brody in the foreground, facing the lens, eyes wide, not turning round. Local three.js render (makeGuestHero), not AI.
// STAGING NOTE: a 3.0-wide interior door can't pass its 4.6-wide shoulders, so a reach THROUGH the doorway either
//   clips the jamb or needs Brody closer than its ~5.9-unit straight arm allows; here it has just stepped out. The
//   arm is straight (one aimLimb), so the figure is walked along the approach line (bisection) until the arm just
//   reaches, then the aim is pushed out until the CLOSEST fingertip sits `gap` off his head (report: gaps, all > 0).
// params.mode: 'behind' (default: the Guest behind Brody's right shoulder, camera from the living-room window corner,
//   so the hand sits between them on screen) | 'face' / 'flee' (earlier stagings, kept for reference: they clip or
//   frame badly; see NOTES.md).
// LIGHT: one key = the low sun through the living-room window's half-closed blinds (gray-gold slats on Brody's face
//   and the hand), plus the dark ambient's faint cold fill and the bedroom window's faint dawn glow behind the Guest.
// params: mode, cam, look, fov, gx, gz, gyaw, gyawOff, hips, head, gap, bx, bz, byaw, bhead, sun, sunOff, sunFrom,
//   sunAt, sunA, rim, fill, hemi, exposure, top ([cx, cz, half]: debug top view), report
import * as THREE from 'three';
import { makeGuestHero, makeBrody, setFace, FACE_VARIANTS, guestFingertip, curlGuestFingers } from '../../lib/figures.js';
import { setupState } from '../../lib/ep02v2-set.js';
import { setV2, darkLook, shotBake, pixels } from '../../lib/ep02v2-s0813.js';
import { openBedroom, bowGuest, reachTo, dawnWindowLight, bedroomWindowLight, debugTop, V } from './look-set.js';

const MODES = {
  behind: { brody: [-5.6, 3.6], byaw: -0.72, bhead: -0.22, blean: 0.03, approach: [-0.19, -0.98], gyawOff: 0.05, side: 'L', cheek: -1, cheekSide: -1, cam: [-11.4, 2.6, 9.4], look: [-5.2, 5.5, 0.0], fov: 60, sun: 100, sunOff: [0, 0.35, -1.0], hemi: 0.2, rim: 40, exposure: 1.25 },
  face: { brody: [-6.3, 3.6], byaw: Math.PI + 0.1, bhead: -0.55, blean: -0.1, gz: -3.0, gx: -6.9, side: 'L', cheek: 0, cam: [-2.4, 5.0, 7.6], look: [-6.4, 5.7, 0.4] },
  flee: { brody: [-5.9, 2.75], byaw: 0.1, bhead: 0.12, blean: 0.1, gz: -3.75, gx: -6.75, side: 'L', cheek: 1, cam: [-4.6, 4.7, 9.6], look: [-6.2, 5.0, 0.0], fov: 58 },
};

export default async function ({ W, H, params, renderer }) {
  const M = { ...MODES[params.mode || 'behind'] };
  const s = setupState('S12', { beat: 'B20', t: 0 });
  const scene = new THREE.Scene();
  const apt = setV2(scene, s);
  openBedroom(apt, { open: params.open ?? 1.65, win: 'dawn' });
  // ---- Brody
  const brody = makeBrody({ sandals: false }); scene.add(brody);
  brody.position.set(params.bx ?? M.brody[0], 0, params.bz ?? M.brody[1]); brody.rotation.y = params.byaw ?? M.byaw;
  const br = brody.userData.rig;
  br.body.rotation.x = params.blean ?? M.blean;
  if (M.cheek === -1) { br.armR.rotation.set(0.08, 0, 0.16); br.armL.rotation.set(0.05, 0, -0.14); br.body.rotation.z = 0.03; }
  else if (M.cheek) { br.armR.rotation.set(0.5, 0, 0.15); br.armL.rotation.set(-0.6, 0, -0.1); br.legR.rotation.x = -0.35; br.legL.rotation.x = 0.3; }
  else { br.armR.rotation.set(-0.9, 0, 0.45); br.armL.rotation.set(-0.5, 0, -0.35); }
  br.head.rotation.set(-0.06, params.bhead ?? M.bhead, 0);
  setFace(brody, FACE_VARIANTS.brodyShock);
  brody.updateMatrixWorld(true);
  const bHead = br.head.getWorldPosition(V(0, 0, 0));
  // target: in front of his face ('face') or beside his left cheek ('flee'), in the head's own frame
  const facePt = (M.cheek === -1 ? V(0.66 * (M.cheekSide ?? 1), -0.04, 0.16) : M.cheek ? V(0.7, 0.0, 0.25) : V(0, -0.02, 0.63)).applyMatrix4(br.head.matrixWorld);
  // ---- the Guest: just out of the doorway, stooped under the ceiling
  const guest = makeGuestHero(); scene.add(guest);
  const r = guest.userData.rig;
  const side = M.side, arm = side === 'L' ? r.armL : r.armR;
  const curl = params.curl ?? [[0.05, 0.22, 0.32, 0.42], [0.04, 0.2, 0.3, 0.4], [0.06, 0.24, 0.34, 0.44]];
  const gapOf = () => [0, 1, 2].map((f) => { const p = guestFingertip(guest, side, f); const loc = br.head.worldToLocal(p.clone()); return (Math.hypot(loc.x, loc.z) - 0.62) * 1.1 - 0.067; });
  // clearance of the whole hand, not just the tips: every finger joint (J1-J3, the finger's centre line less its
  // half-thickness) and each tip, against his head's cylinder (+ the beanie's extra bulk above local y 0.45)
  const clearOf = () => { const fj = side === 'L' ? r.fingersL : r.fingersR, out = [];
    fj.forEach((row, f) => { row.forEach((j, k) => { if (k > 0) out.push(j.getWorldPosition(V(0, 0, 0))); }); out.push(guestFingertip(guest, side, f)); });
    return out.map((p) => { const l = br.head.worldToLocal(p.clone()); return (Math.hypot(l.x, l.z) - 0.62) * 1.1 - 0.08 - (l.y > 0.45 ? 0.06 : 0); }); };
  const out = facePt.clone().sub(bHead).setY(0).normalize();
  const want = params.gap ?? 0.1;
  let gpos = V(params.gx ?? M.gx ?? 0, 0, params.gz ?? M.gz ?? 0), gyaw = params.gyaw ?? M.gyaw ?? 0;
  if (M.approach && params.gx === undefined) { // stand it off along the approach line, turned to face him; the arm is straight, so walk it until the tip reaches
    const a = V(M.approach[0], 0, M.approach[1]).normalize();
    gpos = bHead.clone().setY(0).addScaledVector(a, 4.4);
  }
  const pose = () => {
    if (M.approach && params.gyaw === undefined) gyaw = Math.atan2(-M.approach[0], -M.approach[1]) + (params.gyawOff ?? M.gyawOff ?? 0.2);
    bowGuest(guest, { pos: gpos, yaw: gyaw, hips: params.hips ?? 0.5, head: params.head ?? 0.5, legs: 0.06 });
    r.legR.rotation.x = -0.12; r.legL.rotation.x = 0.1; // mid-step
    curlGuestFingers(guest, side, curl, { spread: 0.16 });
    if (params.wrist) (side === 'L' ? r.wristL : r.wristR).rotation.set(...params.wrist);
  };
  // iterate: aim the middle fingertip, walk the figure until the straight arm lands there, then push the aim out along
  // the head's outward normal until the CLOSEST of the three fingertips sits `gap` off his head (an inch), never inside
  let target = facePt.clone().addScaledVector(out, want), tip = null, sh = null;
  const walk = M.approach && params.gx === undefined;
  const A = walk ? V(M.approach[0], 0, M.approach[1]).normalize() : null, base = bHead.clone().setY(0);
  const place = () => { // the arm is straight: bisect the stand-off distance along the approach line until it just reaches
    if (!walk) { pose(); return reachTo(guest, side, target, { twist: params.twist ?? 0 }); }
    let lo = 1.0, hi = 9.0;
    for (let j = 0; j < 22; j++) {
      const D = (lo + hi) / 2; gpos = base.clone().addScaledVector(A, D); pose();
      const t = reachTo(guest, side, target, { twist: params.twist ?? 0 });
      const sh0 = arm.getWorldPosition(V(0, 0, 0));
      if (sh0.distanceTo(target) > sh0.distanceTo(t) + 1e-4) hi = D; else lo = D;
    }
    pose(); return reachTo(guest, side, target, { twist: params.twist ?? 0 });
  };
  for (let k = 0; k < 6; k++) {
    tip = place();
    const m = Math.min(...clearOf()); if (Math.abs(m - want) < 0.01) break;
    target.addScaledVector(out, THREE.MathUtils.clamp(want - m, -0.3, 0.3));
  }
  sh = arm.getWorldPosition(V(0, 0, 0));
  // the head turned to look along its arm at Brody; the other arm hangs
  const hp = r.head.getWorldPosition(V(0, 0, 0)), d = bHead.clone().sub(hp);
  r.head.rotation.y = params.hyaw ?? THREE.MathUtils.clamp(Math.atan2(d.x, d.z) - guest.rotation.y, -0.5, 0.5);
  guest.updateMatrixWorld(true);
  if (params.top) { const cm = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.2, 12), new THREE.MeshBasicMaterial({ color: 0xff00ff })); cm.position.copy(V(...(params.cam || M.cam))); scene.add(cm); return debugTop(scene, W, H, params.top); }
  // ---- camera
  const camera = new THREE.PerspectiveCamera(params.fov ?? M.fov ?? 50, W / H, 0.05, 100);
  camera.position.copy(V(...(params.cam || M.cam))); camera.lookAt(V(...(params.look || M.look))); camera.updateMatrixWorld(true);
  // ---- light
  const dl = darkLook(renderer, scene, { camera, at: facePt.clone(), fill: params.fill ?? 0.3, hemi: params.hemi ?? M.hemi ?? 0.12, fog: 0.008 });
  dawnWindowLight(scene, apt, { at: params.sunAt ? V(...params.sunAt) : facePt.clone().add(V(...(params.sunOff ?? M.sunOff ?? [0, 0.4, -1.2]))), from: params.sunFrom ? V(...params.sunFrom) : null, intensity: params.sun ?? M.sun ?? 170, angle: params.sunA ?? 0.42 });
  bedroomWindowLight(scene, 'dawn', { at: V(-6.6, 4, -4), intensity: params.rim ?? M.rim ?? 14 });
  dl.finish();
  const gaps = gapOf().map((g) => +g.toFixed(3));
  const minClear = +Math.min(...clearOf()).toFixed(3);
  if (params.report) console.error('REPORT ' + JSON.stringify({ tipGaps: gaps, minClear, miss: +tip.distanceTo(target).toFixed(3), gpos: [+gpos.x.toFixed(2), +gpos.z.toFixed(2)], gyaw: +gyaw.toFixed(2), reach: +sh.distanceTo(tip).toFixed(2), top: +r.head.localToWorld(V(0, 1.37, 0)).y.toFixed(2), px: pixels(camera, W, H, { face: facePt, tip, peep: r.peephole.getWorldPosition(V(0, 0, 0)), bHead, feet: guest.position }) }));
  return shotBake(renderer, scene, camera, W, H, { focus: tip, aperture: params.ap ?? 0.0006, exposure: params.exposure ?? M.exposure ?? 1.2, bloom: { strength: 0.3, radius: 0.5, threshold: 0.92 } });
}
