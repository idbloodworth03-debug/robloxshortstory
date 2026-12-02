// Thumbnail wrapper (key "part1", the final "Part 1" cover built on the "knob" pick): the S20 scene exactly as in the
// video (same set, Brody and Milo, poses, face decals, glint, lights and timing), seen through a different camera, plus
// optional small extra fill lights. Nothing in S20 itself is changed.
//
// How the camera is replaced: S20 builds one PerspectiveCamera (fov 59), aims it, and calls
// camera.updateMatrixWorld(true) once BEFORE it measures the bokeh focus distance and hands the camera to liveBake.
// This wrapper hooks that first call and re-places that one camera, so the depth of field, the glint billboard and
// the report all follow the new view.
// How lights are added: the wrapper catches S20's main scene (the one closetVoid() adds the CLOSET_VOID mesh to) and
// adds the requested lights to it after the build (no shadows). Use them only as fill on what is already lit in the
// video (the wristband at the knob, Milo's phone-lit face); they add no new light source to the picture.
//
//   params.thumbPos    [x,y,z]  camera position (world units)
//   params.thumbLook   [x,y,z]  point the camera looks at
//   params.thumbFov    number   vertical field of view in degrees (default 59, the video's)
//   params.thumbLights [{kind:'point'|'spot', color, intensity, pos:[x,y,z], target?:[x,y,z], distance?, decay?,
//                        angle?, penumbra?}]
// With no thumb* params the result is exactly S20.
import * as THREE from 'three';
import s20 from '../ep01/S20.js';

export default async function (ctx) {
  const { params } = ctx;
  const camProto = THREE.PerspectiveCamera.prototype;
  const objProto = THREE.Object3D.prototype;
  const origUMW = camProto.updateMatrixWorld;
  const origAdd = objProto.add;
  let done = false, mainScene = null;
  objProto.add = function (...kids) {
    if (!mainScene && this.isScene && kids.some((k) => k && k.name === 'CLOSET_VOID')) mainScene = this;
    return origAdd.apply(this, kids);
  };
  camProto.updateMatrixWorld = function (force) {
    if (!done && this.isPerspectiveCamera && Math.abs(this.fov - 59) < 1e-6) {
      done = true;
      if (params.thumbPos) this.position.set(...params.thumbPos);
      if (params.thumbFov) this.fov = params.thumbFov;
      if (params.thumbPos || params.thumbLook) {
        this.up.set(0, 1, 0);
        this.quaternion.identity();
        this.lookAt(...(params.thumbLook || [0.3, 3.0, -7.0]));
      }
      this.updateProjectionMatrix();
    }
    return origUMW.call(this, force);
  };
  let job;
  try {
    job = await s20(ctx);
  } finally {
    camProto.updateMatrixWorld = origUMW;
    objProto.add = origAdd;
  }
  if (mainScene && Array.isArray(params.thumbLights)) {
    // an anchor ("BRODY.armR", "MILO.head", ...: a rig part of a figure) makes pos and target points in that part's
    // LOCAL frame, in the pose S20 was built in (pass params.at = the still's time so the build pose is the still's
    // pose). Without an anchor they are world points. Or: L.at (a local point on the part, also the default spot
    // target) plus L.offset (a WORLD offset from it) for the light's position.
    const toWorld = (spec, p) => {
      const v = new THREE.Vector3(...(p || [0, 0, 0]));
      if (!spec) return v;
      const [figName, part] = spec.split('.');
      const fig = mainScene.getObjectByName(figName);
      if (!fig) throw new Error(`thumb anchor: no ${figName}`);
      const obj = fig.userData.rig?.[part] || fig.getObjectByName(part);
      if (!obj) throw new Error(`thumb anchor: no ${spec}`);
      mainScene.updateMatrixWorld(true);
      return obj.localToWorld(v);
    };
    for (const L of params.thumbLights) {
      let light;
      if (L.kind === 'spot') {
        light = new THREE.SpotLight(L.color ?? 0xffffff, L.intensity ?? 5, L.distance ?? 10, L.angle ?? 0.4, L.penumbra ?? 0.9, L.decay ?? 1.5);
        light.target.position.copy(L.target ? toWorld(L.anchor, L.target) : toWorld(L.anchor, L.at));
        mainScene.add(light.target);
      } else {
        light = new THREE.PointLight(L.color ?? 0xffffff, L.intensity ?? 3, L.distance ?? 4, L.decay ?? 2);
      }
      // L.offset: a WORLD offset from the anchor point L.at (local); else L.pos in the anchor's local frame
      if (L.offset) light.position.copy(toWorld(L.anchor, L.at)).add(new THREE.Vector3(...L.offset));
      else light.position.copy(toWorld(L.anchor, L.pos));
      light.castShadow = false;
      mainScene.add(light);
      if (params.report) console.error(`LIGHT ${L.anchor || 'world'} at ${light.position.toArray().map((v) => v.toFixed(2))}`);
    }
  }
  return job;
}
