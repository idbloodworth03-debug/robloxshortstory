#!/usr/bin/env python3
"""Build Part 2 ("Your Own Voice") story deliverables from data.py, and run the checks.

Writes (never hand-edit them):
    series/dont-open-the-door/ep02/beats.json      (ep01/beats.json's schema, plus extra fields)
    series/dont-open-the-door/ep02/BEAT_SHEET.md
    series/dont-open-the-door/ep02/SCRIPT.md
    series/dont-open-the-door/ep02/narration.txt

Usage: python3 series/dont-open-the-door/ep02/src/build.py [--check]   (--check: report only, write nothing)
Exit code 1 if any hard check fails.

The checks follow the creator's direction from Part 2 on (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON"):
one story line, about 14-20 beats, the narrator at about 2.5-2.9 words per second with no beat over 3.0, a runtime up
to about 75 s, and one voice, one speed and one level per character with no whispers. That direction replaces A1's
runtime, word-count, pace, beat-count and cut-rate numbers, A2's word counts and every whisper, pitch or per-line
speed rule. The house checks that still make sense (hook, CTA, freeze, shot count, no digits) are kept.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import data as D  # noqa: E402

EP = HERE.parent
STATUS_LINE_DRAFT = "Status: story v2 (rewrite after the creator's notes), awaiting approval."
STATUS_LINE_MEASURED = "Status: story v2, approved; step 2 done: every time below is measured from the rendered voices."

NUM_WORDS = {250: "two hundred fifty", 500: "five hundred", 1000: "one thousand", 2500: "twenty-five hundred"}
NEXT_PART = {2: "two", 3: "three", 4: "four", 5: "five"}
SPEAKER_LABEL = {
    "NARRATOR": "NARRATOR (Milo, V.O.)",
    "BRODY": "BRODY",
    "GUEST-MILO": "GUEST-MILO (the Late Guest in Milo's exact voice)",
    "GUEST-BRODY": "GUEST-BRODY (the Late Guest in Brody's exact voice)",
}
READ_WHO = {"NARRATOR": "MILO (V.O.)", "BRODY": "BRODY", "GUEST-MILO": "MILO'S VOICE", "GUEST-BRODY": "BRODY'S VOICE"}
CAST = {v["voice"]: v for v in D.VOICE_CAST}
FORBIDDEN = ["roblox", "lego", "minifigure", "minecraft"]  # VIDEO_RULES A9: never on screen, in prompts or upload text
PER_LINE_VOICE_KEYS = ["speed", "pitch", "rate", "whisper_amount", "emotion_tag", "style"]  # not allowed on a beat

# ---- story-level numbers (the creator's direction)
MAX_RUNTIME = 75.0
BEATS_RANGE = (14, 20)
NARR_AVG_RANGE = (2.5, 2.9)
NARR_BEAT_MAX = 3.0
SENTENCE_MAX_WORDS = 9
SETUPS_RANGE = (12, 16)
HOOK_FIRST_WORD_MAX = 1.0
HOOK_DONE_MAX = 4.5
FREEZE_MIN = 4.5


def words_of(text):
    return [w for w in text.split() if re.search(r"[A-Za-z0-9]", w)]


def sentences_of(text):
    return [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]


def first_word(text):
    w = words_of(text)
    return re.sub(r"[^a-z']", "", w[0].lower()) if w else ""


def tc(t):
    m, s = divmod(round(t, 2), 60)
    return f"{int(m)}:{s:05.2f}"


def pct(t, total):
    return 100.0 * t / total


# ---------------------------------------------------------------- timeline
# Step 2 (audio first) writes audio/timing.json from the rendered lines. It is used only if it was made for this story
# version and has the same beats; otherwise the pre-measured lengths in data.py stand (each sentence rendered with
# Kokoro at its voice's one fixed speed, D.GAP seconds apart, plus the scripted lead and tail).
TIMING_F = EP / "audio" / "timing.json"
TIMING = None
timing_note = "no audio/timing.json yet"
if TIMING_F.exists():
    tj = json.loads(TIMING_F.read_text())
    tv = tj.get("story_version", 1)
    if tv != D.STORY_VERSION:
        timing_note = (f"audio/timing.json is from story v{tv} ({len(tj.get('beats', {}))} beats): ignored; step 2 "
                       f"re-renders and re-measures for v{D.STORY_VERSION}")
    elif len(tj.get("beats", {})) != len(D.BEATS):
        timing_note = f"audio/timing.json has {len(tj['beats'])} beats, data.py {len(D.BEATS)}: ignored"
    else:
        TIMING = tj["beats"]
        timing_note = "times measured from the rendered lines (audio/timing.json)"
MEASURED = TIMING is not None
STATUS_LINE = STATUS_LINE_MEASURED if MEASURED else STATUS_LINE_DRAFT
print("timing:", timing_note)

beats = []
t = 0.0
tt = 0.0
for i, src in enumerate(D.BEATS, 1):
    b = dict(src)
    b["id"] = f"B{i:02d}"
    b.setdefault("freeze", False)
    b.setdefault("extra_cuts", 0)
    b.setdefault("hold", 0.0)
    b.setdefault("laugh", False)
    b.setdefault("source", None)
    b.setdefault("peak_at", None)
    b["target_dur"] = b["dur"]
    b["target_start"] = round(tt, 2)
    tt += b["dur"]
    b["audio"] = TIMING[b["id"]] if MEASURED else None
    if MEASURED:
        b["dur"] = TIMING[b["id"]]["dur"]
    b["start"] = round(t, 2)
    t += b["dur"]
    b["end"] = round(t, 2)
    b["sentences"] = sentences_of(b["narration"])
    b["words"] = len(words_of(b["narration"]))
    b["wps"] = b["words"] / b["dur"] if b["words"] else 0.0
    b["talk"] = b["dur"] - b["hold"]                     # the beat minus its scripted holds
    b["wps_talk"] = b["words"] / b["talk"] if b["words"] else 0.0
    # the silence between sentences: GAP, or the beat's own gaps (one per pair of sentences; B14 only)
    b["gaps"] = list(b.get("gaps") or [D.GAP] * max(0, len(b.get("clips", [])) - 1))
    assert len(b["gaps"]) == max(0, len(b.get("clips", [])) - 1), (b["id"], "one gap per pair of sentences")
    # sentence start times (each sentence clip's start): measured, from audio/timing.json; before step 2, the
    # pre-measured layout (lead, clip, gap, clip, ..., tail)
    s_t, starts = b["start"] + b.get("lead", 0.0), []
    for k, c in enumerate(b.get("clips", [])):
        starts.append(round(s_t, 2))
        s_t += c + (b["gaps"][k] if k < len(b["gaps"]) else 0.0)
    if MEASURED and b["audio"].get("clips"):
        starts = [round(c["start"], 2) for c in b["audio"]["clips"]]
    b["sentence_starts"] = starts
    b["first_word_t"] = starts[0] if starts else b["start"]
    b["premeasured"] = round(b.get("lead", 0.0) + sum(b.get("clips", [])) + sum(b["gaps"]) + b.get("tail", 0.0), 2)
    beats.append(b)
TOTAL = round(t, 2)
BY_ID = {b["id"]: b for b in beats}
spoken = [b for b in beats if b["voice"]]
narr = [b for b in spoken if b["voice"] == "NARRATOR"]
cta = beats[-1]
hook_beats = [b for b in beats if b["part"] in ("HOOK", "HOOK 2")]

# ---------------------------------------------------------------- checks
hard, soft, info = [], [], []


def check(lst, ok, name, detail):
    lst.append((ok, name, detail))


words_total = sum(b["words"] for b in beats)
by_voice = {}
for b in spoken:
    by_voice[b["voice"]] = by_voice.get(b["voice"], 0) + b["words"]
freeze_len = sum(b["dur"] for b in beats if b["freeze"])
goal_words = NUM_WORDS.get(D.LIKE_GOAL, str(D.LIKE_GOAL))
next_part = NEXT_PART[D.EPISODE + 1]
narr_words = sum(b["words"] for b in narr)
narr_avg_talk = narr_words / sum(b["talk"] for b in narr)
narr_avg_beat = narr_words / sum(b["dur"] for b in narr)

# ---- the creator's direction (hard)
check(hard, TOTAL <= MAX_RUNTIME, f"Runtime up to about 75 s (<= {MAX_RUNTIME:.1f} s)", f"{TOTAL:.2f} s")
check(hard, BEATS_RANGE[0] <= len(beats) <= BEATS_RANGE[1], f"{BEATS_RANGE[0]}-{BEATS_RANGE[1]} beats",
      f"{len(beats)} beats")
bad = [f"{b['id']} {b['wps']:.2f}" for b in narr if b["wps"] > NARR_BEAT_MAX]
mx = max(narr, key=lambda b: b["wps"])
check(hard, not bad, f"No narrator beat over {NARR_BEAT_MAX:.1f} w/s (words / beat length)",
      ", ".join(bad) or f"max {mx['wps']:.2f} ({mx['id']})")
check(hard, NARR_AVG_RANGE[0] <= narr_avg_talk <= NARR_AVG_RANGE[1],
      f"Narrator average {NARR_AVG_RANGE[0]}-{NARR_AVG_RANGE[1]} w/s, scripted holds NOT counted as talk time",
      f"{narr_avg_talk:.2f} w/s ({narr_avg_beat:.2f} with the holds counted)")
long_s = [f"{b['id']}: '{s}' ({len(words_of(s))} w)" for b in spoken for s in b["sentences"]
          if len(words_of(s)) > SENTENCE_MAX_WORDS]
n_sent = sum(len(b["sentences"]) for b in spoken)
check(hard, not long_s, f"Short sentences: every sentence <= {SENTENCE_MAX_WORDS} words",
      ", ".join(long_s) or f"all {n_sent} sentences, longest "
      f"{max(len(words_of(s)) for b in spoken for s in b['sentences'])} words")
not_false = [b["id"] for b in beats if b.get("whisper", None) is not False]
check(hard, not not_false, "whisper=False on every beat (no whispered lines)",
      ", ".join(not_false) or f"all {len(beats)} beats False")
cast_bad = []
for b in spoken:
    if b["voice"] not in CAST:
        cast_bad.append(f"{b['id']}: {b['voice']} is not in VOICE_CAST")
    extra = [k for k in PER_LINE_VOICE_KEYS if k in D.BEATS[int(b["id"][1:]) - 1]]
    if extra:
        cast_bad.append(f"{b['id']}: per-line voice setting {extra}")
for v in D.VOICE_CAST:
    if not isinstance(v.get("speed"), (int, float)) or not isinstance(v.get("kokoro"), str) or "," in v["kokoro"]:
        cast_bad.append(f"{v['voice']}: needs exactly one Kokoro voice and one numeric speed")
check(hard, not cast_bad, "One voice, one speed, one level per speaker (set once in VOICE_CAST, never per line)",
      "; ".join(cast_bad) or ", ".join(f"{v['voice']} {v['kokoro']} x{v['speed']:.2f}" for v in D.VOICE_CAST))
copy_bad = []
for v in D.VOICE_CAST:
    if v.get("copies"):
        o = CAST.get(v["copies"])
        if not o or o["kokoro"] != v["kokoro"] or o["speed"] != v["speed"]:
            copy_bad.append(f"{v['voice']} != {v['copies']}")
        elif v["fx"] != ("wall muffle" if o["fx"] == "none" else f"{o['fx']} + wall muffle"):
            copy_bad.append(f"{v['voice']} fx '{v['fx']}' is not {v['copies']}'s chain + wall muffle")
        if "muffle" not in v["mix"].lower():
            copy_bad.append(f"{v['voice']}: the wall muffle is not in its mix")
copies = [v for v in D.VOICE_CAST if v.get("copies")]
check(hard, not copy_bad, "Copies use the copied person's exact voice, speed and chain (+ only the wall muffle)",
      "; ".join(copy_bad) or ", ".join(f"{v['voice']} = {v['copies']} + muffle" for v in copies))
digits = [b["id"] for b in beats if re.search(r"\d", b["narration"])]
check(hard, not digits, "No digits in the narration", ", ".join(digits) or "none")
hook_done = hook_beats[-1]["end"] if hook_beats else 0.0
check(hard, beats[0]["first_word_t"] <= HOOK_FIRST_WORD_MAX and hook_done <= HOOK_DONE_MAX,
      f"Hook: first words by {HOOK_FIRST_WORD_MAX:.1f} s, hook done by {HOOK_DONE_MAX:.1f} s",
      f"first words at {beats[0]['first_word_t']:.2f} s ({beats[0]['voice']}), hook done at {hook_done:.2f} s")
check(hard, goal_words in cta["narration"].lower() and f"part {next_part}" in cta["narration"].lower()
      and cta["freeze"], "The last beat is the freeze and names the like goal and the next part", cta["narration"])
check(hard, D.CTA_ALTERNATES[0][1] == cta["narration"], "CTA_ALTERNATES[0] equals the CTA line",
      D.CTA_ALTERNATES[0][0])
check(hard, freeze_len >= FREEZE_MIN, f"Freeze >= {FREEZE_MIN} s", f"{freeze_len:.2f} s")
n_shots = len(D.SHOT_PLAN)
plan_ids = [s for s, _ in D.SHOT_PLAN]
used = {s for b in beats for s in b["shots"]}
shot_bad = sorted(used - set(plan_ids)) + [f"{s} unused" for s in plan_ids if s not in used]
check(hard, SETUPS_RANGE[0] <= n_shots <= SETUPS_RANGE[1] and not shot_bad,
      f"{SETUPS_RANGE[0]}-{SETUPS_RANGE[1]} camera setups, every one used, none missing",
      f"{n_shots} setups" + (f"; {', '.join(shot_bad)}" if shot_bad else ""))
refs = sorted({r for n in D.LOGIC_NOTES for r in re.findall(r"\bB\d{2}\b", n)})
missing = [r for r in refs if r not in BY_ID]
unref = [n[:40] for n in D.LOGIC_NOTES if not re.search(r"\bB\d{2}\b", n)]
check(hard, not missing and not unref, "Every cause -> effect link names the beat(s) that show it, and they exist",
      (f"missing {missing}; " if missing else "") + (f"no beat named: {unref}" if unref else "")
      or f"{len(D.LOGIC_NOTES)} links, {len(refs)} beats referenced")
stamp_txt = f"RULE {D.RULE_NO}: BROKEN"
stamps = [b for b in beats if stamp_txt in b["onscreen"]]
check(hard, len(stamps) == 1, f"One '{stamp_txt}' stamp", f"{stamps[0]['id']} at {tc(stamps[0]['start'])}"
      if stamps else "none")
mism = [f"{b['id']} data {b['target_dur']:.2f} vs layout {b['premeasured']:.2f}" for b in beats
        if abs(b["premeasured"] - b["target_dur"]) > 0.011]
mism += [f"{b['id']} {len(b['sentences'])} sentences vs {len(b.get('clips', []))} clips" for b in spoken
         if len(b["sentences"]) != len(b.get("clips", []))]
check(hard, not mism, f"Beat lengths add up (lead + clips + {D.GAP} s gaps, or the beat's own gaps, + tail; one clip "
      f"per sentence)", "; ".join(mism) or "all beats")
own_gaps = [b for b in beats if b["gaps"] != [D.GAP] * len(b["gaps"])]
check(info, True, f"Beats with their own gaps between sentences (every other beat: {D.GAP} s)",
      "; ".join(f"{b['id']} {', '.join(f'{g:.2f}' for g in b['gaps'])} s" for b in own_gaps) or "none")
if MEASURED:
    gap_off = [f"{b['id']} data {b['gaps']} vs audio {b['audio'].get('gaps')}" for b in beats
               if b["audio"].get("gaps", b["gaps"]) != b["gaps"]]
    check(hard, not gap_off, "data.py's gaps are the ones the voices were placed with (audio/timing.json)",
          "; ".join(gap_off) or "all beats")
if MEASURED:
    off = [f"{b['id']} data {b['target_dur']:.2f}/{b.get('clips')} vs audio {b['dur']:.2f}/"
           f"{[round(x, 2) for x in b['audio'].get('clip_lens', [])]}" for b in beats
           if abs(b["target_dur"] - b["dur"]) > 0.005
           or [round(x, 2) for x in b["audio"].get("clip_lens", [])] != [round(x, 2) for x in b.get("clips", [])]]
    check(hard, not off, "data.py's dur and clips are the measured ones (audio/timing.json)",
          "; ".join(off) or f"all {len(beats)} beats")


def all_strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from all_strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from all_strings(v)


hits = sorted({w for name in dir(D) if name.isupper() for s in all_strings(getattr(D, name))
               for w in FORBIDDEN if w in s.lower()})
check(hard, not hits, "No forbidden platform or brand words (A9)", ", ".join(hits) or "none")

# ---- targets (soft: reported, do not fail the build)
odd = [f"{b['id']} {b['dur']:.2f} s" for b in narr if b["part"] not in ("HOOK", "HOOK 2") and not b["freeze"]
       and not (3.0 <= b["dur"] <= 6.0)]
check(soft, not odd, "Narrator beats about 3-6 s (hook and freeze excepted)", ", ".join(odd) or "all in range")
brody = [b for b in spoken if b["voice"] == "BRODY"]
bros = [b for b in brody if len(re.findall(r"\bbro\b", b["narration"].lower())) > 1]
check(soft, 2 <= len(brody) <= 4 and not bros, "Brody: 2-4 lines, at most one 'bro' each",
      ", ".join(f"{b['id']} {b['words']} w" for b in brody))
ell = sum(b["narration"].count("...") for b in beats)
check(soft, ell <= 3, "At most 3 '...' pauses", f"{ell}")
sent_rows = [(st, s, b["id"]) for b in spoken for st, s in zip(b["sentence_starts"], b["sentences"])]
same = [f"{a[2]}/{c[2]} '{first_word(a[1])}'" for a, c in zip(sent_rows, sent_rows[1:])
        if c[0] - a[0] <= 3.0 and first_word(a[1]) == first_word(c[1])]
check(soft, not same, "No two sentences within 3 s start with the same word", ", ".join(same) or "none")
laughs = [b for b in beats if b["laugh"]]
check(soft, 2 <= len(laughs) <= 4 and laughs and laughs[0]["start"] <= 30.0, "2-4 laughs, the first by 30 s",
      ", ".join(f"{b['id']} {tc(b['start'])}" for b in laughs))
peak = [b for b in beats if b["peak_at"] is not None]
peak_t = peak[0]["start"] + peak[0]["peak_at"] if peak else 0.0
check(soft, bool(peak) and 80 <= pct(peak_t, TOTAL) <= 90, "Scare peak (the loudest hit) at 80-90%",
      f"{peak[0]['id']} late third knock at {peak_t:.2f} s = {pct(peak_t, TOTAL):.1f}%" if peak else "none")
fr = next(b for b in beats if b["freeze"])
check(soft, 92 <= pct(fr["start"], TOTAL) <= 95, "Freeze at 92-95%", f"{fr['start']:.2f} s = "
      f"{pct(fr['start'], TOTAL):.1f}%")
check(soft, 10 <= cta["words"] <= 13 and 4.0 <= cta["dur"] <= 5.0, "CTA 10-13 words over a 4.0-5.0 s freeze beat",
      f"{cta['words']} words, {cta['dur']:.2f} s")
nosrc = [b["id"] for b in spoken if CAST.get(b["voice"], {}).get("copies") and not b["source"]]
check(soft, not nosrc, "Every copy line says where it comes from (the muffle's direction)",
      ", ".join(nosrc) or ", ".join(f"{b['id']}: {b['source']}" for b in spoken if b["source"]))
scares = [b for b in beats if b["part"] in ("TURN", "RULE BROKEN", "CLIFFHANGER") and b["hold"] > 0]
check(soft, len(scares) >= 3, "A hold or a silence after each scare (TURN onward)",
      ", ".join(f"{b['id']} {b['hold']:.2f} s" for b in beats if b["hold"] > 0))

# ---- information (no pass/fail)
cuts = 0
prev = None
for b in beats:
    if b["freeze"]:
        continue
    for j, s in enumerate(b["shots"]):
        key = (s, j == 0 and "punch-in" in b["camera"])
        if key != prev:
            cuts += 1
        prev = key
    cuts += b["extra_cuts"]
check(info, True, "Cuts (timeline segments, freeze excluded)", f"{cuts} cuts, one every {TOTAL / cuts:.1f} s on average")
check(info, True, "Narrator pace per beat (words / beat length; with the holds taken out)",
      ", ".join(f"{b['id']} {b['wps']:.2f}" + (f" ({b['wps_talk']:.2f})" if b["hold"] else "") for b in narr))
shares = {v: 100.0 * n / words_total for v, n in by_voice.items()}
check(info, True, "Words per voice", ", ".join(f"{v['voice']} {by_voice.get(v['voice'], 0)} "
                                               f"({shares.get(v['voice'], 0):.0f}%)" for v in D.VOICE_CAST))
hold_total = sum(b["hold"] for b in beats)
check(info, True, "Scripted holds (no voice; a picture or sound event)", f"{hold_total:.2f} s in "
      f"{sum(1 for b in beats if b['hold'])} beats")
last_laugh = laughs[-1] if laughs else None
if last_laugh:
    check(info, True, "Last laugh (A7 guide 69-72%)", f"{last_laugh['id']} ends at {pct(last_laugh['end'], TOTAL):.1f}%")
check(info, True, "Timing basis", timing_note)


# ---------------------------------------------------------------- outputs
def esc(x):
    return str(x).replace("|", "\\|").replace("\n", " ")


def voice_tag(b):
    if not b["voice"]:
        return "NO VOICE."
    v = CAST[b["voice"]]
    tag = f"VOICE: {b['voice']} ({v['kokoro']} x{v['speed']:.2f}"
    if v.get("copies"):
        tag += f", {v['copies']}'s exact chain + wall muffle, {b['source']}"
    return tag + ")."


def gaps_txt(b):
    """The silence between a beat's sentences, as the beat sheet prints it: '0.4', or each one where they differ."""
    g = b["gaps"]
    return f"{g[0]:g}" if len(set(g)) == 1 else " / ".join(f"{x:g}" for x in g)


out = {
    "series": D.SERIES, "episode": D.EPISODE, "title": D.TITLE, "story_version": D.STORY_VERSION,
    "like_goal": D.LIKE_GOAL, "target_wps": 2.7, "target_wps_range": list(NARR_AVG_RANGE),
    "status": ("story v2 approved; times measured from the rendered voice lines" if MEASURED else
               "story v2 (rewrite after the creator's notes), awaiting approval; times pre-measured from local Kokoro "
               "test renders, re-measured at step 2"),
    "gap_between_sentences": D.GAP,
    "voices": {v["voice"]: {"kokoro": v["kokoro"], "speed": v["speed"], "fx": v["fx"], "copies": v["copies"]}
               for v in D.VOICE_CAST},
    "beats": [{
        "id": b["id"], "start": b["start"], "end": b["end"], "narration": b["narration"], "shots": b["shots"],
        "sfx": (voice_tag(b) + " " + b["sfx"]).strip(), "music": b["music"],
        "onscreen_text": (b["onscreen"] + " Captions: " + b["captions"]).strip(), "emphasis": b["emphasis"],
        "voice": b["voice"], "sync_voice": None, "part": b["part"], "whisper": b["whisper"], "freeze": b["freeze"],
        "emotion": b["emotion"], "action": b["action"], "location": b["location"], "camera": b["camera"],
        "captions": b["captions"], "target_dur": b["target_dur"], "target_start": b["target_start"],
        "audio": b["audio"], "source": b["source"], "hold": b["hold"], "lead": b.get("lead", 0.0),
        "tail": b.get("tail", 0.0), "gaps": b["gaps"], "clips": b.get("clips", []), "sentences": b["sentences"],
        "sentence_starts": b["sentence_starts"], "words": b["words"], "wps": round(b["wps"], 2),
        "laugh": b["laugh"], "peak_at": b["peak_at"],
    } for b in beats],
    "shots": [{"id": s, "setup": d, "beats": [b["id"] for b in beats if s in b["shots"]]} for s, d in D.SHOT_PLAN],
    "references": [],
}

# ---- BEAT_SHEET.md
bs = [
    f"# Part {D.EPISODE} beat sheet: \"{D.TITLE}\" (story v{D.STORY_VERSION}, "
    + ("approved; times measured from the voices)" if MEASURED else "awaiting approval)"),
    "",
    f"Generated from `ep02/src/data.py` by `ep02/src/build.py`; never edit by hand. Rule {D.RULE_NO}: "
    f"\"{D.RULE_TEXT}\" Story clock: {D.CLOCK}",
    "",
    ("Times are measured from the rendered, cleaned voice lines (audio/timing.json)." if MEASURED else
     f"Times are pre-measured: every sentence was rendered locally with Kokoro at its voice's one fixed speed, placed "
     f"as its own clip with {D.GAP} s between sentences, plus the scripted lead, tail and holds. Step 2 renders the real "
     f"lines and re-measures. V.O. = heard, not on screen. One voice, one speed and one level per character; no "
     f"whispers."),
    "",
    "| Beat # | Start-End | Speaker | Exact line | Emotion + its visible body cue | On-screen action | Location | "
    "Camera shot | SFX (or \"none\") | Music mood | Captions plan | Audio duration |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
]
for b in beats:
    line = f"\"{b['narration']}\"" if b["narration"] else "none (sound-only)"
    spk = SPEAKER_LABEL[b["voice"]] + (f", {b['source']}" if b["source"] else "")
    v = CAST[b["voice"]]
    a_ = b["audio"]
    if a_:
        aud = (f"{b['dur']:.2f} s beat, measured = lead {b.get('lead', 0):.2f} + clips "
               + " + ".join(f"{c:.2f}" for c in a_.get("clip_lens", []))
               + (f" (+{gaps_txt(b)} s between)" if len(a_.get("clip_lens", [])) > 1 else "")
               + f" + tail {b.get('tail', 0):.2f}; {v['kokoro']} x{v['speed']:.2f}"
               + (", wall muffle" if v.get("copies") else "")
               + f"; {b['words']} w, {b['wps']:.2f} w/s"
               + (f"; hold {b['hold']:.2f} s" if b["hold"] else "")
               + (f"; approved {a_['approved_dur']:.2f} s at {tc(a_['approved_start'])}" if "approved_dur" in a_ else ""))
    else:
        aud = (f"{b['dur']:.2f} s beat = lead {b.get('lead', 0):.2f} + clips "
               + " + ".join(f"{c:.2f}" for c in b.get("clips", []))
               + (f" (+{gaps_txt(b)} s between)" if len(b.get("clips", [])) > 1 else "")
               + f" + tail {b.get('tail', 0):.2f}; {v['kokoro']} x{v['speed']:.2f}"
               + (", wall muffle" if v.get("copies") else "")
               + f"; {b['words']} w, {b['wps']:.2f} w/s"
               + (f"; hold {b['hold']:.2f} s" if b["hold"] else ""))
    bs.append("| " + " | ".join(esc(x) for x in [
        f"{b['id'][1:].lstrip('0')} ({b['part']})", f"{tc(b['start'])}-{tc(b['end'])}", spk, line, b["emotion"],
        b["action"] + ("" if b["onscreen"] in ("", "(none)") else f" OVERLAYS: {b['onscreen']}"), b["location"],
        b["camera"], b["sfx"] or "none", b["music"], b["captions"], aud]) + " |")
bs.append("")
BEAT_SHEET = "\n".join(bs)


# ---- SCRIPT.md
def fmt_rows(rows):
    return "\n".join(f"| {'PASS' if ok else '**CHECK**'} | {esc(n)} | {esc(d)} |" for ok, n, d in rows)


readthrough = []
for b in beats:
    head = f"**{b['id']}** `{tc(b['start'])}` "
    who = READ_WHO[b["voice"]] + (f", {b['source']}" if b["source"] else "")
    body = f"{head}_{esc(b['action'])}_  \n**{who}:** {b['narration']}"
    if b["onscreen"] not in ("", "(none)"):
        body += f"  \n*Overlays:* {esc(b['onscreen'])}"
    readthrough.append(body)

voice_rows = "\n".join(
    f"| **{v['voice']}** | {esc(v['who'])} | {v['kokoro']} | {v['speed']:.2f} | {esc(v['fx'])} | {esc(v['plan'])} "
    f"| {esc(v['mix'])} |" for v in D.VOICE_CAST)
voice_lines = []
for v in D.VOICE_CAST:
    bl = [b for b in spoken if b["voice"] == v["voice"]]
    voice_lines.append(f"**{v['voice']}** ({sum(b['words'] for b in bl)} words, {len(bl)} "
                       f"line{'s' if len(bl) != 1 else ''})\n")
    voice_lines += [f"- {b['id']} @ {tc(b['start'])} ({b['dur']:.2f} s): {b['narration']}" for b in bl]
    voice_lines.append("")
plants = "\n".join(f"| {esc(a)} | {esc(b)} | {esc(c)} |" for a, b, c in D.PLANTS)
cta_rows = "\n".join(f"| {g} | {line} | {card} |" for g, line, card in D.CTA_ALTERNATES)
notes_rows = "\n".join(f"| {esc(n)} | {esc(r)} |" for n, r in D.NOTES_RESPONSE)
vq_rows = "\n".join(f"| {esc(q)} | {esc(a)} |" for q, a in D.VIEWER_QUESTIONS)
shot_rows = "\n".join(f"| {s} | {', '.join(x['beats'])} | {esc(d)} |"
                      for (s, d), x in zip(D.SHOT_PLAN, out["shots"]))
stamp = stamps[0] if stamps else beats[0]
nar_bar = ", ".join(f"{v['voice'].lower()} {by_voice.get(v['voice'], 0)}" for v in D.VOICE_CAST)
broken_in = beats[beats.index(stamp) - 1]["id"]
stamp_t = stamp["sentence_starts"][0] + stamp["clips"][0] - 0.35 if stamp.get("clips") else stamp["start"]

S = []
S += [f"# Don't Open The Door, Part {D.EPISODE}: \"{D.TITLE}\" (Script)", "",
      STATUS_LINE, "",
      ("Every time below is measured from the rendered voice lines." if MEASURED else
       "Nothing has been rendered for story v2. The voice renders, storyboard, clips and video in `ep02/audio`, "
       "`storyboard`, `render`, `edit` and `final` belong to the rejected v1 and are stale. The times below are "
       "pre-measured: each sentence rendered locally with Kokoro at its voice's one fixed speed, "
       f"{D.GAP} s between sentences, plus the scripted silences. Step 2 renders the real lines and re-measures."), "",
      "| | |", "|---|---|",
      f"| **Series** | {D.SERIES} |",
      f"| **Episode** | Part {D.EPISODE}, \"{D.TITLE}\" (story v{D.STORY_VERSION}) |",
      f"| **Rule** | {D.RULE_NO}: \"{D.RULE_TEXT}\" (broken on screen in {broken_in}; "
      f"the stamp lands on 'voice' in {stamp['id']}, about {tc(stamp_t)}) |",
      f"| **Story clock** | {D.CLOCK} |",
      f"| **Runtime** | {TOTAL:.2f} s, one cut for YouTube Shorts and TikTok |",
      f"| **Spoken words** | {words_total} ({nar_bar}) |",
      f"| **Narrator pace** | {narr_avg_beat:.2f} words/s across the narrator's beats ({narr_avg_talk:.2f} with the "
      f"scripted holds taken out); slowest beat {min(narr, key=lambda b: b['wps'])['wps']:.2f}, fastest "
      f"{mx['wps']:.2f} ({mx['id']}) |",
      f"| **Voices** | " + "; ".join(f"{v['voice']} {v['kokoro']} x{v['speed']:.2f}" for v in D.VOICE_CAST)
      + ". One speed and one level each, every line; no whispers, no pitch shifts |",
      f"| **Beats / setups / cuts** | {len(beats)} beats, {n_shots} camera setups, {cuts} cuts |",
      f"| **Like goal** | {D.LIKE_GOAL:,} likes, end card **{D.CTA_ALTERNATES[0][2]}** (set the real number from "
      f"Part 1's first 48 hours) |",
      "| **Source of truth** | `ep02/src/data.py`, built by `ep02/src/build.py` into this file, BEAT_SHEET.md, "
      "beats.json and narration.txt |", "",
      "**The episode in one breath:** " + D.SUMMARY, "", "---", "",
      "## What changed after your notes", "",
      "| Your note on v1 | What v2 does |", "|---|---|", notes_rows, "", "---", ""] + ([
      "## What changed at the rough cut", "",
      "The rough cut was approved with these decisions; the voices were re-placed (no line re-rendered) and the "
      "picture, the sound and the export rebuilt and re-checked.", "",
      "| Decision | What it does |", "|---|---|",
      "\n".join(f"| {esc(n)} | {esc(r)} |" for n, r in getattr(D, "ROUGH_CUT_DECISIONS", [])), "", "---", ""]
      if getattr(D, "ROUGH_CUT_DECISIONS", None) else []) + [
      "## 1. Read-through", "",
      "Every line in order, with what we see. The full per-beat production columns are in `BEAT_SHEET.md`.", "",
      "\n\n".join(readthrough), "", "---", "",
      "## 2. How the dots connect", "",
      "**In one line:** " + D.CHAIN_SHORT, "",
      "Each link is said or shown on screen in the beat named:", ""]
S += [f"{i}. {n}" for i, n in enumerate(D.LOGIC_NOTES, 1)]
S += ["", "---", "",
      "## 3. Questions a first-time viewer might ask", "",
      "| Question | Where the episode answers it |", "|---|---|", vq_rows, "",
      "**Checked against the bible's monster rules (section 6) and the do-not-copy list:**", ""]
S += [f"- {c}" for c in D.CANON_CHECKS]
S += ["", "---", "",
      "## 4. Voices", "",
      "One voice, one speed and one level per character, for every line. No whispering, no emotional delivery, no "
      "pitch shifts and no per-line speed changes. A copy is the copied person's exact render; the only difference is "
      "a light muffle because it comes through a wall or a door.", "",
      "| Voice | Who | Kokoro voice | Speed | Effects | Plan (rendered at step 2) | Mix |",
      "|---|---|---|---|---|---|---|", voice_rows, "",
      "**Lines per voice:**", ""] + voice_lines + [
      "---", "",
      "## 5. Overlays", "",
      getattr(D, "RULES_OVERLAY_INTRO", "The rules overlay, exact text:"), "",
      "```text", *D.RULES_OVERLAY, "```", ""] + [f"- {o}" for o in D.OVERLAYS] + [
      "", "---", "",
      "## 6. Plants, payoffs and comment bait", "",
      "| Plant | Where | What |", "|---|---|---|", plants, "",
      "**What the comments will argue about:**", ""] + [f"- {c}" for c in D.COMMENT_BAIT] + [
      "", "---", "",
      "## 7. Where this departs from the house rules or the bible (please approve or veto)", ""] + [
      f"{i}. {d}" for i, d in enumerate(D.DEVIATIONS, 1)] + [
      "", "---", "",
      "## 8. Bible changes this story needs (applied to SERIES_BIBLE.md only after you approve)", "",
      "Each change says what it does to Episodes 3-8.", ""] + [
      f"{i}. {d}" for i, d in enumerate(D.BIBLE_ADDITIONS, 1)] + [
      "", "---", "",
      "## 9. Alternate CTA lines (same beat, same timing)", "",
      "| Goal | Spoken CTA | End card |", "|---|---|---|", cta_rows, "", "---", "",
      "## 10. Shot plan (camera setups; locked at step 3)", "",
      "| Setup | Beats | What it is |", "|---|---|---|", shot_rows, "", "---", "",
      "## 11. Build checks", "",
      "Hard checks (the creator's direction for Part 2 on, plus the house checks that still apply; the build fails on "
      "any):", "",
      "| Result | Check | Value |", "|---|---|---|", fmt_rows(hard), "",
      "Targets (reported, not fatal):", "",
      "| Result | Check | Value |", "|---|---|---|", fmt_rows(soft), "",
      "Numbers for reference:", "",
      "| | Measure | Value |", "|---|---|---|",
      "\n".join(f"| info | {esc(n)} | {esc(d)} |" for _, n, d in info), ""]
SCRIPT = "\n".join(S)
check(hard, STATUS_LINE in SCRIPT.splitlines(), "SCRIPT.md status line", STATUS_LINE)

NARR = "\n".join(b["narration"] for b in spoken) + "\n"

# ---------------------------------------------------------------- report + write
print(f"Part {D.EPISODE} '{D.TITLE}' v{D.STORY_VERSION}: {TOTAL:.2f} s, {words_total} words, {len(beats)} beats, "
      f"{n_shots} setups, {cuts} cuts; narrator {narr_avg_beat:.2f} w/s ({narr_avg_talk:.2f} without holds)")
for title, rows in [("HARD", hard), ("TARGETS", soft), ("INFO", info)]:
    print(f"-- {title}")
    for ok, n, d in rows:
        print(f"  {'ok ' if ok else 'XX '} {n}: {d}")
if "--check" not in sys.argv:
    files = {EP / "beats.json": json.dumps(out, indent=2, ensure_ascii=False) + "\n", EP / "BEAT_SHEET.md": BEAT_SHEET,
             EP / "SCRIPT.md": SCRIPT, EP / "narration.txt": NARR}
    for p, txt in files.items():
        p.write_text(txt)
        print("wrote", p.relative_to(EP.parent.parent.parent))
sys.exit(0 if all(ok for ok, _, _ in hard) else 1)
