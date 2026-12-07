#!/usr/bin/env python3
"""Part 4 ("Never Dark", story v2), step 4: the full picture + voice PREVIEW of the animated cut, built exactly per
edit/timeline.json, plus the review sheets and the sync checks. Re-run it after any clip is re-rendered.
Adapted from Part 3's src/preview.py (same decode / encode / check path; Part 4's timeline, beats and monster spans).

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/preview.py
    ... preview.py --sheets-only     # keep the preview mp4s as they are; redo the checks and the sheets
    ... preview.py --small-only      # keep the full preview; re-make the 540x960 copy, the checks and the sheets
    ... preview.py --crf 18 --small-crf 19 --small-mb 22

1. Picture, in timeline order, frame-exact (2422 frames = ceil(80.72 s x 30), 80.733 s):
   - kind 'clip': render/clips/<ID>.mp4, which must hold exactly the segment's `frames` (asserted while decoding);
   - kind 'black' (B16 4.18-5.18 s, f2130-f2159): true black, RGB 0, for the whole span;
   - kind 'freeze' (B18): the frame named by the segment's `source` (the S15 clip's last frame, local f120 = episode
     f2280) held for its full length (141 frames, f2281-f2421).
   timeline.json 'punch_ins' are applied only when they are NOT rendered in 3D. Part 4's two (the frame-1 match in S01a
   and the 'laundry' snap in S06) are both rendered in 3D, so nothing is scaled here. Nothing else of the edit is here:
   no captions, overlays, freeze flash / tint / circle / punch, frame shakes, end card, sound effects or music (step 5).
2. Sound: audio/voice-track.wav (the locked voices, 80.72 s = 3874560 samples at 48 kHz) from t = 0, padded with
   silence to the picture's 80.733 s (+13.3 ms = 640 samples; render/voice-track-padded.wav, git-ignored), as AAC 48 kHz.
3. Writes the full preview (1080x1920, 30 fps, yuv420p, H.264 crf --crf + AAC 192k) to
   storyboard/anim/preview-picture-voice.mp4 if it is at most --commit-mb (95 MB), else to render/preview-picture-voice.mp4
   (git-ignored); and storyboard/anim/preview-540x960.mp4 (the chat copy: crf --small-crf, capped under --small-mb).
4. Checks, asserted (exit 1 on a failure):
   - ffprobe -count_frames: exactly timeline 'frames' (2422) video frames, 30 fps, 1080x1920 / 540x960, yuv420p,
     video duration = frames / 30 (80.733 s), audio and video both start at 0, audio runs 80.733 s;
   - the decoded AAC lines up with the padded WAV at lag 0 (+-1 sample) in a speech window at the start, in the second
     and the last third and at the end, so the voices neither start late nor drift;
   - every frame of the preview is its timeline source frame: per segment the preview is compared with the source
     clip shifted by -2..+2 frames and the best shift must be 0; each frame's own difference must be small;
   - BLACK is black; FREEZE is the held source frame;
   - each beat start's frame shows beats.json's first shot, and the setups on screen in the beat are beats.json's
     shots in order; every event sits on its frame in its segment; every cut is on a segment boundary and outside
     every measured word (audio/word_times.json);
   - the monster's frozen pose, compared as crops (MONSTER_CHECK): no crop of it may change inside a locked-off span
     with constant light, and the same lens across a cut must show it identical.
   Reported (storyboard/anim/preview-check.json and stdout): each approved storyboard still (the timeline's per-segment
   'stills') against the preview frame it lands on; frame 0 against Part 3's last picture frame (FRAME1).
5. Sheets (storyboard/anim/, frames read back from the preview mp4; labels outside the frames only):
   clips-keyframes-sheet.jpg  every segment: 4-6 key frames (first, approved stills, sync events, last)
   cuts-sheet.jpg             every cut: the last frame before it and the first frame after it, with the word gap
   events-sheet.jpg           every beat start and every timeline event on its frame
   monster-check-sheet.jpg    the monster crops of MONSTER_CHECK (its frozen pose in every lit shot it is in)
   frame1-vs-part3.jpg        Part 3's last frame (as published, and its clean picture) beside Part 4's frame 0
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
P3 = EP.parent / 'ep03'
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
TITLE = 'Part 4 "Never Dark" preview'

# The monster's frozen pose, compared as crops of the assembled cut at full size (1080x1920 boxes [x0, y0, x1, y1]
# round parts of it that no boy and no moving light crosses in that span). It is lit in every frame it is in (B01-B08)
# and built once by lib/ep04-set.js makeFrozenGuest, so inside a locked-off span its pixels must not change beyond the
# clips' grain and the encode.
#  'still': (segment, local from, to, box, what): the camera and the light on it are locked there, so the crop of
#           every frame must equal the span's first frame: blurred mean |diff| <= CROP_MAX; every 8x8 block's mean
#           within BLOCK_MAX, on 3-frame means (the grain floor of a static crop is 3-11 that way; a 1 px move of the
#           pose gives 9-20); and its edges must not shift anywhere in the span (phase correlation of the gradient
#           images of 3-frame means against the first, as a SHIFT_MED-frame running median, <= SHIFT_MAX px; the raw
#           per-frame maximum is reported too). An axis along which a crop cannot register (one long straight edge: a
#           synthetic 0.5 px shift of a later frame measures more than SHIFT_TEST px off) is reported, not checked;
#  'same':  ((segment, local), (segment, local), box, what, light[, lens]): two frames of the monster at rest. light
#           'same': the crops must match like a 'still' span; light 'changes' (the B03 raise in S02b, the prop in S05b,
#           S01a's held beam vs S01b's dimmed raised one, B05's dim raised beam vs B08's): the pixels may change, the
#           edges must not move (<= SHIFT_MAX px). Boxes are in the second frame's pixels.
#           ('S01b', 30) is compared under the 1.13x frame-1 punch-in: S01a is S01's camera with that view offset, and
#           S01b L30 is S01's camera exactly (S01-b06), so the two show the same pixels of the same lens.
#           lens (scene file, camera, camera): the two frames are from two cameras of that scene with the SAME position
#           (S05.js CAMERA, fov 81, and CAMERA_B08, fov 74, re-aimed): the first frame is re-projected into the second
#           camera (an exact homography for a camera that only turns and zooms: every depth maps alike), then compared.
# Not here: S01b's other frames (a slow push along the lens: every pixel moves), S02b L0-L41 (the B03 raise is still
# settling on it: since the step-4 Fix phase the close's cheat bulb, and with it the key and fill on the hand, rises
# over L0-L42 so the shadow slide is on screen; its edges are compared across it, L0 vs L66), S05b L9-L59 (Milo lifts
# the flashlight onto the TV and walks away: the light on it moves; its edges are compared across the move), S03a/b, S06, S07 (it is not on screen). The boxes come from this step's temporal-
# difference maps of each span (where the monster sits and nothing else changes: S01a's forearm box stops at x 576,
# where the beam re-lights the wall as Brody shrinks away under the hand; the S02b box stops short of the lit door jamb
# at x 408, whose rim changes with the raise).
MONSTER_CHECK = {
    'still': [('S01a', 0, 51, (0, 120, 540, 1280), 'head, lens, blazer, legs'),
              ('S01a', 0, 51, (600, 0, 1040, 300), 'fingertips over his beanie'),
              ('S01a', 0, 51, (380, 0, 576, 560), 'raised forearm and its end'),
              ('S02a', 0, 84, (80, 60, 740, 660), 'hand and fingers'),
              ('S02a', 0, 84, (0, 80, 180, 720), 'blazer sleeve'),
              ('S02b', 42, 66, (80, 60, 400, 320), 'palm and knuckles'),
              ('S02b', 42, 66, (440, 180, 700, 660), 'fingers'),
              ('S02b', 42, 66, (0, 80, 180, 720), 'blazer sleeve'),
              ('S04', 0, 76, (0, 120, 540, 1360), 'head, lens, blazer, legs'),
              ('S04', 0, 76, (340, 160, 880, 520), 'raised hand over Brody'),
              ('S05a', 0, 30, (460, 380, 1040, 1120), 'whole, in his doorway'),
              ('S05b', 0, 8, (460, 380, 1080, 800), 'before the prop'),
              ('S05b', 60, 121, (460, 380, 1080, 800), 'after the prop')],
    'same': [(('S02a', 84), ('S02b', 0), (0, 80, 180, 720), 'blazer sleeve', 'changes'),
             (('S02a', 84), ('S02b', 66), (80, 60, 740, 660), 'hand and fingers', 'changes'),
             (('S02b', 0), ('S02b', 66), (80, 60, 400, 320), 'palm (the B03 raise)', 'changes'),
             (('S05a', 30), ('S05b', 0), (460, 380, 1080, 800), 'head, arm, fingers (B05 lens vs B08 lens)', 'changes',
              ('S05.js', 'CAMERA', 'CAMERA_B08')),
             (('S05a', 30), ('S05b', 0), (480, 700, 1000, 1100), 'head, blazer, legs (B05 lens vs B08 lens)', 'changes',
              ('S05.js', 'CAMERA', 'CAMERA_B08')),
             (('S05b', 8), ('S05b', 60), (460, 380, 1080, 800), 'across the prop', 'changes'),
             (('S01a', 51), ('S01b', 30), (0, 120, 540, 1280), 'S01a vs S01b (held vs dimmed beam)', 'changes'),
             (('S01a', 51), ('S01b', 30), (600, 0, 1040, 300), 'fingertips, S01a vs S01b', 'changes')],
}
CROP_MAX = 2.5  # max mean |diff| (0-255, blurred 1.5 px, full size) of a monster crop that must not change
BLOCK_MAX = 12.0  # max |diff| of any 8x8 block's mean (0-255, 3-frame means) in such a crop
SHIFT_MAX = 0.5  # max edge shift (px, full size) between two crops of a frozen pose
SHIFT_TEST = 0.35  # an axis whose synthetic 0.5 px shift measures more than this far off cannot be registered (aperture)
SHIFT_MED = 5  # a span's edge shift is the running median of this many frames' shifts: a frozen pose that moved stays
#               moved, while the phase correlation's own noise on a long straight edge flips sign frame to frame
SCENES = EP.parents[2] / 'tools' / 'storyboard' / 'scenes' / 'ep04'

# Frame 1: Part 4's frame 0 continues Part 3's last picture frame (timeline.json 'frame1_match').
P3_FINAL = P3 / 'final' / 'dont-open-the-door-ep03.mp4'  # 2601 frames, ends on its FREEZE (f2600)
P3_S19C = P3 / 'render' / 'clips' / 'S19c.mp4'  # Part 3's FREEZE source: its last frame (local f99)
P3_MASKS = [(80, 255, 335, 345), (795, 280, 925, 405)]  # Part 3's clock '5:59 PM' and its red circle (1080x1920 px)
P1_REGIONS = {'monster head + lens': (0, 160, 240, 580), 'monster blazer': (120, 380, 560, 800),
              'monster fingers': (600, 0, 1040, 300), 'Brody': (600, 340, 1080, 1120)}  # boxes on S01a's frame 0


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
            assert s['source']['frame'] == src['frame1'] - 1, 'the freeze source frame'
    return tl['frames']


def setup_of(tl, s):
    if s['kind'] == 'clip':
        return Path(s['scene']).stem
    if s['kind'] == 'freeze':
        return setup_of(tl, next(x for x in tl['segments'] if x['id'] == s['source']['segment']))
    return None


def beat_frames(tl, beats):
    """Each beat's first frame: its first segment's frame0 plus the beat's local start in it (B07 starts inside S06)."""
    out = {}
    for b in beats:
        for s in tl['segments']:
            m = next((x for x in s['beats'] if x['beat'] == b['id']), None)
            if m:
                out[b['id']] = s['frame0'] + round(m['local_from'] * FPS)
                break
        assert abs(out[b['id']] - b['start'] * FPS) <= 0.51, f"{b['id']}: starts at f{out[b['id']]}, beats.json {b['start']} s"
    return out


def punches(tl, on=True):
    """timeline.json's punch_ins that the edit makes in 2D (zoom about fix_px from `frame` to `to_frame`, exclusive; snap
    or eased out). The ones marked rendered_in_3d are already in the clips and are left alone (Part 4: both)."""
    if not on:
        return []
    return [dict(id=p['id'], segment=p['segment'], f0=p['frame'], f1=p['to_frame'], zoom=p['zoom'],
                 ease=0 if p.get('snap') else p.get('ease_out_frames', 0), fix=tuple(p['fix_px']))
            for p in tl.get('punch_ins', []) if not p.get('rendered_in_3d')]


def ease_out(p):  # cubic ease-out (Part 1's edit helper), for a 2D timeline punch-in
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


def punch_at(P, fi):
    for p in P:
        if p['f0'] <= fi < p['f1']:
            k = ease_out((fi - p['f0']) / p['ease']) if p['ease'] else 1.0
            return 1 + (p['zoom'] - 1) * k, p['fix'], p['id']
    return None


def apply_punch(arr, pu):
    """Scale an RGB frame (any size) by zoom about fix (given in 1080x1920 pixels): that pixel stays where it is
    (Part 3's edit.py Edit.view: the source window x0 = fx - fx / zoom, w = W / zoom)."""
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


def video_frame(path, n, size=None):
    """Frame n (0-based) of any video, decoded in order."""
    d = Decoder(path, size)
    try:
        for i in range(n + 1):
            fr = d.read()
            if fr is None:
                raise SystemExit(f'!! {path}: no frame {n} (ends after {i})')
        return fr.copy()
    finally:
        d.close()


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
    """The voice track padded with silence to the picture's N / FPS seconds (80.72 s -> 80.733 s), frame-exact."""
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
    # frame with silence (3875200 samples is not a multiple of 1024); the container's audio duration is still 80.733 s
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
    # the first sound: the decoded track must not start before or after the WAV's first voice onset
    thr = 0.02 * float(np.abs(a).max())
    on_a, on_b = int(np.argmax(np.abs(a) > thr)), int(np.argmax(np.abs(b) > thr))
    out['first_onset_s'] = {'wav': round(on_a / sr, 4), 'decoded': round(on_b / sr, 4)}
    if abs(on_a - on_b) > sr // 1000:
        errs.append(f'audio: the first voice onset is at {on_b / sr:.4f} s in the mp4, {on_a / sr:.4f} s in the WAV')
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
        return sorted({0, 19, n // 2, n - 1})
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
    BF = beat_frames(tl, beats)
    targets, missing = still_targets(tl, stills)
    errs = [f'{m}: in frames.json but placed in no timeline segment' for m in missing]
    still_at = {}
    for t in targets:
        still_at.setdefault(t['segment'], {})[t['local_frame']] = t['file'][:-4]
    keys = {s['id']: [s['frame0'] + f for f in key_frames(s, still_at.get(s['id'], {}))] for s in segs}
    want = ({f for v in keys.values() for f in v} | {c['frame'] - 1 for c in tl['cuts']} | {c['frame'] for c in tl['cuts']}
            | {e['frame'] for e in tl['events']} | set(BF.values()) | {t['frame'] for t in targets})

    # 1. every source clip, low-res grey; RGB kept where a 2D punch needs it, and the freeze source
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
    order = [b['id'] for b in beats]
    for k, b in enumerate(beats):
        f = BF[b['id']]
        f1 = BF[order[k + 1]] if k + 1 < len(order) else N
        s = seg_at[f]
        on = collapse([setup_of(tl, seg_at[x]) or seg_at[x]['id'] for x in range(f, f1)])
        shots = b['shots']
        ok = setup_of(tl, s) == shots[0] and [x for x in on if x != 'BLACK'] == shots and any(x['beat'] == b['id'] for x in s['beats'])
        beat_rep.append({'beat': b['id'], 'start': b['start'], 'frame': f, 'frame_t': round(f / FPS, 4), 'segment': s['id'],
                         'local_frame': f - s['frame0'], 'on_screen': on, 'beats_json_shots': shots, 'ok': ok})
        if not ok:
            errs.append(f"{b['id']}: starts on {s['id']} (setups {on}); beats.json has {shots}")

    # 4. approved stills vs the preview frame they land on (blurred mean |diff|, 0-255, at 360x640). A segment rendered
    # under a view offset (S01a: the frame-1 match, params.match_part3) is compared with its still under the same 2D
    # crop: S01.png and S01-end.png are S01's plain framing, S01a shows them through Part 3's 1.13x freeze punch-in.
    still_rep = []
    for t in targets:
        ap = Image.open(EP / 'storyboard' / t['file']).convert('RGB')
        mp = by_id[t['segment']].get('params', {}).get('match_part3')
        if mp:
            ap = Image.fromarray(apply_punch(np.asarray(ap.resize((W, H), Image.LANCZOS)), (mp['zoom'], tuple(mp['fix_px_1080']))))
            t['compared_under'] = f"the {mp['zoom']}x frame-1 view offset about {mp['fix_px_1080']}"
        ap = ap.resize((SW, SH), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
        pv = Image.fromarray(kept[t['frame']]).filter(ImageFilter.GaussianBlur(1.2))
        dd = np.abs(np.asarray(ap, np.float32) - np.asarray(pv, np.float32))
        t.update({'mean_diff': round(float(dd.mean()), 2), 'p99_diff': round(float(np.percentile(dd, 99)), 1),
                  'differs': bool(dd.mean() > STILL_FLAG)})
        still_rep.append(t)

    # 5. events: on their frame, in their segment, at their time
    ev_rep = []
    for e in tl['events']:
        s = seg_at[e['frame']]
        ok = (s['id'] == e['segment'] and e['frame'] - s['frame0'] == e['local_frame']
              and abs(e['t'] - e['frame'] / FPS) <= 0.5 / FPS + 1e-3)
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
    return dict(segments=seg_rep, beats=beat_rep, stills=still_rep, events=ev_rep, cuts=cut_rep), errs, kept, keys, seg_at, still_at, BF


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


def block_max(a, b, k=8):
    """The largest |difference| of the k x k block means (grey, 0-255) of two crops: grain averages out, a moved edge
    does not."""
    def bm(x):
        g = x.astype(np.float32).mean(2)
        h, w = g.shape[0] - g.shape[0] % k, g.shape[1] - g.shape[1] % k
        return g[:h, :w].reshape(h // k, k, w // k, k).mean((1, 3))
    return float(np.abs(bm(a) - bm(b)).max())


def edge_shift(a, b):
    """(dx, dy) in px that best registers crop b onto crop a (phase correlation of the gradient magnitudes, Hann
    window, parabolic sub-pixel peak), and the NCC of the two gradient images at no shift. A frozen pose on the same
    lens gives (0, 0) even when the light on it changes."""
    def grad(x):
        g = np.asarray(Image.fromarray(x).convert('L').filter(ImageFilter.GaussianBlur(1.0)), np.float64)
        gx, gy = np.zeros_like(g), np.zeros_like(g)
        gx[:, 1:-1], gy[1:-1] = g[:, 2:] - g[:, :-2], g[2:] - g[:-2]
        return np.hypot(gx, gy)
    ga, gb = grad(a), grad(b)
    win = np.outer(np.hanning(ga.shape[0]), np.hanning(ga.shape[1]))
    fa, fb = np.fft.fft2((ga - ga.mean()) * win), np.fft.fft2((gb - gb.mean()) * win)
    r = np.fft.ifft2(fa * np.conj(fb) / (np.abs(fa * np.conj(fb)) + 1e-9)).real
    py, px = np.unravel_index(int(np.argmax(r)), r.shape)

    def sub(c, i, n, axis):
        m, p = (i - 1) % n, (i + 1) % n
        v = (r[m, c], r[i, c], r[p, c]) if axis == 0 else (r[c, m], r[c, i], r[c, p])
        den = v[0] - 2 * v[1] + v[2]
        off = 0.5 * (v[0] - v[2]) / den if abs(den) > 1e-12 else 0.0
        s = i + off
        return s - n if s > n / 2 else s
    dy, dx = sub(px, py, r.shape[0], 0), sub(py, px, r.shape[1], 1)
    return round(float(dx), 2), round(float(dy), 2), round(ncc(ga, gb), 3)


def subpx_shift(arr, dx, dy):
    """arr (H x W x 3 uint8) with its content moved by (dx, dy) px, bilinear, edges clamped."""
    im = arr.astype(np.float32)
    h, w = im.shape[:2]
    v, u = np.mgrid[0:h, 0:w].astype(np.float32)
    us, vs = u - dx, v - dy
    x0, y0 = np.floor(us).astype(int), np.floor(vs).astype(int)
    fx, fy = (us - x0)[..., None], (vs - y0)[..., None]
    cx = lambda a: np.clip(a, 0, w - 1)
    cy = lambda a: np.clip(a, 0, h - 1)
    o = (im[cy(y0), cx(x0)] * (1 - fx) * (1 - fy) + im[cy(y0), cx(x0 + 1)] * fx * (1 - fy)
         + im[cy(y0 + 1), cx(x0)] * (1 - fx) * fy + im[cy(y0 + 1), cx(x0 + 1)] * fx * fy)
    return np.clip(o + 0.5, 0, 255).astype(np.uint8)


def shift_axes(ref, other):
    """Which axes a crop can register on: a synthetic 0.5 px shift (of `other`, a frame with its own grain) along x,
    then y, must measure within SHIFT_TEST px of -0.5 on that axis. Returns ({'x': bool,
    'y': bool}, the two measurements)."""
    mx, my = edge_shift(ref, subpx_shift(other, 0.5, 0.0))[:2], edge_shift(ref, subpx_shift(other, 0.0, 0.5))[:2]
    ok = {'x': abs(mx[0] + 0.5) <= SHIFT_TEST, 'y': abs(my[1] + 0.5) <= SHIFT_TEST}
    return ok, [list(mx), list(my)]


def scene_camera(scene, name):
    """(pos, target, fov) of `export const NAME = { pos: [...] | OTHER.pos, target: [...], fov: N` in a scene file."""
    import re
    src = (SCENES / scene).read_text()
    m = re.search(r'export const ' + name + r' = \{ pos: (\[[^\]]*\]|\w+\.pos), target: (\[[^\]]*\]), fov: ([\d.]+)', src)
    assert m, f'{scene}: no {name} = {{ pos, target, fov }}'
    pos = scene_camera(scene, m.group(1)[:-4])[0] if m.group(1).endswith('.pos') else json.loads(m.group(1))
    return np.array(pos, float), np.array(json.loads(m.group(2)), float), float(m.group(3))


def lens_warp(img, cam_from, cam_to):
    """img (a W x H frame from camera cam_from) re-projected into cam_to, both (pos, target, fov) three.js
    PerspectiveCameras (vertical fov, up +y, aspect W/H) at the SAME position: x_to = K_to R_to^T R_from K_from^-1 x_from,
    exact at every depth. Bilinear."""
    (pa, ta, fa), (pb, tb, fb) = cam_from, cam_to
    assert np.allclose(pa, pb), 'lens_warp needs two cameras at one position'
    h, w = img.shape[:2]
    asp = w / h

    def rot(pos, tgt):  # three.js Object3D.lookAt for a camera: columns x, y, z (z = pos - target)
        z = pos - tgt
        z = z / np.linalg.norm(z)
        x = np.cross([0.0, 1.0, 0.0], z)
        x = x / np.linalg.norm(x)
        return np.stack([x, np.cross(z, x), z], 1)
    RA, RB = rot(pa, ta), rot(pb, tb)
    tA, tB = math.tan(math.radians(fa) / 2), math.tan(math.radians(fb) / 2)
    v, u = np.mgrid[0:h, 0:w].astype(np.float64)
    ray = np.stack([((u + 0.5) / w * 2 - 1) * tB * asp, (1 - (v + 0.5) / h * 2) * tB, -np.ones_like(u)], -1)
    c = ray @ RB.T @ RA  # the ray in cam_from's frame
    ua = (c[..., 0] / -c[..., 2] / (tA * asp) + 1) / 2 * w - 0.5
    va = (1 - c[..., 1] / -c[..., 2] / tA) / 2 * h - 0.5
    x0, y0 = np.floor(ua).astype(int), np.floor(va).astype(int)
    fx, fy = (ua - x0)[..., None], (va - y0)[..., None]
    cx = lambda a: np.clip(a, 0, w - 1)
    cy = lambda a: np.clip(a, 0, h - 1)
    im = img.astype(np.float32)
    o = (im[cy(y0), cx(x0)] * (1 - fx) * (1 - fy) + im[cy(y0), cx(x0 + 1)] * fx * (1 - fy)
         + im[cy(y0 + 1), cx(x0)] * (1 - fx) * fy + im[cy(y0 + 1), cx(x0 + 1)] * fx * fy)
    return np.clip(o + 0.5, 0, 255).astype(np.uint8)


def monster_check(tl, full):
    """MONSTER_CHECK: every frame of each 'still' span against the span's first frames, and each 'same' pair, as crops
    of the monster at full size. Returns (report, errors, crops for the sheet)."""
    MC = MONSTER_CHECK
    if not MC['still'] and not MC['same']:
        return {'note': 'MONSTER_CHECK is empty: no crop check'}, [], []
    by_id = {s['id']: s for s in tl['segments']}
    pm = tl['frame1_match']
    need = set()
    for seg, a, b, _, _ in MC['still']:
        need.update(by_id[seg]['frame0'] + l for l in range(a, b + 1))
    for pa, pb, *_ in MC['same']:
        need.update(by_id[seg]['frame0'] + l for seg, l in (pa, pb))
    print(f'monster crops: decoding {len(need)} full-size frames ...', flush=True)
    frs = frames_at(full, need)
    rep, errs, sheet = {'still': [], 'same': []}, [], []
    for seg, a, b, box, what in MC['still']:
        f0 = by_id[seg]['frame0']
        C = {l: crop(frs[f0 + l], box) for l in range(a, b + 1)}

        def m3(l):  # the 3-frame mean about local l, inside the span
            return np.clip(np.mean([C[min(max(x, a), b)].astype(np.float32) for x in (l - 1, l, l + 1)], 0) + 0.5,
                           0, 255).astype(np.uint8)
        ref, ref3 = C[a], m3(a + 1)
        ds = [cdiff(ref, C[l]) for l in range(a, b + 1)]
        bs = [block_max(ref3, m3(l)) for l in range(a + 1, b + 1)]
        sh = np.array([edge_shift(ref3, m3(l))[:2] for l in range(a + 1, b + 1)])
        k = SHIFT_MED // 2
        med = np.array([np.median(sh[max(0, i - k):i + k + 1], 0) for i in range(len(sh))])
        axes, test = shift_axes(ref3, m3(min(a + 3, b)))
        mx, bx = max(ds), max(bs)
        wd = a + int(np.argmax(ds))
        shx, shy = float(np.abs(med[:, 0]).max()), float(np.abs(med[:, 1]).max())
        raw = [round(float(np.abs(sh[:, 0]).max()), 2), round(float(np.abs(sh[:, 1]).max()), 2)]
        ws = a + 1 + int(np.argmax(np.maximum(np.abs(med[:, 0]) * axes['x'], np.abs(med[:, 1]) * axes['y'])))
        worst = a + 1 + int(np.argmax(np.array(bs) / BLOCK_MAX + np.array(ds[1:]) / CROP_MAX))
        checked = ''.join(k for k in 'xy' if axes[k])
        rep['still'].append({'segment': seg, 'local': [a, b], 'frames': [f0 + a, f0 + b], 'box': list(box), 'what': what,
                             'max_diff': round(mx, 3), 'max_diff_local': wd, 'mean_diff': round(float(np.mean(ds)), 3),
                             'block_max_3mean': round(bx, 2), 'max_edge_shift': [round(shx, 2), round(shy, 2)],
                             'max_edge_shift_raw_per_frame': raw,
                             'max_edge_shift_local': ws, 'shift_axes_checked': checked or 'none',
                             'shift_self_test': test, 'worst_local': worst})
        over = (axes['x'] and shx > SHIFT_MAX) or (axes['y'] and shy > SHIFT_MAX)
        if mx > CROP_MAX or bx > BLOCK_MAX or over:
            errs.append(f'monster crop {seg} L{a}-{b} ({what}): changes by {mx:.2f} mean / {bx:.1f} block, edges shift '
                        f'up to ({shx:.2f}, {shy:.2f}) px, axes checked {checked or "none"} '
                        f'(limits {CROP_MAX} / {BLOCK_MAX} / {SHIFT_MAX})')
        note = (f'{what}, L{a}-{b} locked: max {mx:.2f} mean, {bx:.1f} block, edges move <= '
                + ', '.join(f'{k} {v:.2f}' if axes[k] else f'{k} n/m' for k, v in (('x', shx), ('y', shy))) + ' px')
        sheet.append((f'{seg} L{a} f{f0 + a}', ref, f'{seg} L{worst} f{f0 + worst}', C[worst], note))
    for (sa, la), (sb, lb), box, what, light, *lens in MC['same']:
        fa, fb = by_id[sa]['frame0'] + la, by_id[sb]['frame0'] + lb
        FA, FB = frs[fa], frs[fb]
        if sa == 'S01a' and sb == 'S01b':  # S01a = S01's camera under the frame-1 view offset; S01b L30 = S01's camera
            FB = apply_punch(FB, (pm['zoom'], tuple(pm['fix'])))
        if lens:
            scene, ca, cb = lens[0]
            FA = lens_warp(FA, scene_camera(scene, ca), scene_camera(scene, cb))
        A, B = crop(FA, box), crop(FB, box)
        dv, bx = cdiff(A, B), block_max(A, B)
        sx, sy, gn = edge_shift(A, B)
        axes, test = shift_axes(A, B)
        checked = ''.join(k for k in 'xy' if axes[k])
        rep['same'].append({'a': [sa, la, fa], 'b': [sb, lb, fb], 'box': list(box), 'what': what, 'light': light,
                            'lens': (f'{lens[0][0]} {lens[0][1]} re-projected into {lens[0][2]}' if lens else 'same'),
                            'diff': round(dv, 3), 'block_max': round(bx, 2), 'edge_shift': [sx, sy], 'edge_ncc': gn,
                            'shift_axes_checked': checked or 'none', 'shift_self_test': test})
        over = (axes['x'] and abs(sx) > SHIFT_MAX) or (axes['y'] and abs(sy) > SHIFT_MAX)
        bad = over or (light == 'same' and (dv > CROP_MAX or bx > BLOCK_MAX))
        if bad:
            errs.append(f'monster crop {sa} L{la} vs {sb} L{lb} ({what}, light {light}): diff {dv:.2f} / block {bx:.1f}, '
                        f'edges shift ({sx}, {sy}) px, axes checked {checked or "none"}')
        la_txt = f'{sa} L{la} f{fa}' + (' re-aimed' if lens else '')
        sheet.append((la_txt, A, f'{sb} L{lb} f{fb}', B,
                      f'{what}, light {light}: diff {dv:.2f}, block {bx:.1f}, shift ('
                      + ', '.join(f'{v}' if axes[k] else 'n/m' for k, v in (('x', sx), ('y', sy)))
                      + f') px, edge NCC {gn}'))
    return rep, errs, sheet


# ----------------------------------------------------------------------------- frame 1 against Part 3's last frame
def ncc(a, b, mask=None):
    a, b = a.astype(np.float64), b.astype(np.float64)
    if mask is not None:
        a, b = a[mask], b[mask]
    a, b = a - a.mean(), b - b.mean()
    return float((a * b).sum() / (np.sqrt((a * a).sum() * (b * b).sum()) + 1e-12))


def lum(fr, size=(270, 480)):
    g = np.asarray(Image.fromarray(fr).resize(size, Image.LANCZOS), np.float32)
    return g[..., 0] * 0.299 + g[..., 1] * 0.587 + g[..., 2] * 0.114


def frame1_check(tl, full):
    """Part 4's frame 0 (the preview) against Part 3's last picture frame: the clean picture (S19c's last frame under
    Part 3's freeze punch-in, 1.13 about (993.9, 1276.0)) and the published frame (Part 3 final f2600, under its
    overlays). Luminance NCC at 270x480 (the published one above the end card, y < 700, its clock and circle masked, as
    timeline.json frame1_match measured) and the blurred mean |diff| against the clean picture."""
    m = tl['frame1_match']
    p4 = video_frame(full, 0)
    p3_clean = apply_punch(video_frame(P3_S19C, 99), (m['zoom'], tuple(m['fix'])))
    p3_final = video_frame(P3_FINAL, m['measured']['final_frame'])
    mask = np.zeros((480, 270), bool)
    mask[:700 * 480 // H] = True
    for x0, y0, x1, y1 in P3_MASKS:
        mask[y0 * 480 // H:y1 * 480 // H + 1, x0 * 270 // W:x1 * 270 // W + 1] = False
    L4, Lc, Lf = lum(p4), lum(p3_clean), lum(p3_final)
    s01 = np.asarray(Image.open(EP / 'storyboard' / 'S01.png').convert('RGB'))
    rep = {'p3_clean': f"ep03 render/clips/S19c.mp4 L99 under the 1.13 punch about {m['fix']}",
           'p3_final': f"ep03 final f{m['measured']['final_frame']}",
           'ncc_vs_p3_clean_whole': round(ncc(L4, Lc), 4),
           'ncc_vs_p3_final_above_card': round(ncc(L4, Lf, mask), 4),
           'ncc_p3_clean_vs_p3_final_above_card': round(ncc(Lc, Lf, mask), 4),
           'ncc_vs_p3_final_uncropped_s19c': round(ncc(lum(video_frame(P3_S19C, 99)), Lf, mask), 4),
           'mean_diff_vs_p3_clean': round(cdiff(p4, p3_clean), 2),
           'ncc_vs_s01_png_under_punch': round(ncc(L4, lum(apply_punch(s01, (m['zoom'], tuple(m['fix']))))), 4),
           'regions': {}}
    for name, box in P1_REGIONS.items():  # where the two pictures differ: the shapes match, the monster's colour does not
        a, b = crop(p3_clean, box), crop(p4, box)
        rep['regions'][name] = {'box': list(box), 'mean_diff': round(cdiff(a, b), 2),
                                'ncc_lum': round(ncc(lum(a, (a.shape[1] // 4, a.shape[0] // 4)), lum(b, (b.shape[1] // 4, b.shape[0] // 4))), 4),
                                'edge_shift': list(edge_shift(a, b)[:2]),
                                'p3_mean_rgb': [round(float(v)) for v in a.reshape(-1, 3).mean(0)],
                                'p4_mean_rgb': [round(float(v)) for v in b.reshape(-1, 3).mean(0)]}
    errs = []
    if rep['ncc_vs_p3_clean_whole'] < 0.9:
        errs.append(f"frame 0 vs Part 3's last picture: luminance NCC {rep['ncc_vs_p3_clean_whole']} (< 0.9)")
    return rep, errs, (p3_final, p3_clean, p4)


def frame1_sheet(imgs, rep, out):
    p3_final, p3_clean, p4 = imgs
    PW = 432
    PH = PW * 16 // 9
    dd = np.clip(np.abs(p4.astype(np.int16) - p3_clean.astype(np.int16)).mean(2) * 4, 0, 255).astype(np.uint8)
    diff = np.repeat(dd[..., None], 3, 2)
    panels = [(p3_final, "PART 3 as published: final f2600", 'its last frame, under its own overlays'),
              (p3_clean, "PART 3's last PICTURE", 'S19c L99 under the 1.13x freeze punch-in'),
              (p4, 'PART 4 frame 0 (this preview)', 'S01a L0: S01 camera + the view offset'),
              (diff, '|PART 4 f0 - PART 3 picture| x4', 'black = identical')]
    # the frame-1 gap (its fingertips over his beanie), at full size, both pictures
    zx0, zy0, zx1, zy1 = 690, 150, 1050, 790
    zoom_a = Image.fromarray(p3_clean[zy0:zy1, zx0:zx1])
    zoom_b = Image.fromarray(p4[zy0:zy1, zx0:zx1])
    ZW = 2 * PW + 18
    zh = int((zy1 - zy0) * (ZW / 2 - 9) / (zx1 - zx0))
    tw = 4 * PW + 54
    dd0 = ImageDraw.Draw(Image.new('RGB', (8, 8)))
    head = [("Local three.js renders (not AI). Part 4's frame 0 is rebuilt in 3D: S01's camera (Part 3's S19 wide) with a view "
             "offset equal to Part 3's 1.13x freeze punch-in about (993.9, 1276.0).", GREY, False),
            (f"Luminance NCC: Part 4 f0 vs Part 3's clean last picture {rep['ncc_vs_p3_clean_whole']} (whole frame); vs the "
             f"published f2600 {rep['ncc_vs_p3_final_above_card']} above the end card (clock + circle masked; Part 3's own "
             f"picture vs its final: {rep['ncc_p3_clean_vs_p3_final_above_card']}).", WHITE, True),
            ("Per region, Part 3 picture -> Part 4 f0 (blurred mean |diff|, mean RGB, edge shift px): "
             + '; '.join(f"{k} {v['mean_diff']}, {tuple(v['p3_mean_rgb'])} -> {tuple(v['p4_mean_rgb'])}, "
                         f"({v['edge_shift'][0]}, {v['edge_shift'][1]})" for k, v in rep['regions'].items()) + '.', WHITE, False),
            ("The shapes, the pose and the frame-1 gap are the same; the monster's colours are Part 4's colour lock "
             "(GUEST_LOCK_P4, approved in step 3: putty-gray head, navy blazer), so they step at the hand-over. The overlays, red "
             "tint and vignette of Part 3's freeze are edit-made and are not part of the picture.", GREY, False)]
    rows = [(ln, col, b) for txt, col, b in head for ln in wrap(dd0, txt, F(26, b), tw)]
    top = 70 + len(rows) * 36 + 24
    sh = Image.new('RGB', (40 + 4 * PW + 3 * 18, top + PH + 100 + 60 + zh + 120), BG)
    d = ImageDraw.Draw(sh)
    d.text((20, 14), f"{TITLE}: frame 0 against Part 3's last frame", font=F(40), fill=WHITE)
    lines_in(d, (20, 70), rows, tw, 26, 10)
    y = top
    for k, (im, a, b) in enumerate(panels):
        x = 20 + k * (PW + 18)
        sh.paste(Image.fromarray(im).resize((PW, PH), Image.LANCZOS), (x, y))
        lines_in(d, (x, y + PH + 8), [(a, YEL, True)] + [(ln, GREY, False) for ln in wrap(d, b, F(24, False), PW)], PW, 24, 8)
    y += PH + 100 + 30
    d.text((20, y), "The frame-1 gap (its fingertips over Brody's beanie), full size: Part 3's last picture | Part 4 frame 0",
           font=F(28), fill=WHITE)
    y += 44
    zw = ZW // 2 - 9
    sh.paste(zoom_a.resize((zw, zh), Image.LANCZOS), (20, y))
    sh.paste(zoom_b.resize((zw, zh), Image.LANCZOS), (20 + zw + 18, y))
    lines_in(d, (40 + ZW, y), [('Part 3 picture (left)', YEL, True), ('Part 4 f0 (right)', YEL, True),
                               (f'crop x {zx0}-{zx1}, y {zy0}-{zy1}', GREY, False),
                               ('the documented frame-1 exemption', GREY, False), ('(OUTLINE.md, Monster section):', GREY, False),
                               ('the gap opens to >= 20 px at', GREY, False), ('phone size by f6 via the flinch', GREY, False)],
             sh.width - 60 - ZW, 26, 10)
    sh.save(out, quality=88)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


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


def wrap(d, txt, f, w):
    out, cur = [], ''
    for word in txt.split():
        t = (cur + ' ' + word).strip()
        if d.textlength(t, font=f) <= w or not cur:
            cur = t
        else:
            out.append(cur)
            cur = word
    return out + ([cur] if cur else [])


def keyframes_sheet(tl, P, kept, keys, still_at, out):
    """Two segment blocks per row (story order left to right, then down); per block: the label column and 4-6 frames.
    Labels are sized to stay readable with the sheet shown at half size."""
    TW, PAD, LBL, CAP, PER = 236, 8, 262, 126, 2
    TH = TW * 16 // 9
    segs = tl['segments']
    bw = LBL + 6 * (TW + PAD)
    rowh = CAP + TH + 34
    rows = (len(segs) + PER - 1) // PER
    sh = Image.new('RGB', (PER * bw + (PER - 1) * 40 + 40, 150 + rows * rowh), BG)
    d = ImageDraw.Draw(sh)
    d.text((20, 14), f'{TITLE}: key frames of every segment ({len(segs)}), read from the assembled cut', font=F(46), fill=WHITE)
    d.text((20, 80), 'Local three.js renders (toy-block figures), not AI output. Above each frame: episode frame + time / local frame + '
                     'sync event on it / = the approved still it passes. (edit) = made in step 5, nothing moves for it here.',
           font=F(27, False), fill=GREY)
    ev = {}
    for e in tl['events']:
        ev.setdefault(e['frame'], []).append(e['id'] + (' (edit)' if e['edit_only'] else ''))
    for r, s in enumerate(segs):
        x0 = 20 + (r % PER) * (bw + 40)
        y = 150 + (r // PER) * rowh
        d.line((x0, y - 6, x0 + bw - 10, y - 6), fill=(80, 80, 90), width=3)
        what = Path(s['scene']).name if s['kind'] == 'clip' else ('true black (edit)' if s['kind'] == 'black'
                                                                   else f"{s['source']['segment']} L{s['source']['local_frame']} held")
        mon = s.get('monster', {})
        mtxt = 'MONSTER IN' if mon.get('on_screen') else 'no monster'
        name, sz = f"{r + 1}. {s['id']}", 44
        while sz > 26 and d.textlength(name, font=F(sz)) > LBL - 14:  # long ids (BLACK, FREEZE) shrink to fit
            sz -= 2
        lines_in(d, (x0, y + 8 + (44 - sz) // 2), [(name, YEL, True)], LBL - 14, sz)
        lines_in(d, (x0, y + 70), [(what, WHITE, False), ('+'.join(b['beat'] for b in s['beats']), WHITE, True),
                                   (f"{s['start']:.2f}-{s['end']:.2f} s", GREY, False), (f"f{s['frame0']}-{s['frame1'] - 1}", GREY, False),
                                   (f"{s['frames']} frames", GREY, False), (mtxt, RED if mon.get('on_screen') else GREY, True)],
                 LBL - 14, 26, 10)
        for k, fi in enumerate(keys[s['id']]):
            x = x0 + LBL + k * (TW + PAD)
            l = fi - s['frame0']
            tag = ', '.join(ev.get(fi, [])) or ('first' if l == 0 else 'last' if l == s['frames'] - 1 else '')
            pu = punch_at(P, fi)
            if pu and abs(pu[0] - 1) > 1e-6:
                tag = (tag + ' ' if tag else '') + f'[{pu[0] * 100:.1f}%]'
            st = still_at.get(s['id'], {}).get(l)
            lines_in(d, (x, y + 2), [(f'f{fi}  {fi / FPS:.2f} s', YEL, True), (f'L{l}  {tag}', WHITE, False),
                                     (f'= {st}' if st else '', BLUE, True)], TW, 27, 9)
            sh.paste(thumb(kept[fi], TW), (x, y + CAP))
    sh.save(out, quality=84)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


def gap_text(c):
    """The words either side of a cut, short enough for a tile: "'word' 1.234" is the word's measured onset (before)
    or end (after); the ms are the clear air to the cut."""
    g = c['gap']
    bw, aw = (g.get('before') or '').replace(' starts ', ' '), (g.get('after') or '').replace(' ends ', ' ends ')
    if c['sits'].startswith('on '):  # a cut on a word: the last frame boundary at or before its onset
        return [f"ON {bw}: cut {g['clear_before_ms']} ms before it", f"after {aw} (+{g['clear_after_ms']} ms)"]
    a = f"after {aw} (+{g['clear_after_ms']} ms)" if aw else 'after: the start'
    b = f"next {bw} (-{g['clear_before_ms']} ms)" if bw else 'next: nothing'
    return [a, b]


def cuts_sheet(tl, kept, seg_at, out):
    TW, GAP, PER = 280, 8, 3
    TH = TW * 16 // 9
    cuts = tl['cuts']
    tile_w, head, sub = 2 * TW + GAP, 116, 38
    tile_h = head + TH + sub + 30
    rows = (len(cuts) + PER - 1) // PER
    sh = Image.new('RGB', (PER * (tile_w + 36) + 36, 150 + rows * tile_h), BG)
    d = ImageDraw.Draw(sh)
    d.text((20, 14), f'{TITLE}: every cut ({len(cuts)}), last frame before | first frame after', font=F(40), fill=WHITE)
    sub_txt = ('Local three.js renders (not AI), read from the assembled cut. Head: cut frame, time, segments; the words either '
               "side ('word' + its measured end / onset in s, and the ms of clear air to the cut) or the onset a cut on a word sits on.")
    lines_in(d, (20, 68), [(ln, GREY, False) for ln in wrap(d, sub_txt, F(25, False), sh.width - 40)], sh.width - 40, 25, 8)
    for k, c in enumerate(cuts):
        x, y = 36 + (k % PER) * (tile_w + 36), 150 + (k // PER) * tile_h
        lines_in(d, (x, y), [(f"{k + 1}. f{c['frame']}  {c['t']:.3f} s  {c['from']} > {c['to']}", YEL, True)], tile_w, 27, 9)
        lines_in(d, (x, y + 40), [(t, WHITE, False) for t in gap_text(c)], tile_w, 25, 9)
        for j, fi in enumerate((c['frame'] - 1, c['frame'])):
            s = seg_at[fi]
            sh.paste(thumb(kept[fi], TW), (x + j * (TW + GAP), y + head))
            lines_in(d, (x + j * (TW + GAP), y + head + TH + 5),
                     [(f"{'last' if j == 0 else 'first'} f{fi}  {s['id']} L{fi - s['frame0']}", GREY, False)], TW, 25)
    sh.save(out, quality=85)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


def events_sheet(tl, beats, BF, kept, seg_at, out):
    TW, COLS, CAP = 216, 8, 96
    items = [(BF[b['id']], 0, f"{b['id']} START", True) for b in beats]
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
                             (name, BLUE if is_beat else WHITE, True)], TW, 23, 7)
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
    tw = max(tw, 560)
    th = 40 + CH + 106
    rows = (len(tiles) + PER - 1) // PER
    shw = PER * (tw + 30) + 30
    sub = ('Local three.js renders (not AI), read from the assembled cut. Each pair: the crop in the first frame of a span '
           'and in its most different frame (or two frames across a cut or a light change; "re-aimed" = S05a re-projected '
           "into B08's lens, same camera position); mean = blurred mean |diff| (0-255), block = largest 8x8 block-mean "
           '|diff| (3-frame means), edges / shift = largest edge shift in px (n/m = one long straight edge: not measurable '
           'on that axis).')
    sub_l = wrap(d, sub, F(23, False), shw - 40)
    top = 66 + len(sub_l) * 30 + 20
    sh = Image.new('RGB', (shw, top + rows * th), BG)
    d = ImageDraw.Draw(sh)
    d.text((20, 14), f"{TITLE}: the monster's frozen pose, as crops (full size)", font=F(38), fill=WHITE)
    for j, ln in enumerate(sub_l):
        d.text((20, 66 + j * 30), ln, font=F(23, False), fill=GREY)
    for k, (la, a, lb, b, note) in enumerate(tiles):
        x, y = 30 + (k % PER) * (tw + 30), top + (k // PER) * th
        d.text((x, y), la, font=F(24), fill=YEL)
        xb = x + slot(la, a) + 10
        d.text((xb, y), lb, font=F(24), fill=YEL)
        sh.paste(a, (x, y + 36))
        sh.paste(b, (xb, y + 36))
        for j, ln in enumerate(wrap(d, note, F(23, False), tw)[:3]):
            d.text((x, y + 42 + CH + j * 30), ln, font=F(23, False), fill=WHITE)
    sh.save(out, quality=86)
    print(f'wrote {out.relative_to(EP)} ({sh.width}x{sh.height})')


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--sheets-only', action='store_true', help='keep the preview mp4s; redo the checks and sheets')
    ap.add_argument('--no-punch', action='store_true', help="leave out timeline.json's 2D punch_ins (Part 4 has none)")
    ap.add_argument('--crf', type=int, default=18, help='H.264 crf of the full-size preview')
    ap.add_argument('--preset', default='medium')
    ap.add_argument('--commit-mb', type=float, default=95.0, help='the full preview goes to storyboard/anim/ at most this big, else render/')
    ap.add_argument('--small-mb', type=float, default=22.0, help='size cap of the 540x960 copy (MB)')
    ap.add_argument('--small-crf', type=int, default=19, help='H.264 crf of the 540x960 copy (capped by --small-mb)')
    ap.add_argument('--small-only', action='store_true', help='keep the full preview; re-make the 540x960 copy, the checks and sheets')
    ap.add_argument('--monster-only', action='store_true', help='only the monster crop check and its sheet (no report)')
    a = ap.parse_args()
    tl, beats, stills, words = load()
    N = check_timeline(tl)
    P = punches(tl, not a.no_punch)
    if a.monster_only:
        mon, e4, mon_items = monster_check(tl, full_path())
        monster_sheet(mon_items, ANIM / 'monster-check-sheet.jpg')
        print(json.dumps(mon, indent=1))
        print('\nPROBLEMS:\n  ' + '\n  '.join(e4) if e4 else '\nmonster crops ok')
        return 1 if e4 else 0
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
    rep, e3, kept, keys, seg_at, still_at, BF = analyse(tl, beats, stills, words, P, N, full)
    errs += e3
    mon, e4, mon_items = monster_check(tl, full)
    errs += e4
    f1, e5, f1_imgs = frame1_check(tl, full)
    errs += e5
    keyframes_sheet(tl, P, kept, keys, still_at, ANIM / 'clips-keyframes-sheet.jpg')
    cuts_sheet(tl, kept, seg_at, ANIM / 'cuts-sheet.jpg')
    events_sheet(tl, beats, BF, kept, seg_at, ANIM / 'events-sheet.jpg')
    monster_sheet(mon_items, ANIM / 'monster-check-sheet.jpg')
    frame1_sheet(f1_imgs, f1, ANIM / 'frame1-vs-part3.jpg')
    report = {'how': 'written by src/preview.py; do not hand-edit', 'timeline_frames': N, 'picture_s': round(N / FPS, 4),
              'voice_track_s': tl['duration'],
              'punch_ins': {'applied_2d': [{k: p[k] for k in ('id', 'f0', 'f1', 'zoom', 'ease', 'fix')} for p in P],
                            'rendered_in_3d': [p['id'] for p in tl.get('punch_ins', []) if p.get('rendered_in_3d')]},
              'full': pr_full, 'small': pr_small, 'audio_full': au_full, 'audio_small': au_small, **rep, 'monster': mon,
              'frame1_vs_part3': f1, 'errors': errs}
    CHECK.write_text(json.dumps(report, indent=1) + '\n')
    print(f'wrote {CHECK.relative_to(EP)}')
    v = pr_full['video']
    print(f"\nfull ({pr_full['file']}): {v['frames_counted']} frames, {v['duration']:.3f} s, audio {pr_full['audio']['duration']:.3f} s "
          f"from {pr_full['audio']['start']}, {pr_full['size_mb']} MB; small: {pr_small['video']['frames_counted']} frames, "
          f"{pr_small['video']['duration']:.3f} s, {pr_small['size_mb']} MB")
    print('audio lag (samples) full:', [w['lag_samples'] for w in au_full['windows']], 'small:', [w['lag_samples'] for w in au_small['windows']],
          'first onset', au_full['first_onset_s'])
    for s in rep['segments']:
        print(f"  {s['id']:6s} {s['kind']:6s} " + (f"best shift {s['best_shift']:+d}, max frame diff {s['max_frame_diff']}"
                                                  if 'best_shift' in s else f"max RGB {s.get('max_rgb')}"))
    print('beats:', ', '.join(f"{b['beat']} f{b['frame']} {b['segment']} {'ok' if b['ok'] else 'BAD'}" for b in rep['beats']))
    print('stills (mean / p99 diff vs the preview frame):')
    for t in rep['stills']:
        print(f"  {t['file']:18s} {t['beat']} {t['t']:6.3f}  {t['segment']:6s} L{t['local_frame']:<3d} f{t['frame']:<5d} "
              f"{t['mean_diff']:5.2f} / {t['p99_diff']:5.1f}{'  DIFFERS' if t['differs'] else ''}")
    if mon.get('still') is not None:
        print('monster crops:')
        for m in mon['still']:
            print(f"  {m['segment']:6s} L{m['local'][0]}-{m['local'][1]}  {m['what']:28s} max {m['max_diff']}  mean {m['mean_diff']}  "
                  f"block {m['block_max_3mean']}  max shift {m['max_edge_shift']} (L{m['max_edge_shift_local']}, "
                  f"axes {m['shift_axes_checked']}; raw per frame {m['max_edge_shift_raw_per_frame']})")
        for m in mon['same']:
            print(f"  {m['a']} vs {m['b']} {m['what']} (light {m['light']}): diff {m['diff']}  block {m['block_max']}  "
                  f"shift {m['edge_shift']} (axes {m['shift_axes_checked']})  edge NCC {m['edge_ncc']}")
    print('frame 1 vs Part 3:', json.dumps(f1))
    if errs:
        print('\nPROBLEMS:\n  ' + '\n  '.join(errs))
        return 1
    print('\nall checks passed')
    return 0


if __name__ == '__main__':
    sys.exit(main())
