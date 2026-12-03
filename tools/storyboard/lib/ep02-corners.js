// Screen-corner reports for the edit's tracked phone overlays (Part 2, step 5).
//
// printCorners(params, { fps, subs, setState, corner, t0 }) prints one stderr line
//   CORNERS {"size":[1080,1920],"order":"TL,TR,BR,BL","frames":[[[x,y]x4], ...]}
// when params.corners is set (any render size: the corners are always in 1080x1920 pixels). Each frame's corners are
// the mean over that frame's motion-blur sub-frames (the same 180-degree shutter as anim-g4 liveBake.frame, sub-frame
// k of n at t + ((k + 0.5) / n - 0.5) * 0.5 / fps), so the overlay sits on the blurred screen the clip shows.
// `corner(sx, sy)` returns the world position of the lit glass corner (sx, sy in {-1, 1}; +x = screen right, +y = screen
// top, as the phone's UI is drawn). `camera` projects it. Rendering is untouched: this only reads the pose.
import * as THREE from 'three';

export function printCorners(params, { fps, subs, setState, corner, camera, t0 = 0 }) {
  if (!params.corners) return;
  const n = Math.round((params.dur ?? 1) * fps), all = [];
  const P = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (let f = 0; f < n; f++) {
    const m = Math.max(1, subs ? subs(f) : 1), acc = P.map(() => [0, 0]);
    for (let k = 0; k < m; k++) {
      setState(f / fps + ((k + 0.5) / m - 0.5) * 0.5 / fps);
      camera.updateMatrixWorld(true);
      P.forEach(([sx, sy], i) => {
        const p = corner(sx, sy).clone().project(camera);
        acc[i][0] += (p.x + 1) / 2 * 1080 / m; acc[i][1] += (1 - p.y) / 2 * 1920 / m;
      });
    }
    all.push(acc.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]));
  }
  console.error('CORNERS ' + JSON.stringify({ size: [1080, 1920], order: 'TL,TR,BR,BL', frames: all }));
  setState(t0);
}

export { THREE };
