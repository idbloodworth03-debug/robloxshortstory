#!/usr/bin/env python3
"""Part 2's export (VIDEO_RULES Part G) and its file checks (H1 'Loudness', 'Audio/video sync', 'File').

Muxes the picture master render/picture.mp4 (src/edit.py) with the mix final/mix.wav (src/sound.py) into
final/dont-open-the-door-ep02.mp4, plus a 540x960 phone preview final/preview-540x960.mp4. If the mix does not exist
yet it falls back to audio/voice-track.wav (voices only) and says so loudly. Then it measures the result:

  - 1717 video frames; both streams 57.25 s +- 1 frame
  - loudness and true peak of the MP4's audio (ffmpeg ebur128=peak=true): -14 LUFS (+-0.5 LU), <= -1.0 dBTP
  - A/V sync: the MP4's audio cross-correlated with the source wav at 4 points (0.6 s windows, +-60 ms search):
    each lag within 1 frame (33 ms)
  - file size < 100 MB, codec settings and colour tags

    .venv/bin/python series/dont-open-the-door/ep02/src/export.py                  # master + preview + checks
    .venv/bin/python series/dont-open-the-door/ep02/src/export.py --preview-only   # keep the master, redo the preview + checks
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

EP = Path(__file__).resolve().parents[1]
FPS, SR = 30, 48000
TL = json.loads((EP / 'edit' / 'timeline.json').read_text())
DUR = TL['duration']                       # 57.25 s
N = int(DUR * FPS)                         # 1717 picture frames (floor: 57.25 s is not a whole number of frames)
END_SAMPLE = N * SR // FPS                 # 2747200: the audio ends with the last picture frame
END_FADE = 0.010                           # s: fade-out at that cut (the mix is still sounding 16.7 ms before its own end)
OUT = EP / 'final' / 'dont-open-the-door-ep02.mp4'
PREVIEW = EP / 'final' / 'preview-540x960.mp4'
results = []


def report(name, ok, measured):
    results.append({'name': name, 'pass': bool(ok), 'measured': measured})
    print(f"{'PASS' if ok else 'FAIL'}  {name}: {measured}")


def run(cmd, text=True):
    p = subprocess.run(cmd, capture_output=True, text=text)
    if p.returncode:
        raise SystemExit(f"{' '.join(cmd)}\n{p.stderr}")
    return p


def probe(path):
    p = run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries',
             'stream=index,codec_type,codec_name,profile,pix_fmt,width,height,r_frame_rate,avg_frame_rate,nb_read_frames,duration,'
             'sample_rate,channels,bit_rate,color_space,color_transfer,color_primaries,color_range:format=duration,size,bit_rate',
             '-of', 'json', str(path)])
    return json.loads(p.stdout)


def decode_audio(path, sr=48000):
    raw = run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-map', '0:a:0', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], text=False).stdout
    return raw


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--preview-only', action='store_true', help='keep the existing master MP4; rebuild only the 540x960 preview, then run every check')
    args = ap.parse_args()
    pic = EP / 'render' / 'picture.mp4'
    if not pic.exists():
        raise SystemExit('render/picture.mp4 is missing: run src/edit.py first')
    mix = EP / 'final' / 'mix.wav'
    audio = mix
    if not mix.exists():
        audio = EP / 'audio' / 'voice-track.wav'
        print('\n' + '!' * 100 + '\n!!! final/mix.wav DOES NOT EXIST: exporting with audio/voice-track.wav (VOICES ONLY, NOT THE MIX).\n'
              '!!! Re-run src/export.py once src/sound.py has written final/mix.wav.\n' + '!' * 100 + '\n')
    info = sf.info(str(audio))
    print(f'audio source: {audio.relative_to(EP)} ({info.samplerate} Hz, {info.channels} ch, {info.duration:.3f} s)')
    assert N == 1717 and info.samplerate == SR and info.frames >= END_SAMPLE, (N, info)
    # The picture is N frames = N/FPS s (57.2333), 16.7 ms shorter than the timeline's 57.25 s. With -shortest alone, ffmpeg
    # drops the AAC frame that straddles the picture's end and the audio stream comes out at 57.216 s (measured), more than
    # a frame short of 57.25. So the mix is cut at exactly the last picture frame (sample END_SAMPLE) with a 10 ms fade
    # (the mix is at about -23 dBFS there), then -shortest has nothing left to drop: both streams end together.
    afilt = (f'atrim=end_sample={END_SAMPLE},'
             f'afade=t=out:start_sample={END_SAMPLE - int(END_FADE * SR)}:nb_samples={int(END_FADE * SR)}')
    common_v = ['-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
                '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
                '-r', str(FPS), '-fps_mode', 'cfr', '-threads', '2']
    if args.preview_only:
        assert OUT.exists(), f'{OUT} is missing: run without --preview-only'
        print(f'kept {OUT.relative_to(EP)} (--preview-only)')
    else:
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(pic), '-i', str(audio), '-map', '0:v:0', '-map', '1:a:0',
             *common_v, '-crf', '20', '-maxrate', '11M', '-bufsize', '22M', '-af', afilt,
             '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', str(OUT)])
        print(f'wrote {OUT.relative_to(EP)}')
    # The preview's audio is encoded from the source wav with the same cut + fade as the master. Re-encoding the master's
    # AAC with -shortest dropped the AAC frame that straddles the last picture frame (audio 57.216 s, measured).
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(OUT), '-i', str(audio), '-map', '0:v:0', '-map', '1:a:0',
         '-vf', 'scale=540:960:flags=lanczos', *common_v, '-crf', '23', '-af', afilt,
         '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', str(PREVIEW)])
    print(f'wrote {PREVIEW.relative_to(EP)}')

    # ------------------------------------------------ checks
    pr = probe(OUT)
    v = next(s for s in pr['streams'] if s['codec_type'] == 'video')
    a = next(s for s in pr['streams'] if s['codec_type'] == 'audio')
    size_mb = int(pr['format']['size']) / 1e6
    nf = int(v['nb_read_frames'])
    vd, ad = float(v['duration']), float(a['duration'])
    report('video frames = 1717', nf == N, f'{nf} frames')
    report('video stream 57.25 s +- 1 frame', abs(vd - DUR) <= 1 / FPS + 1e-6, f'{vd:.4f} s ({(vd - DUR) * 1000:+.1f} ms)')
    report('audio stream 57.25 s +- 1 frame', abs(ad - DUR) <= 1 / FPS + 1e-6,
           f'{ad:.4f} s ({(ad - DUR) * 1000:+.1f} ms vs the timeline, {(ad - vd) * 1000:+.1f} ms vs the video)')
    report('codecs and format (Part G)', v['codec_name'] == 'h264' and v['profile'] == 'High' and v['pix_fmt'] == 'yuv420p'
           and v['r_frame_rate'] == '30/1' and v['avg_frame_rate'] == '30/1' and a['codec_name'] == 'aac' and a['sample_rate'] == '48000'
           and int(a['channels']) == 2 and (v['width'], v['height']) == (1080, 1920),
           f"{v['codec_name']} {v['profile']} {v['pix_fmt']} {v['width']}x{v['height']} {v['r_frame_rate']} fps (avg {v['avg_frame_rate']}); "
           f"{a['codec_name']} {a['sample_rate']} Hz {a['channels']} ch {int(a.get('bit_rate', 0)) // 1000} kb/s")
    report('bt709 colour tags', all(v.get(k) == 'bt709' for k in ('color_space', 'color_transfer', 'color_primaries')),
           f"{v.get('color_space')}/{v.get('color_transfer')}/{v.get('color_primaries')} range {v.get('color_range')}")
    report('file < 100 MB', size_mb < 100, f'{size_mb:.1f} MB ({int(pr["format"]["bit_rate"]) / 1e6:.2f} Mb/s)')
    # H1 'File': every clip's frame count matches the timeline (packets counted, no decode)
    tl = TL
    bad, n_clips = [], 0
    for s in tl['segments']:
        if not s.get('clip'):
            continue
        n_clips += 1
        p = run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets',
                 '-of', 'csv=p=0', str(EP / s['clip'])])
        got = int(p.stdout.strip().strip(','))
        if got != s['frames']:
            bad.append(f"{s['id']} {got}/{s['frames']}")
    report("every clip's frame count = its timeline segment (H1 File)", not bad,
           f"{n_clips} clips" + (f'; MISMATCH {bad}' if bad else f", all equal, {sum(x['frames'] for x in tl['segments'] if x.get('clip'))} rendered frames + the freeze"))
    # loudness + true peak of the MP4's audio
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(OUT), '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    summ = p.stderr[p.stderr.rfind('Summary:'):]
    I = float(re.search(r'I:\s+(-?[\d.]+) LUFS', summ).group(1))
    tp = float(re.search(r'True peak:\s+Peak:\s+(-?[\d.]+|-inf) dBFS', summ).group(1))
    lra = float(re.search(r'LRA:\s+(-?[\d.]+) LU', summ).group(1))
    report('MP4 loudness -14 LUFS (+-0.5)', abs(I + 14) <= 0.5, f'{I:.1f} LUFS integrated (LRA {lra:.1f} LU)')
    report('MP4 true peak <= -1.0 dBTP', tp <= -1.0, f'{tp:.1f} dBTP')
    # A/V sync: the MP4's audio vs the source wav, 4 windows of 0.6 s, +-60 ms search
    sr = 48000
    mp4a = np.frombuffer(decode_audio(OUT, sr), np.float32)
    ref, rsr = sf.read(str(audio), dtype='float32', always_2d=True)
    ref = ref.mean(1)
    assert rsr == sr
    win, srch = int(0.6 * sr), int(0.060 * sr)
    # 4 points spread over the timeline, each moved to the loudest 0.6 s window within +-2 s (a cross-correlation needs signal)
    lags = []
    for frac in (0.2, 0.4, 0.6, 0.8):
        c = int(frac * DUR * sr)
        best, bt = -1, c
        for s0 in range(max(srch, c - 2 * sr), min(len(ref) - win - srch, c + 2 * sr), sr // 20):
            e = float(np.sum(ref[s0:s0 + win] ** 2))
            if e > best:
                best, bt = e, s0
        r = ref[bt:bt + win]
        seg = mp4a[bt - srch:bt + win + srch]
        cc = np.correlate(seg, r, mode='valid')  # lag k: mp4 audio window starts at bt - srch + k
        k = int(np.argmax(cc))
        lag_ms = (k - srch) / sr * 1000
        norm = float(cc[k] / (np.linalg.norm(r) * np.linalg.norm(seg[k:k + win]) + 1e-12))
        lags.append((bt / sr, lag_ms, norm))
    ok = all(abs(l_) <= 1000 / FPS for _, l_, _ in lags)
    report('A/V sync: MP4 audio vs source at 4 points within 1 frame', ok,
           '; '.join(f'{t:.2f} s: {l_:+.2f} ms (r {n:.3f})' for t, l_, n in lags))
    tail = mp4a[-int(0.002 * sr):]
    tpk = 20 * np.log10(float(np.abs(tail).max()) + 1e-9)
    report('MP4 audio ends silent (no click at the last frame)', tpk <= -50,
           f'last 2 ms peak {tpk:.1f} dBFS; {len(mp4a)} samples decoded ({len(mp4a) / sr:.4f} s)')
    pp = probe(PREVIEW)
    pv = next(s for s in pp['streams'] if s['codec_type'] == 'video')
    pa = next(s for s in pp['streams'] if s['codec_type'] == 'audio')
    pvd, pad = float(pv['duration']), float(pa['duration'])
    report('phone preview 540x960, 1717 frames, both streams 57.25 s +- 1 frame',
           (pv['width'], pv['height']) == (540, 960) and int(pv['nb_read_frames']) == N
           and abs(pvd - DUR) <= 1 / FPS + 1e-6 and abs(pad - DUR) <= 1 / FPS + 1e-6,
           f"{pv['width']}x{pv['height']}, {pv['nb_read_frames']} frames, video {pvd:.4f} s, audio {pad:.4f} s "
           f"({(pad - DUR) * 1000:+.1f} ms), {int(pp['format']['size']) / 1e6:.1f} MB")
    n_fail = sum(1 for r in results if not r['pass'])
    print(f"\n{len(results) - n_fail}/{len(results)} export checks pass" + (f', {n_fail} FAIL' if n_fail else '')
          + ('' if audio == mix else '   (AUDIO = VOICE TRACK FALLBACK, NOT THE MIX)'))
    (EP / 'render' / 'check').mkdir(parents=True, exist_ok=True)
    (EP / 'render' / 'check' / 'export_check.json').write_text(json.dumps(
        {'audio_source': str(audio.relative_to(EP)), 'checks': results}, indent=1))
    return 1 if n_fail else 0


if __name__ == '__main__':
    sys.exit(main())
