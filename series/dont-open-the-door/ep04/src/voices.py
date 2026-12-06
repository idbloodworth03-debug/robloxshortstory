# Part 4 voice config for tools/animatic/voice_lines.py (step 2: audio first), story v2 "Never Dark" as approved
# ("Approved", 2026-12-06), produced with the decided open choices ("Just do what you think is best", 2026-12-06):
# question 13's two rewordings are in the track.
#
# The creator's direction from Part 2 on (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON"): every character
# has ONE Kokoro voice, ONE speed and ONE level for every line. No whisper, no pitch shift, no per-line speed, no
# emotion processing. D3's cleaning chain and loudness rules still apply. The voice cast is data.py's VOICE_CAST;
# this file is how voice_lines.py renders it (build.py checks the two agree). The cuts and the outline's targets come
# from data.py, so nothing here is typed twice.
#
# A copy is the copied speaker's exact render (same voice, speed, fx chain and trim), then MUFFLE, and nothing else
# (Part 2's GUEST-MILO / GUEST-BRODY pattern): GUEST-DRIVER is DRIVER's exact render plus the light wall muffle.
#
#   OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python tools/animatic/voice_lines.py series/dont-open-the-door/ep04 \
#       --update-data
#   OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/alternates.py   (Q13)
#   then: python3 series/dont-open-the-door/ep04/src/build.py
# Question 13 was decided after step 2: src/q13_swap.py put the two measured rewordings into the track in place of the
# as-written renders (byte copies, no clip rendered again), then voice_lines.py --place-only --update-data re-placed
# every clip as it was. A full re-render (the first command) renders the reworded lines directly (no TTS fix needed).
# The as-written renders are now the alternates (audio/alternates/<beat>_NARRATOR_s1_as_written.wav).

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import data as D  # noqa: E402

MODE = 'fixed_sentences'  # voice_lines.py's fixed-speed mode: one clip per sentence, every speaker at its one speed

# speaker -> (Kokoro voice, speed, fx chain name or None). The speed is the speaker's only speed, for every line.
VOICES = {
    'NARRATOR': ('am_adam', 1.09, None),     # Milo; Part 1's base speed, as in Parts 2 and 3
    'BRODY': ('am_puck', 1.15, 'bright'),    # exactly Parts 1-3's chain
    'DRIVER': ('am_michael', 1.00, None),    # the SnackSprint driver: heard in Part 4 only as the copy below
}
COPIES = {'GUEST-DRIVER': 'DRIVER'}  # the Late Guest in last night's driver's voice (B15)

FX = {'bright': D.BRODY_CHAIN}  # D1's friend chain, exactly 'highpass=f=120,treble=g=3'
# The light through-the-wall muffle (data.py WALL_MUFFLE): low-pass 3 kHz at 12 dB/octave (a 2-pole Butterworth), no
# reverb, no pitch change, exactly Part 2's. It goes on before the loudness normalization, so a copy is exactly as loud
# as every line.
MUFFLE = D.WALL_MUFFLE_CHAIN

# Where each speaker sits in the voice track (-1 left, 0 centre, +1 right; equal power, so the loudness on the stereo
# bus is the same at every pan). A copy is placed by where it comes from (data.py's sources), first match wins.
PAN_BY_SOURCE = [
    ("laundromat's glass door", 0.0),  # B15: S08 looks straight out through the door; the voice is beyond it, far
]
PAN_SPEAKER = {
    'NARRATOR': 0.0,   # voice-over: dry and centred
    'BRODY': -0.2,     # his one placement for every line, as in Part 3 (frame left in S05, S06 and S11, where he
    #                    speaks most); never re-panned per line
    'DRIVER': 0.0,     # not heard in Part 4
}

REUSE = {}  # no beat reuses another beat's take

# TTS-only fixes, per sentence clip '<beat>_s<n>' (what Kokoro is asked to say; the script and captions keep the real
# text; never a speed). Keys: lead (a throwaway word cut off at the first pause), text (a respelling), phonemes.
# 'heard' records what the offline recognizer heard on the finished clip: (before the fix, after it).
TTS_FIX = {
    'B02_s1': {'phonemes': "ɪf hˌɪz ʃˈædoʊ hˈɪts ɪts hˈænd, ɪt mˈuːvz.",
               'heard': ("THEN IF A SHADOW HITS ITS HAND IT MOVES", "THEN IF HIS SHADOW HITS ITS HAND IT MOVES")},
    #   a light secondary stress on 'his' (Kokoro's own reading leaves it unstressed, hɪz, and it was heard as A). The
    #   2nd try. The 1st, a primary stress (hˈɪz), was heard right too but makes a heavier 'his' (2.076 s, not 2.051 s).
    'B05_s3': {'phonemes': "ðˈɛːn wiː lˈiːv.",
               'heard': ("AND WE LEAVE", "THEN WE LEAVE")},
    #   Brody. A long vowel in 'Then', Part 3's fix for his 'Then I'll just leave.' (Kokoro's own: ðˈɛn wiː lˈiːv.).
    #   The 4th try, the one that changes only that vowel. The others: phonemes 'ðˈɛːn wi lˈiːv.' and 'ðˈɛːn wˌiː
    #   lˈiːv.' (heard right, but they change 'we' too), 'ðˈɛn wi lˈiːv.' (AND WE LEAVE).
    'B09_s3': {'phonemes': "wˈɛːɹz maɪ ʃˈædoʊ?",
               'heard': ("MY DEAR IS MY SHADOW", "WHERE'S MY SHADOW")},
    #   Brody. A primary stress and a long vowel on 'Where's' (Kokoro's own: wˌɛɹz, swallowed): the 1st try. The
    #   others: text 'Wheres my shadow?' (MY DEAR IS, as the plain render), lead 'Here,' (AND MY SHADOW), phonemes
    #   'wˈɛɹz mˌaɪ ...' (WHERE IS: a word that isn't in the line), 'hwˈɛɹz ...' (heard right; an old-style wh).
    'B15_s1': {'phonemes': "snˈæk spɹˈɪnt tʰ.",
               'heard': ("SNA SNACK SPRING", "SNA SNACKSPRINT")},
    #   The copy (DRIVER's render; the muffle comes after it). The final t of 'Sprint' released (aspirated) instead of
    #   swallowed: the 22nd try. The leading SNA is the recognizer's (it adds a word at the start of most clips; it
    #   hears SNA on every try, the plain DRIVER render too). Before it, every one missed 'sprint': text 'Snack
    #   Sprint.' (SNA SNACK SPRING), 'Snack sprint!' (SPRING), phonemes 'snˈæk spɹˌɪnt.' (SNACKSPRIND), lead 'Hey,'
    #   (MY FOX FRIEND: the lead cut took the S), phonemes 'snˈæk spɹˈɪntʰ.' (SPRIND), 'snˈæk spɹˈɪnt!' (SPRING),
    #   'snˈæk spɹˈɪnt' (SPRING), 'snˈæksprˌɪnt.' (SNACK'S BRIND), text 'SnackSprint!' (SPRING), phonemes
    #   'snˈæk spɹˈɪːnt.' (SPRAINED), 'snˌæk spɹˈɪnt.' (SPRING), text 'Snacksprint.' (SNACKSPRIND), phonemes
    #   'snˈækspɹɪnt.' (SNACKSPRIND), 'snˈæk spɹˈɪnt .' (SNACK'S FRIEND), text 'Snack, Sprint.' (SPRING), phonemes
    #   'snˈæk spɹˈɪnts.' (SPRINTS), text 'Snack Sprinte.' (SPRING), phonemes 'snˈæk spɹˈɪnθ.' (BREADTH), 'snˈæk
    #   spɹˈɪnt,' (SPRING), 'snˈæk spɹˈɪnt?' (SPRING), lead 'Okay,' (THE CASE NEXT SPRINT). Heard but not used:
    #   phonemes 'snˈæk spɹˈɛnt.' (SNACK'SPRINT; it says 'sprent').
    'B18_s1': {'phonemes': "hˈɪt wˈʌn θˈaʊzənd lˈaɪːks fɔːɹ pˈɑːɹt fˈaɪv.",
               'heard': ("I HIT ONE THOUSAND LEGS FOR PART FIVE", "YES HIT ONE THOUSAND LIKES FOR PART FIVE")},
    #   A longer vowel in 'likes' (heard right in Part 3 too, where the CTA used a stress on 'for'). Only that vowel
    #   changes: the 2nd try. The 1st was Part 3's fix with 'five' (phonemes '... lˈaɪks fˌɔːɹ pˈɑːɹt fˈaɪv.': LEGS).
    #   The others: phonemes '... lˈaɪks fˈɔːɹ ...' (LIKES FOUR), text 'lykes' (LEGS), phonemes '... lˈaɪks fəɹ ...'
    #   (LEGS), '... lˈaɪːks fˌɔːɹ ...' (heard right; it adds the stress on 'for').
    'B18_s2': {'phonemes': "bᵻfˌɔːɹ ɪt kˈiːps bɹˈoʊdˌiː.",
               'heard': ("BUT BEFORE IT KEEPS BROODY", "BUT BEFORE IT KEEPS BRODIE")},
    #   A light stress and a long vowel on the last syllable of 'Brody' (Kokoro's own: bɹˈoʊdi): the 13th try. Before
    #   it, all BROODY: phonemes 'bɹˈoʊdˌi.', 'bɹˈoʊːdi.', text 'Brodie.', phonemes 'bɹˈoʊɾi.', the stop dropped,
    #   'kˌiːps', 'bɹˈoʊdɪ.', 'bɹˈəʊdi.', 'bɹˈoʊdi!', text 'Brody!', text 'Brodee.'; text 'Broh-dee.' (BROADY). After
    #   it: phonemes 'bᵻfˈɔːɹ ...' (BROODY), and '... kˈiːps, bɹˈoʊdi.' (heard right; not used: a comma adds a pause).
}

# Words the recognizer still misses on the finished sentence clip after 3 or more TTS-text tries (reported, never a
# speed change). The renders used are the plain ones (no TTS_FIX).
UNRESOLVED = {
    'B03_s2': ("'hand.' heard as HANDS on the clip alone (the sentence-final d release), as Part 3's B17_s5; the whole "
               "beat is heard in full: 'SO I LIFT THE LIGHT OVER MY HEAD HIS SHADOW DROPS BELOW ITS HAND'",
               ["phonemes '... bᵻlˈoʊ ɪts hˈænd.'", "phonemes without the stop", "phonemes '... bᵻlˌoʊ ˌɪts hˈænd.'",
                "phonemes '... hˈænd!'", "and Part 3's 10 tries on its sentence-final 'hand.'"]),
    'B04_s1': ("'Bro.' heard as AND BROWN: the same render as Part 3's B03_s1, B08_s1 and B14_s4 (same voice, speed "
               "and text; the recognizer writes this voice's 'bro' as BROW, BROAD or BROWN, never BRO). Whole beat "
               "heard in full: 'I BROUGH THAT'S MY ROOM I'",
               ["phonemes 'bɹˈoʊː.' (AND BROAD)", "phonemes 'bɹˈəʊ.' (A BROKEN)", "lead 'Hey,' (AND BROWN)",
                "phonemes 'bɹˈoʊ!' (AND BROWN)", "and Part 3's 4 and Part 2's 7 tries on the same render"]),
    'B09_s2': ("'Bro.' heard as AND BROWN: the same render as B04_s1 (same voice, speed and text)",
               ["phonemes 'bɹˈoʊː.' (AND BROAD)", "phonemes 'bɹˈəʊ.' (A BROKEN)", "lead 'Hey,' (AND BROWN)",
                "phonemes 'bɹˈoʊ!' (AND BROWN)", "(the same tries as B04_s1: one shared render)",
                "and Part 3's 4 and Part 2's 7 tries on the same render"]),
    'B07_s1': ("'laundromat' heard as LAUNDRAMAT, the recognizer's spelling of the same sound (Kokoro says "
               "lˈɔːndɹəmˌæt, the dictionary's); every other word heard. Whole beat: 'THE LAUNDRAMAT ACROSS THE "
               "STREET NEVER GOES DARK I'LL BRING MY LAUNDRY'",
               ["phonemes 'lˈɔːndɹoʊmˌæt ...' (LAUNDROOMAT)", "phonemes 'lˈɔːndɹəmæt ...' (LAUNDRAMAT)",
                "phonemes 'lˈɑːndɹəmˌæt ...' (LAUNDRAMAT)", "text 'laundro-mat' (LAUNDRAOMAT)",
                "phonemes without the stop (LAUNDRAMAT)"]),
    'B10_s4': ("'To here.' heard as TO HEAR: 'here' and 'hear' are the same sound (hˈɪɹ), so no respelling can tell "
               "them apart; 'To' is heard. Whole beat: '... FORTY MORE TO HEAR WHAT'",
               ["phonemes 'tə hˈiːɹ.' (TOO TO HEAR)", "phonemes 'tuː hˈɪɹ.' (TOO TO HEAR)",
                "phonemes 'tə hˈɪɹ!' (AND TO HEAR HE)", "lead 'Here,' (AH SAID: the lead cut took the line)"]),
}

# The outline's target beat lengths (data.py OUTLINE_TARGETS): the reference for the "moved more than 0.3 s" report.
# Not used to place anything.
BEAT_IDS = [f"B{i:02d}" for i in range(1, len(D.BEATS) + 1)]
APPROVED_DUR = {k: D.OUTLINE_TARGETS[k] for k in BEAT_IDS}
RUNTIME_MAX = D.RUNTIME_MAX
CHART_STORY = "story v2 'Never Dark', the outline's targets"  # voice_lines.py's chart, row 1

# The picture cuts inside beats, from data.py's cuts (OUTLINE.md section 9's cut list; every beat boundary is checked
# too). Anchor: seconds into the beat, or a word of the beat's line (the cut lands on that word's start, from
# word_times.json). B07's punch-in on 'laundry' is a mark, not a cut.
CUTS = [(bid, anchor, f"{what} (-> {setup})") for bid, b in zip(BEAT_IDS, D.BEATS) for anchor, setup, what in b["cuts"]]

# Q13 (decided: both rewordings in the track): the as-written lines are the alternates now, kept aside in
# audio/alternates/ (step 2's own renders, moved there by src/q13_swap.py) and measured by src/alternates.py, never placed
# in the track. A re-render (if one is ever needed) takes TTS fixes keyed '<beat>_s<n>_alt' in TTS_FIX (none: both were
# heard in full as rendered).
ALTERNATES = [(q["key"] + "_alt", q["beat"], q["sentence"], q["speaker"], q["as_written"]) for q in D.Q13_REWORDED]
