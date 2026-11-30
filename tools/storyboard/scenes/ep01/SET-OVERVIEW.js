// Layout map (never a video frame): the whole apartment as an open-top 3D floor plan, every room furnished,
// evenly lit, with the cast placed for scale and room labels drawn on top. Walls, doors and tall furniture are
// cut at CUT height (Sims-style "walls down") with a clipping plane, so no wall hides the room behind it.
//   node tools/storyboard/render.js series/dont-open-the-door/ep01/storyboard scenes/ep01/SET-OVERVIEW.js:1600x1500
import * as THREE from 'three';
import { makeMilo, makeBrody } from '../../lib/figures.js';
import { makeApartment } from '../../lib/set.js';

const LABELS = [
  ["MILO'S ROOM", [-7.4, 0, -8.2]],
  ['ENTRY HALL', [-0.2, 0, -7.0]],
  ['FRONT DOOR', [0, 0, -15.2]],
  ['CLOSET', [4.8, 0, -8.6]],
  ['BATHROOM', [5.5, 0, -11.2]],
  ['KITCHEN', [-9.4, 0, 3.0]],
  ['LIVING ROOM', [2.0, 0, 7.0]],
  ["BRODY'S ROOM", [10.2, 0, 2.6]],
];

const CUT = 5.4;

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b2f36);
  const apt = makeApartment({ closetOpen: 0.08, doorStrip: true, cutaway: true });
  renderer.localClippingEnabled = true;
  const cut = [new THREE.Plane(new THREE.Vector3(0, -1, 0), params.cut ?? CUT)];
  apt.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    o.material.clippingPlanes = cut;
    o.material.side = THREE.DoubleSide; // cut walls show their thickness instead of turning see-through
    o.material.clipShadows = true;
  });
  // the corridor's far wall would stand in front of the corridor floor from this angle: keep only the floor
  apt.getObjectByName('CORRIDOR').children.forEach((o) => { if (!(o.geometry && o.geometry.type === 'PlaneGeometry')) o.visible = false; });
  scene.add(apt);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a6058, 1.9));
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.6); sun.position.set(8, 40, 14); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 120 }); scene.add(sun);
  const milo = makeMilo(); milo.position.set(-4.8, 0, -1.8); milo.rotation.y = -Math.PI / 2; scene.add(milo);
  const brody = makeBrody(); brody.position.set(4.2, 0, 0.6); brody.rotation.y = Math.PI * 0.85; scene.add(brody);
  const camera = new THREE.PerspectiveCamera(params.fov ?? 35, W / H, 0.1, 300);
  camera.position.set(params.x ?? 3, params.y ?? 54, params.z ?? 20);
  camera.lookAt(0.6, 0, -2.2);
  const overlay = (g, w, h) => {
    if (params.labels === 0) return;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [text, p] of LABELS) {
      const v = new THREE.Vector3(p[0], 0.6, p[2]).project(camera);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      g.font = 'bold 26px sans-serif';
      const tw = g.measureText(text).width + 24;
      g.fillStyle = 'rgba(15,17,22,0.78)';
      g.beginPath(); g.roundRect(x - tw / 2, y - 19, tw, 38, 10); g.fill();
      g.fillStyle = '#ffd27a'; g.fillText(text, x, y + 1);
    }
    g.textAlign = 'left'; g.font = 'bold 30px sans-serif'; g.fillStyle = '#f0f0f0';
    g.fillText('Apartment layout map (3D mockup) - not a video frame', 28, 40);
  };
  return { scene, camera, overlay, post: { grain: 0, vignette: 0 } };
}
