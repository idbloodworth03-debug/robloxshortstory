#!/usr/bin/env python3
"""Build edit/timeline.json: the picture cut list (one rendered clip per segment) plus every SYNC EVENT, i.e. each
moment where picture and sound must land together (knocks, the mail-slot flap, the light going out, the glint...).

    python3 series/dont-open-the-door/ep01/src/timeline.py

Inputs: ../beats.json (beats + shot cuts) and ../audio/word_times.json (word times of the voice lines, from
tools/animatic/align_words.py). Word-anchored events follow the voice track automatically: re-run this after the
voices change, then re-check the shots whose events moved.

Every segment is rendered by tools/storyboard/animate.js as its own clip, frame-exact:
  frames = round(end*30) - round(start*30); local time of frame i is i/30 (0 = first frame of the segment).
The sound design (tools/animatic/make_animatic.py) places its effects at the SAME event times, so picture and sound
stay in sync by construction. The last 4.5 s (54.0-58.5) is a freeze of the S20 clip's last frame, made in the edit.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
EP = HERE.parent
FPS = 30

# Segment ids: shots that appear twice get a/b; the scene module receives params.seg ('a' or 'b') for those.
SEG_IDS = {('S01', 0): 'S01a', ('S01', 1): 'S01b', ('S10', 0): 'S10a', ('S10', 1): 'S10b', ('S14', 0): 'S14a', ('S14', 1): 'S14b'}

# Where the edit's freeze punch-in (100 -> 120% at 54.0 s) is centred, as fractions of width/height of the S20 clip's
# LAST frame: put it on the closet knob / Brody's hand. The edit also circles the glint there: GLINT_XY, in pixels.
FREEZE_FOCUS = (0.79, 0.584)  # S20 last frame: knob (857, 848) px, hand (785-870, 775-895); y at the crop's bottom clamp (y0 320) so knob, hand and glint sit above the CTA card
GLINT_XY = (857, 522)  # the brass glint between the slats in S20's last frame; None = no circle

# (id, time anchor, picture, sound). The anchor is a number (seconds) or ('B03', 'tenant', +offset) = that word's start.
EVENTS = [
    ('knock-1', 0.00, "the front door shudders faintly in its frame (a knock from outside); Brody's hand tenses on the knob", 'KNOCK 1 (quiet, ducked under the narrator)'),
    ('knob-turn', 0.10, 'the knob starts turning, slowly, through the whole segment (about a quarter turn by 1.45)', 'slow doorknob creak'),
    ('knock-2', 0.50, 'second faint shudder of the door', 'KNOCK 2 (quiet)'),
    ('knock-3', 1.45, 'the late third knock lands ON the cut to S02: the door behind Milo jolts, Milo flinches', 'KNOCK 3, full level, sub-bass thump'),
    ('flashlight-on', ('B03', 'tenant', 0.0), "Milo switches on his phone's flashlight: a cold white beam appears", 'flashlight click'),
    ('rip', ('B05', 'Ripped', 0.0), 'snap punch-in on the torn edge of the note (done in the edit); the torn corner flutters', 'sharp paper rip + low "dun"'),
    ('slide-whistle', ('B06', 'menus.', 0.0), 'Brody slumps lower into the couch, grinning at his phone, through the slide-whistle (about 0.6 s)', 'cartoon slide-whistle down'),
    ('tap-1', ('B07', 'orders', 0.0), "Brody's thumb taps the screen (screen brightens for 2 frames)", 'phone tap'),
    ('tap-2', ('B07', 'orders', 0.22), 'second thumb tap', 'phone tap'),
    ('cha-ching', ('B07', 'forty', 0.0), 'the screen flashes brighter (order placed; the app card is an edit overlay)', 'app ding + cash-register cha-ching'),
    ('clock-tick', 14.60, 'the corner clock flips to 3:00 AM (edit overlay)', 'one clock tick'),
    ('knock-4', 14.90, 'door jolts in its frame, dust drifts down, the strip light under the door flares', 'KNOCK (full, sub)'),
    ('knock-5', 15.45, 'door jolts, dust, strip flare', 'KNOCK (full, sub)'),
    ('knock-6', 16.55, 'door jolts, dust, strip flare (a beat late)', 'KNOCK (full, sub)'),
    ('coming', ('B09', 'Coming!', 0.0), 'Brody springs off the couch toward the door', '"Coming!"'),
] + [(f'step-{i + 1}', round(16.95 + 0.30 * i, 2), "one of Brody's running foot contacts (heavy footstep)", 'footstep') for i in range(9)] + [
    ('rule2-stamp', 18.40, 'RULE 2: BROKEN stamp slams on (edit overlay, small screen shake)', 'stamp slam'),
    ('buzzer', ('B10', 'Broken', 0.0), '(edit only)', 'wrong-answer buzzer'),
    ('grab-knob', ('B11', 'grabs', 0.0), "Brody's hand slaps onto the knob and grips it", 'doorknob creak (same as the hook)'),
    ('deadbolt', ('B11', 'knob.', 0.0), 'the deadbolt thumb-turn rattles as he yanks', 'deadbolt rattle'),
    ('whoosh', 20.80, 'hard cut to the overhead: both boys are already falling flat onto the floor', 'whoosh'),
    ('thud', 20.95, 'both bodies hit the floor (small bounce, dust puff, camera shake)', 'heavy body thud'),
    ('sandal-1', 22.60, 'a sandal hits the floor and bounces', 'rubbery sandal bounce'),
    ('sandal-2', 22.82, 'the second sandal hits the floor and bounces', 'rubbery sandal bounce'),
    ('flap-up-1', 23.26, 'the mail-slot flap lifts open (warm light spills through)', 'mail-slot squeak'),
    ('flap-down-1', ('B13', 'door.', 0.28), 'the flap drops shut', 'metal CLACK'),
    ('bwomp', ('B14', '"outside."', 0.55), "Milo's deadpan look lands (head-turn to camera finishes)", 'tiny comedic bwomp'),
    ('point', ('B15', 'driver?', 0.0), 'Brody jabs a finger toward the front door', '(none)'),
    ('flap-up-2', 29.56, 'the mail-slot flap lifts open again', 'mail-slot squeak'),
    ('flap-down-2', ('B16', 'in.', 0.45), 'the flap drops shut', 'metal CLACK'),
    ('record-scratch', ('B17', 'Wait.', 0.0), 'Brody freezes mid-motion', 'record scratch'),
    ('floor-creak', 35.10, 'one shadow under the door shifts its weight', 'faint floorboard creak outside'),
    ('knock-7', 36.00, 'the front door jolts, dust; the closet in the foreground stays open a crack', 'KNOCK (full, sub)'),
    ('knock-8', 36.55, 'the front door jolts, dust', 'KNOCK (full, sub)'),
    ('light-off', ('B21', 'stops.', 0.0), 'the hallway light under the front door clicks OFF: the strip and both shadows vanish into black', 'light-switch click'),
    ('glint-1', 40.60, 'a tiny brass glint between the closet slats (shut closet), gone at 40.93', '(none)'),
    ('womp', ('B22', 'nuggets.', 0.56), '(edit only)', 'low comedic womp, just AFTER the punch word (final QA: it stepped on "nuggets.")'),
    ('paper-starts', ('B23', 'slides', 0.0), 'the torn strip of paper starts sliding out from under the closet door, pushed by one long gray fingertip', 'slow paper scrape over wood (until paper-stops)'),
    ('paper-stops', 44.40, 'the paper stops; the fingertip withdraws into the black gap', 'scrape ends'),
    ('paper-flutter', ('B24', 'The', 0.0), 'the paper strip settles with a small flutter', 'paper flutter'),
    ('inside', ('B25', 'inside.', 0.0), "Milo's eyes widen; edit punch-zoom", 'whispered "inside"'),
    ('hum-cut', 48.50, '(sound only: the fridge hum cuts out)', 'fridge hum stops dead'),
    ('closet-knock', 49.70, 'the shut closet door jolts hard in its frame, slats rattle, dust falls (from INSIDE the closet)', 'THE closet knock: huge, dry, close, slat rattle, sub drop'),
    ('glint-2', 50.40, 'a round brass glint appears high between two slats (at the height of something very tall)', 'tiny brass tick'),
    ('glint-blink', 51.30, 'the glint blinks once (3-frame dip)', '(none)'),
    ('knob-creak-2', ('B28', 'turning', 0.0), "Brody's hand is slowly turning the closet knob; Milo lunges/reaches to stop him", 'slow knob creak'),
    ('freeze', 54.00, "FREEZE on the S20 clip's last frame (knob half-turned, glint between the slats); red flash in the edit", 'string screech + deep boom'),
]


def word_time(lines, beat, word):
    for ln in lines:
        if ln['beat'] == beat:
            for w in ln['words']:
                if w['w'] == word:
                    return w['start']
            raise KeyError(f'{beat}: no word {word!r} in {[w["w"] for w in ln["words"]]}')
    raise KeyError(beat)


def main():
    beats = json.loads((EP / 'beats.json').read_text())['beats']
    lines = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
    segs = []
    for b in beats:
        for p in b.get('shot_cuts') or [{'shot': b['shots'][0], 'start': b['start'], 'end': b['end']}]:
            frozen = b['id'] in ('B29', 'B30')
            if segs and segs[-1]['shot'] == p['shot'] and segs[-1]['frozen'] == frozen and abs(segs[-1]['end'] - p['start']) < 1e-6:
                segs[-1]['end'] = p['end']; segs[-1]['beats'].append(b['id'])
            else:
                segs.append({'shot': p['shot'], 'start': p['start'], 'end': p['end'], 'frozen': frozen, 'beats': [b['id']]})
    seen = {}
    out = []
    for s in segs:
        if s['frozen']:
            out.append({'id': 'FREEZE', 'shot': s['shot'], 'start': s['start'], 'end': s['end'], 'frozen': True,
                        'note': 'freeze of the last frame of the S20 clip, made in the edit'})
            continue
        k = seen.get(s['shot'], 0); seen[s['shot']] = k + 1
        sid = SEG_IDS.get((s['shot'], k), s['shot'])
        f0, f1 = round(s['start'] * FPS), round(s['end'] * FPS)
        out.append({'id': sid, 'shot': s['shot'], 'seg': sid[-1] if sid != s['shot'] else None, 'start': s['start'], 'end': s['end'],
                    'frame0': f0, 'frames': f1 - f0, 'dur': round((f1 - f0) / FPS, 4), 'beats': s['beats'],
                    'clip': f"render/clips/{sid}.mp4", 'scene': f"scenes/ep01/{s['shot']}.js", 'events': []})
    events = []
    for eid, anchor, picture, sound in EVENTS:
        t = anchor if isinstance(anchor, (int, float)) else word_time(lines, anchor[0], anchor[1]) + anchor[2]
        t = round(t, 3)
        seg = next((s for s in out if s['start'] - 1e-6 <= t < s['end'] - 1e-6), out[-1])
        ev = {'id': eid, 't': t, 'segment': seg['id'], 'picture': picture, 'sound': sound}
        if not seg.get('frozen'):
            ev['local'] = round(t - seg['start'], 3)
            ev['local_frame'] = round(t * FPS) - seg['frame0']
            seg['events'].append({k: ev[k] for k in ('id', 'local', 'local_frame', 'picture', 'sound')})
        events.append(ev)
    total = sum(s.get('frames', 0) for s in out)
    doc = {'fps': FPS, 'size': [1080, 1920], 'duration': beats[-1]['end'], 'rendered_frames': total,
           'freeze_focus': list(FREEZE_FOCUS), 'glint_xy': list(GLINT_XY) if GLINT_XY else None,
           'how': __doc__.strip(), 'segments': out, 'events': events}
    (EP / 'edit').mkdir(exist_ok=True)
    (EP / 'edit' / 'timeline.json').write_text(json.dumps(doc, indent=1))
    print(f"wrote {EP / 'edit' / 'timeline.json'}: {len(out)} segments, {total} rendered frames, {len(events)} events")
    for s in out:
        print(f"  {s['id']:6s} {s['start']:6.2f}-{s['end']:6.2f}  {s.get('frames', '-'):>4} fr  " + ', '.join(f"{e['id']}@{e['local']:.2f}" for e in s.get('events', [])))


if __name__ == '__main__':
    main()
