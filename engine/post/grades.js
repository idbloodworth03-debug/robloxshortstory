// Colour grades (display-referred, applied after tone mapping): c = c * gain + lift * (1 - c); c = pow(c, 1 / gamma);
// saturation around Rec.709 luma; contrast around 0.5. `grain` and `vignette` scale cfg.post.grain and the
// cfg.post.vignette alpha for that grade (the horror numbers are the 1.0 reference). cfg.post.grades.<name> may add a
// grade or tune any field of one below (objects merge key by key).
//   import { REGISTRY, gradeFor } from './grades.js';   gradeFor('night', cfg) -> { lift, gamma, gain, sat, contrast, grain, vignette }
export const REGISTRY = {
  neutral: { lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], sat: 1.0, contrast: 1.0, grain: 0.5, vignette: 0.7 },
  night: { lift: [0.0, 0.004, 0.014], gamma: [1.0, 1.0, 1.03], gain: [0.98, 1.0, 1.04], sat: 0.9, contrast: 1.06, grain: 1, vignette: 1 },
  dread: { lift: [0.0, 0.01, 0.016], gamma: [0.96, 1.0, 1.02], gain: [0.94, 0.99, 1.04], sat: 0.72, contrast: 1.12, grain: 1, vignette: 1.15 },
  goofy: { lift: [0.01, 0.006, 0.0], gamma: [1.03, 1.02, 0.99], gain: [1.04, 1.02, 0.97], sat: 1.18, contrast: 1.04, grain: 0.35, vignette: 0.5 },
  sad: { lift: [0.006, 0.012, 0.03], gamma: [0.98, 1.0, 1.03], gain: [0.93, 0.97, 1.03], sat: 0.68, contrast: 0.94, grain: 0.8, vignette: 0.9 },
  hype: { lift: [0, 0, 0.006], gamma: [1.02, 1.0, 1.0], gain: [1.06, 1.02, 0.98], sat: 1.28, contrast: 1.12, grain: 0.4, vignette: 0.6 },
  chill: { lift: [0.02, 0.018, 0.02], gamma: [1.02, 1.02, 1.0], gain: [1.02, 1.0, 0.97], sat: 0.92, contrast: 0.92, grain: 0.4, vignette: 0.6 },
  suspense: { lift: [0.0, 0.012, 0.012], gamma: [0.97, 1.01, 1.0], gain: [0.95, 1.0, 1.0], sat: 0.82, contrast: 1.08, grain: 0.9, vignette: 1.05 },
  sunset: { lift: [0.02, 0.0, 0.03], gamma: [1.05, 1.0, 0.95], gain: [1.08, 0.99, 0.9], sat: 1.1, contrast: 1.05, grain: 0.5, vignette: 0.75 },
  neon: { lift: [0.0, 0.012, 0.03], gamma: [1.0, 0.98, 1.02], gain: [1.06, 0.95, 1.05], sat: 1.3, contrast: 1.1, grain: 0.6, vignette: 0.85 },
  ash: { lift: [0.0, 0.008, 0.014], gamma: [1.0, 1.0, 1.0], gain: [1.03, 1.0, 0.95], sat: 0.8, contrast: 1.08, grain: 0.8, vignette: 1.0 }, // dust and haze: cool shadows, warm highs, drained colour
};
export const NAMES = Object.keys(REGISTRY);

export function gradeFor(name, cfg) {
  const n = name ?? cfg?.post?.grade ?? 'neutral';
  const extra = cfg?.post?.grades ?? {};
  const g = { ...(REGISTRY.neutral), ...(REGISTRY[n] ?? {}), ...(extra[n] ?? {}) };
  if (!REGISTRY[n] && !extra[n]) throw new Error(`unknown grade "${n}" (known: ${[...NAMES, ...Object.keys(extra)].join(' ')})`);
  return { name: n, ...g };
}
