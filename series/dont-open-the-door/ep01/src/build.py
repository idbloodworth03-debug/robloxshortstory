#!/usr/bin/env python3
"""Build Episode 1 deliverables from data.py (single source of truth)."""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import data as D  # noqa: E402

OUT = HERE.parent.parent  # series/dont-open-the-door
EP = OUT / "ep01"
EP.mkdir(parents=True, exist_ok=True)

FALLBACK_CHARS = {"S09": [], "S17": [], "S20": ["BRODY"]}
VOICE_LABEL = {
    "NARRATOR": "NARRATOR (Milo)", "BRODY": "BRODY", "DOOR-MOM": "DOOR-MOM", "DOOR-BRODY": "DOOR-BRODY",
    "CLOSET-MOM": "CLOSET-MOM", None: "none (sound beat)",
}


def words_of(text):
    return [w for w in text.split() if re.search(r"[A-Za-z0-9]", w)]


def tc(t):
    m, s = divmod(t, 60)
    return f"{int(m)}:{s:04.1f}"


# ---------------------------------------------------------------- timeline
beats = []
t = 0.0
for i, b in enumerate(D.BEATS, 1):
    start = round(t, 2)
    end = round(t + b["dur"], 2)
    t = end
    bid = f"B{i:02d}"
    voice = b["voice"]
    sfx = (f"VOICE: {VOICE_LABEL[voice]}. " if voice else "NO VOICE. ") + b["sfx"]
    beats.append({
        "id": bid, "start": start, "end": end, "narration": b["narration"], "shots": b["shots"],
        "sfx": sfx, "music": b["music"], "onscreen_text": b["onscreen"], "emphasis": b["emphasis"],
        "_voice": voice, "_freeze": b.get("freeze", False),
    })

# ---------------------------------------------------------------- shots
REF_IDS = {r["id"] for r in D.REFERENCES}


def compose(s, action, char_locks):
    parts = [s["framing"]]
    parts += [D.LOCKS[c] for c in char_locks]
    parts.append("ACTION: " + action)
    parts += [D.LOCKS[x] for x in s["set_locks"]]
    parts.append("LIGHT: " + s["light"])
    parts.append(D.STYLE_LOCK)
    parts.append("Audio: " + s["audio"])
    parts.append(D.AVOID_LINE)
    return " ".join(parts)


shots = []
shot_meta = {}
for sid in sorted(D.SHOTS):
    s = D.SHOTS[sid]
    used = [b for b in beats if sid in b["shots"]]
    use = round(sum(b["end"] - b["start"] for b in used if not b["_freeze"]), 2)
    neg = D.NEG_MONSTER if s["neg_extra"] is None else (D.NEG_BASE + (", " + s["neg_extra"] if s["neg_extra"] else ""))
    refs_txt = ", ".join(s["refs"])
    if s["model"].startswith("Veo"):
        how = f"Model: {s['model']} (start frame made from {refs_txt}; Veo takes the start frame only)."
    else:
        how = f"Model: {s['model']} (start frame plus {refs_txt}; max 3 images)."
    edit = how + " " + s["edit"] + (" Risky shot: a fallback prompt is in SHOTS.md." if s["fallback"] else "")
    shot = {
        "id": sid, "beats": [b["id"] for b in used], "use_seconds": use, "generate_seconds": s["gen"],
        "mode": "image-to-video", "references": s["refs"], "camera": s["camera"],
        "prompt": compose(s, s["action"], s["char_locks"]), "negative_prompt": neg, "edit_note": edit,
    }
    shots.append(shot)
    fb = None
    if s["fallback"]:
        fb = compose(s, s["fallback"], FALLBACK_CHARS.get(sid, s["char_locks"]))
    shot_meta[sid] = dict(model=s["model"], takes=s["takes"], fallback=fb,
                          ranges=[(b["start"], b["end"], b["id"], b["_freeze"]) for b in used])

out = {
    "series": "Don't Open The Door", "episode": 1, "title": "Three Knocks", "like_goal": 1000,
    "target_wps": 3.3,
    "beats": [{k: v for k, v in b.items() if not k.startswith("_")} for b in beats],
    "shots": shots,
    "references": D.REFERENCES,
}

# ---------------------------------------------------------------- validation
problems = []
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
    if len(b["shots"]) != 1:
        problems.append(f"{b['id']} shots {b['shots']}")
for s in shots:
    if not s["beats"]:
        problems.append(f"{s['id']} unused")
    if not 1.5 <= s["use_seconds"] <= 6:
        problems.append(f"{s['id']} use {s['use_seconds']}")
    if len(s["references"]) > 3:
        problems.append(f"{s['id']} >3 refs")
    for r in s["references"]:
        if r not in REF_IDS:
            problems.append(f"{s['id']} bad ref {r}")
    if D.STYLE_LOCK not in s["prompt"] or D.AVOID_LINE not in s["prompt"]:
        problems.append(f"{s['id']} missing style/avoid")
    src = D.SHOTS[s["id"]]
    for k in src["char_locks"] + src["set_locks"]:
        if D.LOCKS[k] not in s["prompt"]:
            problems.append(f"{s['id']} missing lock {k}")
if not 12 <= len(shots) <= 20:
    problems.append(f"shot count {len(shots)}")
for name in ["MILO", "BRODY", "MOM", "MONSTER"]:
    n = len(D.LOCKS[name].split())
    if not 35 <= n <= 60:
        problems.append(f"{name} lock is {n} words")
if problems:
    print("PROBLEMS:", *problems, sep="\n  ")
    sys.exit(1)

(EP / "beats.json").write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n")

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
    narr_words=voice_words["NARRATOR"], brody_words=voice_words["BRODY"],
    door_words=voice_words["DOOR-MOM"] + voice_words["DOOR-BRODY"] + voice_words["CLOSET-MOM"],
)


def merged(ranges):
    out = []
    for a, z, bid, f in ranges:
        if out and abs(out[-1][1] - a) < 1e-9 and out[-1][3] == f:
            out[-1] = (out[-1][0], z, out[-1][2] + "-" + bid, f)
        else:
            out.append((a, z, bid, f))
    return out


def esc(x):
    return x.replace("|", "/").replace("\n", " ")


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
    shot_cell = ", ".join(b["shots"]) + (" (freeze)" if b["_freeze"] else "")
    sfx_cell = b["sfx"] + " **Music:** " + b["music"]
    tl.append(f"| {tc(b['start'])}-{tc(b['end'])} | {esc(spoken_cell)} | {esc(b['onscreen_text'])} | {shot_cell} | {esc(sfx_cell)} |")
TIMELINE = "\n".join(tl)

voice_lines = []
for v in ["NARRATOR", "BRODY", "DOOR-MOM", "DOOR-BRODY", "CLOSET-MOM"]:
    voice_lines.append(f"**{v}** ({voice_words[v]} words)\n")
    for b in by_voice[v]:
        voice_lines.append(f"- {b['id']} @ {tc(b['start'])} ({b['end'] - b['start']:.1f} s): {b['narration']}")
    voice_lines.append("")
VOICE_LINES = "\n".join(voice_lines)

script_tpl = (HERE / "script_template.md").read_text()
shots_tpl = (HERE / "shots_template.md").read_text()
bible_tpl = (HERE / "bible_template.md").read_text()


def fill(tpl, extra):
    for k, v in {**{f"LOCK_{k}": v for k, v in D.LOCKS.items()}, **{k.upper(): str(v) for k, v in STATS.items()}, **extra}.items():
        tpl = tpl.replace("{{" + k + "}}", v)
    left = re.findall(r"\{\{[A-Z_]+\}\}", tpl)
    if left:
        raise SystemExit(f"unfilled placeholders: {left}")
    return tpl


(EP / "SCRIPT.md").write_text(fill(script_tpl, {"TIMELINE": TIMELINE, "VOICE_LINES": VOICE_LINES}))

# ---------------------------------------------------------------- SHOTS.md
ref_md = []
for r in D.REFERENCES:
    ref_md.append(f"### {r['id']}\n\n**Purpose:** {r['purpose']}\n\n```text\n{r['prompt']}\n```\n")
REF_MD = "\n".join(ref_md)

overview = ["| Shot | On screen | Use / generate (s) | Model | Takes | References | What happens |",
            "|---|---|---|---|---|---|---|"]
credits_omni = credits_veo = 0
for s in shots:
    m = shot_meta[s["id"]]
    rng = "; ".join(f"{tc(a)}-{tc(z)}" + (" (freeze)" if f else "") for a, z, _, f in merged(m["ranges"]))
    if m["model"].startswith("Veo"):
        cost = 10 * m["takes"]
        credits_veo += cost
    else:
        cost = 3 * s["generate_seconds"] * m["takes"]
        credits_omni += cost
    what = D.SUMMARY[s["id"]]
    overview.append(f"| {s['id']} | {rng} | {s['use_seconds']:.1f} / {s['generate_seconds']} | {m['model']} | {m['takes']} | {', '.join(s['references'])} | {esc(what)} |")
OVERVIEW = "\n".join(overview)

shot_md = []
for s in shots:
    m = shot_meta[s["id"]]
    rng = "; ".join(f"{tc(a)}-{tc(z)} ({bid}{', freeze-frame' if f else ''})" for a, z, bid, f in merged(m["ranges"]))
    block = [
        f"### {s['id']}",
        "",
        f"- **Timecode:** {rng}",
        f"- **Use / generate:** {s['use_seconds']:.1f} s used / {s['generate_seconds']} s generated",
        f"- **Mode:** {s['mode']} | **Model:** {m['model']} | **Takes to budget:** {m['takes']}",
        f"- **References:** {', '.join(s['references'])}",
        f"- **Camera:** {s['camera']}",
        "",
        "**Prompt (copy-paste, identical to beats.json):**",
        "",
        "```text",
        s["prompt"],
        "```",
        "",
        "**Negative prompt:**",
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
    shot_md.append("\n".join(block))
SHOT_MD = "\n".join(shot_md)

(EP / "SHOTS.md").write_text(fill(shots_tpl, {
    "REF_MD": REF_MD, "OVERVIEW": OVERVIEW, "SHOT_MD": SHOT_MD,
    "CREDITS_OMNI": str(credits_omni), "CREDITS_VEO": str(credits_veo),
    "CREDITS_TOTAL": str(credits_omni + credits_veo),
}))

# ---------------------------------------------------------------- SERIES_BIBLE.md
(OUT / "SERIES_BIBLE.md").write_text(fill(bible_tpl, {}))

print(json.dumps(STATS, indent=1))
print("credits", credits_omni, credits_veo)
