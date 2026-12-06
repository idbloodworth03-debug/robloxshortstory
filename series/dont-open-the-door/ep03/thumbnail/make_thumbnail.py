#!/usr/bin/env python3
"""Part 3 thumbnail / cover for "Don't Open The Door - Part 3" ("It Looks Back"): 1080x1920, the TikTok cover and the
YouTube Shorts thumbnail. VIDEO_RULES Part I. Everything here is local: a three.js render plus a 2D grade and text in
PIL. Nothing is AI-generated.

WHAT THE PICTURE IS
  A fresh full-quality LOCAL three.js render of the real S19 scene (tools/storyboard/scenes/ep03/S19.js, unchanged) at
  its END pose: the frame the video freezes on at 1:21.8 (B19, S19c's last frame, episode frame 2452), the settled
  freeze, never the red-flash frame. 5:59 PM, Brody's open bedroom doorway in Milo's flashlight beam: Brody front-on
  (red-orange beanie, both hands clamped over his mouth, yellow shirt), his head starting its quarter turn toward his
  door; right behind him, stooped out of that doorway and frozen in the beam, the monster: its putty-gray head turned
  to the light with the brass peephole where its face should be (the [TELL]: the brass eye the series rings in every
  cover: the glint in Part 1, the door's peephole in Part 2, its own peephole face in Part 3), its long arm crooked
  over his beanie, three claw fingers hanging just above his head, their shadow huge on the wall behind him.

  Camera only (Part I's camera-only rule): the video's own S19 camera, the same position (-7.5, 6.1, 9.8), the same
  aim (5.0, 3.2, 6.7) and the same 50-degree lens, plus a lens shift of -0.28 (the frame slides 538 px down the same
  picture: the verticals and the perspective are the video's, the dark ceiling above the wall comes into frame for
  the hook and the badge, and the dark floor under Brody's feet goes). The lens is not narrowed: the video's frame is already as
  tight as both figures allow (the brass eye sits 165 px from the left edge and Brody's elbow at the right edge), so a
  narrower lens would cut one of them. The shift is applied by the wrapper scene tools/storyboard/scenes/thumb/
  part3-freeze.js, which imports S19.js unchanged and only calls setViewOffset on its camera. No lights added, nothing
  in the scene changed (with no thumbShift the wrapper gives S19-end.png bit for bit, md5
  ddbe3de2fa80c206c3f25e23dc667d47). Exact command (about 6 s; re-running it gives a bit-identical PNG, md5
  c4637d1cd648ac1c8d56025e426b3681):

    cd <repo>/tools/storyboard && node render.js <DIR> \\
      'scenes/thumb/part3-freeze.js:1080x1920@{"tag":"end","report":true,"thumbShift":-0.28}'
    -> <DIR>/part3-freeze-end.png, copied here as source-s19-freeze-plate.png

  Step 6 item 1 (the creator's decision "tuck his elbow in"): re-rendered from S19.js git blob cd0b66e4, which tucks
  Brody's right arm in against his chest (TUCK_R; Brody only: the monster, its lit fingertip, the light, camera and
  lens are unchanged), with lib/ep03-guest-pose.js 305ca2a4, lib/ep03-set.js 611e825c and lib/ep03-anim-g6.js
  e82426d3. On the step-5 plate (md5 09f38bfc93c0260c5f8e15ea122df77d, S19.js 451417a2) his yellow elbow sank into its
  dark torso; on this one his tucked arm is in front of its blazer's lower edge, 0.326 units clear of it in 3D
  (src/qa_probes, every frame of S19c), and his hands still cover his mouth. If any of these files changes the freeze
  frame (the S19c light, say), re-run the command, copy the plate and run this script again so the cover stays the
  video's picture.

  The scene's report for that view (its y + 538 for the shift) gives: its peephole (165, 1056), its head (146, 1017),
  fingertips (962, 893), (929, 944) and (867, 994), Brody's head (849, 1203), beanie top (854, 1030), face (758, 1209),
  the edge of his shadow a hair under its fingertips at (879, 1014) (about 20 px gap: the video's freeze). The brass
  flange's measured outer radius is about 44 px; his face strip, measured on the plate, is y 1178-1222 (his beanie
  cuff to his hands; since step 6 item 1 the tucked right hand's top edge runs from y 1216 at the face's left edge to
  about 1230 under his mouth, so the strip's lower-left corner holds the top of that hand, kept at the face gain as the
  step-5 plate's orange cuff was there).

WHY THIS ONE (Part I: 4 concepts from real moments, scored 1-5 on five criteria; candidates-sheet.jpg)
  FREEZE (B19, the settled freeze: this one), FACE (B09: its peephole face close in daylight, S10 with the aim raised
  0.55 so the hook has room), LOOK (B10-B11: Brody's eye at its lens, S11 'end' with the aim raised), REVEAL (B07: the
  whole figure frozen in the dawn over Brody's beanie, S08 with the aim raised). Scores in CONCEPTS below.
  At 120x213 FREEZE is the only one that reads as a story: a boy with his hands over his mouth, a claw hand right
  over his head and a brass eye in a red ring on the thing behind him, with DON'T TURN AROUND over it. It is the
  moment the end card asks the likes for ("Before Brody turns to his door."), Milo's own words are the hook, and it
  pairs with Parts 1 and 2 (DON'T OPEN IT, DON'T ANSWER: Brody, a brass eye in a red ring, a yellow badge). FACE
  fills the frame with its peephole face but nobody is in danger and its lit putty head, not the brass, is the hottest
  thing; LOOK hides the peephole behind Brody's face; REVEAL's eye is small and Brody is only a beanie at the edge.
  FREEZE's one weak point, scored down for it: Brody's beam-lit face (kept as rendered x 1.04 by the face rule, its
  brightest point about 251/255) is brighter than the brass eye (about 203); the eye is the hottest spot everywhere
  else (the next brightest is about 189) and the red ring carries it at 120 px.
  Concept plates (fresh local renders, saved as concepts/*.jpg):
    S10 'scenes/ep03/S10.js:1080x1920@{"aim":0.05}', S11 'scenes/ep03/S11.js:1080x1920@{"tag":"end","look":[-6.6,7.0,1.4]}',
    S08 'scenes/ep03/S08.js:1080x1920@{"look":[-7.1,5.0,-1.0]}'.

WHAT THIS SCRIPT DOES
  Grades the plate with VIDEO_RULES Part I's grade:
    1. highlight roll-off, soft knee 0.48 luma, slope 0.45 (on everything but Brody: see below);
    2. the brightest large surfaces about a stop down: Brody's beam-lit forearms across his mouth (lum up to 0.98, the
       biggest pale block at feed size) by 45% (ramping in from y 1212, the tucked right hand's top edge), his yellow shirt by 12% more and his beanie (its cuff ribs catch the
       beam) by 22%, so the brass eye is the hottest spot outside his face. On Brody this is done with smooth gain
       fields only (body_gain, times the same vignette and top/bottom fields as the rest of the picture, blended in by
       a flat-topped smooth window over his body): the roll-off and the curve flattened his beam-lit plastic into
       muddy grey slabs, so his body skips steps 1 and 3 and keeps its rendered shading;
    3. gamma 1.08, a 1.10 S-curve about the plate's mid-tone (luma 0.18, as Part 2: a dark plate; about 0.5 it would
       crush the blue wall to black at feed size), shadows 10% colder;
    4. a vignette on the action (between the eye and the claw over his head), up to 70%;
    5. a dark top behind the text (fading out by y 720), the bottom darker by up to 55% from y 1520;
    6. the key prop lifted about 28%: its three claw fingers over his beanie (the danger; a midtone lift, so their
       pale knuckle highlights don't outshine the eye); the signature colour, Brody's orange (beanie and wristband),
       through a hue gate;
    7. a dim 25% red bleed in the outer dark;
    8. the brass eye and its lens blended back exactly as rendered (r 46 px), with a tight warm bloom only outside it
       (about 22 px) so the eye pops at 120 px;
    9. grain, sigma 4/255.
  Brody's face is kept exactly as rendered: a flat-topped smooth window over the strip between his beanie and his
  hands (y 1178-1222; his eye decals sit in its flat part) takes the face out of steps 1-7 and gives it only a flat
  gain of 1.04 and a little warmth. No pixel masks around the decals (checks() compares them with the plate). Then the
  overlay in the video's caption style: the hook DON'T TURN (red #FF2E2E, 137 px) / AROUND (white, 197 px), Inter
  Black ALL CAPS, line 2 fitted to 860 px and line 1 fitted too (it may be at most 1.18x line 2; here the width
  limits it), stroke size/15, tracking -0.02 em, an 18 px line gap and a soft shadow (no dark band: the ceiling
  behind the text is already dark); the yellow #FFE600 PART 3 badge under the hook (126 px black text, padding 30x18,
  radius 17, 8 px black border, rotated 3 degrees, drop shadow), at the left of the safe zone, clear of both heads,
  the ring and the claw fingertips (its lower right corner touches the top of the monster's raised forearm, which is
  not a head); and the red ring (radius 54, 7 px stroke, 4 px dark outline) around its brass eye. The hook is
  Milo's line on screen in the video (B18, "Brody. Don't turn around.", captioned under the '(OUT LOUD)' tag), the
  thing Brody is about to do at the freeze.

    <repo>/tools/animatic/.venv/bin/python make_thumbnail.py [--out DIR] [--concepts]
    -> part3-thumbnail.png, part3-thumbnail.jpg (< 2 MB, 4:4:4), part3-thumbnail-previews.png
       (--concepts also rebuilds candidates-sheet.jpg from concepts/*.jpg and the plate)
"""
import argparse
import io
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, JpegImagePlugin

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'source-s19-freeze-plate.png')
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
FONT_LABEL = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
W, H = 1080, 1920
YELLOW, RED, WHITE, BLACK = (255, 230, 0), (255, 46, 46), (255, 255, 255), (0, 0, 0)
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)

# points in the plate: S19's report for its camera (unshifted frame) + DY for the lens shift, plus measured positions
DY = 538                   # the lens shift in px: 0.28 x 1920 = 537.6
TELL = (165, 518 + DY)     # its brass peephole (the scene's projected peephole; the flange's measured centre)
TELL_CORE = 46             # radius (px) kept exactly as rendered: the brass flange (outer radius ~44) and its lens
FINGERS = (905, 400 + DY)        # the claw fingertips over his beanie: (962, 355), (929, 406), (867, 456) + DY
SHADOW_EDGE = (879, 476 + DY)     # the top edge of Brody's shadow, 20 px under its fingertips (the video's freeze)
FACE = (846, 1200)         # Brody's face (measured): the strip between his beanie cuff (y 1178) and his hands (y 1222)
FACE_DECALS = {'eye L': (751, 1200), 'eye R': (794, 1204)}   # measured from the plate; used by checks()
FACE_BOX = (737, 1178, 955, 1222)
BRODY_HEAD_BOX = (715, 485 + DY, 990, 710 + DY)      # beanie + face: the badge must never cover it
GUEST_HEAD_BOX = (0, 280 + DY, 340, 670 + DY)        # its head (the cylinder): the badge must never cover it either
ACTION = (560, 530 + DY)   # vignette centre: between the eye and the claw over his head

SAFE = (60, 240, 1020, 1500)
HOOK1, HOOK2 = 'DON’T TURN', 'AROUND'   # curly apostrophe
BADGE = 'PART 3'
FACE_GAIN = 1.04
FACE_WARM = np.array([1.02, 1.0, 0.97], np.float32)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def ell(xx, yy, c, rx, ry):
    """soft elliptical window: 1 at the centre, gaussian falloff (rx, ry = 1-sigma radii)"""
    return np.exp(-0.5 * (((xx - c[0]) / rx) ** 2 + ((yy - c[1]) / ry) ** 2))


def flat_window(xx, yy, c, rx, ry):
    """flat-topped smooth window: exactly 1 inside 0.7 of the (rx, ry) ellipse, smooth falloff to 0 by 1.3"""
    d = np.sqrt(((xx - c[0]) / rx) ** 2 + ((yy - c[1]) / ry) ** 2)
    return 1 - smoothstep(0.7, 1.3, d)


def face_window(xx, yy):
    return flat_window(xx, yy, FACE, 190, 32)   # flat over y 1178-1222 and x 713-979, 0 by +-42 px / +-247 px


PIVOT = 0.18   # the S-curve's pivot: the dark plate's mid-tone (as Part 2; Part 1's plate pivoted at 0.5)


def base_grade(raw, tell, action, vig=(760, 1000), keep_r=TELL_CORE, extra=None, pivot=PIVOT, fields_out=None):
    """Part I's grade, steps 1, 3, 4, 5 and 7 (scene-specific steps go in `extra`, called after step 5); step 8 (the
    [TELL] exactly as rendered) and the grain (step 9) are applied by the caller. fields_out (a list) receives the
    smooth multiplicative field of steps 4 and 5 (vignette x top x bottom)"""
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
    if fields_out is not None:
        fields_out.append((1 - 0.70 * smoothstep(0.55, 1.30, d)) * top * bot)
    if extra:
        a = extra(a, xx, yy)
    # 7. a dim 25% red bleed in the outer dark (the video's freeze flashes red): dread, not a filter
    e = smoothstep(0.75, 1.35, d)[..., None]
    a = a * (1 - 0.25 * e) + e * 0.12 * np.array([0.55, 0.0, 0.02], np.float32)
    return np.clip(a, 0, 1), rr


def freeze_extra(a, xx, yy):
    """the winner's scene-specific steps that act on the graded picture (Part I step 6's key prop, and the bloom)"""
    # 6. the key prop: its three claw fingers over his beanie (the danger), lifted about 28% (a midtone lift, so the
    # pale knuckle highlights don't outshine the eye)
    lum = a @ LUMA
    a *= (1 + 0.28 * ell(xx, yy, FINGERS, 95, 80) * (1 - smoothstep(0.45, 0.75, lum)))[..., None]
    # a tight warm bloom just outside the brass flange (about 22 px), so the eye pops at 120 px; the flange and its
    # lens themselves are put back exactly as rendered in finish()
    rt = np.sqrt((xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2)
    src = np.clip((a @ LUMA - 0.25) / 0.35, 0, 1) * (1 - smoothstep(TELL_CORE - 10, TELL_CORE - 2, rt))
    bloom = np.asarray(Image.fromarray((src * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))).astype(np.float32) / 255.0
    bloom *= 1 - smoothstep(TELL_CORE + 8, TELL_CORE + 30, rt)
    a = 1 - (1 - a) * (1 - BLOOM * bloom[..., None] * np.array([1.0, 0.72, 0.32], np.float32))
    return a


BLOOM = 0.85


def body_window(xx, yy):
    """Brody's beam-lit body (beanie, face, the forearms clamped over his mouth, the shirt): a flat-topped smooth window"""
    return flat_window(xx, yy, (845, 1308), 290, 260)


def body_gain(xx, yy):
    """step 2 on Brody as a smooth gain field (no roll-off, which flattened his lit plastic into grey slabs): exactly
    FACE_GAIN on his face strip (y 1178-1222), the forearms over his mouth (the brightest large surface, lum up to
    0.98) and the shirt about a stop down, the beanie (its cuff ribs catch the beam) about 0.35 stop down"""
    xwin = smoothstep(560, 640, xx)
    arms = 0.45 * smoothstep(1212, 1240, yy) * xwin   # the hands' top edge: y 1216 (left) to 1232 since step 6 item 1 (was 1222)
    shirt = 0.12 * smoothstep(1398, 1478, yy)
    beanie = 0.22 * (1 - smoothstep(1150, 1177, yy))
    return FACE_GAIN * (1 - arms) * (1 - shirt) * (1 - beanie)


def hue_gate(a, xx, yy):
    """6. the signature colour, Brody's orange (the beanie and the orange-rimmed wristband on his left forearm),
    through a hue gate: only its orange pixels get more saturated and a little brighter (the face's beige and the
    decals' black don't pass the gate: too little saturation)"""
    mx, mn = a.max(-1), a.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-4)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    orange = ((r > g) & (g >= b)).astype(np.float32) * smoothstep(0.5, 0.7, sat) * \
        (1 - smoothstep(0.45, 0.6, (g - b) / np.maximum(r - b, 1e-4)))
    where = np.clip(ell(xx, yy, (850, 1098), 150, 70) + ell(xx, yy, (700, 1313), 110, 110), 0, 1)
    bw = orange * where
    lifted = np.stack([r * 1.12 + 0.01, g * 1.0, b * 0.8], -1)
    return a * (1 - bw[..., None]) + np.clip(lifted, 0, 1) * bw[..., None]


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
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    fields = []
    a, rr = base_grade(raw, TELL, ACTION, extra=freeze_extra, fields_out=fields)
    # Brody's body: smooth gains only (step 2 above, times the same vignette and top/bottom fields as the rest),
    # blended in by its smooth window; his face gets exactly FACE_GAIN and the warmth (no roll-off, no curve, no masks)
    bw = body_window(xx, yy)[..., None]
    a = a * (1 - bw) + np.clip(raw * (body_gain(xx, yy) * fields[0])[..., None] * FACE_WARM, 0, 1) * bw
    a = hue_gate(a, xx, yy)
    fw = face_window(xx, yy)[..., None]
    a = a * (1 - fw) + np.clip(raw * FACE_GAIN * FACE_WARM, 0, 1) * fw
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
    """the red circle around the brass eye, with a thin dark outline"""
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


def overlay(canvas, tell, heads, hook=(HOOK1, HOOK2), band_behind=False, badge_x=None):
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
    boxes['ring'] = ring(canvas, tell)
    boxes['l1'] = draw_line(canvas, h1, s1, RED, cx, b1, st1, tracking=-0.02 * s1)
    boxes['l2'] = draw_line(canvas, h2, s2, WHITE, cx, b2, st2, tracking=-0.02 * s2)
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
    boxes, sizes = overlay(canvas, TELL, [BRODY_HEAD_BOX, GUEST_HEAD_BOX], badge_x=SAFE[0])
    return canvas.convert('RGB'), boxes, sizes, pre


# ---------------------------------------------------------------- concepts (Part I: 4 concepts, scored 1-5 x 5)
CRITERIA = ['reads at 120x213', 'one focal point', '[TELL]/danger hottest', 'hook readable', 'real moment']
CONCEPTS = [
    dict(key='FREEZE', plate=SRC, moment='B19 freeze (S19 end), 1:21.8', tell=TELL, action=ACTION,
         heads=[BRODY_HEAD_BOX, GUEST_HEAD_BOX], hook=(HOOK1, HOOK2),
         scores=[4, 4, 3, 4, 5],
         why='Brody, hands over his mouth, a claw right over his head and the brass eye in its ring behind him: one '
             'story at 120 px, under Milo\'s own line. Scored down: his beam-lit face is brighter than the eye'),
    dict(key='FACE', plate=os.path.join(HERE, 'concepts', 'concept-face-s10-b09.jpg'),
         moment='B09 (S10), 0:26.2, its peephole face in daylight', tell=(540, 1206), action=(540, 1100), heads=[(250, 730, 830, 1330)],
         hook=('IT LOOKS', 'BACK'), scores=[4, 4, 2, 4, 5],
         why='its peephole face fills the frame, but nobody is in danger, and the pale lit head, not the brass, is '
             'the hottest thing in it'),
    dict(key='REVEAL', plate=os.path.join(HERE, 'concepts', 'concept-reveal-s08-b07.jpg'),
         moment='B07 (S08, aim raised), 0:20.4, whole in the dawn', tell=(600, 849), action=(620, 1050), heads=[(490, 660, 720, 900)],
         hook=('IT CAN’T', 'MOVE'), scores=[3, 3, 2, 4, 5],
         why='the first whole look at it, but its eye is small, the lit fridge and plaster compete, and Brody is '
             'only an orange edge at the bottom'),
    dict(key='LOOK', plate=os.path.join(HERE, 'concepts', 'concept-look-s11-b11.jpg'),
         moment='B11 (S11 end, aim raised), 0:31.5, at its lens', tell=(451, 1049), action=(560, 1080),
         heads=[(560, 830, 1020, 1320), (0, 790, 450, 1180)], hook=('NEVER', 'LOOK'), scores=[2, 3, 2, 4, 5],
         why='the rule break itself, but the peephole is hidden between his face and its head: two big pale '
             'shapes, no eye'),
]


def concept_image(c):
    raw = np.asarray(Image.open(c['plate']).convert('RGB')).astype(np.float32) / 255.0
    if c['key'] == 'FREEZE':
        img, _ = grade(Image.open(c['plate']))
    else:
        a, rr = base_grade(raw, c['tell'], c['action'], keep_r=26)
        img, _ = finish(a, raw, rr, keep_r=26)
    canvas = img.convert('RGBA')
    overlay(canvas, c['tell'], c['heads'], hook=c['hook'], badge_x=SAFE[0] if c['key'] == 'FREEZE' else None)
    return canvas.convert('RGB')


def candidates_sheet(path):
    cw, chh, gap, top = 480, 853, 24, 70
    f = font(30, FONT_LABEL)
    fs = font(19, FONT_LABEL)
    ranked = sorted(CONCEPTS, key=lambda c: -sum(c['scores']))
    sheet = Image.new('RGB', (gap + len(ranked) * (cw + gap), top + chh + 250), (20, 20, 24))
    d = ImageDraw.Draw(sheet)
    d.text((gap, 18), 'Part 3 thumbnail concepts: local three.js renders + 2D text, not AI. Scored 1-5 on ' + ', '.join(CRITERIA),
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
    for k, p in (('brass eye', TELL), ('claw fingertips', FINGERS), ('shadow edge', SHADOW_EDGE), ('Brody face', FACE)):
        say(SAFE[0] <= p[0] <= SAFE[2] and SAFE[1] <= p[1] <= SAFE[3], f'focal point {k} {p} inside the safe zone')
    say(not overlaps(boxes['badge'], BRODY_HEAD_BOX), f"badge {boxes['badge']} clear of Brody's head {BRODY_HEAD_BOX}")
    say(not overlaps(boxes['badge'], GUEST_HEAD_BOX), f"badge {boxes['badge']} clear of its head {GUEST_HEAD_BOX}")
    say(not ring_hits_box(TELL, boxes['badge']), 'badge clear of the ring')
    for k in ('l1', 'l2', 'badge'):
        say(not overlaps(boxes[k], (FINGERS[0] - 110, FINGERS[1] - 70, FINGERS[0] + 80, FINGERS[1] + 70)),
            f'{k} clear of the claw fingertips')
    say(all(240 <= b[1] and b[3] <= 1680 for b in boxes.values()), 'all text and the ring inside TikTok\'s 3:4 crop (y 240-1680)')
    say(all(b[3] < 0.8 * H for b in boxes.values()) and max(FACE[1], TELL[1], FINGERS[1]) < 0.8 * H,
        'nothing important under the Shorts title (bottom 20%)')
    raw = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32) / 255.0
    yy, xx = np.mgrid[0:H, 0:W]
    core = (xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2 <= (TELL_CORE - 4) ** 2
    diff = np.abs(pre[core] - raw[core]).max() * 255
    say(diff < 0.5, f'[TELL] core (r {TELL_CORE - 4} px) exactly as rendered before grain: max diff {diff:.3f}/255')
    # Brody's face: a flat gain and warmth only (no masks): over the face strip (where the face window is flat),
    # graded/raw per channel is the same everywhere (the gain x warmth), so the decals keep their rendered shape,
    # contrast and sharpness
    fx0, fy0, fx1, fy1 = FACE_BOX
    flat = face_window(xx.astype(np.float32), yy.astype(np.float32))[fy0:fy1, fx0:fx1] > 0.9999
    rp, pp = raw[fy0:fy1, fx0:fx1][flat], pre[fy0:fy1, fx0:fx1][flat]
    want = FACE_GAIN * FACE_WARM
    use = (rp > 0.03) & (rp * want < 0.999)
    dev = np.abs(pp[use] / rp[use] - np.broadcast_to(want, rp.shape)[use]).max()
    say(dev < 0.01, f'Brody face {FACE_BOX}: graded = rendered x {FACE_GAIN} x warmth {[round(float(v), 2) for v in FACE_WARM]} '
        f'everywhere ({flat.mean() * 100:.0f}% of the box in the flat window; max deviation {dev:.4f})')
    for k, (dx, dy) in FACE_DECALS.items():
        rlum = raw[dy - 6:dy + 7, dx - 8:dx + 9] @ LUMA
        glum = pre[dy - 6:dy + 7, dx - 8:dx + 9] @ LUMA
        cc = np.corrcoef(rlum.ravel(), glum.ravel())[0, 1]
        say(cc > 0.999, f'decal {k} {dx, dy}: graded vs rendered correlation {cc:.5f} (same shape and contrast)')
    lum = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
    # the hottest spot in the picture (smoothed so the grain does not count), outside the text, ring and badge, and
    # outside Brody's face (kept exactly as rendered by Part I's face rule; its value is printed for the record)
    m = np.ones_like(lum, bool)
    for k in ('l1', 'l2', 'badge', 'ring'):
        b = boxes[k]
        m[max(0, b[1] - 12):b[3] + 12, max(0, b[0] - 12):b[2] + 12] = False
    fw = face_window(xx.astype(np.float32), yy.astype(np.float32)) > 0.05
    rr = np.sqrt((xx - TELL[0]) ** 2 + (yy - TELL[1]) ** 2)
    peep = float(lum[rr <= TELL_CORE].max())
    rest = float(lum[m & ~fw].max())
    ry, rx = np.unravel_index(np.where(m & ~fw, lum, -1).argmax(), lum.shape)
    face_max = float(lum[fw].max())
    fy, fx = np.unravel_index(np.where(fw, lum, -1).argmax(), lum.shape)
    say(peep > rest, f'the brass eye is the hottest spot outside Brody\'s face: {peep:.0f} vs the rest {rest:.0f} at ({rx}, {ry})')
    print(f'INFO Brody\'s face window (kept as rendered x {FACE_GAIN}): its brightest point {face_max:.0f} at ({fx}, {fy})')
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
    img.save(os.path.join(args.out, 'part3-thumbnail.png'))
    jpg = os.path.join(args.out, 'part3-thumbnail.jpg')
    q, n = save_jpg(img, jpg)
    previews(img, os.path.join(args.out, 'part3-thumbnail-previews.png'))
    print('font sizes', sizes, '| jpg quality', q, f'{n / 1e6:.2f} MB')
    for k, v in boxes.items():
        print(k, v)
    good = checks(img, boxes, pre, jpg)
    if args.concepts:
        candidates_sheet(os.path.join(args.out, 'candidates-sheet.jpg'))
    raise SystemExit(0 if good else 1)
