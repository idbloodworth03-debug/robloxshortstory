# Part 2 voice config for tools/animatic/voice_lines.py (step 2: audio first), story v2.
#
# The creator's direction from Part 2 on (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON") replaces D1's
# pitch shifts and whisper and D2's per-line speed fitting: every character has ONE Kokoro voice, ONE speed and ONE
# level for every line. No whisper, no pitch shift, no per-line speed. A copy is the copied person's exact render; the
# only change is where it comes from (the light wall muffle below). D3's cleaning chain and loudness rules still apply.
# The voice cast is data.py's VOICE_CAST; this file is how voice_lines.py renders it.
#
#   tools/animatic/.venv/bin/python tools/animatic/voice_lines.py series/dont-open-the-door/ep02 --update-data
#   then: python3 series/dont-open-the-door/ep02/src/build.py

MODE = 'fixed_sentences'  # voice_lines.py's fixed-speed mode: one clip per sentence, every speaker at its one speed

# speaker -> (Kokoro voice, speed, fx chain name or None). The speed is the speaker's only speed, for every line.
VOICES = {
    'NARRATOR': ('am_adam', 1.09, None),     # Milo; Part 1's base speed, never fitted faster
    'BRODY': ('am_puck', 1.15, 'bright'),    # exactly Part 1's chain
}
# A copy is the copied speaker's exact render (same voice, speed, fx chain and trim), then MUFFLE. Nothing else.
COPIES = {'GUEST-MILO': 'NARRATOR', 'GUEST-BRODY': 'BRODY'}

FX = {'bright': 'highpass=f=120,treble=g=3'}  # D1's friend chain, exactly
# The light through-the-wall muffle (data.py WALL_MUFFLE): low-pass 3 kHz at 12 dB/octave (a 2-pole Butterworth), no
# reverb, no pitch change. It goes on before the loudness normalization, so a copy is exactly as loud as every line.
MUFFLE = 'lowpass=f=3000:poles=2'

# Where a copy comes from (data.py BEATS[...]['source']) -> its pan in the voice track (-1 left, 0 centre, +1 right).
# The pan keeps the loudness on the stereo bus (equal power, L = R = 1 at the centre). First match wins.
PAN_BY_SOURCE = [
    ("Milo's bedroom door", -0.2),   # B01, B18: slightly left of centre (the door is left of the hall mouth)
    ("closet's back wall", 0.0),     # B07, B15: the wall faces the camera / far down the hall: centred
]
PAN_SPEAKER = {'NARRATOR': 0.0, 'BRODY': 0.0}  # dry and centred here; the mix places Brody where he is in each shot

# B01 (the hook) is the same take as B18: its two clips ARE B18's first two sentence clips, copied sample for sample.
REUSE = {'B01': ('B18', (1, 2))}

# TTS-only fixes, per sentence clip '<beat>_s<n>' (what Kokoro is asked to say; the script and captions keep the real
# text; never a speed). Keys: lead (a throwaway word cut off at the first pause), text (a respelling), phonemes.
# 'heard' records what the offline recognizer heard on the finished clip: (before the fix, after it).
TTS_FIX = {
    'B18_s3': {'text': 'Opun the door.', 'heard': ('THEN OPENED THE DOOR OPENED', 'AND OPEN THE DOOR AND')},
    #   the 5th try; before it: lead 'Oh,' (HE OPENED THE DOOR OPENED), phonemes without the stop, 'Open, the door.',
    #   phonemes 'ˈoʊpᵊn ðə dˈɔːɹ.' (all OPENED). B01 has no third sentence, so the hook is untouched.
}

# Words the recognizer still misses on the finished sentence clip after 3 or more TTS-text tries (reported, never a
# speed change). The renders used are the plain ones (no TTS_FIX). 'beat' = what it hears on the whole beat as it
# plays (its clips in place, GAP apart), from the last step-2 run.
UNRESOLVED = {
    'B07_s1': ("'Mom' heard as MA'AM (same through the muffle and on the narrator's un-muffled render; align_words "
               "already counts MAM and MAMM as 'mom')",
               ["text 'Love you, Mahm.'", "phonemes 'lˈʌv juː, mˈɑm.'", "text 'Love you Mom.'",
                "phonemes 'lˈʌv jˈuː, mˈɑːm.'", "phonemes 'lˈʌv juː, mˈɒm.'", "text 'Love you, mawm.'",
                "phonemes 'lˈʌv juː, mˈɑːːm.'"]),
    'B08_s1': ("'Bro.' heard as BROTHER / BROWN on the clip alone; the whole beat is heard as 'OH BRO WHY ARE YOU IN THE "
               "WALL'",
               ["lead 'Okay.'", "text 'Broh.'", "phonemes 'bɹˈoʊ'", "lead 'Yo.'", "phonemes 'bɹˈoː.'",
                "phonemes 'bɹˈɔʊ.'", "text 'Broe.'"]),
    'B09_s3': ("'heard' heard as HURT (its final d unvoiced)",
               ["phonemes 'ɪt hˈɜːɹd hɜː tˈuː.' (HURRIED)", "text 'It herd her too.'", "phonemes 'ɪt hˈɜːd hɜːɹ tˈuː.'",
                "phonemes 'ɪt hˈɝːd hɜː tˈuː.' (HUD)", "text 'It hurd her too.'", "phonemes 'ɪt hˈɜːd hɝ tˈuː.'"]),
    'B13_s1': ("'couch.' heard as COUCHES (the sentence-final ch release)",
               ["phonemes without the stop", "text '... on the cowch.'", "phonemes '... ˌɔn ðə kˈaʊtʃ.'",
                "phonemes '... ɔn ðə kˈaʊtʃ.'", "text '... on the cowtch.'", "phonemes '... ˌɔn ðə kˈaʊtʃ'"]),
    'B15_s1': ("'Bro?' heard as BROAD (in Part 1 the recognizer wrote this voice's 'bro' as BROW or BROUGH, never BRO)",
               ["lead 'Okay.'", "text 'Broh?'", "lead 'Yo.'", "phonemes 'bɹˈoː?'", "text 'Broe?'"]),
    'B16_s1': ("'bro' heard as BROTHER", ["text 'Couch, broh.'", "phonemes 'kˈaʊtʃ, bɹˈoʊ'", "lead 'Okay.'",
                                          "phonemes 'kˈaʊtʃ, bɹˈoː.'", "text 'Couch, broe.'"]),
}

# The approved story v2's pre-measured beat lengths (data.py at approval, git db6d09d): the reference for the
# "moved more than 0.3 s" report. Not used to place anything.
APPROVED_DUR = {'B01': 2.49, 'B02': 1.58, 'B03': 3.36, 'B04': 4.38, 'B05': 3.06, 'B06': 4.81, 'B07': 3.19, 'B08': 2.38,
                'B09': 4.74, 'B10': 4.91, 'B11': 4.43, 'B12': 2.81, 'B13': 3.57, 'B14': 4.58, 'B15': 2.40, 'B16': 1.53,
                'B17': 5.14, 'B18': 5.84, 'B19': 4.85, 'B20': 4.71}
RUNTIME_MAX = 75.0

# The picture cuts inside beats, from data.py's action and camera text (every beat boundary is checked too). Anchor:
# seconds into the beat, or a word of the beat's line (the cut lands on that word's start, from word_times.json).
CUTS = [
    ('B03', 1.2, 'S02 -> S03 after the door swing'),
    ('B04', 'there', "cut on 'there' to S04"),
    ('B12', 'nuggets', "snap punch-in on 'nuggets'"),
    ('B13', 'asleep', "hard cut to Brody's eyes-closed start frame on 'asleep'"),
    ('B14', 0.3, 'the phone dies: hard cut to black'),
    ('B14', 'So', "cut on 'So I keep my mouth shut.' to S13"),
    ('B18', 1.85, 'cut on the late third knock to S01'),
    ('B19', 'If', "cut on 'If I yell' to S12"),
]
