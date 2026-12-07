// S07 (Part 4 "Never Dark", B08 from 'One' 0:30.43 to 0:31.97): the front door from the dark building corridor (Part 1's
// corridor; its light died in Part 1), the boys framed from the knees up (question 15: the floor in front of the door is
// never in frame). A local three.js storyboard mockup (not AI output, not a final frame).
//   'One minute away.': the door stands open inward and the boys back out into the black: Brody already out with the
//   basket on his left hip, turned to the door, looking back over his left shoulder down the corridor (the way out, the
//   grin); Milo last, in the doorway, his back to us, eyes on the apartment. Straight down the entry hall behind them, past
//   the open leaf and Milo's open closet door, the living room's far wall glows warm over their heads (the propped beam).
//   In the tail (the 0.6 s hold) Milo pulls the door shut by its corridor-side knob.
// FRAMES (params.tag):
//   ''     S07.png      B08 just after 'One' (4.15 s): the door wide open inward, both boys backing out, the glow between
//                       their heads.
//   'end'  S07-end.png  B08 tail (5.33 s): the door half shut (0.55 rad here), Milo in the doorway pulling it by the knob
//                       with his left hand (at frame left), the leaf now between the boys and the glow: only a warm sliver
//                       at the hinge by Brody's cheek and the rim on Milo's head are left.
// CAMERA: behind the corridor's wild back wall (apt.userData.corridorWild, S07 only), a long lens square on to the door,
// at eye height and tilted up a little (CAMERA below) so the bottom of the frame runs at Brody's knees and below Milo's
// knees and never reaches the floor in front of the door: the report gives the height of the frame's bottom edge over
// that floor and where its rays first meet a floor (inside the apartment, past the threshold).
// NOTHING OF IT ON SCREEN: it stands frozen in Brody's doorway at the far end of the apartment (built here, where it is);
// the lens sits left of the door (x 2.5) so Milo's louvred closet door hides it; the report renders a mask of it through
// this lens (lib/ep03-anim-g5.js maskCounter): 0 px.
// CHEATS (this shot only): the door stands wider than the set's B08 hold (1.05 rad) by OPEN_K (1.45 rad), the whole
// close scaled the same, so the hall reads past the leaf; a knob on the leaf's corridor face, mirrored from the
// apartment-side knob (the Part 4 leaf's corridor face is a plain slab), so Milo has something to pull; the dead corridor
// lamp's house darkened so it doesn't catch the spill and read as lit.
// LIGHT: 'corridor-dark' { open } (lib/ep04-set.js): the warm spill out of the open door from the living room's propped
// beam (scaled by how open the door is), the hall glow, the cold render fill so the boys read; plus a soft warm edge on
// the boys' shoulders from the doorway (DOOR_RIM, no shadow) so their backs separate from the black corridor, and the
// beam's warm bounce on the living room's far wall (FAR_GLOW, no shadow) seen down the hall, and a faint warm-neutral lift
// on Brody's shirt from the lens side (BRODY_KICK, no shadow): under the cold fill alone his yellow shirt read olive.
import * as THREE from 'three';
import { makeMilo } from '../../lib/figures.js';
import { makeBrodyP3, standAt, brodyHeadPoints } from '../../lib/ep03-set.js';
import { shotBake } from '../../lib/ep02v2-s0813.js';
import { maskCounter } from '../../lib/ep03-anim-g5.js';
import { setupStateP4, makeApartmentP4, makeFrozenGuest, lightStateP4, makeLaundryBasket, basketOnHip, mkCam, BEATS_P4, WORDS_P4, V } from '../../lib/ep04-set.js';
import { P, v3, r2, pxP4, layoutP4, lookAtP4, aimArmTo } from '../../lib/ep04-shots-apt.js';

export const CAMERA = { pos: [2.5, 5.0, -31.0], target: [-0.7, 5.15, -15.0], fov: 32, label: 'S07 (the front door from the corridor, knees up)' };
const B08_DUR = BEATS_P4[7].t1 - BEATS_P4[7].t0;
export const TAGS = { '': { beat: 'B08', t: WORDS_P4.B08.One + 0.06 }, end: { beat: 'B08', t: 5.33 } };
export const MILO_S07 = { '': { pos: [0.5, 0, -14.9], yaw: 0 }, end: { pos: [0.15, 0, -14.0], yaw: 0.05 } };
// out first, nearer the lens and to the right of the door; backed out facing the door, he looks back over his left
// shoulder down the corridor (the way out), the basket on his left hip between them
export const BRODY_S07 = { pos: [-1.7, 0, -16.6], yaw: 0.35, twist: 0.35, look: [7.0, 5.0, -24.0] };
export const LIGHTS_S07 = { fill: 1.6, rim: 2, hall: 80, spill: 10, exposure: 1.45, far: 3, farFrom: [-2.0, 7.0, -1.0], farAt: [-2.0, 5.0, 10.0], fillHex: null, kick: 1.4 };
// CHEAT: the door stands wider than the set's B08 hold (1.05 rad) by this factor (the close scaled the same)
export const OPEN_K = 1.45 / 1.05;
export const KNOB_LOCAL = [1.45, 3.4, -0.42];   // the corridor-side knob on the leaf (mirror of the apartment side's 0.38)

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || ''; const T = TAGS[tag]; if (!T) throw new Error('S07: unknown tag ' + tag);
  const rep = { tag, beat: T.beat, t: +T.t.toFixed(3) };
  const scene = new THREE.Scene();
  const s = setupStateP4('S07', { beat: T.beat, t: P(params, 't', T.t) });
  const apt = makeApartmentP4(s); scene.add(apt);
  apt.userData.corridorWild(true);
  const fd = apt.userData.frontDoor;
  // the corridor-side knob (mirrored from the apartment side)
  const leaf = apt.getObjectByName('FRONT_DOOR_LEAF');
  { const src = []; leaf.traverse((m) => { if (m.isMesh && (m.geometry.type === 'SphereGeometry' || m.geometry.type === 'CylinderGeometry') && Math.abs(m.position.y - 3.4) < 0.3) src.push(m); });
    for (const m of src) { const c = m.clone(); c.position.z = -m.position.z - 0.04; c.rotation.x = -m.rotation.x; c.name = 'FRONT_DOOR_KNOB_CORRIDOR'; m.parent.add(c); }
    rep.knobParts = src.length; }
  fd.setOpen(P(params, 'open', s.frontDoorOpen * P(params, 'openK', OPEN_K)));
  // the dead corridor lamp (its house) stays dead: no warm sheen off the spill in this shot
  apt.traverse((o) => { if (o.name === 'CORRIDOR_LAMP_DEAD') { o.material = o.material.clone(); o.material.color.setHex(P(params, 'lampHex', 0x26272a)); o.material.roughness = 0.95; if ('clearcoat' in o.material) o.material.clearcoat = 0; } });
  apt.updateMatrixWorld(true);
  const knob = leaf.localToWorld(v3(KNOB_LOCAL));
  // it, where it is (the far end of the apartment): never on screen from the cut on 'One' (the mask below)
  const guest = makeFrozenGuest(scene);
  // the boys
  const milo = makeMilo(), brody = makeBrodyP3({ sandals: true }); scene.add(milo, brody);
  const mr = milo.userData.rig, br = brody.userData.rig;
  const M = MILO_S07[tag];
  standAt(milo, v3(P(params, 'milo', M.pos)), P(params, 'miloYaw', M.yaw));
  if (tag === 'end') {
    rep.reach = aimArmTo(milo, mr.armL, knob);   // pulling the door shut by the knob, left hand
    mr.armR.rotation.set(-0.15, 0, 0.12);
  } else {
    // backing out, eyes on the apartment: the left hand still on the open door's edge side, the right arm loose
    mr.armL.rotation.set(-0.55, 0, -0.1); mr.armR.rotation.set(-0.1, 0, 0.12);
    mr.legL.rotation.x = 0.2; mr.legR.rotation.x = -0.2;   // the step back
  }
  rep.miloLook = lookAtP4(milo, V(0.3, 4.6, -4.5), { maxYaw: 0.6, maxPitch: 0.3 });   // down the hall
  standAt(brody, v3(P(params, 'brody', BRODY_S07.pos)), P(params, 'brodyYaw', BRODY_S07.yaw));
  basketOnHip(brody, makeLaundryBasket());
  br.armR.rotation.set(-0.1, 0, -0.12);
  { const tw = P(params, 'brodyTwist', BRODY_S07.twist); if (tw) { br.body.rotation.y += tw; brody.updateMatrixWorld(true); } }
  rep.brodyLook = lookAtP4(brody, v3(P(params, 'brodyLookAt', BRODY_S07.look)), { maxYaw: 1.3, maxPitch: 0.4 });   // back down the corridor
  brody.updateMatrixWorld(true); milo.updateMatrixWorld(true);
  const camera = mkCam(W, H, v3(P(params, 'cam', CAMERA.pos)), v3(P(params, 'look', CAMERA.target)), P(params, 'fov', CAMERA.fov));
  const open = fd.hinge ? -fd.hinge.rotation.y : s.frontDoorOpen;
  const L = lightStateP4(renderer, scene, apt, 'corridor-dark', { camera, open, at: V(-1.2, 4.0, -15.4), fill: P(params, 'fill', LIGHTS_S07.fill), hall: P(params, 'hall', LIGHTS_S07.hall), spill: P(params, 'spill', LIGHTS_S07.spill) });
  const rk = P(params, 'rim', LIGHTS_S07.rim) * Math.max(0.35, open / 1.05);
  if (rk > 0) {   // DOOR_RIM: the doorway's warm light on the boys' shoulders and heads (a soft spot from inside the door, no shadow)
    const sp = new THREE.SpotLight(0xffb070, rk, 0, 0.55, 0.8, 0); sp.position.set(0.0, 6.2, -12.6); sp.target.position.set(-1.4, 4.6, -16.0);
    sp.castShadow = false; sp.name = 'DOOR_RIM'; scene.add(sp, sp.target);
  }
  { const fh = P(params, 'fillHex', LIGHTS_S07.fillHex); if (fh != null && L.fill) L.fill.color.setHex(fh); }   // a less blue render fill: Brody's yellow shirt stays yellow
  const kk = P(params, 'kick', LIGHTS_S07.kick);
  if (kk > 0) {   // BRODY_KICK: a faint warm-neutral lift on Brody's shirt from the lens side (no shadow), so the yellow reads
    const sp = new THREE.SpotLight(0xffe2b8, kk, 0, 0.12, 0.9, 0); sp.position.set(2.5, 7.5, -27.0); sp.target.position.copy(brody.position).setY(3.4);
    sp.castShadow = false; sp.name = 'BRODY_KICK'; scene.add(sp, sp.target);
  }
  const fk = P(params, 'far', LIGHTS_S07.far);
  if (fk > 0) {   // FAR_GLOW: the propped beam's warm bounce on the living room's far wall, seen down the hall over the boys (no shadow)
    const sp = new THREE.SpotLight(0xffa860, fk, 0, 0.75, 1.0, 0); sp.position.copy(v3(P(params, 'farFrom', LIGHTS_S07.farFrom))); sp.target.position.copy(v3(P(params, 'farAt', LIGHTS_S07.farAt)));
    sp.castShadow = false; sp.name = 'FAR_GLOW'; scene.add(sp, sp.target);
  }
  L.finish();
  const bh = brodyHeadPoints(brody), mh = mr.head.getWorldPosition(V(0, 0, 0));
  rep.state = { light: L.name, open: +open.toFixed(3), place: s.place, milo: s.milo, brody: s.brody, basket: s.basket, guestOnScreenOK: s.guestOnScreenOK, clock: s.clock, b08dur: +B08_DUR.toFixed(2) };
  if (params.report) {
    const knee = (fig, leg) => fig.userData.rig[leg].localToWorld(V(0, -1.0, 0));
    const pts = { brodyFace: bh.face, brodyHead: bh.centre, miloHead: mh, brodyKneeL: knee(brody, 'legL'), brodyKneeR: knee(brody, 'legR'), miloKneeL: knee(milo, 'legL'), miloKneeR: knee(milo, 'legR'),
      knob, wristband: br.armR.localToWorld(V(0, -1.6, 0)), hallGlow: V(0, 4.5, -4.8), doorTop: V(0, 8.0, -13.84) };
    rep.px = pxP4(camera, pts);
    rep.layout = layoutP4(rep.px, ['brodyHead', 'miloHead']);
    // the floor in front of the door: the height of the frame's bottom edge over it (> 0: not in frame), from the corridor
    // floor's near edge to the threshold; and the lowest visible floor point (z) at the frame's centre line
    camera.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(); const bottom = [];
    for (const x of [-0.95, 0, 0.95]) { ray.setFromCamera(new THREE.Vector2(x, -1), camera); const d = ray.ray.direction, o = ray.ray.origin;
      const at = (z) => +(o.y + d.y * (z - o.z) / d.z).toFixed(2);
      bottom.push({ ndcX: x, yOverFloorAt: { 'z-18.85': at(-18.85), 'z-16': at(-16), 'z-14.35 (threshold)': at(-14.35) }, hitsFloorAtZ: +(o.z + d.z * (-o.y / d.y)).toFixed(2) }); }
    rep.frameBottom = bottom;
    const count = maskCounter(renderer, scene, Math.round(W / 4), Math.round(H / 4));
    rep.itVisiblePx = count(camera, [guest]);   // pixels of it through this lens (at quarter size): must be 0
    rep.camera = { pos: r2(camera.position), target: P(params, 'look', CAMERA.target), fov: camera.fov };
    console.error('REPORT ' + JSON.stringify(rep));
  }
  return shotBake(renderer, scene, camera, W, H, { focus: mh.clone().lerp(bh.centre, 0.5), aperture: P(params, 'ap', 0.0003), maxblur: 0.008, exposure: P(params, 'exposure', LIGHTS_S07.exposure),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: { grain: 0.05, vignette: 0.5 } });
}
