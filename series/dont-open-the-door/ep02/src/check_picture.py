#!/usr/bin/env python3
"""Part 2 ("Your Own Voice", story v2): the picture checks (VIDEO_RULES step 5, H1 'Captions' + 'Layout', C4, C5, F1-F6)
on what src/edit.py made: render/picture.mp4 (the pixels), edit/captions.json and edit/overlays.json (every caption and
every overlay box, per run of frames), against edit/timeline.json, beats.json, audio/word_times.json, edit/tracks.json and
src/data.py. Prints PASS / FAIL / INFO lines with the measured values and lists every exception; exit status 1 on a FAIL.
Writes the two check sheets (phone size, 270x480 per frame, boxes drawn):

    final/caption-check-sheet.jpg   every caption chunk (spoken and sound) on its 4th frame: its box (green), the safe
                                    zone (cyan), the keep-clear areas (faces magenta: a tracked head box below its top 28%, which is hair or
                                    beanie; S12's back of Brody's head magenta too; light pool and hands orange), the
                                    other overlays (yellow)
    final/overlay-check-sheet.jpg   every edit_only event (and the knocks' edit parts) on its own frame, same colours

    tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/check_picture.py [--no-pixels]

The pixel checks rebuild the frame the edit should have made WITHOUT its overlays (src/edit.py's own picture path: the
clip frame, the grade, the punch-ins, the shakes, the freeze) for every event frame, every cut and the grade samples, and
compare it with render/picture.mp4 at half size: outside every box the two must match (the file is the edit, nothing
else drawn); inside an element's box they must differ (the element is really on screen). Local maths, not AI output.
"""
import argparse
import json
import math
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

EP = Path(__file__).resolve().parents[1]
ROOT = EP.parents[2]
sys.path.insert(0, str(EP / 'src'))
import edit as E  # noqa: E402
import data as D  # noqa: E402
from edit import (FPS, H, SAFE, W, chunk_word_spans, display_words, key, onset_frame, parse_plan)  # noqa: E402

FONT = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
TW, TH = 270, 480  # phone-size tiles
HW, HH = W // 2, H // 2  # pixel checks at half size
FACE_TOP = 0.28  # a tracked head box's top part that is hair or beanie, not face (the face decal sits below it)
results = []


def report(name, ok, measured):
    tag = 'INFO' if ok is None else 'PASS' if ok else 'FAIL'
    results.append((tag, name, measured))
    print(f'{tag}  {name}: {measured}')


def runs(frames):
    """[(a, b)] inclusive runs of consecutive frame numbers."""
    out = []
    for f in sorted(frames):
        if out and f == out[-1][1] + 1:
            out[-1][1] = f
        else:
            out.append([f, f])
    return [tuple(r) for r in out]


def fmt_runs(frames, n=6):
    r = runs(frames)
    s = ', '.join(f'f{a}' if a == b else f'f{a}-{b}' for a, b in r[:n])
    return s + (f' (+{len(r) - n} more)' if len(r) > n else '')


def base_name(name):
    return re.sub(r' \[\d+\]$', '', name)


def inter(a, b):
    return max(0.0, min(a[2], b[2]) - max(a[0], b[0])) * max(0.0, min(a[3], b[3]) - max(a[1], b[1]))


def luma(a):
    a = a.astype(np.float32)
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def half(im):
    return np.asarray(im.resize((HW, HH), Image.BOX), np.int16)


def box_mask(boxes, scale=1.0, grow=0, shape=(H, W)):
    m = np.zeros(shape, bool)
    for b in boxes:
        x0, y0 = max(0, int((b[0] - grow) * scale)), max(0, int((b[1] - grow) * scale))
        x1, y1 = min(shape[1], int(math.ceil((b[2] + grow) * scale))), min(shape[0], int(math.ceil((b[3] + grow) * scale)))
        m[y0:y1, x0:x1] = True
    return m


class Checker:
    def __init__(self):
        self.ed = E.Edit()
        ed = self.ed
        self.tl, self.FE, self.N = ed.tl, ed.FE, ed.N
        self.caps = json.loads((EP / 'edit' / 'captions.json').read_text())['captions']
        self.ov = json.loads((EP / 'edit' / 'overlays.json').read_text())
        self.tracks = json.loads((EP / 'edit' / 'tracks.json').read_text())
        self.beats = {b['id']: b for b in json.loads((EP / 'beats.json').read_text())['beats']}
        self.WT = defaultdict(list)
        for ln in json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']:
            self.WT[ln['beat']].append(ln)
        # every box per frame: (name, element, kind, group, box, checked)
        self.boxes = defaultdict(list)
        for r in self.ov['boxes']:
            for f in range(r['frames'][0], r['frames'][1] + 1):
                self.boxes[f].append((r['name'], base_name(r['name']), r['kind'], r['group'], tuple(r['box']), r['checked']))
        self.texts = defaultdict(list)
        for r in self.ov['texts']:
            for f in range(r['frames'][0], r['frames'][1] + 1):
                self.texts[f].append((r['element'], r['text']))
        self.spoken = [c for c in self.caps if c['kind'] == 'spoken']
        self.sound = [c for c in self.caps if c['kind'] == 'sound']

    # ------------------------------------------------------------------ keep-clear areas (screen pixels per frame)
    def keep_clear(self, fi):
        """[(label, kind, box)]: visible faces (tracked head boxes), S08's light pool (B11/B12), Milo's hands (S13a/b),
        the back of Brody's head in S12 and on the freeze (kind 'head': captions AND overlays keep off it); all mapped
        through the frame's view (punch-ins, shakes, the freeze punch-in)."""
        ed = self.ed
        seg = ed.seg_of(fi)
        sid, lf = seg['id'], fi - seg['f0']
        win = ed.view(fi, seg)
        mp = lambda b: (*ed.to_screen(win, b[:2]), *ed.to_screen(win, b[2:]))  # noqa: E731
        if seg['kind'] == 'freeze':  # the held S12 last frame: S12's keep-clear areas marked for the freeze
            s12 = ed.SEG['S12']
            out = []
            for kc in self.tracks['keep_clear']:
                if kc['segment'] == 'S12' and kc.get('freeze') and 'per_frame' in kc:
                    rows = self.per_frame(kc)
                    out.append((kc['name'], kc.get('kind', 'area'), mp(rows[s12['f1'] - s12['f0'] - 1])))
            return out
        if seg['kind'] != 'clip':
            return []
        out = []
        for who, rows in self.tracks['faces'].get(sid, {}).items():
            if lf < len(rows) and rows[lf]:  # the face: the head box below its top 28% (the hair / beanie)
                x0, y0, x1, y1 = rows[lf]
                out.append((f'{who} face', 'face', mp((x0, y0 + FACE_TOP * (y1 - y0), x1, y1))))
                out.append((f'{who} hair', 'hair', mp((x0, y0, x1, y0 + FACE_TOP * (y1 - y0)))))
        for kc in self.tracks['keep_clear']:
            if kc['segment'] != sid:
                continue
            if 'box' in kc:
                out.append((kc['name'], kc.get('kind', 'area'), mp(kc['box'])))
            else:
                rows = self.per_frame(kc)
                if lf < len(rows) and rows[lf]:
                    out.append((kc['name'], kc.get('kind', 'area'), mp(rows[lf])))
        return out

    def per_frame(self, kc):
        """A keep-clear entry's per-frame boxes: its 'per_frame' path ('segments.<SEG>.<key>') in tracks.json."""
        node = self.tracks
        for k in kc['per_frame'].split('.'):
            node = node[k]
        return node

    # ------------------------------------------------------------------ 1. the file
    def check_file(self):
        p = EP / 'render' / 'picture.mp4'
        if not p.exists():
            report('render/picture.mp4 exists', False, 'missing')
            return False
        pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-show_entries',
                                        'stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_packets,pix_fmt',
                                        '-of', 'json', str(p)], capture_output=True, text=True).stdout)['streams']
        v = [s for s in pr if s['codec_type'] == 'video']
        a = [s for s in pr if s['codec_type'] == 'audio']
        head = p.open('rb').read(1 << 16)
        crf = re.search(rb'crf=([\d.]+)', head)
        crf = float(crf.group(1)) if crf else None
        vs = v[0] if v else {}
        ok = (len(v) == 1 and not a and int(vs.get('nb_read_packets', 0)) == self.N == 2232 and vs.get('width') == W
              and vs.get('height') == H and vs.get('r_frame_rate') == '30/1' and vs.get('codec_name') == 'h264'
              and crf is not None and 14 <= crf <= 16)
        report('picture.mp4: 2232 frames, 1080x1920, 30 fps, x264 CRF 14-16, no sound', ok,
               f"{vs.get('nb_read_packets')} frames, {vs.get('width')}x{vs.get('height')}, {vs.get('r_frame_rate')}, "
               f"{vs.get('codec_name')} {vs.get('pix_fmt')}, crf {crf}, {len(a)} audio streams, {p.stat().st_size / 1e6:.0f} MB")
        segs = self.tl['segments']
        ok = (segs[0]['frame0'] == 0 and segs[-1]['frame1'] == self.N and all(x['frame1'] == y['frame0'] for x, y in zip(segs, segs[1:]))
              and sum(1 for s in segs if s['kind'] == 'clip') == 17)
        blk, frz = self.ed.SEG['BLACK'], self.ed.SEG['FREEZE']
        report('timeline: 17 clips + BLACK + FREEZE, back to back', ok,
               f"{len(segs)} segments; BLACK f{blk['f0']}-{blk['f1'] - 1}, FREEZE f{frz['f0']}-{frz['f1'] - 1}")
        return True

    # ------------------------------------------------------------------ 2. layout
    def check_layout(self):
        sx0, sy0, sx1, sy1 = SAFE
        out = defaultdict(set)
        for f, bs in self.boxes.items():
            for name, el, kind, grp, b, chk in bs:
                if chk and (b[0] < sx0 - 1 or b[1] < sy0 - 1 or b[2] > sx1 + 1 or b[3] > sy1 + 1):
                    out[el].add(f)
        report('safe zone (80,160)-(920,1420): every settled box inside (+-1 px)', not out,
               'all inside' if not out else '; '.join(f'{k} {fmt_runs(v)}' for k, v in out.items()))
        # overlaps between different elements (settled boxes); the end card's and the 3 HOURS EARLIER card's own parts
        # overlap by design (F6)
        ov, moving = defaultdict(set), defaultdict(set)
        for f, bs in self.boxes.items():
            for i in range(len(bs)):
                for j in range(i + 1, len(bs)):
                    A, B = bs[i], bs[j]
                    if A[1] == B[1] or (A[3] and A[3] == B[3] and A[3] in ('endcard', 'card')):
                        continue
                    if inter(A[4], B[4]) > 0:
                        pair = tuple(sorted((A[1], B[1])))
                        (ov if A[5] and B[5] else moving)[pair].add(f)
        report('no overlaps between settled elements', not ov,
               'none' if not ov else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in sorted(ov.items())))
        if moving:
            report('overlaps while an element moves (pop-in, slide, fly; not settled)', None,
                   '; '.join(f'{a} x {b} {fmt_runs(v, 3)}' for (a, b), v in sorted(moving.items())))
        # keep-clear: captions (spoken and sound) off faces, the light pool and Milo's hands; overlays off faces
        cap_bad, ovl_bad, hair, n_frames = defaultdict(set), defaultdict(set), defaultdict(set), 0
        for f in range(self.N):
            kc = self.keep_clear(f)
            if not kc:
                continue
            n_frames += 1
            for name, el, kind, grp, b, chk in self.boxes.get(f, []):
                if not chk:
                    continue
                for lab, kk, kb in kc:
                    if inter(b, kb) > 0:
                        if kk == 'hair':
                            hair[(el if kind != 'caption' else 'caption ' + el, lab)].add(f)
                        elif kind in ('caption', 'sound'):
                            cap_bad[(el if kind == 'sound' else 'caption ' + el, lab)].add(f)
                        elif kk in ('face', 'head'):
                            ovl_bad[(el, lab)].add(f)
        report('captions keep clear of faces, the B11/B12 light pool, Milo\'s clamped hands (S13a/S13b) and the back of '
               'Brody\'s head (S12 + freeze)', not cap_bad,
               f'{n_frames} frames with keep-clear areas; ' + ('no caption touches one' if not cap_bad else
                                                              '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in cap_bad.items())))
        report('overlays keep clear of the visible faces and the back of Brody\'s head (S12 + freeze: the beanie and head '
               'that show the hand on the knob is his)', not ovl_bad,
               'none touches a face or S12\'s head' if not ovl_bad else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in ovl_bad.items()))
        if hair:
            report('boxes over the top of a head box (hair / beanie, above the face)', None,
                   '; '.join(f'{a} x {b} {fmt_runs(v, 3)}' for (a, b), v in sorted(hair.items())))

    # ------------------------------------------------------------------ 2b. the freeze (C5)
    def check_freeze(self):
        """C5 on every freeze frame: the captions, the top label and the corner tally are off (the tally: the creator's
        decision at the rough cut); the only captions are the CTA's (B20), under the end card; the corner clock stays (the
        script: 'Clock 5:59 AM'); nothing else but the freeze circle and the end card's parts is drawn."""
        f0 = self.ed.f_freeze
        allowed = {'clock', 'freeze circle', 'end card', 'heart', 'CTA 1', 'CTA 2'}
        off, other, not_cta, over_card, no_clock = defaultdict(set), defaultdict(set), defaultdict(set), set(), set()
        for f in range(f0, self.N):
            bs = self.boxes.get(f, [])
            card = [b for _, el, kind, grp, b, _ in bs if el == 'end card']
            card_bottom = max((b[3] for b in card), default=None)
            if not any(el == 'clock' for _, el, *_ in bs):
                no_clock.add(f)
            for name, el, kind, grp, b, chk in bs:
                if el in ('tally', 'label'):
                    off[el].add(f)
                elif kind in ('caption', 'sound'):
                    if not name.startswith('B20 '):
                        not_cta[name].add(f)
                    elif card_bottom is not None and b[1] < card_bottom:
                        over_card.add(f)
                elif el not in allowed:
                    other[el].add(f)
            for el, txt in self.texts.get(f, []):
                if el in ('tally', 'label'):
                    off[el + ' text'].add(f)
        ok = not (off or other or not_cta or over_card or no_clock)
        report(f'C5 freeze f{f0}-{self.N - 1}: top label and corner tally off, captions off but the CTA\'s (under the end '
               f'card), the corner clock on', ok,
               '; '.join([f'{k} on {fmt_runs(v)}' for k, v in off.items()]
                         + [f'{k} on {fmt_runs(v)}' for k, v in other.items()]
                         + [f'caption {k} {fmt_runs(v)}' for k, v in not_cta.items()]
                         + ([f'CTA caption over the card {fmt_runs(over_card)}'] if over_card else [])
                         + ([f'no clock {fmt_runs(no_clock)}'] if no_clock else []))
               or f"{self.N - f0} frames: clock, freeze circle, end card, B20's CTA captions only (each below the card)")

    # ------------------------------------------------------------------ 3. captions
    def check_captions(self):
        ed = self.ed
        bad_text, bad_time, bad_style, late = [], [], [], []
        n = 0
        by_beat = defaultdict(list)
        for c in self.spoken:
            by_beat[c['beat']].append(c)
        for bid, lines in sorted(self.WT.items()):
            b = self.beats[bid]
            lines = sorted(lines, key=lambda l: l['t0'])
            words = [w for l in lines for w in l['words']]
            chunks, base, kw, extras = parse_plan(b)
            disp = display_words(' '.join(w['w'] for w in words))
            if key(' '.join(chunks)) != key(' '.join(x for x in disp if x)):
                bad_text.append(f'{bid}: plan {chunks} != words')
            spans = chunk_word_spans(bid, disp, chunks)
            got = sorted(by_beat.get(bid, []), key=lambda c: c['first_frame'])
            if len(got) != len(chunks):
                bad_text.append(f'{bid}: {len(got)} chunks drawn, plan has {len(chunks)}')
                continue
            for c, ch, (i0, i1) in zip(got, chunks, spans):
                n += 1
                if key(c['text']) != key(ch) or [w['w'] for w in words[i0:i1]] != c['words']:
                    bad_text.append(f"{bid} {c['text']!r} vs plan {ch!r} / words {[w['w'] for w in words[i0:i1]]}")
                wf = onset_frame(words[i0]['start'])
                if c['first_frame'] < wf:
                    bad_time.append(f"{bid} {c['text']!r} on f{c['first_frame']} before its word (f{wf}, {words[i0]['start']:.3f} s)")
                elif c['first_frame'] > wf:
                    late.append(f"{bid} {c['text']!r} +{c['first_frame'] - wf}")
                    if c['first_frame'] - wf > 3:
                        bad_time.append(f"{bid} {c['text']!r} {c['first_frame'] - wf} frames late")
            # colours (F3): narrator white + yellow/red key words; Brody green; copy lines purple italic + jitter
            spk = lines[0]['speaker']
            cols = {x for c in got for x in c['colours']}
            want_base = {'NARRATOR': '#FFFFFF', 'BRODY': E.HEX(E.GREEN)}.get(spk, E.HEX(E.PURPLE))
            if base is not None:
                want_base = E.HEX(base)
            want = {want_base} | {E.HEX(v) for v in kw.values()}
            if cols != want and not (cols <= want and want_base in cols):
                bad_style.append(f'{bid} ({spk}): colours {sorted(cols)} vs plan {sorted(want)}')
            if spk.startswith('GUEST') and not all(c['style']['italic'] and c['style']['jitter'] for c in got):
                bad_style.append(f'{bid}: copy line not purple italic with jitter')
            if spk in ('NARRATOR', 'BRODY') and any(c['style']['italic'] or c['style']['jitter'] for c in got):
                bad_style.append(f'{bid}: {spk} line italic/jittered')
        report('caption text = its words (beats.json chunks over audio/word_times.json, digits per F3)', not bad_text,
               f'{n} spoken chunks in {len(self.WT)} beats' + (f'; MISMATCH {bad_text}' if bad_text else ''))
        report("each chunk pops on its first word's onset frame (floor(onset*30)), never before it", not bad_time,
               f"{n - len(late)} on the frame, {len(late)} pushed later by F4 step 3 ({', '.join(late)})"
               + (f'; BAD {bad_time}' if bad_time else ''))
        report('caption colours and styles (F3)', not bad_style, 'narrator white + yellow/red key words, Brody green, '
               'copy lines purple italic with the 2-frame jitter' + (f'; BAD {bad_style}' if bad_style else ''))
        # sound captions (F5): red, on their knock's frame, the plan's words
        plan = parse_plan(self.beats['B18'])[3].get('sound', '')
        want = re.findall(r"[A-Z][A-Z' ]*[.!?]", plan.split(':', 1)[1]) if ':' in plan else []
        got = [c['text'] for c in sorted(self.sound, key=lambda c: c['first_frame'])]
        ok = got == want and all(c['colours'] == [E.HEX(E.RED)] and c['first_frame'] == self.FE[c['event']] for c in self.sound)
        report('sound captions (F5): the plan\'s words, red, on their knock frames', ok,
               '; '.join(f"{c['event']} {c['text']} f{c['first_frame']}-{c['last_frame']} ({c['last_frame'] - c['first_frame'] + 1} fr, "
                         f"{c['style']['size_px']} px)" for c in self.sound) + f'; plan {want}')
        # F4: >= 8 frames each; one caption at a time
        lens = [(c['last_frame'] - c['first_frame'] + 1, c['beat'], c['text']) for c in self.caps]
        short = [x for x in lens if x[0] < 8]
        report('every caption up >= 8 frames (F4)', not short,
               f'min {min(lens)[0]} frames ({min(lens)[1]} {min(lens)[2]!r})' + (f'; SHORT {short}' if short else ''))
        on = defaultdict(list)
        for c in self.caps:
            for f in range(c['first_frame'], c['last_frame'] + 1):
                on[f].append(c['text'])
        two = {f for f, v in on.items() if len(v) > 1}
        report('never two captions on screen at once', not two, 'none' if not two else fmt_runs(two))
        # captions drawn exactly where the records say (overlays.json boxes on every frame of each chunk)
        miss = []
        for c in self.caps:
            nm = f"{c['beat']} {c['text']}" if c['kind'] == 'spoken' else f"{c['event']} {c['text']}"
            fr_ = [f for f in range(c['first_frame'], c['last_frame'] + 1) if not any(b[0] == nm for b in self.boxes.get(f, []))]
            if fr_:
                miss.append(f'{nm} {fmt_runs(fr_, 2)}')
        report('every caption has its box on every one of its frames (overlays.json)', not miss, 'all' if not miss else miss)
        # the copy lines (purple) are never on before their word either (covered above); print the pop offsets
        report('chunk timing summary', None,
               f"{len(self.spoken)} spoken + {len(self.sound)} sound captions, f{min(c['first_frame'] for c in self.caps)}-"
               f"f{max(c['last_frame'] for c in self.caps)}; holds {min(lens)[0]}-{max(lens)[0]} frames")

    # ------------------------------------------------------------------ 4. texts (spelling) and F4 flashes
    def check_texts(self):
        blob = ' '.join(D.OVERLAYS) + ' ' + ' '.join(D.RULES_OVERLAY) + ' ' + ' '.join(r[2] for r in D.CTA_ALTERNATES)
        bad, gen = [], set()
        f_rs, f_rl = self.FE['race-start'], self.FE['race-lands']
        for r in self.ov['texts']:
            el, t = r['element'], r['text']
            if el in ('caption', 'sound'):
                continue
            if t in blob:
                continue
            a, b = r['frames']
            if el == 'clock' and re.fullmatch(r'\d:\d\d AM', t) and f_rs <= a and b < f_rl:
                h, m = map(int, t[:-3].split(':'))
                if 183 <= h * 60 + m <= 358:
                    gen.add(t); continue
            if el == 'battery' and re.fullmatch(r'\d+%', t) and f_rs <= a and b < f_rl and 1 <= int(t[:-1]) <= 61:
                gen.add(t); continue
            bad.append(f'{el} {t!r} f{a}-{b}')
        els = sorted({r['element'] for r in self.ov['texts'] if r['element'] not in ('caption', 'sound')})
        report('overlay text spelled as in data.py (OVERLAYS, RULES_OVERLAY, CTA)', not bad,
               f"{len(els)} elements ({', '.join(els)}); {len(gen)} generated race values (clock 3:03->5:58, battery 61%->1%)"
               + (f'; NOT IN data.py: {bad}' if bad else ''))
        allt = ' '.join(r['text'] for r in self.ov['texts']) + ' ' + ' '.join(c['text'] for c in self.caps)
        hits = re.findall('rob' + 'lox', allt, re.I)  # the platform name (spelled in two parts so this file never shows it)
        report('no brand or platform name on screen', not hits, f'{len(hits)} hits')
        # F4: no flash under 8 frames: every element's on-screen runs, gaps (off-and-back-on) and fixed-text states
        short, blink, state = [], [], []
        pres = defaultdict(set)
        for f, bs in self.boxes.items():
            for b in bs:
                pres[b[1]].add(f)
        for el, fs in pres.items():
            rs = runs(fs)
            for a, b in rs:
                if b - a + 1 < 8:
                    short.append(f'{el} f{a}-{b} ({b - a + 1})')
            for (a0, b0), (a1, b1) in zip(rs, rs[1:]):
                if a1 - b0 - 1 < 8:
                    blink.append(f'{el} off f{b0 + 1}-{a1 - 1}')
        for r in self.ov['texts']:
            el, t = r['element'], r['text']
            a, b = r['frames']
            if el in ('caption', 'sound') or t in gen or (el in ('clock', 'battery') and f_rs <= a and b < f_rl):
                continue  # the racing clock and battery change every frame by design (a counter, not a flash)
            if b - a + 1 < 8:
                state.append(f'{el} {t!r} f{a}-{b}')
        report('no flash under 8 frames (F4): elements, gaps and text states', not (short or blink or state),
               f'{len(pres)} elements' + (f'; SHORT {short}' if short else '') + (f'; BLINK {blink}' if blink else '')
               + (f'; STATE {state}' if state else ''))

    # ------------------------------------------------------------------ 5. events and tracks (records)
    def check_events(self):
        ed = self.ed
        edit_only = [e for e in self.tl['events'] if e['edit_only']]
        missing_map = [e['id'] for e in edit_only if e['id'] not in E.EVENT_VISUAL]
        self.event_rows = []
        bad = []
        for e in self.tl['events']:
            if not (e['edit_only'] or e['id'] in E.KNOCK_VISUAL):
                continue
            f = e['frame']
            have = {b[1] for b in self.boxes.get(f, [])}
            got, nope = [], []
            for v in E.EVENT_VISUAL.get(e['id']) or E.KNOCK_VISUAL[e['id']]:
                if v.startswith('picture:'):
                    if v.startswith('picture:no '):
                        el = v[len('picture:no '):]
                        (got if el not in have else nope).append(v)
                    else:
                        got.append(v)  # verified on the pixels (check_pixels)
                elif v in have:
                    got.append(v)
                else:
                    nope.append(v)
            self.event_rows.append((e['id'], f, e['segment'], got, nope))
            if nope:
                bad.append(f"{e['id']} f{f}: {nope}")
        report('every edit_only event (and the knocks\' edit parts) has its visual on its frame (records)',
               not bad and not missing_map,
               f"{len(self.event_rows)} events" + (f'; MISSING {bad}' if bad else '') + (f'; unmapped {missing_map}' if missing_map else ''))
        # tracked overlays on their objects
        tr = self.tracks
        s12 = tr['segments']['S12']
        fseg = ed.SEG['FREEZE']
        win = ed.view(self.N - 1, fseg)
        circ = ed.to_screen(win, self.tl['circle_xy'])
        msgs = []
        if s12.get('brass_image_centroid'):
            br = ed.to_screen(win, s12['brass_image_centroid'])
            dist = math.dist(circ, br)
            msgs.append(f'freeze circle ({circ[0]:.1f}, {circ[1]:.1f}) vs measured brass ({br[0]:.1f}, {br[1]:.1f}): {dist:.1f} px')
            ok_f = dist <= 4
        else:
            ok_f = False
        s11, ref = tr['segments']['S11'], ed.s11_ref
        lf0 = ref['lf']
        res_pp, res_hm = [], []
        for lf in range(lf0, ed.SEG['S11']['frames']):
            M, s = ed.s11_map(lf)
            res_pp.append(math.dist(M(ref['pp']), s11['peephole'][lf]))
            res_hm.append(math.dist(M(ref['hm']), s11['hallMouth'][lf]))
        msgs.append(f"S11 circle on the tracked peephole: max {max(res_pp):.1f} px; arrow tail on the tracked hall mouth: max "
                    f"{max(res_hm):.1f} px (similarity fit over lf {lf0}-{ed.SEG['S11']['frames'] - 1})")
        s05 = tr['segments']['S05']
        msgs.append(f"S05 circles centred on S05-track.json's frontKnob/leafCircle every frame (fade from lf {s05['fade_from']})")
        # S08: the name tag's arrow over Brody's head (punched)
        pn = ed.PUNCH['punch-nuggets']
        gaps = []
        for f in range(pn['frame'], pn['to_frame']):
            seg = ed.SEG['S08']
            lf = f - seg['f0']
            hb = tr['segments']['S08']['brodyHeadBox'][lf]
            w8 = ed.view(f, seg)
            top = ed.to_screen(w8, hb[:2])[1]
            tag = [b[4] for b in self.boxes.get(f, []) if b[1] == 'name tag']
            if tag:
                gaps.append(top - tag[0][3])
        if gaps:
            msgs.append(f'name tag bottom {min(gaps):.0f}-{max(gaps):.0f} px above Brody\'s head (punched)')
        report('tracked overlays sit on their objects (within a few px)', ok_f and max(res_pp) <= 3 and max(res_hm) <= 3
               and (not gaps or min(gaps) >= 0), '; '.join(msgs))

    # ------------------------------------------------------------------ 6. pixels
    def needed_frames(self):
        ed = self.ed
        need = {}
        for eid, f, *_ in self.event_rows:
            need.setdefault(f, set()).add('event')
        for s in ed.segs:
            need.setdefault(s['f0'], set()).add('cut')
            need.setdefault(s['f1'] - 1, set()).add('cut')
        # shake references (no shake) and grade samples (B14-B20 and two earlier shots)
        for e, (n, px, b) in E.SHAKES.items():
            need.setdefault(self.FE[e] + n + 2, set()).add('ref')
        self.grade_samples = {}
        for bid in ('B14', 'B15', 'B16', 'B17', 'B18', 'B19', 'B20', 'B06', 'B11'):
            b = self.beats[bid]
            fa, fb = E.fr(b['start']), E.fr(b['end'])
            cands = [f for f in range(fa, fb) if ed.seg_of(f)['kind'] == 'clip' and self.ed.view(f, ed.seg_of(f)) == (0.0, 0.0, W, H)]
            if cands:
                f = cands[len(cands) // 2]
                self.grade_samples[bid] = f
                need.setdefault(f, set()).add('grade')
        f_set = self.FE['freeze']
        for f in (f_set + 10, f_set + 15, self.FE['cta'] - 1, self.FE['cta'] + 6):
            need.setdefault(f, set()).add('freeze')
        return need

    def underlays(self, need):
        """The edit's own picture WITHOUT overlays for every needed frame (half size), plus, for the clip frames, the
        un-graded picture (grade check) and the un-moved graded frame (punch and shake check)."""
        ed = self.ed
        out, face_res, brass_res = {}, [], None
        for seg in ed.segs:
            fs = sorted(f for f in need if seg['f0'] <= f < seg['f1'])
            if not fs:
                continue
            if seg['kind'] == 'clip':
                dec = E.Decoder(EP / seg['clip'])
                for lf in range(fs[-1] - seg['f0'] + 1):
                    raw = dec.read()
                    f = seg['f0'] + lf
                    if f not in need:
                        continue
                    graded = ed.grade.apply(raw.copy(), seg['id'], lf)
                    plain = graded.copy()
                    if seg['id'] == 'S10':
                        ed.s10_battery(graded, lf)
                    under, win = ed.picture(f, seg, graded)
                    rec = {'under': half(under), 'plain': half(plain), 'win': win, 'seg': seg['id'], 'lf': lf}
                    if 'grade' in need[f] or seg['id'] == 'S10':
                        rec['raw_under'] = half(ed.picture(f, seg, raw)[0])
                    if 'grade' in need[f]:
                        # faces untouched: inner 60% of each visible face box, graded vs raw (full res, same view)
                        g, r_ = np.asarray(graded, np.int16), np.asarray(raw, np.int16)
                        for who, rows in self.tracks['faces'].get(seg['id'], {}).items():
                            b = rows[lf] if lf < len(rows) else None
                            if b:
                                x0, y0, x1, y1 = b
                                dx, dy = (x1 - x0) * 0.2, (y1 - y0) * 0.2
                                sl = (slice(int(y0 + dy), int(y1 - dy)), slice(int(x0 + dx), int(x1 - dx)))
                                face_res.append((f, who, float(np.abs(g[sl] - r_[sl]).mean())))
                    out[f] = rec
                dec.close()
            elif seg['kind'] == 'black':
                for f in fs:
                    under, win = ed.picture(f, seg, None)
                    out[f] = {'under': half(under), 'win': win, 'seg': 'BLACK', 'lf': f - seg['f0']}
            else:
                for f in fs:
                    under, win = ed.picture(f, seg, ed.get_freeze_base().copy())
                    out[f] = {'under': half(under), 'win': win, 'seg': 'FREEZE', 'lf': f - seg['f0']}
        # the brass at S12's last frame: graded == raw there (warm pixels untouched)
        s12 = ed.SEG['S12']
        lf = s12['frames'] - 1
        raw = E.read_frames(EP / s12['clip'], {lf})[lf]
        g = np.asarray(ed.grade.apply(raw.copy(), 'S12', lf), np.int16)
        r_ = np.asarray(raw, np.int16)
        bx, by = [int(v) for v in self.tracks['segments']['S12']['brass_image_centroid']]
        win_ = (slice(by - 10, by + 10), slice(bx - 10, bx + 10))
        warm = (r_[win_][..., 0] - r_[win_][..., 2]) > 25
        brass_res = float(np.abs(g[win_] - r_[win_])[warm].mean()) if warm.any() else None
        return out, face_res, brass_res

    def check_pixels(self, sheets):
        ed = self.ed
        need = self.needed_frames()
        cap_frames = {}
        for c in self.caps:
            f = min(c['first_frame'] + 3, c['last_frame'])
            cap_frames.setdefault(f, []).append(c)
        print(f'INFO  rebuilding {len(need)} frames without overlays (src/edit.py picture path) ...', flush=True)
        U, face_res, brass_res = self.underlays(need)
        thumbs, ev_thumbs = {}, {}
        blk = ed.SEG['BLACK']
        black_max, black_n, black_px = 0, 0, 0
        match, present, absent, red_cnt = [], [], [], {}
        cap_ok, cap_bad = 0, []
        grade_rows = []
        p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(EP / 'render' / 'picture.mp4'),
                              '-sws_flags', 'accurate_rnd+full_chroma_int', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                             stdout=subprocess.PIPE)
        frz = {}
        ev_frames = {f for _, f, *_ in self.event_rows}
        for fi in range(self.N):
            buf = p.stdout.read(W * H * 3)
            if len(buf) != W * H * 3:
                report('picture.mp4 decodes to 2232 frames', False, f'ended at {fi}')
                break
            wantf = fi in U or fi in cap_frames or blk['f0'] <= fi < blk['f1'] or fi in ev_frames
            if not wantf:
                continue
            arr = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
            bxs = self.boxes.get(fi, [])
            if blk['f0'] <= fi < blk['f1']:
                m = ~box_mask([b[4] for b in bxs], grow=30)
                v = arr[m].max(axis=1)
                black_max = max(black_max, int(v.max()))
                black_px += int((v > 0).sum())
                black_n += 1
            im = Image.fromarray(arr)
            if fi in cap_frames:
                thumbs[fi] = im.resize((TW, TH), Image.LANCZOS)
                for c in cap_frames[fi]:
                    bb = c['box'] or next((b[4] for b in bxs if b[0].endswith(c['text'])), None)
                    if not bb:
                        cap_bad.append(f"{c['beat']} {c['text']} no box"); continue
                    x0, y0, x1, y1 = [int(v) for v in bb]
                    reg = arr[max(0, y0):y1, max(0, x0):x1].astype(np.int16)
                    okc = True
                    for hx in c['colours']:
                        rgb = np.array([int(hx[i:i + 2], 16) for i in (1, 3, 5)], np.int16)
                        nfill = int((np.abs(reg - rgb).max(axis=2) <= 40).sum())
                        if nfill < 150:
                            okc = False
                    nstroke = int((reg.max(axis=2) < 40).sum())
                    if okc and nstroke > 300:
                        cap_ok += 1
                    else:
                        cap_bad.append(f"{c['beat'] or ''} {c['text']} f{fi}")
            if fi in ev_frames:
                ev_thumbs[fi] = im.resize((TW, TH), Image.LANCZOS)
            if fi in U:
                u = U[fi]
                h = half(im)
                inside = box_mask([b[4] for b in bxs], 0.5, grow=34, shape=(HH, HW))
                d = np.abs(h - u['under']).max(axis=2)
                out_mad = float(d[~inside].mean())
                match.append((fi, u['seg'], out_mad))
                for name, el, kind, grp, b, chk in bxs:
                    mb = box_mask([b], 0.5, shape=(HH, HW))
                    if mb.sum() < 4 or not chk:  # settled boxes (a fading or popping element is checked once settled)
                        continue
                    present.append((fi, el, float(d[mb].mean())))
                if 'plain' in u:
                    moved = float(np.abs(h - u['plain']).max(axis=2)[~inside].mean())
                    u['moved'] = moved
                if u['seg'] == 'S10' and 'raw_under' in u:
                    q = [tuple(pt) for pt in self.tracks['segments']['S10']['screen'][u['lf']]]
                    x0, y0 = int(min(x for x, _ in q) / 2), int(min(y for _, y in q) / 2)
                    x1, y1 = int(max(x for x, _ in q) / 2) + 1, int(max(y for _, y in q) / 2) + 1
                    red = lambda a: int(((a[..., 0] > 150) & (a[..., 1] < 110) & (a[..., 2] < 110))[y0:y1, x0:x1].sum())  # noqa: E731
                    red_cnt[fi] = (red(h), red(u['raw_under']))
                if 'raw_under' in u and fi in self.grade_samples.values():
                    m = ~inside
                    yg, yr = luma(h)[m], luma(u['raw_under'])[m]
                    sh = yr < 0.25 * 255
                    br = lambda a: float((a[..., 2].astype(np.float32) - a[..., 0])[m][sh].mean()) if sh.any() else 0.0  # noqa: E731
                    bid = next(k for k, v in self.grade_samples.items() if v == fi)
                    grade_rows.append((bid, fi, u['seg'], float(yr.mean()), float(yg.mean()), br(u['raw_under']), br(h)))
                if u['seg'] == 'FREEZE':
                    frz[fi] = (h, inside)
        p.stdout.close(); p.wait()
        # results
        bad = [(f, s, m) for f, s, m in match if m > 3.0]
        report('picture.mp4 = the edit\'s frame outside every box (cuts, events, samples; half size, max-channel MAD)', not bad,
               f'{len(match)} frames, worst {max(m for *_, m in match):.2f} '
               f'(f{max(match, key=lambda x: x[2])[0]})' + (f'; BAD {bad}' if bad else ''))
        cut_frames = sorted({s['f0'] for s in ed.segs} | {s['f1'] - 1 for s in ed.segs})
        report('every clip on its own frames: first and last frame of each segment match the clip', not [x for x in match if x[0] in cut_frames and x[2] > 3],
               f"{len(cut_frames)} cut frames, worst {max(m for f, _, m in match if f in cut_frames):.2f}")
        weak = [(f, el, m) for f, el, m in present if m < 6 and el not in ('label', 'tally')]
        ev_present = defaultdict(list)
        for f, el, m in present:
            if f in ev_frames:
                ev_present[f].append((el, m))
        report('every settled box really drawn (box vs the same frame without overlays; events, cuts, samples)', not weak,
               f'{len(present)} boxes, min {min(m for *_, m in present):.1f}' + (f'; WEAK {weak[:8]}' if weak else ''))
        black_ok = black_n == 72 and black_max <= 3 and black_px <= 50
        report('BLACK f1373-1444 is true black outside the overlays (30 px round each box)', black_ok,
               f'{black_n} frames x {W * H} px: {black_px} px not 0 (max {black_max}/255: x264 residue next to a caption); '
               f'the edit writes (0, 0, 0)')
        # picture effects on their frames
        pe = []
        for eid, f, sid, got, nope in self.event_rows:
            for v in got:
                if not v.startswith('picture:') or v.startswith('picture:no '):
                    continue
                u = U.get(f, {})
                if v == 'picture:shake':
                    ref = U.get(self.FE[eid] + E.SHAKES[eid][0] + 2, {})
                    ok = u.get('moved', 0) > 2.0 * max(0.5, ref.get('moved', 0))
                    pe.append((eid, v, ok, f"moved {u.get('moved', 0):.1f} vs {ref.get('moved', 0):.1f} after it"))
                elif v == 'picture:punch':
                    ok = u.get('moved', 0) > 5
                    pe.append((eid, v, ok, f"vs the un-punched frame {u.get('moved', 0):.1f}; window {tuple(round(x) for x in u.get('win', ()))}"))
                elif v == 'picture:S10 screen 1%':
                    rc = red_cnt.get(f, (0, 0))
                    pe.append((eid, v, rc[0] - rc[1] > 150, f'red pixels on the screen {rc[0]} vs {rc[1]} in the clip (half size)'))
                elif v == 'picture:black':
                    pe.append((eid, v, black_ok, f'{black_px} px not 0, max {black_max}'))
                elif v == 'picture:freeze':
                    a_, b_ = frz.get(self.FE['freeze'] + 10), frz.get(self.FE['freeze'] + 15)
                    if a_ is not None and b_ is not None:
                        m = ~(a_[1] | b_[1])
                        mad = float(np.abs(a_[0] - b_[0]).max(axis=2)[m].mean())
                    else:
                        mad = 99
                    pe.append((eid, v, mad < 1.5, f'held frame: f+10 vs f+15 outside the boxes MAD {mad:.2f}; red flash 3 fr, '
                                                  f'punch 1.045x'))
                elif v == 'picture:cta darken':
                    a_, b_ = frz.get(self.FE['cta'] - 1), frz.get(self.FE['cta'] + 6)
                    if a_ is not None and b_ is not None:
                        m = ~(a_[1] | b_[1])
                        m[:int((E.CTA_XY[1] - E.CTA_CARD[1] / 2 + 60) / 2)] = False  # below the card's top (UNDER_CARD)
                        la, lb = float(luma(a_[0])[m].mean()), float(luma(b_[0])[m].mean())
                        pe.append((eid, v, lb < la * 0.85, f'below the card top, outside the boxes: luma {la:.1f} -> {lb:.1f}'))
                    else:
                        pe.append((eid, v, False, 'frames missing'))
        badpe = [x for x in pe if not x[2]]
        report('picture effects on their frames (punch, shakes, 1% screen, black, freeze, CTA darken)', not badpe,
               '; '.join(f'{e} {v[8:]} {"ok" if ok else "BAD"} ({m})' for e, v, ok, m in pe))
        report('captions really on screen (fill colours + black stroke in each box, 4th frame)', not cap_bad,
               f'{cap_ok}/{len(self.caps)}' + (f'; BAD {cap_bad}' if cap_bad else ''))
        # the grade
        dk = [(b, f) for b, f, s, yr, yg, *_ in grade_rows if yg < yr * 0.97]
        cool = [(b, bg - br) for b, f, s, yr, yg, br, bg in grade_rows]
        report('grade: B14-B20 as readable as the clips (luma graded vs ungraded, outside overlays)', not dk,
               '; '.join(f'{b} f{f} {s} {yr:.1f}->{yg:.1f}' for b, f, s, yr, yg, *_ in grade_rows))
        report('grade: shadows cooler (mean B-R in pixels under 25% luma, graded minus clip)', all(c > 0.3 for _, c in cool),
               ', '.join(f'{b} +{c:.1f}' for b, c in cool))
        fr_bad = [x for x in face_res if x[2] > 1.5]
        report('grade: faces untouched (inner 60% of each tracked face box, graded vs clip)', not fr_bad,
               f"{len(face_res)} faces, max MAD {max((x[2] for x in face_res), default=0):.2f}" + (f'; BAD {fr_bad}' if fr_bad else ''))
        report('grade: the brass untouched (S12 last frame, warm pixels round the measured brass)',
               brass_res is not None and brass_res < 1.0, f'MAD {brass_res:.2f}' if brass_res is not None else 'no brass pixels')
        if sheets:
            self.sheets(thumbs, ev_thumbs, cap_frames)

    # ------------------------------------------------------------------ the check sheets
    def draw_tile(self, th, fi, title, sub, hi=()):
        s = TW / W
        im = th.copy().convert('RGB')
        d = ImageDraw.Draw(im)
        q = lambda b: [b[0] * s, b[1] * s, b[2] * s, b[3] * s]  # noqa: E731
        d.rectangle(q(SAFE), outline=(0, 220, 255), width=1)
        for lab, kk, kb in self.keep_clear(fi):
            if kk != 'hair':
                d.rectangle(q(kb), outline=(255, 60, 220) if kk in ('face', 'head') else (255, 150, 0), width=1)
        for name, el, kind, grp, b, chk in self.boxes.get(fi, []):
            col = (60, 255, 90) if (kind in ('caption', 'sound') or el in hi) else (255, 230, 0)
            d.rectangle(q(b), outline=col, width=2 if el in hi or kind in ('caption', 'sound') else 1)
        tile = Image.new('RGB', (TW, TH + 40), (24, 24, 28))
        tile.paste(im, (0, 40))
        dd = ImageDraw.Draw(tile)
        dd.text((4, 2), title, font=ImageFont.truetype(FONT, 15), fill=(255, 220, 80))
        dd.text((4, 21), sub[:40], font=ImageFont.truetype(FONT, 13), fill=(230, 230, 230))
        return tile

    def sheet(self, tiles, title, legend, path, cols=10):
        rows = (len(tiles) + cols - 1) // cols
        S = Image.new('RGB', (cols * (TW + 6) + 6, 70 + rows * (TH + 46)), (14, 14, 16))
        d = ImageDraw.Draw(S)
        d.text((10, 8), title, font=ImageFont.truetype(FONT, 26), fill=(255, 255, 255))
        d.text((10, 42), legend, font=ImageFont.truetype(FONT, 16), fill=(200, 200, 200))
        for i, t in enumerate(tiles):
            S.paste(t, (6 + (i % cols) * (TW + 6), 70 + (i // cols) * (TH + 46)))
        path.parent.mkdir(parents=True, exist_ok=True)
        S.save(path, quality=88)
        print(f'INFO  wrote {path} ({S.width}x{S.height}, {len(tiles)} frames at {TW}x{TH})')

    def sheets(self, thumbs, ev_thumbs, cap_frames):
        legend = ('Local three.js render + local edit (not AI). Boxes: green = caption / the event\'s element, yellow = other '
                  'overlays, cyan = safe zone, magenta = faces + the back of Brody\'s head (S12, freeze), orange = light pool / hands.')
        tiles = []
        for fi in sorted(cap_frames):
            for c in cap_frames[fi]:
                n = c['last_frame'] - c['first_frame'] + 1
                who = c['beat'] + (' ' + c['speaker'][:5] if c['speaker'] else ' sound')
                tiles.append(self.draw_tile(thumbs[fi], fi, f"f{c['first_frame']}-{c['last_frame']} {who}", f"{c['text']} ({n} fr)"))
        self.sheet(tiles, f"Part 2 v2: every caption chunk ({len(tiles)}), on its 4th frame", legend,
                   EP / 'final' / 'caption-check-sheet.jpg')
        tiles = []
        for eid, f, sid, got, nope in self.event_rows:
            vis = [v for v in got if not v.startswith('picture:')]
            pic = [v[8:] for v in got if v.startswith('picture:')]
            tiles.append(self.draw_tile(ev_thumbs[f], f, f'f{f} {eid} ({sid})', ', '.join(vis + pic), hi=set(vis)))
        self.sheet(tiles, f'Part 2 v2: every edit_only event and knock ({len(tiles)}), on its own frame', legend,
                   EP / 'final' / 'overlay-check-sheet.jpg', cols=7)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--no-pixels', action='store_true', help='records only (no picture.mp4 decode, no sheets)')
    a = ap.parse_args()
    ck = Checker()
    have = ck.check_file()
    ck.check_layout()
    ck.check_freeze()
    ck.check_captions()
    ck.check_texts()
    ck.check_events()
    if have and not a.no_pixels:
        ck.check_pixels(sheets=True)
    n_fail = sum(1 for r in results if r[0] == 'FAIL')
    print(f"\n{sum(1 for r in results if r[0] == 'PASS')} PASS, {n_fail} FAIL, {sum(1 for r in results if r[0] == 'INFO')} INFO")
    (EP / 'render' / 'check').mkdir(parents=True, exist_ok=True)
    (EP / 'render' / 'check' / 'check_picture.json').write_text(json.dumps(
        [{'result': t, 'check': n, 'measured': m} for t, n, m in results], indent=1))
    sys.exit(1 if n_fail else 0)


if __name__ == '__main__':
    main()
