#!/usr/bin/env python3
"""Part 4 ("Never Dark", story v2): the picture edit (VIDEO_RULES step 5, Parts C4, C5, F). Adapted from Part 3's.

The 25 frame-exact clips of edit/timeline.json, the edit-made BLACK (true black: RGB 0, nothing drawn on it) and the
FREEZE (S15's last frame held), with every edit-level effect (the C4 peak shake of timeline.json shakes[], Part 3's light
cold-shadow grade with its shadow lift on the apartment night f0-f911, the freeze: red flash, tint, vignette, the
punch-in, the marker loop round the green slide, the end card and the CTA darken), every edit_only event's picture (the
corner clock and its flips and spin, the top label, the tally and its silent tick to 4, Brody's notification over his
phone screen, the rule 6 strip with its marker loop round the '6') and the captions (F2-F4; no sound captions in Part 4).
Writes the picture master (no sound; the sound step muxes the mix):

    .venv/bin/python series/dont-open-the-door/ep04/src/edit.py                  # render/picture.mp4 + edit/captions.json + edit/overlays.json
    .venv/bin/python series/dont-open-the-door/ep04/src/edit.py --range 36 39    # preview render/preview/edit-36.00-39.00.mp4 (540x960)
    .venv/bin/python series/dont-open-the-door/ep04/src/edit.py --frames 37.2 --fi 1110,2300 [--out-dir DIR]  # full-res PNGs
    .venv/bin/python series/dont-open-the-door/ep04/src/edit.py --layout-only    # edit/captions.json + edit/overlays.json only
    .venv/bin/python series/dont-open-the-door/ep04/src/edit.py --tracks         # edit/tracks.json from render/track/*.json

Event frames come from edit/timeline.json, word times from audio/word_times.json, the caption plans and per-sentence
speakers from beats.json (via the measured lines of audio/word_times.json), the overlay texts from src/data.py, the
tracked positions from edit/tracks.json (measured from the scene cameras by src/track.js). Everything is local:
three.js maths, PIL and numpy. Not AI output.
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
from make_animatic import (CAP_MAX_W, CAP_SIZE, FONT_HAND, FONT_UI, GREEN, JITTER, POP, PURPLE, RED, WHITE,  # noqa: E402
                           YELLOW, bounce, ease, ease_out, fit_size, font, heart, perspective_coeffs, put, text)
import data as D  # noqa: E402  (the locked script: overlay texts, the rule strip, CTA)

W, H, FPS = 1080, 1920, 30
N_FRAMES = 2422
fr = lambda t: int(math.floor(t * FPS + 0.5 + 1e-7))  # noqa: E731  (event/segment frames: timeline.json's rounding)
onset_frame = lambda t: int(math.floor(t * FPS + 1e-7))  # noqa: E731  (the frame that contains a word's onset)
SAFE = (80, 160, 920, 1420)  # F1: x0, y0, x1, y1
HEX = lambda c: '#%02X%02X%02X' % tuple(c[:3])  # noqa: E731
COLOURS = {'white': WHITE, 'yellow': YELLOW, 'red': RED, 'green': GREEN, 'purple': PURPLE}
INK = (40, 42, 70)  # the rule strip: dark-blue marker ink (Part 2/3's strips)
PAPER = (236, 226, 184)

# ----------------------------------------------------------------------------- captions (F2-F4)
DISPLAY_PHRASES = [  # F3 "use digits in the captions" (as the plans in beats.json spell them)
    (('one', 'thousand'), ('1K', '')), (('part', 'five'), ('PART', '5')),
]
SPEAKER_COLOUR = {'NARRATOR': WHITE, 'BRODY': GREEN, 'GUEST-DRIVER': PURPLE}  # F3 / data.OVERLAYS caption colours
SPEAKER_ITALIC = {'GUEST-DRIVER'}  # the copied driver's voice: purple #B58CFF italic with a 2-frame jitter (Part 2's
#   door-voice style: make_animatic JITTER, the offset changed every 2 frames)
MIN_CAP = 8
F3_MAX_CHARS, F3_MAX_WORDS = 14, 3
LINE_HOLD = 0.15  # F4: a line's last chunk holds to the end of the line + 0.15 s (or the beat's end, or the next line)
# F3 ("chunks are 1-3 words and at most 14 characters"; punctuation counts; a narrator chunk drops its lone full stop):
# the plan chunks of beats.json that break it, each split at a word boundary into F3 chunks (the plan's order, words,
# colours and key words are kept). Without the split each would shrink below the caption size of its neighbours.
F3_SPLITS = {
    ('B03', 'SO I LIFT THE LIGHT'): ['SO I LIFT', 'THE LIGHT'],
    ('B03', 'HIS SHADOW DROPS'): ['HIS SHADOW', 'DROPS'],
    ('B04', "THAT'S MY ROOM."): ["THAT'S", 'MY ROOM.'],
    ('B05', 'REMOTE BATTERIES.'): ['REMOTE', 'BATTERIES.'],
    ('B05', 'TWENTY MINUTES,'): ['TWENTY', 'MINUTES,'],
    ('B06', 'IT COMES FOR HIM.'): ['IT COMES', 'FOR HIM.'],
    ('B07', 'ACROSS THE STREET'): ['ACROSS', 'THE STREET'],
    ('B07', 'NEVER GOES DARK.'): ['NEVER', 'GOES DARK.'],
    ('B08', 'LIGHT HOLDS IT,'): ['LIGHT', 'HOLDS IT,'],
    ('B09', "WHERE'S MY SHADOW?"): ["WHERE'S", 'MY SHADOW?'],
    ('B11', 'ACROSS THE STREET,'): ['ACROSS', 'THE STREET,'],
    ('B14', 'ONE SECOND OF DARK,'): ['ONE SECOND', 'OF DARK,'],
    ('B15', "THAT'S MY NUGGETS!"): ["THAT'S MY", 'NUGGETS!'],
    ('B16', "LAST NIGHT'S DRIVER."): ["LAST NIGHT'S", 'DRIVER.'],
}
CAP_Y = 1210  # F2: capitals centre
CAP_Y_LOW = 1366  # the lowest capitals centre whose capitals' ink (54 px under it) stays inside the safe zone (y 1420)
CAP_Y_CANDIDATES = (1210, 1250, 1290, 1330, 1352, CAP_Y_LOW, 1170, 1130)  # tried in order per shot until no keep-clear area
#   is touched and every chunk's ink (a comma's descender included: 1352) stays inside the safe zone
#   is touched: the band and below it first (F2), then just above it
CAP_KEEP_MARGIN = 6  # px between a caption's ink box and a keep-clear area
CAP_POS_SEG = {}  # caption centre forced for a shot (none needed in Part 4: the candidates find a clear place)
CAP_POS_BEAT = {'B18': (500, 1344)}  # F2 / C5: the CTA captions under the end card
CAP_HOLD_EVENTS = ()  # picture changes inside a clip that end a line's hold like a cut (none in Part 4)
RULE_STRIP_BEATS = ('B16',)  # captions below the strip ('Below the strip', beats.json B16; A8)

# ----------------------------------------------------------------------------- overlays (F6)
LABEL_TEXT = "DON'T OPEN THE DOOR - PART 4"
LABEL_Y = 200
LABEL_SEG = {}  # (x, align, size[, y]) per shot; none: where the centred label is not clear it is off (LABEL_OFF_SEG)
LABEL_OFF_SEG = {'S02a', 'S02b', 'S04', 'S01b', 'S08c'}  # the shots with no clear spot for the label (off there, for
#   that shot alone; measured on every frame from edit/tracks.json):
#   S02a / S02b (the close on its fingers, top left to the middle, y 64-659): the only 625 px wide gap clear of every
#     hand part and Brody's head is y ~690-712, right on his head's shadow on the door creeping up toward its fingers
#     (B02's action: 'if his shadow hits its hand');
#   S04: its raised fingers (top right, over Brody's beanie) and its low left hand leave no 625 px gap above y 1125;
#   S01b: the only gaps run across its body at y ~700 or under its low hand at y ~1050 (on its legs);
#   S08c: the rule 6 strip takes the top of the frame (B16: the rule is the beat's subject; A8 'hold it >= 4 s')
CLOCK_XY = (84, 300)  # F6: left edge x, capitals centre y
CLOCK_XY_SEG = {  # (x, y[, 'right']): a steady spot per shot, on a dark area where it moves, clear of every hand part
    #   (HUD_HAND_MARGIN), face, head and its lens on every frame of the shot (src/check_picture.py)
    'S02a': (84, 472), 'S02b': (84, 472),  # the close on its fingers: the corner spot is on its palm and first finger
    #   (x 88-376, y 64-357); the clock drops to the left edge under its fingers, on its dark-blue sleeve (ink y 444-500,
    #   >= 12 px under every hand part over the shot), left of Brody's head
    'S01b': (84, 214),  # its head (x -62-334, y 269-669) sits behind the corner spot: the clock moves up into the dark
    #   corner above it (ink y 186-242), 27 px over its head box
    'S08a': (84, 282), 'S11a': (84, 262), 'S11b': (84, 262),  # Brody's head reaches up to y ~318-327 under the corner
    #   spot: a few px up keeps the clock's ink over his head box on every frame (S11a/S11b: 262, ~26 px over his beanie,
    #   under the top label at y 200)
    'S10': (920, 362, 'right'),  # S10: Brody lifts his phone (lf 49-62) up through the corner spot (its card at x 215-529,
    #   y 229-467 at the top of the lift): the clock (and its spin) sits on the right wall under the tally for the whole
    #   shot (ink x 678-920, y 334-390), right of the outlet, clear of the phone's path
    'S11c': (920, 362, 'right'),  # S11c: Brody stands, his head (y >= 240) fills the left corner: the clock moves to the
    #   right edge under the tally (ink y 334-390, x 678-920), over Milo's head (top y 491)
}
TALLY_XY = (920, 284)  # F6: right edge x, capitals centre y
TALLY_XY_SEG = {
    'S02a': (432, 540), 'S02b': (432, 540),  # under the clock on its sleeve (ink x 84-432, y 521-559), >= 12 px from
    #   every hand part (kept on here: it carries the labels-in event on the cut to S02a, timeline events[])
}
TALLY_OFF_SEG = {'S04', 'S01b', 'S08c'}  # no clear spot for the tally (off there, with the top label, for that shot):
#   S04: its fingers fill the top right; the only spot left (right edge under Brody's face, ink y 965-1003) is on his
#     shoulder and chest as he ducks out (inside his tracked body box on all 77 frames; the fix-pass review);
#   S01b: its raised fingers and arm fill the top right, its head the top left; the only spot left (the dark floor, ink
#     y 1061-1099) floats mid-frame by its legs and reads as a stray caption line over 'IT COMES / FOR HIM / ANYWHERE';
#   S08c: the strip above, Brody and the door below
CLOCK_OFF_SEG = {'S08c'}  # S08c: the rule 6 strip takes the top and the set's own wall clock is in frame; the only spot
#   left floated '6:22 PM' mid-frame beside the push bar like a sign on the door. The time does not change in the shot
#   (6:22 from clock-622 at f1850 to the black; 6:23 on frame 1 of S15), so nothing is lost
HUD_BAND_BOTTOM = 1125  # px: a moved HUD keeps its ink bottom at or above this (30 px over the caption band's ink top)
HUD_HAND_MARGIN = 12  # px: the HUD's ink box stays at least this far from every tracked hand part
HUD_FACE_MARGIN = 8  # px: and this far from every face, head and its lens
CTA_XY, CTA_CARD, CTA_SIZE = (500, 995), (830, 560), 174
CTA_LINES = D.CTA_ALTERNATES[0][2]  # '1K LIKES = PART 5'
FLIP_IN = {0: 1.14, 1: 1.08, 2: 1.03}  # the clock's new reading on its event frame and the 2 after: scale
FREEZE_PUNCH_FRAMES = 8
FREEZE_LOOP_MARGIN = 26  # px (source) between the green slide's box and the marker loop round it
TALLY_TICK = 6  # frames of the tally's pop (1.3x -> 1.0x) on 'gone'
STRIP_LINES = ['6. NO DELIVERIES AFTER', 'MIDNIGHT. IT LEARNS', "THE DRIVER'S VOICE."]
STRIP_WIDTH, STRIP_TILT = 720, -1.2
STRIP_SLIDE = 8  # frames: the strip slides in from the right (0.27 s)
STRIP_LOOP = 12  # frames: the marker loop round the '6' (0.4 s, A8)
NOTE_WORDS = ['Your', 'nuggets', 'were', 'delivered.']
NOTE_LINES = (2, 4)  # 'Your nuggets' / 'were delivered.'
NOTE_BOX = (110, 1150, 830, 1384)  # the notification banner (x0, y0, x1, y1): under the two phones on the table
NOTE_HEAD = 20  # px: the banner's header room for the stamp (its top raised 1170 -> 1150; the two lines stay where they were)
NOTE_STAMP_PX, NOTE_STAMP_BASE = 44, 56  # the '5:21 AM' stamp in the header: size, baseline under the box top (rule 6's
#   clue: it must read at phone size, where the earlier 26 px mid-grey stamp did not)
NOTE_TAIL_LF = (15, 43, 47)  # S10 local frames: the tail shows, starts to retract (before Brody's hand reaches the
#   phone, lf 44-48), gone
SIGN_TEXT = 'OPEN 24 HOURS'


def overlay_texts():
    """Every overlay text the edit draws, as data.py spells it (asserted against data.OVERLAYS / RULES_OVERLAY)."""
    t = {
        'label': LABEL_TEXT, 'tally3': D.TALLY['start'], 'tally4': D.TALLY['end'],
        'clock': ['5:59 PM', '6:02 PM', '6:03 PM', '6:19 PM', '6:21 PM', '6:22 PM', '6:23 PM'], 'endcard': CTA_LINES,
        'rule6': D.RULES_OVERLAY[0], 'notification': ' '.join(NOTE_WORDS), 'stamp': D.DELIVERY_STAMP, 'sign': SIGN_TEXT,
    }
    blob = (' '.join(D.OVERLAYS) + ' ' + ' '.join(D.RULES_OVERLAY) + ' ' + ' '.join(r[2] for r in D.CTA_ALTERNATES) + ' '
            + D.TALLY['start'] + ' ' + D.TALLY['end'] + ' ' + D.DELIVERY_STAMP)
    for k, v in t.items():
        for s in (v if isinstance(v, list) else [v]):
            assert s in blob, f'overlay text {s!r} is not spelled as in data.py'
    assert ' '.join(STRIP_LINES) == D.RULES_OVERLAY[0]
    return t


TEXTS = overlay_texts()


def clock_text(m):
    """Minutes since midnight -> '6:02 PM' (12-hour, as data.py spells the clock)."""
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


NOTE_PREFIX = "Brody's first line: the notification text is its caption (green outline);"


def parse_plan(b):
    """beats.json 'captions' -> [group], extras. A group: {'chunks': [text], 'base': colour or None, 'words': {KEY:
    colour}, 'italic', 'jitter', 'all_key'}. Part 4's plans: 'CHUNK / CHUNK (green)', "(white, red on 'around')", a
    whole-chunk key colour '(red)' on a narrator chunk (B06 'ANYWHERE.', B11 "IT'S FREE."), mixed-speaker beats as
    several groups 'A / B (white); C / D (green)', B10's "Brody's first line: the notification text is its caption
    (green outline); ...", B15's 'GUEST-DRIVER: A / B / C (purple #B58CFF italic, 2-frame jitter)' (the speaker label is
    not drawn) and B16's 'Below the strip: ...; no captions in the black'."""
    s = (b.get('captions') or '').strip()
    extras = {}
    if s.startswith(NOTE_PREFIX):
        extras['notification_line'] = 1  # the beat's first sentence is the notification (no spoken caption)
        s = s[len(NOTE_PREFIX):].strip()
    if s.startswith('Below the strip:'):
        extras['below_strip'] = True
        s = s[len('Below the strip:'):].strip()
    m = re.search(r';\s*no captions in the black$', s)
    if m:
        extras['no_black'] = True
        s = s[:m.start()].strip()
    groups, pos = [], 0
    pat = re.compile(r'\s*(?:then\s+)?(.+?)\s*\(([^()]*)\)\s*(?:/|;|$)')
    while pos < len(s):
        m = pat.match(s, pos)
        if not m or m.end() == pos:
            raise SystemExit(f"{b['id']}: cannot read the caption plan at {s[pos:]!r}")
        pos = m.end()
        body, note = m.group(1).strip(), m.group(2)
        label = None
        ml = re.match(r'^([A-Z][A-Z-]+):\s+', body)
        if ml and ml.group(1) in SPEAKER_COLOUR:
            label, body = ml.group(1), body[ml.end():]
        g = {'chunks': [c.strip() for c in body.split(' / ')], 'base': None, 'words': {}, 'italic': False, 'jitter': False,
             'label': label}
        for item in re.split(r'[;,]\s*', note):
            item = item.strip()
            mw = re.fullmatch(r"(yellow|red|green|purple|white) on (.+)", item)
            if mw:
                for w in re.findall(r"'(.+?)'(?=$|\s|,|;)", mw.group(2)):
                    g['words'][key(w)] = COLOURS[mw.group(1)]
            elif item in COLOURS:
                g['base'] = COLOURS[item]
            elif re.fullmatch(r'purple #B58CFF italic', item):
                g['base'], g['italic'] = PURPLE, True
                assert HEX(PURPLE) == '#B58CFF'
            elif item == '2-frame jitter':
                g['jitter'] = True
            else:
                raise SystemExit(f"{b['id']}: unknown caption note {item!r}")
        groups.append(g)
    return groups, extras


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


def shown_text(txt, speaker):
    """The chunk as drawn: upper case; a narrator chunk drops a lone full stop (Part 1-3's narrator chunks keep '?' and
    '...' only)."""
    txt = txt.upper()
    if speaker == 'NARRATOR':
        txt = re.sub(r'(?<!\.)\.$', '', txt)
    return txt


def f3_ok(txt):
    return len(txt) <= F3_MAX_CHARS and len(txt.split()) <= F3_MAX_WORDS


def inter(a, b, m=0):
    return (min(a[2], b[2]) - max(a[0], b[0]) > -m) and (min(a[3], b[3]) - max(a[1], b[1]) > -m)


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


def draw_marker(ov, strokes, colour=RED, width=6, alpha=1.0):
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


# ----------------------------------------------------------------------------- the rule strip (B16)
class RuleStrip:
    """data.RULES_OVERLAY: rule 6 handwritten on a torn strip of yellowed lined paper (Part 2/3's strips: Inter SemiBold
    Italic, dark-blue marker ink, pale-blue ruled lines, the red margin, torn edges). Also measures where the '6' sits
    in the finished (tilted) image, for the marker loop round it."""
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
        six = None
        for k, s in enumerate(lines):
            y = top + pitch * k
            x = pad_l + rng.normal(0, 1.2)
            layer = Image.new('RGBA', (width, h), (0, 0, 0, 0))
            ld = ImageDraw.Draw(layer)
            for w in s.split(' '):
                yy = y + rng.normal(0, 0.8)
                ld.text((x, yy), w, font=f, fill=INK + (242,), anchor='ls')
                if six is None and w.startswith('6'):
                    six = ld.textbbox((x, yy), '6', font=f, anchor='ls')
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
        # the '6' glyph's box mapped through the tilt (PIL rotates counter-clockwise about the canvas centre) and the
        # shadow canvas offset (4, 4): its centre and half size in the finished image
        cw0, ch0 = canvas.size
        ang = math.radians(tilt)

        def rot(px_, py_):
            dx, dy = px_ + P - cw0 / 2, py_ + P - ch0 / 2
            return (dx * math.cos(ang) + dy * math.sin(ang) + im.width / 2 + 4,
                    -dx * math.sin(ang) + dy * math.cos(ang) + im.height / 2 + 4)
        c6 = rot((six[0] + six[2]) / 2, (six[1] + six[3]) / 2)
        self.six = {'centre': c6, 'half': ((six[2] - six[0]) / 2, (six[3] - six[1]) / 2)}
        self.size, self.tilt, self.cache = size, tilt, {}

    def image(self, scale=1.0):
        k = round(scale, 3)
        if k not in self.cache:
            self.cache[k] = self.full if k == 1.0 else self.full.resize(
                (max(1, int(self.full.width * k)), max(1, int(self.full.height * k))), Image.LANCZOS)
        return self.cache[k]


# ----------------------------------------------------------------------------- the notification (B10)
class Notification:
    """Brody's notification (data.OVERLAYS, B10; A8: it IS his caption, so it builds word by word on each word's onset
    frame and has no separate caption): 'Your nuggets were delivered.', stamped data.DELIVERY_STAMP '5:21 AM'. Plain:
    no app name, no logo, no real interface (the PHONE lock): a light card with the plain round orange badge the 3D
    screen's card has (lib/ep04-shots-laund.js screenTex 'notify'). Two forms, the same words built the same way:
      banner(n) - the readable callout over the phone (a magnified copy of the card: 3D card is ~250 x 43 px on the
                  table, upside down to the lens), green outline = Brody's caption colour (data.OVERLAYS), with a tail
                  whose tip is tracked to the card on his screen (edit/tracks.json notification);
      card(n)   - the words on the 3D card itself (its four tracked corners, perspective), so the phone keeps showing
                  them when Brody lifts it to the lens after the banner's F4 hold."""
    INK_C = (21, 23, 28)
    GREY = (118, 124, 134)
    STAMP_C = (70, 76, 86)  # the stamp: a dark grey that reads on the white card at phone size (it is rule 6's clue)
    ORANGE = (240, 164, 58)

    def __init__(self):
        self.cache = {}

    def banner(self, n):
        k = ('b', n)
        if k not in self.cache:
            bw, bh = NOTE_BOX[2] - NOTE_BOX[0], NOTE_BOX[3] - NOTE_BOX[1]
            S, P = 2, 24  # supersample, canvas pad (shadow)
            can = Image.new('RGBA', ((bw + 2 * P) * S, (bh + 2 * P) * S), (0, 0, 0, 0))
            sh = Image.new('L', can.size, 0)
            ImageDraw.Draw(sh).rounded_rectangle(((P + 4) * S, (P + 8) * S, (P + bw + 4) * S, (P + bh + 8) * S), 36 * S, fill=120)
            sh = sh.filter(ImageFilter.GaussianBlur(9 * S))
            can.paste(Image.new('RGBA', can.size, (0, 0, 0, 255)), (0, 0), sh)
            d = ImageDraw.Draw(can)
            box = (P * S, P * S, (P + bw) * S, (P + bh) * S)
            d.rounded_rectangle(box, 36 * S, fill=(10, 12, 14, 255))
            d.rounded_rectangle((box[0] + 3 * S, box[1] + 3 * S, box[2] - 3 * S, box[3] - 3 * S), 33 * S, fill=GREEN + (255,))
            d.rounded_rectangle((box[0] + 9 * S, box[1] + 9 * S, box[2] - 9 * S, box[3] - 9 * S), 28 * S, fill=(249, 250, 252, 255))
            bx, by = box[0] + 64 * S, box[1] + (NOTE_HEAD + (bh - NOTE_HEAD) / 2) * S  # the badge: beside the two lines
            d.ellipse((bx - 28 * S, by - 28 * S, bx + 28 * S, by + 28 * S), fill=self.ORANGE + (255,))
            fs = font(NOTE_STAMP_PX * S, path=FONT_UI)  # Inter ExtraBold (F6's small UI face), right-aligned in the header
            d.text((box[2] - 34 * S, box[1] + NOTE_STAMP_BASE * S), TEXTS['stamp'], font=fs, fill=self.STAMP_C + (255,),
                   anchor='rs')
            ft = font(68 * S, path=FONT_UI)
            x0 = box[0] + 116 * S
            for li, (a, b) in enumerate(((0, NOTE_LINES[0]), (NOTE_LINES[0], NOTE_LINES[1]))):
                x = x0
                y = box[1] + ((112 if li == 0 else 184) + NOTE_HEAD) * S
                for wi in range(a, b):
                    w = NOTE_WORDS[wi]
                    if wi < n:
                        d.text((x, y), w, font=ft, fill=self.INK_C + (255,), anchor='ls')
                    x += ft.getlength(w + ' ')
            self.cache[k] = can.resize((bw + 2 * P, bh + 2 * P), Image.LANCZOS)
        return self.cache[k], 24

    def card(self, n):
        """The words on the 3D card (576 x 258 = 3x the screen texture's 192 x 86 card): right of its badge."""
        k = ('c', n)
        if k not in self.cache:
            cw, ch = 576, 258
            im = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            d.text((548, 58), TEXTS['stamp'], font=font(40, path=FONT_UI), fill=self.STAMP_C + (255,), anchor='rs')
            ft = font(48, path=FONT_UI)
            for li, (a, b) in enumerate(((0, NOTE_LINES[0]), (NOTE_LINES[0], NOTE_LINES[1]))):
                x, y = 160, (138 if li == 0 else 204)
                for wi in range(a, b):
                    if wi < n:
                        d.text((x, y), NOTE_WORDS[wi], font=ft, fill=self.INK_C + (255,), anchor='ls')
                    x += ft.getlength(NOTE_WORDS[wi] + ' ')
            self.cache[k] = im
        return self.cache[k]


def aa_polygon(ov, pts, fill, outline=None, width=0):
    """An anti-aliased filled polygon (3x local canvas) onto RGBA `ov`; outline drawn on the open path pts (not closed)."""
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    pad = width + 4
    x0, y0, x1, y1 = int(min(xs) - pad), int(min(ys) - pad), int(max(xs) + pad) + 1, int(max(ys) + pad) + 1
    S = 3
    can = Image.new('RGBA', ((x1 - x0) * S, (y1 - y0) * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(can)
    P = [((x - x0) * S, (y - y0) * S) for x, y in pts]
    if outline is not None and width:
        d.line(P, fill=outline, width=width * S, joint='curve')
    d.polygon(P, fill=fill)
    if outline is not None and width:
        d.line(P, fill=outline, width=max(1, width * S // 2), joint='curve')
    put(ov, can.resize((x1 - x0, y1 - y0), Image.LANCZOS), x0, y0)
    return (x0, y0, x1, y1)


# ----------------------------------------------------------------------------- the grade
class Grade:
    """Part 2/3's light, consistent cold-shadow grade: shadows (luma below ~0.32) lean cool by up to 10% (R down, B up,
    G re-balanced so luma is unchanged), with a smooth knee. Untouched: warm pixels (R > B: skin, the beanie, the yellow
    shirt, the flashlight's beam, its brass lens), every visible face (the tracked head boxes, feathered) and the overlays
    and captions (drawn after the grade). Multiplicative: black stays 0 (BLACK is not graded at all).
    Part 3's shadow lift (LIFT 0.5, KNEE 120) on the apartment night (f0-f911, B01-B08 to the cut on 'One'): a toe curve
    gain(Y) = 1 + LIFT * (1 - Y/KNEE)^2 for Y < KNEE (Y = Rec.709 luma, 8-bit), RGB scaled by it (hue kept); 0 stays 0
    and Y >= KNEE is untouched, so the night reads as blue-black, not grey. The laundromat, the street and S15 are not
    lifted (the light states stay distinct: the bright shadowless laundromat, the night outside)."""
    LIFT, KNEE = 0.50, 120.0
    NOTE = ('cold shadows: m = clip(1 - Y/0.32)^1.5 * (1 - warm) * (1 - face); R *= 1 - 0.10m, B *= 1 + 0.10m, '
            'G re-balanced so luma (Rec.709) is unchanged; warm = clip((R - B - 4)/10) in 8-bit; face = the tracked '
            'head boxes of visible faces (edit/tracks.json faces), feathered; overlays and captions are drawn after it; '
            'BLACK is not graded. Before it, on the apartment night only (f0-f911): a shadow lift, RGB *= '
            '1 + LIFT * (1 - Y/KNEE)^2 for Y < KNEE (8-bit luma), 1 above')

    def __init__(self, tracks, lift_until):
        self.faces = tracks.get('faces', {})
        self.lift_until = lift_until
        self.cache = {}
        y = np.arange(256, dtype=np.float32)
        self.lift_lut = (1 + self.LIFT * np.clip(1 - y / self.KNEE, 0, 1) ** 2).astype(np.float32)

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
# 'picture:...' effects, or 'caption:<beat>' / 'absent:...') that show it on its frame
EVENT_VISUAL = {
    'labels-in': ['tally', 'clock'],  # the label is off in S02a (LABEL_OFF_SEG): it first shows on the cut to S03a
    'clock-602': ['clock'], 'clock-603': ['clock'], 'clock-spin': ['clock'], 'clock-621': ['clock'],
    'clock-622': ['clock'], 'clock-623': ['clock'],
    'notification': ['notification', 'notification card'],
    'rule6-strip': ['rule strip 6'], 'black': ['picture:black', 'absent:clock', 'absent:rule strip 6'],
    'tally-4': ['tally'], 'freeze': ['freeze loop', 'end card', 'heart', 'CTA 1', 'CTA 2', 'clock', 'picture:freeze',
                                     'absent:label', 'absent:tally'],
    'cta': ['end card', 'picture:cta darken', 'caption:B18'], 'loop': ['end card', 'picture:freeze'],
}
EVENT_VISUAL.update({f'captions-B{n:02d}': [f'caption:B{n:02d}'] for n in range(1, 19)})
EVENT_VISUAL['captions-B10'] = ['notification']  # B10's first line: the notification is its caption (A8)
EDIT_PART_VISUAL = {'scare-peak': ['picture:shake']}


# ----------------------------------------------------------------------------- the edit
class Edit:
    def __init__(self):
        self.beats = json.loads((EP / 'beats.json').read_text())['beats']
        self.B = {b['id']: b for b in self.beats}
        self.tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
        assert self.tl['story_version'] == 2
        self.EVT = {e['id']: e for e in self.tl['events']}
        self.FE = {e['id']: e['frame'] for e in self.tl['events']}
        self.lines = sorted(json.loads((EP / 'audio' / 'word_times.json').read_text())['lines'], key=lambda l: l['t0'])
        self.WT = {}
        for ln in self.lines:
            self.WT.setdefault(ln['beat'], []).append(ln)
        self.tracks = json.loads((EP / 'edit' / 'tracks.json').read_text())
        assert self.tracks.get('version') == 1 and self.tracks.get('part') == 4, \
            'edit/tracks.json is not Part 4 (version 1): run edit.py --tracks'
        self.TR = self.tracks['segments']
        self.N = self.tl['frames']
        assert self.N == N_FRAMES
        self.segs = [dict(s) for s in self.tl['segments']]
        for s in self.segs:
            s['f0'], s['f1'] = s['frame0'], s['frame1']
        assert self.segs[0]['f0'] == 0 and self.segs[-1]['f1'] == self.N
        assert all(a['f1'] == b['f0'] for a, b in zip(self.segs, self.segs[1:]))
        self.SEG = {s['id']: s for s in self.segs}
        self.cut_frames = [s['f0'] for s in self.segs[1:]]
        self.hold_stops = sorted(set(self.cut_frames) | {self.EVT[e]['frame'] for e in CAP_HOLD_EVENTS})
        FE = self.FE
        self.f_freeze, self.f_cta = FE['freeze'], FE['cta']
        self.black = (self.SEG['BLACK']['f0'], self.SEG['BLACK']['f1'])
        assert self.SEG['FREEZE']['f0'] == self.f_freeze and self.black[0] == FE['black']
        assert self.SEG['FREEZE']['source']['segment'] == 'S15'
        self.f_label0 = FE['labels-in']
        self.f_tick = FE['tally-4']
        self.shakes = {s['id']: s for s in self.tl['shakes']}
        assert self.shakes['peak-shake']['frame'] == FE['scare-peak']
        self.s10 = self.SEG['S10']
        nt = self.tracks['notification']
        self.note_words_f = nt['word_frames']  # each word's onset frame (audio/word_times.json B10 line 1)
        self.note_f1 = nt['banner_frames'][1] + 1  # the banner's F4 hold end (exclusive)
        self.note = Notification()
        fz = self.tracks['freeze']
        self.freeze_punch = fz['punch']  # {'zoom', 'fix', 'frames'}: solved in build_tracks()
        self.freeze_loop = fz['loop']  # {'centre', 'rx', 'ry'} in the source frame (before the punch)
        self.strip = RuleStrip(D.RULES_OVERLAY[0], STRIP_LINES, STRIP_WIDTH, STRIP_TILT, 6)
        self.strip_pos = self.tracks['strip']  # {scale, cx, ink_top}: build_tracks
        self.f_strip = FE['rule6-strip']
        vig = np.asarray(Image.radial_gradient('L').resize((W, H), Image.BILINEAR), np.float32) / 255.0
        self.VIGNETTE = (1 - 0.55 * np.clip((vig - 0.45) / 0.55, 0, 1) ** 1.5)[..., None]
        card_top = CTA_XY[1] - CTA_CARD[1] / 2
        self.UNDER_CARD = np.clip((np.arange(H, dtype=np.float32) - (card_top - 20)) / 60, 0, 1)[:, None, None]
        self.freeze_base = None
        self.grade = Grade(self.tracks, self.SEG['S07']['f0'])  # the lift: the apartment night, to the cut to S07
        self.clock_events = self.build_clock()
        self.build_captions()

    # ------------------------------------------------ geometry
    def seg_of(self, fi):
        return next(s for s in self.segs if s['f0'] <= fi < s['f1'])

    def view(self, fi, seg):
        """The source window (x0, y0, w, h) the frame shows: the freeze punch-in and the frame shakes."""
        zoom, fix = 1.0, (W / 2, H / 2)
        if seg['id'] == 'FREEZE':
            fp = self.freeze_punch
            zoom = 1.0 + (fp['zoom'] - 1) * ease_out((fi - self.f_freeze + 1) / fp['frames'])
            fix = fp['fix']
        cw, ch = W / zoom, H / zoom
        x0, y0 = fix[0] - fix[0] / zoom, fix[1] - fix[1] / zoom
        sx = sy = 0.0
        bump = 1.0
        if seg['kind'] == 'clip':
            for s in self.shakes.values():
                n, px, b = s['frames'], s['px'], s['bump']
                k = fi - s['frame']
                if 0 <= k < n:  # C4: the shake decays linearly, the bump quadratically
                    amp = px * (1 - k / n)
                    sx, sy = amp * math.sin(fi * 2.1 + 1.3), amp * math.cos(fi * 1.7)
                    bump = 1 + b * (1 - k / n) ** 2
        if bump != 1.0 or sx or sy:
            cx, cy = x0 + cw / 2, y0 + ch / 2
            cw, ch = cw / bump, ch / bump
            # the window stays inside the source frame: no black edge ever shows (the bump gives the room to move)
            x0 = min(max(0.0, cx - cw / 2 - sx * cw / W), W - cw)
            y0 = min(max(0.0, cy - ch / 2 - sy * ch / H), H - ch)
        return x0, y0, cw, ch

    @staticmethod
    def to_screen(win, p):
        x0, y0, cw, ch = win
        return ((p[0] - x0) * W / cw, (p[1] - y0) * H / ch)

    def map_box(self, win, b):
        return (*self.to_screen(win, b[:2]), *self.to_screen(win, b[2:]))

    def src_of(self, fi, seg=None):
        seg = seg or self.seg_of(fi)
        if seg['kind'] == 'freeze':
            return seg['source']['segment'], seg['source']['local_frame']
        if seg['kind'] == 'clip':
            return seg['id'], fi - seg['f0']
        return None, None

    def keep_clear(self, fi, win=None, kinds=None):
        """[(label, kind, box)] on frame fi in screen pixels: the boys' visible faces (a face decal's box below its top
        28%), its brass lens (its face), every tracked part of its hands in the shots it is in, the green slide (S15 and
        the freeze); mapped through the frame's view (the shake, the freeze punch-in)."""
        seg = self.seg_of(fi)
        win = win or self.view(fi, seg)
        sid, lf = self.src_of(fi, seg)
        if sid is None:
            return []
        out = []
        for kc in self.tracks['keep_clear']:
            if kc['segment'] != sid or (kinds and kc.get('kind') not in kinds):
                continue
            if 'box' in kc:
                out.append((kc['name'], kc.get('kind', 'area'), self.map_box(win, kc['box'])))
                continue
            if 'frames' in kc and not (kc['frames'][0] <= lf <= kc['frames'][1]):
                continue
            node = self.tracks
            for k in kc['per_frame'].split('.'):
                node = node[k]
            if lf < len(node) and node[lf]:
                for b in (node[lf] if kc.get('parts') else [node[lf]]):
                    out.append((kc['name'], kc.get('kind', 'area'), self.map_box(win, b)))
        return out

    def hud_clear(self, fi, win=None):
        """What the HUD (clock, label, tally) keeps clear of on frame fi: every hand part (HUD_HAND_MARGIN), every face,
        the boys' heads and its lens (HUD_FACE_MARGIN): [(label, kind, box, margin)]."""
        seg = self.seg_of(fi)
        win = win or self.view(fi, seg)
        sid, lf = self.src_of(fi, seg)
        if sid is None:
            return []
        out = [(n, k, b, HUD_HAND_MARGIN if k == 'hand' else HUD_FACE_MARGIN)
               for n, k, b in self.keep_clear(fi, win, kinds=('hand', 'face'))]
        for who, hb in self.tracks['heads'].get(sid, {}).items():
            if lf < len(hb) and hb[lf]:
                out.append((f'{sid} {who} head', 'head', self.map_box(win, hb[lf]), HUD_FACE_MARGIN))
        return out

    # ------------------------------------------------ captions
    def build_captions(self):
        """Every spoken caption chunk: from each beat's plan (beats.json 'captions', its groups in order) over the
        measured words of its lines (audio/word_times.json), one speaker per line (sentence); F3 chunks; F4 timing per
        line; one position per shot. B10's first line is the notification (no spoken caption)."""
        caps = []
        self.f3_splits = []
        for b in self.beats:
            lines = self.WT.get(b['id'], [])
            groups, extras = parse_plan(b)
            if not lines:
                assert not groups, b['id']
                continue
            assert key(' '.join(w['w'] for l in lines for w in l['words'])) == key(b['narration']), b['id']
            assert [l['speaker'] for l in lines] == b['speakers'], (b['id'], [l['speaker'] for l in lines], b['speakers'])
            if extras.get('notification_line'):
                nl = lines[0]
                assert nl['speaker'] == 'BRODY' and key(nl['text']) == key(TEXTS['notification']), nl['text']
                lines = lines[1:]
            words = [w for l in lines for w in l['words']]
            line_of = [li for li, l in enumerate(lines) for _ in l['words']]
            disp = display_words(' '.join(w['w'] for w in words))
            for g in groups:
                new = []
                for c in g['chunks']:
                    sp = next((v for (bid, pc), v in F3_SPLITS.items() if bid == b['id'] and key(pc) == key(c)), None)
                    if sp:
                        assert key(' '.join(sp)) == key(c), (b['id'], c, sp)
                        self.f3_splits.append({'beat': b['id'], 'plan_chunk': c, 'chunks': sp})
                        new += [(s, c) for s in sp]
                    else:
                        new.append((c, None))
                g['split'] = new
            flat = [(c, pc, gi) for gi, g in enumerate(groups) for c, pc in g['split']]
            spans = chunk_word_spans(b['id'], disp, [c for c, _, _ in flat])
            for gi, g in enumerate(groups):
                idx = [k for k, (_, _, gj) in enumerate(flat) if gj == gi]
                g['colour_at'] = {}
                seq = [(ci, j, key(w)) for ci in idx for j, w in enumerate(flat[ci][0].split())]  # the group's words
                for kw, col in g['words'].items():  # a key phrase may run over two chunks (B13 'never moves again')
                    kk = kw.split()
                    hits = [i for i in range(len(seq) - len(kk) + 1) if [s[2] for s in seq[i:i + len(kk)]] == kk]
                    if len(hits) != 1:
                        raise SystemExit(f"{b['id']}: key word {kw!r} found {len(hits)} times in its group")
                    for ci, j, _ in seq[hits[0]:hits[0] + len(kk)]:
                        g['colour_at'][(ci, j)] = col
            for ci, ((c, pc, gi), (i0, i1)) in enumerate(zip(flat, spans)):
                g = groups[gi]
                li = line_of[i0]
                if line_of[i1 - 1] != li:
                    raise SystemExit(f"{b['id']}: chunk {c!r} spans two lines")
                spk = lines[li]['speaker']
                colour = SPEAKER_COLOUR[spk]
                if g['label'] is not None and g['label'] != spk:
                    raise SystemExit(f"{b['id']}: the plan's speaker label {g['label']} vs the line's {spk} on {c!r}")
                whole = None
                if g['base'] is not None and g['base'] != colour:
                    if spk == 'NARRATOR' and g['base'] in (RED, YELLOW):  # a whole-chunk key colour, e.g. 'ANYWHERE. (red)'
                        whole = g['base']
                    else:
                        raise SystemExit(f"{b['id']}: group colour {HEX(g['base'])} vs {spk}'s {HEX(colour)} on {c!r}")
                txt = shown_text(c, spk)
                ws = txt.split()
                parts = [(w, whole or g['colour_at'].get((ci, j), colour)) for j, w in enumerate(ws)]
                if not f3_ok(txt):
                    raise SystemExit(f"{b['id']}: chunk {txt!r} breaks F3 (<= {F3_MAX_CHARS} characters, <= {F3_MAX_WORDS} "
                                     'words): add it to F3_SPLITS')
                italic = spk in SPEAKER_ITALIC
                assert italic == g['italic'] and italic == g['jitter'], (b['id'], c)
                caps.append({'beat': b['id'], 'speaker': spk, 'line': lines[li]['sentence'], 'line_t1': lines[li]['t1'],
                             'text': txt, 'parts': parts, 'plan_chunk': pc, 'italic': italic, 'jitter': italic,
                             'f0': onset_frame(words[i0]['start']), 'word_f': onset_frame(words[i0]['start']),
                             'word_t': words[i0]['start'], 'last_word_end': words[i1 - 1]['end'],
                             'words': [w['w'] for w in words[i0:i1]], 'late': 0, 'line_last': i1 == len(words) or line_of[i1] != li,
                             'beat_end': b['end'], 'below_strip': bool(extras.get('below_strip'))})
        caps.sort(key=lambda c: c['f0'])
        # F4: hold each chunk until the next one; a line's last chunk until the earliest of the line's end + 0.15 s, the
        # beat's end, the next line and the next cut after its last word
        for i, c in enumerate(caps):
            nx = caps[i + 1] if i + 1 < len(caps) else None
            if not c['line_last']:
                c['f1'] = nx['f0']
                continue
            end = min(fr(c['last_word_end'] + LINE_HOLD), fr(c['beat_end']), nx['f0'] if nx else self.N)
            ew = onset_frame(c['last_word_end'])
            cut = next((f for f in self.hold_stops if f > ew), self.N)
            c['f1'] = min(end, cut)
            c['cut_hold'] = cut < end
        # F4 minimum 8 frames, never popping before its word: hold into the silence after it; push the next chunk back
        # <= 3 frames if it keeps its own 8; else it stays short and the checker lists it
        for i, c in enumerate(caps):
            need = MIN_CAP - (c['f1'] - c['f0'])
            nx = caps[i + 1] if i + 1 < len(caps) else None
            if need > 0:
                limit = min([nx['f0'] if nx is not None else self.N] + [f for f in self.hold_stops if f > c['f0']][:1])
                room = limit - c['f1']
                if room > 0:
                    take = min(need, room)
                    c['f1'] += take; need -= take
            if need > 0 and nx is not None and nx['f0'] == c['f1']:
                push = min(need, 3 - nx['late'], nx['f1'] - nx['f0'] - MIN_CAP)
                if push > 0:
                    nx['f0'] += push; nx['late'] += push; c['f1'] += push; need -= push
            c['short'] = max(0, need)
        # no captions in the black (B16); the spoken captions end on the freeze (C5), except the CTA (B18) under the card
        for c in caps:
            if c['f1'] > self.black[0] and c['f0'] < self.black[0]:
                c['f1'] = self.black[0]; c['cut_end'] = 'BLACK'
            assert not (self.black[0] <= c['f0'] < self.black[1]), c
            if c['beat'] != 'B18' and c['f1'] > self.f_freeze:
                c['f1'] = self.f_freeze; c['cut_end'] = 'FREEZE'
            c['size'] = fit_size(c['parts'], CAP_SIZE, CAP_MAX_W - (8 if c['italic'] else 0), c['italic'])
            c['seg'] = self.seg_of(c['f0'])['id']
        self.caps = caps
        self.place_captions()

    def cap_box(self, c, pos, scale=1.0):
        """The caption's ink box at capitals centre `pos` (the jitter adds up to 3 px; the checker tests the drawn box)."""
        t = text(c['parts'], c['size'] * scale, c['italic'])
        x, y = pos[0] - t.ax, pos[1] - t.ay
        return (x + t.ink[0], y + t.ink[1], x + t.ink[2], y + t.ink[3])

    def place_captions(self):
        """One caption position per shot (the shot the chunk pops in): CAP_POS_BEAT / CAP_POS_SEG if set, else the first
        of CAP_Y_CANDIDATES (x 540) that keeps every chunk popping in that shot clear of every keep-clear area (faces,
        its lens, its hands, the green slide), by CAP_KEEP_MARGIN (+ 3 px of jitter for the purple lines), on every frame
        it is up, and below the rule strip in B16."""
        self.cap_choice = {}
        kc_cache = {}

        def kc(f):
            if f not in kc_cache:
                kc_cache[f] = self.keep_clear(f)
            return kc_cache[f]

        by_seg = {}
        for c in self.caps:
            fk = c['beat'] if c['beat'] in CAP_POS_BEAT else None
            by_seg.setdefault((c['seg'], fk), []).append(c)
        for (sid, bk), cs in by_seg.items():
            if bk:
                pos, why = CAP_POS_BEAT[bk], 'forced (beat)'
            elif sid in CAP_POS_SEG:
                pos, why = CAP_POS_SEG[sid], 'forced (shot)'
            else:
                best = None
                for y in CAP_Y_CANDIDATES:
                    hits = 0
                    for c in cs:
                        box = self.cap_box(c, (540, y))
                        m = CAP_KEEP_MARGIN + (3 if c['jitter'] else 0)
                        if c['below_strip'] and box[1] < self.strip_bottom() + 10:
                            hits += 1000
                        if box[1] < SAFE[1] or box[3] > SAFE[3]:  # F1: the ink (descenders too) inside the safe zone
                            hits += 1000
                        for f in range(c['f0'], c['f1']):
                            for _, _, kb in kc(f):
                                hits += inter(box, kb, m)
                    if best is None or hits < best[1]:
                        best = ((540, y), hits)
                    if hits == 0:
                        break
                pos, why = best[0], 'first clear candidate' if best[1] == 0 else f'least touching ({best[1]} box-frames)'
            for c in cs:
                c['pos'] = pos
            self.cap_choice[f'{sid}' + (f'/{bk}' if bk else '')] = {'centre': list(pos), 'why': why,
                                                                    'chunks': [c['text'] for c in cs]}

    def strip_bottom(self):
        sp = self.strip_pos
        im = self.strip.image(sp['scale'])
        bb = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        return sp['ink_top'] + (bb[3] - bb[1])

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
        if base is None:  # BLACK: true black (0, 0, 0), no grade, no shake, nothing drawn on it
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
        return img, win

    # ------------------------------------------------ overlays and captions
    def build_clock(self):
        """The corner clock's readings (data.STORY_CLOCK / data.OVERLAYS): [(frame, minutes since midnight)], plus the
        spin. '5:59 PM' from frame 0; '6:02 PM' on the cut to S07 (clock-602); '6:03 PM' on the bell (clock-603); the spin
        6:03 -> 6:19 PM from clock-spin, stopping dead on the frame the screens light (S10 screen-1, 0.4 s); '6:21 PM'
        (clock-621), '6:22 PM' (clock-622), '6:23 PM' on frame 1 of B17 (clock-623), held to the end."""
        FE = self.FE
        spin1 = FE['screen-1']
        assert spin1 - FE['clock-spin'] == 12, (FE['clock-spin'], spin1)
        self.spin = (FE['clock-spin'], spin1, 18 * 60 + 3, 18 * 60 + 19)
        return [(0, 17 * 60 + 59), (FE['clock-602'], 18 * 60 + 2), (FE['clock-603'], 18 * 60 + 3), (spin1, 18 * 60 + 19),
                (FE['clock-621'], 18 * 60 + 21), (FE['clock-622'], 18 * 60 + 22), (FE['clock-623'], 18 * 60 + 23)]

    def clock_state(self, fi):
        """(text, vertical squash, scale) of the corner clock on frame fi. A flip: the old reading folds shut over the 2
        frames before its event (squash 0.55, 0.15); the new one is there full height ON the event frame, with a small
        pop (FLIP_IN). The spin (B10's lead): one minute after another, linear (no ease-out), and it stops dead."""
        s0, s1, m0, m1 = self.spin
        if s0 <= fi < s1:
            return clock_text(m0 + math.floor((m1 - m0) * (fi - s0) / (s1 - s0))), 1.0, 1.0
        ev = self.clock_events
        k = max(i for i, (f, _) in enumerate(ev) if f <= fi)
        txt = clock_text(ev[k][1])
        sq, sc = 1.0, 1.0
        if k + 1 < len(ev) and ev[k + 1][0] != s1 and not (self.black[0] <= ev[k + 1][0] - 1 < self.black[1] + 2):
            sq = {-2: 0.55, -1: 0.15}.get(fi - ev[k + 1][0], 1.0)
        if k > 0 and ev[k][0] != s1:
            sc = FLIP_IN.get(fi - ev[k][0], 1.0)
        return txt, sq, sc

    def overlays(self, fi, seg, win):
        """The screen overlays and captions of frame fi: (RGBA layer, boxes, texts). A box: (name, kind, group, x0, y0,
        x1, y1, checked) where checked = settled (from its 4th frame; the end card after its 0.32 s bounce)."""
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        boxes, texts = [], []
        sid = seg['id']
        lf = fi - seg['f0']
        if seg['kind'] == 'black':  # true black: nothing on it (no captions in the black; the strip goes off on the cut)
            return ov, boxes, texts

        def text_at(txt, x, y, align, name, kind, check=True, group=None, alpha=1.0):
            ox = x - (txt.ax if align == 'center' else txt.ink[0] if align == 'left' else txt.ink[2])
            oy = y - txt.ay
            put(ov, with_alpha(txt.img, alpha), ox, oy)
            boxes.append((name, kind, group, ox + txt.ink[0], oy + txt.ink[1], ox + txt.ink[2], oy + txt.ink[3], check))

        # ---- corner clock (F6 status readout, red): on from frame 0 to the end (C5: it stays on the freeze)
        clock, sq, sc = self.clock_state(fi)
        if sid not in CLOCK_OFF_SEG:
            c = text([(clock, RED)], 56 * sc, stroke=6, shadow=3)
            cx, cy, *al = CLOCK_XY_SEG.get(sid, CLOCK_XY)
            x0 = cx - c.ink[0] if not al else cx - c.ink[2]
            im = c.img if sq == 1.0 else c.img.resize((c.img.width, max(1, int(c.img.height * sq))), Image.BILINEAR)
            put(ov, im, x0, cy - c.ay * sq)
            boxes.append(('clock', 'overlay', None, x0 + c.ink[0], cy - (c.ay - c.ink[1]) * sq, x0 + c.ink[2],
                          cy + (c.ink[3] - c.ay) * sq, sq == 1.0 and sc == 1.0))
            texts.append(('clock', clock))
        # ---- top label + corner tally: fade in over 0.25 s from labels-in (the cut to S02a); off on the freeze (C5)
        la = 0.0
        if self.f_label0 <= fi < self.f_freeze:
            la = min(1.0, (fi - self.f_label0 + 1) / (0.25 * FPS))
        if la > 0 and sid not in LABEL_OFF_SEG:
            lx, lal, lsz, *ly = LABEL_SEG.get(sid, (W / 2, 'center', 38))
            text_at(text(LABEL_TEXT, lsz, stroke=5, shadow=3), lx, ly[0] if ly else LABEL_Y, lal, 'label', 'overlay',
                    check=la >= 1, alpha=la)
            texts.append(('label', LABEL_TEXT))
        if la > 0 and sid not in TALLY_OFF_SEG:
            n4 = fi >= self.f_tick
            s = 1 + 0.3 * max(0.0, 1 - (fi - self.f_tick) / TALLY_TICK) if n4 else 1.0
            txt = TEXTS['tally4'] if n4 else TEXTS['tally3']
            text_at(text([(txt, RED)], 38 * s, stroke=5, shadow=3), *TALLY_XY_SEG.get(sid, TALLY_XY), 'right', 'tally',
                    'overlay', check=s == 1.0 and la >= 1, alpha=la)
            texts.append(('tally', txt))
        # ---- B10: the notification (S10): the banner (Brody's caption) and the words on the 3D card
        if sid == 'S10':
            self.draw_notification(ov, fi, lf, win, boxes, texts)
        # ---- the rule 6 strip (B16): slides in from the right on rule6-strip, held to the cut to black, where it goes
        # off; the marker loop round the '6' draws over 0.4 s from its arrival
        if sid == 'S08c' and fi >= self.f_strip:
            self.draw_strip(ov, fi, boxes, texts)
        # ---- the freeze (C5): the marker loop round the green slide, tracking the punch-in; the end card (F6)
        if seg['kind'] == 'freeze':
            self.draw_freeze(ov, fi, win, boxes, texts)
        # ---- spoken captions (F2-F4); before the freeze only (C5), then only B18's CTA, under the card
        for c in self.caps:
            if c['f0'] <= fi < c['f1']:
                age = fi - c['f0']
                pop = POP[age] if age < len(POP) else 1.0
                jx, jy = JITTER[(fi // 2) % 4] if c['jitter'] else (0, 0)
                text_at(text(c['parts'], c['size'] * pop, c['italic']), c['pos'][0] + jx, c['pos'][1] + jy, 'center',
                        f"{c['beat']} {c['text']}", 'caption', check=age >= 3)
                texts.append(('caption', c['text']))
        return ov, boxes, texts

    # ---- pieces
    def note_words_at(self, fi):
        return sum(1 for f in self.note_words_f if f <= fi)

    def draw_notification(self, ov, fi, lf, win, boxes, texts):
        nt = self.tracks['notification']
        n = self.note_words_at(fi)
        # the words on the 3D card (the screen's own pixels): from the card's first frame, built on the same onsets
        q = self.TR['S10']['cardQuad'][lf]
        if n > 0 and q and lf >= nt['card_from_lf']:
            q = [self.to_screen(win, p) for p in q]
            im = self.note.card(n)
            x0, y0 = int(min(p[0] for p in q)) - 2, int(min(p[1] for p in q)) - 2
            x1, y1 = int(max(p[0] for p in q)) + 3, int(max(p[1] for p in q)) + 3
            dst = [(p[0] - x0, p[1] - y0) for p in q]
            src = [(0, 0), (im.width, 0), (im.width, im.height), (0, im.height)]
            warped = im.transform((x1 - x0, y1 - y0), Image.PERSPECTIVE, perspective_coeffs(dst, src), Image.BICUBIC)
            put(ov, warped, x0, y0)
            bb = ink_box(warped, x0, y0, thr=20)
            if bb:
                boxes.append(('notification card', 'overlay', 'notification') + tuple(float(v) for v in bb) + (True,))
            texts.append(('notification card', ' '.join(NOTE_WORDS[:n])))
        # the banner: pops with the first word (POP), F4 hold; the tail's tip on the card while the phone rests
        f0 = self.note_words_f[0]
        if f0 <= fi < self.note_f1:
            age = fi - f0
            pop = POP[age] if age < len(POP) else 1.0
            bx0, by0, bx1, by1 = NOTE_BOX
            t0, t1, t2 = NOTE_TAIL_LF
            if t0 <= lf < t2 and self.TR['S10']['cardQuad'][lf]:
                k = 1.0 if lf < t1 else 1 - ease((lf - t1 + 1) / (t2 - t1))
                tipx, tipy = self.to_screen(win, nt['tail_tip'][lf])
                base_x = min(max(tipx, bx0 + 90), bx1 - 90)
                tip = (base_x + (tipx - base_x) * k, by0 + 8 + (tipy - by0 - 8) * k)
                if k > 0.02:
                    pts = [(base_x - 30, by0 + 14), tip, (base_x + 30, by0 + 14)]
                    tb = aa_polygon(ov, pts, fill=(249, 250, 252, 255), outline=GREEN + (255,), width=6)
                    boxes.append(('notification tail', 'overlay', 'notification', *[float(v) for v in tb], age >= 3))
            im, P = self.note.banner(n)
            if pop != 1.0:
                im = im.resize((max(1, int(im.width * pop)), max(1, int(im.height * pop))), Image.BICUBIC)
            cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
            put(ov, im, cx - im.width / 2, cy - im.height / 2)
            s = pop
            boxes.append(('notification', 'caption', 'notification', cx - (bx1 - bx0) * s / 2, cy - (by1 - by0) * s / 2,
                          cx + (bx1 - bx0) * s / 2, cy + (by1 - by0) * s / 2, age >= 3))
            texts.append(('notification', ' '.join(NOTE_WORDS[:n])))
            texts.append(('stamp', TEXTS['stamp']))

    def strip_xy(self, fi):
        sp = self.strip_pos
        im = self.strip.image(sp['scale'])
        bb0 = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        slide = 1 - ease_out((fi - self.f_strip + 1) / STRIP_SLIDE)
        return im, sp['cx'] - (bb0[0] + bb0[2]) / 2 + slide * W, sp['ink_top'] - bb0[1], slide

    def draw_strip(self, ov, fi, boxes, texts):
        im, x, y, slide = self.strip_xy(fi)
        put(ov, im, x, y)
        bb = ink_box(im, x, y, thr=40)
        if bb:
            boxes.append(('rule strip 6', 'overlay', None) + tuple(float(v) for v in bb) + (slide == 0,))
        texts.append(('rule strip 6', self.strip.text))
        k = fi - (self.f_strip + STRIP_SLIDE)
        if k >= 0:  # the marker loop round the '6': 0.4 s from the strip's arrival
            sc = self.strip_pos['scale']
            (cx, cy), (hw, hh) = self.strip.six['centre'], self.strip.six['half']
            cx, cy = x + cx * sc, y + cy * sc
            rx, ry = (hw + 26) * sc, (hh + 20) * sc
            pts = loop_points(cx, cy, rx, ry, ease_out((k + 1) / STRIP_LOOP), start=1.15 * math.pi, square=1.0)
            lb = draw_marker(ov, [pts], colour=RED, width=6)
            if lb:
                boxes.append(('rule 6 loop', 'overlay', None) + tuple(float(v) for v in lb) + (k >= STRIP_LOOP,))

    def draw_freeze(self, ov, fi, win, boxes, texts):
        age = (fi - self.f_freeze) / FPS
        d = ImageDraw.Draw(ov)
        # the red marker loop round the green slide (C5's circle, scaled to the tell: the slide is ~230 px, so C5's r 46
        # cannot ring it; the loop is the slide's box + FREEZE_LOOP_MARGIN), drawn on over 5 frames from the freeze
        # frame, tracking the punch-in (its centre and radii go through the frame's view)
        fl = self.freeze_loop
        cx, cy = self.to_screen(win, fl['centre'])
        z = W / win[2]
        rx, ry = fl['rx'] * z, fl['ry'] * z
        k = fi - self.f_freeze
        pts = loop_points(cx, cy, rx, ry, ease_out((k + 1) / 5), start=1.25 * math.pi, square=1.0)
        lb = draw_marker(ov, [pts], colour=RED, width=6)
        if lb:
            boxes.append(('freeze loop', 'overlay', None) + tuple(float(v) for v in lb) + (k >= 8,))
        s = bounce(age, 0.32) * (1 + (0.012 * math.sin(2 * math.pi * 1.25 * (age - 0.32)) if age > 0.32 else 0))
        #   F6 (Part 3's card): after the 0.32 s bounce the whole card pulses 1.2% at 1.25 Hz and everything on it scales
        #   with it (the heart beats on top); CTA_CARD at CTA_XY is its rest size (the timeline's box x 85-915, y
        #   715-1275), the pulse's widest x 80-920, y 712-1278 (inside the F1 safe zone)
        settled = age >= 0.32
        (ccx, ccy), (cw_, ch_) = CTA_XY, (CTA_CARD[0] * s, CTA_CARD[1] * s)
        d.rounded_rectangle((ccx - cw_ / 2, ccy - ch_ / 2, ccx + cw_ / 2, ccy + ch_ / 2), int(44 * s), fill=(0, 0, 0, 150),
                            outline=(255, 255, 255, 70), width=3)
        boxes.append(('end card', 'endcard', 'endcard', ccx - cw_ / 2, ccy - ch_ / 2, ccx + cw_ / 2, ccy + ch_ / 2, settled))
        hb = 1 + (0.12 * max(0.0, math.sin(2 * math.pi * 1.25 * (age - 0.32))) ** 4 if age > 0.32 else 0)
        hs = int(96 * s * hb)
        put(ov, heart(max(8, hs)), ccx - hs / 2, ccy - 210 * s - hs / 2)
        boxes.append(('heart', 'endcard', 'endcard', ccx - hs / 2, ccy - 210 * s - hs / 2, ccx + hs / 2, ccy - 210 * s + hs / 2, settled))
        goal, likes, eq = CTA_LINES.split(' ', 2)  # '1K', 'LIKES', '= PART 5'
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
            caps.append({'beat': c['beat'], 'speaker': c['speaker'], 'line': c['line'], 'kind': 'spoken', 'text': c['text'],
                         'words': c['words'], 'colours': [HEX(col) for _, col in c['parts']],
                         'style': {'italic': c['italic'], 'jitter': c['jitter'], 'size_px': c['size'], 'centre': list(c['pos'])},
                         'first_frame': c['f0'], 'last_frame': c['f1'] - 1, 't0': round(c['f0'] / FPS, 3),
                         't1': round(c['f1'] / FPS, 3), 'word_t': round(c['word_t'], 3), 'word_frame': c['word_f'],
                         'pop_offset': c['f0'] - c['word_f'], 'short_frames': c['short'], 'segment': c['seg'],
                         'box': [round(v) for v in first[0][3:7]] if first else None,
                         **({'plan_chunk': c['plan_chunk']} if c.get('plan_chunk') else {}),
                         **({'ends_at_cut': True} if c.get('cut_hold') else {}),
                         **({'ends_at': c['cut_end']} if c.get('cut_end') else {})})
        nt = self.tracks['notification']
        nl = next(l for l in self.WT['B10'] if l['sentence'] == 1)
        caps.append({'beat': 'B10', 'speaker': 'BRODY', 'line': 1, 'kind': 'notification', 'text': ' '.join(NOTE_WORDS),
                     'words': [w['w'] for w in nl['words']], 'colours': [HEX(GREEN)],
                     'style': {'outline': HEX(GREEN), 'box': list(NOTE_BOX), 'stamp': TEXTS['stamp'],
                               'builds': 'word by word on each word onset frame'},
                     'word_frames': self.note_words_f, 'first_frame': self.note_words_f[0], 'last_frame': self.note_f1 - 1,
                     't0': round(self.note_words_f[0] / FPS, 3), 't1': round(self.note_f1 / FPS, 3),
                     'word_t': nl['words'][0]['start'], 'word_frame': onset_frame(nl['words'][0]['start']),
                     'pop_offset': self.note_words_f[0] - onset_frame(nl['words'][0]['start']), 'segment': 'S10',
                     'card_on_phone_frames': [self.s10['f0'] + nt['card_from_lf'], self.s10['f1'] - 1]})
        caps.sort(key=lambda c: c['first_frame'])
        (EP / 'edit' / 'captions.json').write_text(json.dumps({
            'how': 'Every caption the edit puts on screen (src/edit.py, Part 4 story v2): spoken chunks (F2-F4: from '
                   "beats.json 'captions' (each sentence in its speaker's colour: narrator white with its key words, Brody "
                   'green, the GUEST-DRIVER purple #B58CFF italic with a 2-frame jitter) and audio/word_times.json; each '
                   "pops on the frame that contains its first word's onset, floor(onset*30), never earlier; a line's last "
                   'chunk holds to the earliest of its end + 0.15 s, the beat\'s end, the next line and the next cut) and '
                   "B10's first line, which is Brody's notification (kind 'notification': A8, built word by word on each "
                   "word's onset frame). No sound captions (data.OVERLAYS). Frames are inclusive; box = the settled ink box "
                   '(fill + stroke) at 1080x1920 on its 4th frame; centre = (x, capitals y). plan_chunk = the beats.json '
                   'chunk an F3 split came from (src/edit.py F3_SPLITS).',
            'fps': FPS, 'f3_splits': self.f3_splits, 'positions': self.cap_choice, 'captions': caps}, indent=1))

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
        FE, ev = self.FE, self.clock_events
        clock_t = {}
        for i, (f, m) in enumerate(ev):
            f_end = (ev[i + 1][0] if i + 1 < len(ev) else self.N) - 1
            if f == self.spin[1]:
                clock_t[f'spin {clock_text(self.spin[2])} -> {clock_text(self.spin[3])}'] = [self.spin[0], self.spin[1] - 1]
            clock_t[clock_text(m)] = [f, f_end] if f != ev[1][0] - 1 else [f, f_end]
        clock_t['6:03 PM'] = [FE['clock-603'], self.spin[0] - 1]
        clock_t['off (BLACK)'] = [self.black[0], self.black[1] - 1]
        clock_t['positions'] = {**CLOCK_XY_SEG, 'else': CLOCK_XY}
        timings = {
            'clock': clock_t,
            'label': {'frames': [self.f_label0, self.f_freeze - 1], 'fade_in': [self.f_label0, self.f_label0 + 7],
                      'off_segments': sorted(LABEL_OFF_SEG | {'BLACK'}), 'first_drawn': None},
            'tally': {'RULES BROKEN: 3': [self.f_label0, self.f_tick - 1], 'RULES BROKEN: 4': [self.f_tick, self.f_freeze - 1],
                      'tick_pop': [self.f_tick, self.f_tick + TALLY_TICK - 1], 'positions': {**TALLY_XY_SEG, 'else': TALLY_XY},
                      'off_segments': sorted(TALLY_OFF_SEG | {'BLACK'})},
            'notification': {'banner': [self.note_words_f[0], self.note_f1 - 1],
                             'words': dict(zip(NOTE_WORDS, self.note_words_f)),
                             'tail': [self.s10['f0'] + NOTE_TAIL_LF[0], self.s10['f0'] + NOTE_TAIL_LF[2] - 1],
                             'card_on_phone': [self.s10['f0'] + nt['card_from_lf'], self.s10['f1'] - 1]},
            'rule_strip': {'slide_in': [self.f_strip, self.f_strip + STRIP_SLIDE - 1], 'held': [self.f_strip, self.black[0] - 1],
                           'loop_round_6': [self.f_strip + STRIP_SLIDE, self.f_strip + STRIP_SLIDE + STRIP_LOOP - 1],
                           'off_on_cut_to_black': self.black[0], 'position': self.strip_pos},
            'black': [self.black[0], self.black[1] - 1],
            'freeze': {'flash': [self.f_freeze, self.f_freeze + 2], 'loop_draw': [self.f_freeze, self.f_freeze + 4],
                       'punch': [self.f_freeze, self.f_freeze + self.freeze_punch['frames'] - 1],
                       'end_card': [self.f_freeze, self.N - 1], 'cta_darken_from': self.f_cta},
            'sign': self.tracks['sign'],
        }
        lab = [r for r in boxes if r['name'] == 'label']
        timings['label']['first_drawn'] = lab[0]['frames'][0] if lab else None
        (EP / 'edit' / 'overlays.json').write_text(json.dumps({
            'how': 'Every screen-overlay and caption box the edit draws (src/edit.py, Part 4 story v2), per run of frames with '
                   'the same box (frames inclusive). kind: caption | overlay | endcard; checked = settled (from its 4th '
                   "frame; the end card after its 0.32 s bounce; the strip once it has landed). 'texts' = every overlay "
                   "text drawn, per run of frames. 'events' = each edit_only event (and the '(edit)' part of the scare "
                   "peak) with the element(s) that show it on its frame. 'timings' = each overlay's frames. 'picture' = the "
                   'picture-level effects (shake, grade, black, freeze). Nothing is drawn on the BLACK.',
            'fps': FPS, 'safe_zone': list(SAFE), 'boxes': boxes, 'texts': texts, 'events': events, 'timings': timings,
            'layout': {'caption_positions': self.cap_choice, 'caption_y_candidates': CAP_Y_CANDIDATES,
                       'clock': CLOCK_XY, 'clock_per_segment': CLOCK_XY_SEG, 'tally': TALLY_XY, 'tally_per_segment': TALLY_XY_SEG,
                       'label_y': LABEL_Y, 'label_off_segments': sorted(LABEL_OFF_SEG), 'tally_off_segments': sorted(TALLY_OFF_SEG),
                       'hud_hand_margin': HUD_HAND_MARGIN, 'hud_face_margin': HUD_FACE_MARGIN, 'hud_band_bottom': HUD_BAND_BOTTOM,
                       'notification_box': NOTE_BOX, 'freeze_punch': self.freeze_punch, 'freeze_loop_source_px': self.freeze_loop,
                       'strip': self.strip_pos},
            'picture': {'shakes': self.tl['shakes'], 'punch_ins': self.tl['punch_ins'], 'freeze_punch': self.freeze_punch,
                        'grade': Grade.NOTE + f' (LIFT {Grade.LIFT}, KNEE {Grade.KNEE}, lift f0-f{self.grade.lift_until - 1})',
                        'black': [self.black[0], self.black[1] - 1],
                        'freeze': [self.f_freeze, self.N - 1], 'freeze_source': self.SEG['FREEZE']['source'],
                        'cta_darken_from': self.f_cta},
        }, indent=1))
        print(f'wrote edit/captions.json ({len(caps)} captions) and edit/overlays.json ({len(boxes)} box runs, {len(texts)} text runs)')


# ----------------------------------------------------------------------------- tracks (edit/tracks.json)
TRACK_KEYS = ('brodyHeadBox', 'brodyFaceBox', 'brodyBodyBox', 'miloHeadBox', 'miloFaceBox', 'guestHeadBox', 'guestPeepBox',
              'guestHandLBox', 'guestHandRBox', 'phone0Box', 'phone1Box', 'slideBox')
FACE_COS = 0.3  # a printed face counts as visible when it turns at least this far toward the lens (cos of the angle)
HAND_ALL_KEYS = ('guestHandLParts', 'guestHandRParts', 'guestForearmLParts', 'guestForearmRParts')  # every hand part of
#   the monster (each finger segment, the palm, the forearm; one screen box per mesh, src/track_page.js) in every shot
#   it is on screen: keep-clear for the captions AND the HUD (the task: 'stay clear of its hand and fingers')
STRIP_TOP = 172  # px: the rule strip's ink top in S08c (the top of the safe zone, + 12)


def sane(b, lim=2600):
    """A tracked box that is on screen and not a near-plane projection blow-up, else None."""
    if not b or any((v is None or not math.isfinite(v) or abs(v) > lim) for v in b):
        return None
    if b[2] <= 0 or b[0] >= W or b[3] <= 0 or b[1] >= H or b[2] - b[0] > 2200 or b[3] - b[1] > 2600:
        return None
    return [round(float(v), 1) for v in b]


def clip_box(b):
    return None if b is None else [max(0.0, b[0]), max(0.0, b[1]), min(float(W), b[2]), min(float(H), b[3])]


def hand_part_boxes(row):
    """Every on-screen hand part box of one tracked frame (HAND_ALL_KEYS), widened to whole pixels (floor / ceil), with
    the boxes that sit wholly inside another one dropped (the knuckles inside the palm, a joint cap inside its finger
    segment): the same area, fewer boxes."""
    bs = []
    for k in HAND_ALL_KEYS:
        for b in (row.get(k) or []):
            b = clip_box(sane(b))
            if b and b[2] > b[0] and b[3] > b[1]:
                bs.append([math.floor(b[0]), math.floor(b[1]), math.ceil(b[2]), math.ceil(b[3])])
    bs = sorted({tuple(b) for b in bs}, key=lambda b: -(b[2] - b[0]) * (b[3] - b[1]))
    keep = []
    for b in bs:
        if not any(k[0] <= b[0] and k[1] <= b[1] and k[2] >= b[2] and k[3] >= b[3] for k in keep):
            keep.append(b)
    return [list(b) for b in keep]


def build_tracks():
    """edit/tracks.json (Part 4, story v2) from the scene-camera measurements (render/track/<SEG>.json, src/track.js),
    and the layout decisions that follow from them (the notification's tail and word frames, the rule strip's place,
    the freeze punch-in and loop, the back-wall sign)."""
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    assert tl['story_version'] == 2 and tl['frames'] == N_FRAMES
    SEG = {s['id']: s for s in tl['segments']}
    R = {p.stem: json.loads(p.read_text())['rows'] for p in sorted((EP / 'render' / 'track').glob('*.json'))}
    out = {'version': 1, 'part': 4, 'story_version': 2, 'fps': FPS, 'size': [W, H], 'segments': {}, 'faces': {},
           'heads': {}, 'keep_clear': [], 'hand_parts': []}
    for sid, s in SEG.items():
        if s['kind'] == 'clip':
            assert sid in R and len(R[sid]) == s['frames'], (sid, len(R.get(sid, [])), s['frames'])
    sign = {}
    for sid, rows in R.items():
        seg = {k: [sane(r.get(k)) for r in rows] for k in TRACK_KEYS}
        for who in ('brody', 'milo'):
            seg[who + 'FaceCos'] = [r.get(who + 'FaceCos') for r in rows]
        if sid == 'S10':
            seg['cardQuad'] = [r.get('cardQuad') for r in rows]
            seg['cardCentre'] = [r.get('cardCentre') for r in rows]
            seg['screenMode'] = [r.get('screenMode') for r in rows]
            seg['cardCos'] = [r.get('cardCos') for r in rows]
        seg = {k: v for k, v in seg.items() if any(x is not None for x in v)}
        out['segments'][sid] = seg
        sv = [r.get('signVis') or {} for r in rows]
        sign[sid] = {'frames_in_frustum': sum(1 for v in sv if v.get('inFrustum')), 'max_seen_share': max((v.get('share') or 0) for v in sv)}
        # visible faces: the boys' head boxes where the printed face turns toward the lens (the grade leaves them be);
        # keep-clear: the face decal's box, less its top 28% (the beanie / hair); heads: for the HUD
        for who in ('brody', 'milo'):
            cos = seg.get(who + 'FaceCos')
            hb = seg.get(who + 'HeadBox')
            if hb:
                out['heads'].setdefault(sid, {})[who] = [clip_box(b) for b in hb]
            if not cos:
                continue
            vis = [c is not None and c >= FACE_COS for c in cos]
            heads = [b if v else None for b, v in zip(seg.get(who + 'HeadBox', [None] * len(cos)), vis)]
            faces = [b if v else None for b, v in zip(seg.get(who + 'FaceBox', [None] * len(cos)), vis)]
            if any(heads):
                out['faces'].setdefault(sid, {})[who] = heads
            if any(faces):
                seg[who + 'FaceKeep'] = [None if b is None else clip_box([b[0], round(b[1] + 0.28 * (b[3] - b[1]), 1), b[2], b[3]])
                                         for b in faces]
                out['keep_clear'].append({'name': f'{sid} {who} face', 'segment': sid, 'kind': 'face',
                                          'per_frame': f'segments.{sid}.{who}FaceKeep'})
        # its brass lens is its face: keep-clear wherever it is on screen
        if seg.get('guestPeepBox'):
            seg['guestPeepKeep'] = [clip_box(b) for b in seg['guestPeepBox']]
            out['keep_clear'].append({'name': f'{sid} its lens', 'segment': sid, 'kind': 'face',
                                      'per_frame': f'segments.{sid}.guestPeepKeep'})
        # every hand part on screen, in every shot it is in (captions and the HUD keep clear of them)
        allp = [hand_part_boxes(r) or None for r in rows]
        if any(allp):
            seg['guestHandAll'] = allp
            out['keep_clear'].append({'name': f'{sid} its hand', 'segment': sid, 'kind': 'hand',
                                      'per_frame': f'segments.{sid}.guestHandAll', 'parts': True})
            out['hand_parts'].append({'name': f'{sid} its hand parts', 'segment': sid,
                                      'per_frame': f'segments.{sid}.guestHandAll'})
        # S15 (and the freeze): the green slide on the line is the clue / the [TELL]
        if sid == 'S15' and seg.get('slideBox'):
            seg['slideKeep'] = [clip_box(b) for b in seg['slideBox']]
            out['keep_clear'].append({'name': 'S15 the green slide', 'segment': sid, 'kind': 'clue',
                                      'per_frame': 'segments.S15.slideKeep'})
    # the back-wall sign 'OPEN 24 HOURS' (data.OVERLAYS: 'when the back wall is in frame (S11, S13)'): measured from the
    # cameras (src/track_page.js signVis: the blank panel's corners in the frustum and a 9 x 3 ray-cast visibility grid)
    in_frame = {k: v for k, v in sign.items() if v['frames_in_frustum']}
    out['sign'] = {'drawn': False, 'per_segment': sign, 'in_frame': in_frame,
                   'why': ("not drawn: the back wall's sign panel is never in frame in S11a/b/c (their camera looks at "
                           "the dryer wall; the panel is outside the frustum on every frame) or S13 (its camera stands "
                           "behind the back wall, which the set hides there, sign included); the only shots that see the "
                           "panel are S14a/S14b, where ~60% of it shows as a sliver behind Milo's hair at the frame's top "
                           "right, mostly outside the safe zone (x up to 1056): a cut-off 'OPEN 24 HO' there would read as "
                           "a compositing error, and data.OVERLAYS names S11/S13 only. Never doubled (the 3D panel is blank).")}
    # B10: the notification. Each word's onset frame (audio/word_times.json B10 line 1); the banner's F4 hold (the
    # line's end + 0.15 s, before the cut); the tail's tip: on the card on Brody's phone, 10 px off the card's lower
    # (on-screen) edge, toward the banner; the words go on the 3D card from the frame the card shows (screen 'notify')
    W_ = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
    nl = next(l for l in W_ if l['beat'] == 'B10' and l['sentence'] == 1)
    assert [w['w'] for w in nl['words']] == NOTE_WORDS, nl['words']
    wf = [onset_frame(w['start']) for w in nl['words']]
    s10 = SEG['S10']
    f1 = min(fr(nl['t1'] + LINE_HOLD), s10['frame1']) - 1
    quad = out['segments']['S10']['cardQuad']
    tips = []
    for q in quad:
        if not q:
            tips.append(None); continue
        cx = sum(p[0] for p in q) / 4
        tips.append([round(cx, 1), round(max(p[1] for p in q) + 10, 1)])
    notify_lf = next(e['local_frame'] for e in tl['events'] if e['id'] == 'notification')
    out['notification'] = {'word_frames': wf, 'words': NOTE_WORDS, 'banner_frames': [wf[0], f1], 'box': list(NOTE_BOX),
                           'tail_lf': list(NOTE_TAIL_LF), 'tail_tip': tips, 'card_from_lf': notify_lf,
                           'how': "banner = Brody's caption for 'Your nuggets were delivered.' (A8; F4 hold: the line's end + "
                                  "0.15 s); tail tip = the card's centre x, 10 px under its lowest on-screen corner (the card "
                                  "lies upside down to the lens), from cardQuad (the 3D card's four tracked corners); the "
                                  "words also go on the 3D card from the frame it shows (timeline 'notification')"}
    # the rule strip (B16, S08c): at the top of the safe zone (ink top STRIP_TOP), centred in it; the clock moves to the
    # right wall and the label and tally are off for the shot (edit.py LABEL_OFF_SEG / TALLY_OFF_SEG)
    out['strip'] = {'scale': 1.0, 'cx': (SAFE[0] + SAFE[2]) / 2, 'ink_top': STRIP_TOP, 'segment': 'S08c',
                    'how': f'ink top y {STRIP_TOP}, centred on the safe zone; over the wall and the top of the doorway, above '
                           "Brody (src/check_picture.py tests every frame against his head box)"}
    # the freeze frame (S15's last frame): the green slide (the [TELL]); the marker loop rings it (its box +
    # FREEZE_LOOP_MARGIN); C5 punch-in: 100% -> up to 120%, eased out over 8 frames, centred on the slide: for the largest
    # zoom (1% steps from 1.20) a fixed point keeps the loop (with its stroke) inside the safe zone and above the end
    # card's top - 10, the slide above y 700 (C5), and the lit sidewalk out of the end-card box (C5 / timeline layout: only
    # black street inside x 85-915, y 715-1275); the fixed point nearest the slide's centre
    src = next(s for s in tl['segments'] if s['id'] == 'FREEZE')['source']
    last = R[src['segment']][src['local_frame']]
    sb = last['slideBox']
    centre = [round((sb[0] + sb[2]) / 2, 1), round((sb[1] + sb[3]) / 2, 1)]
    rx = round((sb[2] - sb[0]) / 2 + FREEZE_LOOP_MARGIN, 1)
    ry = round((sb[3] - sb[1]) / 2 + FREEZE_LOOP_MARGIN, 1)
    fz = read_frames(EP / SEG[src['segment']]['clip'], {src['local_frame']})[src['local_frame']]
    Y = np.asarray(fz.convert('L'), np.float32)
    edge = []  # the sidewalk's lit edge: per column, the lowest y (above y 1100) whose luma is over 40
    for x in range(0, W, 8):
        col = np.nonzero(Y[:1100, x] > 40)[0]
        edge.append((x, int(col.max()) if len(col) else 0))
    card_top = CTA_XY[1] - CTA_CARD[1] / 2
    rr = 1.06  # the loop's wobble and overshoot
    cons_x = [(centre[0] - rx * rr - 8, SAFE[0], SAFE[2]), (centre[0] + rx * rr + 8, SAFE[0], SAFE[2])]
    cons_y = [(centre[1] - ry * rr - 8, SAFE[1], card_top - 10), (centre[1] + ry * rr + 8, SAFE[1], card_top - 10),
              (sb[3], 0, 700)]

    def fix_range(cons, z):
        """The fixed points f with lo <= f + (p - f) * z <= hi for every (p, lo, hi), as an interval (z > 1)."""
        lo = max((p * z - hi) / (z - 1) for p, _, hi in cons)
        hi = min((p * z - l_) / (z - 1) for p, l_, _ in cons)
        return lo, hi

    def street_ok(z, fx, fy):
        for x, y in edge:
            xs = fx + (x - fx) * z
            if 85 - 8 <= xs <= 915 + 8 and fy + (y - fy) * z > 715 - 3:
                return False
        return True

    zoom, fix = 1.0, tuple(centre)
    for z in np.arange(1.20, 1.0049, -0.01):
        (xl, xh), (yl, yh) = fix_range(cons_x, z), fix_range(cons_y, z)
        if xl <= xh and yl <= yh:
            fx = float(min(max(centre[0], xl), xh))
            cands = [float(y) for y in np.arange(max(yl, centre[1]), yh + 1e-6, 1.0)] or [float(min(max(centre[1], yl), yh))]
            fy = next((y for y in cands if street_ok(z, fx, y)), None)
            if fy is not None:
                zoom, fix = round(float(z), 2), (round(fx, 1), round(fy, 1))
                break
    punch = {'zoom': zoom, 'fix': list(fix), 'frames': FREEZE_PUNCH_FRAMES}
    z, (fx, fy) = zoom, fix
    after = lambda p: [round(fx + (p[0] - fx) * z, 1), round(fy + (p[1] - fy) * z, 1)]  # noqa: E731
    out['freeze'] = {'source': src, 'slideBox': sb, 'slideCentre': last.get('slideCentre'),
                     'loop': {'centre': centre, 'rx': rx, 'ry': ry, 'margin': FREEZE_LOOP_MARGIN}, 'punch': punch,
                     'sidewalk_edge': edge,
                     'after_punch': {'slideBox': after(sb[:2]) + after(sb[2:]), 'loop_centre': after(centre),
                                     'loop_rx': round(rx * z, 1), 'loop_ry': round(ry * z, 1)}}
    out['how'] = (
        "Part 4 (story v2) tracked positions (pixels at 1080x1920, origin top-left; segment-local frames). Measured, not "
        "guessed: src/track.js loads each shot's own scene module (tools/storyboard/scenes/ep04/...) in headless Chromium "
        "exactly as render_timeline.py does (params {segment, seg, dur, fps}), steps it with its own update(t) to every frame "
        "and projects world points with the module's own camera (src/track_page.js; S01a's frame-1 view offset and S06's "
        "punch-in included): boxes = every visible mesh vertex projected, so they are tight. A box is dropped (None) where "
        f"it is off screen or a near-plane blow-up; keep-clear boxes are clipped to the frame. faces = the boys' head boxes "
        f"where the printed face turns toward the lens (cos >= {FACE_COS}); <who>FaceKeep = the face decal's box less its top "
        "28% (beanie/hair), the keep-clear for captions and overlays; heads = the boys' head boxes (the HUD keeps off them "
        "too); its brass lens (its face) is keep-clear wherever it is on screen; guestHandAll = one tight box per mesh of "
        "its hands and forearms (each finger segment, the palm) in every shot it is in: keep-clear for the captions and "
        "the HUD; S10: cardQuad = the four corners (TL, TR, BR, BL of the card as it reads) of the plain notification card "
        "on Brody's screen (lib/ep04-shots-laund.js screenTex 'notify'), the anchor of the notification's tail and of its "
        "words on the phone; S15: slideBox = the lone green slide on the line (the freeze's [TELL]); sign = the back-wall "
        "sign panel's visibility per shot; strip = the rule 6 strip's place; freeze = the punch-in and the loop. Local "
        "three.js render data, not AI output.")
    (EP / 'edit' / 'tracks.json').write_text(json.dumps(out, separators=(',', ':')))
    print(f"wrote edit/tracks.json: {len(out['segments'])} segments, faces in {sorted(out['faces'])}, "
          f"{len(out['keep_clear'])} keep-clear entries; notification words at {wf}, banner {out['notification']['banner_frames']}; "
          f"freeze loop {out['freeze']['loop']} -> {out['freeze']['after_punch']}, punch {punch}; sign in frame: {in_frame}")


def encoder(path, size, crf=15, intra=None, first=0):
    """x264 over a stdin pipe (bt709, tv range). intra = (f0, f1): every frame of that run is coded as a keyframe (the
    BLACK: an inter-coded black frame can keep a 1-2/255 ghost of the frame before; intra-coded flat black decodes to
    exactly 0). first = the edit frame of the pipe's frame 0 (a --range preview)."""
    vf = (f'scale={size[0]}:{size[1]}:flags=lanczos:out_color_matrix=bt709:out_range=tv' if size != (W, H)
          else 'scale=out_color_matrix=bt709:out_range=tv')
    kf = ['-force_key_frames', f'expr:between(n+{first},{intra[0]},{intra[1] - 1})'] if intra else []
    return subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                             '-i', '-', '-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', str(crf), '-threads', '2',
                             *kf, '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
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
        enc = encoder(out, size, crf=16, intra=ed.black, first=fa)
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
    enc = encoder(out, (W, H), crf=15, intra=ed.black)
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
