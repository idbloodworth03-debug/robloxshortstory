"""Kokoro TTS (kokoro-onnx, 24 kHz) with a content-hash cache, the lead-word cut and the speed bisection.

    t = TTS(models_dir, cache_dir, cfg)                # cfg = resolved cfg (voices.*)
    x24, cached = t.say("Hello there.", 'am_adam', 1.09, phonemes=None, lead=None)
    speed, note = fit_speed(lambda s: length_at(s), base, cap, steps, max_len)

Cache: cache/tts/<hash>.wav (the raw render, silence-trimmed, after the lead cut). The key covers the voice id, the
speed, the text, the language, the phoneme/lead fixes and the model files' size and mtime. Kokoro is loaded only on the
first cache miss.
"""
import hashlib
import json
from pathlib import Path

import numpy as np
import soundfile as sf


class TTS:
    def __init__(self, models_dir, cache_dir, cfg):
        self.models = Path(models_dir)
        self.cache = Path(cache_dir) / 'tts'
        self.cache.mkdir(parents=True, exist_ok=True)
        self.cfg = cfg
        self.sr = cfg['voices'].get('sampleRate', 24000)
        self.lang = cfg['voices'].get('lang', 'en-us')
        self.files = [self.models / 'kokoro-v1.0.int8.onnx', self.models / 'voices-v1.0.bin']
        self.sig = [(f.name, f.stat().st_size, int(f.stat().st_mtime)) for f in self.files]
        self.k = None
        self.renders = 0

    def kokoro(self):
        if self.k is None:
            from kokoro_onnx import Kokoro
            self.k = Kokoro(str(self.files[0]), str(self.files[1]))
        return self.k

    def key(self, text, voice, speed, phonemes=None, lead=None):
        tag = json.dumps([voice, round(float(speed), 4), text, self.lang, phonemes, lead, self.sig], ensure_ascii=False)
        return hashlib.sha1(tag.encode()).hexdigest()[:20]

    def say(self, text, voice, speed, phonemes=None, lead=None):
        """(24 kHz float clip, from_cache). The raw render with leading/trailing silence trimmed; with `lead`, a
        throwaway first word (D2: Kokoro swallows some first consonants) is rendered and cut off at its first pause."""
        f = self.cache / f'{self.key(text, voice, speed, phonemes, lead)}.wav'
        if f.exists():
            x, _ = sf.read(str(f), dtype='float32')
            return x.astype(float), True
        k = self.kokoro()
        if phonemes:
            x, sr = k.create(phonemes, voice=voice, speed=float(speed), lang=self.lang, is_phonemes=True)
        else:
            x, sr = k.create(f'{lead} {text}' if lead else text, voice=voice, speed=float(speed), lang=self.lang)
        assert sr == self.sr, f'Kokoro rendered {sr} Hz, config says {self.sr}'
        self.renders += 1
        x = trim_silence(np.asarray(x, float), sr)
        if lead:
            solo, _ = self.say(lead, voice, speed)
            x = trim_silence(cut_lead(x, sr, len(solo) / sr, self.cfg['voices'].get('leadWord', {})), sr)
        sf.write(str(f), x.astype(np.float32), sr, subtype='FLOAT')
        return x, False


def trim_silence(x, sr, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(0.02 * sr)): idx[-1] + int(0.06 * sr)]


def frame_energy(x, sr, ms=5):
    fr = int(ms / 1000 * sr)
    n = len(x) // fr
    return np.sqrt((x[:n * fr].reshape(n, fr) ** 2).mean(1)), fr


def cut_lead(x, sr, lead_dur, lw):
    """Cut a spoken lead-in word off at the end of the first pause (cfg.voices.leadWord: pauseMs below belowDb) after
    it, with a fadeInMs fade-in; no clean pause (fast speeds): at the deepest dip instead."""
    pause_ms, below, fade = lw.get('pauseMs', 15), lw.get('belowDb', -35), lw.get('fadeInMs', 4) / 1000
    e, fr = frame_energy(x, sr)
    quiet = e < e.max() * 10 ** (below / 20)
    need = max(1, int(round(pause_ms / 5)))
    i = int(np.argmax(~quiet)) + int(0.08 * sr / fr)
    lim = min(len(e), int((lead_dur + 0.05) * sr / fr))
    k = None
    while i < lim:
        if quiet[i]:
            j = i
            while j < len(e) and quiet[j]:
                j += 1
            if j - i >= need:
                k = j - 1
                break
            i = j
        else:
            i += 1
    if k is None:
        i0 = int(np.argmax(~quiet)) + int(0.08 * sr / fr)
        if lim <= i0:
            raise ValueError('lead word: no pause found after it')
        k = i0 + int(np.argmin(e[i0:lim]))
        if e[k] > e.max() * 10 ** (-20 / 20):
            raise ValueError('lead word: found no pause after the lead-in word to cut at')
    y = x[k * fr:].copy()
    n = int(fade * sr)
    y[:n] *= np.linspace(0, 1, n)
    return y


def fit_speed(length_at, base, cap, steps, max_len):
    """The slowest speed in [base, cap] whose render is no longer than max_len s (bisection in `steps` steps, D2).
    Returns (speed, note)."""
    if length_at(base) <= max_len:
        return base, None
    if length_at(cap) > max_len:
        return cap, f'does not fit {max_len:.2f} s even at the cap {cap} ({length_at(cap):.2f} s)'
    lo, hi = base, cap
    for _ in range(steps):
        mid = round((lo + hi) / 2, 3)
        if length_at(mid) > max_len:
            lo = mid
        else:
            hi = mid
    return hi, f'speed {base} -> {hi} to fit {max_len:.2f} s'
