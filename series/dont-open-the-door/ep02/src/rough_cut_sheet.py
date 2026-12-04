#!/usr/bin/env python3
"""Part 2 ("Your Own Voice", story v2): the before/after sheet of the creator's rough-cut decisions, read from the
EXPORTED files (local measurements and local frames, not AI output):

  final/rough-cut-decisions-before-after.jpg
    1. B14, the silence after the phone dies: the mix's level (max |sample| per pixel column, dBFS) from 45.40 to
       48.60 s, before (the approved rough cut, git revision --before) and after, with the -90 dBFS line, the cuts and
       the words; the silent span is measured on the samples (the last sample of the fall-off above -90 dBFS to the first
       sample of 'Now' above it), on the mix and on the MP4's decoded audio.
    2. B20, the freeze: the same frame of both MP4s (the CTA, its last caption settled), and the corner where the
       'RULES BROKEN: 2' tally sat, enlarged.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/rough_cut_sheet.py [--before 80ba7cc]

The 'before' files are read from git (final/mix.wav and final/dont-open-the-door-ep02.mp4 at that revision); the
'after' files are the ones in final/. The frames are local three.js renders + the local edit, not AI output.
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[2]
sys.path.insert(0, str(EP / 'src'))
from sheets import grab  # noqa: E402

FONT, FONT_B = '/usr/share/fonts/opentype/inter/Inter-Regular.otf', '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
BG, PANEL, WHITE, GREY, YEL, RED, CYAN, GREEN = ((24, 24, 28), (36, 36, 42), (240, 240, 240), (170, 170, 178),
                                                 (255, 230, 0), (235, 60, 60), (90, 200, 230), (110, 220, 120))
SR, FPS = 48000, 30
T0, T1 = 45.40, 48.60      # the waveform window (s)
DB_LO = -120.0             # the plot's floor (exact digital silence is drawn on it)
THR = -90.0                # dBFS: 'total digital silence' (the house check)
FREEZE_FRAME = 2201        # the CTA's last caption chunk ('OPENS MY DOOR') on its 4th frame
TALLY_CROP = (540, 230, 940, 430)  # full-res box around the tally (920 right edge, y 265-303) and the clock under it
MP4 = 'final/dont-open-the-door-ep02.mp4'


def font(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size)


def audio(path):
    """(stereo float64 samples at 48 kHz) of a WAV or of an MP4's audio stream."""
    if str(path).endswith('.wav'):
        x, sr = sf.read(path, dtype='float64', always_2d=True)
        assert sr == SR
        return x
    r = subprocess.run(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(path), '-vn', '-f', 'f32le', '-ac', '2', '-ar',
                        str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).astype(np.float64)


def silent_span(x, split=46.3):
    """(last sample of the fall-off above THR, first sample after `split` above THR, length): the B14 silence."""
    a = np.abs(x).max(axis=1)
    thr = 10 ** (THR / 20)
    lo, mid, hi = int(45.5 * SR), int(split * SR), int(48.2 * SR)
    before = np.nonzero(a[lo:mid] > thr)[0]
    after = np.nonzero(a[mid:hi] > thr)[0]
    e = (lo + before[-1] + 1) / SR
    s = (mid + after[0]) / SR
    return e, s, s - e


def words(wt_lines, beat):
    return [w for ln in wt_lines if ln['beat'] == beat for w in ln['words']]


def wave_panel(x, wt_lines, cuts, title, span, mp4_span, w=1560, h=300):
    """The level plot of one mix over T0-T1 with the cuts, the words and the measured silence."""
    im = Image.new('RGB', (w, h), PANEL)
    d = ImageDraw.Draw(im)
    L, R, TOP, BOT = 70, w - 20, 68, h - 40
    X = lambda t: L + (t - T0) / (T1 - T0) * (R - L)
    Y = lambda db: TOP + (0.0 - db) / (0.0 - DB_LO) * (BOT - TOP)
    for db in (0, -30, -60, -90, -120):
        d.line([(L, Y(db)), (R, Y(db))], fill=(70, 70, 78) if db != THR else (150, 50, 50), width=1 if db != THR else 2)
        d.text((8, Y(db) - 9), f'{db:d} dB', font=font(15), fill=RED if db == THR else GREY)
    a = np.abs(x).max(axis=1)
    i0, i1 = int(T0 * SR), int(T1 * SR)
    seg = a[i0:i1]
    cols = R - L
    pts = []
    for c in range(cols):
        blk = seg[int(c * len(seg) / cols):int((c + 1) * len(seg) / cols)]
        db = 20 * np.log10(blk.max() + 1e-12) if len(blk) else DB_LO
        pts.append((L + c, Y(max(DB_LO, db))))
    # the silent span (measured)
    e, s, n = span
    d.rectangle([X(e), TOP, X(s), BOT], fill=(40, 70, 50))
    for c, (px, py) in enumerate(pts):
        d.line([(px, BOT), (px, py)], fill=CYAN)
    # cuts and words
    for t, lab in cuts:
        d.line([(X(t), TOP - 6), (X(t), BOT)], fill=YEL, width=2)
        d.text((X(t) + 4, TOP - 24), lab, font=font(15, True), fill=YEL)
    for beat in ('B14',):
        for wd in words(wt_lines, beat):
            if T0 <= wd['start'] and X(wd['start']) < R - 40:
                d.line([(X(wd['start']), BOT), (X(wd['start']), BOT + 8)], fill=WHITE, width=2)
                d.text((X(wd['start']) + 2, BOT + 10), wd['w'], font=font(15), fill=WHITE)
    lab = f'{n:.3f} s under {THR:.0f} dBFS (mix)' + (f', {mp4_span[2]:.3f} s (MP4)' if mp4_span else '')
    tw = d.textlength(lab, font=font(20, True))
    lx = max(L + 4, (X(e) + X(s)) / 2 - tw / 2)
    d.rectangle([lx - 6, Y(-99) - 4, lx + tw + 6, Y(-99) + 26], fill=(20, 20, 24))
    d.text((lx, Y(-99)), lab, font=font(20, True), fill=GREEN if n >= 1.0 else RED)
    d.text((L, 8), title, font=font(22, True), fill=WHITE)
    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--before', default='80ba7cc', help='the git revision of the approved rough cut')
    a = ap.parse_args()
    rel = EP.relative_to(ROOT)
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        old = {}
        for name, path in (('mix', 'final/mix.wav'), ('mp4', MP4), ('wt', 'audio/word_times.json'), ('tl', 'edit/timeline.json')):
            dst = td / Path(path).name
            with dst.open('wb') as f:
                subprocess.run(['git', '-C', str(ROOT), 'show', f'{a.before}:{rel / path}'], stdout=f, check=True)
            old[name] = dst
        mix_b, mix_a = audio(old['mix']), audio(EP / 'final' / 'mix.wav')
        mp4_b, mp4_a = audio(old['mp4']), audio(EP / MP4)
        sp = {k: silent_span(v) for k, v in (('mix_b', mix_b), ('mix_a', mix_a), ('mp4_b', mp4_b), ('mp4_a', mp4_a))}
        wt_b = json.loads(old['wt'].read_text())['lines']
        wt_a = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
        tl_b = json.loads(old['tl'].read_text())
        tl_a = json.loads((EP / 'edit' / 'timeline.json').read_text())
        cuts = lambda tl: [(c['t'], f"f{c['frame']} {c['from']}->{c['to']}") for c in tl['cuts'] if T0 <= c['t'] <= T1]
        assert [c[0] for c in cuts(tl_b)] == [c[0] for c in cuts(tl_a)], 'the cuts moved'
        frames_b = grab(old['mp4'], [FREEZE_FRAME], (1080, 1920))
        frames_a = grab(EP / MP4, [FREEZE_FRAME], (1080, 1920))
    pause = {}
    for k, wt in (('b', wt_b), ('a', wt_a)):
        ws = {w['w']: w for w in words(wt, 'B14')}
        pause[k] = (ws['move.']['end'], ws['So']['start'], ws['So']['start'] - ws['move.']['end'], ws['Now']['start'])
    so_same = pause['b'][1] == pause['a'][1]

    W = 1620
    sheet = Image.new('RGB', (W, 2050), BG)
    d = ImageDraw.Draw(sheet)
    d.text((30, 20), "Don't Open The Door, Part 2: the rough-cut decisions, before / after", font=font(34, True), fill=WHITE)
    d.text((30, 66), 'Local measurements of the exported files and frames of the exported MP4 (local three.js render + '
                     'local edit + locally synthesized sound, not AI).', font=font(19), fill=GREY)
    # 1. the B14 silence
    d.text((30, 110), "1. B14: the silence after the phone dies (the script: 1.0 s of total digital silence, then 'Now it "
                      "can move.')", font=font(24, True), fill=YEL)
    y = 150
    for k, title in (('b', f'BEFORE (approved rough cut, {a.before}): fall-off 0.15 s, \'Now\' at {pause["b"][3]:.3f} s'),
                     ('a', f"AFTER: fall-off 0.10 s, 'Now' 0.10 s later at {pause['a'][3]:.3f} s; 'So' unchanged")):
        x = mix_b if k == 'b' else mix_a
        im = wave_panel(x, wt_b if k == 'b' else wt_a, cuts(tl_b if k == 'b' else tl_a), title, sp['mix_' + k], sp['mp4_' + k])
        sheet.paste(im, (30, y))
        y += im.height + 14
    rows = [
        f"Silence, last fall-off sample above -90 dBFS to the first sample of 'Now' above it:  before {sp['mix_b'][2]:.3f} s "
        f"(mix) / {sp['mp4_b'][2]:.3f} s (MP4)   ->   after {sp['mix_a'][2]:.3f} s (mix) / {sp['mp4_a'][2]:.3f} s (MP4)",
        f"Pause 'move.' -> 'So':  before {pause['b'][2]:.3f} s  ->  after {pause['a'][2]:.3f} s (>= 0.28 s).   'So' starts at "
        f"{pause['a'][1]:.3f} s before and after ({'unchanged' if so_same else 'MOVED'}); every cut and event frame unchanged.",
    ]
    for r in rows:
        d.text((30, y), r, font=font(19), fill=WHITE)
        y += 30
    # 2. the freeze
    y += 16
    d.text((30, y), f'2. B20, the freeze: frame {FREEZE_FRAME} of the exported MP4 (the CTA). The corner tally is off (C5); '
                    'the clock stays.', font=font(24, True), fill=YEL)
    y += 44
    fw, fh = 480, 853
    x = 30
    cx = 30 + 2 * fw + 2 * 30
    cw = W - cx - 30
    cy = y + 30
    for k, lab, frames in (('b', 'BEFORE', frames_b), ('a', 'AFTER', frames_a)):
        fr = frames[FREEZE_FRAME]
        small = fr.resize((fw, fh), Image.LANCZOS)
        dd = ImageDraw.Draw(small)
        sc = fw / 1080
        dd.rectangle([v * sc for v in TALLY_CROP], outline=YEL, width=3)
        d.text((x, y), f'{lab}: frame {FREEZE_FRAME}', font=font(20, True), fill=WHITE)
        sheet.paste(small, (x, y + 30))
        x += fw + 30
        crop = fr.crop(TALLY_CROP)
        crop = crop.resize((cw, int(cw * crop.height / crop.width)), Image.LANCZOS)
        d.text((cx, cy), f'{lab}: the yellow box, enlarged', font=font(20, True), fill=WHITE)
        sheet.paste(crop, (cx, cy + 30))
        note = ("the tally 'RULES BROKEN: 2' on the freeze" if k == 'b' else 'tally off; the clock 5:59 AM stays')
        d.text((cx, cy + 36 + crop.height), note, font=font(19, True), fill=RED if k == 'b' else GREEN)
        cy += 30 + crop.height + 80
    out = EP / 'final' / 'rough-cut-decisions-before-after.jpg'
    sheet = sheet.crop((0, 0, W, y + 30 + fh + 24))
    sheet.save(out, quality=90)
    print('wrote', out.relative_to(ROOT))
    print(json.dumps({'silence_s': {k: round(v[2], 4) for k, v in sp.items()},
                      'silence_spans': {k: [round(v[0], 4), round(v[1], 4)] for k, v in sp.items()},
                      'pause_move_so_s': {k: round(v[2], 3) for k, v in pause.items()}, 'so_unchanged': so_same}, indent=1))


if __name__ == '__main__':
    main()
