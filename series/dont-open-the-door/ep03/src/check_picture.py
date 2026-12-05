#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v2): the picture checks (VIDEO_RULES step 5, H1 'Captions' + 'Layout', C4, C5, F1-F6)
on what src/edit.py made: render/picture.mp4 (the pixels), edit/captions.json and edit/overlays.json (every caption and
every overlay box, per run of frames), against edit/timeline.json, beats.json, audio/word_times.json, edit/tracks.json and
src/data.py. Prints PASS / FAIL / INFO lines with the measured values and lists every exception; exit status 1 on a FAIL.
Adapted from Part 2's. Writes the two check sheets (phone size, 270x480 per frame, boxes drawn):

    final/caption-check-sheet.jpg   every caption chunk (spoken and sound) on its 4th frame: its box (green), the safe
                                    zone (cyan), the keep-clear areas (magenta: faces = a face decal's box below its top
                                    28%, the monster's brass peephole, S12's ring; orange: its hands where they are the
                                    subject), the other overlays (yellow)
    final/overlay-check-sheet.jpg   every edit_only event (and the edit parts of the scare peak, the dawn and the jolt)
                                    on its own frame, same colours

    tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/check_picture.py [--no-pixels]

The pixel checks rebuild the frame the edit should have made WITHOUT its overlays (src/edit.py's own picture path: the
clip frame, the grade, the shakes, the crush, the freeze) for every event frame, every cut and the grade samples, and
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
N_FRAMES, N_CLIPS = 2235, 32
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
        """[(label, kind, box)]: the visible faces (a face decal's box below its top 28%), the monster's brass peephole
        (its face), S12's brass ring, its hands where they are the subject; all mapped through the frame's view (the
        shakes, the freeze punch-in). The freeze uses S19c's last frame (the frozen frame)."""
        ed = self.ed
        seg = ed.seg_of(fi)
        win = ed.view(fi, seg)
        mp = lambda b: (*ed.to_screen(win, b[:2]), *ed.to_screen(win, b[2:]))  # noqa: E731
        if seg['kind'] == 'freeze':
            sid, lf = seg['source']['segment'], seg['source']['local_frame']
        elif seg['kind'] == 'clip':
            sid, lf = seg['id'], fi - seg['f0']
        else:
            return []
        out = []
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
        ok = (len(v) == 1 and not a and int(vs.get('nb_read_packets', 0)) == self.N == N_FRAMES and vs.get('width') == W
              and vs.get('height') == H and vs.get('r_frame_rate') == '30/1' and vs.get('codec_name') == 'h264'
              and crf is not None and 14 <= crf <= 16)
        report(f'picture.mp4: {N_FRAMES} frames, 1080x1920, 30 fps, x264 CRF 14-16, no sound', ok,
               f"{vs.get('nb_read_packets')} frames, {vs.get('width')}x{vs.get('height')}, {vs.get('r_frame_rate')}, "
               f"{vs.get('codec_name')} {vs.get('pix_fmt')}, crf {crf}, {len(a)} audio streams, {p.stat().st_size / 1e6:.0f} MB")
        segs = self.tl['segments']
        ok = (segs[0]['frame0'] == 0 and segs[-1]['frame1'] == self.N and all(x['frame1'] == y['frame0'] for x, y in zip(segs, segs[1:]))
              and sum(1 for s in segs if s['kind'] == 'clip') == N_CLIPS)
        blk, frz = self.ed.SEG['BLACK'], self.ed.SEG['FREEZE']
        report(f'timeline: {N_CLIPS} clips + BLACK + FREEZE, back to back', ok,
               f"{len(segs)} segments; BLACK f{blk['f0']}-{blk['f1'] - 1} ({blk['f1'] - blk['f0']} fr), FREEZE "
               f"f{frz['f0']}-{frz['f1'] - 1} (S19c's last frame, lf {frz['source']['local_frame']})")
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
        ov, moving = defaultdict(set), defaultdict(set)
        for f, bs in self.boxes.items():
            for i in range(len(bs)):
                for j in range(i + 1, len(bs)):
                    A, B = bs[i], bs[j]
                    if A[1] == B[1] or (A[3] and A[3] == B[3] == 'endcard'):
                        continue
                    if inter(A[4], B[4]) > 0:
                        pair = tuple(sorted((A[1], B[1])))
                        (ov if A[5] and B[5] else moving)[pair].add(f)
        report('no overlaps between settled elements (the end card\'s own parts excepted, F6)', not ov,
               'none' if not ov else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in sorted(ov.items())))
        if moving:
            report('overlaps while an element moves (pop-in, slide, fly, stamp slam; not settled)', None,
                   '; '.join(f'{a} x {b} {fmt_runs(v, 3)}' for (a, b), v in sorted(moving.items())))
        cap_bad, ovl_bad, n_frames = defaultdict(set), defaultdict(set), 0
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
                        if kind in ('caption', 'sound'):
                            cap_bad[(el if kind == 'sound' else 'caption ' + el, lab)].add(f)
                        elif el != 'freeze circle':  # the circle is drawn round its fingers by design
                            ovl_bad[(el, lab)].add(f)
        report('captions keep clear of faces (the boys\' faces, its peephole, S12\'s ring) and of its hands where they '
               'are the subject (S02, S05, S08a, S19, the freeze)', not cap_bad,
               f'{n_frames} frames with keep-clear areas; ' + ('no caption touches one' if not cap_bad else
                                                              '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in cap_bad.items())))
        report('overlays keep clear of the same (the freeze circle round its fingers excepted)', not ovl_bad,
               'none touches one' if not ovl_bad else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in ovl_bad.items()))
        # captions below the rule strip (data.RULES_OVERLAY_INTRO), never on it
        bad_strip = set()
        for f in range(self.FE['rule3-strip'], self.FE['rule3-off'] + 8):
            bs = self.boxes.get(f, [])
            st = [b for _, el, _, _, b, _ in bs if el == 'rule strip 3']
            for name, el, kind, grp, b, chk in bs:
                if kind == 'caption' and st and b[1] < st[0][3] + 4:
                    bad_strip.add(f)
        report('B09-B10 captions sit below the rule strip (RULES_OVERLAY_INTRO)', not bad_strip,
               'all below it' if not bad_strip else fmt_runs(bad_strip))

    # ------------------------------------------------------------------ 2b. the freeze (C5)
    def check_freeze(self):
        """C5 on every freeze frame: captions, top label and tally off; the only captions are the CTA's (B19), under the
        end card; the corner clock stays ('5:59 PM'); nothing else but the freeze circle and the end card's parts."""
        f0 = self.ed.f_freeze
        allowed = {'clock', 'freeze circle', 'end card', 'heart', 'CTA 1', 'CTA 2'}
        off, other, not_cta, over_card, no_clock = defaultdict(set), defaultdict(set), defaultdict(set), set(), set()
        for f in range(f0, self.N):
            bs = self.boxes.get(f, [])
            card = [b for _, el, kind, grp, b, _ in bs if el == 'end card']
            card_bottom = max((b[3] for b in card), default=None)
            if not any(el == 'clock' for _, el, *_ in bs) or ('clock', '5:59 PM') not in self.texts.get(f, []):
                no_clock.add(f)
            for name, el, kind, grp, b, chk in bs:
                if el in ('tally', 'label'):
                    off[el].add(f)
                elif kind in ('caption', 'sound'):
                    if not name.startswith('B19 '):
                        not_cta[name].add(f)
                    elif card_bottom is not None and b[1] < card_bottom:
                        over_card.add(f)
                elif el not in allowed:
                    other[el].add(f)
        ok = not (off or other or not_cta or over_card or no_clock)
        report(f'C5 freeze f{f0}-{self.N - 1}: top label and tally off, captions off but the CTA\'s (under the end card), '
               f'the clock on (5:59 PM)', ok,
               '; '.join([f'{k} on {fmt_runs(v)}' for k, v in off.items()] + [f'{k} on {fmt_runs(v)}' for k, v in other.items()]
                         + [f'caption {k} {fmt_runs(v)}' for k, v in not_cta.items()]
                         + ([f'CTA caption over the card {fmt_runs(over_card)}'] if over_card else [])
                         + ([f'no clock {fmt_runs(no_clock)}'] if no_clock else []))
               or f"{self.N - f0} frames: clock, freeze circle, end card, B19's CTA captions only (each below the card)")
        lab = sorted(f for f, bs in self.boxes.items() if any(el == 'label' for _, el, *_ in bs))
        report('top label + tally on screen (judgement: off from the scare-peak cut, S19\'s fingers fill their corner)', None,
               f'label f{lab[0]}-f{lab[-1]} ({len(lab)} frames, one run: {len(runs(lab)) == 1}); scare-peak cut f{self.FE["scare-peak"]}, '
               f'freeze f{f0}')
        # the end card's zone (y 715-1275) keeps clear of Brody's face and the circled fingers/shadow (after the punch)
        fz = self.tracks['freeze']['after_punch']
        card_top = E.CTA_XY[1] - E.CTA_CARD[1] / 2
        rows = {'Brody face box bottom': fz['brodyFaceBox'][3], 'Brody head box bottom': fz['brodyHeadBox'][3],
                'circle bottom': fz['circle_centre'][1] + E.FREEZE_CIRCLE_R + 6,
                'lowest fingertip': max(p[1] for p in fz['tipsL']), 'shadow edge': fz['shadowEdge'][1]}
        report('freeze: Brody\'s face and head, the fingertips, the shadow edge and the circle above the end card (y 715)',
               all(v < card_top for v in rows.values()), ', '.join(f'{k} y {v:.0f}' for k, v in rows.items())
               + f"; punch {E.FREEZE_PUNCH['zoom']}x about {E.FREEZE_PUNCH['fix']}")

    # ------------------------------------------------------------------ 3. captions
    def check_captions(self):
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
            spk = lines[0]['speaker']
            cols = {x for c in got for x in c['colours']}
            want_base = E.HEX(base) if base is not None else {'NARRATOR': '#FFFFFF', 'BRODY': E.HEX(E.GREEN), 'MILO': '#FFFFFF'}[spk]
            want = {want_base} | {E.HEX(v) for v in kw.values()}
            if cols != want:
                bad_style.append(f'{bid} ({spk}): colours {sorted(cols)} vs plan {sorted(want)}')
            if spk == 'BRODY' and want_base != E.HEX(E.GREEN):
                bad_style.append(f'{bid}: Brody not green')
            if any(c['style']['italic'] or c['style']['jitter'] for c in got):
                bad_style.append(f'{bid}: italic/jittered caption')
            if extras.get('quotes'):
                if not all(c['text'].startswith(E.QUOTE_OPEN) and c['text'].endswith(E.QUOTE_CLOSE) for c in got):
                    bad_style.append(f'{bid}: Milo out loud without quote marks')
                if not all(c.get('tag') == E.TEXTS['outloud'] for c in got):
                    bad_style.append(f'{bid}: no (OUT LOUD) tag')
        report('caption text = its words (beats.json chunks over audio/word_times.json, digits per F3)', not bad_text,
               f'{n} spoken chunks in {len(self.WT)} beats' + (f'; MISMATCH {bad_text}' if bad_text else ''))
        report("each chunk pops on its first word's onset frame (floor(onset*30)), never before it", not bad_time,
               f"{n - len(late)} on the frame, {len(late)} pushed later by F4 step 3 ({', '.join(late) or 'none'})"
               + (f'; BAD {bad_time}' if bad_time else ''))
        report('caption colours and styles (F3, data.OVERLAYS)', not bad_style,
               'narrator white + the plan\'s yellow/red key words, Brody green, Milo out loud white in quote marks under '
               '(OUT LOUD)' + (f'; BAD {bad_style}' if bad_style else ''))
        # the (OUT LOUD) tag over every B18 caption frame, above it
        tag_bad = []
        for c in self.spoken:
            if c['beat'] != 'B18':
                continue
            for f in range(c['first_frame'], c['last_frame'] + 1):
                bs = self.boxes.get(f, [])
                tg = [b for _, el, _, _, b, _ in bs if el == 'out-loud tag']
                cp = [b for nm, _, _, _, b, _ in bs if nm == f"B18 {c['text']}"]
                if not tg or not cp or tg[0][3] > cp[0][1]:
                    tag_bad.append(f)
        report("'(OUT LOUD)' tag above Milo's B18 caption on every one of its frames", not tag_bad,
               'all' if not tag_bad else fmt_runs(tag_bad))
        # sound captions (F5): the plans of the wordless beats (B06, B15), red, on their events' frames, 0.5 s
        want = []
        for bid in ('B06', 'B15'):
            m = re.search(r"Sound caption ([A-Z]+\.)", self.beats[bid].get('captions') or '')
            want.append(m.group(1) if m else None)
        got = [c['text'] for c in sorted(self.sound, key=lambda c: c['first_frame'])]
        ok = got == want and all(c['colours'] == [E.HEX(E.RED)] and c['first_frame'] == self.FE[c['event']]
                                 and c['last_frame'] - c['first_frame'] + 1 == E.fr(E.SOUND_HOLD) for c in self.sound)
        report('sound captions (F5): the plans\' words (B06, B15), red, on their events, 0.5 s each', ok,
               '; '.join(f"{c['event']} {c['text']} f{c['first_frame']}-{c['last_frame']} ({c['last_frame'] - c['first_frame'] + 1} fr, "
                         f"{c['style']['size_px']} px, box {c['box']})" for c in self.sound) + f'; plan {want}')
        # wordless beats show only their sound caption
        wl = []
        for bid in ('B06', 'B15'):
            fa, fb = E.fr(self.beats[bid]['start']), E.fr(self.beats[bid]['end'])
            wl += [f"{c['beat']} {c['text']}" for c in self.spoken if c['first_frame'] < fb and c['last_frame'] >= fa]
        report('wordless beats B06 and B15 show only their sound caption', not wl, 'no spoken caption in them' if not wl else wl)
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
        miss = []
        for c in self.caps:
            nm = f"{c['beat']} {c['text']}" if c['kind'] == 'spoken' else f"{c['event']} {c['text']}"
            fr_ = [f for f in range(c['first_frame'], c['last_frame'] + 1) if not any(b[0] == nm for b in self.boxes.get(f, []))]
            if fr_:
                miss.append(f'{nm} {fmt_runs(fr_, 2)}')
        report('every caption has its box on every one of its frames (overlays.json)', not miss, 'all' if not miss else miss)
        report('chunk timing summary', None,
               f"{len(self.spoken)} spoken + {len(self.sound)} sound captions, f{min(c['first_frame'] for c in self.caps)}-"
               f"f{max(c['last_frame'] for c in self.caps)}; holds {min(lens)[0]}-{max(lens)[0]} frames")

    # ------------------------------------------------------------------ 4. texts (spelling) and F4 flashes
    def check_texts(self):
        blob = ' '.join(D.OVERLAYS) + ' ' + ' '.join(D.RULES_OVERLAY) + ' ' + ' '.join(r[2] for r in D.CTA_ALTERNATES)
        bad, gen = [], set()
        f_s0, f_s1 = self.FE['clock-spin'], self.FE['jolt']
        for r in self.ov['texts']:
            el, t = r['element'], r['text']
            if el in ('caption',):
                continue
            if t in blob:
                continue
            a, b = r['frames']
            if el == 'clock' and f_s0 <= a and b < f_s1:  # the spin's in-between readings (6:02 AM -> 5:57 PM)
                m = re.fullmatch(r'(\d+):(\d\d) (AM|PM)', t)
                if m:
                    hh, mm = int(m.group(1)) % 12, int(m.group(2))
                    mins = hh * 60 + mm + (720 if m.group(3) == 'PM' else 0)
                    if 362 <= mins <= 1077:
                        gen.add(t); continue
            bad.append(f'{el} {t!r} f{a}-{b}')
        els = sorted({r['element'] for r in self.ov['texts'] if r['element'] != 'caption'})
        report('overlay text spelled as in data.py (OVERLAYS, RULES_OVERLAY, CTA)', not bad,
               f"{len(els)} elements ({', '.join(els)}); {len(gen)} generated spin values (clock 6:02 AM -> 5:57 PM)"
               + (f'; NOT IN data.py: {bad}' if bad else ''))
        allt = ' '.join(r['text'] for r in self.ov['texts']) + ' ' + ' '.join(c['text'] for c in self.caps)
        hits = re.findall('rob' + 'lox', allt, re.I)  # the platform name (spelled in two parts so this file never shows it)
        report('no brand or platform name on screen', not hits, f'{len(hits)} hits')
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
            if el in ('caption', 'sound') or t in gen or (el == 'clock' and f_s0 <= a and b < f_s1):
                continue  # the spinning clock changes every frame by design (a time-lapse readout, not a flash)
            if b - a + 1 < 8:
                state.append(f'{el} {t!r} f{a}-{b}')
        report('no flash under 8 frames (F4): elements, gaps and text states', not (short or blink or state),
               f'{len(pres)} elements' + (f'; SHORT {short}' if short else '') + (f'; BLINK {blink}' if blink else '')
               + (f'; STATE {state}' if state else ''))
        # the clock's states on their frames (data.OVERLAYS)
        FE = self.FE
        want = {0: '5:59 AM', FE['clock-600'] - 1: '5:59 AM', FE['clock-600']: '6:00 AM', FE['clock-spin'] - 1: '6:00 AM',
                FE['clock-spin']: '6:02 AM', FE['jolt']: '5:57 PM', FE['clock-558'] - 1: '5:57 PM', FE['clock-558']: '5:58 PM',
                FE['clock-559'] - 1: '5:58 PM', FE['clock-559']: '5:59 PM', self.N - 1: '5:59 PM'}
        bad = [f'f{f} {dict(self.texts[f]).get("clock")!r} (want {t!r})' for f, t in want.items() if dict(self.texts[f]).get('clock') != t]
        sizes = {f: [b for _, el, _, _, b, _ in self.boxes[f] if el == 'clock'][0] for f in (FE['six-pulse'] - 1, FE['six-pulse'] + 3)}
        pulse = (sizes[FE['six-pulse'] + 3][2] - sizes[FE['six-pulse'] + 3][0]) / (sizes[FE['six-pulse'] - 1][2] - sizes[FE['six-pulse'] - 1][0])
        report("clock states on their frames ('5:59 AM' -> '6:00 AM' on the dawn, spin from '6:02 AM' landing '5:57 PM' on "
               "'sunset', '5:58 PM' from B15, '5:59 PM' on the click) and the pulse on 'six'", not bad and pulse > 1.1,
               ', '.join(f'f{f} {t}' for f, t in want.items()) + f'; pulse x{pulse:.2f} at f{FE["six-pulse"] + 3}'
               + (f'; BAD {bad}' if bad else ''))

    # ------------------------------------------------------------------ 5. events and tracks (records)
    def check_events(self):
        ed = self.ed
        edit_only = [e for e in self.tl['events'] if e['edit_only']]
        missing_map = [e['id'] for e in edit_only if e['id'] not in E.EVENT_VISUAL]
        self.event_rows = []
        bad = []
        for e in self.tl['events']:
            if not (e['edit_only'] or e['id'] in E.EDIT_PART_VISUAL):
                continue
            f = e['frame']
            have = {b[1] for b in self.boxes.get(f, [])}
            got, nope = [], []
            for v in E.EVENT_VISUAL.get(e['id']) or E.EDIT_PART_VISUAL[e['id']]:
                if v.startswith('picture:'):
                    got.append(v)  # verified on the pixels (check_pixels)
                elif v in have:
                    got.append(v)
                else:
                    nope.append(v)
            self.event_rows.append((e['id'], f, e['segment'], got, nope))
            if nope:
                bad.append(f"{e['id']} f{f}: {nope}")
        report('every edit_only event (and the edit parts of the scare peak, dawn, jolt) has its visual on its frame (records)',
               not bad and not missing_map,
               f"{len(self.event_rows)} events" + (f'; MISSING {bad}' if bad else '') + (f'; unmapped {missing_map}' if missing_map else ''))
        # tracked overlays on their objects
        tr = self.tracks
        msgs, ok = [], True
        # the name tag: its arrow tip 10 px left of Brody's tracked head, at 42% of its height, every frame it is on
        s11 = ed.SEG['S11']
        errs = []
        for f in range(s11['f0'] + E.TAG_LF[0], s11['f0'] + E.TAG_LF[1]):
            lf = f - s11['f0']
            hb = tr['segments']['S11']['brodyHeadBox'][lf]
            tag = [b for _, el, _, _, b, chk in self.boxes.get(f, []) if el == 'name tag' and chk]
            if tag:
                tip = (tag[0][2], (tag[0][1] + tag[0][3]) / 2)
                errs.append(math.dist(tip, (hb[0] - 10, hb[1] + 0.42 * (hb[3] - hb[1]))))
                face = tr['segments']['S11'].get('brodyFaceKeep', [None] * 200)[lf]
                if face and inter(tag[0], face) > 0:
                    ok = False
        ok &= bool(errs) and max(errs) <= 3
        msgs.append(f'name tag arrow tip on Brody\'s tracked head (10 px off its left edge): max {max(errs):.1f} px over {len(errs)} settled frames')
        # the freeze circle: round the lowest fingertip and the shadow edge (after the punch), r 46
        fz = tr['freeze']['after_punch']
        win = ed.view(self.N - 1, ed.SEG['FREEZE'])
        circ = [b for _, el, _, _, b, _ in self.boxes.get(self.N - 1, []) if el == 'freeze circle'][0]
        cc = ((circ[0] + circ[2]) / 2, (circ[1] + circ[3]) / 2)
        low = max(fz['tipsL'], key=lambda p: p[1])
        d_tip, d_edge = math.dist(cc, low), math.dist(cc, fz['shadowEdge'])
        ok &= d_tip <= E.FREEZE_CIRCLE_R - 8 and d_edge <= E.FREEZE_CIRCLE_R - 8 and circ[2] <= SAFE[2] + 1
        msgs.append(f'freeze circle centre ({cc[0]:.1f}, {cc[1]:.1f}) r {E.FREEZE_CIRCLE_R}: lowest fingertip {d_tip:.1f} px from it, '
                    f'shadow edge {d_edge:.1f} px (gap {tr["freeze"]["shadowGapPx"]} px in the source frame), right edge {circ[2]:.0f}; '
                    f'window {tuple(round(v, 1) for v in win)}')
        # the strip above its head in S10a (clear of the peephole), under Brody's chin in S11
        s10 = ed.SEG['S10a']
        st = [b for _, el, _, _, b, chk in self.boxes.get(s10['f0'] + 20, []) if el == 'rule strip 3']
        pp = tr['segments']['S10a']['guestPeepBox']
        gap = min(p[1] for p in pp if p) - st[0][3] if st else -1
        ok &= gap > 100
        msgs.append(f'rule strip in S10a: ink y {st[0][1]:.0f}-{st[0][3]:.0f}, {gap:.0f} px above its peephole (min top {min(p[1] for p in pp if p):.0f})')
        # the stamp at rest near the centre, off Brody's face
        f_rest = self.FE['stamp'] + 6
        sb = [b for _, el, _, _, b, chk in self.boxes.get(f_rest, []) if el == 'stamp'][0]
        msgs.append(f'stamp at rest f{f_rest}: box {[round(v) for v in sb]}, centre ({(sb[0] + sb[2]) / 2:.0f}, {(sb[1] + sb[3]) / 2:.0f})')
        report('tracked overlays sit on their objects (within a few px)', ok, '; '.join(msgs))

    # ------------------------------------------------------------------ 6. pixels
    def needed_frames(self):
        ed = self.ed
        need = {}
        for eid, f, *_ in self.event_rows:
            need.setdefault(f, set()).add('event')
        for s in ed.segs:
            need.setdefault(s['f0'], set()).add('cut')
            need.setdefault(s['f1'] - 1, set()).add('cut')
        for s in ed.shakes.values():
            need.setdefault(s['frame'] + s['frames'] + 2, set()).add('ref')
        # grade samples: one clip frame in the middle of each light state (beats.json light), outside the shakes
        self.grade_samples = {}
        for bid in ('B02', 'B05', 'B06', 'B07', 'B09', 'B12', 'B14', 'B15', 'B17', 'B18'):
            b = self.beats[bid]
            fa, fb = E.fr(b['start']), E.fr(b['end'])
            cands = [f for f in range(fa, fb) if ed.seg_of(f)['kind'] == 'clip' and ed.view(f, ed.seg_of(f)) == (0.0, 0.0, W, H)
                     and not ed.crush_at(f)]
            if cands:
                f = cands[len(cands) // 2]
                self.grade_samples[bid] = f
                need.setdefault(f, set()).add('grade')
        need.setdefault(1800, set()).add('crush')
        for f in (self.FE['freeze'] + 10, self.FE['freeze'] + 15, self.FE['cta'] - 1, self.FE['cta'] + 6):
            need.setdefault(f, set()).add('freeze')
        return need

    def underlays(self, need):
        ed = self.ed
        out, face_res, lift_faces = {}, [], []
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
                    graded = ed.grade.apply(raw.copy(), seg['id'], lf, f)
                    under, win = ed.picture(f, seg, graded)
                    rec = {'under': half(under), 'plain': half(graded), 'win': win, 'seg': seg['id'], 'lf': lf}
                    if 'grade' in need[f] or 'crush' in need[f]:
                        rec['raw_under'] = half(ed.picture(f, seg, raw)[0])
                        rec['raw_plain'] = half(raw)
                    if 'grade' in need[f]:
                        g, r_ = np.asarray(graded, np.int16), np.asarray(raw, np.int16)
                        for who, rows in self.tracks['faces'].get(seg['id'], {}).items():
                            b = rows[lf] if lf < len(rows) else None
                            if b:
                                x0, y0, x1, y1 = [max(0, v) for v in b]
                                dx, dy = (x1 - x0) * 0.2, (y1 - y0) * 0.2
                                sl = (slice(int(y0 + dy), int(min(H, y1 - dy))), slice(int(x0 + dx), int(min(W, x1 - dx))))
                                (lift_faces if f < ed.grade.lift_until else face_res).append(
                                    (f, who, float(np.abs(g[sl] - r_[sl]).mean())))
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
        # the brass untouched: S12's ring (warm pixels) graded vs raw
        s12 = ed.SEG['S12']
        lf = 30
        raw = E.read_frames(EP / s12['clip'], {lf})[lf]
        g = np.asarray(ed.grade.apply(raw.copy(), 'S12', lf, s12['f0'] + lf), np.int16)
        r_ = np.asarray(raw, np.int16)
        warm = (r_[..., 0] - r_[..., 2]) > 25
        brass_res = float(np.abs(g - r_)[warm].mean()) if warm.any() else None
        return out, face_res, lift_faces, brass_res

    def raw_frame_means(self):
        """Per-frame mean luma of the assembled clips without the edit (step 4's preview, 540x960): the grade's 'before'."""
        p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(EP / 'storyboard' / 'anim' / 'preview-540x960.mp4'),
                              '-vf', 'scale=270:480', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
        out = []
        while True:
            b = p.stdout.read(270 * 480 * 3)
            if len(b) < 270 * 480 * 3:
                break
            out.append(float(luma(np.frombuffer(b, np.uint8).reshape(480, 270, 3)).mean()))
        p.wait()
        return out

    def check_pixels(self, sheets):
        ed = self.ed
        need = self.needed_frames()
        cap_frames = {}
        for c in self.caps:
            f = min(c['first_frame'] + 3, c['last_frame'])
            cap_frames.setdefault(f, []).append(c)
        print(f'INFO  rebuilding {len(need)} frames without overlays (src/edit.py picture path) ...', flush=True)
        U, face_res, lift_faces, brass_res = self.underlays(need)
        thumbs, ev_thumbs = {}, {}
        blk = ed.SEG['BLACK']
        black_max, black_n, black_px = 0, 0, 0
        match, present = [], []
        cap_ok, cap_bad = 0, []
        grade_rows = []
        means = []
        p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(EP / 'render' / 'picture.mp4'),
                              '-sws_flags', 'accurate_rnd+full_chroma_int', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                             stdout=subprocess.PIPE)
        frz = {}
        ev_frames = {f for _, f, *_ in self.event_rows}
        for fi in range(self.N):
            buf = p.stdout.read(W * H * 3)
            if len(buf) != W * H * 3:
                report(f'picture.mp4 decodes to {self.N} frames', False, f'ended at {fi}')
                break
            arr = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
            means.append(float(luma(arr[::4, ::4]).mean()))
            wantf = fi in U or fi in cap_frames or blk['f0'] <= fi < blk['f1'] or fi in ev_frames
            if not wantf:
                continue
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
                        if int((np.abs(reg - rgb).max(axis=2) <= 40).sum()) < 150:
                            okc = False
                    if okc and int((reg.max(axis=2) < 40).sum()) > 300:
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
                match.append((fi, u['seg'], float(d[~inside].mean())))
                for name, el, kind, grp, b, chk in bxs:
                    mb = box_mask([b], 0.5, shape=(HH, HW))
                    if mb.sum() < 4 or not chk:
                        continue
                    present.append((fi, el, float(d[mb].mean())))
                if 'plain' in u:
                    u['moved'] = float(np.abs(h - u['plain']).max(axis=2)[~inside].mean())
                if 'raw_under' in u:
                    m = ~inside
                    yg, yr = luma(h)[m], luma(u['raw_under'])[m]
                    sh = yr < 0.25 * 255
                    br = lambda a: float((a[..., 2].astype(np.float32) - a[..., 0])[m][sh].mean()) if sh.any() else 0.0  # noqa: E731
                    if fi in self.grade_samples.values():
                        bid = next(k for k, v in self.grade_samples.items() if v == fi)
                        grade_rows.append((bid, fi, u['seg'], float(yr.mean()), float(yg.mean()), br(u['raw_under']), br(h)))
                    if 'crush' in need[fi]:
                        u['crush'] = (float(luma(u['raw_plain'])[m].mean()), float(yg.mean()))
                if u['seg'] == 'FREEZE':
                    frz[fi] = (h, inside)
        p.stdout.close(); p.wait()
        bad = [(f, s, m) for f, s, m in match if m > 3.0]
        report('picture.mp4 = the edit\'s frame outside every box (cuts, events, samples; half size, max-channel MAD)', not bad,
               f'{len(match)} frames, worst {max(m for *_, m in match):.2f} (f{max(match, key=lambda x: x[2])[0]})'
               + (f'; BAD {bad}' if bad else ''))
        cut_frames = sorted({s['f0'] for s in ed.segs} | {s['f1'] - 1 for s in ed.segs})
        report('every clip on its own frames: first and last frame of each segment match the clip (+ grade)',
               not [x for x in match if x[0] in cut_frames and x[2] > 3],
               f"{len(cut_frames)} cut frames, worst {max(m for f, _, m in match if f in cut_frames):.2f}")
        weak = [(f, el, m) for f, el, m in present if m < 6 and el not in ('label', 'tally')]
        report('every settled box really drawn (box vs the same frame without overlays; events, cuts, samples)', not weak,
               f'{len(present)} boxes, min {min(m for *_, m in present):.1f}' + (f'; WEAK {weak[:8]}' if weak else ''))
        nb = blk['f1'] - blk['f0']
        black_ok = black_n == nb == 30 and black_max <= 3 and black_px <= 80
        report(f"BLACK f{blk['f0']}-{blk['f1'] - 1} is true black outside the overlays (30 px round each box)", black_ok,
               f'{black_n} frames x {W * H} px: {black_px} px not 0 (max {black_max}/255: x264 residue next to an overlay); '
               f'the edit writes (0, 0, 0)')
        pe = []
        for eid, f, sid, got, nope in self.event_rows:
            for v in got:
                if not v.startswith('picture:'):
                    continue
                u = U.get(f, {})
                if v == 'picture:shake':
                    sk = next(s for s in ed.shakes.values() if s['frame'] == f)
                    ref = U.get(f + sk['frames'] + 2, {})
                    ok = u.get('moved', 0) > 2.0 * max(0.5, ref.get('moved', 0))
                    pe.append((eid, v, ok, f"{sk['id']}: moved {u.get('moved', 0):.1f} vs {ref.get('moved', 0):.1f} after it"))
                elif v == 'picture:black':
                    pe.append((eid, v, black_ok, f'{black_px} px not 0, max {black_max}'))
                elif v == 'picture:freeze':
                    a_, b_ = frz.get(self.FE['freeze'] + 10), frz.get(self.FE['freeze'] + 15)
                    if a_ is not None and b_ is not None:
                        m = ~(a_[1] | b_[1])
                        mad = float(np.abs(a_[0] - b_[0]).max(axis=2)[m].mean())
                    else:
                        mad = 99
                    pe.append((eid, v, mad < 1.5, f"held frame: f+10 vs f+15 outside the boxes MAD {mad:.2f}; red flash 3 fr, "
                                                  f"punch {E.FREEZE_PUNCH['zoom']}x"))
                elif v == 'picture:cta darken':
                    a_, b_ = frz.get(self.FE['cta'] - 1), frz.get(self.FE['cta'] + 6)
                    if a_ is not None and b_ is not None:
                        m = ~(a_[1] | b_[1])
                        m[:int((E.CTA_XY[1] - E.CTA_CARD[1] / 2 + 60) / 2)] = False
                        la, lb = float(luma(a_[0])[m].mean()), float(luma(b_[0])[m].mean())
                        pe.append((eid, v, lb < la * 0.85, f'below the card top, outside the boxes: luma {la:.1f} -> {lb:.1f}'))
                    else:
                        pe.append((eid, v, False, 'frames missing'))
                elif v == 'picture:rule strip 3 slides out':
                    a_ = [b for _, el, _, _, b, _ in self.boxes.get(f, []) if el == 'rule strip 3']
                    b_ = [b for _, el, _, _, b, _ in self.boxes.get(f + 4, []) if el == 'rule strip 3']
                    gone = not any(el == 'rule strip 3' for _, el, *_ in self.boxes.get(f + E.fr(0.24), []))
                    ok = bool(a_ and b_) and b_[0][0] > a_[0][0] + 50 and gone
                    pe.append((eid, v, ok, f'x0 {a_[0][0]:.0f} -> {b_[0][0]:.0f} at f+4, gone at f+{E.fr(0.24)}' if a_ and b_ else 'missing'))
        cr = U.get(1800, {}).get('crush')
        if cr:
            pe.append(('crush', 'picture:C4 crush', abs(cr[1] / max(cr[0], 1e-6) - (1 - E.CRUSH)) < 0.05,
                       f"f1800 luma {cr[0]:.2f} (graded clip) -> {cr[1]:.2f} (x{cr[1] / max(cr[0], 1e-6):.2f}); frames "
                       f"f{ed.crush[0]}-{ed.crush[1] - 1} from {ed.crush_source}"))
        badpe = [x for x in pe if not x[2]]
        report('picture effects on their frames (shakes, black, crush, freeze, CTA darken, strip out)', not badpe,
               '; '.join(f'{e} {v[8:]} {"ok" if ok else "BAD"} ({m})' for e, v, ok, m in pe))
        report('captions really on screen (fill colours + black stroke in each box, 4th frame)', not cap_bad,
               f'{cap_ok}/{len(self.caps)}' + (f'; BAD {cap_bad}' if cap_bad else ''))
        # the grade
        lift_until = ed.grade.lift_until
        dk = [(b, f) for b, f, s, yr, yg, *_ in grade_rows if f >= lift_until and yg < yr * 0.97]
        cool = [(b, bg - br) for b, f, s, yr, yg, br, bg in grade_rows]
        report('grade: from the dawn on, as readable as the clips (luma graded vs ungraded, outside overlays)', not dk,
               '; '.join(f'{b} f{f} {s} {yr:.1f}->{yg:.1f}' for b, f, s, yr, yg, *_ in grade_rows))
        report('grade: shadows cooler (mean B-R in pixels under 25% luma, graded minus clip)', all(c > 0.3 for _, c in cool),
               ', '.join(f'{b} +{c:.1f}' for b, c in cool))
        fr_bad = [x for x in face_res if x[2] > 1.5]
        report('grade: faces untouched by the cold tint (inner 60% of each visible face\'s head box, graded vs clip, '
               'outside the B01-B06 lift)', not fr_bad,
               f"{len(face_res)} faces, max MAD {max((x[2] for x in face_res), default=0):.2f}" + (f'; BAD {fr_bad}' if fr_bad else '')
               + (f"; in the lift (by design): {', '.join(f'f{f} {w} {m:.1f}' for f, w, m in lift_faces)}" if lift_faces else ''))
        report('grade: the brass untouched (S12 ring: warm pixels graded vs clip)', brass_res is not None and brass_res < 1.0,
               f'MAD {brass_res:.2f}' if brass_res is not None else 'no brass pixels')
        # the B01-B06 lift: 10th percentile of the per-frame mean luma over f0-f600, before (step 4 preview) and after
        raw = self.raw_frame_means()
        if len(raw) == self.N and len(means) == self.N:
            pa, pb = float(np.percentile(raw[:lift_until], 10)), float(np.percentile(means[:lift_until], 10))
            report('B01-B06 shadow lift: 10th percentile of the frame mean luma over f0-f600 approaches Part 2\'s (17.3)',
                   15.5 <= pb <= 20.5, f'{pa:.1f} -> {pb:.1f} (median {np.median(raw[:lift_until]):.1f} -> '
                   f'{np.median(means[:lift_until]):.1f})')
            states = defaultdict(list)
            for bid, b in self.beats.items():
                fa, fb = E.fr(b['start']), min(self.N, E.fr(b['end']))
                st = 'black' if bid == 'B15' and False else (b.get('light') or ('time-lapse' if bid == 'B14' else 'none'))
                states[st].append((fa, fb, bid))
            rows = []
            for st, spans in states.items():
                fs = [f for fa, fb, _ in spans for f in range(fa, fb) if ed.seg_of(f)['kind'] == 'clip']
                if fs:
                    rows.append((st, min(fa for fa, _, _ in spans), np.mean([raw[f] for f in fs]), np.mean([means[f] for f in fs]),
                                 '+'.join(b for *_, b in spans)))
            rows.sort(key=lambda r: r[1])
            report('light states stay distinct (mean frame luma per state, clips only: step-4 assembly -> picture.mp4)', None,
                   '; '.join(f'{st} ({bs}) {a:.1f} -> {b:.1f}' for st, _, a, b, bs in rows)
                   + f"; BLACK f{blk['f0']}-{blk['f1'] - 1} mean {np.mean(means[blk['f0']:blk['f1']]):.2f}")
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
            d.rectangle(q(kb), outline=(255, 60, 220) if kk == 'face' else (255, 150, 0), width=1)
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
                  'overlays, cyan = safe zone, magenta = faces (boys\' faces, its peephole, S12 ring), orange = its hands.')
        tiles = []
        for fi in sorted(cap_frames):
            for c in cap_frames[fi]:
                n = c['last_frame'] - c['first_frame'] + 1
                who = c['beat'] + (' ' + c['speaker'][:5] if c['speaker'] else ' sound')
                tiles.append(self.draw_tile(thumbs[fi], fi, f"f{c['first_frame']}-{c['last_frame']} {who}", f"{c['text']} ({n} fr)"))
        self.sheet(tiles, f"Part 3: every caption chunk ({len(tiles)}), on its 4th frame", legend,
                   EP / 'final' / 'caption-check-sheet.jpg')
        tiles = []
        for eid, f, sid, got, nope in self.event_rows:
            vis = [v for v in got if not v.startswith('picture:')]
            pic = [v[8:] for v in got if v.startswith('picture:')]
            tiles.append(self.draw_tile(ev_thumbs[f], f, f'f{f} {eid} ({sid})', ', '.join(vis + pic), hi=set(vis)))
        self.sheet(tiles, f'Part 3: every edit_only event and edit part ({len(tiles)}), on its own frame', legend,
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
