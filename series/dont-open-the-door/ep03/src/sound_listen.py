#!/usr/bin/env python3
"""Part 3 (story v3, "It Looks Back"): 'listen by measurement' after the H1 sound checks pass. Local measurements of the
finished WAVs (locally synthesized sound, not AI output):

  final/sound-stops.png    every scripted dead stop, zoomed: the two music hard cuts (dawn: the drone and the pulse;
                           the black: the cold tone and the returning pulse), the fast-forward whirr ('cut-up')
                           stopping on 'sunset' (jolt), the room tone at the end of 'doors' (drift), then the whole B16 silence (drift -> the CLACK, exact digital zero marked)
                           and the loop seam (the file's end butted against its start). Each stop: a spectrogram of the
                           stopped stem and of the mix, 120 ms before to 60 ms after, the level above 5 kHz across it (a
                           click is a jump there) and the fade as measured (below).
  final/sound_listen.json  the numbers: the measured fades, the stops, the B16 silence (exact-zero run in mix.wav), the
                           music stem after the black, the click scan at every picture cut, the loop seam, the CLACK
                           against every other hit and every voice line ON THE MASTER (true peak, momentary 400 ms and
                           short-term 3 s loudness, full range and through a 250 Hz high-pass), the loudest 3 s of the
                           film against the 3 s windows holding the CLACK, the master limiter's gain reduction on each
                           voice line, and a test AAC 320k encode's true peak.

The fades are measured, not read from the code: src/sound.py's build is run twice, as it is and with every hard cut's
fade switched off, and each hard-cut cue's gain curve is its placed audio divided by the unfaded one, sample by sample
(the cue alone, ducked as mixed). The fade length is the span from the first sample under unity gain to the cut. The
click scan at the picture cuts reads every stem and the mix around each cut of edit/timeline.json: the level above
5 kHz (check_sound's click detector, 1 ms RMS) in the 0.5 ms before to 2 ms after the cut against the 4-20 ms before it,
and the largest sample step there against the stem's 99th-percentile step; a cue, a scripted hit inside a cue (its
'hits_s', e.g. the sprint's last running step on the cut to S06b) or a voice line starting on the cut is named (its
onset is meant to be there) and is not counted as a click.

Short-term loudness (3 s) of a hit that follows 1.15 s of digital silence is mostly that silence in the windows ending
just after it, so the CLACK's short-term loudness is the max over every 3 s window holding its first 0.45 s (windows
ending 0.1-3.0 s after it: the CLACK and whatever plays with it, as a listener hears that moment), and every other
hit's and line's windows leave out any window holding the CLACK's first 0.45 s. The film-wide form of the same test:
the loudest 3 s window of the whole film must hold the CLACK.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/sound_listen.py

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
import sound  # noqa: E402  (src/sound.py: its build(), for the measured fades)
import sound_design as sd  # noqa: E402
from sound_design import SR, mono  # noqa: E402

FONT = '/usr/share/fonts/opentype/inter/Inter-Regular.otf'
FONT_B = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
INK, INK2, GRID, SURF = (25, 25, 25), (102, 102, 102), (225, 225, 225), (255, 255, 255)
SERIES = [(0x25, 0x7d, 0xe0), (0xf4, 0x72, 0x30)]  # categorical slots 1-2 (blue, orange)
ZERO = (0x1f, 0x9d, 0x6b)  # exact digital zero (green)
RAMP = ['#ffffff', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e']  # one hue, light -> dark
DB_LO, DB_HI = -120.0, -30.0  # spectrogram range (dBFS of a sine)
F_LO, F_HI = 40.0, 20000.0
HS = 54  # px: the strip under each spectrogram with the level above 5 kHz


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
    import check_sound as C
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


def measure_fades():
    """Every hard-cut cue's fade, measured: the build as it is against the same build with the cut fades off."""
    R = sound.build()
    base = sound.Mixer

    class NoFade(base):
        def place(self, bus, t, x, name, **kw):
            if kw.get('end') is not None:
                kw['fade_out'] = 0.0
            return super().place(bus, t, x, name, **kw)
    keep_fade = sound.HARD_CUT_FADE
    try:
        sound.Mixer, sound.HARD_CUT_FADE = NoFade, 1 / SR  # (the end-of-file fade: 1 sample, the last one, zeroed)
        R0 = sound.build()
    finally:
        sound.Mixer, sound.HARD_CUT_FADE = base, keep_fade
    k0 = {(name, bus, j0): y for name, bus, j0, y in R0['mx'].keep}
    rows = []
    for c, (name, bus, j0, y) in zip(R['mx'].cues, R['mx'].keep):
        if not c['hard_end']:
            continue
        y0 = k0[(name, bus, j0)]
        n = len(y)
        a, b = mono(y), mono(y0[:n])
        win = slice(max(0, n - int(0.03 * SR)), n)
        ok = np.abs(b[win]) > 1e-4 * np.abs(b[win]).max()
        g = np.full(n, np.nan)
        g[win][ok] = (a[win] / np.where(ok, b[win], 1))[ok]
        idx = np.arange(n)[win][ok]
        under = idx[g[idx] < 1 - 1e-4]
        first = int(under[0]) if len(under) else n
        mid = first + (n - first) // 2
        near = idx[np.argmin(np.abs(idx - mid))] if len(idx) else None
        rows.append({'cue': name, 'stem': bus, 'cut_s': round((j0 + n) / SR, 4),
                     'fade_samples': n - first + 1 if first < n else 0,  # (the ramp's unity first sample, then those under unity)
                     'fade_ms_measured': round((n - first + 1) / SR * 1000, 2) if first < n else 0.0,
                     'gain_halfway': None if near is None else round(float(g[near]), 3),
                     'last_sample_of_cue': float(np.abs(y[-1]).max()) if n else 0.0,
                     'unfaded_level_10ms_before_db': round(rms_db(b[n - int(0.01 * SR):n]), 1)})
    tail = {b_: round(float((len(R['mx'].bus[b_]) - 1 - np.flatnonzero(np.abs(R['mx'].bus[b_]).max(1) > 0)[-1]) / SR), 4)
            if np.abs(R['mx'].bus[b_]).max() > 0 else None for b_ in ('voice', 'fx', 'music')}
    return rows, tail, R


def stop_rows(cues, total, EV):
    groups = []
    for c in sorted((c for c in cues if c.get('hard_end')), key=lambda c: c['end']):
        if groups and abs(groups[-1]['t'] - c['end']) < 0.002:
            groups[-1]['cues'].append(c)
        else:
            groups.append({'t': c['end'], 'cues': [c]})
    name = {round(EV[k], 4): k for k in ('dawn', 'jolt', 'black', 'drift')}
    for g in groups:
        g['event'] = name.get(round(g['t'], 4), '')
    return groups


def stops_png(st, mixm, mix2, cues, chk, total, EV, out, fades_, b16, seam):
    """The sheet: one row per scripted stop, then the B16 silence, then the loop seam."""
    groups = stop_rows(cues, total, EV)
    clicks = chk.get('clicks', [])
    W, H, LBL, GAP, ROW = 560, 130, 420, 70, 286
    nrows = len(groups) + 2
    im = Image.new('RGB', (LBL + 2 * W + GAP + 60, 150 + ROW * nrows + 30), SURF)
    d = ImageDraw.Draw(im)
    d.text((24, 22), "Part 3 ('It Looks Back'): every music hard cut, the B16 silence and the loop seam, measured", font=font(21, True), fill=INK)
    d.text((24 + d.textlength("Part 3 ('It Looks Back'): every music hard cut, the B16 silence and the loop seam, measured", font=font(21, True)) + 12, 27),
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
        fm = [f for f in fades_ if abs(f['cut_s'] - t) < 0.002]
        r = {'t': round(t, 4), 'event': g['event'], 'stopped': [c['id'] for c in g['cues']], 'stems': stems,
             'music_hard_cut': stems == ['music'],
             'stem_rms_10ms_before_db': round(rms_db(x[i - 480:i]), 1), 'stem_rms_10ms_after_db': round(rms_db(x[i:i + 480]), 1),
             'mix_rms_10ms_before_db': round(rms_db(mixm[i - 480:i]), 1), 'mix_rms_10ms_after_db': round(rms_db(mixm[i:i + 480]), 1),
             'click_scan': [{k_: v for k_, v in c.items() if k_ in ('stem', 'edge', 'hf_db', 'hf_before_db', 'jump_db', 'click')}
                            for c in clicks if abs(c['t'] - t) < 0.002],
             'fades_measured': fm}
        r['starts_here'] = [c['id'] for c in cues if c['stem'] in stems and abs(c['t'] - t) < 0.002]
        rows.append(r)
        kind = 'MUSIC HARD CUT' if r['music_hard_cut'] else 'fx stop'
        d.text((24, y0 + 4), f"{t:.4f} s  {g['event']}  ({kind})", font=font(18, True), fill=INK)
        yy = y0 + 32
        for nm in sorted({c['id'] for c in g['cues']})[:3]:
            d.text((24, yy), nm, font=font(14), fill=INK)
            yy += 20
        yy += 6
        jumps = [c['jump_db'] for c in r['click_scan']]
        lines = [f"stem {'+'.join(stems)}: {r['stem_rms_10ms_before_db']:.0f} -> {max(-240, r['stem_rms_10ms_after_db']):.0f} dBFS",
                 f"mix: {r['mix_rms_10ms_before_db']:.0f} -> {max(-240, r['mix_rms_10ms_after_db']):.0f} dBFS (10 ms each side)",
                 f"HF jump at the stop: {max(jumps):+.1f} dB (click > +12)" if jumps else 'HF jump: not scanned (a new cue starts here)']
        for f in fm:  # (two lines each: the cue's name can be long)
            lines += [f"{f['cue']}:", f"   fade {f['fade_ms_measured']:.2f} ms measured, gain {f['gain_halfway']:.2f} halfway"]
        if r['starts_here']:
            lines.append(f"starts on this frame: {', '.join(r['starts_here'])}")
        for ln in lines:
            d.text((24, yy), ln, font=font(13), fill=INK2)
            yy += 18
        xe = np.concatenate([x, np.zeros(int(0.2 * SR))])
        me = np.concatenate([mixm, np.zeros(int(0.2 * SR))])
        panel(d, im, LBL, y0 + 22, xe, t0, t1, [t], W, H, f"stopped stem: {' + '.join(stems)}")
        panel(d, im, LBL + W + GAP, y0 + 22, me, t0, t1, [t], W, H, 'the mix (final/mix.wav)')
    # ---- the B16 silence: drift -> the CLACK, the whole window
    y0 = 150 + len(groups) * ROW
    s0, s1 = b16['drift_s'], b16['clack_s']
    t0, t1 = s0 - 0.12, s1 + 0.12
    cols = np.linspace(t0, t1, W + 1)
    zm = np.array([np.all(mix2[int(cols[j] * SR):max(int(cols[j] * SR) + 1, int(cols[j + 1] * SR))] == 0) for j in range(W)])
    d.text((24, y0 + 4), 'B16: total digital silence', font=font(18, True), fill=INK)
    lines = [f"every sound cut dead at the end of 'doors' ({s0:.3f} s,", f"8 ms fade) to the CLACK ({s1:.3f} s)",
             f"exact-zero run in mix.wav: {b16['zero_run_s'][0]:.5f} -> {b16['zero_run_s'][1]:.5f} s", f"= {b16['zero_run_s'][2]:.4f} s "
             f"({b16['zero_run_samples']} samples, all 0)", f"the script asks >= {b16['min_s']:.1f} s"]
    yy = y0 + 32
    for ln in lines:
        d.text((24, yy), ln, font=font(13), fill=INK2)
        yy += 18
    me = np.concatenate([mixm, np.zeros(int(0.2 * SR))])
    panel(d, im, LBL, y0 + 22, me, t0, t1, [s0, s1], W, H, 'the mix (final/mix.wav), drift -> scare-peak', zero_mask=zm)
    # its level, 1 ms RMS, on a dB axis
    x0 = LBL + W + GAP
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
    lines = [f"last 0.12 s of the mix, then its first 0.06 s", f"last sample {seam['last_sample']:.1e}, first {seam['first_sample']:+.1e}",
             f"above 5 kHz: {seam['hf_db_4_20ms_before_seam']:.0f} dBFS before the seam,", f"{seam['hf_db_2ms_around_seam']:.0f} at it: the rise is the latch's own",
             "click on frame 0 ('his door.' hands over to it)"]
    yy = y0 + 32
    for ln in lines:
        d.text((24, yy), ln, font=font(13), fill=INK2)
        yy += 18
    panel(d, im, LBL, y0 + 22, xs, 0.0, 0.18, [0.12], W, H, 'the mix: end of file | start of file')
    im.save(out)
    return rows


def seam(mixm):
    n = int(0.5 * SR)
    x = np.concatenate([mixm[-n:], mixm[:n]])
    hf = hf_trace(x, 0.0, 1.0, 1001)
    return {'last_sample': float(mixm[-1]), 'first_sample': float(mixm[0]), 'step_at_seam': float(abs(mixm[0] - mixm[-1])),
            'end_rms_last_100ms_db': round(rms_db(mixm[-4800:]), 1), 'end_rms_last_8ms_db': round(rms_db(mixm[-384:]), 1),
            'start_rms_first_100ms_db': round(rms_db(mixm[:4800]), 1),
            'hf_db_2ms_around_seam': round(float(hf[496:505].max()), 1), 'hf_db_4_20ms_before_seam': round(float(hf[480:497].max()), 1),
            'hf_db_first_20ms': round(float(hf[500:521].max()), 1)}


def cut_scan(st, mixm, tl, cues, man):
    """The click scan at every picture cut (each stem and the mix)."""
    import check_sound as C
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
            step_cut = float(steps[i - a - 24:i - a + 24].max())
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


def clack_vs_everything(mix2, cues, man, clack_t):
    """On the master (final/mix.wav): every hit (every fx cue on a timeline event or the body thud, i.e. every
    placed hit with a sharp attack) and every voice line: its true peak (4x oversampled) in its window (a hit: its first
    0.5 s, clear of the next hit; a line: its clip), its max momentary loudness (the 400 ms windows ending 0.1-0.45 s
    after a hit / from 0.1 s after a line's start to 0.1 s after its end) and its max short-term loudness (3 s windows
    ending 0.1-0.45 s after a hit; over a line as for M), full range and through a 250 Hz high-pass. The CLACK must top
    every one of them on M and S (the E2 test) and on true peak."""
    t, M, S = loudness_series(mix2)
    th, Mh, Sh = loudness_series(mix2, 250)
    tp = sd.oversampled_peak(mix2)
    hits = sorted([c for c in cues if c['stem'] == 'fx' and (c['event'] or c['id'].startswith('body thud'))
                   and (c.get('attack_ms') or 99) <= 8], key=lambda c: c['t'])
    rows = []
    clear = lambda tt, span: (tt - span >= clack_t + 0.45) | (tt <= clack_t)  # a window (ending tt) clear of the CLACK's first 0.45 s
    for k, c in enumerate(hits):
        t0 = c['t']
        nxt = min([h['t'] for h in hits[k + 1:] if h['t'] > t0 + 0.02] + [t0 + 0.5])
        a, b = int(t0 * SR), int(min(nxt, t0 + 0.5) * SR)
        w, wh = (t >= t0 + 0.1) & (t <= t0 + 0.45), (th >= t0 + 0.1) & (th <= t0 + 0.45)
        if c['id'] == 'scare-peak':  # its short-term windows: every 3 s window holding its first 0.45 s
            ws, whs = (t >= t0 + 0.1) & (t <= t0 + 3.0), (th >= t0 + 0.1) & (th <= t0 + 3.0)
        else:
            ws, whs = (t >= t0 + 0.1) & (t <= t0 + 3.0) & clear(t, 3.0), (th >= t0 + 0.1) & (th <= t0 + 3.0) & clear(th, 3.0)
            w, wh = w & clear(t, 0.4), wh & clear(th, 0.4)
        if not w.any():
            continue
        rows.append({'what': c['id'], 'kind': 'hit', 't': c['t'], 'true_peak_dbtp': round(float(20 * np.log10(tp[a:b].max() + 1e-12)), 2),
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
    cl = next(r for r in rows if r['what'] == 'scare-peak')
    others = [r for r in rows if r is not cl]
    out = {'clack': cl, 'rows': rows}
    # the film-wide form: the loudest 3 s window of the film against the windows holding the CLACK's first 0.45 s
    film = {}
    for tag, tt, SS, tpk in (('S_full', t, S, None), ('S_hp250', th, Sh, None)):
        hold = (tt > clack_t) & (tt - 3.0 < clack_t + 0.45)
        i_c, i_o = np.argmax(np.where(hold, SS, -999)), np.argmax(np.where(~hold, SS, -999))
        film[tag] = {'clack_window_max': round(float(SS[i_c]), 2), 'clack_window_end_s': round(float(tt[i_c]), 2),
                     'loudest_other_window': round(float(SS[i_o]), 2), 'its_end_s': round(float(tt[i_o]), 2),
                     'margin_db': round(float(SS[i_c] - SS[i_o]), 2), 'loudest_3s_holds_the_clack': bool(SS[i_c] > SS[i_o])}
    ic = int(round(clack_t * SR))
    hold = np.zeros(len(tp), bool)
    hold[ic:ic + int(0.5 * SR)] = True
    film['true_peak'] = {'clack_dbtp': round(float(20 * np.log10(tp[hold].max())), 2), 'loudest_elsewhere_dbtp': round(float(20 * np.log10(tp[~hold].max())), 2),
                         'its_t_s': round(float(np.argmax(np.where(hold, 0, tp)) / SR), 3)}
    film['true_peak']['margin_db'] = round(film['true_peak']['clack_dbtp'] - film['true_peak']['loudest_elsewhere_dbtp'], 2)
    film['true_peak']['clack_is_loudest'] = film['true_peak']['margin_db'] > 0
    out['film'] = film
    for col in ('true_peak_dbtp', 'M_max', 'S_max', 'hp250_M_max', 'hp250_S_max'):
        nx = max(others, key=lambda r: r[col])
        nh = max((r for r in others if r['kind'] == 'hit'), key=lambda r: r[col])
        out[col] = {'clack': cl[col], 'next_loudest': nx['what'], 'its_value': nx[col], 'margin_db': round(cl[col] - nx[col], 2),
                    'next_loudest_hit': nh['what'], 'hit_value': nh[col], 'margin_over_hits_db': round(cl[col] - nh[col], 2),
                    'clack_is_loudest': cl[col] > nx[col] + 1e-9, 'clack_ties_or_tops': cl[col] >= nx[col] - 0.005}
    return out


def limiter_on_voices(st, mix2, gain_db, man):
    """The master's true-peak limiter on each voice line: pre = (voice + fx + music) * the master gain, against
    final/mix.wav; the gain reduction (dB) as 2 ms RMS blocks (max over the line, and the share of the line's samples
    under more than 0.5 dB of it), and the line's level change: RMS over its clip span (the robust one) and ffmpeg ebur128
    integrated (its gating makes this jumpy on a short line: a 0.5 s line is one or two 400 ms blocks)."""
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
    import check_sound as C
    with tempfile.TemporaryDirectory() as tdir:
        f = Path(tdir) / 'mix-aac-test.m4a'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-threads', '2', '-i', str(mix_path), '-c:a', 'aac', '-b:a', '320k', '-ar', '48000',
                        '-ac', '2', str(f)], check=True)
        r = C.ebur128_file(f)
    return {'how': 'ffmpeg -c:a aac -b:a 320k -ar 48000 -ac 2 (Part 2\'s export settings), measured with ffmpeg ebur128', **r,
            'tp_max_mp4': sound.TP_MAX_MP4, 'ok': r['TP_dBTP'] <= sound.TP_MAX_MP4 + 1e-9}


def main():
    fin = EP / 'final'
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
    total = len(mixm) / SR
    sys.path.insert(0, str(sound.TOOLS))
    fades_, silent_tail, R = measure_fades()
    out = {'what': 'local measurements of final/stems and final/mix.wav (locally synthesized sound, not AI)', 'length_samples': len(mixm),
           'fades': fades_, 'stems_silent_before_end_s': silent_tail}
    # the B16 silence: the exact-zero run of mix.wav holding drift -> the CLACK
    z = np.all(mix2 == 0.0, axis=1)
    i0, i1 = int(round(EV['drift'] * SR)), int(round(EV['scare-peak'] * SR))
    j = int(np.ceil(max(m['t1'] for m in man if m['t1'] <= EV['scare-peak']) * SR))
    assert z[j:i1].all(), 'B16: the mix is not exact zero to the CLACK'
    k0, k1 = j, i1
    while k0 > 0 and z[k0 - 1]:
        k0 -= 1
    while k1 < len(z) and z[k1]:
        k1 += 1
    b16 = {'drift_s': EV['drift'], 'clack_s': EV['scare-peak'], 'zero_run_s': [round(k0 / SR, 5), round(k1 / SR, 5), round((k1 - k0) / SR, 4)],
           'zero_run_samples': int(k1 - k0), 'min_s': sound.B16_SILENCE_MIN, 'ok': (k1 - k0) / SR >= sound.B16_SILENCE_MIN,
           'last_sound_before': "the last sample of 'doors.' (B16 s1's clip; the room tone's 8 ms fade ends at drift)",
           'first_sound_after': 'the CLACK (its 12-sample head ramp starts on the frame)',
           'fx_and_music_zero_from_drift': bool(np.all(st2['fx'][i0:i1] == 0) and np.all(st2['music'][i0:i1] == 0))}
    out['b16_silence'] = b16
    ib = int(round(EV['black'] * SR))
    out['music_after_the_black'] = {'from_s': EV['black'], 'music_stem_max_abs': float(np.abs(st2['music'][ib:]).max()),
                                    'exact_zero': bool(np.all(st2['music'][ib:] == 0))}
    out['loop_seam'] = seam(mixm)
    out['stops'] = stops_png(st, mixm, mix2, cues, chk, total, EV, fin / 'sound-stops.png', fades_, b16, out['loop_seam'])
    out['music_hard_cuts'] = [{'t': r['t'], 'event': r['event'], 'stopped': r['stopped'],
                               'fade_ms_measured': [f['fade_ms_measured'] for f in r['fades_measured']],
                               'hf_jump_db': [c['jump_db'] for c in r['click_scan']]} for r in out['stops'] if r['music_hard_cut']]
    out['picture_cuts'] = cut_scan(st, mixm, tl, cues, man)
    out['picture_cut_clicks'] = [r['t'] for r in out['picture_cuts'] if r['click']]
    out['clack_vs_everything'] = clack_vs_everything(mix2, cues, man, EV['scare-peak'])
    out['limiter_on_voices'] = limiter_on_voices(st2, mix2, doc['master']['gain_db'], man)
    out['aac_320k_test'] = aac_test(fin / 'mix.wav')
    out['land'] = doc.get('moved_events', {}).get('land')
    (fin / 'sound_listen.json').write_text(json.dumps(out, indent=1))
    for r in fades_:
        print(f"fade  {r['cut_s']:8.4f}  {r['stem']:5s} {r['cue']:32s} measured {r['fade_ms_measured']:5.2f} ms, gain halfway {r['gain_halfway']}, "
              f"last sample {r['last_sample_of_cue']:.1e}")
    print('stems silent before the end of the file (s):', silent_tail)
    for r in out['stops']:
        print(f"{r['t']:8.4f} {r['event']:6s} {'+'.join(r['stems']):6s} stem {r['stem_rms_10ms_before_db']:7.1f} -> {r['stem_rms_10ms_after_db']:7.1f}  "
              f"mix {r['mix_rms_10ms_before_db']:6.1f} -> {r['mix_rms_10ms_after_db']:6.1f}  HF jumps {[c['jump_db'] for c in r['click_scan']]}  {r['stopped']}")
    print('B16 silence:', b16)
    print('music after the black:', out['music_after_the_black'])
    print('loop seam:', out['loop_seam'])
    print('clicks at picture cuts:', out['picture_cut_clicks'] or 'none',
          f"({len(out['picture_cuts'])} cuts; largest HF jump without a cue starting there: "
          f"{max([v['hf_jump_db'] for r in out['picture_cuts'] for v in r['stems'].values() if not v.get('silent') and not v['cue_starts_here']] or [0]):+.1f} dB)")
    cv = out['clack_vs_everything']
    for col in ('true_peak_dbtp', 'M_max', 'S_max', 'hp250_M_max', 'hp250_S_max'):
        print(f"CLACK {col}: {cv[col]}")
    for k, v in cv['film'].items():
        print(f"film {k}: {v}")
    lv = out['limiter_on_voices']
    print(f"limiter on the voices: max GR {max(r['max_gr_db'] for r in lv):.2f} dB, loudness change {min(r['loudness_change_lu'] for r in lv):+.2f}.."
          f"{max(r['loudness_change_lu'] for r in lv):+.2f} LU, share over 0.5 dB up to {max(r['share_over_0p5db'] for r in lv):.3f}, "
          f"RMS change worst {sorted((r['rms_change_db'], r['line']) for r in lv)[:4]}, lines moved > 0.1 dB RMS: "
          f"{sum(1 for r in lv if r['rms_change_db'] < -0.1)} of {len(lv)}")
    print('AAC 320k test:', out['aac_320k_test'])


if __name__ == '__main__':
    main()
