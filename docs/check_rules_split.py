#!/usr/bin/env python3
"""Prove that the house-rules split lost nothing.

    python3 docs/check_rules_split.py          # prints coverage; exit 0 only at 100%

Every non-empty line of docs/house-rules-horror.md that is not a ===== separator must appear verbatim
(whitespace-normalized, heading marks and list numbers ignored) in docs/core-rules.md or
formats/horror-comedy/rules.md, or be listed in docs/RULES_SPLIT.md's "Split lines" table. For a listed line the
checker verifies that the table's "source starts with" text matches that line and that every `backticked` part is
present in the file its column names (core / format). It also checks that the banned brand words named in the
source's own A9 line appear in none of the new files. No dependencies.
"""
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs' / 'house-rules-horror.md'
CORE = ROOT / 'docs' / 'core-rules.md'
FMT = ROOT / 'formats' / 'horror-comedy' / 'rules.md'
SPLIT = ROOT / 'docs' / 'RULES_SPLIT.md'


def norm(line: str) -> str:
    """Collapse whitespace, drop markdown heading marks and a leading list number ("3. ")."""
    s = re.sub(r'\s+', ' ', line).strip()
    s = re.sub(r'^#+\s*', '', s)
    return re.sub(r'^\d+\.\s+', '', s)


def unbullet(s: str) -> str:
    return re.sub(r'^[-*]\s+', '', s).lstrip('"')


def flat(text: str) -> str:
    return re.sub(r'\s+', ' ', text).lower()


def split_table(text: str):
    """Rows of the '## Split lines' table: {line: (starts_with, core_parts, format_parts)}."""
    rows, on = {}, False
    for ln in text.split('\n'):
        if ln.startswith('## '):
            on = ln.lower().startswith('## split lines')
            continue
        cells = [c.strip() for c in ln.strip().strip('|').split('|')] if on and ln.startswith('|') else []
        if len(cells) >= 4 and cells[0].isdigit():
            starts = cells[1].strip('`" ')
            rows[int(cells[0])] = (starts, re.findall(r'`([^`]+)`', cells[2]), re.findall(r'`([^`]+)`', cells[3]))
    return rows


def main() -> int:
    src = SRC.read_text().split('\n')
    files = {'core': CORE.read_text(), 'format': FMT.read_text()}
    lines = {name: Counter(norm(l) for l in t.split('\n') if l.strip()) for name, t in files.items()}
    flats = {name: flat(t) for name, t in files.items()}
    rows = split_table(SPLIT.read_text())

    where = Counter()
    missing, bad_rows, total = [], [], 0
    for i, raw in enumerate(src, 1):
        if not raw.strip() or raw.startswith('====='):
            continue
        total += 1
        n = norm(raw)
        if i in rows:
            starts, core_parts, fmt_parts = rows[i]
            errs = [] if unbullet(n).startswith(unbullet(norm(starts))) else [f'source does not start with "{starts}"']
            errs += [f'core part not found: "{p}"' for p in core_parts if flat(p) not in flats['core']]
            errs += [f'format part not found: "{p}"' for p in fmt_parts if flat(p) not in flats['format']]
            if not core_parts and not fmt_parts:
                errs.append('no parts listed')
            if errs:
                bad_rows.append((i, errs))
            else:
                where['split'] += 1
            continue
        for name in ('core', 'format'):
            if lines[name][n] > 0:
                lines[name][n] -= 1
                where[name] += 1
                break
        else:
            missing.append((i, raw.strip()))

    stale = sorted(k for k in rows if k > len(src) or not src[k - 1].strip())
    covered = where['core'] + where['format'] + where['split']
    pct = 100.0 * covered / total if total else 0.0
    print(f'source rule lines: {total}')
    print(f'  verbatim in docs/core-rules.md:               {where["core"]}')
    print(f'  verbatim in formats/horror-comedy/rules.md:   {where["format"]}')
    print(f'  split across both (docs/RULES_SPLIT.md):      {where["split"]}')
    print(f'coverage: {covered}/{total} = {pct:.1f}%')
    for i, text in missing:
        print(f'  MISSING line {i}: {text[:100]}')
    for i, errs in bad_rows:
        for e in errs:
            print(f'  BAD split row {i}: {e}')
    for k in stale:
        print(f'  STALE split row {k}: no such source line')

    # banned brand words: taken from the source's own A9 line, so this script never spells them out
    a9 = next((l for l in src if l.startswith('- Never use the words')), '')
    banned = re.findall(r'"([^"]+)"', a9)
    leaks = [(p.name, w) for p in (CORE, FMT, SPLIT) for w in banned
             if re.search(r'\b' + re.escape(w) + r'\b', p.read_text(), re.I)]
    for f, w in leaks:
        print(f'  BANNED word in {f}: {w[0]}...')
    print(f'banned-word check: {len(banned)} words, {"PASS" if not leaks else "FAIL"}')

    ok = pct == 100.0 and not bad_rows and not stale and not leaks and len(banned) == 4
    print('PASS' if ok else 'FAIL')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
