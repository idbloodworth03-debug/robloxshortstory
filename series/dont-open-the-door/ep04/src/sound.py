#!/usr/bin/env python3
"""Part 4 (story v2, "Never Dark"): the voices placed, every sound effect, the ambience, the music, the mix and the
master (production/VIDEO_RULES.md Part E), all synthesized locally: no samples, no downloads, nothing paid (locally
synthesized sound, not AI output).

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/sound.py
    then: tools/animatic/.venv/bin/python tools/animatic/check_sound.py series/dont-open-the-door/ep04   (the H1 checks)
    then: tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/sound_listen.py         (stops, loop, hits)

The spec is each beat's 'sfx' and 'music' in beats.json and each sync event's 'sound' in edit/timeline.json. No time on
the episode timeline is typed in here: every one is read from those files, audio/lines/manifest.json or
audio/word_times.json. Times inside a shot (a foot contact) are the animator's local frames in the shot, added to the
segment's first frame from the timeline.
  * Events: every timeline event whose 'sound' names a sound gets its cue placed ON that event's time (CUE_EVENTS, the
    fx stem). '(voice ...)' events are the voice clips themselves: nothing extra. '(none)' events get nothing. A few
    events name a sound that is already playing (CARRY_EVENTS: the buzz carrying over a cut, the panels' hum and the
    dryer), a change in a playing bed (BED_EVENTS: the bulb's buzz sagging as it dims, dropping on the cut to S01b), a
    change in the music (MUSIC_EVENTS, VOICE_MUSIC: placed on the music stem on that time, anchored to the event), or
    the loop's seam (SEAM_EVENTS). One is a scripted stop ('black': every sound cut dead). The build refuses an event
    with no class, a cue event with no cue on it, and a cue on any other event.
  * Voices: the 42 finished 48 kHz clips of audio/lines, placed as they are on the exact sample audio/voice-track.wav
    has them (manifest t0), each at its manifest pan with the voice track's pan law. No gain, no EQ, no fade, nothing
    else (the creator: one voice, one speed, one level). The build checks the voice stem against audio/voice-track.wav
    sample by sample. The voice track is 80.720 s (3,874,560 samples); the picture is 2422 frames (80.7333 s,
    3,875,200 samples), so the mix runs 640 samples of silence past it.
  * Ambience: the apartment at night (quiet air, -54.5 dBFS RMS) with the old flashlight bulb's thin buzz from frame 0
    (A3: frame 1's sound; harmonics from 600 Hz up, no sub-bass under the hook line), its level following each shot's
    perspective, rising with the light in B03, sagging in pitch as it dims in B05, heard through the open front door in
    the corridor and gone as the door latches; the far fluorescent hum across the street from the cut to the window
    (B06-B07); the corridor's hollow air (S07); from the laundromat door's bell, the laundromat's air, the panels' even
    hum and the one running dryer's steady tumble (Part 4's signature sound, one continuous take from the bell to the
    black, its drum in phase with the drum the animation turns). On the black every sound is cut dead (8 ms): 1.0 s of
    total digital silence, then the scare peak, the glass door settling under B17's lines, silence, the freeze
    stinger, the CTA over silence.
  * Music (original, no melody): B01-B05 a very low dark drone from frame 1 (its sub thinned and dipped under the hook
    line, dipping under B04's lines), crossfading on the window's cut (cut-so) into a thin cold tone (B06-B07); a slow
    low pulse from B02 whose beats land on 'hand' (the 10th beat), easing after it (1.0 s, -3 dB) to the end of B06; a
    low pulse rising through B08 (0.75 -> 0.5 s, -36 -> -28 dBFS RMS) whose last beat lands on the cut to the
    laundromat door and is cut dead on the bell (music hard cut 1); a thin bright room tone from just after the bell,
    cut dead on 'dark' (music hard cut 2); a very low pulse from "It's" (free), one rising note on 'again' (the idea,
    a fourth up) that resolves a semitone down on 'back', both cut dead at B15's start (music hard cut 3). No music
    after that (B15-B18: 'nothing under the voice', 'None', 'Stinger only': the stinger is on the fx stem).
    Voice-keyed ducking, then the music held 15-20 dB under every line (sound_design.duck_music_to_target).
  * Hard cuts: every effect and music buffer ends through an 8 ms fade (Mixer below), and every scripted dead stop is
    an 8 ms fade (sound_design.HARD_CUT_FADE; the creator: 5-10 ms). They are listed in edit/sound_cues.json
    ('hard_cuts', 'music_hard_cuts'); src/sound_listen.py measures each fade against an unfaded build.
  * Mix and master as Parts 2-3 (gain to -14.0 LUFS integrated, then sound_design's 4x oversampled true-peak limiter),
    48 kHz 24-bit, with a -1.8 dBTP ceiling on the WAV (WAV_CEILING) so the exported AAC lands at or below -1.5 dBTP.
    The scare peak must be the loudest peak of the film, so the limiter's ceiling is REST_CEILING (0.2 dB lower)
    everywhere else: it steps up to WAV_CEILING inside B16's digital silence (where it changes nothing) and back down
    0.44-0.50 s after the scare, under its ducked ring and before 'One'.

Writes final/stems/{voice,fx,music}.wav (48 kHz stereo 24-bit), final/mix.wav (the master, 24-bit, 80.7333 s),
edit/sound_cues.json (every cue's stem, time, anchor, peak, duck and purpose; the master; the hard cuts; per line the
ducking and the music under it; the big hits; the silences; the voice placement against the voice track; the event
classes) and edit/sound_check_config.json (what tools/animatic/check_sound.py needs to know about this episode).
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
EP = HERE.parent
ROOT = HERE.parents[3]
TOOLS = ROOT / 'tools' / 'animatic'
sys.path.insert(0, str(TOOLS))
sys.path.insert(0, str(HERE))
import sound_design as sd  # noqa: E402
import sfx  # noqa: E402
from sound_design import SR, n_, t_, undb, peak_db, rms_db, mono, fades, minphase, hp, HARD_CUT_FADE, XFADE  # noqa: E402

FPS = 30
TOL = 1 / FPS
STORY_VERSION = 2
TAIL_FADE = HARD_CUT_FADE  # s: every effect and music buffer ends through this fade
HEAD_RAMP = 12 / 48000  # s: every effect and music buffer starts through this ramp (0.25 ms)
PAST = 0.05  # s: a buffer that stops dead is made this much longer than its stop, so the Mixer cuts it there (8 ms)
BRODY_PAN = -0.2  # Brody's foley sits where his lines are (frame left: beats.json, the manifest)

# ---------------------------------------------------------------- the event classes (every timeline event is in one)
CUE_EVENTS = {  # its 'sound' names a sound: a cue is placed ON the event's time (fx stem)
    'frame1': "the old flashlight bulb's thin buzz from frame 0", 'flinch': "Brody's slide scuffing as he turns",
    'shadow-creep': "a slow scuff of Brody's slide", 'raise': "Milo's socks squeaking as he pushes up onto his toes",
    'side-on': "Brody's slide scuff as the turn ends", 'duck': "Brody's slide scuff on the duck step",
    'cut-so': 'the far fluorescent hum across the street, on the cut', 'step-in': "the plastic basket's creak on Brody's entrance",
    'boop': "the tiny comic 'boop'", 'prop-down': "the flashlight's base clicking down on the TV",
    'back-off': "Milo's socked steps backing away", 'pack': 'phones and cables clattering into the basket (off frame)',
    'cut-one': "the front door's latch on the cut", 'door-shut': 'the soft, careful shut, the latch home on S07\'s last frame',
    'door-open': "the laundromat door pulled open and its bell; the dryer and the panels' hum from here",
    'bloop': "the small comic 'bloop'", 'clock-spin': 'the clock-spin whirr, stopping dead at 0.4 s',
    'screen-1': "Brody's phone buzzing", 'screen-2': "Milo's phone buzzing", 'ding': "the soft notification 'ding'",
    'tap-1': 'a thumb tap on the glass', 'tap-2': 'a second thumb tap', 'chime': "the tiny 'order placed' chime",
    'sock-squeak': 'one slow sock squeak on the tile', 'cut-thats': "the folding table's feet skidding as Brody springs off it",
    'bang-open': "the push bar's clack, the bell, Brody's slides slapping the sidewalk", 'rule6-strip': 'the rule 6 strip\'s paper rustle',
    'arm-in': "Milo's sleeve whipping in (a cloth swish)", 'foot-past-edge': 'his last slide slap',
    'scare-peak': 'the scare peak: a hard hit with sub-bass', 'door-settles': "the glass door's slow creak as it settles shut",
    'freeze': 'the 0.5 s freeze stinger'}
OFFSET_EVENTS = {'black': (100, 12000)}  # event -> the band of what stops dead on it (check_sound: a drop on the fx stem)
CARRY_EVENTS = {  # a note on a sound already playing: no cue of its own
    'cut-close': "the bulb buzz (frame1's cue) carries over the cut", 'cut-milo': "the bulb buzz (frame1's cue) plays on",
    'cut-raised': "the bulb buzz (frame1's cue) plays on", 'cut-tv': "the bulb buzz (frame1's cue) plays on (S05b's perspective)",
    'charging': "the panels' hum and the dryer (door-open's beds) play on",
    'window-view': "only the panels' hum and the dryer (door-open's beds); nothing from across the street",
    'wait': "the panels' hum and the dryer's tumble play on; nothing from outside", 'socks': "the panels' hum plays on",
    'table-again': "the panels' hum and the dryer play on"}
BED_EVENTS = {  # a change in a bed that is playing: no onset of its own (src/sound_listen.py measures the change)
    'dim': "the bulb buzz (frame1's cue) sags 8% in pitch and 3 dB in level from this frame over 1.0 s ('0.3-1.3 s' into "
           "B05), then holds lower (sound_listen: its pitch tracked)",
    'alone': "the bulb buzz (frame1's cue) drops to S01b's perspective (-5 dB) on this cut: 'the bulb buzz, low'"}
MUSIC_EVENTS = {  # a change in the music on this frame: placed on the music stem, anchored to the event
    'idea-note': "the rising note starts on 'again' (music stem; sound_listen: its onset)",
    'lights-back': "the rising note resolves on 'back' (B3 -> A#3 inside the note's cue; sound_listen: its pitch)",
    'empty-strip': 'the very low pulse and the note are cut dead on this frame (music hard cut 3; check_sound: the cue\'s stop)'}
VOICE_MUSIC = {  # a voice word that also carries a music change (check_sound: the word; sound_listen: the music)
    'shadow-below': "the pulse's 10th beat lands on 'hand' and it eases after it (1.0 s apart, -3 dB)",
    'window-dark': "the bright room tone is cut dead on 'dark' (music hard cut 2)",
    'free': "the very low pulse starts on \"It's\" (its first beat)"}
SEAM_EVENTS = {'loop': "'Brody.' ends and the file ends on digital silence; on the loop the sound is frame 0's bulb buzz "
                       "and slide scuff (placed on 'frame1' and 'flinch' at 0.0): a hard cut"}

# ---------------------------------------------------------------- levels (dBFS before the master; it adds about +3 dB)
BUZZ = {'rms': -42.0, 'raise': 3.0, 'raise_pitch': 0.02, 'dim': -3.0, 'dim_pitch': -0.08, 'duck': 10.0}  # (it sits in the
#   speech band: ducked 10 dB under every line it is not masking a word; ESII per line in check_sound)
BUZZ_GONE_BEFORE_LATCH = 0.025  # s: the buzz through the doorway is gone as the slab meets the stop (15 ms before the latch)
BUZZ_PERSP = {'S01a': 0, 'S02a': 0, 'S03a': 2, 'S02b': 0, 'S04': 0, 'S03b': 2, 'S05a': -2, 'S01b': -5, 'S06': -7, 'S05b': -1,
              'S07': -14}  # the bulb buzz per shot (dB): close on the flashlight in S03, across the room in S01b and S06,
#   through the open front door in S07 (it is left on the TV)
ROOM = {'apartment': -54.5, 'corridor': -56.0, 'laundromat': -57.0}  # the air (RMS)
FAR_HUM = -47.0  # the fluorescent hum across the street, through the glass (RMS)
PANELS = -49.0  # the laundromat's panels (RMS)
DRYER = {'off': -45.5, 'seen': -36.0}  # the dryer (RMS): off screen / seen (S11 a, b, c; E2: an appliance on screen
#   -36; at -41 it measured -54 dBFS in the 300 Hz-8 kHz phone band, inaudible on a phone)
DRYER_SEEN = ('S11a', 'S11b', 'S11c')
PERSP_RAMP = 0.03  # s: a perspective change at a picture cut (starts on the cut)
SCARE_PEAK = -2.0  # B17's scare peak (E2: the loudest sound, dry and close, a sub drop ringing about 1 s)
SCARE_DUCK, SCARE_DUCK_AFTER = 10.0, 0.40  # its tail (the sub ring) ducks 10 dB under 'One' (0.82 s after it)
FREEZE_PEAK = -7.0  # the stinger, as Parts 2-3 placed it: under the scare by true peak and loudness (E1, check_sound)
BELL_AT = 0.05  # s: the door's bell after door-open / bang-open (the timeline: 'the bell at 0.05 s')
BRIGHT_AFTER_BELL = 0.12  # s: the bright room tone starts this long after the bell (so the pulse's stop on the bell is clean)
DRONE = {'bed': -29.5, 'milo': 0.0, 'dip': -5.0}  # the night drone (RMS dBFS) / its dips (dB)
PULSE_A = -31.0  # the slow low pulse (RMS over its beats to 'hand'); -3 dB after 'hand'
PULSE_B = (-36.0, -28.0)  # the rising pulse (RMS): at B08's start, at the door
COLD = -32.0  # the thin cold tone (RMS; its sides are decorrelated: about 3 dB less in mono)
BRIGHT = -33.0  # the thin bright room tone (RMS; its sides are decorrelated: about 3 dB less in mono)
LOW_PULSE, LOW_PULSE_BEAT = -31.0, 0.8  # the very low pulse (RMS), its beat (s)
NOTE = -35.0  # the rising note (RMS)
WAV_CEILING = -1.8  # dBTP, the WAV master's ceiling (Part 2's: ffmpeg's AAC at 320k overshoots the WAV by ~0.2 dB)
REST_CEILING = -2.0  # dBTP, the ceiling everywhere but the scare (the scare is the one loudest peak)
SCARE_CEIL_HOLD = 0.44  # s: the ceiling steps back down from here after the scare, over 60 ms ('One' is at +0.82 s)
TP_MAX_MP4 = -1.5  # dBTP the exported MP4 must meet; check_sound.py tests it (tp_max_mp4)
B16_SILENCE_MIN = 1.0  # s: the black's total digital silence (the script: 1.0 s)
S04_SETS = (9, 14)  # S04 local frames: Brody's slide sets down twice as the turn ends (lib/ep04-anim-g1.js, S04's plan)
S05B_TOUCHDOWNS = (60.54, 70.11, 82.16, 93.97, 103.94, 114.0)  # S05b local frames: Milo's socked foot contacts backing
#   off (the walk in lib/ep04-anim-g2.js / scenes/ep04/S05.js, each foot's lowest point found at sub-frame)
S08C_STEPS = (4, 11, 18, 25, 33, 42, 52, 62, 71, 84, 109, 124)  # S08c local frames: Brody's slide contacts on the lit
#   strip (brody_c step downs, lib/ep04-anim-g5.js); the last (f124 = episode f2129) is 'foot-past-edge'


class Mixer(sd.Mixer):
    """sound_design.Mixer, plus a TAIL_FADE fade at the end of every effect and music buffer and a HEAD_RAMP ramp at
    its start. Music cues are also summed un-ducked into self.bed (for the ducking report)."""
    def __init__(self, dur):
        super().__init__(dur)
        self.bed = np.zeros((self.n, 2))

    def place(self, bus, t, x, name, **kw):
        if bus != 'voice':
            x = fades(np.asarray(x, float), a=HEAD_RAMP, r=TAIL_FADE)
        if bus == 'music':
            self.bus['_bed'] = self.bed
            super().place('_bed', t, x, name, **dict(kw, duck=0.0))
            self.cues.pop()
            if self.keep is not None:
                self.keep.pop()
            del self.bus['_bed']
        return super().place(bus, t, x, name, **kw)


def load():
    beats = json.loads((EP / 'beats.json').read_text())
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    man = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
    wt = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
    assert beats['story_version'] == STORY_VERSION and tl['story_version'] == STORY_VERSION, f'story v{STORY_VERSION} only'
    return beats['beats'], tl, man, wt


def classify(tl, wt):
    """Every timeline event's class: 'cue' | 'offset' | 'carry' | 'bed' | 'music' | 'seam' | 'none' | 'voice' (a word
    starts on it) | 'voice-onset' (a cut a few ms before a word: the line's onset) | 'picture' (a '(voice ...)' picture
    beat inside or between lines with no word on it). Refuses an event that fits no class."""
    starts = [w['start'] for l in wt for w in l['words']]
    K = {}
    for e in tl['events']:
        eid, s = e['id'], e['sound'].strip()
        if eid in CUE_EVENTS:
            k = 'cue'
        elif eid in OFFSET_EVENTS:
            k = 'offset'
        elif eid in SEAM_EVENTS:
            k = 'seam'
        elif eid in BED_EVENTS:
            k = 'bed'
        elif eid in MUSIC_EVENTS:
            k = 'music'
        elif eid in CARRY_EVENTS:
            k = 'carry'
        elif s.startswith('(none'):
            k = 'none'
        elif s.startswith('(voice'):
            if any(abs(w - e['t']) < 1e-3 for w in starts):
                k = 'voice'
            elif eid.startswith('cut-') and any(0 < w - e['t'] <= TOL for w in starts):
                k = 'voice-onset'
            else:
                k = 'picture'
        else:
            raise SystemExit(f"sound: event {eid}: its sound {s!r} fits no class")
        if s.startswith('(none') and k != 'none':
            raise SystemExit(f'sound: {eid} is (none) but classed {k}')
        if eid in VOICE_MUSIC and k != 'voice':
            raise SystemExit(f'sound: {eid} should be a voice word')
        K[eid] = k
    return K


# ============================================================================ the voices
def place_voices(mx, man):
    """Every clip as it is, on the exact sample audio/voice-track.wav has it on (manifest t0 is rounded to 0.1 ms; a
    +-4 sample search against the voice track recovers the sample), at its manifest pan with the voice track's pan law
    (sound_design.stereo). Returns the lines in time order, the voice stem's largest difference from the track (padded
    with silence to the picture's length) and the padding."""
    track, sr = sf.read(EP / 'audio' / 'voice-track.wav', dtype='float64')
    assert sr == SR and track.ndim == 2 and len(track) <= mx.n
    pad = mx.n - len(track)
    track = np.concatenate([track, np.zeros((pad, 2))])
    lines = []
    for m in man:
        y, sr = sf.read(EP / 'audio' / 'lines' / m['file'], dtype='float64')
        assert sr == SR and y.ndim == 1
        ys = sd.stereo(y, m['pan'])
        i_nom = n_(m['t0'])
        err = {lag: np.sum((track[i_nom + lag:i_nom + lag + len(y)] - ys) ** 2) for lag in range(-4, 5)}
        lag = min(err, key=err.get)
        L = {'m': m, 'y': y, 'i0': i_nom + lag, 't': (i_nom + lag) / SR, 't1': (i_nom + lag + len(y)) / SR,
             'name': f"{m['beat']} s{m['sentence']} {m['speaker']}", 'match_db': round(10 * np.log10(err[lag] / np.sum(ys ** 2) + 1e-30), 1)}
        side = ' (frame left, where he is)' if m['pan'] < 0 else ' (centred)'
        mx.place('voice', L['t'], y, L['name'], pan=m['pan'],
                 anchor=f"manifest t0 {m['t0']} (sample {L['i0']}, as in audio/voice-track.wav)",
                 note=f"{m['speaker']}: '{m['text']}' as rendered at step 2 (one voice, one speed, one level: nothing added here), "
                      f"pan {m['pan']:+.2f}{side}")
        lines.append(L)
    lines.sort(key=lambda L: L['t'])
    residual = float(np.abs(mx.bus['voice'] - track).max())
    return lines, residual, pad


def lines_of(lines, beat):
    """The first start and the last end of a beat's voice lines (s)."""
    ls = [L for L in lines if L['m']['beat'] == beat]
    return min(L['t'] for L in ls), max(L['t1'] for L in ls)


def seg_curve(tl, ts, table, default=0.0, ramp=PERSP_RAMP):
    """A per-shot value (dB) at times `ts`: each segment's value from `table` (segment id -> dB; others `default`),
    stepping at each picture cut over `ramp` s from the cut."""
    segs = sorted(tl['segments'], key=lambda s: s['frame0'])
    kt, kv = [0.0], [table.get(segs[0]['id'], default)]
    for s in segs[1:]:
        v = table.get(s['id'], default)
        if v != kv[-1]:
            t0 = s['frame0'] / FPS
            kt += [t0, t0 + ramp]
            kv += [kv[-1], v]
    kt.append(1e9)
    kv.append(kv[-1])
    return np.interp(ts, kt, kv)


def unit(x):
    """x at unit RMS."""
    return x / (np.sqrt(np.mean(np.square(x))) + 1e-20)


# ============================================================================ the build
def build():
    beats, tl, man, wt = load()
    B = {b['id']: b for b in beats}
    EV = {e['id']: e['t'] for e in tl['events']}
    SEG = {s['id']: s['frame0'] for s in tl['segments']}
    SEGN = {s['id']: s['frames'] for s in tl['segments']}
    total = tl['frames'] / FPS  # 2422 frames = 80.7333 s
    assert tl['frames'] == int(np.ceil(tl['duration'] * FPS - 1e-9))
    KIND = classify(tl, wt)

    def F(seg, lf):  # an animator's local frame in a segment -> episode seconds
        return (SEG[seg] + lf) / FPS

    mx = Mixer(total)
    mx.keep = []
    # ------------------------------------------------ voices
    lines, voice_residual, voice_pad = place_voices(mx, man)
    mx.set_duck()
    words = [(w['start'], w['end'], w['w'], l['beat']) for l in wt for w in l['words']]

    def next_word(t):  # the next spoken word's onset after t
        return min(s for s, e, w, b in words if s > t + 1e-6)

    def ev(eid, x, **kw):  # a sync cue, exactly on its timeline event (fx stem)
        assert KIND[eid] == 'cue', f'{eid}: classed {KIND[eid]}'
        return mx.place('fx', EV[eid], x, kw.pop('name', eid), event=eid, anchor=f'event {eid}', **kw)

    music_marks = {}  # music changes on events: event -> (cue, what, time)
    black, scare = EV['black'], EV['scare-peak']
    t_home = (SEG['S07'] + SEGN['S07'] - 1) / FPS  # the front door's latch home: S07's last frame (door-shut's sound)
    t_door, t_tv, t_so = EV['door-open'], EV['cut-tv'], EV['cut-so']
    bell = t_door + BELL_AT

    # ------------------------------------------------ frame 1: the bulb's buzz (one cue, 0 -> the latch)
    t_gone = t_home - BUZZ_GONE_BEFORE_LATCH  # the buzz is gone as the door meets the frame, just before the latch
    tb_ = t_(n_(t_gone))
    raise_, dim, shut = EV['raise'], EV['dim'], EV['door-shut']
    pitch = (1 + BUZZ['raise_pitch'] * sd.smoothstep((tb_ - raise_) / 0.6)) * \
            ((1 + BUZZ['raise_pitch'] + BUZZ['dim_pitch']) / (1 + BUZZ['raise_pitch'])) ** sd.smoothstep((tb_ - dim) / 1.0)
    buzz = sfx.bulb_buzz(sfx.BUZZ_F0 * pitch)
    g = (BUZZ['rms'] + seg_curve(tl, tb_, BUZZ_PERSP) + BUZZ['raise'] * sd.smoothstep((tb_ - raise_) / 0.6)
         + BUZZ['dim'] * sd.smoothstep((tb_ - dim) / 1.0))
    door_g = np.where(tb_ < shut, 1.0, 0.5 + 0.5 * np.cos(np.pi * np.clip((tb_ - shut) / (t_gone - shut), 0, 1)))
    buzz = buzz * undb(g) * door_g * sfx.raised(tb_, 0.002)
    ev('frame1', buzz, name='bulb buzz', duck=BUZZ['duck'],
       note=f"A3, frame 1's sound: the thin buzz of the old flashlight bulb (a loose filament on weak batteries: harmonics of "
            f"{sfx.BUZZ_F0:.0f} Hz high-passed at 600 Hz, formants near 2.8 and 5 kHz, a faint filament hiss, the contact's "
            f"flutter): no sub-bass, nothing under the hook line; {BUZZ['rms']:.0f} dBFS RMS, from sample 0 through a 2 ms ramp "
            f"(the loop's hard cut from 'Brody.'). Its level follows each shot (dB: {BUZZ_PERSP}, {PERSP_RAMP * 1000:.0f} ms "
            f"steps on the cuts); it rises {BUZZ['raise']:.0f} dB and {BUZZ['raise_pitch'] * 100:.0f}% in pitch with the light "
            f"on 'raise' (0.6 s); it sags {abs(BUZZ['dim_pitch']) * 100:.0f}% in pitch and {abs(BUZZ['dim']):.0f} dB as the bulb "
            f"dims ('dim', over 1.0 s) and holds lower; in the corridor it is the flashlight left on the TV, heard through the "
            f"open front door, fading as the door shuts and gone as the door meets the frame ({t_gone:.4f} s, "
            f"{BUZZ_GONE_BEFORE_LATCH * 1000:.0f} ms before the latch clicks home on S07's last frame: it ends there through its own "
            f"fade, no hard cut); ducked {BUZZ['duck']:.0f} dB under the voices")

    # ------------------------------------------------ the air: apartment -> corridor -> laundromat, cut dead on the black
    n_room = n_(black + PAST)
    tr = t_(n_room)
    apt = unit(sd.room_tone(black + PAST, 'ep04-apartment-air')) * undb(ROOM['apartment'])
    cor = unit(sfx.corridor_air(black + PAST)) * undb(ROOM['corridor'])
    lau = unit(sfx.bright_air(black + PAST)) * undb(ROOM['laundromat'])
    c1, c2 = EV['cut-one'], t_door
    p1 = np.clip((tr - c1) / PERSP_RAMP, 0, 1)
    p2 = np.clip((tr - c2) / PERSP_RAMP, 0, 1)
    room = (apt * np.cos(p1 * np.pi / 2)[:, None] + cor * (np.sin(p1 * np.pi / 2) * np.cos(p2 * np.pi / 2))[:, None]
            + lau * np.sin(p2 * np.pi / 2)[:, None])
    mx.place('fx', 0.0, room, 'room tone', duck=1.5, end=black,
             anchor='0.0 -> event black (stops dead, 8 ms); 30 ms crossfades on the cuts cut-one and door-open',
             note=f"the air: the apartment at night ({ROOM['apartment']} dBFS RMS: VIDEO_RULES' quiet room), the building "
                  f"corridor's hollower air from the cut to S07 ({ROOM['corridor']}), the laundromat's brighter air (tile and "
                  f"glass) from the door ({ROOM['laundromat']}); cut dead on the black (8 ms) with every other sound")

    # ------------------------------------------------ B01-B04: Brody's slides, Milo's socks
    ev('flinch', sfx.pan_bal(sfx.slide_drag(0.3, 'ep04-flinch'), BRODY_PAN), peak=-22, duck=6, duck_after=0.06,
       note="frame 0: Brody's rubber slide scuffing the boards as he flinches and turns (the sole breaking free on the frame, "
            "a rubbery stick-slip easing out over 0.3 s); frame left with him; under 'Brody' from 60 ms it ducks 6 dB")
    ev('shadow-creep', sfx.pan_bal(sfx.slide_drag(0.9, 'ep04-shadow-creep', rate=(25, 60), squeal_hz=1100, slow=True), BRODY_PAN),
       peak=-26, duck=6, duck_after=0.25,
       note="B02: a slow scuff of his slide on the cut (0.9 s, slower and softer), under the buzz; ducked 6 dB under the line "
            "from 0.25 s (the line starts 0.3 s after the cut)")
    ev('raise', sfx.sock_squeak(0.3, 'ep04-raise-squeak', f0=1450.0), peak=-27, duck=6, duck_after=0.015, duck_env=mx.fast_duck,
       note="B03: Milo's white socks squeaking on the boards as he pushes up onto his toes (cotton on varnished boards in "
            "stick-slip, a thin squeal rising as the weight comes on); 'So' starts 19 ms after it: from 15 ms it ducks 6 dB "
            "(fast duck); the bulb buzz rises with the light from here (frame1's cue)")
    sets = [((lf - (EV['side-on'] * FPS - SEG['S04'])) / FPS, w) for lf, w in zip(S04_SETS, (0.85, 0.7))]
    ev('side-on', sfx.pan_bal(sfx.brody_turn_scuff(0.3, 'ep04-side-on', sets=sets), BRODY_PAN), peak=-21, duck=6, duck_after=0.45,
       note=f"B04: Brody's slide scuff as the turn ends (the pivot's drag, 0.3 s) and the slide setting down twice (S04 f{S04_SETS[0]}, "
            f"f{S04_SETS[1]}: +{sets[0][0]:.3f} s, +{sets[1][0]:.3f} s), before 'Bro.'; frame left with him; no comic sound")
    ev('duck', sfx.pan_bal(sfx.brody_turn_scuff(0.16, 'ep04-duck', sets=[(0.0, 0.9)]), BRODY_PAN), peak=-22,
       note="B04: one scuff of his slide on the duck step, as 'room.' ends (S04 f62)")

    # ------------------------------------------------ B06-B07: the window, Brody's entrance
    far = sfx.fit(sfx.far_fluorescent_hum(t_tv + 0.06 - t_so), t_tv + 0.06 - t_so, 0.06)
    ev('cut-so', far, name='far fluorescent hum', rms=FAR_HUM, duck=3,
       note=f"B06: on the cut to the window, a faint far-off fluorescent hum from across the street (the laundromat's panels: "
            f"120 Hz and its harmonics, the ballasts' buzz, through the glass and the distance: 90 Hz-1.6 kHz), {FAR_HUM:.0f} "
            f"dBFS RMS, there on the cut; under B07; gone through a 60 ms fade on the cut to S05b (cut-tv: away from the window, "
            f"not a scripted stop)")
    ev('step-in', sfx.pan_bal(sfx.basket_creak(), BRODY_PAN), peak=-25, duck=8, duck_after=0.015, duck_env=mx.fast_duck,
       note="B07: the plastic laundry basket on Brody's hip creaking as he steps in (stick-slip of the plastic, 0.6-4.3 kHz, the "
            "clothes in it); on \"I'll\": from 15 ms it ducks 8 dB (fast duck); frame left with him")
    bp_ = sfx.boop()
    assert EV['boop'] + len(bp_) / SR < next_word(EV['boop']), 'the boop must be over before the next word'
    ev('boop', bp_, peak=-16, note="B07: a tiny comic 'boop' just after 'laundry' (520 -> 390 Hz, 0.16 s): it isn't in frame")

    # ------------------------------------------------ B08: prop, back off, pack, the corridor, the shut
    ev('prop-down', sfx.torch_set_down(), peak=-22, duck=6, duck_after=0.02,
       note="B08: the old flashlight's plastic base clicking down on the TV's plastic top (a hollow plastic knock, the barrel's "
            "click, the cells settling); inside the line (on 'we're'): peak -22 (was -17: 11.7 dB under the narrator's peak, "
            "E2 wants a hit under a spoken line 17 dB under), its tail ducks 6 dB from 20 ms")
    steps = [(F('S05b', lf) - EV['back-off'], w) for lf, w in zip(S05B_TOUCHDOWNS, (1.0, 0.9, 0.85, 0.8, 0.7, 0.62))]
    ev('back-off', sfx.back_off_steps(steps), peak=-24, duck=6, duck_after=0.05,
       note=f"B08: Milo backing away from the flashlight one soft step at a time: his weight shifting back on the event (a cotton "
            f"scuff, a board's tick), then a socked step on each foot contact (S05b f{', f'.join(f'{x:g}' for x in S05B_TOUCHDOWNS)}: "
            f"{', '.join(f'{EV['back-off'] + s:.3f}' for s, _ in steps)} s); ducked 6 dB under the line")
    mx.cues[-1]['hits_s'] = [round(EV['back-off'], 4)] + [round(EV['back-off'] + s, 4) for s, _ in steps]
    pk = sfx.pack_clatter()
    assert EV['pack'] + len(pk) / SR < next_word(EV['pack']), 'the clatter must be over before Twenty'
    ev('pack', sfx.pan_bal(pk, -0.4), peak=-23,
       note="B08: off frame, the two phones and their cables dropped into the plastic basket (two dull thumps on the clothes, the "
            "rim ticking, plugs clicking), distant (low-passed 5 kHz), left of frame; in the gap after 'gone.', over before 'Twenty'")
    ev('cut-one', sfx.latch_click('ep04-front-latch', slab_weight=0.4), peak=-15, duck=6, duck_after=0.02, duck_env=mx.fast_duck,
       note="B08: the front door's latch on the cut to the corridor (the door has just been opened: the brass tongue clicking out "
            "of the strike, the slab's knock); 'One' 29 ms after it: from 20 ms it ducks 6 dB (fast duck)")
    ev('door-shut', sfx.soft_shut(t_home - EV['door-shut']), peak=-16,
       note=f"B08: a soft, careful shut (no slam): the knob turning in Milo's hand on the event, the hinges' soft creak, the slab "
            f"meeting the stop softly, and the latch clicking home on S07's last frame ({t_home:.4f} s, f{round(t_home * FPS)}); "
            f"the bulb's buzz through the doorway fades with it")

    # ------------------------------------------------ B09: the laundromat door, its bell; the beds from here to the black
    strikes = [(BELL_AT, 1.0), (BELL_AT + 0.16, 0.55), (BELL_AT + 0.38, 0.3), (BELL_AT + 0.66, 0.14)]
    door = sd.lay((0, sfx.door_pull_open(), 0.55), (0, sfx.shop_bell(strikes), 1.0))
    ev('door-open', door, name='door-open (door + bell)', peak=-13, duck=6, duck_after=0.45,
       note=f"B09 frame 0: the laundromat's glass door pulled open (the handle's clink, the sweep coming free of the sill, the "
            f"closer's hiss) and the small brass bell on it rung by the swing: the clapper striking at +{BELL_AT} s (the "
            f"timeline: 'the bell at 0.05 s'), then three smaller strikes as the door swings (+0.21, +0.43, +0.71 s), ringing "
            f"out; the rising pulse stops dead on the bell; ducked 6 dB under 'One corner' from 0.45 s")
    beds_dur = black + PAST - t_door
    tt = t_(n_(beds_dur)) + t_door
    panels = unit(sfx.panel_hum(beds_dur)) * undb(PANELS)
    mx.place('fx', t_door, panels, "panels' hum", duck=2, end=black,
             anchor='event door-open (frame 0, on the cut) -> event black (stops dead, 8 ms)',
             note=f"B09-B16: the laundromat's ceiling of glowing panels, an even hum (120 Hz and its harmonics, 240 Hz the strongest, a "
                  f"faint ballast buzz, the faintest high whine), {PANELS:.0f} dBFS RMS, from the door to the black, where it is "
                  f"cut dead (8 ms: 'even the panels' hum'); ducked 2 dB under the voices")
    dry = unit(sfx.dryer_tumble(beds_dur, t_door))
    dg = seg_curve(tl, tt, {s: DRYER['seen'] for s in DRYER_SEEN}, DRYER['off'])
    dry = dry * undb(dg)[:, None]
    mx.place('fx', t_door, dry, 'dryer tumble', duck=3, end=black,
             anchor='event door-open (frame 0) -> event black (stops dead, 8 ms)',
             note=f"Part 4's signature sound: the one running dryer's steady tumble, one continuous take from the door to the black "
                  f"(q14: it never stops, not even under the voices; 'the dryer keeps tumbling under the voice' in B15): the motor's "
                  f"low hum, the drum's rumble, the blower's air and the clothes falling each turn (0.8 rev/s, in phase with the drum "
                  f"the animation turns from episode t 0), now and then a button ticking on the steel; {DRYER['off']} dBFS RMS off "
                  f"screen, {DRYER['seen']} where it is seen behind them (S11a/b/c, {PERSP_RAMP * 1000:.0f} ms steps on the cuts); "
                  f"ducked 3 dB under the voices; cut dead on the black (8 ms)")

    # ------------------------------------------------ B09-B10: the comedy (the last laughs)
    bl = sfx.bloop()
    assert EV['bloop'] + len(bl) / SR < EV['clock-spin'], 'the bloop must be over before the clock spin'
    ev('bloop', bl, peak=-16, note="B09: a small comic 'bloop' just after 'shadow' (a bubble sweeping 330 -> 980 Hz and a smaller "
                                    "one after it); the last comic sound but B10's phone sounds")
    t_stop = EV['clock-spin'] + 0.4
    assert abs(t_stop - EV['screen-1']) < 1e-3, 'the spin stops on the first phone buzz'
    ev('clock-spin', sfx.clock_spin(0.4 + PAST), peak=-21, end=t_stop,
       note=f"B10's lead: the corner clock spinning 6:03 -> 6:19 as a sound (a small mechanism's ratchet ticking faster, 25 -> 70 a "
            f"second, a light whirr climbing 600 Hz -> 1.4 kHz), from a sharp first tick on the frame; it stops dead at 0.4 s "
            f"({t_stop:.4f} s, 8 ms), on the first phone buzz")
    ev('screen-1', sfx.pan_bal(sfx.phone_buzz('ep04-buzz-brody', 170.0, dur=0.06), BRODY_PAN), peak=-22,
       note="B10: Brody's phone buzzing face-up on the folding table as its screen lights (a short 'bzt': the motor at 170 Hz "
            "knocking the phone on the table top, 60 ms), on the spin's stop; frame left with him")
    ev('screen-2', sfx.pan_bal(sfx.phone_buzz('ep04-buzz-milo', 196.0, dur=0.26), 0.1), peak=-22, duck=8, duck_after=0.045,
       duck_env=mx.fast_duck,
       note="B10: Milo's phone buzzing (196 Hz, 0.26 s) two frames later, before 'Your' (51 ms after it): from 45 ms it ducks 8 dB "
            "(fast duck)")
    dg_ = sfx.soft_ding()
    ev('ding', dg_, peak=-19, duck=6, duck_after=0.4,
       note=f"B10: a soft notification 'ding' just after 'delivered' (one G6 bell note, 3 ms attack); its ring ducks 6 dB from 0.4 s "
            f"(under 'Last', {next_word(EV['ding']) - EV['ding']:.2f} s after it)")
    for k in ('tap-1', 'tap-2'):
        ev(k, sfx.pan_bal(sfx.thumb_tap('ep04-' + k), BRODY_PAN), peak=-18 if k == 'tap-1' else -14,
           note=f"B10: Brody's thumb hitting the glass (Part 1's phone tap: the nail on the cover glass, the pad on the body; the "
                f"nail's bright 5-11 kHz edge; the phone knocking the table), on {'Forty' if k == 'tap-1' else 'more'}: an 80 ms "
                f"transient, not ducked" + ('' if k == 'tap-1' else "; 4 dB over the first: it lands on the loud onset of 'more' "
                                                                    "(at -18 it stood only 3.9 dB out of the line in any band)"))
    ch = sfx.order_chime()
    assert EV['chime'] + len(ch) / SR < next_word(EV['chime']), 'the chime must be over before the next line'
    ev('chime', ch, peak=-18, note="B10: a tiny 'order placed' chime just after 'here' (two glassy notes, E6 then B6, 70 ms apart): "
                                   "the last comic sound")

    # ------------------------------------------------ B12: one sock squeak
    sq = sfx.sock_squeak(0.2, 'ep04-tile-squeak', f0=1700.0, tile=True)
    assert EV['sock-squeak'] + len(sq) / SR < next_word(EV['sock-squeak']), 'the squeak must be over before In'
    ev('sock-squeak', sq, peak=-23,
       note="B12: one slow sock squeak on the laundromat's tile (Milo's white socks, no shoes: the bible; beats.json says "
            "'sneaker'), a brighter squeal than the boards', in the gap before 'In'")

    # ------------------------------------------------ B15-B16: Brody springs up, bangs out, walks past the light
    ev('cut-thats', sfx.pan_bal(sfx.table_skid(), BRODY_PAN), peak=-24, duck=8, duck_after=0.012, duck_env=mx.fast_duck,
       note="B15: the folding table's rubber-capped feet skidding on the tile as Brody springs off it (beats.json: 'Brody's chair "
            "scrapes': he sits on the table), on the cut on 'That's' (9 ms before it): high-passed at 1 kHz, over the voice's "
            "strongest band; from 12 ms it ducks 8 dB (fast duck); frame left with him")
    t_bang = EV['bang-open']
    s8 = [F('S08c', lf) - t_bang for lf in S08C_STEPS]
    assert abs(t_bang + s8[-1] - EV['foot-past-edge']) < 1e-3, "the last step is 'foot-past-edge'"
    rng_ = sd.seeded('ep04-bang-slaps')
    nst = len(s8) - 1
    slap_parts = [(s, sfx.flip_slap(rng_, 1.0 - 0.35 * k / nst, far=0.75 * k / nst), 0.32) for k, s in enumerate(s8[:-1])]
    bang = sd.lay((0, sfx.push_bar_bang(), 1.0), (0, sfx.shop_bell([(BELL_AT, 1.0), (BELL_AT + 0.09, 0.8), (BELL_AT + 0.2, 0.6),
                                                                      (BELL_AT + 0.34, 0.45), (BELL_AT + 0.55, 0.25)]), 0.42),
                  *slap_parts)
    ev('bang-open', bang, name='bang-open (push bar + bell + slaps)', peak=-9, duck=8, duck_after=0.25,
       note=f"B16 frame 0: Brody hitting the glass door's push bar with both hands (a hard steel clack, the latch bolt snapping back, "
            f"the aluminium leaf and its glass jolting, saturated together; the leaf swinging out), the same brass bell rung hard at "
            f"+{BELL_AT} s and jangling as the door flies open, then his slides slapping the sidewalk, one slap on each foot "
            f"contact (S08c f{', f'.join(str(x) for x in S08C_STEPS[:-1])}), quieter and duller as he walks away and the door "
            f"swings back between (low-passed 7 -> 4.4 kHz); ducked 8 dB under the lines from 0.25 s")
    mx.cues[-1]['hits_s'] = [round(t_bang, 4), round(t_bang + BELL_AT, 4)] + [round(t_bang + s, 4) for s in s8[:-1]]
    ev('rule6-strip', sfx.strip_slide('rule-strip-6', 0.24), peak=-20,
       note="B16: a paper rustle as the rule 6 strip slides in (Part 2's strip slide, seeded 'rule-strip-6', 0.24 s), with the push bar")
    ev('arm-in', sfx.sleeve_swish(), peak=-22, duck=6, duck_after=0.012, duck_env=mx.fast_duck,
       note="B16: Milo's sleeve whipping into frame for the door, one second late (a cloth swish sweeping 1.4 -> 5 kHz, high-passed "
            "1.1 kHz), on 'walk': from 12 ms it ducks 6 dB (fast duck)")
    ev('foot-past-edge', sfx.flip_slap(sd.seeded('ep04-last-slap'), 1.0, far=0.6), peak=-17, end=black,
       note=f"B16: his last slide slap, on the frame his front foot crosses the light's edge (S08c f{S08C_STEPS[-1]}), 33 ms before "
            f"the black: cut dead there with everything else (8 ms)")

    # ------------------------------------------------ B17-B18
    L_ = sfx.SCARE_LAYERS
    ev('scare-peak', sfx.scare_hit(), peak=SCARE_PEAK, duck=SCARE_DUCK, duck_after=SCARE_DUCK_AFTER,
       note=f"THE SCARE PEAK, frame 1 of B17 after the second of black: a hard hit with sub-bass, the cut's hit (nothing in frame "
            f"makes it: the monster is never heard moving): a very hard contact, a heavy metallic body (weight {L_['body']}) with a "
            f"metal ring over it (0.6-7.8 kHz, up to 0.22 s: its loudness on a phone, {L_['metal']}), a low-mid thock ({L_['thock']}), small rattling bounces ({L_['rattle']}), the 186/231/287 Hz ring for phone speakers "
            f"({L_['ring']}), saturated together (tanh {L_['drive']}), plus a sub drop 64 -> 31 Hz ringing ~1 s ({L_['sub']}); "
            f"dry and close, {SCARE_PEAK} dBFS before the master, on the peak-shake frame; the loudest sound in the episode "
            f"(checked: big_hits, check_sound, sound_listen); its tail ducks {SCARE_DUCK:.0f} dB under 'One' from "
            f"{SCARE_DUCK_AFTER} s")
    settle = sfx.door_settle(3.9)
    ev('door-settles', sfx.pan_bal(settle, -0.35), peak=-22, duck=6, duck_after=0.3,
       note="B17: the glass door's slow creak as it settles shut (at frame left), under the lines: the pivot and closer creaking "
            "with the door's speed (0.35 e^(-1.2t) cos^2(2.2t), the timeline's state), the weatherstrip meeting the jamb softly "
            "each time it swings back (0.71, 2.14, 3.57 s), over by 3.9 s; ducked 6 dB under the lines; then silence (no dryer "
            "after the black)")
    FL = sfx.FREEZE_LAYERS
    ev('freeze', sfx.freeze_hit(), peak=FREEZE_PEAK, duck=8, duck_after=0.25,
       note=f"B18: the freeze stinger (the series' freeze sound: Part 2's function and seed with Part 3's approved layers, boom "
            f"{FL['boom']}, body {FL['body']}, crack {FL['crack']}, stab {FL['stab']}, drive {FL['drive']:g}): a 0.5 s dry hit with "
            f"a short tail on the freeze frame, {FREEZE_PEAK} dBFS, under the scare by true peak and loudness; then the CTA over "
            f"silence, no music")

    # ------------------------------------------------ music: the drone (B01-B05), crossfading into the cold tone on the window
    d = sfx.night_drone(t_so + XFADE + PAST)
    thin_d = minphase(d, hp(110, 4))  # the drone without its sub: under the hook line (A3: no sub-bass under it)
    thin_d = thin_d * np.sqrt(np.mean(d ** 2) / np.mean(thin_d ** 2))
    tt = t_(len(d))
    m0, m1 = lines_of(lines, 'B01')
    ks = np.interp(tt, [0, m0 - 0.35, m0 - 0.05, m1 + 0.1, m1 + 1.1, t_so + 5], [0, 0, 1, 1, 0, 0])  # 1 = sub thinned out
    d = d * np.cos(ks * np.pi / 2)[:, None] + thin_d * np.sin(ks * np.pi / 2)[:, None]
    b4a, b4b = lines_of(lines, 'B04')
    bd = DRONE['bed']
    g = np.interp(tt, [0, m0 - 0.35, m0 - 0.05, m1 + 0.1, m1 + 0.6, b4a - 0.4, b4a, b4b, b4b + 0.4, t_so + 5],
                  [bd, bd, bd + DRONE['milo'], bd + DRONE['milo'], bd, bd, bd + DRONE['dip'], bd + DRONE['dip'], bd, bd])
    xo = np.clip((tt - t_so) / XFADE, 0, 1)
    bed_drone = fades(d * (undb(g) * np.cos(xo * np.pi / 2))[:, None], a=0.25)
    mx.place('music', 0.0, bed_drone, 'night drone', duck=10,
             anchor='0.0 (frame 1, a 0.25 s fade-in) -> event cut-so (1 s equal-power crossfade into the cold tone)',
             note=f"a very low dark drone (original: G1 root, fifth, minor tenth, octave, dark saws under a breathing low-pass) from "
                  f"frame 1 at {bd} dBFS RMS; under the hook line its sub is thinned out (below 110 Hz, 4th order: no sub-bass under "
                  f"it, back over 1 s; dips {-DRONE['dip']:.0f} dB under B04's lines ('the drone "
                  f"dips under the line'); a 1 s equal-power crossfade into the thin cold tone on the window's cut (cut-so); ducked "
                  f"10 dB under the voices, then held 15-20 dB under every line")
    # the slow low pulse (B02-B06): its 10th beat on 'hand', easing after it
    t_c, t_hand = EV['cut-close'], EV['shadow-below']
    db_ = (t_hand - t_c) / 9
    pb = [t_c + k * db_ for k in range(10)]
    tb = t_hand + 1.0
    while tb < B['B07']['start'] - 0.3:
        pb.append(tb)
        tb += 1.0
    rel = [x - t_c for x in pb]
    run = sfx.pulse_run(rel, rel[-1] + 0.6, 'ep04-pulse-a')
    run = run / np.sqrt(np.mean(run[:n_(t_hand - t_c)] ** 2))
    tp_ = t_(len(run)) + t_c
    run = run * undb(np.interp(tp_, [t_c, t_hand + 0.3, t_hand + 0.9, tp_[-1] + 1], [PULSE_A, PULSE_A, PULSE_A - 3, PULSE_A - 3]))[:, None]
    mx.place('music', t_c, run, 'low pulse', duck=10,
             anchor=f"event cut-close (B02's start: the first beat) -> its last beat's decay ({pb[-1]:.3f} s, B06's end)",
             note=f"a slow low pulse (Part 1's soft pulse: a muted low A) from B02's first frame ('a slow low pulse starts'), one beat "
                  f"every {db_:.4f} s so that its 10th lands on 'hand' ({t_hand:.3f} s: shadow-below), {PULSE_A:.0f} dBFS RMS; it eases "
                  f"on 'hand' (one beat a second, 3 dB down) through B05-B06 ('The low pulse'; 'The pulse; a thin cold tone') and its "
                  f"last beat ({pb[-1]:.3f} s) rings out before B07 ('The thin tone'); ducked 10 dB under the voices")
    music_marks['shadow-below'] = {'cue': 'low pulse', 'what': "beat 10 on 'hand', then 1.0 s apart and 3 dB down",
                                   't': round(t_hand, 4), 'beats_s': [round(x, 4) for x in pb]}
    # the thin cold tone (B06-B07)
    cold = sfx.thin_cold_tone(t_tv + XFADE - t_so + PAST)
    tt = t_(len(cold)) + t_so
    amp = np.sin(np.clip((tt - t_so) / XFADE, 0, 1) * np.pi / 2) * np.cos(np.clip((tt - t_tv) / XFADE, 0, 1) * np.pi / 2)
    mx.place('music', t_so, cold * (undb(COLD) * amp)[:, None], 'thin cold tone', duck=10,
             anchor='event cut-so (1 s crossfade in from the drone) -> event cut-tv (1 s crossfade out under the rising pulse)',
             note=f"B06 on the window -> B07: a thin cold tone (E1's creeping dread: two high sines a hair apart, 1318 Hz and 7 cents "
                  f"over, beating slowly, a soft vibrato, a faint cold air), {COLD:.0f} dBFS RMS; no melody; out over 1 s from B08's "
                  f"start; ducked 10 dB under the voices, then held 15-20 dB under every line")
    # the rising pulse (B08): beats on B08's first frame and on the door, cut dead on the bell
    nI = 9
    iv = np.linspace(0.75, 0.5, nI)
    iv = iv * (t_door - t_tv) / iv.sum()
    pbb = [t_tv] + list(t_tv + np.cumsum(iv))
    assert abs(pbb[-1] - t_door) < 1e-6
    runb = sfx.pulse_run([x - t_tv for x in pbb], bell - t_tv + PAST, 'ep04-pulse-b')
    runb = runb / np.sqrt(np.mean(runb[:n_(t_door - t_tv)] ** 2))
    tp_ = t_(len(runb)) + t_tv
    runb = runb * undb(np.interp(tp_, [t_tv, t_door], list(PULSE_B)))[:, None]
    mx.place('music', t_tv, runb, 'low pulse (rising)', duck=10, end=bell,
             anchor=f"event cut-tv (B08's first frame: the first beat) -> the bell (door-open + {BELL_AT} s): stops dead, 8 ms",
             note=f"B08: 'The low pulse, rising': its beats closing up from 0.75 to 0.5 s apart and its level rising {PULSE_B[0]:.0f} "
                  f"-> {PULSE_B[1]:.0f} dBFS RMS, from B08's first frame to its last beat, on the cut to the laundromat door "
                  f"({t_door:.4f} s), which is cut dead 50 ms in, on the bell ({bell:.4f} s, 8 ms: MUSIC HARD CUT 1, 'the pulse stops "
                  f"on the bell'); ducked 10 dB under the voices")
    music_marks['door-open'] = {'cue': 'low pulse (rising)', 'what': 'cut dead on the bell (door-open + 0.05 s)', 't': round(bell, 4),
                                'beats_s': [round(x, 4) for x in pbb]}
    # the thin bright room tone (B09-B11), cut dead on 'dark'
    t_b0, t_dark = bell + BRIGHT_AFTER_BELL, EV['window-dark']
    br = fades(sfx.bright_tone(t_dark - t_b0 + PAST) * undb(BRIGHT), a=0.6)
    mx.place('music', t_b0, br, 'bright room tone', duck=12, end=t_dark,
             anchor=f"the bell + {BRIGHT_AFTER_BELL} s (0.6 s fade-in) -> event window-dark ('dark': stops dead, 8 ms)",
             note=f"B09-B11: 'a thin bright room tone': the laundromat's flat white light as a sound (soft high sines on E5, B5, E6 "
                  f"and G#6, each shimmering slowly; no melody), {BRIGHT:.0f} dBFS RMS, fading in just after the bell; cut dead on "
                  f"'dark' ({t_dark:.3f} s, 8 ms: MUSIC HARD CUT 2); ducked 12 dB under the voices, then held 15-20 dB under every line")
    music_marks['window-dark'] = {'cue': 'bright room tone', 'what': "cut dead on 'dark'", 't': round(t_dark, 4)}
    # the very low pulse (B11-B14) and the rising note (B13-B14), cut dead at B15's start
    t_free, t_cut = EV['free'], EV['empty-strip']
    lb = list(np.arange(0, t_cut - t_free + 0.4, LOW_PULSE_BEAT))
    vlp = sfx.very_low_pulse(lb, t_cut - t_free + PAST) * undb(LOW_PULSE)
    mx.place('music', t_free, vlp, 'very low pulse', duck=10, end=t_cut,
             anchor="event free (\"It's\": its first beat) -> event empty-strip (B15's start: stops dead, 8 ms)",
             note=f"B11-B14: 'a very low pulse starts under It's free': a low F#1 with its harmonics to ~400 Hz, swelling on each beat "
                  f"({LOW_PULSE_BEAT} s apart, the first on \"It's\") and sagging to a floor 10 dB down between (it never stops, so every "
                  f"line has the bed under it), {LOW_PULSE:.0f} dBFS RMS; cut dead at B15's start ({t_cut:.4f} s, 8 ms: MUSIC HARD CUT "
                  f"3, 'the pulse cuts at the beat's start'); ducked 10 dB under the voices, then held 15-20 dB under every line")
    music_marks['free'] = {'cue': 'very low pulse', 'what': "its first beat on \"It's\"", 't': round(t_free, 4)}
    t_idea, t_back = EV['idea-note'], EV['lights-back']
    note_x, note_f = sfx.rising_note(t_cut - t_idea + PAST, t_back - t_idea)
    mx.place('music', t_idea, note_x * undb(NOTE), 'rising note', duck=10, end=t_cut,
             anchor="event idea-note ('again': a 12 ms attack) -> event empty-strip (stops dead, 8 ms); resolves on event lights-back",
             note=f"B13-B14: 'the low pulse's one rising note under again (the idea)': a soft tone starting on 'again' on F#3 "
                  f"({sfx.RISE[0]:.0f} Hz), rising a fourth to B3 ({sfx.RISE[1]:.0f} Hz) over 0.7 s and held (the plan), stepping down "
                  f"a semitone to A#3 ({sfx.RISE[2]:.0f} Hz, the major third over the F# pulse) on 'back' ({t_back:.3f} s: lights-back, "
                  f"over 0.12 s); {NOTE:.0f} dBFS RMS; cut dead with the pulse at B15's start; ducked 10 dB under the voices")
    music_marks['idea-note'] = {'cue': 'rising note', 'what': "starts on 'again' (F#3)", 't': round(t_idea, 4)}
    music_marks['lights-back'] = {'cue': 'rising note', 'what': "resolves B3 -> A#3 on 'back'", 't': round(t_back, 4),
                                  'hz_before': sfx.RISE[1], 'hz_after': sfx.RISE[2]}
    music_marks['empty-strip'] = {'cue': 'very low pulse, rising note', 'what': "cut dead at B15's start", 't': round(t_cut, 4)}

    # ------------------------------------------------ the black: every sound cut dead, 1.0 s of total digital silence
    mx.mute(black, scare, ['fx', 'music'])
    spans = [(Lx['t'], Lx['t1']) for Lx in lines]
    duck_report = sd.duck_music_to_target(mx, None, spans=spans, exact=True)

    # ------------------------------------------------ the end: hard cut to digital silence (8 ms) for the loop
    for b in sd.STEMS:
        mx.bus[b][-n_(HARD_CUT_FADE):] *= np.linspace(1, 0, n_(HARD_CUT_FADE))[:, None]
        mx.bus[b][-1] = 0.0

    # ------------------------------------------------ every cue event's sound is placed on it (and only those)
    placed = {}
    for c in mx.cues:
        if c['event']:
            placed.setdefault(c['event'], []).append(c)
    errors = []
    for e in tl['events']:
        eid, kd = e['id'], KIND[e['id']]
        if kd != 'cue':
            if eid in placed:
                errors.append(f"{eid}: classed {kd} but a cue is placed on it")
            if kd == 'offset' and not any(abs(c['end'] - e['t']) < 1e-3 and c['hard_end'] for c in mx.cues):
                errors.append(f'{eid}: nothing stops on it')
        elif eid not in placed:
            errors.append(f"{eid}: no cue for {e['sound']!r}")
        elif any(abs(c['t'] - e['t']) > 0.0005 for c in placed[eid]):
            errors.append(f'{eid}: a cue is off its event')
    for eid in list(MUSIC_EVENTS) + list(VOICE_MUSIC) + ['door-open']:
        if eid not in music_marks:
            errors.append(f'{eid}: its music change is not placed')
    if errors:
        raise SystemExit('sound: ' + '; '.join(errors))

    mix = sum(mx.bus[b] for b in sd.STEMS)
    sd.audibility(mx, mono(mix))
    master_mix, stats = master(mix, EV)
    return dict(mx=mx, master=master_mix, stats=stats, lines=lines, EV=EV, B=B, tl=tl, man=man, wt=wt, total=total, KIND=KIND,
                duck_report=duck_report, voice_residual=voice_residual, voice_pad=voice_pad, music_marks=music_marks,
                t_home=t_home, bell=bell, note_f=note_f)


def master(mix, EV):
    """sound_design.master (gain to -14.0 LUFS integrated, then the 4x oversampled true-peak limiter, repeated until the
    loudness is on target) with a ceiling curve: REST_CEILING everywhere, stepping up to WAV_CEILING for the scare
    alone. It steps up 0.3-0.4 s into B16's digital silence (the mix is exact zero there, so the step changes nothing)
    and back down over 60 ms from SCARE_CEIL_HOLD after the scare (its ring is ducked 10 dB by then; 'One' starts at
    +0.82 s). Done as y = c * limit(x / c) with c the ceiling curve as a gain: where the limiter does nothing, y == x
    exactly, and where it works its gain is the gain reduction on x."""
    n = len(mix)
    t = np.arange(n) / SR
    a0, b0 = EV['black'] + 0.3, EV['scare-peak'] + SCARE_CEIL_HOLD
    up = np.clip((t - a0) / 0.1, 0, 1) * np.clip((b0 + 0.06 - t) / 0.06, 0, 1)
    assert EV['black'] + 0.4 < EV['scare-peak'], 'the ceiling must step up inside the B16 silence'
    rest = float(undb(REST_CEILING - WAV_CEILING))
    c = (rest + (1 - rest) * up)[:, None]
    target = sd.LUFS_TARGET
    g = target - sd.ebur128(mix)['I']
    for _ in range(6):
        y, gr = sd.true_peak_limit(mix * undb(g) / c, WAV_CEILING)
        y = y * c
        m = sd.ebur128(y)
        if abs(m['I'] - target) < 0.02:
            break
        g += target - m['I']
    return y, {'gain_db': round(float(g), 2), 'limiter_max_gr_db': round(-gr, 2), 'ceiling_dbtp': WAV_CEILING,
               'rest_ceiling_dbtp': REST_CEILING,
               'ceiling_curve': f'{REST_CEILING} dBTP everywhere; {WAV_CEILING} dBTP from {a0 + 0.1:.4f} s (inside the B16 silence) to '
                                f'{b0:.4f} s (the scare + {SCARE_CEIL_HOLD} s), ramps 0.1 s up / 0.06 s down', **m}


# ============================================================================ reports
def hard_cuts(R):
    """Every scripted dead stop (a cue cut on its end, through an 8 ms fade) and the file's end: time, frame, what
    stops, the stem, the fade length as built, and on the stem the level in the 10 ms before and after (the stopped
    stem alone)."""
    mx, total, EV = R['mx'], R['total'], R['EV']
    rows = {}
    for c in mx.cues:
        if c['hard_end']:
            rows.setdefault((round(c['end'], 4), c['stem']), []).append(c['id'])
    named = {round(R['bell'], 4): "the bell (door-open + 0.05 s)", round(EV['window-dark'], 4): "window-dark ('dark')",
             round(EV['empty-strip'], 4): "empty-strip (B15's start)", round(EV['black'], 4): 'black',
             round(EV['screen-1'], 4): 'clock-spin + 0.4 s (screen-1)'}
    out = []
    for (t, stem), ids in sorted(rows.items()):
        x = mono(mx.bus[stem])
        i = n_(t)
        out.append({'t': t, 'frame': round(t * FPS, 2), 'event': named.get(t), 'stem': stem, 'stops': ids, 'fade_ms': HARD_CUT_FADE * 1000,
                    'music': stem == 'music', 'rms_10ms_before_db': round(rms_db(x[i - n_(0.010):i]), 1),
                    'rms_10ms_after_db': round(rms_db(x[i:i + n_(0.010)]), 1)})
    for stem in sd.STEMS:
        x = mono(mx.bus[stem])
        out.append({'t': round(total, 4), 'frame': round(total * FPS, 2), 'event': 'end of file', 'stem': stem, 'stops': ['end of file'],
                    'fade_ms': HARD_CUT_FADE * 1000, 'music': stem == 'music', 'rms_10ms_before_db': round(rms_db(x[-n_(0.010):]), 1),
                    'last_sample': float(np.abs(mx.bus[stem][-1]).max())})
    return out


def per_line(R):
    """Per voice line (over the clip, mean power): the voice, the music as built before any ducking and as mixed, the
    ducking depth (bed - mixed), the music and the effects under the voice."""
    mx = R['mx']
    bed = mono(mx.bed)
    v, mu, fx = mono(mx.bus['voice']), mono(mx.bus['music']), mono(mx.bus['fx'])
    out = []
    for L in R['lines']:
        i0, i1 = L['i0'], L['i0'] + len(L['y'])
        pv = rms_db(v[i0:i1])
        b, m, f = rms_db(bed[i0:i1]), rms_db(mu[i0:i1]), rms_db(fx[i0:i1])
        out.append({'line': L['name'], 'text': L['m']['text'], 't0': round(L['t'], 4), 't1': round(L['t1'], 4), 'voice_rms_db': round(pv, 1),
                    'music_bed_rms_db': round(b, 1) if b > -200 else None, 'music_rms_db': round(m, 1) if m > -200 else None,
                    'duck_depth_db': round(b - m, 1) if b > -200 and m > -200 else None,
                    'music_under_voice_db': round(pv - m, 1) if m > -200 else None,
                    'fx_under_voice_db': round(pv - f, 1) if f > -200 else None})
    return out


HIT_IDS = ('flinch', 'side-on', 'boop', 'prop-down', 'cut-one', 'door-shut', 'door-open (door + bell)', 'bloop', 'clock-spin',
           'ding', 'tap-1', 'tap-2', 'chime', 'cut-thats', 'bang-open (push bar + bell + slaps)', 'foot-past-edge', 'scare-peak', 'freeze')


def big_hits(R):
    """The hits, each as placed (its own audio, ducked as mixed), before the master: peak, true peak and max momentary
    loudness, full range and through a 250 Hz high-pass (the phone test). The scare must top every other hit;
    check_sound.py tests it against every voice line after the master, src/sound_listen.py on the master against
    every hit and line."""
    mx = R['mx']
    rows = {}
    for (name, bus, i0, y), c in zip(mx.keep, mx.cues):
        if bus == 'fx' and name in HIT_IDS:
            yy = (y if y.ndim == 2 else sd.stereo(y))[:n_(2.0)]
            h = minphase(yy, hp(250, 4))
            rows[name] = {'t': round(i0 / SR, 4), 'peak_dbfs': round(peak_db(yy), 2),
                          'true_peak_dbtp': round(20 * np.log10(sd.oversampled_peak(yy).max() + 1e-12), 2),
                          'momentary_max_lufs': round(momentary_max(yy), 2), 'hp250_peak_dbfs': round(peak_db(h), 2),
                          'hp250_momentary_max_lufs': round(momentary_max(yy, 250), 2)}
    sc = rows['scare-peak']
    cols = ('true_peak_dbtp', 'momentary_max_lufs', 'hp250_peak_dbfs', 'hp250_momentary_max_lufs')
    wins = {col: all(sc[col] > v[col] for k, v in rows.items() if k != 'scare-peak') for col in cols}
    nxt = {col: max(((k, v[col]) for k, v in rows.items() if k != 'scare-peak'), key=lambda kv: kv[1]) for col in cols}
    return {'rows': rows, 'scare_tops_every_other_hit': wins,
            'next_loudest': {col: {'hit': k, 'value': v, 'scare': sc[col], 'margin_db': round(sc[col] - v, 2)} for col, (k, v) in nxt.items()},
            'note': 'each cue as placed (dry, ducked as mixed), before the master gain'}


def momentary_max(x, hpf=None):
    """Max momentary loudness (BS.1770, 400 ms, ffmpeg ebur128) of a stereo cue in 0.5 s of silence each side,
    optionally through a 4th-order high-pass (the phone test: 250 Hz)."""
    import re
    x = np.asarray(x, float)
    x = x if x.ndim == 2 else np.stack([x, x], 1)
    if hpf:
        x = minphase(x, hp(hpf, 4))
    z = np.concatenate([np.zeros((n_(0.5), 2)), x, np.zeros((n_(0.5), 2))])
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-threads', '2', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
                        'ebur128=framelog=info', '-f', 'null', '-'], input=z.astype(np.float32).tobytes(), capture_output=True, check=True)
    ms = [float(v) for v in re.findall(r'\bM:\s*(-?[\d.]+)', p.stderr.decode())]
    return max(ms) if ms else None


def silences(R):
    """The scripted silences, on the stems as built: B16 (every sound cut dead on the black; the whole mix exact digital
    silence for 1.0 s to the scare peak), B17 (after the door settles, silence under the lines: fx and music exact zero
    to the freeze) and B18 (the CTA over silence after the stinger). Returns the windows check_sound.py tests (with what
    each window's ends are: an event id or a time) and the measurements, with the exact-zero run of the mastered mix
    around the black."""
    mx, EV, lines, total = R['mx'], R['EV'], R['lines'], R['total']
    end_of = {}
    for c in mx.cues:
        if c['event'] in ('scare-peak', 'door-settles', 'freeze'):
            end_of[c['event']] = c['end']
    after_scare = max(end_of['scare-peak'], end_of['door-settles'])
    fx_mu = mono(mx.bus['fx']) + mono(mx.bus['music'])
    v = mono(mx.bus['voice'])
    master = R['master']
    out = []
    for name, s0, s1, need, start_ref, end_ref in (
            ("B16: every sound cut dead on the black (8 ms), even the panels' hum and the dryer: total digital silence to the "
             "scare peak (the script: 1.0 s)", EV['black'], EV['scare-peak'], B16_SILENCE_MIN, 'black', 'scare-peak'),
            ("B17: after the scare's ring and the door's creak, silence under the lines (fx and music exact zero to the freeze)",
             after_scare, EV['freeze'], 0.0, round(after_scare, 4), 'freeze'),
            ("B18: the CTA over silence after the freeze stinger (fx and music exact zero to the end)",
             end_of['freeze'], total, 0.0, round(end_of['freeze'], 4), round(total, 4))):
        i0, i1 = n_(s0), min(n_(s1), mx.n)
        z = np.all(master == 0.0, axis=1)
        zero_run = None
        if need:
            k0, k1 = i0 + 1, i0 + 1
            while k0 > 0 and z[k0 - 1]:
                k0 -= 1
            while k1 < len(z) and z[k1]:
                k1 += 1
            zero_run = {'from_s': round(k0 / SR, 6), 'to_s': round(k1 / SR, 6), 'samples': int(k1 - k0), 'seconds': round((k1 - k0) / SR, 5),
                        'from_sample': int(k0), 'to_sample': int(k1)}
        vv = [L for L in lines if L['t'] < s1 and L['t1'] > s0]
        out.append({'name': name, 'start_s': round(s0, 4), 'end_s': round(s1, 4), 'stems_silent_s': round(s1 - s0, 4),
                    'fx_music_max': float(np.abs(fx_mu[i0:i1]).max()), 'voice_lines_inside': [L['name'] for L in vv],
                    'voice_max_inside': float(np.abs(v[i0:i1]).max()) if i1 > i0 else 0.0, 'mix_silent_min_s': need,
                    'master_exact_zero_run': zero_run, 'start_ref': start_ref, 'end_ref': end_ref})
    return out


def check_config(R, sil):
    """What check_sound.py needs to know about Part 4 v2 (derived from the timeline, the classes and this build)."""
    K = R['KIND']
    why = {}
    for k, v in K.items():
        if v == 'none':
            continue
        if v == 'carry':
            why[k] = 'carry: ' + CARRY_EVENTS[k]
        elif v == 'bed':
            why[k] = 'bed change: ' + BED_EVENTS[k]
        elif v == 'music':
            why[k] = 'music: ' + MUSIC_EVENTS[k]
        elif v == 'seam':
            why[k] = 'seam: ' + SEAM_EVENTS[k]
        elif v == 'picture':
            why[k] = ("(voice): a picture beat inside or between the lines with no word starting on it; no sound of its own "
                      "(the line plays on)")
    return {'episode': 'dont-open-the-door/ep04', 'story_version': STORY_VERSION,
            'written_by': 'src/sound.py (derived from edit/timeline.json, the event classes and the build)',
            'none_events': sorted(k for k, v in K.items() if v in ('none', 'carry', 'bed', 'music', 'seam', 'picture')),
            'none_events_why': why,
            'voice_events': sorted(k for k, v in K.items() if v in ('voice', 'voice-onset')),
            'voice_onset_events': sorted(k for k, v in K.items() if v == 'voice-onset'),
            'voice_music_events': VOICE_MUSIC,
            'offset_events': {k: list(v) for k, v in OFFSET_EVENTS.items()},
            'silence': [{'name': s['name'], 'start': s['start_ref'], 'end': s['end_ref'], 'mix_silent_min_s': s['mix_silent_min_s'],
                         'from': 'start'} for s in sil],
            'mp4_marks': ['flinch', 'door-open', 'bang-open', 'scare-peak', 'freeze'], 'tp_max_mp4': TP_MAX_MP4,
            'faint_beds': [],
            'music_under_voice_db': [15.0, 20.0],
            'hit_prefixes': ['scare', 'bang', 'freeze', 'black', 'door-open', 'cut-one', 'prop-down', 'clock-spin', 'foot', 'flinch'],
            'biggest_scare': 'scare-peak', 'stinger': 'freeze', 'stinger_margin_db': 1.0,
            'events_png': {'rows': 5, 'cuts': True}}


def main():
    R = build()
    mx = R['mx']
    sd.write(EP, R['master'], mx.bus, mx.cues, R['stats'])
    doc = json.loads((EP / 'edit' / 'sound_cues.json').read_text())
    hc, pl, hits, sil = hard_cuts(R), per_line(R), big_hits(R), silences(R)
    assert len(R['master']) == R['tl']['frames'] * SR // FPS == 3875200, 'the mix must be exactly the picture (3,875,200 samples)'
    K = R['KIND']
    doc.update({'episode': 'Don\'t Open The Door, Part 4 ("Never Dark"), story v2', 'story_version': STORY_VERSION,
                'built_by': 'series/dont-open-the-door/ep04/src/sound.py', 'what': 'locally synthesized sound, not AI output',
                'length_s': round(len(R['master']) / SR, 4), 'length_samples': int(len(R['master'])), 'faint_beds': [],
                'cue_count': {'fx_and_music': sum(1 for c in mx.cues if c['stem'] != 'voice'),
                              'on_timeline_events': sum(1 for c in mx.cues if c['event']),
                              'fx': sum(1 for c in mx.cues if c['stem'] == 'fx'), 'music': sum(1 for c in mx.cues if c['stem'] == 'music'),
                              'voice_clips': sum(1 for c in mx.cues if c['stem'] == 'voice')},
                'event_classes': {k: sorted(e for e, v in K.items() if v == k) for k in sorted(set(K.values()))},
                'music_marks': R['music_marks'],
                'hard_cuts': hc, 'music_hard_cuts': [r for r in hc if r['music'] and r['event'] != 'end of file'],
                'per_line': pl, 'music_adjusted_under_lines': R['duck_report'], 'big_hits': hits, 'silences': sil,
                'no_music_after_b15': "B15 'nothing under the voice', B16-B17 'None', B18 'Stinger only': the music stem is exact "
                                      "digital silence from B15's start (music hard cut 3) to the end (the stinger is on the fx stem)",
                'monster': "the monster is never heard moving: its only sound is the copied driver's voice in B15 (a voice clip); the "
                           "scare peak is the cut's hit, not a sound in the scene",
                'voice_placement': {'voice_stem_vs_voice_track_max_abs': R['voice_residual'],
                                    'voice_track_padded_samples': R['voice_pad'],
                                    'lines': {L['name']: {'sample': L['i0'], 'residual_vs_voice_track_db': L['match_db']} for L in R['lines']}}})
    (EP / 'edit' / 'sound_cues.json').write_text(json.dumps(doc, indent=1))
    (EP / 'edit' / 'sound_check_config.json').write_text(json.dumps(check_config(R, sil), indent=1))
    st = R['stats']
    print(f"master: gain {st['gain_db']:+.2f} dB, limiter max {st['limiter_max_gr_db']:.2f} dB, {st['I']} LUFS, LRA {st['LRA']}, TP {st['TP']} dBTP, "
          f"{len(R['master'])} samples = {len(R['master']) / SR:.4f} s")
    for b in sd.STEMS:
        x = mx.bus[b]
        print(f'stem {b}: peak {peak_db(x):.2f} dBFS, true peak {20 * np.log10(sd.oversampled_peak(x).max() + 1e-12):.2f} dBTP')
    print(f"voice stem vs audio/voice-track.wav (+{R['voice_pad']} samples of silence): max |diff| {R['voice_residual']:.2e}")
    print(f"cues: {doc['cue_count']}")
    print('event classes:', {k: len(v) for k, v in doc['event_classes'].items()})
    for k in ('voice-onset', 'picture'):
        print(f'  {k}:', doc['event_classes'].get(k))
    print('hard cuts:')
    for r in hc:
        print(f"  {r['t']:8.4f} f{r['frame']:<8} {str(r['event']):32s} {r['stem']:5s} fade {r['fade_ms']:.0f} ms  {r['stops']}  10 ms before {r['rms_10ms_before_db']} dB")
    print('per line (voice / music bed / music / duck depth / music under / fx under):')
    for r in pl:
        print(f"  {r['line']:24s} {r['voice_rms_db']:6.1f} {str(r['music_bed_rms_db']):>6s} {str(r['music_rms_db']):>6s} {str(r['duck_depth_db']):>5s} "
              f"{str(r['music_under_voice_db']):>5s} {str(r['fx_under_voice_db']):>5s}")
    print('big hits:')
    for k, r in sorted(hits['rows'].items(), key=lambda kv: kv[1]['t']):
        print(f'  {k:38s} {r}')
    print('  scare tops every other hit:', hits['scare_tops_every_other_hit'])
    print('  next loudest:', hits['next_loudest'])
    for s in sil:
        print('silence:', s)
    weak = sorted([(c.get('audible_db', 99), c['id']) for c in mx.cues if 'audible_db' in c])[:8]
    print('weakest audibility:', weak)


if __name__ == '__main__':
    main()
