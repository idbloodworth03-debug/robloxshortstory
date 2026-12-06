#!/usr/bin/env python3
"""Build Part 4 ("Never Dark") story deliverables from data.py, and run the checks.

Writes (never hand-edit them):
    series/dont-open-the-door/ep04/beats.json      (Part 3's schema: each beat's shots for contact_sheet.py, plus extra
                                                    fields: segments, cuts, marks, holds, the measured audio)
    series/dont-open-the-door/ep04/BEAT_SHEET.md   (VIDEO_RULES step 1's columns)
    series/dont-open-the-door/ep04/SCRIPT.md
    series/dont-open-the-door/ep04/narration.txt   (one spoken beat per line, Part 3's format; exactly as approved)

Usage: python3 series/dont-open-the-door/ep04/src/build.py [--check]   (--check: report only, write nothing)
Exit code 1 if any hard check fails.

The checks follow the creator's direction from Part 2 on (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON"):
one story line, every cause visible or said, short sentences, no beat over 3.0 words per second, and one voice, one
speed and one level per character with no whispers. Part 4 adds: the story as approved on 2026-12-06 produced with
the decided open choices ("Just do what you think is best", 2026-12-06: every sentence and speaker exactly, question
13's two rewordings in; narration.txt that text byte for byte); the runtime within 1.0 s of the outline's 80.72 s and
never over 86.0 s; GUEST-DRIVER = DRIVER's exact chain + only the light wall muffle (Part 2's copy rule); the monster
frozen in every shot it is in and off screen after B08's cut on 'One'; the scripted holds moved by at most 0.2 s; the
decided items applied (Q13 rewordings in the track, the as-written renders kept aside; Q14 the dryer keeps tumbling;
Q15 the 5:21 AM stamp).
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import data as D  # noqa: E402
import voices as V  # noqa: E402

EP = HERE.parent
REPO = EP.parent.parent.parent
APPROVED_TXT = (f"story v{D.STORY_VERSION} \"{D.TITLE}\", approved by the creator on {D.APPROVAL_DATE} "
                f"(\"{D.APPROVAL_REPLY}\"); production follows OUTLINE.md with the decided open choices "
                f"(\"{D.DECIDED_REPLY}\", {D.DECIDED_DATE}: every question its default)")
STATUS_LINE_DRAFT = f"Status: {APPROVED_TXT}; times pre-measured (step 2 not run)."
STATUS_LINE_MEASURED = f"Status: {APPROVED_TXT}; step 2 done: every time below is measured from the rendered voices."

NUM_WORDS = {250: "two hundred fifty", 500: "five hundred", 1000: "one thousand", 2500: "twenty-five hundred"}
NEXT_PART = {2: "two", 3: "three", 4: "four", 5: "five", 6: "six"}
SPEAKER_LABEL = {"NARRATOR": "NARRATOR (Milo, V.O.)", "BRODY": "BRODY", "DRIVER": "DRIVER",
                 "GUEST-DRIVER": "GUEST-DRIVER (the copy)", None: "(no words)"}
READ_WHO = {"NARRATOR": "MILO (V.O.)", "BRODY": "BRODY", "DRIVER": "DRIVER",
            "GUEST-DRIVER": "GUEST-DRIVER (it, in last night's driver's voice)"}
CAST = {v["voice"]: v for v in D.VOICE_CAST}
# VIDEO_RULES A9 (never on screen, in prompts or upload text), plus the real delivery and food brands this episode's
# story is near (SnackSprint is the bible's made-up app).
FORBIDDEN = ["roblox", "lego", "minifigure", "minecraft", "doordash", "ubereats", "uber eats", "grubhub", "postmates",
             "instacart", "mcdonald", "chick-fil-a", "burger king", "kfc", "wendy's"]
PER_LINE_VOICE_KEYS = ["speed", "pitch", "rate", "whisper_amount", "emotion_tag", "style", "kokoro", "fx", "gain"]
LIGHTS = {"beam", "propped beam"}  # the light on it in each shot it is in (always the old flashlight in Part 4)
COMIC = r"bwomp|boing|boop|bloop|slide.whistle|kazoo|rimshot|sad trombone|comic"
PART2_MUFFLE_F = REPO / "series" / "dont-open-the-door" / "ep02" / "src" / "voices.py"

# ---- story-level numbers (the creator's direction; Part 4's approved departures)
BEATS_RANGE = (14, 20)
NARR_AVG_RANGE = (2.5, 2.9)
BEAT_WPS_MAX = 3.0
SENTENCE_MAX_WORDS = 9
SETUPS_RANGE = (12, 16)  # bible section 3
HOOK_FIRST_WORD_MAX = 1.0
HOOK_DONE_MAX = 6.0      # the outline's 3-6 s window for "If his shadow hits its hand, it moves."
FREEZE_MIN = 4.5
NORMAL_LEAD, NORMAL_TAIL = 0.3, 0.5  # the outline's "holds out" rule: a lead over 0.3 s or a tail over 0.5 s is a hold


def words_of(text):
    return [w for w in text.split() if re.search(r"[A-Za-z0-9]", w)]


def sentences_of(text):
    return [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]


def first_word(text):
    w = words_of(text)
    return re.sub(r"[^a-z']", "", w[0].lower()) if w else ""


def bare(w):
    return re.sub(r"[^A-Za-z']", "", w)


def tc(t):
    m, s = divmod(round(t, 2), 60)
    return f"{int(m)}:{s:05.2f}"


def pct(t, total):
    return 100.0 * t / total


def collapse(seq):
    out = []
    for s in seq:
        if not out or out[-1] != s:
            out.append(s)
    return out


def pan_of(spk, b):
    """Where a speaker of beat b sits in the voice track: a copy by where it comes from (voices.py PAN_BY_SOURCE, on
    the beat's source for that speaker), else its one PAN_SPEAKER place (voice_lines.py's clip_pan)."""
    if spk in V.COPIES:
        src = (b["sources"].get(spk) if b else None) or ""
        return next((p for key, p in V.PAN_BY_SOURCE if key in src), None)
    return V.PAN_SPEAKER.get(spk, 0.0)


# ---------------------------------------------------------------- timeline
# Step 2 (audio first) writes audio/timing.json from the rendered lines. It is used only if it was made for this story
# version and has the same beats; otherwise the pre-measured lengths in data.py stand.
TIMING_F = EP / "audio" / "timing.json"
MANIFEST_F = EP / "audio" / "lines" / "manifest.json"
WORDS_F = EP / "audio" / "word_times.json"
ALT_F = EP / "audio" / "alternates" / "alternates.json"
TJ, TIMING = None, None
timing_note = "no audio/timing.json yet"
if TIMING_F.exists():
    tj = json.loads(TIMING_F.read_text())
    tv = tj.get("story_version", 1)
    if tv != D.STORY_VERSION:
        timing_note = f"audio/timing.json is from story v{tv}: ignored"
    elif len(tj.get("beats", {})) != len(D.BEATS):
        timing_note = f"audio/timing.json has {len(tj['beats'])} beats, data.py {len(D.BEATS)}: ignored"
    else:
        TJ, TIMING = tj, tj["beats"]
        timing_note = "times measured from the rendered lines (audio/timing.json)"
MEASURED = TIMING is not None
MANIFEST = json.loads(MANIFEST_F.read_text()) if MEASURED and MANIFEST_F.exists() else []
WORDS = {}
if MEASURED and WORDS_F.exists():
    for ln in json.loads(WORDS_F.read_text())["lines"]:
        WORDS[(ln["beat"], ln["sentence"])] = ln["words"]
ALT = json.loads(ALT_F.read_text()) if ALT_F.exists() else None
STATUS_LINE = STATUS_LINE_MEASURED if MEASURED else STATUS_LINE_DRAFT
print("timing:", timing_note)

beats = []
t = 0.0
for i, src in enumerate(D.BEATS, 1):
    b = dict(src)
    b["id"] = f"B{i:02d}"
    for k, v in dict(freeze=False, hold=0.0, hold_in=None, hold_min=None, laugh=False, source=None, peak_at=None,
                     continues=False, gaps=None, speakers=None, sources=None, marks=[]).items():
        b.setdefault(k, v)
    b["data_dur"] = src["dur"]
    b["target_dur"] = D.OUTLINE_TARGETS[b["id"]]
    b["target_start"] = D.OUTLINE_STARTS[b["id"]]
    b["audio"] = TIMING[b["id"]] if MEASURED else None
    if MEASURED:
        b["dur"] = TIMING[b["id"]]["dur"]
    b["start"] = round(t, 2)
    t += b["dur"]
    b["end"] = round(t, 2)
    b["sentences"] = sentences_of(b["narration"]) if b["voice"] else []
    b["speakers"] = list(b["speakers"] or [b["voice"]] * len(b["sentences"]))
    b["mixed"] = len(set(b["speakers"])) > 1
    b["sources"] = dict(b["sources"] or ({b["voice"]: b["source"]} if b["source"] else {}))
    if b["source"] is None and b["voice"] in b["sources"]:
        b["source"] = b["sources"][b["voice"]]
    b["words"] = len(words_of(b["narration"]))
    b["wps"] = b["words"] / b["dur"] if b["words"] else 0.0
    b["gaps"] = list(b["gaps"] or [D.GAP] * max(0, len(b["clips"]) - 1))
    assert len(b["gaps"]) == max(0, len(b["clips"]) - 1), (b["id"], "one gap per pair of sentences")
    # the house "holds out" pace (Part 3's): leads over 0.3 s, tails over 0.5 s and gaps over GAP are held silence
    b["held"] = (max(0.0, b["lead"] - NORMAL_LEAD) + max(0.0, b["tail"] - NORMAL_TAIL)
                 + sum(max(0.0, g - D.GAP) for g in b["gaps"])) if b["voice"] else b["dur"]
    # the outline's "holds out" pace (section 6): only leads over 0.3 s and tails over 0.5 s; its gaps count as talk
    b["held_outline"] = max(0.0, b["lead"] - NORMAL_LEAD) + max(0.0, b["tail"] - NORMAL_TAIL)
    b["talk"] = b["dur"] - b["held"]
    b["wps_talk"] = b["words"] / b["talk"] if b["words"] else 0.0
    rows, n_s = [], len(b["sentences"])
    for k, (s_, spk) in enumerate(zip(b["sentences"], b["speakers"])):
        c = b["clips"][k] if k < len(b["clips"]) else 0.0
        talk, span, talk_o = c, c, c
        if k == 0:
            talk, span, talk_o = talk + min(b["lead"], NORMAL_LEAD), span + b["lead"], talk_o + min(b["lead"], NORMAL_LEAD)
        if k < n_s - 1:
            talk, span, talk_o = talk + min(b["gaps"][k], D.GAP), span + b["gaps"][k], talk_o + b["gaps"][k]
        else:
            talk, span, talk_o = talk + min(b["tail"], NORMAL_TAIL), span + b["tail"], talk_o + min(b["tail"], NORMAL_TAIL)
        rows.append({"k": k + 1, "speaker": spk, "text": s_, "words": len(words_of(s_)), "talk": talk, "span": span,
                     "talk_outline": talk_o})
    b["rows"] = rows
    s_t, starts = b["start"] + b["lead"], []
    for k, c in enumerate(b["clips"]):
        starts.append(round(s_t, 2))
        s_t += c + (b["gaps"][k] if k < len(b["gaps"]) else 0.0)
    if MEASURED and b["audio"].get("clips"):
        starts = [round(c["start"], 2) for c in b["audio"]["clips"]]
    b["sentence_starts"] = starts
    b["first_word_t"] = starts[0] if starts else b["start"]
    b["premeasured"] = (round(b["lead"] + sum(b["clips"]) + sum(b["gaps"]) + b["tail"], 2) if b["voice"]
                        else b["data_dur"])
    b["segments"] = [{"at": 0.0, "setup": b["first"], "what": "beat start" + (" (carries on)" if b["continues"] else "")}]
    b["segments"] += [{"at": a, "setup": s, "what": w} for a, s, w in b["cuts"]]
    beats.append(b)
TOTAL = round(t, 2)
BY_ID = {b["id"]: b for b in beats}
spoken = [b for b in beats if b["voice"]]
narr = [b for b in spoken if b["voice"] == "NARRATOR" and not b["mixed"]]
cta = beats[-1]
hook_beats = [b for b in beats if b["part"] in ("HOOK", "HOOK 2")]


def word_t(bid, word, which="start"):
    """A word's time on the episode timeline: measured (word_times.json) once step 2 has run, else estimated from the
    pre-measured clips (spread over the sentence by letters)."""
    b = BY_ID[bid]
    key = re.sub(r"[^a-z']", "", word.lower())
    for k, s_ in enumerate(b["sentences"], 1):
        ws = s_.split()
        idx = [i for i, w in enumerate(ws) if re.sub(r"[^a-z']", "", w.lower()) == key]
        if not idx:
            continue
        i = idx[0]
        if (bid, k) in WORDS:
            return WORDS[(bid, k)][i][which]
        st, c = b["sentence_starts"][k - 1], b["clips"][k - 1]
        n = sum(len(w) for w in ws)
        a = st + c * sum(len(w) for w in ws[:i]) / n
        return a if which == "start" else st + c * sum(len(w) for w in ws[:i + 1]) / n
    raise KeyError((bid, word))


def anchor_t(bid, anchor):
    return BY_ID[bid]["start"] + anchor if not isinstance(anchor, str) else word_t(bid, anchor)


# ---------------------------------------------------------------- checks
hard, soft, info = [], [], []


def check(lst, ok, name, detail):
    lst.append((ok, name, detail))


words_total = sum(b["words"] for b in beats)
by_voice = {}
for b in spoken:
    for r in b["rows"]:
        by_voice[r["speaker"]] = by_voice.get(r["speaker"], 0) + r["words"]
freeze_len = sum(b["dur"] for b in beats if b["freeze"])
goal_words = NUM_WORDS.get(D.LIKE_GOAL, str(D.LIKE_GOAL))
next_part = NEXT_PART[D.EPISODE + 1]
narr_rows = [r for b in spoken for r in b["rows"] if r["speaker"] == "NARRATOR"]
narr_words = sum(r["words"] for r in narr_rows)
narr_avg_talk = narr_words / sum(r["talk"] for r in narr_rows)
narr_avg_beat = narr_words / sum(r["span"] for r in narr_rows)
narr_rows_nocta = [r for b in spoken if not b["freeze"] for r in b["rows"] if r["speaker"] == "NARRATOR"]
narr_avg_talk_nocta = sum(r["words"] for r in narr_rows_nocta) / sum(r["talk"] for r in narr_rows_nocta)
# the outline's own measure (section 6): the 12 narrator-only beats, leads over 0.3 s and tails over 0.5 s out
narr_outline = sum(b["words"] for b in narr) / sum(b["dur"] - b["held_outline"] for b in narr)
NARR = "\n".join(b["narration"] for b in spoken) + "\n"

# ---- the creator's direction (hard)
dev = TOTAL - D.RUNTIME_TARGET
check(hard, TOTAL <= D.RUNTIME_MAX and (abs(dev) <= D.RUNTIME_TOL + 1e-9 or bool(D.RUNTIME_REASON)),
      f"Runtime <= {D.RUNTIME_MAX:.1f} s and within {D.RUNTIME_TOL:.1f} s of the outline's {D.RUNTIME_TARGET:.2f} s",
      f"{TOTAL:.2f} s ({dev:+.2f} s)" + (f"; reason: {D.RUNTIME_REASON}" if D.RUNTIME_REASON else ""))
check(hard, BEATS_RANGE[0] <= len(beats) <= BEATS_RANGE[1] and len(beats) == 18,
      f"18 beats, all spoken ({BEATS_RANGE[0]}-{BEATS_RANGE[1]})",
      f"{len(beats)} beats ({len(spoken)} spoken)")
bad = [f"{b['id']} {b['wps']:.2f}" for b in spoken if b["wps"] > BEAT_WPS_MAX]
mx = max(spoken, key=lambda b: b["wps"])
check(hard, not bad, f"No beat over {BEAT_WPS_MAX:.1f} w/s over its own length (every speaker)",
      ", ".join(bad) or f"max {mx['wps']:.2f} ({mx['id']}, {'+'.join(dict.fromkeys(mx['speakers']))})")
long_s = [f"{b['id']}: '{s}' ({len(words_of(s))} w)" for b in spoken for s in b["sentences"]
          if len(words_of(s)) > SENTENCE_MAX_WORDS]
n_sent = sum(len(b["sentences"]) for b in spoken)
longest = max(len(words_of(s)) for b in spoken for s in b["sentences"])
check(hard, not long_s, f"Short sentences: every sentence <= {SENTENCE_MAX_WORDS} words",
      ", ".join(long_s) or f"all {n_sent} sentences, longest {longest} words")
not_false = [b["id"] for b in beats if b.get("whisper", None) is not False]
nt_bad = []
if re.search(r"\d", NARR):
    nt_bad.append("a digit")
if "..." in NARR or "\u2026" in NARR:
    nt_bad.append("'...'")
if re.search(r"whisper|\(|\[", NARR, re.I):
    nt_bad.append("a whisper or stage tag")
check(hard, not not_false and not nt_bad, "narration.txt: no digits, no '...', no whispers (whisper=False on every "
      "beat)", "; ".join(nt_bad + [f"whisper not False: {not_false}"] * bool(not_false))
      or f"none; all {len(beats)} beats whisper=False")

# the approved lines, exactly (OUTLINE.md section 4 and narration.txt as approved), and narration.txt unchanged
lock_bad = []
for bid, want in D.APPROVED_LINES.items():
    got = [(s, t_) for s, t_ in zip(BY_ID[bid]["speakers"], BY_ID[bid]["sentences"])]
    if got != [tuple(x) for x in want]:
        lock_bad.append(f"{bid} is {got}, approved {want}")
if set(D.APPROVED_LINES) != set(BY_ID):
    lock_bad.append("APPROVED_LINES and the beats name different beats")
on_disk = (EP / "narration.txt").read_text() if (EP / "narration.txt").exists() else None
if NARR != D.APPROVED_NARRATION:
    lock_bad.append("the generated narration is not the approved narration")
if on_disk is not None and on_disk != D.APPROVED_NARRATION:
    lock_bad.append("narration.txt on disk is not the approved narration")
check(hard, not lock_bad, "The approved story, exactly: every sentence and its speaker as OUTLINE.md section 4 (with "
      "question 13's two rewordings); narration.txt that text, byte for byte", "; ".join(lock_bad)
      or f"{n_sent} sentences in {len(beats)} beats; narration.txt {len(NARR.encode())} bytes, as approved and decided")

# one voice, one speed, one level per speaker: VOICE_CAST, voices.py and (once rendered) every clip agree
cast_bad = []
for b in spoken:
    if len(b["speakers"]) != len(b["sentences"]) or b["speakers"][0] != b["voice"]:
        cast_bad.append(f"{b['id']}: speakers {b['speakers']} (one per sentence, the first = voice)")
    cast_bad += [f"{b['id']}: speaker {s} is not in VOICE_CAST" for s in set(b["speakers"]) if s not in CAST]
    extra = [k for k in PER_LINE_VOICE_KEYS if k in D.BEATS[int(b["id"][1:]) - 1]]
    if extra:
        cast_bad.append(f"{b['id']}: per-line voice setting {extra}")
for v in D.VOICE_CAST:
    if not isinstance(v.get("speed"), (int, float)) or not isinstance(v.get("kokoro"), str) or "," in v["kokoro"]:
        cast_bad.append(f"{v['voice']}: needs exactly one Kokoro voice and one numeric speed")
    if v.get("copies"):
        continue  # a copy is checked against the person it copies (below)
    rv = V.VOICES.get(v["voice"])
    if not rv or rv[0] != v["kokoro"] or rv[1] != v["speed"]:
        cast_bad.append(f"{v['voice']}: voices.py renders {rv}, VOICE_CAST says {v['kokoro']} x{v['speed']}")
    elif (rv[2] is None) != (v["fx"] == "none"):
        cast_bad.append(f"{v['voice']}: fx '{v['fx']}' vs voices.py chain {rv[2]}")
    elif rv[2] and V.FX[rv[2]] not in v["fx"]:
        cast_bad.append(f"{v['voice']}: VOICE_CAST fx does not name voices.py's chain '{V.FX[rv[2]]}'")
if V.FX.get("bright") != "highpass=f=120,treble=g=3" or V.VOICES["BRODY"] != ("am_puck", 1.15, "bright"):
    cast_bad.append("BRODY is not am_puck x1.15 with exactly highpass=f=120,treble=g=3")
if V.VOICES["NARRATOR"] != ("am_adam", 1.09, None):
    cast_bad.append("NARRATOR is not am_adam x1.09, dry")
if V.VOICES.get("DRIVER") != ("am_michael", 1.00, None):
    cast_bad.append("DRIVER is not am_michael x1.00, dry")
LEAD_OK = {k: v["lead"] for k, v in V.TTS_FIX.items() if v.get("lead")}
for m in MANIFEST:
    src_spk = V.COPIES.get(m["speaker"], m["speaker"])
    want = V.VOICES[src_spk]
    fx_l = ([V.FX[want[2]]] if want[2] else []) + ([V.MUFFLE] if m["speaker"] in V.COPIES else [])
    want_fx = ",".join(fx_l) or "none"
    stray_lead = m.get("tts_lead") and LEAD_OK.get(f"{m['beat']}_s{m['sentence']}") != m["tts_lead"]
    if (m["kokoro"], m["speed"], m["fx"]) != (want[0], want[1], want_fx) or stray_lead:
        cast_bad.append(f"{m['file']}: rendered {m['kokoro']} x{m['speed']} {m['fx']}")
    if m["beat"] in BY_ID and BY_ID[m["beat"]]["speakers"][m["sentence"] - 1] != m["speaker"]:
        cast_bad.append(f"{m['file']}: rendered as {m['speaker']}, the beat says "
                        f"{BY_ID[m['beat']]['speakers'][m['sentence'] - 1]}")
    if m["beat"] in BY_ID and m["pan"] != pan_of(m["speaker"], BY_ID[m["beat"]]):
        cast_bad.append(f"{m['file']}: placed at pan {m['pan']}, not {pan_of(m['speaker'], BY_ID[m['beat']])}")
spread = (max(m["lufs"] for m in MANIFEST) - min(m["lufs"] for m in MANIFEST)) if MANIFEST else 0.0
if MANIFEST and spread > 0.1:
    cast_bad.append(f"clip loudness spread {spread:.3f} dB (D3: within about 0.1 dB)")
check(hard, not cast_bad, "Speakers' voices fixed: one voice, one speed, one level each (VOICE_CAST = voices.py = "
      "every rendered clip; no per-line settings; each speaker in its one place; clip loudness within 0.1 dB)",
      "; ".join(cast_bad) or ", ".join(f"{v['voice']} {v['kokoro']} x{v['speed']:.2f}" for v in D.VOICE_CAST)
      + (f"; {len(MANIFEST)} clips, loudness spread {spread:.3f} dB" if MANIFEST else ""))

# GUEST-DRIVER = DRIVER's exact chain + only the light wall muffle (Part 2's copy rule), purple jitter captions
copy_bad = []
gd, drv = CAST.get("GUEST-DRIVER"), CAST.get("DRIVER")
if not gd or not drv or gd.get("copies") != "DRIVER":
    copy_bad.append("VOICE_CAST has no GUEST-DRIVER copying DRIVER")
else:
    if (gd["kokoro"], gd["speed"]) != (drv["kokoro"], drv["speed"]):
        copy_bad.append(f"GUEST-DRIVER {gd['kokoro']} x{gd['speed']} != DRIVER {drv['kokoro']} x{drv['speed']}")
    if gd["fx"] != ("wall muffle" if drv["fx"] == "none" else f"{drv['fx']} + wall muffle"):
        copy_bad.append(f"GUEST-DRIVER fx '{gd['fx']}' is not DRIVER's chain + wall muffle")
    if "muffle" not in gd["mix"].lower() or "#B58CFF" not in gd["mix"]:
        copy_bad.append("GUEST-DRIVER's mix does not name the wall muffle and the purple captions")
if V.COPIES != {"GUEST-DRIVER": "DRIVER"}:
    copy_bad.append(f"voices.py COPIES is {V.COPIES}")
p2 = re.search(r"^MUFFLE = '([^']*)'", PART2_MUFFLE_F.read_text(), re.M) if PART2_MUFFLE_F.exists() else None
if V.MUFFLE != D.WALL_MUFFLE_CHAIN or not p2 or p2.group(1) != V.MUFFLE:
    copy_bad.append(f"the muffle '{V.MUFFLE}' is not exactly Part 2's ({p2.group(1) if p2 else 'not found'})")
copy_beats = [b["id"] for b in spoken if "GUEST-DRIVER" in b["speakers"]]
if copy_beats != ["B15"]:
    copy_bad.append(f"GUEST-DRIVER speaks in {copy_beats} (only B15)")
if any("DRIVER" == s for b in spoken for s in b["speakers"]):
    copy_bad.append("DRIVER speaks as himself in Part 4")
b15 = BY_ID["B15"]
if "#B58CFF" not in b15["captions"] or "jitter" not in b15["captions"] or "purple" not in b15["captions"]:
    copy_bad.append("B15's copy captions are not purple #B58CFF italic jitter")
if pan_of("GUEST-DRIVER", b15) is None:
    copy_bad.append("B15's copy has no source that voices.py PAN_BY_SOURCE places")
for m in MANIFEST:
    if m["speaker"] == "GUEST-DRIVER" and (m.get("copies") != "DRIVER" or m["fx"] != V.MUFFLE
                                           or (m["kokoro"], m["speed"]) != V.VOICES["DRIVER"][:2]):
        copy_bad.append(f"{m['file']}: {m['kokoro']} x{m['speed']} fx '{m['fx']}' copies {m.get('copies')}")
gd_clips = [m["file"] for m in MANIFEST if m["speaker"] == "GUEST-DRIVER"]
check(hard, not copy_bad, "GUEST-DRIVER = DRIVER's exact render (am_michael x1.00, dry) + only the light wall muffle "
      "(exactly Part 2's), from the dark beyond the glass door, purple #B58CFF jitter captions; DRIVER himself silent",
      "; ".join(copy_bad) or f"B15 only, muffle '{V.MUFFLE}', pan {pan_of('GUEST-DRIVER', b15):+.1f}"
      + (f"; clips {', '.join(gd_clips)}" if gd_clips else ""))

# who speaks: Milo never out loud (silent at the end); no other in-scene voice without a source
who_bad = []
for b in spoken:
    for spk in dict.fromkeys(b["speakers"]):
        if spk not in ("NARRATOR", "BRODY", "GUEST-DRIVER"):
            who_bad.append(f"{b['id']}: {spk} speaks")
        if spk != "NARRATOR" and not b["sources"].get(spk):
            who_bad.append(f"{b['id']}: in-scene line ({spk}) without a source")
if "MILO" in CAST or "MILO" in V.VOICES:
    who_bad.append("MILO (OUT LOUD) is cast: Milo never speaks out loud in Part 4")
check(hard, not who_bad, "Who speaks: the narrator, Brody (in the scene, placed where he stands) and the copy (B15); "
      "Milo never out loud, silent at the end (question 16 as written)", "; ".join(who_bad)
      or "; ".join(f"{v} {by_voice.get(v, 0)} words" for v in ("NARRATOR", "BRODY", "GUEST-DRIVER")))

gags = [b["id"] for b in beats if int(b["id"][1:]) > 10 and (b["laugh"] or re.search(COMIC, b["sfx"].lower()))]
check(hard, not gags, "No laugh, gag or comic sound after B10 (the last laugh)", ", ".join(gags) or
      f"B11-{beats[-1]['id']}: none")
hook_done = hook_beats[-1]["end"] if hook_beats else 0.0
check(hard, beats[0]["first_word_t"] <= HOOK_FIRST_WORD_MAX and hook_done <= HOOK_DONE_MAX,
      f"Hook: first word by {HOOK_FIRST_WORD_MAX:.1f} s, hook 2 done by {HOOK_DONE_MAX:.1f} s (the outline's 3-6 s "
      f"window)", f"first word at {beats[0]['first_word_t']:.2f} s, hook 2 done at {hook_done:.2f} s")
check(hard, goal_words in cta["narration"].lower() and f"part {next_part}" in cta["narration"].lower()
      and cta["freeze"] and D.LIKE_GOAL == 1000, "The last beat is the freeze and names the like goal (1000) and the "
      "next part", cta["narration"])
card = f"1K LIKES = PART {D.EPISODE + 1}"
check(hard, D.CTA_ALTERNATES[0][1] == cta["narration"] and D.CTA_ALTERNATES[0][2] == card and card in cta["onscreen"],
      f"CTA_ALTERNATES[0] equals the CTA line; the end card says {card}", D.CTA_ALTERNATES[0][0])
check(hard, freeze_len >= FREEZE_MIN, f"Freeze >= {FREEZE_MIN} s", f"{freeze_len:.2f} s")
n_shots = len(D.SHOT_PLAN)
plan_ids = [s for s, _ in D.SHOT_PLAN]
used = {s for b in beats for s in b["shots"]}
shot_bad = sorted(used - set(plan_ids)) + [f"{s} unused" for s in plan_ids if s not in used]
check(hard, n_shots == 15 and SETUPS_RANGE[0] <= n_shots <= SETUPS_RANGE[1] and not shot_bad,
      f"15 camera setups (bible section 3: {SETUPS_RANGE[0]}-{SETUPS_RANGE[1]}), every one used",
      f"{n_shots} setups" + (f"; {', '.join(shot_bad)}" if shot_bad else ""))
seg_bad = []
prev_last = None
for b in beats:
    segs = [b["first"]] + [s for _, s, _ in b["cuts"]]
    want = collapse([s for s in segs if s != "BLACK"])
    if want != b["shots"]:
        seg_bad.append(f"{b['id']} shots {b['shots']} vs cuts {want}")
    if b["continues"] and b["first"] != prev_last:
        seg_bad.append(f"{b['id']} 'continues' but {prev_last} -> {b['first']}")
    if not b["continues"] and prev_last is not None and b["first"] == prev_last and not b["freeze"]:
        seg_bad.append(f"{b['id']} starts on {b['first']} again without 'continues'")
    nums = [a for a, _, _ in b["cuts"] if not isinstance(a, str)]
    if nums != sorted(nums) or any(not 0 < a < b["dur"] for a in nums):
        seg_bad.append(f"{b['id']} cut times {nums} outside the beat or out of order")
    for a, _ in [(c[0], c[1]) for c in b["cuts"]] + [(m[0], None) for m in b["marks"]]:
        if isinstance(a, str) and a not in [bare(w) for w in b["narration"].split()]:
            seg_bad.append(f"{b['id']} cut or mark on '{a}', not a word of the line")
        if not isinstance(a, str) and not 0 <= a < b["dur"]:
            seg_bad.append(f"{b['id']} mark at {a} outside the beat")
    prev_last = segs[-1]
segs = sum((0 if b["continues"] else 1) + len(b["cuts"]) for b in beats if not b["freeze"])
seq = []
for b in beats:
    if b["freeze"]:
        continue
    seq += ([] if b["continues"] else [b["first"]]) + [s for _, s, _ in b["cuts"]]
SECTION9_SEQ = ["S01", "S02", "S03", "S02", "S04", "S03", "S05", "S01", "S06", "S05", "S07", "S08", "S09", "S10",
                "S11", "S12", "S13", "S09", "S14", "S11", "S14", "S08", "S11", "S08", "BLACK", "S15"]
if seq != SECTION9_SEQ:
    seg_bad.append(f"the timeline segments {seq} are not OUTLINE.md section 9's cut list")
check(hard, not seg_bad, "Each beat's shots match its first setup and cuts (beats.json orders the contact sheet); the "
      "segments are OUTLINE.md section 9's cut list", "; ".join(seg_bad) or f"all beats; {segs} segments before the "
      "freeze, as section 9")
refs = sorted({r for n in D.LOGIC_NOTES for r in re.findall(r"\bB\d{2}\b", n)})
missing = [r for r in refs if r not in BY_ID]
unref = [n[:40] for n in D.LOGIC_NOTES if not re.search(r"\bB\d{2}\b", n)]
check(hard, not missing and not unref, "Every cause -> effect link names the beat(s) that show or say it, and they "
      "exist", (f"missing {missing}; " if missing else "") + (f"no beat named: {unref}" if unref else "")
      or f"{len(D.LOGIC_NOTES)} links, {len(refs)} beats referenced")
stamps = [b["id"] for b in beats if f"RULE {D.RULE_NO}: BROKEN" in b["onscreen"] or "stamp slams" in b["onscreen"]]
tally_ok = (D.TALLY["start"] in BY_ID[D.TALLY["start_beat"]]["onscreen"] and not D.TALLY["stamp"]
            and not D.TALLY["sound"] and "no stamp" in BY_ID[D.TALLY["tick_beat"]]["onscreen"]
            and "no sound" in BY_ID[D.TALLY["tick_beat"]]["onscreen"]
            and any(m[0] == D.TALLY["tick_word"] for m in BY_ID[D.TALLY["tick_beat"]]["marks"]))
strip_ok = (D.RULES_OVERLAY == [f"{D.RULE_NO}. {D.RULE_TEXT}"] and D.RULE_NO == 6
            and D.RULES_OVERLAY[0] in BY_ID["B16"]["onscreen"])
check(hard, tally_ok and strip_ok and not stamps, "The tally goes 'RULES BROKEN: 3' -> 4 as a silent tick on 'gone' "
      "(no stamp anywhere); the rule 6 strip's exact text in B16 (question 7 as written)",
      (f"stamps in {stamps}; " if stamps else "") + ("" if tally_ok else "tally plan; ") + ("" if strip_ok else "strip")
      or f"{D.TALLY['start']} from {D.TALLY['start_beat']}, '4' on '{D.TALLY['tick_word']}' in {D.TALLY['tick_beat']}; "
         f"'{D.RULES_OVERLAY[0]}'")
clock_bad, last = [], -1.0
for bid, anchor, shown in D.STORY_CLOCK:
    try:
        tt = anchor_t(bid, anchor)
    except KeyError:
        clock_bad.append(f"{bid}: no word '{anchor}'")
        continue
    if tt < last:
        clock_bad.append(f"{bid} {shown} before the one before it")
    last = tt
    if shown.split(" -> ")[-1] not in (BY_ID[bid]["onscreen"] + " " + " ".join(m[1] for m in BY_ID[bid]["marks"])
                                       + " " + BY_ID[bid]["action"]):
        clock_bad.append(f"{bid}: '{shown}' not in its overlays")
if [c[2] for c in D.STORY_CLOCK][0] != "5:59 PM" or D.STORY_CLOCK[-1][2] != "6:23 PM":
    clock_bad.append("the clock does not run 5:59 PM -> 6:23 PM")
check(hard, not clock_bad, "Story clock 5:59 PM -> 6:02 -> 6:03 -> time-lapse to 6:19 -> 6:21 -> 6:22 -> freeze "
      "6:23 PM, each on its beat", "; ".join(clock_bad) or ", ".join(f"{s} at {tc(anchor_t(b_, a))}"
                                                                     for b_, a, s in D.STORY_CLOCK))
mism = [f"{b['id']} data {b['data_dur']:.2f} vs layout {b['premeasured']:.2f}" for b in spoken
        if abs(b["premeasured"] - b["data_dur"]) > 0.011]
mism += [f"{b['id']} {len(b['sentences'])} sentences vs {len(b['clips'])} clips" for b in spoken
         if len(b["sentences"]) != len(b["clips"])]
check(hard, not mism, f"Beat lengths add up (lead + clips + gaps ({D.GAP} s, or the beat's own) + tail; one clip "
      "per sentence)", "; ".join(mism) or "all beats")
if MEASURED:
    off = [f"{b['id']} data {b['data_dur']:.2f}/{b['clips']} vs audio {b['dur']:.2f}/"
           f"{[round(x, 2) for x in b['audio'].get('clip_lens', [])]}" for b in beats
           if abs(b["data_dur"] - b["dur"]) > 0.005
           or [round(x, 2) for x in b["audio"].get("clip_lens", [])] != [round(x, 2) for x in b["clips"]]]
    off += [f"{b['id']} lead/tail/gaps {b['lead']}/{b['tail']}/{b['gaps']} vs audio {b['audio']['lead']}/"
            f"{b['audio']['tail']}/{b['audio'].get('gaps')}" for b in beats
            if (b["audio"]["lead"], b["audio"]["tail"], b["audio"].get("gaps", b["gaps"])) != (b["lead"], b["tail"],
                                                                                           b["gaps"])]
    check(hard, not off, "data.py's dur, clips, leads, gaps and tails are the measured layout (audio/timing.json)",
          "; ".join(off) or f"all {len(beats)} beats")

    def clip_key(f):  # 'B03_BRODY_s1.wav' -> 'B03_s1' (voices.py's keys)
        parts = Path(f).stem.split("_")
        return f"{parts[0]}_{parts[-1]}"
    asr_bad = [m["file"] for m in MANIFEST if not m["heard_ok"]]
    unlisted = [f for f in asr_bad if clip_key(f) not in V.UNRESOLVED]
    few = [k for k, v in V.UNRESOLVED.items() if len(v[1]) < 3]
    stale = [k for k in V.UNRESOLVED if k not in {clip_key(f) for f in asr_bad}]
    beat_bad = [k for k, x in TIMING.items() if x.get("heard_beat_ok") is False]
    det = [f"not heard and not listed in voices.py UNRESOLVED: {unlisted}" if unlisted else "",
           f"listed after fewer than 3 tries: {few}" if few else "",
           f"listed in UNRESOLVED but now heard: {stale}" if stale else "",
           f"{len(MANIFEST)} clips for {n_sent} sentences" if len(MANIFEST) != n_sent else ""]
    det = "; ".join(x for x in det if x) or (
        f"{len(MANIFEST) - len(asr_bad)} of {len(MANIFEST)} clips heard in full; still missed after 3+ TTS-text tries "
        f"(voices.py UNRESOLVED, reported in section 12): {[clip_key(f) for f in asr_bad] or 'none'}; whole beats "
        f"missed: {beat_bad or 'none'}")
    check(hard, not unlisted and not few and not stale and len(MANIFEST) == n_sent,
          "Every clip heard in full by the offline recognizer, or listed as unresolved after 3+ TTS-text tries "
          "(one clip per sentence)", det)

# the scripted holds: moved by at most 0.2 s from the outline's, never under 0.5 s (or hold_min); B12's wait before
# "Nothing comes." and B16's black after Brody's last step never under 1.0 s
hold_bad, hold_rows = [], []
for b in beats:
    want = D.OUTLINE_HOLDS.get(b["id"], 0.0)
    if not b["hold"] and not want:
        continue
    room = {"lead": b["lead"], "tail": b["tail"]}.get(b["hold_in"], 0.0)
    lo = max(0.5, b["hold_min"] or 0.5)
    if (abs(b["hold"] - want) > D.HOLD_MOVE_MAX + 1e-9 or b["hold"] < lo - 1e-9 or room + 1e-9 < b["hold"]
            or (b["hold_min"] or 0) < want - D.HOLD_MOVE_MAX - 1e-9):
        hold_bad.append(f"{b['id']} {b['hold']:.2f} s (outline {want:.2f}, min {lo:.2f}, room {room:.2f})")
    hold_rows.append(f"{b['id']} {b['hold']:.2f} s ({b['hold_in']}"
                     + (f", outline {want:.2f}" if abs(b["hold"] - want) > 1e-9 else "") + ")")
b12_wait = BY_ID["B12"]["lead"]
b16 = BY_ID["B16"]
blk = [a for a, s, _ in b16["cuts"] if s == "BLACK"]
black = round(b16["dur"] - blk[0], 2) if blk else 0.0
to_edge = round(blk[0] - (b16["dur"] - b16["tail"]), 2) if blk else 0.0
if MEASURED and blk:
    to_edge = round(b16["start"] + blk[0] - b16["audio"]["clips"][-1]["end"], 3)
if b12_wait < D.SILENCE_MIN - 1e-9 or black < D.SILENCE_MIN - 1e-9 or not blk:
    hold_bad.append(f"B12 wait {b12_wait:.2f} s, B16 black {black:.2f} s")
check(hard, not hold_bad, "Scripted holds kept (moved by at most 0.2 s, >= 0.5 s); the 1.0 s wait before \"Nothing "
      "comes.\" and the 1.0 s black after Brody's last step >= 1.0 s", "; ".join(hold_bad) or ", ".join(hold_rows)
      + f"; B12 wait {b12_wait:.2f} s; B16: 'in' to the light's edge {to_edge:.2f} s, then black {black:.2f} s")

# the monster: frozen in every shot it is in, always lit, and nothing of it on screen after B08's cut on 'One'
rule_bad = []
mon_beats = set()
for bid, setup, _, light, _, moves in D.MONSTER_SHOTS:
    b = BY_ID.get(bid)
    if not b or setup not in b["shots"]:
        rule_bad.append(f"{bid} {setup}: not a shot of that beat")
        continue
    mon_beats.add(bid)
    if light not in LIGHTS:
        rule_bad.append(f"{bid} {setup}: light '{light}' (it is only ever in frame lit, held)")
    if moves is not None:
        rule_bad.append(f"{bid} {setup}: moves '{moves}' (never seen moving in Part 4)")
    if b.get("light") != light:
        rule_bad.append(f"{bid}: beat light '{b.get('light')}' vs shot light '{light}'")
lb, lw = D.MONSTER_LAST_SHOT
last_mon = max(mon_beats)
if last_mon != lb or BY_ID[lb]["cuts"][-1][0] != lw or D.MONSTER_SHOTS[-1][1] != BY_ID[lb]["shots"][0]:
    rule_bad.append(f"the last monster shot is not {lb} before its cut on '{lw}'")
for b in beats:
    if b["id"] > lb and b.get("light"):
        rule_bad.append(f"{b['id']}: light '{b['light']}' on it after it leaves the screen")
    if b["id"] not in mon_beats and b.get("light") and b["id"] not in ("B03",):
        rule_bad.append(f"{b['id']}: a light on it but no monster shot")
    for w in ("lunge", "lunges", "chases", "it runs", "it grabs", "it moves", "it steps"):
        if re.search(rf"\bit (?:{w})\b", b["action"].lower()):
            rule_bad.append(f"{b['id']}: 'it {w}' in the action")
gone_t = anchor_t(lb, lw)
check(hard, not rule_bad, "The monster: frozen and lit in every shot it is in (never seen moving), in Part 3's freeze "
      "pose; nothing of it on screen after B08's cut on 'One'; the take never shown",
      "; ".join(rule_bad) or f"{len(D.MONSTER_SHOTS)} shots in {', '.join(sorted(mon_beats))}; off screen from "
                             f"{gone_t:.2f} s (outline {D.MONSTER_OFF_OUTLINE:.2f} s)")

def all_strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from all_strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from all_strings(v)


# the decided items (the creator: "Just do what you think is best"): every question its default
open_bad = []
if D.DRYER_STOPS is not False:
    open_bad.append(f"DRYER_STOPS is {D.DRYER_STOPS!r} (question 14 decided: False, it keeps tumbling)")
if re.search(r"dryer (stops|stopped|stopping)|stops dead", " ".join(
        BY_ID["B15"][k] for k in ("action", "sfx", "music", "onscreen")) + " ".join(m[1] for m in BY_ID["B15"]["marks"])):
    open_bad.append("B15 still stops the dryer")
if D.DELIVERY_STAMP != "5:21 AM" or D.DELIVERY_STAMP not in BY_ID["B10"]["onscreen"]:
    open_bad.append(f"the B10 overlay's stamp is not '5:21 AM' ({D.DELIVERY_STAMP})")
old_stamp = D.DELIVERY_STAMP_AS_WRITTEN.split()[0]
stale = sorted({name for name in dir(D) if name.isupper() and name != "DELIVERY_STAMP_AS_WRITTEN"
                for s_ in all_strings(getattr(D, name)) if old_stamp in s_})
if stale:
    open_bad.append(f"'{old_stamp}' still in {stale}")
if "knees up" not in BY_ID["B08"]["action"] or "knees up" not in dict(D.SHOT_PLAN)["S07"]:
    open_bad.append("S07 is not framed from the knees up (the doormat out of frame)")
for q in D.Q13_REWORDED:
    if q["line"] not in BY_ID[q["beat"]]["sentences"] or q["as_written"] in BY_ID[q["beat"]]["sentences"]:
        open_bad.append(f"{q['key']}: the reworded line is not the one in the track")
    if q["caption"] not in BY_ID[q["beat"]]["captions"]:
        open_bad.append(f"{q['key']}: the beat's captions are not the reworded line's")
    if len(words_of(q["line"])) > SENTENCE_MAX_WORDS or re.search(r"\d", q["line"]):
        open_bad.append(f"{q['key']}: the reworded line breaks the sentence rules")
    mt = next((m for m in MANIFEST if m["beat"] == q["beat"] and m["sentence"] == q["sentence"]), None)
    if MEASURED and (not mt or mt["text"] != q["line"] or not mt["heard_ok"]):
        open_bad.append(f"{q['key']}: the track's clip is not the reworded line, heard in full")
if any("alt" in m["file"] or "as_written" in m["file"] for m in MANIFEST):
    open_bad.append("an alternate is placed in the voice track")
if MEASURED and ALT is None:
    open_bad.append("audio/alternates/alternates.json is missing (run src/alternates.py)")
if ALT is not None:
    got = {a["key"]: a for a in ALT["alternates"]}
    for q in D.Q13_REWORDED:
        a = got.get(q["key"])
        if not a or a["text"] != q["as_written"] or a["in_track"] != q["line"] or a["placed"]:
            open_bad.append(f"{q['key']}: alternates.json does not match data.py")
        elif not (EP / "audio" / a["file"]).exists():
            open_bad.append(f"{q['key']}: {a['file']} is missing")
    if MEASURED and abs(ALT.get("runtime_track", -1.0) - TOTAL) > 0.005:
        open_bad.append(f"alternates.json was measured on a {ALT.get('runtime_track')} s track, not {TOTAL:.2f} s")
check(hard, not open_bad, "Decided items applied (every question its default): Q13's two rewordings in the track and "
      "captions, the as-written renders kept aside; Q14 no dryer stop; Q15 the '5:21 AM' stamp, S07 knees-up, no "
      "'3:47' anywhere", "; ".join(open_bad) or f"DRYER_STOPS={D.DRYER_STOPS}, DELIVERY_STAMP='{D.DELIVERY_STAMP}', "
      f"Q13 reworded in the track, as-written kept aside ({'measured' if ALT else 'not measured yet'})")


hits = sorted({w for name in dir(D) if name.isupper() for s in all_strings(getattr(D, name))
               for w in FORBIDDEN if w in s.lower()} | {w for w in FORBIDDEN if w in NARR.lower()})
check(hard, not hits, "No brand or platform words (A9) in data.py or narration.txt", ", ".join(hits) or "none")

# ---- targets (soft: reported, do not fail the build)
check(soft, NARR_AVG_RANGE[0] <= narr_avg_talk <= NARR_AVG_RANGE[1],
      f"Narrator average {NARR_AVG_RANGE[0]}-{NARR_AVG_RANGE[1]} w/s with the scripted holds out (house measure: leads "
      f"over {NORMAL_LEAD} s, tails over {NORMAL_TAIL} s, gaps over {D.GAP} s; his own sentences)",
      f"{narr_avg_talk:.2f} w/s ({narr_avg_talk_nocta:.2f} without the CTA; {narr_avg_beat:.2f} with the holds in); the "
      f"outline's measure (12 narrator-only beats, gaps as talk): {narr_outline:.2f}")
odd = [f"{b['id']} {b['dur']:.2f} s" for b in spoken if b["part"] not in ("HOOK", "HOOK 2") and not b["freeze"]
       and not (3.0 <= b["dur"] <= 6.0)]
DEPARTURE_9 = ("B04", "B10", "B14")  # OUTLINE.md departure 9: the quick laugh, the plant with the clock spin, the plan
odd_new = [o for o in odd if o.split()[0] not in DEPARTURE_9]
check(soft, not odd_new, "Spoken beats about 3-6 s (hook and freeze excepted; departure 9 lists B04, B10 and B14)",
      (", ".join(odd) + (" (as departure 9)" if not odd_new else "")) if odd else "all in range")
brody = [b for b in spoken if "BRODY" in b["speakers"]]


def brody_words(b):
    return " ".join(s_ for s_, sp in zip(b["sentences"], b["speakers"]) if sp == "BRODY")


bros = [b["id"] for b in brody if len(re.findall(r"\bbro\b", brody_words(b).lower())) > 1]
check(soft, not bros, "Brody: at most one 'bro' a line (seven lines in Part 4: departure 4)",
      ", ".join(f"{b['id']} {len(words_of(brody_words(b)))} w" for b in brody))
ell = sum(b["narration"].count("...") for b in beats)
check(soft, ell == 0, "No '...' pauses", f"{ell}")
srows = sorted((st, s_, b["id"]) for b in spoken for st, s_ in zip(b["sentence_starts"], b["sentences"]))
same = [f"{a[2]}/{c[2]} '{first_word(a[1])}' {c[0] - a[0]:.1f} s apart" for i, a in enumerate(srows)
        for c in srows[i + 1:] if c[0] - a[0] <= 3.0 and first_word(a[1]) == first_word(c[1])]
check(soft, not same, "No two sentences within about 3 s start with the same word", ", ".join(same) or "none")
laughs = [b for b in beats if b["laugh"]]
check(soft, 2 <= len(laughs) <= 4 and laughs[0]["start"] <= 30.0 and pct(laughs[-1]["end"], TOTAL) <= 60,
      "2-4 laughs, the first by 30 s, the last ending before about 60%",
      ", ".join(f"{b['id']} {tc(b['start'])}" for b in laughs) + f"; the last ends at {pct(laughs[-1]['end'], TOTAL):.1f}%")
peak = [b for b in beats if b["peak_at"] is not None]
peak_t = peak[0]["start"] + peak[0]["peak_at"] if peak else 0.0
check(soft, bool(peak) and 80 <= pct(peak_t, TOTAL) <= 90, "Scare peak (the loudest hit) at 80-90%",
      f"{peak[0]['id']} frame 1 at {peak_t:.2f} s = {pct(peak_t, TOTAL):.1f}%" if peak else "none")
fr = next(b for b in beats if b["freeze"])
check(soft, 92 <= pct(fr["start"], TOTAL) <= 95, "Freeze at 92-95%", f"{fr['start']:.2f} s = "
      f"{pct(fr['start'], TOTAL):.1f}%")
check(soft, 10 <= cta["words"] <= 13 and 4.0 <= cta["dur"] <= 5.0, "CTA 10-13 words over a 4.0-5.0 s freeze beat",
      f"{cta['words']} words, {cta['dur']:.2f} s")
strip = blk[0] if blk else 0.0
check(soft, strip >= 4.0, "Rule 6 strip on screen >= 4 s (B16's start to the cut to black; A8)", f"{strip:.2f} s")
reveal_t = word_t("B16", "in", "end") if (MEASURED and ("B16", 2) in WORDS) else (
    b16["sentence_starts"][-1] + b16["clips"][-1] - 0.04)
check(soft, 80 <= pct(reveal_t, TOTAL) <= 90, "The reveal word 'in' ('Real drivers walk in.') at about 80-90%",
      f"ends at {reveal_t:.2f} s = {pct(reveal_t, TOTAL):.1f}%")

# ---- information (no pass/fail)
pre_freeze = fr["start"]
check(info, True, "Timeline segments before the freeze (every beat start that is a cut, plus every listed cut, the "
      "black included)", f"{segs}, one every {pre_freeze / segs:.2f} s on average")
check(info, True, "Pace per spoken beat (words / beat length; with the holds out)",
      ", ".join(f"{b['id']} {b['wps']:.2f}" + (f" ({b['wps_talk']:.2f})" if b["held"] > 0.005 else "") for b in spoken))
shares = {v: 100.0 * n / words_total for v, n in by_voice.items()}
check(info, True, "Words per voice", f"{words_total} in all: " + ", ".join(
    f"{v['voice']} {by_voice.get(v['voice'], 0)} ({shares.get(v['voice'], 0):.0f}%)" for v in D.VOICE_CAST))
held_total = sum(b["held_outline"] for b in spoken)
check(info, True, "Held silence in the spoken beats (the outline's measure: leads over 0.3 s, tails over 0.5 s)",
      f"{held_total:.2f} s, plus the scripted pauses B03 {BY_ID['B03']['gaps'][0]:.2f} s and B11 "
      f"{BY_ID['B11']['gaps'][0]:.2f} s")
check(info, True, "Laughs", f"{len(laughs)}: " + ", ".join(f"{b['id']} {tc(b['start'])} ({pct(b['start'], TOTAL):.0f}%)"
                                                          for b in laughs)
      + f"; the last ends at {tc(laughs[-1]['end'])} ({pct(laughs[-1]['end'], TOTAL):.1f}%)")
turn = BY_ID["B11"]
dark_t = word_t("B11", "dark", "end")
check(info, True, "The turn (B11) and the window going black on 'dark'",
      f"{tc(turn['start'])} ({pct(turn['start'], TOTAL):.1f}%); 'dark' ends {tc(dark_t)} ({pct(dark_t, TOTAL):.1f}%)")
again_t = word_t("B13", "again", "end")
check(info, True, "The way to beat it ('never moves again' ends)", f"{tc(again_t)} ({pct(again_t, TOTAL):.1f}%)")
voice_t = BY_ID["B15"]["first_word_t"]
check(info, True, "The voice from the dark (B15's first clip)", f"{tc(voice_t)} ({pct(voice_t, TOTAL):.1f}%)")
check(info, True, "The monster leaves the screen (B08's cut on 'One')", f"{tc(gone_t)} (outline "
      f"{tc(D.MONSTER_OFF_OUTLINE)})")
check(info, True, "Timing basis", timing_note)

# ---- step 2: moves against the outline's targets (with why), lines < 0.1 s before a cut, the alternates
moved = [b for b in beats if abs(b["start"] - b["target_start"]) > 0.3 or abs(b["dur"] - b["target_dur"]) > 0.3]


def why_moved(b):
    """Why a beat's length or start moved against the outline: its clips vs the outline's scratch talk, its silences
    vs the outline's, and the beats before it."""
    L = D.OUTLINE_LAYOUT[b["id"]]
    o_clips = b["target_dur"] - L[0] - sum(L[1]) - L[2]
    d_clips = sum(b["clips"]) - o_clips
    d_sil = (b["lead"] - L[0]) + (sum(b["gaps"]) - sum(L[1])) + (b["tail"] - L[2])
    parts = []
    if abs(b["dur"] - b["target_dur"]) > 0.3:
        parts.append(f"length {b['dur'] - b['target_dur']:+.2f} s: clips {d_clips:+.2f} s against the outline's "
                     f"scratch render, silences {d_sil:+.2f} s")
    if abs(b["start"] - b["target_start"]) > 0.3:
        parts.append(f"start {b['start'] - b['target_start']:+.2f} s: the beats before it, net")
    return "; ".join(parts) + (f" ({D.MOVE_REASONS[b['id']]})" if b["id"] in D.MOVE_REASONS else "")


tight = TJ["lines_under_0_1s_before_cut"] if MEASURED else []
check(info, True, "Beats whose start or length moved more than 0.3 s against the outline's targets",
      "; ".join(f"{b['id']} {why_moved(b)}" for b in moved) or "none")
sil_moves = []
for b in beats:
    L = D.OUTLINE_LAYOUT[b["id"]]
    ch = [f"{n} {o:.2f} -> {x:.2f}" for n, o, x in (("lead", L[0], b["lead"]), ("tail", L[2], b["tail"]))
          if abs(o - x) > 1e-9] + [f"gap {k + 1} {o:.2f} -> {x:.2f}" for k, (o, x) in enumerate(zip(L[1], b["gaps"]))
                                   if abs(o - x) > 1e-9]
    if ch:
        why = getattr(D, "SILENCE_REASONS", {}).get(b["id"])
        sil_moves.append(f"{b['id']} " + ", ".join(ch) + (f" ({why})" if why else ""))
check(info, True, "Silences changed from the outline's (leads, gaps, tails)", "; ".join(sil_moves) or "none")
if MEASURED:
    check(info, True, "Voice lines ending less than 0.1 s before the next cut (beat boundaries + section 9's in-beat "
          "cuts)", "; ".join(f"{x['clip']} '{x['text']}' " + (f"runs through {x['cut_what']} by {-x['before_cut']:.3f} s"
                                                              if x["runs_through"] else
                                                              f"ends {x['before_cut']:.3f} s before {x['cut_what']}")
                             for x in tight) or "none")
    Lz = TJ["loudness"]
    check(info, True, "Clip loudness (D3)", f"{Lz['clip_lufs_min']:.3f} .. {Lz['clip_lufs_max']:.3f} LUFS (spread "
          f"{Lz['clip_lufs_max'] - Lz['clip_lufs_min']:.3f} dB); true peak max {Lz['clip_true_peak_max']:.2f} dBTP, "
          f"{Lz['clip_true_peak_max_as_panned']:.2f} as panned; voice track {Lz['voice_track']}")
if ALT is not None and "runtime_track" in ALT:
    check(info, True, "Q13 alternates (the as-written lines, kept aside and measured, not placed)", "; ".join(
        f"{a['key']} '{a['text']}' {a['clip']:.2f} s vs the track's {a['track_clip']:.2f} s ({a['delta']:+.2f} s): "
        f"{a['beat']} {a['beat_dur_track']:.2f} -> {a['beat_dur']:.2f} s, {a['beat_wps']:.2f} w/s; runtime "
        f"{a['runtime']:.2f} s; heard {'in full' if a['heard_ok'] else 'NOT in full'}" for a in ALT["alternates"])
        + f"; both: runtime {ALT['runtime_both']:.2f} s")


# ---------------------------------------------------------------- outputs
def esc(x):
    return str(x).replace("|", "\\|").replace("\n", " ")


def voice_desc(spk, b=None):
    v = CAST[spk]
    tag = f"{spk} ({v['kokoro']} x{v['speed']:.2f}"
    if v.get("copies"):
        tag += f", {v['copies']}'s exact render + the light wall muffle"
    elif v["fx"] != "none":
        tag += f", {V.FX[V.VOICES[spk][2]]}"
    if b is not None and b["sources"].get(spk):
        tag += f", {b['sources'][spk]}, pan {pan_of(spk, b):+.1f}"
    return tag + ")"


def voice_tag(b):
    if b["mixed"]:
        parts = []
        for spk in dict.fromkeys(b["speakers"]):
            ks = [str(i) for i, x in enumerate(b["speakers"], 1) if x == spk]
            parts.append(voice_desc(spk, b)[:-1] + f"; sentence{'s' if len(ks) > 1 else ''} {', '.join(ks)})")
        return "VOICES: " + "; ".join(parts) + "."
    return "VOICE: " + voice_desc(b["voice"], b) + "."


def seg_txt(b):
    def a(x):
        return f"'{x}'" if isinstance(x, str) else f"{x:.2f} s"
    return "; ".join([f"{b['first']} from 0.00 s" + (" (carries on)" if b["continues"] else "")]
                     + [f"{s} at {a(x)}" for x, s, _ in b["cuts"]])


def gaps_txt(b):
    g = b["gaps"]
    return f"{g[0]:g}" if len(set(g)) == 1 else " / ".join(f"{x:g}" for x in g)


out = {
    "series": D.SERIES, "episode": D.EPISODE, "title": D.TITLE, "story_version": D.STORY_VERSION,
    "like_goal": D.LIKE_GOAL, "target_wps": 2.7, "target_wps_range": list(NARR_AVG_RANGE),
    "status": (f"{APPROVED_TXT}; times measured from the rendered voice lines" if MEASURED
               else f"{APPROVED_TXT}; times pre-measured"),
    "runtime_note": D.RUNTIME_NOTE,
    "gap_between_sentences": D.GAP,
    "runtime": TOTAL, "runtime_target": D.RUNTIME_TARGET,
    "decided_items": {"reply": D.DECIDED_REPLY, "date": D.DECIDED_DATE, "Q13_reworded": D.Q13_REWORDED,
                      "Q14_dryer_stops": D.DRYER_STOPS, "Q15_delivery_stamp": D.DELIVERY_STAMP},
    "story_clock": [{"beat": b_, "anchor": a, "shown": s, "t": round(anchor_t(b_, a), 3)} for b_, a, s in D.STORY_CLOCK],
    "tally": D.TALLY, "rules_overlay": D.RULES_OVERLAY,
    "voices": {v["voice"]: {"kokoro": v["kokoro"], "speed": v["speed"], "fx": v["fx"], "copies": v["copies"],
                            "pan": (pan_of(v["voice"], b15) if v.get("copies") else V.PAN_SPEAKER[v["voice"]])}
               for v in D.VOICE_CAST},
    "beats": [{
        "id": b["id"], "start": b["start"], "end": b["end"], "narration": b["narration"], "shots": b["shots"],
        "segments": b["segments"], "continues": b["continues"],
        "marks": [{"at": a, "what": w, "t": round(anchor_t(b["id"], a), 3)} for a, w in b["marks"]],
        "sfx": (voice_tag(b) + " " + b["sfx"]).strip(), "music": b["music"],
        "onscreen_text": (b["onscreen"] + " Captions: " + b["captions"]).strip(), "emphasis": b["emphasis"],
        "voice": b["voice"], "speakers": b["speakers"], "sources": b["sources"], "sync_voice": None, "part": b["part"],
        "whisper": b["whisper"], "freeze": b["freeze"],
        "emotion": b["emotion"], "action": b["action"], "location": b["location"], "camera": b["camera"],
        "captions": b["captions"], "target_dur": b["target_dur"], "target_start": b["target_start"],
        "audio": b["audio"], "source": b["source"], "hold": b["hold"], "hold_in": b["hold_in"], "held": round(b["held"], 2),
        "lead": b["lead"], "tail": b["tail"], "gaps": b["gaps"], "clips": b["clips"], "sentences": b["sentences"],
        "sentence_starts": b["sentence_starts"], "words": b["words"], "wps": round(b["wps"], 2),
        "laugh": b["laugh"], "peak_at": b["peak_at"], "light": b["light"],
    } for b in beats],
    "shots": [{"id": s, "setup": d, "beats": [b["id"] for b in beats if s in b["shots"]]} for s, d in D.SHOT_PLAN],
    "monster_shots": [{"beat": a, "setup": s, "framing": f, "light": li, "visible": v, "moves": m}
                      for a, s, f, li, v, m in D.MONSTER_SHOTS],
    "monster_off_screen_from": round(gone_t, 3),
    "references": [],
}

# ---- BEAT_SHEET.md
bs = [
    f"# Part {D.EPISODE} beat sheet: \"{D.TITLE}\" (story v{D.STORY_VERSION}, approved {D.APPROVAL_DATE}"
    + ("; times measured from the voices)" if MEASURED else "; times pre-measured)"),
    "",
    f"Generated from `ep04/src/data.py` by `ep04/src/build.py`; never edit by hand. Rule {D.RULE_NO}: "
    f"\"{D.RULE_TEXT}\" Story clock: {D.CLOCK}",
    "",
    ("Times are measured from the rendered, cleaned voice lines (audio/timing.json). V.O. = heard, not on screen. One "
     "voice, one speed and one level per character; no whispers. Decided items (every question its default): Q13 (the "
     f"B08 and B14 rewordings are below), Q14 (the dryer keeps tumbling: DRYER_STOPS = {D.DRYER_STOPS}), Q15 (the "
     f"notification stamp '{D.DELIVERY_STAMP}'; S07 from the knees up)." if MEASURED else
     f"Times are pre-measured (each sentence its own clip, {D.GAP} s between sentences, plus the scripted lead, tail "
     f"and holds). Step 2 renders the real lines and re-measures."),
    "",
    "| Beat # | Start-End | Speaker | Exact line | Emotion + its visible body cue | On-screen action | Location | "
    "Camera shot | SFX (or \"none\") | Music mood | Captions plan | Audio duration |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
]
for b in beats:
    line = f"\"{b['narration']}\""
    spk = SPEAKER_LABEL[b["voice"]] + (f", {b['source']}" if b["source"] else "")
    if b["mixed"]:
        spk = "; ".join(SPEAKER_LABEL[x] + " s" + ", s".join(str(i) for i, y in enumerate(b["speakers"], 1) if y == x)
                        + (f", {b['sources'][x]}" if b["sources"].get(x) else "") for x in dict.fromkeys(b["speakers"]))
    clips = b["audio"]["clip_lens"] if b["audio"] else b["clips"]
    who = [f" ({x})" if b["mixed"] else "" for x in b["speakers"]]
    vtxt = "; ".join(f"{x} {CAST[x]['kokoro']} x{CAST[x]['speed']:.2f}"
                     + (", + wall muffle" if CAST[x].get("copies") else "")
                     + (f", pan {pan_of(x, b):+.1f}" if pan_of(x, b) else "") for x in dict.fromkeys(b["speakers"]))
    aud = (f"{b['dur']:.2f} s beat{', measured' if b['audio'] else ''} = lead {b['lead']:.2f} + clips "
           + " + ".join(f"{c:.2f}{w}" for c, w in zip(clips, who))
           + (f" (+{gaps_txt(b)} s between)" if len(clips) > 1 else "")
           + f" + tail {b['tail']:.2f}; {vtxt}"
           + f"; {b['words']} w, {b['wps']:.2f} w/s"
           + (f"; hold {b['hold']:.2f} s ({b['hold_in']})" if b["hold"] else "")
           + f"; outline {b['target_dur']:.2f} s at {tc(b['target_start'])}")
    marks = "; ".join(f"on '{a}'" if isinstance(a, str) else f"at {a:.2f} s" for a, _ in b["marks"])
    act = b["action"] + ("" if b["onscreen"] in ("", "(none)") else f" OVERLAYS: {b['onscreen']}")
    if b["marks"]:
        act += " MARKS: " + "; ".join((f"'{a}'" if isinstance(a, str) else f"{a:.2f} s") + f": {w}" for a, w in b["marks"])
    bs.append("| " + " | ".join(esc(x) for x in [
        f"{b['id'][1:].lstrip('0')} ({b['part']})" + (" **LAUGH**" if b["laugh"] else ""),
        f"{tc(b['start'])}-{tc(b['end'])}", spk, line, b["emotion"], act, b["location"],
        f"{b['camera']} [{seg_txt(b)}]", b["sfx"] or "none", b["music"], b["captions"], aud]) + " |")
bs.append("")
BEAT_SHEET = "\n".join(bs)


# ---- SCRIPT.md
def fmt_rows(rows):
    return "\n".join(f"| {'PASS' if ok else '**CHECK**'} | {esc(n)} | {esc(d)} |" for ok, n, d in rows)


readthrough = []
for b in beats:
    body = f"**{b['id']}** `{tc(b['start'])}` _{esc(b['action'])}_"
    runs = []
    for s_, sp in zip(b["sentences"], b["speakers"]):
        if runs and runs[-1][0] == sp:
            runs[-1][1].append(s_)
        else:
            runs.append((sp, [s_]))
    for sp, ss in runs:
        who = READ_WHO[sp] + (f", {b['sources'][sp]}" if b["sources"].get(sp) else "")
        body += f"  \n**{who}:** {' '.join(ss)}"
    if b["onscreen"] not in ("", "(none)"):
        body += f"  \n*Overlays:* {esc(b['onscreen'])}"
    readthrough.append(body)

voice_rows = "\n".join(
    f"| **{v['voice']}** | {esc(v['who'])} | {v['kokoro']} | {v['speed']:.2f} | {esc(v['fx'])} | "
    f"{(pan_of(v['voice'], b15) if v.get('copies') else V.PAN_SPEAKER[v['voice']]):+.1f} | {esc(v['plan'])} | "
    f"{esc(v['mix'])} |" for v in D.VOICE_CAST)
voice_lines = []
for v in D.VOICE_CAST:
    bl = [b for b in spoken if v["voice"] in b["speakers"]]
    voice_lines.append(f"**{v['voice']}** ({by_voice.get(v['voice'], 0)} words, {len(bl)} "
                       f"beat{'s' if len(bl) != 1 else ''})\n")
    voice_lines += [f"- {b['id']} @ {tc(b['start'])} ({b['dur']:.2f} s): "
                    + " ".join(s_ for s_, sp in zip(b["sentences"], b["speakers"]) if sp == v["voice"]) for b in bl]
    if not bl:
        voice_lines.append("- (not heard in Part 4)")
    voice_lines.append("")
plants = "\n".join(f"| {esc(a)} | {esc(b)} | {esc(c)} |" for a, b, c in D.PLANTS)
cta_rows = "\n".join(f"| {g} | {line} | {card} |" for g, line, card in D.CTA_ALTERNATES)
notes_rows = "\n".join(f"| {esc(n)} | {esc(r)} |" for n, r in D.NOTES_RESPONSE)
appr_rows = "\n".join(f"| {esc(n)} | {esc(r)} |" for n, r in D.APPROVAL)
q_rows = "\n".join(f"| {n} | {esc(q)} | {esc(s)} |" for n, q, s in D.QUESTIONS)
vq_rows = "\n".join(f"| {esc(q)} | {esc(a)} |" for q, a in D.VIEWER_QUESTIONS)
shot_rows = "\n".join(f"| {s} | {', '.join(x['beats'])} | {esc(d)} |" for (s, d), x in zip(D.SHOT_PLAN, out["shots"]))
mon_rows = "\n".join(f"| {a} | {s} | {esc(f)} | {li} | {esc(v)} | {m or 'no: frozen'} |"
                     for a, s, f, li, v, m in D.MONSTER_SHOTS)
nar_bar = ", ".join(f"{v['voice'].lower()} {by_voice.get(v['voice'], 0)}" for v in D.VOICE_CAST if by_voice.get(v["voice"]))
q13_rows = "\n".join(f"| {q['key']} | \"{esc(q['line'])}\" (in the voice track) | \"{esc(q['as_written'])}\" (kept "
                     f"aside) | {esc(q['caption'])} | {esc(q['why'])} |" for q in D.Q13_REWORDED)

step2 = []
if MEASURED:
    rows = []
    for b in beats:
        mv_s, mv_d = b["start"] - b["target_start"], b["dur"] - b["target_dur"]
        flag = " **moved**" if abs(mv_s) > 0.3 or abs(mv_d) > 0.3 else ""
        rows.append(f"| {b['id']} | {'+'.join(dict.fromkeys(b['speakers']))} | {b['target_dur']:.2f} | {b['dur']:.2f} | "
                    f"{tc(b['target_start'])} | {tc(b['start'])} | {mv_s:+.2f} | {mv_d:+.2f}{flag} |")
    moved_txt = "\n".join(f"- {b['id']}: {esc(why_moved(b))}" for b in moved) or "- none"
    rec_rows = "\n".join(f"| {m['file']} | {esc(m['text'])} | {esc(m['heard'])} | {'yes' if m['heard_ok'] else 'NO'} | "
                         f"{m['lufs']:.3f} | {m['true_peak_panned_dbtp']:.2f} | {m['pan']:+.1f} |" for m in MANIFEST)
    tight_rows = "\n".join(
        f"| {x['clip']} | {esc(x['text'])} | {x['ends']:.3f} | {x['cut']:.3f} | {esc(x['cut_what'])} | "
        + (f"runs through it by {-x['before_cut']:.3f} s" if x["runs_through"] else f"{x['before_cut']:.3f} s before")
        + " |" for x in tight) or "| (none) | | | | | |"
    fixes = ("\n".join(f"- `{k}`: {esc(v)}" for k, v in V.TTS_FIX.items())
             or "- none: every clip was heard in full as rendered")
    unres = "\n".join(f"- `{k}`: {esc(v[0])} (tried: {', '.join(v[1])})" for k, v in V.UNRESOLVED.items()) or "- none"
    alt_block = []
    if ALT is not None and "runtime_track" in ALT:
        alt_rows = "\n".join(
            f"| {a['key']} | \"{esc(a['text'])}\" | {a['clip']:.2f} | {a['track_clip']:.2f} | {a['delta']:+.2f} | "
            f"{a['beat_dur_track']:.2f} -> {a['beat_dur']:.2f} | {a['beat_wps_track']:.2f} -> "
            f"{a['beat_wps']:.2f} | {esc(a['cut_moves'])} | {a['runtime']:.2f} | {esc(a['heard'])} "
            f"({'yes' if a['heard_ok'] else 'NO'}) | {a['lufs']:.3f} |" for a in ALT["alternates"])
        alt_block = [
            "**Question 13's as-written lines** (decided: both rewordings are in the track; step 2's renders of the "
            "as-written lines are kept aside unchanged in `ep04/audio/alternates/`, measured against the track as it is, "
            "never placed; `alternates.json`):", "",
            "| Clip | As written (kept aside) | Clip (s) | In the track (s) | Change | Beat (s) | Beat w/s | Cuts after it "
            "| Runtime (s) | Heard | LUFS |", "|---|---|---|---|---|---|---|---|---|---|---|", alt_rows, "",
            f"Putting both back would make the runtime {ALT['runtime_both']:.2f} s ({ALT['runtime_both'] - TOTAL:+.2f} "
            f"s); every later beat would move by the change, and nothing else in the layout would change (the silences "
            f"stay).", ""]
    step2 = [
        "## 12. Step 2: the voices as measured", "",
        f"Every sentence rendered once at its speaker's one speed (`tools/animatic/voice_lines.py`, fixed-sentence mode, "
        f"config `ep04/src/voices.py`), cleaned with VIDEO_RULES D3's chain exactly as Part 3 (24 -> 48 kHz once, 75 Hz "
        f"high-pass, syllable compression, -16.2 LUFS on the stereo bus within {spread:.3f} dB, -5 dBTP true-peak "
        f"limit, 15/40 ms trims, 10/30 ms fades) and checked by the offline speech recognizer. GUEST-DRIVER is "
        f"DRIVER's exact render with the light wall muffle before the loudness stage. Files: `ep04/audio/lines/` (one "
        f"WAV per sentence + manifest.json), `audio/voice-track.wav` (48 kHz 24-bit; Brody and the copy placed where "
        f"they stand), `voice-track-preview.mp3`, `voice-timeline.png`, `timing.json`, `word_times.json`, "
        f"`alternates/`.", "",
        "**Against the outline's targets** (OUTLINE.md sections 5-6, from a scratch render; a move over 0.3 s is "
        "marked):", "",
        "| Beat | Speaker | Outline dur | Measured dur | Outline start | Start | Start moved | Length moved |",
        "|---|---|---|---|---|---|---|---|", *rows, "",
        f"Runtime {TOTAL:.2f} s (outline {D.RUNTIME_TARGET:.2f} s, {dev:+.2f} s; limit {D.RUNTIME_MAX:.1f} s).", "",
        "**Beats that moved more than 0.3 s, and why:**", "", moved_txt, "",
        "**Silences changed from the outline's** (only leads and tails move to hold the runtime; never a speed or a "
        "word): " + ("; ".join(sil_moves) or "none") + ".", "",
        "**Voice lines that end less than 0.1 s before the next cut** (every beat boundary plus OUTLINE.md section 9's "
        "in-beat cuts; a cut on a word lands on that word's start):", "",
        "| Clip | Line | Ends (s) | Cut (s) | Cut | Gap |", "|---|---|---|---|---|---|", tight_rows, "",
        "**The recognizer on every clip** (what it heard; the loudness on the stereo bus; the true peak as panned):", "",
        "| Clip | Line | Heard | Every word | LUFS | dBTP | Pan |", "|---|---|---|---|---|---|---|", rec_rows, "",
        "**TTS-text fixes** (`voices.py` TTS_FIX; never a speed):", "", fixes, "",
        "**Still missed after 3 or more tries:**", "", unres, "",
        f"**Each spoken beat as it plays** (its clips in place, {D.GAP} s apart or the beat's own gaps; a miss here is "
        "reported, not fixed):", "",
        "| Beat | Heard | Every word |", "|---|---|---|",
        "\n".join(f"| {k} | {esc(x['heard_beat'])} | {'yes' if x['heard_beat_ok'] else 'NO'} |"
                  for k, x in TIMING.items() if x.get('heard_beat') is not None), "", *alt_block,
        "---", ""]

S = []
S += [f"# Don't Open The Door, Part {D.EPISODE}: \"{D.TITLE}\" (Script)", "",
      STATUS_LINE, "",
      ("Every time below is measured from the rendered voice lines. The story outline with the reasoning behind it is "
       "`ep04/OUTLINE.md`." if MEASURED else "The times below are pre-measured."), "",
      "| | |", "|---|---|",
      f"| **Series** | {D.SERIES} |",
      f"| **Episode** | Part {D.EPISODE}, \"{D.TITLE}\" (story v{D.STORY_VERSION}, approved {D.APPROVAL_DATE}: "
      f"\"{D.APPROVAL_REPLY}\") |",
      f"| **Rule** | {D.RULE_NO}: \"{D.RULE_TEXT}\" (planted in B10, the strip in B16 for {strip:.2f} s; tally 3 -> 4, "
      f"a silent tick on 'gone') |",
      f"| **Story clock** | {D.CLOCK} |",
      f"| **Runtime** | {TOTAL:.2f} s (outline {D.RUNTIME_TARGET:.2f} s, limit {D.RUNTIME_MAX:.1f} s: "
      f"{D.RUNTIME_NOTE}), one cut for YouTube Shorts and TikTok |",
      f"| **Spoken words** | {words_total} in {n_sent} sentences ({nar_bar}). Milo never speaks out loud |",
      f"| **Narrator pace** | {narr_avg_talk:.2f} words/s over his sentences with the held silences out "
      f"({narr_avg_talk_nocta:.2f} without the CTA; {narr_avg_beat:.2f} with them in; the outline's measure "
      f"{narr_outline:.2f}); fastest beat over its own length {mx['wps']:.2f} ({mx['id']}) |",
      "| **Voices** | " + "; ".join(voice_desc(v["voice"]) for v in D.VOICE_CAST)
      + ". One speed and one level each, every line; no whispers, no pitch shifts |",
      f"| **Beats / setups / segments** | {len(beats)} beats (all spoken), {n_shots} camera setups, {segs} timeline "
      f"segments before the freeze (one every {pre_freeze / segs:.2f} s) |",
      f"| **The monster** | Frozen and lit in {len(D.MONSTER_SHOTS)} shots (S01, S02, S04, S05), off screen from "
      f"{tc(gone_t)}; never seen moving; the take is never shown |",
      f"| **Cliffhanger** | \"Someone missing\": one green slide on the edge of the light; the freeze at "
      f"{tc(fr['start'])} ({pct(fr['start'], TOTAL):.1f}%), held {fr['dur']:.2f} s |",
      f"| **Like goal** | {D.LIKE_GOAL:,} likes, end card **{D.CTA_ALTERNATES[0][2]}** (set the real number from "
      f"Part 3's first 48 hours) |",
      f"| **Decided items** | \"{D.DECIDED_REPLY}\" ({D.DECIDED_DATE}): every question its default. Q13 the B08 and "
      f"B14 rewordings in the track (the as-written renders kept aside); Q14 the dryer keeps tumbling (DRYER_STOPS = "
      f"{D.DRYER_STOPS}); Q15 the stamp '{D.DELIVERY_STAMP}', S07 from the knees up; Q2 the runtime kept; Q4 the trap "
      f"freezes it for good (a goodnight: the Part 8 outline) |",
      "| **Source of truth** | `ep04/src/data.py` (+ `voices.py` for the renders), built by `ep04/src/build.py` into "
      "this file, BEAT_SHEET.md, beats.json and narration.txt |", "",
      "**The episode in one breath:** " + D.SUMMARY, "", "---", "",
      "## What the approval settles", "",
      f"The creator's reply to story v{D.STORY_VERSION} on {D.APPROVAL_DATE}: \"{D.APPROVAL_REPLY}\" (the story "
      f"question). The other questions were put to him again, and on {D.DECIDED_DATE} he replied \"{D.DECIDED_REPLY}\": "
      "every question takes the outline's default.", "",
      "| Point | What it means |", "|---|---|", appr_rows, "",
      "**The outline's 16 questions:**", "",
      "| # | Question | Where it stands |", "|---|---|---|", q_rows, "",
      "**Question 13's two rewordings** (decided: both in the voice track; the as-written renders are kept aside):", "",
      "| Sentence | In the track | As written | Captions | Why it was asked |", "|---|---|---|---|---|",
      q13_rows, "",
      f"**Question 14** (the dryer): `DRYER_STOPS = {D.DRYER_STOPS}` in data.py (decided: the default). The one running "
      f"dryer keeps tumbling under the voice to the end; B15's 0.5 s lead is a still beat on the empty sidewalk. No time "
      f"changes; the sound plan, the plant and the comment bait follow.", "",
      f"**Question 15** (last night's delivery): `DELIVERY_STAMP = '{D.DELIVERY_STAMP}'` (decided: the default; Brody "
      f"was asleep by then). It is an overlay drawn in step 5, never baked into a storyboard frame. S07 frames the boys "
      f"from the knees up, so the doormat is never seen; the Part 6 outline says where those nuggets went.", "",
      "---", "",
      "## Your notes, and what Part 4 does", "",
      "| Your note | What Part 4 does |", "|---|---|", notes_rows, "", "---", "",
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
      "**Checked against the bible:**", ""]
S += [f"- {c}" for c in D.CANON_CHECKS]
S += ["", "---", "",
      "## 4. Voices", "",
      "One voice, one speed and one level per character, for every line. No whispering, no emotional delivery, no "
      "pitch shifts and no per-line speed changes. GUEST-DRIVER is DRIVER's exact render; only the light wall muffle "
      "and where it comes from set it apart. In a beat with mixed speakers each sentence is its own clip in its own "
      "speaker's voice.", "",
      "| Voice | Who | Kokoro voice | Speed | Effects | Pan | Plan | Mix |",
      "|---|---|---|---|---|---|---|---|", voice_rows, "",
      "**Lines per voice:**", ""] + voice_lines + [
      "---", "",
      "## 5. Overlays", "",
      D.RULES_OVERLAY_INTRO, "",
      "```text", *D.RULES_OVERLAY, "```", ""] + [f"- {o}" for o in D.OVERLAYS] + [
      "", "**Continuity:**", ""] + [f"- {c}" for c in D.CONTINUITY] + [
      "", "---", "",
      "## 6. Monster shots", "",
      "Every shot where any part of it is visible. It is frozen and lit in every one, and nothing of it is on screen "
      f"after B08's cut on 'One' ({tc(gone_t)}).", "",
      "| Beat | Setup | Framing | Light | What's visible | Moves on screen? |", "|---|---|---|---|---|---|", mon_rows,
      ""] + [f"- {n}" for n in D.MONSTER_NOTES] + [
      "", "---", "",
      "## 7. Plants, payoffs, laughs and comment bait", "",
      "| Plant | Where | What |", "|---|---|---|", plants, "", D.LAUGHS_NOTE, "",
      "**What the comments will argue about:**", ""] + [f"- {c}" for c in D.COMMENT_BAIT] + [
      "", "---", "",
      "## 8. Where this departs from the house rules (approved with the story as written)", ""] + [
      f"{i}. {d}" for i, d in enumerate(D.DEVIATIONS, 1)] + [
      "", "---", "",
      "## 9. Bible changes", "", D.BIBLE_CHANGES_NOTE, "", "---", "",
      "## 10. Alternate CTA lines (same beat, same timing)", "",
      "| Goal | Spoken CTA | End card |", "|---|---|---|", cta_rows, "", "---", "",
      "## 11. Shot plan (camera setups; locked at step 3) and the new set", "",
      "| Setup | Beats | What it is |", "|---|---|---|", shot_rows, "",
      "**The new set:** " + D.LAUNDROMAT_SET, "", "---", ""] + step2 + [
      "## 13. Build checks", "",
      "Hard checks (the build fails on any):", "",
      "| Result | Check | Value |", "|---|---|---|", "@@HARD@@", "",
      "Targets (reported, not fatal):", "",
      "| Result | Check | Value |", "|---|---|---|", fmt_rows(soft), "",
      "Numbers for reference:", "",
      "| | Measure | Value |", "|---|---|---|",
      "\n".join(f"| info | {esc(n)} | {esc(d)} |" for _, n, d in info), ""]
SCRIPT = "\n".join(S)
check(hard, STATUS_LINE in SCRIPT.splitlines(), "SCRIPT.md status line", STATUS_LINE)
SCRIPT = SCRIPT.replace("@@HARD@@", fmt_rows(hard))

# ---------------------------------------------------------------- report + write
print(f"Part {D.EPISODE} '{D.TITLE}' v{D.STORY_VERSION}: {TOTAL:.2f} s, {words_total} words, {len(beats)} beats, "
      f"{n_shots} setups, {segs} segments before the freeze; narrator {narr_avg_talk:.2f} w/s holds out "
      f"({narr_avg_beat:.2f} with them; outline measure {narr_outline:.2f})")
for title, rows in [("HARD", hard), ("TARGETS", soft), ("INFO", info)]:
    print(f"-- {title}")
    for ok, n, d in rows:
        print(f"  {'ok ' if ok else 'XX '} {n}: {d}")
if "--check" not in sys.argv:
    files = {EP / "beats.json": json.dumps(out, indent=2, ensure_ascii=False) + "\n", EP / "BEAT_SHEET.md": BEAT_SHEET,
             EP / "SCRIPT.md": SCRIPT}
    if NARR == D.APPROVED_NARRATION:  # narration.txt is the approved text, byte for byte (never anything else)
        files[EP / "narration.txt"] = NARR
    for p, txt in files.items():
        p.write_text(txt)
        print("wrote", p.relative_to(REPO))
sys.exit(0 if all(ok for ok, _, _ in hard) else 1)
