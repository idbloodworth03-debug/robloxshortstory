# Single source of truth for Don't Open The Door, Episode 1 ("Three Knocks").
# build.py turns this into beats.json, SCRIPT.md, SHOTS.md, the lock sections of SERIES_BIBLE.md
# and production/locks.txt. Never hand-edit those files: edit this one and rerun build.py.

# ---------------------------------------------------------------- LOCKS (paste verbatim)
# The figure description is shared by the shot STYLE LOCK and the reference-sheet STYLE (REFERENCE)
# lock, so the two can never drift apart.
_FIGURE = (
    "Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. "
    "Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, "
    "a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms "
    "ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. "
    "Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel."
)

STYLE_LOCK = (
    "STYLE: " + _FIGURE + " Saturated base colors on the characters against a muted palette of deep "
    "blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, "
    "cinematic lighting from one strong light source, shallow depth of field, slight film grain. "
    "Vertical 9:16 framing."
)

# Reference sheets only (never in a shot prompt): neutral light, sharp focus, no grain.
STYLE_REF_LOCK = (
    "STYLE (REFERENCE): " + _FIGURE + " Saturated base colors. Clean CG game-engine render, flat neutral "
    "white studio light, everything in sharp focus, no film grain."
)

# Positive AVOID line: ends every prompt and every START FRAME text. The exclusion lists live in the
# negative_prompt fields (NEG_*), for tools that have a negative-prompt box.
AVOID_LINE = (
    "Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are "
    "smooth plastic toy figures. The mood is spooky, clean and family-safe."
)

MILO_LOCK = (
    "MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black "
    "molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat "
    "line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white "
    "socks, no shoes."
)

BRODY_LOCK = (
    "BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. "
    "Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge "
    "open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red "
    "basketball shorts. One blue and one green slide sandal."
)

MOM_LOCK = (
    "MOM: a middle-aged woman as a blocky toy figure. Warm tan skin like Milo's. Short curly auburn molded hair "
    "and round black glasses. Face decal: kind tired smile, soft oval eyes. Beige chunky-knit cardigan over a "
    "white tee, light-wash jeans, a tan shoulder purse."
)

MONSTER_LOCK = (
    "THE LATE GUEST: a towering blocky figure about twice a normal toy figure's height, stooping, with a broad "
    "flat torso shaped like a door. Matte putty-gray plastic skin like an unpainted toy. Dark-navy blazer one "
    "size too small, tiny brass buttons. Extra-long gray fingers with one joint too many. Head: a blank "
    "putty-gray cylinder like a toy figure's head with the face decal missing, and one small round brass door "
    "peephole sunk into it where the face should be."
)

SET_LOCK = (
    "SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, "
    "with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw "
    "blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a "
    "round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the "
    "couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets "
    "above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a "
    "counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a "
    "floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, "
    "no posters, signs or writing anywhere."
)

DOOR_LOCK = (
    "FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass "
    "deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, "
    "and a thin gap at the bottom where warm orange hallway light leaks in."
)

CLOSET_LOCK = (
    "CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the "
    "slats and a small round brass knob on the right edge, set into the hallway's off-white wall."
)

NOTE_LOCK = (
    "FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly with two "
    "strips of yellowed tape to an old cream-colored fridge with a plain, blank door. Its bottom edge is torn "
    "off in a jagged line; the torn-off strip is the same blank yellowed paper."
)

SCRAP_LOCK = (
    "TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook "
    "paper with a jagged top edge and no writing on it."
)

PHONE_LOCK = "PHONE: a plain featureless black slab phone with a smooth, blank front and back."

LOCKS = {
    "STYLE": STYLE_LOCK, "STYLE_REF": STYLE_REF_LOCK, "AVOID": AVOID_LINE,
    "MILO": MILO_LOCK, "BRODY": BRODY_LOCK, "MOM": MOM_LOCK, "MONSTER": MONSTER_LOCK,
    "SET": SET_LOCK, "DOOR": DOOR_LOCK, "CLOSET": CLOSET_LOCK, "NOTE": NOTE_LOCK, "SCRAP": SCRAP_LOCK,
    "PHONE": PHONE_LOCK,
}

# Partial-lock rule: in partial-reveal shots, paste only the lock sentences for what is visible.
# Each partial lock = the parent lock's label + verbatim sentences from it (build.py checks this).
PARTIAL_LOCKS = {
    "BRODY_HAND": dict(parent="BRODY", title="BRODY, hand only",
        sentences=["Pale peach skin.",
                   "A bright orange wristband on his right wrist."]),
    "BRODY_BAREFOOT": dict(parent="BRODY", title="BRODY after the tackle (his slides have flown off)",
        sentences=["a young adult man as a tall, broad blocky toy figure.", "Pale peach skin.",
                   "Bright orange molded beanie.", "A bright orange wristband on his right wrist.",
                   "Face decal: huge open-mouth grin, half-lidded happy eyes.",
                   "Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts."]),
    "MILO_HAND": dict(parent="MILO", title="MILO, thumb and sleeve cuff only",
        sentences=["Warm tan skin.",
                   "Oversized plain charcoal-gray hoodie with the hood down and no print."]),
    "MONSTER_FINGER": dict(parent="MONSTER", title="THE LATE GUEST, one fingertip only",
        sentences=["Matte putty-gray plastic skin like an unpainted toy.",
                   "Extra-long gray fingers with one joint too many."]),
}
for _k, _p in PARTIAL_LOCKS.items():
    _label = LOCKS[_p["parent"]].split(":", 1)[0]
    LOCKS[_k] = _label + ": " + " ".join(_p["sentences"])

# Negative prompts: only for tools with a negative-prompt box (Kling, the Gemini/Vertex Veo API).
# They start with the exclusion list the old "Avoid:" line used to carry.
NEG_AVOID_LIST = (
    "text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, "
    "voxel or pixel cubes, blood, gore, weapons"
)
NEG_BASE = NEG_AVOID_LIST + (
    ", captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra "
    "limbs, extra fingers, melting or morphing faces, daylight, bright even lighting"
)
NEG_MONSTER = NEG_AVOID_LIST + (
    ", captions, photorealism, claw-shaped hands, stud on top of the head, hip piece, the creature's body, "
    "head, face, eyes or mouth, more than one finger, human finger, fingernails, daylight, bright even lighting"
)

# ---------------------------------------------------------------- REFERENCE IMAGES
SHEET = ("Character reference sheet on a wide 16:9 canvas: the same character shown twice side by side, full "
         "body, front view on the left and three-quarter view on the right, neutral standing pose, arms relaxed, "
         "no props, plain mid-gray studio background, one soft even key light so every color reads clearly.")
REF_LIGHT = "Dim, even night light; every object, edge and piece of hardware is clearly readable."

REFERENCES = [
    {"id": "REF-MILO", "purpose": "Milo's canonical look (front + 3/4). Attach to every shot that shows Milo or his hands.",
     "prompt": f"{SHEET} {MILO_LOCK} {STYLE_REF_LOCK} {AVOID_LINE}"},
    {"id": "REF-BRODY", "purpose": "Brody's canonical look (front + 3/4), with the orange wristband and mismatched slides clearly visible. Attach to every shot that shows Brody or his hand, and to S09B for the sandal colors.",
     "prompt": f"{SHEET} {BRODY_LOCK} Make sure the bright orange wristband on his right wrist is clearly visible in both views, and that the left slide sandal is blue and the right one is green. {STYLE_REF_LOCK} {AVOID_LINE}"},
    {"id": "REF-GUEST", "purpose": "The Late Guest's canonical design. Never shown whole in Episode 1: used only to build S17's start frame (never attached to a video generation), and as canon for later episodes. Keep this image private.",
     "prompt": f"Creature reference sheet on a vertical 9:16 canvas: one full-body front view, standing stooped as if under a low ceiling, long arms hanging at its sides, plain dark-gray studio background. {MONSTER_LOCK} Unlike the other figures, it has no face decal, no eyes, no mouth and no hair or cap: the brass peephole is its only feature. Its skin is matte, not glossy. {STYLE_REF_LOCK} {AVOID_LINE}"},
    {"id": "REF-SET", "purpose": "Apartment master: locks the geography (couch faces the front door, closet on the hallway's right wall, fridge to the left). Attach to every wide shot's start frame.",
     "prompt": f"Wide establishing master shot of an empty apartment, vertical 9:16, camera at standing height behind the couch looking down the short entry hallway to the front door, with the kitchen corner and fridge visible at the left edge of the frame and the closet door clearly visible on the hallway's right wall. No characters. {REF_LIGHT} {SET_LOCK} {DOOR_LOCK} {CLOSET_LOCK} {STYLE_REF_LOCK} {AVOID_LINE}"},
    {"id": "REF-DOOR", "purpose": "Front-door hardware (knob on the right, deadbolt, peephole, mail slot, light gap). Attach to every door shot.",
     "prompt": f"Prop reference, vertical 9:16: the front door seen straight on from inside, the whole door visible from the floor to the top of the frame, closed. {REF_LIGHT} {DOOR_LOCK} {STYLE_REF_LOCK} {AVOID_LINE}"},
    {"id": "REF-CLOSET", "purpose": "The white slatted closet door (shut, knob on the right edge). Attach to every closet shot.",
     "prompt": f"Prop reference, vertical 9:16: the closet door seen straight on, the whole door visible, fully shut, in a dim hallway, lit by a soft white light from the left so the slats and their black gaps read clearly. {CLOSET_LOCK} {STYLE_REF_LOCK} {AVOID_LINE}"},
    {"id": "REF-NOTE", "purpose": "The blank fridge note and its torn-off strip. Readable rules are ALWAYS an edit overlay.",
     "prompt": f"Prop reference, vertical 9:16: close-up of the fridge note on the fridge door, lit by a white flashlight beam. In the lower part of the frame, lying on a dark wooden floor, is the torn-off bottom strip of the same paper, blank, with a jagged top edge that matches the tear. {NOTE_LOCK} {STYLE_REF_LOCK} {AVOID_LINE}"},
]

# ---------------------------------------------------------------- VOICE CAST (SCRIPT.md section 1 + locks.txt)
# Record the chosen voice (name and voice ID) in "chosen" after the audition, then rerun build.py.
VOICE_CAST = [
    dict(voice="NARRATOR", who="Milo, first person. Bright, dry, fast storytime voice",
         chosen="**Kokoro am_adam** (voice F from the narrator audition, series/dont-open-the-door/voices/narrator-audition.mp4). Free open-weights TTS (Apache-2.0), commercial use allowed",
         settings="Generated by tools/animatic/make_animatic.py (Kokoro v1.0, voice am_adam, base speed 1.09, about 3.2-3.3 w/s; each line is fitted to its beat and capped at about 1.35x). Finished lines land in ep01/audio/lines/ and the placed voice track in ep01/audio/voice-track.wav. Never re-voice the narrator mid-series",
         mix="Dry, the loudest steady element, peaking around -6 to -3 dB"),
    dict(voice="BRODY", who="Brody's own voice. **Mandatory and different from the narrator**: the voice-copy joke only works if he has his own voice",
         chosen="Not picked yet",
         settings="An upbeat, goofy young-male Voice Library voice. Speed 1.10-1.20 so his lines hit about 3.3 w/s. Stability 35-40% for more bounce",
         mix="Dry, close, a little brighter than the narrator"),
    dict(voice="DOOR-MOM", who="The Late Guest wearing Mom's voice through the door",
         chosen="Not picked yet (this is also Mom's own voice from Episode 2 on)",
         settings="A warm middle-aged female voice. **Speed 1.0**, so it lands about 2.9 w/s and sounds slightly too slow next to everyone else. Stability 75-85%, so it's too even",
         mix="In CapCut: pitch -1 semitone, a low-pass \"muffled\" filter (cut highs above about 1.5 kHz), light hallway reverb. It should sound like it's coming through wood"),
    dict(voice="DOOR-BRODY", who="The Late Guest wearing Brody's voice",
         chosen="Brody's voice",
         settings="**Brody's own voice**, rendered at Speed 1.0 with Stability 85% so it's flat and calm",
         mix="Pitch **-3 semitones**, then the same muffle and reverb as DOOR-MOM. That's why Brody asks \"Is my voice that deep?\""),
    dict(voice="INSIDE-MOM", who="The same Mom voice, now inside the room",
         chosen="The DOOR-MOM voice",
         settings="The DOOR-MOM voice with whispery delivery. If Multilingual v2 won't whisper, generate this one line in Eleven v3 with a whisper tag (v3 has no speed slider, so trim the pause after \"Sweetie...\" to fit 1.7 s)",
         mix="**No muffle and no reverb.** Dry, centered and close, as if it's right at the viewer's ear. The contrast with the muffled door voice is the scare"),
]

# ---------------------------------------------------------------- LIKE GOAL + CTA ALTERNATES (SCRIPT.md section 7)
LIKE_GOAL = 1000
# The first row must equal B30's narration. build.py checks every row fits B30's duration at 2.8-3.7 w/s.
CTA_ALTERNATES = [
    ("1,000 (default)", "Hit one thousand likes for part two. Before Brody opens that door.", "1K LIKES = PART 2"),
    ("500", "Hit five hundred likes for part two. Before Brody opens that door.", "500 LIKES = PART 2"),
    ("250", "Hit two hundred fifty likes for part two. Before Brody opens that door.", "250 LIKES = PART 2"),
]

# ---------------------------------------------------------------- BEATS
# dur = seconds. voice: NARRATOR / BRODY / DOOR-MOM / DOOR-BRODY / INSIDE-MOM / None (sound beat).
# freeze=True: the beat plays over a freeze-frame of its shot (not counted as clip time).
# A beat with two shots lists the cut point(s) in "cuts" (seconds from the beat's start).
BEATS = [
    dict(dur=1.45, voice="NARRATOR", shots=["S01"],
         narration="It's using my mom's voice.",
         sfx="Narrator starts on the first knock (by 0.1 s). The Late Guest's signature knock under the line: KNOCK on frame 1 (0.00) and KNOCK (0.50), both sidechain-ducked about 10 dB under the narrator with no sub-bass so 'my mom's' stays clear, then the late third ......KNOCK at full level with a sub-bass thump, landing on the cut at 1.45 after 'voice' has ended. Render this line first: if 'voice' ends after about 1.40 s, raise the narrator speed slightly. Doorknob creak as the knob turns.",
         music="Low dark-ambient drone fades in from 0.0 (no melody).",
         onscreen="Only overlay in the first 1.45 s: small red corner clock '3:00 AM' (top-left safe zone; nothing covers the knob). Captions: IT'S USING / MY MOM'S (yellow) / VOICE (red).",
         emphasis=["mom's", "voice"]),
    dict(dur=1.75, voice="NARRATOR", shots=["S02"],
         narration="My mom lives four hours away.",
         sfx="The late third knock at full level on the cut, then its tail. Wordless warm humming muffled through wood (DOOR-MOM: an original four-note hum, not a known song). Faint building HVAC hum.",
         music="Drone swells slightly.",
         onscreen="Top label fades in at 1.45 s and stays until 54.0 s: 'DON'T OPEN THE DOOR - PART 1' (small, white, top safe zone). Captions: MY MOM LIVES / 4 HOURS / AWAY (yellow).",
         emphasis=["away"]),
    dict(dur=2.4, voice="NARRATOR", shots=["S03"],
         narration="The last tenant left rules. Then he vanished.",
         sfx="Flashlight click on 'tenant'. The fridge hum is established clearly here; it keeps running under every quiet moment until it cuts out at 48.5 s. Soft tape crinkle.",
         music="Drone continues; a slow, soft pulse starts.",
         onscreen="REWATCH BAIT: the closet in the background is open a crack, pure darkness in the gap, made readable by a faint cold sliver of moonlight across it. It stays open a crack in every shot before 40.1 s where it is visible (S08 and S15 included), and is shut from 40.1 s on (S16). Add nothing to it: no arrows, no circles, no VFX. Captions: THE LAST / TENANT LEFT / RULES (yellow) / THEN HE / VANISHED (red).",
         emphasis=["rules", "vanished"]),
    dict(dur=2.7, voice="NARRATOR", shots=["S04"],
         narration="Rule two. If it knocks three times, never answer.",
         sfx="Paper rustle. Three faint knocks buried in the drone on 'three times'. A single low piano note on 'never answer'.",
         music="Pulse continues.",
         onscreen="PAUSE-BAIT: the handwritten rules overlay (full text: SCRIPT.md, section 4) is tracked onto the paper and held 5.6-9.8 s (4.2 s). A red marker circle draws around rule 2 on 'Rule two'. During 5.6-9.8 s, center captions at y ≈ 1360 (bottom of the shared safe zone) and keep the rules overlay inside y 260-1250, so no caption covers a rule. Captions: RULE 2 / IF IT KNOCKS / 3 TIMES (red) / NEVER ANSWER (red).",
         emphasis=["three", "never", "answer"]),
    dict(dur=1.5, voice="NARRATOR", shots=["S04"],
         narration="Rule eight? Ripped in half.",
         sfx="Sharp paper rip on 'Ripped', then a low 'dun' stinger.",
         music="Pulse holds, then drops out on the stinger.",
         onscreen="Rules overlay still held; rule 8's half-line 'IF THE KNOCKING STOPS-' pulses red at the torn edge. Snap punch-in 100 to 125% onto the torn edge at 8.3 s (reads as a new shot; scale the clip and the overlay together). During 5.6-9.8 s, center captions at y ≈ 1360 (bottom of the shared safe zone) and keep the rules overlay inside y 260-1250, so no caption covers a rule. Captions: RULE 8? (red) / RIPPED / IN HALF.",
         emphasis=["eight", "ripped"]),
    dict(dur=2.7, voice="NARRATOR", shots=["S05"],
         narration="My roommate Brody doesn't read rules. He reads menus.",
         sfx="Cartoon slide-whistle down on 'menus'.",
         music="Hard switch to a goofy bouncy beat (royalty-free) for this beat and the next only.",
         onscreen="Name-tag pop-up with an arrow to Brody: 'BRODY - SURVIVAL SKILLS: 0'. Captions: MY ROOMMATE / BRODY (green) / DOESN'T READ / RULES / HE READS / MENUS (green).",
         emphasis=["Brody", "menus"]),
    dict(dur=2.1, voice="NARRATOR", shots=["S06"],
         narration="At two fifty-nine, he orders forty nuggets.",
         sfx="Two quick phone taps (in sync with the thumb), an original app ding, a cash-register cha-ching on 'forty nuggets'.",
         music="Goofy beat continues, then stops dead at 14.6 s.",
         onscreen="Phone overlay tracked onto the blank screen: made-up app card 'SNACKSPRINT - 40 PC NUGGETS - ORDER PLACED 2:59 AM' (no real logos). Corner clock reads '2:59 AM'. Captions: AT 2:59 / HE ORDERS / 40 NUGGETS (green).",
         emphasis=["forty", "nuggets"]),
    dict(dur=2.0, voice=None, shots=["S07"],
         narration="",
         sfx="One clock tick at 14.60, then the signature knock: KNOCK (14.90) ... KNOCK (15.45) ...... KNOCK (16.55, a beat late). Heavy, hollow, with a sub-bass thump on each.",
         music="Total music cut. Room tone and fridge hum only.",
         onscreen="Corner clock flips 2:59 to '3:00 AM' in red on the tick. Sound captions pop in sync with each knock: KNOCK. / KNOCK. / KNOCK. (third bigger, red). No other captions.",
         emphasis=[]),
    dict(dur=1.4, voice="BRODY", shots=["S08"],
         narration="Coming! Bro, that's my nuggets!",
         sfx="'Coming!' lands right on the tail of the late third knock. Fast heavy footsteps.",
         music="A fast panic string stab starts under him.",
         onscreen="Brody captions, all green: COMING! / BRO, THAT'S / MY NUGGETS!",
         emphasis=["Coming", "nuggets"]),
    dict(dur=1.7, voice="NARRATOR", shots=["S08"],
         narration="Rule two. Broken in one second.",
         sfx="Wrong-answer buzzer on 'Broken'. Footsteps continue.",
         music="String stab rising.",
         onscreen="Red stamp slams on screen at 18.4 s with a small shake: 'RULE 2: BROKEN'. After the slam, the stamp shrinks into a small top-right corner tally under the label, 'RULES BROKEN: 1', which stays until 54.0 s. Captions: RULE 2 / BROKEN (red) / IN 1 SECOND.",
         emphasis=["broken"]),
    dict(dur=1.1, voice="NARRATOR", shots=["S01"],
         narration="He grabs the knob.",
         sfx="The exact same doorknob-creak file as the hook, plus a deadbolt rattle.",
         music="Riser builds.",
         onscreen="Captions: HE GRABS / THE KNOB (red). Small corner pop: 'DON'T.'",
         emphasis=["knob"]),
    dict(dur=2.4, voice="NARRATOR", shots=["S09", "S09B"], cuts=[1.8],
         narration="I tackle him like he owes me money.",
         sfx="Whoosh on the hard cut, a heavy body thud, then two rubbery sandal bounces on the S09B insert (22.6 s).",
         music="Slow-motion bass drop on the cut, then the drone returns low.",
         onscreen="Picture: hard cut to the S09B sandal insert on 'money' (22.6-23.2 s). Captions: I TACKLE HIM / LIKE HE OWES / ME MONEY (yellow).",
         emphasis=["owes", "money"]),
    dict(dur=2.4, voice="DOOR-MOM", shots=["S10"],
         narration="Milo, sweetie, it's Mom. Open the door.",
         sfx="Mail-slot squeak as the flap lifts at the start; a metal CLACK as it drops at the end of the line.",
         music="Everything drops to a faint high whine under the voice.",
         onscreen="Door-voice captions: purple italic with a slight jitter: MILO, SWEETIE / IT'S MOM / OPEN THE DOOR (DOOR in red).",
         emphasis=["door"]),
    dict(dur=2.1, voice="NARRATOR", shots=["S11"],
         narration='Real moms don\'t knock. They text "outside."',
         sfx="Tiny comedic 'bwomp' right after 'outside'.",
         music="Drone low.",
         onscreen="Captions: REAL MOMS / DON'T KNOCK / THEY TEXT / \"OUTSIDE\" (yellow).",
         emphasis=["knock", "outside"]),
    dict(dur=1.8, voice="BRODY", shots=["S12"],
         narration="Bro, is your mom my driver?",
         sfx="No SFX. Brody is loud-whispering, genuinely confused.",
         music="Drone low.",
         onscreen="Brody captions, all green: BRO, IS / YOUR MOM / MY DRIVER?",
         emphasis=["driver"]),
    dict(dur=2.0, voice="DOOR-BRODY", shots=["S10"],
         narration="Yo, it's Brody. Let me in.",
         sfx="Mail-slot squeak, then CLACK. It heard Brody one second ago and is already wearing his voice.",
         music="Sub-bass swell.",
         onscreen="Purple jitter captions: YO, IT'S BRODY (BRODY in red) / LET ME IN.",
         emphasis=["Brody"]),
    dict(dur=1.8, voice="BRODY", shots=["S13"],
         narration="Wait. Is my voice that deep?",
         sfx="Quick record scratch on 'Wait'.",
         music="Music stops for the scratch, then a low heartbeat starts.",
         onscreen="Brody captions, all green: WAIT. / IS MY VOICE / THAT DEEP?",
         emphasis=["deep"]),
    dict(dur=2.7, voice="NARRATOR", shots=["S14"],
         narration="Under the door, two shadows. Way too far apart.",
         sfx="Heartbeat louder. A faint floorboard creak from outside the door.",
         music="Deep drone.",
         onscreen="Captions: UNDER THE DOOR / TWO SHADOWS / WAY TOO / FAR APART (red).",
         emphasis=["shadows", "far", "apart"]),
    dict(dur=1.2, voice=None, shots=["S15"],
         narration="",
         sfx="Two signature knocks: KNOCK (36.00) ... KNOCK (36.55), each with a shake. Then nothing where the late third knock should be.",
         music="Music and heartbeat cut completely. Only the fridge hum.",
         onscreen="Sound captions: KNOCK. / KNOCK. A knock counter appears top-center under the label: two filled white dots and one empty ring (o o _). The closet in the foreground still stands open a crack (no VFX on it).",
         emphasis=[]),
    dict(dur=1.5, voice="NARRATOR", shots=["S15"],
         narration="Two knocks. Two is legal.",
         sfx="Whispered, hopeful. Fridge hum only: this is exactly where the third knock should land, and it never does.",
         music="None.",
         onscreen="Knock counter holds at two of three. Captions: TWO KNOCKS / TWO IS LEGAL (yellow).",
         emphasis=["legal"]),
    dict(dur=1.4, voice="NARRATOR", shots=["S14"],
         narration="Then... the knocking stops.",
         sfx="A light-switch click as the hallway light under the door goes out. Fridge hum.",
         music="None.",
         onscreen="Captions: THEN... / THE KNOCKING / STOPS (red).",
         emphasis=["stops"]),
    dict(dur=1.8, voice="BRODY", shots=["S16"],
         narration="Bro. It left with my nuggets.",
         sfx="Whispering, devastated. A tiny low comedic 'womp'. Fridge hum.",
         music="None (last laugh before the drop).",
         onscreen="Brody captions, all green: BRO. / IT LEFT WITH / MY NUGGETS.",
         emphasis=["nuggets"]),
    dict(dur=2.7, voice="NARRATOR", shots=["S17"],
         narration="Now something slides out from under the closet door.",
         sfx="Slow paper scraping over wood. Fridge hum.",
         music="A thin, high, rising tone returns.",
         onscreen="Captions: NOW SOMETHING / SLIDES OUT / FROM UNDER THE / CLOSET DOOR (red).",
         emphasis=["closet"]),
    dict(dur=1.8, voice="NARRATOR", shots=["S17"],
         narration="The other half of rule eight.",
         sfx="Paper flutter. Fridge hum.",
         music="Rising tone climbs.",
         onscreen="Handwriting overlay tracked onto the scrap but defocused and too small to read (the punch-in shows there is writing, not what it says). Captions: THE OTHER HALF / OF RULE 8 (red).",
         emphasis=["eight"]),
    dict(dur=2.3, voice="NARRATOR", shots=["S18"],
         narration="If the knocking stops... it's already inside.",
         sfx="Near-whisper. The fridge hum cuts out abruptly on 'inside' (about 48.5 s), leaving dead silence.",
         music="Rising tone hard-stops with the fridge hum.",
         onscreen="No captions in this beat: the rule-eight overlay is the caption. It builds center screen in sync with the whisper: '8. IF THE KNOCKING STOPS...' on the first word (46.4 s), 'IT'S ALREADY' after the pause, then 'INSIDE' (red, punch-zoom) on the word itself, together with the fridge-hum cut.",
         emphasis=["already", "inside"]),
    dict(dur=1.5, voice=None, shots=["S19"],
         narration="",
         sfx="1.0 s of total dead silence (1.2 s counting the fridge cut at 48.5), then THE MISSING THIRD KNOCK at 49.70: one huge, dry, close KNOCK from inside the closet with no reverb, slats rattling, a sub-bass drop ringing about 1 s.",
         music="None.",
         onscreen="Huge sound caption 'KNOCK.' (red, hard screen shake) at 49.7 s. The knock counter's third dot fills red, then the counter disappears.",
         emphasis=[]),
    dict(dur=1.7, voice="INSIDE-MOM", shots=["S19"],
         narration="Sweetie... you let me in.",
         sfx="A tiny brass 'tick' as the glint appears.",
         music="None; a faint high tone fades up.",
         onscreen="VFX: one round brass lens glint (24-36 px core, soft 80-100 px brass bloom) appears between two slats at 50.4 s, high up, at the height of something very tall, and blinks once (3-frame dip at 51.3 s). Captions in red italic: SWEETIE... / YOU LET / ME IN.",
         emphasis=["sweetie", "in"]),
    dict(dur=2.1, voice="NARRATOR", shots=["S20"],
         narration="Of course, Brody's already turning the knob.",
         sfx="Exasperated and fast. Slow knob creak; Milo's heartbeat pounding.",
         music="High violin tremolo rising.",
         onscreen="Captions: OF COURSE / BRODY'S / ALREADY / TURNING / THE KNOB (red). Small corner pop: 'BRODY NO.'",
         emphasis=["Brody's", "knob"]),
    dict(dur=0.5, voice=None, shots=["S20"], freeze=True,
         narration="",
         sfx="FREEZE STINGER on the freeze frame: a sharp string screech plus a deep boom, then silence except one slow heartbeat.",
         music="Stinger only.",
         onscreen="FREEZE-FRAME on the last frame of S20 (knob half-turned, glint between the slats). Red flash for 2-4 frames at 60%, settling to a 15-20% red tint plus vignette; quick 100 to 120% punch-in on the knob; small red circle around the glint. On this same stinger frame (54.0 s) the CTA card '1K LIKES = PART 2' ('1K' in yellow) pops in center screen with a bounce and stays to the end (4.5 s on screen). Top label, corner tally and captions off.",
         emphasis=[]),
    dict(dur=4.0, voice="NARRATOR", shots=["S20"], freeze=True,
         narration="Hit one thousand likes for part two. Before Brody opens that door.",
         sfx="Same narrator speed, a touch lower. Slow heartbeat under the line. Hard cut to silence at 58.5 s so the loop drops straight into the opening knock.",
         music="Low drone under the CTA, cut clean at the end.",
         onscreen="CTA END CARD: the '1K LIKES = PART 2' card (up since 54.0 s) pulses gently, with a small generic heart icon; from 54.5 s the freeze under it is darkened (brightness -40) and slightly blurred. Captions below the card: HIT / 1,000 LIKES (yellow) / FOR PART 2 / BEFORE BRODY / OPENS / THAT DOOR (red).",
         emphasis=["thousand", "likes", "two"]),
]

# ---------------------------------------------------------------- SHOTS
# chars / sets = which lock paragraphs are pasted verbatim (in this order) into the prompt and the start frame.
# refs = images attached in the image tool to build the start frame (max 3).
# video_refs = images attached next to the start frame in an Omni video generation (max 2: 3 images in all).
# still + frame1 = the START FRAME text (frame 1 only, nothing moving, no Audio line).
# insert=True: a sub-second prop insert (allowed under 1.5 s of use).
# fallback = dict(action, and optionally chars / sets / light / frame1 that differ from the main shot).
SHOTS = {
    "S01": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY", "REF-DOOR"], video_refs=["REF-BRODY", "REF-DOOR"],
        camera="Extreme close-up on the front doorknob, locked-off, very slow push-in.",
        framing="Vertical 9:16 extreme close-up of a front doorknob in near-darkness, static locked-off camera with a very slow push-in.",
        still="Vertical 9:16 still image: extreme close-up of a front doorknob in near-darkness.",
        chars=["BRODY_HAND"], sets=["DOOR"],
        action="Show only Brody's right hand and forearm. His hand with the bright orange wristband is already resting on the round brass doorknob. The only movement: the knob turns slowly a quarter turn while the hand barely moves. Only this one hand is in frame.",
        frame1="Brody's right hand with the bright orange wristband resting on the round brass doorknob, fingers closed around it, knob not yet turned. Only this one hand and forearm are in frame.",
        light="The only light is the thin strip of warm orange hallway light leaking under the door, rim-lighting the hand and the brass; everything else is near-black.",
        audio="one heavy knock on a wooden door, then a slow doorknob creak; no music, no speech.",
        neg_extra="face, full body, a second hand",
        edit="Use the 1.45 s segment where the knob is visibly turning, for both the hook (0:00.0-0:01.45) and B11 (0:19.7-0:20.8, the first 1.1 s of the same segment), so viewers recognize it; speed-ramp to 1.5x if the turn starts late. Cut out of the hook exactly on the late third knock. Never show Brody's face.",
        fallback=None),
    "S02": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-MILO"], video_refs=["REF-MILO"],
        camera="Close-up, slow push-in.",
        framing="Vertical 9:16 close-up of Milo's face in a pitch-dark room, slow push-in.",
        still="Vertical 9:16 still image: close-up of Milo's face in a pitch-dark room.",
        chars=["MILO"], sets=["PHONE"],
        action="Milo stands frozen, holding his phone low at chest height. He does not move; the camera slowly pushes in. His printed face decal stays exactly the same. Background: a dark, out-of-focus apartment living room.",
        frame1="Milo stands frozen, holding his phone low at chest height, its screen glowing up at his face. Background: a dark, out-of-focus apartment living room.",
        light="Cold blue phone glow from below on his face is the only light; the background is deep black.",
        audio="quiet room tone; no music, no speech.",
        neg_extra="",
        edit="Cut in on the late third knock. The slow push-in is the only movement; add a creep zoom 100 to 108% in the edit.",
        fallback=None),
    "S03": dict(gen=6, model="Omni Flash 1.2", takes=3, refs=["REF-MILO", "REF-SET", "REF-NOTE"], video_refs=["REF-MILO", "REF-NOTE"],
        camera="Medium shot from beside the fridge, looking back across the living room at Milo, slow push-in.",
        framing="Vertical 9:16 medium shot from beside an old fridge in a dark kitchen corner, looking back across the dark living room at Milo, slow push-in.",
        still="Vertical 9:16 still image: medium shot from beside an old fridge in a dark kitchen corner, looking back across the dark living room at Milo.",
        chars=["MILO"], sets=["NOTE", "SET", "CLOSET", "PHONE"],
        action="Milo raises his phone and shines its flashlight at the fridge door at the left edge of frame; the white beam lights the edge of the taped note in the left foreground and spills back onto his face and hoodie. Deep in the softly out-of-focus background behind him, in the entry hallway, the white slatted closet door stands open a few centimeters, with pure darkness in the gap; a faint cold sliver of moonlight from the living-room blinds falls across the closet door so the dark gap reads. Slow, minimal movement.",
        frame1="Milo stands a few steps from the fridge, holding his phone at chest height with its flashlight on, the white beam pointing at the floor in front of him and spilling a little light onto his face and hoodie. The fridge door with the taped note is at the left edge of frame. Deep in the softly out-of-focus background behind him, in the entry hallway, the white slatted closet door stands open a few centimeters, with pure darkness in the gap; a faint cold sliver of moonlight from the living-room blinds falls across the closet door so the dark gap reads.",
        light="The phone flashlight is the key light; the only other light is a faint cold sliver of moonlight from the living-room blinds falling across the closet door far behind him.",
        audio="a fridge hum and a flashlight click; no music, no speech.",
        neg_extra="writing on the paper",
        edit="REWATCH BAIT: the closet stays open a crack with pure darkness in the gap; composite nothing into it. The moonlight sliver is what makes the gap read on a phone, so keep a take where it shows. The closet must read as OPEN a crack here; it is shut from 0:40.1 on (comment bait: who closed it?).",
        fallback=None),
    "S04": dict(gen=6, model="Veo 3.1 Lite", takes=2, refs=["REF-NOTE", "REF-MILO"], video_refs=[],
        camera="Insert close-up on the whole note, static locked-off.",
        framing="Vertical 9:16 insert close-up of the whole note taped to a fridge door, static locked-off camera.",
        still="Vertical 9:16 still image: insert close-up of the whole note taped to a fridge door.",
        chars=["MILO_HAND"], sets=["NOTE"],
        action="The whole note fills the frame, from the top line to the jagged torn bottom edge, under a steady white phone-flashlight beam. Milo's tan blocky thumb and the cuff of his charcoal hoodie sleeve rest on the torn edge. The only movement: the thumb slides slowly along the rip. The paper stays completely blank, and only Milo's thumb and sleeve cuff are in frame.",
        frame1="The whole note fills the frame, from the top line to the jagged torn bottom edge, under a steady white phone-flashlight beam. Milo's tan blocky thumb and the cuff of his charcoal hoodie sleeve rest at the left end of the torn edge. The paper is completely blank, and only Milo's thumb and sleeve cuff are in frame.",
        light="Only the white flashlight beam; the kitchen around it is dark.",
        audio="soft paper rustle; no music, no speech.",
        neg_extra="writing on the paper, handwriting, face",
        edit="The paper must stay blank. The camera is locked off, so the rules overlay pins to the paper with a simple position track for 0:05.6-0:09.8 (4.2 s). Red marker circle draws around rule 2 on 'Rule two'; the rule 8 half-line pulses red on 'Rule eight'. At 0:08.3, snap punch-in 100 to 125% onto the torn edge (scale the clip and the overlay together, as one compound clip): it reads as a new shot and replaces the old camera tilt. For this whole shot keep the overlay inside y 260-1250 and the captions centered at y ≈ 1360. If the AI scribbles fake writing, keep it faint and cover it with the overlay.",
        fallback=None),
    "S05": dict(gen=6, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY", "REF-SET"], video_refs=["REF-BRODY", "REF-SET"],
        camera="Medium-wide, static.",
        framing="Vertical 9:16 medium-wide shot of the living-room couch at night, static camera; the entry hallway is out of frame.",
        still="Vertical 9:16 still image: medium-wide shot of the living-room couch at night; the entry hallway is out of frame.",
        chars=["BRODY"], sets=["SET", "PHONE"],
        action="Brody lies on his back along the worn beige couch with his legs up on the armrest, holding his glowing phone above his face with both hands, grinning and happily wiggling his feet. Slow, minimal movement.",
        frame1="Brody lies on his back along the worn beige couch with his legs up on the armrest, holding his glowing phone above his face with both hands.",
        light="The cold blue glow of his phone screen on his face is the only light; the room around him is dark.",
        audio="soft phone taps; no music, no speech.",
        neg_extra="",
        edit="Name-tag pop-up 'BRODY - SURVIVAL SKILLS: 0' with an arrow. Snap zoom 100 to 125% on 'menus'.",
        fallback=dict(action="Brody sits upright on the worn beige couch holding his glowing phone in both hands, grinning, rocking happily from side to side. Slow, minimal movement.",
                      frame1="Brody sits upright on the worn beige couch holding his glowing phone in both hands.")),
    "S06": dict(gen=4, model="Veo 3.1 Lite", takes=2, refs=["REF-BRODY"], video_refs=[],
        camera="Close-up on Brody's hand and phone from just behind it, looking down at the screen, static.",
        framing="Vertical 9:16 close-up on Brody's hand and phone from just behind it, looking down at the screen, static camera.",
        still="Vertical 9:16 still image: close-up on Brody's hand and phone from just behind it, looking down at the screen.",
        chars=["BRODY_HAND"], sets=["PHONE"],
        action="Show only Brody's right hand with the bright orange wristband holding a plain black phone; his blocky thumb taps the blank glowing screen twice. The screen is a plain, evenly glowing blank rectangle. Only his hand and the phone are in frame, against a dark, out-of-focus couch cushion.",
        frame1="Brody's right hand with the bright orange wristband holds a plain black phone, his blocky thumb resting just above the screen. The screen is a plain, evenly glowing blank rectangle. Only his hand and the phone are in frame, against a dark, out-of-focus couch cushion.",
        light="The blank white-blue screen glow is the only light.",
        audio="two phone taps; no music, no speech.",
        neg_extra="app interface, icons, face",
        edit="Track the made-up app card onto the blank screen: 'SNACKSPRINT - 40 PC NUGGETS - ORDER PLACED 2:59 AM'. Corner clock 2:59 AM.",
        fallback=None),
    "S07": dict(gen=6, model="Veo 3.1 Lite", takes=2, refs=["REF-DOOR"], video_refs=[],
        camera="Medium, locked-off, from the middle of the entry hallway at the front door.",
        framing="Vertical 9:16 medium static locked-off shot of the front door from the middle of the entry hallway; the couch and kitchen are out of frame.",
        still="Vertical 9:16 still image: medium shot of the front door from the middle of the entry hallway; the couch and kitchen are out of frame.",
        chars=[], sets=["DOOR"],
        action="The front door shudders slightly in its frame three separate times, as if struck from outside, and a little dust drifts down from the top of the door frame; the strip of light under the door flickers with each hit. Nothing else moves. Only the door, the off-white hallway walls and the floor are in frame.",
        frame1="The front door stands closed and still, the warm orange strip of light glowing steadily in the gap under it. Only the door, the off-white hallway walls and the dark wooden floor are in frame.",
        light="The only light is the warm orange strip leaking under the front door.",
        audio="three slow, heavy knocks on a wooden door, the third one late; no music, no speech.",
        neg_extra="people, characters",
        edit="Build the start frame from REF-DOOR only. The AI's knock timing will not match: use the signature knock SFX and add a 6-10 frame shake plus a 100 to 103% scale bump on each knock. Clock overlay flips 2:59 to 3:00 AM (red) on the tick at 0:14.6.",
        fallback=None),
    "S08": dict(gen=6, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY", "REF-SET", "REF-DOOR"], video_refs=["REF-BRODY", "REF-DOOR"],
        camera="Medium-wide, static, from behind the couch.",
        framing="Vertical 9:16 medium-wide static shot from behind the couch, looking toward the front door.",
        still="Vertical 9:16 still image: medium-wide shot from behind the couch, looking down the short entry hallway toward the front door.",
        chars=["BRODY"], sets=["SET", "DOOR"],
        action="Brody, seen from behind, is already standing in the entry hallway and takes three quick steps toward the front door with both arms raised. He is seen only from behind. On the hallway's right wall, the white slatted closet door still stands open a few centimeters, pure darkness in the gap.",
        frame1="Brody stands in the entry hallway, seen from behind, both arms raised, facing the front door a few steps ahead of him. He is seen only from behind. On the hallway's right wall, the white slatted closet door still stands open a few centimeters, pure darkness in the gap.",
        light="The warm orange strip under the front door silhouettes him; the rest of the room is dark.",
        audio="three quick footsteps on a wooden floor; no music, no speech.",
        neg_extra="face",
        edit="Cut in on the late third knock; 'Coming!' starts on the cut. Red stamp 'RULE 2: BROKEN' slams in at 0:18.4, then shrinks into the corner tally 'RULES BROKEN: 1'. The closet must still read open a crack here; it is shut from 0:40.1 on. If the start frame renders it shut (REF-SET has no closet state), re-roll the start frame.",
        fallback=dict(action="Brody, seen from behind, stands in the entry hallway facing the front door with both arms raised. Slow, minimal movement. He is seen only from behind. On the hallway's right wall, the white slatted closet door still stands open a few centimeters, pure darkness in the gap.")),
    "S09": dict(gen=4, model="Omni Flash 1.2", takes=4, refs=["REF-MILO", "REF-BRODY", "REF-SET"], video_refs=["REF-MILO", "REF-BRODY"],
        camera="Overhead, looking straight down at the hallway floor, static.",
        framing="Vertical 9:16 overhead shot looking straight down at the dark wooden floor of the entry hallway, static camera.",
        still="Vertical 9:16 still image: overhead shot looking straight down at the dark wooden floor of the entry hallway.",
        chars=["MILO", "BRODY_BAREFOOT"], sets=["SET"],
        action="Milo and Brody lie still on their backs side by side on the floor, an arm's length apart, dazed. Brody's feet are bare. Slow, minimal movement.",
        frame1="Milo and Brody lie still on their backs side by side on the floor, an arm's length apart, dazed. Brody's feet are bare, and the floor around them is empty.",
        light="The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark.",
        audio="a soft thud on a wooden floor; no music, no speech.",
        neg_extra="characters touching, hugging, fighting",
        edit="NEVER generate the tackle itself. Hard cut from S01 to this aftermath with a whoosh, a heavy thud and a 2-frame speed ramp. Snap zoom on 'owes', then hard cut to the S09B sandal insert on 'money' (0:22.6).",
        fallback=dict(action="Brody lies still on his back on the dark wooden floor, dazed. His feet are bare. Slow, minimal movement.",
                      chars=["BRODY_BAREFOOT"],
                      frame1="Brody lies still on his back on the dark wooden floor, dazed, his feet bare; the floor around him is empty.")),
    "S09B": dict(gen=4, model="Veo 3.1 Lite", takes=2, refs=["REF-BRODY"], video_refs=[], insert=True,
        camera="Overhead insert looking straight down at the hallway floor, static.",
        framing="Vertical 9:16 overhead insert shot looking straight down at the dark wooden floor of the entry hallway, static camera.",
        still="Vertical 9:16 still image: overhead insert looking straight down at the dark wooden floor of the entry hallway.",
        chars=[], sets=[],
        action="A blue slide sandal and a green slide sandal drop into frame from above and bounce on the dark wooden floor of the entry hallway, then lie still. Only the two sandals and the floorboards are in frame.",
        frame1="A blue slide sandal and a green slide sandal hang in mid-air just inside the top of the frame, above the empty floorboards. Only the two sandals and the floorboards are in frame.",
        light="The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark.",
        audio="two rubbery sandal bounces on a wooden floor; no music, no speech.",
        neg_extra="characters, people, feet, legs, hands",
        edit="0.6 s insert: hard cut in on 'money' at 0:22.6 and use the frames where the sandals land and bounce, synced to the two rubbery bounces. REF-BRODY is attached only for the sandal colors (blue and green). If the bounce morphs, skip the generation and composite two sandal cutouts from REF-BRODY in CapCut with a keyframed bounce.",
        fallback=None),
    "S10": dict(gen=6, model="Veo 3.1 Lite", takes=2, refs=["REF-DOOR"], video_refs=[],
        camera="Low angle from the hallway floor up at the mail slot, static.",
        framing="Vertical 9:16 low-angle shot from the floor of the entry hallway up at the front door's mail slot, static camera.",
        still="Vertical 9:16 still image: low-angle shot from the floor of the entry hallway up at the front door's mail slot.",
        chars=[], sets=["DOOR"],
        action="The brass mail-slot flap at waist height slowly lifts open a few centimeters by itself, showing only darkness behind it, and stays open. Nothing else moves.",
        frame1="The brass mail-slot flap at waist height is fully closed.",
        light="Warm orange hallway light leaking under the door; everything else is dark.",
        audio="a slow, squeaky metal hinge; no music, no speech.",
        neg_extra="hands, fingers, eyes in the slot, characters",
        edit="Used twice: 0:23.2-0:25.6 (Mom's voice) and 0:29.5-0:31.5 (Brody's copied voice), the second time punched in to 115% so it reads as a new angle. The flap is its mouth: squeak on the lift, metal CLACK at the end of each line. For each CLACK, play the last 6 frames of the lift reversed at 3x so the flap snaps shut on the sound. If you use the fallback (flap already open), make each CLACK by hard-cutting to the main START FRAME still (flap closed) for 4-6 frames on the sound.",
        fallback=dict(action="The brass mail-slot flap is already open a few centimeters; only a faint flicker of darkness moves behind it. Nothing else moves.",
                      frame1="The brass mail-slot flap at waist height is already open a few centimeters, with solid darkness behind it.")),
    "S11": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-MILO"], video_refs=["REF-MILO"],
        camera="Close-up at floor level, static.",
        framing="Vertical 9:16 close-up at floor level, static camera.",
        still="Vertical 9:16 still image: close-up at floor level.",
        chars=["MILO"], sets=["PHONE"],
        action="Milo lies on the dark wooden floor propped up on one elbow, holding his phone. He slowly turns his head to look straight into the camera, then holds perfectly still. His printed face decal stays exactly the same; only his head moves. Slow, minimal movement.",
        frame1="Milo lies on the dark wooden floor propped up on one elbow, holding his phone, his head turned three-quarters away from the camera.",
        light="Cold blue phone glow from below is the only light.",
        audio="quiet room tone; no music, no speech.",
        neg_extra="",
        edit="Hold on the deadpan stare: the flat-mouth decal does the work. Tiny 'bwomp' after 'outside'.",
        fallback=None),
    "S12": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY"], video_refs=["REF-BRODY"],
        camera="Medium close-up at floor level, static.",
        framing="Vertical 9:16 medium close-up at floor level, static camera.",
        still="Vertical 9:16 still image: medium close-up at floor level.",
        chars=["BRODY_BAREFOOT"], sets=["PHONE"],
        action="Brody is already sitting up on the dark wooden floor. He slowly raises one arm and points toward the front door off-camera right. His printed grin decal stays exactly the same. Slow, minimal movement.",
        frame1="Brody sits up on the dark wooden floor, holding his glowing phone in one hand, his other arm resting at his side.",
        light="Cold blue glow from the phone in his other hand is the only light.",
        audio="quiet room tone; no music, no speech.",
        neg_extra="",
        edit="Straight cut, no zoom: let the confusion play.",
        fallback=None),
    "S13": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY"], video_refs=["REF-BRODY"],
        camera="Medium close-up at floor level, slow push-in.",
        framing="Vertical 9:16 medium close-up at floor level, slow push-in.",
        still="Vertical 9:16 still image: medium close-up at floor level.",
        chars=["BRODY_BAREFOOT"], sets=["PHONE"],
        action="Brody sits on the dark wooden floor, slowly raises one blocky hand and points at his own face, then freezes with his head tilted back slightly. His printed grin decal stays exactly the same. Slow, minimal movement.",
        frame1="Brody sits on the dark wooden floor with his glowing phone in his lap, both blocky hands resting on his knees.",
        light="Cold blue glow from the phone in his lap is the only light.",
        audio="quiet room tone; no music, no speech.",
        neg_extra="",
        edit="Record scratch on 'Wait' with a 2-frame freeze; snap zoom 100 to 125% on 'deep'.",
        fallback=None),
    "S14": dict(gen=8, model="Veo 3.1 Lite", takes=3, refs=["REF-DOOR"], video_refs=[],
        camera="Extreme low-angle POV flat on the floor, looking at the gap under the front door, static.",
        framing="Vertical 9:16 extreme low-angle POV lying flat on the floor, looking along the floorboards at the gap under the front door, static camera.",
        still="Vertical 9:16 still image: extreme low-angle POV lying flat on the floor, looking along the floorboards at the gap under the front door.",
        chars=[], sets=["DOOR"],
        action="The warm orange light in the gap under the door is blocked by two dark foot shadows, one at each far edge of the door, impossibly far apart. They hold perfectly still for a few seconds, then the light under the door clicks off to black while they are still there. Only the two still shadows and the light strip are visible in the gap.",
        frame1="The warm orange light in the gap under the door is blocked by two dark foot shadows, one at each far edge of the door, impossibly far apart. Only the two still shadows and the light strip are visible in the gap.",
        light="Only the warm orange strip of hallway light under the door.",
        audio="a faint floorboard creak outside, then a light-switch click; no music, no speech.",
        neg_extra="creature, characters",
        edit="Used twice: the still shadows at 0:33.3-0:36.0, then the light-off at 0:38.7-0:40.1, with the shadows still in place when the strip goes black (the Guest is never seen moving in light). If the AI will not kill the light, keyframe the light strip's brightness to zero on the click.",
        fallback=dict(action="Two dark foot shadows, impossibly far apart, one at each far edge of the door, stand perfectly still in the warm light under the door. Nothing moves. Only the two still shadows and the light strip are visible in the gap.")),
    "S15": dict(gen=4, model="Veo 3.1 Lite", takes=2, refs=["REF-SET", "REF-DOOR", "REF-CLOSET"], video_refs=[],
        camera="Wide low-angle POV of someone lying on the hallway floor, locked-off, closet in the right foreground.",
        framing="Vertical 9:16 wide low-angle POV of someone lying on the entry-hallway floor, static locked-off camera.",
        still="Vertical 9:16 still image: wide low-angle POV of someone lying on the entry-hallway floor.",
        chars=[], sets=["SET", "DOOR", "CLOSET"],
        action="The front door is at the end of the hallway and the white slatted closet door is close by on the right wall in the foreground, standing open a crack with pure darkness in the gap. The front door shudders twice in its frame, as if struck from outside, then everything goes completely still. Only the two doors, the walls and the floor are in frame.",
        frame1="The front door is at the end of the hallway and the white slatted closet door is close by on the right wall in the foreground, standing open a crack with pure darkness in the gap. Everything is still. Only the two doors, the walls and the floor are in frame.",
        light="Only the warm orange strip under the front door; a faint cold sliver of moonlight falls across the closet door so its dark gap reads.",
        audio="two slow, heavy knocks on a wooden door, then silence; no music, no speech.",
        neg_extra="people, characters",
        edit="This shot ESTABLISHES THE CLOSET right next to the boys before the payoff, still standing open a crack (the moonlight sliver makes the gap read; re-roll if it renders shut). Shake on both knocks, then hold dead still while 'Two knocks. Two is legal.' plays and the third knock never comes. Composite nothing into the gap: the Late Guest is still at the front door here (its foot shadows are under it until the light dies at 0:39.3).",
        fallback=None),
    "S16": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY", "REF-CLOSET"], video_refs=["REF-BRODY", "REF-CLOSET"],
        camera="Medium close-up at floor level, static.",
        framing="Vertical 9:16 medium close-up at floor level, static camera.",
        still="Vertical 9:16 still image: medium close-up at floor level.",
        chars=["BRODY_BAREFOOT"], sets=["PHONE", "CLOSET"],
        action="Brody sits slumped on the dark wooden floor, hugging his glowing phone to his chest with both arms, head drooping, shoulders slumped. His printed grin decal stays exactly the same. Behind him, slightly out of focus, the white slatted closet door is fully shut. Slow, minimal movement.",
        frame1="Brody sits slumped on the dark wooden floor, hugging his glowing phone to his chest with both arms, head drooping, shoulders slumped. Behind him, slightly out of focus, the white slatted closet door is fully shut.",
        light="Cold blue phone glow under his chin is the only light, faintly catching the closet slats behind him; the light under the front door is now off.",
        audio="silence with a faint fridge hum; no music, no speech.",
        neg_extra="",
        edit="Tiny low 'womp'. Last laugh before the drop: no zoom. REWATCH BAIT: the closet behind Brody is now SHUT (it was open a crack at 0:04 and 0:36; who closed it?). At 0:40.6-0:40.93 composite one tiny round brass glint (6-10 px on 1080 width) between two slats, high up, for exactly 10 frames. No sound, no arrows, no circles. It comes after the invitation (0:16.6, rule 3) and right after the hallway light died at 0:39.3: it changed doors in the dark, unseen (rules 4 and 6).",
        fallback=None),
    "S17": dict(gen=6, model="Omni Flash 1.2", takes=5, refs=["REF-CLOSET", "REF-GUEST", "REF-NOTE"], video_refs=["REF-CLOSET", "REF-NOTE"],
        camera="Low close-up at floor level on the bottom of the closet door, static.",
        framing="Vertical 9:16 low close-up at floor level on the bottom edge of the closet door, static camera.",
        still="Vertical 9:16 still image: low close-up at floor level on the bottom edge of the closet door.",
        chars=["MONSTER_FINGER"], sets=["CLOSET", "SCRAP"],
        action="The closet door is fully shut. Show only the tip of one extra-long putty-gray blocky finger: it stays inside the pitch-black gap under the closet door, barely visible, and slowly pushes the torn strip of yellowed lined paper out of the gap; only the paper slides out across the lit wooden floor toward the camera, and the fingertip withdraws into the dark without ever entering the light. Everything except the single fingertip stays hidden in the solid black gap.",
        frame1="The closet door is fully shut. The torn strip of yellowed lined paper is already half out of the black gap under the door; at its far end, just inside the pitch-black gap and barely visible, one long putty-gray fingertip touches it. Everything except the single fingertip stays hidden in the solid black gap.",
        light="A white phone-flashlight beam from off-camera lights the floor and the paper; the gap under the door stays black.",
        audio="slow paper scraping over wood; no music, no speech.",
        neg_extra=None,
        edit="Do not attach REF-GUEST to the video generation: it only helps build the start frame, and a full-body creature reference raises the odds of a full reveal. Budget 5 takes (the guide's 4-5 for a partial creature reveal). Use 0:41.9-0:44.6 for the push and withdraw, then 0:44.6-0:46.4 punched in to 125% on the scrap lying still, with its handwriting overlay defocused and too small to read. If the finger looks human, use a take where it is only a gray silhouette inside the gap, or use the fallback (paper slides alone).",
        fallback=dict(action="The closet door is fully shut. The torn strip of yellowed lined paper slides slowly out from the black gap under the closet door by itself, across the wooden floor toward the camera, and stops. Nothing else moves. The gap under the door stays solid black.",
                      chars=[],
                      frame1="The closet door is fully shut. The torn strip of yellowed lined paper sits at the edge of the black gap under the door, barely out of it. The gap under the door stays solid black.")),
    "S18": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-MILO"], video_refs=["REF-MILO"],
        camera="Close-up, static.",
        framing="Vertical 9:16 close-up, static camera.",
        still="Vertical 9:16 still image: close-up.",
        chars=["MILO"], sets=["PHONE"],
        action="Milo kneels on the dark floor holding his phone; its glow lights his face from below. He slowly turns his head over his shoulder toward the closet door beside him. His printed face decal stays exactly the same; only his head and shoulders move.",
        frame1="Milo kneels on the dark floor holding his phone; its glow lights his face from below. He faces the camera, his head not yet turned.",
        light="Cold blue phone glow is the only light.",
        audio="dead silence; no music, no speech.",
        neg_extra="",
        edit="The rule-eight overlay builds center screen word by word with the whisper (0:46.4-0:48.7); punch-zoom on 'inside'. The fridge hum cuts out on 'inside' (about 0:48.5): that is the cue for 1.2 s of dead silence before the closet knock at 0:49.7.",
        fallback=None),
    "S19": dict(gen=4, model="Veo 3.1 Lite", takes=3, refs=["REF-CLOSET"], video_refs=[],
        camera="Medium shot of the shut closet door, very slow push-in toward the slats.",
        framing="Vertical 9:16 medium shot of the shut closet door in a pitch-dark hallway, static camera with a very slow push-in toward the slats.",
        still="Vertical 9:16 still image: medium shot of the shut closet door in a pitch-dark hallway.",
        chars=[], sets=["CLOSET"],
        action="The white slatted closet door is fully shut, with thin black gaps between the slats. The slats rattle hard once, as if struck from inside, then everything goes perfectly still. The gaps between the slats stay solid black.",
        frame1="The white slatted closet door is fully shut and still, with thin black gaps between the slats. The gaps between the slats stay solid black.",
        light="A low, slightly shaky white phone-flashlight beam from off-camera is the only light.",
        audio="one huge, dry knock on hollow wood, slats rattling; no music, no speech.",
        neg_extra="eyes, faces, creature, hands, open closet",
        edit="0:48.7-0:51.9. Dead silence 0:48.7-0:49.7, then THE knock at 0:49.7 with the hardest shake of the episode. On the mom whisper, composite ONE round brass lens glint between two slats, high up at the height of something very tall, at 0:50.4 (24-36 px core with a soft 80-100 px brass bloom), and fake one blink with a 3-frame dip at 0:51.3. Never generate the creature here. If you use the static fallback, create the rattle in the edit with a 6-frame shake on the knock.",
        fallback=dict(action="The white slatted closet door is fully shut in the dark, with thin black gaps between the slats. Nothing moves. The gaps between the slats stay solid black.")),
    "S20": dict(gen=6, model="Omni Flash 1.2", takes=4, refs=["REF-BRODY", "REF-MILO", "REF-CLOSET"], video_refs=["REF-BRODY", "REF-MILO"],
        camera="Medium-wide, static, down the dark entry hallway.",
        framing="Vertical 9:16 medium-wide static shot down the dark entry hallway.",
        still="Vertical 9:16 still image: medium-wide shot down the dark entry hallway.",
        chars=["BRODY_BAREFOOT", "MILO"], sets=["CLOSET", "SET", "PHONE"],
        action="Brody stands at the shut white slatted closet door, seen from behind at a three-quarter angle, with his right hand and bright orange wristband on its small round brass knob, slowly turning it. A few steps behind him, Milo kneels on the floor frozen mid-reach, one arm stretched toward Brody, with an arm's length of empty air between them. The closet door stays shut. Slow, minimal movement.",
        frame1="Brody stands at the shut white slatted closet door, seen from behind at a three-quarter angle, his feet bare, with his right hand and bright orange wristband on its small round brass knob, the knob not yet turned. A few steps behind him, Milo kneels on the floor frozen mid-reach, one arm stretched toward Brody, with an arm's length of empty air between them.",
        light="The cold white beam of the phone in Milo's other hand is the only light, throwing long shadows across the closet slats.",
        audio="a slow doorknob creak; no music, no speech.",
        neg_extra="characters touching, open closet, creature",
        edit="Budget 4 takes. Use 2.1 s (0:51.9-0:54.0), then FREEZE the last frame (knob half-turned) for the stinger and the CTA (0:54.0-0:58.5): red flash, tint, vignette, 100 to 120% punch-in on the knob, the brass glint composited between the slats (same size as in S19), and the '1K LIKES = PART 2' card popping in on the stinger frame at 0:54.0; from 0:54.5 darken -40 and blur slightly under the card.",
        fallback=dict(action="Brody stands alone at the shut white slatted closet door, seen from behind at a three-quarter angle, with his right hand and bright orange wristband on its small round brass knob, slowly turning it. The closet door stays shut. Slow, minimal movement.",
                      chars=["BRODY_BAREFOOT"], sets=["CLOSET", "SET"],
                      light="A cold white phone-flashlight beam from off-camera behind him is the only light, throwing long shadows across the closet slats.",
                      frame1="Brody stands alone at the shut white slatted closet door, seen from behind at a three-quarter angle, his feet bare, with his right hand and bright orange wristband on its small round brass knob, the knob not yet turned.")),
}

SUMMARY = {
    "S01": "Brody's orange-wristband hand already on the front doorknob; the knob turns (flash-forward, then the real moment).",
    "S02": "Milo frozen in the dark, lit by his phone; slow push-in.",
    "S03": "Reverse angle from the fridge: Milo's flashlight finds the note; behind him the closet is open a crack, caught by moonlight.",
    "S04": "The whole blank note, locked off; Milo's thumb slides along the torn edge (rules overlay).",
    "S05": "Brody sprawled on the couch, phone over his face, wiggling his feet.",
    "S06": "Brody's thumb taps a blank glowing phone twice (order overlay).",
    "S07": "The front door, from mid-hallway, shudders on three knocks.",
    "S08": "Brody, already in the hallway, rushes the front door, seen from behind; the closet is still open a crack.",
    "S09": "Aftermath: both boys flat on the floor, Brody barefoot.",
    "S09B": "Insert: Brody's blue and green slides drop and bounce (on 'money').",
    "S10": "The mail-slot flap lifts by itself: the door's mouth.",
    "S11": "Milo on the floor turns to camera, deadpan.",
    "S12": "Brody, sitting up, points at the door.",
    "S13": "Brody points at his own face, then freezes.",
    "S14": "POV under the door: two shadows too far apart, until the light dies.",
    "S15": "Low wide POV: the front door shudders twice; the closet in the foreground still stands open a crack.",
    "S16": "Brody hugs his phone, slumped; the closet behind him is now shut (10-frame glint plant).",
    "S17": "From inside the dark gap, one gray fingertip pushes the torn strip out from under the closet.",
    "S18": "Milo slowly turns his head toward the closet.",
    "S19": "The shut closet's slats rattle once from inside (glint added in the edit).",
    "S20": "Brody turns the closet knob while Milo reaches; freeze-frame.",
}
