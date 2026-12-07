"""Spoken captions (F2-F4): chunks, colours, timing from the measured words, positions, and per-frame drawing.

    from overlays.captions import Captions
    caps = Captions(resolved, env, draw)     # builds every chunk once (env: overlays.layer.Env)
    boxes = caps.draw(layer, fi)             # draws the chunk up on frame fi (never two at once), returns its box
    caps.records()                           # chunks + problems for edit/captions.json (QA reads it)

Chunking (F3): `captions.marks.<line>.chunks` when given (they must spell the line exactly, in order), else automatic:
1-3 words and at most 14 characters (cfg.captions.chunk), never across a sentence end, preferring breaks at commas,
never ending a chunk on a small function word or splitting a name. Numbers are shown as digits (cfg.captions.useDigits).
Colours: the line's role style (cfg.roles.<role>.caption -> cfg.captions.styles.<name> or a colour name), marks
colours ({WORD or CHUNK or PHRASE: key|danger|<colour>}), else cfg.captions.autoKey ('last': the last chunk of each
narrator sentence of 2+ chunks in 'key'). Timing (F4): pop on the frame holding the first word's onset; hold to the
next chunk; a line's last chunk to the earliest of its end + lastHold, the beat's end and the next line; then the
8-frame minimum: 1 frame early, hold into the silence, push the next chunk (<= pushFrames, keeping its own minimum),
listed when late or still short. Ported from series/dont-open-the-door/ep04/src/edit.py (build_captions).
"""
import difflib
import math
import re

FUNCTION_WORDS = set('a an the of to in on at for and but or nor with from by as is are was were be been his her my your '
                     'their its our that this these those than then so if it i im its into onto up'.split())
NUM_UNITS = {w: i for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen '
                                         'fourteen fifteen sixteen seventeen eighteen nineteen'.split())}
NUM_TENS = {w: 10 * (i + 2) for i, w in enumerate('twenty thirty forty fifty sixty seventy eighty ninety'.split())}
NUM_SCALES = {'hundred': 100, 'thousand': 1000, 'million': 1000000}
LONE_ONE_AFTER = {'part', 'rule', 'number', 'episode', 'level', 'day', 'chapter', 'step', 'round'}
SENT_END = re.compile(r'(\.|!|\?|…)["\')\]]*$')
PHRASE_END = re.compile(r'[,;:–—-]["\')\]]*$')


def key(s):
    """Spelling key: upper case letters and digits only (punctuation and spacing ignored)."""
    return ' '.join(re.sub(r"[^A-Z0-9 ]", '', s.upper().replace('-', ' ')).split())


def bare(w):
    return re.sub(r"[^a-z0-9']", '', w.lower()).replace("'", '')


def number_value(words):
    """Spoken number words -> int (None if not a number): 'twenty five' 25, 'one thousand' 1000, 'twenty five hundred'
    2500."""
    total = cur = 0
    seen = False
    for w in words:
        for p in w.split('-'):
            b = bare(p)
            if b in NUM_UNITS:
                cur += NUM_UNITS[b]
            elif b in NUM_TENS:
                cur += NUM_TENS[b]
            elif b == 'hundred':
                cur = max(cur, 1) * 100
            elif b in NUM_SCALES:
                total += max(cur, 1) * NUM_SCALES[b]
                cur = 0
            elif b == 'and' and seen:
                continue
            else:
                return None
            seen = True
    return total + cur if seen else None


def number_text(v):
    """How a caption shows a number: 1000 -> 1K, 2500 -> 2.5K (the end cards' style), else the plain digits."""
    if v >= 1000 and v % 100 == 0:
        k = v / 1000
        return f"{k:g}K"
    return str(v)


def is_num_word(w):
    return all(bare(p) in NUM_UNITS or bare(p) in NUM_TENS or bare(p) in NUM_SCALES for p in w.split('-') if p)


def display_tokens(words, use_digits=True):
    """Caption tokens for the words of one line: [{text, i0, i1}] (i0..i1 = the source word span), number words folded
    into digits. A lone 'one' stays a word unless it follows part/rule/number/... ('no one', 'the one')."""
    out, i = [], 0
    while i < len(words):
        j = i
        if use_digits:
            while j < len(words) and is_num_word(words[j]) and not (j > i and SENT_END.search(words[j - 1]) or j > i and PHRASE_END.search(words[j - 1])):
                j += 1
            # allow 'and' inside a number run ('one hundred and five')
        if j > i:
            v = number_value(words[i:j])
            lone_one = j - i == 1 and bare(words[i]) == 'one' and not (i > 0 and bare(words[i - 1]) in LONE_ONE_AFTER)
            if v is not None and not lone_one:
                trail = re.search(r'[^A-Za-z0-9]*$', words[j - 1]).group(0)
                lead = re.match(r'^[^A-Za-z0-9]*', words[i]).group(0)
                out.append({'text': lead + number_text(v) + trail, 'i0': i, 'i1': j})
                i = j
                continue
        out.append({'text': words[i], 'i0': i, 'i1': i + 1})
        i += 1
    return out


def align_times(text_words, measured):
    """Times for each script word from the measured words (same tokens normally; difflib alignment otherwise, with
    unmatched words interpolated between their matched neighbours)."""
    n = len(text_words)
    if len(measured) == n:
        return [(m['t0'], m['t1']) for m in measured]
    a, b = [bare(w) for w in text_words], [bare(m['w']) for m in measured]
    times = [None] * n
    for blk in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            m = measured[blk.b + k]
            times[blk.a + k] = (m['t0'], m['t1'])
    t_first = measured[0]['t0'] if measured else 0.0
    t_last = measured[-1]['t1'] if measured else 0.0
    for i in range(n):
        if times[i] is None:
            prev = next((times[k] for k in range(i - 1, -1, -1) if times[k]), None)
            nxt = next((times[k] for k in range(i + 1, n) if times[k]), None)
            t0 = prev[1] if prev else t_first
            t1 = nxt[0] if nxt else t_last
            times[i] = (t0, max(t0, t1))
    return times


def chunk_auto(tokens, max_words, max_chars, shown):
    """Best split of display tokens into chunks (DP): [(a, b)] token index ranges."""
    n = len(tokens)
    INF = 1e9
    best = [0.0] + [INF] * n
    back = [0] * (n + 1)
    txt = [t['text'] for t in tokens]
    for b in range(1, n + 1):
        for a in range(max(0, b - max_words), b):
            seg = txt[a:b]
            if any(SENT_END.search(w) for w in seg[:-1]):
                continue  # never across a sentence end
            s = shown(' '.join(seg))
            if len(s) > max_chars and b - a > 1:
                continue
            c = 1.0
            last = bare(seg[-1])
            if last in FUNCTION_WORDS and b < n and not PHRASE_END.search(seg[-1]) and not SENT_END.search(seg[-1]):
                c += 2.5
            if any(PHRASE_END.search(w) for w in seg[:-1]):
                c += 3.0
            if b - a == 1 and not (PHRASE_END.search(seg[0]) or SENT_END.search(seg[0]) or b == n):
                c += 0.8
            if b < n and seg[-1][:1].isupper() and txt[b][:1].isupper() and a > 0 and not SENT_END.search(txt[a - 1]):
                c += 2.0  # a name split across chunks
            if best[a] + c < best[b]:
                best[b], back[b] = best[a] + c, a
    out, b = [], n
    while b > 0:
        out.append((back[b], b))
        b = back[b]
    return out[::-1]


class Captions:
    def __init__(self, resolved, env, draw):
        self.r, self.env, self.d = resolved, env, draw
        cfg = self.cfg = resolved['cfg']
        C = self.C = cfg['captions']
        self.fps = env.fps
        spec = resolved['spec']
        tl = resolved['timeline']
        self.marks = (spec.get('captions') or {}).get('marks') or {}
        self.cta_line = (spec.get('cta') or {}).get('line')
        revealed = {o.get('line') for o in spec.get('overlays') or [] if o.get('type') == 'reveal' and o.get('line')}
        self.problems, self.chunks = [], []
        beats = {b['id']: b for b in tl['beats']}
        for line in sorted(tl['lines'], key=lambda l: l['t0']):
            m = self.marks.get(line['id']) or {}
            if line['id'] in revealed or m.get('off'):
                continue
            self.chunks += self.line_chunks(line, m, beats[line['beat']])
        self.chunks.sort(key=lambda c: c['t_word'])
        self.time()
        self.place()

    # ------------------------------------------------ chunks and colours
    def style(self, who):
        role = (self.r['cast'].get(who) or {}).get('role')
        name = ((self.cfg.get('roles') or {}).get(role) or {}).get('caption', 'default')
        st = dict((self.C.get('styles') or {}).get(name) or {'colour': name})
        st['name'] = name
        return st

    def shown(self, s):
        s = s.upper() if self.C.get('allCaps', True) else s
        if self.C.get('dropFullStop', True):
            s = re.sub(r'(?<!\.)\.$', '', s)
        return s

    def line_chunks(self, line, mark, beat):
        words = line['text'].split()
        times = align_times(words, line.get('words') or [])
        toks = display_tokens(words, self.C.get('useDigits', True))
        ck = self.C.get('chunk', {})
        max_w, max_c = ck.get('maxWords', 3), ck.get('maxChars', 14)
        if mark.get('chunks'):
            spans, i = [], 0
            for c in mark['chunks']:
                for j in range(i + 1, len(toks) + 1):
                    if key(' '.join(t['text'] for t in toks[i:j])) == key(c):
                        spans.append((i, j, c))
                        i = j
                        break
                else:
                    self.problems.append(f"{line['id']}: caption chunk {c!r} does not match the words "
                                         f"{' '.join(t['text'] for t in toks[i:])!r}")
                    spans = None
                    break
            if spans is not None and i != len(toks):
                self.problems.append(f"{line['id']}: the caption chunks leave out {' '.join(t['text'] for t in toks[i:])!r}")
                spans = None
            if spans is None:  # fall back to automatic chunks so the video still builds; QA fails on the problem
                spans = [(a, b, None) for a, b in chunk_auto(toks, max_w, max_c, self.shown)]
        else:
            spans = [(a, b, None) for a, b in chunk_auto(toks, max_w, max_c, self.shown)]
        st = self.style(line['who'])
        base = st.get('colour', 'default')
        col_marks = {key(k): v for k, v in (mark.get('colours') or {}).items()}
        out = []
        for a, b, given in spans:
            seg = toks[a:b]
            txt = self.shown(given if given else ' '.join(t['text'] for t in seg))
            parts = [[w, base] for w in txt.split()]
            out.append({'line': line['id'], 'who': line['who'], 'beat': line['beat'], 'text': txt, 'parts': parts,
                        'words': words[seg[0]['i0']:seg[-1]['i1']], 'style': st['name'],
                        'italic': bool(st.get('italic')), 'jitter': st.get('jitterPx', [0, 0]),
                        'jitter_every': st.get('jitterEveryFrames', 2), 'scale': st.get('scale', 1.0),
                        't_word': times[seg[0]['i0']][0], 't_end': times[seg[-1]['i1'] - 1][1],
                        'sent_end': bool(SENT_END.search(seg[-1]['text'])), 'line_t1': line['t1'],
                        'beat_end': beat['end'], 'line_last': False, 'cta': line['id'] == self.cta_line})
        if out:
            out[-1]['line_last'] = True
        # spelling (F3): the chunks spell the line exactly, in order
        if key(' '.join(c['text'] for c in out)) != key(' '.join(t['text'] for t in toks)):
            self.problems.append(f"{line['id']}: chunks {' / '.join(c['text'] for c in out)!r} do not spell {line['text']!r}")
        for c in out:
            if len(c['text']) > max_c or len(c['text'].split()) > max_w:
                self.problems.append(f"{line['id']}: chunk {c['text']!r} is over {max_w} words / {max_c} characters")
        # colours: marks first (whole chunk, then phrases and words), else the auto key chunk
        if col_marks:
            flat = [(ci, j, key(w)) for ci, c in enumerate(out) for j, (w, _) in enumerate(c['parts'])]
            for k, colour in col_marks.items():
                hit = [c for c in out if key(c['text']) == k]
                if hit:
                    for p in hit[0]['parts']:
                        p[1] = colour
                    continue
                kk = k.split()
                pos = [i for i in range(len(flat) - len(kk) + 1) if [f[2] for f in flat[i:i + len(kk)]] == kk]
                if not pos:
                    self.problems.append(f"{line['id']}: caption colour mark {k!r} is not in the line")
                for ci, j, _ in flat[pos[0]:pos[0] + len(kk)] if pos else []:
                    out[ci]['parts'][j][1] = colour
        elif self.C.get('autoKey') == 'last' and st['name'] == 'default':
            sent = []
            for c in out:
                sent.append(c)
                if c['sent_end'] or c is out[-1]:
                    if len(sent) >= 2:
                        for p in sent[-1]['parts']:
                            p[1] = 'key'
                    sent = []
        for c in out:
            c['parts'] = [tuple(p) for p in c['parts']]
            c['colours'] = sorted({'#%02X%02X%02X' % self.d.colour(p[1]) for p in c['parts']})
        return out

    # ------------------------------------------------ timing (F4)
    def time(self):
        C, fps, N = self.C, self.fps, self.env.N
        onset = lambda t: int(math.floor(t * fps + 1e-7))  # noqa: E731  the frame that holds the onset
        fr = lambda t: int(math.floor(t * fps + 0.5 + 1e-7))  # noqa: E731
        caps = self.chunks
        for c in caps:
            c['f0'] = c['word_f'] = onset(c['t_word'])
            c['late'] = c['early'] = 0
        for i, c in enumerate(caps):
            nx = caps[i + 1] if i + 1 < len(caps) else None
            if not c['line_last']:
                c['f1'] = nx['f0'] if nx else min(N, fr(c['line_t1'] + C.get('lastHold', 0.15)))
            else:
                c['f1'] = min(fr(c['t_end'] + C.get('lastHold', 0.15)), fr(c['beat_end']), nx['f0'] if nx else N, N)
            c['f1'] = max(c['f1'], c['f0'] + 1)
        mn = C.get('minFrames', 8)
        for i, c in enumerate(caps):
            pv = caps[i - 1] if i > 0 else None
            nx = caps[i + 1] if i + 1 < len(caps) else None
            need = mn - (c['f1'] - c['f0'])
            if need > 0:  # 1. at most earlyFrames early, never on the previous shot, never over the previous chunk
                k = min(need, C.get('earlyFrames', 1), c['f0'] - self.env.shot_start(c['f0']),
                        c['f0'] - (pv['f1'] if pv else 0))
                if k > 0:
                    c['f0'] -= k; c['early'] = k; need -= k
            if need > 0:  # 2. hold into the silence after it
                room = (nx['f0'] if nx else N) - c['f1']
                take = max(0, min(need, room))
                c['f1'] += take; need -= take
            if need > 0 and nx is not None and nx['f0'] == c['f1']:  # 3./4. push the next chunk back
                lim = max(C.get('pushFrames', 3), C.get('lateFrames', 3))
                push = min(need, lim - nx['late'], nx['f1'] - nx['f0'] - mn)
                if push > 0:
                    nx['f0'] += push; nx['late'] += push; c['f1'] += push; need -= push
            c['short'] = max(0, need)
        # the freeze: spoken captions end on it (C5) except the CTA's, which go under the end card
        fz = self.env.fx.freeze
        hide = 'captions' in self.env.freeze_hide
        for c in caps:
            if fz and hide and not c['cta'] and c['f1'] > fz['f0'] > c['f0']:
                c['f1'] = fz['f0']; c['cut_end'] = 'freeze'
            if fz and hide and not c['cta'] and c['f0'] >= fz['f0']:
                c['f1'] = c['f0']; c['cut_end'] = 'freeze (hidden)'
        for c in caps:
            if c['late']:
                self.problems.append(f"note: {c['line']} {c['text']!r} pops {c['late']} frame(s) late (F4 step 3-4)")
            if c['short']:
                self.problems.append(f"{c['line']} {c['text']!r} is up {c['f1'] - c['f0']} frames (< {mn})")

    # ------------------------------------------------ positions (F2 + keep-clear)
    def box_at(self, c, pos, scale=1.0):
        t = self.d.text(c['parts'], c['size'] * scale, stroke=self.C.get('stroke', 10),
                        shadow=self.C.get('shadow', {}).get('offset', 5), italic=c['italic'])
        x, y = pos[0] - t.ax, pos[1] - t.ay
        return (x + t.ink[0], y + t.ink[1], x + t.ink[2], y + t.ink[3])

    def place(self):
        C, env = self.C, self.env
        mx = C.get('maxWidth', 760)
        for c in self.chunks:
            c['size'] = self.d.fit(c['parts'], C.get('size', 116) * c['scale'], mx - (8 if c['italic'] else 0),
                                   stroke=C.get('stroke', 10), italic=c['italic'])
        groups = {}
        for c in self.chunks:
            if c['f1'] <= c['f0']:
                c['pos'] = (C.get('centreX', 540), C.get('capsY', 1210)); c['why'] = 'hidden'
                continue
            if c['cta'] and env.end_card_up(c['f0']):
                ec = C.get('endCard', {})
                c['pos'], c['why'] = (ec.get('centreX', 500), ec.get('capsY', 1344)), 'under the end card'
                continue
            doc = env.document_bottom(c['f0'])
            mode = 'doc' if doc else 'normal'
            groups.setdefault((env.shot_at(c['f0']), mode), []).append(c)
        safe = env.safe
        for (sid, mode), cs in groups.items():
            ys = [C.get('docCapsY', 1360)] if mode == 'doc' else list(C.get('yCandidates', [C.get('capsY', 1210)]))
            best = None
            for y in ys:
                hits = 0
                for c in cs:
                    box = self.box_at(c, (C.get('centreX', 540), y))
                    m = C.get('keepMarginPx', 6) + max(c['jitter'] or [0])
                    if box[1] < safe[1] or box[3] > safe[3]:
                        hits += 1000
                    if mode == 'doc' and box[1] < env.document_bottom(c['f0']) + 10:
                        hits += 1000
                    for f in range(c['f0'], c['f1']):
                        for kb in env.keep_clear(f):
                            hits += min(box[2], kb[2]) - max(box[0], kb[0]) > -m and min(box[3], kb[3]) - max(box[1], kb[1]) > -m
                if best is None or hits < best[1]:
                    best = (y, hits)
                if hits == 0:
                    break
            for c in cs:
                c['pos'] = (C.get('centreX', 540), best[0])
                c['why'] = ('first clear position' if best[1] == 0 else f'least touching ({best[1]} box-frames)') + f' ({mode})'

    # ------------------------------------------------ drawing
    def draw(self, ov, fi):
        boxes = []
        for c in self.chunks:
            if not (c['f0'] <= fi < c['f1']):
                continue
            age = fi - c['f0']
            pop = self.d.pop[age] if age < len(self.d.pop) else 1.0
            jx = jy = 0.0
            jp = c['jitter']
            if jp and max(jp) > 0:
                amp = (jp[0] + jp[1]) / 2
                pat = self.C.get('jitter', [[1, -0.67], [-1, 0.67], [0.67, 0.67], [-0.67, -0.67]])
                jx, jy = (v * amp for v in pat[(fi // max(1, c['jitter_every'])) % len(pat)])
            t = self.d.text(c['parts'], c['size'] * pop, stroke=self.C.get('stroke', 10),
                            shadow=self.C.get('shadow', {}).get('offset', 5), italic=c['italic'])
            box = self.d.text_at(ov, t, c['pos'][0] + jx, c['pos'][1] + jy)
            boxes.append({'name': f"{c['line']} {c['text']}", 'kind': 'caption', 'group': None, 'box': box,
                          'settled': age >= 3, 'colours': c['colours']})
        return boxes

    def records(self):
        keep = ('line', 'who', 'beat', 'text', 'words', 'style', 'colours', 'italic', 'f0', 'f1', 'word_f', 'early',
                'late', 'short', 'size', 'pos', 'why', 'cta', 'cut_end')
        out = []
        for c in self.chunks:
            r = {k: c.get(k) for k in keep if c.get(k) is not None}
            r['pop_offset'] = c['f0'] - c['word_f']
            r['t_word'] = round(c['t_word'], 4)
            out.append(r)
        return out
