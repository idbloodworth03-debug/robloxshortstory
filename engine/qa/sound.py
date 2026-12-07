"""Measurement helpers for QA: decoding, loudness (ffmpeg ebur128 + loudnorm), onsets, extended SII, A/V lag, MP4
probing. Ported from tools/animatic/check_sound.py (band_db, onset_near, sii, ebur128_file, momentary_series) and
series/dont-open-the-door/ep04/src/export.py (probe, top_atoms, xcorr_lag, aac_rates). numpy + ffmpeg only.
"""
import json
import re
import subprocess

import numpy as np
import soundfile as sf

SII_FC = np.array([160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000])
SII_W = np.array([.0083, .0095, .0150, .0289, .0440, .0578, .0653, .0711, .0818, .0844, .0882, .0898, .0868, .0844, .0771,
                  .0527, .0364, .0185])  # ANSI S3.5-1997 one-third-octave band importance (average speech); sums to 1


def read_wav(path):
    x, sr = sf.read(str(path), dtype='float64', always_2d=True)
    return x, sr


def decode_audio(path, sr, ch=2):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a:0', '-f', 'f32le', '-ac', str(ch), '-ar', str(sr), '-'],
                       capture_output=True)
    if p.returncode or not p.stdout:
        return None
    return np.frombuffer(p.stdout, np.float32).reshape(-1, ch).astype(np.float64)


def db(x):
    return float(10 * np.log10(np.mean(np.square(x)) + 1e-20)) if len(x) else -200.0


def peak_db(x):
    return float(20 * np.log10(np.abs(x).max() + 1e-20)) if len(x) else -200.0


def ebur128_file(path, target=-14.0):
    """Integrated loudness, LRA and true peak (ffmpeg ebur128=peak=true) plus loudnorm's JSON measurement."""
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    s = p.stderr[p.stderr.rfind('Summary:'):]
    get = lambda k: float(re.search(k + r':\s+(-?[\d.]+|-inf)', s).group(1).replace('-inf', '-200'))  # noqa: E731
    q = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', str(path), '-af',
                        f'loudnorm=I={target}:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    ln = json.loads(q.stderr[q.stderr.rfind('{'):q.stderr.rfind('}') + 1])
    return {'I': get('I'), 'LRA': get('LRA'), 'TP': get('Peak'),
            'loudnorm': {k: float(ln[k]) for k in ('input_i', 'input_tp', 'input_lra', 'input_thresh')}}


def momentary_series(x, sr):
    """Momentary loudness (ffmpeg ebur128, 400 ms windows) every 100 ms of a stereo buffer: (window end times, LUFS)."""
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-af',
                        'ebur128=framelog=info', '-f', 'null', '-'], input=np.asarray(x, np.float32).tobytes(), capture_output=True)
    rows = re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf)', p.stderr.decode())
    return np.array([float(a) for a, _ in rows]), np.array([float(b) if b != '-inf' else -120.0 for _, b in rows])


def band_db(x, sr, t0, t1, bands, nf=256, hop=48):
    """Frame centres (s) and per-band power (dBFS) of mono x: Hann frames of nf samples every hop samples."""
    i0, i1 = int(t0 * sr) - nf // 2, int(t1 * sr) + nf
    seg = np.pad(x[max(0, i0):max(0, min(len(x), i1))], (max(0, -i0), max(0, i1 - len(x))))
    k = (len(seg) - nf) // hop + 1
    idx = np.arange(nf)[None, :] + hop * np.arange(k)[:, None]
    win = np.hanning(nf)
    S = np.abs(np.fft.rfft(seg[idx] * win, axis=1)) ** 2 / (np.sum(win ** 2) * nf / 2)
    f = np.fft.rfftfreq(nf, 1 / sr)
    E = np.stack([10 * np.log10(S[:, (f >= lo) & (f < hi)].sum(1) + 1e-14) for lo, hi in bands])
    return (i0 + hop * np.arange(k) + nf / 2) / sr, E


def onset_near(x, sr, t, Q, floor_db=-80.0):
    """The detected onset nearest t (s) in mono x: a frame where some band (cfg.qa.onsetBandsHz) rises >= onsetRiseDb
    over its mean level onsetWindowMs before; the lowest band uses lowBandFrame-sample frames. -> (time or None, rise)."""
    bands = Q.get('onsetBandsHz', [[30, 150], [150, 500], [500, 1500], [1500, 4000], [4000, 16000]])
    rise = Q.get('onsetRiseDb', 9)
    w0, w1 = Q.get('onsetWindowMs', [5, 30])
    hop = int(sr / 1000)  # 1 ms frames: the window bounds are frame counts
    times, E = band_db(x, sr, t - 0.35, t + 0.2, bands[1:], hop=hop)
    tl_, El = band_db(x, sr, t - 0.35, t + 0.2, bands[:1], nf=Q.get('lowBandFrame', 1024), hop=hop)
    k = min(len(times), len(tl_))
    times, E = times[:k], np.concatenate([El[:, :k], E[:, :k]])
    P = 10 ** (E / 10)
    c = np.concatenate([np.zeros((len(E), 1)), np.cumsum(P, 1)], 1)
    i = np.arange(len(times))
    lo, hi = np.clip(i - w1, 0, None), np.clip(i - w0, 0, None)
    base = 10 * np.log10((c[:, hi] - c[:, lo]) / np.maximum(hi - lo, 1) + 1e-14)
    O = np.where(E > floor_db, E - base, -np.inf).max(0)
    O[:w1] = np.where(times[:w1] < 0.03, O[:w1], -np.inf)
    cross = np.nonzero((O >= rise) & (np.concatenate([[-np.inf], O[:-1]]) < rise))[0]
    if not len(cross):
        return None, float(O[np.isfinite(O)].max()) if np.isfinite(O).any() else None
    j = cross[np.argmin(np.abs(times[cross] - t))]
    return float(times[j]), float(O[j])


def sii(v, bg, sr, t0, t1, gain_db, floor_db=-80.0, frame=0.032):
    """Extended SII of a line (voice v against everything else bg, mono, pre-master): the line's long-term speech band
    spectrum against the short-time level of bg (32 ms frames, 16 ms hop) plus a listening floor at master level.
    Returns (ESII in the mix, ESII of the voice alone over the floor)."""
    k, hop = int(frame * sr), int(frame * sr) // 2
    idx = np.arange(int(t0 * sr), max(int(t0 * sr) + 1, int(t1 * sr) - k), hop)
    idx = idx[idx + k <= min(len(v), len(bg))]
    if not len(idx):
        return None, None
    win = np.hanning(k)
    f = np.fft.rfftfreq(k, 1 / sr)

    def bands(x):
        X = np.abs(np.fft.rfft(x[idx[:, None] + np.arange(k)[None, :]] * win, axis=1)) ** 2 * 2 / win.sum() ** 2
        return np.stack([X[:, (f >= c * 2 ** (-1 / 6)) & (f < c * 2 ** (1 / 6))].sum(1) for c in SII_FC], 1)
    V, N = bands(v), bands(bg)
    act = V.sum(1) > V.sum(1).max() * 1e-3
    S = 10 * np.log10(V[act].mean(0) + 1e-20)
    floor = 10 ** ((floor_db - gain_db) / 10)
    A = lambda noise: float((np.clip((S[None, :] - 10 * np.log10(noise[act]) + 15) / 30, 0, 1) @ SII_W).mean())  # noqa: E731
    return A(N + floor), A(np.full_like(N, floor))


def xcorr_lag(ref, sig, s0, L, M):
    """Lag (samples, + = sig late) of sig against ref[s0:s0+L], searched over +-M, and the correlation at lag 0."""
    x = ref[s0:s0 + L]
    y = sig[max(0, s0 - M):s0 + L + M]
    pad = M - (s0 - max(0, s0 - M))
    y = np.concatenate([np.zeros(pad), y, np.zeros(max(0, L + 2 * M - pad - len(y)))])
    n = 1 << int(np.ceil(np.log2(len(y) + len(x))))
    c = np.fft.irfft(np.fft.rfft(y, n) * np.conj(np.fft.rfft(x, n)), n)[:2 * M + 1]
    yy = sig[s0:s0 + L]
    r0 = float(np.dot(x, yy) / (np.linalg.norm(x) * np.linalg.norm(yy) + 1e-12)) if len(yy) == len(x) else 0.0
    return int(np.argmax(c)) - M, r0


def probe(path):
    """ffprobe of every stream (frames counted) and the container."""
    p = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries',
                        'stream=index,codec_type,codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_read_frames,duration,'
                        'start_time,sample_rate,channels,bit_rate,color_space,color_transfer,color_primaries,color_range'
                        ':format=duration,size,bit_rate', '-of', 'json', str(path)], capture_output=True, text=True)
    j = json.loads(p.stdout or '{}')
    st = j.get('streams') or []
    return j, next((s for s in st if s['codec_type'] == 'video'), None), next((s for s in st if s['codec_type'] == 'audio'), None)


def top_atoms(path):
    """The MP4's top-level box types in file order (+faststart: moov before mdat)."""
    out = []
    with open(path, 'rb') as f:
        while True:
            h = f.read(8)
            if len(h) < 8:
                break
            size, typ = int.from_bytes(h[:4], 'big'), h[4:].decode('latin1')
            out.append(typ)
            if size == 1:
                size = int.from_bytes(f.read(8), 'big')
                f.seek(size - 16, 1)
            elif size == 0:
                break
            else:
                f.seek(size - 8, 1)
    return out


def audio_kbps(path):
    """The audio stream's bit rate in kb/s for each whole second (from the packet sizes) and over the whole stream."""
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'packet=pts_time,size,duration_time',
                        '-of', 'json', str(path)], capture_output=True, text=True)
    rows = json.loads(p.stdout or '{}').get('packets') or []
    if not rows:
        return None, []
    t = np.array([float(r.get('pts_time') or 0) for r in rows])
    b = np.array([int(r['size']) for r in rows]) * 8 / 1000
    whole = int(np.floor(t.max()))  # seconds fully covered (the last partial second is left out)
    per = np.bincount(np.clip(np.floor(t), 0, None).astype(int), weights=b)[:max(1, whole)]
    secs = sum(float(r.get('duration_time') or 0) for r in rows)
    return (b.sum() / secs if secs else None), [round(float(x), 1) for x in per]


def x264_settings(path):
    """The x264 options string the encoder wrote into the stream (SEI), as a dict, or {}."""
    with open(path, 'rb') as f:
        head = f.read(4 << 20)
    i = head.find(b'x264 - core')
    if i < 0:
        return {}
    txt = head[i:head.find(b'\x00', i)].decode('latin1', 'replace')
    opts = txt.split('options: ', 1)[-1]
    return dict(kv.split('=', 1) for kv in opts.split() if '=' in kv)
