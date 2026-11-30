#!/usr/bin/env python3
"""Render an episode's animated clips, one per segment of <ep>/edit/timeline.json, with tools/storyboard/animate.js.

    python3 tools/storyboard/render_timeline.py series/dont-open-the-door/ep01                   # every segment
    python3 tools/storyboard/render_timeline.py series/dont-open-the-door/ep01 --only S07,S10a   # some segments
    python3 tools/storyboard/render_timeline.py series/dont-open-the-door/ep01 --only S07 --preview
        # quick check: 540x960 stills at the start, at every sync event and at the end -> <ep>/render/preview/

Final clips go to <ep>/render/clips/<SEG>.mp4 at 1080x1920, 30 fps, exactly `frames` frames long.
The scene gets params {seg: 'a'|'b'|undefined, dur, fps} plus the segment's id as params.segment.
"""
import argparse, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('ep')
    ap.add_argument('--only', default='')
    ap.add_argument('--preview', action='store_true')
    ap.add_argument('--size', default=None)
    a = ap.parse_args()
    ep = Path(a.ep).resolve()
    tl = json.loads((ep / 'edit' / 'timeline.json').read_text())
    only = set(filter(None, a.only.split(',')))
    fails = 0
    for s in tl['segments']:
        if s.get('frozen') or (only and s['id'] not in only):
            continue
        params = {'segment': s['id']}
        if s.get('seg'):
            params['seg'] = s['seg']
        cmd = ['node', str(ROOT / 'animate.js'), s['scene'], '--dur', str(s['dur']), '--fps', str(tl['fps']), '--params', json.dumps(params)]
        if a.preview:
            ts = sorted({0.0, round(s['dur'] - 1 / tl['fps'], 3)} | {e['local'] for e in s['events']} | {round(s['dur'] / 2, 2)})
            cmd += ['--size', a.size or '540x960', '--stills', ','.join(f'{t:.3f}' for t in ts), '--stills-dir', str(ep / 'render' / 'preview')]
        else:
            cmd += ['--size', a.size or 'x'.join(map(str, tl['size'])), '--out', str(ep / s['clip'])]
        print(f"== {s['id']} ({s['dur']} s, {s.get('frames')} frames)", flush=True)
        r = subprocess.run(cmd, cwd=ROOT)
        if r.returncode:
            fails += 1
        elif not a.preview:  # verify frame count
            n = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames',
                                '-of', 'csv=p=0', str(ep / s['clip'])], capture_output=True, text=True).stdout.strip()
            if n != str(s['frames']):
                print(f"!! {s['id']}: clip has {n} frames, timeline wants {s['frames']}"); fails += 1
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
