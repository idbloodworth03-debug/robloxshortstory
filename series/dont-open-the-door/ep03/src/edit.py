#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v3): the picture edit (VIDEO_RULES step 5, Parts C4, C5, F). Adapted from Part 2's.

The 33 frame-exact clips of edit/timeline.json, the edit-made BLACK (true black) and the FREEZE (S19c's last frame held),
with every edit-level effect (the two frame shakes of timeline.json shakes[], a light cold-shadow grade with a shadow
lift on the dark opening B01-B06, C4's 25% crush on B16's dead silence, the freeze: red flash, tint, vignette, the
punch-in, the circle and the end card), every edit_only event's picture (the corner clock and its flips, pulse and spin,
the top label, the tally and the 'RULE 3: BROKEN' stamp, the rule 3 strip, Brody's name tag, the '(OUT LOUD)' tag),
the captions (F2-F4) and the two sound captions (F5). Writes the picture master (no sound; the sound step muxes the mix):

    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py                  # render/picture.mp4 + edit/captions.json + edit/overlays.json
    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py --range 26 33    # preview render/preview/edit-26.00-33.00.mp4 (540x960)
    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py --frames 36.3 --fi 1089,2453 [--out-dir DIR]  # full-res PNGs
    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py --layout-only    # edit/captions.json + edit/overlays.json only
    .venv/bin/python series/dont-open-the-door/ep03/src/edit.py --tracks         # edit/tracks.json from render/track/*.json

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
from make_animatic import (CAP_MAX_W, CAP_SIZE, FONT_HAND, GREEN, POP, PURPLE, RED, WHITE, YELLOW,  # noqa: E402
                           bounce, ease, ease_out, fit_size, font, heart, put, text)
import data as D  # noqa: E402  (the locked script: overlay texts, the rule strip, CTA)

W, H, FPS = 1080, 1920, 30
N_FRAMES = 2601
fr = lambda t: int(math.floor(t * FPS + 0.5 + 1e-7))  # noqa: E731  (event/segment frames: timeline.json's rounding)
onset_frame = lambda t: int(math.floor(t * FPS + 1e-7))  # noqa: E731  (the frame that contains a word's onset)
SAFE = (80, 160, 920, 1420)  # F1: x0, y0, x1, y1
HEX = lambda c: '#%02X%02X%02X' % tuple(c[:3])  # noqa: E731
COLOURS = {'white': WHITE, 'yellow': YELLOW, 'red': RED, 'green': GREEN, 'purple': PURPLE}
INK = (40, 42, 70)  # the rule strip: dark-blue marker ink (Part 2's strips)
PAPER = (236, 226, 184)

# ----------------------------------------------------------------------------- captions (F2-F4)
DISPLAY_PHRASES = [  # F3 "use digits in the captions" (as the plans in beats.json spell them)
    (('rule', 'three'), ('RULE', '3')), (('one', 'thousand'), ('1K', '')), (('part', 'four'), ('PART', '4')),
]
SPEAKER_COLOUR = {'NARRATOR': WHITE, 'BRODY': GREEN, 'MILO': WHITE}  # F3; Milo out loud: white, in quote marks
QUOTE_OPEN, QUOTE_CLOSE = '“', '”'
MIN_CAP = 8
F3_MAX_CHARS, F3_MAX_WORDS = 14, 3
LINE_HOLD = 0.15  # F4: a line's last chunk holds to the end of the line + 0.15 s (or the beat's end, or the next line)
# F3 ("chunks are 1-3 words and at most 14 characters"): the plan chunks of beats.json that break it, each split at a
# word boundary into F3 chunks (the plan's order, words, colours and key words are kept; the character count is the
# caption as drawn, without Milo's quote marks; a narrator chunk drops its lone full stop). Without the split each would
# shrink to 55-75 px (F2 shrinks only to fit 760 px), half the size of its neighbours on a phone. Each split keeps every
# part at >= 8 frames from its own words (F4), except where noted.
F3_SPLITS = {
    ('B02', "IT'S BEEN USING"): ["IT'S BEEN", 'USING'],
    ('B04', 'IT TAKES WHOEVER'): ['IT TAKES', 'WHOEVER'],
    ('B09', 'NEVER LOOK THROUGH'): ['NEVER LOOK', 'THROUGH'],
    ('B13', 'IT CAN FIND HIM'): ['IT CAN', 'FIND HIM'],  # 'IT CAN' 7 frames of words: F4 pushes 'FIND HIM' 1 frame
    ('B14', 'ALL DAY, THE LIGHT'): ['ALL DAY,', 'THE LIGHT'],
    ('B14', 'WE SLEEP STRAIGHT'): ['WE SLEEP', 'STRAIGHT'],
    ('B14', "THE SUN'S GOING DOWN."): ["THE SUN'S", 'GOING DOWN.'],
    ('B14', 'WHEN THE LIGHT GOES,'): ['WHEN THE', 'LIGHT GOES,'],
    ('B15', 'HAS NO BATTERIES.'): ['HAS NO', 'BATTERIES.'],
    ('B16', 'IT SWITCHED DOORS.'): ['IT SWITCHED', 'DOORS.'],
    ('B18', "DON'T TURN AROUND."): ["DON'T TURN", 'AROUND.'],
    ('B18', "WHAT'S BEHIND ME?"): ["WHAT'S", 'BEHIND ME?'],
    ('B19', 'BEFORE BRODY TURNS'): ['BEFORE BRODY', 'TURNS'],
}
CAP_Y = 1210  # F2: capitals centre
CAP_Y_LOW = 1366  # the lowest capitals centre whose ink (54 px under it) stays inside the safe zone (y 1420)
CAP_Y_CANDIDATES = (1210, 1250, 1290, 1330, CAP_Y_LOW, 1170, 1130)  # tried in order per shot until no keep-clear area
#   is touched: the band and below it first (F2), then just above it (S02b: its resting right hand, x 115-404, fills the
#   band's left end from y 1206 down while its other hand sits at y 892-1065)
CAP_KEEP_MARGIN = 6  # px between a caption's ink box and a keep-clear area
# caption centre (x, capitals y) forced for a shot (judgement, from the tracks and the frames), else the first candidate
# above that keeps every caption popping in that shot clear of every keep-clear area on all of its frames:
CAP_POS_SEG = {
    'S08a': (540, 396),  # THE REVEAL: its reaching hand fills x 540-1050, y 790-1460 (the caption band and everything
    #                      under it) down to Brody's beanie: B07's caption sits on the wall above its head, under the clock
}
CAP_POS_BEAT = {'B19': (500, 1344)}  # F2: under the end card
CAP_POS_CHUNK = {  # one chunk's own position (judgement, from the tracks and the frames)
    ('B15', 'I GOT IT!'): (540, 560),  # S18's dive (L1-L29): Brody slides in under the couch flat out, his body from
    #   y 662 (L17-L18, the slide's rise) down to the frame's bottom and both arms spread across the band: the line sits
    #   above him, on the couch's dark back (ink y 506-613, >= 49 px over his body box on all of its frames); 'CATCH!'
    #   (after the pop-up, L43-L60) takes the band again
}
CAP_HOLD_EVENTS = ('pop-up',)  # picture changes inside a clip that end a line's hold like a cut (F4): S18's pop-up
#   (L30: the whip from the couch ends and Brody pops up into 'I GOT IT!''s spot, his face at y 565-795)
RULE_STRIP_BEATS = ('B09', 'B10')  # captions below the strip (RULES_OVERLAY_INTRO, F2 'under a document overlay')

# sound captions (F5): (event, word, font size, capitals centre, align). 1.34x the caption size (156 px); the CTA (174 px)
# stays the biggest text. RRRIP.: on the falling blind, clear of Milo's head and hands (measured, edit/tracks.json S06c);
# CREEEAK.: on the black, right side (data.OVERLAYS): right-aligned 8 px inside the safe zone's right edge (its pop
# shake stays inside), at 120 px so the eight letters sit right of centre (at 156 px they would span the whole width)
SOUND_CAPS = [('rrrip-caption', 'RRRIP.', 156, (600, 762), 'center'), ('black', 'CREEEAK.', 120, (912, 850), 'right')]
SOUND_HOLD = 0.5
CRUSH, CRUSH_RAMP = 0.25, 6  # C4: B16's scripted dead silence ('total digital silence after doors', beats.json B16 sfx;
#   timeline 'drift': every sound cuts dead at the end of 'doors') crushes the picture 25% toward black, from the first
#   frame after 'doors' ends (audio/word_times.json) to the scare peak, which releases it on its cut; in over 6 frames

# ----------------------------------------------------------------------------- overlays (F6)
LABEL_TEXT = "DON'T OPEN THE DOOR - PART 3"
LABEL_Y = 200
LABEL_SEG = {'S05d': (920, 'right', 36), 'S05c': (920, 'right', 36),  # (x, align, size): in the two dusk strip shots
             #   its brass peephole (its face) sits top left at x 158-303, y 74-218, under the label's left end: the
             #   label moves right (right edge on the safe zone's) at 36 px, 26 px clear of it
             'S04': (84, 'left', 34),  # S04: its head (x 669-994, y 67-434) fills the top right; the centred label ran
             #   'PART 3' across it: left-aligned at 34 px the ink ends ~28 px short of the head
             # STEP 6, ITEM 14 (the creator: 'Move them clear'): (x, align, size, y) in the shots where the label sat on
             # its hand parts (fingers, palm, forearm; edit/tracks.json hand_parts, every frame of the shot): one steady
             # spot per shot, >= HUD_HAND_MARGIN px off every hand part, inside the safe zone, above the caption band
             # (ink bottom <= HUD_BAND_BOTTOM), clear of every head and face; measured on every frame, see
             # src/check_picture.py check_hud_clear_hand_parts
             'S05a': (W / 2, 'center', 38, 1035),  # S05a: the creep covers the whole top of frame down to y ~1004 over
             #   the shot (the arm comes in from the top): the HUD block drops under it, the label first (ink y 1016-1054,
             #   12 px under its lowest hand part), the clock and the tally in a row under it (y 1064-1120), 35 px over
             #   the caption ('IT TAKES', ink top 1155)
             'S09b': (W / 2, 'center', 38, 923),  # S09b (the punch; its forearm, newly tracked, crosses the whole top
             #   two thirds down to y ~880 on the left): the same block under it (label ink y 904-942, clock / tally row
             #   y 962-1018), far over the captions (ink top >= 1150)
             'S15': (84, 'left', 36, LABEL_Y),  # S15: its fingers fill the top right (x >= 719, y 84-484): the label
             #   moves left (ink x 84-675, 44 px clear) at 36 px, over the dark top left; its brass peephole (its face,
             #   y 253-365) stays 35 px under the ink
             'S05d': (84, 'left', 32, 953), 'S05c': (84, 'left', 32, 953),  # S05d / S05c (the dusk strip; the same
             #   set-up): its fingers lie across the whole frame from the top right down to y ~1070 (x >= 632 there); the
             #   only space wide enough for the label is under the fingertips, left (x 84-610, y 936-970), at 32 px (at 34
             #   px it does not fit: 559 px wide in a 540 px gap); the clock stays in its corner (41 px clear of them)
             }
LABEL_OFF_SEG = {'S05b', 'S07', 'S13'}  # STEP 6, ITEM 14: the shots with no clear spot for the label (it is off there,
#   for that shot alone): S05b (its fingers sweep the top 860 px and Brody's head box the left half under them; the
#   widest gap is 480 px, the label needs >= 526 at 32 px), S07 (the sprint: its arm and hand sweep the whole safe zone
#   but a 140 px strip at the right edge), S13 (its lit head fills the top middle, its fingers the top right, Brody's
#   head the right half and its hanging hand the left: no gap wider than 280 px clear of hands and heads)
CLOCK_XY = (84, 300)
CLOCK_XY_SEG = {
    'S01': (670, 370),  # S01 is Part 2's last shot continued (its S12 composition): the corner spot sits on the side of
    #                     Brody's head and his beanie, so the clock opens where Part 2 ended it, on the door's blank
    #                     right panel, and takes its corner on the cut to S02a (Part 2 precedent)
    'S14': (84, 290),  # S14 (the time-lapse): Brody's face box reaches up to y 324 under the clock's corner on its first
    #                    frame (the clock spins from this cut): 10 px up keeps it clear
    'S15': (84, 414),  # S15: its brass peephole (its face) sits at x 194-296, y 253-365, behind the corner spot: the
    #                    clock drops under it (19 px clear) for the shot
    # STEP 6, ITEM 14 (the creator: 'Move them clear'): where the clock sat on its hand parts
    'S05a': (84, 1092),  # S05a: under the label, in the row with the tally (ink y 1064-1120): the creep covers the top
    'S05b': (84, 560),  # S05b: its fingers sweep the top: the clock drops under them on the left (ink y 532-588, 16 px
    #                     under its lowest hand part there), over Brody's head box (top y 720)
    'S09b': (84, 990),  # S09b: under the label, in the row with the tally (ink y 962-1018)
    'S19b': (84, 940),  # APPROVED ROUGH-CUT CHANGE 1 (the creator: 'approved with your recommendations'): the S19b close
    #   fills the corner spot with its fingers (its hand parts run from the top-left corner down to y ~850): the clock
    #   moves off them onto the dark door, frame left: its ink x 84-326, y 912-968, under every hand part in that
    #   column (their lowest bottom there: y 578) and above Brody's head box (its highest top over the push: y 987)
    #   through the whole 3D push; src/check_picture.py tests every frame
}
TALLY_XY = (920, 284)
TALLY_XY_SEG = {'S04': (600, 380),  # S04: its head (x 669-994, y 67-434; its brass peephole, its face, x 688-726,
                #   y 262-340) fills the corner spot: the tally drops under the clock for the shot (right edge x 600: ~69
                #   px left of its head, ~30 px under the clock, far above Brody's head at y 706)
                # STEP 6, ITEM 14 (the creator: 'Move them clear'): (right edge x, centre y) where the tally sat on its
                # hand parts; one steady spot per shot (src/check_picture.py check_hud_clear_hand_parts)
                'S05a': (920, 1092),  # S05a: right, in the clock's row under the label (ink y 1073-1111)
                'S05b': (920, 883),  # S05b: under its fingers on the right, beside Brody's head (ink y 864-902)
                'S09b': (920, 990),  # S09b: right, in the clock's row under the label (ink y 971-1009)
                'S13': (531, 461),  # S13: the only clear spot wide enough: left middle, under its head box (bottom y
                #   ~425; its pop on the stamp's landing too), over its hanging hand (top y 580) and left of Brody's head
                #   box (x >= 541); right-aligned at x 531 so the 1.3x pop (x 86-531) stays inside the safe zone. The
                #   stamp flies there (stamp_path)
                'S15': (920, 428),  # S15: under its fingers (their lowest bottom on the right: y ~395), level with
                #   the clock (y 386-442): ink y 409-447
                'S05d': (432, 1005), 'S05c': (432, 1005),  # S05d / S05c: under the label, left (ink x 84-432, y 986-1024)
                }
TALLY_OFF_SEG = {'S07'}  # STEP 6, ITEM 14: no clear spot for the tally in S07 (the sprint; see LABEL_OFF_SEG)
CLOCK_OFF_SEG = {'S07'}  # STEP 6, ITEM 14: nor for the clock in S07 (1.6 s): its arm and hand sweep the whole safe zone
#   but a 140 px strip at the right edge over the shot (the clock needs 250); off for that shot alone, back on the cut
HUD_BAND_BOTTOM = 1125  # px: item 14's moved HUD keeps its ink bottom at or above this: 30 px over the caption band
#   (the CAP_Y 1210 captions' ink top, y 1155)
LABEL_TALLY_OFF_SEGS = {'S19a', 'S19b', 'S20', 'S19c'}  # APPROVED ROUGH-CUT CHANGE 1 (the creator: 'approved with your
#   recommendations'): the top label and the tally go off on the scare-peak cut (S19a's first frame, f2048; data.OVERLAYS),
#   so nothing sits on its fingers in S19 (its left hand comes in under the HUD row there); before, they stayed to the
#   freeze, where C5 takes them off with the spoken captions. Only the corner clock stays to the end (C5)
STAMP_REST = (640, 1100)  # centre at rest in S13: on the floor right of its low hand (x <= 395), under Brody's head
#   and over the B12 caption (top y 1208). F6: a stamp is never over a head or a face, on ANY of its frames: the 170%
#   slam grows up from the resting bottom edge, so its first frame reaches y ~926, >= 10 px under Brody's head box
#   (bottom y ~905 on f1089 through the stamp shake); at rest it is y ~1029-1171 (src/check_picture.py tests every frame)
STAMP_SCALE, STAMP_HOLD, STAMP_FLY = 0.66, 0.5, 0.27
STAMP_PATH = [(330, 900), (300, 600)]  # the flight's waypoints (the stamp's centre, screen px), from rest to the tally:
#   out to the left of Brody's head, up past it, into the tally. STEP 6, ITEM 14: the S13 tally moved off its fingers
#   (top right) to the left middle (TALLY_XY_SEG['S13'], centre ~(358, 461)), so the flight ends there, under its head
#   block, instead of turning right through the gap over Brody's head into the top-right corner (before: waypoints
#   (420, 458), (720, 458)). A Catmull-Rom curve through them, travelled at even speed (arc length) on the eased fly
#   clock
STAMP_FLY_W, STAMP_SHRINK = 0.45, 0.3  # in flight the stamp is 45% of its resting width (flat, ~40 px tall: it fits the
#   gap) from m 0.3 until it has passed the last waypoint, then grows into the tally's width
TAG = (200, 140, 36)  # name tag box w, h, arrow (F6)
CTA_XY, CTA_CARD, CTA_SIZE = (500, 995), (830, 560), 174
CTA_LINES = D.CTA_ALTERNATES[0][2]  # '1K LIKES = PART 4'
FREEZE_CIRCLE_R = 46
FLIP_IN = {0: 1.14, 1: 1.08, 2: 1.03}  # the clock's new reading on its event frame and the 2 after: scale
FREEZE_PUNCH_FRAMES = 8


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
    """beats.json 'captions' -> [group], extras. A group: {'chunks': [text], 'base': colour or None, 'words': {KEY:
    colour}, 'quotes': bool, 'tag': '(OUT LOUD)' or None}. Part 3's plans: 'CHUNK / CHUNK (green)', "(white, red on
    'voice')", 'Below the strip: ...', mixed-speaker beats as several groups 'A / B (white) / C / D (green) / ...', B18's
    '(OUT LOUD) tag, then "A / B." (white in quote marks, red on 'around'); then C / D (green, no tag)' and B15's
    '...; sound caption CREEEAK. (red, right side) on the black'. A wordless beat ('Sound caption ...') has no groups."""
    s = (b.get('captions') or '').strip()
    extras = {}
    if not s or s.startswith('Sound caption'):
        return [], {'sound': s}
    m = re.search(r';\s*sound caption (.+)$', s)
    if m:
        extras['sound'] = m.group(1)
        s = s[:m.start()].strip()
    tag = None
    mt = re.match(r"^\(([A-Z ]+)\) tag, then\s*", s)
    if mt:
        tag = f'({mt.group(1)})'
        s = s[mt.end():]
    if s.startswith('Below the strip:'):
        extras['below_strip'] = True
        s = s[len('Below the strip:'):].strip()
    groups, pos = [], 0
    pat = re.compile(r'\s*(?:then\s+)?(.+?)\s*\(([^()]*)\)\s*(?:/|;|$)')
    while pos < len(s):
        m = pat.match(s, pos)
        if not m or m.end() == pos:
            raise SystemExit(f"{b['id']}: cannot read the caption plan at {s[pos:]!r}")
        pos = m.end()
        body, note = m.group(1).strip(), m.group(2)
        quotes = body.startswith('"') and body.endswith('"')
        if quotes:
            body = body[1:-1]
        g = {'chunks': [c.strip() for c in body.split(' / ')], 'base': None, 'words': {}, 'quotes': False,
             'tag': tag if not groups else None}
        for item in re.split(r'[;,]\s*', note):
            item = item.strip()
            mw = re.fullmatch(r"(yellow|red|green|purple|white) on (.+)", item)
            if mw:
                for w in re.findall(r"'(.+?)'(?=$|\s|,|;)", mw.group(2)):
                    g['words'][key(w)] = COLOURS[mw.group(1)]
            elif item in COLOURS:
                g['base'] = COLOURS[item]
            elif item == 'white in quote marks':
                g['base'], g['quotes'] = WHITE, True
            elif item == 'no tag':
                g['tag'] = None
            else:
                raise SystemExit(f"{b['id']}: unknown caption note {item!r}")
        if quotes and not g['quotes']:
            raise SystemExit(f"{b['id']}: quoted chunks without 'in quote marks'")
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
    """The chunk as drawn: upper case; a narrator chunk drops a lone full stop (Part 1/2's narrator chunks keep '?' and
    '...' only)."""
    txt = txt.upper()
    if speaker == 'NARRATOR':
        txt = re.sub(r'(?<!\.)\.$', '', txt)
    return txt


def f3_ok(txt):
    t = txt.replace(QUOTE_OPEN, '').replace(QUOTE_CLOSE, '')
    return len(t) <= F3_MAX_CHARS and len(t.split()) <= F3_MAX_WORDS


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
    Part 3 adds a shadow lift on the dark opening (B01-B06, f0-f600, before the dawn frame): a toe curve
    gain(Y) = 1 + LIFT * (1 - Y/KNEE)^2 for Y < KNEE (Y = Rec.709 luma, 8-bit), RGB scaled by it (hue kept); 0 stays 0 and
    Y >= KNEE is untouched, so the night reads as darker blue-black, not grey, and the dawn's jump stays as big."""
    LIFT, KNEE = 0.50, 120.0
    NOTE = ('cold shadows: m = clip(1 - Y/0.32)^1.5 * (1 - warm) * (1 - face); R *= 1 - 0.10m, B *= 1 + 0.10m, '
            'G re-balanced so luma (Rec.709) is unchanged; warm = clip((R - B - 4)/10) in 8-bit; face = the tracked '
            'head boxes of visible faces (edit/tracks.json faces), feathered; overlays and captions are drawn after it; '
            'BLACK is not graded. Before it, on f0-f600 only (B01-B06, the dark opening): a shadow lift, RGB *= '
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
# 'picture:...' effects, or 'absent:...' for an element that must be off on that frame) that show it on its frame
EVENT_VISUAL = {
    'labels-in': ['label', 'tally', 'clock'], 'six-pulse': ['clock'], 'rrrip-caption': ['rrrip-caption RRRIP.'],
    'clock-600': ['clock'], 'rule3-strip': ['rule strip 3'], 'name-tag': ['name tag', 'rule strip 3'],
    'rule3-off': ['rule strip 3', 'picture:rule strip 3 slides out'], 'stamp': ['stamp', 'picture:shake'],
    'clock-spin': ['clock'], 'clock-558': ['clock'], 'black': ['black CREEEAK.', 'picture:black'],
    'clock-559': ['clock'], 'out-loud': ['out-loud tag'], 'tag-off': ['absent:out-loud tag', 'caption:BRODY'],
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
        assert self.tl['story_version'] == 3
        self.EVT = {e['id']: e for e in self.tl['events']}
        self.FE = {e['id']: e['frame'] for e in self.tl['events']}
        self.lines = sorted(json.loads((EP / 'audio' / 'word_times.json').read_text())['lines'], key=lambda l: l['t0'])
        self.WT = {}
        for ln in self.lines:
            self.WT.setdefault(ln['beat'], []).append(ln)
        self.tracks = json.loads((EP / 'edit' / 'tracks.json').read_text())
        assert self.tracks.get('version') == 4, 'edit/tracks.json is not Part 3 v3 (version 4): run edit.py --tracks'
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
        assert self.SEG['FREEZE']['f0'] == self.f_freeze and self.SEG['BLACK']['f0'] == FE['black']
        assert self.SEG['FREEZE']['source']['segment'] == 'S19c'
        self.f_label0 = FE['labels-in']
        self.f_label1 = min(self.SEG[s]['f0'] for s in LABEL_TALLY_OFF_SEGS) if LABEL_TALLY_OFF_SEGS else self.f_freeze
        self.f_stamp = FE['stamp']
        self.f_fly0 = self.f_stamp + fr(STAMP_HOLD)
        self.f_land = self.f_fly0 + fr(STAMP_FLY)
        self.shakes = {s['id']: s for s in self.tl['shakes']}
        assert self.shakes['stamp-shake']['frame'] == self.f_stamp and self.shakes['peak-shake']['frame'] == FE['scare-peak']
        # C4 crush: B16's dead silence, from the end of 'doors' (audio/word_times.json) to the scare peak
        t0 = max(w['end'] for l in self.WT['B16'] for w in l['words'])
        self.crush_source = "audio/word_times.json (the end of 'doors', the timeline's 'drift' event)"
        self.crush = (int(math.ceil(t0 * FPS - 1e-6)), FE['scare-peak'])  # [f0, f1)
        assert self.crush[0] == FE['drift'], (self.crush, FE['drift'])
        fz = self.tracks['freeze']
        self.freeze_punch = fz['punch']  # {'zoom', 'fix', 'frames'}: measured in build_tracks()
        self.freeze_circle = tuple(fz['circle_centre'])  # in the source frame (before the punch)
        self.strip = RuleStrip(D.RULES_OVERLAY[0], ['3. NEVER LOOK THROUGH', 'THE PEEPHOLE.', 'IT LOOKS BACK.'], 800, 1.4, 3)
        self.strip_pos = self.tracks['strip']  # per shot {scale, cx, ink_top} (build_tracks: above its head in S10a)
        vig = np.asarray(Image.radial_gradient('L').resize((W, H), Image.BILINEAR), np.float32) / 255.0
        self.VIGNETTE = (1 - 0.55 * np.clip((vig - 0.45) / 0.55, 0, 1) ** 1.5)[..., None]
        card_top = CTA_XY[1] - CTA_CARD[1] / 2
        self.UNDER_CARD = np.clip((np.arange(H, dtype=np.float32) - (card_top - 20)) / 60, 0, 1)[:, None, None]
        self.freeze_base = None
        self.grade = Grade(self.tracks, FE['dawn'])
        self.build_captions()
        self.build_sound_captions()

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

    def keep_clear(self, fi, win=None):
        """[(label, kind, box)] on frame fi in screen pixels: the visible faces (a face decal's box below its top 28%),
        the monster's brass peephole (its face), S12's brass ring, its hands where they are the subject, S16a's battery
        slot, Brody in S18's dive; all mapped through the frame's view (the shakes, the freeze punch-in). The freeze uses
        S19c's last frame (the frozen frame)."""
        seg = self.seg_of(fi)
        win = win or self.view(fi, seg)
        if seg['kind'] == 'freeze':
            sid, lf = seg['source']['segment'], seg['source']['local_frame']
        elif seg['kind'] == 'clip':
            sid, lf = seg['id'], fi - seg['f0']
        else:
            return []
        out = []
        for kc in self.tracks['keep_clear']:
            if kc['segment'] != sid:
                continue
            if 'box' in kc:
                out.append((kc['name'], kc.get('kind', 'area'), self.map_box(win, kc['box'])))
            else:
                if 'frames' in kc and not (kc['frames'][0] <= lf <= kc['frames'][1]):
                    continue
                node = self.tracks
                for k in kc['per_frame'].split('.'):
                    node = node[k]
                if lf < len(node) and node[lf]:
                    for b in (node[lf] if kc.get('parts') else [node[lf]]):
                        out.append((kc['name'], kc.get('kind', 'area'), self.map_box(win, b)))
        return out

    def hand_parts(self, fi, win=None):
        """STEP 6, ITEM 14: [(label, 'handpart', box)] on frame fi in screen pixels: every tracked hand part of the
        monster (each finger segment, the palm, the forearm; edit/tracks.json hand_parts) in any shot, mapped through the
        frame's view like keep_clear (the freeze: S19c's last frame, punched in). What the HUD keeps clear of."""
        seg = self.seg_of(fi)
        win = win or self.view(fi, seg)
        if seg['kind'] == 'freeze':
            sid, lf = seg['source']['segment'], seg['source']['local_frame']
        elif seg['kind'] == 'clip':
            sid, lf = seg['id'], fi - seg['f0']
        else:
            return []
        out = []
        for hp in self.tracks.get('hand_parts', []):
            if hp['segment'] != sid:
                continue
            node = self.tracks
            for k in hp['per_frame'].split('.'):
                node = node[k]
            if lf < len(node) and node[lf]:
                out += [(hp['name'], 'handpart', self.map_box(win, b)) for b in node[lf]]
        return out

    # ------------------------------------------------ captions
    def build_captions(self):
        """Every spoken caption chunk: from each beat's plan (beats.json 'captions', its groups in order) over the
        measured words of its lines (audio/word_times.json), one speaker per line (sentence); F3 chunks; F4 timing per
        line; one position per shot."""
        caps = []
        self.f3_splits = []
        self.tag_beat = None
        for b in self.beats:
            lines = self.WT.get(b['id'], [])
            groups, extras = parse_plan(b)
            if not lines:
                assert not groups, b['id']
                continue
            words = [w for l in lines for w in l['words']]
            line_of = [li for li, l in enumerate(lines) for _ in l['words']]
            assert key(' '.join(w['w'] for w in words)) == key(b['narration']), b['id']
            assert [l['speaker'] for l in lines] == b['speakers'], (b['id'], [l['speaker'] for l in lines], b['speakers'])
            disp = display_words(' '.join(w['w'] for w in words))
            # F3 splits inside each group (the plan's chunk list), then the spans over the beat's words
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
            # colours: each group's key words (unique in the group), else the group's base / the speaker's colour
            for gi, g in enumerate(groups):
                idx = [k for k, (_, _, gj) in enumerate(flat) if gj == gi]
                g['colour_at'] = {}
                for kw, col in g['words'].items():
                    kk = kw.split()
                    hits = []
                    for ci in idx:
                        ws = [key(w) for w in flat[ci][0].split()]
                        for j in range(len(ws) - len(kk) + 1):
                            if ws[j:j + len(kk)] == kk:
                                hits.append((ci, j))
                    if len(hits) != 1:
                        raise SystemExit(f"{b['id']}: key word {kw!r} found {len(hits)} times in its group")
                    for q in range(len(kk)):
                        g['colour_at'][(hits[0][0], hits[0][1] + q)] = col
            for ci, ((c, pc, gi), (i0, i1)) in enumerate(zip(flat, spans)):
                g = groups[gi]
                li = line_of[i0]
                if line_of[i1 - 1] != li:
                    raise SystemExit(f"{b['id']}: chunk {c!r} spans two lines")
                spk = lines[li]['speaker']
                colour = SPEAKER_COLOUR[spk]
                if g['base'] is not None and g['base'] != colour:
                    raise SystemExit(f"{b['id']}: group colour {HEX(g['base'])} vs {spk}'s {HEX(colour)} on {c!r}")
                txt = shown_text(c, spk)
                ws = txt.split()
                parts = [(w, g['colour_at'].get((ci, j), colour)) for j, w in enumerate(ws)]
                if g['quotes']:  # Milo out loud: each chunk in quote marks (white)
                    assert spk == 'MILO', (b['id'], c)
                    parts[0] = (QUOTE_OPEN + parts[0][0], parts[0][1])
                    parts[-1] = (parts[-1][0] + QUOTE_CLOSE, parts[-1][1])
                    txt = QUOTE_OPEN + txt + QUOTE_CLOSE
                if not f3_ok(txt):
                    raise SystemExit(f"{b['id']}: chunk {txt!r} breaks F3 (<= {F3_MAX_CHARS} characters, <= {F3_MAX_WORDS} "
                                     'words): add it to F3_SPLITS')
                if g['tag']:
                    assert g['tag'] == TEXTS['outloud'] and spk == 'MILO', (b['id'], g['tag'])
                    self.tag_beat = b['id']
                caps.append({'beat': b['id'], 'speaker': spk, 'line': lines[li]['sentence'], 'line_t1': lines[li]['t1'],
                             'text': txt, 'parts': parts, 'tag': g['tag'], 'plan_chunk': pc, 'italic': False,
                             'f0': onset_frame(words[i0]['start']), 'word_f': onset_frame(words[i0]['start']),
                             'word_t': words[i0]['start'], 'last_word_end': words[i1 - 1]['end'],
                             'words': [w['w'] for w in words[i0:i1]], 'late': 0, 'line_last': i1 == len(words) or line_of[i1] != li,
                             'beat_end': b['end']})
        caps.sort(key=lambda c: c['f0'])
        # F4: hold each chunk until the next one; a line's last chunk until the earliest of the line's end + 0.15 s, the
        # beat's end, the next line and the next cut after its last word (a chunk never runs a few frames into the next shot)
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
            c['size'] = fit_size(c['parts'], CAP_SIZE, CAP_MAX_W)
            c['seg'] = self.seg_of(c['f0'])['id']
        self.caps = caps
        self.place_captions()

    def cap_box(self, c, pos, scale=1.0):
        """The caption's ink box (and the '(OUT LOUD)' tag's, if any) at capitals centre `pos`."""
        t = text(c['parts'], c['size'] * scale)
        x, y = pos[0] - t.ax, pos[1] - t.ay
        box = (x + t.ink[0], y + t.ink[1], x + t.ink[2], y + t.ink[3])
        if not c.get('tag'):
            return box, None
        tg = text([(TEXTS['outloud'], WHITE)], 50 * scale, True, stroke=6, shadow=3)
        cap_top = box[1]
        ty = cap_top - 18 - (tg.ink[3] - tg.ay)
        tx = pos[0] - tg.ax
        return box, (tx + tg.ink[0], ty - tg.ay + tg.ink[1], tx + tg.ink[2], ty - tg.ay + tg.ink[3])

    def place_captions(self):
        """One caption position per shot (the shot the chunk pops in): CAP_POS_BEAT / CAP_POS_SEG if set, else the first
        of CAP_Y_CANDIDATES (x 540) that keeps every chunk popping in that shot (with its '(OUT LOUD)' tag) clear of every
        keep-clear area, by CAP_KEEP_MARGIN, on every frame it is up, and below the rule strip in B09-B10."""
        self.cap_choice = {}
        kc_cache = {}

        def kc(f):
            if f not in kc_cache:
                kc_cache[f] = self.keep_clear(f)
            return kc_cache[f]

        by_seg = {}
        for c in self.caps:
            fk = (c['beat'] if c['beat'] in CAP_POS_BEAT else
                  f"{c['beat']}:{c['text']}" if (c['beat'], c['text']) in CAP_POS_CHUNK else None)
            by_seg.setdefault((c['seg'], fk), []).append(c)
        for (sid, bk), cs in by_seg.items():
            if bk and ':' in bk:
                pos, why = CAP_POS_CHUNK[tuple(bk.split(':', 1))], 'forced (chunk)'
            elif bk:
                pos, why = CAP_POS_BEAT[bk], 'forced (beat)'
            elif sid in CAP_POS_SEG:
                pos, why = CAP_POS_SEG[sid], 'forced (shot)'
            else:
                best = None
                for y in CAP_Y_CANDIDATES:
                    hits = 0
                    for c in cs:
                        box, tag = self.cap_box(c, (540, y))
                        if c['beat'] in RULE_STRIP_BEATS and box[1] < self.strip_bottom(sid) + 10:
                            hits += 1000
                        for f in range(c['f0'], c['f1']):
                            for _, _, kb in kc(f):
                                hits += inter(box, kb, CAP_KEEP_MARGIN) + (inter(tag, kb, CAP_KEEP_MARGIN) if tag else 0)
                    if best is None or hits < best[1]:
                        best = ((540, y), hits)
                    if hits == 0:
                        break
                pos, why = best[0], 'first clear candidate' if best[1] == 0 else f'least touching ({best[1]} box-frames)'
            for c in cs:
                c['pos'] = pos
            self.cap_choice[f'{sid}' + (f'/{bk}' if bk else '')] = {'centre': list(pos), 'why': why,
                                                                    'chunks': [c['text'] for c in cs]}
        # the '(OUT LOUD)' tag holds still across one line's chunks in one shot: it pops once (with the line's first
        # chunk there) and sits at one height, above the tallest of those chunks (a smaller chunk, e.g. a shrunk 'DON'T
        # TURN', no longer drops it 8-10 px between words)
        tag_groups = {}
        for c in self.caps:
            if c.get('tag'):
                tag_groups.setdefault((c['beat'], c['line'], c['seg']), []).append(c)
        for cs in tag_groups.values():
            f0 = min(c['f0'] for c in cs)
            top = min(self.cap_box(c, c['pos'])[0][1] for c in cs)
            for c in cs:
                c['tag_f0'], c['tag_cap_top'] = f0, top

    def strip_bottom(self, sid):
        sp = self.strip_pos.get(sid)
        if not sp:
            return 0
        im = self.strip.image(sp['scale'])
        bb = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        return sp['ink_top'] + (bb[3] - bb[1])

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
        """(text, vertical squash, scale) of the corner clock on frame fi (data.OVERLAYS' corner clock). A flip: the old
        reading folds shut over the 2 frames before its event (squash 0.55, 0.15); the new one is there full height ON the
        event frame, with a small pop (FLIP_IN)."""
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
            sc = FLIP_IN.get(fi - FE['clock-600'], 1.0)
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
            sc = FLIP_IN.get(fi - FE['clock-559'], 1.0)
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

        # ---- corner clock (F6 status readout, red, top-left): on from frame 0 to the end (C5: it stays on the freeze);
        # item 14: off in CLOCK_OFF_SEG (S07) alone
        clock, sq, sc = self.clock_state(fi)
        if sid not in CLOCK_OFF_SEG:
            c = text([(clock, RED)], 56 * sc, stroke=6, shadow=3)
            cxy = CLOCK_XY_SEG.get(sid, CLOCK_XY)
            im = c.img if sq == 1.0 else c.img.resize((c.img.width, max(1, int(c.img.height * sq))), Image.BILINEAR)
            put(ov, im, cxy[0] - c.ink[0], cxy[1] - c.ay * sq)
            boxes.append(('clock', 'overlay', None, cxy[0], cxy[1] - (c.ay - c.ink[1]) * sq, cxy[0] + c.ink[2] - c.ink[0],
                          cxy[1] + (c.ink[3] - c.ay) * sq, sq == 1.0 and sc == 1.0))
            texts.append(('clock', clock))
        # ---- top label + corner tally: fade in over 0.25 s on the cut to S03 (labels-in); off on the freeze (C5);
        # item 14: off in LABEL_OFF_SEG / TALLY_OFF_SEG alone, elsewhere at LABEL_SEG / TALLY_XY_SEG's spot per shot
        la = 0.0
        if self.f_label0 <= fi < self.f_label1 and sid not in LABEL_TALLY_OFF_SEGS:
            la = min(1.0, (fi - self.f_label0 + 1) / (0.25 * FPS))
        if la > 0 and sid not in LABEL_OFF_SEG:
            lx, lal, lsz, *ly = LABEL_SEG.get(sid, (W / 2, 'center', 38))
            text_at(text(LABEL_TEXT, lsz, stroke=5, shadow=3), lx, ly[0] if ly else LABEL_Y, lal, 'label', 'overlay',
                    check=la >= 1, alpha=la)
            texts.append(('label', LABEL_TEXT))
        if la > 0 and sid not in TALLY_OFF_SEG:
            n3 = fi >= self.f_land
            s = 1 + 0.3 * max(0.0, 1 - (fi - self.f_land) / 6) if n3 else 1.0
            txt = TEXTS['tally3'] if n3 else TEXTS['tally2']
            text_at(text([(txt, RED)], 38 * s, stroke=5, shadow=3), *TALLY_XY_SEG.get(sid, TALLY_XY), 'right', 'tally',
                    'overlay', check=s == 1.0 and la >= 1, alpha=la)
            texts.append(('tally', txt))
        # ---- the rule 3 strip (B09 start -> B10 end): slides in from the right over 0.24 s on rule3-strip; held where
        # build_tracks() placed it in each shot; slides out over 0.24 s from rule3-off
        f_in, f_out = self.FE['rule3-strip'], self.FE['rule3-off']
        if f_in <= fi < f_out + fr(0.24):
            k_in = ease_out((fi - f_in + 1) / (0.24 * FPS))
            k_out = ease((fi - f_out + 1) / (0.24 * FPS)) if fi >= f_out else 0.0
            self.draw_strip(ov, sid, (1 - k_in) + k_out, boxes, fi - f_in >= 8 and k_out == 0)
            texts.append(('rule strip 3', self.strip.text))
        # ---- B10: Brody's name tag, beside his head (S11), tracked
        nt = self.tracks['name_tag']
        if sid == 'S11' and nt['lf'][0] <= lf < nt['lf'][1]:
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
                text_at(text(c['parts'], c['size'] * pop), c['pos'][0], c['pos'][1], 'center',
                        f"{c['beat']} {c['text']}", 'caption', check=age >= 3)
                texts.append(('caption', c['text']))
                if c.get('tag'):  # B18: '(OUT LOUD)', small white italic, above Milo's caption (one pop and one
                    #   height per line per shot: tag_f0, tag_cap_top from place_captions)
                    t_age = fi - c['tag_f0']
                    t_pop = POP[t_age] if t_age < len(POP) else 1.0
                    tg = text([(TEXTS['outloud'], WHITE)], 50 * t_pop, True, stroke=6, shadow=3)
                    text_at(tg, c['pos'][0], c['tag_cap_top'] - 18 - (tg.ink[3] - tg.ay), 'center', 'out-loud tag', 'overlay',
                            check=t_age >= 3)
                    texts.append(('out-loud tag', TEXTS['outloud']))
        return ov, boxes, texts

    # ---- pieces
    def draw_strip(self, ov, sid, slide, boxes, check):
        sp = self.strip_pos.get(sid) or self.strip_pos['S10a']
        im = self.strip.image(sp['scale'])
        bb0 = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        x = sp['cx'] - (bb0[0] + bb0[2]) / 2 + slide * W
        y = sp['ink_top'] - bb0[1]
        put(ov, im, x, y)
        bb = ink_box(im, x, y, thr=40)
        if bb:
            boxes.append(('rule strip 3', 'overlay', None) + tuple(float(v) for v in bb) + (check,))

    def name_tag_anchor(self, lf, win):
        """(tip x, tip y, side) of the name tag's arrow on Brody's tracked head (edit/tracks.json name_tag)."""
        nt = self.tracks['name_tag']
        hb = self.TR['S11']['brodyHeadBox'][lf]
        (hx0, hy0), (hx1, hy1) = self.to_screen(win, hb[:2]), self.to_screen(win, hb[2:])
        y = hy0 + nt['tip_frac'] * (hy1 - hy0)
        return ((hx1 + nt['gap'], y) if nt['side'] == 'right' else (hx0 - nt['gap'], y)), nt['side']

    def draw_name_tag(self, ov, lf, win, boxes, texts):
        """name-tag (B10): beside Brody's head in S11, its arrow pointing at his head (the tracked head box), never over
        his face; pops with a 0.3 s bounce (F6); the right edge held at or inside x 920 during the bounce."""
        nt = self.tracks['name_tag']
        (tx, ty), side = self.name_tag_anchor(lf, win)
        tag = self.name_tag(side)
        age = (lf - nt['lf'][0]) / FPS
        s = bounce(age, 0.3)
        im = tag.resize((max(1, int(tag.width * s)), max(1, int(tag.height * s))), Image.BICUBIC)
        ox = tx if side == 'right' else tx - im.width
        oy = ty - im.height / 2
        if ox + im.width > SAFE[2]:
            ox = SAFE[2] - im.width
        put(ov, im, ox, oy)
        boxes.append(('name tag', 'overlay', None, ox, oy, ox + im.width, oy + im.height, age >= 0.3))
        texts.append(('name tag', TEXTS['tag']))

    def name_tag(self, side):
        if not hasattr(self, '_tag'):
            self._tag = {}
        if side not in self._tag:
            bw, bh, arrow = TAG
            S = 3
            tag = Image.new('RGBA', ((bw + arrow) * S, bh * S), (0, 0, 0, 0))
            dt = ImageDraw.Draw(tag)
            bx = arrow * S if side == 'right' else 0  # the box, with the arrow on the side toward his head
            dt.rounded_rectangle((bx, 0, bx + bw * S - 1, bh * S - 1), 20 * S, fill=(0, 0, 0, 204), outline=GREEN + (255,),
                                 width=3 * S)
            if side == 'right':
                dt.polygon([(bx + 2 * S, bh * S / 2 - 22 * S), (bx + 2 * S, bh * S / 2 + 22 * S), (S, bh * S / 2)],
                           fill=GREEN + (255,), outline=(0, 0, 0, 255))
            else:
                dt.polygon([(bw * S - 2 * S, bh * S / 2 - 22 * S), (bw * S - 2 * S, bh * S / 2 + 22 * S),
                            ((bw + arrow) * S - S, bh * S / 2)], fill=GREEN + (255,), outline=(0, 0, 0, 255))
            name, rest = TEXTS['tag'].split(' - ')  # 'BRODY', a short rule, 'SURVIVAL', 'SKILLS:', 'STILL 0'
            l2, l3, l4 = rest.split(' ', 2)
            assert ' '.join((l2, l3, l4)) == rest
            sz = 28
            while sz > 18 and max(font(sz).getlength(x) for x in (l2, l3, l4)) > bw - 28:
                sz -= 1
            cx = bx + bw * S / 2
            dt.text((cx, 26 * S), name, font=font(36 * S), fill=GREEN, anchor='mm')
            dt.line([(cx - 16 * S, 47 * S), (cx + 16 * S, 47 * S)], fill=GREEN, width=3 * S)
            for y, l_ in ((70, l2), (96, l3), (122, l4)):
                dt.text((cx, y * S), l_, font=font(sz * S), fill=GREEN, anchor='mm')
            self._tag[side] = tag.resize((bw + arrow, bh), Image.LANCZOS)
        return self._tag[side]

    def stamp_path(self, tally_c):
        """The flight's curve: a Catmull-Rom spline through the rest centre, STAMP_PATH and the tally's centre, sampled
        densely, with its cumulative arc length (so the stamp travels it at even speed on the eased fly clock).
        Returns (points (k, 2), the arc-length fraction at each point, the fraction at the last waypoint)."""
        P = [np.array(p, float) for p in [STAMP_REST, *STAMP_PATH, tally_c]]
        P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
        pts, knot = [], []
        for i in range(1, len(P) - 2):
            p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
            for u in np.linspace(0, 1, 200, endpoint=False):
                pts.append(0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
            knot.append(len(pts))
        pts.append(P[-2])
        pts = np.array(pts)
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pts, axis=0).T))])
        s = s / s[-1]
        return pts, s, s[knot[-2]]

    def draw_stamp(self, ov, fi, boxes, texts):
        """F6 stamp: slams in 170% -> 100% in 0.13 s, tilted -8 deg, at 66%, growing up from its resting bottom edge;
        rests 0.5 s; flies into the corner tally in 0.27 s (the tally then ticks to 3 with a pop): along stamp_path()
        (left of Brody's head, up past it, right through the gap over it, up into the tally), shrinking to STAMP_FLY_W
        of its width and levelling out by m STAMP_SHRINK, growing into the tally's width after the last waypoint. F6:
        never over a head or a face on any frame (src/check_picture.py)."""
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
        s_tally = tally.w / STAMP_SCALE / 700
        rest_h = stamp.rotate(-8, expand=True).height * STAMP_SCALE
        bx, by = STAMP_REST[0], STAMP_REST[1] + rest_h / 2
        if m == 0.0:
            im = stamp.rotate(-8, expand=True, resample=Image.BICUBIC)
            im = im.resize((max(1, int(im.width * s * STAMP_SCALE)), max(1, int(im.height * s * STAMP_SCALE))), Image.BICUBIC)
            cx, cy = bx, by - im.height / 2
        else:
            txy = TALLY_XY_SEG.get(self.seg_of(self.f_land)['id'], TALLY_XY)  # the tally where the stamp lands (S13)
            pts, arc, m_last = self.stamp_path((txy[0] - tally.w / 2, txy[1]))
            k = ease(m / STAMP_SHRINK)
            g = ease((m - m_last) / (1 - m_last))
            s = (1 - k) + k * STAMP_FLY_W
            s = s * (1 - g) + s_tally * g
            im = stamp.rotate(-8 * (1 - k), expand=True, resample=Image.BICUBIC)
            im = im.resize((max(1, int(im.width * s * STAMP_SCALE)), max(1, int(im.height * s * STAMP_SCALE))), Image.BICUBIC)
            cx, cy = np.interp(m, arc, pts[:, 0]), np.interp(m, arc, pts[:, 1])
        put(ov, im, cx - im.width / 2, cy - im.height / 2)
        bb = ink_box(im, cx - im.width / 2, cy - im.height / 2)
        boxes.append(('stamp', 'overlay', None) + tuple(float(v) for v in bb) + (fi - self.f_stamp >= 4 and m == 0,))
        texts.append(('stamp', TEXTS['stamp']))

    def draw_freeze(self, ov, fi, win, boxes, texts):
        age = (fi - self.f_freeze) / FPS
        d = ImageDraw.Draw(ov)
        # the red marker circle (C5: r 46, 6 px) round its fingertips and the edge of Brody's shadow, drawn on over 5
        # frames from the freeze frame, tracking the punch-in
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
            caps.append({'beat': c['beat'], 'speaker': c['speaker'], 'line': c['line'], 'kind': 'spoken', 'text': c['text'],
                         'words': c['words'], 'colours': [HEX(col) for _, col in c['parts']],
                         'style': {'italic': False, 'jitter': False, 'size_px': c['size'], 'centre': list(c['pos'])},
                         'first_frame': c['f0'], 'last_frame': c['f1'] - 1, 't0': round(c['f0'] / FPS, 3),
                         't1': round(c['f1'] / FPS, 3), 'word_t': round(c['word_t'], 3), 'word_frame': c['word_f'],
                         'pop_offset': c['f0'] - c['word_f'], 'short_frames': c['short'], 'segment': c['seg'],
                         'box': [round(v) for v in first[0][3:7]] if first else None,
                         **({'tag': c['tag']} if c.get('tag') else {}),
                         **({'plan_chunk': c['plan_chunk']} if c.get('plan_chunk') else {}),
                         **({'ends_at_cut': True} if c.get('cut_hold') else {}),
                         **({'ends_at': c['cut_end']} if c.get('cut_end') else {})})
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
            'how': 'Every caption chunk the edit puts on screen (src/edit.py, Part 3 story v3): spoken chunks (F2-F4: from '
                   "beats.json 'captions' (each group in its speaker's colour: one speaker per line, from audio/word_times.json) "
                   "and audio/word_times.json; each pops on the frame that contains its first word's onset, floor(onset*30), "
                   "never earlier; a line's last chunk holds to the earliest of its end + 0.15 s, the beat's end, the next line "
                   'and the next cut) and the two sound captions (F5). Frames are inclusive; box = the settled ink box (fill + '
                   "stroke) at 1080x1920 on its 4th frame; centre = (x, capitals y). Milo out loud (B18): white in quote marks "
                   "under the '(OUT LOUD)' tag. plan_chunk = the beats.json chunk an F3 split came from (src/edit.py F3_SPLITS).",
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
        nt = self.tracks['name_tag']
        tag_caps = [c for c in self.caps if c.get('tag')]
        timings = {
            'clock': {'5:59 AM': [0, self.FE['clock-600'] - 1], 'pulse_on_six': [self.FE['six-pulse'], self.FE['six-pulse'] + 7],
                      '6:00 AM': [self.FE['clock-600'], self.FE['clock-spin'] - 1],
                      'spin 6:02 AM -> 5:57 PM': [self.FE['clock-spin'], self.FE['jolt']],
                      '5:57 PM': [self.FE['jolt'], self.FE['clock-558'] - 1], '5:58 PM': [self.FE['clock-558'], self.FE['clock-559'] - 1],
                      '5:59 PM': [self.FE['clock-559'], self.N - 1],
                      'positions': {**CLOCK_XY_SEG, 'else': CLOCK_XY}, 'off_segments': sorted(CLOCK_OFF_SEG)},
            'label': [self.f_label0, self.f_label1 - 1], 'tally': {'RULES BROKEN: 2': [self.f_label0, self.f_land - 1],
                                                                  'RULES BROKEN: 3': [self.f_land, self.f_label1 - 1],
                                                                  'positions': {**TALLY_XY_SEG, 'else': TALLY_XY},
                                                                  'off_segments': sorted(TALLY_OFF_SEG)},
            'stamp': {'slam': self.f_stamp, 'rest_until': self.f_fly0 - 1, 'fly': [self.f_fly0, self.f_land - 1],
                      'rest_centre': STAMP_REST},
            'rule_strip': {'slide_in': [self.FE['rule3-strip'], self.FE['rule3-strip'] + 7],
                           'held': [self.FE['rule3-strip'], self.FE['rule3-off'] - 1],
                           'slide_out': [self.FE['rule3-off'], self.FE['rule3-off'] + fr(0.24) - 1],
                           'per_shot': self.strip_pos},
            'name_tag': [self.SEG['S11']['f0'] + nt['lf'][0], self.SEG['S11']['f0'] + nt['lf'][1] - 1],
            'sound_captions': {c['text']: [c['f0'], c['f1'] - 1] for c in self.sound_caps},
            'out_loud_tag': [[c['f0'], c['f1'] - 1] for c in tag_caps],
            'freeze': {'flash': [self.f_freeze, self.f_freeze + 2], 'circle_draw': [self.f_freeze, self.f_freeze + 4],
                       'punch': [self.f_freeze, self.f_freeze + self.freeze_punch['frames'] - 1],
                       'end_card': [self.f_freeze, self.N - 1], 'cta_darken_from': self.f_cta},
        }
        (EP / 'edit' / 'overlays.json').write_text(json.dumps({
            'how': 'Every screen-overlay and caption box the edit draws (src/edit.py, Part 3 story v3), per run of frames with '
                   'the same box (frames inclusive). kind: caption | sound | overlay | endcard; checked = settled (from its 4th '
                   "frame; the end card after its 0.32 s bounce; the stamp only while it rests). 'texts' = every overlay text "
                   "drawn, per run of frames. 'events' = each edit_only event (and the '(edit)' parts of the scare peak and the "
                   "clock's dawn/sunset frames) with the element(s) that show it on its frame. 'timings' = each overlay's frames. "
                   "'picture' = the picture-level effects (shakes, grade, black, crush, freeze).",
            'fps': FPS, 'safe_zone': list(SAFE), 'boxes': boxes, 'texts': texts, 'events': events, 'timings': timings,
            'layout': {'caption_positions': self.cap_choice, 'caption_y_candidates': CAP_Y_CANDIDATES,
                       'clock': CLOCK_XY, 'clock_per_segment': CLOCK_XY_SEG, 'tally': TALLY_XY, 'tally_per_segment': TALLY_XY_SEG,
                       'label_per_segment': LABEL_SEG, 'label_y': LABEL_Y,
                       'label_tally_off_segments': sorted(LABEL_TALLY_OFF_SEGS),
                       'item14_off_segments': {'label': sorted(LABEL_OFF_SEG), 'tally': sorted(TALLY_OFF_SEG),
                                               'clock': sorted(CLOCK_OFF_SEG)},
                       'item14_hud_hand_margin': HUD_HAND_MARGIN, 'item14_hud_band_bottom': HUD_BAND_BOTTOM,
                       'sound_captions': SOUND_CAPS, 'freeze_punch': self.freeze_punch,
                       'freeze_circle_source_px': list(self.freeze_circle), 'freeze_circle_r': FREEZE_CIRCLE_R,
                       'name_tag': nt, 'stamp_rest': STAMP_REST},
            'picture': {'shakes': self.tl['shakes'], 'punch_ins': self.tl['punch_ins'], 'freeze_punch': self.freeze_punch,
                        'grade': Grade.NOTE + f' (LIFT {Grade.LIFT}, KNEE {Grade.KNEE})',
                        'black': [self.SEG['BLACK']['f0'], self.SEG['BLACK']['f1'] - 1],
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
TRACK_KEYS = ('brodyHeadBox', 'brodyFaceBox', 'brodyBodyBox', 'miloHeadBox', 'miloFaceBox', 'guestHeadBox', 'guestPeepBox',
              'guestHandLBox', 'guestHandRBox', 'flashSlotBox')
FACE_COS = 0.3  # a printed face counts as visible when it turns at least this far toward the lens (cos of the angle)
HAND_SUBJECT = {s: 'LR' for s in ('S02a', 'S02b', 'S05a', 'S05b', 'S05c', 'S05d', 'S08a', 'S15')}  # its hands are the
#   subject (S15: its frozen fingers in the strip behind Milo's hand on the switch); in S19 (and the freeze) the subject
#   is its left hand, the fingers a hair from Brody's shadow (its right hand hangs low left, behind the end card)
HAND_SUBJECT.update({s: 'L' for s in ('S19a', 'S19b', 'S19c')})
HAND_ALL_KEYS = ('guestHandLParts', 'guestHandRParts', 'guestForearmLParts', 'guestForearmRParts')  # STEP 6, ITEM 14
#   (the creator: 'Move them clear'): every hand part of the monster (each finger segment, the palm, the forearm; one
#   screen box per mesh, src/track_page.js) in EVERY shot it is on screen, for the HUD (clock, label, tally) to keep
#   clear of (edit/tracks.json hand_parts; Edit.hand_parts). Not a caption keep-clear: the captions keep their places
#   (src/check_picture.py reports any caption over one)
HUD_HAND_MARGIN = 12  # px: the HUD's ink box stays at least this far from every tracked hand part (item 14)
SLOT_SEG = 'S16a'  # the empty battery slot: the plot clue ('has no batteries')
DIVE_SEG = 'S18'  # Brody's dive under the couch: his whole figure keep-clear (the task: keep 'I got it!' off him)
STRIP_GAP = 60  # px between the rule strip's ink bottom and the top of its peephole (S10a)
STRIP_CAP_GAP = 12  # px between the strip's ink bottom and the captions' ink top (S11; the captions need >= 10)
NAME_TAG_GAP = 10  # px between the name tag's arrow tip and Brody's head box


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
    the boxes that sit wholly inside another one dropped (the knuckles and the crease inside the palm, a joint cap inside
    its finger segment): the same area, fewer boxes."""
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
    """edit/tracks.json (Part 3, story v3) from the scene-camera measurements (render/track/<SEG>.json, src/track.js),
    plus one image measurement (S12's brass ring, a 2D comp with no camera to project), and the layout decisions that
    follow from them (the rule strip's place, the name tag's side and span, the freeze punch-in and circle)."""
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    assert tl['story_version'] == 3 and tl['frames'] == N_FRAMES
    SEG = {s['id']: s for s in tl['segments']}
    R = {p.stem: json.loads(p.read_text())['rows'] for p in sorted((EP / 'render' / 'track').glob('*.json'))}
    out = {'version': 4, 'story_version': 3, 'fps': FPS, 'size': [W, H], 'segments': {}, 'faces': {}, 'keep_clear': [],
           'hand_parts': []}
    for sid, s in SEG.items():
        if s['kind'] == 'clip' and sid != 'S12':
            assert sid in R and len(R[sid]) == s['frames'], (sid, len(R.get(sid, [])), s['frames'])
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
                seg[who + 'FaceKeep'] = [None if b is None else clip_box([b[0], round(b[1] + 0.28 * (b[3] - b[1]), 1), b[2], b[3]])
                                         for b in faces]
                out['keep_clear'].append({'name': f'{sid} {who} face', 'segment': sid, 'kind': 'face',
                                          'per_frame': f'segments.{sid}.{who}FaceKeep'})
        # the monster's brass peephole is its face ('THAT'S A FACE.'): keep-clear wherever it is on screen
        if seg.get('guestPeepBox'):
            out['keep_clear'].append({'name': f'{sid} its peephole', 'segment': sid, 'kind': 'face',
                                      'per_frame': f'segments.{sid}.guestPeepBox'})
        if sid in HAND_SUBJECT:  # one box per mesh (the palm, each finger segment): src/track_page.js partsPx
            for k in ('guestHand' + h for h in HAND_SUBJECT[sid]):
                parts = [[clip_box(sane(b)) for b in (r.get(k + 'Parts') or []) if sane(b)] or None for r in rows]
                if any(parts):
                    seg[k + 'Keep'] = parts
                    out['keep_clear'].append({'name': f"{sid} its {'left' if k[-1] == 'L' else 'right'} hand", 'segment': sid,
                                              'kind': 'hand', 'per_frame': f'segments.{sid}.{k}Keep', 'parts': True})
        # STEP 6, ITEM 14: every hand part on screen, in every shot (the HUD keeps HUD_HAND_MARGIN px clear of them)
        allp = [hand_part_boxes(r) or None for r in rows]
        if any(allp):
            seg['guestHandAll'] = allp
            out['hand_parts'].append({'name': f'{sid} its hand parts', 'segment': sid,
                                      'per_frame': f'segments.{sid}.guestHandAll'})
        if sid == SLOT_SEG and seg.get('flashSlotBox'):
            out['keep_clear'].append({'name': f'{sid} the battery slot', 'segment': sid, 'kind': 'clue',
                                      'per_frame': f'segments.{sid}.flashSlotBox'})
        if sid == DIVE_SEG and seg.get('brodyBodyBox'):
            seg['brodyBodyKeep'] = [clip_box(b) for b in seg['brodyBodyBox']]
            pop = next(e['local_frame'] for e in SEG[sid]['events'] if e['id'] == 'pop-up')
            out['keep_clear'].append({'name': f'{sid} Brody (the dive)', 'segment': sid, 'kind': 'body',
                                      'per_frame': f'segments.{sid}.brodyBodyKeep', 'frames': [0, pop - 1]})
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
    out['keep_clear'].append({'name': 'S12 the brass ring', 'segment': 'S12', 'kind': 'face', 'box': clip_box(ring)})
    # the rule strip: above its head in S10a (its ink bottom STRIP_GAP above the highest point of its peephole, centred on
    # the peephole); in S11 under Brody's chin (his head box bottom + 20), scaled to fit above the caption candidates
    peep = [b for b in out['segments']['S10a']['guestPeepBox'] if b]
    strip = RuleStrip(D.RULES_OVERLAY[0], ['3. NEVER LOOK THROUGH', 'THE PEEPHOLE.', 'IT LOOKS BACK.'], 800, 1.4, 3)
    bb = strip.full.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    sh = bb[3] - bb[1]
    top = min(b[1] for b in peep) - STRIP_GAP - sh
    out['strip'] = {'S10a': {'scale': 1.0, 'cx': 500, 'ink_top': round(max(SAFE[1] + 120, top), 1),
                             'how': f'ink bottom {STRIP_GAP} px above its peephole top (min y {min(b[1] for b in peep):.0f}), '
                                    'under the label/tally/clock (y >= 280)'}}
    # S11 (B10's part of the strip): Brody's head fills the middle and the top right holds his raised finger (on
    # 'peephole'), its head and peephole the top left: the strip drops under his chin, scaled so the B10 captions fit
    # under it inside the safe zone: its ink top just under the lowest his face box gets over the strip's S11 frames (the
    # crouch before the hop), its ink bottom STRIP_CAP_GAP over the lowest caption candidate's ink
    s11, rule_off = out['segments']['S11'], next(e['frame'] for e in tl['events'] if e['id'] == 'rule3-off') - SEG['S11']['frame0']
    faces = [b for b in s11['brodyFaceKeep'][:rule_off + 8] if b]
    chin = max(b[3] for b in faces)
    cap_top = CAP_Y_LOW - 54  # a 116 px caption's ink reaches 54 px above its capitals' centre
    scale = round(min(0.62, (cap_top - STRIP_CAP_GAP - (chin + 1)) / sh), 3)
    out['strip']['S11'] = {'scale': scale, 'cx': 500, 'ink_top': round(chin + 1, 1),
                           'how': f"under Brody's face box (its lowest bottom over the strip's S11 frames: {chin:.0f}, the "
                                  f"crouch), scaled to {scale} so the captions fit under it (ink top <= {cap_top})"}
    # the name tag (B10, S11): left of Brody's head (over its dark sleeve; the right side holds his raised finger and the
    # safe zone's edge), from the name-tag event ('peephole.') to the push-off of his hop (chairStep 1.60 s = 5 frames
    # before the step-up event): after the hop his head sits right of its peephole, where a tag would cover it
    nt_f0 = next(e['frame'] for e in tl['events'] if e['id'] == 'name-tag') - SEG['S11']['frame0']
    step = next(e['frame'] for e in tl['events'] if e['id'] == 'step-up') - SEG['S11']['frame0']
    out['name_tag'] = {'lf': [nt_f0, step - 5], 'side': 'left', 'gap': NAME_TAG_GAP, 'tip_frac': 0.42,
                       'how': "S11 local frames [name-tag, step-up - 5): from 'peephole.' to the push-off of the hop; the "
                              "arrow tip NAME_TAG_GAP px off his head box's left edge at 42% of its height"}
    # the freeze frame (S19c's last frame): its fingertips, the edge of Brody's shadow nearest them, his face; the circle
    src = next(s for s in tl['segments'] if s['id'] == 'FREEZE')['source']
    last = R[src['segment']][src['local_frame']]
    tips, edge = last['guestTipsL'], last['shadowEdge']
    low_i = max(range(len(tips)), key=lambda i: tips[i][1])
    low = tips[low_i]  # the lowest fingertip: the one Brody's shadow edge is a hair from
    # APPROVED ROUGH-CUT CHANGE 3: that fingertip's last segment is lit now (S19.js TIP_TOUCH, the beam's touch), so the
    # circle rings the lit tip: it is centred between the lit segment's centre (track_page.js guestTipSegsL) and the
    # shadow edge (before: between the fingertip's end point and the shadow edge, 23 px lower, round a dark tip)
    lit = last['guestTipSegsL'][low_i]
    centre = [round((lit['c'][0] + edge[0]) / 2, 1), round((lit['c'][1] + edge[1]) / 2, 1)]
    # C5 punch-in: 100% -> up to 120%, eased out over 8 frames, centred on the action. Everything sits at the frame's
    # right edge (the circle's right edge at x 927 already, before any punch), so the fixed point of the zoom is solved:
    # for the largest zoom (1% steps from 1.20) there is a fixed point that keeps the circle (with its stroke) inside
    # the safe zone and above the end card's top (y 715) - 10, Brody's face (its decal box below the top 28%) above the
    # card's top - 10 and in frame, his whole head (its box: the chin) above the card's top - 4, and its brass peephole
    # (its face) in frame; the fixed point is the one of those nearest the circle's centre (the action)
    card_top = CTA_XY[1] - CTA_CARD[1] / 2
    rr = FREEZE_CIRCLE_R + 8
    fb0 = last['brodyFaceBox']
    face_keep = [fb0[0], fb0[1] + 0.28 * (fb0[3] - fb0[1]), fb0[2], fb0[3]]
    pb = last['guestPeepBox']
    cons_x = [(centre[0] - rr, SAFE[0], SAFE[2]), (centre[0] + rr, SAFE[0], SAFE[2]), (face_keep[0], 0, W),
              (face_keep[2], 0, W), (pb[0], 0, W), (pb[2], 0, W)]
    cons_y = [(centre[1] - rr, SAFE[1], card_top - 10), (centre[1] + rr, SAFE[1], card_top - 10),
              (face_keep[3], 0, card_top - 10), (face_keep[1], 0, H), (last['brodyHeadBox'][3], 0, card_top - 4),
              (pb[1], 0, H), (pb[3], 0, H)]

    def fix_range(cons, z):
        """The fixed points f with lo <= f + (p - f) * z <= hi for every (p, lo, hi), as an interval (z > 1)."""
        lo = max((p * z - hi) / (z - 1) for p, _, hi in cons)
        hi = min((p * z - l_) / (z - 1) for p, l_, _ in cons)
        return lo, hi

    zoom, fix = 1.0, tuple(centre)
    for z in np.arange(1.20, 1.0049, -0.01):
        (xl, xh), (yl, yh) = fix_range(cons_x, z), fix_range(cons_y, z)
        if xl <= xh and yl <= yh:
            zoom = round(float(z), 2)
            fix = (round(float(min(max(centre[0], xl), xh)), 1), round(float(min(max(centre[1], yl), yh)), 1))
            break
    punch = {'zoom': zoom, 'fix': list(fix), 'frames': FREEZE_PUNCH_FRAMES}
    z, (fx, fy) = zoom, fix
    after = lambda p: [round(fx + (p[0] - fx) * z, 1), round(fy + (p[1] - fy) * z, 1)]  # noqa: E731
    fb = lambda b: None if not b else after(b[:2]) + after(b[2:])  # noqa: E731
    out['freeze'] = {'source': src, 'tipsL': tips, 'lowestTip': low, 'litTip': {'finger': low_i, 'centre': lit['c'], 'box': lit['box']},
                     'shadowEdge': edge, 'shadowGapPx': last.get('shadowGapPx'),
                     'shadowOn': last.get('shadowOn'), 'brodyHeadBox': last['brodyHeadBox'], 'brodyFaceBox': last['brodyFaceBox'],
                     'brodyFaceCos': last.get('brodyFaceCos'), 'guestPeep': last['guestPeep'], 'guestPeepBox': last['guestPeepBox'],
                     'guestHeadBox': last['guestHeadBox'], 'guestHandLBox': last['guestHandLBox'], 'guestHandRBox': last['guestHandRBox'],
                     'circle_centre': centre, 'circle_r': FREEZE_CIRCLE_R, 'punch': punch,
                     'after_punch': {'tipsL': [after(p) for p in tips], 'litTip': {'centre': after(lit['c']), 'box': fb(lit['box'])},
                                     'shadowEdge': after(edge), 'circle_centre': after(centre),
                                     'circle_r': FREEZE_CIRCLE_R,
                                     'brodyHeadBox': fb(last['brodyHeadBox']), 'brodyFaceBox': fb(last['brodyFaceBox']),
                                     'guestPeepBox': fb(last['guestPeepBox']), 'guestHeadBox': fb(last['guestHeadBox']),
                                     'guestHandLBox': fb(last['guestHandLBox']), 'guestHandRBox': fb(last['guestHandRBox'])},
                     'shadow_trend': {f"lf{r['f']}": {'gapPx': r.get('shadowGapPx'), 'edge': r.get('shadowEdge')}
                                      for r in R[src['segment']] if r.get('shadowGapPx') is not None}}
    # (the freeze's keep-clear areas are S19c's, on its last frame, mapped through the punch-in: Edit.keep_clear)
    out['how'] = (
        "Part 3 (story v3) tracked positions (pixels at 1080x1920, origin top-left; segment-local frames). Measured, not "
        "guessed: src/track.js loads each shot's own scene module (tools/storyboard/scenes/ep03/...) in headless Chromium "
        "exactly as render_timeline.py does (params {segment, seg, dur, fps}), steps it with its own update(t) to every frame "
        "and projects world points with the module's own camera (src/track_page.js): boxes = every visible mesh vertex "
        "projected, so they are tight. A box is dropped (None) where it is off screen or a near-plane blow-up; keep-clear "
        f"boxes are clipped to the frame. faces = the boys' head boxes where the printed face turns toward the lens (cos >= "
        f"{FACE_COS}); <who>FaceKeep = the face decal's box less its top 28% (beanie/hair), the keep-clear for captions and "
        "overlays; the monster's brass peephole (its face) is keep-clear wherever it is on screen; its hands (one tight box "
        "per mesh: the palm and each finger segment) are keep-clear where they are the subject (" + ', '.join(f'{k} {v}' for k, v in HAND_SUBJECT.items()) + f"); {SLOT_SEG}'s battery slot (flashSlotBox: the "
        f"flashlight's open tail, its ribbed end and the slot hole); {DIVE_SEG}: Brody's whole figure (the dive). S12 is a "
        "2D comp (no camera): its brass ring measured on the clip's pixels (R - B > 25). strip = the rule strip's place per "
        "shot; name_tag = its side and S11 span; freeze = S19c's last frame (the freeze frame): the fingertips (ep03-set.js "
        "guestFingertip), the edge of Brody's head shadow nearest them (ep03-anim-g6.js fineShadowGap: ray casts from the "
        "scene's own beam position S19.js BULB, 1 px steps), Brody's face; the circle is centred between the lowest "
        "fingertip's last segment (litTip: lit by the beam's touch, S19.js TIP_TOUCH; its world box centre projected) and "
        "the shadow edge; punch = C5's punch-in about the circle (the largest zoom <= 1.2 keeping the circle, "
        "his face and its peephole in the safe zone's width and above the end card); after_punch maps them through it "
        "(x' = fx + (x - fx) * zoom). Local three.js render data, not AI output.")
    (EP / 'edit' / 'tracks.json').write_text(json.dumps(out, separators=(',', ':')))
    print(f"wrote edit/tracks.json: {len(out['segments'])} segments, faces in {sorted(out['faces'])}, "
          f"{len(out['keep_clear'])} keep-clear entries; S12 ring {ring}; strip {out['strip']}; name tag {out['name_tag']['lf']}; "
          f"freeze circle {centre} -> {after(centre)}, punch {punch}, lowest tip {low}, lit tip centre {lit['c']}, shadow edge {edge}, gap "
          f"{last.get('shadowGapPx')} px")


def encoder(path, size, crf=15, intra=None, first=0):
    """x264 over a stdin pipe (bt709, tv range). intra = (f0, f1): every frame of that run is coded as a keyframe (the
    BLACK: an inter-coded black frame keeps a 1-2/255 ghost of the sound caption it showed a frame earlier, because a
    residual that small is quantised to zero; intra-coded flat black decodes to exactly 0). first = the edit frame of the
    pipe's frame 0 (a --range preview)."""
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
        blk = ed.SEG['BLACK']
        enc = encoder(out, size, crf=16, intra=(blk['f0'], blk['f1']), first=fa)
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
    enc = encoder(out, (W, H), crf=15, intra=(ed.SEG['BLACK']['f0'], ed.SEG['BLACK']['f1']))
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
