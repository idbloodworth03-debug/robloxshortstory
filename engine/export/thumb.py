"""Stage "thumb" (Python half): Part I's grade, hook text, badge and ring on the 3D still that engine/stages/thumb.ts
rendered from video.yaml `thumb:`, plus the feed-size previews.

    python engine/py.py thumb <build_dir>           (npm run video -- <project> <video> thumb)

Reads thumb/still.png + thumb/still.tracks.json (build dir) and spec.thumb:
  { shot, at, hook: ['LINE 1', 'LINE 2'], badge: 'PART 4', ring: <cast key | track object>, hookColours?: [...],
    action?: <cast key | track object> (the vignette centre; default the ring target), camera?: {...} (Node side) }
Writes projects/<p>/<v>/thumb/thumbnail.jpg (< cfg.thumb.jpg.maxMB, 4:4:4) and thumbnail-previews.png (full frame
with the safe zone, the 3:4 profile crop, a Shorts tile with its bottom covered, 180x320 and 120x213 at 1:1), and
thumb/thumb.json (the boxes and checks) in the build dir.

The grade (cfg.thumb.grade, Part I): 1 highlight roll-off (soft knee, not on the ring target or faces), 2 the brightest
large surfaces down (brightStops), 3 gamma + S-curve about the plate's mid-tone + colder shadows, 4 a vignette on the
action, 5 a dark top behind the text and a darker bottom, 7 a dim red bleed in the outer dark, 9 grain. Faces keep
the render with only a smooth gain (cfg.thumb.faceGain) through a wide feathered field, never a hard mask. Step 6
(a key-prop lift) and step 8 (a [TELL] pasted back as rendered) need a hand-picked prop: not automated (see `lift`).
Ported from series/dont-open-the-door/ep04/thumbnail/make_thumbnail.py.
"""
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
BLACK, WHITE = (0, 0, 0), (255, 255, 255)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def hexrgb(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def blur(m, r):
    im = Image.fromarray(np.clip(m * 255 + 0.5, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im).astype(np.float32) / 255.0


def disc(xx, yy, box, pad, feather):
    """A soft elliptical field over a box (1 inside, smooth fall-off over `feather` px)."""
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    rx, ry = (box[2] - box[0]) / 2 + pad, (box[3] - box[1]) / 2 + pad
    d = np.sqrt(((xx - cx) / max(rx, 1)) ** 2 + ((yy - cy) / max(ry, 1)) ** 2)
    return 1 - smoothstep(1.0, 1.0 + feather / max(min(rx, ry), 1), d)


def grade(raw, G, action, keep, face_field, face_gain, seed=7):
    """Part I steps 1-5, 7 and 9 on a float RGB plate (0-1). keep: where the roll-off is skipped."""
    H, W = raw.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    a = raw.copy()
    # 1. highlight roll-off (soft knee), not on the ring target or faces
    lum = a @ LUMA
    k, s = G['kneeLuma'], G['kneeSlope']
    comp = np.where(lum > k, k + (lum - k) * s, lum)
    a *= ((comp / np.maximum(lum, 1e-4)) * (1 - keep) + keep)[..., None]
    # 2. the brightest large surfaces down by brightStops (a smooth field of the blurred luma, never on faces)
    big = blur(np.clip((a @ LUMA - 0.45) / 0.3, 0, 1), 24)
    a *= (2.0 ** (G.get('brightStops', -1) * big * (1 - keep)))[..., None]
    # 3. gamma, an S-curve about the plate's mid-tone, colder shadows
    a = np.clip(a, 0, 1)
    pivot = float(np.median(a @ LUMA))
    a = np.clip((a ** G['gamma'] - pivot) * G['sCurve'] + pivot, 0, 1)
    sh = (1 - smoothstep(0.0, 0.35, a @ LUMA))[..., None]
    a = a * (1 - G['coolShadows'] * sh) + sh * G['coolShadows'] * np.array([0.02, 0.05, 0.12], np.float32)
    # 4. a vignette centred on the action
    d = np.sqrt(((xx - action[0]) / 760) ** 2 + ((yy - action[1]) / 1000) ** 2)
    a *= (1 - G['vignette'] * smoothstep(0.55, 1.30, d))[..., None]
    # 5. a dark top behind the text, a darker bottom
    top = 1 - 0.72 * (1 - smoothstep(170, G['topFadeY'], yy))
    bot = 1 - G['bottomDarken'] * smoothstep(G['bottomFromY'], H - 20, yy)
    a *= (top * bot)[..., None]
    # 7. a dim red bleed in the outer dark
    e = smoothstep(0.75, 1.35, d)[..., None]
    a = a * (1 - G['redBleed'] * e) + e * G['redBleed'] * 0.48 * np.array([0.55, 0.0, 0.02], np.float32)
    # faces: the render with a smooth gain only (a wide feathered field), on top of steps 3-7
    f = face_field[..., None]
    a = a * (1 - f) + np.clip(raw * face_gain, 0, 1) * f
    pre = np.clip(a, 0, 1)
    # 9. grain
    out = pre * 255 + np.random.default_rng(seed).normal(0, G['grainSigma'], (H, W, 1)).astype(np.float32)
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)), pre


class Fonts:
    def __init__(self, paths):
        self.p = paths

    def get(self, size, name='black'):
        return ImageFont.truetype(self.p.get(name) or self.p['black'], int(size))


def line_width(f, text, size, gap_em, tracking):
    return sum(f.getlength(ch) + (gap_em * size if ch == ' ' else 0) for ch in text) + tracking * (len(text) - 1)


def fit_size(F, text, width, tracking_em, gap_em=0.07, lo=60, hi=400):
    best = lo
    for s in range(lo, hi, 2):
        if line_width(F.get(s), text, s, gap_em, tracking_em * s) <= width:
            best = s
    return best


def draw_line(canvas, F, text, size, colour, cx, baseline, stroke, tracking, gap_em=0.07, shadow=10):
    """A centred line in the caption style: fill, thick black stroke, soft drop shadow. Returns its ink box."""
    f = F.get(size)
    widths = [f.getlength(ch) + (gap_em * size if ch == ' ' else 0) for ch in text]
    x0 = cx - (sum(widths) + tracking * (len(text) - 1)) / 2
    sh = Image.new('L', canvas.size, 0)
    lay = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ds, dl = ImageDraw.Draw(sh), ImageDraw.Draw(lay)
    x = x0
    for ch, w in zip(text, widths):
        ds.text((x + shadow * 0.6, baseline + shadow), ch, font=f, fill=200, anchor='ls', stroke_width=stroke, stroke_fill=200)
        dl.text((x, baseline), ch, font=f, fill=colour + (255,), anchor='ls', stroke_width=stroke, stroke_fill=BLACK + (255,))
        x += w + tracking
    sh = sh.filter(ImageFilter.GaussianBlur(shadow * 1.1))
    canvas.alpha_composite(Image.merge('RGBA', (Image.new('L', canvas.size, 0),) * 3 + (sh,)))
    canvas.alpha_composite(lay)
    return lay.split()[3].getbbox()


def darken_band(canvas, box, amount, feather):
    m = Image.new('L', canvas.size, 0)
    ImageDraw.Draw(m).rounded_rectangle(box, radius=feather, fill=int(255 * amount))
    m = m.filter(ImageFilter.GaussianBlur(feather))
    canvas.alpha_composite(Image.merge('RGBA', (Image.new('L', canvas.size, 0),) * 3 + (m,)))


def badge_tile(F, text, B):
    f = F.get(B['size'])
    bb = f.getbbox(text, anchor='ls')
    tw, th = bb[2] - bb[0], -bb[1]
    pad = B['pad']
    bw, bh = int(tw + 2 * pad[0]), int(th + 2 * pad[1])
    m = 16
    tile = Image.new('RGBA', (bw + 2 * m, bh + 2 * m), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    d.rounded_rectangle((m - B['border'], m - B['border'], m + bw + B['border'], m + bh + B['border']), radius=B['radius'] + 7, fill=BLACK + (255,))
    d.rounded_rectangle((m, m, m + bw, m + bh), radius=B['radius'], fill=hexrgb(B['colour']) + (255,))
    d.text((m + pad[0] - bb[0], m + pad[1] + th), text, font=f, fill=BLACK + (255,), anchor='ls')
    return tile.rotate(B.get('rotateDeg', 3), resample=Image.BICUBIC, expand=True) if B.get('rotateDeg') else tile


def place_badge(canvas, tile, x, y):
    sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    alpha = tile.split()[3].point(lambda v: int(v * 0.8))
    sh.paste(Image.merge('RGBA', (Image.new('L', tile.size, 0),) * 3 + (alpha,)), (int(x) + 6, int(y) + 10))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    canvas.alpha_composite(tile, (int(x), int(y)))
    b = tile.split()[3].getbbox()
    return (int(x) + b[0], int(y) + b[1], int(x) + b[2], int(y) + b[3])


def ring(canvas, c, r, R):
    """The red circle round the target, with a thin dark outline (4x supersampled). Returns its outer box."""
    s = 4
    big = Image.new('RGBA', (canvas.width * s, canvas.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    cx, cy, rr, wd, o = c[0] * s, c[1] * s, r * s, R['stroke'] * s, R['outline'] * s
    d.ellipse((cx - rr - wd / 2 - o, cy - rr - wd / 2 - o, cx + rr + wd / 2 + o, cy + rr + wd / 2 + o), outline=(0, 0, 0, 210), width=int(wd + 2 * o))
    d.ellipse((cx - rr - wd / 2, cy - rr - wd / 2, cx + rr + wd / 2, cy + rr + wd / 2), outline=(255, 46, 46, 255), width=int(wd))
    canvas.alpha_composite(big.resize(canvas.size, Image.LANCZOS))
    ext = r + R['stroke'] / 2 + R['outline']
    return (c[0] - ext, c[1] - ext, c[0] + ext, c[1] + ext)


def overlaps(a, b, m=0):
    return not (a[2] + m < b[0] or b[2] + m < a[0] or a[3] + m < b[1] or b[3] + m < a[1])


def previews(img, path, T, F):
    bg, fg, gap, top = (34, 34, 38), (235, 235, 235), 40, 78
    f = F.get(21, 'extraBold')
    W, H = img.size
    sx = 540 / W
    full = img.resize((540, 960), Image.LANCZOS)
    d = ImageDraw.Draw(full)
    (x0, x1), (y0, y1) = T['safe']['x'], T['safe']['y']
    d.rectangle((x0 * sx, y0 * sx, x1 * sx, y1 * sx), outline=(0, 255, 120), width=1)
    py0, py1 = T['profileCropY']
    d.line((0, py0 * sx, 540, py0 * sx), fill=(255, 0, 255))
    d.line((0, py1 * sx, 540, py1 * sx), fill=(255, 0, 255))
    crop = img.crop((0, py0, W, py1)).resize((405, int(405 * (py1 - py0) / W)), Image.LANCZOS)
    tile = img.resize((270, 480), Image.LANCZOS)
    ImageDraw.Draw(tile).rectangle((0, int(480 * (1 - T['shortsCover'])), 270, 480), fill=(128, 128, 132))
    feeds = [img.resize(tuple(s), Image.LANCZOS) for s in sorted(T['feedSizes'], key=lambda s: -s[0])]
    cols = [(full, ['FULL (scaled 50%)', 'green: safe zone, magenta: 3:4 crop']), (crop, ['3:4 PROFILE CROP', f'(y {py0}-{py1})']),
            (tile, ['SHORTS TILE', f'(grey = title, {T["shortsCover"] * 100:.0f}%)'])]
    sheet = Image.new('RGB', (30 + sum(c[0].width for c in cols) + max(s.width for s in feeds) + 4 * gap, top + 960 + 30), bg)
    ds = ImageDraw.Draw(sheet)
    x = 30
    for im, lines in cols:
        for i, t in enumerate(lines):
            ds.text((x, 14 + 28 * i), t, font=f, fill=fg)
        sheet.paste(im, (x, top))
        x += im.width + gap
    y = top
    for s in feeds:
        ds.text((x, y - 64 if y == top else y), f'{s.width}x{s.height} (1:1)', font=f, fill=fg)
        if y != top:
            y += 34
        sheet.paste(s, (x, y))
        y += s.height + 24
    sheet.save(path)


def save_jpg(img, path, limit, qrange):
    for q in range(qrange[1], qrange[0] - 1, -1):
        buf = io.BytesIO()
        img.save(buf, 'JPEG', quality=q, subsampling=0, optimize=True)
        if buf.tell() < limit:
            Path(path).write_bytes(buf.getvalue())
            return q, buf.tell()
    raise RuntimeError('could not fit the JPG under the limit')


def run_thumb(resolved, build, args):
    cfg, spec = resolved['cfg'], resolved['spec']
    T = cfg['thumb']
    th = spec.get('thumb') or {}
    still = Path(build) / 'thumb' / 'still.png'
    if not still.exists():
        print('@@ FAIL no thumb/still.png (the Node half renders it)')
        return 1
    tr = json.loads((Path(build) / 'thumb' / 'still.tracks.json').read_text())
    img = Image.open(still).convert('RGB')
    W, H = img.size
    F = Fonts(resolved['paths']['fonts'])
    raw = np.asarray(img).astype(np.float32) / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    def obj(name):
        if not name:
            return None
        b = tr.get(name if ('.' in name or ':' in name) else f'{name}.face') or tr.get(f'{name}.head')
        return (list(b) if len(b) == 4 else [b[0], b[1], b[0], b[1]]) if b else None

    cast = list(resolved.get('cast') or {})
    faces = [b for b in (tr.get(f'{k}.face') for k in cast) if b]
    heads = [b for b in (tr.get(f'{k}.head') for k in cast) if b]
    target = obj(th.get('ring'))
    act = obj(th.get('action')) or target or (faces[0] if faces else [W / 2 - 1, H / 2 - 1, W / 2 + 1, H / 2 + 1])
    action = ((act[0] + act[2]) / 2, (act[1] + act[3]) / 2)
    face_field = np.zeros((H, W), np.float32)
    for b in faces:
        face_field = np.maximum(face_field, disc(xx, yy, b, 0, 40))
    keep = face_field.copy()
    if target:
        keep = np.maximum(keep, disc(xx, yy, target, 10, 14))
    out, pre = grade(raw, T['grade'], action, keep, face_field, T.get('faceGain', 1.0))
    canvas = out.convert('RGBA')

    # the ring round the target (Part I's radius, larger when the target needs it, never past the frame)
    ring_geo = ring_box = None
    if target:
        c = ((target[0] + target[2]) / 2, (target[1] + target[3]) / 2)
        r = min(max(T['ring']['r'], 0.5 * np.hypot(target[2] - target[0], target[3] - target[1]) + 8), 0.42 * W)
        ext = r + T['ring']['stroke'] / 2 + T['ring']['outline']
        ring_geo, ring_box = (c, r), (c[0] - ext, c[1] - ext, c[0] + ext, c[1] + ext)
    keep_off = faces + ([ring_box] if ring_box else [])
    # hook: fitted lines in the caption style (line 1 red, the rest white unless hookColours), the band if bright
    Hk = T['hook']
    lines = [str(x).upper() for x in (th.get('hook') or [])]
    cols = [hexrgb(c) if c.startswith('#') else hexrgb({'red': '#FF2E2E', 'white': '#FFFFFF', 'yellow': '#FFE600'}.get(c, '#FFFFFF'))
            for c in (th.get('hookColours') or ['red'] + ['white'] * 3)]
    boxes, sizes = {}, []
    if lines:
        s_last = fit_size(F, lines[-1], Hk['width'], Hk['tracking'])
        sizes = [min(fit_size(F, ln, Hk['width'], Hk['tracking']), int(s_last * 1.18)) for ln in lines[:-1]] + [s_last]
        def stack(top):
            y, out = top, []
            for ln, s in zip(lines, sizes):
                st = max(10, s // Hk['strokeDiv'])
                cap = -F.get(s).getbbox(ln, anchor='ls')[1]
                y += cap + st
                out.append((y, st, cap))
                y += st + Hk['lineGap']
            return out, (90, out[0][0] - out[0][2] - 10, W - 90, out[-1][0] + 26)
        # the hook goes at the top of the safe zone (Part I); when that would cover a face, under the lowest face
        # instead (still inside the safe zone), else back at the top and the check reports it
        bases, band = stack(T['safe']['y'][0] + 24)
        if any(overlaps(band, fb) for fb in keep_off):
            alt, ab = stack(max(fb[3] for fb in keep_off) + 40)
            if ab[3] + 40 <= T['safe']['y'][1] and not any(overlaps(ab, fb) for fb in keep_off):
                bases, band = alt, ab
        behind = float(np.median(pre[int(band[1]):int(band[3]), int(band[0]):int(band[2])] @ LUMA))
        if behind > 0.3:
            darken_band(canvas, band, Hk['band']['alpha'], Hk['band']['feather'])
    if ring_geo:
        boxes['ring'] = ring(canvas, ring_geo[0], ring_geo[1], T['ring'])
    if lines:
        for i, (ln, s, (b, st, _)) in enumerate(zip(lines, sizes, bases)):
            boxes[f'hook{i + 1}'] = draw_line(canvas, F, ln, s, cols[min(i, len(cols) - 1)], W / 2, b, st, Hk['tracking'] * s)
    # badge under the hook, at the first spot clear of heads and the ring
    if th.get('badge'):
        tile = badge_tile(F, str(th['badge']).upper(), T['badge'])
        y = (max(b[3] for k, b in boxes.items() if k.startswith('hook')) + 20 - 16) if lines else T['safe']['y'][0]
        sx0, sx1 = T['safe']['x']
        chosen = None
        for x in (sx0, W / 2 - tile.width / 2, sx1 - tile.width):
            bb = (x, y, x + tile.width, y + tile.height)
            if not any(overlaps(bb, hb, 6) for hb in heads) and not (target and overlaps(bb, boxes['ring'], 0)):
                chosen = x
                break
        boxes['badge'] = place_badge(canvas, tile, chosen if chosen is not None else sx0, y)
    final = canvas.convert('RGB')

    out_dir = Path(resolved['paths']['thumb'])
    out_dir.mkdir(parents=True, exist_ok=True)
    jpg = out_dir / 'thumbnail.jpg'
    q, size = save_jpg(final, jpg, T['jpg']['maxMB'] * 1_000_000, T['jpg']['quality'])
    previews(final, out_dir / 'thumbnail-previews.png', T, F)

    # checks (Part I): text and badge inside the safe zone, off every face, under the size limit
    sx0, sx1 = T['safe']['x']
    sy0, sy1 = T['safe']['y']
    res = []
    for k, b in boxes.items():
        if k == 'ring':
            continue
        inside = b[0] >= sx0 and b[2] <= sx1 and b[1] >= sy0 and b[3] <= sy1
        res.append((inside, f'{k} inside the safe zone', f'{[round(v) for v in b]}'))
        hit = [i for i, fb in enumerate(faces) if overlaps(b, fb, -2)]
        res.append((not hit, f'{k} off every face', 'clear' if not hit else f'over face {hit}'))
        if 'ring' in boxes:
            res.append((not overlaps(b, boxes['ring'], -2), f'{k} clear of the ring', 'clear' if not overlaps(b, boxes['ring'], -2) else 'overlaps'))
    if 'ring' in boxes:
        rb = boxes['ring']
        res.append((rb[0] >= 0 and rb[1] >= 0 and rb[2] <= W and rb[3] <= H, 'ring inside the frame', f'{[round(v) for v in rb]}'))
    res.append((size < T['jpg']['maxMB'] * 1e6, f"thumbnail.jpg under {T['jpg']['maxMB']} MB", f'{size / 1e6:.2f} MB at quality {q}, 4:4:4'))
    res.append((bool(target) or not th.get('ring'), 'ring target on screen', str(th.get('ring'))))
    for ok, label, det in res:
        print(f"{'PASS' if ok else 'FAIL'} {label}: {det}")
    (Path(build) / 'thumb' / 'thumb.json').write_text(json.dumps({
        'boxes': {k: [round(float(v), 1) for v in b] for k, b in boxes.items()}, 'hook_sizes': sizes, 'jpg_quality': q,
        'jpg_bytes': size, 'checks': [{'ok': bool(ok), 'label': lb, 'detail': d} for ok, lb, d in res]}, indent=1))
    nf = sum(not ok for ok, _, _ in res)
    print(f"@@ thumb: {jpg.name} {size / 1e6:.2f} MB (q {q}), thumbnail-previews.png; {len(res) - nf}/{len(res)} checks pass")
    return 1 if nf else 0
