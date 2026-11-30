#!/usr/bin/env python3
"""Build Episode 1 deliverables from data.py (single source of truth).

Writes:
    series/dont-open-the-door/ep01/beats.json
    series/dont-open-the-door/ep01/SCRIPT.md
    series/dont-open-the-door/ep01/SHOTS.md
    series/dont-open-the-door/SERIES_BIBLE.md
    production/locks.txt
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import data as D  # noqa: E402

OUT = HERE.parent.parent  # series/dont-open-the-door
EP = HERE.parent  # the episode folder that holds this src/ (ep01, ep02, ...)
REPO = OUT.parent.parent
LOCKS_TXT = REPO / "production" / "locks.txt"
EP.mkdir(parents=True, exist_ok=True)

VOICE_LABEL = {
    "NARRATOR": "NARRATOR (Milo)", "BRODY": "BRODY", "DOOR-MOM": "DOOR-MOM", "DOOR-BRODY": "DOOR-BRODY",
    "INSIDE-MOM": "INSIDE-MOM", None: "none (sound beat)",
}
VOICES = ["NARRATOR", "BRODY", "DOOR-MOM", "DOOR-BRODY", "INSIDE-MOM"]

# Wording retired in the critic pass of 2026-11-30. It must never come back into a generated file.
RETIRED_TEXT = [
    "That's not my mom knocking", "CLOSET-MOM", "Before Brody opens it.", "throat", "studded",
    "the count out loud", "Wrong door", "wrong door", "Avoid: any text", "max 3 images",
    # final cleanup pass
    "stunned and weirdly impressed", "Budget 4-6 takes", "Budget 3-5 takes", "has left the hallway",
    "wasn't there this morning", "over Brody's shoulder", "beanie and a matching", "no print, black joggers",
    "three, rules, inside", "which is where the Late Guest heard her (", "four hours home. That is where",
    # glint moved after the light dies
    "more than one door at the same time", "36.6", "shut by 0:36", "shut from 0:36", "shut from 36.0",
]


def words_of(text):
    return [w for w in text.split() if re.search(r"[A-Za-z0-9]", w)]


def tc(t):
    m, s = divmod(round(t, 2), 60)
    if abs(round(s, 1) - s) > 1e-9:
        return f"{int(m)}:{s:05.2f}"
    return f"{int(m)}:{s:04.1f}"


def secs(x):
    x = round(x, 2)
    return f"{x:.2f}" if abs(round(x, 1) - x) > 1e-9 else f"{x:.1f}"


def strip_md(x):
    return x.replace("**", "")


problems = []

# ---------------------------------------------------------------- timeline
beats = []
t = 0.0
for i, b in enumerate(D.BEATS, 1):
    start = round(t, 2)
    end = round(t + b["dur"], 2)
    t = end
    bid = f"B{i:02d}"
    voice = b["voice"]
    cuts = b.get("cuts", [])
    if len(cuts) != len(b["shots"]) - 1:
        problems.append(f"{bid}: {len(b['shots'])} shots need {len(b['shots']) - 1} cut(s)")
    bounds = [start] + [round(start + c, 2) for c in cuts] + [end]
    if any(z <= a for a, z in zip(bounds, bounds[1:])):
        problems.append(f"{bid}: cut points out of order")
    segs = [(sid, bounds[k], bounds[k + 1]) for k, sid in enumerate(b["shots"])]
    sfx = (f"VOICE: {VOICE_LABEL[voice]}. " if voice else "NO VOICE. ") + b["sfx"]
    entry = {"id": bid, "start": start, "end": end, "narration": b["narration"], "shots": b["shots"]}
    if len(segs) > 1:
        entry["shot_cuts"] = [{"shot": sid, "start": a, "end": z} for sid, a, z in segs]
    entry.update({"sfx": sfx, "music": b["music"], "onscreen_text": b["onscreen"], "emphasis": b["emphasis"],
                  "_voice": voice, "_freeze": b.get("freeze", False), "_segs": segs})
    beats.append(entry)

# ---------------------------------------------------------------- shots
REF_IDS = {r["id"] for r in D.REFERENCES}


def compose(framing, chars, action, sets, light, audio):
    parts = [framing] + [D.LOCKS[c] for c in chars] + ["ACTION: " + action] + [D.LOCKS[x] for x in sets]
    parts += ["LIGHT: " + light, D.STYLE_LOCK, "Audio: " + audio, D.AVOID_LINE]
    return " ".join(parts)


def compose_still(still, chars, frame1, sets, light):
    parts = [still] + [D.LOCKS[c] for c in chars] + ["SCENE: " + frame1] + [D.LOCKS[x] for x in sets]
    parts += ["LIGHT: " + light, D.STYLE_LOCK, D.AVOID_LINE]
    return " ".join(parts)


def is_veo(s):
    return s["model"].startswith("Veo")


shots = []
shot_meta = {}
for sid in sorted(D.SHOTS):
    s = D.SHOTS[sid]
    used = [(b, a, z) for b in beats for (x, a, z) in b["_segs"] if x == sid]
    use = round(sum(z - a for b, a, z in used if not b["_freeze"]), 2)
    neg = D.NEG_MONSTER if s["neg_extra"] is None else (D.NEG_BASE + (", " + s["neg_extra"] if s["neg_extra"] else ""))
    refs_txt = ", ".join(s["refs"])
    if is_veo(s):
        how = f"Model: {s['model']} (start frame made from {refs_txt}; Veo takes the start frame only)."
    else:
        vr = s["video_refs"]
        n_img = 1 + len(vr)
        how = f"Model: {s['model']} (start frame plus {', '.join(vr)}: {n_img} images" + (", the Flow limit" if n_img == 3 else "")
        only_sf = [r for r in s["refs"] if r not in vr]
        if only_sf:
            how += f"; {', '.join(only_sf)} {'is' if len(only_sf) == 1 else 'are'} used only to build the start frame"
        how += ")."
    edit = how + " " + s["edit"] + (" Risky shot: a fallback prompt is in SHOTS.md." if s["fallback"] else "")
    shot = {
        "id": sid, "beats": [b["id"] for b, _, _ in used], "use_seconds": use, "generate_seconds": s["gen"],
        "mode": "image-to-video", "references": s["refs"], "video_references": s["video_refs"],
        "camera": s["camera"],
        "start_frame": compose_still(s["still"], s["chars"], s["frame1"], s["sets"], s["light"]),
        "prompt": compose(s["framing"], s["chars"], s["action"], s["sets"], s["light"], s["audio"]),
        "negative_prompt": neg, "edit_note": edit,
    }
    shots.append(shot)
    fb = fb_still = None
    if s["fallback"]:
        f = s["fallback"]
        chars = f.get("chars", s["chars"])
        sets = f.get("sets", s["sets"])
        light = f.get("light", s["light"])
        fb = compose(s["framing"], chars, f["action"], sets, light, s["audio"])
        if "frame1" in f:
            fb_still = compose_still(s["still"], chars, f["frame1"], sets, light)
    shot_meta[sid] = dict(model=s["model"], takes=s["takes"], fallback=fb, fallback_still=fb_still,
                          insert=s.get("insert", False),
                          ranges=[(a, z, b["id"], b["_freeze"]) for b, a, z in used])

out = {
    "series": "Don't Open The Door", "episode": 1, "title": "Three Knocks", "like_goal": D.LIKE_GOAL,
    "target_wps": 3.3,
    "beats": [{k: v for k, v in b.items() if not k.startswith("_")} for b in beats],
    "shots": shots,
    "references": D.REFERENCES,
}

# ---------------------------------------------------------------- validation
if beats[0]["start"] != 0:
    problems.append("first beat does not start at 0")
for a, b in zip(beats, beats[1:]):
    if abs(a["end"] - b["start"]) > 1e-9:
        problems.append(f"gap {a['id']}->{b['id']}")
total = beats[-1]["end"]
if not 50 <= total <= 60:
    problems.append(f"runtime {total}")
total_words = sum(len(words_of(b["narration"])) for b in beats)
if not 150 <= total_words <= 180:
    problems.append(f"words {total_words}")
for b in beats:
    n = len(words_of(b["narration"]))
    d = b["end"] - b["start"]
    if n and not 2.8 <= n / d <= 3.7:
        problems.append(f"{b['id']} wps {n / d:.2f}")
    if re.search(r"\d", b["narration"]):
        problems.append(f"{b['id']} has digits")
    for sid in b["shots"]:
        if sid not in D.SHOTS:
            problems.append(f"{b['id']} unknown shot {sid}")
hook = beats[0]
if hook["end"] - hook["start"] > 1.5 or len(words_of(hook["narration"])) > 8:
    problems.append("hook line must be <= 1.5 s and <= 8 words")
cta = beats[-1]
if "likes" not in cta["narration"] or "part two" not in cta["narration"]:
    problems.append("last beat must be the CTA naming the like goal and part two")
card = sum(b["end"] - b["start"] for b in beats if b["_freeze"])
if card < 4.5 - 1e-9:
    problems.append(f"CTA card (freeze beats) on screen only {card:.1f} s")
for s in shots:
    src = D.SHOTS[s["id"]]
    m = shot_meta[s["id"]]
    if not s["beats"]:
        problems.append(f"{s['id']} unused")
    lo, hi = (0.4, 1.0) if m["insert"] else (1.5, 6)
    if not lo <= s["use_seconds"] <= hi:
        problems.append(f"{s['id']} use {s['use_seconds']}")
    if len(s["references"]) > 3:
        problems.append(f"{s['id']} >3 refs for the start frame")
    if is_veo(src) and s["video_references"]:
        problems.append(f"{s['id']} Veo takes the start frame only")
    if not is_veo(src) and (len(s["video_references"]) > 2 or not set(s["video_references"]) <= set(s["references"])):
        problems.append(f"{s['id']} video refs must be <= 2 of the listed refs (start frame + 2 = 3 images)")
    for r in s["references"]:
        if r not in REF_IDS:
            problems.append(f"{s['id']} bad ref {r}")
    texts = [s["prompt"], s["start_frame"]] + [x for x in (m["fallback"], m["fallback_still"]) if x]
    for x in texts:
        if D.STYLE_LOCK not in x or D.AVOID_LINE not in x:
            problems.append(f"{s['id']} missing STYLE LOCK / AVOID line")
    if "Audio:" in s["start_frame"]:
        problems.append(f"{s['id']} start frame has an Audio line")
    for k in src["chars"] + src["sets"]:
        if D.LOCKS[k] not in s["prompt"] or D.LOCKS[k] not in s["start_frame"]:
            problems.append(f"{s['id']} missing lock {k}")
main_shots = [s for s in shots if not shot_meta[s["id"]]["insert"]]
if not 12 <= len(main_shots) <= 20 or len(shots) - len(main_shots) > 2:
    problems.append(f"shot count {len(main_shots)} main + {len(shots) - len(main_shots)} inserts")
for name, (lo, hi) in {"MILO": (35, 60), "BRODY": (35, 60), "MOM": (35, 60), "MONSTER": (35, 80)}.items():
    n = len(D.LOCKS[name].split())
    if not lo <= n <= hi:
        problems.append(f"{name} lock is {n} words")
for k, p in D.PARTIAL_LOCKS.items():
    for sent in p["sentences"]:
        if sent not in D.LOCKS[p["parent"]]:
            problems.append(f"partial lock {k}: '{sent}' is not verbatim from {p['parent']}")
for r in D.REFERENCES:
    if D.STYLE_REF_LOCK not in r["prompt"] or D.STYLE_LOCK in r["prompt"] or D.AVOID_LINE not in r["prompt"]:
        problems.append(f"{r['id']} must use STYLE (REFERENCE) + the AVOID line")
cta_dur = cta["end"] - cta["start"]
if D.CTA_ALTERNATES[0][1] != cta["narration"]:
    problems.append("CTA_ALTERNATES[0] must equal the last beat's narration")
for goal, line, _ in D.CTA_ALTERNATES:
    n = len(words_of(line))
    if not 2.8 <= n / cta_dur <= 3.7 or re.search(r"\d", line):
        problems.append(f"CTA alternate {goal}: {n} words in {cta_dur:.1f} s")
if [v["voice"] for v in D.VOICE_CAST] != VOICES:
    problems.append("VOICE_CAST must list " + ", ".join(VOICES))
if problems:
    print("PROBLEMS:", *problems, sep="\n  ")
    sys.exit(1)

# ---------------------------------------------------------------- stats
spoken = [b for b in beats if b["narration"]]
silent = [b for b in beats if not b["narration"]]
spoken_time = sum(b["end"] - b["start"] for b in spoken)
silent_time = round(sum(b["end"] - b["start"] for b in silent), 2)
by_voice = {}
for b in spoken:
    by_voice.setdefault(b["_voice"], []).append(b)
voice_words = {v: sum(len(words_of(b["narration"])) for b in bs) for v, bs in by_voice.items()}
narr_beats = by_voice["NARRATOR"]
narr_wps = sum(len(words_of(b["narration"])) for b in narr_beats) / sum(b["end"] - b["start"] for b in narr_beats)
STATS = dict(
    runtime=f"{total:.1f}", words=total_words, spoken_wps=f"{total_words / spoken_time:.2f}",
    narr_wps=f"{narr_wps:.2f}", silent=f"{silent_time:.1f}", shots=len(shots), beats=len(beats),
    main_shots=len(main_shots), inserts=len(shots) - len(main_shots),
    narr_words=voice_words["NARRATOR"], brody_words=voice_words["BRODY"],
    door_words=voice_words["DOOR-MOM"] + voice_words["DOOR-BRODY"] + voice_words["INSIDE-MOM"],
    cta_dur=f"{cta_dur:.1f}",
)


def merged(ranges):
    res = []
    for a, z, bid, f in ranges:
        if res and abs(res[-1][1] - a) < 1e-9 and res[-1][3] == f:
            res[-1] = (res[-1][0], z, res[-1][2] + "-" + bid, f)
        else:
            res.append((a, z, bid, f))
    return res


def esc(x):
    return x.replace("|", "/").replace("\n", " ")


def shots_using(key):
    return [sid for sid in sorted(D.SHOTS)
            if key in D.SHOTS[sid]["chars"] + D.SHOTS[sid]["sets"]
            or (D.SHOTS[sid]["fallback"] and key in D.SHOTS[sid]["fallback"].get("chars", []))]


# ---------------------------------------------------------------- shared generated blocks
partial_md = []
for k, p in D.PARTIAL_LOCKS.items():
    used_in = ", ".join(shots_using(k)) or "not used in Episode 1"
    partial_md.append(f"**PARTIAL LOCK: {p['title']}** (Episode 1: {used_in})\n\n```text\n{D.LOCKS[k]}\n```\n")
PARTIAL_LOCKS_MD = "\n".join(partial_md).rstrip()

# ---------------------------------------------------------------- SCRIPT.md
tl = ["| Time | Spoken narration (voice) | On-screen overlay | Shot | SFX / music |",
      "|---|---|---|---|---|"]
for b in beats:
    n = len(words_of(b["narration"]))
    d = b["end"] - b["start"]
    if b["narration"]:
        spoken_cell = f"**{b['id']} [{b['_voice']}]** {b['narration']} _({n} w, {n / d:.2f} w/s)_"
    else:
        spoken_cell = f"**{b['id']}** _(no narration, {d:.1f} s sound beat)_"
    if len(b["_segs"]) > 1:
        shot_cell = ", ".join(f"{sid} ({tc(a)}-{tc(z)})" for sid, a, z in b["_segs"])
    else:
        shot_cell = ", ".join(b["shots"]) + (" (freeze)" if b["_freeze"] else "")
    sfx_cell = b["sfx"] + " **Music:** " + b["music"]
    tl.append(f"| {tc(b['start'])}-{tc(b['end'])} | {esc(spoken_cell)} | {esc(b['onscreen_text'])} | {shot_cell} | {esc(sfx_cell)} |")
TIMELINE = "\n".join(tl)

voice_lines = []
for v in VOICES:
    voice_lines.append(f"**{v}** ({voice_words[v]} words)\n")
    for b in by_voice[v]:
        voice_lines.append(f"- {b['id']} @ {tc(b['start'])} ({secs(b['end'] - b['start'])} s): {b['narration']}")
    voice_lines.append("")
VOICE_LINES = "\n".join(voice_lines)

vc = ["| Voice | Who it is | Chosen voice | Tool and settings (ElevenLabs Multilingual v2, Starter plan for commercial rights) | Mix treatment |",
      "|---|---|---|---|---|"]
for v in D.VOICE_CAST:
    vc.append(f"| **{v['voice']}** | {esc(v['who'])} | {esc(v['chosen'])} | {esc(v['settings'])} | {esc(v['mix'])} |")
VOICE_CAST_MD = "\n".join(vc)

ct = ["| Goal | Narration (B30 in ep01/src/data.py) | Words | w/s | Overlay |", "|---|---|---|---|---|"]
for goal, line, overlay in D.CTA_ALTERNATES:
    n = len(words_of(line))
    ct.append(f"| {goal} | {line} | {n} | {n / cta_dur:.2f} | {overlay} |")
CTA_TABLE = "\n".join(ct)

script_tpl = (HERE / "script_template.md").read_text()
shots_tpl = (HERE / "shots_template.md").read_text()
bible_tpl = (HERE / "bible_template.md").read_text()


def fill(tpl, extra):
    for k, v in {**{f"LOCK_{k}": v for k, v in D.LOCKS.items()}, **{k.upper(): str(v) for k, v in STATS.items()},
                 "PARTIAL_LOCKS_MD": PARTIAL_LOCKS_MD, **extra}.items():
        tpl = tpl.replace("{{" + k + "}}", v)
    left = re.findall(r"\{\{[A-Z_]+\}\}", tpl)
    if left:
        raise SystemExit(f"unfilled placeholders: {left}")
    return tpl


SCRIPT = fill(script_tpl, {"TIMELINE": TIMELINE, "VOICE_LINES": VOICE_LINES, "VOICE_CAST": VOICE_CAST_MD,
                           "CTA_TABLE": CTA_TABLE})

# ---------------------------------------------------------------- SHOTS.md
ref_md = []
for r in D.REFERENCES:
    ref_md.append(f"### {r['id']}\n\n**Purpose:** {r['purpose']}\n\n```text\n{r['prompt']}\n```\n")
REF_MD = "\n".join(ref_md)

overview = ["| Shot | On screen | Use / generate (s) | Model | Takes | Start-frame references | Video images | What happens |",
            "|---|---|---|---|---|---|---|---|"]
credits_omni = credits_veo = 0
for s in shots:
    m = shot_meta[s["id"]]
    rng = "; ".join(f"{tc(a)}-{tc(z)}" + (" (freeze)" if f else "") for a, z, _, f in merged(m["ranges"]))
    if m["model"].startswith("Veo"):
        cost = 10 * m["takes"]
        credits_veo += cost
        vid = "start frame only"
    else:
        cost = 3 * s["generate_seconds"] * m["takes"]
        credits_omni += cost
        vid = "start frame + " + ", ".join(s["video_references"])
    what = D.SUMMARY[s["id"]]
    overview.append(f"| {s['id']} | {rng} | {secs(s['use_seconds'])} / {s['generate_seconds']} | {m['model']} | {m['takes']} | {', '.join(s['references'])} | {vid} | {esc(what)} |")
OVERVIEW = "\n".join(overview)
credits_total = credits_omni + credits_veo
total_takes = sum(shot_meta[s["id"]]["takes"] for s in shots)

shot_md = []
for s in shots:
    m = shot_meta[s["id"]]
    rng = "; ".join(f"{tc(a)}-{tc(z)} ({bid}{', freeze-frame' if f else ''})" for a, z, bid, f in merged(m["ranges"]))
    if m["model"].startswith("Veo"):
        vid = "the start frame only (Veo takes no reference images)"
    else:
        vid = f"the start frame + {', '.join(s['video_references'])} ({1 + len(s['video_references'])} images)"
    block = [
        f"### {s['id']}" + (" (insert)" if m["insert"] else ""),
        "",
        f"- **Timecode:** {rng}",
        f"- **Use / generate:** {secs(s['use_seconds'])} s used / {s['generate_seconds']} s generated",
        f"- **Mode:** {s['mode']} | **Model:** {m['model']} | **Takes to budget:** {m['takes']}",
        f"- **Start-frame references (image tool):** {', '.join(s['references'])}",
        f"- **Video generation images:** {vid}",
        f"- **Camera:** {s['camera']}",
        "",
        "**START FRAME (paste into the image tool):**",
        "",
        "```text",
        s["start_frame"],
        "```",
        "",
        "**Video prompt (copy-paste, identical to beats.json):**",
        "",
        "```text",
        s["prompt"],
        "```",
        "",
        "**Negative prompt (only for tools with a negative-prompt box):**",
        "",
        "```text",
        s["negative_prompt"],
        "```",
        "",
        f"**Edit note:** {s['edit_note']}",
        "",
    ]
    if m["fallback"]:
        block += ["**Fallback prompt (if the main prompt fails twice):**", "", "```text", m["fallback"], "```", ""]
        if m["fallback_still"]:
            block += ["**Fallback START FRAME (frame 1 changes with the fallback):**", "", "```text",
                      m["fallback_still"], "```", ""]
    shot_md.append("\n".join(block))
SHOT_MD = "\n".join(shot_md)

log = ["| Shot | Model | References used | Start frame file | Attempts | Chosen file | Notes |",
       "|---|---|---|---|---|---|---|"]
log += [f"| {s['id']} | {shot_meta[s['id']]['model']} | | | | | |" for s in shots]
CONTINUITY_LOG = "\n".join(log)

SHOTS = fill(shots_tpl, {
    "REF_MD": REF_MD, "OVERVIEW": OVERVIEW, "SHOT_MD": SHOT_MD, "CONTINUITY_LOG": CONTINUITY_LOG,
    "CREDITS_OMNI": str(credits_omni), "CREDITS_VEO": str(credits_veo),
    "CREDITS_TOTAL": str(credits_total), "TOTAL_TAKES": str(total_takes),
})

# ---------------------------------------------------------------- SERIES_BIBLE.md
BIBLE = fill(bible_tpl, {"CREDITS_TWO": f"{2 * credits_total:,}"})
for k, v in D.LOCKS.items():
    if v not in BIBLE:
        problems.append(f"bible is missing the {k} lock block")

# ---------------------------------------------------------------- production/locks.txt
L = [
    "# production/locks.txt",
    "# GENERATED FILE: do not edit by hand. It is generated from series/dont-open-the-door/ep01/src/data.py",
    "# by series/dont-open-the-door/ep01/src/build.py, together with SERIES_BIBLE.md, SCRIPT.md and SHOTS.md,",
    "# so the lock text here always equals the bible's lock blocks and every SHOTS.md prompt.",
    "# To change a lock or a voice setting: edit data.py, then run",
    "#   python3 series/dont-open-the-door/ep01/src/build.py",
    "# Paste every block verbatim. Never paraphrase.",
    "",
]


def block(title, text, note=None):
    L.append(f"=== {title} ===")
    if note:
        L.append(f"({note})")
    L.append(text)
    L.append("")


block("STYLE LOCK", D.STYLE_LOCK, "every shot prompt and every START FRAME text")
block("STYLE (REFERENCE)", D.STYLE_REF_LOCK, "reference sheets only, in place of the STYLE LOCK")
block("AVOID LINE (positive)", D.AVOID_LINE, "ends every prompt, every START FRAME text and every reference prompt")
block("NEGATIVE PROMPT BASE", D.NEG_BASE,
      "only for tools with a negative-prompt box; each shot adds its own exclusions in SHOTS.md")
block("NEGATIVE PROMPT BASE: MONSTER SHOTS", D.NEG_MONSTER, "only for tools with a negative-prompt box")
for key, title in [("MILO", "CHARACTER LOCK: MILO"), ("BRODY", "CHARACTER LOCK: BRODY"), ("MOM", "CHARACTER LOCK: MOM"),
                   ("MONSTER", "MONSTER LOCK: THE LATE GUEST"), ("SET", "SET LOCK (apartment master)"),
                   ("DOOR", "SET LOCK: FRONT DOOR"), ("CLOSET", "SET LOCK: CLOSET DOOR"),
                   ("NOTE", "PROP LOCK: FRIDGE NOTE"), ("SCRAP", "PROP LOCK: TORN STRIP"), ("PHONE", "PROP LOCK: PHONE")]:
    block(title, D.LOCKS[key])
L.append("--- Partial locks: in partial-reveal shots, paste only the lock sentences for what is visible ---")
L.append("")
for k, p in D.PARTIAL_LOCKS.items():
    block(f"PARTIAL LOCK: {p['title']}", D.LOCKS[k], "Episode 1: " + (", ".join(shots_using(k)) or "not used"))
L.append("--- TTS voice settings (identical to SCRIPT.md, section 1) ---")
L.append("")
for v in D.VOICE_CAST:
    L.append(f"=== VOICE: {v['voice']} ===")
    L.append(f"Who: {strip_md(v['who'])}")
    L.append(f"Chosen voice: {strip_md(v['chosen'])}")
    L.append(f"Settings: {strip_md(v['settings'])}")
    L.append(f"Mix: {strip_md(v['mix'])}")
    L.append("")
LOCKS_OUT = "\n".join(L).rstrip() + "\n"
for k, v in D.LOCKS.items():
    if v not in LOCKS_OUT:
        problems.append(f"locks.txt is missing the {k} lock")

OUTPUTS = {EP / "beats.json": json.dumps(out, indent=2, ensure_ascii=False) + "\n", EP / "SCRIPT.md": SCRIPT,
           EP / "SHOTS.md": SHOTS, OUT / "SERIES_BIBLE.md": BIBLE, LOCKS_TXT: LOCKS_OUT}
for path, text in OUTPUTS.items():
    for bad in RETIRED_TEXT:
        if bad in text:
            problems.append(f"{path.name} contains retired text: {bad!r}")
if problems:
    print("PROBLEMS:", *problems, sep="\n  ")
    sys.exit(1)
for path, text in OUTPUTS.items():
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)

print(json.dumps(STATS, indent=1))
print(f"credits: Omni {credits_omni} + Veo {credits_veo} = {credits_total} per episode at the full take budget "
      f"({total_takes} takes)")
