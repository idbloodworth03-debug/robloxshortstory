#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v3), step 4: the full picture + voice PREVIEW of the animated cut, built exactly per
edit/timeline.json, plus the review sheets and the sync checks. Re-run it after any clip is re-rendered.
Adapted from Part 2's src/preview.py. Story v3 (creator-approved) re-timed the second half (S13 on) to the new voice
track; B01-B12 (f0-f1072, S01 ... S12) are finished and come out of the same clips, frame for frame, as in v2.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/preview.py
    ... preview.py --sheets-only     # keep the preview mp4s as they are; redo the checks and the sheets
    ... preview.py --small-only      # keep the full preview; re-make the 540x960 copy, the checks and the sheets
    ... preview.py --crf 18 --small-crf 19 --small-mb 22
    ... preview.py --sheets-only --ref-preview OLD.mp4 --ref-frames 1073
                                     # also compare the first 1073 frames (B01-B12) with an earlier full preview

1. Picture, in timeline order, frame-exact (2601 frames = ceil(86.67 s x 30)):
   - kind 'clip': render/clips/<ID>.mp4, which must hold exactly the segment's `frames` (asserted while decoding);
   - kind 'black' (B15 10.0667-11.0667 s, f1904-f1933): true black, RGB 0, for the whole span;
   - kind 'freeze' (B19): the frame named by the segment's `source` (the S19c clip's last frame, f2452) held for its
     full length (148 frames, f2453-f2600).
   timeline.json 'punch_ins' are applied if it lists any (Part 3 lists none). Nothing else of the edit is here: no
   captions, overlays, freeze flash / circle, frame shakes, end card, sound effects or music (step 5).
2. Sound: audio/voice-track.wav (the locked v3 voices, 86.67 s = 4160160 samples at 48 kHz) from t = 0, padded with
   silence to the picture's 86.700 s (+30 ms = 1440 samples; render/voice-track-padded.wav, git-ignored), as AAC 48 kHz.
3. Writes the full preview (1080x1920, 30 fps, yuv420p, H.264 crf --crf + AAC 192k) to
   storyboard/anim/preview-picture-voice.mp4 if it is at most --commit-mb (95 MB), else to render/preview-picture-voice.mp4
   (git-ignored); and storyboard/anim/preview-540x960.mp4 (the chat copy: crf --small-crf, capped under --small-mb).
4. Checks, asserted (exit 1 on a failure):
   - ffprobe -count_frames: exactly timeline 'frames' (2601) video frames, 30 fps, 1080x1920 / 540x960, yuv420p,
     video duration = frames / 30 (86.700 s), audio and video both start at 0, audio runs 86.700 s;
   - the decoded AAC lines up with the padded WAV at lag 0 (+-1 sample) in a window at the start, in the second and
     the last third (v3: the re-timed second half) and at the end, so the voices neither start late nor drift;
   - every frame of the preview is its timeline source frame: per segment the preview is compared with the source
     clip shifted by -2..+2 frames and the best shift must be 0; each frame's own difference must be small;
   - BLACK is black; FREEZE is the held source frame;
   - each beat start's frame shows beats.json's first shot, and the setups on screen in the beat are beats.json's
     shots in order; every event sits on its frame in its segment; every cut is on a segment boundary and outside
     every measured word (audio/word_times.json).
   Reported (storyboard/anim/preview-check.json and stdout): each approved storyboard still (the timeline's per-segment
   'stills') against the preview frame it lands on; the monster's frozen pose, compared as crops (MONSTER_CHECK).
5. Sheets (storyboard/anim/, frames read back from the preview mp4; labels outside the frames only):
   clips-keyframes-sheet.jpg  every segment: 4-6 key frames (first, approved stills, sync events, last)
   cuts-sheet.jpg             every cut: the last frame before it and the first frame after it, with the word gap
   events-sheet.jpg           every beat start and every timeline event on its frame
   monster-check-sheet.jpg    the monster crops of MONSTER_CHECK (its frozen pose in every lit shot of a doorway)
"""
import argparse
import json
import math
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

EP = Path(__file__).resolve().parents[1]
ANIM = EP / 'storyboard' / 'anim'
RENDER = EP / 'render'
FULL_ANIM = ANIM / 'preview-picture-voice.mp4'
FULL_RENDER = RENDER / 'preview-picture-voice.mp4'
SMALL = ANIM / 'preview-540x960.mp4'
CHECK = ANIM / 'preview-check.json'
WAV = EP / 'audio' / 'voice-track.wav'
WAV_PAD = RENDER / 'voice-track-padded.wav'
W, H, FPS = 1080, 1920, 30
SW, SH = 360, 640  # frames are read back at this size for the sheets and the checks
LW, LH = 90, 160  # the low-res grey the frame-identity check compares (4x4 blocks of SW x SH)
FONT_B = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
FONT_M = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
BG, YEL, GREY, WHITE, RED, BLUE = (24, 24, 28), (255, 230, 0), (215, 215, 215), (255, 255, 255), (255, 90, 90), (120, 220, 255)
SHIFTS = (-2, -1, 0, 1, 2)
ID_MAX = 2.5  # max mean |difference| (0-255, low-res grey) between a preview frame and its source frame (encode noise)
STILL_FLAG = 6.0  # a still whose blurred mean |diff| against its preview frame is above this is listed as 'differs'
TITLE = 'Part 3 "It Looks Back" preview'

# The monster's frozen pose, compared as crops of the assembled cut at full size. Boxes are 1080x1920 pixels
# [x0, y0, x1, y1] round the parts of it no boy crosses in that span, found by projecting lib/ep03-guest-pose.js's frozen
# world points through each shot's camera (a step-4 scratch probe built every scene in node and found the guest's world
# mesh identical to the frozen reference pose on every frame and sub-frame of these shots; see the step-4 report).
#  'still': (segment, local from, to, box): the camera is locked off there, so the crop of every frame must equal the
#           span's first frame (S10b's blink is its own span: shut L24-L29, then open and held L30-L112 through 'All
#           day, the light holds it.' to the cut on 'Up');
#  'same':  ((segment, local), (segment, local), box): two shots on the same lens: the crops must match.
# S13's box stops short of the frame's left edge (a strip there changes as Brody falls in, L0-L16) and of Brody's
# beanie (it rolls into x 500+ at L97-L106; v3: his hands come down to his chest L131-L147, outside the box).
# Not here (the light or the camera moves, so pixels change while the pose does not): S10a (the push), S10b L0-L23 (the
# push), S19a (the push), S19b (v3: a slow push-in along the close lens's axis over the whole shot), S05d and S05c (the
# sunset strip slides across the fingers and the key falls), S15 after the span below (S15.js LIGHT: the strip narrows
# on its fingers and the dusk falls), S11 L40-L63 (the crane), S14 / S16-S18 / S08b (it is out of frame or out of the
# light).
MONSTER_CHECK = {
    'still': [('S08a', 0, 81, (300, 420, 1070, 1460)), ('S09a', 0, 63, (560, 500, 1080, 1400)),
              ('S09b', 0, 26, (0, 100, 1080, 1900)), ('S11', 0, 39, (60, 40, 520, 470)), ('S11', 64, 106, (0, 380, 380, 760)),
              ('S13', 0, 188, (110, 40, 480, 1120)), ('S10b', 24, 29, (150, 200, 930, 1500)), ('S10b', 30, 112, (150, 200, 930, 1500)),
              ('S15', 0, 11, (620, 0, 1080, 470)), ('S19c', 0, 99, (0, 100, 560, 820))],
    'same': [(('S10a', 30), ('S10b', 0), (150, 200, 930, 1500)), (('S10a', 30), ('S10b', 0), (380, 760, 700, 1200)),
             (('S19a', 30), ('S19c', 0), (0, 100, 560, 820)), (('S19c', 99), ('FREEZE', 147), (0, 100, 1080, 1100))],
}
CROP_MAX = 2.0  # max mean |diff| (0-255, blurred, full size) of a monster crop that must not change


def ease_out(p):  # cubic ease-out (Part 1's edit helper), for a timeline punch-in
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


# ----------------------------------------------------------------------------- timeline
def load():
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    beats = json.loads((EP / 'beats.json').read_text())['beats']
    stills = json.loads((EP / 'storyboard' / 'frames.json').read_text())
    words = [w for ln in json.loads((EP / 'audio' / 'word_times.json').read_text())['lines'] for w in ln['words']]
    return tl, beats, stills, words


def check_timeline(tl):
    assert tl['fps'] == FPS and list(tl['size']) == [W, H], 'timeline fps/size'
    n = 0
    for s in tl['segments']:
        assert s['frame0'] == n, f"{s['id']}: starts at f{s['frame0']}, the previous segment ends at f{n}"
        assert s['frame1'] - s['frame0'] == s['frames'], f"{s['id']}: frames"
        assert s['kind'] in ('clip', 'black', 'freeze'), f"{s['id']}: kind {s['kind']}"
        n = s['frame1']
    assert n == tl['frames'] == math.ceil(tl['duration'] * FPS - 1e-6), f'timeline covers {n} frames, wants {tl["frames"]}'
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


def padded_wav(N):
    """The voice track padded with silence to the picture's N / FPS seconds (86.67 s -> 86.700 s), frame-exact."""
    import soundfile as sf
    a, sr = sf.read(str(WAV), dtype='int32', always_2d=True)
    want = round(N / FPS * sr)
    assert len(a) <= want, f'the voice track ({len(a) / sr:.3f} s) is longer than the picture ({N / FPS:.3f} s)'
    assert want - len(a) < sr / FPS, f'the picture ({N / FPS:.3f} s) runs a frame or more past the voice track ({len(a) / sr:.3f} s)'
    pad = np.zeros((want - len(a), a.shape[1]), np.int32)
    RENDER.mkdir(parents=True, exist_ok=True)
    sf.write(str(WAV_PAD), np.concatenate([a, pad]), sr, subtype=sf.info(str(WAV)).subtype)
    print(f'wrote {WAV_PAD.relative_to(EP)}: {len(a) / sr:.4f} s + {len(pad) / sr * 1000:.1f} ms of silence = {want / sr:.4f} s')
    return WAV_PAD


def full_path():
    """The full preview: in storyboard/anim/ when it is small enough to commit, else in render/."""
    have = [p for p in (FULL_ANIM, FULL_RENDER) if p.exists()]
    if not have:
        raise SystemExit('!! no full preview yet: run without --sheets-only / --small-only')
    return max(have, key=lambda p: p.stat().st_mtime)


def build(tl, P, crf, preset, commit_mb):
    ANIM.mkdir(parents=True, exist_ok=True)
    tmp = RENDER / 'preview-picture-voice.part.mp4'
    cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-framerate', str(FPS), '-i', '-',
           '-i', str(WAV_PAD), '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', preset, '-crf', str(crf), '-g', '60',
           '-threads', '2', '-pix_fmt', 'yuv420p', '-colorspace', 'bt470bg', '-color_range', 'tv',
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
    mb = tmp.stat().st_size / 1e6
    dst, other = (FULL_ANIM, FULL_RENDER) if mb <= commit_mb else (FULL_RENDER, FULL_ANIM)
    tmp.replace(dst)
    if other.exists():
        other.unlink()
    print(f'wrote {dst.relative_to(EP)}: {n} frames in {time.time() - t0:.0f} s, {mb:.1f} MB'
          + ('' if dst == FULL_ANIM else f' (over {commit_mb} MB: kept in render/, git-ignored)'))
    return dst


def make_small(tl, full, target_mb, crf):
    """The chat copy: 540x960, capped-CRF H.264 (the cap keeps it under target_mb), AAC 128k from the padded WAV."""
    dur = tl['frames'] / FPS
    maxrate = int((target_mb * 8e6 / dur - 128e3) * 0.92 / 1000)
    tmp = SMALL.with_name(SMALL.stem + '.part.mp4')
    for _ in range(4):
        cmd = ['ffmpeg', '-y', '-v', 'error', '-i', str(full), '-i', str(WAV_PAD), '-map', '0:v:0', '-map', '1:a:0',
               '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf),
               '-maxrate', f'{maxrate}k', '-bufsize', f'{2 * maxrate}k', '-g', '60', '-threads', '2', '-pix_fmt', 'yuv420p',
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
    dur = tl['frames'] / FPS
    errs = []
    if v['frames_counted'] != tl['frames']:
        errs.append(f"{pr['file']}: {v['frames_counted']} video frames, the timeline has {tl['frames']}")
    if v['size'] != list(size) or v['pix_fmt'] != 'yuv420p' or v['fps'] != f'{FPS}/1' or v['codec'] != 'h264':
        errs.append(f"{pr['file']}: video {v['codec']} {v['size']} {v['pix_fmt']} {v['fps']}")
    if abs(v['duration'] - dur) > 1e-3 or abs(v['start']) > 1e-3:
        errs.append(f"{pr['file']}: video runs {v['start']}..{v['duration']} s, the picture is {dur:.3f} s")
    if a['codec'] != 'aac' or a['rate'] != 48000 or abs(a['start']) > 1e-3 or abs(a['duration'] - dur) > 0.025:
        errs.append(f"{pr['file']}: audio {a['codec']} {a['rate']} Hz starts {a['start']} s, runs {a['duration']} s")
    return errs


def audio_check(path):
    """Decode the mp4's AAC and find its lag against the padded WAV in a 2 s speech window at the start, in the second
    and the last third, and at the end."""
    import soundfile as sf
    ref, sr = sf.read(str(WAV_PAD), dtype='float32', always_2d=True)
    ch = ref.shape[1]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a:0', '-f', 'f32le', '-ac', str(ch), '-ar', str(sr), '-'],
                         capture_output=True, check=True).stdout
    dec = np.frombuffer(raw, np.float32).reshape(-1, ch)
    a, b = ref.mean(1), dec.mean(1)
    L, M = 2 * sr, sr // 20  # 2 s windows, +-50 ms of lag searched
    third = len(a) // 3
    hop = sr // 10
    spans = [(M, 6 * sr - L), (third, 2 * third - L), (2 * third, len(a) - 8 * sr - L), (len(a) - 8 * sr, len(a) - L - M)]
    out = {'wav_s': round(len(a) / sr, 4), 'decoded_s': round(len(b) / sr, 4), 'windows': []}
    errs = []
    # the raw AAC decode may run up to one AAC frame (1024 samples, 21.3 ms) past the WAV: the encoder pads its last
    # frame with silence (4161600 samples is not a multiple of 1024); the container's audio duration is still 86.700 s
    out['decoded_tail_samples'] = len(b) - len(a)
    if not 0 <= len(b) - len(a) <= 1024:
        errs.append(f'audio length: padded wav {len(a) / sr:.4f} s, decoded {len(b) / sr:.4f} s')
    for lo, hi in spans:  # the loudest 2 s window (speech) in each span
        k = (hi - lo) // hop + 1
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
    """Each approved still the timeline places (its per-segment 'stills') -> the preview frame it lands on. Every
    still frames.json lists must be placed at least once."""
    out = []
    for s in tl['segments']:
        for st in s.get('stills', []):
            out.append({'file': st['file'], 'beat': st['beat'], 't': st['beat_t'], 'segment': s['id'],
                        'local_frame': st['local_frame'], 'frame': s['frame0'] + st['local_frame'], 'note': st.get('note', '')})
    placed = {t['file'] for t in out}
    missing = [f['file'] for f in stills['frames'] if f['file'] not in placed]
    return out, missing


def key_frames(s, still_at):
    """4-6 local frames per segment: first and last, the approved stills it passes through (still_at: local frame
    -> file), then its sync events (moving ones before edit-only ones), then fill; each added frame is the candidate
    farthest from the frames already picked, so the row spreads over the take."""
    n = s['frames']
    if s['kind'] == 'black':
        return [0, n // 2, n - 1]
    if s['kind'] == 'freeze':
        return sorted({0, 16, n // 2, n - 1})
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


def collapse(xs):
    return [x for i, x in enumerate(xs) if i == 0 or xs[i - 1] != x]


def analyse(tl, beats, stills, words, P, N, full):
    segs = tl['segments']
    by_id = {s['id']: s for s in segs}
    seg_at = [None] * N
    for s in segs:
        for f in range(s['frame0'], s['frame1']):
            seg_at[f] = s
    targets, missing = still_targets(tl, stills)
    errs = [f'{m}: in frames.json but placed in no timeline segment' for m in missing]
    still_at = {}
    for t in targets:
        still_at.setdefault(t['segment'], {})[t['local_frame']] = t['file'][:-4]
    keys = {s['id']: [s['frame0'] + f for f in key_frames(s, still_at.get(s['id'], {}))] for s in segs}
    want = ({f for v in keys.values() for f in v} | {c['frame'] - 1 for c in tl['cuts']} | {c['frame'] for c in tl['cuts']}
            | {e['frame'] for e in tl['events']} | {round(b['start'] * FPS) for b in beats} | {t['frame'] for t in targets})

    # 1. every source clip, low-res grey; RGB kept where a punch needs it, and the freeze source
    print('reading the source clips ...', flush=True)
    exp, keep, need = {}, {}, {}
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
        pu = punch_at(P, fi)
        if s['kind'] == 'freeze':
            src = by_id[s['source']['segment']]
            return grey(apply_punch(keep[(src['id'], j)], pu))
        if pu is None or abs(pu[0] - 1) < 1e-9:
            return exp[s['id']][j]
        return grey(apply_punch(keep[(s['id'], j)], pu))

    # 2. the preview, frame by frame
    print('reading the preview back ...', flush=True)
    d = Decoder(full, (SW, SH))
    kept = {}
    per_seg = {s['id']: {sh: [] for sh in SHIFTS} for s in segs}
    d0s = [0.0] * N
    blackmax = 0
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
        f, f1 = round(b['start'] * FPS), min(round(b['end'] * FPS), N)
        s = seg_at[f]
        on = collapse([setup_of(tl, seg_at[x]) or seg_at[x]['id'] for x in range(f, f1)])
        shots = b['shots']
        ok = setup_of(tl, s) == shots[0] and [x for x in on if x != 'BLACK'] == shots and any(x['beat'] == b['id'] for x in s['beats'])
        beat_rep.append({'beat': b['id'], 'start': b['start'], 'frame': f, 'segment': s['id'], 'local_frame': f - s['frame0'],
                         'on_screen': on, 'beats_json_shots': shots, 'ok': ok})
        if not ok:
            errs.append(f"{b['id']}: starts on {s['id']} (setups {on}); beats.json has {shots}")

    # 4. approved stills vs the preview frame they land on (blurred mean |diff|, 0-255, at 360x640)
    still_rep = []
    for t in targets:
        ap = Image.open(EP / 'storyboard' / t['file']).convert('RGB').resize((SW, SH), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
        pv = Image.fromarray(kept[t['frame']]).filter(ImageFilter.GaussianBlur(1.2))
        dd = np.abs(np.asarray(ap, np.float32) - np.asarray(pv, np.float32))
        t.update({'mean_diff': round(float(dd.mean()), 2), 'p99_diff': round(float(np.percentile(dd, 99)), 1),
                  'differs': bool(dd.mean() > STILL_FLAG)})
        still_rep.append(t)

    # 5. events: on their frame, in their segment
    ev_rep = []
    for e in tl['events']:
        s = seg_at[e['frame']]
        ok = s['id'] == e['segment'] and e['frame'] - s['frame0'] == e['local_frame'] and abs(e['t'] - e['frame'] / FPS) < 0.5 / FPS
        ev_rep.append({'id': e['id'], 'frame': e['frame'], 't': e['t'], 'segment': s['id'], 'local_frame': e['frame'] - s['frame0'],
                       'edit_only': e['edit_only'], 'frame_diff_vs_source': round(d0s[e['frame']], 3), 'ok': ok})
        if not ok:
            errs.append(f"event {e['id']}: f{e['frame']} is {s['id']} L{e['frame'] - s['frame0']}, the timeline says {e['segment']} L{e['local_frame']}")

    # 6. cuts: on segment boundaries, outside every measured word
    cut_rep = []
    bounds = {s['frame0']: s for s in segs}
    for c in tl['cuts']:
        s = bounds.get(c['frame'])
        t = c['frame'] / FPS
        inside = [f"'{w['w']}' {w['start']:.3f}-{w['end']:.3f}" for w in words if w['start'] + 1e-4 < t < w['end'] - 1e-4]
        ok = s is not None and s['id'] == c['to'] and seg_at[c['frame'] - 1]['id'] == c['from'] and not inside
        cut_rep.append({'frame': c['frame'], 't': c['t'], 'from': c['from'], 'to': c['to'], 'ok': ok, 'inside_word': inside,
                        'diff_last_before': round(d0s[c['frame'] - 1], 3), 'diff_first_after': round(d0s[c['frame']], 3)})
        if not ok:
            errs.append(f"cut f{c['frame']} {c['from']}->{c['to']}: " + (f'inside {inside}' if inside else 'not on a segment boundary'))
    return dict(segments=seg_rep, beats=beat_rep, stills=still_rep, events=ev_rep, cuts=cut_rep), errs, kept, keys, seg_at, still_at


# ----------------------------------------------------------------------------- the monster's frozen pose, as crops
def frames_at(full, frames):
    """{episode frame: full-size RGB} for the listed frames, decoded from the preview in one pass."""
    want, out = set(frames), {}
    d = Decoder(full)
    try:
        for fi in range(max(want) + 1):
            fr = d.read()
            if fr is None:
                break
            if fi in want:
                out[fi] = fr.copy()
    finally:
        d.close()
    return out


def crop(fr, box):
    x0, y0, x1, y1 = box
    return fr[y0:y1, x0:x1]


def cdiff(a, b):
    A = np.asarray(Image.fromarray(a).filter(ImageFilter.GaussianBlur(1.5)), np.float32)
    B = np.asarray(Image.fromarray(b).filter(ImageFilter.GaussianBlur(1.5)), np.float32)
    return float(np.abs(A - B).mean())


def monster_check(tl, full):
    """MONSTER_CHECK: every frame of each 'still' span against the span's first frame, and each 'same' pair, as crops
    of the monster at full size. Returns (report, errors, crops for the sheet)."""
    MC = MONSTER_CHECK
    if not MC['still'] and not MC['same']:
        return {'note': 'MONSTER_CHECK is empty: no crop check'}, [], []
    by_id = {s['id']: s for s in tl['segments']}
    need = set()
    for seg, a, b, _ in MC['still']:
        need.update(by_id[seg]['frame0'] + l for l in range(a, b + 1))
    for pa, pb, _ in MC['same']:
        need.update(by_id[seg]['frame0'] + l for seg, l in (pa, pb))
    print(f'monster crops: decoding {len(need)} full-size frames ...', flush=True)
    frs = frames_at(full, need)
    rep, errs, sheet = {'still': [], 'same': []}, [], []
    for seg, a, b, box in MC['still']:
        f0 = by_id[seg]['frame0']
        ref = crop(frs[f0 + a], box)
        ds = [cdiff(ref, crop(frs[f0 + l], box)) for l in range(a, b + 1)]
        mx = max(ds)
        worst = a + int(np.argmax(ds))
        rep['still'].append({'segment': seg, 'local': [a, b], 'frames': [f0 + a, f0 + b], 'box': list(box), 'max_diff': round(mx, 3),
                             'worst_local': worst, 'mean_diff': round(float(np.mean(ds)), 3)})
        if mx > CROP_MAX:
            errs.append(f'monster crop {seg} L{a}-{b}: changes by {mx:.2f} at L{worst} (> {CROP_MAX})')
        sheet.append((f'{seg} L{a} f{f0 + a}', ref, f'{seg} L{worst} f{f0 + worst}', crop(frs[f0 + worst], box),
                      f'locked off L{a}-{b}: max {mx:.2f} (L{worst})'))
    for (sa, la), (sb, lb), box in MC['same']:
        fa, fb = by_id[sa]['frame0'] + la, by_id[sb]['frame0'] + lb
        A, B = crop(frs[fa], box), crop(frs[fb], box)
        dv = cdiff(A, B)
        rep['same'].append({'a': [sa, la, fa], 'b': [sb, lb, fb], 'box': list(box), 'diff': round(dv, 3)})
        if dv > CROP_MAX:
            errs.append(f'monster crop {sa} L{la} vs {sb} L{lb}: differs by {dv:.2f} (> {CROP_MAX})')
        sheet.append((f'{sa} L{la} f{fa}', A, f'{sb} L{lb} f{fb}', B, f'same lens: diff {dv:.2f}'))
    return rep, errs, sheet


# ----------------------------------------------------------------------------- an earlier preview, frame for frame
def ref_check(full, ref, n):
    """The first n frames of the preview against the same frames of an earlier full preview (--ref-preview), decoded
    at full size: how many are byte-identical, and the largest difference; plus the decoded voice over those n frames."""
    a, b = Decoder(full), Decoder(ref)
    same, worst, diffs = 0, (0, None), []
    try:
        for fi in range(n):
            x, y = a.read(), b.read()
            if x is None or y is None:
                raise SystemExit(f'!! --ref-preview: a preview ends before frame {fi}')
            if np.array_equal(x, y):
                same += 1
                continue
            dd = np.abs(x.astype(np.int16) - y.astype(np.int16))
            m = float(dd.mean())
            diffs.append({'frame': fi, 'mean_abs': round(m, 4), 'max_abs': int(dd.max())})
            worst = max(worst, (m, fi))
    finally:
        a.close()
        b.close()
    rate = 48000
    au = []
    for p in (full, ref):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-map', '0:a:0', '-f', 's16le', '-ac', '2', '-ar', str(rate),
                              '-t', f'{n / FPS:.6f}', '-'], capture_output=True, check=True).stdout
        au.append(np.frombuffer(raw, np.int16).reshape(-1, 2))
    k = min(len(au[0]), len(au[1]))
    ad = np.abs(au[0][:k].astype(np.int32) - au[1][:k].astype(np.int32)).max(1)
    first_au = int(np.argmax(ad > 0)) if ad.any() else None
    # 'ref': the file name only (the earlier preview is kept outside the repo)
    out = {'ref': ref.name, 'frames': n, 'byte_identical_frames': same, 'differing_frames': len(diffs),
           'worst_mean_abs': round(worst[0], 4), 'worst_frame': worst[1], 'diffs': diffs[:60],
           'audio_samples_compared': k, 'audio_identical': not ad.any(),
           'audio_first_diff_s': None if first_au is None else round(first_au / rate, 4)}
    errs = []
    if worst[0] > 1.0:  # the same source frames through the same encoder: only x264's lookahead may differ
        errs.append(f'--ref-preview: frame {worst[1]} differs from the earlier preview by {worst[0]:.2f} mean abs (> 1.0)')
    return out, errs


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
    """Two segment blocks per row (story order left to right, then down); per block: the label column and 4-6 frames."""
    TW, PAD, LBL, CAP, PER = 200, 8, 214, 112, 2
    TH = TW * 16 // 9
    segs = tl['segments']
    bw = LBL + 6 * (TW + PAD)
    rowh = CAP + TH + 30
    rows = (len(segs) + PER - 1) // PER
    sh = Image.new('RGB', (PER * bw + (PER - 1) * 40 + 40, 130 + rows * rowh), BG)
    d = ImageDraw.Draw(sh)
    d.text((20, 14), f'{TITLE}: key frames of every segment ({len(segs)}), read from the assembled cut', font=F(40), fill=WHITE)
    d.text((20, 70), 'Local three.js renders (toy-block figures), not AI output. Above each frame: episode frame + time / local frame + '
                     'sync event on it / = the approved still it passes. (edit) = made in step 5, nothing moves for it here.',
           font=F(24, False), fill=GREY)
    ev = {}
    for e in tl['events']:
        ev.setdefault(e['frame'], []).append(e['id'] + (' (edit)' if e['edit_only'] else ''))
    for r, s in enumerate(segs):
        x0 = 20 + (r % PER) * (bw + 40)
        y = 130 + (r // PER) * rowh
        d.line((x0, y - 6, x0 + bw - 10, y - 6), fill=(80, 80, 90), width=3)
        what = Path(s['scene']).name if s['kind'] == 'clip' else ('true black (edit)' if s['kind'] == 'black'
                                                                   else f"{s['source']['segment']} last frame held")
        mon = '+'.join(p['phase'] for p in s.get('monster', {}).get('phases', []))
        fx = ', '.join(f'fix {k}' for k in s.get('fixes', []))
        name, sz = f"{r + 1}. {s['id']}", 40
        while sz > 24 and d.textlength(name, font=F(sz)) > LBL - 14:  # long ids (BLACK, FREEZE) shrink to fit
            sz -= 2
        lines_in(d, (x0, y + 8 + (40 - sz) // 2), [(name, YEL, True)], LBL - 14, sz)
        lines_in(d, (x0, y + 64), [(what, WHITE, False), ('+'.join(b['beat'] for b in s['beats']), WHITE, True),
                                   (f"{s['start']:.2f}-{s['end']:.2f} s", GREY, False), (f"f{s['frame0']}-{s['frame1'] - 1}", GREY, False),
                                   (f"{s['frames']} frames", GREY, False), (f'monster: {mon}', GREY, False), (fx, (255, 170, 90), True)],
                 LBL - 14, 23, 9)
        for k, fi in enumerate(keys[s['id']]):
            x = x0 + LBL + k * (TW + PAD)
            l = fi - s['frame0']
            tag = ', '.join(ev.get(fi, [])) or ('first' if l == 0 else 'last' if l == s['frames'] - 1 else '')
            pu = punch_at(P, fi)
            if pu and abs(pu[0] - 1) > 1e-6:
                tag = (tag + ' ' if tag else '') + f'[{pu[0] * 100:.1f}%]'
            st = still_at.get(s['id'], {}).get(l)
            lines_in(d, (x, y + 4), [(f'f{fi}  {fi / FPS:.2f} s', YEL, True), (f'L{l}  {tag}', WHITE, False),
                                     (f'= {st}' if st else '', BLUE, True)], TW, 24, 8)
            sh.paste(thumb(kept[fi], TW), (x, y + CAP))
    sh.save(out, quality=85)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


def gap_text(c):
    g = c['gap']
    if c['sits'].startswith('on '):  # a cut on a word: the last frame boundary at or before its onset
        return [f"ON {g['before']} (cut {g['clear_before_ms']} ms before)", f"after {g['after']} (+{g['clear_after_ms']} ms)"]
    a = f"after {g['after']} (+{g['clear_after_ms']} ms)" if g['after'] else 'after: the start'
    return [a, f"before {g['before']} (-{g['clear_before_ms']} ms)"]


def cuts_sheet(tl, kept, seg_at, out):
    TW, GAP, PER = 270, 8, 3
    TH = TW * 16 // 9
    cuts = tl['cuts']
    tile_w, head, sub = 2 * TW + GAP, 112, 34
    tile_h = head + TH + sub + 30
    rows = (len(cuts) + PER - 1) // PER
    sh = Image.new('RGB', (PER * (tile_w + 36) + 36, 120 + rows * tile_h), BG)
    d = ImageDraw.Draw(sh)
    d.text((20, 14), f'{TITLE}: every cut ({len(cuts)}), last frame before | first frame after', font=F(38), fill=WHITE)
    d.text((20, 66), fit(d, 'Local three.js renders (not AI), read from the assembled cut. Head: cut frame, time, shots; '
                            'the words either side (ms of clear air) or the onset it sits on.', F(23, False), sh.width - 40),
           font=F(23, False), fill=GREY)
    for k, c in enumerate(cuts):
        x, y = 36 + (k % PER) * (tile_w + 36), 120 + (k // PER) * tile_h
        lines_in(d, (x, y), [(f"{k + 1}. f{c['frame']}  {c['t']:.3f} s  {c['from']} > {c['to']}", YEL, True)]
                 + [(t, WHITE, False) for t in gap_text(c)], tile_w, 25, 9)
        for j, fi in enumerate((c['frame'] - 1, c['frame'])):
            s = seg_at[fi]
            sh.paste(thumb(kept[fi], TW), (x + j * (TW + GAP), y + head))
            lines_in(d, (x + j * (TW + GAP), y + head + TH + 5),
                     [(f"{'last' if j == 0 else 'first'} f{fi}  {s['id']} L{fi - s['frame0']}", GREY, False)], TW, 22)
    sh.save(out, quality=85)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


def events_sheet(tl, beats, kept, seg_at, out):
    TW, COLS, CAP = 216, 8, 92
    items = [(round(b['start'] * FPS), 0, f"{b['id']} START", True) for b in beats]
    items += [(e['frame'], 1, e['id'] + (' (edit)' if e['edit_only'] else ''), False) for e in tl['events']]
    items.sort()
    TH = TW * 16 // 9
    rows = (len(items) + COLS - 1) // COLS
    sh = Image.new('RGB', (COLS * (TW + 10) + 10, 120 + rows * (CAP + TH + 16)), BG)
    d = ImageDraw.Draw(sh)
    d.text((14, 14), f'{TITLE}: each beat start ({len(beats)}) and timeline event ({len(tl["events"])}) on its frame',
           font=F(34), fill=WHITE)
    d.text((14, 62), 'Local three.js renders (not AI), read from the assembled cut. (edit) = made in step 5, nothing moves for it '
                     'here.', font=F(22, False), fill=GREY)
    for k, (fi, _, name, is_beat) in enumerate(items):
        x, y = 10 + (k % COLS) * (TW + 10), 120 + (k // COLS) * (CAP + TH + 16)
        s = seg_at[fi]
        lines_in(d, (x, y), [(f'f{fi}  {fi / FPS:.2f} s', YEL, True), (f"{s['id']} L{fi - s['frame0']}", GREY, False),
                             (name, BLUE if is_beat else WHITE, True)], TW, 22, 7)
        sh.paste(thumb(kept[fi], TW), (x, y + CAP))
    sh.save(out, quality=85)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


def monster_sheet(items, out):
    """Each crop pair side by side at a common height, with the diff under it."""
    if not items:
        return
    CH, PER = 300, 3
    tiles = []
    for la, A, lb, B, note in items:
        a = Image.fromarray(A)
        b = Image.fromarray(B)
        a = a.resize((max(1, a.width * CH // a.height), CH), Image.LANCZOS)
        b = b.resize((max(1, b.width * CH // b.height), CH), Image.LANCZOS)
        tiles.append((la, a, lb, b, note))
    d = ImageDraw.Draw(Image.new('RGB', (8, 8)))
    slot = lambda lab, im: max(im.width, int(d.textlength(lab, font=F(24))) + 12)  # a narrow crop keeps its label clear
    tw = max(slot(t[0], t[1]) + 10 + slot(t[2], t[3]) for t in tiles)
    th = 40 + CH + 44
    rows = (len(tiles) + PER - 1) // PER
    sh = Image.new('RGB', (PER * (tw + 30) + 30, 120 + rows * th), BG)
    d = ImageDraw.Draw(sh)
    d.text((20, 14), f"{TITLE}: the monster's frozen pose, as crops (full size)", font=F(38), fill=WHITE)
    d.text((20, 66), 'Local three.js renders (not AI), read from the assembled cut. Each pair: the crop round its hand / head in one '
                     'frame and in another frame of the same lens; the number is their blurred mean |diff| (0-255).',
           font=F(23, False), fill=GREY)
    for k, (la, a, lb, b, note) in enumerate(tiles):
        x, y = 30 + (k % PER) * (tw + 30), 120 + (k // PER) * th
        d.text((x, y), la, font=F(24), fill=YEL)
        xb = x + slot(la, a) + 10
        d.text((xb, y), lb, font=F(24), fill=YEL)
        sh.paste(a, (x, y + 36))
        sh.paste(b, (xb, y + 36))
        d.text((x, y + 40 + CH), note, font=F(23, False), fill=WHITE)
    sh.save(out, quality=86)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--sheets-only', action='store_true', help='keep the preview mp4s; redo the checks and sheets')
    ap.add_argument('--no-punch', action='store_true', help="leave out timeline.json's punch_ins (Part 3 has none)")
    ap.add_argument('--crf', type=int, default=18, help='H.264 crf of the full-size preview')
    ap.add_argument('--preset', default='medium')
    ap.add_argument('--commit-mb', type=float, default=95.0, help='the full preview goes to storyboard/anim/ at most this big, else render/')
    ap.add_argument('--small-mb', type=float, default=22.0, help='size cap of the 540x960 copy (MB)')
    ap.add_argument('--small-crf', type=int, default=19, help='H.264 crf of the 540x960 copy (capped by --small-mb)')
    ap.add_argument('--small-only', action='store_true', help='keep the full preview; re-make the 540x960 copy, the checks and sheets')
    ap.add_argument('--ref-preview', type=Path, help='an earlier full preview: compare its first --ref-frames frames with this one')
    ap.add_argument('--ref-frames', type=int, default=1073, help='frames compared with --ref-preview (B01-B12: f0-f1072)')
    a = ap.parse_args()
    tl, beats, stills, words = load()
    N = check_timeline(tl)
    P = punches(tl, not a.no_punch)
    padded_wav(N)
    if not (a.sheets_only or a.small_only):
        build(tl, P, a.crf, a.preset, a.commit_mb)
    full = full_path()
    if not a.sheets_only:
        make_small(tl, full, a.small_mb, a.small_crf)
    errs = []
    print('probing ...', flush=True)
    pr_full, pr_small = probe(full), probe(SMALL)
    errs += check_probe(pr_full, tl, (W, H)) + check_probe(pr_small, tl, (540, 960))
    if pr_small['size_mb'] > a.small_mb + 0.5:
        errs.append(f"{pr_small['file']} is {pr_small['size_mb']} MB")
    au_full, e1 = audio_check(full)
    au_small, e2 = audio_check(SMALL)
    errs += e1 + e2
    rep, e3, kept, keys, seg_at, still_at = analyse(tl, beats, stills, words, P, N, full)
    errs += e3
    mon, e4, mon_items = monster_check(tl, full)
    errs += e4
    ref = None
    if a.ref_preview:
        print(f'comparing f0-f{a.ref_frames - 1} with {a.ref_preview} ...', flush=True)
        ref, e5 = ref_check(full, a.ref_preview, a.ref_frames)
        errs += e5
    keyframes_sheet(tl, P, kept, keys, still_at, ANIM / 'clips-keyframes-sheet.jpg')
    cuts_sheet(tl, kept, seg_at, ANIM / 'cuts-sheet.jpg')
    events_sheet(tl, beats, kept, seg_at, ANIM / 'events-sheet.jpg')
    monster_sheet(mon_items, ANIM / 'monster-check-sheet.jpg')
    report = {'how': 'written by src/preview.py; do not hand-edit', 'timeline_frames': N, 'picture_s': N / FPS,
              'voice_track_s': tl['duration'], 'punch_ins_applied': [{k: p[k] for k in ('id', 'f0', 'f1', 'zoom', 'ease', 'fix')} for p in P],
              'full': pr_full, 'small': pr_small, 'audio_full': au_full, 'audio_small': au_small, **rep, 'monster': mon,
              **({'ref_preview': ref} if ref else {}), 'errors': errs}
    CHECK.write_text(json.dumps(report, indent=1) + '\n')
    print(f'wrote {CHECK.relative_to(EP)}')
    v = pr_full['video']
    print(f"\nfull ({pr_full['file']}): {v['frames_counted']} frames, {v['duration']:.3f} s, audio {pr_full['audio']['duration']:.3f} s "
          f"from {pr_full['audio']['start']}, {pr_full['size_mb']} MB; small: {pr_small['video']['frames_counted']} frames, "
          f"{pr_small['video']['duration']:.3f} s, {pr_small['size_mb']} MB")
    print('audio lag (samples) full:', [w['lag_samples'] for w in au_full['windows']], 'small:', [w['lag_samples'] for w in au_small['windows']])
    for s in rep['segments']:
        print(f"  {s['id']:6s} {s['kind']:6s} " + (f"best shift {s['best_shift']:+d}, max frame diff {s['max_frame_diff']}"
                                                  if 'best_shift' in s else f"max RGB {s.get('max_rgb')}"))
    print('stills (mean / p99 diff vs the preview frame):')
    for t in rep['stills']:
        print(f"  {t['file']:16s} {t['beat']} {t['t']:6.3f}  {t['segment']:6s} L{t['local_frame']:<3d} f{t['frame']:<5d} "
              f"{t['mean_diff']:5.2f} / {t['p99_diff']:5.1f}{'  DIFFERS' if t['differs'] else ''}")
    if mon.get('still'):
        print('monster crops:')
        for m in mon['still']:
            print(f"  {m['segment']:6s} L{m['local'][0]}-{m['local'][1]}  max {m['max_diff']}  mean {m['mean_diff']}")
        for m in mon['same']:
            print(f"  {m['a']} vs {m['b']}: {m['diff']}")
    if ref:
        print(f"against {ref['ref']}: f0-f{ref['frames'] - 1}: {ref['byte_identical_frames']} byte-identical, "
              f"{ref['differing_frames']} differ" + (f" (worst f{ref['worst_frame']}: {ref['worst_mean_abs']} mean abs)"
                                                     if ref['differing_frames'] else '')
              + f"; decoded voice over those frames identical: {ref['audio_identical']}"
              + (f" (first difference at {ref['audio_first_diff_s']} s)" if not ref['audio_identical'] else ''))
    if errs:
        print('\nPROBLEMS:\n  ' + '\n  '.join(errs))
        return 1
    print('\nall checks passed')
    return 0


if __name__ == '__main__':
    sys.exit(main())
