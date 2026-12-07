// Thumbnail wrapper (Part 4 cover, "Never Dark"): one of Part 4's scenes (scenes/ep04/<params.shot>.js, imported
// unchanged) at one of its own stills, seen through a thumbnail camera. A local three.js render, not AI output.
// Used only by series/dont-open-the-door/ep04/thumbnail/make_thumbnail.py (its docstring has the exact commands).
//
// Everything in the picture comes from the ep04 scene as it is when this runs: the set, the figures, the slide, the
// lights and the bake. The scenes' own still-mode params already move the camera ('cam', 'look', 'fov'); this wrapper
// adds the one thing they can't: a vertical LENS SHIFT (params.thumbShift, a fraction of the frame height, as Part 3's
// part3-freeze.js), through camera.setViewOffset(W, H, 0, thumbShift * H, W, H) on the scene's one camera (the job's
// camera, the one the bake renders with): the lens axis, the perspective and the verticals stay exactly as they are and
// the frame slides (negative = the picture moves down, so what is above it shows). No lights are added and nothing in
// the scene changes. With no thumbShift the result is exactly the scene's own still for the same params (bit for bit).
// The scenes' REPORT pixel positions are for the unshifted frame: add -shiftPx (printed in the THUMB line) to their y.
//
//   params.shot         'S15' | 'S08' | 'S01' | 'S09'   the ep04 scene (only these four: the cover concepts)
//   params.thumbShift   number   vertical lens shift (fraction of H); 0 = none
//   (every other param goes to the scene as is: tag, cam, look, fov, report, ...)
import S01 from '../ep04/S01.js';
import S08 from '../ep04/S08.js';
import S09 from '../ep04/S09.js';
import S15 from '../ep04/S15.js';

const SHOTS = { S01, S08, S09, S15 };

export default async function (ctx) {
  const { W, H, params } = ctx;
  const shot = SHOTS[params.shot];
  if (!shot) throw new Error(`part4 thumb: params.shot must be one of ${Object.keys(SHOTS).join(', ')}`);
  const { shot: _s, thumbShift: _t, ...rest } = params;
  const job = await shot({ ...ctx, params: rest });
  const shift = +params.thumbShift || 0;
  if (shift) { job.camera.setViewOffset(W, H, 0, shift * H, W, H); job.camera.updateProjectionMatrix(); }
  if (params.report) console.error('THUMB ' + JSON.stringify({ shot: params.shot, shift, shiftPx: Math.round(shift * H * 1080 / W),
    note: "the scene's REPORT px are for the unshifted frame: add -shiftPx to their y" }));
  return job;
}
