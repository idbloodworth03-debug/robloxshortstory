# Single source of truth for Don't Open The Door, Part 2 ("Your Own Voice").
# build.py turns this into beats.json, BEAT_SHEET.md, SCRIPT.md and narration.txt, and runs the
# house-rule checks (production/VIDEO_RULES.md, Part S and Part A). Never hand-edit those files:
# edit this one and rerun build.py.
#
# Step 1 status: script and beat sheet, waiting for story approval. Start-End times and audio
# durations are TARGETS until step 2 (audio first) measures the rendered lines.
# Revision 2: fixes from the bible/continuity review and the house-rules/quality review.

SERIES = "Don't Open The Door"
EPISODE = 2
TITLE = "Your Own Voice"
RULE_NO = 4
RULE_TEXT = "IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER."
CLOCK = "Night 1, continued: about 3:01-3:05 AM, straight on from Part 1's freeze"

SUMMARY = (
    "Straight on from Part 1's freeze. The glint between the closet slats blinks shut, and Brody opens the closet: just "
    "coats, and a brass peephole in the back wall that wasn't there before. Rule four: if you hear your own voice, don't "
    "answer. My roommate Brody frisks the coats for his delivery driver. The back wall knocks three times, the peephole "
    "blinks, and Milo's own voice says \"Milo. It's me. Your turn.\" Milo doesn't answer; Brody answers for him (rule "
    "four, broken on Milo's behalf). The voice tries Brody, three long gray fingers appear by his head, and the boys slam "
    "the closet and barricade it with the couch (and one throw blanket). Then, from right behind Milo's head, the closet "
    "rehearses his voice for someone else: \"Mom? It's me. Open the door.\" She's four hours away. Probably fine. Milo "
    "calls her anyway. She picks up, sleepy: \"Sweetie? I dropped you off six hours ago,\" and the closet says it with "
    "her, word for word, in the same second. Dead silence. Through the phone: KNOCK... KNOCK... ......KNOCK. \"Hold on. "
    "Someone's at my door.\" The closet doesn't say that one. Milo snaps the phone up to shout her name, one second too "
    "late: \"And it'll sound exactly like me.\" Freeze. CTA."
)

# ---------------------------------------------------------------- LIKE GOAL + CTA ALTERNATES
# Set the real goal from Part 1's first-48-hour likes (SERIES_BIBLE.md section 12) before rendering.
LIKE_GOAL = 1000
CTA_ALTERNATES = [  # first row must equal the CTA beat's narration
    ("1,000 (default)", "Hit one thousand likes for part three. Before my mom opens her door.", "1K LIKES = PART 3"),
    ("500", "Hit five hundred likes for part three. Before my mom opens her door.", "500 LIKES = PART 3"),
    ("250", "Hit two hundred fifty likes for part three. Before Mom opens her door.", "250 LIKES = PART 3"),
    ("2,500", "Hit twenty-five hundred likes for part three. Before Mom opens her door.", "2.5K LIKES = PART 3"),
]

# ---------------------------------------------------------------- VOICE CAST (plan; rendered at step 2)
VOICE_CAST = [
    dict(voice="NARRATOR", who="Milo, first person (voice F)",
         plan="Kokoro am_adam, base speed 1.09. Locked for the series; never re-voiced.",
         mix="Dry, the loudest steady element."),
    dict(voice="BRODY", who="Brody's own voice",
         plan="Kokoro am_puck, base speed 1.15, 'bright' treatment (as in Part 1).",
         mix="Dry, close, a little brighter than the narrator. B22 is a loud whisper."),
    dict(voice="DOOR-MILO", who="NEW. The Late Guest wearing Milo's own voice from behind the closet's back wall",
         plan="Kokoro am_adam (the narrator's own voice, so the viewer hears the storyteller coming out of the wall), "
              "speed 1.0 so it lands about 2.9-3.0 w/s, too slow and too even next to the narrator.",
         mix="Pitch -2 semitones, muffled through plaster and coats (darker than Part 1's door voices), short closet reverb. "
             "Purple jitter captions. B09 and B12."),
    dict(voice="INSIDE-MILO", who="NEW. The same copy of Milo's voice once it is in the closet right behind him",
         plan="Kokoro am_adam at 0.9 (the house rule for a close threat voice), whispered: the slowest voice in the episode.",
         mix="Part 1's INSIDE treatment: no muffle and no reverb, dry, centered and close, 2 semitones down. Red italic "
             "captions at 90%, no jitter. B17 only. Muffled-in-the-wall to dry-behind-your-head is the escalation."),
    dict(voice="PHONE-MOM", who="NEW. Mom's real voice on the phone",
         plan="Kokoro af_heart (the voice Part 1's DOOR-MOM and INSIDE-MOM borrowed), natural speed (about 3.1-3.2 w/s, "
              "NOT slowed: the real one sounds normal), sleepy and warm.",
         mix="Phone speaker: band-pass about 300-3400 Hz, light compression, a little line hiss, from the phone between "
             "the boys, slightly off-center. Phone-blue italic captions (see deviation 6)."),
    dict(voice="INSIDE-MOM (sync)", who="The Late Guest saying Mom's words with her, in the same second",
         plan="The SAME rendered clip as B23's PHONE-MOM line, sample-aligned, so the sync is perfect.",
         mix="Part 1's INSIDE treatment (dry, centered, close, 1 semitone down), right behind the boys' heads and a little "
             "LOUDER than the phone, so the double is unmistakable. B23 only."),
]

# ---------------------------------------------------------------- RULES OVERLAY (same note as Part 1)
RULES_OVERLAY = [
    "1. NEVER OPEN THE DOOR AFTER 3 AM. NO MATTER WHO.",
    "2. IF IT KNOCKS 3 TIMES, NEVER ANSWER. ANSWERING LETS IT IN.",
    "3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.",
    "4. IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER.",
    "5. COUNT EVERYONE BEFORE BED. ONE EXTRA? DON'T SAY IT.",
    "6. NO DELIVERIES AFTER MIDNIGHT. IT LEARNS THE DRIVER'S VOICE.",
    "7. NEVER LET IT HEAR YOU LAUGH.",
    "8. IF THE KNOCKING STOPS-            [torn edge]",
]

# ---------------------------------------------------------------- TENTATIVE SHOT PLAN (locked at step 3)
# One camera setup each. Reused setups and snap punch-ins count as cuts, not new shots.
SHOT_PLAN = [
    ("S01", "Extreme close-up: the small brass peephole in the closet's back wall between two coat sleeves, in Milo's flashlight beam; very slow push-in. Flash-forward in B01, the same take for real in B09."),
    ("S02", "Close-up: Milo at the open closet, lit from below by his phone flashlight; static (a reaction shot)."),
    ("S03", "Medium from behind Milo's shoulder into the closet, opening on Part 1's last composition (glint between the slats); after the door swings open, a slow push-in (about 10%) toward the back wall so the peephole reads."),
    ("S04", "Cheated insert: the fridge note lit by the beam from off-screen, never in one wide with the closet; static (plus a snap punch-in)."),
    ("S05", "Medium from the hallway at an angle: Brody frisking the coats."),
    ("S06", "Medium close-up on Brody from the closet's left edge, hands cupped, yelling into the coats; static."),
    ("S07", "The back wall's point of view, out through a gap in the coats at Brody; wide lens, slight fisheye, locked off."),
    ("S08", "Two-shot at the closet from the front-door side: Brody and Milo; static (plus a snap punch-in on 'nuggets')."),
    ("S09", "Close-up on the closet door frame's inside edge, the back of Brody's beanie at frame left: three long gray fingers."),
    ("S10", "Wide from the living room into the hallway: the closet shut, the couch turned lengthwise and pinning it (plus a snap punch-in)."),
    ("S11", "Medium on Milo sitting on the barricade couch, the closet slats filling the background."),
    ("S12", "Close-up on Milo on the couch, phone glow under his face; static."),
    ("S13", "Insert, extreme close-up: the phone in Milo's hand, thumb on MOM; static (tracked overlay)."),
    ("S14", "Medium-wide two-shot from the coat-hook wall: both boys on the couch, backs to the slats, phone on speaker between them; static."),
    ("S15", "Medium close-up on Brody leaning in to whisper; static."),
    ("S16", "Close-up on Milo with the dark slats right behind him; static, pitched about 1.7 degrees so the phone sits above y 700 after the freeze punch-in. The final shot (it becomes the freeze)."),
    ("S17", "Extreme close-up: the phone in Milo's hand, call timer running; static (tracked overlay)."),
]

# ---------------------------------------------------------------- BEATS
# dur = target seconds. voice: NARRATOR / BRODY / DOOR-MILO / INSIDE-MILO / PHONE-MOM / None (sound-only beat).
# part = the house beat-map section (VIDEO_RULES A2). whisper = delivered as a (near-)whisper.
# sync = a second voice layer saying the same words at the same time.
# extra_cuts = snap punch-ins in the middle of a beat (each one reads as a new cut).
BEATS = [
    dict(part="HOOK", dur=1.45, voice="NARRATOR",
         narration="Now it's using my voice.",
         emotion="Dread (insert: the peephole's blink is the reaction)",
         action="Flash-forward. Milo's flashlight beam rests on a small round brass peephole sunk into the closet's back wall, "
                "framed by two hanging coat sleeves (charcoal, orange). A thin ring of cracked plaster around it says it's new. "
                "On 'voice' the lens goes dark for 3 frames and comes back: it blinks.",
         location="Inside the coat closet, back wall", camera="S01: extreme close-up, very slow push-in", shots=["S01"],
         sfx="The narrator starts by 0.1 s. The signature knock from behind the back wall: KNOCK on frame 1 (0.00) and KNOCK "
             "(0.50), no sub-bass, 17 dB under the narrator's peak plus a 6 dB duck, so 'my voice' stays clear; then the late "
             "third ......KNOCK at full level with its sub-bass thump on the cut at 1.45, after 'voice' has ended. A tiny "
             "brass tick on the blink. No fridge hum (it died at the end of Part 1).",
         music="Low dark drone fades in from 0.0.",
         captions="NOW IT'S / USING / MY VOICE (red)",
         onscreen="Only overlay: a small red corner clock '3:02 AM' (top-left). Nothing covers the peephole.",
         emphasis=["voice"]),
    dict(part="HOOK 2", dur=1.75, voice="NARRATOR",
         narration="And it says it's my turn.",
         emotion="Frozen fear. Body: Milo flinches on the third knock (shoulders jump, the beam jerks), then goes rigid",
         action="Cut on the late third knock: Milo at the open closet, lit from below by his own flashlight, flinches and "
                "freezes, the beam trembling.",
         location="Hallway, at the open closet", camera="S02: close-up on face and shoulders, static (reaction)",
         shots=["S02"],
         sfx="The third knock's hit and tail on the cut. Under the line, from deep in the coats, a faint murmur in Milo's own "
             "voice, too low and slow to make out.",
         music="Drone swells slightly.",
         captions="AND IT SAYS / IT'S MY / TURN (yellow)",
         onscreen="Top label 'DON'T OPEN THE DOOR - PART 2' fades in at 1.45 s and stays to the freeze. Corner tally "
                  "'RULES BROKEN: 1' (carried over from Part 1) top-right from 1.45 s.",
         emphasis=["turn"]),
    dict(part="SETUP + RULE", dur=2.4, voice="NARRATOR",
         narration="Just coats. And a peephole that wasn't there.",
         emotion="Uneasy, then a new chill. Body: Brody flings the door wide with a big ta-da arm; Milo, kneeling behind, "
                 "lowers his reaching hand, then leans in after his beam",
         action="Opens on Part 1's freeze, glint and all: the brass glint high between the slats blinks shut (Part 1's "
                "3-frame dip) and never comes back. The latch gives; Brody (orange wristband on the knob) swings the slatted "
                "door wide. Milo's beam sweeps three coats on hangers (Milo's charcoal parka, Brody's orange puffer, and at "
                "the back an old brown wool coat that isn't theirs, never mentioned) and settles on a small brass peephole "
                "in a ring of cracked plaster in the back wall, lit so it reads on a phone. The torn rule-eight strip lies "
                "front-up on the floor by the closet.",
         location="Hallway, into the closet", camera="S03: medium from behind Milo's shoulder; a slow push-in toward the back "
                                                     "wall once the door is open", shots=["S03"],
         sfx="A brass tick as the glint shuts; the latch click; knob creak (the same file as Part 1's last shot); slatted "
             "door swing and rattle; hangers clink. Room tone only.",
         music="Drone low.",
         captions="JUST COATS / AND A PEEPHOLE / THAT / WASN'T THERE (red)",
         onscreen="Corner clock '3:01 AM' (white).",
         emphasis=["there"]),
    dict(part="SETUP + RULE", dur=2.4, voice="NARRATOR",
         narration="Rule four. Hear your own voice? Don't answer.",
         emotion="Ominous (insert)",
         action="The beam swings off the closet; cut to the fridge note across the room under it. The handwritten rules "
                "overlay tracks onto the blank paper; a red marker circle draws around rule 4 on 'Rule four'.",
         location="Kitchen corner: the fridge note", camera="S04: cheated insert, static (the note and the closet are never "
                                                           "in one wide)", shots=["S04"],
         sfx="Soft beam whoosh, paper flutter. One low piano note on 'Don't answer'.",
         music="A slow soft pulse starts.",
         captions="RULE 4 / HEAR YOUR / OWN VOICE? (red) / DON'T ANSWER (red). Centered at y about 1360 while the rules "
                  "overlay is up.",
         onscreen="PAUSE-BAIT: the full rules overlay (the same note as Part 1: rule 8 still torn, signed '- H.' top-right) "
                  "held from this beat's start to the end of the next one (about 4.5 s), inside y 260-1250. Red circle "
                  "around rule 4 over 0.4 s from 'Rule four'. Hidden for pausers: rule 2 ('IF IT KNOCKS 3 TIMES, NEVER "
                  "ANSWER'), which Brody is about to break again when the back wall knocks three times.",
         emphasis=["voice", "answer"]),
    dict(part="SETUP + RULE", dur=2.1, voice="NARRATOR",
         narration="The last tenant wrote that from experience.",
         emotion="Dry dread (insert)",
         action="Snap punch-in (100 to 122%) on rule 4: its letters are visibly shakier than the rules above it.",
         location="Kitchen corner: the fridge note", camera="S04: snap punch-in on rule 4 (reads as a new shot)",
         shots=["S04"],
         sfx="A low 'dun' on 'experience'.",
         music="The pulse holds, then drops out on the 'dun'.",
         captions="THE LAST / TENANT WROTE / THAT FROM / EXPERIENCE (yellow). Centered at y about 1360.",
         onscreen="Rules overlay still held, punched in with the clip; the red circle stays on rule 4.",
         emphasis=["experience"]),
    dict(part="FRIEND + PLAN", dur=2.1, voice="NARRATOR",
         narration="My roommate's frisking coats for his driver.",
         emotion="Dry comedy. Body: Brody pats down each hanging coat like a security guard, checking every pocket",
         action="Brody, barefoot (his slides flew off in Part 1), frisks the coats one by one, arms out, patting them down "
                "and peeking into pockets, even the old brown one.",
         location="Closet doorway", camera="S05: medium from the hallway at an angle, static (comedy)", shots=["S05"],
         sfx="Pat-pat-pat on each coat, hangers clacking; a cartoon 'boing' right after 'driver'.",
         music="Hard switch to the goofy bouncy beat for this beat and the next only.",
         captions="MY ROOMMATE'S / FRISKING COATS / FOR HIS / DRIVER (green)",
         onscreen="Name tag with an arrow to Brody: 'BRODY - SURVIVAL SKILLS: -1'.",
         emphasis=["driver"]),
    dict(part="FRIEND + PLAN", dur=1.8, voice="BRODY",
         narration="Sir? I tipped you twenty percent!",
         emotion="Politely offended. Body: Brody pulls his head out, cups both hands round his mouth and leans into the coats "
                 "on his toes",
         action="Brody yells into the coats, hands cupped.",
         location="Closet doorway", camera="S06: medium close-up from the closet's left edge, static", shots=["S06"],
         sfx="A small 'ka-ching' right after 'percent'. Then the goofy beat stops dead into silence.",
         music="Goofy beat, stops dead at the end of the line.",
         captions="SIR? / I TIPPED YOU / 20%! (all green)",
         onscreen="Corner pop 'NOPE.' (small).",
         emphasis=["percent"]),
    dict(part="TEST", dur=2.0, voice=None,
         narration="",
         emotion="Tension. Body: Brody freezes mid-lean, hands still cupped at his mouth",
         action="A breath of silence, then the back wall knocks right behind the camera: the coats jolt away from the lens on "
                "each knock and the hangers rattle. Brody, silhouetted in the doorway against Milo's beam, doesn't move.",
         location="Inside the closet", camera="S07: the back wall's point of view through a gap in the coats, locked off; a "
                                              "small shake on each knock", shots=["S07"],
         sfx="NO VOICE. Clock tick at 0.00. The signature knock from right behind the camera, in the hook's rhythm: KNOCK "
             "(+0.12) ... KNOCK (+0.62) ...... KNOCK (+1.57, a beat late); the same knock files as the hook. Heavy, hollow, "
             "sub-bass thump, hanger rattle on each. The beat ends where the voice gap rule puts it (about 0.2 s after the "
             "third knock).",
         music="Total music cut. Room tone only.",
         captions="KNOCK. / KNOCK. / KNOCK. (red sound captions on each knock; the third bigger)",
         onscreen="Corner clock flips from '3:01' to '3:02 AM' (red) on the tick.",
         emphasis=[]),
    dict(part="TEST", dur=1.7, voice="DOOR-MILO",
         narration="Milo. It's me. Your turn.",
         emotion="Calm, too even, too slow (the threat)",
         action="The flash-forward, for real: the same S01 take. The brass peephole between the coat sleeves blinks once on "
                "'turn'.",
         location="Inside the closet, back wall", camera="S01: the same take as the hook", shots=["S01"],
         sfx="Milo's own voice from behind the back wall, through plaster and coats. The same brass tick as the hook on the "
             "blink.",
         music="A faint high whine under the voice.",
         captions="MILO. / IT'S ME. / YOUR TURN. (purple italic jitter; TURN in red)",
         onscreen="(none)",
         emphasis=["turn"]),
    dict(part="TEST", dur=1.8, voice="BRODY",
         narration="He's busy, bro! Leave a message!",
         emotion="Helpful, proud. Body: Brody leans back into the coats, one hand cupped, the other waving Milo off behind his "
                 "back",
         action="Brody answers for Milo like a receptionist. Milo's hand lunges into frame for his sleeve and stops short "
                "(no contact).",
         location="Closet doorway", camera="S06: the same setup as B07", shots=["S06"],
         sfx="A tiny answering-machine 'beep' right after 'message'.",
         music="A fast panic string stab under him.",
         captions="HE'S BUSY / BRO! / LEAVE A / MESSAGE! (all green)",
         onscreen="Corner pop 'BRODY NO.' (small).",
         emphasis=["message"]),
    dict(part="ESCALATION", dur=1.8, voice="NARRATOR",
         narration="Rule four. Broken on my behalf.",
         emotion="Exasperated deadpan. Body: Brody turns and gives Milo a big proud thumbs-up; Milo slowly turns his head and "
                 "looks dead into the lens",
         action="Two-shot: Brody beams a thumbs-up at Milo. Milo, flashlight in hand, gives the camera a flat look.",
         location="Hallway, at the closet", camera="S08: two-shot from the front-door side, static", shots=["S08"],
         sfx="A wrong-answer buzzer on 'Broken'; the stamp slam.",
         music="The string stab resolves into a low drone.",
         captions="RULE 4 / BROKEN (red) / ON MY / BEHALF",
         onscreen="Red stamp 'RULE 4: BROKEN' slams on 'Broken' with a small shake, then flies into the corner tally, which "
                  "ticks to 'RULES BROKEN: 2' (stays to the freeze).",
         emphasis=["broken"]),
    dict(part="ESCALATION", dur=1.7, voice="DOOR-MILO",
         narration="Brody. It's me. Come closer.",
         emotion="A calm lure (the threat). Body: Brody tilts his head at his name and leans in toward the lens",
         action="The back wall's point of view again: Brody turns back to the coats, tilts his head, and leans in, closer to "
                "the lens.",
         location="Inside the closet", camera="S07: the same point of view as the TEST", shots=["S07"],
         sfx="Milo's own voice again, a touch closer. Coat rustle as Brody leans in.",
         music="Sub-bass swell.",
         captions="BRODY. / IT'S ME. / COME CLOSER. (purple italic jitter; CLOSER in red)",
         onscreen="(none)",
         emphasis=["closer"]),
    dict(part="ESCALATION", dur=1.8, voice="BRODY", extra_cuts=1,
         narration="Okay. Which Milo has my nuggets?",
         emotion="Genuinely puzzled. Body: Brody points at the coats, then over his shoulder at Milo, then back at the coats",
         action="Two-shot: Brody does the math with one pointing finger, coats, Milo, coats. Snap punch-in on 'nuggets'.",
         location="Hallway, at the closet", camera="S08: the same two-shot as B11, snap punch-in to 122% on 'nuggets'",
         shots=["S08"],
         sfx="A quick cartoon 'bwip-bwip' with each point; a tiny 'boop' right after 'nuggets'.",
         music="The drone drops out for the joke.",
         captions="OKAY. / WHICH MILO / HAS MY / NUGGETS? (all green)",
         onscreen="(none)",
         emphasis=["nuggets"]),
    dict(part="ESCALATION", dur=2.1, voice="NARRATOR",
         narration="Three gray fingers. Right by his head.",
         emotion="Horror (insert). Body: the back of Brody's beanie at the edge of frame, still turned away, oblivious",
         action="Milo's beam swings up to the inside edge of the closet door frame. Three extra-long gray fingers, one joint "
                "too many, are already curled around it at the height of Brody's beanie, perfectly still. They never move "
                "while lit.",
         location="Closet door frame", camera="S09: close-up on the frame's edge, Brody's beanie at frame left, static; the "
                                              "beam arrives in the first 6 frames", shots=["S09"],
         sfx="A sharp string sting as the beam lands, then a heartbeat starts.",
         music="Heartbeat.",
         captions="3 GRAY FINGERS (red) / RIGHT BY / HIS HEAD (red)",
         onscreen="(none)",
         emphasis=["fingers", "head"]),
    dict(part="ESCALATION", dur=2.1, voice="NARRATOR",
         narration="I slam it. Brody adds the couch.",
         emotion="Panicked effort. Body: Milo at the knob edge with both palms high on the slats; Brody shoving the couch the "
                 "last inch with his whole body",
         action="Hard cut to the aftermath (the slam itself is never shown): the closet is shut and the fingers are gone. "
                "Milo stands at the knob edge, both palms high on the slats. Brody has turned the couch lengthwise down the "
                "hallway and shoves it the last inch until its back pins the lower half of the door. The torn strip lies "
                "front-up by a couch leg (its back is never shown).",
         location="Hallway: closet and couch", camera="S10: wide from the living room into the hallway, static",
         shots=["S10"],
         sfx="A whoosh on the cut, a big door SLAM on 'slam', a long couch-leg scrape on 'couch'.",
         music="A low thud, then the drone returns.",
         captions="I SLAM IT. / BRODY ADDS (BRODY in green) / THE COUCH (yellow)",
         onscreen="(none)",
         emphasis=["couch"]),
    dict(part="ESCALATION", dur=1.8, voice="NARRATOR",
         narration="And one throw blanket. For safety.",
         emotion="Deadpan. Body: Brody drapes the gray throw blanket over the couch back like tucking it in, pats it twice "
                 "and nods",
         action="Snap punch-in: Brody spreads the couch's gray throw blanket over the couch back, against the slats, smooths "
                "it, pats it twice.",
         location="Hallway: the barricade", camera="S10: snap punch-in to 122% on Brody and the blanket (comedy, static)",
         shots=["S10"],
         sfx="Two soft pats; a tiny 'ding' right after 'safety'.",
         music="Drone low.",
         captions="AND 1 / THROW BLANKET / FOR SAFETY (yellow)",
         onscreen="(none)",
         emphasis=["safety"]),
    dict(part="ESCALATION", dur=2.05, voice="INSIDE-MILO",
         narration="Mom? It's me. Open the door.",
         emotion="Sweet, soft, rehearsed (the threat). Body: Milo, sitting on the couch, goes rigid, then slowly turns his head "
                 "toward the slats behind him",
         action="Milo has sat down on the barricade, his back to the closet. Right behind his head, through the slats, his own "
                "voice speaks, close and dry, sweet and slow.",
         location="Hallway: the barricade couch", camera="S11: medium on Milo, the slats filling the background, static",
         shots=["S11"],
         sfx="Milo's own voice from right behind his head: dry, close, centered, no muffle (Part 1's INSIDE treatment).",
         music="A faint high tone.",
         captions="MOM? / IT'S ME. / OPEN THE DOOR (red italic, 90%, no jitter)",
         onscreen="(none)",
         emphasis=["door"]),
    dict(part="ESCALATION", dur=1.5, voice="NARRATOR", whisper=True,
         narration="It's practicing me. For Mom.",
         emotion="Cold realization. Body: Milo's hand tightens on his phone; his shoulders rise",
         action="Close-up: Milo grips his phone, its glow under his face. Behind him the closet murmurs on, too low to read.",
         location="Hallway: the barricade couch", camera="S12: close-up on Milo, static", shots=["S12"],
         sfx="Under the line, the closet's murmur bed in Milo's voice, quieter and quieter on a loop: first his real goodbye "
             "from the front door this evening ('Love you, Mom. Drive safe.'), then 'Mom? It's me...'. It runs until the "
             "first ring, then stops dead. Uncaptioned.",
         music="Faint high tone.",
         captions="IT'S / PRACTICING ME / FOR MOM (red)",
         onscreen="(none)",
         emphasis=["mom"]),
    dict(part="ESCALATION", dur=1.8, voice="NARRATOR",
         narration="She's four hours away. Probably fine.",
         emotion="Rules-lawyering hope, deadpan. Body: Milo gives one small, unconvinced nod to himself",
         action="Same close-up: Milo nods once, as if that settles it. It doesn't.",
         location="Hallway: the barricade couch", camera="S12 (continues)", shots=["S12"],
         sfx="The closet murmur continues under. A tiny low 'bwomp' right after 'fine'.",
         music="Faint high tone.",
         captions="SHE'S / 4 HOURS AWAY / PROBABLY FINE (yellow)",
         onscreen="(none)",
         emphasis=["fine"]),
    dict(part="TURN", dur=1.8, voice="NARRATOR", whisper=True,
         narration="I call my real mom. Immediately.",
         emotion="Deadpan urgency. Body: Milo's thumb jabs the screen twice",
         action="Insert: Milo's thumb taps MOM. The blank screen gets the call overlay: Mom's round contact photo (a still of "
                "her figure) and 'MOM - calling...'.",
         location="Hallway: the barricade couch", camera="S13: insert, extreme close-up on the phone, static",
         shots=["S13"],
         sfx="Two screen taps in sync with the thumb. The closet murmur continues under.",
         music="Faint high tone.",
         captions="I CALL MY / REAL MOM / IMMEDIATELY (yellow)",
         onscreen="Call overlay tracked onto the blank screen (made-up UI, no real logos). Corner clock '3:04 AM'.",
         emphasis=["immediately"]),
    dict(part="TURN", dur=1.1, voice=None,
         narration="",
         emotion="The pattern breaks: the closet has gone silent. Body: both boys slowly lean away from the slats",
         action="Two-shot: the boys side by side on the barricade couch, backs to the slats, the phone on speaker held between "
                "them. Nothing else moves.",
         location="Hallway: the barricade couch", camera="S14: medium-wide two-shot from the coat-hook wall, static",
         shots=["S14"],
         sfx="NO VOICE. The closet's murmuring stops dead the instant the first ring starts. Two rings of an original ringback "
             "tone (brr-brr ... brr-brr). Otherwise total silence.",
         music="None.",
         captions="RING. / RING. (red sound captions)",
         onscreen="(none)",
         emphasis=[]),
    dict(part="TURN", dur=1.8, voice="BRODY", whisper=True,
         narration="Honestly? It does a better you.",
         emotion="Impressed, whispering. Body: Brody leans in to Milo, one hand cupped by his mouth, then nods to himself",
         action="Brody leans close to Milo and whispers his review of the impression.",
         location="Hallway: the barricade couch", camera="S15: medium close-up on Brody, static (no punch-in: the last laugh "
                                                         "never gets one)", shots=["S15"],
         sfx="A tiny low 'womp' right after 'you'. The ringback goes on under (a third ring).",
         music="None.",
         captions="HONESTLY? / IT DOES A / BETTER YOU. (all green)",
         onscreen="(none)",
         emphasis=["you"]),
    dict(part="CLIFFHANGER", dur=2.6, voice="PHONE-MOM", sync="INSIDE-MOM",
         narration="Sweetie? I dropped you off six hours ago.",
         emotion="Sleepy, warm, puzzled. Body: on 'six hours ago' both boys slowly turn their heads toward the slats behind "
                 "them",
         action="Two-shot: Mom picks up on speaker. Her voice comes from the phone AND, word for word in the same second, from "
                "the closet right behind their heads. TELL plant: a 6-10 px brass glint between two slats above their heads "
                "for exactly 10 frames, never pointed at.",
         location="Hallway: the barricade couch", camera="S14: the same two-shot as B21", shots=["S14"],
         sfx="A pickup click ends the ringback. Mom's real voice through the phone, plus the same clip from the closet, "
             "sample-aligned (the INSIDE-MOM sync layer in the voice cast).",
         music="None. Room tone.",
         captions="SWEETIE? / I DROPPED / YOU OFF / 6 HOURS AGO in phone-blue italic at y 1210, each chunk doubled directly "
                  "beneath in red italic at 90%, centered at y about 1330, the two boxes not touching (deviation 7)",
         onscreen="Call overlay: 'MOM 0:01', timer running.",
         emphasis=[]),
    dict(part="CLIFFHANGER", dur=2.4, voice="NARRATOR", whisper=True,
         narration="Word for word. Same second. From our closet.",
         emotion="Terror, near-whisper. Body: Milo holds the phone out away from his ear, frozen half-turned toward the slats",
         action="Close-up: Milo, phone held out, frozen mid-turn, the slats right behind him.",
         location="Hallway: the barricade couch", camera="S16: close-up, the slats behind him, static", shots=["S16"],
         sfx="Room tone under the line. On 'closet' EVERYTHING cuts dead: room tone, drone, all of it.",
         music="A thin rising tone hard-stops on 'closet'.",
         captions="WORD FOR WORD / SAME SECOND / FROM OUR / CLOSET (red)",
         onscreen="Call overlay timer keeps running.",
         emphasis=["closet"]),
    dict(part="CLIFFHANGER", dur=2.9, voice=None,
         narration="",
         emotion="Shock. Body: Milo's hand jerks on the third knock",
         action="Extreme close-up on the phone in Milo's hand, the call timer ticking. One second of total stillness. Then the "
                "knocks come through the phone's speaker, and the phone jolts in his hand on the third.",
         location="Hallway: the barricade couch", camera="S17: extreme close-up on the phone, static; a hard shake on the third "
                                                         "knock", shots=["S17"],
         sfx="NO VOICE. 1.0 s of total digital silence. Then, through the phone speaker (band-limited, a little distorted): "
             "KNOCK (+1.00) ... KNOCK (+1.55) ...... KNOCK (+2.65, late). The third overloads the tiny speaker with a crackle "
             "and gets a deep sub hit in the mix: the loudest sound in the video.",
         music="None.",
         captions="KNOCK. / KNOCK. / KNOCK. (red sound captions; the third the biggest in the video, held to the end of the "
                  "beat)",
         onscreen="Knock counter (three empty rings) appears top-center at +1.0 s and fills one dot per knock; the third fills "
                  "red, then the counter disappears.",
         emphasis=[]),
    dict(part="CLIFFHANGER", dur=1.9, voice="PHONE-MOM",
         narration="Hold on. Someone's at my door.",
         emotion="Sleepy, unbothered. Body: both boys lean in toward the phone and freeze",
         action="Two-shot: both boys stare at the phone between them. Rewatch plant: the throw blanket now lies on the floor "
                "in front of the couch (it was over the couch back). Never pointed at.",
         location="Hallway: the barricade couch", camera="S14: the same two-shot", shots=["S14"],
         sfx="A sleepy breath out before 'Hold on'; bedsheets rustle through the phone. The closet does NOT say this one.",
         music="None.",
         captions="HOLD ON. / SOMEONE'S / AT MY DOOR (phone-blue italic, DOOR in red; no double)",
         onscreen="Call overlay timer running.",
         emphasis=["door"]),
    dict(part="CLIFFHANGER", dur=1.9, voice="NARRATOR", whisper=True,
         narration="And it'll sound exactly like me.",
         emotion="Dread, one second too late. Body: Milo snaps the phone up in front of his mouth, speakerphone-style, chest "
                 "drawn in to shout her name",
         action="Close-up: Milo whips the phone up in front of his mouth, screen toward us (call screen 'MOM 0:11'), drawing "
                "breath to shout her name. The slats behind him are dark and still. No glint anywhere.",
         location="Hallway: the barricade couch", camera="S16: static, pitched about 1.7 degrees (the final shot)",
         shots=["S16"],
         sfx="Through the phone: Mom's slippers shuffling away, fading. The fridge hum quietly fades back in for the first "
             "time this episode (never explained).",
         music="A thin high tone creeps in.",
         captions="AND IT'LL / SOUND EXACTLY / LIKE ME (red)",
         onscreen="Call overlay timer running.",
         emphasis=["me"]),
    dict(part="FREEZE", dur=0.5, voice=None, freeze=True,
         narration="",
         emotion="Cliffhanger",
         action="FREEZE on the last frame of B27: Milo, mid-breath, the phone up at his mouth with Mom's call screen, the dark "
                "slats behind him.",
         location="Freeze frame", camera="Freeze plus a quick 100 to 120% punch-in on the phone", shots=["S16"],
         sfx="FREEZE STINGER: a sharp string screech plus a deep boom, then silence except one slow heartbeat.",
         music="Stinger only.",
         captions="(none)",
         onscreen="Red flash (2-4 frames at 60%), settling to a 15-20% red tint plus vignette; a red circle around the call "
                  "screen, tracking the punch-in (deviation 8). On this frame the CTA card '1K LIKES = PART 3' ('1K' in "
                  "yellow) pops in with a bounce and stays to the end. Top label, corner tally and captions off.",
         emphasis=[]),
    dict(part="CTA", dur=4.2, voice="NARRATOR", freeze=True,
         narration="Hit one thousand likes for part three. Before my mom opens her door.",
         emotion="Urgent, a touch lower",
         action="The card pulses; the freeze under it is darkened (brightness -40) and slightly blurred; the phone, its call "
                "screen and the circle stay sharp above the card.",
         location="Freeze frame", camera="Freeze (held)", shots=["S16"],
         sfx="One slow heartbeat per second. Hard cut to silence at the end, so the loop drops straight into the opening knock.",
         music="Low drone under the CTA, cut clean at the end.",
         captions="HIT / 1,000 LIKES (yellow) / FOR PART 3 / BEFORE / MY MOM OPENS / HER DOOR (red)",
         onscreen="CTA card '1K LIKES = PART 3' with a small generic heart icon.",
         emphasis=["thousand", "door"]),
]

# ---------------------------------------------------------------- PLANTS, PAYOFFS AND COMMENT BAIT
PLANTS = [
    ("Part 1's glint, resolved", "B03", "It blinks shut in the beam before the latch gives; the closet is empty when Brody opens it, so nobody opened a door for it."),
    ("Pause-bait rules overlay", "B04-B05", "Red circle on rule 4. Hidden for pausers: rule 2 (it knocks three times in B08 and Brody answers in B10, again)."),
    ("The hook pays off for real", "B01 -> B03, B09, B17", "The peephole is found (B03), speaks in Milo's voice (B09, the same take), then rehearses it for Mom (B17)."),
    ("Joke -> next scare", "B19 -> B25; B22 -> B23", "'Probably fine' is answered by knocks at her door; 'It does a better you' by its perfect copy of Mom."),
    ("Practice -> target", "B17-B18 -> B25-B27", "It rehearses Milo's voice for Mom; then something knocks on Mom's door, and it'll sound exactly like him."),
    ("Silent rewatch state change", "B16 -> B26", "The throw blanket: over the couch back, later on the floor. Never pointed at. (It also seeds Ep 4's shape under a blanket.)"),
    ("Sound-only callbacks", "B18-B20, B27", "The closet's murmur starts with Milo's real goodbye at the front door (why it has his voice). No fridge hum all episode (it died when it got inside in Part 1); it fades back in at B27, after the closet doesn't echo Mom. Never explained."),
    ("[TELL] subliminal", "B23", "A 6-10 px brass glint between the slats for exactly 10 frames while the closet speaks with Mom; gone by B27."),
    ("Long-mystery seed", "B03, B06", "An old brown wool coat in the closet that isn't theirs; Brody even frisks it (pays off in Ep 7: H.'s coat with the photo)."),
]

COMMENT_BAIT = [
    "Does Brody answering FOR Milo break rule four? ('Broken on my behalf.')",
    "It knocked three times and Brody answered. Again. Should the tally say 3?",
    "'Your turn.' Turn for what?",
    "How does the closet say Mom's words in the same second she does, and why doesn't it say the next line?",
    "When did the blanket fall? / The fridge hum is back.",
    "Quotables: 'Broken on my behalf.' / 'And one throw blanket. For safety.' / 'Which Milo has my nuggets?' / 'Probably fine.' / 'It does a better you.' / 'The last tenant wrote that from experience.'",
]

# Checked against the bible's numbered rules for the Late Guest (SERIES_BIBLE.md section 6) and the story clock.
LOGIC_NOTES = [
    "Part 1's freeze: the glint shuts in the beam (a blink, as in Part 1), and in the dark of the still-shut closet it "
    "slips into the back wall before the latch gives. Nobody opens a door FOR it in Part 2, so rule 1 stays untouched "
    "for Eps 7-8 (rules 4, 6 and 7).",
    "Milo's voice is motivated: it keeps every voice spoken near a door (rule 2), and Milo said goodbye to Mom at the "
    "front door this evening. The bible doesn't say that yet (proposed addition 1 below); on screen, the closet's murmur "
    "starts with that exact goodbye. New sentences in a borrowed voice are allowed (rule 2).",
    "It is already invited (Part 1), so it can use any door in the home (rule 4). The new peephole marks where it has "
    "been (rule 5): in the back wall at B03-B12, back inside the closet by B14 (moving only in the dark of the closet).",
    "It never moves while lit: the fingers in B14 are already there when the beam arrives, and are gone after the hard cut "
    "to the aftermath in B15.",
    "Voice textures follow Part 1: muffled and purple from behind the plaster (B09, B12); dry, close and red once it's in "
    "the closet right behind them (B17, and B23's double), as Part 1's INSIDE-MOM was.",
    "One door at a time (rule 4): the closet speaks with Mom in B23 (glint in the slats), every sound dies on 'closet' "
    "(B24), the knocks are at Mom's door (B25), the closet does not echo her next line (B26) and the fridge hum returns "
    "(B27). It is never heard at two doors at the same moment. How it reaches her door is left unexplained on purpose "
    "(comment bait).",
    "In Part 1 it only spoke through a door after someone answered. Part 3's cold open (bible: Mom didn't answer) means "
    "she never heard the fake; 'it'll sound exactly like me' stays Milo's fear, so nothing contradicts Part 3.",
    "Story clock: Part 1 ended about 3:01 AM. Mom dropped them off about 9 PM, so 'six hours ago' at about 3:04 is right.",
    "Bible tension to note, not fix: rule 1 says it arrives at exactly 3:00 AM. The knock at Mom's door at about 3:05 is the "
    "bible's own Ep 2 plan (section 11), and it is a second home on the same night.",
    "Nothing touches anyone on screen: the slam is cut to the aftermath, and Milo's grab for Brody's sleeve in B10 stops "
    "short.",
]

DEVIATIONS = [
    "The rule breaks in the SECOND beat after the TEST (B10), not the first: rule 4 needs the viewer to hear Milo's own "
    "voice (B09) before anyone can answer it.",
    "The cliffhanger's sound-only beat is 2.9 s (house range 1.5-2.0 s): 1.0 s of dead silence plus the full three-knock "
    "pattern through the phone (1.65 s). Total sound-only time is 6.5 s (bible guide 2-5.5 s).",
    "The reveal word ('closet', B24) lands at about 80% instead of about 83%, so that the LATE third knock, the loudest "
    "sound, lands at about 85% after the 1.0 s of silence.",
    "Bible order swap: Mom's 'Hold on. Someone's at my door.' comes right AFTER the knocks instead of before them. That "
    "fits the house beat map (reveal, silence, loudest hit, then the voice on the phone), and leaves her as the last voice "
    "we hear, heading for her door. Bible lines trimmed: 'Milo. Your turn.' becomes 'Milo. It's me. Your turn.' (threat "
    "lines need 5-7 words), and 'Hold on, sweetie' loses 'sweetie' (pace, and her word share).",
    "Phone-blue italic captions (#7FB8FF, the series' phone-glow colour) for Mom's real voice. The house caption palette "
    "has no colour for a real adult on a phone.",
    "B23 shows two spoken captions at once (house rule F4 says never): Mom's chunk in phone-blue at y 1210, the closet's "
    "copy beneath it in red italic at 90%, centered at y about 1330, the boxes not touching, all inside y 1420. It is the "
    "only way sound-off viewers get the episode's best scare.",
    "The freeze has no [TELL]: by then it is at Mom's door. The red circle goes around the call screen instead.",
    "No pulsing 'incomplete information' plant this episode: 'Your turn.' and the practice-to-target chain (B17-B18 to "
    "B25-B27) do that job.",
    "Mom's word share is about 8.5% (house cap 8% for a speaking adult): one word over, kept because 'I dropped you "
    "off six hours ago' is the line the closet doubles.",
    "27 cuts (house target about 22-26): one over, from the snap punch-in on 'nuggets' (B13) that the comedy rule asks "
    "for on Brody's gags.",
]

BIBLE_ADDITIONS = [
    "Section 11, Ep 1 backstory: Milo said goodbye at the front door too (\"Love you, Mom. Drive safe.\"), which is how "
    "the Late Guest has his voice (paid off in Ep 2's murmur).",
    "Section 6, monster lock note: each of its hands has three extra-long fingers with one joint too many (matches the 3D "
    "model).",
    "Continuity for Ep 3: the couch barricade from Ep 2 is dragged back to its place before Night 2 (Ep 3's cold open can "
    "show it), so the fixed geography holds for Eps 3-4.",
]
