#!/usr/bin/env python3
"""Part 2 (story v2, "Your Own Voice"): the voices placed, every sound effect, the ambience, the music, the mix and the
master (production/VIDEO_RULES.md Part E), all synthesized locally: no samples, no downloads, nothing paid.

    OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/sound.py
    then: tools/animatic/.venv/bin/python tools/animatic/check_sound.py series/dont-open-the-door/ep02   (the H1 checks)
    then: tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/sound_listen.py         (stops, loop, events)

The spec is each beat's 'sfx' and 'music' in beats.json and each sync event's 'sound' in edit/timeline.json. No time on
the episode timeline is typed in here: every one is read from those files, audio/lines/manifest.json or
audio/word_times.json.
  * Events: every timeline event whose 'sound' names a sound gets its cue placed ON that event's time ('ev'); events
    whose sound is '(none ...)' or '(voice ...)' get no cue (the build refuses either mistake). The one scripted stop
    on an event ('race-lands': the time-lapse whoosh stops dead) is a cue that ENDS on it.
  * Voices: the 41 finished 48 kHz clips of audio/lines, placed as they are on the exact sample audio/voice-track.wav
    has them (manifest t0), each at its manifest pan with the same pan law as the voice track (the copies through
    Milo's bedroom door sit left of centre; every other line is centred). No gain, no EQ, no fade, nothing else: every
    voice keeps its one voice, speed and level; the wall muffle is already in the copies' clips. The build checks the
    voice stem against audio/voice-track.wav sample by sample.
  * The signature knock is Part 1's: sound_design.door_knock with the seeds 'signature-knock-0/1/2' (the series' sound
    logo). B18's late third knock (the scare peak) is file 2 with its sub, the door shuddering in its frame, the slab's
    ring and the scare's sub drop (sfx.scare_knock), rendered ONCE (dry + room, panned to the bedroom door) and that
    same take is placed on frame 0 (knock-hook) and on knock-3: the loudest sound on full range and on a phone.
  * Ambience: none in the 5:59 flash-forward (B01-B02, the same dead silence as B18); quiet room air from the cut back
    to 3:01 (card-3h, a 0.3 s fade-in: nothing new sounds on the cut) until the phone dies, where it cuts dead with the
    drone (8 ms). From there on fx and music are exact digital silence but for the scripted cues (B14: 'total digital
    silence with no room tone'; B15-B20: silence under the lines; the power is out).
  * Music: one low dark drone (original, sound_design.drone) from 0.0, shaped by the beats' music notes: very quiet in
    the hook, low and steady from B03, thinning out in B07 (its body high-passed away over a 1 s crossfade, back in B08),
    dipping under B08's boop, fading down through B13, cut dead with the phone (an 8 ms fade). No music from there on:
    B20 is 'Stinger only' and 'the CTA over silence', so there is no CTA bed. Voice-keyed ducking (10 dB), then the
    music is held 15-20 dB under every line (sound_design.duck_music_to_target).
  * Hard cuts: every effect and music buffer ends through an 8 ms fade (Mixer below), and every scripted dead stop is
    an 8 ms fade (sound_design.HARD_CUT_FADE; the creator: 5-10 ms). They are listed in edit/sound_cues.json
    ('hard_cuts', 'music_hard_cuts'); src/sound_listen.py measures each fade against an unfaded build.
  * Mix and master as Part 1 (sound_design.master): -14.0 LUFS integrated, 48 kHz 24-bit, with a -1.8 dBTP ceiling
    on the WAV (WAV_CEILING) so the exported AAC lands at or below the brief's -1.5 dBTP (TP_MAX_MP4).

Writes final/stems/{voice,fx,music}.wav (48 kHz stereo 24-bit), final/mix.wav (the master, 24-bit, 74.400 s),
edit/sound_cues.json (every cue's stem, time, anchor, peak, duck and purpose; the master; the hard cuts; per line the
ducking and the music under it; the big hits; the voice placement against the voice track) and
edit/sound_check_config.json (what tools/animatic/check_sound.py needs to know about this episode, derived from the
timeline and this build).
"""
import json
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
from sound_design import SR, n_, t_, undb, peak_db, rms_db, mono, fades, minphase, lp, hp, HARD_CUT_FADE, XFADE  # noqa: E402

TAIL_FADE = HARD_CUT_FADE  # s: every effect and music buffer ends through this fade (a sub sine cut at its end clicks)
HEAD_RAMP = 12 / 48000  # s: every effect and music buffer starts through this ramp (0.25 ms)
PAST = 0.05  # s: a bed that stops dead is made this much longer than its stop, so the Mixer cuts it there (8 ms)
OFFSET_EVENTS = {'race-lands': (1000, 8000)}  # event -> the band of what stops dead on it (the time-lapse whoosh)
# Levels (dBFS before the master; the master adds about +2 dB):
SIG_PEAK, SIG_ROOM = -5.6, -11.0  # the signature knock: dry peak + room send, about -3 dBFS after the master (E2)
SCARE_PEAK, SCARE_ROOM, SCARE_ROOM_HP = -2.2, -18.0, 150.0  # the late third knock (E2: the biggest scare, dry and close, -2 dBFS before the
#   master, a sub drop ringing about 1 s; its layers: sfx.scare_knock / sfx.SCARE_LAYERS)
SCARE_DUCK_AFTER = 0.45  # s: the scare's tail ducks 6 dB under the next line from 0.45 s (timeline: knock-hook)
WAV_CEILING = -1.8  # dBTP, this episode's WAV master ceiling (the shared TP_CEILING is -1.5): ffmpeg's AAC at 320k
#   pushes the signature knock take (f0 hook, knock-3) about 0.2 dB over the WAV, so -1.5 gave -1.39 dBTP in the MP4,
#   over the brief's -1.5; -1.8 measured -1.60 (the overshoot is not monotonic: -1.6 gave -1.36, -1.7 gave -1.25)
TP_MAX_MP4 = -1.5  # dBTP the exported MP4 must meet (the brief); check_sound.py tests it (tp_max_mp4)
PHONE_FALLOFF = 0.10  # s: B14's electronic fall-off (rough cut: 0.15 -> 0.10, so 1.0 s of silence holds before 'Now')
B14_SILENCE_MIN = 1.0  # s: B14's total digital silence, from the end of the fall-off to the first sample of 'Now' (script)
FREEZE_PEAK = -7.0  # the stinger: under the scare by true peak and loudness (E1), checked by check_sound
DRONE = {'hook': -31.5, 'bed': -32.0, 'low': -42.0, 'dip': -8.0, 'thin': -3.0}  # drone RMS (dBFS) / moves (dB)


class Mixer(sd.Mixer):
    """sound_design.Mixer, plus a TAIL_FADE fade at the end of every effect and music buffer, and a HEAD_RAMP ramp at
    its start (a hit that starts on sample 0 at full level steps out of silence: 12 samples take the step out, far
    inside the contact's own ~1 ms)."""
    def place(self, bus, t, x, name, **kw):
        if bus != 'voice':
            x = fades(np.asarray(x, float), a=HEAD_RAMP, r=TAIL_FADE)
        return super().place(bus, t, x, name, **kw)


def load():
    beats = json.loads((EP / 'beats.json').read_text())
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    man = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
    wt = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
    assert beats['story_version'] == 2 and tl['story_version'] == 2, 'story v2 only'
    return beats['beats'], tl, man, wt


def kind(sound):
    """'none' | 'voice' | 'cue': what a timeline event's sound text asks of this step."""
    s = sound.strip()
    return 'none' if s.startswith('(none') else 'voice' if s.startswith('(voice') else 'cue'


# ============================================================================ the voices
def place_voices(mx, man):
    """Every clip as it is, on the exact sample audio/voice-track.wav has it on (manifest t0 is rounded to 0.1 ms; a
    +-4 sample search against the voice track recovers the sample), at its manifest pan with the voice track's pan law
    (sound_design.stereo). Returns the lines in time order, and the voice stem's largest difference from the track."""
    track, sr = sf.read(EP / 'audio' / 'voice-track.wav', dtype='float64')
    assert sr == SR and len(track) == mx.n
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
        mx.place('voice', L['t'], y, L['name'], pan=m['pan'],
                 anchor=f"manifest t0 {m['t0']} (sample {L['i0']}, as in audio/voice-track.wav)",
                 note=f"{m['speaker']}: '{m['text']}' as rendered at step 2 (its gain, EQ and any wall muffle already in the clip; "
                      f"nothing added here), pan {m['pan']:+.2f}" + (' (the door side, left of centre)' if m['pan'] < 0 else ' (centred)'))
        lines.append(L)
    lines.sort(key=lambda L: L['t'])
    residual = float(np.abs(mx.bus['voice'] - track).max())
    return lines, residual


# ============================================================================ the build
def build():
    beats, tl, man, wt = load()
    B = {b['id']: b for b in beats}
    EV = {e['id']: e['t'] for e in tl['events']}
    SOUND = {e['id']: e['sound'] for e in tl['events']}
    CUTS = sorted(c['t'] for c in tl['cuts'])
    total = float(tl['duration'])
    assert abs(total - B['B20']['end']) < 1e-6 and abs(total * 30 - tl['frames']) < 1e-6

    mx = Mixer(total)
    mx.keep = []
    # ------------------------------------------------ voices
    lines, voice_residual = place_voices(mx, man)
    mx.set_duck()
    words = [(w['start'], w['end'], w['w'], l['beat']) for l in wt for w in l['words']]

    def next_word(t):  # the next spoken word's onset after t
        return min(s for s, e, w, b in words if s > t + 1e-6)

    def cut_after(t):
        return min(c for c in CUTS if c > t + 1e-6)
    door_pan = {L['m']['pan'] for L in lines if L['m']['beat'] == 'B18'}
    assert len(door_pan) == 1
    door_pan = door_pan.pop()  # the bedroom door's side (the copies through it): the knocks sit there too

    def ev(eid, x, **kw):  # a sync cue, exactly on its timeline event (fx stem)
        assert kind(SOUND[eid]) == 'cue', f'{eid}: its sound is {SOUND[eid]!r}'
        return mx.place('fx', EV[eid], x, kw.pop('name', eid), event=eid, anchor=f'event {eid}', **kw)

    # ------------------------------------------------ ambience: the room's air at 3:01, until the phone dies
    a0, a1 = EV['card-3h'], EV['phone-dies']
    mx.place('fx', a0, fades(sd.room_tone(a1 - a0 + PAST, 'ep02-room'), a=0.3), 'room tone', rms=-54.5, duck=1.5, end=a1,
             anchor='event card-3h (the cut back to 3:01, 0.3 s fade-in) -> event phone-dies (stops dead)',
             note="quiet apartment air (E2: -54.5 dBFS RMS); none in the 5:59 flash-forward; no fridge hum (it died in Part 1), no "
                  "building hum (no power); cut dead (8 ms) with the phone: 'total digital silence with no room tone'")

    # ------------------------------------------------ B01: the hook = B18's late third knock (the same take)
    KS = [sd.door_knock(f'signature-knock-{i}', sub=True) for i in range(3)]
    dry = sfx.scare_knock(KS[2])
    wet = sd.fft_conv(minphase(dry, hp(SCARE_ROOM_HP, 4)), mx.ir('room')) * undb(SCARE_ROOM)  # (the sub stays dry: a room
    scare = np.zeros((max(len(dry), len(wet)), 2))                                            #  send of it only adds peak)
    scare[:len(dry)] += sfx.pan_bal(dry, door_pan)
    scare[:len(wet)] += wet
    scare = scare * undb(SCARE_PEAK) / np.abs(scare).max()  # the take (dry + room) peaks at SCARE_PEAK
    L = sfx.SCARE_LAYERS
    scare_note = (f"THE LATE THIRD KNOCK, one take: Part 1's signature knock file 3 (door_knock 'signature-knock-2', with its sub) as "
                  f"it is, the door shuddering in its frame (slab on its stop + latch rattle, ~0.36 s, weight {L['shudder']}) and the slab's "
                  f"low-mid ring (clean damped sines 186/231/287 Hz, 7 ms attack, weight {L['ring']}), softly saturated together (tanh "
                  f"{L['drive']}) so it is the loudest sound on a phone too, plus the scare's sub drop (64 -> 31 Hz, rings ~1 s, weight "
                  f"{L['sub']}); dry and close, {SCARE_PEAK} dBFS before the master (dry + room), room {SCARE_ROOM} dB (high-passed at "
                  f"{SCARE_ROOM_HP:.0f} Hz), on the bedroom door's side "
                  f"(pan {door_pan:+.2f}); its tail ducks 6 dB under the next line from {SCARE_DUCK_AFTER} s")
    ev('knock-hook', scare, duck=6, duck_after=SCARE_DUCK_AFTER, note=scare_note + ' (frame 0: the same take as knock-3)')
    tick = sd.brass_tick()  # the [TELL]'s tick: Part 1's file, every blink
    ev('blink-hook', tick, peak=-20, note="tiny dry brass tick as the peephole blinks on 'me.' (3-10 kHz: above the muffled copy)")

    # ------------------------------------------------ B03: the closet opens
    swing = EV['coats-sway'] - EV['latch']  # the latch to the cut where the coats still sway (closetOpen 0.35-1.20)
    ev('latch', sfx.closet_open(swing), peak=-17, room=('room', -18),
       note=f'the latch gives (the closet latch file), then a short hinge creak through the {swing:.2f} s swing (EASE.inOut), the slats '
            'chattering a little as the leaf kicks')
    hd = min(0.5, next_word(EV['coats-sway']) - EV['coats-sway'] - 0.25)
    ev('coats-sway', sfx.hanger_rattle('hangers-b03', amount=0.6, dur=hd), peak=-21, room=('room', -18), duck=3,
       note=f'wire hangers clink on the rod as the air moves ({hd:.2f} s), then dead quiet (room tone only, no hum)')
    # ------------------------------------------------ B04: the blink
    ev('blink-wall', tick, peak=-20, note='the same dry brass tick on the close of the slow blink')
    # ------------------------------------------------ B05 / B10: the rule strips
    for eid, seed in (('strip-2-in', 'rule-strip-2'), ('strip-4-in', 'rule-strip-4')):
        d = min(0.24, next_word(EV[eid]) - EV[eid] - 0.01)
        lvl = -22 + sd.seeded(seed + '-level').normal(0, 0.8)
        ev(eid, sfx.strip_slide(seed, d), peak=lvl, room=('room', -20), duck=4, duck_after=0.03,
           note=f'paper rustle as the rule strip slides in ({d:.2f} s, seeded variation)')
    for eid, seed in (('circle-rule2', 'marker-rule2'), ('circle-rule4', 'marker-rule4')):
        lvl = -27 + sd.seeded(seed + '-level').normal(0, 0.8)
        ev(eid, sfx.marker_squeak(seed), peak=lvl,
           note='felt-tip marker squeak as the red circle draws (0.4 s, as the circle; high-passed at 1.8 kHz, the squeal near 3.1 kHz: over '
                'the word, above the narrator\'s strongest band)')
    # ------------------------------------------------ B08: the friend gag
    bd = min(0.22, next_word(EV['boop']) - EV['boop'] - 0.05)
    boop = ev('boop', sfx.comic_boop(bd), peak=-17, note=f"small comic 'boop' just after 'wall?' ({bd:.2f} s, over before the next line); the drone dips under it")
    # ------------------------------------------------ B11: the switch
    for eid, seed, up in (('click-1', 'switch-down', False), ('click-2', 'switch-up', True)):
        lvl = -15 + sd.seeded(seed + '-level').normal(0, 0.8)
        ev(eid, sfx.wall_switch(seed, up), peak=lvl, room=('room', -18),
           note=f"light-switch click {eid[-1]} ({'up' if up else 'down'}) over dead silence: no hum comes back")
    # ------------------------------------------------ B12-B13
    womp = sd.womp()  # Part 1's womp file
    assert EV['womp'] + len(womp) / SR < EV['race-start'], 'the womp must be over before the time-lapse'
    ev('womp', womp, peak=-18, note="tiny sad 'womp' just after 'nuggets.' (Part 1's womp file); over before the time-lapse")
    wd = EV['race-lands'] - EV['race-start']
    ev('race-start', sfx.timelapse_whoosh(wd + PAST), peak=-24, duck=6, duck_after=0.05, end=EV['race-lands'],
       note=f'a soft time-lapse whoosh under the lead and the line ({wd:.2f} s), ducked 6 dB under the narrator; it stops dead (8 ms) on '
            'race-lands as the clock lands: then silence')
    # ------------------------------------------------ B14: the phone dies
    ev('phone-dies', sfx.phone_falloff(dur=PHONE_FALLOFF), peak=-22,
       note=f'a tiny electronic fall-off as the phone dies ({PHONE_FALLOFF:.2f} s); then total digital silence (>= 1.0 s before '
            "'Now', the script): room tone and drone cut dead on this frame")
    # ------------------------------------------------ B17: the stamp
    ev('stamp', sfx.stamp_thud(), peak=-11, duck=6, duck_after=0.035,
       note="the stamp's dry thud on 'voice.' (Part 1's stamp desk and paper, no sub: a hit on a spoken word); its tail ducks 6 dB")
    # ------------------------------------------------ B18: the knocks
    for eid, k in (('knock-1', 0), ('knock-2', 1)):
        ev(eid, sfx.pan_bal(KS[k], door_pan), peak=SIG_PEAK, room=('room', SIG_ROOM), duck=5, duck_after=0.04,
           note=f"signature knock {k + 1} (Part 1's file, with its sub) on Milo's bedroom door, left of centre (pan {door_pan:+.2f})")
    ev('knock-3', scare, duck=6, duck_after=SCARE_DUCK_AFTER, note=scare_note + '; the loudest sound in the episode; its tail rings into the 0.5 s hold')
    ev('blink-door', tick, peak=-20, note="the same dry brass tick as the peephole blinks on 'me.'")
    # ------------------------------------------------ B19: the knob
    turn = EV['knob-turned'] - EV['knob-grab']
    knob = sfx.knob_rattle(turn, turn + 0.06)  # (the twist eases off on knob-turned: over before the freeze, nothing to cut)
    assert EV['knob-grab'] + len(knob) / SR < EV['freeze'], 'the knob must be over before the freeze'
    ev('knob-grab', knob, peak=-18, duck=24, duck_after=0.03, duck_env=mx.fast_duck,
       note=f"a knob rattle as the hand closes on it on 'too.': the grab's clack (30 ms let through), the loose knob rattling and the "
            f"{turn:.2f} s quarter turn easing off on knob-turned, under a fast 24 dB duck while 'too.' sounds and in the clear right "
            "after it; over before the freeze")
    # ------------------------------------------------ B20: the freeze
    ev('freeze', sfx.freeze_hit(), peak=FREEZE_PEAK, duck=8, duck_after=0.25,
       note="the freeze stinger: a 0.5 s dry hit with a short tail (crack, deep boom 72 -> 34 Hz, a clean 186-287 Hz body for phones, a "
            "short high string stab); its tail ducks 8 dB under the CTA; no music after it")

    # ------------------------------------------------ music: one drone, 0.0 -> the phone dies
    t_end = EV['phone-dies']
    d = sd.drone(t_end + PAST, 'ep02-drone')
    d = d / np.sqrt(np.mean(d ** 2))
    thin = minphase(d, hp(200, 2))
    thin = thin / np.sqrt(np.mean(thin ** 2)) * undb(DRONE['thin'])
    tt = t_(len(d))
    c03, c07, c08, c13, c14 = EV['card-3h'], B['B07']['start'], B['B08']['start'], EV['race-start'], B['B14']['start']
    c07, c08, c14 = cut_after(c07 - 0.05), cut_after(c08 - 0.05), cut_after(c14 - 0.05)  # the picture cuts the beats start on
    k = np.interp(tt, [0, c07, c07 + XFADE, c08, c08 + XFADE], [0, 0, 1, 1, 0])  # 'Drone thins out' (B07), back for B08
    y = d * np.cos(k * np.pi / 2)[:, None] + thin * np.sin(k * np.pi / 2)[:, None]  # (equal power: no dip mid-fade)
    tb, be = EV['boop'], EV['boop'] + bd
    g = np.interp(tt, [0, c03, c03 + XFADE, tb - 0.06, tb, be + 0.05, be + 0.25, c13, c14, t_end + 1],
                  [DRONE['hook'], DRONE['hook'], DRONE['bed'], DRONE['bed'], DRONE['bed'] + DRONE['dip'], DRONE['bed'] + DRONE['dip'],
                   DRONE['bed'], DRONE['bed'], DRONE['low'], DRONE['low']])
    bed = fades(y * undb(g)[:, None], a=0.6)
    drone_bed = bed.copy()
    lvl = lambda a, b: rms_db(bed[n_(a):n_(b)])
    mx.place('music', 0.0, bed, 'dark drone', duck=10, end=t_end,
             anchor='0.0 -> event phone-dies (stops dead, 8 ms)',
             note=f"one low dark drone (original): quiet in the hook (0.6 s fade-in; this stretch of the drone measures "
                  f"{lvl(0.6, c03):.0f} dBFS RMS before ducking), low and steady from the cut back to 3:01 ({lvl(c03 + XFADE, c07):.0f} "
                  f"dBFS RMS to B07), thinning out in B07 (its body high-passed away, a 1 s crossfade; back "
                  f"over 1 s from B08's cut), dipping {-DRONE['dip']:.0f} dB under B08's boop, fading down through B13 to "
                  f"{DRONE['low']:.0f}, cut dead with the phone; ducked 10 dB under the voices, then held 15-20 dB under every line")
    spans = [(L['t'], L['t1']) for L in lines]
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
        eid, kd = e['id'], kind(e['sound'])
        if kd != 'cue':
            if eid in placed:
                errors.append(f"{eid}: its sound is {e['sound']!r} but a cue is placed on it")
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
    master_mix, stats = sd.master(mix, ceiling=WAV_CEILING)
    return dict(mx=mx, master=master_mix, stats=stats, lines=lines, EV=EV, B=B, tl=tl, man=man, wt=wt, total=total,
                duck_report=duck_report, drone_bed=drone_bed, voice_residual=voice_residual, door_pan=door_pan)


# ============================================================================ reports
def hard_cuts(R):
    """Every scripted dead stop (a cue cut on its end, through an 8 ms fade) and the file's end: time, what stops, the
    stem, the fade length as built, and on the stem the level in the 10 ms before and after (the stopped stem alone)."""
    mx, total = R['mx'], R['total']
    rows = {}
    for c in mx.cues:
        if c['hard_end']:
            rows.setdefault((round(c['end'], 4), c['stem']), []).append(c['id'])
    out = []
    for (t, stem), ids in sorted(rows.items()):
        x = mono(mx.bus[stem])
        i = n_(t)
        out.append({'t': t, 'stem': stem, 'stops': ids, 'fade_ms': HARD_CUT_FADE * 1000, 'music': stem == 'music',
                    'rms_10ms_before_db': round(rms_db(x[i - n_(0.010):i]), 1), 'rms_10ms_after_db': round(rms_db(x[i:i + n_(0.010)]), 1)})
    for stem in sd.STEMS:
        x = mono(mx.bus[stem])
        out.append({'t': round(total, 4), 'stem': stem, 'stops': ['end of file'], 'fade_ms': HARD_CUT_FADE * 1000, 'music': stem == 'music',
                    'rms_10ms_before_db': round(rms_db(x[-n_(0.010):]), 1), 'last_sample': float(np.abs(mx.bus[stem][-1]).max())})
    return out


def per_line(R):
    """Per voice line (over the clip, mean power): the voice, the music as built before any ducking (the drone bed) and
    as mixed, the ducking depth (bed - mixed), the music and the effects under the voice."""
    mx, bed = R['mx'], mono(R['drone_bed'])
    v, mu, fx = mono(mx.bus['voice']), mono(mx.bus['music']), mono(mx.bus['fx'])
    out = []
    for L in R['lines']:
        i0, i1 = L['i0'], L['i0'] + len(L['y'])
        pv = rms_db(v[i0:i1])
        b = rms_db(bed[i0:min(i1, len(bed))]) if i0 < len(bed) else -240.0
        m, f = rms_db(mu[i0:i1]), rms_db(fx[i0:i1])
        out.append({'line': L['name'], 't0': round(L['t'], 4), 't1': round(L['t1'], 4), 'voice_rms_db': round(pv, 1),
                    'music_bed_rms_db': round(b, 1) if b > -200 else None, 'music_rms_db': round(m, 1) if m > -200 else None,
                    'duck_depth_db': round(b - m, 1) if b > -200 and m > -200 else None,
                    'music_under_voice_db': round(pv - m, 1) if m > -200 else None,
                    'fx_under_voice_db': round(pv - f, 1) if f > -200 else None})
    return out


def big_hits(R):
    """The hits, each as placed (its own audio, dry + room, ducked as mixed), before the master: peak, true peak and max
    momentary loudness, full range and through a 250 Hz high-pass (the phone test). The scare (knock-3, and the hook,
    the same take) must top every other hit; check_sound.py tests it against every voice line after the master."""
    mx = R['mx']
    rows = {}
    for (name, bus, i0, y), c in zip(mx.keep, mx.cues):
        if bus == 'fx' and c['event'] in ('knock-hook', 'knock-1', 'knock-2', 'knock-3', 'stamp', 'freeze', 'phone-dies', 'latch'):
            yy = (y if y.ndim == 2 else sd.stereo(y))[:n_(2.0)]
            h = minphase(yy, hp(250, 4))
            rows[c['event']] = {'t': round(i0 / SR, 3), 'peak_dbfs': round(peak_db(yy), 2),
                                'true_peak_dbtp': round(20 * np.log10(sd.oversampled_peak(yy).max() + 1e-12), 2),
                                'momentary_max_lufs': round(momentary_max(yy), 2), 'hp250_peak_dbfs': round(peak_db(h), 2),
                                'hp250_momentary_max_lufs': round(momentary_max(yy, 250), 2)}
    sc = rows['knock-3']
    wins = {col: all(sc[col] >= v[col] for k, v in rows.items() if k not in ('knock-3', 'knock-hook'))
            for col in ('peak_dbfs', 'momentary_max_lufs', 'hp250_peak_dbfs', 'hp250_momentary_max_lufs')}
    return {'rows': rows, 'scare_tops_every_other_hit': wins,
            'note': 'each cue as placed (dry + its room, ducked as mixed), before the master gain; knock-hook and knock-3 are the same take'}


def momentary_max(x, hpf=None):
    """Max momentary loudness (BS.1770, 400 ms, ffmpeg ebur128) of a stereo cue in 0.5 s of silence each side,
    optionally through a 4th-order high-pass (the phone test: 250 Hz)."""
    import re
    import subprocess
    x = np.asarray(x, float)
    x = x if x.ndim == 2 else np.stack([x, x], 1)
    if hpf:
        x = minphase(x, hp(hpf, 4))
    z = np.concatenate([np.zeros((n_(0.5), 2)), x, np.zeros((n_(0.5), 2))])
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
                        'ebur128=framelog=info', '-f', 'null', '-'], input=z.astype(np.float32).tobytes(), capture_output=True, check=True)
    ms = [float(v) for v in re.findall(r'\bM:\s*(-?[\d.]+)', p.stderr.decode())]
    return max(ms) if ms else None


def silences(R):
    """The scripted silences, on the stems as built: B14 (from the end of the phone's fall-off, fx and music exact
    digital silence; the lines play over it), B14's total digital silence before 'Now' (the script: 1.0 s from the end
    of the fall-off to the first sample of 'Now it can move.', the whole mix) and the hold before B18's knocks (E1: the
    whole mix silent >= 1.0 s before the scare's run starts). Returns the windows check_sound.py tests (with what each
    window's end is: an event id or a time) and the measurements."""
    mx, EV, lines = R['mx'], R['EV'], R['lines']
    end_of = {c['event']: c['end'] for c in mx.cues if c['event'] in ('phone-dies', 'stamp')}
    fx_mu = mono(mx.bus['fx']) + mono(mx.bus['music'])
    v = mono(mx.bus['voice'])
    now = min(L['t'] for L in lines if L['t'] >= end_of['phone-dies'])  # the first sample of 'Now it can move.'
    out = []
    for name, s0, s1, need, end_ref in (
            ("B14: the phone dies -> total digital silence (no room tone), 'the lines over silence'", end_of['phone-dies'], EV['stamp'], 0.0, 'stamp'),
            ("B14: total digital silence from the end of the phone's fall-off to the first sample of 'Now' (the script: 1.0 s)",
             end_of['phone-dies'], now, B14_SILENCE_MIN, round(now, 4)),
            ("B17's hold before B18's knocks (E1: the silence before the biggest scare)", end_of['stamp'], EV['knock-1'], 1.0, 'knock-1')):
        i0, i1 = n_(s0), n_(s1)
        v_end = max([L['t1'] for L in lines if L['t1'] <= s1] + [s0])
        v_start = min([L['t'] for L in lines if L['t'] >= s0] + [s1])
        mix_quiet_from = max(s0, v_end) if need else s0
        mix_quiet_to = s1 if need else v_start
        j0, j1 = n_(mix_quiet_from), n_(mix_quiet_to)
        out.append({'name': name, 'start_s': round(s0, 4), 'end_s': round(s1, 4), 'stems_silent_s': round(s1 - s0, 3),
                    'fx_music_max': float(np.abs(fx_mu[i0:i1]).max()),
                    'mix_silent_span_s': [round(mix_quiet_from, 4), round(mix_quiet_to, 4)], 'mix_silent_s': round(mix_quiet_to - mix_quiet_from, 3),
                    'voice_max_in_mix_silent_span': float(np.abs(v[j0:j1]).max()) if j1 > j0 else 0.0, 'mix_silent_min_s': need,
                    'end_ref': end_ref})
    return out


def check_config(R, sil):
    """What check_sound.py needs to know about Part 2 v2 (derived from the timeline and this build)."""
    ev = R['tl']['events']
    starts = [w['start'] for l in R['wt'] for w in l['words']]
    voice = [e['id'] for e in ev if kind(e['sound']) == 'voice']
    return {'episode': 'dont-open-the-door/ep02', 'story_version': 2, 'written_by': 'src/sound.py (derived from edit/timeline.json and the build)',
            'none_events': [e['id'] for e in ev if kind(e['sound']) == 'none'],
            'voice_events': voice,
            'voice_onset_events': [e['id'] for e in ev if e['id'] in voice and not any(abs(s - e['t']) < 1e-3 for s in starts)],
            'offset_events': {k: list(v) for k, v in OFFSET_EVENTS.items()},
            'silence': [{'name': s['name'], 'start': s['start_s'], 'end': s['end_ref'], 'mix_silent_min_s': s['mix_silent_min_s'], 'from': 'start'}
                        for s in sil],
            'mp4_marks': ['knock-hook', 'knock-1', 'knock-3', 'freeze'], 'tp_max_mp4': TP_MAX_MP4,
            'faint_beds': [],
            'music_under_voice_db': [15.0, 20.0],
            'hit_prefixes': ['knock'],
            'biggest_scare': 'knock-3', 'stinger': 'freeze', 'stinger_margin_db': 1.0,
            'events_png': {'rows': 4, 'cuts': True}}


def main():
    R = build()
    mx = R['mx']
    sd.write(EP, R['master'], mx.bus, mx.cues, R['stats'])
    doc = json.loads((EP / 'edit' / 'sound_cues.json').read_text())
    hc, pl, hits, sil = hard_cuts(R), per_line(R), big_hits(R), silences(R)
    doc.update({'episode': 'Don\'t Open The Door, Part 2 ("Your Own Voice"), story v2', 'story_version': 2,
                'built_by': 'series/dont-open-the-door/ep02/src/sound.py',
                'length_s': round(len(R['master']) / SR, 4), 'faint_beds': [],
                'hard_cuts': hc, 'music_hard_cuts': [r for r in hc if r['music']],
                'per_line': pl, 'music_adjusted_under_lines': R['duck_report'], 'big_hits': hits, 'silences': sil,
                'no_cta_bed': "The creator's decision at the rough-cut approval: the CTA stays over silence, no CTA music bed. B20's music "
                              "is 'Stinger only' and its sfx 'the CTA over silence (no CTA bed: the creator's decision at the rough cut)'; "
                              "timeline: 'no music after it'. After the freeze stinger the music stem is exact digital silence.",
                'voice_placement': {'voice_stem_vs_voice_track_max_abs': R['voice_residual'],
                                    'lines': {L['name']: {'sample': L['i0'], 'residual_vs_voice_track_db': L['match_db']} for L in R['lines']}}})
    (EP / 'edit' / 'sound_cues.json').write_text(json.dumps(doc, indent=1))
    (EP / 'edit' / 'sound_check_config.json').write_text(json.dumps(check_config(R, sil), indent=1))
    st = R['stats']
    print(f"master: gain {st['gain_db']:+.2f} dB, limiter max {st['limiter_max_gr_db']:.2f} dB, {st['I']} LUFS, LRA {st['LRA']}, TP {st['TP']} dBTP, "
          f"{len(R['master']) / SR:.4f} s")
    for b in sd.STEMS:
        x = mx.bus[b]
        print(f'stem {b}: peak {peak_db(x):.2f} dBFS, true peak {20 * np.log10(sd.oversampled_peak(x).max() + 1e-12):.2f} dBTP')
    print(f"voice stem vs audio/voice-track.wav: max |diff| {R['voice_residual']:.2e}")
    print(f"cues: {sum(1 for c in mx.cues if c['stem'] != 'voice')} effect/music cues ({sum(1 for c in mx.cues if c['event'])} on timeline events), "
          f"{sum(1 for c in mx.cues if c['stem'] == 'voice')} voice clips")
    print('hard cuts:')
    for r in hc:
        print(f"  {r['t']:8.4f} {r['stem']:5s} fade {r['fade_ms']:.0f} ms  {r['stops']}  10 ms before {r['rms_10ms_before_db']} dB")
    print('per line (voice / music bed / music / duck depth / music under / fx under):')
    for r in pl:
        print(f"  {r['line']:24s} {r['voice_rms_db']:6.1f} {str(r['music_bed_rms_db']):>6s} {str(r['music_rms_db']):>6s} {str(r['duck_depth_db']):>5s} "
              f"{str(r['music_under_voice_db']):>5s} {str(r['fx_under_voice_db']):>5s}")
    print('big hits:')
    for k, r in sorted(hits['rows'].items(), key=lambda kv: kv[1]['t']):
        print(f'  {k:12s} {r}')
    print('  scare tops every other hit:', hits['scare_tops_every_other_hit'])
    for s in sil:
        print('silence:', s)


if __name__ == '__main__':
    main()
