"""Part 2, VIDEO_RULES step 6 (H2): phone-size review of the FINAL MP4 (local three.js render + local edit, not AI).
Every frame is scanned for one-frame glitches (a frame that differs from both neighbours while they agree, cuts excepted),
and review sheets of every Kth frame at 135x240 (phone size), labelled with frame, beat and segment, go to final/qa-review/.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/qa_review.py [OUTDIR] [K]
"""
import sys, json, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
EP = Path(__file__).resolve().parents[1]
SRC = EP / 'final' / 'dont-open-the-door-ep02.mp4'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else EP / 'final' / 'qa-review'
OUT.mkdir(parents=True, exist_ok=True)
K = int(sys.argv[2]) if len(sys.argv) > 2 else 4
TW, TH = 135, 240
tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
beats = json.loads((EP / 'beats.json').read_text())['beats']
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
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(SRC), '-vf', f'scale={TW}:{TH}:flags=area', '-f', 'rawvideo',
                      '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 22)
raw = p.stdout.read(); p.wait()
fr = np.frombuffer(raw, np.uint8).reshape(-1, TH, TW, 3)
n = len(fr)
g = fr.astype(np.float32) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
d = lambda a, b: float(np.abs(g[a] - g[b]).mean())
cuts = {c['frame'] for c in tl['cuts']}
glitch = []
for i in range(1, n - 1):
    a, b, c = d(i - 1, i), d(i, i + 1), d(i - 1, i + 1)
    if min(a, b) > 3.0 and c < 0.5 * min(a, b) and i not in cuts and i + 1 not in cuts:
        glitch.append((i, round(a, 2), round(b, 2), round(c, 2), seg_at(i), beat_at(i)))
print('frames', n, '| one-frame outliers (differs from both neighbours, the neighbours agree):', len(glitch))
for x in glitch:
    print('  f%d  d(prev) %.2f d(next) %.2f d(prev,next) %.2f  %s %s' % x)
json.dump(glitch, open(OUT / 'glitch_scan.json', 'w'))
font = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 13)
COLS, ROWS = 8, 6
idx = list(range(0, n, K))
if idx[-1] != n - 1:
    idx.append(n - 1)
LBL = 18
for si in range(0, len(idx), COLS * ROWS):
    chunk = idx[si:si + COLS * ROWS]
    sheet = Image.new('RGB', (COLS * (TW + 4) + 4, ROWS * (TH + LBL + 4) + 4), (40, 40, 40))
    dr = ImageDraw.Draw(sheet)
    for j, f in enumerate(chunk):
        x, y = 4 + (j % COLS) * (TW + 4), 4 + (j // COLS) * (TH + LBL + 4)
        dr.text((x + 1, y + 1), f'f{f} {beat_at(f)} {seg_at(f)}' + (' CUT' if f in cuts else ''), fill=(255, 255, 120) if f in cuts else (230, 230, 230), font=font)
        sheet.paste(Image.fromarray(fr[f]), (x, y + LBL))
    sheet.save(OUT / f'review_{si // (COLS * ROWS):02d}_f{chunk[0]:04d}-{chunk[-1]:04d}.jpg', quality=88)
print('sheets', (len(idx) + COLS * ROWS - 1) // (COLS * ROWS), 'of every', K, 'th frame')

# H2: a key-frame sheet of the final cut, one labelled frame per timeline segment (its middle frame), read back from
# the final MP4 at 270x480
KW, KH, KL = 270, 480, 26
want = {s['id']: (s['frame0'] + s['frame1'] - 1) // 2 for s in tl['segments']}
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(SRC), '-vf', f'scale={KW}:{KH}:flags=area', '-f', 'rawvideo',
                      '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 22)
got, i, need = {}, 0, set(want.values())
while need:
    raw = p.stdout.read(KW * KH * 3)
    if len(raw) < KW * KH * 3:
        break
    if i in need:
        got[i] = Image.frombytes('RGB', (KW, KH), raw)
        need.discard(i)
    i += 1
p.kill()
segs = tl['segments']
cols = 10
rows = (len(segs) + cols - 1) // cols
fk = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 15)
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
