// Props for an impact story (format sci-fi-short; first used by Nine Hours): the sky, the mountain, the road out.
//   newStar      a bright new star you can see in daylight: a white core, a soft halo and thin glint spikes. Faces the
//                lens (billboard), ignores fog: place it far and high like skyMoon. params: r (3), color ('#fff6dc'),
//                rays (4), lit (0..1), twinkle (0.12). Pose keys: lit, r (grows the whole star).
//   meteor       a lumpy glossy rock with glowing cracks, a fiery halo and a tail. params: r (4), heat (0..1, the cracks),
//                glow (halo strength, 1), tail (0..1+, length x r*7), dir ([x, y, z] the way it travels: the tail points
//                the other way), spin (turns per minute, 2), color, fire ('#ff8a2a'), seed, fog (false: the rock ignores the
//                scene fog like the halo and tail, so it reads far off; true to let it fade). Pose keys: heat, glow, tail.
//   birdFlock    a flock of small dark birds circling a point, wings flapping; at `leaveAt` (shot seconds) they all
//                leave at once (each within 0.4 s) toward `dir` (degrees, 0 = +z), climbing, and are gone ~5 s later.
//                params: n (14), r (9, circle radius), color ('#3a3430'), size (1), speed (12), rise (0.35), seed.
//   observatory  a round stone drum with a white dome, a slit and a telescope poking out of it, a door toward +z.
//                params: r (6), h (7), wall, dome, trim, door, slit (true), scope (true), aim ([az, el] degrees: where the
//                slit and the telescope point, az 0 = +z, the door side), lit (0..1, the windows; pose key).
//                userData.top = the dome top.
//   mountain     a big backdrop mountain with a flat top (for the observatory), grass low and rock high, an optional
//                snow cap and a zigzag dirt path down the face toward +z. params: r (120, base radius), h (95), top
//                (10, the flat top's radius), color, rock, snow (null or a colour), path (true), seed. Stand it at
//                y -0.3 (its base is a disc under the ground). It ignores the scene fog and bakes in a light haze
//                instead (haze 0.22, hazeColor), so it reads from far off. userData.top = the flat top's centre.
//   river        a straight glossy river along z with low stone banks. params: len (220), w (12), color, bank, bankW.
//                Its water is never a place to stand (background life keeps off it).
//   stoneBridge  an arched stone bridge along z (walk over it): a humped deck, an arch opening, parapets.
//                params: len (24), w (6), rise (2.6, deck crown above the ground), span (12, the arch), color, cap.
//                Stand a cast member on it with floor: ground. userData.crown = [0, deck height, 0].
//   cart         a two-wheeled wooden hand cart with its shafts down on the ground. params: color, wheel, load (hay |
//                crates | sacks | none), hay ('#e6c45a'), wheelOff (false: true = the right wheel off and flat on the
//                ground, the bed tipped onto that side), eaten (0..1, pose key: the hay load goes down).
//   barn         a red plank barn with a big open doorway toward +z, white X-braced door leaves, a pitched roof, straw
//                and hay inside. params: w (11), d (13), h (5.5, the eaves), wall, trim, roof, open (0..1 the door
//                leaves; pose key), hay (true). userData.door = [0, 0, d/2] (the doorway's middle at the ground).
//   bucket       a small wooden well bucket with an iron band, a rope handle and water in it; `steam` (0..1, pose key)
//                sends a few soft wisps up from the water (animated). params: color, water, steam.
//   cupShelf     a plank board with two shelves of cups, bowls and standing plates (a bakery or kitchen wall);
//                `shake` (0..1, pose key) makes every piece chatter and hop (animated). params: cups (6), wood, shake.
//                Its back is at z 0, it faces +z; the top shelf is at y 2.3, the bottom at y 1.0.
//   rope         a sagging rope between two world points (place it at [0, 0], facing 0). params: from [x, y, z],
//                to [x, y, z], sag (0.4), r (0.05), color.
// Every prop is blank: no text, no logos, no symbols. Animated props use userData.tick(t) (shot seconds).
import * as THREE from 'three';
import { plastic, matte, metal, glow, rbox, cyl, canvasTexture, mulberry32, shadowed } from '../render/materials.js';

const G = () => new THREE.Group();
const put = (g, m, x = 0, y = 0, z = 0, ry = 0) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m; };
const TEX = new Map();
const ctex = (key, make) => { if (!TEX.has(key)) TEX.set(key, make()); return TEX.get(key); };
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const haloTex = () => ctex('ihalo', () => canvasTexture(128, 128, (c, w, h) => {
  const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.6)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
}));
const starTex = (rays) => ctex(`star|${rays}`, () => canvasTexture(256, 256, (c, w, h) => {
  const cx = w / 2, cy = h / 2;
  const gr = c.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.07, 'rgba(255,255,255,1)'); gr.addColorStop(0.16, 'rgba(255,255,255,0.5)');
  gr.addColorStop(0.42, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  const n = Math.max(1, Math.round(rays / 2));
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(cx, cy); c.rotate((i * Math.PI) / n);
    const lg = c.createLinearGradient(-w / 2, 0, w / 2, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(0, -4); c.lineTo(w / 2, 0); c.lineTo(0, 4); c.closePath(); c.fill();
    c.restore();
  }
}));
const crackTex = (seed) => ctex(`crack|${seed}`, () => canvasTexture(512, 256, (c, w, h) => {
  const r = mulberry32(seed);
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < 26; i++) {
    let x = r() * w, y = h * (0.12 + r() * 0.76), a = r() * Math.PI * 2;
    const lw = 2 + r() * 5;
    c.strokeStyle = `rgba(255,${150 + Math.floor(r() * 80)},70,1)`; c.lineWidth = lw;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * (10 + r() * 22); y += Math.sin(a) * (8 + r() * 16); c.lineTo(x, y); }
    c.stroke();
    c.strokeStyle = 'rgba(255,240,200,0.9)'; c.lineWidth = lw * 0.35; c.stroke();
  }
}));
const tailTex = () => ctex('tail', () => canvasTexture(16, 256, (c, w, h) => {
  const lg = c.createLinearGradient(0, 0, 0, h); // canvas top = the tail's far tip (transparent), bottom = at the rock
  lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.55, 'rgba(255,255,255,0.25)'); lg.addColorStop(0.9, 'rgba(255,255,255,0.85)'); lg.addColorStop(1, 'rgba(255,255,255,1)');
  c.fillStyle = lg; c.fillRect(0, 0, w, h);
}));
const rippleTex = () => ctex('ripple', () => {
  const t = canvasTexture(256, 256, (c, w, h) => {
    const r = mulberry32(41);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(220,236,255,${0.35 + r() * 0.4})`; const x = r() * w, y = r() * h; c.fillRect(x, y, 4 + r() * 10, 1.5 + r() * 1.5); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});

export const IMPACT = {
  newStar({ r = 3, color = '#fff6dc', rays = 4, lit = 1, twinkle = 0.12 } = {}) {
    const g = G(), col = new THREE.Color(color);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2 * r * 2.2, 2 * r * 2.2),
      new THREE.MeshBasicMaterial({ map: haloTex(), color: col.clone(), transparent: true, opacity: 0.55, depthWrite: false, fog: false, toneMapped: false }));
    const star = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r),
      new THREE.MeshBasicMaterial({ map: starTex(rays), color: col.clone(), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    halo.position.z = -0.2; g.add(halo); g.add(star);
    for (const m of [halo, star]) { m.castShadow = false; m.receiveShadow = false; m.renderOrder = -1; }
    let L = lit, S = 1;
    g.userData.pose = ({ lit: l = lit, r: rr = r } = {}) => { L = Math.max(0, Math.min(1, l)); S = rr / r; };
    g.userData.tick = (t) => {
      const tw = 1 - twinkle * (0.5 + 0.5 * Math.sin(t * 9.1)) * (0.5 + 0.5 * Math.sin(t * 3.7 + 1));
      star.material.opacity = L * tw; halo.material.opacity = 0.55 * L * (0.9 + 0.1 * tw);
      star.scale.setScalar(S * (0.94 + 0.06 * tw)); halo.scale.setScalar(S); star.rotation.z = 0.04 * Math.sin(t * 1.3);
    };
    g.userData.tick(0);
    g.userData.billboard = true; g.userData.noShadow = true;
    return g;
  },

  meteor({ r = 4, heat = 0.7, glow: gk = 1, tail = 1, dir = [0.55, -0.35, 0.75], spin = 2, color = '#4a423c', fire = '#ff8a2a', seed = 5, fog = false } = {}) {
    const g = G(), rnd = mulberry32(seed);
    const geo = new THREE.IcosahedronGeometry(1, 5), p = geo.attributes.position, v = new THREE.Vector3();
    const lobes = Array.from({ length: 8 }, () => [new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), (rnd() - 0.35) * 0.3]);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize(); let k = 1;
      for (const [d, a] of lobes) k += a * Math.pow(Math.max(0, v.dot(d)), 3);
      v.multiplyScalar(r * k); p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const rockM = new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.4, emissive: new THREE.Color(fire), emissiveMap: crackTex(seed), emissiveIntensity: heat * 3, fog });  // a sky object: unfogged by default, or it fades to the sky colour far off
    const rock = shadowed(new THREE.Mesh(geo, rockM)); g.add(rock);
    const haloM = new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(fire), transparent: true, opacity: 0.8 * gk, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const halo = new THREE.Sprite(haloM); halo.scale.setScalar(r * 5.5); g.add(halo);
    const d = new THREE.Vector3(...dir).normalize(), len = r * 7;
    const tailG = G(); tailG.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().negate()); g.add(tailG);
    const mkTail = (rad, c, op) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 32, 1, true).rotateX(Math.PI), // the wide end at the rock
        new THREE.MeshBasicMaterial({ map: tailTex(), color: new THREE.Color(c), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.position.y = len / 2; m.castShadow = false; tailG.add(m); return m;
    };
    const tails = [mkTail(r * 1.15, fire, 0.75), mkTail(r * 0.6, '#ffe2a8', 0.8)];
    const op0 = tails.map((m) => m.material.opacity);
    g.userData.pose = ({ heat: hh = heat, glow: gg = gk, tail: tt = tail } = {}) => {
      rockM.emissiveIntensity = Math.max(0, hh) * 3; haloM.opacity = 0.8 * Math.max(0, gg);
      tailG.scale.set(1, Math.max(1e-3, tt), 1); tails.forEach((m, i) => (m.material.opacity = op0[i] * Math.min(1, tt * 2)));
    };
    g.userData.pose({});
    g.userData.tick = (t) => { rock.rotation.set(t * spin * 0.07, t * spin * 0.1, 0); };
    g.userData.tick(0);
    return g;
  },

  birdFlock({ n = 14, r = 9, color = '#3a3430', size = 1, speed = 12, rise = 0.35, leaveAt = null, dir = 0, seed = 2 } = {}) {
    const g = G(), rnd = mulberry32(seed), bodyM = plastic(color, { roughness: 0.5 }), beakM = plastic('#e8a03a');
    const D = ((dir ?? 0) * Math.PI) / 180, out = new THREE.Vector3(Math.sin(D), 0, Math.cos(D));
    const birds = [];
    for (let i = 0; i < n; i++) {
      const b = G(), s = size * (0.85 + rnd() * 0.3);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), bodyM); body.scale.set(0.8, 0.7, 1.45); b.add(body);
      put(b, new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bodyM), 0, 0.12, 0.46);
      const bk = put(b, new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 8), beakM), 0, 0.1, 0.72); bk.rotation.x = Math.PI / 2;
      const tl = put(b, rbox(0.34, 0.05, 0.36, bodyM, 0.02), 0, 0.02, -0.55); tl.rotation.x = -0.15;
      const wings = [-1, 1].map((sd) => { const pv = G(); pv.position.set(sd * 0.18, 0.1, 0.02); const w = rbox(0.95, 0.05, 0.42, bodyM, 0.02); w.position.x = sd * 0.47; pv.add(w); b.add(pv); return [pv, sd]; });
      b.scale.setScalar(s); g.add(b);
      birds.push({ b, wings, ph: rnd() * Math.PI * 2, rad: r * (0.5 + rnd() * 0.5), ht: (rnd() - 0.5) * r * 0.35, w: (speed * (0.8 + rnd() * 0.3)) / (r * 0.85),
        flap: 8 + rnd() * 4, lag: rnd() * 0.4, spread: [(rnd() - 0.5) * 0.5, rnd() * 0.25] });
    }
    const circ = (B, t) => { const a = B.ph + t * B.w; return { x: Math.cos(a) * B.rad, y: B.ht + Math.sin(t * 1.3 + B.ph) * 0.6, z: Math.sin(a) * B.rad, a }; };
    g.userData.tick = (t) => {
      for (const B of birds) {
        const t0 = leaveAt === null || leaveAt === undefined ? Infinity : leaveAt + B.lag;
        let x, y, z, yaw, flapK = 1;
        if (t < t0) { const c = circ(B, t); x = c.x; y = c.y; z = c.z; yaw = Math.atan2(-Math.sin(c.a), Math.cos(c.a)); } // the tangent (counter-clockwise seen from above)
        else {
          const c = circ(B, t0), te = t - t0, side = new THREE.Vector3(out.z, 0, -out.x);
          const v = out.clone().addScaledVector(side, B.spread[0]); v.y = rise + B.spread[1]; v.normalize();
          const dist = speed * (te + 0.35 * te * te);
          x = c.x + v.x * dist; y = c.y + v.y * dist; z = c.z + v.z * dist;
          const ty = Math.atan2(-Math.sin(c.a), Math.cos(c.a)), oy = Math.atan2(v.x, v.z), k = Math.min(1, te / 0.5);
          let dy = oy - ty; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
          yaw = ty + dy * k; flapK = 1.5;
          B.b.visible = te < 6;
        }
        B.b.position.set(x, y, z); B.b.rotation.set(0, yaw, 0);
        const f = Math.sin(t * B.flap * flapK + B.ph) * 0.85;
        for (const [pv, sd] of B.wings) pv.rotation.z = sd * f;
      }
    };
    g.userData.tick(0);
    return g;
  },

  observatory({ r = 6, h = 7, wall = '#c2b49a', dome = '#5f9a92', trim = '#8a6a4a', door = '#6a4228', slit = true, scope = true, lit = 0, aim = [0, 38] } = {}) {
    const g = G(), stone = plastic(wall, { roughness: 0.7 }), trimM = plastic(trim, { roughness: 0.6 });
    put(g, shadowed(cyl(r, r * 1.06, h, stone, 48)), 0, h / 2, 0);
    put(g, shadowed(cyl(r * 1.1, r * 1.1, 0.5, trimM, 48)), 0, h, 0);
    put(g, shadowed(cyl(r * 1.12, r * 1.12, 0.35, trimM, 48)), 0, 0.18, 0);
    const domeM = new THREE.MeshPhysicalMaterial({ color: dome, roughness: 0.25, clearcoat: 1, metalness: 0.15 });
    put(g, shadowed(new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), domeM)), 0, h + 0.25, 0);
    const turn = G(); turn.position.y = h + 0.25; turn.rotation.y = ((aim[0] ?? 0) * Math.PI) / 180; g.add(turn); // the dome turns to aim
    if (slit) { // a dark band over the dome toward the aim (phi pi/2 is local +z)
      const sm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.0, 6, 16, Math.PI / 2 - 0.13, 0.26, 0.05, Math.PI / 2 - 0.05), matte('#1c2030', 0.9));
      turn.add(sm);
    }
    if (scope) { // the telescope through the slit, tilted up to the aim's elevation
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 8.5, 24), new THREE.MeshPhysicalMaterial({ color: '#e8e2d4', roughness: 0.3, clearcoat: 1 }));
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.3, 24), metal('#c8a04a'));
      const piv = G(); piv.position.set(0, r * 0.3, 0); piv.rotation.x = ((90 - (aim[1] ?? 38)) * Math.PI) / 180; turn.add(piv);
      tube.position.y = 4.2; ring.position.y = 8.2; piv.add(shadowed(tube)); piv.add(ring);
    }
    // the door (+z) and four small windows round the drum
    const dg = G(); dg.position.set(0, 0, r * 1.02); g.add(dg);
    put(dg, rbox(2.0, 3.6, 0.4, plastic(door, { roughness: 0.6 }), 0.1), 0, 1.9, 0);
    put(dg, rbox(2.5, 0.4, 0.5, trimM, 0.1), 0, 3.9, 0);
    const glassOff = plastic('#2a3248', { roughness: 0.2, clearcoat: 1 }), glassOn = glow('#ffd08a', 1.6);
    const wins = [];
    for (const a of [40, 140, 220, 320]) {
      const rad = (a * Math.PI) / 180, wm = rbox(1.0, 1.5, 0.3, glassOff, 0.08);
      wm.position.set(Math.sin(rad) * r * 1.01, h * 0.62, Math.cos(rad) * r * 1.01); wm.rotation.y = rad; g.add(wm); wins.push(wm);
    }
    g.userData.glow = [];
    g.userData.pose = ({ lit: l = lit } = {}) => { for (const w of wins) w.material = l > 0.05 ? glassOn : glassOff; glassOn.emissiveIntensity = 1.6 * Math.max(0, l); g.userData.glow = l > 0.05 ? [glassOn] : []; };
    g.userData.pose({});
    g.userData.top = [0, h + r, 0]; g.userData.dynamic = true; // its windows light up (pose)
    return g;
  },

  mountain({ r = 120, h = 95, top = 10, color = '#6fa452', rock = '#8c8174', snow = null, path = true, pathColor = '#d8b47e', haze = 0.16, hazeColor = '#cfe2f2', seed = 7 } = {}) {
    const RS = 180, HS = 48, geo = new THREE.CylinderGeometry(top, r, h, RS, HS, false);
    geo.translate(0, h / 2, 0);
    const p = geo.attributes.position, n = p.count, side = (RS + 1) * (HS + 1), rnd = mulberry32(seed);
    const waves = Array.from({ length: 6 }, (_, i) => ({ k: [2, 3, 5, 7, 11, 13][i], a: 0.11 / Math.sqrt([2, 3, 5, 7, 11, 13][i]), ph: rnd() * 6.28, sk: (rnd() - 0.5) * 6 }));
    const cG = new THREE.Color(color), cR = new THREE.Color(rock), cS = snow ? new THREE.Color(snow) : null, cP = new THREE.Color(pathColor), cH = new THREE.Color(hazeColor);
    const cols = new Float32Array(n * 3), c = new THREE.Color();
    const pathAt = (u) => Math.PI / 2 + 0.3 * Math.sin(u * Math.PI * 4.5) * (1 - 0.4 * u); // zigzag down the +z face
    for (let i = 0; i < n; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const u = y / h, th = Math.atan2(z, x);
      let noise = 0; for (const W of waves) noise += W.a * Math.sin(W.k * th + W.ph + u * W.sk);
      let rock01 = 0, onPath = false;
      if (i < side) { // the slopes: a concave profile (steeper near the top), lumpy all round, flat cap untouched
        const rad = top + (r - top) * Math.pow(1 - u, 1.45), f = 1 - Math.pow(u, 3);
        const rr = rad * (1 + noise * f);
        x = Math.cos(th) * rr; z = Math.sin(th) * rr;
        y += noise * h * 0.06 * u * (1 - u);
        rock01 = sstep(0.55, 0.7, u + noise * 1.4);
        if (path) { let d = th - pathAt(u); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; onPath = Math.abs(d) < 0.045 && u < 0.97; }
      } else rock01 = y > h * 0.5 ? 0.85 : 0;
      p.setXYZ(i, x, y, z);
      c.copy(cG).lerp(cR, rock01);
      if (cS) c.lerp(cS, sstep(0.8, 0.88, u + noise * 0.6) * (i < side ? 1 : 0));
      if (onPath) c.copy(cP);
      c.lerp(cH, haze * (0.6 + 0.4 * u)); // a little aerial haze baked in (it ignores the scene fog, so it stays readable far off)
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false }));
    m.receiveShadow = true; m.castShadow = false;
    const g = G(); g.add(m); g.userData.top = [0, h, 0];
    g.userData.dynamic = true; // never merged into the set's static meshes (the merge keeps no vertex colours)
    return g;
  },

  river({ len = 220, w = 12, color = '#4f8fd0', bank = '#a8946e', bankW = 1.6 } = {}) {
    const g = G(), rt = rippleTex().clone(); rt.needsUpdate = true; rt.repeat.set(w / 14, len / 14);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshPhysicalMaterial({ color, map: rt, roughness: 0.1, clearcoat: 1, metalness: 0.05 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.06; water.receiveShadow = true; water.userData.water = true; g.add(water);
    const bm = plastic(bank, { roughness: 0.75 });
    for (const s of [-1, 1]) put(g, shadowed(rbox(bankW, 0.4, len, bm, 0.15)), s * (w / 2 + bankW / 2 - 0.2), 0.1, 0);
    g.userData.dynamic = true; // kept apart from the static merge, so its water stays marked
    return g;
  },

  stoneBridge({ len = 24, w = 6, rise = 2.6, span = 12, color = '#cdbd9c', cap = '#b09d7c', wall = 0.95 } = {}) {
    const g = G(), H = len / 2, yTop = (z) => 0.12 + rise * Math.cos((Math.PI * z) / len);
    const archH = rise - 0.75, S = span / 2, N = 48;
    const prof = new THREE.Shape();
    prof.moveTo(-H, 0);
    prof.lineTo(-S, 0);
    for (let i = 0; i <= N; i++) { const a = Math.PI - (i / N) * Math.PI; prof.lineTo(Math.cos(a) * S, Math.sin(a) * archH); } // the arch
    prof.lineTo(H, 0);
    for (let i = 0; i <= N; i++) { const z = H - (i / N) * len; prof.lineTo(z, yTop(z)); } // the deck, back along the top
    prof.closePath();
    const stone = plastic(color, { roughness: 0.7 });
    const body = new THREE.ExtrudeGeometry(prof, { depth: w, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 4 });
    body.translate(0, 0, -w / 2); body.rotateY(Math.PI / 2);
    g.add(shadowed(new THREE.Mesh(body, stone)));
    const pw = new THREE.Shape(), z0 = -H + 1.2, z1 = H - 1.2;
    pw.moveTo(z0, yTop(z0));
    for (let i = 0; i <= N; i++) { const z = z0 + (i / N) * (z1 - z0); pw.lineTo(z, yTop(z) + wall); }
    for (let i = N; i >= 0; i--) { const z = z0 + (i / N) * (z1 - z0); pw.lineTo(z, yTop(z) - 0.05); }
    pw.closePath();
    const capM = plastic(cap, { roughness: 0.65 });
    for (const s of [-1, 1]) {
      const pg = new THREE.ExtrudeGeometry(pw, { depth: 0.5, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 4 });
      pg.translate(0, 0, -0.25); pg.rotateY(Math.PI / 2);
      const pm = shadowed(new THREE.Mesh(pg, capM)); pm.position.x = s * (w / 2 - 0.3); g.add(pm);
    }
    g.userData.crown = [0, yTop(0), 0];
    return g;
  },

  cart({ color = '#8a5a34', wheel = '#6a4228', load = 'hay', hay = '#e6c45a', wheelOff = false, eaten = 0 } = {}) {
    const g = G(), wood = plastic(color, { roughness: 0.65 }), wM = plastic(wheel, { roughness: 0.6 }), iron = metal('#4a4642', { roughness: 0.5 });
    const body = G(); g.add(body);
    put(body, shadowed(rbox(3.2, 0.3, 5, wood, 0.06)), 0, 1.6, 0);
    for (const s of [-1, 1]) put(body, shadowed(rbox(0.2, 0.9, 5, wood, 0.06)), s * 1.5, 2.15, 0);
    for (const s of [-1, 1]) put(body, shadowed(rbox(3.2, 0.9, 0.2, wood, 0.06)), 0, 2.15, s * 2.4);
    for (const s of [-1, 1]) { const sh = put(body, shadowed(rbox(0.22, 0.22, 4.6, wood, 0.06)), s * 1.1, 0.95, 4.3); sh.rotation.x = 0.32; }
    const mkWheel = () => {
      const wg = G();
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.14, 10, 32), wM); rim.rotation.y = Math.PI / 2; wg.add(shadowed(rim));
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 16), iron); hub.rotation.z = Math.PI / 2; wg.add(hub);
      for (let k = 0; k < 6; k++) { const sp = rbox(0.1, 2.1, 0.12, wM, 0.03); sp.rotation.x = (k * Math.PI) / 6; wg.add(sp); }
      return wg;
    };
    const wl = mkWheel(); wl.position.set(-1.85, 1.25, -0.3); body.add(wl);
    const wr = mkWheel();
    if (wheelOff) { wr.position.set(3.6, 0.16, -0.8); wr.rotation.z = Math.PI / 2; g.add(wr); body.rotation.z = -0.24; body.position.y = -0.38; }
    else { wr.position.set(1.85, 1.25, -0.3); body.add(wr); }
    const loadG = G(); loadG.position.y = 1.75; body.add(loadG);
    if (load === 'hay') {
      const hm = plastic(hay, { roughness: 0.8 });
      for (const [x, z, s] of [[-0.6, -1.4, 1.1], [0.6, -1.2, 1.0], [0, 0, 1.25], [-0.7, 1.2, 1.0], [0.7, 1.4, 0.95], [0, -0.2, 0.9]]) {
        const lump = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), hm); lump.scale.set(s * 0.95, s * 0.75, s * 1.1); lump.position.set(x, 0.55, z); loadG.add(shadowed(lump));
      }
    } else if (load === 'crates') {
      for (const [x, z, y] of [[-0.7, -1.2, 0], [0.7, -1.2, 0], [0, 1.0, 0], [0, -1.2, 1.1]]) put(loadG, shadowed(rbox(1.2, 1.0, 1.2, plastic('#b98a55', { roughness: 0.6 }), 0.06)), x, 0.5 + y, z);
    } else if (load === 'sacks') {
      const sm = plastic('#d8c8a4', { roughness: 0.85 });
      for (const [x, z] of [[-0.7, -1.3], [0.7, -1.1], [-0.6, 0.6], [0.7, 0.9]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), sm); s.scale.set(1, 0.8, 1.3); s.position.set(x, 0.55, z); loadG.add(shadowed(s)); }
    }
    g.userData.pose = ({ eaten: e = eaten } = {}) => { const k = Math.max(0, Math.min(1, e)); loadG.scale.set(1, Math.max(0.05, 1 - 0.85 * k), 1); loadG.visible = k < 0.99; };
    g.userData.pose({});
    return g;
  },

  barn({ w = 11, d = 13, h = 5.5, wall = '#9c3b2e', trim = '#f2ead8', roof = '#5a4a3e', open = 1, hay = true } = {}) {
    const g = G(), wm = plastic(wall, { roughness: 0.7 }), tm = plastic(trim, { roughness: 0.6 }), rm = plastic(roof, { roughness: 0.75 });
    const inner = matte('#3a2a20', 0.95), straw = plastic('#d8b866', { roughness: 0.9 }), T = 0.4, dw = 5.6, dh = 4.6;
    put(g, shadowed(rbox(w, h, T, wm, 0.05)), 0, h / 2, -d / 2 + T / 2);                       // back
    for (const sd of [-1, 1]) put(g, shadowed(rbox(T, h, d, wm, 0.05)), sd * (w / 2 - T / 2), h / 2, 0);   // sides
    const side = (w - dw) / 2;
    for (const sd of [-1, 1]) put(g, shadowed(rbox(side, h, T, wm, 0.05)), sd * (dw / 2 + side / 2), h / 2, d / 2 - T / 2);
    put(g, shadowed(rbox(dw, h - dh, T, wm, 0.05)), 0, dh + (h - dh) / 2, d / 2 - T / 2);         // over the doorway
    put(g, rbox(w - 2 * T, 0.05, d - 2 * T, straw, 0.02), 0, 0.04, 0);                         // the straw floor
    put(g, rbox(w - 2 * T - 0.1, h - 0.2, 0.05, inner, 0.01), 0, h / 2, -d / 2 + T + 0.05);     // a dark inside back
    for (const sd of [-1, 1]) put(g, rbox(0.05, h - 0.2, d - 2 * T - 0.2, inner, 0.01), sd * (w / 2 - T - 0.05), h / 2, 0);
    const peak = w * 0.42, gab = new THREE.Shape(); gab.moveTo(-w / 2, 0); gab.lineTo(w / 2, 0); gab.lineTo(0, peak); gab.closePath();
    for (const z of [d / 2 - T, -d / 2]) { const m = shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(gab, { depth: T, bevelEnabled: false }), wm)); m.position.set(0, h, z); g.add(m); }
    const slope = Math.hypot(w / 2 + 0.6, peak), ang = Math.atan2(peak, w / 2 + 0.6);
    for (const sd of [-1, 1]) { const r = shadowed(rbox(slope + 0.3, 0.3, d + 1.2, rm, 0.06)); r.position.set(sd * (w / 4 + 0.15), h + peak / 2 - 0.05, 0); r.rotation.z = -sd * ang; g.add(r); }
    put(g, rbox(dw + 0.5, 0.3, 0.2, tm, 0.04), 0, dh + 0.15, d / 2 + 0.02);                      // the trim round the doorway
    for (const sd of [-1, 1]) put(g, rbox(0.3, dh, 0.2, tm, 0.04), sd * (dw / 2 + 0.15), dh / 2, d / 2 + 0.02);
    const leaves = [-1, 1].map((sd) => {                                                       // two leaves hinged at the doorway's sides
      const pv = G(); pv.position.set(sd * dw / 2, 0, d / 2 + 0.12); g.add(pv);
      const lf = G(); lf.position.x = -sd * dw / 4; pv.add(lf);
      lf.add(shadowed(rbox(dw / 2 - 0.05, dh - 0.1, 0.16, wm, 0.03))).position.y = dh / 2;
      for (const y of [0.25, dh - 0.35]) put(lf, rbox(dw / 2 - 0.1, 0.22, 0.2, tm, 0.03), 0, y, 0);
      const diag = Math.hypot(dw / 2 - 0.3, dh - 0.8), a = Math.atan2(dh - 0.8, dw / 2 - 0.3);
      for (const s2 of [-1, 1]) { const x = put(lf, rbox(diag, 0.2, 0.2, tm, 0.03), 0, dh / 2, 0.01); x.rotation.z = s2 * a; }
      return [pv, sd];
    });
    if (hay) for (const [x, z, s] of [[-3.2, -4.2, 1.5], [-1.6, -4.8, 1.2], [3.0, -4.0, 1.3], [2.2, -2.6, 0.9]]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), plastic('#e6c45a', { roughness: 0.85 })); l.scale.set(s * 1.2, s * 0.8, s); l.position.set(x, s * 0.55, z); g.add(shadowed(l)); }
    g.userData.door = [0, 0, d / 2];
    g.userData.pose = ({ open: o = open } = {}) => { const k = Math.max(0, Math.min(1, o)); for (const [pv, sd] of leaves) pv.rotation.y = sd * k * 1.75; };
    g.userData.pose({});
    return g;
  },

  bucket({ color = '#8a5a34', water = '#5a9ac8', steam = 0 } = {}) {
    const g = G(), wd = plastic(color, { roughness: 0.65 }), iron = metal('#6a6a6a', { roughness: 0.5 });
    put(g, shadowed(cyl(0.42, 0.34, 0.7, wd, 18)), 0, 0.35, 0);
    for (const y of [0.15, 0.58]) put(g, cyl(0.44 - y * 0.12, 0.43 - y * 0.12, 0.06, iron, 18), 0, y, 0);
    put(g, cyl(0.38, 0.38, 0.02, plastic(water, { roughness: 0.05, clearcoat: 1 }), 18), 0, 0.62, 0);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 6, 20, Math.PI), matte('#d9c39a', 0.9)); hd.position.y = 0.7; g.add(hd);
    const wisps = [], wm = (i) => new THREE.SpriteMaterial({ map: haloTex(), color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(wm(i)); g.add(sp); wisps.push(sp); }
    let S = steam;
    g.userData.pose = ({ steam: st = steam } = {}) => { S = Math.max(0, Math.min(1, st)); };
    g.userData.tick = (t) => wisps.forEach((sp, i) => {
      const ph = (t * 0.55 + i / wisps.length) % 1, sw = Math.sin(t * 1.7 + i * 2.3) * 0.12 * ph;
      sp.position.set(sw + (i % 2 ? 0.08 : -0.08), 0.66 + ph * 1.5, Math.cos(t * 1.3 + i) * 0.08 * ph);
      sp.scale.setScalar(0.35 + ph * 0.9); sp.material.opacity = S * 0.42 * Math.sin(Math.PI * ph); sp.visible = S > 0.01;
    });
    g.userData.tick(0);
    return g;
  },

  cupShelf({ cups = 6, wood = '#8a5a34', shake = 0 } = {}) {
    const g = G(), wm = plastic(wood, { roughness: 0.65 }), rnd = mulberry32(17);
    put(g, rbox(4.4, 3.2, 0.14, plastic('#6e4628', { roughness: 0.7 }), 0.03), 0, 1.7, 0.07);  // the back board
    for (const y of [1.0, 2.3]) { put(g, shadowed(rbox(4.4, 0.12, 0.8, wm, 0.03)), 0, y - 0.06, 0.5);
      for (const sd of [-1, 1]) { const b = put(g, rbox(0.1, 0.5, 0.1, wm, 0.02), sd * 1.9, y - 0.35, 0.3); b.rotation.x = 0.7; } }
    const COLS = ['#f2ead8', '#5a86b8', '#c8643a', '#e8d27a', '#7aa86a', '#f2ead8', '#b05a6a', '#5a86b8'];
    const items = [];
    for (let i = 0; i < cups; i++) {
      const top = i % 2 === 0, row = top ? 2.3 : 1.0, x = -1.7 + (Math.floor(i / 2) + (top ? 0 : 0.5)) * (3.4 / Math.max(1, Math.ceil(cups / 2) - 0.5)) ;
      const c = G(), m = plastic(COLS[i % COLS.length], { roughness: 0.25, clearcoat: 0.6 });
      put(c, shadowed(cyl(0.24, 0.19, 0.44, m, 16)), 0, 0.22, 0);
      put(c, cyl(0.2, 0.2, 0.02, matte('#3a2618', 0.6), 14), 0, 0.43, 0);
      const hd = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 12), m); hd.position.set(0.27, 0.24, 0); c.add(hd);
      c.position.set(x, row, 0.55); c.rotation.y = (rnd() - 0.5) * 1.2; g.add(c);
      items.push({ o: c, base: c.position.clone(), ry: c.rotation.y, ph: rnd() * 6.28 });
    }
    for (const [x, y, col] of [[-1.2, 2.3, '#f2ead8'], [0.9, 2.3, '#5a86b8'], [-0.2, 1.0, '#c8643a']]) {     // plates standing at the back
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), plastic(col, { roughness: 0.25, clearcoat: 0.6 }));
      p.rotation.x = Math.PI / 2 - 0.25; p.position.set(x, y + 0.42, 0.28); g.add(shadowed(p)); items.push({ o: p, base: p.position.clone(), rx: p.rotation.x, ph: rnd() * 6.28, plate: true });
    }
    let K = shake;
    g.userData.pose = ({ shake: sh = shake } = {}) => { K = Math.max(0, Math.min(1, sh)); };
    g.userData.tick = (t) => { for (const it of items) {
      const a = it.ph, j = K * (0.5 + 0.5 * Math.sin(t * 3.1 + a));
      it.o.position.set(it.base.x + j * 0.035 * Math.sin(t * 37 + a), it.base.y + j * 0.03 * Math.max(0, Math.sin(t * 29 + 2 * a)), it.base.z + j * 0.015 * Math.sin(t * 23 + a));
      if (it.plate) it.o.rotation.set(it.rx + j * 0.06 * Math.sin(t * 31 + a), 0, j * 0.05 * Math.sin(t * 27 + a));
      else it.o.rotation.set(j * 0.06 * Math.sin(t * 33 + a), it.ry, j * 0.09 * Math.sin(t * 41 + a));
    } };
    g.userData.tick(0);
    return g;
  },

  rope({ from = [0, 1, 0], to = [0, 1, 4], sag = 0.4, r = 0.05, color = '#c8a878' } = {}) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), mid = a.clone().lerp(b, 0.5); mid.y -= sag;
    const geo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, r, 6, false);
    const g = G(); g.add(shadowed(new THREE.Mesh(geo, matte(color, 0.9)))); return g;
  },
};
