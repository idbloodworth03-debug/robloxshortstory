#!/usr/bin/env python3
"""Part 2 ("Your Own Voice", story v2), VIDEO_RULES step 5: the export (Part G) and its checks on the exported files.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/export.py
    ... export.py --reuse-video     # keep an encoded render/export/video-crf20-max*.mp4 newer than the picture; re-mux + checks
    ... export.py --checks-only     # keep both MP4s; run the checks and the sheets again
    ... export.py --no-sheets       # skip src/sheets.py (rough-cut-check-frames.jpg, final-keyframes.jpg)

1. Export (Part G). The picture master render/picture.mp4 (src/edit.py: 2232 frames, captions, overlays, grade, shakes,
   punch-ins, BLACK and FREEZE all burnt in, no audio) and the mastered mix final/mix.wav (src/sound.py: 48 kHz stereo,
   3,571,200 samples = 74.400 s, -14 LUFS, a -1.8 dBTP ceiling) become final/dont-open-the-door-ep02.mp4:
     video  libx264 -preset medium -crf 20 -maxrate RATE -bufsize 2xRATE -profile:v high -pix_fmt yuv420p, bt709
            tags, a constant 30 fps. RATE starts at Part G's 11M and steps down only while the file is over MAX_MB
            (95 MB, so it can be committed; Part G allows 100 MB). Why the cap and not the CRF: this picture is so
            detailed (render/picture.mp4 runs ~83 Mb/s at CRF 15) that CRF 20 AND 21 both sit on the 11M cap
            (measured: 96.8 / 96.9 MB of video, 10.4 Mb/s), so raising the CRF changes nothing until ~CRF 27+, where
            the easy shots would soften too. Keeping CRF 20 and lowering only the cap costs bits only in the busiest
            frames. Each step's size is predicted from the last measured encode, so no encode is wasted.
     audio  AAC 320 kb/s, 48 kHz stereo, straight from the mix (no gain, no filter)
     -shortest -movflags +faststart
   The video is encoded once to render/export/video-crf20-maxRATE.mp4 (git-ignored) and then muxed with the audio
   (-c:v copy), so a re-mux never re-encodes the picture. final/preview-540x960.mp4 is the phone preview: the
   exported video scaled to 540x960 (lanczos, CRF 23), AAC 160 kb/s from the same mix.
2. Checks on the EXPORTED files (exit 1 on a FAIL; everything measured goes to final/export_check.json):
     file       ffprobe -count_frames: 2232 video frames, 74.400 s, both streams start at 0, the audio stream as long
                as the video; the decoded audio = 3,571,200 samples plus at most one AAC frame of encoder padding past
                the edit list's end, all digital zero (ffmpeg decodes the last AAC frame whole); H.264 High yuv420p
                1080x1920 30/1 CFR, bt709 tags; AAC LC 48 kHz stereo at 320 kb/s (per-second packet rate: the encoder
                spends less on the digital silence after the phone dies); moov before mdat (+faststart);
                size < MAX_MB; every clip's frame count = its timeline segment (H1 File)
     a/v sync   the decoded AAC cross-correlated with audio/voice-track.wav (the voices the picture was cut to) in
                the loudest 0.6 s voice window of each sixth of the episode (+-60 ms searched): every lag 0 samples;
                plus the whole file against final/mix.wav (best lag over +-100 samples, and the coding residual)
     loudness   ffmpeg ebur128=peak=true and loudnorm on the MP4: -14 LUFS +-0.5; true peak <= -1.0 dBTP (H1, the
                gate) and the brief's tighter <= -1.5 dBTP, both ebur128 and loudnorm (a FAIL: src/sound.py masters
                the WAV to -1.8 dBTP so the AAC's overshoot on the signature knock stays under -1.5; the export never
                re-levels the master)
     events     every timeline sync event, on the decoded AAC. Each event is measured in its own layer OF THE EXPORTED
                AUDIO: the MP4 minus the master gain x the other two stems (final/stems/*.wav), so a voice syllable
                cannot stand in for a squeak and vice versa:
                  cue events   the onset detector of tools/animatic/check_sound.py (a >= 9 dB band rise) on the
                               effects layer of the MP4
                  race-lands   the scripted stop (a >= 10 dB drop in 1-8 kHz) on the effects layer
                  voice events the house method (check_sound.py): the word's measured start (audio/word_times.json)
                               plus the MP4's local lag against audio/voice-track.wav at that word (GCC-PHAT, must
                               be 0); 'so-cut' (a line after silence) by the onset detector on the voice layer. The
                               detector's reading on the voice layer is listed for every voice event (mid-sentence
                               words run on from the syllable before, so it can land on that syllable)
                each must fall within +-1 frame of the event's picture frame and within 33.3 ms of its time.
                '(none)' events must have no cue. Every event also gets the MP4's local lag against final/mix.wav
                (GCC-PHAT, 0.6 s around it): 0 samples wherever there is sound.
     picture    the exported picture under the overlays against storyboard/anim/preview-v2-540x960.mp4 (src/preview.py:
                the clips + BLACK + FREEZE + punch-ins, no edit), frame for frame: both read at 90x160 (area
                average, each file's own colour matrix), every caption/overlay box of the frame masked (padded);
                per segment the export is compared with the preview shifted -2..+2 frames (each frame's mean removed,
                so the edit's 1/255 decode fix and its grade cannot pass for motion) and the best shift must be 0,
                or the segment is static (all shifts within 0.05 of 255: nothing moves to tell them apart; its ends
                are pinned by the cut test); every moving frame must be closest to its own preview frame; every
                frame's own difference must be small (shake, crush, freeze and black frames are tested their own way:
                a crushed frame (C4, B17's hold) must be its preview frame times the edit's crush factor);
                each side of every cut must match its own side
     near-cut   every voice line that ends less than 0.1 s before the next cut (D3), from audio/word_times.json
                (last word's end) and audio/lines/manifest.json (the clip's end), against timeline.json's cuts
                and the loop back to frame 0
     preview    540x960, 2232 frames, both streams 74.400 s from 0, audio lag 0 against the voice track
   (run tools/animatic/check_sound.py <episode> --mp4 final/dont-open-the-door-ep02.mp4 --no-asr --out render/check/sound-mp4
   after an export: its result is folded into export_check.json when it is newer than the MP4)
3. Sheets: src/sheets.py reads the frames back from the exported MP4 (final/rough-cut-check-frames.jpg,
   final/final-keyframes.jpg).
"""
import argparse
import json
import re
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
import soundfile as sf

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[2]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
from check_sound import ebur128_file, offset_near, onset_near  # noqa: E402  (the house onset/stop detectors)

FPS, SR = 30, 48000
TL = json.loads((EP / 'edit' / 'timeline.json').read_text())
N = TL['frames']                      # 2232
DUR = TL['duration']                  # 74.40 s
assert N == round(DUR * FPS) and TL['fps'] == FPS and list(TL['size']) == [1080, 1920]
N_SAMPLES = round(DUR * SR)           # 3,571,200
PIC = EP / 'render' / 'picture.mp4'
MIX = EP / 'final' / 'mix.wav'
VOICE = EP / 'audio' / 'voice-track.wav'
REF_PREVIEW = EP / 'storyboard' / 'anim' / 'preview-v2-540x960.mp4'
OUT = EP / 'final' / 'dont-open-the-door-ep02.mp4'
PREVIEW = EP / 'final' / 'preview-540x960.mp4'
VDIR = EP / 'render' / 'export'
CHECK_JSON = EP / 'final' / 'export_check.json'
MAX_MB = 95.0                         # 1e6 bytes; the repo's commit limit (Part G: < 100 MB)
CRF = 20                              # Part G
MAXRATES = (11.0, 10.5, 10.0, 9.5, 9.0, 8.5, 8.0)   # Mb/s: Part G's 11M first; bufsize = 2x
TP_MAX = -1.5                         # dBTP on the decoded AAC (the brief; H1's limit is -1.0; the WAV is at -1.8)
LUFS, LUFS_TOL = -14.0, 0.5
TOL_F = 1                             # sync tolerance in frames
PART_G_V = ['-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
            '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
            '-color_range', 'tv', '-r', str(FPS), '-fps_mode', 'cfr', '-threads', '2']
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
def vname(rate):
    return VDIR / f'video-crf{CRF}-max{rate:g}M.mp4'


def encode_video(rate, reuse):
    """Part G's x264 encode of the picture master, video only (the audio is muxed after, -c:v copy)."""
    VDIR.mkdir(parents=True, exist_ok=True)
    out = vname(rate)
    if reuse and out.exists() and out.stat().st_mtime > PIC.stat().st_mtime:
        print(f'kept {rel(out)} ({out.stat().st_size / 1e6:.1f} MB, newer than the picture master)')
        return out
    t0 = time.time()
    tmp = out.with_suffix('.part.mp4')
    run(['ffmpeg', '-y', '-v', 'error', '-threads', '2', '-i', PIC, '-map', '0:v:0', '-an', *PART_G_V, '-crf', str(CRF),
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
         '-vf', 'scale=540:960:flags=lanczos', *PART_G_V, '-crf', '23', '-maxrate', '4M', '-bufsize', '8M', '-c:a', 'aac', '-b:a', '160k', '-ar', str(SR), '-ac', '2',
         '-shortest', '-movflags', '+faststart', tmp])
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
    nearly periodic window (a knock's tail), where plain correlation can pick a neighbouring period."""
    x = ref[s0:s0 + L] * np.hanning(L)
    lo = s0 - M
    y = sig[max(0, lo):s0 + L + M]
    y = np.concatenate([np.zeros(max(0, -lo)), y, np.zeros(max(0, L + 2 * M - max(0, -lo) - len(y)))])
    n = 1 << int(np.ceil(np.log2(len(y) + len(x))))
    R = np.fft.rfft(y, n) * np.conj(np.fft.rfft(x, n))
    c = np.fft.irfft(R / (np.abs(R) + 1e-12 * np.abs(R).max()), n)[:2 * M + 1]
    return int(np.argmax(c)) - M


def check_file(path, frames_expected, size_wh, audio_kbps, label):
    j, v, a = probe(path)
    size_mb = int(j['format']['size']) / 1e6
    nf = int(v['nb_read_frames'])
    vd, ad = float(v['duration']), float(a['duration'])
    vs, as_ = float(v.get('start_time', 0)), float(a.get('start_time', 0))
    report(f'{label}: {frames_expected} video frames, video {DUR:.2f} s from 0', nf == frames_expected and abs(vd - DUR) < 1e-3 and abs(vs) < 1e-6,
           f'{nf} frames counted, video stream {vd:.6f} s starting at {vs:.6f} s')
    report(f'{label}: audio stream {DUR:.2f} s from 0 (as long as the video)', abs(ad - DUR) < 1e-3 and abs(as_) < 1e-6,
           f'audio stream {ad:.6f} s starting at {as_:.6f} s ({(ad - vd) * 1000:+.2f} ms vs the video)')
    rates = aac_rates(path)
    bed = float(np.mean(rates[:45]))  # 0-45 s: the drone and room tone run continuously (they stop dead at 45.77 s)
    ok_fmt = (v['codec_name'] == 'h264' and v['profile'] == 'High' and v['pix_fmt'] == 'yuv420p' and (v['width'], v['height']) == size_wh
              and v['r_frame_rate'] == '30/1' and v['avg_frame_rate'] == '30/1' and a['codec_name'] == 'aac' and a.get('profile') == 'LC'
              and a['sample_rate'] == str(SR) and int(a['channels']) == 2 and abs(bed - audio_kbps) <= 0.10 * audio_kbps)  # the native AAC encoder is ABR
    report(f'{label}: codecs (Part G)', ok_fmt,
           f"{v['codec_name']} {v['profile']} {v['pix_fmt']} {v['width']}x{v['height']} {v['r_frame_rate']} fps (avg {v['avg_frame_rate']}), "
           f"{int(v.get('bit_rate', 0)) / 1e6:.2f} Mb/s; {a['codec_name']} {a.get('profile', '')} {a['sample_rate']} Hz {a['channels']} ch, "
           f"asked {audio_kbps} kb/s: {bed:.0f} kb/s over 0-45 s (the continuous bed), {np.mean(rates[45:]):.0f} kb/s after the phone dies "
           f"(voices over digital silence: min {min(rates):.0f} kb/s/s), {int(a.get('bit_rate', 0)) // 1000} kb/s file average")
    report(f'{label}: bt709 colour tags, SDR', all(v.get(k) == 'bt709' for k in ('color_space', 'color_transfer', 'color_primaries')) and v.get('color_range') == 'tv',
           f"{v.get('color_space')}/{v.get('color_transfer')}/{v.get('color_primaries')}, range {v.get('color_range')}")
    atoms = top_atoms(path)
    report(f'{label}: +faststart (moov before mdat)', 'moov' in atoms and 'mdat' in atoms and atoms.index('moov') < atoms.index('mdat'),
           ' '.join(atoms))
    report(f'{label}: size < {MAX_MB:.0f} MB', size_mb < MAX_MB, f"{size_mb:.2f} MB ({int(path.stat().st_size):,} bytes, {int(j['format']['bit_rate']) / 1e6:.2f} Mb/s overall)")
    return {'file': rel(path), 'size_mb': round(size_mb, 3), 'bytes': int(path.stat().st_size), 'video_frames': nf,
            'video_s': vd, 'audio_s': ad, 'video_start': vs, 'audio_start': as_, 'video_mbps': round(int(v.get('bit_rate', 0)) / 1e6, 3),
            'audio_kbps': int(a.get('bit_rate', 0)) // 1000, 'atoms': atoms}


def aac_rates(path):
    """The audio stream's bit rate in kb/s for each whole second (from the packet sizes)."""
    p = run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'packet=pts_time,size', '-of', 'csv=p=0', path])
    rows = [ln.split(',') for ln in p.stdout.split()]
    t = np.array([float(r[0]) for r in rows])
    b = np.array([int(r[1]) for r in rows]) * 8 / 1000
    sec = np.clip(np.floor(t), 0, int(DUR) - 1).astype(int)
    return np.bincount(sec, weights=b, minlength=int(DUR))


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
           + '; edit-made: ' + ', '.join(f"{s['id']} f{s['frame0']}-{s['frame1'] - 1} ({s['frames']})" for s in edit))


# ----------------------------------------------------------------------------- audio checks
def audio_checks(mp4a, label, path=OUT):
    voice, sr = sf.read(str(VOICE), dtype='float64', always_2d=True)
    mix, sr2 = sf.read(str(MIX), dtype='float64', always_2d=True)
    assert sr == sr2 == SR and len(voice) == len(mix) == N_SAMPLES
    out = {'decoded_samples': len(mp4a)}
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
    report(f'{label}: A/V sync, decoded AAC vs audio/voice-track.wav at {len(win)} points: lag 0', all(w['lag_samples'] == 0 for w in win),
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
    # 3. head and tail: the audio starts with the hook knock on sample 0 and ends silent (the loop's hard cut)
    head = 20 * np.log10(np.abs(mp4a[:int(0.01 * SR)]).max() + 1e-12)
    tail = 20 * np.log10(np.abs(mp4a[-int(0.002 * SR):]).max() + 1e-12)
    mtail = 20 * np.log10(np.abs(mix[-int(0.002 * SR):]).max() + 1e-12)
    out.update(first_10ms_peak_dbfs=round(float(head), 1), last_2ms_peak_dbfs=round(float(tail), 1), mix_last_2ms_peak_dbfs=round(float(mtail), 1))
    report(f'{label}: the hook knock is in the first 10 ms; the last 2 ms are silent (loop seam)', head > -20 and tail <= -50,
           f'first 10 ms peak {head:.1f} dBFS; last 2 ms peak {tail:.1f} dBFS (mix.wav: {mtail:.1f})')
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
           f"{lm['TP_dBTP']:.1f} dBTP / loudnorm {lm['loudnorm']['input_tp']:.2f}; the AAC pushes the signature knock take "
           f"(the f0 hook and knock-3) over mix.wav's -1.8 dBTP ceiling (src/sound.py WAV_CEILING; at -1.5 the 320k "
           f"MP4 measured -1.39)")
    return lm


def event_checks(a, v, m):
    """Every timeline sync event on the decoded AAC (a, mono): its sound within +-1 frame of its picture frame. Each
    event is measured in its own layer of the exported audio: the MP4 minus master gain x the other two stems."""
    cfg = json.loads((EP / 'edit' / 'sound_check_config.json').read_text())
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
    none, voice, offs = set(cfg['none_events']), set(cfg['voice_events']), cfg['offset_events']
    vonset = set(cfg.get('voice_onset_events', []))
    rows = []
    L, M = int(0.6 * SR), int(0.06 * SR)
    for e in TL['events']:
        eid, t, f = e['id'], e['t'], e['frame']
        row = {'event': eid, 'beat': e['beat'], 'frame': f, 't': t, 'cues': by_ev.get(eid, [])}
        s0 = max(M, int((t - 0.2) * SR))   # the MP4 against the mix, 0.6 s from 0.2 s before the event
        rms = float(np.sqrt(np.mean(m[s0:s0 + L] ** 2)))
        row['mix_rms_dbfs'] = round(20 * np.log10(rms + 1e-12), 1)
        row['mix_lag_samples'] = phat_lag(m, a, s0, L, M) if rms > 10 ** (-70 / 20) else None
        det, how = None, None
        if eid in none:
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
           f"{sum(r['kind'] == 'stop' for r in snd)} scripted stop), each in its layer of the MP4 audio (layer vs its stem x gain: "
           f"fx {leak['fx']} dB, voice {leak['voice']} dB); detected frame - picture frame {sorted(set(r.get('frame_err') for r in snd if r.get('frame_err') is not None))}; "
           f"worst {worst['event']} {worst.get('err_vs_t_ms')} ms vs its time; failures: {[r['event'] for r in snd if not r['ok']] or 'none'}")
    vv = [r for r in snd if r['kind'] == 'voice']
    report('events: the voice in the MP4 sits on the voice track at every voice event (GCC-PHAT, 0.5 s, +-60 ms)',
           all(r['voice_lag_samples'] == 0 for r in vv),
           f"{len(vv)} words, lags {sorted(set(r['voice_lag_samples'] for r in vv))} samples; the onset detector on the voice layer "
           f"reads {sorted(r['detector_err_ms'] for r in vv if r['detector_err_ms'] is not None)} ms vs the word starts "
           f"(mid-sentence words run on from the syllable before)", info=False)
    nn = [r for r in rows if r['kind'] == 'none']
    report("events: '(none)' events have no cue", all(r['ok'] for r in nn), f"{len(nn)} events, {sum(not r['ok'] for r in nn)} with a cue")
    lg = [r['mix_lag_samples'] for r in rows if r['mix_lag_samples'] is not None]
    report('events: the MP4 audio sits on the mix at every event (GCC-PHAT, 0.6 s windows, +-60 ms)', all(x == 0 for x in lg),
           f"{len(lg)} events measured, lags {sorted(set(lg))} samples; {len(rows) - len(lg)} in digital silence (not measurable)")
    return rows, leak


# ----------------------------------------------------------------------------- picture vs the step-4 preview
LW, LH, BLK = 90, 160, 12           # 90x160 cells = 12x12 px of the 1080x1920 frame


def read_small(path):
    """Every frame at 90x160 (area average, the file's own YUV matrix -> RGB), as Rec.709 luma floats."""
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(path), '-vf',
                          f'scale={LW}:{LH}:flags=area+accurate_rnd+full_chroma_int', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         stdout=subprocess.PIPE, bufsize=1 << 22)
    raw = p.stdout.read()
    p.wait()
    fr = np.frombuffer(raw, np.uint8).reshape(-1, LH, LW, 3).astype(np.float32)
    return fr[..., 0] * 0.2126 + fr[..., 1] * 0.7152 + fr[..., 2] * 0.0722


def overlay_masks():
    """Per frame, the cells under any caption/overlay/end-card box (padded for pops, shadows and jitter)."""
    ov = json.loads((EP / 'edit' / 'overlays.json').read_text())
    mask = np.zeros((N, LH, LW), bool)
    for b in ov['boxes']:
        x0, y0, x1, y1 = b['box']
        px, py = 24 + 0.08 * (x1 - x0), 24 + 0.08 * (y1 - y0)
        cx0, cy0 = max(0, int((x0 - px) // BLK)), max(0, int((y0 - py) // BLK))
        cx1, cy1 = min(LW, int(np.ceil((x1 + px) / BLK))), min(LH, int(np.ceil((y1 + py) / BLK)))
        f0, f1 = b['frames'][0], b['frames'][-1]
        mask[f0:f1 + 1, cy0:cy1, cx0:cx1] = True
    return mask, ov['picture']


def picture_checks():
    print('reading the export and the step-4 preview at 90x160 ...', flush=True)
    gx = read_small(OUT)
    gp = read_small(REF_PREVIEW)
    report('picture: frame counts read back (export / step-4 preview)', len(gx) == N and len(gp) == N, f'{len(gx)} / {len(gp)} frames')
    if len(gx) != N or len(gp) != N:
        return {}
    mask, pic = overlay_masks()
    keep = ~mask
    shake = set()
    for s in pic['shakes'].values():
        shake.update(range(s['frame'], s['frame'] + s['frames']))
    fz0, fz1 = pic['freeze']
    bk0, bk1 = pic['black']
    crush = {int(f): k for f, k in pic.get('crush', {}).get('factor', {}).items()}  # C4: frame -> the edit's crush factor

    def d(fi, fj):  # mean |difference| outside the boxes (0-255 luma)
        k = keep[fi]
        return float(np.abs(gx[fi][k] - gp[fj][k]).mean()) if k.any() else float('nan')

    def dc(fi, fj):  # the same with each frame's own mean removed: a level offset cannot pass for motion
        k = keep[fi]
        x, y = gx[fi][k], gp[fj][k]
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
            if fi in shake or fi in crush:
                continue
            ds = {sh: dc(fi, fi + sh) for sh in shifts}
            for sh in shifts:
                tot[sh].append(ds[sh])
            moving = min(ds[sh] for sh in shifts if sh) - ds[0]
            raw = d(fi, fi)
            frame_rows.append({'frame': fi, 'seg': s['id'], 'd0': round(raw, 3), 'd0_centred': round(ds[0], 3),
                               'best': min(shifts, key=lambda x: ds[x]), 'margin': round(moving, 3)})
            if raw > worst[0]:
                worst = (raw, fi)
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
    report('picture: each frame under the overlays = its preview frame (mean |diff| <= 2.5 of 255, 90x160 luma)', worst[0] <= 2.5,
           f'{len(d0s)} frames: median {np.median(d0s):.2f}, 99th pct {np.percentile(d0s, 99):.2f}, max {worst[0]:.2f} (f{worst[1]}); '
           f'grade, AAC-free re-encodes and the 1/255 decode fix account for it')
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
           f"{max(max(r['after_own'] / max(r['after_vs_before'], 1e-6), r['before_own'] / max(r['before_vs_after'], 1e-6)) for r in cut_rows):.3f}")
    # shakes: the shaken frame still holds its own preview frame's picture (best of -2..+2 informational)
    sh_rows = []
    for name, s in pic['shakes'].items():
        for fi in range(s['frame'], s['frame'] + s['frames']):
            ds = {sh: d(fi, fi + sh) for sh in shifts if 0 <= fi + sh < N}
            sh_rows.append({'shake': name, 'frame': fi, 'd0': round(ds[0], 2), 'best': min(ds, key=ds.get)})
    # crush (C4, B17's hold): each crushed frame = its preview frame x the edit's factor. The export/preview mean-luma
    # ratio (outside the boxes) is measured per frame and divided by the same shot's ratio on the 10 uncrushed frames
    # just before the crush (the grade and the encodes lift a dark shot's luma ~3% against the preview), and the frame
    # after the crush (knock-1, shaken: a mean ratio does not care) must be back at that baseline
    def ratio(fi):
        k = keep[fi]
        return float(gx[fi][k].mean() / max(gp[fi][k].mean(), 1e-9))
    cr_rows = []
    if crush:
        c0, c1 = min(crush), max(crush)
        base = float(np.median([ratio(f) for f in range(c0 - 10, c0)]))
        for fi, kf in sorted(crush.items()):
            k = keep[fi]
            x, y = gx[fi][k], gp[fi][k]
            cr_rows.append({'frame': fi, 'factor': kf, 'ratio': round(ratio(fi), 4), 'factor_measured': round(ratio(fi) / base, 4),
                            'd_scaled': round(float(np.abs(x - kf * y).mean()), 3), 'd_unscaled': round(float(np.abs(x - y).mean()), 3)})
        after = ratio(c1 + 1) / base
        bad_cr = [r for r in cr_rows if abs(r['factor_measured'] - r['factor']) > 0.02 or r['d_scaled'] > 2.5]
        report(f"picture: crush frames f{c0}-f{c1} (C4, B17's hold) = the preview x the crush factor; released on knock-1 (f{c1 + 1})",
               not bad_cr and abs(after - 1) <= 0.02,
               f"{len(cr_rows)} frames; measured factor {min(r['factor_measured'] for r in cr_rows):.3f}-"
               f"{max(r['factor_measured'] for r in cr_rows):.3f} against {min(crush.values()):.2f}-{max(crush.values()):.2f} (export/preview "
               f"luma ratio over the shot's own ratio {base:.3f} on f{c0 - 10}-f{c0 - 1}); |export - factor x preview| max "
               f"{max(r['d_scaled'] for r in cr_rows):.2f} (unscaled {max(r['d_unscaled'] for r in cr_rows):.2f}); f{c1 + 1} (knock-1) "
               f"{after:.3f} of the baseline" + (f'; BAD {bad_cr}' if bad_cr else ''))
    report('picture: shake frames (moved by the edit, compared unaligned)', True,
           f"{len(sh_rows)} frames, mean |diff| {np.mean([r['d0'] for r in sh_rows]):.2f}, max {max(r['d0'] for r in sh_rows):.2f}; "
           f"closest to their own preview frame: {sum(r['best'] == 0 for r in sh_rows)}/{len(sh_rows)}", info=True)
    # BLACK: true black outside the caption boxes
    blk = max(float(gx[fi][keep[fi]].max()) for fi in range(bk0, bk1 + 1))
    pblk = float(gp[bk0:bk1 + 1].max())
    report(f'picture: BLACK f{bk0}-{bk1} is black in both', blk <= 3 and pblk <= 3, f'export max {blk:.2f}, preview max {pblk:.2f} (0-255 luma, 90x160)')
    # FREEZE: the held frame under the tint/flash/vignette: correlation above the card (y < 695), boxes masked
    rows_card = 695 // BLK
    rs = []
    for fi in range(fz0, fz1 + 1):
        k = keep[fi].copy()
        k[rows_card:] = False
        x, y = gx[fi][k], gp[fi][k]
        rs.append(float(np.corrcoef(x, y)[0, 1]))
    still = float(np.abs(gp[fz0 + 8:fz1 + 1] - gp[fz0 + 8]).max())
    report(f'picture: FREEZE f{fz0}-{fz1} holds the preview frame (above the card, under tint/flash/vignette)', min(rs) >= 0.9,
           f'correlation with the preview frame: min {min(rs):.3f} (f{fz0 + int(np.argmin(rs))}), median {np.median(rs):.3f}; '
           f'preview itself still after its 8-frame punch ease: max change {still:.2f}')
    return {'segments': seg_rows, 'cuts': cut_rows, 'shakes': sh_rows, 'crush': cr_rows, 'black_max': blk, 'freeze_corr_min': min(rs),
            'frame_diff': {'n': len(d0s), 'median': float(np.median(d0s)), 'p99': float(np.percentile(d0s, 99)), 'max': worst[0],
                           'max_frame': worst[1]}, 'off_by_one_frames': off}


# ----------------------------------------------------------------------------- voice lines near cuts (D3)
def near_cuts():
    man = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
    wt = {(ln['beat'], ln['sentence']): ln for ln in json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']}
    cuts = [(c['t'], f"f{c['frame']} {c['from']}->{c['to']}") for c in TL['cuts']] + [(DUR, f'f{N} the loop back to frame 0')]
    rows, crossing, heads = [], [], []
    for ln in man:
        w = wt[(ln['beat'], ln['sentence'])]
        wstart, wend = min(x['start'] for x in w['words']), max(x['end'] for x in w['words'])
        nxt = min((c for c in cuts if c[0] > wend - 1e-6), key=lambda c: c[0])
        cr = [c for c in cuts if wstart < c[0] < wend]   # the speech itself spans a cut
        if cr:
            crossing.append({'line': f"{ln['beat']} s{ln['sentence']}", 'text': ln['text'], 'cuts': [c[1] for c in cr]})
        for c in cuts:  # the clip's silent lead-in (D3: 15 ms before the first sound, 10 ms fade-in) starts before a cut
            if ln['t0'] < c[0] <= wstart:
                heads.append(f"{ln['beat']} s{ln['sentence']} '{ln['text']}': clip from {ln['t0']:.3f}, cut {c[0]:.4f} ({c[1]}), "
                             f"first word {wstart:.3f} ({(wstart - c[0]) * 1000:.0f} ms after the cut)")
        rows.append({'beat': ln['beat'], 'sentence': ln['sentence'], 'speaker': ln['speaker'], 'text': ln['text'], 't0': ln['t0'],
                     'last_word_end': round(wend, 3), 'clip_end': round(ln['t1'], 4), 'next_cut_t': round(nxt[0], 4), 'next_cut': nxt[1],
                     'gap_ms': round((nxt[0] - wend) * 1000, 1), 'clip_gap_ms': round((nxt[0] - ln['t1']) * 1000, 1)})
    near = [r for r in rows if r['gap_ms'] < 100 or r['clip_gap_ms'] < 100]
    report('voice lines ending < 0.1 s before the next cut (D3: listed, not a failure)', True,
           '; '.join(f"{r['beat']} s{r['sentence']} '{r['text']}' last word ends {r['last_word_end']:.3f} (clip {r['clip_end']:.3f}), "
                     f"cut {r['next_cut_t']:.4f} {r['next_cut']}: {r['gap_ms']:.0f} ms (clip end {r['clip_gap_ms']:.0f} ms)" for r in near) or 'none',
           info=True)
    report('no voice line crosses a cut (D3; speech = first word start to last word end)', not crossing,
           f'{len(rows)} lines; crossing: {crossing or "none"}; a clip whose silent lead-in starts before a cut: {heads or "none"}')
    return rows, near, crossing + [{'clip_head_before_cut': h} for h in heads]


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--reuse-video', action='store_true', help='keep an encoded render/export/video-crf20-max*.mp4 newer than the picture')
    ap.add_argument('--checks-only', action='store_true', help='keep both exported MP4s; run the checks (and the sheets) again')
    ap.add_argument('--no-sheets', action='store_true')
    a = ap.parse_args()
    for p in (PIC, MIX, VOICE, REF_PREVIEW):
        if not p.exists():
            raise SystemExit(f'missing {p}: run ' + {PIC: 'src/edit.py', MIX: 'src/sound.py', VOICE: 'src/voices.py',
                                                    REF_PREVIEW: 'src/preview.py'}[p] + ' first')
    pj, pv, _ = probe_video_only(PIC)
    mi = sf.info(str(MIX))
    assert (pv['nb_read_frames'], mi.samplerate, mi.channels, mi.frames) == (str(N), SR, 2, N_SAMPLES), (pv['nb_read_frames'], mi)
    print(f'picture master {rel(PIC)}: {N} frames; mix {rel(MIX)}: {mi.frames:,} samples, {mi.subtype}')
    tried = []
    if not a.checks_only:
        known = None  # (rate, muxed MB) of the last encode that was too big: predicts the next rate's size
        for rate in MAXRATES:
            if known and known[1] * rate / known[0] >= 0.99 * MAX_MB:
                tried.append({'maxrate_M': rate, 'predicted_mb': round(known[1] * rate / known[0], 2), 'skipped': True})
                continue
            mb = mux(encode_video(rate, a.reuse_video), OUT)
            tried.append({'maxrate_M': rate, 'mb': round(mb, 2)})
            print(f'muxed {rel(OUT)} at CRF {CRF}, maxrate {rate:g}M: {mb:.2f} MB')
            if mb < MAX_MB:
                break
            known = (rate, mb)
        else:
            raise SystemExit(f'!! still over {MAX_MB} MB at maxrate {MAXRATES[-1]}M')
        make_preview()
        (VDIR / 'settings.json').write_text(json.dumps({'crf': CRF, 'maxrate_M': rate, 'tried': tried}))
    st = json.loads((VDIR / 'settings.json').read_text())
    rate, tried = st['maxrate_M'], st['tried']
    report('export settings (Part G)', True,
           f"libx264 preset medium, CRF {CRF}, maxrate {rate:g}M, bufsize {2 * rate:g}M (Part G: 11M/22M; lowered only to fit "
           f"{MAX_MB:.0f} MB, tried {tried}), High, yuv420p, bt709, 30 fps CFR; AAC 320 kb/s 48 kHz stereo from final/mix.wav; "
           f"-shortest, +faststart", info=True)

    out = {'source': {'picture': rel(PIC), 'mix': rel(MIX), 'crf': CRF, 'maxrate_M': rate, 'bufsize_M': 2 * rate, 'tried': tried}}
    out['master'] = check_file(OUT, N, (1080, 1920), 320, 'master')
    clip_counts()
    mp4a = decode_audio(OUT)
    out['audio'], v, m, aa = audio_checks(mp4a, 'master')
    out['loudness_master'] = loudness_checks(OUT, 'master')
    out['mix_loudness'] = json.loads((EP / 'final' / 'sound_check.json').read_text()).get('loudness', {}).get('mix.wav')
    out['events'], out['event_layer_leak_db'] = event_checks(aa, v, m)
    out['picture'] = picture_checks()
    out['near_cut_lines'], out['near_cut_listed'], out['lines_crossing_cuts'] = near_cuts()
    out['preview'] = check_file(PREVIEW, N, (540, 960), 160, 'preview')
    pa = decode_audio(PREVIEW)
    pv_ = pa.mean(1)
    voice = sf.read(str(VOICE), dtype='float64', always_2d=True)[0].mean(1)
    lags = [xcorr_lag(voice, pv_, s0, int(0.6 * SR), int(0.06 * SR))[0] for s0 in (int(1.4 * SR), int(35.6 * SR), int(70.3 * SR))]
    report('preview: decoded audio length (+ silent AAC padding) and lag 0 vs the voice track (1.4 / 35.6 / 70.3 s)',
           N_SAMPLES <= len(pa) < N_SAMPLES + 1024 and float(np.abs(pa[N_SAMPLES:]).max(initial=0)) == 0 and lags == [0, 0, 0],
           f'{len(pa):,} samples ({len(pa) - N_SAMPLES} padding, peak {float(np.abs(pa[N_SAMPLES:]).max(initial=0))}), lags {lags}')
    out['preview']['lags'] = lags
    hs = EP / 'render' / 'check' / 'sound-mp4' / 'sound_check.json'   # tools/animatic/check_sound.py --mp4 OUT --out <that dir>
    if hs.exists() and hs.stat().st_mtime > OUT.stat().st_mtime:
        h = json.loads(hs.read_text())
        bad = [c['name'] for c in h['checks'] if not c['pass']]
        out['house_sound_check_on_mp4'] = {'checks_pass': f"{len(h['checks']) - len(bad)}/{len(h['checks'])}", 'failed': bad, 'mp4': h['mp4'],
                                           'loudness': h['loudness'], 'stinger_mp4': h.get('biggest_scare', {}).get('stinger', {}).get('mp4')}
        report('house sound checks on this MP4 (tools/animatic/check_sound.py --mp4, run separately)', not bad,
               f"{len(h['checks']) - len(bad)}/{len(h['checks'])} pass; MP4 offsets vs the mix {h['mp4']['offset_ms_at']} ms", info=True)
    n_fail = sum(1 for r in results if not r['pass'] and not r['info'] and not r['miss'])
    out['checks'] = results
    out['summary'] = (f"{sum(1 for r in results if r['pass'] and not r['info'])} PASS, {n_fail} FAIL, {sum(r['miss'] for r in results)} MISS, "
                      f"{sum(r['info'] for r in results)} INFO")
    CHECK_JSON.write_text(json.dumps(out, indent=1, default=lambda o: o.item() if hasattr(o, 'item') else str(o)))
    print(f"\n{out['summary']}  -> {rel(CHECK_JSON)}")
    if not a.no_sheets:
        import sheets
        sheets.main([])
    return 1 if n_fail else 0


def probe_video_only(path):
    p = run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries',
             'stream=nb_read_packets,width,height,r_frame_rate', '-of', 'json', path])
    s = json.loads(p.stdout)['streams'][0]
    s['nb_read_frames'] = s['nb_read_packets']
    return None, s, None


if __name__ == '__main__':
    sys.exit(main())
