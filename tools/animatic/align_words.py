#!/usr/bin/env python3
"""Check every voice line with offline speech recognition and time each SCRIPT word on the episode timeline.

    tools/animatic/.venv/bin/python tools/animatic/align_words.py series/dont-open-the-door/ep01

Reads <ep>/audio/lines/manifest.json (written by make_animatic.py) and the line WAVs. Writes <ep>/audio/word_times.json:
  {"lines": [{"beat", "speaker", "t0", "t1", "text", "heard", "match", "words": [{"w", "start", "end", "heard"}]}]}
Times are seconds on the episode timeline. A word after a pause in the script ('Rule two. If', 'stops... it's') starts
where the pause measured in the line WAV ends: the recognizer stamps such words at the end of the word before them
(see pause_end; such words also carry their original "stamp"). "match" is the share of script words the recognizer heard (names and the
muffled door voices score lower even when they are fine, so read "heard" before re-recording anything).
ASR model: sherpa-onnx zipformer (Apache-2.0), downloaded by setup.sh into tools/animatic/models/asr-zipformer-en/.
"""
import difflib
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
M = HERE / 'models' / 'asr-zipformer-en'
MIN_PER_LETTER = 0.035  # s: a word starts at least this long per letter of the words before it (since their stamp)
MIN_PER_LETTER_AFTER_PAUSE = 0.015  # s: the same, for the words after a word moved to the end of its pause
PAUSE_FRAME_MS, PAUSE_MIN, PAUSE_LEAD, PAUSE_MAX = 5, 0.04, 0.12, 0.35  # pause_end(): frame, shortest pause, how far
#   before the pause a stamp may sit (the previous word's tail), how far after the stamp the pause may end (s)
PAUSE_DB, VALLEY_DB, VALLEY_RISE = -35.0, -18.0, 12.0  # dB re the line's loudest 5 ms frame
PAD = 1.0  # leading silence; the zipformer stamps the first token(s) too early, so stamps before the onset are dropped
NUM = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'eight': '8', 'forty': '40', 'fifty': '50', 'thousand': '1000',
       'brodie': 'brody', "brodie's": "brody's", 'mylo': 'milo',  # recognizer spellings of our names count as heard,
       'brough': 'bro', 'brow': 'bro', 'mam': 'mom', 'mamm': 'mom', "mam's": "mom's", 'sweety': 'sweetie',  # and of words
       'weigh': 'way', 'too': '2'}  # with the same sound (both sides are normalized, so the script's 'too' still matches)


def norm(w):
    w = re.sub(r"[^a-z']", '', w.lower().replace('’', "'")).strip("'")
    return NUM.get(w, w)


def recognizer():
    import sherpa_onnx
    return sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=str(M / 'encoder-epoch-99-avg-1.int8.onnx'), decoder=str(M / 'decoder-epoch-99-avg-1.int8.onnx'),
        joiner=str(M / 'joiner-epoch-99-avg-1.int8.onnx'), tokens=str(M / 'tokens.txt'), num_threads=4,
        decoding_method='modified_beam_search')


def onset(x, sr, thr=0.02):
    e = np.convolve(np.abs(x), np.ones(int(0.01 * sr)) / int(0.01 * sr), 'same')
    i = np.where(e > thr)[0]
    return i[0] / sr if len(i) else 0.0


def asr_words(rec, x, sr):
    x = np.concatenate([np.zeros(int(PAD * sr), np.float32), x.astype(np.float32), np.zeros(int(PAD * sr), np.float32)])
    s = rec.create_stream(); s.accept_waveform(sr, x); rec.decode_stream(s)
    words = []
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith(' ') or not words:
            words.append([tok.strip(), ts - PAD])
        else:
            words[-1][0] += tok
    return s.result.text, words


def letters(words):
    return sum(len(re.sub(r"[^A-Za-z0-9]", '', w)) for w in words)


def level_db(x, sr, ms=PAUSE_FRAME_MS):
    """Level of each 5 ms frame of a line in dB re the line's loudest frame, and the frame length in s."""
    fr = int(ms / 1000 * sr)
    n = len(x) // fr
    e = np.sqrt((x[:n * fr].astype(np.float64).reshape(n, fr) ** 2).mean(1))
    return 20 * np.log10(e / (e.max() + 1e-12) + 1e-9), fr / sr


def pause_end(db, hop, s, lim):
    """Where the speech after a pause really starts, for a word stamped at `s` (s, line time) that follows a pause in
    the script ('two. If', 'stops... it's'): the zipformer stamps such a word at the END OF THE WORD BEFORE IT, in that
    word's fading tail or in the silence, not where it is heard. Returns the end of the pause the stamp sits in (or
    fades into within PAUSE_LEAD s), or None if there is none:
      a gap: >= PAUSE_MIN s below PAUSE_DB re the line peak (reverbed door voices never get that quiet, so also)
      a valley: >= PAUSE_MIN s below VALLEY_DB that ends in a sharp rise (>= VALLEY_RISE dB within 15 ms).
    The pause must end within PAUSE_MAX s after the stamp, start before `lim` (the next word's start), and there must
    be no rise in level between the stamp and the pause (a stamp on a real onset is followed by its vowel, not a fade)."""
    k0 = int(round(s / hop))
    if not 0 <= k0 < len(db):
        return None
    at = db[max(0, k0 - 3):k0 + 3].max()
    for thr, need_rise in ((PAUSE_DB, False), (VALLEY_DB, True)):
        q = db <= thr
        i = max(0, k0 - int(PAUSE_MAX / hop))
        while i < len(q):
            if not q[i]:
                i += 1
                continue
            j = i
            while j < len(q) and q[j]:
                j += 1
            ok = ((j - i) * hop >= PAUSE_MIN - 1e-9 and j < len(q) and j > k0 and i <= k0 + int(PAUSE_LEAD / hop)
                  and (j - k0) * hop <= PAUSE_MAX and i * hop < lim)
            if ok and i > k0 + 6:  # no rise between the stamp and the pause
                ok = db[k0 + 6:i].max() <= at + 3
            if ok and need_rise:
                ok = db[j:j + 3].max() - db[max(i, j - 3):j].mean() >= VALLEY_RISE
            if ok:
                return j * hop
            if i > k0 + int(PAUSE_LEAD / hop):
                break
            i = j
    return None


def fill(starts, script, on, dur):
    """Unmatched words (None): spread between their timed neighbours, by character length."""
    known = [(-1, on)] + [(i, s) for i, s in enumerate(starts) if s is not None] + [(len(script), max(on, dur - 0.05))]
    for (i0, s0), (i1, s1) in zip(known, known[1:]):
        gap = list(range(i0 + 1, i1))
        if not gap:
            continue
        lens = [len(script[i]) + 1 for i in gap]
        span0 = s0
        if i0 >= 0:  # the timed word i0 itself takes its share first
            lens = [len(script[i0]) + 1] + lens
        acc, tot = 0, sum(lens)
        for j, i in enumerate(gap):
            acc += lens[j]
            starts[i] = span0 + (s1 - span0) * acc / tot if i0 >= 0 else span0 + (s1 - span0) * (acc - lens[j]) / tot
    return starts


def align(rec, ln, x, sr):
    """Recognize one placed line and time every script word on the episode timeline (see the module docstring)."""
    heard, hw = asr_words(rec, x, sr)
    on = onset(x, sr)
    hw = [(w, ts if ts >= on - 0.02 else None) for w, ts in hw]  # early stamps are artefacts: re-time those words
    script = ln['text'].split()
    sn, hn = [norm(w) for w in script], [norm(w) for w, _ in hw]
    starts = [None] * len(script)
    heard_of = [None] * len(script)
    for a, b, n in difflib.SequenceMatcher(None, sn, hn, autojunk=False).get_matching_blocks():
        for k in range(n):
            starts[a + k] = hw[b + k][1]; heard_of[a + k] = hw[b + k][0]
    for i, st in enumerate(starts):  # keep stamps strictly increasing; out-of-order ones get re-timed
        if st is not None and any(p is not None and p >= st for p in starts[:i]):
            starts[i] = None
    for i in range(1, len(script)):  # a stamp too soon after the word before it is an early stamp too
        if starts[i] is None:       # ("Then... the" 0.02 s apart): even fast speech needs ~35 ms per letter
            continue
        j = max([k for k in range(i) if starts[k] is not None], default=-1)
        prev = starts[j] if j >= 0 else on
        if starts[i] - prev < MIN_PER_LETTER * letters(script[max(j, 0):i]):
            starts[i] = None
    dur = ln['t1'] - ln['t0']
    starts = fill(starts, script, on, dur)
    # a word after a pause in the script starts where the pause ends (see pause_end); words stamped before that
    # new start (the zipformer stamped 'If it' both inside the pause after 'two.') are re-spread after it
    db, hop = level_db(x, sr)
    snapped = {}
    for i in range(1, len(script)):
        if not re.search(r"[.,?!;:…]['\"’”]*$", script[i - 1]):
            continue
        lim = starts[i + 1] if i + 1 < len(starts) else dur
        e = pause_end(db, hop, starts[i], lim)
        if e is None or e <= starts[i] + 0.005:
            continue
        snapped[i] = (starts[i], e)
        starts[i] = e
        for k in range(i + 1, len(script)):  # (in running speech after the pause the stamps are fine again)
            if starts[k] is not None and starts[k] < e + MIN_PER_LETTER_AFTER_PAUSE * letters(script[i:k]):
                starts[k] = None
        starts = fill(starts, script, on, dur)
    words = []
    for i, w in enumerate(script):
        st = starts[i]
        en = starts[i + 1] if i + 1 < len(script) else dur
        words.append({'w': w, 'start': round(ln['t0'] + st, 3), 'end': round(ln['t0'] + max(st + 0.08, en), 3), 'heard': heard_of[i]})
        if i in snapped:  # the stamp it had, before it was moved to the end of the pause it sat in
            words[-1]['stamp'] = round(ln['t0'] + snapped[i][0], 3)
    match = sum(h is not None for h in heard_of) / max(1, len(script))
    return {**ln, 'heard': heard, 'match': round(match, 2), 'words': words}


def main():
    ep = Path(sys.argv[1])
    lines = json.loads((ep / 'audio' / 'lines' / 'manifest.json').read_text())
    rec = recognizer()
    out = []
    for ln in lines:
        x, sr = sf.read(ep / 'audio' / 'lines' / ln['file'], dtype='float32')
        if x.ndim > 1:
            x = x.mean(axis=1)
        r = align(rec, ln, x, sr)
        out.append(r)
        flag = '' if r['match'] >= 0.99 else '   <-- check'
        print(f"{ln['beat']} {ln['speaker']:10s} {r['match']:4.0%} | {ln['text']}\n{'':15s}heard: {r['heard']}{flag}")
        for w in r['words']:
            if 'stamp' in w:
                print(f"{'':15s}{w['w']!r} starts after the pause: {w['stamp']:.3f} -> {w['start']:.3f} ({w['start'] - w['stamp']:+.3f} s)")
    (ep / 'audio' / 'word_times.json').write_text(json.dumps({'lines': out}, indent=1))
    print(f"wrote {ep / 'audio' / 'word_times.json'}")


if __name__ == '__main__':
    main()
