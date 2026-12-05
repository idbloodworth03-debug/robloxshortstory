// S05 (Part 3; B04, B06, B15): close on its three long fingers. A local three.js storyboard mockup (not AI output).
// B04 START (S05.png, t 0, creep 0): low and right of its hand, in the room: the three gray fingers, one joint too
//   many, lying across the latch-side casing in the dark (REF-P3 'hand-dark' is closer still: its lens can't hold the
//   hand once it lifts off, so this lens is pulled back and lower to hold both frames, and wide enough (fov 52) that the
//   fingertips sit inside the frame, clear of the right UI: tips at x ~800, y ~870 of 1080x1920).
// B04 END (S05-end.png, t 2.7, creep 0.15): the same lens: the hand has peeled off the casing and crept out a hand's
//   width (about 1.9 units of its huge hand) into the room toward Brody (off frame, behind the lens's left), the
//   fingers hanging and curled like a spider's legs.
// B06 (S05-b06.png, t 3.0, creep 0.51 from the state): wider, from the hall-mouth side, low: Brody's grin at frame
//   left, its arm coming down out of the dark at frame right, the fingers hanging toward him; the gap between them wide
//   open (the state's creep is only halfway to the frozen reach here, 4.1 units from his face; "an inch closer" reads
//   as closer than B04, not an inch from his face: see the report).
// B15 (S05-b15.png, t 8.52, 'sunset-strip', slide 0.3): REF-P3 'sunset-strip': the frozen reach (no creep, no
//   motion: it is lit), the last thin orange strip from the window sliding off its fingertips; Brody is at his own door
//   (not in frame).
// LIGHT: 'dark' (B04, B06: the render fill near the hand, REF hand-dark's numbers); 'sunset-strip' (B15: REF's numbers).
// Only the creep moves, and only in the dark. Nothing touches: the B06 gap is reported in px.
// REVIEW (step 3): the creep has no upward lift (s0110-stage creepPoint): the hand peels off and travels level; the grip
//   wraps joint by joint (0.35, 0.5, 0.6, 0.6: the tips go round behind the casing's edge, s0110-stage GRIP.to). B06: the
//   fill centred nearer his face (his grin reads) and exposure 2.0; the profile two-shot lens the review gave can't hold
//   both here (his face is 5.2 units from the fingers along the wall: at fov 70 one of them is always off the frame).
// params: { tag: '' | 'end' | 'b06' | 'b15', beat, t, k (creep), cam, look, fov, fill, hemi, exposure, slide, w, wrap, report }
import * as THREE from 'three';
import { setupStateP3, lightState, makeApartmentP3, DUSK_LADDER, STRIP_FROM, DUSK_EXPOSURE } from '../../lib/ep03-set.js';
import { stageMiloDoor, mkCam, bake, P, v3, V, pixels, guestPointsP3, guestFingertip, screenGapPx, clearance3D } from './s0110-stage.js';

export const CAMERA = { pos: [-1.6, 4.4, 1.6], target: [-4.0, 4.7, -2.85], fov: 52,
  b06: { pos: [1.95, 3.6, -1.2], target: [-5.5, 4.9, 3.0], fov: 60 },
  b15: { pos: 'tip + (-2.7, 0.8, 1.9)', target: 'tip + (0.35, -0.35, -0.45)', fov: 40 },
  label: "close on its three fingers: curled on the casing, creeping toward Brody (dark); B06 along the creep toward his grin; B15 the last orange strip sliding off them" };

export default async function ({ W, H, params, renderer }) {
  const tag = params.tag || '';
  const beat = params.beat || (tag === 'b06' ? 'B06' : tag === 'b15' ? 'B15' : 'B04');
  const t = params.t ?? (tag === 'end' ? 2.7 : tag === 'b06' ? 3.0 : tag === 'b15' ? 8.52 : 0);
  const s = setupStateP3('S05', { beat, t });
  const scene = new THREE.Scene();
  const apt = makeApartmentP3(s); scene.add(apt);
  { const n = apt.userData.fridge && apt.userData.fridge.userData.note; if (n) n.visible = false; }
  const b15 = beat === 'B15';
  const st = stageMiloDoor(scene, { W, H });
  const k = P(params, 'k', s.creep);
  if (b15) { st.arm('reach'); st.brody.visible = false; } // B15: frozen reach; Brody is at his own door
  else { st.arm('creep', k, params.wrap ? { to: params.wrap } : {}); st.brodyPose({ hug: 1, look: 0.42 }); }
  const kn = st.grip0.knuckle, tip = guestFingertip(st.guest, 'L', 1);
  let pos, look, fov;
  if (tag === 'b06' || beat === 'B06') { pos = v3(CAMERA.b06.pos); look = v3(CAMERA.b06.target); fov = CAMERA.b06.fov; }
  else if (b15) { pos = tip.clone().add(v3(P(params, 'b15Off', [-2.7, 0.8, 1.9]))); look = tip.clone().add(v3(P(params, 'b15Look', [0.35, -0.35, -0.45]))); fov = 40; } // aimed below the tips: they sit at y ~975, above the caption band
  else { pos = v3(CAMERA.pos); look = v3(CAMERA.target); fov = CAMERA.fov; } // B04: one locked lens, start and end
  const camera = mkCam(W, H, P(params, 'cam', pos), P(params, 'look', look), P(params, 'fov', fov));
  let L;
  // REVIEW (B15): the last step of the dusk ladder (0.25) and the strip from STRIP_FROM, so the band's edge shows on the
  // casing and the wall just past the fingertips as it slides off
  if (b15) L = lightState(renderer, scene, apt, 'sunset-strip', { at: tip.clone().add(V(0, 0.45, 0)), w: P(params, 'w', s.stripW ?? 0.55), slide: P(params, 'slide', s.stripSlide ?? 0),
    from: STRIP_FROM, intensity: P(params, 'key', 200), level: P(params, 'level', DUSK_LADDER['S05-b15']), ...(params.hemi !== undefined ? { hemi: params.hemi } : {}) });
  else L = lightState(renderer, scene, apt, 'dark', { camera, at: (beat === 'B06' ? tip.clone().lerp(st.bh.centre, 0.65) : kn.clone()), fill: P(params, 'fill', 0.6), hemi: P(params, 'hemi', 0.09) });
  L.finish();
  const gp = guestPointsP3(st.guest);
  if (params.report) console.error('REPORT ' + JSON.stringify({ beat, t, creep: +k.toFixed(3), light: s.light, slide: s.stripSlide,
    gapPx: b15 ? null : +screenGapPx(camera, W, H, st.guest, 'L', st.brody).toFixed(1), gap3D: b15 ? null : +clearance3D(st.guest, 'L', st.brody).min.toFixed(3),
    cam: camera.position.toArray().map((x) => +x.toFixed(2)), look: v3(P(params, 'look', look)).toArray().map((x) => +x.toFixed(2)),
    tipW: tip.toArray().map((x) => +x.toFixed(2)), bhW: st.bh.centre.toArray().map((x) => +x.toFixed(2)),
    px: pixels(camera, W, H, { tip, knuckle: kn, brodyHead: st.bh.centre, head: gp.head }) }));
  return bake(renderer, scene, camera, W, H, { focus: tip, exposure: P(params, 'exposure', b15 ? DUSK_EXPOSURE['S05-b15'] : beat === 'B06' ? 2.0 : 1.7) });
}
