#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v3), VIDEO_RULES step 5: the export (Part G) and its checks on the exported files.
Adapted from Part 2's src/export.py.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/export.py
    ... export.py --reuse-video     # keep an encoded render/export/video-*.mp4 newer than the picture; re-mux + checks
    ... export.py --checks-only     # keep both MP4s; run the checks and the sheets again
    ... export.py --no-sheets       # skip src/sheets.py (rough-cut-check-frames.jpg, final-keyframes.jpg)

1. Export (Part G). The picture master render/picture.mp4 (src/edit.py: 2601 frames, captions, overlays, grade, shakes,
   crush, BLACK and FREEZE all burnt in, no audio) and the mastered mix final/mix.wav (src/sound.py: 48 kHz stereo,
   4,161,600 samples = 86.700 s, -14 LUFS, a -1.8 dBTP ceiling) become final/dont-open-the-door-ep03.mp4:
     video  libx264 -preset medium -crf CRF -maxrate RATE -bufsize 2xRATE -profile:v high -pix_fmt yuv420p, bt709 tags,
            a constant 30 fps; every BLACK frame (f1904-1933) forced to a keyframe, as src/edit.py does (an inter-coded
            black frame keeps a 1-2/255 ghost of the 'CREEEAK.' it showed a frame earlier; intra-coded flat black
            decodes to exactly 0). Part G's numbers are CRF 20 / 11M / 22M. This picture is detailed (render/picture.mp4
            runs ~75 Mb/s at CRF 15) and 86.7 s long, so 11M cannot fit the repo's 95 MB commit limit (MAX_MB; Part G
            allows 100 MB): ENCODES lists the settings in order of preference, chosen by a measured comparison of the
            ways to fit (raise the CRF under the 11M cap; keep CRF 20 and lower the cap, Part 2's way; or both), SSIM
            against the picture master; see ENCODE_CHOICE: CRF 22 / maxrate 9M / bufsize 18M. The first that muxes under
            MAX_MB is the export. Each fall-back's size is predicted from the last measured encode, so no encode is wasted.
     audio  AAC 320 kb/s, 48 kHz stereo, straight from the mix (no gain, no filter)
     -shortest -movflags +faststart
   The video is encoded once to render/export/video-crfC-maxR.mp4 (git-ignored) and then muxed with the audio
   (-c:v copy), so a re-mux never re-encodes the picture. final/preview-540x960.mp4 is the phone preview: the
   exported video scaled to 540x960 (lanczos, CRF 23, the BLACK keyframes too), AAC 160 kb/s from the same mix.
2. Checks on the EXPORTED files (exit 1 on a FAIL; everything measured goes to final/export_check.json):
     file       ffprobe -count_frames: 2601 video frames, 86.700 s, both streams start at 0, the audio stream as long
                as the video; the decoded audio = 4,161,600 samples plus at most one AAC frame of encoder padding past
                the edit list's end, all digital zero; H.264 High yuv420p 1080x1920 30/1 CFR, bt709 tags; AAC LC 48 kHz
                stereo at 320 kb/s (per-second packet rate over 0-67 s, where the room tone runs continuously; the
                encoder spends less on the digital silence after 'doors'); moov before mdat (+faststart); size < MAX_MB;
                the BLACK frames are keyframes; every clip's frame count = its timeline segment (H1 File)
     a/v sync   the decoded AAC cross-correlated with audio/voice-track.wav (the voices the picture was cut to, padded
                with silence to 86.700 s as src/preview.py does) in the loudest 0.6 s voice window of each sixth of the
                episode (+-60 ms searched): every lag 0 samples; plus the whole file against final/mix.wav (best lag
                over +-100 samples, and the coding residual); the latch click in the first 10 ms, the last 2 ms silent
     loudness   ffmpeg ebur128=peak=true and loudnorm on the MP4: -14 LUFS +-0.5; true peak <= -1.0 dBTP (H1) and the
                brief's tighter <= -1.5 dBTP (edit/sound_check_config.json tp_max_mp4), both ebur128 and loudnorm
     events     every timeline sync event, on the decoded AAC. Each event is measured in its own layer OF THE EXPORTED
                AUDIO: the MP4 minus the master gain x the other two stems (final/stems/*.wav), so a voice syllable
                cannot stand in for an effect and vice versa:
                  cue events   the onset detector of tools/animatic/check_sound.py (a >= 9 dB band rise) on the
                               effects layer of the MP4
                  scripted stops ('jolt', 'drift': a >= 10 dB drop in the configured band) on the effects layer
                  voice events the house method (check_sound.py): the word's measured start (audio/word_times.json)
                               plus the MP4's local lag against the voice track at that word (GCC-PHAT, must be 0);
                               the 'cut-*' events after silence by the onset detector on the voice layer
                  moved events edit/sound_cues.json moved_events ('land': the body thud sits on the contact frame
                               measured from render/clips/S13.mp4, f1085, not the timeline's f1088): its cue's onset
                               on the effects layer against the MEASURED contact frame (+-1); the timeline frame is
                               listed beside it
                each must fall within +-1 frame of the event's picture frame and within 33.3 ms of its time.
                '(none)' events must have no cue. Every event also gets the MP4's local lag against final/mix.wav
                (GCC-PHAT, 0.6 s around it): 0 samples wherever there is sound.
     picture    the exported picture under the overlays against storyboard/anim/preview-540x960.mp4 (src/preview.py:
                the clips + BLACK + FREEZE, no edit), frame for frame. Both are read at 540x960 (each file's own colour
                matrix), the preview frame gets the edit's own picture-level maths that change luma (overlays.json
                'picture': the B01-B06 shadow lift on f0-f600, the shake/freeze-punch window, the C4 crush factor; the
                cold-shadow grade keeps luma), then both go to 90x160 Rec.709 luma (6x6 averages) with every caption /
                overlay / end-card box of the frame masked (padded). Per segment the export is compared with the
                preview shifted -2..+2 frames (each frame's mean removed, so a level offset cannot pass for motion) and
                the best shift must be 0, or the segment is static (all shifts within 0.05 of 255: nothing moves to tell
                them apart; its ends are pinned by the cut test); every moving frame must be closest to its own preview
                frame; every frame's own difference must be small (<= 2.5 of 255); each side of every cut must match its
                own side; the crush frames = the preview x the crush factor; the BLACK is black; the FREEZE holds the
                preview's frame (correlation above the card, under the red tint, flash and vignette)
     near-cut   every voice line that ends less than 0.1 s before the next cut (the creator's rule, D3), from
                audio/word_times.json (last word's end) and audio/lines/manifest.json (the clip's end), against
                timeline.json's cuts and the loop back to frame 0; and every line that ends at or after a cut (the cut
                sits inside the line, e.g. on the onset of its next word)
     preview    540x960, 2601 frames, both streams 86.700 s from 0, audio lag 0 against the voice track at 4 points
   (tools/animatic/check_sound.py <episode> --mp4 final/dont-open-the-door-ep03.mp4 --no-asr --out render/check/sound-mp4
   is run after an export: its result is folded into export_check.json when it is newer than the MP4)
3. Sheets: src/sheets.py reads the frames back from the exported MP4 (final/rough-cut-check-frames*.jpg,
   final/final-keyframes.jpg).
Everything here is local measurement of local renders (three.js + the local edit) and locally synthesized sound, not AI.
"""
import argparse
import json
import math
import re
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[2]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
from check_sound import ebur128_file, offset_near, onset_near  # noqa: E402  (the house onset/stop detectors)

FPS, SR = 30, 48000
TL = json.loads((EP / 'edit' / 'timeline.json').read_text())
OV = json.loads((EP / 'edit' / 'overlays.json').read_text())
PICFX = OV['picture']                 # the edit's picture-level effects (src/edit.py)
N = TL['frames']                      # 2601
DUR = N / FPS                         # 86.700 s (the timeline's 'duration' 86.67 is the voice runtime; the freeze absorbs 0.03 s)
assert TL['fps'] == FPS and list(TL['size']) == [1080, 1920] and sum(s['frames'] for s in TL['segments']) == N
N_SAMPLES = round(DUR * SR)           # 4,161,600
W, H = 1080, 1920
PIC = EP / 'render' / 'picture.mp4'
MIX = EP / 'final' / 'mix.wav'
VOICE = EP / 'audio' / 'voice-track.wav'
REF_PREVIEW = EP / 'storyboard' / 'anim' / 'preview-540x960.mp4'
OUT = EP / 'final' / 'dont-open-the-door-ep03.mp4'
PREVIEW = EP / 'final' / 'preview-540x960.mp4'
VDIR = EP / 'render' / 'export'
CHECK_JSON = EP / 'final' / 'export_check.json'
MAX_MB = 95.0                         # 1e6 bytes; the repo's commit limit (Part G: < 100 MB)
SND_CFG = json.loads((EP / 'edit' / 'sound_check_config.json').read_text())
TP_MAX = SND_CFG.get('tp_max_mp4', -1.5)   # dBTP on the decoded AAC (the brief; H1's limit is -1.0; the WAV is at -1.8)
LUFS, LUFS_TOL = -14.0, 0.5
TOL_F = 1                             # sync tolerance in frames
BLACK = tuple(PICFX['black'])         # (1904, 1933) inclusive
FREEZE = tuple(PICFX['freeze'])       # (2453, 2600) inclusive
# Settings in order of preference: (CRF, maxrate Mb/s; bufsize = 2x). The first whose mux is under MAX_MB is the export;
# the later ones are fall-backs (a lower cap at the same CRF). Chosen by measurement (ENCODE_CHOICE): every candidate was
# encoded in full with this script's settings (render/picture.mp4 of the edit commit 8ec7ef4) and compared with the picture
# master by SSIM (ffmpeg ssim, Y, per frame; dB = -10 log10(1 - SSIM)).
ENCODES = [(22, 9.0), (22, 8.5), (22, 8.0)]
ENCODE_CHOICE = {
    'why': ("Part G's CRF 20 / 11M encodes this cut to 114.0 MB of video (10.52 Mb/s: the clips carry a render film grain that "
            "x264 spends most of its bits on), so it cannot fit 95 MB. Two ways to fit were measured (the brief: raise the "
            "CRF; Part 2: keep CRF 20 and lower the cap) plus a mix of both. Raising the CRF alone under 11M has a cliff: "
            "CRF 23 = 95.0 MB, 23.5 = 67.1 MB, 24 = 43.1 MB (the grain stops being coded, shot by shot), so no stable CRF "
            "lands near 88 MB. Lowering the cap alone (CRF 20 / 8.5M, 88.6 MB) starves the hardest frames (the dawn f601, "
            "the cuts f1375 and f1072, the dark grainy B01-B06). CRF 22 / 9M (89.8 MB) matches the picture master better "
            "than CRF 20 / 8.5M on every summary and in 28 of 35 segments (it loses only on static or near-black shots: S13, "
            "S08b, S20, the FREEZE, the BLACK, S03a/b by <= 0.07 dB), and its mean SSIM equals Part G's 114 MB encode."),
    'candidates_video_only': [
        {'crf': 20, 'maxrate_M': 11.0, 'video_mb': 114.00, 'mbps': 10.52, 'ssim_y_mean': 0.88341, 'db_mean': 10.34, 'db_p1': 6.42,
         'db_p5': 6.85, 'db_min': 5.95, 'db_f0_600': 8.63, 'note': "Part G's numbers: too big"},
        {'crf': 20, 'maxrate_M': 8.5, 'video_mb': 88.57, 'mbps': 8.17, 'ssim_y_mean': 0.87811, 'db_mean': 10.14, 'db_p1': 6.47,
         'db_p5': 6.89, 'db_min': 6.02, 'db_f0_600': 8.41, 'note': "Part 2's way (lower cap)"},
        {'crf': 22, 'maxrate_M': 9.0, 'video_mb': 89.84, 'mbps': 8.29, 'ssim_y_mean': 0.88313, 'db_mean': 10.19, 'db_p1': 6.53,
         'db_p5': 6.98, 'db_min': 6.03, 'db_f0_600': 8.59, 'note': 'CHOSEN'},
        {'crf': 22, 'maxrate_M': 11.0, 'video_mb': 104.87, 'mbps': 9.68, 'note': 'too big'},
        {'crf': 22.5, 'maxrate_M': 11.0, 'video_mb': 100.76, 'mbps': 9.30, 'note': 'too big'},
        {'crf': 23, 'maxrate_M': 11.0, 'video_mb': 94.99, 'mbps': 8.77, 'ssim_y_mean': 0.88688, 'db_mean': 10.21, 'db_p1': 7.33,
         'db_p5': 7.99, 'db_min': 6.38, 'db_f0_600': 8.80, 'note': 'too big with the audio (~98 MB)'},
        {'crf': 23.5, 'maxrate_M': 11.0, 'video_mb': 67.07, 'mbps': 6.19, 'ssim_y_mean': 0.88029, 'db_mean': 9.95, 'db_p1': 7.48,
         'db_p5': 7.82, 'db_min': 6.79, 'db_f0_600': 8.62, 'note': 'past the cliff: grain dropped in part of the cut'},
        {'crf': 24, 'maxrate_M': 11.0, 'video_mb': 43.10, 'mbps': 3.98, 'note': 'grain dropped'},
    ],
    'summary': ("CRF 22 / 9M / 18M: 89.84 MB of video, SSIM Y mean 0.88313 (Part G's 114 MB CRF 20 / 11M: 0.88341; CRF 20 / "
                "8.5M at 88.57 MB: 0.87811), 1st-percentile frame 6.53 dB (6.47), better in 28 of 35 segments; raising the "
                "CRF alone under 11M has no stable point near 88 MB (CRF 23 = 95.0 MB, 23.5 = 67.1 MB)"),
}
PART_G_V = ['-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
            '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
            '-color_range', 'tv', '-r', str(FPS), '-fps_mode', 'cfr', '-threads', '2',
            '-force_key_frames', f'expr:between(n,{BLACK[0]},{BLACK[1]})']
results = []


def report(name, ok, measured, info=False, miss=False):
    """PASS/FAIL a check; INFO = measured and listed only; MISS = a target of this export's brief missed where the house
    rule (VIDEO_RULES) still passes: listed as an open issue, not a failure."""
    results.append({'name': name, 'pass': bool(ok), 'info': info, 'miss': bool(miss and not ok), 'measured': measured})
    tag = 'INFO' if info else ('PASS' if ok else ('MISS' if miss else 'FAIL'))
    print(f'{tag}  {name}: {measured}', flush=True)


def run(cmd, text=True):
    p = subprocess.run([str(c) for c in cmd], capture_output=True, text=text)
    if p.returncode:
        raise SystemExit(f"{' '.join(map(str, cmd))}\n{p.stderr}")
    return p


def rel(p):
    return str(Path(p).relative_to(EP))


# ----------------------------------------------------------------------------- export
def vname(crf, rate):
    return VDIR / f'video-crf{crf}-max{rate:g}M.mp4'


def encode_video(crf, rate, reuse):
    """Part G's x264 encode of the picture master, video only (the audio is muxed after, -c:v copy)."""
    VDIR.mkdir(parents=True, exist_ok=True)
    out = vname(crf, rate)
    if reuse and out.exists() and out.stat().st_mtime > PIC.stat().st_mtime:
        print(f'kept {rel(out)} ({out.stat().st_size / 1e6:.1f} MB, newer than the picture master)')
        return out
    t0 = time.time()
    tmp = out.with_suffix('.part.mp4')
    run(['ffmpeg', '-y', '-v', 'error', '-threads', '2', '-i', PIC, '-map', '0:v:0', '-an', *PART_G_V, '-crf', str(crf),
         '-maxrate', f'{rate:g}M', '-bufsize', f'{2 * rate:g}M', '-movflags', '+faststart', tmp])
    tmp.replace(out)
    print(f'encoded {rel(out)}: {out.stat().st_size / 1e6:.1f} MB in {time.time() - t0:.0f} s')
    return out


def mux(video, out):
    """The exported file: the encoded picture (copied) + the mix as AAC 320k 48 kHz stereo, -shortest, +faststart."""
    tmp = out.with_suffix('.part.mp4')
    run(['ffmpeg', '-y', '-v', 'error', '-i', video, '-i', MIX, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
         '-c:a', 'aac', '-b:a', '320k', '-ar', str(SR), '-ac', '2', '-shortest', '-movflags', '+faststart', tmp])
    tmp.replace(out)
    return out.stat().st_size / 1e6


def make_preview():
    tmp = PREVIEW.with_suffix('.part.mp4')
    run(['ffmpeg', '-y', '-v', 'error', '-threads', '2', '-i', OUT, '-i', MIX, '-map', '0:v:0', '-map', '1:a:0',
         '-vf', 'scale=540:960:flags=lanczos', *PART_G_V, '-crf', '23', '-maxrate', '4M', '-bufsize', '8M', '-c:a', 'aac',
         '-b:a', '160k', '-ar', str(SR), '-ac', '2', '-shortest', '-movflags', '+faststart', tmp])
    tmp.replace(PREVIEW)
    print(f'wrote {rel(PREVIEW)} ({PREVIEW.stat().st_size / 1e6:.1f} MB)')


# ----------------------------------------------------------------------------- file checks
def probe(path):
    p = run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries',
             'stream=index,codec_type,codec_name,profile,pix_fmt,width,height,r_frame_rate,avg_frame_rate,nb_read_frames,'
             'duration,start_time,sample_rate,channels,bit_rate,color_space,color_transfer,color_primaries,color_range'
             ':format=duration,size,bit_rate', '-of', 'json', path])
    j = json.loads(p.stdout)
    v = next(s for s in j['streams'] if s['codec_type'] == 'video')
    a = next(s for s in j['streams'] if s['codec_type'] == 'audio')
    return j, v, a


def top_atoms(path):
    """The MP4's top-level box types in file order (faststart: moov before mdat)."""
    out = []
    with open(path, 'rb') as f:
        while True:
            h = f.read(8)
            if len(h) < 8:
                break
            size, typ = int.from_bytes(h[:4], 'big'), h[4:].decode('latin1')
            if size == 1:
                size = int.from_bytes(f.read(8), 'big')
                f.seek(size - 16, 1)
            elif size == 0:
                out.append(typ)
                break
            else:
                f.seek(size - 8, 1)
            out.append(typ)
    return out


def keyframes(path):
    """Frame indices of the video stream's keyframes (packet flags, in decode order = display order: no B-pyramid
    reordering changes which packet is a keyframe)."""
    p = run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time,flags', '-of', 'csv=p=0', path])
    rows = [ln.split(',') for ln in p.stdout.split()]
    return sorted(int(round(float(r[0]) * FPS)) for r in rows if 'K' in r[1])


def decode_audio(path, ch=2):
    raw = run(['ffmpeg', '-v', 'error', '-i', path, '-map', '0:a:0', '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], text=False).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).astype(np.float64)


def xcorr_lag(ref, sig, s0, L, M):
    """Lag (samples, + = sig is late) of sig against ref[s0:s0+L], searched over +-M, and the correlation at lag 0."""
    x = ref[s0:s0 + L]
    y = sig[max(0, s0 - M):s0 + L + M]
    pad = M - (s0 - max(0, s0 - M))
    y = np.concatenate([np.zeros(pad), y, np.zeros(max(0, L + 2 * M - pad - len(y)))])
    n = 1 << int(np.ceil(np.log2(len(y) + len(x))))
    c = np.fft.irfft(np.fft.rfft(y, n) * np.conj(np.fft.rfft(x, n)), n)[:2 * M + 1]
    lag = int(np.argmax(c)) - M
    yy = sig[s0:s0 + L]
    r0 = float(np.dot(x, yy) / (np.linalg.norm(x) * np.linalg.norm(yy) + 1e-12))
    return lag, r0


def phat_lag(ref, sig, s0, L, M):
    """Lag (samples) of sig against ref[s0:s0+L] by GCC-PHAT (phase transform): a sharp peak even on a ringing,
    nearly periodic window, where plain correlation can pick a neighbouring period."""
    x = ref[s0:s0 + L] * np.hanning(L)
    lo = s0 - M
    y = sig[max(0, lo):s0 + L + M]
    y = np.concatenate([np.zeros(max(0, -lo)), y, np.zeros(max(0, L + 2 * M - max(0, -lo) - len(y)))])
    n = 1 << int(np.ceil(np.log2(len(y) + len(x))))
    R = np.fft.rfft(y, n) * np.conj(np.fft.rfft(x, n))
    c = np.fft.irfft(R / (np.abs(R) + 1e-12 * np.abs(R).max()), n)[:2 * M + 1]
    return int(np.argmax(c)) - M


def aac_rates(path):
    """The audio stream's bit rate in kb/s for each whole second (from the packet sizes)."""
    p = run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'packet=pts_time,size', '-of', 'csv=p=0', path])
    rows = [ln.split(',') for ln in p.stdout.split()]
    t = np.array([float(r[0]) for r in rows])
    b = np.array([int(r[1]) for r in rows]) * 8 / 1000
    sec = np.clip(np.floor(t), 0, int(DUR) - 1).astype(int)
    return np.bincount(sec, weights=b, minlength=int(DUR))


def check_file(path, frames_expected, size_wh, audio_kbps, label):
    j, v, a = probe(path)
    size_mb = int(j['format']['size']) / 1e6
    nf = int(v['nb_read_frames'])
    vd, ad = float(v['duration']), float(a['duration'])
    vs, as_ = float(v.get('start_time', 0)), float(a.get('start_time', 0))
    report(f'{label}: {frames_expected} video frames, video {DUR:.3f} s from 0', nf == frames_expected and abs(vd - DUR) < 1e-3 and abs(vs) < 1e-6,
           f'{nf} frames counted, video stream {vd:.6f} s starting at {vs:.6f} s')
    report(f'{label}: audio stream {DUR:.3f} s from 0 (as long as the video)', abs(ad - DUR) < 1e-3 and abs(as_) < 1e-6,
           f'audio stream {ad:.6f} s starting at {as_:.6f} s ({(ad - vd) * 1000:+.2f} ms vs the video)')
    rates = aac_rates(path)
    t_bed = int(TL_EV['drift']['t'])  # 0 -> 'drift' (67.1 s): the room tone runs continuously until every sound cuts dead
    bed = float(np.mean(rates[:t_bed]))
    ok_fmt = (v['codec_name'] == 'h264' and v['profile'] == 'High' and v['pix_fmt'] == 'yuv420p' and (v['width'], v['height']) == size_wh
              and v['r_frame_rate'] == '30/1' and v['avg_frame_rate'] == '30/1' and a['codec_name'] == 'aac' and a.get('profile') == 'LC'
              and a['sample_rate'] == str(SR) and int(a['channels']) == 2 and abs(bed - audio_kbps) <= 0.10 * audio_kbps)  # the native AAC encoder is ABR
    report(f'{label}: codecs (Part G)', ok_fmt,
           f"{v['codec_name']} {v['profile']} {v['pix_fmt']} {v['width']}x{v['height']} {v['r_frame_rate']} fps (avg {v['avg_frame_rate']}), "
           f"{int(v.get('bit_rate', 0)) / 1e6:.2f} Mb/s; {a['codec_name']} {a.get('profile', '')} {a['sample_rate']} Hz {a['channels']} ch, "
           f"asked {audio_kbps} kb/s: {bed:.0f} kb/s over 0-{t_bed} s (the continuous room tone), {np.mean(rates[t_bed:]):.0f} kb/s after "
           f"'doors' (voices and hits over digital silence: min {min(rates):.0f} kb/s/s), {int(a.get('bit_rate', 0)) // 1000} kb/s file average")
    report(f'{label}: bt709 colour tags, SDR', all(v.get(k) == 'bt709' for k in ('color_space', 'color_transfer', 'color_primaries')) and v.get('color_range') == 'tv',
           f"{v.get('color_space')}/{v.get('color_transfer')}/{v.get('color_primaries')}, range {v.get('color_range')}")
    atoms = top_atoms(path)
    report(f'{label}: +faststart (moov before mdat)', 'moov' in atoms and 'mdat' in atoms and atoms.index('moov') < atoms.index('mdat'),
           ' '.join(atoms))
    report(f'{label}: size < {MAX_MB:.0f} MB', size_mb < MAX_MB, f"{size_mb:.2f} MB ({int(path.stat().st_size):,} bytes, {int(j['format']['bit_rate']) / 1e6:.2f} Mb/s overall)")
    kf = keyframes(path)
    blk = set(range(BLACK[0], BLACK[1] + 1))
    report(f'{label}: every BLACK frame f{BLACK[0]}-{BLACK[1]} is a keyframe (no inter-coded ghost of CREEEAK.)', blk <= set(kf),
           f"{len(blk & set(kf))}/{len(blk)} BLACK frames are keyframes; {len(kf)} keyframes in all")
    return {'file': rel(path), 'size_mb': round(size_mb, 3), 'bytes': int(path.stat().st_size), 'video_frames': nf,
            'video_s': vd, 'audio_s': ad, 'video_start': vs, 'audio_start': as_, 'video_mbps': round(int(v.get('bit_rate', 0)) / 1e6, 3),
            'audio_kbps': int(a.get('bit_rate', 0)) // 1000, 'audio_kbps_bed': round(bed, 1), 'atoms': atoms, 'keyframes': len(kf)}


def clip_counts():
    bad, n_clips, tot = [], 0, 0
    for s in TL['segments']:
        if s['kind'] != 'clip':
            continue
        n_clips += 1
        p = run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets',
                 '-of', 'csv=p=0', EP / s['clip']])
        got = int(p.stdout.strip().strip(','))
        tot += got
        if got != s['frames']:
            bad.append(f"{s['id']} {got}/{s['frames']}")
    edit = [s for s in TL['segments'] if s['kind'] != 'clip']
    report("every clip's frame count = its timeline segment (H1 File)", not bad,
           f"{n_clips} clips, {tot} rendered frames" + (f'; MISMATCH {bad}' if bad else ', all equal')
           + '; edit-made: ' + ', '.join(f"{s['id']} f{s['frame0']}-{s['frame1'] - 1} ({s['frames']})" for s in edit)
           + f'; total {sum(s["frames"] for s in TL["segments"])} frames')


TL_EV = {e['id']: e for e in TL['events']}


# ----------------------------------------------------------------------------- audio checks
def voice_track():
    """audio/voice-track.wav (86.67 s) padded with digital silence to the episode's 86.700 s, as src/preview.py does."""
    v, sr = sf.read(str(VOICE), dtype='float64', always_2d=True)
    assert sr == SR and len(v) <= N_SAMPLES
    return np.concatenate([v, np.zeros((N_SAMPLES - len(v), v.shape[1]))]), len(v)


def audio_checks(mp4a, label, path=OUT):
    voice, n_voice = voice_track()
    mix, sr2 = sf.read(str(MIX), dtype='float64', always_2d=True)
    assert sr2 == SR and len(mix) == N_SAMPLES
    out = {'decoded_samples': len(mp4a), 'voice_track_samples': n_voice}
    pad = mp4a[N_SAMPLES:]
    pad_db = 20 * np.log10(np.abs(pad).max() + 1e-12) if len(pad) else None
    p0 = run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-read_intervals', '%+#1', '-show_entries', 'packet=pts_time',
              '-of', 'csv=p=0', path]).stdout.split()[0].strip(',')
    report(f'{label}: decoded audio = {N_SAMPLES:,} samples + at most one AAC frame of silent padding', N_SAMPLES <= len(mp4a) < N_SAMPLES + 1024
           and (pad_db is None or pad_db <= -120),
           f'{len(mp4a):,} samples decoded = {N_SAMPLES:,} + {len(mp4a) - N_SAMPLES} padding past the edit list\'s end '
           f'(peak {pad_db if pad_db is None else round(pad_db, 1)} dBFS); first packet at {float(p0) * 1000:+.3f} ms (the 1024-sample '
           f'priming the edit list skips); the stream plays {DUR:.3f} s')
    mp4a = mp4a[:N_SAMPLES]
    a, v, m = mp4a.mean(1), voice.mean(1), mix.mean(1)
    n = min(len(a), len(m))
    # 1. against the voice track: the loudest 0.6 s voice window in each sixth of the episode, +-60 ms searched
    L, M, hop = int(0.6 * SR), int(0.06 * SR), SR // 50
    win = []
    e = (v[:n // hop * hop].reshape(-1, hop) ** 2).sum(1)              # voice energy per 20 ms block
    ew = np.convolve(e, np.ones(L // hop), 'valid')                     # ... per 0.6 s window starting at each block
    for k in range(6):
        lo, hi = max(M, k * N_SAMPLES // 6), min(N_SAMPLES - L - M, (k + 1) * N_SAMPLES // 6 - L)
        i0, i1 = -(-lo // hop), hi // hop
        s0 = (i0 + int(np.argmax(ew[i0:i1]))) * hop
        lag, r0 = xcorr_lag(v, a, s0, L, M)
        win.append({'t': round(s0 / SR, 3), 'lag_samples': lag, 'lag_ms': round(lag / SR * 1000, 3), 'corr_at_lag0': round(r0, 4)})
    out['voice_track_windows'] = win
    report(f'{label}: A/V sync, decoded AAC vs audio/voice-track.wav at {len(win)} points over the cut: lag 0', all(w['lag_samples'] == 0 for w in win),
           '; '.join(f"{w['t']:.2f} s: {w['lag_samples']:+d} smp (r {w['corr_at_lag0']:.3f})" for w in win))
    # 2. the whole file against the mix: best lag over +-100 samples, and the coding residual
    lags = np.arange(-100, 101)
    nn = 1 << int(np.ceil(np.log2(2 * n)))
    c = np.fft.irfft(np.fft.rfft(a[:n], nn) * np.conj(np.fft.rfft(m[:n], nn)), nn)
    cc = np.array([c[k % nn] for k in lags])
    best = int(lags[np.argmax(cc)])
    res = a[:n] - m[:n]
    snr = 10 * np.log10(np.sum(m[:n] ** 2) / (np.sum(res ** 2) + 1e-30))
    out['mix_whole_file'] = {'best_lag_samples': best, 'snr_db': round(float(snr), 1)}
    report(f'{label}: whole file vs final/mix.wav: best lag 0 (+-100 samples searched)', best == 0,
           f'best lag {best:+d} samples; mix / (MP4 - mix) = {snr:.1f} dB (AAC coding residual)')
    # 3. head and tail: the latch click at full level on frame 0, and the file ends on digital silence (the loop seam)
    head = 20 * np.log10(np.abs(mp4a[:int(0.01 * SR)]).max() + 1e-12)
    mhead = 20 * np.log10(np.abs(mix[:int(0.01 * SR)]).max() + 1e-12)
    tail = 20 * np.log10(np.abs(mp4a[-int(0.002 * SR):]).max() + 1e-12)
    mtail = 20 * np.log10(np.abs(mix[-int(0.002 * SR):]).max() + 1e-12)
    out.update(first_10ms_peak_dbfs=round(float(head), 1), mix_first_10ms_peak_dbfs=round(float(mhead), 1),
               last_2ms_peak_dbfs=round(float(tail), 1), mix_last_2ms_peak_dbfs=round(float(mtail), 1))
    report(f'{label}: the latch click is in the first 10 ms; the last 2 ms are silent (loop seam)', head > -20 and tail <= -50,
           f'first 10 ms peak {head:.1f} dBFS (mix.wav {mhead:.1f}); last 2 ms peak {tail:.1f} dBFS (mix.wav: {mtail:.1f})')
    return out, v, m, a


def loudness_checks(path, label):
    lm = ebur128_file(path)
    ok_i = abs(lm['I_LUFS'] - LUFS) <= LUFS_TOL
    report(f'{label}: loudness {LUFS:.0f} LUFS +-{LUFS_TOL}', ok_i,
           f"{lm['I_LUFS']:.1f} LUFS integrated (loudnorm {lm['loudnorm']['input_i']:.2f}), LRA {lm['LRA_LU']:.1f} LU")
    report(f'{label}: true peak <= -1.0 dBTP (H1)', lm['TP_dBTP'] <= -1.0,
           f"{lm['TP_dBTP']:.1f} dBTP (ebur128 peak=true), loudnorm input_tp {lm['loudnorm']['input_tp']:.2f}")
    report(f'{label}: true peak <= {TP_MAX} dBTP (the brief; ebur128 and loudnorm)',
           lm['loudnorm']['input_tp'] <= TP_MAX and lm['TP_dBTP'] <= TP_MAX,
           f"{lm['TP_dBTP']:.1f} dBTP / loudnorm {lm['loudnorm']['input_tp']:.2f} (mix.wav is mastered to -1.8 dBTP at the CLACK, "
           f"-2.0 elsewhere: src/sound.py)")
    return lm


def event_checks(a, v, m):
    """Every timeline sync event on the decoded AAC (a, mono): its sound within +-1 frame of its picture frame. Each
    event is measured in its own layer of the exported audio: the MP4 minus master gain x the other two stems."""
    cfg = SND_CFG
    sc = json.loads((EP / 'edit' / 'sound_cues.json').read_text())
    cues = sc['cues']
    g = 10 ** (sc['master']['gain_db'] / 20)
    st = {k: sf.read(str(EP / 'final' / 'stems' / f'{k}.wav'), dtype='float64', always_2d=True)[0].mean(1)[:N_SAMPLES] for k in ('voice', 'fx', 'music')}
    fx_layer = a - g * (st['voice'] + st['music'])      # the effects as they are in the MP4
    vo_layer = a - g * (st['fx'] + st['music'])         # the voices as they are in the MP4
    leak = {k: round(float(20 * np.log10(np.sqrt(np.mean((lay - g * st[k]) ** 2)) / np.sqrt(np.mean((g * st[k]) ** 2)))), 1)
            for k, lay in (('fx', fx_layer), ('voice', vo_layer))}
    wt = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
    by_ev = {}
    for c in cues:
        if c.get('event'):
            by_ev.setdefault(c['event'], []).append(c['id'])
    moved = {k: {**sc.get('moved_events', {}).get(k, {}), **cfg.get('moved_events', {}).get(k, {})}   # the cue name is in the config
             for k in set(sc.get('moved_events', {})) | set(cfg.get('moved_events', {}))}
    none, voice, offs = set(cfg['none_events']), set(cfg['voice_events']), cfg['offset_events']
    vonset = set(cfg.get('voice_onset_events', []))
    rows = []
    L, M = int(0.6 * SR), int(0.06 * SR)
    for e in TL['events']:
        eid, t, f = e['id'], e['t'], e['frame']
        row = {'event': eid, 'beat': e['beat'], 'segment': e['segment'], 'frame': f, 't': t, 'edit_only': e['edit_only'],
               'cues': by_ev.get(eid, [])}
        s0 = max(M, int((t - 0.2) * SR))   # the MP4 against the mix, 0.6 s from 0.2 s before the event
        rms = float(np.sqrt(np.mean(m[s0:s0 + L] ** 2)))
        row['mix_rms_dbfs'] = round(20 * np.log10(rms + 1e-12), 1)
        row['mix_lag_samples'] = phat_lag(m, a, s0, L, M) if rms > 10 ** (-70 / 20) else None
        det, how = None, None
        if eid in moved:
            mv = moved[eid]
            cue = next(c for c in cues if c['id'] == mv['cue'])
            fpic = mv['placed_frame']   # the picture's MEASURED moment (the contact frame in the clip)
            det, strength = onset_near(fx_layer, SR, cue['t'])
            row.update(kind='moved', layer='fx', cues=[cue['id']], measured_picture_frame=fpic, timeline_frame=f,
                       cue_t=cue['t'], rise_db=None if det is None else round(strength, 1), measured=mv.get('measured'))
            how = (f"onset detector on the effects layer, against the contact frame measured from the clip (f{fpic}); "
                   f"the timeline's event frame f{f} is {f - fpic:+d} frames from it")
            f, t = fpic, fpic / FPS
        elif eid in none:
            row.update(kind='none', ok=not row['cues'], detail='(none) by spec: no cue' + ('' if not row['cues'] else ' -- BUT A CUE IS PLACED'))
        elif eid in offs:
            det, strength = offset_near(fx_layer, SR, t, tuple(offs[eid]))
            row.update(kind='stop', layer='fx', drop_db=round(strength, 1))
            how = 'scripted stop (>= 10 dB drop) in the effects layer'
        elif eid in voice:
            w = min((x for ln in wt for x in ln['words']), key=lambda x: abs(x['start'] - t))
            lag = phat_lag(v, vo_layer, max(M, int((w['start'] - 0.1) * SR)), int(0.5 * SR), M)
            dv, sv = onset_near(vo_layer, SR, t)
            row.update(kind='voice', layer='voice', word=w['w'], word_start=w['start'], voice_lag_samples=lag,
                       detector_on_voice_layer=None if dv is None else round(dv, 4),
                       detector_err_ms=None if dv is None else round((dv - t) * 1000, 1))
            if eid in vonset:
                det, how = dv, 'onset detector on the voice layer (a line after silence)'
            else:
                det, how = w['start'] + lag / SR, 'word start + the MP4 voice lag (house method)'
        else:
            det, strength = onset_near(fx_layer, SR, t)
            row.update(kind='cue', layer='fx', rise_db=None if det is None else round(strength, 1))
            how = 'onset detector (>= 9 dB band rise) on the effects layer'
            dfull, _ = onset_near(a, SR, t)
            row['detector_on_full_mix_ms'] = None if dfull is None else round((dfull - t) * 1000, 1)
        if row['kind'] != 'none':
            row['how'] = how
            row['detected'] = None if det is None else round(det, 4)
            if det is None:
                row.update(ok=False, detail='nothing detected')
            else:
                fd = int(np.floor(det * FPS + 1e-6))
                row.update(detected_frame=fd, frame_err=fd - f, err_vs_t_ms=round((det - t) * 1000, 1),
                           err_vs_frame_start_ms=round((det - f / FPS) * 1000, 1))
                row['ok'] = abs(fd - f) <= TOL_F and abs(det - t) <= TOL_F / FPS + 1e-9 and row.get('voice_lag_samples', 0) == 0
            if row['kind'] == 'cue' and not row['cues']:
                row.update(ok=False, detail='no cue placed for a sound event')
        if row['mix_lag_samples'] not in (None, 0):
            row['ok'] = False
        rows.append(row)
    snd = [r for r in rows if r['kind'] != 'none']
    worst = max(snd, key=lambda r: abs(r.get('err_vs_t_ms') if r.get('err_vs_t_ms') is not None else 1e9))
    report(f'events: every sound event within +-{TOL_F} frame of its picture frame, on the decoded AAC', all(r['ok'] for r in snd),
           f"{len(snd)} sound events ({sum(r['kind'] == 'cue' for r in snd)} cues, {sum(r['kind'] == 'voice' for r in snd)} voice words, "
           f"{sum(r['kind'] == 'stop' for r in snd)} scripted stops, {sum(r['kind'] == 'moved' for r in snd)} moved to its measured "
           f"contact frame), each in its layer of the MP4 audio (layer vs its stem x gain: fx {leak['fx']} dB, voice {leak['voice']} dB); "
           f"detected frame - picture frame {sorted(set(r.get('frame_err') for r in snd if r.get('frame_err') is not None))}; "
           f"worst {worst['event']} {worst.get('err_vs_t_ms')} ms vs its time; failures: {[r['event'] for r in snd if not r['ok']] or 'none'}")
    for r in rows:
        if r['kind'] == 'moved':
            report(f"events: '{r['event']}' sits on its measured contact frame f{r['measured_picture_frame']} (moved event)", r['ok'],
                   f"onset {r['detected']} s = f{r.get('detected_frame')} ({r.get('err_vs_t_ms')} ms vs f{r['measured_picture_frame']}); "
                   f"the timeline's event frame is f{r['timeline_frame']} ({r['timeline_frame'] - r['measured_picture_frame']:+d} frames; "
                   f"edit/sound_cues.json moved_events: {r['measured']})")
    vv = [r for r in snd if r['kind'] == 'voice']
    report('events: the voice in the MP4 sits on the voice track at every voice event (GCC-PHAT, 0.5 s, +-60 ms)',
           all(r['voice_lag_samples'] == 0 for r in vv),
           f"{len(vv)} words, lags {sorted(set(r['voice_lag_samples'] for r in vv))} samples; the onset detector on the voice layer "
           f"reads {sorted(r['detector_err_ms'] for r in vv if r['detector_err_ms'] is not None)} ms vs the word starts "
           f"(mid-sentence words run on from the syllable before)")
    nn = [r for r in rows if r['kind'] == 'none']
    report("events: '(none)' events have no cue", all(r['ok'] for r in nn), f"{len(nn)} events, {sum(not r['ok'] for r in nn)} with a cue")
    lg = [r['mix_lag_samples'] for r in rows if r['mix_lag_samples'] is not None]
    report('events: the MP4 audio sits on the mix at every event (GCC-PHAT, 0.6 s windows, +-60 ms)', all(x == 0 for x in lg),
           f"{len(lg)} events measured, lags {sorted(set(lg))} samples; {len(rows) - len(lg)} in digital silence (not measurable)")
    return rows, leak


# ----------------------------------------------------------------------------- picture vs the step-4 preview
RW, RH = 540, 960                    # both files are read at this size
LW, LH, BLK = 90, 160, 12            # 90x160 cells = 12x12 px of the 1080x1920 frame (6x6 at 540x960)
GRADE = re.search(r'LIFT ([\d.]+), KNEE ([\d.]+)', PICFX['grade'])
LIFT, KNEE = float(GRADE.group(1)), float(GRADE.group(2))
LIFT_UNTIL = TL_EV['dawn']['frame']  # src/edit.py: Grade(tracks, FE['dawn']): the lift is on f < the dawn frame
SHAKES = PICFX['shakes']
FPUNCH = PICFX['freeze_punch']
CRUSH = {int(f): k for f, k in PICFX.get('crush', {}).get('factor', {}).items()}  # C4: frame -> the edit's crush factor
SEG_OF = {}
for _s in TL['segments']:
    for _f in range(_s['frame0'], _s['frame1']):
        SEG_OF[_f] = _s


def ease_out(p):  # tools/animatic/make_animatic.py ease_out (src/edit.py's freeze punch)
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


def view(fi):
    """src/edit.py Edit.view(): the source window (x0, y0, w, h) frame fi shows (the freeze punch-in, the frame shakes),
    from overlays.json's picture block. None = the full frame."""
    seg = SEG_OF[fi]
    zoom, fix = 1.0, (W / 2, H / 2)
    if seg['id'] == 'FREEZE':
        zoom = 1.0 + (FPUNCH['zoom'] - 1) * ease_out((fi - FREEZE[0] + 1) / FPUNCH['frames'])
        fix = FPUNCH['fix']
    cw, ch = W / zoom, H / zoom
    x0, y0 = fix[0] - fix[0] / zoom, fix[1] - fix[1] / zoom
    sx = sy = 0.0
    bump = 1.0
    if seg['kind'] == 'clip':
        for s in SHAKES:
            n, px, b = s['frames'], s['px'], s['bump']
            k = fi - s['frame']
            if 0 <= k < n:
                amp = px * (1 - k / n)
                sx, sy = amp * math.sin(fi * 2.1 + 1.3), amp * math.cos(fi * 1.7)
                bump = 1 + b * (1 - k / n) ** 2
    if bump != 1.0 or sx or sy:
        cx, cy = x0 + cw / 2, y0 + ch / 2
        cw, ch = cw / bump, ch / bump
        x0 = min(max(0.0, cx - cw / 2 - sx * cw / W), W - cw)
        y0 = min(max(0.0, cy - ch / 2 - sy * ch / H), H - ch)
    if abs(cw - W) < 0.01 and abs(x0) < 0.01 and abs(y0) < 0.01:
        return None
    return x0, y0, cw, ch


def frames_rgb(path, scale=None):
    """Yield every frame as a (RH, RW, 3) uint8 array (the file's own YUV matrix -> RGB; area-scaled if asked)."""
    vf = [f'scale={RW}:{RH}:flags=area+accurate_rnd+full_chroma_int'] if scale else ['scale=flags=accurate_rnd+full_chroma_int']
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(path), '-vf', ','.join(vf), '-f', 'rawvideo',
                          '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 22)
    n = RW * RH * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(RH, RW, 3)
    p.wait()


LUT = (1 + LIFT * np.clip(1 - np.arange(256, dtype=np.float32) / KNEE, 0, 1) ** 2).astype(np.float32)


def luma(a):
    a = np.asarray(a, np.float32)
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def lifted(a):
    """src/edit.py Grade.apply's shadow lift (RGB *= gain(Y8), clipped to 8 bits as the edit's uint8 frame is)."""
    a = np.asarray(a, np.float32)
    g = np.interp(luma(a), np.arange(256), LUT)[..., None]
    return np.clip(a * g, 0, 255)


def small(y):
    return y.reshape(LH, RH // LH, LW, RW // LW).mean((1, 3))


def windowed(a, win):
    """The frame as the edit shows it through the window (shake / punch), at 540x960 (window halved), bicubic."""
    x0, y0, cw, ch = (v / 2 for v in win)
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return np.asarray(im.transform((RW, RH), Image.EXTENT, (x0, y0, x0 + cw, y0 + ch), resample=Image.BICUBIC), np.float32)


def read_both():
    """gx: the export's 90x160 luma per frame; gp: the preview's (plain); gl: the preview lifted (the edit's B01-B06
    lift applied to every frame, for comparisons with a lifted export frame); raw: full 540x960 preview frames kept for
    the frames the edit moves (shakes, freeze punch) and their +-2 neighbours."""
    want_raw = set()
    for s in SHAKES:
        want_raw.update(range(s['frame'] - 2, s['frame'] + s['frames'] + 2))
    want_raw.update(range(FREEZE[0] - 2, FREEZE[0] + FPUNCH['frames'] + 2))
    gx = np.array([small(luma(f)) for f in frames_rgb(OUT, scale=True)], np.float32)
    gp, gl, raw = [], [], {}
    for i, f in enumerate(frames_rgb(REF_PREVIEW)):
        gp.append(small(luma(f)))
        gl.append(small(luma(lifted(f))) if i < LIFT_UNTIL + 2 else gp[-1])
        if i in want_raw:
            raw[i] = f.copy()
    return gx, np.array(gp, np.float32), np.array(gl, np.float32), raw


def overlay_masks():
    """Per frame, the cells under any caption/overlay/end-card box (padded for pops, shadows and jitter)."""
    mask = np.zeros((N, LH, LW), bool)
    for b in OV['boxes']:
        x0, y0, x1, y1 = b['box']
        px, py = 24 + 0.08 * (x1 - x0), 24 + 0.08 * (y1 - y0)
        cx0, cy0 = max(0, int((x0 - px) // BLK)), max(0, int((y0 - py) // BLK))
        cx1, cy1 = min(LW, int(np.ceil((x1 + px) / BLK))), min(LH, int(np.ceil((y1 + py) / BLK)))
        f0, f1 = b['frames'][0], b['frames'][-1]
        mask[f0:f1 + 1, cy0:cy1, cx0:cx1] = True
    return mask


def picture_checks():
    print('reading the export and the step-4 preview at 540x960 -> 90x160 luma ...', flush=True)
    gx, gp, gl, raw = read_both()
    report('picture: frame counts read back (export / step-4 preview)', len(gx) == N and len(gp) == N, f'{len(gx)} / {len(gp)} frames')
    if len(gx) != N or len(gp) != N:
        return {}
    keep = ~overlay_masks()
    shake = set()
    for s in SHAKES:
        shake.update(range(s['frame'], s['frame'] + s['frames']))
    fz0, fz1 = FREEZE
    bk0, bk1 = BLACK

    def model(fi, fj):
        """Preview frame fj with frame fi's luma maths: the lift (fi < the dawn frame), the crush factor of fi."""
        y = gl[fj] if fi < LIFT_UNTIL else gp[fj]
        return y * CRUSH.get(fi, 1.0)

    def d(fi, fj):  # mean |difference| outside the boxes (0-255 luma)
        k = keep[fi]
        return float(np.abs(gx[fi][k] - model(fi, fj)[k]).mean()) if k.any() else float('nan')

    def dc(fi, fj):  # the same with each frame's own mean removed: a level offset cannot pass for motion
        k = keep[fi]
        x, y = gx[fi][k], model(fi, fj)[k]
        return float(np.abs((x - x.mean()) - (y - y.mean())).mean()) if k.any() else float('nan')

    shifts = (-2, -1, 0, 1, 2)
    seg_rows, frame_rows = [], []
    worst = (0.0, None)
    for s in TL['segments']:
        if s['kind'] != 'clip':
            continue
        a0, a1 = s['frame0'], s['frame1']
        tot = {sh: [] for sh in shifts}
        for fi in range(a0 + 2, a1 - 2):
            if fi in shake:
                continue
            ds = {sh: dc(fi, fi + sh) for sh in shifts}
            for sh in shifts:
                tot[sh].append(ds[sh])
            moving = min(ds[sh] for sh in shifts if sh) - ds[0]
            raw_d = d(fi, fi)
            frame_rows.append({'frame': fi, 'seg': s['id'], 'd0': round(raw_d, 3), 'd0_centred': round(ds[0], 3),
                               'best': min(shifts, key=lambda x: ds[x]), 'margin': round(moving, 3)})
            if raw_d > worst[0]:
                worst = (raw_d, fi)
        mean = {sh: float(np.mean(v)) for sh, v in tot.items()}
        spread = max(mean.values()) - min(mean.values())
        best = min(shifts, key=lambda x: mean[x])
        seg_rows.append({'segment': s['id'], 'frames_tested': len(tot[0]), 'mean_diff_by_shift': {str(k): round(x, 3) for k, x in mean.items()},
                         'best_shift': best, 'spread': round(spread, 3), 'verdict': 'shift 0' if best == 0 else ('static' if spread < 0.05 else 'DRIFT')})
    report('picture: every segment matches the step-4 preview at shift 0 (no drift, no dropped/doubled frame)',
           all(r['verdict'] != 'DRIFT' for r in seg_rows),
           f"{len(seg_rows)} clip segments: {sum(r['verdict'] == 'shift 0' for r in seg_rows)} best at shift 0, static (shifts within "
           f"0.05 of 255, ends pinned by the cut test): {[(r['segment'], r['spread']) for r in seg_rows if r['verdict'] == 'static'] or 'none'}, "
           f"drift: {[r['segment'] for r in seg_rows if r['verdict'] == 'DRIFT'] or 'none'}; shift 0 vs next best: "
           + ', '.join(f"{r['segment']} {r['mean_diff_by_shift']['0']:.2f}/{min(v for k, v in r['mean_diff_by_shift'].items() if k != '0'):.2f}"
                       for r in seg_rows))
    moving = [r for r in frame_rows if r['margin'] > 0.5]
    off = [r for r in moving if r['best'] != 0]
    report('picture: every frame that moves is closest to its own preview frame', not off,
           f"{len(frame_rows)} frames tested ({len(moving)} where a neighbouring preview frame differs by > 0.5 more than its own); "
           f"off by a frame: {[(r['frame'], r['best']) for r in off] or 'none'}")
    d0s = np.array([r['d0'] for r in frame_rows])
    lift_rows = [r for r in frame_rows if r['frame'] < LIFT_UNTIL]
    unl = [round(float(np.abs(gx[r['frame']][keep[r['frame']]] - gp[r['frame']][keep[r['frame']]]).mean()), 3) for r in lift_rows]
    report('picture: each frame under the overlays = its preview frame (mean |diff| <= 2.5 of 255, 90x160 luma)', worst[0] <= 2.5,
           f'{len(d0s)} frames: median {np.median(d0s):.2f}, 99th pct {np.percentile(d0s, 99):.2f}, max {worst[0]:.2f} (f{worst[1]}, '
           f'{SEG_OF[worst[1]]["id"]}); f0-f{LIFT_UNTIL - 1} compared with the preview through the edit\'s shadow lift (LIFT {LIFT}, '
           f'KNEE {KNEE}): median {np.median([r["d0"] for r in lift_rows]):.2f}, max {max(r["d0"] for r in lift_rows):.2f} '
           f'(without it: median {np.median(unl):.2f}, max {max(unl):.2f}); the cold-shadow grade keeps luma; encodes account for the rest')
    # each side of every cut is its own side (not the frame across the cut)
    cut_rows = []
    for c in TL['cuts']:
        f = c['frame']
        if c['to'] == 'FREEZE':
            continue
        a_ok, b_ok = d(f, f) < d(f, f - 1), d(f - 1, f - 1) < d(f - 1, f)
        cut_rows.append({'frame': f, 'from': c['from'], 'to': c['to'], 'after_own': round(d(f, f), 2), 'after_vs_before': round(d(f, f - 1), 2),
                         'before_own': round(d(f - 1, f - 1), 2), 'before_vs_after': round(d(f - 1, f), 2), 'ok': a_ok and b_ok})
    report('picture: both sides of every cut land on their own frames', all(r['ok'] for r in cut_rows),
           f"{len(cut_rows)} cuts (the freeze cut is a held frame: tested below); worst ratio own/across "
           f"{max(max(r['after_own'] / max(r['after_vs_before'], 1e-6), r['before_own'] / max(r['before_vs_after'], 1e-6)) for r in cut_rows):.3f}"
           + (f"; BAD {[r for r in cut_rows if not r['ok']]}" if not all(r['ok'] for r in cut_rows) else ''))
    # shakes: the preview frame through the edit's own shake window (src/edit.py view()) = the export (<= 2.5 of 255);
    # and, as for every other frame, a frame that MOVES (a neighbouring preview frame through the same window differs by
    # > 0.5 more than its own) must be closest to its own preview frame. A frame of a locked-off, near-still shot (S19a:
    # Brody only breathes, the monster frozen) cannot be told from its neighbours: listed as still, its segment pinned by
    # the segment test and the cut test
    sh_rows = []
    for s in SHAKES:
        for fi in range(s['frame'], s['frame'] + s['frames']):
            win = view(fi)
            k = keep[fi]
            ds = {}
            for sh in shifts:
                fj = fi + sh
                pj = raw[fj] if win is None else windowed(raw[fj], win)
                y = small(luma(lifted(pj) if fi < LIFT_UNTIL else pj)) * CRUSH.get(fi, 1.0)
                ds[sh] = float(np.abs(gx[fi][k] - y[k]).mean())
            unal = float(np.abs(gx[fi][k] - gp[fi][k]).mean())
            margin = min(ds[x] for x in shifts if x) - ds[0]
            sh_rows.append({'shake': s['id'], 'frame': fi, 'window': None if win is None else [round(v, 1) for v in win],
                            'd0': round(ds[0], 3), 'd0_unaligned': round(unal, 3), 'best': min(ds, key=ds.get),
                            'margin': round(margin, 3), 'moving': margin > 0.5,
                            'by_shift': {str(x): round(y, 3) for x, y in ds.items()}})
    bad_sh = [r for r in sh_rows if r['d0'] > 2.5 or (r['moving'] and r['best'] != 0)]
    report('picture: shake frames = the preview frame through the edit\'s shake window (C4); moving ones closest at shift 0', not bad_sh,
           '; '.join(f"{s['id']} f{s['frame']}-{s['frame'] + s['frames'] - 1} ({SEG_OF[s['frame']]['id']}): through the window mean |diff| "
                     f"{np.mean([r['d0'] for r in sh_rows if r['shake'] == s['id']]):.2f}, max "
                     f"{max(r['d0'] for r in sh_rows if r['shake'] == s['id']):.2f} (unaligned: max "
                     f"{max(r['d0_unaligned'] for r in sh_rows if r['shake'] == s['id']):.2f}), moving "
                     f"{sum(r['moving'] for r in sh_rows if r['shake'] == s['id'])}/{s['frames']}, all of them at shift 0: "
                     f"{all(r['best'] == 0 for r in sh_rows if r['shake'] == s['id'] and r['moving'])}" for s in SHAKES)
           + f"; still frames (own frame within 0.5 of a neighbour): {[r['frame'] for r in sh_rows if not r['moving']] or 'none'}"
           + (f'; BAD {bad_sh}' if bad_sh else ''))
    # crush (C4, B16's silence): each crushed frame = its preview frame x the edit's factor. The crush is a GAIN, so it is
    # measured as one: per frame, the least-squares slope of the export's cells against the preview's (export = a x
    # preview + b, outside the boxes), over the same shot's slope on the 10 uncrushed frames just before the crush. The
    # intercept b is the dark floor the encodes add (~0.6 of 255 in this dark shot, the same before and during the crush:
    # it is not scaled), which is why a ratio of means would read the factor ~0.04 high in the darkest frames.
    def fit(fi):
        k = keep[fi]
        x, y = gx[fi][k], gp[fi][k]
        a, b = np.linalg.lstsq(np.vstack([y, np.ones_like(y)]).T, x, rcond=None)[0]
        return float(a), float(b)
    cr_rows = []
    if CRUSH:
        c0, c1 = min(CRUSH), max(CRUSH)
        base_fits = [fit(f) for f in range(c0 - 10, c0)]
        base = float(np.median([a for a, _ in base_fits]))
        for fi, kf in sorted(CRUSH.items()):
            k = keep[fi]
            x, y = gx[fi][k], gp[fi][k]
            a, b = fit(fi)
            cr_rows.append({'frame': fi, 'factor': kf, 'slope': round(a, 4), 'intercept': round(b, 3), 'factor_measured': round(a / base, 4),
                            'd_scaled': round(float(np.abs(x - kf * y).mean()), 3), 'd_unscaled': round(float(np.abs(x - y).mean()), 3)})
        bad_cr = [r for r in cr_rows if abs(r['factor_measured'] - r['factor']) > 0.02 or r['d_scaled'] > 2.5]
        after = SEG_OF[c1 + 1]['id']
        report(f"picture: crush frames f{c0}-f{c1} (C4, B16's dead silence) = the preview x the crush factor; released on the "
               f"scare-peak cut (f{c1 + 1}, {after})", not bad_cr,
               f"{len(cr_rows)} frames; measured gain {min(r['factor_measured'] for r in cr_rows):.3f}-"
               f"{max(r['factor_measured'] for r in cr_rows):.3f} against the edit's {min(CRUSH.values()):.3f}-{max(CRUSH.values()):.3f}, "
               f"worst |measured - factor| {max(abs(r['factor_measured'] - r['factor']) for r in cr_rows):.3f} (per-frame slope of export "
               f"vs preview cells over the shot's own slope {base:.3f} on f{c0 - 10}-f{c0 - 1}; intercepts {min(r['intercept'] for r in cr_rows):.2f}-"
               f"{max(r['intercept'] for r in cr_rows):.2f}, before the crush {min(b for _, b in base_fits):.2f}-{max(b for _, b in base_fits):.2f}); "
               f"|export - factor x preview| max {max(r['d_scaled'] for r in cr_rows):.2f} (unscaled {max(r['d_unscaled'] for r in cr_rows):.2f})"
               + (f'; BAD {bad_cr}' if bad_cr else ''))
    # BLACK: true black outside the caption boxes, every frame
    blk = max(float(gx[fi][keep[fi]].max()) for fi in range(bk0, bk1 + 1))
    pblk = float(gp[bk0:bk1 + 1].max())
    report(f'picture: BLACK f{bk0}-{bk1} is black in both (outside CREEEAK.)', blk <= 0.5 and pblk <= 0.5,
           f'export max {blk:.2f}, preview max {pblk:.2f} (0-255 luma, 90x160 cells)')
    # FREEZE: the held frame through the punch window, under the tint/flash/vignette: correlation above the card (y < 695)
    rows_card = 695 // BLK
    rs = []
    for fi in range(fz0, fz1 + 1):
        win = view(fi)
        if fi in raw:
            y = small(luma(raw[fi] if win is None else windowed(raw[fi], win)))
        else:
            if 'held' not in locals():
                held = small(luma(windowed(raw[fz0 + FPUNCH['frames'] + 1], view(fz0 + FPUNCH['frames'] + 1))))
            y = held
        k = keep[fi].copy()
        k[rows_card:] = False
        rs.append(float(np.corrcoef(gx[fi][k], y[k])[0, 1]))
    still = float(np.abs(gp[fz0:fz1 + 1] - gp[fz0]).max())
    src = TL['segments'][-1]['source']
    report(f'picture: FREEZE f{fz0}-{fz1} holds the preview frame (S19c local f{src["local_frame"]}) through the 1.13x punch, above '
           f'the card, under tint/flash/vignette', min(rs) >= 0.9,
           f'correlation with the preview frame: min {min(rs):.3f} (f{fz0 + int(np.argmin(rs))}, the red flash), median {np.median(rs):.3f}; '
           f'the preview itself is still over the freeze: max change {still:.2f}')
    return {'segments': seg_rows, 'cuts': cut_rows, 'shakes': sh_rows, 'crush': cr_rows, 'black_max': blk, 'freeze_corr_min': min(rs),
            'freeze_corr_median': float(np.median(rs)),
            'frame_diff': {'n': len(d0s), 'median': float(np.median(d0s)), 'p99': float(np.percentile(d0s, 99)), 'max': worst[0],
                           'max_frame': worst[1]}, 'off_by_one_frames': off}


# ----------------------------------------------------------------------------- voice lines near cuts (the creator's rule, D3)
def near_cuts():
    man = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
    wt = {(ln['beat'], ln['sentence']): ln for ln in json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']}
    cuts = [(c['frame'] / FPS, c['frame'], f"f{c['frame']} {c['from']}->{c['to']}", c['sits']) for c in TL['cuts']]
    cuts.append((N / FPS, N, f'f{N} the loop back to frame 0', 'the end of the file'))
    rows, crossing, heads = [], [], []
    for ln in man:
        w = wt[(ln['beat'], ln['sentence'])]
        words = sorted(w['words'], key=lambda x: x['start'])
        wstart, wend = words[0]['start'], max(x['end'] for x in words)
        nxt = min((c for c in cuts if c[0] >= wend - 1e-6), key=lambda c: c[0])
        inside = [c for c in cuts if wstart < c[0] < wend - 1e-6]   # the speech itself spans a cut: the line ends after it
        for c in inside:
            on = next((x for x in words if abs(x['start'] - c[0]) < 1 / FPS and x['start'] >= c[0] - 1e-6), None)
            crossing.append({'beat': ln['beat'], 'sentence': ln['sentence'], 'speaker': ln['speaker'], 'text': ln['text'],
                             'last_word_end': round(wend, 3), 'cut_t': round(c[0], 4), 'cut': c[2], 'sits': c[3],
                             'cut_on_word': None if on is None else on['w'], 'gap_ms': round((c[0] - wend) * 1000, 1),
                             'runs_on_ms': round((wend - c[0]) * 1000, 1)})
        for c in cuts:  # the clip's silent lead-in starts before a cut and the first word after it
            if ln['t0'] < c[0] <= wstart:
                heads.append(f"{ln['beat']} s{ln['sentence']} '{ln['text']}': clip from {ln['t0']:.3f}, cut {c[0]:.4f} ({c[2]}), "
                             f"first word {wstart:.3f} ({(wstart - c[0]) * 1000:.0f} ms after the cut)")
        rows.append({'beat': ln['beat'], 'sentence': ln['sentence'], 'speaker': ln['speaker'], 'text': ln['text'], 't0': ln['t0'],
                     'first_word_start': round(wstart, 3), 'last_word_end': round(wend, 3), 'clip_end': round(ln['t1'], 4),
                     'next_cut_t': round(nxt[0], 4), 'next_cut': nxt[2], 'next_cut_sits': nxt[3],
                     'gap_ms': round((nxt[0] - wend) * 1000, 1), 'clip_gap_ms': round((nxt[0] - ln['t1']) * 1000, 1)})
    near = [r for r in rows if r['gap_ms'] < 100 or r['clip_gap_ms'] < 100]
    listed = ([dict(r, why='ends < 0.1 s before the next cut') for r in near]
              + [dict(r, why='ends at or after a cut (the cut sits inside the line)') for r in crossing])
    report("voice lines ending < 0.1 s before the next cut (the creator's rule, D3: listed, not a failure)", True,
           '; '.join(f"{r['beat']} s{r['sentence']} '{r['text']}' last word ends {r['last_word_end']:.3f} (clip {r['clip_end']:.3f}), "
                     f"cut {r['next_cut_t']:.4f} {r['next_cut']}: {r['gap_ms']:.0f} ms (clip end {r['clip_gap_ms']:.0f} ms)" for r in near) or 'none',
           info=True)
    report('voice lines that end at or after a cut (a cut inside the line; listed, not a failure)', True,
           '; '.join(f"{r['beat']} s{r['sentence']} {r['speaker']} '{r['text']}': cut {r['cut']} at {r['cut_t']:.4f} ({r['sits']}), "
                     f"the line ends {r['last_word_end']:.3f}, {r['runs_on_ms']:.0f} ms after it" for r in crossing) or 'none', info=True)
    close = sorted(rows, key=lambda r: r['gap_ms'])[:6]
    report('the closest line ends before a cut (for the record)', True,
           '; '.join(f"{r['beat']} s{r['sentence']} '{r['text']}' {r['last_word_end']:.3f} -> {r['next_cut']} {r['next_cut_t']:.4f}: "
                     f"{r['gap_ms']:.0f} ms" for r in close), info=True)
    return rows, listed, {'crossing': crossing, 'clip_head_before_cut': heads}


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--reuse-video', action='store_true', help='keep an encoded render/export/video-*.mp4 newer than the picture')
    ap.add_argument('--checks-only', action='store_true', help='keep both exported MP4s; run the checks (and the sheets) again')
    ap.add_argument('--no-sheets', action='store_true')
    a = ap.parse_args()
    for p in (PIC, MIX, VOICE, REF_PREVIEW):
        if not p.exists():
            raise SystemExit(f'missing {p}: run ' + {PIC: 'src/edit.py', MIX: 'src/sound.py', VOICE: 'src/voices.py',
                                                    REF_PREVIEW: 'src/preview.py'}[p] + ' first')
    pv = probe_video_only(PIC)
    mi = sf.info(str(MIX))
    assert (pv['nb_read_packets'], mi.samplerate, mi.channels, mi.frames) == (str(N), SR, 2, N_SAMPLES), (pv['nb_read_packets'], mi)
    print(f'picture master {rel(PIC)}: {N} frames; mix {rel(MIX)}: {mi.frames:,} samples, {mi.subtype}')
    tried = []
    if not a.checks_only:
        known = None  # (crf, rate, muxed MB) of the last encode that was too big: predicts the next cap's size (same CRF)
        for crf, rate in ENCODES:
            if known and known[0] == crf and known[2] * rate / known[1] >= 0.99 * MAX_MB:
                tried.append({'crf': crf, 'maxrate_M': rate, 'predicted_mb': round(known[2] * rate / known[1], 2), 'skipped': True})
                continue
            mb = mux(encode_video(crf, rate, a.reuse_video), OUT)
            tried.append({'crf': crf, 'maxrate_M': rate, 'mb': round(mb, 2)})
            print(f'muxed {rel(OUT)} at CRF {crf}, maxrate {rate:g}M: {mb:.2f} MB')
            if mb < MAX_MB:
                break
            known = (crf, rate, mb)
        else:
            raise SystemExit(f'!! still over {MAX_MB} MB at {ENCODES[-1]}')
        make_preview()
        (VDIR / 'settings.json').write_text(json.dumps({'crf': crf, 'maxrate_M': rate, 'tried': tried}))
    st = json.loads((VDIR / 'settings.json').read_text())
    crf, rate, tried = st['crf'], st['maxrate_M'], st['tried']
    report('export settings (Part G)', True,
           f"libx264 preset medium, CRF {crf}, maxrate {rate:g}M, bufsize {2 * rate:g}M (Part G: CRF 20, 11M/22M; changed only to fit "
           f"{MAX_MB:.0f} MB, tried {tried}), High, yuv420p, bt709, 30 fps CFR, BLACK f{BLACK[0]}-{BLACK[1]} forced keyframes; AAC 320 kb/s "
           f"48 kHz stereo from final/mix.wav; -shortest, +faststart", info=True)
    if ENCODE_CHOICE:
        report('encode choice (measured): how to fit 95 MB', True, ENCODE_CHOICE['summary'], info=True)

    out = {'source': {'picture': rel(PIC), 'mix': rel(MIX), 'voice_track': rel(VOICE), 'reference_preview': rel(REF_PREVIEW),
                      'crf': crf, 'maxrate_M': rate, 'bufsize_M': 2 * rate, 'tried': tried},
           'encode_choice': ENCODE_CHOICE}
    out['master'] = check_file(OUT, N, (1080, 1920), 320, 'master')
    clip_counts()
    mp4a = decode_audio(OUT)
    out['audio'], v, m, aa = audio_checks(mp4a, 'master')
    out['loudness_master'] = loudness_checks(OUT, 'master')
    out['mix_loudness'] = json.loads((EP / 'final' / 'sound_check.json').read_text()).get('loudness', {}).get('mix.wav')
    out['events'], out['event_layer_leak_db'] = event_checks(aa, v, m)
    del mp4a, aa
    out['picture'] = picture_checks()
    out['near_cut_lines'], out['near_cut_listed'], out['cuts_inside_lines'] = near_cuts()
    out['preview'] = check_file(PREVIEW, N, (540, 960), 160, 'preview')
    pa = decode_audio(PREVIEW)
    pv_ = pa.mean(1)
    win = [w['t'] for w in out['audio']['voice_track_windows']]
    pick = [win[0], win[2], win[3], win[5]]   # 4 of the master's windows, spread over the cut
    lags = [xcorr_lag(v, pv_, int(t * SR), int(0.6 * SR), int(0.06 * SR))[0] for t in pick]
    report(f"preview: decoded audio length (+ silent AAC padding) and lag 0 vs the voice track ({' / '.join(f'{t:.2f}' for t in pick)} s)",
           N_SAMPLES <= len(pa) < N_SAMPLES + 1024 and float(np.abs(pa[N_SAMPLES:]).max(initial=0)) == 0 and lags == [0] * len(pick),
           f'{len(pa):,} samples ({len(pa) - N_SAMPLES} padding, peak {float(np.abs(pa[N_SAMPLES:]).max(initial=0))}), lags {lags}')
    out['preview']['lags'] = dict(zip([str(t) for t in pick], lags))
    out['preview']['loudness'] = ebur128_file(PREVIEW)
    hs = EP / 'render' / 'check' / 'sound-mp4' / 'sound_check.json'   # tools/animatic/check_sound.py --mp4 OUT --out <that dir>
    if hs.exists() and hs.stat().st_mtime > OUT.stat().st_mtime:
        h = json.loads(hs.read_text())
        bad = [c['name'] for c in h['checks'] if not c['pass']]
        out['house_sound_check_on_mp4'] = {'checks_pass': f"{len(h['checks']) - len(bad)}/{len(h['checks'])}", 'failed': bad, 'mp4': h['mp4'],
                                           'loudness': h['loudness'], 'stinger_mp4': h.get('biggest_scare', {}).get('stinger', {}).get('mp4')}
        report('house sound checks on this MP4 (tools/animatic/check_sound.py --mp4, run separately)', not bad,
               f"{len(h['checks']) - len(bad)}/{len(h['checks'])} pass" + (f' (failed: {bad})' if bad else '')
               + f"; MP4 offsets vs the mix {h['mp4']['offset_ms_at']} ms", info=True)
    n_fail = sum(1 for r in results if not r['pass'] and not r['info'] and not r['miss'])
    out['checks'] = results
    out['summary'] = (f"{sum(1 for r in results if r['pass'] and not r['info'])} PASS, {n_fail} FAIL, {sum(r['miss'] for r in results)} MISS, "
                      f"{sum(r['info'] for r in results)} INFO")
    CHECK_JSON.write_text(json.dumps(out, indent=1, default=lambda o: o.item() if hasattr(o, 'item') else str(o)))
    print(f"\n{out['summary']}  -> {rel(CHECK_JSON)}")
    if not a.no_sheets:
        sys.path.insert(0, str(EP / 'src'))
        import sheets
        sheets.main([])
    return 1 if n_fail else 0


def probe_video_only(path):
    p = run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries',
             'stream=nb_read_packets,width,height,r_frame_rate', '-of', 'json', path])
    return json.loads(p.stdout)['streams'][0]


if __name__ == '__main__':
    sys.exit(main())
