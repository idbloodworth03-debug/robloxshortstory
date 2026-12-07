#!/usr/bin/env python3
"""Part 4 ("Never Dark", story v2), VIDEO_RULES step 6 (H2): the phone-size review of the FINAL MP4 and its frame
checks (local three.js render + local edit, not AI). Adapted from Part 3's src/qa_review.py (the same passes).

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/qa_review.py [OUTDIR] [K]

Reads final/dont-open-the-door-ep04.mp4 and the picture master render/picture.mp4 side by side, one frame at a time:
  glitch scan   every frame of the final MP4 at 135x240 (phone size) luma: a frame that differs from both neighbours
                (> 3.0 of 255) while the two neighbours agree with each other (< half that), cuts excepted
  vs master     each final frame against the master's frame at 270x480 luma: mean |difference|, PSNR, and, on the
                moving frames (the master moves > 2.0 of 255 to both neighbours: real motion, not the film grain, which
                alone moves a frame ~1.0-1.5), whether the final frame is closer to its own master frame than to either
                neighbour (the encode kept every frame in place)
  sheets        review_NN_fAAAA-BBBB.jpg: every Kth frame (default 4) at 135x240, labelled frame / beat / segment,
                cuts in yellow; 8 x 6 per sheet
  key frames    keyframes-per-segment.jpg: one labelled frame per timeline segment (its middle frame) at 270x480
Writes OUTDIR/qa_review.json (default final/qa-review/).
"""
import json
import subprocess
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
SRC = EP / 'final' / 'dont-open-the-door-ep04.mp4'
MASTER = EP / 'render' / 'picture.mp4'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else EP / 'final' / 'qa-review'
OUT.mkdir(parents=True, exist_ok=True)
K = int(sys.argv[2]) if len(sys.argv) > 2 else 4
TW, TH = 135, 240     # phone-size review tiles
MW, MH = 270, 480     # the final-vs-master comparison
KW, KH = 270, 480     # key frames
FONT = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
beats = json.loads((EP / 'beats.json').read_text())['beats']
N = tl['frames']
cuts = {c['frame'] for c in tl['cuts']}
LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)


def beat_at(f):
    t = f / 30
    for b in beats:
        if b['start'] <= t + 1e-6 < b['end']:
            return b['id']
    return beats[-1]['id']


def seg_at(f):
    for s in tl['segments']:
        if s['frame0'] <= f < s['frame1']:
            return s['id']


def reader(path, w, h):
    return subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(path), '-vf', f'scale={w}:{h}:flags=area',
                             '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 22)


def read1(p, w, h):
    raw = p.stdout.read(w * h * 3)
    if len(raw) < w * h * 3:
        return None
    return np.frombuffer(raw, np.uint8).reshape(h, w, 3)


# ---------------------------------------------------------------- pass 1: the final at 270x480 against the master
pf, pm = reader(SRC, MW, MH), reader(MASTER, MW, MH)
small, mad, psnr = [], [], []
fin_g = deque(maxlen=3)   # (index, luma) of the final frames i-2..i
mas_g = deque(maxlen=3)
placed = []               # (frame, own, best neighbour, moving)
while True:
    a, b = read1(pf, MW, MH), read1(pm, MW, MH)
    if a is None or b is None:
        break
    i = len(small)
    small.append(np.asarray(Image.fromarray(a).resize((TW, TH), Image.BOX)))
    ga, gb = a.astype(np.float32) @ LUM, b.astype(np.float32) @ LUM
    d = np.abs(ga - gb)
    mad.append(float(d.mean()))
    mse = float(((ga - gb) ** 2).mean())
    psnr.append(99.0 if mse == 0 else 10 * np.log10(255 ** 2 / mse))
    fin_g.append((i, ga))
    mas_g.append((i, gb))
    # judge frame i-1 once its master neighbours i-2 and i are in
    if len(mas_g) == 3:
        (_, m0), (j, m1), (_, m2) = mas_g
        f1 = fin_g[1][1]
        motion = float(min(np.abs(m1 - m0).mean(), np.abs(m1 - m2).mean()))
        if motion > 2.0 and j not in cuts and j + 1 not in cuts:
            own = float(np.abs(f1 - m1).mean())
            nb = float(min(np.abs(f1 - m0).mean(), np.abs(f1 - m2).mean()))
            placed.append((j, own, nb))
pf.kill(); pm.kill()
n = len(small)
fr = np.stack(small)
mad, psnr = np.array(mad), np.array(psnr)
misplaced = [p for p in placed if p[2] <= p[1]]
print(f'final vs master at {MW}x{MH} luma: {n} frames; MAD median {np.median(mad):.3f}, max {mad.max():.3f} (f{int(mad.argmax())}); '
      f'PSNR min {psnr.min():.2f} dB (f{int(psnr.argmin())}), median {np.median(psnr):.2f}')
print(f'moving frames judged (master moves > 2.0 to both neighbours): {len(placed)}; closer to a neighbour than to its own '
      f'master frame: {len(misplaced)}' + (f'; smallest margin (neighbour - own) {min(p[2] - p[1] for p in placed):.2f}' if placed else ''))

# ---------------------------------------------------------------- the glitch scan at phone size
g = fr.astype(np.float32) @ LUM
dd = lambda x, y: float(np.abs(g[x] - g[y]).mean())
glitch = []
for i in range(1, n - 1):
    a_, b_, c_ = dd(i - 1, i), dd(i, i + 1), dd(i - 1, i + 1)
    if min(a_, b_) > 3.0 and c_ < 0.5 * min(a_, b_) and i not in cuts and i + 1 not in cuts:
        glitch.append((i, round(a_, 2), round(b_, 2), round(c_, 2), seg_at(i), beat_at(i)))
print('frames', n, '| one-frame outliers (differs from both neighbours, the neighbours agree):', len(glitch))
for x in glitch:
    print('  f%d  d(prev) %.2f d(next) %.2f d(prev,next) %.2f  %s %s' % x)
# the biggest frame-to-frame jumps that are not cuts (for the reader: what moves fastest)
steps = [(i, dd(i - 1, i)) for i in range(1, n) if i not in cuts]
steps.sort(key=lambda x: -x[1])

# ---------------------------------------------------------------- review sheets
font = ImageFont.truetype(FONT, 13)
COLS, ROWS = 8, 6
idx = list(range(0, n, K))
if idx[-1] != n - 1:
    idx.append(n - 1)
LBL = 18
sheets = []
for si in range(0, len(idx), COLS * ROWS):
    chunk = idx[si:si + COLS * ROWS]
    sheet = Image.new('RGB', (COLS * (TW + 4) + 4, ROWS * (TH + LBL + 4) + 4), (40, 40, 40))
    dr = ImageDraw.Draw(sheet)
    for j, f in enumerate(chunk):
        x, y = 4 + (j % COLS) * (TW + 4), 4 + (j // COLS) * (TH + LBL + 4)
        dr.text((x + 1, y + 1), f'f{f} {beat_at(f)} {seg_at(f)}', fill=(230, 230, 230), font=font)
        sheet.paste(Image.fromarray(fr[f]), (x, y + LBL))
    name = f'review_{si // (COLS * ROWS):02d}_f{chunk[0]:04d}-{chunk[-1]:04d}.jpg'
    sheet.save(OUT / name, quality=88)
    sheets.append(name)
print('sheets', len(sheets), 'of every', K, 'th frame')

# ---------------------------------------------------------------- key frames, one per timeline segment
want = {s['id']: (s['frame0'] + s['frame1'] - 1) // 2 for s in tl['segments']}
p = reader(SRC, KW, KH)
got, i, need = {}, 0, set(want.values())
while need:
    a = read1(p, KW, KH)
    if a is None:
        break
    if i in need:
        got[i] = Image.fromarray(a.copy())
        need.discard(i)
    i += 1
p.kill()
segs = tl['segments']
cols = 9
rows = (len(segs) + cols - 1) // cols
fk = ImageFont.truetype(FONT, 15)
KL = 24
sheet = Image.new('RGB', (cols * (KW + 6) + 6, rows * (KH + 2 * KL + 6) + 6), (24, 24, 28))
dr = ImageDraw.Draw(sheet)
for j, s in enumerate(segs):
    f = want[s['id']]
    x, y = 6 + (j % cols) * (KW + 6), 6 + (j // cols) * (KH + 2 * KL + 6)
    dr.text((x + 2, y + 2), f"{s['id']}  f{s['frame0']}-{s['frame1'] - 1}", fill=(255, 214, 60), font=fk)
    dr.text((x + 2, y + KL), f"shown: f{f} ({f / 30:.2f} s, {beat_at(f)})", fill=(220, 220, 225), font=fk)
    sheet.paste(got[f], (x, y + 2 * KL))
sheet.save(OUT / 'keyframes-per-segment.jpg', quality=88)
print('keyframes-per-segment.jpg:', len(segs), 'segments,', len(got), 'frames read')

json.dump({'frames': n, 'k': K, 'sheets': sheets,
           'glitches': glitch,
           'vs_master': {'size': [MW, MH], 'mad_median': round(float(np.median(mad)), 3), 'mad_max': round(float(mad.max()), 3),
                         'mad_max_frame': int(mad.argmax()), 'psnr_min_db': round(float(psnr.min()), 2),
                         'psnr_min_frame': int(psnr.argmin()), 'psnr_median_db': round(float(np.median(psnr)), 2),
                         'moving_frames_judged': len(placed), 'closer_to_a_neighbour': [p[0] for p in misplaced],
                         'worst_margin': (min(((p[2] - p[1]), p[0]) for p in placed) if placed else None)},
           'largest_non_cut_steps': [(f, round(v, 2), seg_at(f)) for f, v in steps[:12]]},
          open(OUT / 'qa_review.json', 'w'), indent=1)
print('largest non-cut frame steps (135x240 luma):', [(f, round(v, 1), seg_at(f)) for f, v in steps[:12]])
