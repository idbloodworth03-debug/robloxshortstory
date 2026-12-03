#!/usr/bin/env python3
"""Build Part 2 ("Your Own Voice") step-1 deliverables from data.py, and run the house-rule checks.

Writes (never hand-edit them):
    series/dont-open-the-door/ep02/beats.json      (same schema as ep01/beats.json, plus extra fields)
    series/dont-open-the-door/ep02/BEAT_SHEET.md
    series/dont-open-the-door/ep02/SCRIPT.md
    series/dont-open-the-door/ep02/narration.txt

Usage: python3 series/dont-open-the-door/ep02/src/build.py [--check]   (--check: report only, write nothing)
Exit code 1 if any hard build check (production/VIDEO_RULES.md, Part S) fails.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import data as D  # noqa: E402

try:
    import voices as V  # noqa: E402
    D_VOICE_NAME = {k: v[0] for k, v in V.VOICES.items()}
except ImportError:
    D_VOICE_NAME = {}

EP = HERE.parent

NUM_WORDS = {250: "two hundred fifty", 500: "five hundred", 1000: "one thousand", 2500: "twenty-five hundred"}
NEXT_PART = {2: "two", 3: "three", 4: "four", 5: "five"}
SPEAKER_LABEL = {
    "NARRATOR": "NARRATOR (Milo, V.O.)", "BRODY": "BRODY",
    "DOOR-MILO": "DOOR-MILO (the Late Guest in Milo's voice, behind the closet's back wall)",
    "INSIDE-MILO": "INSIDE-MILO (the Late Guest in Milo's voice, in the closet right behind him)",
    "PHONE-MOM": "PHONE-MOM (Mom, real, on speaker)", None: "(no voice)",
}


def words_of(text):
    return [w for w in text.split() if re.search(r"[A-Za-z0-9]", w)]


def sentences_of(text):
    return [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]


def tc(t):
    m, s = divmod(round(t, 2), 60)
    return f"{int(m)}:{s:05.2f}"


def pct(t, total):
    return 100.0 * t / total


# ---------------------------------------------------------------- timeline
# Step 2 (audio first) writes audio/timing.json from the rendered lines (tools/animatic/voice_lines.py): the beats
# then take their measured lengths; data.py's dur stays as the approved target.
TIMING_F = EP / "audio" / "timing.json"
TIMING = json.loads(TIMING_F.read_text())["beats"] if TIMING_F.exists() else None
if TIMING is not None and len(TIMING) != len(D.BEATS):
    print(f"!! audio/timing.json has {len(TIMING)} beats, data.py {len(D.BEATS)}: ignoring it (re-run voice_lines.py)")
    TIMING = None
MEASURED = TIMING is not None
beats = []
t = 0.0
tt = 0.0
for i, b in enumerate(D.BEATS, 1):
    b = dict(b)
    b["id"] = f"B{i:02d}"
    b["target_dur"] = b["dur"]
    b["target_start"] = round(tt, 2)
    tt += b["dur"]
    b["audio"] = TIMING[b["id"]] if MEASURED else None
    if MEASURED:
        b["dur"] = TIMING[b["id"]]["dur"]
    b["start"] = round(t, 2)
    t += b["dur"]
    b["end"] = round(t, 2)
    b["words"] = len(words_of(b["narration"]))
    b["wps"] = b["words"] / b["dur"] if b["words"] else 0.0
    b.setdefault("whisper", False)
    b.setdefault("freeze", False)
    b.setdefault("sync", None)
    b.setdefault("extra_cuts", 0)
    beats.append(b)
TOTAL = round(t, 2)
BY_ID = {b["id"]: b for b in beats}
spoken = [b for b in beats if b["voice"]]
cta = beats[-1]

# ---------------------------------------------------------------- checks
hard, soft = [], []


def check(lst, ok, name, detail):
    lst.append((ok, name, detail))


words_total = sum(b["words"] for b in beats)
by_voice = {}
for b in spoken:
    by_voice[b["voice"]] = by_voice.get(b["voice"], 0) + b["words"]
freeze_len = sum(b["dur"] for b in beats if b["freeze"])
hook = beats[0]
goal_words = NUM_WORDS.get(D.LIKE_GOAL, str(D.LIKE_GOAL))
next_part = NEXT_PART[D.EPISODE + 1]

# Part S: the build fails if any of these is true
check(hard, 50.0 <= TOTAL <= 60.0, "Runtime 50.0-60.0 s", f"{TOTAL:.2f} s")
check(hard, 150 <= words_total <= 180, "150-180 spoken words", f"{words_total}")
bad = [f"{b['id']} {b['wps']:.2f}" for b in spoken if b is not cta and not (2.8 <= b["wps"] <= 3.7)]
check(hard, not bad, "Every spoken beat but the CTA at 2.8-3.7 w/s", ", ".join(bad) or "all in range")
digits = [b["id"] for b in beats if re.search(r"\d", b["narration"])]
check(hard, not digits, "No digits in the narration", ", ".join(digits) or "none")
check(hard, hook["dur"] <= 1.5 and hook["words"] <= 8, "Hook <= 1.5 s and <= 8 words",
      f"{hook['dur']:.2f} s, {hook['words']} words")
check(hard, goal_words in cta["narration"].lower() and f"part {next_part}" in cta["narration"].lower(),
      "Last beat names the like goal and the next part", cta["narration"])
check(hard, freeze_len >= 4.5, "Freeze >= 4.5 s", f"{freeze_len:.2f} s")
n_shots = len(D.SHOT_PLAN)
check(hard, 12 <= n_shots <= 20, "12-20 main shots, <= 2 inserts (0.4-1.0 s clips)",
      f"{n_shots} main shots, 0 short inserts (tentative)")

# Part A: soft targets (reported, do not fail the build)
check(soft, 56.0 <= TOTAL <= 59.0, "A1 target runtime 56-59 s", f"{TOTAL:.2f} s")
long_ = [f"{b['id']} {b['dur']:.2f} s/{b['words']} w" for b in spoken
         if b is not cta and not (1.1 <= b["dur"] <= 2.7 and b["words"] <= 9)]
check(soft, not long_, "A1 spoken beats 1.1-2.7 s and <= 9 words (CTA excepted)", ", ".join(long_) or "all in range")
long_s = [f"{b['id']}: {s}" for b in spoken if b is not cta for s in sentences_of(b["narration"]) if len(words_of(s)) > 9]
check(soft, not long_s, "A1 sentences <= 9 words", ", ".join(long_s) or "all in range")
check(soft, 4.0 <= cta["dur"] <= 4.5 and 10 <= cta["words"] <= 13, "A1 CTA 4.0-4.5 s with 10-13 words",
      f"{cta['dur']:.2f} s, {cta['words']} words")
n_sound = len([b for b in beats if not b["voice"]])
check(soft, 27 <= len(beats) <= 33, "A1 about 30 beats (about 26 spoken, 4 sound-only)",
      f"{len(beats)} beats: {len(spoken)} spoken, {n_sound} sound-only")
sound_total = sum(b["dur"] for b in beats if not b["voice"])
check(soft, sound_total <= 5.7, "Sound-only time (TEST 2.0 + TURN 1.2 + CLIFF 1.5-2.0 + FREEZE 0.5)",
      f"{sound_total:.2f} s")

# cuts: a new segment whenever the shot changes or the camera note says punch-in
cuts = 0
prev = None
for b in beats:
    if b["freeze"]:
        continue
    key = (b["shots"][0], "punch-in" in b["camera"])
    if key != prev:
        cuts += 1
    cuts += b["extra_cuts"]
    prev = key
check(soft, 22 <= cuts <= 26, "A1 about 22-26 cuts", f"{cuts}")

shares = {v: 100.0 * n / words_total for v, n in by_voice.items()}
check(soft, True, "A1 word shares (narrator ~75% minus the adult's <= 8%, friend ~13%, threat ~10%)",
      ", ".join(f"{v} {n} ({shares[v]:.1f}%)" for v, n in by_voice.items()))
adult_share = shares.get("PHONE-MOM", 0.0)
check(soft, adult_share <= 8.0, "A1 a speaking adult takes at most 8% of the words", f"PHONE-MOM {adult_share:.1f}%")

ell = sum(b["narration"].count("...") for b in beats)
check(soft, ell <= 3, "A4 at most 3 '...' pauses", f"{ell}")
same = []
for a, b in zip(spoken, spoken[1:]):
    if b["start"] - a["start"] <= 3.0 and words_of(a["narration"])[0].lower() == words_of(b["narration"])[0].lower():
        same.append(f"{a['id']}/{b['id']}")
check(soft, not same, "A4 no two lines within ~3 s start with the same word", ", ".join(same) or "none")
wh = [b for b in beats if b["whisper"] and b["voice"] == "NARRATOR"]
check(soft, 4 <= len(wh) <= 5 and all(b["start"] >= TOTAL / 2 for b in wh), "A4 4-5 whispered narrator lines, second half",
      ", ".join(b["id"] for b in wh))
brody = [b for b in spoken if b["voice"] == "BRODY"]
check(soft, 3 <= len(brody) <= 4 and all(5 <= b["words"] <= 6 for b in brody)
      and all(b["narration"].lower().count("bro") - b["narration"].lower().count("brody") <= 1 for b in brody),
      "A5 friend: 3-4 lines of 5-6 words, at most one 'bro' each", ", ".join(f"{b['id']} {b['words']} w" for b in brody))
threat = [b for b in spoken if b["voice"] in ("DOOR-MILO", "INSIDE-MILO")]
check(soft, all(5 <= b["words"] <= 7 and 2.8 <= b["wps"] <= 3.05 for b in threat),
      "A6 threat lines 5-7 words at about 2.9-3.0 w/s (the slowest voice)",
      ", ".join(f"{b['id']} {b['words']} w {b['wps']:.2f}" for b in threat))

# A2 beat map checkpoints
first = {}
for b in beats:
    first.setdefault(b["part"], b)
reveal = next(b for b in beats if b["part"] == "CLIFFHANGER" and b["voice"] == "NARRATOR")
peak_beat = next(b for b in beats if b["part"] == "CLIFFHANGER" and not b["voice"])
peak_t = peak_beat["start"] + 2.65
last_laugh = [b for b in beats if b["part"] == "TURN" and b["voice"] == "BRODY"][-1]
freeze = next(b for b in beats if b["freeze"])
stamp = next(b for b in beats if "BROKEN" in b["onscreen"] and "stamp" in b["onscreen"].lower())
checkpoints = [
    ("HOOK ends (0-2.5%)", hook["end"], 0, 2.6),
    ("HOOK 2 ends (to about 5.5%)", first["HOOK 2"]["end"], 4.5, 6.5),
    ("SETUP + RULE ends (to about 17%)", first["FRIEND + PLAN"]["start"], 15, 19),
    ("FRIEND + PLAN ends (17-25%)", first["TEST"]["start"], 23, 27),
    ("TEST starts (25-34%)", first["TEST"]["start"], 24, 34),
    ("RULE BROKEN stamp (verdict beat)", stamp["start"], 30, 38),
    ("ESCALATION (34-62%)", first["ESCALATION"]["start"], 32, 38),
    ("TURN starts (62-72%)", first["TURN"]["start"], 60, 66),
    ("Last laugh ends (69-72%)", last_laugh["end"], 68, 73),
    ("CLIFFHANGER starts (about 72%)", first["CLIFFHANGER"]["start"], 70, 74),
    ("Reveal word, all sound cut dead (about 83%)", reveal["end"], 79, 85),
    ("Scare peak, the loudest hit (about 85%)", peak_t, 83, 87),
    ("FREEZE (about 92%)", freeze["start"], 90, 94),
]
cp_rows = []
for name, tt, lo, hi in checkpoints:
    p = pct(tt, TOTAL)
    ok = lo <= p <= hi
    cp_rows.append((ok, name, f"{tt:.2f} s = {p:.1f}%"))
check(soft, cta["end"] - cta["start"] >= 4.0, "CTA over the last 4.0-4.5 s", f"{cta['dur']:.2f} s")

# ---------------------------------------------------------------- outputs
def voice_tag(b):
    if not b["voice"]:
        return "NO VOICE."
    tag = f"VOICE: {b['voice']}"
    if b["sync"]:
        tag += f" + {b['sync']} (sync layer)"
    return tag + ("" if b["voice"] != "NARRATOR" else " (Milo)") + "."


out = {
    "series": D.SERIES, "episode": D.EPISODE, "title": D.TITLE, "like_goal": D.LIKE_GOAL, "target_wps": 3.3,
    "status": ("step 2: story approved; times measured from the rendered voice lines" if MEASURED
               else "step 1: story draft, waiting for approval; times are targets until step 2"),
    "beats": [{
        "id": b["id"], "start": b["start"], "end": b["end"], "narration": b["narration"], "shots": b["shots"],
        "sfx": (voice_tag(b) + " " + b["sfx"]).strip(), "music": b["music"],
        "onscreen_text": (b["onscreen"] + " Captions: " + b["captions"]).strip(), "emphasis": b["emphasis"],
        "voice": b["voice"], "sync_voice": b["sync"], "part": b["part"], "whisper": b["whisper"], "freeze": b["freeze"],
        "emotion": b["emotion"], "action": b["action"], "location": b["location"], "camera": b["camera"],
        "captions": b["captions"], "target_dur": b["target_dur"], "target_start": b["target_start"],
        "audio": b["audio"],
    } for b in beats],
    "shots": [{"id": s, "setup": d, "beats": [b["id"] for b in beats if s in b["shots"]]} for s, d in D.SHOT_PLAN],
    "references": [],
}


def esc(x):
    return str(x).replace("|", "\\|").replace("\n", " ")


bs = [
    f"# Part {D.EPISODE} beat sheet: \"{D.TITLE}\" "
    + ("(STEP 2: story approved, times measured from the voices)" if MEASURED else "(STEP 1 DRAFT, waiting for approval)"),
    "",
    f"Generated from `ep02/src/data.py` by `ep02/src/build.py`; never edit by hand. Rule {D.RULE_NO}: "
    f"\"{D.RULE_TEXT}\" Story clock: {D.CLOCK}.",
    "",
    ("Story approved: the lines, their order, the speakers, the actions and the locations are locked. The Start-End times "
     "and Audio durations below come from the rendered, cleaned voice lines (tools/animatic/voice_lines.py, "
     "audio/timing.json); from here on the audio sets every cut. V.O. = heard, not on screen." if MEASURED else
     "After approval, the lines, their order, the speakers, the actions and the locations are locked. The Start-End times "
     "and Audio durations below are TARGETS until step 2 renders and measures every line. V.O. = heard, not on screen."),
    "",
    "| Beat # | Start-End | Speaker | Exact line | Emotion + its visible body cue | On-screen action | Location | "
    "Camera shot | SFX (or \"none\") | Music mood | Captions plan | Audio duration |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
]
for b in beats:
    line = f"\"{b['narration']}\"" if b["narration"] else "none (sound-only)"
    spk = SPEAKER_LABEL[b["voice"]] + (f" + {b['sync']} sync" if b["sync"] else "") + (", whispered" if b["whisper"] else "")
    a_ = b["audio"]
    if a_ and b["voice"]:
        aud = (f"{a_['clip']:.2f} s measured ({D_VOICE_NAME.get(b['voice'], '')} x{a_['speed']:.2f}"
               + (f", whisper {a_['whisper']:.2f}" if a_.get("whisper") else "") + f") in a {b['dur']:.2f} s beat "
               f"({b['wps']:.2f} w/s; target {b['target_dur']:.2f} s"
               + (f", moved {b['start'] - b['target_start']:+.2f} s" if abs(b['start'] - b['target_start']) >= 0.005 else "")
               + ")")
    elif a_:
        aud = f"no voice; {b['dur']:.2f} s (target {b['target_dur']:.2f} s)"
    else:
        aud = (f"target {b['dur']:.2f} s ({b['words']} w, {b['wps']:.2f} w/s); measured at step 2" if b["voice"]
               else "no voice")
    bs.append("| " + " | ".join(esc(x) for x in [
        f"{b['id'][1:].lstrip('0')} ({b['part']})", f"{tc(b['start'])}-{tc(b['end'])}", spk, line, b["emotion"],
        b["action"] + ("" if b["onscreen"] in ("", "(none)") else f" OVERLAYS: {b['onscreen']}"), b["location"], b["camera"], b["sfx"] or "none", b["music"], b["captions"], aud]) + " |")
bs.append("")
BEAT_SHEET = "\n".join(bs)

# ---- SCRIPT.md
def fmt_rows(rows):
    return "\n".join(f"| {'PASS' if ok else '**CHECK**'} | {esc(n)} | {esc(d)} |" for ok, n, d in rows)


readthrough = []
for b in beats:
    head = f"**{b['id']}** `{tc(b['start'])}` "
    if b["voice"]:
        who = {"NARRATOR": "MILO (V.O.)", "BRODY": "BRODY", "DOOR-MILO": "THE BACK WALL, in Milo's voice, muffled",
               "INSIDE-MILO": "THE CLOSET, in Milo's voice, right behind him",
               "PHONE-MOM": "MOM (on the phone)"}[b["voice"]]
        if b["sync"]:
            who += " + THE CLOSET, with her, in sync"
        if b["whisper"]:
            who += ", whispering"
        body = f"{head}_{esc(b['action'])}_  \n**{who}:** {b['narration']}"
    else:
        body = f"{head}_{esc(b['action'])}_  \n**(SOUND ONLY)** {esc(b['sfx'])}"
    if b["onscreen"] not in ("", "(none)"):
        body += f"  \n*Overlays:* {esc(b['onscreen'])}"
    readthrough.append(body)

voice_rows = "\n".join(f"| **{v['voice']}** | {esc(v['who'])} | {esc(v['plan'])} | {esc(v['mix'])} |"
                       for v in D.VOICE_CAST)
voice_lines = []
for v in ["NARRATOR", "BRODY", "DOOR-MILO", "INSIDE-MILO", "PHONE-MOM"]:
    bl = [b for b in spoken if b["voice"] == v]
    voice_lines.append(f"**{v}** ({sum(b['words'] for b in bl)} words)\n")
    voice_lines += [f"- {b['id']} @ {tc(b['start'])} ({b['dur']:.2f} s): {b['narration']}" for b in bl]
    voice_lines.append("")
plants = "\n".join(f"| {esc(a)} | {esc(b)} | {esc(c)} |" for a, b, c in D.PLANTS)
cta_rows = "\n".join(f"| {g} | {line} | {card} |" for g, line, card in D.CTA_ALTERNATES)
assert D.CTA_ALTERNATES[0][1] == cta["narration"], "CTA_ALTERNATES[0] must equal the CTA beat"


S = []
S += [f"# Don't Open The Door, Part {D.EPISODE}: \"{D.TITLE}\" (Script)", "",
      ("**Status: story approved. Step 2 done: every time below is measured from the rendered voice lines.** "
       "Next: step 3, the storyboard stills (look approval)." if MEASURED else
       "**Status: STEP 1 draft, waiting for your story approval.** No audio or animation has been made for Part 2. "
       "Times are targets until step 2 (audio first) measures the rendered lines."), "",
      "| | |", "|---|---|",
      f"| **Series** | {D.SERIES} |",
      f"| **Episode** | Part {D.EPISODE}, \"{D.TITLE}\" |",
      f"| **Rule** | {D.RULE_NO}: \"{D.RULE_TEXT}\" (broken on screen, stamp at {tc(stamp['start'])}) |",
      f"| **Story clock** | {D.CLOCK} |",
      f"| **Runtime (target)** | {TOTAL:.2f} s, one cut for YouTube Shorts and TikTok |",
      f"| **Spoken words** | {words_total} (" + ", ".join(f"{v.lower()} {n}" for v, n in by_voice.items()) + ") |",
      f"| **Pace** | {words_total / sum(b['dur'] for b in spoken):.2f} words/s across spoken beats; the closet's "
      f"voice is the slowest |",
      f"| **Sound-only beats** | {sound_total:.1f} s (the back-wall knocks, the ringing, the silence and phone knocks, "
      f"the freeze stinger) |",
      f"| **Beats / shots / cuts** | {len(beats)} beats, {n_shots} camera setups (tentative), {cuts} cuts |",
      f"| **Like goal** | {D.LIKE_GOAL:,} likes, end card **{D.CTA_ALTERNATES[0][2]}** (set the real number from Part 1's "
      f"first 48 hours) |",
      "| **Source of truth** | `ep02/src/data.py`, built by `ep02/src/build.py` into this file, BEAT_SHEET.md, "
      "beats.json and narration.txt |", "",
      "**The episode in one breath:** " + D.SUMMARY, "", "---", "",
      "## 1. Read-through", "",
      "Every line in order, with what we see. The full per-beat production columns are in `BEAT_SHEET.md`.", ""]
S += ["\n\n".join(readthrough), "", "---", "",
      "## 2. Voices", "",
      "| Voice | Who | Plan (rendered at step 2) | Mix |", "|---|---|---|---|", voice_rows, "",
      "**Lines per voice:**", ""] + voice_lines + [
      "---", "",
      "## 3. Rules overlay (exact text, the same note as Part 1)", "",
      "Tracked onto the blank fridge paper in B04-B05 (about 4.5 s, pause-bait), marker-handwriting font that gets shakier "
      "down the page, signed \"- H.\" top-right. Red marker circle around rule 4.", "",
      "```text", *D.RULES_OVERLAY, "```", "",
      "Running overlays: corner clock (3:02 AM hook, 3:01 AM, flips to 3:02 AM on the knocks, 3:04 AM at the call), "
      "top label 'DON'T OPEN THE DOOR - PART 2', corner tally 'RULES BROKEN: 1' becoming 2 at the stamp, name tag "
      "'BRODY - SURVIVAL SKILLS: -1', corner pops 'NOPE.' and 'BRODY NO.', the call screen (made-up UI with Mom's contact "
      "photo), the knock counter on the phone knocks, the CTA card.", "", "---", "",
      "## 4. Plants, payoffs and comment bait", "",
      "| Plant | Where | What |", "|---|---|---|", plants, "",
      "**What the comments will argue about:**", ""] + [f"- {c}" for c in D.COMMENT_BAIT] + [
      "", "---", "",
      "## 5. Logic check (the Late Guest's rules and the story clock)", ""] + [f"- {n}" for n in D.LOGIC_NOTES] + [
      "", "---", "",
      "## 6. Where this departs from the house beat map or the bible (please approve or veto)", ""] + [
      f"{i}. {d}" for i, d in enumerate(D.DEVIATIONS, 1)] + [
      "", "**Proposed bible additions (applied to SERIES_BIBLE.md only after you approve):**", ""] + [
      f"{i}. {d}" for i, d in enumerate(D.BIBLE_ADDITIONS, 1)] + [
      "", "---", "",
      "## 7. Alternate CTA lines (same beat, same timing)", "",
      "| Goal | Spoken CTA | End card |", "|---|---|---|", cta_rows, "", "---", "",
      "## 8. Tentative shot plan (locked at step 3)", "",
      "| Shot | Setup |", "|---|---|"] + [f"| {s} | {esc(d)} |" for s, d in D.SHOT_PLAN] + [
      "", "---", "",
      "## 9. Build checks", "",
      "Hard checks (production/VIDEO_RULES.md, Part S; the build fails on any):", "",
      "| Result | Check | Value |", "|---|---|---|", fmt_rows(hard), "",
      "Targets (Part A; reported, not fatal):", "",
      "| Result | Check | Value |", "|---|---|---|", fmt_rows(soft), "",
      "Beat-map checkpoints (A2, percent of runtime):", "",
      "| Result | Checkpoint | Value |", "|---|---|---|", fmt_rows(cp_rows), ""]
SCRIPT = "\n".join(S)

NARR = "\n".join(b["narration"] for b in spoken) + "\n"

# ---------------------------------------------------------------- report + write
print(f"Part {D.EPISODE} '{D.TITLE}': {TOTAL:.2f} s, {words_total} words, {len(beats)} beats, {n_shots} shots, {cuts} cuts")
for title, rows in [("HARD", hard), ("TARGETS", soft), ("BEAT MAP", cp_rows)]:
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
