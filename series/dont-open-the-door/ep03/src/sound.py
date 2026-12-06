#!/usr/bin/env python3
"""Part 3 (story v3, "It Looks Back"): the voices placed, every sound effect, the ambience, the music, the mix and the
master (production/VIDEO_RULES.md Part E), all synthesized locally: no samples, no downloads, nothing paid (locally
synthesized sound, not AI output).

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/sound.py
    then: tools/animatic/.venv/bin/python tools/animatic/check_sound.py series/dont-open-the-door/ep03   (the H1 checks)
    then: tools/animatic/.venv/bin/python series/dont-open-the-door/ep03/src/sound_listen.py         (stops, loop, hits)

The spec is each beat's 'sfx' and 'music' in beats.json and each sync event's 'sound' in edit/timeline.json. No time on
the episode timeline is typed in here: every one is read from those files, audio/lines/manifest.json or
audio/word_times.json. Times inside a shot (a foot contact, a battery's bounce) are the animator's local frames from
the ANIMATION PLAN of tools/storyboard/scenes/ep03/<shot>.js, added to the segment's first frame from the timeline.
  * Events: every timeline event whose 'sound' names a sound gets its cue placed ON that event's time ('ev'); events
    whose sound is '(none ...)' or '(voice ...)' get no cue, and neither do the '(...)' notes that describe a sound
    already playing (door-swing: the latch's creak; cut-doorway: it carries over; cut-milo: the room tone). The build
    refuses either mistake. Two scripted stops are cues that END on their event (jolt: the whirr stops dead on
    'sunset'; drift: every sound cuts dead at the end of 'doors'). Two events are handled on purpose another way, and
    are listed as such in edit/sound_check_config.json and the cue sheet:
      - 'land' (B12, the body thud): the timeline has it at f1088; the thud is placed on the contact frame MEASURED from
        render/clips/S13.mp4 (land_contact: the first frame his head stops falling), as the brief asks.
      - 'loop' ('his door.' ends): its sound is the hand-over to frame 0's latch click on the loop: no cue of its own
        (the latch is placed on 'latch' at 0.0, and the file ends on digital silence).
  * Voices: the 44 finished 48 kHz clips of audio/lines, placed as they are on the exact sample audio/voice-track.wav
    has them (manifest t0), each at its manifest pan with the voice track's pan law. No gain, no EQ, no fade, nothing
    else (the creator: one voice, one speed, one level; Milo's B18 lines are the narrator's exact render). The build
    checks the voice stem against audio/voice-track.wav sample by sample. The voice track is 86.670 s; the picture is
    2601 frames (86.700 s, 4,161,600 samples), so the mix runs 30 ms of silence past it (preview.py pads the same way).
  * Ambience: the apartment at night (quiet air) to the reveal; from the reveal a morning room tone with a far street
    outside the bare window; the street thins out under S05 at dusk (B14's 'thin evening room tone'), lower again in
    B15 and in the dark (B16); everything is cut dead (8 ms) at the end of 'doors' (drift). From there fx and music are
    exact digital silence but for the CLACK and the freeze stinger: total digital silence to the scare peak, silence
    under B17-B18's lines, the CTA over silence.
  * Music (original, no melody): a very low dark drone from frame 1 (its sub thinned and dipped under Brody's 'Milo?',
    dipping under B03's lines); a low pulse from the hold after 'door.' (B04-B05), faster in B06; the drone and the
    pulse stop dead on the light (dawn: music hard cut 1). One low sustained tone fades in after the reveal's sub hit,
    dips under B08's and B10's gags, thins almost to nothing in B11 (a faint bed: not ducked, not let up), is back for
    B12-B13; a 1 s crossfade into a thin warm day tone at B14's start, which sours on 'sunset' (jolt) and crossfades
    into a cold low tone ('the room goes cold') under 'Bro. The sun's going down.' and 'When the light goes, it moves.';
    a low pulse starts under S05 (cut-when) and comes back faster in B15, with a phone-band knock on each of its B15
    beats (its sub is lost on a phone speaker: E2) and E1's panic riser over the last 2 s; the cold tone, the pulse, the
    knock and the riser cut dead on the black (music hard cut 2). B15's sub bed sits 8-9 dB under the first mix's (it
    sat over the voice between the lines and pumped 14-21 dB under them). No music from the black on. Voice-keyed ducking (10 dB), then the music is held 15-20 dB
    under every line (sound_design.duck_music_to_target).
  * Hard cuts: every effect and music buffer ends through an 8 ms fade (Mixer below), and every scripted dead stop is
    an 8 ms fade (sound_design.HARD_CUT_FADE; the creator: 5-10 ms). They are listed in edit/sound_cues.json
    ('hard_cuts', 'music_hard_cuts'); src/sound_listen.py measures each fade against an unfaded build.
  * Mix and master as Parts 1-2 (gain to -14.0 LUFS integrated, then sound_design's 4x oversampled true-peak limiter),
    48 kHz 24-bit, with a -1.8 dBTP ceiling on the WAV (WAV_CEILING) so the exported AAC lands at or below -1.5 dBTP
    (TP_MAX_MP4). The CLACK must be the loudest peak of the film (the brief), so the limiter's ceiling is REST_CEILING
    (0.2 dB lower) everywhere else: it steps up to WAV_CEILING inside B16's digital silence (where it changes nothing) and
    back down 0.44-0.50 s after the CLACK, under its ducked ring and before 'This time,' (master() below).

Writes final/stems/{voice,fx,music}.wav (48 kHz stereo 24-bit), final/mix.wav (the master, 24-bit, 86.700 s),
edit/sound_cues.json (every cue's stem, time, anchor, peak, duck and purpose; the master; the hard cuts; per line the
ducking and the music under it; the big hits; the silences; the voice placement against the voice track) and
edit/sound_check_config.json (what tools/animatic/check_sound.py needs to know about this episode).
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
STORY_VERSION = 3
TAIL_FADE = HARD_CUT_FADE  # s: every effect and music buffer ends through this fade (a sub sine cut at its end clicks)
HEAD_RAMP = 12 / 48000  # s: every effect and music buffer starts through this ramp (0.25 ms)
PAST = 0.05  # s: a bed that stops dead is made this much longer than its stop, so the Mixer cuts it there (8 ms)
OFFSET_EVENTS = {'jolt': (1000, 8000), 'drift': (100, 12000)}  # event -> the band of what stops dead on it
SEAM_EVENTS = {'loop': "the loop's hand-over: 'his door.' ends and the file ends on digital silence; on the loop the "
                       "sound is frame 0's latch click (placed on 'latch')"}
MOVED_EVENTS = {'land': 'the body thud is placed on the contact frame measured from render/clips/S13.mp4 (land_contact), '
                        "not on the timeline's f1088 (the brief: put the thud on the contact frame measured from the clip)"}
LAND_LOCAL_FALLBACK = 12  # S13's measured contact frame (local), used only when render/clips/S13.mp4 is not on disk
BRODY_PAN = -0.2  # Brody's foley sits where his lines are (frame left: beats.json, the manifest)
# Levels (dBFS before the master; the master adds about +2.9 dB):
CLACK_PEAK = -2.0  # B17's scare peak (E2: the loudest sound, dry and close, a sub drop ringing about 1 s)
CLACK_DUCK, CLACK_DUCK_AFTER = 10.0, 0.40  # its tail (the sub ring) ducks 10 dB under 'This time,' (0.52 s after it)
REVEAL_PEAK = -7.0  # B07's deep sub hit: 'kept below the B17 peak' (checked: big_hits, sound_listen)
KNOCK_RMS, KNOCK_DUCK_ENV = -31.0, (0.01, 0.12, 0.06, 0.02)  # B15's phone-band knock: RMS (dBFS); its voice key
RISER_DUR, RISER_PEAK = 2.0, -24.0  # B15's panic riser into the black (E1): length (s), peak (dBFS)
BWOMP_PEAK = -13.0  # B08's laugh sting (the last gags' level; -18 barely registered on a phone)
FREEZE_PEAK = -7.0  # the stinger, as Part 2 placed it (-8.5 left it the quietest thing in the last 5 s on a phone): under
#   the scare by true peak and loudness (E1), checked by check_sound. Its layers and drive: sfx.FREEZE_LAYERS (approved
#   rough-cut change 2), renormalized to this peak
WAV_CEILING = -1.8  # dBTP, the WAV master's ceiling (Part 2's: ffmpeg's AAC at 320k overshoots the WAV by ~0.2 dB)
REST_CEILING = -2.0  # dBTP, the ceiling everywhere but the CLACK: the CLACK is the one loudest peak (0.2 dB over all else;
#   lower costs the voice lines: the master gain puts their own peaks near -2.0 dBTP, and the limiter must leave them be)
CLACK_CEIL_HOLD = 0.44  # s: the ceiling steps back down from here after the CLACK, over 60 ms ('This time,' is at +0.52 s)
TP_MAX_MP4 = -1.5  # dBTP the exported MP4 must meet (Part 2's brief); check_sound.py tests it (tp_max_mp4)
B16_SILENCE_MIN = 1.0  # s: B16's total digital silence after 'doors', to the scare peak (the script: at least 1.0 s)
DRONE = {'bed': -29.5, 'b06': -23.0, 'dip': -6.0, 'milo': -5.0}  # the night drone (RMS dBFS) / its dips (dB)
PULSE = {'b04': -31.0, 'b06': -20.5, 'b14': -31.0, 'b15': -29.5, 'b15end': -29.5}  # the pulse runs (RMS dBFS); B15's
#   8-10.5 dB under the first mix's -21.5 -> -19.0 (its sub bed sat over the voice between lines and pumped 14-21 dB under
#   them; now <= 12 dB): the build into the black is the tempo, the knock and the riser, not a louder sub
TONE = {'bed': -32.0, 'dip': -8.0, 'thin': -19.0}  # the low tone (RMS) / its gag dips / B11's thinning (dB)
DAY = -33.0  # the day tone (RMS)
COLD = {'b14': -31.0, 'b15': -30.5, 'black': -29.5}  # the cold tone (RMS): after the sour, in B15, at the black (B15 and
#   the black 6-8 dB under the first mix's -24.5 / -21.5, with the pulse)
STREET = {'morning': 0.0, 'evening': -7.0, 'dusk': -10.0, 'dark': -16.0}  # the far street's gain (dB) under the air
AIR = {'morning': 0.0, 'evening': -1.5, 'dusk': -2.5, 'dark': -4.0}  # the room air's gain (dB)


class Mixer(sd.Mixer):
    """sound_design.Mixer, plus a TAIL_FADE fade at the end of every effect and music buffer and a HEAD_RAMP ramp at
    its start (a hit that starts on sample 0 at full level steps out of silence: 12 samples take the step out, far
    inside the contact's own ~1 ms). Music cues are also summed un-ducked into self.bed (for the ducking report)."""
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


def kind(eid, sound):
    """What a timeline event's sound text asks of this step: 'none' | 'voice' | 'carry' (a '(...)' note on a sound
    already playing) | 'seam' | 'moved' (SEAM_EVENTS / MOVED_EVENTS) | 'cue'."""
    s = sound.strip()
    if s.startswith('(none'):
        return 'none'
    if s.startswith('(voice'):
        return 'voice'
    if s.startswith('('):
        return 'carry'
    if eid in SEAM_EVENTS:
        return 'seam'
    if eid in MOVED_EVENTS:
        return 'moved'
    return 'cue'


def land_contact(tl):
    """B12's landing: the frame Brody hits the boards in the rendered S13 clip. His orange beanie is tracked (its
    centroid, every frame of the first 0.8 s at half size); the contact is the first frame, after the fastest frame of
    the fall, whose descent is under 15% of that speed (the head has stopped). Returns (episode frame, local frame,
    how)."""
    seg = next(s for s in tl['segments'] if s['id'] == 'S13')
    clip = EP / 'render' / 'clips' / 'S13.mp4'
    if not clip.exists():
        return seg['frame0'] + LAND_LOCAL_FALLBACK, LAND_LOCAL_FALLBACK, f'render/clips/S13.mp4 not on disk: the recorded measurement (S13 f{LAND_LOCAL_FALLBACK})'
    W, H = 540, 960
    p = subprocess.run(['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(clip), '-frames:v', '24', '-vf', f'scale={W}:{H}',
                        '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True)
    v = np.frombuffer(p.stdout, np.uint8).reshape(-1, H, W, 3).astype(int)
    ys = []
    for f in v:
        r, g, b = f[..., 0], f[..., 1], f[..., 2]
        m = (r > 150) & (r - g > 55) & (g > 50) & (b < 90) & (r - b > 110)
        ys.append(np.nonzero(m)[0].mean() * 2 if m.sum() > 500 else np.nan)
    ys = np.array(ys)
    vel = np.diff(ys)
    k_fast = int(np.nanargmax(vel)) + 1
    k = next(i + 1 for i in range(k_fast, len(vel)) if not np.isnan(vel[i]) and vel[i] < 0.15 * vel[k_fast - 1])
    how = (f"render/clips/S13.mp4: beanie centroid y (px) " + ', '.join(f'f{i} {ys[i]:.0f}' for i in range(max(0, k - 4), min(len(ys), k + 2)))
           + f"; fastest fall f{k_fast - 1}->f{k_fast} ({vel[k_fast - 1]:.0f} px/frame); stopped at f{k} ({vel[k - 1]:+.0f} px/frame)")
    return seg['frame0'] + k, k, how


# ============================================================================ the voices
def place_voices(mx, man):
    """Every clip as it is, on the exact sample audio/voice-track.wav has it on (manifest t0 is rounded to 0.1 ms; a
    +-4 sample search against the voice track recovers the sample), at its manifest pan with the voice track's pan law
    (sound_design.stereo). Returns the lines in time order, and the voice stem's largest difference from the track
    (the track padded with silence to the picture's length)."""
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
        side = ' (off frame left, behind the flashlight)' if m['pan'] <= -0.3 else ' (frame left, where he stands)' if m['pan'] < 0 else ' (centred)'
        mx.place('voice', L['t'], y, L['name'], pan=m['pan'],
                 anchor=f"manifest t0 {m['t0']} (sample {L['i0']}, as in audio/voice-track.wav)",
                 note=f"{m['speaker']}: '{m['text']}' as rendered at step 2 (one voice, one speed, one level: nothing added here)"
                      + (", the narrator's exact render" if m['speaker'] == 'MILO' else '') + f", pan {m['pan']:+.2f}{side}")
        lines.append(L)
    lines.sort(key=lambda L: L['t'])
    residual = float(np.abs(mx.bus['voice'] - track).max())
    return lines, residual, pad


def lines_of(lines, beat):
    """The first start and the last end of a beat's voice lines (s)."""
    ls = [L for L in lines if L['m']['beat'] == beat]
    return min(L['t'] for L in ls), max(L['t1'] for L in ls)


# ============================================================================ the build
def build():
    beats, tl, man, wt = load()
    B = {b['id']: b for b in beats}
    EV = {e['id']: e['t'] for e in tl['events']}
    SOUND = {e['id']: e['sound'] for e in tl['events']}
    SEG = {s['id']: s['frame0'] for s in tl['segments']}
    total = tl['frames'] / FPS  # 2601 frames = 86.700 s (the voice track is 86.670 s: the freeze absorbs the rest)
    assert abs(tl['duration'] - B['B19']['end']) < 1e-6 and tl['frames'] == int(np.ceil(tl['duration'] * FPS - 1e-9))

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
        assert kind(eid, SOUND[eid]) == 'cue', f'{eid}: its sound is {SOUND[eid]!r}'
        return mx.place('fx', EV[eid], x, kw.pop('name', eid), event=eid, anchor=f'event {eid}', **kw)

    def lvl(seed, base, sd_db=0.8):  # a seeded level variation (no two takes of a sound at exactly one level)
        return base + sd.seeded(seed + '-level').normal(0, sd_db)

    reveal, drift, dawn = EV['reveal'], EV['drift'], EV['dawn']
    t14, jolt, cut_when, c15, black, beam = B['B14']['start'], EV['jolt'], EV['cut-when'], EV['clock-558'], EV['black'], EV['click-beam']

    # ------------------------------------------------ ambience
    night = fades(sfx.room_night(reveal + 0.3), a=0.4, r=0.3)
    mx.place('fx', 0.0, night, 'night room tone', rms=-54.5, duck=1.5,
             anchor='0.0 (0.4 s fade-in under the latch and the door) -> event reveal (0.3 s fade-out under the morning tone)',
             note="the apartment before dawn: very quiet air (E2: -54.5 dBFS RMS); B02's 'faint room tone'; no hum (the power and the "
                  "fridge died in Part 1)")
    air, street = sfx.far_street(drift - reveal + PAST, parts=True)
    ts = t_(len(air)) + reveal
    keys_t = [reveal, cut_when, cut_when + XFADE, c15, c15 + XFADE, beam - 0.5, beam, drift + 1]
    g_air = np.interp(ts, keys_t, [AIR[k] for k in ('morning', 'morning', 'evening', 'evening', 'dusk', 'dusk', 'dark', 'dark')])
    g_st = np.interp(ts, keys_t, [STREET[k] for k in ('morning', 'morning', 'evening', 'evening', 'dusk', 'dusk', 'dark', 'dark')])
    room = air * undb(g_air)[:, None] + street * undb(g_st)[:, None]
    room = fades(room, a=0.6)
    mx.place('fx', reveal, room, 'morning room tone, far street', rms=-52.0, duck=1.5, end=drift,
             anchor='event reveal (0.6 s fade-in after the sub hit) -> event drift (stops dead, 8 ms)',
             note=f"B07: morning room tone, a far street outside the bare window (a distant rumble swelling as far cars pass, a faint tyre "
                  f"hiss); B11's 'room tone only under the lines'; B14's daylight room tone under S10; under S05 (cut-when) the street "
                  f"thins to {STREET['evening']:.0f} dB over 1 s ('a thin evening room tone'), {STREET['dusk']:.0f} dB in B15's dusk, "
                  f"{STREET['dark']:.0f} dB in the dark (B16), the air {AIR['dark']:.0f} dB; cut dead (8 ms) at the end of 'doors': every "
                  "sound stops, total digital silence to the scare peak")

    # ------------------------------------------------ B01: the latch, the door, the curl
    ev('latch', sfx.latch_click(), peak=-7.0, room=('room', -22),
       note="frame 0: the latch of Milo's bedroom door giving (the brass tongue out of the strike, the hollow slab coming free, "
            "the tongue's second tick); dry and at full level (under the CLACK): the loop's hand-over from 'his door.'")
    t_sw = EV['door-swing']
    sw1 = EV['cut-doorway']  # (S01: miloDoorSwing 0.05-0.5 s, EASE.out, ends on the cut)
    mx.place('fx', t_sw, sfx.door_creak(0.0, sw1 - t_sw, sw1 - t_sw + 0.067), 'door creak', peak=-19, room=('room', -20),
             anchor='event door-swing (the door starts to move: S01 miloDoorSwing 0.05-0.5 s, EASE.out)',
             note="the latch event's 'then the door's slow creak': the hinge breaking free on the swing's first frame and creaking "
                  "as the door eases open (the slip rate follows its speed), carrying over the cut and gone by the curl")
    curl = (EV['curl-done'] - EV['curl-start'])  # f18-f27
    ev('curl-start', sfx.pan_bal(sfx.plaster_creak(curl), 0.35), peak=-24, room=('room', -20),
       note=f'a soft creak of plaster as three long fingers curl round the casing (f18-f27, {curl:.2f} s): the fingertips\' slow '
            'stick-slip on the paint and plaster grains; right of centre, where the casing is; over before \'Milo?\'')

    # ------------------------------------------------ B03: Brody's slides
    steps = [0.46, 0.58, 0.70, 0.82, 0.94, 1.08]  # S02b.js: the backpedal's step landings (s local)
    hug = 41 / FPS + 0.08  # and a last small scuff as he opens up for the hug ('tall', f41)
    t_sh = SEG['S02b'] / FPS + steps[0]
    sh = sfx.shuffle([(s - steps[0], w) for s, w in zip(steps + [hug], [1, .8, .9, .75, .85, .7, .6])])
    mx.place('fx', t_sh, sfx.pan_bal(sh, BRODY_PAN), "Brody's slides shuffle", peak=-27, duck=4, duck_after=0.03,
             anchor='S02b step landings (S02b.js: 0.46-1.08 s local) + the hug (f41)',
             note="look-up/hug: '(voice) ... his slides shuffle': rubber slide sandals scuffing the boards as he backpedals under the "
                  "doorway, and once as he opens up; frame left with his voice; no comic sound (the shape is in frame)")

    # ------------------------------------------------ B04: the creep
    joints = [(0.0, 1.0, .16), (0.22, .8, .14), (0.45, .9, .18), (0.68, .75, .15), (1.15, .6, .2), (1.8, .55, .17), (2.35, .5, .2)]
    ev('creep-start', sfx.pan_bal(sfx.finger_creaks(joints, 'creep-b04'), 0.15), peak=-25, duck=8, duck_after=0.06,
       note="a dry plastic creak per finger joint, slow: four joints turning through the peel (f229-f254), three more as the creep "
            "goes on; 1.2-8 kHz (above the narrator's strongest band), the first one clear before 'It', the rest ducked 8 dB under "
            "the line")

    # ------------------------------------------------ B06: the sprint, the creep, the window
    rng_steps = [((lf / FPS), 1.0) for lf in (4, 11, 16, 21, 26, 31, 36, 41, 46)]  # S07.js foot contacts (lf4: the push-off's scuff)
    off = [((SEG['S05b'] - SEG['S07'] + lf) / FPS, 0.35) for lf in (3, 8, 13, 18, 23, 28, 33, 38)]  # running on, off screen in S05b
    last = [((SEG['S06b'] - SEG['S07']) / FPS, 0.9)]  # S06b F499: the last running step, at the window
    back = [((537 + 1 - SEG['S07']) / FPS, 0.45), ((544 - SEG['S07']) / FPS, 0.4)]  # S06b F537-549: a half step back
    run = sfx.footsteps(rng_steps + off + last + back, 'sprint', first=sfx.scramble(sd.seeded('sprint-scramble')))
    ev('sprint', run, peak=-14.5, room=('room', -24),
       note="fast footsteps from the first frame: Milo scrambling up off the hall floor (hands slapping the boards, a sock scuff), "
            "then socked feet on the boards on every S07 foot contact (lf4-lf46), running on off screen through S05b (-9 dB), the last "
            "running step at the window (S06b F499) and a half step back after the tugs (F538, F544)")
    mx.cues[-1]['hits_s'] = [round(EV['sprint'] + dt, 4) for dt, _ in [(0.0, 1.0)] + rng_steps + off + last + back]  # its steps
    #   (the scramble, then each foot contact): the last running step lands on the cut to S06b (F499) on purpose
    ev('creep-closer', sfx.pan_bal(sfx.finger_creaks([(0.0, 1.0, .17), (0.55, .7, .16), (1.05, .6, .18)], 'creep-b06'), 0.15), peak=-21,
       note='a finger-joint creak as the fingers creep closer (S05b), and two more on through the shot; in the dark')
    yank = EV['cord-jam'] - EV['cord-yank']
    ev('cord-yank', sfx.cord_ratchet(yank), peak=-15,
       note=f"the cord's ratchet: the lock's plastic teeth ticking as Milo hauls the cord ({yank:.2f} s, quickening), the cord hissing "
            "through the head rail; it runs into the jam")
    ev('cord-jam', sfx.cord_jam(), peak=-9.5,
       note='the ratchet jamming: the cord lock catching hard (a hard plastic clack), the far end of the blind dropping to its tilt '
            'in two frames and the slats rattling out')
    for k, lf in enumerate((22, 31)):  # S06b: the tugs at F521, F530
        mx.place('fx', F('S06b', lf), sfx.blind_tug(f'tug-{k}'), f'tug {k + 1}', peak=lvl(f'tug-{k}', -15.5),
                 anchor=f'S06b f{lf} (F{SEG["S06b"] + lf}: a useless tug on the jammed cord)',
                 note='the jammed lock clicking against its catch, the crooked slats rattling')
    rip = (566.5 - 554) / FPS  # S06c: the rip F554 -> he lets go F566.5
    ev('rip', sfx.blind_rip(rip), peak=-8,
       note=f"a big plastic RRRIP (the red 'RRRIP.' caption is on it): the blind tearing off its brackets ({rip:.2f} s, the rip to his "
            "letting go): a rolled 'rrr' of brittle plastic giving ~28 times a second, slats grinding, screws popping out of the plaster, "
            "parting with a crack")
    ev('blind-down', sfx.blind_clatter(), peak=-7.5,
       note='the clatter as the blind comes down: the bottom rail and a crash of slats on the boards (contact F574), the bounce, '
            'the slats settling (by F580)')
    fwd = [((lf - 34) / FPS, w) for lf, w in ((34, 0.7), (39, 0.65), (44, 0.6))]  # S06c F584-594: three steps forward
    mx.place('fx', F('S06c', 34), sfx.footsteps(fwd, 'to-the-light'), 'steps to the window', peak=-20,
             anchor='S06c f34/f39/f44 (F584-594: three steps forward to the bare window)',
             note='three socked steps forward to the bare window before the light lands')

    # ------------------------------------------------ B07: dawn and the reveal
    ev('dawn', sfx.warm_whoosh(reveal - dawn), peak=-16,
       note=f'a warm whoosh as the light lands ({reveal - dawn:.2f} s: an air flick on the frame, a warm swell sinking 1.4 kHz -> '
            '350 Hz with a soft A/E glow under it), easing away by the reveal; the drone and the pulse stop dead on this frame')
    ev('reveal', sfx.reveal_hit(), peak=REVEAL_PEAK,
       note='a deep sub hit on the cut to the monster in the dawn light (a sub falling 58 -> 29 Hz ringing ~1.2 s, a soft low drum, '
            'a 300-750 Hz body saturated with the drum into a punch and a short 0.8-5 kHz contact, so it lands as a hit on a phone '
            'speaker too); '
            'kept below the B17 CLACK (big_hits, sound_listen); then the morning room tone')

    # ------------------------------------------------ B08-B10: the gags (the last comedy sounds)
    bw = sd.bwomp()
    assert EV['bwomp'] + len(bw) / SR < next_word(EV['bwomp']), 'the bwomp must be over before the next line'
    ev('bwomp', bw, peak=BWOMP_PEAK, note=f"a small comic 'bwomp' just after 'small' (Part 1's bwomp file) at {BWOMP_PEAK:.0f} dBFS "
                                          "(-18 barely registered on a phone); the low tone dips under it")
    d_strip = min(0.24, next_word(EV['rule3-strip']) - EV['rule3-strip'] - 0.01)
    ev('rule3-strip', sfx.strip_slide('rule-strip-3', d_strip), peak=lvl('rule-strip-3', -22), room=('room', -20), duck=4, duck_after=0.03,
       note=f"a paper rustle as the RULE 3 strip lands (Part 2's strip slide, {d_strip:.2f} s)")
    scrape = 8 / FPS  # S11: the scrape f0-f8, stopping dead
    ev('chair-scrape', sfx.pan_bal(sfx.chair_scrape(scrape), BRODY_PAN), peak=-18, duck=12, duck_after=0.08, duck_env=mx.fast_duck,
       note=f"a chair scrape: Brody hauling the kitchen chair into place (S11 f0-f8, {scrape:.2f} s, stopping dead); frame left with "
            "him; it starts clear before 'That's' and ducks 12 dB under it (fast duck)")
    ev('step-up', sfx.pan_bal(sfx.chair_squeak(0.14, knock=0.1, lp_hz=3500), BRODY_PAN), peak=-25, duck=10, duck_after=0.02,
       duck_env=mx.fast_duck,
       note="a small squeak as he steps up onto the chair on 'face' (the seat's joint loading, ~2.3 kHz, a light knock), low-passed at "
            "3.5 kHz so the /f/ of 'face' keeps its frication; the first 20 ms clear, then 10 dB under the word (fast duck); the last "
            "comedy sound (none after B10)")

    # ------------------------------------------------ B11-B13
    tick = sd.brass_tick()  # the [TELL]'s tick: Part 1's file, every blink
    ev('blink-pov', tick, peak=-20, note="a dry brass tick on the blink ('blinks.'; Part 1's file)")
    ev('fall', sfx.pan_bal(sfx.chair_clatter(), -0.4), peak=-15, duck=8, duck_after=0.1,
       note="a chair clatter on the cut: the kitchen chair going over off the left of frame (a leg, the back slamming down, two "
            "smaller knocks), no sub (it runs into 'It looked back'); its tail ducks 8 dB under the line")
    land_f, land_lf, land_how = land_contact(tl)
    t_land = land_f / FPS
    mx.place('fx', t_land, sfx.pan_bal(sfx.body_land(), -0.1), 'body thud (land)', peak=-19,
             anchor=f'S13 f{land_lf} (episode f{land_f}): the contact measured from render/clips/S13.mp4 (timeline land f{round(EV["land"] * FPS)})',
             note=f"B12's body thud: Brody landing on his back on the boards (the floor's low modes, cloth, his head); no sub (it lands "
                  f"inside 'looked'). Placed on the measured contact, f{land_f} = {t_land:.4f} s, not on the timeline's 'land' "
                  f"({EV['land']:.4f} s, f{round(EV['land'] * FPS)}). Measurement: {land_how}")
    ev('stamp', sfx.stamp_thud(), peak=-13, duck=6, duck_after=0.035,
       note="the 'RULE 3: BROKEN' stamp's dry thud on 'back' (Part 1's stamp desk and paper, no sub: a hit on a spoken word), 2 dB "
            "under Part 2's -11 so its sum with 'back' leans less on the master limiter, with a short 3-6 kHz rubber-on-paper "
            "contact (~-24 dBFS, above the narrator's formants) so the slam reads on a phone; its tail ducks 6 dB")
    ev('blink-lens', tick, peak=-20, note="the same dry brass tick on the blink (S10b: 'It can find him anywhere.')")

    # ------------------------------------------------ B14: the time-lapse
    cut_up = EV['cut-up']
    ev('cut-up', sfx.ff_whirr(jolt - cut_up + PAST), peak=-24, duck=6, duck_after=0.05, end=jolt,
       note=f"a fast-forward whirr under the time-lapse from the cut on 'Up' ({jolt - cut_up:.2f} s: a small motor whine climbing "
            "520 Hz -> 1.25 kHz with flutter, air over it, high-passed at 450 Hz), ducked 6 dB under the lines; it stops dead (8 ms) on "
            "'sunset' (jolt)")

    # ------------------------------------------------ B15: the set piece (all kept off the words)
    ev('switch-slap', sfx.palm_slap(), peak=-13, note="the slap of Milo's palm flat on the switch plate (S15 f2: skin on plastic, the plate, the wall)")
    ev('switch-click', sfx.wall_switch('switch-dead'), peak=-12, room=('room', -18), duck=6, duck_after=0.03,
       note="a dead switch click (Part 2's wall switch; S15 f18, 0.12 s before 'Still'): the toggle snapping up, and nothing: no hum "
            "comes back; its room tail ducks 6 dB under 'Still'")
    ev('flashlight-click', sd.flashlight_click(), peak=-11, room=('room', -20), duck=6, duck_after=0.03,
       note="a dead flashlight click (Part 1's flashlight file: the same old flashlight; S16a f2, 0.25 s after 'power.', 0.28 s "
            "before 'The'); no beam")
    sh0 = 11  # S16a.js A: the door flops open on L11; shakeA = 0.12 env sin(2 pi 5 (t - L21)), env up L8-L11, down to 0 by L30
    rattles = [((lf - sh0) / FPS, max(0.0, 1 - (lf - sh0) / 19) ** 1.3) for lf in (13.5, 16.5, 19.5, 22.5, 25.5, 28.5)]
    ev('shake-empty', sfx.empty_rattle([(dt, a) for dt, a in rattles if a > 0.05]), peak=-25,
       note="the empty rattle, kept LOW under 'The flashlight has' (the plan puts the line over the shake): the battery door "
            "flopping open on the event (S16a L11) and the bare spring knocking in the empty barrel at each turn of the 5 Hz shake "
            "(L13.5-L28.5, dying with the shake's envelope); peak -25 dBFS, short plastic ticks between the syllables")
    ev('remote-crack', sfx.remote_crack(), peak=-7,
       note="the remote's back snapping off under Milo's fist (S17 L3): the thump into the table, the cover cracking off its catch, "
            "flipping; clear of the words ('batteries.' ended 0.26 s before)")
    pop = 6  # S17.js: b0 (the higher) lands on the right-hand phone's corner L12.7, two small hops (restitution 0.2, then 0.4 of
    #   that: ~3.5 and ~1.4 frames), still by L20; b1 lands on the left-hand phone L8.85 (the roll's cue)
    hits = [((12.7 - pop) / FPS, 1.0, sfx.GLASS), ((16.2 - pop) / FPS, 0.45, sfx.GLASS), ((17.6 - pop) / FPS, 0.22, sfx.GLASS)]
    ev('batteries-pop', sfx.battery_pings(hits), peak=-16,
       note="batteries popping on the table: the springs flinging both cells out (S17 L6, b1's apex), b0 landing on the right-hand "
            "dead phone's corner (L12.7), hopping twice and lying still (L20)")
    on_glass, fall_t, floor_roll = (18.1 - 9) / FPS, (24 - 18.1) / FPS, (47 - 24) / FPS  # S17: on the phone L9-L18.1, the floor ON L24, under the lip L35
    ev('battery-roll', sfx.battery_roll(on_glass, fall_t, floor_roll), peak=-18,
       note="the battery rolling: b1 landing on the left-hand dead phone (L8.85-L9) and rolling along its glass, off its end (L18.1), "
            "dropping to the floor ON L24 and rolling on over the boards, slowing, under the couch's lip (L35, gone by L47)")
    contact = (5.4 - 1) / FPS  # S18.js: take-off L1 (the event), the floor contact L5.4, the legs slap down ~L6.6, the slide to L22.8
    dv = {'strides': [], 'thump': contact, 'legs': (6.6 - 1) / FPS, 'slide': (contact + 0.01, contact + 0.32)}
    ev('dive', sfx.dive(dv), peak=-8, duck=10, duck_after=contact + 0.035, duck_env=mx.fast_duck,
       note=f"Brody's slide-sandal slap on the take-off (S18 L1), the dive thump on the floor contact (L5.4, {contact:.3f} s in, 70 ms "
            "before 'I'): chest and chin on the boards, a small sub; his legs slapping down, a short slide in under the couch; from 35 ms "
            "after the thump the tail ducks 10 dB under 'I got it!' (fast duck)")
    ev('catch', sfx.battery_catch(), peak=-13, note="the catch: the battery smacking into Milo's open palm (S16b L2), after 'Catch!'")
    ev('battery-home', sfx.battery_home(), peak=-11,
       note='the battery clicking home (S16b L24): the cell seating hard against the contact, the spring\'s ring, the hanging door '
            'rattling (it is not shut before the cut)')
    creak = sfx.long_creak(0.85, 0.62)
    assert black + len(creak) / SR < beam, 'the creak must be over before the beam'
    ev('black', sfx.pan_bal(creak, 0.6), peak=-10,
       note="in the one second of black (the red 'CREEEAK.' caption, frame right): one long door creak from the right of frame "
            "(Brody's side: his bedroom door, as it switches doors; a slow groaning hinge, 0.85 s) and a small crack of wood at 0.62 s; "
            "dry, over before the beam's click; the music cuts dead on this frame")

    # ------------------------------------------------ B16-B19
    ev('click-beam', sd.flashlight_click(), peak=-12, room=('room', -22),
       note="the flashlight click on B16's frame 1 (Part 1's file): the beam comes on")
    clack = sfx.clack()
    L = sfx.CLACK_LAYERS
    clack_note = (f"THE SCARE PEAK: a hard brass CLACK (the new peephole's brass biting into Brody's door): a very hard contact on heavy "
                  f"brass hardware (0.4-7.8 kHz modes ringing 0.03-0.15 s), the door slab's knock (weight {L['slab']}), the plate rattling "
                  f"in its seat ({L['rattle']}), the 186/231/287 Hz ring for phone speakers ({L['ring']}), saturated together (tanh "
                  f"{L['drive']}), plus a sub drop 64 -> 31 Hz ringing ~1 s ({L['sub']}); dry and close, {CLACK_PEAK} dBFS before the "
                  f"master, on the peak-shake frame; the loudest sound in the episode (checked: big_hits, check_sound, sound_listen); its "
                  f"tail ducks {CLACK_DUCK:.0f} dB under 'This time,' from {CLACK_DUCK_AFTER} s; after it, silence under the lines")
    ev('scare-peak', clack, peak=CLACK_PEAK, duck=CLACK_DUCK, duck_after=CLACK_DUCK_AFTER, note=clack_note)
    FL = sfx.FREEZE_LAYERS
    ev('freeze', sfx.freeze_hit(), peak=FREEZE_PEAK, duck=8, duck_after=0.25,
       note=f"the freeze stinger (Part 2's layers and seed, the series' freeze sound): a 0.5 s dry hit with a short tail (crack, "
            f"deep boom 72 -> 34 Hz, a clean 186-287 Hz body, a short high string stab) on the freeze frame; then the CTA over "
            f"silence, no music. APPROVED ROUGH-CUT CHANGE 2 (the creator: 'approved with your recommendations'): the "
            f"reviewer's weights (boom {FL['boom']}, body {FL['body']}, crack {FL['crack']}, stab {FL['stab']}; Part 2's were "
            f"1.0 / 0.55 / 0.35 / 0.5) and a whole-stinger tanh drive of {FL['drive']:g}, renormalized to {FREEZE_PEAK} dBFS: "
            f"more of it reaches a phone speaker (isolated, after the master gain: 250 Hz high-passed momentary max -15.4 LUFS, "
            f"was -25.3; phone band -16.2, was -26.4); still under the B17 CLACK by true peak and by loudness (check_sound)")

    # ------------------------------------------------ music: the night (drone + pulse) to the light
    t_hold, t_sprint = EV['door-hold'], EV['sprint']
    d = sfx.night_drone(dawn + PAST)
    thin_d = minphase(d, hp(110, 4))  # the drone without its sub (G1 and its octave): under 'Milo?' (B01: no sub-bass under it)
    thin_d = thin_d * np.sqrt(np.mean(d ** 2) / np.mean(thin_d ** 2))
    tt = t_(len(d))
    m0, m1 = lines_of(lines, 'B01')
    ks = np.interp(tt, [0, m0 - 0.35, m0 - 0.05, m1 + 0.1, m1 + 1.1, dawn + 1], [0, 0, 1, 1, 0, 0])  # 1 = sub thinned out
    d = d * np.cos(ks * np.pi / 2)[:, None] + thin_d * np.sin(ks * np.pi / 2)[:, None]
    b3a, b3b = lines_of(lines, 'B03')
    g = np.interp(tt, [0, m0 - 0.35, m0 - 0.05, m1 + 0.1, m1 + 0.6, b3a - 0.4, b3a, b3b, b3b + 0.4, t_sprint, t_sprint + XFADE, dawn + 1],
                  [DRONE['bed'], DRONE['bed'], DRONE['bed'] + DRONE['milo'], DRONE['bed'] + DRONE['milo'], DRONE['bed'], DRONE['bed'],
                   DRONE['bed'] + DRONE['dip'], DRONE['bed'] + DRONE['dip'], DRONE['bed'], DRONE['bed'], DRONE['b06'], DRONE['b06']])
    bed_drone = fades(d * undb(g)[:, None], a=0.25)
    mx.place('music', 0.0, bed_drone, 'night drone', duck=10, end=dawn,
             anchor='0.0 (frame 1, a 0.25 s fade-in) -> event dawn (stops dead, 8 ms)',
             note=f"a very low dark drone (original: G1 root, fifth, minor tenth, octave, dark saws under a breathing low-pass) from frame "
                  f"1 at {DRONE['bed']:.1f} dBFS RMS; under Brody's 'Milo?' its sub is thinned out (below 110 Hz, 4th order: 'no sub-bass "
                  f"under Brody's line') and it dips {-DRONE['milo']:.0f} dB, back over 1 s; dips {-DRONE['dip']:.0f} dB under B03's "
                  f"lines; a little up under B06's action ({DRONE['b06']:.1f}); stops dead on the light (dawn, 8 ms); ducked 10 dB under the "
                  f"voices, then held 15-20 dB under every line")
    beats_a = list(np.arange(0, t_sprint - t_hold - 0.2, 0.75))  # B04-B05: one beat every 0.75 s from the hold
    p, tb = [], t_sprint - t_hold
    while tb < dawn - t_hold + 0.3:  # B06: faster (0.5 s, quickening to 0.43 s by the dawn)
        p.append(tb)
        tb += 0.5 - 0.07 * min(1.0, (tb - (t_sprint - t_hold)) / (dawn - t_sprint))
    pr = sfx.pulse_run(beats_a + p, dawn - t_hold + PAST, 'ep03-pulse-night')
    pr = pr / np.sqrt(np.mean(pr[:n_(t_sprint - t_hold)] ** 2))
    tp_ = t_(len(pr)) + t_hold
    pr = pr * undb(np.interp(tp_, [t_hold, t_sprint - 0.3, t_sprint, dawn + 1], [PULSE['b04'], PULSE['b04'], PULSE['b06'], PULSE['b06']]))[:, None]
    mx.place('music', t_hold, pr, 'low pulse', duck=10, end=dawn,
             anchor="event door-hold (the hold after 'door.') -> event dawn (stops dead, 8 ms)",
             note=f"a low pulse (Part 1's soft pulse: a muted low A) starting under the hold after 'door.', one beat every 0.75 s "
                  f"through B05 ({PULSE['b04']:.0f} dBFS RMS), faster in B06 (0.5 -> 0.43 s, {PULSE['b06']:.1f}); stops dead on the "
                  f"light with the drone (dawn, 8 ms: music hard cut 1)")

    # ------------------------------------------------ music: the low tone, reveal -> B14's start
    tone = sfx.low_tone(t14 + XFADE - reveal + PAST)
    tt = t_(len(tone)) + reveal
    bwa, bwe = EV['bwomp'], EV['bwomp'] + len(bw) / SR
    sqa, sqe = EV['step-up'], EV['step-up'] + 0.2
    th0 = B['B11']['start'] - 0.55  # B11: thins (a 1 s crossfade ending before 'Pitch')
    b11_last = lines_of(lines, 'B11')[1]
    th1 = b11_last + 0.05  # back for B12 (a 1 s crossfade from the end of B11's last line)
    g = np.interp(tt, [reveal, bwa - 0.06, bwa, bwe + 0.05, bwe + 0.25, sqa - 0.06, sqa, sqe + 0.05, sqe + 0.25],
                  [TONE['bed'], TONE['bed'], TONE['bed'] + TONE['dip'], TONE['bed'] + TONE['dip'], TONE['bed'], TONE['bed'],
                   TONE['bed'] + TONE['dip'], TONE['bed'] + TONE['dip'], TONE['bed']])
    thin = np.interp(tt, [reveal, th0, th0 + XFADE, th1, th1 + XFADE, t14 + 5], [0, 0, 1, 1, 0, 0])  # 1 = B11's faint stretch
    g = g + TONE['thin'] * thin
    out14 = np.interp(tt, [reveal, t14, t14 + XFADE, t14 + 5], [1, 1, 0, 0])  # the crossfade into the day tone (equal power)
    bed_tone = tone * (undb(g) * np.sin(out14 * np.pi / 2))[:, None]
    bed_tone = fades(bed_tone, a=0.8)
    tone_a = bed_tone * (1 - thin)[:, None]  # the ducked bed
    tone_b = bed_tone * thin[:, None]  # B11's faint stretch: not ducked (the script wants it almost nothing)
    i_b0, i_b1 = n_(th0 - reveal), n_(th1 + XFADE - reveal)
    tone_note = (f"one low sustained tone (A1 with its octave, a faint twelfth, breathing slowly) under the reveal: fades in over 0.8 s "
                 f"after the sub hit, {TONE['bed']:.0f} dBFS RMS; dips {-TONE['dip']:.0f} dB under B08's bwomp and B10's squeak (the "
                 f"gags); thins {-TONE['thin']:.0f} dB in B11 (almost nothing); back for B12-B13; a 1 s equal-power crossfade into the "
                 f"day tone at B14's start")
    mx.place('music', reveal, tone_a, 'low tone', duck=10,
             anchor="event reveal (0.8 s fade-in) -> B14's start (1 s crossfade out)", note=tone_note + '; ducked 10 dB under the voices, '
             'then held 15-20 dB under every line')
    mx.place('music', reveal + i_b0 / SR, tone_b[i_b0:i_b1], 'low tone (B11, thinned)',
             anchor="B11: the same tone in its thinned stretch (1 s crossfades in and out)",
             note="B11: 'the tone thins almost to nothing': the low tone's faint stretch, not ducked and not let up (a faint bed: "
                  "edit/sound_check_config.json faint_beds)")

    # ------------------------------------------------ music: B14 the day tone, souring on 'sunset', into the cold
    c_in = jolt + 0.3  # the sour takes 0.3 s; then a 1 s crossfade into the cold tone, done by 'Bro.'
    day = sfx.day_tone(c_in + XFADE - t14 + PAST, jolt - t14)
    tt = t_(len(day)) + t14
    inn = np.interp(tt, [t14, t14 + XFADE, c_in, c_in + XFADE, c_in + 5], [0, 1, 1, 0, 0])
    bed_day = day * (undb(DAY) * np.sin(inn * np.pi / 2))[:, None]
    mx.place('music', t14, bed_day, 'day tone', duck=10,
             anchor=f"B14's start ({t14:.2f} s, 1 s crossfade in) -> event jolt + 0.3 s (the sour), 1 s crossfade out into the cold tone",
             note=f"a thin warm day tone (A3, C#4, E4: soft sines, slow vibrato, high-passed) from B14's start ('All day, the light holds "
                  f"it.'), {DAY:.0f} dBFS RMS, under the time-lapse; it sours on 'sunset' (jolt: the C# sags to C, the E to Eb, the sides "
                  f"drift 7 cents apart and beat) and crossfades into the cold tone over the next second; ducked 10 dB under the voices, "
                  f"then held 15-20 dB under every line")
    cold = sfx.cold_tone(black - c_in + PAST)
    tt = t_(len(cold)) + c_in
    inn = np.interp(tt, [c_in, c_in + XFADE, black + 1], [0, 1, 1])
    g = np.interp(tt, [c_in, cut_when, c15, c15 + XFADE, black - 1.5, black + 1], [COLD['b14'], COLD['b14'], COLD['b14'], COLD['b15'], COLD['black'], COLD['black']])
    bed_cold = cold * (undb(g) * np.sin(inn * np.pi / 2))[:, None]
    mx.place('music', c_in, bed_cold, 'cold tone', duck=10, end=black,
             anchor="event jolt + 0.3 s (1 s crossfade in from the soured day tone) -> event black (stops dead, 8 ms)",
             note=f"the room goes cold (no comedy): a low cold bed (A1, its octave, a minor third and a flat sixth, dark saws under a "
                  f"closing low-pass, a faint cold air near 5 kHz) under 'Bro. The sun's going down.' and 'When the light goes, it moves.' "
                  f"({COLD['b14']:.0f} dBFS RMS), up through B15 ({COLD['b15']:.0f} -> {COLD['black']:.0f} by the black), ducked under "
                  f"every line; cut dead on the black (8 ms: music hard cut 2)")
    # the pulse: starts under S05 (B04's tempo, fading in over its first beats), faster in B15, quickening to the black
    p, tb = [], 0.0
    while tb < black - cut_when + 0.3:
        p.append(tb)
        at = cut_when + tb
        tb += 0.75 if at < c15 - 0.05 else 0.5 - 0.12 * min(1.0, (at - c15) / (black - c15))
    pr = sfx.pulse_run(p, black - cut_when + PAST, 'ep03-pulse-b15')
    pr = pr / np.sqrt(np.mean(pr ** 2))
    tp_ = t_(len(pr)) + cut_when
    pr = pr * undb(np.interp(tp_, [cut_when, cut_when + 1.6, c15 - 0.05, c15 + 0.2, black - 1.0, black + 1],
                             [PULSE['b14'] - 12, PULSE['b14'], PULSE['b14'], PULSE['b15'], PULSE['b15end'], PULSE['b15end']]))[:, None]
    mx.place('music', cut_when, pr, 'low pulse (returns)', duck=10, end=black,
             anchor="event cut-when (S05 at sunset: fades in over its first beats) -> event black (stops dead, 8 ms)",
             note=f"the pulse comes back: it starts under S05 ('a low pulse starts under S05': one beat every 0.75 s, fading in over 1.6 s "
                  f"to {PULSE['b14']:.0f} dBFS RMS), returns faster in B15 (0.5 -> 0.38 s, {PULSE['b15']:.1f} -> {PULSE['b15end']:.1f}), "
                  f"ducked under every line; cut dead on the black with the cold tone (8 ms)")
    kb = [tb for tb in p if cut_when + tb >= c15 - 0.05]  # B15's beats: the phone-band knock rides on each of them
    k0 = cut_when + kb[0]
    kr = sfx.knock_run([tb - kb[0] for tb in kb], black - k0 + PAST, 'ep03-knock-b15')
    venv = mx.voice_activity(*KNOCK_DUCK_ENV)
    mx.place('music', k0, kr, 'pulse knock (phone band)', rms=KNOCK_RMS, duck=10, duck_env=venv, end=black,
             anchor=f"the B15 pulse's beats from the 5:58 clock ({k0:.2f} s) -> event black (stops dead, 8 ms)",
             note=f"the B15 pulse's phone-band layer (E2: its sub beat is lost on a phone speaker): on every beat of the returning "
                  f"pulse in B15, {sfx.KNOCK_AT * 1000:.0f} ms into it, a damped wooden knock (modes "
                  f"{'/'.join(str(m[0]) for m in sfx.KNOCK_MODES)} Hz, 7 ms raised-cosine attack) with a small 2-4 kHz tick, "
                  f"{KNOCK_RMS:.0f} dBFS RMS; ducked 10 dB under the lines on a quicker voice key (attack/release/hold/look "
                  f"{KNOCK_DUCK_ENV} s, so it is back in the short gaps between B15's lines), then held under every line with the "
                  f"rest of the music; cut dead on the black with the pulse (8 ms). B04-B06's pulse has no knock (Part 1's as it was)")

    rz = sd.riser(RISER_DUR, 'ep03-b15-riser', hold=PAST)  # (held past the black, so it is cut dead there)
    mx.place('music', black - RISER_DUR, rz, 'panic riser', peak=RISER_PEAK, duck=10, end=black,
             anchor=f'event black - {RISER_DUR} s -> event black (stops dead, 8 ms)',
             note=f"E1's panic riser into the black: a noise band climbing 600 Hz -> 7 kHz over {RISER_DUR} s with a sine gliding up "
                  f"under it, swelling (p^2) to {RISER_PEAK:.0f} dBFS peak; ducked under 'Too late.'; cut dead on the black with the cold "
                  f"tone and the pulse (8 ms: music hard cut 2). Phone-band tension for the last of the scramble")

    spans = [(Lx['t'], Lx['t1']) for Lx in lines]
    duck_report = sd.duck_music_to_target(mx, None, spans=spans, exact=True)

    # ------------------------------------------------ the end: hard cut to digital silence (8 ms) for the loop
    for b in sd.STEMS:
        mx.bus[b][-n_(HARD_CUT_FADE):] *= np.linspace(1, 0, n_(HARD_CUT_FADE))[:, None]
        mx.bus[b][-1] = 0.0

    # ------------------------------------------------ every event's sound is placed (and only those)
    placed = {}
    for c in mx.cues:
        if c['event']:
            placed.setdefault(c['event'], []).append(c)
    errors = []
    for e in tl['events']:
        eid, kd = e['id'], kind(e['id'], e['sound'])
        if kd != 'cue':
            if eid in placed:
                errors.append(f"{eid}: its sound is {e['sound']!r} ({kd}) but a cue is placed on it")
        elif eid in OFFSET_EVENTS:
            if not any(abs(c['end'] - e['t']) < 1e-3 and c['hard_end'] for c in mx.cues):
                errors.append(f'{eid}: nothing stops on it')
        elif eid not in placed:
            errors.append(f"{eid}: no cue for {e['sound']!r}")
        elif any(abs(c['t'] - e['t']) > 0.0005 for c in placed[eid]):
            errors.append(f'{eid}: a cue is off its event')
    if errors:
        raise SystemExit('sound: ' + '; '.join(errors))

    mix = sum(mx.bus[b] for b in sd.STEMS)
    sd.audibility(mx, mono(mix))
    master_mix, stats = master(mix, EV)
    return dict(mx=mx, master=master_mix, stats=stats, lines=lines, EV=EV, B=B, tl=tl, man=man, wt=wt, total=total,
                duck_report=duck_report, voice_residual=voice_residual, voice_pad=voice_pad,
                land=(land_f, land_lf, land_how), clack_t=EV['scare-peak'])


def master(mix, EV):
    """sound_design.master (gain to -14.0 LUFS integrated, then the 4x oversampled true-peak limiter, repeated until the
    loudness is on target) with a ceiling curve: REST_CEILING everywhere, stepping up to WAV_CEILING for the CLACK alone.
    It steps up 0.3-0.4 s into B16's digital silence (the mix is exact zero there, so the step changes nothing) and back
    down over 60 ms from CLACK_CEIL_HOLD after the CLACK (its ring is ducked 10 dB by then, 'This time,' starts at
    +0.52 s). Done as y = c * limit(x / c) with c the ceiling curve as a gain: where the limiter does nothing, y == x
    exactly, and where it works its gain is the gain reduction on x."""
    n = len(mix)
    t = np.arange(n) / SR
    a0, b0 = EV['drift'] + 0.3, EV['scare-peak'] + CLACK_CEIL_HOLD
    up = np.clip((t - a0) / 0.1, 0, 1) * np.clip((b0 + 0.06 - t) / 0.06, 0, 1)
    assert EV['drift'] + 0.4 < EV['scare-peak'], 'the ceiling must step up inside the B16 silence'
    rest = float(undb(REST_CEILING - WAV_CEILING))
    c = (rest + (1 - rest) * up)[:, None]
    target = sd.LUFS_TARGET
    g = target - sd.ebur128(mix)['I']
    for _ in range(6):
        y, gr = sd.true_peak_limit(mix * undb(g) / c, WAV_CEILING)
        y = y * c
        m = sd.ebur128(y)
        if abs(m['I'] - target) < 0.05:
            break
        g += target - m['I']
    return y, {'gain_db': round(float(g), 2), 'limiter_max_gr_db': round(-gr, 2), 'ceiling_dbtp': WAV_CEILING,
               'rest_ceiling_dbtp': REST_CEILING,
               'ceiling_curve': f'{REST_CEILING} dBTP everywhere; {WAV_CEILING} dBTP from {a0 + 0.1:.4f} s (inside the B16 silence) to '
                                f'{b0:.4f} s (the CLACK + {CLACK_CEIL_HOLD} s), ramps 0.1 s up / 0.06 s down', **m}


# ============================================================================ reports
MUSIC_CUT_EVENTS = ('dawn', 'black')
STOP_EVENTS = ('dawn', 'jolt', 'black', 'drift')


def hard_cuts(R):
    """Every scripted dead stop (a cue cut on its end, through an 8 ms fade) and the file's end: time, frame, what
    stops, the stem, the fade length as built, and on the stem the level in the 10 ms before and after (the stopped
    stem alone)."""
    mx, total = R['mx'], R['total']
    rows = {}
    for c in mx.cues:
        if c['hard_end']:
            rows.setdefault((round(c['end'], 4), c['stem']), []).append(c['id'])
    ev_at = {round(t, 4): k for k, t in R['EV'].items() if k in STOP_EVENTS}
    out = []
    for (t, stem), ids in sorted(rows.items()):
        x = mono(mx.bus[stem])
        i = n_(t)
        out.append({'t': t, 'frame': round(t * FPS, 2), 'event': ev_at.get(t), 'stem': stem, 'stops': ids, 'fade_ms': HARD_CUT_FADE * 1000,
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


HIT_IDS = ('latch', 'cord-jam', 'rip', 'blind-down', 'reveal', 'chair-scrape', 'fall', 'body thud (land)', 'stamp', 'switch-slap',
           'switch-click', 'flashlight-click', 'remote-crack', 'dive', 'catch', 'battery-home', 'black', 'click-beam', 'scare-peak', 'freeze')


def big_hits(R):
    """The hits, each as placed (its own audio, dry + room, ducked as mixed), before the master: peak, true peak and max
    momentary loudness, full range and through a 250 Hz high-pass (the phone test). The CLACK (scare-peak) must top
    every other hit; check_sound.py tests it against every voice line after the master, src/sound_listen.py on the
    master against every hit and line."""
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
    return {'rows': rows, 'clack_tops_every_other_hit': wins,
            'next_loudest': {col: {'hit': k, 'value': v, 'clack': sc[col], 'margin_db': round(sc[col] - v, 2)} for col, (k, v) in nxt.items()},
            'note': 'each cue as placed (dry + its room, ducked as mixed), before the master gain'}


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
    """The scripted silences, on the stems as built: B16 (every sound cut dead at the end of 'doors'; the whole mix
    exact digital silence >= 1.0 s to the CLACK: E1's silence before the biggest scare), B17-B18 (after the CLACK:
    silence under the lines, fx and music exact zero to the freeze) and B19 (the CTA over silence after the stinger).
    Returns the windows check_sound.py tests (with what each window's end is: an event id or a time) and the
    measurements, with the exact-zero run of the mastered mix around each."""
    mx, EV, lines, total = R['mx'], R['EV'], R['lines'], R['total']
    end_of = {c['event']: c['end'] for c in mx.cues if c['event'] in ('scare-peak', 'freeze')}
    fx_mu = mono(mx.bus['fx']) + mono(mx.bus['music'])
    v = mono(mx.bus['voice'])
    master = R['master']
    out = []
    for name, s0, s1, need, start_ref, end_ref in (
            ("B16: every sound cuts dead at the end of 'doors' (8 ms): total digital silence to the scare peak (the script: >= 1.0 s)",
             EV['drift'], EV['scare-peak'], B16_SILENCE_MIN, 'drift', 'scare-peak'),
            ("B17-B18: after the CLACK, silence under the lines (fx and music exact zero to the freeze)",
             end_of['scare-peak'], EV['freeze'], 0.0, round(end_of['scare-peak'], 4), 'freeze'),
            ("B19: the CTA over silence after the freeze stinger (fx and music exact zero to the end)",
             end_of['freeze'], total, 0.0, round(end_of['freeze'], 4), round(total, 4))):
        i0, i1 = n_(s0), min(n_(s1), mx.n)
        v_end = max([L['t1'] for L in lines if L['t1'] <= s1] + [s0])
        v_start = min([L['t'] for L in lines if L['t'] >= s0] + [s1])
        mix_quiet_from = max(s0, v_end) if need else s0
        mix_quiet_to = s1 if need else v_start
        j0, j1 = n_(mix_quiet_from), n_(mix_quiet_to)
        z = np.all(master == 0.0, axis=1)  # the exact-zero run of the mastered mix that holds the quiet span
        a = j0 + (n_(0.004) if need else 0)
        if need and z[a:j1].all():
            k0 = a
            while k0 > 0 and z[k0 - 1]:
                k0 -= 1
            k1 = j1
            while k1 < len(z) and z[k1]:
                k1 += 1
            zero_run = [round(k0 / SR, 5), round(k1 / SR, 5), round((k1 - k0) / SR, 4)]
        else:
            zero_run = None
        out.append({'name': name, 'start_s': round(s0, 4), 'end_s': round(s1, 4), 'stems_silent_s': round(s1 - s0, 3),
                    'fx_music_max': float(np.abs(fx_mu[i0:i1]).max()),
                    'mix_silent_span_s': [round(mix_quiet_from, 4), round(mix_quiet_to, 4)], 'mix_silent_s': round(mix_quiet_to - mix_quiet_from, 3),
                    'voice_max_in_mix_silent_span': float(np.abs(v[j0:j1]).max()) if j1 > j0 else 0.0, 'mix_silent_min_s': need,
                    'master_exact_zero_run_s': zero_run, 'start_ref': start_ref, 'end_ref': end_ref})
    return out


def check_config(R, sil):
    """What check_sound.py needs to know about Part 3 v3 (derived from the timeline and this build)."""
    ev = R['tl']['events']
    starts = [w['start'] for l in R['wt'] for w in l['words']]
    kinds = {e['id']: kind(e['id'], e['sound']) for e in ev}
    voice = [k for k, v in kinds.items() if v == 'voice']
    return {'episode': 'dont-open-the-door/ep03', 'story_version': STORY_VERSION,
            'written_by': 'src/sound.py (derived from edit/timeline.json and the build)',
            'none_events': [k for k, v in kinds.items() if v in ('none', 'carry', 'seam', 'moved')],
            'none_events_why': {k: {'none': "'(none ...)'", 'carry': "'(...)': a note on a sound already playing, no cue of its own",
                                    'seam': SEAM_EVENTS.get(k), 'moved': MOVED_EVENTS.get(k)}[v]
                                for k, v in kinds.items() if v in ('carry', 'seam', 'moved')},
            'moved_events': {'land': {'timeline_t': R['EV']['land'], 'placed_t': round(R['land'][0] / FPS, 4), 'placed_frame': R['land'][0],
                                      'cue': 'body thud (land)', 'measured': R['land'][2]}},
            'voice_events': voice,
            'voice_onset_events': [k for k in voice if not any(abs(s - R['EV'][k]) < 1e-3 for s in starts)],
            'offset_events': {k: list(v) for k, v in OFFSET_EVENTS.items()},
            'silence': [{'name': s['name'], 'start': s['start_ref'], 'end': s['end_ref'], 'mix_silent_min_s': s['mix_silent_min_s'], 'from': 'start'}
                        for s in sil],
            'mp4_marks': ['latch', 'rip', 'scare-peak', 'freeze'], 'tp_max_mp4': TP_MAX_MP4,
            'faint_beds': ['B11'],
            'music_under_voice_db': [15.0, 20.0],
            'hit_prefixes': ['scare', 'reveal', 'rip', 'blind', 'latch', 'freeze', 'black', 'remote', 'dive'],
            'biggest_scare': 'scare-peak', 'stinger': 'freeze', 'stinger_margin_db': 1.0,
            'events_png': {'rows': 5, 'cuts': True}}


def main():
    R = build()
    mx = R['mx']
    sd.write(EP, R['master'], mx.bus, mx.cues, R['stats'])
    doc = json.loads((EP / 'edit' / 'sound_cues.json').read_text())
    hc, pl, hits, sil = hard_cuts(R), per_line(R), big_hits(R), silences(R)
    lf = R['land']
    assert len(R['master']) == R['tl']['frames'] * SR // FPS, 'the mix must be exactly the picture'
    doc.update({'episode': 'Don\'t Open The Door, Part 3 ("It Looks Back"), story v3', 'story_version': STORY_VERSION,
                'built_by': 'series/dont-open-the-door/ep03/src/sound.py', 'what': 'locally synthesized sound, not AI output',
                'length_s': round(len(R['master']) / SR, 4), 'length_samples': int(len(R['master'])), 'faint_beds': ['B11'],
                'cue_count': {'fx_and_music': sum(1 for c in mx.cues if c['stem'] != 'voice'),
                              'on_timeline_events': sum(1 for c in mx.cues if c['event']),
                              'fx': sum(1 for c in mx.cues if c['stem'] == 'fx'), 'music': sum(1 for c in mx.cues if c['stem'] == 'music'),
                              'voice_clips': sum(1 for c in mx.cues if c['stem'] == 'voice')},
                'hard_cuts': hc, 'music_hard_cuts': [r for r in hc if r['music'] and r['event'] != 'end of file'],
                'per_line': pl, 'music_adjusted_under_lines': R['duck_report'], 'big_hits': hits, 'silences': sil,
                'moved_events': {'land': {'timeline_frame': round(R['EV']['land'] * FPS), 'timeline_t': R['EV']['land'],
                                          'placed_frame': lf[0], 'placed_t': round(lf[0] / FPS, 4), 's13_local_frame': lf[1], 'measured': lf[2],
                                          'note': "the brief: S13's landing contact is at episode f1085-1086 (the 'land' event may say a later "
                                                  "frame): the thud is on the contact frame measured from the clip"}},
                'no_music_after_the_black': "B16-B18 music 'None', B19 'Stinger only': the music stem is exact digital silence from the "
                                            "black's hard cut to the end (the stinger is on the fx stem); the CTA is over silence.",
                'approved_rough_cut_changes': {
                    'approval': "the creator approved the rough cut 'with your recommendations' (86.7 s, three changes)",
                    'freeze_stinger': {'cue': 'freeze', 'layers': dict(sfx.FREEZE_LAYERS), 'peak_dbfs': FREEZE_PEAK,
                                       'was': {'boom': 1.0, 'body': 0.55, 'crack': 0.35, 'stab': 0.5, 'drive': None},
                                       'decision': "the reviewer's weights (boom 0.6, body 1.0, crack 0.6, stab 1.3) plus a whole-stinger "
                                                   "tanh drive of 2, renormalized to FREEZE_PEAK -7.0 dBFS: the freeze hit reaches a phone "
                                                   "speaker; it stays under the B17 CLACK by true peak and by momentary loudness, full "
                                                   "range and 250 Hz high-passed (big_hits; check_sound's stinger check)",
                                       'isolated_after_master_gain': {'momentary_max_lufs': -13.0, 'hp250_momentary_max_lufs': -15.4,
                                                                      'phone_band_momentary_max_lufs': -16.2, 'true_peak_dbtp': -3.9,
                                                                      'how': 'the stinger alone, padded with 0.5 s of silence, x master gain '
                                                                             '+3.1 dB, ffmpeg ebur128 (phone band: 500 Hz high-pass x2, 8 kHz '
                                                                             'low-pass)'},
                                       'was_isolated_after_master_gain': {'momentary_max_lufs': -15.6, 'hp250_momentary_max_lufs': -25.3,
                                                                          'phone_band_momentary_max_lufs': -26.4, 'true_peak_dbtp': -3.9}}},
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
    print(f"land: f{lf[0]} ({lf[0] / FPS:.4f} s, S13 f{lf[1]}), timeline f{round(R['EV']['land'] * FPS)}; {lf[2]}")
    print('hard cuts:')
    for r in hc:
        print(f"  {r['t']:8.4f} f{r['frame']:<8} {str(r['event']):12s} {r['stem']:5s} fade {r['fade_ms']:.0f} ms  {r['stops']}  10 ms before {r['rms_10ms_before_db']} dB")
    print('per line (voice / music bed / music / duck depth / music under / fx under):')
    for r in pl:
        print(f"  {r['line']:22s} {r['voice_rms_db']:6.1f} {str(r['music_bed_rms_db']):>6s} {str(r['music_rms_db']):>6s} {str(r['duck_depth_db']):>5s} "
              f"{str(r['music_under_voice_db']):>5s} {str(r['fx_under_voice_db']):>5s}")
    print('big hits:')
    for k, r in sorted(hits['rows'].items(), key=lambda kv: kv[1]['t']):
        print(f'  {k:18s} {r}')
    print('  CLACK tops every other hit:', hits['clack_tops_every_other_hit'])
    print('  next loudest:', hits['next_loudest'])
    for s in sil:
        print('silence:', s)


if __name__ == '__main__':
    main()
