// Sci-fi props for the storybook night (format sci-fi-short): things in the sky and the things people carry under it.
//   skyMoon      a moon disc for the night sky: a soft-limbed face with a few craters and a halo. It faces the lens
//                (billboard) and ignores fog, so place it far out (200-320 from the camera; the far plane is 400) and
//                high (y 80-180). params: r (disc radius, 16), color ('#f4f0dc'), halo (x the halo size, 2.6),
//                glow (halo strength, 0.55), lit (0..1: the whole disc dims to a dark ghost at 0; key it to blink),
//                craters (true), seed. Pose keys: lit, glow, halo (a blink is two quick lit keys: 1 -> 0.15 -> 1).
//   handLantern  a small carried lantern: a metal cap and base, four glass panes round a flame, a bail handle. It is a
//                light source when lit (night.exterior gives it a warm point light that follows it). params: on (true),
//                color ('#ffcf7a'), k (glow strength, 3.0), lit (0..1, pose key: dims the flame and its light).
//                Hold it with attach: '<cast>.handR' (its grip is the handle top).
// Every prop is blank: no text, no logos, no symbols.
import * as THREE from 'three';
import { plastic, metal, glow, rbox, cyl, canvasTexture, mulberry32 } from '../render/materials.js';

const G = () => new THREE.Group();
const put = (g, m, x = 0, y = 0, z = 0, ry = 0) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m; };
const TEX = new Map();
const ctex = (key, make) => { if (!TEX.has(key)) TEX.set(key, make()); return TEX.get(key); };

/** The moon's face: a pale disc, a soft darker limb, a few round grey craters (seeded), transparent outside the disc. */
function moonFace(seed) {
  return ctex(`moonface|${seed}`, () => canvasTexture(256, 256, (c, w, h) => {
    const r = mulberry32(seed), R = w / 2 - 2;
    const base = c.createRadialGradient(w * 0.44, h * 0.42, R * 0.1, w / 2, h / 2, R);
    base.addColorStop(0, '#ffffff'); base.addColorStop(0.7, '#f1f1f1'); base.addColorStop(1, '#c8c8cc');
    c.fillStyle = base; c.beginPath(); c.arc(w / 2, h / 2, R, 0, Math.PI * 2); c.fill();
    c.save(); c.beginPath(); c.arc(w / 2, h / 2, R, 0, Math.PI * 2); c.clip();
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.78, cr = R * (0.06 + r() * 0.13);
      const x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d;
      c.fillStyle = `rgba(150,150,160,${0.22 + r() * 0.2})`; c.beginPath(); c.arc(x, y, cr, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(x - cr * 0.18, y - cr * 0.18, cr * 0.72, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }));
}
/** A soft round additive halo texture. */
const haloTex = () => ctex('halo', () => canvasTexture(128, 128, (c, w, h) => {
  const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
}));

export const SCIFI = {
  skyMoon({ r = 16, color = '#f4f0dc', halo = 2.6, glow: gk = 0.55, lit = 1, craters = true, seed = 3 } = {}) {
    const g = G(), col = new THREE.Color(color);
    const faceM = new THREE.MeshBasicMaterial({ map: craters ? moonFace(seed) : null, color: col.clone(), transparent: true, fog: false, depthWrite: false });
    const face = new THREE.Mesh(new THREE.CircleGeometry(r, 64), faceM);
    const haloM = new THREE.MeshBasicMaterial({ map: haloTex(), color: col.clone(), transparent: true, opacity: gk, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const hal = new THREE.Mesh(new THREE.PlaneGeometry(2 * r * halo, 2 * r * halo), haloM);
    hal.position.z = -0.5; g.add(hal); g.add(face);
    for (const m of [face, hal]) { m.castShadow = false; m.receiveShadow = false; m.renderOrder = -1; }
    const ghost = new THREE.Color('#2a3550');
    g.userData.pose = ({ lit: l = lit, glow: gg = gk, halo: hh = halo } = {}) => {
      const k = Math.max(0, Math.min(1, l));
      faceM.color.copy(ghost).lerp(col, 0.25 + 0.75 * k); faceM.opacity = 0.55 + 0.45 * k;
      haloM.opacity = gg * k; hal.scale.setScalar(hh / halo);
    };
    g.userData.pose({});
    g.userData.billboard = true; g.userData.noShadow = true;
    return g;
  },
  handLantern({ on = true, color = '#ffcf7a', k = 3.0, lit = 1 } = {}) {
    const g = G(), iron = metal('#3a3632', { roughness: 0.45 });
    put(g, rbox(0.56, 0.12, 0.56, iron, 0.04), 0, 0.06, 0);                    // base
    put(g, rbox(0.62, 0.14, 0.62, iron, 0.05), 0, 0.98, 0);                    // cap
    put(g, cyl(0.12, 0.26, 0.2, iron, 12), 0, 1.14, 0);                        // chimney
    for (const [x, z] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) put(g, rbox(0.06, 0.82, 0.06, iron, 0.02), x, 0.52, z); // corner posts
    const glass = on ? glow(color, k * 0.45) : plastic('#e8e2d0', { roughness: 0.1, clearcoat: 1 });
    put(g, rbox(0.44, 0.76, 0.44, glass, 0.03), 0, 0.52, 0);                    // the panes (lit through)
    const flameM = on ? glow('#fff2c0', k) : plastic('#d8d0c0');
    const flame = put(g, new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), flameM), 0, 0.5, 0); flame.scale.set(1, 1.6, 1);
    const bail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 20, Math.PI), iron); bail.position.y = 1.22; g.add(bail); // the handle
    const mats = on ? [glass, flameM] : [], m0 = mats.map((m) => m.emissiveIntensity);
    g.userData.glow = mats; g.userData.light = [0, 0.5, 0]; g.userData.lightColor = color; g.userData.hand = [0, 1.42, 0];
    g.userData.lit = on ? lit : 0;
    g.userData.pose = ({ lit: l = lit } = {}) => { const kk = on ? Math.max(0, l) : 0; mats.forEach((m, i) => (m.emissiveIntensity = m0[i] * kk)); g.userData.lit = kk; };
    g.userData.pose({});
    return g;
  },
};
