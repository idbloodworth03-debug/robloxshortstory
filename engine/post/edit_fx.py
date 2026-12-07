"""2D edit effects on the joined picture (C2 snap punch-ins, C4 frame shakes and silence crush, C5 freeze), plus an
optional per-grade shadow lift (cfg.post.editGrade). Pure functions of the global frame index.

    from post.edit_fx import EditFx
    fx = EditFx(resolved, tracks)            # tracks: {shot id: tracks.json objects}
    shot, lf = fx.src(fi)                    # which clip frame frame fi shows (the freeze holds one frame)
    img = fx.picture(fi, base)               # base: PIL RGB of that clip frame -> the edited frame (RGB)
    fx.view(fi) -> (x0, y0, w, h)            # the source window frame fi shows (punch, shake, freeze punch)
    fx.to_screen(fi, box)                    # a source-pixel box mapped through that window

Shot fx (video.yaml `shots[].fx`, times already local seconds in resolved.json):
  { do: punch, at, scale: 1.2, frames: 0, until, on: <track object> | centre: [x, y] }   C2 (default cfg.post.punchIn)
  { do: shake, at, size: small | stamp | big }                                             C4 (cfg.post.shake.<size>)
  { do: freeze, at, until, flash: red, ring: <cast key | track object>, tint, vignette, punch } C5 (cfg.post.freeze)
Stamps add a 'stamp' shake on their slam (overlays). Silence windows (video.yaml silence:) crush the picture by
cfg.post.silenceCrush. Ported from series/dont-open-the-door/ep04/src/edit.py (view, picture, Grade).
"""
import math

import numpy as np
from PIL import Image, ImageFilter

FREEZE_DEFAULTS = {'flashFrames': 3, 'flash': {'rgb': [200, 0, 0], 'alpha': 0.6}, 'tint': 0.18, 'tintRgb': [110, 0, 0],
                   'vignette': 0.55, 'punch': 1.2, 'punchFrames': 8, 'ring': {'r': 46, 'stroke': 6, 'drawFrames': 5, 'maxR': 0.45},
                   'belowCard': {'darken': 0.4, 'blurPx': 3, 'rampFrames': 4, 'offsetPx': 20, 'featherPx': 60},
                   'hide': ['captions', 'label', 'tally'], 'ctaDelay': 0.5}  # C5 (formats/horror-comedy rules)


def ease_out(p):
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


def merge(a, b):
    out = dict(a)
    for k, v in (b or {}).items():
        out[k] = merge(out[k], v) if isinstance(v, dict) and isinstance(out.get(k), dict) else v
    return out


def box_of(obj_frames, lf):
    """A tracked object's entry at local frame lf (box [x0,y0,x1,y1] or point [x,y]) as a box, or None."""
    if not obj_frames:
        return None
    v = obj_frames[min(max(lf, 0), len(obj_frames) - 1)]
    if not v:
        return None
    return list(v) if len(v) == 4 else [v[0], v[1], v[0], v[1]]


def stamp_shakes(resolved):
    """The 'stamp' shake (cfg.post.shake.stamp) on every stamp overlay's slam frame (the export and QA both use it)."""
    cfg, fps = resolved['cfg'], resolved['timeline']['fps']
    sh = cfg.get('post', {}).get('shake', {}).get('stamp')
    return [{'f': int(math.floor(o['at'] * fps + 0.5 + 1e-7)), **sh} for o in resolved['spec'].get('overlays') or []
            if sh and o.get('type') == 'stamp' and o.get('at') is not None]


class EditFx:
    def __init__(self, resolved, tracks, extra_shakes=()):
        cfg = self.cfg = resolved['cfg']
        tl = resolved['timeline']
        self.fps, self.W, self.H, self.N = tl['fps'], tl['w'], tl['h'], tl['frames']
        self.tracks = tracks
        self.shots = tl['shots']
        self.spec_shots = {s['id']: s for s in resolved['spec'].get('shots') or []}
        P = cfg.get('post', {})
        self.problems = []
        fr = lambda t: int(math.floor(t * self.fps + 0.5 + 1e-7))  # noqa: E731
        self.fr = fr
        self.punches, self.shakes, self.freeze = [], [], None
        fz_cfg = merge(FREEZE_DEFAULTS, P.get('freeze'))
        self.freeze_cfg = fz_cfg
        for s in self.shots:
            sp = self.spec_shots.get(s['id'], {})
            for e in sp.get('fx') or []:
                do = e.get('do')
                f = fr(s['start'] + e.get('at', 0))
                if do == 'punch':
                    pc = P.get('punchIn', {})
                    sc = pc.get('scale', [1.2, 1.25])
                    until = fr(s['start'] + e['until']) if e.get('until') is not None else s['f1']
                    self.punches.append({'f0': f, 'f1': until, 'scale': e.get('scale', sc[0] if isinstance(sc, list) else sc),
                                         'frames': e.get('frames', pc.get('frames', 0)),
                                         'fix': self.fix_point(s, f, e.get('on') or (sp.get('camera') or {}).get('on'), e.get('centre'))})
                elif do == 'shake':
                    sz = P.get('shake', {}).get(e.get('size', 'small'))
                    if not sz:
                        self.problems.append(f"{s['id']}: shake size {e.get('size')!r} is not in cfg.post.shake")
                        continue
                    self.shakes.append({'f': f, **sz})
                elif do == 'freeze':
                    c = merge(fz_cfg, {k: v for k, v in e.items() if k in ('flash', 'tint', 'vignette', 'punch', 'punchFrames', 'ring_r')})
                    if isinstance(e.get('flash'), str):
                        c['flash'] = fz_cfg['flash']
                    until = fr(s['start'] + e['until']) if e.get('until') is not None else self.N
                    src = self.locate(f)
                    ring_obj = self.ring_object(e.get('ring'))
                    rb = box_of(self.obj(src[0], ring_obj), src[1]) if ring_obj else None
                    centre = ((rb[0] + rb[2]) / 2, (rb[1] + rb[3]) / 2) if rb else (self.W / 2, self.H / 2)
                    if ring_obj and not rb:
                        self.problems.append(f"{s['id']}: freeze ring {e.get('ring')!r}: {ring_obj} is not on screen on the freeze frame")
                    self.freeze = {'f0': f, 'f1': until, 'src': src, 'cfg': c, 'ring_obj': ring_obj, 'ring_box': rb,
                                   'fix': centre, 'shot': s['id']}
                else:
                    self.problems.append(f"{s['id']}: unknown fx {do!r} (punch, shake, freeze)")
        self.shakes += list(extra_shakes)
        self.silences = [(fr(w['from']), fr(w.get('to', w.get('until', tl['duration'])))) for w in resolved['spec'].get('silence') or []]
        self.crush = P.get('silenceCrush', 0)
        self.grades = P.get('editGrade') or {}
        self.cta_f = None
        cta = (resolved['spec'].get('cta') or {}).get('line')
        line = next((l for l in tl['lines'] if l['id'] == cta), None)
        if self.freeze:
            self.cta_f = fr(line['t0']) if line else self.freeze['f0'] + fr(self.freeze['cfg'].get('ctaDelay', 0.5))
        ec = cfg.get('overlays', {}).get('endCard', {})
        self.card_top = ec.get('centre', [500, 995])[1] - ec.get('box', [830, 560])[1] / 2
        self._vig = None
        self._freeze_base = None

    # ------------------------------------------------ lookups
    def locate(self, fi):
        s = next((s for s in self.shots if s['f0'] <= fi < s['f1']), self.shots[-1])
        return s['id'], fi - s['f0']

    def obj(self, shot, name):
        return ((self.tracks.get(shot) or {}).get('objects') or {}).get(name)

    def ring_object(self, ring):
        if not ring:
            return None
        if '.' in ring or ':' in ring:
            return ring
        return f'{ring}.head'

    def fix_point(self, s, f, on, centre):
        if centre:
            return tuple(centre)
        if on:
            name = on if ('.' in on or ':' in on) else f'{on}.face'
            b = box_of(self.obj(s['id'], name), f - s['f0'])
            if b:
                return ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
        return (self.W / 2, self.H / 2)

    def src(self, fi):
        if self.freeze and fi >= self.freeze['f0']:
            return self.freeze['src']
        return self.locate(fi)

    def frozen(self, fi):
        return bool(self.freeze) and self.freeze['f0'] <= fi < self.freeze['f1']

    # ------------------------------------------------ geometry
    def zoom_fix(self, fi):
        z, fix = 1.0, (self.W / 2, self.H / 2)
        for p in self.punches:
            if p['f0'] <= fi < p['f1'] and not self.frozen(fi):
                k = 1.0 if p['frames'] <= 0 else ease_out((fi - p['f0'] + 1) / p['frames'])
                z, fix = 1 + (p['scale'] - 1) * k, p['fix']
        if self.frozen(fi):
            c = self.freeze['cfg']
            z = 1 + (c['punch'] - 1) * ease_out((fi - self.freeze['f0'] + 1) / max(1, c['punchFrames']))
            fix = self.freeze['fix']
        return z, fix

    def view(self, fi):
        """(x0, y0, w, h): the source window frame fi shows. C4: the shake decays linearly, the bump quadratically; the
        window never leaves the source frame (the bump gives the room to move)."""
        W, H = self.W, self.H
        z, fix = self.zoom_fix(fi)
        cw, ch = W / z, H / z
        x0, y0 = fix[0] - fix[0] / z, fix[1] - fix[1] / z
        sx = sy = 0.0
        bump = 1.0
        if not self.frozen(fi):
            for s in self.shakes:
                k = fi - s['f']
                if 0 <= k < s['frames']:
                    amp = s['px'] * (1 - k / s['frames'])
                    sx, sy = amp * math.sin(fi * 2.1 + 1.3), amp * math.cos(fi * 1.7)
                    bump = 1 + s.get('bump', 0) * (1 - k / s['frames']) ** 2
        if bump != 1.0 or sx or sy:
            cx, cy = x0 + cw / 2, y0 + ch / 2
            cw, ch = cw / bump, ch / bump
            x0, y0 = cx - cw / 2 - sx * cw / W, cy - ch / 2 - sy * ch / H
        x0 = min(max(0.0, x0), W - cw)
        y0 = min(max(0.0, y0), H - ch)
        return x0, y0, cw, ch

    def to_screen(self, fi, b, win=None):
        x0, y0, cw, ch = win or self.view(fi)
        sx, sy = self.W / cw, self.H / ch
        return [(b[0] - x0) * sx, (b[1] - y0) * sy, (b[2] - x0) * sx, (b[3] - y0) * sy]

    def zoom(self, fi):
        return self.W / self.view(fi)[2]

    # ------------------------------------------------ the picture
    def grade(self, img, shot):
        """Optional 2D lift per grade (cfg.post.editGrade.<grade>): RGB *= 1 + lift*(1 - Y/knee)^2 below knee (8-bit
        luma; black stays black), then cold shadows (R down, B up, luma kept) where the pixel is not warm."""
        sp = self.spec_shots.get(shot, {})
        g = self.grades.get((sp.get('post') or {}).get('grade') or self.cfg.get('post', {}).get('grade'))
        if not g:
            return img
        a = np.asarray(img, np.float32)
        Y = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        if g.get('lift'):
            k = g.get('knee', 120.0)
            a = a * (1 + g['lift'] * np.clip(1 - Y / k, 0, 1) ** 2)[..., None]
        if g.get('coldShadows'):
            R, G, B = a[..., 0], a[..., 1], a[..., 2]
            m = np.clip(1 - Y / (0.32 * 255), 0, 1) ** 1.5 * (1 - np.clip((R - B - 4) / 10, 0, 1)) * g['coldShadows']
            R2, B2 = R * (1 - m), B * (1 + m)
            G2 = G + (0.2126 * (R - R2) + 0.0722 * (B - B2)) / 0.7152
            a = np.stack([R2, G2, B2], -1)
        return Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8))

    def vignette(self, amount):
        if self._vig is None or self._vig[0] != amount:
            v = np.asarray(Image.radial_gradient('L').resize((self.W, self.H), Image.BILINEAR), np.float32) / 255.0
            self._vig = (amount, (1 - amount * np.clip((v - 0.45) / 0.55, 0, 1) ** 1.5)[..., None])
        return self._vig[1]

    def picture(self, fi, base):
        """The edited frame: the window (punch/shake), the silence crush, the freeze looks. Returns (RGB image, info)
        where info lists the picture-level effects on this frame (for the layout records)."""
        win = self.view(fi)
        info = []
        x0, y0, cw, ch = win
        img = base
        if abs(cw - self.W) > 0.01 or abs(x0) > 0.01 or abs(y0) > 0.01:
            img = base.transform((self.W, self.H), Image.EXTENT, (x0, y0, x0 + cw, y0 + ch), resample=Image.BICUBIC)
            info.append(f'window {x0:.0f},{y0:.0f} x{self.W / cw:.3f}')
        if self.crush and any(a <= fi < b for a, b in self.silences) and not self.frozen(fi):
            img = Image.fromarray((np.asarray(img, np.float32) * (1 - self.crush)).astype(np.uint8))
            info.append('silence crush')
        if self.frozen(fi):
            c, k = self.freeze['cfg'], fi - self.freeze['f0']
            if k < c['flashFrames']:
                img = Image.blend(img, Image.new('RGB', img.size, tuple(c['flash']['rgb'])), c['flash']['alpha'])
                info.append('freeze flash')
            else:
                img = Image.blend(img, Image.new('RGB', img.size, tuple(c['tintRgb'])), c['tint'])
                img = Image.fromarray((np.asarray(img, np.float32) * self.vignette(c['vignette'])).astype(np.uint8))
                info.append('freeze tint')
            if self.cta_f is not None and fi >= self.cta_f:
                bc = c['belowCard']
                kk = min(1.0, (fi - self.cta_f + 1) / max(1, bc['rampFrames']))
                top = self.card_top - bc['offsetPx']
                m = np.clip((np.arange(self.H, dtype=np.float32) - (top - bc['featherPx'] / 2)) / bc['featherPx'], 0, 1)[:, None, None]
                soft = np.asarray(img.filter(ImageFilter.GaussianBlur(bc['blurPx'] * kk)), np.float32) * (1 - bc['darken'] * kk)
                img = Image.fromarray((np.asarray(img, np.float32) * (1 - m) + soft * m).astype(np.uint8))
                info.append('below-card darken')
        return img, win, info

    def ring_now(self, fi, win):
        """The freeze ring on frame fi: (centre, radius, stroke, draw fraction) in screen px, or None."""
        if not (self.frozen(fi) and self.freeze['ring_box']):
            return None
        c, rb = self.freeze['cfg'], self.freeze['ring_box']
        z = self.W / win[2]
        sb = self.to_screen(fi, rb, win)
        cx, cy = (sb[0] + sb[2]) / 2, (sb[1] + sb[3]) / 2
        enclose = 0.5 * math.hypot(rb[2] - rb[0], rb[3] - rb[1]) * z + 10
        r = min(max(c['ring']['r'], enclose), c['ring'].get('maxR', 0.45) * self.W)  # a close-up head: ring its middle
        p = ease_out((fi - self.freeze['f0'] + 1) / max(1, c['ring'].get('drawFrames', 5)))
        return (cx, cy), r, c['ring']['stroke'], p

    def records(self):
        return {'punches': self.punches, 'shakes': self.shakes, 'silences': self.silences,
                'freeze': {k: v for k, v in (self.freeze or {}).items() if k != 'cfg'} or None,
                'freeze_cfg': self.freeze_cfg if self.freeze else None, 'cta_frame': self.cta_f, 'problems': self.problems}
