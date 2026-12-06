#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v3), step 5: the rough-cut review sheets, read back from the EXPORTED MP4
(src/export.py writes it and runs this at its end). Every frame is the exported frame as a viewer gets it: captions,
overlays, grade, shakes, crush, BLACK and the freeze all burnt in. Labels sit above the frames, never on them.
Adapted from Part 2's src/sheets.py.

  final/rough-cut-check-frames.jpg  a frame at every cut (the first frame of the new shot), every timeline sync event
                                    (edit/timeline.json events, on their own frame) and every overlay change
                                    (edit/overlays.json: each element on its 4th frame, when its pop has settled, each
                                    time it comes on; the tally's count changing). Labelled: frame, time, beat, segment,
                                    then what happens there (CUT a->b, event ids, overlay changes). If a sheet would be
                                    taller than MAX_SIDE px it is split into numbered parts
                                    (rough-cut-check-frames-1.jpg, -2.jpg, ...) and the single-file name is not written
  final/final-keyframes.jpg         one strong frame per beat B01-B19, labelled with frame, time, segment and its line:
                                    the beat's sound caption on its 4th frame if it has one, else its last coloured
                                    caption chunk on its 4th frame (the key word, usually the beat's punchline), with
                                    the picks named in KEY_OVERRIDE (and why)

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/sheets.py
    ... sheets.py --src render/picture.mp4     # read the frames from another file (relative to the episode folder)

The frames are local three.js renders + the local edit, not AI output.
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
EXPORT = 'final/dont-open-the-door-ep03.mp4'
MAX_SIDE = 8000                      # px: a sheet taller than this is split into numbered parts
# final-keyframes: picks that beat the default rule, and why: beat -> (event id, frames after it, why)
KEY_OVERRIDE = {
    'B12': ('stamp', 8, "the RULE 3: BROKEN stamp at rest over 'IT LOOKED BACK' (the default, 'HIS FACE', has no stamp)"),
    'B13': ('leave', 20, "S13-leave (the approved still's frame): hands down, the grin up to the lens on 'JUST LEAVE.' (the "
                         "default, 'ANYWHERE', is S10b's peephole again)"),
    'B15': ('too-late', 3, "'TOO LATE' with its hand lit at Brody's door, the beat's punchline (the default, the sound caption "
                           "CREEEAK., sits on the black)"),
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
    """items: [(PIL frame, [label line 1 (yellow), line 2, ...])] -> one JPEG (or numbered parts when taller than
    MAX_SIDE), labels above each frame. Returns the files written."""
    th = tw * 16 // 9
    lh = 6 + n_lines * (fs + 3)
    top = 86
    row_h = th + lh + 6
    per_rows = max(1, (MAX_SIDE - top) // row_h)
    rows_all = (len(items) + cols - 1) // cols
    n_parts = (rows_all + per_rows - 1) // per_rows
    chunks = [items[k * per_rows * cols:(k + 1) * per_rows * cols] for k in range(n_parts)]
    f = ImageFont.truetype(LABEL_FONT, fs)
    ft, fs2 = ImageFont.truetype(LABEL_FONT, 30), ImageFont.truetype(LABEL_FONT, 18)
    written = []
    for k, part in enumerate(chunks):
        name = out if n_parts == 1 else out.with_name(f'{out.stem}-{k + 1}{out.suffix}')
        rows = (len(part) + cols - 1) // cols
        sh = Image.new('RGB', (cols * tw, top + rows * row_h), BG)
        d = ImageDraw.Draw(sh)
        d.text((12, 10), title + (f'  (part {k + 1} of {n_parts})' if n_parts > 1 else ''), font=ft, fill=WHITE)
        d.text((12, 52), subtitle, font=fs2, fill=GREY)
        for j, (im, label) in enumerate(part):
            x, y = (j % cols) * tw, top + (j // cols) * row_h
            lines = [fit(d, label[0], f, tw - 8)] + [ln for p in label[1:] for ln in wrap(d, p, f, tw - 8, n_lines)][:n_lines - 1]
            for i, line in enumerate(lines):
                d.text((x + 4, y + 3 + i * (fs + 3)), line, font=f, fill=YEL if i == 0 else WHITE)
            sh.paste(im.resize((tw - 4, th), Image.LANCZOS), (x + 2, y + lh))
        assert max(sh.size) <= MAX_SIDE, sh.size
        sh.save(name, quality=88)
        written.append(name)
        print(f'wrote {name.relative_to(EP)} ({len(part)} frames, {sh.size[0]}x{sh.size[1]}, {name.stat().st_size / 1e6:.2f} MB)')
    # a stale single file / stale parts from an earlier run must not linger next to the new ones
    for old in [out] + sorted(out.parent.glob(f'{out.stem}-*{out.suffix}')):
        if old not in written and old.exists():
            old.unlink()
            print(f'removed stale {old.relative_to(EP)}')
    return written


def where(tl, beats, f):
    seg = next(s for s in tl['segments'] if s['frame0'] <= f < s['frame1'])
    t = f / FPS
    beat = next((b['id'] for b in beats if b['start'] <= t + 1e-6 < b['end']), beats[-1]['id'])
    return seg['id'], beat


def overlay_changes(ov):
    """(frame, text): each overlay element (and sound caption) settled on its 4th frame every time it comes on, and the
    tally's count changing."""
    runs = {}
    for b in ov['boxes']:
        if b['kind'] not in ('overlay', 'endcard', 'sound'):
            continue
        name = re.sub(r' \[\d+\]$', '', b['name'])
        runs.setdefault(name, set()).update(range(b['frames'][0], b['frames'][-1] + 1))
    on = {}
    for name, fr in runs.items():
        for f in sorted(fr):
            if f - 1 not in fr:
                on.setdefault(f, []).append(name)
    out = [(f + 3, f"on f{f}: {', '.join(names)}") for f, names in sorted(on.items())]
    tally = [t for t in ov['texts'] if t['element'] == 'tally']
    for t in tally[1:]:
        out.append((t['frames'][0] + 3, f"tally -> '{t['text']}' (f{t['frames'][0]})"))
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
        keys.append((b['id'], min(f, N - 1), rule, line))

    fr = grab(src, set(rc_frames) | {f for _, f, _, _ in keys})
    items = []
    for f in rc_frames:
        seg, beat = where(tl, beats, f)
        items.append((fr[f], [f'f{f}  {f / FPS:.2f} s  {beat}  {seg}', '; '.join(what[f])]))
    n_ev = len(tl['events'])
    rc_files = sheet(items, EP / 'final' / 'rough-cut-check-frames.jpg', 10, 216,
                     f"Part 3 rough cut: every cut, sync event and overlay change ({len(items)} frames)",
                     f"{len(tl['cuts'])} cuts (first frame of the new shot), {n_ev} timeline events on their frames, overlays on their "
                     f"4th frame. {note}: local three.js render + local edit, not AI.", n_lines=4)
    kitems = []
    for bid, f, rule, line in keys:
        seg, _ = where(tl, beats, f)
        kitems.append((fr[f], [f'{bid}  f{f}  {f / FPS:.2f} s  {seg}', line]))
    kf_files = sheet(kitems, EP / 'final' / 'final-keyframes.jpg', 5, 360,
                     f'Part 3 "It Looks Back": one key frame per beat (B01-B{len(beats):02d})',
                     f'{note}: local three.js render + local edit, not AI. Label: beat, frame, time, shot; then its line.', n_lines=3, fs=18)
    (EP / 'render' / 'export').mkdir(parents=True, exist_ok=True)
    (EP / 'render' / 'export' / 'sheets.json').write_text(json.dumps(
        {'rough_cut_files': [str(p.relative_to(EP)) for p in rc_files], 'keyframe_files': [str(p.relative_to(EP)) for p in kf_files],
         'rough_cut_frames': {str(f): what[f] for f in rc_frames},
         'keyframes': [{'beat': b, 'frame': f, 'rule': r, 'override': KEY_OVERRIDE.get(b, (None, None, None))[2]} for b, f, r, _ in keys]},
        indent=1))
    return 0


if __name__ == '__main__':
    sys.exit(main())
