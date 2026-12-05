# Don't Open The Door, Part 3: "It Looks Back" (Script)

Status: story v2, approved with the creator's two line changes; step 2 done: every time below is measured from the rendered voices.

Every time below is measured from the rendered voice lines. The story outline with the reasoning behind it is `ep03/OUTLINE.md`.

| | |
|---|---|
| **Series** | Don't Open The Door |
| **Episode** | Part 3, "It Looks Back" (story v2, approved: "approved, keep the rule and add both lines") |
| **Rule** | 3: "NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK." (broken on screen in B10-B11; the stamp lands on 'back' in B12, 0:36.30, 49%; tally 2 -> 3) |
| **Story clock** | 5:59 to 6:00 AM (the end of Night 1, straight on from Part 2's freeze), the day in one time-lapse, then sunset, 5:57 to 5:59 PM. Part 2 froze at 5:59 AM; Part 3 freezes at 5:59 PM. |
| **Runtime** | 74.48 s (limit 75.0 s), one cut for YouTube Shorts and TikTok |
| **Spoken words** | 126 (narrator 105, brody 17, milo 4). The monster never speaks |
| **Narrator pace** | 2.60 words/s across his beats with the held silences out (2.58 without the CTA; 2.35 with them in); fastest beat over its own length 2.66 (B12) |
| **Voices** | NARRATOR am_adam x1.09; BRODY am_puck x1.15; MILO am_adam x1.09 (the narrator's exact render). Brody's chain exactly highpass=f=120,treble=g=3. One speed and one level each, every line; no whispers, no pitch shifts |
| **Beats / setups / segments** | 19 beats (17 spoken, 2 wordless action), 20 camera setups, 33 timeline segments before the freeze (one every 2.11 s) |
| **The monster** | First whole reveal at 0:20.43 (27%); whole again in the beam at the peak (1:00.60) and the freeze. Never seen moving in light; in the dark only a slow finger creep or curl |
| **Cliffhanger** | "Don't turn around" (the bible's rotation for Ep 3); the freeze at 1:09.58 (93.4%), held 4.90 s |
| **Like goal** | 1,000 likes, end card **1K LIKES = PART 4** (set the real number from Part 2's first 48 hours) |
| **Source of truth** | `ep03/src/data.py` (+ `voices.py` for the renders), built by `ep03/src/build.py` into this file, BEAT_SHEET.md, beats.json and narration.txt |

**The episode in one breath:** 5:59 AM, straight on from Part 2. Brody turns the knob and opens Milo's bedroom door. It's standing right there, filling the doorway, three long fingers curling round the frame. "Milo?" It has been using Milo's voice all night, so in the dark Brody thinks it's him. "Bro. You got tall." It takes whoever opens its door, and it starts to reach, slowly. Light holds it: sunrise is at six, but the blinds are shut. Milo sprints for the window, the cord jams, and he rips the whole blind off the wall. Dawn floods in, and there it is, whole for the first time, frozen an inch from Brody's face. Brody ducks out: "Bro. Your jacket's too small." Rule 3: never look through the peephole. Brody argues that its peephole isn't a peephole, it's a face, climbs a chair and looks in. Pitch black inside. Then the black blinks. It looked back, and now it knows his face. Part 2's trick, staying silent, won't hide him any more: it can find him anywhere. Up all night, the boys sleep straight to sunset. The power's still out, the flashlight is empty and the phones are dead, so they rip the batteries out of the TV remote. The last strip of sun slides off its fingers a second too soon: one second of black, a creak from Brody's side. Click: the beam finds Milo's doorway empty. In one second of dark, it switched doors. The beam swings to Brody, and it's in his open doorway, right behind him. He didn't say a word. It found him anyway. The beam holds it, but the edge of Brody's own shadow lies a hair from its fingers: if he turns, his shadow hits its hand, and in the dark it can move. Milo, out loud: "Brody. Don't turn around." Freeze at 5:59 PM, then the CTA.

---

## What the approval settles

The creator's reply to story v2: "approved, keep the rule and add both lines".

| Point | What it means |
|---|---|
| B14's line (CHECK-v2 open issue 1, the thin sleep link) | "We fall asleep. And wake up at sunset." becomes "Up all night. We sleep straight to sunset." (NARRATOR, 8 words either way). It says why they slept next to it: they were up all night. |
| A new NARRATOR line in B17 (CHECK-v2 open issue 2, 'Don't turn around' had no reason under the rules) | "If he turns, his shadow hits its hand." after "He didn't say a word. It found him anyway." and before Milo's out-loud "Brody. Don't turn around." A shadow is dark, and in the dark it can move. It is B17's third sentence, so every beat id stays the same. S19 stages it: the warm flashlight beam comes from off frame left (Milo), lights its fingers past Brody's head, and the edge of Brody's own shadow lies a hair from its fingers, visibly not on them, so turning his body would swing the shadow onto its hand. |
| Keep the rule | It is never seen moving while light is on it (a blink is the one exception), and it never lunges, runs or chases. All fast action is the boys'. In the dark its only on-screen motion is a slow creep or curl of the fingers (MONSTER_SHOTS; build.py checks it). |
| Who is in danger at the freeze (outline question 1) | Brody, as the outline's default: Milo says "Brody. Don't turn around." out loud. |
| The one second of black at sunset (question 2) | Plays as written: one cut to black, one light return that stays on, no flicker. |
| How much to show it after Part 3 (question 3) | Whole only when it is frozen in light, a few shots per episode; in the dark a dim shape only. |
| The 3:00 AM knock after sunset (question 5) | Left for the Part 4 outline (the bible's writers' note says Part 4 must settle it). |
| The 20 camera setups and the departures in OUTLINE.md section 11 | Approved with the story. The bible changes were applied to SERIES_BIBLE.md (commit 1aa82a0). |

---

## Your notes, and what Part 3 does

| Your note | What Part 3 does |
|---|---|
| "Some real action." (Part 3) | Two wordless action set pieces. B06 (6.5 s): Milo sprints out of the hall past the monster, the blind cord jams, he rips the whole blind off the wall. B15 (10.2 s): the dead switch, the empty flashlight, the TV remote cracked open, a battery rolling under the couch, Brody's dive, the catch, the last strip of sun. Each shot is one cause and one result. Brody's limbo out from under its arm (B08) and his fall off the chair (B12) are physical too. All of the fast action is the boys'. |
| "Show the monster in this part." | On screen from 0.5 s and shown whole and clear three times: frozen in the dawn light (B07), in daylight with a close-up of its peephole face (B08-B13), and in the flashlight beam behind Brody at the peak and the freeze (B17-B19). It is never seen moving in light, never touches anyone, and has no mouth or teeth. |
| "The plot needs to thicken." | Three things change for good. Rule 3 breaks: Brody looks into its face, so it keeps his face. Part 2's survival trick stops working: silence doesn't hide Brody any more. Sunrise isn't the end: daylight only holds it, and sunset sets it free. Part 4's questions: how long do TV-remote batteries last, and will Brody turn around? |
| "Speed up more." | The speed is in the pictures, not the voices: about 33 timeline segments before the freeze (one every 2.1 s), 16.7 s of wordless action cut about every 1.5 s. The narrator keeps his one speed. |
| "Too all over the place." (Part 2) | One line of events, each caused by the one before: Brody opens its door -> it reaches -> light stops it -> Brody looks into it -> it keeps his face -> the light leaves -> it finds him -> his own shadow is a hair from its hand. No side plots. |
| "Moving too quickly." (Part 2) | 0.4 s after every sentence, and every scare gets a hold: the creeping fingers (B04), the silent first reveal (B07), 1.0 s of black (B15), the total silence after 'doors' (B16), the peak held before anyone speaks (B17) and the freeze. |
| "Connect the dots." (Part 2) | A 16-link cause-and-effect chain, every link said or shown and tied to its beat (section 2), and the viewer questions with the beat that answers each (section 3). The two thin links the independent check found are now said: why they slept to sunset (B14) and why Brody mustn't turn around (B17). |
| "The voices should stay the same the whole time." (Part 2) | One Kokoro voice, one speed and one level per character for every line: the narrator am_adam at 1.09, Brody am_puck at 1.15 with exactly highpass=f=120,treble=g=3. Milo's one line in the scene (B18) is the narrator's exact render, set apart only by where he stands and an '(OUT LOUD)' tag. No whispers, pitch shifts, per-line speeds or emotion processing. The monster never speaks in this part. |

---

## 1. Read-through

Every line in order, with what we see. The full per-beat production columns are in `BEAT_SHEET.md`.

**B01** `0:00.00` _Straight on from Part 2's freeze. 5:59 AM, pitch dark (the 'dark' render fill, no in-world light). Frame 1 (S01): Brody's orange-wristband hand on the knob of Milo's bedroom door, under its high peephole. The latch clicks and the door swings in. Cut at 0.50 s to S02, low past Brody's shoulder: a stooped shape fills the doorway, door-wide, its head ducked under the top of the frame. At 0.60-0.90 s three long gray fingers curl slowly around the door frame (the dark: a slow curl, nothing faster). 'Milo?' at 0.95 s._  
**BRODY, at Milo's bedroom door, frame left (his shoulder in S02):** Milo?  
*Overlays:* Only the small red corner clock '5:59 AM' (top-left). Nothing covers the doorway.

**B02** `0:01.94` _'That's not me.' over S03: hard cut to Milo exactly where Part 2 left him, on the hall floor by the open closet, both hands clamped over his mouth. Cut on 'It's' to S04: a dark side-on two-shot, Brody small at left in the doorway's mouth, the shape towering over him, stooped. It doesn't move._  
**MILO (V.O.):** That's not me. It's been using my voice.  
*Overlays:* The top label 'DON'T OPEN THE DOOR - PART 3' and the corner tally 'RULES BROKEN: 2' fade in on the cut to S03 and stay to the freeze. Clock '5:59 AM'.

**B03** `0:05.27` _S02: Brody looks up and up at the shape. On 'tall' his arms swing open for a hug. The shape doesn't move._  
**BRODY, under the doorway, frame left of S02:** Bro. You got tall.

**B04** `0:07.64` _S05, close in the dark: three long gray fingers, one joint too many, creep slowly off the door frame toward Brody's grinning face (soft, at frame right). They travel about a hand's width over the beat: a slow creep, never a lunge or a grab. A 0.9 s hold on the creeping fingers after 'door'._  
**MILO (V.O.):** It takes whoever opens its door.

**B05** `0:10.38` _S03: Milo on the hall floor; the corner clock '5:59 AM' pulses once on 'six'. Cut on 'The' to S06: the living-room window, pitch black, its white blinds shut tight, no light through them._  
**MILO (V.O.):** Sunrise is at six. The blinds are shut.  
*Overlays:* The clock '5:59 AM' pulses once on 'six'.

**B06** `0:13.53` _Four shots, each one cause and one result. (1) 0.00-1.60 s, S07: Milo scrambles up off the hall floor and sprints out of the hall mouth, right past the dark doorway (the shape's edge at frame left, Brody out of frame). (2) 1.60-3.10 s, S05: the fingers an inch closer to Brody's grin (a slow creep in the dark). (3) 3.10-4.80 s, S06: at the window Milo yanks the blind cord; one side jams and the blind hangs crooked, still shut. (4) 4.80-6.50 s, S06: he grabs the blind with both hands and rips the whole thing off the wall. All the fast action is Milo's._  
*Overlays:* Sound caption 'RRRIP.' (red) on the rip.

**B07** `0:20.03` _0.00 s, S06: gray-gold dawn bursts through the bare window over Milo, one cut from dark to day, no flicker (0.4 s). 0.40 s, hard cut to S08, THE REVEAL: the monster whole in the dawn light, stooped in Milo's bedroom doorway, its feet on the threshold: the door-wide torso, the navy blazer one size too small, a brass peephole where its face should be, frozen mid-reach with its fingertips an inch from Brody's face (a gap you can see at phone size). The dawn falls on it, not only on Brody; no blind slats (the blind is gone). A 0.9 s silent hold before the line._  
**MILO (V.O.):** It can't move in the light.  
*Overlays:* The clock flips '5:59 AM' to '6:00 AM' on the light.

**B08** `0:23.17` _S09, daylight, side-on wide: Brody bends back and slides out under the frozen arm (0.5 s, no limb brushing it), then squints up at it. Snap punch-in (about 120%) on the blazer on 'small': the sleeves halfway up its gray forearms, the tiny brass buttons straining. It doesn't move._  
**BRODY, a step out from under its arm, frame left of S09:** Bro. Your jacket's too small.

**B09** `0:26.21` _S10, extreme close-up of its head in daylight: a blank putty-gray cylinder (its round top shows), the face decal missing, a small brass peephole sunk in it, dark glass with a small catchlight. The rule 3 strip slides in above it and stays up through B10 (pause-bait)._  
**MILO (V.O.):** Rule three: never look through the peephole.  
*Overlays:* Rule strip: '3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.', from B09's start to B10's end.

**B10** `0:28.92` _S11: Brody under it with a kitchen chair, one finger raised on 'peephole'. On 'face' he steps up and leans his eye in toward its brass peephole, a finger's width off the brass, hands on the door frame. He never touches it (no contact between characters). The rule strip stays up._  
**BRODY, beside it with a kitchen chair, frame left of S11:** That's not a peephole. That's a face.  
*Overlays:* The rule strip stays up. Name tag with an arrow beside Brody's head: 'BRODY - SURVIVAL SKILLS: STILL 0'.

**B11** `0:32.01` _S11 for 0.5 s (his eye at the lens, not touching), then cut on 'Pitch' to S12, the POV into its peephole: a round fisheye ring with everything inside it pitch black. On 'blinks' the black blinks: something closes across the glass and opens again (6 frames), and a faint brass rim catches the light (a blink is allowed while it is held)._  
**MILO (V.O.):** Pitch black inside. Then the black blinks.

**B12** `0:35.76` _S13, low from the floor: Brody falls into frame on his back, and high above him its peephole head, frozen, faces down at him. The 'RULE 3: BROKEN' stamp slams center on 'back'._  
**MILO (V.O.):** It looked back. Now it knows his face.  
*Overlays:* Stamp 'RULE 3: BROKEN' slams center on 'back' and shrinks into the corner tally: 'RULES BROKEN: 3'.

**B13** `0:38.77` _S13: Brody clamps his hands over his mouth. Cut on 'It' to S10: its peephole in daylight. On 'anywhere' the brass lens blinks once (it can blink while held)._  
**MILO (V.O.):** Silence won't hide him. It can find him anywhere.

**B14** `0:42.32` _S14, a time-lapse from beside the TV, locked off: the boys drop onto the couch on 'Up all night' and are out cold by 'sleep', heads together, while daylight sweeps across the room. On the coffee table two phones, plugged into the wall, still black (no power). Behind the couch on the right wall, Brody's bedroom door stands open (never pointed at: the rewatch plant). The monster is out of frame. On 'sunset' the light goes orange and both boys jolt upright._  
**MILO (V.O.):** Up all night. We sleep straight to sunset.  
*Overlays:* The corner clock spins '6:02 AM' to '5:57 PM', landing on 'sunset'.

**B15** `0:46.58` _Seven segments, each one cause and one result. (1) 0.00-1.50 s, S15: Milo slaps the wall switch beside his bedroom doorway, an arm's length from its frozen fingers, which sit in a narrowing orange strip of sun: nothing (no power). (2) 1.50-3.10 s, S16: the old flashlight: click, nothing; Milo shakes it and the battery slot is empty. (3) 3.10-4.80 s, S17: Milo cracks the TV remote open on the coffee table; two batteries pop out and one rolls under the couch. (4) 4.80-7.00 s, S18: Brody dives under the couch, pops up beside his own open bedroom door and tosses the battery. (5) 7.00-8.20 s, S16: Milo catches it and jams it in. (6) 8.20-9.20 s, S05 at sunset: the last strip of orange sun slides off its fingertips; they don't move while lit. (7) 9.20-10.20 s: one cut to black, 1.0 s, no flicker. All the fast action is the boys'._  
*Overlays:* Clock '5:58 PM' from the first frame. Sound caption 'CREEEAK.' (red, right side) on the black.

**B16** `0:56.78` _CLICK on frame 1: the beam snaps on and lands on Milo's bedroom doorway, seen from the room: empty, just the open door and the dark room beyond. On 'doors' every sound cuts dead, then 1.15 s of total silence while the beam drifts right, off the empty doorway, up to the hard cut that opens B17._  
**MILO (V.O.):** In one second of dark, it switched doors.  
*Overlays:* The clock flips '5:58 PM' to '5:59 PM' on the click.

**B17** `1:00.60` _Frame 1, hard cut to S19 on the scare peak: the beam lands on Brody, front-on, and right behind him, stooped in his own open bedroom doorway, the monster, whole in the beam and frozen, its fingers an inch from the back of his head. High on Brody's door: a new brass peephole. A 0.95 s hold before the line. The shadow staging, which 'If he turns, his shadow hits its hand.' points at: the warm beam comes from Milo, off frame left, past Brody's head, and lights its fingers; the edge of Brody's own shadow lies a hair from its fingertips, visibly not on them (a gap you can see at phone size), so turning his body would swing the shadow onto its hand. Nothing moves: it is lit._  
**MILO (V.O.):** He didn't say a word. It found him anyway. If he turns, his shadow hits its hand.

**B18** `1:07.00` _S20: Milo behind the flashlight, the beam toward camera (a soft flare), framed left of centre. He says it out loud (no lip-sync: his mouth decal never moves). Cut on 'Don't' to S19: Brody's head begins a quarter turn toward his door; the edge of his shadow edges toward its fingers but never reaches them._  
**MILO (OUT LOUD), behind the flashlight, off frame left of S19 (left of centre in S20):** Brody. Don't turn around.  
*Overlays:* A small white italic tag '(OUT LOUD)' above Milo's caption.

**B19** `1:09.58` _Freeze on S19's last frame with a red flash. The end card pops._  
**MILO (V.O.):** Hit one thousand likes for part four. Before Brody turns to his door.  
*Overlays:* End card '1K LIKES = PART 4' pops on the freeze and stays to the end. A red marker circle around its fingers (taking in the edge of Brody's shadow a hair from them). Clock '5:59 PM'. The tally, the top label and the spoken captions go off on the freeze (C5); only the CTA captions, under the card.

---

## 2. How the dots connect

**In one line:** Brody opens Milo's door and it's standing there -> it's been using Milo's voice, so in the dark Brody thinks it's Milo -> it takes whoever opens its door, so it reaches -> light holds it, but the blinds are shut -> Milo rips the blind off -> the sunrise freezes it an inch from Brody -> rule 3: never look through the peephole -> Brody says its peephole is a face, and looks -> it looks back and keeps his face -> now silence won't hide him -> up all night, they sleep straight to sunset -> no power, no phones, an empty flashlight -> TV-remote batteries -> the sun goes one second too soon -> in the dark it switches doors -> it's in Brody's open doorway, behind him -> the beam holds it, but his shadow is a hair from its hand: if he turns, it can move -> "Brody. Don't turn around."

Each link is said or shown on screen in the beat named:

1. (B01, Part 2's freeze): At 5:59 AM Brody opens Milo's bedroom door. It is standing right there in the doorway (Part 2: when Milo's phone died at 5:58, it switched to that door in the dark).
2. (B02-B03): It has been using Milo's voice ('Brody. It's me. Open the door.' in Part 2), and it's pitch dark, so Brody thinks it's Milo: 'Bro. You got tall.'
3. (B04): It takes whoever opens its door (rule 7). Brody opened it with no light on it, so it reaches for him, slowly. In the dark it can move.
4. (B05): Light holds it, and sunrise is at six. But the living-room blinds are shut, so no light can get in.
5. (B06): Milo runs for the window. The cord jams, so he rips the whole blind off the wall.
6. (B07): Dawn floods in. Light holds it: it's frozen mid-reach, an inch from Brody's face.
7. (B08): Frozen, it can't stop Brody ducking out from under its arm. (Its jacket is too small: a plant for Ep 7.)
8. (B09-B10): Rule 3: never look through the peephole. Brody argues that its peephole isn't a peephole, it's a face, and looks into it.
9. (B11-B12): Pitch black inside, then the black blinks: it looked back. Rule 3 broken. Now it knows his face.
10. (B13): So Part 2's trick, staying silent, no longer hides Brody. It can find him anywhere.
11. (B14): They were up all night, so both boys sleep in the daylight, where it's held, straight to sunset, with no time to get ready.
12. (B15): The power is still out (the dead switch) and both phones died in Part 2, so the old flashlight is their only light, and it's empty. They take the TV remote's batteries. The last strip of sun slides off its fingers before the flashlight is ready: one second of black.
13. (B16): In that second it moved. Milo's doorway is empty. In the dark it switches doors (rule 4).
14. (B17): It went to the open door right behind Brody (a new peephole on his door shows it's been there). He said nothing, but it has his face, so it found him anyway.
15. (B17): The beam holds it, but the edge of Brody's own shadow lies a hair from its fingers. A shadow is dark, and in the dark it can move (B04, B07): if he turns, his shadow hits its hand.
16. (B18-B19): So Milo, out loud, while the beam holds it: 'Brody. Don't turn around.' Freeze on Brody's head starting to turn.

---

## 3. Questions a first-time viewer might ask

| Question | Where the episode answers it |
|---|---|
| Who is the narrator? Is that Milo in the doorway? | B02: "That's not me." Milo is on the hall floor. |
| Why does Brody think it's Milo? | B02: it's been using Milo's voice, and it's pitch dark. |
| Why does it reach for Brody? | B04: it takes whoever opens its door, and Brody just opened it. |
| Why doesn't it just grab him? | Shown, not said: its reach is a slow creep (B04, B06), because it never lunges or runs (bible rule 6), and Milo gets about 6.5 s. |
| In Part 2 it hid behind the closet's back wall. Why is it standing right in the doorway now? | Not said in Part 3. It follows from Part 2's 'It only moves in the dark': Brody opened this door in the dark, the closet in the light. |
| Why the window? | B05: light holds it, and sunrise is at six, but the blinds are shut. |
| Why doesn't Milo use a phone flashlight? | Both phones died in Part 2; B14 shows them dead on the coffee table. |
| Why does it stop an inch from his face? | B07: it can't move in the light. |
| Why doesn't it go after Milo? | Milo never opened its door, it can't move while lit, and Milo kept quiet in the dark (Part 2). |
| What does 'It looks back' mean? | B09-B12: Brody looks into its peephole, the black blinks, and it keeps his face. |
| Why does Brody look? | B10: he argues it's a face, not a peephole, so the rule doesn't count. |
| What changed after he looked? | B13: silence won't hide him any more; it can find him anywhere. |
| Why don't they just leave? | B13: it can find him anywhere. |
| Why did they sleep next to it all day instead of getting ready? | B14: "Up all night. We sleep straight to sunset." They hadn't slept, and it was held in the daylight. |
| Why not turn on the lights? | B15: the switch is dead (the power is still out). |
| Why the TV remote? | B15: the flashlight is empty and the phones are dead. |
| How did it get out of the doorway? | B15-B16: the last sun leaves it, and in one second of dark it switches doors. |
| Why is it at Brody's door? | B17: it has his face, so it found him without a word. His door was standing open (B14, B15), and a new peephole on it shows it's been there. |
| Why doesn't it take Brody right now? | The beam is on it, so it's held (B07's rule). |
| Why 'Don't turn around'? | B17: "If he turns, his shadow hits its hand." A shadow is dark, and in the dark it can move (B04, B07). S19 shows the edge of his shadow a hair from its fingers. |
| Milo said in Part 2 that if he talks, it finds him. Why does he talk now? | Not said: the beam is on it, so it can't move (B07). What it costs him is Part 4's. |
| Why is its jacket too small? | Not answered (the Ep 7 clue, comment bait). |
| How long will the batteries last? | Not answered (Part 4). |

**Checked against the bible's monster rules (section 6) and the do-not-copy list:**

- Rule 1 (3:00 AM, knocks in threes): untouched; it has been inside since Part 1, and there are no knocks in this part (departure 7). Where it is between sunset and 3:00 AM is the Part 4 outline's to settle (bible writers' note).
- Rule 2 (keeps voices heard near a door): "It's been using my voice." (B02) refers to Part 2's lines in Milo's voice. It doesn't speak in this part.
- Rule 3 (invited): since Part 1. Nothing new.
- Rule 4 (any door; one at a time; changes doors only in the dark; may stand in an open doorway; never steps past the threshold): Milo's bedroom door (B01, from Part 2) -> Brody's bedroom door (B15-B17, in the one second of black). Never at two doors at once.
- Rule 5 (its face is a peephole; looking lets it look back and keeps your face; a peephole appears where it has been): B11-B12, and the new peephole on Brody's door (B15, B17).
- Rule 6 (moves only in the dark; light holds it; it can still blink; a silent person is hidden unless it has their face; a shadow is dark): it moves only in the dark (B01, B04, B06, the black in B15), and only as a slow creep or curl of the fingers; it's frozen in every lit shot and only blinks (B11, B13). It never lunges, runs or chases. B17's shadow line is the rule's shadow clause.
- Rule 7 (takes whoever opens a door it is behind after 3 AM, unless light is on it; a take light interrupts isn't over): Brody opens Milo's door at 5:59 AM in the dark, so it reaches for him; the sunrise holds it before it can take him. Nobody is taken.
- Rule 8 (can't laugh): not used.
- What we're allowed to show (Ep 3 row): the whole figure frozen in light, several times; in the dark a dim shape and its fingers, slowly; its peephole face close up, blinking; one hand curling round a door frame; a peephole on a door. Never: a mouth or teeth, gore, it touching anyone, it moving while lit, it lunging, running or chasing. None appear.
- Do not copy: Slender Man (ours is broad, door-wide, a too-small navy blazer, putty-gray skin, a toy head with a peephole, always in a doorway; the warm beam keeps the head gray, never white). Lights Out (one cut to black and one light return that stays on, no flicker). Skibidi Toilet (the head is the toy cylinder with a small brass door peephole, never a box with a lens). Weeping Angels / SCP-173 (held by light, not by being watched: in B04 Brody looks straight at it and it moves anyway, because it's dark; 'Don't turn around' is about his shadow, not about keeping eyes on it). A Quiet Place (it finds people by what they say or by a face it has kept, never by noise; nobody says 'don't make a sound'). DOORS (no chase, no hiding spot, no eyes on walls; keep the lens dark and brass-ringed). Coraline (the peephole is a face, not a portal). No brand, logo or platform name.

---

## 4. Voices

One voice, one speed and one level per character, for every line. No whispering, no emotional delivery, no pitch shifts and no per-line speed changes. Milo's one line in the scene is the narrator's exact render; only where he stands and the (OUT LOUD) tag set it apart.

| Voice | Who | Kokoro voice | Speed | Effects | Pan | Plan | Mix |
|---|---|---|---|---|---|---|---|
| **NARRATOR** | Milo, first person, voice-over (never on camera) | am_adam | 1.09 | none | +0.0 | Kokoro am_adam at speed 1.09 for every line (Part 1's base speed, as in Part 2). Read flat; the words and the pauses carry it. | Dry, centered and close. The reference loudness: every speaker is normalized to the same level. White captions. |
| **BRODY** | Brody, Milo's roommate | am_puck | 1.15 | Part 1's fixed 'bright' EQ, exactly highpass=f=120,treble=g=3 | -0.2 | Kokoro am_puck at speed 1.15 with exactly highpass=f=120,treble=g=3 for every line, as Parts 1 and 2 shipped. No shout, no whisper, no acted delivery. | Dry and close, placed where he stands: frame left of it in every shot he speaks in (S02, S09, S11), pan -0.2 in the voice track. Same loudness as the narrator. Green captions. |
| **MILO** | Milo speaking in the scene, out loud (B18 only) | am_adam | 1.09 | none | -0.3 | The NARRATOR's exact render: the same Kokoro voice, speed, clip trim and cleaning chain, with no extra processing. No lip-sync (his mouth decal never moves). | Dry, placed where he stands: behind the flashlight, off frame left of S19 (left of centre in S20), pan -0.3 in the voice track; the same loudness as every line. White captions in quote marks under a small '(OUT LOUD)' tag. |

**Lines per voice:**

**NARRATOR** (105 words, 12 lines)

- B02 @ 0:01.94 (3.33 s): That's not me. It's been using my voice.
- B04 @ 0:07.64 (2.74 s): It takes whoever opens its door.
- B05 @ 0:10.38 (3.15 s): Sunrise is at six. The blinds are shut.
- B07 @ 0:20.03 (3.14 s): It can't move in the light.
- B09 @ 0:26.21 (2.71 s): Rule three: never look through the peephole.
- B11 @ 0:32.01 (3.75 s): Pitch black inside. Then the black blinks.
- B12 @ 0:35.76 (3.01 s): It looked back. Now it knows his face.
- B13 @ 0:38.77 (3.55 s): Silence won't hide him. It can find him anywhere.
- B14 @ 0:42.32 (4.26 s): Up all night. We sleep straight to sunset.
- B16 @ 0:56.78 (3.82 s): In one second of dark, it switched doors.
- B17 @ 1:00.60 (6.40 s): He didn't say a word. It found him anyway. If he turns, his shadow hits its hand.
- B19 @ 1:09.58 (4.90 s): Hit one thousand likes for part four. Before Brody turns to his door.

**BRODY** (17 words, 4 lines)

- B01 @ 0:00.00 (1.94 s): Milo?
- B03 @ 0:05.27 (2.37 s): Bro. You got tall.
- B08 @ 0:23.17 (3.04 s): Bro. Your jacket's too small.
- B10 @ 0:28.92 (3.09 s): That's not a peephole. That's a face.

**MILO** (4 words, 1 line)

- B18 @ 1:07.00 (2.58 s): Brody. Don't turn around.

---

## 5. Overlays

One rule strip, never the whole note: H.'s marker handwriting on a torn strip of yellowed lined paper, Part 2's style, sliding in above its head in S10 and held from B09's start to B10's end (pause-bait), with the captions below it. Exact text:

```text
3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.
```

- Corner clock, small, red, top-left: '5:59 AM' (B01-B06); flips to '6:00 AM' on the dawn (B07); spins '6:02 AM' to '5:57 PM' in the B14 time-lapse, landing on 'sunset'; '5:58 PM' from B15's first frame; flips to '5:59 PM' on B16's click and stays to the end.
- Top label 'DON'T OPEN THE DOOR - PART 3' (small, white, top safe zone) from the cut to S03 in B02 to the freeze.
- Corner tally 'RULES BROKEN: 2' (carried over from Part 2) from the cut to S03 in B02; the 'RULE 3: BROKEN' stamp slams center on 'back' in B12 and shrinks into it: 'RULES BROKEN: 3', on screen to the freeze, where it goes off with the top label and the spoken captions (C5).
- B09-B10: the rule 3 strip, held from B09's start to B10's end (pause-bait).
- B10: Brody's name tag with an arrow: 'BRODY - SURVIVAL SKILLS: STILL 0' (bible 10.4's sequence).
- Sound captions, red: 'RRRIP.' on the blind coming down (B06) and 'CREEEAK.' (right side) on the black (B15). Nothing else is captioned as a sound.
- B18: a small white italic tag '(OUT LOUD)' above Milo's caption.
- B19: a red flash on the freeze, a red marker circle around its fingers (taking in the edge of Brody's shadow a hair from them), and the end card '1K LIKES = PART 4', on from the freeze to the end.
- Caption colours: narrator white with one yellow or red key word; Brody green; Milo out loud white in quote marks under the '(OUT LOUD)' tag; sound captions red.
- Not used in Part 3: the full rules note, the knock counter, the battery icon, door-to-door arrows, the corner pops, the goofy music.

---

## 6. Monster shots (keep the rule)

Every shot where any part of it is visible. It moves only in the dark (the faint render fill, no in-world light), and only as a slow creep or curl of the fingers; it is frozen in every lit shot and may only blink.

| Beat | Setup | Framing | Light | What's visible | Moves on screen? |
|---|---|---|---|---|---|
| B01 | S02 | Low past Brody's shoulder, up into the doorway | dark | The stooped door-wide shape filling the doorway, head ducked under the frame; three fingers curling round the frame. No lit window in Milo's room | finger curl |
| B02 | S04 | Side-on two-shot, Brody small at left | dark | The stooped shape over Brody; the blazer and peephole don't read yet | no: frozen or still |
| B03 | S02 | As B01 | dark | As B01 | no: frozen or still |
| B04 | S05 | Close on the fingers, Brody's grin soft at frame right | dark | Three gray fingers, one joint too many, the blazer cuff | finger creep |
| B06 | S07 | Tracking Milo; the doorway's edge at frame left | dark | A slice of torso and blazer | no: frozen or still |
| B06 | S05 | As B04 | dark | The fingers, an inch closer to Brody | finger creep |
| B07 | S08 | The reveal: the doorway from the living room, the whole figure, Brody small under its reach | dawn | Everything: the door-wide torso, the too-small navy blazer and tiny brass buttons, the long fingers an inch from Brody's face, the cylinder head with the brass peephole | no: frozen or still |
| B08 | S09 | Side-on wide, then the punch-in on the blazer | daylight | The whole figure, then the blazer sleeves and buttons | no: frozen or still |
| B09 | S10 | Extreme close-up of the head, the rule strip above | daylight | The blank putty-gray head, the brass peephole | no: frozen or still |
| B10 | S11 | Brody on the chair, his eye a finger's width off its lens | daylight | Its head, shoulders and one arm | no: frozen or still |
| B11 | S11 | As B10, 0.5 s | daylight | Its head, shoulders and one arm | no: frozen or still |
| B11 | S12 | POV into its peephole | daylight | Black inside; the blink and a faint brass rim | blink |
| B12 | S13 | Low from the floor, its head high above Brody | daylight | Head and torso from below | no: frozen or still |
| B13 | S13 | As B12 | daylight | Head and torso from below | no: frozen or still |
| B13 | S10 | Extreme close-up of the head | daylight | The peephole; it blinks once on 'anywhere' | blink |
| B15 | S15 | Milo at the switch, its fingers behind him | sunset strip | Fingers and cuff, in the strip | no: frozen or still |
| B15 | S05 | Close on the fingertips | sunset strip | Fingertips; the strip slides off them and the cut to black comes as it leaves (it moves only in the black, unseen) | no: frozen or still |
| B17 | S19 | Front-on: Brody in the beam, it stooped in his open doorway behind him | beam | The whole figure, frozen, fingers an inch from the back of Brody's head, the edge of Brody's shadow a hair from them; the new brass peephole high on Brody's door | no: frozen or still |
| B18 | S19 | As B17, Brody's head starting a quarter turn | beam | As B17; the shadow's edge closer, never on its fingers | no: frozen or still |
| B19 | S19 | The freeze frame | beam | As B18, frozen | no: frozen or still |

- It is never seen moving in light (a blink is the one exception) and never lunges, runs or chases. In the dark its only on-screen motion is a slow creep or curl of the fingers (B01, B04, B06). All fast action is the boys'.
- It never touches anyone (both reaches stop an inch short), and nobody touches it: no limb brushes it in the B08 limbo, and Brody's eye stays a finger's width off its lens in B10-B11. At phone size an inch of 3D clearance reads as contact, so every near-miss needs a gap you can see in the frame.
- In every lit shot the light visibly falls on it, not only on Brody: whatever holds it has to be on it. Keep everyone's shadow off it, except the edge of Brody's shadow a hair from its fingers in S19 (B17-B19), which the story means.
- Its feet stay on the threshold; it never steps past it into the room. The step-3 blocking: a deep bend at the hips (about 1 rad) brings its head and shoulders out under the 7.2 door head (the look test: 10.27 tall, head top 9.41 even stooped).
- Its head is always the putty-gray toy cylinder with a small brass door peephole (dark glass, a small catchlight, never an emissive blue), its round top showing, never a box with a camera lens, never white. No mouth or teeth.

---

## 7. Plants, payoffs, laughs and comment bait

| Plant | Where | What |
|---|---|---|
| Part 2's freeze | Part 2 B19-B20 -> B01 | The hand on the knob pays off: this time he opens it. |
| It's been using Milo's voice | Part 2 -> B02-B03 | Why Brody calls it 'Milo' in the dark. |
| It takes whoever opens its door | Bible rule 7 -> B04 -> B07 -> B17 | Said before it reaches. Light interrupts the take; the take isn't over (B17). |
| Light holds it | Part 2 -> B05-B07 -> B15 -> B17-B19 | The sunrise freezes it, the sunset frees it, and the flashlight holds it at the freeze. |
| In the dark it can move | B01, B04, B06 -> B17 | Its fingers creep only in the dark; so a shadow, which is dark, is the danger at the freeze. |
| The too-small jacket | B08 -> Ep 7 | Brody's joke is the season's biggest clue (H.'s blazer). Never explained here. |
| Rule 3 strip | B09-B10 -> B11-B12 | The strip's 'IT LOOKS BACK.' is what B12 says out loud: 'It looked back.' |
| Peephole vs face | B10 -> B11-B12 | The joke is exactly what the next scare uses. |
| Silence hides you | Part 2 -> B13 -> B17 | Part 2's trick, broken on screen: Brody's hands are over his mouth when it finds him. |
| Up all night | Parts 1-2 -> B14 | Why they slept next to it straight to sunset. |
| Brody's open bedroom door | B14 (in frame, never pointed at) -> B15 (Brody pops up beside it) -> B17 | The rewatch detail: the door it uses was open the whole time. |
| Dead phones on the coffee table | B14 -> B15 | Why it's a flashlight on TV-remote batteries. |
| A new peephole wherever it has been | Bible rule 5 -> B15 (the crack of wood on the black) -> B17 | The brass peephole high on Brody's door shows where it went, the way Part 2's peepholes did. |
| Brody's shadow | B17 -> B18-B19 -> Part 4 | The edge of his shadow a hair from its fingers: if he turns, it can move. The freeze holds on the moment before. |
| TV-remote batteries | B15 -> Part 4 | How long will the beam last? |
| 5:59 AM / 5:59 PM | Part 2's freeze -> B19 | Both freezes at 5:59, twelve hours apart. |
| Tally and name tag | B02 'RULES BROKEN: 2' -> B12 '3'; B10 'SURVIVAL SKILLS: STILL 0' | Bible 10.3-10.4. |

Three laughs, all before the dread (none after B10): B03 "Bro. You got tall." (arms open for a hug, talking to the monster), B08 "Bro. Your jacket's too small." (roasting a frozen monster's outfit, with the punch-in and a 'bwomp'; also the Ep 7 clue), B10 "That's not a peephole. That's a face." (rules-lawyering, with the name tag; the next scare uses exactly this joke).

**What the comments will argue about:**

- Brody's bedroom door was open the whole time. Did you see it?
- Is its peephole a peephole or a face? Did Brody break the rule?
- How long do TV-remote batteries last?
- Why is its jacket too small? Whose is it?
- Should Brody turn around? His shadow is a hair from its hand.
- Both parts freeze at 5:59.
- Quotable lines: "Bro. You got tall." / "Bro. Your jacket's too small." / "That's not a peephole. That's a face." / "Pitch black inside. Then the black blinks." / "If he turns, his shadow hits its hand."

---

## 8. Where this departs from the house rules (approved with the story)

1. A6, 'never show it whole in clear light': shown whole three times, at the creator's direction ('Show the monster in this part'). Always frozen.
2. A6, 'it moves only in the dark, between shots': its fingers move on screen in the dark (B01, B04, B06), under the faint render fill, as a slow creep or curl only. It is never seen moving in light, and never lunges, runs or chases (the creator: 'keep the rule').
3. A7, jokes: the first joke lands at about 5 s (A7: none in the first 10 s or so) and the last at about 40-45% (A7: about 69-72%). This follows the brief: 2-3 laughs before about 60%, nothing funny once the dread starts.
4. A4 / bible section 4, Milo speaks in the scene (B18): the narrator's own render, placed where he stands, tagged '(OUT LOUD)', with no lip-sync (bible section 4 now allows it).
5. A1 numbers and setups: about 75 s, 19 beats, 126 words, 20 setups, about 33 timeline segments before the freeze. The runtime, beats and words follow the creator's direction, not A1's 56-59 s; the 20 setups follow bible section 3's action-episode limit. The action cuts (about 1.5 s) are faster than A1's 'every 2-3 s'.
6. A3, the first seconds: the hook opens on a latch click and Brody's 'Milo?' (0.95 s), not the narrator within 0.1 s, and it's a straight continuation, not a flash-forward (the same kind of departure as Part 2's).
7. A3 / A6, the signature sound: no knock anywhere in this part. Frame 1's sound is the latch click, and the peak is the brass CLACK.
8. A2, the beat map: no sound-only TEST beat; the two action beats stand in for it. The CTA runs about 4.9 s (A2: 4.0-4.5 s).
9. Bible section 4, tense: 'It looked back.' and 'it switched doors' are past tense for things that just happened off screen; everything else is present tense.
10. The bible's old Ep 3 lines aren't used ('Brody. You fell asleep during a monster.', '...Yeah. That's Milo.', the forty-nugget bet, 'Bro. Don't turn around.'); the bible's Ep 3 synopsis is replaced (applied).
11. B16's tail takes the outline's 0.05 s at the head of B17 (the silence after 'doors' runs 1.15 s to the CLACK, as before), so B17 starts on its own cut: the hard cut to S19 is B17's first frame. No time moves.
12. Brody's 'eyes go wide' (the outline's B18 body cue) is dropped: his grin decal never changes (VIDEO_RULES A5). His head's quarter turn carries it.

---

## 9. Bible changes (approved; applied to SERIES_BIBLE.md in commit 1aa82a0)

1. Section 6, 'What we're allowed to show': the Ep 3 row is the whole figure, frozen in light, several times; in the dark only a dim shape and its fingers, which may move slowly; its peephole face close up, blinking; one hand curling round a door frame; a peephole appearing on a door. Eps 4-8: whole only when frozen in light. Never: a mouth or teeth, gore, it touching anyone, it moving while lit, it lunging, running or chasing.
2. Section 3: the monster is unseen in Eps 1-2 and shown whole from Ep 3, but only ever frozen in light.
3. Section 6, rule 4: in the dark it can also stand in any open doorway; when someone opens its door it stands in the doorway and reaches for them, slowly; it never steps past the threshold.
4. Section 6, rule 5: its face is a peephole too; look into it and it looks back and keeps your face, and from then on, in the dark, it can find you at any door, whether you speak or not.
5. Section 6, rule 6: a silent person is hidden from it unless it has their face; it stays behind doors or in an open doorway. New: a shadow is dark, so anything of it that lies in someone's shadow can move (Ep 3: "If he turns, his shadow hits its hand."). New, at the creator's direction ('keep the rule'): it is never seen moving while lit (a blink excepted), never lunges, runs or chases, and in the dark its only on-screen motion is a slow creep or curl of the fingers; fast action is always the people's.
6. Section 6, rule 7: Ep 3's example, and a take that light interrupts isn't over.
7. Writers' notes: daylight holds it like any light (sunset frees it); the power stays out through Ep 3's day; the 3:00 AM knock and how far 'anywhere' reaches are for the Part 4 outline.
8. The name (THE LATE GUEST) moves to Ep 7; Mom's text moves to Ep 5.
9. Section 8: Ep 3's dawn, day and sunset; daylight through the west window and the old battery flashlight as light sources; from Ep 3 on, no blind, Brody's door open and a third peephole on Brody's door; in a lit shot keep everyone's shadow off it unless the story means it to move.
10. Section 11: the new Ep 3 synopsis, with both approved lines ("Up all night. We sleep straight to sunset." and "If he turns, his shadow hits its hand."); Ep 4 picks up at 5:59 PM on Day 1 and the later night numbers move one earlier; the stakes line.
11. Sections 1, 3 and 4: Eps 1-3 share Night 1 and the day after; action set pieces and up to 20 setups; Milo may speak out loud in the narrator's exact render, tagged (OUT LOUD), no lip-sync.

---

## 10. Alternate CTA lines (same beat, same timing)

| Goal | Spoken CTA | End card |
|---|---|---|
| 1,000 (default) | Hit one thousand likes for part four. Before Brody turns to his door. | 1K LIKES = PART 4 |
| 500 | Hit five hundred likes for part four. Before Brody turns to his door. | 500 LIKES = PART 4 |
| 250 | Hit two hundred fifty likes for part four. Before Brody turns around. (12 words) | 250 LIKES = PART 4 |
| 2,500 | Hit twenty-five hundred likes for part four. Before Brody turns around. (11 words) | 2.5K LIKES = PART 4 |

---

## 11. Shot plan (camera setups; locked at step 3)

| Setup | Beats | What it is |
|---|---|---|
| S01 | B01 | Close on Milo's bedroom door from Brody's side, pitch dark: the brass peephole high in frame, Brody's wristband hand on the knob. The latch clicks and the door swings in (0.5 s). Part 2's S12 composition, re-rendered; new: the door opening. |
| S02 | B01, B03 | Low, past Brody's shoulder (frame left), up into the dark doorway: the stooped door-wide shape, fingers curling round the frame. |
| S03 | B02, B05 | Medium on Milo on the hall floor by the open closet, hands over his mouth; locked off, dark. Part 2's S13, re-rendered; new: the hands coming down (B05). |
| S04 | B02 | Side-on two-shot in the dark: Brody small at left, the shape stooped over him in the doorway. |
| S05 | B04, B06, B15 | Close on its fingers: creeping toward Brody's grin in the dark (B04, B06); in the last orange strip of sunset (B15). One setup, two light states. |
| S06 | B05, B06, B07 | The living-room window on the left wall: the blinds shut in the dark (B05); Milo jams the cord and rips the blind off (B06); gray-gold dawn bursts in (B07). |
| S07 | B06 | Tracking Milo as he sprints out of the hall mouth past the dark doorway, the shape's edge at frame left. |
| S08 | B07, B16 | THE REVEAL: Milo's bedroom doorway from the living room, the monster whole in the dawn light (falling on it, not only on Brody), frozen mid-reach over Brody. Reused dark and empty in the flashlight beam (B16). |
| S09 | B08 | Daylight, side-on wide: Brody limbos out under its arm (frame left of it after); snap punch-in on the blazer. |
| S10 | B09, B13 | Extreme close-up of its head in daylight, the brass peephole, the rule strip above; it blinks (B13). The cylinder's round top shows (a slightly high or 3/4 camera): never a box with a lens. |
| S11 | B10, B11 | Brody on a kitchen chair (frame left), his eye a finger's width off its lens, never touching; its head and shoulders in frame. |
| S12 | B11 | POV into its peephole: a round fisheye ring, pitch black; the black blinks. Mostly a 2D comp. |
| S13 | B12, B13 | Low from the floor: Brody falls onto his back, its head high above him. |
| S14 | B14 | Time-lapse from beside the TV: the boys asleep on the couch, dead phones on the coffee table, Brody's bedroom door open on the right wall; the monster out of frame. Daylight to sunset. |
| S15 | B15 | Milo's hand on the wall switch beside his doorway, its frozen fingers in the narrowing orange strip behind. Cheat to note: the strip on its fingers (S15, S05) has to be angled for these shots (on the built set a low sun through the left-wall window runs toward Brody's door, not Milo's). |
| S16 | B15 | The old flashlight in Milo's hands: the dead click and empty slot; the catch and the battery jammed home. |
| S17 | B15 | The coffee table: the TV remote cracked open, batteries popping, one rolling under the couch. |
| S18 | B15 | Brody dives under the couch and pops up beside his open bedroom door, tossing the battery. |
| S19 | B17, B18, B19 | THE PEAK: the beam on Brody, front-on, and the monster stooped in his open doorway behind him, fingers an inch from the back of his head, a new peephole high on his door. The warm beam (an old bulb, so its gray head never reads white) comes from Milo, off frame left, past Brody's head, and lights its fingers; the edge of Brody's own shadow lies a hair from its fingertips, visibly not on them, so turning his body would swing the shadow onto its hand ('If he turns, his shadow hits its hand.'). Brody's quarter head turn (B18) brings the edge closer but never onto them. It becomes the freeze. |
| S20 | B18 | Milo behind the flashlight, the beam toward camera, a soft flare; Milo framed left of centre (his voice sits left: where he stands relative to S19). |

---

## 12. Step 2: the voices as measured

Every sentence rendered once at its speaker's one speed (`tools/animatic/voice_lines.py`, fixed-sentence mode, config `ep03/src/voices.py`), cleaned with VIDEO_RULES D3's chain exactly as Part 2 (24 -> 48 kHz once, 75 Hz high-pass, syllable compression, -16.2 LUFS on the stereo bus within 0.018 dB, -5 dBTP true-peak limit, 15/40 ms trims, 10/30 ms fades) and checked by the offline recognizer. Files: `ep03/audio/lines/` (one WAV per sentence + manifest.json), `audio/voice-track.wav` (48 kHz 24-bit; Brody and Milo out loud placed where they stand), `voice-track-preview.mp3`, `voice-timeline.png`, `timing.json`, `word_times.json`.

**Against the outline's targets** (v2 as approved, before the two line changes; a move over 0.3 s is marked):

| Beat | Speaker | Outline dur | Measured dur | Outline start | Start | Start moved | Length moved |
|---|---|---|---|---|---|---|---|
| B01 | BRODY | 1.97 | 1.94 | 0:00.00 | 0:00.00 | +0.00 | -0.03 |
| B02 | NARRATOR (Milo, V.O.) | 3.33 | 3.33 | 0:01.97 | 0:01.94 | -0.03 | +0.00 |
| B03 | BRODY | 2.38 | 2.37 | 0:05.30 | 0:05.27 | -0.03 | -0.01 |
| B04 | NARRATOR (Milo, V.O.) | 2.74 | 2.74 | 0:07.68 | 0:07.64 | -0.04 | +0.00 |
| B05 | NARRATOR (Milo, V.O.) | 3.15 | 3.15 | 0:10.42 | 0:10.38 | -0.04 | +0.00 |
| B06 | (no words) | 6.50 | 6.50 | 0:13.57 | 0:13.53 | -0.04 | +0.00 |
| B07 | NARRATOR (Milo, V.O.) | 3.14 | 3.14 | 0:20.07 | 0:20.03 | -0.04 | +0.00 |
| B08 | BRODY | 3.06 | 3.04 | 0:23.21 | 0:23.17 | -0.04 | -0.02 |
| B09 | NARRATOR (Milo, V.O.) | 2.71 | 2.71 | 0:26.27 | 0:26.21 | -0.06 | +0.00 |
| B10 | BRODY | 3.09 | 3.09 | 0:28.98 | 0:28.92 | -0.06 | +0.00 |
| B11 | NARRATOR (Milo, V.O.) | 3.75 | 3.75 | 0:32.07 | 0:32.01 | -0.06 | +0.00 |
| B12 | NARRATOR (Milo, V.O.) | 3.00 | 3.01 | 0:35.82 | 0:35.76 | -0.06 | +0.01 |
| B13 | NARRATOR (Milo, V.O.) | 3.55 | 3.55 | 0:38.82 | 0:38.77 | -0.05 | +0.00 |
| B14 | NARRATOR (Milo, V.O.) | 4.08 | 4.26 | 0:42.37 | 0:42.32 | -0.05 | +0.18 |
| B15 | (no words) | 10.20 | 10.20 | 0:46.45 | 0:46.58 | +0.13 | +0.00 |
| B16 | NARRATOR (Milo, V.O.) | 3.77 | 3.82 | 0:56.65 | 0:56.78 | +0.13 | +0.05 |
| B17 | NARRATOR (Milo, V.O.) | 4.09 | 6.40 | 1:00.42 | 1:00.60 | +0.18 | +2.31 **moved** |
| B18 | MILO (OUT LOUD) | 2.59 | 2.58 | 1:04.51 | 1:07.00 | +2.49 | -0.01 **moved** |
| B19 | NARRATOR (Milo, V.O.) | 4.88 | 4.90 | 1:07.10 | 1:09.58 | +2.48 | +0.02 **moved** |

Runtime 74.48 s (outline 71.98 s; limit 75.0 s).

**Voice lines that end less than 0.1 s before the next cut** (every beat boundary plus the cuts inside beats named in the beat table; a cut on a word lands on that word's start):

| Clip | Line | Ends (s) | Cut (s) | Cut | Gap |
|---|---|---|---|---|---|
| B08_BRODY_s2.wav | Your jacket's too small. | 25.609 | 25.300 | B08: snap punch-in on the blazer on 'small' (-> S09) (word start) | runs through it by 0.309 s |

**The recognizer on every clip** (what it heard; the loudness on the stereo bus; the true peak as panned):

| Clip | Line | Heard | Every word | LUFS | dBTP | Pan |
|---|---|---|---|---|---|---|
| B01_BRODY_s1.wav | Milo? | MY LORD | NO | -16.208 | -5.02 | -0.2 |
| B02_NARRATOR_s1.wav | That's not me. | NO THAT'S NOT ME | yes | -16.195 | -5.02 | +0.0 |
| B02_NARRATOR_s2.wav | It's been using my voice. | WELL IT'S BEEN USING MY VOICE SAID | yes | -16.197 | -5.02 | +0.0 |
| B03_BRODY_s1.wav | Bro. | AND BROWN | NO | -16.190 | -5.02 | -0.2 |
| B03_BRODY_s2.wav | You got tall. | WELL YOU GOT TALL | yes | -16.208 | -5.02 | -0.2 |
| B04_NARRATOR_s1.wav | It takes whoever opens its door. | YES IT TAKES WHOEVER OPENS ITS DOOR | yes | -16.193 | -5.02 | +0.0 |
| B05_NARRATOR_s1.wav | Sunrise is at six. | BUT SUNRISE IS AT SIX SUN | yes | -16.195 | -5.02 | +0.0 |
| B05_NARRATOR_s2.wav | The blinds are shut. | YES THE BLINDS ARE SHUT AND | yes | -16.202 | -5.02 | +0.0 |
| B07_NARRATOR_s1.wav | It can't move in the light. | YES IT CAN'T MOVE IN THE LIGHT | yes | -16.198 | -5.02 | +0.0 |
| B08_BRODY_s1.wav | Bro. | AND BROWN | NO | -16.190 | -5.02 | -0.2 |
| B08_BRODY_s2.wav | Your jacket's too small. | WELL YOUR JACKET'S TOO SMALL | yes | -16.200 | -5.02 | -0.2 |
| B09_NARRATOR_s1.wav | Rule three: never look through the peephole. | THREE RULE THREE NEVER LOOK THROUGH THE PEEP HOLE | yes | -16.206 | -5.02 | +0.0 |
| B10_BRODY_s1.wav | That's not a peephole. | WELL THAT'S NOT A PEEP HOLE SAID | yes | -16.207 | -5.02 | -0.2 |
| B10_BRODY_s2.wav | That's a face. | YES THAT'S A FACE | yes | -16.204 | -5.02 | -0.2 |
| B11_NARRATOR_s1.wav | Pitch black inside. | AND PITCH BLACK INSIDE | yes | -16.204 | -5.02 | +0.0 |
| B11_NARRATOR_s2.wav | Then the black blinks. | THEN THE BLACK BLINKS | yes | -16.207 | -5.02 | +0.0 |
| B12_NARRATOR_s1.wav | It looked back. | IT LOOKED BACK | yes | -16.201 | -5.02 | +0.0 |
| B12_NARRATOR_s2.wav | Now it knows his face. | NOW IT KNOWS HIS FACE | yes | -16.196 | -5.02 | +0.0 |
| B13_NARRATOR_s1.wav | Silence won't hide him. | YES SILENCE WON'T HIDE HIM HE SAID | yes | -16.199 | -5.02 | +0.0 |
| B13_NARRATOR_s2.wav | It can find him anywhere. | YES IT CAN FIND HIM ANYWHERE | yes | -16.208 | -5.02 | +0.0 |
| B14_NARRATOR_s1.wav | Up all night. | BUT UP ALL NIGHT | yes | -16.199 | -5.02 | +0.0 |
| B14_NARRATOR_s2.wav | We sleep straight to sunset. | WELL WE SLEEP STRAIGHT TO SUNSET AND | yes | -16.192 | -5.02 | +0.0 |
| B16_NARRATOR_s1.wav | In one second of dark, it switched doors. | IN ONE SECOND OF DARK IT SWITCHED DOORS AND | yes | -16.203 | -5.02 | +0.0 |
| B17_NARRATOR_s1.wav | He didn't say a word. | YES HE DIDN'T SAY A WORD BUT | yes | -16.208 | -5.02 | +0.0 |
| B17_NARRATOR_s2.wav | It found him anyway. | YES IT FOUND HIM ANYWAY | yes | -16.190 | -5.02 | +0.0 |
| B17_NARRATOR_s3.wav | If he turns, his shadow hits its hand. | YES IF HE TURNS HIS SHADOW HITS ITS HANDS | NO | -16.204 | -5.02 | +0.0 |
| B18_MILO_s1.wav | Brody. | AND BRODIE | yes | -16.204 | -5.02 | -0.3 |
| B18_MILO_s2.wav | Don't turn around. | WELL DON'T TURN AROUND SAID | yes | -16.203 | -5.02 | -0.3 |
| B19_NARRATOR_s1.wav | Hit one thousand likes for part four. | I HIT ONE THOUSAND LIKES FOR PART FOUR SAID | yes | -16.206 | -5.02 | +0.0 |
| B19_NARRATOR_s2.wav | Before Brody turns to his door. | THEN BEFORE BRODIE TURNS TO HIS DOOR HE SAID | yes | -16.192 | -5.02 | +0.0 |

**TTS-text fixes** (`voices.py` TTS_FIX; never a speed):

- `B10_s1`: {'phonemes': 'ðæts nˌɑːt ə pˈiːphˌoʊl.', 'heard': ("YES THAT'S NOT PEOPLE", "WELL THAT'S NOT A PEEP HOLE SAID")}
- `B14_s1`: {'phonemes': 'ˌʌp ˌɔːl nˈaɪt.', 'heard': ('A BULL NIGHT', 'BUT UP ALL NIGHT')}
- `B19_s1`: {'phonemes': 'hˈɪt wˈʌn θˈaʊzənd lˈaɪks fˌɔːɹ pˈɑːɹt fˈɔːɹ.', 'heard': ('I HIT ONE THOUSAND LEGS FOR PART FOUR', 'I HIT ONE THOUSAND LIKES FOR PART FOUR SAID')}

**Still missed after 3 or more tries:**

- `B01_s1`: 'Milo?' heard as MY LORD. Kokoro says the name right (mˈaɪloʊ); the recognizer doesn't know it. Whole beat: 'I MY LORD' (tried: text 'Mylo?' (MY LORD), lead 'Oh,' (OH WELL), text 'My-lo?' (I LOW I), phonemes 'mˈaɪloʊ?' (MY LORD), lead 'Hey,' (OH NO), phonemes 'mˈaɪlˌoʊ?', phonemes 'mˈaɪlo?', text 'Mylow?', phonemes 'mˈaɪ lˈoʊ?', text 'Milo..?', phonemes 'mˈaɪlˌoʊ', text 'Milo', phonemes 'mˈaɪloː?')
- `B03_s1`: 'Bro.' heard as AND BROWN, as in Part 2 (the recognizer writes this voice's 'bro' as BROW, BROAD or BROWN, never BRO). Whole beat: 'YOU BROW YOU GOT TALLOW' ('tall' run into the beat's silence) (tried: text 'Bro,' (BROAD), text 'Bro' (I BROAD), phonemes 'bɹoʊ.' (BROWNE), phonemes 'bɹˈoʊ,' (BROAD), and Part 2's 7 tries on the same render)
- `B08_s1`: 'Bro.' heard as AND BROWN: the same render as B03_s1 (same voice, speed and text). Whole beat heard in full: 'YOU BROW YOUR JACKET'S TOO SMALL' (tried: text 'Bro,' (BROAD), text 'Bro' (I BROAD), phonemes 'bɹoʊ.' (BROWNE), phonemes 'bɹˈoʊ,' (BROAD), (the same tries as B03_s1: one shared render), and Part 2's 7 tries on the same render)
- `B17_s3`: 'hand.' heard as HANDS on the clip alone (the sentence-final d release); the whole beat is heard in full: '... IF HE TURNS HIS SHADOW HITS ITS HAND' (tried: text without the stop, phonemes without the stop, phonemes 'hˈænd .', phonemes 'hˈɛnd.' (HEAD), phonemes 'hˈæːnd.', phonemes 'hˈænt.', phonemes 'hˌænd.', text without the comma, phonemes 'hˈæn.', phonemes 'hˈand.', not used, though heard right: text '... hand now.' and phonemes 'hˈændə.' (both add a word or a syllable))

**Each spoken beat as it plays** (its clips in place, 0.4 s apart; a miss here is reported, not fixed):

| Beat | Heard | Every word |
|---|---|---|
| B01 | I MY LORD | NO |
| B02 | NO THAT'S NOT ME IT'S BEEN USING MY VOICE I | yes |
| B03 | YOU BROW YOU GOT TALLOW | NO |
| B04 | YES IT TAKES WHOEVER OPENS ITS DOOR | yes |
| B05 | AT LAST SUNRISES AT SIX THE BLINDS ARE SHUT AND | NO |
| B07 | IT CAN'T MOVE IN THE LIGHT IT'S ALONG | yes |
| B08 | YOU BROW YOUR JACKET'S TOO SMALL | yes |
| B09 | THREE RULE THREE NEVER LOOK THROUGH THE PEEP HOLE | yes |
| B10 | YES THAT'S NOT A PEEP HOLE THAT'S A FACE | yes |
| B11 | THEN THE PITCH BLACK INSIDE THEN THE BLACK BLINKS AND | yes |
| B12 | YES IT LOOKED BACK NOW IT KNOWS HIS FACE IT | yes |
| B13 | YES SILENCE WON'T HIDE HIM IT CAN FIND HIM ANYWHERE | yes |
| B14 | BUT UP ALL NIGHT WE SLEEP STRAIGHT TO SUNSET WEEK | yes |
| B16 | IN ONE SECOND OF DARK IT SWITCHED DOORS | yes |
| B17 | NO HE DIDN'T SAY A WORD IT FOUND HIM ANYWAY IF HE TURNS HIS SHADOW HITS ITS HAND | yes |
| B18 | NOW BRODIE DON'T TURN AROUND | yes |
| B19 | HE HIT ONE THOUSAND LIKES FOR PART FOUR BEFORE BRODIE TURNS TO HIS DOOR | yes |

---

## 13. Build checks

Hard checks (the build fails on any):

| Result | Check | Value |
|---|---|---|
| PASS | Runtime <= 75.0 s | 74.48 s |
| PASS | 14-20 beats | 19 beats (17 spoken, 2 wordless action) |
| PASS | No beat over 3.0 w/s over its own length (every speaker) | max 2.66 (B12, NARRATOR) |
| PASS | Narrator average 2.5-2.9 w/s with the scripted holds out (leads over 0.3 s, tails over 0.5 s) | 2.60 w/s (2.58 without the CTA; 2.35 with the holds in) |
| PASS | Short sentences: every sentence <= 9 words | all 30 sentences, longest 8 words |
| PASS | whisper=False on every beat (no whispered lines) | all 19 beats False |
| PASS | Speakers' voices fixed: one voice, one speed, one level each (VOICE_CAST = voices.py = every rendered clip; no per-line settings; clip loudness within 0.1 dB) | NARRATOR am_adam x1.09, BRODY am_puck x1.15, MILO am_adam x1.09; 30 clips, loudness spread 0.018 dB |
| PASS | Milo out loud = the narrator's exact render, placed where he stands, tagged (OUT LOUD), no lip-sync; in-scene lines placed where the speaker stands; no copies (the monster never speaks) | B18 MILO at pan -0.3; BRODY at pan -0.2; NARRATOR centred |
| PASS | The creator's two approved lines, exactly (B14; B17's third sentence, before Milo's out-loud line) | B14 'Up all night. We sleep straight to sunset.'; B17 s3 'If he turns, his shadow hits its hand.' |
| PASS | No digits in the narration | none |
| PASS | Hook: first word by 1.0 s, hook 2 done by 6.0 s (the outline's 3-6 s window) | first word at 0.95 s (BRODY), hook done at 5.27 s |
| PASS | The last beat is the freeze and names the like goal (1000) and the next part | Hit one thousand likes for part four. Before Brody turns to his door. |
| PASS | CTA_ALTERNATES[0] equals the CTA line; the end card says 1K LIKES = PART 4 | 1,000 (default) |
| PASS | Freeze >= 4.5 s | 4.90 s |
| PASS | 12-20 camera setups (bible section 3, an action episode), every one used | 20 setups |
| PASS | Each beat's shots match its first setup and cuts (beats.json orders the contact sheet) | all beats |
| PASS | Every cause -> effect link names the beat(s) that show it, and they exist | 16 links, 19 beats referenced |
| PASS | One 'RULE 3: BROKEN' stamp; the tally goes 'RULES BROKEN: 2' -> 3; the rule 3 strip | B12 at 0:35.76 |
| PASS | Beat lengths add up (lead + clips + 0.4 s gaps + tail; one clip per sentence) | all beats |
| PASS | data.py's dur, clips and gaps are the measured ones (audio/timing.json) | all 19 beats |
| PASS | Every clip heard in full by the offline recognizer, or listed as unresolved after 3+ TTS-text tries (one clip per sentence) | 26 of 30 clips heard in full; still missed after 3+ TTS-text tries (voices.py UNRESOLVED, reported in section 12): ['B01_s1', 'B03_s1', 'B08_s1', 'B17_s3']; whole beats missed: ['B01', 'B03', 'B05'] |
| PASS | Scripted holds kept (>= 0.5 s, shrunk by 0.2 s at most); the black at sunset and the silence after 'doors' >= 1.0 s | B04 0.90 s (tail), B07 0.90 s (lead), B15 1.00 s (black), B16 1.15 s (tail), B17 0.95 s (lead), B19 0.50 s (lead); black 1.00 s; 'doors' to the peak 1.15 s |
| PASS | Keep the rule: never seen moving while lit (a blink excepted); in the dark only a slow finger creep or curl; never a lunge, run or chase | moves only in: B01 S02 (finger curl, dark), B04 S05 (finger creep, dark), B06 S05 (finger creep, dark), B11 S12 (blink, daylight), B13 S10 (blink, daylight) |
| PASS | No forbidden platform or brand words (A9) | none |
| PASS | SCRIPT.md status line | Status: story v2, approved with the creator's two line changes; step 2 done: every time below is measured from the rendered voices. |

Targets (reported, not fatal):

| Result | Check | Value |
|---|---|---|
| **CHECK** | Narrator beats about 3-6 s (hook and freeze excepted) | B04 2.74 s, B09 2.71 s, B17 6.40 s |
| PASS | Brody: 2-4 lines, at most one 'bro' each | B01 1 w, B03 4 w, B08 5 w, B10 7 w |
| PASS | No '...' pauses | 0 |
| PASS | No two lines within about 3 s start with the same word (the outline's rule; B10's 'That's not a peephole. That's a face.' repeats inside one line on purpose) | none |
| PASS | 2-4 laughs, the first by 30 s, the last ending before about 60% | B03 0:05.27, B08 0:23.17, B10 0:28.92; the last ends at 43.0% |
| PASS | Scare peak (the loudest hit) at 80-90% | B17 brass CLACK at 60.60 s = 81.4% |
| PASS | Freeze at 92-95% | 69.58 s = 93.4% |
| PASS | CTA 10-13 words over a 4.0-5.0 s freeze beat | 13 words, 4.90 s |
| PASS | Rule strip on screen >= 4 s (B09-B10, pause-bait) | 5.80 s |
| PASS | A hold or a silence after each scare | B04 0.90 s, B07 0.90 s, B15 1.00 s, B16 1.15 s, B17 0.95 s, B19 0.50 s |
| PASS | Reveal word 'doors' at about 80-85% | 'doors' ends at 59.45 s = 79.8% |

Numbers for reference:

| | Measure | Value |
|---|---|---|
| info | Timeline segments before the freeze (every beat start that is a cut, plus every listed cut) | 33, one every 2.11 s on average |
| info | Pace per spoken beat (words / beat length; with the holds out) | B01 0.52 (0.78), B02 2.40, B03 1.69 (1.76), B04 2.19 (2.56), B05 2.54, B07 1.91 (2.94), B08 1.64 (1.82), B09 2.58, B10 2.27 (2.60), B11 1.87 (2.03), B12 2.66, B13 2.54, B14 1.88 (2.31), B16 2.09 (2.79), B17 2.66 (2.96), B18 1.55, B19 2.65 (2.77) |
| info | Words per voice | 126 in all: NARRATOR 105 (83%), BRODY 17 (13%), MILO 4 (3%) |
| info | Held silence in the spoken beats (leads over 0.3 s, tails over 0.5 s) | 5.85 s, plus 16.70 s of wordless action |
| info | Laughs | 3: B03 0:05.27 (7%), B08 0:23.17 (31%), B10 0:28.92 (39%); the last ends at 0:32.01 (43.0%) |
| info | The 'RULE 3: BROKEN' stamp on 'back' | 0:36.30 (48.7%) |
| info | The first whole reveal (the cut to S08 in B07) | 0:20.43 (27.4%) |
| info | Timing basis | times measured from the rendered lines (audio/timing.json) |
| info | Beats whose start or length moved more than 0.3 s against the outline's targets | B17 start +0.18, length +2.31, B18 start +2.49, length -0.01, B19 start +2.48, length +0.02 |
| info | Voice lines ending less than 0.1 s before the next cut (beat boundaries + in-beat cuts) | B08_BRODY_s2.wav 'Your jacket's too small.' runs through B08: snap punch-in on the blazer on 'small' (-> S09) (word start) by 0.309 s |
| info | Clip loudness (D3) | -16.208 .. -16.190 LUFS (spread 0.018 dB); true peak max -5.02 dBTP, -5.02 as panned; voice track {'I': -16.7, 'LRA': 3.7, 'TP': -5.0} |
