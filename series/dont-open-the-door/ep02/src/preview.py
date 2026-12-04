#!/usr/bin/env python3
"""Part 2 v2 ("Your Own Voice"), step 4: the full picture + voice PREVIEW of the animated cut, built exactly per
edit/timeline.json, plus the review sheets and the sync checks. Re-run it after any clip is re-rendered.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/preview.py
    ... preview.py --sheets-only     # keep the preview mp4s as they are; redo the checks and the sheets
    ... preview.py --no-punch        # a plain cut, without timeline.json's two edit punch-ins
    ... preview.py --small-only      # keep the full preview; re-make the 540x960 copy, the checks and the sheets
    ... preview.py --crf 18 --small-crf 19 --small-mb 22

1. Picture, in timeline order, frame-exact:
   - kind 'clip': render/clips/<ID>.mp4, which must hold exactly the segment's `frames` (asserted while decoding);
   - kind 'black' (B14): true black, RGB 0, for the whole span;
   - kind 'freeze' (B20): the frame named by the segment's `source` (the S12 clip's last frame) held for its full length.
   timeline.json 'punch_ins' are applied, because they are part of the cut: punch-nuggets (S08: a snap to 120% about
   fix_px on 'nuggets', held to the cut) and punch-freeze (100% -> the punch's zoom, eased out over ease_out_frames about
   fix_px; VIDEO_RULES C5 asks 120%, the fix pass set 104.5% to keep the circle inside the safe zone). A punch
   scales the frame about fix_px, so that pixel stays put. Nothing else of the edit is here: no captions, overlays,
   freeze flash/tint/circle, frame shakes, end card, sound effects or music (step 5).
2. Sound: audio/voice-track.wav (the locked voices) from t = 0, as AAC 48 kHz.
3. Writes storyboard/anim/preview-v2-picture-voice.mp4 (1080x1920, 30 fps, yuv420p, H.264 crf --crf + AAC 192k) and
   storyboard/anim/preview-v2-540x960.mp4 (a smaller copy for showing in chat: crf --small-crf, capped under --small-mb).
4. Checks, asserted (exit 1 on a failure):
   - ffprobe -count_frames: exactly timeline 'frames' (2232) video frames, 30 fps, 1080x1920 / 540x960, yuv420p,
     video duration = timeline 'duration' (74.40 s), audio and video both start at 0;
   - the decoded AAC lines up with the WAV at lag 0 (+-1 sample) in a window at the start, the middle and the end, so
     the voices neither start late nor drift;
   - every frame of the preview is its timeline source frame: per segment the preview is compared with the source
     clip shifted by -2..+2 frames and the best shift must be 0; each frame's own difference must be small;
   - BLACK is black; FREEZE is the held source frame (with the punch).
   Reported (in storyboard/anim/preview-v2-check.json and on stdout): each beat start's frame and setup against
   beats.json's shots, each approved storyboard still against the preview frame at its beat time, every timeline
   event's frame, segment and identity check, every cut's frame.
5. Sheets (storyboard/anim/, frames read back from the preview mp4; labels outside the frames only):
   clips-keyframes-sheet.jpg  one row per segment: first frame, its sync events, last frame (episode frame + time)
   cuts-sheet.jpg             every cut: the last frame before it and the first frame after it, with the word gap
   events-sheet.jpg           every beat start and every timeline event on its frame
"""
import argparse
import json
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

EP = Path(__file__).resolve().parents[1]
ANIM = EP / 'storyboard' / 'anim'
FULL = ANIM / 'preview-v2-picture-voice.mp4'
SMALL = ANIM / 'preview-v2-540x960.mp4'
CHECK = ANIM / 'preview-v2-check.json'
WAV = EP / 'audio' / 'voice-track.wav'
W, H, FPS = 1080, 1920, 30
SW, SH = 360, 640  # frames are read back at this size for the sheets and the checks
LW, LH = 90, 160  # the low-res grey the frame-identity check compares (4x4 blocks of SW x SH)
FONT_B = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
FONT_M = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
BG, YEL, GREY, WHITE, RED = (24, 24, 28), (255, 230, 0), (215, 215, 215), (255, 255, 255), (255, 90, 90)
SHIFTS = (-2, -1, 0, 1, 2)
ID_MAX = 2.5  # max mean |difference| (0-255, low-res grey) between a preview frame and its source frame (encode noise)


def ease_out(p):  # cubic ease-out (Part 1's edit helper), used by the freeze punch-in
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


# ----------------------------------------------------------------------------- timeline
def load():
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    beats = json.loads((EP / 'beats.json').read_text())['beats']
    stills = json.loads((EP / 'storyboard' / 'frames.json').read_text())
    return tl, beats, stills


def check_timeline(tl):
    assert tl['fps'] == FPS and list(tl['size']) == [W, H], 'timeline fps/size'
    n = 0
    for s in tl['segments']:
        assert s['frame0'] == n, f"{s['id']}: starts at f{s['frame0']}, the previous segment ends at f{n}"
        assert s['frame1'] - s['frame0'] == s['frames'], f"{s['id']}: frames"
        assert s['kind'] in ('clip', 'black', 'freeze'), f"{s['id']}: kind {s['kind']}"
        n = s['frame1']
    assert n == tl['frames'] == round(tl['duration'] * FPS), f'timeline covers {n} frames, wants {tl["frames"]}'
    for s in tl['segments']:
        if s['kind'] == 'freeze':
            src = next(x for x in tl['segments'] if x['id'] == s['source']['segment'])
            assert s['source']['local_frame'] == src['frames'] - 1, 'the freeze holds the source clip\'s LAST frame'
    return tl['frames']


def setup_of(tl, s):
    if s['kind'] == 'clip':
        return Path(s['scene']).stem
    if s['kind'] == 'freeze':
        return setup_of(tl, next(x for x in tl['segments'] if x['id'] == s['source']['segment']))
    return None


def punches(tl, on=True):
    """timeline.json's punch_ins: zoom about fix_px from `frame` to `to_frame` (exclusive); snap, or eased out."""
    if not on:
        return []
    return [dict(id=p['id'], segment=p['segment'], f0=p['frame'], f1=p['to_frame'], zoom=p['zoom'],
                 ease=0 if p.get('snap') else p.get('ease_out_frames', 0), fix=tuple(p['fix_px'])) for p in tl.get('punch_ins', [])]


def punch_at(P, fi):
    for p in P:
        if p['f0'] <= fi < p['f1']:
            k = ease_out((fi - p['f0']) / p['ease']) if p['ease'] else 1.0
            return 1 + (p['zoom'] - 1) * k, p['fix'], p['id']
    return None


def apply_punch(arr, pu):
    """Scale an RGB frame (any size) by zoom about fix (given in 1080x1920 pixels): that pixel stays where it is."""
    if pu is None or abs(pu[0] - 1) < 1e-9:
        return arr
    zoom, fix = pu[0], pu[1]
    h, w = arr.shape[:2]
    fx, fy = fix[0] * w / W, fix[1] * h / H
    x0, y0 = fx - fx / zoom, fy - fy / zoom
    im = Image.fromarray(arr).transform((w, h), Image.EXTENT, (x0, y0, x0 + w / zoom, y0 + h / zoom), resample=Image.BICUBIC)
    return np.asarray(im)


# ----------------------------------------------------------------------------- decode / encode
class Decoder:
    """Frames of a video as RGB uint8 arrays, in order (optionally scaled with lanczos)."""

    def __init__(self, path, size=None):
        assert Path(path).exists(), f'missing {path}'
        self.w, self.h = size or (W, H)
        vf = ['-vf', f'scale={self.w}:{self.h}:flags=lanczos'] if size else []
        self.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(path), *vf, '-f', 'rawvideo',
                                   '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 24)
        self.nb = self.w * self.h * 3

    def read(self):
        b = self.p.stdout.read(self.nb)
        if len(b) < self.nb:
            return None
        return np.frombuffer(b, np.uint8).reshape(self.h, self.w, 3)

    def close(self):
        if self.p.poll() is None:
            self.p.kill()
        self.p.stdout.close()
        self.p.wait()


def clip_frames(s, size=None):
    """Every frame of a clip segment; asserts the clip has exactly the segment's frame count."""
    d = Decoder(EP / s['clip'], size)
    try:
        for i in range(s['frames']):
            fr = d.read()
            if fr is None:
                raise SystemExit(f"!! {s['id']}: {s['clip']} has {i} frames, the timeline wants {s['frames']}")
            yield i, fr
        if d.read() is not None:
            raise SystemExit(f"!! {s['id']}: {s['clip']} has more than the {s['frames']} frames the timeline wants")
    finally:
        d.close()


def nth_frame(seg, n, size=None):
    for i, fr in clip_frames(seg, size):
        if i == n:
            return fr.copy()
    raise SystemExit(f"!! {seg['id']}: no frame {n}")


def source_frames(tl, P, size=None):
    """(episode frame, segment, local frame, RGB frame) for every frame of the episode, in order."""
    segs = {s['id']: s for s in tl['segments']}
    w, h = size or (W, H)
    for s in tl['segments']:
        if s['kind'] == 'clip':
            for i, fr in clip_frames(s, size):
                fi = s['frame0'] + i
                yield fi, s, i, apply_punch(fr, punch_at(P, fi))
        elif s['kind'] == 'black':
            rgb = tuple(s.get('rgb', (0, 0, 0)))
            blk = np.empty((h, w, 3), np.uint8)
            blk[:] = rgb
            for i in range(s['frames']):
                yield s['frame0'] + i, s, i, blk
        else:  # freeze
            base = nth_frame(segs[s['source']['segment']], s['source']['local_frame'], size)
            for i in range(s['frames']):
                fi = s['frame0'] + i
                yield fi, s, i, apply_punch(base, punch_at(P, fi))


def build(tl, P, crf, preset):
    ANIM.mkdir(parents=True, exist_ok=True)
    tmp = FULL.with_name(FULL.stem + '.part.mp4')
    cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-framerate', str(FPS), '-i', '-',
           '-i', str(WAV), '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', preset, '-crf', str(crf), '-g', '60',
           '-threads', '3', '-pix_fmt', 'yuv420p', '-colorspace', 'bt470bg', '-color_range', 'tv',
           '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', str(tmp)]
    enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n, t0 = 0, time.time()
    for fi, s, i, fr in source_frames(tl, P):
        assert fi == n, f'frame order: got f{fi}, expected f{n}'
        enc.stdin.write(np.ascontiguousarray(fr).tobytes())
        n += 1
        if n % 300 == 0:
            print(f'  f{n}/{tl["frames"]} ({s["id"]})  {time.time() - t0:.0f} s', flush=True)
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit('!! the encoder failed')
    assert n == tl['frames'], f'wrote {n} frames, the timeline has {tl["frames"]}'
    tmp.replace(FULL)
    print(f'wrote {FULL.relative_to(EP)}: {n} frames in {time.time() - t0:.0f} s, {FULL.stat().st_size / 1e6:.1f} MB')


def make_small(tl, target_mb, crf):
    """The chat copy: 540x960, capped-CRF H.264 (the cap keeps it under target_mb), AAC 128k from the WAV."""
    dur = tl['duration']
    maxrate = int((target_mb * 8e6 / dur - 128e3) * 0.92 / 1000)
    tmp = SMALL.with_name(SMALL.stem + '.part.mp4')
    for _ in range(4):
        cmd = ['ffmpeg', '-y', '-v', 'error', '-i', str(FULL), '-i', str(WAV), '-map', '0:v:0', '-map', '1:a:0',
               '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf),
               '-maxrate', f'{maxrate}k', '-bufsize', f'{2 * maxrate}k', '-g', '60', '-threads', '3', '-pix_fmt', 'yuv420p',
               '-colorspace', 'bt470bg', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000',
               '-movflags', '+faststart', str(tmp)]
        subprocess.run(cmd, check=True)
        mb = tmp.stat().st_size / 1e6
        if mb <= target_mb:
            break
        maxrate = int(maxrate * 0.85)
    tmp.replace(SMALL)
    print(f'wrote {SMALL.relative_to(EP)}: {mb:.1f} MB (video capped at {maxrate} kb/s)')


# ----------------------------------------------------------------------------- container + audio checks
def probe(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries',
                          'stream=index,codec_type,codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames,duration,start_time,'
                          'sample_rate,channels:format=duration,size', '-of', 'json', str(path)],
                         capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    v = next(s for s in j['streams'] if s['codec_type'] == 'video')
    a = next(s for s in j['streams'] if s['codec_type'] == 'audio')
    return {'file': str(path.relative_to(EP)), 'size_mb': round(int(j['format']['size']) / 1e6, 2),
            'video': {'codec': v['codec_name'], 'size': [v['width'], v['height']], 'pix_fmt': v['pix_fmt'], 'fps': v['r_frame_rate'],
                      'frames_counted': int(v['nb_read_frames']), 'duration': float(v['duration']), 'start': float(v['start_time'])},
            'audio': {'codec': a['codec_name'], 'rate': int(a['sample_rate']), 'channels': a['channels'],
                      'duration': float(a['duration']), 'start': float(a['start_time'])},
            'container_duration': float(j['format']['duration'])}


def check_probe(pr, tl, size):
    v, a = pr['video'], pr['audio']
    errs = []
    if v['frames_counted'] != tl['frames']:
        errs.append(f"{pr['file']}: {v['frames_counted']} video frames, the timeline has {tl['frames']}")
    if v['size'] != list(size) or v['pix_fmt'] != 'yuv420p' or v['fps'] != f'{FPS}/1' or v['codec'] != 'h264':
        errs.append(f"{pr['file']}: video {v['codec']} {v['size']} {v['pix_fmt']} {v['fps']}")
    if abs(v['duration'] - tl['duration']) > 1e-3 or abs(v['start']) > 1e-3:
        errs.append(f"{pr['file']}: video runs {v['start']}..{v['duration']} s, the timeline {tl['duration']} s")
    if a['codec'] != 'aac' or abs(a['start']) > 1e-3 or abs(a['duration'] - tl['duration']) > 0.03:
        errs.append(f"{pr['file']}: audio {a['codec']} starts {a['start']} s, runs {a['duration']} s")
    return errs


def audio_check(path, tl):
    """Decode the mp4's AAC and find its lag against the WAV in a 2 s speech window at the start, middle and end."""
    import soundfile as sf
    ref, sr = sf.read(str(WAV), dtype='float32', always_2d=True)
    ch = ref.shape[1]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a:0', '-f', 'f32le', '-ac', str(ch), '-ar', str(sr), '-'],
                         capture_output=True, check=True).stdout
    dec = np.frombuffer(raw, np.float32).reshape(-1, ch)
    a, b = ref.mean(1), dec.mean(1)
    L, M = 2 * sr, sr // 20  # 2 s windows, +-50 ms of lag searched
    third = len(a) // 3
    hop = sr // 10
    # where a window may start: inside the first 6 s, the middle third, the last 6 s (each window ends inside its span)
    spans = [(M, 6 * sr - L), (third, 2 * third - L), (len(a) - 6 * sr, len(a) - L - M)]
    out = {'wav_s': round(len(a) / sr, 4), 'decoded_s': round(len(b) / sr, 4), 'windows': []}
    errs = []
    if abs(len(a) - len(b)) > sr // 50:
        errs.append(f'audio length: wav {len(a) / sr:.3f} s, decoded {len(b) / sr:.3f} s')
    for lo, hi in spans:  # the loudest 2 s window (speech) in each span
        k = (hi - lo) // hop + 1  # candidate starts lo, lo + hop, ...
        e = (a[lo:lo + (k - 1) * hop + L].reshape(-1, hop) ** 2).sum(1)
        win = np.convolve(e, np.ones(L // hop), 'valid')[:k]
        s0 = lo + int(np.argmax(win)) * hop
        x, y = a[s0:s0 + L], b[s0 - M:s0 + L + M]
        n = 1 << int(np.ceil(np.log2(len(y) + len(x))))
        c = np.fft.irfft(np.fft.rfft(y, n) * np.conj(np.fft.rfft(x, n)), n)[:2 * M + 1]
        lag = int(np.argmax(c)) - M
        yy = b[s0:s0 + L]
        r0 = float(np.dot(x, yy) / (np.linalg.norm(x) * np.linalg.norm(yy) + 1e-12))
        out['windows'].append({'t': round(s0 / sr, 3), 'lag_samples': lag, 'corr_at_lag0': round(r0, 4)})
        if abs(lag) > 1 or r0 < 0.97:
            errs.append(f'audio at {s0 / sr:.2f} s: lag {lag} samples, correlation {r0:.3f}')
    return out, errs


# ----------------------------------------------------------------------------- frame checks + sheets
def grey(fr):
    g = fr[..., 0] * 0.299 + fr[..., 1] * 0.587 + fr[..., 2] * 0.114
    return g.reshape(LH, SH // LH, LW, SW // LW).mean(axis=(1, 3)).astype(np.float32)


def mad(a, b):
    return float(np.abs(a - b).mean())


def still_targets(tl, stills):
    """Each approved storyboard still (and its 'also' uses) -> the episode frame where the animation passes it."""
    out = []
    span = {b['beat']: b for b in stills['beat_sheet']}
    for st in stills['frames']:
        for beat, t in [(st['beat'], st['t'])] + [(x['beat'], x['t']) for x in st.get('also', [])]:
            black = [f for f in span.get(beat, {}).get('frames', []) if 'black_to' in f and f.get('to', 0) <= t < f['black_to']]
            cands = [(s, b) for s in tl['segments'] for b in s['beats'] if b['beat'] == beat and setup_of(tl, s) == st['setup']]
            if not cands:
                out.append({'file': st['file'], 'beat': beat, 't': t, 'frame': None, 'note': 'no segment of this setup in the beat'})
                continue
            s, b = cands[0]
            lf = round((t - b['beat_t0']) * FPS)
            clamp = min(max(lf, 0), s['frames'] - 1)
            note = ''
            if black:
                note = "the edit holds black here (3D reference only); compared with the segment's last frame"
            elif clamp != lf:
                note = f'beat time falls {lf - clamp:+d} f outside {s["id"]}; its {"last" if lf > clamp else "first"} frame used'
            out.append({'file': st['file'], 'beat': beat, 't': t, 'segment': s['id'], 'local_frame': clamp,
                        'frame': s['frame0'] + clamp, 'note': note})
    return out


def key_frames(s, still_at):
    """Up to 6 local frames per segment: first and last, the approved stills it passes through (still_at: local frame
    -> file), then its sync events (moving ones before edit-only ones), then fill; each added frame is the candidate
    farthest from the frames already picked, so the row spreads over the take."""
    n = s['frames']
    if s['kind'] == 'black':
        return [0, n // 2, n - 1]
    if s['kind'] == 'freeze':
        return sorted({0, 3, 8, n // 2, n - 1})
    pick = [0, n - 1]
    tiers = [sorted(still_at), sorted({e['local_frame'] for e in s['events'] if not e['edit_only']}),
             sorted({e['local_frame'] for e in s['events'] if e['edit_only']}), list(range(n))]
    for tier in tiers:
        while len(pick) < 6:
            far = [(min(abs(c - p) for p in pick), c) for c in tier if min(abs(c - p) for p in pick) >= 2]
            if not far:
                break
            pick.append(max(far)[1])
    return sorted(pick)


def analyse(tl, beats, stills, P, N):
    segs = tl['segments']
    by_id = {s['id']: s for s in segs}
    seg_at = [None] * N
    for s in segs:
        for f in range(s['frame0'], s['frame1']):
            seg_at[f] = s
    targets = still_targets(tl, stills)
    still_at = {}
    for t in targets:
        if t.get('frame') is not None and not t['note'].startswith('the edit holds black'):
            still_at.setdefault(t['segment'], {})[t['local_frame']] = t['file'][:-4]
    keys = {s['id']: [s['frame0'] + f for f in key_frames(s, still_at.get(s['id'], {}))] for s in segs}
    want = ({f for v in keys.values() for f in v} | {c['frame'] - 1 for c in tl['cuts']} | {c['frame'] for c in tl['cuts']}
            | {e['frame'] for e in tl['events']} | {round(b['start'] * FPS) for b in beats}
            | {t['frame'] for t in targets if t['frame'] is not None})

    # 1. every source clip, low-res grey; RGB kept where a punch needs it (punch window +-2 frames, the freeze source)
    print('reading the source clips ...', flush=True)
    exp, keep = {}, {}
    need = {}
    for p in P:
        s = by_id[p['segment']]
        if s['kind'] == 'clip':
            need.setdefault(s['id'], set()).update(range(p['f0'] - s['frame0'] - 2, p['f1'] - s['frame0'] + 2))
    for s in segs:
        if s['kind'] == 'freeze':  # the held frame and the two before it (for the shift check)
            src = by_id[s['source']['segment']]
            need.setdefault(src['id'], set()).update(range(src['frames'] - 3, src['frames']))
    for s in segs:
        if s['kind'] != 'clip':
            continue
        g = np.empty((s['frames'], LH, LW), np.float32)
        for i, fr in clip_frames(s, (SW, SH)):
            g[i] = grey(fr)
            if i in need.get(s['id'], ()):
                keep[(s['id'], i)] = fr.copy()
        exp[s['id']] = g

    def expected(s, j, fi):
        """low-res grey of what preview frame fi shows if it is source frame j of segment s (clip or freeze source)"""
        pu = punch_at(P, fi)
        if s['kind'] == 'freeze':
            src = by_id[s['source']['segment']]
            return grey(apply_punch(keep[(src['id'], j)], pu))
        if pu is None or abs(pu[0] - 1) < 1e-9:
            return exp[s['id']][j]
        return grey(apply_punch(keep[(s['id'], j)], pu))

    # 2. the preview, frame by frame
    print('reading the preview back ...', flush=True)
    d = Decoder(FULL, (SW, SH))
    kept = {}
    per_seg = {s['id']: {sh: [] for sh in SHIFTS} for s in segs}
    d0s = [0.0] * N
    blackmax = 0
    errs = []
    for fi in range(N):
        fr = d.read()
        if fr is None:
            errs.append(f'preview ends after {fi} frames')
            break
        if fi in want:
            kept[fi] = fr.copy()
        s = seg_at[fi]
        g = grey(fr)
        l = fi - s['frame0']
        if s['kind'] == 'clip':
            for sh in SHIFTS:
                if 0 <= l + sh < s['frames'] and (punch_at(P, fi) is None or (s['id'], l + sh) in keep):
                    dv = mad(g, expected(s, l + sh, fi))
                    per_seg[s['id']][sh].append(dv)
                    if sh == 0:
                        d0s[fi] = dv
        elif s['kind'] == 'black':
            blackmax = max(blackmax, int(fr.max()))
            d0s[fi] = float(fr.mean())
        else:
            src = by_id[s['source']['segment']]
            lf = s['source']['local_frame']
            for sh in (-2, -1, 0):
                dv = mad(g, expected(s, lf + sh, fi))
                per_seg[s['id']][sh].append(dv)
                if sh == 0:
                    d0s[fi] = dv
    if d.read() is not None:
        errs.append(f'the preview has more than {N} frames')
    d.close()

    seg_rep = []
    for s in segs:
        r = {'id': s['id'], 'kind': s['kind'], 'frames': [s['frame0'], s['frame1']]}
        if s['kind'] == 'black':
            r['max_rgb'] = blackmax
            if blackmax > 2:
                errs.append(f'BLACK is not black: max RGB {blackmax}')
        else:
            mean = {sh: float(np.mean(v)) for sh, v in per_seg[s['id']].items() if v}
            best = min(mean, key=mean.get)
            mx = max(d0s[s['frame0']:s['frame1']])
            r.update({'shift_mean_diff': {str(k): round(v, 3) for k, v in mean.items()}, 'best_shift': best,
                      'max_frame_diff': round(mx, 3)})
            if best != 0 and mean[best] < mean[0] - 0.02:
                errs.append(f"{s['id']}: the preview matches its source best shifted {best:+d} frames")
            if mx > ID_MAX:
                errs.append(f"{s['id']}: a preview frame differs from its source by {mx:.2f} (> {ID_MAX})")
        seg_rep.append(r)

    # 3. beats: the frame at each beat start, and the setups on screen during the beat, against beats.json
    beat_rep = []
    for b in beats:
        f, f1 = round(b['start'] * FPS), round(b['end'] * FPS)
        s = seg_at[f]
        on = []
        for x in range(f, min(f1, N)):
            su = setup_of(tl, seg_at[x]) or seg_at[x]['id']
            if su not in on:
                on.append(su)
        shots = b['shots']
        ok = setup_of(tl, s) == shots[0] and [x for x in on if x != 'BLACK'] == shots and any(x['beat'] == b['id'] for x in s['beats'])
        beat_rep.append({'beat': b['id'], 'start': b['start'], 'frame': f, 'segment': s['id'], 'local_frame': f - s['frame0'],
                         'on_screen': on, 'beats_json_shots': shots, 'ok': ok})
        if not ok:
            errs.append(f"{b['id']}: starts on {s['id']} (setups {on}); beats.json has {shots}")

    # 4. approved stills vs the preview frame at their beat time (blurred mean |diff|, 0-255, at 360x640)
    still_rep = []
    for t in targets:
        if t['frame'] is None:
            still_rep.append(t)
            continue
        ap = Image.open(EP / 'storyboard' / t['file']).convert('RGB').resize((SW, SH), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
        pv = Image.fromarray(kept[t['frame']]).filter(ImageFilter.GaussianBlur(1.2))
        dd = np.abs(np.asarray(ap, np.float32) - np.asarray(pv, np.float32))
        t.update({'mean_diff': round(float(dd.mean()), 2), 'p99_diff': round(float(np.percentile(dd, 99)), 1)})
        still_rep.append(t)

    # 5. events: on their frame, in their segment, identity-checked
    ev_rep = []
    for e in tl['events']:
        s = seg_at[e['frame']]
        ok = s['id'] == e['segment'] and e['frame'] - s['frame0'] == e['local_frame'] and abs(e['t'] - e['frame'] / FPS) < 0.5 / FPS
        ev_rep.append({'id': e['id'], 'frame': e['frame'], 't': e['t'], 'segment': s['id'], 'local_frame': e['frame'] - s['frame0'],
                       'edit_only': e['edit_only'], 'frame_diff_vs_source': round(d0s[e['frame']], 3), 'ok': ok})
        if not ok:
            errs.append(f"event {e['id']}: f{e['frame']} is {s['id']} L{e['frame'] - s['frame0']}, the timeline says {e['segment']} L{e['local_frame']}")

    # 6. cuts: on segment boundaries
    cut_rep = []
    bounds = {s['frame0']: s for s in segs}
    for c in tl['cuts']:
        s = bounds.get(c['frame'])
        ok = s is not None and s['id'] == c['to'] and seg_at[c['frame'] - 1]['id'] == c['from']
        cut_rep.append({'frame': c['frame'], 't': c['t'], 'from': c['from'], 'to': c['to'], 'ok': ok,
                        'diff_last_before': round(d0s[c['frame'] - 1], 3), 'diff_first_after': round(d0s[c['frame']], 3)})
        if not ok:
            errs.append(f"cut f{c['frame']} {c['from']}->{c['to']} is not on a segment boundary")
    return dict(segments=seg_rep, beats=beat_rep, stills=still_rep, events=ev_rep, cuts=cut_rep), errs, kept, keys, seg_at, still_at


# ----------------------------------------------------------------------------- drawing
def F(sz, bold=True):
    return ImageFont.truetype(FONT_B if bold else FONT_M, sz)


def thumb(fr, w):
    return Image.fromarray(fr).resize((w, w * 16 // 9), Image.LANCZOS)


def fit(d, txt, f, w):
    while txt and d.textlength(txt, font=f) > w:
        txt = txt[:-2] + '…' if len(txt) > 2 else ''
    return txt


def lines_in(d, xy, rows, w, size, gap=4):
    x, y = xy
    for txt, col, bold in rows:
        f = F(size, bold)
        d.text((x, y), fit(d, txt, f, w), font=f, fill=col)
        y += size + gap
    return y


def keyframes_sheet(tl, P, kept, keys, still_at, out):
    TW, TH, LBL, PAD, CAP = 192, 341, 250, 8, 98
    segs = tl['segments']
    rowh = CAP + TH + 18
    sh = Image.new('RGB', (LBL + 6 * (TW + PAD) + PAD, 96 + len(segs) * rowh), BG)
    d = ImageDraw.Draw(sh)
    d.text((14, 12), 'Part 2 v2 preview: key frames of every segment, read from the final cut', font=F(30), fill=WHITE)
    d.text((14, 54), 'Local three.js renders (not AI). Per frame: episode frame + time / local frame / sync event on it / '
                     '= the approved still it passes. Frames read from preview-v2-picture-voice.mp4 (punch-ins applied).',
           font=F(19, False), fill=GREY)
    ev = {}
    for e in tl['events']:
        ev.setdefault(e['frame'], []).append(e['id'] + (' (edit)' if e['edit_only'] else ''))
    for r, s in enumerate(segs):
        y = 96 + r * rowh
        d.line((0, y - 4, sh.width, y - 4), fill=(70, 70, 78), width=2)
        what = Path(s['scene']).name if s['kind'] == 'clip' else ('true black (edit)' if s['kind'] == 'black'
                                                                   else f"{s['source']['segment']} last frame held (edit)")
        lines_in(d, (14, y + 8), [(s['id'], YEL, True)], LBL - 20, 40)
        lines_in(d, (14, y + 62), [(what, WHITE, False), ('+'.join(b['beat'] for b in s['beats']), WHITE, True),
                                   (f"{s['start']:.3f}-{s['end']:.3f} s", GREY, False), (f"f{s['frame0']}-{s['frame1'] - 1}", GREY, False),
                                   (f"{s['frames']} frames", GREY, False)], LBL - 20, 21, 7)
        for k, fi in enumerate(keys[s['id']]):
            x = LBL + PAD + k * (TW + PAD)
            l = fi - s['frame0']
            tag = ', '.join(ev.get(fi, [])) or ('first' if l == 0 else 'last' if l == s['frames'] - 1 else '')
            pu = punch_at(P, fi)
            if pu and abs(pu[0] - 1) > 1e-6:
                tag = (tag + ' ' if tag else '') + f'[{pu[0] * 100:.1f}%]'
            st = still_at.get(s['id'], {}).get(l)
            lines_in(d, (x, y + 4), [(f'f{fi}  {fi / FPS:.2f} s', YEL, True), (f'L{l}', GREY, False), (tag, WHITE, False),
                                     (f'= {st}' if st else '', (120, 220, 255), True)], TW, 19, 4)
            sh.paste(thumb(kept[fi], TW), (x, y + CAP))
    sh.save(out, quality=86)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


def cuts_sheet(tl, kept, seg_at, out):
    TW, TH, GAP, PER = 270, 480, 8, 3
    cuts = tl['cuts']
    tile_w, head, sub = 2 * TW + GAP, 104, 30
    tile_h = head + TH + sub + 26
    rows = (len(cuts) + PER - 1) // PER
    sh = Image.new('RGB', (PER * (tile_w + 30) + 30, 100 + rows * tile_h), BG)
    d = ImageDraw.Draw(sh)
    d.text((16, 12), f'Part 2 v2 preview: every cut ({len(cuts)}), last frame before | first frame after', font=F(30), fill=WHITE)
    d.text((16, 54), 'Local three.js renders (not AI), read from preview-v2-picture-voice.mp4. Head: cut frame, episode time, '
                     'the words either side (ms of clear air).', font=F(19, False), fill=GREY)
    for k, c in enumerate(cuts):
        x, y = 30 + (k % PER) * (tile_w + 30), 100 + (k // PER) * tile_h
        g = c['gap']
        lines_in(d, (x, y), [(f"{k + 1}. f{c['frame']}  {c['t']:.3f} s   {c['from']} -> {c['to']}  ({c['beat']} {c['kind']})", YEL, True),
                             (f"after {g['after']}  (+{g['clear_after_ms']} ms)", WHITE, False),
                             (f"before {g['before']}  (-{g['clear_before_ms']} ms)", WHITE, False)], tile_w, 21, 7)
        for j, fi in enumerate((c['frame'] - 1, c['frame'])):
            s = seg_at[fi]
            sh.paste(thumb(kept[fi], TW), (x + j * (TW + GAP), y + head))
            lines_in(d, (x + j * (TW + GAP), y + head + TH + 4),
                     [(f"{'last' if j == 0 else 'first'} f{fi}  {s['id']} L{fi - s['frame0']}", GREY, False)], TW, 19)
    sh.save(out, quality=86)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


def events_sheet(tl, beats, kept, seg_at, out):
    TW, COLS, CAP = 162, 10, 76
    items = [(round(b['start'] * FPS), 0, f"{b['id']} START", True) for b in beats]
    items += [(e['frame'], 1, e['id'] + (' (edit)' if e['edit_only'] else ''), False) for e in tl['events']]
    items.sort()
    TH = TW * 16 // 9
    rows = (len(items) + COLS - 1) // COLS
    sh = Image.new('RGB', (COLS * (TW + 8) + 8, 96 + rows * (CAP + TH + 12)), BG)
    d = ImageDraw.Draw(sh)
    d.text((12, 12), f'Part 2 v2 preview: each beat start ({len(beats)}) and timeline sync event ({len(tl["events"])}) on its frame',
           font=F(26), fill=WHITE)
    d.text((12, 52), 'Local three.js renders (not AI), read from preview-v2-picture-voice.mp4. (edit) = made in step 5, '
                     'nothing moves for it here.', font=F(17, False), fill=GREY)
    for k, (fi, _, name, is_beat) in enumerate(items):
        x, y = 8 + (k % COLS) * (TW + 8), 96 + (k // COLS) * (CAP + TH + 12)
        s = seg_at[fi]
        lines_in(d, (x, y), [(f'f{fi}  {fi / FPS:.2f} s', YEL, True), (f"{s['id']} L{fi - s['frame0']}", GREY, False),
                             (name, (120, 220, 255) if is_beat else WHITE, True)], TW, 17, 6)
        sh.paste(thumb(kept[fi], TW), (x, y + CAP))
    sh.save(out, quality=86)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--sheets-only', action='store_true', help='keep the preview mp4s; redo the checks and sheets')
    ap.add_argument('--no-punch', action='store_true', help="leave out timeline.json's punch_ins")
    ap.add_argument('--crf', type=int, default=18, help='H.264 crf of the full-size preview')
    ap.add_argument('--preset', default='medium')
    ap.add_argument('--small-mb', type=float, default=22.0, help='size cap of the 540x960 copy (MB)')
    ap.add_argument('--small-crf', type=int, default=19, help='H.264 crf of the 540x960 copy (capped by --small-mb)')
    ap.add_argument('--small-only', action='store_true', help='keep the full preview; re-make the small copy, the checks and sheets')
    a = ap.parse_args()
    tl, beats, stills = load()
    N = check_timeline(tl)
    P = punches(tl, not a.no_punch)
    if not (a.sheets_only or a.small_only):
        build(tl, P, a.crf, a.preset)
    if not a.sheets_only:
        make_small(tl, a.small_mb, a.small_crf)
    errs = []
    print('probing ...', flush=True)
    pr_full, pr_small = probe(FULL), probe(SMALL)
    errs += check_probe(pr_full, tl, (W, H)) + check_probe(pr_small, tl, (540, 960))
    if pr_small['size_mb'] > a.small_mb + 0.5:
        errs.append(f"{pr_small['file']} is {pr_small['size_mb']} MB")
    au_full, e1 = audio_check(FULL, tl)
    au_small, e2 = audio_check(SMALL, tl)
    errs += e1 + e2
    rep, e3, kept, keys, seg_at, still_at = analyse(tl, beats, stills, P, N)
    errs += e3
    keyframes_sheet(tl, P, kept, keys, still_at, ANIM / 'clips-keyframes-sheet.jpg')
    cuts_sheet(tl, kept, seg_at, ANIM / 'cuts-sheet.jpg')
    events_sheet(tl, beats, kept, seg_at, ANIM / 'events-sheet.jpg')
    report = {'how': 'written by src/preview.py; do not hand-edit', 'timeline_frames': N, 'timeline_duration': tl['duration'],
              'punch_ins_applied': [{k: p[k] for k in ('id', 'f0', 'f1', 'zoom', 'ease', 'fix')} for p in P],
              'full': pr_full, 'small': pr_small, 'audio_full': au_full, 'audio_small': au_small, **rep,
              'errors': errs}
    CHECK.write_text(json.dumps(report, indent=1) + '\n')
    print(f'wrote {CHECK.relative_to(EP)}')
    v = pr_full['video']
    print(f"\nfull: {v['frames_counted']} frames, {v['duration']:.3f} s, {pr_full['size_mb']} MB; small: "
          f"{pr_small['video']['frames_counted']} frames, {pr_small['size_mb']} MB")
    print('audio lag (samples) full:', [w['lag_samples'] for w in au_full['windows']], 'small:', [w['lag_samples'] for w in au_small['windows']])
    for s in rep['segments']:
        print(f"  {s['id']:6s} {s['kind']:6s} " + (f"best shift {s['best_shift']:+d}, max frame diff {s['max_frame_diff']}"
                                                  if 'best_shift' in s else f"max RGB {s.get('max_rgb')}"))
    print('stills (mean / p99 diff vs the preview frame):')
    for t in rep['stills']:
        print(f"  {t['file']:14s} {t['beat']} {t['t']:5.3f}  " + (f"{t['segment']} L{t['local_frame']} f{t['frame']}  {t['mean_diff']} / {t['p99_diff']}  {t['note']}"
                                                                if t.get('frame') is not None else t['note']))
    if errs:
        print('\nPROBLEMS:\n  ' + '\n  '.join(errs))
        return 1
    print('\nall checks passed')
    return 0


if __name__ == '__main__':
    sys.exit(main())
