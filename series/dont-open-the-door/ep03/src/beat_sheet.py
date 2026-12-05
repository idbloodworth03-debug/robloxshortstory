#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v3), step 3: the two review sheets made from the storyboard stills.

  storyboard/beat-sheet.jpg    one tile per beat B01-B19: the still(s) on screen during the beat (one per timeline
                               segment in beats.json, in story order; a white arrow between two stills = a hard cut
                               inside the beat; a black slot = the one cut to black), each still's span in the beat
                               under it (a 'variant' framing shows its own still once step 4 has rendered it,
                               outlined: B17's fix-6 close S19-close.png), then the beat id, its measured time in
                               the episode and its spoken lines, EACH SENTENCE coloured by its speaker like the
                               captions (Milo narrating white, Brody green; Milo out loud pale blue here, to tell him
                               apart: his caption is white in quote marks with the OUT LOUD tag; story v3 mixes
                               speakers inside a beat); ACTION for a wordless beat, with what happens in it. Story
                               v3 marks: a 'new_stills' moment (no still yet, to render from the animated segment)
                               is a banner on its span's still; a 'stand_in' span (S05d) is outlined and labelled
  storyboard/phone-check.jpg   every still with the monster in frame (MONSTER below, plus S08's empty doorway), shrunk
                               to 360x640 and shown at 1:1, the size it has on a phone, in story order; labels sit
                               outside the frames. Gutter ticks beside each frame mark the caption band (y 1150-1270
                               of 1920) that faces, hands and clues keep out of

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/beat_sheet.py

Reads beats.json (times, lines, speakers, segments, shots, light) and storyboard/frames.json ("frames": each still's
beat and time; "beat_sheet": per beat, the stills and their spans). Adapted from Part 2's src/beat_sheet.py (same
fonts, colours and tile idea; here the stills sit on top and the words under them, and a beat may hold up to 8 stills).
The stills are local three.js storyboard mockups (tools/storyboard), not AI output and not final frames.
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
SPEAKER = {  # label, colour (the caption colours: narrator white, Brody green; Milo out loud pale blue, on this sheet only)
    'NARRATOR': ('MILO (narrating)', (240, 240, 240)),
    'BRODY': ('BRODY', (120, 232, 120)),
    'MILO': ('MILO, OUT LOUD (his own voice, where he stands)', (170, 215, 255)),
}
ACTION = ('ACTION (no words)', (255, 150, 90))
LIGHT = {'dark': 'dark', 'dawn': 'dawn', 'daylight': 'day', 'sunset strip': 'sunset strip', 'beam': 'flashlight beam'}

# ---- beat sheet layout
SW, SH = 280, 498            # one still (9:16)
COLS = 8                     # still slots per row (a beat with n stills takes n; B15 takes 7)
GAP, PADX, MARGIN = 24, 9, 30
TITLE_H = 118
SLOT_H, HEAD_H, SPK_H, LINE_H, MAX_LINES = 26, 40, 26, 26, 5
TILE_H = SH + SLOT_H + HEAD_H + SPK_H + MAX_LINES * LINE_H + 16

# ---- phone check: the stills with the monster in frame (S08-b16/-end: the doorway it left, empty in the beam; story v3
#      adds S13-leave and S05-b14, both rendered from the animation; S14-sundown and S16-slot have it out of frame / dark)
MONSTER = ['S02.png', 'S02-end.png', 'S02-b03.png', 'S04.png', 'S05.png', 'S05-end.png', 'S07.png', 'S07-end.png',
           'S05-b06.png', 'S08.png', 'S09.png', 'S09-end.png', 'S09-punch.png', 'S10.png', 'S10-end.png', 'S11.png',
           'S11-end.png', 'S12.png', 'S12-blink.png', 'S13.png', 'S13-back.png', 'S13-end.png', 'S13-leave.png',
           'S10-blink.png', 'S05-b14.png', 'S15.png', 'S15-end.png', 'S05-b15.png', 'S08-b16.png', 'S08-b16-end.png',
           'S19.png', 'S19-close.png', 'S19-b18.png', 'S19-end.png']
PW, PH = 360, 640
CAPTION_BAND = (1150, 1270)  # of 1920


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


def wrap_runs(d, runs, f, width):
    """Wrap [(text, colour), ...] into lines of [(word, colour), ...] (each sentence keeps its speaker's colour)."""
    words = [(w, col) for text, col in runs for w in text.split()]
    lines, cur = [], []
    for w, col in words:
        t = ' '.join(x for x, _ in cur + [(w, col)])
        if d.textlength(t, font=f) <= width or not cur:
            cur.append((w, col))
        else:
            lines.append(cur)
            cur = [(w, col)]
    return lines + ([cur] if cur else [])


def fit(d, text, f, width):
    if d.textlength(text, font=f) <= width:
        return text
    while text and d.textlength(text + '...', font=f) > width:
        text = text[:-1]
    return text + '...'


def fmt(t):
    return f'{t:.2f}'.rstrip('0').rstrip('.') if t else '0'


def setup_of(name):
    return name.split('-')[0].split('.')[0]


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
    f_line, f_how = font('Inter-SemiBold.otf', 20), font('Inter-Medium.otf', 18)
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
                if black:
                    a, z = fr['to'], fr['black_to']
                    d.rectangle((sx, sy, sx + SW, sy + SH), fill=(0, 0, 0), outline=(90, 90, 100), width=2)
                    d.text((sx + SW / 2, sy + SH / 2 - 16), 'BLACK', font=f_beat, fill=(150, 150, 160), anchor='mm')
                    d.text((sx + SW / 2, sy + SH / 2 + 18), f'{z - a:.1f} s: it switches doors, unseen', font=f_slot,
                           fill=(150, 150, 160), anchor='mm')
                    d.text((sx + 1, sy + SH + 5), 'BLACK', font=f_slot, fill=ORANGE)
                    d.text((sx + 1 + d.textlength('BLACK  ', font=f_slot), sy + SH + 5), f'{fmt(a)}-{fmt(z)} s', font=f_slot, fill=GREY)
                    label_cut = 'to black'
                else:
                    sid = setup_of(fr['file'])
                    # a 'variant' (a second framing of the setup, e.g. fix 6's close) shows its own still once step 4 has
                    # rendered one (<setup>-<variant>.png, listed in frames.json); until then the setup's still, marked
                    vfile = f"{sid}-{fr['variant']}.png" if fr.get('variant') else None
                    has_variant = bool(vfile and vfile in known and (SB / vfile).exists())
                    p = SB / (vfile if has_variant else fr['file'])
                    if not p.exists():
                        warnings.append(f"{row['beat']}: {fr['file']} is missing")
                        d.rectangle((sx, sy, sx + SW, sy + SH), outline=(255, 60, 60), width=3)
                    else:
                        sheet.paste(Image.open(p).convert('RGB').resize((SW, SH), Image.LANCZOS), (sx, sy))
                    if fr['file'] not in known:
                        warnings.append(f"{row['beat']}: {fr['file']} is not in frames.json's frame list")
                    setups.append(sid)
                    tag = fr.get('variant') or Path(fr['file']).stem[len(sid):].lstrip('-')
                    if has_variant:  # the variant's own still: outlined, its fix named in the tag
                        d.rectangle((sx, sy, sx + SW, sy + SH), outline=ORANGE, width=3)
                        fx = (fr.get('note') or '').split(':')[0]
                        tag = fr['variant'] + (f', {fx}' if fx else '')
                    elif fr.get('variant'):  # a second framing with no still of its own yet: the setup's still, marked
                        d.rectangle((sx, sy, sx + SW, sy + SH), outline=ORANGE, width=3)
                        d.rectangle((sx + 3, sy + SH / 2 - 52, sx + SW - 3, sy + SH / 2 + 52), fill=(0, 0, 0))
                        fx = (fr.get('note') or '').split(':')[0]
                        for i, (txt, f_, col) in enumerate(((fr['variant'].upper() + (f' ({fx})' if fx else ''), f_beat, ORANGE),
                                                            (f'no still yet: this is {sid} wide,', f_slot, GREY),
                                                            ('a tighter 3D lens in step 4', f_slot, GREY))):
                            d.text((sx + SW / 2, sy + SH / 2 - 30 + i * 28 + (6 if i else 0)), txt, font=f_, fill=col, anchor='mm')
                    if fr.get('stand_in'):  # story v3: a new appearance with no still of its own yet (S05d)
                        d.rectangle((sx, sy, sx + SW, sy + SH), outline=ORANGE, width=3)
                        d.rectangle((sx + 3, sy + 6, sx + SW - 3, sy + 62), fill=(0, 0, 0))
                        d.text((sx + SW / 2, sy + 22), 'NEW SEGMENT (v3)', font=f_spk, fill=ORANGE, anchor='mm')
                        d.text((sx + SW / 2, sy + 46), f"stand-in: {Path(fr['file']).stem}", font=f_slot, fill=GREY, anchor='mm')
                        tag = 'new, at sunset'
                    for i_, ns in enumerate(fr.get('new_stills', [])):  # story v3: a new moment, its still to render
                        by = sy + SH - 58 - i_ * 60
                        d.rectangle((sx + 3, by, sx + SW - 3, by + 54), fill=(0, 0, 0))
                        d.text((sx + 10, by + 6), f"+ NEW STILL {Path(ns['file']).stem} @ {fmt(ns['t'])} s", font=f_slot, fill=ORANGE)
                        d.text((sx + 10, by + 29), fit(d, ns['what'], f_slot, SW - 20), font=f_slot, fill=GREY)
                    to = fr.get('to', dur)
                    span = f"{fmt(fr['from'])}-{fmt(to)} s" if (fr['from'] or 'to' in fr) else 'the whole beat'
                    name = sid + (f' ({tag})' if tag else '')
                    d.text((sx + 1, sy + SH + 5), name, font=f_slot, fill=ORANGE)
                    d.text((sx + 1 + d.textlength(name + '  ', font=f_slot), sy + SH + 5), span, font=f_slot, fill=GREY)
                    label_cut = 'cut'
                if k:  # the cut marker between two stills
                    mx, my = sx - GAP / 2, sy + SH / 2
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
            # each sentence in its speaker's colour (story v3 mixes speakers in a beat: the audio clips say who says what)
            clips = (b.get('audio') or {}).get('clips') or [{'text': b['narration'], 'speaker': b.get('voice')}]
            runs = [(c['text'], SPEAKER.get(c['speaker'], (c['speaker'], WHITE))[1]) for c in clips]
            runs[0] = ('“' + runs[0][0], runs[0][1])
            runs[-1] = (runs[-1][0] + '”', runs[-1][1])
            spk = [c['speaker'] for c in clips]
            spk = [x for i, x in enumerate(spk) if x not in spk[:i]]
            lx = x0 + 1
            for i, k_ in enumerate(spk):
                label, col = SPEAKER.get(k_, (k_ or '?', WHITE))
                if len(spk) > 1:
                    label = {'NARRATOR': 'MILO (narr.)', 'MILO': 'MILO, OUT LOUD'}.get(k_, label)
                part = label + (' + ' if i < len(spk) - 1 else '')
                d.text((lx, ly), fit(d, part, f_spk, max(10, x0 + tw - lx)), font=f_spk, fill=col)
                lx += d.textlength(part, font=f_spk)
            lines = wrap_runs(d, runs, f_line, tw - 4)
            fl = f_line
        else:
            d.text((x0 + 1, ly), ACTION[0], font=f_spk, fill=ACTION[1])
            fl = f_how
            lines = [[(w, (215, 215, 225)) for w in ln.split()] for ln in wrap(d, row.get('how', ''), f_how, tw - 4)]
        if len(lines) > MAX_LINES:
            warnings.append(f"{row['beat']}: the text needs {len(lines)} lines")
            last = [w for ln in lines[MAX_LINES - 1:] for w in ln]
            keep = []
            for w in last:
                if d.textlength(' '.join(x for x, _ in keep + [w]) + '...', font=fl) > tw - 4:
                    break
                keep.append(w)
            lines = lines[:MAX_LINES - 1] + [keep + [('...', keep[-1][1] if keep else WHITE)]]
        for i, ln in enumerate(lines):
            xx = x0 + 1
            for w, col in ln:
                d.text((xx, ly + SPK_H + i * LINE_H), w, font=fl, fill=col)
                xx += d.textlength(w + ' ', font=fl)

    # the key in the empty end of the last row
    row, n, r, c = tiles[-1]
    used = c + n
    if used < COLS:
        kx, ky = MARGIN + used * (SW + GAP) + 16, TITLE_H + (nrows - 1) * (TILE_H + GAP) + 6
        d.text((kx, ky), 'Key', font=f_beat, fill=WHITE)
        yy = ky + 46
        for k_ in ('NARRATOR', 'BRODY', 'MILO'):
            lab, col = SPEAKER[k_]
            d.text((kx, yy), lab, font=f_line, fill=col)
            yy += 32
        d.text((kx, yy), ACTION[0] + ': a wordless beat, what happens in it', font=f_line, fill=ACTION[1])
        yy += 46
        for t in ['Each sentence is coloured by its speaker. Orange banner: a v3 moment whose still is still to render.',
                  'Each still is the frame on screen in that part of the beat (its timeline segment in beats.json);',
                  '   under it, the setup, its tag and its span inside the beat in seconds.',
                  'A white arrow between two stills: a hard cut inside the beat (cuts on a word sit on its stamp).',
                  'Movement inside a shot (the creep, the pans, the time-lapse, the head turn) is in the contact sheet,',
                  '   which shows every still in story order.',
                  'B19 holds the freeze. The runtime is the measured voice track.',
                  'Step 3 look: no captions, rule strips, clock or end card yet.']:
            d.text((kx, yy), t, font=f_time, fill=(205, 205, 215))
            yy += 29
    out = SB / 'beat-sheet.jpg'
    sheet.save(out, quality=88)
    print(f'wrote {out.relative_to(EP)} ({len(tiles)} beats, {sum(t[1] for t in tiles)} slots, {W}x{H}, {out.stat().st_size / 1e6:.2f} MB)')
    return warnings


def phone_check(beats, man):
    B = {b['id']: b for b in beats['beats']}
    F = {f['file']: f for f in man['frames']}
    missing = [m for m in MONSTER if m not in F]
    assert not missing, f'not in frames.json: {missing}'
    items = sorted(MONSTER, key=lambda m: (B[F[m]['beat']]['start'] + F[m]['t'], MONSTER.index(m)))
    cols, gx, lab, top, margin = 8, 30, 58, 112, 26
    rows = -(-len(items) // cols)
    W = 2 * margin + cols * PW + (cols - 1) * gx
    H = top + rows * (PH + lab + 22) + margin
    sh = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(sh)
    ft, fsub = font('Inter-ExtraBold.otf', 30), font('Inter-Regular.otf', 19)
    f1, f2 = font('Inter-Bold.otf', 17), font('Inter-Medium.otf', 15)
    d.text((margin, 18), f"{beats['series']} - Part {beats['episode']} \"{beats['title']}\" - phone check: every still with the "
           f"monster in frame, at 360x640 (1:1, phone size)", font=ft, fill=WHITE)
    d.text((margin, 64), "Story order. Local three.js storyboard mockups, not AI output; no captions or overlays yet. Gutter ticks: the "
           "caption band (y 1150-1270 of 1920). S08 (b16): the doorway it left, empty in the beam.", font=fsub, fill=(190, 190, 200))
    cy0, cy1 = (v * PH / 1920 for v in CAPTION_BAND)
    for i, m in enumerate(items):
        r, c = divmod(i, cols)
        x = margin + c * (PW + gx)
        y = top + r * (PH + lab + 22)
        f = F[m]
        b = B[f['beat']]
        sid = setup_of(m)
        tag = Path(m).stem[len(sid):].lstrip('-')
        name = sid + (f' ({tag})' if tag else '')
        T = b['start'] + f['t']
        d.text((x, y), name, font=f1, fill=ORANGE)
        d.text((x + d.textlength(name + '  ', font=f1), y + 1), f"{f['beat']} {T:.1f} s, {LIGHT.get(b.get('light'), b.get('light') or 'time-lapse')}",
               font=f2, fill=GREY)
        d.text((x, y + 24), fit(d, f.get('what', ''), f2, PW), font=f2, fill=(160, 160, 172))
        im = Image.open(SB / m).convert('RGB').resize((PW, PH), Image.LANCZOS)
        sh.paste(im, (x, y + lab - 6))
        fy = y + lab - 6
        for xx in (x - 9, x + PW + 3):  # caption-band ticks in the gutters
            d.rectangle((xx, fy + cy0, xx + 5, fy + cy1), fill=(120, 120, 135))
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
