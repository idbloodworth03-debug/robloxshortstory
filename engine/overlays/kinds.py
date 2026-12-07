"""Every screen overlay type of engine/CONTRACTS.md (F5, F6, A8), drawn per frame as pure functions of the frame index.

    from overlays.kinds import make
    ov = make(spec_item, env, draw, index)   # spec_item: one entry of video.yaml overlays: (times in seconds)
    boxes = ov.draw(layer, fi)               # draws onto the RGBA layer, returns [{name, kind, group, box, settled}]

Types: label tally counter readout progress stamp corner_pop sfx_caption name_tag chat list tracked_text reveal
end_card. Every size and position comes from cfg.overlays (F6) / cfg.sfxCaptions (F5); every box is moved inside the
safe zone (cfg.safeZone) before it is drawn. tracked_text is in-world text: it is drawn on the picture before the edit
fx (B2 order 2) by draw_world(). Ported from series/dont-open-the-door/ep04/src/edit.py and
tools/animatic/make_animatic.py (clock, label, tally, notification, rule strip, KNOCK captions, end card).
"""
import math
import re

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from overlays.draw import bounce, clamp_shift, ease, ease_out, heart, loop_points, marker, overlap, put, with_alpha


def rec(name, kind, box, settled=True, group=None, colours=None):
    return {'name': name, 'kind': kind, 'group': group, 'box': [float(v) for v in box], 'settled': bool(settled),
            **({'colours': colours} if colours else {})}


def steps_of(spec, env, key='value'):
    """[(frame, value)] from `steps: [{at, value|text}]` plus a single `tick: {at, value}` (sorted)."""
    st = list(spec.get('steps') or []) + ([spec['tick']] if spec.get('tick') else [])
    return sorted((env.fr(s['at']), s.get(key, s.get('value', s.get('text')))) for s in st)


class Base:
    kind, persistent, hide_key = 'overlay', True, None

    def __init__(self, s, env, d, idx):
        self.s, self.env, self.d = s, env, d
        self.O = env.cfg.get('overlays', {})
        self.name = s.get('name') or f"{s['type']}#{idx}"
        t0 = s.get('from', s.get('at', 0.0))
        t1 = s.get('to', s.get('until'))
        self.f0 = env.fr(t0)
        self.f1 = env.fr(t1) if t1 is not None else (env.N if self.persistent else self.f0 + self.frames())
        self.f1 = min(self.f1, env.N)

    def frames(self):
        return 1

    def hidden(self, fi):
        return self.hide_key in self.env.freeze_hide and self.env.fx.frozen(fi)

    def active(self, fi):
        return self.f0 <= fi < self.f1 and not self.hidden(fi)

    def place(self, ov, t, x, y, align='center', alpha=1.0, scale_y=1.0, clamp=True):
        """Text t at (x, capitals y), moved inside the safe zone first. Returns the drawn ink box."""
        ox = x - (t.ax if align == 'center' else t.ink[0] if align == 'left' else t.ink[2])
        box = (ox + t.ink[0], y - t.ay * scale_y + t.ink[1] * scale_y, ox + t.ink[2], y - t.ay * scale_y + t.ink[3] * scale_y)
        dx, dy = clamp_shift(box, self.env.safe) if clamp else (0, 0)
        return self.d.text_at(ov, t, x + dx, y + dy, align, alpha, scale_y)

    def place_img(self, ov, im, x, y, ink=None):
        """An RGBA tile with its top-left at (x, y), moved inside the safe zone. Returns the ink box."""
        ink = ink or im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox() or (0, 0, im.width, im.height)
        box = (x + ink[0], y + ink[1], x + ink[2], y + ink[3])
        dx, dy = clamp_shift(box, self.env.safe)
        put(ov, im, x + dx, y + dy)
        return (box[0] + dx, box[1] + dy, box[2] + dx, box[3] + dy)

    def clear_y(self, cands, height_of, fa, fb, x0=None, x1=None):
        """The first y of cands whose band (height_of(y) -> box) keeps clear of every keep-clear box over [fa, fb)."""
        best = None
        for y in cands:
            box = height_of(y)
            hits = sum(overlap(box, kb, 4) for f in range(fa, fb, 2) for kb in self.env.keep_clear(f, heads=True))
            if best is None or hits < best[1]:
                best = (y, hits)
            if hits == 0:
                break
        return best[0]


class Label(Base):
    hide_key = 'label'

    def draw(self, ov, fi):
        if self.env.fx.zoom(fi) > 1.001:  # F6: hidden during punch-ins and shake bumps: they push content into its band
            return []
        L = self.O['label']
        a = min(1.0, (fi - self.f0 + 1) / max(1.0, L.get('fade', 0.25) * self.env.fps))
        t = self.d.text([(self.s['text'], self.s.get('colour', 'white'))], L['size'], stroke=L['stroke'], shadow=3)
        return [rec(self.name, 'overlay', self.place(ov, t, self.env.W / 2, L['capsY'], alpha=a), a >= 1)]


class Tally(Base):
    hide_key = 'tally'
    cfg_key = 'tally'

    def __init__(self, *a):
        super().__init__(*a)
        carry = (self.env.carry.get(self.s.get('carry', 'tally')) or {}) if self.cfg_key == 'tally' or 'carry' in self.s else {}  # a counter carries when it names `carry:`
        m = re.findall(r'\d+', self.s.get('text', ''))
        self.start = self.s.get('start', carry.get('count', int(m[-1]) if m else 0))
        self.steps = []
        v = self.start
        for f, val in steps_of(self.s, self.env):
            v = self.resolve(val, v)
            self.steps.append((f, v))

    @staticmethod
    def resolve(val, prev):
        if isinstance(val, (int, float)):
            return int(val)
        s = str(val).upper()
        if '+1' in s or 'PLUS ONE' in s:
            return prev + 1
        m = re.findall(r'-?\d+', s)
        return int(m[-1]) if m else prev

    def value(self, fi):
        v, last = self.start, None
        for f, val in self.steps:
            if fi >= f:
                v, last = val, f
        return v, last

    def text(self, v):
        t = self.s.get('text', '{n}')
        for ph in ('[COUNT]', '[count]', '{n}', '[N]'):
            if ph in t:
                return t.replace(ph, str(v))
        return re.sub(r'\d+(?!.*\d)', str(v), t) if re.search(r'\d', t) else f'{t} {v}'.strip()

    def draw(self, ov, fi):
        T = self.O[self.cfg_key]
        v, last = self.value(fi)
        n = T.get('tickFrames', T.get('popFrames', 6))
        s = 1 + (T.get('tickScale', 1.3) - 1) * max(0.0, 1 - (fi - last) / n) if last is not None and fi - last < n else 1.0
        t = self.d.text([(self.text(v), self.s.get('colour', T.get('colour', 'red')))], T['size'] * s,
                        stroke=T.get('stroke', 5), shadow=3)
        box = self.place(ov, t, T['right'], T['capsY'], 'right')
        return [rec(self.name, 'overlay', box, s == 1.0)]


class Counter(Tally):
    hide_key = 'counter'
    cfg_key = 'counter'

    def draw(self, ov, fi):
        T = self.O['counter']
        v, last = self.value(fi)
        age = fi - last if last is not None else 99
        s = self.d.pop[age] if age < len(self.d.pop) else 1.0
        t = self.d.text([(self.text(v), self.s.get('colour', T.get('colour', 'white')))], T['size'] * s, stroke=6, shadow=3)
        return [rec(self.name, 'overlay', self.place(ov, t, self.env.W / 2, T['capsY']), age >= 3)]


class Readout(Base):
    hide_key = 'readout'

    def __init__(self, *a):
        super().__init__(*a)
        self.steps = [(self.f0, self.s.get('text', ''))] + steps_of(self.s, self.env, 'text')

    def draw(self, ov, fi):
        R = self.O['readout']
        cur = max((st for st in self.steps if st[0] <= fi), key=lambda st: st[0])
        k = fi - cur[0]
        n = R.get('flipFrames', 2)
        sy = 1.0 if cur[0] == self.f0 or k >= n else (k + 1) / (n + 1)  # the new reading folds down into place
        t = self.d.text([(cur[1], self.s.get('colour', R.get('colour', 'red')))], R['size'], stroke=6, shadow=3)
        box = self.place(ov, t, R['left'], R['capsY'], 'left', scale_y=sy)
        return [rec(self.name, 'overlay', box, sy == 1.0)]


class Progress(Base):
    hide_key = 'progress'

    def __init__(self, *a):
        super().__init__(*a)
        self.steps = [(self.f0, self.s.get('value', 0))] + steps_of(self.s, self.env)

    def draw(self, ov, fi):
        P = self.O['progress']
        n = int(self.s.get('count', 5))
        cur = max((st for st in self.steps if st[0] <= fi), key=lambda st: st[0])
        v, since = int(cur[1]), fi - cur[0]
        r, g, y = P['r'], P['gap'], P['y']
        xs = [self.env.W / 2 + (i - (n - 1) / 2) * g for i in range(n)]
        box = (xs[0] - r - 3, y - r - 3, xs[-1] + r + 3, y + r + 3)
        dx, dy = clamp_shift(box, self.env.safe)
        d = ImageDraw.Draw(ov)
        on, off = self.d.colour(P.get('on', 'yellow')), self.d.colour(P.get('off', 'white'))
        for i, x in enumerate(xs):
            rr = r * (bounce(since / self.env.fps, 0.3) if i == v - 1 and cur[0] != self.f0 else 1.0)
            cx, cy = x + dx, y + dy
            if i < v:
                d.ellipse((cx - rr - 3, cy - rr - 3, cx + rr + 3, cy + rr + 3), fill=(0, 0, 0, 255))
                d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=on + (255,))
            else:
                d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=off + (int(255 * P.get('offAlpha', 0.35)),), width=P.get('stroke', 4))
        return [rec(self.name, 'overlay', (box[0] + dx, box[1] + dy, box[2] + dx, box[3] + dy), since >= 9 or cur[0] == self.f0)]


class Stamp(Base):
    persistent, hide_key = False, 'stamp'

    def frames(self):
        S = self.O['stamp']
        return self.env.fr(S['dur'] + self.s.get('hold', S.get('hold', 0.6)) + S['flyDur'])

    def __init__(self, *a):
        super().__init__(*a)
        S = self.O['stamp']
        col = self.d.colour(self.s.get('colour', S.get('colour', 'red')))
        b, pad = S.get('border', 8), 26

        def build(size):
            t = self.d.text([(self.s['text'], col)], size, stroke=6, shadow=0)
            w, h = int(t.w + 2 * pad + 2 * b), int(t.h + 2 * pad + 2 * b)
            tile = Image.new('RGBA', (w + 20, h + 20), (0, 0, 0, 0))
            dd = ImageDraw.Draw(tile)
            dd.rounded_rectangle((10, 10, 10 + w, 10 + h), 16, outline=(0, 0, 0, 255), width=b + 6)
            dd.rounded_rectangle((10, 10, 10 + w, 10 + h), 16, outline=col + (255,), width=b)
            put(tile, t.img, 10 + w / 2 - t.ax, 10 + h / 2 - t.ay)
            return tile.rotate(-S['tilt'], expand=True, resample=Image.BICUBIC)  # tilt -8 = rotated 8 deg clockwise

        size = S['size'] * S['scale']
        self.tile = build(size)
        room = self.env.safe[2] - self.env.safe[0] - 8  # Part 5: a long stamp ("RULE 5: BROKEN") shrinks to fit the safe zone
        for _ in range(4):
            if self.tile.width <= room:
                break
            size *= room / self.tile.width * 0.99
            self.tile = build(size)
        cx, cy = S.get('centre', [500, 820])
        hw, hh = self.tile.width / 2, self.tile.height / 2
        cands = [cy, cy - 140, cy + 120, cy - 280, cy + 240]
        self.centre = (cx, self.clear_y(cands, lambda y: (cx - hw, y - hh, cx + hw, y + hh), self.f0, self.f1))

    def draw(self, ov, fi):
        S = self.O['stamp']
        age = (fi - self.f0) / self.env.fps
        hold = self.s.get('hold', S.get('hold', 0.6))
        cx, cy = self.centre
        a, settled = 1.0, False
        if age < S['dur']:
            sc = S['from'] + (1 - S['from']) * ease_out(age / S['dur'])
        elif age < S['dur'] + hold:
            sc, settled = 1.0, True
        else:  # fly into the corner tally (or fade where there is none)
            p = ease((age - S['dur'] - hold) / S['flyDur'])
            T = self.O['tally']
            tx, ty = (T['right'] - 120, T['capsY']) if self.env.overlay_up('tally', fi) else (cx, cy)
            cx, cy = cx + (tx - cx) * p, cy + (ty - cy) * p
            sc, a = 1 - 0.7 * p, 1 - p
        im = self.tile if sc == 1.0 else self.tile.resize((max(2, int(self.tile.width * sc)), max(2, int(self.tile.height * sc))), Image.BICUBIC)
        box = self.place_img(ov, with_alpha(im, a), cx - im.width / 2, cy - im.height / 2)
        return [rec(self.name, 'overlay', box, settled)]


class CornerPop(Base):
    persistent, hide_key = False, 'corner_pop'

    def frames(self):
        return self.env.fr(self.s.get('hold', self.O['cornerPop'].get('hold', 0.8)))

    def draw(self, ov, fi):
        C = self.O['cornerPop']
        age = (fi - self.f0) / self.env.fps
        sc = bounce(age, 0.3)
        t = self.d.text([(self.s['text'], self.s.get('colour', C.get('colour', 'red')))], C['size'] * sc, stroke=8, shadow=4)
        return [rec(self.name, 'overlay', self.place(ov, t, C['right'], C['capsY'], 'right'), age >= 0.3)]


class SfxCaption(Base):
    """F5: '[SFX WORD].' in red at 1.34-1.48x the caption size, punched in, with a decaying shake; 0.5 s (a counted
    sound >= 10 frames; the biggest scare's to its beat's end); ends early at the next sound or spoken caption."""
    kind, persistent, hide_key = 'sfx_caption', False, 'sfx_caption'

    def hidden(self, fi):  # 'captions' in the freeze's hide list covers the sound captions too (they would sit on the card)
        return bool({'captions', 'sfx_caption'} & self.env.freeze_hide) and self.env.fx.frozen(fi)

    def frames(self):
        F = self.env.cfg['sfxCaptions']
        if self.s.get('size') == 'big':
            return max(1, self.env.beat_end_frame(self.f0) - self.f0)
        n = self.env.fr(self.s.get('hold', F['hold']))
        return max(n, F['countedHoldFrames']) if self.s.get('count') else n

    def __init__(self, *a):
        super().__init__(*a)
        F = self.F = self.env.cfg['sfxCaptions']
        big = self.s.get('size') == 'big'
        self.size = self.env.cfg['captions']['size'] * F['scale'][1 if big else 0] * self.s.get('scale', 1.0)
        self.shake = F['bigShake' if big else 'shake']
        self.colour = self.s.get('colour', F['colour'])
        safe_w = (self.env.safe[2] - self.env.safe[0]) / max(F['punch'])  # fits the safe zone even at the punch peak
        self.size = self.d.fit([(self.s['text'].upper(), self.colour)], self.size, min(self.env.cfg['captions'].get('maxWidth', safe_w), safe_w),
                               stroke=F['stroke'], shadow=F['shadow'])
        t = self.d.text([(self.s['text'].upper(), self.colour)], self.size, stroke=F['stroke'], shadow=F['shadow'])
        y0, y1 = F['y']
        cands = [y0 + (y1 - y0) * k / 3 for k in range(4)] if not big else [y1, y1 - 60, y0]
        self.y = self.clear_y(cands, lambda y: (F['x'] - t.w / 2, y - t.h / 2, F['x'] + t.w / 2, y + t.h / 2), self.f0, self.f1)

    def end_early(self, frames):
        """Ends at the next hit or caption (a counted sound keeps its minimum; the big one holds to its beat's end)."""
        if self.s.get('size') == 'big':
            return
        nxt = [f for f in frames if f > self.f0]
        if nxt:
            lim = min(nxt)
            if self.s.get('count'):
                lim = max(lim, self.f0 + self.F['countedHoldFrames'])
            self.f1 = min(self.f1, lim)

    def draw(self, ov, fi):
        F, k = self.F, fi - self.f0
        p0, p1 = F['punch']
        n = F['punchFrames']
        sc = p0 + (p1 - p0) * min(1.0, k / max(1, n - 1)) if k < n else p1
        amp = self.shake['px'] * max(0.0, 1 - k / self.shake['frames'])
        dx, dy = amp * math.sin(k * 2.1 + 1.3), amp * math.cos(k * 1.7)
        t = self.d.text([(self.s['text'].upper(), self.colour)], self.size * sc, stroke=F['stroke'], shadow=F['shadow'])
        box = self.place(ov, t, F['x'] + dx, self.y + dy)
        return [rec(self.name, 'sfx_caption', box, k >= max(n, 3), colours=['#%02X%02X%02X' % self.d.colour(self.colour)])]


class NameTag(Base):
    """F6: beside the head (tracks.json <who>.head), never over a face: right, else left, else above, else below the
    face (the first side clear of every face, kept while it stays clear); a box at 80% black with a coloured outline
    and an arrow to the head; the right edge held at or inside maxRight, even during the bounce. Hidden while the head
    is off screen."""
    hide_key = 'name_tag'

    def __init__(self, *a):
        super().__init__(*a)
        N = self.N = self.O['nameTag']
        who = self.s.get('who')
        role = (self.env.cast.get(who) or {}).get('role')
        st = (self.env.cfg.get('captions', {}).get('styles') or {}).get(((self.env.cfg.get('roles') or {}).get(role) or {}).get('caption'))
        self.col = self.d.colour(self.s.get('colour') or (st or {}).get('colour') or N.get('colour', 'green'))
        lines = [x.strip() for x in re.split(r'\n| [–-] ', self.s['text'].upper()) if x.strip()]
        f1, f2 = self.d.font(N['size'] * 1.25, 'black'), self.d.font(N['size'], 'extraBold')
        fonts = [f1] + [f2] * (len(lines) - 1)
        widths = [f.getlength(t) for f, t in zip(fonts, lines)]
        pad = 18
        w = int(max(N['box'][0], max(widths) + 2 * pad))
        h = int(max(N['box'][1], sum(f.size * 1.25 for f in fonts) + 2 * pad))
        tile = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        dd = ImageDraw.Draw(tile)
        dd.rounded_rectangle((1, 1, w - 2, h - 2), N['radius'], fill=(0, 0, 0, int(255 * N['fill'])), outline=self.col + (255,), width=N['outline'])
        y = (h - sum(f.size * 1.25 for f in fonts)) / 2
        for f, t, tw in zip(fonts, lines, widths):
            dd.text((w / 2 - tw / 2, y), t, font=f, fill=(255, 255, 255, 255) if f is f1 else self.col + (255,))
            y += f.size * 1.25
        self.tile = tile
        self.who = who

    SIDES = ('right', 'left', 'above', 'below')

    def spot(self, fi, side):
        """(tile x, y, arrow tip, face overlap px^2) for one side of the head on frame fi, clamped inside the safe zone."""
        N, env = self.N, self.env
        head = env.track(fi, f'{self.who}.head')
        if not head:
            return None
        face = env.track(fi, f'{self.who}.face') or head
        al, g = N['arrow'][0], N.get('gapPx', 24)
        w, h = self.tile.size
        cx, cy = (head[0] + head[2]) / 2, (head[1] + head[3]) / 2
        x, y = {'right': (head[2] + g + al, cy - h / 2), 'left': (head[0] - g - al - w, cy - h / 2),
                'above': (cx - w / 2, head[1] - g - al - h), 'below': (cx - w / 2, face[3] + g + al)}[side]
        ext = {'right': (-al, 0, 0, 0), 'left': (0, 0, al, 0), 'above': (0, 0, 0, al), 'below': (0, -al, 0, 0)}[side]
        box = (x + ext[0], y + ext[1], x + w + ext[2], y + h + ext[3])
        safe = (env.safe[0], env.safe[1], min(env.safe[2], N['maxRight']), env.safe[3])
        dx, dy = clamp_shift(box, safe)
        x, y = x + dx, y + dy
        tip = {'right': (x - al, y + h / 2), 'left': (x + w + al, y + h / 2), 'above': (x + w / 2, y + h + al),
               'below': (x + w / 2, y - al)}[side]
        tb = (min(x, tip[0]), min(y, tip[1]), max(x + w, tip[0]), max(y + h, tip[1]))
        hit = sum(max(0, min(tb[2], k[2]) - max(tb[0], k[0])) * max(0, min(tb[3], k[3]) - max(tb[1], k[1]))
                  for k in env.keep_clear(fi))
        if env.caption_band:  # Part 5: a tag in the caption band sits under the spoken captions, so a side there is not clear
            b0, b1 = env.caption_band
            hit += (tb[2] - tb[0]) * max(0, min(tb[3], b1) - max(tb[1], b0))
        return x, y, tip, hit + abs(dx) + abs(dy)  # prefer an unclamped spot clear of every face

    def sides(self):
        """The side per frame, chosen once for the whole tag (a pure function of the tracks): keep the current side
        while it stays clear of faces, else move to the first clear side (right, left, above, below)."""
        if not hasattr(self, '_sides'):
            out, cur = {}, None
            for fi in range(self.f0, self.f1):
                sp = {sd: self.spot(fi, sd) for sd in self.SIDES}
                if not any(sp.values()):
                    continue
                if cur is None or sp[cur] is None or sp[cur][3] > 0:
                    clear = [sd for sd in self.SIDES if sp[sd] and sp[sd][3] == 0]
                    cur = clear[0] if clear else min((sd for sd in self.SIDES if sp[sd]), key=lambda sd: sp[sd][3])
                out[fi] = cur
            self._sides = out
        return self._sides

    def draw(self, ov, fi):
        N = self.N
        side = self.sides().get(fi)
        sp = side and self.spot(fi, side)
        if not sp:
            return []
        x, y, tip, _ = sp
        al, aw = N['arrow'][0], N['arrow'][1]
        w, h = self.tile.size
        age = (fi - self.f0) / self.env.fps
        sc = bounce(age, N['bounce'])
        im = self.tile if sc == 1.0 else self.tile.resize((max(2, int(w * sc)), max(2, int(h * sc))), Image.BICUBIC)
        bx, by = tip[0] + (x - tip[0]) * sc, tip[1] + (y - tip[1]) * sc  # scale about the arrow tip (never past maxRight)
        if side in ('right', 'left'):
            e = bx if side == 'right' else bx + im.width
            tri = [tip, (e, tip[1] - aw / 2 * sc), (e, tip[1] + aw / 2 * sc)]
        else:
            e = by + im.height if side == 'above' else by
            tri = [tip, (tip[0] - aw / 2 * sc, e), (tip[0] + aw / 2 * sc, e)]
        dd = ImageDraw.Draw(ov)
        dd.polygon(tri, fill=(0, 0, 0, int(255 * N['fill'])))
        dd.line([tri[1], tri[0], tri[2]], fill=self.col + (255,), width=N['outline'])
        put(ov, im, bx, by)
        b = (min(bx, tip[0]), min(by, tip[1]), max(bx + im.width, tip[0]), max(by + im.height, tip[1]))
        return [rec(self.name, 'overlay', b, age >= N['bounce'])]


class Chat(Base):
    """Phone-chat bubbles that build message by message: messages: [{from: me|them|<name>, text, at}]; 'me' on the
    right in cfg.overlays.chat.me, the others on the left in .them; older bubbles scroll up when the stack is full."""
    hide_key = 'chat'

    def __init__(self, *a):
        super().__init__(*a)
        C = self.C = self.O['chat']
        f = self.d.font(C['size'], 'extraBold')
        me = self.s.get('me', 'me')
        self.msgs = []
        for m in self.s.get('messages') or []:
            mine = m.get('from', m.get('who')) == me
            lines = self.wrap(m['text'], f, C['width'] * 0.72 - 2 * C['pad'][0])
            lw = max(f.getlength(x) for x in lines)
            w, h = int(lw + 2 * C['pad'][0]), int(len(lines) * C['size'] * 1.22 + 2 * C['pad'][1])
            tile = Image.new('RGBA', (w + 8, h + 10), (0, 0, 0, 0))
            dd = ImageDraw.Draw(tile)
            dd.rounded_rectangle((4, 7, w + 4, h + 7), C['radius'], fill=(0, 0, 0, 110))
            dd.rounded_rectangle((2, 2, w + 2, h + 2), C['radius'], fill=self.d.colour(C['me'] if mine else C['them']) + (255,))
            for i, x in enumerate(lines):
                dd.text((2 + C['pad'][0], 2 + C['pad'][1] + i * C['size'] * 1.22), x, font=f, fill=self.d.colour(C['ink']) + (255,))
            self.msgs.append({'f': self.env.fr(m.get('at', self.s.get('from', 0))), 'tile': tile, 'mine': mine})
        self.msgs.sort(key=lambda m: m['f'])

    @staticmethod
    def wrap(text, f, width):
        out, cur = [], ''
        for w in text.split():
            t = (cur + ' ' + w).strip()
            if f.getlength(t) <= width or not cur:
                cur = t
            else:
                out.append(cur)
                cur = w
        return out + [cur]

    def draw(self, ov, fi):
        C, safe = self.C, self.env.safe
        shown = [m for m in self.msgs if m['f'] <= fi]
        if not shown:
            return []
        cx = (safe[0] + safe[2]) / 2
        left, right = cx - C['width'] / 2, cx + C['width'] / 2
        bottom_lim = self.env.cfg['captions']['capsY'] - 120
        ys, y = [], C['top']
        for m in shown:
            ys.append(y)
            y += m['tile'].height + C['gap']
        shift = max(0, y - C['gap'] - bottom_lim)
        out = []
        for i, (m, y) in enumerate(zip(shown, ys)):
            y -= shift
            if y < safe[1]:
                continue  # scrolled out of the top
            age = (fi - m['f']) / self.env.fps
            sc = bounce(age, C.get('pop', 0.25)) if i == len(shown) - 1 else 1.0
            im = m['tile'] if sc == 1.0 else m['tile'].resize((max(2, int(m['tile'].width * sc)), max(2, int(m['tile'].height * sc))), Image.BICUBIC)
            x = right - im.width if m['mine'] else left
            box = self.place_img(ov, im, x, y + (m['tile'].height - im.height))
            out.append(rec(f'{self.name} msg{i + 1}', 'overlay', box, sc == 1.0, group=self.name))
        return out


class ListOverlay(Base):
    """A numbered list reveal (A8's rule list): style 'handwritten' (marker ink on lined paper with torn edges, the
    handwriting font) or 'plain'; slides in from the right; `circle: n` draws a red marker loop round item n's number
    from `circleAt` (default: when it lands) over cfg.overlays.list.circleDraw s. `reveal: true` shows item k from
    steps[k-1].at. Spoken captions move below it while it is up (cfg.captions.docCapsY)."""
    hide_key = 'list'

    def __init__(self, *a):
        super().__init__(*a)
        L = self.L = self.O['list']
        hand = self.s.get('style', 'plain') == 'handwritten'
        width = int(self.s.get('width', L['width']))
        fname = 'handwriting' if hand else 'black'
        size = int(self.s.get('size', L['size']))
        items = [str(x) for x in self.s.get('items') or []]
        pad_l, pad_r = (78, 28) if hand else (34, 34)
        f = self.d.font(size, fname)
        lines = []  # (item index, text)
        for i, it in enumerate(items):
            for ln in Chat.wrap(it.upper() if not hand else it, f, width - pad_l - pad_r):
                lines.append((i, ln))
        pitch = int(size * 1.25) + (0 if hand else L['gap'] // 2)
        top = int(size * 0.95) + 14
        h = top + pitch * (len(lines) - 1) + int(size * 0.75) + 18
        rng = np.random.default_rng(len(items) * 7 + size)
        if hand:
            g = np.linspace(0, 1, h)[:, None, None]
            arr = np.array(self.d.colour(L['paper']), np.float32) * (1 - 0.06 * g) + rng.normal(0, 2.2, (h, width, 1))
            paper = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
            dd = ImageDraw.Draw(paper)
            for k in range(len(lines)):
                yy = top + pitch * k + int(size * 0.12)
                dd.line([(0, yy), (width, yy)], fill=(120, 150, 205, 160), width=2)
            dd.line([(pad_l - 22, 0), (pad_l - 22, h)], fill=(222, 96, 96, 200), width=3)
            mask = Image.new('L', (width, h), 0)
            xs = np.arange(0, width + 8, 8)
            tw = np.clip(np.cumsum(rng.normal(0, 1.6, len(xs))), -5, 5) + 7
            bw = np.clip(np.cumsum(rng.normal(0, 1.6, len(xs))), -5, 5) + 7
            ImageDraw.Draw(mask).polygon([(x, t) for x, t in zip(xs, tw)] + [(x, h - b) for x, b in zip(xs[::-1], bw[::-1])], fill=255)
            paper.putalpha(mask)
            ink = self.d.colour(L['ink']) + (242,)
        else:
            paper = Image.new('RGBA', (width, h), (0, 0, 0, 0))
            ImageDraw.Draw(paper).rounded_rectangle((0, 0, width - 1, h - 1), 24, fill=(0, 0, 0, 165))
            ink = (255, 255, 255, 255)
        dd = ImageDraw.Draw(paper)
        self.num_boxes, self.item_rows = {}, {}
        for k, (i, ln) in enumerate(lines):
            y = top + pitch * k
            dd.text((pad_l, y), ln, font=f, fill=ink, anchor='ls')
            self.item_rows.setdefault(i, (y - size, y + size * 0.3))
            if i not in self.num_boxes:
                tok = ln.split()[0] if re.match(r'^\d', ln) else ln
                self.num_boxes[i] = dd.textbbox((pad_l, y), tok.rstrip('.') if re.match(r'^\d', tok) else tok, font=f, anchor='ls')
        P = 40
        canvas = Image.new('RGBA', (width + 2 * P, h + 2 * P), (0, 0, 0, 0))
        canvas.alpha_composite(paper, (P, P))
        tilt = L.get('tilt', -1.2) if hand else 0.0
        im = canvas.rotate(tilt, expand=True, resample=Image.BICUBIC)
        a = im.getchannel('A').filter(ImageFilter.GaussianBlur(7))
        sh = Image.new('RGBA', (im.width + 24, im.height + 24), (0, 0, 0, 0))
        sh.paste(Image.new('RGBA', im.size, (0, 0, 0, 255)), (14, 16), a.point(lambda v: int(v * 0.5)))
        sh.alpha_composite(im, (4, 4))
        self.tile = sh
        ang, cw0, ch0 = math.radians(tilt), canvas.width, canvas.height

        def rot(px, py):
            dx, dy = px + P - cw0 / 2, py + P - ch0 / 2
            return (dx * math.cos(ang) + dy * math.sin(ang) + im.width / 2 + 4, -dx * math.sin(ang) + dy * math.cos(ang) + im.height / 2 + 4)
        self.rot = rot
        ink_bb = self.tile.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        self.ink = ink_bb
        cx = (self.env.safe[0] + self.env.safe[2]) / 2
        self.x = cx - (ink_bb[0] + ink_bb[2]) / 2
        self.y = self.s.get('top', L['top']) - ink_bb[1]
        n = self.s.get('circle')
        self.circle = (int(n) - 1) if n else None
        land = self.f0 + L.get('slideFrames', 8)
        self.circle_f = self.env.fr(self.s['circleAt']) if self.s.get('circleAt') is not None else land
        self.item_f = [self.f0] * len(items)
        if self.s.get('reveal'):
            st = steps_of(self.s, self.env)
            for k in range(len(items)):
                self.item_f[k] = st[k][0] if k < len(st) else self.f0

    def bottom(self):
        return self.y + self.ink[3]

    def draw(self, ov, fi):
        L = self.L
        slide = 1 - ease_out((fi - self.f0 + 1) / max(1, L.get('slideFrames', 8)))
        x = self.x + slide * self.env.W
        im = self.tile
        hidden = [i for i, f in enumerate(self.item_f) if fi < f]
        if hidden:  # items not revealed yet: cover their rows
            im = im.copy()
            for i in hidden:
                y0, y1 = self.item_rows[i]
                a, b = self.rot(0, y0), self.rot(im.width, y1)
                ImageDraw.Draw(im).rectangle((0, min(a[1], b[1]) - 6, im.width, max(a[1], b[1]) + 6), fill=(0, 0, 0, 0))
        put(ov, im, x, self.y)
        out = [rec(self.name, 'overlay', (x + self.ink[0], self.y + self.ink[1], x + self.ink[2], self.y + self.ink[3]), slide == 0)]
        if self.circle is not None and fi >= self.circle_f and self.circle in self.num_boxes:
            b = self.num_boxes[self.circle]
            cx, cy = self.rot((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
            hw, hh = (b[2] - b[0]) / 2 + 26, (b[3] - b[1]) / 2 + 20
            n = max(1, self.env.fr(L.get('circleDraw', 0.4)))
            pts = loop_points(x + cx, self.y + cy, hw, hh, ease_out((fi - self.circle_f + 1) / n), start=1.15 * math.pi)
            lb = marker(ov, [pts], L.get('marker', 'red'), width=6)
            if lb:
                out.append(rec(f'{self.name} circle', 'overlay', lb, fi - self.circle_f >= n, group=self.name))
        return out


class TrackedText(Base):
    """Text pinned to a tracks.json object (`on: anchor:door | brody.head | prop:ph`), drawn on the picture itself
    before the edit fx (in-world, B2 order 2): style 'ink' (dark-blue ink, no stroke), 'marker' (red) or 'label'
    (white with a black stroke). `dy` moves it from the anchor (default: just above a box, centred on a point)."""
    kind, hide_key = 'tracked', 'tracked_text'

    def draw(self, ov, fi):
        return []  # drawn in draw_world

    def draw_world(self, base, fi, shot, lf):
        T = self.O.get('tracked', {})
        b = self.env.track_src(shot, lf, self.s['on'])
        if not b:
            return None
        style = self.s.get('style', 'label')
        col = {'ink': self.O.get('list', {}).get('ink', '#282A46'), 'marker': 'red'}.get(style, self.s.get('colour', 'white'))
        t = self.d.text([(self.s['text'], col)], self.s.get('size', T.get('size', 44)), stroke=0 if style in ('ink', 'marker') else 5,
                        shadow=0 if style in ('ink', 'marker') else 3, font='handwriting' if style in ('ink', 'marker') else 'black')
        point = b[0] == b[2] and b[1] == b[3]
        x = (b[0] + b[2]) / 2
        y = (b[1] + b[3]) / 2 if point else b[1] - T.get('gapPx', 16) - t.h / 2
        y += self.s.get('dy', 0)
        layer = Image.new('RGBA', base.size, (0, 0, 0, 0))
        box = self.place(layer, t, x + self.s.get('dx', 0), y)
        base.paste(Image.alpha_composite(base.convert('RGBA'), layer).convert('RGB'))
        return box


class Reveal(Base):
    """Written payoff text built word by word in sync with the voice (A8): `line: L12` takes each word's onset from the
    timeline (or `words: [{w, at}]`); a word is not drawn before its onset. While it builds it IS that line's caption
    (the spoken captions skip the line). Held to `to` (default the end of the line's beat)."""
    kind, hide_key = 'caption', 'reveal'

    def __init__(self, s, env, d, idx):
        from overlays.captions import align_times
        R = env.cfg['overlays']['reveal']
        tl = env.timeline
        if s.get('line'):
            line = next(l for l in tl['lines'] if l['id'] == s['line'])
            words = (s.get('text') or line['text']).split()
            times = align_times(words, line.get('words') or [])
            self.words = [(w, int(math.floor(t0 * env.fps + 1e-7))) for w, (t0, _) in zip(words, times)]  # onset frames (F4)
            s = {**s, 'from': s.get('from', times[0][0])}
            if s.get('to') is None and s.get('until') is None:
                beat = next(b for b in tl['beats'] if b['id'] == line['beat'])
                s['to'] = beat['end']
        else:
            self.words = [(w['w'], env.fr(w['at'])) for w in s.get('words') or []]
        super().__init__(s, env, d, idx)
        self.R = R
        self.colour = s.get('colour', 'white')
        size = s.get('size', R['size'])
        f = d.font(size)
        lines, cur = [], []
        for w, wf in self.words:  # wrap the whole text once, so words never move as they appear
            test = ' '.join(x for x, _ in cur + [(w, wf)]).upper()
            if cur and f.getlength(test) > R['maxWidth']:
                lines.append(cur)
                cur = []
            cur.append((w, wf))
        self.lines = lines + ([cur] if cur else [])
        self.size = size

    def draw(self, ov, fi):
        R, out = self.R, []
        n_lines = len(self.lines)
        lh = self.size * 0.73 + R.get('lineGap', 16) + 20
        y0 = R['capsY'] - (n_lines - 1) * lh / 2
        boxes = []
        f = self.d.font(self.size)
        space = f.getlength(' ') * self.d.word_space
        for k, ln in enumerate(self.lines):
            ws = [f.getlength(w.upper()) for w, _ in ln]  # fixed word slots: a word never moves as the others appear
            x = self.env.W / 2 - (sum(ws) + space * (len(ws) - 1)) / 2
            for (w, wf), wd in zip(ln, ws):
                if fi >= wf:
                    age = fi - wf
                    sc = self.d.pop[age] if age < len(self.d.pop) else 1.0
                    t = self.d.text([(w.upper(), self.colour)], self.size * sc, stroke=10, shadow=5)
                    boxes.append(self.place(ov, t, x + wd / 2, y0 + k * lh))
                x += wd + space
        if boxes:
            b = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
            last = max(wf for ln in self.lines for _, wf in ln if wf <= fi)
            out.append(rec(self.name, 'caption', b, fi - last >= 3, colours=['#%02X%02X%02X' % self.d.colour(self.colour)]))
        return out


class EndCard(Base):
    """F6 end card: a rounded card, a pulsing heart, '[GOAL] LIKES' / '= PART [N+1]' (the format's text template, the
    goal in cfg.endCard.goalColour); a 0.32 s bounce, then the whole card pulses 1.2%."""
    kind, hide_key = 'endcard', 'end_card'

    def __init__(self, s, env, d, idx):
        if s.get('from') is None and s.get('at') is None and env.fx.freeze:
            s = {**s, 'from': env.fx.freeze['f0'] / env.fps}
        super().__init__(s, env, d, idx)
        cta = (env.spec.get('cta') or {}).get('card') or {}
        goal = str(s.get('goal', cta.get('goal', env.cfg.get('upload', {}).get('defaultGoal', '1K'))))
        part = s.get('part')
        tpl = s.get('lines') or env.cfg.get('endCard', {}).get('text') or ['[GOAL] LIKES', '= PART [N+1]']
        if part is None and cta.get('text') and '=' in cta['text']:
            a, b = cta['text'].split('=', 1)
            tpl, part = [f'[GOAL] {a.strip()}', '= ' + b.strip()], ''
        gc = env.cfg.get('endCard', {}).get('goalColour', 'key')
        self.lines = []
        for ln in tpl:
            ln = ln.replace('[N+1]', str(part if part is not None else '')).replace('[N PLUS ONE]', str(part or ''))
            parts = []
            for w in ln.split():
                parts.append((goal, gc) if w == '[GOAL]' else (w, 'white'))
            self.lines.append(parts)

    def draw(self, ov, fi):
        E = self.O['endCard']
        age = (fi - self.f0) / self.env.fps
        b = E['bounce']
        s = bounce(age, b) * (1 + (E['pulse'] * math.sin(2 * math.pi * E['heart']['hz'] * (age - b)) if age > b else 0))
        settled = age >= b
        (cx, cy), (cw, ch) = E['centre'], (E['box'][0] * s, E['box'][1] * s)
        d = ImageDraw.Draw(ov)
        d.rounded_rectangle((cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), int(E['radius'] * s),
                            fill=(0, 0, 0, int(255 * E['fill'])), outline=(255, 255, 255, int(255 * E['outlineAlpha'])), width=E['outline'])
        out = [rec('end card', 'endcard', (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), settled, 'endcard')]
        H = E['heart']
        hb = 1 + (H['pulse'] * max(0.0, math.sin(2 * math.pi * H['hz'] * (age - b))) ** 4 if age > b else 0)
        hs = int(H['size'] * s * hb)
        hy = cy + (H['y'] - cy) * s
        put(ov, heart(hs, self.d.colour(H['colour'])), cx - hs / 2, hy - hs / 2)
        out.append(rec('heart', 'endcard', (cx - hs / 2, hy - hs / 2, cx + hs / 2, hy + hs / 2), settled, 'endcard'))
        Ls = E['lines']
        for i, parts in enumerate(self.lines[:len(Ls['y'])]):
            size = self.d.fit(parts, Ls['size'], Ls['maxWidth'], stroke=Ls['stroke'], shadow=Ls['shadow'])
            t = self.d.text(parts, size * s, stroke=Ls['stroke'], shadow=Ls['shadow'])
            box = self.d.text_at(ov, t, cx, cy + (Ls['y'][i] - cy) * s)
            out.append(rec(f'end card line {i + 1}', 'endcard', box, settled, 'endcard'))
        return out


TYPES = {'label': Label, 'tally': Tally, 'counter': Counter, 'readout': Readout, 'progress': Progress, 'stamp': Stamp,
         'corner_pop': CornerPop, 'sfx_caption': SfxCaption, 'name_tag': NameTag, 'chat': Chat, 'list': ListOverlay,
         'tracked_text': TrackedText, 'reveal': Reveal, 'end_card': EndCard}


def make(spec, env, d, idx):
    t = spec.get('type')
    if t not in TYPES:
        raise ValueError(f"overlay #{idx}: unknown type {t!r} (one of {' '.join(TYPES)})")
    return TYPES[t](spec, env, d, idx)
