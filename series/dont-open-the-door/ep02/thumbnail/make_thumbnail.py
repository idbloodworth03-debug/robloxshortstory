#!/usr/bin/env python3
"""Part 2 thumbnail / cover for "Don't Open The Door - Part 2" ("Your Own Voice"): 1080x1920, the TikTok cover and the
YouTube Shorts thumbnail. VIDEO_RULES Part I. Everything here is local: a three.js render plus a 2D grade and text in
PIL. Nothing is AI-generated.

WHAT THE PICTURE IS
  A fresh full-quality LOCAL three.js render of the real S12 scene (tools/storyboard/scenes/ep02/S12.js, unchanged) at
  its END pose: the frame the video freezes on at 1:09.7 (B20), the settled freeze, never the red-flash frame. Milo's
  bedroom door in the dark at 5:59 AM; Brody, from behind (red-orange beanie, yellow shirt), has his right hand with
  the orange wristband closed on the brass knob, a quarter turned; above it, high on the door, the brass peephole that
  was never there, in its ring of cracked paint (the Late Guest's only visible part in this shot: the [TELL]). The red
  ring copies the circle the video draws around that peephole on the freeze.

  Camera only (Part I's camera-only rule): the video's exact camera position (0.2, 3.6, 0.56), so the same perspective;
  the lens narrowed from 74 to 66 degrees; the aim turned about 9 degrees to the left (look at (-6.234, 3.6, -2.795)
  instead of (-5.6, 3.6, -3.8)), so all of Brody is in frame instead of only his beanie edge; and the lens shift changed
  from +0.17 to -0.22 (the door's verticals stay parallel; the frame moves up), so the peephole and the hand sit below
  the hook text. No lights added, nothing in the scene changed: it is S12.js's own still mode with its own cam/look/
  fov/shift params (with no params it gives S12-end.png bit for bit). Exact command (about 3 s; re-running it gives a
  bit-identical PNG, md5 f36dec929b9f3a35eddab7349dc9c84c):

    cd <repo>/tools/storyboard && node render.js <DIR> \\
      'scenes/ep02/S12.js:1080x1920@{"tag":"end","report":true,"fov":66,"shift":-0.22,"look":[-6.234,3.6,-2.795]}'
    -> <DIR>/S12-end.png, copied here as source-s12-freeze-plate.png

  The scene's report for that view gives: peephole (660, 900), knob (783, 1425), Brody's hand (692, 1402), his head
  (350, 1102), shoulder (425, 1217). The brass peephole's measured centre is (652, 893) (its group origin projects to
  (660, 900)); the knob's brass ball is at about (790, 1415).

WHY THIS ONE (Part I: 4 concepts from real moments, scored 1-5 on five criteria; candidates-sheet.jpg)
  KNOB (B20, the settled freeze: this one), DOOR EYE (B01-B02 and B18: the bedroom-door peephole in the dark, S01's end
  frame), WALL EYE (B04: the closet's back-wall peephole in Milo's beam, S04), COUCH (B18: Brody sat up on the couch,
  the new peephole on the bedroom door far left, S11 'b18' with a camera-only reframe). Scores in CONCEPTS below:
  KNOB 23/25, DOOR EYE 22, WALL EYE 19, COUCH 16. At 120x213 WALL EYE is the biggest single shape, but it is a lit
  slab with an eye and an orange coat, nobody in danger, and its plaster, not the eye, is the hottest thing in it.
  KNOB reads as a story at 120x213 (a hand on a knob, an eye in a red ring on the same door: the danger and the
  [TELL] in one picture), is the moment the end card asks the likes for ("Before Brody opens my door"), and pairs with
  Part 1's cover (Brody's hand on a knob) as the same series.
  Concept plates (fresh local renders, saved as concepts/*.jpg; the KNOB concept is the plate above):
    S04 'scenes/ep02/S04.js:1080x1920@{}' (its B04 framing), S01 'scenes/ep02/S01.js:1080x1920@{"tag":"end"}',
    S11 'scenes/ep02/S11.js:1080x1920@{"tag":"b18","cam":[-0.17,8.78,9.1],"look":[-3.0,5.13,-2.5],"fov":60}'.

WHAT THIS SCRIPT DOES
  Grades the plate with VIDEO_RULES Part I's grade:
    1. highlight roll-off, soft knee 0.48 luma, slope 0.45;
    2. the brightest large surfaces about a stop down (the pale top of Brody's forearm, the cold pool on the door
       under his hand), so the peephole is the hottest spot (checked below);
    3. gamma 1.08, a 1.10 S-curve, shadows 10% colder. One change from Part 1's numbers, and why: the S-curve's pivot
       is the plate's mid-tone, luma 0.18, not 0.5. This is the 'dark' ambient (no light source in frame; the door's
       mid-tone is about 0.12), and a 1.10 contrast about 0.5 would push that mid-tone down to about 0.06, black at
       feed size; about 0.18 it keeps the door readable at the same contrast;
    4. a vignette on the action (between the peephole and the hand), up to 70%;
    5. a dark top behind the text (fading out by y 720), the bottom darker by up to 55% from y 1520;
    6. the hand at the knob lifted about 28%, the orange wristband through a hue gate; and smooth gains on Brody's
       beanie (+45%) and shirt (+40%), the darkest shapes in the plate, so he reads as Brody at feed size;
    7. a dim 25% red bleed in the outer dark;
    8. the peephole's brass and lens blended back exactly as rendered (r 30 px), with a tight warm bloom only outside
       it (about 20 px) so the eye pops at 120 px;
    9. grain, sigma 4/255.
  It also recedes the fridge behind Brody (a pale block at feed size; in the video's freeze it is black at the frame's
  top-left edge). No face is in frame (Brody is seen from behind), so there are no decals to check. Then it adds the
  overlay in the video's caption style: the hook DON'T (red #FF2E2E) / ANSWER (white), Inter Black ALL CAPS, fitted to
  860 px with line 1 at 1.18x line 2, stroke size/15, tracking -0.02 em, an 18 px line gap and a soft shadow (no dark
  band: the picture behind the text is already dark); the yellow #FFE600 PART 2 badge under the hook (126 px black
  text, padding 30x18, radius 17, 8 px black border, rotated 3 degrees, drop shadow), on the left, clear of Brody's
  beanie and of the ring; and the red ring (radius 54, 7 px stroke, 4 px dark outline) around the peephole, as the
  video draws it on the freeze. The hook is rule 4's own words, on screen in the video (B10's rule strip "4. IF YOU
  HEAR YOUR OWN VOICE, DON'T ANSWER." and the "RULE 4: BROKEN" stamp in B17): the rule Brody breaks ("Couch, bro.")
  that brings it to this door.

    <repo>/tools/animatic/.venv/bin/python make_thumbnail.py [--out DIR] [--concepts]
    -> part2-thumbnail.png, part2-thumbnail.jpg (< 2 MB, 4:4:4), part2-thumbnail-previews.png
       (--concepts also rebuilds candidates-sheet.jpg from concepts/*.jpg and the plate)
"""
import argparse
import io
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, JpegImagePlugin

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'source-s12-freeze-plate.png')
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
FONT_LABEL = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
W, H = 1080, 1920
YELLOW, RED, WHITE, BLACK = (255, 230, 0), (255, 46, 46), (255, 255, 255), (0, 0, 0)
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)

# points in the plate (scene report for this camera, plus measured positions)
TELL = (652, 893)          # the brass peephole's measured centre (its group origin projects to (660, 900))
TELL_CORE = 30             # radius (px) kept exactly as rendered: the brass dome and its lens
HAND = (712, 1392)         # the hand cluster: the pale forearm's end, the orange band, the brass knob
KNOB = (790, 1415)         # the knob's brass ball
HEAD_BOX = (195, 880, 525, 1215)   # Brody's beanie + head (from behind): the badge must never cover it
ACTION = (650, 1150)       # vignette centre: between the peephole and the hand

SAFE = (60, 240, 1020, 1500)
HOOK1, HOOK2 = 'DON’T', 'ANSWER'   # curly apostrophe
BADGE = 'PART 2'


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def ell(xx, yy, c, rx, ry):
    """soft elliptical window: 1 at the centre, gaussian falloff (rx, ry = 1-sigma radii)"""
    return np.exp(-0.5 * (((xx - c[0]) / rx) ** 2 + ((yy - c[1]) / ry) ** 2))


PIVOT = 0.18   # the S-curve's pivot: the dark plate's mid-tone (Part 1's plate pivoted at 0.5; see the docstring)


def base_grade(raw, tell, action, vig=(760, 1000), keep_r=TELL_CORE, extra=None, pivot=PIVOT):
    """Part I's grade, steps 1, 3, 4, 5 and 7 (the scene-specific steps 2 and 6 go in `extra`, called after step 5);
    step 8 (the [TELL] exactly as rendered) and the grain (step 9) are applied by the caller"""
    a = raw.copy()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    rr = np.sqrt((xx - tell[0]) ** 2 + (yy - tell[1]) ** 2)
    keep = 1 - smoothstep(keep_r - 4, keep_r + 10, rr)
    # 1. highlight roll-off: soft knee at 0.48 luma, slope 0.45 above it (not on the [TELL])
    lum = a @ LUMA
    comp = np.where(lum > 0.48, 0.48 + (lum - 0.48) * 0.45, lum)
    a *= ((comp / np.maximum(lum, 1e-4)) * (1 - keep) + keep)[..., None]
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
    if extra:
        a = extra(a, xx, yy)
    # 7. a dim 25% red bleed in the outer dark (the video's freeze flashes red): dread, not a filter
    e = smoothstep(0.75, 1.35, d)[..., None]
    a = a * (1 - 0.25 * e) + e * 0.12 * np.array([0.55, 0.0, 0.02], np.float32)
    return np.clip(a, 0, 1), rr


def knob_extra(a, xx, yy):
    """the winner's scene-specific steps (Part I steps 2 and 6, and the receding fridge)"""
    # 2. the brightest large surfaces, about a stop down so the peephole stays the hottest spot in the frame: the pale
    # top face of Brody's forearm (lum up to 0.64 in the plate, a big pale block at feed size) and the cold pool the
    # faint kick leaves on the door under his hand
    fore = ell(xx, yy, (690, 1235), 80, 48) * (1 - ell(xx, yy, KNOB, 45, 45))
    pool = ell(xx, yy, (680, 1560), 150, 90)
    a *= (1 - 0.42 * fore - 0.45 * pool)[..., None]
    # the fridge behind Brody recedes into the dark (it reads as a floating pale block at feed size; in the video's
    # freeze it is black at the frame's top-left edge): above his beanie, and its strip left of his body
    fr_top = smoothstep(560, 640, yy) * (1 - smoothstep(850, 905, yy)) * (1 - smoothstep(480, 540, xx))
    fr_left = smoothstep(560, 640, yy) * (1 - smoothstep(170, 215, xx))
    fr = np.clip(fr_top + fr_left, 0, 1)
    a *= (1 - 0.72 * fr)[..., None]
    # 6. the hand at the knob, lifted about 28% (the action), and the orange wristband (Brody's identity tell, the
    # bible's bright orange) through a hue gate, so only its orange pixels get brighter and more saturated
    a *= (1 + 0.28 * ell(xx, yy, HAND, 95, 70))[..., None]
    mx, mn = a.max(-1), a.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-4)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    orange = ((r > g) & (g >= b)).astype(np.float32) * smoothstep(0.35, 0.6, sat) * \
        (1 - smoothstep(0.45, 0.52, (g - b) / np.maximum(r - b, 1e-4)))
    bw = orange * ell(xx, yy, (660, 1390), 160, 110)
    lifted = np.stack([r * 1.40 + 0.04, g * 1.22 + 0.01, b * 0.8], -1)
    a = a * (1 - bw[..., None]) + np.clip(lifted, 0, 1) * bw[..., None]
    # Brody himself up a little, so he reads as Brody at feed size and not as dark blocks against the door: his
    # red-orange beanie and his yellow shirt (sleeve and shoulder) were the darkest shapes in the plate (beanie mean
    # luma 0.03, sleeve 0.07). Smooth gains only (no masks), so every edge stays as rendered
    a *= (1 + 0.45 * ell(xx, yy, (355, 950), 150, 55) + 0.40 * ell(xx, yy, (455, 1250), 140, 150)
          * (1 - ell(xx, yy, HAND, 80, 60)))[..., None]
    # a tight warm bloom just outside the peephole's brass (about 20 px), so the eye pops at 120 px; the brass and its
    # lens themselves are put back exactly as rendered in finish()
    raw_l = np.clip((a @ LUMA - 0.45) / 0.4, 0, 1) * (1 - smoothstep(TELL_CORE - 8, TELL_CORE, np.sqrt((xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2)))
    bloom = np.asarray(Image.fromarray((raw_l * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(8))).astype(np.float32) / 255.0
    bloom *= 1 - smoothstep(34, 52, np.sqrt((xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2))
    a = 1 - (1 - a) * (1 - BLOOM * bloom[..., None] * np.array([1.0, 0.75, 0.35], np.float32))
    return a


BLOOM = 0.55


def finish(a, raw, rr, keep_r=TELL_CORE, seed=7):
    """step 8: the [TELL] blended back exactly as rendered; step 9: grain at sigma 4/255"""
    m = (1 - smoothstep(keep_r - 4, keep_r + 8, rr))[..., None]
    a = a * (1 - m) + raw * m
    pre = a.copy()
    rng = np.random.default_rng(seed)
    out = a * 255 + rng.normal(0, 4.0, (H, W, 1)).astype(np.float32)
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)), pre


def grade(img):
    raw = np.asarray(img.convert('RGB')).astype(np.float32) / 255.0
    a, rr = base_grade(raw, TELL, ACTION, extra=knob_extra)
    return finish(a, raw, rr)


# ---------------------------------------------------------------- text, badge, ring (the video's caption style)
WORD_GAP = 0.07      # extra word space (em)
TEXT_W = 860         # hook advance width (inside the x 60-1020 safe column)
TEXT_TOP = 264       # top of the first line's ink (TikTok's 3:4 grid crop starts at y 240)
LINE_GAP = 18
RING_R, RING_W, RING_O = 54, 7, 4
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
    """the red circle the video draws around the peephole on the freeze, with a thin dark outline"""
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


def ring_hits_box(c, box, ext=RING_R + RING_W / 2 + RING_O):
    """true if the ring's outer circle comes into the box"""
    nx, ny = min(max(c[0], box[0]), box[2]), min(max(c[1], box[1]), box[3])
    return (nx - c[0]) ** 2 + (ny - c[1]) ** 2 < ext ** 2


def overlay(canvas, tell, heads, band_behind=True, badge_x=None):
    """hook + ring + badge. The badge goes under the hook at the first horizontal spot (badge_x: its left edge; or
    left, centre, right) that clears every head box and the ring"""
    boxes = {}
    cx = W // 2
    s2 = fit_size(HOOK2, TEXT_W)
    s1 = min(fit_size(HOOK1, TEXT_W), int(s2 * 1.18))
    st1, st2 = max(10, s1 // 15), max(10, s2 // 15)
    cap1 = -font(s1).getbbox(HOOK1, anchor='ls')[1]
    b1 = TEXT_TOP + cap1 + st1
    cap2 = -font(s2).getbbox(HOOK2, anchor='ls')[1]
    b2 = b1 + st1 + LINE_GAP + cap2 + st2
    if band_behind:
        darken_band(canvas, (90, b1 - cap1 - 10, 990, b2 + 26))
    boxes['ring'] = ring(canvas, tell)
    boxes['l1'] = draw_line(canvas, HOOK1, s1, RED, cx, b1, st1, tracking=-0.02 * s1)
    boxes['l2'] = draw_line(canvas, HOOK2, s2, WHITE, cx, b2, st2, tracking=-0.02 * s2)
    tile, m = badge_tile(BADGE)
    top = boxes['l2'][3] + BADGE_GAP
    y = top - m
    cands = [badge_x] if badge_x is not None else [SAFE[0], cx - tile.width // 2, SAFE[2] - tile.width]
    chosen = None
    for x in cands:
        bb = (x, y, x + tile.width, y + tile.height)
        if not any(overlaps(bb, hb, 6) for hb in heads) and not ring_hits_box(tell, bb):
            chosen = x
            break
    if chosen is None:   # nothing clears: fall back to the first spot and let the check report it
        chosen = cands[0]
    boxes['badge'] = place_badge(canvas, tile, m, chosen, y)
    return boxes, (s1, s2)


def compose():
    graded, pre = grade(Image.open(SRC))
    canvas = graded.convert('RGBA')
    boxes, sizes = overlay(canvas, TELL, [HEAD_BOX], band_behind=False, badge_x=SAFE[0])
    return canvas.convert('RGB'), boxes, sizes, pre


# ---------------------------------------------------------------- concepts (Part I: 4 concepts, scored 1-5 x 5)
CRITERIA = ['reads at 120x213', 'one focal point', '[TELL]/danger hottest', 'hook readable', 'real moment']
CONCEPTS = [
    dict(key='KNOB', plate=SRC, moment='B20 freeze (S12 end), 1:09.7', tell=TELL, action=ACTION, heads=[HEAD_BOX],
         scores=[4, 4, 5, 5, 5],
         why='the hand on the knob and the eye above it read as one story; the peephole is the hottest spot'),
    dict(key='WALL EYE', plate=os.path.join(HERE, 'concepts', 'concept-wall-eye-s04-b04.jpg'),
         moment='B04 (S04), 0:09.8, the closet back wall in the beam', tell=(553, 839), action=(553, 900), heads=[],
         scores=[5, 3, 2, 4, 5],
         why='the biggest eye at feed size, but nobody in danger; the lit plaster outshines the brass and the orange '
             'puffer pulls the eye'),
    dict(key='DOOR EYE', plate=os.path.join(HERE, 'concepts', 'concept-door-eye-s01-end.jpg'),
         moment='B01-B02 / B18 (S01 end), 0:04.0', tell=(303, 889), action=(330, 950), heads=[],
         scores=[2, 5, 5, 5, 5],
         why='the hook shot itself; but a dark blue field with a small dim eye: little to see at feed size'),
    dict(key='COUCH', plate=os.path.join(HERE, 'concepts', 'concept-couch-s11-b18.jpg'),
         moment='B18 (S11 b18, reframed), 1:00.4', tell=(142, 758), action=(520, 1000),
         heads=[(770, 940, 1010, 1270), (680, 890, 765, 1005)],
         scores=[2, 2, 2, 5, 5],
         why='Brody sat up, the bedroom door far left: the eye is a speck, two things compete'),
]


def concept_image(c):
    raw = np.asarray(Image.open(c['plate']).convert('RGB')).astype(np.float32) / 255.0
    if c['key'] == 'KNOB':
        img, _ = grade(Image.open(c['plate']))
    else:
        a, rr = base_grade(raw, c['tell'], c['action'], keep_r=26)
        img, _ = finish(a, raw, rr, keep_r=26)
    canvas = img.convert('RGBA')
    overlay(canvas, c['tell'], c['heads'], badge_x=SAFE[0] if c['key'] == 'KNOB' else None)
    return canvas.convert('RGB')


def candidates_sheet(path):
    cw, chh, gap, top = 480, 853, 24, 70
    f = font(30, FONT_LABEL)
    fs = font(19, FONT_LABEL)
    ranked = sorted(CONCEPTS, key=lambda c: -sum(c['scores']))
    sheet = Image.new('RGB', (gap + len(ranked) * (cw + gap), top + chh + 250), (20, 20, 24))
    d = ImageDraw.Draw(sheet)
    d.text((gap, 18), 'Part 2 thumbnail concepts: local three.js renders + 2D text, not AI. Scored 1-5 on ' + ', '.join(CRITERIA),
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
    ok = True

    def say(cond, msg):
        nonlocal ok
        ok &= bool(cond)
        print(('PASS ' if cond else 'FAIL ') + msg)

    for k, b in boxes.items():
        say(b[0] >= SAFE[0] and b[2] <= SAFE[2] and b[1] >= SAFE[1] and b[3] <= SAFE[3], f'{k} {b} inside the safe zone x 60-1020, y 240-1500')
    for k, p in (('peephole', TELL), ('hand', HAND), ('knob', KNOB)):
        say(SAFE[0] <= p[0] <= SAFE[2] and SAFE[1] <= p[1] <= SAFE[3], f'focal point {k} {p} inside the safe zone')
    say(not overlaps(boxes['badge'], HEAD_BOX), f"badge {boxes['badge']} clear of Brody's head {HEAD_BOX}")
    say(not ring_hits_box(TELL, boxes['badge']), 'badge clear of the ring')
    say(all(240 <= b[1] and b[3] <= 1680 for b in boxes.values()), 'all text and the ring inside TikTok\'s 3:4 crop (y 240-1680)')
    say(all(b[3] < 0.8 * H for b in boxes.values()) and HAND[1] < 0.8 * H, 'nothing important under the Shorts title (bottom 20%)')
    raw = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32) / 255.0
    yy, xx = np.mgrid[0:H, 0:W]
    core = (xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2 <= (TELL_CORE - 4) ** 2
    diff = np.abs(pre[core] - raw[core]).max() * 255
    say(diff < 0.5, f'[TELL] core (r {TELL_CORE - 4} px) exactly as rendered before grain: max diff {diff:.3f}/255')
    lum = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
    # the hottest spot in the picture (smoothed so the grain does not count), outside the text, ring and badge
    m = np.ones_like(lum, bool)
    for k in ('l1', 'l2', 'badge', 'ring'):
        b = boxes[k]
        m[max(0, b[1] - 12):b[3] + 12, max(0, b[0] - 12):b[2] + 12] = False
    rr = np.sqrt((xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2)
    # the ring box covers the peephole, so measure the peephole itself separately
    peep = float(lum[rr <= TELL_CORE].max())
    rest = float(lum[m].max())
    ry, rx = np.unravel_index(np.where(m, lum, -1).argmax(), lum.shape)
    say(peep > rest, f'the peephole is the hottest spot: {peep:.0f} vs the rest of the picture {rest:.0f} at ({rx}, {ry})')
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
    img.save(os.path.join(args.out, 'part2-thumbnail.png'))
    jpg = os.path.join(args.out, 'part2-thumbnail.jpg')
    q, n = save_jpg(img, jpg)
    previews(img, os.path.join(args.out, 'part2-thumbnail-previews.png'))
    print('font sizes', sizes, '| jpg quality', q, f'{n / 1e6:.2f} MB')
    for k, v in boxes.items():
        print(k, v)
    good = checks(img, boxes, pre, jpg)
    if args.concepts:
        candidates_sheet(os.path.join(args.out, 'candidates-sheet.jpg'))
    raise SystemExit(0 if good else 1)
