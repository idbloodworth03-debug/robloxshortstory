#!/usr/bin/env python3
"""Contact sheet of an episode's storyboard frames, in shot order, labelled with shot id and time.

usage: python3 tools/storyboard/contact_sheet.py series/dont-open-the-door/ep01 [--cols 7] [--out path]
Reads <ep>/beats.json for shot order/timing and <ep>/storyboard/<SHOT>[-tag].png for frames.
Writes <ep>/storyboard/contact-sheet.jpg (and prints the path).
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

    tiles = []
    for s in data["shots"]:
        spans = []  # merged time ranges of the shot's beats (a shot can return later, e.g. a flash-forward)
        for b in sorted((beats[b] for b in s["beats"] if b in beats), key=lambda b: b["start"]):
            if spans and abs(b["start"] - spans[-1][1]) < 0.05:
                spans[-1][1] = b["end"]
            else:
                spans.append([b["start"], b["end"]])
        when = " + ".join(f"{a:.1f}-{z:.1f}" for a, z in spans) + "s" if spans else ""
        frames = sorted(sb.glob(f"{s['id']}.png")) + sorted(p for p in sb.glob(f"{s['id']}-*.png"))
        for p in frames:
            tag = p.stem[len(s["id"]):].lstrip("-")
            label = s["id"] + (f" ({tag})" if tag else "")
            tiles.append((p, label, when))

    tw = a.tile
    th = tw * 16 // 9
    lab = 46
    pad = 10
    cols = a.cols
    rows = -(-len(tiles) // cols)
    W = cols * tw + (cols + 1) * pad
    H = 90 + rows * (th + lab) + (rows + 1) * pad
    sheet = Image.new("RGB", (W, H), (16, 16, 20))
    d = ImageDraw.Draw(sheet)
    title = f"{data.get('series', '')} - {a.prefix} {data.get('episode', '')} \"{data.get('title', '')}\" - 3D storyboard mockup (not AI output)"
    d.text((pad + 4, 28), title, fill=(235, 235, 235), font=font(30))
    f1, f2 = font(22), font(17)
    for i, (p, label, when) in enumerate(tiles):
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
            d.text((x + 2, y + th + 27), when, fill=(170, 170, 180), font=fw)
    out = Path(a.out) if a.out else sb / "contact-sheet.jpg"
    sheet.save(out, quality=88)
    print(out, f"{len(tiles)} frames")


if __name__ == "__main__":
    main()
