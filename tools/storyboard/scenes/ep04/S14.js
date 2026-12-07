// S14 (Part 4 "Never Dark", B13 from the cut on 'If' 0:53.0, and B14 from the cut on 'It' 0:58.9): Milo close, from a
// low angle (the lens just under his chin, a three-quarter profile from his left, the front window side), chin up, looking
// up at the glowing ceiling panels across the top of the frame (his hair matte black: the bible's lock), lit flat from everywhere (the shadowless rig: no shadow under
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
import { C } from '../../lib/materials.js';
import { P, v3, r2, laundBase, bakeL, makeMiloL, plantLegs, standAt, pixels, layoutL, screenBox, wordAt, V } from '../../lib/ep04-shots-laund.js';
import { SPOTS_S09 } from './S09.js';

// (review fix: was a worm's-eye from in front of him, pos [4.6, 3.4, -2.9]: the underside of his head was the main shape
// and his eyes looked into the lens.) Now 3.6 units from his head, 35 degrees round from his left side toward his front,
// the lens at 4.0 (just under his chin), looking 13 degrees up: his chin-up head in three-quarter profile, his eyes up
// and away from the lens, the lit panel grid across the top of the frame, his face above the caption band.
export const CAMERA = { pos: [5.157, 4.0, -4.809], target: [1.73, 4.831, -5.91], fov: 60, label: 'S14',
  end: { pos: [4.729, 4.05, -4.946], target: [1.73, 4.777, -5.91], fov: 56 } };
// his hair: matte (see below) with a little warm bounce on the fringe (S14_HAIR_BOUNCE): mean luminance about 50 (< 70)
export const HAIR_S14 = { matte: true, bounce: 1.5 };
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
  // the hair meshes (the cap, the band, the fringe spikes and the tufts share one material: C.miloHair)
  const hairMeshes = []; mr.head.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === C.miloHair) hairMeshes.push(o); });
  // matte hair for this shot (under the glowing ceiling the molded hair's clearcoat and env reflections read light gray;
  // the bible: messy BLACK molded-plastic hair): no clearcoat, no specular, no env reflection
  const HR = P(params, 'hair', HAIR_S14);
  const hairMat = new THREE.MeshPhysicalMaterial({ color: C.miloHair, roughness: HR.bounce ? 0.7 : 1, metalness: 0, clearcoat: 0, envMapIntensity: 0,
    specularIntensity: HR.bounce ? 0.25 : 0, specularColor: new THREE.Color(0xffc48a) });
  if (HR.matte) for (const m of hairMeshes) m.material = hairMat;
  if (HR.bounce) {   // a little warm bounce (low, in front of his face): a warm sheen on the black hair, never gray
    const fwdM = V(Math.sin(milo.rotation.y), 0, Math.cos(milo.rotation.y)), leftM = V(fwdM.z, 0, -fwdM.x);
    const bl = new THREE.PointLight(0xffb070, HR.bounce, HR.reach || 1.7, 2); bl.name = 'S14_HAIR_BOUNCE';   // short reach: the hair, not the jaw
    bl.position.copy(mr.head.localToWorld(V(0.35, 1.25, 0.75))); scene.add(bl);
  }
  if (params.hairMask) for (const m of hairMeshes) m.material = new THREE.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false });
  mr.head.rotation.set(P(params, 'tilt', -0.5), tag === 'b14' ? P(params, 'tick', -0.2) : 0.0, tag === 'b14' ? -0.06 : 0);   // chin up (B14: ticked to the next panel, away from the lens)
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
    rep.world = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, r2(v)])); rep.miloBox = screenBox(camera, [milo], W, H); rep.headBox = screenBox(camera, [mr.head], W, H); rep.hairBox = screenBox(camera, hairMeshes, W, H); rep.nHair = hairMeshes.length;
    rep.headWorld = r2(mr.head.getWorldPosition(V()));
    rep.camera = { pos: r2(camera.position), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return bakeL(renderer, scene, camera, W, H, { focus: pts.face, ap: P(params, 'ap', 0.0008), vig: P(params, 'vig', 0.12) });
}
