#!/usr/bin/env python3
"""Check an episode's sound against its sync events and mix targets.

    tools/animatic/.venv/bin/python tools/animatic/check_sound.py series/dont-open-the-door/ep01 [--mp4 FILE] [--no-asr] [--out DIR]

Reads edit/timeline.json, edit/sound_cues.json, final/stems/*.wav, final/mix.wav, audio/lines/manifest.json and
audio/word_times.json (all written by make_animatic.py / sound_design.py / align_words.py). Checks:
  events     every sync event's cue sits on the event time (cue sheet), its own audio is audible within 1 frame of it
             (first sample within 20 dB of the cue's peak, 'onset_ms' in the cue sheet: no slow swell starting on a sync
             point), and an onset is DETECTED in the fx stem within +-1 frame of it (multi-band energy rise); offset events (the scrape stopping, the hum cut) are
             detected as a drop; voice events as the line's onset in the voice stem
  silence    nothing at all on fx/music from hum-cut to the closet knock; the whole mix silent from the end of the
             last voice line before it
  loudness   ffmpeg ebur128 (integrated LUFS, LRA, true peak) and loudnorm's measurement, of mix.wav (and --mp4)
  voices     per line: the extended SII (ESII, ANSI S3.5 band importance, for fluctuating maskers) of the voice in the
             mix (>= 0.80) and of the voice alone; speech-band (300-4000 Hz) level of the voice over everything else;
             offline ASR of the MIX compared with ASR of the voice stem alone (the recognizer is far more fragile than a
             listener: a flag there is a lead to check, the SII is the test)
  audibility every cue's best-moment level over the rest of the mix (from the cue sheet; >= +6 dB in some band)
  summary    every H1 sound check as PASS/FAIL with its measured value ('checks' in the json): sync, cues, the silence
             window, the last sample, loudness, true peak, SII, music under the voices (the episode's faint beds
             excepted), audibility, clicks at every cue end / hard cut / the file's ends, stem clipping; and, when the
             episode's config names them, the biggest scare as the loudest moment on full range and on a phone (every
             voice line included) and the stinger under it by true peak and loudness (E1/E2)
Writes final/sound_check.json, final/mix-spectrogram.png (ffmpeg showspectrumpic) and final/sound-events.png
(spectrogram + stem levels with every event marked); --out writes them to another folder instead.

Episode specifics (which events have no sound, which are voice words, which are scripted stops, the dead-silence
window, the faint music beds...) come from <episode>/edit/sound_check_config.json when it exists; without it the
defaults below are Part 1's, so Part 1 checks exactly as before.
"""
import argparse
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
FPS = 30
TOL = 1 / FPS
OFFSET_EVENTS = {'paper-stops': (1500, 12000), 'hum-cut': (40, 12000)}  # event -> band of the sound that stops
NONE_EVENTS = {'point', 'glint-1', 'glint-blink'}
VOICE_EVENTS = {'coming', 'inside'}
DEFAULTS = {  # Part 1's values; an episode's edit/sound_check_config.json overrides any of them
    'offset_events': OFFSET_EVENTS,
    'none_events': sorted(NONE_EVENTS),
    'voice_events': sorted(VOICE_EVENTS),
    'voice_onset_events': ['coming'],  # voice events detected as an onset in the voice stem (the rest: a word start)
    'silence': {'start': 'hum-cut', 'end': 'closet-knock'},  # the dead-silence window before the biggest scare; or a list of
    #   windows {'name', 'start', 'end', 'mix_silent_min_s'} (start/end: an event id or a time in s; mix_silent_min_s, default
    #   1.0: how long the mix must stay under -90 dBFS between the last voice line and the window's end; 0 = the lines may play
    #   over the window, only fx and music must be exactly 0 there; 'from': 'start' = that silence is measured from the
    #   window's start at the earliest, not from a voice line that ended before it; with --mp4 a window with a minimum is
    #   tested on the MP4's audio too)
    'mp4_marks': ['knock-1', 'knock-4', 'closet-knock', 'freeze'],  # where the MP4's audio is cross-correlated
    'faint_beds': ['B13', 'B27'],  # beats whose (un-ducked) music the script calls faint: exempt from the 15-20 dB band
    'music_under_voice_db': [15.0, 20.0],
    'hit_prefixes': ['knock', 'closet'],  # events drawn in red on sound-events.png
    'lufs_target': -14.0, 'lufs_tol': 0.05, 'tp_max_wav': -1.5, 'tp_max_mp4': -1.0,
    'biggest_scare': None,  # event id: checked as the loudest moment, full range and on a phone, against every voice line (E2)
    'stinger': None,  # event id: its true peak checked >= stinger_margin_db under the biggest scare's, its loudness under it (E1)
    'stinger_margin_db': 1.0,
    'events_png': {'rows': 1, 'cuts': False},  # sound-events.png: split into rows; draw the timeline's picture cuts too
}


def load_config(ep):
    cfg = dict(DEFAULTS)
    f = Path(ep) / 'edit' / 'sound_check_config.json'
    if f.exists():
        cfg.update({k: v for k, v in json.loads(f.read_text()).items() if k in DEFAULTS})
    cfg['offset_events'] = {k: tuple(v) for k, v in cfg['offset_events'].items()}
    cfg['none_events'], cfg['voice_events'] = set(cfg['none_events']), set(cfg['voice_events'])
    return cfg, f.exists()


BANDS = [(30, 150), (150, 500), (500, 1500), (1500, 4000), (4000, 16000)]


def band_db(x, sr, t0, t1, bands=BANDS, nf=256, hop=48):
    """Frame times (centres) and per-band power in dBFS (Hann frames of nf samples every hop samples; 5.3 ms every
    1 ms by default). Zero-padded outside the signal, so the frame centres are the same for any nf."""
    i0, i1 = int(t0 * sr) - nf // 2, int(t1 * sr) + nf
    seg = np.pad(x[max(0, i0):max(0, min(len(x), i1))], (max(0, -i0), max(0, i1 - len(x))))
    k = (len(seg) - nf) // hop + 1
    idx = np.arange(nf)[None, :] + hop * np.arange(k)[:, None]
    win = np.hanning(nf)
    S = np.abs(np.fft.rfft(seg[idx] * win, axis=1)) ** 2 / (np.sum(win ** 2) * nf / 2)
    f = np.fft.rfftfreq(nf, 1 / sr)
    E = np.stack([10 * np.log10(S[:, (f >= lo) & (f < hi)].sum(1) + 1e-14) for lo, hi in bands])
    times = (i0 + hop * np.arange(k) + nf / 2) / sr
    return times, E


def onset_near(x, sr, t, rise_db=9.0, floor_db=-80.0):
    """The detected onset nearest t: a frame where some band jumps >= rise_db above its level 5-30 ms before."""
    times, E = band_db(x, sr, t - 0.35, t + 0.2, bands=BANDS[1:])
    tl_, El = band_db(x, sr, t - 0.35, t + 0.2, bands=BANDS[:1], nf=1024)  # 30-150 Hz needs 21 ms frames (47 Hz bins)
    k = min(len(times), len(tl_))
    times, E = times[:k], np.concatenate([El[:, :k], E[:, :k]])
    P = 10 ** (E / 10)
    c = np.concatenate([np.zeros((len(E), 1)), np.cumsum(P, 1)], 1)
    i = np.arange(len(times))
    lo, hi = np.clip(i - 30, 0, None), np.clip(i - 5, 0, None)
    base = 10 * np.log10((c[:, hi] - c[:, lo]) / np.maximum(hi - lo, 1) + 1e-14)
    O = np.where(E > floor_db, E - base, -np.inf).max(0)
    O[: 30] = np.where(times[:30] < 0.03, O[:30], -np.inf)  # need 30 ms of history (except at the very start)
    cross = np.nonzero((O >= rise_db) & (np.concatenate([[-np.inf], O[:-1]]) < rise_db))[0]
    if not len(cross):
        return None, float(O.max())
    j = cross[np.argmin(np.abs(times[cross] - t))]
    return float(times[j]), float(O[j])


def offset_near(x, sr, t, band, drop_db=10.0):
    """The detected stop nearest t: the frame where the band's level over the next 30 ms (after a 5 ms guard) is
    >= drop_db below the 30 ms before it (before a 5 ms guard): the centre of the largest drop of each run."""
    times, E = band_db(x, sr, t - 0.3, t + 0.3, bands=[band])
    P = 10 ** (E[0] / 10)
    c = np.concatenate([[0], np.cumsum(P)])
    i = np.arange(35, len(P) - 35)
    before = 10 * np.log10((c[i - 5] - c[i - 35]) / 30 + 1e-14)
    after = 10 * np.log10((c[i + 35] - c[i + 5]) / 30 + 1e-14)
    d = before - after
    ok = (d >= drop_db) & (before > -90)
    if not ok.any():
        return None, float(d.max())
    runs = np.split(np.nonzero(ok)[0], np.nonzero(np.diff(np.nonzero(ok)[0]) > 1)[0] + 1)
    best = [r[np.argmax(d[r])] for r in runs]
    j = min(best, key=lambda k: abs(times[i[k]] - t))
    return float(times[i[j]]), float(d[j])


def mp4_sync(path, mix, sr, marks):
    """The MP4's decoded audio against final/mix.wav: the offset (ms, + = the MP4 is late) at each mark (s), by
    cross-correlation of 0.6 s around it (+-60 ms), the audio/video stream durations and the decoded length."""
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-vn', '-f', 'f32le', '-ac', '2', '-ar', str(sr), '-'],
                       capture_output=True, check=True)
    a = np.frombuffer(p.stdout, np.float32).reshape(-1, 2).mean(1).astype(float)
    m = mix.mean(1)
    out = {}
    L, M = int(0.6 * sr), int(0.06 * sr)
    for t in marks:
        i = max(M, int(t * sr) - L // 3)
        ref = m[i:i + L]
        seg = a[i - M:i + L + M]
        if len(seg) < L + 2 * M:
            out[f'{t:.2f}'] = None
            continue
        c = np.correlate(seg, ref, 'valid')  # lag 0 at index M
        out[f'{t:.2f}'] = round((int(np.argmax(c)) - M) / sr * 1000, 2)
    q = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,duration', '-of', 'json', str(path)],
                       capture_output=True, text=True, check=True)
    durs = {st['codec_type']: float(st['duration']) for st in json.loads(q.stdout)['streams']}
    return {'offset_ms_at': out, 'audio_stream_s': durs.get('audio'), 'video_stream_s': durs.get('video'),
            'decoded_audio_s': round(len(a) / sr, 4)}


def momentary_series(x, sr, hpf=None):
    """Momentary loudness (ffmpeg ebur128, 400 ms) every 100 ms of a stereo buffer, optionally through a 4th-order
    high-pass at hpf Hz (the phone test: 250 Hz). Returns (window end times in s, LUFS)."""
    x = np.asarray(x, float)
    if hpf:
        sys.path.insert(0, str(HERE))
        import sound_design as sd
        x = sd.minphase(x, sd.hp(hpf, 4))
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-af',
                        'ebur128=framelog=info', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    rows = re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf)', p.stderr.decode())
    return np.array([float(a) for a, _ in rows]), np.array([float(b) if b != '-inf' else -120.0 for _, b in rows])


def scare_check(mix, sr, EV, man, scare, stinger=None, margin_db=1.0, mp4_audio=None):
    """VIDEO_RULES E2/E1 on the finished mix (and the MP4's audio):
      * loudest: the max momentary loudness over the windows holding the scare's first 0.4 s (ending 0.1-0.45 s after it)
        beats every voice line's max (its windows ending from 0.1 s after its start to 0.1 s after its end, clear of the
        scare's first 0.45 s), full range and through a 250 Hz high-pass (a phone);
      * the stinger: its true peak (from its event to the next voice line or +0.5 s) is >= margin_db under the scare's
        (from its event to the next voice line or +0.5 s), and its max momentary loudness is under the scare's."""
    sys.path.insert(0, str(HERE))
    import sound_design as sd
    t9 = EV[scare]
    lines = sorted([(m['t0'], m['t1'], f"{m['beat']} {m['speaker']}") for m in man if 'sync_of' not in m])
    out = {'scare': scare, 't': t9}
    ok = True
    for key, hpf in (('full', None), ('hp250', 250)):
        t, m = momentary_series(mix, sr, hpf)
        w9 = (t >= t9 + 0.1) & (t <= t9 + 0.45)
        clear = (t - 0.4 >= t9 + 0.45) | (t <= t9)
        per = {}
        for t0, t1, name in lines:
            w = (t >= t0 + 0.1) & (t <= t1 + 0.1) & clear
            if w.any():
                per[name] = round(float(m[w].max()), 2)
        top = max(per.items(), key=lambda kv: kv[1])
        sm = round(float(m[w9].max()), 2)
        out[key] = {'scare_M_max': sm, 'loudest_voice_line': top[0], 'its_M_max': top[1], 'margin_db': round(sm - top[1], 2), 'per_line': per}
        ok &= sm > top[1]
    out['loudest_ok'] = bool(ok)

    def win(ev):
        nxt = min([t0 for t0, _, _ in lines if t0 > EV[ev]] + [EV[ev] + 0.5])
        return EV[ev], min(nxt, EV[ev] + 0.5)
    if stinger:
        res = {}
        for name, x in (('mix.wav', mix),) + ((('mp4', mp4_audio),) if mp4_audio is not None else ()):
            (a0, a1), (b0, b1) = win(scare), win(stinger)
            seg = lambda u, v: x[int(u * sr):int(v * sr)]
            tp_s = float(20 * np.log10(sd.oversampled_peak(seg(a0, a1)).max() + 1e-12))
            tp_t = float(20 * np.log10(sd.oversampled_peak(seg(b0, b1)).max() + 1e-12))
            t, m = momentary_series(x, sr)
            ms = float(m[(t >= a0 + 0.1) & (t <= a0 + 0.45)].max())
            mt = float(m[(t >= b0 + 0.1) & (t <= b0 + 0.45)].max())
            res[name] = {'scare_window_s': [round(a0, 3), round(a1, 3)], 'stinger_window_s': [round(b0, 3), round(b1, 3)],
                         'scare_tp_dbtp': round(tp_s, 2), 'stinger_tp_dbtp': round(tp_t, 2), 'tp_margin_db': round(tp_s - tp_t, 2),
                         'scare_M_max': round(ms, 2), 'stinger_M_max': round(mt, 2), 'ok': bool(tp_s - tp_t >= margin_db and mt < ms)}
        out['stinger'] = {'event': stinger, 'margin_db': margin_db, **res, 'ok': all(r['ok'] for r in res.values())}
    return out


def ebur128_file(path):
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True, check=True)
    s = p.stderr[p.stderr.rfind('Summary:'):]
    get = lambda k: float(re.search(k + r':\s+(-?[\d.]+)', s).group(1))
    q = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', str(path), '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json',
                        '-f', 'null', '-'], capture_output=True, text=True, check=True)
    ln = json.loads(q.stderr[q.stderr.rfind('{'):q.stderr.rfind('}') + 1])
    return {'I_LUFS': get('I'), 'LRA_LU': get('LRA'), 'TP_dBTP': get('Peak'),
            'loudnorm': {k: float(ln[k]) for k in ('input_i', 'input_tp', 'input_lra', 'input_thresh')}}


SII_FC = np.array([160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000])
SII_W = np.array([.0083, .0095, .0150, .0289, .0440, .0578, .0653, .0711, .0818, .0844, .0882, .0898, .0868, .0844, .0771,
                  .0527, .0364, .0185])  # ANSI S3.5-1997 one-third-octave band importance (average speech); sums to 1
SII_MIN = 0.80  # ESII of every line in the mix (ANSI S3.5: an SII above 0.75 is good communication)
AUDIBLE_MIN_DB = 6.0  # every cue must stand this far out of the rest of the mix in some band at some moment


def sii(v, bg, sr, t0, t1, gain_db, floor_db=-80.0, frame=0.032):
    """Extended SII (Rhebergen & Versfeld 2005, after ANSI S3.5-1997 one-third-octave band importance) of a line: the
    line's long-term speech band spectrum (its speech frames) against the SHORT-TIME level of everything else in the
    mix (32 ms frames, 16 ms hop) plus a listening floor (floor_db mean-square per band at master level: a phone at
    normal volume in a quiet room); band audibility clip((S - N + 15) / 30, 0, 1), importance-weighted, averaged over
    the line's frames. Returns (ESII in the mix, ESII of the voice alone over the floor)."""
    k, hop = int(frame * sr), int(frame * sr) // 2
    idx = np.arange(int(t0 * sr), max(int(t0 * sr) + 1, int(t1 * sr) - k), hop)
    win = np.hanning(k)
    f = np.fft.rfftfreq(k, 1 / sr)
    def bands(x):
        X = np.abs(np.fft.rfft(x[idx[:, None] + np.arange(k)[None, :]] * win, axis=1)) ** 2 * 2 / win.sum() ** 2
        return np.stack([X[:, (f >= c * 2 ** (-1 / 6)) & (f < c * 2 ** (1 / 6))].sum(1) for c in SII_FC], 1)
    V, N = bands(v), bands(bg)
    act = V.sum(1) > V.sum(1).max() * 1e-3
    S = 10 * np.log10(V[act].mean(0) + 1e-20)
    floor = 10 ** ((floor_db - gain_db) / 10)
    A = lambda noise: float((np.clip((S[None, :] - 10 * np.log10(noise[act]) + 15) / 30, 0, 1) @ SII_W).mean())
    return A(N + floor), A(np.full_like(N, floor))


def speech_band_ratio(v, bg, sr, t0, t1):
    """Voice over everything else in 300-4000 Hz on the line's speech frames (20 ms): median and worst 100 ms (dB)."""
    i0, i1 = int(t0 * sr), int(t1 * sr)
    k = sr // 50
    def frames(x):
        seg = x[i0:i1]
        seg = seg[: len(seg) // k * k].reshape(-1, k) * np.hanning(k)
        S = np.abs(np.fft.rfft(seg, axis=1)) ** 2
        f = np.fft.rfftfreq(k, 1 / sr)
        return S[:, (f >= 300) & (f < 4000)].sum(1)
    pv, pb = frames(v), frames(bg)
    act = pv > pv.max() * 10 ** (-2.5)
    r = 10 * np.log10(pv[act] + 1e-14) - 10 * np.log10(pb[act] + 1e-14)
    w = np.convolve(pv, np.ones(5), 'valid'), np.convolve(pb, np.ones(5), 'valid')
    aw = w[0] > w[0].max() * 10 ** (-2.0)
    worst = float((10 * np.log10(w[0][aw] + 1e-14) - 10 * np.log10(w[1][aw] + 1e-14)).min())
    return float(np.median(r)), worst


def spectrogram(x, sr, w, h, fmin=30, fmax=16000, dyn=90):
    nf = 2048
    hop = max(1, len(x) // w)
    win = np.hanning(nf)
    xp = np.concatenate([np.zeros(nf // 2), x, np.zeros(nf)])
    idx = np.arange(nf)[None, :] + hop * np.arange(w)[:, None]
    S = np.abs(np.fft.rfft(xp[idx] * win, axis=1)) ** 2
    f = np.fft.rfftfreq(nf, 1 / sr)
    fl = np.geomspace(fmin, fmax, h)
    D = 10 * np.log10(S[:, np.clip(np.searchsorted(f, fl), 1, len(f) - 1)] + 1e-14)
    D = np.clip((D - (D.max() - dyn)) / dyn, 0, 1)
    return Image.fromarray(np.stack([D ** 0.6 * 255, D ** 1.4 * 230, D ** 3 * 130], -1).astype(np.uint8).transpose(1, 0, 2)[::-1])


def events_png(path, mix, stems, sr, events, total, hit_prefixes=('knock', 'closet'), cuts=None, rows=1):
    """The mix spectrogram (log frequency) over the three stems' levels, with every sync event marked (and, given
    `cuts` [(t, label)], every picture cut as a dashed grey line); rows > 1 splits the episode into that many rows,
    stacked. rows=1 without cuts is Part 1's picture."""
    W, SH, LH, TOP = 3600, 520, 110, 150
    RH = TOP + SH + 3 * LH + 40
    img = Image.new('RGB', (W + 70, RH * rows), (16, 16, 20))
    d = ImageDraw.Draw(img)
    fnt = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 15)
    big = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 20)
    span = total / rows
    k = sr // 100
    for row in range(rows):
        oy, ta, tb = row * RH, row * span, min(total, (row + 1) * span)
        ia, ib = int(round(ta * sr)), int(round(tb * sr))
        img.paste(spectrogram(mix[ia:ib], sr, W, SH), (60, oy + TOP))
        for fq in (50, 100, 200, 500, 1000, 2000, 5000, 10000):
            y = oy + TOP + SH - int(np.log(fq / 30) / np.log(16000 / 30) * SH)
            d.text((4, y - 8), f'{fq // 1000}k' if fq >= 1000 else str(fq), font=fnt, fill=(170, 170, 170))
        xs = lambda t: 60 + int((t - ta) / span * W)
        for r, (name, x) in enumerate(stems.items()):
            y0 = oy + TOP + SH + 10 + r * LH
            seg = x[ia:ib]
            lev = 10 * np.log10(np.mean(seg[: len(seg) // k * k].reshape(-1, k) ** 2, 1) + 1e-14)
            lev = np.clip((lev + 80) / 80, 0, 1)
            pts = [(60 + int(i / len(lev) * W * (tb - ta) / span), y0 + LH - 12 - int(v * (LH - 20))) for i, v in enumerate(lev)]
            d.line(pts, fill={'voice': (120, 200, 255), 'fx': (255, 190, 90), 'music': (190, 140, 255)}[name], width=1)
            d.text((4, y0 + 30), name, font=big, fill=(220, 220, 220))
            for db_ in (-60, -40, -20):
                yy = y0 + LH - 12 - int((db_ + 80) / 80 * (LH - 20))
                d.line([(60, yy), (60 + W, yy)], fill=(50, 50, 58))
        for s_ in range(int(np.ceil(ta)), int(tb) + 1):
            d.line([(xs(s_), oy + TOP + SH), (xs(s_), oy + TOP + SH + 6)], fill=(200, 200, 200))
            if s_ % 2 == 0 or rows > 1:
                d.text((xs(s_) - 6, oy + TOP + SH + 3 * LH + 16), str(s_), font=fnt, fill=(200, 200, 200))
        for t, label in (cuts or []):
            if ta <= t < tb or (row == rows - 1 and t == tb):
                x = xs(t)
                for y in range(oy + TOP - 6, oy + TOP + SH + 3 * LH, 12):
                    d.line([(x, y), (x, y + 6)], fill=(200, 200, 200), width=2)
                d.text((x + 3, oy + TOP + SH + 3 * LH + 2), label, font=fnt, fill=(200, 200, 200))
        evs = [e for e in events if ta <= e['t'] < tb or (row == rows - 1 and e['t'] == tb)]
        for i, e in enumerate(evs if rows > 1 else events):
            x = xs(e['t'])
            col = (255, 90, 90) if e['id'].startswith(tuple(hit_prefixes)) else (120, 255, 160)
            d.line([(x, oy + TOP - 8 - 28 * (i % 5)), (x, oy + TOP + SH + 3 * LH)], fill=col + (0,), width=1)
            d.text((x + 2, oy + TOP - 26 - 28 * (i % 5)), e['id'], font=fnt, fill=col)
    img.save(path)


EXTRA_SAME = {"mamm's": "mom's", 'brodie': 'brody', 'broadie': 'brody', 'broady': 'brody'}  # recognizer spellings, as align_words.NUM


def asr_match(rec, x, sr, text):
    sys.path.insert(0, str(HERE))
    import align_words as A
    heard, words = A.asr_words(rec, x.astype(np.float32), sr)
    nrm = lambda w: EXTRA_SAME.get(A.norm(w), A.norm(w))
    sn, hn = [nrm(w) for w in text.split()], [nrm(w) for w, _ in words]
    m = sum(b.size for b in difflib.SequenceMatcher(None, sn, hn, autojunk=False).get_matching_blocks())
    return heard, m / max(1, len(sn))


def asr_best(rec, x, sr, text, starts, end):
    """The recognizer is sensitive to where a clip starts: score a line over several start points, keep the best."""
    best = None
    for s0 in starts:
        h, r = asr_match(rec, x[int(s0 * sr):int(end * sr)], sr, text)
        if best is None or r > best[1]:
            best = (h, r)
    return best


def hf_env(x, sr, cut=5000.0, win=0.001):
    """The stem's level above `cut` Hz (4th-order high-pass, in the frequency domain) as a 1 ms RMS envelope in dBFS,
    one value per sample. The signal is padded with 0.5 s of silence at both ends first, so the filter's ringing does
    not wrap around the file (an FFT filter is circular)."""
    pad = int(0.5 * sr)
    n = len(x) + 2 * pad
    X = np.fft.rfft(np.concatenate([np.zeros(pad), x, np.zeros(pad)]))
    f = np.fft.rfftfreq(n, 1 / sr)
    y = np.fft.irfft(X / np.sqrt(1 + (cut / np.maximum(f, 1e-3)) ** 8), n)[pad:pad + len(x)]
    k = max(1, int(win * sr))
    c = np.concatenate([[0.0], np.cumsum(y ** 2)])
    i = np.arange(len(x))
    lo, hi = np.clip(i - k // 2, 0, len(x)), np.clip(i + k - k // 2, 0, len(x))
    return 10 * np.log10((c[hi] - c[lo]) / np.maximum(hi - lo, 1) + 1e-20)


def click_scan(stems, sr, cues, total, rise_db=12.0, floor_db=-80.0):
    """A click is a burst of broadband energy where a sound stops: at every place a cue ends (its end in the cue sheet,
    inside the file; the hard cuts and the scripted silence are cue ends) and at the file's end, the stem's level above 5 kHz in
    the 2 ms around the edge must not jump rise_db over its level in the 4-20 ms before it (a fade-out or a natural
    decay only falls). Edges where another cue starts on the same stem from 5 ms before to 3 ms after are left out
    (that hit's own sharp onset lands in the 2 ms around the edge, not in the 4-20 ms it is compared with). Returns one row per edge."""
    env = {b: hf_env(x.mean(1), sr) for b, x in stems.items()}
    edges = set()
    starts = {}
    for c in cues:
        starts.setdefault(c['stem'], []).append(c['t'])
    for c in cues:
        if c['end'] < total - 1e-3:
            edges.add((c['stem'], round(c['end'], 4), c['id']))
    for b in stems:
        edges.add((b, round(total, 4), 'end of file'))
    rows = []
    for b, t, what in sorted(edges, key=lambda e: (e[1], e[0])):
        if any(t - 0.005 <= t0 <= t + 0.003 for t0 in starts.get(b, [])) and what != 'end of file':
            continue
        i = min(len(env[b]) - 1, int(round(t * sr)))
        at = env[b][max(0, i - int(0.002 * sr)):i + int(0.002 * sr) + 1].max()
        before = env[b][max(0, i - int(0.020 * sr)):max(1, i - int(0.004 * sr))].max()
        jump = at - before
        bad = bool(at > floor_db and jump > rise_db)
        rows.append({'stem': b, 't': t, 'edge': what, 'hf_db': round(float(at), 1), 'hf_before_db': round(float(before), 1),
                     'jump_db': round(float(jump), 1), 'click': bad})
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('episode_dir')
    ap.add_argument('--mp4', default=None)
    ap.add_argument('--no-asr', action='store_true')
    ap.add_argument('--out', default=None, help='write sound_check.json and the pictures here (default: <episode>/final)')
    a = ap.parse_args()
    ep = Path(a.episode_dir)
    cfg, has_cfg = load_config(ep)
    OFFSET_EVENTS, NONE_EVENTS, VOICE_EVENTS = cfg['offset_events'], cfg['none_events'], cfg['voice_events']
    out_dir = Path(a.out) if a.out else ep / 'final'
    out_dir.mkdir(parents=True, exist_ok=True)
    print('episode config:', ep / 'edit' / 'sound_check_config.json' if has_cfg else "none (Part 1's defaults)")
    tl = json.loads((ep / 'edit' / 'timeline.json').read_text())
    cues = json.loads((ep / 'edit' / 'sound_cues.json').read_text())
    beats = {b['id']: b for b in json.loads((ep / 'beats.json').read_text())['beats']}
    man = json.loads((ep / 'audio' / 'lines' / 'manifest.json').read_text())
    WTL = json.loads((ep / 'audio' / 'word_times.json').read_text())['lines']
    WT = {(l['beat'], l.get('sentence')): l for l in WTL}  # (Part 2 has several lines per beat, one per sentence)
    stems = {}
    for b in ('voice', 'fx', 'music'):
        x, sr = sf.read(ep / 'final' / 'stems' / f'{b}.wav', dtype='float64')
        stems[b] = x
    mix, sr2 = sf.read(ep / 'final' / 'mix.wav', dtype='float64')
    assert sr2 == sr
    mono = {k: v.mean(1) for k, v in stems.items()}
    mixm = mix.mean(1)
    total = len(mixm) / sr
    EV = {e['id']: e['t'] for e in tl['events']}
    by_event = {}
    for c in cues['cues']:
        if c['event']:
            by_event.setdefault(c['event'], []).append(c)
    rows, ok_all = [], True

    # ------------------------------------------------ sync events
    for e in tl['events']:
        eid, t = e['id'], e['t']
        row = {'event': eid, 't': t, 'sound': e['sound']}
        cs = by_event.get(eid, [])
        row['cues'] = [c['id'] for c in cs]
        row['placed_err_ms'] = round(max([abs(c['t'] - t) * 1000 for c in cs] or [0]), 2)
        if eid in NONE_EVENTS:
            row.update(kind='none', ok=not cs, detail='no sound by spec' + ('' if not cs else ' (but a cue is placed!)'))
        elif eid in VOICE_EVENTS:
            wt = next((w['start'] for l in WTL for w in l['words'] if abs(w['start'] - t) < 1e-3), None)
            det, strength = onset_near(mono['voice'], sr, t) if eid in cfg['voice_onset_events'] else (wt, None)
            err = None if det is None else det - t
            row.update(kind='voice', detected=det, err_ms=None if err is None else round(err * 1000, 1),
                       ok=err is not None and abs(err) <= TOL, detail='voice word (the line itself)')
        elif eid in OFFSET_EVENTS:
            det, drop = offset_near(mono['fx'], sr, t, OFFSET_EVENTS[eid])
            err = None if det is None else det - t
            row.update(kind='offset', detected=det, err_ms=None if err is None else round(err * 1000, 1), drop_db=round(drop, 1),
                       ok=err is not None and abs(err) <= TOL)
        else:
            det, strength = onset_near(mono['fx'], sr, t)
            err = None if det is None else det - t
            own = max([c['onset_ms'] for c in cs if c.get('onset_ms') is not None] or [None], key=lambda v: -1 if v is None else v)
            row.update(kind='onset', detected=det, err_ms=None if err is None else round(err * 1000, 1), own_onset_ms=own,
                       rise_db=round(strength, 1), ok=bool(cs) and row['placed_err_ms'] < 0.5 and err is not None and abs(err) <= TOL
                       and own is not None and own <= 1000 * TOL)
        ok_all &= row['ok']
        rows.append(row)

    # ------------------------------------------------ cues without a timeline event (word / beat anchors): onset and hard stops
    crow = []
    starts_on = {}
    for c in cues['cues']:
        starts_on.setdefault(c['stem'], []).append(c['t'])
    for c in cues['cues']:
        if c['event'] or c['stem'] == 'voice':
            continue
        r = {'cue': c['id'], 'stem': c['stem'], 't': c['t'], 'end': c['end'], 'anchor': c['anchor']}
        if c.get('attack_ms') is not None and c['attack_ms'] <= 8:  # a hit (a swell or a fade-in has no onset to test)
            det, rise = onset_near(mono[c['stem']], sr, c['t'])
            r.update(onset=det, onset_err_ms=None if det is None else round((det - c['t']) * 1000, 1),
                     onset_ok=det is not None and abs(det - c['t']) <= TOL)
        else:
            r.update(onset='fades in', onset_ok=True)
        if c.get('hard_end'):
            other = [t0 for t0 in starts_on[c['stem']] if abs(t0 - c['end']) < 0.06]
            spans = [o['id'] for o in cues['cues'] if o['stem'] == c['stem'] and o is not c and o['t'] < c['end'] - 0.05 < c['end'] + 0.05 < o['end']
                     and o['id'] != c['id']]
            if other:
                r.update(stop='n/a: another cue starts on the cut', stop_ok=True)
            elif spans:
                r.update(stop=f"n/a: cut under '{spans[0]}', which plays on across it (cut by construction at the cue sheet's end)", stop_ok=True)
            else:
                det, drop = offset_near(mono[c['stem']], sr, c['end'], (40, 16000), drop_db=6.0)
                r.update(stop=det, stop_err_ms=None if det is None else round((det - c['end']) * 1000, 1), stop_drop_db=round(drop, 1),
                         stop_ok=det is not None and abs(det - c['end']) <= TOL)
        r['ok'] = r['onset_ok'] and r.get('stop_ok', True)
        crow.append(r)

    # ------------------------------------------------ the dead silence before the closet knock (or the episode's windows)
    def silence_window(w):
        at = lambda v: float(v) if isinstance(v, (int, float)) else EV[v]
        s0, s1 = at(w['start']), at(w['end'])
        need = w.get('mix_silent_min_s', 1.0)
        i0, i1 = int(round(s0 * sr)), int(round(s1 * sr))
        over = [m for m in man if m['t0'] < s1 < m['t1']]  # a line still speaking at the window's end: no silent tail
        v_end = s1 if over else max(m['t1'] for m in man if m['t1'] <= s1)
        if w.get('from') == 'start':  # (the silence counts from the window's start: something else ends there)
            v_end = max(v_end, s0)
        j0 = int(np.ceil(v_end * sr))
        r = {'window': [s0, s1], 'fx_max': float(np.abs(stems['fx'][i0:i1]).max()), 'music_max': float(np.abs(stems['music'][i0:i1]).max()),
             'voice_ends': round(v_end, 3), 'mix_silent_from': round(v_end, 3), 'mix_silent_s': round(s1 - v_end, 3),
             'mix_max_dbfs': float(20 * np.log10(np.abs(mix[j0:i1]).max() + 1e-12)) if i1 > j0 else None}
        r['knock_onset_in_mix'], _ = onset_near(mixm, sr, s1)
        r['ok'] = (r['fx_max'] == 0 and r['music_max'] == 0 and r['mix_silent_s'] >= need
                   and (r['mix_max_dbfs'] is None or r['mix_max_dbfs'] < -90))
        if 'name' in w:  # (an episode's list of windows: say what each is and what it needs)
            gaps, prev = [], s0
            for m in sorted(man, key=lambda m: m['t0']):
                if m['t1'] > s0 and m['t0'] < s1:
                    gaps.append((prev, max(prev, m['t0'])))
                    prev = max(prev, m['t1'])
            gaps.append((prev, s1) if prev < s1 else (s1, s1))
            g = max(gaps, key=lambda ab: ab[1] - ab[0])
            ga, gb = int(np.ceil(g[0] * sr)), int(g[1] * sr)
            r = {'name': w['name'], 'mix_silent_min_s': need, **r, 'longest_voice_free_s': round(g[1] - g[0], 3),
                 'longest_voice_free_span': [round(g[0], 4), round(g[1], 4)],
                 'its_mix_max_dbfs': float(20 * np.log10(np.abs(mix[ga:gb]).max() + 1e-12)) if gb > ga else None}
        return r
    sil_list = isinstance(cfg['silence'], list)
    sil = [silence_window(w) for w in cfg['silence']] if sil_list else silence_window(cfg['silence'])
    # the very end: hard cut, so the loop drops into the opening knock
    tail = {'rms_last_100ms_dbfs': round(float(10 * np.log10(np.mean(mix[-int(0.1 * sr):] ** 2) + 1e-20)), 1),
            'last_sample_dbfs': round(float(20 * np.log10(np.abs(mix[-1]).max() + 1e-12)), 1), 'length_s': round(total, 4)}

    # ------------------------------------------------ loudness
    loud = {'mix.wav': ebur128_file(ep / 'final' / 'mix.wav')}
    mp4 = None
    if a.mp4 and Path(a.mp4).exists():
        loud[Path(a.mp4).name] = ebur128_file(a.mp4)
        mp4 = mp4_sync(a.mp4, mix, sr, [EV[k] for k in cfg['mp4_marks']])
        offs = [v for v in mp4['offset_ms_at'].values() if v is not None]
        mp4['ok'] = bool(offs) and max(abs(v) for v in offs) <= 1000 * TOL and loud[Path(a.mp4).name]['TP_dBTP'] <= cfg['tp_max_mp4'] + 1e-9
        print('mp4:', mp4)
    mp4_audio = None
    if a.mp4 and Path(a.mp4).exists():
        q = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(a.mp4), '-vn', '-f', 'f32le', '-ac', '2', '-ar', str(sr), '-'],
                           capture_output=True, check=True)
        mp4_audio = np.frombuffer(q.stdout, np.float32).reshape(-1, 2).astype(float)
    if sil_list and mp4_audio is not None:  # the same silences on the MP4's audio: the longest run under -90 dBFS around
        # the mix's silent span (50 ms either side: the AAC frames smear a sound's edges by a few ms, and the pre-echo of a
        # hit can reach ~20 ms ahead of it), which must be as long as the window asks
        thr = 10 ** (-90 / 20)
        for w in sil:
            if w['mix_silent_min_s'] > 0:
                j0, i1 = int(np.ceil((w['mix_silent_from'] - 0.05) * sr)), int(round((w['window'][1] + 0.05) * sr))
                q = np.abs(mp4_audio[j0:i1]).max(axis=1) < thr
                best, run, at, start = 0, 0, j0, j0
                for k, v in enumerate(q):
                    run = run + 1 if v else 0
                    if run == 1:
                        start = j0 + k
                    if run > best:
                        best, at = run, start
                w['mp4_silent_s'] = round(best / sr, 4)
                w['mp4_silent_span'] = [round(at / sr, 4), round((at + best) / sr, 4)]

    # ------------------------------------------------ voices on top
    bg = mono['fx'] + mono['music']
    vrows = []
    rec = None
    if not a.no_asr:
        sys.path.insert(0, str(HERE))
        import align_words as A
        rec = A.recognizer()
    for k, m in enumerate(man):
        med, worst = speech_band_ratio(mono['voice'], bg, sr, m['t0'], m['t1'])
        r = {'beat': m['beat'], 'speaker': m['speaker'], 'speech_band_db_median': round(med, 1), 'speech_band_db_worst100ms': round(worst, 1)}
        i0, i1 = int(m['t0'] * sr), int(m['t1'] * sr)
        rv = 10 * np.log10(np.mean(mono['voice'][i0:i1] ** 2) + 1e-14)
        rm = 10 * np.log10(np.mean(mono['music'][i0:i1] ** 2) + 1e-14)
        r['music_under_voice_db'] = float(round(rv - rm, 1)) if rm > -100 else None
        s_mix, s_ref = sii(mono['voice'], bg, sr, m['t0'], m['t1'], cues['master']['gain_db'])
        r.update(sii_mix=round(s_mix, 3), sii_voice_alone=round(s_ref, 3), sii_loss=round(s_ref - s_mix, 3),
                 sii_ok=s_mix >= SII_MIN)
        if rec is not None:
            prev = man[k - 1]['t1'] + 0.01 if k else 0.0
            starts = sorted({max(prev, m['t0'] - d) for d in (0.02, 0.12, 0.25)})
            end = min(m['t1'] + 0.05, man[k + 1]['t0'] - 0.01 if k + 1 < len(man) else total)
            hv, mv = asr_best(rec, mono['voice'], sr, m['text'], starts, end)
            hm, mm = asr_best(rec, mixm, sr, m['text'], starts, end)
            r.update(heard_voice=hv, match_voice=round(mv, 2), heard_mix=hm, match_mix=round(mm, 2), dry_match=WT[(m['beat'], m.get('sentence'))]['match'],
                     masked=mm < mv)
        vrows.append(r)

    # ------------------------------------------------ pictures
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(ep / 'final' / 'mix.wav'), '-lavfi',
                    'showspectrumpic=s=2400x900:mode=combined:color=intensity:scale=log:fscale=log:legend=1:drange=100',  # (start/stop with a log scale folds the picture in ffmpeg 6.1)
                    str(out_dir / 'mix-spectrogram.png')], check=True)
    ep_png = cfg['events_png']
    events_png(out_dir / 'sound-events.png', mixm, mono, sr, tl['events'], total, cfg['hit_prefixes'],
               cuts=[(c['t'], f"cut {c['from']}>{c['to']}") for c in tl.get('cuts', [])] if ep_png.get('cuts') else None,
               rows=ep_png.get('rows', 1))

    # ------------------------------------------------ every cue stands out of the mix somewhere (sound_design.audibility)
    aud = [{'cue': c['id'], 't': c['t'], 'audible_db': c['audible_db'], 'band_hz': c['audible_band_hz'], 'at_s': c['audible_at_s']}
           for c in cues['cues'] if 'audible_db' in c]
    weak = [x for x in aud if x['audible_db'] < AUDIBLE_MIN_DB]
    out = {'events': rows, 'cues': crow, 'silence': sil, 'end': tail, 'loudness': loud, 'voices': vrows, 'all_events_ok': bool(ok_all),
           'all_cues_ok': all(r['ok'] for r in crow), 'audibility': {'min_db': AUDIBLE_MIN_DB, 'measured': len(aud), 'weak': weak,
           'weakest': sorted(aud, key=lambda x: x['audible_db'])[:8]},
           'all_voices_sii_ok': all(r['sii_ok'] for r in vrows), 'mp4': mp4}
    (out_dir / 'sound_check.json').write_text(json.dumps(out, indent=1))
    for r in rows:
        print(f"{r['event']:15s} {r['t']:7.3f}  {r['kind']:6s} {'OK ' if r['ok'] else 'BAD'}  "
              + (f"detected {r['detected']:.3f} ({r['err_ms']:+.1f} ms)" if r.get('detected') is not None else r.get('detail', 'NOT DETECTED'))
              + (f"  rise {r['rise_db']} dB, own onset +{r['own_onset_ms']} ms" if 'rise_db' in r else '') + (f"  drop {r['drop_db']} dB" if 'drop_db' in r else ''))
    for r in crow:
        print(f"  cue {r['cue']:34s} {r['stem']:5s} {r['t']:7.3f}  {'OK ' if r['ok'] else 'BAD'}  onset "
              + (f"{r['onset_err_ms']:+.1f} ms" if isinstance(r['onset'], float) else str(r['onset']))
              + (f"  stop {r['stop_err_ms']:+.1f} ms ({r['stop_drop_db']} dB)" if isinstance(r.get('stop'), float) else (f"  stop {r['stop']}" if 'stop' in r else '')))
    print('silence:', sil)
    print('end:', tail)
    for k, v in loud.items():
        print('loudness', k, v)
    print(f"audibility: {len(aud)} cues measured, {len(weak)} under +{AUDIBLE_MIN_DB:.0f} dB; weakest:",
          ', '.join(f"{x['cue']} {x['audible_db']:+.1f} dB @ {x['band_hz']} Hz" for x in out['audibility']['weakest'][:5]))
    for r in vrows:
        print(f"{r['beat']} {r['speaker']:10s} ESII {r['sii_mix']:.2f} (alone {r['sii_voice_alone']:.2f}, loss {r['sii_loss']:+.3f}{' <-- MASKED' if not r['sii_ok'] else ''})"
              f" band {r['speech_band_db_median']:5.1f} dB (worst {r['speech_band_db_worst100ms']:5.1f})"
              + (f" music -{r['music_under_voice_db']:4.1f}" if r['music_under_voice_db'] is not None else '         ')
              + (f"  ASR voice {r['match_voice']:.2f} mix {r['match_mix']:.2f}{' <-- masked?' if r['masked'] else ''} | {r['heard_mix']}" if 'match_mix' in r else ''))
    mu = [r['music_under_voice_db'] for r in vrows if r['music_under_voice_db'] is not None]
    if mu:
        print(f"music under the voices: median {np.median(mu):.1f} dB (lines with music: {len(mu)}, range {min(mu):.1f}..{max(mu):.1f})")
        out['music_under_voice_db_median'] = float(np.median(mu))
        (out_dir / 'sound_check.json').write_text(json.dumps(out, indent=1))
    print('ALL EVENTS OK' if ok_all else 'SOME EVENTS FAILED', '| all cues OK' if out['all_cues_ok'] else '| SOME CUES FAILED',
          '| no voice masked (SII)' if out['all_voices_sii_ok'] else '| A VOICE IS MASKED (SII)', '| no weak cue' if not weak else f'| {len(weak)} WEAK CUES')

    # ------------------------------------------------ the summary: every H1 sound check, PASS/FAIL with its measured value
    checks = []

    def chk(name, ok, measured):
        checks.append({'name': name, 'pass': bool(ok), 'measured': measured})
    bad_ev = [r['event'] for r in rows if not r['ok']]
    on = [r for r in rows if r['kind'] == 'onset']
    chk('sync: every event cue on its event (<= 0.5 ms) and its onset detected in the fx stem within +-1 frame', not bad_ev,
        f"{len(rows)} events ({len(on)} onsets, worst placement {max([r['placed_err_ms'] for r in on] or [0])} ms, worst onset "
        f"{max([abs(r['err_ms']) for r in on if r.get('err_ms') is not None] or [0]):.1f} ms); failed: {bad_ev or 'none'}")
    bad_c = [r['cue'] for r in crow if not r['ok']]
    chk('cues without an event: onsets within +-1 frame, scripted stops dropping >= 6 dB within +-1 frame', not bad_c,
        f"{len(crow)} cues; failed: {bad_c or 'none'}")
    if not sil_list:
        chk('silence window: fx and music exactly 0, mix < -90 dBFS, >= 1.0 s', sil['ok'],
            f"fx max {sil['fx_max']}, music max {sil['music_max']} over {sil['window'][0]:.3f}-{sil['window'][1]:.3f} s; mix {sil['mix_max_dbfs']:.1f} dBFS "
            f"for {sil['mix_silent_s']:.3f} s from {sil['mix_silent_from']:.3f} s")
    for w in (sil if sil_list else []):
        mm = 'n/a' if w['mix_max_dbfs'] is None else f"{w['mix_max_dbfs']:.1f} dBFS"
        chk(f"silence window '{w['name']}': fx and music exactly 0; the mix < -90 dBFS for >= {w['mix_silent_min_s']:g} s before its end",
            w['ok'], f"fx max {w['fx_max']}, music max {w['music_max']} over {w['window'][0]:.3f}-{w['window'][1]:.3f} s; mix {mm} for "
            f"{w['mix_silent_s']:.3f} s from {w['mix_silent_from']:.3f} s (longest voice-free span {w['longest_voice_free_s']:.3f} s, "
            f"{w['longest_voice_free_span']}, mix max {w['its_mix_max_dbfs']} dBFS)")
    last = {b: float(np.abs(x[-1]).max()) for b, x in stems.items()}
    chk('the file ends on digital silence (last sample of the mix and every stem)', tail['last_sample_dbfs'] <= -90 and max(last.values()) == 0.0,
        f"mix last sample {tail['last_sample_dbfs']} dBFS, stems {last}, last 100 ms {tail['rms_last_100ms_dbfs']} dBFS RMS")
    lw = loud['mix.wav']
    chk(f"loudness {cfg['lufs_target']} LUFS +-{cfg['lufs_tol']} (mix.wav)", abs(lw['I_LUFS'] - cfg['lufs_target']) <= cfg['lufs_tol'] + 1e-9,
        f"{lw['I_LUFS']} LUFS (loudnorm {lw['loudnorm']['input_i']}), LRA {lw['LRA_LU']} LU")
    chk(f"true peak <= {cfg['tp_max_wav']} dBTP (mix.wav)", lw['TP_dBTP'] <= cfg['tp_max_wav'] + 1e-9,
        f"{lw['TP_dBTP']} dBTP (loudnorm {lw['loudnorm']['input_tp']})")
    if mp4:
        lm = loud[Path(a.mp4).name]
        chk(f"MP4: loudness and true peak <= {cfg['tp_max_mp4']} dBTP, audio within 1 frame of the mix", mp4['ok']
            and abs(lm['I_LUFS'] - cfg['lufs_target']) <= 0.1, f"{lm['I_LUFS']} LUFS, {lm['TP_dBTP']} dBTP, offsets {mp4['offset_ms_at']} ms")
    mw = [w for w in (sil if sil_list else []) if 'mp4_silent_s' in w]
    if mw:
        chk('MP4: every silence window with a minimum holds that much silence (< -90 dBFS) on the MP4\'s audio too', all(
            w['mp4_silent_s'] >= w['mix_silent_min_s'] for w in mw),
            '; '.join(f"'{w['name']}': mix {w['mix_silent_s']:.3f} s, MP4 {w['mp4_silent_s']:.3f} s "
                      f"({w['mp4_silent_span'][0]:.4f}-{w['mp4_silent_span'][1]:.4f} s), needs {w['mix_silent_min_s']:g} s" for w in mw))
    s = [r['sii_mix'] for r in vrows]
    chk(f'intelligibility: extended SII >= {SII_MIN} on every line (target 0.90)', out['all_voices_sii_ok'],
        f"min {min(s):.3f} ({vrows[int(np.argmin(s))]['beat']}), lines under 0.90: "
        f"{[(r['beat'], r['sii_mix']) for r in vrows if r['sii_mix'] < 0.90] or 'none'}")
    lo_, hi_ = cfg['music_under_voice_db']
    mu_rows = [(r['beat'], r['music_under_voice_db']) for r in vrows if r['music_under_voice_db'] is not None]
    off = [(b, v) for b, v in mu_rows if b not in cfg['faint_beds'] and not lo_ <= v <= hi_]
    chk(f'music {lo_:g}-{hi_:g} dB under the voice on every line (faint beds {cfg["faint_beds"]} excepted)', not off,
        f"{len(mu_rows)} lines with music: {mu_rows}; out of the band: {off or 'none'}")
    chk(f'audibility: every cue >= +{AUDIBLE_MIN_DB:.0f} dB over the rest of the mix in some third-octave band', not weak,
        f"{len(aud)} cues measured, weakest {[(x['cue'], x['audible_db']) for x in out['audibility']['weakest'][:3]]}; weak: {[x['cue'] for x in weak] or 'none'}")
    clicks = click_scan(stems, sr, cues['cues'], total)
    out['clicks'] = clicks
    cl = [r for r in clicks if r['click']]
    chk('no clicks at any cue end, hard cut or the file ends (level above 5 kHz never jumps > 12 dB as a sound stops)', not cl,
        f"{len(clicks)} edges checked, largest jump {max([r['jump_db'] for r in clicks] or [0]):+.1f} dB; clicks: "
        f"{[(r['stem'], r['t'], r['edge']) for r in cl] or 'none'}")
    pk = {b: round(float(20 * np.log10(np.abs(x).max() + 1e-12)), 2) for b, x in stems.items()}
    chk('no stem clipping (every stem < 0 dBFS)', max(pk.values()) < 0, f'stem peaks {pk} dBFS')
    if cfg['biggest_scare']:  # (an episode's config names it; Part 1's defaults do not, so its results are unchanged)
        ma = mp4_audio
        sc = scare_check(mix, sr, EV, man, cfg['biggest_scare'], cfg['stinger'], cfg['stinger_margin_db'], ma)
        out['biggest_scare'] = sc
        chk(f"the biggest scare ({cfg['biggest_scare']}) is the loudest moment on full range AND on a phone (250 Hz high-pass), "
            'every voice line included (max momentary loudness, mix.wav)', sc['loudest_ok'],
            '; '.join(f"{k}: {sc[k]['scare_M_max']} LUFS M against {sc[k]['its_M_max']} ({sc[k]['loudest_voice_line']}), margin {sc[k]['margin_db']:+.2f} dB"
                      for k in ('full', 'hp250')))
        if 'stinger' in sc:
            st = sc['stinger']
            chk(f"the stinger ({st['event']}) stays under the biggest scare: true peak >= {st['margin_db']:g} dB under it, loudness under it",
                st['ok'], '; '.join(f"{k}: true peak {v['stinger_tp_dbtp']} against {v['scare_tp_dbtp']} dBTP (margin {v['tp_margin_db']:+.2f} dB), "
                                    f"M {v['stinger_M_max']} against {v['scare_M_max']} LUFS" for k, v in st.items() if isinstance(v, dict)))
    out['checks'] = checks
    out['all_checks_pass'] = all(c['pass'] for c in checks)
    (out_dir / 'sound_check.json').write_text(json.dumps(out, indent=1))
    print('\nH1 sound checks:')
    for c in checks:
        print(f"  {'PASS' if c['pass'] else 'FAIL'}  {c['name']}: {c['measured']}")
    print('ALL SOUND CHECKS PASS' if out['all_checks_pass'] else 'SOME SOUND CHECKS FAIL')


if __name__ == '__main__':
    main()
