"""Contact sheets and key-frame sheets: a grid of labelled frames (labels above the frames, never on them), split into
numbered parts when a side would pass max_side px.

    from export.sheets import make_sheet, grab_frames
    frames = grab_frames('final/x.mp4', [0, 30, 60], size=(270, 480))      # {frame index: PIL image}
    make_sheet([(img, ['S01 0.00 s', 'line text'])], out_path, cols=6, tile_w=270, title='...', subtitle='...')

    python engine/py.py sheet <build_dir> --src FILE.mp4 --frames 0,30,60 [--labels "a|b|c"] --out OUT.jpg
                                          [--title T] [--cols 6] [--tile 270]
Ported from series/dont-open-the-door/ep04/src/sheets.py.
"""
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

LABEL_FONT = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
BG, YEL, WHITE, GREY = (24, 24, 28), (255, 230, 0), (240, 240, 240), (190, 190, 196)


def grab_frames(path, frames, size):
    """{frame: PIL image} for the wanted frame indices, decoding the file once, in order, scaled to size."""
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
    return out


def _fit(d, text, font, width):
    if d.textlength(text, font=font) <= width:
        return text
    while text and d.textlength(text + '...', font=font) > width:
        text = text[:-1]
    return text + '...'


def _wrap(d, text, font, width, max_lines):
    lines, cur = [], ''
    for wd in str(text).split():
        t = (cur + ' ' + wd).strip()
        if d.textlength(t, font=font) <= width or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = wd
    lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = _fit(d, lines[-1] + ' ...', font, width)
    return lines


def make_sheet(items, out, cols=6, tile_w=270, title='', subtitle='', n_lines=3, fs=15, max_side=8000, quality=88):
    """items: [(PIL frame, [label line 1 (yellow), more lines...])] -> JPEG(s). Returns the files written."""
    out = Path(out)
    if not items:
        return []
    ar = items[0][0].height / items[0][0].width
    cols = max(1, min(cols, len(items), (max_side - 4) // tile_w))
    th = int(tile_w * ar)
    lh = 6 + n_lines * (fs + 3)
    top = 86 if title else 8
    row_h = th + lh + 6
    per_rows = max(1, (max_side - top) // row_h)
    rows_all = (len(items) + cols - 1) // cols
    n_parts = (rows_all + per_rows - 1) // per_rows
    f = ImageFont.truetype(LABEL_FONT, fs)
    ft, fs2 = ImageFont.truetype(LABEL_FONT, 30), ImageFont.truetype(LABEL_FONT, 18)
    written = []
    for k in range(n_parts):
        part = items[k * per_rows * cols:(k + 1) * per_rows * cols]
        name = out if n_parts == 1 else out.with_name(f'{out.stem}-{k + 1}{out.suffix}')
        rows = (len(part) + cols - 1) // cols
        sh = Image.new('RGB', (cols * tile_w, top + rows * row_h), BG)
        d = ImageDraw.Draw(sh)
        if title:
            t = title + (f'  (part {k + 1} of {n_parts})' if n_parts > 1 else '')
            while ft.size > 12 and d.textlength(t, font=ft) > sh.width - 24:
                ft = ImageFont.truetype(LABEL_FONT, ft.size - 2)
            d.text((12, 10), t, font=ft, fill=WHITE)
            d.text((12, 52), _fit(d, subtitle, fs2, sh.width - 24), font=fs2, fill=GREY)
        for j, (im, label) in enumerate(part):
            x, y = (j % cols) * tile_w, top + (j // cols) * row_h
            label = list(label) or ['']
            lines = [_fit(d, str(label[0]), f, tile_w - 8)] + [ln for p in label[1:] for ln in _wrap(d, p, f, tile_w - 8, n_lines)][:n_lines - 1]
            for i, line in enumerate(lines):
                d.text((x + 4, y + 3 + i * (fs + 3)), line, font=f, fill=YEL if i == 0 else WHITE)
            sh.paste(im.resize((tile_w - 4, th), Image.LANCZOS), (x + 2, y + lh))
        out.parent.mkdir(parents=True, exist_ok=True)
        sh.save(name, quality=quality)
        written.append(name)
    for old in [out] + sorted(out.parent.glob(f'{out.stem}-*{out.suffix}')):
        if old not in written and old.exists():
            old.unlink()
    return written


def run_sheet(resolved, build, args):
    """CLI: a labelled sheet of chosen frames of any video file."""
    import argparse
    ap = argparse.ArgumentParser(prog='py.py sheet')
    ap.add_argument('--src', required=True)
    ap.add_argument('--frames', required=True, help='comma list of frame indices')
    ap.add_argument('--labels', default='', help='"|"-separated labels (line breaks with ";")')
    ap.add_argument('--out', required=True)
    ap.add_argument('--title', default='')
    ap.add_argument('--cols', type=int, default=6)
    ap.add_argument('--tile', type=int, default=270)
    a = ap.parse_args(args)
    fr = [int(x) for x in a.frames.split(',') if x.strip()]
    labels = a.labels.split('|') if a.labels else [f'f{f} {f / resolved["timeline"]["fps"]:.2f} s' for f in fr]
    W, H = resolved['timeline']['w'], resolved['timeline']['h']
    tw = a.tile
    got = grab_frames(a.src, fr, (tw * 2, int(tw * 2 * H / W)))
    items = [(got[f], lab.split(';')) for f, lab in zip(fr, labels) if f in got]
    files = make_sheet(items, a.out, a.cols, tw, a.title, a.src)
    print(f"@@ sheet: {len(items)}/{len(fr)} frames -> {', '.join(str(x) for x in files)}")
    return 0 if len(items) == len(fr) else 1
