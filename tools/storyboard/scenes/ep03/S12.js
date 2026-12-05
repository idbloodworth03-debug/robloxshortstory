// S12 (Part 3, B11 from 'Pitch', about 3.2 s): Brody's POV into its peephole. A local three.js storyboard mockup (a 2D
// comp drawn in the render's overlay pass; not AI output, not a final frame).
// His eye is a finger's width (0.42) off the brass, so the door peephole fills the frame: a round fisheye ring of brass
// sunk in its putty-gray head (out of focus, in daylight round the edge), and inside the glass, pitch black.
// FRAMES (params.tag):
//   ''       S12.png        'Pitch black inside.': the brass ring, dim; the glass pitch black with only a faint curved
//                           glass sheen so it reads as a lens and not a hole.
//   'blink'  S12-blink.png  'Then the black blinks.' (6 frames): something closes across the glass, half way, its edge a
//                           wet dark sheen, and a faint brass rim along the inner edge of the ring catches the light.
//                           Then it opens again (the same as S12.png). It is held (daylight): a blink is all it does.
// LAYOUT: the ring centred above the caption band (centre y 840, outer radius 360 of 1920), so the caption sits on its
// black lower edge; nothing to read under the UI zones. No text.
// CAMERA (for the floor plan only): Brody's eye 0.42 out along the lens axis, looking into the lens.
import * as THREE from 'three';
import { segOf, SEGS, FPS, lidCover, bump } from '../../lib/ep03-anim-g4.js';

export const CAMERA = { pos: [-6.6, 6.54, 1.5], target: [-6.6, 6.7, 1.11], fov: 90, label: 'S12' };

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }

// ============================================================================================ step 4: the animation
// The S12 segment of edit/timeline.json (episode f975-f1072, 98 frames; B11 from the cut on 'Pitch').
// Local three.js / 2D-overlay animation (not AI output). Still mode (params.tag) is unchanged.
//   f0-f58   'Pitch black inside.': his eye drifts a hair with his breath (4 px down and back, zero at f1 = S12.png)
//   f63-f68  [blink-pov f63, episode f1038-f1043] 'Then the black blinks.': the lid closes across the glass by the
//            monster's own blink table (lib/ep03-guest-pose.js LID via lidCover: covered 0.55, 0.9, 1, 1, 0.9, 0.55;
//            f63 = S12-blink.png), the faint brass rim catching the light while it is shut
//   f69-f97  open again and DEAD STILL to the cut (the hold after the scare); only the film grain lives (per frame)
const A12 = { still: 1, blink: 63, breath: [1, 58] };
const GRAIN = (f) => (f === A12.still ? 11 : f === A12.blink ? 77 : 1009 + 7 * f);   // the stills' seeds on their frames
// the frame state: still mode from the tag, animation mode from the local time
function frameState(params, t) {
  const seg = segOf(params, 'S12');
  if (!seg.anim) { const blink = params.tag === 'blink'; return { lid: blink ? 0.45 : 1, seed: blink ? 77 : 11, dx: 0, dy: 0 }; }
  const f = Math.round(t * FPS), lid = 1 - lidCover(SEGS.S12.frame0 / FPS + f / FPS), b = bump(f, ...A12.breath);
  return { lid, seed: GRAIN(f), dx: 2 * b, dy: 4 * b };
}

export default async function ({ W, H, params }) {
  const tag = params.tag || '';
  if (!['', 'blink'].includes(tag)) throw new Error('S12: unknown tag ' + tag);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, W / H, 0.01, 100);
  camera.position.set(...CAMERA.pos); camera.lookAt(...CAMERA.target);
  const k = W / 1080;
  const cx = 540 * k, cy = 840 * k;
  const R = { outer: 360 * k, flangeIn: 250 * k, glass: 236 * k };
  const overlay = (g, _W, _H, t = 0) => {
    const fs = frameState(params, t), blink = fs.lid < 1;
    g.save(); g.translate(fs.dx * k, fs.dy * k);
    // 1. its head, out of focus, right against the eye: putty gray in daylight, darker toward the frame edge
    //    (Brody's own head shades the lower right)
    g.fillStyle = '#080807'; g.fillRect(-20 * k, -20 * k, W + 40 * k, H + 40 * k);
    let r = g.createRadialGradient(cx - 120 * k, cy - 260 * k, 60 * k, cx, cy, 1150 * k);
    r.addColorStop(0, '#8a857c'); r.addColorStop(0.35, '#6e6a62'); r.addColorStop(0.7, '#2f2d29'); r.addColorStop(1, '#0b0a09');
    g.fillStyle = r; g.fillRect(-20 * k, -20 * k, W + 40 * k, H + 40 * k);
    // a soft contact shadow round the flange
    r = g.createRadialGradient(cx, cy, R.outer * 0.95, cx, cy, R.outer * 1.35);
    r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.beginPath(); g.arc(cx, cy, R.outer * 1.35, 0, Math.PI * 2); g.fill();
    // 2. the brass flange: a dull ring, lit from the upper left (the window), fisheye-bowed
    r = g.createLinearGradient(cx - R.outer, cy - R.outer, cx + R.outer, cy + R.outer);
    r.addColorStop(0, '#806536'); r.addColorStop(0.45, '#574320'); r.addColorStop(1, '#231a0c');
    g.fillStyle = r; g.beginPath(); g.arc(cx, cy, R.outer, 0, Math.PI * 2); g.arc(cx, cy, R.flangeIn, 0, Math.PI * 2, true); g.fill();
    // its bevel: a darker inner step down to the glass
    r = g.createRadialGradient(cx, cy, R.glass, cx, cy, R.flangeIn);
    r.addColorStop(0, '#120d06'); r.addColorStop(1, '#3a2c14');
    g.fillStyle = r; g.beginPath(); g.arc(cx, cy, R.flangeIn, 0, Math.PI * 2); g.arc(cx, cy, R.glass, 0, Math.PI * 2, true); g.fill();
    // the outer lip highlight (soft, the window)
    g.strokeStyle = 'rgba(214,180,110,0.35)'; g.lineWidth = 6 * k;
    g.beginPath(); g.arc(cx, cy, R.outer - 6 * k, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
    // 3. the glass: pitch black
    g.fillStyle = '#010101'; g.beginPath(); g.arc(cx, cy, R.glass, 0, Math.PI * 2); g.fill();
    // a faint curved sheen so it reads as a fisheye lens, not a hole
    g.save(); g.beginPath(); g.arc(cx, cy, R.glass, 0, Math.PI * 2); g.clip();
    g.strokeStyle = 'rgba(150,150,160,0.10)'; g.lineWidth = 18 * k;
    g.beginPath(); g.arc(cx + 40 * k, cy + 50 * k, R.glass * 0.92, Math.PI * 1.12, Math.PI * 1.42); g.stroke();
    g.strokeStyle = 'rgba(150,150,160,0.05)'; g.lineWidth = 8 * k;
    g.beginPath(); g.arc(cx - 20 * k, cy - 10 * k, R.glass * 0.55, Math.PI * 1.7, Math.PI * 1.9); g.stroke();
    if (blink) {
      // the black blinks: a lid closes across the glass from the top, half way. It is a shade off black, with a wet
      // edge that catches a little light, so the movement reads inside the black
      // (the edge's offset from the ring centre: 10 at LID 0.45 = the still; past the glass bottom when shut, LID 0)
      const edgeY = cy + (10 + (0.45 - fs.lid) * 490.909) * k;
      g.fillStyle = '#16120d';
      g.beginPath(); g.moveTo(cx - R.glass - 4, cy - R.glass - 4); g.lineTo(cx + R.glass + 4, cy - R.glass - 4);
      g.lineTo(cx + R.glass + 4, edgeY - 40 * k); g.quadraticCurveTo(cx, edgeY + 70 * k, cx - R.glass - 4, edgeY - 40 * k); g.closePath(); g.fill();
      const lg = g.createLinearGradient(0, cy - R.glass, 0, edgeY + 30 * k);
      lg.addColorStop(0, 'rgba(0,0,0,0.6)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lg; g.fill();
      g.strokeStyle = 'rgba(190,160,110,0.45)'; g.lineWidth = 5 * k;
      g.beginPath(); g.moveTo(cx - R.glass, edgeY - 40 * k); g.quadraticCurveTo(cx, edgeY + 70 * k, cx + R.glass, edgeY - 40 * k); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = 10 * k;
      g.beginPath(); g.moveTo(cx - R.glass, edgeY - 28 * k); g.quadraticCurveTo(cx, edgeY + 84 * k, cx + R.glass, edgeY - 28 * k); g.stroke();
    }
    g.restore();
    if (blink) {
      // a faint brass rim catches the light round the inner edge of the ring
      g.strokeStyle = 'rgba(236,196,112,0.55)'; g.lineWidth = 4 * k;
      g.beginPath(); g.arc(cx, cy, R.flangeIn - 3 * k, Math.PI * 0.9, Math.PI * 1.75); g.stroke();
      g.strokeStyle = 'rgba(236,196,112,0.25)'; g.lineWidth = 3 * k;
      g.beginPath(); g.arc(cx, cy, R.flangeIn - 3 * k, Math.PI * 1.75, Math.PI * 2.1); g.stroke();
    }
    // 4. the frame: vignette (his own head and lashes close the edges) and film grain
    r = g.createRadialGradient(cx, cy, R.outer * 1.1, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,0.85)');
    g.fillStyle = r; g.fillRect(-20 * k, -20 * k, W + 40 * k, H + 40 * k);
    g.restore();
    const img = g.getImageData(0, 0, W, H), d = img.data, rnd = rng(fs.seed);
    for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 14; d[i] = Math.max(0, Math.min(255, d[i] + n)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n)); }
    g.putImageData(img, 0, 0);
  };
  if (params.report) console.error('REPORT ' + JSON.stringify({ tag, ring: { cx: 540, cy: 840, outer: 360, glass: 236 }, camera: CAMERA }));
  return { scene, camera, overlay, post: { grain: 0, vignette: 0 }, exposure: 1 };
}
