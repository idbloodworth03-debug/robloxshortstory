"""Mix and master (E1-E3): voices + sfx + ambience + music on three 48 kHz stereo stems, ducking, silences, master.

    py.py mix <build>   ->  mix/mix.wav (24-bit stereo, the picture's length), mix/stems/{voice,fx,music}.wav,
                            mix/cues.json (every cue, the master, per-line music under voice, silences, hard cuts)

video.yaml lists (times already seconds in resolved.json):
  sfx:      { id, at, gain: dB re the id's default level (cfg.sound.levels.peak), pan, seed, params, duck: dB | word,
              room: room|hall|big | [space, wet dB], until: s (cut dead there), level: absolute peak dBFS,
              align: peak (the swell's loudest moment on `at`) }
  ambience: { id, from, to, level: RMS dBFS (default per id), pan, duck, fade: s (soft ends; default a dead stop) }
  music:    { mood, from, to, level: RMS dBFS, cut: hard|fade, bpm, key, intensity, seed, faint: true (un-ducked, not
              held under the voice), snap: beat (end on the bed's nearest beat), offset: s into a recorded bed }
            mood may be a format mood (cfg.music.moods.<name>: {bed, level, stop}) or a registry mood
  silence:  { from, to }  fx and music forced to exact digital zero
Repeated sfx ids get seeded variation (seed = occurrence, level SD cfg.sound.variation.levelSdDb). A hit-family cue
(cfg.sound.underLineFamilies) starting inside a spoken line is capped cfg.sound.fxUnderVoiceDb under the voice peak,
loses its sub and ducks cfg.sound.hitUnderLineDuckDb (A3/E2). Music: sidechain-ducked, then held inside
cfg.sound.musicUnderVoiceDb under every line. Master: gain into a true-peak limiter until cfg.mix.lufs +- lufsTol.
"""
import json

import numpy as np
import soundfile as sf

from audio import dsp, music, sfx
from audio.dsp import SR, n_, t_, undb, mono, peak_db, rms_db
from audio.lines import picture_samples, voice_stem

STEMS = ('voice', 'fx', 'music')


class Mixer:
    """Three stereo stems plus a cue sheet (ported from sound_design.Mixer with Part 4's head ramp and tail fade on
    every effect and music buffer)."""

    def __init__(self, n, cfg):
        self.n, self.cfg = n, cfg
        self.bus = {k: np.zeros((n, 2)) for k in STEMS}
        self.bed = np.zeros((n, 2))  # music before any ducking (for the report)
        self.cues, self.keep = [], []
        self.duck = self.fast = np.zeros(n)
        self.mask = np.ones(n)  # the silences and the end fade, as applied to the music stem (for the per-line report)
        self.fade = cfg['sound']['hardCutFadeMs'] / 1000
        self.ramp = cfg['sound'].get('cueRampSamples', 12) / SR

    def place(self, bus, t, x, name, *, peak=None, rms=None, gain=0.0, pan=0.0, duck=0.0, duck_after=0.0, env=None,
              room=None, end=None, fade_in=None, fade_out=None, kind='sfx', meta=None):
        x = np.asarray(x, float)
        if peak is not None:
            x = x * undb(peak) / (np.abs(x).max() + 1e-12)
        if rms is not None:
            x = x * undb(rms) / (np.sqrt(np.mean(np.square(x))) + 1e-12)
        y = dsp.stereo(x * undb(gain), pan)
        if room:
            w = dsp.fft_conv(mono(y), dsp.ir(room[0])) * undb(room[1])
            yy = np.zeros((max(len(y), len(w)), 2))
            yy[:len(y)] += y
            yy[:len(w)] += w
            y = yy
        i0 = n_(t)
        if i0 < 0:  # starts before the video: drop the head
            y, i0 = y[-i0:], 0
        cut = end is not None and n_(end) - i0 < len(y)
        if end is not None:
            y = y[:max(0, n_(end) - i0)]
        if bus != 'voice':
            y = dsp.fades(y, a=self.ramp if fade_in is None else fade_in, r=self.fade if fade_out is None else fade_out)
        i1 = min(self.n, i0 + len(y))
        y = y[:max(0, i1 - i0)]
        if bus == 'music':
            self.bed[i0:i1] += y
        if duck and len(y):
            e = (self.duck if env is None else env)[i0:i1]
            if duck_after:
                e = e * np.clip((t_(i1 - i0) - duck_after) / 0.03, 0, 1)
            y = y * undb(-duck * e)[:, None]
        self.bus[bus][i0:i1] += y
        self.keep.append((name, bus, i0, y))
        a = np.abs(mono(y)) if len(y) else np.zeros(1)
        onset = float(np.argmax(a >= a.max() * undb(-20)) / SR * 1000) if a.max() > 0 else None
        self.cues.append({'id': name, 'kind': kind, 'stem': bus, 't': round(i0 / SR, 4), 'dur': round((i1 - i0) / SR, 4),
                          'end': round(i1 / SR, 4), 'peak_dbfs': round(peak_db(y), 1) if len(y) else None,
                          'gain': round(float(gain), 2), 'pan': pan, 'duck_db': duck, 'onset_ms': None if onset is None else round(onset, 2),
                          'hard_end': bool(cut and (fade_out is None or fade_out <= 0.01) and i1 < self.n), **(meta or {})})
        return y

    def voice_activity(self, attack, release, hold, look, map_db=(-48, -34), rms_ms=10):
        """Voice activity 0..1 for ducking: the voice stem's RMS mapped map_db -> 0..1, lookahead, attack, hold, release."""
        v = mono(self.bus['voice'])
        hop, win = SR // 1000, int(SR * rms_ms / 1000)
        c = np.concatenate([[0], np.cumsum(v ** 2)])
        idx = np.arange(0, self.n, hop)
        lo, hi = np.clip(idx - win // 2, 0, self.n), np.clip(idx + win // 2, 0, self.n)
        lev = 10 * np.log10((c[hi] - c[lo]) / np.maximum(hi - lo, 1) + 1e-12)
        a = np.clip((lev - map_db[0]) / (map_db[1] - map_db[0]), 0, 1)
        k = int(look * 1000)
        a = np.concatenate([a[k:], np.zeros(k)])
        out, g, h = np.zeros(len(a)), 0.0, 0
        ka, kr = 1 - np.exp(-1 / max(attack * 1000, 1e-3)), 1 - np.exp(-1 / max(release * 1000, 1e-3))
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

    def set_duck(self):
        S = self.cfg['sound']
        sc, wd = S['sidechain'], S['wordDuck']
        self.duck = self.voice_activity(sc['attackMs'] / 1000, sc['releaseMs'] / 1000, sc['holdMs'] / 1000, sc['lookaheadMs'] / 1000,
                                        sc.get('mapDb', (-48, -34)), sc.get('rmsMs', 10))
        self.fast = self.voice_activity(wd['attackMs'] / 1000, wd['releaseMs'] / 1000, wd['holdMs'] / 1000, wd['lookaheadMs'] / 1000,
                                        sc.get('mapDb', (-48, -34)), sc.get('rmsMs', 10))

    def mute(self, t0, t1, buses):
        """Exact digital silence on these stems from t0 to t1, through the hard-cut fade into it."""
        i0, i1, k = n_(t0), n_(t1), n_(self.fade)
        for b in buses:
            a = max(0, i0 - k)
            self.bus[b][a:i0] *= np.linspace(1, 0, i0 - a)[:, None]
            self.bus[b][i0:i1] = 0.0
        a = max(0, i0 - k)
        self.mask[a:i0] *= np.linspace(1, 0, i0 - a)
        self.mask[i0:i1] = 0.0


# ----------------------------------------------------------------------------- music under the voice
def duck_music_to_target(mx, spans, S):
    """Music under each line inside S.musicUnderVoiceDb (mean power over the line; correlated cues measured from their
    summed signals). Too loud: the whole music bus down to S.musicPullTo under. Too deep: only the ducked cues let up
    toward S.musicLetUpTo under, never above their un-ducked level. Ramps of at most S.duckRamp s.
    (Ported from sound_design.duck_music_to_target, exact=True.)"""
    lo, hi = S['musicUnderVoiceDb']
    pull, letup, ramp = S['musicPullTo'], S['musicLetUpTo'], S['duckRamp']
    v = mono(mx.bus['voice'])
    mus = [(k, c) for k, c in zip(mx.keep, mx.cues) if c['stem'] == 'music' and not c.get('faint')]  # faint beds are exempt
    spans = sorted((s['t0'], s['t1']) for s in spans)
    down_t, down_g, report = [0.0], [0.0], []
    for k, (t0, t1) in enumerate(spans):
        r_in = min(ramp, (t0 - (spans[k - 1][1] if k else 0.0)) / 2)
        r_out = min(ramp, ((spans[k + 1][0] if k + 1 < len(spans) else mx.n / SR) - t1) / 2)
        r_in, r_out = max(r_in, 1e-3), max(r_out, 1e-3)
        i0, i1 = n_(t0), min(mx.n, n_(t1))
        if i1 <= i0:
            continue
        pv = np.mean(v[i0:i1] ** 2)
        sd_, sn_ = np.zeros(i1 - i0), np.zeros(i1 - i0)
        duckable = []
        for (name, bus, j0, y), c in mus:
            a_, z_ = max(i0, j0), min(i1, j0 + len(y))
            if z_ <= a_:
                continue
            seg = mono(y[a_ - j0:z_ - j0])
            if c['duck_db'] > 0:
                sd_[a_ - i0:z_ - i0] += seg
                duckable.append((j0, y, c['duck_db'], np.sum(seg ** 2) / (i1 - i0)))
            else:
                sn_[a_ - i0:z_ - i0] += seg
        pd, pn, pc = np.mean(sd_ ** 2), np.mean(sn_ ** 2), np.mean(sd_ * sn_)
        if pd + pn < 1e-12 or pv < 1e-12:
            continue
        diff = 10 * np.log10(pv / (pd + pn + 2 * pc))
        if diff < lo:
            g = diff - pull
            down_t += [t0 - r_in, t0, t1, t1 + r_out]
            down_g += [0.0, g, g, 0.0]
            report.append(f'{t0:.2f}:{g:+.1f}')
        elif diff > hi and pd > 0:
            target = pv / 10 ** (letup / 10)
            disc = pc ** 2 - pd * (pn - target)
            need = ((-pc + np.sqrt(max(0.0, disc))) / pd) ** 2 if disc >= 0 else 1.0
            if need <= 1:
                continue
            tot = sum(q for *_, q in duckable)
            g = min(10 * np.log10(need), min(d for _, _, d, q in duckable if q >= 0.1 * tot))
            w0, w1 = max(0, n_(t0 - r_in)), min(mx.n, n_(t1 + r_out))
            win = np.interp(t_(w1 - w0) + w0 / SR, [t0 - r_in, t0, t1, t1 + r_out], [0, 1, 1, 0])
            for j0, y, d, q in duckable:
                a_, z_ = max(w0, j0), min(w1, j0 + len(y))
                if z_ > a_:
                    f = 1 + (undb(g) - 1) * win[a_ - w0:z_ - w0, None]
                    mx.bus['music'][a_:z_] += y[a_ - j0:z_ - j0] * (f - 1)
                    y[a_ - j0:z_ - j0] *= f
            report.append(f'{t0:.2f}:+{g:.1f}(ducked cues)')
    down_t.append(mx.n / SR)
    down_g.append(0.0)
    order = np.argsort(down_t, kind='stable')
    env = undb(np.interp(t_(mx.n), np.array(down_t)[order], np.array(down_g)[order]))
    for (name, bus, j0, y), c in mus:  # every held cue (not the faint beds) follows the envelope, on the bus and in keep
        e = env[j0:j0 + len(y), None]
        mx.bus['music'][j0:j0 + len(y)] += y * (e - 1)
        y *= e
    return report


# ----------------------------------------------------------------------------- audibility of every cue (E2/H1)
THIRD_OCT = np.array([63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000,
                      5000, 6300, 8000, 10000])


def band_powers(frames):
    k = frames.shape[1]
    X = np.abs(np.fft.rfft(frames * np.hanning(k), axis=1)) ** 2
    f = np.fft.rfftfreq(k, 1 / SR)
    return np.stack([X[:, (f >= c * 2 ** (-1 / 6)) & (f < c * 2 ** (1 / 6))].sum(1) for c in THIRD_OCT], 1)


def audibility(mx, mix, look=2.0):
    """Per placed sfx cue: how far it stands out of the rest of the mix at its best moment in its first `look` s (the
    largest cue-minus-rest third-octave band power, 10 ms and 50 ms windows) -> cue['audible_db']."""
    for entry, (name, bus, i0, y) in zip(mx.cues, mx.keep):
        if bus == 'voice' or entry['kind'] not in ('sfx',) or len(y) > 20 * SR:
            continue
        ym = mono(y)
        L = min(len(ym), n_(look), len(mix) - i0)
        best = (-np.inf, None, None)
        for win, hop, fmin in ((n_(0.01), n_(0.005), 400), (n_(0.05), n_(0.01), 0)):
            if L < win:
                continue
            idx = np.arange(0, L - win + 1, hop)
            fr = np.arange(win)[None, :] + idx[:, None]
            c = ym[fr]
            rows = np.abs(c).max(1) > 1e-6
            if not rows.any():
                continue
            c = c[rows]
            r = mix[i0 + fr[rows]] - c
            pc, pr = band_powers(c), band_powers(r)
            snr = 10 * np.log10(pc + 1e-20) - 10 * np.log10(pr + 1e-20)
            snr[pc < 1e-14] = -np.inf
            snr[:, THIRD_OCT < fmin] = -np.inf
            j, b = np.unravel_index(np.argmax(snr), snr.shape)
            if snr[j, b] > best[0]:
                best = (float(snr[j, b]), int(THIRD_OCT[b]), round(float(idx[rows][j] / SR), 3))
        if best[1] is not None:
            entry.update(audible_db=round(min(best[0], 99.0), 1), audible_band_hz=best[1], audible_at_s=best[2])


# ----------------------------------------------------------------------------- master
def master(mix, cfg):
    """Gain into the true-peak limiter (cfg.mix.limiter), repeated until the integrated loudness is cfg.mix.lufs within
    cfg.mix.lufsTol (at most cfg.mix.passes passes)."""
    M = cfg['mix']
    L = M.get('limiter', {})
    target, tol, ceiling = M['lufs'], M['lufsTol'], M['truePeakWav']
    I0 = dsp.loudness(mix)['I']
    if not np.isfinite(I0):
        return mix, {'gain_db': 0.0, 'limiter_max_gr_db': 0.0, 'I': -np.inf, 'TP': -np.inf, 'LRA': 0.0, 'passes': 0}
    g = target - I0
    for p in range(1, M.get('passes', 6) + 1):
        y, gr = dsp.true_peak_limit(mix * undb(g), ceiling - 0.03, look=L.get('lookaheadMs', 1.5) / 1000,
                                    release=L.get('releaseMs', 80) / 1000, oversample=L.get('oversample', 4))
        m = dsp.loudness(y)
        if abs(m['I'] - target) <= tol * 0.6:
            break
        g += target - m['I']
    return y, {'gain_db': round(float(g), 2), 'limiter_max_gr_db': round(-gr, 2), 'passes': p, **m}


# ----------------------------------------------------------------------------- placing the spec
def sfx_level(cfg, sid):
    lv = cfg['sound'].get('levels', {}).get('peak', {})
    return lv.get(sid, lv.get(sfx.family(sid), lv.get('default', -12)))


def bed_level(cfg, sid):
    S = cfg['sound']
    amb = S.get('ambience', {})
    named = {'room.tone': amb.get('roomTone'), 'hvac': amb.get('buildingHum'), 'fridge.hum': amb.get('applianceOff')}
    lv = S.get('levels', {}).get('bedRms', {})
    return lv.get(sid, named.get(sid) if named.get(sid) is not None else lv.get('default', -48))


def room_arg(r, S):
    if not r:
        return None
    if isinstance(r, str):
        return (r, S.get('roomSendDb', -12))
    return (r[0], float(r[1]))


def mood_of(cfg, mood):
    """(registry bed, default level RMS dBFS, dead stop?) of a video.yaml music mood (a format mood or a registry one)."""
    m = (cfg.get('music') or {}).get('moods', {}).get(mood) or {}
    bed = m.get('bed', mood)
    lvl = m.get('level', cfg['sound'].get('musicLevel', -27))
    if isinstance(lvl, list):
        lvl = sum(lvl) / len(lvl)
    return bed, float(lvl), m.get('stop') in ('dead', 'freeze')


def run(R, build, args):
    cfg, spec, tl = R['cfg'], R['spec'], R['timeline']
    S, M = cfg['sound'], cfg['mix']
    cache = R['paths']['cache']
    n = picture_samples(R)
    dur = n / SR
    mx = Mixer(n, cfg)
    errors = []

    # voices: every line at its t0 (the same placement as audio/voice.wav)
    stem, spans = voice_stem(R, build)
    mx.bus['voice'][:] = stem
    for s in spans:
        mx.cues.append({'id': s['id'], 'kind': 'voice', 'stem': 'voice', 't': round(s['t0'], 4), 'dur': round(s['n'] / SR, 4),
                        'end': round(s['t1'], 4), 'who': s['who'], 'gain': 0.0, 'peak_dbfs': round(peak_db(stem[s['i0']:s['i0'] + s['n']]), 1)})
        mx.keep.append((s['id'], 'voice', s['i0'], stem[s['i0']:s['i0'] + s['n']]))
    mx.set_duck()
    in_line = lambda t: any(s['t0'] <= t < s['t1'] for s in spans)

    # ambience (fx stem)
    for i, a in enumerate(spec.get('ambience', [])):
        try:
            t0, t1 = float(a.get('from', 0.0)), float(a.get('to', dur))
            x = sfx.make(a['id'], a.get('seed', 0), {**(a.get('params') or {}), 'dur': round(t1 - t0 + 0.05, 3)}, cache)
            if sfx.REGISTRY[a['id']].kind != 'bed':
                raise ValueError(f'{a["id"]} is a cue, not an ambience bed (put it in sfx:)')
            fade = a.get('fade')
            mx.place('fx', t0, x, a['id'], rms=a.get('level', bed_level(cfg, a['id'])), pan=a.get('pan', 0.0),
                     duck=a.get('duck', S.get('ambienceDuckDb', 2)), end=t1, fade_in=fade, fade_out=fade, kind='ambience',
                     meta={'from_src': a.get('from_src'), 'to_src': a.get('to_src'), 'level_rms': a.get('level', bed_level(cfg, a['id']))})
        except Exception as e:
            errors.append(f'ambience[{i}] {a.get("id")}: {e}')

    # sfx cues (fx stem)
    seen = {}
    for i, c in enumerate(spec.get('sfx', [])):
        try:
            sid = c['id']
            k = seen[sid] = seen.get(sid, -1) + 1
            seed = c.get('seed', k)
            x = sfx.make(sid, seed, c.get('params'), cache)
            if sfx.REGISTRY[sid].kind == 'bed':
                raise ValueError(f'{sid} is an ambience bed (put it in ambience:)')
            t = float(c['at'])
            if c.get('align') == 'peak':  # the cue's loudest moment lands on `at` (whooshes into a cut)
                t -= float(np.argmax(np.abs(mono(x)))) / SR
            jitter = float(dsp.seeded(f'level-{sid}-{k}').normal(0, S.get('variation', {}).get('levelSdDb', 0.8))) if 'seed' not in c and k else 0.0
            peak = float(c['level']) if 'level' in c else sfx_level(cfg, sid) + float(c.get('gain', 0)) + jitter
            duck, after, env, note = S['sfxDuckDb'][0], S['tailDuckFromMs'][0] / 1000, None, ''
            if c.get('duck') == 'word':
                duck, after, env = S['wordDuck']['db'][0], 0.0, mx.fast
            elif c.get('duck') is not None:
                duck = float(c['duck'])
            if sfx.family(sid) in S.get('underLineFamilies', []) and in_line(t):  # A3/E2: a hit under a spoken line
                cap = M['voicePeakDbtp'] - S['fxUnderVoiceDb']
                if peak > cap:
                    note = f'under a line: peak {peak:.1f} -> {cap:.1f}, no sub'
                    peak = cap
                x = dsp.minphase(x, dsp.hp(S.get('subCutHz', 120), 2))
                duck = max(duck, S['hitUnderLineDuckDb'])
            mx.place('fx', t, x, sid, peak=peak, pan=c.get('pan', 0.0), duck=duck, duck_after=after, env=env,
                     room=room_arg(c.get('room'), S), end=c.get('until'),
                     meta={'at_src': c.get('at_src'), 'seed': seed, 'note': note, 'swell': sid in sfx.SWELLS})
        except Exception as e:
            errors.append(f'sfx[{i}] {c.get("id")}: {e}')

    # music (music stem)
    xf = S.get('crossfade', 1.0)
    items = []
    for i, m in enumerate(spec.get('music', [])):
        try:
            bed, lvl, dead = mood_of(cfg, m['mood'])
            t0, t1 = float(m.get('from', 0.0)), float(m.get('to', dur))
            hard = m.get('cut', 'hard' if dead else 'fade') == 'hard'
            items.append((i, m, bed, float(m.get('level', lvl)), t0, t1, hard))
        except Exception as e:
            errors.append(f'music[{i}] {m.get("mood")}: {e}')
    beats_abs = {}
    for i, m, bed, lvl, t0, t1, hard in items:
        try:
            soft_in = any(abs(o[5] - t0) < 0.05 and not o[6] for o in items if o[0] != i) and t0 > 0
            s0 = max(0.0, t0 - xf / 2) if soft_in else t0
            e1 = t1 if hard or t1 >= dur - 1e-6 else min(dur, t1 + xf / 2)
            x, beats = music.render(bed, e1 - s0 + 0.02, m.get('bpm'), m.get('key'), m.get('intensity', 0.5), m.get('seed', 0), cache,
                                    offset=float(m.get('offset', 0.0)) + (s0 - t0))
            if m.get('snap') == 'beat' and beats:
                b = min(beats, key=lambda q: abs(s0 + q - t1))
                t1 = s0 + b
                e1 = t1 if hard else min(dur, t1 + xf / 2)
                x = x[:n_(e1 - s0 + 0.02)]
            x = x * undb(lvl)  # unit RMS -> the mood's RMS
            name = f'music:{m["mood"]}' + (f'#{i}' if sum(1 for o in items if o[1]['mood'] == m['mood']) > 1 else '')
            mx.place('music', s0, x, name, duck=0.0 if m.get('faint') else float(m.get('duck', np.mean(S['sidechain']['duckDb']))),
                     end=e1, fade_in=(xf if soft_in else None), fade_out=(None if hard or e1 >= dur - 1e-6 else min(xf, e1 - s0)),
                     kind='music', meta={'mood': m['mood'], 'bed': bed, 'level_rms': lvl, 'cut': 'hard' if hard else 'crossfade',
                                         'faint': bool(m.get('faint')), 'from_src': m.get('from_src'), 'to_src': m.get('to_src'),
                                         'scripted_end': round(t1, 4)})
            beats_abs[name] = [round(s0 + b, 4) for b in beats if s0 + b <= e1]
        except Exception as e:
            errors.append(f'music[{i}] {m.get("mood")}: {e}')

    duck_report = duck_music_to_target(mx, spans, S)

    # silences: fx and music exact digital zero (after everything else)
    sil = []
    for i, s in enumerate(spec.get('silence', [])):
        t0, t1 = float(s['from']), float(s.get('to', s.get('until', dur)))
        mx.mute(t0, t1, ['fx', 'music'])
        sil.append({'from': round(t0, 4), 'to': round(t1, 4), 'from_src': s.get('from_src'), 'to_src': s.get('to_src'),
                    'i0': n_(t0), 'i1': n_(t1)})  # the exact samples muted (the rounded times can start inside the fade)
    # the end: every stem through the hard-cut fade to digital silence
    k = n_(mx.fade)
    for b in STEMS:
        mx.bus[b][-k:] *= np.linspace(1, 0, k)[:, None]
        mx.bus[b][-1] = 0.0
    mx.mask[-k:] *= np.linspace(1, 0, k)
    mx.mask[-1] = 0.0

    mix = sum(mx.bus[b] for b in STEMS)
    stem_peaks = {b: round(peak_db(mx.bus[b]), 2) for b in STEMS}
    for b, p in stem_peaks.items():
        if p >= M.get('stemMaxDbfs', 0):
            errors.append(f'stem {b} reaches {p} dBFS (E3: the build fails at {M.get("stemMaxDbfs", 0)} dBFS)')
    audibility(mx, mono(mix))
    y, stats = master(mix, cfg)

    out = build / 'mix'
    bits = M.get('bitDepth', 24)
    dsp.write_wav(out / 'mix.wav', y, SR, bits)
    for b in STEMS:
        dsp.write_wav(out / 'stems' / f'{b}.wav', mx.bus[b], SR, bits)
    written, _ = sf.read(str(out / 'mix.wav'), dtype='float64')
    meas = dsp.loudness(written)  # the file as written

    # per line: voice, music and fx under it (mean power over the clip, pre-master stems)
    v, mu, fx, bedm = mono(mx.bus['voice']), mono(mx.bus['music']), mono(mx.bus['fx']), mono(mx.bed)
    held = np.zeros(n)  # the music the E1 rule holds under the voice: every music cue but the faint beds
    for (name, bus, j0, y), c in zip(mx.keep, mx.cues):
        if c['stem'] == 'music' and not c.get('faint'):
            held[j0:j0 + len(y)] += mono(y)
    held *= mx.mask
    lines, muv = [], []
    for s in spans:
        i0, i1 = s['i0'], min(n, s['i0'] + s['n'])
        pv, pm, pf, pb = rms_db(v[i0:i1]), rms_db(mu[i0:i1]), rms_db(fx[i0:i1]), rms_db(bedm[i0:i1])
        ph = rms_db(held[i0:i1])
        has = pm > -150
        only_faint = has and ph <= -150
        row = {'line': s['id'], 'who': s['who'], 't0': round(s['t0'], 4), 't1': round(s['t1'], 4), 'voice_rms_db': round(pv, 1),
               'music_rms_db': round(pm, 1) if has else None, 'music_bed_rms_db': round(pb, 1) if pb > -150 else None,
               'music_under_voice_db': round(pv - (pm if only_faint else ph), 2) if has else None, 'fx_under_voice_db': round(pv - pf, 1) if pf > -150 else None,
               'faint_only': bool(only_faint)}
        lines.append(row)
        if has and not only_faint:
            muv.append(pv - ph)
    lo, hi = S['musicUnderVoiceDb']
    for r in lines:
        x = r['music_under_voice_db']
        if x is not None and not r['faint_only'] and not (lo - 0.05 <= x <= hi + 0.05):
            errors.append(f'{r["line"]}: music {x:.1f} dB under the voice (E1: {lo}-{hi})')

    # silences: exact zero on fx and music, the mix below cfg.qa.silence.mixBelowDb
    for s in sil:
        i0, i1 = s.get('i0', n_(s['from'])), s.get('i1', n_(s['to']))
        z = max(float(np.abs(mx.bus['fx'][i0:i1]).max(initial=0)), float(np.abs(mx.bus['music'][i0:i1]).max(initial=0)))
        mixpk = peak_db(written[i0:i1]) if i1 > i0 else -240
        s.update(fx_music_max=z, mix_peak_dbfs=round(mixpk, 1))
        if z != 0.0:
            errors.append(f'silence {s["from"]:.2f}-{s["to"]:.2f}: fx/music not exactly zero ({z:.2e})')
    late = [c for c in mx.cues if c['kind'] == 'sfx' and not c.get('swell') and c.get('onset_ms') is not None and c['onset_ms'] > 1000 * S.get('cueOnsetMaxFrames', 1) / tl['fps']]
    for c in late:
        errors.append(f'sfx {c["id"]} at {c["t"]:.3f}: first audible sample {c["onset_ms"]:.1f} ms after its time (E2: <= 1 frame)')
    if stats['limiter_max_gr_db'] > M.get('limiterMaxDb', 99):
        errors.append(f'the master limiter takes {stats["limiter_max_gr_db"]:.2f} dB (E3: at most {M["limiterMaxDb"]} dB; lower the loudest cue)')
    if abs(meas['I'] - M['lufs']) > M['lufsTol']:
        errors.append(f'integrated {meas["I"]:.2f} LUFS (E3: {M["lufs"]} +- {M["lufsTol"]})')
    if meas['TP'] > M['truePeakWav'] + 0.05:
        errors.append(f'true peak {meas["TP"]:.2f} dBTP over the WAV ceiling {M["truePeakWav"]}')

    hard = [{'t': c['end'], 'id': c['id'], 'stem': c['stem'], 'fade_ms': S['hardCutFadeMs']} for c in mx.cues if c.get('hard_end')]
    stats.update(measured_file=meas)
    doc = {'duration': round(dur, 6), 'samples': n, 'sr': SR, 'master': stats, 'stem_peaks_dbfs': stem_peaks,
           'cues': mx.cues, 'lines': lines, 'music_beats': beats_abs, 'silences': sil, 'hard_cuts': hard,
           'music_duck_adjustments': duck_report, 'errors': errors,
           'music_under_voice_range_db': [round(min(muv), 2), round(max(muv), 2)] if muv else None}
    (out / 'cues.json').write_text(json.dumps(doc, indent=1, default=float))

    print(f'mix: {len(mx.cues)} cues; master gain {stats["gain_db"]:+.2f} dB, limiter {stats["limiter_max_gr_db"]:.2f} dB, passes {stats["passes"]}')
    for e in errors:
        print(f'@@ FAIL {e}')
    rng = f'{min(muv):.1f}-{max(muv):.1f} dB' if muv else 'no music under any line'
    print(f'@@ mix.wav {dur:.3f} s: {meas["I"]:.2f} LUFS integrated, true peak {meas["TP"]:.2f} dBTP (ffmpeg {meas["TP"]:.1f}), '
          f'LRA {meas["LRA"]:.1f} LU; music under voice {rng}; stems peak {stem_peaks}')
    return 1 if errors else 0
