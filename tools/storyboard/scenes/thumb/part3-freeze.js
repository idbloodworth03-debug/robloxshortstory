// Thumbnail wrapper (Part 3 cover, "It Looks Back"): the S19 scene (scenes/ep03/S19.js, imported unchanged) at its
// freeze still, seen through a thumbnail camera. A local three.js render, not AI output.
//
// Everything in the picture comes from S19.js as it is when this runs: the set, Brody, the monster (posed by
// lib/ep03-guest-pose.js), the lights and the bake. S19.js's own still-mode params already move the camera ('cam',
// 'look', 'fov'); this wrapper adds the one thing they can't: a vertical LENS SHIFT (params.thumbShift, a fraction of
// the frame height, as Part 2's S12 'shift'), through camera.setViewOffset(W, H, 0, thumbShift * H, W, H) on S19's
// one 9:16 perspective camera: the lens axis, the perspective and the verticals stay exactly as they are and the frame
// slides (negative = the picture moves down, so the wall above it shows). No lights are added and nothing in the scene
// changes. With no thumbShift the result is exactly S19.js's still for the same params (bit for bit).
//
// How the camera is found: S19 builds one PerspectiveCamera through mkCam (aspect W/H, fov = params.fov or 50) and the
// bake re-runs camera.updateProjectionMatrix() before every render. The wrapper hooks updateProjectionMatrix while S19
// builds and keeps every 9:16 camera with that fov (the lights' shadow cameras are square, so they don't match); there
// must be exactly one. The offset is set on it after S19 returns, so S19's REPORT pixel positions are for the
// unshifted frame: add -shiftPx (printed in the THUMB line) to their y.
//
//   params.thumbShift   number   vertical lens shift (fraction of H); 0 = none
//   (every other param goes to S19.js as is: tag, cam, look, fov, report, ...)
import * as THREE from 'three';
import s19 from '../ep03/S19.js';

export default async function (ctx) {
  const { W, H, params } = ctx;
  const fov = params.fov ?? 50;
  const proto = THREE.PerspectiveCamera.prototype;
  const orig = proto.updateProjectionMatrix;
  const found = new Set();
  proto.updateProjectionMatrix = function (...a) {
    if (this.isPerspectiveCamera && Math.abs(this.aspect - W / H) < 1e-6 && Math.abs(this.fov - fov) < 1e-6) found.add(this);
    return orig.apply(this, a);
  };
  let job;
  try { job = await s19(ctx); } finally { proto.updateProjectionMatrix = orig; }
  const cams = [...found];
  if (cams.length !== 1) throw new Error(`part3-freeze: expected one ${fov} degree 9:16 camera, found ${cams.length}`);
  const shift = +params.thumbShift || 0;
  if (shift) { cams[0].setViewOffset(W, H, 0, shift * H, W, H); cams[0].updateProjectionMatrix(); }
  if (params.report) console.error('THUMB ' + JSON.stringify({ shift, shiftPx: Math.round(shift * H * 1080 / W), cameras: cams.length,
    note: "S19's REPORT px are for the unshifted frame: add -shiftPx to their y" }));
  return job;
}
