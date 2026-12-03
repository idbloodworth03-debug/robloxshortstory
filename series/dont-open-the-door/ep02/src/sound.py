#!/usr/bin/env python3
"""Part 2 ("Your Own Voice"): every sound effect, the ambience, the music beds, the mix and the master
(production/VIDEO_RULES.md Part E), synthesized locally: no samples, no downloads, nothing paid.

    tools/animatic/.venv/bin/python series/dont-open-the-door/ep02/src/sound.py
    then: tools/animatic/.venv/bin/python tools/animatic/check_sound.py series/dont-open-the-door/ep02 (the H1 checks)

The spec is each beat's "sfx" and "music" in beats.json and each sync event's "sound" in edit/timeline.json.
  * Every timeline event with a sound gets its cue placed ON the event time read from edit/timeline.json; events whose
    sound is '(none)' or '(voice ...)' get no effect cue (the build refuses either mistake). Other cues hang off word
    times (audio/word_times.json), measured points in the voice clips, or beat edges. No time is typed in by hand.
  * Voices: the finished 48 kHz clips of audio/lines (manifest.json), placed as they are at their t0 (at the exact sample
    audio/voice-track.wav has them on; gain_db is already in each clip). Mom's phone voice sits a little right of centre
    (the phone between the boys); every other voice, and the closet's copy of Mom, is centred. One mix trim: B23's
    double (phone + closet copy) goes 2 dB down as a pair (LINE_TRIM_DB: its coherent sum was 3.4 LU over every line),
    and is held silent until 10 ms before the pickup click (gate_env), so the call connects before her first 'S'.
  * The heartbeat is B14's music (BEAT_SHEET): it starts after the sting and ends at the hard cut to B15, where the low
    thud takes over; then one beat a second under the CTA (sfx.heartbeat_phone: with a 300-470 Hz body a phone plays).
    Every effect and music buffer ends through a 10 ms fade.
  * The signature knock is the SAME three files as Part 1 (sound_design.door_knock, seeds 'signature-knock-0/1/2'):
    the series' sound logo. B25's knocks are those files again, heard through Mom's phone (src/sfx.py); knock-9 is the
    loudest sound on full range and on a phone, every voice line included (K9_SUB / K9_DRIVE, checked in big_hits).
  * The closet's murmur (B02, B18-B20) is Milo's own voice: Kokoro am_adam, rendered once into audio/murmur/ (so every
    build is identical), -2 semitones and the plaster chain of DOOR-MILO, then low-passed at 700 Hz (VIDEO_RULES E2,
    faint but audible) and looped, quieter and quieter; it stops dead (8 ms) on ring-1.
  * Mix and master as Part 1 (sound_design.Mixer / duck_music_to_target / master): voice-keyed ducking, music held 15-20
    dB under every line (the faint beds the script calls faint excepted), -14.0 LUFS, -1.5 dBTP.

Writes final/stems/{voice,fx,music}.wav (48 kHz stereo 24-bit), final/mix.wav (the master, 24-bit),
edit/sound_cues.json (the cue sheet: every cue's stem, time, anchor, peak, duck and purpose, the master's numbers, the
big-hit loudness table and the murmur levels) and edit/sound_check_config.json (what check_sound.py needs to know about
this episode, derived from the timeline).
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
from sound_design import SR, n_, t_, undb, peak_db, mono, fades, minphase, lp, hp, HARD_CUT_FADE, XFADE  # noqa: E402

MURMUR_DIR = EP / 'audio' / 'murmur'
MURMUR_TEXTS = (('goodbye', 'Love you, Mom. Drive safe.'), ('practice', "Mom? It's me..."))  # Milo's real goodbye, then
#   the closet practising him for Mom (SCRIPT.md, B18 sfx)
MURMUR_SPEED = 0.9  # slower than DOOR-MILO's 1.0: 'too low and slow to make out'
MURMUR_B02_AFTER = 0.40  # s after knock-3: the B02 murmur starts clear of the knock's hit (at +0.15 it was buried under it)
FAINT_BEDS = ('B09', 'B17', 'B18', 'B19', 'B20', 'B27')  # beats whose music the script calls faint: un-ducked, exempt
#   from the 15-20 dB band (VIDEO_RULES E1); listed in the checklist and in edit/sound_check_config.json
OFFSET_EVENTS = {'dead-air': (40, 12000)}  # event -> the band of what stops on it (room tone, and the rising tone)
TAIL_FADE = 0.010  # s: every effect and music buffer ends through a 10 ms fade (a sub sine cut at its buffer's end clicks)
PAST = 0.05  # s: a bed that stops dead is made this much longer than its stop, so the Mixer cuts it there (8 ms, hard_end)
class Mixer(sd.Mixer):
    """sound_design.Mixer, plus a TAIL_FADE fade at the end of every effect and music buffer."""
    def place(self, bus, t, x, name, **kw):
        if bus != 'voice':
            x = fades(np.asarray(x, float), r=TAIL_FADE)
        return super().place(bus, t, x, name, **kw)


def load():
    beats = json.loads((EP / 'beats.json').read_text())['beats']
    tl = json.loads((EP / 'edit' / 'timeline.json').read_text())
    man = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
    wt = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
    return beats, tl, man, wt


# ============================================================================ the murmur
def murmur_raw():
    """The two murmur sentences, raw Kokoro output (24 kHz), rendered once and kept in audio/murmur/ (the build reads
    them from there, so it never depends on the TTS being bit-identical between runs)."""
    MURMUR_DIR.mkdir(parents=True, exist_ok=True)
    need = [(k, txt) for k, txt in MURMUR_TEXTS if not (MURMUR_DIR / f'{k}.wav').exists()]
    if need:
        import onnxruntime as ort
        from kokoro_onnx import Kokoro
        import make_animatic as MA
        so = ort.SessionOptions()
        so.intra_op_num_threads, so.inter_op_num_threads = 2, 1  # (a shared 4-CPU machine)
        sess = ort.InferenceSession(str(TOOLS / 'models' / 'kokoro-v1.0.int8.onnx'), so, providers=['CPUExecutionProvider'])
        k = Kokoro.from_session(sess, str(TOOLS / 'models' / 'voices-v1.0.bin'))
        for key, txt in need:
            x, sr = k.create(txt, voice='am_adam', speed=MURMUR_SPEED, lang='en-us')
            sf.write(MURMUR_DIR / f'{key}.wav', MA.trim_silence(np.asarray(x, np.float32)), sr, subtype='FLOAT')
            print(f'murmur: rendered {key!r} ({txt}) with Kokoro am_adam x{MURMUR_SPEED}')
    return {k: sf.read(MURMUR_DIR / f'{k}.wav', dtype='float32')[0] for k, _ in MURMUR_TEXTS}


def murmur_loop():
    """One loop of the murmur at 48 kHz: the goodbye, 0.35 s, the practice line, 0.55 s. DOOR-MILO's treatment
    (-2 semitones, src/voices.py's 'plaster' chain), then through the coats: low-passed at 700 Hz (3rd order)."""
    import make_animatic as MA
    import importlib.util
    spec = importlib.util.spec_from_file_location('ep02_voices', HERE / 'voices.py')
    V = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(V)
    raw = murmur_raw()
    r = 2 ** (-2 / 12)
    parts = []
    for key, _ in MURMUR_TEXTS:
        x = raw[key]
        y = MA.ffmpeg_filter(x, 24000, f'asetrate={24000 * r:.0f},aresample=24000,atempo={1 / r:.5f}')
        y = MA.ffmpeg_filter(y, 24000, V.FX['plaster'])
        y = minphase(sd.resample_2x(y), sd.chain(lp(700, 3), hp(90, 2), sd.bump(240, 1.0, 3)))
        parts.append(fades(y, a=0.02, r=0.06))
    gap1, gap2 = np.zeros(n_(0.35)), np.zeros(n_(0.55))
    return np.concatenate([parts[0], gap1, parts[1], gap2])


def murmur_bed(dur, start_db, end_db, per_loop_db=0.0):
    """`dur` s of the murmur loop, its level falling from start_db to end_db (dB re the loop's own peak) and another
    per_loop_db at each new loop: quieter and quieter."""
    loop = murmur_loop()
    n = n_(dur)
    reps = int(np.ceil(n / len(loop)))
    x = np.concatenate([loop * undb(per_loop_db * i) for i in range(reps)])[:n]
    return x * undb(np.linspace(start_db, end_db, n))


# ============================================================================ helpers
def speech_end(line, thr_db=-30.0):
    """Where a voice clip's speech really ends (s on the timeline): its last 5 ms frame within thr_db of its peak."""
    y = line['y']
    k = n_(0.005)
    e = np.sqrt(np.convolve(y ** 2, np.ones(k) / k, 'same'))
    return line['t'] + np.nonzero(e > e.max() * undb(thr_db))[0][-1] / SR


def longest_pause(line, thr_db=-30.0, min_s=0.06):
    """(start, end) on the timeline of the longest internal pause of a voice clip (5 ms RMS under thr_db re its peak)."""
    y = line['y']
    k = n_(0.005)
    e = np.sqrt(np.convolve(y ** 2, np.ones(k) / k, 'same'))
    q = e < e.max() * undb(thr_db)
    loud = np.nonzero(~q)[0]
    best, i = (0, 0), loud[0]
    while i < loud[-1]:
        if q[i]:
            j = i
            while q[j]:
                j += 1
            if j - i > best[1] - best[0]:
                best = (i, j)
            i = j
        else:
            i += 1
    if (best[1] - best[0]) / SR < min_s:
        raise SystemExit('sound: no pause found in the line')
    return line['t'] + best[0] / SR, line['t'] + best[1] / SR


# Mix trims on whole voice lines (dB), the one fader move on the approved voice: B23's phone line and the closet's
# sample-aligned copy add up coherently to -12.8 LUFS / -0.2 dBTP, 3.4 LU over every other line (all -16.2 LUFS,
# -5 dBTP) and 3.6 dB of master limiting on the episode's best scare (E3 aims for <= 2 dB). -2 dB on both copies keeps
# the closet's copy 1.5 dB over the phone (SCRIPT: 'a little LOUDER, so the double is unmistakable') and the double
# still the loudest line (+1.4 LU), with the limiting under 2 dB.
LINE_TRIM_DB = {'B23': -2.0}
# Knock-9 (VIDEO_RULES E2: the loudest sound on full range AND on a phone). Its phone part and its sub share one -2 dBFS
# peak; with the sub at weight 0.8 the sub took about 3 dB of the peak a phone hears, and through a 250 Hz high-pass the
# narration around the knock was about 3 LU louder than it. The sub is trimmed to 0.3 (it still rings about 1 s, 64 ->
# 31 Hz: its energy over 1 s matches the signature knocks' sub) and the speaker's amplifier clips too (drive 2.5): a
# denser buzz while the knock is loud. Limiting stays under 2 dB; big_hits / scare_vs_voices measure it.
K9_SUB, K9_DRIVE = 0.3, 2.5
K9_DUCK_AFTER, K9_TAIL_DUCK = 0.25, 6.0  # the knock rings on into Mom's 'Hold on' (0.28 s after it): its tail ducks
#   6 dB under her from 0.25 s in (as E1 ducks the stinger's boom), so her first word stays clear
FRIDGE_UPPER_DB = -3.0  # the B27 fridge's 300-600 Hz harmonics against the rest of its hum (sfx.fridge_hum_phone)
HB_BODY_DB = 0.0  # the heartbeat's 300-470 Hz body against its chest layers (sfx.heartbeat_phone)
FREEZE_TRIM_DB = -1.2  # the stinger (boom -8 and screech -11.5, E1) trimmed together, so its peak stays >= 1 dB under
#   knock-9's after the master (knock-9 sits on the limiter's ceiling; the untrimmed stinger came within 0.06 dB of it)


# Mix-side gates on whole voice lines: beat -> the time (s) the line may be heard from. B23: the call connects on the
# pickup click (SCRIPT: 'A pickup click ends the ringback', then her voice), but the clip's first 'S' (mostly the dry
# closet copy) starts about 32 ms before the click. Both copies are held silent until GATE_LEAD before the click and
# open with a GATE_RAMP raised cosine (half open on the click), so the click comes first; clip and t0 stay as they are.
GATE_LEAD, GATE_RAMP = 0.010, 0.020


def gate_env(t_line, n, t_open):
    """Gain over a line of n samples starting at t_line: 0 until t_open - GATE_LEAD, a raised cosine up to 1 over GATE_RAMP."""
    tt = t_line + t_(n)
    p = np.clip((tt - (t_open - GATE_LEAD)) / GATE_RAMP, 0, 1)
    return 0.5 - 0.5 * np.cos(np.pi * p)


def place_voices(mx, man, gates=None):
    """The voice clips as they are, each on the exact sample audio/voice-track.wav has it on (manifest t0 is rounded to
    0.1 ms; a +-4 sample search against the voice track recovers the sample). gates: {beat: t_open} (see gate_env).
    Returns {(beat, speaker): line}."""
    gates = gates or {}
    track, sr = sf.read(EP / 'audio' / 'voice-track.wav', dtype='float64')
    assert sr == SR
    lines = {}
    for m in man:
        y, sr = sf.read(EP / 'audio' / 'lines' / m['file'], dtype='float64')
        assert sr == SR and y.ndim == 1
        lines[(m['beat'], m['speaker'])] = {'m': m, 'y': y}
    by_t0 = {}
    for key, L in lines.items():
        by_t0.setdefault(L['m']['t0'], []).append(key)
    for t0, keys in by_t0.items():  # (B23's phone line and the closet's copy share one t0: aligned together)
        s = sum(lines[k]['y'] for k in keys)
        i_nom = n_(t0)
        err = {lag: np.sum((track[i_nom + lag:i_nom + lag + len(s)] - s) ** 2) for lag in range(-4, 5)}
        lag = min(err, key=err.get)
        for k in keys:
            lines[k]['i0'] = i_nom + lag
            lines[k]['t'] = (i_nom + lag) / SR
            lines[k]['match_db'] = round(10 * np.log10(err[lag] / np.sum(s ** 2) + 1e-30), 1)
    for (beat, spk), L in sorted(lines.items(), key=lambda kv: kv[1]['t']):
        trim = LINE_TRIM_DB.get(beat, 0.0)
        y = L['y'] * (gate_env(L['t'], len(L['y']), gates[beat]) if beat in gates else 1.0)
        y = (sfx.pan_bal(y) if spk == 'PHONE-MOM' else y) * undb(trim)
        mx.place('voice', L['t'], y, f'{beat} {spk}', anchor=f"manifest t0 {L['m']['t0']} (sample {L['i0']}, as in audio/voice-track.wav)",
                 note=f"{spk} line as rendered at step 2 (gain_db {L['m']['gain_db']} already in the clip)"
                 + (f'; mix trim {trim:+.1f} dB (the double line: see LINE_TRIM_DB)' if trim else '')
                 + (f'; held silent until {GATE_LEAD * 1000:.0f} ms before {gates[beat]:.3f} s, then a {GATE_RAMP * 1000:.0f} ms fade-in '
                    '(the pickup click comes first: see gate_env)' if beat in gates else '')
                 + ('; from the phone, a little right of centre' if spk == 'PHONE-MOM' else '; centred'))
    return lines


def momentary_series(x, hpf=None):
    """Momentary loudness (BS.1770, 400 ms, ffmpeg ebur128) every 100 ms of a stereo buffer, optionally through a
    high-pass (the phone test: 250 Hz, 24 dB/oct). Returns (window end times in s, LUFS)."""
    x = np.asarray(x, float)
    x = x if x.ndim == 2 else np.stack([x, x], 1)
    if hpf:
        x = minphase(x, hp(hpf, 4))
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
                        'ebur128=framelog=info', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    import re
    rows = re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf)', p.stderr.decode())
    return np.array([float(a) for a, _ in rows]), np.array([float(b) if b != '-inf' else -120.0 for _, b in rows])


def momentary_max(x, hpf=None):
    """Max momentary loudness (BS.1770, 400 ms, ffmpeg ebur128) of a stereo cue, optionally through a high-pass
    (the phone test: 250 Hz, 24 dB/oct). The cue sits in 0.5 s of silence each side."""
    x = np.asarray(x, float)
    x = x if x.ndim == 2 else np.stack([x, x], 1)
    if hpf:
        x = minphase(x, hp(hpf, 4))
    z = np.concatenate([np.zeros((n_(0.5), 2)), x, np.zeros((n_(0.5), 2))])
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
                        'ebur128=framelog=info', '-f', 'null', '-'], input=z.astype(np.float32).tobytes(), capture_output=True, check=True)
    import re
    ms = [float(v) for v in re.findall(r'\bM:\s*(-?[\d.]+)', p.stderr.decode())]
    return max(ms) if ms else None


# ============================================================================ the build
def build():
    beats, tl, man, wt = load()
    B = {b['id']: b for b in beats}
    EV = {e['id']: e['t'] for e in tl['events']}
    SOUND = {e['id']: e['sound'] for e in tl['events']}
    WT = {(l['beat'], l['speaker']): l for l in wt}
    total = float(tl['duration'])
    assert abs(total - B['B29']['end']) < 1e-6

    def start(b):
        return B[b]['start']

    def stop(b):
        return B[b]['end']

    def word(beat, w, spk=None):
        ln = WT[(beat, spk)] if spk else next(v for k, v in WT.items() if k[0] == beat)
        return next(x for x in ln['words'] if x['w'] == w)

    mx = Mixer(total)
    mx.keep = []
    # ------------------------------------------------ voices
    lines = place_voices(mx, man, gates={'B23': EV['pickup']})
    mx.set_duck()
    v = mono(mx.bus['voice'])
    narr_peak_b01 = peak_db(v[n_(start('B01')):n_(stop('B01'))])
    first_line = {}
    for (beat, spk), L in lines.items():
        first_line[beat] = min(first_line.get(beat, 1e9), L['t'])

    def line(beat):
        return next(L for (b, s), L in lines.items() if b == beat and 'sync_of' not in L['m'])

    def ev(eid, bus, x, **kw):  # a sync cue, exactly on its timeline event
        assert not SOUND[eid].startswith('(none)') and not SOUND[eid].startswith('(voice'), eid
        return mx.place(bus, EV[eid], x, kw.pop('name', eid), event=eid, anchor=f'event {eid}', **kw)

    # ------------------------------------------------ ambience: room tone only (no fridge hum until B27, no HVAC)
    cut0, cut1, scare = EV['dead-air'], EV['knock-7'], EV['knock-9']
    mx.place('fx', 0.0, fades(sd.room_tone(cut0 + PAST, 'ep02-room-1'), a=0.01), 'room tone', rms=-54.5, duck=1.5, end=cut0,
             anchor='0.0 -> event dead-air (stops dead)', note="quiet apartment air; Part 2 has no fridge hum (it died in Part 1) and no "
             "building hum; cut dead (8 ms) on 'closet'")
    mx.place('fx', scare, fades(sd.room_tone(total - scare + PAST, 'ep02-room-2'), a=0.6), 'room tone (after the big scare)', rms=-58.5,
             end=total, anchor='event knock-9 -> end (cut clean)', note='room tone back, 4 dB quieter after the biggest scare (VIDEO_RULES E2)')
    fr_dur = EV['freeze'] - start('B27') + PAST
    fr = sfx.fridge_hum_phone(fr_dur, FRIDGE_UPPER_DB)
    fr = fr * undb(-14 * (1 - np.clip(t_(len(fr)) / 1.6, 0, 1)) ** 2)  # creeps up over 1.6 s, then holds
    mx.place('fx', start('B27'), fr, 'fridge hum (returns)', rms=-47.0, pan=-0.15, end=EV['freeze'], anchor='beat B27 start -> event freeze (stops dead)',
             note='the fridge hum quietly fades back in for the first time this episode (never explained), with its 300-600 Hz '
             'harmonics so the callback survives a phone speaker; the freeze cuts it (stinger only)')

    # ------------------------------------------------ the signature knock: Part 1's three files (the series' sound logo)
    K = [sd.door_knock(f'signature-knock-{i}', sub=False) for i in range(3)]
    KS = [sd.door_knock(f'signature-knock-{i}', sub=True) for i in range(3)]
    full = -5.6  # dry; with the room send about -5 dBFS placed: about -3 dBFS after the master gain (VIDEO_RULES E2)
    ev('knock-1', 'fx', K[0], peak=narr_peak_b01 - 17, duck=6, room=('room', -17),
       note="signature knock 1 (Part 1's file), no sub, 17 dB under the narrator's peak + 6 dB duck: 'my voice' stays clear")
    ev('knock-2', 'fx', K[1], peak=narr_peak_b01 - 17, duck=6, room=('room', -17), note='signature knock 2, no sub, same treatment')
    ev('knock-3', 'fx', KS[2], peak=full, room=('room', -11), duck=6, duck_after=0.04,
       note='the late third knock, full level with its sub, on the cut to S02; its tail ducks under B02')
    tick = sd.brass_tick()  # the [TELL]'s tick: one file, every blink
    ev('blink-1', 'fx', tick, peak=-20, note="tiny brass tick as the peephole blinks on 'voice' (3-10 kHz, above the voice band)")
    # B02: the murmur from deep in the coats, faint
    t = EV['knock-3'] + MURMUR_B02_AFTER
    mx.place('fx', t, murmur_bed(stop('B02') - t, 0, -3), 'closet murmur (B02, faint)', peak=-27, end=stop('B02'), fade_out=0.12,
             anchor=f'event knock-3 + {MURMUR_B02_AFTER} -> beat B02 end', note="Milo's own voice deep in the coats (Kokoro am_adam, -2 st, plaster + 700 Hz "
             "low-pass): his goodbye 'Love you, Mom. Drive safe.' too low to make out; peak -27 dBFS (E2: about -26), starting clear "
             "of knock-3's hit; uncaptioned, not ducked")
    # ------------------------------------------------ B03: the closet opens
    ev('glint-shut', 'fx', tick, peak=-21, note="the same brass tick as Part 1's glint, as it shuts for good")
    ev('latch', 'fx', sfx.latch_click(), peak=-17, room=('room', -18), duck=4, duck_after=0.03, note='the closet latch gives (brass tongue + leaf)')
    ev('latch', 'fx', sd.knob_creak_closet(), name='latch (knob creak)', peak=-25, room=('room', -18), duck=6, duck_after=0.03,
       end=EV['latch'] + 0.55, fade_out=0.12, note="the closet-knob creak: the SAME file as Part 1's last shot, the knob springing back")
    ev('door-swing', 'fx', sfx.door_swing(), peak=-19, room=('room', -16), duck=5, duck_after=0.03,
       note='the slatted door swung wide: slats chatter as the leaf kicks, hinge creak easing out')
    ev('hangers', 'fx', sfx.hanger_rattle('hangers-b03', amount=0.55, dur=0.45, first=(0.0, 0.03)), peak=-21, room=('room', -18), duck=3,
       note='wire hangers clink on the rod as the coats swing (above the voice band)')
    # ------------------------------------------------ B04-B05: the rules
    ev('beam-note', 'fx', sfx.soft_whoosh(), name='beam-note (whoosh)', peak=-25, duck=4, duck_after=0.03, note='soft beam whoosh onto the note')
    ev('beam-note', 'fx', sd.paper_flutter(), name='beam-note (paper)', peak=-16, room=('room', -18), duck=3, duck_after=0.03,
       note="the torn bottom edge flutters (Part 1's strip-flutter file)")
    ev('piano', 'fx', sd.piano(58.27, 3.2, 'ep02-piano-dont-answer'), peak=-12, duck=8, duck_after=0.05, room=('room', -12),
       note="one low piano note (Bb1, against the A drone) on 'Don't answer'; its ring ducked under the voice")
    ev('dun', 'fx', sd.dun(), peak=-11, duck=8, duck_after=0.05, room=('room', -14), note="the low 'dun' on 'experience'; the pulse drops out on it")
    # ------------------------------------------------ B06-B07: Brody frisks the coats
    for i in range(1, 6):
        eid = f'pat-{i}'
        rv = sd.seeded(eid + '-variation')
        ev(eid, 'fx', sfx.coat_pat(f'ep02-{eid}'), peak=-18 + rv.normal(0, 0.8), pan=-0.22 + 0.09 * (i - 1) + rv.normal(0, 0.02),
           duck=4, duck_after=0.03, room=('room', -18), note='a pat on a padded coat + its hanger clacking (seeded variation: level, clack timing, pan walk)')
    ev('pocket', 'fx', sfx.pocket_rustle(), peak=-23, duck=4, duck_after=0.03, pan=0.1, note="his hand dives into the old brown coat's pocket")
    ev('boing', 'fx', sfx.boing(dur=min(0.3, first_line['B07'] - EV['boing'] - 0.02)), peak=-15,
       note="cartoon 'boing' right after 'driver' (he pops back out); over before Brody's line")
    ev('ka-ching', 'fx', sd.cha_ching(), peak=-15, room=('room', -20), end=stop('B07'), fade_out=0.06,
       note="small 'ka-ching' right after 'percent'; cut with the goofy beat at the end of the beat")
    # ------------------------------------------------ B08: the back wall knocks (sound only)
    ev('clock-tick', 'fx', sd.clock_tick(), peak=-13, room=('room', -18), note='one clock tick (the corner clock flips to 3:02); the music is already dead')
    for eid, k, pk, amt in (('knock-4', 0, full - 0.6, 0.8), ('knock-5', 1, full - 0.6, 0.9), ('knock-6', 2, full + 0.4, 1.0)):
        kn = sd.lay((0, KS[k] / np.abs(KS[k]).max(), 1.0), (0, sd.norm(sfx.hanger_rattle(f'ep02-hangers-{eid}', amount=amt)), undb(-9)))
        ev(eid, 'fx', kn, peak=pk, room=('room', -13), duck=5, duck_after=0.04,
           note=f'signature knock {k + 1} (same file as the hook), full with its sub, right behind the camera, + the hangers rattling on the rod'
           + (' (the loudest of the three)' if eid == 'knock-6' else ''))
    # ------------------------------------------------ B09-B12
    ev('blink-2', 'fx', tick, peak=-21, note="the same brass tick as the hook, on 'turn'")
    ev('beep', 'fx', sfx.answering_beep(min(0.22, first_line['B11'] - EV['beep'] - 0.06)), peak=-19,
       note="tiny answering-machine 'beep' (1 kHz) right after 'message'")
    ev('stamp', 'fx', sd.stamp_slam(), name='stamp (slam)', peak=-8, duck=6, duck_after=0.04, note='stamp slam (RULE 4: BROKEN)')
    ev('stamp', 'fx', sd.buzzer(), name='stamp (buzzer)', peak=-18, duck=6, duck_after=0.04, note="wrong-answer buzzer on 'Broken'")
    ev('lean-in', 'fx', sfx.coat_rustle(), peak=-26, duck=3, room=('room', -20), note='coats rustle as Brody leans in (1.6-8 kHz, above the muffled voice)')
    # ------------------------------------------------ B13: which Milo
    for i in (1, 2, 3):
        eid = f'point-{i}'
        rv = sd.seeded(eid + '-variation')
        ev(eid, 'fx', sfx.bwip(f'ep02-{eid}'), peak=-20 + rv.normal(0, 0.8), pan=-0.2 + 0.2 * (i - 1),
           note="cartoon 'bwip' as the pointing hand snaps (seeded variation)")
    nug = line('B13')
    i_end = n_(speech_end(nug))
    t_oop = (i_end + int(np.argmax(mx.fast_duck[i_end:] <= 0.1))) / SR  # the fast duck has let go (<= 2.4 dB left)
    boop = sfx.boop_after(t_oop - EV['punch-nuggets'])
    assert EV['punch-nuggets'] + len(boop) / SR < first_line['B14'], 'the boop must end before the next line'
    ev('punch-nuggets', 'fx', boop, peak=-17, duck=24, duck_after=0.03, duck_env=mx.fast_duck,
       note=f"tiny 'boop' decorating 'nuggets': the 'b' on the word (30 ms, the onset on the event), a whisper under it (fast 24 dB "
       f"sidechain duck), then the 'boop' itself at full level right after the word, at {t_oop:.3f} s (when the fast duck has let go)")
    # ------------------------------------------------ B14: the fingers; the heartbeat starts
    ev('beam-fingers', 'fx', sfx.string_sting(), peak=-15, duck=10, duck_after=0.04, room=('room', -16),
       note='sharp string sting as the beam lands on the fingers; transient through, tail ducked under the narrator')

    def heartbeats(t0, t1, bpm0, bpm1, lv0, lv1, seed, name, anchor, note, cut=True):
        """Beats from t0 while t < t1 (VIDEO_RULES E2: level +-0.5 dB, lub-dub gap +-5%); cut=True stops the run dead at
        t1 (8 ms). Returns the time the next beat would fall (to step up in phase)."""
        rng = sd.seeded(seed)
        t = t0
        while t < t1 - 0.05:
            p = (t - t0) / max(1e-6, t1 - t0)
            per = 60 / (bpm0 + (bpm1 - bpm0) * p)
            x = sfx.heartbeat_phone(rng, 0.36 * per * rng.uniform(0.95, 1.05), HB_BODY_DB)
            mx.place('fx', t, x, name, peak=lv0 + (lv1 - lv0) * p + rng.normal(0, 0.5), duck=3, end=t1 if cut else None,
                     fade_out=HARD_CUT_FADE, anchor=anchor, note=note)
            t += per
        return t
    # BEAT_SHEET: the heartbeat is B14's music ('a heartbeat starts'); B15's music is 'a low thud, then the drone returns',
    # so the run ends at B15's hard cut, where the low thud takes over (no beat may fall past it)
    heartbeats(EV['beam-fingers'] + 0.55, EV['whoosh-slam'], 70, 72, -22, -21, 'ep02-hb-1', 'heartbeat',
               'event beam-fingers + 0.55 (after the sting) -> event whoosh-slam (the hard cut to B15)',
               'B14: a heartbeat starts after the sting (70-72 BPM); it ends at the hard cut to B15, where the low thud takes over')
    # ------------------------------------------------ B15-B16: the slam, the couch, the blanket
    ev('whoosh-slam', 'fx', sd.whoosh('ep02-whoosh'), peak=-14, duck=6, duck_after=0.03, note='whoosh on the hard cut to the aftermath')
    ev('slam', 'fx', sfx.closet_slam(), peak=-10, duck=10, duck_after=0.04, room=('room', -14),
       note="big door SLAM on 'slam': palms flat on the slats, the door banging in its frame (layered per E2, real energy above 200 Hz); the transient full, the tail ducked")
    ev('couch-scrape', 'fx', sfx.couch_scrape(0.42), peak=-16, duck=6, duck_after=0.03, room=('room', -16),
       note="long couch-leg scrape (stick-slip) on 'couch', stopping as it pins the door (+0.4 s)")
    ev('blanket-toss', 'fx', sfx.cloth_whoosh(), peak=-20, duck=6, duck_after=0.03, room=('room', -20), note='cloth whoosh as the throw goes over the couch back')
    for eid in ('pat-a', 'pat-b'):
        rv = sd.seeded(eid + '-variation')
        ev(eid, 'fx', sfx.blanket_pat(f'ep02-{eid}'), peak=-21 + rv.normal(0, 0.8), duck=4, duck_after=0.03, pan=0.1,
           note='a soft pat on the throw (seeded variation)')
    ev('ding', 'fx', sfx.tiny_ding(dur=min(0.09, first_line['B17'] - EV['ding'] - 0.01)), peak=-19,
       note="tiny 'ding' right after 'safety'; over before the closet speaks")
    # ------------------------------------------------ B17-B21: practising; the call
    t = start('B18')
    mx.place('fx', t, murmur_bed(EV['ring-1'] - t + 0.05, 0, -7, per_loop_db=-2), 'closet murmur (B18-B20)', peak=-26, end=EV['ring-1'],
             fade_out=HARD_CUT_FADE, anchor='beat B18 start -> event ring-1 (stops dead)',
             note="the closet murmurs on in Milo's voice, quieter and quieter on a loop ('Love you, Mom. Drive safe.' then 'Mom? It's me...'), "
             'low-passed at 700 Hz, peak -26 dBFS, not ducked, uncaptioned; stops dead (8 ms) on the first ring')
    t_fine = speech_end(line('B19'))
    ev('bwomp', 'fx', sd.bwomp(max(0.08, first_line['B20'] - EV['bwomp'] + 0.01)), peak=-15, duck=18, duck_env=mx.fast_duck,
       note="tiny low 'bwomp' right after 'fine' (a short 'bwop', over by B20's line)")
    ev('tap-1', 'fx', sd.phone_tap('ep02-tap-1'), peak=-12, room=('room', -24), note='fingertip tap on the phone glass, in sync with the thumb')
    ev('tap-2', 'fx', sd.phone_tap('ep02-tap-2'), peak=-13.5, room=('room', -24), note='second tap (seeded variation)')
    ring_gap = EV['ring-2'] - EV['ring-1']
    for eid, pk in (('ring-1', -19), ('ring-2', -19.6)):
        ev(eid, 'fx', sfx.pan_bal(sfx.ringback(f'ep02-{eid}')), peak=pk,
           note="an original ringback 'brr-brr' through the phone speaker; otherwise total silence (room tone only)")
    mx.place('fx', EV['ring-2'] + ring_gap, sfx.pan_bal(sfx.ringback('ep02-ring-3')), 'ring-3', peak=-21, duck=6, duck_after=0.03,
             anchor='event ring-2 + (ring-2 - ring-1): the ringback cadence', note="the third ring, under Brody's whisper")
    ev('womp', 'fx', sfx.short_womp(max(0.1, first_line['B23'] - EV['womp'] - 0.005)), peak=-18,
       note="tiny low 'womp' right after 'you' (short: over before Mom's voice)")
    ev('pickup', 'fx', sfx.pan_bal(sfx.pickup_click()), peak=-20, note='pickup click through the phone: the ringback is over')
    # ------------------------------------------------ B24-B25: dead air, then knocks at Mom's door, through the phone
    phone_knocks = [sfx.phone_knock(KS[0], 'ep02-pk7'), sfx.phone_knock(KS[1], 'ep02-pk8')]
    ev('knock-7', 'fx', sfx.pan_bal(phone_knocks[0]), peak=-11,
       note="signature knock 1 (the same file) through the phone speaker: 300-3400 Hz, a little distorted, line hiss")
    ev('knock-8', 'fx', sfx.pan_bal(phone_knocks[1]), peak=-10.5, note='signature knock 2 through the phone speaker')
    # (the phone part and the sub share one -2 dBFS peak: at sub weight 0.8 the sub took 3.5 dB of the peak a phone hears,
    #  and the narration around it was 3 LU louder through a 250 Hz high-pass; K9_SUB and K9_DRIVE make the knock the
    #  loudest sound on a phone too, with the limiting unchanged: see big_hits)
    k9_phone = sfx.phone_overload(KS[2], 'ep02-pk9', out_drive=K9_DRIVE)
    k9_sub = sd.sub_thump(64, 31, 0.3, 0.45, 1.5, drive=2.0, attack=0.012)
    k9 = np.zeros((max(len(k9_phone), len(k9_sub)), 2))
    k9[:len(k9_phone)] += sfx.pan_bal(k9_phone)
    k9[:len(k9_sub)] += K9_SUB * k9_sub[:, None]
    ev('knock-9', 'fx', k9, peak=-2.0, duck=K9_TAIL_DUCK, duck_after=K9_DUCK_AFTER,
       note='THE LOUDEST SOUND (full range and on a phone): signature knock 3 through the phone, overloading the tiny speaker (cone '
       f'clipping and crackle, its amplifier clipping too: drive {K9_DRIVE}), plus a deep sub hit in the mix (64 -> 31 Hz, ringing ~1 s, '
       f'weight {K9_SUB}); dry and close, -2 dBFS before the master')
    # ------------------------------------------------ B26: Mom
    mx.place('fx', EV['hold-on'] - 0.25, sfx.pan_bal(sfx.sleepy_breath()), 'sleepy breath (phone)', peak=-27, anchor="event hold-on - 0.25 (before 'Hold on')",
             note="a sleepy breath out before 'Hold on', through the phone")
    p0, p1 = longest_pause(line('B26'))
    mx.place('fx', p0 + 0.02, sfx.pan_bal(sfx.bedsheet_rustle(dur=min(0.3, p1 - p0 + 0.08))), 'bedsheet rustle (phone)', peak=-29, duck=6, duck_after=0.03,
             anchor="the measured pause after 'Hold on.' in B26's clip + 0.02", note='bedsheets rustle as she sits up, through the phone')
    # ------------------------------------------------ B27: the phone up; her slippers; the hum is back
    ev('phone-up', 'fx', sfx.cloth_whip(), peak=-19, duck=18, duck_after=0.03, duck_env=mx.fast_duck,
       note="cloth whip as he snaps the phone up (on 'sound': 30 ms let through, then a fast 18 dB duck)")
    ev('breath', 'fx', sfx.pan_bal(sfx.slippers()), name='breath (slippers, phone)', peak=-26, duck=4, duck_after=0.03, end=EV['freeze'],
       note="Mom's slippers shuffling away from her phone, fading, through the speaker; the freeze cuts them")
    # ------------------------------------------------ B28-B29: the freeze, the CTA
    ev('freeze', 'fx', sd.deep_boom(), name='freeze (deep boom)', peak=-8.0 + FREEZE_TRIM_DB, duck=8, duck_after=0.25,
       note=f'freeze stinger: deep boom 72 -> 30 Hz (E1 peak -8, {FREEZE_TRIM_DB:+.1f} dB: see FREEZE_TRIM_DB)')
    ev('freeze', 'fx', sd.string_screech(), name='freeze (string screech)', peak=-11.5 + FREEZE_TRIM_DB, room=('big', -8),
       note=f'freeze stinger: sharp string screech, big room (E1 peak -11.5, {FREEZE_TRIM_DB:+.1f} dB)')
    heartbeats(EV['freeze'] + 0.9, total, 60, 60, -15, -16, 'ep02-hb-cta', 'heartbeat (one per second)', 'event freeze + 0.9 -> end',
               'B28-B29: then silence except one slow heartbeat; one per second (60 BPM) under the CTA')

    # ------------------------------------------------ music
    t_dun = EV['dun']
    d = sd.drone(start('B06') + PAST, 'ep02-drone-a')
    sw = np.interp(t_(len(d)), [0, start('B02'), start('B02') + 0.6, stop('B02'), stop('B02') + 0.6], [1, 1, 1.4, 1.4, 0.85])
    mx.place('music', 0.0, fades(d * sw[:, None], a=0.6), 'dark drone', rms=-30.5, duck=10, end=start('B06'),
             anchor='0.0 -> beat B06 start (hard switch)', note='low dark-ambient drone: fades in from 0.0 (0.6 s: a longer fade leaves B01 more than 20 dB under the voice), swells slightly in B02, low from B03; '
             'stops dead (8 ms) on the hard switch to the goofy beat')
    t = start('B04')
    while t < t_dun - 0.05:
        mx.place('music', t, sd.soft_pulse(), 'soft pulse', peak=-23, duck=8, end=t_dun, anchor="beat B04 start, every 0.75 s -> event dun (drops out)",
                 note="a slow soft pulse starts in B04, holds through B05, drops out dead on the 'dun'")
        t += 0.75
    mx.place('music', start('B06'), sd.goofy_beat(stop('B07') - start('B06'), 'ep02-goofy'), 'goofy bouncy beat', rms=-27, duck=9, end=stop('B07'),
             anchor='beat B06 start (hard switch in) -> beat B07 end (stops dead)', note="Brody's goofy bouncy beat (original), B06-B07 only")
    L = start('B10') - start('B09') + XFADE
    mx.place('music', start('B09'), fades(sd.sine_tones(L, [(5140, 1.0), (5153, 0.8), (7710, 0.15)], 'ep02-whine'), a=XFADE, r=XFADE),
             'faint high whine', rms=-47, anchor='beat B09 start -> beat B10 start (crossfade)', note='B09: a faint high whine under the voice (faint bed: not ducked)')
    mx.place('music', start('B10'), fades(sfx.panic_stab(start('B11') - start('B10') + XFADE), r=XFADE), 'panic string stab', peak=-14, duck=10,
             anchor='beat B10 start -> beat B11 start (crossfade)', note='B10: a fast panic string stab under Brody, resolving into the low drone')
    mx.place('music', start('B11'), fades(sd.drone(start('B13') - start('B11') + PAST, 'ep02-drone-b', dark=1.2), a=XFADE), 'low drone', rms=-32, duck=10,
             end=start('B13'), anchor='beat B11 start (crossfade) -> beat B13 start (drops out dead)', note='B11-B12: the stab resolves into a low drone; it drops out for the joke')
    L = start('B13') - start('B12')
    swell = sd.sine_tones(L + PAST, [(41.2, 1.0), (82.4, 0.3), (123.6, 0.12)], 'ep02-sub-swell') * np.clip(t_(n_(L + PAST)) / L, 0, 1) ** 2
    mx.place('music', start('B12'), swell, 'sub-bass swell', peak=-15, duck=4, end=start('B13'), anchor='beat B12 start -> beat B13 start (drops out dead)',
             note='B12: a sub-bass swell under the wall voice')
    mx.place('music', start('B15'), sfx.low_thud(), 'low thud', peak=-12, duck=10, duck_after=0.05, anchor='beat B15 start (the cut)',
             note='B15: a low thud on the cut')
    t0 = start('B15') + 0.6
    L = start('B17') + XFADE - t0
    dc = sd.drone(L, 'ep02-drone-c', dark=1.3) * np.interp(t_(n_(L)), [0, start('B16') - t0, start('B16') - t0 + 0.5, L], [1, 1, 0.75, 0.75])[:, None]
    mx.place('music', t0, fades(dc, a=XFADE, r=XFADE), 'drone (returns)', rms=-34.5, duck=10, anchor='beat B15 start + 0.6 -> beat B17 start (crossfade)',
             note='B15-B16: then the drone returns, low (lower in B16)')
    L = EV['ring-1'] - start('B17')
    mx.place('music', start('B17'), fades(sd.sine_tones(L + 0.05, [(2637, 1.0), (2650, 0.7)], 'ep02-faint-tone'), a=XFADE), 'faint high tone', rms=-43.5,
             end=EV['ring-1'], anchor='beat B17 start (crossfade) -> event ring-1 (stops dead)', note='B17-B20: a faint high tone (faint bed: not ducked); none from the first ring')
    L = cut0 - start('B24')
    tt = t_(n_(L))
    rise = sd.sine_tones(L + 0.05, [(1250 * (2100 / 1250) ** (np.minimum(t_(n_(L + 0.05)), L) / L), 1.0),
                                    (1250 * (2100 / 1250) ** (np.minimum(t_(n_(L + 0.05)), L) / L) + 2.5, 0.7)], 'ep02-thin-rise')
    rise = rise * undb(-14 * (1 - np.minimum(t_(len(rise)), L) / L))
    mx.place('music', start('B24'), fades(rise, a=0.5), 'thin rising tone', rms=-33.0, duck=8, end=cut0,
             anchor="beat B24 start -> event dead-air (hard stop on 'closet')", note='B24: a thin rising tone that hard-stops on closet (8 ms)')
    L = EV['freeze'] - start('B27')
    mx.place('music', start('B27'), sd.sine_tones(L + 0.05, [(2637, 1.0), (2650, 0.7)], 'ep02-thin-tone') * np.minimum(1, t_(n_(L + 0.05)) / L) ** 2,
             'thin high tone (creeps in)', rms=-43.5, end=EV['freeze'], anchor='beat B27 start -> event freeze (stops dead)',
             note='B27: a thin high tone creeps in (faint bed: not ducked); the freeze stops it (stinger only)')
    mx.place('music', start('B29'), fades(sd.drone(total - start('B29') + PAST, 'ep02-drone-cta', dark=1.3), a=XFADE), 'low drone (CTA)', rms=-33.5, duck=8,
             end=total, anchor='beat B29 start -> end (cut clean)', note='a low drone under the CTA, cut clean on the last sample')

    spans = [(L_['t'], L_['t'] + len(L_['y']) / SR) for L_ in lines.values() if 'sync_of' not in L_['m']]
    report = sd.duck_music_to_target(mx, None, spans=spans, exact=True)  # (the drone and its pulse are correlated)
    # ------------------------------------------------ the dead air: fx and music exactly zero from 'closet' to knock-7
    mx.mute(cut0, cut1, ('fx', 'music'))
    for b in sd.STEMS:  # the end: hard cut to silence (8 ms), so the loop drops straight into the opening knock
        mx.bus[b][-n_(HARD_CUT_FADE):] *= np.linspace(1, 0, n_(HARD_CUT_FADE))[:, None]
        mx.bus[b][-1] = 0.0

    # ------------------------------------------------ every event's sound is placed (and only those)
    placed = {}
    for c in mx.cues:
        if c['event']:
            placed.setdefault(c['event'], []).append(c)
    errors = []
    for e in tl['events']:
        s, eid = e['sound'].strip(), e['id']
        if s.startswith('(none)') or s.startswith('(voice'):
            if eid in placed:
                errors.append(f'{eid}: sound is {s!r} but a cue is placed on it')
        elif eid in OFFSET_EVENTS:
            if not any(abs(c['end'] - e['t']) < 1e-3 for c in mx.cues):
                errors.append(f'{eid}: nothing stops on it')
        elif eid not in placed:
            errors.append(f'{eid}: no cue for {s!r}')
        elif any(abs(c['t'] - e['t']) > 0.0005 for c in placed[eid]):
            errors.append(f'{eid}: a cue is off its event')
    if errors:
        raise SystemExit('sound: ' + '; '.join(errors))

    mix = sum(mx.bus[b] for b in sd.STEMS)
    sd.audibility(mx, mono(mix))
    master_mix, stats = sd.master(mix)
    return dict(mx=mx, master=master_mix, stats=stats, lines=lines, EV=EV, B=B, tl=tl, man=man, duck_report=report, total=total)


# ============================================================================ reports
def big_hits(R):
    """The biggest hits, each as placed (its own audio): sample peak, true peak and max momentary loudness, full range
    and through a 250 Hz high-pass (the phone test). Knock-9 must win every column (VIDEO_RULES E2), and the freeze
    stinger (boom + screech together) must stay under it by peak and by loudness (E1)."""
    mx = R['mx']
    groups = {}
    for (name, bus, i0, y), c in zip(mx.keep, mx.cues):
        if c['event'] in ('knock-3', 'knock-4', 'knock-5', 'knock-6', 'knock-9', 'slam', 'stamp', 'freeze', 'dun', 'piano') and bus == 'fx':
            g = groups.setdefault(c['event'], [i0, np.zeros((0, 2))])
            yy = y if y.ndim == 2 else sd.stereo(y)
            off = i0 - g[0]
            if len(g[1]) < off + len(yy):
                g[1] = np.concatenate([g[1], np.zeros((off + len(yy) - len(g[1]), 2))])
            g[1][off:off + len(yy)] += yy
    rows = {}
    for eid, (i0, y) in groups.items():
        y = y[:n_(2.0)]
        h = minphase(y, hp(250, 4))
        rows[eid] = {'t': round(i0 / SR, 3), 'peak_dbfs': round(peak_db(y), 2), 'true_peak_dbtp': round(20 * np.log10(sd.oversampled_peak(y).max() + 1e-12), 2),
                     'momentary_max_lufs': round(momentary_max(y), 2), 'hp250_peak_dbfs': round(peak_db(h), 2),
                     'hp250_momentary_max_lufs': round(momentary_max(y, hpf=250), 2)}
    k9 = rows['knock-9']
    others = {k: v for k, v in rows.items() if k != 'knock-9'}
    wins = {col: all(k9[col] > v[col] for v in others.values()) for col in ('peak_dbfs', 'momentary_max_lufs', 'hp250_peak_dbfs', 'hp250_momentary_max_lufs')}
    vs = scare_vs_voices(R, groups['knock-9'][1])
    wins.update({f'vs_voice_windows_{k}': v['pass'] for k, v in vs.items() if k in ('full', 'hp250')})
    return {'rows': rows, 'knock9_loudest': wins, 'vs_voice_windows': vs,
            'note': 'rows: each cue as placed (dry + its room), before the master; the freeze row is boom + screech together. '
                    'vs_voice_windows: after the master (see scare_vs_voices)'}


def scare_vs_voices(R, k9):
    """VIDEO_RULES E2: the biggest scare is the loudest sound on full range AND on a phone, against everything, the voices
    included. After the master, full range and through a 250 Hz high-pass (the phone test):
      * knock-9 alone: its cues x the master gain, through the same true-peak limiter (the rest of the mix around it is
        room tone, so the limiter acts on it as in the mix), max momentary loudness;
      * the master mix's momentary loudness every 100 ms: the max over windows that contain knock-9's first 0.4 s
        (ending 0.1-0.45 s after it), against the max over each voice line's windows (ending from 0.1 s after its start to
        0.1 s after its end) that do not overlap knock-9's first 0.45 s.
    Passes when knock-9 (alone and in the mix) beats every voice line's max, in both columns."""
    st, EV = R['stats'], R['EV']
    t9 = EV['knock-9']
    alone, gr = sd.true_peak_limit(np.asarray(k9, float) * undb(st['gain_db']), st['ceiling_dbtp'])
    out = {'knock9_alone_limiter_db': round(-gr, 2)}
    for key, hpf in (('full', None), ('hp250', 250)):
        t, m = momentary_series(R['master'], hpf)
        k9w = (t >= t9 + 0.1) & (t <= t9 + 0.45)
        clear = (t - 0.4 >= t9 + 0.45) | (t <= t9)
        per_line = {}
        for (b, s), L in sorted(R['lines'].items(), key=lambda kv: kv[1]['t']):
            if 'sync_of' in L['m']:
                continue
            w = (t >= L['t'] + 0.1) & (t <= L['t'] + len(L['y']) / SR + 0.1) & clear
            if w.any():
                i = np.nonzero(w)[0][np.argmax(m[w])]
                per_line[f'{b} {s}'] = [round(float(m[i]), 2), round(float(t[i]), 2)]
        loudest = max(per_line.items(), key=lambda kv: kv[1][0])
        a = round(momentary_max(alone[:n_(2.0)], hpf), 2)
        w = round(float(m[k9w].max()), 2)
        out[key] = {'knock9_alone_M_max': a, 'knock9_window_in_mix_M_max': w, 'loudest_voice_window': [loudest[0]] + loudest[1],
                    'margin_alone_db': round(a - loudest[1][0], 2), 'margin_in_mix_db': round(w - loudest[1][0], 2),
                    'pass': bool(a > loudest[1][0] and w > loudest[1][0]), 'voice_windows': per_line}
    return out


def murmur_report(R):
    """The murmur against the voices over B02 and B18-B20: broadband RMS and 300-4000 Hz level of each, per line."""
    mx = R['mx']
    out = []
    mur = [(name, i0, y) for (name, bus, i0, y) in mx.keep if name.startswith('closet murmur')]
    for (beat, spk), L in sorted(R['lines'].items(), key=lambda kv: kv[1]['t']):
        if beat not in ('B02', 'B18', 'B19', 'B20'):
            continue
        i0, i1 = n_(L['t']), n_(L['t']) + len(L['y'])
        m = np.zeros(i1 - i0)
        for name, j0, y in mur:
            a, b = max(i0, j0), min(i1, j0 + len(y))
            if b > a:
                m[a - i0:b - i0] += mono(y[a - j0:b - j0])
        v = L['y']
        band = lambda x: minphase(x, sd.bp(300, 4000, 4))
        out.append({'beat': beat, 'voice_rms_dbfs': round(sd.rms_db(v), 1), 'murmur_rms_dbfs': round(sd.rms_db(m), 1),
                    'murmur_under_voice_db': round(sd.rms_db(v) - sd.rms_db(m), 1),
                    'murmur_under_voice_300_4000_db': round(sd.rms_db(band(v)) - sd.rms_db(band(m)), 1),
                    'murmur_peak_dbfs': round(peak_db(m), 1)})
    return out


def check_config(R):
    """What check_sound.py needs to know about Part 2 (everything derived from the timeline and this module)."""
    ev = R['tl']['events']
    return {'episode': 'dont-open-the-door/ep02', 'written_by': 'src/sound.py (derived from edit/timeline.json)',
            'none_events': [e['id'] for e in ev if e['sound'].strip().startswith('(none)')],
            'voice_events': [e['id'] for e in ev if e['sound'].strip().startswith('(voice')],
            'voice_onset_events': [],
            'offset_events': {k: list(v) for k, v in OFFSET_EVENTS.items()},
            'silence': {'start': 'dead-air', 'end': 'knock-7'},
            'mp4_marks': ['knock-1', 'knock-4', 'knock-9', 'freeze'],
            'faint_beds': list(FAINT_BEDS),
            'music_under_voice_db': [15.0, 20.0],
            'hit_prefixes': ['knock'],
            'biggest_scare': 'knock-9', 'stinger': 'freeze', 'stinger_margin_db': 1.0}


def main():
    R = build()
    mx = R['mx']
    sd.write(EP, R['master'], mx.bus, mx.cues, R['stats'])
    doc = json.loads((EP / 'edit' / 'sound_cues.json').read_text())
    hits = big_hits(R)
    mur = murmur_report(R)
    doc.update({'episode': 'Don\'t Open The Door, Part 2 ("Your Own Voice")', 'built_by': 'series/dont-open-the-door/ep02/src/sound.py',
                'faint_beds': list(FAINT_BEDS), 'music_adjusted_under_lines': R['duck_report'], 'big_hits': hits, 'murmur': mur,
                'voice_alignment': {f'{b} {s}': {'sample': L['i0'], 'residual_vs_voice_track_db': L['match_db']} for (b, s), L in R['lines'].items()}})
    (EP / 'edit' / 'sound_cues.json').write_text(json.dumps(doc, indent=1))
    (EP / 'edit' / 'sound_check_config.json').write_text(json.dumps(check_config(R), indent=1))
    st = R['stats']
    print(f"master: gain {st['gain_db']:+.2f} dB, limiter max {st['limiter_max_gr_db']:.2f} dB, {st['I']} LUFS, LRA {st['LRA']}, TP {st['TP']} dBTP")
    for b in sd.STEMS:
        x = mx.bus[b]
        print(f'stem {b}: peak {peak_db(x):.2f} dBFS, true peak {20 * np.log10(sd.oversampled_peak(x).max() + 1e-12):.2f} dBTP')
    print('big hits:')
    for k, r in sorted(hits['rows'].items(), key=lambda kv: kv[1]['t']):
        print(f'  {k:12s} {r}')
    print('  knock-9 loudest:', hits['knock9_loudest'])
    for k in ('full', 'hp250'):
        v = hits['vs_voice_windows'][k]
        print(f"  knock-9 vs the voice windows ({k}, after the master): alone {v['knock9_alone_M_max']}, in the mix {v['knock9_window_in_mix_M_max']} "
              f"LUFS M; loudest voice window {v['loudest_voice_window']}; margins {v['margin_alone_db']:+.2f} / {v['margin_in_mix_db']:+.2f} dB")
    print('murmur:', mur)
    print('voice alignment residuals (dB re line):', sorted({L['match_db'] for L in R['lines'].values()}))


if __name__ == '__main__':
    main()
