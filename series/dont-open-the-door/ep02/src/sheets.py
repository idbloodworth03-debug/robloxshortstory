#!/usr/bin/env python3
"""Part 2's picture review sheets, read from the finished picture master (render/picture.mp4):

  final/caption-check-sheet.jpg  a frame at every caption pop (each chunk on its first settled frame, pop + 3), with
                                 the caption band (y 1150-1270, red) and the safe zone (x 80-920, y 160-1420, magenta)
  final/overlay-check-sheet.jpg  every screen overlay and tracked overlay at its key frames, same guides
  final/final-keyframes.jpg      one labelled frame per timeline segment (its middle frame), no guides

    .venv/bin/python series/dont-open-the-door/ep02/src/sheets.py
    .venv/bin/python series/dont-open-the-door/ep02/src/sheets.py --src final/dont-open-the-door-ep02.mp4 --only keyframes
        (--src: read the frames from another file, relative to the episode folder; --only: build just these sheets)
    .venv/bin/python series/dont-open-the-door/ep02/src/sheets.py --src final/dont-open-the-door-ep02.mp4 --only times \
        --times 0,1.47,5.5 --times-out final/rough-cut-check-frames.jpg   (frame round(t*30) at each time, labelled)
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
W, H, FPS = 1080, 1920, 30
LABEL_FONT = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'


def grab(path, frames):
    want = set(frames)
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(path), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         stdout=subprocess.PIPE)
    out, i = {}, 0
    while want - set(out):
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            break
        if i in want:
            out[i] = Image.frombytes('RGB', (W, H), b)
        i += 1
    p.kill(); p.wait()
    return out


def guides(im):
    im = im.copy()
    d = ImageDraw.Draw(im, 'RGBA')
    d.rectangle((80, 160, 920, 1420), outline=(255, 0, 255, 220), width=4)
    d.rectangle((0, 1150, W - 1, 1270), outline=(255, 40, 40, 230), width=4)
    return im


def sheet(items, out, cols, tw, title, with_guides=True):
    """items: [(PIL frame, label)]"""
    th = tw * 16 // 9
    lh = 34
    f = ImageFont.truetype(LABEL_FONT, 17)
    ft = ImageFont.truetype(LABEL_FONT, 26)
    rows = (len(items) + cols - 1) // cols
    sh = Image.new('RGB', (cols * tw, 50 + rows * (th + lh)), (24, 24, 28))
    d = ImageDraw.Draw(sh)
    d.text((12, 12), title, font=ft, fill=(255, 255, 255))
    for k, (im, label) in enumerate(items):
        x, y = (k % cols) * tw, 50 + (k // cols) * (th + lh)
        sh.paste((guides(im) if with_guides else im).resize((tw - 4, th), Image.LANCZOS), (x + 2, y + lh))
        lab = Image.new('RGB', (tw - 4, lh), (24, 24, 28))  # drawn on its own strip so a long label is clipped to its tile
        dl = ImageDraw.Draw(lab)
        for j, line in enumerate(label.split('\n')[:2]):
            dl.text((2, 1 + j * 16), line, font=f, fill=(255, 230, 0) if j == 0 else (220, 220, 220))
        sh.paste(lab, (x + 2, y))
    sh.save(out, quality=86)
    print(f'wrote {out} ({len(items)} frames)')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default='render/picture.mp4', help='video to read the frames from (relative to the episode folder)')
    ap.add_argument('--only', nargs='+', choices=('caption', 'overlay', 'keyframes', 'times'), default=('caption', 'overlay', 'keyframes'))
    ap.add_argument('--times', default='', help="comma list of times (s) for the 'times' sheet")
    ap.add_argument('--times-out', default='final/rough-cut-check-frames.jpg')
    a = ap.parse_args()
    pic = EP / a.src
    src_note = '' if a.src == 'render/picture.mp4' else f' [frames from {a.src}]'
    caps = json.loads((EP / 'edit' / 'captions.json').read_text())['captions']
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    FE = {e['id']: round(e['t'] * FPS) for e in tl['events']}
    final = EP / 'final'
    final.mkdir(exist_ok=True)
    # 1. captions: one frame per pop (B23's doubles share their Mom chunk's frame)
    cap_items = []
    for c in caps:
        if c['kind'] == 'double':
            continue
        f = min(c['first_frame'] + 3, c['last_frame'])
        dbl = [x for x in caps if x['kind'] == 'double' and x['first_frame'] == c['first_frame']]
        cap_items.append((f, f"{c['beat']} {c['text']}" + (f" + {dbl[0]['text']}" if dbl else ''),
                          f"f{c['first_frame']}-{c['last_frame']} {c['last_frame'] - c['first_frame'] + 1}f"
                          + (f" pop {c['pop_offset']:+d}" if c['kind'] != 'sound' else ' on hit')))
    # 2. overlays at their key frames
    seg = {s['id']: s for s in tl['segments']}
    f0 = lambda sid: round(seg[sid]['start'] * FPS)  # noqa: E731
    ov = [(10, 'clock 3:02 AM red (B01)'), (44, 'label fade-in starts (cut 1.47 s)'), (52, 'label + tally RULES BROKEN: 1'),
          (100, "clock 3:01 AM (B03)"), (FE['circle-rule4'] + 4, 'rules note: circle drawing'), (200, 'rules note at rest (B04)'),
          (FE['punch-rule4'], 'B05 snap punch-in 122% on rule 4'), (290, 'B05 punched, label/tally off'),
          (f0('S05'), 'name tag pops (bounce)'), (f0('S05') + 4, 'name tag bounce'), (f0('S05') + 30, 'name tag follows head'),
          (f0('S05') + 52, 'name tag (Brody in the coats)'), (FE['ka-ching'] + 3, "corner pop NOPE."),
          (FE['clock-tick'] - 1, 'clock flip (squash)'), (FE['clock-tick'] + 2, 'clock 3:02 AM red'),
          (FE['knock-4'] + 3, 'KNOCK. knock-4'), (FE['knock-5'] - 2, 'blank gap before knock-5'), (FE['knock-5'] + 3, 'KNOCK. knock-5'), (FE['knock-6'] + 3, 'KNOCK. knock-6 (bigger)'),
          (FE['beep'] + 3, 'corner pop BRODY NO.'), (FE['stamp'], 'stamp slam 170%'), (FE['stamp'] + 4, 'stamp + frame shake'),
          (FE['stamp'] + 12, 'stamp at rest'), (FE['stamp'] + 22, 'stamp flying to tally'), (FE['stamp'] + 27, 'tally ticks to 2'),
          (FE['punch-nuggets'], 'punch-nuggets 122%'), (FE['punch-blanket'], 'punch-blanket crop'),
          (FE['slam'] + 2, 'slam shake'), (f0('S13') + 6, 'call UI: favorites (S13), clock 3:04'), (FE['tap-1'], 'tap-1 (MOM pressed)'),
          (FE['tap-1'] + 4, 'call UI: contact card'), (FE['tap-2'], 'tap-2 (CALL pressed)'), (FE['tap-2'] + 4, 'call UI: calling...'),
          (FE['ring-1'] + 3, 'RING. ring-1 (S14a mini UI)'), (FE['ring-2'] + 3, 'RING. ring-2'),
          (FE['pickup'] + 12, 'B23 doubles; mini UI green (call)'), (f0('S16a') + 20, 'S16a call UI; label/tally off'),
          (FE['dead-air'] + 3, 'dead-silence crush 25%'), (FE['knock-7'] + 3, 'knock counter + KNOCK. knock-7'),
          (FE['knock-8'] + 3, 'KNOCK. knock-8'), (FE['knock-9'], 'knock-9: biggest KNOCK. + 24 px shake'),
          (FE['knock-9'] + 5, 'knock-9 held to B25 end'), (f0('S14c') + 10, 'S14c mini call UI'),
          (f0('S16b') + 20, 'S16b call UI; label/tally off'), (f0('FREEZE') - 1, 'last S16b frame (MOM 0:11)'),
          (f0('FREEZE'), 'freeze: red flash'), (f0('FREEZE') + 3, 'freeze: tint + punch'),
          (f0('FREEZE') + 10, 'end card settling'), (round(53.08 * FPS) + 4, 'CTA: darkened + blurred under the card'),
          (1716, 'last frame')]
    keys = [(round((s['start'] + (min(s['end'], tl['duration']) - s['start']) / 2) * FPS), s['id']) for s in tl['segments']]
    want = sorted(({f for f, *_ in cap_items} if 'caption' in a.only else set()) | ({f for f, _ in ov} if 'overlay' in a.only else set())
                  | ({f for f, _ in keys} if 'keyframes' in a.only else set()))
    n_frames = round(tl['duration'] * FPS - 0.5)  # 1717: the picture's frame count (57.25 s is not a whole number of frames)
    times = [(min(round(float(t) * FPS), n_frames - 1), float(t)) for t in a.times.split(',') if t.strip()] if 'times' in a.only else []
    want = sorted(set(want) | {f for f, _ in times})
    fr = grab(pic, want)
    if 'caption' in a.only:
        sheet([(fr[f], f'{x}\n{y}') for f, x, y in cap_items], final / 'caption-check-sheet.jpg', 10, 216,
              f'Part 2 caption check: each chunk at pop + 3 (label: frames, length, pop vs word); red = caption band y 1150-1270, magenta = safe zone ({len(cap_items)} pops){src_note}')
    if 'overlay' in a.only:
        sheet([(fr[f], f'f{f} {f / FPS:.2f} s\n{lab}') for f, lab in ov], final / 'overlay-check-sheet.jpg', 10, 216,
              f'Part 2 overlay check: each overlay at its key frames; red = caption band y 1150-1270, magenta = safe zone x 80-920, y 160-1420{src_note}')
    if 'keyframes' in a.only:
        sheet([(fr[f], f'{sid}  f{f}  {f / FPS:.2f} s\n' + '+'.join(next(s for s in tl['segments'] if s['id'] == sid)['beats'])) for f, sid in keys],
              final / 'final-keyframes.jpg', 7, 300, f'Part 2 finished picture: the middle frame of each segment (local 3D renders + edit overlays){src_note}',
              with_guides=False)
    if times:
        def where(f):  # the segment this frame belongs to (clip segments by frame0/frames, else the freeze)
            sg = next((x for x in tl['segments'] if 'frames' in x and x['frame0'] <= f < x['frame0'] + x['frames']),
                      next(x for x in tl['segments'] if x.get('frozen')))
            return f"{sg['id']} {'+'.join(sg['beats'])}"
        sheet([(fr[f], f'{t:.2f} s  f{f}\n{where(f)}') for f, t in times], EP / a.times_out, 5, 360,
              f'Part 2 rough cut: frames at the review times{src_note}', with_guides=False)


if __name__ == '__main__':
    sys.exit(main())
