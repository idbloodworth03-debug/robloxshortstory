"""DSP primitives for the audio side (ported from tools/animatic/sound_design.py and make_animatic.py).

    from audio import dsp
    y = dsp.minphase(x, dsp.chain(dsp.hp(75), dsp.lp(8000)))     # filters are magnitude responses, applied causally
    m = dsp.loudness(stereo_array)                                 # {'I': LUFS (0.001 LU), 'TP': dBTP, 'LRA': LU} via ffmpeg
    y, gr = dsp.true_peak_limit(x, -1.5, oversample=4, look=0.0015, release=0.08)

Everything runs at SR = 48 kHz unless a function takes `sr` (the 24 kHz TTS side uses ffmpeg_filter with its own sr).
Physical models: modal() struck objects, click()/crackle() contact noise, friction() stick-slip creaks and squeaks,
shaped_noise() time-varying filtered noise, sub_thump(), additive() band-limited tones, make_ir() synthetic rooms.
All randomness is seeded (seeded(name)), so every build is identical.
"""
import hashlib
import math
import re
import subprocess

import numpy as np
import soundfile as sf

SR = 48000


# ----------------------------------------------------------------------------- basics
def n_(d):
    return max(0, int(round(d * SR)))


def t_(n):
    return np.arange(n) / SR


def undb(d):
    return 10.0 ** (np.asarray(d, float) / 20.0)


def peak_db(x):
    return float(20 * np.log10(np.abs(x).max() + 1e-12)) if len(x) else -240.0


def rms_db(x):
    return float(10 * np.log10(np.mean(np.square(x)) + 1e-24)) if len(x) else -240.0


def seeded(name):
    return np.random.default_rng(int.from_bytes(hashlib.sha1(str(name).encode()).digest()[:8], 'little'))


def nfft(n):
    return 1 << max(10, int(np.ceil(np.log2(max(n, 2)))))


def mono(x):
    return x if x.ndim == 1 else x.mean(1)


def norm(x):
    return x / (np.abs(x).max() + 1e-12)


def unit_rms(x):
    return x / (np.sqrt(np.mean(np.square(x))) + 1e-20)


def fft_conv(a, b):
    """Linear convolution (a or b may be stereo (n, 2))."""
    N = nfft(len(a) + len(b))
    A, B = np.fft.rfft(a, N, axis=0), np.fft.rfft(b, N, axis=0)
    if A.ndim != B.ndim:
        A, B = (A[:, None], B) if A.ndim == 1 else (A, B[:, None])
    return np.fft.irfft(A * B, N, axis=0)[: len(a) + len(b) - 1]


# ----------------------------------------------------------------------------- magnitude responses, combined with chain()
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
    """Causal minimum-phase filter with the magnitude response mag(f): no pre-ringing on transients."""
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


# ----------------------------------------------------------------------------- envelopes and assembly
def env_ad(n, attack, decay):
    t = t_(n)
    return np.where(t < attack, t / max(attack, 1e-6), np.exp(-(t - attack) / decay))


def smoothstep(p):
    p = np.clip(p, 0, 1)
    return p * p * (3 - 2 * p)


def raised(t, dur):
    """A raised-cosine ramp 0 -> 1 over `dur` seconds (no corner, so no click)."""
    return 0.5 - 0.5 * np.cos(np.pi * np.clip(t / max(dur, 1e-9), 0, 1))


def fades(x, a=0.0, r=0.0):
    """Linear fade-in over `a` s and fade-out over `r` s (mono or stereo)."""
    y = np.array(x, float)
    for k, out in ((n_(a), False), (n_(r), True)):
        k = min(k, len(y))
        if k:
            w = np.linspace(1, 0, k) if out else np.linspace(0, 1, k)
            w = w[:, None] if y.ndim == 2 else w
            if out:
                y[-k:] *= w
            else:
                y[:k] *= w
    return y


def fit(x, dur, fade=0.02):
    """x cut or zero-padded to exactly `dur` seconds, its end faded over `fade`."""
    n = n_(dur)
    x = np.asarray(x, float)
    x = np.concatenate([x, np.zeros((max(0, n - len(x)),) + x.shape[1:])])[:n]
    return fades(x, r=fade)


def smooth_rand(n, rate, rng):
    """A smooth random curve in [-1, 1] with about `rate` independent values per second."""
    k = int(n / SR * rate) + 3
    p = rng.uniform(-1, 1, k)
    x = np.arange(n) * rate / SR
    i = x.astype(int)
    w = 0.5 - 0.5 * np.cos(np.pi * (x - i))
    return p[i] * (1 - w) + p[i + 1] * w


def lay(*parts):
    """Sum (time, signal, gain) parts into one buffer (mono or stereo); time 0 is the cue's sync point."""
    parts = [p for p in parts if p is not None]
    n = max(n_(t) + len(x) for t, x, _ in parts)
    st = any(np.asarray(x).ndim == 2 for _, x, _ in parts)
    out = np.zeros((n, 2) if st else n)
    for t, x, g in parts:
        x = np.asarray(x, float)
        if st and x.ndim == 1:
            x = np.stack([x, x], 1)
        i = n_(t)
        out[i:i + len(x)] += g * x
    return out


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


def pan_gains(p):
    """Equal-power pan that keeps the loudness on the stereo bus: L = R = 1 at the centre, gL^2 + gR^2 = 2."""
    th = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return np.sqrt(2) * np.array([np.cos(th), np.sin(th)])


def stereo(x, pan=0.0):
    x = np.asarray(x, float)
    if x.ndim == 2:
        return x
    g = pan_gains(pan)
    return np.stack([x * g[0], x * g[1]], 1)


def pan_bal(x, p):
    """Stereo placement that never boosts: the far side is turned down (constant-power ratio), the near side stays."""
    th = (np.clip(p, -1, 1) + 1) * np.pi / 4
    g = np.array([np.cos(th), np.sin(th)])
    g = g / g.max()
    x = np.asarray(x, float)
    return x[:, None] * g[None, :] if x.ndim == 1 else x * g[None, :]


# ----------------------------------------------------------------------------- physical models
def contact(f, tau):
    """Spectrum of a contact force of duration tau (a harder/shorter contact is brighter)."""
    if not tau:
        return np.ones_like(f)
    return 1 / np.sqrt(1 + (2 * f * tau) ** 4)


def modal(modes, dur, tau=None, rng=None, jitter=(0.0, 0.0, 0.0)):
    """A struck object: decaying sine modes [(Hz, decay s, amp)], excited by a contact of duration tau."""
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
        k = min(n, n_(di * 9))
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
    """Band-limited crackle (paper, rain, tape): Poisson micro-impulses at `rate` per second with log-normal amplitudes."""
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
    """Stick-slip friction (creaks, squeaks): an irregular pulse train (rate per sample) exciting resonant modes, plus an
    optional squeal (freq array, level): a pitch-modulated tone. first_slip: the amplitude of a slip at t = 0."""
    n = n_(dur)
    r = rate * (1 + jitter * smooth_rand(n, 45, rng))
    ph = np.cumsum(r) / SR
    idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0] + 1
    train = np.zeros(n)
    amp = np.broadcast_to(np.asarray(amp, float), (n,))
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


def saturate(x, drive):
    """Soft clip (tanh) of a peak-normalised sound: a lower crest factor, so it carries on a phone speaker."""
    x = norm(x)
    return np.tanh(drive * x) / np.tanh(drive)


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


IRS = {  # the spaces (mix: `room: [space, wet dB]` on a cue)
    'room': dict(rt60=(0.55, 0.42, 0.25), dur=1.0, predelay=0.003,
                 early=[(0.0031, 0.32), (0.0057, 0.27), (0.0089, 0.22), (0.0124, 0.18), (0.0178, 0.14), (0.026, 0.1)]),
    'hall': dict(rt60=(0.95, 0.75, 0.4), dur=1.5, predelay=0.008, early=[(0.006, 0.25), (0.011, 0.2), (0.019, 0.15), (0.031, 0.1)]),
    'big': dict(rt60=(2.8, 2.3, 1.4), dur=3.6, predelay=0.02, early=[(0.021, 0.2), (0.034, 0.16), (0.052, 0.12)]),
}
_IR = {}


def ir(kind):
    if kind not in _IR:
        _IR[kind] = make_ir(seeded('ir-' + kind), **IRS[kind])
    return _IR[kind]


# ----------------------------------------------------------------------------- dynamics
def compress(x, thr_db, ratio=3.0, knee=6.0, attack=0.004, release=0.08):
    """Feed-forward compressor on a 5 ms RMS envelope (1 kHz control rate, soft knee)."""
    m = mono(x)
    n = len(m)
    hop, win = SR // 1000, SR // 200
    c = np.concatenate([[0], np.cumsum(m ** 2)])
    idx = np.arange(0, n, hop)
    lo, hi = np.clip(idx - win // 2, 0, n), np.clip(idx + win // 2, 0, n)
    over = 10 * np.log10((c[hi] - c[lo]) / np.maximum(hi - lo, 1) + 1e-12) - thr_db
    gr = np.where(over <= -knee / 2, 0.0, np.where(over >= knee / 2, (1 / ratio - 1) * over,
                                                    (1 / ratio - 1) * (over + knee / 2) ** 2 / (2 * knee)))
    ka, kr = 1 - np.exp(-1 / (attack * 1000)), 1 - np.exp(-1 / (release * 1000))
    g, out = 0.0, np.empty(len(gr))
    for i, v in enumerate(gr):
        g += (v - g) * (ka if v < g else kr)
        out[i] = g
    gain = undb(np.interp(np.arange(n), idx, out))
    return x * (gain if np.ndim(x) == 1 else gain[:, None])


def active_rms_db(x, floor_db=25.0):
    """RMS of the speech in a line: 20 ms frames within floor_db of the loudest frame."""
    m = mono(x)
    k = SR // 50
    fr = m[: max(k, len(m) // k * k)].reshape(-1, k) if len(m) >= k else m[None, :]
    p = np.mean(fr ** 2, 1)
    keep = p > p.max() * undb(-floor_db) ** 2
    return float(10 * np.log10(p[keep].mean() + 1e-20))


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


def true_peak_limit(x, ceiling_db, look=0.0015, release=0.08, block=32, oversample=4):
    """Lookahead true-peak limiter: the gain is at most what every (oversampled) peak needs, reached before the peak,
    recovering with `release`. Returns (y, largest gain reduction in dB (<= 0))."""
    if x.ndim == 1:
        y, gr = true_peak_limit(x[:, None], ceiling_db, look, release, block, oversample)
        return y[:, 0], gr
    n = len(x)
    if n == 0:
        return x, 0.0
    req = np.minimum(1.0, float(undb(ceiling_db)) / np.maximum(oversampled_peak(x, oversample), 1e-9))
    L = max(1, n_(look))
    pad = (-n) % L + L
    a = np.concatenate([req, np.ones(pad)]).reshape(-1, L)
    pre = np.minimum.accumulate(a, 1).ravel()
    suf = np.minimum.accumulate(a[:, ::-1], 1)[:, ::-1].ravel()
    m = np.minimum(suf[:n], pre[L - 1:L - 1 + n])  # min of req over [i, i + L)
    C = np.concatenate([[0.0], np.cumsum(np.concatenate([np.ones(L), m]))])
    s = (C[L + 1:] - C[1:-L]) / L
    nb = -(-n // block)
    bl = np.concatenate([s, np.ones(nb * block - n)]).reshape(nb, block).min(1)
    r = np.exp(-block / (release * SR))
    g, cur = np.empty(nb), 1.0
    for i, v in enumerate(bl):
        cur = v if v < cur else v - (v - cur) * r
        g[i] = cur
    gain = np.minimum(np.repeat(g, block)[:n], s)
    return x * gain[:, None], float(20 * np.log10(gain.min()))


# ----------------------------------------------------------------------------- measurement and files
def loudness(x, sr=SR):
    """BS.1770 integrated loudness (LUFS, 0.001 LU resolution from ffmpeg's per-frame metadata), loudness range (LU) and
    true peak (dBTP) of a mono or stereo float buffer, by ffmpeg ebur128=peak=true (a mono buffer plays as L = R)."""
    x = np.asarray(x, float)
    st = np.stack([x, x], 1) if x.ndim == 1 else x
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-',
                        '-af', 'ebur128=metadata=1:peak=true,ametadata=print:key=lavfi.r128.I', '-f', 'null', '-'],
                       input=st.astype(np.float32).tobytes(), capture_output=True, check=True)
    err = p.stderr.decode()
    I = re.findall(r'lavfi\.r128\.I=(-?[\d.]+|-inf)', err)
    s = err[err.rfind('Summary:'):]
    get = lambda k: float(re.search(k + r':\s+(-?[\d.]+|-inf)', s).group(1))
    tp = float(20 * np.log10(oversampled_peak(st, 4).max() + 1e-12)) if len(st) < 20 * 60 * sr else get('Peak')
    return {'I': float(I[-1]) if I else get('I'), 'LRA': get('LRA'), 'TP': tp}


def ffmpeg_filter(x, sr, af):
    """Run a mono float buffer through an ffmpeg audio filter chain (same rate in and out)."""
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-',
                        '-af', af, '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-'],
                       input=np.asarray(x, np.float32).tobytes(), capture_output=True)
    if p.returncode:
        raise RuntimeError(f'ffmpeg filter "{af}" failed: {p.stderr.decode().strip()[-300:]}')
    return np.frombuffer(p.stdout, dtype=np.float32).astype(float)


def write_wav(path, x, sr=SR, bits=24):
    path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(path), np.asarray(x, np.float64), sr, subtype=f'PCM_{bits}' if bits in (16, 24) else 'FLOAT')


def read_wav(path):
    x, sr = sf.read(str(path), dtype='float64')
    return x, sr


def code_hash(*files):
    """Hash of source files (part of every cache key, so a code change re-renders)."""
    h = hashlib.sha256()
    for f in files:
        h.update(open(f, 'rb').read())
    return h.hexdigest()[:12]


def key_hash(*parts):
    import json
    h = hashlib.sha256()
    for p in parts:
        h.update((p if isinstance(p, str) else json.dumps(p, sort_keys=True, default=str)).encode())
        h.update(b'\0')
    return h.hexdigest()[:20]


def db_str(v):
    return f'{v:+.1f}' if math.isfinite(v) else '-inf'
