// Shared materials and geometry helpers for the blocky toy-figure look.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  // characters
  miloSkin: 0xc8925f, miloHair: 0x141414, hoodie: 0x3d3f44, joggers: 0x18181b, sock: 0xf2f2f2,
  brodySkin: 0xf3c9a8, beanie: 0xff6a13, tee: 0xe8b21c, shorts: 0xd42a2a, sandalBlue: 0x2f6fe0, sandalGreen: 0x2fb35a,
  momSkin: 0xc8925f, momHair: 0x8a3b1f, cardigan: 0xd8c29d, momTee: 0xf5f5f0, jeans: 0x8fb0d6, purse: 0xb98a55,
  guestSkin: 0x8d8a85, blazer: 0x1b2440,
  // set
  wall: 0xe9e4da, floor: 0x5a3a24, door: 0xefeadf, couch: 0xc9b694, fridge: 0xeee3c4, paper: 0xe9dcaa, tape: 0xd9c98a,
  brass: 0xc29a45, frame: 0xf4f1ea,
};

export function plastic(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: o.roughness ?? 0.36, metalness: 0, clearcoat: o.clearcoat ?? 0.7,
    clearcoatRoughness: o.clearcoatRoughness ?? 0.22, ...(o.extra || {}),
  });
}
export function matte(color, roughness = 0.82, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
}
export function brass() {
  return new THREE.MeshPhysicalMaterial({ color: C.brass, metalness: 0.95, roughness: 0.28, clearcoat: 0.3 });
}
export function emissive(color, intensity = 2.5) {
  return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity });
}

export function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

export function rbox(w, h, d, mat, r = 0.08, seg = 3) {
  const rr = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  return shadowed(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, rr), mat));
}

// A cylinder with softly rounded top and bottom edges (toy head shape).
export function roundedCylinderGeometry(radius, height, bevel = 0.12, radial = 48) {
  const pts = [new THREE.Vector2(0, -height / 2)];
  const seg = 8;
  for (let i = 0; i <= seg; i++) {
    const a = -Math.PI / 2 + (i / seg) * (Math.PI / 2);
    pts.push(new THREE.Vector2(radius - bevel + Math.cos(a) * bevel, -height / 2 + bevel + Math.sin(a) * bevel));
  }
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * (Math.PI / 2);
    pts.push(new THREE.Vector2(radius - bevel + Math.cos(a) * bevel, height / 2 - bevel + Math.sin(a) * bevel));
  }
  pts.push(new THREE.Vector2(0, height / 2));
  return new THREE.LatheGeometry(pts, radial);
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Dark wooden plank floor texture.
export function woodTexture(repeatX = 4, repeatY = 4) {
  const t = canvasTexture(1024, 1024, (g, w, h) => {
    const planks = 8;
    for (let i = 0; i < planks; i++) {
      const base = 70 + ((i * 37) % 25);
      g.fillStyle = `rgb(${base + 18},${base - 10},${base - 38})`;
      g.fillRect(0, (i * h) / planks, w, h / planks);
      for (let k = 0; k < 60; k++) {
        const y = (i * h) / planks + ((k * 53) % (h / planks));
        g.strokeStyle = `rgba(30,15,5,${0.05 + ((k * 7) % 10) / 120})`;
        g.lineWidth = 1 + (k % 3);
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 3, w * 0.6, y - 3, w, y + 1); g.stroke();
      }
      g.fillStyle = 'rgba(10,5,2,0.85)';
      g.fillRect(0, ((i + 1) * h) / planks - 3, w, 3);
      const off = ((i * 311) % w);
      g.fillRect(off, (i * h) / planks, 3, h / planks);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  return t;
}
