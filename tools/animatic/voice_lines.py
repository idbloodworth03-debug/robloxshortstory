#!/usr/bin/env python3
"""Step 2, audio first: render, clean, measure and place every voice line of an episode, and set the beat times from
the measured audio (production/VIDEO_RULES.md Part D).

    tools/animatic/.venv/bin/python tools/animatic/voice_lines.py series/dont-open-the-door/ep02
    then: python3 <ep>/src/build.py   (reads audio/timing.json: the beat sheet gets the measured times)
    then: tools/animatic/.venv/bin/python tools/animatic/align_words.py <ep>   (word times + the ASR check)

Inputs: <ep>/beats.json (each beat's target_dur, voice, sync_voice, whisper, narration) and <ep>/src/voices.py (the
episode's voices, fx chains, whispers, sync layers, TTS fixes, gap and runtime rules; see ep02/src/voices.py).

For every spoken beat, in order:
  1. Render the line at its voice's base speed (Kokoro, cached by voice|speed|text).
  2. If a hard rule needs it shorter (the beat may not drop under 2.8 words/s, the hook may not pass 1.5 s, the line
     must fit inside the beat minus 80 ms), first shrink its longest internal pause (to no less than 0.08 s), then
     bisect the speed between the base and 1.35 in 6 steps. Threat voices are never sped up.
  3. Set the beat's length from the measured line: line + the gap after it (0.09-0.16 s; 0.4-0.8 s before a
     punchline or reveal), never over 3.7 words/s, as close to the approved target as those rules allow.
Sound-only beats keep their targets inside their ranges; the runtime is then pulled into the 56-59 s window with the
pre-punchline gaps and the sound-only beats.
Then each line gets its whisper (the largest share the offline recognizer still hears every word at), its fx and the
cleaning chain (48 kHz, 75 Hz high-pass, compression 4 dB over the line's active RMS, -16.2 LUFS, -5 dBTP), and is
placed 30 ms after its beat starts.

Writes: <ep>/audio/lines/<beat>_<speaker>.wav (48 kHz 24-bit, exactly as mixed), audio/lines/manifest.json,
audio/voice-track.wav, audio/timing.json, audio/voice-timeline.png (a chart of the voice track on the beats).
"""
import argparse
import importlib.util
import json
import math
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import make_animatic as MA  # noqa: E402  (TTS, whisper, trim_clip, clip_fades, ffmpeg_filter, frame_energy, shorten_pause)
import sound_design as SD  # noqa: E402  (the 48 kHz line chain)

SR24, SR48 = MA.SR, SD.SR
SPEED_CAP = 1.35
LINE_LEAD, LINE_MARGIN = 0.03, 0.08  # a line starts 30 ms into its beat and fits inside the beat minus 80 ms
WPS_MIN, WPS_MAX = 2.8, 3.7
HOOK_MAX = 1.5
WHISPER_SHARES = (0.55, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2)
SPELLING = {'practising': 'practicing', 'okay': 'ok', 'o': 'ok', 'grey': 'gray', 'percent': 'per', 'cent': 'per', 'mailow': 'milo'}  # the recognizer's spellings of the same words


def load_config(ep):
    spec = importlib.util.spec_from_file_location('ep_voices', ep / 'src' / 'voices.py')
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def n_words(text):
    return len([w for w in text.split() if re.search(r'[A-Za-z0-9]', w)])


def pitch(x, semis):
    if not semis:
        return x
    r = 2 ** (semis / 12)
    y = MA.ffmpeg_filter(x, SR24, f'asetrate={SR24 * r:.0f},aresample={SR24},atempo={1 / r:.5f}')
    return np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]  # same length as the input, so layers stay aligned


def pauses(x, thr_db=-45.0, min_s=0.03):
    """Internal pauses [(start, end) samples]: 5 ms frames more than 45 dB under the loudest one, 30 ms or longer.
    -45 dB (not -35) keeps the soft tails of nasals ('mom.') out of the pause, so shrinking it never clips a word."""
    e, fr = MA.frame_energy(x)
    quiet = e < e.max() * 10 ** (thr_db / 20)
    out, i = [], int(np.argmax(~quiet))
    while i < len(e):
        if quiet[i]:
            j = i
            while j < len(e) and quiet[j]:
                j += 1
            if j < len(e) and (j - i) * fr >= min_s * SR24:
                out.append((i * fr, j * fr))
            i = j
        else:
            i += 1
    return out


def shrink_pauses(x, keep, xf=0.005):
    """Every internal pause longer than `keep` s cut down to `keep` (D3: never under 0.08 s), with a 5 ms equal-power
    crossfade at the splice."""
    keep = max(0.08, keep)
    n, k = int(keep * SR24), int(xf * SR24)
    y, last = [], 0
    for a, b in pauses(x):
        if b - a <= n:
            continue
        head = x[last:a + n // 2].astype(np.float64)
        tail_start = b - (n - n // 2)
        y.append(head[:-k])
        w = np.linspace(0, np.pi / 2, k)
        y.append(head[-k:] * np.cos(w) + x[tail_start:tail_start + k] * np.sin(w))
        last = tail_start + k
    y.append(x[last:].astype(np.float64))
    return np.concatenate(y).astype(np.float32)


def longest_pause(x):
    """Length (s) of the longest internal pause (see pauses())."""
    return max([(b - a) / SR24 for a, b in pauses(x)], default=0.0)


class Lines:
    def __init__(self, cfg):
        self.cfg = cfg
        self.tts = MA.TTS()
        self.rec = None

    def base(self, b, speed, keep=None):
        """The raw TTS line (24 kHz, before any fx): TTS_FIX applied, its longest pause shrunk to `keep` s."""
        fix = self.cfg.TTS_FIX.get(b['id'], {})
        voice = self.cfg.VOICES[b['voice']][0]
        x = self.tts.say(fix.get('text', b['narration']), voice, speed, lead=fix.get('lead'), phonemes=fix.get('phonemes'))
        if keep is not None:  # every internal pause down to `keep` s (D3)
            x = shrink_pauses(x, keep)
        return x

    def fx(self, x, chain, semis, whisper=0.0):
        y = pitch(x, semis)
        if whisper:
            y = MA.whisper(y, whisper)
        if chain:
            y = MA.ffmpeg_filter(y, SR24, self.cfg.FX[chain])
            drive = getattr(self.cfg, 'SATURATE', {}).get(chain)
            if drive:
                pk = np.abs(y).max() + 1e-9
                y = (np.tanh(drive * y / pk) / np.tanh(drive) * pk).astype(np.float32)
        return y

    def processed(self, b, speed, keep, whisper=0.0):
        _, _, chain, semis = self.cfg.VOICES[b['voice']]
        raw = self.base(b, speed, keep)
        return raw, self.fx(raw, chain, semis, whisper)

    def length(self, b, speed, keep):
        _, y = self.processed(b, speed, keep)
        return len(MA.trim_clip(y)[0]) / SR24

    def heard_all(self, y, text, sr=SR24):
        """Does the offline recognizer hear every script word of this line?"""
        import align_words as AW
        import difflib
        if self.rec is None:
            self.rec = AW.recognizer()
        heard, _ = AW.asr_words(self.rec, np.asarray(y, np.float32), sr)
        sn, hn = [AW.norm(w) for w in text.split()], [AW.norm(w) for w in heard.split()]
        sn, hn = [SPELLING.get(w, w).replace("'", '') for w in sn], [SPELLING.get(w, w).replace("'", '') for w in hn]
        sn, hn = [w for w in sn if w], [w for w in hn if w]
        got = sum(n for _, _, n in difflib.SequenceMatcher(None, sn, hn, autojunk=False).get_matching_blocks())
        return got == len(sn), heard


def fit_line(cfg, L, b, slot, notes):
    """The slowest delivery of beat b's line that fits `slot` seconds (D2/D3): the base speed; else its internal pauses
    shrunk (to no less than 0.08 s) if the recognizer still hears the line as well as without; else the slowest speed
    up to 1.35 that fits (threat voices never). Returns (speed, keep, length)."""
    base_speed = cfg.VOICES[b['voice']][1]
    fix = cfg.TTS_FIX.get(b['id'], {})
    speed, keep = fix.get('speed', base_speed), fix.get('pauses')
    Lx = L.length(b, speed, keep)
    if Lx <= slot:
        return speed, keep, Lx
    threat = b['voice'] in cfg.THREAT
    p = longest_pause(L.base(b, speed))
    if keep is None and p > 0.08:
        k = round(max(0.08, p - (Lx - slot) - 0.005), 3)
        Lk = L.length(b, speed, k)
        w = 0.2 if cfg.WHISPER.get(b['id']) else 0.0  # a whispered line has to survive the lightest whisper too
        ok_k = L.heard_all(L.processed(b, speed, k, whisper=w)[1], b['narration'])[0]
        ok_0 = L.heard_all(L.processed(b, speed, None, whisper=w)[1], b['narration'])[0]
        if ok_k or not ok_0:
            keep, Lx = k, Lk
            notes.append(f'pauses <= {k:.2f} s (longest was {p:.2f})')
        else:
            notes.append(f'pause not shrunk (the recognizer lost a word at {k:.2f} s)')
    if Lx > slot and not threat and 'speed' not in fix:
        lo, hi = speed, SPEED_CAP
        if L.length(b, hi, keep) > slot:
            notes.append(f'does not fit its slot even at {SPEED_CAP}')
            speed = hi
        else:
            for _ in range(6):
                mid = round((lo + hi) / 2, 3)
                if L.length(b, mid, keep) > slot:
                    lo = mid
                else:
                    hi = mid
            speed = hi
        Lx = L.length(b, speed, keep)
        notes.append(f'speed {base_speed} -> {speed}')
    return speed, keep, Lx


def solve(cfg, L, beats):
    """Choose each spoken line's delivery and every beat's length. Returns {beat id: info}.

    A. Each line is fitted into its approved slot (fit_line): the target beat (never longer than 2.8 words/s, or 1.5 s
       for the hook) minus GAP_NOMINAL. Its beat may then be anything from the line plus GAP_NOMINAL (so it ends
       >= 0.1 s before the cut) to the line plus the top of its gap rule (0.16 s; 0.8 s before a punchline or reveal),
       never over 3.7 words/s. Where the gap rule and a hard rule disagree, the hard rule wins.
    B. Inside those ranges, the beat lengths that keep the largest move of any beat's start (from its approved start)
       as small as possible, with the runtime in the RUNTIME window (an exact min-max solve, in centiseconds)."""
    out = {}
    spoken_ids = [b['id'] for b in beats if b['voice']]
    for i, b in enumerate(beats):
        T = b['target_dur']
        if not b['voice']:
            lo, hi = cfg.SOUND_BEATS.get(b['id'], (T, T))
            prev = out.get(beats[i - 1]['id']) if i else None
            if prev and prev['kind'] != 'sound' and not b.get('freeze'):  # D3: 1.4-2.1 s of voice gap across it
                tail = prev['range'][0] - prev['line'] - LINE_LEAD
                glo, ghi = 1.4 - tail - LINE_LEAD, 2.1 - tail - LINE_LEAD
                if max(lo, glo) <= min(hi, ghi):
                    lo, hi = max(lo, glo), min(hi, ghi)
            out[b['id']] = {'target': T, 'kind': 'sound', 'range': (round(lo, 3), round(hi, 3))}
            continue
        nxt = beats[i + 1] if i + 1 < len(beats) else None
        is_cta = b['id'] == spoken_ids[-1] and b.get('freeze')
        n = n_words(b['narration'])
        if is_cta:
            g = (LINE_MARGIN, 9.0)
        elif nxt is not None and nxt['voice']:
            g = cfg.PRE_PUNCH.get(b['id'], cfg.GAP)
        else:  # a sound-only beat or the freeze follows: the gap runs across that beat (checked there)
            g = cfg.PRE_PUNCH.get(b['id'], (cfg.GAP_NOMINAL, 0.30))
        g_min = g[0] if (is_cta or b['id'] in cfg.PRE_PUNCH) else max(g[0], cfg.GAP_NOMINAL)
        dmax = cfg.CTA[1] if is_cta else n / WPS_MIN
        if i == 0:
            dmax = min(dmax, HOOK_MAX)
        dmin = cfg.CTA[0] if is_cta else n / WPS_MAX
        notes = []
        slot = min(T, dmax) - (LINE_MARGIN if is_cta else cfg.GAP_NOMINAL)
        if b['voice'] in cfg.THREAT:
            slot = max(slot, dmax - max(g[0], LINE_MARGIN))
        speed, keep, Lx = fit_line(cfg, L, b, slot, notes)
        if Lx + LINE_MARGIN > dmax:
            notes.append(f'LINE TOO LONG: {Lx:.2f} s for a {dmax:.2f} s beat')
        hard = (max(Lx + LINE_MARGIN, dmin), max(dmax, Lx + LINE_MARGIN))
        want = (Lx + g_min, Lx + g[1])
        lo, hi = max(hard[0], want[0]), min(hard[1], want[1])
        if lo > hi:  # the gap rule and a hard rule disagree: the hard rule wins, as near the gap rule as it allows
            x = min(max(want[0], hard[0]), hard[1])
            lo = hi = x
            notes.append(f'gap after {x - Lx:.2f} s (gap rule {g[0]:.2f}-{g[1]:.2f}; held there by the {WPS_MAX} w/s limit)'
                         if x > want[1] else f'gap after {x - Lx:.2f} s (short of the gap rule: the beat cannot be longer)')
        out[b['id']] = {'target': T, 'kind': 'cta' if is_cta else 'line', 'speed': speed, 'keep': keep, 'line': round(Lx, 3),
                        'range': (round(lo, 3), round(hi, 3)), 'gap_rule': g, 'notes': notes, 'words': n,
                        'hard': (round(dmin, 4), round(dmax, 4))}
    # B. min-max move solve over the ranges (centiseconds)
    ids = [b['id'] for b in beats]
    # rounded inward to whole centiseconds, never past a hard limit (3.7 / 2.8 words/s, the hook, the CTA window)
    hard = [(math.ceil(out[k].get('hard', out[k]['range'])[0] * 100 - 1e-6),
             math.floor(out[k].get('hard', out[k]['range'])[1] * 100 + 1e-6)) for k in ids]
    lo_c = [min(max(math.ceil(out[k]['range'][0] * 100 - 1e-6), hard[i][0]), hard[i][1]) for i, k in enumerate(ids)]
    hi_c = [max(min(math.floor(out[k]['range'][1] * 100 + 1e-6), hard[i][1]), lo_c[i]) for i, k in enumerate(ids)]
    ts = [0]
    for b in beats:
        ts.append(ts[-1] + round(b['target_dur'] * 100))
    rt = (round(cfg.RUNTIME[0] * 100), round(cfg.RUNTIME[1] * 100))

    def reach(M):
        R = [(0, 0)]
        for k in range(len(ids)):
            a, c = R[-1][0] + lo_c[k], R[-1][1] + hi_c[k]
            a, c = max(a, ts[k + 1] - M), min(c, ts[k + 1] + M)
            if k == len(ids) - 1:
                a, c = max(a, rt[0]), min(c, rt[1])
            if a > c:
                return None
            R.append((a, c))
        return R

    M = next(m for m in range(0, 1000) if reach(m) is not None)
    R = reach(M)
    S = [0] * (len(ids) + 1)
    S[-1] = min(max(ts[-1], R[-1][0]), R[-1][1])
    for k in range(len(ids) - 1, 0, -1):  # backwards: each start as near its target as the next one allows
        a, c = max(R[k][0], S[k + 1] - hi_c[k]), min(R[k][1], S[k + 1] - lo_c[k])
        S[k] = min(max(ts[k], a), c)
    for k, bid in enumerate(ids):
        out[bid]['dur'] = (S[k + 1] - S[k]) / 100
    out['_max_move'] = M / 100
    return out


def clean48(x24, gain_db=0.0):
    """The D3 chain at 48 kHz: one resample, 75 Hz high-pass, compression 4 dB over the active RMS, -16.2 LUFS with a
    -5 dBTP true-peak limiter (repeated), then the clip fades."""
    y = SD.minphase(SD.resample_2x(x24), SD.hp(75, 2))
    y = SD.compress(y, SD.active_rms_db(y) + 4.0)
    for _ in range(4):
        y = y * SD.undb(SD.VOICE_LUFS - SD.line_lufs(y))
        y, _ = SD.true_peak_limit(y, SD.VOICE_PEAK, release=0.05)
    if gain_db:
        y, _ = SD.true_peak_limit(y * SD.undb(gain_db), SD.VOICE_PEAK + gain_db, release=0.05)
    return SD.fades(y, a=SD.CLIP_FADE_IN, r=SD.CLIP_FADE_OUT)


def add_hiss(y, db, seed):
    rng = np.random.default_rng(seed)
    h = SD.minphase(rng.standard_normal(len(y)), SD.bp(300, 3400, 2))
    h = h / (np.sqrt(np.mean(h ** 2)) + 1e-12) * SD.undb(db)
    return SD.fades(y + h, a=SD.CLIP_FADE_IN, r=SD.CLIP_FADE_OUT)


def chart(path, beats, manifest, lines_dir, total):
    """A picture of the voice track on the beats: target vs measured beat lengths, then every line's loudness
    envelope (20 ms RMS) in its speaker's caption colour; a sync layer is drawn under the axis."""
    from PIL import Image, ImageDraw, ImageFont
    W, Hh, pad = 2400, 980, 60
    im = Image.new('RGB', (W, Hh), (14, 16, 24))
    d = ImageDraw.Draw(im)
    f, fs = ImageFont.truetype(MA.FONT_UI, 22), ImageFont.truetype(MA.FONT_UI, 17)
    X = lambda t: pad + (W - 2 * pad) * t / total
    colours = {'NARRATOR': (235, 235, 235), 'BRODY': (61, 255, 110), 'DOOR-MILO': (181, 140, 255),
               'INSIDE-MILO': (255, 70, 70), 'PHONE-MOM': (127, 184, 255), 'INSIDE-MOM': (255, 70, 70)}
    d.text((pad, 14), f'Voice track, {total:.2f} s. Row 1: the approved target beats. Row 2: the beats as measured from '
                      f'the voices (red = sound only; yellow = moved > 0.1 s).', font=f, fill=(230, 230, 230))
    d.text((pad, 44), 'Below: each line\'s loudness (20 ms RMS, dB) in its caption colour; the closet\'s copy of Mom (B23) '
                      'is drawn under the line.', font=f, fill=(170, 170, 180))
    for b in beats:
        x0, x1 = X(b['target_start']), X(b['target_start'] + b['target_dur'])
        d.rectangle([x0, 90, x1, 140], outline=(110, 110, 120), fill=(40, 42, 52))
        d.text((x0 + 4, 96), b['id'][1:], font=fs, fill=(170, 170, 180))
        x0, x1 = X(b['start']), X(b['end'])
        d.rectangle([x0, 160, x1, 240], outline=(200, 200, 210), fill=(60, 64, 80) if b['voice'] else (110, 40, 40))
        d.text((x0 + 4, 166), b['id'][1:], font=fs, fill=(255, 255, 255))
        mv = b['start'] - b['target_start']
        if abs(mv) > 0.1:
            d.text((x0 + 4, 204), f'{mv:+.2f}', font=fs, fill=(255, 210, 0))
    mid, amp, floor_db = 590, 250, 40.0
    d.line([pad, mid, W - pad, mid], fill=(50, 50, 60))
    for m in manifest:
        y, _ = sf.read(lines_dir / m['file'], dtype='float64')
        k = int(0.02 * SR48)
        n = len(y) // k
        rms = np.sqrt((y[:n * k].reshape(n, k) ** 2).mean(1) + 1e-12)
        h = np.clip((20 * np.log10(rms) + floor_db + 5) / floor_db, 0, 1) * amp  # -5 dBFS RMS reaches the edge
        sync = 'sync_of' in m
        col = colours.get(m['speaker'], (200, 200, 200))
        for q, v in enumerate(h):
            x = X(m['t0'] + (q + 0.5) * 0.02)
            if sync:
                d.line([x, mid + 4, x, mid + 4 + v * 0.9], fill=col)
            else:
                d.line([x, mid - v, x, mid + (0 if m['beat'] in {mm['beat'] for mm in manifest if 'sync_of' in mm} else v)], fill=col)
    yl = Hh - 50
    for i, (s_, c) in enumerate(colours.items()):
        d.rectangle([pad + i * 360, yl, pad + i * 360 + 24, yl + 24], fill=c)
        d.text((pad + i * 360 + 32, yl), s_ + (' (sync, under the line)' if s_ == 'INSIDE-MOM' else ''), font=fs, fill=(220, 220, 220))
    im.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('episode_dir')
    ap.add_argument('--no-asr', action='store_true', help='skip the whisper-share search (use 0.3)')
    a = ap.parse_args()
    ep = Path(a.episode_dir)
    cfg = load_config(ep)
    data = json.loads((ep / 'beats.json').read_text())
    beats = data['beats']
    for b in beats:
        b.setdefault('target_dur', round(b['end'] - b['start'], 3))
    L = Lines(cfg)
    plan = solve(cfg, L, beats)
    max_move = plan.pop('_max_move')

    t = 0.0
    for b in beats:  # the measured timeline
        b['target_start'] = round(sum(x['target_dur'] for x in beats[:beats.index(b)]), 3)
        b['start'] = round(t, 3)
        t += plan[b['id']]['dur']
        b['end'] = round(t, 3)
    total = round(t, 3)

    lines_dir = ep / 'audio' / 'lines'
    lines_dir.mkdir(parents=True, exist_ok=True)
    for f in lines_dir.glob('*.wav'):
        f.unlink()
    track = np.zeros(int((total + 1) * SR48))
    manifest, placed, report = [], [], []
    for b in beats:
        p = plan[b['id']]
        if not b['voice']:
            report.append(f"{b['id']} {'(sound only)':38s} {p['dur']:.2f} s (target {p['target']:.2f})")
            continue
        spk = b['voice']
        share = cfg.WHISPER.get(b['id'], 0.0)
        heard = ''
        if share == 'auto':
            share, chosen = 0.0, None
            for s in (WHISPER_SHARES if not a.no_asr else (0.3,)):
                _, y = L.processed(b, p['speed'], p['keep'], whisper=s)
                y = clean48(MA.clip_fades(MA.trim_clip(y)[0]))  # judged on the clip exactly as it will be mixed
                ok, heard = L.heard_all(y, b['narration'], sr=SR48) if not a.no_asr else (True, '')
                if ok:
                    chosen = s
                    break
            share = chosen if chosen is not None else 0.0
            if chosen is None:
                p['notes'].append('whisper: no share keeps every word audible to the recognizer; dry line used')
        raw, y = L.processed(b, p['speed'], p['keep'], whisper=share)
        clip, lead = MA.trim_clip(y)
        t0 = b['start'] + LINE_LEAD + lead
        end = b['end'] - 0.01
        if t0 + len(clip) / SR24 > end:  # a reverb tail past the beat: fade it out inside the beat (D3)
            nn, k = int((end - t0) * SR24), int(0.05 * SR24)
            clip = clip[:nn].copy()
            clip[-k:] *= np.linspace(1, 0, k, dtype=np.float32)
            p['notes'].append('tail faded inside the beat')
        clip = MA.clip_fades(clip)
        y48 = clean48(clip)
        hiss = getattr(cfg, 'HISS_DB', {}).get(cfg.VOICES[spk][2])
        if hiss is not None:
            y48 = add_hiss(y48, hiss, len(y48))
        f = f"{b['id']}_{spk}.wav"
        sf.write(lines_dir / f, y48.astype(np.float32), SR48, subtype='PCM_24')
        i0 = int(round(t0 * SR48))
        track[i0:i0 + len(y48)] += y48
        t1 = t0 + len(y48) / SR48
        manifest.append({'beat': b['id'], 'speaker': spk, 'file': f, 't0': round(t0, 4), 't1': round(t1, 4), 'text': b['narration'],
                         'gain_db': 0.0})
        placed.append((t0, t1, spk))
        p.update({'whisper': share, 't0': round(t0, 3), 't1': round(t1, 3), 'clip': round(t1 - t0, 3)})
        if b['id'] in getattr(cfg, 'SYNC', {}):  # the same clip, another treatment, sample-aligned
            sspk, chain, semis, gdb = cfg.SYNC[b['id']]
            z = L.fx(raw, chain, semis)
            i_lead = int(round(lead * SR24))
            z = MA.clip_fades(z[i_lead:i_lead + len(clip)])
            z48 = clean48(z, gain_db=gdb)
            fs_ = f"{b['id']}_{sspk}.wav"
            sf.write(lines_dir / fs_, z48.astype(np.float32), SR48, subtype='PCM_24')
            track[i0:i0 + len(z48)] += z48
            manifest.append({'beat': b['id'], 'speaker': sspk, 'file': fs_, 't0': round(t0, 4), 't1': round(t0 + len(z48) / SR48, 4),
                             'text': b['narration'], 'gain_db': gdb, 'sync_of': spk})
            p['sync'] = f'{sspk} ({chain}, {semis:+d} st, {gdb:+.1f} dB), same clip'
        gap_after = None
        nxt = beats[beats.index(b) + 1] if beats.index(b) + 1 < len(beats) else None
        if nxt is not None and nxt['voice']:
            gap_after = round((nxt['start'] + LINE_LEAD) - t1, 3)
        p['gap_after'] = gap_after
        report.append(f"{b['id']} {spk:11s} {cfg.VOICES[spk][0]} x{p['speed']:.3f}"
                      + (f" whisper {share:.2f}" if share else '') + f"  line {t1 - t0:.2f} s in {p['dur']:.2f} s "
                      f"(target {p['target']:.2f}, {p['words'] / p['dur']:.2f} w/s)"
                      + (f", gap after {gap_after:.2f}" if gap_after is not None else '')
                      + (f"  [{'; '.join(p['notes'])}]" if p['notes'] else ''))
    (lines_dir / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    sf.write(ep / 'audio' / 'voice-track.wav', track[:int(total * SR48)].astype(np.float32), SR48, subtype='PCM_24')
    timing = {'runtime': total, 'beats': {b['id']: {**plan[b['id']], 'start': b['start'], 'end': b['end'],
                                                     'target_start': b['target_start'], 'moved': round(b['start'] - b['target_start'], 3)}
                                          for b in beats}}
    for v in timing['beats'].values():
        v['range'] = list(v['range'])
        if 'hard' in v:
            v['hard'] = list(v['hard'])
        if 'gap_rule' in v:
            v['gap_rule'] = list(v['gap_rule'])
    (ep / 'audio' / 'timing.json').write_text(json.dumps(timing, indent=1))
    chart(ep / 'audio' / 'voice-timeline.png', beats, manifest, lines_dir, total)
    # checks
    lufs = [SD.line_lufs(sf.read(lines_dir / m['file'], dtype='float32')[0]) - m['gain_db'] for m in manifest]
    speeds = {}
    for b in beats:
        if b['voice']:
            speeds.setdefault(b['voice'], []).append(plan[b['id']]['speed'])
    print('\n'.join(report))
    print(f"runtime {total:.2f} s (target {sum(b['target_dur'] for b in beats):.2f} s); largest beat move {max_move:.2f} s")
    print('line loudness: ' + ', '.join(f'{x:.2f}' for x in lufs) + f' LUFS (spread {max(lufs) - min(lufs):.2f} dB)')
    print('speed ranges: ' + ', '.join(f'{k} {min(v):.2f}-{max(v):.2f}' for k, v in speeds.items()))
    moved = [(b['id'], b['start'] - b['target_start']) for b in beats if abs(b['start'] - b['target_start']) > 0.3]
    print('beats moved more than 0.3 s: ' + (', '.join(f'{k} {v:+.2f} s' for k, v in moved) or 'none'))
    tight = []
    for b in beats:
        p = plan[b['id']]
        if b['voice'] and b['end'] - p['t1'] < 0.1:
            tight.append(f"{b['id']} ends {b['end'] - p['t1']:.3f} s before the cut")
    print('lines ending < 0.1 s before the next cut: ' + ('; '.join(tight) or 'none'))
    across = []
    for i, b in enumerate(beats[1:-1], 1):
        if not b['voice'] and beats[i - 1]['voice'] and beats[i + 1]['voice']:
            g = plan[beats[i + 1]['id']]['t0'] - plan[beats[i - 1]['id']]['t1']
            across.append(f"{beats[i - 1]['id']}->{beats[i + 1]['id']} across {b['id']}: {g:.2f} s")
    print('voice gaps across sound-only beats (D3: 1.4-2.1 s; about 0.6 s around the freeze): ' + '; '.join(across))


if __name__ == '__main__':
    main()
