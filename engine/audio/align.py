"""Word times and the ASR check for one clip, by offline speech recognition (sherpa-onnx zipformer, Apache-2.0).
Ported from tools/animatic/align_words.py: early stamps dropped, per-letter spacing rules, a word after a script pause
snapped to the end of the measured pause, unmatched words spread by length.

    rec = align.recognizer(models_dir, threads=2)
    r = align.align(rec, "Bro, it works!", clip48, 48000)
    # r = {'words': [{'w', 't0', 't1', 'heard'}], 'heard': 'BRO IT WORKS', 'match': 1.0}  (times from the clip start)
"""
import difflib
import re
from pathlib import Path

import numpy as np

MIN_PER_LETTER = 0.035  # s: a word starts at least this long per letter of the words before it (since their stamp)
MIN_PER_LETTER_AFTER_PAUSE = 0.015
PAUSE_FRAME_MS, PAUSE_MIN, PAUSE_LEAD, PAUSE_MAX = 5, 0.04, 0.12, 0.35
PAUSE_DB, VALLEY_DB, VALLEY_RISE = -35.0, -18.0, 12.0  # dB re the line's loudest 5 ms frame
PAD = 1.0  # leading silence; the zipformer stamps the first token(s) too early, so stamps before the onset are dropped
# the recognizer's spellings of the same sounds count as heard (both sides are normalized)
NUM = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9',
       'ten': '10', 'forty': '40', 'fifty': '50', 'hundred': '100', 'thousand': '1000', 'too': '2',
       'brodie': 'brody', "brodie's": "brody's", 'mylo': 'milo', 'mailow': 'milo', 'brough': 'bro', 'brow': 'bro',
       'mam': 'mom', 'mamm': 'mom', "mam's": "mom's", 'sweety': 'sweetie', 'weigh': 'way', 'practising': 'practicing',
       'okay': 'ok', 'o': 'ok', 'grey': 'gray'}
HEARD_AS_ONE = {('peep', 'hole'): 'peephole'}


def norm(w):
    w = re.sub(r"[^a-z0-9']", '', w.lower().replace('’', "'")).strip("'")
    return NUM.get(w, w).replace("'", '')


def recognizer(models_dir, threads=2):
    import sherpa_onnx
    M = Path(models_dir) / 'asr-zipformer-en'
    return sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=str(M / 'encoder-epoch-99-avg-1.int8.onnx'), decoder=str(M / 'decoder-epoch-99-avg-1.int8.onnx'),
        joiner=str(M / 'joiner-epoch-99-avg-1.int8.onnx'), tokens=str(M / 'tokens.txt'), num_threads=int(threads),
        decoding_method='modified_beam_search')


def onset(x, sr, thr=0.02):
    k = max(1, int(0.01 * sr))
    e = np.convolve(np.abs(x), np.ones(k) / k, 'same')
    i = np.where(e > thr)[0]
    return i[0] / sr if len(i) else 0.0


def asr_words(rec, x, sr):
    x = np.concatenate([np.zeros(int(PAD * sr), np.float32), np.asarray(x, np.float32), np.zeros(int(PAD * sr), np.float32)])
    s = rec.create_stream()
    s.accept_waveform(sr, x)
    rec.decode_stream(s)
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
    fr = int(ms / 1000 * sr)
    n = len(x) // fr
    e = np.sqrt((x[:n * fr].astype(np.float64).reshape(n, fr) ** 2).mean(1))
    return 20 * np.log10(e / (e.max() + 1e-12) + 1e-9), fr / sr


def pause_end(db, hop, s, lim):
    """Where the speech after a script pause really starts, for a word stamped at `s` (the zipformer stamps such a word
    at the end of the word before it): the end of the gap (or valley with a sharp rise) the stamp sits in, or None."""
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
            if ok and i > k0 + 6:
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
        if i0 >= 0:
            lens = [len(script[i0]) + 1] + lens
        acc, tot = 0, sum(lens)
        for j, i in enumerate(gap):
            acc += lens[j]
            starts[i] = s0 + (s1 - s0) * acc / tot if i0 >= 0 else s0 + (s1 - s0) * (acc - lens[j]) / tot
    return starts


def _join_heard(hw):
    out, i = [], 0
    while i < len(hw):
        pair = (norm(hw[i][0]), norm(hw[i + 1][0])) if i + 1 < len(hw) else None
        if pair in HEARD_AS_ONE:
            out.append((HEARD_AS_ONE[pair], hw[i][1]))
            i += 2
        else:
            out.append((hw[i][0], hw[i][1]))
            i += 1
    return out


def align(rec, text, x, sr):
    """Recognize one clip and time every script word of `text` on it (seconds from the clip start)."""
    x = np.asarray(x, float)
    script = [w for w in text.split() if re.search(r'[A-Za-z0-9]', w)]
    dur = len(x) / sr
    if not script:
        return {'words': [], 'heard': '', 'match': 1.0}
    heard, hw = asr_words(rec, x, sr)
    on = onset(x, sr)
    hw = [(w, ts if ts >= on - 0.02 else None) for w, ts in _join_heard(hw)]
    sn, hn = [norm(w) for w in script], [norm(w) for w, _ in hw]
    starts, heard_of = [None] * len(script), [None] * len(script)
    for a, b, n in difflib.SequenceMatcher(None, sn, hn, autojunk=False).get_matching_blocks():
        for k in range(n):
            starts[a + k] = hw[b + k][1]
            heard_of[a + k] = hw[b + k][0]
    for i, st in enumerate(starts):  # stamps strictly increasing
        if st is not None and any(p is not None and p >= st for p in starts[:i]):
            starts[i] = None
    for i in range(1, len(script)):  # a stamp too soon after the word before it is an early stamp too
        if starts[i] is None:
            continue
        j = max([k for k in range(i) if starts[k] is not None], default=-1)
        prev = starts[j] if j >= 0 else on
        if starts[i] - prev < MIN_PER_LETTER * letters(script[max(j, 0):i]):
            starts[i] = None
    if starts[0] is None:
        starts[0] = on
    starts = fill(starts, script, on, dur)
    db, hop = level_db(x, sr)
    for i in range(1, len(script)):  # a word after a script pause starts where the measured pause ends
        if not re.search(r"[.,?!;:…—-]['\"’”]*$", script[i - 1]):
            continue
        lim = starts[i + 1] if i + 1 < len(starts) else dur
        e = pause_end(db, hop, starts[i], lim)
        if e is None or e <= starts[i] + 0.005:
            continue
        starts[i] = e
        for k in range(i + 1, len(script)):
            if starts[k] is not None and starts[k] < e + MIN_PER_LETTER_AFTER_PAUSE * letters(script[i:k]):
                starts[k] = None
        starts = fill(starts, script, on, dur)
    words = []
    for i, w in enumerate(script):
        st = starts[i]
        en = starts[i + 1] if i + 1 < len(script) else max(st + 0.08, dur - 0.04)
        words.append({'w': w, 't0': round(st, 4), 't1': round(max(st + 0.08, en), 4), 'heard': heard_of[i]})
    match = sum(h is not None for h in heard_of) / len(script)
    return {'words': words, 'heard': heard, 'match': round(match, 3)}
