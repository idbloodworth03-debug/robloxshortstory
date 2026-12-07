// S14 (Part 4 "Never Dark", B13 from the cut on 'If' 0:53.0, and B14 from the cut on 'It' 0:58.87): Milo, chest up, the
// thinking shot. RE-STAGE B (step 4, approved by the creator: "raise the S14 camera"): the lens raised to 4.4 (0.4 above
// his shoulders, about his chin's height; the old lens sat at 4.0, 3.6 away, tilted up 13 degrees from under his chin, so
// the flat underside of his head was the biggest shape), 4.7 away (Fix phase; 4.0 before), 13 degrees round from his
// facing toward his left (the window side, the same side of the line as before), about level (0.9 degrees down; the
// head kept above the caption band). His head turned 17 degrees to his
// right and tipped back 25 degrees: his face three-quarter front to the lens, so it reads at phone size (both eyes, the
// brows, the mouth; the near eye about 14 x 24 px at 360 x 640, 17 x 29 at the push's end), his eyeline going up-left into the open frame, to the
// glowing ceiling panels that fill the top third of the frame above and behind his head; the underside of his head is a
// narrow band under the face. Lit flat from everywhere (the shadowless rig: no shadow under his chin, none in his eye
// sockets). His hair matte black (the bible's lock; mean luminance about 32-36, < 70). A slow push-in (12.5 %).
// B13 'If it's ever in here, it never moves again.': the chin lift that began in S09b (a cut on the action) lands, then he
// is very still (breathing only). B14 'It gets close. The lights come back.': his head ticks to another panel on 'close',
// and once more, smaller, on 'lights', as if counting them. Where he stands is where he looked down at his own feet in S09
// (B13). Screen direction: he faces frame left (his gaze up-left), as in the approved S14. A local three.js render (not AI
// output). Light: 'laundromat'.
// FRAMES (params.tag; each still IS a frame of the animation, rendered through the same code):
//   ''     S14.png      S14a f8  (B13 'If' + 0.25): the chin lift has landed; eyes on the panels; the push-in's start.
//   'end'  S14-end.png  S14a f74 (B13 4.3): the end of the slow push-in, the same look (closer).
//   'b14'  S14-b14.png  S14b f18 (B14 'It' + 0.6): the push again from its start; the head ticked to another panel.
// CAMERA below (start) and CAMERA.end, made from CAM_S14 (lens spec relative to his head). params: CAM / CAMEND / HEAD
// (partial overrides), k (push), f (a still's frame), report, hairMask, hair.
// ANIMATION (Part 4 step 4, segments S14a / S14b; render_timeline.py passes params.segment): see 'the motion' below.
import * as THREE from 'three';
import { LAUND } from '../../lib/ep04-set.js';
import { C } from '../../lib/materials.js';
import { P, r2, laundBase, makeMiloL, plantLegs, standAt, pixels, layoutL, screenBox, V } from '../../lib/ep04-shots-laund.js';
import { segOfG5, animBakeL, driveDryer, subsOf, F, sine, sineSpan, tickTo, breath, lerp } from '../../lib/ep04-anim-g5.js';

// where he stands: S09's spot for him (scenes/ep04/S09.js SPOTS_S09.milo = tile (7, 5) + (0.48, 0.34), yaw 0.3), fixed
// here so this lens never depends on another module
export const MILO_S14 = { spot: [1.73, 0, -5.91], yaw: 0.3 };
// the lens, relative to his head's centre (rest pose): az = how far round from his facing toward his LEFT (rad), dist =
// horizontal distance, y = lens height (world; his shoulders are at 3.95-4.0, his chin at rest 4.08), up = the aim point
// above his head's centre, side = the aim point along the lens's right (negative: he sits right of centre, looking
// up-left into the open frame), fov (vertical).
export const CAM_S14 = {
  start: { az: 0.22, dist: 4.7, y: 4.4, up: -0.33, side: -0.15, fov: 60 },   // (Fix phase) about level (0.9 deg down), the lens 0.4 above his shoulders
  end: { az: 0.22, dist: 4.15, y: 4.42, up: -0.375, side: -0.12, fov: 58 },   // the push: 11.7 % of the distance
};
// (Fix phase, look review: the chin underside sat in the caption band, y 1204-1269, and the hair reached x 991 at the
// push's end) the lens 0.7 further back (4.0 -> 4.7, the push 4.7 -> 4.15) and aimed 0.2-0.27 lower: his head is about
// 15 % smaller and sits higher, so the whole head box stays in y 434-1108 (top zone < 330 and caption band 1150-1270
// clear) and x 276-906 (side columns clear) on every frame of the push, the panels still fill the top third above and
// behind it; the near eye 14 x 24 px at phone size at the push's start, 17 x 29 at its end.
// his head: the S09 look-down it lifts from (S09-b13's pitch), the chin-up pitch, its yaw (toward the lens side +), and
// the two ticks (B14): each a change of yaw / pitch / roll from the last look
export const HEAD_S14 = { down: 0.5, downYaw: 0, tilt: -0.44, yaw: -0.3, roll: -0.05,
  tick1: { dy: -0.14, dp: -0.03, dr: -0.02, at: 13 }, tick2: { dy: -0.07, dp: -0.025, dr: -0.012, at: 45 } };
// his hair: matte (see below) with a little warm bounce on the fringe (S14_HAIR_BOUNCE): mean luminance < 70
export const HAIR_S14 = { matte: true, bounce: 1.5 };
export const TAGS = { '': { seg: 'S14a', f: 8 }, end: { seg: 'S14a', f: 74 }, b14: { seg: 'S14b', f: 18 } };

const HEAD_C_Y = 4 + 0.08 + 1.15 / 2;   // his head's centre (figures.js: torso top 4, gap 0.08, HEAD_H 1.15)
export function camOf(spec, { spot = MILO_S14.spot, yaw = MILO_S14.yaw } = {}) {
  const hc = V(spot[0], HEAD_C_Y, spot[2]);
  const a = yaw + spec.az, dir = V(Math.sin(a), 0, Math.cos(a));
  const pos = hc.clone().addScaledVector(dir, spec.dist); pos.y = spec.y;
  const right = V(-dir.z, 0, dir.x).multiplyScalar(-1);   // the lens looks along -dir: its right = (-dir) x up
  const target = hc.clone().add(V(0, spec.up, 0)).addScaledVector(right, spec.side);
  return { pos: pos.toArray().map((x) => +x.toFixed(3)), target: target.toArray().map((x) => +x.toFixed(3)), fov: spec.fov };
}
export const CAMERA = { ...camOf(CAM_S14.start), label: 'S14', end: camOf(CAM_S14.end) };

// ================================================================================================ the motion
// S14a (80 f, B13 from 'If'): the chin lift is ONE sine move from S09b f40 (his head down at pitch +0.5, yaw 0, looking
// at his socks) to S14a f8 (pitch HEAD.tilt -0.44, yaw -0.3, roll -0.05): 23 frames (0.77 s), cut on the action at
// S09b's end (S14a f0 is 15/23 of the way in time, 73 % of the way in angle: pitch -0.186, yaw -0.219; the move is
// slowing; S09b's side of it is G3's). Then very still to the end: breathing only (a calm, small
// cycle); 'idea-note' (f56, music) adds nothing. The push-in: k 0 at f8 (S14.png) to 1 at f74 (S14-end), a sine ease
// over f0-f79 (already drifting at the cut, still drifting at the end).
// S14b (84 f, B14 from 'It'): the same lens again from the push's start (the same k curve over f0-f83, k 0 at f8, 1 at
// f78); the head starts on S14a's last look; tick 1 lands on 'close' (f13), tick 2 on 'lights' (f45): each a 6-frame
// sine with a 10 % overshoot that settles over 5 frames (eyes panel to panel, as if counting); 'back.' (f63) adds
// nothing: he holds on the panels to the cut.
// The running dryer turns from EPISODE time in every frame and sub-frame (driveDryer; it is behind him, out of frame).
export const S14_MOTION = { lift: { from: -15, to: 8 }, pushA: [0, 79, 8, 74], pushB: [0, 83, 8, 78], tick: { dur: 6, os: 0.1, settle: 5 },
  breath: { rate: 3.4, amt: 0.6 } };

function build({ W, H, params, renderer }) {
  const { s, scene, L4, lt } = laundBase(renderer, 'S14', 'B13', 2.1);
  const milo = makeMiloL(); scene.add(milo);
  standAt(milo, V(...MILO_S14.spot), MILO_S14.yaw);
  const mr = milo.userData.rig;
  mr.head.rotation.order = 'YXZ';   // the neck turns, then the head nods in the turned frame
  // the hair meshes (the cap, the band, the fringe spikes and the tufts share one material: C.miloHair)
  const hairMeshes = []; mr.head.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === C.miloHair) hairMeshes.push(o); });
  // matte hair for this shot (under the glowing ceiling the molded hair's clearcoat and env reflections read light gray;
  // the bible: messy BLACK molded-plastic hair): no clearcoat, no env reflection, a little warm specular
  const HR = P(params, 'hair', HAIR_S14);
  const hairMat = new THREE.MeshPhysicalMaterial({ color: C.miloHair, roughness: HR.bounce ? 0.7 : 1, metalness: 0, clearcoat: 0, envMapIntensity: 0,
    specularIntensity: HR.bounce ? 0.25 : 0, specularColor: new THREE.Color(0xffc48a) });
  if (HR.matte) for (const m of hairMeshes) m.material = hairMat;
  if (HR.bounce) {   // a little warm bounce (low, in front of his face): a warm sheen on the black hair, never gray; fixed in the room
    const fwdM = V(Math.sin(milo.rotation.y), 0, Math.cos(milo.rotation.y));
    const bl = new THREE.PointLight(0xffb070, HR.bounce, HR.reach || 1.7, 2); bl.name = 'S14_HAIR_BOUNCE';
    bl.position.copy(mr.head.localToWorld(V(0.35, 1.25, 0.75))); scene.add(bl); void fwdM;
  }
  if (params.hairMask) for (const m of hairMeshes) m.material = new THREE.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false });
  mr.armL.rotation.set(0.03, 0, 0.04); mr.armR.rotation.set(0.03, 0, -0.04);
  plantLegs(milo, [mr.legR, mr.legL]);
  milo.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera(CAM_S14.start.fov, W / H, 0.05, 200);
  lt.finish();
  return { s, scene, L4, lt, milo, mr, hairMeshes, camera };
}

function play(seg, b, params) {
  const { L4, milo, mr, camera } = b;
  const A = S14_MOTION, HD = { ...HEAD_S14, ...P(params, 'HEAD', {}) };
  const CS = { start: { ...CAM_S14.start, ...P(params, 'CAM', {}) }, end: { ...CAM_S14.end, ...P(params, 'CAMEND', P(params, 'CAM', {})) } };
  const c0 = camOf(CS.start), c1 = camOf(CS.end), look = V();
  const kOf = sineSpan(...(seg.id === 'S14b' ? A.pushB : A.pushA));
  const bodyY = mr.body.position.y, legY = [mr.legL.position.y, mr.legR.position.y];
  const tk = A.tick;
  const headAt = (f) => {
    if (seg.id === 'S14a') {
      const e = f < A.lift.to ? sine((f - A.lift.from) / (A.lift.to - A.lift.from)) : 1;
      return [lerp(HD.down, HD.tilt, e), lerp(HD.downYaw, HD.yaw, e), lerp(0, HD.roll, e)];
    }
    const e1 = tickTo(f, HD.tick1.at, tk), e2 = tickTo(f, HD.tick2.at, tk);
    return [HD.tilt + HD.tick1.dp * e1 + HD.tick2.dp * e2, HD.yaw + HD.tick1.dy * e1 + HD.tick2.dy * e2, HD.roll + HD.tick1.dr * e1 + HD.tick2.dr * e2];
  };
  const setState = (t) => {
    const f = t * 30;
    driveDryer(L4, seg.ep(t));
    // the lens
    const k = P(params, 'k', kOf(f));
    camera.position.set(...c0.pos.map((x, i) => lerp(x, c1.pos[i], k)));
    look.set(...c0.target.map((x, i) => lerp(x, c1.target[i], k)));
    camera.fov = lerp(c0.fov, c1.fov, k); camera.lookAt(look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    // Milo: the head, then the breath (the soles stay on the tile)
    mr.body.position.y = bodyY; mr.legL.position.y = legY[0]; mr.legR.position.y = legY[1];
    const [hp, hy, hr] = headAt(f);
    const br = breath(t, { rate: A.breath.rate, anchor: seg.id === 'S14a' ? F(8) : F(18), amt: A.breath.amt });
    mr.head.rotation.set(hp + br.nod, hy, hr);
    mr.body.position.y += br.dy; mr.legL.position.y -= br.dy; mr.legR.position.y -= br.dy;
    milo.updateMatrixWorld(true);
  };
  const subs = seg.id === 'S14a' ? subsOf([[0, 9, 2]], 1) : subsOf([[HD.tick1.at - tk.dur, HD.tick1.at + 3, 2], [HD.tick2.at - tk.dur, HD.tick2.at + 3, 2]], 1);
  const focus = () => mr.head.localToWorld(V(0, 0.05, 0.62));
  return { setState, subs, focus, kOf };
}

// head-local points on the face decal (figures.js faceDecal: a 0.95 pi wrap, 0.897 tall, 0.02 down; FACES.milo)
const R = 0.624, th = (u) => (u - 0.5) * 0.95 * Math.PI, yv = (v) => 0.4485 - v * 0.897 - 0.02;
const onFace = (u, v) => V(R * Math.sin(th(u)), yv(v), R * Math.cos(th(u)));
function report(b, W, H, seg, f, kOf) {
  const { camera, mr, milo, hairMeshes, s } = b;
  camera.updateMatrixWorld(true); milo.updateMatrixWorld(true);
  const L = (p) => mr.head.localToWorld(p.clone());
  const pts = { eyeL: L(onFace(0.585, 0.47)), eyeR: L(onFace(0.415, 0.47)), browL: L(onFace(0.585, 0.27)), browR: L(onFace(0.415, 0.27)), mouth: L(onFace(0.5, 0.74)),
    face: L(V(0, 0, 0.62)), chin: L(V(0, -0.575, 0.5)), headTop: L(V(0, 0.75, 0)), panel: V(0, LAUND.ceilY, -6.0) };
  const px = pixels(camera, W, H, pts);
  const rep = { seg: seg.id, f, k: +kOf(f).toFixed(3), head: mr.head.rotation.toArray().slice(0, 3).map((x) => +x.toFixed(3)), dryer: s.dryer };
  rep.px = px; rep.layout = layoutL(px, ['eyeL', 'eyeR', 'browL', 'browR', 'mouth', 'chin']);
  // the eye ovals at phone size (360 x 640): their projected width x height (px)
  const eye = (u) => { const c = onFace(u, 0.47), a = pixels(camera, W, H, { l: L(onFace(u - 0.03, 0.47)), r: L(onFace(u + 0.03, 0.47)), t: L(onFace(u, 0.36)), b: L(onFace(u, 0.58)) }); void c;
    const ph = W / 360; return [+(Math.hypot(a.r[0] - a.l[0], a.r[1] - a.l[1]) / ph).toFixed(1), +(Math.hypot(a.b[0] - a.t[0], a.b[1] - a.t[1]) / ph).toFixed(1)]; };
  rep.eyePhone = { L: eye(0.585), R: eye(0.415) };
  // how square on are the face and the head's flat underside to the lens (1 = square on, <= 0 = turned away / hidden)
  const toCam = (p) => camera.position.clone().sub(p).normalize();
  const nFace = V(0, 0, 1).transformDirection(mr.head.matrixWorld), nUnder = V(0, -1, 0).transformDirection(mr.head.matrixWorld);
  rep.faceToLens = +nFace.dot(toCam(pts.face)).toFixed(3); rep.underToLens = +nUnder.dot(toCam(L(V(0, -0.575, 0)))).toFixed(3);
  // projected areas (px^2 at 1080 x 1920): the underside disc (if it faces the lens) vs the face's front
  const area = (ring) => { let a = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
  const proj = (p) => { const v = p.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const under = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; under.push(proj(L(V(0.62 * Math.sin(a), -0.575, 0.62 * Math.cos(a))))); }
  const front = []; for (const [u, v] of [[0.3, 0.1], [0.4, 0.1], [0.5, 0.1], [0.6, 0.1], [0.7, 0.1], [0.7, 0.9], [0.6, 0.9], [0.5, 0.9], [0.4, 0.9], [0.3, 0.9]]) front.push(proj(L(onFace(u, v))));
  rep.underArea = rep.underToLens > 0 ? Math.round(area(under)) : 0; rep.faceArea = Math.round(area(front));
  rep.headBox = screenBox(camera, [mr.head], W, H); rep.hairBox = screenBox(camera, hairMeshes, W, H); rep.miloBox = screenBox(camera, [milo], W, H);
  rep.camera = { pos: r2(camera.position), fov: +camera.fov.toFixed(2) };
  rep.runningDryer = screenBox(camera, [b.L4.userData.running.group], W, H);
  console.error('REPORT ' + JSON.stringify(rep));
}

export default async function (args) {
  const { W, H, params, renderer } = args;
  let seg = segOfG5(params, 'S14'), still = null;
  if (!seg.anim) {   // still mode: the tag's frame of its segment
    const tag = params.tag || ''; still = TAGS[tag]; if (!still) throw new Error('S14: unknown tag ' + tag);
    seg = segOfG5({ segment: still.seg }, 'S14');
  }
  const b = build(args);
  const { setState, subs, focus, kOf } = play(seg, b, params);
  const job = animBakeL(renderer, b.scene, b.camera, W, H, { focus, ap: P(params, 'ap', 0.0008), vig: P(params, 'vig', 0.12), setState, subs });
  if (still) {
    const t = F(P(params, 'f', still.f)), up = job.update;
    job.update = () => up(t);
    if (params.report) { setState(t); report(b, W, H, seg, t * 30, kOf); }
  } else if (params.report) { const up = job.update; job.update = (t, info) => { up(t, info); report(b, W, H, seg, Math.round(t * 30), kOf); }; }
  job.g5 = { seg, setState, ...b };
  return job;
}
