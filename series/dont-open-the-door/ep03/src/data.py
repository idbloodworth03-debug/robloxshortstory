# Single source of truth for Don't Open The Door, Part 3 ("It Looks Back").
# build.py turns this into beats.json, BEAT_SHEET.md, SCRIPT.md and narration.txt, and runs the checks for the
# creator's direction (production/VIDEO_RULES.md, "MY DIRECTION FROM PART 2 ON") plus the house checks that still
# apply. Never hand-edit those files: edit this one and rerun build.py.
#
# Story v2 ("It Looks Back", ep03/OUTLINE.md), approved by the creator with two line changes: "approved, keep the rule
# and add both lines" (APPROVAL below). Step 2 (audio first) is done: every sentence was rendered at its voice's one
# fixed speed, cleaned (VIDEO_RULES D3) and measured by tools/animatic/voice_lines.py with src/voices.py. The dur and
# clips below are those measured clips (audio/timing.json), each sentence its own clip, GAP seconds apart, with the
# scripted lead and tail silences. The outline's pre-measured targets are kept in OUTLINE_TARGETS (the reference for
# the "moved more than 0.3 s" report).

STORY_VERSION = 2
SERIES = "Don't Open The Door"
EPISODE = 3
TITLE = "It Looks Back"
RULE_NO = 3
RULE_TEXT = "NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK."
CLOCK = ("5:59 to 6:00 AM (the end of Night 1, straight on from Part 2's freeze), the day in one time-lapse, then "
         "sunset, 5:57 to 5:59 PM. Part 2 froze at 5:59 AM; Part 3 freezes at 5:59 PM.")
GAP = 0.4  # seconds of silence between two sentences of the same beat (each sentence is its own clip)
RUNTIME_MAX = 75.0

SUMMARY = (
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

# ---------------------------------------------------------------- THE CREATOR'S APPROVAL
# His exact reply to story v2 and what it settles (SCRIPT.md, "What the approval settles").
APPROVAL_REPLY = "approved, keep the rule and add both lines"
APPROVAL = [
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
]

# What the creator asked of Part 3 and of Part 2's first draft, and what Part 3 does (SCRIPT.md, "Your notes").
NOTES_RESPONSE = [
    ("\"Some real action.\" (Part 3)",
     "Two wordless action set pieces. B06 (6.5 s): Milo sprints out of the hall past the monster, the blind cord "
     "jams, he rips the whole blind off the wall. B15 (10.2 s): the dead switch, the empty flashlight, the TV remote "
     "cracked open, a battery rolling under the couch, Brody's dive, the catch, the last strip of sun. Each shot is "
     "one cause and one result. Brody's limbo out from under its arm (B08) and his fall off the chair (B12) are "
     "physical too. All of the fast action is the boys'."),
    ("\"Show the monster in this part.\"",
     "On screen from 0.5 s and shown whole and clear three times: frozen in the dawn light (B07), in daylight with a "
     "close-up of its peephole face (B08-B13), and in the flashlight beam behind Brody at the peak and the freeze "
     "(B17-B19). It is never seen moving in light, never touches anyone, and has no mouth or teeth."),
    ("\"The plot needs to thicken.\"",
     "Three things change for good. Rule 3 breaks: Brody looks into its face, so it keeps his face. Part 2's survival "
     "trick stops working: silence doesn't hide Brody any more. Sunrise isn't the end: daylight only holds it, and "
     "sunset sets it free. Part 4's questions: how long do TV-remote batteries last, and will Brody turn around?"),
    ("\"Speed up more.\"",
     "The speed is in the pictures, not the voices: about 33 timeline segments before the freeze (one every 2.1 s), "
     "16.7 s of wordless action cut about every 1.5 s. The narrator keeps his one speed."),
    ("\"Too all over the place.\" (Part 2)",
     "One line of events, each caused by the one before: Brody opens its door -> it reaches -> light stops it -> "
     "Brody looks into it -> it keeps his face -> the light leaves -> it finds him -> his own shadow is a hair from "
     "its hand. No side plots."),
    ("\"Moving too quickly.\" (Part 2)",
     "0.4 s after every sentence, and every scare gets a hold: the creeping fingers (B04), the silent first reveal "
     "(B07), 1.0 s of black (B15), the total silence after 'doors' (B16), the peak held before anyone speaks (B17) "
     "and the freeze."),
    ("\"Connect the dots.\" (Part 2)",
     "A 16-link cause-and-effect chain, every link said or shown and tied to its beat (section 2), and the viewer "
     "questions with the beat that answers each (section 3). The two thin links the independent check found are now "
     "said: why they slept to sunset (B14) and why Brody mustn't turn around (B17)."),
    ("\"The voices should stay the same the whole time.\" (Part 2)",
     "One Kokoro voice, one speed and one level per character for every line: the narrator am_adam at 1.09, Brody "
     "am_puck at 1.15 with exactly highpass=f=120,treble=g=3. Milo's one line in the scene (B18) is the narrator's "
     "exact render, set apart only by where he stands and an '(OUT LOUD)' tag. No whispers, pitch shifts, per-line "
     "speeds or emotion processing. The monster never speaks in this part."),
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
    "'5:57 PM' in the B14 time-lapse, landing on 'sunset'; '5:58 PM' from B15's first frame; flips to '5:59 PM' on "
    "B16's click and stays to the end.",
    "Top label 'DON'T OPEN THE DOOR - PART 3' (small, white, top safe zone) from the cut to S03 in B02 to the freeze.",
    "Corner tally 'RULES BROKEN: 2' (carried over from Part 2) from the cut to S03 in B02; the 'RULE 3: BROKEN' stamp "
    "slams center on 'back' in B12 and shrinks into it: 'RULES BROKEN: 3', on screen to the freeze, where it goes off "
    "with the top label and the spoken captions (C5).",
    "B09-B10: the rule 3 strip, held from B09's start to B10's end (pause-bait).",
    "B10: Brody's name tag with an arrow: 'BRODY - SURVIVAL SKILLS: STILL 0' (bible 10.4's sequence).",
    "Sound captions, red: 'RRRIP.' on the blind coming down (B06) and 'CREEEAK.' (right side) on the black (B15). "
    "Nothing else is captioned as a sound.",
    "B18: a small white italic tag '(OUT LOUD)' above Milo's caption.",
    "B19: a red flash on the freeze, a red marker circle around its fingers (taking in the edge of Brody's shadow a "
    "hair from them), and the end card '1K LIKES = PART 4', on from the freeze to the end.",
    "Caption colours: narrator white with one yellow or red key word; Brody green; Milo out loud white in quote marks "
    "under the '(OUT LOUD)' tag; sound captions red.",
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
    ("S05", "Close on its fingers: creeping toward Brody's grin in the dark (B04, B06); in the last orange strip of "
            "sunset (B15). One setup, two light states."),
    ("S06", "The living-room window on the left wall: the blinds shut in the dark (B05); Milo jams the cord and rips "
            "the blind off (B06); gray-gold dawn bursts in (B07)."),
    ("S07", "Tracking Milo as he sprints out of the hall mouth past the dark doorway, the shape's edge at frame left."),
    ("S08", "THE REVEAL: Milo's bedroom doorway from the living room, the monster whole in the dawn light (falling on "
            "it, not only on Brody), frozen mid-reach over Brody. Reused dark and empty in the flashlight beam (B16)."),
    ("S09", "Daylight, side-on wide: Brody limbos out under its arm (frame left of it after); snap punch-in on the "
            "blazer."),
    ("S10", "Extreme close-up of its head in daylight, the brass peephole, the rule strip above; it blinks (B13). The "
            "cylinder's round top shows (a slightly high or 3/4 camera): never a box with a lens."),
    ("S11", "Brody on a kitchen chair (frame left), his eye a finger's width off its lens, never touching; its head "
            "and shoulders in frame."),
    ("S12", "POV into its peephole: a round fisheye ring, pitch black; the black blinks. Mostly a 2D comp."),
    ("S13", "Low from the floor: Brody falls onto his back, its head high above him."),
    ("S14", "Time-lapse from beside the TV: the boys asleep on the couch, dead phones on the coffee table, Brody's "
            "bedroom door open on the right wall; the monster out of frame. Daylight to sunset."),
    ("S15", "Milo's hand on the wall switch beside his doorway, its frozen fingers in the narrowing orange strip "
            "behind. Cheat to note: the strip on its fingers (S15, S05) has to be angled for these shots (on the "
            "built set a low sun through the left-wall window runs toward Brody's door, not Milo's)."),
    ("S16", "The old flashlight in Milo's hands: the dead click and empty slot; the catch and the battery jammed "
            "home."),
    ("S17", "The coffee table: the TV remote cracked open, batteries popping, one rolling under the couch."),
    ("S18", "Brody dives under the couch and pops up beside his open bedroom door, tossing the battery."),
    ("S19", "THE PEAK: the beam on Brody, front-on, and the monster stooped in his open doorway behind him, fingers an "
            "inch from the back of his head, a new peephole high on his door. The warm beam (an old bulb, so its gray "
            "head never reads white) comes from Milo, off frame left, past Brody's head, and lights its fingers; the "
            "edge of Brody's own shadow lies a hair from its fingertips, visibly not on them, so turning his body "
            "would swing the shadow onto its hand ('If he turns, his shadow hits its hand.'). Brody's quarter head "
            "turn (B18) brings the edge closer but never onto them. It becomes the freeze."),
    ("S20", "Milo behind the flashlight, the beam toward camera, a soft flare; Milo framed left of centre (his voice "
            "sits left: where he stands relative to S19)."),
]

# ---------------------------------------------------------------- BEATS
# dur = seconds (measured at step 2: lead + clips + GAP between sentences + tail; a wordless beat is its shot list).
# voice: NARRATOR / BRODY / MILO, or None for a wordless action beat. part = the section (the outline's names, in the
# house beat map's order, VIDEO_RULES A2). whisper is False on every beat (the creator's direction).
# lead/tail = silence before the first and after the last sentence. clips = each sentence's measured clip length
# (audio/lines/B##_SPEAKER_s#.wav: the speech plus D3's 15 ms / 40 ms trim margins). gaps (optional) = the silence
# between each pair of sentences where a beat needs other than GAP (none in Part 3).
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
                  "cut to S03 and stay to the freeze. Clock '5:59 AM'.",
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
    dict(part="ESCALATION", dur=3.55, voice="NARRATOR",
         narration="Silence won't hide him. It can find him anywhere.",
         lead=0.1, clips=[1.27, 1.33], tail=0.45, hold=0.0, whisper=False,
         first="S13", continues=True, cuts=[("It", "S10", "cut on 'It' to S10")], light="daylight",
         emotion="Brody, on his back, clamps both hands over his mouth (Milo's move from Part 2)",
         action="S13: Brody clamps his hands over his mouth. Cut on 'It' to S10: its peephole in daylight. On "
                "'anywhere' the brass lens blinks once (it can blink while held).",
         location="The floor, then its face",
         camera="S13 carries on; cut on 'It' to S10",
         shots=["S13", "S10"],
         sfx="A dry brass tick on the blink.",
         music="Low tone.",
         captions="SILENCE WON'T / HIDE HIM. / IT CAN FIND HIM / ANYWHERE. (red on 'anywhere')",
         onscreen="(none)",
         emphasis=["anywhere"]),
    dict(part="TIME CUT", dur=4.26, voice="NARRATOR",
         narration="Up all night. We sleep straight to sunset.",
         lead=0.6, clips=[0.84, 1.42], tail=1.0, hold=0.0, whisper=False,
         first="S14", cuts=[], light=None,
         emotion="After the whole night, both boys slump onto the couch and sleep sitting up, heads together. On "
                 "'sunset' both jolt awake",
         action="S14, a time-lapse from beside the TV, locked off: the boys drop onto the couch on 'Up all night' and "
                "are out cold by 'sleep', heads together, while daylight sweeps across the room. On the coffee table "
                "two phones, plugged into the wall, still black (no power). Behind the couch on the right wall, "
                "Brody's bedroom door stands open (never pointed at: the rewatch plant). The monster is out of frame. "
                "On 'sunset' the light goes orange and both boys jolt upright.",
         location="Living room, day to sunset",
         camera="S14: time-lapse wide from beside the TV, locked off",
         shots=["S14"],
         sfx="A fast-forward whirr under the time-lapse that stops dead on 'sunset'.",
         music="A thin warm day tone that sours on 'sunset'.",
         captions="UP ALL NIGHT. / WE SLEEP STRAIGHT / TO SUNSET. (yellow on 'night', red on 'sunset')",
         onscreen="The corner clock spins '6:02 AM' to '5:57 PM', landing on 'sunset'.",
         emphasis=["night", "sunset"]),
    dict(part="ACTION 2", dur=10.20, voice=None,
         narration="",
         lead=0.0, clips=[], tail=0.0, hold=1.0, hold_in="black", hold_min=1.0, whisper=False,
         first="S15", cuts=[(1.50, "S16", "S15 -> S16: the dead flashlight"),
                            (3.10, "S17", "S16 -> S17: the TV remote"),
                            (4.80, "S18", "S17 -> S18: Brody's dive and toss"),
                            (7.00, "S16", "S18 -> S16: the catch"),
                            (8.20, "S05", "S16 -> S05: the last strip of sun leaves its fingertips"),
                            (9.20, "BLACK", "one cut to black, 1.0 s")], light="sunset strip",
         emotion="Milo moves fast and exact; Brody dives full length",
         action="Seven segments, each one cause and one result. (1) 0.00-1.50 s, S15: Milo slaps the wall switch beside "
                "his bedroom doorway, an arm's length from its frozen fingers, which sit in a narrowing orange strip "
                "of sun: nothing (no power). (2) 1.50-3.10 s, S16: the old flashlight: click, nothing; Milo shakes it "
                "and the battery slot is empty. (3) 3.10-4.80 s, S17: Milo cracks the TV remote open on the coffee "
                "table; two batteries pop out and one rolls under the couch. (4) 4.80-7.00 s, S18: Brody dives under "
                "the couch, pops up beside his own open bedroom door and tosses the battery. (5) 7.00-8.20 s, S16: "
                "Milo catches it and jams it in. (6) 8.20-9.20 s, S05 at sunset: the last strip of orange sun slides "
                "off its fingertips; they don't move while lit. (7) 9.20-10.20 s: one cut to black, 1.0 s, no "
                "flicker. All the fast action is the boys'.",
         location="Living room at sunset",
         camera="S15, S16, S17, S18, S16, S05, black",
         shots=["S15", "S16", "S17", "S18", "S16", "S05"],
         sfx="A dead switch click; a dead flashlight click and the empty rattle; the remote's back snapping off; "
             "batteries pinging and one rolling; Brody's slide-sandal slap and dive thump; the catch; the battery "
             "clicking home. On the black: one long door creak from the right of frame (Brody's side) and a small "
             "crack of wood.",
         music="The pulse returns, faster, and cuts dead on the black.",
         captions="Sound caption CREEEAK. (red, right side) on the black only",
         onscreen="Clock '5:58 PM' from the first frame. Sound caption 'CREEEAK.' (red, right side) on the black.",
         emphasis=[]),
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
    dict(part="CLIFFHANGER: THE PEAK", dur=6.40, voice="NARRATOR",
         narration="He didn't say a word. It found him anyway. If he turns, his shadow hits its hand.",
         lead=0.95, clips=[1.17, 1.12, 1.96], tail=0.4, hold=0.95, hold_in="lead", hold_min=0.75, peak_at=0.0,
         whisper=False,
         first="S19", cuts=[], light="beam",
         emotion="Brody stands frozen, front-on in the beam, both hands clamped over his mouth again (he clapped them "
                 "back on after the toss). He hasn't seen it",
         action="Frame 1, hard cut to S19 on the scare peak: the beam lands on Brody, front-on, and right behind him, "
                "stooped in his own open bedroom doorway, the monster, whole in the beam and frozen, its fingers an "
                "inch from the back of his head. High on Brody's door: a new brass peephole. A 0.95 s hold before the "
                "line. The shadow staging, which 'If he turns, his shadow hits its hand.' points at: the warm beam "
                "comes from Milo, off frame left, past Brody's head, and lights its fingers; the edge of Brody's own "
                "shadow lies a hair from its fingertips, visibly not on them (a gap you can see at phone size), so "
                "turning his body would swing the shadow onto its hand. Nothing moves: it is lit.",
         location="Brody's bedroom door, on the living room's right wall (5:59 PM)",
         camera="S19, static",
         shots=["S19"],
         sfx="The scare peak on frame 1: a hard brass CLACK with sub-bass, the loudest sound in the episode. Then "
             "silence under the lines.",
         music="None.",
         captions="HE DIDN'T / SAY A WORD. / IT FOUND HIM / ANYWAY. / IF HE TURNS, / HIS SHADOW / HITS ITS HAND. "
                  "(red on 'anyway' and 'hand')",
         onscreen="(none)",
         emphasis=["anyway", "hand"]),
    dict(part="CLIFFHANGER: DON'T TURN AROUND", dur=2.58, voice="MILO",
         source="behind the flashlight, off frame left of S19 (left of centre in S20)",
         narration="Brody. Don't turn around.",
         lead=0.2, clips=[0.57, 1.01], tail=0.4, hold=0.0, whisper=False,
         first="S20", cuts=[("Don't", "S19", "cut on 'Don't' to S19")], light="beam",
         emotion="Milo holds the beam rock steady. Brody's head starts a quarter turn (his grin decal never changes)",
         action="S20: Milo behind the flashlight, the beam toward camera (a soft flare), framed left of centre. He says "
                "it out loud (no lip-sync: his mouth decal never moves). Cut on 'Don't' to S19: Brody's head begins a "
                "quarter turn toward his door; the edge of his shadow edges toward its fingers but never reaches them.",
         location="Living room, then Brody's door",
         camera="S20; cut on 'Don't' to S19",
         shots=["S20", "S19"],
         sfx="Milo's line placed where he stands (off frame left), dry, in the narrator's exact voice, speed and level, "
             "over silence.",
         music="None.",
         captions="(OUT LOUD) tag, then \"BRODY. / DON'T TURN AROUND.\" (white in quote marks, red on 'around')",
         onscreen="A small white italic tag '(OUT LOUD)' above Milo's caption.",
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
         sfx="A 0.5 s freeze stinger (a dry hit with a short tail), then the CTA over silence. On the loop, 'his door.' "
             "hands over to the hook's latch click.",
         music="Stinger only.",
         captions="HIT 1K LIKES / FOR PART 4. / BEFORE BRODY TURNS / TO HIS DOOR. (red on 'door')",
         onscreen="End card '1K LIKES = PART 4' pops on the freeze and stays to the end. A red marker circle around its "
                  "fingers (taking in the edge of Brody's shadow a hair from them). Clock '5:59 PM'. The tally, the top "
                  "label and the spoken captions go off on the freeze (C5); only the CTA captions, under the card.",
         emphasis=["door"]),
]

# The outline's pre-measured beat lengths (story v2 as approved, OUTLINE.md section 4, before the two line changes):
# the reference for the step 2 "moved more than 0.3 s" report. Not used to place anything.
OUTLINE_TARGETS = {"B01": 1.97, "B02": 3.33, "B03": 2.38, "B04": 2.74, "B05": 3.15, "B06": 6.50, "B07": 3.14,
                   "B08": 3.06, "B09": 2.71, "B10": 3.09, "B11": 3.75, "B12": 3.00, "B13": 3.55, "B14": 4.08,
                   "B15": 10.20, "B16": 3.77, "B17": 4.09, "B18": 2.59, "B19": 4.88}

# The two lines the creator added at approval, exactly (build.py checks them).
LOCKED_LINES = {
    "B14": "Up all night. We sleep straight to sunset.",
    "B17_s3": "If he turns, his shadow hits its hand.",
}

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
    ("B15", "S15", "Milo at the switch, its fingers behind him", "sunset strip", "Fingers and cuff, in the strip",
     None),
    ("B15", "S05", "Close on the fingertips", "sunset strip",
     "Fingertips; the strip slides off them and the cut to black comes as it leaves (it moves only in the black, "
     "unseen)", None),
    ("B17", "S19", "Front-on: Brody in the beam, it stooped in his open doorway behind him", "beam",
     "The whole figure, frozen, fingers an inch from the back of Brody's head, the edge of Brody's shadow a hair from "
     "them; the new brass peephole high on Brody's door", None),
    ("B18", "S19", "As B17, Brody's head starting a quarter turn", "beam",
     "As B17; the shadow's edge closer, never on its fingers", None),
    ("B19", "S19", "The freeze frame", "beam", "As B18, frozen", None),
]
MONSTER_NOTES = [
    "It is never seen moving in light (a blink is the one exception) and never lunges, runs or chases. In the dark its "
    "only on-screen motion is a slow creep or curl of the fingers (B01, B04, B06). All fast action is the boys'.",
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
    ("Light holds it", "Part 2 -> B05-B07 -> B15 -> B17-B19",
     "The sunrise freezes it, the sunset frees it, and the flashlight holds it at the freeze."),
    ("In the dark it can move", "B01, B04, B06 -> B17",
     "Its fingers creep only in the dark; so a shadow, which is dark, is the danger at the freeze."),
    ("The too-small jacket", "B08 -> Ep 7", "Brody's joke is the season's biggest clue (H.'s blazer). Never explained "
                                           "here."),
    ("Rule 3 strip", "B09-B10 -> B11-B12", "The strip's 'IT LOOKS BACK.' is what B12 says out loud: 'It looked back.'"),
    ("Peephole vs face", "B10 -> B11-B12", "The joke is exactly what the next scare uses."),
    ("Silence hides you", "Part 2 -> B13 -> B17",
     "Part 2's trick, broken on screen: Brody's hands are over his mouth when it finds him."),
    ("Up all night", "Parts 1-2 -> B14", "Why they slept next to it straight to sunset."),
    ("Brody's open bedroom door", "B14 (in frame, never pointed at) -> B15 (Brody pops up beside it) -> B17",
     "The rewatch detail: the door it uses was open the whole time."),
    ("Dead phones on the coffee table", "B14 -> B15", "Why it's a flashlight on TV-remote batteries."),
    ("A new peephole wherever it has been", "Bible rule 5 -> B15 (the crack of wood on the black) -> B17",
     "The brass peephole high on Brody's door shows where it went, the way Part 2's peepholes did."),
    ("Brody's shadow", "B17 -> B18-B19 -> Part 4",
     "The edge of his shadow a hair from its fingers: if he turns, it can move. The freeze holds on the moment before."),
    ("TV-remote batteries", "B15 -> Part 4", "How long will the beam last?"),
    ("5:59 AM / 5:59 PM", "Part 2's freeze -> B19", "Both freezes at 5:59, twelve hours apart."),
    ("Tally and name tag", "B02 'RULES BROKEN: 2' -> B12 '3'; B10 'SURVIVAL SKILLS: STILL 0'", "Bible 10.3-10.4."),
]

LAUGHS_NOTE = ("Three laughs, all before the dread (none after B10): B03 \"Bro. You got tall.\" (arms open for a hug, "
               "talking to the monster), B08 \"Bro. Your jacket's too small.\" (roasting a frozen monster's outfit, "
               "with the punch-in and a 'bwomp'; also the Ep 7 clue), B10 \"That's not a peephole. That's a face.\" "
               "(rules-lawyering, with the name tag; the next scare uses exactly this joke).")

COMMENT_BAIT = [
    "Brody's bedroom door was open the whole time. Did you see it?",
    "Is its peephole a peephole or a face? Did Brody break the rule?",
    "How long do TV-remote batteries last?",
    "Why is its jacket too small? Whose is it?",
    "Should Brody turn around? His shadow is a hair from its hand.",
    "Both parts freeze at 5:59.",
    "Quotable lines: \"Bro. You got tall.\" / \"Bro. Your jacket's too small.\" / \"That's not a peephole. That's a "
    "face.\" / \"Pitch black inside. Then the black blinks.\" / \"If he turns, his shadow hits its hand.\"",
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
    "(B13): So Part 2's trick, staying silent, no longer hides Brody. It can find him anywhere.",
    "(B14): They were up all night, so both boys sleep in the daylight, where it's held, straight to sunset, with no "
    "time to get ready.",
    "(B15): The power is still out (the dead switch) and both phones died in Part 2, so the old flashlight is their "
    "only light, and it's empty. They take the TV remote's batteries. The last strip of sun slides off its fingers "
    "before the flashlight is ready: one second of black.",
    "(B16): In that second it moved. Milo's doorway is empty. In the dark it switches doors (rule 4).",
    "(B17): It went to the open door right behind Brody (a new peephole on his door shows it's been there). He said "
    "nothing, but it has his face, so it found him anyway.",
    "(B17): The beam holds it, but the edge of Brody's own shadow lies a hair from its fingers. A shadow is dark, and "
    "in the dark it can move (B04, B07): if he turns, his shadow hits its hand.",
    "(B18-B19): So Milo, out loud, while the beam holds it: 'Brody. Don't turn around.' Freeze on Brody's head "
    "starting to turn.",
]

# The same chain in one line (SCRIPT.md section 2).
CHAIN_SHORT = (
    "Brody opens Milo's door and it's standing there -> it's been using Milo's voice, so in the dark Brody thinks it's "
    "Milo -> it takes whoever opens its door, so it reaches -> light holds it, but the blinds are shut -> Milo rips "
    "the blind off -> the sunrise freezes it an inch from Brody -> rule 3: never look through the peephole -> Brody "
    "says its peephole is a face, and looks -> it looks back and keeps his face -> now silence won't hide him -> up "
    "all night, they sleep straight to sunset -> no power, no phones, an empty flashlight -> TV-remote batteries -> "
    "the sun goes one second too soon -> in the dark it switches doors -> it's in Brody's open doorway, behind him -> "
    "the beam holds it, but his shadow is a hair from its hand: if he turns, it can move -> \"Brody. Don't turn "
    "around.\""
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
    ("Why doesn't Milo use a phone flashlight?", "Both phones died in Part 2; B14 shows them dead on the coffee table."),
    ("Why does it stop an inch from his face?", "B07: it can't move in the light."),
    ("Why doesn't it go after Milo?",
     "Milo never opened its door, it can't move while lit, and Milo kept quiet in the dark (Part 2)."),
    ("What does 'It looks back' mean?", "B09-B12: Brody looks into its peephole, the black blinks, and it keeps his "
                                        "face."),
    ("Why does Brody look?", "B10: he argues it's a face, not a peephole, so the rule doesn't count."),
    ("What changed after he looked?", "B13: silence won't hide him any more; it can find him anywhere."),
    ("Why don't they just leave?", "B13: it can find him anywhere."),
    ("Why did they sleep next to it all day instead of getting ready?",
     "B14: \"Up all night. We sleep straight to sunset.\" They hadn't slept, and it was held in the daylight."),
    ("Why not turn on the lights?", "B15: the switch is dead (the power is still out)."),
    ("Why the TV remote?", "B15: the flashlight is empty and the phones are dead."),
    ("How did it get out of the doorway?", "B15-B16: the last sun leaves it, and in one second of dark it switches "
                                           "doors."),
    ("Why is it at Brody's door?",
     "B17: it has his face, so it found him without a word. His door was standing open (B14, B15), and a new peephole "
     "on it shows it's been there."),
    ("Why doesn't it take Brody right now?", "The beam is on it, so it's held (B07's rule)."),
    ("Why 'Don't turn around'?",
     "B17: \"If he turns, his shadow hits its hand.\" A shadow is dark, and in the dark it can move (B04, B07). S19 "
     "shows the edge of his shadow a hair from its fingers."),
    ("Milo said in Part 2 that if he talks, it finds him. Why does he talk now?",
     "Not said: the beam is on it, so it can't move (B07). What it costs him is Part 4's."),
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
    "B17's shadow line is the rule's shadow clause.",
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
    "A7, jokes: the first joke lands at about 5 s (A7: none in the first 10 s or so) and the last at about 40-45% "
    "(A7: about 69-72%). This follows the brief: 2-3 laughs before about 60%, nothing funny once the dread starts.",
    "A4 / bible section 4, Milo speaks in the scene (B18): the narrator's own render, placed where he stands, tagged "
    "'(OUT LOUD)', with no lip-sync (bible section 4 now allows it).",
    "A1 numbers and setups: about 75 s, 19 beats, 126 words, 20 setups, about 33 timeline segments before the freeze. "
    "The runtime, beats and words follow the creator's direction, not A1's 56-59 s; the 20 setups follow bible "
    "section 3's action-episode limit. The action cuts (about 1.5 s) are faster than A1's 'every 2-3 s'.",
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
]
