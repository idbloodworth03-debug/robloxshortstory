#!/usr/bin/env python3
"""Part 2's per-beat storyboard sheet: one tile per beat B01-B20 with the still(s) on screen in that beat, the beat id,
its time in the episode and its spoken line (speaker coloured like the captions: Milo narrating white, Brody green, the
copy purple italic). A beat with a cut gets a double tile, its two stills in story order with a cut marker between them.

    .venv/bin/python series/dont-open-the-door/ep02/src/beat_sheet.py      ->  storyboard/beat-sheet.jpg

Reads beats.json (times, lines, speakers, each beat's shots) and storyboard/frames.json ("beat_sheet": per beat, the
stills and their spans in the beat). The stills are local three.js storyboard mockups (tools/storyboard), not AI output.
The layout differs from sheets.py's sheet() (which reads frames from the picture master and clips each label to two
lines): it takes the stills from disk and wraps the full line. It shares sheets.py's label font and colours.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sheets import LABEL_FONT  # noqa: E402  (Inter ExtraBold, as on the other Part 2 sheets)

EP = Path(__file__).resolve().parents[1]
SB = EP / 'storyboard'
FONT_DIR = Path(LABEL_FONT).parent
SW, SH = 300, 533            # one still (9:16)
COLS = 6                     # still slots per row (a beat with a cut takes two)
GAP, PADX, MARGIN = 26, 9, 30
TITLE_H, HEAD_H, SUB_H, SPK_H, LINE_H, MAX_LINES = 112, 40, 28, 26, 27, 3
TILE_H = HEAD_H + SH + SUB_H + SPK_H + MAX_LINES * LINE_H + 14
BG, PANEL = (24, 24, 28), (38, 39, 46)
SPEAKER = {  # label, colour, italic (the caption colours: Brody green, every copy line purple italic)
    'NARRATOR': ('MILO (narrating)', (240, 240, 240), False),
    'BRODY': ('BRODY', (120, 232, 120), False),
    'GUEST-MILO': ("THE COPY, in Milo's exact voice", (196, 160, 255), True),
    'GUEST-BRODY': ("THE COPY, in Brody's exact voice", (196, 160, 255), True),
}


def font(name, size):
    return ImageFont.truetype(str(FONT_DIR / name), size)


def wrap(d, text, f, width):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= width or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    return lines + ([cur] if cur else [])


def fmt(t):
    return f'{t:.2f}'.rstrip('0').rstrip('.') if t else '0'


def main():
    beats = json.loads((EP / 'beats.json').read_text())
    man = json.loads((SB / 'frames.json').read_text())
    B = {b['id']: b for b in beats['beats']}
    rows_in = man['beat_sheet']
    ids = [r['beat'] for r in rows_in]
    assert ids == [b['id'] for b in beats['beats']], f'beat_sheet must list every beat in order: {ids}'
    known = {f['file']: f.get('setup') or f['file'].split('-')[0].split('.')[0] for f in man['frames']}

    # layout: tiles fill rows of COLS slots, in story order; a double tile never splits across rows
    tiles, r, c = [], 0, 0
    for row in rows_in:
        n = len(row['frames'])
        if c + n > COLS:
            r, c = r + 1, 0
        tiles.append((row, r, c))
        c += n
    nrows = r + 1
    W = 2 * MARGIN + COLS * SW + (COLS - 1) * GAP
    H = TITLE_H + nrows * (TILE_H + GAP) + MARGIN
    sheet = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(sheet)
    f_title, f_sub = font('Inter-ExtraBold.otf', 31), font('Inter-Regular.otf', 20)
    f_beat, f_time = font('Inter-ExtraBold.otf', 27), font('Inter-Medium.otf', 19)
    f_slot, f_spk = font('Inter-Bold.otf', 17), font('Inter-ExtraBold.otf', 16)
    f_line, f_line_i = font('Inter-SemiBold.otf', 21), font('Inter-SemiBoldItalic.otf', 21)
    d.text((MARGIN, 24), f"{beats['series']} - Part {beats['episode']} \"{beats['title']}\" (story v{beats.get('story_version', 1)}) - beat sheet",
           font=f_title, fill=(255, 255, 255))
    d.text((MARGIN, 68), 'Each tile: the beat, its time in the episode, the still(s) on screen during it (two stills = a cut inside the beat, '
           'with each one\'s span in the beat), and its spoken line. Local 3D storyboard mockups, not AI output.', font=f_sub, fill=(190, 190, 200))

    warnings = []
    for row, r, c in tiles:
        b = B[row['beat']]
        dur = b['end'] - b['start']
        x0 = MARGIN + c * (SW + GAP)
        y0 = TITLE_H + r * (TILE_H + GAP)
        n = len(row['frames'])
        tw = n * SW + (n - 1) * GAP
        d.rounded_rectangle((x0 - PADX, y0 - 6, x0 + tw + PADX, y0 + TILE_H), 12, fill=PANEL)
        # header: beat id + time
        d.text((x0, y0 + 2), b['id'], font=f_beat, fill=(255, 230, 0))
        bw = d.textlength(b['id'], font=f_beat)
        d.text((x0 + bw + 12, y0 + 9), f"{b['start']:.2f}-{b['end']:.2f} s  ({dur:.2f} s)", font=f_time, fill=(200, 200, 210))
        # the stills, in story order, each with its span in the beat
        setups = []
        for k, fr in enumerate(row['frames']):
            p = SB / fr['file']
            sx, sy = x0 + k * (SW + GAP), y0 + HEAD_H
            if not p.exists():
                warnings.append(f"{row['beat']}: {fr['file']} is missing")
                d.rectangle((sx, sy, sx + SW, sy + SH), outline=(255, 60, 60), width=3)
                continue
            if fr['file'] not in known:
                warnings.append(f"{row['beat']}: {fr['file']} is not in frames.json's frame list")
            sid = known.get(fr['file'], p.stem.split('-')[0])
            setups.append(sid)
            sheet.paste(Image.open(p).convert('RGB').resize((SW, SH), Image.LANCZOS), (sx, sy))
            to = fr.get('to', dur)
            tag = p.stem[len(sid):].lstrip('-')
            span = f"{fmt(fr['from'])}-{fmt(to)} s" if (fr['from'] or 'to' in fr) else 'the whole beat'
            if 'black_to' in fr:
                span += f", black to {fmt(fr['black_to'])}"
            d.text((sx + 1, sy + SH + 5), sid + (f' ({tag})' if tag else ''), font=f_slot, fill=(255, 190, 60))
            sw_ = d.textlength(sid + (f' ({tag})' if tag else '') + '  ', font=f_slot)
            d.text((sx + 1 + sw_, sy + SH + 5), span, font=f_slot, fill=(205, 205, 215))
            if k:  # the cut marker between two stills
                mx, my = sx - GAP / 2, sy + SH / 2
                d.polygon([(mx - 7, my - 11), (mx + 8, my), (mx - 7, my + 11)], fill=(255, 255, 255))
                d.text((mx, my + 26), 'cut', font=f_spk, fill=(255, 255, 255), anchor='mm')
        dedup = [s for i, s in enumerate(setups) if s not in setups[:i]]
        if dedup != b['shots']:
            warnings.append(f"{row['beat']}: stills show {dedup}, beats.json lists {b['shots']}")
        # the speaker and the spoken line
        label, col, ital = SPEAKER.get(b.get('voice'), (b.get('voice') or '?', (240, 240, 240), False))
        ly = y0 + HEAD_H + SH + SUB_H
        d.text((x0 + 1, ly), label, font=f_spk, fill=col)
        fl = f_line_i if ital else f_line
        lines = wrap(d, f"“{b['narration']}”", fl, tw - 4)
        if len(lines) > MAX_LINES:
            warnings.append(f"{row['beat']}: the line needs {len(lines)} lines")
        for i, t in enumerate(lines[:MAX_LINES]):
            d.text((x0 + 1, ly + SPK_H + i * LINE_H), t, font=fl, fill=col)

    # the key in the empty end of the last row
    used = tiles[-1][2] + len(tiles[-1][0]['frames'])
    if used < COLS:
        kx, ky = MARGIN + used * (SW + GAP) + 10, TITLE_H + (nrows - 1) * (TILE_H + GAP) + 10
        d.text((kx, ky), 'Key', font=f_beat, fill=(255, 255, 255))
        yy = ky + 48
        for k in ('NARRATOR', 'BRODY', 'GUEST-MILO'):
            lab, col, ital = SPEAKER[k]
            if k == 'GUEST-MILO':
                lab = "THE COPY: the thing, in Milo's or Brody's exact voice (italic)"
            d.text((kx, yy), lab, font=f_line_i if ital else f_line, fill=col)
            yy += 34
        yy += 14
        for t in ['Times under each still: its span inside the beat, in seconds.',
                  'A white arrow between two stills: a hard cut inside the beat.',
                  'B06 is one take: S05 pans from the front door to the open closet;',
                  '   the still is the frame on "switched doors".',
                  'B17 has no still of its own: S11 holds on from B15 (the push goes on).',
                  'Every still is a local three.js storyboard mockup (step 3, the look):',
                  '   no captions, rule strips, clocks or other edit overlays yet.']:
            d.text((kx, yy), t, font=f_time, fill=(205, 205, 215))
            yy += 30
    out = SB / 'beat-sheet.jpg'
    sheet.save(out, quality=88)
    for w in warnings:
        print('warning:', w)
    print(f'wrote {out} ({len(tiles)} beats, {sum(len(t[0]["frames"]) for t in tiles)} stills, {W}x{H})')


if __name__ == '__main__':
    sys.exit(main())
