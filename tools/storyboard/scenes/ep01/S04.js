// S04 (0:05.6-0:09.8): insert close-up of the WHOLE note taped to the fridge door, static locked-off. A steady white
// phone-flashlight beam lights it; the kitchen around it is dark. Milo's tan block thumb lies flat across the LEFT end
// of the jagged torn bottom edge, his block hand just below it and the ribbed cuff of his charcoal hoodie sleeve
// running out of frame bottom-left. The paper is completely blank (faint ruled lines). Fridge cue: the cream door and
// the freezer-door seam under the note.
// Framing for the edit: the paper spans about y 260-1250 px so the rules overlay fits; captions sit at y ~1360.
import * as THREE from 'three';
import { makeApartment } from '../../lib/set.js';
import { C, plastic, matte, rbox } from '../../lib/materials.js';
import { nightBase, nightEnv, metalEnv, makeTornNote, bake } from '../../lib/helpers-g1.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: 0.2, sky: 0x1f3260, fog: 0.0 });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: 0.2, cold: 1.0, coldDir: [1, 0.3, 0.2] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  scene.updateMatrixWorld(true);
  const fridge = apt.userData.fridge;
  const libNote = fridge.userData.note;
  // storyboard prop copy: same sheet, a clearly jagged tear that reads at phone size; nudged up a little on the
  // freezer door so the door seam shows below the tear as a fridge cue
  const note = makeTornNote(); note.position.copy(libNote.position).add(new THREE.Vector3(0, params.ny ?? 0.3, 0)); note.rotation.copy(libNote.rotation);
  libNote.parent.add(note); libNote.visible = false; scene.updateMatrixWorld(true);
  const toWorld = (x, y, z = 0) => new THREE.Vector3(x, y, z).applyMatrix4(note.matrixWorld);
  const paperCenter = toWorld(0, 0.14);
  const tornLeft = toWorld(-0.62, -0.69); // left end of the torn edge (screen left = +z)
  const surfX = paperCenter.x; // the paper sits on the fridge door's front face (normal +x)

  // Milo's LEFT hand comes in from the lower left (his right hand holds the phone flashlight near camera).
  // Hand: block hand, fingertips against the fridge just below-left of the paper. Thumb: a block lying flat on the
  // paper across the torn edge's left end. Sleeve: charcoal hoodie sleeve with a ribbed cuff, out of frame.
  const skin = plastic(C.miloSkin);
  const dir = new THREE.Vector3(...(params.dir || [0.62, -0.5, 0.6])).normalize(); // hand -> elbow
  const hw = 0.78, hl = 0.42;
  const tipC = new THREE.Vector3(surfX + 0.02, tornLeft.y - (params.hy ?? 0.56), tornLeft.z + (params.hz ?? 0.06)); // fingertips centre
  const arm = new THREE.Group(); scene.add(arm);
  { // basis: local -y = from elbow to fingertips; local x as close to world -z (screen right) as possible
    const y = dir.clone(), x = new THREE.Vector3(0, 0, -1).addScaledVector(y, y.z).normalize(), z = new THREE.Vector3().crossVectors(x, y);
    arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
  arm.position.copy(tipC);
  const hand = rbox(hw, hl, hw, skin, 0.1); hand.position.y = hl / 2; arm.add(hand);
  const sleeveLen = 3.2;
  const cuffM = plastic(0x2e3035, { roughness: 0.7, clearcoat: 0.15 });
  const cuff = rbox(1.0, 0.32, 1.0, cuffM, 0.1); cuff.position.y = hl + 0.14; arm.add(cuff);
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.3, 1.01), matte(0x232428, 0.8)); r.position.set(-0.42 + i * 0.14, hl + 0.14, 0); arm.add(r); }
  const sleeve = rbox(1.04, sleeveLen, 1.04, plastic(C.hoodie, { roughness: 0.62, clearcoat: 0.25 }), 0.14); sleeve.position.y = hl + 0.3 + sleeveLen / 2; arm.add(sleeve);
  arm.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // the thumb: flat on the paper, from the hand's upper right across the torn edge, pad on the paper
  const thumb = rbox(params.tl ?? 0.62, 0.26, 0.2, skin, 0.09);
  const root = tipC.clone().add(new THREE.Vector3(0, params.ry ?? 0.3, params.rz ?? 0.1));
  const tip = tornLeft.clone().add(new THREE.Vector3(0, params.ty ?? 0.13, params.tz ?? -0.24));
  thumb.position.copy(root).lerp(tip, 0.5); thumb.position.x = surfX + 0.11;
  thumb.rotation.x = Math.atan2(tip.y - root.y, -(tip.z - root.z)); // long axis along root -> tip, in the fridge plane
  thumb.rotation.y = Math.PI / 2;
  scene.add(thumb);

  // LIGHT: the steady white flashlight beam from Milo's phone, just right of and above the lens
  const flash = new THREE.SpotLight(0xf4f7ff, params.fl ?? 26, 30, 0.215, 0.72, 1.3);
  flash.position.set(paperCenter.x + 6.0, paperCenter.y + 0.75, paperCenter.z - 1.1);
  flash.target.position.copy(paperCenter).add(new THREE.Vector3(0, -0.2, 0.1));
  flash.castShadow = true; flash.shadow.mapSize.set(2048, 2048); flash.shadow.bias = -0.0006; flash.shadow.radius = 3;
  scene.add(flash, flash.target);
  // cold spill / bounce so the dark kitchen reads as deep blue-black (never a void)
  const bounce = new THREE.PointLight(0x9fb6e8, 3, 7, 1.6); bounce.position.set(paperCenter.x + 2.5, paperCenter.y - 1.4, paperCenter.z + 1.5); scene.add(bounce);
  // spill of the beam back off the paper + a cold room fill: gives the charcoal sleeve and ribbed cuff some form
  const spill = new THREE.SpotLight(0xc9d6f5, params.sp ?? 10, 12, 0.5, 1, 1.4);
  spill.position.copy(tipC).add(new THREE.Vector3(3.5, 1.5, -2.0)); spill.target.position.copy(tipC).add(new THREE.Vector3(0.6, -0.6, 0.6));
  scene.add(spill, spill.target);
  metalEnv(scene, env, 2.0);

  // camera: square on to the paper, locked off. Paper top ~y260, torn edge ~y1250 of 1920.
  const camera = new THREE.PerspectiveCamera(params.fov || 26, W / H, 0.1, 100);
  const look = paperCenter.clone().add(new THREE.Vector3(0, ...(params.look || [-0.36, 0])));
  camera.position.copy(look).add(new THREE.Vector3(7.6, 0, 0));
  camera.lookAt(look);
  if (params.lit) scene.add(new THREE.AmbientLight(0xffffff, 1.2));
  const out = bake(renderer, scene, camera, W, H, { bloom: { strength: 0.25, radius: 0.4, threshold: 1.2 }, bokeh: null });
  return { ...out, post: { grain: 0.05, vignette: 0.5 }, exposure: 1.0 };
}
