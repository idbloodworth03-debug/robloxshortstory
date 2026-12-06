// S14 (Part 4 "Never Dark", B13 from the cut on 'If' 0:53.0, and B14 from the cut on 'It' 0:58.9): Milo close, from a
// low angle (the lens at his chest height, a three-quarter from his left, the front window side), chin up, looking up at
// the glowing ceiling panels that fill the top of the frame, lit flat from everywhere (the shadowless rig: no shadow under
// his chin, none in his eye sockets); a slow push-in. B13 'If it's ever in here, it never moves again.': chin up, very still.
// B14 'It gets close. The lights come back.': his eyes go panel to panel, as if counting them (the head ticks a little).
// Where he stands is where he looked down at his own feet in S09 (B13). A local three.js storyboard mockup (not AI output,
// not a final frame). Light: 'laundromat'.
// FRAMES (params.tag):
//   ''     S14.png      B13 'If' + 0.25: the start of the push-in; chin up, eyes on the panels straight above.
//   'end'  S14-end.png  B13 end: the end of the slow push-in, the same look (closer, tighter).
//   'b14'  S14-b14.png  B14 'It' + 0.6: the second visit (the push again from its start): head ticked to another panel.
// CAMERA below (start) and CAMERA.end. params: cam / look / fov overrides, k (push 0..1), t, report.
import * as THREE from 'three';
import { LAUND } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeMiloL, plantLegs, standAt, pixels, layoutL, screenBox, wordAt, V } from '../../lib/ep04-shots-laund.js';
import { SPOTS_S09 } from './S09.js';

export const CAMERA = { pos: [4.6, 3.4, -2.9], target: [0.39, 5.39, -6.69], fov: 66, label: 'S14',
  end: { pos: [4.2, 3.45, -3.3], target: [0.0, 5.56, -7.03], fov: 60 } };
export const TAGS = { '': { beat: 'B13', t: wordAt('B13', 'If') + 0.25, k: 0 }, end: { beat: 'B13', t: 4.3, k: 1 },
  b14: { beat: 'B14', t: wordAt('B14', 'It') + 0.6, k: 0.3 } };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S14: unknown tag ' + tag);
  const t = P(params, 't', T.t), k = P(params, 'k', T.k);
  const { s, scene, L4, lt } = laundBase(renderer, 'S14', T.beat, t);
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { dryer: s.dryer, clock: s.clock } };
  const milo = makeMiloL(); scene.add(milo);
  standAt(milo, v3(P(params, 'spot', SPOTS_S09.milo.toArray())), P(params, 'yaw', SPOTS_S09.miloYaw));
  const mr = milo.userData.rig;
  mr.head.rotation.set(P(params, 'tilt', -0.45), tag === 'b14' ? P(params, 'tick', 0.22) : 0.0, tag === 'b14' ? 0.06 : 0);   // chin up
  mr.armL.rotation.set(0.03, 0, 0.04); mr.armR.rotation.set(0.03, 0, -0.04);
  plantLegs(milo, [mr.legR, mr.legL]);
  milo.updateMatrixWorld(true);
  const lerp = (a, b) => a.map((x, i) => x + (b[i] - x) * k);
  const C0 = { pos: lerp(CAMERA.pos, CAMERA.end.pos), target: lerp(CAMERA.target, CAMERA.end.target), fov: CAMERA.fov + (CAMERA.end.fov - CAMERA.fov) * k };
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', C0.fov), W / H, 0.05, 200); c.position.copy(v3(P(params, 'cam', C0.pos))); c.lookAt(v3(P(params, 'look', C0.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  const pts = { face: mr.head.localToWorld(V(0, 0, 0.62)), eyes: mr.head.localToWorld(V(0, 0.15, 0.62)), chin: mr.head.localToWorld(V(0, -0.55, 0.5)), headTop: mr.head.localToWorld(V(0, 0.75, 0)), panel: V(0, LAUND.ceilY, -6.0) };
  if (params.report) {
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, ['face', 'eyes', 'chin']);
    rep.world = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, r2(v)])); rep.miloBox = screenBox(camera, [milo], W, H); rep.headBox = screenBox(camera, [mr.head], W, H);
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.face, ap: P(params, 'ap', 0.0008), vig: P(params, 'vig', 0.12) });
}
