#!/usr/bin/env python3
"""Part 4 ("Never Dark", story v2), step 3: the two review sheets made from the storyboard stills.

  storyboard/beat-sheet.jpg    one tile per beat B01-B18: the still(s) on screen during the beat (one per timeline
                               segment in beats.json, in story order; a white arrow between two stills = a hard cut
                               inside the beat, SAME SHOT = a later moment of the same shot with no cut; a black slot =
                               B16's cut to black), each still's span in the beat under it, then the beat id, its
                               measured time in the episode and its spoken lines, EACH SENTENCE coloured by its speaker
                               like the captions (Milo narrating white, Brody green, the driver's voice purple italic:
                               it, a copy of last night's driver)
  storyboard/phone-check.jpg   every still of every setup, shrunk to 360x640 and shown at 1:1, the size it has on a phone,
                               in story order; labels sit outside the frames. Gutter ticks beside each frame mark the
                               caption band (y 1150-1270 of 1920) and the top overlay zone (y < 330); ticks under it
                               mark the side UI columns (x < 60 and x > 960 of 1080)

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/beat_sheet.py

Reads beats.json (times, lines, speakers, segments, shots, light) and storyboard/frames.json ("frames": each still's
beat and time; "beat_sheet": per beat, the stills and their spans). Adapted from Part 3's src/beat_sheet.py (same
fonts, colours and tile idea). The stills are local three.js storyboard mockups (tools/storyboard), not AI output and
not final frames.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
SB = EP / 'storyboard'
FONT_DIR = Path('/usr/share/fonts/opentype/inter')
BG, PANEL = (24, 24, 28), (38, 39, 46)
YEL, WHITE, GREY, ORANGE = (255, 230, 0), (240, 240, 240), (200, 200, 210), (255, 190, 60)
SPEAKER = {  # label, colour, italic (the Part 4 caption colours)
    'NARRATOR': ('MILO (narrating)', (240, 240, 240), False),
    'BRODY': ('BRODY', (61, 255, 110), False),
    'GUEST-DRIVER': ("THE DRIVER'S VOICE (it, a copy)", (181, 140, 255), True),
}
SHORT = {'NARRATOR': 'MILO (narr.)', 'GUEST-DRIVER': "DRIVER'S VOICE (it)"}
ACTION = ('ACTION (no words)', (255, 150, 90))

# ---- beat sheet layout
SW, SH = 280, 498            # one still (9:16)
COLS = 8                     # still slots per row
GAP, PADX, MARGIN = 24, 9, 30
TITLE_H = 118
SLOT_H, HEAD_H, SPK_H, LINE_H, MAX_LINES = 26, 40, 26, 26, 5
TILE_H = SH + SLOT_H + HEAD_H + SPK_H + MAX_LINES * LINE_H + 16

# ---- phone check
PW, PH = 360, 640
CAPTION_BAND = (1150, 1270)  # of 1920
TOP_ZONE = 330               # the top overlay zone (rule strip, tally, clock) of 1920
SIDE_UI = (60, 960)          # of 1080: the platform's side columns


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


def wrap_runs(d, runs, width):
    """Wrap [(text, colour, font), ...] into lines of [(word, colour, font), ...] (each sentence keeps its speaker)."""
    words = [(w, col, f) for text, col, f in runs for w in text.split()]
    lines, cur, cw = [], [], 0.0
    for w, col, f in words:
        ww = d.textlength(w, font=f)
        sp = d.textlength(' ', font=f) if cur else 0
        if cw + sp + ww <= width or not cur:
            cur.append((w, col, f))
            cw += sp + ww
        else:
            lines.append(cur)
            cur, cw = [(w, col, f)], ww
    return lines + ([cur] if cur else [])


def fit(d, text, f, width):
    if d.textlength(text, font=f) <= width:
        return text
    while text and d.textlength(text + '...', font=f) > width:
        text = text[:-1]
    return text + '...'


def fmt(t):
    return f'{t:.3f}'.rstrip('0').rstrip('.') if t else '0'


def setup_of(name):
    return name.split('-')[0].split('.')[0]


def vtext(sheet, cx, cy, text, f, col):
    """Text turned 90 degrees, centred on (cx, cy): the SAME SHOT marker in the 24 px gap."""
    d0 = ImageDraw.Draw(sheet)
    w = int(d0.textlength(text, font=f)) + 4
    h = f.size + 6
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((2, 1), text, font=f, fill=col)
    im = im.rotate(90, expand=True)
    sheet.paste(im, (int(cx - im.width / 2), int(cy - im.height / 2)), im)


def beat_sheet(beats, man):
    B = {b['id']: b for b in beats['beats']}
    rows_in = man['beat_sheet']
    ids = [r['beat'] for r in rows_in]
    assert ids == [b['id'] for b in beats['beats']], f'beat_sheet must list every beat in order: {ids}'
    known = {f['file'] for f in man['frames']}
    # slots per beat: one per still, plus one for a cut to black
    slots = [sum(2 if 'black_to' in fr else 1 for fr in row['frames']) for row in rows_in]
    tiles, r, c = [], 0, 0
    for row, n in zip(rows_in, slots):
        assert n <= COLS, f"{row['beat']}: {n} stills > {COLS} slots"
        if c + n > COLS:
            r, c = r + 1, 0
        tiles.append((row, n, r, c))
        c += n
    nrows = r + 1
    W = 2 * MARGIN + COLS * SW + (COLS - 1) * GAP
    H = TITLE_H + nrows * (TILE_H + GAP) + MARGIN
    sheet = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(sheet)
    f_title, f_sub = font('Inter-ExtraBold.otf', 33), font('Inter-Regular.otf', 20)
    f_beat, f_time = font('Inter-ExtraBold.otf', 28), font('Inter-Medium.otf', 19)
    f_slot, f_spk = font('Inter-Bold.otf', 16), font('Inter-ExtraBold.otf', 16)
    f_line, f_line_i, f_how = font('Inter-SemiBold.otf', 20), font('Inter-SemiBoldItalic.otf', 20), font('Inter-Medium.otf', 18)
    d.text((MARGIN, 22), f"{beats['series']} - Part {beats['episode']} \"{beats['title']}\" (story v{beats.get('story_version', 1)}) "
           f"- beat sheet, {beats['runtime']:.2f} s", font=f_title, fill=WHITE)
    d.text((MARGIN, 70), 'One tile per beat: the still(s) on screen during it (white arrow = a hard cut inside the beat; under each '
           'still its span in the beat), then the beat, its measured time and its spoken line. Local three.js storyboard '
           'mockups, not AI output.', font=f_sub, fill=(190, 190, 200))

    warnings = []
    for row, n, r, c in tiles:
        b = B[row['beat']]
        dur = b['end'] - b['start']
        x0 = MARGIN + c * (SW + GAP)
        y0 = TITLE_H + r * (TILE_H + GAP)
        tw = n * SW + (n - 1) * GAP
        d.rounded_rectangle((x0 - PADX, y0 - 8, x0 + tw + PADX, y0 + TILE_H), 12, fill=PANEL)
        setups, k = [], 0
        for fr in row['frames']:
            for black in ([False, True] if 'black_to' in fr else [False]):
                sx, sy = x0 + k * (SW + GAP), y0
                same = False
                if black:
                    a, z = fr['to'], fr['black_to']
                    d.rectangle((sx, sy, sx + SW, sy + SH), fill=(0, 0, 0), outline=(90, 90, 100), width=2)
                    d.text((sx + SW / 2, sy + SH / 2 - 30), 'BLACK', font=f_beat, fill=(150, 150, 160), anchor='mm')
                    d.text((sx + SW / 2, sy + SH / 2 + 8), f'{z - a:.1f} s: total silence,', font=f_slot,
                           fill=(150, 150, 160), anchor='mm')
                    d.text((sx + SW / 2, sy + SH / 2 + 30), 'the take never shown', font=f_slot,
                           fill=(150, 150, 160), anchor='mm')
                    d.text((sx + 1, sy + SH + 5), 'BLACK', font=f_slot, fill=ORANGE)
                    d.text((sx + 1 + d.textlength('BLACK  ', font=f_slot), sy + SH + 5), f'{fmt(a)}-{fmt(z)} s', font=f_slot, fill=GREY)
                else:
                    sid = setup_of(fr['file'])
                    p = SB / fr['file']
                    if not p.exists():
                        warnings.append(f"{row['beat']}: {fr['file']} is missing")
                        d.rectangle((sx, sy, sx + SW, sy + SH), outline=(255, 60, 60), width=3)
                    else:
                        sheet.paste(Image.open(p).convert('RGB').resize((SW, SH), Image.LANCZOS), (sx, sy))
                    if fr['file'] not in known:
                        warnings.append(f"{row['beat']}: {fr['file']} is not in frames.json's frame list")
                    setups.append(sid)
                    same = bool(fr.get('same_shot'))
                    tag = Path(fr['file']).stem[len(sid):].lstrip('-')
                    to = fr.get('to', dur)
                    span = f"{fmt(fr['from'])}-{fmt(to)} s" if (fr['from'] or 'to' in fr) else 'the whole beat'
                    name = sid + (f' ({tag})' if tag else '')
                    d.text((sx + 1, sy + SH + 5), name, font=f_slot, fill=ORANGE)
                    d.text((sx + 1 + d.textlength(name + '  ', font=f_slot), sy + SH + 5),
                           fit(d, span, f_slot, SW - d.textlength(name + '  ', font=f_slot)), font=f_slot, fill=GREY)
                if k:  # the marker between two stills: a cut, or the same shot carrying on
                    mx, my = sx - GAP / 2, sy + SH / 2
                    if same:
                        for yy in range(int(sy + 14), int(sy + SH - 14), 12):
                            d.line((mx, yy, mx, yy + 5), fill=(130, 130, 145), width=2)
                        d.rectangle((mx - 11, my - 52, mx + 11, my + 52), fill=PANEL)
                        vtext(sheet, mx, my, 'SAME SHOT', f_spk, (200, 200, 215))
                    else:
                        d.polygon([(mx - 7, my - 11), (mx + 8, my), (mx - 7, my + 11)], fill=WHITE)
                        d.text((mx, my + 26), 'cut', font=f_spk, fill=WHITE, anchor='mm')
                k += 1
        dedup = [s for i, s in enumerate(setups) if i == 0 or setups[i - 1] != s]
        if dedup != b['shots']:
            warnings.append(f"{row['beat']}: stills show {dedup}, beats.json lists {b['shots']}")
        # the beat, its measured time, its line
        hy = y0 + SH + SLOT_H + 6
        d.text((x0, hy), b['id'], font=f_beat, fill=YEL)
        bw = d.textlength(b['id'], font=f_beat)
        d.text((x0 + bw + 10, hy + 8), fit(d, f"{b['start']:.2f}-{b['end']:.2f} s ({dur:.2f} s)", f_time, tw - bw - 10),
               font=f_time, fill=GREY)
        ly = hy + HEAD_H
        if b.get('narration'):
            # each sentence in its speaker's colour (the audio clips say who says what)
            clips = (b.get('audio') or {}).get('clips') or [{'text': b['narration'], 'speaker': b.get('voice')}]
            runs = []
            for c_ in clips:
                _, col, it = SPEAKER.get(c_['speaker'], (c_['speaker'], WHITE, False))
                runs.append((c_['text'], col, f_line_i if it else f_line))
            runs[0] = ('“' + runs[0][0],) + runs[0][1:]
            runs[-1] = (runs[-1][0] + '”',) + runs[-1][1:]
            spk = [c_['speaker'] for c_ in clips]
            spk = [x for i, x in enumerate(spk) if x not in spk[:i]]
            lx = x0 + 1
            for i, k_ in enumerate(spk):
                label, col, _ = SPEAKER.get(k_, (k_ or '?', WHITE, False))
                if len(spk) > 1:
                    label = SHORT.get(k_, label)
                part = label + (' + ' if i < len(spk) - 1 else '')
                d.text((lx, ly), fit(d, part, f_spk, max(10, x0 + tw - lx)), font=f_spk, fill=col)
                lx += d.textlength(part, font=f_spk)
            lines = wrap_runs(d, runs, tw - 4)
        else:
            d.text((x0 + 1, ly), ACTION[0], font=f_spk, fill=ACTION[1])
            lines = [[(w, (215, 215, 225), f_how) for w in ln.split()] for ln in wrap(d, row.get('how', ''), f_how, tw - 4)]
        if len(lines) > MAX_LINES:
            warnings.append(f"{row['beat']}: the text needs {len(lines)} lines")
            lines = lines[:MAX_LINES - 1] + [lines[MAX_LINES - 1] + [('...', WHITE, f_line)]]
        for i, ln in enumerate(lines):
            xx = x0 + 1
            for w, col, f in ln:
                d.text((xx, ly + SPK_H + i * LINE_H), w, font=f, fill=col)
                xx += d.textlength(w + ' ', font=f)

    # the key in the empty end of the last row
    row, n, r, c = tiles[-1]
    used = c + n
    if used < COLS:
        kx, ky = MARGIN + used * (SW + GAP) + 16, TITLE_H + (nrows - 1) * (TILE_H + GAP) + 6
        d.text((kx, ky), 'Key', font=f_beat, fill=WHITE)
        yy = ky + 46
        for k_ in ('NARRATOR', 'BRODY', 'GUEST-DRIVER'):
            lab, col, it = SPEAKER[k_]
            d.text((kx, yy), lab, font=f_line_i if it else f_line, fill=col)
            yy += 32
        yy += 14
        for t in ['Each sentence is coloured by its speaker, as in the captions (the driver\'s voice in italics: it, copying',
                  "   last night's driver from the dark).",
                  'Each still is the frame on screen in that part of the beat (its timeline segment in beats.json);',
                  '   under it, the setup, its tag and its span inside the beat in seconds.',
                  'White arrow: a hard cut inside the beat (cuts on a word sit on its measured start).',
                  'SAME SHOT: a later moment of the same shot, no cut. Black slot: B16\'s hard cut to black, 1.0 s.',
                  "It is off screen from the cut on 'One' (30.43 s). Movement inside a shot (the head turn, the push-ins,",
                  '   the door swinging) is in the contact sheet, which shows every still in story order.',
                  "B18 holds S15's last frame under the end card. The runtime is the measured voice track.",
                  'Step 3 look: no captions, rule strip, clock, tally or end card yet.']:
            d.text((kx, yy), t, font=f_time, fill=(205, 205, 215))
            yy += 29
    out = SB / 'beat-sheet.jpg'
    sheet.save(out, quality=88)
    print(f'wrote {out.relative_to(EP)} ({len(tiles)} beats, {sum(t[1] for t in tiles)} slots, {W}x{H}, {out.stat().st_size / 1e6:.2f} MB)')
    return warnings


def place(b, sid):
    """Where the still is: its part of the beat's location (a two-shot beat names both places, split by ';')."""
    parts = [x.strip() for x in (b.get('location') or '').split(' (')[0].split(';')]
    shots = b.get('shots', [])
    loc = parts[shots.index(sid)] if len(parts) == len(shots) and sid in shots else parts[0]
    loc = loc[0].lower() + loc[1:] if loc else ''
    return loc[4:] if loc.startswith('the ') else loc


def phone_check(beats, man):
    B = {b['id']: b for b in beats['beats']}
    F = man['frames']
    on_disk = {p.name for p in SB.glob('S[0-9][0-9]*.png')}
    listed = {f['file'] for f in F}
    missing = sorted(on_disk - listed)
    assert not missing, f'stills not in frames.json: {missing}'
    items = sorted(range(len(F)), key=lambda i: (B[F[i]['beat']]['start'] + F[i]['t'], i))
    cols, gx, lab, top, margin = 8, 30, 58, 112, 26
    rows = -(-len(items) // cols)
    rh = PH + lab + 34
    W = 2 * margin + cols * PW + (cols - 1) * gx
    H = top + rows * rh + margin
    sh = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(sh)
    ft, fsub = font('Inter-ExtraBold.otf', 30), font('Inter-Regular.otf', 19)
    f1, f2 = font('Inter-Bold.otf', 17), font('Inter-Medium.otf', 15)
    d.text((margin, 18), f"{beats['series']} - Part {beats['episode']} \"{beats['title']}\" - phone check: every setup's key "
           f"frames, {len(items)} stills at 360x640 (1:1, phone size)", font=ft, fill=WHITE)
    d.text((margin, 64), "Story order. Local three.js storyboard mockups, not AI output; no captions or overlays yet. Gutter ticks: "
           "light = the caption band (y 1150-1270 of 1920), dark = the top overlay zone (y < 330). Ticks under each frame: "
           "the side UI columns (x < 60, x > 960 of 1080).", font=fsub, fill=(190, 190, 200))
    cy0, cy1 = (v * PH / 1920 for v in CAPTION_BAND)
    ty1 = TOP_ZONE * PH / 1920
    ux0, ux1 = (v * PW / 1080 for v in SIDE_UI)
    for n, i in enumerate(items):
        r, c = divmod(n, cols)
        x = margin + c * (PW + gx)
        y = top + r * rh
        f = F[i]
        m = f['file']
        b = B[f['beat']]
        sid = setup_of(m)
        tag = Path(m).stem[len(sid):].lstrip('-')
        name = sid + (f' ({tag})' if tag else '')
        T = b['start'] + f['t']
        d.text((x, y), name, font=f1, fill=ORANGE)
        nx = x + d.textlength(name + '  ', font=f1)
        d.text((nx, y + 1), fit(d, f"{f['beat']} {T:.1f} s, {place(b, sid)}", f2, x + PW - nx), font=f2, fill=GREY)
        d.text((x, y + 24), fit(d, f.get('what', ''), f2, PW), font=f2, fill=(160, 160, 172))
        im = Image.open(SB / m).convert('RGB').resize((PW, PH), Image.LANCZOS)
        fy = y + lab - 6
        sh.paste(im, (x, fy))
        for xx in (x - 9, x + PW + 3):  # gutter ticks: the caption band, the top overlay zone
            d.rectangle((xx, fy + cy0, xx + 5, fy + cy1), fill=(150, 150, 165))
            d.rectangle((xx, fy, xx + 5, fy + ty1), fill=(85, 85, 100))
        for a, z in ((0, ux0), (ux1, PW)):  # under the frame: the side UI columns
            d.rectangle((x + a, fy + PH + 3, x + z, fy + PH + 8), fill=(85, 85, 100))
    out = SB / 'phone-check.jpg'
    sh.save(out, quality=90)
    print(f'wrote {out.relative_to(EP)} ({len(items)} stills, {W}x{H}, {out.stat().st_size / 1e6:.2f} MB)')


def main():
    beats = json.loads((EP / 'beats.json').read_text())
    man = json.loads((SB / 'frames.json').read_text())
    warnings = beat_sheet(beats, man)
    phone_check(beats, man)
    for w in warnings:
        print('warning:', w)
    return 1 if warnings else 0


if __name__ == '__main__':
    sys.exit(main())
