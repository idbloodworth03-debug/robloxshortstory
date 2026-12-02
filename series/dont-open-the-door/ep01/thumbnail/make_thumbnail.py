#!/usr/bin/env python3
"""Part 1 thumbnail / cover for "Don't Open The Door - Part 1" (1080x1920, TikTok cover + YouTube Shorts thumbnail).

WHAT THE PICTURE IS
  A fresh full-quality LOCAL three.js render of the real S20 scene (beat 29) at its LAST frame: local t = 2.0667 s,
  frame 62, the frame the video freezes on at 0:54.0. Not AI-generated and not a frame grab. Brody, from behind and
  barefoot, has his RIGHT hand (orange wristband) on the half-turned brass closet knob; Milo kneels behind him at full
  stretch, his scared face lit by his phone; the brass glint sits high between the closet slats (the only part of the
  Late Guest the video shows here). The red ring copies the circle the video draws on its freeze.

  It is rendered through the wrapper scene tools/storyboard/scenes/thumb/part1-knob.js, which imports
  scenes/ep01/S20.js unchanged and changes only the camera: the video's exact camera position (-1.8, 7.6, 7.0), aimed
  a little higher and about 1.5 degrees further left, at (0.22, 5.1, -7.5), with the lens narrowed from 59 to 53
  degrees (a push-in like the video's own freeze punch-in, same perspective). No lights are added. Exact command
  (about 6 s on a 4-CPU machine; re-running it gives a bit-identical PNG, md5 eb7eb93ba68240e00dcc93bc7a163afa):

    cd /home/user/robloxshortstory/tools/storyboard && node animate.js scenes/thumb/part1-knob.js --dur 2.1 --fps 30 \
       --size 1080x1920 --params '{"thumbPos":[-1.8,7.6,7.0],"thumbLook":[0.22,5.1,-7.5],"thumbFov":53,"report":true,"at":2.0667}' \
       --stills 2.0667 --stills-dir <DIR>
    -> <DIR>/part1-knob-t2.07.png, copied here as source-s20-f62-plate.png

  The scene's report for that view gives the projected points used below (glint (924,801), knob (928,1171), Brody's
  hand (869,1140), Milo's head (195,1352)).

WHAT THIS SCRIPT DOES
  Grades that plate (highlight roll-off, the flashlit closet strip rolled down about a stop, deeper blacks, a vignette
  on the action, a dark ceiling behind the text, small local lifts on Brody's hand and the orange wristband, a faint
  red bleed in the outer dark, light grain; the glint core is blended back in as rendered), then adds the 2D overlay
  in the video's caption style: ALL CAPS Inter Black, white with a thick black stroke and a soft shadow, "DON'T" in
  red #FF2E2E, PART 1 on a yellow #FFE600 badge, and the red ring around the glint.

  Milo's face is kept as rendered: it is left out of the roll-off, the contrast curve and the cold-shadow tint, and
  only gets a small flat gain and warmth plus a smooth lift on its shadowed left half. Every operation on the face is
  a multiplication by a spatially smooth field, with no per-pixel masks around the decals, so his eye and "o" mouth
  decals keep their rendered shape, size and sharpness (--check prints their radial profiles against the plate).

    /home/user/robloxshortstory/tools/animatic/.venv/bin/python make_thumbnail.py [--out DIR] [--check]
    -> part1-thumbnail.png, part1-thumbnail.jpg (< 2 MB), part1-thumbnail-previews.png
"""
import argparse
import io
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'source-s20-f62-plate.png')
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
FONT_LABEL = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
W, H = 1080, 1920
YELLOW, RED, WHITE, BLACK = (255, 230, 0), (255, 46, 46), (255, 255, 255), (0, 0, 0)

# points in the plate (scene report at t = 2.0667 for this camera, plus measured decal / highlight positions)
GLINT = (910, 801)        # centre of the rendered bright core (the glint group itself projects to (924, 801))
BAND = (866, 1172)        # the orange wristband rim around the twisted wrist (Brody's hand (869, 1140), knob (928, 1171))
MILO_FACE_KEEP = (240, 1385)   # centre of the window that keeps his face as rendered (head centre (195, 1352))
MILO_DECALS = {'mouth': (272, 1412), 'eye L': (251, 1380), 'eye R': (286, 1365)}   # measured; used by --check
MILO_HAND = (392, 1150)   # the tan tip of his reaching hand

HOOK1, HOOK2 = 'DON’T', 'OPEN IT'   # curly apostrophe
BADGE = 'PART 1'
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)

# grade strengths
FACE_GAIN = 1.04    # flat (spatially smooth) gain on Milo's phone-lit face, which keeps its rendered tones
FACE_WARM = np.array([1.06, 1.0, 0.88], np.float32)   # flat warm tint on his face (tan skin under phone light)
HAND_LIFT = 0.6     # midtone lift on Brody's shadowed hand at the knob
FACE_LEFT = 0.85    # flat extra lift on the shadowed left half of Milo's face (denoised first)
GLINT_CORE = 20     # radius (px) of the core kept exactly as rendered
HALO_CUT = 0.30     # how much the warm halo around the core is pulled down
BLOOM = 0.35        # strength of the tight bloom on the glint core


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, sigma):
    """separable gaussian blur of an HxWxC float array (edges clamped)"""
    r = int(3 * sigma + 0.5)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2).astype(np.float32)
    k /= k.sum()
    p = np.pad(a, ((r, r), (0, 0), (0, 0)), mode='edge')
    a = sum(k[i] * p[i:i + a.shape[0]] for i in range(2 * r + 1))
    p = np.pad(a, ((0, 0), (r, r), (0, 0)), mode='edge')
    return sum(k[i] * p[:, i:i + a.shape[1]] for i in range(2 * r + 1))


def ell(xx, yy, c, rx, ry):
    """soft elliptical window: 1 at the centre, gaussian falloff (rx, ry = 1-sigma radii)"""
    return np.exp(-0.5 * (((xx - c[0]) / rx) ** 2 + ((yy - c[1]) / ry) ** 2))


def grade(img):
    raw = np.asarray(img.convert('RGB')).astype(np.float32) / 255.0
    a = raw.copy()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    glint_keep = ell(xx, yy, GLINT, 26, 30)
    # Milo's face: a flat-topped window (1 over the whole decal area, soft falloff outside the head) that keeps his
    # face out of the highlight roll-off, so his eye and mouth decals keep exactly their rendered contrast and size
    face_keep = np.clip(1.6 * ell(xx, yy, MILO_FACE_KEEP, 82, 58), 0, 1)

    # 1. highlight roll-off (soft knee): the flashlit slats and wall are the brightest large thing in the frame
    lum = a @ LUMA
    knee = 0.48
    comp = np.where(lum > knee, knee + (lum - knee) * 0.45, lum)
    ratio = comp / np.maximum(lum, 1e-4)
    keep = np.maximum(glint_keep, face_keep)
    a *= (ratio * (1 - keep) + keep)[..., None]

    # 2. the flashlit closet face + wall strip right of Brody's hand: about one more stop down, more on its lower half,
    # so the glint is the hottest point and the hand on the knob the brightest thing below the text
    hand_keep = ell(xx, yy, (888, 1162), 62, 58)
    strip = smoothstep(845, 930, xx) * smoothstep(560, 720, yy)
    lower = smoothstep(800, 880, xx) * smoothstep(1215, 1380, yy)
    dark = 1 - (0.50 * strip + 0.30 * lower * (1 - 0.5 * strip)) * (1 - hand_keep) * (1 - glint_keep)
    a *= dark[..., None]

    # 3. contrast: deeper blacks, a touch of S-curve (not on Milo's face, which keeps its rendered tones)
    fk = face_keep[..., None]
    a = np.clip(a, 0, 1)
    c = np.clip((a ** 1.08 - 0.5) * 1.10 + 0.5, 0, 1)
    a = c * (1 - fk) + a * fk

    # 4. colour: shadows a little colder (again not on his face)
    lum = a @ LUMA
    sh = ((1 - smoothstep(0.0, 0.35, lum)) * (1 - face_keep))[..., None]
    a = a * (1 - 0.10 * sh) + sh * 0.10 * np.array([0.02, 0.05, 0.12], np.float32)

    # 5. vignette centred on the action (between the glint, the hand and Milo)
    d = np.sqrt(((xx - 610) / 760.0) ** 2 + ((yy - 1130) / 1000.0) ** 2)
    a *= (1 - 0.70 * smoothstep(0.55, 1.30, d))[..., None]

    # 6. dark ceiling behind the text block, darker floor under the Shorts title bar
    top = 1 - 0.72 * (1 - smoothstep(170, 720, yy))
    bot = 1 - 0.55 * smoothstep(1520, 1900, yy)
    a *= (top * bot)[..., None]

    # 7. local lifts
    # Brody's hand + knob (the action)
    a *= (1 + 0.28 * ell(xx, yy, (878, 1165), 60, 55))[..., None]
    # ... and the shadowed face of the hand gripping the knob (skin in the sleeve's shadow): a midtone lift, so the hand
    # reads as a hand on the knob at feed size
    lum = a @ LUMA
    hg = 1 + HAND_LIFT * smoothstep(0.04, 0.16, lum) * (1 - smoothstep(0.45, 0.8, lum))
    hw = ell(xx, yy, (874, 1152), 36, 44)[..., None]
    a = a * (1 - hw) + np.clip(a * hg[..., None] * np.array([1.05, 1.0, 0.93], np.float32), 0, 1) * hw
    # the orange wristband: only its orange pixels, brighter and more saturated (it is the bible's bright orange)
    mx, mn = a.max(-1), a.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-4)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # hue gate: the band's pixels have (g-b)/(r-b) below 0.45, the shaded mustard shirt 0.6 and up (measured on the
    # plate), so the gate closes by 0.52 and the shirt edge next to the band stays mustard-yellow
    orange = ((r > g) & (g > b)).astype(np.float32) * smoothstep(0.35, 0.6, sat) * \
        (1 - smoothstep(0.45, 0.52, (g - b) / np.maximum(r - b, 1e-4)))
    bw = orange * ell(xx, yy, BAND, 42, 62)
    lifted = np.stack([r * 1.45 + 0.05, g * 1.25 + 0.01, b * 0.75], -1)
    a = a * (1 - bw[..., None]) + np.clip(lifted, 0, 1) * bw[..., None]

    # Milo's phone-lit face. Every operation here is a multiplication by a spatially smooth field (no per-pixel masks
    # around the decals), so the eye and mouth decals keep their rendered shape, size and sharpness: the face kept its
    # rendered tones in step 1, and now gets a small flat gain and warmth (tan skin under the phone light)
    fw = face_keep[..., None]
    a = np.clip(a * (1 + fw * (FACE_GAIN * FACE_WARM - 1)), 0, 1)
    # the shadowed left half of the face (below the hair line, left of the decals): the render's noise there is
    # smoothed a little first, then a flat lift so the whole face shape reads at feed size
    lh = ell(xx, yy, (150, 1405), 45, 38) * smoothstep(1322, 1352, yy)
    y0, y1, x0, x1 = 1290, 1520, 40, 300
    soft = blur(a[y0:y1, x0:x1], 2.2)
    m = (lh * (1 - smoothstep(205, 232, xx)))[y0:y1, x0:x1, None]   # the smoothing stops well left of the decals
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + soft * m
    a = a * (1 + FACE_LEFT * lh[..., None] * np.array([1.1, 1.0, 0.82], np.float32))
    # his raised sleeve recedes a little (it read as a floating block at feed size); the face and hand tip carry it
    a *= (1 - 0.22 * ell(xx, yy, (395, 1265), 55, 85) * (1 - ell(xx, yy, MILO_HAND, 45, 32)))[..., None]
    # ... and the tan tip of his reaching hand, so the reach reads
    a *= (1 + 0.22 * ell(xx, yy, MILO_HAND, 40, 30))[..., None]

    # the white glare of Milo's phone at the bottom left: down a little, so it does not pull the eye at feed size
    a *= (1 - 0.40 * ell(xx, yy, (372, 1615), 60, 80))[..., None]

    # 8. a dim red bleed in the outer dark (the video's ending freeze goes red): dread, not a filter
    e = smoothstep(0.75, 1.35, d)[..., None]
    a = a * (1 - 0.25 * e) + e * 0.12 * np.array([0.55, 0.0, 0.02], np.float32)
    a = np.clip(a, 0, 1)

    # 9. the glint: its hot crescent core exactly as rendered; the soft warm halo the render spreads over the slats
    # around it is pulled down, so inside the ring it reads as a small bright eye between dark slats, not a lamp
    rr = np.sqrt((xx - GLINT[0]) ** 2 + (yy - GLINT[1]) ** 2)
    halo = smoothstep(GLINT_CORE, GLINT_CORE + 22, rr) * (1 - smoothstep(70, 110, rr))
    a *= (1 - HALO_CUT * halo)[..., None]
    m = (1 - smoothstep(GLINT_CORE - 6, GLINT_CORE + 8, rr))[..., None]
    a = a * (1 - m) + raw * m
    # a tight warm bloom hugging the core only (about 25 px), so the eye pops at 120 px
    core = np.clip(((raw @ LUMA) - 0.85) / 0.15, 0, 1) * (1 - smoothstep(GLINT_CORE, GLINT_CORE + 10, rr))
    bloom = np.asarray(Image.fromarray((core * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(7))).astype(np.float32) / 255.0
    bloom *= 1 - smoothstep(26, 40, rr)
    a = 1 - (1 - a) * (1 - BLOOM * bloom[..., None] * np.array([1.0, 0.72, 0.32], np.float32))
    a = np.clip(a, 0, 1)

    # 10. light film grain (the video has animated grain; keeps the still from looking plastic)
    rng = np.random.default_rng(7)
    out = a * 255 + rng.normal(0, 4.0, (H, W, 1)).astype(np.float32)
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8))



def font(size, path=FONT):
    return ImageFont.truetype(path, size)


def draw_line(canvas, text, size, color, cx, baseline, stroke, shadow=10, tracking=0.0):
    """centred line of caption text: fill colour, thick black stroke, soft drop shadow; returns its ink box"""
    f = font(size)
    widths = [f.getlength(ch) + (WORD_GAP * size if ch == ' ' else 0) for ch in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x0 = cx - total / 2
    sh = Image.new('L', canvas.size, 0)
    ds = ImageDraw.Draw(sh)
    lay = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    x = x0
    for ch, w in zip(text, widths):
        ds.text((x + shadow * 0.6, baseline + shadow), ch, font=f, fill=200, anchor='ls', stroke_width=stroke, stroke_fill=200)
        x += w + tracking
    sh = sh.filter(ImageFilter.GaussianBlur(shadow * 1.1))
    canvas.alpha_composite(Image.merge('RGBA', (Image.new('L', canvas.size, 0),) * 3 + (sh,)))
    x = x0
    for ch, w in zip(text, widths):
        dl.text((x, baseline), ch, font=f, fill=color + (255,), anchor='ls', stroke_width=stroke, stroke_fill=BLACK + (255,))
        x += w + tracking
    canvas.alpha_composite(lay)
    bb = np.asarray(lay.split()[3]).nonzero()
    return (int(bb[1].min()), int(bb[0].min()), int(bb[1].max()), int(bb[0].max()))


def fit_size(text, width, tracking_em=-0.02, lo=60, hi=400):
    """largest font size whose advance width (with tracking) fits `width`"""
    best = lo
    for s in range(lo, hi):
        f = font(s)
        if sum(f.getlength(ch) + (WORD_GAP * s if ch == ' ' else 0) for ch in text) + tracking_em * s * (len(text) - 1) <= width:
            best = s
    return best


def darken_band(canvas, box, amount=0.45, feather=40):
    """a soft dark band behind a line of text so it never touches the picture's bright bits"""
    x0, y0, x1, y1 = box
    m = Image.new('L', canvas.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((x0, y0, x1, y1), radius=feather, fill=int(255 * amount))
    m = m.filter(ImageFilter.GaussianBlur(feather))
    canvas.alpha_composite(Image.merge('RGBA', (Image.new('L', canvas.size, 0),) * 3 + (m,)))


def badge(canvas, text, cx, top, size, pad_x=36, pad_y=22, rot=0.0):
    f = font(size)
    bb = f.getbbox(text, anchor='ls')
    tw, th = bb[2] - bb[0], -bb[1]
    bw, bh = int(tw + 2 * pad_x), int(th + 2 * pad_y)
    m = 16  # room for the outline
    tile = Image.new('RGBA', (bw + 2 * m, bh + 2 * m), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    d.rounded_rectangle((m - 8, m - 8, m + bw + 8, m + bh + 8), radius=24, fill=BLACK + (255,))
    d.rounded_rectangle((m, m, m + bw, m + bh), radius=17, fill=YELLOW + (255,))
    d.text((m + pad_x - bb[0], m + pad_y + th), text, font=f, fill=BLACK + (255,), anchor='ls')
    if rot:
        tile = tile.rotate(rot, resample=Image.BICUBIC, expand=True)
    x, y = int(round(cx - tile.width / 2)), int(round(top - m))
    sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    alpha = tile.split()[3].point(lambda v: int(v * 0.8))
    sh.paste(Image.merge('RGBA', (Image.new('L', tile.size, 0),) * 3 + (alpha,)), (x + 6, y + 10))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    canvas.alpha_composite(tile, (x, y))
    bbx = np.asarray(tile.split()[3]).nonzero()
    return (x + int(bbx[1].min()), y + int(bbx[0].min()), x + int(bbx[1].max()), y + int(bbx[0].max()))


def ring(canvas, c, r, width, outline=4):
    """the red circle the video draws around the glint on the freeze, with a thin dark outline so it reads anywhere"""
    s = 4  # supersample
    big = Image.new('RGBA', (canvas.width * s, canvas.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    cx, cy, R, wd, o = c[0] * s, c[1] * s, r * s, width * s, outline * s
    d.ellipse((cx - R - wd / 2 - o, cy - R - wd / 2 - o, cx + R + wd / 2 + o, cy + R + wd / 2 + o), outline=(0, 0, 0, 210), width=int(wd + 2 * o))
    d.ellipse((cx - R - wd / 2, cy - R - wd / 2, cx + R + wd / 2, cy + R + wd / 2), outline=RED + (255,), width=int(wd))
    canvas.alpha_composite(big.resize(canvas.size, Image.LANCZOS))
    ext = r + width / 2 + outline
    return (int(c[0] - ext), int(c[1] - ext), int(c[0] + ext), int(c[1] + ext))


# layout
TEXT_W = 860         # hook advance width (inside the x 60-1020 safe column)
TEXT_TOP = 264       # top of the first line's ink (TikTok's 3:4 grid crop starts at y 240)
WORD_GAP = 0.07      # extra word space (em) so OPEN IT never reads as one word
LINE_GAP = 18
RING_R, RING_W = 54, 7
# PART 1 badge: as big as fits between the left safe edge (x 60) and Brody's beanie (its left edge reaches x 586 at
# y 890): text 126 px (7% up on the previous 118), tighter padding, so the badge is about 508x168 and clears the
# beanie by about 16 px
BADGE_SIZE, BADGE_CX, BADGE_GAP, BADGE_ROT = 126, 322, 20, 3
BADGE_PAD = (30, 18)


def compose():
    canvas = grade(Image.open(SRC)).convert('RGBA')
    boxes = {}
    cx = W // 2
    s2 = fit_size(HOOK2, TEXT_W)
    s1 = min(fit_size(HOOK1, TEXT_W), int(s2 * 1.18))
    st1, st2 = max(10, s1 // 15), max(10, s2 // 15)
    cap1 = -font(s1).getbbox(HOOK1, anchor='ls')[1]
    b1 = TEXT_TOP + cap1 + st1
    cap2 = -font(s2).getbbox(HOOK2, anchor='ls')[1]
    b2 = b1 + st1 + LINE_GAP + cap2 + st2
    # a soft dark band behind OPEN IT, so the white line stays clear of the glint ring area below it
    darken_band(canvas, (90, b2 - cap2 - 10, 990, b2 + 26), amount=0.42, feather=34)
    boxes['ring'] = ring(canvas, GLINT, RING_R, RING_W)
    boxes['l1'] = draw_line(canvas, HOOK1, s1, RED, cx, b1, st1, tracking=-0.02 * s1)
    boxes['l2'] = draw_line(canvas, HOOK2, s2, WHITE, cx, b2, st2, tracking=-0.02 * s2)
    boxes['badge'] = badge(canvas, BADGE, BADGE_CX, boxes['l2'][3] + BADGE_GAP, BADGE_SIZE, pad_x=BADGE_PAD[0],
                           pad_y=BADGE_PAD[1], rot=BADGE_ROT)
    return canvas.convert('RGB'), boxes, (s1, s2)


def previews(img, path):
    """one look-at sheet: the full cover (safe zone marked), the 3:4 grid crop, a Shorts shelf tile with a plain grey
    bar over the bottom 20%, and the 180x320 and 120x213 feed sizes at 1:1, each labelled"""
    bg, fg, gap, top = (34, 34, 38), (235, 235, 235), 40, 78
    f = font(21, FONT_LABEL)
    full = img.resize((540, 960), Image.LANCZOS)
    d = ImageDraw.Draw(full)
    d.rectangle((30, 120, 510, 750), outline=(0, 255, 120), width=1)    # safe zone x 60-1020, y 240-1500
    d.line((0, 120, 540, 120), fill=(255, 0, 255))
    d.line((0, 840, 540, 840), fill=(255, 0, 255))                      # TikTok 3:4 crop y 240-1680
    crop = img.crop((0, 240, 1080, 1680)).resize((405, 540), Image.LANCZOS)
    tile = img.resize((270, 480), Image.LANCZOS)
    ImageDraw.Draw(tile).rectangle((0, 384, 270, 480), fill=(128, 128, 132))   # the Shorts title over the bottom 20%
    s180 = img.resize((180, 320), Image.LANCZOS)
    s120 = img.resize((120, 213), Image.LANCZOS)
    cols = [(full, ['FULL 1080x1920 (scaled 50%)', 'green: safe zone, magenta: 3:4 crop']),
            (crop, ['3:4 CENTRE CROP', '(TikTok profile grid)']),
            (tile, ['SHORTS SHELF TILE', '(grey bar = title, 20%)'])]
    sheet = Image.new('RGB', (30 + 540 + 405 + 270 + 200 + 4 * gap, top + 960 + 30), bg)
    ds = ImageDraw.Draw(sheet)
    x = 30
    for im, lines in cols:
        for i, t in enumerate(lines):
            ds.text((x, 14 + 28 * i), t, font=f, fill=fg)
        sheet.paste(im, (x, top))
        x += im.width + gap
    ds.text((x, 14), '180x320', font=f, fill=fg)
    ds.text((x, 42), '(1:1)', font=f, fill=fg)
    sheet.paste(s180, (x, top))
    ds.text((x, top + 320 + 24), '120x213 (1:1)', font=f, fill=fg)
    sheet.paste(s120, (x, top + 320 + 58))
    sheet.save(path)


def save_jpg(img, path, limit=2_000_000):
    for q in (95, 94, 93, 92, 91, 90, 88, 86, 84):
        buf = io.BytesIO()
        img.save(buf, 'JPEG', quality=q, subsampling=0, optimize=True)
        if buf.tell() < limit:
            with open(path, 'wb') as fh:
                fh.write(buf.getvalue())
            return q, buf.tell()
    raise RuntimeError('could not fit the JPG under the limit')


def check_decals(img):
    """radial luminance profiles (r = 0..18 px, lightly smoothed so the grain does not dominate) around Milo's decals,
    plate vs thumbnail, and the dip ratio (centre / skin ring at r 14-18): equal ratios = same decal contrast and size"""
    def prof(im):
        l = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
        yy, xx = np.mgrid[0:H, 0:W]
        out = {}
        for k, (cx, cy) in MILO_DECALS.items():
            rr = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
            out[k] = [float(l[(rr >= r) & (rr < r + 2)].mean()) for r in range(0, 20, 2)]
        return out
    a, b = prof(Image.open(SRC).convert('RGB')), prof(img)
    for k in MILO_DECALS:
        ra, rb = a[k][0] / np.mean(a[k][-3:]), b[k][0] / np.mean(b[k][-3:])
        print(f'{k:6s} plate {[int(v) for v in a[k]]} dip {ra:.3f}\n       thumb {[int(v) for v in b[k]]} dip {rb:.3f}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=HERE)
    ap.add_argument('--check', action='store_true', help="print Milo's decal profiles, plate vs thumbnail")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    img, boxes, sizes = compose()
    img.save(os.path.join(args.out, 'part1-thumbnail.png'))
    q, n = save_jpg(img, os.path.join(args.out, 'part1-thumbnail.jpg'))
    previews(img, os.path.join(args.out, 'part1-thumbnail-previews.png'))
    print('font sizes', sizes, '| jpg quality', q, f'{n / 1e6:.2f} MB')
    for k, v in boxes.items():
        print(k, v)
    if args.check:
        check_decals(img)
