// LOOK-LINEUP (Part 3 look test, NOT a shot): the Late Guest beside Milo and Brody at true relative heights, in flat
// neutral studio light (bible section 9, STYLE (REFERENCE): neutral white light, sharp focus, no grain). A local
// three.js render, not AI output.
//   cd tools/storyboard && node render.js <abs out dir> 'scenes/ep03/LOOK-LINEUP.js:1920x1080@{"view":"front"}'
// params.view:
//   'front'  the three figures square to the lens, height marks at 1 figure (5.25) and 2 figures (10.5)
//   '34'     the same line-up from 3/4 (the camera ~38 degrees off the front, to the Guest's left)
//   'side'   profile (the stoop: hips pitched, head nodded forward on its neck)
//   'head'   neutral close-up of the Guest's head (the blank cylinder and the sunk brass peephole), 3/4 from its left
//   'hand'   neutral close-up of one hand (three fingers, four segments each: one joint too many), curled
// params.model: 'hero' (makeGuestHero, default) | 'v1' (Parts 1-2's makeGuest, for comparison)
// params.stoop / neck / legs / curl: makeGuestHero options. params.cam / look / fov override the camera.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeMilo, makeBrody, makeGuest, makeGuestHero, curlGuestFingers, pose } from '../../lib/figures.js';
import { metalEnv } from '../../lib/helpers-g4.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default async function ({ W, H, params, renderer }) {
  const view = params.view || 'front';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb9bcc2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xc7c9ce, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env; scene.environmentIntensity = 0.35;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9ca3, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(6, 16, 14); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -4 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.01;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8); fill.position.set(-8, 6, 10); scene.add(fill);

  const hero = (params.model || 'hero') === 'hero';
  const opts = {};
  for (const k of ['stoop', 'neck', 'legs', 'curl', 'headFwd']) if (params[k] !== undefined) opts[k] = params[k];
  const guest = hero ? makeGuestHero(opts) : makeGuest();
  scene.add(guest);
  let camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 500);
  const marks = [];

  if (view === 'front' || view === '34' || view === 'side') {
    const milo = pose(makeMilo(), { armL: [0, 0, 0.06], armR: [0, 0, -0.06] }); milo.position.set(-6.2, 0, 0);
    const brody = pose(makeBrody({ sandals: false }), { armR: [0, 0, -0.06], armL: [0, 0, 0.06] }); brody.position.set(-2.4, 0, 0);
    scene.add(milo, brody);
    guest.position.set(2.6, 0, 0);
    if (view === 'side') { for (const f of [milo, brody, guest]) f.rotation.y = Math.PI / 2; milo.position.x = -7; brody.position.x = -3; guest.position.x = 2.2; }
    // height marks on a thin backdrop rail behind the figures: 1 figure (5.25) and 2 figures (10.5)
    const markMat = new THREE.MeshBasicMaterial({ color: 0x55606e });
    for (const y of [5.25, 10.5]) { const m = new THREE.Mesh(new THREE.BoxGeometry(18, 0.035, 0.02), markMat); m.position.set(-1.2, y, -3); scene.add(m); marks.push(y); }
    const cam = { front: [-0.6, 6.0, 40], '34': [17, 7.0, 34], side: [-1.0, 6.0, 40] }[view];
    const look = { front: [-0.6, 5.2, 0], '34': [-0.4, 5.0, 0], side: [-1.0, 5.2, 0] }[view];
    camera.position.set(...(params.cam || cam)); camera.lookAt(...(params.look || look)); camera.fov = params.fov ?? 30;
  } else if (view === 'head') {
    guest.rotation.y = 0;
    guest.updateMatrixWorld(true);
    const hp = guest.userData.rig.head ? guest.userData.rig.head.getWorldPosition(V(0, 0, 0)) : V(0, 9.5, 0);
    const c = hp.clone().add(V(0, 0.75, 0));
    camera.position.copy(params.cam ? V(...params.cam) : c.clone().add(V(1.6, -0.2, 3.6))); camera.lookAt(params.look ? V(...params.look) : c.clone().add(V(0, -0.1, 0))); camera.fov = params.fov ?? 30;
    key.position.set(8, 18, 16); key.target.position.copy(c); scene.add(key.target);
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 14, bottom: 6 });
  } else if (view === 'hand') {
    if (hero) curlGuestFingers(guest, 'R', params.handCurl ?? [[0.15, 0.4, 0.5, 0.55], [0.12, 0.45, 0.55, 0.6], [0.18, 0.38, 0.48, 0.5]]);
    guest.updateMatrixWorld(true);
    const r = guest.userData.rig;
    const wp = (r.wristR || r.armR).getWorldPosition(V(0, 0, 0)).add(V(0, -1.0, 0));
    camera.position.copy(params.cam ? V(...params.cam) : wp.clone().add(V(-2.2, 0.3, 3.6))); camera.lookAt(params.look ? V(...params.look) : wp); camera.fov = params.fov ?? 30;
  }
  camera.updateProjectionMatrix();
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow || false; } });
  metalEnv(scene, env, 1.6);

  return {
    scene, camera, post: { grain: 0, vignette: 0.1 }, exposure: 1.0,
    overlay(g, w, h) { // height-mark labels
      g.font = `bold ${Math.round(h * 0.022)}px DejaVu Sans, sans-serif`; g.fillStyle = 'rgba(40,46,56,0.85)';
      for (const y of marks) { const p = V(-9.9, y, -3).project(camera); g.fillText(y === 5.25 ? '1 figure (5.25)' : '2 figures (10.5)', (p.x + 1) / 2 * w + 6, (1 - p.y) / 2 * h - 8); }
    },
  };
}
