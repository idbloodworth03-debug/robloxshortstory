#!/usr/bin/env python3
"""Build narration.txt + captions.srt from an episode's beats.json, and check the timing.

Usage:
    python3 tools/make_captions.py series/dont-open-the-door/ep01/beats.json

Writes, next to beats.json:
    narration.txt  - paste-ready text for the TTS narrator (one line per spoken beat)
    captions.srt   - 1-3 word caption chunks timed to the beat timeline

The SRT timings assume the narrator hits the beat timecodes. If your real TTS audio
drifts, use CapCut auto-captions on the final audio instead (exact sync) and keep
this SRT as a backup / for YouTube upload.
"""
import json
import re
import sys
from pathlib import Path

MIN_TOTAL, MAX_TOTAL = 50.0, 60.0
MIN_WORDS, MAX_WORDS = 150, 180
MIN_WPS, MAX_WPS = 2.8, 3.7
MAX_WORDS_PER_CHUNK = 3
MAX_CHARS_PER_CHUNK = 16


def words_of(text):
    return [w for w in text.split() if re.search(r"[A-Za-z0-9]", w)]


def chunk_words(words):
    """Group words into 1-3 word caption chunks, breaking after punctuation."""
    chunks, cur = [], []
    for w in words:
        if cur and (len(cur) >= MAX_WORDS_PER_CHUNK or len(" ".join(cur + [w])) > MAX_CHARS_PER_CHUNK):
            chunks.append(cur)
            cur = []
        cur.append(w)
        if re.search(r"[.!?,;:…—-]$", w):
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    return chunks


def ts(seconds):
    ms = int(round(seconds * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def caption_text(chunk):
    # Strip trailing commas/periods for a cleaner look; keep ? ! and ellipses.
    text = " ".join(chunk)
    text = re.sub(r"[,.;:]+$", "", text)
    return text.upper()


def main(path):
    beats_path = Path(path)
    data = json.loads(beats_path.read_text())
    beats = data["beats"]
    problems, warnings = [], []

    # --- validation ---
    if abs(beats[0]["start"]) > 1e-6:
        problems.append(f"first beat starts at {beats[0]['start']}, expected 0")
    for prev, cur in zip(beats, beats[1:]):
        if abs(prev["end"] - cur["start"]) > 1e-6:
            problems.append(f"gap/overlap between {prev['id']} (end {prev['end']}) and {cur['id']} (start {cur['start']})")
    total = beats[-1]["end"]
    if not (MIN_TOTAL <= total <= MAX_TOTAL):
        problems.append(f"runtime {total:.1f}s is outside {MIN_TOTAL:.0f}-{MAX_TOTAL:.0f}s")
    total_words = sum(len(words_of(b["narration"])) for b in beats)
    if not (MIN_WORDS <= total_words <= MAX_WORDS):
        problems.append(f"{total_words} spoken words is outside {MIN_WORDS}-{MAX_WORDS}")
    for b in beats:
        n = len(words_of(b["narration"]))
        dur = b["end"] - b["start"]
        if dur <= 0:
            problems.append(f"{b['id']} has non-positive duration")
            continue
        if n and not (MIN_WPS <= n / dur <= MAX_WPS):
            warnings.append(f"{b['id']}: {n} words in {dur:.2f}s = {n / dur:.2f} wps (target {MIN_WPS}-{MAX_WPS})")
        if re.search(r"\d", b["narration"]):
            warnings.append(f"{b['id']}: digits in narration ({b['narration']!r}); write numbers as words for TTS")
    shot_ids = {s["id"] for s in data.get("shots", [])}
    used = {sid for b in beats for sid in b.get("shots", [])}
    for missing in sorted(used - shot_ids):
        problems.append(f"beat references unknown shot {missing}")
    for unused in sorted(shot_ids - used):
        warnings.append(f"shot {unused} is not used by any beat")

    # --- narration.txt ---
    lines = [b["narration"].strip() for b in beats if b["narration"].strip()]
    (beats_path.parent / "narration.txt").write_text("\n".join(lines) + "\n")

    # --- captions.srt ---
    entries = []
    for b in beats:
        words = words_of(b["narration"]) if b["narration"].strip() else []
        if not words:
            continue
        chunks = chunk_words(b["narration"].split())
        weights = [sum(len(w) for w in c) + len(c) for c in chunks]  # character length ~ speaking time
        span = b["end"] - b["start"]
        t = b["start"]
        for c, wgt in zip(chunks, weights):
            d = span * wgt / sum(weights)
            entries.append((t, t + d, caption_text(c)))
            t += d
    srt = []
    for i, (a, z, text) in enumerate(entries, 1):
        srt.append(f"{i}\n{ts(a)} --> {ts(z)}\n{text}\n")
    (beats_path.parent / "captions.srt").write_text("\n".join(srt))

    # --- report ---
    print(f"{data.get('title', '?')}: {total:.1f}s, {total_words} spoken words, "
          f"{total_words / total:.2f} avg wps overall, {len(beats)} beats, {len(shot_ids)} shots, "
          f"{len(entries)} caption chunks")
    for w in warnings:
        print("WARN ", w)
    for p in problems:
        print("ERROR", p)
    print(f"wrote {beats_path.parent / 'narration.txt'} and {beats_path.parent / 'captions.srt'}")
    return 1 if problems else 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
