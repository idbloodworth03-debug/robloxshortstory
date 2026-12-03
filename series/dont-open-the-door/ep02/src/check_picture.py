#!/usr/bin/env python3
"""Part 2's caption and layout checks (VIDEO_RULES H1 'Captions' + 'Layout', F4, F5, F6), on what src/edit.py drew:
edit/captions.json (every chunk) and edit/overlays.json (every box, per run of frames). Prints PASS / FAIL with the
measured values and lists every exception; exit status 1 on a FAIL.

    .venv/bin/python series/dont-open-the-door/ep02/src/check_picture.py

Declared exceptions (approved or judged, see the edit's report):
  - B23 (SCRIPT.md 6, deviation 6): each Mom chunk shows with its red double beneath it; the two boxes must not touch.
  - Sound captions the story counts hold >= 10 frames (F5) unless the cut or the beat end comes first: knock-6 ends on
    the cut to the peephole close-up (its sound-caption zone is the peephole), knock-9 is held to the end of B25 (F5).
  - The end card's own elements (card, heart, both lines) overlap each other by design (F6).
  - The stamp is not checked while it flies into the tally (it merges into it), only while it rests.

Judgement calls (positions that depart from F2/F5/F6's defaults, listed with their measured reason):
  RING. at y 1150, B20's captions at y 1300, B07's NOPE. at y 1118, B20's clock at y 272, the label and tally off in
  S16a/S16b, and the S14 call screen showing its states by colour instead of text. Printed as JUDGEMENT lines and saved.

    .venv/bin/python series/dont-open-the-door/ep02/src/check_picture.py --faces
        also measures skin pixels (Milo/Mom's tan, Brody's pale) under the top label and tally on every frame they are
        drawn, in the clean clips (H2: faces against the top overlays). FAIL on a run of >= 4 frames over 150 pixels.
"""
import argparse
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

EP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(EP / 'src'))
import edit as E  # noqa: E402
from edit import SAFE, display_words, key, parse_plan  # noqa: E402

FPS = 30
results = []


def report(name, ok, measured):
    results.append((name, ok, measured))
    print(f"{'PASS' if ok else 'FAIL'}  {name}: {measured}")


def main():
    beats = {b['id']: b for b in json.loads((EP / 'beats.json').read_text())['beats']}
    man = [m for m in json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text()) if not m.get('sync_of')]
    caps = json.loads((EP / 'edit' / 'captions.json').read_text())['captions']
    ov = json.loads((EP / 'edit' / 'overlays.json').read_text())
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    spoken = [c for c in caps if c['kind'] == 'spoken']
    doubles = [c for c in caps if c['kind'] == 'double']
    sound = [c for c in caps if c['kind'] == 'sound']

    # 1. the chunks spell every spoken line exactly, in order (digits per the display substitutions)
    bad, f3 = [], []
    for m in man:
        ch = [c['text'] for c in spoken if c['beat'] == m['beat']]
        want = key(' '.join(w for w in display_words(m['text']) if w))
        got = key(' '.join(ch))
        if want != got:
            bad.append(f"{m['beat']}: {got!r} != {want!r}")
        for c in ch:
            nw = len(c.split())
            if not (1 <= nw <= 3) or len(c) > 14:
                f3.append(f"{m['beat']} {c!r} ({nw} words, {len(c)} chars)")
    report('captions spell the script (25 lines)', not bad, f"{len(man)} lines, {len(spoken)} spoken chunks" + (f'; MISMATCH {bad}' if bad else ''))
    plan_beats = {m['beat'] for m in man}
    report('every spoken beat has a caption plan in beats.json', all(parse_plan(beats[b])[0] == 'spoken' for b in plan_beats),
           f"{len(plan_beats)} beats (B04's plan: {beats['B04']['captions']!r})")
    print(f"INFO  F3 chunk size (1-3 words, <= 14 characters): {len(spoken) - len(f3)}/{len(spoken)} chunks inside"
          + (f"; over: {f3}" if f3 else ''))

    # 2. each spoken chunk up >= 8 frames
    lens = [(c['last_frame'] - c['first_frame'] + 1, c['beat'], c['text']) for c in spoken]
    short = [x for x in lens if x[0] < 8]
    hard = [x for x in short if x[0] < 7]
    report('each spoken chunk up >= 8 frames (F4 steps 1-3; step 4 leftovers listed)', not hard,
           f"min {min(lens)[0]} frames ({min(lens)[1]} {min(lens)[2]!r})" + (f'; under 8 (listed): {short}' if short else ''))
    for n, b, t in short:
        c = next(c for c in spoken if c['beat'] == b and c['text'] == t)
        nx = min((x for x in spoken if x['first_frame'] > c['first_frame']), key=lambda x: x['first_frame'])
        EXC.append(f"{b} {t!r} is up {n} frames: the word lasts {nx['word_t'] - c['word_t']:.2f} s before the next chunk's word, "
                   f"it pops {-c['pop_offset']} frame early and the next chunk ({nx['text']!r}) is already {nx['pop_offset']} frames late (F4 step 4)")

    # 3. pops from 1 frame early to on time (up to 3 late listed)
    offs = defaultdict(list)
    for c in spoken:
        offs[c['pop_offset']].append(f"{c['beat']} {c['text']!r}")
    late = {k: v for k, v in offs.items() if k > 0}
    wrong = {k: v for k, v in offs.items() if k < -1 or k > 3}
    report('captions pop 1 frame early to on time (F4 step-3 pushes of <= 3 frames listed)', not wrong,
           ', '.join(f"{k:+d} f: {len(v)}" for k, v in sorted(offs.items())) + (f'; OUTSIDE -1..+3 {wrong}' if wrong else ''))
    for k, v in sorted(late.items()):
        EXC.append(f"pops {k} frame(s) late (F4 step 3: pushed back so the chunk before it gets its frames): {', '.join(v)}")

    # 4. never two spoken captions at once (except B23's declared doubles), sound vs spoken only if declared
    on = defaultdict(list)
    for c in caps:
        for f in range(c['first_frame'], c['last_frame'] + 1):
            on[f].append(c)
    clash, sclash, colours = [], [], []
    for f, cs in sorted(on.items()):
        sp = [c for c in cs if c['kind'] == 'spoken']
        db = [c for c in cs if c['kind'] == 'double']
        sd = [c for c in cs if c['kind'] == 'sound']
        if len(sp) > 1:
            clash.append((f, [c['text'] for c in sp]))
        for d in db:
            if not any(s['text'] == d['double_of'] and s['first_frame'] == d['first_frame'] for s in sp):
                clash.append((f, f"double {d['text']!r} without its Mom chunk"))
        if sd and (sp or db):
            sclash.append((f, [c['text'] for c in sd + sp]))
        cols = {col for c in cs for col in c['colours']}
        if len(cols) > 2:
            colours.append((f, sorted(cols)))
    report('never two spoken captions at once (B23 doubles declared)', not clash,
           f"{len(on)} frames with captions; B23 doubled pairs: {len(doubles)}" + (f'; CLASH {clash[:5]}' if clash else ''))
    report('no sound caption shares the screen with a spoken caption', not sclash,
           'none' if not sclash else f'{len(sclash)} frames {sclash[:3]}')
    report('never more than 2 caption colours at once', not colours,
           f"max {max(len({col for c in cs for col in c['colours']}) for cs in on.values())} colours" + (f'; OVER {colours[:5]}' if colours else ''))

    # 5. sound captions: on the event frame; counted sounds >= 10 frames (exceptions declared)
    ev = {e['id']: e for e in tl['events']}
    sc = []
    exc = []
    for c in sound:
        n = c['last_frame'] - c['first_frame'] + 1
        on_hit = c['first_frame'] == round(c['event_t'] * FPS)
        sc.append(f"{c['event']} {n} f")
        if not on_hit:
            exc.append(f"{c['event']} pops at f{c['first_frame']}, the hit is f{round(c['event_t'] * FPS)}")
        if c['counted'] and n < 10:
            seg = next(s for s in tl['segments'] if s['id'] == ev[c['event']]['segment'])
            end = round(seg['end'] * FPS)
            why = ('held to the end of its beat, B25 (F5: the biggest scare), which is the cut to S14c' if c['event'] == 'knock-9'
                   else 'ends on the cut to the peephole close-up, where the sound-caption zone is the peephole (a clue)'
                   if c['last_frame'] + 1 == end else None)
            (exc if why is None else EXC).append(f"{c['event']} {n} frames ({why or 'NO REASON'})")
    report('sound captions pop on their hit; counted knocks hold >= 10 frames', not exc, '; '.join(sc) + (f'; FAIL {exc}' if exc else ''))
    for e in EXC:
        print(f"EXCEPTION  {e}")

    # 5b. sound captions of consecutive hits are separate pops: a visible blank between them (>= 3 frames)
    sgaps = []
    for a, b in zip(sound, sound[1:]):
        if a['beat'] == b['beat']:
            sgaps.append((b['first_frame'] - a['last_frame'] - 1, f"{a['event']}->{b['event']}"))
    report('back-to-back hit captions are separate pops (>= 3 blank frames between them)', all(g >= 3 for g, _ in sgaps),
           ', '.join(f'{n} {g} f' for g, n in sgaps))

    # 5c. B23 doubles: 90% of their own Mom chunk's size (deviation 6), and their own box in captions.json
    dsz, dbox = [], []
    for d in doubles:
        p = next(c for c in spoken if c['beat'] == d['beat'] and c['text'] == d['double_of'] and c['first_frame'] == d['first_frame'])
        dsz.append((d['text'], p['style']['size_px'], d['style']['size_px']))
        if d['box'] is None or d['box'] == p['box'] or d['box'][1] <= p['box'][3]:
            dbox.append(d['text'])
    report('B23 doubles at 90% of their Mom chunk, each with its own box (deviation 6)',
           all(ds <= round(0.9 * ps) + 1 for _, ps, ds in dsz) and not dbox,
           ', '.join(f'{t!r} {ps}->{ds} px ({ds / ps:.0%})' for t, ps, ds in dsz) + (f'; BOX WRONG {dbox}' if dbox else ''))

    # 6. layout: per frame, every settled box inside the safe zone (+-1 px); no overlaps but the declared ones
    per = defaultdict(list)
    for r in ov['boxes']:
        for f in range(r['frames'][0], r['frames'][1] + 1):
            per[f].append(r)
    out_safe, overlaps, touch, gaps, tag_r = [], [], [], [], []
    margin = {}
    for f, bs in sorted(per.items()):
        live = [b for b in bs if b['checked']]
        for b in live:
            x0, y0, x1, y1 = b['box']
            m = min(x0 - SAFE[0], y0 - SAFE[1], SAFE[2] - x1, SAFE[3] - y1)
            margin[b['name']] = min(margin.get(b['name'], 1e9), m)
            if m < -1:
                out_safe.append((f, b['name'], m))
        for i, a in enumerate(live):
            for b in live[i + 1:]:
                A, Bx = a['box'], b['box']
                if A[0] < Bx[2] and Bx[0] < A[2] and A[1] < Bx[3] and Bx[1] < A[3]:
                    if a['group'] == 'endcard' and b['group'] == 'endcard':
                        continue
                    if {a['kind'], b['kind']} == {'caption', 'double'}:
                        continue  # measured below (must not touch at all)
                    overlaps.append((f, a['name'], b['name']))
        sp = [b for b in bs if b['kind'] == 'caption']
        for d in [b for b in bs if b['kind'] == 'double']:
            for s in sp:
                g = d['box'][1] - s['box'][3]
                gaps.append(g)
                if g < 1:
                    touch.append((f, s['name'], d['name'], g))
        for b in bs:
            if b['name'] == 'name tag':
                tag_r.append(b['box'][2])
    report('layout: every settled box inside x 80-920, y 160-1420 (+-1 px)', not out_safe,
           'min margin per element: ' + ', '.join(f"{k.split(' ')[0] if k[0] == 'B' else k} {v:+d}" for k, v in sorted(margin.items(), key=lambda kv: kv[1])[:8])
           + (f'; OUT {sorted(set((n, m) for _, n, m in out_safe))[:8]} on {len(out_safe)} box-frames' if out_safe else ''))
    report('layout: no two boxes overlap (end-card internals allowed)', not overlaps,
           f"{len(per)} frames checked" + (f'; OVERLAP {sorted(set((a, b) for _, a, b in overlaps))[:8]} on {len(overlaps)} frames' if overlaps else ''))
    report('B23 doubled caption boxes never touch (deviation 6)', not touch and bool(gaps),
           f"min vertical gap {min(gaps) if gaps else None} px over {len(gaps)} pair-frames" + (f'; TOUCH {touch[:4]}' if touch else ''))
    report('name tag right edge <= 920 on every frame (incl. its bounce)', bool(tag_r) and max(tag_r) <= 920,
           f"max right edge x {max(tag_r) if tag_r else None}")
    note = next(t for t in ov['tracked'] if t['name'].startswith('rules note'))
    y0, y1 = note['text_box_at_rest'][1], note['text_box_at_rest'][3]
    report('rules note text inside y 260-1250 (at rest, B04)', 260 <= y0 and y1 <= 1250, f"text y {y0}-{y1}, font {note['font_px']} px")
    if FACES:
        faces_check(ov, tl)
    for j in judgement(caps, ov):
        JUDGEMENT.append(j)
        print(f"JUDGEMENT  {j}")
    n_fail = sum(1 for _, ok, _ in results if not ok)
    print(f"\n{len(results) - n_fail}/{len(results)} checks pass" + (f', {n_fail} FAIL' if n_fail else ''))
    (EP / 'render' / 'check').mkdir(parents=True, exist_ok=True)
    (EP / 'render' / 'check' / 'picture_check.json').write_text(json.dumps(
        {'checks': [{'name': n, 'pass': ok, 'measured': m} for n, ok, m in results], 'exceptions': EXC,
         'judgement_calls': JUDGEMENT, 'faces_under_top_overlays': FACE_TABLE}, indent=1))
    return 1 if n_fail else 0


def judgement(caps, ov):
    """The layout choices that depart from F2/F5/F6's default positions, with the measured reason (from edit.py)."""
    out = []
    ring = [c for c in caps if c['kind'] == 'sound' and c['event'].startswith('ring')]
    if ring:
        out.append(f"B21 RING. sound captions centred at y {E.RING_Y} (F5: y 760-940): in S14a the phone sits at y 810-880 "
                   f"between the boys (F5: never on hardware); boxes y {min(c['box'][1] for c in ring)}-{max(c['box'][3] for c in ring)}")
    for beat, (x, y) in sorted(E.CAP_POS.items()):
        if beat == 'B20':
            out.append(f"B20 captions centred at y {y} (F2: 1210): in S13 the phone screen and Milo's hand reach y ~1200")
    for beat, (x, y) in sorted(E.POP_XY_BEAT.items()):
        out.append(f"{beat} corner pop NOPE. capitals at y {y} (F6: 1040): at y 1040 it sat on Brody's cupped hand in S06a "
                   f"(3389-3920 ink pixels on the hand); at y {y} 84-209")
    for beat, (x, y) in sorted(E.CLOCK_XY_BEAT.items()):
        out.append(f"{beat} clock capitals at y {y} (F6: 300): at y 300 its 'M' sat on the S13 phone's top-left corner "
                   f"(312, 314); now its box ends at y {y + 28}")
    out.append(f"top label and tally off in {', '.join(E.LABEL_OFF_SEGS)} (F6 hides them where content sits in y 160-240): "
               "Milo's hairline, forehead and right eye sit under them in these close-ups")
    out.append("S14a/S14b/S14c call screen (about 70 x 170 px on screen): no readable text, so the call states read by colour: "
               "calling = white bar and a white ring pulsing on each ring; from the pickup = green bar, green ring round "
               "the photo, the speaker key lit (stands in for 'MOM 0:01' and the running timer, unreadable at that size)")
    return out


def faces_check(ov, tl):
    """H2: faces (and hands) against the top overlays, measured in the clean clips under the label and tally boxes."""
    import subprocess
    import numpy as np
    W, Y0, Y1 = 1080, 160, 320
    on = defaultdict(dict)
    for r in ov['boxes']:
        if r['name'] in ('label', 'tally'):
            for f in range(r['frames'][0], r['frames'][1] + 1):
                on[f][r['name']] = r['box']
    worst, runs, cur = {}, [], {}
    for s in tl['segments']:
        if s.get('frozen'):
            continue
        f0 = round(s['start'] * FPS)
        p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-threads', '1', '-i', str(EP / s['clip']), '-vf', f'crop={W}:{Y1 - Y0}:0:{Y0}',
                              '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
        lf = 0
        while True:
            b = p.stdout.read(W * (Y1 - Y0) * 3)
            if len(b) < W * (Y1 - Y0) * 3:
                break
            fi = f0 + lf
            lf += 1
            if fi not in on:
                for k in list(cur):
                    runs.append(cur.pop(k))
                continue
            a = np.frombuffer(b, np.uint8).reshape(Y1 - Y0, W, 3).astype(np.int16)
            R, G, B = a[..., 0], a[..., 1], a[..., 2]
            tan = (R > G) & (G > B) & (R - G >= 11) & (R - G <= 24) & (G - B >= 5) & (B > 0.42 * R) & (R > 45)  # not paper (R-G 6-8) or beanie (25+)
            pale = (R >= G - 2) & (G >= B - 2) & (R - B >= 4) & (R - B <= 30) & (R > 150)
            skin = tan | pale
            for nm in ('label', 'tally'):
                bx = on[fi].get(nm)
                n = int(skin[max(0, bx[1] - Y0):bx[3] - Y0, bx[0]:bx[2]].sum()) if bx else 0
                k = (s['id'], nm)
                worst[k] = max(worst.get(k, 0), n)
                if n > 150:
                    if k in cur and cur[k]['frames'][1] == fi - 1:
                        cur[k]['frames'][1] = fi
                        cur[k]['max'] = max(cur[k]['max'], n)
                    else:
                        if k in cur:
                            runs.append(cur.pop(k))
                        cur[k] = {'seg': s['id'], 'box': nm, 'frames': [fi, fi], 'max': n}
                elif k in cur:
                    runs.append(cur.pop(k))
        p.wait()
        for k in list(cur):
            runs.append(cur.pop(k))
    long_ = [r for r in runs if r['frames'][1] - r['frames'][0] + 1 >= 4]
    short = [r for r in runs if r['frames'][1] - r['frames'][0] + 1 < 4]
    FACE_TABLE.update({f'{a} {b}': v for (a, b), v in sorted(worst.items())})
    hits = {k: v for k, v in worst.items() if v}
    report('H2: no face or hand under the top label / tally for >= 4 frames (skin pixels > 150, clean clips)', not long_,
           f"{len(on)} frames measured; most skin pixels per segment: " + (', '.join(f'{a} {b} {v}' for (a, b), v in sorted(hits.items())) or 'none')
           + (f"; RUNS {[(r['seg'], r['box'], r['frames'], r['max']) for r in long_]}" if long_ else ''))
    for r in short:
        e = (f"{r['seg']}: skin under the {r['box']} for {r['frames'][1] - r['frames'][0] + 1} frame(s) f{r['frames'][0]}-{r['frames'][1]} "
             f"(max {r['max']} px), under 4 frames")
        EXC.append(e)
        print(f"EXCEPTION  {e}")


EXC, JUDGEMENT, FACE_TABLE = [], [], {}
FACES = False

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--faces', action='store_true', help='also measure skin under the top label and tally in the clean clips')
    FACES = ap.parse_args().faces
    sys.exit(main())
