# Single source of truth for Don't Open The Door, Part 4 ("Never Dark").
# build.py turns this into beats.json, BEAT_SHEET.md, SCRIPT.md and narration.txt, and runs the checks for the
# creator's direction (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON") plus the house checks that still
# apply. Never hand-edit those files: edit this one and rerun build.py.
#
# Story v2 ("Never Dark", ep04/OUTLINE.md), approved by the creator on 2026-12-06 with one word: "Approved" (question 1).
# The open choices were then put to him again, and he replied "Just do what you think is best" (2026-12-06), so every
# question takes the outline's default (DECIDED below): Q13 both rewordings are in the voice track (B08 "Light holds it,
# even when we're gone.", B14 "The plan: one second of dark, Brody as bait."; step 2's as-written renders are kept aside
# in audio/alternates/), Q14 the dryer keeps tumbling under the voice (DRYER_STOPS = False), Q15 last night's delivery is
# stamped 5:21 AM (DELIVERY_STAMP; S07 frames the boys from the knees up, so the doormat is never seen), Q2 the runtime
# is kept (about 80.7 s: the outline's 80.65 s plus the two rewordings), Q4 the trap freezes it for good in Part 8
# (whether a goodnight also finishes it is decided in the Part 8 outline; nothing here depends on it), and questions 3,
# 5-12 and 16 their defaults (each one the outline as written). Production follows the outline with those decisions:
# the 18 beats and every spoken line exactly as in narration.txt and OUTLINE.md section 4, the 15 camera setups and the
# set in section 9, and "Monster shots".
#
# Step 2 (audio first): every sentence is rendered at its voice's one fixed speed, cleaned (VIDEO_RULES D3) and
# measured by tools/animatic/voice_lines.py with src/voices.py. The dur and clips below are those measured clips
# (audio/timing.json) once step 2 has run, each sentence its own clip, GAP seconds apart (or the beat's own gaps), with
# the scripted lead and tail silences. OUTLINE_TARGETS keeps the outline's target lengths for the "moved" report.

STORY_VERSION = 2
SERIES = "Don't Open The Door"
EPISODE = 4
TITLE = "Never Dark"
RULE_NO = 6
RULE_TEXT = "NO DELIVERIES AFTER MIDNIGHT. IT LEARNS THE DRIVER'S VOICE."
CLOCK = ("5:59 PM on Day 1 (straight on from Part 3's freeze) -> 6:02 PM, they leave -> 6:03 PM, the laundromat -> a "
         "time-lapse to 6:19 PM -> 6:21 PM, their window goes dark -> 6:22 PM, the voice -> freeze at 6:23 PM. All of it "
         "happens in 24 minutes, on the flashlight's twenty.")
GAP = 0.4  # seconds of silence between two sentences of the same beat (each sentence is its own clip)
# The runtime (question 2 decided: keep it, about 80.7 s): the outline's 80.65 s plus question 13's two rewordings as
# step 2 measured them (B08 -0.27 s, B14 +0.34 s). The creator's guide is about 75 s, up to about 86 s with a reason;
# Part 3's approved 86.67 s is the precedent.
RUNTIME_TARGET = 80.72
RUNTIME_TOL = 1.0
RUNTIME_MAX = 86.0
RUNTIME_NOTE = ("80.72 s (question 2 decided: keep the runtime, about 80.7 s; the outline's 80.65 s plus question 13's "
                "two rewordings, +0.07 s): the journey (B05-B09) and the figuring-out (B11-B14) on top of an episode "
                "that opens on Part 3's freeze and ends on a take; the creator's limit is about 75 s, up to about 86 s "
                "with a reason")
RUNTIME_REASON = ""  # set only if the measured runtime ends up more than RUNTIME_TOL from RUNTIME_TARGET

# ---------------------------------------------------------------- THE DECIDED ITEMS (the outline's defaults)
# The creator's reply when the open choices were put to him again: every question takes the outline's default.
DECIDED_REPLY = "Just do what you think is best"
DECIDED_DATE = "2026-12-06"
# Q14, the dryer (decided: the default). False: the one running dryer keeps tumbling under the voice to the end, and
# B15's 0.5 s lead is a still beat on the empty sidewalk (no stop: a stop would make a viewer ask why it can stop a
# machine but not a light). True would bring back the as-written stop (sound only, in B15's lead). No time changes
# either way; the sound plan, the plant and the comment bait follow (step 5 reads this).
DRYER_STOPS = False
# Q15, last night's delivery stamp on Brody's notification (B10) (decided: the default). '5:21 AM': Brody was asleep
# on the couch by then in Part 2's time-lapse (his eyes-closed decal from about 4:49 by its clock), and Milo, awake on
# the hall floor, kept silent, so nobody answered the driver. The bag is never seen: S07 frames the boys from the knees
# up in the black corridor, so the doormat is out of frame, and nobody mentions it in Part 4 (the Part 6 outline says
# where those nuggets went). It is an overlay drawn in step 5: never bake a readable time into a storyboard frame.
DELIVERY_STAMP = "5:21 AM"
DELIVERY_STAMP_AS_WRITTEN = "3:47 AM"  # the outline's first draft; must not appear anywhere any more (build.py checks)
# Q13, two rewordings (decided: both go in). The reworded lines are in the voice track (step 2 rendered, cleaned (D3),
# checked and measured them exactly like the track's lines; src/q13_swap.py put them in); step 2's as-written renders
# are kept aside in audio/alternates/ as the alternates now (src/alternates.py measures them into alternates.json),
# never placed.
Q13_REWORDED = [
    dict(key="B08_s1", beat="B08", sentence=1, speaker="NARRATOR",
         line="Light holds it, even when we're gone.", as_written="Light holds it, even with nobody here.",
         caption="LIGHT HOLDS IT, / EVEN WHEN / WE'RE GONE. (yellow on 'we're gone')",
         caption_as_written="LIGHT HOLDS IT, / EVEN WITH / NOBODY HERE. (yellow on 'nobody here')",
         why="'even with nobody here' was said while both boys are still in the room (the outline's question 13b)"),
    dict(key="B14_s1", beat="B14", sentence=1, speaker="NARRATOR",
         line="The plan: one second of dark, Brody as bait.", as_written="One second of dark, with Brody as bait.",
         caption="THE PLAN: / ONE SECOND OF DARK, / BRODY AS BAIT. (red on 'bait')",
         caption_as_written="ONE SECOND / OF DARK, / WITH BRODY / AS BAIT. (red on 'bait')",
         why="told in the present tense like every event, 'It gets close. The lights come back.' could sound as if it "
             "were happening while nothing changes on screen; 'The plan:' marks it as a plan (question 13a)"),
]

SUMMARY = (
    "5:59 PM, straight on from Part 3. Brody is turning around, and the edge of his shadow is creeping toward its lit "
    "hand: if his shadow hits its hand, it moves. So Milo lifts the flashlight over his head, and Brody's shadow drops "
    "below its hand. Brody turns, looks way up at it, and is offended: \"Bro. That's my room.\" But the flashlight "
    "runs on TV-remote batteries: twenty minutes, maybe. Brody: \"Then we leave.\" And for once Brody is right: in the "
    "dark, it comes for him, anywhere, so they go where it's never dark: the laundromat across the street, lit white "
    "all night. Brody brings his laundry. Light holds it even with nobody holding the light, so Milo stands the "
    "flashlight on top of the TV, aimed at it: twenty minutes of light, and the laundromat is one minute away. 6:03 PM: "
    "not one dark corner. The ceiling glows edge to edge, every machine door hangs open with its drum lit, and Brody "
    "can't find his shadow. The phones charge at the outlet, and Brody's wakes up with last night's news: \"Your nuggets "
    f"were delivered.\" Last night, at {DELIVERY_STAMP}, to their front door. Brody orders forty more, to here. 6:21 PM: "
    "across the street, their window goes dark. It's free. They wait. Nothing comes, because in here there is no dark, "
    "not even a shadow, and Milo sees it: if it's ever in here, it never moves again. The plan: one second of dark, "
    "Brody as bait; it gets close; the lights come back. "
    + ("Then the dryer stops, and from the black beyond the glass door comes a voice: "
       if DRYER_STOPS else "Then, with the dryer still tumbling, from the black beyond the glass door comes a voice: ")
    + "\"SnackSprint. Forty nuggets for Brody.\" \"That's my nuggets!\" Brody is out the door before Milo gets it: it "
    "heard last night's driver, and real drivers walk in. Brody takes one step past the light. Black. Silence. The "
    "sidewalk at the edge of the light: one green slide. Brody is gone. Freeze at 6:23 PM, then the CTA."
)

# ---------------------------------------------------------------- THE CREATOR'S APPROVAL
APPROVAL_REPLY = "Approved"
APPROVAL_DATE = "2026-12-06"
APPROVAL = [
    ("The story (question 1: approved)",
     "Story v2, \"Never Dark\", as OUTLINE.md writes it: the 18 beats, every spoken line exactly as in narration.txt "
     "and OUTLINE.md section 4 (42 sentences, 183 words with question 13's two rewordings, each in its speaker's one "
     "voice), the 15 camera setups and the laundromat set in section 9, and \"Monster shots\"."),
    (f"The open choices (the creator: \"{DECIDED_REPLY}\", {DECIDED_DATE})",
     "Every question takes the outline's default. For 3, 5-12 and 16 the default is the outline as written; for 13, "
     "14 and 15 it is the change each question proposed; question 2 keeps the runtime; question 4 is the trap that "
     "freezes it for good."),
    ("Runtime (question 2: keep)",
     "About 80.7 s: the outline's 80.65 s plus question 13's two rewordings as measured (+0.07 s) = 80.72 s, kept by "
     "moving silence only (leads and tails), never by speed or words."),
    ("Rule 6 in Part 4 (question 3: the default)",
     "Rule 6, \"No deliveries after midnight. It learns the driver's voice.\", is Part 4's rule; rule 5 moves to Part 5."),
    ("GUEST-DRIVER (question 5: the default)",
     "Kokoro am_michael at a fixed 1.00, unused in the series so far: DRIVER's exact render plus only the light wall "
     "muffle through the glass door, with purple jitter captions."),
    ("The freeze, the tally and the power (questions 6, 7, 8: the defaults)",
     "Only black beyond the light's edge, the green slide on the line; a silent 3 -> 4 tally tick on 'gone', no stamp; "
     "the apartment's power stays out, unexplained (no breaker, no lamps)."),
    ("Lines kept (questions 9, 10, 16: the defaults)",
     "\"It gets close.\" stays; the CTA's stakes line is \"Before it keeps Brody.\"; Milo stays silent at the end (no "
     "\"Brody. Stop.\")."),
    ("The look and the open question (questions 11, 12: the defaults)",
     "Step 3 makes the shadowless laundromat look test first, before any other still; \"why not at noon\" is left "
     "unanswered in Part 4 (Part 7 answers it)."),
    ("Two rewordings (question 13: the default, both)",
     "B08 \"Light holds it, even when we're gone.\" and B14 \"The plan: one second of dark, Brody as bait.\" are in "
     "the voice track (step 2's measured renders, same voice, speed and cleaning); the as-written renders are kept "
     "aside in audio/alternates/."),
    ("The dryer (question 14: the default)",
     "It keeps tumbling under the voice (DRYER_STOPS = False); B15's 0.5 s lead is a still beat on the empty "
     "sidewalk. No time changes."),
    ("Last night's delivery (question 15: the default)",
     "The notification is stamped '5:21 AM' (Brody asleep by then, Milo silent), an overlay drawn in step 5; S07 "
     "frames the boys from the knees up, so the doormat is never seen; the Part 6 outline says where those nuggets "
     "went."),
    ("A hold, not a kill (question 4: the default)",
     "The trap freezes it for good in Part 8; whether a goodnight also finishes it is decided in the Part 8 outline. "
     "Nothing in Part 4 depends on it."),
]

# The outline's 16 questions and how each stands (OUTLINE.md "Questions for you" carries the same marks).
QUESTIONS = [
    (1, "The concept: \"Never Dark\"", "approved"),
    (2, "The runtime (about 80.7 s)", "decided: keep it (80.72 s with question 13's rewordings)"),
    (3, "The rule swap (rule 6 in Part 4, rule 5 in Part 5)", "decided: the default"),
    (4, "A hold, not a kill (a goodnight finisher in Part 8?)",
     "decided: the trap freezes it for good in Part 8 (whether a goodnight also finishes it: the Part 8 outline)"),
    (5, "GUEST-DRIVER's voice (am_michael at 1.00)", "decided: the default"),
    (6, "The freeze (only black beyond the light's edge)", "decided: the default"),
    (7, "The tally (a silent 3 -> 4 tick on 'gone', no stamp)", "decided: the default"),
    (8, "The power (stays out, unexplained)", "decided: the default"),
    (9, "\"It gets close.\" (kept)", "decided: the default"),
    (10, "The CTA's stakes line (\"Before it keeps Brody.\")", "decided: the default"),
    (11, "The shadowless look (a look test first)", "decided: the default"),
    (12, "\"Why not at noon?\" (left unanswered)", "decided: the default"),
    (13, "Two lines that can be misheard (B08, B14 rewordings)", "decided: the default (both rewordings, in the track)"),
    (14, "The dryer stopping (B15)", "decided: the default (no stop: it keeps tumbling under the voice)"),
    (15, "Last night's delivery (the stamp, the bag)",
     "decided: the default (5:21 AM; S07 knees-up, no doormat; the Part 6 outline places the nuggets)"),
    (16, "Milo's last second (B16: silent)", "decided: the default"),
]

# What the creator asked for Part 4 and in earlier parts, and what Part 4 does (SCRIPT.md, "Your notes").
NOTES_RESPONSE = [
    ("\"okay start part 4 lets start on making a way they can defeat the monster. Also have them leave the house and go "
     "somewhere and at that place they figure out out to beat it\"",
     "They leave at 6:02 PM (B08) because the flashlight has twenty minutes and, in the dark, it comes for Brody "
     "anywhere (B05-B06). They go to the laundromat across the street, the one place that never goes dark (B07), and "
     "walk in at 6:03 PM (B09). There the flashlight dies across the street and it's free (B11); nothing comes (B12); "
     "the place itself shows Milo the answer: no dark, not even a shadow, so if it's ever in here, it never moves "
     "again (B13), and the trap follows (B14): one second of dark, Brody as bait, the lights come back. It is built "
     "only from rules the viewer has already seen."),
    ("One clear story line (Part 2: \"too all over the place\")",
     "One line of events, each caused by the one before: the shadow -> the raised light -> the dying batteries -> leave "
     "-> the propped light -> the laundromat -> the phones charge (last night's delivery; forty more) -> the flashlight "
     "dies -> nothing comes -> the way to beat it -> the voice from the dark -> Brody steps out -> gone. No side plots."),
    ("Every step explained in words (Part 2: \"connect the dots\")",
     "Why turning is dangerous (B02). How Milo stops it (B03). Why they leave (B05-B06). Why the laundromat (B07). Why "
     "it doesn't follow them (B08). When it's free (B11). Why it doesn't come in (B12). How to beat it (B13-B14). Whose "
     "voice that is (B16). How Milo knows (B16). How Brody is taken (B17)."),
    ("Enough dialogue that nothing is a wordless mystery",
     "Brody has seven lines (26 words), each doing a job; the monster speaks once, in the driver's voice."),
    ("Real pauses, not too fast (Part 2: \"moving too quickly\")",
     "0.4 s after every sentence, longer where it matters: 0.7 s as the shadow slides (B03), 0.6 s as the front door "
     "shuts (B08), 1.0 s on the black window (B11), the 1.0 s wait before \"Nothing comes.\" (B12), 1.0 s of total "
     "silence after Brody's last step (B16), 0.8 s on the slide before anyone speaks (B17)."),
    ("The voices stay the same the whole time",
     "One Kokoro voice, one speed and one level per speaker: NARRATOR am_adam 1.09, BRODY am_puck 1.15 with exactly "
     "highpass=f=120,treble=g=3, DRIVER am_michael 1.00 dry. The copy is the driver's own render with only the light "
     "wall muffle. No whispers, no '...', no pitch shifts, no per-line speeds, no emotion processing."),
    ("Part 3: \"real action\", \"show the monster\", \"speed up\"",
     "The action is physical and quick: the raised light, the escape, the propped flashlight, the crossing, Brody out "
     "the door. It's shown whole and frozen in light for the first 30 s, then never again. About 26 timeline segments "
     "before the freeze, one every 2.9 s."),
]

# ---------------------------------------------------------------- LIKE GOAL + CTA ALTERNATES
# Set the real goal from Part 3's first-48-hour likes (SERIES_BIBLE.md section 12) before rendering the end card.
LIKE_GOAL = 1000
CTA_ALTERNATES = [  # first row must equal the CTA beat's narration
    ("1,000 (default)", "Hit one thousand likes for part five. Before it keeps Brody.", "1K LIKES = PART 5"),
    ("500", "Hit five hundred likes for part five. Before it keeps Brody.", "500 LIKES = PART 5"),
    ("250", "Hit two hundred fifty likes for part five. Before it keeps Brody. (12 words)", "250 LIKES = PART 5"),
    ("2,500", "Hit twenty-five hundred likes for part five. Before it keeps Brody.", "2.5K LIKES = PART 5"),
]

# ---------------------------------------------------------------- VOICE CAST (one voice, one speed, one level each)
# kokoro + speed are used for EVERY line of that speaker; src/voices.py renders exactly this (build.py checks the two
# agree). A copy (copies=...) is the copied person's exact render, and the only addition is the light wall muffle
# (Part 2's GUEST-MILO and GUEST-BRODY pattern). No whisper, pitch or emotion processing.
BRODY_CHAIN = "highpass=f=120,treble=g=3"
WALL_MUFFLE_CHAIN = "lowpass=f=3000:poles=2"  # exactly Part 2's (ep02/src/voices.py MUFFLE)
WALL_MUFFLE = ("light through-the-wall muffle: low-pass about 3 kHz at 12 dB/octave (" + WALL_MUFFLE_CHAIN + "), no "
               "reverb, no pitch change, panned toward its door, then normalized to the same loudness as every line")
COPY_CAPTIONS = ("Captions: purple #B58CFF italic with a 2-frame jitter on every copy line, so a copy never looks like "
                 "a real speaker's white or green captions")
VOICE_CAST = [
    dict(voice="NARRATOR", who="Milo, first person, voice-over (never on camera; he never speaks out loud in Part 4)",
         kokoro="am_adam", speed=1.09, fx="none", copies=None,
         plan="Kokoro am_adam at speed 1.09 for every line (Part 1's base speed, as in Parts 2 and 3). Read flat; the "
              "words and the pauses carry it.",
         mix="Dry, centred and close. The reference loudness: every speaker is normalized to the same level. White "
             "captions."),
    dict(voice="BRODY", who="Brody, Milo's roommate", kokoro="am_puck", speed=1.15,
         fx="Part 1's fixed 'bright' EQ, exactly " + BRODY_CHAIN, copies=None,
         plan="Kokoro am_puck at speed 1.15 with exactly " + BRODY_CHAIN + " for every line, as Parts 1-3 shipped. No "
              "shout, no whisper, no acted delivery.",
         mix="Dry and close, with his one placement for every line (pan -0.2, as in Part 3: frame left in S05, S06 and "
             "S11, where he speaks most; never re-panned per line). Same loudness as the narrator. Green captions."),
    dict(voice="DRIVER", who="The SnackSprint delivery driver (not heard as himself in Part 4; his voice is the one "
                             "the copy learned at their front door last night, and Part 5's bait)",
         kokoro="am_michael", speed=1.00, fx="none", copies=None,
         plan="Kokoro am_michael at a fixed 1.00, unused in the series before Part 4 and the slowest speed in the cast "
              "(A6 wants the copy slower than everyone). Read flat.",
         mix="Dry and close if he is ever heard in the scene. White captions in quote marks would be his if he ever "
             "speaks as himself (Part 5)."),
    dict(voice="GUEST-DRIVER", who="The Late Guest using last night's delivery driver's voice, from the dark beyond the "
                                   "laundromat's glass door (B15 only)",
         kokoro="am_michael", speed=1.00, fx="wall muffle", copies="DRIVER",
         plan="DRIVER's exact render of each sentence (am_michael at 1.00, the same trim and clip settings), so it is "
              "the driver's voice, not an imitation.",
         mix="Required on every line, the same settings each time: the " + WALL_MUFFLE + ". From the dark beyond the "
             "glass door (S08 looks straight out through it: centred, pan 0.0). " + COPY_CAPTIONS + "."),
]
# Not used in Part 4: MILO (OUT LOUD) (Milo is silent at the end, question 16 as written), a phone-speaker filter (the
# notification is read out loud by Brody; no phone plays a voice).

# ---------------------------------------------------------------- RULE STRIP + OVERLAYS
RULES_OVERLAY_INTRO = ("One rule strip, never the whole note: H.'s marker handwriting on a torn strip of yellowed lined "
                       "paper (the style of Parts 2-3), sliding in at B16's start as Brody hits the push bar and staying "
                       "to the cut to black (about 4.2 s; A8: at least 4 s), a red marker circle drawing round the '6' "
                       "over 0.4 s from its arrival (its number isn't spoken). Exact text:")
RULES_OVERLAY = [
    "6. NO DELIVERIES AFTER MIDNIGHT. IT LEARNS THE DRIVER'S VOICE.",
]
# The story clock, beat by beat: (beat, anchor, the time shown). anchor = seconds into the beat or a word of its line.
STORY_CLOCK = [
    ("B01", 0.0, "5:59 PM"),
    ("B08", "One", "6:02 PM"),     # flips on the cut to S07
    ("B09", 0.0, "6:03 PM"),       # on the door bell, in the 0.6 s lead
    ("B10", 0.0, "6:03 PM -> 6:19 PM"),  # spins in the 0.5 s lead (the time-lapse), stopping dead
    ("B11", 0.0, "6:21 PM"),
    ("B15", 0.0, "6:22 PM"),
    ("B17", 0.0, "6:23 PM"),       # frame 1, the scare peak; held through the freeze
]
TALLY = dict(start="RULES BROKEN: 3", start_beat="B02", end="RULES BROKEN: 4", tick_beat="B17", tick_word="gone",
             stamp=False, sound=False)  # question 7 as written: a silent red tick, no 'RULE 6: BROKEN' stamp
OVERLAYS = [
    "Corner clock, small, red, top-left: '5:59 PM' from frame 1; flips to '6:02 PM' on the cut to S07 in B08; '6:03 PM' "
    "on the door bell in B09's lead; spins '6:03 PM' to '6:19 PM' in B10's 0.5 s lead (the time-lapse), stopping dead; "
    "'6:21 PM' at B11's start; '6:22 PM' at B15's start; '6:23 PM' on B17's frame 1, held through the freeze.",
    "Top label 'DON'T OPEN THE DOOR - PART 4' (small, white, top safe zone) and the corner tally 'RULES BROKEN: 3' "
    "fade in on the cut to S02 (B02's first frame) and go off on the freeze (C5). Nothing covers Brody or its fingers "
    "in the first 1.5 s.",
    "The tally ticks 'RULES BROKEN: 3' to '4' in red on 'gone' (B17), with no stamp and no sound (question 7 as "
    "written). No 'RULE 6: BROKEN' stamp anywhere.",
    f"B10: Brody's notification builds word by word over his phone screen in sync with his voice (A8: it is his "
    f"caption): 'Your nuggets were delivered.', stamped '{DELIVERY_STAMP}' (question 15, decided: Brody was asleep "
    f"by then). Plain: no app name, no logo, no real interface (the PHONE lock). Drawn in step 5; never baked into a "
    f"storyboard frame.",
    "B16: the rule 6 strip (above), from the beat's start to the cut to black, with the red circle round the '6'.",
    "The laundromat's back-wall sign 'OPEN 24 HOURS' is a plain 2D overlay (no name, no logo), when the back wall is in "
    "frame (S11, S13).",
    "Sound captions: none. The outline captions no sound in Part 4: the dryer, the bell and the voice's arrival are "
    "heard, not captioned, and the purple captions are the only on-screen tell.",
    "B18: a red flash on the freeze, a red marker circle round the green slide, and the end card '1K LIKES = PART 5', "
    "on from the freeze to the end. The tally, the top label and the spoken captions go off on the freeze (C5), "
    "leaving only the CTA captions under the card.",
    "Caption colours: narrator white with one yellow or red key word; Brody green (B10's first line: the notification "
    "text is his caption, green outline); GUEST-DRIVER purple #B58CFF italic with a 2-frame jitter. In a beat with "
    "mixed speakers each sentence takes its own speaker's colour.",
    "Not used in Part 4: the full rules note, the knock counter, the battery icon or any power meter (FNAF: the "
    "deadline is only said, 'Twenty minutes'), door-to-door arrows, the name tag, the goofy music, a stamp.",
]

# Character continuity (bible section 5 locks; every frame).
CONTINUITY = [
    "Brody wears his locked grin decal in every frame (it never changes: his 'eyes go wide' cues are carried by his "
    "head and body) and the orange wristband on his right wrist; one blue and one green slide sandal (bible 10.5).",
    "Milo: his locked look from Parts 1-3; he never speaks out loud in Part 4 (no lip-sync needed anywhere).",
    "Every phone is the PHONE lock's plain black slab; the notification shows no app name, logo or real interface.",
    "The monster is 'it' everywhere on screen and in the voice-over; it is never named.",
]

# ---------------------------------------------------------------- SHOT PLAN (camera setups; locked at step 3)
# Fifteen setups (bible section 3: 12-16). All are local three.js renders on the built sets, re-rendered fresh (no clip
# is reused across episodes). Part 3's apartment set and libraries are the starting point (tools/storyboard/lib/
# ep03-set.js, set.js, figures.js, ep03-anim-g6.js for the S19/S20 rigs); every lit shot of the whole figure imports
# Part 3's freeze pose from tools/storyboard/lib/ep03-guest-pose.js unchanged (that file is never edited). The building
# corridor is set.js's CORRIDOR group from Part 1, with its light off. The laundromat and the street backdrops are new.
SHOT_PLAN = [
    ("S01", "Brody's doorway, wide and front-on, the frame Part 3 froze on: Brody in the warm beam from off frame left, "
            "it stooped in his open doorway behind him, fingers an inch from his head (B01); it alone in the beam, "
            "whole and frozen, reaching into the empty air where Brody stood (B06). Part 3's S19 wide "
            "(scenes/ep03/S19.js), re-rendered; new: Brody's head turn continuing, the state without Brody."),
    ("S02", "The close: its lit fingers and the top edge of Brody's shadow on the door. The shadow creeps toward them "
            "(B02), then slides down below them as the light rises (B03). Part 3's S19 close lens (fix 6); new: the "
            "shadow drop."),
    ("S03", "Milo behind the flashlight, the beam toward camera, a soft flare: he lifts it over his head (B03); it "
            "yellows and dims (B05). Part 3's S20 (scenes/ep03/S20.js), re-rendered; new: the arms going up, the "
            "dimming."),
    ("S04", "Side-on in the raised beam: Brody turned to face it under its frozen hand (a gap of at least 20 px at "
            "phone size), his shadow low on the door; the thumb jab; he ducks out. New."),
    ("S05", "Wide across the living room from the kitchen side: Brody by the couch with his thumb toward the front "
            "door, it far right in Brody's doorway in the beam (B05); Milo standing the flashlight on top of the TV, "
            "aimed at it, the beam covering it head to feet with nothing between them (B08; Brody out of frame). New "
            "angle on the built set."),
    ("S06", "The bare living-room window from inside, at night: the black street, no streetlight, and across it the "
            "laundromat's wide white glow at street level; Brody steps in with the laundry basket (B07, punch-in). "
            "New: the window from inside plus a new street backdrop (the laundromat's lit front, small and far)."),
    ("S07", "The front door from the dark building corridor, the boys framed from the knees up (the doormat is never "
            "in frame: question 15): the door opens inward, the boys back out into the black, the living room glowing "
            "at the far end of the entry hallway (its doorway out of frame); Milo pulls the door shut. Part 1's "
            "CORRIDOR group (set.js), light off; re-lit by the spill from inside."),
    ("S08", "The laundromat's glass door from inside, low three-quarter: the door, its push bar and bell, the lit strip "
            "of sidewalk outside and the black street beyond. The arrival (B09), the empty sidewalk under the voice "
            "(B15), Brody out the door and Milo's arm (B16). New set."),
    ("S09", "Close on the white floor: Brody's hand and lifted slide with no shadow (B09); Milo's sneakers with no "
            "shadow (B13). New set."),
    ("S10", "Close on the wall outlet on the back wall at the folding table's end, at table height (never under the "
            "table, the one spot a viewer would read as dark): the two plain black phones charging, the clock spin, "
            "the notification. New set; PHONE lock."),
    ("S11", "Two-shot at the folding table from the front, the twelve lit open drums behind: Milo in a plastic chair, "
            "Brody cross-legged on the table; the gray breaker box on the back wall beside the outlet (never pointed "
            "at). New set."),
    ("S12", "Through the laundromat's front window (Milo's shoulder and palm on the glass at frame edge): across the "
            "black street, the apartment building's dark front, one window glowing faintly yellow, then black. New "
            "backdrop: the building's front."),
    ("S13", "High wide from a top corner of the laundromat: the white floor, the drums, the table, Milo in the middle, "
            "Brody at the table, the glass door and the black street at frame top. A slow push-in. New set."),
    ("S14", "Milo close, low angle, looking up at the ceiling panels, lit flat from everywhere; a slow push-in. New "
            "set."),
    ("S15", "Low on the sidewalk outside the laundromat, along the light's edge: the glass door swinging at frame left, "
            "the white pool of light on the concrete, the black street beyond, one green slide on its side on the line "
            "where the light ends. Becomes the freeze. New; Brody's slide mesh from figures.js."),
]
LAUNDROMAT_SET = (
    "THE LAUNDROMAT (Ep 4 on). A small corner laundromat across the street from the apartment building, at street "
    "level, open all night. A white tiled floor and white walls. A ceiling of square glowing panels edge to edge, the "
    "only light, flat from everywhere, so that nothing casts a shadow (step 3 makes this look test first, question 11 "
    "as written). Six front-loading washers along one wall and six dryers stacked along the other, with blank fronts "
    "(no brand, no logo) and every round glass door propped open, the drums lit inside by the panels. One dryer is "
    "running at first (a steady tumble"
    + ("; it stops in B15)." if DRYER_STOPS else "; it keeps tumbling to the end, under the voice too: question 14).")
    + " A long folding table down the middle with two molded plastic chairs. A wall outlet on the back wall at the "
    "table's end, at table height (never staged under the table), and beside it on the back wall a small plain gray "
    "breaker box (never pointed at). A plain sign on the back wall, 'OPEN 24 HOURS' (a 2D overlay, no name, no logo). A "
    "glass front door with a push bar and a small bell, and a wide front window beside it looking across the black "
    "street at the apartment building's front (a backdrop: the dark facade and one window that is theirs). Outside the "
    "door, a strip of sidewalk lit white by the doorway, ending in a clean edge, and beyond it black (no streetlight on "
    "this block, no moon: any light would hold it). No back door, no back room, no dark corner. Nobody else is in it. "
    "Props: a plain plastic laundry basket heaped with clothes (Brody's). Its front wall (glass door, window, the lit "
    "strip of sidewalk) is built to be shot from both sides: S08 looks out through the door and S15 looks back along "
    "it from the sidewalk. The two street views (S06: the laundromat's lit front, small and far; S12: the apartment "
    "building's dark front) are flat far backdrops, black but for that one lit front and that one window. Blocking: in "
    "the apartment, as Part 3: Brody's door on the living room's right wall, the TV on its stand beside the hall mouth "
    "(the flashlight on top of it has a clear line to Brody's doorway, over the open floor, past nothing), the kitchen "
    "corner on the left. At the laundromat: the glass door and the front window face the apartment building across "
    "the street; the folding table runs from the door toward the back wall, with the washers on its left and the "
    "dryers on its right as you walk in."
)

# ---------------------------------------------------------------- BEATS
# dur = seconds (measured at step 2: lead + clips + GAP (or gaps) between sentences + tail).
# voice = the first sentence's speaker; speakers (optional) = one speaker per sentence for a beat with mixed speakers;
# without it every sentence is the beat's voice. sources = where each in-scene speaker of the beat stands ({speaker:
# where}); a single-speaker in-scene beat keeps 'source'. whisper is False on every beat (the creator's direction).
# lead/tail = silence before the first and after the last sentence. clips = each sentence's measured clip length
# (audio/lines/B##_SPEAKER_s#.wav: the speech plus D3's 15 ms / 40 ms trim margins). gaps (optional) = the silence
# between each pair of sentences where a beat needs other than GAP (scripted pauses: B03's 0.7 s slide, B11's 1.0 s
# black window).
# hold = the outline's scripted silent hold (s, inside the lead or the tail; 0 if none), hold_in says where, hold_min =
# the least it may shrink to (the outline's hold minus 0.2 s, never under 0.5 s; 1.0 s for B12's wait; B16's tail keeps
# its 1.0 s of black). The house "holds out" pace takes out every lead over 0.3 s and every tail over 0.5 s.
# first = the setup on screen at the beat's first frame; continues = True when that setup simply carries on from the
# beat before (no cut at the boundary); cuts = the picture cuts inside the beat (OUTLINE.md section 9's cut list), each
# (anchor, setup, what): anchor is seconds into the beat or a word of the line (the cut lands on that word's start).
# 'BLACK' is a cut to black. marks = other sync events inside a beat that are NOT cuts (a punch-in, a light change, an
# overlay, an action on a word): (anchor, what). light = the light on the monster where it is in frame (None: it isn't).
# laugh = a comic beat. peak_at = seconds into the beat of the loudest hit (the scare peak). freeze = the beat plays
# over the frozen frame.
BEATS = [
    dict(part="HOOK", dur=1.73, voice="NARRATOR",
         narration="Brody is turning around.",
         lead=0.1, clips=[1.33], tail=0.3, hold=0.0, whisper=False,
         first="S01", cuts=[], marks=[], light="beam",
         emotion="Brody, front-on in the warm beam, hands still up at his mouth, keeps turning his head and shoulders "
                 "slowly toward his door. His grin decal never changes",
         action="Straight on from Part 3's freeze, 5:59 PM. Frame 1 (S01): Brody in the flashlight beam from Milo off "
                "frame left; behind him, stooped in his open bedroom doorway, the monster, whole and frozen, its "
                "fingers an inch from the back of his head (Part 3's freeze pose, unchanged, from ep03-guest-pose.js; "
                "Brody's right arm tucked against his chest as Part 3's STEP6 item 1 fix). As he turns, the edge of his "
                "shadow on the door creeps toward its lit fingertips, visibly short of them.",
         location="Brody's bedroom door, on the living room's right wall (5:59 PM, Day 1)",
         camera="S01: wide, front-on (Part 3's S19 wide), locked off",
         shots=["S01"],
         sfx="Frame 1: the thin buzz of the old flashlight bulb and the scuff of Brody's slide as he turns. No sub-bass "
             "under the line.",
         music="A very low dark drone from frame 1.",
         captions="BRODY IS / TURNING AROUND. (white, red on 'around')",
         onscreen="Only the small red corner clock '5:59 PM' (top-left). Nothing covers Brody or its fingers.",
         emphasis=["around"]),
    dict(part="HOOK 2", dur=2.83, voice="NARRATOR",
         narration="If his shadow hits its hand, it moves.",
         lead=0.3, clips=[2.05], tail=0.48, hold=0.0, whisper=False,
         first="S02", cuts=[], marks=[(0.0, "the top label and the tally 'RULES BROKEN: 3' fade in on the cut")],
         light="beam",
         emotion="Brody's shoulders keep turning, slowly",
         action="Cut to S02 (Part 3's S19 close lens): its three long gray fingers, lit by the beam, and the top edge of "
                "Brody's shadow on the door creeping toward them, with a gap you can read at phone size. Nothing of it "
                "moves.",
         location="Brody's door, close",
         camera="S02: the close on its fingers and the edge of Brody's shadow",
         shots=["S02"],
         sfx="The bulb buzz; a slow scuff.",
         music="The drone; a slow low pulse starts.",
         captions="IF HIS SHADOW / HITS ITS HAND, / IT MOVES. (red on 'moves')",
         onscreen="The top label 'DON'T OPEN THE DOOR - PART 4' and the corner tally 'RULES BROKEN: 3' fade in on the "
                  "cut and stay to the freeze. Clock '5:59 PM'.",
         emphasis=["moves"]),
    dict(part="THE SAVE", dur=4.90, voice="NARRATOR",
         narration="So I lift the light over my head. His shadow drops below its hand.",
         lead=0.3, clips=[1.67, 1.73], gaps=[0.7], tail=0.5, hold=0.0, whisper=False,
         first="S03", cuts=[("His", "S02", "cut on 'His' to S02: the shadow drops")], marks=[], light="beam",
         emotion="Milo stretches up on his toes, both hands lifting the flashlight high over his head, arms locked",
         action="'So I lift...' over S03 (Part 3's S20): Milo behind the flashlight, the beam toward camera, a soft "
                "flare; he raises it over his head and the flare climbs. Cut on 'His' to S02: as the light rises, the "
                "edge of Brody's shadow slides down the door away from its fingers, which stay lit; by 'hand' it sits a "
                "hand's width below them. The beam never leaves its fingers. The 0.7 s pause between the sentences is "
                "the slide.",
         location="Milo behind the flashlight, then Brody's door",
         camera="S03; cut on 'His' to S02",
         shots=["S03", "S02"],
         sfx="Milo's socks squeak as he stretches; the bulb buzz rises with the light.",
         music="The pulse eases on 'hand'.",
         captions="SO I LIFT THE LIGHT / OVER MY HEAD. / HIS SHADOW DROPS / BELOW ITS HAND. (red on 'hand')",
         onscreen="(none)",
         emphasis=["hand"]),
    dict(part="FRIEND", dur=2.58, voice="BRODY", laugh=True,
         source="under its frozen hand, side-on in S04 (his one placement, pan -0.2)",
         narration="Bro. That's my room.",
         lead=0.5, clips=[0.47, 0.71], tail=0.5, hold=0.5, hold_in="lead", hold_min=0.5, whisper=False,
         first="S04", cuts=[], marks=[("room", "the thumb jab past it into his bedroom")], light="beam",
         emotion="Brody finishes the turn, tips his head way back to look up at it, then jabs a thumb past it into his "
                 "bedroom, offended",
         action="S04, side-on in the raised beam: Brody turned to face it, under its frozen hand (a gap of at least 20 "
                "px at phone size), his shadow low on the door below its fingers. The 0.5 s lead is the end of his turn "
                "and the look up. On 'room', the thumb jab. In the tail he ducks sideways out from under its hand, never "
                "touching it. It doesn't move.",
         location="Brody's doorway, side-on",
         camera="S04: side-on in the raised beam",
         shots=["S04"],
         sfx="Brody's slide scuff. No comic sound: it's in frame (as Part 3). Brody dry and close.",
         music="The drone dips under the line.",
         captions="BRO. / THAT'S MY ROOM. (green)",
         onscreen="(none)",
         emphasis=["room"]),
    dict(part="THE BATTERIES", dur=4.41, voice="NARRATOR", speakers=["NARRATOR", "NARRATOR", "BRODY"],
         sources={"BRODY": "by the couch, frame left of S05 (his one placement, pan -0.2)"},
         narration="Remote batteries. Twenty minutes, maybe. Then we leave.",
         lead=0.3, clips=[1.06, 1.12, 0.68], gaps=[0.4, 0.5], tail=0.35, hold=0.0, whisper=False,
         first="S03", cuts=[("Then", "S05", "cut on 'Then' to S05")], marks=[], light="beam",
         emotion="Milo, arms still high, gives the flashlight one flat look as the flare yellows. Brody, out from under "
                 "its hand and by the couch, claps once and throws a thumb at the front door",
         action="S03: the flare yellows and dims a touch, then steadies, weaker (the TV remote's batteries from Part 3). "
                "Cut on 'Then' to S05 (wide across the living room from the kitchen side): Brody by the couch, thumb "
                "toward the hall mouth and the front door; far right, it stands stooped in Brody's doorway, whole and "
                "frozen in the beam from Milo off frame left. The TV on its stand at frame right, below the beam (the "
                "plant for B08).",
         location="Milo; the living room",
         camera="S03; cut on 'Then' to S05",
         shots=["S03", "S05"],
         sfx="The bulb's buzz sags in pitch as it dims.",
         music="The low pulse.",
         captions="REMOTE BATTERIES. / TWENTY MINUTES, / MAYBE. (white, red on 'maybe'); THEN WE LEAVE. (green)",
         onscreen="(none)",
         emphasis=["maybe"]),
    dict(part="WHY LEAVE", dur=5.16, voice="NARRATOR",
         narration="In the dark, it comes for him. Anywhere. So we go where it's never dark.",
         lead=0.3, clips=[1.46, 0.65, 1.55], gaps=[0.3, 0.4], tail=0.5, hold=0.0, whisper=False,
         first="S01", cuts=[("So", "S06", "cut on 'So' to S06: the window")], marks=[], light="beam",
         emotion="Nothing moves. Milo's beam is rock steady",
         action="S01, the beam on it: it alone in Brody's doorway, whole and frozen, still reaching into the empty air "
                "where Brody stood (the light visibly on it). Cut on 'So' to S06: the bare living-room window from "
                "inside (no blind since Part 3; it faces west, onto the street). The street below is black, with no "
                "streetlight on this block; across it, at street level, one wide white glow: the laundromat, lit edge "
                "to edge.",
         location="Brody's doorway; the living-room window",
         camera="S01; cut on 'So' to S06",
         shots=["S01", "S06"],
         sfx="The bulb buzz; on the cut, a faint far-off fluorescent hum from across the street.",
         music="The pulse; a thin cold tone on the window.",
         captions="IN THE DARK, / IT COMES FOR HIM. (red on 'him') / ANYWHERE. (red) / SO WE GO / WHERE IT'S / NEVER "
                  "DARK. (yellow on 'never dark')",
         onscreen="(none)",
         emphasis=["him", "Anywhere", "never dark"]),
    dict(part="THE PLACE", dur=4.73, voice="NARRATOR", laugh=True, speakers=["NARRATOR", "BRODY"],
         sources={"BRODY": "stepping in at frame left of S06 (his one placement, pan -0.2)"},
         narration="The laundromat across the street never goes dark. I'll bring my laundry.",
         lead=0.3, clips=[2.48, 0.95], gaps=[0.5], tail=0.5, hold=0.0, whisper=False,
         first="S06", continues=True, cuts=[],
         marks=[("I'll", "Brody steps in at frame left with the basket"),
                ("laundry", "snap punch-in to 120% (not a cut: OUTLINE.md section 9's cut list has none here)")],
         light=None,
         emotion="Brody steps into frame with a full laundry basket on his hip, chin up, ready for the trip",
         action="S06 continues: the white glow across the black street. On 'I'll', Brody steps in at frame left with a "
                "plain plastic laundry basket heaped with clothes on his hip and looks out at the glow. A snap punch-in "
                "to 120% on 'laundry'.",
         location="The living-room window",
         camera="S06 (punch-in on 'laundry')",
         shots=["S06"],
         sfx="The far fluorescent hum; a plastic basket creak on Brody's entrance; a tiny comic 'boop' just after "
             "'laundry' (it isn't in frame).",
         music="The thin tone.",
         captions="THE LAUNDROMAT / ACROSS THE STREET / NEVER GOES DARK. (yellow on 'dark'); I'LL BRING / MY LAUNDRY. "
                  "(green)",
         onscreen="(none)",
         emphasis=["dark"]),
    dict(part="THE ESCAPE", dur=5.63, voice="NARRATOR",
         narration="Light holds it, even when we're gone. Twenty minutes of light. One minute away.",
         lead=0.3, clips=[1.75, 1.12, 0.96], gaps=[0.5, 0.4], tail=0.6, hold=0.6, hold_in="tail", hold_min=0.5,
         whisper=False,
         first="S05", cuts=[("One", "S07", "cut on 'One' to S07: the corridor")],
         marks=[("One", "clock '5:59 PM' -> '6:02 PM' on the cut; nothing of it on screen from here on")],
         light="propped beam",
         emotion="Milo sets the flashlight down slowly with both hands, never letting the beam leave it, then backs away "
                 "one step at a time",
         action="S05: Milo stands the flashlight on top of the TV, aimed down across the room at Brody's doorway; the "
                "beam covers it from head to feet, and nothing stands between them (a shadow is dark). Far right, it "
                "stays frozen in the beam. Brody is out of frame by the hall mouth (two characters in shot: Milo and "
                "it). Cut on 'One' to S07: the front door from the dark building corridor (Part 1's corridor; its light "
                "died in Part 1), the boys framed from the knees up (the doormat is never in frame: question 15): the "
                "door opens inward and the boys back out into the black, Brody with the basket, Milo last, eyes on the "
                "apartment; down the entry hallway behind them the living room glows from the propped beam (its doorway "
                "is round the corner, out of frame). In the tail (the 0.6 s hold), Milo pulls the door shut.",
         location="The living room; the building corridor (6:02 PM)",
         camera="S05; cut on 'One' to S07 (the boys from the knees up)",
         shots=["S05", "S07"],
         sfx="The flashlight's base clicks down on the TV; off frame, phones and cables clatter into the basket; the "
             "front door's latch, then a soft, careful shut.",
         music="The low pulse, rising.",
         captions="LIGHT HOLDS IT, / EVEN WHEN / WE'RE GONE. (yellow on 'we're gone'); TWENTY MINUTES / OF LIGHT. "
                  "(white, red on 'light'); ONE MINUTE / AWAY. (white)",
         onscreen="The clock flips '5:59 PM' to '6:02 PM' on the cut to S07.",
         emphasis=["we're gone", "light"]),
    dict(part="ARRIVAL", dur=4.46, voice="NARRATOR", laugh=True, speakers=["NARRATOR", "BRODY", "BRODY"],
         sources={"BRODY": "at the white floor, close (S09; his one placement, pan -0.2)"},
         narration="Not one dark corner. Bro. Where's my shadow?",
         lead=0.6, clips=[1.21, 0.47, 0.88], gaps=[0.5, 0.4], tail=0.4, hold=0.6, hold_in="lead", hold_min=0.5,
         whisper=False,
         first="S08", cuts=[("Bro", "S09", "cut on 'Bro.' to S09: the white floor")],
         marks=[(0.0, "the door swings in on the bell; clock '6:03 PM'")], light=None,
         emotion="Milo, just inside the door, lets his shoulders drop for the first time. Brody sets the basket down, "
                 "waves his hand over the white floor, then lifts one foot and looks under it",
         action="S08 (the laundromat's glass door from inside, low three-quarter): the black street beyond the glass. In "
                "the 0.6 s lead the door swings in (bell) and the boys step into flat white light from every side: a "
                "ceiling of glowing panels, white walls and floor, six washers and six dryers with every round glass "
                "door propped open and the drums lit inside. Cut on 'Bro.' to S09: close on the white floor: Brody's "
                "hand waves over it, then his slide sandal lifts: no shadow under either.",
         location="The laundromat (6:03 PM)",
         camera="S08; cut on 'Bro.' to S09",
         shots=["S08", "S09"],
         sfx="The door bell; the panels' even hum; one dryer tumbling somewhere, steady"
             + (" (so its stop in B15 is heard)" if DRYER_STOPS else "") + "; a small comic 'bloop' just after "
             "'shadow'.",
         music="The pulse stops on the bell; a thin bright room tone.",
         captions="NOT ONE / DARK CORNER. (white, yellow on 'corner'); BRO. / WHERE'S MY SHADOW? (green)",
         onscreen="The clock flips to '6:03 PM' on the bell.",
         emphasis=["corner"]),
    dict(part="THE PLANT", dur=6.04, voice="BRODY", laugh=True, speakers=["BRODY", "NARRATOR", "BRODY", "BRODY"],
         sources={"BRODY": "cross-legged on the folding table (S10's hand, S11 frame left; his one placement, pan -0.2)"},
         narration="Your nuggets were delivered. Last night, to our front door. Forty more. To here.",
         lead=0.5, clips=[1.10, 1.40, 0.65, 0.49], gaps=[0.5, 0.5, 0.4], tail=0.5, hold=0.5, hold_in="lead",
         hold_min=0.5, whisper=False,
         first="S10", cuts=[("Last", "S11", "cut on 'Last' to S11: the folding-table two-shot")],
         marks=[(0.0, "the clock spins '6:03 PM' to '6:19 PM' in the lead; both screens light up"),
                ("Forty", "Brody thumbs the screen hard twice"), ("here", "Brody points straight down at the table")],
         light=None,
         emotion="Brody, cross-legged on the folding table, holds his phone up to his face, delighted; on 'Forty more.' "
                 "he thumbs the screen hard twice; on 'To here.' he points straight down at the table. Milo, in a "
                 "plastic chair, just looks at him",
         action=f"S10 (close on the wall outlet on the back wall at the folding table's end, at table height, never "
                f"under the table: the two phones plugged in, screens dark): in the 0.5 s lead the clock spins '6:03 PM' "
                f"to '6:19 PM' and both screens light up and buzz, battery icons filling. Brody's hand takes his phone; "
                f"the notification builds word by word over its screen in sync with his voice (A8: it is his caption): "
                f"'Your nuggets were delivered.', stamped '{DELIVERY_STAMP}' (plain, no app name or logo). Cut on 'Last' "
                f"to S11 (two-shot at the folding table from the front, the lit open drums behind them): Milo's look; "
                f"Brody's two hard taps, then the point.",
         location="The laundromat (6:03 to 6:19 PM)",
         camera="S10; cut on 'Last' to S11",
         shots=["S10", "S11"],
         sfx="A clock-spin whirr in the lead, stopping dead; two phone buzzes; a soft notification 'ding' after "
             "'delivered'; two thumb taps; a tiny 'order placed' chime just after 'here'. No punch-in (the last laugh).",
         music="The thin bright room tone.",
         captions="Brody's first line: the notification text is its caption (green outline); LAST NIGHT, / TO OUR / "
                  "FRONT DOOR. (white, red on 'front door'); FORTY MORE. / TO HERE. (green)",
         onscreen=f"The clock spins '6:03 PM' to '6:19 PM' in the lead. The notification 'Your nuggets were "
                  f"delivered.', stamped '{DELIVERY_STAMP}' (question 15, open), drawn in step 5.",
         emphasis=["front door"]),
    dict(part="TURN", dur=4.51, voice="NARRATOR",
         narration="Across the street, our window goes dark. It's free.",
         lead=0.3, clips=[2.09, 0.72], gaps=[1.0], tail=0.4, hold=0.0, whisper=False,
         first="S12", cuts=[], marks=[("dark", "the window's glow goes out: one change, no flicker (not a camera cut)")],
         light=None,
         emotion="Milo at the laundromat's front window, one palm flat on the glass, very still (only his shoulder and "
                 "hand in frame)",
         action="S12 (through the laundromat's front window): across the black street, the apartment building's dark "
                "front, and one window glowing faintly yellow: theirs, the propped flashlight. On 'dark' the glow goes "
                "out: one change, no flicker. The 1.0 s pause between the sentences is the black window. 'It's free.' "
                "over the dark building.",
         location="The laundromat's front window, looking across the street (6:21 PM)",
         camera="S12: through the front window, locked off",
         shots=["S12"],
         sfx="Only the panels' hum and the dryer behind him; no sound at all from across the street.",
         music="The bright room tone drops out on 'dark'; a very low pulse starts under 'It's free.'",
         captions="ACROSS THE STREET, / OUR WINDOW / GOES DARK. (red on 'dark'); IT'S FREE. (red)",
         onscreen="The clock flips '6:19 PM' to '6:21 PM' at the beat's start.",
         emphasis=["dark", "free"]),
    dict(part="THE WAIT", dur=4.19, voice="NARRATOR",
         narration="Nothing comes. In here, there is no dark.",
         lead=1.0, clips=[0.85, 1.44], tail=0.5, hold=1.0, hold_in="lead", hold_min=1.0, whisper=False,
         first="S13", cuts=[], marks=[], light=None,
         emotion="Milo, in the middle of the floor, turns slowly on the spot, watching the door and the black street. "
                 "Brody, at the table, thumbs his phone, oblivious",
         action="S13 (high wide from a top corner: the white floor, the twelve lit open drums, the folding table, Milo "
                "in the middle, Brody at the table, the glass door and the black street at frame top). The 1.0 s lead "
                "is the wait: nothing happens anywhere. A slow push-in.",
         location="The laundromat",
         camera="S13: high wide, a slow push-in",
         shots=["S13"],
         sfx="The panels' hum, the dryer's tumble, one slow sneaker squeak; nothing from outside.",
         music="The low pulse.",
         captions="NOTHING COMES. (white); IN HERE, / THERE IS / NO DARK. (yellow on 'no dark')",
         onscreen="(none)",
         emphasis=["no dark"]),
    dict(part="THE WAY", dur=4.48, voice="NARRATOR",
         narration="Not even a shadow. If it's ever in here, it never moves again.",
         lead=0.3, clips=[1.03, 2.15], gaps=[0.5], tail=0.5, hold=0.0, whisper=False,
         first="S09", cuts=[("If", "S14", "cut on 'If' to S14: Milo close, looking up")], marks=[], light=None,
         emotion="Milo looks down at his own feet, then slowly lifts his chin to the ceiling and holds very still",
         action="S09: Milo's sneakers on the white floor, no shadow under them. Cut on 'If' to S14 (Milo close, low "
                "angle, looking up at the glowing ceiling panels, lit flat from everywhere; a slow push-in).",
         location="The laundromat",
         camera="S09; cut on 'If' to S14",
         shots=["S09", "S14"],
         sfx="The hum.",
         music="The low pulse, with one rising note under 'again' (the idea).",
         captions="NOT EVEN / A SHADOW. (white); IF IT'S EVER / IN HERE, / IT NEVER / MOVES AGAIN. (yellow on 'never "
                  "moves again')",
         onscreen="(none)",
         emphasis=["never moves again"]),
    dict(part="THE TRAP", dur=6.03, voice="NARRATOR",
         narration="The plan: one second of dark, Brody as bait. It gets close. The lights come back.",
         lead=0.3, clips=[2.50, 0.92, 1.11], gaps=[0.4, 0.4], tail=0.4, hold=0.0, whisper=False,
         first="S11", cuts=[("It", "S14", "cut on 'It' to S14: Milo's eyes on the panels")],
         marks=[("Brody", "Milo's head turns slowly to Brody")], light=None,
         emotion="Milo's head turns slowly to Brody on 'Brody'; Brody doesn't look up. Then Milo's eyes go back to the "
                 "ceiling, panel to panel, as if counting them",
         action="S11: the folding-table two-shot; Milo's slow head turn; Brody happily thumbing his phone. On the back "
                "wall behind them, beside the outlet, a small plain gray box (the laundromat's breaker), never pointed "
                "at. Cut on 'It' to S14: Milo close, eyes on the panels. Nothing in the room changes: it's a plan, in "
                "his head.",
         location="The laundromat",
         camera="S11; cut on 'It' to S14",
         shots=["S11", "S14"],
         sfx="The hum.",
         music="The pulse; the rising note resolves on 'back'.",
         captions="THE PLAN: / ONE SECOND OF DARK, / BRODY AS BAIT. (red on 'bait'); IT GETS CLOSE. (red on "
                  "'close'); THE LIGHTS / COME BACK. (yellow on 'back')",
         onscreen="(none)",
         emphasis=["bait", "close", "back"]),
    dict(part="THE VOICE", dur=5.14, voice="GUEST-DRIVER", speakers=["GUEST-DRIVER", "GUEST-DRIVER", "BRODY"],
         sources={"GUEST-DRIVER": "from the dark beyond the laundromat's glass door (S08)",
                  "BRODY": "springing up from the folding table (S11; his one placement, pan -0.2)"},
         narration="SnackSprint. Forty nuggets for Brody. That's my nuggets!",
         lead=0.5, clips=[1.05, 1.66, 0.83], gaps=[0.4, 0.5], tail=0.2, hold=0.5, hold_in="lead", hold_min=0.5,
         whisper=False,
         first="S08", cuts=[("That's", "S11", "cut on 'That's' to S11: Brody springs up")],
         marks=[(0.0, "the clock flips to '6:22 PM'"
                 + ("; the dryer stops dead (sound only)" if DRYER_STOPS else "; the dryer keeps tumbling (question 14)"))],
         light=None,
         emotion="Brody jolts upright, both arms up in triumph, and is off the table before the line ends. Milo's head "
                 "snaps toward the door",
         action=("In the 0.5 s lead the running dryer's tumble stops dead (sound only, never pointed at). " if DRYER_STOPS
                 else "The 0.5 s lead is a still beat on the empty sidewalk; the dryer keeps tumbling under the voice "
                      "(sound only, question 14). ")
                + "S08: through the glass door, the lit strip of sidewalk and, past its edge, the black street. Nobody "
                "is there. From the dark beyond the glass, the voice. Cut on 'That's' to S11: Brody springs up from the "
                "folding table, arms up, and his phone drops onto the table, still plugged in (no light goes out of the "
                "door with him: phone light would hold it); Milo's head turns to the door.",
         location="The laundromat's glass door; the folding table (6:22 PM)",
         camera="S08; cut on 'That's' to S11",
         shots=["S08", "S11"],
         sfx=("The dryer stops dead (bible 10.8: its presence kills appliance hum); the panels' hum stays. "
              if DRYER_STOPS else "The dryer keeps tumbling under the voice; the panels' hum stays. ")
             + "The voice comes through the glass door with the light wall muffle, panned to the door. Brody's chair "
             "scrapes. Nothing played for a laugh.",
         music=("The pulse cuts with the dryer; nothing under the voice." if DRYER_STOPS
                else "The pulse cuts at the beat's start; nothing under the voice."),
         captions="GUEST-DRIVER: SNACKSPRINT. / FORTY NUGGETS / FOR BRODY. (purple #B58CFF italic, 2-frame jitter); "
                  "THAT'S MY NUGGETS! (green)",
         onscreen="The clock flips to '6:22 PM' at the beat's start. The copy's captions are purple from its first "
                  "word (bible section 4).",
         emphasis=["Brody"]),
    dict(part="THE TELL", dur=5.18, voice="NARRATOR",
         narration="It heard last night's driver. Real drivers walk in.",
         lead=0.3, clips=[1.50, 1.38], tail=1.6, hold=1.6, hold_in="tail", hold_min=1.4, whisper=False,
         first="S08", cuts=[], marks=[(0.0, "the rule 6 strip slides in as Brody hits the push bar"),
                                      ("walk", "Milo's arm and sleeve shoot into frame for the door, one second late")],
         light=None,
         emotion="Brody hits the push bar with both hands and is out, walking the lit sidewalk toward the dark, waving "
                 "at it, his back to us. On 'walk', Milo's arm and sleeve shoot into frame from the left for the door, "
                 "one second too late",
         action="S08: the door bangs open (bell) and Brody is out on the lit strip of sidewalk, walking toward its edge "
                "and the black street. The rule 6 strip slides in at the beat's start, as Brody hits the push bar, and "
                "stays to the black; a red marker circle draws round the '6' over 0.4 s from the strip's arrival. On "
                "'walk', Milo's arm and sleeve shoot in for the door as it swings shut. In the tail (0.6 s) Brody's "
                "front foot crosses the light's edge into the black, and on that frame: hard cut to black. 1.0 s of "
                "black. The take is never shown.",
         location="The laundromat's glass door and the sidewalk",
         camera="S08, then black",
         shots=["S08"],
         sfx="The push bar's clack and the bell; Brody's slides slapping the sidewalk. On the black every sound is cut "
             "dead, even the panels' hum: 1.0 s of total silence.",
         music="None.",
         captions="Below the strip: IT HEARD / LAST NIGHT'S DRIVER. (red on 'driver'); REAL DRIVERS / WALK IN. (red on "
                  "'walk in'); no captions in the black",
         onscreen="'6. NO DELIVERIES AFTER MIDNIGHT. IT LEARNS THE DRIVER'S VOICE.' (the rule 6 strip, from the beat's "
                  "start to the cut to black), a red circle round the '6'.",
         emphasis=["driver", "walk in"]),
    dict(part="CLIFFHANGER: GONE", dur=4.02, voice="NARRATOR", peak_at=0.0,
         narration="One step past the light. Brody is gone.",
         lead=0.8, clips=[1.34, 0.98], gaps=[0.5], tail=0.4, hold=0.8, hold_in="lead", hold_min=0.6, whisper=False,
         first="S15", cuts=[], marks=[(0.0, "the scare peak; the clock flips to '6:23 PM'"),
                                      ("gone", "the tally ticks 'RULES BROKEN: 3' to '4' in red: no stamp, no sound")],
         light=None,
         emotion="Nobody is in frame",
         action="Frame 1, the scare peak: S15, low on the sidewalk outside the laundromat, looking along the light's "
                "edge: the white light pooled on the concrete from the glass door at frame left (the door still "
                "swinging, slowing), and beyond it the black street. Exactly on the line where the light ends, one "
                "green slide sandal on its side, half in the light. Nothing in the dark. A 0.8 s hold before the line.",
         location="The sidewalk outside the laundromat (6:23 PM)",
         camera="S15: low on the sidewalk along the light's edge",
         shots=["S15"],
         sfx="Frame 1: the scare peak, a hard hit with sub-bass, the loudest sound in the episode. Then the door's slow "
             "creak as it settles shut, and silence under the lines.",
         music="None.",
         captions="ONE STEP / PAST THE LIGHT. (red on 'light'); BRODY / IS GONE. (red on 'gone')",
         onscreen="The clock flips to '6:23 PM' on frame 1; the corner tally ticks 'RULES BROKEN: 3' to '4' in red on "
                  "'gone', with no stamp and no sound (question 7 as written).",
         emphasis=["light", "gone"]),
    dict(part="FREEZE + CTA", dur=4.70, voice="NARRATOR", freeze=True,
         narration="Hit one thousand likes for part five. Before it keeps Brody.",
         lead=0.6, clips=[2.01, 1.26], tail=0.43, hold=0.6, hold_in="lead", hold_min=0.5, whisper=False,
         first="S15", continues=True, cuts=[], marks=[(0.0, "the freeze, the red flash and the end card")], light=None,
         emotion="Frozen: the green slide on the edge of the light, the black street",
         action="Freeze on S15's last frame with a red flash. A red marker circle round the green slide; the end card "
                "pops on the freeze and stays to the end.",
         location="The sidewalk (6:23 PM)",
         camera="S15, frozen (the freeze frame)",
         shots=["S15"],
         sfx="A 0.5 s freeze stinger (a dry hit, short tail, under the peak), then the CTA over silence. On the loop, "
             "'Brody.' hands over to frame 1's bulb buzz and 'Brody is turning around.'",
         music="Stinger only.",
         captions="HIT 1K LIKES / FOR PART 5. / BEFORE IT / KEEPS BRODY. (red on 'Brody')",
         onscreen="End card '1K LIKES = PART 5' pops on the freeze and stays to the end. A red marker circle round the "
                  "green slide. Clock '6:23 PM'. The tally, the top label and the spoken captions go off on the freeze "
                  "(C5), leaving only the CTA captions under the card.",
         emphasis=["Brody"]),
]

# B16's black: Brody's front foot crosses the light's edge 0.6 s after 'in' (the tail's first part), then 1.0 s of
# total silence and black to B17's scare peak. The cut is placed from the beat's measured length, so it stays exactly
# B16_BLACK seconds before the beat ends whatever step 2 measures.
B16_BLACK = 1.0
for _b in BEATS:
    if _b["part"] == "THE TELL":
        _b["cuts"] = [(round(_b["dur"] - B16_BLACK, 2), "BLACK", "Brody's front foot crosses the light's edge: hard "
                                                                 "cut to black (1.0 s of total silence)")]
del _b

# The outline's target beat lengths (OUTLINE.md sections 5-6, from a scratch render of each sentence; B08 and B14 moved
# by question 13's two rewordings as step 2 measured them, -0.27 s and +0.34 s): the reference for the step 2 "moved
# more than 0.3 s" report. Not used to place anything (rounded to 0.01 s each: they add up to 80.73 s; the outline's
# runtime is 80.72 s).
OUTLINE_TARGETS = {"B01": 1.73, "B02": 2.83, "B03": 4.90, "B04": 2.58, "B05": 4.41, "B06": 5.15, "B07": 4.73,
                   "B08": 5.63, "B09": 4.46, "B10": 6.05, "B11": 4.52, "B12": 4.19, "B13": 4.48, "B14": 6.02,
                   "B15": 5.14, "B16": 5.19, "B17": 4.02, "B18": 4.70}
# The outline's target starts (OUTLINE.md section 5's Start-End column; the outline added unrounded lengths, so these
# can differ from a running sum of OUTLINE_TARGETS by 0.01 s). Runtime 80.72 s.
OUTLINE_STARTS = {"B01": 0.00, "B02": 1.73, "B03": 4.56, "B04": 9.45, "B05": 12.03, "B06": 16.44, "B07": 21.60,
                  "B08": 26.33, "B09": 31.96, "B10": 36.42, "B11": 42.47, "B12": 46.98, "B13": 51.17, "B14": 55.66,
                  "B15": 61.68, "B16": 66.82, "B17": 72.00, "B18": 76.03}
# Where the last of it leaves the screen in the outline's targets (B08's cut on 'One'; 0:30.67 before question 13's B08
# rewording took 0.27 s out of the sentence before it).
MONSTER_OFF_OUTLINE = 30.40
# The outline's silences per beat (lead, gaps, tail), so step 2 can say which silence moved and by how much; and its
# scripted holds (section 6's "Holds in it": any lead part over 0.3 s, any tail part over 0.5 s, the black).
OUTLINE_LAYOUT = {
    "B01": (0.10, [], 0.30), "B02": (0.30, [], 0.50), "B03": (0.30, [0.70], 0.50), "B04": (0.50, [0.40], 0.50),
    "B05": (0.30, [0.40, 0.50], 0.40), "B06": (0.30, [0.30, 0.40], 0.50), "B07": (0.30, [0.50], 0.50),
    "B08": (0.30, [0.50, 0.40], 0.60), "B09": (0.60, [0.50, 0.40], 0.50), "B10": (0.50, [0.50, 0.50, 0.40], 0.50),
    "B11": (0.30, [1.00], 0.40), "B12": (1.00, [0.40], 0.40), "B13": (0.30, [0.50], 0.50),
    "B14": (0.30, [0.40, 0.40], 0.40), "B15": (0.50, [0.40, 0.50], 0.30), "B16": (0.30, [0.40], 1.60),
    "B17": (0.80, [0.50], 0.40), "B18": (0.60, [0.40], 0.50),
}
OUTLINE_HOLDS = {"B04": 0.5, "B08": 0.6, "B09": 0.6, "B10": 0.5, "B12": 1.0, "B15": 0.5, "B16": 1.6, "B17": 0.8,
                 "B18": 0.6}
HOLD_MOVE_MAX = 0.2   # a scripted hold may move by at most this much
SILENCE_MIN = 1.0     # B12's wait before "Nothing comes." and B16's black after Brody's last step never under 1.0 s
# Why a beat moved more than 0.3 s against the outline (filled in after step 2 measures; build.py adds the numbers).
MOVE_REASONS = {}
# Step 5: why a silence moved from the outline's. Only tails moved (no lead, gap or scripted hold, no speed, no word):
# each brings its beat back to the outline's length after its measured clips came out longer or shorter than the
# outline's scratch render, so the runtime stays at the outline's (80.65 s, 80.72 s with question 13's rewordings) and
# no beat after it moves.
SILENCE_REASONS = {
    "B02": "its clip is 0.02 s longer (the 'his' TTS fix)",
    "B05": "its clips are 0.05 s longer (Brody's 'Then' TTS fix)",
    "B09": "its clips are 0.10 s longer (Brody's 'Where's' TTS fix)",
    "B12": "its clips are 0.10 s shorter ('In here, there is no dark.' measured 1.44 s, the outline's scratch 1.54 s)",
    "B15": "its clips are 0.10 s longer (the copy's 'SnackSprint' TTS fix); the lead is the scripted 0.5 s hold, at "
           "its minimum, so the tail gives it back (Brody's line still ends 0.5 s before the narrator's next word)",
    "B18": "its clips are 0.07 s longer (the CTA's 'likes' and 'Brody' TTS fixes); the freeze stays the outline's "
           "4.70 s",
}

# The approved lines, exactly (OUTLINE.md section 4 and narration.txt as approved on 2026-12-06, with question 13's two
# rewordings as decided): every sentence with its speaker. build.py checks the beats against this, and narration.txt
# against APPROVED_NARRATION.
APPROVED_LINES = {
    "B01": [("NARRATOR", "Brody is turning around.")],
    "B02": [("NARRATOR", "If his shadow hits its hand, it moves.")],
    "B03": [("NARRATOR", "So I lift the light over my head."), ("NARRATOR", "His shadow drops below its hand.")],
    "B04": [("BRODY", "Bro."), ("BRODY", "That's my room.")],
    "B05": [("NARRATOR", "Remote batteries."), ("NARRATOR", "Twenty minutes, maybe."), ("BRODY", "Then we leave.")],
    "B06": [("NARRATOR", "In the dark, it comes for him."), ("NARRATOR", "Anywhere."),
            ("NARRATOR", "So we go where it's never dark.")],
    "B07": [("NARRATOR", "The laundromat across the street never goes dark."), ("BRODY", "I'll bring my laundry.")],
    "B08": [("NARRATOR", "Light holds it, even when we're gone."), ("NARRATOR", "Twenty minutes of light."),
            ("NARRATOR", "One minute away.")],
    "B09": [("NARRATOR", "Not one dark corner."), ("BRODY", "Bro."), ("BRODY", "Where's my shadow?")],
    "B10": [("BRODY", "Your nuggets were delivered."), ("NARRATOR", "Last night, to our front door."),
            ("BRODY", "Forty more."), ("BRODY", "To here.")],
    "B11": [("NARRATOR", "Across the street, our window goes dark."), ("NARRATOR", "It's free.")],
    "B12": [("NARRATOR", "Nothing comes."), ("NARRATOR", "In here, there is no dark.")],
    "B13": [("NARRATOR", "Not even a shadow."), ("NARRATOR", "If it's ever in here, it never moves again.")],
    "B14": [("NARRATOR", "The plan: one second of dark, Brody as bait."), ("NARRATOR", "It gets close."),
            ("NARRATOR", "The lights come back.")],
    "B15": [("GUEST-DRIVER", "SnackSprint."), ("GUEST-DRIVER", "Forty nuggets for Brody."),
            ("BRODY", "That's my nuggets!")],
    "B16": [("NARRATOR", "It heard last night's driver."), ("NARRATOR", "Real drivers walk in.")],
    "B17": [("NARRATOR", "One step past the light."), ("NARRATOR", "Brody is gone.")],
    "B18": [("NARRATOR", "Hit one thousand likes for part five."), ("NARRATOR", "Before it keeps Brody.")],
}
APPROVED_NARRATION = "\n".join(" ".join(s for _, s in v) for v in APPROVED_LINES.values()) + "\n"
for _q in Q13_REWORDED:  # each decided rewording replaces exactly one as-written sentence (that one kept aside)
    assert APPROVED_LINES[_q["beat"]][_q["sentence"] - 1] == (_q["speaker"], _q["line"]), _q
    assert all(_q["as_written"] != t_ for v_ in APPROVED_LINES.values() for _, t_ in v_), _q
del _q

# ---------------------------------------------------------------- MONSTER SHOTS
# Every shot where any part of it is visible: (beat, setup, framing, light, what's visible, moves). light is 'beam'
# (the warm old flashlight in Milo's hands) or 'propped beam' (the same flashlight standing on top of the TV, nobody
# holding it). moves is always None: it is frozen in every shot of Part 4 (never seen moving in light), and nothing of
# it is on screen after B08's cut on 'One' (the outline's 0:30.40).
MONSTER_SHOTS = [
    ("B01", "S01", "Wide, front-on: Brody in the beam, it in his doorway behind him", "beam",
     "The whole figure, fingers an inch from Brody's head (Part 3's freeze pose, unchanged)", None),
    ("B02", "S02", "Close on its fingers and the edge of Brody's shadow", "beam",
     "Three long fingers, the blazer cuff; Brody's shadow never reaches them", None),
    ("B03", "S02", "As B02, from the cut on 'His': the shadow slides down below its fingers", "beam",
     "Three long fingers, the blazer cuff; the beam rising but always on its fingers", None),
    ("B04", "S04", "Side-on, Brody under its hand", "beam",
     "Torso, arm, head with the brass peephole; Brody under its hand with a clear gap", None),
    ("B05", "S05", "Wide, it small at frame right (from the cut on 'Then')", "beam", "The whole figure, small", None),
    ("B06", "S01", "Brody's doorway, front-on, it alone (to the cut on 'So')", "beam",
     "The whole figure, reaching into the empty air where Brody stood", None),
    ("B08", "S05", "Wide, it small at frame right (to the cut on 'One')", "propped beam",
     "The whole figure, small, in the beam from the flashlight on the TV", None),
]
MONSTER_LAST_SHOT = ("B08", "One")  # the cut that takes the last of it off screen (the outline's 0:30.40)
MONSTER_NOTES = [
    "It is frozen in every shot it is in (bible rule 6: light holds it; 'What we're allowed to show', Eps 4-8: the whole "
    "figure only when it's frozen in light). It is never seen moving in Part 4, and it never lunges, runs or chases.",
    "It never touches anyone: every near-miss keeps a visible gap of at least 20 px at phone size (Part 3's "
    "silhouette-gap probe). S01 and S04 get the 3D contact probe and the 20 px gap check before they are rendered. "
    "Frame 1 copies Part 3's final freeze, so it inherits Part 3's STEP6 item 1 fix (Brody's right arm tucked against "
    "his chest, 0.326 units clear of its blazer in 3D) and its one on-screen depth overlap (his tucked arm in front of "
    "the lower edge of its blazer, up to 42 px, Part 3 STEP6 item 2), which the 20 px near-miss rule does not cover.",
    "Its feet stay on Brody's threshold in every doorway shot (S01, S04, S05), and each gets the threshold check.",
    "Every lit shot of the whole figure imports Part 3's freeze pose from tools/storyboard/lib/ep03-guest-pose.js "
    "unchanged (that file is never edited).",
    "In every lit shot the light visibly falls on it, not only on Brody: whatever holds it has to be on it. The propped "
    "beam (S05 in B08) covers it from head to feet with nothing between them (a shadow is dark): checked in the "
    "storyboard, as Part 3's beam was.",
    "After B08's cut on 'One' (the outline's 0:30.40) nothing of it is on screen: it is free from 6:21 PM, in the dark, "
    "unseen, and the take one step past the light is in the black and never shown (rule 7; A6: never a grab, cut to "
    "black or to the aftermath). The take is past a threshold, outdoors: the exception rule 4 already has for a face "
    "it keeps, in the dark, unseen.",
    "Not shown, ever: the grab, a mouth or teeth, a hand reaching out of the dark, any shape at the laundromat's glass, "
    "or it crossing the street. In B11 its release is shown only as their window going dark across the street.",
    "Its head is always the putty-gray toy cylinder with a small brass door peephole (dark glass, a small catchlight), "
    "never white, never a box with a lens. No mouth or teeth.",
]

# ---------------------------------------------------------------- PLANTS, PAYOFFS, COMMENT BAIT
PLANTS = [
    ("Part 3's freeze and stakes line", "Part 3 B18-B19 -> B01-B04",
     "\"Before Brody turns to his door.\" He does turn, and the raised light makes it safe."),
    ("A shadow is dark", "Part 3 B17 (\"Light holds it. Shadows don't.\") -> B02-B03 -> B09 -> B13",
     "The save is shadow physics, and the laundromat's missing shadows are why the trap works."),
    ("The TV-remote batteries", "Part 3 B15 -> B05 -> B08 -> B11",
     "\"Twenty minutes, maybe.\" The window across the street goes dark at 6:21."),
    ("\"Then I'll just leave.\"", "Part 3 B13 -> B05 -> B06",
     "Part 3 said leaving won't hide him. Part 4: leaving into the dark won't, but leaving for a place with no dark "
     "will."),
    ("\"It can find him anywhere.\"", "Part 3 B13 -> B06 (\"Anywhere.\") -> B12 (\"Nothing comes.\") -> B17",
     "Anywhere that's dark."),
    ("A light nobody holds still holds it", "Part 2 (the propped phone, dead at 5:58) -> B08",
     "Why it doesn't follow them across the street."),
    ("The TV", "B05 (in frame under the beam, never pointed at) -> B08", "Where the flashlight stands."),
    ("The dead building-corridor light", "Part 1 -> B08 (the boys back out into the black) -> Part 7",
     "Part 7 replaces the bulb, so Part 8's hallway is lit."),
    ("Brody's nuggets", "Part 1 (forty nuggets at 2:59) and Part 2 -> B10 -> B15 -> Part 6",
     f"The order did come, at {DELIVERY_STAMP}, after midnight, to their door (Brody asleep, Milo silent), and the driver "
     f"spoke there. Where are those nuggets? Never seen in Part 4 (S07 frames the boys from the knees up, so the doormat "
     f"is out of frame); the Part 6 outline says where they went (the forty cold nuggets Brody clutches there can be "
     f"these, which would make Part 1's \"It left with my nuggets.\" come true)."),
    ("\"Forty more. To here.\"", "B10 -> B15", "The last laugh is the lure (A7: the next scare uses exactly what the "
                                              "last joke was about)."),
    ("\"That's my nuggets!\"", "Part 1 B09 (his catchphrase) -> B15", "The catchphrase sends him out the door."),
    ("Rule 6 on the fridge", "Part 1 (the full rule list) -> B16", "The strip names what the viewer just heard."),
    ("The running dryer", "B09-B14 (a steady tumble, never pointed at) -> B15",
     "Bible 10.8: its presence kills appliance hum. The rewatch tell (it stops dead before the voice)." if DRYER_STOPS
     else "A steady tumble all the way through, under the voice too, never pointed at (question 14, decided: no stop, "
          "so nothing in the room tells Brody; the purple captions tell the viewer). Not a plant any more: the room "
          "tone of the one lit place."),
    ("Purple captions", "Bible section 4 (every copy) -> B15", "The viewer knows the voice is it before Brody does."),
    ("Every machine door open", "B09, B12 (never pointed at)", "A room full of doors, all open, all lit: comment bait."),
    ("The laundromat's breaker box", "B14 (on the back wall behind the two-shot, never pointed at) -> Parts 7-8",
     "Where the trap's one second of dark will come from."),
    ("One green slide", "Bible 10.5 (the mismatched slides) -> B17-B18", "All that's left of him, on the line where the "
                                                                        "light ends."),
    ("Tally", "B02 'RULES BROKEN: 3' -> B17 '4'", "Bible 10.3. The rule is 6: the 2:59 AM order from Part 1, delivered "
                                                 "after midnight, taught it the driver's voice."),
]
LAUGHS_NOTE = ("Four laughs, all before the dread (none after B10): B04 \"Bro. That's my room.\" (he turns round, sees a "
               "monster in his doorway, and is offended about his room), B07 \"I'll bring my laundry.\" (fleeing a "
               "monster with twenty minutes of light, Brody packs; a tiny 'boop'), B09 \"Bro. Where's my shadow?\" (the "
               "trivial wrong detail that is the clue to the whole episode; a small 'bloop'), B10 \"Forty more. To "
               "here.\" (his first move with a charged phone: reorder; the last laugh, with no punch-in, and the next "
               "scare uses it). From the turn (B11) to the end, nothing is played for a laugh.")
COMMENT_BAIT = [
    ("The dryer stopped right before the voice. Did you hear it?" if DRYER_STOPS
     else "The dryer kept tumbling the whole time. So was it ever close?"),
    "The captions went purple on \"SnackSprint.\" You knew before Brody did.",
    "A laundromat is a room full of doors. Can it use the machines?",
    "Is that gray box on the wall how they'll do it?",
    "Where are last night's nuggets?",
    "Whose fault is it? Milo got it one second late. Brody ordered at 2:59 in Part 1.",
    "Will the trap work, and who's the bait now?",
    "Quotable lines: \"Bro. That's my room.\" / \"I'll bring my laundry.\" / \"Bro. Where's my shadow?\" / \"Forty "
    "more. To here.\" / \"Real drivers walk in.\" / \"One step past the light.\"",
]

# ---------------------------------------------------------------- CONNECT THE DOTS
# The full cause -> effect chain (OUTLINE.md section 3). Every link names the beat(s) where it is said or shown;
# build.py checks that each beat named here exists.
LOGIC_NOTES = [
    "(B01, Part 3's freeze): 5:59 PM. It stands frozen in Brody's open doorway, held by Milo's flashlight beam, its "
    "fingers an inch from the back of Brody's head. Brody, asking \"What's behind me?\" at the end of Part 3, keeps "
    "turning.",
    "(B02): Light holds it, but a shadow is dark (bible rule 6, said in Part 3), and the edge of Brody's shadow is "
    "creeping toward its lit fingers as he turns. If his shadow hits its hand, it can move.",
    "(B03): So Milo lifts the flashlight over his head. A higher light throws a lower shadow: Brody's shadow slides down "
    "the door, below its hand, and the beam stays on its fingers.",
    "(B04): Brody finishes the turn safely and sees it in his doorway: \"Bro. That's my room.\" He ducks out from under "
    "its hand without touching it.",
    "(B05): The flashlight runs on the TV remote's batteries (Part 3), and it's already dimming: twenty minutes, maybe. "
    "Brody: \"Then we leave.\"",
    "(B06): Why that's right: it has Brody's face, so in the dark it comes for him anywhere (Part 3: \"It can find him "
    "anywhere.\"). Staying means the dark comes in twenty minutes. So they go where it's never dark.",
    "(B07): The laundromat across the street never goes dark: its white glow is in their window. Brody brings his "
    "laundry.",
    "(B08): Light holds it even with nobody holding the light (Part 2: the propped phone held it until it died). Milo "
    "stands the flashlight on top of the TV, aimed at its doorway, with nothing between them. That's twenty minutes of "
    "light, and the laundromat is one minute away. They back out the front door into the dark building corridor at "
    "6:02 PM. It stays frozen in the beam.",
    "(B09): 6:03 PM, the laundromat: flat white light from every side and from the ceiling, every machine door propped "
    "open with its drum lit. Not one dark corner. Brody waves his hand over the white floor: no shadow.",
    f"(B10): Their dead phones (brought in the laundry basket) charge at the wall outlet. Brody's wakes up with a "
    f"notification from Night 1, stamped {DELIVERY_STAMP}, which he reads out loud: \"Your nuggets were delivered.\" "
    f"Milo: last night, to their front door. The order Brody placed at 2:59 AM in Part 1 came after midnight, and the "
    f"driver spoke at their door (in Part 2's time-lapse Brody was asleep on the couch by then, and Milo, awake on the "
    f"hall floor, kept silent, so nobody answered). Brody orders forty more, to the laundromat.",
    "(B11): 6:21 PM. Across the street, their window goes dark: the batteries are done. No light is on it. It's free.",
    "(B12): They wait. Nothing comes. It can only come through the dark, and in here there is no dark.",
    "(B13): Not even a shadow (a shadow is dark, B02). So Milo sees the way to beat it: light holds it, and in here the "
    "light is on everything, always. If it's ever in here, it never moves again.",
    "(B14): The plan, to get it in: one second of dark, Brody as bait. It comes for Brody's face in the dark, and in one "
    "second it gets close, as Part 3's one second of dark at sunset got it one door closer to him, but not to him. The "
    "lights come back, and it's in here for good. (Part 4 says the plan; it doesn't try it.)",
    ("(B15): 6:22 PM. The one running dryer stops dead (its presence kills appliance hum, bible 10.8). From the black "
     "beyond the glass door, a voice: \"SnackSprint. Forty nuggets for Brody.\" Nobody is on the lit sidewalk. Brody "
     "hears his order: \"That's my nuggets!\"" if DRYER_STOPS else
     "(B15): 6:22 PM. From the black beyond the glass door, a voice: \"SnackSprint. Forty nuggets for Brody.\" Nobody "
     "is on the lit sidewalk. Brody hears his order: \"That's my nuggets!\""),
    "(B16): Brody is out the door. The rule 6 strip: no deliveries after midnight; it learns the driver's voice. It kept "
    "the voice it heard at their front door last night (rule 2) and says the driver's own words. Milo gets it a second "
    "too late (A5): real drivers walk in. This one stays out in the dark, because it can't come into the light.",
    "(B17): Brody walks the lit strip of sidewalk to its edge and takes one step past the light. In the dark, the take "
    "that Part 3's sunrise interrupted goes on (bible rule 7: a take light interrupts goes on the moment the light "
    "leaves). Black, silence. The grab is never shown.",
    "(B17-B18): One green slide on the edge of the light is all that's left (bible 10.5). Brody is gone. Freeze at "
    "6:23 PM.",
]
CHAIN_SHORT = (
    "Brody is turning -> his shadow will hit its lit hand, and a shadow is dark -> Milo lifts the light, so the shadow "
    "drops below the hand -> Brody turns safely -> the remote batteries have twenty minutes -> in the dark it comes for "
    "Brody anywhere -> so go where it's never dark: the laundromat across the street -> light holds it with nobody "
    "holding the light, so the propped flashlight covers their one-minute escape -> at the laundromat there's no dark "
    "and no shadow -> the phones charge: last night's after-midnight delivery came to their front door; Brody orders "
    "forty more, to here -> 6:21: the flashlight dies, and it's free -> nothing comes, because there's no dark in here "
    "-> so if it's ever in here, it never moves again -> the plan: one second of dark, Brody as bait, the lights come "
    "back -> it can't come in, so it calls from the dark in the voice it learned from last night's driver -> Brody "
    "thinks it's his order -> real drivers walk in -> Brody takes one step past the light -> in the dark, the take "
    "Part 3's sunrise interrupted goes on -> gone"
)

# The questions a first-time viewer is likely to ask, and where the episode answers them (OUTLINE.md section 10).
VIEWER_QUESTIONS = [
    ("Who's turning, and why is that bad?", "B01-B02: Brody; if his shadow hits its hand, it moves."),
    ("Why would a shadow matter?", "B02, and Part 3: light holds it; a shadow is dark."),
    ("How does lifting the light help?", "B03: \"His shadow drops below its hand.\" A higher light throws a lower "
                                         "shadow, shown in S02."),
    ("Why doesn't it grab Brody when he turns to face it?", "It's lit (B03-B04): it can't move."),
    ("Why not just stay put?", "B05: the flashlight runs on remote batteries, twenty minutes, maybe; B06: in the dark, "
                               "it comes for him."),
    ("Last time, leaving wouldn't help. Why leave now?", "B06: in the dark it comes for him anywhere, so they don't go "
                                                         "into the dark: they go where it's never dark."),
    ("Why a laundromat?", "B07: it never goes dark (and it's across the street, B08: one minute away)."),
    ("Why doesn't it follow them out?", "B08: \"Light holds it, even when we're gone.\" The flashlight stays on it "
                                        "for twenty minutes."),
    ("Isn't the dark street dangerous?", "B08: it's held by the propped light the whole crossing (\"One minute "
                                         "away.\")."),
    ("Where are the shadows?", "B09 (\"Where's my shadow?\") and B13: light from everywhere. Shown in S09."),
    ("Where did the phones come from, and why charge them there?",
     "They were dead on the coffee table since Part 3, and the apartment has no power; Brody packs them in B08 (heard), "
     "and they charge at the outlet in B10 (shown)."),
    ("When were the nuggets delivered?", f"B10: last night (stamped {DELIVERY_STAMP}), to their front door."),
    ("What happens when the flashlight dies?", "B11: \"Our window goes dark. It's free.\""),
    ("Why doesn't it come in?", "B12: \"In here, there is no dark.\" It can only come through the dark (B06)."),
    ("So how do you beat it?", "B13-B14: get it in here; it never moves again. One second of dark, Brody as bait, the "
                               "lights come back."),
    ("Whose voice is that?", "B15: the purple captions say it's a copy; B16: \"It heard last night's driver.\" The rule "
                             "6 strip says how."),
    ("How does it know Brody ordered nuggets?", "It doesn't need to: it says what last night's driver said at their "
                                                "door, \"Forty nuggets for Brody.\" (Brody always orders forty.)"),
    ("How does Milo know it's not the real driver?", "B16: \"Real drivers walk in.\" This one stays in the dark."),
    ("Why does one step take Brody?", "B06 (\"In the dark, it comes for him.\") and B17 (\"One step past the "
                                      "light.\"); bible rule 7: Part 3's interrupted take goes on the moment the light "
                                      "leaves him."),
    ("Where's Brody?", "B17: gone, taken in the dark. The grab is never shown."),
    ("What's the slide?", "His (bible 10.5: one blue, one green). All that's left of him."),
    ("Why is there still no power at home?", "Not answered (bible: never explained on screen; question 8 as written)."),
    ("Where is everyone at the laundromat?", "Not answered: it's empty (comment bait)."),
    ("Why not spring the trap right now, or in daylight?",
     "Not answered in Part 4 (question 12 as written): Brody is taken before Milo can try it."),
    ("Doesn't Brody's phone light hold it when he walks out?", "He drops his phone on the table when he springs up "
                                                               "(B15) and goes out empty-handed."),
    ("Why doesn't Milo shout, or shine his charged phone into the dark?",
     "He works it out one second too late (bible section 4): his arm only reaches the door on 'walk', and 0.6 s later "
     "Brody's foot is past the edge (B16). Question 16 as written: Milo stays silent."),
    *([("If it can stop the dryer from out there, why can't it put the lights out?", "Not answered in Part 4.")]
      if DRYER_STOPS else []),  # question 14 decided: the dryer never stops, so the question never arises
    ("Last night's driver spoke at the door during Part 2. Why didn't Brody answer, and where's the bag?",
     f"Not said in Part 4. At {DELIVERY_STAMP} Brody was asleep on the couch (Part 2's time-lapse) and Milo kept silent; "
     f"the bag is never seen (S07 frames the boys from the knees up, so the doormat is out of frame), and the Part 6 "
     f"outline says where those nuggets went (question 15)."),
    ("Will Milo get him back?", "The CTA: \"Before it keeps Brody.\""),
]

# Checked against the bible (OUTLINE.md section 11).
CANON_CHECKS = [
    "Rule 1 (3:00 AM, knocks in threes): untouched. No knock in Part 4 (6 PM). It leaves the home in Part 4, so Part 5 "
    "opens on the 3:00 AM knock.",
    f"Rule 2 (keeps voices heard near a door): the driver spoke at their front door at {DELIVERY_STAMP} on Night 1 (set "
    f"up in B10: the notification and \"Last night, to our front door.\"), and the copy is paid off on screen in the "
    f"same episode (B16: \"It heard last night's driver.\"). It plays back the driver's own words. Copy treatment: "
    f"the driver's exact chain, the light wall muffle through the glass door, purple jitter captions.",
    "Rule 3 (invited): the home since Ep 1. Rule 5's reach lets it come to a face it keeps in the dark anywhere, so the "
    "laundromat keeps it out by having no dark, not by not inviting it.",
    "Rule 4 (any door; changes doors only in the dark; never past the threshold except, in the dark, unseen, to a face "
    "it keeps): it stays on Brody's threshold while lit, and leaves it only after 6:21 PM in the dark, unseen. The "
    "take outdoors is the existing exception.",
    "Rule 5 (it keeps a face; in the dark it can come to you anywhere): used as written: \"In the dark, it comes for "
    "him. Anywhere.\" The limit 'only through the dark' is said on screen (B12).",
    "Rule 6 (moves only in the dark; light holds it; a shadow is dark; never hunts): frozen in every lit shot; the save "
    "follows the shadow clause; the propped flashlight holds it with nobody there (as the propped phone did in Ep 2). "
    "It never lunges, runs or chases: it waits in the dark and asks, in a borrowed voice. The only fast moves are "
    "Brody's exit and Milo's lunge.",
    "Rule 7 (an interrupted take goes on the moment the light leaves): Brody's take from Part 3 goes on the moment he "
    "is out of the light, one step past it. Nobody says a count in Part 4.",
    "Rule 8 (can't laugh): not used.",
    "What we're allowed to show (Eps 4-8): the whole figure only frozen in light, a few shots (S01, S02, S04, S05, all "
    "before B08's cut on 'One'). In the dark: nothing. Never: a mouth or teeth, gore, it touching anyone, it moving "
    "while lit, it lunging, running or chasing. None appear.",
    "The fridge rules: rule 6's exact overlay text in B16. Rule 5 moves to Part 5 (question 3 as written).",
    "The setting: the apartment as Part 3 left it at 5:59 PM (the window with no blind, Brody's door open with its high "
    "peephole, the TV beside the hall mouth, the dead phones on the coffee table). The building corridor's light died "
    "in Part 1. New: the laundromat (one new set) and the street backdrops. The apartment's power stays out, "
    "unexplained: no breaker, no lamps (question 8 as written).",
    "Running gags: 10.2 \"That's my nuggets!\" and always forty (B10, B15); 10.3 the tally (3 -> 4, silent); 10.5 one "
    "green slide is all that's left of him; 10.8 the hum cut ("
    + ("the dryer, sound only" if DRYER_STOPS else "not used in Part 4: the dryer keeps tumbling, question 14")
    + "). 10.1 'count the knocks' rests for one episode (no knock).",
    "Do not copy: Lights Out (one single cut to black, no flicker; it is never seen in the dark); FNAF (the battery "
    "deadline is only said, no power meter, cameras or office); A Quiet Place (nobody hides from sound); DOORS (no "
    "guiding light, no numbered rooms, no hiding spot; the open machine doors are never hidden in). Checked anyway: "
    "Vanishing on 7th Street (one figure with written rules, not shadow people; one slide sandal, not piles of "
    "clothes), Darkness Falls (light holds ours, never burns it), Alan Wake (no burning enemies with a flashlight), "
    "Weeping Angels / SCP-173 (held by light, not by eyes). No brand, logo or platform name; 'SnackSprint' is the "
    "bible's made-up app (search the name before posting).",
]

# ---------------------------------------------------------------- DEPARTURES (OUTLINE.md section 12; approved with
# the story as written)
DEVIATIONS = [
    "A2, the beat map: the turn comes at about 53% (A2: 62-72%) and the last laugh ends at about 52% (A2/A7: about "
    "69-72%), because the journey and the figuring-out come first and the brief puts no comedy after the dread starts. "
    "The reveal word ends at about 87%, the peak lands at about 89% and the freeze at about 94% (A2: about 83%, 85% "
    "and 92%). Every sound is cut dead 0.6 s after the reveal word (on the black, Brody's last step). The CTA runs about "
    "4.7 s (A2: 4.0-4.5 s) so the end card stays at least 4.5 s.",
    "A2, SETUP + RULE at about 17%, and A8's red circle 'from its spoken number': the rule strip comes at about 83% "
    "(B16), as the explanation of the lure, after its plant (B10); rule 6 has been on screen since Part 1. Its number "
    "isn't spoken, so the circle draws from the strip's arrival.",
    "A3, the first seconds: no knock on frame 1 and no flash-forward: a straight continuation of Part 3's freeze. "
    "Frame 1's sound is the bulb's buzz.",
    "A5, the friend's lines: Brody has seven lines (A5: 3-4), 26 words averaging about 3.7 (A5: 5-6), because the "
    "creator asked for enough dialogue.",
    "A6, the reveal: the whole figure in light, frozen, as the bible allows from Ep 3. Its one line is the driver's 5 "
    "words in his constant voice with the wall muffle (no whispers).",
    "A7, comedy: B04's gag gets no comic sound (it's in frame). The last laugh (B10) gets no punch-in.",
    "A1 numbers: about 80.7 s, 18 beats, 183 words, 15 setups, about 26 segments, following bible section 3 (from Part "
    "2 on), not A1's 56-59 s.",
    "The creator's 'up to about 75 s': about 80.7 s, about 5.7 s over, for the reason in RUNTIME_NOTE (question 2, "
    "decided: keep).",
    "The creator's 'spoken beats about 3-6 s': five beats fall outside it. Shorter: B01 and B02, the hook pair, and "
    "B04, a quick laugh. Longer: B10, the plant and the last laugh, with the clock spin in its lead; and B14, the plan, "
    "6.03 s, 0.03 s over because question 13's decided rewording (with 'The plan:' in front) is 0.34 s longer than as written.",
    "A4, whispers: none, and no '...'.",
    "The bible's Ep 4 plan: rule 5 and the 'One Extra' synopsis are replaced by the creator's new direction (rule 6 "
    "here, rule 5 in Part 5).",
    "Bible section 6, 'Power': back to never explained (v1's breaker dropped); the laundromat's power is not explained "
    "either.",
    "B07's snap punch-in on 'laundry' lands on the word, inside Brody's line, by design: it is not a cut (OUTLINE.md "
    "section 9's cut list) and is left out of the < 0.1 s check.",
]

# ---------------------------------------------------------------- BIBLE CHANGES (OUTLINE.md "Bible changes this
# needs": approved with the outline, applied to SERIES_BIBLE.md in commit 5e271ef)
BIBLE_CHANGES_NOTE = ("OUTLINE.md, \"Bible changes this needs\", items 1-15 (revert or rewrite v1's applied changes; add "
                      "the laundromat set lock, the DRIVER / GUEST-DRIVER cast row, rule 6's 'only where it's dark' "
                      "sentence, the season notes and the do-not-copy additions), applied to SERIES_BIBLE.md (and its "
                      "source, ep01/src/bible_template.md) in commit 5e271ef. With the decided open choices the bible "
                      "is specific where it had been kept neutral: the Ep 4 synopsis quotes the final B08 and B14 "
                      "lines, last night's delivery came at 5:21 AM, and the laundromat's dryer keeps running.")
