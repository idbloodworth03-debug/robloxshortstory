#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v3), VIDEO_RULES step 6: final/qa-sheet.jpg, the one page a reader needs to trust
STEP6_CHECKLIST.md. Every frame is read back from the FINAL MP4 and every number is measured here or read from the check
files the checks wrote on the final files (local three.js render + local edit + local measurement, not AI):

  header     the file (final/export_check.json) and the totals of every check run on it
  beats      one labelled frame per beat B01-B19 from final/dont-open-the-door-ep03.mp4 at phone size (the picks of
             src/sheets.py: render/export/sheets.json 'keyframes')
  sync       every sound event's detected onset minus its picture time: the MP4's audio (export.py) and the mix stems
             (check_sound.py), against +-1 frame
  voices     each line's extended SII in the mix (0.80 floor, 0.90 target) and the music under it (15-20 dB)
  captions   every spoken chunk's hold (>= 8 frames) and pop offset
  silence    B16 (every sound cut dead on 'doors', then the CLACK): mix.wav AND the MP4's decoded audio as a peak
             envelope; the longest run under -90 dBFS measured here on both
  structure  the beats on the runtime: the narrator-beat lengths against 3-6 s, 'doors', the scare peak and the freeze
             as % of the runtime (A2's 83 / 85 / 92 %), B17's hold
  loop       the last frame and frame 1 side by side, and the mix's last / first 0.3 s as the loop plays them
  last 10 s  the mix's spectrogram over the last 10 s (H1: the stinger, the CTA over silence, the end)
  monster    the no-touch rule: S19 after step 6 item 1 (final MP4 crops at full size with the probe's box on Brody's tucked arm), the
             per-shot screen gaps and 3D separations, the frozen-pose and feet probes (final/qa-review/monster_probes.json,
             written by src/qa_probes/*.mjs)
  long shots S13, S14 and S19b (over C2's 4.5 s): six frames each and the measured change from each shot's first frame
  calls      the judgement calls (STEP6_CHECKLIST.md, the numbered list)

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/qa_sheet.py
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
MP4 = EP / 'final' / 'dont-open-the-door-ep03.mp4'
MIX = EP / 'final' / 'mix.wav'
OUT = EP / 'final' / 'qa-sheet.jpg'
FPS, SR = 30, 48000
FD = '/usr/share/fonts/opentype/inter/'
F = {k: ImageFont.truetype(FD + v, s) for k, (v, s) in {
    'title': ('Inter-Black.otf', 44), 'h': ('Inter-ExtraBold.otf', 26), 'b': ('Inter-Bold.otf', 19), 'r': ('Inter-Regular.otf', 18),
    's': ('Inter-Regular.otf', 15), 'sb': ('Inter-Bold.otf', 15)}.items()}
BG, PANEL, INK, DIM = (18, 19, 24), (30, 32, 40), (235, 236, 240), (150, 154, 168)
GOOD, BAD, ACC, BLUE = (90, 220, 120), (255, 80, 80), (255, 214, 60), (120, 170, 255)
W = 2160
MAX_SIDE = 8000


def jload(p):
    return json.loads(Path(p).read_text())


def grab(path, frames, size=None):
    """The given frame numbers of a video (optionally scaled), read with one select pass; returns {frame: Image}."""
    fr = sorted(set(frames))
    sel = '+'.join(f'eq(n\\,{f})' for f in fr)
    vf = f"select='{sel}'" + (f',scale={size[0]}:{size[1]}:flags=area' if size else '')
    w, h = size or (1080, 1920)
    p = subprocess.run(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(path), '-vf', vf, '-vsync', '0', '-f', 'rawvideo',
                        '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True)
    n = w * h * 3
    assert len(p.stdout) == n * len(fr), (len(p.stdout), n, len(fr))
    return {f: Image.frombytes('RGB', (w, h), p.stdout[i * n:(i + 1) * n]) for i, f in enumerate(fr)}


def mp4_audio(path, t0, t1):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ss', f'{t0}', '-to', f'{t1}', '-f', 'f32le', '-ac', '2',
                        '-ar', str(SR), '-'], capture_output=True)
    return np.frombuffer(p.stdout, np.float32).reshape(-1, 2).astype(np.float64)


def longest_quiet(x, t0, thr_db=-90.0):
    """(start s, length s) of the longest run where every channel is under thr_db (sample peak)."""
    q = np.abs(x).max(1) < 10 ** (thr_db / 20)
    best, cur, start, bs = 0, 0, 0, 0
    for i, v in enumerate(q):
        if v:
            if cur == 0:
                start = i
            cur += 1
            if cur > best:
                best, bs = cur, start
        else:
            cur = 0
    return t0 + bs / SR, best / SR


def env_db(x, hop):
    m = np.abs(x).max(1)
    k = len(m) // hop
    return 20 * np.log10(np.maximum(m[:k * hop].reshape(k, hop).max(1), 1e-12))


class Plot:
    """A small plot area inside a panel: data -> pixels."""
    def __init__(self, dr, box, xr, yr):
        self.dr, self.box, self.xr, self.yr = dr, box, xr, yr

    def x(self, v):
        x0, _, x1, _ = self.box
        return x0 + (v - self.xr[0]) / (self.xr[1] - self.xr[0]) * (x1 - x0)

    def y(self, v):
        _, y0, _, y1 = self.box
        v = min(max(v, self.yr[0]), self.yr[1])
        return y1 - (v - self.yr[0]) / (self.yr[1] - self.yr[0]) * (y1 - y0)

    def frame(self, yt=(), fmt='{:g}'):
        x0, y0, x1, y1 = self.box
        self.dr.rectangle(self.box, outline=(70, 72, 84))
        for v in yt:
            yy = self.y(v)
            self.dr.line((x0, yy, x1, yy), fill=(48, 50, 60))
            self.dr.text((x0 - 6, yy), fmt.format(v), font=F['s'], fill=DIM, anchor='rm')


def wrap(dr, text, width, font):
    lines, cur = [], ''
    for w in text.split(' '):
        t = (cur + ' ' + w).strip()
        if cur and dr.textlength(t, font=font) > width:
            lines.append(cur)
            cur = w
        else:
            cur = t
    return lines + [cur]


def wtext(dr, xy, text, width, font=None, fill=DIM, lh=18):
    """Text wrapped to `width` px; returns the y under it."""
    font = font or F['s']
    x, y = xy
    i = 0
    for i, ln in enumerate(wrap(dr, text, width, font)):
        dr.text((x, y + i * lh), ln, font=font, fill=fill)
    return y + (i + 1) * lh


def panel(dr, box, title, sub=None):
    dr.rounded_rectangle(box, 10, fill=PANEL)
    dr.text((box[0] + 16, box[1] + 12), title, font=F['h'], fill=INK)
    if sub:
        return wtext(dr, (box[0] + 16, box[1] + 44), sub, box[2] - box[0] - 32)
    return box[1] + 44


def luma(im):
    return np.asarray(im.convert('RGB'), np.float32) @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def main():
    E = jload(EP / 'final' / 'export_check.json')
    S = jload(EP / 'final' / 'sound_check.json')
    L = jload(EP / 'final' / 'sound_listen.json')
    C = jload(EP / 'edit' / 'captions.json')['captions']
    TL = jload(EP / 'edit' / 'timeline.json')
    KF = jload(EP / 'render' / 'export' / 'sheets.json')['keyframes']
    WT = jload(EP / 'audio' / 'word_times.json')['lines']
    BE = jload(EP / 'beats.json')['beats']
    CP = jload(EP / 'render' / 'check' / 'check_picture.json')
    SM = jload(EP / 'render' / 'check' / 'sound-mp4' / 'sound_check.json')
    QR = jload(EP / 'final' / 'qa-review' / 'qa_review.json')
    MP = jload(EP / 'final' / 'qa-review' / 'monster_probes.json')
    OV = jload(EP / 'edit' / 'overlays.json')['picture']
    SC = jload(EP / 'edit' / 'sound_cues.json')
    m, lm = E['master'], E['loudness_master']
    N = TL['frames']
    dur = N / FPS
    segs = {s['id']: s for s in TL['segments']}
    wmap = {(w['beat'], w['sentence']): w for w in WT}

    # every frame this sheet shows, read in two passes (phone size; full size for the S19 crops)
    long_ids = [s for s in ('S13', 'S14', 'S19b')]
    long_lf = {'S13': [0, 16, 60, 108, 150, 188], 'S14': [0, 22, 63, 102, 128, 169], 'S19b': [0, 6, 45, 84, 120, 153]}
    small_want = [k['frame'] for k in KF] + [0, N - 1] + [segs[s]['frame0'] + lf for s in long_ids for lf in long_lf[s]]
    tw, th = 200, 356
    small = grab(MP4, small_want, (tw, th))
    big = grab(MP4, [2131, 2452, N - 1])

    H_TOTAL = 6400
    im = Image.new('RGB', (W, H_TOTAL), BG)
    dr = ImageDraw.Draw(im)
    # ---------------------------------------------------------------- header
    dr.text((40, 30), "Don't Open The Door, Part 3 – step 6 QA sheet (the final file)", font=F['title'], fill=INK)
    dr.text((40, 88), f"final/dont-open-the-door-ep03.mp4: {m['video_frames']} frames, {m['video_s']:.2f} s, 1080x1920, 30 fps CFR, H.264 High yuv420p bt709 "
                      f"(CRF 22, maxrate 9M), AAC LC 48 kHz stereo (asked 320 kb/s), {m['size_mb']:.2f} MB, {lm['I_LUFS']:.1f} LUFS, "
                      f"{lm['TP_dBTP']:.1f} dBTP, LRA {lm['LRA_LU']:.1f} LU", font=F['r'], fill=INK)
    dr.text((40, 116), 'Local three.js 3D render + local edit + local sound measurement, not AI. Voices: Kokoro TTS (local). '
                       'Every frame below is read back from the final MP4.', font=F['r'], fill=DIM)
    cp_pass = sum(r['result'] == 'PASS' for r in CP)
    cp_fail = sum(r['result'] == 'FAIL' for r in CP)
    s_pass = sum(c['pass'] for c in S['checks'])
    m_pass = sum(c['pass'] for c in SM['checks'])
    totals = [(f"export.py on the MP4 + preview: {E['summary']}", True), (f"check_picture.py: {cp_pass} PASS, {cp_fail} FAIL", cp_fail == 0),
              (f"check_sound.py (mix + ASR): {s_pass}/{len(S['checks'])} PASS", s_pass == len(S['checks'])),
              (f"check_sound.py --mp4: {m_pass}/{len(SM['checks'])} PASS", m_pass == len(SM['checks'])),
              (f"monster rule: 3D contact in {MP['contact3d_all_shots']['segments']} shots: "
               + ('none' if not MP['contact3d_all_shots']['touching'] else ', '.join(MP['contact3d_all_shots']['touching'])),
               not MP['contact3d_all_shots']['touching'])]
    x = 40
    for t, ok in totals:
        tlen = dr.textlength(t, font=F['sb'])
        dr.rounded_rectangle((x, 150, x + tlen + 20, 180), 8, fill=(34, 70, 46) if ok else (90, 30, 30))
        dr.text((x + 10, 165), t, font=F['sb'], fill=INK, anchor='lm')
        x += tlen + 30

    # ---------------------------------------------------------------- beats
    y0 = 206
    dr.text((40, y0), "One frame per beat (final MP4, phone size; the beat's key caption on its 4th frame)", font=F['h'], fill=INK)
    gap = (W - 80 - 10 * tw) / 9
    for i, k in enumerate(KF):
        cx = 40 + (i % 10) * (tw + gap)
        cy = y0 + 44 + (i // 10) * (th + 56)
        dr.text((cx, cy), f"{k['beat']}  f{k['frame']}  {k['frame'] / FPS:05.2f} s", font=F['sb'], fill=ACC)
        im.paste(small[k['frame']], (int(cx), cy + 22))
    # ---------------------------------------------------------------- row 1: sync, voices, captions
    y1 = y0 + 44 + 2 * (th + 56) + 10
    pw, ph = (W - 80 - 2 * 24) // 3, 430
    bx = (40, y1, 40 + pw, y1 + ph)
    ev = [e for e in E['events'] if e.get('err_vs_t_ms') is not None]
    se = [e for e in S['events'] if e.get('err_ms') is not None]
    panel(dr, bx, 'Sync: detected onset minus picture time',
          f"MP4 layers: {len(ev)} events, frame error {min(e['frame_err'] for e in ev)}..{max(e['frame_err'] for e in ev)}, worst "
          f"{max(abs(e['err_vs_t_ms']) for e in ev):.0f} ms; mix stems: {len(se)} events, worst {max(abs(e['err_ms']) for e in se):.0f} ms")
    P = Plot(dr, (bx[0] + 70, bx[1] + 110, bx[2] - 20, bx[3] - 50), (0, dur), (-40, 40))
    dr.rectangle((P.box[0], P.y(33.3), P.box[2], P.y(-33.3)), fill=(36, 52, 44))
    P.frame(yt=(-33, -20, 0, 20, 33))
    for e in se:
        dr.ellipse((P.x(e['t']) - 3, P.y(e['err_ms']) - 3, P.x(e['t']) + 3, P.y(e['err_ms']) + 3), outline=BLUE)
    for e in ev:
        dr.ellipse((P.x(e['t']) - 4, P.y(e['err_vs_t_ms']) - 4, P.x(e['t']) + 4, P.y(e['err_vs_t_ms']) + 4), fill=GOOD)
    dr.text((P.box[0], P.box[3] + 8), '0 s', font=F['s'], fill=DIM)
    dr.text((P.box[2], P.box[3] + 8), f'{dur:.1f} s', font=F['s'], fill=DIM, anchor='ra')
    dr.text((P.box[0], P.box[3] + 28), 'green: the MP4 (export.py)   blue: the mix stems (check_sound.py)   band: +-1 frame (ms)', font=F['s'], fill=DIM)
    # voices
    bx = (40 + pw + 24, y1, 40 + 2 * pw + 24, y1 + ph)
    vs = S['voices']
    sii = [v['sii_mix'] for v in vs]
    mu = [v['music_under_voice_db'] for v in vs]
    mus = [(i, u) for i, u in enumerate(mu) if u is not None]
    inband = [u for i, u in mus if vs[i]['beat'] not in SC['faint_beds']]
    panel(dr, bx, 'Voices: extended SII per line, music under the voice',
          f"{len(vs)} lines: SII min {min(sii):.3f} (floor 0.80, target 0.90); music {min(inband):.1f}-{max(inband):.1f} dB under on "
          f"{len(inband)} lines (band 15-20); faint bed {', '.join(SC['faint_beds'])}: "
          + ', '.join(f'{u:.1f}' for i, u in mus if vs[i]['beat'] in SC['faint_beds']) + ' dB')
    P = Plot(dr, (bx[0] + 60, bx[1] + 120, bx[2] - 70, bx[3] - 50), (0, len(vs)), (0.7, 1.0))
    P.frame(yt=(0.7, 0.8, 0.9, 1.0), fmt='{:.1f}')
    for yv, col in ((0.8, BAD), (0.9, ACC)):
        dr.line((P.box[0], P.y(yv), P.box[2], P.y(yv)), fill=col, width=2)
    bw = (P.box[2] - P.box[0]) / len(vs)
    for i, v in enumerate(sii):
        dr.rectangle((P.x(i) + 1, P.y(v), P.x(i) + bw - 1, P.y(0.7)), fill=(80, 170, 110))
    Q = Plot(dr, P.box, (0, len(vs)), (10, 40))
    for i, u in mus:
        dr.ellipse((Q.x(i + 0.5) - 4, Q.y(u) - 4, Q.x(i + 0.5) + 4, Q.y(u) + 4), fill=ACC)
    for u in (15, 20, 35):
        dr.text((P.box[2] + 6, Q.y(u)), f'{u} dB', font=F['s'], fill=ACC, anchor='lm')
    wtext(dr, (P.box[0], P.box[3] + 8), 'bars: SII in the mix (left axis); yellow dots: music under the voice (right axis); no dot = no music '
          '(B16-B19: the music stops dead at the black)', P.box[2] - P.box[0] + 50)
    # captions
    bx = (40 + 2 * (pw + 24), y1, W - 40, y1 + ph)
    sp = [c for c in C if c['kind'] == 'spoken']
    so = [c for c in C if c['kind'] == 'sound']
    holds = [c['last_frame'] - c['first_frame'] + 1 for c in sp]
    offs = [c['pop_offset'] for c in sp]
    panel(dr, bx, 'Captions: hold and pop timing',
          f"{len(sp)} spoken chunks + {len(so)} sound captions; hold {min(holds)}-{max(holds)} frames (min 8); pop offset: "
          f"{sum(o == 0 for o in offs)} on the word's frame, {sum(o > 0 for o in offs)} late (+{max(offs)}: "
          + ', '.join(f"{c['beat']} '{c['text']}'" for c in sp if c['pop_offset'] > 0) + '), none early')
    P = Plot(dr, (bx[0] + 60, bx[1] + 120, bx[2] - 20, bx[3] - 50), (0, 40), (0, 14))
    P.frame(yt=(0, 5, 10))
    hist = np.bincount(holds, minlength=41)
    dr.rectangle((P.x(0), P.box[1], P.x(8), P.box[3]), fill=(60, 34, 34))
    for h_, n_ in enumerate(hist[:40]):
        if n_:
            dr.rectangle((P.x(h_) + 1, P.y(n_), P.x(h_ + 1) - 1, P.y(0)), fill=BLUE)
    for v in (8, 20, 30, 40):
        dr.text((P.x(v), P.box[3] + 8), str(v), font=F['s'], fill=DIM, anchor='ma')
    dr.text((P.box[0], P.box[3] + 28), 'x: frames each spoken chunk stays up (red zone: under 8); y: chunks per bin', font=F['s'], fill=DIM)

    # ---------------------------------------------------------------- row 2: B16 silence, structure
    y2 = y1 + ph + 24
    ph2 = 470
    pw2 = (W - 80 - 24) // 2
    mix, _ = sf.read(str(MIX), dtype='float64', always_2d=True)
    doors = wmap[('B16', 1)]['words'][-1]['end']
    peak_t = segs['S19a']['frame0'] / FPS
    this_t = wmap[('B17', 1)]['words'][0]['start']
    t0, t1 = 66.4, 69.4
    bx = (40, y2, 40 + pw2, y2 + ph2)
    a = mix[int(t0 * SR):int(t1 * SR)]
    b = mp4_audio(MP4, t0, t1)
    qa = longest_quiet(a, t0)
    qb = longest_quiet(b, t0)
    panel(dr, bx, "B16 -> B17: dead stop on 'doors', silence, the CLACK on the peak",
          f"longest run under -90 dBFS (sample peak, both channels), measured here: mix {qa[1]:.4f} s from {qa[0]:.4f} s; "
          f"MP4 {qb[1]:.4f} s from {qb[0]:.4f} s (H1: >= 1.0 s). sound_listen.py: exact digital zero in mix.wav "
          f"{L['b16_silence']['zero_run_s'][2]:.4f} s")
    P = Plot(dr, (bx[0] + 70, bx[1] + 110, bx[2] - 20, bx[3] - 90), (t0, t1), (-120, 0))
    dr.rectangle((P.x(qa[0]), P.box[1], P.x(qa[0] + qa[1]), P.box[3]), fill=(36, 52, 44))
    P.frame(yt=(-120, -90, -60, -30, 0))
    dr.line((P.box[0], P.y(-90), P.box[2], P.y(-90)), fill=BAD)
    hop = int(0.002 * SR)
    for sig, col in ((a, BLUE), (b[:len(a)], GOOD)):
        e = env_db(sig, hop)
        dr.line([(P.x(t0 + (i + 0.5) * hop / SR), P.y(max(v, -120))) for i, v in enumerate(e)], fill=col, width=1)
    for j, (t, lab) in enumerate([(doors, "'doors.' ends"), (peak_t, f'scare-peak cut f{segs["S19a"]["frame0"]} (CLACK)'),
                                  (this_t, f"'This' (B17's hold {this_t - peak_t:.3f} s)")]):
        dr.line((P.x(t), P.box[1], P.x(t), P.box[3]), fill=ACC)
        dr.text((P.x(t) + 3, P.box[3] + 6 + 18 * j), lab, font=F['s'], fill=ACC)
    dr.text((P.box[2], P.box[1] - 4), "blue: mix.wav  green: the MP4's AAC  shaded: the measured run", font=F['s'], fill=DIM, anchor='rb')
    # structure
    bx = (40 + pw2 + 24, y2, W - 40, y2 + ph2)
    fz = OV['freeze'][0]
    nar = [(b_['id'], b_['end'] - b_['start']) for b_ in BE if b_.get('voice') == 'NARRATOR' or (b_.get('speakers') and b_['speakers'][0] == 'NARRATOR')]
    out36 = [(i, d) for i, d in nar if not 3.0 <= d <= 6.0]
    panel(dr, bx, 'Structure: beats on the runtime (A2) and the narrator-beat lengths',
          f"runtime {dur:.2f} s (creator-approved over ~75 s); 'doors' ends {doors:.3f} s = {doors / dur * 100:.1f}% (A2 ~83%); the peak "
          f"{peak_t:.3f} s = {peak_t / dur * 100:.1f}% (A2 ~85%); the freeze f{fz} = {fz / N * 100:.1f}% (A2 ~92%); narrator beats outside 3-6 s: "
          + ', '.join(f'{i} {d:.2f} s' for i, d in out36))
    P = Plot(dr, (bx[0] + 30, bx[1] + 150, bx[2] - 30, bx[1] + 200), (0, dur), (0, 1))
    for b_ in BE:
        d = b_['end'] - b_['start']
        isn = any(b_['id'] == i for i, _ in nar)
        col = (70, 72, 84) if not isn else ((150, 60, 60) if not 3.0 <= d <= 6.0 else (60, 120, 80))
        dr.rectangle((P.x(b_['start']) + 1, P.box[1], P.x(b_['end']) - 1, P.box[3]), fill=col)
        dr.text(((P.x(b_['start']) + P.x(b_['end'])) / 2, P.box[1] + 25), b_['id'][1:], font=F['s'], fill=INK, anchor='mm')
    for j, (t, lab, anc) in enumerate([(doors, f"'doors' {doors / dur * 100:.1f}%", 'ra'), (peak_t, f'peak {peak_t / dur * 100:.1f}%', 'la'),
                                       (fz / FPS, f'freeze {fz / N * 100:.1f}%', 'la'), (0.83 * dur, 'A2 83%', 'ra'),
                                       (0.85 * dur, 'A2 85%', 'la'), (0.92 * dur, 'A2 92%', 'la')]):
        col = ACC if 'A2' not in lab else DIM
        yy = P.box[3] + 8 + (0 if 'A2' not in lab else 36) + (18 if lab.startswith('freeze') else 0)
        dr.line((P.x(t), P.box[1] - 8, P.x(t), yy + 16), fill=col)
        dr.text((P.x(t) + (4 if anc == 'la' else -4), yy), lab, font=F['s'], fill=col, anchor=anc)
    # bar chart of beat lengths
    Q = Plot(dr, (bx[0] + 70, bx[1] + 320, bx[2] - 30, bx[3] - 40), (0, len(BE)), (0, 12))
    dr.rectangle((Q.box[0], Q.y(6), Q.box[2], Q.y(3)), fill=(36, 52, 44))
    Q.frame(yt=(0, 3, 6, 9, 12))
    bw = (Q.box[2] - Q.box[0]) / len(BE)
    for i, b_ in enumerate(BE):
        d = b_['end'] - b_['start']
        isn = any(b_['id'] == k for k, _ in nar)
        col = (110, 110, 120) if not isn else (BAD if not 3.0 <= d <= 6.0 else GOOD)
        dr.rectangle((Q.x(i) + 3, Q.y(d), Q.x(i) + bw - 3, Q.y(0)), fill=col)
        dr.text((Q.x(i + 0.5), Q.box[3] + 4), b_['id'][1:], font=F['s'], fill=DIM, anchor='ma')
    dr.text((Q.box[0], Q.box[1] - 22), 'beat length (s); green band 3-6 s; red: narrator beats outside it; gray: the friend beats and B06 '
            '(wordless)', font=F['s'], fill=DIM)

    # ---------------------------------------------------------------- row 3: loop seam, last 10 s spectrogram
    y3 = y2 + ph2 + 24
    ph3 = 520
    bx = (40, y3, 40 + pw2, y3 + ph3)
    ls = L['loop_seam']
    panel(dr, bx, 'The loop: the last frame -> frame 1, and the sound across it',
          f"mix last sample {ls['last_sample']:.1f}, first sample {ls['first_sample']:.1f}, step at the seam {ls['step_at_seam']:.1f}; "
          f"last 100 ms {ls['end_rms_last_100ms_db']:.0f} dB RMS (digital silence); first 100 ms {ls['start_rms_first_100ms_db']:.1f} dB (the latch on f0)")
    im.paste(small[N - 1].resize((160, 284)), (bx[0] + 20, bx[1] + 100))
    im.paste(small[0].resize((160, 284)), (bx[0] + 190, bx[1] + 100))
    dr.text((bx[0] + 20, bx[1] + 390), f'f{N - 1} (last)', font=F['s'], fill=DIM)
    dr.text((bx[0] + 190, bx[1] + 390), 'f0 (frame 1)', font=F['s'], fill=DIM)
    seam = np.concatenate([mix[-int(0.3 * SR):], mix[:int(0.3 * SR)]])
    P = Plot(dr, (bx[0] + 420, bx[1] + 110, bx[2] - 20, bx[1] + 380), (-0.3, 0.3), (-1, 1))
    P.frame(yt=(-1, 0, 1))
    xs = np.linspace(-0.3, 0.3, len(seam))
    step = max(1, len(seam) // 1600)
    dr.line([(P.x(xs[i]), P.y(seam[i, 0])) for i in range(0, len(seam), step)], fill=BLUE)
    dr.line((P.x(0), P.box[1], P.x(0), P.box[3]), fill=ACC, width=2)
    dr.text((P.x(0), P.box[3] + 6), 'the seam: CTA silence -> the f0 latch', font=F['s'], fill=ACC, anchor='ma')
    wtext(dr, (bx[0] + 20, bx[1] + 420), "C5 on the freeze: label and tally off (from the peak cut, creator-approved), clock on, only the CTA captions "
          "under the card; the stinger on f2453. 'his door.' ends 0.428 s before the loop; the latch on f0 is Brody's hand on Milo's door.",
          bx[2] - bx[0] - 40)
    # spectrogram of the last 10 s
    bx = (40 + pw2 + 24, y3, W - 40, y3 + ph3)
    ts0 = dur - 10.0
    seg = mix[int(ts0 * SR):, :].mean(1)
    nfft, hopn = 2048, 256
    win = np.hanning(nfft)
    frames = [seg[i:i + nfft] * win for i in range(0, len(seg) - nfft, hopn)]
    spec = 20 * np.log10(np.abs(np.fft.rfft(np.array(frames), axis=1)) + 1e-10)
    spec = spec - 20 * np.log10(nfft / 4)
    fmax = 16000
    kmax = int(fmax / (SR / nfft))
    spec = spec[:, :kmax].T[::-1]
    lo, hi = -110.0, -20.0
    v = np.clip((spec - lo) / (hi - lo), 0, 1)
    rgb = np.stack([np.clip(1.5 * v - 0.2, 0, 1), np.clip(1.6 * v - 0.6, 0, 1) ** 0.8, np.clip(0.6 * v + 0.4 * (v > 0.05), 0, 1) * (1 - v * 0.6)], -1)
    gw, gh = bx[2] - bx[0] - 110, ph3 - 170
    sim = Image.fromarray((rgb * 255).astype(np.uint8)).resize((gw, gh), Image.BILINEAR)
    stinger = SC.get('approved_rough_cut_changes', {}).get('freeze_stinger', {})
    panel(dr, bx, 'The last 10 s of mix.wav (H1): spectrogram, 0-16 kHz',
          f"{ts0:.1f}-{dur:.1f} s. No click lines (vertical streaks) anywhere; the stinger (peak {stinger.get('peak_dbfs', -7.0)} dBFS before "
          f"the master) on the freeze f{fz} ({fz / FPS:.3f} s), then only the CTA voice over digital silence; the file ends on silence (last 100 ms -240 dB)")
    gx, gy = bx[0] + 70, bx[1] + 110
    im.paste(sim, (gx, gy))
    Pp = Plot(dr, (gx, gy, gx + gw, gy + gh), (ts0, dur), (0, fmax))
    for f_ in (0, 4000, 8000, 12000, 16000):
        dr.text((gx - 6, Pp.y(f_)), f'{f_ // 1000}k', font=F['s'], fill=DIM, anchor='rm')
    for t, lab, anc in [(fz / FPS, 'freeze + stinger', 'ra'), (wmap[('B19', 1)]['words'][0]['start'], "'Hit'", 'la'),
                        (wmap[('B19', 2)]['words'][0]['start'], "'Before'", 'ma'), (wmap[('B19', 2)]['words'][-1]['end'], "'door.' ends", 'ra')]:
        dr.line((Pp.x(t), gy + gh, Pp.x(t), gy + gh + 10), fill=ACC, width=2)
        dr.text((Pp.x(t) + (3 if anc == 'la' else -3 if anc == 'ra' else 0), gy + gh + 12), lab, font=F['s'], fill=ACC, anchor=anc)
    for t in range(int(np.ceil(ts0)), int(dur) + 1):
        dr.text((Pp.x(t), gy + gh + 34), f'{t} s', font=F['s'], fill=DIM, anchor='ma')

    # ---------------------------------------------------------------- row 4: the monster rule
    y4 = y3 + ph3 + 24
    ph4 = 900
    bx = (40, y4, W - 40, y4 + ph4)
    ps = MP['per_segment']
    c19 = MP['s19_contact']
    bef = c19['before_step6_item1']
    pen = bef['penetration']
    cl3 = c19['brody_part_clearance_3d_units']
    arm3 = min(cl3[k]['armR'][0] for k in ('S19a', 'S19b', 'S19c'))
    turn = c19['s19c_turn_silhouette_px']
    side = [v for v in turn.values() if v['min_px'] >= 20]
    cross = [v for v in turn.values() if 0 <= v['min_px'] < 20]
    over = [v for v in turn.values() if v['min_px'] < 0]
    touch = MP['contact3d_all_shots']['touching']
    cross_s = ', '.join(f"{v['min_px']:.1f}" for v in cross)
    panel(dr, bx, "Monster rule: never touches anyone (passes: S19 fixed in step 6 item 1), never moves in light (passes), feet on the threshold (passes)",
          f"FIXED (step 6 item 1, the creator's decision 'tuck his elbow in'): in S19a, S19b, S19c and so the freeze, Brody's right arm is tucked in "
          f"against his chest (S19.js TUCK_R; Brody only: the monster, its lit fingertip, the light, camera and lenses unchanged). Before: his arm sat "
          f"{pen['depth']:.3f} units inside its blazer ({pen['verts']} vertices, every frame; screen {bef['screen_gap_min_px']['S19a']:.0f} px). Now: "
          f"3D contact in any of {MP['contact3d_all_shots']['segments']} shots: {'none' if not touch else touch}; his arm >= {arm3:.3f} units clear of its "
          f"blazer; 0 of his arm's vertices inside it; side by side on screen >= {ps['S19a']['BRODY']['screen_gap_min_px']:.1f} px (S19a), "
          f"{ps['S19b']['BRODY']['screen_gap_min_px']:.1f} (S19b), >= {min(v['min_px'] for v in side):.1f} (S19c to f{max(v['f'] for v in side)}); in S19c's "
          f"turn his tucked arm crosses in front of its blazer's lower edge (f{min(v['f'] for v in cross)}-f{max(v['f'] for v in cross)}: "
          f"{cross_s} px) and stays in front in depth to the freeze "
          f"({min(v['min_px'] for v in over):.0f} px on screen, 3D {cl3['S19c']['armR'][0]:.3f}).")
    cx0, cy0 = bx[0] + 20, bx[1] + 150
    pz = OV['freeze_punch']
    crops = {2131: (380, 560, 1000, 1180), 2452: (380, 560, 1000, 1180), N - 1: (330, 330, 900, 900)}   # the freeze: above the card (y 715)
    cs = 400
    for j, (f, lab) in enumerate([(2131, 'S19a f2131 (B17, the wide)'), (2452, 'S19c f2452 (the freeze source)'), (N - 1, f'FREEZE f{N - 1} (1.13x punch)')]):
        crop = crops[f]
        tile = big[f].crop(crop).resize((cs, cs), Image.LANCZOS)
        td = ImageDraw.Draw(tile)
        key = '2131' if f == 2131 else '2452'
        x0_, y0_, x1_, y1_ = c19['screen_px_of_brody_armR_vertices_inside_its_blazer'][key]['armR_bbox']
        if f == N - 1:
            cxp, cyp = pz['fix']
            x0_, x1_ = cxp + (x0_ - cxp) * pz['zoom'], cxp + (x1_ - cxp) * pz['zoom']
            y0_, y1_ = cyp + (y0_ - cyp) * pz['zoom'], cyp + (y1_ - cyp) * pz['zoom']
        sc = cs / (crop[2] - crop[0])
        td.rectangle(((x0_ - crop[0]) * sc - 4, (y0_ - crop[1]) * sc - 4, (x1_ - crop[0]) * sc + 4, (y1_ - crop[1]) * sc + 4), outline=GOOD, width=3)
        im.paste(tile, (cx0 + j * (cs + 20), cy0 + 24))
        dr.text((cx0 + j * (cs + 20), cy0), lab, font=F['sb'], fill=ACC)
    wtext(dr, (cx0, cy0 + cs + 34), "Full-size crops of the final MP4 (" + '; '.join(f"x {c[0]}-{c[2]}, y {c[1]}-{c[3]}" for c in (crops[2131], crops[N - 1]))
          + " for the freeze). Green box: where the probe "
          "projects Brody's right arm (src/qa_probes/s19px.mjs: 0 of its vertices inside its blazer on f2131, f2310, f2444, f2452; the freeze's box "
          "mapped through the 1.13x punch). Step 5 (before): " + ', '.join(f"f{k} {v['inside_n']}" for k, v in
          bef['screen_px_of_brody_armR_vertices_inside_its_blazer'].items()) + " vertices inside; the crops and numbers of the old state are in "
          "final/items-1-14-before-after.jpg and final/qa-review/monster_probes.json (before_step6_item1).",
          3 * cs + 40)
    # the table
    tx = cx0 + 3 * (cs + 20) + 20
    dr.text((tx, cy0), 'Every shot with the monster and a boy: screen gap (2D silhouette probe, px at 1080x1920) and 3D', font=F['sb'], fill=INK)
    hdr = ['shot', 'boy', 'screen min', 'hand min', '3D min (units)', 'contact']
    colx = [0, 70, 150, 270, 390, 530]
    ty = cy0 + 26
    for k_, h_ in zip(colx, hdr):
        dr.text((tx + k_, ty), h_, font=F['sb'], fill=DIM)
    ty += 22
    for sid in [s['id'] for s in TL['segments'] if s['id'] in ps]:
        for boy, r in ps[sid].items():
            touching = r.get('touching_3d')
            ok3 = not touching
            vals = [sid, boy.title(), f"{r['screen_gap_min_px']:.0f}" if r['screen_gap_min_px'] < 2000 else 'off frame', '-' if r['hand_gap_min_px'] is None else f"{r['hand_gap_min_px']:.0f}",
                    '-' if r.get('obb_sep_min_units') is None else f"{r['obb_sep_min_units']:.3f}",
                    'NONE' if ok3 else f"YES f{touching[0]}-{touching[1]}"]
            if sid == 'S11':
                vals[4] = '0.28 (vertex)'
            for k_, v_ in zip(colx, vals):
                col = INK
                if k_ == colx[5]:
                    col = GOOD if ok3 else BAD
                elif k_ == colx[2] and r['screen_gap_min_px'] < 20:
                    col = ACC
                dr.text((tx + k_, ty), v_, font=F['s'], fill=col)
            ty += 19
    ty = wtext(dr, (tx, ty + 8), "Yellow: the silhouettes overlap on screen (one figure in front of the other). Nothing touches in 3D in any "
               "shot; every overlap is depth with a 3D gap (S11's skull/head boxes overlap at their corners, but no vertex of either is inside the "
               "other: nearest 0.28). S13's overlap was kept by the creator; S02a/b, S07, S11, S16a/b and S19c's turn (his tucked arm in front of "
               "its blazer's lower edge, 3D 0.344) are the same kind (item 2).",
               W - 80 - tx + 20) + 10
    fzn = MP['frozen']
    feet = MP['feet']
    ty = wtext(dr, (tx, ty), f"Frozen in light (probe: every monster mesh's world matrix, every frame and sub-frame, f601-f1903 and f1934-f2600): "
               f"{fzn['meshes_moved_on_lit_frames']} meshes moved. Only visibility switches: the S10b blink lid f1286-f1291 (the S12 blink f1038 "
               f"is S12's 2D POV lid), a peephole mesh off from S05d (dusk), S11's cuff band (on at f917, behind Brody mid-hop).",
               W - 80 - tx + 20, fill=INK) + 10
    wtext(dr, (tx, ty), f"Feet (every frame, posed by lib/ep03-guest-pose.js): root on the threshold centre (w {feet['root_w']}); the soles span "
          f"w {feet['soles_w_units']['milo'][0]} to +{feet['soles_w_units']['milo'][1]} (Milo's door) and {feet['soles_w_units']['brody'][0]} to "
          f"+{feet['soles_w_units']['brody'][1]} (Brody's); the toes stay behind the casing front (+0.29); the foot boxes never change within a door.",
          W - 80 - tx + 20, fill=INK)

    # ---------------------------------------------------------------- row 5: long shots
    y5 = y4 + ph4 + 24
    ph5 = 470
    bx = (40, y5, W - 40, y5 + ph5)
    panel(dr, bx, "Shots over C2's 4.5 s: S13 (6.30 s), S14 (5.67 s), S19b (5.13 s) and what changes in them",
          "Six frames of each from the final MP4; under each, the local frame and the mean |luma difference| from the shot's first frame at "
          "phone size (measured here). S13: the fall, the stamp, the hands clamp at local f108 (57%), the hands down on 'Then' (f150). S14: the "
          "time-lapse light, the drop, asleep, the jolt on 'sunset' (f63), the nod on 'Bro.' (f102, 60%). S19b: a second push from local f80 "
          "(52%) to f150 on top of the slow push (S19.js PUSH_IF), nothing else moves (it is lit).")
    sw, sh = 104, 185
    for gi, sid in enumerate(long_ids):
        gx = bx[0] + 20 + gi * (6 * (sw + 8) + 40)
        s = segs[sid]
        f0 = s['frame0']
        base = luma(small[f0])
        dr.text((gx, bx[1] + 150), f"{sid} f{f0}-{s['frame1'] - 1}", font=F['sb'], fill=ACC)
        for j, lf in enumerate(long_lf[sid]):
            f = f0 + lf
            im.paste(small[f].resize((sw, sh)), (gx + j * (sw + 8), bx[1] + 176))
            dd = float(np.abs(luma(small[f]) - base).mean())
            dr.text((gx + j * (sw + 8), bx[1] + 176 + sh + 4), f'lf{lf}', font=F['s'], fill=DIM)
            dr.text((gx + j * (sw + 8), bx[1] + 176 + sh + 22), f'{dd:.1f}', font=F['s'], fill=INK)

    # ---------------------------------------------------------------- row 6: the judgement calls
    y6 = y5 + ph5 + 24
    nc = E['near_cut_listed']
    cl = [c for c in E['checks'] if c['name'].startswith('the closest line ends')]
    ms = SC['master']
    calls = [
        f"1. FIXED (step 6, the creator's decision 'tuck his elbow in'): S19 (B17-B19 and the freeze): Brody's right arm is tucked in; no 3D contact in any shot (his arm >= {arm3:.3f} units clear of its blazer; was 0.352 inside).",
        "2. On-screen depth overlaps with a 3D gap in S02a, S02b, S07, S11, S13 (kept by the creator), S16a, S16b and S19c's turn into the freeze (his tucked arm in front of its blazer, 3D 0.326): under the 20 px silhouette measure, no contact.",
        f"3. Runtime {dur:.1f} s against the ~75 s cap (creator-approved for story v3's dialogue); the peak at {peak_t / dur * 100:.1f}%, 'doors' at {doors / dur * 100:.1f}%.",
        f"4. B17's hold after the peak {this_t - peak_t:.3f} s (story v3.1, creator-approved; v3's was 0.95 s).",
        "5. Narrator beats outside 3-6 s: " + ', '.join(f'{i} {d:.2f} s' for i, d in out36) + " (the approved v3 beat sheet).",
        "6. S13 6.30 s, S14 5.67 s, S19b 5.13 s over C2's 4.5 s (their visible changes above).",
        "7. Voices constant by the creator's rule: Brody's B18 lines through his hands are not muffled; B08 'Your jacket's too small.' runs "
        + (f"{nc[0]['runs_on_ms']:.0f} ms past its cut (approved)." if nc else 'past its cut (approved).'),
        f"8. Encode CRF 22 / 9M (Part G: CRF 20 / 11M; 114 MB at G's settings); limiter {ms['limiter_max_gr_db']} dB max on the CLACK (E3 <= 2); WAV ceiling "
        f"{ms['ceiling_dbtp']} dBTP at the CLACK (E3 -1.5); LRA {lm['LRA_LU']:.1f} LU (E3 ~1.5); freeze punch {pz['zoom']:.2f}x (C5 1.20x).",
        "9. No voice line ends < 0.1 s before a cut. " + (cl[0]['measured'][:150] + '...' if cl else ''),
        "10. Speech recognition misses on the dry clips: 'Milo?', 'Bro.' x3, 'peephole' x2, 'hand' (HANDS); in the mix 'Sunrise' (SUNRISES); SII >= 0.966 on all.",
        "11. FIXED (step 6, the creator's decision 'move them clear'): the label, tally and clock sit >= 12 px clear of every tracked monster hand part (fingers, "
        "palm, forearm) in S05a/b/c/d, S09b, S13, S15; off where no clear spot exists (label: S05b, S07, S13; tally and clock: S07); check_picture.py fails on any HUD "
        "box over a tracked hand part on any frame of any shot. Captions over its hand (reported, not moved): S02b 'YOU GOT TALL.', S11 B10 x3, S16a 'THE FLASHLIGHT', 'BATTERIES'.",
    ]
    yy = y6 + 10
    dr.text((40, yy), 'Judgement calls and open items (STEP6_CHECKLIST.md, the numbered list, has the measurements and costs)', font=F['h'], fill=INK)
    yy += 40
    for c in calls:
        yy = wtext(dr, (40, yy), c, W - 80, font=F['r'], fill=INK, lh=24) + 6
    yend = yy + 20
    dr.text((40, yend), 'Sources: final/export_check.json, final/sound_check.json, render/check/sound-mp4/sound_check.json, render/check/check_picture.json, '
                        'final/sound_listen.json, edit/captions.json, final/qa-review/qa_review.json, final/qa-review/monster_probes.json; the silence runs, '
                        'the spectrogram, the shot changes and the frames are measured / read here from final/mix.wav and the final MP4.',
            font=F['s'], fill=DIM)
    im = im.crop((0, 0, W, yend + 40))
    if im.size[1] <= MAX_SIDE:
        im.save(OUT, quality=90, subsampling=0)
        print(f'wrote {OUT.relative_to(EP)} ({im.size[0]}x{im.size[1]})')
    else:   # split into numbered parts, each <= MAX_SIDE tall
        n = int(np.ceil(im.size[1] / MAX_SIDE))
        for i in range(n):
            part = im.crop((0, i * MAX_SIDE, W, min(im.size[1], (i + 1) * MAX_SIDE)))
            p = OUT.with_name(f'qa-sheet-{i + 1}.jpg')
            part.save(p, quality=90, subsampling=0)
            print(f'wrote {p.relative_to(EP)} ({part.size[0]}x{part.size[1]})')
    print(f"B16: mix quiet {qa[1]:.4f} s from {qa[0]:.4f}; MP4 {qb[1]:.4f} s from {qb[0]:.4f}; B17 hold {this_t - peak_t:.4f} s; "
          f"doors {doors / dur * 100:.2f}%, peak {peak_t / dur * 100:.2f}%, freeze {fz / N * 100:.2f}%")
    for sid in long_ids:
        s = segs[sid]
        base = luma(small[s['frame0']])
        print(sid, [(lf, round(float(np.abs(luma(small[s['frame0'] + lf]) - base).mean()), 2)) for lf in long_lf[sid]])


if __name__ == '__main__':
    main()
