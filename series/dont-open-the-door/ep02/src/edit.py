#!/usr/bin/env python3
"""Part 2 ("Your Own Voice", story v2): the picture edit (VIDEO_RULES step 5, Parts C4, C5, F).

The 17 frame-exact clips of edit/timeline.json, the edit-made BLACK (f1373-1444, true black) and the FREEZE (S12's last
frame held, f2091-2231), with every edit-level effect (the B12 snap punch-in, the frame shakes, a light cold-shadow
grade, C4's 25% crush on B17's dead-silence hold, the freeze, its punch-in and the end card), every edit_only event's picture (the 3 HOURS EARLIER card, the rule
strips, the marker circles and arrows, the battery icon, the name tag, the stamp, the knock counter, the clock states),
the captions (F2-F4) and the sound captions (F5). Writes the picture master (no sound; the sound step muxes the mix):

    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py                  # render/picture.mp4 + edit/captions.json + edit/overlays.json
    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py --range 58.9 61  # preview render/preview/edit-58.90-61.00.mp4 (540x960)
    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py --frames 40.97 --fi 1777,2100 [--out-dir DIR]  # full-res PNGs
    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py --layout-only    # edit/captions.json + edit/overlays.json only
    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py --tracks         # edit/tracks.json from render/track/*.json

Event frames come from edit/timeline.json, word times from audio/word_times.json, the caption plans from beats.json,
the overlay texts from src/data.py, the tracked positions from edit/tracks.json (measured from the scene cameras by
src/track.js, plus storyboard/anim/S05-track.json). Everything is local: three.js maths, PIL and numpy. Not AI output.
Caption pop frame = the frame that contains its first word's onset, floor(onset * 30) (the timeline's convention for
cuts on words); nothing pops before it.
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
from make_animatic import (CAP_MAX_W, CAP_SIZE, FONT_HAND, FONT_UI, GREEN, JITTER, POP, PURPLE, RED, WHITE,  # noqa: E402
                           YELLOW, bounce, ease, ease_out, fit_size, font, heart, perspective_coeffs, put, text)
import data as D  # noqa: E402  (the locked script: overlay texts, rule strips, CTA)

W, H, FPS = 1080, 1920, 30
fr = lambda t: int(math.floor(t * FPS + 0.5 + 1e-7))  # noqa: E731  (event/segment frames: timeline.json's rounding)
onset_frame = lambda t: int(math.floor(t * FPS + 1e-7))  # noqa: E731  (the frame that contains a word's onset)
SAFE = (80, 160, 920, 1420)  # F1: x0, y0, x1, y1
HEX = lambda c: '#%02X%02X%02X' % tuple(c[:3])  # noqa: E731
COLOURS = {'white': WHITE, 'yellow': YELLOW, 'red': RED, 'green': GREEN, 'purple': PURPLE}
INK, MARKER = (40, 42, 70), (205, 25, 25)  # rule strips: dark-blue marker ink, red marker (Part 1's note colours)
PAPER = (236, 226, 184)

# ----------------------------------------------------------------------------- captions (F2-F4)
DISPLAY_PHRASES = [  # F3 "use digits in the captions": spoken words -> what the captions show, word by word
    (('rule', 'four'), ('RULE', '4')), (('one', 'thousand'), ('1K', '')), (('part', 'three'), ('PART', '3')),
]
SPEAKER_STYLE = {  # colour, italic, jitter (F3: the friend green; every copy line purple italic with a 2-frame jitter)
    'NARRATOR': (WHITE, False, False), 'BRODY': (GREEN, False, False),
    'GUEST-MILO': (PURPLE, True, True), 'GUEST-BRODY': (PURPLE, True, True),
}
MIN_CAP = 8
CAP_Y, CAP_Y_LOW, CAP_Y_HIGH = 1210, 1362, 560
# caption centre (x, capitals y) per beat, or per (beat, segment); default (540, 1210) (F2). Judgement, from the tracks:
CAP_POS = {
    'B08': (540, CAP_Y_LOW),   # S06: Milo's lit phone in his hand sits at x ~780-850, y ~1080-1230 (the caption band)
    'B11': (540, CAP_Y_LOW),   # S08: the propped phone's light pool on the floor, y ~1150-1225 (keep clear)
    'B12': (540, 880),         # S08: the pool is at y 1150-1225 before the punch-in and ~1250-1390 after it (both
    #                            states share 'MY NUGGETS.'); y 880 clears both heads (<= 737 punched) and both phones
    'B14': (540, CAP_Y_HIGH),  # S13a (and the BLACK before it): Milo's hands rise through y 1250-1550 to his mouth
    #                            (clamped at y ~1030-1290), so B14 sits above his head (head top >= 679)
    'B19': (540, CAP_Y_HIGH),  # S13b: the same clamped hands
    ('B19', 'S12'): (540, CAP_Y),  # S12: Brody's arm to the knob fills y 363-738; the caption band is clear
    'B20': (500, 1344),        # under the end card (F2)
}
KEY_WORD_LAST = {'B10'}  # 'yellow on don't': the beat says DON'T twice; the key word is the last one ('SO I DON'T')

# sound captions (F5): (event, word, font size, capitals centre). 1.34x / 1.48x the caption size (116 px); the CTA
# (174 px) stays the biggest text. y 760-940 is not blank in S11 (Brody asleep there, then his sit-up) or S01b (the
# peephole's cracks reach y ~790-1000), so (judgement): S11's two sit on the couch front, S01b's above the cracks.
SOUND_CAPS = [('knock-1', 'KNOCK.', 156, (500, 1340)), ('knock-2', 'KNOCK.', 156, (500, 1340)),
              ('knock-3', 'KNOCK.', 172, (500, 620))]
BIGGEST = 'knock-3'  # F5 exception (deliberate, step-5 picture review): F5 holds the biggest scare's caption to the
#   end of its beat, but B18 is not sound-only: the copy speaks 15 frames after knock-3 ('BRODY.' at f1842). So it
#   ends at the next caption (F5's 'ending early at the next hit or caption'), not at f1945; the knock counter's
#   third (red) dot holds the count to the end of B18, and a 172 px red KNOCK. over the copy's three lines would
#   bury them
CRUSH, CRUSH_RAMP = 0.25, 6  # C4: a scripted dead-silence beat crushes the picture 25% toward black. B17 'Then silence
#   (the hold)': from the first frame of the mix's measured silence (edit/sound_cues.json 'silences', written by
#   src/sound.py) to knock-1, which releases it on its hit frame; the crush comes in over 6 frames (the silence starts as
#   the narrator's last word dies away, with no hit to motivate a hard step) and is gone on knock-1 (the hit)
SOUND_GAP = 3  # frames of blank screen before the next counted hit's caption (each knock reads as its own pop)
SOUND_HOLD = 0.5
# frame shakes (C4): event -> (frames, px, scale bump). knock-1/knock-2 are normal hits (C4: 'on each hit'; the
# timeline names only the two biggest); the stamp gets the small one.
SHAKES = {'knock-hook': (12, 24, 0.06), 'knock-3': (12, 24, 0.06), 'stamp': (6, 8, 0.02),
          'knock-1': (9, 12, 0.03), 'knock-2': (9, 12, 0.03)}

# ----------------------------------------------------------------------------- overlays (F6)
LABEL_TEXT = "DON'T OPEN THE DOOR - PART 2"
LABEL_Y = 200
CLOCK_XY = (84, 300)
CLOCK_XY_SEG = {'S11': (84, 470),  # S11: the bedroom door's new peephole appears at (179, 309) -> (184, 295), under
    #   the corner clock's spot (84-334, 272-328), on knock-1; on the door's plain upper panel the clock stays clear of
    #   it, of the knob (331, 610) and of the arrow (judgement)
    'S12': (670, 370), 'FREEZE': (670, 370)}  # S12 + the freeze: the corner spot (84-334, 272-328) sits on the back of
#   Brody's head and his orange beanie (tracked head box 15-309 x 194-509; with the wristband, what shows the hand on the
#   knob is his), so the clock moves to the door's blank right panel under the tally: ink 670-920 x 342-398, its right
#   edge on the tally's (x 920), clear of the tally (265-303), the peephole and its freeze circle (377-475 x 161-259)
#   and the arm and hand (x <= 547). check_picture.py keeps every overlay off that head box (step-5 picture review).
TALLY_XY = (920, 284)
COUNTER_Y = 352
STAMP_REST = (620, 392)  # centre at rest: S11's clear zone (timeline: x ~300-910, y ~240-470) below the tally
STAMP_SCALE, STAMP_HOLD, STAMP_FLY = 0.66, 0.5, 0.27
TAG = (200, 140, 36)  # name tag box w, h, arrow
CTA_XY, CTA_CARD, CTA_SIZE = (500, 995), (830, 560), 174
CTA_LINES = D.CTA_ALTERNATES[0][2]  # '1K LIKES = PART 3'
CARD_CLOCK = (500, 1074, 88)  # the 3 HOURS EARLIER card: clock centre and radius (S02: between Milo's head
CARD_TEXT_Y = 1290            #   (120-346, 876-1107) and Brody's (332-732, 516-731), over the legs and floor)
STRIP_TOP = 344               # rule strips: ink top at rest (clear of the clock box 272-328 and the tally)


def overlay_texts():
    """Every overlay text the edit draws, as data.py spells it (asserted against data.OVERLAYS / RULES_OVERLAY)."""
    t = {
        'label': LABEL_TEXT, 'tally1': 'RULES BROKEN: 1', 'tally2': 'RULES BROKEN: 2', 'stamp': 'RULE 4: BROKEN',
        'card': '3 HOURS EARLIER', 'tag': 'BRODY - SURVIVAL SKILLS: -1', 'asleep': '(ASLEEP)',
        'clock': ['5:59 AM', '3:01 AM', '3:03 AM', '5:58 AM'], 'battery': ['61%', '1%'], 'endcard': CTA_LINES,
        'rule2': D.RULES_OVERLAY[0], 'rule4': D.RULES_OVERLAY[1],
    }
    blob = ' '.join(D.OVERLAYS) + ' ' + ' '.join(D.RULES_OVERLAY) + ' ' + ' '.join(r[2] for r in D.CTA_ALTERNATES)
    for k, v in t.items():
        for s in (v if isinstance(v, list) else [v]):
            assert s in blob, f'overlay text {s!r} is not spelled as in data.py'
    return t


TEXTS = overlay_texts()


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
    """beats.json 'captions' -> (chunks [text], base colour or None, {KEY WORD(S): colour}, extras)."""
    s = (b.get('captions') or '').strip()
    extras = {}
    if s.startswith('Sound captions:'):
        extras['sound'] = s.split('Then:')[0]
        s = s.split('Then:', 1)[1].strip()
    s = re.sub(r'^Captions below the strip:\s*', '', s)
    m = re.match(r"^(.*?)\s*\(([^()]*)\)\s*(.*)$", s)
    if not m:
        raise SystemExit(f"{b['id']}: caption plan without a colour note: {s!r}")
    chunks = [c.strip() for c in m.group(1).split(' / ')]
    note, tail = m.group(2), m.group(3)
    if tail:
        extras['tail'] = tail
        mt = re.search(r"tag '([^']+)' above it", tail)
        if mt:
            extras['tag'] = mt.group(1)
    base, words = None, {}
    for item in re.split(r'[;,]\s*', note):
        item = item.strip()
        mw = re.fullmatch(r"(yellow|red|green|purple|white) on (.+)", item)
        if mw:
            for w in re.findall(r"'(.+?)'(?=$|\s|,|;)", mw.group(2)):  # 'don't' keeps its apostrophe
                words[key(w)] = COLOURS[mw.group(1)]
        elif item in COLOURS:
            base = COLOURS[item] if item != 'purple' else None
        elif item.startswith('purple italic') or item in ('jitter', "Brody's colour", 'the style of every copy line'):
            pass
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
        # accurate YUV -> RGB rounding: swscale's default conversion reads dark pixels ~1/255 low (measured: S13a f0
        # luma 13.0 vs 14.0), which would darken every shot by a generation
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


def bezier(pts, n=80):
    """Points of a quadratic or cubic Bezier."""
    t = np.linspace(0, 1, n)[:, None]
    P = np.array(pts, float)
    if len(P) == 3:
        q = (1 - t) ** 2 * P[0] + 2 * t * (1 - t) * P[1] + t ** 2 * P[2]
    else:
        q = (1 - t) ** 3 * P[0] + 3 * t * (1 - t) ** 2 * P[1] + 3 * t ** 2 * (1 - t) * P[2] + t ** 3 * P[3]
    return [tuple(p) for p in q]


def loop_points(cx, cy, rx, ry, p, start=0.95 * math.pi, square=0.85, n=140):
    """A hand-drawn marker loop: one slightly wobbly loop with a little overshoot, drawn on up to fraction p."""
    if p <= 0:
        return []
    a = np.linspace(0, 2 * np.pi * 1.08 * p, max(2, int(n * p))) + start
    wob = 1 + 0.025 * np.sin(a * 3.0) + 0.05 * (a - a[0]) / (2 * np.pi)
    sq = lambda v: np.sign(v) * np.abs(v) ** square  # noqa: E731
    return [(cx + rx * w * sq(math.cos(t)), cy + ry * w * sq(math.sin(t))) for t, w in zip(a, wob)]


def draw_marker(ov, strokes, colour=MARKER, width=8, alpha=1.0, heads=(), dots=()):
    """Red marker strokes (polylines), arrowheads ((tip, angle)) and dots ((x, y, r)) onto RGBA `ov`, anti-aliased
    (drawn at 3x on a local canvas, then scaled down), with a soft 43% shadow. Returns the ink box or None."""
    strokes = [s for s in strokes if len(s) >= 2]
    pts = [p for s in strokes for p in s] + [tip for tip, _ in heads] + [(x, y) for x, y, _ in dots]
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
        for tip, ang in heads:
            L, sp = 34, math.radians(28)
            tx, ty = (tip[0] - x0 + off[0]) * S, (tip[1] - y0 + off[1]) * S
            for s_ in (-1, 1):
                bx, by = tx - L * S * math.cos(ang + s_ * sp), ty - L * S * math.sin(ang + s_ * sp)
                d.line([(tx, ty), (bx, by)], fill=c, width=wd * S)
                d.ellipse((bx - r, by - r, bx + r, by + r), fill=c)
            d.ellipse((tx - r, ty - r, tx + r, ty + r), fill=c)
        for x, y, rd in dots:
            qx, qy = (x - x0 + off[0]) * S, (y - y0 + off[1]) * S
            d.ellipse((qx - rd * S, qy - rd * S, qx + rd * S, qy + rd * S), fill=c)
    small = can.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    put(ov, small, x0, y0)
    return ink_box(small, x0, y0)


def marker_boxes(strokes, heads=(), dots=(), width=8, step=56):
    """The marker's ink as small boxes (chunks of each stroke no bigger than `step` px, each arrowhead, each dot),
    padded by the half width and the shadow, so a curved arrow is not one big box over things it never touches."""
    pad = width / 2 + 5
    out = []

    def close(pts):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        out.append((min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad))
    for st in strokes:
        if len(st) < 2:
            continue
        cur = [st[0]]
        for p in st[1:]:
            cur.append(p)
            xs, ys = [q[0] for q in cur], [q[1] for q in cur]
            if max(xs) - min(xs) > step or max(ys) - min(ys) > step:
                close(cur)
                cur = [p]
        if len(cur) >= 2:
            close(cur)
    for tip, ang in heads:
        L, sp = 34, math.radians(28)
        close([tip] + [(tip[0] - L * math.cos(ang + s_ * sp), tip[1] - L * math.sin(ang + s_ * sp)) for s_ in (-1, 1)])
    for x, y, r in dots:
        out.append((x - r - pad, y - r - pad, x + r + pad, y + r + pad))
    return out


def ink_box(im, x, y, thr=60):
    bb = im.getchannel('A').point(lambda v: 255 if v > thr else 0).getbbox()
    return (x + bb[0], y + bb[1], x + bb[2], y + bb[3]) if bb else None


def with_alpha(im, a):
    return im if a >= 1 else Image.fromarray((np.asarray(im) * np.array([1, 1, 1, a])).astype(np.uint8))


# ----------------------------------------------------------------------------- the rule strips (B05, B10)
class RuleStrip:
    """data.RULES_OVERLAY_INTRO: one rule of H.'s note handwritten on a torn strip of yellowed lined paper (Part 1's
    note: Inter SemiBold Italic, dark-blue ink), sliding in over the shot, with the red marker circle drawn on it."""
    PAD = 44  # canvas margin round the paper (room for the circle and the tilt)

    def __init__(self, rule_text, lines, width, tilt, seed, circle_lines):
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
        for k in range(len(lines)):  # pale-blue ruled lines under each line of writing, and the red margin
            y = top + pitch * k + int(size * 0.12)
            d.line([(0, y), (width, y)], fill=(120, 150, 205, 160), width=2)
        d.line([(pad_l - 22, 0), (pad_l - 22, h)], fill=(222, 96, 96, 200), width=3)
        mask = Image.new('L', (width, h), 0)  # torn top and bottom edges: a jagged random walk
        xs = np.arange(0, width + 8, 8)
        tw = np.clip(np.cumsum(rng.normal(0, 1.6, len(xs))), -5, 5) + 7 + rng.uniform(0, 4, len(xs))
        bw = np.clip(np.cumsum(rng.normal(0, 1.6, len(xs))), -5, 5) + 7 + rng.uniform(0, 4, len(xs))
        ImageDraw.Draw(mask).polygon([(x, t) for x, t in zip(xs, tw)] + [(x, h - b) for x, b in zip(xs[::-1], bw[::-1])], fill=255)
        paper.putalpha(mask)
        self.line_boxes = []
        for k, s in enumerate(lines):  # the rule in marker ink, a hair above its ruled line, slight wobble
            y = top + pitch * k
            x = pad_l + rng.normal(0, 1.2)
            layer = Image.new('RGBA', (width, h), (0, 0, 0, 0))
            ld = ImageDraw.Draw(layer)
            for w in s.split(' '):
                ld.text((x, y + rng.normal(0, 0.8)), w, font=f, fill=INK + (242,), anchor='ls')
                x += f.getlength(w + ' ')
            self.line_boxes.append(layer.getchannel('A').getbbox())
            paper.alpha_composite(layer)
        P = self.PAD
        self.canvas = Image.new('RGBA', (width + 2 * P, h + 2 * P), (0, 0, 0, 0))
        self.canvas.alpha_composite(paper, (P, P))
        bx = [self.line_boxes[i] for i in circle_lines]
        cx0, cy0, cx1, cy1 = min(b[0] for b in bx), min(b[1] for b in bx), max(b[2] for b in bx), max(b[3] for b in bx)
        # the loop clears the writing's corners too (a squarish loop, 30 px past the ink's ends, 22-26 px above/below)
        self.circle = (P + (cx0 + cx1) / 2, P + (cy0 + cy1) / 2, (cx1 - cx0) / 2 + 30,
                       (cy1 - cy0) / 2 + (26 if len(circle_lines) > 1 else 22))
        self.size, self.tilt, self.cache = size, tilt, {}

    def image(self, circle_p):
        k = round(circle_p, 2)
        if k in self.cache:
            return self.cache[k]
        im = self.canvas.copy()
        if circle_p > 0:
            cx, cy, rx, ry = self.circle
            ImageDraw.Draw(im).line(loop_points(cx, cy, rx, ry, circle_p, square=0.45), fill=MARKER + (238,), width=8,
                                    joint='curve')
        im = im.rotate(self.tilt, expand=True, resample=Image.BICUBIC)
        a = im.getchannel('A').filter(ImageFilter.GaussianBlur(7))
        sh = Image.new('RGBA', (im.width + 24, im.height + 24), (0, 0, 0, 0))
        sh.paste(Image.new('RGBA', im.size, (0, 0, 0, 255)), (14, 16), a.point(lambda v: int(v * 0.5)))
        sh.alpha_composite(im, (4, 4))
        if len(self.cache) < 40:
            self.cache[k] = sh
        return sh


# ----------------------------------------------------------------------------- the grade
class Grade:
    """A light, consistent cold-shadow grade: shadows (luma below ~0.32) lean cool by up to 10% (R down, B up, G
    re-balanced so luma is unchanged: nothing gets darker, so B14-B20 read exactly as bright as before), with a smooth
    knee. Untouched: warm pixels (R > B: the brass peepholes and their glints, skin, the beanie, the yellow shirt), every
    visible face (the tracked head boxes, feathered) and the overlays and captions (drawn after the grade).
    Multiplicative: black stays 0 (BLACK is not graded at all)."""
    NOTE = ('cold shadows: m = clip(1 - Y/0.32)^1.5 * (1 - warm) * (1 - face); R *= 1 - 0.10m, B *= 1 + 0.10m, '
            'G re-balanced so luma (Rec.709) is unchanged; warm = clip((R - B - 4)/10) in 8-bit; face = the tracked '
            'head boxes of visible faces (edit/tracks.json faces), feathered; overlays and captions are drawn after it; '
            'BLACK is not graded')

    def __init__(self, tracks):
        self.faces = tracks.get('faces', {})
        self.cache = {}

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

    def apply(self, im, sid, lf):
        a = np.asarray(im, np.float32)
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


# each edit_only event -> the element names (overlays.json boxes, or 'picture:...' effects) that show it on its frame
EVENT_VISUAL = {
    'card-3h': ['card clock', 'card text', 'label', 'tally'], 'strip-2-in': ['rule strip 2'],
    'circle-rule2': ['rule strip 2'], 'strip-2-out': ['rule strip 2'], 'circle-front-door': ['door-to-door arrow'],
    'circle-closet': ['door-to-door arrow'], 'arrow-gone': ['picture:no door-to-door arrow'], 'strip-4-in': ['rule strip 4'],
    'circle-rule4': ['rule strip 4'], 'clock-303': ['clock', 'battery icon'], 'punch-nuggets': ['name tag', 'picture:punch'],
    'race-start': ['clock', 'battery icon'], 'race-lands': ['clock', 'battery icon'], 'battery-1': ['picture:S10 screen 1%'],
    'phone-dies': ['picture:black'], 'asleep-tag': ['asleep tag'], 'stamp': ['stamp', 'picture:shake'],
    'freeze': ['freeze circle', 'end card', 'heart', 'CTA 1', 'CTA 2', 'picture:freeze'], 'cta': ['end card', 'picture:cta darken'],
}
# the '(edit)' parts of the knock events (not edit_only: the clip animates the knock itself)
KNOCK_VISUAL = {'knock-hook': ['picture:shake'], 'knock-1': ['bedroom-door arrow', 'knock counter', 'clock', 'knock-1 KNOCK.', 'picture:shake'],
                'knock-2': ['knock counter', 'knock-2 KNOCK.', 'picture:shake'],
                'knock-3': ['knock counter', 'knock-3 KNOCK.', 'picture:no bedroom-door arrow', 'picture:shake']}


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
        assert self.tracks.get('version') == 2, 'edit/tracks.json is not v2: run edit.py --tracks'
        self.TR = self.tracks['segments']
        self.N = self.tl['frames']
        assert self.N == 2232
        self.segs = [dict(s) for s in self.tl['segments']]
        for s in self.segs:
            s['f0'], s['f1'] = s['frame0'], s['frame1']
        assert self.segs[0]['f0'] == 0 and self.segs[-1]['f1'] == self.N
        assert all(a['f1'] == b['f0'] for a, b in zip(self.segs, self.segs[1:]))
        self.SEG = {s['id']: s for s in self.segs}
        self.PUNCH = {p['id']: p for p in self.tl['punch_ins']}
        FE = self.FE
        self.f_freeze, self.f_cta = FE['freeze'], FE['cta']
        assert self.SEG['FREEZE']['f0'] == self.f_freeze and self.SEG['BLACK']['f0'] == FE['phone-dies']
        self.f_label0 = FE['card-3h']
        self.f_card_end = self.f_label0 + fr(1.0)  # the card holds 1.0 s
        self.f_corner = min(self.f_card_end + 8, self.SEG['S03']['f0'])  # then the card shrinks in place and fades
        #   out while the corner clock fades in (never flies over Brody's head); gone by S02's last frame, so no ghost
        #   of the card reaches S03's first frame (8 frames asked; 6 here: f152-157, the S02->S03 cut at f158)
        self.f_stamp = FE['stamp']
        self.f_fly0 = self.f_stamp + fr(STAMP_HOLD)
        self.f_land = self.f_fly0 + fr(STAMP_FLY)
        self.f_counter0, self.f_counter1 = fr(self.B['B18']['start']), fr(self.B['B18']['end'])
        hold = next(x for x in json.loads((EP / 'edit' / 'sound_cues.json').read_text())['silences'] if x['name'].startswith("B17"))
        t0, t1 = hold['mix_silent_span_s']
        assert abs(t1 - FE['knock-1'] / FPS) < 1e-3, 'the B17 hold must end on knock-1'
        self.crush = (int(math.ceil(t0 * FPS - 1e-6)), FE['knock-1'])  # [f0, f1): every frame wholly in the mix's silence
        self.build_captions()
        self.build_sound_captions()
        self.strip2 = RuleStrip(D.RULES_OVERLAY[0], ['2. IF IT KNOCKS 3 TIMES,', 'NEVER ANSWER.', 'ANSWERING LETS IT IN.'],
                                800, 1.6, 2, [2])
        self.strip4 = RuleStrip(D.RULES_OVERLAY[1], ['4. IF YOU HEAR YOUR OWN', "VOICE, DON'T ANSWER."], 800, -1.4, 4, [0, 1])
        vig = np.asarray(Image.radial_gradient('L').resize((W, H), Image.BILINEAR), np.float32) / 255.0
        self.VIGNETTE = (1 - 0.55 * np.clip((vig - 0.45) / 0.55, 0, 1) ** 1.5)[..., None]
        card_top = CTA_XY[1] - CTA_CARD[1] / 2
        self.UNDER_CARD = np.clip((np.arange(H, dtype=np.float32) - (card_top - 20)) / 60, 0, 1)[:, None, None]
        self.freeze_base = None
        self.label_alpha_s08 = self.s08_label_alpha()
        self.grade = Grade(self.tracks)
        s11 = self.TR['S11']
        lf = FE['knock-1'] - self.SEG['S11']['f0']
        # S11's arrow (B18), laid out on knock-1's frame: from the hall mouth's left part (left of Milo, right of the
        # door frame) up and across, under the knock counter (>= 14 px clear, shakes included) and above the clock, to
        # the bedroom door's new peephole, with a marker circle round the peephole; carried with the slow push (the
        # similarity of the tracked peephole + hall mouth)
        self.s11_ref = {'lf': lf, 'pp': s11['peephole'][lf], 'hm': s11['hallMouth'][lf], 'r': 40,
                        'P': [(602, 578), (470, 470), (300, 410), (234, 340)]}

    # ------------------------------------------------ captions
    def build_captions(self):
        caps = []
        self.asleep_tag = None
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
            # the beat's whole spoken line: a chunk holds across the gaps between its sentences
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
                if len(hits) > 1 and b['id'] not in KEY_WORD_LAST:
                    raise SystemExit(f"{b['id']}: key word {k_!r} appears {len(hits)} times; say which one")
                ci, j, n, col = hits[-1]
                for q in range(n):
                    colour_at[(ci, j + q)] = col
            starts = [onset_frame(words[i0]['start']) for i0, _ in spans]
            for ci, (c, f0, (i0, i1)) in enumerate(zip(chunks, starts, spans)):
                f1 = starts[ci + 1] if ci + 1 < len(starts) else end
                txt = c.upper()
                if spk == 'NARRATOR':  # Part 1's narrator chunks keep '?' and '...' only: a lone full stop goes
                    txt = re.sub(r'(?<!\.)\.$', '', txt)
                parts = [(w, colour_at.get((ci, j), colour)) for j, w in enumerate(txt.split())]
                caps.append({'beat': b['id'], 'speaker': spk, 'text': txt, 'parts': parts, 'italic': italic,
                             'jitter': jitter, 'f0': f0, 'f1': f1, 'word_f': f0, 'word_t': words[i0]['start'],
                             'words': [w['w'] for w in words[i0:i1]], 'late': 0})
            if 'tag' in extras:
                self.asleep_tag = (b['id'], extras['tag'])
        caps.sort(key=lambda c: c['f0'])
        # F4 minimum 8 frames, never popping before its word: (2) hold into the silence after it; (3) push the next
        # chunk back <= 3 frames if it keeps its own 8; (4) else it stays short and the checker lists it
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
        # positions: per beat, or per (beat, segment); a chunk never carries its position into a shot that uses
        # another one (it ends at that cut)
        for c in caps:
            c['pos'] = self.cap_pos(c['beat'], self.seg_of(c['f0'])['id'])
            for s in self.segs:
                if c['f0'] < s['f0'] < c['f1'] and self.cap_pos(c['beat'], s['id']) != c['pos']:
                    c['f1'] = s['f0']; c['cut_end'] = s['id']
                    break
            c['size'] = fit_size(c['parts'], CAP_SIZE, CAP_MAX_W - (8 if c['jitter'] else 0), c['italic'])
        self.caps = caps
        self.asleep_cap = None
        if self.asleep_tag:
            bid, txt = self.asleep_tag
            assert txt == TEXTS['asleep']
            self.asleep_cap = next(c for c in caps if c['beat'] == bid)

    def cap_pos(self, beat, seg_id):
        return CAP_POS.get((beat, seg_id), CAP_POS.get(beat, (540, CAP_Y)))

    def build_sound_captions(self):
        out = []
        spoken = sorted(c['f0'] for c in self.caps)
        for k, (eid, word, size, xy) in enumerate(SOUND_CAPS):
            f0 = self.FE[eid]
            seg = self.seg_of(f0)
            nxt_hit = [self.FE[e] for e, *_ in SOUND_CAPS[k + 1:]][:1]
            f1 = min([f0 + fr(SOUND_HOLD), seg['f1']] + nxt_hit + [f for f in spoken if f > f0])
            if nxt_hit and f1 > nxt_hit[0] - SOUND_GAP and nxt_hit[0] - SOUND_GAP - f0 >= 10:
                f1 = nxt_hit[0] - SOUND_GAP
            out.append({'event': eid, 'text': word, 'size': size, 'pos': xy, 'f0': f0, 'f1': f1,
                        'shake': (16, 12) if eid == BIGGEST else (9, 8), 'counted': True})
        self.sound_caps = out

    # ------------------------------------------------ geometry
    def seg_of(self, fi):
        return next(s for s in self.segs if s['f0'] <= fi < s['f1'])

    def s08_label_alpha(self):
        """S08: Brody's dead phone rises into the label and the tally (B12's phone-up): fade both out over the 4 frames
        before the first frame its box comes within 8 px of either; off to the cut (back on S09's cut)."""
        rows = self.TR['S08']['brodyPhoneBox']
        lab = (W / 2 - 320, LABEL_Y - 20, W / 2 + 320, LABEL_Y + 20)
        tal = (TALLY_XY[0] - 345, TALLY_XY[1] - 20, TALLY_XY[0], TALLY_XY[1] + 20)
        hit = next(lf for lf, b in enumerate(rows) if b and any(
            b[0] - 8 < r[2] and r[0] < b[2] + 8 and b[1] - 8 < r[3] and r[1] < b[3] + 8 for r in (lab, tal)))
        f0 = self.SEG['S08']['f0']
        self.s08_label_off = f0 + hit
        return {f0 + lf: max(0.0, min(1.0, (hit - lf) / 4)) for lf in range(self.SEG['S08']['frames'])}

    def s11_map(self, lf):
        """S11 at local frame lf: reference (knock-1 frame) pixel -> clip pixel, the similarity (scale, rotation,
        translation) that carries the tracked peephole and hall mouth exactly (the camera's slow push)."""
        s11, ref = self.TR['S11'], self.s11_ref
        a0, b0 = complex(*ref['pp']), complex(*ref['hm'])
        a1, b1 = complex(*s11['peephole'][lf]), complex(*s11['hallMouth'][lf])
        z = (b1 - a1) / (b0 - a0)

        def M(p):
            q = a1 + z * (complex(p[0], p[1]) - a0)
            return (q.real, q.imag)
        return M, abs(z)

    def view(self, fi, seg):
        """The source window (x0, y0, w, h) the frame shows: the punch-ins and the frame shakes."""
        zoom, fix = 1.0, (W / 2, H / 2)
        pn, pf = self.PUNCH['punch-nuggets'], self.PUNCH['punch-freeze']
        if seg['id'] == pn['segment'] and pn['frame'] <= fi < pn['to_frame']:
            zoom, fix = pn['zoom'], tuple(pn['fix_px'])
        if seg['id'] == 'FREEZE':
            zoom = 1.0 + (pf['zoom'] - 1) * ease_out((fi - self.f_freeze) / pf['ease_out_frames'])
            fix = tuple(pf['fix_px'])
        cw, ch = W / zoom, H / zoom
        x0, y0 = fix[0] - fix[0] / zoom, fix[1] - fix[1] / zoom
        sx = sy = 0.0
        bump = 1.0
        if seg['kind'] == 'clip':
            for e, (n, px, b) in SHAKES.items():
                k = fi - self.FE[e]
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
    def base_frame(self, seg, lf, dec):
        if seg['kind'] == 'black':
            return None
        if seg['kind'] == 'freeze':
            return self.get_freeze_base().copy()
        im = self.grade.apply(dec.read(), seg['id'], lf)
        if seg['id'] == 'S10':
            self.s10_battery(im, lf)
        return im

    def get_freeze_base(self):
        if self.freeze_base is None:
            s12 = self.SEG['S12']
            lf = s12['frames'] - 1
            self.freeze_base = self.grade.apply(read_frames(EP / s12['clip'], {lf})[lf], 'S12', lf)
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
        if k > 0:  # C4: the B17 hold's dead silence, crushed toward black (overlays and captions are drawn after it)
            img = Image.fromarray((np.asarray(img, np.float32) * (1 - k) + 0.5).astype(np.uint8))
        return img, win

    def crush_at(self, fi):
        """How far frame fi is crushed toward black (0 or up to CRUSH): the B17 hold, ramped in over CRUSH_RAMP frames."""
        f0, f1 = self.crush
        return CRUSH * min(1.0, (fi - f0 + 1) / CRUSH_RAMP) if f0 <= fi < f1 else 0.0

    def s10_battery(self, im, lf):
        """battery-1: the low-battery '1%' on the propped phone's lit screen, warped onto the measured screen quad (S10's
        camera), on its visible upper part (a sneaker hides the rest); only lit screen pixels take it. On all 9 frames
        (F4: no flash under 8 frames); it blinks by dimming to 35% on local frames 3-4. Dies with the phone (BLACK)."""
        quad = [tuple(p) for p in self.TR['S10']['screen'][lf]]
        UW, UH = 400, 560
        ui = Image.new('RGBA', (UW, UH), (0, 0, 0, 0))
        d = ImageDraw.Draw(ui)
        cy, bw, bh = int(UH * 0.36), 120, 56
        bx = UW / 2 - bw / 2 - 50
        d.rounded_rectangle((bx, cy - bh / 2, bx + bw, cy + bh / 2), 10, outline=RED + (255,), width=7)
        d.rectangle((bx + bw, cy - 12, bx + bw + 10, cy + 12), fill=RED + (255,))
        d.rectangle((bx + 12, cy - bh / 2 + 12, bx + 22, cy + bh / 2 - 12), fill=RED + (255,))
        d.text((bx + bw + 24, cy), TEXTS['battery'][1], font=font(64, path=FONT_UI), fill=RED + (255,), anchor='lm')
        k = 0.35 if lf in (3, 4) else 1.0
        warped = ui.transform((W, H), Image.PERSPECTIVE, perspective_coeffs(quad, [(0, 0), (UW, 0), (UW, UH), (0, UH)]),
                              resample=Image.BICUBIC)
        a = np.asarray(warped, np.float32) / 255.0
        b = np.asarray(im, np.float32)
        lit = np.clip((b.mean(axis=2, keepdims=True) - 120) / 40, 0, 1)  # lit screen only (the sneaker stays in front)
        al = a[..., 3:4] * lit * k
        out = b * (1 - al) + a[..., :3] * 255 * al
        im.paste(Image.fromarray(out.clip(0, 255).astype(np.uint8)))

    # ------------------------------------------------ overlays and captions
    def overlays(self, fi, seg, win):
        """The screen overlays and captions of frame fi: (RGBA layer, boxes, texts). A box: (name, kind, group, x0, y0,
        x1, y1, checked) where checked = settled (from its 4th frame; the end card after its 0.32 s bounce)."""
        FE = self.FE
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        boxes, texts = [], []
        sid = seg['id']
        lf = fi - seg['f0']

        def text_at(txt, x, y, align, name, kind, check=True, group=None, alpha=1.0):
            ox = x - (txt.ax if align == 'center' else txt.ink[0] if align == 'left' else txt.ink[2])
            oy = y - txt.ay
            put(ov, with_alpha(txt.img, alpha), ox, oy)
            boxes.append((name, kind, group, ox + txt.ink[0], oy + txt.ink[1], ox + txt.ink[2], oy + txt.ink[3], check))

        # ---- corner clock (F6 status readout, red): '5:59 AM' in the hook; the card's big clock in B03; '3:01 AM';
        # '3:03 AM' from B11 (no flip), off during the B12 punch-in (the name tag sits there); races 3:03 -> 5:58 in
        # B13; '5:59 AM' from knock-1 (a 4-frame flip) to the end
        clock, sq, ca = None, 1.0, 1.0
        pn = self.PUNCH['punch-nuggets']
        if fi < self.f_label0:
            clock = '5:59 AM'
        elif fi < self.f_card_end:
            clock = None
        elif fi < FE['clock-303']:
            clock = '3:01 AM'
            if fi < self.f_corner:  # crossfades in while the card fades out in place
                ca = ease((fi - self.f_card_end + 1) / (self.f_corner - self.f_card_end))
        elif fi < FE['race-start']:
            clock = None if pn['frame'] <= fi < pn['to_frame'] else '3:03 AM'
        elif fi < FE['race-lands']:
            p = (fi - FE['race-start']) / (FE['race-lands'] - FE['race-start'])
            m = int(round(183 + (358 - 183) * ease(p)))
            clock = f'{m // 60}:{m % 60:02d} AM'
        elif fi < FE['knock-1']:
            clock = '5:58 AM'
            sq = {-2: 0.55, -1: 0.15}.get(fi - FE['knock-1'], 1.0)
        else:
            clock = '5:59 AM'
            sq = {0: 0.15, 1: 0.55}.get(fi - FE['knock-1'], 1.0)
        if clock:
            c = text([(clock, RED)], 56, stroke=6, shadow=3)
            cxy = CLOCK_XY_SEG.get(sid, CLOCK_XY)
            im = c.img if sq == 1.0 else c.img.resize((c.img.width, max(1, int(c.img.height * sq))), Image.BILINEAR)
            put(ov, with_alpha(im, ca), cxy[0] - c.ink[0], cxy[1] - c.ay * sq)
            boxes.append(('clock', 'overlay', None, cxy[0], cxy[1] - (c.ay - c.ink[1]) * sq, cxy[0] + c.w,
                          cxy[1] + (c.ink[3] - c.ay) * sq, sq == 1.0 and ca >= 1))
            texts.append(('clock', clock))
        # ---- the 3 HOURS EARLIER card (card-3h)
        if self.f_label0 <= fi < self.f_corner:
            self.draw_card(ov, fi, boxes, texts)
        # ---- top label: fades in over 0.25 s on card-3h; off where Brody's dead phone rises into it (S08), in S12 (the
        # peephole sits under it) and on the freeze
        la = 0.0
        if self.f_label0 <= fi < self.f_freeze and sid != 'S12':
            la = min(1.0, (fi - self.f_label0 + 1) / (0.25 * FPS))
            if sid == 'S08':
                la *= self.label_alpha_s08[fi]
        if la > 0:
            text_at(text(LABEL_TEXT, 38, stroke=5, shadow=3), W / 2, LABEL_Y, 'center', 'label', 'overlay', check=la >= 1,
                    alpha=la)
            texts.append(('label', LABEL_TEXT))
        # ---- corner tally: 1 from card-3h, 2 when the stamp lands; off with the label in S08; off on the freeze (C5,
        # with the top label and the captions: the creator's decision at the rough cut; the clock stays)
        ta = 0.0
        if self.f_label0 <= fi < self.f_freeze:
            ta = min(1.0, (fi - self.f_label0 + 1) / (0.25 * FPS))
            if sid == 'S08':
                ta *= self.label_alpha_s08[fi]
        if ta > 0:
            n = 2 if fi >= self.f_land else 1
            s = 1 + 0.3 * max(0.0, 1 - (fi - self.f_land) / 6) if fi >= self.f_land else 1.0
            txt = TEXTS['tally2'] if n == 2 else TEXTS['tally1']
            text_at(text([(txt, RED)], 38 * s, stroke=5, shadow=3), *TALLY_XY, 'right', 'tally', 'overlay',
                    check=s == 1.0 and ta >= 1, alpha=ta)
            texts.append(('tally', txt))
        # ---- the rule strips (B05: strip 2 and its circle; B10: strip 4 and its circle)
        if FE['strip-2-in'] <= fi < FE['strip-2-out'] + fr(0.24):
            k_in = ease_out((fi - FE['strip-2-in'] + 1) / (0.24 * FPS))
            k_out = ease((fi - FE['strip-2-out'] + 1) / (0.24 * FPS)) if fi >= FE['strip-2-out'] else 0.0
            cp = ease_out((fi - FE['circle-rule2'] + 1) / (0.4 * FPS)) if fi >= FE['circle-rule2'] else 0.0
            self.draw_strip(ov, self.strip2, cp, (1 - k_in) + k_out, boxes, 'rule strip 2',
                            fi - FE['strip-2-in'] >= 8 and k_out == 0)
            texts.append(('rule strip 2', self.strip2.text))
        if FE['strip-4-in'] <= fi < self.SEG['S04c']['f1']:
            k_in = ease_out((fi - FE['strip-4-in'] + 1) / (0.24 * FPS))
            cp = ease_out((fi - FE['circle-rule4'] + 1) / (0.4 * FPS)) if fi >= FE['circle-rule4'] else 0.0
            self.draw_strip(ov, self.strip4, cp, 1 - k_in, boxes, 'rule strip 4', fi - FE['strip-4-in'] >= 8)
            texts.append(('rule strip 4', self.strip4.text))
        # ---- B06: the door-to-door marker (S05, tracked through the pan)
        if sid == 'S05' and FE['circle-front-door'] <= fi < FE['arrow-gone']:
            self.draw_s05_marker(ov, fi, lf, boxes)
        # ---- the battery icon (B11-B13): by the propped phone in S08 (moves with the punch-in), by the phone in S09
        if FE['clock-303'] <= fi < FE['battery-1']:
            self.draw_battery(ov, fi, sid, win, boxes, texts)
        # ---- name tag (punch-nuggets) above Brody's head on the punched frame
        if sid == 'S08' and pn['frame'] <= fi < pn['to_frame']:
            self.draw_name_tag(ov, fi, lf, win, boxes, texts)
        # ---- the stamp RULE 4: BROKEN (slam, hold, fly into the tally)
        if self.f_stamp <= fi < self.f_land:
            self.draw_stamp(ov, fi, boxes, texts)
        # ---- B18: the knock counter (top centre, one dot per knock, the third bigger and red), S11's arrow + circle
        if self.f_counter0 <= fi < self.f_counter1:
            filled = [FE['knock-1'], FE['knock-2'], FE['knock-3']]
            for i in range(3):
                x = W / 2 + (i - 1) * 92
                r0 = 31 if i == 2 else 25
                if fi >= filled[i]:
                    r = r0 * (1 + 0.45 * max(0.0, 1 - (fi - filled[i]) / 4.5))
                    d.ellipse((x - r, COUNTER_Y - r, x + r, COUNTER_Y + r), fill=(RED if i == 2 else WHITE) + (255,),
                              outline=(0, 0, 0, 255), width=5)
                else:
                    d.ellipse((x - 25, COUNTER_Y - 25, x + 25, COUNTER_Y + 25), fill=(0, 0, 0, 90), outline=WHITE + (255,), width=6)
            settled = all(fi - f >= 3 or fi < f for f in filled)
            rr = 31 if fi >= filled[2] else 25
            boxes.append(('knock counter', 'overlay', None, W / 2 - 92 - 25, COUNTER_Y - rr, W / 2 + 92 + rr, COUNTER_Y + rr, settled))
        if sid == 'S11' and fi >= FE['knock-1']:
            self.draw_s11_marker(ov, fi, lf, win, boxes)
        # ---- sound captions (F5)
        for c in self.sound_caps:
            if c['f0'] <= fi < c['f1']:
                k = fi - c['f0']
                s = 1 + 0.12 * max(0.0, 1 - k / 3)
                px, n = c['shake']
                amp = px * max(0.0, 1 - k / n)
                jx, jy = amp * math.sin(fi * 2.7), amp * math.cos(fi * 2.3)
                text_at(text([(c['text'], RED)], c['size'] * s, stroke=12, shadow=6), c['pos'][0] + jx, c['pos'][1] + jy,
                        'center', f"{c['event']} {c['text']}", 'sound', check=k >= 3)
                texts.append(('sound', c['text']))
        # ---- the freeze (C5): the red circle round the peephole, tracking the punch-in; the end card (F6)
        if seg['kind'] == 'freeze':
            self.draw_freeze(ov, fi, win, boxes, texts)
        # ---- spoken captions (F2-F4); the beats before the freeze end before it, so only B20's (under the card) show
        for c in self.caps:
            if c['f0'] <= fi < c['f1']:
                age = fi - c['f0']
                pop = POP[age] if age < len(POP) else 1.0
                jx, jy = JITTER[(fi // 2) % 4] if c['jitter'] else (0, 0)
                text_at(text(c['parts'], c['size'] * pop, c['italic']), c['pos'][0] + jx, c['pos'][1] + jy, 'center',
                        f"{c['beat']} {c['text']}", 'caption', check=age >= 3)
                texts.append(('caption', c['text']))
                if c is self.asleep_cap:  # B16: '(ASLEEP)', small white italic, above Brody's green caption
                    tc = text(c['parts'], c['size'], c['italic'])
                    tg = text([(TEXTS['asleep'], WHITE)], 50 * pop, True, stroke=6, shadow=3)
                    cap_top = c['pos'][1] - (tc.ay - tc.ink[1])
                    text_at(tg, c['pos'][0], cap_top - 18 - (tg.ink[3] - tg.ay), 'center', 'asleep tag', 'overlay', check=age >= 3)
                    texts.append(('asleep tag', TEXTS['asleep']))
        return ov, boxes, texts

    # ---- pieces
    def draw_card(self, ov, fi, boxes, texts):
        """card-3h: a big clock face (red rim) whose hands spin back 5:59 -> 3:01 over 0.6 s, '3 HOURS EARLIER' under
        it; held 1.0 s; then the card shrinks a little in place and fades out (0.27 s) while the corner clock fades in
        (a crossfade: the card never travels over Brody's head)."""
        k = fi - self.f_label0
        cx, cy, R = CARD_CLOCK
        s_in = bounce(k / FPS, 0.25)
        mins = (5 * 60 + 59) - ease((k - 2) / 18) * 178
        alpha_txt = alpha_clk = 1.0
        if fi >= self.f_card_end:
            m = ease((fi - self.f_card_end + 1) / (self.f_corner - self.f_card_end))
            s_in = 1 - 0.25 * m
            alpha_txt = alpha_clk = 1 - m
        r = R * s_in
        S = 3
        n = int(2 * r + 40)
        can = Image.new('RGBA', (n * S, n * S), (0, 0, 0, 0))
        dd = ImageDraw.Draw(can)
        c0, rr = n * S / 2, r * S
        dd.ellipse((c0 - rr + 4 * S, c0 - rr + 6 * S, c0 + rr + 4 * S, c0 + rr + 6 * S), fill=(0, 0, 0, 110))
        dd.ellipse((c0 - rr, c0 - rr, c0 + rr, c0 + rr), fill=(0, 0, 0, 255))
        rf = rr - 7 * S * s_in
        dd.ellipse((c0 - rf, c0 - rf, c0 + rf, c0 + rf), fill=RED + (255,))
        rw = rf - 6 * S * s_in
        dd.ellipse((c0 - rw, c0 - rw, c0 + rw, c0 + rw), fill=(244, 244, 240, 255))
        for h in range(12):
            a = math.radians(h * 30)
            r1, r2 = rw * (0.80 if h % 3 else 0.70), rw * 0.92
            dd.line([(c0 + r1 * math.sin(a), c0 - r1 * math.cos(a)), (c0 + r2 * math.sin(a), c0 - r2 * math.cos(a))],
                    fill=(20, 20, 24, 255), width=max(1, int((7 if h % 3 == 0 else 4) * S * s_in)))
        for ang, ln, wd in ((math.radians((mins / 60.0 % 12) * 30), 0.52, 11), (math.radians((mins % 60) * 6), 0.80, 7)):
            dd.line([(c0, c0), (c0 + rw * ln * math.sin(ang), c0 - rw * ln * math.cos(ang))], fill=(20, 20, 24, 255),
                    width=max(1, int(wd * S * s_in)))
        rc = 9 * S * s_in
        dd.ellipse((c0 - rc, c0 - rc, c0 + rc, c0 + rc), fill=RED + (255,))
        im = with_alpha(can.resize((n, n), Image.LANCZOS), alpha_clk)
        put(ov, im, cx - n / 2, cy - n / 2)
        settled = 3 <= k and fi < self.f_card_end
        boxes.append(('card clock', 'overlay', 'card', cx - r, cy - r, cx + r, cy + r, settled))
        if alpha_txt > 0:
            sz = fit_size([(TEXTS['card'], WHITE)], CAP_SIZE, CAP_MAX_W)
            tt = text([(TEXTS['card'], WHITE)], sz * (s_in if fi < self.f_card_end else 1.0))
            ox, oy = CARD_CLOCK[0] - tt.ax, CARD_TEXT_Y - tt.ay
            put(ov, with_alpha(tt.img, alpha_txt), ox, oy)
            boxes.append(('card text', 'overlay', 'card', ox + tt.ink[0], oy + tt.ink[1], ox + tt.ink[2], oy + tt.ink[3], settled))
            texts.append(('card', TEXTS['card']))

    def draw_strip(self, ov, strip, circle_p, slide, boxes, name, check):
        """A rule strip resting centred on x 500 (the safe zone's centre), its ink top at STRIP_TOP; slides in from
        (and out to) the right."""
        im = strip.image(circle_p)
        rest = strip.image(0.0)
        bb0 = rest.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        x = 500 - (bb0[0] + bb0[2]) / 2 + slide * W
        y = STRIP_TOP - bb0[1]
        put(ov, im, x, y)
        bb = ink_box(im, x, y, thr=40)
        if bb:
            boxes.append((name, 'overlay', None) + tuple(float(v) for v in bb) + (check,))

    def draw_s05_marker(self, ov, fi, lf, boxes):
        """B06: a red marker circle on the front door (its knob) on 'switched', an arc through the air (above the
        chord, never along the floor) drawn to the open closet leaf, a second circle on the leaf when it lands; all
        tracked on the doors through the pan (S05-track.json), fading before the front circle would leave the safe zone."""
        FE, s05 = self.FE, self.TR['S05']
        fk, lc = s05['frontKnob'][lf], s05['leafCircle'][lf]
        alpha = 1 - max(0.0, min(1.0, (fi - (self.SEG['S05']['f0'] + s05['fade_from'])) / 4))
        if alpha <= 0:
            return
        k0 = fi - FE['circle-front-door']
        r1, r2 = 58, 64
        strokes = [loop_points(fk[0], fk[1], r1, r1 * 1.08, ease_out((k0 + 1) / 5), start=1.1 * math.pi)]
        a, b = np.array(fk, float), np.array(lc, float)
        L = np.linalg.norm(b - a)
        u = (b - a) / L
        nrm = np.array([u[1], -u[0]])
        if nrm[1] > 0:
            nrm = -nrm
        p0, p2 = a + u * (r1 + 10) + nrm * 6, b - u * (r2 + 12)
        p1 = (p0 + p2) / 2 + nrm * 0.28 * L
        pa = ease((k0 + 1) / (FE['circle-closet'] - FE['circle-front-door']))
        pts = bezier([p0, p1, p2], 60)
        arc = pts[:max(2, int(len(pts) * pa))]
        strokes.append(arc)
        (xa, ya), (xb, yb) = arc[-2], arc[-1]
        heads = [((xb, yb), math.atan2(yb - ya, xb - xa))]
        if fi >= FE['circle-closet']:
            strokes.append(loop_points(lc[0], lc[1], r2, r2 * 1.1, ease_out((fi - FE['circle-closet'] + 1) / 5), start=0.6 * math.pi))
        bb = draw_marker(ov, strokes, alpha=alpha, heads=heads)
        if bb:  # recorded as the ink's chunk boxes (one element, group 'marker')
            for i, b in enumerate(marker_boxes(strokes, heads)):
                boxes.append((f'door-to-door arrow [{i}]', 'overlay', 'marker') + tuple(float(v) for v in b) +
                             (k0 >= 3 and alpha >= 1,))

    def draw_s11_marker(self, ov, fi, lf, win, boxes):
        """knock-1: the arrow from the hall mouth to the bedroom door (drawn over 9 frames), then a circle round the new
        peephole (6 frames); held to the cut (gone at knock-3's cut to S01b)."""
        ref = self.s11_ref
        M, s = self.s11_map(lf)
        sc = lambda p: self.to_screen(win, M(p))  # noqa: E731
        k = fi - self.FE['knock-1']
        pts = [sc(p) for p in bezier(ref['P'], 70)]
        arc = pts[:max(2, int(len(pts) * ease((k + 1) / 9)))]
        (xa, ya), (xb, yb) = arc[-2], arc[-1]
        strokes, heads = [arc], [((xb, yb), math.atan2(yb - ya, xb - xa))]
        st = sc(ref['P'][0])
        dots = [(st[0], st[1], 8)]
        if k >= 8:
            pc = sc(ref['pp'])
            z = W / win[2] * s
            strokes.append(loop_points(pc[0], pc[1], ref['r'] * z, ref['r'] * z * 1.05, ease_out((k - 7) / 6), start=0.2 * math.pi))
        draw_marker(ov, strokes, heads=heads, dots=dots)
        for i, b in enumerate(marker_boxes(strokes, heads, dots)):  # the ink's chunk boxes (one element, group 'marker')
            boxes.append((f'bedroom-door arrow [{i}]', 'overlay', 'marker') + tuple(float(v) for v in b) + (k >= 14,))

    def draw_battery(self, ov, fi, sid, win, boxes, texts):
        """B11-B13: '61%' by the propped phone (S08, moved with the punch-in), racing to '1%' (red at <= 20%) in S09."""
        FE = self.FE
        if fi < FE['race-start']:
            pct = 61
        elif fi < FE['race-lands']:
            p = (fi - FE['race-start']) / (FE['race-lands'] - FE['race-start'])
            pct = int(round(61 - 60 * ease(p)))
        else:
            pct = 1
        col, fillc = (RED, RED) if pct <= 20 else (WHITE, GREEN)
        ax, ay = self.to_screen(win, self.TR[sid]['batteryAnchor'])  # the icon's left middle, beside the phone
        S, bw, bh = 2, 60, 30
        tx = text([(f'{pct}%', col)], 36, stroke=5, shadow=3, path=FONT_UI)
        can = Image.new('RGBA', ((bw + 28) * S, (bh + 24) * S), (0, 0, 0, 0))
        dd = ImageDraw.Draw(can)
        o = 6 * S
        dd.rounded_rectangle((o, o, o + bw * S, o + bh * S), 7 * S, fill=(0, 0, 0, 150), outline=(0, 0, 0, 255), width=7 * S)
        dd.rounded_rectangle((o + 2 * S, o + 2 * S, o + bw * S - 2 * S, o + bh * S - 2 * S), 6 * S, outline=WHITE + (255,), width=3 * S)
        dd.rectangle((o + bw * S, o + 9 * S, o + bw * S + 6 * S, o + bh * S - 9 * S), fill=WHITE + (255,), outline=(0, 0, 0, 255), width=S)
        fw = max(4, int((bw - 12) * pct / 100))
        dd.rectangle((o + 6 * S, o + 6 * S, o + 6 * S + fw * S, o + bh * S - 6 * S), fill=fillc + (255,))
        icon = can.resize((bw + 28, bh + 24), Image.LANCZOS)
        put(ov, icon, ax - 6, ay - bh / 2 - 6)
        ib = ink_box(icon, ax - 6, ay - bh / 2 - 6)
        ox = ax + bw + 18 - tx.ink[0]
        put(ov, tx.img, ox, ay - tx.ay)
        bb = (ib[0], min(ib[1], ay - tx.ay + tx.ink[1]), ox + tx.ink[2], max(ib[3], ay - tx.ay + tx.ink[3]))
        boxes.append(('battery icon', 'overlay', None) + tuple(float(v) for v in bb) + (True,))
        texts.append(('battery', f'{pct}%'))

    def draw_name_tag(self, ov, fi, lf, win, boxes, texts):
        """punch-nuggets: above Brody's head on the punched frame (his measured head box mapped through the punch), the
        arrow down to his beanie; right edge <= 920 even in the 0.3 s bounce (F6)."""
        hb = self.TR['S08']['brodyHeadBox'][lf]
        (hx0, hy0), (hx1, _) = self.to_screen(win, hb[:2]), self.to_screen(win, hb[2:])
        tag = self.name_tag()
        age = (fi - self.PUNCH['punch-nuggets']['frame']) / FPS
        s = bounce(age, 0.3)
        im = tag.resize((max(1, int(tag.width * s)), max(1, int(tag.height * s))), Image.BICUBIC)
        tip = ((hx0 + hx1) / 2, hy0 - 6)
        ox = min(tip[0] - im.width / 2, SAFE[2] - im.width)
        oy = tip[1] - im.height
        put(ov, im, ox, oy)
        boxes.append(('name tag', 'overlay', None, ox, oy, ox + im.width, oy + im.height, age >= 0.3))
        texts.append(('name tag', TEXTS['tag']))

    def name_tag(self):
        if not hasattr(self, '_tag'):
            bw, bh, arrow = TAG
            tag = Image.new('RGBA', (bw, bh + arrow), (0, 0, 0, 0))
            dt = ImageDraw.Draw(tag)
            dt.rounded_rectangle((0, 0, bw - 1, bh - 1), 20, fill=(0, 0, 0, 204), outline=GREEN + (255,), width=3)
            dt.polygon([(bw / 2 - 22, bh - 2), (bw / 2 + 22, bh - 2), (bw / 2, bh + arrow - 1)], fill=GREEN + (255,),
                       outline=(0, 0, 0, 255))
            name, rest = TEXTS['tag'].split(' - ')  # 'BRODY', a short rule for the dash, 'SURVIVAL', 'SKILLS: -1'
            l2, l3 = rest.split(' ', 1)
            sz = 36
            while sz > 20 and max(font(sz).getlength(x) for x in (l2, l3)) > bw - 24:
                sz -= 1
            dt.text((bw / 2, 33), name, font=font(42), fill=GREEN, anchor='mm')
            dt.line([(bw / 2 - 16, 61), (bw / 2 + 16, 61)], fill=GREEN, width=4)
            dt.text((bw / 2, 87), l2, font=font(sz), fill=GREEN, anchor='mm')
            dt.text((bw / 2, 119), l3, font=font(sz), fill=GREEN, anchor='mm')
            self._tag = tag
        return self._tag

    def draw_stamp(self, ov, fi, boxes, texts):
        """F6 stamp: slams in 170% -> 100% in 0.13 s, tilted -8 deg, at 66%, growing up from its resting bottom edge;
        rests 0.5 s; flies into the corner tally in 0.27 s (the tally then ticks to 2 with a pop)."""
        stamp = Image.new('RGBA', (712, 136), (0, 0, 0, 0))
        sd = ImageDraw.Draw(stamp)
        sd.rounded_rectangle((7, 7, 705, 129), 18, outline=RED + (240,), width=12)
        sz = 96
        while font(sz).getlength(TEXTS['stamp']) > 640:
            sz -= 1
        sd.text((356, 70), TEXTS['stamp'], font=font(sz), fill=RED + (240,), anchor='mm')
        s = 1.7 - 0.7 * ease_out((fi - self.f_stamp) / FPS / 0.13)
        m = ease((fi - self.f_fly0) / (self.f_land - self.f_fly0)) if fi >= self.f_fly0 else 0.0
        tally = text([(TEXTS['tally1'], RED)], 38, stroke=5, shadow=3)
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
        s = bounce(age, 0.32) * (1 + (0.012 * math.sin(2 * math.pi * 1.25 * (age - 0.32)) if age > 0.32 else 0))
        settled = age >= 0.32
        cxy = self.to_screen(win, self.tl['circle_xy'])  # C5: r 46, 6 px, round the peephole, tracking the punch-in
        r = 46
        d.line([(cxy[0] + r * math.cos(a), cxy[1] + r * math.sin(a)) for a in np.linspace(0, 2 * np.pi, 121)],
               fill=RED + (255,), width=6, joint='curve')
        boxes.append(('freeze circle', 'overlay', None, cxy[0] - r - 3, cxy[1] - r - 3, cxy[0] + r + 3, cxy[1] + r + 3,
                      fi - self.f_freeze >= 8))
        (cx, cy), (cw_, ch_) = CTA_XY, (CTA_CARD[0] * s, CTA_CARD[1] * s)
        d.rounded_rectangle((cx - cw_ / 2, cy - ch_ / 2, cx + cw_ / 2, cy + ch_ / 2), int(44 * s), fill=(0, 0, 0, 150),
                            outline=(255, 255, 255, 70), width=3)
        boxes.append(('end card', 'endcard', 'endcard', cx - cw_ / 2, cy - ch_ / 2, cx + cw_ / 2, cy + ch_ / 2, settled))
        hb = 1 + (0.12 * max(0.0, math.sin(2 * math.pi * 1.25 * (age - 0.32))) ** 4 if age > 0.32 else 0)
        hs = int(96 * s * hb)
        put(ov, heart(max(8, hs)), cx - hs / 2, cy - 210 * s - hs / 2)
        boxes.append(('heart', 'endcard', 'endcard', cx - hs / 2, cy - 210 * s - hs / 2, cx + hs / 2, cy - 210 * s + hs / 2, settled))
        goal, likes, eq = CTA_LINES.split(' ', 2)  # '1K', 'LIKES', '= PART 3'
        for nm, parts, dy in (('CTA 1', [(goal, YELLOW), (likes, WHITE)], -22), ('CTA 2', [(eq, WHITE)], 172)):
            tt = text(parts, CTA_SIZE * s, stroke=12, shadow=6)
            ox, oy = cx - tt.ax, cy + dy * s - tt.ay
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
                img, win = self.picture(fi, seg, self.base_frame(seg, lf, dec))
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
                         **({'ends_at_cut_to': c['cut_end']} if c.get('cut_end') else {})})
        for c in self.sound_caps:
            first = [b for b in per_frame.get(c['f0'] + 3, []) if b[0] == f"{c['event']} {c['text']}"]
            caps.append({'beat': self.EVT[c['event']]['beat'], 'speaker': None, 'kind': 'sound', 'event': c['event'],
                         'text': c['text'], 'colours': [HEX(RED)],
                         'style': {'size_px': c['size'], 'centre': list(c['pos']), 'stroke': 12, 'shadow': 6,
                                   'shake_px_frames': list(c['shake'])},
                         'first_frame': c['f0'], 'last_frame': c['f1'] - 1, 't0': round(c['f0'] / FPS, 3),
                         't1': round(c['f1'] / FPS, 3), 'event_frame': self.FE[c['event']], 'counted': c['counted'],
                         'box': [round(v) for v in first[0][3:7]] if first else None})
        caps.sort(key=lambda c: c['first_frame'])
        (EP / 'edit' / 'captions.json').write_text(json.dumps({
            'how': 'Every caption chunk the edit puts on screen (src/edit.py, story v2): spoken chunks (F2-F4: from beats.json '
                   "'captions' and audio/word_times.json; each pops on the frame that contains its first word's onset, "
                   'floor(onset*30), never earlier) and the sound captions (F5). Frames are inclusive; box = the settled '
                   'ink box (fill + stroke) at 1080x1920 on its 4th frame; centre = (x, capitals y).',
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
        events = [{'event': e['id'], 'frame': e['frame'], 'segment': e['segment'],
                   'visual': EVENT_VISUAL.get(e['id']) or KNOCK_VISUAL[e['id']]}
                  for e in self.tl['events'] if e['edit_only'] or e['id'] in KNOCK_VISUAL]
        (EP / 'edit' / 'overlays.json').write_text(json.dumps({
            'how': 'Every screen-overlay and caption box the edit draws (src/edit.py, story v2), per run of frames with the same '
                   'box (frames inclusive). kind: caption | sound | overlay | endcard; checked = settled (from its 4th frame; the '
                   "end card after its 0.32 s bounce; the stamp only while it rests). The marker drawings (group 'marker': "
                   "'door-to-door arrow [i]', 'bedroom-door arrow [i]') are recorded as chunk boxes of their ink, so a curved "
                   "arrow is not one big box over things it never touches. 'texts' = every overlay text drawn, per "
                   "run of frames. 'events' = each edit_only event (and the '(edit)' parts of the knocks) with the element(s) "
                   "that show it on its frame. 'picture' = the picture-level effects (punch-ins, shakes, grade, black, freeze).",
            'fps': FPS, 'safe_zone': list(SAFE), 'boxes': boxes, 'texts': texts, 'events': events,
            'layout': {'caption_positions': {(k if isinstance(k, str) else '/'.join(k)): v for k, v in CAP_POS.items()},
                       'clock': CLOCK_XY, 'clock_per_segment': CLOCK_XY_SEG, 'sound_captions': SOUND_CAPS,
                       's08_label_tally_off_from': self.s08_label_off, 's11_arrow_ref': self.s11_ref},
            'picture': {'punch_ins': self.tl['punch_ins'],
                        'shakes': {e: {'frame': self.FE[e], 'frames': n, 'px': px, 'bump': b} for e, (n, px, b) in SHAKES.items()},
                        'grade': Grade.NOTE, 'black': [self.SEG['BLACK']['f0'], self.SEG['BLACK']['f1'] - 1],
                        'freeze': [self.f_freeze, self.N - 1], 'cta_darken_from': self.f_cta,
                        'crush': {'frames': [self.crush[0], self.crush[1] - 1], 'amount': CRUSH, 'ramp_frames': CRUSH_RAMP,
                                  'factor': {str(f): round(1 - self.crush_at(f), 4) for f in range(*self.crush)},
                                  'why': "C4: B17's scripted hold ('Then silence (the hold)'), the mix's measured silence "
                                         "(edit/sound_cues.json) to knock-1, which releases it"}},
        }, indent=1))
        print(f'wrote edit/captions.json ({len(caps)} chunks) and edit/overlays.json ({len(boxes)} box runs, {len(texts)} text runs)')


# ----------------------------------------------------------------------------- tracks (edit/tracks.json)
def build_tracks():
    """edit/tracks.json (v2) from the scene-camera measurements (render/track/<SEG>.json, src/track.js) and
    storyboard/anim/S05-track.json, plus two image checks (S08's light pool, S12's brass)."""
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    SEG = {s['id']: s for s in tl['segments']}
    R = {p.stem: json.loads(p.read_text())['rows'] for p in sorted((EP / 'render' / 'track').glob('*.json'))}
    rnd = lambda v: None if v is None else [round(x, 1) for x in v]  # noqa: E731
    col = lambda sid, k: [rnd(r.get(k)) for r in R[sid]]  # noqa: E731
    out = {'version': 2, 'fps': FPS, 'size': [W, H], 'segments': {}, 'faces': {}, 'keep_clear': []}
    ev = {e['id']: e for e in tl['events']}
    # S05: the front door's knob and a point on the open closet leaf (S05-track.json, the clip camera's own maths); the
    # B06 marker fades once its front circle (r 58) would leave the safe zone
    s05 = json.loads((EP / 'storyboard' / 'anim' / 'S05-track.json').read_text())
    rows = s05['frames'] if isinstance(s05['frames'], list) else s05['rows']
    fk, lc = [r['frontKnob'] for r in rows], [r['leafCircle'] for r in rows]
    lf0 = ev['circle-front-door']['local_frame']
    fade = next(lf for lf in range(lf0, len(fk)) if fk[lf][0] - 58 - 10 < SAFE[0])
    out['segments']['S05'] = {'frontKnob': fk, 'leafCircle': lc, 'fade_from': fade - 4, 'source': 'storyboard/anim/S05-track.json'}
    # S08: the propped phone (static camera), its light pool on the floor (image), Brody's dead phone and head
    s08 = R['S08']
    pb = s08[0]['propPhoneBox']
    a = np.asarray(read_frames(EP / 'render' / 'clips' / 'S08.mp4', {10})[10], np.float32).mean(axis=2)
    x0 = int(pb[0]) - 60
    sub = a[int(pb[3]) + 4:int(pb[3]) + 220, x0:int(pb[2]) + 60]
    ys, xs = np.nonzero(sub > 70)
    pool = [x0 + int(xs.min()), int(pb[3]) + 4 + int(ys.min()), x0 + int(xs.max()), int(pb[3]) + 4 + int(ys.max())]
    out['segments']['S08'] = {'propPhoneBox': pb, 'propScreenMid': s08[0].get('propScreenMid'), 'poolBox_image': pool,
                              'brodyPhoneBox': col('S08', 'brodyPhoneBox'), 'brodyHeadBox': col('S08', 'brodyHeadBox'),
                              'batteryAnchor': [pb[2] + 22, (pb[1] + pb[3]) / 2 - 30]}
    out['keep_clear'].append({'name': 'S08 light pool', 'segment': 'S08', 'box': pool, 'punch': 'punch-nuggets'})
    p9 = R['S09'][0]['propPhoneBox']
    out['segments']['S09'] = {'propPhoneBox': p9, 'batteryAnchor': [p9[2] + 12, (p9[1] + p9[3]) / 2]}
    out['segments']['S10'] = {'screen': [r['propScreen'] for r in R['S10']]}
    out['segments']['S11'] = {k: col('S11', src) for k, src in (('peephole', 'bedroomPeephole'), ('knob', 'bedroomKnob'),
                                                                ('leafBox', 'bedroomLeafBox'), ('hallMouth', 'hallMouth'),
                                                                ('brodyHeadBox', 'brodyHeadBox'), ('miloHeadBox', 'miloHeadBox'))}
    out['segments']['S11']['peepholeOn'] = [bool(r.get('bedroomPeepholeOn')) for r in R['S11']]
    out['segments']['S01b'] = {'peephole': col('S01b', 'bedroomPeephole')}
    # S12 + the freeze: the peephole and knob from the camera; the brass measured on the last frame's pixels
    lf = SEG['S12']['frames'] - 1
    a = np.asarray(read_frames(EP / 'render' / 'clips' / 'S12.mp4', {lf})[lf], np.float32)
    cx, cy = [int(v) for v in tl['circle_xy']]
    win = a[cy - 40:cy + 40, cx - 40:cx + 40]
    ys, xs = np.nonzero((win[..., 0] - win[..., 2] > 25) & (win[..., 0] > 70))
    brass = [round(cx - 40 + float(xs.mean()), 1), round(cy - 40 + float(ys.mean()), 1)] if len(xs) else None
    pf = next(p for p in tl['punch_ins'] if p['id'] == 'punch-freeze')
    z, (fx, fy) = pf['zoom'], pf['fix_px']
    after = [round(fx + (tl['circle_xy'][0] - fx) * z, 1), round(fy + (tl['circle_xy'][1] - fy) * z, 1)]
    out['segments']['S12'] = {'peephole_camera': rnd(R['S12'][-1]['bedroomPeephole']), 'knob_camera': rnd(R['S12'][-1]['bedroomKnob']),
                              'brass_image_centroid': brass, 'brass_pixels': int(len(xs)), 'circle_xy_timeline': tl['circle_xy'],
                              'circle_after_punch': after, 'circle_after_punch_timeline': pf['circle_after_punch_px'],
                              'brodyHeadBox': col('S12', 'brodyHeadBox')}
    # S12 shows the back of Brody's head (no face decal, so not in faces): his head and beanie are, with the wristband,
    # what shows the hand on the knob is his; captions and overlays keep off it in S12 and on the freeze (its last
    # frame, through the freeze punch-in)
    out['keep_clear'].append({'name': 'S12 Brody head (back)', 'segment': 'S12', 'per_frame': 'segments.S12.brodyHeadBox',
                              'kind': 'head', 'freeze': True})
    # visible faces (the grade leaves them alone; captions and overlays keep off them)
    FACES = {'S02': ['brody', 'milo'], 'S06': ['brody', 'milo'], 'S07': ['milo'], 'S08': ['brody', 'milo'],
             'S09': ['brody', 'milo'], 'S11': ['brody'], 'S13a': ['milo'], 'S13b': ['milo']}
    for sid, who in FACES.items():
        out['faces'][sid] = {}
        for w_ in who:
            bx = col(sid, w_ + 'HeadBox')
            if sid == 'S11':  # from his sit-up on, the camera sees the back of Brody's head (no face decal)
                bx = [b if i < 298 else None for i, b in enumerate(bx)]
            out['faces'][sid][w_] = bx
    # S13a/S13b: Milo's hands (keep clear): the lower 190 px of his two arm boxes (the hands, rising to the clamp)
    for sid in ('S13a', 'S13b'):
        hands = []
        for r in R[sid]:
            bl, br = r['miloArmLBox'], r['miloArmRBox']
            hands.append([min(bl[0], br[0]), min(bl[3], br[3]) - 190, max(bl[2], br[2]), max(bl[3], br[3])])
        out['segments'][sid] = {'handsBox': hands, 'miloHeadBox': col(sid, 'miloHeadBox')}
        out['keep_clear'].append({'name': f'{sid} Milo hands', 'segment': sid, 'per_frame': f'segments.{sid}.handsBox'})
    out['how'] = (
        "Part 2 v2 tracked positions (pixels at 1080x1920, origin top-left; segment-local frames). Measured, not guessed: "
        "src/track.js loads each shot's own scene module in headless Chromium exactly as render_timeline.py does, steps it "
        "with its own update(t) to every frame and projects world points with the module's own camera (src/track_page.js; "
        "heads and arms = every mesh vertex projected, so their boxes are tight). S05 comes from "
        "storyboard/anim/S05-track.json (the same camera maths, step 4). Two image checks: S08's light pool (pixels brighter "
        "than 70 under the phone on S08 f10) and the brass of S12's last frame (warm-pixel centroid near circle_xy). S08's "
        "punch-in: the edit maps every S08 point through the 1.2x window about (468, 444) (x' = 468 + (x - 468) * 1.2). The "
        "freeze circle: circle_xy from the timeline, mapped through the 1.045x punch about (500, 165). faces = head boxes of "
        "visible face decals (S11: Brody until his sit-up; S12 and S03 show backs of heads). keep_clear adds S12's back of "
        "Brody's head (segments.S12.brodyHeadBox, kind 'head': no caption or overlay on it, in S12 and on the freeze through "
        "its punch-in). batteryAnchor = the battery icon's left middle beside each phone. Local three.js render data, not AI output.")
    (EP / 'edit' / 'tracks.json').write_text(json.dumps(out, separators=(',', ':')))
    print(f"wrote edit/tracks.json: pool {pool}, S12 brass {brass} ({len(xs)} px) vs circle_xy {tl['circle_xy']} -> "
          f"{after} after the punch, S05 marker fades from lf {fade - 4}")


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
