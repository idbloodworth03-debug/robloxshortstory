#!/usr/bin/env python3
"""Build a narrated, captioned episode: the ANIMATIC from storyboard stills, or (with --clips) the FINAL video from the
animated 3D clips listed in edit/timeline.json.

    tools/animatic/.venv/bin/python tools/animatic/make_animatic.py series/dont-open-the-door/ep01            # animatic
    tools/animatic/.venv/bin/python tools/animatic/make_animatic.py series/dont-open-the-door/ep01 --clips    # final

Inputs (in the episode folder): beats.json, storyboard/<SHOT>.png (+ optional <SHOT>-end.png); with --clips,
edit/timeline.json and the rendered clips it lists (render/clips/<SEG>.mp4).
Output: storyboard/animatic.mp4, or with --clips final/<episode>.mp4 (1080x1920, 30 fps, AAC) + final/mix.wav.

The voices are Kokoro TTS (open weights, Apache-2.0) as stand-ins for the final ElevenLabs cast; the music and
sound effects are synthesized placeholders. Captions and overlays follow SCRIPT.md sections 3-4.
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

YELLOW, RED, GREEN, PURPLE, WHITE = (255, 230, 0), (255, 46, 46), (61, 255, 110), (181, 140, 255), (255, 255, 255)
RED_WORDS = {'voice', '3 times', 'never', 'answer', 'vanished', 'broken', 'knob', 'door', 'far', 'apart', 'stops', 'closet',
             'inside', 'in', 'deep', '8', 'eight', 'brody'}
GREEN_WORDS = {'brody', 'menus', 'nuggets', '40'}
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


class TTS:
    def __init__(self):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(str(HERE / 'models/kokoro-v1.0.int8.onnx'), str(HERE / 'models/voices-v1.0.bin'))
        self.cache = HERE / 'cache'
        self.cache.mkdir(exist_ok=True)

    def say(self, text, voice, speed):
        key = hashlib.sha1(f'{voice}|{speed:.3f}|{text}'.encode()).hexdigest()[:16]
        f = self.cache / f'{key}.wav'
        if f.exists():
            x, _ = sf.read(f, dtype='float32')
            return x
        x, sr = self.k.create(text, voice=voice, speed=speed, lang='en-us')
        assert sr == SR
        x = trim_silence(np.asarray(x, dtype=np.float32))
        sf.write(f, x, SR)
        return x


def trim_silence(x, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.06 * SR)]


def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)


def tone(freq, dur, decay, amp=1.0, attack=0.002):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = np.broadcast_to(freq, n) if np.ndim(freq) else np.full(n, freq)
    return amp * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, attack, decay)


RNG = np.random.default_rng(7)


def noise(dur):
    return RNG.standard_normal(int(dur * SR)).astype(np.float32)


def knock(level=1.0, sub=True, dry=False):
    d = 0.6
    body = tone(170, d, 0.045, 0.9) + tone(310, d, 0.025, 0.5) + tone(95, d, 0.07, 0.5)
    click = noise(d) * env(int(d * SR), 0.0005, 0.006) * 0.6
    x = body + ffmpeg_filter(click, SR, 'bandpass=f=1800:w=1500')
    if sub:
        x += tone(52, d, 0.16, 0.9)
    if not dry:
        x = ffmpeg_filter(x, SR, 'aecho=0.8:0.5:45|90:0.3|0.15')
    return (x / (np.abs(x).max() + 1e-9) * level).astype(np.float32)


def thump(freq=55, level=0.6, decay=0.12):
    return tone(freq, 0.5, decay, level)


def sweep(f0, f1, dur, level, decay=None):
    n = int(dur * SR)
    f = np.linspace(f0, f1, n)
    e = np.ones(n) if decay is None else np.exp(-np.arange(n) / SR / decay)
    return (level * np.sin(2 * np.pi * np.cumsum(f) / SR) * e).astype(np.float32)


class Mix:
    def __init__(self, dur):
        self.n = int(dur * SR) + SR
        self.voice = np.zeros(self.n, np.float32)
        self.fx = np.zeros(self.n, np.float32)
        self.music = np.zeros(self.n, np.float32)

    def add(self, bus, t, x, gain=1.0):
        i = int(t * SR)
        if i >= self.n:
            return
        x = x[: self.n - i]
        getattr(self, bus)[i: i + len(x)] += x * gain

    def render(self):
        # duck music under voices
        v = np.abs(self.voice)
        k = int(0.12 * SR)
        envv = np.convolve(v, np.ones(k) / k, mode='same')
        duck = 1.0 - 0.7 * np.clip(envv / 0.05, 0, 1)
        out = self.voice * 1.0 + self.fx * 0.8 + self.music * duck * 0.5
        peak = np.abs(out).max()
        return (out / peak * 0.89 if peak > 0.89 else out).astype(np.float32)


# ----------------------------------------------------------------------------- captions
def display_text(s):
    for a, b in DISPLAY_SUBS:
        s = re.sub(a, b, s, flags=re.I)
    return s


def chunks_of(text):
    words = text.split()
    out, cur = [], []
    for w in words:
        if cur and (len(cur) >= 3 or len(' '.join(cur + [w])) > 14):
            out.append(cur); cur = []
        cur.append(w)
        if re.search(r'[.!?,;…]$|\.\.\.$', w):
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    return [' '.join(c) for c in out]


def norm(w):
    return re.sub(r"[^a-z0-9:',]", '', w.lower()).strip("',")


# ----------------------------------------------------------------------------- drawing
_fonts = {}


def font(size, italic=False, path=None):
    key = (size, italic, path)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(path or (FONT_I if italic else FONT), size)
    return _fonts[key]


def draw_text_center(d, cx, cy, text, size, fill, stroke=10, italic=False, shadow=True, words_colors=None):
    f = font(size, italic)
    if words_colors is None:
        words_colors = [(text, fill)]
    total = sum(d.textlength(w + ' ', font=f) for w, _ in words_colors) - d.textlength(' ', font=f)
    x = cx - total / 2
    for w, col in words_colors:
        if shadow:
            d.text((x + 5, cy - size * 0.62 + 6), w, font=f, fill=(0, 0, 0, 128), stroke_width=stroke, stroke_fill=(0, 0, 0, 128))
        d.text((x, cy - size * 0.62), w, font=f, fill=col, stroke_width=stroke, stroke_fill=(0, 0, 0))
        x += d.textlength(w + ' ', font=f)


def ease(p):
    p = max(0.0, min(1.0, p))
    return p * p * (3 - 2 * p)


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('episode_dir')
    ap.add_argument('--narrator', default=None, help='Kokoro voice for the narrator, e.g. am_puck')
    ap.add_argument('--out', default=None)
    ap.add_argument('--clips', action='store_true', help='build the final video from the rendered clips in edit/timeline.json')
    a = ap.parse_args()
    ep = Path(a.episode_dir)
    data = json.loads((ep / 'beats.json').read_text())
    beats = data['beats']
    total = beats[-1]['end']
    sb = ep / 'storyboard'
    if a.narrator:
        VOICES['NARRATOR'] = (a.narrator, VOICES['NARRATOR'][1], None)

    # ------------------------------------------------ voices, fitted to their beats
    tts = TTS()
    lines_dir = ep / 'audio' / 'lines'
    mix = Mix(total)
    spoken = []  # (beat, t0, t1, speaker)
    for b in beats:
        if not b['narration'].strip():
            continue
        m = re.match(r'VOICE: ([A-Z-]+)', b['sfx'])
        spk = m.group(1) if m else 'NARRATOR'
        voice, speed, fx = VOICES.get(spk, VOICES['NARRATOR'])
        room = b['end'] - b['start'] - 0.08
        x = tts.say(b['narration'], voice, speed)
        if len(x) / SR > room:  # bisect for the SLOWEST speed that still fits the beat (natural delivery)
            lo, hi = speed, 1.6
            for _ in range(6):
                mid = round((lo + hi) / 2, 3)
                if len(tts.say(b['narration'], voice, mid)) / SR > room:
                    lo = mid
                else:
                    hi = mid
            speed = hi
            x = tts.say(b['narration'], voice, speed)
        if len(x) / SR > room:  # last resort: time-stretch
            x = ffmpeg_filter(x, SR, f'atempo={min(2.0, len(x) / SR / room):.4f}')
        x = apply_fx(x, fx)
        t0 = b['start'] + 0.03
        mix.add('voice', t0, x, 1.0 if spk != 'INSIDE-MOM' else 1.1)
        lines_dir.mkdir(parents=True, exist_ok=True)
        sf.write(lines_dir / f"{b['id']}_{spk}.wav", x, SR)
        spoken.append((b, t0, t0 + len(x) / SR, spk))
        print(f"{b['id']} {spk:10s} {voice} x{speed:.2f} {len(x) / SR:.2f}s / {b['end'] - b['start']:.2f}s")

    (lines_dir / 'manifest.json').write_text(json.dumps([  # where every line sits on the timeline (align_words.py reads this)
        {'beat': b['id'], 'speaker': spk, 'file': f"{b['id']}_{spk}.wav", 't0': round(t0, 4), 't1': round(t1, 4), 'text': b['narration']}
        for b, t0, t1, spk in spoken], indent=1))

    # ------------------------------------------------ sound design (synth placeholders, SCRIPT.md section 6)
    for t, lvl, sub in [(0.0, 0.3, False), (0.5, 0.3, False), (1.45, 1.0, True), (14.9, 1.0, True), (15.45, 1.0, True),
                        (16.55, 1.0, True), (36.0, 1.0, True), (36.55, 1.0, True)]:
        mix.add('fx', t, knock(lvl, sub))
    ck = knock(1.0, True, dry=True)  # the closet knock: drier, closer, louder + slat rattle + sub ring
    mix.add('fx', 49.7, ck, 1.25)
    mix.add('fx', 49.72, ffmpeg_filter(noise(0.35) * env(int(0.35 * SR), 0.001, 0.08), SR, 'bandpass=f=3000:w=2500') * 0.4)
    mix.add('fx', 49.7, tone(45, 1.4, 0.6, 0.7))
    hum = (0.5 * np.sin(2 * np.pi * 60 * np.arange(int(45.3 * SR)) / SR) + 0.3 * np.sin(2 * np.pi * 120 * np.arange(int(45.3 * SR)) / SR)).astype(np.float32)
    mix.add('fx', 3.2, hum * np.minimum(1, np.arange(len(hum)) / (0.5 * SR)), 0.035)  # fridge hum, cuts at 48.5
    for t in np.arange(31.9, 36.0, 0.75):
        mix.add('fx', t, thump(55, 0.35)); mix.add('fx', t + 0.22, thump(50, 0.25))
    for t in np.arange(51.9, 54.0, 0.45):
        mix.add('fx', t, thump(55, 0.45)); mix.add('fx', t + 0.17, thump(50, 0.3))
    for t in np.arange(54.5, 58.5, 1.0):
        mix.add('fx', t, thump(50, 0.5, 0.2))
    mix.add('fx', 14.6, ffmpeg_filter(noise(0.05) * env(int(0.05 * SR), 0.0005, 0.004), SR, 'highpass=f=2500') * 0.5)  # clock tick
    mix.add('fx', 39.3, ffmpeg_filter(noise(0.04) * env(int(0.04 * SR), 0.0005, 0.003), SR, 'highpass=f=1500') * 0.6)  # light switch
    mix.add('fx', 20.75, ffmpeg_filter(noise(0.5) * np.hanning(int(0.5 * SR)), SR, 'bandpass=f=900:w=1400') * 0.5)  # whoosh
    mix.add('fx', 20.95, thump(70, 0.8, 0.1))  # body thud
    mix.add('fx', 22.6, sweep(500, 300, 0.12, 0.25, 0.05)); mix.add('fx', 22.82, sweep(450, 280, 0.1, 0.18, 0.04))  # sandals
    mix.add('fx', 27.5, sweep(240, 110, 0.45, 0.35, 0.3))  # bwomp
    mix.add('fx', 41.0, sweep(180, 100, 0.35, 0.2, 0.25))  # womp
    mix.add('fx', 31.55, ffmpeg_filter(noise(0.3) * env(int(0.3 * SR), 0.01, 0.1), SR, 'bandpass=f=1200:w=800') * 0.3)  # scratch-ish
    mix.add('fx', 50.4, tone(2400, 0.2, 0.05, 0.12))  # brass tick
    # stinger: screech + boom
    st = sum(tone(f, 2.5, 0.8, 0.12) for f in (1480, 1568, 1661, 1760)) + noise(2.5) * env(int(2.5 * SR), 0.005, 0.4) * 0.08
    mix.add('fx', 54.0, st.astype(np.float32)); mix.add('fx', 54.0, tone(40, 2.0, 0.9, 0.9))
    # music beds
    def drone(dur, base=55):
        t = np.arange(int(dur * SR)) / SR
        x = 0.4 * np.sin(2 * np.pi * base * t) + 0.3 * np.sin(2 * np.pi * base * 1.007 * t) + 0.2 * np.sin(2 * np.pi * base * 1.5 * t)
        x *= 0.7 + 0.3 * np.sin(2 * np.pi * 0.25 * t)
        fade = np.minimum(1, np.minimum(t / 0.5, (dur - t) / 0.5))
        return (x * fade).astype(np.float32)
    mix.add('music', 0.0, drone(9.8), 0.5); mix.add('music', 20.8, drone(15.2), 0.5); mix.add('music', 54.4, drone(4.1, 41), 0.6)
    for i, t in enumerate(np.arange(9.8, 14.6, 60 / 140 / 2)):  # goofy bounce for Brody's intro
        f = [196, 0, 247, 196, 294, 0, 247, 220][i % 8]
        if f:
            mix.add('music', t, tone(f, 0.25, 0.08, 0.35))
    trem = sum(tone(f, 4.2, 10, 0.08) for f in (440, 466, 523)) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 12 * np.arange(int(4.2 * SR)) / SR)))
    mix.add('music', 16.6, trem.astype(np.float32))  # panic strings
    mix.add('music', 41.9, sweep(300, 1100, 6.6, 0.05))  # thin riser, then silence 48.5-49.7
    tr2 = sum(tone(f, 2.1, 10, 0.07) for f in (659, 698)) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 14 * np.arange(int(2.1 * SR)) / SR)))
    mix.add('music', 51.9, tr2.astype(np.float32))

    audio = mix.render()[: int(total * SR)]
    final_dir = ep / 'final'
    if a.clips:
        final_dir.mkdir(exist_ok=True)
    wav = (final_dir / 'mix.wav') if a.clips else (sb / 'animatic-audio.wav')
    sf.write(wav, audio, SR)
    sf.write(ep / 'audio' / 'voice-track.wav', mix.voice[: int(total * SR)], SR)  # all voices placed on the timeline

    # ------------------------------------------------ captions (timed to the real voice clips)
    caps = []  # (t0, t1, text, style, emph)
    for b, t0, t1, spk in spoken:
        if b['id'] == 'B25':  # the rule-eight overlay is the caption
            continue
        txt = display_text(b['narration'])
        ch = chunks_of(txt)
        weights = [len(c) + 2 for c in ch]
        t = t0
        for c, wgt in zip(ch, weights):
            d = (t1 - t0) * wgt / sum(weights)
            caps.append((t, t + d, c, spk, set(map(norm, b['emphasis'])) | {norm(display_text(e)) for e in b['emphasis']}))
            t += d
    sound_caps = [(0.0, 0.45, 'KNOCK.'), (0.5, 0.95, 'KNOCK.'), (14.9, 15.35, 'KNOCK.'), (15.45, 15.9, 'KNOCK.'),
                  (16.55, 16.6, 'KNOCK.'), (36.0, 36.45, 'KNOCK.'), (36.55, 37.0, 'KNOCK.'), (49.7, 50.2, 'KNOCK.')]
    shakes = [t for t, _, _ in sound_caps] + [1.45, 20.95, 18.4]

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
                dd = ImageDraw.Draw(im)
                draw_text_center(dd, W / 2, H / 2, shot, 160, (90, 100, 120), stroke=0, shadow=False)
                cache[key] = im
            else:
                cache[key] = Image.open(f).convert('RGB').resize((W, H))
        return cache[key]

    # pre-render the rules note overlay (tracked onto the blank fridge paper in S04)
    def rules_panel(circle2, pulse8):
        pw, ph = 900, 980
        im = Image.new('RGBA', (pw, ph), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((0, 0, pw, ph), 18, fill=(233, 220, 168, 235))
        for y in range(120, ph, 52):
            d.line((0, y, pw, y), fill=(120, 140, 180, 110), width=2)
        d.text((pw - 110, 30), '- H.', font=font(44, path=FONT_HAND), fill=(30, 30, 40))
        fh = font(33, path=FONT_HAND)
        y = 110
        for i, r in enumerate(RULES):
            col = (200, 30, 30) if (i == 7 and pulse8) else (25, 25, 35)
            lines, cur = [], ''
            for w in r.split():
                if d.textlength(cur + ' ' + w, font=fh) > pw - 90:
                    lines.append(cur); cur = w
                else:
                    cur = (cur + ' ' + w).strip()
            lines.append(cur)
            if i == 1 and circle2:
                d.ellipse((24, y - 12, pw - 20, y + 52 * len(lines) + 4), outline=(220, 20, 20), width=6)
            for ln in lines:
                d.text((48 + i % 2 * 3, y), ln, font=fh, fill=col)
                y += 52
            y += 6
        return im.rotate(2.5, expand=True, resample=Image.BICUBIC)

    panels = {k: rules_panel(*k) for k in [(False, False), (True, False), (False, True)]}

    # ------------------------------------------------ rendered clips (--clips): one decoder per timeline segment
    clip_segs, readers, freeze_cache = {}, {}, {}
    if a.clips:
        tl = json.loads((ep / 'edit' / 'timeline.json').read_text())
        clip_segs = {round(s_['start'], 3): s_ for s_ in tl['segments']}
        FREEZE_FOCUS = tuple(tl.get('freeze_focus', (0.5, 0.55)))

    class ClipReader:
        def __init__(self, path, frames):
            if not Path(path).exists():
                raise SystemExit(f'missing clip {path}: render it with tools/storyboard/animate.js (see edit/timeline.json)')
            self.p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                                       '-s', f'{W}x{H}', '-'], stdout=subprocess.PIPE)
            self.last, self.n, self.want = None, 0, frames

        def next(self):
            buf = self.p.stdout.read(W * H * 3)
            if len(buf) == W * H * 3:
                self.last = Image.frombytes('RGB', (W, H), buf); self.n += 1
            elif self.last is None:
                raise SystemExit('empty clip')
            return self.last

    def clip_frame(seg):
        key = round(seg['start'], 3)
        if key not in readers:
            cs = clip_segs[key]
            readers[key] = ClipReader(ep / cs['clip'], cs['frames'])
        return readers[key].next()

    def freeze_frame():  # the last frame of the clip that plays right before the freeze
        if 'img' not in freeze_cache:
            prev = max((s_ for s_ in clip_segs.values() if not s_.get('frozen')), key=lambda s_: s_['start'])
            p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-sseof', '-0.2', '-i', str(ep / prev['clip']), '-f', 'rawvideo',
                                '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-'], capture_output=True, check=True).stdout
            freeze_cache['img'] = Image.frombytes('RGB', (W, H), p[-W * H * 3:])
        return freeze_cache['img']

    slug = re.sub(r'[^a-z0-9]+', '-', str(data.get('series', 'episode')).lower().replace("'", '')).strip('-') + f"-ep{int(data.get('episode', 1)):02d}"
    out = Path(a.out) if a.out else ((final_dir / f'{slug}.mp4') if a.clips else sb / 'animatic.mp4')
    proc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                             '-i', '-', '-i', str(wav), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '11M', '-bufsize', '22M',
                             '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
                             '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(out)], stdin=subprocess.PIPE)
    nframes = int(round(total * FPS))
    for fi in range(nframes):
        t = fi / FPS
        seg = next(s for s in segs if s['start'] - 1e-6 <= t < s['end'] + 1e-6)
        p = (t - seg['start']) / max(1e-6, seg['end'] - seg['start'])
        if seg['frozen']:  # freeze on S20's last frame
            base = freeze_frame() if a.clips else (frame_img(seg['shot'], 'end') or frame_img(seg['shot'], 'start'))
            zoom = 1.0 + 0.2 * ease((t - 54.0) / 0.6)
            focus = FREEZE_FOCUS if a.clips else (0.5, 0.55)
        elif a.clips:  # real motion comes from the clip; only the edit's snap punch-ins are added here
            base = clip_frame(seg)
            zoom, focus = 1.0, (0.5, 0.5)
            if 8.3 <= t < 9.8:  # snap punch-in onto the torn edge of the note
                zoom, focus = 1.25, (0.5, 0.68)
            if 48.4 <= t < 48.7:
                zoom = 1.08
        else:
            a0 = frame_img(seg['shot'], 'start')
            a1 = frame_img(seg['shot'], 'end')
            base = Image.blend(a0, a1, ease((p - 0.25) / 0.6)) if a1 is not None else a0
            zoom = 1.0 + 0.06 * p
            focus = (0.5, 0.5)
            if 8.3 <= t < 9.8:  # snap punch-in onto the torn edge of the note
                zoom, focus = 1.25, (0.5, 0.68)
            if 48.4 <= t < 48.7:
                zoom = 1.08
        sx = sy = 0
        for kt in shakes:
            if 0 <= t - kt < 0.25:
                amp = 14 * (1 - (t - kt) / 0.25)
                sx, sy = int(amp * math.sin(fi * 2.1)), int(amp * math.cos(fi * 1.7))
        cw, chh = W / zoom, H / zoom
        cx, cy = focus[0] * W + sx, focus[1] * H + sy
        x0 = min(max(0, cx - cw / 2), W - cw); y0 = min(max(0, cy - chh / 2), H - chh)
        img = base.crop((int(x0), int(y0), int(x0 + cw), int(y0 + chh))).resize((W, H), Image.BILINEAR)
        if seg['frozen']:  # red flash, then a red tint and vignette
            if t < 54.13:
                img = Image.blend(img, Image.new('RGB', (W, H), (200, 0, 0)), 0.6)
            else:
                img = Image.blend(img, Image.new('RGB', (W, H), (90, 0, 0)), 0.18)
        if 48.5 <= t < 49.7:  # dead silence: crush
            img = Image.blend(img, Image.new('RGB', (W, H), (0, 0, 0)), 0.25)
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        # --- overlays (SCRIPT.md section 4)
        if t < 1.45 or 14.6 <= t < 16.6:
            d.text((70, 262), '3:00 AM', font=font(56), fill=RED, stroke_width=6, stroke_fill=(0, 0, 0))
        if 12.5 <= t < 14.6:
            d.text((70, 262), '2:59 AM', font=font(56), fill=WHITE, stroke_width=6, stroke_fill=(0, 0, 0))
            d.rounded_rectangle((170, 760, 910, 1010), 28, fill=(20, 20, 26, 235), outline=(255, 120, 40), width=5)
            draw_text_center(d, W / 2, 840, 'SNACKSPRINT', 54, (255, 140, 40), stroke=0, shadow=False)
            draw_text_center(d, W / 2, 920, '40 PC NUGGETS', 50, WHITE, stroke=0, shadow=False)
            draw_text_center(d, W / 2, 985, 'ORDER PLACED 2:59 AM', 34, (170, 175, 190), stroke=0, shadow=False)
        if 1.45 <= t < 54.0:
            draw_text_center(d, W / 2, 210, "DON'T OPEN THE DOOR - PART 1", 38, WHITE, stroke=5, shadow=False)
        if 5.6 <= t < 9.8:
            pn = panels[(False, True)] if t >= 8.3 else (panels[(True, False)] if t >= 5.6 else panels[(False, False)])
            if t >= 8.3:
                pn = pn.resize((int(pn.width * 1.05), int(pn.height * 1.05)))
            ov.alpha_composite(pn, (int((W - pn.width) / 2), 270))
        if 9.8 <= t < 12.5:
            # name tag beside Brody's head (S05 framing), with a little arrow pointing at him
            d.rounded_rectangle((760, 330, 1060, 470), 20, fill=(0, 0, 0, 200))
            d.polygon([(760, 380), (728, 400), (760, 420)], fill=(0, 0, 0, 200))
            draw_text_center(d, 910, 372, 'BRODY', 40, GREEN, stroke=0, shadow=False)
            draw_text_center(d, 910, 428, 'SURVIVAL SKILLS: 0', 30, GREEN, stroke=0, shadow=False)
        if 18.4 <= t < 19.7:
            s = 1.6 - 0.6 * ease((t - 18.4) / 0.12)
            stamp = Image.new('RGBA', (900, 260), (0, 0, 0, 0)); sd = ImageDraw.Draw(stamp)
            sd.rounded_rectangle((10, 10, 890, 250), 20, outline=RED, width=14)
            draw_text_center(sd, 450, 140, 'RULE 2: BROKEN', 96, RED, stroke=0, shadow=False)
            stamp = stamp.rotate(-8, expand=True).resize((int(stamp.width * s * 0.9), int(stamp.height * s * 0.9)))
            ov.alpha_composite(stamp, (int((W - stamp.width) / 2), int(760 - stamp.height / 2)))
        if 19.7 <= t < 54.0:
            d.text((W - 410, 270), 'RULES BROKEN: 1', font=font(40), fill=RED, stroke_width=5, stroke_fill=(0, 0, 0))
        if 19.7 <= t < 20.8:
            d.text((W - 330, 1010), "DON'T.", font=font(70), fill=RED, stroke_width=7, stroke_fill=(0, 0, 0))
        if 51.9 <= t < 54.0:
            d.text((W - 420, 1010), 'BRODY NO.', font=font(64), fill=RED, stroke_width=7, stroke_fill=(0, 0, 0))
        if 36.0 <= t < 50.2:
            filled = (1 if t < 36.55 else 2) + (1 if t >= 49.7 else 0)
            for i in range(3):
                x = W / 2 + (i - 1) * 90
                if i < filled:
                    d.ellipse((x - 26, 300, x + 26, 352), fill=RED if i == 2 else WHITE, outline=(0, 0, 0), width=4)
                else:
                    d.ellipse((x - 26, 300, x + 26, 352), outline=WHITE, width=6)
        if 46.4 <= t < 48.7:  # rule eight, built word by word with the whisper
            parts = [(46.4, '8. IF THE KNOCKING STOPS...', WHITE), (47.5, "IT'S ALREADY", WHITE), (48.1, 'INSIDE.', RED)]
            y = 820
            for tt, txt, col in parts:
                if t >= tt:
                    sz = 92 if txt == 'INSIDE.' else 66
                    if txt == 'INSIDE.':
                        sz = int(sz * (1.25 - 0.25 * ease((t - tt) / 0.15)))
                    draw_text_center(d, W / 2, y, txt, sz, col, stroke=10)
                y += 120
        for (a0_, a1_, txt) in sound_caps:
            if a0_ <= t < max(a1_, a0_ + 0.4):
                big = 150 if a0_ == 49.7 else 120
                draw_text_center(d, W / 2 + sx, 940 + sy, txt, big, RED, stroke=12)
        if t >= 54.0:  # CTA card
            pulse = 1.0 + 0.04 * math.sin((t - 54.0) * 6)
            pop = min(1.0, 0.6 + 0.4 * ease((t - 54.0) / 0.15))
            sz = int(118 * pulse * pop)
            d.rounded_rectangle((90, 1040, 990, 1390), 40, fill=(0, 0, 0, 170))
            draw_text_center(d, W / 2, 1150, '1K LIKES', sz, YELLOW, stroke=12)
            draw_text_center(d, W / 2, 1300, '= PART 2', sz, WHITE, stroke=12)
        # --- spoken captions
        for (c0, c1, txt, spk, emph) in caps:
            if c0 <= t < c1:
                age = (t - c0) * FPS
                scale = 0.8 if age < 1 else (1.05 if age < 2.5 else 1.0)
                cy = 1360 if 5.6 <= t < 9.8 else 1210
                if t >= 54.0:
                    cy = 1560
                size = int(84 * scale * (0.9 if spk == 'INSIDE-MOM' else 1.0))
                wc = []
                for w in txt.upper().split():
                    n = norm(w)
                    if spk == 'BRODY':
                        col = GREEN
                    elif spk in ('DOOR-MOM', 'DOOR-BRODY'):
                        col = RED if n in ('door',) else PURPLE
                    elif spk == 'INSIDE-MOM':
                        col = RED
                    elif n in emph or n.rstrip("'s") in emph:
                        col = GREEN if n in GREEN_WORDS else (RED if n in RED_WORDS or n.rstrip("'s") in RED_WORDS else YELLOW)
                    else:
                        col = WHITE
                    wc.append((w, col))
                jitter = (int(3 * math.sin(fi * 3)), 0) if spk in ('DOOR-MOM', 'DOOR-BRODY') else (0, 0)
                draw_text_center(d, W / 2 + jitter[0], cy, txt.upper(), size, WHITE, stroke=11,
                                 italic=spk in ('DOOR-MOM', 'DOOR-BRODY', 'INSIDE-MOM'), words_colors=wc)
        frame = img.convert('RGBA'); frame.alpha_composite(ov)
        proc.stdin.write(frame.convert('RGB').tobytes())
        if fi % 150 == 0:
            print(f'frame {fi}/{nframes}', flush=True)
    proc.stdin.close(); proc.wait()
    print(f'wrote {out}')


if __name__ == '__main__':
    main()
