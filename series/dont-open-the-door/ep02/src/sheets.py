#!/usr/bin/env python3
"""Part 2 ("Your Own Voice", story v2), step 5: the rough-cut review sheets, read back from the EXPORTED MP4
(src/export.py writes it; src/export.py runs this at its end). Every frame is the exported frame as a viewer gets it:
captions, overlays, grade, shakes, punch-ins and the freeze all burnt in. Labels sit above the frames, never on them.

  final/rough-cut-check-frames.jpg  a frame at every cut (the first frame of the new shot), every timeline sync event
                                    (edit/timeline.json events, on their own frame) and every overlay change
                                    (edit/overlays.json: each element on its 4th frame, when its pop has settled, each
                                    time it comes on; the tally's count changing). Labelled: frame, time, beat, segment,
                                    then what happens there (CUT a->b, event ids, overlay changes)
  final/final-keyframes.jpg         one strong frame per beat B01-B20, labelled with frame, time, segment and its line:
                                    the beat's biggest sound caption on its 4th frame if it has one (B18's third KNOCK.),
                                    else its last coloured caption chunk on its 4th frame (the key word, usually the
                                    beat's punchline), with three picks named in KEY_OVERRIDE (and why)

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/sheets.py
    ... sheets.py --src render/picture.mp4     # read the frames from another file (relative to the episode folder)

LABEL_FONT is shared with src/beat_sheet.py. The frames are local three.js renders + the local edit, not AI output.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
W, H, FPS = 1080, 1920, 30
GW, GH = 540, 960                    # frames are decoded at this size (lanczos), then shrunk to the tiles
LABEL_FONT = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
BG, YEL, WHITE, GREY = (24, 24, 28), (255, 230, 0), (240, 240, 240), (190, 190, 196)
EXPORT = 'final/dont-open-the-door-ep02.mp4'
# final-keyframes: picks that beat the default rule, and why
KEY_OVERRIDE = {
    'B12': ('punch-nuggets', 3, "the snap punch-in with Brody's name tag (the default, 'MY NUGGETS.', is 2 frames before it)"),
    'B14': ('hands-clamp', 0, "Milo's hands clamp his mouth: 'SO I KEEP MY MOUTH SHUT' (the default is the black)"),
    'B17': ('stamp', 8, "the RULE 4: BROKEN stamp at rest over 'HIS OWN VOICE' (the default is the beat's last chunk)"),
}


def grab(path, frames, size=(GW, GH)):
    """{frame: PIL image} for the wanted frames, decoding the file once in order."""
    want = set(frames)
    w, h = size
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(path), '-vf', f'scale={w}:{h}:flags=lanczos',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 22)
    out, i = {}, 0
    while want - set(out):
        b = p.stdout.read(w * h * 3)
        if len(b) < w * h * 3:
            break
        if i in want:
            out[i] = Image.frombytes('RGB', (w, h), b)
        i += 1
    p.kill()
    p.wait()
    missing = sorted(want - set(out))
    if missing:
        raise SystemExit(f'!! {path}: frames {missing[:5]}... not found ({i} frames read)')
    return out


def fit(d, text, font, width):
    """Clip a label line to the tile width (with an ellipsis)."""
    if d.textlength(text, font=font) <= width:
        return text
    while text and d.textlength(text + '...', font=font) > width:
        text = text[:-1]
    return text + '...'


def wrap(d, text, font, width, max_lines):
    words, lines, cur = text.split(), [], ''
    for wd in words:
        t = (cur + ' ' + wd).strip()
        if d.textlength(t, font=font) <= width or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = wd
    lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = fit(d, lines[-1] + ' ...', font, width)
    return lines


def sheet(items, out, cols, tw, title, subtitle, n_lines=3, fs=15):
    """items: [(PIL frame, [label line 1 (yellow), line 2, ...])] -> one JPEG, labels above each frame."""
    th = tw * 16 // 9
    lh = 6 + n_lines * (fs + 3)
    f = ImageFont.truetype(LABEL_FONT, fs)
    ft, fs2 = ImageFont.truetype(LABEL_FONT, 30), ImageFont.truetype(LABEL_FONT, 18)
    rows = (len(items) + cols - 1) // cols
    top = 86
    sh = Image.new('RGB', (cols * tw, top + rows * (th + lh + 6)), BG)
    d = ImageDraw.Draw(sh)
    d.text((12, 10), title, font=ft, fill=WHITE)
    d.text((12, 52), subtitle, font=fs2, fill=GREY)
    for k, (im, label) in enumerate(items):
        x, y = (k % cols) * tw, top + (k // cols) * (th + lh + 6)
        lines = [fit(d, label[0], f, tw - 8)] + [ln for part in label[1:] for ln in wrap(d, part, f, tw - 8, n_lines)][:n_lines - 1]
        for j, line in enumerate(lines):
            d.text((x + 4, y + 3 + j * (fs + 3)), line, font=f, fill=YEL if j == 0 else WHITE)
        sh.paste(im.resize((tw - 4, th), Image.LANCZOS), (x + 2, y + lh))
    sh.save(out, quality=88)
    print(f'wrote {out.relative_to(EP)} ({len(items)} frames, {sh.size[0]}x{sh.size[1]}, {out.stat().st_size / 1e6:.2f} MB)')


def where(tl, beats, f):
    seg = next(s for s in tl['segments'] if s['frame0'] <= f < s['frame1'])
    t = f / FPS
    beat = next((b['id'] for b in beats if b['start'] <= t + 1e-6 < b['end']), beats[-1]['id'])
    return seg['id'], beat


def overlay_changes(ov):
    """(frame, text): each overlay element settled on its 4th frame every time it comes on, and the tally's count."""
    runs = {}
    for b in ov['boxes']:
        if b['kind'] not in ('overlay', 'endcard'):
            continue
        name = re.sub(r' \[\d+\]$', '', b['name'])
        runs.setdefault(name, set()).update(range(b['frames'][0], b['frames'][-1] + 1))
    on = {}
    for name, fr in runs.items():
        for f in sorted(fr):
            if f - 1 not in fr:
                on.setdefault(f, []).append(name)
    out = [(f + 3, f"on f{f}: {', '.join(names)}") for f, names in sorted(on.items())]
    for t in ov['texts']:
        if t['element'] == 'tally' and 'BROKEN: 2' in t['text']:
            out.append((t['frames'][0] + 3, f"tally -> 2 (f{t['frames'][0]})"))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=EXPORT, help='video to read the frames from (relative to the episode folder)')
    a = ap.parse_args(argv)
    src = EP / a.src
    note = 'frames read back from the exported MP4' if a.src == EXPORT else f'frames read from {a.src}'
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    ov = json.loads((EP / 'edit' / 'overlays.json').read_text())
    caps = json.loads((EP / 'edit' / 'captions.json').read_text())['captions']
    beats = json.loads((EP / 'beats.json').read_text())['beats']
    man = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
    N = tl['frames']

    # 1. rough-cut check frames: cuts, sync events, overlay changes (merged per frame)
    what = {}
    for c in tl['cuts']:
        what.setdefault(c['frame'], []).append(f"CUT {c['from']}->{c['to']}")
    for e in tl['events']:
        what.setdefault(e['frame'], []).append(e['id'] + (' (edit)' if e['edit_only'] else ''))
    for f, txt in overlay_changes(ov):
        what.setdefault(min(f, N - 1), []).append(txt)
    what.setdefault(N - 1, []).append('last frame (loops to f0)')
    rc_frames = sorted(what)

    # 2. one key frame per beat
    keys = []
    EV = {e['id']: e for e in tl['events']}
    for b in beats:
        bc = [c for c in caps if c['beat'] == b['id']]
        if b['id'] in KEY_OVERRIDE:
            ev, off, why = KEY_OVERRIDE[b['id']]
            f, rule = EV[ev]['frame'] + off, f'{ev} +{off}'
        elif any(c['kind'] == 'sound' for c in bc):
            c = [c for c in bc if c['kind'] == 'sound'][-1]
            f, rule = c['first_frame'] + 3, f"sound caption {c['text']} +3"
        else:
            col = [c for c in bc if c['kind'] == 'spoken' and any(x != '#FFFFFF' for x in c['colours'])]
            c = (col or [c for c in bc if c['kind'] == 'spoken'])[-1]
            f, rule = c['first_frame'] + 3, f"'{c['text']}' +3"
        line = ' '.join(m['text'] for m in man if m['beat'] == b['id']) or '(no line)'
        keys.append((b['id'], f, rule, line))

    fr = grab(src, set(rc_frames) | {f for _, f, _, _ in keys})
    items = []
    for f in rc_frames:
        seg, beat = where(tl, beats, f)
        items.append((fr[f], [f'f{f}  {f / FPS:.2f} s  {beat}  {seg}', '; '.join(what[f])]))
    n_ev = len(tl['events'])
    sheet(items, EP / 'final' / 'rough-cut-check-frames.jpg', 10, 216,
          f"Part 2 rough cut: every cut, sync event and overlay change ({len(items)} frames)",
          f"{len(tl['cuts'])} cuts (first frame of the new shot), {n_ev} timeline events on their frames, overlays on their "
          f"4th frame. {note}: local three.js render + local edit, not AI.", n_lines=4)
    kitems = []
    for bid, f, rule, line in keys:
        seg, _ = where(tl, beats, f)
        kitems.append((fr[f], [f'{bid}  f{f}  {f / FPS:.2f} s  {seg}', line]))
    sheet(kitems, EP / 'final' / 'final-keyframes.jpg', 5, 360,
          'Part 2 "Your Own Voice": one key frame per beat (B01-B20)',
          f'{note}: local three.js render + local edit, not AI. Label: beat, frame, time, shot; then its line.', n_lines=3, fs=18)
    (EP / 'render' / 'export').mkdir(parents=True, exist_ok=True)
    (EP / 'render' / 'export' / 'sheets.json').write_text(json.dumps(
        {'rough_cut_frames': {str(f): what[f] for f in rc_frames},
         'keyframes': [{'beat': b, 'frame': f, 'rule': r, 'override': KEY_OVERRIDE.get(b, (None, None, None))[2]} for b, f, r, _ in keys]},
        indent=1))
    return 0


if __name__ == '__main__':
    sys.exit(main())
