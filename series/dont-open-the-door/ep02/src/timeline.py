#!/usr/bin/env python3
"""Build edit/timeline.json for Part 2: the picture cut list (one rendered clip per segment) plus every SYNC EVENT,
i.e. each moment where picture and sound must land together (knocks, the peephole blink, the glint, taps, rings...).

    python3 series/dont-open-the-door/ep02/src/timeline.py

Inputs: ../beats.json (beats + shots, measured times from step 2) and ../audio/word_times.json (word times of the voice
lines, from tools/animatic/align_words.py). Word-anchored events follow the voice track automatically: re-run this
after the voices change, then re-check the shots whose events moved.

Every segment is rendered by tools/storyboard/animate.js as its own clip, frame-exact:
  frames = round(end*30) - round(start*30); local time of frame i is i/30 (0 = first frame of the segment).
A shot that appears more than once gets one segment per appearance (S01a, S01b, ...); its scene module receives
params.seg ('a', 'b', 'c') and params.segment (the id). Punch-ins (B05, B13 'nuggets', B16) are edit effects on the
same clip, not new segments. The sound design places its effects at the SAME event times, so picture and sound stay
in sync by construction. B28-B29 (52.55-57.25) are a freeze of the S16b clip's LAST frame, made in the edit.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
EP = HERE.parent
FPS = 30
FROZEN = ('B28', 'B29')

# The edit's freeze punch-in (100 -> 120% at 52.55 s) is centred here, as fractions of the width/height of the S16b
# clip's LAST frame: the phone's call screen (storyboard S16-end: lit screen x 483-624, y 370-641). The red circle
# (deviation 8) goes around the call screen: CIRCLE_XY in pixels. Measured on the rendered S16b last frame (screen box x 479-621, y 367-649).
FREEZE_FOCUS = (0.509, 0.265)
CIRCLE_XY = (550, 508)

# (id, time anchor, picture, sound). The anchor is a number (seconds) or ('B03', 'peephole', +offset) = that word's
# start (+offset). '(edit only)' = the picture part is an overlay / punch-in made in the edit, nothing to animate.
EVENTS = [
    # B01 (S01a): the hook, a flash-forward of the S01 take. The back wall knocks behind the peephole.
    ('knock-1', 0.00, 'the back wall shudders faintly behind the peephole: a puff of plaster dust from the cracked ring, the coat sleeves sway', 'KNOCK 1 (quiet, no sub, ducked under the narrator)'),
    ('knock-2', 0.50, 'second faint shudder, a little more dust', 'KNOCK 2 (quiet)'),
    ('blink-1', ('B01', 'voice.', 0.0), 'the peephole lens goes dark for 3 frames and comes back (it blinks)', 'tiny brass tick'),
    # B02 (S02)
    ('knock-3', ('B02', None, 0.0), 'the late third knock lands ON the cut to S02: Milo flinches and freezes, his beam trembling', 'KNOCK 3, full level, sub-bass thump'),
    # B03 (S03): Part 1's glint shuts, the door opens, the beam finds the peephole
    ('glint-shut', ('B03', None, 0.03), "Part 1's brass glint high between the slats dips and is gone for good (3-frame dip, then dark)", 'tiny brass tick'),
    ('latch', ('B03', None, 0.13), "the latch gives: Brody's wrist finishes the turn, the leaf kicks a hair", 'latch click + knob creak (the same file as Part 1)'),
    ('door-swing', ('B03', None, 0.18), 'Brody swings the slatted door wide (eases out, fully open by "And")', 'slatted door swing + rattle'),
    ('hangers', ('B03', 'And', -0.06), 'the door reaches fully open; the coats on the rod swing a little and settle', 'hangers clink'),
    ('beam-settles', ('B03', 'peephole', 0.0), "Milo's beam settles on the brass peephole in its cracked ring; the slow push-in runs from here", '(none)'),
    # B04-B05 (S04): the rules note
    ('beam-note', ('B04', None, 0.0), 'the beam arrives on the note (it slides in from frame right over the first ~6 frames); the torn bottom edge flutters', 'soft beam whoosh + paper flutter'),
    ('circle-rule4', ('B04', 'Rule', 0.0), '(edit only) the red circle draws around rule 4 over 0.4 s', '(none)'),
    ('piano', ('B04', "Don't", 0.0), '(none)', 'one low piano note'),
    ('punch-rule4', ('B05', None, 0.0), '(edit only) snap punch-in 100 -> 122% on rule 4', '(none)'),
    ('dun', ('B05', 'experience.', 0.0), '(none)', "low 'dun'; the pulse drops out"),
    # B06 (S05): Brody frisks the coats
] + [(f'pat-{i + 1}', round(10.15 + 0.3 * i, 2), "one of Brody's pats on a coat (the puffer, then the parka), the hanger clacks", 'pat + hanger clack') for i in range(5)] + [
    ('pocket', ('B06', 'driver.', 0.0), "Brody's hand dives into the old brown coat's pocket", 'pocket rustle'),
    ('boing', ('B06', 'driver.', 0.45), 'Brody pops back out of the coats, empty-handed, grinning (cartoon pop)', "cartoon 'boing'"),
    # B07 (S06a)
    ('yell', ('B07', 'Sir?', 0.0), 'Brody leans into the coats, hands cupped, up on his toes', '(voice)'),
    ('ka-ching', ('B07', 'percent!', 0.45), "(edit only) corner pop 'NOPE.'", "small 'ka-ching'; the goofy beat stops dead at the end of the line"),
    # B08 (S07a): the TEST knocks, right behind the camera
    ('clock-tick', ('B08', None, 0.0), "(edit only) the corner clock flips to '3:02 AM'", 'one clock tick'),
    ('knock-4', ('B08', None, 0.12), 'the coats jolt away from the lens, hangers rattle, small camera shake; Brody does not move', 'KNOCK (full, sub, hanger rattle)'),
    ('knock-5', ('B08', None, 0.62), 'coats jolt, hangers rattle, small shake', 'KNOCK (full, sub)'),
    ('knock-6', ('B08', None, 1.57), 'coats jolt hardest, hangers rattle, bigger shake (a beat late)', 'KNOCK (full, sub, the loudest of the three)'),
    # B09 (S01b): the take for real
    ('blink-2', ('B09', 'turn.', 0.0), 'the peephole blinks once (lens dark for 3 frames)', 'tiny brass tick'),
    # B10 (S06b)
    ('grab', ('B10', 'bro!', 0.0), "Milo's hand lunges into frame for Brody's sleeve and stops short (no contact)", '(none)'),
    ('beep', ('B10', 'message!', 0.55), "(edit only) corner pop 'BRODY NO.'", "tiny answering-machine 'beep'"),
    # B11 (S08a)
    ('thumbs-up', ('B11', 'Rule', 0.0), 'Brody shoots Milo a beaming thumbs-up', '(none)'),
    ('deadpan', ('B11', 'four.', 0.0), "Milo's head turn to the lens finishes: the flat look lands and holds dead still", '(none)'),
    ('stamp', ('B11', 'Broken', 0.0), "(edit only) red stamp 'RULE 4: BROKEN' slams on with a small shake, flies to the tally", 'wrong-answer buzzer + stamp slam'),
    # B12 (S07b)
    ('lean-in', ('B12', 'Come', 0.0), 'Brody, head tilted, leans in toward the lens (coats rustle)', 'coat rustle'),
    # B13 (S08b)
    ('point-1', ('B13', 'Which', 0.0), "Brody's pointing hand snaps to the coats", "cartoon 'bwip'"),
    ('point-2', ('B13', 'Milo', 0.0), "Brody's pointing hand snaps to Milo (his chest, no contact)", "cartoon 'bwip'"),
    ('point-3', ('B13', 'my', 0.0), "Brody's pointing hand snaps back to the coats", "cartoon 'bwip'"),
    ('punch-nuggets', ('B13', 'nuggets?', 0.0), '(edit only) snap punch-in to 122% on Brody', "tiny 'boop' right after the word"),
    # B14 (S09)
    ('beam-fingers', ('B14', None, 0.2), "Milo's beam arrives on the frame's edge (frame 6): the three gray fingers are already there, perfectly still", 'sharp string sting; a heartbeat starts'),
    # B15-B16 (S10)
    ('whoosh-slam', ('B15', None, 0.0), 'hard cut to the aftermath: the closet is already shut, the fingers gone', 'whoosh'),
    ('slam', ('B15', 'slam', 0.0), "Milo's palms slap flat on the slats; the shut door rattles in its frame, a little dust", 'big door SLAM'),
    ('couch-scrape', ('B15', 'couch.', 0.0), "Brody shoves the couch the last inch until its back pins the door (it stops at about +0.4 s)", 'long couch-leg scrape'),
    ('punch-blanket', ('B16', None, 0.0), '(edit only) snap punch-in to 122% on Brody and the blanket', '(none)'),
    ('blanket-toss', ('B16', 'throw', 0.0), "Brody whips the gray throw off the near arm and over the couch back, against the slats", 'cloth whoosh'),
    ('pat-a', ('B16', 'For', -0.1), 'Brody pats the throw (1)', 'soft pat'),
    ('pat-b', ('B16', 'For', 0.15), 'Brody pats the throw (2)', 'soft pat'),
    ('ding', ('B16', 'safety.', 0.5), '(none)', "tiny 'ding'"),
    # B17 (S11): the voice behind his head
    ('inside-voice', ('B17', 'Mom?', 0.0), 'Milo goes rigid (a breath-held stillness), eyes front', '(voice, from right behind his head)'),
    ('head-turn', ('B17', 'Open', 0.0), 'his eyes widen and his head turns a few degrees toward the slats (finishes by the end of the line)', '(none)'),
    # B18-B19 (S12)
    ('grip', ('B18', 'practicing', 0.0), 'his hands tighten on the phone (a small squeeze, the glow shivers)', '(none)'),
    ('nod', ('B19', 'Probably', 0.0), 'one slow nod, as if that settles it (down by "fine.", back up after)', '(none)'),
    ('bwomp', ('B19', 'fine.', 0.3), '(none)', "tiny low 'bwomp'"),
    # B20 (S13)
    ('tap-1', ('B20', 'mom.', 0.0), "Milo's thumb taps the screen (the screen brightens for 2 frames)", 'screen tap'),
    ('tap-2', ('B20', 'Immediately.', 0.0), 'second tap: the screen brightens for 2 frames; the call overlay appears (edit)', 'screen tap'),
    # B21 (S14a)
    ('ring-1', ('B21', None, 0.03), 'the phone screen pulses softly with the ring; the murmur stops dead (sound); nothing else moves', 'ringback brr-brr'),
    ('ring-2', ('B21', None, 0.67), 'the screen pulses softly again', 'ringback brr-brr'),
    # B22 (S15)
    ('whisper', ('B22', 'Honestly?', 0.0), 'Brody leans in to Milo, hand by his mouth', '(voice, loud whisper; a third ring under it)'),
    ('womp', ('B22', 'you.', 0.4), '(none)', "tiny low 'womp'"),
    # B23 (S14b): the double
    ('pickup', ('B23', 'Sweetie?', -0.06), 'the call connects: both boys lean in toward the phone (timer overlay starts in the edit)', 'pickup click; the ringback ends'),
    ('tell', ('B23', 'dropped', 0.0), 'the [TELL]: a 6-10 px brass glint between two slats above their heads, for exactly 10 frames, never pointed at', '(none)'),
    # B24 (S16a)
    ('dead-air', ('B24', 'closet.', 0.0), 'Milo goes completely still (no breathing, nothing moves) to the end of the shot', 'EVERYTHING cuts dead: room tone, drone, all of it'),
    # B25 (S17): the knocks through the phone
    ('knock-7', ('B25', None, 1.00), 'a faint tremor in the phone (the speaker buzzes)', 'KNOCK through the phone speaker'),
    ('knock-8', ('B25', None, 1.55), 'a faint tremor in the phone', 'KNOCK through the phone speaker'),
    ('knock-9', ('B25', None, 2.65), 'the phone JOLTS in his hand (hard shake, motion blur), then holds', 'KNOCK, late: speaker crackle + deep sub hit (the loudest sound in the video)'),
    # B26 (S14c)
    ('hold-on', ('B26', 'Hold', 0.0), 'both boys stare at the phone between them, frozen; the throw lies on the floor (never pointed at)', '(voice) + sleepy breath and bedsheet rustle through the phone before it'),
    # B27 (S16b): the last shot, its last frame becomes the freeze
    ('phone-up', ('B27', 'sound', 0.0), "Milo whips the phone up in front of his mouth, screen toward the lens (done in ~0.3 s, a small overshoot)", 'cloth whip'),
    ('breath', ('B27', 'like', 0.0), 'he draws breath to shout her name (chest and shoulders rise, held at the top on the last frame)', "fridge hum fades back in (since the start of B27); Mom's slippers shuffle away through the phone"),
    ('freeze', ('B28', None, 0.0), "FREEZE on the S16b clip's last frame (phone up at his mouth, call screen); red flash, 120% punch-in on the phone, red circle around the call screen, CTA card (all in the edit)", 'string screech + deep boom, then one slow heartbeat per second'),
]


def word_time(lines, beats, beat, word):
    if word is None:  # the beat's own start (= the cut into it)
        return next(b['start'] for b in beats if b['id'] == beat)
    for ln in lines:
        if ln['beat'] == beat and not ln.get('sync_of'):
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
        frozen = b['id'] in FROZEN
        shot = b['shots'][0]
        if segs and segs[-1]['shot'] == shot and segs[-1]['frozen'] == frozen and abs(segs[-1]['end'] - b['start']) < 1e-6:
            segs[-1]['end'] = b['end']; segs[-1]['beats'].append(b['id'])
        else:
            segs.append({'shot': shot, 'start': b['start'], 'end': b['end'], 'frozen': frozen, 'beats': [b['id']]})
    count = {}
    for s in segs:
        if not s['frozen']:
            count[s['shot']] = count.get(s['shot'], 0) + 1
    seen = {}
    out = []
    last_shot = None
    for s in segs:
        if s['frozen']:
            out.append({'id': 'FREEZE', 'shot': s['shot'], 'start': s['start'], 'end': s['end'], 'frozen': True,
                        'beats': s['beats'], 'note': f'freeze of the last frame of the {last_shot} clip, made in the edit'})
            continue
        k = seen.get(s['shot'], 0); seen[s['shot']] = k + 1
        sid = s['shot'] + ('abcdefgh'[k] if count[s['shot']] > 1 else '')
        last_shot = sid
        f0, f1 = round(s['start'] * FPS), round(s['end'] * FPS)
        out.append({'id': sid, 'shot': s['shot'], 'seg': sid[-1] if sid != s['shot'] else None, 'start': s['start'], 'end': s['end'],
                    'frame0': f0, 'frames': f1 - f0, 'dur': round((f1 - f0) / FPS, 4), 'beats': s['beats'],
                    'clip': f"render/clips/{sid}.mp4", 'scene': f"scenes/ep02/{s['shot']}.js", 'events': []})
    events = []
    for eid, anchor, picture, sound in EVENTS:
        t = anchor if isinstance(anchor, (int, float)) else word_time(lines, beats, anchor[0], anchor[1]) + anchor[2]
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
           'freeze_focus': list(FREEZE_FOCUS), 'circle_xy': list(CIRCLE_XY), 'how': __doc__.strip(),
           'segments': out, 'events': events}
    (EP / 'edit').mkdir(exist_ok=True)
    (EP / 'edit' / 'timeline.json').write_text(json.dumps(doc, indent=1))
    print(f"wrote {EP / 'edit' / 'timeline.json'}: {len(out)} segments, {total} rendered frames, {len(events)} events")
    for s in out:
        print(f"  {s['id']:6s} {s['start']:6.2f}-{s['end']:6.2f}  {s.get('frames', '-'):>4} fr  {'+'.join(s['beats']):12s} "
              + ', '.join(f"{e['id']}@{e['local']:.2f}" for e in s.get('events', [])))


if __name__ == '__main__':
    main()
