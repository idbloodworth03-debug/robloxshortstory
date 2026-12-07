"""Drawing primitives shared by captions, overlays, the edit fx and the thumbnail (PIL + numpy, all local).

    from overlays.draw import Draw
    d = Draw(resolved)                       # fonts from resolved['paths']['fonts'], colours from cfg
    t = d.text([('HELLO', '#FFFFFF')], 116)  # cached Text: .img (RGBA), .ink box, .ax/.ay = capitals centre in the image
    d.put(layer, t.img, x, y)                # alpha-composite clipped to the frame

Ported from tools/animatic/make_animatic.py (Text, fit_size, put, ease, bounce, heart) and
series/dont-open-the-door/ep04/src/edit.py (marker loops, ink boxes). Colours may be '#RRGGBB', an (r, g, b) tuple or a
name from cfg.captions.colours ('default', 'key', 'danger', role names).
"""
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFont

POP = (0.8, 0.93, 1.05, 1.0)  # replaced by cfg.captions.pop in Draw
NAMED = {'white': '#FFFFFF', 'yellow': '#FFE600', 'red': '#FF2E2E', 'green': '#3DFF6E', 'purple': '#B58CFF',
         'black': '#000000'}  # F6's palette by name (plus black for ink)


def hex_rgb(c):
    if isinstance(c, (tuple, list)):
        return tuple(int(v) for v in c[:3])
    if c in NAMED:
        return hex_rgb(NAMED[c])
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def ease(p):
    p = max(0.0, min(1.0, p))
    return p * p * (3 - 2 * p)


def ease_out(p):
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


def bounce(age, dur=0.3):
    """Pop-in scale with a bounce: 0.55 -> 1.12 -> 0.96 -> 1.0 over `dur` seconds (Parts 1-4's end card / name tag)."""
    if age >= dur:
        return 1.0
    p = max(0.0, age) / dur
    return 1.0 + (0.55 - 1.0) * math.exp(-3.5 * p) * math.cos(2.6 * math.pi * p)


def put(ov, im, x, y):
    """Alpha-composite `im` onto `ov` with its top-left at (x, y), clipped to the frame."""
    x, y = int(round(x)), int(round(y))
    l, t, r, b = max(0, -x), max(0, -y), min(im.width, ov.width - x), min(im.height, ov.height - y)
    if r > l and b > t:
        ov.alpha_composite(im if (l, t, r, b) == (0, 0, im.width, im.height) else im.crop((l, t, r, b)), (x + l, y + t))


def with_alpha(im, a):
    if a >= 1:
        return im
    arr = np.asarray(im).copy()
    arr[..., 3] = (arr[..., 3] * max(0.0, a)).astype(np.uint8)
    return Image.fromarray(arr)


def ink_box(im, x, y, thr=60):
    bb = im.getchannel('A').point(lambda v: 255 if v > thr else 0).getbbox()
    return (x + bb[0], y + bb[1], x + bb[2], y + bb[3]) if bb else None


def overlap(a, b, m=0.0):
    """True if boxes a and b (x0, y0, x1, y1) overlap or come closer than m px."""
    return min(a[2], b[2]) - max(a[0], b[0]) > -m and min(a[3], b[3]) - max(a[1], b[1]) > -m


def gap(a, b):
    """Separation of two boxes in px (0 when they touch or overlap)."""
    dx = max(b[0] - a[2], a[0] - b[2], 0.0)
    dy = max(b[1] - a[3], a[1] - b[3], 0.0)
    return math.hypot(dx, dy)


def clamp_shift(box, safe):
    """(dx, dy) that moves a box inside the safe zone (x0, y0, x1, y1); a box larger than the zone is centred."""
    dx = dy = 0.0
    for lo, hi, a, b, axis in ((safe[0], safe[2], box[0], box[2], 0), (safe[1], safe[3], box[1], box[3], 1)):
        if b - a > hi - lo:
            d = (lo + hi) / 2 - (a + b) / 2
        elif a < lo:
            d = lo - a
        elif b > hi:
            d = hi - b
        else:
            d = 0.0
        if axis == 0:
            dx = d
        else:
            dy = d
    return dx, dy


def loop_points(cx, cy, rx, ry, p, start=0.95 * math.pi, square=1.0, n=140):
    """A hand-drawn marker loop (one slightly wobbly loop with a little overshoot), drawn on up to fraction p."""
    if p <= 0:
        return []
    a = np.linspace(0, 2 * np.pi * 1.08 * p, max(2, int(n * p))) + start
    wob = 1 + 0.025 * np.sin(a * 3.0) + 0.04 * (a - a[0]) / (2 * np.pi)
    sq = lambda v: np.sign(v) * np.abs(v) ** square  # noqa: E731
    return [(cx + rx * w * sq(math.cos(t)), cy + ry * w * sq(math.sin(t))) for t, w in zip(a, wob)]


def marker(ov, strokes, colour, width=6, alpha=1.0):
    """Marker strokes (polylines) onto RGBA `ov`, anti-aliased (3x local canvas), with a soft dark shadow. Returns the
    ink box or None."""
    strokes = [s for s in strokes if len(s) >= 2]
    pts = [p for s in strokes for p in s]
    if not pts or alpha <= 0:
        return None
    colour = hex_rgb(colour)
    pad = width * 2 + 12
    x0, y0 = int(min(p[0] for p in pts) - pad), int(min(p[1] for p in pts) - pad)
    x1, y1 = int(max(p[0] for p in pts) + pad), int(max(p[1] for p in pts) + pad)
    S = 3
    can = Image.new('RGBA', ((x1 - x0) * S, (y1 - y0) * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(can)
    for off, c, wd in (((3, 4), (0, 0, 0, int(110 * alpha)), width + 2), ((0, 0), colour + (int(240 * alpha),), width)):
        r = wd * S / 2
        for s in strokes:
            P = [((x - x0 + off[0]) * S, (y - y0 + off[1]) * S) for x, y in s]
            d.line(P, fill=c, width=wd * S, joint='curve')
            for q in (P[0], P[-1]):
                d.ellipse((q[0] - r, q[1] - r, q[0] + r, q[1] + r), fill=c)
    small = can.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    put(ov, small, x0, y0)
    return ink_box(small, x0, y0)


def ring(ov, c, r, stroke, colour, outline=0, p=1.0):
    """A clean circle (radius r to the stroke's centre) drawn on up to fraction p, with an optional dark outline. Returns
    its outer box."""
    if p <= 0:
        return None
    S = 3
    ext = r + stroke / 2 + outline + 2
    size = int(2 * ext + 4)
    can = Image.new('RGBA', (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(can)
    cx = cy = size * S / 2
    end = -90 + 360 * min(1.0, p)
    if outline:
        R = (r + stroke / 2 + outline / 2) * S
        d.arc((cx - R - outline * S / 2, cy - R - outline * S / 2, cx + R + outline * S / 2, cy + R + outline * S / 2),
              -90, end, fill=(0, 0, 0, 200), width=int((stroke + 2 * outline) * S))
    R = (r + stroke / 2) * S
    d.arc((cx - R, cy - R, cx + R, cy + R), -90, end, fill=hex_rgb(colour) + (255,), width=int(stroke * S))
    im = can.resize((size, size), Image.LANCZOS)
    put(ov, im, c[0] - size / 2, c[1] - size / 2)
    return (c[0] - ext, c[1] - ext, c[0] + ext, c[1] + ext)


def heart(size, fill=(255, 64, 96)):
    """A small generic heart icon (RGBA, black outline)."""
    s = 4
    n = max(8, int(size)) * s
    im = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    t = np.linspace(0, 2 * np.pi, 120)
    x = 16 * np.sin(t) ** 3
    y = -(13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t))
    pts = [(n / 2 + xi / 36 * n, n * 0.47 + yi / 36 * n) for xi, yi in zip(x, y)]
    d = ImageDraw.Draw(im)
    d.polygon(pts, fill=(0, 0, 0, 255))
    inner = [(n / 2 + (px - n / 2) * 0.84, n * 0.47 + (py - n * 0.47) * 0.84) for px, py in pts]
    d.polygon(inner, fill=hex_rgb(fill) + (255,))
    d.ellipse((n * 0.3, n * 0.27, n * 0.42, n * 0.37), fill=(255, 255, 255, 150))
    return im.resize((max(8, int(size)), max(8, int(size))), Image.LANCZOS)


class Text:
    """One line of text rendered once: a colour per word, black stroke, 50% black drop shadow. `ax, ay` = the centre of
    its capitals in the image; `ink` = the box of fill + stroke (no shadow); `w` = ink width."""

    def __init__(self, parts, size, font, stroke, shadow, shadow_alpha, word_space, italic):
        d0 = ImageDraw.Draw(Image.new('L', (1, 1)))
        space = d0.textlength(' ', font=font) * word_space + (0.05 * size if italic else 0)
        widths = [d0.textlength(w, font=font) for w, _ in parts]
        tw = sum(widths) + space * (len(parts) - 1)
        asc, desc = font.getmetrics()
        pad = stroke + shadow + 4
        dims = (int(tw + 2 * pad + (0.3 * size if italic else 0)), asc + desc + 2 * pad)
        fill = Image.new('RGBA', dims, (0, 0, 0, 0))
        sh = Image.new('RGBA', dims, (0, 0, 0, 0))
        d, ds = ImageDraw.Draw(fill), ImageDraw.Draw(sh)
        a = int(255 * shadow_alpha)
        x = pad
        for (w, col), wd in zip(parts, widths):
            if shadow:
                ds.text((x + shadow, pad + shadow), w, font=font, fill=(0, 0, 0, a), stroke_width=stroke, stroke_fill=(0, 0, 0, a))
            d.text((x, pad), w, font=font, fill=hex_rgb(col) + (255,), stroke_width=stroke, stroke_fill=(0, 0, 0, 255))
            x += wd + space
        self.ink = fill.getbbox() or (0, 0, 1, 1)
        self.img = Image.alpha_composite(sh, fill)
        hb = font.getbbox('H')
        self.ax = (self.ink[0] + self.ink[2]) / 2
        self.ay = pad + (hb[1] + hb[3]) / 2
        self.w = self.ink[2] - self.ink[0]
        self.h = self.ink[3] - self.ink[1]


class Draw:
    """Fonts, colours and cached text for one video (cfg from resolved.json)."""

    def __init__(self, resolved):
        self.cfg = resolved['cfg']
        self.fonts = resolved['paths']['fonts']
        cap = self.cfg['captions']
        self.colours = dict(cap.get('colours', {}))
        self.pop = tuple(cap.get('pop', POP))
        self.word_space = cap.get('wordSpace', 1.35)
        self.shadow_alpha = cap.get('shadow', {}).get('alpha', 0.5)
        self._fonts, self._texts = {}, {}

    def colour(self, c, default='#FFFFFF'):
        """'#RRGGBB', (r, g, b), a cfg.captions.colours name (default key danger <role>) or a palette word."""
        if c is None:
            c = default
        if isinstance(c, str) and not c.startswith('#'):
            c = self.colours.get(c) or NAMED.get(c.lower()) or default
        return hex_rgb(c)

    def font(self, size, name='black', italic=False):
        if italic and name == 'black':
            name = 'blackItalic'
        path = self.fonts.get(name, name)
        key = (int(size), path)
        if key not in self._fonts:
            self._fonts[key] = ImageFont.truetype(path, max(6, int(size)))
        return self._fonts[key]

    def text(self, parts, size, stroke=10, shadow=5, font='black', italic=False, word_space=None):
        if isinstance(parts, str):
            parts = [(parts, '#FFFFFF')]
        parts = tuple((w, self.colour(c)) for w, c in parts)
        ws = self.word_space if word_space is None else word_space
        key = (parts, int(size), stroke, shadow, font, italic, ws)
        if key not in self._texts:
            if len(self._texts) > 600:
                self._texts.clear()
            self._texts[key] = Text(parts, int(size), self.font(size, font, italic), int(stroke), int(shadow),
                                    self.shadow_alpha, ws, italic)
        return self._texts[key]

    def fit(self, parts, size, max_w, **kw):
        """The largest size <= `size` at which the text (with its stroke) is at most max_w wide."""
        size = int(size)
        while size > 8 and self.text(parts, size, **kw).w > max_w:
            size = min(size - 1, int(size * max_w / self.text(parts, size, **kw).w))
        return size

    def text_at(self, ov, t, x, y, align='center', alpha=1.0, scale_y=1.0):
        """Place Text t with its capitals centre at y and its ink's left/centre/right edge at x. Returns the ink box."""
        ox = x - (t.ax if align == 'center' else t.ink[0] if align == 'left' else t.ink[2])
        im = t.img
        ay = t.ay
        if scale_y != 1.0:
            im = im.resize((im.width, max(1, int(im.height * scale_y))), Image.BILINEAR)
            ay = t.ay * scale_y
        oy = y - ay
        put(ov, with_alpha(im, alpha), ox, oy)
        return (ox + t.ink[0], oy + t.ink[1] * scale_y, ox + t.ink[2], oy + t.ink[3] * scale_y)
