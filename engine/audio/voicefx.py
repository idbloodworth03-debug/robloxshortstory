"""Voice effects: named ffmpeg chains (cfg.voices.fx), raw filter strings, pitch, whisper and the phone/device hiss.

    st = voicefx.steps(cfg, voice, line)          # validated list; raises ValueError naming what the format allows
    y24 = voicefx.apply24(st, x24, 24000, whisper_share=None)
    y48 = voicefx.post48(st, y48, seed='L03')     # the faint line hiss under phone/device chains

A character's own voice.fx (a name or a raw ffmpeg chain) is part of its locked voice and always applies. A line adds
effects with `fx:` (a name or a list of names; a list item may also be 'whisper', 'whisper:0.4' or 'pitch:-1'), or
`whisper: true|share` and `pitch: semitones`. The format gates line effects: cfg.voices.allowedFx (if set),
cfg.voices.whisper.allowed and cfg.voices.pitchSemitones ([lo, hi]; [0, 0] = no pitch shifts).
Order (D1/D2): pitch -> whisper -> filter chains; the hiss goes on after the 48 kHz cleaning chain.
"""
import numpy as np

from audio import dsp

HISSY = ('phone', 'device')


def _chain(cfg, f):
    fx = cfg['voices'].get('fx', {})
    if f in fx:
        return ('chain', fx[f], f)
    if '=' in str(f):
        return ('chain', f, 'raw')
    raise ValueError(f'unknown voice fx "{f}" (named effects: {", ".join(sorted(fx))}; or a raw ffmpeg filter chain)')


def steps(cfg, voice, line):
    V = cfg['voices']
    out = []
    pitch = float(voice.get('pitch', 0) or 0)
    whisper = None
    line_fx = line.get('fx')
    items = [] if line_fx in (None, '', 'none') else (line_fx if isinstance(line_fx, list) else [line_fx])
    chains = []
    for it in items:
        s = str(it)
        if s.startswith('whisper'):
            whisper = float(s.split(':')[1]) if ':' in s else 'auto'
        elif s.startswith('pitch'):
            pitch += float(s.split(':')[1])
        else:
            allowed = V.get('allowedFx')
            if allowed is not None and s not in allowed:
                raise ValueError(f'line fx "{s}" is not allowed by this format (allowed: {", ".join(allowed) or "none"})')
            chains.append(_chain(cfg, s))
    if line.get('whisper') not in (None, False):
        whisper = 'auto' if line['whisper'] is True else float(line['whisper'])
    if line.get('pitch'):
        pitch += float(line['pitch'])
    if whisper is not None and not V.get('whisper', {}).get('allowed', True):
        raise ValueError('whisper is not allowed by this format (cfg.voices.whisper.allowed is false)')
    lo, hi = V.get('pitchSemitones', [-12, 12])
    if pitch and not (lo <= pitch <= hi):
        raise ValueError(f'pitch {pitch:+g} semitones is outside this format\'s range [{lo}, {hi}]')
    if pitch:
        out.append(('pitch', pitch, f'pitch {pitch:+g}'))
    if whisper is not None:
        out.append(('whisper', whisper, 'whisper'))
    if voice.get('fx'):
        out.insert(len(out), _chain(cfg, voice['fx']))
    out += chains
    if any(s[0] == 'chain' and s[2] in HISSY for s in out):
        out.append(('hiss', V.get('phoneHissDb', -45), 'hiss'))
    return out


def describe(st):
    return ', '.join(f'whisper {s[1]}' if s[0] == 'whisper' else s[1] if s[2] == 'raw' else s[2] for s in st) or 'none'


def pitch(x, sr, semis):
    """Pitch shift without a change of length (D1: asetrate, aresample, atempo)."""
    if not semis:
        return x
    r = 2 ** (semis / 12)
    y = dsp.ffmpeg_filter(x, sr, f'asetrate={sr * r:.0f},aresample={sr},atempo={1 / r:.5f}')
    return np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]


def whisper(x, sr, share, w):
    """D2: the line blended with a phase-randomised copy (STFT frames w.stft.frame, hop w.stft.hop) at `share`, then a
    high-pass and a high shelf (w.highpassHz, w.shelf)."""
    n, hop = w.get('stft', {}).get('frame', 64), w.get('stft', {}).get('hop', 16)
    y = np.asarray(x, float)
    if share > 0:
        rng = np.random.default_rng(len(x))
        win = np.hanning(n + 1)[:-1]
        pad = np.concatenate([np.zeros(n), y, np.zeros(n)])
        idx = np.arange(n)[None, :] + hop * np.arange((len(pad) - n) // hop + 1)[:, None]
        X = np.fft.rfft(pad[idx] * win, axis=1)
        z = np.fft.irfft(np.abs(X) * np.exp(2j * np.pi * rng.random(X.shape)), n, axis=1) * win
        out, wsum = np.zeros(len(pad)), np.zeros(len(pad))
        np.add.at(out, idx, z)
        np.add.at(wsum, idx, np.broadcast_to(win ** 2, idx.shape))
        z = (out / np.maximum(wsum, 1e-3))[n:n + len(y)]
        z *= np.sqrt(np.mean(y ** 2) / (np.mean(z ** 2) + 1e-20))
        y = (1 - share) * y + share * z
    sh = w.get('shelf', {'hz': 3000, 'db': 4})
    return dsp.ffmpeg_filter(y, sr, f"highpass=f={w.get('highpassHz', 200)},highshelf=f={sh['hz']}:g={sh['db']}")


def apply24(st, x, sr, cfg, whisper_share=None):
    """Every step but the hiss, at the TTS rate. whisper_share replaces an 'auto' whisper (the stage searches it)."""
    y = np.asarray(x, float)
    for kind, val, _ in st:
        if kind == 'pitch':
            y = pitch(y, sr, val)
        elif kind == 'whisper':
            share = whisper_share if val == 'auto' else val
            y = whisper(y, sr, share if share is not None else cfg['voices']['whisper']['shares'][0], cfg['voices']['whisper'])
        elif kind == 'chain':
            y = dsp.ffmpeg_filter(y, sr, val)
    return y


def post48(st, y, seed):
    """The faint band-passed line hiss (D1: phone/device at cfg.voices.phoneHissDb dBFS RMS) under the cleaned clip."""
    for kind, val, _ in st:
        if kind == 'hiss':
            rng = dsp.seeded(f'hiss-{seed}')
            h = dsp.minphase(rng.standard_normal(len(y)), dsp.bp(300, 3400, 2))
            y = y + h / (np.sqrt(np.mean(h ** 2)) + 1e-12) * dsp.undb(val)
    return y
