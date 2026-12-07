"""The line chain (D3): trim, fades, one 24 -> 48 kHz resample, high-pass, compression above the active RMS, an exact
loudness target on the stereo bus and a true-peak ceiling; plus the sentence split and join.

    segs = clean.split(text)                      # [(sentence, gap_kind)] gap_kind: 'sentence' | 'ellipsis' | None
    clip24, head = clean.trim_clip(x24, 24000, cfg.voices.trim)
    y48, info = clean.clean48(clip24, cfg, pan=0.0, level=0.0)  # info: {lufs, limiter_db}
    line = clean.join([y48a, y48b], [gap_s])

Level: each clip is set by bisection on one gain into one limiter pass so it plays at cfg.voices.chain.lufs (+ the
voice's `level` trim) on the stereo bus within half of cfg.voices.chain.levelTolLu (so all lines sit within the
tolerance of each other), its louder channel at the pan never over cfg.voices.chain.truePeak dBTP.
"""
import math
import re

import numpy as np

from audio import dsp

SR48 = dsp.SR


def split(text):
    """A line's sentences (D3: one clip each, joined with cfg.timing.sentenceGap) and its '...' halves (D2: Kokoro does
    not pause at '...': render the halves apart, cfg.voices.ellipsis.silence between). Returns [(text, gap_after)]
    with gap_after 'sentence', 'ellipsis' or None for the last."""
    parts = [p for p in re.split(r'(?<=[.?!…])\s+', text.strip()) if p]
    out = []
    for i, p in enumerate(parts):
        last = i == len(parts) - 1
        out.append((p, None if last else ('ellipsis' if re.search(r'(\.\.\.|…)["\'”’]*$', p) else 'sentence')))
    return out


def trim_clip(x, sr, tr):
    """(clip, seconds cut off its head): dead air below tr.belowDb re the clip's peak (tr.rmsMs RMS) removed, keeping
    tr.headMs before the first sound and tr.tailMs after the last."""
    k = max(1, int(tr.get('rmsMs', 5) / 1000 * sr))
    e = np.sqrt(np.convolve(np.asarray(x, float) ** 2, np.ones(k) / k, 'same'))
    loud = np.nonzero(e > e.max() * 10 ** (tr.get('belowPeakDb', -45) / 20))[0]
    if not len(loud):
        return np.asarray(x, float), 0.0
    i0 = max(0, loud[0] - int(tr.get('headMs', 15) / 1000 * sr))
    i1 = min(len(x), loud[-1] + int(tr.get('tailMs', 40) / 1000 * sr))
    return np.asarray(x[i0:i1], float).copy(), i0 / sr


def clip_fades(x, sr, tr):
    x = np.asarray(x, float).copy()
    ka, kr = min(len(x), int(tr.get('fadeInMs', 10) / 1000 * sr)), min(len(x), int(tr.get('fadeOutMs', 30) / 1000 * sr))
    x[:ka] *= np.linspace(0, 1, ka)
    x[len(x) - kr:] *= np.linspace(1, 0, kr)
    return x


def speech_lufs(y, fill=3.0):
    """A clip's loudness on the stereo bus (L = R) measured on the clip repeated back to back to fill `fill` s, so
    every 400 ms block holds the clip's own sound (a one-word clip padded with silence reads up to 1.4 LU low)."""
    y = np.asarray(y, float)
    return dsp.loudness(np.tile(y, int(math.ceil(fill * SR48 / max(1, len(y))))))['I']


def clean48(x24, cfg, pan=0.0, level=0.0):
    """D3's chain on one trimmed, faded 24 kHz clip -> (48 kHz clip, {lufs, limiter_db})."""
    ch, co, tr = cfg['voices']['chain'], cfg['voices']['compressor'], cfg['voices']['trim']
    target = ch['lufs'] + level
    tol = ch.get('levelTolLu', 0.1) / 2
    z = dsp.minphase(dsp.resample_2x(x24), dsp.hp(ch.get('highpassHz', 75), 2))
    z = dsp.compress(z, dsp.active_rms_db(z) + ch.get('compressAboveRmsDb', 4), co['ratio'], co['kneeDb'],
                     co['attackMs'] / 1000, co['releaseMs'] / 1000)
    ceiling = ch['truePeak'] - 20 * math.log10(max(dsp.pan_gains(pan)))
    a, r = tr.get('fadeInMs', 10) / 1000, tr.get('fadeOutMs', 30) / 1000
    release = cfg['voices'].get('limiterReleaseMs', 50) / 1000

    def finish(g):
        y, gr = dsp.true_peak_limit(z * dsp.undb(g), ceiling - 0.02, release=release)  # 0.02 dB for the 24-bit write
        return dsp.fades(y, a=a, r=r), gr

    lo = target - speech_lufs(dsp.fades(z, a=a, r=r))  # unlimited: on target; the limiter only takes loudness away
    y, gr = finish(lo)
    I, hi = speech_lufs(y), lo + 14.0
    for _ in range(30):
        if abs(I - target) <= tol:
            break
        g = (lo + hi) / 2
        y, gr = finish(g)
        I = speech_lufs(y)
        if I < target:
            lo = g
        else:
            hi = g
    return y, {'lufs': round(I, 3), 'limiter_db': round(-gr, 2), 'target': target}


def join(clips, gaps):
    """Clips joined with silence gaps (seconds) -> (line, start sample of each clip)."""
    out, starts, pos = [], [], 0
    for i, c in enumerate(clips):
        starts.append(pos)
        out.append(c)
        pos += len(c)
        if i < len(gaps):
            z = np.zeros(dsp.n_(gaps[i]))
            out.append(z)
            pos += len(z)
    return np.concatenate(out) if out else np.zeros(0), starts
