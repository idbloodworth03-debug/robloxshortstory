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

Fixed-speed mode (Part 2 on, the creator's direction: one voice, one speed, one level per character): when the
episode's voices.py sets MODE = 'fixed_sentences', main_fixed() runs instead of the fitting above. Each sentence is
its own clip at its speaker's one speed (no fitting, no whisper, no pitch), a copy is the copied speaker's exact clip
plus the wall muffle, and the beats are laid out from the measured clips (lead + clip + GAP + clip ... + tail). See
the 'fixed-speed mode' section below. Configs without MODE (Part 1's and Part 2 v1's) run exactly as before.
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


# ============================================================================ fixed-speed mode (Part 2 on)
# The creator's direction from Part 2 on (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON"): one voice, one
# speed and one level per character, for every line. No whisper, no pitch shift, no per-line speed, no fitting. Each
# SENTENCE is its own clip, rendered at its speaker's one speed; a copy is the copied speaker's exact clip plus the wall
# muffle. The beats are laid out from the measured clips exactly as data.py scripts them: lead + clip + GAP + clip ...
# + tail (a beat's own 'gaps', one per pair of sentences, replace GAP where data.py sets them). Selected by
# MODE = 'fixed_sentences' in <ep>/src/voices.py; a config without MODE runs the fitting mode above, unchanged.
# Mixed speakers in one beat (Part 3 v3 on): a beat may carry 'speakers', one speaker per sentence (beats.json); each
# sentence is then rendered, named (<beat>_<its speaker>_s<n>.wav), placed (its speaker's PAN_SPEAKER) and listed as
# its own speaker. A beat without 'speakers' is all its 'voice', exactly as before.
# --place-only re-places the finished clips without rendering anything: each clip file stays as it is, and its
# samples are moved, exactly as they sit in the current audio/voice-track.wav, from its current place (the current
# manifest t0) to its new one, so every clip keeps its samples bit for bit (a re-sum of the 24-bit files would round
# the panned copies differently by 1-2 LSB). Each clip's 'heard' (the recognizer on the clip alone) is kept from the
# manifest; the word times, the whole-beat recognizer check, the cuts, timing.json and the chart are redone.
#
# Config (see series/dont-open-the-door/ep02/src/voices.py): VOICES {speaker: (kokoro, speed, fx)}, COPIES {copy:
# copied speaker}, FX, MUFFLE, PAN_BY_SOURCE, PAN_SPEAKER, REUSE, TTS_FIX {'<beat>_s<n>': {lead|text|phonemes}},
# APPROVED_DUR, RUNTIME_MAX, CUTS.
# Inputs: <ep>/beats.json (voice, narration, sentences, lead, tail, gaps, hold, source, shots per beat;
# gap_between_sentences).
# Writes: audio/lines/<beat>_<speaker>_s<n>.wav (48 kHz 24-bit mono, exactly as mixed) + manifest.json,
# audio/voice-track.wav (48 kHz 24-bit stereo, the copies panned), audio/voice-track-preview.mp3,
# audio/voice-timeline.png, audio/word_times.json (align_words.align on every clip), audio/timing.json; with
# --update-data, each beat's dur= and clips=[...] in <ep>/src/data.py.
LAST_LEVEL = {}  # clean48_fixed's last clip: the limiter's largest gain reduction (dB) and the loudness
LEVEL_TOL = 0.01  # LU: every clip lands within this of VOICE_LUFS (so all of them sit well within D3's 0.1 dB)
# the recognizer writes some compounds as two words: the same word ('snacksprint': Part 4's made-up delivery app)
HEARD_AS_ONE = {('peep', 'hole'): 'peephole', ('snack', 'sprint'): 'snacksprint'}


def split_sentences(text):
    """The sentences of a line, split as the episode's build.py splits them (one clip each)."""
    return [s for s in re.split(r'(?<=[.?!])\s+', text.strip()) if s]


def bus_meter(y, gains=(1.0, 1.0)):
    """(integrated LUFS, true peak dBTP) of a mono clip as it plays on the stereo bus, the mono copied to L and R with
    these gains (L = R = 1: D3's 'as it plays on the stereo bus'), padded with 0.5 s of silence like SD.line_lufs.
    Read from ffmpeg's ebur128 per-frame metadata (0.001 LU resolution; the summary SD.ebur128 reads is rounded to
    0.1, too coarse to hold every clip within 0.1 dB)."""
    import subprocess
    z = np.concatenate([np.asarray(y, float), np.zeros(int(0.5 * SR48))])
    st = np.stack([z * gains[0], z * gains[1]], 1).astype(np.float32)
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(SR48), '-ac', '2', '-i', '-',
                        '-af', 'ebur128=metadata=1:peak=true,ametadata=print', '-f', 'null', '-'],
                       input=st.tobytes(), capture_output=True, check=True)
    err = p.stderr.decode()
    I = [float(v) for v in re.findall(r'lavfi\.r128\.I=(-?[\d.]+|-inf)', err)]
    tp = [float(v) for v in re.findall(r'lavfi\.r128\.true_peak=([\d.]+)', err)]
    return I[-1], 20 * math.log10(max(max(tp), 1e-9))


def pan_gains(p):
    """Equal-power pan that keeps the loudness on the stereo bus: L = R = 1 at the centre, gL^2 + gR^2 = 2."""
    th = (p + 1) * np.pi / 4
    return np.sqrt(2) * np.array([np.cos(th), np.sin(th)])


def speech_lufs(y, fill=3.0):
    """A clip's loudness on the stereo bus (BS.1770 integrated, L = R, by bus_meter) measured on the clip repeated
    back to back to fill `fill` s, so that every 400 ms block holds the clip's own sound. For a clip longer than about
    1.2 s this reads the same as SD.line_lufs (within about 0.1 LU); for a one-word clip SD.line_lufs's blocks are part
    silence (its 0.5 s pad) and read it up to 1.4 LU low, and normalizing to that takes 13-15 dB of limiting ('Bro.')."""
    y = np.asarray(y, float)
    return bus_meter(np.tile(y, int(math.ceil(fill * SR48 / len(y)))))[0]


def clean48_fixed(x24, pan=0.0):
    """clean48's D3 chain, with its level stage made exact: one resample (24 -> 48 kHz), the 75 Hz high-pass, the
    compression of only the syllables 4 dB over the line's active RMS (3:1, 6 dB knee, 4 ms attack, 80 ms release),
    then ONE gain into ONE true-peak limiter pass (-5 dBTP) and the clip fades, the gain found by bisection so the
    finished clip plays at VOICE_LUFS on the stereo bus (speech_lufs) to within LEVEL_TOL. (clean48's four gain +
    limiter rounds leave a one-word clip like 'Bro.' 0.5 LU short: each round's limiter takes most of its gain back.)
    A panned clip is limited so its LOUDER channel stays at -5 dBTP; its loudness on the bus is the same as a centred
    one's. LAST_LEVEL gets the limiter's largest gain reduction."""
    z = SD.minphase(SD.resample_2x(x24), SD.hp(75, 2))
    z = SD.compress(z, SD.active_rms_db(z) + 4.0)
    ceiling = SD.VOICE_PEAK - 20 * math.log10(max(pan_gains(pan)))

    def finish(g):
        y, gr = SD.true_peak_limit(z * SD.undb(g), ceiling - 0.02, release=0.05)  # 0.02 dB for the 24-bit write
        return SD.fades(y, a=SD.CLIP_FADE_IN, r=SD.CLIP_FADE_OUT), gr

    lo = SD.VOICE_LUFS - speech_lufs(SD.fades(z, a=SD.CLIP_FADE_IN, r=SD.CLIP_FADE_OUT))  # unlimited: on target
    y, gr = finish(lo)  # the limiter can only take loudness away, so lo is the least gain
    I, hi = speech_lufs(y), lo + 14.0
    for _ in range(30):
        if abs(I - SD.VOICE_LUFS) <= LEVEL_TOL:
            break
        g = (lo + hi) / 2
        y, gr = finish(g)
        I = speech_lufs(y)
        if I < SD.VOICE_LUFS:
            lo = g
        else:
            hi = g
    LAST_LEVEL.clear()
    LAST_LEVEL.update(limiter_db=round(-gr, 2), lufs=round(I, 3))
    return y


def heard_every_word(L, y, text, sr):
    """(every script word heard?, what the recognizer heard): Lines.heard_all, with the recognizer's two-word
    spellings of one word (HEARD_AS_ONE) joined first."""
    import align_words as AW
    import difflib
    if L.rec is None:
        L.rec = AW.recognizer()
    heard, _ = AW.asr_words(L.rec, np.asarray(y, np.float32), sr)
    hn = [SPELLING.get(AW.norm(w), AW.norm(w)).replace("'", '') for w in heard.split()]
    i, out = 0, []
    while i < len(hn):
        if tuple(hn[i:i + 2]) in HEARD_AS_ONE:
            out.append(HEARD_AS_ONE[tuple(hn[i:i + 2])])
            i += 2
        else:
            out.append(hn[i])
            i += 1
    sn = [SPELLING.get(AW.norm(w), AW.norm(w)).replace("'", '') for w in text.split()]
    sn, out = [w for w in sn if w], [w for w in out if w]
    got = sum(n for _, _, n in difflib.SequenceMatcher(None, sn, out, autojunk=False).get_matching_blocks())
    return got == len(sn), heard


def fixed_clip(L, cfg, speaker, text, key, pan=0.0):
    """One sentence clip at 48 kHz, finished. The copied speaker's exact render (TTS_FIX applied, its fx chain, its
    trim points), then for a copy the muffle on the whole render cut at those same trim points, the clip fades and the
    D3 chain (clean48_fixed). Returns (clip, info)."""
    src = cfg.COPIES.get(speaker, speaker)
    voice, speed, chain = cfg.VOICES[src]
    fix = {k: v for k, v in cfg.TTS_FIX.get(key, {}).items() if k in ('lead', 'text', 'phonemes')}
    say = fix.get('text', text)
    raw = L.tts.say(say, voice, speed, lead=fix.get('lead'), phonemes=fix.get('phonemes'))
    y = MA.ffmpeg_filter(raw, SR24, cfg.FX[chain]) if chain else raw
    clip, lead = MA.trim_clip(y)  # the trim is found on the un-muffled signal: a copy is the speaker's exact clip
    if speaker in cfg.COPIES:
        i0 = int(round(lead * SR24))
        clip = MA.ffmpeg_filter(y, SR24, cfg.MUFFLE)[i0:i0 + len(clip)]
    y48 = clean48_fixed(MA.clip_fades(clip), pan)
    limiter_db = LAST_LEVEL['limiter_db']
    fx = [cfg.FX[chain]] if chain else []
    if speaker in cfg.COPIES:
        fx.append(cfg.MUFFLE)
    info = {'kokoro': voice, 'speed': speed, 'fx': ','.join(fx) or 'none', 'copies': cfg.COPIES.get(speaker),
            'tts_text': say if not fix.get('phonemes') else None, 'tts_lead': fix.get('lead'),
            'tts_phonemes': fix.get('phonemes'), 'limiter_db': limiter_db}
    return y48.astype(np.float32), info


def clip_pan(cfg, b, speaker=None):
    """Where a beat's voice sits in the voice track: a copy by where it comes from (PAN_BY_SOURCE), else its speaker.
    `speaker` = one sentence's own speaker in a mixed beat (speakers_of); None = the beat's voice, as before."""
    spk = speaker or b['voice']
    if spk in cfg.COPIES:
        return next(p for key, p in cfg.PAN_BY_SOURCE if key in (b.get('source') or ''))
    return cfg.PAN_SPEAKER.get(spk, 0.0)


def speakers_of(b):
    """Each sentence's speaker: the beat's own 'speakers' (one per sentence; a beat with mixed speakers), else its
    voice for every sentence (every beat before Part 3 v3)."""
    n = len(b['sentences']) if b['voice'] else 0
    s = list(b.get('speakers') or [b['voice']] * n)
    assert len(s) == n, (b['id'], 'one speaker per sentence', s)
    return s


def update_data_py(path, durs, clips):
    """Write each beat's measured dur= and clips=[...] into data.py's BEATS (in order; nothing else is touched)."""
    src = path.read_text()
    a = src.index('\nBEATS = [')
    b = src.index('\n]\n', a)
    block = src[a:b]
    parts = re.split(r'(?=\n    dict\()', block)
    head, entries = parts[0], parts[1:]
    if len(entries) != len(durs):
        raise SystemExit(f'data.py has {len(entries)} beats in BEATS, the measure has {len(durs)}')
    out = []
    for e, d, c in zip(entries, durs, clips):
        e, n1 = re.subn(r'\bdur=[0-9.]+', f'dur={d:.2f}', e, count=1)
        e, n2 = re.subn(r'\bclips=\[[^\]]*\]', 'clips=[' + ', '.join(f'{x:.2f}' for x in c) + ']', e, count=1)
        if n1 != 1 or n2 != 1:
            raise SystemExit('data.py: a beat without exactly one dur= and one clips=[...]')
        out.append(e)
    path.write_text(src[:a] + head + ''.join(out) + src[b:])


def chart_fixed(path, beats, manifest, lines_dir, total, approved, cuts=None, story='story v2'):
    """A readable picture of the voice track: the approved beats, the measured beats (with how far each start moved),
    each sentence clip as a labelled box, and every clip's loudness envelope, in the speakers' caption colours."""
    from PIL import Image, ImageDraw, ImageFont
    W, Hh, pad = 3000, 1120, 70
    bg, ink, ink2, grid = (14, 16, 24), (232, 232, 236), (160, 162, 176), (44, 46, 58)
    im = Image.new('RGB', (W, Hh), bg)
    d = ImageDraw.Draw(im)
    f = lambda s: ImageFont.truetype(MA.FONT_UI, s)
    F28, F22, F18, F16 = f(28), f(22), f(18), f(16)
    X = lambda t: pad + (W - 2 * pad) * t / total
    col = {'NARRATOR': (235, 235, 235), 'BRODY': (61, 255, 110), 'GUEST-MILO': (181, 140, 255),
           'GUEST-BRODY': (181, 140, 255), 'MILO': (255, 214, 120),
           'GUEST-DRIVER': (181, 140, 255), 'DRIVER': (120, 200, 255)}  # (Part 4 on: the driver and his copy)
    short = {'NARRATOR': 'N', 'BRODY': 'BR', 'GUEST-MILO': 'G-M', 'GUEST-BRODY': 'G-B', 'MILO': 'MO',
             'GUEST-DRIVER': 'G-D', 'DRIVER': 'DR'}
    # MILO = Milo out loud in the scene (Part 3 on): the narrator's exact render, placed where he stands
    d.text((pad, 16), f'Voice track: {total:.2f} s, {len(manifest)} sentence clips in {len(beats)} beats', font=F28, fill=ink)
    d.text((pad, 54), f'Row 1: approved beats ({story}, pre-measured). Row 2: beats as measured from the clips '
                      '(yellow: start moved). Row 3: each sentence clip. Below: each clip\'s loudness (20 ms RMS).',
           font=F18, fill=ink2)
    for s in range(0, int(total) + 1):  # time grid
        x = X(s)
        d.line([x, 96, x, Hh - 90], fill=grid if s % 5 else (70, 72, 88))
        if s % 5 == 0:
            d.text((x - 8, Hh - 84), f'{s}', font=F18, fill=ink2)
    d.text((W - pad - 60, Hh - 84), 'sec', font=F18, fill=ink2)
    ta = 0.0
    for b in beats:
        x0, x1 = X(ta), X(ta + approved[b['id']])
        d.rectangle([x0 + 1, 100, x1 - 1, 150], outline=(100, 102, 116), fill=(34, 36, 46))
        d.text((x0 + 5, 106), b['id'], font=F18, fill=ink2)
        ta += approved[b['id']]
        x0, x1 = X(b['start']), X(b['end'])
        d.rectangle([x0 + 1, 166, x1 - 1, 246], outline=(200, 200, 212), fill=(56, 60, 78))
        d.text((x0 + 5, 170), b['id'], font=F22, fill=(255, 255, 255))
        d.text((x0 + 5, 198), f"{b['end'] - b['start']:.2f}", font=F16, fill=ink)
        mv = b['start'] - b['approved_start']
        if abs(mv) >= 0.05:
            d.text((x0 + 5, 222), f'{mv:+.2f}', font=F16, fill=(255, 210, 0))
    mid, amp, floor_db = 650, 250, 40.0
    for m in manifest:
        x0, x1 = X(m['t0']), X(m['t1'])
        c = col.get(m['speaker'], (200, 200, 200))
        d.rectangle([x0, 262, x1, 312], fill=tuple(int(v * 0.35) for v in c), outline=c)
        if m['speaker'].startswith('GUEST'):  # copies: hatched (secondary encoding: both copies share the purple)
            for k in range(int(x0) - 50, int(x1), 9):
                d.line([max(x0, k), 312 - max(0, x0 - k), min(x1, k + 50), 262 + max(0, k + 50 - x1)], fill=c)
        lab = f"{short[m['speaker']]}{m['sentence']}"
        if d.textlength(lab, font=F16) + 6 > x1 - x0:  # too narrow for the speaker tag: the sentence number only
            lab = str(m['sentence'])
        d.text((x0 + 3, 266), lab, font=F16, fill=(255, 255, 255))
    for c in cuts or []:  # the picture cuts inside beats (red): a line should not run through one
        if 'beat boundary' in c['what']:
            continue
        x = X(c['t'])
        for yy in range(160, mid + amp + 10, 12):
            d.line([x, yy, x, yy + 6], fill=(255, 70, 70), width=2)
    d.line([pad, mid, W - pad, mid], fill=(60, 62, 76))
    for m in manifest:
        y, _ = sf.read(lines_dir / m['file'], dtype='float64')
        k = int(0.02 * SR48)
        n = len(y) // k
        rms = np.sqrt((y[:n * k].reshape(n, k) ** 2).mean(1) + 1e-12)
        h = np.clip((20 * np.log10(rms) + floor_db + 5) / floor_db, 0, 1) * amp  # -5 dBFS RMS reaches the edge
        c = col.get(m['speaker'], (200, 200, 200))
        for q, v in enumerate(h):
            x = X(m['t0'] + (q + 0.5) * 0.02)
            d.line([x, mid - v, x, mid + v], fill=c)
    yl = Hh - 44
    spk = {m['speaker'] for m in manifest}
    legend = [('NARRATOR', 'NARRATOR (Milo, am_adam x1.09)'), ('BRODY', 'BRODY (am_puck x1.15, bright EQ)')]
    if 'GUEST-DRIVER' in spk:  # (Part 4 on: the copy of the driver; Parts 2-3 never have it, so they draw as before)
        legend.append(('GUEST-DRIVER', "GUEST-DRIVER: the driver's exact render + wall muffle (hatched)"))
    elif any(s.startswith('GUEST') for s in spk) or 'MILO' not in spk:  # (Part 2: exactly its three items, as before)
        legend.append(('GUEST-MILO', 'GUEST-MILO / GUEST-BRODY: exact copies + wall muffle (hatched)'))
    if 'MILO' in spk:
        legend.append(('MILO', "MILO (OUT LOUD): the narrator's exact render, placed where he stands"))
    for i, (s_, lab) in enumerate(legend):
        x = pad + i * 760
        d.rectangle([x, yl, x + 26, yl + 26], fill=col[s_])
        d.text((x + 36, yl), lab, font=F18, fill=ink)
    x = pad + len(legend) * 760 - 40
    d.line([x, yl, x, yl + 26], fill=(255, 70, 70), width=3)
    d.text((x + 12, yl), 'a picture cut inside a beat', font=F18, fill=ink)
    im.save(path)


def gaps_of(b, GAP):
    """The silence after each sentence but the last: the beat's own 'gaps' (data.py), else GAP."""
    n = len(b['sentences']) if b['voice'] else 0
    g = list(b.get('gaps') or [GAP] * max(0, n - 1))
    assert len(g) == max(0, n - 1), (b['id'], 'one gap per pair of sentences', g)
    return g


class PlaceOnly:
    """--place-only: no TTS. The recognizer only (word times, the whole-beat check)."""
    def __init__(self):
        self.rec = None


def load_placed(ep, beats):
    """--place-only: the finished clips as they are (audio/lines + manifest.json + voice-track.wav). Returns
    ({key: clip}, old manifest by key, the current voice track). Asserts that the track is exactly its clips: zero
    outside every clip's span, no two spans overlapping, and each span equal to its clip file at its pan (within the
    2 LSB the 24-bit file rounding can leave on a panned copy)."""
    lines_dir = ep / 'audio' / 'lines'
    old = json.loads((lines_dir / 'manifest.json').read_text())
    track = sf.read(ep / 'audio' / 'voice-track.wav', dtype='float64', always_2d=True)[0]
    clips, by_key, spans = {}, {}, []
    for m in old:
        key = f"{m['beat']}_s{m['sentence']}"
        y = sf.read(lines_dir / m['file'], dtype='float32')[0]
        i0 = int(round(m['t0'] * SR48))
        assert abs(i0 / SR48 - m['t0']) < 1e-6, (key, 'manifest t0 off the sample grid')
        seg = track[i0:i0 + len(y)]
        err = np.abs(seg - y[:len(seg), None].astype(np.float64) * pan_gains(m['pan'])[None, :]).max()
        assert len(seg) == len(y) and err <= 3 * 2.0 ** -23, (key, 'the voice track does not hold this clip here', err)
        spans.append((i0, i0 + len(y), key))
        info = {k: m[k] for k in ('kokoro', 'speed', 'fx', 'copies', 'tts_text', 'tts_lead', 'tts_phonemes', 'limiter_db')}
        clips[key] = {'y': y, 'info': info, 'heard': m['heard'], 'heard_ok': m['heard_ok'], 'text': m['text'],
                      'track': seg.copy()}
        if 'reused_from' in m:
            clips[key]['reused_from'] = m['reused_from']
        by_key[key] = m
    spans.sort()
    assert all(a[1] <= b[0] for a, b in zip(spans, spans[1:])), 'two clips overlap in the voice track'
    rest = track.copy()
    for i0, i1, _ in spans:
        rest[i0:i1] = 0.0
    assert not rest.any(), 'the voice track holds something outside its clips'
    for b in beats:
        if b['voice']:
            assert [clips[f"{b['id']}_s{k}"]['text'] for k in range(1, len(b['sentences']) + 1)] == b['sentences'], b['id']
    return clips, by_key, track


def main_fixed(ep, cfg, a):
    import align_words as AW
    data = json.loads((ep / 'beats.json').read_text())
    beats, GAP = data['beats'], data['gap_between_sentences']
    place_only = getattr(a, 'place_only', False)
    L = PlaceOnly() if place_only else Lines(cfg)
    clips, report = {}, []
    old_by_key, old_track = {}, None
    if place_only:  # 1-2. nothing rendered: the finished clips, exactly as they are mixed now
        clips, old_by_key, old_track = load_placed(ep, beats)
    for b in beats:  # 1. render, finish and check every sentence clip
        if place_only or not b['voice'] or b['id'] in cfg.REUSE:
            continue
        sents = split_sentences(b['narration'])
        assert sents == b['sentences'], (b['id'], sents)
        for k, (s, spk) in enumerate(zip(sents, speakers_of(b)), 1):
            key = f"{b['id']}_s{k}"
            y48, info = fixed_clip(L, cfg, spk, s, key, clip_pan(cfg, b, spk))
            ok, heard = (True, '') if a.no_asr else heard_every_word(L, y48, s, SR48)
            clips[key] = {'y': y48, 'info': info, 'heard': heard, 'heard_ok': ok, 'text': s}
    for bid, (src, ks) in ({} if place_only else cfg.REUSE).items():  # 2. a beat that IS another beat's take
        b = next(x for x in beats if x['id'] == bid)
        for k, ksrc in enumerate(ks, 1):
            c = clips[f'{src}_s{ksrc}']
            assert c['text'] == b['sentences'][k - 1], (bid, k, c['text'])
            assert clip_pan(cfg, b) == clip_pan(cfg, next(x for x in beats if x['id'] == src)), (bid, src)
            clips[f'{bid}_s{k}'] = {**c, 'reused_from': f'{src}_s{ksrc}'}
    # 3. measure: each clip's length; each beat = lead + clips (GAP or its own gaps apart) + tail, in centiseconds
    t, total_approved = 0.0, 0.0
    for b in beats:
        n = len(b['sentences']) if b['voice'] else 0
        lens = [len(clips[f"{b['id']}_s{k}"]['y']) / SR48 for k in range(1, n + 1)]
        b['clip_lens'] = lens
        b['clips_cs'] = [round(x, 2) for x in lens]
        b['gaps'] = gaps_of(b, GAP)
        dur = round(b['lead'] + sum(b['clips_cs']) + sum(b['gaps']) + b['tail'], 2) if n else b['target_dur']
        b['approved_start'] = round(total_approved, 2)
        total_approved += cfg.APPROVED_DUR[b['id']]
        b['start'] = round(t, 2)
        t = round(t + dur, 2)
        b['end'] = t
    total = t
    # 4. place: each clip starts at beat start + lead + the clips before it (centisecond lengths, as data.py) + gaps
    lines_dir = ep / 'audio' / 'lines'
    lines_dir.mkdir(parents=True, exist_ok=True)
    if not place_only:  # (--place-only keeps every clip file as it is)
        for f in list(lines_dir.glob('*.wav')) + [lines_dir / 'manifest.json']:
            if f.exists():
                f.unlink()
    track = np.zeros((int(round(total * SR48)) + 1, 2))
    moved = []
    manifest = []
    for b in beats:
        s_t = b['start'] + b['lead']
        b['placed'] = []
        spks = speakers_of(b)
        for k in range(1, len(b['sentences']) + 1):
            c = clips[f"{b['id']}_s{k}"]
            y = c['y']
            spk = spks[k - 1]
            pan = clip_pan(cfg, b, spk)
            fname = f"{b['id']}_{spk}_s{k}.wav"
            i0 = int(round(s_t * SR48))
            if place_only:  # the clip's own samples from the current voice track, moved to its new place
                om = old_by_key[f"{b['id']}_s{k}"]
                assert om['file'] == fname and om['pan'] == pan, (fname, om['file'], om['pan'], pan)
                track[i0:i0 + len(y)] += c['track']
                if i0 != int(round(om['t0'] * SR48)):
                    moved.append((fname, om['t0'], round(i0 / SR48, 4)))
            else:
                sf.write(lines_dir / fname, y, SR48, subtype='PCM_24')
                track[i0:i0 + len(y)] += y[:, None] * pan_gains(pan)[None, :]
            y_file = sf.read(lines_dir / fname, dtype='float64')[0]  # the file as written (24-bit)
            I_pad, TP = bus_meter(y_file)
            I = speech_lufs(y_file)
            TPp = bus_meter(y_file, pan_gains(pan))[1]
            t0, t1 = i0 / SR48, (i0 + len(y)) / SR48
            m = {'beat': b['id'], 'sentence': k, 'speaker': spk, 'file': fname, 't0': round(t0, 4), 't1': round(t1, 4),
                 'text': c['text'], 'gain_db': 0.0, 'pan': pan, **c['info'], 'heard': c['heard'],
                 'heard_ok': c['heard_ok'], 'lufs': round(I, 3), 'lufs_padded': round(I_pad, 3),
                 'true_peak_dbtp': round(TP, 2),
                 'true_peak_panned_dbtp': round(TPp, 2),
                 'dur': round(len(y) / SR48, 4)}
            if 'reused_from' in c:
                m['reused_from'] = c['reused_from']
            manifest.append(m)
            b['placed'].append(m)
            s_t += round(len(y) / SR48, 2) + (b['gaps'][k - 1] if k <= len(b['gaps']) else 0.0)
    track = track[:int(round(total * SR48))]
    if place_only:
        if old_track is not None and len(old_track) != len(track):
            raise SystemExit(f'--place-only: the runtime changed ({len(old_track)} -> {len(track)} samples)')
        print('re-placed (no clip rendered): ' + ('; '.join(f'{f} {a_:.4f} -> {b_:.4f} s' for f, a_, b_ in moved)
                                                  if moved else 'nothing moved'))
    (lines_dir / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    sf.write(ep / 'audio' / 'voice-track.wav', track.astype(np.float32), SR48, subtype='PCM_24')
    import subprocess
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(ep / 'audio' / 'voice-track.wav'), '-codec:a',
                    'libmp3lame', '-b:a', '192k', str(ep / 'audio' / 'voice-track-preview.mp3')], check=True)
    # 4b. the recognizer on each whole beat as it plays (its clips in place, GAP apart): the context a viewer hears
    beat_heard = {}
    for b in beats:
        if not b['placed'] or a.no_asr:
            continue
        i_b = int(round(b['start'] * SR48))
        z = np.zeros(int(round((b['end'] - b['start']) * SR48)) + 1, np.float32)
        for m in b['placed']:
            y = sf.read(lines_dir / m['file'], dtype='float32')[0]
            i0 = int(round(m['t0'] * SR48)) - i_b
            z[i0:i0 + len(y)] += y[:len(z) - i0]
        beat_heard[b['id']] = heard_every_word(L, z, b['narration'], SR48)
    # 5. word times (align_words.align on every clip, exactly as align_words.py writes them)
    if L.rec is None:
        L.rec = AW.recognizer()
    wt = []
    for m in manifest:
        x, sr = sf.read(lines_dir / m['file'], dtype='float32')
        wt.append(AW.align(L.rec, m, x, sr))
    (ep / 'audio' / 'word_times.json').write_text(json.dumps({'lines': wt}, indent=1))
    # 6. cuts: every beat boundary plus the in-beat cuts (cfg.CUTS); a line ending < 0.1 s before one is listed
    words = {}
    for ln in wt:
        for w in ln['words']:
            words.setdefault(ln['beat'], []).append((AW.norm(w['w']), w['start']))
    cuts = []
    for i, b in enumerate(beats[1:], 1):
        p = beats[i - 1]
        real = b.get('freeze') or b['shots'][0] != p['shots'][-1]
        cuts.append({'t': b['start'], 'what': f"{p['id']} -> {b['id']} beat boundary"
                     + ('' if real else f" (no picture cut: {b['shots'][0]} continues)"), 'picture_cut': bool(real)})
    for bid, anchor, what in cfg.CUTS:
        b = next(x for x in beats if x['id'] == bid)
        if isinstance(anchor, str):
            tt = next(s for w, s in words[bid] if w == AW.norm(anchor))
            cuts.append({'t': round(float(tt), 3), 'what': f"{bid}: {what} (word start)", 'picture_cut': True, 'word': anchor})
        else:
            cuts.append({'t': round(b['start'] + anchor, 3), 'what': f'{bid}: {what} ({anchor:.2f} s in)', 'picture_cut': True})
    cuts.sort(key=lambda c: c['t'])
    first_word = {(ln['beat'], ln['sentence']): ln['words'][0]['start'] for ln in wt}
    tight = []  # D3: every line that ends less than 0.1 s before the next cut (or runs through one)
    for c in cuts:
        before = [m for m in manifest if first_word[(m['beat'], m['sentence'])] < c['t'] - 0.005]  # speech began
        if not before:
            continue
        m = max(before, key=lambda m: m['t0'])
        gap = float(c['t'] - m['t1'])
        if gap < 0.1:
            tight.append({'clip': m['file'], 'text': m['text'], 'ends': m['t1'], 'cut': c['t'], 'cut_what': c['what'],
                          'before_cut': round(gap, 3), 'runs_through': gap < 0})
    # 7. timing.json, the chart, data.py
    approved = cfg.APPROVED_DUR
    tb = {}
    for b in beats:
        pl = b['placed']
        tb[b['id']] = {
            'dur': round(b['end'] - b['start'], 2), 'start': b['start'], 'end': b['end'], 'speaker': b['voice'],
            **({'speakers': speakers_of(b)} if b.get('speakers') else {}),
            'lead': b['lead'], 'tail': b['tail'], 'hold': b['hold'], 'gap': GAP, 'gaps': b['gaps'],
            'clip': round(sum(b['clip_lens']), 3), 'clip_lens': [round(x, 4) for x in b['clip_lens']],
            'first_word_t': round(pl[0]['t0'], 3) if pl else b['start'],
            'tail_measured': round(b['end'] - pl[-1]['t1'], 3) if pl else None,
            'clips': [{'file': m['file'], 'sentence': m['sentence'], 'text': m['text'], 'speaker': m['speaker'],
                       'start': m['t0'], 'end': m['t1'], 'pan': m['pan']} for m in pl],
            'approved_dur': approved[b['id']], 'approved_start': b['approved_start'],
            'moved_start': round(b['start'] - b['approved_start'], 2),
            'moved_dur': round(b['end'] - b['start'] - approved[b['id']], 2)}
        if b['id'] in beat_heard:
            tb[b['id']].update(heard_beat=beat_heard[b['id']][1], heard_beat_ok=beat_heard[b['id']][0])
    lufs = [m['lufs'] for m in manifest]
    lufs_pad = [m['lufs_padded'] for m in manifest]
    tps = [m['true_peak_dbtp'] for m in manifest]
    tps_pan = [m['true_peak_panned_dbtp'] for m in manifest]
    trk = SD.ebur128(track)
    timing = {'story_version': data['story_version'], 'mode': 'fixed_sentences', 'runtime': total,
              'approved_runtime': round(total_approved, 2), 'gap': GAP,
              'voices': {k: {'kokoro': cfg.VOICES[cfg.COPIES.get(k, k)][0], 'speed': cfg.VOICES[cfg.COPIES.get(k, k)][1],
                             'fx': next((m['fx'] for m in manifest if m['speaker'] == k), None),
                             'copies': cfg.COPIES.get(k)} for k in list(cfg.VOICES) + list(cfg.COPIES)},
              'loudness': {'clip_lufs_min': min(lufs), 'clip_lufs_max': max(lufs), 'clip_true_peak_max': max(tps),
                           'clip_true_peak_max_as_panned': max(tps_pan), 'clip_lufs_padded_min': min(lufs_pad),
                           'clip_lufs_padded_max': max(lufs_pad),
                           'measure': 'lufs = speech_lufs (BS.1770 integrated on the stereo bus, the clip repeated to '
                                      'fill its 400 ms blocks); lufs_padded = SD.line_lufs style (0.5 s silence pad)',
                           'voice_track': trk},
              'beats': tb, 'cuts': cuts, 'lines_under_0_1s_before_cut': tight}
    (ep / 'audio' / 'timing.json').write_text(json.dumps(timing, indent=1))
    chart_fixed(ep / 'audio' / 'voice-timeline.png', beats, manifest, lines_dir, total, approved, cuts,
                getattr(cfg, 'CHART_STORY', 'story v2'))
    if a.update_data:
        update_data_py(ep / 'src' / 'data.py', [tb[b['id']]['dur'] for b in beats], [b['clips_cs'] for b in beats])
    # 8. report
    for b in beats:
        x = tb[b['id']]
        who = '+'.join(dict.fromkeys(speakers_of(b))) if b.get('speakers') else str(b['voice'] or '(wordless)')
        report.append(f"{b['id']} {who:11s} approved {x['approved_dur']:.2f} measured {x['dur']:.2f} "
                      f"start {x['start']:6.2f} (moved {x['moved_start']:+.2f}, length {x['moved_dur']:+.2f})  clips "
                      + ' + '.join(f'{c:.3f}' for c in b['clip_lens']))
    print('\n'.join(report))
    print(f'runtime {total:.2f} s (approved {total_approved:.2f} s, max {cfg.RUNTIME_MAX:.1f} s)'
          + ('' if total <= cfg.RUNTIME_MAX else '   <-- OVER'))
    for m in manifest:
        print(f"{m['file']:24s} {'ok ' if m['heard_ok'] else 'XX '} {m['text']!r:34s} heard {m['heard']!r}"
              + (f"  (= {m['reused_from']})" if 'reused_from' in m else ''))
    print(f'clip loudness {min(lufs):.3f} .. {max(lufs):.3f} LUFS (spread {max(lufs) - min(lufs):.3f} dB; padded '
          f'measure {min(lufs_pad):.2f} .. {max(lufs_pad):.2f}); true peak max {max(tps):.2f} dBTP (as panned '
          f'{max(tps_pan):.2f}); limiter {min(m["limiter_db"] for m in manifest):.1f}-'
          f'{max(m["limiter_db"] for m in manifest):.1f} dB; voice track {trk}')
    print('lines ending < 0.1 s before the next cut: ' + ('none' if not tight else ''))
    for x in tight:
        print(f"  {x['clip']} ends {x['ends']:.3f}, cut {x['cut']:.3f} ({x['cut_what']}): "
              + (f"runs through it by {-x['before_cut']:.3f} s" if x['runs_through'] else f"{x['before_cut']:.3f} s before"))
    for bid, (ok, heard) in beat_heard.items():
        print(f"{bid} whole beat {'ok ' if ok else 'XX '} heard {heard!r}")
    bad = [m['file'] for m in manifest if not m['heard_ok']]
    if bad:
        print('NOT HEARD IN FULL: ' + ', '.join(bad))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('episode_dir')
    ap.add_argument('--no-asr', action='store_true', help='skip the whisper-share search (use 0.3)')
    ap.add_argument('--update-data', action='store_true', help="fixed-speed mode: write the measured dur= and "
                    "clips=[...] into <ep>/src/data.py's BEATS")
    ap.add_argument('--place-only', action='store_true', help="fixed-speed mode: render nothing; re-place the "
                    "finished clips (audio/lines) on the beats.json layout, moving each clip's samples exactly as "
                    "they sit in the current voice track")
    a = ap.parse_args()
    ep = Path(a.episode_dir)
    cfg = load_config(ep)
    if getattr(cfg, 'MODE', None) == 'fixed_sentences':  # Part 2 on (see main_fixed); older configs run on below
        return main_fixed(ep, cfg, a)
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
