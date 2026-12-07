#!/usr/bin/env python3
"""Part 4 ("Never Dark", story v2): the picture checks (VIDEO_RULES step 5, H1 'Captions' + 'Layout', C4, C5, F1-F6)
on what src/edit.py made: render/picture.mp4 (the pixels), edit/captions.json and edit/overlays.json (every caption and
every overlay box, per run of frames), against edit/timeline.json, beats.json, audio/word_times.json, edit/tracks.json and
src/data.py. Prints PASS / FAIL / INFO lines with the measured values and lists every exception; exit status 1 on a FAIL.
Adapted from Part 3's. Writes render/check/check_picture.json and the two check sheets (phone size, 270x480 per frame,
boxes drawn):

    final/caption-check-sheet.jpg   every caption (each spoken chunk on its 4th frame; Brody's notification once its
                                    last word is in): its box (green), the safe zone (cyan), the keep-clear areas
                                    (magenta: the boys' faces = a face decal's box below its top 28%, its brass lens;
                                    orange: its hands, one box per mesh; red: the green slide), the other overlays (yellow)
    final/overlay-check-sheet.jpg   every edit_only event (and the edit part of the scare peak) on its own frame, same
                                    colours

    tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/check_picture.py [--no-pixels]

The pixel checks rebuild the frame the edit should have made WITHOUT its overlays (src/edit.py's own picture path: the
clip frame, the grade, the shake, the freeze) for every event frame, every cut, the grade samples and the freeze samples,
and compare it with render/picture.mp4 at half size: outside every box the two must match (the file is the edit, nothing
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
N_FRAMES, N_CLIPS = 2422, 25
PART3_P10 = 16.3  # Part 3's graded apartment-night 10th-percentile frame mean luma (the lift's reference)
PART3_P10_UNDER = 16.45  # the same, measured under the overlays (boxes + 8 px masked, [::4, ::4]) on Part 3's own
#   render/picture.mp4 f0-f600 (its lift span, to the dawn): the like-for-like reference for Part 4's picture under
#   its overlays (Part 4's captions cover more of its darkest frames, which lifts the with-overlay number)
MONSTER_SHOTS = ('S01a', 'S02a', 'S02b', 'S04', 'S05a', 'S01b', 'S05b')  # every shot it is in (data.MONSTER_SHOTS)
CHROME = ('clock', 'label', 'tally')  # the HUD (F6): the corner clock, the top label, the corner tally
FIXED_LINES = {'B08': "Light holds it, even when we're gone.", 'B14': 'The plan: one second of dark, Brody as bait.'}
# the Part 3 elements that must not come back (the stamp, the name tag, '(OUT LOUD)', the sound captions, the rule 3
# strip, the S19 HUD table) and Part 3's texts
PART3_ELEMENTS = ('stamp', 'name tag', 'out-loud tag', 'rule strip 3', 'freeze circle', 'sound')
PART3_TEXTS = ('OUT LOUD', 'RRRIP', 'CREEEAK', 'RULE 3', 'SURVIVAL SKILLS', 'RULE 6: BROKEN', 'PART 3', '= PART 4',
               '5:59 AM', '6:00 AM')
DESIGN_OVERLAPS = {('rule 6 loop', 'rule strip 6')}  # the red loop is drawn round the strip's '6' (A8)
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


def inter(a, b):
    return max(0.0, min(a[2], b[2]) - max(a[0], b[0])) * max(0.0, min(a[3], b[3]) - max(a[1], b[1]))


def gap(a, b):
    """> 0: clear by that many px (the larger axis gap); <= 0: overlapping."""
    return max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3])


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


def mins(t):
    m = re.fullmatch(r'(\d+):(\d\d) (AM|PM)', t)
    if not m:
        return None
    return (int(m.group(1)) % 12) * 60 + int(m.group(2)) + (720 if m.group(3) == 'PM' else 0)


class Checker:
    def __init__(self):
        self.ed = E.Edit()
        ed = self.ed
        self.tl, self.FE, self.N = ed.tl, ed.FE, ed.N
        cj = json.loads((EP / 'edit' / 'captions.json').read_text())
        self.caps = cj['captions']
        self.ov = json.loads((EP / 'edit' / 'overlays.json').read_text())
        self.tracks = json.loads((EP / 'edit' / 'tracks.json').read_text())
        self.beats = {b['id']: b for b in json.loads((EP / 'beats.json').read_text())['beats']}
        self.WT = defaultdict(list)
        for ln in json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']:
            self.WT[ln['beat']].append(ln)
        for v in self.WT.values():
            v.sort(key=lambda l: l['t0'])
        # every box per frame: (name, element, kind, group, box, checked)
        self.boxes = defaultdict(list)
        for r in self.ov['boxes']:
            for f in range(r['frames'][0], r['frames'][1] + 1):
                self.boxes[f].append((r['name'], r['name'], r['kind'], r['group'], tuple(r['box']), r['checked']))
        self.texts = defaultdict(list)
        for r in self.ov['texts']:
            for f in range(r['frames'][0], r['frames'][1] + 1):
                self.texts[f].append((r['element'], r['text']))
        self.spoken = [c for c in self.caps if c['kind'] == 'spoken']
        self.note = next(c for c in self.caps if c['kind'] == 'notification')
        self.kc_cache = {}

    def keep_clear(self, fi):
        """[(label, kind, box)] on screen: src/edit.py's own (the boys' faces, its lens, its hands, the green slide),
        mapped through the frame's view (the shake, the freeze punch-in)."""
        if fi not in self.kc_cache:
            self.kc_cache[fi] = self.ed.keep_clear(fi)
        return self.kc_cache[fi]

    def els(self, f, name):
        return [b for _, el, _, _, b, _ in self.boxes.get(f, []) if el == name]

    # ------------------------------------------------------------------ 1. the file and the timeline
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
        ok = (len(v) == 1 and not a and len(pr) == 1 and int(vs.get('nb_read_packets', 0)) == self.N == N_FRAMES
              and vs.get('width') == W and vs.get('height') == H and vs.get('r_frame_rate') == '30/1'
              and vs.get('codec_name') == 'h264' and crf is not None and 14 <= crf <= 16)
        report(f'picture.mp4: {N_FRAMES} frames, 1080x1920, 30 fps, x264 CRF 14-16, no sound', ok,
               f"{vs.get('nb_read_packets')} frames, {vs.get('width')}x{vs.get('height')}, {vs.get('r_frame_rate')}, "
               f"{vs.get('codec_name')} {vs.get('pix_fmt')}, crf {crf}, {len(a)} audio streams, {p.stat().st_size / 1e6:.0f} MB")
        return True

    def check_timeline(self):
        ed = self.ed
        segs = self.tl['segments']
        clips = [s for s in segs if s['kind'] == 'clip']
        ok = (segs[0]['frame0'] == 0 and segs[-1]['frame1'] == self.N == N_FRAMES
              and all(x['frame1'] == y['frame0'] for x, y in zip(segs, segs[1:])) and len(clips) == N_CLIPS
              and all((EP / s['clip']).exists() for s in clips))
        blk, frz = ed.SEG['BLACK'], ed.SEG['FREEZE']
        ok &= (blk['f0'], blk['f1']) == (2130, 2160) and (frz['f0'], frz['f1']) == (2281, 2422)
        ok &= (frz['source']['segment'] == 'S15' and frz['source']['local_frame'] == ed.SEG['S15']['frames'] - 1 == 120
               and frz['source']['frame'] == 2280)
        report(f'timeline: {N_CLIPS} clips + BLACK + FREEZE, back to back, {N_FRAMES} frames', ok,
               f"{len(segs)} segments; BLACK f{blk['f0']}-{blk['f1'] - 1} ({blk['f1'] - blk['f0']} fr), FREEZE "
               f"f{frz['f0']}-{frz['f1'] - 1} (S15 lf {frz['source']['local_frame']} = f{frz['source']['frame']}, held "
               f"{frz['f1'] - frz['f0']} fr)")
        sk = ed.shakes.get('peak-shake', {})
        ok = (len(ed.shakes) == 1 and sk.get('frame') == self.FE['scare-peak'] == ed.SEG['S15']['f0'] == 2160
              and sk.get('frames') == 12 and sk.get('px') == 24 and abs(sk.get('bump', 0) - 0.06) < 1e-9)
        report('C4 peak shake on the scare peak: 12 frames, 24 px, 6% bump (decaying)', ok,
               f"{sk.get('id')} f{sk.get('frame')} {sk.get('frames')} fr, {sk.get('px')} px, bump {sk.get('bump')}; "
               f"the window stays inside the source frame (no black edge)")
        report('punch-ins (timeline punch_ins[])', None,
               '; '.join(f"{p['id']} {p['segment']} x{p['zoom']} (rendered in 3D: {p['rendered_in_3d']})" for p in self.tl['punch_ins'])
               + f"; the edit's own: C5's freeze punch-in x{ed.freeze_punch['zoom']} over {ed.freeze_punch['frames']} frames")

    # ------------------------------------------------------------------ 2. layout
    def check_layout(self):
        ed = self.ed
        sx0, sy0, sx1, sy1 = SAFE
        out = defaultdict(set)
        for f, bs in self.boxes.items():
            for name, el, kind, grp, b, chk in bs:
                if chk and (b[0] < sx0 - 1 or b[1] < sy0 - 1 or b[2] > sx1 + 1 or b[3] > sy1 + 1):
                    out[el].add(f)
        report('safe zone (80,160)-(920,1420): every settled box inside (+-1 px)', not out,
               'all inside' if not out else '; '.join(f'{k} {fmt_runs(v)}' for k, v in out.items()))
        ov, moving, design = defaultdict(set), defaultdict(set), defaultdict(set)
        for f, bs in self.boxes.items():
            for i in range(len(bs)):
                for j in range(i + 1, len(bs)):
                    A, B = bs[i], bs[j]
                    if A[1] == B[1] or (A[3] is not None and A[3] == B[3]):
                        continue  # one element's own parts (the end card; the notification banner, tail and card)
                    if inter(A[4], B[4]) > 0:
                        pair = tuple(sorted((A[1], B[1])))
                        if pair in DESIGN_OVERLAPS:
                            design[pair].add(f)
                        else:
                            (ov if A[5] and B[5] else moving)[pair].add(f)
        report("no overlaps between settled elements (one element's own parts excepted: the end card, the notification "
               "banner + tail + phone card)", not ov,
               'none' if not ov else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in sorted(ov.items())))
        report('overlaps by design / while an element moves (pop-in, slide; not settled)', None,
               '; '.join([f'{a} x {b} {fmt_runs(v, 3)} (by design)' for (a, b), v in sorted(design.items())]
                         + [f'{a} x {b} {fmt_runs(v, 3)}' for (a, b), v in sorted(moving.items())]) or 'none')
        # captions and overlays vs the keep-clear areas (every frame)
        cap_bad, ovl_bad, n_frames, kinds = defaultdict(set), defaultdict(set), 0, defaultdict(set)
        cap_gap = {}
        for f in range(self.N):
            kc = self.keep_clear(f)
            if not kc:
                continue
            n_frames += 1
            sid = ed.seg_of(f)['id']
            for lab, kk, kb in kc:
                kinds[kk].add(re.sub(r'^\S+ ', '', lab))
            for name, el, kind, grp, b, chk in self.boxes.get(f, []):
                for lab, kk, kb in kc:
                    if kind == 'caption' and kk in ('hand', 'face'):
                        k = (sid, kk)
                        cap_gap[k] = min(cap_gap.get(k, 1e9), gap(b, kb))
                    if not chk or inter(b, kb) <= 0:
                        continue
                    if kind == 'caption':
                        cap_bad[(el, lab)].add(f)
                    elif not (el == 'freeze loop' and kk == 'clue'):  # the loop rings the green slide by design (C5)
                        ovl_bad[(el, lab)].add(f)
        report("captions (and Brody's notification) keep clear of the boys' faces, its lens, its hands and fingers and "
               'the green slide on every settled frame', not cap_bad,
               f'{n_frames} frames with keep-clear areas ({"; ".join(f"{k}: {len(v)} kinds" for k, v in sorted(kinds.items()))}); '
               + ('no caption touches one' if not cap_bad else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in cap_bad.items())))
        report('overlays keep clear of the same (the freeze loop round the green slide excepted: it rings it)', not ovl_bad,
               'none touches one' if not ovl_bad else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in ovl_bad.items()))
        report('smallest caption gap to its hand parts / the faces per shot (px; < 0 would be over)', None,
               ', '.join(f'{sid} {kk} {g:.0f}' for (sid, kk), g in sorted(cap_gap.items(), key=lambda kv: ed.SEG[kv[0][0]]['f0'])))
        # the timeline's layout zones (edit/timeline.json layout): the captions' band, the HUD's top zone
        lay = self.tl['layout']
        band = lay['caption_band_y']
        pos = self.ov['layout']['caption_positions']
        inband = [k for k, v in pos.items() if band[0] <= v['centre'][1] - 53 and v['centre'][1] + 53 <= band[1]]
        report(f"caption band y {band[0]}-{band[1]} (timeline layout): captions in it unless a keep-clear area (or the CTA's "
               'place under the card) moves them', None,
               f"in the band: {', '.join(inband)}; moved: " + '; '.join(f"{k} {tuple(v['centre'])} ({v['why']})" for k, v in pos.items()
                                                                       if k not in inband))
        # faces / clues in the caption band (the clips' rule; the caption placement steps round them): listed
        inb = defaultdict(set)
        for f in range(self.N):
            for lab, kk, kb in self.keep_clear(f):
                if kk in ('face', 'clue') and kb[3] > band[0] and kb[1] < band[1]:
                    inb[lab].add(f)
        report('faces / the slide inside the caption band (the clips; the captions step round them)', None,
               '; '.join(f'{k} {fmt_runs(v, 3)}' for k, v in inb.items()) or 'none')
        # B16: the captions below the rule strip, never on it
        bad_strip, gaps = set(), []
        for f in range(ed.f_strip, ed.black[0]):
            st = self.els(f, 'rule strip 6')
            for name, el, kind, grp, b, chk in self.boxes.get(f, []):
                if kind == 'caption' and st:
                    gaps.append(b[1] - st[0][3])
                    if b[1] < st[0][3] + 8:
                        bad_strip.add(f)
        report("B16 captions below the rule strip ('Below the strip'; >= 8 px under its ink)", not bad_strip and bool(gaps),
               (f'all below it (min gap {min(gaps):.0f} px over {len(gaps)} caption frames)' if gaps else 'no caption with the strip')
               if not bad_strip else fmt_runs(bad_strip))

    # ------------------------------------------------------------------ 2a. the HUD clear of hands, faces and heads
    def check_hud(self):
        """On EVERY frame (settled or not: the flips' pop, the label's fade, the tally's tick): each HUD box (clock, label,
        tally) >= edit.HUD_HAND_MARGIN px from every tracked hand part of the monster (each finger segment, the palm, the
        forearm) and >= edit.HUD_FACE_MARGIN px from every visible face, the boys' head boxes and its lens; its ink
        bottom in the top zone (timeline layout, y < 330) or, where a shot moves it, at or above edit.HUD_BAND_BOTTOM."""
        ed = self.ed
        bad, per = defaultdict(set), {}
        low = {}
        for f in range(self.N):
            hc = ed.hud_clear(f)
            sid = ed.seg_of(f)['id']
            for name, el, kind, grp, b, chk in self.boxes.get(f, []):
                if el not in CHROME:
                    continue
                low[(sid, el)] = max(low.get((sid, el), 0), b[3])
                for lab, kk, kb, m in hc:
                    g = gap(b, kb)
                    kind_ = 'hand' if kk == 'hand' else 'face/head/lens'
                    k = (sid, el, kind_)
                    per[k] = min(per.get(k, 1e9), g)
                    if g < m:
                        bad[(sid, el, lab)].add(f)
        report(f'the HUD (clock, label, tally) >= {E.HUD_HAND_MARGIN} px from every hand part and >= {E.HUD_FACE_MARGIN} px '
               "from every face, head and its lens, on every frame of every shot", not bad,
               ('none closer' if not bad else '; '.join(f'{el} x {lab} in {sid} {fmt_runs(v)}' for (sid, el, lab), v in sorted(bad.items())))
               + '; monster shots, smallest gap to a hand part / face-head-lens: ' + ', '.join(
                   f"{sid} {el} {per.get((sid, el, 'hand'), float('nan')):.0f}/{per.get((sid, el, 'face/head/lens'), float('nan')):.0f}"
                   for sid in MONSTER_SHOTS for el in CHROME if (sid, el, 'hand') in per or (sid, el, 'face/head/lens') in per) + ' px')
        top = self.tl['layout']['top_zone_y_lt']
        moved = set(E.CLOCK_XY_SEG) | set(E.TALLY_XY_SEG) | set(E.LABEL_SEG)
        bad_low = {k: v for k, v in low.items() if v > E.HUD_BAND_BOTTOM or (k[0] not in moved and v > top + 1)}
        report(f'HUD in the top zone (ink bottom < {top}) or, in a shot that moves it, above the caption band (ink bottom '
               f'<= {E.HUD_BAND_BOTTOM})', not bad_low,
               'moved: ' + ', '.join(f'{sid} {el} {v:.0f}' for (sid, el), v in sorted(low.items(), key=lambda kv: ed.SEG[kv[0][0]]['f0'])
                                     if sid in moved) + (f'; BAD {bad_low}' if bad_low else ''))
        # nothing of it on screen after f912 (the monster rules): no tracked part of it in a shot from S07 on
        late = [(kc['name']) for kc in self.tracks['keep_clear'] if kc.get('kind') == 'hand' or 'lens' in kc['name']
                if ed.SEG[kc['segment']]['f0'] >= ed.SEG['S07']['f0']]
        segs = sorted({kc['segment'] for kc in self.tracks['keep_clear'] if kc.get('kind') == 'hand' or 'lens' in kc['name']},
                      key=lambda s: ed.SEG[s]['f0'])
        report('nothing of it tracked on screen from f912 (the cut to S07) on (edit/tracks.json: its hands, its lens)',
               not late and set(segs) <= set(MONSTER_SHOTS), f"its parts tracked in {', '.join(segs)} only"
               + (f'; LATE {late}' if late else ''))

    # ------------------------------------------------------------------ 2b. the freeze (C5)
    def check_freeze(self):
        ed = self.ed
        f0 = ed.f_freeze
        allowed = {'clock', 'freeze loop', 'end card', 'heart', 'CTA 1', 'CTA 2'}
        off, other, not_cta, over_card, no_clock = defaultdict(set), defaultdict(set), defaultdict(set), set(), set()
        for f in range(f0, self.N):
            bs = self.boxes.get(f, [])
            card = [b for _, el, kind, grp, b, _ in bs if el == 'end card']
            card_bottom = max((b[3] for b in card), default=None)
            if not any(el == 'clock' for _, el, *_ in bs) or ('clock', '6:23 PM') not in self.texts.get(f, []):
                no_clock.add(f)
            for name, el, kind, grp, b, chk in bs:
                if el in ('tally', 'label'):
                    off[el].add(f)
                elif kind == 'caption':
                    if not name.startswith('B18 '):
                        not_cta[name].add(f)
                    elif card_bottom is None or b[1] < card_bottom:
                        over_card.add(f)
                elif el not in allowed:
                    other[el].add(f)
        ok = not (off or other or not_cta or over_card or no_clock)
        report(f"C5 freeze f{f0}-{self.N - 1}: top label and tally off, captions off but the CTA's (under the end card), "
               f"the clock on ('6:23 PM')", ok,
               '; '.join([f'{k} on {fmt_runs(v)}' for k, v in off.items()] + [f'{k} on {fmt_runs(v)}' for k, v in other.items()]
                         + [f'caption {k} {fmt_runs(v)}' for k, v in not_cta.items()]
                         + ([f'CTA caption over the card {fmt_runs(over_card)}'] if over_card else [])
                         + ([f'no clock {fmt_runs(no_clock)}'] if no_clock else []))
               or f"{self.N - f0} frames: clock, freeze loop, end card, B18's CTA captions only (each below the card)")
        # the HUD's frames: label + tally from labels-in to the freeze, less BLACK and the shots with no clear spot
        lab = sorted(f for f, bs in self.boxes.items() if any(el == 'label' for _, el, *_ in bs))
        tal = sorted(f for f, bs in self.boxes.items() if any(el == 'tally' for _, el, *_ in bs))
        clk = sorted(f for f, bs in self.boxes.items() if any(el == 'clock' for _, el, *_ in bs))
        off_f = lambda segs: {f for sid in segs for f in range(ed.SEG[sid]['f0'], ed.SEG[sid]['f1'])}  # noqa: E731
        span = set(range(self.FE['labels-in'], f0))
        want_lab = sorted(span - off_f(E.LABEL_OFF_SEG | {'BLACK'}))
        want_tal = sorted(span - off_f(E.TALLY_OFF_SEG | {'BLACK'}))
        want_clk = sorted(set(range(self.N)) - off_f(E.CLOCK_OFF_SEG | {'BLACK'}))
        report("top label + tally from labels-in (f52, the cut to S02a) to the freeze (C5), off on the BLACK and in the "
               f"shots with no clear spot (label: {', '.join(sorted(E.LABEL_OFF_SEG, key=lambda k: ed.SEG[k]['f0']))}; tally: "
               f"{', '.join(sorted(E.TALLY_OFF_SEG))})", lab == want_lab and tal == want_tal and self.FE['labels-in'] == 52,
               f'label {fmt_runs(lab)} ({len(lab)} frames); tally {fmt_runs(tal)} ({len(tal)} frames)')
        report(f"the corner clock on every frame but the BLACK and the shots with no clear spot "
               f"({', '.join(sorted(E.CLOCK_OFF_SEG)) or 'none'}); on through the freeze (C5)", clk == want_clk,
               f'clock {fmt_runs(clk)} ({len(clk)} of {self.N} frames)')
        # the punch-in and the loop round the green slide (tracks.json freeze, after the punch)
        fz = self.tracks['freeze']
        fp, ap = fz['punch'], fz['after_punch']
        card_top = E.CTA_XY[1] - E.CTA_CARD[1] / 2
        wins = [ed.view(f, ed.SEG['FREEZE']) for f in range(f0, f0 + fp['frames'] + 2)]
        zooms = [round(W / w[2], 3) for w in wins]
        lb = self.els(self.N - 1, 'freeze loop')[0]
        sb = ap['slideBox']
        ring = min(sb[0] - lb[0], sb[1] - lb[1], lb[2] - sb[2], lb[3] - sb[3])
        rows = {'slide box bottom (C5: above y 700)': sb[3], 'loop ink bottom': lb[3],
                'lit sidewalk edge in the card box': max((fp['fix'][1] + (y - fp['fix'][1]) * fp['zoom'] for x, y in fz['sidewalk_edge']
                                                          if 85 <= fp['fix'][0] + (x - fp['fix'][0]) * fp['zoom'] <= 915), default=0)}
        ok = (abs(fp['zoom'] - 1.2) < 1e-6 and fp['frames'] == 8 and zooms[fp['frames'] - 1] == fp['zoom']
              and all(a <= b + 1e-9 for a, b in zip(zooms, zooms[1:])) and sb[3] < 700 and lb[3] < card_top - 10
              and rows['lit sidewalk edge in the card box'] < card_top and ring >= 10
              and lb[0] >= SAFE[0] - 1 and lb[2] <= SAFE[2] + 1 and lb[1] >= SAFE[1] - 1)
        report(f'C5 punch-in to x{fp["zoom"]} eased over {fp["frames"]} frames; the red loop rings the green slide; the '
               f'slide, the loop and the lit sidewalk above the end card (y {card_top:.0f}, only black street in x 85-915, '
               'y 715-1275)', ok,
               f"zoom per frame {zooms}; fix {fp['fix']}; loop ink {[round(v) for v in lb]} round the slide "
               f"{[round(v) for v in sb]} (>= {ring:.0f} px outside it each side); " + ', '.join(f'{k} y {v:.0f}' for k, v in rows.items()))
        # the end card: pops with a 0.32 s bounce and stays, pulsing 1.2% (F6, Part 3's card); '1K LIKES = PART 5'. Its
        # rest size is the timeline's box x 85-915, y 715-1275 (CTA_CARD at CTA_XY); with the pulse every settled card
        # (and everything on it) must stay inside the F1 safe zone (+-1 px)
        settled = [f for f in range(f0, self.N) if all(c for _, el, _, _, _, c in self.boxes[f] if el == 'end card')]
        cards = [self.els(f, 'end card')[0] for f in settled]
        on_card = [b for f in settled for _, el, kind, grp, b, _ in self.boxes[f] if grp == 'endcard']
        ext = [min(b[0] for b in cards), min(b[1] for b in cards), max(b[2] for b in cards), max(b[3] for b in cards)] if cards else None
        rest = [E.CTA_XY[0] - E.CTA_CARD[0] / 2, E.CTA_XY[1] - E.CTA_CARD[1] / 2, E.CTA_XY[0] + E.CTA_CARD[0] / 2,
                E.CTA_XY[1] + E.CTA_CARD[1] / 2]
        sizes = sorted({round((b[2] - b[0]) / E.CTA_CARD[0], 4) for b in cards})
        ok = (settled and settled[0] == f0 + math.ceil(0.32 * FPS) and settled[-1] == self.N - 1
              and [round(v) for v in rest] == [85, 715, 915, 1275]
              and all(b[0] >= SAFE[0] - 1 and b[1] >= SAFE[1] - 1 and b[2] <= SAFE[2] + 1 and b[3] <= SAFE[3] + 1 for b in on_card)
              and sizes and sizes[0] >= 0.987 and sizes[-1] <= 1.013 and len(sizes) > 3)
        report("the end card pops on the freeze frame (0.32 s bounce) and stays to the end, its rest box x 85-915, y 715-1275, "
               "pulsing 1.2% at 1.25 Hz (F6; the heart and the CTA lines scale with it), every settled frame inside the F1 safe "
               "zone (80-920 x, 160-1420 y, +-1 px)", bool(ok),
               f"settled from f{settled[0] if settled else None}; rest box {[round(v) for v in rest]}; widest over the pulse "
               f"{[round(v, 1) for v in ext] if ext else None}; card scale {sizes[0] if sizes else None}-{sizes[-1] if sizes else None} "
               f"({len(sizes)} sizes); heart 96 px (+12% beat); CTA {E.CTA_SIZE} px '1K' yellow + 'LIKES' white / '= PART 5'")

    # ------------------------------------------------------------------ 3. captions
    def plan_chunks(self, bid):
        """The chunks the plan asks for (beats.json, groups in order, F3 splits), each with its words, speaker (its
        sentence's), colours per word (the speaker's colour, the plan's key words, a whole-chunk key colour on a
        narrator chunk) and style. B10's first sentence is the notification (no spoken chunk)."""
        b = self.beats[bid]
        lines = list(self.WT[bid])
        groups, extras = parse_plan(b)
        if extras.get('notification_line'):
            lines = lines[1:]
        words = [w for l in lines for w in l['words']]
        line_of = [li for li, l in enumerate(lines) for _ in l['words']]
        flat = []
        for gi, g in enumerate(groups):
            for c in g['chunks']:
                sp = next((v for (bb, pc), v in E.F3_SPLITS.items() if bb == bid and key(pc) == key(c)), None)
                flat += [(s, gi) for s in (sp or [c])]
        disp = display_words(' '.join(w['w'] for w in words))
        spans = chunk_word_spans(bid, disp, [c for c, _ in flat])
        out = []
        for (c, gi), (i0, i1) in zip(flat, spans):
            g = groups[gi]
            li = line_of[i0]
            spk = lines[li]['speaker']
            txt = E.shown_text(c, spk)
            out.append({'text': txt, 'words': [w['w'] for w in words[i0:i1]], 'speaker': spk, 'one_line': line_of[i1 - 1] == li,
                        'onset': words[i0]['start'], 'end': words[i1 - 1]['end'], 'gi': gi, 'group': g,
                        'line_end': max(w['end'] for w in lines[li]['words']), 'italic': spk in E.SPEAKER_ITALIC})
        # colours: the speaker's; the plan's key words over the group's words in order (a phrase may run over chunks);
        # a whole-chunk '(red)' / '(yellow)' on a narrator group
        for gi, g in enumerate(groups):
            ch = [c for c in out if c['gi'] == gi]
            seq = [(c, j, key(w)) for c in ch for j, w in enumerate(c['text'].split())]
            for c in ch:
                base = E.SPEAKER_COLOUR[c['speaker']]
                whole = g['base'] if (g['base'] in (E.RED, E.YELLOW) and c['speaker'] == 'NARRATOR') else None
                c['colours'] = [E.HEX(whole or base)] * len(c['text'].split())
            for kw, col in g['words'].items():
                kk = kw.split()
                hits = [i for i in range(len(seq) - len(kk) + 1) if [s[2] for s in seq[i:i + len(kk)]] == kk]
                for c, j, _ in (seq[hits[0]:hits[0] + len(kk)] if len(hits) == 1 else []):
                    c['colours'][j] = E.HEX(col)
                if len(hits) != 1:
                    out[0].setdefault('key_errors', []).append(f'{kw!r} found {len(hits)} times')
        return out, groups, extras

    def check_captions(self):
        ed = self.ed
        bad_text, bad_time, bad_style, late, bad_hold, bad_cut, bad_cover = [], [], [], [], [], [], []
        n, mixed, nkeys = 0, [], 0
        by_beat = defaultdict(list)
        for c in self.spoken:
            by_beat[c['beat']].append(c)
        for bid in sorted(self.WT):
            want, groups, extras = self.plan_chunks(bid)
            if want and want[0].get('key_errors'):
                bad_style.append(f"{bid}: key words {want[0]['key_errors']}")
            got = sorted(by_beat.get(bid, []), key=lambda c: c['first_frame'])
            if len({w['speaker'] for w in want}) > 1:
                mixed.append(bid)
            # every spoken word captioned once, in order (B10's first sentence: the notification)
            allw = [w['w'] for l in self.WT[bid] for w in l['words']]
            shown = (self.note['words'] if bid == 'B10' else []) + [w for c in got for w in c['words']]
            if shown != allw:
                bad_cover.append(f'{bid}: {len(shown)} words shown vs {len(allw)} spoken')
            if len(got) != len(want):
                bad_text.append(f'{bid}: {len(got)} chunks drawn, plan has {len(want)}')
                continue
            for c, w in zip(got, want):
                n += 1
                if c['text'] != w['text'] or c['words'] != w['words']:
                    bad_text.append(f"{bid} {c['text']!r} vs plan {w['text']!r} / words {w['words']}")
                if not E.f3_ok(c['text']):
                    bad_text.append(f"{bid} {c['text']!r} breaks F3")
                if not w['one_line']:
                    bad_text.append(f"{bid} {c['text']!r} spans two sentences")
                wf = onset_frame(w['onset'])
                if c['first_frame'] < wf:
                    bad_time.append(f"{bid} {c['text']!r} on f{c['first_frame']} before its word (f{wf}, {w['onset']:.3f} s)")
                elif c['first_frame'] > wf:
                    late.append(f"{bid} {c['text']!r} +{c['first_frame'] - wf}")
                    if c['first_frame'] - wf > 3:
                        bad_time.append(f"{bid} {c['text']!r} {c['first_frame'] - wf} frames late")
                lim = max(E.fr(w['line_end'] + E.LINE_HOLD), c['first_frame'] + E.MIN_CAP)
                if c['last_frame'] + 1 > lim:
                    bad_hold.append(f"{bid} {c['text']!r} to f{c['last_frame']} (line end + 0.15 s = f{lim - 1})")
                ew = onset_frame(w['end'])
                stop = [f for f in ed.hold_stops if ew < f <= c['last_frame']]
                if stop and c['last_frame'] + 1 - c['first_frame'] > E.MIN_CAP:
                    bad_cut.append(f"{bid} {c['text']!r} runs over the cut at f{stop[0]} to f{c['last_frame']}")
                if c['speaker'] != w['speaker'] or c['colours'] != w['colours']:
                    bad_style.append(f"{bid} {c['text']!r}: {c['speaker']} {c['colours']} vs {w['speaker']} {w['colours']}")
                if w['speaker'] == 'BRODY' and c['colours'][0] != E.HEX(E.GREEN):
                    bad_style.append(f"{bid} {c['text']!r}: Brody not green")
                if w['speaker'] == 'GUEST-DRIVER' and set(c['colours']) != {'#B58CFF'}:
                    bad_style.append(f"{bid} {c['text']!r}: the driver's copy not purple #B58CFF")
                if c['style']['italic'] != w['italic'] or c['style']['jitter'] != w['italic']:
                    bad_style.append(f"{bid} {c['text']!r}: italic/jitter {c['style']['italic']}/{c['style']['jitter']}")
            keys = [(c['text'], x) for c in got for x in c['colours']
                    if x not in (E.HEX(E.WHITE), E.HEX(E.GREEN), E.HEX(E.PURPLE))]
            nk = sum(len(w['text'].split()) for w in want for x in w['colours']
                     if x not in (E.HEX(E.WHITE), E.HEX(E.GREEN), E.HEX(E.PURPLE))) // max(1, 1)
            nkeys += len(keys)
            if len(keys) != sum(1 for w in want for x in w['colours'] if x not in (E.HEX(E.WHITE), E.HEX(E.GREEN), E.HEX(E.PURPLE))):
                bad_style.append(f'{bid}: {len(keys)} key-word colours drawn vs the plan ({nk})')
        report('caption text = its words (beats.json chunks over audio/word_times.json, F3 splits, digits per F3)', not bad_text,
               f'{n} spoken chunks in {len(self.WT)} beats, {len(ed.f3_splits)} plan chunks split for F3'
               + (f'; MISMATCH {bad_text}' if bad_text else ''))
        report("every spoken word captioned once, in order, exactly as voiced (B10's first sentence = the notification)",
               not bad_cover, 'all beats' if not bad_cover else '; '.join(bad_cover))
        fixed = []
        okf = True
        for bid, line in FIXED_LINES.items():
            ln = [l for l in self.WT[bid] if l['text'] == line]
            cw = [w for c in by_beat[bid] if c['line'] == (ln[0]['sentence'] if ln else -1) for w in c['words']]
            txt = ' / '.join(c['text'] for c in by_beat[bid] if ln and c['line'] == ln[0]['sentence'])
            good = bool(ln) and cw == [w['w'] for w in ln[0]['words']] and key(' '.join(cw)) == key(line)
            okf &= good
            fixed.append(f'{bid} {line!r} -> {txt}')
        report('the voiced wordings B08 and B14 captioned exactly as spoken', okf, '; '.join(fixed))
        report("each chunk pops on its first word's onset frame (floor(onset*30)), never before it", not bad_time,
               f"{n - len(late)} on the frame, {len(late)} pushed later by F4 ({', '.join(late) or 'none'})"
               + (f'; BAD {bad_time}' if bad_time else ''))
        report("F4 holds: each chunk to the next, a line's last to its end + 0.15 s at most, never into the next shot",
               not (bad_hold or bad_cut), 'all' if not (bad_hold or bad_cut) else '; '.join(bad_hold + bad_cut))
        report('caption colours and styles per sentence (F3, data.OVERLAYS)', not bad_style,
               "narrator white + the plan's yellow/red key words, Brody green, the GUEST-DRIVER purple #B58CFF italic with "
               f"a 2-frame jitter; {nkeys} key-word colours; mixed-speaker beats {', '.join(mixed)}: each sentence in its "
               "speaker's colour" + (f'; BAD {bad_style}' if bad_style else ''))
        # the purple lines: italic, jittered every 2 frames (make_animatic JITTER), settled boxes in runs of <= 2 frames
        jit = []
        okj = True
        for c in self.spoken:
            if c['speaker'] != 'GUEST-DRIVER':
                continue
            nm = f"{c['beat']} {c['text']}"
            bxs = [tuple(b) for f in range(c['first_frame'] + 4, c['last_frame'] + 1) for _, el, _, _, b, _ in self.boxes[f] if el == nm]
            rl, cur = [], 1
            for a_, b_ in zip(bxs, bxs[1:]):
                if a_ == b_:
                    cur += 1
                else:
                    rl.append(cur); cur = 1
            rl.append(cur)
            okj &= len(set(bxs)) >= 2 and max(rl) <= 2
            jit.append(f"{c['text']} ({len(set(bxs))} positions, longest still run {max(rl)} fr)")
        report('GUEST-DRIVER captions jitter every 2 frames (purple, italic)', okj and bool(jit), '; '.join(jit))
        # the CTA captions at (500, ~1344), under the card
        cta = [c for c in self.spoken if c['beat'] == 'B18']
        report('CTA captions (B18) centred at (500, 1344), under the end card', all(c['style']['centre'] == [500, 1344] for c in cta)
               and all(c['box'][1] > 1275 for c in cta), '; '.join(f"{c['text']} {c['box']}" for c in cta))
        # no captions in the BLACK; none on the freeze but B18
        blk = ed.SEG['BLACK']
        inb = [c['text'] for c in self.caps if c['first_frame'] < blk['f1'] and c['last_frame'] >= blk['f0']]
        onf = [c['text'] for c in self.caps if c['beat'] != 'B18' and c['last_frame'] >= ed.f_freeze]
        report('no captions in the BLACK (B16) and none on the freeze but the CTA (C5)', not inb and not onf,
               'none' if not (inb or onf) else f'black {inb}; freeze {onf}')
        report('no sound captions (data.OVERLAYS: none in Part 4)', not any(c['kind'] == 'sound' for c in self.caps)
               and not any(k == 'sound' for bs in self.boxes.values() for _, _, k, _, _, _ in bs), 'none')
        lens = [(c['last_frame'] - c['first_frame'] + 1, c['beat'], c['text']) for c in self.caps]
        short = [x for x in lens if x[0] < E.MIN_CAP]
        report('every caption up >= 8 frames (F4)', not short,
               f'min {min(lens)[0]} frames ({min(lens)[1]} {min(lens)[2]!r})' + (f'; SHORT {short}' if short else ''))
        on = defaultdict(list)
        for c in self.caps:
            for f in range(c['first_frame'], c['last_frame'] + 1):
                on[f].append(c['text'])
        two = {f for f, v in on.items() if len(v) > 1}
        report('never two captions on screen at once (the notification counts as one)', not two, 'none' if not two else fmt_runs(two))
        miss = []
        for c in self.caps:
            nm = f"{c['beat']} {c['text']}" if c['kind'] == 'spoken' else 'notification'
            fr_ = [f for f in range(c['first_frame'], c['last_frame'] + 1) if not any(b[0] == nm for b in self.boxes.get(f, []))]
            if fr_:
                miss.append(f'{nm} {fmt_runs(fr_, 2)}')
        report('every caption has its box on every one of its frames (overlays.json)', not miss, 'all' if not miss else miss)
        sizes = sorted({c['style'].get('size_px') for c in self.spoken})
        small = sorted({(c['style']['size_px'], c['text']) for c in self.spoken if c['style']['size_px'] < 100})
        report('caption sizes (F2: 116 px, fit to 760 px wide)', None,
               f'{sizes[0]}-{sizes[-1]} px; under 100 px: ' + ', '.join(f'{t} {s}' for s, t in small))
        report('chunk timing summary', None,
               f"{len(self.spoken)} spoken chunks + Brody's notification, f{min(c['first_frame'] for c in self.caps)}-"
               f"f{max(c['last_frame'] for c in self.caps)}; holds {min(lens)[0]}-{max(lens)[0]} frames")

    # ------------------------------------------------------------------ 3b. the notification (B10) and the rule strip (B16)
    def check_notification(self):
        ed = self.ed
        nt = self.tracks['notification']
        nl = self.WT['B10'][0]
        wf = [onset_frame(w['start']) for w in nl['words']]
        f0, f1 = self.note['first_frame'], self.note['last_frame']
        bad = []
        for f in range(ed.SEG['S10']['f0'] - 2, ed.SEG['S10']['f1'] + 2):
            n = sum(1 for x in wf if x <= f)
            want = ' '.join(E.NOTE_WORDS[:n])
            tx = dict(self.texts.get(f, []))
            box = self.els(f, 'notification')
            if f0 <= f <= f1:
                if not box or tx.get('notification') != want or tx.get('stamp') != D.DELIVERY_STAMP:
                    bad.append(f'f{f} {tx.get("notification")!r}/{tx.get("stamp")!r}')
            elif box or 'notification' in tx:
                bad.append(f'f{f} banner outside its frames')
            card = tx.get('notification card')
            if card is not None and (card != want or f < ed.SEG['S10']['f0'] + nt['card_from_lf']):
                bad.append(f'f{f} card {card!r}')
        ok = (wf == nt['word_frames'] == [1108, 1113, 1121, 1125] and [w['w'] for w in nl['words']] == E.NOTE_WORDS
              and nl['speaker'] == 'BRODY' and f0 == wf[0] and f1 == min(E.fr(nl['t1'] + E.LINE_HOLD), ed.SEG['S10']['f1']) - 1
              and not bad and self.note['colours'] == [E.HEX(E.GREEN)] and self.note['style']['outline'] == '#3DFF6E')
        report("B10 notification = Brody's caption: 'Your nuggets were delivered.' built word by word ON each word's onset "
               "frame, green outline, stamped '5:21 AM', F4 hold; the words also on the phone's card from its frame", ok,
               f"words {dict(zip(E.NOTE_WORDS, wf))} (onsets {[round(w['start'], 3) for w in nl['words']]} s), banner f{f0}-f{f1} "
               f"(line end {nl['t1']:.3f} s + 0.15), card text from f{ed.SEG['S10']['f0'] + nt['card_from_lf']}"
               + (f'; BAD {bad[:6]}' if bad else ''))
        # plain: no app name, logo or interface; nothing but the words and the stamp
        tx = {t for f in range(f0, f1 + 1) for el, t in self.texts.get(f, []) if el in ('notification', 'notification card', 'stamp')}
        extra = [t for t in tx if not (t == D.DELIVERY_STAMP or ' '.join(E.NOTE_WORDS).startswith(t))]
        report('the notification is plain (only its words and the 5:21 AM stamp; no app name, logo or real interface)',
               not extra and not any('snack' in t.lower() for t in tx), f'texts {sorted(tx)}')
        # tracked to the phone: the tail's tip on the tracked card (tracks.json tail_tip, from cardQuad)
        errs = []
        for lf in range(E.NOTE_TAIL_LF[0], E.NOTE_TAIL_LF[1]):
            f = ed.SEG['S10']['f0'] + lf
            tb = [b for _, el, _, _, b, c in self.boxes.get(f, []) if el == 'notification tail']
            tip = nt['tail_tip'][lf]
            if f < f0 or not tip:
                continue
            if not tb:
                errs.append(99)
                continue
            tx_, ty_ = ed.to_screen(ed.view(f, ed.SEG['S10']), tip)
            # the tail points up: its ink top = the tracked tip less its 6 px outline, which runs past a sharp point
            # (a ~20 degree tip: up to ~9 px); the tip's x inside the tail
            over = ty_ - tb[0][1]
            errs.append(0 if (0 <= over <= 12 and tb[0][0] <= tx_ <= tb[0][2]) else 99 + abs(over))
            self.tail_over = max(getattr(self, 'tail_over', 0), over)
        report("notification tracked to the phone: the tail's tip on the card on Brody's screen (tracks.json cardQuad; the "
               "tail's ink top at most 12 px above the tracked point: its sharp outline)", bool(errs) and max(errs) == 0,
               f"{len(errs)} frames (S10 lf {E.NOTE_TAIL_LF[0]}-{E.NOTE_TAIL_LF[1] - 1}), outline past the point <= "
               f"{getattr(self, 'tail_over', 0):.1f} px; it "
               f"retracts lf {E.NOTE_TAIL_LF[1]}-{E.NOTE_TAIL_LF[2] - 1} (before his hand reaches the phone, take-phone "
               f"f{self.FE['take-phone']})")

    def check_strip(self):
        ed = self.ed
        fs, fb = ed.f_strip, ed.black[0]
        on = sorted(f for f, bs in self.boxes.items() if any(el == 'rule strip 6' for _, el, *_ in bs))
        settled = sorted(f for f in on if all(c for _, el, _, _, _, c in self.boxes[f] if el == 'rule strip 6'))
        loop = sorted(f for f, bs in self.boxes.items() if any(el == 'rule 6 loop' for _, el, *_ in bs))
        loop_set = sorted(f for f in loop if all(c for _, el, _, _, _, c in self.boxes[f] if el == 'rule 6 loop'))
        txt = {t for f in on for el, t in self.texts.get(f, []) if el == 'rule strip 6'}
        im, x, y, _ = ed.strip_xy(fb - 1)
        sc = ed.strip_pos['scale']
        six = (x + ed.strip.six['centre'][0] * sc, y + ed.strip.six['centre'][1] * sc)
        lb = self.els(fb - 1, 'rule 6 loop')
        sb = self.els(fb - 1, 'rule strip 6')
        rings = bool(lb) and lb[0][0] < six[0] < lb[0][2] and lb[0][1] < six[1] < lb[0][3]
        ok = (on == list(range(fs, fb)) and txt == {D.RULES_OVERLAY[0]} and settled and settled[0] == fs + E.STRIP_SLIDE - 1
              and loop and loop[0] == fs + E.STRIP_SLIDE and loop_set and loop_set[0] - loop[0] == E.STRIP_LOOP
              and loop[-1] == fb - 1 and rings and fs == 2005 and fb == 2130)
        report("rule 6 strip: exactly \"6. NO DELIVERIES AFTER MIDNIGHT. IT LEARNS THE DRIVER'S VOICE.\" f2005-f2129 (B16's "
               "start to the cut to black), the red marker loop drawn round the '6' over 0.4 s", ok,
               f"strip on {fmt_runs(on)}, slides in, landed from f{settled[0] if settled else None}; text {sorted(txt)}; "
               f"loop f{loop[0] if loop else None}-f{loop[-1] if loop else None}, complete from f{loop_set[0] if loop_set else None} "
               f"({E.STRIP_LOOP} fr = {E.STRIP_LOOP / FPS:.2f} s), round the '6' at ({six[0]:.0f}, {six[1]:.0f}); strip ink "
               f"{[round(v) for v in sb[0]] if sb else None}")
        # the strip over Brody's head box (his face turned away: no face keep-clear there): listed
        T = self.tracks['segments']['S08c']
        over = []
        for f in range(fs, fb):
            st = self.els(f, 'rule strip 6')
            lf = f - ed.SEG['S08c']['f0']
            hb = T.get('brodyHeadBox', [None] * (lf + 1))[lf]
            if st and hb and inter(st[0], hb) > 0:
                cos = T.get('brodyFaceCos', [None] * (lf + 1))[lf]
                over.append((f, cos))
        report("rule strip over Brody's head box in S08c (the back of his beanie: his face turned away, cos < 0.3; "
               'judgement: the strip must land on B16 and keep 3 readable lines)', None,
               (f"{fmt_runs([f for f, _ in over])} (S08c lf {over[0][0] - ed.SEG['S08c']['f0']}-{over[-1][0] - ed.SEG['S08c']['f0']}), "
                f"face cos max {max((c for _, c in over if c is not None), default=float('nan')):.2f}") if over else 'none')

    # ------------------------------------------------------------------ 4. texts (spelling) and F4 flashes
    def check_texts(self):
        ed = self.ed
        blob = (' '.join(D.OVERLAYS) + ' ' + ' '.join(D.RULES_OVERLAY) + ' ' + ' '.join(r[2] for r in D.CTA_ALTERNATES) + ' '
                + D.TALLY['start'] + ' ' + D.TALLY['end'] + ' ' + D.DELIVERY_STAMP)
        bad, gen = [], set()
        s0, s1 = ed.spin[0], ed.spin[1]
        for r in self.ov['texts']:
            el, t = r['element'], r['text']
            if el == 'caption' or t in blob:
                continue
            a, b = r['frames']
            if el in ('notification', 'notification card') and ' '.join(E.NOTE_WORDS).startswith(t):
                continue  # the word-by-word build: a prefix of 'Your nuggets were delivered.'
            if el == 'clock' and s0 <= a and b < s1 and mins(t) is not None and ed.spin[2] <= mins(t) <= ed.spin[3]:
                gen.add(t)
                continue
            bad.append(f'{el} {t!r} f{a}-{b}')
        exact = {'rule strip 6': {D.RULES_OVERLAY[0]}, 'label': {E.LABEL_TEXT}, 'end card': {'1K LIKES = PART 5'},
                 'stamp': {D.DELIVERY_STAMP}, 'tally': {D.TALLY['start'], D.TALLY['end']}}
        for el, t in exact.items():
            seen = {r['text'] for r in self.ov['texts'] if r['element'] == el}
            if seen != t:
                bad.append(f'{el}: {sorted(seen)} (want {sorted(t)})')
        els = sorted({r['element'] for r in self.ov['texts'] if r['element'] != 'caption'})
        report('overlay text spelled exactly as in data.py (OVERLAYS, RULES_OVERLAY, CTA, TALLY, DELIVERY_STAMP)', not bad,
               f"{len(els)} elements ({', '.join(els)}); {len(gen)} generated spin readings ({', '.join(sorted(gen, key=mins))})"
               + (f'; NOT AS IN data.py: {bad}' if bad else ''))
        allt = ' '.join(r['text'] for r in self.ov['texts']) + ' ' + ' '.join(c['text'] for c in self.caps)
        hits = re.findall('rob' + 'lox', allt, re.I)  # the platform name (spelled in two parts so this file never shows it)
        app = [r['text'] for r in self.ov['texts'] if r['element'] != 'caption' and 'snack' in r['text'].lower()]
        report('no brand or platform name on screen; the made-up app name never on an overlay (only in the purple caption '
               'of the spoken line)', not hits and not app,
               f"{len(hits)} platform-name hits; app name in overlays: {app or 'none'}; in captions: "
               + ', '.join(c['text'] for c in self.caps if 'snack' in c['text'].lower()))
        p3e = sorted({el for bs in self.boxes.values() for _, el, *_ in bs if el in PART3_ELEMENTS})
        p3t = sorted({t for t in PART3_TEXTS if t.lower() in allt.lower()})
        drawn_sign = sorted({el for bs in self.boxes.values() for _, el, *_ in bs if 'sign' in el.lower()})
        report("nothing Part-3-specific left (stamps, the name tag, '(OUT LOUD)', RRRIP/CREEEAK, the rule 3 strip, the S19 HUD)",
               not p3e and not p3t, f'elements {p3e or "none"}; texts {p3t or "none"}')
        sg = self.tracks['sign']
        report("'OPEN 24 HOURS' sign: drawn only where the back wall is in frame (S11, S13) and the set does not show it; "
               'never doubled', not drawn_sign and sg['drawn'] is False,
               f"not drawn ({sg['why']}); in frame: {sg['in_frame']}")
        # F4: no flash under 8 frames (elements, gaps, text states); the spin and the word-by-word build excepted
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
        built = []
        for r in self.ov['texts']:
            el, t = r['element'], r['text']
            a, b = r['frames']
            if el == 'caption' or t in gen or (el == 'clock' and s0 <= a and b < s1):
                continue  # the spinning clock changes every frame by design (a time-lapse readout, not a flash)
            if el in ('notification', 'notification card') and t != ' '.join(E.NOTE_WORDS):
                built.append(f'{el} {t!r} {b - a + 1} fr')
                continue  # the word-by-word build in sync with the voice (A8): the text grows, nothing flashes
            if b - a + 1 < 8:
                state.append(f'{el} {t!r} f{a}-{b}')
        report('no flash under 8 frames (F4): elements, gaps and text states', not (short or blink or state),
               f'{len(pres)} elements' + (f'; SHORT {short}' if short else '') + (f'; BLINK {blink}' if blink else '')
               + (f'; STATE {state}' if state else '') + f"; excepted by design: the spin's readings, the word build ({', '.join(built)})")
        # the clock's states on their frames (data.OVERLAYS)
        FE = self.FE
        # the last frame before the black with the clock on (S08c is off: CLOCK_OFF_SEG, it holds '6:22 PM' to its cut)
        last_on = max(f for f in range(ed.black[0]) if ed.seg_of(f)['id'] not in E.CLOCK_OFF_SEG)
        want = {0: '5:59 PM', FE['clock-602'] - 1: '5:59 PM', FE['clock-602']: '6:02 PM', FE['clock-603'] - 1: '6:02 PM',
                FE['clock-603']: '6:03 PM', FE['clock-spin'] - 1: '6:03 PM', FE['clock-spin']: '6:03 PM',
                FE['screen-1']: '6:19 PM', FE['clock-621'] - 1: '6:19 PM', FE['clock-621']: '6:21 PM',
                FE['clock-622'] - 1: '6:21 PM', FE['clock-622']: '6:22 PM', last_on: '6:22 PM',
                FE['clock-623']: '6:23 PM', self.N - 1: '6:23 PM'}
        bad = [f'f{f} {dict(self.texts[f]).get("clock")!r} (want {t!r})' for f, t in want.items() if dict(self.texts[f]).get('clock') != t]
        spin = [mins(dict(self.texts[f]).get('clock', '')) for f in range(FE['clock-spin'], FE['screen-1'] + 1)]
        mono = all(b_ >= a_ for a_, b_ in zip(spin, spin[1:])) and spin[-1] == 18 * 60 + 19 and spin[0] == 18 * 60 + 3
        steps = [b_ - a_ for a_, b_ in zip(spin, spin[1:])]
        dead = all(c for _, el, _, _, _, c in self.boxes[FE['screen-1']] if el == 'clock')
        ok_ev = (FE['clock-602'] == ed.SEG['S07']['f0'] == 912 and FE['clock-603'] == 961 and FE['clock-spin'] == ed.SEG['S10']['f0'] == 1093
                 and FE['screen-1'] == 1105 and FE['clock-621'] == ed.SEG['S12']['f0'] == 1274 and FE['clock-622'] == ed.SEG['S08b']['f0'] == 1850
                 and FE['clock-623'] == ed.SEG['S15']['f0'] == 2160)
        report("clock states on their frames ('5:59 PM' f0, '6:02 PM' f912, '6:03 PM' f961, the spin f1093 -> '6:19 PM' "
               "stopping dead f1105, '6:21 PM' f1274, '6:22 PM' f1850, off in S08c (no clear spot) and on the BLACK, '6:23 PM' "
               "f2160 to the end)",
               not bad and ok_ev and mono and dead,
               ', '.join(f'f{f} {t}' for f, t in sorted(want.items())) + f'; spin minutes per frame {steps} (linear, no ease), '
               f"{'stops dead (no pop)' if dead else 'POPS on the stop'}" + (f'; BAD {bad}' if bad else '') + ('' if ok_ev else '; event frames moved'))
        # the tally's silent red tick to 4 on 'gone', no stamp
        gone = next(w for l in self.WT['B17'] for w in l['words'] if key(w['w']) == 'GONE')
        t3, t4 = dict(self.texts[FE['tally-4'] - 1]).get('tally'), dict(self.texts[FE['tally-4']]).get('tally')
        ok = (FE['tally-4'] == onset_frame(gone['start']) == 2258 and t3 == D.TALLY['start'] and t4 == D.TALLY['end']
              and not any('stamp' == el for bs in self.boxes.values() for _, el, *_ in bs) and D.TALLY['stamp'] is False)
        report("tally ticks 'RULES BROKEN: 3' -> '4' (red) on 'gone' (B17), no stamp", ok,
               f"'gone' at {gone['start']:.3f} s -> f{onset_frame(gone['start'])}; f{FE['tally-4'] - 1} {t3!r}, f{FE['tally-4']} {t4!r} "
               f"(a {E.TALLY_TICK}-frame 1.3x pop); no stamp element")

    # ------------------------------------------------------------------ 5. events (records)
    def check_events(self):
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
                elif v.startswith('absent:'):
                    (got if v[7:] not in have else nope).append(v)
                elif v.startswith('caption:'):
                    bid = v[8:]
                    (got if any(c['beat'] == bid and c['first_frame'] <= f <= c['last_frame'] for c in self.spoken)
                     else nope).append(v)
                elif v in have:
                    got.append(v)
                else:
                    nope.append(v)
            self.event_rows.append((e['id'], f, e['segment'], got, nope))
            if nope:
                bad.append(f"{e['id']} f{f}: {nope}")
        report('every edit_only event (and the edit part of the scare peak) has its visual on its frame (records)',
               not bad and not missing_map,
               f"{len(self.event_rows)} events" + (f'; MISSING {bad}' if bad else '') + (f'; unmapped {missing_map}' if missing_map else ''))
        cb = []
        for e in edit_only:
            m = re.fullmatch(r'captions-(B\d\d)', e['id'])
            if m:
                first = min((c['first_frame'] for c in self.caps if c['beat'] == m.group(1)), default=None)
                cb.append(f"{m.group(1)} event f{e['frame']} / first pop f{first}")
        report('caption events vs the first pop of each beat', None, '; '.join(cb))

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
        # grade samples: the middle clip frame of each shot, outside the shake (one per shot)
        self.grade_samples = {}
        for s in ed.segs:
            if s['kind'] != 'clip':
                continue
            cands = [f for f in range(s['f0'], s['f1']) if ed.view(f, s) == (0.0, 0.0, W, H)]
            if cands:
                f = cands[len(cands) // 2]
                self.grade_samples[s['id']] = f
                need.setdefault(f, set()).add('grade')
        fz = ed.f_freeze
        for f in (fz, fz + 2, fz + 3, fz + 10, fz + 15, self.FE['cta'] - 1, self.FE['cta'] + 6):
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
                    if 'grade' in need[f]:
                        rec['raw_under'] = half(ed.picture(f, seg, raw)[0])
                        g, r_ = np.asarray(graded, np.int16), np.asarray(raw, np.int16)
                        for who, rows in self.tracks['faces'].get(seg['id'], {}).items():
                            b = rows[lf] if lf < len(rows) else None
                            if b:
                                x0, y0, x1, y1 = [max(0, v) for v in b]
                                dx, dy = (x1 - x0) * 0.2, (y1 - y0) * 0.2
                                sl = (slice(int(y0 + dy), int(min(H, y1 - dy))), slice(int(x0 + dx), int(min(W, x1 - dx))))
                                if sl[0].stop > sl[0].start and sl[1].stop > sl[1].start:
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
        return out, face_res, lift_faces

    def raw_frame_means(self):
        """Per-frame mean luma of the assembled clips without the edit (no grade, no overlays; 270x480): the 'before'."""
        out = [0.0] * self.N
        for s in self.ed.segs:
            if s['kind'] != 'clip':
                continue
            p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(EP / s['clip']), '-vf',
                                  'scale=270:480:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
            for f in range(s['f0'], s['f1']):
                b = p.stdout.read(270 * 480 * 3)
                if len(b) < 270 * 480 * 3:
                    break
                out[f] = float(luma(np.frombuffer(b, np.uint8).reshape(480, 270, 3)).mean())
            p.stdout.close()
            p.wait()
        fz = self.ed.SEG['FREEZE']
        for f in range(fz['f0'], fz['f1']):
            out[f] = out[fz['source']['frame']]
        return out

    def check_pixels(self, sheets):
        ed = self.ed
        need = self.needed_frames()
        cap_frames = {}
        for c in self.caps:
            f = min(c['first_frame'] + 3, c['last_frame']) if c['kind'] == 'spoken' else c['word_frames'][-1] + 3
            cap_frames.setdefault(f, []).append(c)
        print(f'INFO  rebuilding {len(need)} frames without overlays (src/edit.py picture path) ...', flush=True)
        U, face_res, lift_faces = self.underlays(need)
        thumbs, ev_thumbs, big = {}, {}, {}
        blk = ed.SEG['BLACK']
        black_max, black_n, black_px = 0, 0, 0
        match, present = [], []
        cap_ok, cap_bad = 0, []
        means, means_under, clipped = [], [], {}
        note_px, strip_px, tally_red = {}, {}, None
        p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(EP / 'render' / 'picture.mp4'),
                              '-sws_flags', 'accurate_rnd+full_chroma_int', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                             stdout=subprocess.PIPE)
        frz = {}
        ev_frames = {f for _, f, *_ in self.event_rows}
        laund = {s['id'] for s in ed.segs if s['kind'] == 'clip' and ed.SEG['S08a']['f0'] <= s['f0'] < ed.black[0]
                 and s['id'] not in ('S12',)}
        look = {300, 520, 1110, 1127, 2020, 2140, 2165, 2258, 2290, 2320}
        for fi in range(self.N):
            buf = p.stdout.read(W * H * 3)
            if len(buf) != W * H * 3:
                report(f'picture.mp4 decodes to {self.N} frames', False, f'ended at {fi}')
                break
            arr = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
            small = arr[::4, ::4]
            means.append(float(luma(small).mean()))
            bxs = self.boxes.get(fi, [])
            mu = ~box_mask([b[4] for b in bxs], 0.25, grow=8, shape=small.shape[:2])
            means_under.append(float(luma(small)[mu].mean()) if mu.any() else 0.0)
            sid = ed.seg_of(fi)['id']
            if sid in laund:  # the laundromat: blown-out share (luma >= 250 / any channel >= 250) outside the overlays
                m = ~box_mask([b[4] for b in bxs], 0.25, grow=8, shape=small.shape[:2])
                ys = luma(small)[m]
                clipped.setdefault(sid, []).append((float((ys >= 254).mean()), float((small[m].max(axis=1) >= 250).mean()),
                                                    float(np.percentile(ys, 99.9))))
            if blk['f0'] <= fi < blk['f1']:
                black_max = max(black_max, int(arr.max()))
                black_px += int((arr.max(axis=2) > 0).sum())
                black_n += 1
            wantf = fi in U or fi in cap_frames or fi in ev_frames or fi in look or fi in (1128, 2129, self.FE['tally-4'] + 8)
            if not wantf:
                continue
            im = Image.fromarray(arr)
            if fi in look:
                big[fi] = im.resize((540, 960), Image.LANCZOS)
            if fi == 1128:  # the notification, all four words in: green outline + its words + the stamp
                nb = self.els(fi, 'notification')[0]
                reg = arr[int(nb[1]):int(nb[3]), int(nb[0]):int(nb[2])].astype(np.int16)
                note_px = {'green': int((np.abs(reg - np.array(E.GREEN, np.int16)).max(axis=2) <= 40).sum()),
                           'dark text': int((reg.max(axis=2) < 70).sum()), 'white': int((reg.min(axis=2) > 235).sum())}
            if fi == 2129:  # the strip: its paper and the red loop
                sb = self.els(fi, 'rule strip 6')[0]
                reg = arr[int(sb[1]):int(sb[3]), int(sb[0]):int(sb[2])].astype(np.int16)
                strip_px = {'paper': int((np.abs(reg - np.array(E.PAPER, np.int16)).max(axis=2) <= 30).sum()),
                            'red': int((np.abs(reg - np.array(E.RED, np.int16)).max(axis=2) <= 50).sum())}
            if fi == self.FE['tally-4'] + 8:
                tb = self.els(fi, 'tally')[0]
                reg = arr[int(tb[1]):int(tb[3]), int(tb[0]):int(tb[2])].astype(np.int16)
                tally_red = int((np.abs(reg - np.array(E.RED, np.int16)).max(axis=2) <= 50).sum())
            if fi in cap_frames:
                thumbs[fi] = im.resize((TW, TH), Image.LANCZOS)
                for c in cap_frames[fi]:
                    if c['kind'] != 'spoken':
                        continue
                    bb = c['box']
                    x0, y0, x1, y1 = [int(v) for v in bb]
                    reg = arr[max(0, y0):y1, max(0, x0):x1].astype(np.int16)
                    okc = True
                    for hx in set(c['colours']):
                        rgb = np.array([int(hx[i:i + 2], 16) for i in (1, 3, 5)], np.int16)
                        if int((np.abs(reg - rgb).max(axis=2) <= 40).sum()) < 150:
                            okc = False
                    if okc and int((reg.max(axis=2) < 40).sum()) > 300:
                        cap_ok += 1
                    else:
                        cap_bad.append(f"{c['beat']} {c['text']} f{fi}")
            if fi in ev_frames:
                ev_thumbs[fi] = im.resize((TW, TH), Image.LANCZOS)
            if fi in U:
                u = U[fi]
                h = half(im)
                inside = box_mask([b[4] for b in bxs], 0.5, grow=34, shape=(HH, HW))
                d = np.abs(h - u['under']).max(axis=2)
                match.append((fi, u['seg'], float(d[~inside].mean()) if (~inside).any() else 0.0))
                for name, el, kind, grp, b, chk in bxs:
                    mb = box_mask([b], 0.5, shape=(HH, HW))
                    if mb.sum() < 4 or not chk:
                        continue
                    # a marker loop is a thin ring in a big box: its 95th percentile, not its mean
                    present.append((fi, el, float(np.percentile(d[mb], 95)) if el.endswith('loop') else float(d[mb].mean())))
                if 'plain' in u:
                    u['moved'] = float(np.abs(h - u['plain']).max(axis=2)[~inside].mean())
                if 'raw_under' in u:
                    m = ~inside
                    ru = u['raw_under'].astype(np.float32)
                    yr = luma(u['raw_under'])[m]
                    # the pixels the grade visibly cools: shadows (luma 8 to 25%) that are not warm (R - B < 4 in the
                    #   clip); near-black (< 8) moves < 1 level under a multiplicative 10% cool and is left out
                    yru = luma(u['raw_under'])
                    sh = m & (yru >= 8) & (yru < 0.25 * 255) & ((ru[..., 0] - ru[..., 2]) < 4)
                    share = float(sh.mean())
                    br = lambda a: float((a[..., 2].astype(np.float32) - a[..., 0])[sh].mean()) if share >= 0.005 else None  # noqa: E731
                    u['grade'] = (float(yr.mean()), float(luma(h)[m].mean()), br(u['raw_under']), br(h), share)
                if u['seg'] == 'FREEZE':
                    frz[fi] = (h, inside)
        p.stdout.close()
        p.wait()
        self.big = big
        bad = [(f, s, round(m, 2)) for f, s, m in match if m > 3.0]
        report("picture.mp4 = the edit's frame outside every box (cuts, events, samples; half size, max-channel MAD)", not bad,
               f'{len(match)} frames, worst {max(m for *_, m in match):.2f} (f{max(match, key=lambda x: x[2])[0]})'
               + (f'; BAD {bad}' if bad else ''))
        cut_frames = sorted({s['f0'] for s in ed.segs} | {s['f1'] - 1 for s in ed.segs})
        report('every clip on its own frames: first and last frame of each segment match the clip (+ grade)',
               not [x for x in match if x[0] in cut_frames and x[2] > 3],
               f"{len(cut_frames)} cut frames, worst {max(m for f, _, m in match if f in cut_frames):.2f}")
        weak = [(f, el, round(m, 1)) for f, el, m in present if m < 6 and el not in ('label', 'tally', 'notification card')]
        report('every settled box really drawn (box vs the same frame without overlays; events, cuts, samples)', not weak,
               f'{len(present)} boxes, min {min(m for *_, m in present):.1f}' + (f'; WEAK {weak[:8]}' if weak else ''))
        nb = blk['f1'] - blk['f0']
        black_ok = black_n == nb == 30 and black_max == 0
        report(f"BLACK f{blk['f0']}-{blk['f1'] - 1} is true black: every pixel (0, 0, 0), nothing drawn", black_ok,
               f'{black_n} frames x {W * H} px: {black_px} px not 0 (max {black_max}/255; intra-coded)')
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
                elif v == 'picture:freeze' and eid == 'freeze':
                    a_, b_ = frz.get(f + 10), frz.get(f + 15)
                    if a_ is not None and b_ is not None:
                        m = ~(a_[1] | b_[1])
                        mad = float(np.abs(a_[0] - b_[0]).max(axis=2)[m].mean())
                    else:
                        mad = 99
                    fl, fl2, tn = frz.get(f), frz.get(f + 2), frz.get(f + 3)
                    rgb = lambda x: x[0][~x[1]].reshape(-1, 3).mean(axis=0) if x is not None else np.zeros(3)  # noqa: E731
                    r0, r2, r3 = rgb(fl), rgb(fl2), rgb(tn)
                    flash = r0[0] > 115 and r0[0] > 4 * max(r0[1], r0[2], 1) and r2[0] > 115 and r3[0] < r0[0] - 40
                    pe.append((eid, v, mad < 1.5 and flash,
                               f"red flash f{f}-f{f + 2} mean RGB {r0.round(0).tolist()} / {r2.round(0).tolist()}, then the tint "
                               f"f{f + 3} {r3.round(0).tolist()}; held frame f+10 vs f+15 outside the boxes MAD {mad:.2f}; punch "
                               f"x{ed.freeze_punch['zoom']}"))
                elif v == 'picture:freeze':  # still the held frame: above the card (no CTA darken there) vs f+15
                    a_, b_ = frz.get(f), frz.get(ed.f_freeze + 15)
                    if a_ is not None and b_ is not None:
                        m = ~(a_[1] | b_[1])
                        m[int((E.CTA_XY[1] - E.CTA_CARD[1] / 2 - 30) / 2):] = False
                        mad = float(np.abs(a_[0] - b_[0]).max(axis=2)[m].mean())
                    else:
                        mad = 99
                    pe.append((eid, v, mad < 1.5, f'f{f} vs f{ed.f_freeze + 15} above the card, outside the boxes: MAD {mad:.2f}'))
                elif v == 'picture:cta darken':
                    a_, b_ = frz.get(self.FE['cta'] - 1), frz.get(self.FE['cta'] + 6)
                    if a_ is not None and b_ is not None:
                        m = ~(a_[1] | b_[1])
                        m[:int((E.CTA_XY[1] - E.CTA_CARD[1] / 2 + 60) / 2)] = False
                        la, lb = float(luma(a_[0])[m].mean()), float(luma(b_[0])[m].mean())
                        pe.append((eid, v, lb < la * 0.75, f'below the card top, outside the boxes: luma {la:.1f} -> {lb:.1f}'))
                    else:
                        pe.append((eid, v, False, 'frames missing'))
        badpe = [x for x in pe if not x[2]]
        report('picture effects on their frames (the peak shake, the black, the freeze: flash, tint, hold; the CTA darken)',
               not badpe, '; '.join(f'{e} {v[8:]} {"ok" if ok else "BAD"} ({m})' for e, v, ok, m in pe))
        report('captions really on screen (fill colours + black stroke in each box, 4th frame)', not cap_bad,
               f'{cap_ok}/{len(self.spoken)}' + (f'; BAD {cap_bad}' if cap_bad else ''))
        report("the notification on screen with its green outline, dark words, white card (f1128)", bool(note_px)
               and note_px['green'] > 2000 and note_px['dark text'] > 3000 and note_px['white'] > 50000, f'{note_px}')
        report('the rule strip on screen: paper + the red loop round the 6 (f2129)', bool(strip_px) and strip_px['paper'] > 50000
               and strip_px['red'] > 800, f'{strip_px}')
        report("the tally's '4' in red (f2266)", tally_red is not None and tally_red > 400, f'{tally_red} red px in its box')
        # the grade
        rows = [(sid, f, *U[f]['grade']) for sid, f in self.grade_samples.items() if 'grade' in U.get(f, {})]
        lift_until = ed.grade.lift_until
        dk = [(s, f) for s, f, yr, yg, *_ in rows if f >= lift_until and yg < yr * 0.97]
        cool = [(s, None if br is None else bg - br, sh) for s, f, yr, yg, br, bg, sh in rows]
        report('grade: from the cut to S07 on (no lift), as readable as the clips (luma graded vs ungraded, outside overlays)',
               not dk, '; '.join(f'{s} f{f} {yr:.1f}->{yg:.1f}' for s, f, yr, yg, *_ in rows))
        report("grade: Part 3's cold shadows (mean B-R, graded minus clip, over the pixels it visibly cools: luma 8 to 25% and not warm, "
               'outside the overlays; shots with >= 0.5% such pixels)', all(c > 0.3 for s, c, _ in cool if c is not None),
               ', '.join(f'{s} {c:+.1f} ({sh:.0%})' if c is not None else f'{s} n/a ({sh:.1%})' for s, c, sh in cool))
        fr_bad = [x for x in face_res if x[2] > 1.5]
        report("grade: faces untouched by the cold tint (inner 60% of each visible face's head box, graded vs clip, outside "
               'the apartment lift)', not fr_bad,
               f"{len(face_res)} faces, max MAD {max((x[2] for x in face_res), default=0):.2f}" + (f'; BAD {fr_bad}' if fr_bad else '')
               + (f"; in the lift (by design): {', '.join(f'f{f} {w} {m:.1f}' for f, w, m in lift_faces)}" if lift_faces else ''))
        raw = self.raw_frame_means()
        if len(means) == self.N:
            pa, pb = float(np.percentile(raw[:lift_until], 10)), float(np.percentile(means[:lift_until], 10))
            pu = float(np.percentile(means_under[:lift_until], 10))
            report(f"apartment night readable but dark: 10th percentile of the frame mean luma over f0-f{lift_until - 1}, the "
                   f"picture under its overlays, near Part 3's ({PART3_P10}; {PART3_P10_UNDER} under its overlays)",
                   abs(pu - PART3_P10) <= 2.5 and abs(pu - PART3_P10_UNDER) <= 2.5,
                   f'{pa:.1f} (clips) -> {pu:.1f} (picture.mp4 under the overlays; {pb:.1f} with them: the captions cover more '
                   f'of the darkest frames than in Part 3); median {np.median(raw[:lift_until]):.1f} -> '
                   f'{np.median(means_under[:lift_until]):.1f} (LIFT {E.Grade.LIFT}, KNEE {E.Grade.KNEE}, as Part 3)')
            cl = {sid: (max(x[0] for x in v), max(x[1] for x in v), max(x[2] for x in v),
                        float(np.mean([means_under[f] for f in range(ed.SEG[sid]['f0'], ed.SEG[sid]['f1'])])))
                  for sid, v in clipped.items()}
            report('the laundromat bright but not blown out (per shot, under the overlays: max share of clipped luma >= 254 '
                   '(< 0.2%), the 99.9th percentile luma, the share with a channel >= 250 (its white table and washers, '
                   'listed); mean luma > 110)', all(a < 0.002 for a, *_ in cl.values()) and min(x[3] for x in cl.values()) > 110,
                   '; '.join(f'{sid} {a:.2%}, p99.9 {p:.0f}, {b:.1%}, mean {m:.0f}' for sid, (a, b, p, m) in cl.items())
                   + '; the grade leaves highlights untouched (it only cools shadows; the lift ends at f911)')
            seg_means = [(s['id'], float(np.mean(raw[s['f0']:s['f1']])), float(np.mean(means[s['f0']:s['f1']]))) for s in ed.segs]
            flips = [(a[0], b[0]) for i, a in enumerate(seg_means) for b in seg_means[i + 1:]
                     if abs(a[1] - b[1]) > 10 and (a[1] - b[1]) * (a[2] - b[2]) <= 0]
            report('light states stay distinct (mean frame luma per shot, clips -> picture.mp4: no two shots more than 10 apart '
                   'swap order; BLACK 0)', not flips and seg_means[[s['id'] for s in ed.segs].index('BLACK')][2] == 0.0,
                   '; '.join(f'{s} {a:.0f}->{b:.0f}' for s, a, b in seg_means) + (f'; SWAPPED {flips}' if flips else ''))
        else:
            report('grade: apartment p10, laundromat, light states', False, f'frame counts: picture {len(means)}')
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
            col = {'face': (255, 60, 220), 'hand': (255, 150, 0)}.get(kk, (255, 40, 40))
            d.rectangle(q(kb), outline=col, width=1)
        for name, el, kind, grp, b, chk in self.boxes.get(fi, []):
            col = (60, 255, 90) if (kind == 'caption' or el in hi) else (255, 230, 0)
            d.rectangle(q(b), outline=col, width=2 if el in hi or kind == 'caption' else 1)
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
        legend = ("Local three.js render + local edit (not AI). Boxes: green = caption / the event's element, yellow = other "
                  "overlays, cyan = safe zone, magenta = faces (the boys' faces, its lens), orange = its hands (one box per "
                  'mesh), red = the green slide.')
        tiles = []
        for fi in sorted(cap_frames):
            for c in cap_frames[fi]:
                n = c['last_frame'] - c['first_frame'] + 1
                who = f"{c['beat']} {c['speaker'][:5]}" + (' (notification)' if c['kind'] != 'spoken' else '')
                tiles.append(self.draw_tile(thumbs[fi], fi, f"f{c['first_frame']}-{c['last_frame']} {who}", f"{c['text']} ({n} fr)"))
        self.sheet(tiles, f"Part 4: every caption ({len(tiles)}), on its 4th frame (the notification once its last word is in)",
                   legend, EP / 'final' / 'caption-check-sheet.jpg')
        tiles = []
        for eid, f, sid, got, nope in self.event_rows:
            vis = [v for v in got if not v.startswith(('picture:', 'absent:', 'caption:'))]
            pic = [v.split(':', 1)[1] for v in got if v.startswith(('picture:', 'absent:', 'caption:'))]
            tiles.append(self.draw_tile(ev_thumbs[f], f, f'f{f} {eid} ({sid})', ', '.join(vis + pic), hi=set(vis)))
        self.sheet(tiles, f'Part 4: every edit_only event and edit part ({len(tiles)}), on its own frame', legend,
                   EP / 'final' / 'overlay-check-sheet.jpg', cols=8)
        # the look frames at 540x960 (render/check/, not committed)
        if self.big:
            ks = sorted(self.big)
            S = Image.new('RGB', (5 * 546 + 6, ((len(ks) + 4) // 5) * 966 + 6), (14, 14, 16))
            for i, k in enumerate(ks):
                S.paste(self.big[k], (6 + (i % 5) * 546, 6 + (i // 5) * 966))
            out = EP / 'render' / 'check' / 'look-540x960.jpg'
            out.parent.mkdir(parents=True, exist_ok=True)
            S.save(out, quality=88)
            print(f'INFO  wrote {out} (frames {ks} at 540x960)')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--no-pixels', action='store_true', help='records only (no picture.mp4 decode, no sheets)')
    a = ap.parse_args()
    ck = Checker()
    have = ck.check_file() if not a.no_pixels else False
    ck.check_timeline()
    ck.check_layout()
    ck.check_hud()
    ck.check_freeze()
    ck.check_captions()
    ck.check_notification()
    ck.check_strip()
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
