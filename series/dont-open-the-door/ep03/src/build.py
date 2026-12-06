#!/usr/bin/env python3
"""Build Part 3 ("It Looks Back") story deliverables from data.py, and run the checks.

Writes (never hand-edit them):
    series/dont-open-the-door/ep03/beats.json      (Part 2's schema: each beat's shots for contact_sheet.py, plus extra
                                                    fields: segments, cuts, holds, the measured audio)
    series/dont-open-the-door/ep03/BEAT_SHEET.md   (VIDEO_RULES step 1's columns)
    series/dont-open-the-door/ep03/SCRIPT.md
    series/dont-open-the-door/ep03/narration.txt   (one spoken beat per line, Part 2's format)

Usage: python3 series/dont-open-the-door/ep03/src/build.py [--check]   (--check: report only, write nothing)
Exit code 1 if any hard check fails.

The checks follow the creator's direction from Part 2 on (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON"):
one story line, about 14-20 beats, the narrator at about 2.5-2.9 words per second with no beat over 3.0, a runtime up
to 75 s, and one voice, one speed and one level per character with no whispers. Part 3 adds: Milo out loud is the
narrator's exact render placed where he stands; the creator's two approved lines are exact; the monster is never seen
moving in light and in the dark only as a slow finger creep or curl ('keep the rule'); the scripted holds stay.
Story v3 adds: the second half's approved lines word for word (data.py APPROVED_V3, with the creator's later line
changes, APPROVAL_LINE_CHANGES, applied: APPROVED_LINES); a runtime up to data.py's
RUNTIME_MAX (90 s: the creator approved about 86 s for this episode); mixed speakers inside a beat (data.py 'speakers',
one per sentence; without it every sentence is the beat's voice, as before) and per-beat gaps; no laugh or comedy sound
after B10. The narrator's pace is counted over his own sentences, with every scripted hold out (a lead over 0.3 s, a
tail over 0.5 s, a gap over GAP); for a beat with one speaker and GAP gaps that is exactly the old per-beat count.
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
STATUS_LINE_DRAFT = ("Status: story v3, approved (\"Approved\"): B01-B12 as v2, new lines in B13-B18; times "
                     "pre-measured (step 2 not run).")
STATUS_LINE_MEASURED = ("Status: story v3, approved (\"Approved\"): B01-B12 as v2, new lines in B13-B18 (B17's first "
                        "sentence since changed, approved: v3.1); step 2 done: every time below is measured from the "
                        "rendered voices.")

NUM_WORDS = {250: "two hundred fifty", 500: "five hundred", 1000: "one thousand", 2500: "twenty-five hundred"}
NEXT_PART = {2: "two", 3: "three", 4: "four", 5: "five"}
SPEAKER_LABEL = {"NARRATOR": "NARRATOR (Milo, V.O.)", "BRODY": "BRODY", "MILO": "MILO (OUT LOUD)", None: "(no words)"}
READ_WHO = {"NARRATOR": "MILO (V.O.)", "BRODY": "BRODY", "MILO": "MILO (OUT LOUD)"}
CAST = {v["voice"]: v for v in D.VOICE_CAST}
FORBIDDEN = ["roblox", "lego", "minifigure", "minecraft"]  # VIDEO_RULES A9: never on screen, in prompts or upload text
PER_LINE_VOICE_KEYS = ["speed", "pitch", "rate", "whisper_amount", "emotion_tag", "style", "kokoro", "fx", "gain"]
LIGHTS = {"dark", "dawn", "daylight", "sunset strip", "beam"}
DARK_MOVES = {"finger creep", "finger curl"}  # the only on-screen motion it has, and only in the dark

# ---- story-level numbers (the creator's direction; Part 3's approved departures)
MAX_RUNTIME = D.RUNTIME_MAX
BEATS_RANGE = (14, 20)
NARR_AVG_RANGE = (2.5, 2.9)
BEAT_WPS_MAX = 3.0
SENTENCE_MAX_WORDS = 9
SETUPS_RANGE = (12, 20)  # bible section 3: 12-16, up to 20 in an episode with action set pieces (approved)
HOOK_FIRST_WORD_MAX = 1.0
HOOK_DONE_MAX = 6.0      # the outline's 3-6 s window for "That's not me. It's been using my voice."
FREEZE_MIN = 4.5
NORMAL_LEAD, NORMAL_TAIL = 0.3, 0.5  # the outline's "holds out" rule: a lead over 0.3 s or a tail over 0.5 s is a hold
SILENCE_MIN = 1.0        # the black at sunset (B15) and the silence after 'doors' (B16) never under 1.0 s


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


def collapse(seq):
    out = []
    for s in seq:
        if not out or out[-1] != s:
            out.append(s)
    return out


# ---------------------------------------------------------------- timeline
# Step 2 (audio first) writes audio/timing.json from the rendered lines. It is used only if it was made for this story
# version and has the same beats; otherwise the pre-measured lengths in data.py stand.
TIMING_F = EP / "audio" / "timing.json"
MANIFEST_F = EP / "audio" / "lines" / "manifest.json"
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
STATUS_LINE = STATUS_LINE_MEASURED if MEASURED else STATUS_LINE_DRAFT
print("timing:", timing_note)

beats = []
t = 0.0
tt = 0.0
for i, src in enumerate(D.BEATS, 1):
    b = dict(src)
    b["id"] = f"B{i:02d}"
    for k, v in dict(freeze=False, hold=0.0, hold_in=None, hold_min=None, laugh=False, source=None, peak_at=None,
                     continues=False, gaps=None, speakers=None, sources=None).items():
        b.setdefault(k, v)
    b["data_dur"] = src["dur"]
    b["target_dur"] = D.OUTLINE_TARGETS[b["id"]]
    b["target_start"] = round(tt, 2)
    tt += b["target_dur"]
    b["audio"] = TIMING[b["id"]] if MEASURED else None
    if MEASURED:
        b["dur"] = TIMING[b["id"]]["dur"]
    b["start"] = round(t, 2)
    t += b["dur"]
    b["end"] = round(t, 2)
    b["sentences"] = sentences_of(b["narration"]) if b["voice"] else []
    # each sentence's speaker (story v3: a beat may mix speakers); without 'speakers' every sentence is the voice
    b["speakers"] = list(b["speakers"] or [b["voice"]] * len(b["sentences"]))
    b["mixed"] = len(set(b["speakers"])) > 1
    b["sources"] = dict(b["sources"] or ({b["voice"]: b["source"]} if b["source"] else {}))
    if b["source"] is None and b["voice"] in b["sources"]:
        b["source"] = b["sources"][b["voice"]]
    b["words"] = len(words_of(b["narration"]))
    b["wps"] = b["words"] / b["dur"] if b["words"] else 0.0
    b["gaps"] = list(b["gaps"] or [D.GAP] * max(0, len(b["clips"]) - 1))
    assert len(b["gaps"]) == max(0, len(b["clips"]) - 1), (b["id"], "one gap per pair of sentences")
    b["held"] = (max(0.0, b["lead"] - NORMAL_LEAD) + max(0.0, b["tail"] - NORMAL_TAIL)
                 + sum(max(0.0, g - D.GAP) for g in b["gaps"])) if b["voice"] else b["dur"]
    b["talk"] = b["dur"] - b["held"]
    b["wps_talk"] = b["words"] / b["talk"] if b["words"] else 0.0
    # per sentence: its speaker, words, talk time (its clip, plus the lead / gap after it / tail up to the normal
    # 0.3 / GAP / 0.5 s) and span (the same with the holds in). A beat's sentences sum to its talk and its length.
    rows, n_s = [], len(b["sentences"])
    for k, (s_, spk) in enumerate(zip(b["sentences"], b["speakers"])):
        c = b["clips"][k] if k < len(b["clips"]) else 0.0
        talk, span = c, c
        if k == 0:
            talk, span = talk + min(b["lead"], NORMAL_LEAD), span + b["lead"]
        if k < n_s - 1:
            talk, span = talk + min(b["gaps"][k], D.GAP), span + b["gaps"][k]
        else:
            talk, span = talk + min(b["tail"], NORMAL_TAIL), span + b["tail"]
        rows.append({"k": k + 1, "speaker": spk, "text": s_, "words": len(words_of(s_)), "talk": talk, "span": span})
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
    for r in b["rows"]:
        by_voice[r["speaker"]] = by_voice.get(r["speaker"], 0) + r["words"]
freeze_len = sum(b["dur"] for b in beats if b["freeze"])
goal_words = NUM_WORDS.get(D.LIKE_GOAL, str(D.LIKE_GOAL))
next_part = NEXT_PART[D.EPISODE + 1]
# the narrator's pace over his own sentences (a beat with mixed speakers counts only his; see the docstring)
narr_rows = [r for b in spoken for r in b["rows"] if r["speaker"] == "NARRATOR"]
narr_words = sum(r["words"] for r in narr_rows)
narr_avg_talk = narr_words / sum(r["talk"] for r in narr_rows)
narr_avg_beat = narr_words / sum(r["span"] for r in narr_rows)
narr_rows_nocta = [r for b in spoken if not b["freeze"] for r in b["rows"] if r["speaker"] == "NARRATOR"]
narr_avg_talk_nocta = sum(r["words"] for r in narr_rows_nocta) / sum(r["talk"] for r in narr_rows_nocta)

# ---- the creator's direction (hard)
check(hard, TOTAL <= MAX_RUNTIME, f"Runtime <= {MAX_RUNTIME:.1f} s", f"{TOTAL:.2f} s")
check(hard, BEATS_RANGE[0] <= len(beats) <= BEATS_RANGE[1], f"{BEATS_RANGE[0]}-{BEATS_RANGE[1]} beats",
      f"{len(beats)} beats ({len(spoken)} spoken, {len(beats) - len(spoken)} wordless action)")
bad = [f"{b['id']} {b['wps']:.2f}" for b in spoken if b["wps"] > BEAT_WPS_MAX]
mx = max(spoken, key=lambda b: b["wps"])
check(hard, not bad, f"No beat over {BEAT_WPS_MAX:.1f} w/s over its own length (every speaker)",
      ", ".join(bad) or f"max {mx['wps']:.2f} ({mx['id']}, {mx['voice']})")
check(hard, NARR_AVG_RANGE[0] <= narr_avg_talk <= NARR_AVG_RANGE[1],
      f"Narrator average {NARR_AVG_RANGE[0]}-{NARR_AVG_RANGE[1]} w/s with the scripted holds out (leads over "
      f"{NORMAL_LEAD} s, tails over {NORMAL_TAIL} s, gaps over {D.GAP} s; his own sentences)",
      f"{narr_avg_talk:.2f} w/s ({narr_avg_talk_nocta:.2f} without the CTA; {narr_avg_beat:.2f} with the holds in)")
long_s = [f"{b['id']}: '{s}' ({len(words_of(s))} w)" for b in spoken for s in b["sentences"]
          if len(words_of(s)) > SENTENCE_MAX_WORDS]
n_sent = sum(len(b["sentences"]) for b in spoken)
longest = max(len(words_of(s)) for b in spoken for s in b["sentences"])
check(hard, not long_s, f"Short sentences: every sentence <= {SENTENCE_MAX_WORDS} words",
      ", ".join(long_s) or f"all {n_sent} sentences, longest {longest} words")
not_false = [b["id"] for b in beats if b.get("whisper", None) is not False]
check(hard, not not_false, "whisper=False on every beat (no whispered lines)",
      ", ".join(not_false) or f"all {len(beats)} beats False")

# one voice, one speed, one level per speaker: VOICE_CAST, voices.py and (once rendered) every clip agree
cast_bad = []
for b in spoken:
    if b["voice"] not in CAST:
        cast_bad.append(f"{b['id']}: {b['voice']} is not in VOICE_CAST")
    if len(b["speakers"]) != len(b["sentences"]) or b["speakers"][0] != b["voice"]:
        cast_bad.append(f"{b['id']}: speakers {b['speakers']} (one per sentence, the first = voice)")
    cast_bad += [f"{b['id']}: speaker {s} is not in VOICE_CAST" for s in set(b["speakers"]) if s not in CAST]
    extra = [k for k in PER_LINE_VOICE_KEYS if k in D.BEATS[int(b["id"][1:]) - 1]]
    if extra:
        cast_bad.append(f"{b['id']}: per-line voice setting {extra}")
for v in D.VOICE_CAST:
    if not isinstance(v.get("speed"), (int, float)) or not isinstance(v.get("kokoro"), str) or "," in v["kokoro"]:
        cast_bad.append(f"{v['voice']}: needs exactly one Kokoro voice and one numeric speed")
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
# A TTS lead word is VIDEO_RULES D2's fix for a swallowed first consonant (a throwaway word cut off at the first
# pause: a change to the text sent to the TTS, like a respelling or phonemes, not a voice setting). It is allowed only
# on a clip whose voices.py TTS_FIX names it; any other lead in a rendered clip is flagged.
LEAD_OK = {k: v["lead"] for k, v in V.TTS_FIX.items() if v.get("lead")}
for m in MANIFEST:
    want = V.VOICES[m["speaker"]]
    want_fx = V.FX[want[2]] if want[2] else "none"
    stray_lead = m.get("tts_lead") and LEAD_OK.get(f"{m['beat']}_s{m['sentence']}") != m["tts_lead"]
    if (m["kokoro"], m["speed"], m["fx"]) != (want[0], want[1], want_fx) or stray_lead:
        cast_bad.append(f"{m['file']}: rendered {m['kokoro']} x{m['speed']} {m['fx']}")
    if m["beat"] in BY_ID and BY_ID[m["beat"]]["speakers"][m["sentence"] - 1] != m["speaker"]:
        cast_bad.append(f"{m['file']}: rendered as {m['speaker']}, the beat says "
                        f"{BY_ID[m['beat']]['speakers'][m['sentence'] - 1]}")
spread = (max(m["lufs"] for m in MANIFEST) - min(m["lufs"] for m in MANIFEST)) if MANIFEST else 0.0
if MANIFEST and spread > 0.1:
    cast_bad.append(f"clip loudness spread {spread:.3f} dB (D3: within about 0.1 dB)")
check(hard, not cast_bad, "Speakers' voices fixed: one voice, one speed, one level each (VOICE_CAST = voices.py = "
      "every rendered clip; no per-line settings; clip loudness within 0.1 dB)",
      "; ".join(cast_bad) or ", ".join(f"{v['voice']} {v['kokoro']} x{v['speed']:.2f}" for v in D.VOICE_CAST)
      + (f"; {len(MANIFEST)} clips, loudness spread {spread:.3f} dB" if MANIFEST else ""))

# Milo out loud: the narrator's exact render, placed where he stands, tagged (OUT LOUD), no lip-sync. No copies.
milo_bad = []
milo = CAST.get("MILO")
nar = CAST["NARRATOR"]
if not milo or milo.get("same_as") != "NARRATOR" or (milo["kokoro"], milo["speed"], milo["fx"]) != (
        nar["kokoro"], nar["speed"], nar["fx"]):
    milo_bad.append("VOICE_CAST MILO is not the NARRATOR's exact voice, speed and chain")
if V.VOICES.get("MILO") != V.VOICES["NARRATOR"]:
    milo_bad.append("voices.py renders MILO differently from the NARRATOR")
if not V.PAN_SPEAKER.get("MILO"):
    milo_bad.append("MILO is not placed where he stands (PAN_SPEAKER 0: the narrator's own place)")
if milo and "lip-sync" not in milo["plan"]:
    milo_bad.append("VOICE_CAST MILO does not say 'no lip-sync'")
for b in spoken:
    for spk in dict.fromkeys(b["speakers"]):  # every speaker of the beat (story v3: a beat may mix them)
        if spk == "MILO":
            if "(OUT LOUD)" not in b["captions"] or "(OUT LOUD)" not in b["onscreen"]:
                milo_bad.append(f"{b['id']}: no '(OUT LOUD)' tag")
            if not b["sources"].get(spk):
                milo_bad.append(f"{b['id']}: no source (where he stands)")
        if spk in ("BRODY", "MILO") and not b["sources"].get(spk):
            milo_bad.append(f"{b['id']}: in-scene line ({spk}) without a source")
        if spk not in ("NARRATOR", "BRODY", "MILO"):
            milo_bad.append(f"{b['id']}: {spk} speaks (the monster never speaks in Part 3)")
milo_where = [b["id"] for b in spoken if "MILO" in b["speakers"]]
if milo_where != ["B18"]:
    milo_bad.append(f"Milo speaks out loud in {milo_where} (only in B18)")
if V.COPIES or any(v.get("copies") for v in D.VOICE_CAST):
    milo_bad.append("copies are cast, but the monster never speaks in Part 3")
for m in MANIFEST:
    if m["pan"] != V.PAN_SPEAKER[m["speaker"]]:
        milo_bad.append(f"{m['file']}: placed at pan {m['pan']}, not {V.PAN_SPEAKER[m['speaker']]}")
mlines = [b for b in spoken if "MILO" in b["speakers"]]
check(hard, not milo_bad, "Milo out loud = the narrator's exact render, placed where he stands, tagged (OUT LOUD), no "
      "lip-sync, only in B18; in-scene lines placed where the speaker stands; no copies (the monster never speaks)",
      "; ".join(milo_bad) or ", ".join(f"{b['id']} MILO at pan {V.PAN_SPEAKER['MILO']:+.1f}" for b in mlines)
      + f"; BRODY at pan {V.PAN_SPEAKER['BRODY']:+.1f}; NARRATOR centred")

# the approved lines, exactly: v2's two locked lines (kept verbatim in story v3: B14's are its 2nd and 3rd sentences,
# B17's is its last) and story v3's second half, every sentence with its speaker (data.py APPROVED_V3 with the later
# approved line changes applied: APPROVED_LINES; v3.1: B17's first sentence is "This time, he didn't say a word.")
APPROVED = getattr(D, "APPROVED_LINES", getattr(D, "APPROVED_V3", {}))
B17_OPENING = ["This time, he didn't say a word.", "It found him anyway."]  # v3.1 (data.py APPROVAL_LINE_CHANGES)
lock_bad = []
b14 = BY_ID["B14"]["sentences"]
lk14 = sentences_of(D.LOCKED_LINES["B14"])
if not any(b14[i:i + len(lk14)] == lk14 for i in range(len(b14))):
    lock_bad.append(f"B14 is {b14}")
b17 = BY_ID["B17"]["sentences"]
if not b17 or b17[-1] != D.LOCKED_LINES["B17_s3"] or b17[:2] != B17_OPENING:
    lock_bad.append(f"B17 is {b17}")
for bid, want in APPROVED.items():
    got = [(s, t) for s, t in zip(BY_ID[bid]["speakers"], BY_ID[bid]["sentences"])]
    if got != [tuple(x) for x in want]:
        lock_bad.append(f"{bid} is {got}, approved {want}")
n_v3 = sum(len(v) for v in APPROVED.values())
changes = getattr(D, "APPROVAL_LINE_CHANGES", [])
check(hard, not lock_bad, "The approved lines, exactly: story v3's second half (B13-B18, every sentence and its "
      "speaker, with the later approved line changes) and v2's two locked lines (B14's 'Up all night. We sleep "
      "straight to sunset.'; B17's last sentence)",
      "; ".join(lock_bad) or f"{n_v3} v3 sentences in B13-B18"
      + "".join(f" ({c['beat']} s{c['sentence']} '{c['now']}', approved since)" for c in changes)
      + f"; B14 '{D.LOCKED_LINES['B14']}'; B17 s1-s2 '{' '.join(B17_OPENING)}', s{len(b17)} "
      f"'{D.LOCKED_LINES['B17_s3']}'")
after10 = [b for b in beats if int(b["id"][1:]) > 10]
gags = [b["id"] for b in after10 if b["laugh"] or re.search(r"bwomp|boing|slide.whistle|kazoo|rimshot|sad trombone",
                                                            b["sfx"].lower())]
check(hard, not gags, "No laugh, gag or comedy sound after B10 (Brody's v3 lines read flat)",
      ", ".join(gags) or f"B11-{beats[-1]['id']}: none")
digits = [b["id"] for b in beats if re.search(r"\d", b["narration"])]
check(hard, not digits, "No digits in the narration", ", ".join(digits) or "none")
hook_done = hook_beats[-1]["end"] if hook_beats else 0.0
check(hard, beats[0]["first_word_t"] <= HOOK_FIRST_WORD_MAX and hook_done <= HOOK_DONE_MAX,
      f"Hook: first word by {HOOK_FIRST_WORD_MAX:.1f} s, hook 2 done by {HOOK_DONE_MAX:.1f} s (the outline's 3-6 s "
      f"window)", f"first word at {beats[0]['first_word_t']:.2f} s ({beats[0]['voice']}), hook done at {hook_done:.2f} s")
check(hard, goal_words in cta["narration"].lower() and f"part {next_part}" in cta["narration"].lower()
      and cta["freeze"] and D.LIKE_GOAL == 1000, "The last beat is the freeze and names the like goal (1000) and the "
      "next part", cta["narration"])
check(hard, D.CTA_ALTERNATES[0][1] == cta["narration"] and "1K LIKES = PART 4" in cta["onscreen"],
      "CTA_ALTERNATES[0] equals the CTA line; the end card says 1K LIKES = PART 4", D.CTA_ALTERNATES[0][0])
check(hard, freeze_len >= FREEZE_MIN, f"Freeze >= {FREEZE_MIN} s", f"{freeze_len:.2f} s")
n_shots = len(D.SHOT_PLAN)
plan_ids = [s for s, _ in D.SHOT_PLAN]
used = {s for b in beats for s in b["shots"]}
shot_bad = sorted(used - set(plan_ids)) + [f"{s} unused" for s in plan_ids if s not in used]
check(hard, SETUPS_RANGE[0] <= n_shots <= SETUPS_RANGE[1] and not shot_bad,
      f"{SETUPS_RANGE[0]}-{SETUPS_RANGE[1]} camera setups (bible section 3, an action episode), every one used",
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
    nums = [a for a, _, _ in b["cuts"] if not isinstance(a, str)]
    if nums != sorted(nums) or any(not 0 < a < b["dur"] for a in nums):
        seg_bad.append(f"{b['id']} cut times {nums} outside the beat or out of order")
    for a, _, _ in b["cuts"]:
        if isinstance(a, str) and a not in [re.sub(r"[^A-Za-z']", "", w) for w in b["narration"].split()]:
            seg_bad.append(f"{b['id']} cut on '{a}', not a word of the line")
    prev_last = segs[-1]
check(hard, not seg_bad, "Each beat's shots match its first setup and cuts (beats.json orders the contact sheet)",
      "; ".join(seg_bad) or "all beats")
refs = sorted({r for n in D.LOGIC_NOTES for r in re.findall(r"\bB\d{2}\b", n)})
missing = [r for r in refs if r not in BY_ID]
unref = [n[:40] for n in D.LOGIC_NOTES if not re.search(r"\bB\d{2}\b", n)]
check(hard, not missing and not unref, "Every cause -> effect link names the beat(s) that show it, and they exist",
      (f"missing {missing}; " if missing else "") + (f"no beat named: {unref}" if unref else "")
      or f"{len(D.LOGIC_NOTES)} links, {len(refs)} beats referenced")
stamp_txt = f"RULE {D.RULE_NO}: BROKEN"
stamps = [b for b in beats if stamp_txt in b["onscreen"]]
tally_ok = (len(stamps) == 1 and "RULES BROKEN: 3" in stamps[0]["onscreen"]
            and any("RULES BROKEN: 2" in b["onscreen"] for b in beats if b["start"] < stamps[0]["start"]))
check(hard, tally_ok and D.RULES_OVERLAY == ["3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK."],
      f"One '{stamp_txt}' stamp; the tally goes 'RULES BROKEN: 2' -> 3; the rule 3 strip",
      f"{stamps[0]['id']} at {tc(stamps[0]['start'])}" if stamps else "none")
mism = [f"{b['id']} data {b['data_dur']:.2f} vs layout {b['premeasured']:.2f}" for b in spoken
        if abs(b["premeasured"] - b["data_dur"]) > 0.011]
mism += [f"{b['id']} {len(b['sentences'])} sentences vs {len(b['clips'])} clips" for b in spoken
         if len(b["sentences"]) != len(b["clips"])]
mism += [f"{b['id']} wordless with clips or a lead/tail" for b in beats if not b["voice"]
         and (b["clips"] or b["lead"] or b["tail"])]
check(hard, not mism, f"Beat lengths add up (lead + clips + gaps ({D.GAP} s, or the beat's own) + tail; one clip "
      "per sentence)",
      "; ".join(mism) or "all beats")
if MEASURED:
    off = [f"{b['id']} data {b['data_dur']:.2f}/{b['clips']} vs audio {b['dur']:.2f}/"
           f"{[round(x, 2) for x in b['audio'].get('clip_lens', [])]}" for b in beats
           if abs(b["data_dur"] - b["dur"]) > 0.005
           or [round(x, 2) for x in b["audio"].get("clip_lens", [])] != [round(x, 2) for x in b["clips"]]]
    off += [f"{b['id']} gaps {b['gaps']} vs audio {b['audio'].get('gaps')}" for b in beats
            if b["audio"].get("gaps", b["gaps"]) != b["gaps"]]
    check(hard, not off, "data.py's dur, clips and gaps are the measured ones (audio/timing.json)",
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

# the scripted holds: never under hold_min (the outline's hold minus 0.2 s, never under 0.5 s); the black at sunset
# and the silence after 'doors' never under 1.0 s
hold_bad, hold_rows = [], []
for b in beats:
    if not b["hold"]:
        continue
    room = {"lead": b["lead"], "tail": b["tail"], "black": None}[b["hold_in"]]
    if b["hold_in"] == "black":
        blk = [a for a, s, _ in b["cuts"] if s == "BLACK"]
        room = round(b["dur"] - blk[0], 2) if blk else 0.0
    if b["hold"] < max(0.5, b["hold_min"] or 0.5) - 1e-9 or room + 1e-9 < b["hold"]:
        hold_bad.append(f"{b['id']} {b['hold']:.2f} s (min {b['hold_min']}, room {room})")
    hold_rows.append(f"{b['id']} {b['hold']:.2f} s ({b['hold_in']})")
b15 = BY_ID["B15"]
black = b15["dur"] - [a for a, s, _ in b15["cuts"] if s == "BLACK"][0]
after_doors = BY_ID["B16"]["tail"] + (BY_ID["B17"]["peak_at"] or 0.0)
if MEASURED:
    after_doors = BY_ID["B16"]["audio"]["tail_measured"] + (BY_ID["B17"]["peak_at"] or 0.0)
if black < SILENCE_MIN - 1e-9 or after_doors < SILENCE_MIN - 1e-9:
    hold_bad.append(f"black {black:.2f} s, silence after 'doors' {after_doors:.2f} s")
check(hard, not hold_bad, "Scripted holds kept (>= 0.5 s, shrunk by 0.2 s at most); the black at sunset and the "
      "silence after 'doors' >= 1.0 s", "; ".join(hold_bad) or ", ".join(hold_rows)
      + f"; black {black:.2f} s; 'doors' to the peak {after_doors:.2f} s")

# keep the rule: it is never seen moving in light, and in the dark only as a slow finger creep or curl
rule_bad = []
for bid, setup, _, light, _, moves in D.MONSTER_SHOTS:
    b = BY_ID.get(bid)
    if not b or setup not in b["shots"]:
        rule_bad.append(f"{bid} {setup}: not a shot of that beat")
        continue
    if light not in LIGHTS:
        rule_bad.append(f"{bid} {setup}: unknown light '{light}'")
    if moves not in {None, "blink"} | DARK_MOVES:
        rule_bad.append(f"{bid} {setup}: moves '{moves}' (only a blink, or a finger creep or curl)")
    if moves in DARK_MOVES and light != "dark":
        rule_bad.append(f"{bid} {setup}: '{moves}' while lit ({light})")
    if b.get("light") not in (None, light):
        rule_bad.append(f"{bid}: beat light '{b['light']}' vs shot light '{light}'")
for b in beats:
    for w in ("lunge", "lunges", "chases it", "it runs", "it grabs"):
        if re.search(rf"\bit (?:{w})\b", b["action"].lower()):
            rule_bad.append(f"{b['id']}: '{w}' in the action")
moving = [f"{bid} {s} ({m}, {li})" for bid, s, _, li, _, m in D.MONSTER_SHOTS if m]
check(hard, not rule_bad, "Keep the rule: never seen moving while lit (a blink excepted); in the dark only a slow "
      "finger creep or curl; never a lunge, run or chase", "; ".join(rule_bad) or "moves only in: " + ", ".join(moving))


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
brody = [b for b in spoken if "BRODY" in b["speakers"]]
brody_early = [b for b in brody if int(b["id"][1:]) <= 10]  # the laughs (story v3's lines after B10 are read flat)


def brody_words(b):
    return " ".join(s_ for s_, sp in zip(b["sentences"], b["speakers"]) if sp == "BRODY")


bros = [b for b in brody if len(re.findall(r"\bbro\b", brody_words(b).lower())) > 1]
check(soft, 2 <= len(brody_early) <= 4 and not bros and not any(b["laugh"] for b in brody if b not in brody_early),
      "Brody: 2-4 lines up to B10 (the laughs), his lines after B10 read flat (no laugh); at most one 'bro' a line",
      ", ".join(f"{b['id']} {len(words_of(brody_words(b)))} w" for b in brody))
ell = sum(b["narration"].count("...") for b in beats)
check(soft, ell == 0, "No '...' pauses", f"{ell}")
line_rows = [(b["first_word_t"], b["narration"], b["id"]) for b in spoken]
same = [f"{a[2]}/{c[2]} '{first_word(a[1])}'" for a, c in zip(line_rows, line_rows[1:])
        if c[0] - a[0] <= 3.0 and first_word(a[1]) == first_word(c[1])]
check(soft, not same, "No two lines within about 3 s start with the same word (the outline's rule; B10's 'That's "
      "not a peephole. That's a face.' repeats inside one line on purpose)", ", ".join(same) or "none")
laughs = [b for b in beats if b["laugh"]]
check(soft, 2 <= len(laughs) <= 4 and laughs[0]["start"] <= 30.0 and pct(laughs[-1]["end"], TOTAL) <= 60,
      "2-4 laughs, the first by 30 s, the last ending before about 60%",
      ", ".join(f"{b['id']} {tc(b['start'])}" for b in laughs) + f"; the last ends at {pct(laughs[-1]['end'], TOTAL):.1f}%")
peak = [b for b in beats if b["peak_at"] is not None]
peak_t = peak[0]["start"] + peak[0]["peak_at"] if peak else 0.0
check(soft, bool(peak) and 80 <= pct(peak_t, TOTAL) <= 90, "Scare peak (the loudest hit) at 80-90%",
      f"{peak[0]['id']} brass CLACK at {peak_t:.2f} s = {pct(peak_t, TOTAL):.1f}%" if peak else "none")
fr = next(b for b in beats if b["freeze"])
check(soft, 92 <= pct(fr["start"], TOTAL) <= 95, "Freeze at 92-95%", f"{fr['start']:.2f} s = "
      f"{pct(fr['start'], TOTAL):.1f}%")
check(soft, 10 <= cta["words"] <= 13 and 4.0 <= cta["dur"] <= 5.0, "CTA 10-13 words over a 4.0-5.0 s freeze beat",
      f"{cta['words']} words, {cta['dur']:.2f} s")
strip = BY_ID["B09"]["dur"] + BY_ID["B10"]["dur"]
check(soft, strip >= 4.0, "Rule strip on screen >= 4 s (B09-B10, pause-bait)", f"{strip:.2f} s")
scares = [b for b in beats if b["hold"] > 0]
check(soft, len(scares) >= 4, "A hold or a silence after each scare",
      ", ".join(f"{b['id']} {b['hold']:.2f} s" for b in scares))
if MEASURED:
    doors_end = BY_ID["B16"]["audio"]["clips"][-1]["end"]
    check(soft, 78 <= pct(doors_end, TOTAL) <= 86, "Reveal word 'doors' at about 80-85%",
          f"'doors' ends at {doors_end:.2f} s = {pct(doors_end, TOTAL):.1f}%")

# ---- information (no pass/fail)
segs = 0
for b in beats:
    if b["freeze"]:
        continue
    segs += (0 if b["continues"] else 1) + len(b["cuts"])
pre_freeze = fr["start"]
check(info, True, "Timeline segments before the freeze (every beat start that is a cut, plus every listed cut)",
      f"{segs}, one every {pre_freeze / segs:.2f} s on average")
check(info, True, "Pace per spoken beat (words / beat length; with the holds out)",
      ", ".join(f"{b['id']} {b['wps']:.2f}" + (f" ({b['wps_talk']:.2f})" if b["held"] > 0.005 else "") for b in spoken))
shares = {v: 100.0 * n / words_total for v, n in by_voice.items()}
check(info, True, "Words per voice", f"{words_total} in all: " + ", ".join(
    f"{v['voice']} {by_voice.get(v['voice'], 0)} ({shares.get(v['voice'], 0):.0f}%)" for v in D.VOICE_CAST))
held_total = sum(b["held"] for b in spoken)
check(info, True, f"Held silence in the spoken beats (leads over 0.3 s, tails over 0.5 s, gaps over {D.GAP} s)",
      f"{held_total:.2f} s, plus {sum(b['dur'] for b in beats if not b['voice']):.2f} s of wordless action")
check(info, True, "Laughs", f"{len(laughs)}: " + ", ".join(f"{b['id']} {tc(b['start'])} ({pct(b['start'], TOTAL):.0f}%)"
                                                          for b in laughs)
      + f"; the last ends at {tc(laughs[-1]['end'])} ({pct(laughs[-1]['end'], TOTAL):.1f}%)")
stamp = stamps[0]
stamp_t = stamp["sentence_starts"][0] + stamp["clips"][0] - 0.35
if MEASURED:
    wt = json.loads((EP / "audio" / "word_times.json").read_text())
    WORDS = {(ln["beat"], ln["sentence"]): ln["words"] for ln in wt["lines"]}
    stamp_t = next(w["start"] for w in WORDS[(stamp["id"], 1)] if w["w"].lower().startswith("back"))
check(info, True, "The 'RULE 3: BROKEN' stamp on 'back'", f"{tc(stamp_t)} ({pct(stamp_t, TOTAL):.1f}%)")
check(info, True, "The first whole reveal (the cut to S08 in B07)",
      f"{tc(BY_ID['B07']['start'] + 0.40)} ({pct(BY_ID['B07']['start'] + 0.40, TOTAL):.1f}%)")
check(info, True, "Timing basis", timing_note)

# ---- step 2: moves against the outline's targets, lines < 0.1 s before a cut, the recognizer
moved = [b for b in beats if abs(b["start"] - b["target_start"]) > 0.3 or abs(b["dur"] - b["target_dur"]) > 0.3]
tight = TJ["lines_under_0_1s_before_cut"] if MEASURED else []
check(info, True, "Beats whose start or length moved more than 0.3 s against the outline's targets",
      ", ".join(f"{b['id']} start {b['start'] - b['target_start']:+.2f}, length {b['dur'] - b['target_dur']:+.2f}"
                for b in moved) or "none")
if MEASURED:
    check(info, True, "Voice lines ending less than 0.1 s before the next cut (beat boundaries + in-beat cuts)",
          "; ".join(f"{x['clip']} '{x['text']}' " + (f"runs through {x['cut_what']} by {-x['before_cut']:.3f} s"
                                                     if x["runs_through"] else
                                                     f"ends {x['before_cut']:.3f} s before {x['cut_what']}")
                    for x in tight) or "none")
    L = TJ["loudness"]
    check(info, True, "Clip loudness (D3)", f"{L['clip_lufs_min']:.3f} .. {L['clip_lufs_max']:.3f} LUFS (spread "
          f"{L['clip_lufs_max'] - L['clip_lufs_min']:.3f} dB); true peak max {L['clip_true_peak_max']:.2f} dBTP, "
          f"{L['clip_true_peak_max_as_panned']:.2f} as panned; voice track {L['voice_track']}")


# ---------------------------------------------------------------- outputs
def esc(x):
    return str(x).replace("|", "\\|").replace("\n", " ")


def voice_tag(b):
    if not b["voice"]:
        return "NO VOICE (wordless action)."
    if b["mixed"]:  # story v3: each speaker of the beat, with the sentences it speaks
        parts = []
        for spk in dict.fromkeys(b["speakers"]):
            v = CAST[spk]
            ks = [str(i) for i, x in enumerate(b["speakers"], 1) if x == spk]
            tag = f"{spk} ({v['kokoro']} x{v['speed']:.2f}"
            if v.get("same_as"):
                tag += f", the {v['same_as']}'s exact render"
            if b["sources"].get(spk):
                tag += f", placed {b['sources'][spk]}, pan {V.PAN_SPEAKER[spk]:+.1f}"
            parts.append(tag + f"; sentence{'s' if len(ks) > 1 else ''} {', '.join(ks)})")
        return "VOICES: " + "; ".join(parts) + "."
    v = CAST[b["voice"]]
    tag = f"VOICE: {b['voice']} ({v['kokoro']} x{v['speed']:.2f}"
    if v.get("same_as"):
        tag += f", the {v['same_as']}'s exact render"
    if b["source"]:
        tag += f", placed {b['source']}, pan {V.PAN_SPEAKER[b['voice']]:+.1f}"
    return tag + ")."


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
    "status": ("story v3 approved (\"Approved\"; B01-B12 as v2); times measured from the rendered voice lines"
               if MEASURED else "story v3 approved (\"Approved\"; B01-B12 as v2); times pre-measured"),
    "runtime_note": D.RUNTIME_NOTE,
    "gap_between_sentences": D.GAP,
    "runtime": TOTAL,
    "voices": {v["voice"]: {"kokoro": v["kokoro"], "speed": v["speed"], "fx": v["fx"], "same_as": v["same_as"],
                            "pan": V.PAN_SPEAKER[v["voice"]]} for v in D.VOICE_CAST},
    "beats": [{
        "id": b["id"], "start": b["start"], "end": b["end"], "narration": b["narration"], "shots": b["shots"],
        "segments": b["segments"], "continues": b["continues"],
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
    "references": [],
}

# ---- BEAT_SHEET.md
bs = [
    f"# Part {D.EPISODE} beat sheet: \"{D.TITLE}\" (story v{D.STORY_VERSION}, approved"
    + ("; times measured from the voices)" if MEASURED else "; times pre-measured)"),
    "",
    f"Generated from `ep03/src/data.py` by `ep03/src/build.py`; never edit by hand. Rule {D.RULE_NO}: "
    f"\"{D.RULE_TEXT}\" Story clock: {D.CLOCK}",
    "",
    ("Times are measured from the rendered, cleaned voice lines (audio/timing.json). V.O. = heard, not on screen. One "
     "voice, one speed and one level per character; no whispers." if MEASURED else
     f"Times are pre-measured (each sentence its own clip, {D.GAP} s between sentences, plus the scripted lead, tail "
     f"and holds). Step 2 renders the real lines and re-measures."),
    "",
    "| Beat # | Start-End | Speaker | Exact line | Emotion + its visible body cue | On-screen action | Location | "
    "Camera shot | SFX (or \"none\") | Music mood | Captions plan | Audio duration |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
]
for b in beats:
    line = f"\"{b['narration']}\"" if b["narration"] else "(no words: wordless action)"
    spk = SPEAKER_LABEL[b["voice"]] + (f", {b['source']}" if b["source"] else "")
    if b["mixed"]:  # story v3: each speaker with the sentences it speaks
        spk = "; ".join(SPEAKER_LABEL[x] + " s" + ", s".join(str(i) for i, y in enumerate(b["speakers"], 1) if y == x)
                        + (f", {b['sources'][x]}" if b["sources"].get(x) else "") for x in dict.fromkeys(b["speakers"]))
    if b["voice"]:
        v = CAST[b["voice"]]
        clips = b["audio"]["clip_lens"] if b["audio"] else b["clips"]
        who = [f" ({x})" if b["mixed"] else "" for x in b["speakers"]]
        vtxt = ("; ".join(f"{x} {CAST[x]['kokoro']} x{CAST[x]['speed']:.2f}"
                          + (f", pan {V.PAN_SPEAKER[x]:+.1f}" if V.PAN_SPEAKER[x] else "")
                          for x in dict.fromkeys(b["speakers"])) if b["mixed"] else
                f"{v['kokoro']} x{v['speed']:.2f}"
                + (f", pan {V.PAN_SPEAKER[b['voice']]:+.1f}" if V.PAN_SPEAKER[b['voice']] else ""))
        aud = (f"{b['dur']:.2f} s beat{', measured' if b['audio'] else ''} = lead {b['lead']:.2f} + clips "
               + " + ".join(f"{c:.2f}{w}" for c, w in zip(clips, who))
               + (f" (+{gaps_txt(b)} s between)" if len(clips) > 1 else "")
               + f" + tail {b['tail']:.2f}; {vtxt}"
               + f"; {b['words']} w, {b['wps']:.2f} w/s"
               + (f"; hold {b['hold']:.2f} s ({b['hold_in']})" if b["hold"] else "")
               + f"; outline {b['target_dur']:.2f} s at {tc(b['target_start'])}")
    else:
        aud = (f"{b['dur']:.2f} s, wordless; cuts at " + ", ".join(f"{a:.2f}" for a, _, _ in b["cuts"]) + " s"
               + (f"; hold {b['hold']:.2f} s ({b['hold_in']})" if b["hold"] else "")
               + f"; outline {b['target_dur']:.2f} s at {tc(b['target_start'])}")
    bs.append("| " + " | ".join(esc(x) for x in [
        f"{b['id'][1:].lstrip('0')} ({b['part']})" + (" **LAUGH**" if b["laugh"] else ""),
        f"{tc(b['start'])}-{tc(b['end'])}", spk, line, b["emotion"],
        b["action"] + ("" if b["onscreen"] in ("", "(none)") else f" OVERLAYS: {b['onscreen']}"), b["location"],
        f"{b['camera']} [{seg_txt(b)}]", b["sfx"] or "none", b["music"], b["captions"], aud]) + " |")
bs.append("")
BEAT_SHEET = "\n".join(bs)


# ---- SCRIPT.md
def fmt_rows(rows):
    return "\n".join(f"| {'PASS' if ok else '**CHECK**'} | {esc(n)} | {esc(d)} |" for ok, n, d in rows)


readthrough = []
for b in beats:
    head = f"**{b['id']}** `{tc(b['start'])}` "
    body = f"{head}_{esc(b['action'])}_"
    if b["voice"] and not b["mixed"]:
        who = READ_WHO[b["voice"]] + (f", {b['source']}" if b["source"] else "")
        body += f"  \n**{who}:** {b['narration']}"
    elif b["voice"]:  # story v3: one line per run of the same speaker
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
    f"{V.PAN_SPEAKER[v['voice']]:+.1f} | {esc(v['plan'])} | {esc(v['mix'])} |" for v in D.VOICE_CAST)
voice_lines = []
for v in D.VOICE_CAST:
    bl = [b for b in spoken if v["voice"] in b["speakers"]]
    voice_lines.append(f"**{v['voice']}** ({by_voice.get(v['voice'], 0)} words, {len(bl)} "
                       f"line{'s' if len(bl) != 1 else ''})\n")
    voice_lines += [f"- {b['id']} @ {tc(b['start'])} ({b['dur']:.2f} s): "
                    + (" ".join(s_ for s_, sp in zip(b["sentences"], b["speakers"]) if sp == v["voice"])
                       if b["mixed"] else b["narration"]) for b in bl]
    voice_lines.append("")
plants = "\n".join(f"| {esc(a)} | {esc(b)} | {esc(c)} |" for a, b, c in D.PLANTS)
cta_rows = "\n".join(f"| {g} | {line} | {card} |" for g, line, card in D.CTA_ALTERNATES)
notes_rows = "\n".join(f"| {esc(n)} | {esc(r)} |" for n, r in D.NOTES_RESPONSE)
appr_rows = "\n".join(f"| {esc(n)} | {esc(r)} |" for n, r in D.APPROVAL)
later_block = (["Line changes the creator approved since (each replaces one approved sentence word for word):", "",
                "| Point | Was | Now | What it means |", "|---|---|---|---|",
                "\n".join(f"| {esc(c['point'])} | {c['beat']} s{c['sentence']} {c['speaker']}: \"{esc(c['was'])}\" | "
                          f"\"{esc(c['now'])}\" | {esc(c['means'])} |" for c in changes), ""] if changes else [])
PREV = getattr(D, "APPROVAL_PREVIOUS", None)
prev_block = ([f"Still in force from the approval of story v{D.STORY_VERSION - 1}: \"{PREV[0]}\".", "",
               "| Point | What it means |", "|---|---|", "\n".join(f"| {esc(n)} | {esc(r)} |" for n, r in PREV[1]), ""]
              if PREV else [])
vq_rows = "\n".join(f"| {esc(q)} | {esc(a)} |" for q, a in D.VIEWER_QUESTIONS)
shot_rows = "\n".join(f"| {s} | {', '.join(x['beats'])} | {esc(d)} |" for (s, d), x in zip(D.SHOT_PLAN, out["shots"]))
mon_rows = "\n".join(f"| {a} | {s} | {esc(f)} | {li} | {esc(v)} | {m or 'no: frozen or still'} |"
                     for a, s, f, li, v, m in D.MONSTER_SHOTS)
nar_bar = ", ".join(f"{v['voice'].lower()} {by_voice.get(v['voice'], 0)}" for v in D.VOICE_CAST)

step2 = []
if MEASURED:
    rows = []
    for b in beats:
        mv_s, mv_d = b["start"] - b["target_start"], b["dur"] - b["target_dur"]
        flag = " **moved**" if abs(mv_s) > 0.3 or abs(mv_d) > 0.3 else ""
        rows.append(f"| {b['id']} | {SPEAKER_LABEL[b['voice']]} | {b['target_dur']:.2f} | {b['dur']:.2f} | "
                    f"{tc(b['target_start'])} | {tc(b['start'])} | {mv_s:+.2f} | {mv_d:+.2f}{flag} |")
    rec_rows = "\n".join(f"| {m['file']} | {esc(m['text'])} | {esc(m['heard'])} | {'yes' if m['heard_ok'] else 'NO'} | "
                         f"{m['lufs']:.3f} | {m['true_peak_panned_dbtp']:.2f} | {m['pan']:+.1f} |" for m in MANIFEST)
    tight_rows = "\n".join(
        f"| {x['clip']} | {esc(x['text'])} | {x['ends']:.3f} | {x['cut']:.3f} | {esc(x['cut_what'])} | "
        + (f"runs through it by {-x['before_cut']:.3f} s" if x["runs_through"] else f"{x['before_cut']:.3f} s before")
        + " |" for x in tight) or "| (none) | | | | | |"
    fixes = "\n".join(f"- `{k}`: {esc(v)}" for k, v in V.TTS_FIX.items()) or "- none: every clip was heard in full as rendered"
    unres = "\n".join(f"- `{k}`: {esc(v[0])} (tried: {', '.join(v[1])})" for k, v in V.UNRESOLVED.items()) or "- none"
    step2 = [
        "## 12. Step 2: the voices as measured", "",
        f"Every sentence rendered once at its speaker's one speed (`tools/animatic/voice_lines.py`, fixed-sentence mode, "
        f"config `ep03/src/voices.py`), cleaned with VIDEO_RULES D3's chain exactly as Part 2 (24 -> 48 kHz once, 75 Hz "
        f"high-pass, syllable compression, -16.2 LUFS on the stereo bus within {spread:.3f} dB, -5 dBTP true-peak "
        f"limit, 15/40 ms trims, 10/30 ms fades) and checked by the offline recognizer. Files: `ep03/audio/lines/` "
        f"(one WAV per sentence + manifest.json), `audio/voice-track.wav` (48 kHz 24-bit; Brody and Milo out loud "
        f"placed where they stand), `voice-track-preview.mp3`, `voice-timeline.png`, `timing.json`, "
        f"`word_times.json`.", "",
        "**Against the reference lengths** (OUTLINE_TARGETS: B01-B12, B16 and B19 the v2 outline's, as approved "
        "before its two line changes; B13-B15, B17 and B18 the story v3 plan; a move over 0.3 s is marked):", "",
        "| Beat | Speaker | Outline dur | Measured dur | Outline start | Start | Start moved | Length moved |",
        "|---|---|---|---|---|---|---|---|", *rows, "",
        f"Runtime {TOTAL:.2f} s (outline {sum(D.OUTLINE_TARGETS.values()):.2f} s; limit {MAX_RUNTIME:.1f} s).", "",
        "**Voice lines that end less than 0.1 s before the next cut** (every beat boundary plus the cuts inside beats "
        "named in the beat table; a cut on a word lands on that word's start):", "",
        "| Clip | Line | Ends (s) | Cut (s) | Cut | Gap |", "|---|---|---|---|---|---|", tight_rows, "",
        "**The recognizer on every clip** (what it heard; the loudness on the stereo bus; the true peak as panned):", "",
        "| Clip | Line | Heard | Every word | LUFS | dBTP | Pan |", "|---|---|---|---|---|---|---|", rec_rows, "",
        "**TTS-text fixes** (`voices.py` TTS_FIX; never a speed):", "", fixes, "",
        "**Still missed after 3 or more tries:**", "", unres, "",
        f"**Each spoken beat as it plays** (its clips in place, {D.GAP} s apart or the beat's own gaps; a miss here is "
        "reported, not fixed):", "",
        "| Beat | Heard | Every word |", "|---|---|---|",
        "\n".join(f"| {k} | {esc(x['heard_beat'])} | {'yes' if x['heard_beat_ok'] else 'NO'} |"
                  for k, x in TIMING.items() if x.get('heard_beat') is not None), "",
        "---", ""]

S = []
S += [f"# Don't Open The Door, Part {D.EPISODE}: \"{D.TITLE}\" (Script)", "",
      STATUS_LINE, "",
      ("Every time below is measured from the rendered voice lines. The story outline with the reasoning behind it is "
       "`ep03/OUTLINE.md`." if MEASURED else "The times below are pre-measured."), "",
      "| | |", "|---|---|",
      f"| **Series** | {D.SERIES} |",
      f"| **Episode** | Part {D.EPISODE}, \"{D.TITLE}\" (story v{D.STORY_VERSION}, approved: \"{D.APPROVAL_REPLY}\") |",
      f"| **Rule** | {D.RULE_NO}: \"{D.RULE_TEXT}\" (broken on screen in B10-B11; the stamp lands on 'back' in "
      f"{stamp['id']}, {tc(stamp_t)}, {pct(stamp_t, TOTAL):.0f}%; tally 2 -> 3) |",
      f"| **Story clock** | {D.CLOCK} |",
      f"| **Runtime** | {TOTAL:.2f} s (limit {MAX_RUNTIME:.1f} s: {D.RUNTIME_NOTE}), one cut for YouTube Shorts and "
      "TikTok |",
      f"| **Spoken words** | {words_total} ({nar_bar}). The monster never speaks |",
      f"| **Narrator pace** | {narr_avg_talk:.2f} words/s across his beats with the held silences out "
      f"({narr_avg_talk_nocta:.2f} without the CTA; {narr_avg_beat:.2f} with them in); fastest beat over its own "
      f"length {max(narr, key=lambda b: b['wps'])['wps']:.2f} ({max(narr, key=lambda b: b['wps'])['id']}) |",
      "| **Voices** | " + "; ".join(f"{v['voice']} {v['kokoro']} x{v['speed']:.2f}" for v in D.VOICE_CAST)
      + f" (the narrator's exact render). Brody's chain exactly {D.BRODY_CHAIN}. One speed and one level each, "
        "every line; no whispers, no pitch shifts |",
      f"| **Beats / setups / segments** | {len(beats)} beats ({len(spoken)} spoken, {len(beats) - len(spoken)} "
      f"wordless action), {n_shots} camera setups, {segs} timeline segments before the freeze (one every "
      f"{pre_freeze / segs:.2f} s) |",
      f"| **The monster** | First whole reveal at {tc(BY_ID['B07']['start'] + 0.40)} "
      f"({pct(BY_ID['B07']['start'] + 0.40, TOTAL):.0f}%); whole again in the beam at the peak "
      f"({tc(peak_t)}) and the freeze. Never seen moving in light; in the dark only a slow finger creep or curl |",
      f"| **Cliffhanger** | \"Don't turn around\" (the bible's rotation for Ep 3); the freeze at {tc(fr['start'])} "
      f"({pct(fr['start'], TOTAL):.1f}%), held {fr['dur']:.2f} s |",
      f"| **Like goal** | {D.LIKE_GOAL:,} likes, end card **{D.CTA_ALTERNATES[0][2]}** (set the real number from "
      f"Part 2's first 48 hours) |",
      "| **Source of truth** | `ep03/src/data.py` (+ `voices.py` for the renders), built by `ep03/src/build.py` into "
      "this file, BEAT_SHEET.md, beats.json and narration.txt |", "",
      "**The episode in one breath:** " + D.SUMMARY, "", "---", "",
      "## What the approval settles", "",
      f"The creator's reply to story v{D.STORY_VERSION}: \"{D.APPROVAL_REPLY}\".", "",
      "| Point | What it means |", "|---|---|", appr_rows, ""] + later_block + prev_block + ["---", "",
      "## Your notes, and what Part 3 does", "",
      "| Your note | What Part 3 does |", "|---|---|", notes_rows, "", "---", "",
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
      "pitch shifts and no per-line speed changes. Milo's lines in the scene (B18) are the narrator's exact render; "
      "only where he stands and the (OUT LOUD) tag set them apart. In a beat with mixed speakers (story v3: B13, B14, "
      "B15, B18) each sentence is its own clip in its own speaker's voice.", "",
      "| Voice | Who | Kokoro voice | Speed | Effects | Pan | Plan | Mix |",
      "|---|---|---|---|---|---|---|---|", voice_rows, "",
      "**Lines per voice:**", ""] + voice_lines + [
      "---", "",
      "## 5. Overlays", "",
      D.RULES_OVERLAY_INTRO, "",
      "```text", *D.RULES_OVERLAY, "```", ""] + [f"- {o}" for o in D.OVERLAYS] + [
      "", "---", "",
      "## 6. Monster shots (keep the rule)", "",
      "Every shot where any part of it is visible. It moves only in the dark (the faint render fill, no in-world "
      "light), and only as a slow creep or curl of the fingers; it is frozen in every lit shot and may only blink.", "",
      "| Beat | Setup | Framing | Light | What's visible | Moves on screen? |", "|---|---|---|---|---|---|", mon_rows,
      ""] + [f"- {n}" for n in D.MONSTER_NOTES] + [
      "", "---", "",
      "## 7. Plants, payoffs, laughs and comment bait", "",
      "| Plant | Where | What |", "|---|---|---|", plants, "", D.LAUGHS_NOTE, "",
      "**What the comments will argue about:**", ""] + [f"- {c}" for c in D.COMMENT_BAIT] + [
      "", "---", "",
      "## 8. Where this departs from the house rules (approved with the story)", ""] + [
      f"{i}. {d}" for i, d in enumerate(D.DEVIATIONS, 1)] + [
      "", "---", "",
      "## 9. Bible changes (approved; applied to SERIES_BIBLE.md: story v2's in commit 1aa82a0, story v3's with the "
      "v3 voices)", ""] + [
      f"{i}. {d}" for i, d in enumerate(D.BIBLE_ADDITIONS, 1)] + [
      "", "---", "",
      "## 10. Alternate CTA lines (same beat, same timing)", "",
      "| Goal | Spoken CTA | End card |", "|---|---|---|", cta_rows, "", "---", "",
      "## 11. Shot plan (camera setups; locked at step 3)", "",
      "| Setup | Beats | What it is |", "|---|---|---|", shot_rows, "", "---", ""] + step2 + [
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

NARR = "\n".join(b["narration"] for b in spoken) + "\n"

# ---------------------------------------------------------------- report + write
print(f"Part {D.EPISODE} '{D.TITLE}' v{D.STORY_VERSION}: {TOTAL:.2f} s, {words_total} words, {len(beats)} beats, "
      f"{n_shots} setups, {segs} segments before the freeze; narrator {narr_avg_talk:.2f} w/s holds out "
      f"({narr_avg_beat:.2f} with them)")
for title, rows in [("HARD", hard), ("TARGETS", soft), ("INFO", info)]:
    print(f"-- {title}")
    for ok, n, d in rows:
        print(f"  {'ok ' if ok else 'XX '} {n}: {d}")
if "--check" not in sys.argv:
    files = {EP / "beats.json": json.dumps(out, indent=2, ensure_ascii=False) + "\n", EP / "BEAT_SHEET.md": BEAT_SHEET,
             EP / "SCRIPT.md": SCRIPT, EP / "narration.txt": NARR}
    for p, txt in files.items():
        p.write_text(txt)
        print("wrote", p.relative_to(REPO))
sys.exit(0 if all(ok for ok, _, _ in hard) else 1)
