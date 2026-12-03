#!/usr/bin/env python3
"""Part 2: 'listen by measurement' after the H1 sound checks pass. Three pictures of the finished WAVs (local
measurements, not AI output):

  final/sound-stops.png      every scripted dead stop (each cue the cue sheet marks hard_end, grouped by time) and
                             the end of the file: a spectrogram of the stopped stem(s) and of the mix, 120 ms before to
                             60 ms after the stop, with the level above 5 kHz across the stop (a click is a jump there)
                             and the level drop in the 10 ms after it.
  final/sound-loop-seam.png  the last 0.5 s of the mix butted against its first 0.5 s, as the loop plays it.
  final/sound-murmur.png     the closet's murmur (alone, from the build) against the voice lines over B02 and B18-B21.

    tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/sound_listen.py

Run after src/sound.py and tools/animatic/check_sound.py (it reads final/sound_check.json for the click scan). Numbers
also go to final/sound_listen.json.
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
EP = HERE.parent
sys.path.insert(0, str(HERE))
import sound  # noqa: E402  (src/sound.py: its build() gives the murmur alone)
from sound_design import SR, mono, peak_db  # noqa: E402

FONT = '/usr/share/fonts/opentype/inter/Inter-Regular.otf'
FONT_B = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
INK, INK2, GRID, SURF = (25, 25, 25), (102, 102, 102), (225, 225, 225), (255, 255, 255)
SERIES = [(0x25, 0x7d, 0xe0), (0xf4, 0x72, 0x30)]  # categorical slots 1-2 (blue, orange)
RAMP = ['#ffffff', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e']  # one hue, light -> dark
DB_LO, DB_HI = -120.0, -30.0  # spectrogram range (dBFS of a sine)
F_LO, F_HI = 40.0, 20000.0


def font(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size)


def ramp_lut():
    stops = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in RAMP], float)
    x = np.linspace(0, 1, len(stops))
    u = np.linspace(0, 1, 256)
    return np.stack([np.interp(u, x, stops[:, c]) for c in range(3)], 1).astype(np.uint8)


LUT = ramp_lut()


def spectrogram(x, t0, t1, w, h, nfft=1024, hop_s=0.0005):
    """An RGB image (h x w) of x between t0 and t1 s: a Hann STFT, log frequency F_LO..F_HI, DB_LO..DB_HI."""
    win = np.hanning(nfft)
    pad = np.concatenate([np.zeros(nfft), x, np.zeros(nfft)])
    centers = np.linspace(t0, t1, w)
    idx = (centers * SR).astype(int) + nfft - nfft // 2
    frames = np.stack([pad[i:i + nfft] for i in idx], 1) * win[:, None]
    mag = np.abs(np.fft.rfft(frames, axis=0)) / (win.sum() / 2)
    db = 20 * np.log10(mag + 1e-12)
    f = np.fft.rfftfreq(nfft, 1 / SR)
    fy = F_LO * (F_HI / F_LO) ** (1 - (np.arange(h) + 0.5) / h)  # top row = F_HI
    img = np.stack([np.interp(fy, f, db[:, j]) for j in range(w)], 1)
    u = np.clip((img - DB_LO) / (DB_HI - DB_LO), 0, 1)
    return LUT[(u * 255).astype(int)]


def hf_trace(x, t0, t1, n):
    """Level above 5 kHz (1 ms RMS, dBFS) at n points between t0 and t1 (check_sound's click detector)."""
    import check_sound as C
    a, b = max(0, int((t0 - 0.05) * SR)), min(len(x), int((t1 + 0.05) * SR))
    env = C.hf_env(x[a:b], SR)
    ts = np.linspace(t0, t1, n)
    return np.array([env[min(len(env) - 1, max(0, int(t * SR) - a))] for t in ts])


def rms_db(x):
    return float(10 * np.log10(np.mean(np.square(x)) + 1e-24)) if len(x) else -240.0


HS = 54  # px: the strip under each spectrogram with the level above 5 kHz


def panel(d, im, x0, y0, x, t0, t1, edge, w, h, title):
    """A spectrogram panel, and under it (its own axis) the level above 5 kHz across the stop; the stop is marked."""
    im.paste(Image.fromarray(spectrogram(x, t0, t1, w, h)), (x0, y0))
    d.rectangle([x0, y0, x0 + w, y0 + h], outline=GRID)
    for fq in (100, 1000, 5000, 10000):
        y = y0 + h * (1 - np.log(fq / F_LO) / np.log(F_HI / F_LO))
        d.line([x0 - 4, y, x0, y], fill=INK2)
        d.text((x0 - 6, y), f'{fq // 1000}k' if fq >= 1000 else str(fq), font=font(12), fill=INK2, anchor='rm')
    ys = y0 + h + 8  # the HF strip: -130..-20 dBFS
    lo, hi = -130.0, -20.0
    d.rectangle([x0, ys, x0 + w, ys + HS], outline=GRID)
    for lv in (-120, -70, -20):
        y = ys + HS - (lv - lo) / (hi - lo) * HS
        d.line([x0, y, x0 + w, y], fill=GRID)
        d.text((x0 - 6, y), str(lv), font=font(11), fill=INK2, anchor='rm')
    hf = hf_trace(x, t0, t1, w)
    yy = ys + HS - (np.clip(hf, lo, hi) - lo) / (hi - lo) * HS
    d.line(list(zip(x0 + np.arange(w), yy)), fill=SERIES[1], width=2)
    xe = x0 + (edge - t0) / (t1 - t0) * w
    for y in range(int(y0), int(ys + HS), 8):
        d.line([xe, y, xe, min(ys + HS, y + 4)], fill=INK, width=1)
    for k in range(int(np.ceil(t0 * 50)), int(np.floor(t1 * 50)) + 1):  # 20 ms ticks
        xt = x0 + (k / 50 - t0) / (t1 - t0) * w
        d.line([xt, ys + HS, xt, ys + HS + 4], fill=INK2)
    d.text((x0 + w, ys + HS + 6), f'{int(round((t1 - edge) * 1000))} ms after', font=font(12), fill=INK2, anchor='ra')
    d.text((x0, ys + HS + 6), f'{int(round((edge - t0) * 1000))} ms before', font=font(12), fill=INK2)
    d.text((x0, y0 - 6), title, font=font(13, True), fill=INK, anchor='lb')


def stops_png(st, mixm, cues, chk, total, out):
    groups = []
    for c in sorted((c for c in cues if c.get('hard_end')), key=lambda c: c['end']):
        if groups and abs(groups[-1]['t'] - c['end']) < 0.002:
            groups[-1]['cues'].append(c)
        else:
            groups.append({'t': c['end'], 'cues': [c]})
    groups.append({'t': total, 'cues': [{'id': 'end of file (every stem)', 'stem': b} for b in ('voice', 'fx', 'music')]})
    clicks = chk.get('clicks', [])
    W, H, LBL, GAP, ROW = 560, 130, 360, 70, 276
    im = Image.new('RGB', (LBL + 2 * W + GAP + 60, 120 + ROW * len(groups) + 40), SURF)
    d = ImageDraw.Draw(im)
    d.text((24, 22), 'Part 2: every scripted dead stop, measured (local measurement of final/stems and final/mix.wav)', font=font(22, True), fill=INK)
    d.text((24, 56), 'Top of each panel: spectrogram 40 Hz-20 kHz (log), white = below -120 dBFS, darkest blue = -30 dBFS and up. Strip under it: '
           'level above 5 kHz (1 ms RMS, dBFS), the click detector. Dashed line: the stop.', font=font(14), fill=INK2)
    d.text((24, 78), 'A click would show as a vertical dark stripe and an orange spike on the dashed line; an 8 ms fade shows as a clean '
           'drop with no spike. (The STFT window is 21 ms, so energy smears about 10 ms across the line.)', font=font(14), fill=INK2)
    rows = []
    for k, g in enumerate(groups):
        y0 = 130 + k * ROW
        t, stems = g['t'], sorted({c['stem'] for c in g['cues']})
        t0, t1 = t - 0.12, min(total + 0.06, t + 0.06)
        x = sum(st[b] for b in stems)
        xe = np.concatenate([x, np.zeros(int(0.2 * SR))])
        me = np.concatenate([mixm, np.zeros(int(0.2 * SR))])
        i = int(round(t * SR))
        r = {'t': round(t, 4), 'stopped': [c['id'] for c in g['cues']], 'stems': stems,
             'stem_rms_10ms_before_db': round(rms_db(x[i - 480:i]), 1), 'stem_rms_10ms_after_db': round(rms_db(x[i:i + 480]), 1),
             'mix_rms_10ms_before_db': round(rms_db(mixm[i - 480:i]), 1), 'mix_rms_10ms_after_db': round(rms_db(mixm[i:i + 480]), 1),
             'click_scan': [{k_: v for k_, v in c.items() if k_ in ('stem', 'edge', 'hf_db', 'hf_before_db', 'jump_db', 'click')}
                            for c in clicks if abs(c['t'] - t) < 0.002]}
        rows.append(r)
        names = sorted({c['id'] for c in g['cues']})
        d.text((24, y0 + 4), f'{t:.3f} s', font=font(18, True), fill=INK)
        yy = y0 + 32
        for nm in names[:4]:
            d.text((24, yy), nm, font=font(14), fill=INK)
            yy += 20
        yy += 6
        jumps = [c['jump_db'] for c in r['click_scan']]
        lines = [f"stem {'+'.join(stems)}: {r['stem_rms_10ms_before_db']:.0f} -> {max(-240, r['stem_rms_10ms_after_db']):.0f} dBFS",
                 f"mix: {r['mix_rms_10ms_before_db']:.0f} -> {max(-240, r['mix_rms_10ms_after_db']):.0f} dBFS (10 ms each side)",
                 f"HF jump at the stop: {max(jumps):+.1f} dB (click > +12)" if jumps else 'HF jump: not scanned (a new cue starts here)']
        for ln in lines:
            d.text((24, yy), ln, font=font(13), fill=INK2)
            yy += 18
        panel(d, im, LBL, y0 + 22, xe, t0, t1, t, W, H, f"stopped stem: {' + '.join(stems)}")
        panel(d, im, LBL + W + GAP, y0 + 22, me, t0, t1, t, W, H, 'the mix (final/mix.wav)')
    im.save(out)
    return rows


def seam_png(mixm, total, out):
    """The loop: the mix's last 0.5 s, then its first 0.5 s."""
    n = int(0.5 * SR)
    x = np.concatenate([mixm[-n:], mixm[:n]])
    W, H = 1400, 260
    im = Image.new('RGB', (W + 140, H + 420), SURF)
    d = ImageDraw.Draw(im)
    d.text((24, 22), 'Part 2: the loop seam, measured (last 0.5 s of final/mix.wav, then its first 0.5 s)', font=font(22, True), fill=INK)
    panel(d, im, 90, 100, x, 0.0, 1.0, 0.5, W, H, 'spectrogram; strip: level above 5 kHz (dBFS), the click detector; line: the seam')
    # waveform envelope
    y0, h = 100 + H + HS + 60, 130
    d.rectangle([90, y0, 90 + W, y0 + h], outline=GRID)
    seg = x[: len(x) // W * W].reshape(W, -1)
    hi_, lo_ = seg.max(1), seg.min(1)
    for j in range(W):
        d.line([90 + j, y0 + h / 2 - hi_[j] * h / 2, 90 + j, y0 + h / 2 - lo_[j] * h / 2], fill=SERIES[0])
    d.line([90 + W / 2, y0, 90 + W / 2, y0 + h], fill=INK)
    d.text((90, y0 - 6), 'waveform (full scale = panel height)', font=font(13, True), fill=INK, anchor='lb')
    i = n
    hf = hf_trace(x, 0.0, 1.0, 1001)
    r = {'last_sample': float(mixm[-1]), 'first_sample': float(mixm[0]), 'step_at_seam': float(abs(mixm[0] - mixm[-1])),
         'end_rms_last_100ms_db': round(rms_db(mixm[-4800:]), 1), 'end_rms_last_8ms_db': round(rms_db(mixm[-384:]), 1),
         'start_rms_first_100ms_db': round(rms_db(mixm[:4800]), 1),
         'hf_db_2ms_around_seam': round(float(hf[496:505].max()), 1), 'hf_db_4_20ms_before_seam': round(float(hf[480:497].max()), 1),
         'hf_db_first_20ms': round(float(hf[500:521].max()), 1)}
    txt = [f"end: last 100 ms {r['end_rms_last_100ms_db']:.1f} dBFS RMS, last 8 ms (the fade) {r['end_rms_last_8ms_db']:.1f}, last sample "
           f"{r['last_sample']:.1e}   |   start: first sample {r['first_sample']:+.1e}, first 100 ms {r['start_rms_first_100ms_db']:.1f} dBFS RMS "
           f"(knock-1 on frame 1, under the narrator)",
           f"above 5 kHz: {r['hf_db_4_20ms_before_seam']:.0f} dBFS in the 4-20 ms before the seam, {r['hf_db_2ms_around_seam']:.0f} at it, "
           f"{r['hf_db_first_20ms']:.0f} at most in the knock's first 20 ms: the rise at the seam is knock-1's own contact click, not an extra spike"]
    for k, ln in enumerate(txt):
        d.text((90, y0 + h + 20 + 22 * k), ln, font=font(14), fill=INK2)
    im.save(out)
    return r


def murmur_png(R, st, total, out):
    """50 ms RMS of the voice stem and of the murmur alone over B02 and B18-B21."""
    mx = R['mx']
    mur = np.zeros(mx.n)
    for name, bus, j0, y in mx.keep:
        if name.startswith('closet murmur'):
            mur[j0:j0 + len(y)] += mono(y)
    v = st['voice']
    lines = sorted(((b, s, L['t'], L['t'] + len(L['y']) / SR) for (b, s), L in R['lines'].items()), key=lambda z: z[2])
    murmur_cues = [(name, j0 / SR, (j0 + len(y)) / SR) for name, bus, j0, y in mx.keep if name.startswith('closet murmur')]
    wins = [(murmur_cues[0][1] - 0.3, murmur_cues[0][2] + 0.6), (murmur_cues[1][1] - 0.3, murmur_cues[1][2] + 0.8)]
    W, H = 1300, 240
    im = Image.new('RGB', (W + 200, 160 + len(wins) * (H + 130) + 60), SURF)
    d = ImageDraw.Draw(im)
    d.text((24, 22), "Part 2: the closet's murmur against the voice (local measurement; the murmur alone comes from src/sound.py's build)",
           font=font(22, True), fill=INK)
    pk = [round(peak_db(mono(y))) for name, bus, j0, y in mx.keep if name.startswith('closet murmur')]
    d.text((24, 56), f"Level: 50 ms RMS, mono, dBFS, before the master ({R['stats']['gain_db']:+.1f} dB). The murmur is low-passed at 700 Hz, "
           f"peak {pk[0]} (B02) / {pk[1]} (B18) dBFS, not ducked, uncaptioned.", font=font(14), fill=INK2)
    # legend
    for k, (lab, col) in enumerate((('voice stem', SERIES[0]), ('closet murmur (alone)', SERIES[1]))):
        x0 = 24 + k * 230
        d.line([x0, 96, x0 + 30, 96], fill=col, width=3)
        d.text((x0 + 38, 96), lab, font=font(14), fill=INK, anchor='lm')
    k_ = int(0.05 * SR)
    for w_, (t0, t1) in enumerate(wins):
        y0 = 160 + w_ * (H + 130)
        x0 = 90
        d.rectangle([x0, y0, x0 + W, y0 + H], outline=GRID)
        LO, HI = -80.0, -10.0
        for lv in range(-80, -9, 10):
            y = y0 + H - (lv - LO) / (HI - LO) * H
            d.line([x0, y, x0 + W, y], fill=GRID)
            d.text((x0 - 6, y), str(lv), font=font(12), fill=INK2, anchor='rm')
        ts = np.arange(t0, t1, 0.01)
        for s, col in ((v, SERIES[0]), (mur, SERIES[1])):
            lv = np.array([rms_db(s[int(t * SR) - k_ // 2:int(t * SR) + k_ // 2]) for t in ts])
            pts = [(x0 + (t - t0) / (t1 - t0) * W, y0 + H - (np.clip(l, LO, HI) - LO) / (HI - LO) * H) for t, l in zip(ts, lv)]
            d.line(pts, fill=col, width=2)
        for s_ in range(int(np.ceil(t0)), int(np.floor(t1)) + 1):
            xt = x0 + (s_ - t0) / (t1 - t0) * W
            d.line([xt, y0 + H, xt, y0 + H + 5], fill=INK2)
            d.text((xt, y0 + H + 8), f'{s_} s', font=font(12), fill=INK2, anchor='ma')
        shown = [(b, spk, a, z) for b, spk, a, z in lines if a < t1 and z > t0]
        for k, (b, spk, a, z) in enumerate(shown):  # alternate two rows so neighbouring labels never collide
            xa, xz = x0 + (max(a, t0) - t0) / (t1 - t0) * W, x0 + (min(z, t1) - t0) / (t1 - t0) * W
            yl = y0 - 10 - 18 * (k % 2)
            d.line([xa, yl, xz, yl], fill=INK2, width=2)
            d.text((xa, yl - 3), f'{b} {spk}', font=font(12), fill=INK2, anchor='lb')
        d.text((x0, y0 + H + 30), murmur_cues[w_][0], font=font(14, True), fill=INK)
    rows = sound.murmur_report(R)
    y = 160 + len(wins) * (H + 130) - 50
    d.text((90, y), 'Murmur under the voice, per line (RMS over the line): ' + '   '.join(
        f"{r['beat']} {r['murmur_under_voice_db']:.1f} dB (300-4000 Hz {r['murmur_under_voice_300_4000_db']:.1f})" for r in rows),
        font=font(14), fill=INK)
    im.save(out)
    return rows


def main():
    fin = EP / 'final'
    st = {b: sf.read(fin / 'stems' / f'{b}.wav')[0].mean(1) for b in ('voice', 'fx', 'music')}
    mixm = sf.read(fin / 'mix.wav')[0].mean(1)
    cues = json.loads((EP / 'edit' / 'sound_cues.json').read_text())
    chk = json.loads((fin / 'sound_check.json').read_text())
    total = len(mixm) / SR
    sys.path.insert(0, str(sound.TOOLS))
    out = {'stops': stops_png(st, mixm, cues['cues'], chk, total, fin / 'sound-stops.png'),
           'loop_seam': seam_png(mixm, total, fin / 'sound-loop-seam.png')}
    R = sound.build()
    out['murmur'] = murmur_png(R, st, total, fin / 'sound-murmur.png')
    (fin / 'sound_listen.json').write_text(json.dumps(out, indent=1))
    for r in out['stops']:
        print(f"{r['t']:8.3f}  {'+'.join(r['stems']):11s} stem {r['stem_rms_10ms_before_db']:7.1f} -> {r['stem_rms_10ms_after_db']:7.1f}  "
              f"mix {r['mix_rms_10ms_before_db']:6.1f} -> {r['mix_rms_10ms_after_db']:6.1f}  HF jumps {[c['jump_db'] for c in r['click_scan']]}  {r['stopped']}")
    print('loop seam:', out['loop_seam'])
    print('murmur:', out['murmur'])


if __name__ == '__main__':
    main()
