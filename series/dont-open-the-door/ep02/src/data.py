# Single source of truth for Don't Open The Door, Part 2 ("Your Own Voice").
# build.py turns this into beats.json, BEAT_SHEET.md, SCRIPT.md and narration.txt, and runs the
# house-rule checks (production/VIDEO_RULES.md, Part S and Part A). Never hand-edit those files:
# edit this one and rerun build.py.
#
# Step 1 status: script and beat sheet, waiting for story approval. Start-End times and audio
# durations are TARGETS until step 2 (audio first) measures the rendered lines.

SERIES = "Don't Open The Door"
EPISODE = 2
TITLE = "Your Own Voice"
RULE_NO = 4
RULE_TEXT = "IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER."
CLOCK = "Night 1, continued: about 3:01-3:05 AM, straight on from Part 1's freeze"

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
    dict(voice="DOOR-MILO", who="NEW. The Late Guest wearing Milo's own voice",
         plan="Kokoro am_adam (the narrator's own voice, so the viewer hears the storyteller coming out of the wall), "
              "speed 1.0 so it lands about 2.9-3.0 w/s, too slow and too even next to the narrator.",
         mix="Pitch -2 semitones, muffled through plaster and coats (darker than Part 1's door voices), short closet reverb. "
             "B17 is extra muffled (closet door plus couch)."),
    dict(voice="PHONE-MOM", who="NEW. Mom's real voice on the phone",
         plan="Kokoro af_heart (the voice Part 1's DOOR-MOM borrowed), natural speed (about 3.1-3.2 w/s, NOT slowed: "
              "the real one sounds normal), sleepy and warm.",
         mix="Phone speaker: band-pass about 300-3400 Hz, light compression, a little line hiss. Comes from the phone "
             "between the boys, slightly off-center."),
    dict(voice="DOOR-MOM (sync)", who="The Late Guest saying Mom's words with her, word for word",
         plan="The SAME rendered clip as B23's PHONE-MOM line, sample-aligned, so the sync is perfect.",
         mix="Part 1's door treatment: pitch -1 semitone, muffled through the slats, light reverb, centered right behind "
             "the boys' heads and a little LOUDER than the phone, so the double is unmistakable. B23 only."),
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
    ("S02", "Close-up: Milo at the open closet, lit from below by his phone flashlight; slow push-in."),
    ("S03", "Medium-wide down the hallway from behind: Brody swings the closet open, Milo kneeling behind him (Part 1's last angle)."),
    ("S04", "Insert-style close-up: the fridge note under the beam, seen from the hallway; static (plus a snap punch-in)."),
    ("S05", "Medium from the hallway at an angle: Brody shoulder-deep in the coats."),
    ("S06", "Medium close-up on Brody from the closet's left edge, hands cupped, yelling into the coats."),
    ("S07", "The back wall's point of view, out through a gap in the coats at Brody; wide lens, slight fisheye, locked off."),
    ("S08", "Two-shot at the closet from the front-door side: Brody and Milo; static."),
    ("S09", "Close-up on the closet door frame's inside edge, the back of Brody's beanie at frame left: four long gray fingers."),
    ("S10", "Wide from the living room into the hallway: the closet shut, the couch shoved against it (plus a snap punch-in)."),
    ("S11", "Medium on Milo sitting on the barricade couch, the closet slats filling the background."),
    ("S12", "Close-up on Milo on the couch, phone glow under his face."),
    ("S13", "Insert, extreme close-up: the phone in Milo's hand, thumb on MOM."),
    ("S14", "Medium-wide two-shot from the coat-hook wall: both boys on the couch, backs to the slats, phone on speaker between them."),
    ("S15", "Medium close-up on Brody leaning in to whisper."),
    ("S16", "Close-up on Milo holding the phone out, the dark slats right behind him; very slow push-in into the freeze."),
    ("S17", "Extreme close-up: the phone in Milo's hand, call timer running."),
]

# ---------------------------------------------------------------- BEATS
# dur = target seconds. voice: NARRATOR / BRODY / DOOR-MILO / PHONE-MOM / None (sound-only beat).
# part = the house beat-map section (VIDEO_RULES A2). whisper = delivered as a (near-)whisper.
# sync = a second voice layer saying the same words at the same time.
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
         location="Hallway, at the open closet", camera="S02: close-up on face and shoulders, slow push-in", shots=["S02"],
         sfx="The third knock's hit and tail on the cut. Under the line, from deep in the coats, a faint murmur in Milo's own "
             "voice, too low and slow to make out.",
         music="Drone swells slightly.",
         captions="AND IT SAYS / IT'S MY / TURN (yellow)",
         onscreen="Top label 'DON'T OPEN THE DOOR - PART 2' fades in at 1.45 s and stays to the freeze. Corner tally "
                  "'RULES BROKEN: 1' (carried over from Part 1) top-right from 1.45 s.",
         emphasis=["turn"]),
    dict(part="SETUP + RULE", dur=2.4, voice="NARRATOR",
         narration="Brody opens the closet. Whatever knocked is gone.",
         emotion="Uneasy relief. Body: Brody flings the door wide with a big ta-da arm; Milo, kneeling behind, lowers his "
                 "reaching hand",
         action="Exactly where Part 1 froze: Brody's hand (orange wristband) finishes turning the closet knob and swings the "
                "slatted door wide. Milo's beam finds three coats on hangers and nothing else: Milo's charcoal parka, Brody's "
                "orange puffer, and at the back an old brown wool coat that isn't theirs (never mentioned). The torn "
                "rule-eight strip still lies on the floor by the closet.",
         location="Hallway, closet door", camera="S03: medium-wide down the hallway from behind, static", shots=["S03"],
         sfx="Knob creak (the same file as Part 1's last shot), slatted door swing and rattle, hangers clink. Room tone only.",
         music="Drone low.",
         captions="BRODY OPENS / THE CLOSET / WHATEVER / KNOCKED / IS GONE (red)",
         onscreen="Corner clock '3:01 AM' (white).",
         emphasis=["gone"]),
    dict(part="SETUP + RULE", dur=2.4, voice="NARRATOR",
         narration="Rule four. Hear your own voice? Don't answer.",
         emotion="Ominous (insert)",
         action="Milo's beam swings off the closet and lands on the fridge note across the room. The handwritten rules overlay "
                "tracks onto the blank paper; a red marker circle draws around rule 4 on 'Rule four'.",
         location="Kitchen corner: the fridge note", camera="S04: insert-style close-up from the hallway's angle, static",
         shots=["S04"],
         sfx="Soft beam whoosh, paper flutter. One low piano note on 'Don't answer'.",
         music="A slow soft pulse starts.",
         captions="RULE 4 (red) / HEAR YOUR / OWN VOICE? / DON'T ANSWER (red). Centered at y about 1360 while the rules "
                  "overlay is up.",
         onscreen="PAUSE-BAIT: the full rules overlay (the same note as Part 1: rule 8 still torn, signed '- H.' top-right) "
                  "held from this beat's start to the end of the next one (about 4.5 s), inside y 260-1250. Red circle "
                  "around rule 4 over 0.4 s from 'Rule four'. Hidden for pausers: rule 1, which Brody broke ten seconds ago "
                  "by opening a door after 3 AM.",
         emphasis=["four", "answer"]),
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
         narration="Brody's checking the coats for his driver.",
         emotion="Dry comedy. Body: Brody shoulder-deep in the coats, rummaging with both arms, hips wiggling",
         action="Brody, barefoot (his slides flew off in Part 1), digs through the hanging coats like a man hunting for his "
                "keys, shoving sleeves aside, peeking behind the brown coat.",
         location="Closet doorway", camera="S05: medium from the hallway at an angle, static", shots=["S05"],
         sfx="Hangers clacking, coat rustle; a cartoon 'boing' right after 'driver'.",
         music="Hard switch to the goofy bouncy beat for this beat and the next only.",
         captions="BRODY'S / CHECKING / THE COATS / FOR HIS / DRIVER (green)",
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
         onscreen="(none)",
         emphasis=["percent"]),
    dict(part="TEST", dur=2.0, voice=None,
         narration="",
         emotion="Tension. Body: Brody freezes mid-lean, hands still cupped at his mouth",
         action="A breath of silence, then the back wall knocks right behind the camera: the coats jolt toward the lens on each "
                "knock and the hangers rattle. Brody, silhouetted in the doorway against Milo's beam, doesn't move.",
         location="Inside the closet", camera="S07: the back wall's point of view through a gap in the coats, locked off; a "
                                              "small shake on each knock", shots=["S07"],
         sfx="NO VOICE. Clock tick at 0.00. The signature knock from right behind the camera: KNOCK (+0.15) ... KNOCK (+0.70) "
             "...... KNOCK (+1.80, a beat late); the same knock files as the hook. Heavy, hollow, sub-bass thump, hanger rattle "
             "on each.",
         music="Total music cut. Room tone only.",
         captions="KNOCK. / KNOCK. / KNOCK. (sound captions on each knock; the third bigger, red)",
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
         action="Brody answers for Milo like a receptionist. Milo's hand lunges into frame for his sleeve, a second late.",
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
         onscreen="Red stamp 'RULE 4: BROKEN' slams on 'Broken' with a small shake, then shrinks into the corner tally, which "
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
         captions="BRODY. / IT'S ME. / COME CLOSER. (purple italic jitter; BRODY in red)",
         onscreen="Corner pop 'NOPE.' (small).",
         emphasis=["closer"]),
    dict(part="ESCALATION", dur=1.8, voice="BRODY",
         narration="Wait. Which Milo has my nuggets?",
         emotion="Genuinely puzzled. Body: Brody points at the coats, then over his shoulder at Milo, then back at the coats",
         action="Two-shot: Brody does the math with one pointing finger, coats, Milo, coats.",
         location="Hallway, at the closet", camera="S08: the same two-shot as B11", shots=["S08"],
         sfx="A quick cartoon 'bwip-bwip' with each point; a tiny 'boop' right after 'nuggets'.",
         music="The drone drops out for the joke.",
         captions="WAIT. / WHICH MILO / HAS MY / NUGGETS? (all green)",
         onscreen="(none)",
         emphasis=["nuggets"]),
    dict(part="ESCALATION", dur=2.1, voice="NARRATOR",
         narration="Four gray fingers. Right by his head.",
         emotion="Horror (insert). Body: the back of Brody's beanie at the edge of frame, still turned away, oblivious",
         action="Milo's beam swings up to the inside edge of the closet door frame. Four extra-long gray fingers, one joint too "
                "many, are already curled around it at the height of Brody's beanie, perfectly still. They never move while "
                "lit.",
         location="Closet door frame", camera="S09: close-up on the frame's edge, Brody's beanie at frame left, static; the "
                                              "beam arrives in the first 6 frames", shots=["S09"],
         sfx="A sharp string sting as the beam lands, then a heartbeat starts.",
         music="Heartbeat.",
         captions="FOUR / GRAY FINGERS / RIGHT BY / HIS HEAD (red)",
         onscreen="(none)",
         emphasis=["head"]),
    dict(part="ESCALATION", dur=2.1, voice="NARRATOR",
         narration="I slam it. Brody adds the couch.",
         emotion="Panicked effort. Body: Milo flat against the shut closet, both palms on it; Brody shoving the couch the last "
                 "inch with his whole body",
         action="Hard cut to the aftermath (the slam itself is never shown): the closet is shut and the fingers are gone. Milo "
                "is pressed against the door; Brody shoves the couch sideways until its back pins the closet shut.",
         location="Hallway: closet and couch", camera="S10: wide from the living room into the hallway, static",
         shots=["S10"],
         sfx="A whoosh on the cut, a big door SLAM on 'slam', a long couch-leg scrape on 'couch'.",
         music="A low thud, then the drone returns.",
         captions="I SLAM IT. / BRODY ADDS / THE COUCH (yellow)",
         onscreen="(none)",
         emphasis=["couch"]),
    dict(part="ESCALATION", dur=1.8, voice="NARRATOR",
         narration="And one throw pillow. For safety.",
         emotion="Deadpan. Body: Brody sets a throw pillow on the couch back, pats it twice and nods, satisfied",
         action="Snap punch-in: Brody places one gray throw pillow on top of the couch back, against the slats, and pats it.",
         location="Hallway: the barricade", camera="S10: snap punch-in to 122% on Brody and the pillow", shots=["S10"],
         sfx="Two soft pillow pats; a tiny 'ding' right after 'safety'.",
         music="Drone low.",
         captions="AND ONE / THROW PILLOW / FOR SAFETY (yellow)",
         onscreen="(none)",
         emphasis=["safety"]),
    dict(part="ESCALATION", dur=2.05, voice="DOOR-MILO",
         narration="Mom? It's me. Open the door.",
         emotion="Sweet, rehearsed (the threat). Body: Milo, sitting on the couch, goes rigid, then slowly turns his head toward "
                 "the slats behind him",
         action="Milo has sat down on the barricade, his back to the closet. Right behind his head, through the slats, his own "
                "voice speaks, sweet and slow.",
         location="Hallway: the barricade couch", camera="S11: medium on Milo, the slats filling the background, static",
         shots=["S11"],
         sfx="Milo's own voice through the closet door and the couch (extra muffled, but closer).",
         music="A faint high tone.",
         captions="MOM? / IT'S ME. / OPEN THE DOOR (purple italic jitter; DOOR in red)",
         onscreen="(none)",
         emphasis=["door"]),
    dict(part="ESCALATION", dur=1.5, voice="NARRATOR", whisper=True,
         narration="It's practicing me. For Mom.",
         emotion="Cold realization. Body: Milo's hand tightens on his phone; his shoulders rise",
         action="Close-up: Milo grips his phone, its glow under his face. Behind him the closet keeps murmuring the same line, "
                "too low to read.",
         location="Hallway: the barricade couch", camera="S12: close-up on Milo, static", shots=["S12"],
         sfx="Under the line, the closet repeats 'Mom? It's me...' quieter and quieter on a loop (a bed that runs until the "
             "first ring, then stops dead).",
         music="Faint high tone.",
         captions="IT'S / PRACTICING ME / FOR MOM (red)",
         onscreen="(none)",
         emphasis=["mom"]),
    dict(part="ESCALATION", dur=1.8, voice="NARRATOR", whisper=True,
         narration="She'd open the door for me.",
         emotion="Dread. Body: Milo tips his head down to the phone in his hand",
         action="Same close-up: Milo looks down at his phone.",
         location="Hallway: the barricade couch", camera="S12 (continues)", shots=["S12"],
         sfx="The closet murmur continues under.",
         music="Faint high tone.",
         captions="SHE'D OPEN / THE DOOR / FOR ME (red)",
         onscreen="(none)",
         emphasis=["me"]),
    dict(part="TURN", dur=1.8, voice="NARRATOR",
         narration="I call my real mom. Immediately.",
         emotion="Deadpan urgency. Body: Milo's thumb jabs the screen twice",
         action="Insert: Milo's thumb taps MOM. The blank screen gets the call overlay: Mom's round contact photo (a still of "
                "her figure) and 'MOM - calling...'.",
         location="Hallway: the barricade couch", camera="S13: insert, extreme close-up on the phone, static",
         shots=["S13"],
         sfx="Two screen taps in sync with the thumb. The closet murmur continues under.",
         music="Faint high tone.",
         captions="I CALL MY / REAL MOM (yellow) / IMMEDIATELY",
         onscreen="Call overlay tracked onto the blank screen (made-up UI, no real logos). Corner clock '3:04 AM'.",
         emphasis=["mom"]),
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
         captions="RING... / RING... (small white sound captions)",
         onscreen="(none)",
         emphasis=[]),
    dict(part="TURN", dur=1.8, voice="BRODY", whisper=True,
         narration="Bro. It does a better you.",
         emotion="Impressed, whispering. Body: Brody leans in to Milo, one hand cupped by his mouth, then nods to himself",
         action="Brody leans close to Milo and whispers his review of the impression.",
         location="Hallway: the barricade couch", camera="S15: medium close-up on Brody, static (no punch-in: the last laugh "
                                                         "never gets one)", shots=["S15"],
         sfx="A tiny low 'womp' right after 'you'. The ringback goes on under (a third ring).",
         music="None.",
         captions="BRO. / IT DOES / A BETTER YOU. (all green)",
         onscreen="(none)",
         emphasis=["you"]),
    dict(part="CLIFFHANGER", dur=2.6, voice="PHONE-MOM", sync="DOOR-MOM",
         narration="Sweetie? I dropped you off six hours ago.",
         emotion="Sleepy, warm, puzzled. Body: on 'six hours ago' both boys slowly turn their heads toward the slats behind "
                 "them",
         action="Two-shot: Mom picks up on speaker. Her voice comes from the phone AND, word for word in perfect sync, from the "
                "closet right behind their heads. TELL plant: a 6-10 px brass glint between two slats above their heads for "
                "exactly 10 frames, never pointed at.",
         location="Hallway: the barricade couch", camera="S14: the same two-shot as B21", shots=["S14"],
         sfx="A pickup click ends the ringback. Mom's real voice through the phone, plus the same clip from the closet, "
             "sample-aligned (see the DOOR-MOM sync layer in the voice cast).",
         music="None. Room tone.",
         captions="SWEETIE? / I DROPPED / YOU OFF / 6 HOURS AGO in phone-blue italic, each chunk doubled directly beneath in "
                  "purple jitter (the closet saying it too)",
         onscreen="Call overlay: 'MOM 0:01', timer running.",
         emphasis=[]),
    dict(part="CLIFFHANGER", dur=2.4, voice="NARRATOR", whisper=True,
         narration="Behind me, the closet says it with her.",
         emotion="Terror, near-whisper. Body: Milo holds the phone out away from his ear, frozen half-turned toward the slats",
         action="Close-up: Milo, phone held out, frozen mid-turn, the slats right behind him.",
         location="Hallway: the barricade couch", camera="S16: close-up, the slats behind him, static", shots=["S16"],
         sfx="Room tone under the line. On 'her' EVERYTHING cuts dead: room tone, drone, all of it.",
         music="A thin rising tone hard-stops on 'her'.",
         captions="BEHIND ME / THE CLOSET / SAYS IT / WITH HER (red)",
         onscreen="Call overlay timer keeps running.",
         emphasis=["her"]),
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
         captions="KNOCK. / KNOCK. / KNOCK. (the third bigger, red)",
         onscreen="Knock counter (three empty rings) appears top-center at +1.0 s and fills one dot per knock; the third fills "
                  "red, then the counter disappears.",
         emphasis=[]),
    dict(part="CLIFFHANGER", dur=1.9, voice="PHONE-MOM",
         narration="Hold on, sweetie. Someone's at my door.",
         emotion="Sleepy, unbothered. Body: both boys lean in toward the phone and freeze",
         action="Two-shot: both boys stare at the phone between them. Rewatch plant: the throw pillow is now on the floor in "
                "front of the couch (it was on the couch back). Never pointed at.",
         location="Hallway: the barricade couch", camera="S14: the same two-shot", shots=["S14"],
         sfx="A sleepy breath out before 'Hold on'; bedsheets rustle through the phone. The closet does NOT say this one.",
         music="None.",
         captions="HOLD ON / SWEETIE / SOMEONE'S / AT MY DOOR (phone-blue italic, DOOR in red; no purple double)",
         onscreen="Call overlay timer running.",
         emphasis=["door"]),
    dict(part="CLIFFHANGER", dur=1.9, voice="NARRATOR", whisper=True,
         narration="This time, our closet stays silent.",
         emotion="Dread. Body: Milo stares back at the dark slats; his phone hand trembles",
         action="Close-up: Milo holding the phone out (call screen 'MOM 0:11'), the slats behind him dark and still. No glint "
                "anywhere. A very slow push-in that carries into the freeze.",
         location="Hallway: the barricade couch", camera="S16: very slow push-in", shots=["S16"],
         sfx="Through the phone: Mom's slippers shuffling away, fading. The fridge hum quietly fades back in for the first "
             "time this episode (never explained).",
         music="A thin high tone creeps in.",
         captions="THIS TIME / OUR CLOSET / STAYS / SILENT (red)",
         onscreen="Call overlay timer running.",
         emphasis=["silent"]),
    dict(part="FREEZE", dur=0.5, voice=None, freeze=True,
         narration="",
         emotion="Cliffhanger",
         action="FREEZE on the last frame of B27: Milo, the glowing phone with Mom's call screen, the dark slats behind him.",
         location="Freeze frame", camera="Freeze plus a quick 100 to 120% punch-in on the phone", shots=["S16"],
         sfx="FREEZE STINGER: a sharp string screech plus a deep boom, then silence except one slow heartbeat.",
         music="Stinger only.",
         captions="(none)",
         onscreen="Red flash (2-4 frames at 60%), settling to a 15-20% red tint plus vignette. On this frame the CTA card "
                  "'1K LIKES = PART 3' ('1K' in yellow) pops in center screen with a bounce and stays to the end. Top label, "
                  "corner tally and captions off.",
         emphasis=[]),
    dict(part="CTA", dur=4.2, voice="NARRATOR", freeze=True,
         narration="Hit one thousand likes for part three. Before my mom opens her door.",
         emotion="Urgent, a touch lower",
         action="The card pulses; the freeze under it is darkened (brightness -40) and slightly blurred; the phone and its call "
                "screen stay sharp above the card.",
         location="Freeze frame", camera="Freeze (held)", shots=["S16"],
         sfx="One slow heartbeat per second. Hard cut to silence at the end, so the loop drops straight into the opening knock.",
         music="Low drone under the CTA, cut clean at the end.",
         captions="HIT / 1,000 LIKES (yellow) / FOR PART 3 / BEFORE / MY MOM OPENS / HER DOOR (red)",
         onscreen="CTA card '1K LIKES = PART 3' with a small generic heart icon.",
         emphasis=["thousand", "door"]),
]

# ---------------------------------------------------------------- PLANTS, PAYOFFS AND COMMENT BAIT
PLANTS = [
    ("Pause-bait rules overlay", "B04-B05", "Red circle on rule 4. Hidden for pausers: rule 1 (Brody opened a door after 3 AM)."),
    ("The hook pays off for real", "B01 -> B09, B17", "'Now it's using my voice' becomes 'Milo. It's me.' and then 'Mom? It's me. Open the door.'"),
    ("Practice -> target", "B17-B19 -> B25-B26", "It rehearses Milo's voice for Mom; then something knocks on Mom's door."),
    ("Silent rewatch state change", "B16 -> B26", "The throw pillow: on the couch back, later on the floor. Never pointed at."),
    ("Sound-only callback", "B01 -> B27", "No fridge hum all episode (it died in Part 1 when it got inside). It fades back in at B27, when the closet stays silent. Never explained."),
    ("[TELL] subliminal", "B23", "A 6-10 px brass glint between the slats for exactly 10 frames while the closet speaks with Mom; gone by B27."),
    ("Long-mystery seed", "B03, B06", "An old brown wool coat in the closet that isn't theirs (pays off in Ep 7: H.'s coat with the photo)."),
]

COMMENT_BAIT = [
    "Does Brody answering FOR Milo break rule four? ('Broken on my behalf.')",
    "'Your turn.' Turn for what?",
    "How does the closet say Mom's words at the same instant she does, and where did it go when it went quiet?",
    "Rule one: Brody opened a door after 3 AM. Should the tally say 3?",
    "When did the pillow fall? / The fridge hum is back.",
    "Quotables: 'Broken on my behalf.' / 'And one throw pillow. For safety.' / 'Which Milo has my nuggets?' / 'It does a better you.' / 'The last tenant wrote that from experience.'",
]

# Checked against the bible's numbered rules for the Late Guest (SERIES_BIBLE.md section 6) and the story clock.
LOGIC_NOTES = [
    "Milo's voice is motivated: it keeps every voice spoken near a door and listens at a home's doors long before it knocks "
    "(rule 2), and Milo said goodbye to Mom at the front door this evening (section 11). New sentences in a borrowed voice "
    "are allowed (rule 2).",
    "It is already invited (Part 1), so it can use any door in the home (rule 4). It moved from the closet's interior into the "
    "back wall in the dark between Part 1's freeze and B03; the new peephole marks where it has been (rule 5).",
    "It never moves while lit: the fingers in B14 are already there when the beam arrives, and are gone after the hard cut "
    "to the aftermath in B15.",
    "One door at a time (rule 4): the closet speaks with Mom in B23 (glint in the slats), then everything cuts dead, then the "
    "knocks are at Mom's door, and the closet stays silent (B27). It is never heard at two doors at the same moment. How it "
    "gets to her door is left unexplained on purpose (comment bait); Part 3's cold open (bible: she didn't answer) still works.",
    "Story clock: Part 1 ended about 3:01 AM. Mom dropped them off about 9 PM, so 'six hours ago' at about 3:04 is right.",
    "Bible tension to note, not fix: rule 1 says it arrives at exactly 3:00 AM. The knock at Mom's door at about 3:05 is the "
    "bible's own Ep 2 plan (section 11), and it is a second home on the same night.",
    "Nothing touches anyone on screen: the slam is cut to the aftermath, and Milo's grab for Brody's sleeve in B10 misses.",
]

DEVIATIONS = [
    "The rule breaks in the SECOND beat after the TEST (B10), not the first: rule 4 needs the viewer to hear Milo's own "
    "voice (B09) before anyone can answer it.",
    "The cliffhanger's sound-only beat is 2.9 s (house range 1.5-2.0 s): 1.0 s of dead silence plus the full three-knock "
    "pattern through the phone (1.65 s). Total sound-only time is 6.5 s (bible guide 2-5.5 s).",
    "The reveal word ('her', B24) lands at about 80% instead of about 83%, so that the LATE third knock, the loudest sound, "
    "lands at about 85% after the 1.0 s of silence.",
    "Bible order swap: Mom's 'Hold on, sweetie. Someone's at my door.' comes right AFTER the knocks instead of before them. "
    "That fits the house beat map (reveal, silence, loudest hit, then the voice on the phone), and leaves her as the last "
    "voice we hear, heading for her door.",
    "Bible line extended: 'Milo. Your turn.' becomes 'Milo. It's me. Your turn.' (threat lines need 5-7 words).",
    "New caption style for Mom's real voice: phone-blue italic (#7FB8FF, from the series palette).",
]
