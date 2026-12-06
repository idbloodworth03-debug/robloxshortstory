// Part 3 step 6 probe (local, no rendering, not AI): the monster's feet against its doorway's threshold, every episode frame, posed only by lib/ep03-guest-pose.js.
// w = distance along the door's normal into the living room (the wall is w -0.35..0; the casings stand proud to +0.29).
import './stub.mjs';
const SB = new URL('../../../../../tools/storyboard', import.meta.url).pathname;
const THREE = await import(SB + '/node_modules/three/build/three.module.js');
const SET = await import(SB + '/lib/ep03-set.js');
const GP = await import(SB + '/lib/ep03-guest-pose.js');
const g = SET.makeGuestP3();
const out = { milo: { maxW: -1e9, minW: 1e9, frames: 0 }, brody: { maxW: -1e9, minW: 1e9, frames: 0 } };
let prevFeet = null, feetMoves = 0;
const box = new THREE.Box3(), v = new THREE.Vector3();
for (let f = 0; f < GP.EPISODE_FRAMES; f++) {
  if (f >= GP.FRAMES.black[0] && f <= GP.FRAMES.black[1]) continue;
  const door = f < GP.FRAMES.black[0] ? 'milo' : 'brody';
  for (const sub of [-0.25, 0, 0.25]) {
    GP.poseGuest(g, (f + sub) / 30);
    g.updateMatrixWorld(true);
    const r = g.userData.rig;
    let mx = -1e9, mn = 1e9; const key = [];
    for (const leg of [r.legL, r.legR]) {
      leg.traverse((m) => {
        if (!m.isMesh) return;
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          const q = SET.doorLocal(SET.DOORS[door], v);
          if (v.y < 0.2) { mx = Math.max(mx, q.w); mn = Math.min(mn, q.w); }
        }
      });
      box.setFromObject(leg); key.push(box.min.x.toFixed(4), box.min.z.toFixed(4), box.max.x.toFixed(4), box.max.z.toFixed(4));
    }
    const o = out[door]; o.maxW = Math.max(o.maxW, mx); o.minW = Math.min(o.minW, mn); if (sub === 0) o.frames++;
    const k = door + key.join(',');
    if (prevFeet !== null && k !== prevFeet && prevFeet.startsWith(door)) feetMoves++;
    prevFeet = k;
  }
}
console.log(JSON.stringify({ soles_w: out, foot_box_changes_within_a_door: feetMoves }));
for (const [door, f] of [['milo', 700], ['brody', 2400]]) { GP.poseGuest(g, f / 30); g.updateMatrixWorld(true); const q = SET.doorLocal(SET.DOORS[door], g.position.clone()); console.log(door, 'root w', q.w.toFixed(3), 'root u', q.u.toFixed(3)); }
