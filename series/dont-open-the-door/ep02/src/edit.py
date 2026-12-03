#!/usr/bin/env python3
"""Part 2 ("Your Own Voice"): the picture edit (VIDEO_RULES step 5, Parts C4, C5, F).

The 24 frame-exact clips of edit/timeline.json plus the 4.7 s freeze, with every edit-level effect (punch-ins, frame
shakes, the dead-silence crush, the freeze and end card), the tracked in-world overlays (the rules note on the fridge
paper, the made-up call screen on the phone), the captions (F2-F4), the sound captions (F5) and the screen overlays
(F6). Writes the picture master (no sound; src/export.py muxes it with final/mix.wav):

    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py                  # render/picture.mp4 + edit/*.json
    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py --range 36 38.5  # preview render/preview/edit-36.00-38.50.mp4 (540x960)
    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py --frames 7.95,40.93 [--fi 1576] [--out-dir DIR]  # full-res PNGs
    .venv/bin/python series/dont-open-the-door/ep02/src/edit.py --layout-only    # edit/captions.json + edit/overlays.json only

Event times always come from edit/timeline.json, word times from audio/word_times.json, line times from
audio/lines/manifest.json, screen corners and Brody's head from edit/tracks.json (measured from the 3D scenes).
Frame index of a time t: round(t * 30) (the same rounding as timeline.json's local_frame).
"""
import argparse
import json
import math
import re
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[2]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
import make_animatic as MA  # noqa: E402  (Part 1's caption/overlay helpers; nothing in it is changed)
from make_animatic import (CAP_MAX_W, CAP_SIZE, FONT, FONT_HAND, FONT_UI, GREEN, JITTER, POP, PURPLE, RED, WHITE,  # noqa: E402
                           YELLOW, bounce, ease, ease_out, fit_size, fit_ui, fit_ui_font, font, heart, multiply_onto,
                           perspective_coeffs, put, text)

W, H, FPS = 1080, 1920, 30
fr = lambda t: int(round(t * FPS))  # noqa: E731
SAFE = (80, 160, 920, 1420)  # F1: x0, y0, x1, y1
PHONE_BLUE = (127, 184, 255)  # SCRIPT.md 6, deviation 5: Mom's real voice on the phone
COLOURS = {'white': WHITE, 'yellow': YELLOW, 'red': RED, 'green': GREEN, 'purple': PURPLE, 'phone-blue': PHONE_BLUE}
HEX = lambda c: '#%02X%02X%02X' % tuple(c[:3])  # noqa: E731

# ----------------------------------------------------------------------------- captions (F2-F4)
DISPLAY_PHRASES = [  # F3 "use digits in the captions": spoken words -> what the captions show, word by word
    (('rule', 'four'), ('RULE', '4')), (('twenty', 'percent'), ('20%', '')), (('three', 'gray'), ('3', 'GRAY')),
    (('one', 'throw'), ('1', 'THROW')), (('four', 'hours'), ('4', 'HOURS')), (('six', 'hours'), ('6', 'HOURS')),
    (('one', 'thousand', 'likes'), ('1,000', '', 'LIKES')), (('part', 'three'), ('PART', '3')),
]
SPEAKER_STYLE = {  # colour, italic, jitter, size factor (F3 + SCRIPT.md 6)
    'NARRATOR': (WHITE, False, False, 1.0), 'BRODY': (GREEN, False, False, 1.0),
    'DOOR-MILO': (PURPLE, True, True, 1.0), 'INSIDE-MILO': (RED, True, False, 0.9),
    'PHONE-MOM': (PHONE_BLUE, True, False, 1.0), 'INSIDE-MOM': (RED, True, False, 0.9),
}
STYLE_NOTES = {'all green', 'purple italic jitter', 'red italic', '90%', 'no jitter', 'phone-blue italic', 'no double'}
MIN_CAP = 8
CAP_POS = {  # caption centre (x, capitals y); default (540, 1210) (F2)
    'B04': (540, 1360), 'B05': (540, 1360),  # under the rules note (beats.json)
    'B20': (540, 1300),  # S13: the phone screen and Milo's hand reach down to y ~1200 (judgement, see the report)
    'B29': (500, 1344),  # under the end card (F2)
}
DOUBLE_Y = 1330  # B23: the closet's copy of each Mom chunk, red italic 90% (deviation 6)

DOUBLE_SCALE = 0.9  # the double is 90% of its Mom chunk's own fitted size (deviation 6), even when that one was shrunk

# sound captions (F5): (event, word, size, capitals centre). Sizes 1.34x / 1.41x / 1.48x the caption size (Part 1's).
RING_Y = 1150  # S14a: the phone sits at y 810-880 between the boys, so RING. goes below it, on their knees (judgement)
SOUND_GAP = 3  # frames of blank screen before the next counted hit's caption, so back-to-back knocks count as separate pops
SOUND_CAPS = [
    ('knock-4', 'KNOCK.', 156, (500, 760)), ('knock-5', 'KNOCK.', 156, (500, 760)), ('knock-6', 'KNOCK.', 164, (500, 760)),
    ('ring-1', 'RING.', 156, (500, RING_Y)), ('ring-2', 'RING.', 156, (500, RING_Y)),
    ('knock-7', 'KNOCK.', 156, (500, 830)), ('knock-8', 'KNOCK.', 156, (500, 830)), ('knock-9', 'KNOCK.', 172, (500, 830)),
]
BIGGEST = 'knock-9'  # the biggest scare: the biggest sound caption, 16 px / 12-frame shake, held to the end of B25
COUNTED = {'knock-4', 'knock-5', 'knock-6', 'knock-7', 'knock-8', 'knock-9'}  # sounds the story counts (F5: >= 10 frames)

# frame shakes (C4): event -> (frames, px, scale bump)
SHAKES = {'knock-3': (9, 14, 0.03), 'knock-4': (9, 12, 0.03), 'knock-5': (9, 12, 0.03), 'knock-6': (9, 14, 0.03),
          'stamp': (6, 8, 0.02), 'slam': (9, 14, 0.03),
          'knock-7': (8, 10, 0.03), 'knock-8': (8, 10, 0.03),  # through the phone speaker: the bottom of C4's normal hit
          'knock-9': (12, 24, 0.06)}  # the biggest hit

# ----------------------------------------------------------------------------- overlays (F6)
LABEL = ("DON'T OPEN THE DOOR - PART 2", 200)
# F6 hides the label (and the tally with it) where content sits in y 160-310: the B05 punch-in on the note, and the two
# close-ups on Milo with the phone (S16a, S16b), where his hairline, forehead and right eye sit under them (measured: up
# to 1508 skin pixels under the label and 4069 under the tally in the clean clips). Both are off on the freeze anyway.
LABEL_OFF_SEGS = ('S16a', 'S16b')
CLOCK_XY = (84, 300)
CLOCK_XY_BEAT = {'B20': (84, 272)}  # S13: the phone's top-left corner is at (312, 314): 28 px up keeps 13 px clear (judgement)
TALLY_XY = (920, 284)
COUNTER_Y = 352
POP_XY = (920, 1040)
POP_XY_BEAT = {'B07': (920, 1118)}  # S06a: Brody's cupped hands reach y 1066-1092 at x 680-760 (judgement: 78 px lower)
STAMP_XY, STAMP_SCALE = (600, 440), 0.66  # S08a: on the dark doorway above Brody's head (y >= 606) and left of Milo
STAMP_HOLD = 0.6  # s the stamp sits before it flies into the tally (0.27 s)
TAG_TIP_Y = 560  # name tag arrow tip: just above Brody's beanie in S05 (its top is at y 584-600 in every frame measured)
CTA_XY, CTA_CARD, CTA_SIZE = (500, 995), (830, 560), 174
BROWN_PUNCH = 1.22
NUGGETS_FIX = (380, 800)  # punch-nuggets: fixed point on Brody's head and chest in S08b (he stays in frame)
BLANKET_CROP = (110, 63, 885, 1574)  # punch-blanket (x, y, w, h), from the task
FREEZE_PUNCH = 1.2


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
    """A beat's caption plan (beats.json 'captions') -> ('spoken' | 'sound' | 'none', chunks, extra note).
    chunks: [{'text', 'colour' (whole chunk or None), 'words' ({WORD: colour})}]."""
    s = (b.get('captions') or '').strip()
    if not s or s.lower().startswith('(none)'):
        return 'none', [], ''
    if 'sound captions' in s:
        return 'sound', [p.split('(')[0].strip() for p in s.split(' / ')], s
    s = re.split(r"(?<=[.)])\s+(?=[A-Z][a-z])", s)[0]  # drop a trailing sentence ('Centered at y about 1360.')
    out, extra = [], ''
    for part in s.split(' / '):
        part = part.strip()
        masked = re.sub(r"\([^)]*\)", lambda m: 'X' * len(m.group(0)), part)
        m = re.search(r"\s[a-z]", masked)  # B23: '6 HOURS AGO in phone-blue italic at y 1210, each chunk doubled ...'
        if m:
            extra, part = part[m.start():].strip(), part[:m.start()].strip()
        colour, words = None, {}
        m = re.search(r"\s*\(([^)]*)\)\.?$", part)
        if m:
            note, part = m.group(1), part[:m.start()].strip()
            for item in re.split(r"[;,]\s*", note):
                item = item.strip()
                mw = re.fullmatch(r"([A-Z0-9'?!.]+) in ([a-z-]+)", item)
                if item.lower() in COLOURS:
                    colour = COLOURS[item.lower()]
                elif mw and mw.group(2) in COLOURS:
                    words[mw.group(1)] = COLOURS[mw.group(2)]
                elif item.lower() not in STYLE_NOTES:
                    raise SystemExit(f"{b['id']}: unknown caption note {item!r}")
        out.append({'text': part, 'colour': colour, 'words': words})
    return 'spoken', out, extra


def chunk_word_spans(beat, narration, chunks):
    """Which words of the line each chunk shows [(i0, i1)]; the chunks must spell the line exactly, in order (F3)."""
    words = display_words(narration)
    spans, i = [], 0
    for c in chunks:
        for j in range(i + 1, len(words) + 1):
            if key(' '.join(words[i:j])) == key(c['text']):
                while j < len(words) and words[j] == '':  # a word folded into this one ('twenty percent' -> '20%')
                    j += 1
                spans.append((i, j)); i = j
                break
        else:
            raise SystemExit(f"{beat}: caption chunk {c['text']!r} does not match {narration!r} at word {i}")
    if i != len(words):
        raise SystemExit(f"{beat}: the caption chunks leave out {' '.join(words[i:])!r}")
    return spans


def homography(src, dst):
    """3x3 matrix mapping the 4 points src to dst."""
    A = []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y, u]); A.append([0, 0, 0, x, y, 1, -v * x, -v * y, v])
    A = np.array(A, float)
    h = np.linalg.solve(A[:, :8], A[:, 8])
    return np.append(h, 1).reshape(3, 3)


def happly(M, x, y):
    p = M @ np.array([x, y, 1.0])
    return p[0] / p[2], p[1] / p[2]


class Decoder:
    """One ffmpeg decoder for one clip, read frame by frame (rgb24, frame-exact)."""

    def __init__(self, path, skip=0):
        if not Path(path).exists():
            raise SystemExit(f'missing clip {path}')
        self.p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '1', '-i', str(path), '-f', 'rawvideo',
                                   '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-'], stdout=subprocess.PIPE)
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
    """Some frames of a clip (local indices), in one decode pass."""
    d, out = Decoder(path), {}
    for i in range(max(frames) + 1):
        im = d.read()
        if i in frames:
            out[i] = im
    d.close()
    return out


# ----------------------------------------------------------------------------- the rules note (tracked, S04)
class RulesNote:
    """SCRIPT.md section 3's rules, handwritten on the ruled lines of the blank fridge paper in S04 (the same note as
    Part 1): dark-blue marker ink that gets shakier down the page, signed '- H.' top-right, rule 8 on the last line
    where the bottom of the sheet is torn off (its letters are clipped by the tear), and a red marker circle that draws
    around rule 4. Laid out in 'paper space' (the S04 paper rectified, 822 x 1093) and warped onto the measured paper
    corners with a perspective transform, then multiplied onto the paper (ink on paper)."""
    INK, MARKER = (40, 42, 70), (205, 25, 25)
    QUAD = [(102, 318), (921, 269), (987, 1361), (168, 1410)]  # TL TR BR BL at 1080x1920 (measured, from the task)
    PW, PH = 822, 1093
    # measured in the rectified S04 clip (beam on): the ruled lines' v, the red margin at u 102, the tear below line 14
    LINES = [125, 180, 234, 289, 343, 398, 453, 507, 562, 617, 672, 726, 781, 835, 890]
    U0, U1 = 120, 800  # writing starts right of the margin; stays clear of the right edge

    def __init__(self, last_frame):
        self.M = homography([(0, 0), (self.PW, 0), (self.PW, self.PH), (0, self.PH)], self.QUAD)
        self.coeffs_box = (min(x for x, _ in self.QUAD) - 2, min(y for _, y in self.QUAD) - 2,
                           max(x for x, _ in self.QUAD) + 3, max(y for _, y in self.QUAD) + 3)
        bx, by = self.coeffs_box[:2]
        self.coeffs = perspective_coeffs([(x - bx, y - by) for x, y in self.QUAD],
                                         [(0, 0), (self.PW, 0), (self.PW, self.PH), (0, self.PH)])
        # the tear: per paper column, the last paper row (paper is yellowish, R - B > 14; the fridge below is grey)
        rect = last_frame.transform((self.PW, self.PH), Image.PERSPECTIVE,
                                    perspective_coeffs([(0, 0), (self.PW, 0), (self.PW, self.PH), (0, self.PH)], self.QUAD),
                                    resample=Image.BICUBIC)
        r = np.asarray(rect, np.int16)
        paper = (r[..., 0] - r[..., 2]) > 14
        tear = np.full(self.PW, 1000)
        for u in range(self.PW):
            idx = np.nonzero(paper[860:1060, u])[0]
            tear[u] = 860 + idx.max() if len(idx) else 885
        tear = np.array([tear[max(0, u - 3):u + 4].min() for u in range(self.PW)]) - 1  # a hair inside the paper
        self.tear = tear
        rules = MA.RULES  # SCRIPT.md section 3 == Part 1's note (identical text)
        size = 46
        while True:  # the largest hand size at which rules 1-7 fit on lines 0-13 (rule 8 goes on line 14, at the tear)
            f = font(size, path=FONT_HAND)
            lines = []
            for i, rule in enumerate(rules):
                cur = ''
                for w in rule.replace('3 AM', '3 AM').split(' '):
                    if cur and f.getlength(cur + ' ' + w) > self.U1 - self.U0:
                        lines.append((i, cur)); cur = w
                    else:
                        cur = (cur + ' ' + w).strip()
                lines.append((i, cur))
            if sum(1 for i, _ in lines if i < 7) <= 14 or size <= 28:
                break
            size -= 1
        self.f, self.size = f, size
        n7 = sum(1 for i, _ in lines if i < 7)
        extra, k, self.lines = 14 - n7, 0, []
        blank_after = {min(5, int((j + 1) * 6 / (extra + 1))) for j in range(min(extra, 6))}
        for r_ in range(7):
            for i, s in lines:
                if i == r_:
                    self.lines.append((i, s, k)); k += 1
            k += r_ in blank_after
        self.lines += [(i, s, 14) for i, s in lines if i == 7]
        rng = np.random.default_rng(4)
        static = Image.new('RGBA', (self.PW, self.PH), (0, 0, 0, 0))
        for i, s, k in self.lines:
            shake = 0.4 + 0.22 * k  # px of baseline wobble, growing down the page
            bl = 50  # baseline inside the line's own layer
            layer = Image.new('RGBA', (self.PW, 80), (0, 0, 0, 0))
            d = ImageDraw.Draw(layer)
            x = self.U0 + rng.normal(0, 1 + 0.3 * k)
            for w in s.split(' '):
                y_w = bl + rng.normal(0, shake)
                if i == 3:  # rule 4 (B05: 'its letters are visibly shakier'): every letter wobbles on its own
                    self.shaky_word(layer, x, y_w, w, f, np.random.default_rng(400 + 37 * k + len(w) + int(x)))
                else:
                    d.text((x, y_w), w, font=f, fill=self.INK + (235,), anchor='ls')
                x += f.getlength(w + ' ') + rng.normal(0, 0.4 * shake) + (4 if i == 3 else 0)  # rule 4: wider gaps
            layer = layer.rotate(rng.normal(0, 0.15 + 0.06 * k), resample=Image.BICUBIC, center=(self.U0, bl))
            y = self.LINES[k] - 3 - bl  # the ink sits a hair above the ruled line
            if i == 7:  # rule 8: clipped by the torn edge
                full = Image.new('RGBA', (self.PW, self.PH), (0, 0, 0, 0))
                full.alpha_composite(layer, (0, int(y)))
                a = np.asarray(full.getchannel('A'), np.float32)
                vv = np.arange(self.PH)[:, None]
                a = a * np.clip(self.tear[None, :] - vv + 0.5, 0, 1)
                full.putalpha(Image.fromarray(a.astype(np.uint8)))
                static.alpha_composite(full)
            else:
                static.alpha_composite(layer, (0, int(y)))
        d = ImageDraw.Draw(static)
        d.text((self.U1 - 6, self.LINES[0] - 50), '- H.', font=font(size + 4, path=FONT_HAND), fill=self.INK + (235,), anchor='rs')
        self.static = static
        k4 = [k for i, _, k in self.lines if i == 3]  # rule 4's lines
        x1 = self.U0 + max(f.getlength(s) + 4 * s.count(' ') for i, s, _ in self.lines if i == 3)  # + rule 4's wider gaps
        self.circle = (self.U0 - 34, self.LINES[k4[0]] - 3 - size * 0.95, x1 + 26, self.LINES[k4[-1]] - 3 + size * 0.32)
        cx, cy = (self.circle[0] + self.circle[2]) / 2, (self.circle[1] + self.circle[3]) / 2
        self.rule4_xy = happly(self.M, cx, cy)  # rule 4's centre in the frame (the B05 punch-in's fixed point)
        self.cache = {}
        a = np.asarray(static.getchannel('A'))
        ys, xs = np.nonzero(a > 40)
        pts = [happly(self.M, float(u), float(v)) for u, v in ((xs.min(), ys.min()), (xs.max(), ys.min()), (xs.max(), ys.max()), (xs.min(), ys.max()))]
        self.text_box = (min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts))

    def shaky_word(self, layer, x, y, w, f, r):
        """Draw word `w` letter by letter with its own baseline jitter (sd 2.8 px), tilt (sd 5 deg) and spacing jitter: a
        scared hand. Uses its own random stream `r`, so the other rules' wobble stays exactly as it was."""
        s = self.size
        for j, ch in enumerate(w):
            cx = x + f.getlength(w[:j]) + float(np.clip(r.normal(0, 0.9), -2, 2))
            cy = y + float(np.clip(r.normal(0, 2.8), -5.5, 5.5))
            ang = float(np.clip(r.normal(0, 5.0), -10, 10))
            tile = Image.new('RGBA', (2 * s, 2 * s), (0, 0, 0, 0))
            ox, oy = s // 2, int(s * 1.3)
            ImageDraw.Draw(tile).text((ox, oy), ch, font=f, fill=self.INK + (235,), anchor='ls')
            tile = tile.rotate(ang, resample=Image.BICUBIC, center=(ox + f.getlength(ch) / 2, oy - s * 0.35))
            put(layer, tile, cx - ox, cy - oy)  # clipped to the line's layer (the tile's empty top may stick out)

    def layer(self, circle_p):
        k = round(circle_p, 3)
        if k in self.cache:
            return self.cache[k]
        im = self.static.copy()
        if circle_p > 0:  # the marker circle, drawn on: one slightly wobbly, squarish loop with a little overshoot
            d = ImageDraw.Draw(im)
            x0, y0, x1, y1 = self.circle
            cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 * 1.05, (y1 - y0) / 2 * 1.0  # clear of rules 3 and 5
            n = max(2, int(140 * circle_p))
            a = np.linspace(0, 2 * np.pi * 1.08 * circle_p, n) + np.pi * 0.95
            wob = 1 + 0.02 * np.sin(a * 3.0) + 0.05 * (a - a[0]) / (2 * np.pi)
            sq = lambda v: np.sign(v) * np.abs(v) ** 0.6  # noqa: E731
            pts = [(cx + rx * w * sq(math.cos(t)), cy + ry * w * sq(math.sin(t))) for t, w in zip(a, wob)]
            d.line(pts, fill=self.MARKER + (240,), width=8, joint='curve')
        bw, bh = self.coeffs_box[2] - self.coeffs_box[0], self.coeffs_box[3] - self.coeffs_box[1]
        out = im.transform((bw, bh), Image.PERSPECTIVE, self.coeffs, resample=Image.BICUBIC)
        if circle_p >= 1 or circle_p == 0:
            self.cache[k] = out
        return out

    def apply(self, base, circle_p):
        multiply_onto(base, self.layer(circle_p), *self.coeffs_box[:2])


# ----------------------------------------------------------------------------- the call screen (tracked)
class PhoneUI:
    """A made-up phone UI (no real app's look, no logos), drawn at 500 x 980 and warped onto the lit phone glass with
    the measured per-frame corners (edit/tracks.json). Only the bright screen pixels are replaced (so fingers stay in
    front), the clip's grain is put back on top, and the UI follows the screen's measured brightness (the taps and the
    ring pulses). States: 'favs' (MOM under Milo's thumb) -> tap-1 -> 'card' (CALL under his thumb) -> tap-2 ->
    'calling' -> pickup -> 'call' with the timer. Small, far shots (S14) get a simplified version with no text, whose
    states read by colour (see draw(mini=True))."""
    UW, UH = 500, 980

    def __init__(self):
        cast = Image.open(ROOT / 'series' / 'dont-open-the-door' / 'ep01' / 'storyboard' / 'REF-CAST.png').convert('RGB')
        self.photo = cast.crop((985, 450, 1195, 660))  # Mom's head and shoulders in Part 1's cast render (local 3D)
        self.cache, self.av = {}, {}
        g = np.linspace(0, 1, self.UH)[:, None, None]
        top, bot = np.array([62, 96, 160], np.float32), np.array([16, 26, 62], np.float32)
        self.bg = Image.fromarray(np.repeat((top * (1 - g) + bot * g).astype(np.uint8), self.UW, axis=1), 'RGB').convert('RGBA')

    def avatar(self, d):
        if d not in self.av:
            s = 4
            m = Image.new('L', (d * s, d * s), 0)
            ImageDraw.Draw(m).ellipse((0, 0, d * s - 1, d * s - 1), fill=255)
            im = self.photo.resize((d, d), Image.LANCZOS).convert('RGBA')
            im.putalpha(m.resize((d, d), Image.LANCZOS))
            ring = Image.new('RGBA', (d + 12, d + 12), (0, 0, 0, 0))
            ImageDraw.Draw(ring).ellipse((0, 0, d + 11, d + 11), fill=(255, 255, 255, 230))
            ring.alpha_composite(im, (6, 6))
            self.av[d] = ring
        return self.av[d]

    @staticmethod
    def handset(d, cx, cy, s, fill, angle=0):
        """A simple generic phone-handset glyph."""
        pts = []
        for t in np.linspace(math.radians(200), math.radians(340), 24):
            pts.append((math.cos(t) * s, -math.sin(t) * s * 0.55 - s * 0.05))
        ca, sa = math.cos(math.radians(angle)), math.sin(math.radians(angle))
        P = [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in pts]
        d.line(P, fill=fill, width=max(2, int(s * 0.36)), joint='curve')
        for x, y in (pts[0], pts[-1]):
            rx, ry = cx + x * ca - y * sa, cy + x * sa + y * ca
            r = s * 0.26
            d.ellipse((rx - r, ry - r, rx + r, ry + r), fill=fill)

    def draw(self, state, param=None, mini=False):
        k = (state, param, mini)
        if k in self.cache:
            return self.cache[k]
        im = self.bg.copy()
        d = ImageDraw.Draw(im)
        U, V = self.UW, self.UH
        if mini:  # S14: the phone is small and far (about 70 x 170 px): no readable text, so the states read by shape
            #   and colour. calling: a white bar, all three keys dim, a ring pulsing out of the photo on every ring.
            #   call (from the pickup): the bar turns green ('connected', standing in for the unreadable timer), a green
            #   ring holds round the photo and the speaker key lights up.
            call = state == 'call'
            ay = V * 0.30
            if state == 'calling' and param is not None:
                r = 125 + 90 * param
                d.ellipse((U / 2 - r, ay - r, U / 2 + r, ay + r), outline=(255, 255, 255, int(200 * (1 - param))), width=16)
            if call:
                d.ellipse((U / 2 - 140, ay - 140, U / 2 + 140, ay + 140), outline=(52, 199, 89, 255), width=18)
            av = self.avatar(230)
            im.alpha_composite(av, (int(U / 2 - av.width / 2), int(ay - av.height / 2)))
            d.rounded_rectangle((U * 0.22, V * 0.50, U * 0.78, V * 0.55), 20, fill=(52, 199, 89, 255) if call else (255, 255, 255, 235))
            for i in range(3):
                x = U * (0.25 + 0.25 * i)
                d.ellipse((x - 42, V * 0.69 - 42, x + 42, V * 0.69 + 42), fill=(255, 255, 255, 235 if call and i == 2 else 70))
            d.ellipse((U / 2 - 62, V * 0.86 - 62, U / 2 + 62, V * 0.86 + 62), fill=(232, 52, 52, 255))
        elif state == 'favs':
            d.text((U / 2, V * 0.10), 'FAVORITES', font=font(40, path=FONT_UI), fill=(255, 255, 255, 210), anchor='mm')
            rows = [('BRODY', 0.38), ('GRANDMA', 0.535), ('MOM', 0.69)]
            for name, v in rows:
                y = V * v
                if name == 'MOM' and param:  # pressed
                    d.rectangle((0, y - 70, U, y + 70), fill=(120, 160, 230, 150))
                d.line((40, y + 74, U - 40, y + 74), fill=(255, 255, 255, 60), width=2)
                if name == 'MOM':
                    av = self.avatar(108)
                    im.alpha_composite(av, (40, int(y - av.height / 2)))
                else:
                    col = (255, 122, 40) if name == 'BRODY' else (150, 120, 200)
                    d.ellipse((46, y - 54, 154, y + 54), fill=col + (255,))
                    d.text((100, y), name[0], font=font(56), fill=WHITE, anchor='mm')
                d.text((184, y), name, font=font(60 if name != 'GRANDMA' else 52), fill=WHITE, anchor='lm')
        else:
            av = self.avatar(232)
            ay = V * (0.25 if state in ('card',) else 0.24)
            if state == 'calling' and param is not None:  # a soft ring pulsing out of the photo
                p = param
                r = 125 + 70 * p
                a = int(150 * (1 - p))
                d.ellipse((U / 2 - r, ay - r, U / 2 + r, ay + r), outline=(255, 255, 255, a), width=6)
            im.alpha_composite(av, (int(U / 2 - av.width / 2), int(ay - av.height / 2)))
            d.text((U / 2, V * 0.465), 'MOM', font=font(96), fill=WHITE, anchor='mm')
            if state == 'card':
                d.text((U / 2, V * 0.535), 'mobile', font=font(34, path=FONT_UI), fill=(255, 255, 255, 170), anchor='mm')
                r = 80 if not param else 74
                cy = V * 0.72
                d.ellipse((U / 2 - r, cy - r, U / 2 + r, cy + r), fill=(52, 199, 89, 255) if not param else (36, 150, 66, 255))
                self.handset(d, U / 2, cy + 6, 44, WHITE, angle=0)
            else:
                sub = 'calling...' if state == 'calling' else f'{param // 60}:{param % 60:02d}'
                d.text((U / 2, V * 0.535), sub, font=font(40 if state == 'calling' else 52, path=FONT_UI),
                       fill=(255, 255, 255, 200 if state == 'calling' else 255), anchor='mm')
                for i, glyph in enumerate(('mute', 'keys', 'speaker')):
                    x, y = U * (0.22 + 0.28 * i), V * 0.69
                    on = glyph == 'speaker' and state == 'call'
                    d.ellipse((x - 50, y - 50, x + 50, y + 50), fill=(255, 255, 255, 235 if on else 55))
                    c = (30, 40, 80) if on else WHITE
                    if glyph == 'mute':
                        d.rounded_rectangle((x - 10, y - 26, x + 10, y + 6), 10, fill=c)
                        d.arc((x - 20, y - 18, x + 20, y + 16), 20, 160, fill=c, width=4)
                        d.line((x, y + 16, x, y + 24), fill=c, width=4)
                    elif glyph == 'keys':
                        for jx in (-1, 0, 1):
                            for jy in (-1, 0, 1):
                                d.ellipse((x + 16 * jx - 5, y + 16 * jy - 5, x + 16 * jx + 5, y + 16 * jy + 5), fill=c)
                    else:
                        d.polygon([(x - 22, y - 9), (x - 10, y - 9), (x + 4, y - 22), (x + 4, y + 22), (x - 10, y + 9), (x - 22, y + 9)], fill=c)
                        d.arc((x - 8, y - 16, x + 18, y + 16), -50, 50, fill=c, width=4)
                cy = V * 0.86
                d.ellipse((U / 2 - 64, cy - 64, U / 2 + 64, cy + 64), fill=(232, 52, 52, 255))
                self.handset(d, U / 2, cy + 4, 36, WHITE, angle=180)
        self.cache[k] = im
        return im


def composite_screen(base, quad, ui, ref, speed=0.0):
    """Warp `ui` onto the phone glass `quad` (TL, TR, BR, BL; TL = the UI's top-left) in `base` (in place). Only the
    lit screen pixels are replaced; the UI is scaled by the screen's measured brightness / ref and gets the clip's grain.
    Returns the screen's measured brightness (mean of the lit pixels' green channel)."""
    xs, ys = [p[0] for p in quad], [p[1] for p in quad]
    box = (max(0, int(min(xs)) - 3), max(0, int(min(ys)) - 3), min(W, int(max(xs)) + 4), min(H, int(max(ys)) + 4))
    bw, bh = box[2] - box[0], box[3] - box[1]
    dst = [(x - box[0], y - box[1]) for x, y in quad]
    warped = ui.transform((bw, bh), Image.PERSPECTIVE, perspective_coeffs(dst, [(0, 0), (PhoneUI.UW, 0), (PhoneUI.UW, PhoneUI.UH), (0, PhoneUI.UH)]),
                          resample=Image.BICUBIC)
    if speed > 3:  # the clip's screen is motion-blurred (180-degree shutter): blur the UI about as much
        warped = warped.filter(ImageFilter.GaussianBlur(speed * 0.5 / 2.5))
    region = base.crop(box)
    a = np.asarray(region, np.float32)
    lit = (a[..., 2] > 150) & (a[..., 2] - a[..., 0] > 22) & (a[..., 1] > 125)
    poly = Image.new('L', (bw * 3, bh * 3), 0)
    ImageDraw.Draw(poly).polygon([(x * 3, y * 3) for x, y in dst], fill=255)
    poly = np.asarray(poly.resize((bw, bh), Image.BILINEAR), np.float32) / 255
    m = Image.fromarray((lit * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))
    m = np.asarray(m, np.float32) / 255 * poly
    lum = float(a[..., 1][lit].mean()) if lit.sum() > 50 else ref
    gain = float(np.clip(lum / ref, 0.75, 1.35))
    hp = a - np.asarray(region.filter(ImageFilter.GaussianBlur(2)), np.float32)
    u = np.asarray(warped, np.float32)
    alpha = m * u[..., 3] / 255
    rgb = np.clip(u[..., :3] * gain + hp * 0.9, 0, 255)
    out = a * (1 - alpha[..., None]) + rgb * alpha[..., None]
    base.paste(Image.fromarray(out.astype(np.uint8)), box[:2])
    return lum


# ----------------------------------------------------------------------------- the edit
class Edit:
    def __init__(self):
        self.beats = json.loads((EP / 'beats.json').read_text())['beats']
        self.B = {b['id']: b for b in self.beats}
        self.tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
        self.EV = {e['id']: e['t'] for e in self.tl['events']}
        self.FE = {e['id']: fr(e['t']) for e in self.tl['events']}
        self.man = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
        self.WT = {(ln['beat'], ln['speaker']): ln for ln in json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']}
        self.tracks = json.loads((EP / 'edit' / 'tracks.json').read_text())
        # 57.25 s is 1717.5 frames: the master has 1717 (the task's count; 57.233 s, inside +-1 frame of 57.25)
        self.N = int(math.floor(self.tl['duration'] * FPS + 1e-9))
        self.segs = []
        for s in self.tl['segments']:
            s = dict(s)
            s['f0'] = fr(s['start']); s['f1'] = fr(s['end'])
            if not s.get('frozen'):
                assert s['f0'] == s['frame0'] and s['f1'] - s['f0'] == s['frames'], s['id']
            else:
                s['f1'] = self.N
            self.segs.append(s)
        assert self.segs[-1]['f1'] == self.N == 1717
        self.cuts = [s['f0'] for s in self.segs]
        self.seg_of = lambda fi: next(s for s in self.segs if s['f0'] <= fi < s['f1'])  # noqa: E731
        self.f_freeze = self.FE['freeze']
        self.build_captions()
        self.build_sound_captions()
        self.ui = PhoneUI()
        self.note = None
        self.screen_ref = self.load_screen_refs()
        # times
        B, FE = self.B, self.FE
        self.f_label0 = fr(B['B02']['start'])  # the first cut after the hook (1.47 s; the beat sheet says ~1.45)
        self.f_stamp = FE['stamp']
        self.f_fly0 = fr(self.EV['stamp'] + STAMP_HOLD)
        self.f_land = self.f_fly0 + fr(0.27)
        self.f_cta = fr(next(m['t0'] for m in self.man if m['beat'] == 'B29'))
        self.f_pickup = FE['pickup']
        # Brody's head in S05 (measured per frame), smoothed for the name tag
        hx = np.array([p[0] for p in self.tracks['brody_head_S05']], float)
        k = 7
        self.tag_x = [float(hx[max(0, i - k):i + k + 1].mean()) for i in range(len(hx))]
        vig = np.asarray(Image.radial_gradient('L').resize((W, H), Image.BILINEAR), np.float32) / 255.0
        self.VIGNETTE = (1 - 0.55 * np.clip((vig - 0.45) / 0.55, 0, 1) ** 1.5)[..., None]
        card_top = CTA_XY[1] - CTA_CARD[1] / 2
        self.UNDER_CARD = np.clip((np.arange(H, dtype=np.float32) - (card_top - 20)) / 60, 0, 1)[:, None, None]
        self.freeze_base = None

    # ------------------------------------------------ captions
    def build_captions(self):
        lines = sorted([m for m in self.man if not m.get('sync_of')], key=lambda m: m['t0'])
        caps, self.plans = [], {}
        for n, ln in enumerate(lines):
            b = self.B[ln['beat']]
            kind, chunks, extra = parse_plan(b)
            if kind != 'spoken':
                raise SystemExit(f"{b['id']}: a spoken line without a spoken caption plan")
            self.plans[b['id']] = (chunks, extra)
            spans = chunk_word_spans(b['id'], b['narration'], chunks)
            words = [dict(w) for w in self.WT[(ln['beat'], ln['speaker'])]['words']]
            assert len(words) == len(b['narration'].split()), b['id']
            # a sample-aligned sync copy of this line (B23: the closet's INSIDE-MOM, the louder, dry one) is heard from
            # its own measured word start when that is earlier (its 'S' of 'Sweetie' is up from 40.915 s, the phone
            # copy's band-passed stamp is 40.992 s): each word starts at the earlier of the copies' stamps
            for sm in self.man:
                if sm.get('sync_of') == ln['speaker'] and sm['beat'] == ln['beat']:
                    sw = self.WT[(sm['beat'], sm['speaker'])]['words']
                    assert [w['w'] for w in sw] == [w['w'] for w in words], sm['beat']
                    for w, s2 in zip(words, sw):
                        w['start'] = min(w['start'], s2['start'])
            colour, italic, jitter, scale = SPEAKER_STYLE[ln['speaker']]
            nxt = lines[n + 1]['t0'] if n + 1 < len(lines) else 1e9
            end = fr(min(ln['t1'] + 0.15, b['end'], nxt))
            starts = [fr(words[i0]['start']) for i0, _ in spans]
            for k, (c, f0, (i0, i1)) in enumerate(zip(chunks, starts, spans)):
                f1 = starts[k + 1] if k + 1 < len(starts) else end
                if ln['speaker'] == 'NARRATOR':  # Part 1's narrator chunks keep only '?' and '...': a lone full stop goes
                    c = dict(c, text=re.sub(r'(?<!\.)\.$', '', c['text']))
                parts = []
                for w in c['text'].upper().split():
                    col = c['colour'] or colour
                    col = c['words'].get(re.sub(r"[^A-Z0-9']", '', w), col)
                    parts.append((w, col))
                caps.append({'beat': b['id'], 'speaker': ln['speaker'], 'text': c['text'].upper(), 'parts': parts,
                             'italic': italic, 'jitter': jitter, 'scale': scale, 'f0': f0, 'f1': f1, 'word_f': f0,
                             'word_t': words[i0]['start'], 'pos': CAP_POS.get(b['id'], (540, 1210)), 'late': 0})
        caps.sort(key=lambda c: c['f0'])
        # F4: every chunk up >= 8 frames: (1) start <= 1 frame early, never on the previous shot; (2) hold into the
        # silence after it; (3) push the next chunk back <= 3 frames if it keeps 8 frames; (4) else up to 3 frames late
        for i, c in enumerate(caps):
            need = MIN_CAP - (c['f1'] - c['f0'])
            if need <= 0:
                continue
            prv = caps[i - 1] if i else None
            shot0 = max(f for f in self.cuts if f <= c['f0'])
            if c['f0'] - 1 >= shot0 and (prv is None or prv['f1'] <= c['f0'] - 1 or prv['f1'] - prv['f0'] - 1 >= MIN_CAP):
                if prv is not None and prv['f1'] > c['f0'] - 1:
                    prv['f1'] -= 1
                c['f0'] -= 1; need -= 1
            nx = caps[i + 1] if i + 1 < len(caps) else None
            room = (nx['f0'] if nx is not None else self.N) - c['f1']
            if need > 0 and room > 0:
                take = min(need, room)
                c['f1'] += take; need -= take
            if need > 0 and nx is not None and nx['f0'] == c['f1']:  # (3) the next chunk pops later, <= 3 frames, keeping 8
                push = min(need, 3 - nx['late'], nx['f1'] - nx['f0'] - MIN_CAP)
                if push > 0:
                    nx['f0'] += push; nx['late'] += push; c['f1'] += push; need -= push
            c['short'] = max(0, need)  # (4) whatever is left is listed by the checker
        # B23 (deviation 6): each of Mom's chunks doubled beneath in red italic 90% (the closet's copy, same timing)
        for c in [c for c in caps if c['beat'] == 'B23']:
            d = dict(c, speaker='INSIDE-MOM', parts=[(w, RED) for w, _ in c['parts']], italic=True, jitter=False, scale=0.9,
                     pos=(540, DOUBLE_Y), double_of=c['text'])
            caps.append(d)
        caps.sort(key=lambda c: (c['f0'], c.get('double_of') is not None))
        for c in caps:
            c['size'] = fit_size(c['parts'], CAP_SIZE * c['scale'], CAP_MAX_W - (8 if c['jitter'] else 0), c['italic'])
        for c in caps:  # a double is 90% of its own Mom chunk ('6 HOURS AGO' is shrunk to 103 px to fit, so its double is 92)
            if c.get('double_of'):
                prim = next(p for p in caps if not p.get('double_of') and p['beat'] == c['beat'] and p['f0'] == c['f0'])
                c['size'] = min(c['size'], int(prim['size'] * DOUBLE_SCALE))
        self.caps = caps

    def build_sound_captions(self):
        out = []
        spoken_starts = sorted(c['f0'] for c in self.caps)
        for k, (eid, word, size, xy) in enumerate(SOUND_CAPS):
            f0 = self.FE[eid]
            seg = self.seg_of(f0)
            if eid == BIGGEST:
                f1 = fr(self.B['B25']['end'])  # held to the end of its beat (F5)
            else:
                nxt_hit = [self.FE[e] for e, *_ in SOUND_CAPS[k + 1:] if self.FE[e] > f0][:1]
                f1 = min([fr(self.EV[eid] + 0.5), seg['f1']] + nxt_hit + [f for f in spoken_starts if f > f0])
                # leave a visible blank before the next hit's caption (knock-4 -> knock-5 were back to back and read as
                # one re-popping caption with the sound off), as long as a counted sound keeps its 10 frames (F5)
                if nxt_hit and f1 > nxt_hit[0] - SOUND_GAP and nxt_hit[0] - SOUND_GAP - f0 >= (10 if eid in COUNTED else 8):
                    f1 = nxt_hit[0] - SOUND_GAP
            out.append({'event': eid, 'text': word, 'size': size, 'pos': xy, 'f0': f0, 'f1': f1,
                        'shake': (16, 12) if eid == BIGGEST else (9, 8), 'counted': eid in COUNTED})
        self.sound_caps = out

    # ------------------------------------------------ measured screen brightness per segment (UI reaction reference)
    def load_screen_refs(self):
        p = EP / 'render' / 'screen_lum.json'
        segs = list(self.tracks['screen_corners'])
        if p.exists():
            d = json.loads(p.read_text())
            if set(d) == set(segs):
                return d
        print('measuring the lit phone screens (once; cached in render/screen_lum.json)')
        out = {}
        for seg in segs:
            dec = Decoder(EP / 'render' / 'clips' / f'{seg}.mp4')
            vals = []
            for fi, quad in enumerate(self.tracks['screen_corners'][seg]):
                im = dec.read()
                xs, ys = [q[0] for q in quad], [q[1] for q in quad]
                a = np.asarray(im.crop((int(min(xs)), int(min(ys)), int(max(xs)) + 1, int(max(ys)) + 1)), np.float32)
                lit = (a[..., 2] > 150) & (a[..., 2] - a[..., 0] > 22) & (a[..., 1] > 125)
                vals.append(float(a[..., 1][lit].mean()) if lit.sum() > 50 else None)
            dec.close()
            v = [x for x in vals if x is not None]
            out[seg] = float(np.median(v))
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(out, indent=1))
        return out

    # ------------------------------------------------ the tracked overlays (drawn into the picture)
    def ui_state(self, fi):
        FE = self.FE
        if fi < FE['tap-1'] + 2:
            return 'favs', fi >= FE['tap-1']
        if fi < FE['tap-2'] + 2:
            return 'card', fi >= FE['tap-2']
        if fi < self.f_pickup:
            last = max([FE[e] for e in ('tap-2', 'ring-1', 'ring-2') if FE[e] <= fi])
            p = (fi - last) / FPS / 0.6
            return 'calling', round(min(1.0, p), 2) if p < 1 else None
        t = min(fi, self.f_freeze - 1) / FPS
        return 'call', int(math.floor(t - self.EV['pickup']))

    def tracked(self, base, seg, lf, fi):
        """Draw the tracked in-world overlays of this frame into the clip frame `base` (in place)."""
        sid = seg['id']
        if sid == 'S04':
            if self.note is None:
                raise RuntimeError('note not initialised')
            t = fi / FPS
            t_rule = self.EV['circle-rule4']
            self.note.apply(base, ease_out((t - t_rule) / 0.4) if t >= t_rule else 0.0)
        corners = self.tracks['screen_corners'].get(sid)
        if corners:
            quad = corners[lf]
            prv, nxt = corners[max(0, lf - 1)], corners[min(len(corners) - 1, lf + 1)]
            speed = float(np.mean([math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(prv, nxt)])) / 2
            state, param = self.ui_state(fi)
            mini = sid.startswith('S14')
            ui = self.ui.draw(state, param, mini)
            composite_screen(base, quad, ui, self.screen_ref[sid], speed)

    # ------------------------------------------------ one frame
    def view(self, fi, seg):
        """The source window (x0, y0, w, h) the frame shows: punch-ins, the freeze punch-in and the frame shakes."""
        zoom, fix, crop = 1.0, (W / 2, H / 2), None
        FE = self.FE
        if seg['id'] == 'S04' and fi >= FE['punch-rule4']:
            zoom, fix = BROWN_PUNCH, self.note_rule4
        if seg['id'] == 'S08b' and fi >= FE['punch-nuggets']:
            zoom, fix = BROWN_PUNCH, NUGGETS_FIX
        if seg['id'] == 'S10' and fi >= FE['punch-blanket']:
            crop = BLANKET_CROP
        if seg.get('frozen'):
            zoom, fix = 1.0 + (FREEZE_PUNCH - 1) * ease_out((fi - self.f_freeze) / 8), tuple(self.tl['circle_xy'])
        if crop:
            x0, y0, cw, ch = crop
        else:
            cw, ch = W / zoom, H / zoom
            x0, y0 = fix[0] - fix[0] / zoom, fix[1] - fix[1] / zoom
        sx = sy = 0.0
        bump = 1.0
        for e, (n, px, b) in SHAKES.items():
            k = fi - FE[e]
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

    def picture(self, fi, seg, base):
        x0, y0, cw, ch = self.view(fi, seg)
        if abs(cw - W) > 0.01 or abs(x0) > 0.01 or abs(y0) > 0.01:
            img = base.transform((W, H), Image.EXTENT, (x0, y0, x0 + cw, y0 + ch), resample=Image.BICUBIC)
        else:
            img = base
        FE = self.FE
        if FE['dead-air'] <= fi < FE['knock-7']:  # C4 dead silence: crush 25% toward black (3-frame ramp in, out on knock-7)
            k = 0.25 * min(1.0, (fi - FE['dead-air'] + 1) / 3)
            img = Image.fromarray((np.asarray(img, np.float32) * (1 - k)).astype(np.uint8))
        if seg.get('frozen'):  # C5: red flash 3 frames, then the red tint + vignette; under the card darker + blurred
            if fi - self.f_freeze < 3:
                img = Image.blend(img, Image.new('RGB', (W, H), (200, 0, 0)), 0.6)
            else:
                img = Image.blend(img, Image.new('RGB', (W, H), (110, 0, 0)), 0.18)
                img = Image.fromarray((np.asarray(img, np.float32) * self.VIGNETTE).astype(np.uint8))
            if fi >= self.f_cta:
                k = min(1.0, (fi - self.f_cta + 1) / 4)
                soft = np.asarray(img.filter(ImageFilter.GaussianBlur(3 * k)), np.float32) * (1 - 0.4 * k)
                img = Image.fromarray((np.asarray(img, np.float32) * (1 - self.UNDER_CARD) + soft * self.UNDER_CARD).astype(np.uint8))
        return img, (x0, y0, cw, ch)

    def overlays(self, fi, seg, win):
        """The screen overlays and captions of frame fi: (RGBA layer, boxes). A box: (name, kind, group, x0, y0, x1,
        y1, checked) where checked = settled (from its 4th frame; the end card after its 0.32 s bounce)."""
        t = fi / FPS
        B, FE, EV = self.B, self.FE, self.EV
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        boxes = []
        frozen = bool(seg.get('frozen'))

        def text_at(txt, x, y, align, name, kind, check=True, group=None):
            ox = x - (txt.ax if align == 'center' else txt.ink[0] if align == 'left' else txt.ink[2])
            oy = y - txt.ay
            put(ov, txt.img, ox, oy)
            boxes.append((name, kind, group, ox + txt.ink[0], oy + txt.ink[1], ox + txt.ink[2], oy + txt.ink[3], check))

        # corner clock (F6 status readout)
        clock = None
        if fi < fr(B['B01']['end']):
            clock = ('3:02 AM', RED, 1.0)
        elif fr(B['B03']['start']) <= fi < fr(B['B03']['end']):
            clock = ('3:01 AM', WHITE, 1.0)
        elif fr(B['B07']['start']) <= fi < fr(B['B08']['end']):
            k = fi - FE['clock-tick']
            clock = ('3:02 AM', RED, 0) if k >= 0 else ('3:01 AM', WHITE, 0)
            clock = clock[:2] + ({-2: 0.55, -1: 0.15, 0: 0.15, 1: 0.55}.get(k, 1.0),)
        elif fr(B['B20']['start']) <= fi < fr(B['B20']['end']):
            clock = ('3:04 AM', WHITE, 1.0)
        if clock:
            c = text([(clock[0], clock[1])], 56, stroke=6, shadow=3)
            sq = clock[2]
            cxy = CLOCK_XY_BEAT.get(self.beat_of(fi), CLOCK_XY)
            im = c.img if sq == 1.0 else c.img.resize((c.img.width, max(1, int(c.img.height * sq))), Image.BILINEAR)
            put(ov, im, cxy[0] - c.ink[0], cxy[1] - c.ay * sq)
            boxes.append(('clock', 'overlay', None, cxy[0], cxy[1] - (c.ay - c.ink[1]), cxy[0] + c.w,
                          cxy[1] + (c.ink[3] - c.ay), sq == 1.0))
        # top label: fades in on the first cut after the hook; off during the B05 punch-in, the two close-ups on Milo's
        # face (S16a, S16b) and on the freeze
        hide_label = (seg['id'] == 'S04' and fi >= FE['punch-rule4']) or seg['id'] in LABEL_OFF_SEGS
        if self.f_label0 <= fi < self.f_freeze and not hide_label:
            lab = text(LABEL[0], 38, stroke=5, shadow=3)
            al = min(1.0, (fi - self.f_label0 + 1) / (0.25 * FPS))
            im = lab.img if al >= 1 else Image.fromarray((np.asarray(lab.img) * np.array([1, 1, 1, al])).astype(np.uint8))
            put(ov, im, W / 2 - lab.ax, LABEL[1] - lab.ay)
            ox, oy = W / 2 - lab.ax, LABEL[1] - lab.ay
            boxes.append(('label', 'overlay', None, ox + lab.ink[0], oy + lab.ink[1], ox + lab.ink[2], oy + lab.ink[3], True))
        # corner tally: 1 from the first cut after the hook, 2 when the stamp lands in it; off with the label (the B05
        # punch-in pushes the note's first line up under it; in S16a/S16b it would sit on Milo's face)
        if self.f_label0 <= fi < self.f_freeze and not hide_label:
            n = 2 if fi >= self.f_land else 1
            s = 1 + 0.3 * max(0.0, 1 - (fi - self.f_land) / 6) if fi >= self.f_land else 1.0
            text_at(text([(f'RULES BROKEN: {n}', RED)], 38 * s, stroke=5, shadow=3), *TALLY_XY, 'right', 'tally', 'overlay',
                    check=s == 1.0)
        # stamp RULE 4: BROKEN: slams 170% -> 100% in 0.13 s at -8 deg (66%), holds, flies into the tally in 0.27 s
        if self.f_stamp <= fi < self.f_land:
            stamp = Image.new('RGBA', (900, 250), (0, 0, 0, 0))
            sd = ImageDraw.Draw(stamp)
            sd.rounded_rectangle((8, 8, 892, 242), 22, outline=RED + (235,), width=14)
            sd.text((450, 128), 'RULE 4: BROKEN', font=font(fit_ui('RULE 4: BROKEN', 98, 820, path=FONT)), fill=RED + (235,), anchor='mm')
            k = (t - EV['stamp']) / 0.13
            s = 1.7 - 0.7 * ease_out(k)
            m = ease((fi - self.f_fly0) / (self.f_land - self.f_fly0)) if fi >= self.f_fly0 else 0.0
            tally = text([('RULES BROKEN: 1', RED)], 38, stroke=5, shadow=3)
            s_end = tally.w / STAMP_SCALE / 820
            s = s * (1 - m) + s_end * m
            im = stamp.rotate(-8 * (1 - m), expand=True, resample=Image.BICUBIC)
            im = im.resize((max(1, int(im.width * s * STAMP_SCALE)), max(1, int(im.height * s * STAMP_SCALE))), Image.BICUBIC)
            rest_h = 0  # the slam grows upward from the stamp's resting bottom edge (never down over Brody's head)
            r0 = stamp.rotate(-8, expand=True)
            rest_h = r0.height * STAMP_SCALE
            bx, by = STAMP_XY[0], STAMP_XY[1] + rest_h / 2  # bottom centre at rest
            cx = bx * (1 - m) + (TALLY_XY[0] - tally.w / 2) * m
            cy = (by - im.height / 2) * (1 - m) + TALLY_XY[1] * m
            put(ov, im, cx - im.width / 2, cy - im.height / 2)
            ink = im.getchannel('A').getbbox()
            boxes.append(('stamp', 'overlay', None, cx - im.width / 2 + ink[0], cy - im.height / 2 + ink[1],
                          cx - im.width / 2 + ink[2], cy - im.height / 2 + ink[3], fi - self.f_stamp >= 3 and m == 0))
        # name tag beside (above) Brody's head in B06, following his measured head (smoothed); right edge <= 920
        if seg['id'] == 'S05':
            lf = fi - seg['f0']
            age = t - B['B06']['start']
            s = bounce(max(0.0, age), 0.3)
            tag = self.name_tag()
            tw, th = tag.size
            tip_x = self.tag_x[lf]
            im = tag.resize((max(1, int(tw * s)), max(1, int(th * s))), Image.BICUBIC)
            ox = tip_x - im.width / 2
            ox = min(ox, SAFE[2] - im.width)
            oy = TAG_TIP_Y - im.height
            put(ov, im, ox, oy)
            boxes.append(('name tag', 'overlay', None, ox, oy, ox + im.width, oy + im.height, age >= 0.3))
        # corner pops
        for eid, word, beat in (('ka-ching', 'NOPE.', 'B07'), ('beep', 'BRODY NO.', 'B10')):
            if FE[eid] <= fi < fr(B[beat]['end']):
                s = bounce((fi - FE[eid]) / FPS, 0.25)
                pxy = POP_XY_BEAT.get(beat, POP_XY)
                text_at(text([(word, RED)], 72 * s, stroke=8, shadow=4), pxy[0], pxy[1], 'right', 'corner pop', 'overlay',
                        check=fi - FE[eid] >= 3)
        # knock counter (B25): three empty rings from B25 + 1.0 s, one dot per knock, the third red; gone at B25's end
        if fr(B['B25']['start'] + 1.0) <= fi < fr(B['B25']['end']):
            filled = [FE['knock-7'], FE['knock-8'], FE['knock-9']]
            for i in range(3):
                x = W / 2 + (i - 1) * 92
                if fi >= filled[i]:
                    r = 25 * (1 + 0.45 * max(0.0, 1 - (fi - filled[i]) / 4.5))
                    d.ellipse((x - r, COUNTER_Y - r, x + r, COUNTER_Y + r), fill=(RED if i == 2 else WHITE) + (255,), outline=(0, 0, 0, 255), width=5)
                else:
                    d.ellipse((x - 25, COUNTER_Y - 25, x + 25, COUNTER_Y + 25), fill=(0, 0, 0, 90), outline=WHITE + (255,), width=6)
            settled = all(fi - f >= 3 or fi < f for f in filled)
            boxes.append(('knock counter', 'overlay', None, W / 2 - 92 - 37, COUNTER_Y - 37, W / 2 + 92 + 37, COUNTER_Y + 37, settled))
        # sound captions (F5)
        for c in self.sound_caps:
            if c['f0'] <= fi < c['f1']:
                k = fi - c['f0']
                s = 1 + 0.12 * max(0.0, 1 - k / 3)
                px, n = c['shake']
                amp = px * max(0.0, 1 - k / n)
                jx, jy = amp * math.sin(fi * 2.7), amp * math.cos(fi * 2.3)
                text_at(text([(c['text'], RED)], c['size'] * s, stroke=12, shadow=6), c['pos'][0] + jx, c['pos'][1] + jy,
                        'center', f"{c['event']} {c['text']}", 'sound', check=k >= 3)
        # end card + the freeze circle (C5, F6)
        if frozen:
            age = t - EV['freeze']
            s = bounce(age, 0.32) * (1 + (0.012 * math.sin(2 * math.pi * 1.25 * (age - 0.32)) if age > 0.32 else 0))
            settled = age >= 0.32
            # the red loop around the call screen, tracking the punch-in (deviation 7; a 46 px circle can't hold it)
            x0, y0, cw, ch = win
            z = W / cw
            q = self.tracks['screen_corners']['S16b'][-1]
            pts = [((px - x0) * z, (py - y0) * z) for px, py in q]
            ccx, ccy = sum(p[0] for p in pts) / 4, sum(p[1] for p in pts) / 4
            hw = (max(p[0] for p in pts) - min(p[0] for p in pts)) / 2
            hh = (max(p[1] for p in pts) - min(p[1] for p in pts)) / 2
            a_, b_ = hw * 112 / 85.7, hh * 190 / 169.8  # superellipse (n=4) clearing the screen by ~20 px at 120%
            loop = [(ccx + a_ * np.sign(math.cos(th)) * abs(math.cos(th)) ** 0.5, ccy + b_ * np.sign(math.sin(th)) * abs(math.sin(th)) ** 0.5)
                    for th in np.linspace(0, 2 * math.pi, 181)]
            d.line(loop + [loop[0]], fill=RED + (255,), width=6, joint='curve')
            boxes.append(('freeze circle', 'overlay', None, ccx - a_ - 3, ccy - b_ - 3, ccx + a_ + 3, ccy + b_ + 3, fi - self.f_freeze >= 8))
            (cx, cy), (cw_, ch_) = CTA_XY, (CTA_CARD[0] * s, CTA_CARD[1] * s)
            d.rounded_rectangle((cx - cw_ / 2, cy - ch_ / 2, cx + cw_ / 2, cy + ch_ / 2), int(44 * s), fill=(0, 0, 0, 150),
                                outline=(255, 255, 255, 70), width=3)
            boxes.append(('end card', 'endcard', 'endcard', cx - cw_ / 2, cy - ch_ / 2, cx + cw_ / 2, cy + ch_ / 2, settled))
            hb = 1 + (0.12 * max(0.0, math.sin(2 * math.pi * 1.25 * (age - 0.32))) ** 4 if age > 0.32 else 0)
            hs = int(96 * s * hb)
            put(ov, heart(max(8, hs)), cx - hs / 2, cy - 210 * s - hs / 2)
            boxes.append(('heart', 'endcard', 'endcard', cx - hs / 2, cy - 210 * s - hs / 2, cx + hs / 2, cy - 210 * s + hs / 2, settled))
            text_at(text([('1K', YELLOW), ('LIKES', WHITE)], CTA_SIZE * s, stroke=12, shadow=6), cx, cy - 22 * s, 'center', 'CTA 1', 'endcard', settled, 'endcard')
            text_at(text([('= PART 3', WHITE)], CTA_SIZE * s, stroke=12, shadow=6), cx, cy + 172 * s, 'center', 'CTA 2', 'endcard', settled, 'endcard')
        # spoken captions (F2-F4)
        for c in self.caps:
            if c['f0'] <= fi < c['f1']:
                age = fi - c['f0']
                size = c['size'] * (POP[age] if age < len(POP) else 1.0)
                jx, jy = JITTER[(fi // 2) % 4] if c['jitter'] else (0, 0)
                text_at(text(c['parts'], size, c['italic']), c['pos'][0] + jx, c['pos'][1] + jy, 'center',
                        f"{c['beat']} {c['text']}", 'double' if c.get('double_of') else 'caption', check=age >= 3)
        return ov, boxes

    def beat_of(self, fi):
        t = (fi + 0.5) / FPS
        return next((b['id'] for b in self.beats if b['start'] <= t < b['end']), None)

    def name_tag(self):
        if not hasattr(self, '_tag'):
            bw, bh, arrow = 200, 140, 36
            tag = Image.new('RGBA', (bw, bh + arrow), (0, 0, 0, 0))
            dt = ImageDraw.Draw(tag)
            dt.rounded_rectangle((0, 0, bw - 1, bh - 1), 20, fill=(0, 0, 0, 204), outline=GREEN + (255,), width=3)
            dt.polygon([(bw / 2 - 22, bh - 2), (bw / 2 + 22, bh - 2), (bw / 2, bh + arrow - 1)], fill=GREEN + (255,), outline=(0, 0, 0, 255))
            sz = fit_ui_font(['SURVIVAL', 'SKILLS: -1'], 36, bw - 22)
            dt.text((bw / 2, 36), 'BRODY', font=font(44), fill=GREEN, anchor='mm')
            dt.text((bw / 2, 80), 'SURVIVAL', font=font(sz), fill=GREEN, anchor='mm')
            dt.text((bw / 2, 114), 'SKILLS: -1', font=font(sz), fill=GREEN, anchor='mm')
            self._tag = tag
        return self._tag

    # ------------------------------------------------ frames
    def init_note(self):
        if self.note is None:
            s04 = next(s for s in self.segs if s['id'] == 'S04')
            last = read_frames(EP / s04['clip'], {s04['frames'] - 1})[s04['frames'] - 1]
            self.note = RulesNote(last)
            self.note_rule4 = self.note.rule4_xy

    def get_freeze_base(self):
        if self.freeze_base is None:
            prev = next(s for s in self.segs if s['id'] == 'S16b')
            lf = prev['frames'] - 1
            im = read_frames(EP / prev['clip'], {lf})[lf]
            self.tracked(im, prev, lf, prev['f1'] - 1)  # the call screen as it is on S16b's last frame ('MOM 0:11')
            self.freeze_base = im
        return self.freeze_base

    def frames(self, fa, fb, layout_only=False):
        """Yield (fi, RGB frame or None, boxes, win) for fi in [fa, fb), with one decoder per clip, in timeline order."""
        self.init_note()
        for seg in self.segs:
            a, b = max(fa, seg['f0']), min(fb, seg['f1'])
            if a >= b:
                continue
            dec = None
            if not layout_only and not seg.get('frozen'):
                dec = Decoder(EP / seg['clip'], skip=a - seg['f0'])
            for fi in range(a, b):
                if layout_only:
                    win = self.view(fi, seg)
                    _, boxes = self.overlays(fi, seg, win)
                    yield fi, None, boxes, win
                    continue
                if seg.get('frozen'):
                    base = self.get_freeze_base().copy()
                else:
                    base = dec.read()
                    self.tracked(base, seg, fi - seg['f0'], fi)
                img, win = self.picture(fi, seg, base)
                ov, boxes = self.overlays(fi, seg, win)
                frame = img.convert('RGBA')
                frame.alpha_composite(ov)
                yield fi, frame.convert('RGB'), boxes, win
            if dec:
                dec.close()

    # ------------------------------------------------ records
    def write_records(self, per_frame):
        caps = []
        for c in self.caps:
            kind = 'double' if c.get('double_of') else 'caption'  # the double's own box, not its Mom chunk's
            first = [b for b in per_frame.get(c['f0'] + 3, []) if b[0] == f"{c['beat']} {c['text']}" and b[1] == kind]
            caps.append({'beat': c['beat'], 'speaker': c['speaker'], 'kind': 'double' if c.get('double_of') else 'spoken',
                         'text': c['text'], 'colours': [HEX(col) for _, col in c['parts']],
                         'style': {'italic': c['italic'], 'jitter': c['jitter'], 'scale': c['scale'], 'size_px': c['size'],
                                   'centre': list(c['pos'])},
                         'first_frame': c['f0'], 'last_frame': c['f1'] - 1, 't0': round(c['f0'] / FPS, 3), 't1': round(c['f1'] / FPS, 3),
                         'word_t': round(c['word_t'], 3), 'word_frame': c['word_f'], 'pop_offset': c['f0'] - c['word_f'],
                         'box': [round(v) for v in first[0][3:7]] if first else None,
                         **({'double_of': c['double_of']} if c.get('double_of') else {})})
        for c in self.sound_caps:
            first = [b for b in per_frame.get(c['f0'] + 3, []) if b[0] == f"{c['event']} {c['text']}"]
            caps.append({'beat': next(b['id'] for b in self.beats if b['start'] <= self.EV[c['event']] < b['end']), 'speaker': None,
                         'kind': 'sound', 'event': c['event'], 'text': c['text'], 'colours': [HEX(RED)],
                         'style': {'size_px': c['size'], 'centre': list(c['pos']), 'stroke': 12, 'shadow': 6,
                                   'shake_px_frames': list(c['shake'])},
                         'first_frame': c['f0'], 'last_frame': c['f1'] - 1, 't0': round(c['f0'] / FPS, 3), 't1': round(c['f1'] / FPS, 3),
                         'event_t': self.EV[c['event']], 'counted': c['counted'],
                         'box': [round(v) for v in first[0][3:7]] if first else None})
        caps.sort(key=lambda c: (c['first_frame'], c['kind'] == 'double'))
        (EP / 'edit' / 'captions.json').write_text(json.dumps({
            'how': 'Every caption chunk the edit puts on screen (src/edit.py): spoken chunks (F2-F4, timed from audio/word_times.json), '
                   "B23's doubled chunks (deviation 6) and the sound captions (F5). Frames are inclusive; box = the settled ink box "
                   '(fill + stroke) at 1080x1920 on its 4th frame.', 'fps': FPS, 'captions': caps}, indent=1))
        # overlay boxes as runs of identical boxes
        runs, open_ = [], {}
        for fi in sorted(per_frame):
            seen = set()
            for nm, kind, group, x0, y0, x1, y1, chk in per_frame[fi]:
                bx = (round(x0), round(y0), round(x1), round(y1))
                k = (nm, kind, group)
                seen.add(k)
                r = open_.get(k)
                if r and r['box'] == list(bx) and r['checked'] == chk and r['frames'][1] == fi - 1:
                    r['frames'][1] = fi
                else:
                    r = {'name': nm, 'kind': kind, 'group': group, 'frames': [fi, fi], 'box': list(bx), 'checked': chk}
                    runs.append(r); open_[k] = r
            for k in list(open_):
                if k not in seen:
                    del open_[k]
        tracked = [{'name': 'rules note (tracked, in-world)', 'frames': [fr(self.B['B04']['start']), fr(self.B['B05']['end']) - 1],
                    'paper_quad': RulesNote.QUAD, 'text_box_at_rest': [round(v) for v in self.note.text_box],
                    'rule4_centre': [round(v, 1) for v in self.note.rule4_xy], 'font_px': self.note.size,
                    'lines': [[i + 1, s, k] for i, s, k in self.note.lines]}]
        for sid, cs in self.tracks['screen_corners'].items():
            seg = next(s for s in self.segs if s['id'] == sid)
            tracked.append({'name': f'call screen {sid} (tracked, in-world)', 'frames': [seg['f0'], seg['f1'] - 1],
                            'ui': 'simplified, no text (calling: white bar, ring pulse; call: green bar and ring, speaker lit)'
                            if sid.startswith('S14') else 'full',
                            'quad_first': cs[0], 'quad_last': cs[-1]})
        tracked.append({'name': 'call screen FREEZE (S16b last frame, frozen)', 'frames': [self.f_freeze, self.N - 1], 'ui': 'full',
                        'quad': self.tracks['screen_corners']['S16b'][-1]})
        (EP / 'edit' / 'overlays.json').write_text(json.dumps({
            'how': 'Every screen-overlay and caption box the edit draws, per run of frames with the same box (src/edit.py). '
                   'kind: caption | double | sound | overlay | endcard; checked = settled (from its 4th frame; the end card after its '
                   '0.32 s bounce; the stamp only while it rests). "tracked" lists the in-world overlays drawn into the picture '
                   '(not layout boxes).', 'fps': FPS, 'safe_zone': list(SAFE), 'boxes': runs, 'tracked': tracked}, indent=1))
        print(f'wrote edit/captions.json ({len(caps)} chunks) and edit/overlays.json ({len(runs)} box runs)')


def encoder(path, size, crf=12):
    vf = f'scale={size[0]}:{size[1]}:flags=lanczos:out_color_matrix=bt709:out_range=tv' if size != (W, H) else 'scale=out_color_matrix=bt709:out_range=tv'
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
    ap.add_argument('--layout-only', action='store_true', help='only write edit/captions.json + edit/overlays.json (no picture)')
    a = ap.parse_args()
    ed = Edit()
    t_start = time.time()
    if a.frames or a.fi:
        want = sorted({min(ed.N - 1, fr(float(x))) for x in (a.frames or '').split(',') if x} | {int(x) for x in (a.fi or '').split(',') if x})
        outdir = Path(a.out_dir or EP / 'render' / 'check')
        outdir.mkdir(parents=True, exist_ok=True)
        for fi in want:
            for f, im, boxes, _ in ed.frames(fi, fi + 1):
                p = outdir / f'f{f:04d}_{f / FPS:06.3f}.png'
                im.save(p)
                print(p, [(b[0], [round(v) for v in b[3:7]]) for b in boxes])
        return
    if a.range:
        fa, fb = max(0, fr(a.range[0])), min(ed.N, fr(a.range[1]))
        size = (W, H) if a.full_size else (540, 960)
        out = Path(a.out or EP / 'render' / 'preview' / f'edit-{a.range[0]:05.2f}-{a.range[1]:05.2f}.mp4')
        out.parent.mkdir(parents=True, exist_ok=True)
        enc = encoder(out, size, crf=16)
        for fi, im, boxes, _ in ed.frames(fa, fb):
            enc.stdin.write(im.tobytes())
        enc.stdin.close(); enc.wait()
        print(f'wrote {out} (frames {fa}-{fb - 1}, {time.time() - t_start:.0f} s)')
        return
    per_frame = {}
    if a.layout_only:
        for fi, _, boxes, _ in ed.frames(0, ed.N, layout_only=True):
            per_frame[fi] = boxes
        ed.write_records(per_frame)
        return
    out = EP / 'render' / 'picture.mp4'
    out.parent.mkdir(parents=True, exist_ok=True)
    enc = encoder(out, (W, H), crf=12)
    for fi, im, boxes, _ in ed.frames(0, ed.N):
        enc.stdin.write(im.tobytes())
        per_frame[fi] = boxes
        if fi % 150 == 0:
            print(f'frame {fi}/{ed.N}  {time.time() - t_start:.0f} s', flush=True)
    enc.stdin.close(); enc.wait()
    print(f'wrote {out} ({ed.N} frames, {time.time() - t_start:.0f} s)')
    ed.write_records(per_frame)


if __name__ == '__main__':
    main()
