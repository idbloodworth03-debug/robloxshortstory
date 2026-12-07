#!/usr/bin/env python3
"""Part 4 (story v2, "Never Dark"): 'listen by measurement' after the check_sound checks pass. Local measurements of the
finished WAVs and of the build's own cue buffers (locally synthesized sound, not AI output):

  final/sound-stops.png    every scripted dead stop, zoomed: the three music hard cuts (the rising pulse on the door's
                           bell; the bright room tone on 'dark'; the very low pulse and the rising note at B15's start),
                           the two effect stops (the clock spin on the first phone buzz; the room tone, the panels' hum,
                           the dryer and the last slide step on the black), then the whole B16 silence (the black -> the
                           scare peak, exact digital zero marked) and the loop seam (the file's end butted against its
                           start). Each stop: a spectrogram of the stopped stem and of the mix, 120 ms before to 60 ms
                           after, the level above 5 kHz across it (a click is a jump there) and the fade as measured.
  final/sound_listen.json  the numbers: mix.wav's format; the rebuilt master against the file; every voice clip found in
                           the voice stem (sample lag against the manifest's t0, gain, residual); the measured fades (every
                           hard cut, and the head ramp and tail fade of every effect and music buffer); the stops; the B16
                           silence (the exact-zero run in mix.wav); the music stem after B15's start; the click scan at
                           every picture cut; the loop seam; the music on its events (the slow pulse's beats to 'hand' and
                           its 3 dB step, the rising pulse's beats onto the door, each music stop's silent gap, the very low
                           pulse's first beat on 'It's', the rising note's start on 'again' and its pitch either side of
                           'back'); the bulb buzz's changes ('raise', 'dim', 'alone': level and pitch against the design);
                           the dryer's continuity from the door to the black; every line's ducking depth, music and
                           effects under it, and its extended SII full range and through a phone band (300 Hz-8 kHz); the
                           scare against every other hit and every voice line ON THE MASTER (true peak, momentary 400 ms
                           and short-term 3 s loudness, full range and through a 250 Hz high-pass), the stinger under it;
                           the master limiter on each voice line; and a test AAC 320k encode's loudness and true peak.

The fades are measured, not read from the code: src/sound.py's build is run twice, as it is and with every fade the
mixer adds switched off (the hard cuts' fades, the 8 ms tail fade and 0.25 ms head ramp of every effect and music
buffer, the end-of-file fade), and each cue's gain curve is its placed audio divided by the unfaded one, sample by sample
(the cue alone, ducked as mixed; the two builds' cue scale matched over the cue's middle). A fade's length is the span
from the first sample under unity gain to the cue's end. The click scan at the picture cuts reads every stem and the mix
around each cut of edit/timeline.json: the level above 5 kHz (check_sound's click detector, 1 ms RMS) in the 0.5 ms before
to 2 ms after the cut against the 4-20 ms before it, and the largest sample step there against the stem's 99th-percentile
step; a cue, a scripted hit inside a cue (its 'hits_s') or a voice line starting on the cut is named (its onset is meant to
be there) and is not counted as a click.

Short-term loudness (3 s) of a hit that follows 1.0 s of digital silence is mostly that silence in the windows ending
just after it, so the scare's short-term loudness is the max over every 3 s window holding its first 0.45 s, and every
other hit's and line's windows leave out any window holding the scare's first 0.45 s. The film-wide form of the same
test: the loudest 3 s window of the whole film must hold the scare.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/sound_listen.py

Run after src/sound.py and tools/animatic/check_sound.py (it reads final/sound_check.json for the click scan at the
cue ends).
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
EP = HERE.parent
sys.path.insert(0, str(HERE))
import sound  # noqa: E402  (src/sound.py: its build(), for the measured fades and the cue buffers)
import sound_design as sd  # noqa: E402
from sound_design import SR, mono, n_, undb  # noqa: E402
import check_sound as C  # noqa: E402  (tools/animatic, on the path through sound)

FPS = 30
FRAME = 1 / FPS
FONT = '/usr/share/fonts/opentype/inter/Inter-Regular.otf'
FONT_B = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
INK, INK2, GRID, SURF = (25, 25, 25), (102, 102, 102), (225, 225, 225), (255, 255, 255)
SERIES = [(0x25, 0x7d, 0xe0), (0xf4, 0x72, 0x30)]  # categorical slots 1-2 (blue, orange)
ZERO = (0x1f, 0x9d, 0x6b)  # exact digital zero (green)
RAMP = ['#ffffff', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e']  # one hue, light -> dark
DB_LO, DB_HI = -120.0, -30.0  # spectrogram range (dBFS of a sine)
F_LO, F_HI = 40.0, 20000.0
HS = 54  # px: the strip under each spectrogram with the level above 5 kHz
PHONE_BAND = (300.0, 8000.0)  # Hz: a phone speaker's band for the phone-band SII


def font(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size)


def ramp_lut():
    stops = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in RAMP], float)
    x = np.linspace(0, 1, len(stops))
    u = np.linspace(0, 1, 256)
    return np.stack([np.interp(u, x, stops[:, c]) for c in range(3)], 1).astype(np.uint8)


LUT = ramp_lut()


def rms_db(x):
    return float(10 * np.log10(np.mean(np.square(x)) + 1e-24)) if len(x) else -240.0


def spectrogram(x, t0, t1, w, h, nfft=1024):
    """An RGB image (h x w) of x between t0 and t1 s: a Hann STFT, log frequency F_LO..F_HI, DB_LO..DB_HI."""
    win = np.hanning(nfft)
    pad = np.concatenate([np.zeros(nfft), x, np.zeros(nfft)])
    centers = np.linspace(t0, t1, w)
    idx = (centers * SR).astype(int) + nfft - nfft // 2
    frames = np.stack([pad[i:i + nfft] for i in idx], 1) * win[:, None]
    mag = np.abs(np.fft.rfft(frames, axis=0)) / (win.sum() / 2)
    db = 20 * np.log10(mag + 1e-12)
    f = np.fft.rfftfreq(nfft, 1 / SR)
    fy = F_LO * (F_HI / F_LO) ** (1 - (np.arange(h) + 0.5) / h)  # top row = F_HI
    img = np.stack([np.interp(fy, f, db[:, j]) for j in range(w)], 1)
    u = np.clip((img - DB_LO) / (DB_HI - DB_LO), 0, 1)
    return LUT[(u * 255).astype(int)]


def hf_trace(x, t0, t1, n):
    """Level above 5 kHz (1 ms RMS, dBFS) at n points between t0 and t1 (check_sound's click detector)."""
    a, b = max(0, int((t0 - 0.05) * SR)), min(len(x), int((t1 + 0.05) * SR))
    env = C.hf_env(x[a:b], SR)
    ts = np.linspace(t0, t1, n)
    return np.array([env[min(len(env) - 1, max(0, int(t * SR) - a))] for t in ts])


def panel(d, im, x0, y0, x, t0, t1, edges, w, h, title, zero_mask=None):
    """A spectrogram panel, and under it (its own axis) the level above 5 kHz; the stop(s) are dashed lines. zero_mask:
    a bool per pixel column drawn as a green bar under the strip (every sample in that column exactly 0)."""
    im.paste(Image.fromarray(spectrogram(x, t0, t1, w, h)), (x0, y0))
    d.rectangle([x0, y0, x0 + w, y0 + h], outline=GRID)
    for fq in (100, 1000, 5000, 10000):
        y = y0 + h * (1 - np.log(fq / F_LO) / np.log(F_HI / F_LO))
        d.line([x0 - 4, y, x0, y], fill=INK2)
        d.text((x0 - 6, y), f'{fq // 1000}k' if fq >= 1000 else str(fq), font=font(12), fill=INK2, anchor='rm')
    ys = y0 + h + 8  # the HF strip: -130..-20 dBFS
    lo, hi = -130.0, -20.0
    d.rectangle([x0, ys, x0 + w, ys + HS], outline=GRID)
    for lv in (-120, -70, -20):
        y = ys + HS - (lv - lo) / (hi - lo) * HS
        d.line([x0, y, x0 + w, y], fill=GRID)
        d.text((x0 - 6, y), str(lv), font=font(11), fill=INK2, anchor='rm')
    hf = hf_trace(x, t0, t1, w)
    yy = ys + HS - (np.clip(hf, lo, hi) - lo) / (hi - lo) * HS
    d.line(list(zip(x0 + np.arange(w), yy)), fill=SERIES[1], width=2)
    for edge in edges:
        xe = x0 + (edge - t0) / (t1 - t0) * w
        for y in range(int(y0), int(ys + HS), 8):
            d.line([xe, y, xe, min(ys + HS, y + 4)], fill=INK, width=1)
    if zero_mask is not None:
        for j in np.flatnonzero(zero_mask):
            d.line([x0 + j, ys + HS + 3, x0 + j, ys + HS + 9], fill=ZERO)
    step = 0.02 if t1 - t0 < 0.5 else 0.1
    for k in range(int(np.ceil(t0 / step)), int(np.floor(t1 / step)) + 1):
        xt = x0 + (k * step - t0) / (t1 - t0) * w
        d.line([xt, ys + HS, xt, ys + HS + 4], fill=INK2)
    if len(edges) == 1:
        d.text((x0 + w, ys + HS + 12), f'{int(round((t1 - edges[0]) * 1000))} ms after', font=font(12), fill=INK2, anchor='ra')
        d.text((x0, ys + HS + 12), f'{int(round((edges[0] - t0) * 1000))} ms before (ticks every 20 ms)', font=font(12), fill=INK2)
    else:
        d.text((x0, ys + HS + 12), f'{t0:.2f} s', font=font(12), fill=INK2)
        d.text((x0 + w, ys + HS + 12), f'{t1:.2f} s (ticks every 100 ms)', font=font(12), fill=INK2, anchor='ra')
    d.text((x0, y0 - 6), title, font=font(13, True), fill=INK, anchor='lb')


# ============================================================================ the fades, measured
def _gain(a, b, sl):
    """a / b over the slice sl where b is above 1e-4 of its max there: (sample indices, gains)."""
    idx = np.arange(len(a))[sl]
    bb = b[sl]
    if not len(bb) or not np.abs(bb).max() > 0:
        return idx[:0], np.zeros(0)
    ok = np.abs(bb) > 1e-4 * np.abs(bb).max()
    return idx[ok], a[sl][ok] / bb[ok]


def measure_fades():
    """Every effect and music cue's fades, measured: the build as it is against the same build with the mixer's fades
    off (the hard cuts' fade_out, the TAIL_FADE / HEAD_RAMP of every buffer, the end-of-file fade). The second build
    skips the master and the audibility scan (neither touches a cue buffer)."""
    R = sound.build()
    base = sound.Mixer
    saved = (sound.HARD_CUT_FADE, sound.TAIL_FADE, sound.HEAD_RAMP, sound.master, sd.audibility)

    class NoFade(base):
        def place(self, bus, t, x, name, **kw):
            if kw.get('end') is not None:
                kw['fade_out'] = 0.0
            return super().place(bus, t, x, name, **kw)
    try:
        sound.Mixer, sound.HARD_CUT_FADE, sound.TAIL_FADE, sound.HEAD_RAMP = NoFade, 1 / SR, 0.0, 0.0
        sound.master = lambda mix, EV: (mix, {})
        sd.audibility = lambda mx, mix, look=2.0: None
        R0 = sound.build()
    finally:
        sound.Mixer = base
        sound.HARD_CUT_FADE, sound.TAIL_FADE, sound.HEAD_RAMP, sound.master, sd.audibility = saved
    assert [c['id'] for c in R['mx'].cues] == [c['id'] for c in R0['mx'].cues], 'the two builds place different cues'
    rows = []
    for c, (name, bus, j0, y), (_, _, j00, y0) in zip(R['mx'].cues, R['mx'].keep, R0['mx'].keep):
        if bus == 'voice' or not len(y):
            continue
        assert j0 == j00 and len(y0) >= len(y), name
        n = len(y)
        a, b = mono(y), mono(y0[:n])
        mid = slice(n_(0.002), max(n_(0.002) + 1, n - n_(0.012)))
        k = float(np.dot(a[mid], b[mid]) / max(np.dot(b[mid], b[mid]), 1e-30))  # the builds' scale for this cue
        b = b * k
        # the tail: the last 30 ms
        idx, g = _gain(a, b, slice(max(0, n - n_(0.03)), n))
        under = idx[g < 1 - 1e-4]
        first = int(under[0]) if len(under) else n
        mid_i = first + (n - first) // 2
        near = idx[np.argmin(np.abs(idx - mid_i))] if len(idx) else None
        tail_db = rms_db(b[n - min(n, n_(0.01)):]) - 20 * np.log10(np.abs(b).max() + 1e-30)
        # the head: the first 2 ms
        hidx, hg = _gain(a, b, slice(0, min(n, n_(0.002))))
        hunder = hidx[hg < 1 - 1e-4]
        rows.append({'cue': name, 'stem': bus, 't': c['t'], 'end_s': round((j0 + n) / SR, 4), 'hard_end': c['hard_end'],
                     'tail_fade_samples': n - first + 1 if first < n else 0,
                     'tail_fade_ms': round((n - first + 1) / SR * 1000, 2) if first < n else 0.0,
                     'tail_gain_halfway': None if near is None or first >= n else round(float(np.interp(near, idx, g)), 3),
                     'tail_measurable': bool(len(idx) > 0),
                     'unfaded_last_10ms_db_re_cue_peak': round(float(tail_db), 1),
                     'last_sample': float(np.abs(y[-1]).max()),
                     'head_ramp_samples': int(hunder[-1]) + 2 if len(hunder) else 0,
                     'first_sample': float(np.abs(y[0]).max()), 'scale_between_builds': round(k, 6)})
    tail = {b_: round(float((len(R['mx'].bus[b_]) - 1 - np.flatnonzero(np.abs(R['mx'].bus[b_]).max(1) > 0)[-1]) / SR), 4)
            if np.abs(R['mx'].bus[b_]).max() > 0 else None for b_ in ('voice', 'fx', 'music')}
    return rows, tail, R


# ============================================================================ the stops sheet
def stop_names(EV):
    return {round(EV['door-open'] + sound.BELL_AT, 4): f"the bell (door-open + {sound.BELL_AT:.2f} s)",
            round(EV['screen-1'], 4): 'screen-1 (the first phone buzz)', round(EV['window-dark'], 4): "window-dark ('dark')",
            round(EV['empty-strip'], 4): "empty-strip (B15's start)", round(EV['black'], 4): 'black (B16)'}


def stop_rows(cues, EV):
    groups = []
    for c in sorted((c for c in cues if c.get('hard_end')), key=lambda c: c['end']):
        if groups and abs(groups[-1]['t'] - c['end']) < 0.002:
            groups[-1]['cues'].append(c)
        else:
            groups.append({'t': c['end'], 'cues': [c]})
    name = stop_names(EV)
    for g in groups:
        g['event'] = name.get(round(g['t'], 4), '')
    return groups


def stops_png(st, mixm, mix2, cues, chk, EV, out, fades_, b16, seam_):
    """The sheet: one row per scripted stop, then the B16 silence, then the loop seam."""
    groups = stop_rows(cues, EV)
    clicks = chk.get('clicks', [])
    W, H, LBL, GAP, ROW = 560, 130, 430, 70, 300
    nrows = len(groups) + 2
    im = Image.new('RGB', (LBL + 2 * W + GAP + 60, 150 + ROW * nrows + 30), SURF)
    d = ImageDraw.Draw(im)
    title = "Part 4 ('Never Dark'): every hard cut (music and effects), the B16 silence and the loop seam, measured"
    d.text((24, 22), title, font=font(21, True), fill=INK)
    d.text((24 + d.textlength(title, font=font(21, True)) + 12, 27),
           '(a local measurement of final/stems and final/mix.wav; locally synthesized sound, not AI)', font=font(14), fill=INK2)
    d.text((24, 56), 'Top of each panel: spectrogram 40 Hz-20 kHz (log), white = below -120 dBFS, darkest blue = -30 dBFS and up. Strip under it: '
           'level above 5 kHz (1 ms RMS, dBFS), the click detector. Dashed line: the stop.', font=font(14), fill=INK2)
    d.text((24, 78), 'A click would show as a vertical dark stripe and an orange spike on the dashed line; an 8 ms fade shows as a clean '
           'drop with no spike. (The STFT window is 21 ms, so energy smears about 10 ms across the line.)', font=font(14), fill=INK2)
    d.text((24, 100), 'Green bar under a strip: every sample in that pixel column of final/mix.wav is exactly 0 (true digital silence).',
           font=font(14), fill=INK2)
    rows = []
    for k, g in enumerate(groups):
        y0 = 150 + k * ROW
        t, stems = g['t'], sorted({c['stem'] for c in g['cues']})
        t0, t1 = t - 0.12, t + 0.06
        x = sum(st[b] for b in stems)
        i = int(round(t * SR))
        fm = [f for f in fades_ if f['hard_end'] and abs(f['end_s'] - t) < 0.002]
        r = {'t': round(t, 4), 'frame': round(t * FPS, 2), 'event': g['event'], 'stopped': [c['id'] for c in g['cues']], 'stems': stems,
             'music_hard_cut': stems == ['music'],
             'stem_rms_10ms_before_db': round(rms_db(x[i - 480:i]), 1), 'stem_rms_10ms_after_db': round(rms_db(x[i:i + 480]), 1),
             'mix_rms_10ms_before_db': round(rms_db(mixm[i - 480:i]), 1), 'mix_rms_10ms_after_db': round(rms_db(mixm[i:i + 480]), 1),
             'click_scan': [{k_: v for k_, v in c.items() if k_ in ('stem', 'edge', 'hf_db', 'hf_before_db', 'jump_db', 'click')}
                            for c in clicks if abs(c['t'] - t) < 0.002],
             'fades_measured': [{k_: f[k_] for k_ in ('cue', 'stem', 'tail_fade_ms', 'tail_gain_halfway', 'last_sample')} for f in fm]}
        r['starts_here'] = [c['id'] for c in cues if c['stem'] in stems and abs(c['t'] - t) < 0.002]
        rows.append(r)
        kind = 'MUSIC HARD CUT' if r['music_hard_cut'] else 'effects stop'
        d.text((24, y0 + 4), f"{t:.4f} s (f{t * FPS:.1f})  {kind}", font=font(18, True), fill=INK)
        d.text((24, y0 + 30), g['event'], font=font(14, True), fill=INK)
        yy = y0 + 52
        jumps = [c['jump_db'] for c in r['click_scan']]
        lines = [f"stem {'+'.join(stems)}: {r['stem_rms_10ms_before_db']:.0f} -> {max(-240, r['stem_rms_10ms_after_db']):.0f} dBFS",
                 f"mix: {r['mix_rms_10ms_before_db']:.0f} -> {max(-240, r['mix_rms_10ms_after_db']):.0f} dBFS (10 ms each side)",
                 f"HF jump at the stop: {max(jumps):+.1f} dB (click > +12)" if jumps else 'HF jump: not scanned (a new cue starts here)',
                 'fades measured (cue: length, gain halfway):']
        for f in fm:
            lines.append(f"  {f['cue'][:26]}: {f['tail_fade_ms']:.2f} ms, {f['tail_gain_halfway']:.2f}")
        if r['starts_here']:
            lines.append(f"starts on this frame: {', '.join(r['starts_here'])}")
        for ln in lines:
            d.text((24, yy), ln, font=font(13), fill=INK2)
            yy += 18
        xe = np.concatenate([x, np.zeros(int(0.2 * SR))])
        me = np.concatenate([mixm, np.zeros(int(0.2 * SR))])
        panel(d, im, LBL, y0 + 22, xe, t0, t1, [t], W, H, f"stopped stem: {' + '.join(stems)}")
        panel(d, im, LBL + W + GAP, y0 + 22, me, t0, t1, [t], W, H, 'the mix (final/mix.wav)')
    # ---- the B16 silence: the black -> the scare peak, the whole window
    y0 = 150 + len(groups) * ROW
    s0, s1 = b16['black_s'], b16['scare_s']
    t0, t1 = s0 - 0.12, s1 + 0.12
    cols = np.linspace(t0, t1, W + 1)
    zm = np.array([np.all(mix2[int(cols[j] * SR):max(int(cols[j] * SR) + 1, int(cols[j + 1] * SR))] == 0) for j in range(W)])
    d.text((24, y0 + 4), 'B16: total digital silence', font=font(18, True), fill=INK)
    lines = [f"every sound cut dead on the black ({s0:.3f} s, 8 ms fade:", "the room tone, the panels' hum, the dryer) to the",
             f"scare peak ({s1:.3f} s)", f"exact-zero run in mix.wav: {b16['zero_run_s'][0]:.5f} -> {b16['zero_run_s'][1]:.5f} s",
             f"= {b16['zero_run_s'][2]:.5f} s ({b16['zero_run_samples']} samples, all 0)", f"the script asks {b16['min_s']:.1f} s",
             f"fx and music stems exact 0 from the black: {b16['fx_and_music_zero_from_black']}"]
    yy = y0 + 32
    for ln in lines:
        d.text((24, yy), ln, font=font(13), fill=INK2)
        yy += 18
    me = np.concatenate([mixm, np.zeros(int(0.2 * SR))])
    panel(d, im, LBL, y0 + 22, me, t0, t1, [s0, s1], W, H, 'the mix (final/mix.wav), black -> scare-peak', zero_mask=zm)
    x0 = LBL + W + GAP  # its level, peak per pixel, on a dB axis
    d.rectangle([x0, y0 + 22, x0 + W, y0 + 22 + H + HS + 8], outline=GRID)
    lo, hi = -150.0, 0.0
    hh = H + HS + 8
    for lv in (-140, -90, -60, -30, 0):
        y = y0 + 22 + hh - (lv - lo) / (hi - lo) * hh
        d.line([x0, y, x0 + W, y], fill=GRID)
        d.text((x0 - 6, y), str(lv), font=font(11), fill=INK2, anchor='rm')
    lev = []
    for j in range(W):
        a_, b_ = int(cols[j] * SR), max(int(cols[j] * SR) + 1, int(cols[j + 1] * SR))
        p = np.max(np.abs(mix2[a_:b_]))
        lev.append(20 * np.log10(p) if p > 0 else -150.0)
    yy_ = y0 + 22 + hh - (np.clip(lev, lo, hi) - lo) / (hi - lo) * hh
    d.line(list(zip(x0 + np.arange(W), yy_)), fill=SERIES[0], width=2)
    for edge in (s0, s1):
        xe = x0 + (edge - t0) / (t1 - t0) * W
        for y in range(int(y0 + 22), int(y0 + 22 + hh), 8):
            d.line([xe, y, xe, y + 4], fill=INK, width=1)
    d.text((x0, y0 + 16), 'mix peak level per pixel (dBFS; -150 = exact zero)', font=font(13, True), fill=INK, anchor='lb')
    # ---- the loop seam
    y0 = 150 + (len(groups) + 1) * ROW
    n = int(0.12 * SR)
    xs = np.concatenate([mixm[-n:], mixm[:int(0.06 * SR)], np.zeros(int(0.2 * SR))])
    d.text((24, y0 + 4), 'the loop seam (end -> frame 0)', font=font(18, True), fill=INK)
    lines = ['last 0.12 s of the mix, then its first 0.06 s', f"last sample {seam_['last_sample']:.1e}, first {seam_['first_sample']:+.1e}",
             f"above 5 kHz: {seam_['hf_db_4_20ms_before_seam']:.0f} dBFS before the seam,", f"{seam_['hf_db_2ms_around_seam']:.0f} at it, "
             f"{seam_['hf_db_first_20ms']:.0f} in the first 20 ms:", 'the rise is frame 0\'s own sound starting',
             f"({', '.join(seam_['starts_on_frame_0'])})"]
    yy = y0 + 32
    for ln in lines:
        d.text((24, yy), ln, font=font(13), fill=INK2)
        yy += 18
    panel(d, im, LBL, y0 + 22, xs, 0.0, 0.18, [0.12], W, H, 'the mix: end of file | start of file')
    im.save(out)
    return rows


def seam(mixm, cues):
    n = int(0.5 * SR)
    x = np.concatenate([mixm[-n:], mixm[:n]])
    hf = hf_trace(x, 0.0, 1.0, 1001)
    return {'last_sample': float(mixm[-1]), 'first_sample': float(mixm[0]), 'step_at_seam': float(abs(mixm[0] - mixm[-1])),
            'end_rms_last_100ms_db': round(rms_db(mixm[-4800:]), 1), 'end_rms_last_8ms_db': round(rms_db(mixm[-384:]), 1),
            'start_rms_first_100ms_db': round(rms_db(mixm[:4800]), 1),
            'hf_db_2ms_around_seam': round(float(hf[496:505].max()), 1), 'hf_db_4_20ms_before_seam': round(float(hf[480:497].max()), 1),
            'hf_db_first_20ms': round(float(hf[500:521].max()), 1),
            'starts_on_frame_0': [c['id'] for c in cues if c['stem'] != 'voice' and c['t'] == 0.0]}


def cut_scan(st, mixm, tl, cues, man):
    """The click scan at every picture cut (each stem and the mix)."""
    rows = []
    for cut in tl['cuts']:
        t = cut['t']
        i = int(round(t * SR))
        r = {'t': t, 'cut': f"{cut['from']} > {cut['to']}", 'stems': {}}
        for name, x in list(st.items()) + [('mix', mixm)]:
            a, b = max(0, i - int(0.05 * SR)), min(len(x), i + int(0.05 * SR))
            seg = x[a:b]
            if not np.abs(seg).max() > 0:
                r['stems'][name] = {'silent': True}
                continue
            env = C.hf_env(seg, SR)
            at = lambda u: env[int(np.clip(i + u * SR - a, 0, len(env) - 1))]
            ref = float(np.max([at(-u / 1000) for u in range(4, 21)]))
            hit = float(np.max([at(u / 10000) for u in range(-5, 21)]))
            steps = np.abs(np.diff(seg))
            step_cut = float(steps[max(0, i - a - 24):i - a + 24].max())
            step_typ = float(np.percentile(steps, 99)) + 1e-12
            on = [c['id'] for c in cues if (c['stem'] == name or name == 'mix') and c['stem'] != 'voice' and -0.02 <= c['t'] - t <= 0.002]
            on += [f"{c['id']} (its hit at {h:.4f})" for c in cues if (c['stem'] == name or name == 'mix') and c['stem'] != 'voice'
                   for h in c.get('hits_s', []) if -0.02 <= h - t <= 0.002 and abs(h - c['t']) > 0.002]
            on += [f"line {m['beat']} s{m['sentence']} (t0 {m['t0']:.3f})" for m in man
                   if name in ('voice', 'mix') and -0.05 <= m['t0'] - t <= 0.025]  # (a line starting on the cut: its first word)
            r['stems'][name] = {'hf_before_db': round(ref, 1), 'hf_at_cut_db': round(hit, 1), 'hf_jump_db': round(hit - ref, 1),
                                'step_at_cut_vs_p99': round(step_cut / step_typ, 2), 'cue_starts_here': on,
                                'click': bool(hit - ref > 12 and hit > -90 and not on)}
        r['click'] = any(v.get('click') for v in r['stems'].values())
        rows.append(r)
    return rows


# ============================================================================ the scare against everything, on the master
def loudness_series(x, hpf=None):
    """Momentary (400 ms) and short-term (3 s) loudness every 100 ms (ffmpeg ebur128), optionally through a 4th-order
    high-pass (the phone test: 250 Hz). Returns (window end times, M, S)."""
    x = np.asarray(x, float)
    if hpf:
        x = sd.minphase(x, sd.hp(hpf, 4))
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-threads', '2', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
                        'ebur128=framelog=info', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    rows = re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-?inf|nan)\s+S:\s*(-?[\d.]+|-?inf|nan)', p.stderr.decode())
    v = lambda s: max(float(s), -120.0) if s not in ('-inf', 'inf', 'nan') else -120.0  # (silence: -inf or nan -> -120)
    return np.array([float(a) for a, _, _ in rows]), np.array([v(b) for _, b, _ in rows]), np.array([v(c) for _, _, c in rows])


def scare_vs_everything(mix2, cues, man, scare_t, stinger_id='freeze'):
    """On the master (final/mix.wav): every hit (every fx cue on a timeline event with a sharp attack: attack_ms <= 8)
    and every voice line: its true peak (4x oversampled) in its window (a hit: its first 0.5 s, clear of the next hit; a
    line: its clip), its max momentary loudness (the 400 ms windows ending 0.1-0.45 s after a hit / from 0.1 s after a
    line's start to 0.1 s after its end) and its max short-term loudness (3 s windows ending 0.1-3.0 s after a hit; over
    a line as for M), full range and through a 250 Hz high-pass. The scare must top every one of them on M and S (the E2
    test) and on true peak; the stinger (the freeze) must sit under it."""
    t, M, S = loudness_series(mix2)
    th, Mh, Sh = loudness_series(mix2, 250)
    tp = sd.oversampled_peak(mix2)
    hits = sorted([c for c in cues if c['stem'] == 'fx' and c['event'] and (c.get('attack_ms') or 99) <= 8], key=lambda c: c['t'])
    rows = []
    clear = lambda tt, span: (tt - span >= scare_t + 0.45) | (tt <= scare_t)  # a window (ending tt) clear of the scare's first 0.45 s
    for k, c in enumerate(hits):
        t0 = c['t']
        nxt = min([h['t'] for h in hits[k + 1:] if h['t'] > t0 + 0.02] + [t0 + 0.5])
        a, b = int(t0 * SR), int(min(nxt, t0 + 0.5) * SR)
        w, wh = (t >= t0 + 0.1) & (t <= t0 + 0.45), (th >= t0 + 0.1) & (th <= t0 + 0.45)
        if c['event'] == 'scare-peak':  # its short-term windows: every 3 s window holding its first 0.45 s
            ws, whs = (t >= t0 + 0.1) & (t <= t0 + 3.0), (th >= t0 + 0.1) & (th <= t0 + 3.0)
        else:
            ws, whs = (t >= t0 + 0.1) & (t <= t0 + 3.0) & clear(t, 3.0), (th >= t0 + 0.1) & (th <= t0 + 3.0) & clear(th, 3.0)
            w, wh = w & clear(t, 0.4), wh & clear(th, 0.4)
        if not w.any():
            continue
        vin = [f"{m['beat']} s{m['sentence']}" for m in man if m['t0'] < t0 + 0.5 and m['t1'] > t0]  # (lines heard with it)
        rows.append({'what': c['id'], 'kind': 'hit', 't': c['t'], 'voice_lines_in_window': vin,
                     'true_peak_dbtp': round(float(20 * np.log10(tp[a:b].max() + 1e-12)), 2),
                     'M_max': round(float(M[w].max()), 2), 'S_max': round(float(S[ws].max()), 2) if ws.any() else -120.0,
                     'hp250_M_max': round(float(Mh[wh].max()), 2), 'hp250_S_max': round(float(Sh[whs].max()), 2) if whs.any() else -120.0})
    for m in man:
        a, b = int(m['t0'] * SR), int(m['t1'] * SR)
        w = (t >= m['t0'] + 0.1) & (t <= m['t1'] + 0.1) & clear(t, 0.4)
        wh = (th >= m['t0'] + 0.1) & (th <= m['t1'] + 0.1) & clear(th, 0.4)
        ws = (t >= m['t0'] + 0.1) & (t <= max(m['t1'] + 0.1, m['t0'] + 3.0)) & clear(t, 3.0)
        whs = (th >= m['t0'] + 0.1) & (th <= max(m['t1'] + 0.1, m['t0'] + 3.0)) & clear(th, 3.0)
        if not w.any():
            continue
        rows.append({'what': f"line {m['beat']} s{m['sentence']} {m['speaker']}", 'kind': 'voice', 't': m['t0'],
                     'true_peak_dbtp': round(float(20 * np.log10(tp[a:b].max() + 1e-12)), 2),
                     'M_max': round(float(M[w].max()), 2), 'S_max': round(float(S[ws].max()), 2) if ws.any() else -120.0,
                     'hp250_M_max': round(float(Mh[wh].max()), 2), 'hp250_S_max': round(float(Sh[whs].max()), 2) if whs.any() else -120.0})
    sc = next(r for r in rows if r['what'] == 'scare-peak')
    others = [r for r in rows if r is not sc]
    out = {'scare': sc, 'rows': rows}
    film = {}
    for tag, tt, SS in (('S_full', t, S), ('S_hp250', th, Sh)):
        hold = (tt > scare_t) & (tt - 3.0 < scare_t + 0.45)
        i_c, i_o = np.argmax(np.where(hold, SS, -999)), np.argmax(np.where(~hold, SS, -999))
        film[tag] = {'scare_window_max': round(float(SS[i_c]), 2), 'scare_window_end_s': round(float(tt[i_c]), 2),
                     'loudest_other_window': round(float(SS[i_o]), 2), 'its_end_s': round(float(tt[i_o]), 2),
                     'margin_db': round(float(SS[i_c] - SS[i_o]), 2), 'loudest_3s_holds_the_scare': bool(SS[i_c] > SS[i_o])}
    ic = int(round(scare_t * SR))
    hold = np.zeros(len(tp), bool)
    hold[ic:ic + int(0.5 * SR)] = True
    film['true_peak'] = {'scare_dbtp': round(float(20 * np.log10(tp[hold].max())), 2), 'loudest_elsewhere_dbtp': round(float(20 * np.log10(tp[~hold].max())), 2),
                         'its_t_s': round(float(np.argmax(np.where(hold, 0, tp)) / SR), 3)}
    film['true_peak']['margin_db'] = round(film['true_peak']['scare_dbtp'] - film['true_peak']['loudest_elsewhere_dbtp'], 2)
    film['true_peak']['scare_is_loudest'] = film['true_peak']['margin_db'] > 0
    out['film'] = film
    for col in ('true_peak_dbtp', 'M_max', 'S_max', 'hp250_M_max', 'hp250_S_max'):
        nx = max(others, key=lambda r: r[col])
        nh = max((r for r in others if r['kind'] == 'hit'), key=lambda r: r[col])
        nc = max((r for r in others if r['kind'] == 'hit' and not r['voice_lines_in_window']), key=lambda r: r[col])
        out[col] = {'scare': sc[col], 'next_loudest': nx['what'], 'its_value': nx[col], 'margin_db': round(sc[col] - nx[col], 2),
                    'next_loudest_hit': nh['what'], 'its_voice_lines': nh['voice_lines_in_window'], 'hit_value': nh[col],
                    'margin_over_hits_db': round(sc[col] - nh[col], 2),
                    'next_loudest_hit_clear_of_voices': nc['what'], 'clear_hit_value': nc[col], 'margin_over_clear_hits_db': round(sc[col] - nc[col], 2),
                    'scare_is_loudest': sc[col] > nx[col] + 1e-9}
    stg = next((r for r in rows if r['what'] == stinger_id), None)
    if stg is not None:
        out['stinger'] = {'what': stinger_id, **{col: stg[col] for col in ('true_peak_dbtp', 'M_max', 'S_max', 'hp250_M_max')},
                          'under_the_scare_db': {col: round(sc[col] - stg[col], 2) for col in ('true_peak_dbtp', 'M_max', 'S_max', 'hp250_M_max')}}
        out['stinger']['under'] = all(v > 0 for v in out['stinger']['under_the_scare_db'].values())
    return out


def limiter_on_voices(st, mix2, gain_db, man):
    """The master's true-peak limiter on each voice line: pre = (voice + fx + music) * the master gain, against
    final/mix.wav; the gain reduction (dB) as 2 ms RMS blocks (max over the line, and the share of the line's samples
    under more than 0.5 dB of it), and the line's level change: RMS over its clip span and ffmpeg ebur128 integrated."""
    pre = (st['voice'] + st['fx'] + st['music']) * 10 ** (gain_db / 20)
    blk = int(0.002 * SR)
    rows = []
    for m in man:
        a, b = int(m['t0'] * SR), int(m['t1'] * SR)
        p, q = pre[a:b], mix2[a:b]
        k = (len(p) // blk) * blk
        pr = np.sqrt(np.mean(p[:k].reshape(-1, blk, 2) ** 2, axis=(1, 2)))
        qr = np.sqrt(np.mean(q[:k].reshape(-1, blk, 2) ** 2, axis=(1, 2)))
        ok = pr > 10 ** (-60 / 20)
        gr = 20 * np.log10(pr[ok] / np.maximum(qr[ok], 1e-12))
        li = sd.ebur128(np.concatenate([np.zeros((SR // 2, 2)), p, np.zeros((SR // 2, 2))]))['I']
        lo = sd.ebur128(np.concatenate([np.zeros((SR // 2, 2)), q, np.zeros((SR // 2, 2))]))['I']
        rows.append({'line': f"{m['beat']} s{m['sentence']} {m['speaker']}", 'max_gr_db': round(float(gr.max()), 2),
                     'share_over_0p5db': round(float(np.mean(gr > 0.5)), 3), 'lufs_before_limiter': li, 'lufs_after': lo,
                     'loudness_change_lu': round(lo - li, 2),
                     'rms_change_db': round(float(10 * np.log10(np.mean(q ** 2) / max(np.mean(p ** 2), 1e-20))), 2)})
    return rows


def aac_test(mix_path):
    """A test AAC encode of final/mix.wav as the export will make it (ffmpeg aac, 320 kb/s, 48 kHz stereo) in a temp
    folder: its loudness and true peak (the brief: <= -1.5 dBTP in the MP4)."""
    with tempfile.TemporaryDirectory() as tdir:
        f = Path(tdir) / 'mix-aac-test.m4a'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-threads', '2', '-i', str(mix_path), '-c:a', 'aac', '-b:a', '320k', '-ar', '48000',
                        '-ac', '2', str(f)], check=True)
        r = C.ebur128_file(f)
    return {'how': 'ffmpeg -c:a aac -b:a 320k -ar 48000 -ac 2 (the export settings), measured with ffmpeg ebur128', **r,
            'tp_max_mp4': sound.TP_MAX_MP4, 'ok': r['TP_dBTP'] <= sound.TP_MAX_MP4 + 1e-9}


# ============================================================================ Part 4's own measurements
def cue_buf(R, name):
    """(cue entry, first sample, placed audio) of the cue called `name` in the build R."""
    for c, (nm, bus, j0, y) in zip(R['mx'].cues, R['mx'].keep):
        if nm == name:
            return c, j0, y
    raise KeyError(name)


def on_timeline(R, name, unduck=True):
    """The cue alone (mono), on a full-length timeline; with its ducking under the voices divided out (unduck: the
    cue as synthesized and levelled, before the voices push it down)."""
    c, j0, y = cue_buf(R, name)
    x = mono(y).copy()
    if unduck and c['duck_db']:
        x = x / undb(-c['duck_db'] * R['mx'].duck[j0:j0 + len(x)])
    z = np.zeros(R['mx'].n)
    z[j0:j0 + len(x)] = x
    return c, z


def env_db(x, win=0.010):
    """RMS envelope in dBFS (win s centred boxes), one value per sample."""
    k = max(1, n_(win))
    c = np.concatenate([[0.0], np.cumsum(np.square(x))])
    i = np.arange(len(x))
    lo, hi = np.clip(i - k // 2, 0, len(x)), np.clip(i + k - k // 2, 0, len(x))
    return 10 * np.log10((c[hi] - c[lo]) / np.maximum(hi - lo, 1) + 1e-24)


def f0_peak(x, t0, t1, lo, hi):
    """The strongest spectral peak between lo and hi Hz in x[t0:t1] (Hann window, zero-padded FFT, parabolic
    interpolation on the log magnitude), Hz."""
    seg = x[n_(t0):n_(t1)]
    N = 1 << 20
    X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), N))
    f = np.fft.rfftfreq(N, 1 / SR)
    band = np.flatnonzero((f >= lo) & (f <= hi))
    i = band[np.argmax(X[band])]
    a, b, c = np.log(X[i - 1:i + 2] + 1e-30)
    p = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) != 0 else 0.0
    return float((i + p) * SR / N)


def harmonic_f0(x, t0, t1, lo=95.0, hi=140.0, ks=range(6, 31)):
    """The fundamental of a harmonic buzz whose low harmonics are filtered off: the f0 maximizing the summed magnitude
    at harmonics 6..30 (zero-padded FFT, 0.01 Hz grid)."""
    seg = x[n_(t0):n_(t1)]
    N = 1 << 20
    X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), N))
    f = np.fft.rfftfreq(N, 1 / SR)
    cands = np.arange(lo, hi, 0.01)
    k = np.array(list(ks), float)
    score = np.interp((cands[:, None] * k[None, :]).ravel(), f, X).reshape(len(cands), len(k)).sum(1)
    return float(cands[np.argmax(score)])


def beat_check(R, name, beats, EV, label):
    """The beats of a pulse cue (alone, its ducking divided out): each beat's detected onset (check_sound's detector, a
    >= 9 dB band rise) against its listed time, and its peak level (10 ms RMS) in the 0.3 s after it."""
    c, z = on_timeline(R, name)
    e = env_db(z)
    rows = []
    for b in beats:
        t_on, rise = C.onset_near(z, SR, b)
        pk = float(e[n_(b):n_(b + 0.3)].max())
        rows.append({'beat_s': round(b, 4), 'onset_s': None if t_on is None else round(t_on, 4),
                     'onset_minus_beat_ms': None if t_on is None else round((t_on - b) * 1000, 1), 'rise_db': round(rise, 1),
                     'peak_db': round(pk, 2)})
    errs = [r['onset_minus_beat_ms'] for r in rows if r['onset_minus_beat_ms'] is not None]
    on = [r['onset_s'] for r in rows if r['onset_s'] is not None]
    return {'cue': name, 'what': label, 'beats': rows, 'detected': len(errs), 'of': len(rows),
            'onset_minus_beat_ms_range': [min(errs), max(errs)] if errs else None,
            'within_1_frame': bool(errs and len(errs) == len(rows) and max(abs(v) for v in errs) <= FRAME * 1000),
            'intervals_s': [round(b - a, 4) for a, b in zip(on, on[1:])]}


def music_gap(xm, t, nz):
    """The music stem around a stop at t: its last non-zero sample before t and its next non-zero sample after (s)."""
    i = n_(t)
    before = nz[nz < i]
    after = nz[nz >= i]
    return {'last_nonzero_s': round(float(before[-1] / SR), 5) if len(before) else None,
            'next_nonzero_s': round(float(after[0] / SR), 5) if len(after) else None,
            'silent_gap_s': round(float(((after[0] if len(after) else len(xm)) - before[-1] - 1) / SR), 4) if len(before) else None}


def music_checks(R, EV, st, st2):
    """The music on its events."""
    mm = R['music_marks']
    xm = st['music']
    nz = np.flatnonzero(np.abs(st2['music']).max(1) > 0)
    out = {}
    # the slow low pulse: 10 beats to 'hand' (shadow-below), then 1.0 s apart and 3 dB down
    sb = mm['shadow-below']
    pa = beat_check(R, 'low pulse', sb['beats_s'], EV, sb['what'])
    hand = EV['shadow-below']
    k_hand = int(np.argmin([abs(b - hand) for b in sb['beats_s']]))
    pre = [r['peak_db'] for r in pa['beats'][1:k_hand + 1]]  # (the first beat: the cut, alone; its neighbours set the level)
    post = [r['peak_db'] for r in pa['beats'][k_hand + 1:]]
    pa.update(hand_s=hand, beat_on_hand_s=sb['beats_s'][k_hand], beat_on_hand_minus_hand_ms=round((sb['beats_s'][k_hand] - hand) * 1000, 2),
              interval_before_hand_s=round(float(np.median(np.diff(sb['beats_s'][:k_hand + 1]))), 4),
              interval_after_hand_s=round(float(np.median(np.diff(sb['beats_s'][k_hand:]))), 4),
              level_step_after_hand_db=round(float(np.mean(post) - np.mean(pre)), 2), level_step_designed_db=-3.0)
    out['slow_pulse_to_hand'] = pa
    # the rising pulse: from the cut to S05b onto the door (its last beat on door-open), cut dead on the bell
    do = mm['door-open']
    pb = beat_check(R, 'low pulse (rising)', do['beats_s'], EV, 'beats speeding up onto the door')
    pb.update(first_beat_on_cut_tv_ms=round((do['beats_s'][0] - EV['cut-tv']) * 1000, 2),
              last_beat_on_door_open_ms=round((do['beats_s'][-1] - EV['door-open']) * 1000, 2),
              level_first_to_last_beat_db=round(pb['beats'][-1]['peak_db'] - pb['beats'][0]['peak_db'], 2))
    out['rising_pulse_to_door'] = pb
    # each music stop: the stem's silent gap after it, and check_sound's offset detector on the stem
    stops = []
    for key, t in (('the bell', EV['door-open'] + sound.BELL_AT), ("'dark'", EV['window-dark']), ("B15's start", EV['empty-strip'])):
        t_off, drop = C.offset_near(xm, SR, t, (30.0, 16000.0))
        stops.append({'at': key, 't': round(t, 4), **music_gap(xm, t, nz),
                      'offset_detected_s': None if t_off is None else round(t_off, 4), 'drop_db': round(drop, 1),
                      'offset_within_1_frame': bool(t_off is not None and abs(t_off - t) <= FRAME)})
    out['music_stops'] = stops
    # 'free': the very low pulse's first beat on "It's" (the music stem is silent from 'dark' to it)
    i_free = n_(EV['free'])
    t_on, rise = C.onset_near(xm, SR, EV['free'])
    first_nz = int(nz[nz >= n_(EV['window-dark'])][0])
    c_vlp, z_vlp = on_timeline(R, 'very low pulse')
    e_vlp = env_db(z_vlp, 0.02)
    seg = e_vlp[n_(EV['free']):n_(EV['empty-strip'] - 0.05)]
    from_ = n_(EV['free'])
    pk_idx = [from_ + j for j in range(1, len(seg) - 1) if seg[j] >= seg[j - 1] and seg[j] > seg[j + 1]
              and seg[j] >= seg[max(0, j - n_(0.3)):j + n_(0.3)].max() - 1e-9]
    pk_t = np.array(sorted(set(round(p / SR, 3) for p in pk_idx)))
    out['free'] = {'t': EV['free'], 'first_nonzero_music_sample_s': round(first_nz / SR, 5), 'event_sample_s': round(i_free / SR, 5),
                   'first_nonzero_minus_event_samples': first_nz - i_free,
                   'onset_detected_on_music_stem_s': None if t_on is None else round(t_on, 4), 'rise_db': round(rise, 1),
                   'onset_within_1_frame': bool(t_on is not None and abs(t_on - EV['free']) <= FRAME),
                   'beat_period_s_median': round(float(np.median(np.diff(pk_t))), 3) if len(pk_t) > 2 else None,
                   'beat_period_designed_s': sound.LOW_PULSE_BEAT, 'swells_found': int(len(pk_t))}
    # 'idea-note': the rising note's start on 'again', its pitch, and its step down on 'back' (lights-back)
    c_n, z_n = on_timeline(R, 'rising note')
    t_idea, t_back, t_end = EV['idea-note'], EV['lights-back'], EV['empty-strip']
    t_on_s, rise_s = C.onset_near(xm, SR, t_idea)
    t_on_c, rise_c = C.onset_near(z_n, SR, t_idea)
    fz = np.flatnonzero(z_n != 0)
    ref = sound.sfx.RISE
    hz_start = f0_peak(z_n, t_idea, t_idea + 0.06, 150, 300)
    hz_held = f0_peak(z_n, t_back - 0.5, t_back - 0.02, 150, 300)
    hz_after = f0_peak(z_n, t_back + 0.15, t_end - 0.02, 150, 300)
    cents = lambda a, b: round(float(1200 * np.log2(a / b)), 1)
    out['idea_note'] = {'t': t_idea, 'first_nonzero_s': round(float(fz[0] / SR), 5), 'event_sample_s': round(n_(t_idea) / SR, 5),
                        'onset_on_the_cue_alone_s': None if t_on_c is None else round(t_on_c, 4), 'rise_db_cue': round(rise_c, 1),
                        'onset_on_music_stem_s': None if t_on_s is None else round(t_on_s, 4), 'rise_db_stem': round(rise_s, 1),
                        'onset_within_1_frame_stem': bool(t_on_s is not None and abs(t_on_s - t_idea) <= FRAME),
                        'hz_first_60ms': round(hz_start, 2), 'designed_start_hz': ref[0],
                        'hz_held_before_back': round(hz_held, 2), 'designed_held_hz': ref[1], 'held_error_cents': cents(hz_held, ref[1]),
                        'hz_after_back': round(hz_after, 2), 'designed_after_hz': ref[2], 'after_error_cents': cents(hz_after, ref[2]),
                        'step_on_back_cents': cents(hz_after, hz_held), 'designed_step_cents': cents(ref[2], ref[1]),
                        'windows': {'held': [round(t_back - 0.5, 3), round(t_back - 0.02, 3)], 'after': [round(t_back + 0.15, 3), round(t_end - 0.02, 3)]}}
    # the music stem after B15's start
    ie = n_(t_end)
    out['music_after_b15_start'] = {'from_s': t_end, 'music_stem_max_abs': float(np.abs(st2['music'][ie:]).max()),
                                    'exact_zero': bool(np.all(st2['music'][ie:] == 0))}
    return out


def designed_buzz(R, ts):
    """The bulb buzz's designed level (dB, before ducking) and pitch factor at times ts (sound.build's formulas)."""
    EV, tl, B = R['EV'], R['tl'], sound.BUZZ
    ss = sd.smoothstep
    g = (B['rms'] + sound.seg_curve(tl, ts, sound.BUZZ_PERSP) + B['raise'] * ss((ts - EV['raise']) / 0.6)
         + B['dim'] * ss((ts - EV['dim']) / 1.0))
    p = (1 + B['raise_pitch'] * ss((ts - EV['raise']) / 0.6)) * \
        ((1 + B['raise_pitch'] + B['dim_pitch']) / (1 + B['raise_pitch'])) ** ss((ts - EV['dim']) / 1.0)
    return g, p


def bed_checks(R):
    """The bulb buzz's scripted changes: 'raise' (+3 dB, +2% pitch over 0.6 s), 'dim' (-3 dB, the pitch sagging 8% over
    1.0 s), 'alone' (the cut to S01b's perspective). Level: RMS of the buzz alone with its ducking divided out, in a
    window before and after each (inside one shot, clear of the cuts' 30 ms steps), against the design's own curve over
    the same windows. Pitch: the f0 that best fits its harmonics 6-30."""
    EV = R['EV']
    c, z = on_timeline(R, 'bulb buzz')
    rows = []
    for ev, before, after, what in (('raise', (EV['raise'] - 0.27, EV['raise'] - 0.02), (EV['raise'] + 0.65, EV['raise'] + 1.15),
                                     "the light comes up: +3 dB, +2% pitch over 0.6 s"),
                                    ('dim', (EV['dim'] - 0.27, EV['dim'] - 0.02), (EV['dim'] + 1.05, EV['dim'] + 1.55),
                                     'the bulb dims: -3 dB, pitch sagging 8% over 1.0 s'),
                                    ('alone', (EV['alone'] - 0.40, EV['alone'] - 0.02), (EV['alone'] + 0.05, EV['alone'] + 0.45),
                                     "the cut to S01b: 'the bulb buzz, low' (S01b's perspective)")):
        lv = [rms_db(z[n_(a):n_(b)]) for a, b in (before, after)]
        dz = [designed_buzz(R, np.arange(n_(a), n_(b)) / SR) for a, b in (before, after)]
        dl = [10 * np.log10(np.mean(undb(2 * g_))) for g_, _ in dz]  # (the designed level's mean power over the window)
        f0 = [harmonic_f0(z, a, b) for a, b in (before, after)]
        dp = [float(np.mean(p_)) for _, p_ in dz]
        rows.append({'event': ev, 't': EV[ev], 'what': what, 'windows_s': [[round(a, 3), round(b, 3)] for a, b in (before, after)],
                     'level_before_db': round(lv[0], 2), 'level_after_db': round(lv[1], 2), 'level_change_db': round(lv[1] - lv[0], 2),
                     'designed_change_db': round(dl[1] - dl[0], 2),
                     'f0_before_hz': round(f0[0], 2), 'f0_after_hz': round(f0[1], 2), 'pitch_change_pct': round((f0[1] / f0[0] - 1) * 100, 2),
                     'designed_pitch_change_pct': round((dp[1] / dp[0] - 1) * 100, 2)})
    return {'cue': 'bulb buzz', 'base_f0_hz': sound.sfx.BUZZ_F0, 'rows': rows, 'ends_s': c['end'],
            'ends_before_latch_ms': round((R['t_home'] - c['end']) * 1000, 1)}


def dryer_checks(R, EV, st2, tl):
    """The dryer: one continuous take from the door (door-open) to the black, never stopping under the voices (q14),
    cut dead on the black and never heard again. 100 ms RMS of the dryer alone as mixed (ducked 3 dB under the voices)
    and of the whole fx stem over that span; the longest exact-zero run inside; the drum's turn in the falls' envelope
    (the strongest repeat between 0.8 and 1.7 s, and the envelope's autocorrelation at a half, one and two turns)."""
    c, j0, y = cue_buf(R, 'dryer tumble')
    ym = mono(y)
    t_a, t_b = EV['door-open'], EV['black']
    starts = np.arange(n_(t_a), n_(t_b) - n_(0.1) + 1, n_(0.1))
    lv = np.array([rms_db(ym[s - j0:s - j0 + n_(0.1)]) for s in starts])
    fxm = mono(st2['fx'])
    lf = np.array([rms_db(fxm[s:s + n_(0.1)]) for s in starts])
    zero = (ym == 0)
    best = run = 0
    for v in zero[1:-1]:  # (the first sample is the head ramp's 0, the last the fade's 0)
        run = run + 1 if v else 0
        best = max(best, run)
    # the drum's turn: the clothes' falls (400 Hz-4 kHz) repeat each turn. Their 20 ms envelope (dB, the ducking divided
    # out, a 200 Hz control rate) minus its 2.5 s moving mean (the per-shot level steps), autocorrelated
    _, zu = on_timeline(R, 'dryer tumble')
    xb = sd.minphase(zu, sd.bp(400.0, 4000.0, 4))
    e = env_db(xb[n_(t_a + 0.5):n_(t_b - 0.5)], 0.02)[::n_(0.005)]
    kk = int(2.5 / 0.005)
    e = (e - np.convolve(e, np.ones(kk) / kk, 'same'))[kk:-kk]
    e = e - e.mean()
    ac = np.correlate(e, e, 'full')[len(e) - 1:]
    ac = ac / ac[0]
    lags = np.arange(len(ac)) * 0.005
    sel = (lags >= 0.8) & (lags <= 1.7)
    lag = float(lags[sel][np.argmax(ac[sel])])
    turn = 1 / sound.sfx.DRYER_REV_HZ
    segs = [s['id'] for s in tl['segments'] if t_a - 1e-6 <= s['frame0'] / FPS < t_b - 1e-6]
    ib = n_(t_b)
    return {'cue': c['id'], 'starts_s': c['t'], 'ends_s': c['end'], 'end_frame': round(c['end'] * FPS, 2), 'segments_spanned': segs,
            'rms_100ms_min_db': round(float(lv.min()), 1), 'rms_100ms_median_db': round(float(np.median(lv)), 1),
            'rms_100ms_max_db': round(float(lv.max()), 1), 'its_quietest_at_s': round(float(starts[np.argmin(lv)] / SR), 2),
            'windows': int(len(lv)), 'windows_below_minus_70_db': int(np.sum(lv < -70)),
            'longest_exact_zero_run_inside_samples': int(best),
            'fx_stem_rms_100ms_min_db': round(float(lf.min()), 1),
            'fx_stem_exact_zero_from_black_to_scare': bool(np.all(st2['fx'][ib:n_(EV['scare-peak'])] == 0)),
            'falls_period_s': round(lag, 3), 'falls_period_autocorr': round(float(ac[sel].max()), 3),
            'autocorr_at_one_turn': round(float(ac[int(round(turn / 0.005))]), 3), 'autocorr_at_two_turns': round(float(ac[int(round(2 * turn / 0.005))]), 3),
            'autocorr_at_half_turn': round(float(ac[int(round(turn / 2 / 0.005))]), 3), 'drum_turn_s': round(turn, 3),
            'continuous': bool(lv.min() > -70 and best < n_(0.001) and abs(c['t'] - t_a) < 1e-3 and abs(c['end'] - t_b) < 1e-3)}


def sii_weighted(v, bg, t0, t1, gain_db, weights, floor_db=-80.0, frame=0.032):
    """check_sound.sii with its band-importance weights replaced (here: only the bands a phone speaker plays,
    renormalized). Returns the ESII in the mix."""
    k, hop = int(frame * SR), int(frame * SR) // 2
    idx = np.arange(int(t0 * SR), max(int(t0 * SR) + 1, int(t1 * SR) - k), hop)
    win = np.hanning(k)
    f = np.fft.rfftfreq(k, 1 / SR)

    def bands(x):
        X = np.abs(np.fft.rfft(x[idx[:, None] + np.arange(k)[None, :]] * win, axis=1)) ** 2 * 2 / win.sum() ** 2
        return np.stack([X[:, (f >= c * 2 ** (-1 / 6)) & (f < c * 2 ** (1 / 6))].sum(1) for c in C.SII_FC], 1)
    V, N = bands(v), bands(bg)
    act = V.sum(1) > V.sum(1).max() * 1e-3
    S = 10 * np.log10(V[act].mean(0) + 1e-20)
    floor = 10 ** ((floor_db - gain_db) / 10)
    return float((np.clip((S[None, :] - 10 * np.log10(N[act] + floor) + 15) / 30, 0, 1) @ weights).mean())


def per_line(R, man, gain_db):
    """Every line: its level, the music and the effects under it (mean power over the clip, as check_sound measures),
    how deep the music is ducked there (the un-ducked music bed against the music as mixed), and its extended SII in
    the mix full range (check_sound's) and through a phone speaker's band (both the line and everything else
    band-passed 300 Hz-8 kHz, 4th order; only the SII bands from 315 Hz to 8 kHz, their importance renormalized)."""
    v, mu, fx = (mono(R['mx'].bus[b]) for b in ('voice', 'music', 'fx'))
    bed = mono(R['mx'].bed)
    bg = fx + mu
    flt = sd.bp(PHONE_BAND[0], PHONE_BAND[1], 4)
    vp, bgp = sd.minphase(v, flt), sd.minphase(bg, flt)
    wmask = (C.SII_FC >= PHONE_BAND[0]) & (C.SII_FC <= PHONE_BAND[1])
    wp = np.where(wmask, C.SII_W, 0.0)
    wp = wp / wp.sum()
    rows = []
    for k, m in enumerate(man):
        i0, i1 = int(m['t0'] * SR), int(m['t1'] * SR)
        lv, lm, lb, lf = (rms_db(x[i0:i1]) for x in (v, mu, bed, fx))
        full, _ = C.sii(v, bg, SR, m['t0'], m['t1'], gain_db)
        phone = sii_weighted(vp, bgp, m['t0'], m['t1'], gain_db, wp)
        has_music = lm > -100
        rows.append({'line': f"{m['beat']} s{m['sentence']} {m['speaker']}", 'text': m['text'], 't0': m['t0'], 't1': m['t1'],
                     'voice_rms_db': round(lv, 1), 'music_rms_db': round(lm, 1) if has_music else None,
                     'music_bed_unducked_rms_db': round(lb, 1) if lb > -100 else None,
                     'duck_depth_db': round(lb - lm, 1) if has_music else None,
                     'music_under_voice_db': round(lv - lm, 1) if has_music else None,
                     'music_15_20_ok': (15.0 <= lv - lm <= 20.0) if has_music else None,
                     'fx_under_voice_db': round(lv - lf, 1), 'esii_full': round(full, 3), 'esii_phone_band': round(phone, 3)})
    return rows


def voice_clips(st2, man):
    """Every manifest clip found in the voice stem (final/stems/voice.wav): its sample against the manifest's t0 (+-4
    sample search), its gain (1 + the least-squares fit of what is left once every clip is subtracted) and the stem's
    largest difference from the clips alone, as placed (the stem must be the clips and nothing else)."""
    vs = st2['voice']
    rec = np.zeros_like(vs)
    placed = []
    for m in man:
        y, sr = sf.read(EP / 'audio' / 'lines' / m['file'], dtype='float64')
        assert sr == SR
        ys = sd.stereo(y, m['pan'])
        i = n_(m['t0'])
        err = {lag: float(np.sum((vs[i + lag:i + lag + len(y)] - ys) ** 2)) for lag in range(-4, 5)}
        lag = min(err, key=err.get)
        rec[i + lag:i + lag + len(y)] += ys
        placed.append((m, i + lag, ys))
    res = vs - rec
    rows = []
    for m, j, ys in placed:
        r = res[j:j + len(ys)]
        g = 1 + float(np.sum(r * ys) / np.sum(ys * ys))
        rows.append({'line': f"{m['beat']} s{m['sentence']} {m['speaker']}", 't0_manifest': m['t0'], 'sample': int(j),
                     'sample_minus_round_t0': int(j - n_(m['t0'])), 'gain': round(g, 6), 'gain_db': round(20 * np.log10(g), 4),
                     'pan': m['pan'], 'residual_max': float(np.abs(r).max())})
    return {'clips': len(rows), 'max_abs_stem_minus_clips': float(np.abs(res).max()),
            'gain_db_range': [min(r['gain_db'] for r in rows), max(r['gain_db'] for r in rows)],
            'sample_offsets_vs_t0': sorted({r['sample_minus_round_t0'] for r in rows}), 'rows': rows}


def main():
    fin = EP / 'final'
    info = sf.info(str(fin / 'mix.wav'))
    st2 = {b: sf.read(fin / 'stems' / f'{b}.wav')[0] for b in ('voice', 'fx', 'music')}
    st = {b: x.mean(1) for b, x in st2.items()}
    mix2 = sf.read(fin / 'mix.wav')[0]
    mixm = mix2.mean(1)
    doc = json.loads((EP / 'edit' / 'sound_cues.json').read_text())
    cues = doc['cues']
    chk = json.loads((fin / 'sound_check.json').read_text())
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    man = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
    EV = {e['id']: e['t'] for e in tl['events']}
    fades_, silent_tail, R = measure_fades()
    out = {'what': 'local measurements of final/stems, final/mix.wav and the build\'s cue buffers (locally synthesized sound, not AI)',
           'format': {'samplerate': info.samplerate, 'channels': info.channels, 'subtype': info.subtype, 'frames': info.frames,
                      'seconds': round(info.frames / info.samplerate, 5),
                      'ok': (info.samplerate, info.channels, info.subtype, info.frames) == (48000, 2, 'PCM_24', tl['frames'] * SR // FPS)},
           'rebuild_vs_file': {'master_max_abs_diff': float(np.abs(R['master'] - mix2).max()), 'lsb_24bit': 2.0 ** -23},
           'voice_pad_samples': R['voice_pad'], 'voice_track_residual': R['voice_residual']}
    out['voice_clips'] = voice_clips(st2, man)
    hard = [f for f in fades_ if f['hard_end']]
    out['fades'] = {'hard_cuts': hard,
                    'every_buffer': fades_,
                    'tail_fade_ms_range_where_measurable': [min(f['tail_fade_ms'] for f in fades_ if f['tail_measurable'] and f['tail_fade_ms'] > 0),
                                                            max(f['tail_fade_ms'] for f in fades_ if f['tail_measurable'])],
                    'buffers_without_a_measurable_tail_fade': [f['cue'] for f in fades_ if f['tail_measurable'] and f['tail_fade_ms'] == 0],
                    'buffers_whose_tail_is_already_silent': [f['cue'] for f in fades_ if not f['tail_measurable']],
                    'head_ramp_samples': sorted({f['head_ramp_samples'] for f in fades_}),
                    'last_sample_max': max(f['last_sample'] for f in fades_),
                    'stems_silent_before_end_s': silent_tail}
    # the B16 silence: the exact-zero run of mix.wav holding the black -> the scare peak
    z = np.all(mix2 == 0.0, axis=1)
    i0, i1 = int(round(EV['black'] * SR)), int(round(EV['scare-peak'] * SR))
    assert z[i0:i1].all(), 'B16: the mix is not exact zero from the black to the scare'
    k0, k1 = i0, i1
    while k0 > 0 and z[k0 - 1]:
        k0 -= 1
    while k1 < len(z) and z[k1]:
        k1 += 1
    b16 = {'black_s': EV['black'], 'scare_s': EV['scare-peak'], 'zero_run_s': [round(k0 / SR, 6), round(k1 / SR, 6), round((k1 - k0) / SR, 5)],
           'zero_run_samples': int(k1 - k0), 'min_s': sound.B16_SILENCE_MIN, 'ok': (k1 - k0) / SR >= sound.B16_SILENCE_MIN,
           'last_sound_before': "the black's 8 ms fades (the room tone, the panels' hum, the dryer, the last slide step) end on its frame",
           'first_sound_after': 'the scare (its 12-sample head ramp starts on the frame)',
           'fx_and_music_zero_from_black': bool(np.all(st2['fx'][i0:i1] == 0) and np.all(st2['music'][i0:i1] == 0)),
           'voice_zero_from_black': bool(np.all(st2['voice'][i0:i1] == 0))}
    out['b16_silence'] = b16
    out['loop_seam'] = seam(mixm, cues)
    out['stops'] = stops_png(st, mixm, mix2, cues, chk, EV, fin / 'sound-stops.png', fades_, b16, out['loop_seam'])
    out['music_hard_cuts'] = [{'t': r['t'], 'frame': r['frame'], 'event': r['event'], 'stopped': r['stopped'],
                               'fade_ms_measured': [f['tail_fade_ms'] for f in r['fades_measured']],
                               'hf_jump_db': [c['jump_db'] for c in r['click_scan']]} for r in out['stops'] if r['music_hard_cut']]
    out['effects_stops'] = [{'t': r['t'], 'frame': r['frame'], 'event': r['event'], 'stopped': r['stopped'],
                             'fade_ms_measured': [f['tail_fade_ms'] for f in r['fades_measured']],
                             'hf_jump_db': [c['jump_db'] for c in r['click_scan']]} for r in out['stops'] if not r['music_hard_cut']]
    out['picture_cuts'] = cut_scan(st, mixm, tl, cues, man)
    out['picture_cut_clicks'] = [r['t'] for r in out['picture_cuts'] if r['click']]
    out['cue_edge_clicks'] = {'edges': len(chk.get('clicks', [])), 'clicks': [c for c in chk.get('clicks', []) if c['click']],
                              'largest_jump_db': max(c['jump_db'] for c in chk['clicks'])}
    out['music_events'] = music_checks(R, EV, st, st2)
    out['bulb_buzz'] = bed_checks(R)
    out['dryer'] = dryer_checks(R, EV, st2, tl)
    out['per_line'] = per_line(R, man, doc['master']['gain_db'])
    pl = out['per_line']
    mus = [r for r in pl if r['music_under_voice_db'] is not None]
    out['per_line_summary'] = {'lines': len(pl), 'with_music': len(mus),
                               'music_under_voice_db_range': [min(r['music_under_voice_db'] for r in mus), max(r['music_under_voice_db'] for r in mus)],
                               'all_music_15_20': all(r['music_15_20_ok'] for r in mus),
                               'duck_depth_db_range': [min(r['duck_depth_db'] for r in mus), max(r['duck_depth_db'] for r in mus)],
                               'fx_under_voice_db_min': min(r['fx_under_voice_db'] for r in pl),
                               'esii_full_min': min(r['esii_full'] for r in pl), 'esii_phone_band_min': min(r['esii_phone_band'] for r in pl),
                               'esii_phone_band_weakest': min(pl, key=lambda r: r['esii_phone_band'])['line'],
                               'all_esii_ok': all(r['esii_full'] >= C.SII_MIN and r['esii_phone_band'] >= C.SII_MIN for r in pl)}
    out['scare_vs_everything'] = scare_vs_everything(mix2, cues, man, EV['scare-peak'])
    out['limiter_on_voices'] = limiter_on_voices(st2, mix2, doc['master']['gain_db'], man)
    out['aac_320k_test'] = aac_test(fin / 'mix.wav')
    out['master'] = doc['master']
    out['check_sound'] = {'all_checks_pass': chk.get('all_checks_pass'),
                          'checks': [{'name': c['name'], 'pass': c['pass'], 'measured': c['measured']} for c in chk.get('checks', [])]}
    (fin / 'sound_listen.json').write_text(json.dumps(out, indent=1))

    # ---- the summary
    print('format:', out['format'], '| rebuild vs file:', out['rebuild_vs_file'], '| pad', out['voice_pad_samples'])
    vc = out['voice_clips']
    print(f"voice clips: {vc['clips']}, stem - clips max {vc['max_abs_stem_minus_clips']:.2e}, gain {vc['gain_db_range']} dB, "
          f"sample offsets vs round(t0) {vc['sample_offsets_vs_t0']}")
    for r in hard:
        print(f"hard cut {r['end_s']:8.4f}  {r['stem']:5s} {r['cue']:36s} fade {r['tail_fade_ms']:5.2f} ms, gain halfway {r['tail_gain_halfway']}, "
              f"last sample {r['last_sample']:.1e}")
    F = out['fades']
    print(f"every buffer: tail fades {F['tail_fade_ms_range_where_measurable']} ms; no measurable fade: {F['buffers_without_a_measurable_tail_fade']}; "
          f"already silent: {F['buffers_whose_tail_is_already_silent']}; head ramps {F['head_ramp_samples']} samples; last sample max {F['last_sample_max']:.1e}")
    print('stems silent before the end (s):', silent_tail)
    for r in out['stops']:
        print(f"{r['t']:8.4f} {r['event']:34s} {'+'.join(r['stems']):6s} stem {r['stem_rms_10ms_before_db']:7.1f} -> {r['stem_rms_10ms_after_db']:7.1f}  "
              f"mix {r['mix_rms_10ms_before_db']:6.1f} -> {r['mix_rms_10ms_after_db']:6.1f}  HF jumps {[c['jump_db'] for c in r['click_scan']]}")
    print('B16 silence:', b16)
    print('loop seam:', out['loop_seam'])
    print('clicks at picture cuts:', out['picture_cut_clicks'] or 'none',
          f"({len(out['picture_cuts'])} cuts; largest HF jump without a cue starting there: "
          f"{max([v['hf_jump_db'] for r in out['picture_cuts'] for v in r['stems'].values() if not v.get('silent') and not v['cue_starts_here']] or [0]):+.1f} dB)")
    print('cue edges:', out['cue_edge_clicks']['edges'], 'clicks', out['cue_edge_clicks']['clicks'], 'largest', out['cue_edge_clicks']['largest_jump_db'])
    me = out['music_events']
    for k in ('slow_pulse_to_hand', 'rising_pulse_to_door'):
        v = me[k]
        print(k, {kk: vv for kk, vv in v.items() if kk not in ('beats',)})
    for s in me['music_stops']:
        print('music stop', s)
    print('free', me['free'])
    print('idea note', me['idea_note'])
    print('music after B15 start', me['music_after_b15_start'])
    for r in out['bulb_buzz']['rows']:
        print('buzz', r)
    print('buzz ends', out['bulb_buzz']['ends_s'], 'before latch ms', out['bulb_buzz']['ends_before_latch_ms'])
    print('dryer', out['dryer'])
    print('per line', out['per_line_summary'])
    for r in pl:
        print(f"  {r['line']:24s} music under {r['music_under_voice_db']}  duck {r['duck_depth_db']}  fx under {r['fx_under_voice_db']}  "
              f"ESII {r['esii_full']} phone {r['esii_phone_band']}")
    cv = out['scare_vs_everything']
    for col in ('true_peak_dbtp', 'M_max', 'S_max', 'hp250_M_max', 'hp250_S_max'):
        print(f"scare {col}: {cv[col]}")
    for k, v in cv['film'].items():
        print(f"film {k}: {v}")
    print('stinger:', cv.get('stinger'))
    lv = out['limiter_on_voices']
    print(f"limiter on the voices: max GR {max(r['max_gr_db'] for r in lv):.2f} dB, loudness change {min(r['loudness_change_lu'] for r in lv):+.2f}.."
          f"{max(r['loudness_change_lu'] for r in lv):+.2f} LU, share over 0.5 dB up to {max(r['share_over_0p5db'] for r in lv):.3f}, "
          f"RMS change worst {sorted((r['rms_change_db'], r['line']) for r in lv)[:4]}, lines moved > 0.1 dB RMS: "
          f"{sum(1 for r in lv if r['rms_change_db'] < -0.1)} of {len(lv)}")
    print('AAC 320k test:', out['aac_320k_test'])


if __name__ == '__main__':
    main()
