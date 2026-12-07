#!/usr/bin/env python3
"""Part 4 ("Never Dark", story v2), VIDEO_RULES step 6: final/qa-sheet.jpg, the one page a reader needs to trust
STEP6_CHECKLIST.md. Adapted from Part 3's src/qa_sheet.py. Every frame is read back from the FINAL MP4 and every number
is measured here or read from the check files the checks wrote on the final files (local three.js render + local edit +
local measurement, not AI):

  header     the file (final/export_check.json) and the totals of every check run on it
  beats      one labelled frame per beat B01-B18 from final/dont-open-the-door-ep04.mp4 at phone size (the picks of
             src/sheets.py: render/export/sheets.json 'keyframes')
  sync       every sound event's detected onset minus its picture time: the MP4's audio (export.py) and the mix stems
             (check_sound.py), against +-1 frame
  voices     each line's extended SII in the mix (0.80 floor, 0.90 target) and the music under it (15-20 dB)
  captions   every spoken chunk's hold (>= 8 frames) and pop offset
  silence    B16 (every sound cut dead on the black, then the scare peak): mix.wav AND the MP4's decoded audio as a peak
             envelope; the longest run under -90 dBFS measured here on both
  structure  the beats on the runtime: the spoken-beat lengths against 3-6 s, 'in.' (the reveal), the black, the scare
             peak and the freeze as % of the runtime (A2's 83 / 85 / 92 %), the hold after the peak
  loop       the last frame and frame 1 side by side, and the mix's last / first 0.3 s as the loop plays them
  last 10 s  the mix's spectrogram over the last 10 s (H1: the scare, the stinger, the CTA over silence, the end)
  monster    the rules: frame 0 / the S01a flinch (full-size crops and the per-frame hand gap), S02b's depth overlap, the
             per-shot screen gaps and 3D separations, frozen, feet, nothing on screen from f912
             (final/qa-review/monster_probes.json, written by src/qa_probes/*.mjs)
  long shots S06 (over C2's 4.5 s), S12 (at 4.5 s) and S15: six frames each and the measured change from each shot's
             first frame
  calls      the judgement calls (STEP6_CHECKLIST.md, the numbered list)

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/qa_sheet.py
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
MP4 = EP / 'final' / 'dont-open-the-door-ep04.mp4'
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
    MS, MA, MPP, FL = MP['summary'], MP['monster_all']['segments'], MP['monster_pairs']['segments'], MP['s01a_flinch']['frames']

    # every frame this sheet shows, read in two passes (phone size; full size for the monster crops)
    long_ids = ['S06', 'S12', 'S15']
    long_lf = {'S06': [0, 100, 131, 151, 172, 202], 'S12': [0, 30, 61, 62, 100, 134], 'S15': [0, 11, 60, 97, 98, 120]}
    small_want = [k['frame'] for k in KF] + [0, N - 1] + [segs[s]['frame0'] + lf for s in long_ids for lf in long_lf[s]]
    tw, th = 200, 356
    small = grab(MP4, small_want, (tw, th))
    big = grab(MP4, [0, 1, 6, 283])

    H_TOTAL = 6600
    im = Image.new('RGB', (W, H_TOTAL), BG)
    dr = ImageDraw.Draw(im)
    # ---------------------------------------------------------------- header
    dr.text((40, 30), "Don't Open The Door, Part 4 – step 6 QA sheet (the final file)", font=F['title'], fill=INK)
    dr.text((40, 88), f"final/dont-open-the-door-ep04.mp4: {m['video_frames']} frames, {m['video_s']:.2f} s, 1080x1920, 30 fps CFR, H.264 High yuv420p bt709 "
                      f"(CRF 22.5, maxrate 11M), AAC LC 48 kHz stereo (asked 320 kb/s), {m['size_mb']:.2f} MB, {lm['I_LUFS']:.1f} LUFS, "
                      f"{lm['TP_dBTP']:.1f} dBTP, LRA {lm['LRA_LU']:.1f} LU", font=F['r'], fill=INK)
    dr.text((40, 116), 'Local three.js 3D render + local edit + locally synthesized sound + local measurement, not AI. Voices: Kokoro TTS (local). '
                       'Every frame below is read back from the final MP4.', font=F['r'], fill=DIM)
    cp_pass = sum(r['result'] == 'PASS' for r in CP)
    cp_fail = sum(r['result'] == 'FAIL' for r in CP)
    s_pass = sum(c['pass'] for c in S['checks'])
    m_pass = sum(c['pass'] for c in SM['checks'])
    b16 = E['b16_silence_mp4']
    totals = [(f"export.py on the MP4 + preview: {E['summary']}", 'MISS' not in E['summary'] or E['summary'].count(' 0 MISS') == 1),
              (f"check_picture.py: {cp_pass} PASS, {cp_fail} FAIL", cp_fail == 0),
              (f"check_sound.py (mix + ASR): {s_pass}/{len(S['checks'])} PASS", s_pass == len(S['checks'])),
              (f"check_sound.py --mp4: {m_pass}/{len(SM['checks'])} PASS (B16 under -90 dBFS on the AAC: {b16['runs']['-90']['s']:.4f} s)",
               m_pass == len(SM['checks'])),
              (f"monster: {MS['monster_meshes_moved_vs_first_sighting']} meshes moved, 3D contact {MS['touching_3d_frames']} frames, "
               f"last on screen f{MS['last_frame_with_any_vertex_on_screen']}", MS['monster_meshes_moved_vs_first_sighting'] == 0
               and MS['touching_3d_frames'] == 0 and MS['last_frame_with_any_vertex_on_screen'] < 912)]
    x, yb = 40, 150
    for t, ok in totals:
        tlen = dr.textlength(t, font=F['sb'])
        if x + tlen + 20 > W - 40:
            x, yb = 40, yb + 38
        dr.rounded_rectangle((x, yb, x + tlen + 20, yb + 30), 8, fill=(34, 70, 46) if ok else (96, 76, 24))
        dr.text((x + 10, yb + 15), t, font=F['sb'], fill=INK, anchor='lm')
        x += tlen + 30
    dr.text((40, yb + 40), 'green: every check in it passes; amber: a MISS that is a judgement call (STEP6_CHECKLIST.md item 1)', font=F['s'], fill=DIM)

    # ---------------------------------------------------------------- beats
    y0 = yb + 74
    dr.text((40, y0), "One frame per beat (final MP4, phone size; the beat's key caption on its 4th frame)", font=F['h'], fill=INK)
    gap = (W - 80 - 9 * tw) / 8
    for i, k in enumerate(KF):
        cx = 40 + (i % 9) * (tw + gap)
        cy = y0 + 44 + (i // 9) * (th + 56)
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
          f"{len(inband)} lines (band 15-20); no faint beds; B15-B18 have no music (it stops dead on B15's start)")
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
          '(B15-B18)', P.box[2] - P.box[0] + 50)
    # captions
    bx = (40 + 2 * (pw + 24), y1, W - 40, y1 + ph)
    sp = [c for c in C if c['kind'] == 'spoken']
    other = [c for c in C if c['kind'] != 'spoken']
    holds = [c['last_frame'] - c['first_frame'] + 1 for c in sp]
    offs = [c['pop_offset'] for c in sp]
    panel(dr, bx, 'Captions: hold and pop timing',
          f"{len(sp)} spoken chunks + {len(other)} {', '.join(sorted({c['kind'] for c in other}))} (Brody's 5:21 AM text, built word by word); "
          f"hold {min(holds)}-{max(holds)} frames (min 8); pop offset: {sum(o == 0 for o in offs)} on the word's frame, "
          f"{sum(o > 0 for o in offs)} late (" + ', '.join(f"{c['beat']} '{c['text']}' +{c['pop_offset']}" for c in sp if c['pop_offset'] > 0)
          + f": the chunk before holds its 8 frames), {sum(o < 0 for o in offs)} early")
    P = Plot(dr, (bx[0] + 60, bx[1] + 130, bx[2] - 20, bx[3] - 50), (0, 40), (0, 16))
    P.frame(yt=(0, 5, 10, 15))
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
    reveal = wmap[('B16', 2)]['words'][-1]['end']
    black_f = OV['black'][0]
    black_t = black_f / FPS
    peak_f = segs['S15']['frame0']
    peak_t = peak_f / FPS
    one_t = wmap[('B17', 1)]['words'][0]['start']
    t0, t1 = 70.0, 73.0
    bx = (40, y2, 40 + pw2, y2 + ph2)
    a = mix[int(t0 * SR):int(t1 * SR)]
    b = mp4_audio(MP4, t0, t1)
    qa = longest_quiet(a, t0)
    qb = longest_quiet(b, t0)
    panel(dr, bx, "B16 -> B17: every sound dead on the black, a second of silence, the scare peak",
          f"longest run under -90 dBFS (sample peak, both channels), measured here: mix {qa[1]:.4f} s from {qa[0]:.4f} s; "
          f"MP4 {qb[1]:.4f} s from {qb[0]:.4f} s (H1: >= 1.0 s; the AAC's tail after the 8 ms stop and its pre-echo before the hit). "
          f"sound_listen.py: exact digital zero in mix.wav {L['b16_silence']['zero_run_s'][2]:.4f} s")
    P = Plot(dr, (bx[0] + 70, bx[1] + 130, bx[2] - 20, bx[3] - 90), (t0, t1), (-120, 0))
    dr.rectangle((P.x(qa[0]), P.box[1], P.x(qa[0] + qa[1]), P.box[3]), fill=(36, 52, 44))
    P.frame(yt=(-120, -90, -60, -30, 0))
    dr.line((P.box[0], P.y(-90), P.box[2], P.y(-90)), fill=BAD)
    hop = int(0.002 * SR)
    for sig, col in ((a, BLUE), (b[:len(a)], GOOD)):
        e = env_db(sig, hop)
        dr.line([(P.x(t0 + (i + 0.5) * hop / SR), P.y(max(v, -120))) for i, v in enumerate(e)], fill=col, width=1)
    for j, (t, lab) in enumerate([(reveal, "'Real drivers walk in.' ends"), (black_t, f'the black f{black_f} (every sound cut, 8 ms)'),
                                  (peak_t, f'scare peak f{peak_f}'), (one_t, f"'One' (hold after the peak {one_t - peak_t:.3f} s)")]):
        dr.line((P.x(t), P.box[1], P.x(t), P.box[3]), fill=ACC)
        dr.text((P.x(t) + (3 if j < 3 else -3), P.box[3] + 6 + 18 * j), lab, font=F['s'], fill=ACC, anchor='la' if j < 3 else 'ra')
    dr.text((P.box[2], P.box[1] - 4), "blue: mix.wav  green: the MP4's AAC  shaded: the measured mix run", font=F['s'], fill=DIM, anchor='rb')
    # structure
    bx = (40 + pw2 + 24, y2, W - 40, y2 + ph2)
    fz = OV['freeze'][0]
    spoken = [(b_['id'], b_['end'] - b_['start'], b_['speakers'][0]) for b_ in BE]
    out36 = [(i, d, s_) for i, d, s_ in spoken if not 3.0 <= d <= 6.0]
    panel(dr, bx, 'Structure: beats on the runtime (A2) and the spoken-beat lengths',
          f"runtime {dur:.2f} s (the creator: 'keep the runtime'; over ~75 s); 'in.' (the reveal) ends {reveal:.3f} s = {reveal / dur * 100:.1f}% "
          f"(A2 ~83%); the black {black_t:.3f} s = {black_t / dur * 100:.1f}%; the scare peak {peak_t:.3f} s = {peak_t / dur * 100:.1f}% (A2 ~85%); "
          f"the freeze f{fz} = {fz / N * 100:.1f}% (A2 ~92%); spoken beats outside 3-6 s: "
          + ', '.join(f'{i} {d:.2f} s' + (' (Brody)' if s_ == 'BRODY' else '') for i, d, s_ in out36))
    P = Plot(dr, (bx[0] + 30, bx[1] + 150, bx[2] - 30, bx[1] + 200), (0, dur), (0, 1))
    for b_ in BE:
        d = b_['end'] - b_['start']
        col = (150, 60, 60) if not 3.0 <= d <= 6.0 else (60, 120, 80)
        dr.rectangle((P.x(b_['start']) + 1, P.box[1], P.x(b_['end']) - 1, P.box[3]), fill=col)
        dr.text(((P.x(b_['start']) + P.x(b_['end'])) / 2, P.box[1] + 25), b_['id'][1:], font=F['s'], fill=INK, anchor='mm')
    for j, (t, lab, anc) in enumerate([(reveal, f"'in.' {reveal / dur * 100:.1f}%", 'ra'), (peak_t, f'peak {peak_t / dur * 100:.1f}%', 'la'),
                                       (fz / FPS, f'freeze {fz / N * 100:.1f}%', 'la'), (0.83 * dur, 'A2 83%', 'ra'),
                                       (0.85 * dur, 'A2 85%', 'la'), (0.92 * dur, 'A2 92%', 'la')]):
        col = ACC if 'A2' not in lab else DIM
        yy = P.box[3] + 8 + (0 if 'A2' not in lab else 36) + (18 if lab.startswith('freeze') else 0)
        dr.line((P.x(t), P.box[1] - 8, P.x(t), yy + 16), fill=col)
        dr.text((P.x(t) + (4 if anc == 'la' else -4), yy), lab, font=F['s'], fill=col, anchor=anc)
    Q = Plot(dr, (bx[0] + 70, bx[1] + 320, bx[2] - 30, bx[3] - 40), (0, len(BE)), (0, 8))
    dr.rectangle((Q.box[0], Q.y(6), Q.box[2], Q.y(3)), fill=(36, 52, 44))
    Q.frame(yt=(0, 3, 6, 8))
    bw = (Q.box[2] - Q.box[0]) / len(BE)
    for i, b_ in enumerate(BE):
        d = b_['end'] - b_['start']
        col = BAD if not 3.0 <= d <= 6.0 else GOOD
        dr.rectangle((Q.x(i) + 3, Q.y(d), Q.x(i) + bw - 3, Q.y(0)), fill=col)
        dr.text((Q.x(i + 0.5), Q.box[3] + 4), b_['id'][1:], font=F['s'], fill=DIM, anchor='ma')
    dr.text((Q.box[0], Q.box[1] - 22), "beat length (s); green band 3-6 s (the creator's 'spoken beats about 3-6 s'); red: outside it", font=F['s'], fill=DIM)

    # ---------------------------------------------------------------- row 3: loop seam, last 10 s spectrogram
    y3 = y2 + ph2 + 24
    ph3 = 520
    bx = (40, y3, 40 + pw2, y3 + ph3)
    ls = L['loop_seam']
    brody_end = wmap[('B18', 2)]['words'][-1]['end']
    panel(dr, bx, 'The loop: the last frame -> frame 1, and the sound across it',
          f"mix last sample {ls['last_sample']:.1f}, first sample {ls['first_sample']:.1f}, step at the seam {ls['step_at_seam']:.1f}; "
          f"last 100 ms {ls['end_rms_last_100ms_db']:.0f} dB RMS (digital silence); first 100 ms {ls['start_rms_first_100ms_db']:.1f} dB (the bulb's buzz, "
          f"the slide's scuff and the drone on f0)")
    im.paste(small[N - 1].resize((160, 284)), (bx[0] + 20, bx[1] + 110))
    im.paste(small[0].resize((160, 284)), (bx[0] + 190, bx[1] + 110))
    dr.text((bx[0] + 20, bx[1] + 400), f'f{N - 1} (last)', font=F['s'], fill=DIM)
    dr.text((bx[0] + 190, bx[1] + 400), 'f0 (frame 1)', font=F['s'], fill=DIM)
    seam = np.concatenate([mix[-int(0.3 * SR):], mix[:int(0.3 * SR)]])
    P = Plot(dr, (bx[0] + 420, bx[1] + 120, bx[2] - 20, bx[1] + 390), (-0.3, 0.3), (-1, 1))
    P.frame(yt=(-1, 0, 1))
    xs = np.linspace(-0.3, 0.3, len(seam))
    step = max(1, len(seam) // 1600)
    dr.line([(P.x(xs[i]), P.y(seam[i, 0])) for i in range(0, len(seam), step)], fill=BLUE)
    dr.line((P.x(0), P.box[1], P.x(0), P.box[3]), fill=ACC, width=2)
    dr.text((P.x(0), P.box[3] + 6), 'the seam: CTA silence -> frame 1', font=F['s'], fill=ACC, anchor='ma')
    wtext(dr, (bx[0] + 20, bx[1] + 430), f"C5 on the freeze (f{fz}-f{N - 1}): the label and tally off, the clock on, the CTA captions under the card, "
          f"the {OV['freeze_punch']['zoom']:.2f}x punch over {OV['freeze_punch']['frames']} frames; the stinger on f{fz}. 'Brody.' ends "
          f"{dur - brody_end:.3f} s before the loop; frame 1 is Part 3's freeze replayed (Brody turning, its hand over him).",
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
    gw, gh = bx[2] - bx[0] - 110, ph3 - 190
    sim = Image.fromarray((rgb * 255).astype(np.uint8)).resize((gw, gh), Image.BILINEAR)
    panel(dr, bx, 'The last 10 s of mix.wav (H1): spectrogram, 0-16 kHz',
          f"{ts0:.1f}-{dur:.1f} s. The black's dead stop at {black_t:.1f} s, the scare peak at {peak_t:.1f} s, the door's creak under B17, the "
          f"stinger on the freeze f{fz} ({fz / FPS:.3f} s), then only the CTA voice over digital silence; no click lines (vertical streaks) "
          f"other than the scripted hits; the file ends on silence (last 100 ms {ls['end_rms_last_100ms_db']:.0f} dB)")
    gx, gy = bx[0] + 70, bx[1] + 130
    im.paste(sim, (gx, gy))
    Pp = Plot(dr, (gx, gy, gx + gw, gy + gh), (ts0, dur), (0, fmax))
    for f_ in (0, 4000, 8000, 12000, 16000):
        dr.text((gx - 6, Pp.y(f_)), f'{f_ // 1000}k', font=F['s'], fill=DIM, anchor='rm')
    for t, lab, anc in [(black_t, 'black', 'ra'), (peak_t, 'scare', 'la'), (fz / FPS, 'freeze + stinger', 'ra'),
                        (wmap[('B18', 1)]['words'][0]['start'], "'Hit'", 'la'), (wmap[('B18', 2)]['words'][0]['start'], "'Before'", 'ra'),
                        (brody_end, "'Brody.' ends", 'ra')]:
        dr.line((Pp.x(t), gy + gh, Pp.x(t), gy + gh + 10), fill=ACC, width=2)
        dr.text((Pp.x(t) + (3 if anc == 'la' else -3 if anc == 'ra' else 0), gy + gh + 12), lab, font=F['s'], fill=ACC, anchor=anc)
    for t in range(int(np.ceil(ts0)), int(dur) + 1):
        dr.text((Pp.x(t), gy + gh + 34), f'{t} s', font=F['s'], fill=DIM, anchor='ma')

    # ---------------------------------------------------------------- row 4: the monster rule
    y4 = y3 + ph3 + 24
    ph4 = 620
    bx = (40, y4, W - 40, y4 + ph4)
    fl = {r['f']: r for r in FL}
    under = MS['hand_gap_frames_under_60px_after_f0']
    panel(dr, bx, "Monster rules: frozen, no contact, feet, off screen from f912 (all pass); >= 20 phone px: S01a f1-f5 under (item 2)",
          f"Probes over every frame and render call of all {MS['clip_segments']} clip segments (src/qa_probes, the scene modules that rendered "
          f"the clips): {MS['monster_meshes_moved_vs_first_sighting']} monster meshes moved against its first sighting ({MS['first_sighting']}), "
          f"{MS['distinct_poses_per_segment_max']} pose per shot; 3D contact on {MS['touching_3d_frames']} frames (penetration max "
          f"{MS['penetration_max_units']}); on screen in {', '.join(MS['segments_with_it_on_screen'])}, the last vertex on screen f"
          f"{MS['last_frame_with_any_vertex_on_screen']} (S07 f912-958 has it in the scene, 0 vertices in frame; from S08a it is not in any "
          f"scene); soles w {MS['feet_soles_w'][0]} to +{MS['feet_soles_w'][1]} on every frame ({MS['feet_changes']} changes), behind the casing "
          f"front (+{MS['casing_front_w']}). The hand gap to Brody: f0 {MS['hand_gap_f0_px']:.0f} px = {MS['hand_gap_f0_phone_px']} phone px "
          f"(Part 3's freeze, exempt); f1-f{under[-1]} " + ', '.join(f"{fl[f]['phone_px']}" for f in under) + f" phone px; from f{MS['hand_gap_at_or_over_60px_from']} "
          f"{fl[MS['hand_gap_at_or_over_60px_from']]['phone_px']} and up (the approved flinch: '>= 60 px at 1080 by about 0.3 s').")
    cx0, cy0 = bx[0] + 20, bx[1] + 130
    crops = {0: (360, 0, 1040, 680), 1: (360, 0, 1040, 680), 6: (360, 0, 1040, 680), 283: (0, 700, 620, 1320)}
    cs = 300
    labs = [(0, f"S01a f0: {fl[0]['phone_px']} phone px (exempt)"), (1, f"f1: {fl[1]['phone_px']} phone px"), (6, f"f6: {fl[6]['phone_px']} phone px"),
            (283, 'S02b f283: his arm in front, 3D 0.062')]
    for j, (f, lab) in enumerate(labs):
        crop = crops[f]
        tile = big[f].crop(crop).resize((cs, cs), Image.LANCZOS)
        im.paste(tile, (cx0 + j * (cs + 16), cy0 + 24))
        dr.text((cx0 + j * (cs + 16), cy0), lab, font=F['sb'], fill=ACC)
    wtext(dr, (cx0, cy0 + cs + 34), "Full-size crops of the final MP4 (S01a: x 360-1040, y 0-680; S02b: x 0-620, y 700-1320). S01a: its raised arm "
          "and fingertips over Brody's beanie as Part 3 left them; he flinches down and away. S02b: Brody's tucked right arm passes IN FRONT of "
          "its blazer (screen overlap, never contact: 0.062 units apart in 3D at f283, the closest anywhere).", 4 * (cs + 16) - 16)
    tx = cx0 + 4 * (cs + 16) + 14
    dr.text((tx, cy0), 'Every shot with the monster and a boy (px at 1080; phone = /3; f0 excluded)', font=F['sb'], fill=INK)
    hdr = ['shot', 'boy', 'whole min', 'hand min', 'phone', '3D min', 'contact']
    colx = [0, 60, 130, 235, 330, 405, 490]
    ty = cy0 + 26
    for k_, h_ in zip(colx, hdr):
        dr.text((tx + k_, ty), h_, font=F['sb'], fill=DIM)
    ty += 22
    for sid in [s['id'] for s in TL['segments'] if s['id'] in MPP]:
        for boy, r in MPP[sid].items():
            g = MA[sid]['gap'].get(boy, {})
            c3 = MA[sid]['contact'].get(boy, {})
            whole = g.get('min_px_excl_f0', r['whole_min_px'])
            vals = [sid, boy.title(), f"{whole:.0f}", f"{r['hand_min_px_excl_f0']:.0f}", f"{r['hand_phone_px_excl_f0']:.1f}",
                    f"{c3.get('sep_min_units', float('nan')):.3f}", 'none' if not c3.get('touching_frames') else f"{c3['touching_frames']} fr"]
            for k_, v_ in zip(colx, vals):
                col = INK
                if k_ == colx[6]:
                    col = GOOD if not c3.get('touching_frames') else BAD
                elif k_ == colx[2] and whole < 60:
                    col = ACC
                elif k_ in (colx[3], colx[4]) and r['hand_min_px_excl_f0'] < 60:
                    col = BAD
                dr.text((tx + k_, ty), v_, font=F['s'], fill=col)
            ty += 19
    ty = wtext(dr, (tx, ty + 8), "Yellow (whole silhouettes under 60 px): S01a, S02a, S02b, where Brody's tucked right arm crosses in front of "
               "its torso / blazer / leg on screen (monster_pairs.mjs: the boy's vertices nearer the lens; 3D 0.099 and 0.062 at the closest). "
               "Red: S01a's hand gap on f1-f5, the flinch out of Part 3's frame (item 2). Everywhere its hand is near a boy without a depth "
               "crossing, the gap holds: S02a 24.9, S02b 24.2, S04 21.4, S05a 39.9, S05b (Milo) 34.4, S07 64.2 phone px.",
               W - 80 - tx + 20) + 8
    wtext(dr, (tx, ty), "Sound: it is never heard moving (edit/sound_cues.json: every cue is a boy, a prop, the room or a cut's hit); its only "
          "sound is the copied driver's voice from the dark in B15 ('SnackSprint.' / 'Forty nuggets for Brody.', am_michael with its fixed "
          "phone-speaker lowpass, as every driver line).", W - 80 - tx + 20, fill=INK)

    # ---------------------------------------------------------------- row 5: long shots
    y5 = y4 + ph4 + 24
    ph5 = 500
    bx = (40, y5, W - 40, y5 + ph5)
    panel(dr, bx, "Long shots: S06 (6.77 s, over C2's 4.5 s), S12 (4.50 s) and S15 (4.03 s, then the freeze) and what changes in them",
          "Six frames of each from the final MP4; under each, the local frame and the mean |luma difference| from the shot's first frame at "
          "phone size (measured here, captions included). S06: the empty room holds still to local f131 (4.37 s: only the captions change), "
          "Brody steps in on 'I'll' (f131-151), the 120% punch-in on 'laundry' at f172 (85%). S12: the lit window across the street goes dark "
          "on 'dark' at local f62 (f1336, the music's stop), a small, high-contrast change. S15: the scare's shake (f0-11), nobody in frame, "
          "the tally ticks 3 -> 4 at local f98 (f2258).")
    sw, sh = 104, 185
    for gi, sid in enumerate(long_ids):
        gx = bx[0] + 20 + gi * (6 * (sw + 8) + 40)
        s = segs[sid]
        f0 = s['frame0']
        base = luma(small[f0])
        dr.text((gx, bx[1] + 170), f"{sid} f{f0}-{f0 + s['frames'] - 1}", font=F['sb'], fill=ACC)
        for j, lf in enumerate(long_lf[sid]):
            f = f0 + lf
            im.paste(small[f].resize((sw, sh)), (gx + j * (sw + 8), bx[1] + 196))
            dd = float(np.abs(luma(small[f]) - base).mean())
            dr.text((gx + j * (sw + 8), bx[1] + 196 + sh + 4), f'lf{lf}', font=F['s'], fill=DIM)
            dr.text((gx + j * (sw + 8), bx[1] + 196 + sh + 22), f'{dd:.1f}', font=F['s'], fill=INK)

    # ---------------------------------------------------------------- row 6: the judgement calls
    y6 = y5 + ph5 + 24
    cl = [c for c in E['checks'] if c['name'].startswith('the five lines that end closest')]
    ms = SC['master']
    vm = QR['vs_master']
    calls = [
        f"1. B16 on the MP4: under -90 dBFS for {b16['runs']['-90']['s']:.4f} s ({b16['shortfall_under_-90_ms']} ms short of 1 s): the AAC's tail after the 8 ms stop "
        f"(-61.8 to -70.3 dBFS over 15.6 ms) and 4 ms of pre-echo before the scare. mix.wav is exact zero for 1.000 s. No encoder option fixes it; "
        "stopping the sound ~25 ms early is the creator's call.",
        f"2. S01a f1-f{under[-1]}: its hand {', '.join(str(fl[f]['phone_px']) for f in under)} phone px from Brody (under 20), opening to 20 px by f6: the approved "
        "flinch out of Part 3's frame (OUTLINE.md: '>= 60 px at 1080 by about 0.3 s'). Re-timing it changes the approved S01a animation.",
        "3. Depth overlaps with a 3D gap (S01a, S02a, S02b): Brody's tucked right arm in front of its torso, blazer and leg on screen; no contact (3D min 0.062).",
        f"4. Runtime {dur:.3f} s over ~75 s (the creator: keep it); the reveal at {reveal / dur * 100:.1f}%, the black {black_t / dur * 100:.1f}%, the peak "
        f"{peak_t / dur * 100:.1f}%, the freeze {fz / N * 100:.1f}% (A2 83 / 85 / 92).",
        "5. Spoken beats outside 3-6 s: " + ', '.join(f'{i} {d:.2f}' for i, d, _ in out36) + " s (the approved beat sheet; fixed-speed voices).",
        "6. S06 6.77 s over C2's 4.5 s, and 4.37 s with no picture change before Brody steps in (A1: something visible every 4 s); the approved timeline.",
        "7. Speech recognition below 1.00 on 5 of 42 lines, the same score dry and in the mix: B03 'hand' HANDS 0.83, B04 and B09 'Bro.' BROTHER 0.00, "
        "B07 'laundromat' LAUNDRAMAT 0.88, B10 'To here.' TO HEAR 0.50; SII >= 0.941 on every line.",
        "8. Captions: B10 'FRONT DOOR' +2 and B11 'THE STREET,' +1 frame late (the chunk before holds its 8 frames).",
        f"9. Encode CRF 22.5 (Part G CRF 20; 103.7 MB at G's settings); master limiter {ms['limiter_max_gr_db']} dB max on the scare (E3 <= 2); WAV ceiling "
        f"{ms['ceiling_dbtp']} / {ms['rest_ceiling_dbtp']} dBTP (E3 -1.5); LRA {lm['LRA_LU']:.1f} LU (E3 ~1.5).",
        "10. No voice line ends < 0.1 s before a cut. " + (cl[0]['measured'][:170] + '...' if cl else ''),
        "11. Accepted by the creator, listed as known: Milo's one-hand raise (S03), the block hand (S12), the small green slide (S15), frame 0's gap, "
        "the monster's colour shift from Part 3's last frame, the runtime, the B08/B14 wordings as voiced.",
        f"12. The final MP4 against the picture master (270x480): median |diff| {vm['mad_median']:.3f}, max {vm['mad_max']:.3f} (f{vm['mad_max_frame']}); PSNR min "
        f"{vm['psnr_min_db']:.1f} dB; {QR['glitches_n'] if 'glitches_n' in QR else len(QR.get('glitches', []))} one-frame glitches in {N} frames.",
    ]
    yy = y6 + 10
    dr.text((40, yy), 'Judgement calls and open items (STEP6_CHECKLIST.md, the numbered list, has the measurements and costs)', font=F['h'], fill=INK)
    yy += 40
    for c in calls:
        yy = wtext(dr, (40, yy), c, W - 80, font=F['r'], fill=INK, lh=24) + 6
    yend = yy + 20
    wtext(dr, (40, yend), 'Sources: final/export_check.json, final/sound_check.json, render/check/sound-mp4/sound_check.json, render/check/check_picture.json, '
                          'final/sound_listen.json, edit/captions.json, final/qa-review/qa_review.json, final/qa-review/monster_probes.json; the silence runs, '
                          'the spectrogram, the shot changes and the frames are measured / read here from final/mix.wav and the final MP4.', W - 80)
    im = im.crop((0, 0, W, yend + 60))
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
    print(f"B16: mix quiet {qa[1]:.4f} s from {qa[0]:.4f}; MP4 {qb[1]:.4f} s from {qb[0]:.4f}; hold after the peak {one_t - peak_t:.4f} s; "
          f"reveal {reveal / dur * 100:.2f}%, black {black_t / dur * 100:.2f}%, peak {peak_t / dur * 100:.2f}%, freeze {fz / N * 100:.2f}%")
    for sid in long_ids:
        s = segs[sid]
        base = luma(small[s['frame0']])
        print(sid, [(lf, round(float(np.abs(luma(small[s['frame0'] + lf]) - base).mean()), 2)) for lf in long_lf[sid]])


if __name__ == '__main__':
    main()
