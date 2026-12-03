# Part 2 voice config for tools/animatic/voice_lines.py (step 2: audio first).
# Voices follow production/VIDEO_RULES.md Part D and the approved voice cast in data.py (VOICE_CAST).

# speaker -> (Kokoro voice, base speed, fx chain name, pitch in semitones). The base speed is the slowest a line is
# ever rendered at; a line is sped up (to 1.35 at most) only when a hard rule needs it, and threat voices never are.
VOICES = {
    'NARRATOR': ('am_adam', 1.09, None, 0),        # voice F, locked for the series
    'BRODY': ('am_puck', 1.15, 'bright', 0),       # as in Part 1
    'DOOR-MILO': ('am_adam', 1.0, 'plaster', -2),  # the narrator's own voice, behind the closet's back wall
    'INSIDE-MILO': ('am_adam', 0.9, 'inside', -2),  # the same copy, in the closet right behind his head (D1 "close": 0.9)
    'PHONE-MOM': ('af_heart', 1.0, 'phone', 0),    # Mom's real voice (af_heart, as Part 1's copies), natural speed
}
THREAT = {'DOOR-MILO', 'INSIDE-MILO'}  # never sped up (D2)

# ffmpeg filter chains (after the pitch change, which keeps the length: asetrate + aresample + atempo)
FX = {
    'bright': 'highpass=f=120,treble=g=3',                                     # D1 friend chain, exactly
    'plaster': 'lowpass=f=1300,aecho=0.8:0.6:45|85:0.35|0.2,volume=1.3',       # D1 barrier chain, darker (plaster
    #   and coats, approved voice cast) with a shorter closet reflection
    'inside': 'highpass=f=180,lowpass=f=6000',                                 # D1 close: dry, centred
    'phone': 'highpass=f=300:poles=2,highpass=f=300:poles=2,lowpass=f=3400:poles=2,lowpass=f=3400:poles=2,'
             'acompressor=threshold=-20dB:ratio=3:attack=5:release=60:makeup=2',  # D1 device: band-pass 300-3400 Hz
}
SATURATE = {'phone': 1.8}   # light tanh saturation (drive) after the chain
HISS_DB = {'phone': -45.0}  # a faint line hiss under the phone voice, dBFS RMS in the finished clip

# Whispered lines (data.py whisper=True, plus the close threat voice, D1). 'auto' = the largest share of the
# whisperized copy (0.2-0.55, D2) at which the offline speech recognizer still hears every word.
WHISPER = {'B17': 'auto', 'B18': 'auto', 'B20': 'auto', 'B22': 'auto', 'B24': 'auto', 'B27': 'auto'}

# A second voice saying the same words in the same second, from the same rendered clip (sample-aligned).
#   beat: (speaker label, fx chain, pitch semitones, gain in dB re the main line)
SYNC = {'B23': ('INSIDE-MOM', 'inside', -1, +1.5)}

# TTS-only fixes (what Kokoro is asked to say; the script and captions keep the real text). Filled in from the ASR
# check. Keys as in tools/animatic/make_animatic.py: lead, text, phonemes, speed.
TTS_FIX = {  # each one checked with the offline recognizer on the rendered line (heard -> now)
    'B06': {'lead': 'Right.'},  # "My roommate's" was heard as "BY ROMATE'S" (the same fix as Part 1's B06)
    'B13': {'phonemes': 'oʊkˈeɪ. wˌɪtʃ mˈaɪlˌoʊ hɐz maɪ nˈʌɡɪts?'},  # "Milo" was heard as "MALO": a full second
    #   syllable (MY-low); the recognizer now spells it "MAILOW"
    'B16': {'lead': 'Right.'},  # the opening "And" was swallowed ("ONE THROW BLANKET")
    'B19': {'text': 'Shes four hours away. Probably fine.'},  # "She's" was heard as "HE'S"
    'B29': {'phonemes': 'hˈɪt wˈʌn θˈaʊzənd lˈaɪks fɔːɹ pˈɑːɹt θɹˈiː. bᵻfˌɔːɹ mˈaɪ mˈɑːm ˈoʊpənz hˈɜː dˈɔːɹ.'},
    #   "my mom opens" was heard as "MY MOB OPENS": stressed "my" and "her" keep "mom" whole (3.92 s, fits the CTA)
    'B12': {'text': "Brody. It's me, come closer."},  # the threat is never sped up: one pause fewer (1.62 s instead of
    #   1.78 s) keeps the beat at 2.8 words/s or more; the captions keep the script's 'IT'S ME. / COME CLOSER.'
    'B20': {'speed': 1.3, 'pauses': 0.12},  # the recognizer heard 'mom' as 'MOB' whispered at most other fits; at
    #   1.3 with the pause at 0.12 s it hears every word up to a 0.35 whisper (1.68 s, fits the approved 1.8 s beat)
}

# Gaps (D3). The gap after a line = from its end to the next line's start.
GAP = (0.09, 0.16)  # back-to-back lines
GAP_NOMINAL = 0.13  # what a line is fitted with: then it also ends >= 0.1 s before the cut
# A punchline or reveal follows: 0.4-0.8 s before it (the beat before it holds).
PRE_PUNCH = {
    'B04': (0.40, 0.80),  # -> "The last tenant wrote that from experience." (the dry joke after the rule; the piano note rings)
    'B06': (0.40, 0.80),  # -> "Sir? I tipped you twenty percent!" (Brody's joke; the cartoon boing sits in the gap)
    'B10': (0.40, 0.80),  # -> "Rule four. Broken on my behalf." (the verdict; the answering-machine beep sits in the gap)
    'B13': (0.40, 0.80),  # -> "Three gray fingers." (the beam swings up to the frame)
    'B23': (0.40, 0.80),  # -> "Word for word. Same second. From our closet." (the realization)
}
# Sound-only beats: (shortest, longest) in seconds. The voice gap across one should be 1.4-2.1 s (D3).
SOUND_BEATS = {
    'B08': (1.75, 2.0),   # TEST: tick, then KNOCK +0.12 ... KNOCK +0.62 ...... KNOCK +1.57 (late, the hook's rhythm)
    'B21': (1.0, 1.3),    # two rings
    'B25': (2.9, 2.9),    # 1.0 s of silence + the three knocks through the phone (deviation 2, approved)
    'B28': (0.5, 0.5),    # the freeze stinger
}
CTA = (4.0, 4.5)
RUNTIME = (56.0, 59.0)
