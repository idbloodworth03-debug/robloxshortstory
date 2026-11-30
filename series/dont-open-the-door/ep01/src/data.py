# Single source of truth for Don't Open The Door, Episode 1 ("Three Knocks").
# build.py turns this into beats.json, SCRIPT.md, SHOTS.md and the lock sections of SERIES_BIBLE.md.

# ---------------------------------------------------------------- LOCKS (paste verbatim)
STYLE_LOCK = (
    "STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. "
    "Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, "
    "a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple "
    "molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly "
    "shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep "
    "blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, "
    "cinematic lighting from one strong light source, shallow depth of field, slight film grain. "
    "Vertical 9:16 framing."
)

AVOID_LINE = (
    "Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; "
    "realistic humans; voxel or pixel cubes; blood, gore or weapons."
)

MILO_LOCK = (
    "MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black "
    "molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat "
    "line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white "
    "socks, no shoes."
)

BRODY_LOCK = (
    "BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. "
    "Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge "
    "open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red "
    "basketball shorts, one blue and one green slide sandal."
)

MOM_LOCK = (
    "MOM: a middle-aged woman as a blocky toy figure. Warm tan skin like Milo's. Short curly auburn molded hair "
    "and round black glasses. Face decal: kind tired smile, soft oval eyes. Beige chunky-knit cardigan over a "
    "white tee, light-wash jeans, a tan shoulder purse."
)

MONSTER_LOCK = (
    "THE LATE GUEST: a towering blocky figure twice the roommates' height, stooping, with a broad flat torso "
    "shaped like a door. Matte putty-gray plastic skin like an unpainted toy. Dark-navy blazer one size too "
    "small, tiny brass buttons. Extra-long gray fingers with one joint too many. Head: a smooth featureless "
    "cube, one round brass peephole lens in its center."
)

SET_LOCK = (
    "SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch "
    "faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch "
    "and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits "
    "to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs."
)

DOOR_LOCK = (
    "FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above "
    "it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at "
    "the bottom where warm orange hallway light leaks in."
)

CLOSET_LOCK = (
    "CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the "
    "slats and a small round brass knob, set into the hallway's off-white wall."
)

NOTE_LOCK = (
    "FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly to the door "
    "of an old cream-colored fridge with two strips of yellowed tape. Its bottom edge is torn off in a jagged "
    "line; the torn-off strip is the same blank yellowed paper."
)

SCRAP_LOCK = (
    "TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook "
    "paper with a jagged top edge and no writing on it."
)

LOCKS = {
    "STYLE": STYLE_LOCK, "AVOID": AVOID_LINE, "MILO": MILO_LOCK, "BRODY": BRODY_LOCK, "MOM": MOM_LOCK,
    "MONSTER": MONSTER_LOCK, "SET": SET_LOCK, "DOOR": DOOR_LOCK, "CLOSET": CLOSET_LOCK, "NOTE": NOTE_LOCK, "SCRAP": SCRAP_LOCK,
}

NEG_BASE = (
    "text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic "
    "humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra "
    "limbs, extra fingers, melting or morphing faces, daylight, bright even lighting"
)
NEG_MONSTER = (
    "text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic "
    "humans, photorealism, voxel cubes, pixel art, blood, gore, weapons, the creature's body, head, face, eyes "
    "or mouth, more than one finger, human finger, fingernails, daylight, bright even lighting"
)

# ---------------------------------------------------------------- REFERENCE IMAGES
SHEET = ("Character reference sheet on a vertical 9:16 canvas: the same character shown twice side by side, full "
         "body, front view on the left and three-quarter view on the right, neutral standing pose, arms relaxed, "
         "no props, plain mid-gray studio background, one soft even key light so every color reads clearly.")

REFERENCES = [
    {"id": "REF-MILO", "purpose": "Milo's canonical look (front + 3/4). Attach to every shot that shows Milo or his hands.",
     "prompt": f"{SHEET} {MILO_LOCK} {STYLE_LOCK} {AVOID_LINE}"},
    {"id": "REF-BRODY", "purpose": "Brody's canonical look (front + 3/4), with the orange wristband and mismatched slides clearly visible. Attach to every shot that shows Brody or his hand.",
     "prompt": f"{SHEET} {BRODY_LOCK} Make sure the bright orange wristband on his right wrist is clearly visible in both views, and that the left slide sandal is blue and the right one is green. {STYLE_LOCK} {AVOID_LINE}"},
    {"id": "REF-GUEST", "purpose": "The Late Guest's canonical design. Never shown whole in Episode 1: used only so the single finger in S17 matches, and as canon for later episodes. Keep this image private.",
     "prompt": f"Creature reference sheet on a vertical 9:16 canvas: one full-body front view, standing stooped as if under a low ceiling, long arms hanging at its sides, plain dark-gray studio background, one soft cold key light from above. {MONSTER_LOCK} {STYLE_LOCK} {AVOID_LINE}"},
    {"id": "REF-SET", "purpose": "Apartment master: locks the geography (couch faces the front door, closet on the hallway's right wall, fridge to the left). Attach to every wide shot.",
     "prompt": f"Wide establishing master shot of an empty apartment, vertical 9:16, camera at standing height behind the couch looking down the short entry hallway to the front door, with the kitchen corner and fridge visible at the left edge of the frame and the closet door clearly visible on the hallway's right wall. No characters. Night: lit only by the warm orange light leaking under the front door and a faint cold glow from the kitchen. {SET_LOCK} {DOOR_LOCK} {CLOSET_LOCK} {STYLE_LOCK} {AVOID_LINE}"},
    {"id": "REF-DOOR", "purpose": "Front-door hardware (knob, deadbolt, peephole, mail slot, light gap). Attach to every door shot.",
     "prompt": f"Prop reference, vertical 9:16: the front door seen straight on from inside, the whole door visible from the floor to the top of the frame, closed. A dim neutral light lets the brass hardware read clearly, and the warm orange strip of light glows in the gap under the door. {DOOR_LOCK} {STYLE_LOCK} {AVOID_LINE}"},
    {"id": "REF-CLOSET", "purpose": "The white slatted closet door (shut). Attach to every closet shot.",
     "prompt": f"Prop reference, vertical 9:16: the closet door seen straight on, the whole door visible, fully shut, in a dim hallway, lit by a soft white light from the left so the slats and their black gaps read clearly. {CLOSET_LOCK} {STYLE_LOCK} {AVOID_LINE}"},
    {"id": "REF-NOTE", "purpose": "The blank fridge note and its torn-off strip. Readable rules are ALWAYS an edit overlay.",
     "prompt": f"Prop reference, vertical 9:16: close-up of the fridge note on the fridge door, lit by a white flashlight beam. In the lower part of the frame, lying on a dark wooden floor, is the torn-off bottom strip of the same paper, blank, with a jagged top edge that matches the tear. {NOTE_LOCK} {STYLE_LOCK} {AVOID_LINE}"},
]

# ---------------------------------------------------------------- BEATS
# dur = seconds. voice: NARRATOR / BRODY / DOOR-MOM / DOOR-BRODY / CLOSET-MOM / None (sound beat).
# freeze=True: the beat plays over a freeze-frame of its shot (not counted as clip time).
BEATS = [
    dict(dur=1.4, voice="NARRATOR", shots=["S01"],
         narration="That's not my mom knocking.",
         sfx="Narrator starts on the first knock (by 0.1 s). The Late Guest's signature knock under the line: KNOCK on frame 1 (0.00), KNOCK (0.50), and the late third ......KNOCK landing exactly on the cut at 1.40, each with a sub-bass thump. Doorknob creak as the hand turns.",
         music="Low dark-ambient drone fades in from 0.0 (no melody).",
         onscreen="Only overlay in the first 1.4 s: small red corner clock '3:00 AM' (top-left safe zone; nothing covers the knob). Captions: THAT'S NOT / MY MOM (yellow) / KNOCKING (red).",
         emphasis=["mom", "knocking"]),
    dict(dur=1.8, voice="NARRATOR", shots=["S02"],
         narration="It just sounds exactly like her.",
         sfx="Tail of the late third knock. Wordless warm humming muffled through wood (DOOR-MOM: an original four-note hum, not a known song). Faint building HVAC hum.",
         music="Drone swells slightly.",
         onscreen="Top label fades in at 1.4 s and stays until 53.5 s: 'DON'T OPEN THE DOOR - PART 1' (small, white, top safe zone). Captions: IT JUST SOUNDS / EXACTLY / LIKE HER (yellow).",
         emphasis=["exactly", "her"]),
    dict(dur=2.4, voice="NARRATOR", shots=["S03"],
         narration="The last tenant left rules on the fridge.",
         sfx="Flashlight click on 'tenant'. The fridge hum is established clearly here; it keeps running under every quiet moment until it cuts out at 48.5 s. Soft tape crinkle.",
         music="Drone continues; a slow, soft pulse starts.",
         onscreen="REWATCH BAIT: composite a tiny round brass glint in the gap of the cracked-open closet in the background for 10 frames, 4.20-4.53 s. No arrows, no circles. Captions: THE LAST / TENANT LEFT / RULES (yellow) / ON THE FRIDGE.",
         emphasis=["rules"]),
    dict(dur=2.7, voice="NARRATOR", shots=["S04"],
         narration="Rule two. If it knocks three times, never answer.",
         sfx="Paper rustle. Three faint knocks buried in the drone on 'three times'. A single low piano note on 'never answer'.",
         music="Pulse continues.",
         onscreen="PAUSE-BAIT: the handwritten rules overlay (full text: SCRIPT.md, section 4) is tracked onto the paper and held 5.6-9.8 s (4.2 s). A red marker circle draws around rule 2 on 'Rule two'. Captions: RULE 2 / IF IT KNOCKS / 3 TIMES (red) / NEVER ANSWER (red).",
         emphasis=["three", "never", "answer"]),
    dict(dur=1.5, voice="NARRATOR", shots=["S04"],
         narration="Rule eight? Ripped in half.",
         sfx="Sharp paper rip on 'Ripped', then a low 'dun' stinger.",
         music="Pulse holds, then drops out on the stinger.",
         onscreen="Rules overlay still held; rule 8's half-line 'IF THE KNOCKING STOPS-' pulses red at the torn edge. Captions: RULE 8? (red) / RIPPED / IN HALF.",
         emphasis=["eight", "ripped"]),
    dict(dur=2.7, voice="NARRATOR", shots=["S05"],
         narration="My roommate Brody doesn't read rules. He reads menus.",
         sfx="Cartoon slide-whistle down on 'menus'.",
         music="Hard switch to a goofy bouncy beat (royalty-free) for this beat and the next only.",
         onscreen="Name-tag pop-up with an arrow to Brody: 'BRODY - SURVIVAL SKILLS: 0'. Captions: MY ROOMMATE / BRODY (green) / DOESN'T READ / RULES / HE READS / MENUS (green).",
         emphasis=["Brody", "menus"]),
    dict(dur=2.1, voice="NARRATOR", shots=["S06"],
         narration="At two fifty-nine, he orders forty nuggets.",
         sfx="Rapid phone taps, an original app ding, a cash-register cha-ching on 'forty nuggets'.",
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
         sfx="'Coming!' lands right on the tail of the late third knock. Couch springs, fast heavy footsteps.",
         music="A fast panic string stab starts under him.",
         onscreen="Brody captions, all green: COMING! / BRO, THAT'S / MY NUGGETS!",
         emphasis=["Coming", "nuggets"]),
    dict(dur=1.7, voice="NARRATOR", shots=["S08"],
         narration="Rule two. Broken in one second.",
         sfx="Wrong-answer buzzer on 'Broken'. Footsteps continue.",
         music="String stab rising.",
         onscreen="Red stamp slams on screen at 18.4 s with a small shake: 'RULE 2: BROKEN'. Captions: RULE 2 / BROKEN (red) / IN 1 SECOND.",
         emphasis=["broken"]),
    dict(dur=1.1, voice="NARRATOR", shots=["S01"],
         narration="He grabs the knob.",
         sfx="The exact same doorknob-creak file as the hook, plus a deadbolt rattle.",
         music="Riser builds.",
         onscreen="Captions: HE GRABS / THE KNOB (red). Small corner pop: 'DON'T.'",
         emphasis=["knob"]),
    dict(dur=2.4, voice="NARRATOR", shots=["S09"],
         narration="I tackle him like he owes me money.",
         sfx="Whoosh on the hard cut, a heavy body thud, two rubbery sandal bounces.",
         music="Slow-motion bass drop on the cut, then the drone returns low.",
         onscreen="Captions: I TACKLE HIM / LIKE HE OWES / ME MONEY (yellow).",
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
         onscreen="Sound captions: KNOCK. / KNOCK. A knock counter appears top-center under the label: two filled white dots and one empty ring (o o _).",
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
         narration="Then something slides out from under the closet door.",
         sfx="Slow paper scraping over wood. Fridge hum.",
         music="A thin, high, rising tone returns.",
         onscreen="Captions: THEN SOMETHING / SLIDES OUT / FROM UNDER THE / CLOSET DOOR (red).",
         emphasis=["closet"]),
    dict(dur=1.8, voice="NARRATOR", shots=["S17"],
         narration="The other half of rule eight.",
         sfx="Paper flutter. Fridge hum.",
         music="Rising tone climbs.",
         onscreen="Handwriting overlay tracked onto the scrap; on 'rule eight' the complete rule assembles across the screen: '8. IF THE KNOCKING STOPS... IT'S ALREADY INSIDE.' Captions: THE OTHER HALF / OF RULE 8 (red).",
         emphasis=["eight"]),
    dict(dur=2.3, voice="NARRATOR", shots=["S18"],
         narration="If the knocking stops... it's already inside.",
         sfx="Near-whisper. The fridge hum cuts out abruptly on 'inside' (about 48.5 s), leaving dead silence.",
         music="Rising tone hard-stops with the fridge hum.",
         onscreen="Rule-eight overlay stays up with INSIDE in red. Captions: IF THE / KNOCKING STOPS / IT'S ALREADY / INSIDE (red, punch-zoom).",
         emphasis=["already", "inside"]),
    dict(dur=1.0, voice=None, shots=["S19"],
         narration="",
         sfx="0.5 s of total dead silence, then THE MISSING THIRD KNOCK at 49.20: one huge, dry, close KNOCK from inside the closet with no reverb, slats rattling, a sub-bass drop ringing about 1 s.",
         music="None.",
         onscreen="Huge sound caption 'KNOCK.' (red, hard screen shake). The knock counter's third dot fills red, then the counter disappears.",
         emphasis=[]),
    dict(dur=1.7, voice="CLOSET-MOM", shots=["S19"],
         narration="Sweetie... you let me in.",
         sfx="A tiny brass 'tick' as the glint appears.",
         music="None; a faint high tone fades up.",
         onscreen="VFX: one small round brass lens glint appears between two slats, high up, at the height of something very tall, and blinks once (3-frame dip). Captions in red italic: SWEETIE... / YOU LET / ME IN.",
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
         onscreen="FREEZE-FRAME on the last frame of S20 (knob half-turned, glint between the slats). Red flash for 2-4 frames at 60%, settling to a 15-20% red tint plus vignette; quick 100 to 120% punch-in on the knob; small red circle around the glint. Top label and captions off.",
         emphasis=[]),
    dict(dur=3.6, voice="NARRATOR", shots=["S20"], freeze=True,
         narration="Hit one thousand likes for part two. Before Brody opens it.",
         sfx="Same narrator speed, a touch lower. Slow heartbeat under the line. Hard cut to silence at 57.6 s so the loop drops straight into the opening knock.",
         music="Low drone under the CTA, cut clean at the end.",
         onscreen="CTA END CARD over the freeze, darkened (brightness -40) and slightly blurred: big center overlay '1K LIKES = PART 2' ('1K' in yellow) pops in with a bounce at 54.0 s and pulses gently, with a small generic heart icon. Captions: HIT / 1,000 LIKES (yellow) / FOR PART 2 / BEFORE BRODY / OPENS IT (red).",
         emphasis=["thousand", "likes", "two"]),
]

# ---------------------------------------------------------------- SHOTS
# locks = which lock paragraphs are pasted verbatim (in this order) into the prompt.
# model/takes feed SHOTS.md; risky shots carry a fallback action.
SHOTS = {
    "S01": dict(gen=6, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY", "REF-DOOR"],
        camera="Extreme close-up on the front doorknob, locked-off, very slow push-in.",
        framing="Vertical 9:16 extreme close-up of a front doorknob in near-darkness, static locked-off camera with a very slow push-in.",
        char_locks=["BRODY"], set_locks=["DOOR"],
        action="Show only Brody's right hand and forearm, with the bright orange wristband clearly visible. His simple blocky toy hand enters from the right, grabs the round brass doorknob and slowly starts to turn it. Slow, minimal movement. Do not show his face.",
        light="The only light is the thin strip of warm orange hallway light leaking under the door, rim-lighting the hand and the brass; everything else is near-black.",
        audio="one heavy knock on a wooden door, then a slow doorknob creak; no music, no speech.",
        neg_extra="face, full body, a second hand",
        edit="Used twice with the SAME take: 0:00.0-0:01.4 (hook flash-forward) and 0:19.7-0:20.8 (the real moment), starting from the same frame so viewers recognize it. Cut out of the hook exactly on the late third knock. Never show Brody's face.",
        fallback="Brody's right hand with the bright orange wristband is already resting on the round brass doorknob. The only movement: the knob turns slowly a quarter turn while the hand barely moves. Nothing else moves."),
    "S02": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-MILO"],
        camera="Close-up, slow push-in.",
        framing="Vertical 9:16 close-up of Milo's face in a pitch-dark room, slow push-in.",
        char_locks=["MILO"], set_locks=[],
        action="Milo stands frozen, holding his phone low at chest height. He does not move; only his eyes slide slowly toward the front door just off-camera left. Background: a dark, out-of-focus apartment living room. Slow, minimal movement.",
        light="Cold blue phone glow from below on his face is the only light; deep black background with a faint warm orange glow far behind him.",
        audio="quiet room tone; no music, no speech.",
        neg_extra="",
        edit="Cut in on the late third knock. If the eyes do not move, the slow push-in alone is enough. Creep zoom 100 to 108%.",
        fallback=None),
    "S03": dict(gen=6, model="Omni Flash 1.2", takes=3, refs=["REF-MILO", "REF-SET", "REF-NOTE"],
        camera="Medium shot over Milo's right shoulder, slow push-in toward the fridge.",
        framing="Vertical 9:16 medium shot over Milo's right shoulder in a dark kitchen corner, slow push-in toward the fridge.",
        char_locks=["MILO"], set_locks=["NOTE", "SET", "CLOSET"],
        action="Milo raises his phone and shines its flashlight at the fridge; the white beam lands on the taped note. Deep in the out-of-focus background, across the dark living room, the white slatted closet door in the entry hallway stands open a few centimeters, with pure darkness in the gap. Slow, minimal movement.",
        light="The phone flashlight beam is the only light source; the rest of the apartment falls into blue-black darkness.",
        audio="a fridge hum and a flashlight click; no music, no speech.",
        neg_extra="writing on the paper",
        edit="REWATCH BAIT: composite a tiny round brass glint in the closet gap for exactly 10 frames at 0:04.2-0:04.5. Keep it small: no arrows, no circles. The closet must read as OPEN a crack here; it is shut from 0:36.0 on (comment bait: who closed it?).",
        fallback=None),
    "S04": dict(gen=6, model="Veo 3.1 Lite", takes=2, refs=["REF-NOTE", "REF-MILO"],
        camera="Insert close-up on the note, slow tilt down from the top line to the torn edge.",
        framing="Vertical 9:16 insert close-up of a note taped to a fridge door, slow tilt down.",
        char_locks=["MILO"], set_locks=["NOTE"],
        action="The note fills the frame under a slightly trembling white phone-flashlight beam. The camera tilts slowly down from the top line to the jagged torn bottom edge, where Milo's tan blocky thumb and the cuff of his charcoal hoodie sleeve rest on the rip. Only the thumb and cuff are visible. Slow, minimal movement.",
        light="Only the white flashlight beam; the kitchen around it is dark.",
        audio="soft paper rustle; no music, no speech.",
        neg_extra="writing on the paper, handwriting, face",
        edit="The paper must stay blank. Track the rules overlay onto it for 0:05.6-0:09.8 (4.2 s). Red marker circle draws around rule 2 on 'Rule two'; the rule 8 half-line pulses red on 'Rule eight'. If the AI scribbles fake writing, keep it faint and cover it with the overlay.",
        fallback=None),
    "S05": dict(gen=6, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY", "REF-SET"],
        camera="Medium-wide, static.",
        framing="Vertical 9:16 medium-wide shot of the living-room couch at night, static camera.",
        char_locks=["BRODY"], set_locks=["SET"],
        action="Brody lies on his back along the worn beige couch with his legs up on the armrest, holding his glowing phone above his face with both hands, grinning and happily wiggling his feet. Slow, minimal movement.",
        light="The cold blue glow of his phone screen on his face is the only light; the room around him is dark.",
        audio="soft phone taps; no music, no speech.",
        neg_extra="",
        edit="Name-tag pop-up 'BRODY - SURVIVAL SKILLS: 0' with an arrow. Snap zoom 100 to 125% on 'menus'.",
        fallback="Brody sits upright on the worn beige couch holding his glowing phone in both hands, grinning, rocking happily from side to side. Slow, minimal movement."),
    "S06": dict(gen=4, model="Veo 3.1 Lite", takes=2, refs=["REF-BRODY"],
        camera="Close-up over the shoulder onto the phone, static.",
        framing="Vertical 9:16 close-up over Brody's shoulder onto a phone screen, static camera.",
        char_locks=["BRODY"], set_locks=[],
        action="Show only Brody's right hand with the bright orange wristband holding a plain black phone; his blocky thumb taps the bright, completely blank glowing screen several times, fast. The screen shows no interface, no text and no icons. Background: a dark, out-of-focus couch cushion.",
        light="The blank white-blue screen glow is the only light.",
        audio="rapid phone taps; no music, no speech.",
        neg_extra="app interface, icons, face",
        edit="Track the made-up app card onto the blank screen: 'SNACKSPRINT - 40 PC NUGGETS - ORDER PLACED 2:59 AM'. Corner clock 2:59 AM.",
        fallback=None),
    "S07": dict(gen=6, model="Veo 3.1 Lite", takes=2, refs=["REF-SET", "REF-DOOR"],
        camera="Wide, locked-off, from behind the couch down the entry hallway.",
        framing="Vertical 9:16 wide static locked-off shot from behind the couch, looking down the short entry hallway at the front door.",
        char_locks=[], set_locks=["SET", "DOOR"],
        action="The dark room is empty and still. The front door shudders slightly in its frame three separate times, as if struck from outside, and a little dust drifts down from the top of the door frame; the strip of light under the door flickers with each hit. Nothing else moves.",
        light="The only light is the warm orange strip leaking under the front door.",
        audio="three slow, heavy knocks on a wooden door, the third one late; no music, no speech.",
        neg_extra="people, characters",
        edit="The AI's knock timing will not match: use the signature knock SFX and add a 6-10 frame shake plus a 100 to 103% scale bump on each knock. Clock overlay flips 2:59 to 3:00 AM (red) on the tick at 0:14.6.",
        fallback=None),
    "S08": dict(gen=6, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY", "REF-SET", "REF-DOOR"],
        camera="Medium-wide, static, from behind the couch.",
        framing="Vertical 9:16 medium-wide static shot from behind the couch, looking toward the front door.",
        char_locks=["BRODY"], set_locks=["SET", "DOOR"],
        action="Brody springs up from the couch with both arms raised in joy and runs away from the camera down the short entry hallway toward the front door, seen from behind. Do not show his face.",
        light="The warm orange strip under the front door silhouettes him; the rest of the room is dark.",
        audio="fast footsteps on a wooden floor; no music, no speech.",
        neg_extra="face",
        edit="Cut in on the late third knock; 'Coming!' starts on the cut. Red stamp 'RULE 2: BROKEN' slams in at 0:18.4.",
        fallback="Brody, seen from behind, is already standing in the entry hallway and takes three quick steps toward the front door with both arms raised. Slow, minimal movement."),
    "S09": dict(gen=4, model="Omni Flash 1.2", takes=4, refs=["REF-MILO", "REF-BRODY", "REF-SET"],
        camera="Overhead, looking straight down at the hallway floor, static.",
        framing="Vertical 9:16 overhead shot looking straight down at the dark wooden floor of the entry hallway, static camera.",
        char_locks=["MILO", "BRODY"], set_locks=["SET"],
        action="Milo and Brody lie on their backs side by side on the floor, an arm's length apart and not touching, dazed. Brody is barefoot. His blue slide sandal and his green slide sandal drop into frame from above and bounce on the floor between them. Slow, minimal movement from the two of them.",
        light="The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark.",
        audio="a soft thud and two rubbery sandal bounces; no music, no speech.",
        neg_extra="characters touching, hugging, fighting",
        edit="NEVER generate the tackle itself. Hard cut from S01 to this aftermath with a whoosh, a heavy thud and a 2-frame speed ramp. Snap zoom on 'owes me money'.",
        fallback="Insert, no characters: a blue slide sandal and a green slide sandal drop into frame from above and bounce on the dark wooden floor of the entry hallway, then lie still."),
    "S10": dict(gen=6, model="Veo 3.1 Lite", takes=2, refs=["REF-DOOR"],
        camera="Low angle from the hallway floor up at the mail slot, static.",
        framing="Vertical 9:16 low-angle shot from the floor of the entry hallway up at the front door's mail slot, static camera.",
        char_locks=[], set_locks=["DOOR"],
        action="The brass mail-slot flap at waist height slowly lifts open a few centimeters by itself, showing only darkness behind it, and stays open. Nothing else moves.",
        light="Warm orange hallway light leaking under the door; everything else is dark.",
        audio="a slow, squeaky metal hinge; no music, no speech.",
        neg_extra="hands, fingers, eyes in the slot, characters",
        edit="Used twice: 0:23.2-0:25.6 (Mom's voice) and 0:29.5-0:31.5 (Brody's copied voice), the second time punched in to 115% so it reads as a new angle. The flap is its mouth: squeak on the lift, metal CLACK at the end of each line.",
        fallback="The brass mail-slot flap is already open a few centimeters; only a faint flicker of darkness moves behind it. Nothing else moves."),
    "S11": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-MILO"],
        camera="Close-up at floor level, static.",
        framing="Vertical 9:16 close-up at floor level, static camera.",
        char_locks=["MILO"], set_locks=[],
        action="Milo lies on the dark wooden floor propped up on one elbow, holding his phone. He slowly turns his head to look straight into the camera with a flat, unimpressed, deadpan expression. Slow, minimal movement.",
        light="Cold blue phone glow from below is the only light.",
        audio="quiet room tone; no music, no speech.",
        neg_extra="",
        edit="Hold on the deadpan stare. Tiny 'bwomp' after 'outside'.",
        fallback=None),
    "S12": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY"],
        camera="Medium close-up at floor level, static.",
        framing="Vertical 9:16 medium close-up at floor level, static camera.",
        char_locks=["BRODY"], set_locks=[],
        action="Brody sits up on the dark wooden floor, tilts his head in confusion and slowly points toward the front door off-camera right. Slow, minimal movement.",
        light="Cold blue glow from the phone in his other hand is the only light.",
        audio="quiet room tone; no music, no speech.",
        neg_extra="",
        edit="Straight cut, no zoom: let the confusion play.",
        fallback=None),
    "S13": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY"],
        camera="Medium close-up at floor level, slow push-in.",
        framing="Vertical 9:16 medium close-up at floor level, slow push-in.",
        char_locks=["BRODY"], set_locks=[],
        action="Brody sits on the dark wooden floor and slowly touches his own throat with one blocky hand, stunned and weirdly impressed. Slow, minimal movement.",
        light="Cold blue glow from the phone in his lap is the only light.",
        audio="quiet room tone; no music, no speech.",
        neg_extra="",
        edit="Record scratch on 'Wait' with a 2-frame freeze; snap zoom 100 to 125% on 'deep'.",
        fallback=None),
    "S14": dict(gen=8, model="Veo 3.1 Lite", takes=3, refs=["REF-DOOR"],
        camera="Extreme low-angle POV flat on the floor, looking at the gap under the front door, static.",
        framing="Vertical 9:16 extreme low-angle POV lying flat on the floor, looking along the floorboards at the gap under the front door, static camera.",
        char_locks=[], set_locks=["DOOR"],
        action="The warm orange light in the gap under the door is blocked by two dark foot shadows, one at each far edge of the door, impossibly far apart. They hold perfectly still for a few seconds, then both slide sideways out of the light, and the light under the door clicks off to black.",
        light="Only the warm orange strip of hallway light under the door.",
        audio="a faint floorboard creak outside, then a light-switch click; no music, no speech.",
        neg_extra="feet, legs, creature, characters",
        edit="Used twice: the still shadows at 0:33.3-0:36.0, then the slide-away and light-off at 0:38.7-0:40.1. If the AI will not do both, generate the still version and fake the exit in CapCut: feather-mask the shadows out and keyframe the light strip's brightness to zero on the click.",
        fallback="Two dark foot shadows, impossibly far apart, one at each far edge of the door, stand perfectly still in the warm light under the door. Nothing moves."),
    "S15": dict(gen=4, model="Veo 3.1 Lite", takes=2, refs=["REF-SET", "REF-DOOR", "REF-CLOSET"],
        camera="Wide low angle from the hallway floor, locked-off, closet in the right foreground.",
        framing="Vertical 9:16 wide low-angle shot from the floor of the entry hallway, static locked-off camera.",
        char_locks=[], set_locks=["SET", "DOOR", "CLOSET"],
        action="The front door is at the end of the hallway and the white slatted closet door is close by on the right wall in the foreground, fully shut. The front door shudders twice in its frame, as if struck from outside, then everything goes completely still.",
        light="Only the warm orange strip under the front door; the closet slats catch a faint edge of it.",
        audio="two slow, heavy knocks on a wooden door, then silence; no music, no speech.",
        neg_extra="people, characters, open closet",
        edit="This shot ESTABLISHES THE CLOSET right next to the boys before the payoff (and shows it shut). Shake on both knocks, then hold dead still while 'Two knocks. Two is legal.' plays and the third knock never comes.",
        fallback=None),
    "S16": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-BRODY"],
        camera="Medium close-up at floor level, static.",
        framing="Vertical 9:16 medium close-up at floor level, static camera.",
        char_locks=["BRODY"], set_locks=[],
        action="Brody sits slumped on the dark wooden floor, hugging his glowing phone to his chest with both arms, devastated, head drooping. Slow, minimal movement.",
        light="Cold blue phone glow under his chin is the only light; the light under the front door is now off.",
        audio="silence with a faint fridge hum; no music, no speech.",
        neg_extra="",
        edit="Tiny low 'womp'. Last laugh before the drop: no zoom.",
        fallback=None),
    "S17": dict(gen=6, model="Omni Flash 1.2", takes=5, refs=["REF-CLOSET", "REF-GUEST", "REF-NOTE"],
        camera="Low close-up at floor level on the bottom of the closet door, static.",
        framing="Vertical 9:16 low close-up at floor level on the bottom edge of the closet door, static camera.",
        char_locks=["MONSTER"], set_locks=["CLOSET", "SCRAP"],
        action="The closet door is fully shut. Show only the tip of one extra-long putty-gray blocky finger: from the black gap under the closet door it slowly pushes the torn strip of yellowed lined paper out across the wooden floor toward the camera, then pulls back into the dark. The rest of the creature stays completely hidden inside the closet.",
        light="A white phone-flashlight beam from off-camera lights the floor and the paper; the gap under the door stays black.",
        audio="slow paper scraping over wood; no music, no speech.",
        neg_extra=None,
        edit="Budget 4-6 takes. Use 0:41.9-0:44.6 for the push and withdraw, then 0:44.6-0:46.4 punched in to 125% on the scrap lying still, with the rule-eight overlay tracked onto it. If the finger looks human, use a take where it is only a gray silhouette, or use the fallback (paper slides alone).",
        fallback="The closet door is fully shut. The torn strip of yellowed lined paper slides slowly out from the black gap under the closet door by itself, across the wooden floor toward the camera, and stops. Nothing else moves."),
    "S18": dict(gen=4, model="Omni Flash 1.2", takes=3, refs=["REF-MILO"],
        camera="Close-up, static.",
        framing="Vertical 9:16 close-up, static camera.",
        char_locks=["MILO"], set_locks=[],
        action="Milo kneels on the dark floor holding his phone; its glow lights his face from below. His eyes widen and he slowly turns his head over his shoulder toward the closet door beside him. Slow, minimal movement.",
        light="Cold blue phone glow is the only light.",
        audio="dead silence; no music, no speech.",
        neg_extra="",
        edit="The fridge hum cuts out on 'inside' (about 0:48.5): that is the cue for 0.5 s of dead silence before the closet knock. Punch-zoom on 'inside'.",
        fallback=None),
    "S19": dict(gen=4, model="Veo 3.1 Lite", takes=3, refs=["REF-CLOSET"],
        camera="Medium shot of the shut closet door, very slow push-in toward the slats.",
        framing="Vertical 9:16 medium shot of the shut closet door in a pitch-dark hallway, static camera with a very slow push-in toward the slats.",
        char_locks=[], set_locks=["CLOSET"],
        action="The white slatted closet door is fully shut, with thin black gaps between the slats. The slats rattle hard once, as if struck from inside, then everything goes perfectly still.",
        light="A low, slightly shaky white phone-flashlight beam from off-camera is the only light.",
        audio="one huge, dry knock on hollow wood, slats rattling; no music, no speech.",
        neg_extra="eyes, faces, creature, hands, open closet",
        edit="0:48.7-0:51.4. Dead silence 0:48.7-0:49.2, then THE knock at 0:49.2 with the hardest shake of the episode. On the mom whisper, composite ONE small round brass lens glint between two slats, high up at the height of something very tall, and fake one blink with a 3-frame dip. Never generate the creature here. If you use the static fallback, create the rattle in the edit with a 6-frame shake on the knock.",
        fallback="The white slatted closet door is fully shut in the dark, with thin black gaps between the slats. Nothing moves."),
    "S20": dict(gen=6, model="Omni Flash 1.2", takes=4, refs=["REF-BRODY", "REF-MILO", "REF-CLOSET"],
        camera="Medium-wide, static, down the dark entry hallway.",
        framing="Vertical 9:16 medium-wide static shot down the dark entry hallway.",
        char_locks=["BRODY", "MILO"], set_locks=["CLOSET", "SET"],
        action="Brody stands at the shut white slatted closet door, seen from behind at a three-quarter angle, with his right hand and bright orange wristband on its small round brass knob, slowly turning it. A few steps behind him, Milo kneels on the floor frozen mid-reach, one arm stretched toward Brody, not touching him. Slow, minimal movement.",
        light="The cold white beam of the phone in Milo's other hand is the only light, throwing long shadows across the closet slats.",
        audio="a slow doorknob creak; no music, no speech.",
        neg_extra="characters touching, open closet, creature",
        edit="Budget 3-5 takes. Use 2.1 s (0:51.4-0:53.5), then FREEZE the last frame (knob half-turned) for the stinger and the CTA (0:53.5-0:57.6): red flash, tint, vignette, 100 to 120% punch-in on the knob, the brass glint composited between the slats, then darken -40 and blur slightly under the '1K LIKES = PART 2' card.",
        fallback="Brody stands alone at the shut white slatted closet door, seen from behind at a three-quarter angle, with his right hand and bright orange wristband on its small round brass knob, slowly turning it. Slow, minimal movement."),
}

SUMMARY = {'S01': "Brody's orange-wristband hand grabs and turns the front doorknob (flash-forward, then the real moment).", 'S02': 'Milo frozen in the dark, lit by his phone, eyes sliding toward the door.', 'S03': "Milo's flashlight finds the fridge note; behind him the closet is open a crack.", 'S04': 'Tilt down the blank note to its torn edge (rules overlay).', 'S05': 'Brody sprawled on the couch, phone over his face, wiggling his feet.', 'S06': "Brody's thumb hammers a blank glowing phone (order overlay).", 'S07': 'Empty room: the front door shudders on three knocks.', 'S08': 'Brody leaps off the couch and runs for the front door, seen from behind.', 'S09': "Aftermath: both boys flat on the floor as Brody's slides bounce down.", 'S10': "The mail-slot flap lifts by itself: the door's mouth.", 'S11': 'Milo on the floor turns to camera, deadpan.', 'S12': 'Brody sits up, confused, and points at the door.', 'S13': 'Brody touches his own throat, stunned.', 'S14': 'POV under the door: two shadows too far apart, which later slide away as the light dies.', 'S15': 'Low wide: the front door shudders twice, the shut closet in the foreground.', 'S16': 'Brody hugs his phone, devastated.', 'S17': 'One long gray fingertip pushes the torn strip out from under the closet.', 'S18': "Milo's eyes widen as he turns toward the closet.", 'S19': "The shut closet's slats rattle once from inside (glint added in the edit).", 'S20': 'Brody turns the closet knob while Milo reaches; freeze-frame.'}
