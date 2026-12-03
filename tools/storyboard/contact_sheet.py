#!/usr/bin/env python3
"""Contact sheet of an episode's storyboard frames, in shot order, labelled with shot id and time.

usage: python3 tools/storyboard/contact_sheet.py series/dont-open-the-door/ep01 [--cols 7] [--out path]
Reads <ep>/beats.json for shot order/timing and <ep>/storyboard/<SHOT>[-tag].png for frames.
Writes <ep>/storyboard/contact-sheet.jpg (and prints the path).

Story order (optional): if <ep>/storyboard/frames.json exists ({"frames": [{"file", "setup", "beat", "t", "also"?: [{"beat",
"t"}], "what"?}]}), every frame it lists is laid out by its time in the episode (its beat's start + t), labelled with
its setup and tag, the beat(s) and the episode time it is on screen, and the setup's beats. Frames on disk that the
manifest does not list are still included (placed at their shot's first beat, with a warning). Without the manifest
the sheet is built exactly as before.
"""
import argparse, json, re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

FONT_PATHS = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"]


def font(size):
    for p in FONT_PATHS:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def shot_frames(sb, sid):
    return sorted(sb.glob(f"{sid}.png")) + sorted(p for p in sb.glob(f"{sid}-*.png"))


def story_tiles(data, beats, sb, man):
    """[(path, label, line2, line3)] in story order from the frames.json manifest."""
    shots = {s["id"]: s for s in data["shots"]}
    rows, listed = [], set()
    for i, f in enumerate(man.get("frames", [])):
        p = sb / f["file"]
        if not p.exists():
            print(f"warning: frames.json lists {f['file']}, which is not in {sb}")
            continue
        listed.add(p.name)
        sid = f.get("setup") or p.stem.split("-")[0]
        b = beats.get(f["beat"])
        if b is None:
            print(f"warning: {f['file']}: unknown beat {f['beat']}")
            continue
        T = b["start"] + float(f.get("t", 0))
        when = [f"{f['beat']} {T:.1f}s"] + [f"{a['beat']} {beats[a['beat']]['start'] + float(a.get('t', 0)):.1f}s"
                                             for a in f.get("also", []) if a.get("beat") in beats]
        tag = p.stem[len(sid):].lstrip("-")
        label = sid + (f" ({tag})" if tag else "")
        setup_beats = "+".join(shots.get(sid, {}).get("beats", []))
        rows.append((T, i, p, label, " / ".join(when), f"{sid}: {setup_beats}" if setup_beats else ""))
    n = len(rows)
    for s in data["shots"]:  # frames the manifest misses: at their shot's first beat
        first = min((beats[b]["start"] for b in s["beats"] if b in beats), default=0.0)
        for p in shot_frames(sb, s["id"]):
            if p.name in listed:
                continue
            print(f"warning: {p.name} is not in frames.json; placed at {s['id']}'s first beat")
            tag = p.stem[len(s["id"]):].lstrip("-")
            rows.append((first, n, p, s["id"] + (f" ({tag})" if tag else ""), "(not in frames.json)", f"{s['id']}: " + "+".join(s["beats"])))
            n += 1
    rows.sort(key=lambda r: (r[0], r[1]))
    return [r[2:] for r in rows]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ep")
    ap.add_argument("--cols", type=int, default=7)
    ap.add_argument("--tile", type=int, default=270, help="tile width in px (9:16)")
    ap.add_argument("--out")
    ap.add_argument("--prefix", default="Ep", help='episode word in the title, e.g. "Part"')
    a = ap.parse_args()
    ep = Path(a.ep)
    sb = ep / "storyboard"
    data = json.loads((ep / "beats.json").read_text())
    beats = {b["id"]: b for b in data["beats"]}
    man_path = sb / "frames.json"
    man = json.loads(man_path.read_text()) if man_path.exists() else None

    tiles = []
    if man is not None:
        tiles = story_tiles(data, beats, sb, man)
    else:
        for s in data["shots"]:
            spans = []  # merged time ranges of the shot's beats (a shot can return later, e.g. a flash-forward)
            for b in sorted((beats[b] for b in s["beats"] if b in beats), key=lambda b: b["start"]):
                if spans and abs(b["start"] - spans[-1][1]) < 0.05:
                    spans[-1][1] = b["end"]
                else:
                    spans.append([b["start"], b["end"]])
            when = " + ".join(f"{a:.1f}-{z:.1f}" for a, z in spans) + "s" if spans else ""
            frames = shot_frames(sb, s["id"])
            for p in frames:
                tag = p.stem[len(s["id"]):].lstrip("-")
                label = s["id"] + (f" ({tag})" if tag else "")
                tiles.append((p, label, when))

    tw = a.tile
    th = tw * 16 // 9
    lab = 46 if man is None else 70
    pad = 10
    cols = a.cols
    rows = -(-len(tiles) // cols)
    W = cols * tw + (cols + 1) * pad
    H = 90 + rows * (th + lab) + (rows + 1) * pad
    sheet = Image.new("RGB", (W, H), (16, 16, 20))
    d = ImageDraw.Draw(sheet)
    title = f"{data.get('series', '')} - {a.prefix} {data.get('episode', '')} \"{data.get('title', '')}\" - 3D storyboard mockup (not AI output)"
    if man is not None:
        title += " - story order"
    d.text((pad + 4, 28), title, fill=(235, 235, 235), font=font(30))
    f1, f2 = font(22), font(17)
    for i, (p, label, when, *more) in enumerate(tiles):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = 90 + pad + r * (th + lab + pad)
        im = Image.open(p).convert("RGB").resize((tw, th), Image.LANCZOS)
        sheet.paste(im, (x, y))
        d.text((x + 2, y + th + 4), label, fill=(255, 190, 60), font=f1)
        if when:  # shrink a long time label (a shot used in several beats) so it never runs into the next tile
            fw = f2
            for size in (17, 15, 13, 12, 11):
                fw = font(size)
                if d.textlength(when, font=fw) <= tw - 4:
                    break
            d.text((x + 2, y + th + 27), when, fill=(235, 235, 240) if more else (170, 170, 180), font=fw)
        if more and more[0]:  # story order: the setup and all its beats
            fs = font(14)
            for size in (14, 13, 12, 11):
                fs = font(size)
                if d.textlength(more[0], font=fs) <= tw - 4:
                    break
            d.text((x + 2, y + th + 48), more[0], fill=(150, 150, 165), font=fs)
    out = Path(a.out) if a.out else sb / "contact-sheet.jpg"
    sheet.save(out, quality=88)
    print(out, f"{len(tiles)} frames")


if __name__ == "__main__":
    main()
