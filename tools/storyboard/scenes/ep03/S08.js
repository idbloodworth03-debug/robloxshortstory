// S08 (Part 3; B07 THE REVEAL, reused dark and empty for B16). A local three.js storyboard mockup (not AI output).
// B07 (from the 0.4 s cut, held 0.9 s silent before the line): Milo's bedroom doorway from the living room, high and
//   behind Brody's right shoulder. The monster whole in the gray-gold dawn (the one key, from inside the bare window,
//   aimed ON it: its head, shoulders and hinge-side arm catch it), stooped in the doorway with its feet on the
//   threshold, frozen mid-reach over Brody: the fingers stop a visible gap short of his face (55 px at 1080 from this
//   lens). Brody (B07 pose: arms still open, head tipped back) is the one in danger.
// B16 (tag 'b16', 'b16-end'): the same framing, dark, the door open on the black room, EMPTY. The warm flashlight beam
//   (from Milo at MILO_BEAM_SPOT, off frame, S19's BULB) lands on the doorway on frame 1 (b16), then drifts right off it in the silence (b16-end).
//   Brody is not here (he's at his own door): the frame holds only the doorway.
// CHEAT (noted for the report): the frozen reach is solved so the gap also reads from THIS lens (s0110-stage.js
//   S08_CAM); a camera behind Brody otherwise sees the hand over his head. That pulls the fingertips ~0.36 units further
//   from his face than REF-P3's profile-only solve (3D gap ~0.59 vs 0.23). S02-S10 all use this one frozen reach.
// params: { tag: '' | 'b16' | 'b16-end', beat, t, cam, look, fov, key, keyAt, hemi, exposure, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, DOORS, doorPt } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, screenGapPx, clearance3D, S08_CAM } from './s0110-stage.js';
import { BULB } from './S19.js';   // B16-B19: Milo's flashlight, the same bulb as S19 / S20

// REVIEW (look): the lens is lower-left of the old one and wider (S08_CAM stays the reach's solve camera): the whole
// figure from its head to its knees in the doorway, Brody smaller (beanie and shoulders, bottom left), the gap 65 px.
export const S08_VIEW = { pos: [-4.6, 9.3, 9.8], target: [-6.9, 3.3, -1.0], fov: 74 };
export const CAMERA = { pos: S08_VIEW.pos, target: S08_VIEW.target, fov: S08_VIEW.fov,
  label: "THE REVEAL: high behind Brody's right shoulder, into Milo's doorway; the monster whole in the dawn, frozen mid-reach (B07); dark and empty in the beam (B16)" };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const b16 = tag.startsWith('b16');
  const beat = params.beat || (b16 ? 'B16' : 'B07');
  const t = params.t ?? (b16 ? (tag === 'b16-end' ? 3.82 : 0.05) : 1.0);
  const s = setupStateP3('S08', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  const camera = mkCam(W, H, P(params, 'cam', S08_VIEW.pos), P(params, 'look', S08_VIEW.target), P(params, 'fov', S08_VIEW.fov));
  const rep = { beat, t, light: s.light };
  let focus, L;
  if (!b16) {
    const st = stageMiloDoor(scene, { W, H });
    st.arm('reach');                       // B07: the frozen reach (one pose from here to B13)
    st.brodyPose({ hug: s.hugK, look: 0.42 }); // arms still open, looking up at it
    const gp = guestPointsP3(st.guest);
    focus = gp.head.clone().lerp(st.bh.centre, 0.5);
    L = lightState(renderer, scene, apt, 'dawn', { at: v3(P(params, 'keyAt', [-6.2, 4.6, -1.2])), intensity: P(params, 'key', 45), hemi: P(params, 'hemi', 0.55), angle: 0.8, penumbra: 0.8 });
    Object.assign(rep, { gapPx: +screenGapPx(camera, W, H, st.guest, 'L', st.brody).toFixed(1), gap3D: +clearance3D(st.guest, 'L', st.brody).min.toFixed(3), solve: { delta: +st.rg.delta.toFixed(3), refDelta: +st.rg.refDelta.toFixed(3), profilePx: +st.rg.profilePx.toFixed(1) },
      px: pixels(camera, W, H, { top: gp.top, peep: gp.peephole, tipL: gp.tipL, brodyHead: st.bh.centre, sillL: doorPt(DOORS.milo, -1.5, 0, 0), sillR: doorPt(DOORS.milo, 1.5, 0, 0), lintel: doorPt(DOORS.milo, 0, 7.25, 0) }) });
  } else {
    // B16: the beam from Milo (off frame left, at MILO_BEAM_SPOT) on the empty doorway, then drifting right off it
    const D = DOORS.milo;
    // REVIEW: the hot spot centred on the doorway at head height (5.4), a narrower beam, and a shorter drift (it ends
    // on the wall just right of the casing, left of x 900)
    const at0 = doorPt(D, 0, 5.4, -0.6), at1 = doorPt(D, 3.3, 5.4, 0.4); // the doorway -> the wall right of it (toward the hall)
    const at = at0.clone().lerp(at1, s.beamDrift);
    focus = doorPt(D, 0, 4.0, 0);
    L = lightState(renderer, scene, apt, 'flashlight', { camera, from: v3(P(params, 'from', BULB)), at, intensity: P(params, 'key', 150), angle: P(params, 'angle', 0.26), penumbra: 0.35, fill: P(params, 'fill', 0.2), hemi: P(params, 'hemi', 0.05) });
    Object.assign(rep, { beamDrift: s.beamDrift, px: pixels(camera, W, H, { bulb: v3(BULB), at, sillL: doorPt(D, -1.5, 0, 0), sillR: doorPt(D, 1.5, 0, 0), lintel: doorPt(D, 0, 7.25, 0) }) });
  }
  L.finish();
  if (params.report) console.error('REPORT ' + JSON.stringify(rep));
  return bake(renderer, scene, camera, W, H, { focus, exposure: P(params, 'exposure', b16 ? 1.45 : 1.1) });
}
