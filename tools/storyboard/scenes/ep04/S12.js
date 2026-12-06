// S12 (Part 4 "Never Dark", B11 'Across the street, our window goes dark.' / 'It's free.' 0:42.47): through the
// laundromat's front window, over Milo's shoulder: his left palm flat on the glass at frame right, his dark sleeve and
// shoulder at the edge (only that much of him), and across the black street the apartment building's dark front (the flat
// far backdrop, lib/ep04-set.js STREET_VIEW_LAUND) with one window glowing faintly yellow: theirs, the propped flashlight.
// On 'dark' it goes out: one cut, no flicker; 'It's free.' over the dark building. A local three.js storyboard mockup (not
// AI output, not a final frame). Light: 'laundromat' (the shadowless rig) inside; the street view is a self-lit backdrop.
// FRAMES (params.tag):
//   ''     S12.png      B11 t 1.0: the building's dark front, their window faintly yellow; Milo's palm on the glass.
//   'end'  S12-end.png  B11 t 3.2 (after 'dark', under 'It's free.'): the same frame, their window black.
// CAMERA below. params: cam / look / fov overrides, t, report.
import * as THREE from 'three';
import { LAUND, STREET_VIEW_LAUND, aimLimbP4 } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeMiloL, plantLegs, standAt, pixels, layoutL, screenBox, V } from '../../lib/ep04-shots-laund.js';

export const CAMERA = { pos: [6.2, 5.0, -8.0], target: [1.0, 9.0, 62.0], fov: 38, label: 'S12' };
export const TAGS = { '': { beat: 'B11', t: 1.0 }, end: { beat: 'B11', t: 3.2 } };
const WIN_GLOW = 'APT_WINDOW_FAR';

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S12: unknown tag ' + tag);
  const t = P(params, 't', T.t);
  const { s, scene, L4, lt } = laundBase(renderer, 'S12', T.beat, t);
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { aptWindow: s.aptWindow, windowOut: s.windowOut, clock: s.clock } };
  // Milo at the window, facing out, his left palm flat on the glass (only his shoulder, sleeve and hand in frame)
  const milo = makeMiloL(); scene.add(milo);
  standAt(milo, v3(P(params, 'milo', [2.8, 0, -0.85])), P(params, 'miloYaw', 0.0));
  const mr = milo.userData.rig;
  plantLegs(milo, [mr.legR, mr.legL]);
  // the palm flat on the glass: the hand's centre an arm's length from the shoulder, up and a little out, just inside the pane
  milo.updateMatrixWorld(true);
  const sh = mr.armL.getWorldPosition(V()), L = 1.9, dx = P(params, 'palmDx', 0.55), dz = P(params, 'palmZ', -0.32) - sh.z;
  const palm = sh.clone().add(V(dx, Math.sqrt(Math.max(0, L * L - dx * dx - dz * dz)), dz));
  aimLimbP4(mr.armL, palm); mr.head.rotation.set(-0.12, 0.1, 0);
  milo.updateMatrixWorld(true);
  const glow = L4.getObjectByName(WIN_GLOW);
  const pts = { aptWindow: V(STREET_VIEW_LAUND.aptWindow.x, STREET_VIEW_LAUND.aptWindow.y, STREET_VIEW_LAUND.z), palm: mr.armL.localToWorld(V(0, -1.85, 0)),
    shoulder: mr.armL.getWorldPosition(V()), winFrameL: V(LAUND.window.x1, 6, 0), winFrameR: V(LAUND.window.x0, 6, 0) };
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', CAMERA.fov), W / H, 0.05, 200); c.position.copy(v3(P(params, 'cam', CAMERA.pos))); c.lookAt(v3(P(params, 'look', CAMERA.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  if (params.report) {
    rep.glowVisible = glow ? glow.visible : null;
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, ['aptWindow', 'palm']);
    rep.miloBox = screenBox(camera, [milo], W, H);
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.aptWindow, ap: P(params, 'ap', 0.0002), vig: P(params, 'vig', 0.22) });
}
