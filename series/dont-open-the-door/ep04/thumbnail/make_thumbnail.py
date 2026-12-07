#!/usr/bin/env python3
"""Part 4 thumbnail / cover for "Don't Open The Door - Part 4" ("Never Dark"): 1080x1920, the TikTok cover and the
YouTube Shorts thumbnail. VIDEO_RULES Part I. Everything here is local: a three.js render plus a 2D grade and text in
PIL. Nothing is AI-generated.

WHAT THE PICTURE IS
  A fresh full-quality LOCAL three.js render of the real S15 scene (tools/storyboard/scenes/ep04/S15.js, unchanged) at
  its 'end' still: the frame the video freezes on (B18, S15's last frame, episode frame 2280, held from 1:16.03 to the
  end), the settled freeze, never the red-flash frame. 6:23 PM, low on the sidewalk outside the laundromat, looking
  back along the light's edge: the shut glass door with its push bar, the lit laundromat behind the glass (the stacked
  washers, a chair), the white light pooled flat on the concrete up to its clean edge, and the black street in front of
  the lens. Exactly on the line, one green slide (Brody's left one) fallen on its side, half in the light: all that's
  left of him ("One step past the light. Brody is gone."). Nobody in frame; nothing of the monster anywhere (nothing of
  it is on screen after 0:30.4).

  Camera only (Part I's camera-only rule): the video's own S15 camera position (-3.5, 2.2, 12.5), the lens narrowed from
  74 to 60 degrees and the aim nudged up and left, from (-1.16, -0.73, 7.82) to (-0.2, 1.7, 6.2), so the slide is
  bigger (282 px across instead of 228) and sits lower (its centre at y 1166 instead of 538), with the shut glass door
  and the lit storefront above it for the hook and the badge, and the black street below. The aim is raised, not the
  frame shifted: a lens shift (Part 3's trick) would bring the unbuilt black above the storefront into frame (a hard
  edge the video never shows); at 60 degrees with this aim every pixel is the built set. No lights added, nothing in
  the scene changed. The render goes through the thumbnail-only wrapper tools/storyboard/scenes/thumb/part4.js, which
  imports S15.js unchanged and passes these params straight through (it adds only an optional lens shift, unused
  here; with the video's own params it gives S15-end.png bit for bit, md5 46b7201aae544fb3b8d10b2f161aff21). Exact
  command (about 3 s; re-running it gives a bit-identical PNG, md5 44227b955d767ff6dc8bf0dee40e2511):

    cd <repo>/tools/storyboard && node render.js <DIR> \\
      'scenes/thumb/part4.js:1080x1920@{"shot":"S15","tag":"end","fov":60,"look":[-0.2,1.7,6.2],"report":true}'
    -> <DIR>/part4-end.png, copied here as source-s15-freeze-plate.png

  Rendered from scenes/ep04/S15.js git blob 6be778d7, lib/ep04-set.js 38e42fb4, lib/ep04-shots-laund.js 00619859 and
  lib/ep04-anim-g5.js 8778d1ec. If any of these changes the freeze frame, re-run the command, copy the plate and run
  this script again so the cover stays the video's picture.

  The scene's report for that view: the slide's screen box (480, 1033)-(762, 1299), its projected centre (625, 1149);
  the light's edge (z 5.4) runs from (-1198, 1539) to (1327, 1182), measured on the plate as y = 1380 - 0.155 x (the
  black begins there); the storefront's base (where the concrete starts) measures y = 1145 - 0.075 x. The slide's
  green pixels (64220 of them) fit inside a circle of radius 157 px centred on (623, 1163).

WHY THIS ONE (Part I: 4 concepts from real moments, scored 1-5 on five criteria; candidates-sheet.jpg)
  GONE (B17-B18, the settled freeze: this one), OUT (B16: Brody out through the glass door into the black, his green
  slide leading, the last frame before the cut to black), FINGERS (B01: Part 4's frame 1, its lit fingers over
  Brody's head in the beam), NO SHADOW (B09: Brody in the white laundromat with no shadow, "Where's my shadow?").
  Scores in CONCEPTS below.
  At 120x213 GONE reads best: one saturated green shape inside a red ring, on a white line with only black under it,
  under DON'T STEP OUTSIDE. Nothing else in the frame competes, and the frame is dark like the covers of Parts 1-3. It is
  the picture the video freezes on, rings what the video's own freeze circles, and asks the end card's question
  ("Before it keeps Brody."). Next to the Part 1-3 covers on a profile grid (each one Brody with a brass eye in a red
  ring) it is the first cover without Brody: only his slide is in the ring. FINGERS is the scariest picture, but at
  feed size it is Part 3's cover again (the same doorway, camera and freeze pose). It also carries frame 1's known
  ~11 px gap between its fingers and Brody's beanie. OUT tells the story in motion, but the white laundromat walls are
  the biggest, brightest thing in it, and the only dark room for the hook is the unbuilt black above the wall (a lens
  shift), which the video never shows. NO SHADOW is a smiling boy in a white room: the missing shadow does not read at
  120 px and nothing is in danger.
  GONE's weak point, scored down for it: the [TELL] is not the brightest thing. The slide's lit green measures about
  0.39 luma on the plate, and the lit concrete it lies on is about 0.78. Pulling the concrete below the slide would turn
  "the light" grey and lose the story (the edge of the light), so it is not pulled down to the
  slide's level. The concrete is taken down about 1.4 stops instead (still brighter: median luma 129/255 against the
  slide's lit face at 86 on the cover). The slide leads by colour and contrast: it is by far the most saturated thing in
  the picture (chroma 99 against 17 for anything else, measured by checks()), inside the red ring, with black right
  under it.
  Concept plates (fresh local renders through the same wrapper, saved as concepts/*.jpg, quality 95, 4:4:4):
    OUT      'scenes/thumb/part4.js:1080x1920@{"shot":"S08","tag":"b16-end","thumbShift":-0.17}'
    FINGERS  'scenes/thumb/part4.js:1080x1920@{"shot":"S01","tag":"","thumbShift":-0.28}'   (Part 3's cover framing)
    NO SHADOW 'scenes/thumb/part4.js:1080x1920@{"shot":"S09","tag":"","fov":70,"look":[4.15,3.5,-7.73]}'

WHAT THIS SCRIPT DOES
  Grades the plate with VIDEO_RULES Part I's grade:
    1. highlight roll-off, soft knee 0.48 luma, slope 0.45 (not on the slide);
    2. the brightest large surfaces down: the storefront (the lit interior through the door glass, up to 0.95 luma, and
       the window) by a further stop (x0.5) above its base line, the lit concrete by x0.82. With steps 1 and 3-5 that is
       1.38 stops down for the concrete and 3.17 for the storefront (linear light, medians, measured by checks()). The
       concrete stays the bright white edge of the light, and the storefront drops back behind the hook;
    3. gamma 1.08, a 1.10 S-curve about the plate's mid-tone (luma 0.18, as Parts 2 and 3), shadows 10% colder;
    4. a vignette on the action (centred on the slide), up to 70%;
    5. a dark top behind the text (fading out by y 720), the bottom darker by up to 55% from y 1520 (it is already the
       black street);
    6. the key prop is the slide itself, which is also the [TELL], so step 8 keeps it exactly as rendered (no 28% lift
       and no hue shift on its green, the signature colour of Brody's mismatched slides). Steps 1-5 darken everything
       around it, so the slide gains on its surroundings without being touched;
    7. a dim 25% red bleed in the outer dark (the video's freeze flashes red);
    8. the slide blended back exactly as rendered, through a mask of its own green pixels feathered 1.5 px outward
       (it is not a face, so Part I's no-masks rule for face decals doesn't apply);
    9. grain, sigma 4/255.
  No face is in the picture (nobody is in frame), so the face rule has nothing to keep.
  Then the overlay in the video's caption style: the hook DON'T STEP (red #FF2E2E) / OUTSIDE (white), Inter Black ALL
  CAPS, line 2 fitted to 860 px and line 1 fitted too (it may be at most 1.18x line 2; here the width limits it),
  stroke size/15, tracking -0.02 em, an 18 px line gap, a soft shadow and Part I's 42% dark band (34 px feather),
  because the lit storefront is behind the text; the yellow #FFE600 PART 4 badge under the hook (126 px black text,
  padding 30x18, radius 17, 8 px black border, rotated 3 degrees, drop shadow), at the left of the safe zone (there is
  no head in the frame to keep it off); and the red ring (7 px stroke, 4 px dark outline) around the slide.
  The ring's one change from Part I, and why: Part I's radius 54 was sized for a brass eye about 44 px across. Here the
  [TELL] is the slide, 282 px across, and a ring has to go round it, so the ring keeps Part I's stroke and outline at
  radius 172. That is the size of the video's own red circle round the slide at the freeze (about 176 px outer radius,
  edit/overlays.json 'freeze loop').
  The hook: the rule-break in the series' "DON'T ..." voice (Part 1 DON'T OPEN IT, Part 2 DON'T ANSWER, Part 3 DON'T
  TURN AROUND), and what the video shows: Brody steps out of the laundromat, one step past the light, and is gone
  ("One step past the light. Brody is gone.").

    <repo>/tools/animatic/.venv/bin/python make_thumbnail.py [--out DIR] [--concepts]
    -> part4-thumbnail.png, part4-thumbnail.jpg (< 2 MB, 4:4:4), part4-thumbnail-previews.png
       (--concepts also rebuilds candidates-sheet.jpg from concepts/*.jpg and the plate)
"""
import argparse
import io
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, JpegImagePlugin

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'source-s15-freeze-plate.png')
SRC_MD5 = '44227b955d767ff6dc8bf0dee40e2511'
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
FONT_LABEL = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
W, H = 1080, 1920
YELLOW, RED, WHITE, BLACK = (255, 230, 0), (255, 46, 46), (255, 255, 255), (0, 0, 0)
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)

# points in the plate (S15's report for the thumbnail camera, plus measured positions)
SLIDE_BOX = (480, 1033, 762, 1299)   # the scene's screen box of the slide
TELL = (623, 1163)                   # centre of the slide's smallest enclosing circle (measured: radius 157 px)
TELL_ENCLOSE_R = 157
EDGE = (1380.0, -0.155)              # the light's edge (black below): y = 1380 - 0.155 x (measured on the plate)
STORE_BASE = (1145.0, -0.075)        # the storefront's base (lit concrete below it): y = 1145 - 0.075 x
ACTION = TELL                        # vignette centre: the slide

SAFE = (60, 240, 1020, 1500)
HOOK1, HOOK2 = 'DON’T STEP', 'OUTSIDE'   # curly apostrophe
BADGE = 'PART 4'


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def ell(xx, yy, c, rx, ry):
    """soft elliptical window: 1 at the centre, gaussian falloff (rx, ry = 1-sigma radii)"""
    return np.exp(-0.5 * (((xx - c[0]) / rx) ** 2 + ((yy - c[1]) / ry) ** 2))


def line_y(xx, ln):
    return ln[0] + ln[1] * xx


def blur(m, r):
    """gaussian blur of a 0-1 float field (8-bit precision is enough for a feathered mask)"""
    im = Image.fromarray(np.clip(m * 255 + 0.5, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im).astype(np.float32) / 255.0


def slide_mask(raw):
    """the slide's own pixels: green (G above both R and B by > 0.015) inside its screen box, feathered 1.5 px outward
    (no dilation: a wider mask would put a thin rim of ungraded concrete round it). Returns (soft mask, core): core =
    the green pixels themselves, where the mask is exactly 1"""
    g = raw[..., 1] - np.maximum(raw[..., 0], raw[..., 2])
    m = np.zeros(g.shape, bool)
    x0, y0, x1, y1 = SLIDE_BOX
    m[y0 - 12:y1 + 12, x0 - 12:x1 + 12] = g[y0 - 12:y1 + 12, x0 - 12:x1 + 12] > 0.015
    core = m.copy()
    soft = np.where(core, 1.0, blur(core.astype(np.float32), 1.5))   # a 1.5 px feather outside its own pixels
    return soft.astype(np.float32), core


PIVOT = 0.18   # the S-curve's pivot: the dark plate's mid-tone (as Parts 2 and 3)


def base_grade(raw, tell, action, vig=(760, 1000), keep=None, keep_r=26, extra_pre=None, extra=None, pivot=PIVOT,
               fields_out=None):
    """Part I's grade, steps 1, 3, 4, 5 and 7 (scene-specific steps go in extra_pre, after step 1, and extra, after
    step 5); step 8 (the [TELL] exactly as rendered) and the grain (step 9) are applied by the caller. keep: a 0-1
    field where step 1 is skipped (default: a disc of keep_r round the tell)"""
    a = raw.copy()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    if keep is None:
        rr = np.sqrt((xx - tell[0]) ** 2 + (yy - tell[1]) ** 2)
        keep = 1 - smoothstep(keep_r - 4, keep_r + 10, rr)
    # 1. highlight roll-off: soft knee at 0.48 luma, slope 0.45 above it (not on the [TELL])
    lum = a @ LUMA
    comp = np.where(lum > 0.48, 0.48 + (lum - 0.48) * 0.45, lum)
    a *= ((comp / np.maximum(lum, 1e-4)) * (1 - keep) + keep)[..., None]
    if extra_pre:
        a = extra_pre(a, xx, yy)
    # 3. gamma 1.08, a 1.10 S-curve (contrast 1.10 about the plate's mid-tone), shadows 10% colder
    a = np.clip(a, 0, 1)
    a = np.clip((a ** 1.08 - pivot) * 1.10 + pivot, 0, 1)
    lum = a @ LUMA
    sh = (1 - smoothstep(0.0, 0.35, lum))[..., None]
    a = a * (1 - 0.10 * sh) + sh * 0.10 * np.array([0.02, 0.05, 0.12], np.float32)
    # 4. vignette centred on the action, up to 70%
    d = np.sqrt(((xx - action[0]) / vig[0]) ** 2 + ((yy - action[1]) / vig[1]) ** 2)
    a *= (1 - 0.70 * smoothstep(0.55, 1.30, d))[..., None]
    # 5. dark top behind the text (fading out by y 720), darker bottom (up to 55% from y 1520)
    top = 1 - 0.72 * (1 - smoothstep(170, 720, yy))
    bot = 1 - 0.55 * smoothstep(1520, 1900, yy)
    a *= (top * bot)[..., None]
    if fields_out is not None:
        fields_out.append((1 - 0.70 * smoothstep(0.55, 1.30, d)) * top * bot)
    if extra:
        a = extra(a, xx, yy)
    # 7. a dim 25% red bleed in the outer dark (the video's freeze flashes red): dread, not a filter
    e = smoothstep(0.75, 1.35, d)[..., None]
    a = a * (1 - 0.25 * e) + e * 0.12 * np.array([0.55, 0.0, 0.02], np.float32)
    return np.clip(a, 0, 1)


STORE_GAIN = 0.50      # step 2: the storefront about one stop down
CONCRETE_GAIN = 0.82   # step 2: the lit concrete (with the roll-off, about 0.6 stop down in all)


def gone_step2(a, xx, yy):
    """step 2 for the winner: the storefront (the lit interior through the door glass and the window) a stop down
    above its base line, the lit concrete strip x0.82, both as smooth fields (40 px ramps), never on the slide (the
    caller blends the slide back exactly as rendered)"""
    base = line_y(xx, STORE_BASE)
    store = 1 - smoothstep(base - 50, base - 10, yy)          # 1 on the storefront, 0 from 10 px above its base
    edge = line_y(xx, EDGE)
    concrete = smoothstep(base - 10, base + 10, yy) * (1 - smoothstep(edge - 4, edge + 12, yy))
    g = 1 - (1 - STORE_GAIN) * store - (1 - CONCRETE_GAIN) * concrete
    return a * g[..., None]


def finish(a, raw, keep_mask, seed=7):
    """step 8: the [TELL] blended back exactly as rendered through keep_mask; step 9: grain at sigma 4/255"""
    m = keep_mask[..., None]
    a = a * (1 - m) + raw * m
    pre = a.copy()
    rng = np.random.default_rng(seed)
    out = a * 255 + rng.normal(0, 4.0, (H, W, 1)).astype(np.float32)
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)), pre


def grade(img):
    raw = np.asarray(img.convert('RGB')).astype(np.float32) / 255.0
    soft, _core = slide_mask(raw)
    a = base_grade(raw, TELL, ACTION, keep=soft, extra_pre=gone_step2)
    return finish(a, raw, soft)


# ---------------------------------------------------------------- text, badge, ring (the video's caption style)
WORD_GAP = 0.07      # extra word space (em)
TEXT_W = 860         # hook advance width (inside the x 60-1020 safe column)
TEXT_TOP = 264       # top of the first line's ink (TikTok's 3:4 grid crop starts at y 240)
LINE_GAP = 18
RING_R, RING_W, RING_O = 54, 7, 4      # Part I's ring (the concepts with a small [TELL])
RING_R_SLIDE = 172                     # the winner: round the whole slide (the video's freeze circle, ~176 outer)
BADGE_SIZE, BADGE_PAD, BADGE_GAP, BADGE_ROT = 126, (30, 18), 20, 3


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


def darken_band(canvas, box, amount=0.42, feather=34):
    """Part I's 42% dark band (34 px feather) behind a line of text near bright picture"""
    x0, y0, x1, y1 = box
    m = Image.new('L', canvas.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((x0, y0, x1, y1), radius=feather, fill=int(255 * amount))
    m = m.filter(ImageFilter.GaussianBlur(feather))
    canvas.alpha_composite(Image.merge('RGBA', (Image.new('L', canvas.size, 0),) * 3 + (m,)))


def badge_tile(text, size=BADGE_SIZE, pad=BADGE_PAD, rot=BADGE_ROT):
    """the yellow PART badge: black text, padding 30x18, radius 17, an 8 px black border, rotated 3 degrees"""
    f = font(size)
    bb = f.getbbox(text, anchor='ls')
    tw, th = bb[2] - bb[0], -bb[1]
    bw, bh = int(tw + 2 * pad[0]), int(th + 2 * pad[1])
    m = 16
    tile = Image.new('RGBA', (bw + 2 * m, bh + 2 * m), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    d.rounded_rectangle((m - 8, m - 8, m + bw + 8, m + bh + 8), radius=24, fill=BLACK + (255,))
    d.rounded_rectangle((m, m, m + bw, m + bh), radius=17, fill=YELLOW + (255,))
    d.text((m + pad[0] - bb[0], m + pad[1] + th), text, font=f, fill=BLACK + (255,), anchor='ls')
    if rot:
        tile = tile.rotate(rot, resample=Image.BICUBIC, expand=True)
    return tile, m


def place_badge(canvas, tile, m, x, y):
    sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    alpha = tile.split()[3].point(lambda v: int(v * 0.8))
    sh.paste(Image.merge('RGBA', (Image.new('L', tile.size, 0),) * 3 + (alpha,)), (x + 6, y + 10))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    canvas.alpha_composite(tile, (x, y))
    bbx = np.asarray(tile.split()[3]).nonzero()
    return (x + int(bbx[1].min()), y + int(bbx[0].min()), x + int(bbx[1].max()), y + int(bbx[0].max()))


def ring(canvas, c, r=RING_R, width=RING_W, outline=RING_O):
    """the red circle round the [TELL], with a thin dark outline"""
    s = 4  # supersample
    big = Image.new('RGBA', (canvas.width * s, canvas.height * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    cx, cy, R, wd, o = c[0] * s, c[1] * s, r * s, width * s, outline * s
    d.ellipse((cx - R - wd / 2 - o, cy - R - wd / 2 - o, cx + R + wd / 2 + o, cy + R + wd / 2 + o), outline=(0, 0, 0, 210), width=int(wd + 2 * o))
    d.ellipse((cx - R - wd / 2, cy - R - wd / 2, cx + R + wd / 2, cy + R + wd / 2), outline=RED + (255,), width=int(wd))
    canvas.alpha_composite(big.resize(canvas.size, Image.LANCZOS))
    ext = r + width / 2 + outline
    return (int(c[0] - ext), int(c[1] - ext), int(c[0] + ext), int(c[1] + ext))


def overlaps(a, b, margin=0):
    return not (a[2] + margin < b[0] or b[2] + margin < a[0] or a[3] + margin < b[1] or b[3] + margin < a[1])


def ring_hits_box(c, box, r=RING_R):
    """true if the ring's outer circle comes into the box"""
    ext = r + RING_W / 2 + RING_O
    nx, ny = min(max(c[0], box[0]), box[2]), min(max(c[1], box[1]), box[3])
    return (nx - c[0]) ** 2 + (ny - c[1]) ** 2 < ext ** 2


def overlay(canvas, tell, heads, hook=(HOOK1, HOOK2), band_behind=False, badge_x=None, ring_r=RING_R):
    """hook + ring + badge. The badge goes under the hook at the first horizontal spot (badge_x: its left edge; or
    left, centre, right) that clears every head box and the ring"""
    boxes = {}
    cx = W // 2
    h1, h2 = hook
    s2 = fit_size(h2, TEXT_W)
    s1 = min(fit_size(h1, TEXT_W), int(s2 * 1.18))
    st1, st2 = max(10, s1 // 15), max(10, s2 // 15)
    cap1 = -font(s1).getbbox(h1, anchor='ls')[1]
    b1 = TEXT_TOP + cap1 + st1
    cap2 = -font(s2).getbbox(h2, anchor='ls')[1]
    b2 = b1 + st1 + LINE_GAP + cap2 + st2
    if band_behind:
        darken_band(canvas, (90, b1 - cap1 - 10, 990, b2 + 26))
    boxes['ring'] = ring(canvas, tell, r=ring_r)
    boxes['l1'] = draw_line(canvas, h1, s1, RED, cx, b1, st1, tracking=-0.02 * s1)
    boxes['l2'] = draw_line(canvas, h2, s2, WHITE, cx, b2, st2, tracking=-0.02 * s2)
    tile, m = badge_tile(BADGE)
    top = boxes['l2'][3] + BADGE_GAP
    y = top - m
    cands = [badge_x] if badge_x is not None else [SAFE[0], cx - tile.width // 2, SAFE[2] - tile.width]
    chosen = None
    for x in cands:
        bb = (x, y, x + tile.width, y + tile.height)
        if not any(overlaps(bb, hb, 6) for hb in heads) and not ring_hits_box(tell, bb, ring_r):
            chosen = x
            break
    if chosen is None:   # nothing clears: fall back to the first spot and let the check report it
        chosen = cands[0]
    boxes['badge'] = place_badge(canvas, tile, m, chosen, y)
    return boxes, (s1, s2)


def compose():
    graded, pre = grade(Image.open(SRC))
    canvas = graded.convert('RGBA')
    boxes, sizes = overlay(canvas, TELL, [], band_behind=True, badge_x=SAFE[0], ring_r=RING_R_SLIDE)
    return canvas.convert('RGB'), boxes, sizes, pre


# ---------------------------------------------------------------- concepts (Part I: 4 concepts, scored 1-5 x 5)
CRITERIA = ['reads at 120x213', 'one focal point', '[TELL]/danger hottest', 'hook readable', 'real moment']
CONCEPTS = [
    dict(key='GONE', plate=SRC, moment='B17-B18 freeze (S15 end), 1:16.0', tell=TELL, action=ACTION, heads=[],
         hook=(HOOK1, HOOK2), ring_r=RING_R_SLIDE, scores=[5, 5, 3, 5, 5],
         why='one green slide in a red ring on the edge of the light, black under it: Brody is gone, and it is the '
             'video\'s own freeze. Scored down: the lit concrete, not the slide, is the brightest thing'),
    dict(key='FINGERS', plate=os.path.join(HERE, 'concepts', 'concept-fingers-s01-b01.jpg'),
         moment='B01 (S01 frame 1, Part 3 framing), 0:00.0', tell=(165, 518 + 538), action=(560, 530 + 538),
         heads=[(715, 485 + 538, 990, 710 + 538), (0, 280 + 538, 340, 670 + 538)], hook=('LIFT THE', 'LIGHT'),
         scores=[4, 3, 3, 4, 3],
         why='the scariest picture, but at feed size it is Part 3\'s cover again (same doorway, camera, pose), and '
             'frame 1\'s ~11 px finger gap is right on it'),
    dict(key='OUT', plate=os.path.join(HERE, 'concepts', 'concept-out-s08-b16.jpg'),
         moment='B16 (S08 b16-end, lens shift), 1:11.0', tell=(463, 1113 + 326), action=(520, 1000),
         heads=[(390, 700, 650, 990)], hook=(HOOK1, HOOK2), ring_r=70, scores=[4, 3, 2, 3, 2],
         why='Brody stepping out into the black, but the white walls are the brightest, biggest thing, and the hook '
             'sits on the unbuilt black above the wall, which the video never shows'),
    dict(key='NO SHADOW', plate=os.path.join(HERE, 'concepts', 'concept-shadow-s09-b09.jpg'),
         moment='B09 (S09a, wider lens), 0:34.4', tell=(521, 1372), action=(480, 1100),
         heads=[(371, 642, 585, 868)], hook=('WHERE’S MY', 'SHADOW?'), ring_r=120, scores=[2, 3, 1, 4, 5],
         why='the clue to the whole episode, but at 120 px it is a smiling boy in a white room: the missing shadow '
             'does not read and nothing is in danger'),
]


def concept_image(c):
    if c['key'] == 'GONE':
        img, _ = grade(Image.open(c['plate']))
    else:
        raw = np.asarray(Image.open(c['plate']).convert('RGB')).astype(np.float32) / 255.0
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        rr = np.sqrt((xx - c['tell'][0]) ** 2 + (yy - c['tell'][1]) ** 2)
        a = base_grade(raw, c['tell'], c['action'], keep_r=26)
        img, _ = finish(a, raw, 1 - smoothstep(22, 34, rr))
    canvas = img.convert('RGBA')
    overlay(canvas, c['tell'], c['heads'], hook=c['hook'], band_behind=c['key'] in ('GONE', 'OUT', 'NO SHADOW'),
            badge_x=SAFE[0] if c['key'] == 'GONE' else None, ring_r=c.get('ring_r', RING_R))
    return canvas.convert('RGB')


def candidates_sheet(path):
    cw, chh, gap, top = 480, 853, 24, 70
    f = font(30, FONT_LABEL)
    fs = font(19, FONT_LABEL)
    ranked = sorted(CONCEPTS, key=lambda c: -sum(c['scores']))
    sheet = Image.new('RGB', (gap + len(ranked) * (cw + gap), top + chh + 250), (20, 20, 24))
    d = ImageDraw.Draw(sheet)
    d.text((gap, 18), 'Part 4 thumbnail concepts: local three.js renders + 2D text, not AI. Scored 1-5 on ' + ', '.join(CRITERIA),
           font=fs, fill=(235, 235, 235))
    for i, c in enumerate(ranked):
        img = concept_image(c)
        x = gap + i * (cw + gap)
        sheet.paste(img.resize((cw, chh), Image.LANCZOS), (x, top))
        small = img.resize((120, 213), Image.LANCZOS)
        sheet.paste(small, (x + cw - 120 - 8, top + chh - 213 - 8))
        d.rectangle((x + cw - 129, top + chh - 222, x + cw - 7, top + chh - 7), outline=(235, 235, 235))
        total = sum(c['scores'])
        win = ' (winner)' if i == 0 else ''
        d.text((x, top + chh + 12), f"{c['key']}  {total}/25{win}", font=f, fill=(255, 230, 0) if i == 0 else (240, 240, 240))
        d.text((x, top + chh + 52), c['moment'], font=fs, fill=(200, 200, 200))
        d.text((x, top + chh + 78), '  '.join(f'{s}' for s in c['scores']) + '   (' + ' / '.join(k.split()[0] for k in CRITERIA) + ')',
               font=fs, fill=(200, 200, 200))
        words, line, yy = c['why'].split(), '', top + chh + 108
        for w in words:
            if fs.getlength(line + ' ' + w) > cw:
                d.text((x, yy), line.strip(), font=fs, fill=(170, 170, 170))
                line, yy = '', yy + 26
            line += ' ' + w
        d.text((x, yy), line.strip(), font=fs, fill=(170, 170, 170))
    sheet.save(path, quality=90, subsampling=0)


# ---------------------------------------------------------------- previews and checks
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


def checks(img, boxes, pre, jpg_path):
    import hashlib
    ok = True

    def say(cond, msg):
        nonlocal ok
        ok &= bool(cond)
        print(('PASS ' if cond else 'FAIL ') + msg)

    md5 = hashlib.md5(open(SRC, 'rb').read()).hexdigest()
    say(md5 == SRC_MD5, f'plate is the documented render (md5 {md5})')
    for k, b in boxes.items():
        say(b[0] >= SAFE[0] and b[2] <= SAFE[2] and b[1] >= SAFE[1] and b[3] <= SAFE[3], f'{k} {b} inside the safe zone x 60-1020, y 240-1500')
    sx0, sy0, sx1, sy1 = SLIDE_BOX
    say(SAFE[0] <= sx0 and sx1 <= SAFE[2] and SAFE[1] <= sy0 and sy1 <= SAFE[3], f'focal point: the slide {SLIDE_BOX} inside the safe zone')
    for k in ('l1', 'l2', 'badge'):
        say(not overlaps(boxes[k], SLIDE_BOX, 12), f'{k} clear of the slide')
        say(not ring_hits_box(TELL, boxes[k], RING_R_SLIDE), f'{k} clear of the ring')
    say(all(240 <= b[1] and b[3] <= 1680 for b in boxes.values()), 'all text and the ring inside TikTok\'s 3:4 crop (y 240-1680)')
    say(all(b[3] < 0.8 * H for b in boxes.values()) and sy1 < 0.8 * H, 'nothing important under the Shorts title (bottom 20%)')
    raw = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32) / 255.0
    soft, core = slide_mask(raw)
    # the ring goes round the slide without touching it: the ring's inner edge vs the slide's farthest green pixel
    ys, xs = np.nonzero(core)
    far = float(np.sqrt((xs - TELL[0]) ** 2 + (ys - TELL[1]) ** 2).max())
    inner = RING_R_SLIDE - RING_W / 2 - RING_O
    say(inner - far >= 4, f'the ring clears the slide: its inner edge r {inner:.1f} vs the slide\'s farthest pixel {far:.1f} px')
    # step 8: the slide exactly as rendered (before the grain), on every one of its own pixels
    diff = np.abs(pre[core] - raw[core]).max() * 255
    say(diff < 0.5, f'[TELL] the slide ({int(core.sum())} px) exactly as rendered before grain: max diff {diff:.3f}/255')
    # only black beyond the light's edge (the story: nothing in the dark): below the edge line, outside the ring
    yy, xx = np.mgrid[0:H, 0:W]
    below = (yy > line_y(xx, EDGE) + 14) & ((xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2 > (RING_R_SLIDE + 12) ** 2)
    blk = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
    say(np.percentile(blk[below], 99.5) < 24, f'beyond the light\'s edge is black: 99.5th percentile luma {np.percentile(blk[below], 99.5):.1f}/255 (the red bleed and grain only)')
    # the focal point: the slide is the most saturated thing in the picture (60x60 windows outside text, ring, badge)
    a = pre
    chroma = a.max(-1) - a.min(-1)
    cimg = np.asarray(Image.fromarray((chroma * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(30))).astype(np.float32)
    m = np.ones_like(cimg, bool)
    for k in ('l1', 'l2', 'badge'):
        b = boxes[k]
        m[max(0, b[1] - 40):b[3] + 40, max(0, b[0] - 40):b[2] + 40] = False
    ring_zone = np.abs(np.sqrt((xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2) - RING_R_SLIDE) < 50
    m &= ~ring_zone
    near = (xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2 <= TELL_ENCLOSE_R ** 2
    in_c = float(cimg[near & m].max())
    out_c = float(cimg[~near & m].max())
    oy, ox = np.unravel_index(np.where(~near & m, cimg, -1).argmax(), cimg.shape)
    say(in_c > 1.5 * out_c, f'the slide is the most saturated thing: chroma {in_c:.0f} vs the rest {out_c:.0f} at ({ox}, {oy})')
    # brightness, for the record (Part I step 2's "hottest spot": see WHY THIS ONE)
    lum = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
    lit = core & (raw @ LUMA > 0.2)
    slide_lit = float(np.median(lum[lit]))
    conc = (yy > line_y(xx, STORE_BASE) + 20) & (yy < line_y(xx, EDGE) - 20) & ~near & (xx > 80) & (xx < 1000)
    conc_med = float(np.median(lum[conc]))
    mb = np.ones_like(lum, bool)
    for k in ('l1', 'l2', 'badge', 'ring'):
        b = boxes[k]
        mb[max(0, b[1] - 12):b[3] + 12, max(0, b[0] - 12):b[2] + 12] = False
    by, bx = np.unravel_index(np.where(mb, lum, -1).argmax(), lum.shape)
    # step 2 in stops of linear light (sRGB decoded), plate vs graded (before grain), medians over each surface
    def lin(v):
        return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
    rawl, prel = lin(raw) @ LUMA, lin(np.clip(pre, 0, 1)) @ LUMA
    store = (yy < line_y(xx, STORE_BASE) - 30) & (yy > 760) & (xx > 80) & (xx < 980) & ~near & (raw @ LUMA > 0.6)
    for name, region in (('lit concrete', conc), ('lit storefront (y 760 to its base)', store)):
        stops = float(np.log2(np.median(rawl[region]) / np.median(prel[region])))
        say(stops >= 0.9, f'step 2: the {name} is {stops:.2f} stops down from the plate (linear light, medians)')
    print(f'INFO the lit concrete\'s median luma {conc_med:.0f}/255 vs the slide\'s lit face {slide_lit:.0f}/255 on the cover: the '
          f'concrete stays the brighter (it is the light); the slide leads by colour, the ring and the black under it')
    print(f'INFO brightest point outside text/badge/ring: {float(lum[by, bx]):.0f} at ({bx}, {by}); the slide\'s lit face median {slide_lit:.0f} '
          f'(the slide is not the brightest thing: see WHY THIS ONE)')
    j = Image.open(jpg_path)
    say(JpegImagePlugin.get_sampling(j) == 0, 'JPG chroma 4:4:4')
    say(os.path.getsize(jpg_path) < 2_000_000, f'JPG {os.path.getsize(jpg_path) / 1e6:.2f} MB < 2 MB')
    say(j.size == (W, H), f'JPG {j.size[0]}x{j.size[1]}')
    return ok


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=HERE)
    ap.add_argument('--concepts', action='store_true', help='also rebuild candidates-sheet.jpg')
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    img, boxes, sizes, pre = compose()
    img.save(os.path.join(args.out, 'part4-thumbnail.png'))
    jpg = os.path.join(args.out, 'part4-thumbnail.jpg')
    q, n = save_jpg(img, jpg)
    previews(img, os.path.join(args.out, 'part4-thumbnail-previews.png'))
    print('font sizes', sizes, '| jpg quality', q, f'{n / 1e6:.2f} MB')
    for k, v in boxes.items():
        print(k, v)
    good = checks(img, boxes, pre, jpg)
    if args.concepts:
        candidates_sheet(os.path.join(args.out, 'candidates-sheet.jpg'))
    raise SystemExit(0 if good else 1)
