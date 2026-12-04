#!/usr/bin/env python3
"""Part 2 ("Your Own Voice", story v2), VIDEO_RULES step 6: final/qa-sheet.jpg, the one page a reader needs to trust
STEP6_CHECKLIST.md. Every frame is read back from the FINAL MP4 and every sound number is measured here or read from
the check files the checks wrote on the final files (local three.js render + local edit + local measurement, not AI):

  header     the file (ffprobe via final/export_check.json) and the totals of every check run on it
  beats      one labelled frame per beat B01-B20 from final/dont-open-the-door-ep02.mp4 at phone size (the picks of
             src/sheets.py: render/export/sheets.json 'keyframes')
  sync       every sound event's detected onset in its layer of the MP4's audio minus its picture time (export.py),
             and every event on the mix stems (check_sound.py), against +-1 frame
  voices     each line's extended SII in the mix (0.80 floor, 0.90 target) and the music under it (15-20 dB)
  captions   every spoken chunk's hold (>= 8 frames) and pop offset (0 = on its first word's frame)
  silence    B14 (the phone dies) and B17's hold: the mix AND the MP4's decoded audio as a peak envelope, the longest
             run under -90 dBFS measured here on both
  crush      B17's crush ramp f1745-f1776 (C4), a judgement call: export.py's factor (the luma ratio to the step-4
             preview outside the overlay boxes, over the shot's own ratio on f1735-f1744) on the final MP4 AND, by the
             same method, on the picture master render/picture.mp4; and the encode's own luma drift (the final MP4's
             mean luma over the master's on every dark frame), all measured here
  loop       the last frame and frame 1 side by side, and the mix's last / first 0.3 s as the loop plays them

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/qa_sheet.py
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[2]
MP4 = EP / 'final' / 'dont-open-the-door-ep02.mp4'
MIX = EP / 'final' / 'mix.wav'
OUT = EP / 'final' / 'qa-sheet.jpg'
FPS, SR = 30, 48000
FD = '/usr/share/fonts/opentype/inter/'
F = {k: ImageFont.truetype(FD + v, s) for k, (v, s) in {
    'title': ('Inter-Black.otf', 44), 'h': ('Inter-ExtraBold.otf', 26), 'b': ('Inter-Bold.otf', 19), 'r': ('Inter-Regular.otf', 18),
    's': ('Inter-Regular.otf', 15), 'sb': ('Inter-Bold.otf', 15)}.items()}
BG, PANEL, INK, DIM = (18, 19, 24), (30, 32, 40), (235, 236, 240), (150, 154, 168)
GOOD, BAD, ACC, BAND = (90, 220, 120), (255, 80, 80), (255, 214, 60), (60, 120, 90)
W = 2160


def jload(p):
    return json.loads(Path(p).read_text())


def frames_at(path, want, size):
    """The frames in `want` (frame numbers) of a video, scaled to size, read in one pass."""
    w, h = size
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(path), '-vf', f'scale={w}:{h}:flags=area',
                         '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 22)
    out, n, need = {}, 0, set(want)
    while need:
        raw = p.stdout.read(w * h * 3)
        if len(raw) < w * h * 3:
            break
        if n in need:
            out[n] = Image.frombytes('RGB', (w, h), raw)
            need.discard(n)
        n += 1
    p.kill()
    return out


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


def crush_factors():
    """export.py's C4 measurement on the final MP4 and on the picture master, plus the encode's luma drift on dark frames."""
    sys.path.insert(0, str(EP / 'src'))
    import export as X
    gp = X.read_small(X.REF_PREVIEW)
    mask, pic = X.overlay_masks()
    keep = ~mask
    crush = {int(f): k for f, k in pic['crush']['factor'].items()}
    c0 = min(crush)
    out, mean = {}, {}
    for name, path in (('final', MP4), ('master', X.PIC)):
        gx = X.read_small(path)
        mean[name] = gx.mean((1, 2))

        def ratio(fi):
            return float(gx[fi][keep[fi]].mean() / max(gp[fi][keep[fi]].mean(), 1e-9))
        base = float(np.median([ratio(f) for f in range(c0 - 10, c0)]))
        out[name] = {'base': base, 'rows': {fi: (kf, ratio(fi) / base) for fi, kf in sorted(crush.items())}}
        del gx
    mf, mm = mean['final'], mean['master']
    dark = [i for i in range(len(mm)) if 8 < mm[i] < 40]
    out['noise'] = {'frames': dark, 'ratios': mf[dark] / mm[dark], 'at': {f: float(mf[f] / mm[f]) for f in (1747, 1748)}}
    return out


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
    for i, ln in enumerate(wrap(dr, text, width, font)):
        dr.text((x, y + i * lh), ln, font=font, fill=fill)
    return y + (i + 1) * lh


def panel(dr, box, title, sub=None):
    dr.rounded_rectangle(box, 10, fill=PANEL)
    dr.text((box[0] + 16, box[1] + 12), title, font=F['h'], fill=INK)
    if sub:
        return wtext(dr, (box[0] + 16, box[1] + 44), sub, box[2] - box[0] - 32)
    return box[1] + 44


def main():
    E = jload(EP / 'final' / 'export_check.json')
    S = jload(EP / 'final' / 'sound_check.json')
    L = jload(EP / 'final' / 'sound_listen.json')
    C = jload(EP / 'edit' / 'captions.json')['captions']
    TL = jload(EP / 'edit' / 'timeline.json')
    KF = jload(EP / 'render' / 'export' / 'sheets.json')['keyframes']
    WT = jload(EP / 'audio' / 'word_times.json')['lines']
    CP = jload(EP / 'render' / 'check' / 'check_picture.json')
    SM = jload(EP / 'render' / 'check' / 'sound-mp4' / 'sound_check.json')
    m, lm = E['master'], E['loudness_master']

    H_TOTAL = 3020
    im = Image.new('RGB', (W, H_TOTAL), BG)
    dr = ImageDraw.Draw(im)
    # ---------------------------------------------------------------- header
    dr.text((40, 30), "Don't Open The Door, Part 2 – step 6 QA sheet (the final file)", font=F['title'], fill=INK)
    dr.text((40, 88), f"final/dont-open-the-door-ep02.mp4: {m['video_frames']} frames, {m['video_s']:.2f} s, 1080x1920, 30 fps CFR, H.264 High yuv420p bt709, "
                      f"AAC LC 48 kHz stereo (asked 320 kb/s), {m['size_mb']:.2f} MB, {lm['I_LUFS']:.1f} LUFS, {lm['TP_dBTP']:.1f} dBTP, LRA {lm['LRA_LU']:.1f} LU",
            font=F['r'], fill=INK)
    dr.text((40, 116), 'Local three.js 3D render + local edit + local sound measurement, not AI. Voices: Kokoro TTS (local). '
                       'Every frame below is read back from the final MP4.', font=F['r'], fill=DIM)
    sm = E['summary'] if isinstance(E['summary'], str) else str(E['summary'])
    cp_pass = sum(r['result'] == 'PASS' for r in CP)
    cp_fail = sum(r['result'] == 'FAIL' for r in CP)
    s_pass = sum(c['pass'] for c in S['checks'])
    m_pass = sum(c['pass'] for c in SM['checks'])
    totals = [f"export.py on the MP4 + preview: {sm} (the FAIL: B17's crush, below)", f"check_picture.py: {cp_pass} PASS, {cp_fail} FAIL",
              f"check_sound.py (mix + ASR): {s_pass}/{len(S['checks'])} PASS", f"check_sound.py --mp4: {m_pass}/{len(SM['checks'])} PASS"]
    x = 40
    for t in totals:
        ok = ('0 FAIL' in t) or ('/' in t and t.split(': ')[-1].split('/')[0] == t.split('/')[-1].split(' ')[0])
        dr.rounded_rectangle((x, 148, x + dr.textlength(t, font=F['b']) + 24, 182), 8, fill=(34, 70, 46) if ok else (90, 30, 30))
        dr.text((x + 12, 165), t, font=F['b'], fill=INK, anchor='lm')
        x += dr.textlength(t, font=F['b']) + 40

    # ---------------------------------------------------------------- beats
    y0 = 206
    dr.text((40, y0), 'One frame per beat (final MP4, phone size; the beat\'s key caption on its 4th frame)', font=F['h'], fill=INK)
    tw, th = 200, 356
    fr = frames_at(MP4, [k['frame'] for k in KF] + [0, TL['frames'] - 1] + list(range(1743, 1753)), (tw, th))
    gap = (W - 80 - 10 * tw) / 9
    for i, k in enumerate(KF):
        cx = 40 + (i % 10) * (tw + gap)
        cy = y0 + 44 + (i // 10) * (th + 56)
        dr.text((cx, cy), f"{k['beat']}  f{k['frame']}  {k['frame'] / FPS:05.2f} s", font=F['sb'], fill=ACC)
        im.paste(fr[k['frame']], (int(cx), cy + 22))
    # ---------------------------------------------------------------- panels row 1: sync, voices, captions
    y1 = y0 + 44 + 2 * (th + 56) + 10
    pw, ph = (W - 80 - 2 * 24) // 3, 420
    # sync
    bx = (40, y1, 40 + pw, y1 + ph)
    ev = [e for e in E['events'] if e.get('err_vs_t_ms') is not None]
    se = [e for e in S['events'] if e.get('err_ms') is not None]
    panel(dr, bx, 'Sync: detected onset minus picture time',
          f"MP4 layers: {len(ev)} events, frame error {min(e['frame_err'] for e in ev)}..{max(e['frame_err'] for e in ev)}; mix stems: {len(se)} events, worst {max(abs(e['err_ms']) for e in se):.0f} ms")
    P = Plot(dr, (bx[0] + 70, bx[1] + 100, bx[2] - 20, bx[3] - 50), (0, 74.4), (-40, 40))
    dr.rectangle((P.box[0], P.y(33.3), P.box[2], P.y(-33.3)), fill=(36, 52, 44))
    P.frame(yt=(-33, -20, 0, 20, 33), fmt='{:g}')
    for e in se:
        dr.ellipse((P.x(e['t']) - 3, P.y(e['err_ms']) - 3, P.x(e['t']) + 3, P.y(e['err_ms']) + 3), outline=(120, 170, 255))
    for e in ev:
        dr.ellipse((P.x(e['t']) - 4, P.y(e['err_vs_t_ms']) - 4, P.x(e['t']) + 4, P.y(e['err_vs_t_ms']) + 4), fill=GOOD)
    dr.text((P.box[0], P.box[3] + 8), '0 s', font=F['s'], fill=DIM)
    dr.text((P.box[2], P.box[3] + 8), '74.4 s', font=F['s'], fill=DIM, anchor='ra')
    dr.text((P.box[0], P.box[3] + 28), 'green: the MP4 (export.py)   blue: the mix stems (check_sound.py)   band: +-1 frame', font=F['s'], fill=DIM)
    # voices
    bx = (40 + pw + 24, y1, 40 + 2 * pw + 24, y1 + ph)
    vs = S['voices']
    sii = [v['sii_mix'] for v in vs]
    mu = [v['music_under_voice_db'] for v in vs]
    mus = [u for u in mu if u is not None]
    panel(dr, bx, 'Voices: extended SII per line, music under the voice',
          f"{len(vs)} lines: SII min {min(sii):.3f} (floor 0.80, target 0.90); music {min(mus):.1f}-{max(mus):.1f} dB under on {len(mus)} lines (band 15-20)")
    P = Plot(dr, (bx[0] + 60, bx[1] + 100, bx[2] - 70, bx[3] - 50), (0, len(vs)), (0.7, 1.0))
    P.frame(yt=(0.7, 0.8, 0.9, 1.0), fmt='{:.1f}')
    for yv, col in ((0.8, BAD), (0.9, ACC)):
        dr.line((P.box[0], P.y(yv), P.box[2], P.y(yv)), fill=col, width=2)
    bw = (P.box[2] - P.box[0]) / len(vs)
    for i, v in enumerate(sii):
        dr.rectangle((P.x(i) + 2, P.y(v), P.x(i) + bw - 2, P.y(0.7)), fill=(80, 170, 110))
    Q = Plot(dr, P.box, (0, len(vs)), (10, 25))
    for i, u in enumerate(mu):
        if u is not None:
            dr.ellipse((Q.x(i + 0.5) - 4, Q.y(u) - 4, Q.x(i + 0.5) + 4, Q.y(u) + 4), fill=ACC)
    for u in (15, 20):
        dr.text((P.box[2] + 6, Q.y(u)), f'{u} dB', font=F['s'], fill=ACC, anchor='lm')
    wtext(dr, (P.box[0], P.box[3] + 8), 'bars: SII in the mix (left axis); yellow dots: music under the voice (right axis); no dot = no music (B14-B20)',
          P.box[2] - P.box[0] + 50)
    # captions
    bx = (40 + 2 * (pw + 24), y1, W - 40, y1 + ph)
    sp = [c for c in C if c['kind'] == 'spoken']
    so = [c for c in C if c['kind'] == 'sound']
    holds = [c['last_frame'] - c['first_frame'] + 1 for c in sp]
    offs = [c['pop_offset'] for c in sp]
    panel(dr, bx, 'Captions: hold and pop timing',
          f"{len(sp)} spoken chunks + {len(so)} sound captions; hold {min(holds)}-{max(holds)} frames (min 8); pop offset: "
          f"{sum(o == 0 for o in offs)} on the word's frame, {sum(o > 0 for o in offs)} late (+{max(offs)})")
    P = Plot(dr, (bx[0] + 60, bx[1] + 100, bx[2] - 20, bx[3] - 50), (0, 42), (0, 14))
    P.frame(yt=(0, 5, 10), fmt='{:g}')
    hist = np.bincount(holds, minlength=43)
    dr.rectangle((P.x(0), P.box[1], P.x(8), P.box[3]), fill=(60, 34, 34))
    for h_, n_ in enumerate(hist[:42]):
        if n_:
            dr.rectangle((P.x(h_) + 1, P.y(n_), P.x(h_ + 1) - 1, P.y(0)), fill=(120, 170, 255))
    for v in (8, 20, 30, 40):
        dr.text((P.x(v), P.box[3] + 8), str(v), font=F['s'], fill=DIM, anchor='ma')
    dr.text((P.box[0], P.box[3] + 28), 'x: frames each spoken chunk stays up (red zone: under 8); y: chunks per bin', font=F['s'], fill=DIM)

    # ---------------------------------------------------------------- panels row 2: B14 silence, B17 hold
    y2 = y1 + ph + 24
    ph2 = 440
    pw2 = (W - 80 - 24) // 2
    wmap = {(w['beat'], w['sentence']): w for w in WT}
    now_t = wmap[('B14', 1)]['words'][0]['start']
    so_t = wmap[('B14', 2)]['words'][0]['start']
    mv_end = wmap[('B14', 1)]['words'][-1]['end']
    mix, _ = sf.read(str(MIX), dtype='float64', always_2d=True)
    rows = []
    for k, (t0, t1, title, marks) in enumerate([
            (45.3, 48.6, "B14: the phone dies, 1.0 s of digital silence, then 'Now it can move.'",
             [(45.7667, 'cut to BLACK (phone dies)'), (45.8667, 'fall-off ends'), (now_t, "'Now'"), (mv_end, "'move.' ends"),
              (48.1667, 'cut f1445'), (so_t, "'So'")]),
            (57.6, 59.6, "B17's hold, then B18's first knock (the silence before the biggest scare)",
             [(58.14, "'is.' ends"), (59.2333, 'knock-1')])]):
        bx = (40 + k * (pw2 + 24), y2, 40 + k * (pw2 + 24) + pw2, y2 + ph2)
        a = mix[int(t0 * SR):int(t1 * SR)]
        b = mp4_audio(MP4, t0, t1)
        qa = longest_quiet(a, t0)
        qb = longest_quiet(b, t0)
        rows.append({'window': title, 'mix_quiet': qa, 'mp4_quiet': qb})
        panel(dr, bx, title, f"longest run under -90 dBFS (sample peak, both channels): mix {qa[1]:.4f} s from {qa[0]:.4f} s; "
                             f"MP4 {qb[1]:.4f} s from {qb[0]:.4f} s (rule: >= 1.0 s)")
        P = Plot(dr, (bx[0] + 70, bx[1] + 84, bx[2] - 20, bx[3] - 80), (t0, t1), (-120, 0))
        dr.rectangle((P.x(qa[0]), P.box[1], P.x(qa[0] + qa[1]), P.box[3]), fill=(36, 52, 44))
        P.frame(yt=(-120, -90, -60, -30, 0), fmt='{:g}')
        dr.line((P.box[0], P.y(-90), P.box[2], P.y(-90)), fill=BAD)
        hop = int(0.002 * SR)
        for sig, col in ((a, (120, 170, 255)), (b[:len(a)], GOOD)):
            e = env_db(sig, hop)
            pts = [(P.x(t0 + (i + 0.5) * hop / SR), P.y(max(v, -120))) for i, v in enumerate(e)]
            dr.line(pts, fill=col, width=1)
        for j, (t, lab) in enumerate(marks):
            dr.line((P.x(t), P.box[1], P.x(t), P.box[3]), fill=ACC)
            dr.text((P.x(t) + 3, P.box[3] + 6 + 18 * (j % 3)), lab, font=F['s'], fill=ACC)
        dr.text((P.box[0], P.box[1] - 4), 'dBFS', font=F['s'], fill=DIM, anchor='rb')
        dr.text((P.box[2], P.box[1] - 4), 'blue: mix.wav  green: the MP4\'s AAC  shaded: the measured run', font=F['s'], fill=DIM, anchor='rb')

    # ---------------------------------------------------------------- panels row 3: crush (judgement call), loop seam
    y3 = y2 + ph2 + 24
    ph3 = 700
    bx = (40, y3, 40 + pw2, y3 + ph3)
    CF = crush_factors()
    fin = {r['frame']: r for r in E['picture']['crush']}
    dev_f = {f: CF['final']['rows'][f][1] - CF['final']['rows'][f][0] for f in fin}
    dev_m = {f: CF['master']['rows'][f][1] - CF['master']['rows'][f][0] for f in fin}
    over = [f for f in fin if abs(fin[f]['factor_measured'] - fin[f]['factor']) > 0.02]
    worst_e = max(abs(r['factor_measured'] - r['factor']) for r in fin.values())
    worst_m = max(abs(v) for v in dev_m.values())
    nz = CF['noise']
    rat = nz['ratios']
    ysub = panel(dr, bx, "Judgement call: B17's crush ramp (C4) through the H.264 encode",
                 f"export check on the final MP4: worst |measured - edit's factor| {worst_e:.4f} on " + '/'.join(f'f{f}' for f in over)
                 + f" (tolerance 0.02: FAIL). The master render/picture.mp4, same method: worst {worst_m:.4f} (pass). Tried: an x264 zone "
                 "f1745-f1750 at CRF 15 -> f1747 0.8987, f1748 0.8555 (no better: these are near-skip 2-9 KB frames under maxrate 10M); "
                 "reverted, so the file is the one approved.")
    ramp = list(range(1745, 1757))
    py0 = ysub + 22
    P = Plot(dr, (bx[0] + 70, py0, bx[0] + 500, py0 + 230), (ramp[0] - 0.5, ramp[-1] + 0.5), (0.72, 1.0))
    band = [(P.x(f), P.y(fin[f]['factor'] + 0.02)) for f in ramp] + [(P.x(f), P.y(fin[f]['factor'] - 0.02)) for f in ramp[::-1]]
    dr.polygon(band, fill=(36, 52, 44))
    P.frame(yt=(0.75, 0.8, 0.85, 0.9, 0.95, 1.0), fmt='{:.2f}')
    dr.line([(P.x(f), P.y(fin[f]['factor'])) for f in ramp], fill=INK, width=2)
    for f in ramp:
        vm = CF['master']['rows'][f][1]
        ve = fin[f]['factor_measured']
        dr.ellipse((P.x(f) - 9, P.y(vm) - 4, P.x(f) - 1, P.y(vm) + 4), fill=GOOD)
        dr.ellipse((P.x(f) + 1, P.y(ve) - 4, P.x(f) + 9, P.y(ve) + 4), fill=BAD if f in over else ACC)
        if f % 2 == 1:
            dr.text((P.x(f), P.box[3] + 6), f'f{f}', font=F['s'], fill=DIM, anchor='ma')
    wtext(dr, (P.box[0], P.box[3] + 28), "white: the edit's factor (to 75% over 6 frames, held to f1776), band +-0.02; green: the master; "
          "yellow / red: the final MP4 (export.py)", 440)
    # the encode's own drift on dark frames
    Q = Plot(dr, (bx[0] + 580, py0, bx[2] - 24, py0 + 230), (0.985, 1.035), (0, 1))
    hist, edges = np.histogram(rat, bins=50, range=(0.985, 1.035))
    Q.yr = (0, hist.max() * 1.1)
    Q.frame()
    for h_, e0, e1 in zip(hist, edges[:-1], edges[1:]):
        if h_:
            dr.rectangle((Q.x(e0) + 1, Q.y(h_), Q.x(e1) - 1, Q.y(0)), fill=(120, 170, 255))
    for j, (f, v) in enumerate(sorted(nz['at'].items())):
        dr.line((Q.x(v), Q.box[1], Q.x(v), Q.box[3]), fill=BAD, width=2)
        dr.text((Q.x(v) + 4, Q.box[1] + 4 + 18 * j), f'f{f} {v:.4f}', font=F['s'], fill=BAD)
    for v in (0.99, 1.0, 1.01, 1.02, 1.03):
        dr.text((Q.x(v), Q.box[3] + 6), f'{v:.2f}', font=F['s'], fill=DIM, anchor='ma')
    dr.text((Q.box[0], Q.box[3] + 28), f"encode drift: final / master mean luma on {len(rat)} dark frames", font=F['s'], fill=DIM)
    dr.text((Q.box[0], Q.box[3] + 48), f"median {np.median(rat):.4f}, p95 {np.percentile(rat, 95):.4f}, max {rat.max():.4f}", font=F['s'], fill=DIM)
    # the ramp itself, final MP4
    ty = P.box[3] + 98
    mono = all(fin[f + 1]['factor_measured'] < fin[f]['factor_measured'] for f in range(1745, 1750))
    dr.text((bx[0] + 16, ty), 'the final MP4, f1744-f1751 at phone size' + ('; the measured factor falls on every ramp frame f1745-f1750 (no flicker)'
            if mono else ''), font=F['sb'], fill=INK)
    for i, f in enumerate(range(1744, 1752)):
        im.paste(fr[f].resize((100, 178)), (bx[0] + 16 + i * 112, ty + 26))
        dr.text((bx[0] + 18 + i * 112, ty + 26 + 180), f'f{f}', font=F['s'], fill=DIM)
    print('crush, final MP4 (here vs export.py):', [(f, round(CF['final']['rows'][f][1], 4), fin[f]['factor_measured']) for f in ramp[:6]])
    print('crush, master:', [(f, CF['master']['rows'][f][0], round(CF['master']['rows'][f][1], 4)) for f in ramp[:6]],
          'worst', round(worst_m, 4), 'base', round(CF['master']['base'], 4))
    print('final base', round(CF['final']['base'], 4), 'worst here', round(max(abs(v) for v in dev_f.values()), 4))
    print('drift: n %d median %.4f p5 %.4f p95 %.4f min %.4f max %.4f' % (len(rat), np.median(rat), np.percentile(rat, 5),
          np.percentile(rat, 95), rat.min(), rat.max()), 'at', {k: round(v, 4) for k, v in nz['at'].items()})
    # loop seam
    bx = (40 + pw2 + 24, y3, W - 40, y3 + ph3)
    ls = L['loop_seam']
    panel(dr, bx, 'The loop: the last frame -> frame 1, and the sound across it',
          f"mix last sample {ls['last_sample']:.1f}, first sample {ls['first_sample']:.1f}, step at the seam {ls['step_at_seam']:.1f}; "
          f"last 100 ms {ls['end_rms_last_100ms_db']:.0f} dB RMS (digital silence)")
    im.paste(fr[TL['frames'] - 1].resize((160, 284)), (bx[0] + 20, bx[1] + 80))
    im.paste(fr[0].resize((160, 284)), (bx[0] + 190, bx[1] + 80))
    dr.text((bx[0] + 20, bx[1] + 368), f"f{TL['frames'] - 1} (last)", font=F['s'], fill=DIM)
    dr.text((bx[0] + 190, bx[1] + 368), 'f0 (frame 1)', font=F['s'], fill=DIM)
    seam = np.concatenate([mix[-int(0.3 * SR):], mix[:int(0.3 * SR)]])
    P = Plot(dr, (bx[0] + 420, bx[1] + 90, bx[2] - 20, bx[1] + 360), (-0.3, 0.3), (-1, 1))
    P.frame(yt=(-1, 0, 1), fmt='{:g}')
    xs = np.linspace(-0.3, 0.3, len(seam))
    step = max(1, len(seam) // 1600)
    dr.line([(P.x(xs[i]), P.y(seam[i, 0])) for i in range(0, len(seam), step)], fill=(120, 170, 255))
    dr.line((P.x(0), P.box[1], P.x(0), P.box[3]), fill=ACC, width=2)
    dr.text((P.x(0), P.box[3] + 6), 'the seam: CTA silence -> the f0 knock', font=F['s'], fill=ACC, anchor='ma')
    dr.text((bx[0] + 20, bx[1] + 400), "C5 on the freeze: label and tally off, clock on, only the CTA captions under the card; the stinger on f2091.",
            font=F['s'], fill=DIM)
    dr.text((bx[0] + 20, bx[1] + 424), "The last frame cuts to frame 1 in picture and sound: 'my door.' ends, the knock on that same door hits on f0.",
            font=F['s'], fill=DIM)
    # the other judgement calls, each read from the file that records it
    pz = [q for q in jload(EP / 'edit' / 'overlays.json')['picture']['punch_ins'] if q['id'] == 'punch-freeze'][0]
    nc = E['near_cut_listed']
    st = [c for c in E['checks'] if c['name'].startswith('export settings')][0]['measured']
    ms = jload(EP / 'edit' / 'sound_cues.json')['master']
    calls = [f"Freeze punch-in {pz['zoom'] * 100:.1f}% (C5 asks 120%): the most S12's framing allows with the circle under the top band.",
             'Voice ending < 0.1 s before a cut: ' + '; '.join(f"{q['beat']} '{q['text']}' {q['gap_ms']:.0f} ms before {q['next_cut']}" for q in nc) + '.',
             f"Video maxrate {st.split('maxrate ')[1].split(',')[0]} (Part G 11M gave 99.35 MB, over the 95 MB commit limit); "
             f"{m['size_mb']:.2f} MB.",
             f"Limiter: at most {ms['limiter_max_gr_db']:.2f} dB of gain reduction (E3 aims for at most 2 dB); WAV ceiling {ms['ceiling_dbtp']} dBTP "
             f"so the AAC stays <= -1.5 dBTP.",
             f"LRA {lm['LRA_LU']:.1f} LU (E3 aims for about 1.5): the voices are left untouched (no compression on them).",
             'The CTA (B20) plays over silence: the creator\'s decision.']
    yy = bx[1] + 470
    dr.text((bx[0] + 20, yy), 'Other judgement calls (STEP6_CHECKLIST.md, the numbered list)', font=F['sb'], fill=INK)
    yy += 26
    for c in calls:
        yy = wtext(dr, (bx[0] + 20, yy), '- ' + c, bx[2] - bx[0] - 40) + 4

    yend = y3 + ph3 + 30
    dr.text((40, yend), 'Sources: final/export_check.json, final/sound_check.json, render/check/sound-mp4/sound_check.json, '
                        'render/check/check_picture.json, final/sound_listen.json, edit/captions.json; the silence runs and the frames '
                        'are measured / read here from final/mix.wav and the final MP4.', font=F['s'], fill=DIM)
    im = im.crop((0, 0, W, yend + 40))
    im.save(OUT, quality=90, subsampling=0)
    print(f'wrote {OUT.relative_to(EP)} ({im.size[0]}x{im.size[1]})')
    for r in rows:
        print(f"{r['window']}: mix {r['mix_quiet'][1]:.4f} s from {r['mix_quiet'][0]:.4f}; MP4 {r['mp4_quiet'][1]:.4f} s from {r['mp4_quiet'][0]:.4f}")


if __name__ == '__main__':
    main()
