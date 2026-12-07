"""Stage "export": join the rendered clips in timeline order, apply the 2D edit fx, draw the in-world text, the screen
overlays and the spoken captions (B2 order), encode per cfg.export (Part G) and mux the mix.

    python engine/py.py export <build_dir>          (npm run video -- <project> <video> export)

Reads clips/<shot>.mp4 + .tracks.json, mix/mix.wav (picture-only with a warning when the mix is not there yet) and
carry.json (written by engine/stages/export.ts from projects/<p>/carry.yaml). Writes
  edit/picture.mp4              the edited picture, Part G encode, no sound (frames streamed through ffmpeg pipes)
  edit/layout.json              every caption/overlay box per run of frames (QA's layout checks) + the edit fx
  edit/captions.json            every caption chunk with its timing, colours and position (QA's caption checks)
  final/<project>-<video>.mp4   picture.mp4 (copied) + the mix as AAC (cfg.export.audio), -shortest, +faststart
  final/keyframes.jpg           one labelled frame per beat (its last caption chunk, settled; else its middle)
"""
import json
import shutil
import subprocess
import time
from pathlib import Path

from PIL import Image

from export.sheets import make_sheet
from overlays.layer import Layer
from post.edit_fx import EditFx, stamp_shakes


def note(msg):
    print(f'@@ {msg}', flush=True)


def probe_frames(path):
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries',
                        'stream=nb_read_packets,width,height', '-of', 'json', str(path)], capture_output=True, text=True)
    s = (json.loads(p.stdout or '{}').get('streams') or [{}])[0]
    return int(s.get('nb_read_packets', 0)), int(s.get('width', 0)), int(s.get('height', 0))


class Frames:
    """Clip frames on demand, frame-exact (one ffmpeg rgb24 decoder per clip, read in order; a repeat is cached)."""

    def __init__(self, build, W, H):
        self.build, self.W, self.H = build, W, H
        self.p, self.cur, self.pos, self.last = None, None, 0, None

    def _open(self, shot):
        self.close()
        self.p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(self.build / 'clips' / f'{shot}.mp4'),
                                   '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 23)
        self.cur, self.pos = shot, 0

    def _read(self):
        n = self.W * self.H * 3
        b = self.p.stdout.read(n)
        if len(b) != n:
            raise RuntimeError(f'clip {self.cur} ended early at frame {self.pos}')
        self.pos += 1
        return Image.frombytes('RGB', (self.W, self.H), b)

    def get(self, shot, lf):
        if self.last and self.last[0] == (shot, lf):
            return self.last[1]
        if self.cur != shot or lf < self.pos:
            self._open(shot)
        while self.pos < lf:
            self._read()
        img = self._read()
        self.last = ((shot, lf), img)
        return img

    def close(self):
        if self.p:
            self.p.kill()
            self.p.wait()
            self.p = None


def encoder(cfg, path, W, H, fps):
    V = cfg['export']['video']
    col = V.get('colour', 'bt709')
    return subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                             '-r', str(fps), '-i', '-', '-vf', f'scale=out_color_matrix={col}:out_range=tv',
                             '-c:v', V['codec'], '-preset', V['preset'], '-crf', str(V['crf']), '-maxrate', V['maxrate'],
                             '-bufsize', V['bufsize'], '-profile:v', V['profile'], '-pix_fmt', V['pixFmt'],
                             '-color_primaries', col, '-color_trc', col, '-colorspace', col, '-color_range', 'tv',
                             '-threads', str(cfg['export'].get('threads', 2)), '-r', str(fps), '-movflags', '+faststart',
                             str(path)], stdin=subprocess.PIPE)


def runs_of(per_frame):
    """Per-frame boxes -> runs of frames with the same (name, kind, group), rounded box and settled flag."""
    runs, open_ = [], {}
    for fi in range(len(per_frame)):
        seen = set()
        for b in per_frame[fi]:
            k = (b['name'], b['kind'], b.get('group'))
            seen.add(k)
            rb = [round(v, 1) for v in b['box']]
            r = open_.get(k)
            if r and r['box'] == rb and r['settled'] == b['settled'] and r['frames'][1] == fi - 1:
                r['frames'][1] = fi
            else:
                r = {'name': b['name'], 'kind': b['kind'], 'group': b.get('group'), 'frames': [fi, fi], 'box': rb,
                     'settled': b['settled'], **({'colours': b['colours']} if b.get('colours') else {})}
                runs.append(r)
                open_[k] = r
        for k in list(open_):
            if k not in seen:
                del open_[k]
    return runs


def key_frames(resolved, caps):
    """One frame per beat: the beat's last caption chunk on its 4th frame (settled), else the beat's middle."""
    out = []
    for b in resolved['timeline']['beats']:
        cs = [c for c in caps if c['beat'] == b['id'] and c['f1'] > c['f0']]
        if cs:
            c = cs[-1]
            f = min(c['f0'] + 3, c['f1'] - 1)
            lab = [f"{b['id']} {b.get('label') or ''}".strip(), f"f{f} {f / resolved['timeline']['fps']:.2f} s", c['text']]
        else:
            f = (b['f0'] + b['f1']) // 2
            lab = [f"{b['id']} {b.get('label') or ''}".strip(), f"f{f} {f / resolved['timeline']['fps']:.2f} s", '(no caption)']
        out.append((min(f, resolved['timeline']['frames'] - 1), lab))
    return out


def run_export(resolved, build, args):
    t_all = time.time()
    cfg, tl, paths = resolved['cfg'], resolved['timeline'], resolved['paths']
    W, H, fps, N = tl['w'], tl['h'], tl['fps'], tl['frames']
    edit = build / 'edit'
    final = Path(paths['final'])
    edit.mkdir(parents=True, exist_ok=True)
    final.mkdir(parents=True, exist_ok=True)
    fails = []

    # 1. every clip, frame-exact against the timeline
    tracks = {}
    for s in tl['shots']:
        clip = build / 'clips' / f"{s['id']}.mp4"
        if not clip.exists():
            fails.append(f"{s['id']}: no clip (run the render stage)")
            continue
        n, w, h = probe_frames(clip)
        ok = n == s['frames'] and (w, h) == (W, H)
        print(f"{'PASS' if ok else 'FAIL'} clip {s['id']}: {n}/{s['frames']} frames {w}x{h}")
        if not ok:
            fails.append(f"{s['id']}: {n} frames {w}x{h}, the timeline wants {s['frames']} at {W}x{H}")
        tj = build / 'clips' / f"{s['id']}.tracks.json"
        tracks[s['id']] = json.loads(tj.read_text()) if tj.exists() else {}
    if fails:
        for f in fails:
            note(f'FAIL {f}')
        return 1
    note(f"clips: {len(tl['shots'])} shots, {N} frames, all frame-exact")

    # 2. edit fx + overlays + captions
    carry = json.loads((build / 'carry.json').read_text()) if (build / 'carry.json').exists() else {}
    fx = EditFx(resolved, tracks, stamp_shakes(resolved))
    layer = Layer(resolved, tracks, fx, carry)
    for p in layer.problems:
        note(f'WARN {p}')
    rec = layer.records()
    kf = key_frames(resolved, rec['captions'])
    want = {f for f, _ in kf}

    # 3. the frames: clip -> in-world text -> edit fx -> screen overlays -> captions -> x264 (Part G)
    pic_path = edit / 'picture.mp4'
    enc = encoder(cfg, pic_path, W, H, fps)
    frames = Frames(build, W, H)
    per_frame, grabs = [], {}
    t0 = time.time()
    try:
        for fi in range(N):
            shot, lf = fx.src(fi)
            img = frames.get(shot, lf)
            img = fx.grade(img, shot)
            if layer.world_ovs:
                img = img.copy()
            wb = layer.world(img, fi)
            pic, win, info = fx.picture(fi, img)
            ov, boxes = layer.screen(fi, win, wb)
            if ov is not None:
                pic = pic.convert('RGBA')
                pic.alpha_composite(ov)
                pic = pic.convert('RGB')
            enc.stdin.write(pic.tobytes())
            per_frame.append(boxes)
            if fi in want:
                grabs[fi] = pic.resize((W // 2, H // 2), Image.LANCZOS)
            if fi % 150 == 0 and fi:
                note(f'export frame {fi}/{N} ({fi / (time.time() - t0):.1f} fps)')
    finally:
        frames.close()
        enc.stdin.close()
        enc.wait()
    secs = time.time() - t0
    fps_meas = N / secs if secs else 0
    n_out = probe_frames(pic_path)[0]
    ok_pic = enc.returncode == 0 and n_out == N
    print(f"{'PASS' if ok_pic else 'FAIL'} picture: {n_out}/{N} frames in {secs:.1f} s ({fps_meas:.2f} fps)")
    note(f'picture {n_out}/{N} frames, {fps_meas:.2f} fps (decode + edit + overlays + x264 {cfg["export"]["video"]["preset"]})')
    if not ok_pic:
        fails.append(f'picture.mp4 has {n_out} frames, want {N}')

    # 4. mux with the mix (Part G audio), or picture only
    out = final / f"{resolved['project']}-{resolved['video']}.mp4"
    mix = build / 'mix' / 'mix.wav'
    A = cfg['export']['audio']
    if mix.exists():
        p = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(pic_path), '-i', str(mix), '-map', '0:v:0', '-map', '1:a:0',
                            '-c:v', 'copy', '-c:a', A['codec'], '-b:a', A['bitrate'], '-ar', str(A['sampleRate']), '-ac', str(A['channels']),
                            *cfg['export'].get('flags', ['-shortest', '-movflags', '+faststart']), str(out)], capture_output=True, text=True)
        if p.returncode:
            fails.append(f'mux: {p.stderr.strip()[-300:]}')
        audio = 'with mix/mix.wav'
    else:
        shutil.copyfile(pic_path, out)
        audio = 'PICTURE ONLY (no mix/mix.wav yet)'
        note('WARN no mix/mix.wav yet: the final MP4 has no sound; run the mix stage, then export again')
    mb = out.stat().st_size / 1e6 if out.exists() else 0
    ok_size = mb < cfg['export'].get('maxMB', 100)
    print(f"{'PASS' if ok_size else 'FAIL'} final {out.name}: {mb:.2f} MB, {audio}")
    if not ok_size:
        fails.append(f'{out.name} is {mb:.1f} MB (limit {cfg["export"]["maxMB"]} MB)')

    # 5. records and the key-frame sheet
    (edit / 'layout.json').write_text(json.dumps({
        'how': 'Every caption and overlay box the export drew (engine/export/stage.py), per run of frames (inclusive) with '
               'the same box; settled = past its pop-in (F6: checked from its 4th frame, the end card after its bounce).',
        'fps': fps, 'frames': N, 'size': [W, H], 'safe': list(layer.env.safe), 'boxes': runs_of(per_frame),
        'fx': fx.records()}, separators=(',', ':')))
    (edit / 'captions.json').write_text(json.dumps({'fps': fps, **rec}, indent=1))
    sheet = make_sheet([(grabs[f], lab) for f, lab in kf if f in grabs], final / 'keyframes.jpg',
                       cols=cfg['export'].get('sheet', {}).get('cols', 6), tile_w=cfg['export'].get('sheet', {}).get('tileW', 270),
                       title=f"{resolved['project']}/{resolved['video']} key frames (one per beat)",
                       subtitle=f"Local three.js render + engine 2D edit. {out.name}: {N} frames, {N / fps:.2f} s",
                       max_side=cfg['export'].get('sheet', {}).get('maxSide', 8000))
    (edit / 'export.json').write_text(json.dumps({
        'final': str(out), 'mb': round(mb, 3), 'audio': mix.exists(), 'frames': N, 'frames_out': n_out, 'fps': round(fps_meas, 2),
        'seconds': round(time.time() - t_all, 1), 'sheet': [str(p) for p in sheet], 'captions': len(rec['captions']),
        'problems': layer.problems, 'notes': layer.notes, 'fails': fails}, indent=1))
    for f in fails:
        note(f'FAIL {f}')
    return 1 if fails else 0
