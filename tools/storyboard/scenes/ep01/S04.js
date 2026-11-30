// S04 (0:05.6-0:09.8): insert close-up of the WHOLE note taped to the fridge door, static locked-off. A steady white
// phone-flashlight beam lights it; the kitchen around it is dark. Milo's tan block thumb and the cuff of his charcoal
// hoodie sleeve rest at the LEFT end of the jagged torn bottom edge. The paper is completely blank (faint ruled lines).
// Framing for the edit: the paper spans about y 260-1250 px so the rules overlay fits; captions sit at y ~1360.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { C } from '../../lib/materials.js';
import { nightBase, nightEnv, metalEnv, makeForearm, aimLimb, makeTornNote, bake } from '../../lib/helpers-g1.js';

export default async function ({ W, H, params, renderer }) {
  const scene = new THREE.Scene();
  nightBase(scene, { hemi: 0.18, sky: 0x1f3260, fog: 0.0 });
  const env = nightEnv(renderer, scene, { intensity: 0.25, warm: 0.2, cold: 1.0, coldDir: [1, 0.3, 0.2] });
  const apt = makeApartment({ closetOpen: 0.06, doorStrip: true });
  scene.add(apt);
  scene.updateMatrixWorld(true);
  const libNote = apt.userData.fridge.userData.note;
  // storyboard prop copy: same sheet, a clearly jagged tear that reads at phone size
  const note = makeTornNote(); note.position.copy(libNote.position); note.rotation.copy(libNote.rotation);
  libNote.parent.add(note); libNote.visible = false; scene.updateMatrixWorld(true);
  // hide the freezer-door seam that would sit right under the tear and compete with it
  apt.userData.fridge.traverse((o) => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.height === 0.05) o.visible = false; });
  const noteW = new THREE.Vector3(); note.getWorldPosition(noteW); // ~ (-8.18, 6.2, -2.0), faces +x
  // note local frame: 1.5 wide x 2.0 tall, torn edge at ~0.86 of the height from the top
  const toWorld = (x, y, z = 0) => new THREE.Vector3(x, y, z).applyMatrix4(note.matrixWorld);
  const paperCenter = toWorld(0, 0.14);
  const tornLeft = toWorld(-0.6, -0.68, 0.0); // left end of the torn edge (screen left = +z)

  // Milo's LEFT forearm comes in from the lower left: charcoal hoodie sleeve with a ribbed cuff, tan block hand,
  // block thumb resting on the torn edge. (His right hand holds the phone flashlight off-frame, near camera.)
  const arm = makeForearm({ skin: C.miloSkin, sleeve: { color: C.hoodie, len: 2.6 }, cuff: true, thumb: { side: 1, tilt: 0.25, size: 1.0, along: -0.08, out: -0.02 } });
  const handAt = tornLeft.clone().add(new THREE.Vector3(0.42, -0.02, 0.22));
  const dir = new THREE.Vector3(0.45, -0.8, 0.55).normalize(); // back toward Milo: out of the fridge, down, left
  arm.position.copy(handAt).addScaledVector(dir, arm.userData.length - 0.19);
  scene.add(arm);
  aimLimb(arm, handAt, 0.9);

  // LIGHT: the steady white flashlight beam from Milo's phone, just right of and above the lens
  const flash = new THREE.SpotLight(0xf4f7ff, 30, 30, 0.215, 0.72, 1.3);
  flash.position.set(noteW.x + 6.0, noteW.y + 0.9, noteW.z - 1.1);
  flash.target.position.copy(paperCenter).add(new THREE.Vector3(0, -0.05, 0.1));
  flash.castShadow = true; flash.shadow.mapSize.set(2048, 2048); flash.shadow.bias = -0.0006; flash.shadow.radius = 3;
  scene.add(flash, flash.target);
  // cold spill / bounce so the dark kitchen reads as deep blue-black (never a void)
  const bounce = new THREE.PointLight(0x9fb6e8, 3, 7, 1.6); bounce.position.set(noteW.x + 2.5, noteW.y - 1.2, noteW.z + 1.5); scene.add(bounce);
  // spill of the beam back off the paper + a cold room fill: gives the charcoal sleeve and ribbed cuff some form
  const spill = new THREE.SpotLight(0xc9d6f5, 9, 12, 0.5, 1, 1.4);
  spill.position.copy(handAt).add(new THREE.Vector3(3.5, 1.2, -2.0)); spill.target.position.copy(handAt).add(new THREE.Vector3(0.3, -0.6, 0.5));
  scene.add(spill, spill.target);
  metalEnv(scene, env, 2.0);

  // camera: square on to the paper, locked off. Paper top ~y260, torn edge ~y1250 of 1920.
  const camera = new THREE.PerspectiveCamera(26, W / H, 0.1, 100);
  const look = paperCenter.clone().add(new THREE.Vector3(0, -0.36, 0));
  camera.position.copy(look).add(new THREE.Vector3(7.6, 0, 0));
  camera.lookAt(look);
  const out = bake(renderer, scene, camera, W, H, { bloom: { strength: 0.25, radius: 0.4, threshold: 1.2 }, bokeh: null });
  return { ...out, post: { grain: 0.05, vignette: 0.55 }, exposure: 1.0 };
}
