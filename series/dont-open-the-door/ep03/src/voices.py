# Part 3 voice config for tools/animatic/voice_lines.py (step 2: audio first), story v3 as approved ("Approved"):
# B01-B12 exactly as v2 (the same renders at the same places); B13-B18 carry the creator-approved new lines, with
# mixed speakers inside a beat (data.py 'speakers': each sentence its own clip in its own speaker's one voice).
#
# The creator's direction from Part 2 on (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON"): every character
# has ONE Kokoro voice, ONE speed and ONE level for every line. No whisper, no pitch shift, no per-line speed, no
# emotion processing. D3's cleaning chain and loudness rules still apply. The voice cast is data.py's VOICE_CAST;
# this file is how voice_lines.py renders it (build.py checks the two agree). The cuts and the outline's targets come
# from data.py, so nothing here is typed twice.
#
#   OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python tools/animatic/voice_lines.py series/dont-open-the-door/ep03 \
#       --update-data
#   then: python3 series/dont-open-the-door/ep03/src/build.py

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import data as D  # noqa: E402

MODE = 'fixed_sentences'  # voice_lines.py's fixed-speed mode: one clip per sentence, every speaker at its one speed

# speaker -> (Kokoro voice, speed, fx chain name or None). The speed is the speaker's only speed, for every line.
VOICES = {
    'NARRATOR': ('am_adam', 1.09, None),     # Milo; Part 1's base speed, as in Part 2
    'BRODY': ('am_puck', 1.15, 'bright'),    # exactly Part 1's and Part 2's chain
}
# MILO (OUT LOUD) is the NARRATOR's exact render: the same voice, speed and chain (Kokoro's cache is keyed by
# voice|speed|text, so it IS the narrator's render of the line), the same trim and the same cleaning. The only
# difference is where it sits in the voice track (PAN_SPEAKER).
VOICES['MILO'] = VOICES['NARRATOR']
COPIES = {}  # the monster never speaks in Part 3: no copies, no wall muffle

FX = {'bright': D.BRODY_CHAIN}  # D1's friend chain, exactly 'highpass=f=120,treble=g=3'

# Where each speaker sits in the voice track (-1 left, 0 centre, +1 right; equal power, so the loudness on the stereo
# bus is the same at every pan). The in-scene voices are placed where they stand (data.py's source and VOICE_CAST mix).
PAN_BY_SOURCE = []  # copies only (none in Part 3)
PAN_SPEAKER = {
    'NARRATOR': 0.0,   # voice-over: dry and centred
    'BRODY': -0.2,     # frame left of it in every shot he speaks in (S02 in B01 and B03, S09 in B08, S11 in B10);
    #                    his one placement for every line, v3's too (S13, S14, S18, S19: one voice, one place; never
    #                    re-panned per line)
    'MILO': -0.3,      # B18: behind the flashlight, off frame left of S19 (left of centre in S20)
}

REUSE = {}  # no beat reuses another beat's take

# TTS-only fixes, per sentence clip '<beat>_s<n>' (what Kokoro is asked to say; the script and captions keep the real
# text; never a speed). Keys: lead (a throwaway word cut off at the first pause), text (a respelling), phonemes.
# 'heard' records what the offline recognizer heard on the finished clip: (before the fix, after it).
# Story v3 renumbered two sentences ('Up all night.' is B14's 2nd, 'If he turns...' B17's 5th): their fixes and notes
# moved with them, so each is the same render as v2's (Kokoro's cache: voice|speed|text, plus lead/phonemes).
TTS_FIX = {
    'B10_s1': {'phonemes': "ðæts nˌɑːt ə pˈiːphˌoʊl.",
               'heard': ("YES THAT'S NOT PEOPLE", "WELL THAT'S NOT A PEEP HOLE SAID")},
    #   Kokoro flaps 'not a' into 'nˌɑːɾə', so the recognizer ran 'not a peep-' into PEOPLE. The 6th try un-flaps it
    #   (a clear t). Before it: text 'peep hole', text 'peep-hole', no stop, phonemes 'nˌɑːɾə pˈiːphˌoʊl',
    #   phonemes 'nˌɑːɾə pˈiːp hˌoʊl' (all PEOPLE).
    'B14_s2': {'phonemes': "ˌʌp ˌɔːl nˈaɪt.",  # v2's B14_s1, the same render
               'heard': ("A BULL NIGHT", "BUT UP ALL NIGHT")},
    #   'all' with a secondary stress instead of a primary one, the full stop kept. Before it: lead 'Oh,' (IT WAS A
    #   FALL NIGHT), phonemes 'ˈʌp ˈɔːl nˈaɪt.', phonemes 'ʌp ʔˈɔːl nˈaɪt.', text 'Upp all night.' (all A BULL / FALL
    #   NIGHT). Without the full stop it is heard too, but the stop keeps the line's falling end.
    'B13_s2': {'phonemes': "ðˈɛːn aɪl dʒˈʌst lˈiːv.",
               'heard': ("AND I'LL JUST LEAVE I", "WELL THEN I'LL JUST LEAVE HERE")},
    #   v3, Brody. A long vowel in 'Then' (Kokoro's own reading is ðˈɛn). Before it: text 'Then, I'll just leave.'
    #   (AND I'LL JUST LEAVE I), phonemes 'ðˈɛn ˈaɪl ...' (WELL AND I'LL JUST LEAVE HERE). Heard but not used: lead
    #   'Okay,' (IF BOUQUET THEN ...: a piece of the cut lead stays in the clip).
    'B14_s5': {'phonemes': "ðˈə sˈʌnz ɡˌoʊɪŋ dˈaʊn.",
               'heard': ("SUN SUN'S GOING DOWN SUN", "WELL THE SUN'S GOING DOWN")},
    #   v3, Brody. A stress on 'the' (Kokoro's own: ðə, unstressed and swallowed). Before it: phonemes with 'going'
    #   stressed (SUN SUN'S GOING DOWN). Heard but not used: phonemes 'ðˌiː ...' (THEE) and lead 'Okay,' (BUT KAY THE
    #   SUN'S ...: a piece of the cut lead stays).
    'B15_s4': {'lead': 'Here,',
               'heard': ("I JUDGE SAID", "I CATCH SAID")},
    #   v3, Brody. Kokoro swallows the hard C (VIDEO_RULES D2's case for a throwaway lead word): it says 'Here,
    #   catch!' and the lead is cut off at its pause (the clip is no longer than the plain render: 0.483 s vs
    #   0.506 s). Before it, 13 text and phoneme tries, none heard: text 'Catch.' (AND GUDGE SAID), 'Catch!!' (GOD
    #   GUARD YOU), 'Catch' (I'D GODS YOU), 'Ketch!' (I'LL GET YOU), 'Kach!' (I JUDGE SAID); phonemes 'kˈæːtʃ!' (BUT
    #   GOD SHOULD BE), 'kʰˈætʃ!' (I CAN'T YOU SAID), 'kˈɛtʃ!' (I'LL GET YOU), 'kˈætʃ.' (AND GUDGE SAID), 'kˈæʧ!'
    #   (AND GUDGE), 'kˈætʃ' (I'D GODS YOU), 'kˈæːtʃ.' (GOD GUARD YOU), 'kˈætʃʰ!' (GOD YOU).
    'B19_s1': {'phonemes': "hˈɪt wˈʌn θˈaʊzənd lˈaɪks fˌɔːɹ pˈɑːɹt fˈɔːɹ.",
               'heard': ("I HIT ONE THOUSAND LEGS FOR PART FOUR", "I HIT ONE THOUSAND LIKES FOR PART FOUR SAID")},
    #   a light secondary stress on 'for', so the ks of 'likes' isn't swallowed into it. Before it: text 'lykes',
    #   text 'Likes' (both LEGS). Also heard right but not used: phonemes 'lˈaɪːks' (a longer vowel) and text
    #   'likes, for' (a comma adds a pause before the ask).
}

# Words the recognizer still misses on the finished sentence clip after 3 or more TTS-text tries (reported, never a
# speed change). 'beat' = what it hears on the whole beat as it plays.
UNRESOLVED = {
    'B01_s1': ("'Milo?' heard as MY LORD. Kokoro says the name right (mˈaɪloʊ); the recognizer doesn't know it. Whole "
               "beat: 'I MY LORD'",
               ["text 'Mylo?' (MY LORD)", "lead 'Oh,' (OH WELL)", "text 'My-lo?' (I LOW I)",
                "phonemes 'mˈaɪloʊ?' (MY LORD)", "lead 'Hey,' (OH NO)", "phonemes 'mˈaɪlˌoʊ?'", "phonemes 'mˈaɪlo?'",
                "text 'Mylow?'", "phonemes 'mˈaɪ lˈoʊ?'", "text 'Milo..?'", "phonemes 'mˈaɪlˌoʊ'", "text 'Milo'",
                "phonemes 'mˈaɪloː?'"]),
    'B03_s1': ("'Bro.' heard as AND BROWN, as in Part 2 (the recognizer writes this voice's 'bro' as BROW, BROAD or "
               "BROWN, never BRO). Whole beat: 'YOU BROW YOU GOT TALLOW' ('tall' run into the beat's silence)",
               ["text 'Bro,' (BROAD)", "text 'Bro' (I BROAD)", "phonemes 'bɹoʊ.' (BROWNE)", "phonemes 'bɹˈoʊ,' (BROAD)",
                "and Part 2's 7 tries on the same render"]),
    'B08_s1': ("'Bro.' heard as AND BROWN: the same render as B03_s1 (same voice, speed and text). Whole beat heard in "
               "full: 'YOU BROW YOUR JACKET'S TOO SMALL'",
               ["text 'Bro,' (BROAD)", "text 'Bro' (I BROAD)", "phonemes 'bɹoʊ.' (BROWNE)", "phonemes 'bɹˈoʊ,' (BROAD)",
                "(the same tries as B03_s1: one shared render)", "and Part 2's 7 tries on the same render"]),
    'B17_s5': ("(v2's B17_s3, the same render) 'hand.' heard as HANDS on the clip alone (the sentence-final d release); the whole beat is heard in "
               "full: '... IF HE TURNS HIS SHADOW HITS ITS HAND'",
               ["text without the stop", "phonemes without the stop", "phonemes 'hˈænd .'", "phonemes 'hˈɛnd.' (HEAD)",
                "phonemes 'hˈæːnd.'", "phonemes 'hˈænt.'", "phonemes 'hˌænd.'", "text without the comma",
                "phonemes 'hˈæn.'", "phonemes 'hˈand.'",
                "not used, though heard right: text '... hand now.' and phonemes 'hˈændə.' (both add a word or a "
                "syllable)"]),
    'B14_s4': ("'Bro.' heard as AND BROWN: v3's new 'Bro. The sun's going down.' starts with the same render as "
               "B03_s1 and B08_s1 (same voice, speed and text)",
               ["text 'Bro,' (BROAD)", "text 'Bro' (I BROAD)", "phonemes 'bɹoʊ.' (BROWNE)", "phonemes 'bɹˈoʊ,' (BROAD)",
                "(the same tries as B03_s1: one shared render)", "and Part 2's 7 tries on the same render"]),
}

# The outline's pre-measured beat lengths (data.py OUTLINE_TARGETS): the reference for the "moved more than 0.3 s"
# report. Not used to place anything.
BEAT_IDS = [f"B{i:02d}" for i in range(1, len(D.BEATS) + 1)]
APPROVED_DUR = {k: D.OUTLINE_TARGETS[k] for k in BEAT_IDS}
RUNTIME_MAX = D.RUNTIME_MAX
CHART_STORY = "story v3: B01-B12 v2's targets, B13-B19 the v3 plan"  # voice_lines.py's chart, row 1

# The picture cuts inside beats, from data.py's cuts (every beat boundary is checked too). Anchor: seconds into the
# beat, or a word of the beat's line (the cut lands on that word's start, from word_times.json).
CUTS = [(bid, anchor, f"{what} (-> {setup})") for bid, b in zip(BEAT_IDS, D.BEATS) for anchor, setup, what in b["cuts"]]
