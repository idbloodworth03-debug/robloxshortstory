// S13 (Part 4 "Never Dark", B12 'Nothing comes.' / 'In here, there is no dark.' 0:46.98): the high wide from the back
// top corner of the laundromat (washer side), through the wild back wall: the white floor, the open lit drums along both
// walls, the folding table, Milo standing in the middle of the floor watching the door, Brody on the table at its outlet
// end thumbing his phone (oblivious), the glass door and the black street at frame top. The 1.0 s lead is the wait:
// nothing happens anywhere. A slow push-in. A local three.js storyboard mockup (not AI output, not a final frame). Light:
// 'laundromat' (the shadowless rig).
// FRAMES (params.tag):
//   ''     S13.png      B12 t 0.2: the wide at the start of the push.
//   'end'  S13-end.png  B12 t 4.0: the end of the slow push-in (Milo turned a little further on the spot).
// CAMERA below (start) and CAMERA.end (the push-in's last frame). params: cam / look / fov overrides, k (push 0..1), t, report.
import * as THREE from 'three';
import { LAUND, brodyOnTable } from '../../lib/ep04-set.js';
import { P, v3, r2, laundBase, bakeL, makeBrodyL, makeMiloL, phoneScreen, phonesAtOutlet, TABLE_SPOTS, placeMiloChair, holdPhone, plantLegs,
  feetY, standAt, pixels, layoutL, screenBox, V } from '../../lib/ep04-shots-laund.js';

export const CAMERA = { pos: [-3.0, 11.5, -31.0], target: [2.2, 0.0, -6.0], fov: 50, label: 'S13',
  end: { pos: [-2.75, 11.15, -29.0], target: [2.1, 0.0, -6.0], fov: 47 } };
export const TAGS = { '': { beat: 'B12', t: 0.2, k: 0 }, end: { beat: 'B12', t: 4.0, k: 1 } };
export const MILO_MIDDLE = V(0.9, 0, -5.4);

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S13: unknown tag ' + tag);
  const t = P(params, 't', T.t), k = P(params, 'k', T.k);
  const { s, scene, L4, lt } = laundBase(renderer, 'S13', T.beat, t, { wild: true });
  const rep = { tag, beat: T.beat, t: +t.toFixed(3), state: { dryer: s.dryer, aptWindow: s.aptWindow, door: +(s.laundromatDoorOpen || 0).toFixed(3) } };
  const phones = phonesAtOutlet(L4); phoneScreen(phones[1], 'lit'); phoneScreen(phones[0], 'notify');
  placeMiloChair(L4);
  const milo = makeMiloL(), brody = makeBrodyL(); scene.add(milo, brody);
  // Milo in the middle of the floor, facing the door, turning slowly on the spot (start: a quarter left; end: square on)
  standAt(milo, v3(P(params, 'milo', MILO_MIDDLE.toArray())), P(params, 'miloYaw', 0.35 - 0.3 * k));
  const mr = milo.userData.rig; mr.head.rotation.set(-0.05, 0.25 - 0.2 * k, 0); mr.armL.rotation.set(0.02, 0, 0.04); mr.armR.rotation.set(0.02, 0, -0.04);
  plantLegs(milo, [mr.legR, mr.legL]);
  // Brody on the table at its outlet end, head down over the phone in both hands (still plugged in)
  brodyOnTable(brody, TABLE_SPOTS.brody);
  holdPhone(brody, L4, 0, { both: true, out: 1.05, down: 1.9 });
  brody.userData.rig.head.rotation.set(0.55, 0, 0);
  milo.updateMatrixWorld(true); brody.updateMatrixWorld(true);
  const lerp = (a, b) => a.map((x, i) => x + (b[i] - x) * k);
  const C0 = { pos: lerp(CAMERA.pos, CAMERA.end.pos), target: lerp(CAMERA.target, CAMERA.end.target), fov: CAMERA.fov + (CAMERA.end.fov - CAMERA.fov) * k };
  const camera = (() => { const c = new THREE.PerspectiveCamera(P(params, 'fov', C0.fov), W / H, 0.05, 200); c.position.copy(v3(P(params, 'cam', C0.pos))); c.lookAt(v3(P(params, 'look', C0.target))); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; })();
  lt.finish();
  const pts = { miloHead: mr.head.getWorldPosition(V()), brodyHead: brody.userData.rig.head.getWorldPosition(V()), brodyFace: brody.userData.rig.head.localToWorld(V(0, 0, 0.62)),
    doorTop: V(0, LAUND.door.top, 0), doorBot: V(0, 0, 0), edge: V(0, 0, LAUND.sidewalk.edge), runDryer: L4.userData.running.group.getWorldPosition(V()) };
  if (params.report) {
    rep.px = pixels(camera, W, H, pts); rep.layout = layoutL(rep.px, ['miloHead', 'brodyHead', 'doorBot']);
    rep.miloBox = screenBox(camera, [milo], W, H); rep.brodyBox = screenBox(camera, [brody], W, H);
    rep.miloFeet = feetY(milo); rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.miloHead, ap: P(params, 'ap', 0.0002), vig: P(params, 'vig', 0.12) });
}
