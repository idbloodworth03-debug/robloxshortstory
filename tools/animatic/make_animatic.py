#!/usr/bin/env python3
"""Build a narrated, captioned episode: the ANIMATIC from storyboard stills, or (with --clips) the FINAL video from the
animated 3D clips listed in edit/timeline.json.

    tools/animatic/.venv/bin/python tools/animatic/make_animatic.py series/dont-open-the-door/ep01            # animatic
    tools/animatic/.venv/bin/python tools/animatic/make_animatic.py series/dont-open-the-door/ep01 --clips    # final

Inputs (in the episode folder): beats.json, edit/timeline.json (sync events), audio/word_times.json (word times of the
voice lines, from tools/animatic/align_words.py), storyboard/<SHOT>.png (+ optional <SHOT>-end.png); with --clips, the
rendered clips listed in edit/timeline.json (render/clips/<SEG>.mp4).
Output: storyboard/animatic.mp4, or with --clips final/<episode>.mp4 (1080x1920, 30 fps, AAC 48 kHz stereo); always the
sound: final/mix.wav (mastered, about -14 LUFS, true peak <= -1 dBTP), final/stems/{voice,fx,music}.wav and
edit/sound_cues.json (sound_design.py). --audio-only builds just the voices and the sound.

Voices are Kokoro TTS (open weights, Apache-2.0); music and sound effects are synthesized locally by sound_design.py,
every cue on its sync event (edit/timeline.json), word (audio/word_times.json) or beat (beats.json). Captions come
from each beat's onscreen_text chunk list (beats.json) and are timed to the words in audio/word_times.json; overlays
follow SCRIPT.md section 4 and are timed from the sync events in edit/timeline.json. After any voice change run
align_words.py and src/timeline.py, and check that no sync event moved by more than 2 frames.
"""
import argparse
import hashlib
import json
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
W, H, FPS, SR = 1080, 1920, 30, 24000
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
FONT_I = '/usr/share/fonts/opentype/inter/Inter-BlackItalic.otf'
FONT_HAND = '/usr/share/fonts/opentype/inter/Inter-SemiBoldItalic.otf'
FONT_UI = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'

YELLOW, RED, GREEN, PURPLE, WHITE = (255, 230, 0), (255, 46, 46), (61, 255, 110), (181, 140, 255), (255, 255, 255)
COLOUR_NAMES = {'yellow': YELLOW, 'red': RED, 'green': GREEN, 'purple': PURPLE, 'white': WHITE}
DISPLAY_SUBS = [  # captions show digits even though the TTS text spells numbers out
    (r"\bfour hours\b", "4 hours"), (r"\bthree times\b", "3 times"), (r"\btwo fifty-nine\b", "2:59"),
    (r"\bforty nuggets\b", "40 nuggets"), (r"\bone thousand likes\b", "1,000 likes"), (r"\bpart two\b", "part 2"),
    (r"\bRule two\b", "Rule 2"), (r"\bRule eight\b", "Rule 8"), (r"\brule eight\b", "rule 8"), (r"\bone second\b", "1 second"),
]

VOICES = {  # speaker -> (kokoro voice, base speed, fx)
    'NARRATOR': ('am_adam', 1.09, None),  # voice F, chosen by the creator
    'BRODY': ('am_puck', 1.15, 'bright'),
    'DOOR-MOM': ('af_heart', 0.95, 'door'),
    'DOOR-BRODY': ('am_puck', 1.0, 'door_deep'),
    'INSIDE-MOM': ('af_heart', 0.9, 'inside'),
}

# TTS-only fixes for lines the offline ASR check (align_words.py) and a check of the DRY TTS showed were unclear.
# Only what Kokoro is asked to say changes: captions, manifest.json and word_times.json keep the script text.
#   lead      a throwaway word Kokoro says first and the edit cuts off at the pause after it. Kokoro swallows a
#             line-initial consonant ("Coming!" came out as "I MING", "Bro," as "ROSE"); with a word before it, the
#             consonant gets a real onset.
#   text      what Kokoro reads instead of the script text (respelling / punctuation)
#   phonemes  the same, as Kokoro phonemes
#   speed     a fixed Kokoro speed (otherwise: the slowest speed >= the voice's base speed that fits the beat)
#   gap       shorten the line's longest internal pause (the sentence break) to this many seconds
#   tempo     pitch-preserving speed-up after synthesis (atempo)
# Each fix keeps the line's word-anchored sync events (src/timeline.py) within 1-2 frames of where they were.
TTS_FIX = {
    'B06': {'lead': 'Right.'},  # "My roommate" was heard as "I ROMET"
    'B09': {'lead': 'Oh,'},  # "Coming!" was heard as "I MING" (dry TTS too)
    'B13': {'phonemes': 'mˈaɪloʊ, swˈiːti, ˈɪts mˈɑːm. ˈoʊpən ðə dˈɔːɹ.', 'speed': 1.0, 'gap': 0.08},
    # "sweetie, it's" ran together ("SWEDETS", dry TTS too): a clear t in sweetie and a stressed "it's", at the
    # spec's door-voice speed 1.0 (the fit had pushed it to 1.07); the pause after "Mom." is cut to 0.08 s (it fits the beat at 1.0) so
    # "door." stays on the flap-down event
    'B15': {'lead': 'Oh,', 'text': 'Bro. Iz your mom my driver?', 'speed': 1.2, 'tempo': 1.14},
    # "Bro, is your mom" was heard as "ROSE YOU MAW" (dry TTS too); tempo keeps "driver?" on the point event
    'B22': {'lead': 'Right.', 'speed': 1.0},  # "Bro. It left" was heard as "ROW I LEFT"; a touch slower (whisper)
    'B21': {'split': ('Then...', 0.22, 0.15, 'the knocking stops.', 1.25)},
    # Kokoro says no pause at all at "Then..." (nor at "Then.", "Then. ...": the energy never dips), but SCRIPT.md 1
    # keeps the deliberate '...' pauses: the line is cut after "Then" (0.22 s into the fitted render, 30 ms fade; cut
    # earlier, its 'n' goes and the ASR hears "SO THAT"), 0.15 s of silence, then "the knocking stops." rendered on its
    # own at speed 1.25, so "stops." stays on the light-off event (39.53) and the line still ends inside the beat
}
# split: (first part, cut (s into the fitted full line), pause (s), rest, rest speed)

# Whispered lines (beats.json sfx: B15 'loud-whispering', B20 'Whispered', B22 'Whispering', B25 'Near-whisper';
# SCRIPT.md 1: INSIDE-MOM 'whispery delivery'). Kokoro cannot whisper, so the line is blended with a whisperized copy
# of itself (whisper()), then a lighter low end and a breathy top; the mix also sets it a few dB under its speaker's level.
#   beat: (share of the whisperized copy 0..1, level re the speaker's level in dB)
# The shares are the most the offline ASR still hears every word at (B15 not at all, B22 only lightly: both lines were
# hard to understand already).
# (whisper amount, dB re the speaker) -- 0 dB now: every line is mixed at the same loudness (director rules, Step 3.12);
# the whisper is in the texture, not the level
WHISPER = {'B15': (0.0, 0.0), 'B20': (0.3, 0.0), 'B22': (0.2, 0.0), 'B25': (0.55, 0.0), 'B27': (0.4, 0.0)}

RULES = [
    "1. NEVER OPEN THE DOOR AFTER 3 AM. NO MATTER WHO.",
    "2. IF IT KNOCKS 3 TIMES, NEVER ANSWER. ANSWERING LETS IT IN.",
    "3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.",
    "4. IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER.",
    "5. COUNT EVERYONE BEFORE BED. ONE EXTRA? DON'T SAY IT.",
    "6. NO DELIVERIES AFTER MIDNIGHT. IT LEARNS THE DRIVER'S VOICE.",
    "7. NEVER LET IT HEAR YOU LAUGH.",
    "8. IF THE KNOCKING STOPS-",
]

# ----------------------------------------------------------------------------- caption and overlay layout
SAFE = (80, 160, 920, 1420)  # x0, y0, x1, y1: every caption stays inside (PRODUCTION_GUIDE 6.2, SCRIPT.md 5.13)
CAP_SIZE, CAP_MAX_W, CAP_STROKE, CAP_SHADOW = 116, 760, 10, 5  # Inter Black, capitals ~84 px; shrunk to fit 760 px
CAP_Y, CAP_Y_RULES, CAP_Y_CTA = 1210, 1360, 1344  # caption centre: normal / during the rules note / below the CTA card
POP = (0.8, 0.93, 1.05, 1.0)  # caption pop-in scale on its first 4 frames (80% -> 105% -> 100%)
MIN_CAP = 8  # frames: the shortest a spoken caption chunk may stay up (readable on a phone)
SPEAKER_STYLE = {  # colour, italic, 2-frame jitter, size factor (SCRIPT.md section 3)
    'NARRATOR': (WHITE, False, False, 1.0), 'BRODY': (GREEN, False, False, 1.0),
    'DOOR-MOM': (PURPLE, True, True, 1.0), 'DOOR-BRODY': (PURPLE, True, True, 1.0), 'INSIDE-MOM': (RED, True, False, 0.9),
}
JITTER = [(3, -2), (-3, 2), (2, 2), (-2, -2)]  # door-voice caption offset, changed every 2 frames
# 'KNOCK.' sound captions (SCRIPT.md 3: red, 1.5x the normal size; the third of B08 bigger, the closet one the biggest).
# Normal captions are size 116 (capitals 84 px); these are 1.34x / 1.41x / 1.48x (capitals 113 / 119 / 125 px), as
# close to 1.5x as the CTA allows: the CTA must stay the biggest text (SCRIPT.md 4) and its widest line ('= PART 2')
# must fit its card inside x 80-920. They are centred on the shared safe zone (x 80-920, centre 500).
# (event, size, caps centre y): S07's first two sit on the door's upper panel, clear of the knob and deadbolt (final QA);
# knock-6 stays lower: it runs on over the first frames of S08, where Brody's head is at y ~690
KNOCK_CAPS = [('knock-4', 156, 760), ('knock-5', 156, 760), ('knock-6', 164, 940), ('knock-7', 156, 940), ('knock-8', 156, 940),
              ('closet-knock', 172, 940)]
KNOCK_CAP_X = 500
KNOCK6_HOLD = 0.34  # s: the third 3 AM knock (the one Brody answers) must read with the sound off (final QA: 3 frames was a
#   flicker), so it stays up over 'COMING!' (y 1210, no overlap): the one place two captions share the screen
KNOCK_HOLD = 0.5  # s a KNOCK. stays up (the closet one: to the end of B26); never once a spoken caption is up
KNOCK_SHAKES = {'knock-1': (8, 10, 0.03), 'knock-2': (8, 10, 0.03), 'knock-3': (9, 14, 0.03), 'knock-4': (9, 14, 0.03),
                'knock-5': (9, 14, 0.03), 'knock-6': (9, 14, 0.03), 'knock-7': (9, 14, 0.03), 'knock-8': (9, 14, 0.03),
                'closet-knock': (12, 24, 0.06), 'rule2-stamp': (6, 8, 0.02)}  # event -> (frames, px, scale bump)
CTA_SIZE = 174  # the biggest text in the video (the closet KNOCK. is 172): capitals 127 px; '= PART 2' is ~780 px wide
CTA_XY, CTA_CARD = (500, 995), (830, 560)  # card centre (the safe zone's centre) and size: x 85-915, 80-920 at its pulse;
# y 715-1275, so the frozen S20 frame's hand and wristband (down to y ~690 after the freeze punch-in) stay clear of it
LABEL = ("DON'T OPEN THE DOOR - PART 1", 200)  # top label text and caps centre y (inside y 160-240)
CLOCK_XY = (84, 300)  # corner clock: left edge, caps centre (top-left safe zone, under the label)
TALLY_XY = (920, 284)  # 'RULES BROKEN: 1': right edge, caps centre (top-right, under the label)
COUNTER_Y = 352  # knock counter (top centre, under the label and the tally)
STAMP_XY, STAMP_SCALE = (450, 1000), 0.66  # RULE 2: BROKEN at rest: over Brody's legs in S08, clear of his head (y ~730),
#   the closet crack (x ~810, a rewatch plant) and the caption band (y > 1150); x 153-747
POP_XY = (920, 1040)  # corner pops 'DON'T.' / 'BRODY NO.': right edge, caps centre (top-right of the caption area)
NAME_TAG = (720, 330, 920, 470)  # beside Brody's head in S05: the box ends on the safe zone's right edge (x 920), its
#   arrow (34 px, to x 686) points at the right side of his beanie (x ~700 in the S05 clip)
# Tracked overlays, measured on the storyboard frames (the 3D clips use the same locked-off cameras):
PAPER = {'x': 240, 'y0': 430.0, 'x_ref': 250, 'pitch': 55.0, 'slope': -0.06, 'width': 675}  # S04 fridge paper: text left
#   edge, baseline of ruled line 0 at x_ref, line pitch, line slope (dy/dx); rule 8 lands on line 13, at the torn edge
PHONE_QUAD = [(172, 512), (544, 452), (674, 1160), (302, 1220)]  # S06 phone screen corners TL, TR, BR, BL
PHONE_UI = (380, 720)  # the app screen is drawn at this size, then warped onto PHONE_QUAD
RULE8_ZOOM = (1.25, (0.5, 0.68))  # snap punch-in onto the torn edge on "Rule eight" (zoom, focus)
INSIDE_ZOOM = (1.2, (390, 1000))  # punch-zoom on "inside" in S18 (zoom, fixed point in px): below Milo's mouth, so the
#   zoom lifts his face away from the rule-eight text instead of pushing his 'o' mouth under it (final QA)


# ----------------------------------------------------------------------------- audio helpers
def ffmpeg_filter(x, sr, af):
    """Run a mono float32 buffer through an ffmpeg audio filter chain."""
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-',
                        '-af', af, '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def apply_fx(x, fx):
    if fx == 'door':  # muffled through wood: -1 semitone, low-pass, hallway reverb
        r = 2 ** (-1 / 12)
        return ffmpeg_filter(x, SR, f'asetrate={SR * r:.0f},aresample={SR},atempo={1 / r:.4f},lowpass=f=1500,aecho=0.8:0.6:60|110:0.35|0.2,volume=1.3')
    if fx == 'door_deep':  # Brody's voice copied: -3 semitones, flat, muffled
        r = 2 ** (-3 / 12)
        return ffmpeg_filter(x, SR, f'asetrate={SR * r:.0f},aresample={SR},atempo={1 / r:.4f},lowpass=f=1500,aecho=0.8:0.6:60|110:0.35|0.2,volume=1.3')
    if fx == 'inside':  # dry, close, breathy
        return ffmpeg_filter(x, SR, 'highpass=f=180,lowpass=f=6000,volume=0.9')
    if fx == 'bright':
        return ffmpeg_filter(x, SR, 'highpass=f=120,treble=g=3')
    return x


def whisper(x, amount, n=64, hop=16):
    """A whisper-like voice: the line blended with a 'whisperized' copy (2.7 ms STFT frames with random phase: the
    formants stay, the pitch goes), then a lighter low end (high-pass 200 Hz) and more breath (+4 dB shelf at 3 kHz)."""
    y = x.astype(np.float64)
    if amount > 0:
        rng = np.random.default_rng(len(x))
        w = np.hanning(n + 1)[:-1]
        pad = np.concatenate([np.zeros(n), y, np.zeros(n)])
        idx = np.arange(n)[None, :] + hop * np.arange((len(pad) - n) // hop + 1)[:, None]
        X = np.fft.rfft(pad[idx] * w, axis=1)
        z = np.fft.irfft(np.abs(X) * np.exp(2j * np.pi * rng.random(X.shape)), n, axis=1) * w
        out, wsum = np.zeros(len(pad)), np.zeros(len(pad))
        np.add.at(out, idx, z)
        np.add.at(wsum, idx, np.broadcast_to(w ** 2, idx.shape))
        z = (out / np.maximum(wsum, 1e-3))[n:n + len(y)]
        z *= np.sqrt(np.mean(y ** 2) / (np.mean(z ** 2) + 1e-20))
        y = (1 - amount) * y + amount * z
    return ffmpeg_filter(y, SR, 'highpass=f=200,highshelf=f=3000:g=4')


def trim_clip(x, thresh_db=-45.0, pre=0.015, post=0.04):
    """(clip, seconds cut off its start): the dead air before the first and after the last sound louder than thresh_db
    re the clip's peak (5 ms RMS), keeping `pre` / `post` seconds of margin for the fades."""
    k = max(1, int(0.005 * SR))
    e = np.sqrt(np.convolve(np.asarray(x, float) ** 2, np.ones(k) / k, 'same'))
    loud = np.nonzero(e > e.max() * 10 ** (thresh_db / 20))[0]
    if not len(loud):
        return x, 0.0
    i0, i1 = max(0, loud[0] - int(pre * SR)), min(len(x), loud[-1] + int(post * SR))
    return np.asarray(x[i0:i1], np.float32).copy(), i0 / SR


def clip_fades(x, a=0.010, r=0.030):
    """10 ms fade-in, 30 ms fade-out (no clicks at the clip's ends)."""
    x = np.asarray(x, np.float32).copy()
    ka, kr = min(len(x), int(a * SR)), min(len(x), int(r * SR))
    x[:ka] *= np.linspace(0, 1, ka, dtype=np.float32)
    x[len(x) - kr:] *= np.linspace(1, 0, kr, dtype=np.float32)
    return x


def frame_energy(x, ms=5):
    fr = int(ms / 1000 * SR)
    n = len(x) // fr
    return np.sqrt((x[:n * fr].reshape(n, fr) ** 2).mean(1)), fr


class TTS:
    def __init__(self):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(str(HERE / 'models/kokoro-v1.0.int8.onnx'), str(HERE / 'models/voices-v1.0.bin'))
        self.cache = HERE / 'cache'
        self.cache.mkdir(exist_ok=True)

    def say(self, text, voice, speed, lead=None, phonemes=None):
        tag = f'{voice}|{speed:.3f}|{text}' if not (lead or phonemes) else f'{voice}|{speed:.3f}|lead={lead}|phon={phonemes}|{text}'
        f = self.cache / f"{hashlib.sha1(tag.encode()).hexdigest()[:16]}.wav"
        if f.exists():
            x, _ = sf.read(f, dtype='float32')
            return x
        if phonemes:
            x, sr = self.k.create(phonemes, voice=voice, speed=speed, lang='en-us', is_phonemes=True)
        else:
            x, sr = self.k.create(f'{lead} {text}' if lead else text, voice=voice, speed=speed, lang='en-us')
        assert sr == SR
        x = trim_silence(np.asarray(x, dtype=np.float32))
        if lead:
            x = trim_silence(self.cut_lead(x, len(self.say(lead, voice, speed)) / SR, lead))
        sf.write(f, x, SR)
        return x

    @staticmethod
    def cut_lead(x, lead_dur, lead):
        """Cut a spoken lead-in word off: at the end of the first pause (15 ms below -35 dB) after it."""
        e, fr = frame_energy(x)
        quiet = e < e.max() * 10 ** (-35 / 20)
        i = int(np.argmax(~quiet)) + int(0.08 * SR / fr)
        lim = min(len(e), int((lead_dur + 0.05) * SR / fr))  # the pause comes before the lead word's solo length
        while i < lim:
            if quiet[i]:
                j = i
                while j < len(e) and quiet[j]:
                    j += 1
                if j - i >= 3:
                    y = x[(j - 1) * fr:].copy()
                    k = int(0.004 * SR)
                    y[:k] *= np.linspace(0, 1, k, dtype=np.float32)
                    return y
                i = j
            else:
                i += 1
        i0 = int(np.argmax(~quiet)) + int(0.08 * SR / fr)  # no clean pause (fast speeds): the deepest dip instead
        k = i0 + int(np.argmin(e[i0:lim])) if lim > i0 else -1
        if k < 0 or e[k] > e.max() * 10 ** (-20 / 20):
            raise SystemExit(f'TTS_FIX lead {lead!r}: found no pause after the lead-in word to cut at')
        y = x[k * fr:].copy()
        n = int(0.004 * SR)
        y[:n] *= np.linspace(0, 1, n, dtype=np.float32)
        return y


def trim_silence(x, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.06 * SR)]


def shorten_pause(x, keep):
    """Shorten the longest internal pause (below -35 dB for 30 ms or more) to `keep` seconds."""
    e, fr = frame_energy(x)
    quiet = e < e.max() * 10 ** (-35 / 20)
    runs, i = [], int(np.argmax(~quiet))
    while i < len(e):
        if quiet[i]:
            j = i
            while j < len(e) and quiet[j]:
                j += 1
            if j < len(e) and (j - i) * fr >= 0.03 * SR:
                runs.append((i * fr, j * fr))
            i = j
        else:
            i += 1
    if not runs:
        return x
    a, b = max(runs, key=lambda r: r[1] - r[0])
    n = int(keep * SR)
    if b - a <= n:
        return x
    return np.concatenate([x[:a + n // 2], x[b - (n - n // 2):]])


def fit_line(tts, b, voice, speed):
    """The beat's line (TTS_FIX applied) at the slowest speed >= `speed` that fits inside the beat."""
    fix = TTS_FIX.get(b['id'], {})
    text = fix.get('text', b['narration'])
    room = b['end'] - b['start'] - 0.08

    def render(sp):
        x = tts.say(text, voice, sp, lead=fix.get('lead'), phonemes=fix.get('phonemes'))
        if 'gap' in fix:
            x = shorten_pause(x, fix['gap'])
        if 'tempo' in fix:
            x = ffmpeg_filter(x, SR, f"atempo={fix['tempo']}")
        return x

    speed = fix.get('speed', speed)
    x = render(speed)
    if len(x) / SR > room:  # bisect for the SLOWEST speed that still fits the beat (natural delivery)
        if 'speed' in fix:
            print(f"  {b['id']}: TTS_FIX speed {speed} does not fit the beat; fitting a faster one")
        lo, hi = speed, 1.6
        for _ in range(6):
            mid = round((lo + hi) / 2, 3)
            if len(render(mid)) / SR > room:
                lo = mid
            else:
                hi = mid
        speed = hi
        x = render(speed)
    if 'split' in fix:  # a real pause where Kokoro says none (TTS_FIX 'split')
        first, cut, pause, rest, rest_speed = fix['split']
        assert text.startswith(first), (b['id'], first)
        k, f = int(cut * SR), int(0.03 * SR)
        a = x[:k].copy()
        a[-f:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, f))).astype(np.float32)
        r = tts.say(rest, voice, rest_speed).copy()
        f = int(0.004 * SR)
        r[:f] *= np.linspace(0, 1, f, dtype=np.float32)
        x = np.concatenate([a, np.zeros(int(pause * SR), np.float32), r])
    if len(x) / SR > room:  # last resort: time-stretch
        x = ffmpeg_filter(x, SR, f'atempo={min(2.0, len(x) / SR / room):.4f}')
    return x, speed


# ----------------------------------------------------------------------------- captions
def display_text(s):
    for a, b in DISPLAY_SUBS:
        s = re.sub(a, b, s, flags=re.I)
    return s


def caption_chunks(b):
    """The caption chunks of a beat, from its onscreen_text ('Captions: IT'S USING / MY MOM'S (yellow) / VOICE (red).'):
    [{'text', 'colour' (whole chunk, or None), 'words' ({WORD: colour})}]."""
    s = b['onscreen_text']
    if 'no captions' in s.lower():
        return []
    i = s.lower().rfind('captions')
    if i < 0 or ':' not in s[i:]:
        return []
    rest = s[s.index(':', i) + 1:].strip()
    m = re.match(r"[a-z][a-z ,-]*:\s*", rest)  # 'Door-voice captions: purple italic with a slight jitter: MILO, ...'
    if m:
        rest = rest[m.end():]
    rest = re.split(r"(?<=[.)])\s+(?=[A-Z][a-z])", rest)[0]  # stop at the next sentence ('Small corner pop: ...')
    out = []
    for part in rest.split(' / '):
        part, colour, words = part.strip(), None, {}
        m = re.search(r"\s*\(([^)]*)\)\.?$", part)
        if m:
            note, part = m.group(1).strip(), part[:m.start()].strip()
            mw = re.fullmatch(r"(.+?) in (\w+)", note)
            if note.lower() in COLOUR_NAMES:
                colour = COLOUR_NAMES[note.lower()]
            elif mw and mw.group(2).lower() in COLOUR_NAMES:
                words[mw.group(1).upper()] = COLOUR_NAMES[mw.group(2).lower()]
            else:
                raise SystemExit(f"{b['id']}: unknown caption note ({note}) in onscreen_text")
        out.append({'text': part, 'colour': colour, 'words': words})
    if out and out[-1]['text'].endswith('.') and not out[-1]['text'].endswith('..'):
        out[-1]['text'] = out[-1]['text'][:-1]  # the full stop that ends the spec sentence
    return out


def chunk_word_spans(b, chunks):
    """Which script words each chunk shows: [(i0, i1)]. The chunks must spell the whole narration, in order."""
    words = b['narration'].split()
    key = lambda s: ' '.join(re.sub(r"[^A-Z0-9 ]", '', s.upper()).split())
    spans, i = [], 0
    for c in chunks:
        for j in range(i + 1, len(words) + 1):
            if key(display_text(' '.join(words[i:j]))) == key(c['text']):
                spans.append((i, j)); i = j
                break
        else:
            raise SystemExit(f"{b['id']}: caption chunk {c['text']!r} does not match the narration {b['narration']!r} (word {i})")
    if i != len(words):
        raise SystemExit(f"{b['id']}: the caption chunks leave out {' '.join(words[i:])!r}")
    return spans


def load_word_times(ep, spoken):
    """word_times.json lines by beat. Lines that changed since it was written are aligned here (and a warning says to
    re-run align_words.py + timeline.py, because the sync events follow the words)."""
    p = ep / 'audio' / 'word_times.json'
    doc = json.loads(p.read_text()) if p.exists() else {'lines': []}
    wt = {ln['beat']: ln for ln in doc['lines']}
    # a line whose clip only lost dead air at its ends (trim_clip) has not moved: its words keep their absolute times
    trimmed = [b['id'] for b, t0, t1, spk in spoken if b['id'] in wt and wt[b['id']]['text'] == b['narration']
               and 0 <= t0 - wt[b['id']]['t0'] < 0.08 and 0 <= wt[b['id']]['t1'] - t1 < 0.12 and (t0 - wt[b['id']]['t0'] > 1e-3 or wt[b['id']]['t1'] - t1 > 1e-3)]
    if trimmed:
        for b, t0, t1, spk in spoken:
            if b['id'] in trimmed:
                wt[b['id']]['t0'], wt[b['id']]['t1'] = round(t0, 4), round(t1, 4)
        p.write_text(json.dumps(doc, indent=1))
        print(f"word_times.json: clip ends trimmed for {trimmed}; word times unchanged (the speech did not move)")
    stale = [(b, t0, t1, spk) for b, t0, t1, spk in spoken
             if b['id'] not in wt or abs(wt[b['id']]['t0'] - t0) > 1e-3 or abs(wt[b['id']]['t1'] - t1) > 1e-3
             or wt[b['id']]['text'] != b['narration']]
    if stale:
        print(f"WARNING: audio/word_times.json is out of date for {[s[0]['id'] for s in stale]}. Run tools/animatic/align_words.py, "
              f"then src/timeline.py, and check the sync events (the animators' picture follows them). Aligning those lines here.")
        sys.path.insert(0, str(HERE))
        import align_words
        rec = align_words.recognizer()
        for b, t0, t1, spk in stale:
            x, sr = sf.read(ep / 'audio' / 'lines' / f"{b['id']}_{spk}.wav", dtype='float32')
            wt[b['id']] = align_words.align(rec, {'beat': b['id'], 'speaker': spk, 't0': t0, 't1': t1, 'text': b['narration']}, x, sr)
    return wt


# ----------------------------------------------------------------------------- drawing
_fonts, _texts = {}, {}


def font(size, italic=False, path=None):
    key = (int(size), italic, path)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(path or (FONT_I if italic else FONT), int(size))
    return _fonts[key]


class Text:
    """One line of text rendered once: a colour per word, black stroke, 50% black drop shadow. `ax, ay` is the centre
    of its capitals in the image; `ink` the box of the fill + stroke (no shadow)."""

    def __init__(self, parts, size, italic=False, stroke=CAP_STROKE, shadow=CAP_SHADOW, path=None):
        f = font(size, italic, path)
        d0 = ImageDraw.Draw(Image.new('L', (1, 1)))
        space = d0.textlength(' ', font=f) * 1.35 + (0.05 * size if italic else 0)  # the stroke eats a plain space
        widths = [d0.textlength(w, font=f) for w, _ in parts]
        tw = sum(widths) + space * (len(parts) - 1)
        asc, desc = f.getmetrics()
        pad = stroke + shadow + 4
        size_ = (int(tw + 2 * pad + (0.3 * size if italic else 0)), asc + desc + 2 * pad)
        fill = Image.new('RGBA', size_, (0, 0, 0, 0))
        sh = Image.new('RGBA', size_, (0, 0, 0, 0))
        d, ds = ImageDraw.Draw(fill), ImageDraw.Draw(sh)
        x = pad
        for (w, col), wd in zip(parts, widths):
            if shadow:
                ds.text((x + shadow, pad + shadow), w, font=f, fill=(0, 0, 0, 128), stroke_width=stroke, stroke_fill=(0, 0, 0, 128))
            d.text((x, pad), w, font=f, fill=col, stroke_width=stroke, stroke_fill=(0, 0, 0))
            x += wd + space
        self.ink = fill.getbbox() or (0, 0, 1, 1)
        self.img = Image.alpha_composite(sh, fill)
        hb = f.getbbox('H')
        self.ax = (self.ink[0] + self.ink[2]) / 2
        self.ay = pad + (hb[1] + hb[3]) / 2
        self.w = self.ink[2] - self.ink[0]


def text(parts, size, italic=False, stroke=CAP_STROKE, shadow=CAP_SHADOW, path=None):
    if isinstance(parts, str):
        parts = [(parts, WHITE)]
    key = (tuple(parts), int(size), italic, stroke, shadow, path)
    if key not in _texts:
        _texts[key] = Text(parts, int(size), italic, stroke, shadow, path)
    return _texts[key]


def fit_size(parts, size, max_w, italic=False, stroke=CAP_STROKE):
    """The largest size <= `size` at which the text (with its stroke) is at most max_w wide."""
    size = int(size)
    while size > 8 and text(parts, size, italic, stroke).w > max_w:
        size = min(size - 1, int(size * max_w / text(parts, size, italic, stroke).w))
    return size


def fit_ui_font(lines, size, max_w):
    """The largest caption-font size <= size at which every line is at most max_w wide."""
    while size > 8 and max(font(size).getlength(x) for x in lines) > max_w:
        size -= 1
    return size


def fit_ui(s, size, max_w, path=FONT_UI):
    while size > 8 and font(size, path=path).getlength(s) > max_w:
        size -= 1
    return size


def put(ov, im, x, y):
    """alpha-composite `im` onto `ov` with its top-left at (x, y), clipped to the frame."""
    x, y = int(round(x)), int(round(y))
    l, t, r, b = max(0, -x), max(0, -y), min(im.width, ov.width - x), min(im.height, ov.height - y)
    if r > l and b > t:
        ov.alpha_composite(im if (l, t, r, b) == (0, 0, im.width, im.height) else im.crop((l, t, r, b)), (x + l, y + t))


def ease(p):
    p = max(0.0, min(1.0, p))
    return p * p * (3 - 2 * p)


def ease_out(p):
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


def bounce(age, dur=0.3):
    """Pop-in scale with a bounce: 0.55 -> 1.12 -> 0.96 -> 1.0 over `dur` seconds."""
    if age >= dur:
        return 1.0
    p = age / dur
    return 1.0 + (0.55 - 1.0) * math.exp(-3.5 * p) * math.cos(2.6 * math.pi * p)


def heart(size, fill=(255, 64, 96)):
    """A small generic heart icon (RGBA, black outline)."""
    s = 4
    n = size * s
    im = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    t = np.linspace(0, 2 * np.pi, 120)
    x = 16 * np.sin(t) ** 3
    y = -(13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t))
    pts = [(n / 2 + xi / 36 * n, n * 0.47 + yi / 36 * n) for xi, yi in zip(x, y)]
    d = ImageDraw.Draw(im)
    d.polygon(pts, fill=(0, 0, 0, 255))
    inner = [(n / 2 + (px - n / 2) * 0.84, n * 0.47 + (py - n * 0.47) * 0.84) for px, py in pts]
    d.polygon(inner, fill=fill + (255,))
    d.ellipse((n * 0.3, n * 0.27, n * 0.42, n * 0.37), fill=(255, 255, 255, 150))
    return im.resize((size, size), Image.LANCZOS)


def perspective_coeffs(dst, src):
    """Coefficients for Image.transform(PERSPECTIVE) mapping output points `dst` to input points `src`."""
    m = []
    for (x, y), (u, v) in zip(dst, src):
        m.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); m.append([0, 0, 0, x, y, 1, -v * x, -v * y])
    return np.linalg.solve(np.array(m, float), np.array(src, float).reshape(8)).tolist()


def multiply_onto(base, layer, x0, y0):
    """Ink on paper: multiply an RGBA layer onto the RGB image `base` (in place) at (x0, y0)."""
    a = np.asarray(layer, np.float32) / 255.0
    region = (x0, y0, x0 + layer.width, y0 + layer.height)
    b = np.asarray(base.crop(region), np.float32)
    k = a[..., 3:4]
    out = b * (1 - k + k * a[..., :3])
    base.paste(Image.fromarray(out.clip(0, 255).astype(np.uint8)), region[:2])


# ----------------------------------------------------------------------------- tracked overlays (part of the picture)
class RulesNote:
    """The handwritten rules, written on the ruled lines of the blank fridge paper in S04 (SCRIPT.md section 4):
    marker ink, a little shakier further down the page, signed '- H.'; a red marker circle draws around rule 2 on
    "two", and rule 8's half-line (on the last line, at the torn edge) pulses red from "Rule eight"."""
    INK, MARKER = (40, 42, 70), (205, 25, 25)

    def __init__(self):
        P = PAPER
        self.pitch, self.top = P['pitch'], 70
        size = 40
        while True:  # the largest hand size at which rules 1-7 fit on lines 0-12 (rule 8 goes on line 13)
            f = font(size, path=FONT_HAND)
            lines = []
            for i, r in enumerate(RULES):
                cur = ''
                for w in r.replace('3 AM', '3\u00a0AM').split(' '):  # never break '3 AM'
                    if cur and f.getlength(cur + ' ' + w) > P['width']:
                        lines.append((i, cur)); cur = w
                    else:
                        cur = (cur + ' ' + w).strip()
                lines.append((i, cur))
            if sum(1 for i, _ in lines if i < 7) <= 13 or size <= 28:
                break
            size -= 1
        self.f, self.size = f, size
        n7 = sum(1 for i, _ in lines if i < 7)
        extra, k, self.lines = 13 - n7, 0, []
        blank_after = {min(5, int((j + 1) * 6 / (extra + 1))) for j in range(min(extra, 6))}  # spare lines between rules
        for r in range(7):  # rules 1-7 from line 0; rule 8 on line 13, at the torn edge
            for i, s in lines:
                if i == r:
                    self.lines.append((i, s, k)); k += 1
            k += r in blank_after
        self.lines += [(i, s, 13) for i, s in lines if i == 7]
        rng = np.random.default_rng(3)
        self.pw, self.ph = P['width'] + 120, int(self.top + 14 * self.pitch + 30)
        static = Image.new('RGBA', (self.pw, self.ph), (0, 0, 0, 0))
        self.rule8 = None
        for i, s, k in self.lines:
            shake = 0.4 + 0.22 * k  # px of baseline wobble; grows down the page
            bl = self.pitch * 0.85  # baseline inside the line's layer
            layer = Image.new('RGBA', (self.pw, int(self.pitch * 1.3)), (0, 0, 0, 0))
            d = ImageDraw.Draw(layer)
            x = 60 + rng.normal(0, 1 + 0.3 * k)
            for w in s.split(' '):
                d.text((x, bl + rng.normal(0, shake)), w, font=f, fill=self.INK + (235,), anchor='ls')
                x += f.getlength(w + ' ') + rng.normal(0, 0.4 * shake)
            layer = layer.rotate(rng.normal(0, 0.15 + 0.06 * k), resample=Image.BICUBIC, center=(60, bl))
            y = self.top + k * self.pitch - bl
            if i == 7:
                self.rule8 = (layer, int(y))
            else:
                static.alpha_composite(layer, (0, int(y)))
        d = ImageDraw.Draw(static)
        d.text((self.pw - 170, self.top - 44), '- H.', font=font(size + 4, path=FONT_HAND), fill=self.INK + (235,), anchor='ls')
        self.static = static
        k2 = [k for i, _, k in self.lines if i == 1]  # rule 2's lines
        x1 = 60 + max(f.getlength(s) for i, s, _ in self.lines if i == 1)
        self.circle = (60 - 34, self.top + k2[0] * self.pitch - self.size * 0.95, x1 + 26, self.top + k2[-1] * self.pitch + self.size * 0.3)
        # paper space -> frame: x along the ruled lines, y across them
        ang = math.atan(P['slope'])
        c, s_ = math.cos(ang), math.sin(ang)
        tx, ty = P['x'], P['y0'] + P['slope'] * (P['x'] - P['x_ref'])  # where (60, top) = line 0's baseline must land
        ox, oy = tx - (60 * c - self.top * s_), ty - (60 * s_ + self.top * c)
        self.frame_pt = lambda px, py: (ox + px * c - py * s_, oy + px * s_ + py * c)
        corners = [self.frame_pt(px, py) for px, py in ((0, 0), (self.pw, 0), (self.pw, self.ph), (0, self.ph))]
        self.box = (int(min(p[0] for p in corners)) - 2, int(min(p[1] for p in corners)) - 2,
                    int(max(p[0] for p in corners)) + 2, int(max(p[1] for p in corners)) + 2)
        # inverse affine for Image.transform: output (frame - box origin) -> paper
        bx, by = self.box[:2]
        self.affine = (c, s_, c * (bx - ox) + s_ * (by - oy), -s_, c, -s_ * (bx - ox) + c * (by - oy))

    def render(self, circle_p, pulse):
        im = self.static.copy()
        if circle_p > 0:  # the marker circle, drawn on: one slightly wobbly loop with a little overshoot
            d = ImageDraw.Draw(im)
            x0, y0, x1, y1 = self.circle
            cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 * 1.1, (y1 - y0) / 2 * 1.22
            n = max(2, int(120 * circle_p))
            a = np.linspace(0, 2 * np.pi * 1.08 * circle_p, n) + np.pi * 0.95
            wob = 1 + 0.02 * np.sin(a * 3.0) + 0.05 * (a - a[0]) / (2 * np.pi)
            sq = lambda v: np.sign(v) * np.abs(v) ** 0.6  # squarer than an ellipse, so it clears the corners
            pts = [(cx + rx * w * sq(math.cos(t)), cy + ry * w * sq(math.sin(t))) for t, w in zip(a, wob)]
            d.line(pts, fill=self.MARKER + (240,), width=7, joint='curve')
        layer, y = self.rule8
        if pulse is not None:  # ink -> red and back, about 2.5 times a second
            k = 0.5 + 0.5 * math.sin(2 * math.pi * 2.5 * pulse - math.pi / 2)
            col = tuple(int(self.INK[j] + (220 - self.INK[j] if j == 0 else 20 - self.INK[j]) * k) for j in range(3))
            r8 = Image.new('RGBA', layer.size, col + (0,))
            r8.putalpha(layer.getchannel('A'))
            layer = r8
        im.alpha_composite(layer, (0, y))
        bw, bh = self.box[2] - self.box[0], self.box[3] - self.box[1]
        return im.transform((bw, bh), Image.AFFINE, self.affine, resample=Image.BICUBIC)


class PhoneApp:
    """The made-up SNACKSPRINT order screen, warped onto the blank phone screen in S06 and drawn only where the screen
    shows (so Brody's thumb stays in front of it). Taps press the button; 'ORDER PLACED 2:59 AM' pops on the cha-ching."""

    def __init__(self):
        xs, ys = [p[0] for p in PHONE_QUAD], [p[1] for p in PHONE_QUAD]
        self.box = (min(xs) - 2, min(ys) - 2, max(xs) + 2, max(ys) + 2)
        bw, bh = self.box[2] - self.box[0], self.box[3] - self.box[1]
        uw, uh = PHONE_UI
        dst = [(x - self.box[0], y - self.box[1]) for x, y in PHONE_QUAD]
        self.coeffs = perspective_coeffs(dst, [(0, 0), (uw, 0), (uw, uh), (0, uh)])
        self.size = (bw, bh)
        self.cache = {}

    def ui(self, pressed, placed):
        key = (pressed, round(placed, 2) if placed is not None else None)
        if key in self.cache:
            return self.cache[key]
        uw, uh = PHONE_UI
        im = Image.new('RGBA', (uw, uh), (22, 22, 30, 255))
        d = ImageDraw.Draw(im)
        orange = (255, 122, 30)
        d.rectangle((0, 0, uw, 92), fill=orange)
        d.text((uw / 2, 50), 'SNACKSPRINT', font=font(46, path=FONT_UI), fill=WHITE, anchor='mm')
        d.rounded_rectangle((22, 120, uw - 22, 410), 26, fill=(40, 40, 52))
        for i, (cx, cy) in enumerate([(130, 215), (205, 195), (260, 238), (175, 262)]):  # a little pile of nuggets
            d.ellipse((cx - 44, cy - 30, cx + 44, cy + 30), fill=(214, 150, 52), outline=(150, 95, 25), width=5)
            d.ellipse((cx - 24, cy - 18, cx + 6, cy - 4), fill=(240, 190, 95))
        d.text((uw / 2, 352), '40 PC NUGGETS', font=font(42, path=FONT_UI), fill=WHITE, anchor='mm')
        bx0, by0, bx1, by1 = 60, 450, uw - 60, 540
        if pressed:
            bx0, by0, bx1, by1 = bx0 + 6, by0 + 4, bx1 - 6, by1 - 4
        d.rounded_rectangle((bx0, by0, bx1, by1), 45, fill=(205, 90, 15) if pressed else orange)
        ax, ay = (bx0 + bx1) / 2, (by0 + by1) / 2
        d.polygon([(ax - 30, ay - 8), (ax + 6, ay - 8), (ax + 6, ay - 24), (ax + 34, ay), (ax + 6, ay + 24), (ax + 6, ay + 8), (ax - 30, ay + 8)], fill=WHITE)
        if placed is not None:  # the confirmation toast drops in over the top of the screen
            s = bounce(placed, 0.25)
            toast = Image.new('RGBA', (uw - 30, 190), (0, 0, 0, 0))
            dt = ImageDraw.Draw(toast)
            dt.rounded_rectangle((0, 0, toast.width - 1, toast.height - 1), 28, fill=(36, 176, 84, 255), outline=WHITE, width=4)
            dt.ellipse((22, 58, 96, 132), fill=WHITE)
            dt.line([(40, 96), (55, 112), (80, 78)], fill=(36, 176, 84), width=9, joint='curve')
            dt.text((112, 72), 'ORDER PLACED', font=font(fit_ui('ORDER PLACED', 34, toast.width - 130), path=FONT_UI), fill=WHITE, anchor='lm')
            dt.text((112, 124), '2:59 AM', font=font(34, path=FONT_UI), fill=WHITE, anchor='lm')
            toast = toast.resize((max(1, int(toast.width * s)), max(1, int(toast.height * s))), Image.BICUBIC)
            im.alpha_composite(toast, (int(uw / 2 - toast.width / 2), int(112 + 95 - toast.height / 2)))
        self.cache[key] = im
        return im

    def composite(self, base, pressed, placed):
        ui = self.ui(pressed, placed).transform(self.size, Image.PERSPECTIVE, self.coeffs, resample=Image.BICUBIC)
        region = base.crop(self.box)
        a = np.asarray(region, np.int16)
        screen = (a[..., 2] > 150) & (a[..., 2] - a[..., 0] > 8) & (a[..., 1] > 140)  # the bluish-white screen, not the thumb
        mask = Image.fromarray((screen * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
        mask = Image.fromarray((np.asarray(mask, np.float32) * np.asarray(ui.getchannel('A'), np.float32) / 255).astype(np.uint8))
        region.paste(ui.convert('RGB'), (0, 0), mask)
        base.paste(region, self.box[:2])


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('episode_dir')
    ap.add_argument('--narrator', default=None, help='Kokoro voice for the narrator, e.g. am_puck')
    ap.add_argument('--out', default=None)
    ap.add_argument('--clips', action='store_true', help='build the final video from the rendered clips in edit/timeline.json')
    ap.add_argument('--frames', default=None, help='only render these frames (comma list of times in s) as PNGs into this '
                                                  'folder: --frames-dir; for checking captions and overlays')
    ap.add_argument('--frames-dir', default=None)
    ap.add_argument('--audio-only', action='store_true', help='build only the voices and the sound (mix, stems, cue sheet)')
    a = ap.parse_args()
    ep = Path(a.episode_dir)
    data = json.loads((ep / 'beats.json').read_text())
    beats = data['beats']
    B = {b['id']: b for b in beats}
    total = beats[-1]['end']
    sb = ep / 'storyboard'
    tl = json.loads((ep / 'edit' / 'timeline.json').read_text())
    EV = {e['id']: e['t'] for e in tl['events']}
    if a.narrator:
        VOICES['NARRATOR'] = (a.narrator, VOICES['NARRATOR'][1], None)

    # ------------------------------------------------ voices, fitted to their beats
    tts = TTS()
    lines_dir = ep / 'audio' / 'lines'
    voice_track = np.zeros(int(total * SR) + SR, np.float32)  # every line placed on the timeline (24 kHz, unprocessed)
    spoken, line_audio = [], []  # (beat, t0, t1, speaker); (beat, t0, audio, speaker)
    for b in beats:
        if not b['narration'].strip():
            continue
        m = re.match(r'VOICE: ([A-Z-]+)', b['sfx'])
        spk = m.group(1) if m else 'NARRATOR'
        voice, speed, fx = VOICES.get(spk, VOICES['NARRATOR'])
        x, speed = fit_line(tts, b, voice, speed)
        if b['id'] in WHISPER:
            x = whisper(x, WHISPER[b['id']][0])
        x = apply_fx(x, fx)
        x, lead = trim_clip(x)  # dead air off both ends (Step 3.3); the sound itself stays where it was:
        t0, end = b['start'] + 0.03 + lead, b['end'] - 0.01  # the clip starts later by exactly what was trimmed
        if t0 + len(x) / SR > end:  # a reverb tail (door voices) running past the beat: fade it out inside the beat
            n, k = int((end - t0) * SR), int(0.05 * SR)
            x = x[:n].copy()
            x[-k:] *= np.linspace(1, 0, k, dtype=np.float32)
        x = clip_fades(x)
        i0 = int(t0 * SR)
        voice_track[i0:i0 + len(x)] += x[: len(voice_track) - i0] * (1.0 if spk != 'INSIDE-MOM' else 1.1)
        line_audio.append((b, t0, x, spk))
        lines_dir.mkdir(parents=True, exist_ok=True)  # (sound_design writes the 48 kHz clip, exactly as mixed, here)
        spoken.append((b, t0, t0 + len(x) / SR, spk))
        print(f"{b['id']} {spk:10s} {voice} x{speed:.3f} {len(x) / SR:.2f}s / {b['end'] - b['start']:.2f}s" + ('  (TTS_FIX)' if b['id'] in TTS_FIX else '')
              + (f'  (whisper {WHISPER[b["id"]][0]:.2f}, {WHISPER[b["id"]][1]:+.0f} dB)' if b['id'] in WHISPER else ''))

    (lines_dir / 'manifest.json').write_text(json.dumps([  # where every line sits on the timeline (align_words.py reads this)
        {'beat': b['id'], 'speaker': spk, 'file': f"{b['id']}_{spk}.wav", 't0': round(t0, 4), 't1': round(t1, 4), 'text': b['narration']}
        for b, t0, t1, spk in spoken], indent=1))

    # ------------------------------------------------ sound: every cue, music, mix and master (sound_design.py)
    WT = load_word_times(ep, spoken)
    final_dir = ep / 'final'
    wav = (final_dir / 'mix.wav') if (a.clips or a.audio_only) else (sb / 'animatic-audio.wav')
    if not a.frames:
        sys.path.insert(0, str(HERE))
        import sound_design
        master_mix, stems, cues, stats = sound_design.build(ep, beats, tl['events'], WT, line_audio, total,
                                                            line_gain_db={k: v[1] for k, v in WHISPER.items()})
        sound_design.write(ep, master_mix, stems, cues, stats, extra_wavs=() if wav == final_dir / 'mix.wav' else (wav,))
        sf.write(ep / 'audio' / 'voice-track.wav', stems['voice'].mean(1).astype(np.float32), 48000, subtype='PCM_24')  # 48 kHz, as mixed
        print(f"sound: {len(cues)} cues; master {stats['I']:.1f} LUFS, true peak {stats['TP']:.1f} dBTP, LRA {stats['LRA']:.1f} LU, "
              f"gain {stats['gain_db']:+.1f} dB, limiter {stats['limiter_max_gr_db']:.1f} dB max; wrote final/mix.wav, final/stems/, edit/sound_cues.json")
        if a.audio_only:
            return

    # ------------------------------------------------ captions: the spec's chunks, timed to the words of the voice clips
    fr = lambda t: int(round(t * FPS))
    caps = []  # {'f0', 'f1', 'parts', 'spk', 'beat', 'italic', 'jitter', 'scale'}
    line_t0 = {b['id']: t0 for b, t0, t1, spk in spoken}
    for n, (b, t0, t1, spk) in enumerate(spoken):
        chunks = caption_chunks(b)
        if not chunks:  # B25: the rule-eight overlay is the caption
            continue
        spans = chunk_word_spans(b, chunks)
        words = WT[b['id']]['words']
        colour, italic, jitter, scale = SPEAKER_STYLE.get(spk, SPEAKER_STYLE['NARRATOR'])
        nxt = min([line_t0[s[0]['id']] for s in spoken[n + 1:]] + [b['end']])
        end = fr(min(t1 + 0.15, b['end'], nxt))
        starts = [fr(words[i0]['start']) for i0, _ in spans]
        for k, (c, f0) in enumerate(zip(chunks, starts)):
            f1 = starts[k + 1] if k + 1 < len(starts) else end
            parts = []
            for w in c['text'].upper().split():
                col = c['colour'] or colour
                col = c['words'].get(re.sub(r"[^A-Z0-9']", '', w), col)
                parts.append((w, col))
            caps.append({'f0': f0, 'f1': f1, 'parts': parts, 'spk': spk, 'beat': b['id'], 'italic': italic, 'jitter': jitter, 'scale': scale})
    # a chunk stays up at least MIN_CAP frames (script: "each up for at least 8 frames") while popping in on its first
    # word (script: "exactly when its first word is spoken"): it may start at most 1 frame early, never on the shot
    # before a cut; the rest comes from holding it longer: into a silence after it, else by nudging the next chunk
    # (at most 3 frames, and only if that one keeps MIN_CAP frames itself)
    caps.sort(key=lambda c: c['f0'])
    cut_frames = sorted({fr(s_['start']) for s_ in tl['segments']})
    for i, c in enumerate(caps):
        need = MIN_CAP - (c['f1'] - c['f0'])
        if need <= 0:
            continue
        prv = caps[i - 1] if i else None
        shot0 = max([f for f in cut_frames if f <= c['f0']] or [0])
        if c['f0'] - 1 >= shot0 and (prv is None or prv['f1'] <= c['f0'] - 1 or prv['f1'] - prv['f0'] - 1 >= MIN_CAP):
            if prv is not None and prv['f1'] > c['f0'] - 1:
                prv['f1'] -= 1
            c['f0'] -= 1; need -= 1
        nx = caps[i + 1] if i + 1 < len(caps) else None
        room = (nx['f0'] if nx is not None else 10 ** 9) - c['f1']  # silence after it
        if need > 0 and room > 0:
            take = min(need, room)
            c['f1'] += take; need -= take
        if need > 0 and nx is not None and nx['f0'] == c['f1'] and nx['f1'] - nx['f0'] - need >= MIN_CAP and need <= 3:
            nx['f0'] += need; c['f1'] += need; need = 0
    for c in caps:
        if c['f1'] - c['f0'] < MIN_CAP:
            print(f"WARNING: caption {' '.join(w for w, _ in c['parts'])!r} ({c['beat']}) is only {c['f1'] - c['f0']} frames")
    # word times the overlays follow
    word_t = lambda beat, i: WT[beat]['words'][i]['start']
    word_find = lambda beat, w: next(x['start'] for x in WT[beat]['words'] if x['w'] == w)
    T = {
        'circle2': word_find('B04', 'two.'),  # "Rule two": the marker circle draws on "two"
        'pulse8': word_t('B05', 0),  # "Rule eight": rule 8's half-line starts pulsing
        'r8_1': word_t('B25', 0), 'r8_2': word_find('B25', "it's"), 'r8_3': word_find('B25', 'inside.'),
    }
    # what is on screen as a caption, frame by frame: the spoken captions and B25's rule-eight overlay (its caption)
    said = [(c['f0'], c['f1'], f"{c['beat']} {' '.join(w for w, _ in c['parts'])!r}") for c in caps]
    said.append((fr(T['r8_1']), fr(B['B25']['end']), "B25 rule-eight overlay"))
    knock_caps = []  # (f0, f1, size, event): each KNOCK. ends at the next knock, after KNOCK_HOLD, or when the next
    for k, (eid, size, ky) in enumerate(KNOCK_CAPS):  # caption appears, whichever is first (knock-6: KNOCK6_HOLD)
        t = EV[eid]
        nxt = [fr(EV[e]) for e, _, _ in KNOCK_CAPS[k + 1:] if 0 < EV[e] - t < 1.0]
        f0 = fr(t)
        if eid == 'knock-6':
            f1 = min([fr(t + KNOCK6_HOLD)] + nxt)
        else:
            hold = KNOCK_HOLD if eid != 'closet-knock' else B['B26']['end'] - t
            f1 = min([fr(t + hold)] + nxt + [s0 for s0, _, _ in said if s0 > f0])
        knock_caps.append((f0, f1, size, eid, ky))
    # never two captions on screen at once (PRODUCTION_GUIDE 6.1; B08 'No other captions')
    shown = sorted(said + [(f0, f1, f'{eid} KNOCK.') for f0, f1, _, eid, _ in knock_caps])
    allowed = lambda a, b: {a[2].split()[0], b[2].split()[0]} == {'knock-6', 'B09'}  # KNOCK. above COMING! (KNOCK6_HOLD)
    clash = [(a, b) for i, a in enumerate(shown) for b in shown[i + 1:] if b[0] < a[1] and a[0] < b[1] and not allowed(a, b)]
    if clash:
        raise SystemExit('CAPTION CHECK: two captions on screen at once: ' + '; '.join(
            f"{a[2]} (f{a[0]}-{a[1] - 1}) and {b[2]} (f{b[0]}-{b[1] - 1})" for a, b in clash))
    print(f'CAPTION CHECK: OK ({len(caps)} spoken captions, {len(knock_caps)} KNOCK. captions, the rule-eight overlay; never two at once)')
    shakes = [(fr(EV[e]), n_, px, bump) for e, (n_, px, bump) in KNOCK_SHAKES.items()]
    if not a.clips:  # the 3D clips shake their own camera on the thud; the stills need it from the edit
        shakes.append((fr(EV['thud']), 8, 12, 0.03))

    # ------------------------------------------------ picture timeline: merge consecutive beats on the same shot
    segs = []
    for b in beats:
        parts = b.get('shot_cuts') or [{'shot': b['shots'][0], 'start': b['start'], 'end': b['end']}]
        for p in parts:
            frozen = b['id'] in ('B29', 'B30')
            if segs and segs[-1]['shot'] == p['shot'] and segs[-1]['frozen'] == frozen and abs(segs[-1]['end'] - p['start']) < 1e-6:
                segs[-1]['end'] = p['end']
            else:
                segs.append({'shot': p['shot'], 'start': p['start'], 'end': p['end'], 'frozen': frozen})
    cache = {}

    def frame_img(shot, which):
        key = (shot, which)
        if key not in cache:
            f = sb / (f'{shot}-end.png' if which == 'end' else f'{shot}.png')
            if which == 'end' and not f.exists():
                cache[key] = None
            elif not f.exists():
                im = Image.new('RGB', (W, H), (12, 14, 22))
                put_im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
                t_ = text(shot, 160, stroke=0, shadow=0)
                put(put_im, t_.img, W / 2 - t_.ax, H / 2 - t_.ay)
                im.paste(put_im, (0, 0), put_im)
                cache[key] = im
            else:
                cache[key] = Image.open(f).convert('RGB').resize((W, H))
        return cache[key]

    rules = RulesNote()
    phone = PhoneApp()
    FREEZE_FOCUS = tuple(tl.get('freeze_focus') or (0.5, 0.55))
    GLINT_XY = tl.get('glint_xy')
    vig = np.asarray(Image.radial_gradient('L').resize((W, H), Image.BILINEAR), np.float32) / 255.0
    VIGNETTE = (1 - 0.55 * np.clip((vig - 0.45) / 0.55, 0, 1) ** 1.5)[..., None]
    shade = np.clip((345 - np.arange(H, dtype=np.float32)) / 105, 0, 1) ** 0.8 * 0.86  # dark behind the label, gone by y 345
    UNDER_CARD = np.clip((np.arange(H, dtype=np.float32) - (CTA_XY[1] - CTA_CARD[1] / 2 - 20)) / 60, 0, 1)[:, None, None]
    TOP_SHADE = Image.fromarray(np.repeat((shade * 255).astype(np.uint8)[:, None], W, axis=1), 'L')

    # ------------------------------------------------ rendered clips (--clips): one decoder per timeline segment
    clip_segs, readers, freeze_cache = {}, {}, {}
    if a.clips:
        clip_segs = {round(s_['start'], 3): s_ for s_ in tl['segments']}

    class ClipReader:
        def __init__(self, path, frames, skip=0):
            if not Path(path).exists():
                raise SystemExit(f'missing clip {path}: render it with tools/storyboard/animate.js (see edit/timeline.json)')
            self.p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                                       '-s', f'{W}x{H}', '-'], stdout=subprocess.PIPE)
            self.last, self.n, self.want = None, 0, frames
            for _ in range(skip):
                self.next()

        def next(self):
            buf = self.p.stdout.read(W * H * 3)
            if len(buf) == W * H * 3:
                self.last = Image.frombytes('RGB', (W, H), buf); self.n += 1
            elif self.last is None:
                raise SystemExit('empty clip')
            return self.last

        def close(self):
            self.p.kill(); self.p.wait()

    def close_readers():
        for r in readers.values():
            r.close()
        readers.clear()

    def clip_frame(seg, fi):
        key = round(seg['start'], 3)
        if key not in readers:
            cs = clip_segs[key]
            readers[key] = ClipReader(ep / cs['clip'], cs['frames'], skip=fi - cs['frame0'])
        return readers[key].next()

    def freeze_frame():  # the last frame of the clip that plays right before the freeze
        if 'img' not in freeze_cache:
            prev = max((s_ for s_ in clip_segs.values() if not s_.get('frozen')), key=lambda s_: s_['start'])
            p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-sseof', '-0.2', '-i', str(ep / prev['clip']), '-f', 'rawvideo',
                                '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-'], capture_output=True, check=True).stdout
            freeze_cache['img'] = Image.frombytes('RGB', (W, H), p[-W * H * 3:])
        return freeze_cache['img']

    # ------------------------------------------------ one frame
    f_freeze, f_cta_line = fr(EV['freeze']), fr(B['B30']['start'])
    t_label0, t_label1 = B['B02']['start'], B['B29']['start']
    rules_win = (B['B04']['start'], B['B05']['end'])
    layout_issues = {}

    def text_at(ov, txt, x, y, align='center', name=None, boxes=None, check=True):
        """Draw a Text with its capitals centred on y and its ink centred on / starting at / ending at x."""
        if align == 'center':
            ox = x - txt.ax
        elif align == 'left':
            ox = x - txt.ink[0]
        else:
            ox = x - txt.ink[2]
        oy = y - txt.ay
        put(ov, txt.img, ox, oy)
        if boxes is not None:
            boxes.append((name, ox + txt.ink[0], oy + txt.ink[1], ox + txt.ink[2], oy + txt.ink[3], check))

    def render_frame(fi):
        t = fi / FPS
        seg = next(s for s in segs if fr(s['start']) <= fi < fr(s['end']))  # frame-exact, as in timeline.json
        p = (t - seg['start']) / max(1e-6, seg['end'] - seg['start'])
        boxes = []
        # --- the picture
        if seg['frozen']:  # freeze on the last frame of S20
            base = freeze_frame() if a.clips else (frame_img(seg['shot'], 'end') or frame_img(seg['shot'], 'start'))
            base = base.copy()
        elif a.clips:  # real motion comes from the clip; only the edit's punch-ins are added here
            base = clip_frame(seg, fi).copy()
        else:
            a0 = frame_img(seg['shot'], 'start')
            a1 = frame_img(seg['shot'], 'end')
            base = Image.blend(a0, a1, ease((p - 0.25) / 0.6)) if a1 is not None else a0.copy()
        # tracked overlays are part of the picture, so the punch-ins scale them with it
        if rules_win[0] <= t < rules_win[1]:
            circle_p = ease_out((t - T['circle2']) / 0.4) if t >= T['circle2'] else 0
            note = rules.render(circle_p, (t - T['pulse8']) if t >= T['pulse8'] else None)
            multiply_onto(base, note, *rules.box[:2])
        if B['B07']['start'] <= t < B['B07']['end']:
            pressed = any(0 <= t - EV[e] < 2.5 / FPS for e in ('tap-1', 'tap-2'))
            phone.composite(base, pressed, (t - EV['cha-ching']) if t >= EV['cha-ching'] else None)
        # zoom: creep (stills only), snap punch-ins, the freeze punch-in, knock shakes
        zoom, focus, fixed = 1.0, (0.5, 0.5), None
        if not a.clips and not seg['frozen']:
            zoom = 1.0 + 0.06 * p
        if B['B05']['start'] <= t < B['B05']['end']:
            zoom, focus = RULE8_ZOOM
        if EV['inside'] <= t < B['B25']['end']:
            zoom, fixed = INSIDE_ZOOM[0], INSIDE_ZOOM[1]
        if seg['frozen']:
            zoom, focus = 1.0 + 0.2 * ease_out((fi - f_freeze) / 8), FREEZE_FOCUS
        sx = sy = 0
        for f0, n_, px, bump in shakes:
            k = fi - f0
            if 0 <= k < n_:
                amp = px * (1 - k / n_)
                sx, sy = int(amp * math.sin(fi * 2.1 + 1.3)), int(amp * math.cos(fi * 1.7))
                zoom *= 1 + bump * (1 - k / n_) ** 2
        cw, chh = W / zoom, H / zoom
        if fixed:
            cx, cy = fixed[0] * (1 - 1 / zoom) + cw / 2, fixed[1] * (1 - 1 / zoom) + chh / 2
        else:
            cx, cy = focus[0] * W, focus[1] * H
        x0 = min(max(0, cx + sx - cw / 2), W - cw); y0 = min(max(0, cy + sy - chh / 2), H - chh)
        img = base.crop((int(x0), int(y0), int(x0 + cw), int(y0 + chh))).resize((W, H), Image.BILINEAR) if zoom > 1.0001 else base
        if seg['frozen']:  # red flash (3 frames at 60%), then a red tint and vignette; darker + blurred under the CTA line
            if fi - f_freeze < 3:
                img = Image.blend(img, Image.new('RGB', (W, H), (200, 0, 0)), 0.6)
            else:
                img = Image.blend(img, Image.new('RGB', (W, H), (110, 0, 0)), 0.18)
                img = Image.fromarray((np.asarray(img, np.float32) * VIGNETTE).astype(np.uint8))
            if fi >= f_cta_line:  # darker + slightly blurred UNDER the card (y > ~700) only: above it, Brody's hand on the
                k = min(1.0, (fi - f_cta_line + 1) / 4)  # knob, his wristband and the glint stay sharp (final QA)
                soft = np.asarray(img.filter(ImageFilter.GaussianBlur(3 * k)), np.float32) * (1 - 0.4 * k)
                img = Image.fromarray((np.asarray(img, np.float32) * (1 - UNDER_CARD) + soft * UNDER_CARD).astype(np.uint8))
        if EV['hum-cut'] <= t < EV['closet-knock']:  # dead silence: crush
            img = Image.blend(img, Image.new('RGB', (W, H), (0, 0, 0)), 0.25)
        if B['B05']['start'] <= t < B['B05']['end']:  # the punch-in pushes the note's top under the label: let the
            img = Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), img, TOP_SHADE)  # flashlight pool fall off there
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        # --- overlays (SCRIPT.md section 4)
        if t < B['B01']['end']:
            text_at(ov, text([('3:00 AM', RED)], 56, stroke=6, shadow=3), *CLOCK_XY, 'left', 'clock', boxes)
        if B['B07']['start'] <= t < B['B08']['end']:  # 2:59 AM, flipping to a red 3:00 AM on the clock tick
            k = fi - fr(EV['clock-tick'])
            new = k >= 0
            clock = text([('3:00 AM', RED)] if new else [('2:59 AM', WHITE)], 56, stroke=6, shadow=3)
            sq = {-2: 0.55, -1: 0.15, 0: 0.15, 1: 0.55}.get(k, 1.0)  # the flip: squash out, squash in
            im = clock.img if sq == 1.0 else clock.img.resize((clock.img.width, max(1, int(clock.img.height * sq))), Image.BILINEAR)
            put(ov, im, CLOCK_XY[0] - clock.ink[0], CLOCK_XY[1] - clock.ay * sq)
            boxes.append(('clock', CLOCK_XY[0], CLOCK_XY[1] - 30, CLOCK_XY[0] + clock.w, CLOCK_XY[1] + 30, True))
        if t_label0 <= t < t_label1 and not (B['B05']['start'] <= t < B['B05']['end']):  # top label, fades in at 1.45; off
            # during the B05 punch-in, which pushes rule 2 and its circle up under it (final QA)
            lab = text(LABEL[0], 38, stroke=5, shadow=3)
            al = min(1.0, (t - t_label0) / 0.25)
            im = lab.img if al >= 1 else Image.fromarray((np.asarray(lab.img) * np.array([1, 1, 1, al])).astype(np.uint8))
            put(ov, im, W / 2 - lab.ax, LABEL[1] - lab.ay)
            boxes.append(('label', W / 2 - lab.w / 2, LABEL[1] - 25, W / 2 + lab.w / 2, LABEL[1] + 25, True))
        if B['B06']['start'] <= t < B['B06']['end']:  # name tag beside Brody's head, with an arrow pointing at him
            s = bounce(t - B['B06']['start'], 0.3)
            tag = Image.new('RGBA', (NAME_TAG[2] - NAME_TAG[0] + 40, NAME_TAG[3] - NAME_TAG[1]), (0, 0, 0, 0))
            dt = ImageDraw.Draw(tag)
            dt.rounded_rectangle((40, 0, tag.width - 1, tag.height - 1), 20, fill=(0, 0, 0, 205), outline=GREEN + (255,), width=3)
            dt.polygon([(42, 46), (2, 70), (42, 94)], fill=GREEN + (255,), outline=(0, 0, 0, 255))
            tx = 40 + (tag.width - 40) / 2
            dt.text((tx, 38), 'BRODY', font=font(44), fill=GREEN, anchor='mm')
            dt.text((tx, 84), 'SURVIVAL', font=font(fit_ui_font(['SURVIVAL', 'SKILLS: 0'], 36, NAME_TAG[2] - NAME_TAG[0] - 18)), fill=GREEN, anchor='mm')
            dt.text((tx, 118), 'SKILLS: 0', font=font(fit_ui_font(['SURVIVAL', 'SKILLS: 0'], 36, NAME_TAG[2] - NAME_TAG[0] - 18)), fill=GREEN, anchor='mm')
            tag = tag.resize((max(1, int(tag.width * s)), max(1, int(tag.height * s))), Image.BICUBIC)
            tx0 = min(NAME_TAG[0] - 40 * s, NAME_TAG[2] - tag.width)  # the bounce grows it leftwards: never past x 920
            ty0 = (NAME_TAG[1] + NAME_TAG[3]) / 2 - tag.height / 2
            put(ov, tag, tx0, ty0)
            boxes.append(('name tag', tx0 + 6 * s, ty0, tx0 + tag.width, ty0 + tag.height, True))
        t_stamp, t_tally = EV['rule2-stamp'], B['B11']['start']
        if t_stamp <= t < t_tally:  # RULE 2: BROKEN slams on, then shrinks into the corner tally
            stamp = Image.new('RGBA', (900, 250), (0, 0, 0, 0))
            sd = ImageDraw.Draw(stamp)
            sd.rounded_rectangle((8, 8, 892, 242), 22, outline=RED + (235,), width=14)
            sd.text((450, 128), 'RULE 2: BROKEN', font=font(98), fill=RED + (235,), anchor='mm')
            k = (t - t_stamp) / 0.13
            s = 1.7 - 0.7 * ease_out(k)
            m = ease((t - (t_tally - 0.27)) / 0.27)  # 0 -> 1: fly into the tally
            tally = text([('RULES BROKEN: 1', RED)], 38, stroke=5, shadow=3)
            s_end = tally.w / STAMP_SCALE / 760
            s = s * (1 - m) + s_end * m
            cx, cy = STAMP_XY[0] * (1 - m) + (TALLY_XY[0] - tally.w / 2) * m, STAMP_XY[1] * (1 - m) + TALLY_XY[1] * m
            im = stamp.rotate(-8 * (1 - m), expand=True, resample=Image.BICUBIC)
            im = im.resize((max(1, int(im.width * s * STAMP_SCALE)), max(1, int(im.height * s * STAMP_SCALE))), Image.BICUBIC)
            put(ov, im, cx - im.width / 2, cy - im.height / 2)
        if t_tally <= t < t_label1:
            text_at(ov, text([('RULES BROKEN: 1', RED)], 38, stroke=5, shadow=3), *TALLY_XY, 'right', 'tally', boxes)
        for beat_id, word in (('B11', "DON'T."), ('B28', 'BRODY NO.')):  # small corner pops
            if B[beat_id]['start'] <= t < B[beat_id]['end']:
                s = bounce(t - B[beat_id]['start'], 0.25)
                text_at(ov, text([(word, RED)], 72 * s, stroke=8, shadow=4), POP_XY[0], POP_XY[1], 'right', 'corner pop', boxes)
        if EV['knock-7'] <= t < B['B26']['end']:  # knock counter: two white dots, the third fills red on the closet knock
            filled = [EV['knock-7'], EV['knock-8'], EV['closet-knock']]
            for i in range(3):
                x = W / 2 + (i - 1) * 92
                if t >= filled[i]:
                    r = 25 * (1 + 0.45 * max(0.0, 1 - (t - filled[i]) / 0.15))
                    d.ellipse((x - r, COUNTER_Y - r, x + r, COUNTER_Y + r), fill=(RED if i == 2 else WHITE) + (255,), outline=(0, 0, 0), width=5)
                else:
                    d.ellipse((x - 25, COUNTER_Y - 25, x + 25, COUNTER_Y + 25), fill=(0, 0, 0, 90), outline=WHITE, width=6)
            boxes.append(('knock counter', W / 2 - 92 - 37, COUNTER_Y - 37, W / 2 + 92 + 37, COUNTER_Y + 37, True))
        if T['r8_1'] <= t < B['B25']['end']:  # rule eight, completed word by word with the whisper (it is B25's caption)
            build = [(T['r8_1'], [[('8. IF THE', WHITE)], [('KNOCKING', WHITE)], [('STOPS...', WHITE)]]), (T['r8_2'], [[("IT'S ALREADY", WHITE)]]),
                     (T['r8_3'], [[('INSIDE.', RED)]])]
            size = min(fit_size(row, 88, CAP_MAX_W) for _, rows in build[:2] for row in rows)
            y = 880
            for tt, rows in build:
                for row in rows:
                    if t >= tt:
                        sz = size
                        if row[0][0] == 'INSIDE.':
                            sz = fit_size(row, 150, CAP_MAX_W) * (1 + 0.45 * (1 - ease_out((t - tt) / 0.18)))
                        elif fi - fr(tt) < 4:
                            sz = size * POP[fi - fr(tt)]
                        text_at(ov, text(row, sz), W / 2, y + (22 if row[0][0] == 'INSIDE.' else 0), 'center', 'rule eight', boxes,
                                check=t - tt > 0.18)
                    y += size * 1.26 if row[0][0] != "IT'S ALREADY" else size * 1.36
        for f0, f1, size, eid, ky in knock_caps:  # KNOCK. sound captions: a punch (112% -> 100% in 3 frames), with a shake
            if f0 <= fi < f1:
                k = fi - f0
                s = 1 + 0.12 * max(0.0, 1 - k / 3)
                n_ = 12 if eid == 'closet-knock' else 8
                amp = (16 if eid == 'closet-knock' else 9) * max(0.0, 1 - k / n_)
                jx, jy = int(amp * math.sin(fi * 2.7)), int(amp * math.cos(fi * 2.3))
                text_at(ov, text([('KNOCK.', RED)], size * s, stroke=12, shadow=6), KNOCK_CAP_X + jx, ky + jy, 'center',
                        'KNOCK.', boxes, check=k >= 3)
        if fi >= f_freeze:  # CTA card: pops on the stinger frame with a bounce, then pulses gently; small heart icon
            age = t - EV['freeze']
            s = bounce(age, 0.32) * (1 + (0.012 * math.sin(2 * math.pi * 1.25 * (age - 0.32)) if age > 0.32 else 0))
            (ccx, ccy), (cw_, ch_) = CTA_XY, (CTA_CARD[0] * s, CTA_CARD[1] * s)
            d.rounded_rectangle((ccx - cw_ / 2, ccy - ch_ / 2, ccx + cw_ / 2, ccy + ch_ / 2), int(44 * s), fill=(0, 0, 0, 150),
                                outline=(255, 255, 255, 70), width=3)
            hb = 1 + (0.12 * max(0.0, math.sin(2 * math.pi * 1.25 * (age - 0.32))) ** 4 if age > 0.32 else 0)
            hs = int(96 * s * hb)
            put(ov, heart(max(8, hs)), ccx - hs / 2, ccy - 210 * s - hs / 2)
            text_at(ov, text([('1K', YELLOW), ('LIKES', WHITE)], CTA_SIZE * s, stroke=12, shadow=6), ccx, ccy - 22 * s, 'center', 'CTA', boxes, check=age > 0.32)
            text_at(ov, text([('= PART 2', WHITE)], CTA_SIZE * s, stroke=12, shadow=6), ccx, ccy + 172 * s, 'center', 'CTA', boxes, check=age > 0.32)
            if age > 0.32 and not (SAFE[0] - 1 <= ccx - cw_ / 2 and ccx + cw_ / 2 <= SAFE[2] + 1):
                layout_issues.setdefault(('CTA card', 'outside the safe zone'), []).append((round(t, 2), round(max(SAFE[0] - ccx + cw_ / 2, ccx + cw_ / 2 - SAFE[2]))))
            if GLINT_XY:  # small red circle around the glint, following the punch-in
                gx, gy = (GLINT_XY[0] - x0) * W / cw, (GLINT_XY[1] - y0) * H / chh
                d.ellipse((gx - 46, gy - 46, gx + 46, gy + 46), outline=RED + (255,), width=6)
        # --- spoken captions
        for c in caps:
            if c['f0'] <= fi < c['f1']:
                age = fi - c['f0']
                size = fit_size(c['parts'], CAP_SIZE * c['scale'], CAP_MAX_W - (8 if c['jitter'] else 0), c['italic'])
                size = size * (POP[age] if age < len(POP) else 1.0)
                cy = CAP_Y_RULES if c['beat'] in ('B04', 'B05') else (CAP_Y_CTA if c['beat'] == 'B30' else CAP_Y)
                cx = CTA_XY[0] if c['beat'] == 'B30' else W / 2  # under the CTA card: centred on it
                jx, jy = JITTER[(fi // 2) % 4] if c['jitter'] else (0, 0)
                text_at(ov, text(c['parts'], size, c['italic']), cx + jx, cy + jy, 'center', 'caption', boxes, check=age >= len(POP) - 1)
        frame = img.convert('RGBA'); frame.alpha_composite(ov)
        # layout check: captions and text overlays inside the safe zone and never on top of each other
        live = [b_ for b_ in boxes if b_[5]]
        for i, (n1, *r1, _) in enumerate(live):
            if r1[0] < SAFE[0] - 1 or r1[2] > SAFE[2] + 1 or r1[1] < SAFE[1] - 1 or r1[3] > SAFE[3] + 1:
                over = max(SAFE[0] - r1[0], r1[2] - SAFE[2], SAFE[1] - r1[1], r1[3] - SAFE[3])
                layout_issues.setdefault((n1, 'outside the safe zone'), []).append((round(t, 2), round(over)))
            for n2, *r2, _ in live[i + 1:]:
                if r1[0] < r2[2] and r2[0] < r1[2] and r1[1] < r2[3] and r2[1] < r1[3] and {n1, n2} != {'CTA'}:
                    layout_issues.setdefault((n1, n2), []).append((round(t, 2), 0))
        return frame.convert('RGB')

    nframes = int(round(total * FPS))
    if a.frames:  # check mode: write single frames as PNGs
        outdir = Path(a.frames_dir or (ep / 'storyboard' / 'check'))
        outdir.mkdir(parents=True, exist_ok=True)
        for ts in a.frames.split(','):
            fi = min(nframes - 1, fr(float(ts)))
            close_readers()
            render_frame(fi).save(outdir / f'f{fi:04d}_{fi / FPS:06.3f}.png')
        print(f'wrote {len(a.frames.split(","))} frames to {outdir}')
    else:
        slug = re.sub(r'[^a-z0-9]+', '-', str(data.get('series', 'episode')).lower().replace("'", '')).strip('-') + f"-ep{int(data.get('episode', 1)):02d}"
        out = Path(a.out) if a.out else ((final_dir / f'{slug}.mp4') if a.clips else sb / 'animatic.mp4')
        proc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                                 '-i', '-', '-i', str(wav), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '11M', '-bufsize', '22M',
                                 '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
                                 '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', str(out)], stdin=subprocess.PIPE)
        for fi in range(nframes):
            proc.stdin.write(render_frame(fi).tobytes())
            if fi % 150 == 0:
                print(f'frame {fi}/{nframes}', flush=True)
        proc.stdin.close(); proc.wait()
        print(f'wrote {out}')
    close_readers()
    if layout_issues:
        print('LAYOUT CHECK: problems found')
        for k_, ts in layout_issues.items():
            print(f'  {k_}: {len(ts)} frames, {ts[0][0]:.2f}-{ts[-1][0]:.2f} s' + (f', up to {max(o for _, o in ts)} px' if ts[0][1] else ''))
    else:
        print('LAYOUT CHECK: OK (captions and text overlays inside the safe zone, no overlaps)')
    with open(ep / 'edit' / 'captions.json', 'w') as fh:  # what the edit put on screen, for checking
        json.dump([{'beat': c['beat'], 'speaker': c['spk'], 'text': ' '.join(w for w, _ in c['parts']), 't0': round(c['f0'] / FPS, 3),
                    't1': round(c['f1'] / FPS, 3), 'colours': [('#%02X%02X%02X' % col) for _, col in c['parts']]} for c in caps], fh, indent=1)


if __name__ == '__main__':
    main()
