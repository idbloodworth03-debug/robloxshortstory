"""Procedural music beds per mood (original, no melody that fights the voice), with a beat grid, cached.

    from audio import music
    x, beats = music.render('dread', 12.0, bpm=None, key=None, intensity=0.5, seed=0, cache_dir='cache')
    # x: stereo 48 kHz at unit RMS (the mix sets the level); beats: beat times in seconds from the bed's start

Moods: dread (a low dark drone, a soft pulse from intensity 0.3), goofy (oom-pah tuba, pizzicato, woodblock), sad (slow
piano chords over a soft string pad), hype (four-on-the-floor kick, claps, hats, bass, brass stabs), chill (lo-fi
electric-piano seventh chords, a soft swung kit, vinyl crackle), suspense (a pizzicato ostinato over a low drone, a high
tremolo from intensity 0.4). key: a note name ('A', 'F#', 'Bb'); each mood has its own default key and bpm.
Recorded beds: mood 'file:<name>' plays engine/audio/beds/<name>.json's audio file at its own speed and pitch (only
resampled to 48 kHz): from `start` (+ the cue's `offset`), looped loopEnd -> loopStart with a 50 ms equal-power
crossfade while the cue needs more, faded in over `fadeIn`; beats from `bpm` and `beat0`. bpm, key, intensity and seed
are ignored for them. A bed without loop points fades out at `end` and then stays silent.
Cache: cache/music/<hash>.wav + .json (the key covers every parameter and this code).
"""
import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

from audio import dsp, sfx
from audio.dsp import (SR, n_, t_, undb, seeded, minphase, lp, hp, bp, bump, chain, env_ad, smooth_rand, raised, lay, norm,
                       modal, crackle, additive, sub_thump, unit_rms)

HERE = Path(__file__).resolve().parent
CODE = dsp.code_hash(HERE / 'music.py', HERE / 'sfx.py', HERE / 'dsp.py')
NOTES = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8,
         'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
DEFAULTS = {'dread': ('A', 80), 'goofy': ('F', 132), 'sad': ('A', 66), 'hype': ('E', 128), 'chill': ('D', 84), 'suspense': ('D', 100)}
MOODS = list(DEFAULTS)


def hz(key, octave):
    """Frequency of a note name in an octave (A4 = 440)."""
    return 440.0 * 2 ** ((NOTES[key] - 9) / 12 + (octave - 4))


def semi(f, s):
    return f * 2 ** (s / 12)


def beats_of(dur, bpm):
    return list(np.round(np.arange(0, dur, 60.0 / bpm), 6))


def tile_stereo(x):
    return x if x.ndim == 2 else np.stack([x, x], 1)


def spread(x, rng, width=0.12):
    """A mono part made a little wide: a short decorrelating delay on one side."""
    d = n_(rng.uniform(0.006, 0.014))
    r = np.concatenate([np.zeros(d), x])[:len(x)]
    return np.stack([x, (1 - width) * x + width * r], 1)


# ----------------------------------------------------------------------------- instruments
def drone(dur, rng, root=55.0, dark=1.0):
    """Root, fifth, minor tenth and octave as dark saw tones under a slowly breathing low-pass, a little air; stereo."""
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        x = np.zeros(n)
        fc = (260 + 160 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.06 * t + rng.uniform(0, 6.28)))) / dark
        for ratio, lvl in ((1, 1.0), (1.5, 0.32), (2.4, 0.12), (2, 0.25)):
            f = np.full(n, root * ratio * (1 + rng.normal(0, 0.0015)))
            x += lvl * additive(f, lambda k, fk: (1 / k) / np.sqrt(1 + (fk / fc) ** 4), 1400, rng)
        air = minphase(rng.standard_normal(n), bp(250, 1100)) * (0.5 + 0.5 * smooth_rand(n, 0.3, rng))
        out[:, ch] = (norm(x) + 0.06 * norm(air)) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.21 * t + rng.uniform(0, 6.28)))
    return out


def soft_pulse(f0):
    n = n_(0.6)
    t = t_(n)
    x = sum(k ** -1.5 * np.sin(2 * np.pi * f0 * k * t) for k in range(1, 9)) * env_ad(n, 0.045, 0.28)
    return minphase(x, lp(500, 2))


def tuba(f0, dur, rng):
    n = n_(dur)
    t = t_(n)
    f = f0 * (1 - 0.03 * np.exp(-t / 0.03))
    bright = 4 + 6 * np.exp(-t / 0.06)
    a = np.minimum(1, t / 0.012) * (0.7 + 0.3 * np.exp(-t / 0.08)) * np.clip((dur - t) / 0.05, 0, 1)
    return additive(f, lambda k, fk: np.exp(-k / bright), 3000, rng) * a


def pizz(f0, rng, dur=0.5):
    n = n_(dur)
    t = t_(n)
    x = np.zeros(n)
    for k in range(1, int(6000 / f0)):
        x += abs(np.sin(np.pi * k * 0.18)) / k ** 1.1 * np.exp(-t / (0.42 / (1 + 0.5 * (k - 1)))) * np.sin(2 * np.pi * k * f0 * t + rng.uniform(0, 6.28))
    return minphase(x * np.minimum(1, t / 0.002), chain(bump(280, 1.5, 4), bump(900, 1.5, 3), lp(5000)))


def woodblock(rng, f):
    return modal([(f, .03, 1.0), (f * 2.65, .015, .5), (f * 4.3, .008, .25)], 0.15, tau=2e-4, rng=rng, jitter=(.005, .1, .5))


def epiano(f0, dur, rng):
    """A soft electric piano (tine): a sine with a decaying bell partial and a little 2nd harmonic."""
    n = n_(dur)
    t = t_(n)
    x = (np.sin(2 * np.pi * f0 * t) * np.exp(-t / 1.6) + 0.35 * np.sin(4 * np.pi * f0 * t + 0.3) * np.exp(-t / 0.6)
         + 0.12 * np.sin(2 * np.pi * f0 * 7.1 * t) * np.exp(-t / 0.08))
    return x * raised(t, 0.004) * np.clip((dur - t) / 0.08, 0, 1) * (1 + 0.15 * np.sin(2 * np.pi * 4.5 * t))


def saw_pad(freqs, dur, rng, cutoff=1200.0):
    n = n_(dur)
    t = t_(n)
    x = np.zeros(n)
    for f in freqs:
        for det in (-0.004, 0.0, 0.004):
            x += additive(np.full(n, f * (1 + det)), lambda k, fk: 1 / k / np.sqrt(1 + (fk / cutoff) ** 4), 5000, rng)
    return norm(x) * raised(t, min(0.4, dur / 3)) * np.clip((dur - t) / min(0.4, dur / 3), 0, 1)


def kick(rng):
    return norm(lay((0, sub_thump(110, 48, 0.03, 0.14, 0.45, drive=2.0, attack=0.001), 1.0),
                    (0, norm(sfx.click(rng, 0.0015, (1500, 6000))), 0.15)))


def clap(rng):
    n = n_(0.25)
    parts = [(dt, minphase(rng.standard_normal(n) * env_ad(n, 0.001, 0.05 if i == 3 else 0.008), chain(bp(900, 6000), bump(1500, 2, 4))), 1.0)
             for i, dt in enumerate((0, 0.009, 0.018, 0.026))]
    return norm(lay(*parts))


def hat(rng, decay=0.03):
    n = n_(decay * 6)
    return norm(minphase(rng.standard_normal(n) * env_ad(n, 0.0005, decay), chain(hp(6000, 2), lp(14000, 1))))


def snare(rng, soft_=1.0):
    n = n_(0.25)
    t = t_(n)
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.05)
    nz = minphase(rng.standard_normal(n) * env_ad(n, 0.001, 0.07 * soft_), bp(1500, 8000))
    return norm(norm(tone) * 0.6 + norm(nz))


# ----------------------------------------------------------------------------- moods
def dread(dur, key, bpm, intensity, rng):
    root = hz(key, 1)  # A1 = 55 Hz
    x = drone(dur, rng, root=root, dark=1.3 - 0.4 * intensity)
    beats = beats_of(dur, bpm)
    if intensity >= 0.3:  # E1: an optional soft pulse every 0.75 s (80 bpm)
        p = lay((0, np.zeros(n_(dur)), 0), *[(b, soft_pulse(root), undb(rng.normal(0, 0.5))) for b in beats])[:n_(dur)]
        x = unit_rms(x) + (0.5 + 0.8 * intensity) * unit_rms(tile_stereo(p))
    return x, beats


def goofy(dur, key, bpm, intensity, rng):
    """Oom-pah tuba, pizzicato off-beat chords, woodblock and shaker (I - IV - V - I)."""
    beat = 60.0 / bpm
    r = hz(key, 2)
    bars = [(r, semi(r, -5), [semi(r, s) for s in (16, 19, 24)]), (semi(r, 5), r, [semi(r, s) for s in (17, 21, 24)]),
            (semi(r, 7), semi(r, 2), [semi(r, s) for s in (14, 19, 23)]), (r, semi(r, 4), [semi(r, s) for s in (16, 19, 24)])]
    parts, i = [(0, np.zeros(n_(dur)), 0)], 0
    while i * beat < dur:
        low1, low2, ch = bars[(i // 4) % 4]
        b = i % 4
        if b in (0, 2):
            parts.append((i * beat, norm(tuba(low1 if b == 0 else low2, 0.24, rng)), undb(rng.normal(0, 0.6))))
        else:
            for f in ch:
                parts.append((i * beat + rng.uniform(0, 0.008), norm(pizz(f, rng)), 0.28 * undb(rng.normal(0, 0.8))))
        parts.append((i * beat + beat / 2, norm(woodblock(rng, 980 if b % 2 else 760)), 0.32 * (0.5 + intensity)))
        for h in (0, 0.5):
            m = n_(0.05)
            parts.append((i * beat + h * beat, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.003, 0.018), hp(4500))), 0.06 + 0.03 * (h > 0)))
        i += 1
    return spread(lay(*parts)[:n_(dur)], rng), beats_of(dur, bpm)


def sad(dur, key, bpm, intensity, rng):
    """Slow piano chords (i - VI - III - VII), one arpeggiated chord per bar, over a soft low pad."""
    beat = 60.0 / bpm
    r = hz(key, 3)
    prog = [(0, (0, 3, 7)), (-4, (0, 4, 7)), (3, (0, 4, 7)), (-2, (0, 4, 7))]
    parts, pads = [(0, np.zeros(n_(dur)), 0)], [(0, np.zeros(n_(dur)), 0)]
    bar, k = 4 * beat, 0
    while k * bar < dur:
        sh, tri = prog[k % 4]
        base = semi(r, sh)
        t0 = k * bar
        parts.append((t0, sfx.piano(base / 2, min(bar + 1.5, 4.0), rng), 0.7))
        for j, s in enumerate(tri):
            parts.append((t0 + j * beat * 0.5, sfx.piano(semi(base, s), min(bar + 1.0, 3.5), rng), 0.45 * undb(rng.normal(0, 0.8))))
        pads.append((t0, saw_pad([semi(base, s) for s in tri], bar + 0.3, rng, 600 + 600 * intensity), 1.0))
        k += 1
    x = unit_rms(spread(lay(*parts)[:n_(dur)], rng)) + (0.25 + 0.3 * intensity) * unit_rms(spread(lay(*pads)[:n_(dur)], rng))
    return x, beats_of(dur, bpm)


def hype(dur, key, bpm, intensity, rng):
    """Four-on-the-floor kick, claps on 2 and 4, off-beat hats, a bass line on the root and brass stabs (i - VI - III - VII)."""
    beat = 60.0 / bpm
    r = hz(key, 1) * 2
    prog = [0, -4, 3, -2]
    K, C = kick(rng), clap(rng)
    parts, i = [(0, np.zeros(n_(dur)), 0)], 0
    while i * beat < dur:
        t0, b = i * beat, i % 4
        root = semi(r, prog[(i // 4) % 4])
        parts.append((t0, K, 1.0))
        if b in (1, 3):
            parts.append((t0, C, 0.6))
        parts.append((t0 + beat / 2, hat(rng), 0.25 + 0.2 * intensity))
        n = n_(beat * 0.45)
        tt = t_(n)
        bass = additive(np.full(n, root), lambda k, fk: 1 / k / np.sqrt(1 + (fk / 500) ** 4), 3000, rng) * env_ad(n, 0.004, 0.12)
        parts.append((t0 + beat / 2, norm(bass), 0.55))
        if intensity >= 0.5 and b == 3:
            m = n_(0.22)
            st = sum(norm(sfx.brassy(np.full(m, semi(root * 2, s)), np.full(m, 2500.0), rng, 7000, 0.6)) for s in (0, 3, 7))
            parts.append((t0 + beat / 2, norm(st) * env_ad(m, 0.005, 0.08), 0.35))
        i += 1
    return spread(lay(*parts)[:n_(dur)], rng, 0.2), beats_of(dur, bpm)


def chill(dur, key, bpm, intensity, rng):
    """Lo-fi: electric-piano seventh chords (Imaj7 - vi7 - ii7 - V7), a soft swung kick/snare/hat and vinyl crackle."""
    beat = 60.0 / bpm
    r = hz(key, 3)
    prog = [(0, (0, 4, 7, 11)), (9, (0, 3, 7, 10)), (2, (0, 3, 7, 10)), (7, (0, 4, 7, 10))]
    K, S = kick(rng), snare(rng, 0.6)
    parts, i = [(0, np.zeros(n_(dur)), 0)], 0
    while i * beat < dur:
        t0, b = i * beat, i % 4
        if b == 0:
            sh, tri = prog[(i // 4) % 4]
            for j, s in enumerate(tri):
                parts.append((t0 + j * 0.018, epiano(semi(semi(r, sh), s), 4 * beat, rng), 0.3))
            parts.append((t0, epiano(semi(r, sh) / 2, 4 * beat, rng), 0.35))
        if b in (0, 2):
            parts.append((t0 + (0.08 * beat if b == 2 else 0), K, 0.55))
        if b in (1, 3):
            parts.append((t0, S, 0.22))
        if intensity >= 0.3:
            parts.append((t0, hat(rng, 0.02), 0.08))
            parts.append((t0 + beat * 0.62, hat(rng, 0.02), 0.06))  # swung
        i += 1
    x = lay(*parts)[:n_(dur)]
    x = minphase(x, chain(lp(6500, 1), bump(200, 1, 2)))
    vinyl = crackle(dur, rng, 25, (1500, 9000), sigma=1.2) + 0.02 * minphase(rng.standard_normal(n_(dur)), bp(800, 6000))
    return spread(norm(x) + 0.08 * norm(vinyl), rng, 0.2), beats_of(dur, bpm)


def suspense(dur, key, bpm, intensity, rng):
    """A pizzicato ostinato on the root and fifth (eighths) over a low drone; a high tremolo from intensity 0.4."""
    beat = 60.0 / bpm
    r = hz(key, 3)
    pat = [0, 7, 0, 8, 0, 7, 0, 3]
    parts, i = [(0, np.zeros(n_(dur)), 0)], 0
    while i * beat / 2 < dur:
        parts.append((i * beat / 2, norm(pizz(semi(r, pat[i % 8]), rng, 0.35)), (1.0 if i % 2 == 0 else 0.7) * undb(rng.normal(0, 0.5))))
        i += 1
    x = unit_rms(spread(lay(*parts)[:n_(dur)], rng)) + 0.6 * unit_rms(drone(dur, rng, root=hz(key, 1), dark=1.4))
    if intensity >= 0.4:
        hi = sfx.strings([(semi(r, 24), 1.0), (semi(r, 25), 0.7)], dur, rng, trem_hz=13, players=2, kmax_hz=7000)
        x = x + (0.15 + 0.5 * (intensity - 0.4)) * unit_rms(tile_stereo(hi))
    return x, beats_of(dur, bpm)


MOOD_FN = {'dread': dread, 'goofy': goofy, 'sad': sad, 'hype': hype, 'chill': chill, 'suspense': suspense}


# ----------------------------------------------------------------------------- recorded beds
BEDS = HERE / 'beds'
XFADE = 0.05


def file_beds():
    """The recorded beds (engine/audio/beds/<name>.json)."""
    return sorted(p.stem for p in BEDS.glob('*.json'))


def decode(path):
    """Any audio file ffmpeg reads -> stereo float at SR, resampled with soxr (no change of speed or pitch)."""
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-vn', '-af',
                        f'aresample={SR}:resampler=soxr:precision=28', '-ac', '2', '-f', 'f32le', '-'], capture_output=True)
    if p.returncode:
        raise RuntimeError(f'cannot decode {path}: {p.stderr.decode().strip()[-300:]}')
    return np.frombuffer(p.stdout, np.float32).reshape(-1, 2).astype(float)


def render_file(name, dur, offset=0.0, cache_dir=None):
    """(stereo recorded bed at unit RMS, beat times) for `dur` s, starting `offset` s into the bed (see the docstring)."""
    meta_f = BEDS / f'{name}.json'
    if not meta_f.exists():
        raise KeyError(f'unknown recorded bed "{name}"; beds: {" ".join(file_beds()) or "none"}')
    meta = json.loads(meta_f.read_text())
    src = BEDS / meta['file']
    args = dict(bed=name, meta=meta, src=hashlib.sha1(src.read_bytes()).hexdigest(), dur=round(float(dur), 4),
                offset=round(float(offset), 4))
    f = None
    if cache_dir:
        d = Path(cache_dir) / 'music'
        d.mkdir(parents=True, exist_ok=True)
        f = d / f'{dsp.key_hash("music-file", CODE, args)}.wav'
        if f.exists() and f.with_suffix('.json').exists():
            return sf.read(str(f), dtype='float64')[0], json.loads(f.with_suffix('.json').read_text())['beats']
    x = decode(src)
    s, e = n_(meta.get('start', 0.0)), min(len(x), n_(meta.get('end', len(x) / SR)))
    ls, le = meta.get('loopStart'), meta.get('loopEnd')
    loop = ls is not None and le is not None
    ls, le = (n_(ls), n_(le)) if loop else (s, e)
    need, h = n_(dur), n_(XFADE / 2)
    pos = max(s, s + n_(offset))
    if loop and pos >= le:
        pos = ls + (pos - ls) % (le - ls)
    bp_ = meta.get('bpm')
    grid = [] if not bp_ else [n_(meta.get('beat0', 0.0) + k * 60.0 / bp_) for k in range(int((e / SR) * bp_ / 60) + 2)]
    stop = le if loop else e
    out, beats, total, a, first = [], [], 0, pos, True
    while total < need:
        seg = x[a:min(stop + h, len(x)) if loop else stop].copy()
        if not len(seg):
            break
        if not first:  # equal-power crossfade over the 2h samples around the seam
            w = np.linspace(0, np.pi / 2, 2 * h)[:, None]
            tail = out[-1][-2 * h:]
            out[-1] = out[-1][:-2 * h]
            total -= 2 * h
            seg[:2 * h] = tail * np.cos(w) + seg[:2 * h] * np.sin(w)
        lo = a if first else ls
        beats += [round((total + b_ - a) / SR, 6) for b_ in grid if lo <= b_ < stop]
        out.append(seg)
        total += len(seg)
        first = False
        if not loop:
            break
        a = ls - h
    y = np.concatenate(out) if out else np.zeros((0, 2))
    y = y[:need] if len(y) >= need else np.concatenate([y, np.zeros((need - len(y), 2))])
    if not loop and n_(dur) > e - pos:  # a bed that runs out: fade its last half second
        k = min(e - pos, n_(dur))
        y[:k] = dsp.fades(y[:k], r=0.5)
    y = dsp.fades(y, a=meta.get('fadeIn', 0.0) if offset <= 0 else 0.002, r=0.01)
    y = unit_rms(y)
    beats = [b for b in beats if 0 <= b < dur]
    if f:
        sf.write(str(f), y.astype(np.float32), SR, subtype='FLOAT')
        f.with_suffix('.json').write_text(json.dumps({**args, 'beats': beats}))
    return y, beats


def render(mood, dur, bpm=None, key=None, intensity=0.5, seed=0, cache_dir=None, offset=0.0):
    """(stereo bed at unit RMS, beat times). Unknown moods raise with the list. 'file:<name>' plays a recorded bed."""
    if str(mood).startswith('file:'):
        return render_file(str(mood)[5:], dur, offset, cache_dir)
    if mood not in MOOD_FN:
        raise KeyError(f'unknown music mood "{mood}"; moods: {" ".join(MOODS)}; recorded: '
                       f'{" ".join("file:" + b for b in file_beds())}')
    dk, db = DEFAULTS[mood]
    key, bpm = key or dk, float(bpm or db)
    if key not in NOTES:
        raise KeyError(f'unknown key "{key}" (use {" ".join(NOTES)})')
    args = dict(mood=mood, dur=round(float(dur), 4), bpm=bpm, key=key, intensity=float(intensity), seed=seed)
    f = None
    if cache_dir:
        d = Path(cache_dir) / 'music'
        d.mkdir(parents=True, exist_ok=True)
        f = d / f'{dsp.key_hash("music", CODE, args)}.wav'
        if f.exists() and f.with_suffix('.json').exists():
            return sf.read(str(f), dtype='float64')[0], json.loads(f.with_suffix('.json').read_text())['beats']
    x, beats = MOOD_FN[mood](float(dur), key, bpm, float(intensity), seeded(f'music-{mood}-{seed}'))
    x = unit_rms(tile_stereo(np.asarray(x, float))[:n_(dur)])
    x = dsp.fades(x, a=0.002, r=0.01)
    if f:
        sf.write(str(f), x.astype(np.float32), SR, subtype='FLOAT')
        f.with_suffix('.json').write_text(json.dumps({**args, 'beats': beats}))
    return x, beats
