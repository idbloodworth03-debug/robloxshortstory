"""The edit-side sample sheet: every overlay type, every spoken-caption style and the edit fx, drawn by the real
engine code (overlays.layer.Layer + post.edit_fx.EditFx) over frames of the smoke video's rendered clips.

    tools/animatic/.venv/bin/python engine/export/samples.py [--build out/build/_smoke/s01]
                                                             [--out engine/samples/edit/overlays-sheet.jpg]
Needs the smoke build (npm run video -- _smoke s01 render, then audio for the measured words). Each tile is one
full 1080x1920 frame shown at phone size (360 px wide). The pictures are local three.js renders; the text, boxes and
effects are the engine's 2D edit layer. The friend/threat caption styles are the ones formats/horror-comedy defines
(copied here as data, since Python cannot read the TypeScript format).
"""
import argparse
import copy
import json
import subprocess
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))

from PIL import Image  # noqa: E402

from export.sheets import make_sheet  # noqa: E402
from overlays.layer import Layer  # noqa: E402
from post.edit_fx import EditFx  # noqa: E402

HC_CAPTIONS = {'colours': {'friend': '#3DFF6E', 'threat': '#B58CFF'},
               'styles': {'friend': {'colour': 'friend'},
                          'threat': {'colour': 'threat', 'italic': True, 'jitterPx': [2, 3], 'jitterEveryFrames': 2},
                          'threatWhisper': {'colour': 'danger', 'italic': True, 'scale': 0.9, 'jitterPx': [0, 0]}}}


def frame_of(build, shot, lf, cache):
    if (shot, lf) not in cache:
        p = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(build / 'clips' / f'{shot}.mp4'), '-vf', f'select=eq(n\\,{lf})',
                            '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True)
        cache[(shot, lf)] = Image.frombytes('RGB', (1080, 1920), p.stdout[:1080 * 1920 * 3])
    return cache[(shot, lf)]


def render(base_r, build, tracks, fi, overlays=(), fx=None, marks=None, roles=None, cache=None, cta=None):
    """One edited frame: the clip frame under frame fi, the edit fx, the in-world text, the overlays, the captions."""
    r = copy.deepcopy(base_r)
    r['spec']['overlays'] = list(overlays)
    r['spec']['captions'] = {'marks': marks or {}}
    if cta:
        r['spec']['cta'] = cta
    for s in r['spec']['shots']:
        s['fx'] = (fx or {}).get(s['id'], [])
    for who, role in (roles or {}).items():
        r['cast'][who]['role'] = role
    r['cfg'].setdefault('roles', {})
    r['cfg']['roles'].update({'friend': {'caption': 'friend'}, 'threat': {'caption': 'threat'}, 'whisper': {'caption': 'threatWhisper'},
                              'hero': {'caption': 'default'}})
    r['cfg']['captions']['colours'].update(HC_CAPTIONS['colours'])
    r['cfg']['captions']['styles'] = {**HC_CAPTIONS['styles'], **(r['cfg']['captions'].get('styles') or {})}
    ef = EditFx(r, tracks)
    layer = Layer(r, tracks, ef, {'tally': {'count': 3}})
    shot, lf = ef.src(fi)
    img = frame_of(build, shot, lf, cache).copy()
    wb = layer.world(img, fi)
    pic, win, _ = ef.picture(fi, img)
    ov, _ = layer.screen(fi, win, wb)
    if ov is not None:
        pic = pic.convert('RGBA')
        pic.alpha_composite(ov)
        pic = pic.convert('RGB')
    return pic, layer


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--build', default=str(ENGINE.parent / 'out' / 'build' / '_smoke' / 's01'))
    ap.add_argument('--out', default=str(ENGINE / 'samples' / 'edit' / 'overlays-sheet.jpg'))
    a = ap.parse_args()
    build = Path(a.build)
    r = json.loads((build / 'resolved.json').read_text())
    tl = r['timeline']
    fps = tl['fps']
    tracks = {s['id']: json.loads((build / 'clips' / f"{s['id']}.tracks.json").read_text()) for s in tl['shots']}
    s2 = tl['shots'][1]['f0']
    t = lambda f: f / fps  # noqa: E731
    cache, items = {}, []

    def add(label, fi, **kw):
        pic, layer = render(r, build, tracks, fi, cache=cache, **kw)
        if layer.problems:
            print('problems:', label, layer.problems)
        items.append((pic.resize((540, 960), Image.LANCZOS), [label[0], *label[1:]]))

    # spoken captions (F3): the hero's default white + auto key chunk, the friend, threat and whisper styles, marks
    add(['captions: default + key', 'hero (white), last chunk of a sentence yellow (autoKey)'], 60)
    add(['captions: friend style', 'the whole chunk green (formats/horror-comedy)'], s2 + 20, roles={'brody': 'friend'})
    add(['captions: threat style', 'purple italic, 2-3 px jitter every 2 frames'], s2 + 20, roles={'brody': 'threat'})
    add(['captions: whisper style', 'red italic at 0.9x'], s2 + 20, roles={'brody': 'whisper'})
    add(['captions: marks colour', "marks: {L01: {colours: {'TOY STUDIO': danger}}}"], 40,
        marks={'L01': {'colours': {'TOY STUDIO': 'danger'}}})
    add(['captions: marks chunks', "marks chunks ['THIS IS A', 'TEST', ...]"], 12,
        marks={'L01': {'chunks': ['THIS IS A', 'TEST', 'OF THE TOY', 'STUDIO', 'ENGINE']}})
    # every overlay type
    add(['label', 'series label, top centre (F6)'], 40, overlays=[{'type': 'label', 'text': 'ENGINE TEST - PART 1', 'from': 0}])
    add(['tally (tick)', 'carry.yaml count 3, +1 at 1.0 s: mid-pop'], 32,
        overlays=[{'type': 'tally', 'text': 'RULES BROKEN: [COUNT]', 'from': 0, 'steps': [{'at': 1.0, 'value': '+1'}]}])
    add(['counter', 'KNOCKS: {n}, 2 -> 3'], 40, overlays=[{'type': 'counter', 'text': 'KNOCKS: {n}', 'start': 2, 'from': 0,
                                                       'steps': [{'at': 1.0, 'value': 3}]}])
    add(['readout', 'clock, a new reading folds in'], 40, overlays=[{'type': 'readout', 'text': '11:58 PM', 'from': 0,
                                                                'steps': [{'at': 1.0, 'text': '11:59 PM'}]}])
    add(['progress', '5 dots, 3 lit'], 40, overlays=[{'type': 'progress', 'count': 5, 'value': 2, 'from': 0, 'steps': [{'at': 1.0, 'value': 3}]}])
    add(['stamp', 'slam, then holds (then flies to a tally)'], 36, overlays=[{'type': 'stamp', 'text': 'RULE BROKEN', 'at': 1.0}])
    add(['corner_pop', 'bounces in, holds 0.8 s'], 36, overlays=[{'type': 'corner_pop', 'text': 'NOPE', 'at': 1.0}])
    add(['sfx_caption', 'sound caption (F5), punch-in'], 34, overlays=[{'type': 'sfx_caption', 'text': 'knock knock', 'at': 1.0}])
    add(['sfx_caption big', 'size: big, holds to the beat end'], 36, overlays=[{'type': 'sfx_caption', 'text': 'boom', 'size': 'big', 'at': 1.0}])
    add(['name_tag', 'beside the head, clear of every face'], 40, overlays=[{'type': 'name_tag', 'who': 'milo', 'text': 'MILO - THE NEW KID', 'from': 0}])
    add(['chat', 'phone bubbles, newest bounces'], 45, overlays=[{'type': 'chat', 'from': 0, 'messages': [
        {'from': 'them', 'text': 'u up?', 'at': 0.2}, {'from': 'me', 'text': 'no', 'at': 0.6}, {'from': 'them', 'text': 'look outside', 'at': 1.2}]}])
    add(['list: handwritten', 'rule strip, item 2 circled'], 60, overlays=[{'type': 'list', 'style': 'handwritten', 'from': 0, 'circle': 2,
                                                                       'circleAt': 1.2, 'items': ['NEVER OPEN THE DOOR', 'DO NOT ANSWER', 'STAY IN THE LIGHT']}])
    add(['list: plain', 'panel, items revealed in steps'], 60, overlays=[{'type': 'list', 'from': 0, 'items': ['MILK', 'EGGS', 'FLASHLIGHT'],
                                                                     'reveal': [{'at': 0.3}, {'at': 0.8}, {'at': 1.3}]}])
    add(['tracked_text', 'label on anchor:couch, moves with the shot'], 40, overlays=[{'type': 'tracked_text', 'on': 'anchor:couch', 'text': 'COUCH', 'from': 0}])
    add(['reveal', 'payoff text built word by word'], 40, overlays=[{'type': 'reveal', 'from': 0.2, 'to': 2.5, 'words': [
        {'w': 'IT', 'at': 0.3}, {'w': 'WAS', 'at': 0.6}, {'w': 'BRODY', 'at': 0.9}, {'w': 'ALL', 'at': 1.1}, {'w': 'ALONG', 'at': 1.25}]}])
    # edit fx (C2/C4/C5)
    add(['fx: punch-in 1.2x', 'snap punch on the face'], 30, fx={'S01': [{'do': 'punch', 'at': t(28), 'scale': 1.2, 'on': 'milo'}]})
    add(['fx: shake (big)', 'decaying shake + bump'], 31, fx={'S01': [{'do': 'shake', 'at': t(30), 'size': 'big'}]})
    add(['fx: freeze flash', 'red flash, frame 2'], s2 + 21, fx={'S02': [{'do': 'freeze', 'at': t(20), 'ring': 'brody'}]})
    add(['fx: freeze + ring + end card', 'tint, vignette, punch, ring; card'], s2 + 34,
        fx={'S02': [{'do': 'freeze', 'at': t(20), 'ring': 'brody'}]}, overlays=[{'type': 'end_card'}],
        cta={'card': {'goal': '1K', 'text': 'LIKES = PART 2'}})
    out = Path(a.out)
    files = make_sheet(items, out, cols=6, tile_w=360, title='Edit layer samples: every overlay type, caption style and edit fx',
                       subtitle='Engine 2D edit layer (engine/overlays, engine/post/edit_fx.py) over local three.js renders of the smoke video. '
                                'Each tile is a full 1080x1920 frame at phone size.', n_lines=3, fs=17, quality=90)
    print(f"@@ samples: {len(items)} tiles -> {', '.join(str(f) for f in files)}")


if __name__ == '__main__':
    main()
