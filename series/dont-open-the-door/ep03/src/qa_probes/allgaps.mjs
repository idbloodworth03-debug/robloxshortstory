// Part 3 step 6 probe (local, no rendering, not AI): the silhouette-gap probe (src/qa_probes/silgap.mjs) on every frame of every clip segment of the timeline.
// Per segment and boy: the smallest 2D gap (px at 1080x1920) between the monster's projected hulls and the boy's,
// over every frame and motion-blur sub-frame; writes gaps.json.
import fs from 'node:fs';
const P = new URL('./silgap.mjs', import.meta.url).href;
const { run } = await import(P);
const EP = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const tl = JSON.parse(fs.readFileSync(EP + '/edit/timeline.json', 'utf8'));
const only = process.argv[2] ? process.argv[2].split(',') : null;
const out = {};
for (const s of tl.segments) {
  if (s.kind !== 'clip' || (only && !only.includes(s.id))) continue;
  const t0 = Date.now();
  let rows;
  try { rows = await run(s.id, 'all'); } catch (e) { out[s.id] = { error: String(e).slice(0, 300) }; console.log(s.id, 'ERROR', String(e).slice(0, 200)); continue; }
  const res = {};
  for (const boy of ['BRODY', 'MILO']) {
    const r = rows.filter((x) => x[boy]);
    if (!r.length) continue;
    const m = r.reduce((a, b) => (b[boy].d < a[boy].d ? b : a));
    const pairs = {};
    for (const x of r) for (const [k, v] of Object.entries(x[boy].pairs)) if (!(k in pairs) || v < pairs[k][0]) pairs[k] = [v, x.f];
    const u20 = r.filter((x) => x[boy].d < 20).map((x) => x.f);
    res[boy] = { frames: r.length, min: m[boy].d, at_lf: m.lf, at_f: m.f, g: m[boy].g, b: m[boy].b,
                 under20: u20.length ? [u20[0], u20[u20.length - 1], u20.length] : [], under55: r.filter((x) => x[boy].d < 55).length, pairs };
  }
  out[s.id] = res;
  console.log(s.id, JSON.stringify(res), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  fs.writeFileSync(process.argv[3] || 'gaps.json', JSON.stringify(out, null, 1));
}
