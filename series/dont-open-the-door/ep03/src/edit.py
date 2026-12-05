#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v2): the picture edit (VIDEO_RULES step 5, Parts C4, C5, F). Adapted from Part 2's.

The 32 frame-exact clips of edit/timeline.json, the edit-made BLACK (f1673-1702, true black) and the FREEZE (S19c's
last frame held, f2087-2234), with every edit-level effect (the two frame shakes of timeline.json shakes[], a light
cold-shadow grade with a shadow lift on the dark opening B01-B06, C4's 25% crush on B16's dead silence, the freeze: red
flash, tint, vignette, a gentle punch-in, the circle and the end card), every edit_only event's picture (the corner
clock and its flips, pulse and spin, the top label, the tally and the 'RULE 3: BROKEN' stamp, the rule 3 strip, Brody's
name tag, the '(OUT LOUD)' tag), the captions (F2-F4) and the two sound captions (F5). Writes the picture master (no
sound; the sound step muxes the mix):

    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py                  # render/picture.mp4 + edit/captions.json + edit/overlays.json
    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py --range 26 33    # preview render/preview/edit-26.00-33.00.mp4 (540x960)
    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py --frames 36.3 --fi 1089,2100 [--out-dir DIR]  # full-res PNGs
    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py --layout-only    # edit/captions.json + edit/overlays.json only
    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py --tracks         # edit/tracks.json from render/track/*.json

Event frames come from edit/timeline.json, word times from audio/word_times.json, the caption plans from beats.json,
the overlay texts from src/data.py, the tracked positions from edit/tracks.json (measured from the scene cameras by
src/track.js). Everything is local: three.js maths, PIL and numpy. Not AI output.
Caption pop frame = the frame that contains its first word's onset, floor(onset * 30); nothing pops before it.
"""
import argparse
import json
import math
import os
import re
import subprocess
import sys
import time
from pathlib import Path

os.environ.setdefault('OMP_NUM_THREADS', '2')
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFilter  # noqa: E402

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[2]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
sys.path.insert(0, str(EP / 'src'))
from make_animatic import (CAP_MAX_W, CAP_SIZE, FONT_HAND, GREEN, POP, PURPLE, RED, WHITE, YELLOW,  # noqa: E402
                           bounce, ease, ease_out, fit_size, font, heart, put, text)
import data as D  # noqa: E402  (the locked script: overlay texts, the rule strip, CTA)

W, H, FPS = 1080, 1920, 30
fr = lambda t: int(math.floor(t * FPS + 0.5 + 1e-7))  # noqa: E731  (event/segment frames: timeline.json's rounding)
onset_frame = lambda t: int(math.floor(t * FPS + 1e-7))  # noqa: E731  (the frame that contains a word's onset)
SAFE = (80, 160, 920, 1420)  # F1: x0, y0, x1, y1
HEX = lambda c: '#%02X%02X%02X' % tuple(c[:3])  # noqa: E731
COLOURS = {'white': WHITE, 'yellow': YELLOW, 'red': RED, 'green': GREEN, 'purple': PURPLE}
INK, MARKER = (40, 42, 70), (205, 25, 25)  # the rule strip: dark-blue marker ink, red marker (Part 1's note colours)
PAPER = (236, 226, 184)

# ----------------------------------------------------------------------------- captions (F2-F4)
DISPLAY_PHRASES = [  # F3 "use digits in the captions" (as the plans in beats.json spell them)
    (('rule', 'three'), ('RULE', '3')), (('one', 'thousand'), ('1K', '')), (('part', 'four'), ('PART', '4')),
]
SPEAKER_STYLE = {  # colour, italic, jitter: narrator white, Brody green (F3); Milo out loud: white, in quote marks
    'NARRATOR': (WHITE, False, False), 'BRODY': (GREEN, False, False), 'MILO': (WHITE, False, False),
}
QUOTE_OPEN, QUOTE_CLOSE = '“', '”'
MIN_CAP = 8
CAP_Y, CAP_Y_LOW = 1210, 1362
# caption centre (x, capitals y) per beat, or per (beat, segment); default (540, 1210) (F2). Judgement, from the tracks
# (edit/tracks.json) and the frames:
CAP_POS = {
    'B07': (540, 396),       # S08a, THE REVEAL: its reaching fingers fill x 540-1050, y 790-1460 (the caption band) down
    #                          to Brody's beanie; y 396 sits on the wall above its head (head top ~430, peephole 657+),
    #                          under the clock and the tally
    'B10': (540, CAP_Y_LOW),  # S11: the rule strip drops under Brody's chin (y 1152-1298), the captions under it
    'B11': (540, CAP_Y_LOW),  # S12: the brass ring reaches y ~1200 (measured, edit/tracks.json S12 ringBox)
    'B12': (540, 1290),      # S13: Brody falls through y 840-1188 at f1085-1086; the stamp rests above (y ~965-1120)
    'B13': (540, 1290),      # S13 / S10b: the same place as B12 (one beat after the other in the same shot)
    'B18': (540, CAP_Y_LOW),  # S20: Milo's face to y 1114 and the flare by it; the '(OUT LOUD)' tag sits above
    'B19': (500, 1344),      # under the end card (F2)
}

# sound captions (F5): (event, word, font size, capitals centre, align). 1.34x the caption size (156 px); the CTA (174 px)
# stays the biggest text. RRRIP.: on the falling blind, above the back of Milo's head (head box from x 0-490, y >= 640),
# x 600 to clear it, y 762 (F5's y 760-940). CREEEAK.: on the black, right side (data.OVERLAYS): right-aligned on the
# safe zone's right edge (at 156 px it is 814 px wide, so it spans x 106-920)
SOUND_CAPS = [('rrrip-caption', 'RRRIP.', 156, (600, 762), 'center'), ('black', 'CREEEAK.', 156, (920, 850), 'right')]
SOUND_HOLD = 0.5
CRUSH, CRUSH_RAMP = 0.25, 6  # C4: B16's scripted dead silence ('Total digital silence after doors ... to the scare
#   peak') crushes the picture 25% toward black: from the first frame wholly inside the mix's measured silence
#   (edit/sound_cues.json 'silences', written by src/sound.py) to the scare peak, which releases it on its cut; it comes in
#   over 6 frames (the beam's slow drift, no hit to motivate a hard step)

# ----------------------------------------------------------------------------- overlays (F6)
LABEL_TEXT = "DON'T OPEN THE DOOR - PART 3"
LABEL_Y = 200
CLOCK_XY = (84, 300)
CLOCK_XY_SEG = {'S01': (670, 370)}  # S01 is Part 2's last shot continued (its S12 composition): the corner spot sits
#   on the side of Brody's head and his beanie (tracked head box -151..309 x 164..510), so the clock opens where Part 2's
#   ended it, on the door's blank right panel, and takes its corner on the cut to S02a (judgement, Part 2 precedent)
TALLY_XY = (920, 284)
TALLY_XY_SEG = {'S04': (668, 284)}  # S04: its brass peephole sits at x 688-726, y 262-340, under the tally's corner
#   spot; the tally's right edge moves to x 668 for the shot (20 px clear; the monster's peephole is its face)
LABEL_TALLY_OFF_SEGS = {'S19a', 'S19b', 'S19c', 'S20'}  # from the scare-peak cut (f1818): S19's fingers fill the top
#   right (x 620-980, y 96-461) under the label and the tally, and its hand is keep-clear where it is the subject; both go
#   off on the cut instead of on the freeze (Part 2 precedent: the label off in S08/S12); S20's 35 frames between S19b and
#   S19c stay off too (no on-off flicker)
STAMP_REST = (500, 1040)  # centre at rest: S13's floor between Brody's head (y <= 911) and the B12 caption (y >= 1238)
STAMP_SCALE, STAMP_HOLD, STAMP_FLY = 0.66, 0.5, 0.27
TAG = (200, 140, 36)  # name tag box w, h, arrow (F6)
TAG_LF = (19, 47)  # S11 local frames [from, to): from name-tag (f887) until Brody's hop pushes off (lf47, f915)
CTA_XY, CTA_CARD, CTA_SIZE = (500, 995), (830, 560), 174
CTA_LINES = D.CTA_ALTERNATES[0][2]  # '1K LIKES = PART 4'
STRIP_TOP = 344  # S10a: the strip's ink top at rest (clear of the clock box 272-328 and the tally)
STRIP_S11 = (1152, 1298)  # S11: the strip's ink top and bottom (under Brody's chin, over his shirt; captions under it)
FREEZE_PUNCH = {'zoom': 1.06, 'fix': (920, 1920), 'frames': 8}  # C5: a gentle punch-in, eased out over 8 frames, about
#   the frame's bottom-right corner: Brody's head (bottom y 776) lifts above the card top (715 -> head bottom 707) and the
#   fingers and the shadow edge stay in frame and in the safe zone's width. C5's 120% is not possible here: it would push
#   the fingertips (x 962) or its peephole (x 165) out of frame, or the circle outside the safe zone
FREEZE_CIRCLE_R = 46


def overlay_texts():
    """Every overlay text the edit draws, as data.py spells it (asserted against data.OVERLAYS / RULES_OVERLAY)."""
    t = {
        'label': LABEL_TEXT, 'tally2': 'RULES BROKEN: 2', 'tally3': 'RULES BROKEN: 3', 'stamp': 'RULE 3: BROKEN',
        'tag': 'BRODY - SURVIVAL SKILLS: STILL 0', 'outloud': '(OUT LOUD)',
        'clock': ['5:59 AM', '6:00 AM', '6:02 AM', '5:57 PM', '5:58 PM', '5:59 PM'], 'endcard': CTA_LINES,
        'rule3': D.RULES_OVERLAY[0], 'sound': ['RRRIP.', 'CREEEAK.'],
    }
    blob = ' '.join(D.OVERLAYS) + ' ' + ' '.join(D.RULES_OVERLAY) + ' ' + ' '.join(r[2] for r in D.CTA_ALTERNATES)
    for k, v in t.items():
        for s in (v if isinstance(v, list) else [v]):
            assert s in blob, f'overlay text {s!r} is not spelled as in data.py'
    return t


TEXTS = overlay_texts()


def clock_text(m):
    """Minutes since midnight -> '6:02 AM' / '12:00 PM' (12-hour, as data.py spells the clock)."""
    m = int(m) % 1440
    h, mm = divmod(m, 60)
    return f"{(h % 12) or 12}:{mm:02d} {'AM' if h < 12 else 'PM'}"


# ----------------------------------------------------------------------------- small helpers
def display_words(narration):
    """The caption form of each spoken word (digits per DISPLAY_PHRASES; '' for a word folded into the one before)."""
    words = narration.split()
    bare = [re.sub(r"[^a-z']", '', w.lower()) for w in words]
    out = [w.upper() for w in words]
    for i in range(len(words)):
        for ph, rep in DISPLAY_PHRASES:
            if tuple(bare[i:i + len(ph)]) == ph:
                for k, r in enumerate(rep):
                    out[i + k] = r
    return out


def key(s):
    return ' '.join(re.sub(r"[^A-Z0-9 ]", '', s.upper()).split())


def parse_plan(b):
    """beats.json 'captions' -> (chunks [text], base colour or None, {KEY WORD(S): colour}, extras). Part 3's plans:
    'CHUNK / CHUNK (green)', "(white, red on 'voice')", "Below the strip: ...", '(OUT LOUD) tag, then "A / B." (white
    in quote marks, red on 'around')'."""
    s = (b.get('captions') or '').strip()
    extras = {}
    mt = re.match(r"^\(([A-Z ]+)\) tag, then\s*", s)
    if mt:
        extras['tag'] = f'({mt.group(1)})'
        s = s[mt.end():]
    s = re.sub(r'^Below the strip:\s*', '', s)
    m = re.match(r"^(.*?)\s*\(([^()]*)\)\s*(.*)$", s)
    if not m:
        raise SystemExit(f"{b['id']}: caption plan without a colour note: {s!r}")
    body = m.group(1).strip()
    if body.startswith('"') and body.endswith('"'):
        body = body[1:-1]
    chunks = [c.strip() for c in body.split(' / ')]
    note, tail = m.group(2), m.group(3)
    if tail:
        extras['tail'] = tail
    base, words = None, {}
    for item in re.split(r'[;,]\s*', note):
        item = item.strip()
        mw = re.fullmatch(r"(yellow|red|green|purple|white) on (.+)", item)
        if mw:
            for w in re.findall(r"'(.+?)'(?=$|\s|,|;)", mw.group(2)):
                words[key(w)] = COLOURS[mw.group(1)]
        elif item in COLOURS:
            base = COLOURS[item]
        elif item == 'white in quote marks':
            base, extras['quotes'] = WHITE, True
        else:
            raise SystemExit(f"{b['id']}: unknown caption note {item!r}")
    return chunks, base, words, extras


def chunk_word_spans(beat, words, chunks):
    """Which words of the line each chunk shows [(i0, i1)]; the chunks must spell the line exactly, in order (F3)."""
    spans, i = [], 0
    for c in chunks:
        for j in range(i + 1, len(words) + 1):
            if key(' '.join(words[i:j])) == key(c):
                while j < len(words) and words[j] == '':
                    j += 1
                spans.append((i, j)); i = j
                break
        else:
            raise SystemExit(f"{beat}: caption chunk {c!r} does not match the words {words[i:]!r}")
    if i != len(words):
        raise SystemExit(f"{beat}: the caption chunks leave out {' '.join(words[i:])!r}")
    return spans


class Decoder:
    """One ffmpeg decoder for one clip, read frame by frame (rgb24, frame-exact)."""

    def __init__(self, path, skip=0):
        if not Path(path).exists():
            raise SystemExit(f'missing clip {path}')
        # accurate YUV -> RGB rounding: swscale's default conversion reads dark pixels ~1/255 low
        self.p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '1', '-i', str(path), '-sws_flags',
                                   'accurate_rnd+full_chroma_int', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-'],
                                  stdout=subprocess.PIPE)
        self.n = 0
        for _ in range(skip):
            self.read()

    def read(self):
        buf = self.p.stdout.read(W * H * 3)
        if len(buf) != W * H * 3:
            raise SystemExit(f'clip ended early at frame {self.n}')
        self.n += 1
        return Image.frombytes('RGB', (W, H), buf)

    def close(self):
        self.p.kill(); self.p.wait()


def read_frames(path, frames):
    d, out = Decoder(path), {}
    for i in range(max(frames) + 1):
        im = d.read()
        if i in frames:
            out[i] = im
    d.close()
    return out


def loop_points(cx, cy, rx, ry, p, start=0.95 * math.pi, square=0.85, n=140):
    """A hand-drawn marker loop: one slightly wobbly loop with a little overshoot, drawn on up to fraction p."""
    if p <= 0:
        return []
    a = np.linspace(0, 2 * np.pi * 1.08 * p, max(2, int(n * p))) + start
    wob = 1 + 0.025 * np.sin(a * 3.0) + 0.04 * (a - a[0]) / (2 * np.pi)
    sq = lambda v: np.sign(v) * np.abs(v) ** square  # noqa: E731
    return [(cx + rx * w * sq(math.cos(t)), cy + ry * w * sq(math.sin(t))) for t, w in zip(a, wob)]


def draw_marker(ov, strokes, colour=MARKER, width=8, alpha=1.0):
    """Red marker strokes (polylines) onto RGBA `ov`, anti-aliased (drawn at 3x on a local canvas, then scaled down),
    with a soft 43% shadow. Returns the ink box or None."""
    strokes = [s for s in strokes if len(s) >= 2]
    pts = [p for s in strokes for p in s]
    if not pts or alpha <= 0:
        return None
    pad = width * 2 + 44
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


def ink_box(im, x, y, thr=60):
    bb = im.getchannel('A').point(lambda v: 255 if v > thr else 0).getbbox()
    return (x + bb[0], y + bb[1], x + bb[2], y + bb[3]) if bb else None


def with_alpha(im, a):
    return im if a >= 1 else Image.fromarray((np.asarray(im) * np.array([1, 1, 1, a])).astype(np.uint8))


# ----------------------------------------------------------------------------- the rule strip (B09-B10)
class RuleStrip:
    """data.RULES_OVERLAY_INTRO: the one rule of H.'s note handwritten on a torn strip of yellowed lined paper (Part 2's
    strips: Inter SemiBold Italic, dark-blue marker ink, pale-blue ruled lines, the red margin, torn edges)."""
    PAD = 44  # canvas margin round the paper (room for the tilt and the shadow)

    def __init__(self, rule_text, lines, width, tilt, seed):
        assert ' '.join(lines) == rule_text, (lines, rule_text)
        self.text, self.lines = rule_text, lines
        pad_l, pad_r = 78, 28
        size = 66
        while max(font(size, path=FONT_HAND).getlength(s) for s in lines) > width - pad_l - pad_r:
            size -= 1
        f = font(size, path=FONT_HAND)
        pitch = int(size * 1.25)
        top = int(size * 0.95) + 14
        h = top + pitch * (len(lines) - 1) + int(size * 0.75) + 16
        rng = np.random.default_rng(seed)
        g = np.linspace(0, 1, h)[:, None, None]
        arr = np.array(PAPER, np.float32) * (1 - 0.06 * g) + rng.normal(0, 2.2, (h, width, 1))
        paper = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
        d = ImageDraw.Draw(paper)
        for k in range(len(lines)):
            y = top + pitch * k + int(size * 0.12)
            d.line([(0, y), (width, y)], fill=(120, 150, 205, 160), width=2)
        d.line([(pad_l - 22, 0), (pad_l - 22, h)], fill=(222, 96, 96, 200), width=3)
        mask = Image.new('L', (width, h), 0)
        xs = np.arange(0, width + 8, 8)
        tw = np.clip(np.cumsum(rng.normal(0, 1.6, len(xs))), -5, 5) + 7 + rng.uniform(0, 4, len(xs))
        bw = np.clip(np.cumsum(rng.normal(0, 1.6, len(xs))), -5, 5) + 7 + rng.uniform(0, 4, len(xs))
        ImageDraw.Draw(mask).polygon([(x, t) for x, t in zip(xs, tw)] + [(x, h - b) for x, b in zip(xs[::-1], bw[::-1])], fill=255)
        paper.putalpha(mask)
        for k, s in enumerate(lines):
            y = top + pitch * k
            x = pad_l + rng.normal(0, 1.2)
            layer = Image.new('RGBA', (width, h), (0, 0, 0, 0))
            ld = ImageDraw.Draw(layer)
            for w in s.split(' '):
                ld.text((x, y + rng.normal(0, 0.8)), w, font=f, fill=INK + (242,), anchor='ls')
                x += f.getlength(w + ' ')
            paper.alpha_composite(layer)
        P = self.PAD
        canvas = Image.new('RGBA', (width + 2 * P, h + 2 * P), (0, 0, 0, 0))
        canvas.alpha_composite(paper, (P, P))
        im = canvas.rotate(tilt, expand=True, resample=Image.BICUBIC)
        a = im.getchannel('A').filter(ImageFilter.GaussianBlur(7))
        sh = Image.new('RGBA', (im.width + 24, im.height + 24), (0, 0, 0, 0))
        sh.paste(Image.new('RGBA', im.size, (0, 0, 0, 255)), (14, 16), a.point(lambda v: int(v * 0.5)))
        sh.alpha_composite(im, (4, 4))
        self.full = sh
        self.size, self.tilt, self.cache = size, tilt, {}

    def image(self, scale=1.0):
        k = round(scale, 3)
        if k not in self.cache:
            self.cache[k] = self.full if k == 1.0 else self.full.resize(
                (max(1, int(self.full.width * k)), max(1, int(self.full.height * k))), Image.LANCZOS)
        return self.cache[k]


# ----------------------------------------------------------------------------- the grade
class Grade:
    """Part 2's light, consistent cold-shadow grade: shadows (luma below ~0.32) lean cool by up to 10% (R down, B up, G
    re-balanced so luma is unchanged), with a smooth knee. Untouched: warm pixels (R > B: the brass peepholes, skin, the
    beanie, the yellow shirt, the sunset and the beam), every visible face (the tracked head boxes, feathered) and the
    overlays and captions (drawn after the grade). Multiplicative: black stays 0 (BLACK is not graded at all).
    Part 3 adds a shadow lift on the dark opening (B01-B06, f0-f600, before the dawn cut): a toe curve
    gain(Y) = 1 + LIFT * (1 - Y/KNEE)^2 for Y < KNEE (Y = Rec.709 luma, 8-bit), RGB scaled by it (hue kept); 0 stays 0 and
    Y >= KNEE is untouched, so the night reads as darker blue-black, not grey, and the dawn's jump stays as big."""
    LIFT, KNEE = 0.95, 120.0
    NOTE = ('cold shadows: m = clip(1 - Y/0.32)^1.5 * (1 - warm) * (1 - face); R *= 1 - 0.10m, B *= 1 + 0.10m, '
            'G re-balanced so luma (Rec.709) is unchanged; warm = clip((R - B - 4)/10) in 8-bit; face = the tracked '
            'head boxes of visible faces (edit/tracks.json faces), feathered; overlays and captions are drawn after it; '
            'BLACK is not graded. Before it, on f0-f600 only (B01-B06, the dark opening): a shadow lift, RGB *= '
            '1 + 0.95 * (1 - Y/120)^2 for Y < 120 (8-bit luma), 1 above')

    def __init__(self, tracks, lift_until):
        self.faces = tracks.get('faces', {})
        self.lift_until = lift_until
        self.cache = {}
        y = np.arange(256, dtype=np.float32)
        self.lift_lut = 1 + self.LIFT * np.clip(1 - y / self.KNEE, 0, 1) ** 2

    def face_mask(self, sid, lf):
        boxes = [b[lf] for b in self.faces.get(sid, {}).values() if lf < len(b) and b[lf]]
        if not boxes:
            return None
        k = (sid, tuple(tuple(round(v) for v in b) for b in boxes))
        if k not in self.cache:
            m = Image.new('L', (W // 4, H // 4), 0)
            dm = ImageDraw.Draw(m)
            for b in boxes:
                dm.ellipse((b[0] / 4 - 6, b[1] / 4 - 6, b[2] / 4 + 6, b[3] / 4 + 6), fill=255)
            m = m.filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BILINEAR)
            if len(self.cache) > 64:
                self.cache.clear()
            self.cache[k] = np.asarray(m, np.float32)[..., None] / 255.0
        return self.cache[k]

    def apply(self, im, sid, lf, fi):
        a = np.asarray(im, np.float32)
        if fi < self.lift_until:
            Y8 = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
            a = a * np.interp(Y8, np.arange(256), self.lift_lut)[..., None].astype(np.float32)
        R, G, B = a[..., 0:1], a[..., 1:2], a[..., 2:3]
        Y = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255.0
        m = np.clip(1 - Y / 0.32, 0, 1) ** 1.5
        m *= 1 - np.clip((R - B - 4) / 10, 0, 1)
        fm = self.face_mask(sid, lf)
        if fm is not None:
            m *= 1 - fm
        k = 0.10 * m
        R2, B2 = R * (1 - k), B * (1 + k)
        G2 = G + (0.2126 * (R - R2) + 0.0722 * (B - B2)) / 0.7152
        return Image.fromarray(np.clip(np.concatenate([R2, G2, B2], axis=2) + 0.5, 0, 255).astype(np.uint8))


# each edit_only event (and the '(edit)' parts of other events) -> the element names (overlays.json boxes, or
# 'picture:...' effects) that show it on its frame
EVENT_VISUAL = {
    'labels-in': ['label', 'tally', 'clock'], 'six-pulse': ['clock'], 'rrrip-caption': ['rrrip-caption RRRIP.'],
    'clock-600': ['clock'], 'rule3-strip': ['rule strip 3'], 'name-tag': ['name tag', 'rule strip 3'],
    'rule3-off': ['rule strip 3', 'picture:rule strip 3 slides out'], 'stamp': ['stamp', 'picture:shake'],
    'clock-spin': ['clock'], 'clock-558': ['clock'], 'black': ['black CREEEAK.', 'picture:black'],
    'clock-559': ['clock'], 'out-loud': ['out-loud tag'],
    'freeze': ['freeze circle', 'end card', 'heart', 'CTA 1', 'CTA 2', 'clock', 'picture:freeze'],
    'cta': ['end card', 'picture:cta darken'], 'loop': ['end card', 'picture:freeze'],
}
EDIT_PART_VISUAL = {'scare-peak': ['picture:shake'], 'jolt': ['clock'], 'dawn': ['clock']}


# ----------------------------------------------------------------------------- the edit
class Edit:
    def __init__(self):
        self.beats = json.loads((EP / 'beats.json').read_text())['beats']
        self.B = {b['id']: b for b in self.beats}
        self.tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
        assert self.tl['story_version'] == 2
        self.EVT = {e['id']: e for e in self.tl['events']}
        self.FE = {e['id']: e['frame'] for e in self.tl['events']}
        self.WT = {}
        for ln in json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']:
            self.WT.setdefault(ln['beat'], []).append(ln)
        self.tracks = json.loads((EP / 'edit' / 'tracks.json').read_text())
        assert self.tracks.get('version') == 3, 'edit/tracks.json is not Part 3 v3: run edit.py --tracks'
        self.TR = self.tracks['segments']
        self.N = self.tl['frames']
        assert self.N == 2235
        self.segs = [dict(s) for s in self.tl['segments']]
        for s in self.segs:
            s['f0'], s['f1'] = s['frame0'], s['frame1']
        assert self.segs[0]['f0'] == 0 and self.segs[-1]['f1'] == self.N
        assert all(a['f1'] == b['f0'] for a, b in zip(self.segs, self.segs[1:]))
        self.SEG = {s['id']: s for s in self.segs}
        FE = self.FE
        self.f_freeze, self.f_cta = FE['freeze'], FE['cta']
        assert self.SEG['FREEZE']['f0'] == self.f_freeze and self.SEG['BLACK']['f0'] == FE['black']
        assert self.SEG['FREEZE']['source']['segment'] == 'S19c'
        self.f_label0 = FE['labels-in']
        self.f_label1 = self.SEG['S19a']['f0']  # the label and tally go off on the scare-peak cut (LABEL_TALLY_OFF_SEGS)
        self.f_stamp = FE['stamp']
        self.f_fly0 = self.f_stamp + fr(STAMP_HOLD)
        self.f_land = self.f_fly0 + fr(STAMP_FLY)
        self.shakes = {s['id']: s for s in self.tl['shakes']}
        assert self.shakes['stamp-shake']['frame'] == self.f_stamp and self.shakes['peak-shake']['frame'] == FE['scare-peak']
        # C4 crush: B16's measured dead silence (edit/sound_cues.json, else the end of 'doors' in word_times.json)
        t0 = max(w['end'] for l in self.WT['B16'] for w in l['words'])
        self.crush_source = "audio/word_times.json (the end of 'doors')"
        sc = EP / 'edit' / 'sound_cues.json'
        if sc.exists():
            sil = [x for x in json.loads(sc.read_text()).get('silences', []) if x['name'].startswith('B16')]
            if sil:
                t0 = sil[0]['mix_silent_span_s'][0]
                self.crush_source = "edit/sound_cues.json silences (B16: the mix's measured silence)"
        self.crush = (int(math.ceil(t0 * FPS - 1e-6)), FE['scare-peak'])  # [f0, f1)
        self.build_captions()
        self.build_sound_captions()
        self.strip = RuleStrip(D.RULES_OVERLAY[0], ['3. NEVER LOOK THROUGH', 'THE PEEPHOLE.', 'IT LOOKS BACK.'], 800, 1.4, 3)
        vig = np.asarray(Image.radial_gradient('L').resize((W, H), Image.BILINEAR), np.float32) / 255.0
        self.VIGNETTE = (1 - 0.55 * np.clip((vig - 0.45) / 0.55, 0, 1) ** 1.5)[..., None]
        card_top = CTA_XY[1] - CTA_CARD[1] / 2
        self.UNDER_CARD = np.clip((np.arange(H, dtype=np.float32) - (card_top - 20)) / 60, 0, 1)[:, None, None]
        self.freeze_base = None
        self.grade = Grade(self.tracks, FE['dawn'])
        fz = self.tracks['freeze']
        self.freeze_circle = tuple(fz['circle_centre'])  # in the source frame (before the punch)

    # ------------------------------------------------ captions
    def build_captions(self):
        caps = []
        self.tag_beat = None
        beats = [b for b in self.beats if b['id'] in self.WT]
        for bi, b in enumerate(beats):
            lines = sorted(self.WT[b['id']], key=lambda l: l['t0'])
            spk = lines[0]['speaker']
            assert all(l['speaker'] == spk for l in lines), b['id']
            chunks, base, kw, extras = parse_plan(b)
            colour, italic, jitter = SPEAKER_STYLE[spk]
            if base is not None:
                colour = base
            words = [w for l in lines for w in l['words']]
            assert key(' '.join(w['w'] for w in words)) == key(b['narration']), b['id']
            spans = chunk_word_spans(b['id'], display_words(' '.join(w['w'] for w in words)), chunks)
            nxt_t = min(l['t0'] for l in self.WT[beats[bi + 1]['id']]) if bi + 1 < len(beats) else 1e9
            end = fr(min(lines[-1]['t1'] + 0.15, b['end'], nxt_t))
            occ = {}
            for ci, c in enumerate(chunks):
                ws = [key(w) for w in c.split()]
                for k_, col in kw.items():
                    kk = k_.split()
                    for j in range(len(ws) - len(kk) + 1):
                        if ws[j:j + len(kk)] == kk:
                            occ.setdefault(k_, []).append((ci, j, len(kk), col))
            colour_at = {}
            for k_ in kw:
                hits = occ.get(k_)
                if not hits:
                    raise SystemExit(f"{b['id']}: key word {k_!r} not found in the chunks")
                if len(hits) > 1:
                    raise SystemExit(f"{b['id']}: key word {k_!r} appears {len(hits)} times; say which one")
                ci, j, n, col = hits[-1]
                for q in range(n):
                    colour_at[(ci, j + q)] = col
            starts = [onset_frame(words[i0]['start']) for i0, _ in spans]
            for ci, (c, f0, (i0, i1)) in enumerate(zip(chunks, starts, spans)):
                f1 = starts[ci + 1] if ci + 1 < len(starts) else end
                txt = c.upper()
                if spk == 'NARRATOR':  # Part 1/2's narrator chunks keep '?' and '...' only: a lone full stop goes
                    txt = re.sub(r'(?<!\.)\.$', '', txt)
                ws = txt.split()
                parts = [(w, colour_at.get((ci, j), colour)) for j, w in enumerate(ws)]
                if extras.get('quotes'):  # Milo out loud: each chunk in quote marks (white)
                    parts[0] = (QUOTE_OPEN + parts[0][0], parts[0][1])
                    parts[-1] = (parts[-1][0] + QUOTE_CLOSE, parts[-1][1])
                    txt = QUOTE_OPEN + txt + QUOTE_CLOSE
                caps.append({'beat': b['id'], 'speaker': spk, 'text': txt, 'parts': parts, 'italic': italic,
                             'jitter': jitter, 'f0': f0, 'f1': f1, 'word_f': f0, 'word_t': words[i0]['start'],
                             'words': [w['w'] for w in words[i0:i1]], 'late': 0})
            if 'tag' in extras:
                assert extras['tag'] == TEXTS['outloud'], extras['tag']
                self.tag_beat = b['id']
        caps.sort(key=lambda c: c['f0'])
        # F4 minimum 8 frames, never popping before its word: hold into the silence after it; push the next chunk back
        # <= 3 frames if it keeps its own 8; else it stays short and the checker lists it
        for i, c in enumerate(caps):
            need = MIN_CAP - (c['f1'] - c['f0'])
            nx = caps[i + 1] if i + 1 < len(caps) else None
            if need > 0:
                room = (nx['f0'] if nx is not None else self.N) - c['f1']
                if room > 0:
                    take = min(need, room)
                    c['f1'] += take; need -= take
            if need > 0 and nx is not None and nx['f0'] == c['f1']:
                push = min(need, 3 - nx['late'], nx['f1'] - nx['f0'] - MIN_CAP)
                if push > 0:
                    nx['f0'] += push; nx['late'] += push; c['f1'] += push; need -= push
            c['short'] = max(0, need)
        # the spoken captions end on the freeze (C5), except the CTA (B19) under the card
        for c in caps:
            if c['beat'] != 'B19' and c['f1'] > self.f_freeze:
                c['f1'] = self.f_freeze; c['cut_end'] = 'FREEZE'
        for c in caps:
            c['pos'] = self.cap_pos(c['beat'], self.seg_of(c['f0'])['id'])
            for s in self.segs:
                if c['f0'] < s['f0'] < c['f1'] and self.cap_pos(c['beat'], s['id']) != c['pos']:
                    c['f1'] = s['f0']; c['cut_end'] = s['id']
                    break
            c['size'] = fit_size(c['parts'], CAP_SIZE, CAP_MAX_W - (8 if c['jitter'] else 0), c['italic'])
        self.caps = caps

    def cap_pos(self, beat, seg_id):
        return CAP_POS.get((beat, seg_id), CAP_POS.get(beat, (540, CAP_Y)))

    def build_sound_captions(self):
        out = []
        spoken = sorted(c['f0'] for c in self.caps)
        for eid, word, size, xy, align in SOUND_CAPS:
            assert word in TEXTS['sound']
            f0 = self.FE[eid]
            seg = self.seg_of(f0)
            f1 = min([f0 + fr(SOUND_HOLD), seg['f1']] + [f for f in spoken if f > f0])
            out.append({'event': eid, 'text': word, 'size': size, 'pos': xy, 'align': align, 'f0': f0, 'f1': f1,
                        'shake': (9, 8)})
        self.sound_caps = out

    # ------------------------------------------------ geometry
    def seg_of(self, fi):
        return next(s for s in self.segs if s['f0'] <= fi < s['f1'])

    def view(self, fi, seg):
        """The source window (x0, y0, w, h) the frame shows: the freeze punch-in and the frame shakes."""
        zoom, fix = 1.0, (W / 2, H / 2)
        if seg['id'] == 'FREEZE':
            zoom = 1.0 + (FREEZE_PUNCH['zoom'] - 1) * ease_out((fi - self.f_freeze + 1) / FREEZE_PUNCH['frames'])
            fix = FREEZE_PUNCH['fix']
        cw, ch = W / zoom, H / zoom
        x0, y0 = fix[0] - fix[0] / zoom, fix[1] - fix[1] / zoom
        sx = sy = 0.0
        bump = 1.0
        if seg['kind'] == 'clip':
            for s in self.shakes.values():
                n, px, b = s['frames'], s['px'], s['bump']
                k = fi - s['frame']
                if 0 <= k < n:
                    amp = px * (1 - k / n)
                    sx, sy = amp * math.sin(fi * 2.1 + 1.3), amp * math.cos(fi * 1.7)
                    bump = 1 + b * (1 - k / n) ** 2
        if bump != 1.0 or sx or sy:
            cx, cy = x0 + cw / 2, y0 + ch / 2
            cw, ch = cw / bump, ch / bump
            x0 = min(max(0.0, cx - cw / 2 - sx * cw / W), W - cw)
            y0 = min(max(0.0, cy - ch / 2 - sy * ch / H), H - ch)
        return x0, y0, cw, ch

    @staticmethod
    def to_screen(win, p):
        x0, y0, cw, ch = win
        return ((p[0] - x0) * W / cw, (p[1] - y0) * H / ch)

    # ------------------------------------------------ the picture
    def base_frame(self, seg, lf, dec, fi):
        if seg['kind'] == 'black':
            return None
        if seg['kind'] == 'freeze':
            return self.get_freeze_base().copy()
        return self.grade.apply(dec.read(), seg['id'], lf, fi)

    def get_freeze_base(self):
        if self.freeze_base is None:
            src = self.SEG['FREEZE']['source']
            s = self.SEG[src['segment']]
            lf = src['local_frame']
            assert lf == s['frames'] - 1
            self.freeze_base = self.grade.apply(read_frames(EP / s['clip'], {lf})[lf], s['id'], lf, src['frame'])
        return self.freeze_base

    def picture(self, fi, seg, base):
        win = self.view(fi, seg)
        if base is None:  # BLACK: true black (0, 0, 0), no grade, no shake
            return Image.new('RGB', (W, H), (0, 0, 0)), win
        x0, y0, cw, ch = win
        if abs(cw - W) > 0.01 or abs(x0) > 0.01 or abs(y0) > 0.01:
            img = base.transform((W, H), Image.EXTENT, (x0, y0, x0 + cw, y0 + ch), resample=Image.BICUBIC)
        else:
            img = base
        if seg['kind'] == 'freeze':  # C5: red flash 3 frames, then the red tint + vignette; under the card darker + blurred
            if fi - self.f_freeze < 3:
                img = Image.blend(img, Image.new('RGB', (W, H), (200, 0, 0)), 0.6)
            else:
                img = Image.blend(img, Image.new('RGB', (W, H), (110, 0, 0)), 0.18)
                img = Image.fromarray((np.asarray(img, np.float32) * self.VIGNETTE).astype(np.uint8))
            if fi >= self.f_cta:
                k = min(1.0, (fi - self.f_cta + 1) / 4)
                soft = np.asarray(img.filter(ImageFilter.GaussianBlur(3 * k)), np.float32) * (1 - 0.4 * k)
                img = Image.fromarray((np.asarray(img, np.float32) * (1 - self.UNDER_CARD) + soft * self.UNDER_CARD).astype(np.uint8))
        k = self.crush_at(fi)
        if k > 0:  # C4: B16's dead silence, crushed toward black (overlays and captions are drawn after it)
            img = Image.fromarray((np.asarray(img, np.float32) * (1 - k) + 0.5).astype(np.uint8))
        return img, win

    def crush_at(self, fi):
        f0, f1 = self.crush
        return CRUSH * min(1.0, (fi - f0 + 1) / CRUSH_RAMP) if f0 <= fi < f1 else 0.0

    # ------------------------------------------------ overlays and captions
    def clock_state(self, fi):
        """(text, vertical squash, scale) of the corner clock on frame fi (data.OVERLAYS' corner clock)."""
        FE = self.FE
        sq, sc = 1.0, 1.0
        if fi < FE['clock-600']:
            txt = '5:59 AM'
            sq = {-2: 0.55, -1: 0.15}.get(fi - FE['clock-600'], 1.0)
            k = fi - FE['six-pulse']
            if 0 <= k < 8:  # one pulse on 'six': up 22% and back over 8 frames
                sc = 1 + 0.22 * math.sin(math.pi * (k + 1) / 9)
        elif fi < FE['clock-spin']:
            txt = '6:00 AM'
            sq = {0: 0.15, 1: 0.55}.get(fi - FE['clock-600'], 1.0)
        elif fi < FE['jolt']:  # the spin: 6:02 AM -> 5:57 PM, eased, landing on 'sunset' (the jolt)
            p = (fi - FE['clock-spin']) / (FE['jolt'] - FE['clock-spin'])
            txt = clock_text(362 + (1077 - 362) * ease(p))
        elif fi < FE['clock-558']:
            txt = '5:57 PM'
        elif fi < FE['clock-559']:
            txt = '5:58 PM'
            sq = {-2: 0.55, -1: 0.15}.get(fi - FE['clock-559'], 1.0)
        else:
            txt = '5:59 PM'
            sq = {0: 0.15, 1: 0.55}.get(fi - FE['clock-559'], 1.0)
        return txt, sq, sc

    def overlays(self, fi, seg, win):
        """The screen overlays and captions of frame fi: (RGBA layer, boxes, texts). A box: (name, kind, group, x0, y0,
        x1, y1, checked) where checked = settled (from its 4th frame; the end card after its 0.32 s bounce)."""
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        boxes, texts = [], []
        sid = seg['id']
        lf = fi - seg['f0']

        def text_at(txt, x, y, align, name, kind, check=True, group=None, alpha=1.0):
            ox = x - (txt.ax if align == 'center' else txt.ink[0] if align == 'left' else txt.ink[2])
            oy = y - txt.ay
            put(ov, with_alpha(txt.img, alpha), ox, oy)
            boxes.append((name, kind, group, ox + txt.ink[0], oy + txt.ink[1], ox + txt.ink[2], oy + txt.ink[3], check))

        # ---- corner clock (F6 status readout, red, top-left): on from frame 0 to the end (C5: it stays on the freeze)
        clock, sq, sc = self.clock_state(fi)
        c = text([(clock, RED)], 56 * sc, stroke=6, shadow=3)
        cxy = CLOCK_XY_SEG.get(sid, CLOCK_XY)
        im = c.img if sq == 1.0 else c.img.resize((c.img.width, max(1, int(c.img.height * sq))), Image.BILINEAR)
        put(ov, im, cxy[0] - c.ink[0], cxy[1] - c.ay * sq)
        boxes.append(('clock', 'overlay', None, cxy[0], cxy[1] - (c.ay - c.ink[1]) * sq, cxy[0] + c.ink[2] - c.ink[0],
                      cxy[1] + (c.ink[3] - c.ay) * sq, sq == 1.0 and sc == 1.0))
        texts.append(('clock', clock))
        # ---- top label + corner tally: fade in over 0.25 s on the cut to S03 (labels-in); off from the scare-peak cut
        la = 0.0
        if self.f_label0 <= fi < self.f_label1 and sid not in LABEL_TALLY_OFF_SEGS:
            la = min(1.0, (fi - self.f_label0 + 1) / (0.25 * FPS))
        if la > 0:
            text_at(text(LABEL_TEXT, 38, stroke=5, shadow=3), W / 2, LABEL_Y, 'center', 'label', 'overlay', check=la >= 1,
                    alpha=la)
            texts.append(('label', LABEL_TEXT))
            n3 = fi >= self.f_land
            s = 1 + 0.3 * max(0.0, 1 - (fi - self.f_land) / 6) if n3 else 1.0
            txt = TEXTS['tally3'] if n3 else TEXTS['tally2']
            text_at(text([(txt, RED)], 38 * s, stroke=5, shadow=3), *TALLY_XY_SEG.get(sid, TALLY_XY), 'right', 'tally',
                    'overlay', check=s == 1.0 and la >= 1, alpha=la)
            texts.append(('tally', txt))
        # ---- the rule 3 strip (B09 start -> B10 end): slides in from the right over 0.24 s on rule3-strip; S10a: above
        # its head; S11: dropped under Brody's chin (scaled); slides out over 0.24 s from rule3-off
        f_in, f_out = self.FE['rule3-strip'], self.FE['rule3-off']
        if f_in <= fi < f_out + fr(0.24):
            k_in = ease_out((fi - f_in + 1) / (0.24 * FPS))
            k_out = ease((fi - f_out + 1) / (0.24 * FPS)) if fi >= f_out else 0.0
            self.draw_strip(ov, sid, (1 - k_in) + k_out, boxes, fi - f_in >= 8 and k_out == 0)
            texts.append(('rule strip 3', self.strip.text))
        # ---- B10: Brody's name tag, left of his head (S11), tracked
        if sid == 'S11' and TAG_LF[0] <= lf < TAG_LF[1]:
            self.draw_name_tag(ov, lf, win, boxes, texts)
        # ---- the stamp RULE 3: BROKEN (slam on 'back', hold, fly into the tally)
        if self.f_stamp <= fi < self.f_land:
            self.draw_stamp(ov, fi, boxes, texts)
        # ---- sound captions (F5)
        for c in self.sound_caps:
            if c['f0'] <= fi < c['f1']:
                k = fi - c['f0']
                s = 1 + 0.12 * max(0.0, 1 - k / 3)
                px, n = c['shake']
                amp = px * max(0.0, 1 - k / n)
                jx, jy = amp * math.sin(fi * 2.7), amp * math.cos(fi * 2.3)
                text_at(text([(c['text'], RED)], c['size'] * s, stroke=12, shadow=6), c['pos'][0] + jx, c['pos'][1] + jy,
                        c['align'], f"{c['event']} {c['text']}", 'sound', check=k >= 3)
                texts.append(('sound', c['text']))
        # ---- the freeze (C5): the red marker circle round its fingers and the shadow edge, tracking the punch-in; the
        # end card (F6)
        if seg['kind'] == 'freeze':
            self.draw_freeze(ov, fi, win, boxes, texts)
        # ---- spoken captions (F2-F4); before the freeze only (C5), then only B19's CTA, under the card
        for c in self.caps:
            if c['f0'] <= fi < c['f1']:
                age = fi - c['f0']
                pop = POP[age] if age < len(POP) else 1.0
                text_at(text(c['parts'], c['size'] * pop, c['italic']), c['pos'][0], c['pos'][1], 'center',
                        f"{c['beat']} {c['text']}", 'caption', check=age >= 3)
                texts.append(('caption', c['text']))
                if c['beat'] == self.tag_beat:  # B18: '(OUT LOUD)', small white italic, above Milo's caption
                    tc = text(c['parts'], c['size'], c['italic'])
                    tg = text([(TEXTS['outloud'], WHITE)], 50 * pop, True, stroke=6, shadow=3)
                    cap_top = c['pos'][1] - (tc.ay - tc.ink[1])
                    text_at(tg, c['pos'][0], cap_top - 18 - (tg.ink[3] - tg.ay), 'center', 'out-loud tag', 'overlay',
                            check=age >= 3)
                    texts.append(('out-loud tag', TEXTS['outloud']))
        return ov, boxes, texts

    # ---- pieces
    def strip_layout(self, sid):
        """(scale, x of the centre, ink top) of the rule strip at rest in this shot."""
        if sid == 'S11':
            im = self.strip.image(1.0)
            bb = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
            s = (STRIP_S11[1] - STRIP_S11[0]) / (bb[3] - bb[1])
            return round(s, 3), 500, STRIP_S11[0]
        return 1.0, 500, STRIP_TOP

    def draw_strip(self, ov, sid, slide, boxes, check):
        scale, cx, top = self.strip_layout(sid)
        im = self.strip.image(scale)
        bb0 = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        x = cx - (bb0[0] + bb0[2]) / 2 + slide * W
        y = top - bb0[1]
        put(ov, im, x, y)
        bb = ink_box(im, x, y, thr=40)
        if bb:
            boxes.append(('rule strip 3', 'overlay', None) + tuple(float(v) for v in bb) + (check,))

    def draw_name_tag(self, ov, lf, win, boxes, texts):
        """name-tag (B10): left of Brody's head in S11, over the dark left of the frame, its arrow pointing right at his
        head (the tracked head box, edit/tracks.json); never over his face; pops with a 0.3 s bounce (F6)."""
        hb = self.TR['S11']['brodyHeadBox'][lf]
        (hx0, hy0), (hx1, hy1) = self.to_screen(win, hb[:2]), self.to_screen(win, hb[2:])
        tag = self.name_tag()
        bw, bh, arrow = TAG
        age = (lf - TAG_LF[0]) / FPS
        s = bounce(age, 0.3)
        im = tag.resize((max(1, int(tag.width * s)), max(1, int(tag.height * s))), Image.BICUBIC)
        tip = (hx0 - 10, hy0 + 0.42 * (hy1 - hy0))
        ox, oy = tip[0] - im.width, tip[1] - im.height / 2
        put(ov, im, ox, oy)
        boxes.append(('name tag', 'overlay', None, ox, oy, ox + im.width, oy + im.height, age >= 0.3))
        texts.append(('name tag', TEXTS['tag']))

    def name_tag(self):
        if not hasattr(self, '_tag'):
            bw, bh, arrow = TAG
            S = 3
            tag = Image.new('RGBA', ((bw + arrow) * S, bh * S), (0, 0, 0, 0))
            dt = ImageDraw.Draw(tag)
            dt.rounded_rectangle((0, 0, bw * S - 1, bh * S - 1), 20 * S, fill=(0, 0, 0, 204), outline=GREEN + (255,), width=3 * S)
            dt.polygon([(bw * S - 2 * S, bh * S / 2 - 22 * S), (bw * S - 2 * S, bh * S / 2 + 22 * S),
                        ((bw + arrow) * S - S, bh * S / 2)], fill=GREEN + (255,), outline=(0, 0, 0, 255))
            name, rest = TEXTS['tag'].split(' - ')  # 'BRODY', a short rule, 'SURVIVAL', 'SKILLS:', 'STILL 0'
            l2, l3, l4 = rest.split(' ', 2)
            assert ' '.join((l2, l3, l4)) == rest
            sz = 28
            while sz > 18 and max(font(sz).getlength(x) for x in (l2, l3, l4)) > bw - 28:
                sz -= 1
            dt.text((bw * S / 2, 26 * S), name, font=font(36 * S), fill=GREEN, anchor='mm')
            dt.line([(bw * S / 2 - 16 * S, 47 * S), (bw * S / 2 + 16 * S, 47 * S)], fill=GREEN, width=3 * S)
            for y, l_ in ((70, l2), (96, l3), (122, l4)):
                dt.text((bw * S / 2, y * S), l_, font=font(sz * S), fill=GREEN, anchor='mm')
            self._tag = tag.resize((bw + arrow, bh), Image.LANCZOS)
        return self._tag

    def draw_stamp(self, ov, fi, boxes, texts):
        """F6 stamp: slams in 170% -> 100% in 0.13 s, tilted -8 deg, at 66%, growing up from its resting bottom edge;
        rests 0.5 s; flies into the corner tally in 0.27 s (the tally then ticks to 3 with a pop)."""
        stamp = Image.new('RGBA', (712, 136), (0, 0, 0, 0))
        sd = ImageDraw.Draw(stamp)
        sd.rounded_rectangle((7, 7, 705, 129), 18, outline=RED + (240,), width=12)
        sz = 96
        while font(sz).getlength(TEXTS['stamp']) > 640:
            sz -= 1
        sd.text((356, 70), TEXTS['stamp'], font=font(sz), fill=RED + (240,), anchor='mm')
        s = 1.7 - 0.7 * ease_out((fi - self.f_stamp) / FPS / 0.13)
        m = ease((fi - self.f_fly0) / (self.f_land - self.f_fly0)) if fi >= self.f_fly0 else 0.0
        tally = text([(TEXTS['tally2'], RED)], 38, stroke=5, shadow=3)
        s = s * (1 - m) + tally.w / STAMP_SCALE / 700 * m
        im = stamp.rotate(-8 * (1 - m), expand=True, resample=Image.BICUBIC)
        im = im.resize((max(1, int(im.width * s * STAMP_SCALE)), max(1, int(im.height * s * STAMP_SCALE))), Image.BICUBIC)
        rest_h = stamp.rotate(-8, expand=True).height * STAMP_SCALE
        bx, by = STAMP_REST[0], STAMP_REST[1] + rest_h / 2
        cx = bx * (1 - m) + (TALLY_XY[0] - tally.w / 2) * m
        cy = (by - im.height / 2) * (1 - m) + TALLY_XY[1] * m
        put(ov, im, cx - im.width / 2, cy - im.height / 2)
        bb = ink_box(im, cx - im.width / 2, cy - im.height / 2)
        boxes.append(('stamp', 'overlay', None) + tuple(float(v) for v in bb) + (fi - self.f_stamp >= 4 and m == 0,))
        texts.append(('stamp', TEXTS['stamp']))

    def draw_freeze(self, ov, fi, win, boxes, texts):
        age = (fi - self.f_freeze) / FPS
        d = ImageDraw.Draw(ov)
        # the red marker circle (C5: r 46, 6 px) round its lowest fingertip and the edge of Brody's shadow, drawn on over
        # 5 frames from the freeze frame, tracking the punch-in
        cx, cy = self.to_screen(win, self.freeze_circle)
        r = FREEZE_CIRCLE_R  # on screen, whatever the punch (C5: r 46 px)
        k = fi - self.f_freeze
        pts = loop_points(cx, cy, r, r, ease_out((k + 1) / 5), start=1.25 * math.pi, square=1.0)
        draw_marker(ov, [pts], colour=RED, width=6)
        boxes.append(('freeze circle', 'overlay', None, cx - r - 6, cy - r - 6, cx + r + 6, cy + r + 6, k >= 8))
        s = bounce(age, 0.32) * (1 + (0.012 * math.sin(2 * math.pi * 1.25 * (age - 0.32)) if age > 0.32 else 0))
        settled = age >= 0.32
        (ccx, ccy), (cw_, ch_) = CTA_XY, (CTA_CARD[0] * s, CTA_CARD[1] * s)
        d.rounded_rectangle((ccx - cw_ / 2, ccy - ch_ / 2, ccx + cw_ / 2, ccy + ch_ / 2), int(44 * s), fill=(0, 0, 0, 150),
                            outline=(255, 255, 255, 70), width=3)
        boxes.append(('end card', 'endcard', 'endcard', ccx - cw_ / 2, ccy - ch_ / 2, ccx + cw_ / 2, ccy + ch_ / 2, settled))
        hb = 1 + (0.12 * max(0.0, math.sin(2 * math.pi * 1.25 * (age - 0.32))) ** 4 if age > 0.32 else 0)
        hs = int(96 * s * hb)
        put(ov, heart(max(8, hs)), ccx - hs / 2, ccy - 210 * s - hs / 2)
        boxes.append(('heart', 'endcard', 'endcard', ccx - hs / 2, ccy - 210 * s - hs / 2, ccx + hs / 2, ccy - 210 * s + hs / 2, settled))
        goal, likes, eq = CTA_LINES.split(' ', 2)  # '1K', 'LIKES', '= PART 4'
        for nm, parts, dy in (('CTA 1', [(goal, YELLOW), (likes, WHITE)], -22), ('CTA 2', [(eq, WHITE)], 172)):
            tt = text(parts, CTA_SIZE * s, stroke=12, shadow=6)
            ox, oy = ccx - tt.ax, ccy + dy * s - tt.ay
            put(ov, tt.img, ox, oy)
            boxes.append((nm, 'endcard', 'endcard', ox + tt.ink[0], oy + tt.ink[1], ox + tt.ink[2], oy + tt.ink[3], settled))
        texts.append(('end card', CTA_LINES))

    # ------------------------------------------------ frames
    def frames(self, fa, fb, layout_only=False):
        """Yield (fi, RGB frame or None, boxes, texts, win) for fi in [fa, fb), one decoder per clip, in order."""
        for seg in self.segs:
            a, b = max(fa, seg['f0']), min(fb, seg['f1'])
            if a >= b:
                continue
            dec = None
            if not layout_only and seg['kind'] == 'clip':
                dec = Decoder(EP / seg['clip'], skip=a - seg['f0'])
            for fi in range(a, b):
                lf = fi - seg['f0']
                if layout_only:
                    win = self.view(fi, seg)
                    _, boxes, texts = self.overlays(fi, seg, win)
                    yield fi, None, boxes, texts, win
                    continue
                img, win = self.picture(fi, seg, self.base_frame(seg, lf, dec, fi))
                ov, boxes, texts = self.overlays(fi, seg, win)
                frame = img.convert('RGBA')
                frame.alpha_composite(ov)
                yield fi, frame.convert('RGB'), boxes, texts, win
            if dec:
                dec.close()

    # ------------------------------------------------ records
    def write_records(self, per_frame, per_texts):
        caps = []
        for c in self.caps:
            first = [b for b in per_frame.get(c['f0'] + 3, []) if b[0] == f"{c['beat']} {c['text']}" and b[1] == 'caption']
            caps.append({'beat': c['beat'], 'speaker': c['speaker'], 'kind': 'spoken', 'text': c['text'],
                         'words': c['words'], 'colours': [HEX(col) for _, col in c['parts']],
                         'style': {'italic': c['italic'], 'jitter': c['jitter'], 'size_px': c['size'], 'centre': list(c['pos'])},
                         'first_frame': c['f0'], 'last_frame': c['f1'] - 1, 't0': round(c['f0'] / FPS, 3),
                         't1': round(c['f1'] / FPS, 3), 'word_t': round(c['word_t'], 3), 'word_frame': c['word_f'],
                         'pop_offset': c['f0'] - c['word_f'], 'short_frames': c['short'],
                         'box': [round(v) for v in first[0][3:7]] if first else None,
                         **({'tag': TEXTS['outloud']} if c['beat'] == self.tag_beat else {}),
                         **({'ends_at_cut_to': c['cut_end']} if c.get('cut_end') else {})})
        for c in self.sound_caps:
            first = [b for b in per_frame.get(c['f0'] + 3, []) if b[0] == f"{c['event']} {c['text']}"]
            caps.append({'beat': self.EVT[c['event']]['beat'], 'speaker': None, 'kind': 'sound', 'event': c['event'],
                         'text': c['text'], 'colours': [HEX(RED)],
                         'style': {'size_px': c['size'], 'anchor': list(c['pos']), 'align': c['align'], 'stroke': 12,
                                   'shadow': 6, 'shake_px_frames': list(c['shake'])},
                         'first_frame': c['f0'], 'last_frame': c['f1'] - 1, 't0': round(c['f0'] / FPS, 3),
                         't1': round(c['f1'] / FPS, 3), 'event_frame': self.FE[c['event']],
                         'box': [round(v) for v in first[0][3:7]] if first else None})
        caps.sort(key=lambda c: c['first_frame'])
        (EP / 'edit' / 'captions.json').write_text(json.dumps({
            'how': 'Every caption chunk the edit puts on screen (src/edit.py, Part 3 story v2): spoken chunks (F2-F4: from '
                   "beats.json 'captions' and audio/word_times.json; each pops on the frame that contains its first word's "
                   'onset, floor(onset*30), never earlier) and the two sound captions (F5). Frames are inclusive; box = the '
                   'settled ink box (fill + stroke) at 1080x1920 on its 4th frame; centre = (x, capitals y). Milo out loud '
                   "(B18): white in quote marks under the '(OUT LOUD)' tag.",
            'fps': FPS, 'captions': caps}, indent=1))

        def runs_of(per, keyf, make, same):
            runs, open_ = [], {}
            for fi in sorted(per):
                seen = set()
                for item in per[fi]:
                    k = keyf(item)
                    seen.add(k)
                    r = open_.get(k)
                    if r and same(r, item) and r['frames'][1] == fi - 1:
                        r['frames'][1] = fi
                    else:
                        r = make(item, fi)
                        runs.append(r); open_[k] = r
                for k in list(open_):
                    if k not in seen:
                        del open_[k]
            return runs

        rb = lambda b: [round(v) for v in b[3:7]]  # noqa: E731
        boxes = runs_of(per_frame, lambda b: b[:3],
                        lambda b, fi: {'name': b[0], 'kind': b[1], 'group': b[2], 'frames': [fi, fi], 'box': rb(b), 'checked': b[7]},
                        lambda r, b: r['box'] == rb(b) and r['checked'] == b[7])
        texts = runs_of(per_texts, lambda t: t, lambda t, fi: {'element': t[0], 'text': t[1], 'frames': [fi, fi]}, lambda r, t: True)
        events = [{'event': e['id'], 'frame': e['frame'], 'segment': e['segment'], 'edit_only': e['edit_only'],
                   'visual': EVENT_VISUAL.get(e['id']) or EDIT_PART_VISUAL[e['id']]}
                  for e in self.tl['events'] if e['edit_only'] or e['id'] in EDIT_PART_VISUAL]
        timings = {
            'clock': {'5:59 AM': [0, self.FE['clock-600'] - 1], 'pulse_on_six': [self.FE['six-pulse'], self.FE['six-pulse'] + 7],
                      '6:00 AM': [self.FE['clock-600'], self.FE['clock-spin'] - 1],
                      'spin 6:02 AM -> 5:57 PM': [self.FE['clock-spin'], self.FE['jolt']],
                      '5:57 PM': [self.FE['jolt'], self.FE['clock-558'] - 1], '5:58 PM': [self.FE['clock-558'], self.FE['clock-559'] - 1],
                      '5:59 PM': [self.FE['clock-559'], self.N - 1],
                      'positions': {'S01': CLOCK_XY_SEG['S01'], 'else': CLOCK_XY}},
            'label': [self.f_label0, self.f_label1 - 1], 'tally': {'RULES BROKEN: 2': [self.f_label0, self.f_land - 1],
                                                                  'RULES BROKEN: 3': [self.f_land, self.f_label1 - 1],
                                                                  'S04 right edge': TALLY_XY_SEG['S04'][0]},
            'stamp': {'slam': self.f_stamp, 'rest_until': self.f_fly0 - 1, 'fly': [self.f_fly0, self.f_land - 1],
                      'rest_centre': STAMP_REST},
            'rule_strip': {'slide_in': [self.FE['rule3-strip'], self.FE['rule3-strip'] + 7],
                           'held': [self.FE['rule3-strip'], self.FE['rule3-off'] - 1],
                           'slide_out': [self.FE['rule3-off'], self.FE['rule3-off'] + fr(0.24) - 1],
                           'S10a': {'scale': 1.0, 'ink_top': STRIP_TOP}, 'S11': dict(zip(('scale', 'x', 'ink_top'), self.strip_layout('S11')))},
            'name_tag': [self.SEG['S11']['f0'] + TAG_LF[0], self.SEG['S11']['f0'] + TAG_LF[1] - 1],
            'sound_captions': {c['text']: [c['f0'], c['f1'] - 1] for c in self.sound_caps},
            'out_loud_tag': [min(c['f0'] for c in self.caps if c['beat'] == self.tag_beat),
                             max(c['f1'] for c in self.caps if c['beat'] == self.tag_beat) - 1],
            'freeze': {'flash': [self.f_freeze, self.f_freeze + 2], 'circle_draw': [self.f_freeze, self.f_freeze + 4],
                       'end_card': [self.f_freeze, self.N - 1], 'cta_darken_from': self.f_cta},
        }
        (EP / 'edit' / 'overlays.json').write_text(json.dumps({
            'how': 'Every screen-overlay and caption box the edit draws (src/edit.py, Part 3 story v2), per run of frames with '
                   'the same box (frames inclusive). kind: caption | sound | overlay | endcard; checked = settled (from its 4th '
                   "frame; the end card after its 0.32 s bounce; the stamp only while it rests). 'texts' = every overlay text "
                   "drawn, per run of frames. 'events' = each edit_only event (and the '(edit)' parts of the scare peak and the "
                   "clock's dawn/sunset frames) with the element(s) that show it on its frame. 'timings' = each overlay's frames. "
                   "'picture' = the picture-level effects (shakes, grade, black, crush, freeze).",
            'fps': FPS, 'safe_zone': list(SAFE), 'boxes': boxes, 'texts': texts, 'events': events, 'timings': timings,
            'layout': {'caption_positions': {(k if isinstance(k, str) else '/'.join(k)): v for k, v in CAP_POS.items()},
                       'clock': CLOCK_XY, 'clock_per_segment': CLOCK_XY_SEG, 'tally': TALLY_XY, 'tally_per_segment': TALLY_XY_SEG,
                       'label_tally_off_segments': sorted(LABEL_TALLY_OFF_SEGS),
                       'sound_captions': SOUND_CAPS, 'freeze_punch': FREEZE_PUNCH,
                       'freeze_circle_source_px': list(self.freeze_circle), 'freeze_circle_r': FREEZE_CIRCLE_R},
            'picture': {'shakes': self.tl['shakes'], 'punch_ins': self.tl['punch_ins'], 'freeze_punch': FREEZE_PUNCH,
                        'grade': Grade.NOTE, 'black': [self.SEG['BLACK']['f0'], self.SEG['BLACK']['f1'] - 1],
                        'freeze': [self.f_freeze, self.N - 1], 'freeze_source': self.SEG['FREEZE']['source'],
                        'cta_darken_from': self.f_cta,
                        'crush': {'frames': [self.crush[0], self.crush[1] - 1], 'amount': CRUSH, 'ramp_frames': CRUSH_RAMP,
                                  'source': self.crush_source,
                                  'factor': {str(f): round(1 - self.crush_at(f), 4) for f in range(*self.crush)},
                                  'why': "C4: B16's scripted dead silence after 'doors' (beats.json B16 sfx), to the scare "
                                         "peak, which releases it on its cut"}},
        }, indent=1))
        print(f'wrote edit/captions.json ({len(caps)} chunks) and edit/overlays.json ({len(boxes)} box runs, {len(texts)} text runs)')


# ----------------------------------------------------------------------------- tracks (edit/tracks.json)
TRACK_KEYS = ('brodyHeadBox', 'brodyFaceBox', 'miloHeadBox', 'miloFaceBox', 'guestHeadBox', 'guestPeepBox',
              'guestHandLBox', 'guestHandRBox')
FACE_COS = 0.3  # a printed face counts as visible when it turns at least this far toward the lens (cos of the angle)
HAND_SUBJECT = ('S02a', 'S02b', 'S05a', 'S05b', 'S05c', 'S08a', 'S19a', 'S19b', 'S19c')  # its hands are the subject


def sane(b, lim=2600):
    """A tracked box that is on screen and not a near-plane projection blow-up, else None."""
    if not b or any((v is None or not math.isfinite(v) or abs(v) > lim) for v in b):
        return None
    if b[2] <= 0 or b[0] >= W or b[3] <= 0 or b[1] >= H or b[2] - b[0] > 2200 or b[3] - b[1] > 2600:
        return None
    return [round(float(v), 1) for v in b]


def build_tracks():
    """edit/tracks.json (Part 3, v3) from the scene-camera measurements (render/track/<SEG>.json, src/track.js), plus
    one image measurement (S12's brass ring, a 2D comp with no camera to project)."""
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    SEG = {s['id']: s for s in tl['segments']}
    R = {p.stem: json.loads(p.read_text())['rows'] for p in sorted((EP / 'render' / 'track').glob('*.json'))}
    out = {'version': 3, 'fps': FPS, 'size': [W, H], 'segments': {}, 'faces': {}, 'keep_clear': []}
    for sid, rows in R.items():
        if not rows:
            continue
        assert len(rows) == SEG[sid]['frames'], (sid, len(rows))
        seg = {k: [sane(r.get(k)) for r in rows] for k in TRACK_KEYS}
        for who in ('brody', 'milo'):
            seg[who + 'FaceCos'] = [r.get(who + 'FaceCos') for r in rows]
        if sid.startswith('S19'):
            seg['guestTipsL'] = [r.get('guestTipsL') for r in rows]
        seg = {k: v for k, v in seg.items() if any(x is not None for x in v)}
        out['segments'][sid] = seg
        # visible faces: the boys' head boxes where the printed face turns toward the lens (the grade leaves them be);
        # keep-clear: the face decal's box, less its top 28% (the beanie / hair), the way Part 2's checker reads faces
        for who in ('brody', 'milo'):
            cos = seg.get(who + 'FaceCos')
            if not cos:
                continue
            vis = [c is not None and c >= FACE_COS for c in cos]
            heads = [b if v else None for b, v in zip(seg.get(who + 'HeadBox', [None] * len(cos)), vis)]
            faces = [b if v else None for b, v in zip(seg.get(who + 'FaceBox', [None] * len(cos)), vis)]
            if any(heads):
                out['faces'].setdefault(sid, {})[who] = heads
            if any(faces):
                seg[who + 'FaceKeep'] = [None if b is None else [b[0], round(b[1] + 0.28 * (b[3] - b[1]), 1), b[2], b[3]]
                                         for b in faces]
                out['keep_clear'].append({'name': f'{sid} {who} face', 'segment': sid, 'kind': 'face',
                                          'per_frame': f'segments.{sid}.{who}FaceKeep'})
        # the monster's brass peephole is its face ('THAT'S A FACE.'): keep-clear wherever it is on screen
        if seg.get('guestPeepBox'):
            out['keep_clear'].append({'name': f'{sid} its peephole', 'segment': sid, 'kind': 'face',
                                      'per_frame': f'segments.{sid}.guestPeepBox'})
        if sid in HAND_SUBJECT:
            for k in ('guestHandLBox', 'guestHandRBox'):
                if seg.get(k):
                    out['keep_clear'].append({'name': f"{sid} its {'left' if k[9] == 'L' else 'right'} hand", 'segment': sid,
                                              'kind': 'hand', 'per_frame': f'segments.{sid}.{k}'})
    # S12: the POV into its peephole is a 2D comp (no camera): the brass ring measured on its pixels (warm R - B > 25)
    s12 = SEG['S12']
    want = sorted({0, s12['frames'] // 2, s12['frames'] - 1})
    fr_ = read_frames(EP / s12['clip'], set(want))
    rings = []
    for lf in want:
        a = np.asarray(fr_[lf], np.float32)
        ys, xs = np.nonzero((a[..., 0] - a[..., 2] > 25) & (a[..., 0] > 60))
        rings.append([int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())])
    ring = [min(r[0] for r in rings), min(r[1] for r in rings), max(r[2] for r in rings), max(r[3] for r in rings)]
    out['segments']['S12'] = {'ringBox_image': ring, 'measured_on_local_frames': want}
    out['keep_clear'].append({'name': 'S12 the brass ring', 'segment': 'S12', 'kind': 'face', 'box': ring})
    # the freeze frame (S19c's last frame): its fingertips, the edge of Brody's shadow nearest them, his face; the circle
    src = next(s for s in tl['segments'] if s['id'] == 'FREEZE')['source']
    last = R[src['segment']][src['local_frame']]
    tips, edge = last['guestTipsL'], last['shadowEdge']
    low = max(tips, key=lambda p: p[1])  # the lowest fingertip: the one Brody's shadow edge is a hair from
    z, (fx, fy) = FREEZE_PUNCH['zoom'], FREEZE_PUNCH['fix']
    after = lambda p: [round(fx + (p[0] - fx) * z, 1), round(fy + (p[1] - fy) * z, 1)]  # noqa: E731
    # midway between them, then (after the punch) kept inside the safe zone's right edge with its stroke and shadow
    mid = after([(low[0] + edge[0]) / 2, (low[1] + edge[1]) / 2])
    mid[0] = min(mid[0], SAFE[2] - FREEZE_CIRCLE_R - 8)
    centre = [round(fx + (mid[0] - fx) / z, 1), round(fy + (mid[1] - fy) / z, 1)]
    fb = lambda b: None if not b else after(b[:2]) + after(b[2:])  # noqa: E731
    out['freeze'] = {'source': src, 'tipsL': tips, 'lowestTip': low, 'shadowEdge': edge, 'shadowGapPx': last.get('shadowGapPx'),
                     'shadowOn': last.get('shadowOn'), 'brodyHeadBox': last['brodyHeadBox'], 'brodyFaceBox': last['brodyFaceBox'],
                     'brodyFaceCos': last.get('brodyFaceCos'), 'guestPeep': last['guestPeep'], 'guestPeepBox': last['guestPeepBox'],
                     'guestHeadBox': last['guestHeadBox'], 'guestHandLBox': last['guestHandLBox'], 'guestHandRBox': last['guestHandRBox'],
                     'circle_centre': centre, 'circle_r': FREEZE_CIRCLE_R, 'punch': FREEZE_PUNCH,
                     'after_punch': {'tipsL': [after(p) for p in tips], 'shadowEdge': after(edge), 'circle_centre': after(centre),
                                     'circle_r': FREEZE_CIRCLE_R,
                                     'brodyHeadBox': fb(last['brodyHeadBox']), 'brodyFaceBox': fb(last['brodyFaceBox']),
                                     'guestPeepBox': fb(last['guestPeepBox']), 'guestHeadBox': fb(last['guestHeadBox']),
                                     'guestHandLBox': fb(last['guestHandLBox']), 'guestHandRBox': fb(last['guestHandRBox'])},
                     'shadow_trend': {f"lf{r['f']}": {'gapPx': r.get('shadowGapPx'), 'edge': r.get('shadowEdge')}
                                      for r in R[src['segment']] if r.get('shadowGapPx') is not None}}
    for nm, k in (('freeze Brody face', 'brodyFaceBox'), ('freeze its peephole', 'guestPeepBox'),
                  ('freeze its fingers', 'guestHandLBox'), ('freeze its right hand', 'guestHandRBox')):
        b = out['freeze']['after_punch'][k]
        if k == 'brodyFaceBox':
            b = [b[0], round(b[1] + 0.28 * (b[3] - b[1]), 1), b[2], b[3]]
        out['keep_clear'].append({'name': nm, 'segment': 'FREEZE', 'kind': 'hand' if 'Hand' in k else 'face', 'box': b,
                                  'after_punch': True})
    out['how'] = (
        "Part 3 tracked positions (pixels at 1080x1920, origin top-left; segment-local frames). Measured, not guessed: "
        "src/track.js loads each shot's own scene module (tools/storyboard/scenes/ep03/...) in headless Chromium exactly as "
        "render_timeline.py does (params {segment, seg, dur, fps}), steps it with its own update(t) to every frame and "
        "projects world points with the module's own camera (src/track_page.js): boxes = every visible mesh vertex projected, "
        "so they are tight. A box is dropped (None) where it is off screen or a near-plane blow-up. faces = the boys' head "
        f"boxes where the printed face turns toward the lens (cos >= {FACE_COS}); <who>FaceKeep = the face decal's box less "
        "its top 28% (beanie/hair), the keep-clear for captions and overlays; the monster's brass peephole (its face) is "
        "keep-clear wherever it is on screen; its hands are keep-clear where they are the subject (" + ', '.join(HAND_SUBJECT)
        + "). S12 is a 2D comp (no camera): its brass ring measured on the clip's pixels (R - B > 25). freeze = S19c's last "
        "frame (the freeze frame): the fingertips (ep03-set.js guestFingertip), the edge of Brody's head shadow nearest them "
        "(ep03-anim-g6.js fineShadowGap: ray casts from the scene's own beam position S19.js BULB, 1 px steps), Brody's face; "
        "the circle is centred between the lowest fingertip and the shadow edge; after_punch maps them through the edit's "
        "freeze punch-in (x' = fx + (x - fx) * zoom). Local three.js render data, not AI output.")
    (EP / 'edit' / 'tracks.json').write_text(json.dumps(out, separators=(',', ':')))
    print(f"wrote edit/tracks.json: {len(out['segments'])} segments, faces in {sorted(out['faces'])}, "
          f"{len(out['keep_clear'])} keep-clear entries; S12 ring {ring}; freeze circle {centre} -> {after(centre)}, "
          f"lowest tip {low}, shadow edge {edge}, gap {last.get('shadowGapPx')} px")


def encoder(path, size, crf=15):
    vf = (f'scale={size[0]}:{size[1]}:flags=lanczos:out_color_matrix=bt709:out_range=tv' if size != (W, H)
          else 'scale=out_color_matrix=bt709:out_range=tv')
    return subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                             '-i', '-', '-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', str(crf), '-threads', '2',
                             '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
                             '-color_range', 'tv', '-r', str(FPS), '-movflags', '+faststart', str(path)], stdin=subprocess.PIPE)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--range', nargs=2, type=float, metavar=('T0', 'T1'), help='render only this time range (a preview)')
    ap.add_argument('--full-size', action='store_true', help='--range at 1080x1920 (default 540x960)')
    ap.add_argument('--frames', default=None, help='comma list of times (s): write these frames as full-res PNGs')
    ap.add_argument('--fi', default=None, help='comma list of frame indices: write these frames as full-res PNGs')
    ap.add_argument('--out-dir', default=None)
    ap.add_argument('--out', default=None)
    ap.add_argument('--layout-only', action='store_true', help='only write edit/captions.json + edit/overlays.json')
    ap.add_argument('--tracks', action='store_true', help='write edit/tracks.json from render/track/*.json')
    a = ap.parse_args()
    if a.tracks:
        build_tracks()
        return
    ed = Edit()
    t_start = time.time()
    if a.frames or a.fi:
        want = sorted({min(ed.N - 1, fr(float(x))) for x in (a.frames or '').split(',') if x} | {int(x) for x in (a.fi or '').split(',') if x})
        outdir = Path(a.out_dir or EP / 'render' / 'preview' / 'frames')
        outdir.mkdir(parents=True, exist_ok=True)
        for fi in want:
            for f, im, boxes, _, _ in ed.frames(fi, fi + 1):
                p = outdir / f'f{f:04d}.png'
                im.save(p)
                print(p, [(b[0], [round(v) for v in b[3:7]]) for b in boxes])
        return
    if a.range:
        fa, fb = max(0, fr(a.range[0])), min(ed.N, fr(a.range[1]))
        size = (W, H) if a.full_size else (540, 960)
        out = Path(a.out or EP / 'render' / 'preview' / f'edit-{a.range[0]:05.2f}-{a.range[1]:05.2f}.mp4')
        out.parent.mkdir(parents=True, exist_ok=True)
        enc = encoder(out, size, crf=16)
        for fi, im, *_ in ed.frames(fa, fb):
            enc.stdin.write(im.tobytes())
        enc.stdin.close(); enc.wait()
        print(f'wrote {out} (frames {fa}-{fb - 1}, {time.time() - t_start:.0f} s)')
        return
    per_frame, per_texts = {}, {}
    if a.layout_only:
        for fi, _, boxes, texts, _ in ed.frames(0, ed.N, layout_only=True):
            per_frame[fi], per_texts[fi] = boxes, texts
        ed.write_records(per_frame, per_texts)
        return
    out = EP / 'render' / 'picture.mp4'
    out.parent.mkdir(parents=True, exist_ok=True)
    enc = encoder(out, (W, H), crf=15)
    n = 0
    for fi, im, boxes, texts, _ in ed.frames(0, ed.N):
        enc.stdin.write(im.tobytes())
        per_frame[fi], per_texts[fi] = boxes, texts
        n += 1
        if fi % 150 == 0:
            print(f'frame {fi}/{ed.N}  {time.time() - t_start:.0f} s', flush=True)
    enc.stdin.close(); enc.wait()
    assert n == ed.N, n
    print(f'wrote {out} ({n} frames, {time.time() - t_start:.0f} s)')
    ed.write_records(per_frame, per_texts)


if __name__ == '__main__':
    main()
