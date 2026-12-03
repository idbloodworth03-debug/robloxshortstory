#!/usr/bin/env python3
"""Sound design, music, mix and master of an episode, synthesized locally (numpy + ffmpeg: no samples, no downloads,
nothing copyrighted). make_animatic.py calls build() once the voice lines are fitted.

Every cue comes from the spec: each beat's sfx/music text in beats.json and SCRIPT.md section 6. Cues with a sync
event are placed at that event's time, read from edit/timeline.json (the animators make the picture hit the same
frames); word cues are placed on the word times of audio/word_times.json; the rest on beat edges. Nothing is typed in
as a time on the episode timeline.

Synthesis is physically motivated: struck objects (knocks, clack, taps, ticks, footsteps, thud) are modal: a contact
force of a given hardness exciting damped resonant modes; creaks and squeaks are stick-slip friction (an irregular
pulse train through resonances, plus a pitch-modulated squeal); paper is band-limited crackle; whooshes are swept
filtered noise; the rooms are synthesized impulse responses with per-band decay. Repeats get small random variation
(seeded, so every build is identical), except where the spec wants the same sound: the signature knock set and the
front-door knob creak are each generated once and reused.

Output (48 kHz, stereo):
  final/stems/{voice,fx,music}.wav  pre-master stems (24-bit). mix = limiter(10^(gain/20) * (voice + fx + music)),
                                     with the gain in edit/sound_cues.json
  final/mix.wav                     the master: about -14 LUFS integrated, true peak <= -1 dBTP (24-bit)
  edit/sound_cues.json              the cue sheet: every cue, its stem, time, anchor (event / word / beat) and level
Check it with tools/animatic/check_sound.py.
"""
import hashlib
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 48000
STEMS = ('voice', 'fx', 'music')
LUFS_TARGET, TP_CEILING = -14.0, -1.5  # dBTP ceiling of the WAV master; AAC encoding adds a few tenths
VOICE_RMS = {'NARRATOR': -17.5, 'BRODY': -17.0, 'DOOR-MOM': -19.0, 'DOOR-BRODY': -19.0, 'INSIDE-MOM': -17.5}  # active-speech RMS, dBFS
# (only a first rough level now:) every line of every speaker is then set to the SAME integrated loudness before
# mixing (director rules, Step 3.12), its peaks limited at VOICE_PEAK; the clip ends get short fades (Step 3.3)
VOICE_LUFS, VOICE_PEAK = -16.2, -5.0
CLIP_FADE_IN, CLIP_FADE_OUT = 0.010, 0.030  # s
HARD_CUT_FADE = 0.008  # s: a scripted hard cut stops dead, through an 8 ms fade, so it never clicks (creator, Step 3)
XFADE = 1.0  # s: every other change of music is a crossfade (Step 3.9)
MUSIC_UNDER_VOICE = (15.0, 20.0)  # dB: music under a line sits this far below the voice (Step 3.10)
NO_SOUND_EVENTS = {'point', 'glint-1', 'glint-blink'}  # timeline events whose sound is '(none)'
VOICE_EVENTS = {'coming', 'inside'}  # events that ARE a voice word (placed by the voice line itself)


# ============================================================================ DSP helpers
def n_(d):
    return max(0, int(round(d * SR)))


def t_(n):
    return np.arange(n) / SR


def undb(d):
    return 10.0 ** (np.asarray(d, float) / 20.0)


def peak_db(x):
    return float(20 * np.log10(np.abs(x).max() + 1e-12))


def rms_db(x):
    return float(10 * np.log10(np.mean(np.square(x)) + 1e-20))


def seeded(name):
    return np.random.default_rng(int.from_bytes(hashlib.sha1(name.encode()).digest()[:8], 'little'))


def nfft(n):
    return 1 << max(10, int(np.ceil(np.log2(max(n, 2)))))


def mono(x):
    return x if x.ndim == 1 else x.mean(1)


def fft_conv(a, b):
    """Linear convolution (a or b may be stereo (n, 2))."""
    N = nfft(len(a) + len(b))
    A, B = np.fft.rfft(a, N, axis=0), np.fft.rfft(b, N, axis=0)
    if A.ndim != B.ndim:
        A, B = (A[:, None], B) if A.ndim == 1 else (A, B[:, None])
    return np.fft.irfft(A * B, N, axis=0)[: len(a) + len(b) - 1]


# magnitude responses (functions of frequency in Hz), combined with chain()
def lp(fc, order=2):
    return lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order))


def hp(fc, order=2):
    return lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order))


def bp(lo, hi, order=2):
    return lambda f: lp(hi, order)(f) * hp(lo, order)(f)


def bump(fc, q, gain_db):
    """A resonant peak (gain_db > 0) or dip (< 0) at fc."""
    g = float(undb(gain_db))
    return lambda f: 1 + (g - 1) / (1 + (q * (f / fc - fc / np.maximum(f, 1e-3))) ** 2)


def tilt(f0, slope_db_oct):
    return lambda f: (np.maximum(f, 20) / f0) ** (slope_db_oct / 6.02)


def chain(*fs):
    return lambda f: np.prod([fn(f) for fn in fs], axis=0)


def minphase(x, mag, tail=0.0):
    """Causal minimum-phase filter with the magnitude response mag(f): no pre-ringing on transients. The output is
    len(x) + tail seconds long."""
    x = np.asarray(x, float)
    n = len(x) + n_(tail)
    N = max(nfft(n), 1 << 15)
    f = np.fft.rfftfreq(N, 1 / SR)
    c = np.fft.irfft(np.log(np.maximum(mag(f), 1e-6)), N)  # real cepstrum
    c[1:N // 2] *= 2
    c[N // 2 + 1:] = 0
    H = np.exp(np.fft.rfft(c, N))
    X = np.fft.rfft(x, N, axis=0)
    return np.fft.irfft(X * (H[:, None] if X.ndim == 2 else H), N, axis=0)[:n]


def env_ad(n, attack, decay):
    t = t_(n)
    return np.where(t < attack, t / max(attack, 1e-6), np.exp(-(t - attack) / decay))


def smoothstep(p):
    p = np.clip(p, 0, 1)
    return p * p * (3 - 2 * p)


def fades(x, a=0.0, r=0.0):
    y = np.array(x, float)
    for k, ramp in ((n_(a), None), (n_(r), 'out')):
        k = min(k, len(y))
        if k:
            w = np.linspace(0, 1, k) if ramp is None else np.linspace(1, 0, k)
            w = w[:, None] if y.ndim == 2 else w
            if ramp is None:
                y[:k] *= w
            else:
                y[-k:] *= w
    return y


def smooth_rand(n, rate, rng):
    """A smooth random curve in [-1, 1] with about `rate` independent values per second."""
    k = int(n / SR * rate) + 3
    p = rng.uniform(-1, 1, k)
    x = np.arange(n) * rate / SR
    i = x.astype(int)
    w = 0.5 - 0.5 * np.cos(np.pi * (x - i))
    return p[i] * (1 - w) + p[i + 1] * w


def box_smooth(x, k):
    """Moving average over k samples (running sum, edges held)."""
    c = np.concatenate([[0.0], np.cumsum(np.pad(np.asarray(x, float), (k // 2, k - k // 2), mode='edge'))])
    return (c[k:] - c[:-k])[: len(x)] / k


def lay(*parts):
    """Sum (time, signal, gain) parts into one buffer; time 0 is the cue's sync point."""
    parts = [p for p in parts if p is not None]
    n = max(n_(t) + len(x) for t, x, _ in parts)
    out = np.zeros(n)
    for t, x, g in parts:
        i = n_(t)
        out[i:i + len(x)] += g * x
    return out


def norm(x):
    return x / (np.abs(x).max() + 1e-12)


def resample_2x(x):
    """24 kHz -> 48 kHz by exact band-limited (FFT) interpolation: no delay, no ringing at the edges (zero-padded)."""
    pad = 2400
    x = np.concatenate([np.zeros(pad), np.asarray(x, float), np.zeros(pad)])
    n = len(x)
    X = np.fft.rfft(x)
    Y = np.zeros(n + 1, complex)
    Y[:len(X)] = X
    if n % 2 == 0:
        Y[n // 2] *= 0.5
    y = np.fft.irfft(Y, 2 * n) * 2
    return y[2 * pad: 2 * (n - pad)]


# ============================================================================ physical models
def contact(f, tau):
    """Spectrum (magnitude, 1 at 0 Hz) of a contact force of duration tau: a harder/shorter contact is brighter.
    The smooth envelope of a half-sine pulse, -12 dB/oct above 1/(2 tau)."""
    if not tau:
        return np.ones_like(f)
    return 1 / np.sqrt(1 + (2 * f * tau) ** 4)


def modal(modes, dur, tau=None, rng=None, jitter=(0.0, 0.0, 0.0)):
    """A struck object: decaying sine modes [(Hz, decay s, amp)], excited by a contact of duration tau.
    jitter = relative sd of frequency and decay, sd in dB of amplitude (per mode)."""
    m = np.array(modes, float)
    f, d, a = m[:, 0].copy(), m[:, 1].copy(), m[:, 2].copy()
    if rng is not None:
        k = len(f)
        f *= 1 + rng.normal(0, jitter[0], k)
        d *= np.clip(1 + rng.normal(0, jitter[1], k), 0.4, 2)
        a *= undb(rng.normal(0, jitter[2], k))
    a = a * contact(f, tau)
    ph = rng.uniform(-0.3, 0.3, len(f)) if rng is not None else np.zeros(len(f))
    n = n_(dur)
    t = t_(n)
    out = np.zeros(n)
    for fi, di, ai, pi in zip(f, d, a, ph):
        if fi >= SR * 0.45:
            continue
        k = min(n, n_(di * 9))  # until -78 dB
        out[:k] += ai * np.exp(-t[:k] / di) * np.sin(2 * np.pi * fi * t[:k] + pi)
    return out


def dense_modes(rng, lo, hi, count, amp, q=30.0, slope=0.6):
    """Many small high modes (wood is not tonal): log-uniform in lo..hi, decay from a quality factor q."""
    f = np.exp(rng.uniform(np.log(lo), np.log(hi), count))
    return [(fi, q / (np.pi * fi) * rng.uniform(0.7, 1.3), amp * (lo / fi) ** slope * rng.lognormal(0, 0.4)) for fi in f]


def click(rng, decay, band, dur=None, attack=0.0002):
    """A contact noise burst (skin, rubber, paper): short noise through a band, causal."""
    n = n_(dur or (decay * 8 + 0.003))
    return minphase(rng.standard_normal(n) * env_ad(n, attack, decay), bp(*band))


def crackle(dur, rng, rate, band, sigma=0.9, mag=None):
    """Band-limited crackle (paper, tape): Poisson micro-impulses at `rate` per second (float or per-sample array)
    with log-normal amplitudes, through a band."""
    n = n_(dur)
    r = np.broadcast_to(np.asarray(rate, float), (n,))
    hit = rng.random(n) < r / SR
    x = np.zeros(n)
    k = int(hit.sum())
    x[hit] = rng.lognormal(0, sigma, k) * rng.choice([-1.0, 1.0], k)
    return minphase(x, mag or bp(*band))


def shaped_noise(dur, rng, mag_t, size=2048, hop=256):
    """Noise whose spectrum at time t is mag_t(t, freqs): random-phase overlap-add (time-varying filters)."""
    n = n_(dur)
    win = np.hanning(size + 1)[:-1]
    out = np.zeros(n + 2 * size)
    f = np.fft.rfftfreq(size, 1 / SR)
    for i in range(0, n + size // 2, hop):
        spec = mag_t(i / SR, f) * np.exp(2j * np.pi * rng.random(len(f)))
        out[i:i + size] += np.fft.irfft(spec, size) * win
    return out[size // 2: size // 2 + n]


def friction(dur, rng, rate, amp, modes, squeal=None, jitter=0.2, first_slip=0.0):
    """Stick-slip friction (creaks, squeaks): an irregular pulse train (rate: pulses/s, per-sample array) whose
    pulses excite resonant modes, plus an optional squeal: (freq array, level), a pitch-modulated tone.
    first_slip: the amplitude of a slip at t = 0 (static friction breaking: the first slip is the biggest)."""
    n = n_(dur)
    r = rate * (1 + jitter * smooth_rand(n, 45, rng))
    ph = np.cumsum(r) / SR
    idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0] + 1
    train = np.zeros(n)
    train[idx] = amp[idx] * rng.lognormal(0, 0.3, len(idx))
    train[0] += first_slip
    x = norm(fft_conv(train, modal(modes, 0.12, rng=rng, jitter=(0.01, 0.05, 0.5)))[:n])
    if squeal is not None:
        fq, lev = squeal
        sp = 2 * np.pi * np.cumsum(fq) / SR
        x = x + lev * amp * (np.sin(sp) + 0.35 * np.sin(2 * sp + 1.0) + 0.12 * np.sin(3 * sp + 2.0))
    return x


def sub_thump(f0, f1, glide, decay, dur, drive=1.6, attack=0.003):
    """A sub-bass thump: a sine gliding f0 -> f1, softly saturated so its harmonics carry on phone speakers."""
    n = n_(dur)
    t = t_(n)
    f = f1 + (f0 - f1) * np.exp(-t / glide)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(n, attack, decay)
    return np.tanh(drive * x) / np.tanh(drive)


def additive(f, amp, kmax_hz=9000.0, rng=None):
    """A band-limited harmonic tone on the instantaneous frequency f (array); amp(k, fk) -> amplitude of harmonic k."""
    ph = 2 * np.pi * np.cumsum(f) / SR
    out = np.zeros(len(f))
    for k in range(1, int(kmax_hz / f.max()) + 1):
        out += amp(k, k * f) * np.sin(k * ph + (rng.uniform(0, 2 * np.pi) if rng is not None else 0.0))
    return out


def make_ir(rng, rt60, dur, predelay=0.004, early=()):
    """A stereo room impulse response: early reflections, then a diffuse tail decaying with an RT60 per band
    (below 400 Hz, 400-3500 Hz, above 3500 Hz). Unit energy per channel."""
    n = n_(dur)
    t = t_(n)
    bands = [lp(400, 2), bp(400, 3500, 2), hp(3500, 2)]
    out = np.zeros((n + n_(predelay), 2))
    for ch in range(2):
        w = rng.standard_normal(n)
        tail = sum(minphase(w, b)[:n] * np.exp(-6.91 * t / r) for b, r in zip(bands, rt60))
        tail *= 1 - np.exp(-t / 0.012)
        tail /= np.sqrt(np.sum(tail ** 2))
        for dt, g in early:
            tail[n_(dt * rng.uniform(0.9, 1.1))] += g * rng.choice([-1, 1])
        out[n_(predelay):, ch] = tail
    return out / np.sqrt(np.sum(out ** 2, axis=0))


IRS = {  # the spaces
    'room': dict(rt60=(0.55, 0.42, 0.25), dur=1.0, predelay=0.003,
                 early=[(0.0031, 0.32), (0.0057, 0.27), (0.0089, 0.22), (0.0124, 0.18), (0.0178, 0.14), (0.026, 0.1)]),
    'hall': dict(rt60=(0.95, 0.75, 0.4), dur=1.5, predelay=0.008, early=[(0.006, 0.25), (0.011, 0.2), (0.019, 0.15), (0.031, 0.1)]),
    'big': dict(rt60=(2.8, 2.3, 1.4), dur=3.6, predelay=0.02, early=[(0.021, 0.2), (0.034, 0.16), (0.052, 0.12)]),
}

# ---------------------------------------------------------------------------- objects: their modes (Hz, decay s, amp)
DOOR = [(68, .10, .5), (112, .085, .85), (165, .07, 1.0), (228, .055, .85), (297, .045, .7), (386, .036, .55), (512, .028, .45),
        (660, .022, .34), (845, .017, .25), (1090, .013, .17), (1420, .010, .11), (1850, .008, .07), (2400, .006, .045)]  # hollow front door
CLOSET = [(96, .07, .7), (148, .06, 1.0), (205, .05, .95), (282, .042, .85), (371, .035, .75), (468, .03, .6), (602, .024, .5),
          (781, .019, .4), (1004, .015, .3), (1298, .012, .22), (1690, .009, .15), (2210, .007, .1), (2900, .005, .07)]  # slatted closet door
FLOOR = [(58, .09, .55), (91, .075, 1.0), (137, .06, .9), (204, .045, .7), (298, .035, .5), (430, .026, .35), (620, .019, .22),
         (890, .013, .12), (1300, .009, .07)]  # wooden floor over joists
LOWFLOOR = [(48, .14, .7), (74, .12, 1.0), (108, .1, .9), (152, .08, .75), (214, .06, .55), (300, .045, .4), (420, .032, .25),
            (600, .022, .14), (850, .015, .08)]  # the same floor, hit by something heavy and soft
FLAP = [(620, .07, .45), (1250, .16, 1.0), (2180, .12, .8), (3010, .09, .6), (3920, .07, .45), (5200, .05, .3), (6450, .035, .2),
        (8100, .025, .12)]  # brass mail-slot flap
LATCH = [(2300, .008, 1.0), (3600, .006, .7), (5200, .004, .4)]  # small brass latch tick
BRASS_KNOB = [(760, .02, 1.0), (1230, .016, .8), (1880, .012, .6), (2650, .009, .45), (3420, .007, .3), (4700, .005, .18),
              (215, .03, .3), (330, .025, .25)]  # front-door knob + latch spindle, coupled to the door
CLOSET_KNOB = [(620, .025, 1.0), (1010, .02, .8), (1540, .015, .6), (2300, .01, .4), (3100, .008, .25), (180, .035, .3)]
BOARD = [(235, .035, 1.0), (512, .028, .8), (905, .02, .55), (1440, .014, .35), (2100, .01, .2)]  # a floorboard
THOCK = [(150, .11, .8), (196, .10, 1.0), (248, .085, .95), (312, .07, .8), (395, .055, .6), (505, .04, .45)]  # front door panel
CTHOCK = [(168, .1, .9), (224, .09, 1.0), (292, .075, .95), (372, .06, .8), (470, .045, .6), (600, .035, .45)]  # closet panel


# ============================================================================ the sounds
def saturate(x, drive):
    """Soft clip (tanh) of a peak-normalised sound: a lower crest factor, so more of its energy fits under the same peak.
    This is what lets a short wooden hit carry on a phone speaker, which plays nothing below ~200 Hz."""
    x = norm(x)
    return np.tanh(drive * x) / np.tanh(drive)


def thock(rng, modes, scale, tau):
    """The low-mid plate modes of a door panel ('thock'), decays scaled by `scale`."""
    return norm(modal([(f, d * scale, a) for f, d, a in modes], 0.8, tau=tau, rng=rng, jitter=(0.02, 0.08, 1.0)))


def door_knock(seed, sub=True):
    """One knuckle knock on the hollow front door: knuckle contact + door modes + the panel's low-mid 'thock' + latch
    rattle, softly saturated (it must read on a phone speaker, final QA), plus a sub thump for full-range playback."""
    rng = seeded(seed)
    body = modal(DOOR, 0.7, tau=1.0e-3, rng=rng, jitter=(0.015, 0.08, 1.0))
    body = lay((0, body, 1.0), (0, modal(dense_modes(rng, 450, 5000, 28, 0.12), 0.2, tau=1.0e-3), 1.0))
    mid = lay((0, norm(body), 1.0), (0, thock(rng, THOCK, 2.0, 0.9e-3), 1.4), (0, norm(click(rng, 0.0025, (900, 6000))), 0.82))
    for dt in rng.uniform(0.004, 0.016, 2):  # the latch rattles in its strike plate
        mid = lay((0, mid, 1.0), (dt, norm(modal([(2800, .006, 1), (4400, .004, .7), (6100, .003, .4)], 0.04, tau=1.5e-4, rng=rng, jitter=(.05, .1, 1))), 0.06))
    parts = [(0, saturate(mid, 3.5), 1.0)]
    if sub:
        parts.append((0, sub_thump(60, 44, 0.04, 0.12, 0.7, drive=2.4), 0.7))
    return lay(*parts)


def closet_knock():
    """THE closet knock: a hard fist-knuckle on the thin slatted closet door, close and dry: harder contact, the
    door's modes and low-mid 'thock', every loose slat chattering in its frame (softly saturated so all of it carries
    on a phone speaker), and a sub drop ringing about 1 s."""
    rng = seeded('closet-knock')
    body = modal(CLOSET, 0.8, tau=0.65e-3, rng=rng, jitter=(0.01, 0.05, 0.5))
    body = lay((0, body, 1.0), (0, modal(dense_modes(rng, 500, 7000, 36, 0.16), 0.2, tau=0.65e-3), 1.0))
    parts = [(0, norm(body), 1.0), (0, norm(click(rng, 0.003, (800, 8000))), 1.1), (0, thock(rng, CTHOCK, 2.0, 0.6e-3), 1.6)]
    for _ in range(11):  # slats: small wooden bars (modes 1 : 2.76 : 5.40) rattling, decaying over ~0.4 s
        fs = rng.uniform(650, 2300)
        modes = [(fs, .022, 1.0), (fs * 2.76, .011, .45), (fs * 5.40, .006, .2)]
        t, a, period = rng.uniform(0.0015, 0.009), rng.uniform(0.5, 1.0), rng.uniform(0.021, 0.042)
        while a > 0.04:
            parts.append((t, norm(modal(modes, 0.12, tau=2.5e-4, rng=rng, jitter=(.004, .1, 1))), 0.3 * a))
            t += period * rng.uniform(0.8, 1.2)
            a *= np.exp(-period / 0.09) * rng.lognormal(0, 0.25)
    return lay((0, saturate(lay(*parts), 3.5), 1.0), (0, sub_thump(66, 36, 0.3, 0.42, 1.6, drive=2.8, attack=0.004), 1.0))


def footstep(rng):
    """A heavy running step in slide sandals on the wooden floor: heel, then toe, the sandal slapping the floor and
    snapping back against the heel."""
    heel = modal(FLOOR, 0.45, tau=rng.uniform(3.0e-3, 4.2e-3), rng=rng, jitter=(.04, .1, 1.5))
    toe = modal(FLOOR, 0.35, tau=rng.uniform(2.0e-3, 2.8e-3), rng=rng, jitter=(.05, .1, 1.5))
    x = lay((0, norm(heel), 1.0), (rng.uniform(0.022, 0.042), norm(toe), rng.uniform(0.35, 0.55)),
            (rng.uniform(0, 0.004), norm(click(rng, 0.006, (800, 4500))), rng.uniform(0.10, 0.16)),
            (rng.uniform(0.075, 0.105), norm(click(rng, 0.004, (1500, 6500))), rng.uniform(0.04, 0.07)))
    return norm(x) * undb(rng.normal(0, 1.2))


def flap_squeak(seed):
    """The mail-slot flap lifting: the latch tick, then the hinge squeaking (stick-slip, pitch-modulated) through the
    brass plate's resonances, and a faint spring."""
    rng = seeded(seed)
    dur = 0.32
    n = n_(dur)
    t = t_(n)
    # a small, high hinge squeak (above the muffled door voices, which stop at about 1.5 kHz)
    f0 = 1950 * (1 + 0.05 * smooth_rand(n, 9, rng) + 0.10 * t / dur) * 2 ** (0.12 * smoothstep((t - rng.uniform(.12, .2)) / .02))
    a = smoothstep(t / 0.035) * (1 - smoothstep((t - (dur - 0.09)) / 0.09)) * (0.8 + 0.2 * smooth_rand(n, 30, rng))
    sq = additive(f0, lambda k, fk: k ** -1.25, 9000, rng) * a
    sq = minphase(sq, chain(hp(1500, 3), bump(2700, 4, 7), bump(4100, 4, 5), lp(8000)))
    return lay((0, norm(modal([(2600, .006, 1), (4100, .004, .7), (6300, .003, .5)], 0.04, tau=1.5e-4, rng=rng, jitter=(.03, .1, 1))), 0.4),
               (0.004, norm(sq), 1.0), (0, norm(modal([(312, .22, 1), (936, .08, .3)], 0.6, tau=1e-3)), 0.05))


def flap_clack(seed):
    """The mail-slot flap dropping shut: brass plate on the frame (ringing), the door's thump, two small bounces."""
    rng = seeded(seed)

    def hit():
        return norm(lay((0, norm(modal(FLAP, 0.6, tau=2.5e-4, rng=rng, jitter=(.01, .08, 1))), 1.0),
                        (0, norm(modal(DOOR[:6], 0.4, tau=1e-3, rng=rng, jitter=(.02, .1, 1))), 0.8), (0, norm(click(rng, 0.0015, (2000, 9000))), 0.5)))
    return lay((0, hit(), 1.0), (rng.uniform(0.028, 0.040), hit(), 0.30), (rng.uniform(0.062, 0.075), hit(), 0.09))


def knob_creak_front():
    """The front-door knob turning slowly against its latch spring (one file: the hook and B11 use the same one)."""
    rng = seeded('front-knob-creak')
    dur = 1.30
    n = n_(dur)
    t = t_(n)
    rate = 38 + 26 * np.sin(np.pi * t / dur) + 14 * smooth_rand(n, 3, rng)
    amp = smoothstep(t / 0.12) * (1 - smoothstep((t - 1.05) / 0.25)) * (0.75 + 0.25 * smooth_rand(n, 5, rng))
    fq = 1650 * (1 + 0.04 * t / dur + 0.015 * smooth_rand(n, 6, rng))
    x = friction(dur, rng, rate, amp, BRASS_KNOB, squeal=(fq, 0.22 * np.clip(smooth_rand(n, 2.5, rng) + 0.3, 0, 1)))
    return lay((0, norm(modal(LATCH, 0.05, tau=2e-4, rng=rng)), 0.5), (0.002, norm(x), 1.0))


def knob_creak_closet():
    """The closet knob, turned slowly: lower, slower, tension rising (it is cut by the freeze)."""
    rng = seeded('closet-knob-creak')
    dur = 1.3
    n = n_(dur)
    t = t_(n)
    rate = 22 + 30 * smoothstep(t / dur) + 8 * smooth_rand(n, 3, rng)
    amp = smoothstep(t / 0.1) * (0.55 + 0.45 * t / dur) * (0.8 + 0.2 * smooth_rand(n, 4, rng))
    fq = 1180 * (1 + 0.06 * t / dur + 0.012 * smooth_rand(n, 5, rng))
    x = friction(dur, rng, rate, amp, CLOSET_KNOB, squeal=(fq, 0.3 * np.clip(smooth_rand(n, 2, rng) + 0.5, 0, 1)))
    return lay((0, norm(modal(LATCH, 0.05, tau=2e-4, rng=rng)), 0.45), (0.002, norm(x), 1.0))


def floor_creak():
    """One floorboard creaking under a weight outside the door: the board gives with one sharper slip on the event
    (static friction breaking), then slow stick-slip through the board's modes."""
    rng = seeded('floor-creak')
    dur = 0.65
    n = n_(dur)
    t = t_(n)
    rate = 16 + 26 * np.sin(np.pi * np.clip(t / 0.4, 0, 1)) ** 2 + 6 * smooth_rand(n, 4, rng)
    amp = smoothstep(t / 0.03) * (1 - smoothstep((t - 0.45) / 0.2))
    x = friction(dur, rng, rate, amp, BOARD, squeal=(420 * (1 + 0.03 * smooth_rand(n, 3, rng)), 0.08), first_slip=1.1)
    return x


def deadbolt_rattle():
    """The yank against the locked deadbolt: the bolt clunks in its strike plate and the thumb-turn rattles, twice."""
    rng = seeded('deadbolt')
    bolt = [(410, .05, .7), (980, .04, 1.0), (1730, .03, .7), (2650, .02, .5), (3900, .012, .3), (5600, .008, .15)]
    frame = [(140, .06, .8), (210, .05, .6), (330, .035, .4), (480, .025, .25)]
    turn = [(1900, .012, 1.0), (3300, .008, .6), (4800, .005, .35)]

    def clunk():
        return norm(modal(bolt, 0.4, tau=4e-4, rng=rng, jitter=(.02, .1, 1)) + modal(frame, 0.4, tau=1.5e-3, rng=rng, jitter=(.03, .1, 1)))
    parts = [(0, clunk(), 1.0)]
    for t0, g0, k in ((0, 1.0, 6), (rng.uniform(0.17, 0.2), 0.7, 4)):
        if t0:
            parts.append((t0, clunk(), g0))
        t = t0
        for i in range(k):
            t += rng.uniform(0.02, 0.045)
            parts.append((t, norm(modal(turn, 0.08, tau=2e-4, rng=rng, jitter=(.03, .1, 2))), 0.35 * g0 * np.exp(-(t - t0) / 0.12)))
    return lay(*parts)


def whoosh(seed='whoosh'):
    """A fast whoosh on the cut: noise through a band sweeping up and down, panned across (stereo). seed: another
    episode's whoosh gets its own variation (the default is Part 1's)."""
    rng = seeded(seed)
    dur = 0.48

    def fc(t):
        return 380 * (1900 / 380) ** (t / 0.11) if t < 0.11 else 1900 * (520 / 1900) ** ((t - 0.11) / (dur - 0.11))
    x = shaped_noise(dur, rng, lambda t, f: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc(t)) / 0.75) ** 2))
    n = len(x)
    t = t_(n)
    a = np.where(t < 0.003, 0.7 * t / 0.003, np.where(t < 0.10, 0.7 + 0.3 * (t - 0.003) / 0.097, np.clip((dur - t) / (dur - 0.10), 0, 1) ** 1.6))
    x = norm(x * a)
    th = np.pi / 4 + 0.35 * (2 * t / dur - 1)
    return np.stack([x * np.cos(th), x * np.sin(th)], 1) * np.sqrt(2)


def body_thud():
    """Both boys hitting the wooden floor, one a moment after the other: soft heavy contact on the floor's low modes,
    cloth, a sub thump, small things on the table jumping."""
    rng = seeded('thud')
    parts = []
    for dt, a in ((0, 1.0), (rng.uniform(0.018, 0.03), 0.8)):
        floor = modal(LOWFLOOR, 0.9, tau=rng.uniform(6e-3, 8e-3), rng=rng, jitter=(.03, .1, 1))
        m = n_(0.15)
        cloth = minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.035), bp(150, 1500))
        parts += [(dt, norm(floor), a), (dt, norm(cloth), 0.3 * a), (dt, sub_thump(62, 40, 0.05, 0.17, 0.9, drive=1.8), 0.55 * a)]
    for _ in range(3):
        f = rng.uniform(1100, 3000)
        parts.append((rng.uniform(0.05, 0.2), norm(modal([(f, .01, 1), (f * 2.3, .006, .5)], 0.06, tau=2e-4)), 0.03))
    return lay(*parts)


def sandal_bounce(seed):
    """A rubber slide sandal landing on the wooden floor and bouncing twice: slap + rubbery pitch-dropping 'thwop'."""
    rng = seeded(seed)
    pitch = rng.uniform(0.92, 1.08)
    parts, t = [], 0.0
    for i, (gap, a) in enumerate([(0, 1.0), (rng.uniform(0.085, 0.1), 0.42), (rng.uniform(0.055, 0.065), 0.17)]):
        t += gap
        m = n_(0.12)
        tt = t_(m)
        f = 250 * pitch * (1 + 0.7 * np.exp(-tt / 0.022)) * (1 + 0.06 * i)
        thwop = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(m, 0.0008, 0.03 * (1 - 0.25 * i))
        parts += [(t, thwop, 0.8 * a), (t, norm(click(rng, 0.005, (600, 3800))), 0.5 * a),
                  (t, norm(modal(FLOOR[2:7], 0.2, tau=2e-3, rng=rng, jitter=(.05, .1, 1))), 0.3 * a)]
    return lay(*parts)


def clock_tick():
    """One mechanical clock tick: the escapement's two quick clicks through a small case."""
    rng = seeded('clock-tick')
    tick = [(940, .014, .35), (2650, .007, 1.0), (4150, .005, .7), (5900, .004, .5), (7800, .003, .3)]
    return lay((0, norm(modal(tick, 0.08, tau=1.2e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
               (0.0045, norm(modal(tick, 0.08, tau=1.2e-4, rng=rng, jitter=(.03, .1, 1))), 0.55))


def flashlight_click():
    rng = seeded('flashlight')
    cl = [(320, .01, .25), (1850, .006, 1.0), (3150, .004, .8), (4700, .003, .55), (6900, .002, .35)]
    return lay((0, norm(modal(cl, 0.05, tau=1.5e-4, rng=rng)), 1.0), (0, norm(click(rng, 0.001, (2000, 9000))), 0.35),
               (0.0032, norm(modal(cl, 0.05, tau=1.5e-4, rng=rng, jitter=(.04, .1, 1))), 0.3))


def phone_tap(seed):
    """A fingertip tapping a phone screen: the crisp tick of the nail edge on the glass (the cover glass's small,
    fast-decaying high modes: what you hear over a voice), the soft pad of the finger on the phone body under it,
    and the glass buzzing in its frame for a moment."""
    rng = seeded(seed)
    body = [(240, .012, .7), (520, .008, .5), (1450, .004, .35)]
    glass = [(2950, .0045, 1.0), (4250, .0035, .85), (5600, .003, .6), (7300, .0022, .4), (9100, .0016, .22)]
    return lay((0, norm(modal(glass, 0.04, tau=6e-5, rng=rng, jitter=(.03, .1, 1.5))), 1.0),
               (0, norm(click(rng, 0.0006, (2500, 10000))), 0.35),
               (0.0008, norm(modal(body, 0.05, tau=1.1e-3, rng=rng, jitter=(.04, .1, 1))), 0.55))


def app_ding():
    """An original two-note app chime (D6 then G6, a bell-like tone)."""
    def note(f, d):
        m = modal([(f, d, 1.0), (2 * f, d * .55, .35), (3 * f, d * .33, .12), (4.16 * f, d * .2, .08)], d * 7)
        return m * np.minimum(1, t_(len(m)) / 0.002)
    return lay((0, note(1174.66, 0.16), 0.8), (0.085, note(1567.98, 0.30), 1.0))


def cha_ching():
    """A cash register: the drawer release ('cha': a clunk and the coin tray) and its bell ('ching', struck twice)."""
    rng = seeded('cha-ching')
    m = n_(0.06)
    cha = lay((0, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.001, 0.025), bp(300, 4500))), 0.7),
              (0, norm(modal([(520, .04, .8), (1300, .03, 1.0), (2400, .02, .6)], 0.2, tau=5e-4, rng=rng)), 0.8),
              *[(t, norm(modal([(f, .01, 1), (f * 1.5, .006, .5)], 0.05, tau=1e-4)), 0.15) for t, f in zip(rng.uniform(0, 0.07, 6), rng.uniform(3000, 6000, 6))])
    bell = [(2380, .32, 1.0), (4950, .18, .5), (6310, .12, .35), (8120, .08, .2), (1190, .22, .15)]
    ching = lay((0, modal(bell, 1.6, tau=2e-4, rng=rng), 1.0), (0.011, modal(bell, 1.6, tau=2e-4, rng=rng), 0.5))
    return lay((0, norm(cha), 1.0), (0.06, norm(ching), 0.8))


def buzzer():
    """A wrong-answer buzzer: two raspy tones a semitone apart through a cheap little speaker."""
    rng = seeded('buzzer')
    dur = 0.42
    n = n_(dur)
    x = np.zeros(n)
    for f0 in (98.0, 103.8):
        x += additive(np.full(n, f0), lambda k, fk: (1 / k if k % 2 else 0.35 / k), 7000, rng)
    x *= np.minimum(1, t_(n) / 0.004) * np.minimum(1, (dur - t_(n)) / 0.02)
    return minphase(x, chain(hp(160, 2), bump(1100, 1.2, 6), lp(4200, 2)))


def stamp_slam():
    """A big rubber stamp slammed on paper on a desk."""
    rng = seeded('stamp')
    desk = [(85, .08, .8), (130, .07, 1.0), (190, .05, .8), (270, .04, .6), (390, .03, .4), (560, .02, .25), (800, .014, .15)]
    return lay((0, norm(modal(desk, 0.5, tau=2.2e-3, rng=rng)), 1.0), (0, norm(click(rng, 0.010, (400, 3200))), 0.4),
               (0, sub_thump(75, 50, 0.03, 0.09, 0.5), 0.5))


def brassy(f, fc, rng, kmax_hz=6000.0, slope=0.7):
    """A muted brass tone: harmonics of f under a moving low-pass formant fc (both per-sample arrays)."""
    return additive(f, lambda k, fk: k ** -slope / np.sqrt(1 + (fk / fc) ** 4), kmax_hz, rng)


def bwomp(dur=0.36):
    """Tiny comedic 'bwomp': a muted-brass note that opens and closes ('b-wo-mp') while its pitch drops. A short one
    (dur < 0.2 s, 'bwop') opens and closes faster, so it is over before the next line starts."""
    rng = seeded('bwomp')
    n = n_(dur)
    t = t_(n)
    k = min(1.0, dur / 0.36 * 1.6)  # time scale of the pitch drop and the formant (1 = the full 0.36 s bwomp)
    f = 155 + (207 - 155) * np.exp(-t / (0.09 * k))
    fc = 300 + 1200 * np.exp(-((t - 0.06 * k) / (0.07 * k)) ** 2) + 100 * (t < 0.06 * k)
    rel = min(0.12, dur / 3)
    return brassy(f, fc, rng) * np.minimum(1, t / 0.01) * smoothstep(np.clip((dur - t) / rel, 0, 1))


def womp():
    """A tiny, low, sad 'womp' (lower and smaller than the bwomp)."""
    rng = seeded('womp')
    n = n_(0.34)
    t = t_(n)
    f = 82 + (110 - 82) * np.exp(-t / 0.1)
    fc = 220 + 600 * np.exp(-((t - 0.07) / 0.08) ** 2)
    return brassy(f, fc, rng, 4000) * np.minimum(1, t / 0.012) * np.clip((0.34 - t) / 0.14, 0, 1)


def slide_whistle(glide_at=0.0):
    """A cartoon slide whistle down (about 0.6 s): a flute-like tone gliding 1.9 kHz -> 520 Hz, with breath.
    glide_at: hold the top note until then (s) and slide down in the rest ('fweee-oop'), so the slide itself can
    come right after a word the whistle is ducked under."""
    rng = seeded('slide-whistle')
    dur = 0.6
    n = n_(dur)
    t = t_(n)

    def shape(tt):
        p = np.clip((tt - glide_at) / (dur - glide_at), 0, 1)
        return smoothstep(p) * 0.7 + 0.3 * p + 0.04 * np.minimum(1, tt / max(glide_at, 1e-3)) * (glide_at > 0)

    s = shape(t)
    f = 1900 * (520 / 1900) ** s * (1 + 0.025 * np.exp(-t / 0.02)) * (1 + 0.008 * np.sin(2 * np.pi * 6 * t))
    tone = additive(f, lambda k, fk: [1.0, 0.12, 0.05][k - 1] if k <= 3 else 0.0, 6000, rng)
    breath = shaped_noise(dur, rng, lambda tt, ff: np.exp(-0.5 * (np.log2(np.maximum(ff, 20) / (1900 * (520 / 1900) ** shape(tt))) / 0.15) ** 2))
    x = norm(tone) + 0.08 * norm(breath)
    return x * np.minimum(1, t / 0.012) * np.clip((dur - t) / 0.05, 0, 1)


def paper_rip():
    """A sharp paper tear: dense crackle that ramps up, a fibre band, then the final snap as it parts."""
    rng = seeded('rip')
    dur = 0.3
    n = n_(dur)
    t = t_(n)
    rate = np.interp(t, [0, 0.03, 0.12, 0.22, 0.26, 0.3], [900, 5200, 3600, 3000, 1200, 0])
    x = crackle(dur, rng, rate, (900, 8500), sigma=0.7)
    body = minphase(rng.standard_normal(n), bp(700, 7000)) * np.interp(t, [0, 0.004, 0.2, 0.26, 0.3], [0, 1, 0.8, 0.3, 0])
    x = minphase(norm(x) + 0.45 * norm(body), bump(3000, 3, 5))
    x[:n] *= np.interp(t, [0, 0.003, 0.25, 0.3], [0, 1, 0.9, 0])
    snap = crackle(0.03, rng, 12000, (1200, 9000), sigma=0.5)
    return lay((0, norm(x), 1.0), (0.235, norm(snap), 0.9))


def dun():
    """The low 'dun' stinger: a low brass-and-strings hit on A1 with a low drum and sub."""
    rng = seeded('dun')
    dur = 1.6
    n = n_(dur)
    t = t_(n)
    fc = 200 + 900 * np.exp(-t / 0.08)
    x = norm(brassy(np.full(n, 55.0), fc, rng, 3000, 1.0)) + 0.45 * norm(brassy(np.full(n, 110.0), fc * 1.3, rng, 4000, 1.0))
    x += 0.6 * np.sin(2 * np.pi * 55 * t) + 0.5 * norm(modal([(78, .2, 1), (118, .15, .7), (172, .1, .5)], dur, tau=3e-3))
    return x * env_ad(n, 0.005, 0.45)


def tape_crinkle():
    rng = seeded('tape')
    dur = 0.42
    t = t_(n_(dur))
    rate = 260 * (np.exp(-((t - 0.1) / 0.06) ** 2) + 0.8 * np.exp(-((t - 0.27) / 0.07) ** 2)) + 20
    return crackle(dur, rng, rate, (2200, 9500), sigma=1.0)


def paper_rustle():
    """The thumb sliding along the note: paper rustle, two movements."""
    rng = seeded('rustle')
    dur = 0.85
    n = n_(dur)
    t = t_(n)
    c = np.exp(-((t - 0.16) / 0.1) ** 2) + 0.75 * np.exp(-((t - 0.55) / 0.13) ** 2)
    return norm(crackle(dur, rng, 80 + 520 * c, (700, 6500))) + 0.3 * norm(minphase(rng.standard_normal(n), bp(900, 5000)) * c)


def paper_scrape(dur):
    """Slow paper dragged over wood: friction hiss in grains (stick-slip micro-bursts), a low drag, slow surges as the
    fingertip pushes, a small tap as it presses down at the start, an abrupt stop at the end."""
    rng = seeded('scrape')
    n = n_(dur)
    t = t_(n)
    base = minphase(rng.standard_normal(n), chain(bp(1200, 7000), bump(3200, 2, 4)))
    g = np.zeros(n)  # grains: 8-15 ms bursts at an irregular 25-70 per second
    tt = 0.0
    while tt < dur:
        w = n_(rng.uniform(0.008, 0.015))
        i = n_(tt)
        g[i:i + w] += np.hanning(w)[: max(0, min(w, n - i))] * rng.lognormal(0, 0.45)
        tt += 1 / rng.uniform(25, 70)
    drag = minphase(rng.standard_normal(n), bp(180, 650))
    surge = 0.62 + 0.38 * np.abs(smooth_rand(n, 1.6, rng))
    x = (norm(base) * (0.35 + g) + 0.25 * norm(drag)) * surge
    x *= np.minimum(1, t / 0.012) * np.clip((dur - t) / 0.008, 0, 1)
    tap = norm(modal(FLOOR[3:8], 0.2, tau=1.5e-3, rng=rng))
    return lay((0, norm(x), 1.0), (0, tap, 0.5))


def paper_flutter():
    """The strip settling: four quick flaps, slowing and weakening, each the air pushed by the sheet (a low 'whup')
    and the sheet snapping taut (a burst of fibre crackle); then a soft pat on the floor."""
    rng = seeded('flutter')
    parts, t = [], 0.0
    for i, a in enumerate((1.0, 0.8, 0.6, 0.4)):
        m = n_(0.05)
        whup = minphase(rng.standard_normal(m) * env_ad(m, 0.006, 0.014), bp(160, 900, 2))
        snap = crackle(0.04, rng, 9000, (1800, 10000), sigma=0.7) * env_ad(n_(0.04), 0.0008, 0.009)
        parts += [(t, norm(whup), 0.55 * a), (t + 0.004, norm(snap), a)]
        t += rng.uniform(0.05, 0.065) * (1 + 0.12 * i)
    parts.append((t + 0.03, norm(modal(FLOOR[3:7], 0.2, tau=2e-3, rng=rng)), 0.3))
    return lay(*parts)


def brass_tick():
    """The glint: a tiny brass 'tick'."""
    rng = seeded('brass-tick')
    return modal([(3150, .12, 1.0), (5320, .08, .6), (7410, .05, .4), (9620, .03, .25), (1840, .05, .15)], 0.6, tau=1e-4, rng=rng)


def light_switch():
    """The hallway wall switch, outside the front door: the toggle's snap and the plate."""
    rng = seeded('light-switch')
    snap = [(2100, .006, 1.0), (3600, .004, .7), (5200, .003, .45), (7400, .002, .25)]
    plate = [(420, .012, .6), (900, .009, .5), (1500, .006, .3)]

    def one():
        return norm(modal(snap, 0.05, tau=1.8e-4, rng=rng) + modal(plate, 0.05, tau=6e-4, rng=rng))
    return minphase(lay((0, one(), 1.0), (0.007, one(), 0.45)), lp(4500, 2))


def heartbeat(rng, gap):
    """One 'lub-dub', heard through the chest: low thumps (saturated), plus a CLEAN 180-260 Hz 'thud' layer (damped
    sines, soft attack: no noise, no clipping), because a phone speaker plays nothing of the sub. (A saturated noise
    burst here sounded like the speaker breaking up at the end of the video; the creator heard it.)"""
    def thump(f, d, dur):
        m = n_(dur)
        tt = t_(m)
        return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.15 * np.exp(-tt / 0.02))) / SR) * env_ad(m, 0.005, d)

    x = lay((0, thump(52, .08, .4), 1.0), (0, thump(34, .1, .4), 0.5), (0, thump(105, .045, .3), 0.35),
            (gap, thump(64, .06, .3), 0.72), (gap, thump(128, .035, .2), 0.29))
    low = minphase(np.tanh(2.2 * norm(x)), lp(420, 2))
    def soft(f, d, dur):  # a damped sine with a 7 ms raised-cosine attack: a round thump, no click
        m = n_(dur)
        tt = t_(m)
        return np.sin(2 * np.pi * f * tt) * np.exp(-tt / d) * (0.5 - 0.5 * np.cos(np.pi * np.clip(tt / 0.007, 0, 1)))
    mid = lay((0, norm(soft(190, .045, .3)), 1.0), (0, norm(soft(255, .03, .25)), 0.45),
              (gap, norm(soft(215, .035, .25)), 0.75), (gap, norm(soft(290, .022, .2)), 0.3))
    return lay((0, norm(low), 1.0), (0, norm(mid), 1.4))


def record_scratch(source):
    """A vinyl scratch made from our own music: the record (`source`) is pulled back and pushed forward by hand, so
    the playback speed swings; stylus hiss and crackle grow with the speed."""
    rng = seeded('scratch')
    dur = 0.3
    n = n_(dur)
    t = t_(n)
    v = np.interp(t, [0, 0.035, 0.09, 0.14, 0.2, 0.26, 0.3], [1.0, -3.0, -1.4, 0.0, 3.2, 1.0, 0.0])
    src = minphase(source, lp(5000, 2))
    pos = n_(0.25) + np.cumsum(v)
    y = np.interp(pos, np.arange(len(src)), src) * (0.3 + 0.7 * np.abs(v) / 3.2)
    hiss = minphase(rng.standard_normal(n), bp(1000, 7000)) * np.abs(v) / 3.2
    x = norm(y) + 0.12 * norm(hiss) + 0.15 * norm(crackle(dur, rng, 60, (1500, 8000)))
    return x * np.minimum(1, t / 0.002) * np.clip((dur - t) / 0.02, 0, 1)


def door_hum():
    """DOOR-MOM's wordless hum through the front door: an original four-note phrase (E4 C4 D4 A3, not a known song),
    sung on a nasal 'mm' with vibrato and portamento, then muffled by the wood (the reverb is added at placement)."""
    rng = seeded('door-mom-hum')
    notes = [(329.63, 0.36), (261.63, 0.30), (293.66, 0.34), (220.00, 0.62)]
    dur = sum(d for _, d in notes) + 0.15
    n = n_(dur)
    t = t_(n)
    f = np.full(n, notes[0][0])
    edges = np.cumsum([0] + [d for _, d in notes])
    for (fa, _), (fb, _), e in zip(notes, notes[1:], edges[1:]):
        f = np.where(t >= e, fb, f) * 1.0
        g = (t > e - 0.03) & (t < e + 0.03)
        f[g] = fa + (fb - fa) * smoothstep((t[g] - (e - 0.03)) / 0.06)
    since = t - edges[np.clip(np.searchsorted(edges, t, side='right') - 1, 0, len(notes) - 1)]
    f = f * (1 + 0.005 * np.sin(2 * np.pi * 5.2 * t) * smoothstep(since / 0.15) + 0.002 * smooth_rand(n, 20, rng))
    a = smoothstep(t / 0.06) * (1 - smoothstep((t - (dur - 0.45)) / 0.45)) * (0.92 + 0.08 * smooth_rand(n, 12, rng))
    a *= 1 - 0.25 * sum(np.exp(-((t - e) / 0.03) ** 2) for e in edges[1:-1])
    src = additive(f, lambda k, fk: k ** -1.6, 5000, rng) * a
    nasal = chain(hp(120, 2), bump(270, 2.5, 12), bump(1000, 2.5, -14), bump(2200, 3, 3), lp(3000, 2))
    wood = chain(lp(1400, 3), bump(230, 1.5, 3))
    return minphase(minphase(src, nasal), wood)


# ---------------------------------------------------------------------------- beds
def room_tone(dur, seed):
    """The apartment at night: very quiet broadband air, decorrelated left/right."""
    rng = seeded(seed)
    n = n_(dur)
    mag = chain(hp(45, 2), tilt(100, -3), lp(5000, 1), bump(120, 0.7, 4))
    return np.stack([minphase(rng.standard_normal(n), mag) for _ in range(2)], 1)


def hvac(dur):
    """The building's HVAC: a low duct rumble, the blower's faint tone, air hiss; left/right decorrelated."""
    rng = seeded('hvac')
    n = n_(dur)
    t = t_(n)
    out = []
    for ch in range(2):
        rumble = minphase(rng.standard_normal(n), chain(lp(160, 2), hp(28, 2)))
        hiss = minphase(rng.standard_normal(n), chain(bp(400, 1800, 1), tilt(400, -3)))
        blower = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) for f, a in ((87, 1.0), (174, 0.4), (261, 0.15)))
        out.append(norm(rumble) + 0.35 * norm(hiss) * (0.85 + 0.15 * smooth_rand(n, 0.2, rng)) + 0.12 * norm(blower))
    return np.stack(out, 1)


def fridge_hum(dur):
    """The old fridge's compressor: 60 Hz mains hum with its harmonics (120 Hz strongest), a buzz rattling at 120 Hz
    (what a phone speaker hears), the fan; slow drift."""
    rng = seeded('fridge')
    n = n_(dur)
    t = t_(n)
    f = 60 * (1 + 0.0008 * smooth_rand(n, 0.2, rng))
    ph = 2 * np.pi * np.cumsum(f) / SR
    hum = sum(undb(g) * np.sin(k * ph + rng.uniform(0, 6.28)) for k, g in
              ((1, -8), (2, 0), (3, -6), (4, -9), (5, -16), (6, -14), (8, -20), (10, -24), (12, -27)))
    buzz = minphase(rng.standard_normal(n), bp(700, 3000)) * (0.5 + 0.5 * np.sin(2 * ph)) ** 4
    fan = minphase(rng.standard_normal(n), chain(bp(150, 1200, 1), tilt(150, -3)))
    x = norm(hum) + undb(-22) * norm(buzz) + undb(-24) * norm(fan)
    return x * (1 + 0.05 * np.sin(2 * np.pi * 0.23 * t))


# ---------------------------------------------------------------------------- music
def drone(dur, seed, root=55.0, dark=1.0, sub_octave=0.0):
    """The dark ambient bed (no melody): root, fifth, minor tenth and octave as dark saw tones under a slowly
    breathing low-pass, a little air; each side detuned on its own (stereo)."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        x = np.zeros(n)
        fc = (260 + 160 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.06 * t + rng.uniform(0, 6.28)))) / dark
        for ratio, lvl in ((1, 1.0), (1.5, 0.32), (2.4, 0.12), (2, 0.25)):
            f = np.full(n, root * ratio * (1 + rng.normal(0, 0.0015)))
            x += lvl * additive(f, lambda k, fk: (1 / k) / np.sqrt(1 + (fk / fc) ** 4), 1400, rng)
        if sub_octave:
            x += sub_octave * np.sin(2 * np.pi * root / 2 * t)
        air = minphase(rng.standard_normal(n), bp(250, 1100)) * (0.5 + 0.5 * smooth_rand(n, 0.3, rng))
        x = norm(x) + 0.06 * norm(air)
        out[:, ch] = x * (0.8 + 0.2 * np.sin(2 * np.pi * 0.21 * t + rng.uniform(0, 6.28)))
    return out


def soft_pulse():
    """One beat of the slow, soft pulse: a muted low A."""
    n = n_(0.6)
    t = t_(n)
    x = sum(k ** -1.5 * np.sin(2 * np.pi * 55 * k * t) for k in range(1, 9)) * env_ad(n, 0.045, 0.28)
    return minphase(x, lp(500, 2))


def piano(f0, dur, seed):
    """A low piano note: two slightly detuned stiff strings (inharmonic partials), hammer felt and strike point
    shaping the spectrum, two-stage decay, a hammer thump and a soundboard colour."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    B = 0.00025
    x = np.zeros(n)
    for det in (-0.12, 0.12):
        for k in range(1, int(5000 / f0)):
            fk = k * f0 * np.sqrt(1 + B * k * k) + det * k
            ak = abs(np.sin(np.pi * k / 7.3)) / k ** 0.8 / np.sqrt(1 + (fk / 1100) ** 2)
            T1, T2 = 0.6 / (1 + fk / 500), 4.0 / (1 + fk / 400)
            x += ak * (0.6 * np.exp(-t / T1) + 0.4 * np.exp(-t / T2)) * np.sin(2 * np.pi * fk * t + rng.uniform(0, 6.28))
    x = norm(x) * np.minimum(1, t / 0.003)
    m = n_(0.05)
    x[:m] += 0.15 * norm(minphase(rng.standard_normal(m) * env_ad(m, 0.001, 0.02), lp(400)))
    return minphase(x, chain(bump(120, 1, 3), bump(320, 1, 2), bump(800, 1.2, 2), lp(6000)))


def tuba(f0, dur, rng):
    n = n_(dur)
    t = t_(n)
    f = f0 * (1 - 0.03 * np.exp(-t / 0.03))
    bright = 4 + 6 * np.exp(-t / 0.06)
    a = np.minimum(1, t / 0.012) * (0.7 + 0.3 * np.exp(-t / 0.08)) * np.clip((dur - t) / 0.05, 0, 1)
    return additive(f, lambda k, fk: np.exp(-k / bright), 3000, rng) * a


def pizz(f0, rng, dur=0.5):
    """A pizzicato string: a plucked string's harmonics (pluck point 0.18), higher ones dying first, through a body."""
    n = n_(dur)
    t = t_(n)
    x = np.zeros(n)
    for k in range(1, int(6000 / f0)):
        x += abs(np.sin(np.pi * k * 0.18)) / k ** 1.1 * np.exp(-t / (0.42 / (1 + 0.5 * (k - 1)))) * np.sin(2 * np.pi * k * f0 * t + rng.uniform(0, 6.28))
    return minphase(x * np.minimum(1, t / 0.002), chain(bump(280, 1.5, 4), bump(900, 1.5, 3), lp(5000)))


def woodblock(rng, f):
    return modal([(f, .03, 1.0), (f * 2.65, .015, .5), (f * 4.3, .008, .25)], 0.15, tau=2e-4, rng=rng, jitter=(.005, .1, .5))


def goofy_beat(dur, seed):
    """Brody's goofy bouncy beat (original): an oom-pah tuba line, pizzicato off-beat chords, a woodblock, a shaker,
    132 bpm in F. Ends wherever it is cut."""
    rng = seeded(seed)
    beat = 60 / 132
    F2, C2, Bb1, G2, A2 = 87.31, 65.41, 58.27, 98.0, 110.0
    bars = [(F2, C2, (220.0, 261.63, 349.23)), (Bb1, F2, (233.08, 293.66, 349.23)), (C2, G2, (233.08, 261.63, 329.63)), (F2, A2, (220.0, 261.63, 349.23))]
    parts = []
    i = 0
    while i * beat < dur:
        low1, low2, chord = bars[(i // 4) % len(bars)]
        b = i % 4
        if b in (0, 2):
            parts.append((i * beat, norm(tuba(low1 if b == 0 else low2, 0.24, rng)), 1.0 * undb(rng.normal(0, 0.6))))
        else:
            for f in chord:
                parts.append((i * beat + rng.uniform(0, 0.008), norm(pizz(f, rng)), 0.28 * undb(rng.normal(0, 0.8))))
        parts.append((i * beat + beat / 2, norm(woodblock(rng, 980 if b % 2 else 760)), 0.32))
        for h in (0, 0.5):
            m = n_(0.05)
            parts.append((i * beat + h * beat, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.003, 0.018), hp(4500))), 0.06 + 0.03 * (h > 0)))
        i += 1
    return lay(*parts)


def strings(notes, dur, seed, trem_hz=14.0, gliss=None, dyn=None, body='violin', players=3, kmax_hz=8000.0):
    """A string section playing tremolo: per note several players (detuned, own vibrato), bow strokes at about
    trem_hz, bow noise, a violin/cello body. gliss(t): pitch factor over time, dyn(t): dynamics."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    g = gliss(t) if gliss else 1.0
    d = dyn(t) if dyn else 1.0
    x = np.zeros(n)
    for f0, lvl in notes:
        for _ in range(players):
            f = f0 * g * 2 ** (rng.normal(0, 6) / 1200) * (1 + 0.004 * np.sin(2 * np.pi * rng.uniform(5, 6.2) * t + rng.uniform(0, 6.28)))
            tone = additive(f, lambda k, fk: 1 / k, kmax_hz, rng)
            tp = np.cumsum(trem_hz * (1 + 0.08 * smooth_rand(n, 3, rng))) / SR + rng.uniform(0, 1)
            stroke = 0.35 + 0.65 * (0.5 + 0.5 * np.cos(2 * np.pi * (tp % 1))) ** 3
            bow = minphase(rng.standard_normal(n), bp(2000, 7000)) * stroke
            x += lvl * (norm(tone) + 0.04 * norm(bow)) * stroke
    eq = chain(bump(290, 2, 4), bump(480, 2, 3), bump(1500, 2, -3), bump(2900, 1.5, 5), lp(9000)) if body == 'violin' else \
        chain(bump(200, 2, 4), bump(600, 2, 3), lp(5000))
    return minphase(x, eq) * d


def riser(dur, seed, hold=0.0):
    """A noise riser: a band climbing 600 Hz -> 7 kHz over `dur`, swelling, with a sine gliding up under it; it then
    holds its top for `hold` seconds (for a crossfade out past the cut)."""
    rng = seeded(seed)
    n = n_(dur + hold)
    t = t_(n)
    p = np.minimum(t / dur, 1.0)
    x = shaped_noise(dur + hold, rng, lambda tt, f: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / (600 * (7000 / 600) ** min(tt / dur, 1.0))) / 0.6) ** 2))
    tone = np.sin(2 * np.pi * np.cumsum(300 * 4 ** p) / SR)
    return (norm(x) + 0.25 * tone) * p ** 2


def bass_drop():
    """The slow-motion bass drop on the tackle cut: a saturated sine falling 110 -> 30 Hz, a low boom."""
    rng = seeded('bass-drop')
    n = n_(2.2)
    t = t_(n)
    f = 30 + 80 * np.exp(-t / 0.45)
    x = np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(n, 0.006, 0.6)) / np.tanh(2.5)
    m = n_(0.4)
    return lay((0, x, 1.0), (0, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.08), lp(300))), 0.4))


def sine_tones(dur, freqs, seed):
    rng = seeded(seed)
    t = t_(n_(dur))
    return sum(a * np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape)) / SR + rng.uniform(0, 6.28)) for f, a in freqs)


def string_screech():
    """The freeze stinger's string screech: a high cluster bowed hard, sliding up, harsh."""
    rng = seeded('screech')
    dur = 2.0
    n = n_(dur)
    t = t_(n)
    x = strings([(1397.0, 1.0), (1480.0, 0.9), (1568.0, 0.85), (1661.0, 0.8)], dur, 'screech-strings', trem_hz=22,
                gliss=lambda tt: 2 ** ((-1 + 3 * smoothstep(tt / 0.12)) / 12), players=3, kmax_hz=12000)
    scrape = minphase(rng.standard_normal(n_(0.1)) * env_ad(n_(0.1), 0.002, 0.05), bp(2000, 8000))
    x = norm(x) * env_ad(n, 0.008, 0.35)
    return lay((0, x, 1.0), (0, norm(scrape), 0.45))


def deep_boom():
    """The freeze stinger's deep boom: a saturated sub sine falling 72 -> 30 Hz with a low noise thump; it rings about
    1 s and has died away before the first slow heartbeat (B29: 'then silence except one slow heartbeat')."""
    rng = seeded('boom')
    m = n_(0.5)
    # (gently driven and low-passed: at drive 2.5 its odd harmonics made a buzzy ~300 Hz band for ~2 s under the CTA)
    boom = minphase(sub_thump(72, 30, 0.45, 0.42, 1.8, drive=1.3, attack=0.004), lp(160, 2))
    return lay((0, norm(boom), 1.0), (0, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.1), lp(400))), 0.35))


# ============================================================================ the mixer
def stereo(x, pan=0.0):
    th = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)], 1) * np.sqrt(2)


class Mixer:
    def __init__(self, dur):
        self.n = n_(dur)
        self.bus = {k: np.zeros((self.n, 2)) for k in STEMS}
        self.cues = []
        self.duck = np.zeros(self.n)  # voice activity 0..1, from the voice stem (set_duck)
        self.fast_duck = np.zeros(self.n)  # the same with a fast attack and release (set_duck)
        self._irs = {}
        self.keep = None  # a list: keep every placed cue (name, stem, first sample, audio), for checking what masks what

    def ir(self, kind):
        if kind not in self._irs:
            self._irs[kind] = make_ir(seeded('ir-' + kind), **IRS[kind])
        return self._irs[kind]

    def place(self, bus, t, x, name, *, peak=None, rms=None, gain=0.0, pan=0.0, duck=0.0, duck_after=0.0, duck_env=None, room=None,
              end=None, fade_out=HARD_CUT_FADE, event=None, anchor=None, note=''):
        """Add a cue. peak/rms: level of the dry cue in dBFS; room: (space, wet dB); end: hard cut time (s);
        duck: dB of ducking under the voices, from duck_after seconds into the cue (a hit stays full, its tail ducks);
        duck_env: the voice-activity curve to duck with (default: self.duck; see fast_duck for one that lets go at once);
        event/anchor: what places it (for the cue sheet)."""
        x = np.asarray(x, float)
        if peak is not None:
            x = x * undb(peak) / (np.abs(x).max() + 1e-12)
        if rms is not None:
            x = x * undb(rms) / (np.sqrt(np.mean(np.square(x))) + 1e-12)
        x = x * undb(gain)
        y = x if x.ndim == 2 else stereo(x, pan)
        if room:
            w = fft_conv(mono(x), self.ir(room[0])) * undb(room[1])
            yy = np.zeros((max(len(y), len(w)), 2))
            yy[:len(y)] += y
            yy[:len(w)] += w
            y = yy
        i0 = n_(t)
        cut = end is not None and n_(end) - i0 < len(y)  # the cue really is cut at `end` (not just allowed to be)
        if end is not None:
            y = fades(y[: max(0, n_(end) - i0)], r=fade_out)
        i1 = min(self.n, i0 + len(y))
        y = y[: i1 - i0]
        if duck:
            env = self.duck if duck_env is None else duck_env
            d = env[i0:i1] * np.clip((t_(i1 - i0) - duck_after) / 0.03, 0, 1) if duck_after else env[i0:i1]
            y = y * undb(-duck * d)[:, None]
        self.bus[bus][i0:i1] += y
        if self.keep is not None:
            self.keep.append((name, bus, i0, y))
        a = np.abs(mono(y)) if len(y) else np.zeros(1)
        attack = float(np.argmax(a >= a.max() * undb(-10)) / SR * 1000) if a.max() > 0 else None
        onset = float(np.argmax(a >= a.max() * undb(-20)) / SR * 1000) if a.max() > 0 else None  # its own first audible sample
        self.cues.append({'id': name, 'stem': bus, 't': round(t, 4), 'end': round(i1 / SR, 4), 'event': event, 'anchor': anchor,
                          'peak_dbfs': round(peak_db(y), 1) if len(y) else None, 'attack_ms': None if attack is None else round(attack, 1),
                          'onset_ms': None if onset is None else round(onset, 2),
                          'hard_end': bool(cut and fade_out <= 0.01 and i1 < self.n), 'duck_db': duck, 'note': note})
        return y

    def set_duck(self, attack=0.02, release=0.25, hold=0.1, look=0.03):
        """The ducking curve for the beds and most cues (self.duck); see voice_activity."""
        self.duck = self.voice_activity(attack, release, hold, look)
        self.fast_duck = self.voice_activity(0.005, 0.04, 0.06, 0.012)  # for an effect that must stay out of ONE word:
        #   in fast, held through the word's own dips (a nasal, a stop), out 40 ms after it

    def voice_activity(self, attack, release, hold, look):
        """Voice activity for ducking: 10 ms RMS of the voice stem mapped -48..-34 dBFS -> 0..1, with lookahead,
        attack, hold and release (at a 1 kHz control rate)."""
        v = mono(self.bus['voice'])
        hop, win = SR // 1000, SR // 100
        c = np.concatenate([[0], np.cumsum(v ** 2)])
        idx = np.arange(0, self.n, hop)
        lo, hi = np.clip(idx - win // 2, 0, self.n), np.clip(idx + win // 2, 0, self.n)
        lev = 10 * np.log10((c[hi] - c[lo]) / np.maximum(hi - lo, 1) + 1e-12)
        a = np.clip((lev + 48) / 14, 0, 1)
        k = int(look * 1000)
        a = np.concatenate([a[k:], np.zeros(k)])
        out, g, h = np.zeros(len(a)), 0.0, 0
        ka, kr = 1 - np.exp(-1 / (attack * 1000)), 1 - np.exp(-1 / (release * 1000))
        for i, x in enumerate(a):
            if x >= g:
                g += (x - g) * ka
                h = int(hold * 1000)
            elif h > 0:
                h -= 1
            else:
                g += (x - g) * kr
            out[i] = g
        return np.interp(np.arange(self.n), idx, out)

    def mute(self, t0, t1, buses):
        """Hard silence: nothing at all on these stems from t0 to t1 (a HARD_CUT_FADE fade into it, no click)."""
        i0, i1 = n_(t0), n_(t1)
        k = n_(HARD_CUT_FADE)
        for b in buses:
            self.bus[b][i0 - k:i0] *= np.linspace(1, 0, k)[:, None]
            self.bus[b][i0:i1] = 0.0


# ============================================================================ audibility of every cue
THIRD_OCT = np.array([63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000,
                      5000, 6300, 8000, 10000])


def band_powers(frames):
    """1/3-octave band powers of each row of `frames` (Hann window)."""
    k = frames.shape[1]
    X = np.abs(np.fft.rfft(frames * np.hanning(k), axis=1)) ** 2
    f = np.fft.rfftfreq(k, 1 / SR)
    return np.stack([X[:, (f >= c * 2 ** (-1 / 6)) & (f < c * 2 ** (1 / 6))].sum(1) for c in THIRD_OCT], 1)


def audibility(mx, mix, look=2.0):
    """For every placed cue (not the voices or the long beds): how far it stands out of everything else in the mix at
    its best moment: the largest (cue band power - rest band power) in dB over 1/3-octave bands, over 10 ms windows
    (clicks, ticks) and 50 ms windows (thumps, creaks), in its first `look` seconds. Written into each cue's entry
    as 'audible_db' (+ the band and the moment); check_sound.py flags the weak ones."""
    for entry, (name, bus, i0, y) in zip(mx.cues, mx.keep):
        if bus == 'voice' or len(y) > 20 * SR:
            continue
        ym = mono(y)
        L = min(len(ym), n_(look), len(mix) - i0)
        best = (-np.inf, None, None)
        for win, hop, fmin in ((n_(0.01), n_(0.005), 400), (n_(0.05), n_(0.01), 0)):  # 10 ms resolves bands from 400 Hz up
            if L < win:
                continue
            idx = np.arange(0, L - win + 1, hop)
            fr = np.arange(win)[None, :] + idx[:, None]
            c = ym[fr]
            keep_rows = np.abs(c).max(1) > 1e-6
            if not keep_rows.any():
                continue
            c = c[keep_rows]
            r = mix[i0 + fr[keep_rows]] - c
            pc, pr = band_powers(c), band_powers(r)
            snr = 10 * np.log10(pc + 1e-20) - 10 * np.log10(pr + 1e-20)
            snr[pc < 1e-14] = -np.inf  # a band the cue has (almost) nothing in
            snr[:, THIRD_OCT < fmin] = -np.inf
            j, b = np.unravel_index(np.argmax(snr), snr.shape)
            if snr[j, b] > best[0]:
                best = (float(snr[j, b]), int(THIRD_OCT[b]), round(float(idx[keep_rows][j] / SR), 3))
        if best[1] is not None:
            entry.update(audible_db=round(best[0], 1), audible_band_hz=best[1], audible_at_s=best[2])


# ============================================================================ mastering
def oversampled_peak(x, k=4):
    """Per-sample true-peak estimate (max over channels of the k-times band-limited oversampled signal)."""
    n = len(x)
    out = np.zeros(n)
    for ch in range(x.shape[1]):
        X = np.fft.rfft(x[:, ch])
        Y = np.zeros(k * n // 2 + 1, complex)
        Y[:len(X)] = X
        out = np.maximum(out, np.abs(np.fft.irfft(Y, k * n) * k).reshape(n, k).max(1))
    return out


def true_peak_limit(x, ceiling_db, look=0.0015, release=0.08, block=32):
    """Lookahead true-peak limiter: the gain is at most what every (oversampled) peak needs, reaches it ~3 ms before
    the peak, and recovers with an 80 ms release."""
    if x.ndim == 1:
        y, gr = true_peak_limit(x[:, None], ceiling_db, look, release, block)
        return y[:, 0], gr
    n = len(x)
    req = np.minimum(1.0, float(undb(ceiling_db)) / np.maximum(oversampled_peak(x), 1e-9))
    L = max(1, n_(look))
    pad = (-n) % L + L
    a = np.concatenate([req, np.ones(pad)]).reshape(-1, L)
    pre = np.minimum.accumulate(a, 1).ravel()
    suf = np.minimum.accumulate(a[:, ::-1], 1)[:, ::-1].ravel()
    m = np.minimum(suf[:n], pre[L - 1:L - 1 + n])  # min of req over [i, i + L)
    C = np.concatenate([[0.0], np.cumsum(np.concatenate([np.ones(L), m]))])
    s = (C[L + 1:] - C[1:-L]) / L  # mean of m over (i - L, i] (gain 1 before the start)
    nb = -(-n // block)
    bl = np.concatenate([s, np.ones(nb * block - n)]).reshape(nb, block).min(1)
    r = np.exp(-block / (release * SR))
    g, cur = np.empty(nb), 1.0
    for i, v in enumerate(bl):
        cur = v if v < cur else v - (v - cur) * r
        g[i] = cur
    gain = np.minimum(np.repeat(g, block)[:n], s)
    return x * gain[:, None], float(20 * np.log10(gain.min()))


def ebur128(x):
    """Integrated loudness (LUFS), loudness range (LU) and true peak (dBTP) of a stereo float buffer, by ffmpeg."""
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                        '-af', 'ebur128=peak=true', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    s = p.stderr.decode()[p.stderr.decode().rfind('Summary:'):]
    get = lambda k: float(re.search(k + r':\s+(-?[\d.]+|-inf)', s).group(1))
    return {'I': get('I'), 'LRA': get('LRA'), 'TP': get('Peak')}


def master(mix, target=LUFS_TARGET, ceiling=TP_CEILING):
    """Gain to `target` LUFS integrated, then the true-peak limiter; repeated until the measured loudness is on
    target (the limiter takes a little loudness off)."""
    g = target - ebur128(mix)['I']
    for _ in range(6):
        y, gr = true_peak_limit(mix * undb(g), ceiling)
        m = ebur128(y)
        if abs(m['I'] - target) < 0.05:
            break
        g += target - m['I']
    return y, {'gain_db': round(float(g), 2), 'limiter_max_gr_db': round(-gr, 2), 'ceiling_dbtp': ceiling, **m}


# ============================================================================ the score
def compress(x, thr_db, ratio=3.0, knee=6.0, attack=0.004, release=0.08):
    """Feed-forward compressor on a 5 ms RMS envelope (1 kHz control rate, soft knee): evens out a voice line's
    shouted syllables so the master limiter never has to."""
    m = mono(x)
    n = len(m)
    hop, win = SR // 1000, SR // 200
    c = np.concatenate([[0], np.cumsum(m ** 2)])
    idx = np.arange(0, n, hop)
    lo, hi = np.clip(idx - win // 2, 0, n), np.clip(idx + win // 2, 0, n)
    over = 10 * np.log10((c[hi] - c[lo]) / np.maximum(hi - lo, 1) + 1e-12) - thr_db
    gr = np.where(over <= -knee / 2, 0.0, np.where(over >= knee / 2, (1 / ratio - 1) * over, (1 / ratio - 1) * (over + knee / 2) ** 2 / (2 * knee)))
    ka, kr = 1 - np.exp(-1 / (attack * 1000)), 1 - np.exp(-1 / (release * 1000))
    g, out = 0.0, np.empty(len(gr))
    for i, v in enumerate(gr):
        g += (v - g) * (ka if v < g else kr)
        out[i] = g
    return x * undb(np.interp(np.arange(n), idx, out))


def line_lufs(y):
    """Integrated loudness (BS.1770, by ffmpeg) of one mono voice line as it plays on the stereo bus (L = R)."""
    z = np.concatenate([np.asarray(y, float), np.zeros(n_(0.5))])  # >= one 400 ms block even for a short line
    return ebur128(np.stack([z, z], 1))['I']


def active_rms_db(x, floor_db=25.0):
    """RMS of the speech in a line: 20 ms frames within floor_db of the loudest frame."""
    m = mono(x)
    k = SR // 50
    fr = m[: len(m) // k * k].reshape(-1, k)
    p = np.mean(fr ** 2, 1)
    keep = p > p.max() * undb(-floor_db) ** 2
    return float(10 * np.log10(p[keep].mean() + 1e-20))


def duck_music_to_target(mx, lines, ramp=0.1, spans=None, exact=False):
    """Music under each voice line to MUSIC_UNDER_VOICE dB below the voice (mean power over the line, as check_sound
    measures it). Too loud: the whole music bus is turned down to the near edge of the band over that line. Ducked
    deeper than the far edge: the DUCKED music cues playing there are let up toward it, by at most their own duck (so
    never above their un-ducked level); cues that are not ducked (faint beds the script wants faint) stay as they are.
    Gain ramps of up to `ramp` s, never overlapping the next line's. spans: [(t0, t1)] of the lines in seconds, for
    voice lines that are not 24 kHz arrays (Part 2 places pre-rendered 48 kHz clips); default: from `lines`.
    exact=True measures the music over a line from the summed signals (cues that share a root, like a drone and a pulse
    on it, are correlated: their powers do not simply add) and solves for the let-up that lands on the target; the
    default (False) adds the cues' powers, as Part 1 was mixed."""
    lo, hi = MUSIC_UNDER_VOICE
    v = mono(mx.bus['voice'])
    music = [(k, c) for k, c in zip(mx.keep, mx.cues) if c['stem'] == 'music']
    spans = sorted(((t0, t0 + len(x) / (SR // 2)) for b, t0, x, spk in lines)) if spans is None else sorted(spans)  # x: the 24 kHz line
    down_t, down_g = [0.0], [0.0]
    report = []
    for k, (t0, t1) in enumerate(spans):
        r_in = min(ramp, (t0 - (spans[k - 1][1] if k else 0.0)) / 2)
        r_out = min(ramp, ((spans[k + 1][0] if k + 1 < len(spans) else mx.n / SR) - t1) / 2)
        i0, i1 = n_(t0), n_(t1)
        pv = np.mean(v[i0:i1] ** 2)
        pd = pn = 0.0
        duckable = []
        if exact:
            sd_, sn_ = np.zeros(i1 - i0), np.zeros(i1 - i0)
        for (name, bus, j0, y), c in music:
            a_, z_ = max(i0, j0), min(i1, j0 + len(y))
            if z_ <= a_:
                continue
            p = np.sum(mono(y[a_ - j0:z_ - j0]) ** 2) / (i1 - i0)
            if exact:
                (sd_ if c['duck_db'] > 0 else sn_)[a_ - i0:z_ - i0] += mono(y[a_ - j0:z_ - j0])
            if c['duck_db'] > 0:
                pd += p
                duckable.append((j0, y, c['duck_db'], p))
            else:
                pn += p
        if exact:
            pd, pn, pc = np.mean(sd_ ** 2), np.mean(sn_ ** 2), np.mean(sd_ * sn_)
        if pd + pn < 1e-10:
            continue
        diff = 10 * np.log10(pv / (pd + pn + (2 * pc if exact else 0.0)))
        if diff < lo:  # too loud: everything down
            g = diff - (lo + 0.5)
            down_t += [t0 - r_in, t0, t1, t1 + r_out]
            down_g += [0.0, g, g, 0.0]
            report.append(f'{t0:.2f}:{g:+.1f}')
        elif diff > hi and pd > 0:  # ducked too deep: let the ducked cues up
            target = pv / 10 ** ((hi - 0.5) / 10)
            if exact:  # (a s_d + s_n)^2 averaged = target, for the amplitude a
                a2 = ((-pc + np.sqrt(max(0.0, pc ** 2 - pd * (pn - target)))) / pd) ** 2
                need = a2 if pc ** 2 - pd * (pn - target) >= 0 else 1.0
            else:
                need = (target - pn) / pd
            if need <= 1:
                continue
            g = min(10 * np.log10(need), min(d for _, _, d, p in duckable if p >= 0.1 * sum(q for *_, q in duckable)))  # (a cue silent there does not cap it)
            w0, w1 = n_(t0 - r_in), n_(t1 + r_out)
            win = np.interp(t_(w1 - w0) + (t0 - r_in), [t0 - r_in, t0, t1, t1 + r_out], [0, 1, 1, 0])
            for j0, y, d, p in duckable:
                a_, z_ = max(w0, j0), min(w1, j0 + len(y))
                if z_ > a_:
                    f = 1 + (undb(g) - 1) * win[a_ - w0:z_ - w0, None]
                    mx.bus['music'][a_:z_] += y[a_ - j0:z_ - j0] * (f - 1)
                    y[a_ - j0:z_ - j0] *= f  # the kept copy of the cue too (audibility() measures each cue from it)
            report.append(f'{t0:.2f}:+{g:.1f}(ducked cues)')
    down_t.append(mx.n / SR); down_g.append(0.0)
    env = undb(np.interp(t_(mx.n), down_t, down_g))
    mx.bus['music'] *= env[:, None]
    for (name, bus, j0, y), c in music:
        y *= env[j0:j0 + len(y), None] if y.ndim == 2 else env[j0:j0 + len(y)]
    print('music under the voices, adjusted (line start: dB):', ' '.join(report))
    return report


def build(ep, beats, events, word_times, lines, total, keep=None, line_gain_db=None):
    """Place the voices, every cue and the music; mix and master. lines: [(beat dict, t0, mono 24 kHz array, speaker)];
    line_gain_db: {beat: dB} a line's level re its speaker's level (the whispered lines sit a few dB under).
    Returns (mastered mix, stems dict, cue list, master stats)."""
    line_gain_db = line_gain_db or {}
    ep = Path(ep)
    B = {b['id']: b for b in beats}
    EV = {e['id']: e['t'] for e in events}
    WT = {k: v for k, v in word_times.items()}

    def word(beat, w):
        return next(x['start'] for x in WT[beat]['words'] if x['w'] == w)

    def start(b):
        return B[b]['start']

    def stop(b):
        return B[b]['end']

    mx = Mixer(total)
    mx.keep = keep if keep is not None else []
    # ------------------------------------------------ voices: 48 kHz, a high-pass, gentle compression, each line to its speaker's level
    clip_dir = ep / 'audio' / 'lines'
    clip_dir.mkdir(parents=True, exist_ok=True)
    for b, t0, x, spk in lines:
        y = minphase(resample_2x(x), hp(75, 2))  # the one sample-rate change: 24 kHz TTS -> 48 kHz, then 48 kHz throughout
        y = compress(y, active_rms_db(y) + 4.0)  # only the syllables more than 4 dB over the line's average
        y = y * undb(VOICE_RMS.get(spk, VOICE_RMS['NARRATOR']) - active_rms_db(y))
        for _ in range(4):  # the same integrated loudness for every line (peaks limited; the limiter costs a little)
            y = y * undb(VOICE_LUFS - line_lufs(y))
            y, _ = true_peak_limit(y, VOICE_PEAK, release=0.05)
        y = fades(y, a=CLIP_FADE_IN, r=CLIP_FADE_OUT)
        sf.write(clip_dir / f"{b['id']}_{spk}.wav", y.astype(np.float32), SR, subtype='PCM_24')  # the clip exactly as mixed
        mx.place('voice', t0, y, f"{b['id']} {spk}", anchor=f"beat {b['id']} start + 0.03 (+ trimmed lead-in)",
                 note=f'{spk} line, {VOICE_LUFS} LUFS (like every line)' + (' (whispered)' if b['id'] in line_gain_db else ''))
    mx.set_duck()
    v = mono(mx.bus['voice'])
    narr_peak_b01 = peak_db(v[n_(start('B01')):n_(stop('B01'))])

    def ev(eid, bus, x, **kw):  # a sync cue, exactly on its timeline event
        return mx.place(bus, EV[eid], x, kw.pop('name', eid), event=eid, anchor=f'event {eid}', **kw)

    # ------------------------------------------------ beds (fx): room tone, HVAC, fridge
    silence0, silence1 = EV['hum-cut'], EV['closet-knock']  # the dead-silence window: no music, no hum, no room tone
    mx.place('fx', 0.0, fades(room_tone(silence0, 'room-1'), r=HARD_CUT_FADE), 'room tone', rms=-54.5, duck=1.5, anchor='0.0 -> event hum-cut',
             note='quiet apartment air; off in the dead-silence window')
    mx.place('fx', silence1, fades(room_tone(total - silence1, 'room-2'), a=0.6), 'room tone (after the closet knock)', rms=-58.5,
             anchor='event closet-knock -> end', note='back, quieter, under the knock; no hum (it is inside)')
    mx.place('fx', start('B02'), fades(hvac(silence0 - start('B02')), a=0.4, r=HARD_CUT_FADE), 'building HVAC hum', rms=-48.5, duck=1.5,
             anchor='beat B02 start -> event hum-cut', note='B02: faint building HVAC hum')
    fr = fridge_hum(silence0 - start('B03'))
    lvl = np.where(t_(len(fr)) < stop('B05') - start('B03'), -36.0, -45.5)  # dBFS RMS: clear in the kitchen shots, then faint
    lvl = box_smooth(lvl, n_(0.3))
    fr = fr / np.sqrt(np.mean(fr ** 2)) * undb(lvl)
    mx.place('fx', start('B03'), fades(fr, a=0.03, r=HARD_CUT_FADE), 'fridge hum', pan=-0.15, duck=4, anchor='beat B03 start -> event hum-cut',
             note='clear in S03/S04 (the kitchen, the note on the fridge: -36 dBFS RMS), faint under every quiet moment after (-45.5); cuts dead at hum-cut')

    # ------------------------------------------------ the signature knock (the series' sound logo): three knock files,
    # the same ones every time (SCRIPT.md 6: 'the same knock file'); the hook's first two without the sub, ducked
    # (the knock is saturated, so it is ~7 dB louder than its peak suggests: the hook's two sit 17 dB under the narrator's peak)
    K = [door_knock(f'signature-knock-{i}', sub=False) for i in range(3)]
    KS = [door_knock(f'signature-knock-{i}', sub=True) for i in range(3)]
    full = -4.5  # signature knocks peak about -3 dBFS after the master gain (SCRIPT.md 6, mix targets)
    ev('knock-1', 'fx', K[0], peak=narr_peak_b01 - 17, duck=6, room=('room', -17), note='signature knock 1, no sub, sidechain-ducked ~10 dB under the narrator')
    ev('knock-2', 'fx', K[1], peak=narr_peak_b01 - 17, duck=6, room=('room', -17), note='signature knock 2, no sub, sidechain-ducked ~10 dB under the narrator')
    ev('knock-3', 'fx', KS[2], peak=full, room=('room', -11), duck=6, duck_after=0.04,
       note='the late third knock, full level with the sub, on the cut; its tail ducks under B02')
    for eid, k in (('knock-4', 0), ('knock-5', 1), ('knock-6', 2), ('knock-7', 0), ('knock-8', 1)):
        ev(eid, 'fx', KS[k], peak=full, room=('room', -11), duck=5, duck_after=0.04,
           note=f'signature knock {k + 1} (same file as the hook), full with the sub' + ("; 'Coming!' lands on its tail" if eid == 'knock-6' else ''))
    creak = knob_creak_front()  # ONE file for the hook and B11
    ev('knob-turn', 'fx', creak, peak=-24, room=('room', -16), end=start('B02'), note='front-door knob creak (the same file as B11)')
    ev('closet-knock', 'fx', closet_knock(), peak=-2.0, note='THE closet knock: dry (no reverb), close, slat rattle, sub drop ringing ~1 s')

    # ------------------------------------------------ B02: DOOR-MOM's hum through the wood
    t = EV['knock-3'] + 0.17
    mx.place('fx', t, door_hum(), 'DOOR-MOM hum', rms=-33.5, room=('hall', -7), end=stop('B02'), fade_out=0.08,
             anchor='event knock-3 + 0.17 -> beat B02 end', note='wordless original 4-note hum (E4 C4 D4 A3), muffled through wood')
    # ------------------------------------------------ B03-B05: the rules
    ev('flashlight-on', 'fx', flashlight_click(), peak=-15, room=('room', -18))
    t = word('B03', 'Then') - 0.25
    mx.place('fx', t, tape_crinkle(), 'tape crinkle', peak=-29, anchor="word B03 'Then' - 0.25 (the pause after 'rules.')", note='soft tape crinkle')
    mx.place('fx', start('B04'), paper_rustle(), 'paper rustle', peak=-26, room=('room', -20), anchor='beat B04 start',
             note="Milo's thumb along the note")
    t3 = word('B04', 'three')
    span = word('B04', 'never') - 0.08 - t3  # the signature rhythm (gaps of knocks 4-5-6), squeezed into 'three times'
    g1, g2 = EV['knock-5'] - EV['knock-4'], EV['knock-6'] - EV['knock-5']
    for i, dt in enumerate((0.0, span * g1 / (g1 + g2), span)):
        far = minphase(K[i], lp(700, 2))
        mx.place('fx', t3 + dt, far, f'faint knock {i + 1} (buried)', peak=-26, room=('room', -1), duck=0,
                 anchor=f"word B04 'three' + {dt:.2f}", note="three faint knocks buried in the drone on 'three times'")
    mx.place('music', word('B04', 'never'), piano(58.27, 3.2, 'piano-never'), 'low piano note (Bb1)', peak=-11.5, duck=8,
             room=('room', -12), anchor="word B04 'never'", note="a single low piano note on 'never answer'")
    rip = ev('rip', 'fx', paper_rip(), peak=-10, room=('room', -18), note="sharp paper rip on 'Ripped'")
    t_dun = EV['rip'] + 0.10
    mx.place('fx', t_dun, dun(), "low 'dun' stinger", peak=-10, duck=3, duck_after=0.05, room=('room', -14), anchor='event rip + 0.10', note="the 'dun' after the rip")
    # ------------------------------------------------ B06-B07: Brody's intro
    b06 = next((t0, x) for b, t0, x, _ in lines if b['id'] == 'B06')  # where 'menus.' (the line's last word) ends
    a06 = np.abs(b06[1])
    menus_end = b06[0] + np.nonzero(a06 >= a06.max() * undb(-30))[0][-1] / 24000 + 0.02  # (lines are 24 kHz)
    ev('slide-whistle', 'fx', slide_whistle(glide_at=float(np.clip(menus_end - EV['slide-whistle'], 0.0, 0.42))), peak=-16, duck=30,
       duck_after=0.03, duck_env=mx.fast_duck,
       note="cartoon slide-whistle down on 'menus' (~0.6 s): a 30 ms 'bip' on the 'm', the top note ducked 30 dB under the word "
            "(unducked it covered the word's formants by up to 17 dB), the slide down right after the word")
    ev('tap-1', 'fx', phone_tap('tap-1'), peak=-11.5, room=('room', -24), note='fingertip tap on the phone glass, in sync with the thumb')
    ev('tap-2', 'fx', phone_tap('tap-2'), peak=-14, room=('room', -24), note='fingertip tap on the phone glass, in sync with the thumb')
    ev('cha-ching', 'fx', lay((0, norm(app_ding()), 0.6), (0.11, norm(cha_ching()), 1.0)), peak=-15, room=('room', -20),
       end=stop('B07'), fade_out=0.12, note="an original app ding, then the cash-register cha-ching on 'forty nuggets' (gone by 3 AM)")
    # ------------------------------------------------ B08: 3 AM
    ev('clock-tick', 'fx', clock_tick(), peak=-13, room=('room', -18), note='one clock tick (the music stops dead on it)')
    # ------------------------------------------------ B09-B11: Coming! / Rule two broken / he grabs the knob
    for i in range(9):
        eid = f'step-{i + 1}'
        rng = seeded(eid)
        ev(eid, 'fx', footstep(rng), peak=-13 + rng.normal(0, 0.8), pan=-0.12 + 0.03 * i, room=('room', -15),
           note='heavy running footstep (slide sandals on wood), varied per step')
    ev('rule2-stamp', 'fx', stamp_slam(), peak=-7, note='stamp slam (RULE 2: BROKEN)')
    ev('buzzer', 'fx', buzzer(), peak=-16, note="wrong-answer buzzer on 'Broken'")
    ev('grab-knob', 'fx', creak, peak=-19, room=('room', -16), end=EV['whoosh'], duck=6, duck_after=0.03,
       note='the SAME knob-creak file as the hook (cut by the tackle cut); ducked 6 dB under "He grabs the knob", full in the gaps')
    ev('deadbolt', 'fx', deadbolt_rattle(), peak=-13, room=('room', -15), end=EV['whoosh'], note='deadbolt rattle as he yanks')
    # ------------------------------------------------ B12: the tackle
    ev('whoosh', 'fx', whoosh(), peak=-11, note='whoosh on the hard cut')
    ev('thud', 'fx', body_thud(), peak=-6, duck=4, duck_after=0.05, room=('room', -12), note='heavy body thud')
    ev('sandal-1', 'fx', sandal_bounce('sandal-1'), peak=-10, pan=-0.2, room=('room', -16), note='rubbery sandal bounce')
    ev('sandal-2', 'fx', sandal_bounce('sandal-2'), peak=-11, pan=0.2, room=('room', -16), note='rubbery sandal bounce (the other sandal)')
    # ------------------------------------------------ B13-B16: the mail slot
    for k in (1, 2):
        ev(f'flap-up-{k}', 'fx', flap_squeak(f'flap-up-{k}'), peak=-19, room=('room', -14), duck=6, duck_after=0.04,
           note='mail-slot squeak as the flap lifts; the latch tick and the start of the squeal full, the rest ducked under the door voice')
        ev(f'flap-down-{k}', 'fx', flap_clack(f'flap-down-{k}'), peak=-11, room=('room', -13), note='metal CLACK as the flap drops, with ring')
    b15 = min(t0 for b, t0, _, _ in lines if b['id'] == 'B15')  # B15: 'No SFX'; Brody's 'Bro' starts on the line start
    ev('bwomp', 'fx', bwomp(max(0.08, b15 - EV['bwomp'] + 0.01)), peak=-15, duck=18, duck_env=mx.fast_duck,
       note="tiny comedic 'bwop' after 'outside', on Milo's look; short, so it is over by B15's line start (B15: 'No SFX')")
    # ------------------------------------------------ B17-B18: Wait. / the shadows
    scratch_src = lay(*[(0, norm(tuba(f, 0.8, seeded('scratch-src'))), 1.0) for f in (87.31, 174.6)],
                      *[(0, norm(pizz(f, seeded('scratch-src'), 0.8)), 0.4) for f in (220.0, 261.63, 349.23)])
    ev('record-scratch', 'fx', record_scratch(scratch_src), peak=-11, note="quick record scratch on 'Wait' (made from our own beat)")
    ev('floor-creak', 'fx', minphase(floor_creak(), lp(1200, 2)), peak=-25, room=('hall', -6), note='faint floorboard creak outside the door')
    # ------------------------------------------------ B21-B22
    ev('light-off', 'fx', light_switch(), peak=-14, room=('hall', -12), note='light-switch click in the hallway as the light under the door goes out')
    ev('womp', 'fx', womp(), peak=-18, note="tiny low comedic 'womp'")
    # ------------------------------------------------ B23-B24: the paper
    ev('paper-starts', 'fx', paper_scrape(EV['paper-stops'] - EV['paper-starts']), peak=-21, duck=4, room=('room', -18),
       note='slow paper scrape over wood, from paper-starts to paper-stops (abrupt stop)')
    ev('paper-flutter', 'fx', paper_flutter(), peak=-11, room=('room', -18), note='the strip flutters and settles (over "The other", above the voice band)')
    # ------------------------------------------------ B27-B30: inside
    ev('glint-2', 'fx', brass_tick(), peak=-19, note="tiny brass 'tick' as the glint appears")
    ev('knob-creak-2', 'fx', knob_creak_closet(), peak=-18, room=('room', -20), end=EV['freeze'], fade_out=HARD_CUT_FADE,
       note='slow closet-knob creak, cut by the freeze')
    # the freeze stinger stays under the closet knock (the loudest effect of the episode, by peak and by loudness)
    ev('freeze', 'fx', deep_boom(), name='freeze (deep boom)', peak=-8.0, duck=8, duck_after=0.25, note='freeze stinger: deep boom')
    ev('freeze', 'fx', string_screech(), name='freeze (string screech)', peak=-11.5, room=('big', -8), note='freeze stinger: sharp string screech')

    # ------------------------------------------------ heartbeat (fx): slow then louder (B17-B18), pounding (B28), one slow beat per second on the freeze
    def heartbeats(t0, t1, bpm0, bpm1, level0, level1, seed, name, anchor, note, cut=True):
        """Beats from t0 while t < t1; cut=True hard-cuts every beat at t1. Returns the time the next beat would fall."""
        rng = seeded(seed)
        t = t0
        while t < t1 - 0.05:
            p = (t - t0) / max(1e-6, t1 - t0)
            per = 60 / (bpm0 + (bpm1 - bpm0) * p)
            x = heartbeat(rng, 0.36 * per * rng.uniform(0.95, 1.05))
            mx.place('fx', t, x, name, peak=level0 + (level1 - level0) * p + rng.normal(0, 0.5), duck=3, end=t1 if cut else None,
                     fade_out=HARD_CUT_FADE, anchor=anchor, note=note)
            t += per
        return t
    t_hb = EV['record-scratch'] + 0.35
    # B17 -> B18 is ONE heartbeat that steps up: the louder run starts on the next beat in phase, so the rhythm never
    # stumbles across the S13 -> S14a cut (final QA: a lub 0.25 s after a dub there)
    t_b18 = heartbeats(t_hb, start('B18'), 70, 74, -23, -21, 'hb-1', 'heartbeat (slow)', 'event record-scratch + 0.35 -> beat B18 start',
                       "B17: after the scratch a low heartbeat starts", cut=False)
    heartbeats(t_b18, EV['knock-7'], 76, 86, -18, -16, 'hb-2', 'heartbeat (louder)', 'the next B17 beat after beat B18 start -> event knock-7 (cut)',
               'B18: heartbeat louder; cut completely at knock-7')
    heartbeats(start('B28'), EV['freeze'], 128, 136, -14, -12, 'hb-3', 'heartbeat (pounding)', 'beat B28 start -> event freeze (cut)',
               "B28: Milo's heartbeat pounding")
    heartbeats(EV['freeze'] + 0.9, total, 60, 60, -15, -16, 'hb-4', 'heartbeat (one per second)', 'event freeze + 0.9 -> end',
               'B29-B30: one slow heartbeat per second under the CTA')

    # ------------------------------------------------ music
    d = drone(stop('B05') + XFADE, 'drone-1')
    sw = np.interp(t_(len(d)), [0, start('B02'), start('B02') + 0.6, stop('B02'), start('B03')], [1, 1, 1.4, 1.4, 1.1])
    mx.place('music', 0.0, fades(d * sw[:, None], a=1.2, r=XFADE), 'dark drone', rms=-30.5, duck=10, anchor='0.0 -> beat B05 end (crossfade)',
             note='low dark-ambient drone, fades in from 0.0; swells slightly in B02; crossfades into the goofy beat')
    t = start('B03')
    while t < t_dun - 0.05:  # the slow soft pulse: from B03 until the 'dun' (where it drops out)
        mx.place('music', t, soft_pulse(), 'soft pulse', peak=-23, duck=8, end=t_dun, anchor='beat B03 start -> the dun', note='slow soft pulse')
        t += 0.75
    mx.place('music', start('B06'), fades(goofy_beat(stop('B07') - start('B06'), 'goofy'), a=XFADE), 'goofy bouncy beat', rms=-27, duck=9,
             end=stop('B07'), anchor='beat B06 start (crossfade) -> beat B07 end (stops dead)', note="Brody's intro only (original)")
    t0, t1 = EV['coming'], EV['whoosh']
    dur = t1 - t0
    g18 = start('B10') - t0
    st = strings([(110.0, 0.8), (220.0, 1.0), (233.08, 0.9), (329.63, 0.8), (349.23, 0.75)], dur + XFADE, 'panic-strings', trem_hz=15,
                 gliss=lambda tt: 2 ** (5 * smoothstep((tt - g18) / (dur - g18)) / 12),
                 dyn=lambda tt: np.maximum(np.exp(-tt / 0.12), 0.38 + 0.62 * smoothstep((tt - g18) / (dur - g18))))
    mx.place('music', t0, fades(st, r=XFADE), 'panic strings', peak=-14, duck=10, anchor='event coming -> event whoosh (crossfade)',
             note='a fast panic string stab under "Coming!", rising through B10-B11, crossfading out under the bass drop')
    mx.place('music', start('B11'), fades(riser(t1 - start('B11'), 'riser', hold=XFADE), r=XFADE), 'riser', peak=-21, duck=8,
             anchor='beat B11 start -> event whoosh (crossfade)', note='the riser builds into the cut')
    mx.place('music', EV['whoosh'], bass_drop(), 'slow-motion bass drop', peak=-10, duck=10, anchor='event whoosh',
             note='bass drop on the cut; its tail ducked under "I tackle him..."')
    mx.place('music', EV['whoosh'] + 0.6, fades(drone(start('B13') - EV['whoosh'] - 0.6 + XFADE, 'drone-2'), a=1.0, r=XFADE), 'drone (returns low)',
             rms=-34.5, duck=10, anchor='event whoosh + 0.6 -> beat B13 start', note='then the drone returns low')
    mx.place('music', start('B13'), fades(sine_tones(stop('B13') - start('B13') + XFADE, [(5140, 1.0), (5153, 0.8), (7710, 0.15)], 'whine'), a=XFADE, r=XFADE),
             'faint high whine', rms=-47, anchor='beat B13', note='B13: everything drops to a faint high whine under the voice')
    d = drone(EV['record-scratch'] - start('B14'), 'drone-3')
    sub = sine_tones(len(d) / SR, [(41.2, 1.0), (82.4, 0.3), (123.6, 0.12)], 'sub-swell') * np.clip((t_(len(d)) - (start('B16') - start('B14'))) / (stop('B16') - start('B16')), 0, 1) ** 2
    mx.place('music', start('B14'), fades(d, a=XFADE), 'drone (low)', rms=-34.5, duck=10, end=EV['record-scratch'],
             anchor='beat B14 start -> event record-scratch', note='B14-B16 drone low; stops for the scratch')
    mx.place('music', start('B14'), sub, 'sub-bass swell', peak=-15, duck=4, end=EV['record-scratch'],
             anchor='beat B16 -> event record-scratch', note='B16: sub-bass swell')
    mx.place('music', start('B18'), fades(drone(EV['knock-7'] - start('B18'), 'drone-4', root=55, dark=1.6, sub_octave=0.5), a=0.8),
             'deep drone', rms=-29.5, duck=10, end=EV['knock-7'], anchor='beat B18 start -> event knock-7 (cut)', note='B18: deep drone')
    dur = silence0 - start('B23')
    tt = t_(n_(dur))
    rise = sine_tones(dur, [(1250 * (2100 / 1250) ** (tt / dur), 1.0), (1250 * (2100 / 1250) ** (tt / dur) + 2.5, 0.7)], 'thin-rise')
    mx.place('music', start('B23'), fades(rise * undb(-14 * (1 - tt / dur)), a=0.5), 'thin high rising tone', rms=-33.0, duck=8,
             end=silence0, anchor='beat B23 start -> event hum-cut (hard stop)', note='a thin, high, rising tone; hard-stops with the fridge hum')
    dur, L = stop('B27') - start('B27'), EV['freeze'] - start('B27')
    mx.place('music', start('B27'), sine_tones(L, [(2637, 1.0), (2650, 0.7)], 'high-tone') * np.minimum(1, t_(n_(L)) / dur) ** 2,
             'faint high tone', rms=-43.5, end=EV['freeze'], anchor='beat B27 start -> event freeze', note='B27: a faint high tone fades up')
    dur = EV['freeze'] - start('B28')
    vt = strings([(659.25, 1.0), (698.46, 0.9), (932.33, 0.7)], dur, 'violin-tremolo', trem_hz=16,
                 gliss=lambda x: 2 ** (4 * x / dur / 12), dyn=lambda x: undb(-14 * (1 - x / dur)))
    mx.place('music', start('B28'), vt, 'violin tremolo riser', peak=-13, duck=12, end=EV['freeze'],
             anchor='beat B28 start -> event freeze (hard stop)', note='high violin tremolo rising under "Of course..."')
    mx.place('music', start('B30'), fades(drone(total - start('B30'), 'drone-5', dark=1.3), a=0.5, r=HARD_CUT_FADE), 'low drone (CTA)', rms=-33.5, duck=8,
             anchor='beat B30 start -> end (cut clean)', note='low drone under the CTA, cut clean at the end')

    duck_music_to_target(mx, lines)

    # ------------------------------------------------ the dead silence, the hard cut at the end
    mx.mute(silence0, silence1, ('fx', 'music'))
    for b in STEMS:
        mx.bus[b][-n_(HARD_CUT_FADE):] *= np.linspace(1, 0, n_(HARD_CUT_FADE))[:, None]  # hard cut to silence at the very end (no click)

    # ------------------------------------------------ every sound event of the timeline has its cue
    placed = {c['event'] for c in mx.cues if c['event']}
    missing = [e['id'] for e in events if e['id'] not in placed and e['id'] not in NO_SOUND_EVENTS | VOICE_EVENTS | {'paper-stops', 'hum-cut'}]
    if missing:
        raise SystemExit(f'sound design: no cue for the timeline events {missing}')
    mix = sum(mx.bus[b] for b in STEMS)
    audibility(mx, mono(mix))
    master_mix, stats = master(mix)
    return master_mix, mx.bus, mx.cues, stats


def write(ep, master_mix, stems, cues, stats, extra_wavs=()):
    ep = Path(ep)
    (ep / 'final' / 'stems').mkdir(parents=True, exist_ok=True)
    for b in STEMS:
        if np.abs(stems[b]).max() >= 1.0:
            raise SystemExit(f'stem {b} clips ({peak_db(stems[b]):.1f} dBFS): lower its cues')
        sf.write(ep / 'final' / 'stems' / f'{b}.wav', stems[b].astype(np.float32), SR, subtype='PCM_24')
    for p in (ep / 'final' / 'mix.wav', *extra_wavs):
        sf.write(p, master_mix.astype(np.float32), SR, subtype='PCM_24')
    doc = {'sample_rate': SR, 'stems': {b: f'final/stems/{b}.wav' for b in STEMS}, 'mix': 'final/mix.wav',
           'master': {**stats, 'how': 'mix = true-peak limiter(10^(gain_db/20) * (voice + fx + music)), ceiling in dBTP'},
           'cues': sorted(cues, key=lambda c: (c['t'], c['stem']))}
    (ep / 'edit' / 'sound_cues.json').write_text(json.dumps(doc, indent=1))
