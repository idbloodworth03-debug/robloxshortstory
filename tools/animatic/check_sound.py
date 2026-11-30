#!/usr/bin/env python3
"""Check an episode's sound against its sync events and mix targets.

    tools/animatic/.venv/bin/python tools/animatic/check_sound.py series/dont-open-the-door/ep01 [--mp4 FILE] [--no-asr]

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
Writes final/sound_check.json, final/mix-spectrogram.png (ffmpeg showspectrumpic) and final/sound-events.png
(spectrogram + stem levels with every event marked).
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


def events_png(path, mix, stems, sr, events, total):
    """The mix spectrogram (log frequency) over the three stems' levels, with every sync event marked."""
    W, SH, LH, TOP = 3600, 520, 110, 150
    img = Image.new('RGB', (W + 70, TOP + SH + 3 * LH + 40), (16, 16, 20))
    d = ImageDraw.Draw(img)
    fnt = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 15)
    big = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 20)
    img.paste(spectrogram(mix, sr, W, SH), (60, TOP))
    for fq in (50, 100, 200, 500, 1000, 2000, 5000, 10000):
        y = TOP + SH - int(np.log(fq / 30) / np.log(16000 / 30) * SH)
        d.text((4, y - 8), f'{fq // 1000}k' if fq >= 1000 else str(fq), font=fnt, fill=(170, 170, 170))
    xs = lambda t: 60 + int(t / total * W)
    k = sr // 100
    for r, (name, x) in enumerate(stems.items()):
        y0 = TOP + SH + 10 + r * LH
        lev = 10 * np.log10(np.mean(x[: len(x) // k * k].reshape(-1, k) ** 2, 1) + 1e-14)
        lev = np.clip((lev + 80) / 80, 0, 1)
        pts = [(60 + int(i / len(lev) * W), y0 + LH - 12 - int(v * (LH - 20))) for i, v in enumerate(lev)]
        d.line(pts, fill={'voice': (120, 200, 255), 'fx': (255, 190, 90), 'music': (190, 140, 255)}[name], width=1)
        d.text((4, y0 + 30), name, font=big, fill=(220, 220, 220))
        for db_ in (-60, -40, -20):
            yy = y0 + LH - 12 - int((db_ + 80) / 80 * (LH - 20))
            d.line([(60, yy), (60 + W, yy)], fill=(50, 50, 58))
    for s_ in range(0, int(total) + 1):
        d.line([(xs(s_), TOP + SH), (xs(s_), TOP + SH + 6)], fill=(200, 200, 200))
        if s_ % 2 == 0:
            d.text((xs(s_) - 6, TOP + SH + 3 * LH + 16), str(s_), font=fnt, fill=(200, 200, 200))
    for i, e in enumerate(events):
        x = xs(e['t'])
        col = (255, 90, 90) if e['id'].startswith(('knock', 'closet')) else (120, 255, 160)
        d.line([(x, TOP - 8 - 28 * (i % 5)), (x, TOP + SH + 3 * LH)], fill=col + (0,), width=1)
        d.text((x + 2, TOP - 26 - 28 * (i % 5)), e['id'], font=fnt, fill=col)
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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('episode_dir')
    ap.add_argument('--mp4', default=None)
    ap.add_argument('--no-asr', action='store_true')
    a = ap.parse_args()
    ep = Path(a.episode_dir)
    tl = json.loads((ep / 'edit' / 'timeline.json').read_text())
    cues = json.loads((ep / 'edit' / 'sound_cues.json').read_text())
    beats = {b['id']: b for b in json.loads((ep / 'beats.json').read_text())['beats']}
    man = json.loads((ep / 'audio' / 'lines' / 'manifest.json').read_text())
    WT = {l['beat']: l for l in json.loads((ep / 'audio' / 'word_times.json').read_text())['lines']}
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
            wt = next((w['start'] for l in WT.values() for w in l['words'] if abs(w['start'] - t) < 1e-3), None)
            det, strength = onset_near(mono['voice'], sr, t) if eid == 'coming' else (wt, None)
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

    # ------------------------------------------------ the dead silence before the closet knock
    s0, s1 = EV['hum-cut'], EV['closet-knock']
    i0, i1 = int(round(s0 * sr)), int(round(s1 * sr))
    v_end = max(m['t1'] for m in man if m['t1'] <= s1)
    j0 = int(np.ceil(v_end * sr))
    sil = {'window': [s0, s1], 'fx_max': float(np.abs(stems['fx'][i0:i1]).max()), 'music_max': float(np.abs(stems['music'][i0:i1]).max()),
           'voice_ends': round(v_end, 3), 'mix_silent_from': round(v_end, 3), 'mix_silent_s': round(s1 - v_end, 3),
           'mix_max_dbfs': float(20 * np.log10(np.abs(mix[j0:i1]).max() + 1e-12))}
    knock_on, _ = onset_near(mixm, sr, s1)
    sil['knock_onset_in_mix'] = knock_on
    sil['ok'] = sil['fx_max'] == 0 and sil['music_max'] == 0 and sil['mix_max_dbfs'] < -90 and sil['mix_silent_s'] >= 1.0
    # the very end: hard cut, so the loop drops into the opening knock
    tail = {'rms_last_100ms_dbfs': round(float(10 * np.log10(np.mean(mix[-int(0.1 * sr):] ** 2) + 1e-20)), 1),
            'last_sample_dbfs': round(float(20 * np.log10(np.abs(mix[-1]).max() + 1e-12)), 1), 'length_s': round(total, 4)}

    # ------------------------------------------------ loudness
    loud = {'mix.wav': ebur128_file(ep / 'final' / 'mix.wav')}
    mp4 = None
    if a.mp4 and Path(a.mp4).exists():
        loud[Path(a.mp4).name] = ebur128_file(a.mp4)
        mp4 = mp4_sync(a.mp4, mix, sr, [EV['knock-1'], EV['knock-4'], EV['closet-knock'], EV['freeze']])
        offs = [v for v in mp4['offset_ms_at'].values() if v is not None]
        mp4['ok'] = bool(offs) and max(abs(v) for v in offs) <= 1000 * TOL and loud[Path(a.mp4).name]['TP_dBTP'] <= -1.0
        print('mp4:', mp4)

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
        r['music_under_voice_db'] = round(rv - rm, 1) if rm > -100 else None
        s_mix, s_ref = sii(mono['voice'], bg, sr, m['t0'], m['t1'], cues['master']['gain_db'])
        r.update(sii_mix=round(s_mix, 3), sii_voice_alone=round(s_ref, 3), sii_loss=round(s_ref - s_mix, 3),
                 sii_ok=s_mix >= SII_MIN)
        if rec is not None:
            prev = man[k - 1]['t1'] + 0.01 if k else 0.0
            starts = sorted({max(prev, m['t0'] - d) for d in (0.02, 0.12, 0.25)})
            end = min(m['t1'] + 0.05, man[k + 1]['t0'] - 0.01 if k + 1 < len(man) else total)
            hv, mv = asr_best(rec, mono['voice'], sr, m['text'], starts, end)
            hm, mm = asr_best(rec, mixm, sr, m['text'], starts, end)
            r.update(heard_voice=hv, match_voice=round(mv, 2), heard_mix=hm, match_mix=round(mm, 2), dry_match=WT[m['beat']]['match'],
                     masked=mm < mv)
        vrows.append(r)

    # ------------------------------------------------ pictures
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(ep / 'final' / 'mix.wav'), '-lavfi',
                    'showspectrumpic=s=2400x900:mode=combined:color=intensity:scale=log:fscale=log:legend=1:drange=100',  # (start/stop with a log scale folds the picture in ffmpeg 6.1)
                    str(ep / 'final' / 'mix-spectrogram.png')], check=True)
    events_png(ep / 'final' / 'sound-events.png', mixm, mono, sr, tl['events'], total)

    # ------------------------------------------------ every cue stands out of the mix somewhere (sound_design.audibility)
    aud = [{'cue': c['id'], 't': c['t'], 'audible_db': c['audible_db'], 'band_hz': c['audible_band_hz'], 'at_s': c['audible_at_s']}
           for c in cues['cues'] if 'audible_db' in c]
    weak = [x for x in aud if x['audible_db'] < AUDIBLE_MIN_DB]
    out = {'events': rows, 'cues': crow, 'silence': sil, 'end': tail, 'loudness': loud, 'voices': vrows, 'all_events_ok': bool(ok_all),
           'all_cues_ok': all(r['ok'] for r in crow), 'audibility': {'min_db': AUDIBLE_MIN_DB, 'measured': len(aud), 'weak': weak,
           'weakest': sorted(aud, key=lambda x: x['audible_db'])[:8]},
           'all_voices_sii_ok': all(r['sii_ok'] for r in vrows), 'mp4': mp4}
    (ep / 'final' / 'sound_check.json').write_text(json.dumps(out, indent=1))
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
        (ep / 'final' / 'sound_check.json').write_text(json.dumps(out, indent=1))
    print('ALL EVENTS OK' if ok_all else 'SOME EVENTS FAILED', '| all cues OK' if out['all_cues_ok'] else '| SOME CUES FAILED',
          '| no voice masked (SII)' if out['all_voices_sii_ok'] else '| A VOICE IS MASKED (SII)', '| no weak cue' if not weak else f'| {len(weak)} WEAK CUES')


if __name__ == '__main__':
    main()
