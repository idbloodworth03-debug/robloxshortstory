"""Every QA check: the core checks every video runs (CORE) and the named checks cfg.buildFail rules call (CHECKS).

A check is fn(q, params) -> (ok, measured, details): ok True/False, or None when it could not measure (an input is
missing: counted as not passed). q is the lazily loaded context (Q); params come from the rule, with any string
'cfg.a.b' already resolved to that config value. Rules that do not apply to a video (no threat in the cast, no
silence windows) pass and say so in `measured`. Every threshold comes from cfg (core.config.ts + the format).
"""
import json
import math
import os
import re
from functools import cached_property
from pathlib import Path

import numpy as np

from overlays.captions import display_tokens, key
from post.edit_fx import EditFx, stamp_shakes
from qa import sound as S


class Missing(Exception):
    """An input the check needs is not there yet (the stage that makes it has not run)."""


class Q:
    def __init__(self, resolved, build):
        self.r, self.build = resolved, Path(build)
        self.cfg, self.tl, self.spec, self.paths = resolved['cfg'], resolved['timeline'], resolved['spec'], resolved['paths']
        self.fps, self.N, self.W, self.H = self.tl['fps'], self.tl['frames'], self.tl['w'], self.tl['h']
        self.final = Path(self.paths['final']) / f"{resolved['project']}-{resolved['video']}.mp4"
        self.roles = {k: c.get('role') for k, c in (resolved.get('cast') or {}).items()}
        self.Qc = self.cfg.get('qa', {})

    def need(self, path, what):
        p = self.build / path if not Path(path).is_absolute() else Path(path)
        if not p.exists():
            raise Missing(f'no {what} ({p.name}); run the stage that writes it')
        return p

    def json(self, path, what):
        return json.loads(self.need(path, what).read_text())

    @cached_property
    def mix(self):
        x, sr = S.read_wav(self.need('mix/mix.wav', 'mix/mix.wav'))
        return x, sr

    @cached_property
    def stems(self):
        out = {}
        for b in ('voice', 'fx', 'music'):
            out[b] = S.read_wav(self.need(f'mix/stems/{b}.wav', f'mix/stems/{b}.wav'))[0]
        return out

    @cached_property
    def cues(self):
        return self.json('mix/cues.json', 'mix/cues.json')

    @cached_property
    def mp4(self):
        if not self.final.exists():
            raise Missing(f'no final MP4 ({self.final.name}); run the export stage')
        return self.final

    @cached_property
    def mp4_probe(self):
        return S.probe(self.mp4)

    @cached_property
    def mp4_audio(self):
        a = S.decode_audio(self.mp4, self.mix[1])
        if a is None:
            raise Missing('the final MP4 has no audio stream (exported before the mix)')
        return a

    @cached_property
    def captions(self):
        return self.json('edit/captions.json', 'edit/captions.json')

    @cached_property
    def layout(self):
        return self.json('edit/layout.json', 'edit/layout.json')

    @cached_property
    def carry(self):
        p = self.build / 'carry.json'
        return json.loads(p.read_text()) if p.exists() else {}

    @cached_property
    def tracks(self):
        out = {}
        for s in self.tl['shots']:
            p = self.build / 'clips' / f"{s['id']}.tracks.json"
            out[s['id']] = json.loads(p.read_text()) if p.exists() else {}
        return out

    @cached_property
    def fx(self):
        return EditFx(self.r, self.tracks, stamp_shakes(self.r))

    @cached_property
    def frame_boxes(self):
        """layout.json runs -> [[box dict] per frame]."""
        per = [[] for _ in range(self.N)]
        for b in self.layout['boxes']:
            for f in range(b['frames'][0], min(b['frames'][1], self.N - 1) + 1):
                per[f].append(b)
        return per

    def screen_box(self, fi, name):
        """A tracked object's box on screen on frame fi (through the edit fx window), or None."""
        shot, lf = self.fx.src(fi)
        v = ((self.tracks.get(shot) or {}).get('objects') or {}).get(name)
        if not v:
            return None
        b = v[min(max(lf, 0), len(v) - 1)]
        if not b:
            return None
        b = list(b) if len(b) == 4 else [b[0], b[1], b[0], b[1]]
        return self.fx.to_screen(fi, b)

    def who(self, roles):
        roles = [roles] if isinstance(roles, str) else roles or []
        return [k for k, r in self.roles.items() if r in roles]

    def beat_label(self, bid):
        return next((b.get('label') for b in self.spec.get('beats') or [] if b['id'] == bid), None)

    def lines_of(self, roles=None):
        ks = set(self.who(roles)) if roles else None
        return [l for l in self.tl['lines'] if ks is None or l['who'] in ks]


# ------------------------------------------------------------------ small helpers
def rng(v):
    return (v, v) if isinstance(v, (int, float)) else (v[0], v[1])


def within(x, r, tol=0.0):
    lo, hi = rng(r)
    return lo - tol <= x <= hi + tol


def inter(a, b, tol=0.0):
    """Overlap area of two boxes, each shrunk by tol px first."""
    w = min(a[2], b[2]) - max(a[0], b[0]) - 2 * tol
    h = min(a[3], b[3]) - max(a[1], b[1]) - 2 * tol
    return max(0.0, w) * max(0.0, h)


def runs(frames):
    """[1,2,3,7,8] -> '1-3, 7-8'."""
    out, fs = [], sorted(set(frames))
    for f in fs:
        if out and f == out[-1][1] + 1:
            out[-1][1] = f
        else:
            out.append([f, f])
    return ', '.join(f'{a}' if a == b else f'{a}-{b}' for a, b in out[:8]) + (' ...' if len(out) > 8 else '')


def words_of(text):
    return [w for w in text.split() if re.search(r'[A-Za-z0-9]', w)]


def speech_seconds(lines):
    return sum(l['t1'] - l['t0'] for l in lines)


# ------------------------------------------------------------------ core checks (every video)
def frames_check(q, p):
    j, v, a = q.mp4_probe
    nf = int(v['nb_read_frames'])
    vd = float(v.get('duration') or 0)
    want = q.N / q.fps
    pic = q.build / 'edit' / 'picture.mp4'
    pj = S.probe(pic)[1] if pic.exists() else None
    pn = int(pj['nb_read_frames']) if pj else None
    ok = nf == q.N and abs(vd - want) <= 0.5 / q.fps and (pn is None or pn == q.N)
    ad = float(a['duration']) if a else None
    if a is not None:
        ok = ok and abs(ad - vd) <= 1 / q.fps
    return ok, (f"final {nf}/{q.N} frames, video {vd:.3f} s (timeline {want:.3f} s)" + (f', audio {ad:.3f} s' if a else ', no audio')
                + (f'; edit/picture.mp4 {pn} frames' if pn is not None else '')), {'frames': nf, 'video_s': vd, 'audio_s': ad}


def encode_check(q, p):
    j, v, a = q.mp4_probe
    V, A = q.cfg['export']['video'], q.cfg['export']['audio']
    col = V.get('colour', 'bt709')
    bad = []
    exp = {'codec_name': 'h264', 'profile': 'High', 'pix_fmt': V['pixFmt'], 'width': q.W, 'height': q.H,
           'r_frame_rate': f'{q.fps}/1', 'color_space': col, 'color_transfer': col, 'color_primaries': col, 'color_range': 'tv'}
    for k, want in exp.items():
        if str(v.get(k)) != str(want):
            bad.append(f'{k} {v.get(k)} (want {want})')
    kb, per = None, []
    if a is None:
        bad.append('no audio stream')
    else:
        if a.get('codec_name') != A['codec'] or int(a.get('sample_rate', 0)) != A['sampleRate'] or int(a.get('channels', 0)) != A['channels']:
            bad.append(f"audio {a.get('codec_name')} {a.get('sample_rate')} Hz {a.get('channels')} ch (want {A['codec']} {A['sampleRate']} {A['channels']})")
        kb, per = S.audio_kbps(q.mp4)
        want = float(str(A['bitrate']).rstrip('k'))
        top = max(per) if per else 0  # the native AAC encoder is ABR: quiet passages take fewer bits, so the busiest second
        if abs(top - want) > want * q.Qc.get('audioKbpsTol', 0.1):  # is the one held to the asked rate (ep04 used its beds)
            bad.append(f'audio busiest second {top:.0f} kb/s (asked {want:.0f} +-{q.Qc.get("audioKbpsTol", 0.1) * 100:.0f}%)')
    x = S.x264_settings(q.mp4)
    want_x = {'crf': f"{float(V['crf']):.1f}", 'vbv_maxrate': str(int(float(V['maxrate'].rstrip('M')) * 1000)),
              'vbv_bufsize': str(int(float(V['bufsize'].rstrip('M')) * 1000))}
    for k2, w2 in want_x.items():
        if x.get(k2) != w2:
            bad.append(f'x264 {k2}={x.get(k2)} (want {w2})')
    atoms = S.top_atoms(q.mp4)
    if 'moov' not in atoms or 'mdat' not in atoms or atoms.index('moov') > atoms.index('mdat'):
        bad.append(f'not faststart (atoms {atoms})')
    vk = int(v.get('bit_rate') or 0) / 1000
    return not bad, '; '.join(bad) or (f"h264 High {V['pixFmt']} {q.W}x{q.H} {q.fps} fps {col}/tv, video {vk:.0f} kb/s, "
                                       f"AAC {a['sample_rate']} Hz {a['channels']} ch {kb:.0f} kb/s mean ({min(per):.0f}-{max(per):.0f} per second), "
                                       f"x264 crf {x.get('crf')} maxrate {x.get('vbv_maxrate')}k bufsize {x.get('vbv_bufsize')}k, moov before mdat"), {
        'atoms': atoms, 'audio_kbps_per_second': per, 'x264': {k2: x.get(k2) for k2 in ('crf', 'rc', 'vbv_maxrate', 'vbv_bufsize', 'threads', 'subme', 'ref')}}


def size_check(q, p):
    mb = q.mp4.stat().st_size / 1e6
    lim = q.cfg['export'].get('maxMB', 100)
    return mb < lim, f'{mb:.2f} MB (limit {lim} MB)', {'mb': round(mb, 3)}


def av_sync_check(q, p):
    """The MP4's decoded audio against mix/mix.wav at cfg.qa.avSyncPoints loudest windows: lag within syncFrames."""
    x, sr = q.mix
    a = q.mp4_audio.mean(1)
    m = x.mean(1)
    n = min(len(a), len(m))
    L, M = int(q.Qc.get('avWindow', 0.6) * sr), int(q.Qc.get('avSearchMs', 60) / 1000 * sr)
    k = q.Qc.get('avSyncPoints', 4)
    tol = q.Qc.get('syncFrames', 1) * sr / q.fps
    out = []
    span = max(1, (n - L - 2 * M) // k)
    for i in range(k):
        lo = M + i * span
        seg = m[lo:lo + span]
        if len(seg) < L:
            continue
        e = np.convolve(seg ** 2, np.ones(L // 8), 'valid')[::64]
        s0 = lo + int(np.argmax(e)) * 64
        s0 = min(s0, n - L - M)
        lag, r0 = S.xcorr_lag(m, a, s0, L, M)
        out.append({'t': round(s0 / sr, 3), 'lag': lag, 'r': round(r0, 4)})
    ok = bool(out) and all(abs(o['lag']) <= tol for o in out)
    return ok, '; '.join(f"{o['t']:.2f} s: {o['lag']:+d} smp (r {o['r']:.3f})" for o in out) + f' (tolerance {tol:.0f} smp)', {'points': out}


def loudness_mix_check(q, p):
    M = q.cfg['mix']
    lm = S.ebur128_file(q.need('mix/mix.wav', 'mix/mix.wav'), M['lufs'])
    ok = abs(lm['I'] - M['lufs']) <= M.get('lufsTol', 0.05) + 0.05 and lm['TP'] <= M['truePeakWav'] + 0.05
    return ok, (f"{lm['I']:.1f} LUFS (target {M['lufs']}, loudnorm {lm['loudnorm']['input_i']:.2f}), TP {lm['TP']:.1f} dBTP "
                f"(ceiling {M['truePeakWav']}), LRA {lm['LRA']:.1f} LU"), lm


def loudness_mp4_check(q, p):
    M = q.cfg['mix']
    q.mp4_audio  # raises Missing when the MP4 has no sound
    lm = S.ebur128_file(q.mp4, M['lufs'])
    tp = max(lm['TP'], lm['loudnorm']['input_tp'])
    ok = abs(lm['I'] - M['lufs']) <= q.Qc.get('mp4LufsTol', 0.5) and tp <= M['truePeakMp4']
    return ok, (f"{lm['I']:.1f} LUFS (target {M['lufs']} +-{q.Qc.get('mp4LufsTol', 0.5)}), TP {tp:.2f} dBTP (limit "
                f"{M['truePeakMp4']}), LRA {lm['LRA']:.1f} LU"), lm


def silence_check(q, p):
    wins = q.spec.get('silence') or []
    if not wins:
        return True, 'no silence windows in this video', {}
    x, sr = q.mix
    st = q.stems
    fade = q.cfg['sound'].get('hardCutFadeMs', 8) / 1000
    lim = q.Qc.get('silence', {}).get('mixBelowDb', -90)
    out, ok = [], True
    for w in wins:
        t0, t1 = w['from'] + fade, w.get('to', w.get('until'))
        i0, i1 = int(t0 * sr), int(t1 * sr)
        fx0 = float(np.abs(st['fx'][i0:i1]).max()) if i1 > i0 else 0
        mu0 = float(np.abs(st['music'][i0:i1]).max()) if i1 > i0 else 0
        mp = S.peak_db(x[i0:i1])
        good = fx0 == 0 and mu0 == 0 and mp < lim
        ok &= good
        out.append(f'{t0:.2f}-{t1:.2f} s: fx peak {fx0:.2g}, music peak {mu0:.2g}, mix {mp:.1f} dBFS')
    return ok, '; '.join(out) + f' (fx/music exactly 0, mix below {lim} dBFS)', {}


def sii_check(q, p):
    st, cues = q.stems, q.cues
    sr = q.mix[1]
    g = cues.get('master', {}).get('gain_db', 0.0)
    v = st['voice'].mean(1)
    bg = (st['fx'] + st['music']).mean(1)
    lim, tgt = q.Qc['sii']['fail'], q.Qc['sii'].get('target', 0.9)
    rows, bad, low = [], [], []
    for l in q.tl['lines']:
        e, alone = S.sii(v, bg, sr, l['t0'], l['t1'], g, frame=q.Qc['sii'].get('frameMs', 32) / 1000)
        if e is None:
            bad.append(f"{l['id']} (no audio)")
            continue
        rows.append({'line': l['id'], 'esii': round(e, 3), 'alone': round(alone, 3)})
        if e < lim:
            bad.append(f"{l['id']} {e:.2f}")
        elif e < tgt:
            low.append(f"{l['id']} {e:.2f}")
    es = [r['esii'] for r in rows]
    msg = f"ESII {min(es):.2f}-{max(es):.2f} over {len(rows)} lines (fail < {lim}, target {tgt})" if es else 'no lines'
    if bad:
        msg += f"; below: {', '.join(bad)}"
    if low:
        msg += f"; under target: {', '.join(low)}"
    return not bad, msg, {'lines': rows}


def sfx_sync_check(q, p):
    """Every sfx cue's onset in the final sound (the MP4, else the mix) within cfg.qa.syncFrames of its placement."""
    cues = [c for c in q.cues.get('cues', []) if c.get('kind') == 'sfx']
    if not cues:
        return True, 'no sound effects in this video', {}
    x, sr = q.mix
    try:
        sig, src = q.mp4_audio.mean(1), 'MP4'
    except Missing:
        sig, src = x.mean(1), 'mix.wav'
    fxs = q.stems['fx'].mean(1)
    tol = q.Qc.get('syncFrames', 1) / q.fps
    rows, bad = [], []
    for c in cues:
        t = c['t']
        o, rise = S.onset_near(sig, sr, t, q.Qc)
        of, _ = S.onset_near(fxs, sr, t, q.Qc)
        d = None if o is None else o - t
        rows.append({'id': c['id'], 't': t, 'onset': o, 'fx_stem_onset': of, 'rise_db': rise})
        if d is None or abs(d) > tol:
            bad.append(f"{c['id']}@{t:.2f}: " + ('no onset' if d is None else f'{d * 1000:+.0f} ms')
                       + (f' (fx stem {(of - t) * 1000:+.0f} ms)' if of is not None else ''))
    oks = [f"{r['id']} {(r['onset'] - r['t']) * 1000:+.0f} ms" for r in rows if r['onset'] is not None][:6]
    return not bad, (f"{src}: " + ('; '.join(bad) if bad else ', '.join(oks)) + f' (tolerance +-{tol * 1000:.0f} ms)'), {'cues': rows}


def captions_check(q, p):
    """F2-F4 timing on edit/captions.json: the 8-frame minimum, never two at once, at most earlyFrames early and
    pushFrames/lateFrames late, chunk size, every spoken line captioned, no caption problems."""
    C = q.cfg['captions']
    caps = [c for c in q.captions['captions'] if c['f1'] > c['f0']]
    mn = C.get('minFrames', 8)
    late_max = max(C.get('pushFrames', 3), C.get('lateFrames', 3))
    ck = C.get('chunk', {})
    bad = []
    for c in caps:
        if c['f1'] - c['f0'] < mn and not c.get('cut_end'):
            bad.append(f"{c['line']} {c['text']!r} up {c['f1'] - c['f0']} frames")
        if c.get('early', 0) > C.get('earlyFrames', 1) or c.get('late', 0) > late_max:
            bad.append(f"{c['line']} {c['text']!r} {c.get('early', 0)} early / {c.get('late', 0)} late")
        if len(c['text'].split()) > ck.get('maxWords', 3) or len(c['text']) > ck.get('maxChars', 14):
            bad.append(f"{c['line']} {c['text']!r} too long")
    for a, b in zip(caps, caps[1:]):
        if b['f0'] < a['f1']:
            bad.append(f"{a['text']!r} and {b['text']!r} overlap at {b['f0']}-{a['f1'] - 1}")
    lines = {c['line'] for c in q.captions['captions']}
    skip = {o.get('line') for o in q.spec.get('overlays') or [] if o.get('type') == 'reveal'}
    skip |= {k for k, m in ((q.spec.get('captions') or {}).get('marks') or {}).items() if m.get('off')}
    miss = [l['id'] for l in q.tl['lines'] if l['id'] not in lines and l['id'] not in skip]
    if miss:
        bad.append(f"no captions for {', '.join(miss)}")
    bad += q.captions.get('problems', [])
    late = [c for c in caps if c.get('late')]
    return not bad, '; '.join(bad[:6]) or (f'{len(caps)} chunks, shortest {min(c["f1"] - c["f0"] for c in caps)} frames, none '
                                           f'overlapping, {len(late)} pushed late, every line captioned' if caps else 'no captions'), {'problems': bad}


def layout_check(q, p):
    """F1/F6 per frame from edit/layout.json: every settled box inside the safe zone, no two groups overlapping,
    captions and overlays clear of every face (cfg.captions.keepClear / overlays.keepClear parts)."""
    tol = q.Qc.get('layoutTolPx', 1)
    sx0, sy0, sx1, sy1 = q.layout['safe']
    exempt = {'ring', 'tracked'}
    parts = set(q.cfg.get('captions', {}).get('keepClear', ['features'])) | set(q.cfg.get('overlays', {}).get('keepClear', ['features']))
    out_safe, overl, faces = {}, {}, {}
    for fi, boxes in enumerate(q.frame_boxes):
        live = [b for b in boxes if b['settled'] and b['kind'] not in exempt]
        for b in live:
            x0, y0, x1, y1 = b['box']
            if x0 < sx0 - tol or y0 < sy0 - tol or x1 > sx1 + tol or y1 > sy1 + tol:
                out_safe.setdefault(b['name'], []).append(fi)
        for i, a in enumerate(live):
            for b in live[i + 1:]:
                ga, gb = a.get('group') or a['name'], b.get('group') or b['name']
                if ga != gb and inter(a['box'], b['box'], tol) > 0:
                    overl.setdefault(f"{a['name']} / {b['name']}", []).append(fi)
        clear = [b for b in live if b['kind'] in ('caption', 'sfx_caption', 'overlay')]
        if clear:
            for who in q.roles:
                for part in parts:
                    fb = q.screen_box(fi, f'{who}.{part}')
                    if not fb or fb[2] <= fb[0]:
                        continue
                    for b in clear:
                        if inter(b['box'], fb, tol) > 0:
                            faces.setdefault(f"{b['name']} over {who}.{part}", []).append(fi)
    msg = [f'{k} outside the safe zone on {runs(v)}' for k, v in out_safe.items()]
    msg += [f'{k} overlap on {runs(v)}' for k, v in overl.items()]
    msg += [f'{k} on {runs(v)}' for k, v in faces.items()]
    n = sum(len(b) for b in q.frame_boxes)
    return not msg, '; '.join(msg[:8]) or f'{n} boxes on {q.N} frames: inside the safe zone, no overlaps, clear of {"/".join(sorted(parts))}', {
        'outside_safe': out_safe, 'overlaps': overl, 'faces': faces}


# ------------------------------------------------------------------ build-fail checks (named in cfg.buildFail)
def runtime_range(q, p):
    d = q.tl['duration']
    return within(d, p['range']), f"{d:.2f} s (range {rng(p['range'])[0]}-{rng(p['range'])[1]} s)", {}


def narrator_wps(q, p):
    ex = set(p.get('except') or [])
    lines = [l for l in q.lines_of(p.get('roles')) if q.beat_label(l['beat']) not in ex]
    if not lines:
        return True, f"no lines by {p.get('roles')} (nothing to check)", {}
    wps = sum(len(words_of(l['text'])) for l in lines) / max(1e-6, speech_seconds(lines))
    per = {}
    for l in lines:
        per.setdefault(l['beat'], []).append(l)
    beat_wps = {b: sum(len(words_of(l['text'])) for l in ls) / max(1e-6, speech_seconds(ls)) for b, ls in per.items()}
    worst = max(beat_wps.items(), key=lambda kv: kv[1])
    ok = within(wps, p['range']) and (p.get('maxBeat') is None or worst[1] <= p['maxBeat'])
    return ok, f"{wps:.2f} w/s over {len(lines)} lines (range {rng(p['range'])}); fastest beat {worst[0]} {worst[1]:.2f} w/s (max {p.get('maxBeat')})", {'beats': beat_wps}


def beat_count(q, p):
    n = len(q.tl['beats'])
    return within(n, p['range']), f"{n} beats (range {rng(p['range'])})", {}


def beat_seconds(q, p):
    ex = set(p.get('except') or [])
    bad = []
    for b in q.tl['beats']:
        if not b.get('lines') or q.beat_label(b['id']) in ex:
            continue
        d = b['end'] - b['start']
        if not within(d, p['range']):
            bad.append(f"{b['id']} {d:.2f} s")
    return not bad, (', '.join(bad) or 'every spoken beat') + f" (range {rng(p['range'])} s, except {sorted(ex)})", {}


def hook_seconds(q, p):
    lab = p.get('label', 'hook')
    b = next((b for b in q.tl['beats'] if q.beat_label(b['id']) == lab), None)
    if not b:
        return False, f'no beat labelled {lab!r}', {}
    ls = [l for l in q.tl['lines'] if l['beat'] == b['id']]
    if not ls:
        return False, f"{b['id']} has no lines", {}
    span = max(l['t1'] for l in ls) - min(l['t0'] for l in ls)
    nw = sum(len(words_of(l['text'])) for l in ls)
    ok = span <= p['maxSeconds'] + 1e-6 and nw <= p['maxWords']
    return ok, f"{b['id']}: {span:.2f} s spoken (max {p['maxSeconds']}), {nw} words (max {p['maxWords']})", {}


def narration_no_digits(q, p):
    bad = [f"{l['id']}: {l['text']!r}" for l in q.lines_of(p.get('roles')) if re.search(r'\d', l['text'])]
    return not bad, '; '.join(bad) or f"no digits in {len(q.lines_of(p.get('roles')))} lines", {}


def has_cta(q, p):
    lab = p.get('label', 'cta')
    cta = q.spec.get('cta') or {}
    b = next((b for b in q.tl['beats'] if q.beat_label(b['id']) == lab), None)
    line = next((l for l in q.tl['lines'] if l['id'] == cta.get('line')), None)
    bad = []
    if not b:
        bad.append(f'no beat labelled {lab!r}')
    if not line:
        bad.append('no cta.line in video.yaml')
    else:
        nw = len(words_of(line['text']))
        if p.get('words') and not within(nw, p['words']):
            bad.append(f"{line['id']} has {nw} words (range {rng(p['words'])})")
        if line is not max(q.tl['lines'], key=lambda l: l['t0']):
            bad.append(f"{line['id']} is not the last line")
        if b and line['beat'] != b['id']:
            bad.append(f"{line['id']} is not in the {lab} beat {b['id']}")
    card = cta.get('card') or {}
    if not (card.get('goal') or card.get('lines')):   # a like goal, or a card with its own lines (e.g. like + subscribe)
        bad.append('no cta.card.goal (the like goal) or cta.card.lines')
    return not bad, '; '.join(bad) or f"{line['id']}: {line['text']!r} in {b['id']}", {}


def has_end_card(q, p):
    cards = [o for o in q.captions.get('overlays', []) if o['type'] == 'end_card']
    if not cards:
        return False, 'no end_card overlay', {}
    s = max((o['f1'] - o['f0']) / q.fps for o in cards)
    return s >= p['minHold'] - 1e-6, f"end card up {s:.2f} s (min {p['minHold']} s)", {}


def has_freeze(q, p):
    fz = q.layout['fx'].get('freeze')
    if not fz:
        return False, 'no freeze fx', {}
    s = (fz['f1'] - fz['f0']) / q.fps
    mn = p.get('minSeconds')
    mn = mn if mn is not None else 0
    return s >= mn - 1e-6, f"freeze {fz['f0']}-{fz['f1']} ({s:.2f} s, min {mn} s)", {}


def freeze_last(q, p):
    fz = q.layout['fx'].get('freeze')
    if not fz:
        return False, 'no freeze fx', {}
    bad = []
    if fz['f1'] < q.N:
        bad.append(f"the freeze ends on frame {fz['f1']} of {q.N}")
    cta = (q.spec.get('cta') or {}).get('line')
    last = max(q.tl['lines'], key=lambda l: l['t0'])
    if cta and last['id'] != cta:
        bad.append(f"{last['id']} is spoken after the CTA {cta}")
    return not bad, '; '.join(bad) or (f"the freeze holds from frame {fz['f0']} to the last frame; "
                                       + (f'the CTA {cta} is the last line' if cta else 'no cta.line to check (has_cta covers it)')), {}


def shot_count(q, p):
    shots = q.spec.get('shots') or []
    ins = [s['id'] for s in shots if (s.get('camera') or {}).get('preset') == 'insert' or s.get('insert')]
    main = len(shots) - len(ins)
    ok = (p.get('main') is None or within(main, p['main'])) and len(ins) <= (p.get('maxInserts') if p.get('maxInserts') is not None else 99)
    return ok, f"{main} main shots (range {p.get('main') and rng(p['main'])}), {len(ins)} inserts (max {p.get('maxInserts')})", {}


def locked_decals(q, p):
    ks = q.who(p.get('roles'))
    if not ks:
        return True, f"no {p.get('roles')} in the cast (nothing to check)", {}
    bad = []
    for k in ks:
        seen = set()
        for s in q.spec.get('shots') or []:
            e = (s.get('cast') or {}).get(k)
            if e is None:
                continue
            seen.add(e.get('decal', 'default'))
            for a in s.get('actions') or []:
                if a.get('who') == k and a.get('do') in (('decal', 'emote', 'expression') if p.get('allowBlink') else ('decal', 'blink', 'emote', 'expression')):
                    bad.append(f"{s['id']}: {k} {a['do']}")
        spec = ((q.r.get('cast') or {}).get(k) or {}).get('spec') or {}
        if 'decals' in spec and not spec['decals']:  # a character with `decals: []` has no face to print ('default' = none)
            seen.discard('default')
        if q.roles.get(k) in (p.get('faceless') or ['threat']) and seen - {'none', None}:  # faceless: roles that show no decal (default the threat)
            bad.append(f'{k} ({q.roles.get(k)}) wears a decal {sorted(map(str, seen))}')
        elif len(seen) > 1:
            bad.append(f'{k} changes decal across shots {sorted(map(str, seen))}')
    return not bad, '; '.join(bad) or f"{', '.join(ks)}: one decal, no changes or blinks", {}


STOP = set('a an and the of to in on at is are was were be it its this that with for as by i my me we our you your he his she her they them their so but or not no all just'.split())


def _content(text):
    return [w for w in (x.lower().strip(".,!?;:'\"…-") for x in words_of(text)) if len(w) >= 3 and w not in STOP]


def hook_starts(q, p):
    lab = p.get('label', 'hook')
    b = next((b for b in q.tl['beats'] if q.beat_label(b['id']) == lab), None)
    if not b:
        return False, f'no beat labelled {lab!r}', {}
    ls = sorted((l for l in q.tl['lines'] if l['beat'] == b['id']), key=lambda l: l['t0'])
    if not ls:
        return False, f"{b['id']} has no lines", {}
    want = ' '.join(words_of(p['text'])).lower().strip(',.')
    got = ' '.join(words_of(ls[0]['text'])).lower()
    ok = got.replace(',', '').startswith(want.replace(',', ''))
    return ok, f"{ls[0]['id']}: {ls[0]['text']!r} (must start {p['text']!r})", {}


def callback_line(q, p):
    hb = next((b for b in q.tl['beats'] if q.beat_label(b['id']) == p.get('hookLabel', 'hook')), None)
    cb = next((b for b in q.tl['beats'] if q.beat_label(b['id']) == p.get('ctaLabel', 'cta')), None)
    if not hb:
        return False, 'no hook beat', {}
    hook = {w for l in q.tl['lines'] if l['beat'] == hb['id'] for w in _content(l['text'])}
    rest = [l for l in q.tl['lines'] if not cb or l['beat'] != cb['id']]
    if not rest:
        return False, 'no lines before the CTA', {}
    last = max(rest, key=lambda l: l['t0'])
    shared = sorted(hook & set(_content(last['text'])))
    n = p.get('minWords', 2)
    return len(shared) >= n, f"{last['id']}: {last['text']!r} repeats {shared} of the hook's {sorted(hook)} (min {n})", {}


def min_screen_gap(q, p):
    th = q.who(p.get('role'))
    others = q.who(p.get('others'))
    if not th or not others:
        return True, f"no {p.get('role')} with others on screen (nothing to check)", {}
    worst, bad = None, []
    for fi in range(q.N):
        for t in th:
            a = q.screen_box(fi, f'{t}.body')
            if not a:
                continue
            for o in others:
                b = q.screen_box(fi, f'{o}.body')
                if not b:
                    continue
                gap = max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3])
                if worst is None or gap < worst[0]:
                    worst = (gap, fi, t, o)
                if gap < p['px']:
                    bad.append(fi)
    if worst is None:
        return True, 'never on screen together', {}
    return not bad, (f"smallest box gap {worst[0]:.0f} px ({worst[2]}/{worst[3]} on frame {worst[1]}; min {p['px']} px)"
                     + (f'; under on frames {runs(bad)}' if bad else '') + ' [bounding boxes: a coarse, conservative gap]'), {}


def threat_static(q, p):
    th = q.who(p.get('role'))
    if not th:
        return True, f"no {p.get('role')} in the cast (nothing to check)", {}
    tol = p.get('tolPx', 2)
    moves = set(p.get('exceptDo') or [])  # option: skip a shot where the role has one of these actions (it walks on purpose)
    acts = {sp['id']: sp.get('actions') or [] for sp in q.spec.get('shots') or []}
    worst = []
    for s in q.tl['shots']:
        objs = (q.tracks.get(s['id']) or {}).get('objects') or {}
        for t in th:
            if moves and any(a.get('who') == t and a.get('do') in moves for a in acts.get(s['id'], [])):
                continue
            bs = [b for b in objs.get(f'{t}.body') or [] if b]
            if len(bs) < 2:
                continue
            a = np.array(bs, float)
            mv = float(np.abs(a - a[0]).max())
            worst.append((mv, s['id'], t))
    if not worst:
        return True, 'the threat is never on screen', {}
    m = max(worst)
    return m[0] <= tol, f"largest move within a shot {m[0]:.1f} px ({m[2]} in {m[1]}; tolerance {tol} px, picture before the edit fx)", {}


def silence_before_peak(q, p):
    t = (q.tl.get('marks') or {}).get(p.get('mark', 'peak'))
    if t is None:
        return False, f"no mark {p.get('mark', 'peak')!r} in video.yaml marks", {}
    x, sr = q.mix
    lim = 10 ** (q.Qc.get('silence', {}).get('mixBelowDb', -90) / 20)
    i = int(t * sr) - int(0.005 * sr)  # 5 ms guard: the peak's own attack
    loud = np.nonzero(np.abs(x[:max(0, i)]).max(1) > lim)[0]
    run_s = (i - (loud[-1] + 1 if len(loud) else 0)) / sr
    return within(run_s, p['seconds'], 0.01), f"{run_s:.2f} s of silence before {p.get('mark', 'peak')} at {t:.2f} s (range {rng(p['seconds'])} s)", {}


def peak_loudest(q, p):
    t = (q.tl.get('marks') or {}).get(p.get('mark', 'peak'))
    if t is None:
        return False, f"no mark {p.get('mark', 'peak')!r} in video.yaml marks", {}
    x, sr = q.mix
    ts, M = S.momentary_series(x, sr)
    w0, w1 = q.Qc.get('peakWindow', [0.1, 0.45])
    inw = (ts - 0.4 >= t + w0 - 0.4) & (ts <= t + w1 + 0.4)
    if not inw.any():
        return False, 'no loudness frames at the peak', {}
    pk = float(M[inw].max())
    rest = float(M[~inw].max()) if (~inw).any() else -120
    return pk >= rest, f"momentary {pk:.1f} LUFS at the peak vs {rest:.1f} LUFS anywhere else", {}


def no_whisper(q, p):
    bad = [l['id'] for b in q.spec.get('beats') or [] for l in b.get('lines') or [] if 'whisper' in str(l.get('fx', ''))]
    return not bad, (f'whispered lines: {bad}' if bad else 'no whispered lines'), {}


def label_present(q, p):
    typ = p.get('type', 'label')
    labs = [o for o in q.captions.get('overlays', []) if o['type'] == typ]
    if not labs:
        return False, f'no {typ} overlay', {}
    o = labs[0]
    hook = next((b for b in q.tl['beats'] if q.beat_label(b['id']) == 'hook'), None)
    want = None
    if hook:
        nxt = next((s for s in q.tl['shots'] if s['f0'] >= hook['f1'] - 1), None)
        want = nxt['f0'] if nxt else None
    ok = (want is None or abs(o['f0'] - want) <= 1) and o['f1'] >= q.N - 1
    return ok, f"{typ} frames {o['f0']}-{o['f1']}" + (f' (first cut after the hook: {want})' if want is not None else ' (no hook beat labelled)'), {}


def tally_carries(q, p):
    k = p.get('key', 'tally')
    ty = p.get('type', 'tally')  # option: the overlay type that carries (e.g. a supply counter)
    t = [o for o in q.captions.get('overlays', []) if o['type'] == ty]
    if not t:
        return False, f'no {ty} overlay', {}
    c = q.carry.get(k)
    start = t[0].get('start')
    if not c:
        return True, f'{ty} starts at {start}; no carry.yaml {k} entry (first video of the series?)', {}
    return start == c.get('count'), f"{ty} starts at {start}; carry.yaml {k}.count {c.get('count')}", {}


def captions_spell_script(q, p):
    use = q.cfg['captions'].get('useDigits', True)
    by = {}
    for c in q.captions['captions']:
        by.setdefault(c['line'], []).append(c['text'])
    bad = []
    for l in q.tl['lines']:
        if l['id'] not in by:
            continue
        script = key(' '.join(t['text'] for t in display_tokens(l['text'].split(), use)))
        got = key(' '.join(by[l['id']]))
        if got != script:
            bad.append(f"{l['id']}: {' / '.join(by[l['id']])!r} vs {l['text']!r}")
    return not bad, '; '.join(bad) or f'{len(by)} lines spelled exactly, in order', {}


def caption_colours_max(q, p):
    mx = p.get('max', 2)
    worst, bad = 0, []
    for fi, boxes in enumerate(q.frame_boxes):
        cols = {c for b in boxes if b['kind'] == 'caption' for c in b.get('colours') or []}
        worst = max(worst, len(cols))
        if len(cols) > mx:
            bad.append(fi)
    return not bad, f'at most {worst} spoken-caption colours on screen (max {mx})' + (f'; over on {runs(bad)}' if bad else ''), {}


def music_under_voice(q, p):
    st, sr = q.stems, q.mix[1]
    faint = {c['id'] for c in q.cues.get('cues', []) if c.get('kind') == 'music' and c.get('faint')}
    lo, hi = rng(p['range'])
    rows, bad = [], []
    for l in q.tl['lines']:
        i0, i1 = int(l['t0'] * sr), int(l['t1'] * sr)
        v, m = S.db(st['voice'][i0:i1]), S.db(st['music'][i0:i1])
        if m < -100:
            continue  # no music under this line
        beds = [c for c in q.cues.get('cues', []) if c.get('kind') == 'music' and c['t'] < l['t1'] and c['end'] > l['t0']]
        if beds and all(c['id'] in faint for c in beds):
            continue
        d = v - m
        rows.append({'line': l['id'], 'under_db': round(d, 2)})
        if not lo - 0.05 <= d <= hi + 0.05:
            bad.append(f"{l['id']} {d:.1f} dB")
    if not rows:
        return True, 'no music under any line', {}
    us = [r['under_db'] for r in rows]
    return not bad, f'music {min(us):.1f}-{max(us):.1f} dB under the voice over {len(rows)} lines (range {lo}-{hi} dB)' + (
        f"; outside: {', '.join(bad)}" if bad else '') + ' [mean power, pre-master stems]', {'lines': rows}


def only_roles_speak(q, p):
    """Only the listed roles have lines (a narrator-only format: everyone else acts). params.roles: the allowed roles."""
    allowed = set(p.get('roles') or [])
    lines = q.tl['lines']
    bad = [f"{l['id']} ({l['who']}: {q.roles.get(l['who'])})" for l in lines if q.roles.get(l['who']) not in allowed]
    if bad:
        return False, f"{len(bad)} of {len(lines)} lines by other roles: " + ', '.join(bad[:6]), {'bad': bad}
    return True, f"all {len(lines)} lines by {', '.join(sorted(allowed))}", {}


def one_voice_per_character(q, p):
    m = q.json('audio/measured.json', 'audio/measured.json')['lines']
    who = {l['id']: l['who'] for l in q.tl['lines']}
    voices, speeds = {}, {}
    for lid, r in m.items():
        w = who.get(lid)
        if not w:
            continue
        voices.setdefault(w, set()).add(str(r.get('voice', '')).split('@')[0].strip())
        speeds.setdefault(w, set()).add(r.get('speed'))
    bad = [f'{w}: voices {sorted(v)}' for w, v in voices.items() if len(v) > 1]
    if not q.cfg.get('voices', {}).get('fitSpeed', True):
        bad += [f'{w}: speeds {sorted(s)}' for w, s in speeds.items() if len(s) > 1]
    return not bad, '; '.join(bad) or ', '.join(f'{w} {next(iter(v))}' for w, v in voices.items()), {}


def grounded_check(q, p):
    """Everyone stands on something: probe/ground.json (npm run probe) measured, for every cast member every few
    frames, the gap from the bottom of the legs to the first solid surface below. Fails on a float over `tol` (two
    samples or more) that no fly/jump/ride/`air: true` explains, on a sink deeper than `sinkTol` lasting `sinkSeconds`,
    and on a shot whose rendered clip changed after it was probed (its render-cache key no longer matches)."""
    g = {**(q.Qc.get('grounded') or {}), **(p or {})}
    tol, sink_tol, sink_s = float(g.get('tol', 0.25)), float(g.get('sinkTol', 0.5)), float(g.get('sinkSeconds', 0.4))
    rep = q.json('probe/ground.json', 'floor probe report (npm run probe -- <project> <video>)')
    step = int(rep.get('step') or 3)
    cache = Path(q.paths['cache']) / 'shots'
    stale, floats, sinks, worst_f, worst_s = [], [], [], 0.0, 0.0
    if float(rep.get('tol', tol)) > tol:
        stale.append(f"report made at tol {rep.get('tol')} (> {tol})")
    for sh in q.tl['shots']:
        sid, r = sh['id'], rep.get('shots', {}).get(sh['id'])
        clip = q.build / 'clips' / f'{sid}.mp4'
        if r is None:
            stale.append(f'{sid} not probed')
            continue
        key = cache / f"{r.get('hash')}.mp4"
        if not clip.exists() or not key.exists() or not os.path.samefile(clip, key):
            stale.append(f'{sid} changed since probed')
            continue
        for who, pts in (r.get('gaps') or {}).items():
            runs, cur = [], None
            for pt in pts:
                gap = pt.get('gap')
                kind = None if gap is None or pt.get('air') else 'float' if gap > tol else 'sink' if gap < -sink_tol else None
                if kind and cur and cur[0] == kind:
                    cur[2], cur[3], cur[4] = pt['f'], cur[3] + 1, (max if kind == 'float' else min)(cur[4], gap)
                    continue
                if cur:
                    runs.append(cur)
                cur = [kind, pt['f'], pt['f'], 1, gap] if kind else None
            if cur:
                runs.append(cur)
            for kind, f0, f1, n, w in runs:
                secs = (f1 - f0 + step) / q.fps
                txt = f"{sid} {who} {'nothing below' if w >= 999 else f'{abs(w):.2f}'} f{f0}-{f1}"
                if kind == 'float' and n >= 2:
                    floats.append(txt)
                    worst_f = max(worst_f, w)
                elif kind == 'sink' and secs >= sink_s - 1e-6:
                    sinks.append(txt)
                    worst_s = min(worst_s, w)
    ok = not (stale or floats or sinks)
    probed = sum(1 for sh in q.tl['shots'] if sh['id'] in rep.get('shots', {}))
    msg = (f"{probed}/{len(q.tl['shots'])} shots probed every {step} frames; {len(floats)} unexplained float(s) over {tol}"
           f"{f' (worst {worst_f:.2f}: ' + '; '.join(floats[:4]) + ')' if floats else ''}, {len(sinks)} sink(s) deeper than "
           f"{sink_tol} for {sink_s} s{f' (worst {abs(worst_s):.2f}: ' + '; '.join(sinks[:4]) + ')' if sinks else ''}"
           + (f"; STALE, re-run npm run probe: {'; '.join(stale[:6])}{' ...' if len(stale) > 6 else ''}" if stale else ''))
    return ok, msg, {'floats': floats, 'sinks': sinks, 'stale': stale, 'tol': tol, 'sinkTol': sink_tol, 'sinkSeconds': sink_s}


CHECKS = {f.__name__: f for f in [
    runtime_range, narrator_wps, beat_count, beat_seconds, hook_seconds, narration_no_digits, has_cta, has_end_card,
    has_freeze, freeze_last, shot_count, locked_decals, min_screen_gap, threat_static, silence_before_peak, peak_loudest,
    no_whisper, label_present, tally_carries, captions_spell_script, caption_colours_max, music_under_voice,
    one_voice_per_character, hook_starts, callback_line, only_roles_speak]}

# (id, function, rule, params): run on every video, before the format's build-fail rules
CORE = [
    ('frames', frames_check, 'G/H1: the final MP4 has exactly the timeline\'s frames; audio as long as the video', {}),
    ('encode', encode_check, 'G: libx264 High yuv420p bt709, the export size and fps, AAC 320k 48 kHz stereo, +faststart', {}),
    ('size', size_check, 'G: the final file under cfg.export.maxMB', {}),
    ('av-sync', av_sync_check, 'H1: the MP4\'s sound lines up with mix/mix.wav (cross-correlation at avSyncPoints windows)', {}),
    ('loudness-mix', loudness_mix_check, 'E3: mix.wav at cfg.mix.lufs within lufsTol, true peak under truePeakWav', {}),
    ('loudness-mp4', loudness_mp4_check, 'E3/H1: the MP4 within mp4LufsTol of cfg.mix.lufs, true peak under truePeakMp4', {}),
    ('silence', silence_check, 'H1/E1: scripted silences: fx and music exactly 0, the mix below silence.mixBelowDb', {}),
    ('sii', sii_check, 'H1: every line intelligible in the mix (extended SII over cfg.qa.sii.fail)', {}),
    ('sfx-sync', sfx_sync_check, 'H1/E2: every sound effect starts within cfg.qa.syncFrames of its placement', {}),
    ('captions', captions_check, 'F2-F4: caption timing (8-frame minimum, never two at once, early/late limits), sizes, coverage', {}),
    ('layout', layout_check, 'F1/F6: every caption and overlay inside the safe zone, no overlaps, clear of faces', {}),
    ('grounded', grounded_check, 'Core: nobody floats without a reason (fly, jump, ride, air) or sinks into the floor; from probe/ground.json (npm run probe)', {}),
    ('music-under-voice', music_under_voice, 'E1/H1: music 15-20 dB under the voice on every line', {'range': 'cfg.sound.musicUnderVoiceDb'}),
]
