// S09B (0:22.6-0:23.2, insert): overhead, looking straight down at the dark wooden floor of the entry hallway, static.
// START FRAME (t=0): a blue slide sandal and a green slide sandal hang in mid-air just inside the TOP of the frame,
// above the empty floorboards; only the two sandals and the floorboards are in frame. The warm orange light from the
// gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark.
// END FRAME (params.t=1): both have landed and bounced; they lie still, the green one flipped sole-up.
// Same screen direction as S09: top of frame = toward the front door (-z). The frame starts just inside the shoe mat
// (the door, mat and sneakers sit just above the top edge), so only floorboards and the warm glow are in frame.
import * as THREE from 'three';
import { makeApartment, LAYOUT } from '../../lib/set.js';
import { C } from '../../lib/materials.js';
import { nightBase, nightEnvironment, stripLine, makeSandal, blobShadow, bake } from '../../lib/helpers-g2door.js';

export default async function ({ W, H, params, renderer }) {
  const t = params.t ?? 0;
  const scene = new THREE.Scene();
  nightBase(scene, { sky: 0x22345a, ground: 0x0c0705, hemi: 0.35, fog: 0 }); // same fill as S09
  nightEnvironment(renderer, scene, { intensity: 0.15 }); // same as S09
  const apt = makeApartment({ closetOpen: -0.13, doorStrip: true });
  scene.add(apt);
  await stripLine(scene, apt, { intensity: 26, spot: 12, stripGlow: 2.8 }); // nothing here blocks the spot (in S09 the boys do), so keep it low
  warmBoards(scene, { strength: 1.35, length: 7.0, width: 12.0 }); // smooth (half-float) warm fade down the boards

  // scaled to Brody's feet (one leg block wide) so the insert matches S09 against the same floorboards
  const SS = 0.7;
  const blue = makeSandal(C.sandalBlue, { scale: SS });
  const green = makeSandal(C.sandalGreen, { scale: SS });
  if (t < 0.5) {
    // mid-air, high (close to the lens), mostly flat so the footbed + strap read, tumbling a little, just inside the top
    blue.position.set(-0.7, 2.2, -9.75); blue.rotation.set(0.28, 0.5, -0.22);
    green.position.set(0.75, 2.5, -9.45); green.rotation.set(-0.32, -0.7, 0.28);
    // soft shadows on the boards below, offset away from the overhead moon bounce, so the height reads
    blobShadow(scene, { x: -0.42, z: -8.85, w: 1.15, d: 1.6, opacity: 0.5, rot: 0.5 });
    blobShadow(scene, { x: 1.1, z: -8.5, w: 1.3, d: 1.75, opacity: 0.42, rot: -0.7 });
  } else {
    // landed: blue right side up, skewed; green flipped sole-up a little further down the boards
    blue.position.set(-0.6, 0.0, -8.7); blue.rotation.set(0, 0.55, 0);
    green.position.set(0.62, 0.25 * SS, -7.5); green.rotation.set(Math.PI, -0.4, 0); // sole-up: rests on its strap + rim
    // tight contact shadows so they sit on the boards
    blobShadow(scene, { x: -0.6, z: -8.65, w: 1.0, d: 1.45, opacity: 0.55, rot: 0.55 });
    blobShadow(scene, { x: 0.64, z: -7.45, w: 1.0, d: 1.45, opacity: 0.6, rot: -0.4 });
  }
  scene.add(blue, green);
  blue.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  green.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  // the same cold overhead fill as S09 (moonlight spilling in from the living room, bounced off the ceiling), so the
  // boards read the same dark gray-brown across the cut
  const top = new THREE.RectAreaLight(0x7f98d8, 1.35, 7, 12);
  top.position.set(-0.5, 9.3, -7.5); top.lookAt(-0.5, 0, -7.5);
  scene.add(top);
  // cold soft top light (moon bounce off the ceiling) that casts the sandals' shadows down onto the boards
  // (neutral cold, kept dim so the boards read the same dark gray-brown as S09, not mauve)
  const topKey = new THREE.SpotLight(0x7f98d8, 7, 30, 0.42, 0.9, 1.3);
  topKey.position.set(-1.2, 9.2, -5.6); topKey.target.position.set(0, 0, -8.4);
  topKey.castShadow = true; topKey.shadow.mapSize.set(2048, 2048); topKey.shadow.bias = -0.0008; topKey.shadow.radius = 6;
  scene.add(topKey, topKey.target);
  // warm spill from the gap, just off the top of frame: rims the sandals' door-facing edges and warms the first boards.
  // A short-range point light (not a spot) so no cone edge shows on the floor and the far boards stay cool and dark.
  const warm = new THREE.PointLight(0xff9448, 8, 6.5, 1.6);
  warm.position.set(0.1, 1.6, -12.6);
  scene.add(warm);

  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);
  camera.up.set(0, 0, -1);
  camera.position.set(0, 12.0, -7.5);
  camera.lookAt(0, 0, -7.5);
  const focus = t < 0.5 ? 9.4 : 12.0;
  const out = await bake(renderer, scene, camera, W, H, { bokeh: { focus, aperture: 0.0012, maxblur: 0.006 }, bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 } });
  return { ...out, post: { grain: 0.06, vignette: 0.55 }, exposure: 1.25 };
}

// The warm glow from the gap fading down the boards, as an additive decal like floorPool, but with a half-float
// texture: at this close, dark exposure the 8-bit canvas of floorPool showed its fade as visible U-shaped bands.
function warmBoards(scene, { strength = 2.0, length = 7, width = 12, color = 0xff7a22, z0 = LAYOUT.door.z + 0.32 } = {}) {
  const NW = 64, NH = 256; const data = new Uint16Array(NW * NH * 4);
  for (let j = 0; j < NH; j++) {
    const v = 1 - j / (NH - 1); // DataTexture row 0 is local -y: v = 0 at the door end (top row, local +y)
    const fall = Math.exp(-v * 3.6) * (1 - v) * (1 - v);
    for (let i = 0; i < NW; i++) {
      const u = Math.abs(i / (NW - 1) - 0.5) * 2; // 0 centre, 1 edge
      const edge = 1 - Math.pow(u, 3);
      const a = THREE.DataUtils.toHalfFloat(Math.max(0, fall * edge));
      const k = (j * NW + i) * 4; data[k] = data[k + 1] = data[k + 2] = a; data[k + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const tex = new THREE.DataTexture(data, NW, NH, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  m.rotation.x = -Math.PI / 2; // local +y -> world -z (the door end)
  m.position.set(0, 0.006, z0 + length / 2); m.renderOrder = 1;
  scene.add(m);
  return m;
}
