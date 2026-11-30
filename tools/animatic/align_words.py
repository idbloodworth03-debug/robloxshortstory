#!/usr/bin/env python3
"""Check every voice line with offline speech recognition and time each SCRIPT word on the episode timeline.

    tools/animatic/.venv/bin/python tools/animatic/align_words.py series/dont-open-the-door/ep01

Reads <ep>/audio/lines/manifest.json (written by make_animatic.py) and the line WAVs. Writes <ep>/audio/word_times.json:
  {"lines": [{"beat", "speaker", "t0", "t1", "text", "heard", "match", "words": [{"w", "start", "end", "heard"}]}]}
Times are seconds on the episode timeline. "match" is the share of script words the recognizer heard (names and the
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
        if starts[i] - prev < MIN_PER_LETTER * sum(len(re.sub(r"[^A-Za-z0-9]", '', w)) for w in script[max(j, 0):i]):
            starts[i] = None
    # unmatched words: spread between their matched neighbours (by character length)
    dur = ln['t1'] - ln['t0']
    known = [(-1, on)] + [(i, s) for i, s in enumerate(starts) if s is not None] + [(len(script), max(on, dur - 0.05))]
    for (i0, s0), (i1, s1) in zip(known, known[1:]):
        gap = list(range(i0 + 1, i1))
        if not gap:
            continue
        lens = [len(script[i]) + 1 for i in gap]
        span0 = s0
        if i0 >= 0:  # the matched word i0 itself takes its share first
            lens = [len(script[i0]) + 1] + lens
        acc, tot = 0, sum(lens)
        for j, i in enumerate(gap):
            acc += lens[j]
            starts[i] = span0 + (s1 - span0) * acc / tot if i0 >= 0 else span0 + (s1 - span0) * (acc - lens[j]) / tot
    words = []
    for i, w in enumerate(script):
        st = starts[i]
        en = starts[i + 1] if i + 1 < len(script) else dur
        words.append({'w': w, 'start': round(ln['t0'] + st, 3), 'end': round(ln['t0'] + max(st + 0.08, en), 3), 'heard': heard_of[i]})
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
    (ep / 'audio' / 'word_times.json').write_text(json.dumps({'lines': out}, indent=1))
    print(f"wrote {ep / 'audio' / 'word_times.json'}")


if __name__ == '__main__':
    main()
