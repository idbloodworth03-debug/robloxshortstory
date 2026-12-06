# Single source of truth for Don't Open The Door, Part 3 ("It Looks Back").
# build.py turns this into beats.json, BEAT_SHEET.md, SCRIPT.md and narration.txt, and runs the checks for the
# creator's direction (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON") plus the house checks that still
# apply. Never hand-edit those files: edit this one and rerun build.py.
#
# Story v3 ("It Looks Back"), approved by the creator: "Approved" (APPROVAL below). Story v2 (ep03/OUTLINE.md, approved
# with two line changes: "approved, keep the rule and add both lines") was animated in full; watching it, the creator
# said the second half had no words and wasn't explained. v3 keeps B01-B12 exactly as v2 (the same lines, audio, cut
# frames and rendered clips) and gives B13-B18 new dialogue and explanation, with mixed speakers inside a beat
# ('speakers': one speaker per sentence) and B15's lines placed on its action ('gaps'). Step 2 (audio first) is done:
# every sentence was rendered at its voice's one fixed speed, cleaned (VIDEO_RULES D3) and measured by
# tools/animatic/voice_lines.py with src/voices.py. The dur and clips below are those measured clips
# (audio/timing.json), each sentence its own clip, GAP seconds apart (or the beat's own gaps), with the scripted lead
# and tail silences. OUTLINE_TARGETS keeps the reference lengths for the "moved more than 0.3 s" report.
# Story v3.1: one line change approved since (APPROVAL_LINE_CHANGES): B17's first sentence is "This time, he didn't say
# a word." Only that clip was new; it starts earlier in B17's hold, so every other clip keeps its samples and its place.

STORY_VERSION = 3
SERIES = "Don't Open The Door"
EPISODE = 3
TITLE = "It Looks Back"
RULE_NO = 3
RULE_TEXT = "NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK."
CLOCK = ("5:59 to 6:00 AM (the end of Night 1, straight on from Part 2's freeze), the day in one time-lapse, then "
         "sunset, 5:57 to 5:59 PM. Part 2 froze at 5:59 AM; Part 3 freezes at 5:59 PM.")
GAP = 0.4  # seconds of silence between two sentences of the same beat (each sentence is its own clip)
# The creator approved about 86 s for this episode (story v3's new second-half lines, "Approved"): over VIDEO_RULES'
# ~75 s guide, an exception for Part 3 only. The hard limit here is 90 s.
RUNTIME_MAX = 90.0
RUNTIME_NOTE = "the creator approved about 86 s for this episode (story v3), over the ~75 s house guide"

SUMMARY_V2 = (  # story v2's summary, kept for the record (SUMMARY below is v3's)
    "5:59 AM, straight on from Part 2. Brody turns the knob and opens Milo's bedroom door. It's standing right there, "
    "filling the doorway, three long fingers curling round the frame. \"Milo?\" It has been using Milo's voice all "
    "night, so in the dark Brody thinks it's him. \"Bro. You got tall.\" It takes whoever opens its door, and it starts "
    "to reach, slowly. Light holds it: sunrise is at six, but the blinds are shut. Milo sprints for the window, the "
    "cord jams, and he rips the whole blind off the wall. Dawn floods in, and there it is, whole for the first time, "
    "frozen an inch from Brody's face. Brody ducks out: \"Bro. Your jacket's too small.\" Rule 3: never look through "
    "the peephole. Brody argues that its peephole isn't a peephole, it's a face, climbs a chair and looks in. Pitch "
    "black inside. Then the black blinks. It looked back, and now it knows his face. Part 2's trick, staying silent, "
    "won't hide him any more: it can find him anywhere. Up all night, the boys sleep straight to sunset. The power's "
    "still out, the flashlight is empty and the phones are dead, so they rip the batteries out of the TV remote. The "
    "last strip of sun slides off its fingers a second too soon: one second of black, a creak from Brody's side. "
    "Click: the beam finds Milo's doorway empty. In one second of dark, it switched doors. The beam swings to Brody, "
    "and it's in his open doorway, right behind him. He didn't say a word. It found him anyway. The beam holds it, but "
    "the edge of Brody's own shadow lies a hair from its fingers: if he turns, his shadow hits its hand, and in the "
    "dark it can move. Milo, out loud: \"Brody. Don't turn around.\" Freeze at 5:59 PM, then the CTA."
)
SUMMARY = (
    "5:59 AM, straight on from Part 2. Brody turns the knob and opens Milo's bedroom door. It's standing right there, "
    "filling the doorway, three long fingers curling round the frame. \"Milo?\" It has been using Milo's voice all "
    "night, so in the dark Brody thinks it's him. \"Bro. You got tall.\" It takes whoever opens its door, and it starts "
    "to reach, slowly. Light holds it: sunrise is at six, but the blinds are shut. Milo sprints for the window, the "
    "cord jams, and he rips the whole blind off the wall. Dawn floods in, and there it is, whole for the first time, "
    "frozen an inch from Brody's face. Brody ducks out: \"Bro. Your jacket's too small.\" Rule 3: never look through "
    "the peephole. Brody argues that its peephole isn't a peephole, it's a face, climbs a chair and looks in. Pitch "
    "black inside. Then the black blinks. It looked back, and now it knows his face. \"Silence won't hide him.\" Brody: "
    "\"Then I'll just leave.\" \"It can find him anywhere.\" \"All day, the light holds it. Up all night. We sleep "
    "straight to sunset.\" Brody jolts awake: \"Bro. The sun's going down.\" \"When the light goes, it moves.\" The "
    "scramble: \"Still no power.\" \"The flashlight has no batteries.\" Milo cracks the TV remote open, a battery rolls "
    "under the couch, Brody dives for it (\"I got it!\") and tosses it (\"Catch!\"), and Milo jams it in. \"Too late.\" "
    "The last strip of sun slides off its fingers: one second of black, a creak from Brody's side. Click: the beam "
    "finds Milo's doorway empty. \"In one second of dark, it switched doors.\" It's in Brody's open doorway, right "
    "behind him. \"This time, he didn't say a word. It found him anyway. Light holds it. Shadows don't. If he turns, "
    "his shadow hits its hand.\" Milo, out loud: \"Brody. Don't turn around.\" Brody: \"Why? What's behind me?\" His "
    "head starts to turn. Freeze at 5:59 PM, then the CTA."
)

# ---------------------------------------------------------------- THE CREATOR'S APPROVAL
# His exact reply to story v3 and what it settles (SCRIPT.md, "What the approval settles"), then story v2's reply and
# its points, which all still stand.
APPROVAL_REPLY = "Approved"
APPROVAL = [
    ("The second half's new lines (story v3)",
     "B13-B18 are spoken exactly as APPROVED_V3 lists them (section 1), one sentence per clip, each in its speaker's one "
     "voice. B01-B12 (0.00-38.77 s) don't change at all: the same lines, audio samples, cut frames and rendered clips."),
    ("Runtime (story v3)",
     "About 86 s, over VIDEO_RULES' ~75 s guide: approved for this episode only (RUNTIME_MAX 90 s)."),
    ("Mixed speakers in a beat (story v3)",
     "Brody answers inside the narrator's beats (B13, B14, B15) and after Milo's out-loud line (B18). Every sentence is "
     "its own clip in its own speaker's one voice, speed and level; beat ids stay B01-B19."),
    ("B15, the scramble (story v3)",
     "The same seven-part set piece, now with lines on the action: 'Still no power.' after the dead switch, 'The "
     "flashlight has no batteries.' over the click, the shake and the empty slot, Brody's 'I got it!' on the dive and "
     "'Catch!' on the toss, 'Too late.' as the last strip of sun slides off its fingers, then the 1.0 s of black."),
    ("The freeze (story v3)",
     "Brody asks \"Why? What's behind me?\"; his head starts the quarter turn on 'behind' and the freeze comes right "
     "after 'me?'. The CTA is unchanged."),
    ("What stays (story v3)",
     "The rule and the monster rule, one voice per character, no comedy after B10, the 20 camera setups, the approved "
     "step-3 look and step-4 animation (B13-B19 re-timed, reusing approved setups: S05 at sunset, S10, S13, S14, S19 "
     "wide and close, S20)."),
]
APPROVAL_PREVIOUS = ("approved, keep the rule and add both lines", [  # story v2's reply and its points (all still stand)
    ("B14's line (CHECK-v2 open issue 1, the thin sleep link)",
     "\"We fall asleep. And wake up at sunset.\" becomes \"Up all night. We sleep straight to sunset.\" (NARRATOR, "
     "8 words either way). It says why they slept next to it: they were up all night."),
    ("A new NARRATOR line in B17 (CHECK-v2 open issue 2, 'Don't turn around' had no reason under the rules)",
     "\"If he turns, his shadow hits its hand.\" after \"He didn't say a word. It found him anyway.\" and before "
     "Milo's out-loud \"Brody. Don't turn around.\" A shadow is dark, and in the dark it can move. It is B17's third "
     "sentence, so every beat id stays the same. S19 stages it: the warm flashlight beam comes from off frame left "
     "(Milo), lights its fingers past Brody's head, and the edge of Brody's own shadow lies a hair from its fingers, "
     "visibly not on them, so turning his body would swing the shadow onto its hand."),
    ("Keep the rule",
     "It is never seen moving while light is on it (a blink is the one exception), and it never lunges, runs or "
     "chases. All fast action is the boys'. In the dark its only on-screen motion is a slow creep or curl of the "
     "fingers (MONSTER_SHOTS; build.py checks it)."),
    ("Who is in danger at the freeze (outline question 1)",
     "Brody, as the outline's default: Milo says \"Brody. Don't turn around.\" out loud."),
    ("The one second of black at sunset (question 2)",
     "Plays as written: one cut to black, one light return that stays on, no flicker."),
    ("How much to show it after Part 3 (question 3)",
     "Whole only when it is frozen in light, a few shots per episode; in the dark a dim shape only."),
    ("The 3:00 AM knock after sunset (question 5)",
     "Left for the Part 4 outline (the bible's writers' note says Part 4 must settle it)."),
    ("The 20 camera setups and the departures in OUTLINE.md section 11",
     "Approved with the story. The bible changes were applied to SERIES_BIBLE.md (commit 1aa82a0)."),
])
# v3 keeps the two v2 lines word for word: B14's are now its 2nd and 3rd sentences and B17's is its 5th.

# Line changes the creator approved after story v3, newest last (SCRIPT.md, "What the approval settles", after the v3
# points). Each replaces one sentence of APPROVED_V3 word for word: APPROVED_V3 below stays exactly as story v3 was
# approved, and build.py checks the beats against APPROVED_LINES (APPROVED_V3 with these changes applied).
APPROVAL_LINE_CHANGES = [
    dict(point="B17's first sentence (story v3.1, approved 2026-12-06)", beat="B17", sentence=1, speaker="NARRATOR",
         was="He didn't say a word.", now="This time, he didn't say a word.",
         means="A review found that \"He didn't say a word.\" sounded false right after Brody's four new lines "
               "(\"Then I'll just leave.\" in B13, \"Bro. The sun's going down.\" in B14, \"I got it!\" and \"Catch!\" "
               "in B15). The creator chose \"This time, he didn't say a word.\" to fix the contradiction: this time, "
               "with it right behind him, Brody made no sound, and it found him anyway. NARRATOR, in his one voice, "
               "speed and level, rendered and normalized like every other clip. It starts earlier in the hold after "
               "the scare peak (0.50 s after it; was 0.95 s), so 'It found him anyway.' and every later line keep "
               "their exact places and the runtime stays 86.67 s."),
]

# What the creator asked of Part 3 and of Part 2's first draft, and what Part 3 does (SCRIPT.md, "Your notes").
NOTES_RESPONSE = [
    ("\"There is like no words in this half of the story just isnt explained I need more dialogue and explaining going "
     "on\" (the animated story v2, B13-B19)",
     "Story v3 talks the second half through. B13-B18 go from 10 sentences and 46 words to 24 sentences and 92 words: "
     "7 new narrator lines and 7 new Brody lines, and B15's wordless scramble now has five lines on its action. Each "
     "new line says out loud something v2 only showed or left out: why they don't run (Brody: \"Then I'll just "
     "leave.\" Milo: \"It can find him anywhere.\"); why it's safe to sleep next to it (\"All day, the light holds "
     "it.\"); why sunset is the danger (Brody: \"Bro. The sun's going down.\" Milo: \"When the light goes, it "
     "moves.\"); what the scramble is for (\"Still no power.\" \"The flashlight has no batteries.\" Brody: \"I got it!\" "
     "\"Catch!\" Milo: \"Too late.\"); why the shadow is the cliffhanger (\"Light holds it. Shadows don't.\" before "
     "\"If he turns, his shadow hits its hand.\"); and why Brody turns (he asks: \"Why? What's behind me?\"). The first "
     "half (B01-B12, 0-38.77 s) is untouched. The runtime grows from 74.48 s to about 86.7 s (approved)."),
    ("\"Some real action.\" (Part 3)",
     "Two action set pieces. B06 (6.5 s, wordless): Milo sprints out of the hall past the monster, the blind cord "
     "jams, he rips the whole blind off the wall. B15 (about 11 s, story v3: short lines on the action): the dead "
     "switch, the empty flashlight, the TV remote cracked open, a battery rolling under the couch, Brody's dive, the "
     "catch, the last strip of sun. Each shot is one cause and one result. Brody's limbo out from under its arm (B08) "
     "and his fall off the chair (B12) are physical too. All of the fast action is the boys'."),
    ("\"Show the monster in this part.\"",
     "On screen from 0.5 s and shown whole and clear three times: frozen in the dawn light (B07), in daylight with a "
     "close-up of its peephole face (B08-B14), and in the flashlight beam behind Brody at the peak and the freeze "
     "(B17-B19); its frozen fingers in the sunset strip in between (B14-B15). It is never seen moving in light, never "
     "touches anyone, and has no mouth or teeth."),
    ("\"The plot needs to thicken.\"",
     "Three things change for good. Rule 3 breaks: Brody looks into its face, so it keeps his face. Part 2's survival "
     "trick stops working: silence doesn't hide Brody any more. Sunrise isn't the end: daylight only holds it, and "
     "sunset sets it free. Part 4's questions: how long do TV-remote batteries last, and will Brody turn around?"),
    ("\"Speed up more.\"",
     "The speed is in the pictures, not the voices: 35 timeline segments before the freeze (one every 2.3 s), and "
     "the two set pieces (B06, B15) cut about every 1.6 s. The narrator keeps his one speed."),
    ("\"Too all over the place.\" (Part 2)",
     "One line of events, each caused by the one before: Brody opens its door -> it reaches -> light stops it -> "
     "Brody looks into it -> it keeps his face -> the light leaves -> it finds him -> his own shadow is a hair from "
     "its hand. No side plots."),
    ("\"Moving too quickly.\" (Part 2)",
     "0.4 s after every sentence, longer where an action comes before a line (Brody lowering his hands, the jolt on "
     "'sunset', each part of the B15 scramble), and every scare gets a hold: the creeping fingers (B04), the silent "
     "first reveal (B07), 1.0 s of black (B15), the total silence after 'doors' (B16), the peak held before anyone "
     "speaks (B17) and the freeze."),
    ("\"Connect the dots.\" (Part 2)",
     "An 18-link cause-and-effect chain, every link tied to its beat (section 2), and the viewer questions with the "
     "line that answers each (section 3). Story v3 says every second-half link out loud: B13-B18 each name what they "
     "show."),
    ("\"The voices should stay the same the whole time.\" (Part 2)",
     "One Kokoro voice, one speed and one level per character for every line: the narrator am_adam at 1.09, Brody "
     "am_puck at 1.15 with exactly highpass=f=120,treble=g=3 (his seven new v3 lines too, read flat). Milo's lines "
     "in the scene (B18) are the narrator's exact render, set apart only by where he stands and an '(OUT LOUD)' tag. "
     "No whispers, pitch shifts, per-line speeds or emotion processing. The monster never speaks in this part."),
]

# ---------------------------------------------------------------- LIKE GOAL + CTA ALTERNATES
# Set the real goal from Part 2's first-48-hour likes (SERIES_BIBLE.md section 12) before rendering.
LIKE_GOAL = 1000
CTA_ALTERNATES = [  # first row must equal the CTA beat's narration
    ("1,000 (default)", "Hit one thousand likes for part four. Before Brody turns to his door.", "1K LIKES = PART 4"),
    ("500", "Hit five hundred likes for part four. Before Brody turns to his door.", "500 LIKES = PART 4"),
    ("250", "Hit two hundred fifty likes for part four. Before Brody turns around. (12 words)", "250 LIKES = PART 4"),
    ("2,500", "Hit twenty-five hundred likes for part four. Before Brody turns around. (11 words)",
     "2.5K LIKES = PART 4"),
]

# ---------------------------------------------------------------- VOICE CAST (one voice, one speed, one level each)
# kokoro + speed are used for EVERY line of that speaker; src/voices.py renders exactly this (build.py checks the two
# agree). MILO (OUT LOUD) is the NARRATOR's exact render (same_as). No whisper, pitch or emotion processing. The
# monster never speaks in Part 3, so there are no copies (no GUEST voices) and no wall muffle.
BRODY_CHAIN = "highpass=f=120,treble=g=3"
VOICE_CAST = [
    dict(voice="NARRATOR", who="Milo, first person, voice-over (never on camera)", kokoro="am_adam", speed=1.09,
         fx="none", same_as=None,
         plan="Kokoro am_adam at speed 1.09 for every line (Part 1's base speed, as in Part 2). Read flat; the words "
              "and the pauses carry it.",
         mix="Dry, centered and close. The reference loudness: every speaker is normalized to the same level. White "
             "captions."),
    dict(voice="BRODY", who="Brody, Milo's roommate", kokoro="am_puck", speed=1.15,
         fx="Part 1's fixed 'bright' EQ, exactly " + BRODY_CHAIN, same_as=None,
         plan="Kokoro am_puck at speed 1.15 with exactly " + BRODY_CHAIN + " for every line, as Parts 1 and 2 shipped. "
              "No shout, no whisper, no acted delivery.",
         mix="Dry and close, placed where he stands: frame left of it in every shot he speaks in (S02, S09, S11), pan "
             "-0.2 in the voice track. Same loudness as the narrator. Green captions."),
    dict(voice="MILO", who="Milo speaking in the scene, out loud (B18 only)", kokoro="am_adam", speed=1.09,
         fx="none", same_as="NARRATOR",
         plan="The NARRATOR's exact render: the same Kokoro voice, speed, clip trim and cleaning chain, with no extra "
              "processing. No lip-sync (his mouth decal never moves).",
         mix="Dry, placed where he stands: behind the flashlight, off frame left of S19 (left of centre in S20), pan "
             "-0.3 in the voice track; the same loudness as every line. White captions in quote marks under a small "
             "'(OUT LOUD)' tag."),
]
# Not used in Part 3: copies (GUEST voices), the wall muffle, a phone-speaker filter (every phone is dead).

# ---------------------------------------------------------------- RULE STRIP (H.'s note, one line)
RULES_OVERLAY_INTRO = ("One rule strip, never the whole note: H.'s marker handwriting on a torn strip of yellowed lined "
                       "paper, Part 2's style, sliding in above its head in S10 and held from B09's start to B10's end "
                       "(pause-bait), with the captions below it. Exact text:")
RULES_OVERLAY = [
    "3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.",
]

# Running overlays (SCRIPT.md section 5).
OVERLAYS = [
    "Corner clock, small, red, top-left: '5:59 AM' (B01-B06); flips to '6:00 AM' on the dawn (B07); spins '6:02 AM' to "
    "'5:57 PM' in the B14 time-lapse (from the cut on 'Up'), landing on 'sunset'; '5:58 PM' from B15's first frame; "
    "flips to '5:59 PM' on B16's click and stays to the end.",
    "Top label 'DON'T OPEN THE DOOR - PART 3' (small, white, top safe zone) from the cut to S03 in B02 to the scare "
    "peak: it goes off on the hard cut that opens B17 (approved by the creator at the rough cut, so nothing sits on "
    "its fingers in S19; before, it stayed to the freeze).",
    "Corner tally 'RULES BROKEN: 2' (carried over from Part 2) from the cut to S03 in B02; the 'RULE 3: BROKEN' stamp "
    "slams center on 'back' in B12 and shrinks into it: 'RULES BROKEN: 3', on screen to the scare peak, where it goes "
    "off with the top label (approved by the creator at the rough cut; the spoken captions go off on the freeze, C5).",
    "B09-B10: the rule 3 strip, held from B09's start to B10's end (pause-bait).",
    "B10: Brody's name tag with an arrow: 'BRODY - SURVIVAL SKILLS: STILL 0' (bible 10.4's sequence).",
    "Sound captions, red: 'RRRIP.' on the blind coming down (B06) and 'CREEEAK.' (right side) on the black (B15). "
    "Nothing else is captioned as a sound.",
    "B18: a small white italic tag '(OUT LOUD)' above Milo's caption, off again for Brody's green 'WHY?' and 'WHAT'S "
    "BEHIND ME?'.",
    "B19: a red flash on the freeze, a red marker circle around its fingers (round its lowest fingertip, lit by a touch "
    "of the beam, and taking in the edge of Brody's shadow a hair from it; the lit tip approved by the creator at the "
    "rough cut), and the end card '1K LIKES = PART 4', on from the freeze to the end.",
    "Caption colours: narrator white with one yellow or red key word; Brody green; Milo out loud white in quote marks "
    "under the '(OUT LOUD)' tag; sound captions red. In a beat with mixed speakers (B13, B14, B15, B18) each "
    "sentence takes its own speaker's colour, and the beat's one key word sits in the narrator's (or Milo's) words.",
    "Not used in Part 3: the full rules note, the knock counter, the battery icon, door-to-door arrows, the corner pops, "
    "the goofy music.",
]

# ---------------------------------------------------------------- SHOT PLAN (camera setups; locked at step 3)
# Twenty setups, approved with the story (bible section 3: up to 20 in an episode with action set pieces). All are
# local three.js renders on the built set; the light state of each use is in MONSTER_SHOTS and the beats.
SHOT_PLAN = [
    ("S01", "Close on Milo's bedroom door from Brody's side, pitch dark: the brass peephole high in frame, Brody's "
            "wristband hand on the knob. The latch clicks and the door swings in (0.5 s). Part 2's S12 composition, "
            "re-rendered; new: the door opening."),
    ("S02", "Low, past Brody's shoulder (frame left), up into the dark doorway: the stooped door-wide shape, fingers "
            "curling round the frame."),
    ("S03", "Medium on Milo on the hall floor by the open closet, hands over his mouth; locked off, dark. Part 2's "
            "S13, re-rendered; new: the hands coming down (B05)."),
    ("S04", "Side-on two-shot in the dark: Brody small at left, the shape stooped over him in the doorway."),
    ("S05", "Close on its fingers: creeping toward Brody's grin in the dark (B04, B06); frozen in a wide orange strip "
            "of sunset for 'When the light goes, it moves.' (B14, story v3: nothing moves); in the last orange strip "
            "of sunset as it slides off them, 'Too late.' (B15). One setup, two light states."),
    ("S06", "The living-room window on the left wall: the blinds shut in the dark (B05); Milo jams the cord and rips "
            "the blind off (B06); gray-gold dawn bursts in (B07)."),
    ("S07", "Tracking Milo as he sprints out of the hall mouth past the dark doorway, the shape's edge at frame left."),
    ("S08", "THE REVEAL: Milo's bedroom doorway from the living room, the monster whole in the dawn light (falling on "
            "it, not only on Brody), frozen mid-reach over Brody. Reused dark and empty in the flashlight beam (B16)."),
    ("S09", "Daylight, side-on wide: Brody limbos out under its arm (frame left of it after); snap punch-in on the "
            "blazer."),
    ("S10", "Extreme close-up of its head in daylight, the brass peephole, the rule strip above (B09-B10); it blinks "
            "on 'anywhere' (B13). Story v3 holds it longer: from the cut on 'It' in B13 through 'All day, the light "
            "holds it.' (B14), frozen, no second blink. The cylinder's round top shows (a slightly high or 3/4 "
            "camera): never a box with a lens."),
    ("S11", "Brody on a kitchen chair (frame left), his eye a finger's width off its lens, never touching; its head "
            "and shoulders in frame."),
    ("S12", "POV into its peephole: a round fisheye ring, pitch black; the black blinks. Mostly a 2D comp."),
    ("S13", "Low from the floor: Brody falls onto his back, its head high above him (B12); he clamps his hands over "
            "his mouth, then lowers them for 'Then I'll just leave.' (B13)."),
    ("S14", "Time-lapse from beside the TV: the boys asleep on the couch, dead phones on the coffee table, Brody's "
            "bedroom door open on the right wall; the monster out of frame. Daylight to sunset; on 'sunset' both jolt "
            "awake and Brody, staring at the window, says 'Bro. The sun's going down.' (B14)."),
    ("S15", "Milo's hand on the wall switch beside his doorway, its frozen fingers in the narrowing orange strip "
            "behind. Cheat to note: the strip on its fingers (S15, S05) has to be angled for these shots (on the "
            "built set a low sun through the left-wall window runs toward Brody's door, not Milo's)."),
    ("S16", "The old flashlight in Milo's hands: the dead click and empty slot; the catch and the battery jammed "
            "home."),
    ("S17", "The coffee table: the TV remote cracked open, batteries popping, one rolling under the couch."),
    ("S18", "Brody dives under the couch ('I got it!') and pops up beside his open bedroom door, tossing the battery "
            "('Catch!')."),
    ("S19", "THE PEAK: the beam on Brody, front-on, and the monster stooped in his open doorway behind him, fingers an "
            "inch from the back of his head, a new peephole high on his door. The warm beam (an old bulb, so its gray "
            "head never reads white) comes from Milo, off frame left, past Brody's head, and lights its fingers; the "
            "edge of Brody's own shadow lies a hair from its fingertips, visibly not on them, so turning his body "
            "would swing the shadow onto its hand ('If he turns, his shadow hits its hand.'). Two framings of the one "
            "setup: S19 wide from the scare peak, and fix 6's S19 close (a tighter 3D lens on its fingers and the edge "
            "of Brody's shadow) from the gap before 'Light' (story v3: 'Light holds it. Shadows don't.' play on it) "
            "to B17's end; S19 wide again from the cut on 'Don't' in B18. Brody's quarter head turn starts on "
            "'behind' (B18, story v3) and brings the edge closer but never onto them. It becomes the freeze."),
    ("S20", "Milo behind the flashlight, the beam toward camera, a soft flare; Milo framed left of centre (his voice "
            "sits left: where he stands relative to S19)."),
]

# ---------------------------------------------------------------- BEATS
# dur = seconds (measured at step 2: lead + clips + GAP (or gaps) between sentences + tail; a wordless beat is its
# shot list).
# voice: NARRATOR / BRODY / MILO, or None for a wordless action beat. part = the section (the outline's names, in the
# house beat map's order, VIDEO_RULES A2). whisper is False on every beat (the creator's direction).
# lead/tail = silence before the first and after the last sentence. clips = each sentence's measured clip length
# (audio/lines/B##_SPEAKER_s#.wav: the speech plus D3's 15 ms / 40 ms trim margins). gaps (optional) = the silence
# between each pair of sentences where a beat needs other than GAP (story v3: B13, B14 and B15, where an action comes
# before a line; B15's gaps put each line on its part of the scramble).
# speakers (optional, story v3) = one speaker per sentence, for a beat with mixed speakers (B13, B14, B15, B18); voice
# is then the first sentence's speaker. Without it every sentence is the beat's voice. sources (with speakers) = where
# each in-scene speaker of the beat stands ({speaker: where}); a single-speaker beat keeps 'source'.
# hold = the scripted silent hold the outline names (s, already inside the lead, the tail or the shot list; 0 if
# none); hold_in says where; hold_min = the least it may shrink to (the outline's hold minus 0.2 s, never under 0.5 s;
# 1.0 s for the black and the silence after 'doors'). build.py's "holds out" pace takes out every lead over 0.3 s and
# every tail over 0.5 s (the outline's section 5 rule), which covers these holds.
# source = where an in-scene speaker stands (BRODY, MILO): the voice track places the line there (src/voices.py).
# first = the setup on screen at the beat's first frame; continues = True when that setup simply carries on from the
# beat before (no cut at the boundary); cuts = the picture cuts inside the beat, each (anchor, setup, what): anchor
# is seconds into the beat or a word of the line (the cut lands on that word's start). 'BLACK' is a cut to black.
# light = the light state on the monster (MONSTER_SHOTS lists every shot it is in). laugh = a comic beat.
# peak_at = seconds into the beat of the loudest hit (the scare peak). freeze = the beat plays over the frozen frame.
BEATS = [
    dict(part="HOOK", dur=1.94, voice="BRODY", source="at Milo's bedroom door, frame left (his shoulder in S02)",
         narration="Milo?",
         lead=0.95, clips=[0.49], tail=0.5, hold=0.0, whisper=False,
         first="S01", cuts=[(0.50, "S02", "S01 -> S02 as the door swings in")], light="dark",
         emotion="Brody's arm swings the door wide; he squints up into the dark. His grin decal never changes",
         action="Straight on from Part 2's freeze. 5:59 AM, pitch dark (the 'dark' render fill, no in-world light). "
                "Frame 1 (S01): Brody's orange-wristband hand on the knob of Milo's bedroom door, under its high "
                "peephole. The latch clicks and the door swings in. Cut at 0.50 s to S02, low past Brody's shoulder: a "
                "stooped shape fills the doorway, door-wide, its head ducked under the top of the frame. At 0.60-0.90 "
                "s three long gray fingers curl slowly around the door frame (the dark: a slow curl, nothing faster). "
                "'Milo?' at 0.95 s.",
         location="Milo's bedroom door, living-room side (5:59 AM)",
         camera="S01: close on the door from Brody's side, locked off; cut at 0.50 s to S02: low past Brody's "
                "shoulder, up into the dark doorway",
         shots=["S01", "S02"],
         sfx="Frame 1: a dry latch click at full level, then the door's slow creak. A soft creak of plaster as the "
             "fingers curl. No sub-bass under Brody's line. Brody dry and close, placed where he stands (frame left).",
         music="A very low dark drone from frame 1.",
         captions="MILO? (green)",
         onscreen="Only the small red corner clock '5:59 AM' (top-left). Nothing covers the doorway.",
         emphasis=["Milo"]),
    dict(part="HOOK 2", dur=3.33, voice="NARRATOR",
         narration="That's not me. It's been using my voice.",
         lead=0.1, clips=[0.92, 1.46], tail=0.45, hold=0.0, whisper=False,
         first="S03", cuts=[("It's", "S04", "cut on 'It's' to S04")], light="dark",
         emotion="Milo on the hall floor, both hands clamped over his mouth, eyes wide toward the doorway",
         action="'That's not me.' over S03: hard cut to Milo exactly where Part 2 left him, on the hall floor by the "
                "open closet, both hands clamped over his mouth. Cut on 'It's' to S04: a dark side-on two-shot, Brody "
                "small at left in the doorway's mouth, the shape towering over him, stooped. It doesn't move.",
         location="Hall floor, then the bedroom doorway",
         camera="S03: medium on Milo, locked off; cut on 'It's' to S04: the side-on two-shot in the dark",
         shots=["S03", "S04"],
         sfx="None under the line. Faint room tone.",
         music="Drone.",
         captions="THAT'S NOT ME. / IT'S BEEN USING / MY VOICE. (white, red on 'voice')",
         onscreen="The top label 'DON'T OPEN THE DOOR - PART 3' and the corner tally 'RULES BROKEN: 2' fade in on the "
                  "cut to S03 and stay to the scare peak (off on the hard cut that opens B17; approved by the creator "
                  "at the rough cut). Clock '5:59 AM'.",
         emphasis=["voice"]),
    dict(part="FRIEND", dur=2.37, voice="BRODY", laugh=True, source="under the doorway, frame left of S02",
         narration="Bro. You got tall.",
         lead=0.2, clips=[0.47, 0.70], tail=0.6, hold=0.0, whisper=False,
         first="S02", cuts=[], light="dark",
         emotion="Brody tips his head way back to look up, then opens both arms for a hug",
         action="S02: Brody looks up and up at the shape. On 'tall' his arms swing open for a hug. The shape doesn't "
                "move.",
         location="Bedroom doorway",
         camera="S02, as in B01",
         shots=["S02"],
         sfx="Brody's slides shuffle. No comic sound: the shape is in frame. Brody dry and close, placed where he "
             "stands (frame left).",
         music="The drone dips under the line.",
         captions="BRO. / YOU GOT TALL. (green)",
         onscreen="(none)",
         emphasis=["tall"]),
    dict(part="RULE OF THE TAKE", dur=2.74, voice="NARRATOR",
         narration="It takes whoever opens its door.",
         lead=0.1, clips=[1.74], tail=0.9, hold=0.9, hold_in="tail", hold_min=0.7, whisper=False,
         first="S05", cuts=[], light="dark",
         emotion="Brody, arms still open, grins up at it, unaware",
         action="S05, close in the dark: three long gray fingers, one joint too many, creep slowly off the door frame "
                "toward Brody's grinning face (soft, at frame right). They travel about a hand's width over the beat: "
                "a slow creep, never a lunge or a grab. A 0.9 s hold on the creeping fingers after 'door'.",
         location="Bedroom doorway",
         camera="S05: close on its fingers, Brody's grin soft at frame right",
         shots=["S05"],
         sfx="A dry plastic creak per finger joint, slow.",
         music="Drone; a low pulse starts under the hold.",
         captions="IT TAKES WHOEVER / OPENS ITS DOOR. (red on 'door')",
         onscreen="(none)",
         emphasis=["door"]),
    dict(part="THE PLAN", dur=3.15, voice="NARRATOR",
         narration="Sunrise is at six. The blinds are shut.",
         lead=0.1, clips=[1.31, 1.04], tail=0.3, hold=0.0, whisper=False,
         first="S03", cuts=[("The", "S06", "cut on 'The' to S06")], light="dark",
         emotion="Milo's eyes flick from the doorway to the window; his hands come off his mouth",
         action="S03: Milo on the hall floor; the corner clock '5:59 AM' pulses once on 'six'. Cut on 'The' to S06: "
                "the living-room window, pitch black, its white blinds shut tight, no light through them.",
         location="Hall floor, then the living-room window",
         camera="S03; cut on 'The' to S06: the window on the left wall",
         shots=["S03", "S06"],
         sfx="None.",
         music="The pulse continues.",
         captions="SUNRISE IS / AT SIX. / THE BLINDS / ARE SHUT. (yellow on 'six', red on 'shut')",
         onscreen="The clock '5:59 AM' pulses once on 'six'.",
         emphasis=["six", "shut"]),
    dict(part="ACTION 1", dur=6.50, voice=None,
         narration="",
         lead=0.0, clips=[], tail=0.0, hold=0.0, whisper=False,
         first="S07", cuts=[(1.60, "S05", "S07 -> S05: the fingers an inch closer"),
                            (3.10, "S06", "S05 -> S06: the cord jams"),
                            (4.80, "S06", "S06: he rips the blind off (second S06 segment)")], light="dark",
         emotion="Milo sprinting all out, arms pumping; at the window, both fists on the blind. Brody, in S05, still "
                 "grinning with his arms open",
         action="Four shots, each one cause and one result. (1) 0.00-1.60 s, S07: Milo scrambles up off the hall floor "
                "and sprints out of the hall mouth, right past the dark doorway (the shape's edge at frame left, Brody "
                "out of frame). (2) 1.60-3.10 s, S05: the fingers an inch closer to Brody's grin (a slow creep in the "
                "dark). (3) 3.10-4.80 s, S06: at the window Milo yanks the blind cord; one side jams and the blind hangs "
                "crooked, still shut. (4) 4.80-6.50 s, S06: he grabs the blind with both hands and rips the whole thing "
                "off the wall. All the fast action is Milo's.",
         location="Hall mouth, living room, the window",
         camera="S07 (tracking Milo), S05, S06, S06",
         shots=["S07", "S05", "S06"],
         sfx="Fast footsteps; a finger-joint creak; the cord's ratchet jamming; a big plastic rip and clatter as the "
             "blind comes down.",
         music="The low pulse, faster.",
         captions="Sound caption RRRIP. (red) on the rip only",
         onscreen="Sound caption 'RRRIP.' (red) on the rip.",
         emphasis=[]),
    dict(part="TURN: THE REVEAL", dur=3.14, voice="NARRATOR",
         narration="It can't move in the light.",
         lead=1.3, clips=[1.24], tail=0.6, hold=0.9, hold_in="lead", hold_min=0.7, whisper=False,
         first="S06", cuts=[(0.40, "S08", "the dawn burst -> S08, THE REVEAL")], light="dawn",
         emotion="Brody is frozen too: eyes on the fingertips an inch from his face, arms still out (his grin decal "
                 "never changes)",
         action="0.00 s, S06: gray-gold dawn bursts through the bare window over Milo, one cut from dark to day, no "
                "flicker (0.4 s). 0.40 s, hard cut to S08, THE REVEAL: the monster whole in the dawn light, stooped in "
                "Milo's bedroom doorway, its feet on the threshold: the door-wide torso, the navy blazer one size too "
                "small, a brass peephole where its face should be, frozen mid-reach with its fingertips an inch from "
                "Brody's face (a gap you can see at phone size). The dawn falls on it, not only on Brody; no blind "
                "slats (the blind is gone). A 0.9 s silent hold before the line.",
         location="The living room at dawn, facing Milo's bedroom doorway",
         camera="S06 (0.4 s), then S08, static",
         shots=["S06", "S08"],
         sfx="A warm whoosh as the light lands. On the cut to S08 a deep sub hit (kept below the B17 peak). Then "
             "morning room tone: a far street.",
         music="The pulse stops dead on the light; one low sustained tone under the reveal.",
         captions="IT CAN'T MOVE / IN THE LIGHT. (red on 'light')",
         onscreen="The clock flips '5:59 AM' to '6:00 AM' on the light.",
         emphasis=["light"]),
    dict(part="FRIEND", dur=3.04, voice="BRODY", laugh=True,
         source="a step out from under its arm, frame left of S09",
         narration="Bro. Your jacket's too small.",
         lead=0.5, clips=[0.47, 1.07], tail=0.6, hold=0.0, whisper=False,
         first="S09", cuts=[("small", "S09", "snap punch-in on the blazer on 'small'")], light="daylight",
         emotion="Brody limbos backward out from under its arm, straightens, and looks it up and down, unimpressed",
         action="S09, daylight, side-on wide: Brody bends back and slides out under the frozen arm (0.5 s, no limb "
                "brushing it), then squints up at it. Snap punch-in (about 120%) on the blazer on 'small': the sleeves "
                "halfway up its gray forearms, the tiny brass buttons straining. It doesn't move.",
         location="Living room by Milo's bedroom door (6:00 AM)",
         camera="S09: side-on wide; snap punch-in on 'small'",
         shots=["S09"],
         sfx="A small comic 'bwomp' just after 'small'. Brody dry and close, placed where he stands (frame left).",
         music="The low tone dips under the gag.",
         captions="BRO. / YOUR JACKET'S / TOO SMALL. (green)",
         onscreen="(none)",
         emphasis=["small"]),
    dict(part="RULE", dur=2.71, voice="NARRATOR",
         narration="Rule three: never look through the peephole.",
         lead=0.3, clips=[1.91], tail=0.5, hold=0.0, whisper=False,
         first="S10", cuts=[], light="daylight",
         emotion="None: it's frozen; the peephole waits",
         action="S10, extreme close-up of its head in daylight: a blank putty-gray cylinder (its round top shows), the "
                "face decal missing, a small brass peephole sunk in it, dark glass with a small catchlight. The rule 3 "
                "strip slides in above it and stays up through B10 (pause-bait).",
         location="Milo's bedroom doorway",
         camera="S10, a very slow push-in",
         shots=["S10"],
         sfx="A paper rustle as the strip lands.",
         music="Low tone.",
         captions="Below the strip: RULE 3: / NEVER LOOK THROUGH / THE PEEPHOLE. (red on 'peephole')",
         onscreen="Rule strip: '3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.', from B09's start to B10's end.",
         emphasis=["peephole"]),
    dict(part="FRIEND + PLAN", dur=3.09, voice="BRODY", laugh=True,
         source="beside it with a kitchen chair, frame left of S11",
         narration="That's not a peephole. That's a face.",
         lead=0.1, clips=[0.99, 0.70], tail=0.9, hold=0.0, whisper=False,
         first="S11", cuts=[], light="daylight",
         emotion="Rules-lawyering confidence: one finger up on 'peephole'; after 'face' he hops onto the chair and "
                 "leans his eye in toward its lens",
         action="S11: Brody under it with a kitchen chair, one finger raised on 'peephole'. On 'face' he steps up and "
                "leans his eye in toward its brass peephole, a finger's width off the brass, hands on the door frame. "
                "He never touches it (no contact between characters). The rule strip stays up.",
         location="Milo's bedroom doorway",
         camera="S11",
         shots=["S11"],
         sfx="A chair scrape, a small squeak as he steps up. Brody dry and close, placed where he stands (frame left).",
         music="The low tone dips under the gag.",
         captions="THAT'S NOT / A PEEPHOLE. / THAT'S A FACE. (green, yellow on 'face')",
         onscreen="The rule strip stays up. Name tag with an arrow beside Brody's head: 'BRODY - SURVIVAL SKILLS: STILL "
                  "0'.",
         emphasis=["face"]),
    dict(part="TEST: THE LOOK", dur=3.75, voice="NARRATOR",
         narration="Pitch black inside. Then the black blinks.",
         lead=0.5, clips=[1.21, 1.04], tail=0.6, hold=0.0, whisper=False,
         first="S11", continues=True, cuts=[("Pitch", "S12", "cut on 'Pitch' to S12, the POV")], light="daylight",
         emotion="Brody's eye a finger's width from the brass ring, perfectly still",
         action="S11 for 0.5 s (his eye at the lens, not touching), then cut on 'Pitch' to S12, the POV into its "
                "peephole: a round fisheye ring with everything inside it pitch black. On 'blinks' the black blinks: "
                "something closes across the glass and opens again (6 frames), and a faint brass rim catches the "
                "light (a blink is allowed while it is held).",
         location="Into its peephole",
         camera="S11 carries on from B10 for 0.5 s; cut on 'Pitch' to S12 (POV)",
         shots=["S11", "S12"],
         sfx="Room tone only under the lines. A dry brass tick on the blink.",
         music="The tone thins almost to nothing.",
         captions="PITCH BLACK / INSIDE. / THEN THE BLACK / BLINKS. (red on 'blinks')",
         onscreen="(none)",
         emphasis=["blinks"]),
    dict(part="RULE BROKEN", dur=3.01, voice="NARRATOR",
         narration="It looked back. Now it knows his face.",
         lead=0.1, clips=[0.81, 1.20], tail=0.5, hold=0.0, whisper=False,
         first="S13", cuts=[], light="daylight",
         emotion="Brody jerks back and topples off the chair onto his back",
         action="S13, low from the floor: Brody falls into frame on his back, and high above him its peephole head, "
                "frozen, faces down at him. The 'RULE 3: BROKEN' stamp slams center on 'back'.",
         location="The floor by Milo's bedroom door",
         camera="S13: low from the floor",
         shots=["S13"],
         sfx="A chair clatter and a body thud on the cut; the stamp's dry thud on 'back'.",
         music="Low tone.",
         captions="IT LOOKED BACK. / NOW IT KNOWS / HIS FACE. (red on 'back' and 'face')",
         onscreen="Stamp 'RULE 3: BROKEN' slams center on 'back' and shrinks into the corner tally: 'RULES BROKEN: 3'.",
         emphasis=["back", "face"]),
    dict(part="ESCALATION", dur=5.06, voice="NARRATOR", speakers=["NARRATOR", "BRODY", "NARRATOR"],
         sources={"BRODY": "on his back on the floor under it (S13)"},
         narration="Silence won't hide him. Then I'll just leave. It can find him anywhere.",
         lead=0.1, clips=[1.27, 0.91, 1.33], gaps=[0.6, 0.4], tail=0.45, hold=0.0, whisper=False,
         first="S13", continues=True, cuts=[("It", "S10", "cut on 'It' to S10")], light="daylight",
         emotion="Brody, on his back, clamps both hands over his mouth (Milo's move from Part 2), then lowers them and "
                 "says, flat, that he'll just leave",
         action="S13 carries on from B12: on 'Silence won't hide him.' Brody, on his back, clamps both hands over his "
                "mouth (Milo's move from Part 2). In the 0.6 s after 'him' he lowers his hands from his mouth, then, "
                "flat, still on his back: 'Then I'll just leave.' Cut on 'It' to S10: its peephole in daylight. On "
                "'anywhere' the brass lens blinks once (it can blink while held).",
         location="The floor, then its face",
         camera="S13 carries on; cut on 'It' to S10",
         shots=["S13", "S10"],
         sfx="A dry brass tick on the blink. Brody's line dry and close, read flat: no comic sound.",
         music="Low tone.",
         captions="SILENCE WON'T / HIDE HIM. (white) / THEN I'LL / JUST LEAVE. (green) / IT CAN FIND HIM / ANYWHERE. "
                  "(white, red on 'anywhere')",
         onscreen="(none)",
         emphasis=["anywhere"]),
    dict(part="TIME CUT", dur=9.57, voice="NARRATOR",
         speakers=["NARRATOR", "NARRATOR", "NARRATOR", "BRODY", "BRODY", "NARRATOR"],
         sources={"BRODY": "on the couch beside Milo, staring at the window (S14)"},
         narration="All day, the light holds it. Up all night. We sleep straight to sunset. Bro. The sun's going down. "
                   "When the light goes, it moves.",
         lead=0.2, clips=[1.41, 0.84, 1.42, 0.47, 1.01, 1.42], gaps=[0.4, 0.4, 0.7, 0.4, 0.4], tail=0.5, hold=0.0,
         whisper=False,
         first="S10", continues=True, cuts=[("Up", "S14", "cut on 'Up' to S14, the time-lapse"),
                                            ("When", "S05", "cut on 'When' to S05 at sunset")], light=None,
         emotion="After the whole night, both boys slump onto the couch and sleep sitting up, heads together. On "
                 "'sunset' both jolt awake; Brody stares at the window",
         action="S10 carries on from B13 for 'All day, the light holds it.': its peephole head in daylight, frozen (no "
                "blink). Cut on 'Up' to S14, a time-lapse from beside the TV, locked off: the boys drop onto the couch "
                "on 'Up all night' and are out cold by 'sleep', heads together, while daylight sweeps across the "
                "room. On the coffee table two phones, plugged into the wall, still black (no power). Behind the couch "
                "on the right wall, Brody's bedroom door stands open (never pointed at: the rewatch plant). The "
                "monster is out of frame. On 'sunset' the light goes orange and both boys jolt upright; 0.7 s after "
                "the line Brody, staring at the window, says flat: 'Bro. The sun's going down.' Cut on 'When' to S05 "
                "at sunset: its frozen fingers in a wide orange strip of sun; nothing moves. A 0.5 s hold on them "
                "after 'moves'.",
         location="Its face (daylight), the living room from day to sunset, its fingers at sunset",
         camera="S10 carries on; cut on 'Up' to S14: time-lapse wide from beside the TV, locked off; cut on 'When' to "
                "S05 at sunset",
         shots=["S10", "S14", "S05"],
         sfx="Daylight room tone under S10. A fast-forward whirr under the time-lapse from the cut on 'Up' that stops "
             "dead on 'sunset'. Brody's line dry and close, read flat: no comic sound. Under S05 a thin evening room "
             "tone.",
         music="A thin warm day tone that sours on 'sunset'; a low pulse starts under S05.",
         captions="ALL DAY, THE LIGHT / HOLDS IT. / UP ALL NIGHT. / WE SLEEP STRAIGHT / TO SUNSET. (white) / BRO. / "
                  "THE SUN'S GOING DOWN. (green) / WHEN THE LIGHT GOES, / IT MOVES. (white, red on 'moves')",
         onscreen="The corner clock spins '6:02 AM' to '5:57 PM' from the cut on 'Up', landing on 'sunset'.",
         emphasis=["moves"]),
    dict(part="ACTION 2", dur=11.05, voice="NARRATOR", speakers=["NARRATOR", "NARRATOR", "BRODY", "BRODY", "NARRATOR"],
         sources={"BRODY": "diving under the couch, then up beside his open bedroom door (S18)"},
         narration="Still no power. The flashlight has no batteries. I got it! Catch! Too late.",
         lead=0.7, clips=[1.02, 1.69, 0.64, 0.48, 0.68], gaps=[0.5, 1.99, 0.55, 1.58], tail=1.22, hold=1.0,
         hold_in="black", hold_min=1.0, whisper=False,
         first="S15", cuts=[(1.90, "S16", "S15 -> S16: the dead flashlight"),
                            (4.05, "S17", "S16 -> S17: the TV remote"),
                            (5.65, "S18", "S17 -> S18: Brody's dive and toss"),
                            (7.70, "S16", "S18 -> S16: the catch"),
                            (8.90, "S05", "S16 -> S05: the last strip of sun leaves its fingertips"),
                            (10.05, "BLACK", "one cut to black, 1.0 s")], light="sunset strip",
         emotion="Milo moves fast and exact; Brody dives full length; both read their lines flat",
         action="The same seven-part scramble, each part one cause and one result, now with short lines placed on "
                "the action (seconds into the beat; each line's clip from the voice track). (1) 0.00-1.90 s, S15: "
                "Milo slaps the wall switch beside his bedroom doorway (0.05), an arm's length from its frozen "
                "fingers, which sit in a narrowing orange strip of sun, and flicks it (0.60): nothing. 'Still no "
                "power.' 0.70-1.72, after the dead switch. (2) 1.90-4.05 s, S16: the old flashlight: click, nothing "
                "(1.90); Milo shakes it (about 2.25-2.90) and the battery door shows the slot is empty. 'The "
                "flashlight has no batteries.' 2.22-3.91, over the shake and the empty slot. (3) 4.05-5.65 s, S17: "
                "Milo cracks the TV remote open on the coffee table (about 4.15); two batteries pop out (4.27) and one "
                "rolls under the couch (about 4.35-5.25). No line. (4) 5.65-7.70 s, S18: Brody dives under the couch "
                "(5.65-6.55): 'I got it!' 5.90-6.54, on the dive; he pops up beside his own open bedroom door (about "
                "6.65) and tosses the battery (about 7.05-7.60): 'Catch!' 7.09-7.57, on the toss. (5) 7.70-8.90 s, "
                "S16: Milo catches it (about 7.75) and jams it in (about 8.00-8.50). No line. (6) 8.90-10.05 s, S05 "
                "at sunset: the last strip of orange sun slides off its fingertips (about 8.95-9.95): 'Too late.' "
                "9.15-9.83; the fingers don't move while lit. (7) 10.05-11.05 s: one cut to black, 1.0 s, no flicker, "
                "the red 'CREEEAK.' (no line). All the fast action is the boys'.",
         location="Living room at sunset",
         camera="S15, S16, S17, S18, S16, S05, black",
         shots=["S15", "S16", "S17", "S18", "S16", "S05"],
         sfx="A dead switch click; a dead flashlight click and the empty rattle; the remote's back snapping off; "
             "batteries pinging and one rolling; Brody's slide-sandal slap and dive thump; the catch; the battery "
             "clicking home (all kept off the words). On the black: one long door creak from the right of frame "
             "(Brody's side) and a small crack of wood. Brody's lines dry and close, read flat: no comic sound.",
         music="The pulse returns, faster, ducked under the lines, and cuts dead on the black.",
         captions="STILL NO POWER. / THE FLASHLIGHT / HAS NO BATTERIES. (white) / I GOT IT! / CATCH! (green) / TOO "
                  "LATE. (white, red on 'late'); sound caption CREEEAK. (red, right side) on the black",
         onscreen="Clock '5:58 PM' from the first frame. Sound caption 'CREEEAK.' (red, right side) on the black.",
         emphasis=["late"]),
    dict(part="TURN", dur=3.82, voice="NARRATOR",
         narration="In one second of dark, it switched doors.",
         lead=0.6, clips=[2.07], tail=1.15, hold=1.15, hold_in="tail", hold_min=1.0, whisper=False,
         first="S08", cuts=[], light="beam",
         emotion="Milo, behind the flashlight, stares at the empty doorway",
         action="CLICK on frame 1: the beam snaps on and lands on Milo's bedroom doorway, seen from the room: empty, "
                "just the open door and the dark room beyond. On 'doors' every sound cuts dead, then 1.15 s of total "
                "silence while the beam drifts right, off the empty doorway, up to the hard cut that opens B17.",
         location="Living room, dark, the beam only",
         camera="S08 (the reveal framing, now dark and empty in the beam)",
         shots=["S08"],
         sfx="The flashlight click on frame 1. Total digital silence after 'doors' (a 5-10 ms fade-out), at least "
             "1.0 s, to the scare peak on B17's first frame.",
         music="None.",
         captions="IN ONE SECOND / OF DARK, / IT SWITCHED DOORS. (red on 'doors')",
         onscreen="The clock flips '5:58 PM' to '5:59 PM' on the click.",
         emphasis=["doors"]),
    dict(part="CLIFFHANGER: THE PEAK", dur=8.99, voice="NARRATOR",
         narration="This time, he didn't say a word. It found him anyway. Light holds it. Shadows don't. If he turns, "
                   "his shadow hits its hand.",
         # story v3.1 (APPROVAL_LINE_CHANGES): the longer first sentence starts earlier in the hold after the peak, so
         # 'It found him anyway.' and every later clip keep their exact places: lead 0.95 -> 0.50 s, the gap after it
         # GAP as before, the beat 8.99 s as before. The hold is the house floor (0.5 s), not v3's 0.95 - 0.2.
         lead=0.50, clips=[1.62, 1.12, 0.89, 0.90, 1.96], tail=0.4, hold=0.50, hold_in="lead", hold_min=0.5,
         peak_at=0.0, whisper=False,
         first="S19", cuts=[("Light", "S19", "the S19 close (fix 6's tighter lens) from the gap before 'Light'")],
         light="beam",
         emotion="Brody stands frozen, front-on in the beam, both hands clamped over his mouth again (he clapped them "
                 "back on after the toss). He hasn't seen it",
         action="Frame 1, hard cut to S19 (wide) on the scare peak: the beam lands on Brody, front-on, and right "
                "behind him, stooped in his own open bedroom doorway, the monster, whole in the beam and frozen, its "
                "fingers an inch from the back of his head. High on Brody's door: a new brass peephole. A 0.5 s hold "
                "before the line (story v3.1; v3's was 0.95 s). 'This time, he didn't say a word. It found him "
                "anyway.' over the wide. In the gap before "
                "'Light', the cut to S19's close (fix 6's tighter 3D lens, not a crop): its lit fingers and the top "
                "edge of Brody's shadow on the wall, the gap between them readable at phone size. 'Light holds it.' "
                "over its lit fingers, 'Shadows don't.' over the edge of his shadow, then 'If he turns, his shadow "
                "hits its hand.' The staging those lines point at: the warm beam comes from Milo, off frame left, past "
                "Brody's head, and lights its fingers; the edge of Brody's own shadow lies a hair from its fingertips, "
                "visibly not on them, so turning his body would swing the shadow onto its hand. Nothing moves: it is "
                "lit.",
         location="Brody's bedroom door, on the living room's right wall (5:59 PM)",
         camera="S19 wide, static; from the gap before 'Light' the S19 close, static, to the beat's end",
         shots=["S19"],
         sfx="The scare peak on frame 1: a hard brass CLACK with sub-bass, the loudest sound in the episode. Then "
             "silence under the lines.",
         music="None.",
         captions="THIS TIME, / HE DIDN'T / SAY A WORD. / IT FOUND HIM / ANYWAY. / LIGHT HOLDS IT. / SHADOWS DON'T. "
                  "/ IF HE TURNS, / HIS SHADOW / HITS ITS HAND. (white, red on 'hand')",
         onscreen="The top label and the corner tally go off on this hard cut, frame 1 (approved by the creator at the "
                  "rough cut: nothing on its fingers in S19); only the corner clock '5:59 PM' stays, low on the dark "
                  "door in the S19 close.",
         emphasis=["hand"]),
    dict(part="CLIFFHANGER: DON'T TURN AROUND", dur=4.51, voice="MILO", speakers=["MILO", "MILO", "BRODY", "BRODY"],
         sources={"MILO": "behind the flashlight, off frame left of S19 (left of centre in S20)",
                  "BRODY": "front-on in the beam, his back to his own doorway (S19)"},
         narration="Brody. Don't turn around. Why? What's behind me?",
         lead=0.2, clips=[0.57, 1.01, 0.42, 0.81], tail=0.3, hold=0.0, whisper=False,
         first="S20", cuts=[("Don't", "S19", "cut on 'Don't' to S19")], light="beam",
         emotion="Milo holds the beam rock steady. Brody, hands still up at his mouth, doesn't move on 'Why?'; on "
                 "'behind' his head starts a quarter turn (his grin decal never changes)",
         action="S20: Milo behind the flashlight, the beam toward camera (a soft flare), framed left of centre. He says "
                "it out loud (no lip-sync: his mouth decal never moves). Cut on 'Don't' to S19 (wide): Brody, "
                "front-on in the beam, stays still through 'Don't turn around.' and his flat 'Why?' (no lip-sync). "
                "On 'behind' his head and shoulders begin a quarter turn toward his door; the edge of his shadow "
                "edges toward its fingers but never reaches them. The freeze (B19) comes right after 'me?' (0.3 s).",
         location="Living room, then Brody's door",
         camera="S20; cut on 'Don't' to S19 (wide)",
         shots=["S20", "S19"],
         sfx="Milo's lines placed where he stands (off frame left), dry, in the narrator's exact voice, speed and "
             "level, over silence. Brody's lines dry and close, read flat, over silence.",
         music="None.",
         captions="(OUT LOUD) tag, then \"BRODY. / DON'T TURN AROUND.\" (white in quote marks, red on 'around'); then "
                  "WHY? / WHAT'S BEHIND ME? (green, no tag)",
         onscreen="A small white italic tag '(OUT LOUD)' above Milo's caption (off for Brody's lines).",
         emphasis=["around"]),
    dict(part="FREEZE + CTA", dur=4.90, voice="NARRATOR", freeze=True,
         narration="Hit one thousand likes for part four. Before Brody turns to his door.",
         lead=0.5, clips=[1.93, 1.67], tail=0.4, hold=0.5, hold_in="lead", hold_min=0.5, whisper=False,
         first="S19", continues=True, cuts=[], light="beam",
         emotion="Frozen: Brody's head a quarter turned, its fingers an inch behind him, his shadow's edge a hair from "
                 "them",
         action="Freeze on S19's last frame with a red flash. The end card pops.",
         location="Brody's door (5:59 PM)",
         camera="S19 frozen (the freeze frame)",
         shots=["S19"],
         sfx="A 0.5 s freeze stinger (a dry hit with a short tail; its body and string stab brought up and driven so it "
             "reaches a phone speaker, still under the CLACK: approved by the creator at the rough cut), then the CTA "
             "over silence. On the loop, 'his door.' hands over to the hook's latch click.",
         music="Stinger only.",
         captions="HIT 1K LIKES / FOR PART 4. / BEFORE BRODY TURNS / TO HIS DOOR. (red on 'door')",
         onscreen="End card '1K LIKES = PART 4' pops on the freeze and stays to the end. A red marker circle around its "
                  "fingers: round its lowest fingertip, lit by a touch of the beam (approved by the creator at the rough "
                  "cut), taking in the edge of Brody's shadow a hair from it. Clock '5:59 PM'. The spoken captions go off "
                  "on the freeze (C5); the tally and the top label are already off (since the scare peak); only the CTA "
                  "captions, under the card.",
         emphasis=["door"]),
]

# The reference beat lengths for the step 2 "moved more than 0.3 s" report (not used to place anything). B01-B12, B16
# and B19: the outline's pre-measured lengths (story v2 as approved, OUTLINE.md section 4, before the two line
# changes), as before. B13, B14, B15, B17, B18: the story v3 plan (the approved lines at their voices' lengths, with
# the planned leads, gaps and tails; B15 laid out on its seven action parts).
OUTLINE_TARGETS = {"B01": 1.97, "B02": 3.33, "B03": 2.38, "B04": 2.74, "B05": 3.15, "B06": 6.50, "B07": 3.14,
                   "B08": 3.06, "B09": 2.71, "B10": 3.09, "B11": 3.75, "B12": 3.00, "B13": 5.06, "B14": 9.57,
                   "B15": 11.05, "B16": 3.77, "B17": 8.99, "B18": 4.51, "B19": 4.88}
OUTLINE_TARGETS_V2 = {"B13": 3.55, "B14": 4.08, "B15": 10.20, "B17": 4.09, "B18": 2.59}  # story v2's, for the record

# The two lines the creator added at v2's approval, exactly (build.py checks them). Kept verbatim; in story v3 the B14
# line is B14's 2nd and 3rd sentences and the B17 line (key 'B17_s3', v2's numbering) is B17's 5th, its last.
LOCKED_LINES = {
    "B14": "Up all night. We sleep straight to sunset.",
    "B17_s3": "If he turns, his shadow hits its hand.",
}

# Story v3's second half as the creator approved it ("Approved"): every sentence of B13-B18, word for word, with its
# speaker (build.py checks the beats against it).
APPROVED_V3 = {
    "B13": [("NARRATOR", "Silence won't hide him."), ("BRODY", "Then I'll just leave."),
            ("NARRATOR", "It can find him anywhere.")],
    "B14": [("NARRATOR", "All day, the light holds it."), ("NARRATOR", "Up all night."),
            ("NARRATOR", "We sleep straight to sunset."), ("BRODY", "Bro."), ("BRODY", "The sun's going down."),
            ("NARRATOR", "When the light goes, it moves.")],
    "B15": [("NARRATOR", "Still no power."), ("NARRATOR", "The flashlight has no batteries."), ("BRODY", "I got it!"),
            ("BRODY", "Catch!"), ("NARRATOR", "Too late.")],
    "B16": [("NARRATOR", "In one second of dark, it switched doors.")],
    "B17": [("NARRATOR", "He didn't say a word."), ("NARRATOR", "It found him anyway."), ("NARRATOR", "Light holds it."),
            ("NARRATOR", "Shadows don't."), ("NARRATOR", "If he turns, his shadow hits its hand.")],
    "B18": [("MILO", "Brody."), ("MILO", "Don't turn around."), ("BRODY", "Why?"), ("BRODY", "What's behind me?")],
}
# The lines as approved today: APPROVED_V3 with the creator's later line changes (APPROVAL_LINE_CHANGES) applied, each
# checked against the sentence it replaces (build.py checks the beats against this).
APPROVED_LINES = {bid: list(v) for bid, v in APPROVED_V3.items()}
for _c in APPROVAL_LINE_CHANGES:
    assert APPROVED_LINES[_c["beat"]][_c["sentence"] - 1] == (_c["speaker"], _c["was"]), _c
    APPROVED_LINES[_c["beat"]][_c["sentence"] - 1] = (_c["speaker"], _c["now"])
del _c

# ---------------------------------------------------------------- MONSTER SHOTS ("keep the rule")
# Every shot where any part of it is visible: (beat, setup, framing, light, what's visible, moves). light is one of
# 'dark' (the faint render fill, no in-world light), 'dawn', 'daylight', 'sunset strip', 'beam' (the warm old
# flashlight). moves is None (frozen or still), 'blink' (allowed while held), 'finger creep' or 'finger curl' (only
# in the dark, slowly). It never lunges, runs or chases; it never steps past a threshold; it never touches anyone.
MONSTER_SHOTS = [
    ("B01", "S02", "Low past Brody's shoulder, up into the doorway", "dark",
     "The stooped door-wide shape filling the doorway, head ducked under the frame; three fingers curling round the "
     "frame. No lit window in Milo's room", "finger curl"),
    ("B02", "S04", "Side-on two-shot, Brody small at left", "dark",
     "The stooped shape over Brody; the blazer and peephole don't read yet", None),
    ("B03", "S02", "As B01", "dark", "As B01", None),
    ("B04", "S05", "Close on the fingers, Brody's grin soft at frame right", "dark",
     "Three gray fingers, one joint too many, the blazer cuff", "finger creep"),
    ("B06", "S07", "Tracking Milo; the doorway's edge at frame left", "dark", "A slice of torso and blazer", None),
    ("B06", "S05", "As B04", "dark", "The fingers, an inch closer to Brody", "finger creep"),
    ("B07", "S08", "The reveal: the doorway from the living room, the whole figure, Brody small under its reach",
     "dawn", "Everything: the door-wide torso, the too-small navy blazer and tiny brass buttons, the long fingers an "
     "inch from Brody's face, the cylinder head with the brass peephole", None),
    ("B08", "S09", "Side-on wide, then the punch-in on the blazer", "daylight",
     "The whole figure, then the blazer sleeves and buttons", None),
    ("B09", "S10", "Extreme close-up of the head, the rule strip above", "daylight",
     "The blank putty-gray head, the brass peephole", None),
    ("B10", "S11", "Brody on the chair, his eye a finger's width off its lens", "daylight",
     "Its head, shoulders and one arm", None),
    ("B11", "S11", "As B10, 0.5 s", "daylight", "Its head, shoulders and one arm", None),
    ("B11", "S12", "POV into its peephole", "daylight", "Black inside; the blink and a faint brass rim", "blink"),
    ("B12", "S13", "Low from the floor, its head high above Brody", "daylight", "Head and torso from below", None),
    ("B13", "S13", "As B12", "daylight", "Head and torso from below", None),
    ("B13", "S10", "Extreme close-up of the head", "daylight", "The peephole; it blinks once on 'anywhere'", "blink"),
    ("B14", "S10", "As B13, carrying on through 'All day, the light holds it.'", "daylight",
     "The peephole head, frozen; no second blink", None),
    ("B14", "S05", "Close on its fingers at sunset (story v3)", "sunset strip",
     "Its frozen fingers and cuff in a wide orange strip of sun, for 'When the light goes, it moves.'; nothing moves",
     None),
    ("B15", "S15", "Milo at the switch, its fingers behind him", "sunset strip", "Fingers and cuff, in the strip",
     None),
    ("B15", "S05", "Close on the fingertips", "sunset strip",
     "Fingertips; the strip slides off them and the cut to black comes as it leaves (it moves only in the black, "
     "unseen)", None),
    ("B17", "S19", "Front-on: Brody in the beam, it stooped in his open doorway behind him", "beam",
     "The whole figure, frozen, fingers an inch from the back of Brody's head, the edge of Brody's shadow a hair from "
     "them; the new brass peephole high on Brody's door", None),
    ("B17", "S19", "The S19 close (fix 6's tighter lens), from the gap before 'Light'", "beam",
     "Its lit fingers and the top edge of Brody's shadow on the wall, the gap between them readable; frozen", None),
    ("B18", "S19", "As B17 wide; Brody's head starts a quarter turn on 'behind'", "beam",
     "As B17; the shadow's edge closer, never on its fingers", None),
    ("B19", "S19", "The freeze frame", "beam", "As B18, frozen", None),
]
MONSTER_NOTES = [
    "It is never seen moving in light (a blink is the one exception) and never lunges, runs or chases. In the dark its "
    "only on-screen motion is a slow creep or curl of the fingers (B01, B04, B06). All fast action is the boys'.",
    "From B07's light to B15's black it holds ONE frozen pose at Milo's door (every shot from B07 to B15, B14's S10 "
    "and sunset S05 included; the peephole blinks in B11 and B13 are the one exception); from B17 it holds ONE frozen "
    "pose at Brody's door. It changes doors only inside B15's 1.0 s of black. "
    "tools/storyboard/lib/ep03-guest-pose.js is the single source for its pose in every shot.",
    "It never touches anyone (both reaches stop an inch short), and nobody touches it: no limb brushes it in the B08 "
    "limbo, and Brody's eye stays a finger's width off its lens in B10-B11. At phone size an inch of 3D clearance reads "
    "as contact, so every near-miss needs a gap you can see in the frame.",
    "In every lit shot the light visibly falls on it, not only on Brody: whatever holds it has to be on it. Keep "
    "everyone's shadow off it, except the edge of Brody's shadow a hair from its fingers in S19 (B17-B19), which the "
    "story means.",
    "Its feet stay on the threshold; it never steps past it into the room. The step-3 blocking: a deep bend at the hips "
    "(about 1 rad) brings its head and shoulders out under the 7.2 door head (the look test: 10.27 tall, head top 9.41 "
    "even stooped).",
    "Its head is always the putty-gray toy cylinder with a small brass door peephole (dark glass, a small catchlight, "
    "never an emissive blue), its round top showing, never a box with a camera lens, never white. No mouth or teeth.",
]

# ---------------------------------------------------------------- PLANTS, PAYOFFS, COMMENT BAIT
PLANTS = [
    ("Part 2's freeze", "Part 2 B19-B20 -> B01", "The hand on the knob pays off: this time he opens it."),
    ("It's been using Milo's voice", "Part 2 -> B02-B03", "Why Brody calls it 'Milo' in the dark."),
    ("It takes whoever opens its door", "Bible rule 7 -> B04 -> B07 -> B17",
     "Said before it reaches. Light interrupts the take; the take isn't over (B17)."),
    ("Light holds it", "Part 2 -> B05-B07 -> B14 -> B15 -> B17-B19",
     "The sunrise freezes it, the sunset frees it, and the flashlight holds it at the freeze. Said out loud in story "
     "v3: \"All day, the light holds it.\" (B14) and \"Light holds it.\" (B17)."),
    ("In the dark it can move", "B01, B04, B06 -> B14 -> B17",
     "Its fingers creep only in the dark; \"When the light goes, it moves.\" (B14); so a shadow, which is dark, is the "
     "danger at the freeze: \"Shadows don't.\" (B17)."),
    ("The too-small jacket", "B08 -> Ep 7", "Brody's joke is the season's biggest clue (H.'s blazer). Never explained "
                                           "here."),
    ("Rule 3 strip", "B09-B10 -> B11-B12", "The strip's 'IT LOOKS BACK.' is what B12 says out loud: 'It looked back.'"),
    ("Peephole vs face", "B10 -> B11-B12", "The joke is exactly what the next scare uses."),
    ("Silence hides you", "Part 2 -> B13 -> B17",
     "Part 2's trick, broken on screen: Brody's hands are over his mouth when it finds him (\"This time, he didn't say "
     "a word. It found him anyway.\")."),
    ("It can find him anywhere", "B13 -> B17",
     "Brody's \"Then I'll just leave.\" is answered before he can try: running is no use, and it finds him at his own "
     "door."),
    ("Up all night", "Parts 1-2 -> B14", "Why they slept next to it straight to sunset (and \"All day, the light holds "
                                         "it.\": why it was safe to)."),
    ("Brody's open bedroom door", "B14 (in frame, never pointed at) -> B15 (Brody pops up beside it) -> B17",
     "The rewatch detail: the door it uses was open the whole time."),
    ("Dead phones on the coffee table", "B14 -> B15", "Why it's a flashlight on TV-remote batteries (\"The flashlight "
                                                      "has no batteries.\")."),
    ("A new peephole wherever it has been", "Bible rule 5 -> B15 (the crack of wood on the black) -> B17",
     "The brass peephole high on Brody's door shows where it went, the way Part 2's peepholes did."),
    ("Brody's shadow", "B17 -> B18-B19 -> Part 4",
     "The edge of his shadow a hair from its fingers: if he turns, it can move. He asks \"What's behind me?\" and "
     "starts to turn; the freeze holds on the moment before."),
    ("TV-remote batteries", "B15 -> Part 4", "How long will the beam last?"),
    ("5:59 AM / 5:59 PM", "Part 2's freeze -> B19", "Both freezes at 5:59, twelve hours apart."),
    ("Tally and name tag", "B02 'RULES BROKEN: 2' -> B12 '3'; B10 'SURVIVAL SKILLS: STILL 0'", "Bible 10.3-10.4."),
]

LAUGHS_NOTE = ("Three laughs, all before the dread (none after B10): B03 \"Bro. You got tall.\" (arms open for a hug, "
               "talking to the monster), B08 \"Bro. Your jacket's too small.\" (roasting a frozen monster's outfit, "
               "with the punch-in and a 'bwomp'; also the Ep 7 clue), B10 \"That's not a peephole. That's a face.\" "
               "(rules-lawyering, with the name tag; the next scare uses exactly this joke). Story v3 adds no laughs: "
               "Brody's seven new lines in B13-B18 (\"Then I'll just leave.\", \"Bro. The sun's going down.\", \"I got "
               "it!\", \"Catch!\", \"Why? What's behind me?\") are read flat in his one voice, with no comic sound, gag "
               "or punch-in after B10.")

COMMENT_BAIT = [
    "Brody's bedroom door was open the whole time. Did you see it?",
    "Is its peephole a peephole or a face? Did Brody break the rule?",
    "How long do TV-remote batteries last?",
    "Why is its jacket too small? Whose is it?",
    "Should Brody turn around? His shadow is a hair from its hand.",
    "\"What's behind me?\" Should Milo tell him?",
    "Both parts freeze at 5:59.",
    "Quotable lines: \"Bro. You got tall.\" / \"Bro. Your jacket's too small.\" / \"That's not a peephole. That's a "
    "face.\" / \"Pitch black inside. Then the black blinks.\" / \"Light holds it. Shadows don't.\" / \"If he turns, "
    "his shadow hits its hand.\" / \"What's behind me?\"",
]

# ---------------------------------------------------------------- CONNECT THE DOTS
# The full cause -> effect chain. Every link names the beat(s) where it is said or shown; build.py checks that each
# beat named here exists.
LOGIC_NOTES = [
    "(B01, Part 2's freeze): At 5:59 AM Brody opens Milo's bedroom door. It is standing right there in the doorway "
    "(Part 2: when Milo's phone died at 5:58, it switched to that door in the dark).",
    "(B02-B03): It has been using Milo's voice ('Brody. It's me. Open the door.' in Part 2), and it's pitch dark, so "
    "Brody thinks it's Milo: 'Bro. You got tall.'",
    "(B04): It takes whoever opens its door (rule 7). Brody opened it with no light on it, so it reaches for him, "
    "slowly. In the dark it can move.",
    "(B05): Light holds it, and sunrise is at six. But the living-room blinds are shut, so no light can get in.",
    "(B06): Milo runs for the window. The cord jams, so he rips the whole blind off the wall.",
    "(B07): Dawn floods in. Light holds it: it's frozen mid-reach, an inch from Brody's face.",
    "(B08): Frozen, it can't stop Brody ducking out from under its arm. (Its jacket is too small: a plant for Ep 7.)",
    "(B09-B10): Rule 3: never look through the peephole. Brody argues that its peephole isn't a peephole, it's a face, "
    "and looks into it.",
    "(B11-B12): Pitch black inside, then the black blinks: it looked back. Rule 3 broken. Now it knows his face.",
    "(B13): So Part 2's trick, staying silent, no longer hides Brody: 'Silence won't hide him.' Running won't either: "
    "Brody's 'Then I'll just leave.' is answered with 'It can find him anywhere.' So they stay.",
    "(B14): 'All day, the light holds it.': frozen in the daylight, it's safe to be near. They were 'Up all night', so "
    "'We sleep straight to sunset.', right next to it, with no time to get ready.",
    "(B14): Brody wakes: 'Bro. The sun's going down.' That's the danger: 'When the light goes, it moves.' Its fingers "
    "sit in the last wide strip of sun.",
    "(B15): 'Still no power.' (the dead switch), both phones died in Part 2 (dead on the coffee table in B14), and "
    "'The flashlight has no batteries.' So they rip the batteries out of the TV remote: 'I got it!' 'Catch!' The last "
    "strip of sun slides off its fingers before the flashlight is loaded: 'Too late.' One second of black.",
    "(B16): In that second it moved. Milo's doorway is empty: 'In one second of dark, it switched doors.' (rule 4).",
    "(B17): It went to the open door right behind Brody (a new peephole on his door shows it's been there). 'This "
    "time, he didn't say a word. It found him anyway.': it has his face (B12).",
    "(B17): 'Light holds it. Shadows don't.' The beam holds it, but the edge of Brody's own shadow lies a hair from "
    "its fingers, and a shadow is dark (B04, B14): 'If he turns, his shadow hits its hand.'",
    "(B18): So Milo, out loud, while the beam holds it: 'Brody. Don't turn around.' Brody hasn't seen it: 'Why? "
    "What's behind me?' On 'behind' his head starts to turn.",
    "(B19): Freeze right after 'me?', on Brody's head starting to turn, his shadow a hair from its hand.",
]

# The same chain in one line (SCRIPT.md section 2).
CHAIN_SHORT = (
    "Brody opens Milo's door and it's standing there -> it's been using Milo's voice, so in the dark Brody thinks it's "
    "Milo -> it takes whoever opens its door, so it reaches -> light holds it, but the blinds are shut -> Milo rips "
    "the blind off -> the sunrise freezes it an inch from Brody -> rule 3: never look through the peephole -> Brody "
    "says its peephole is a face, and looks -> it looks back and keeps his face -> now silence won't hide him, and "
    "leaving won't help: it can find him anywhere -> all day the light holds it, so after a night up they sleep "
    "straight to sunset -> the sun's going down, and when the light goes, it moves -> still no power, no phones, a "
    "flashlight with no batteries -> TV-remote batteries -> too late: the sun goes one second too soon -> in the dark "
    "it switches doors -> it's in Brody's open doorway, behind him: this time he didn't say a word, and it found him "
    "anyway -> "
    "light holds it, shadows don't: if he turns, his shadow hits its hand -> \"Brody. Don't turn around.\" -> \"Why? "
    "What's behind me?\" and he starts to turn"
)

# The questions a first-time viewer is likely to ask, and where the episode answers them (SCRIPT.md section 3).
VIEWER_QUESTIONS = [
    ("Who is the narrator? Is that Milo in the doorway?", "B02: \"That's not me.\" Milo is on the hall floor."),
    ("Why does Brody think it's Milo?", "B02: it's been using Milo's voice, and it's pitch dark."),
    ("Why does it reach for Brody?", "B04: it takes whoever opens its door, and Brody just opened it."),
    ("Why doesn't it just grab him?",
     "Shown, not said: its reach is a slow creep (B04, B06), because it never lunges or runs (bible rule 6), and Milo "
     "gets about 6.5 s."),
    ("In Part 2 it hid behind the closet's back wall. Why is it standing right in the doorway now?",
     "Not said in Part 3. It follows from Part 2's 'It only moves in the dark': Brody opened this door in the dark, "
     "the closet in the light."),
    ("Why the window?", "B05: light holds it, and sunrise is at six, but the blinds are shut."),
    ("Why doesn't Milo use a phone flashlight?",
     "Shown, not said: both phones died in Part 2, and B14 shows them dead on the coffee table."),
    ("Why does it stop an inch from his face?", "B07: it can't move in the light."),
    ("Why doesn't it go after Milo?",
     "Milo never opened its door, it can't move while lit, and Milo kept quiet in the dark (Part 2)."),
    ("What does 'It looks back' mean?", "B09-B12: Brody looks into its peephole, the black blinks, and it keeps his "
                                        "face."),
    ("Why does Brody look?", "B10: he argues it's a face, not a peephole, so the rule doesn't count."),
    ("What changed after he looked?", "B13: \"Silence won't hide him.\" and \"It can find him anywhere.\""),
    ("Why don't they just leave?", "B13: Brody says it, \"Then I'll just leave.\", and Milo answers: \"It can find him "
                                   "anywhere.\""),
    ("Why did they sleep next to it all day instead of getting ready?",
     "B14: \"All day, the light holds it. Up all night. We sleep straight to sunset.\" It was frozen in the daylight, "
     "and they hadn't slept."),
    ("Why is sunset the danger?", "B14: Brody: \"Bro. The sun's going down.\" Milo: \"When the light goes, it "
                                  "moves.\""),
    ("Why not turn on the lights?", "B15: \"Still no power.\" over the dead switch."),
    ("Why the TV remote? What's the scramble for?", "B15: \"The flashlight has no batteries.\" (and the phones are "
                                                    "dead, B14), so they take the remote's: \"I got it!\" \"Catch!\""),
    ("How did it get out of the doorway?", "B15: \"Too late.\" as the last sun leaves its fingers; B16: \"In one "
                                           "second of dark, it switched doors.\""),
    ("Why is it at Brody's door?",
     "B17: \"This time, he didn't say a word. It found him anyway.\" It has his face (B12: \"Now it knows his "
     "face.\"). His door was standing open (B14, B15), and a new peephole on it shows it's been there."),
    ("Why doesn't it take Brody right now?", "B17: \"Light holds it.\" The beam is on it."),
    ("Why 'Don't turn around'?",
     "B17: \"Light holds it. Shadows don't. If he turns, his shadow hits its hand.\" S19's close shows the edge of his "
     "shadow a hair from its fingers."),
    ("Why does Brody start to turn?", "B18: he hasn't seen it, so he asks: \"Why? What's behind me?\" His head starts "
                                      "to turn on 'behind'."),
    ("Milo said in Part 2 that if he talks, it finds him. Why does he talk now?",
     "Not said: the beam is on it (\"Light holds it.\", B17), so it can't move. What it costs him is Part 4's."),
    ("Why is its jacket too small?", "Not answered (the Ep 7 clue, comment bait)."),
    ("How long will the batteries last?", "Not answered (Part 4)."),
]

# Checked against the bible's monster rules (section 6) and the do-not-copy list (section 13).
CANON_CHECKS = [
    "Rule 1 (3:00 AM, knocks in threes): untouched; it has been inside since Part 1, and there are no knocks in this "
    "part (departure 7). Where it is between sunset and 3:00 AM is the Part 4 outline's to settle (bible writers' "
    "note).",
    "Rule 2 (keeps voices heard near a door): \"It's been using my voice.\" (B02) refers to Part 2's lines in Milo's "
    "voice. It doesn't speak in this part.",
    "Rule 3 (invited): since Part 1. Nothing new.",
    "Rule 4 (any door; one at a time; changes doors only in the dark; may stand in an open doorway; never steps past "
    "the threshold): Milo's bedroom door (B01, from Part 2) -> Brody's bedroom door (B15-B17, in the one second of "
    "black). Never at two doors at once.",
    "Rule 5 (its face is a peephole; looking lets it look back and keeps your face; a peephole appears where it has "
    "been): B11-B12, and the new peephole on Brody's door (B15, B17).",
    "Rule 6 (moves only in the dark; light holds it; it can still blink; a silent person is hidden unless it has their "
    "face; a shadow is dark): it moves only in the dark (B01, B04, B06, the black in B15), and only as a slow creep or "
    "curl of the fingers; it's frozen in every lit shot and only blinks (B11, B13). It never lunges, runs or chases. "
    "Story v3 says the rule out loud: \"All day, the light holds it.\" and \"When the light goes, it moves.\" (B14), "
    "\"Light holds it. Shadows don't.\" (B17, the rule's shadow clause, before \"If he turns, his shadow hits its "
    "hand.\"). The silent-person clause: \"Silence won't hide him.\" (B13) and \"This time, he didn't say a word. It "
    "found him anyway.\" (B17): it has his face.",
    "Speaking near it (rules 2 and 6): Brody's \"Then I'll just leave.\" (B13) and \"Bro. The sun's going down.\" "
    "(B14) are said in daylight while it is held; in B18 Milo and Brody both speak while the beam holds it, and it "
    "already has Brody's face. What Milo's voice costs him is Part 4's.",
    "'It can find him anywhere' (B13): rule 5's reach, in the dark, at any door in the home (the bible's writers' "
    "note: the Part 4 outline settles whether it reaches past the apartment). Brody's 'Then I'll just leave.' is "
    "answered, not tried.",
    "Rule 7 (takes whoever opens a door it is behind after 3 AM, unless light is on it; a take light interrupts isn't "
    "over): Brody opens Milo's door at 5:59 AM in the dark, so it reaches for him; the sunrise holds it before it can "
    "take him. Nobody is taken.",
    "Rule 8 (can't laugh): not used.",
    "What we're allowed to show (Ep 3 row): the whole figure frozen in light, several times; in the dark a dim shape "
    "and its fingers, slowly; its peephole face close up, blinking; one hand curling round a door frame; a peephole "
    "on a door. Never: a mouth or teeth, gore, it touching anyone, it moving while lit, it lunging, running or "
    "chasing. None appear.",
    "Do not copy: Slender Man (ours is broad, door-wide, a too-small navy blazer, putty-gray skin, a toy head with a "
    "peephole, always in a doorway; the warm beam keeps the head gray, never white). Lights Out (one cut to black and "
    "one light return that stays on, no flicker). Skibidi Toilet (the head is the toy cylinder with a small brass "
    "door peephole, never a box with a lens). Weeping Angels / SCP-173 (held by light, not by being watched: in B04 "
    "Brody looks straight at it and it moves anyway, because it's dark; 'Don't turn around' is about his shadow, not "
    "about keeping eyes on it). A Quiet Place (it finds people by what they say or by a face it has kept, never by "
    "noise; nobody says 'don't make a sound'). DOORS (no chase, no hiding spot, no eyes on walls; keep the lens dark "
    "and brass-ringed). Coraline (the peephole is a face, not a portal). No brand, logo or platform name.",
]

# ---------------------------------------------------------------- DEPARTURES (OUTLINE.md section 11; approved)
DEVIATIONS = [
    "A6, 'never show it whole in clear light': shown whole three times, at the creator's direction ('Show the monster "
    "in this part'). Always frozen.",
    "A6, 'it moves only in the dark, between shots': its fingers move on screen in the dark (B01, B04, B06), under the "
    "faint render fill, as a slow creep or curl only. It is never seen moving in light, and never lunges, runs or "
    "chases (the creator: 'keep the rule').",
    "A7, jokes: the first joke lands at about 5 s (A7: none in the first 10 s or so) and the last ends at about 37% "
    "(A7: about 69-72%). This follows the brief: 2-3 laughs before about 60%, nothing funny once the dread starts.",
    "A4 / bible section 4, Milo speaks in the scene (B18): the narrator's own render, placed where he stands, tagged "
    "'(OUT LOUD)', with no lip-sync (bible section 4 now allows it).",
    "A1 numbers and setups: about 86.7 s, 19 beats, 172 words, 20 setups, 35 timeline segments before the freeze. "
    "The runtime, beats and words follow the creator's direction, not A1's 56-59 s; the 20 setups follow bible "
    "section 3's action-episode limit. The action cuts (about 1.6 s) are faster than A1's 'every 2-3 s'.",
    "Story v3, runtime: about 86.7 s, over VIDEO_RULES' ~75 s guide (v2: 74.48 s). The creator approved it for this "
    "episode (\"Approved\", after asking for more dialogue and explaining in the second half). RUNTIME_MAX is 90 s.",
    "Story v3, B15: the scramble is no longer wordless (the bible's set pieces are 'wordless runs'): five short lines "
    "ride on its action, each placed on its part (B15's gaps), at the creator's request for explaining. B06 stays "
    "wordless. Every shot is still one cause and one result.",
    "Story v3, mixed speakers inside a beat (B13, B14, B15, B18): Brody answers inside the narrator's beats and after "
    "Milo's out-loud line. Each sentence is its own clip in its own speaker's one voice; the beat ids stay B01-B19.",
    "Story v3, Brody's lines: he speaks in 8 beats (v2: 4), seven new lines in the second half, all read flat in his "
    "one voice with no comic sound (A7's 'nothing funny once the dread starts' holds). His voice keeps its one "
    "placement (pan -0.2) on every line, also where S13 and S19 frame him right of centre.",
    "Story v3, the ending: the freeze comes right after Brody's 'What's behind me?' (v2: after Milo's 'Don't turn "
    "around.'), and his head starts the quarter turn on 'behind' (v2: on 'Don't'). The CTA is unchanged.",
    "Story v3, the soft targets the longer ending moves: the scare peak lands at about 79% (target 80-90%) and "
    "'doors' ends at about 78% (target 78-86%), because B17-B18 gained lines after them. The freeze stays at 94%.",
    "A3, the first seconds: the hook opens on a latch click and Brody's 'Milo?' (0.95 s), not the narrator within "
    "0.1 s, and it's a straight continuation, not a flash-forward (the same kind of departure as Part 2's).",
    "A3 / A6, the signature sound: no knock anywhere in this part. Frame 1's sound is the latch click, and the peak "
    "is the brass CLACK.",
    "A2, the beat map: no sound-only TEST beat; the two action beats stand in for it. The CTA runs about 4.9 s "
    "(A2: 4.0-4.5 s).",
    "Bible section 4, tense: 'It looked back.' and 'it switched doors' are past tense for things that just happened "
    "off screen; everything else is present tense.",
    "The bible's old Ep 3 lines aren't used ('Brody. You fell asleep during a monster.', '...Yeah. That's Milo.', the "
    "forty-nugget bet, 'Bro. Don't turn around.'); the bible's Ep 3 synopsis is replaced (applied).",
    "B16's tail takes the outline's 0.05 s at the head of B17 (the silence after 'doors' runs 1.15 s to the CLACK, as "
    "before), so B17 starts on its own cut: the hard cut to S19 is B17's first frame. No time moves.",
    "Story v3.1, B17's hold after the peak: 0.50 s before 'This time, he didn't say a word.' (v3: 0.95 s before 'He "
    "didn't say a word.'), more than the house rule's 0.2 s shrink, at the 0.5 s floor. The approved longer first "
    "sentence starts earlier in the hold so that 'It found him anyway.', every later line, the cuts and the runtime "
    "stay exactly where they were; the gap after it stays 0.40 s.",
    "Brody's 'eyes go wide' (the outline's B18 body cue) is dropped: his grin decal never changes (VIDEO_RULES A5). "
    "His head's quarter turn carries it.",
]

# ---------------------------------------------------------------- BIBLE CHANGES (approved; applied in commit 1aa82a0)
BIBLE_ADDITIONS = [
    "Section 6, 'What we're allowed to show': the Ep 3 row is the whole figure, frozen in light, several times; in "
    "the dark only a dim shape and its fingers, which may move slowly; its peephole face close up, blinking; one hand "
    "curling round a door frame; a peephole appearing on a door. Eps 4-8: whole only when frozen in light. Never: a "
    "mouth or teeth, gore, it touching anyone, it moving while lit, it lunging, running or chasing.",
    "Section 3: the monster is unseen in Eps 1-2 and shown whole from Ep 3, but only ever frozen in light.",
    "Section 6, rule 4: in the dark it can also stand in any open doorway; when someone opens its door it stands in "
    "the doorway and reaches for them, slowly; it never steps past the threshold.",
    "Section 6, rule 5: its face is a peephole too; look into it and it looks back and keeps your face, and from then "
    "on, in the dark, it can find you at any door, whether you speak or not.",
    "Section 6, rule 6: a silent person is hidden from it unless it has their face; it stays behind doors or in an "
    "open doorway. New: a shadow is dark, so anything of it that lies in someone's shadow can move (Ep 3: \"If he "
    "turns, his shadow hits its hand.\"). New, at the creator's direction ('keep the rule'): it is never seen moving "
    "while lit (a blink excepted), never lunges, runs or chases, and in the dark its only on-screen motion is a slow "
    "creep or curl of the fingers; fast action is always the people's.",
    "Section 6, rule 7: Ep 3's example, and a take that light interrupts isn't over.",
    "Writers' notes: daylight holds it like any light (sunset frees it); the power stays out through Ep 3's day; the "
    "3:00 AM knock and how far 'anywhere' reaches are for the Part 4 outline.",
    "The name (THE LATE GUEST) moves to Ep 7; Mom's text moves to Ep 5.",
    "Section 8: Ep 3's dawn, day and sunset; daylight through the west window and the old battery flashlight as light "
    "sources; from Ep 3 on, no blind, Brody's door open and a third peephole on Brody's door; in a lit shot keep "
    "everyone's shadow off it unless the story means it to move.",
    "Section 11: the new Ep 3 synopsis, with both approved lines (\"Up all night. We sleep straight to sunset.\" and "
    "\"If he turns, his shadow hits its hand.\"); Ep 4 picks up at 5:59 PM on Day 1 and the later night numbers move "
    "one earlier; the stakes line.",
    "Sections 1, 3 and 4: Eps 1-3 share Night 1 and the day after; action set pieces and up to 20 setups; Milo may "
    "speak out loud in the narrator's exact render, tagged (OUT LOUD), no lip-sync.",
    "Story v3 (applied with the v3 voices): section 11's Ep 3 synopsis carries the second half's new lines, and notes "
    "the about 86 s runtime as a creator-approved exception for this episode.",
    "Story v3.1 (applied with the re-voiced line): section 11's Ep 3 synopsis quotes B17's first sentence as the "
    "creator approved it, \"This time, he didn't say a word.\"",
]
