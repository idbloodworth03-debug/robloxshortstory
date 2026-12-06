#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v3): the picture checks (VIDEO_RULES step 5, H1 'Captions' + 'Layout', C4, C5, F1-F6)
on what src/edit.py made: render/picture.mp4 (the pixels), edit/captions.json and edit/overlays.json (every caption and
every overlay box, per run of frames), against edit/timeline.json, beats.json, audio/word_times.json, edit/tracks.json and
src/data.py. Prints PASS / FAIL / INFO lines with the measured values and lists every exception; exit status 1 on a FAIL.
Adapted from Part 2's. Writes the two check sheets (phone size, 270x480 per frame, boxes drawn):

    final/caption-check-sheet.jpg   every caption chunk (spoken and sound) on its 4th frame: its box (green), the safe
                                    zone (cyan), the keep-clear areas (magenta: faces = a face decal's box below its top
                                    28%, the monster's brass peephole, S12's ring; orange: its hands where they are the
                                    subject, one box per mesh; red: S16a's battery slot, Brody's S18 dive), the other
                                    overlays (yellow)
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
N_FRAMES, N_CLIPS = 2601, 33
PART2_P10 = 17.9  # Part 2's dark-section 10th-percentile frame mean luma (the lift's target)
# keep-clear contacts the edit cannot avoid, each measured and explained (listed in the report, never silent):
# (caption or overlay element, keep-clear area name) -> (max frames, why)
EXCEPTIONS = {
    ('caption B15 THE FLASHLIGHT', 'S16a the battery slot'): (
        2, "the shake's two lowest frames (S16a L13-L14) swing the open tail 15-49 px into the lowest caption spot (y 1366, "
           "the safe zone's floor; Milo's face fills y 350-966 above): motion-blurred, before the clue; the slot is clear of "
           "every caption from 'HAS NO' on and through 'batteries'"),
    ('clock', 'S07 its peephole'): (
        2, "S07 L21-L22, the sprint's whip: the peephole's projected box (x 148-185, y 281-351) is a dark motion-blurred "
           "smear there, nothing of the brass reads (looked at full size)"),
}
CHROME = ('clock', 'label', 'tally')  # the persistent HUD (F6: the corner clock, the top label, the corner tally): kept
#   clear of every face. In S19 (S19a, the S19b close, S19c and the freeze) the creator approved the HUD OFF its fingers
#   (APPROVED ROUGH-CUT CHANGE 1); STEP 6 ITEM 14 (the creator: 'Move them clear') extends that to every shot: a HUD box
#   on any tracked hand part (fingers, palm, forearm) on any frame FAILS (check_hud_clear_hand_parts)
HUD_OFF_HANDS = ('S19a', 'S19b', 'S19c', 'FREEZE')  # check_hud_off_hands: no HUD box on a tracked hand part on any frame
HUD_MOVED = ('S05a', 'S07', 'S05b', 'S09b', 'S13', 'S05d', 'S15', 'S05c')  # STEP 6, ITEM 14 (the creator: 'Move
#   them clear'): the shots where the label / tally / clock sat over its hand and moved off it (src/edit.py LABEL_SEG,
#   TALLY_XY_SEG, CLOCK_XY_SEG; off for the shot alone where no spot is clear: LABEL_OFF_SEG, TALLY_OFF_SEG,
#   CLOCK_OFF_SEG): the creator's seven, plus S09b (the punch), where the forearm tracking added for this item found the
#   HUD on its forearm. check_hud_clear_hand_parts wants >= edit.HUD_HAND_MARGIN px there
STAMP_MARGIN = 10  # px: F6, the stamp's ink box stays this far from Brody's head and face (and its peephole) on every frame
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
        self.kc_cache = {}

    def keep_clear(self, fi):
        """[(label, kind, box)] on screen: src/edit.py's own (the faces, its peephole, S12's ring, its hands where they are
        the subject, S16a's slot, Brody's S18 dive), mapped through the frame's view."""
        if fi not in self.kc_cache:
            self.kc_cache[fi] = self.ed.keep_clear(fi)
        return self.kc_cache[fi]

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
        return True

    def check_timeline(self):
        segs = self.tl['segments']
        ok = (segs[0]['frame0'] == 0 and segs[-1]['frame1'] == self.N == N_FRAMES
              and all(x['frame1'] == y['frame0'] for x, y in zip(segs, segs[1:]))
              and sum(1 for s in segs if s['kind'] == 'clip') == N_CLIPS)
        blk, frz = self.ed.SEG['BLACK'], self.ed.SEG['FREEZE']
        ok &= (blk['f0'], blk['f1']) == (1904, 1934) and (frz['f0'], frz['f1']) == (2453, 2601)
        ok &= frz['source']['segment'] == 'S19c' and frz['source']['local_frame'] == self.ed.SEG['S19c']['frames'] - 1
        report(f'timeline: {N_CLIPS} clips + BLACK + FREEZE, back to back, {N_FRAMES} frames', ok,
               f"{len(segs)} segments; BLACK f{blk['f0']}-{blk['f1'] - 1} ({blk['f1'] - blk['f0']} fr), FREEZE "
               f"f{frz['f0']}-{frz['f1'] - 1} (S19c's last frame, lf {frz['source']['local_frame']})")
        report('punch-ins (timeline punch_ins[])', None,
               f"{len(self.tl['punch_ins'])} listed: none applied (C5's freeze punch-in is the edit's own: "
               f"{self.ed.freeze_punch['zoom']}x over {self.ed.freeze_punch['frames']} frames)")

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
        report("no overlaps between settled elements (the end card's own parts excepted, F6)", not ov,
               'none' if not ov else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in sorted(ov.items())))
        if moving:
            report('overlaps while an element moves (pop-in, slide, fly, stamp slam; not settled)', None,
                   '; '.join(f'{a} x {b} {fmt_runs(v, 3)}' for (a, b), v in sorted(moving.items())))
        cap_bad, ovl_bad, n_frames, kinds = defaultdict(set), defaultdict(set), 0, defaultdict(set)
        chrome_hands = defaultdict(set)
        for f in range(self.N):
            kc = self.keep_clear(f)
            if not kc:
                continue
            n_frames += 1
            for lab, kk, kb in kc:
                kinds[kk].add(re.sub(r'^\S+ ', '', lab))
            for name, el, kind, grp, b, chk in self.boxes.get(f, []):
                if not chk:
                    continue
                for lab, kk, kb in kc:
                    if inter(b, kb) > 0:
                        if kind in ('caption', 'sound'):
                            cap_bad[(el if kind == 'sound' else 'caption ' + el, lab)].add(f)
                        elif el != 'freeze circle':  # the circle is drawn round its fingers by design
                            (chrome_hands if el in CHROME and kk == 'hand' else ovl_bad)[(el, lab)].add(f)
        exc, real = [], {}
        for k, v in cap_bad.items():
            lim = EXCEPTIONS.get(k)
            if lim and len(v) <= lim[0]:
                exc.append(f'{k[0]} x {k[1]} {fmt_runs(v)} ({len(v)} fr): {lim[1]}')
            else:
                real[k] = v
        report("captions keep clear of the faces (the boys' faces, its peephole, S12's ring), its hands where they are "
               "the subject (S02, S05 incl. S05d, S08a, S15, S19 incl. the close, the freeze), S16a's battery slot and "
               "Brody's S18 dive", not real,
               f'{n_frames} frames with keep-clear areas; ' + ('no caption touches one' if not real else
                                                              '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in real.items())))
        if exc:
            report('keep-clear exceptions (measured, explained; see EXCEPTIONS)', None, '; '.join(exc))
        oexc, oreal = [], {}
        for k, v in ovl_bad.items():
            lim = EXCEPTIONS.get(k)
            if lim and len(v) <= lim[0]:
                oexc.append(f'{k[0]} x {k[1]} {fmt_runs(v)} ({len(v)} fr): {lim[1]}')
            else:
                oreal[k] = v
        report('overlays keep clear of the same (the freeze circle round its fingers excepted; the HUD vs its hands: '
               'listed below)', not oreal,
               'none touches one' if not oreal else '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in oreal.items()))
        if oexc:
            report('overlay keep-clear exceptions (measured, explained; see EXCEPTIONS)', None, '; '.join(oexc))
        if chrome_hands:
            report('the HUD (clock, label, tally) over its hands where they creep in from the top (judgement: the HUD '
                   'stays put; faces always clear)', None,
                   '; '.join(f'{a} x {b} {fmt_runs(v)}' for (a, b), v in sorted(chrome_hands.items())))
        # captions below the rule strip (data.RULES_OVERLAY_INTRO), never on it
        bad_strip, gaps = set(), []
        for f in range(self.FE['rule3-strip'], self.FE['rule3-off'] + E.fr(0.24)):
            bs = self.boxes.get(f, [])
            st = [b for _, el, _, _, b, _ in bs if el == 'rule strip 3']
            for name, el, kind, grp, b, chk in bs:
                if kind == 'caption' and st:
                    gaps.append(b[1] - st[0][3])
                    if b[1] < st[0][3] + 8:
                        bad_strip.add(f)
        report('B09-B10 captions sit below the rule strip (RULES_OVERLAY_INTRO; >= 8 px under its ink)', not bad_strip,
               (f'all below it (min gap {min(gaps):.0f} px)' if gaps else 'no caption with the strip')
               if not bad_strip else fmt_runs(bad_strip))

    # ------------------------------------------------------------------ 2a. the HUD off its fingers in S19
    def check_hud_off_hands(self):
        """APPROVED ROUGH-CUT CHANGE 1: on every frame of S19a, S19b, S19c and the freeze, no HUD box (clock, label, tally;
        settled or not) touches a tracked hand part (edit/tracks.json: one box per mesh, the palm and each finger segment,
        mapped through the frame's view: the peak shake, the freeze punch-in); the label and the tally are off there. Also
        the clock's smallest gap to its hand parts and to Brody's head box (tracks.json brodyHeadBox) per shot."""
        ed = self.ed
        bad, on, n = defaultdict(set), defaultdict(set), 0
        gaps = {}

        def gap(a, b):  # > 0: clear by that many px (the larger axis gap); <= 0: overlapping
            return max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3])

        for sid in HUD_OFF_HANDS:
            seg = ed.SEG[sid]
            src = seg['source']['segment'] if seg['kind'] == 'freeze' else sid
            g_hand, g_head = [], []
            for f in range(seg['f0'], seg['f1']):
                n += 1
                hands = [kb for lab, kk, kb in self.keep_clear(f) if kk == 'hand']
                lf = seg['source']['local_frame'] if seg['kind'] == 'freeze' else f - seg['f0']
                hb = self.tracks['segments'][src].get('brodyHeadBox', [None] * (lf + 1))[lf]
                head = ed.map_box(ed.view(f, seg), hb) if hb else None
                for name, el, kind, grp, b, chk in self.boxes.get(f, []):
                    if el not in CHROME:
                        continue
                    if el != 'clock':
                        on[el].add(f)
                    for kb in hands:
                        if inter(b, kb) > 0:
                            bad[(el, sid)].add(f)
                    if el == 'clock':
                        if hands:
                            g_hand.append(min(gap(b, kb) for kb in hands))
                        if head:
                            g_head.append(gap(b, head))
            gaps[sid] = (min(g_hand) if g_hand else None, min(g_head) if g_head else None)
        ok = not bad and not on
        report('S19a, S19b, S19c and the freeze: no HUD box (clock, label, tally) on any tracked hand part (the palm, each '
               'finger segment) on any frame; the label and the tally off there (the creator approved the HUD off its '
               'fingers)', ok,
               (f'{n} frames, none touches; ' if ok else '; '.join([f'{a} x {b}\'s hand {fmt_runs(v)}' for (a, b), v in sorted(bad.items())]
                                                                + [f'{k} on {fmt_runs(v)}' for k, v in on.items()]) + '; ')
               + 'clock clear of its hand parts / of Brody\'s head box by at least: '
               + ', '.join(f"{k} {'-' if a is None else f'{a:.0f}'} / {'-' if h is None else f'{h:.0f}'} px" for k, (a, h) in gaps.items())
               + f"; clock at {E.CLOCK_XY_SEG.get('S19b')} in S19b, {E.CLOCK_XY} elsewhere")

    # ------------------------------------------------------------------ 2b. the HUD clear of every hand part (item 14)
    def check_hud_clear_hand_parts(self):
        """STEP 6, ITEM 14 (the creator: 'Move them clear'): on every frame of EVERY shot, no HUD box (clock, label,
        tally; settled or not) overlaps any tracked hand part of the monster (edit/tracks.json hand_parts: one box per
        mesh, each finger segment, the palm, the forearm, in every shot it is on screen; src/edit.py Edit.hand_parts,
        mapped through the frame's view: the shakes, the freeze punch-in). FAILS on any overlap. Then the smallest gap
        between each HUD element and the hand parts per shot: in the seven shots the creator's item 14 moved (HUD_MOVED)
        it must be at least E.HUD_HAND_MARGIN px (FAIL below); elsewhere listed. Then (report only, nothing moved) every
        caption box over a hand part."""
        ed = self.ed

        def gap(a, b):  # > 0: clear by that many px (the larger axis gap); <= 0: overlapping
            return max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3])

        bad, n_hp, per = defaultdict(set), 0, {}
        cap_on = defaultdict(set)
        for f in range(self.N):
            hp = ed.hand_parts(f)
            if not hp:
                continue
            n_hp += 1
            sid = ed.seg_of(f)['id']
            for name, el, kind, grp, b, chk in self.boxes.get(f, []):
                if el in CHROME:
                    g = min(gap(b, kb) for _, _, kb in hp)
                    k = (sid, el)
                    per[k] = min(per.get(k, 1e9), g)
                    if g <= 0:
                        bad[k].add(f)
                elif kind in ('caption', 'sound') and any(inter(b, kb) > 0 for _, _, kb in hp):
                    cap_on[(sid, el)].add(f)
        report('the HUD (clock, label, tally) never overlaps a tracked hand part of the monster (each finger segment, the '
               'palm, the forearm) on any frame of any shot (STEP 6 item 14, the creator: \'Move them clear\')', not bad,
               f'{n_hp} frames with its hand parts on screen; ' + ('no HUD box touches one' if not bad else
               '; '.join(f'{el} x its hand parts in {sid} {fmt_runs(v)}' for (sid, el), v in sorted(bad.items()))))
        short = {k: g for k, g in per.items() if k[0] in HUD_MOVED and g < E.HUD_HAND_MARGIN}
        report(f'item 14 shots ({", ".join(HUD_MOVED)}): every HUD element at least {E.HUD_HAND_MARGIN} px clear of every '
               'hand part on every frame', not short,
               '; '.join(f'{sid} {el} {g:.0f}' for (sid, el), g in sorted(per.items(), key=lambda kv: (self.ed.SEG[kv[0][0]]['f0'], kv[0][1]))
                         if sid in HUD_MOVED) + ' px')
        # the moved HUD's other rules: ink bottom at or above edit.HUD_BAND_BOTTOM (30 px over the caption band), clear
        # of the boys' head boxes (tracks.json brodyHeadBox / miloHeadBox) and its peephole (its face); its head box
        # (its dark gray cylinder) listed
        low, heads, ghead = {}, {}, {}
        for sid in HUD_MOVED:
            seg = ed.SEG[sid]
            T = self.tracks['segments'][sid]
            for f in range(seg['f0'], seg['f1']):
                lf, win = f - seg['f0'], ed.view(f, seg)
                hb = {k: ed.map_box(win, T[k][lf]) for k in ('brodyHeadBox', 'miloHeadBox', 'guestPeepBox', 'guestHeadBox')
                      if T.get(k) and T[k][lf]}
                for name, el, kind, grp, b, chk in self.boxes.get(f, []):
                    if el not in CHROME:
                        continue
                    low[(sid, el)] = max(low.get((sid, el), 0), b[3])
                    for k, v in hb.items():
                        d = ghead if k == 'guestHeadBox' else heads
                        d[(sid, el)] = min(d.get((sid, el), 1e9), gap(b, v))
        bad_low = {k: v for k, v in low.items() if v > E.HUD_BAND_BOTTOM}
        bad_head = {k: v for k, v in heads.items() if v <= 0}
        report(f'item 14 shots: every HUD box above the caption band (ink bottom <= {E.HUD_BAND_BOTTOM}) and clear of '
               "the boys' head boxes and its peephole (its face) on every frame", not bad_low and not bad_head,
               'lowest ink bottom ' + ', '.join(f'{sid} {el} {v:.0f}' for (sid, el), v in sorted(low.items(), key=lambda kv: ed.SEG[kv[0][0]]['f0']))
               + '; smallest gap to a boy\'s head box / its peephole ' + ', '.join(
                   f'{sid} {el} {v:.0f}' for (sid, el), v in sorted(heads.items(), key=lambda kv: ed.SEG[kv[0][0]]['f0'])) + ' px')
        report("item 14 shots: the HUD's smallest gap to its head box (its gray head; < 0 = over it)", None,
               ', '.join(f'{sid} {el} {v:.0f}' for (sid, el), v in sorted(ghead.items(), key=lambda kv: ed.SEG[kv[0][0]]['f0'])) or 'none')
        report('the smallest HUD-to-hand-part gap in the other shots with its hands on screen (px)', None,
               '; '.join(f'{sid} {el} {g:.0f}' for (sid, el), g in sorted(per.items(), key=lambda kv: (self.ed.SEG[kv[0][0]]['f0'], kv[0][1]))
                         if sid not in HUD_MOVED) or 'none')
        report('captions over a tracked hand part (any part, incl. the forearm; reported, not moved)', None,
               '; '.join(f'{el} in {sid} {fmt_runs(v)} ({len(v)} fr)' for (sid, el), v in
                         sorted(cap_on.items(), key=lambda kv: min(kv[1]))) or 'none')

    # ------------------------------------------------------------------ 2c. the freeze (C5)
    def check_freeze(self):
        """C5 on every freeze frame: captions, top label and tally off; the only captions are the CTA's (B19), under the
        end card; the corner clock stays ('5:59 PM'); nothing else but the freeze circle and the end card's parts."""
        ed = self.ed
        f0 = ed.f_freeze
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
        report(f"C5 freeze f{f0}-{self.N - 1}: top label and tally off, captions off but the CTA's (under the end card), "
               f'the clock on (5:59 PM)', ok,
               '; '.join([f'{k} on {fmt_runs(v)}' for k, v in off.items()] + [f'{k} on {fmt_runs(v)}' for k, v in other.items()]
                         + [f'caption {k} {fmt_runs(v)}' for k, v in not_cta.items()]
                         + ([f'CTA caption over the card {fmt_runs(over_card)}'] if over_card else [])
                         + ([f'no clock {fmt_runs(no_clock)}'] if no_clock else []))
               or f"{self.N - f0} frames: clock, freeze circle, end card, B19's CTA captions only (each below the card)")
        lab = sorted(f for f, bs in self.boxes.items() if any(el == 'label' for _, el, *_ in bs))
        tal = sorted(f for f, bs in self.boxes.items() if any(el == 'tally' for _, el, *_ in bs))
        clk = sorted(f for f, bs in self.boxes.items() if any(el == 'clock' for _, el, *_ in bs))
        peak = self.FE['scare-peak']  # APPROVED ROUGH-CUT CHANGE 1: off on the scare-peak cut (S19a's first frame)
        # STEP 6, ITEM 14: off for the shot alone where it has no clear spot (edit.py LABEL_OFF_SEG, TALLY_OFF_SEG,
        # CLOCK_OFF_SEG): the frames each must be on = the span less those shots' frames, exactly
        span = range(ed.SEG['S03a']['f0'], peak)
        off_f = lambda segs: {f for sid in segs for f in range(ed.SEG[sid]['f0'], ed.SEG[sid]['f1'])}
        want_lab = sorted(set(span) - off_f(E.LABEL_OFF_SEG))
        want_tal = sorted(set(span) - off_f(E.TALLY_OFF_SEG))
        want_clk = sorted(set(range(self.N)) - off_f(E.CLOCK_OFF_SEG))
        on_ok = (lab == want_lab and tal == want_tal and peak == ed.SEG['S19a']['f0'] and peak == ed.f_label1)
        report("top label + tally on screen from the cut to S03 to the scare-peak cut (data.OVERLAYS; the creator approved "
               "them off from the scare peak), off only in the item 14 shots with no clear spot for them (label: "
               f"{', '.join(sorted(E.LABEL_OFF_SEG, key=lambda k: ed.SEG[k]['f0']))}; tally: "
               f"{', '.join(sorted(E.TALLY_OFF_SEG, key=lambda k: ed.SEG[k]['f0']))})", on_ok,
               f'label {fmt_runs(lab)} ({len(lab)} frames); tally {fmt_runs(tal)} ({len(tal)} frames); cut to S03 '
               f'f{ed.SEG["S03a"]["f0"]}, scare-peak cut f{peak} (S19a f{ed.SEG["S19a"]["f0"]}), freeze f{f0}')
        report('the corner clock on every frame but the item 14 shot(s) with no clear spot for it (clock: '
               f"{', '.join(sorted(E.CLOCK_OFF_SEG))})", clk == want_clk,
               f'clock {fmt_runs(clk)} ({len(clk)} of {self.N} frames)')
        # the end card's zone (y 715-1275) keeps clear of Brody's face and the circled fingers/shadow (after the punch)
        fz = self.tracks['freeze']['after_punch']
        card_top = E.CTA_XY[1] - E.CTA_CARD[1] / 2
        rows = {'Brody face box bottom': fz['brodyFaceBox'][3], 'Brody head box bottom': fz['brodyHeadBox'][3],
                'circle bottom': fz['circle_centre'][1] + E.FREEZE_CIRCLE_R + 6,
                'lowest fingertip': max(p[1] for p in fz['tipsL']), 'shadow edge': fz['shadowEdge'][1]}
        report("freeze: Brody's face and head, the fingertips, the shadow edge and the circle above the end card "
               f'(y {card_top:.0f})', all(v < card_top for v in rows.values()),
               ', '.join(f'{k} y {v:.0f}' for k, v in rows.items())
               + f"; punch {ed.freeze_punch['zoom']}x about {ed.freeze_punch['fix']} over {ed.freeze_punch['frames']} frames")

    # ------------------------------------------------------------------ 3. captions
    def plan_chunks(self, bid):
        """The chunks the plan asks for (beats.json, groups in order, F3 splits), each with its words, speaker (the
        line its first word is in), colours per word and quote/tag."""
        b = self.beats[bid]
        lines = sorted(self.WT[bid], key=lambda l: l['t0'])
        words = [w for l in lines for w in l['words']]
        line_of = [li for li, l in enumerate(lines) for _ in l['words']]
        groups, extras = parse_plan(b)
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
            ws = txt.split()
            cols = [E.SPEAKER_COLOUR[spk]] * len(ws)
            for kw, col in g['words'].items():
                kk = kw.split()
                for j in range(len(ws) - len(kk) + 1):
                    if [key(w) for w in ws[j:j + len(kk)]] == kk:
                        for q in range(len(kk)):
                            cols[j + q] = col
            if g['quotes']:
                txt = E.QUOTE_OPEN + txt + E.QUOTE_CLOSE
            out.append({'text': txt, 'words': [w['w'] for w in words[i0:i1]], 'speaker': spk, 'one_line': line_of[i1 - 1] == li,
                        'onset': words[i0]['start'], 'end': words[i1 - 1]['end'], 'colours': [E.HEX(x) for x in cols],
                        'group_base': g['base'], 'tag': g['tag'], 'quotes': g['quotes'],
                        'line_end': max(w['end'] for w in lines[li]['words'])})
        return out, groups, extras

    def check_captions(self):
        ed = self.ed
        bad_text, bad_time, bad_style, late, bad_hold, bad_cut = [], [], [], [], [], []
        n, mixed = 0, []
        by_beat = defaultdict(list)
        for c in self.spoken:
            by_beat[c['beat']].append(c)
        for bid in sorted(self.WT):
            want, groups, extras = self.plan_chunks(bid)
            got = sorted(by_beat.get(bid, []), key=lambda c: c['first_frame'])
            if len({w['speaker'] for w in want}) > 1:
                mixed.append(bid)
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
                # F4 hold: never past its line's end + 0.15 s (unless held to its 8 frames); never into the next shot
                # (or S18's pop-up) after its own words have ended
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
                if c['style']['italic'] or c['style']['jitter']:
                    bad_style.append(f"{bid} {c['text']!r}: italic/jittered caption")
                if w['quotes'] and not (c['text'].startswith(E.QUOTE_OPEN) and c['text'].endswith(E.QUOTE_CLOSE)):
                    bad_style.append(f"{bid} {c['text']!r}: Milo out loud without quote marks")
                if (c.get('tag') or None) != w['tag']:
                    bad_style.append(f"{bid} {c['text']!r}: tag {c.get('tag')!r} vs plan {w['tag']!r}")
            # one key word per beat (data.OVERLAYS: 'one yellow or red key word', B12's plan names two: 'back' and 'face')
            keys = [(c['text'], x) for c in got for x in c['colours'] if x not in (E.HEX(E.WHITE), E.HEX(E.GREEN))]
            nk = sum(len(g['words']) for g in groups)
            if len(keys) != nk:
                bad_style.append(f'{bid}: {len(keys)} key-word colours drawn, plan has {nk}')
        report('caption text = its words (beats.json chunks over audio/word_times.json, F3 splits, digits per F3)', not bad_text,
               f'{n} spoken chunks in {len(self.WT)} beats, {len(self.ed.f3_splits)} plan chunks split for F3'
               + (f'; MISMATCH {bad_text}' if bad_text else ''))
        report("each chunk pops on its first word's onset frame (floor(onset*30)), never before it", not bad_time,
               f"{n - len(late)} on the frame, {len(late)} pushed later by F4 step 3 ({', '.join(late) or 'none'})"
               + (f'; BAD {bad_time}' if bad_time else ''))
        report('F4 holds: each chunk to the next, a line\'s last to its end + 0.15 s at most, never into the next shot',
               not (bad_hold or bad_cut), 'all' if not (bad_hold or bad_cut) else '; '.join(bad_hold + bad_cut))
        report('caption colours and styles per sentence (F3, data.OVERLAYS)', not bad_style,
               "narrator white + the plan's yellow/red key words, Brody green, Milo out loud white in quote marks under "
               f"'(OUT LOUD)'; mixed-speaker beats {', '.join(mixed)}: each sentence in its speaker's colour"
               + (f'; BAD {bad_style}' if bad_style else ''))
        # the (OUT LOUD) tag over every one of Milo's B18 caption frames, above it; off for Brody's
        tag_bad, tag_off_bad = [], []
        for c in self.spoken:
            if c['beat'] != 'B18':
                continue
            for f in range(c['first_frame'], c['last_frame'] + 1):
                bs = self.boxes.get(f, [])
                tg = [b for _, el, _, _, b, _ in bs if el == 'out-loud tag']
                cp = [b for nm, _, _, _, b, _ in bs if nm == f"B18 {c['text']}"]
                if c['speaker'] == 'MILO' and (not tg or not cp or tg[0][3] > cp[0][1]):
                    tag_bad.append(f)
                if c['speaker'] == 'BRODY' and tg:
                    tag_off_bad.append(f)
        report("'(OUT LOUD)' tag above Milo's B18 captions on every one of their frames, off for Brody's", not (tag_bad or tag_off_bad),
               'all' if not (tag_bad or tag_off_bad) else f'missing {fmt_runs(tag_bad)}; on Brody {fmt_runs(tag_off_bad)}')
        # ...and it holds still across one line's chunks in one shot: one pop, then one box (no re-pop, no jump between words)
        groups = defaultdict(list)
        for c in self.spoken:
            if c['beat'] == 'B18' and c['speaker'] == 'MILO':
                groups[(c['line'], c['segment'])].append(c)
        steady, msgs = True, []
        for (ln, sg), cs in sorted(groups.items()):
            fa, fb = min(c['first_frame'] for c in cs), max(c['last_frame'] for c in cs)
            tb = {tuple(b) for f in range(fa + 3, fb + 1) for _, el, _, _, b, _ in self.boxes.get(f, []) if el == 'out-loud tag'}
            steady &= len(tb) == 1
            msgs.append(f"line {ln} in {sg} (f{fa}-f{fb}, {len(cs)} chunk{'s' if len(cs) > 1 else ''}): "
                        + (f'one box {[round(v) for v in next(iter(tb))]}' if len(tb) == 1 else f'{len(tb)} boxes'))
        report("'(OUT LOUD)' tag holds still across a line's chunks in one shot (one pop, one box from its 4th frame)", steady,
               '; '.join(msgs))
        # sound captions (F5): B06's plan ('Sound caption RRRIP.') and B15's tail ('sound caption CREEEAK. ... on the black')
        want = []
        for bid in ('B06', 'B15'):
            m = re.search(r'[Ss]ound caption ([A-Z]+\.)', self.beats[bid].get('captions') or '')
            want.append(m.group(1) if m else None)
        got = [c['text'] for c in sorted(self.sound, key=lambda c: c['first_frame'])]
        ok = got == want and all(c['colours'] == [E.HEX(E.RED)] and c['first_frame'] == self.FE[c['event']]
                                 and E.MIN_CAP <= c['last_frame'] - c['first_frame'] + 1 <= E.fr(E.SOUND_HOLD) for c in self.sound)
        crk = next((c for c in self.sound if c['text'] == 'CREEEAK.'), None)
        blk = ed.SEG['BLACK']
        ok &= (bool(crk) and (crk['box'][0] + crk['box'][2]) / 2 > W / 2 + 30 and crk['box'][2] <= SAFE[2] + 1
               and blk['f0'] <= crk['first_frame'] < blk['f1'])
        report("sound captions (F5): the plans' words (B06 rip, B15 black: right side), red, on their events, 8-15 frames",
               ok, '; '.join(f"{c['event']} {c['text']} f{c['first_frame']}-{c['last_frame']} ({c['last_frame'] - c['first_frame'] + 1} fr, "
                             f"{c['style']['size_px']} px, box {c['box']})" for c in self.sound) + f'; plan {want}')
        # B06 and the black show only their sound caption; nothing else is captioned as a sound
        wl = []
        fa, fb = E.fr(self.beats['B06']['start']), E.fr(self.beats['B06']['end'])
        wl += [f"{c['beat']} {c['text']}" for c in self.spoken if c['first_frame'] < fb and c['last_frame'] >= fa]
        wl += [f"{c['beat']} {c['text']} (black)" for c in self.spoken if c['first_frame'] < blk['f1'] and c['last_frame'] >= blk['f0']]
        report("B06 shows only 'RRRIP.' and the black only 'CREEEAK.'", not wl, 'no spoken caption in them' if not wl else wl)
        lens = [(c['last_frame'] - c['first_frame'] + 1, c['beat'] or c['event'], c['text']) for c in self.caps]
        short = [x for x in lens if x[0] < E.MIN_CAP]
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
        pos = self.ov['layout']['caption_positions']
        report('caption positions per shot (first clear candidate unless forced; judgement where forced)', None,
               '; '.join(f"{k} {tuple(v['centre'])} {v['why']}" for k, v in pos.items()
                         if v['why'] != 'first clear candidate' or tuple(v['centre']) != (540, E.CAP_Y)))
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
                        gen.add(t)
                        continue
            bad.append(f'{el} {t!r} f{a}-{b}')
        exact = {'rule strip 3': D.RULES_OVERLAY[0], 'label': E.LABEL_TEXT, 'name tag': 'BRODY - SURVIVAL SKILLS: STILL 0',
                 'end card': '1K LIKES = PART 4', 'out-loud tag': '(OUT LOUD)', 'stamp': 'RULE 3: BROKEN'}
        for el, t in exact.items():
            seen = {r['text'] for r in self.ov['texts'] if r['element'] == el}
            if seen != {t}:
                bad.append(f'{el}: {sorted(seen)} (want {t!r})')
        tally = {r['text'] for r in self.ov['texts'] if r['element'] == 'tally'}
        if tally != {'RULES BROKEN: 2', 'RULES BROKEN: 3'}:
            bad.append(f'tally: {sorted(tally)}')
        els = sorted({r['element'] for r in self.ov['texts'] if r['element'] != 'caption'})
        report('overlay text spelled exactly as in data.py (OVERLAYS, RULES_OVERLAY, CTA)', not bad,
               f"{len(els)} elements ({', '.join(els)}); strip {D.RULES_OVERLAY[0]!r}; {len(gen)} generated spin values "
               f"(clock 6:02 AM -> 5:57 PM)" + (f'; NOT AS IN data.py: {bad}' if bad else ''))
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
        ok_ev = (FE['clock-600'] == FE['dawn'] == 601 and FE['clock-spin'] == self.ed.SEG['S14']['f0'] == 1375
                 and FE['jolt'] == 1438 and FE['clock-558'] == self.ed.SEG['S15']['f0'] == 1602 and FE['clock-559'] == 1934)
        sizes = {f: [b for _, el, _, _, b, _ in self.boxes[f] if el == 'clock'][0] for f in (FE['six-pulse'] - 1, FE['six-pulse'] + 3)}
        pulse = (sizes[FE['six-pulse'] + 3][2] - sizes[FE['six-pulse'] + 3][0]) / (sizes[FE['six-pulse'] - 1][2] - sizes[FE['six-pulse'] - 1][0])
        report("clock states on their frames ('5:59 AM' B01-B06, '6:00 AM' on the dawn f601, spin from '6:02 AM' on the cut "
               "on 'Up' f1375 landing '5:57 PM' on 'sunset' f1438, '5:58 PM' from B15's first frame f1602, '5:59 PM' on the "
               "click f1934 to the end) and the pulse on 'six'", not bad and ok_ev and pulse > 1.1,
               ', '.join(f'f{f} {t}' for f, t in want.items()) + f'; pulse x{pulse:.2f} at f{FE["six-pulse"] + 3}'
               + (f'; BAD {bad}' if bad else '') + ('' if ok_ev else '; event frames moved'))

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
                elif v.startswith('absent:'):
                    (got if v[7:] not in have else nope).append(v)
                elif v.startswith('caption:'):
                    spk = v[8:]
                    (got if any(c['speaker'] == spk and c['first_frame'] <= f <= c['last_frame'] for c in self.spoken)
                     else nope).append(v)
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
        # the name tag: its arrow tip NAME_TAG_GAP px off Brody's tracked head box, every settled frame it is on
        s11 = ed.SEG['S11']
        nt = tr['name_tag']
        errs = []
        for lf in range(nt['lf'][0], nt['lf'][1]):
            f = s11['f0'] + lf
            tag = [b for _, el, _, _, b, chk in self.boxes.get(f, []) if el == 'name tag' and chk]
            if tag:
                (tx, ty), side = ed.name_tag_anchor(lf, ed.view(f, s11))
                tip = (tag[0][0], (tag[0][1] + tag[0][3]) / 2) if side == 'right' else (tag[0][2], (tag[0][1] + tag[0][3]) / 2)
                hb = tr['segments']['S11']['brodyHeadBox'][lf]
                want = (hb[0] - nt['gap'], hb[1] + nt['tip_frac'] * (hb[3] - hb[1]))
                errs.append(math.dist(tip, want))
        ok &= bool(errs) and max(errs) <= 3
        msgs.append(f"name tag arrow tip on Brody's tracked head ({nt['gap']} px off its {('left' if nt['side'] == 'left' else 'right')} "
                    f"edge, {nt['tip_frac']:.0%} down): max {max(errs):.1f} px over {len(errs)} settled frames "
                    f"(S11 lf {nt['lf'][0]}-{nt['lf'][1] - 1}, f{s11['f0'] + nt['lf'][0]}-f{s11['f0'] + nt['lf'][1] - 1})")
        # the freeze circle: round the lowest fingertip, its lit last segment (approved rough-cut change 3: the beam's
        # touch) and the shadow edge (after the punch), r 46: each at least 8 px inside the circle
        fz = tr['freeze']['after_punch']
        circ = [b for _, el, _, _, b, _ in self.boxes.get(self.N - 1, []) if el == 'freeze circle'][0]
        cc = ((circ[0] + circ[2]) / 2, (circ[1] + circ[3]) / 2)
        low = max(fz['tipsL'], key=lambda p: p[1])
        d_tip, d_lit, d_edge = math.dist(cc, low), math.dist(cc, fz['litTip']['centre']), math.dist(cc, fz['shadowEdge'])
        ok &= (max(d_tip, d_lit, d_edge) <= E.FREEZE_CIRCLE_R - 8 and circ[2] <= SAFE[2] + 1 and circ[1] >= SAFE[1] - 1
               and tr['freeze']['litTip']['finger'] == 2)
        msgs.append(f'freeze circle centre ({cc[0]:.1f}, {cc[1]:.1f}) r {E.FREEZE_CIRCLE_R}: lowest fingertip {d_tip:.1f} px from it, '
                    f"its lit last segment's centre {d_lit:.1f} px (finger {tr['freeze']['litTip']['finger']}, S19.js TIP_TOUCH), "
                    f'shadow edge {d_edge:.1f} px (gap {tr["freeze"]["shadowGapPx"]} px in the source frame), box '
                    f'{[round(v) for v in circ]}')
        # the strip above its head in S10a (clear of the peephole), under Brody's chin in S11, captions below it
        s10 = ed.SEG['S10a']
        st = [b for _, el, _, _, b, chk in self.boxes.get(s10['f0'] + 20, []) if el == 'rule strip 3']
        pp = [p for p in tr['segments']['S10a']['guestPeepBox'] if p]
        gap = min(p[1] for p in pp) - st[0][3] if st else -1
        ok &= gap >= 40
        msgs.append(f'rule strip in S10a: ink y {st[0][1]:.0f}-{st[0][3]:.0f}, {gap:.0f} px above its peephole (min top {min(p[1] for p in pp):.0f})')
        st11 = [b for _, el, _, _, b, chk in self.boxes.get(s11['f0'] + 30, []) if el == 'rule strip 3']
        msgs.append(f"rule strip in S11: ink {[round(v) for v in st11[0]]} at {tr['strip']['S11']['scale']}x (under Brody's chin)"
                    if st11 else 'rule strip in S11: missing')
        ok &= bool(st11)
        # the stamp at rest
        f_rest = self.FE['stamp'] + 6
        sb = [b for _, el, _, _, b, chk in self.boxes.get(f_rest, []) if el == 'stamp'][0]
        msgs.append(f'stamp at rest f{f_rest}: box {[round(v) for v in sb]}, centre ({(sb[0] + sb[2]) / 2:.0f}, {(sb[1] + sb[3]) / 2:.0f})')
        report('tracked overlays sit on their objects (within a few px)', ok, '; '.join(msgs))
        self.check_stamp_clear(tr)

    def check_stamp_clear(self, tr, margin=STAMP_MARGIN):
        """F6: a stamp is never over a head or a face. EVERY stamp frame (the 170% slam, the rest and the flight into the
        tally; the keep-clear test above only sees it at rest) against S13's tracked boxes, mapped through the frame's
        view (the stamp shake): Brody's head and face boxes >= `margin` px clear; its peephole (its face) and its head
        block reported too (and the peephole held to the same margin)."""
        ed = self.ed
        s13 = ed.SEG['S13']
        T = tr['segments']['S13']

        def gap(a, b):  # > 0: clear by that many px (the larger axis gap); < 0: overlapping
            return max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3])

        rows, worst = [], {}
        for f in range(ed.f_stamp, ed.f_land):
            st = [b for _, el, _, _, b, _ in self.boxes.get(f, []) if el == 'stamp']
            if not st:
                rows.append((f, None))
                continue
            win = ed.view(f, ed.seg_of(f))
            lf = f - s13['f0']
            g = {}
            for k in ('brodyHeadBox', 'brodyFaceBox', 'guestPeepBox', 'guestHeadBox'):
                b = T[k][lf] if 0 <= lf < len(T[k]) else None
                if b:
                    g[k] = gap(st[0], ed.map_box(win, b))
                    worst[k] = min(worst.get(k, (1e9, f)), (g[k], f))
            rows.append((f, g))
        missing = [f for f, g in rows if g is None]
        need = ('brodyHeadBox', 'brodyFaceBox', 'guestPeepBox')
        ok = (not missing and len(rows) == ed.f_land - ed.f_stamp
              and all(worst.get(k, (-1, 0))[0] >= margin for k in need))
        report(f"F6 stamp never over a head or a face: every stamp frame f{ed.f_stamp}-f{ed.f_land - 1} (slam, rest, flight) "
               f">= {margin} px clear of Brody's head and face (S13 tracks, through the shake) and of its peephole", ok,
               f"{len(rows) - len(missing)} frames; closest: " + ', '.join(f'{k} {v:.1f} px (f{f})' for k, (v, f) in worst.items())
               + (f'; frames without a stamp box: {missing}' if missing else '')
               + f"; its head block is listed for the record; the flight ends in the tally at {E.TALLY_XY_SEG.get('S13', E.TALLY_XY)} "
                 f"(right edge, centre y; item 14 moved it off its fingers); rest centre {E.STAMP_REST}")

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
        self.crush_sample = (ed.crush[0] + ed.crush[1]) // 2
        need.setdefault(self.crush_sample, set()).add('crush')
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
                        rec['graded_plain'] = half(graded)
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
        black_max, black_n, black_px, black_raw_max = 0, 0, 0, 0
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
                if not bxs:
                    black_raw_max = max(black_raw_max, int(arr.max()))
            im = Image.fromarray(arr)
            if fi in cap_frames:
                thumbs[fi] = im.resize((TW, TH), Image.LANCZOS)
                for c in cap_frames[fi]:
                    bb = c['box'] or next((b[4] for b in bxs if b[0].endswith(c['text'])), None)
                    if not bb:
                        cap_bad.append(f"{c['beat']} {c['text']} no box")
                        continue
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
                        u['crush'] = (float(luma(u['graded_plain'])[m].mean()), float(yg.mean()))
                if u['seg'] == 'FREEZE':
                    frz[fi] = (h, inside)
        p.stdout.close()
        p.wait()
        bad = [(f, s, m) for f, s, m in match if m > 3.0]
        report("picture.mp4 = the edit's frame outside every box (cuts, events, samples; half size, max-channel MAD)", not bad,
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
               f'{black_n} frames x {W * H} px: {black_px} px not 0 (max {black_max}/255: x264 residue next to the overlay); '
               f"the edit writes (0, 0, 0); frames with no overlay at all: max {black_raw_max}")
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
                                                  f"punch {ed.freeze_punch['zoom']}x"))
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
        cr = U.get(self.crush_sample, {}).get('crush')
        if cr:
            pe.append(('crush', 'picture:C4 crush', abs(cr[1] / max(cr[0], 1e-6) - (1 - E.CRUSH)) < 0.05,
                       f"f{self.crush_sample} luma {cr[0]:.2f} (graded clip) -> {cr[1]:.2f} (x{cr[1] / max(cr[0], 1e-6):.2f}); frames "
                       f"f{ed.crush[0]}-{ed.crush[1] - 1} (from the end of 'doors' to the scare peak) from {ed.crush_source}"))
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
        report("grade: faces untouched by the cold tint (inner 60% of each visible face's head box, graded vs clip, "
               'outside the B01-B06 lift)', not fr_bad,
               f"{len(face_res)} faces, max MAD {max((x[2] for x in face_res), default=0):.2f}" + (f'; BAD {fr_bad}' if fr_bad else '')
               + (f"; in the lift (by design): {', '.join(f'f{f} {w} {m:.1f}' for f, w, m in lift_faces)}" if lift_faces else ''))
        report('grade: the brass untouched (S12 ring: warm pixels graded vs clip)', brass_res is not None and brass_res < 1.0,
               f'MAD {brass_res:.2f}' if brass_res is not None else 'no brass pixels')
        # the B01-B06 lift: 10th percentile of the per-frame mean luma over f0-f600, before (step 4 preview) and after
        raw = self.raw_frame_means()
        if len(raw) == self.N and len(means) == self.N:
            pa, pb = float(np.percentile(raw[:lift_until], 10)), float(np.percentile(means[:lift_until], 10))
            report(f"B01-B06 shadow lift: 10th percentile of the frame mean luma over f0-f{lift_until - 1} near Part 2's "
                   f'({PART2_P10})', abs(pb - PART2_P10) <= 2.5,
                   f'{pa:.1f} -> {pb:.1f} (median {np.median(raw[:lift_until]):.1f} -> {np.median(means[:lift_until]):.1f}; '
                   f'LIFT {E.Grade.LIFT}, KNEE {E.Grade.KNEE})')
            states = defaultdict(list)
            for bid, b in self.beats.items():
                fa, fb = E.fr(b['start']), min(self.N, E.fr(b['end']))
                st = b.get('light') or ('time-lapse' if bid == 'B14' else 'none')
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
        else:
            report('B01-B06 shadow lift and light states', False, f'frame counts: preview {len(raw)}, picture {len(means)}')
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
        legend = ("Local three.js render + local edit (not AI). Boxes: green = caption / the event's element, yellow = other "
                  "overlays, cyan = safe zone, magenta = faces (boys' faces, its peephole, S12 ring), orange = its hands, "
                  'red = S16a slot / S18 dive.')
        tiles = []
        for fi in sorted(cap_frames):
            for c in cap_frames[fi]:
                n = c['last_frame'] - c['first_frame'] + 1
                who = (c['beat'] or '') + (' ' + c['speaker'][:5] if c['speaker'] else ' sound')
                tiles.append(self.draw_tile(thumbs[fi], fi, f"f{c['first_frame']}-{c['last_frame']} {who}", f"{c['text']} ({n} fr)"))
        self.sheet(tiles, f'Part 3: every caption chunk ({len(tiles)}), on its 4th frame', legend,
                   EP / 'final' / 'caption-check-sheet.jpg')
        tiles = []
        for eid, f, sid, got, nope in self.event_rows:
            vis = [v for v in got if not v.startswith(('picture:', 'absent:', 'caption:'))]
            pic = [v.split(':', 1)[1] for v in got if v.startswith(('picture:', 'absent:', 'caption:'))]
            tiles.append(self.draw_tile(ev_thumbs[f], f, f'f{f} {eid} ({sid})', ', '.join(vis + pic), hi=set(vis)))
        self.sheet(tiles, f'Part 3: every edit_only event and edit part ({len(tiles)}), on its own frame', legend,
                   EP / 'final' / 'overlay-check-sheet.jpg', cols=7)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--no-pixels', action='store_true', help='records only (no picture.mp4 decode, no sheets)')
    a = ap.parse_args()
    ck = Checker()
    have = ck.check_file() if not a.no_pixels else False
    ck.check_timeline()
    ck.check_layout()
    ck.check_hud_off_hands()
    ck.check_hud_clear_hand_parts()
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
