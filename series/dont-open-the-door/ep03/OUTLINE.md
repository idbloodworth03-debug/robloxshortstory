# Don't Open The Door, Part 3: "It Looks Back" (story outline, v2, approved)

Status: **story v2, approved and locked, with your two line changes** (your reply: "approved, keep the rule and add both lines"). B14's line is now "Up all night. We sleep straight to sunset." and B17 has a third sentence, "If he turns, his shadow hits its hand.", staged in S19. The story is locked in `ep03/src/data.py`, the single source of truth: `src/build.py` writes `beats.json`, `SCRIPT.md`, `BEAT_SHEET.md` and `narration.txt` from it and runs the hard checks. Step 2 is done: every voice line is rendered, cleaned and measured (`ep03/audio/`), and every time in this outline is now measured, except the 'target' columns, which keep the v2 draft's scratch-render targets for comparison. The first draft is kept in `ep03/drafts/OUTLINE-v1.md` and `ep03/drafts/narration-v1.txt`.

| | |
|---|---|
| **Series** | Don't Open The Door |
| **Episode** | Part 3, "It Looks Back" |
| **Logline** | Brody opens the door and the monster is right there. Milo rips the blinds down so the sunrise freezes it an inch from Brody's face. Then Brody looks into the peephole where its face should be, and now it can find him anywhere in the dark. |
| **Rule** | 3: "NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK." Broken on screen in B10-B11; the 'RULE 3: BROKEN' stamp lands on 'back' in B12 (0:36.30, 49%). Tally 2 -> 3 |
| **Story clock** | 5:59 to 6:00 AM (the end of Night 1, straight on from Part 2's freeze), the day in one time-lapse, then sunset, 5:57 to 5:59 PM. Part 2 froze at 5:59 AM; Part 3 freezes at 5:59 PM |
| **Runtime** | 74.48 s, measured (your limit: never over 75 s). The v2 draft's target was 71.98 s: the new B17 sentence adds 2.31 s and the new B14 line 0.18 s |
| **Spoken words** | 126 in 30 sentences: narrator 105 (83%), Brody 17 (13%), Milo out loud 4 (3%). The monster never speaks in this part |
| **Narrator pace** | 2.60 words/s across his beats with the scripted holds taken out (2.58 without the CTA; 2.35 with the holds in), measured. Fastest beats 2.66 (B12, B17); none over 3.0 |
| **Beats / setups / cuts** | 19 beats (17 spoken, 2 wordless action), 20 camera setups (bible section 3's action-episode limit, approved), 33 timeline segments before the freeze (one every 2.1 s). v1 had about 21 (one every 3.5 s) |
| **Action** | 2 wordless set pieces: B06 (6.5 s, 4 shots) and B15 (10.2 s, 7 segments), 16.7 s in all, cut about every 1.5 s |
| **The monster** | On screen from 0:00.5. First whole reveal, frozen in dawn light, at 0:20.43 (27%). Whole again in the flashlight beam at the scare peak (1:00.60) and the freeze. Some part of it is on screen for about 47 of the 74.5 s; the whole figure in clear light for about 18 s |
| **Laughs** | 3, all before 0:32.01 (43%); nothing is played for a laugh after that |
| **Cliffhanger type** | "Don't turn around" (the bible's section 3 rotation for Ep 3), with its reason said: "If he turns, his shadow hits its hand." |
| **Like goal** | Default 1,000 likes, end card **1K LIKES = PART 4**. Set the real number from Part 2's first 48 hours (bible section 12) |
| **Voices** | NARRATOR: am_adam at 1.09. MILO out loud: the same render. BRODY: am_puck at 1.15 with his fixed EQ. One voice, one speed and one level each. No whispers, pitch shifts, per-line speeds or emotional delivery. No copied voices in this part. Rendered and measured in step 2 (clip loudness within 0.018 dB) |

**The episode in one breath:** 5:59 AM, straight on from Part 2. Brody turns the knob and opens Milo's bedroom door. It's standing right there, filling the doorway, three long fingers curling round the frame. "Milo?" It has been using Milo's voice all night, so in the dark Brody thinks it's him. "Bro. You got tall." It takes whoever opens its door, and it starts to reach, slowly. Light holds it: sunrise is at six, but the blinds are shut. Milo sprints for the window, the cord jams, and he rips the whole blind off the wall. Dawn floods in, and there it is, whole for the first time, frozen an inch from Brody's face. Brody ducks out: "Bro. Your jacket's too small." Rule 3: never look through the peephole. Brody argues that its peephole isn't a peephole, it's a face, climbs a chair and looks in. Pitch black inside. Then the black blinks. It looked back, and now it knows his face. Part 2's trick, staying silent, won't hide him any more: it can find him anywhere. Up all night, the boys sleep straight to sunset. The power's still out, the flashlight is empty and the phones are dead, so they rip the batteries out of the TV remote. The last strip of sun slides off its fingers a second too soon: one second of black, a creak from Brody's side. Click: the beam finds Milo's doorway empty. In one second of dark, it switched doors. The beam swings to Brody, and it's in his open doorway, right behind him. He didn't say a word. It found him anyway. The beam holds it, but the edge of Brody's own shadow lies a hair from its fingers: if he turns, his shadow hits its hand, and in the dark it can move. Milo, out loud: "Brody. Don't turn around." Freeze at 5:59 PM, then the CTA.

**What you approved** (your reply: "approved, keep the rule and add both lines"):

- **B14's line (CHECK-v2 open issue 1, the thin sleep link):** "We fall asleep. And wake up at sunset." becomes "Up all night. We sleep straight to sunset." (NARRATOR, 8 words either way). It says why they slept next to it: they were up all night.
- **A new NARRATOR line in B17 (CHECK-v2 open issue 2, 'Don't turn around' had no reason under the rules):** "If he turns, his shadow hits its hand." after "He didn't say a word. It found him anyway." and before Milo's out-loud "Brody. Don't turn around." A shadow is dark, and in the dark it can move. It is B17's third sentence, so every beat id stays the same. S19 stages it: the warm flashlight beam comes from off frame left (Milo), lights its fingers past Brody's head, and the edge of Brody's own shadow lies a hair from its fingers, visibly not on them, so turning his body would swing the shadow onto its hand.
- **Keep the rule:** It is never seen moving while light is on it (a blink is the one exception), and it never lunges, runs or chases. All fast action is the boys'. In the dark its only on-screen motion is a slow creep or curl of the fingers (MONSTER_SHOTS; build.py checks it).
- **Who is in danger at the freeze (outline question 1):** Brody, as the outline's default: Milo says "Brody. Don't turn around." out loud.
- **The one second of black at sunset (question 2):** Plays as written: one cut to black, one light return that stays on, no flicker.
- **How much to show it after Part 3 (question 3):** Whole only when it is frozen in light, a few shots per episode; in the dark a dim shape only.
- **The 3:00 AM knock after sunset (question 5):** Left for the Part 4 outline (the bible's writers' note says Part 4 must settle it).
- **The 20 camera setups and the departures in OUTLINE.md section 11:** Approved with the story. The bible changes were applied to SERIES_BIBLE.md (commit 1aa82a0).

---

## 1. How this answers your notes

**Your note on Part 3:** "lets make this one have some real action. Show the monster in this part and we just need the plot to thicken and speed up more."

| Your note | What Part 3 does |
|---|---|
| "Some real action." | Two wordless action set pieces. B06 (6.5 s): Milo sprints out of the hall past the monster, the blind cord jams, he rips the whole blind off the wall. B15 (10.2 s): the dead switch, the empty flashlight, the TV remote cracked open, a battery rolling under the couch, Brody's dive, the catch, the last strip of sun. Each shot is one cause and one result, so it reads at phone size. Brody's limbo out from under its arm (B08) and his fall off the chair (B12) are physical too. |
| "Show the monster in this part." | It's on screen from 0:00.5 and shown whole and clear three times: frozen in the dawn light (B07, 0:20.43), in daylight with a close-up of its peephole face (B08-B13), and in the flashlight beam behind Brody at the peak and the freeze (B17-B19). Every shot is listed under "Monster shots" below. It is never seen moving in light, never lunges, runs or chases (in the dark only its fingers creep or curl, slowly), never touches anyone, and has no mouth or teeth. All the fast action is the boys'. |
| "The plot needs to thicken." | Three things change for good. (1) Rule 3 breaks: Brody looks into its face, so it keeps his face. (2) Part 2's survival trick stops working: silence doesn't hide Brody any more ("He didn't say a word. It found him anyway."). (3) Sunrise isn't the end: daylight only holds it, and sunset sets it free. New questions for Part 4: how long do TV-remote batteries last, will Brody turn around ("If he turns, his shadow hits its hand."), and why is its jacket too small? |
| "Speed up more." | The speed is in the pictures, not the voices. 33 timeline segments in the 69.6 s before the freeze (one every 2.1 s, against v1's 3.5 s), about 37 on-screen events, 16.7 s of wordless action, and 126 words instead of v1's 168. The narrator keeps his one speed and averages 2.60 w/s with the holds out, measured (Part 2: 2.77). |

**Your notes on Part 2 (still applied):**

| Your note | What Part 3 does |
|---|---|
| "Too all over the place." | One line of events, each caused by the one before: Brody opens its door -> it reaches -> light stops it -> Brody looks into it -> it keeps his face -> the light leaves -> it finds him. No side plots. Mom's text and the monster's name, which v1 squeezed in, move to later episodes (see "Bible changes this needs"). |
| "Moving too quickly." | Fewer words, more room. There is 0.4 s after every sentence, and every scare gets a hold: 0.9 s on the creeping fingers (B04), a 0.9 s silent hold on the first reveal (B07), the stamp (B12), 1.0 s of black (B15), 1.15 s of total silence (B16), 0.95 s on the peak before anyone speaks (B17) and the 4.90 s freeze. |
| "Nothing is explained about how the monster gets in the closet." | Every move is said or shown. B01-B02: it's behind Milo's door because Part 2 moved it there, and it's been using Milo's voice. B04: it reaches because Brody opened its door. B05-B07: light holds it, so the sunrise stops it. B12-B13: looking gave it Brody's face. B15-B16: in one second of dark it switched doors (a creak from Brody's side, a new peephole cracking into his door). B17: it found Brody because it has his face, not because he spoke; the beam holds it, and his shadow is a hair from its hand. B14: they slept all day because they were up all night. |
| "Connect the dots." | Section 2 lays out a 16-link chain with the beat for every link. Section 9 answers the questions a first-time viewer would ask. Each rule is said before it matters: "It takes whoever opens its door." (B04), "It can't move in the light." (B07), "It can find him anywhere." (B13), "If he turns, his shadow hits its hand." (B17, before "Don't turn around"). |
| "The voices should stay the same the whole time." | Every speaker has one voice, one speed and one level, with no whispers and no emotion. Milo's one line in the scene (B18) is the narrator's own render, set apart only by its place in the shot and an '(OUT LOUD)' tag. |

---

## 2. The chain of cause and effect (plain words)

**In one line:** Brody opens Milo's door and it's standing there -> it's been using Milo's voice, so in the dark Brody thinks it's Milo -> it takes whoever opens its door, so it reaches -> light holds it, but the blinds are shut -> Milo rips the blind off -> the sunrise freezes it an inch from Brody -> rule 3: never look through the peephole -> Brody says its peephole is a face, and looks -> it looks back and keeps his face -> now silence won't hide him -> up all night, they sleep straight to sunset -> no power, no phones, an empty flashlight -> TV-remote batteries -> the sun goes one second too soon -> in the dark it switches doors -> it's in Brody's open doorway, behind him -> the beam holds it, but his shadow is a hair from its hand: if he turns, it can move -> "Brody. Don't turn around."

Each link is said or shown in the beat named:

1. **(B01, Part 2's freeze)** At 5:59 AM Brody opens Milo's bedroom door. It is standing right there in the doorway (Part 2: when Milo's phone died at 5:58, it switched to that door in the dark).
2. **(B02-B03)** It has been using Milo's voice ('Brody. It's me. Open the door.' in Part 2), and it's pitch dark, so Brody thinks it's Milo: 'Bro. You got tall.'
3. **(B04)** It takes whoever opens its door (rule 7). Brody opened it with no light on it, so it reaches for him, slowly. In the dark it can move.
4. **(B05)** Light holds it, and sunrise is at six. But the living-room blinds are shut, so no light can get in.
5. **(B06)** Milo runs for the window. The cord jams, so he rips the whole blind off the wall.
6. **(B07)** Dawn floods in. Light holds it: it's frozen mid-reach, an inch from Brody's face.
7. **(B08)** Frozen, it can't stop Brody ducking out from under its arm. (Its jacket is too small: a plant for Ep 7.)
8. **(B09-B10)** Rule 3: never look through the peephole. Brody argues that its peephole isn't a peephole, it's a face, and looks into it.
9. **(B11-B12)** Pitch black inside, then the black blinks: it looked back. Rule 3 broken. Now it knows his face.
10. **(B13)** So Part 2's trick, staying silent, no longer hides Brody. It can find him anywhere.
11. **(B14)** They were up all night, so both boys sleep in the daylight, where it's held, straight to sunset, with no time to get ready.
12. **(B15)** The power is still out (the dead switch) and both phones died in Part 2, so the old flashlight is their only light, and it's empty. They take the TV remote's batteries. The last strip of sun slides off its fingers before the flashlight is ready: one second of black.
13. **(B16)** In that second it moved. Milo's doorway is empty. In the dark it switches doors (rule 4).
14. **(B17)** It went to the open door right behind Brody (a new peephole on his door shows it's been there). He said nothing, but it has his face, so it found him anyway.
15. **(B17)** The beam holds it, but the edge of Brody's own shadow lies a hair from its fingers. A shadow is dark, and in the dark it can move (B04, B07): if he turns, his shadow hits its hand.
16. **(B18-B19)** So Milo, out loud, while the beam holds it: 'Brody. Don't turn around.' Freeze on Brody's head starting to turn.

---

## 3. Narration and dialogue, line by line

As approved and locked (`src/data.py`). Speaker codes: NARRATOR = Milo, voice-over (am_adam 1.09). MILO (OUT LOUD) = Milo speaking in the scene (the same voice, speed and level). BRODY = am_puck 1.15 with his fixed EQ.

| Beat | Speaker | Line | Note |
|---|---|---|---|
| B01 | BRODY, at Milo's bedroom door | Milo? | Hook |
| B02 | NARRATOR | That's not me. It's been using my voice. | Hook 2 |
| B03 | BRODY | Bro. You got tall. | **LAUGH 1** |
| B04 | NARRATOR | It takes whoever opens its door. | |
| B05 | NARRATOR | Sunrise is at six. The blinds are shut. | |
| B06 | (no words) | | **ACTION 1**, 6.5 s |
| B07 | NARRATOR | It can't move in the light. | **The reveal** |
| B08 | BRODY | Bro. Your jacket's too small. | **LAUGH 2**, the Ep 7 plant |
| B09 | NARRATOR | Rule three: never look through the peephole. | The rule strip |
| B10 | BRODY | That's not a peephole. That's a face. | **LAUGH 3** |
| B11 | NARRATOR | Pitch black inside. Then the black blinks. | |
| B12 | NARRATOR | It looked back. Now it knows his face. | RULE 3: BROKEN |
| B13 | NARRATOR | Silence won't hide him. It can find him anywhere. | The plot turns |
| B14 | NARRATOR | Up all night. We sleep straight to sunset. | Approved change: why they slept next to it |
| B15 | (no words) | | **ACTION 2**, 10.2 s |
| B16 | NARRATOR | In one second of dark, it switched doors. | |
| B17 | NARRATOR | He didn't say a word. It found him anyway. If he turns, his shadow hits its hand. | The scare peak. The third sentence is the approved addition: the reason not to turn (S19 shows the shadow) |
| B18 | MILO (OUT LOUD), behind the flashlight | Brody. Don't turn around. | |
| B19 | NARRATOR | Hit one thousand likes for part four. Before Brody turns to his door. | CTA over the freeze |

The narration alone is in `ep03/narration.txt`, one spoken beat per line, in Part 2's format (Part 2's build writes only spoken beats, so the two wordless action beats have no line).

---

## 4. Beat outline

The columns are VIDEO_RULES step 1's. Start-End and durations are measured (step 2; section 5 has the v2 draft's targets beside them). "Talk" is the spoken time: the sentence clips plus 0.4 s between sentences. Overlays are listed under the action. The monster is "it" everywhere on screen and in the voice-over; it is never named in this part.

| Beat # | Start-End (measured) | Speaker | Exact line | Visible body cue | On-screen action | Location | Camera setup | SFX | Music mood | Captions plan | Audio duration (measured) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 (HOOK) | 0:00.00-0:01.94 | BRODY | "Milo?" | Brody's arm swings the door wide; he squints up into the dark. His grin decal never changes | Straight on from Part 2's freeze. 5:59 AM, pitch dark ('dark' render fill, no in-world light). Frame 1 (S01): Brody's orange-wristband hand on the knob of Milo's bedroom door, under its high peephole. The latch clicks and the door swings in. Cut at 0.50 s to S02, low past Brody's shoulder: a stooped shape fills the doorway, door-wide, its head ducked under the top of the frame. At 0.6-0.9 s three long gray fingers curl around the door frame. OVERLAYS: only the small red corner clock '5:59 AM' | Milo's bedroom door, living-room side (5:59 AM) | S01, cut to S02 at 0.50 s | Frame 1: a dry latch click at full level, then the door's slow creak. A soft creak of plaster as the fingers curl. No sub-bass under Brody's line | A very low dark drone from frame 1 | MILO? (green) | 1.94 s; talk 0.49 s + 0.95 s lead |
| 2 (HOOK 2) | 0:01.94-0:05.27 | NARRATOR | "That's not me. It's been using my voice." | Milo on the hall floor, both hands clamped over his mouth, eyes wide toward the doorway | 'That's not me.' over S03: hard cut to Milo exactly where Part 2 left him, on the hall floor by the open closet. Cut on 'It's' to S04: a dark side-on two-shot, Brody small at left in the doorway's mouth, the shape towering over him, stooped. OVERLAYS: top label 'DON'T OPEN THE DOOR - PART 3' and corner tally 'RULES BROKEN: 2' fade in on the cut to S03 | Hall floor, then the bedroom doorway | S03, cut to S04 on 'It's' | None under the line. Faint room tone | Drone | THAT'S NOT ME. / IT'S BEEN USING / MY VOICE. (white, red on 'voice') | 3.33 s; talk 2.78 s |
| 3 (FRIEND) **LAUGH 1** | 0:05.27-0:07.64 | BRODY | "Bro. You got tall." | Brody tips his head way back to look up, then opens both arms for a hug | S02: Brody looks up and up at the shape. On 'tall' his arms swing open for a hug. The shape doesn't move | Bedroom doorway | S02 | Brody's slides shuffle. No comic sound: the shape is in frame | The drone dips under the line | BRO. / YOU GOT TALL. (green) | 2.37 s; talk 1.56 s + 0.60 s tail |
| 4 (RULE OF THE TAKE) | 0:07.64-0:10.38 | NARRATOR | "It takes whoever opens its door." | Brody, arms still open, grins up at it, unaware | S05, close in the dark: three long gray fingers, one joint too many, creep slowly off the door frame toward Brody's grinning face (soft, at frame right). They travel about a hand's width over the beat. A 0.9 s hold on the creeping fingers after 'door' | Bedroom doorway | S05 | A dry plastic creak per finger joint, slow | Drone; a low pulse starts under the hold | IT TAKES WHOEVER / OPENS ITS DOOR. (red on 'door') | 2.74 s; talk 1.74 s + 0.90 s tail (hold) |
| 5 (THE PLAN) | 0:10.38-0:13.53 | NARRATOR | "Sunrise is at six. The blinds are shut." | Milo's eyes flick from the doorway to the window; his hands come off his mouth | S03: Milo on the hall floor; the corner clock '5:59 AM' pulses once on 'six'. Cut on 'The' to S06: the living-room window, pitch black, its white blinds shut tight, no light through them | Hall floor, then the living-room window | S03, cut to S06 on 'The' | None | The pulse continues | SUNRISE IS / AT SIX. / THE BLINDS / ARE SHUT. (yellow on 'six', red on 'shut') | 3.15 s; talk 2.75 s |
| 6 (**ACTION 1**) | 0:13.53-0:20.03 | (no words) | | Milo sprinting all out, arms pumping; at the window, both fists on the blind. Brody, in S05, still grinning with his arms open | Four shots, each one cause and one result. (1) 0:13.53-0:15.13, S07: Milo scrambles up off the hall floor and sprints out of the hall mouth, right past the dark doorway (the shape's edge at frame left, Brody out of frame). (2) 0:15.13-0:16.63, S05: the fingers an inch closer to Brody's grin. (3) 0:16.63-0:18.33, S06: at the window Milo yanks the blind cord; one side jams and the blind hangs crooked, still shut. (4) 0:18.33-0:20.03, S06: he grabs the blind with both hands and rips the whole thing off the wall | Hall mouth, living room, the window | S07, S05, S06, S06 | Fast footsteps; a finger-joint creak; the cord's ratchet jamming; a big plastic rip and clatter as the blind comes down | The low pulse, faster | Sound caption RRRIP. (red) on the rip only | 6.50 s, wordless |
| 7 (TURN: THE REVEAL) | 0:20.03-0:23.17 | NARRATOR | "It can't move in the light." | Brody is frozen too: eyes wide, an inch from the fingertips, arms still out | 0:20.03, S06: gray-gold dawn bursts through the bare window over Milo, one cut from dark to day, no flicker (0.4 s). 0:20.43, hard cut to S08, THE REVEAL: the monster whole in the dawn light, stooped in Milo's bedroom doorway: the door-wide torso, the navy blazer one size too small, a brass peephole where its face should be, frozen mid-reach with its fingertips an inch from Brody's face. A 0.9 s silent hold before the line. OVERLAYS: the clock flips '5:59 AM' to '6:00 AM' on the light | The living room at dawn, facing Milo's bedroom doorway | S06 (0.4 s), then S08, static | A warm whoosh as the light lands. On the cut to S08 a deep sub hit (kept below the B17 peak). Then morning room tone: a far street | The pulse stops dead on the light; one low sustained tone under the reveal | IT CAN'T MOVE / IN THE LIGHT. (red on 'light') | 3.14 s; talk 1.24 s + 1.30 s lead (hold) + 0.60 s tail |
| 8 (FRIEND) **LAUGH 2** | 0:23.17-0:26.21 | BRODY | "Bro. Your jacket's too small." | Brody limbos backward out from under its arm, straightens, and looks it up and down, unimpressed | S09, daylight, side-on wide: Brody bends back and slides out under the frozen arm (0.5 s), then squints up at it. Snap punch-in (about 120%) on the blazer on 'small': the sleeves halfway up its gray forearms, the tiny brass buttons straining. It doesn't move | Living room by Milo's bedroom door (6:00 AM) | S09, punch-in on 'small' | A small comic 'bwomp' just after 'small' | The low tone dips under the gag | BRO. / YOUR JACKET'S / TOO SMALL. (green) | 3.04 s; talk 1.93 s + 0.50 s lead + 0.60 s tail |
| 9 (RULE) | 0:26.21-0:28.92 | NARRATOR | "Rule three: never look through the peephole." | None: it's frozen; the peephole waits | S10, extreme close-up of its head in daylight: a blank putty-gray cylinder, the face decal missing, a small brass peephole sunk in it. The rule 3 strip slides in above it (H.'s marker on a torn strip of yellowed lined paper, Part 2's style). It stays up through B10: 5.8 s in all (pause-bait). OVERLAYS: '3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.' | Milo's bedroom doorway | S10, a very slow push-in | A paper rustle as the strip lands | Low tone | Below the strip: RULE 3: / NEVER LOOK THROUGH / THE PEEPHOLE. (red on 'peephole') | 2.71 s; talk 1.91 s |
| 10 (FRIEND + PLAN) **LAUGH 3** | 0:28.92-0:32.01 | BRODY | "That's not a peephole. That's a face." | Rules-lawyering confidence: one finger up on 'peephole'; on 'face' he hops onto a kitchen chair and leans his eye in close to its lens | S11: Brody under it with a kitchen chair, one finger raised. On 'face' he steps up and leans his eye in to its brass peephole, a finger's width off the brass, hands on the door frame. He never touches it (bible section 3: no contact between characters). The rule strip stays up. OVERLAYS: name tag with an arrow beside Brody's head: 'BRODY - SURVIVAL SKILLS: STILL 0' | Milo's bedroom doorway | S11 | A chair scrape, a small squeak as he steps up | The low tone dips under the gag | THAT'S NOT / A PEEPHOLE. / THAT'S A FACE. (green, yellow on 'face') | 3.09 s; talk 2.09 s + 0.90 s tail |
| 11 (TEST: THE LOOK) | 0:32.01-0:35.76 | NARRATOR | "Pitch black inside. Then the black blinks." | Brody's eye a finger's width from the brass ring, perfectly still | S11 for 0.5 s (his eye at the lens, not touching), then cut on 'Pitch' to S12, the POV into its peephole: a round fisheye ring with everything inside it pitch black. On 'blinks' the black blinks: something closes across the glass and opens again (6 frames), and a faint brass rim catches the light | Into its peephole | S11, cut to S12 (POV) on 'Pitch' | Room tone only under the lines. A dry brass tick on the blink | The tone thins almost to nothing | PITCH BLACK / INSIDE. / THEN THE BLACK / BLINKS. (red on 'blinks') | 3.75 s; talk 2.65 s + 0.50 s lead + 0.60 s tail |
| 12 (RULE BROKEN) | 0:35.76-0:38.77 | NARRATOR | "It looked back. Now it knows his face." | Brody jerks back and topples off the chair onto his back | S13, low from the floor: Brody falls into frame on his back, and high above him its peephole head, frozen, faces down at him. OVERLAYS: the 'RULE 3: BROKEN' stamp slams center on 'back' (0:36.30) and shrinks into the corner tally: 'RULES BROKEN: 3' | The floor by Milo's bedroom door | S13 | A chair clatter and a body thud on the cut; the stamp's dry thud on 'back' | Low tone | IT LOOKED BACK. / NOW IT KNOWS / HIS FACE. (red on 'back' and 'face') | 3.01 s; talk 2.40 s |
| 13 (ESCALATION) | 0:38.77-0:42.32 | NARRATOR | "Silence won't hide him. It can find him anywhere." | Brody, on his back, clamps both hands over his mouth (Milo's move from Part 2) | S13: Brody clamps his hands over his mouth. Cut on 'It' to S10: its peephole in daylight. On 'anywhere' the brass lens blinks once (it can blink while held) | The floor, then its face | S13, cut to S10 on 'It' | A dry brass tick on the blink | Low tone | SILENCE WON'T / HIDE HIM. / IT CAN FIND HIM / ANYWHERE. (red on 'anywhere') | 3.55 s; talk 3.00 s |
| 14 (TIME CUT) | 0:42.32-0:46.58 | NARRATOR | "Up all night. We sleep straight to sunset." | After the whole night, both boys slump onto the couch and sleep sitting up, heads together. On 'sunset' both jolt awake | S14, a time-lapse from beside the TV, locked off: the boys drop onto the couch on 'Up all night' and are out cold by 'sleep', heads together, while daylight sweeps across the room. On the coffee table two phones, plugged into the wall, still black (no power). Behind the couch on the right wall, Brody's bedroom door stands open (never pointed at: the rewatch plant). The monster is out of frame. OVERLAYS: the corner clock spins '6:02 AM' to '5:57 PM', landing on 'sunset'. On 'sunset' the light goes orange and both boys jolt upright | Living room, day to sunset | S14 | A fast-forward whirr under the time-lapse that stops dead on 'sunset' | A thin warm day tone that sours on 'sunset' | UP ALL NIGHT. / WE SLEEP STRAIGHT / TO SUNSET. (yellow on 'night', red on 'sunset') | 4.26 s; talk 2.67 s + 0.60 s lead + 1.00 s tail |
| 15 (**ACTION 2**) | 0:46.58-0:56.78 | (no words) | | Milo moves fast and exact; Brody dives full length | Seven segments, each one cause and one result. (1) 0:46.58-0:48.08, S15: Milo slaps the wall switch beside his bedroom doorway, an arm's length from its frozen fingers, which sit in a narrowing orange strip of sun: nothing (no power). (2) 0:48.08-0:49.68, S16: the old flashlight: click, nothing; Milo shakes it and the battery slot is empty. (3) 0:49.68-0:51.38, S17: Milo cracks the TV remote open on the coffee table; two batteries pop out and one rolls under the couch. (4) 0:51.38-0:53.58, S18: Brody dives under the couch, pops up beside his own open bedroom door and tosses the battery. (5) 0:53.58-0:54.78, S16: Milo catches it and jams it in. (6) 0:54.78-0:55.78, S05 at sunset: the last strip of orange sun slides off its fingertips. (7) 0:55.78-0:56.78: one cut to black, 1.0 s. OVERLAYS: clock '5:58 PM' | Living room at sunset | S15, S16, S17, S18, S16, S05, black | A dead switch click; a dead flashlight click and the empty rattle; the remote's back snapping off; batteries pinging and one rolling; Brody's slide-sandal slap and dive thump; the catch; the battery clicking home. On the black: one long door creak from the right of frame (Brody's side) and a small crack of wood | The pulse returns, faster, and cuts dead on the black | Sound caption CREEEAK. (red, right side) on the black only | 10.20 s, wordless |
| 16 (TURN) | 0:56.78-1:00.60 | NARRATOR | "In one second of dark, it switched doors." | Milo, behind the flashlight, stares at the empty doorway | CLICK on frame 1: the beam snaps on and lands on Milo's bedroom doorway, seen from the room: empty, just the open door and the dark room beyond. On 'doors' every sound cuts dead, then 1.15 s of total silence while the beam drifts right, off the empty doorway, up to the hard cut that opens B17. OVERLAYS: the clock flips '5:58 PM' to '5:59 PM' on the click | Living room, dark, beam only | S08 (the reveal framing, now dark and empty in the beam) | The flashlight click on frame 1. Total digital silence after 'doors' (a 5-10 ms fade-out), 1.15 s, to the scare peak on B17's first frame | None | IN ONE SECOND / OF DARK, / IT SWITCHED DOORS. (red on 'doors') | 3.82 s; talk 2.07 s + 0.60 s lead + 1.15 s tail (hold) |
| 17 (CLIFFHANGER: THE PEAK) | 1:00.60-1:07.00 | NARRATOR | "He didn't say a word. It found him anyway. If he turns, his shadow hits its hand." | Brody stands frozen, front-on in the beam, both hands clamped over his mouth again (he clapped them back on after the toss). He hasn't seen it | 1:00.60, frame 1, hard cut to S19 on the scare peak: the beam lands on Brody, front-on, and right behind him, stooped in his own open bedroom doorway, the monster, whole in the beam and frozen, its fingers an inch from the back of his head. High on Brody's door: a new brass peephole. A 0.95 s hold before the line. The shadow staging, which 'If he turns, his shadow hits its hand.' points at: the warm beam comes from Milo, off frame left, past Brody's head, and lights its fingers; the edge of Brody's own shadow lies a hair from its fingertips, visibly not on them (a gap you can see at phone size), so turning his body would swing the shadow onto its hand. Nothing moves: it is lit | Brody's bedroom door, on the living room's right wall (5:59 PM) | S19, static | The scare peak at 1:00.60, B17's first frame: a hard brass CLACK with sub-bass, the loudest sound in the episode. Then silence under the lines | None | HE DIDN'T / SAY A WORD. / IT FOUND HIM / ANYWAY. / IF HE TURNS, / HIS SHADOW / HITS ITS HAND. (red on 'anyway' and 'hand') | 6.40 s; talk 5.06 s + 0.95 s lead (hold) |
| 18 (CLIFFHANGER: DON'T TURN AROUND) | 1:07.00-1:09.58 | MILO (OUT LOUD) | "Brody. Don't turn around." | Milo holds the beam rock steady. Brody's head starts a quarter turn (his grin decal never changes) | S20: Milo behind the flashlight, the beam toward camera (a soft flare), framed left of centre. He says it out loud (no lip-sync: his mouth decal never moves). Cut on 'Don't' to S19: Brody's head begins a quarter turn toward his door; the edge of his shadow edges toward its fingers but never reaches them. OVERLAYS: A small white italic tag '(OUT LOUD)' above Milo's caption | Living room, then Brody's door | S20, cut to S19 on 'Don't' | Milo's line placed where he stands, dry, in the narrator's exact voice, speed and level, over silence | None | (OUT LOUD) tag, then "BRODY. / DON'T TURN AROUND." (white in quote marks, red on 'around') | 2.58 s; talk 1.99 s |
| 19 (FREEZE + CTA) | 1:09.58-1:14.48 | NARRATOR | "Hit one thousand likes for part four. Before Brody turns to his door." | Frozen: Brody's head a quarter turned, its fingers an inch behind him, his shadow's edge a hair from them | Freeze on S19's last frame with a red flash. OVERLAYS: a red marker circle around its fingers, taking in the edge of Brody's shadow a hair from them; the end card '1K LIKES = PART 4' pops on the freeze and stays to the end; clock '5:59 PM'. The tally, the top label and the spoken captions go off on the freeze (C5), leaving only the CTA captions under the card | Brody's door (5:59 PM) | S19, frozen | A 0.5 s freeze stinger (a dry hit with a short tail), then the CTA over silence. On the loop, 'his door.' hands over to the hook's latch click | Stinger only | HIT 1K LIKES / FOR PART 4. / BEFORE BRODY TURNS / TO HIS DOOR. (red on 'door') | 4.90 s freeze; talk 4.00 s + 0.50 s lead (hold) |

---

## 5. Words, pace and the measured times

**Method (step 2, measured).** Every sentence is rendered once with the locked voices (Kokoro am_adam at 1.09 for the narrator and for Milo out loud, which is the same render; am_puck at 1.15 with his fixed EQ for Brody), cleaned with VIDEO_RULES D3's chain exactly as in Part 2, trimmed and measured (`tools/animatic/voice_lines.py` in its fixed-sentence mode, config `ep03/src/voices.py`). A beat is its lead, its sentence clips, 0.4 s between sentences and its tail; the scripted holds sit in a lead, a tail or the black. The two action beats are set lengths built from their shot lists. The "Target" column keeps the v2 draft's scratch-render lengths (`data.py` OUTLINE_TARGETS), the reference for SCRIPT.md section 12's list of beats that moved more than 0.3 s: only B17 (its new sentence, +2.31 s) and the two beats after it (their starts, +2.49 s and +2.48 s) did.

**The 2.7 w/s rule of thumb** (words / 2.7 + 0.4 s per sentence break) would give the same lines **86.0 s**, because the rendered lines run faster than the rule, as Part 2's did. The table shows both.

| Beat | Speaker | Words | Sentences | Talk (measured) | Rule of thumb (words / 2.7 + 0.4 s per break) | Target length (v2 draft) | Measured length | w/s over the beat | w/s, holds out |
|---|---|---|---|---|---|---|---|---|---|
| B01 | BRODY | 1 | 1 | 0.49 | 0.37 | 1.97 | 1.94 | 0.52 | 0.78 |
| B02 | NARRATOR | 8 | 2 | 2.78 | 3.36 | 3.33 | 3.33 | 2.40 | 2.40 |
| B03 | BRODY | 4 | 2 | 1.56 | 1.88 | 2.38 | 2.37 | 1.69 | 1.76 |
| B04 | NARRATOR | 6 | 1 | 1.74 | 2.22 | 2.74 | 2.74 | 2.19 | 2.56 |
| B05 | NARRATOR | 8 | 2 | 2.75 | 3.36 | 3.15 | 3.15 | 2.54 | 2.54 |
| B06 | (wordless action) | 0 | 0 | - | - | 6.50 | 6.50 | - | - |
| B07 | NARRATOR | 6 | 1 | 1.24 | 2.22 | 3.14 | 3.14 | 1.91 | 2.94 |
| B08 | BRODY | 5 | 2 | 1.93 | 2.25 | 3.06 | 3.04 | 1.64 | 1.82 |
| B09 | NARRATOR | 7 | 1 | 1.91 | 2.59 | 2.71 | 2.71 | 2.58 | 2.58 |
| B10 | BRODY | 7 | 2 | 2.09 | 2.99 | 3.09 | 3.09 | 2.27 | 2.60 |
| B11 | NARRATOR | 7 | 2 | 2.65 | 2.99 | 3.75 | 3.75 | 1.87 | 2.03 |
| B12 | NARRATOR | 8 | 2 | 2.40 | 3.36 | 3.00 | 3.01 | 2.66 | 2.66 |
| B13 | NARRATOR | 9 | 2 | 3.00 | 3.73 | 3.55 | 3.55 | 2.54 | 2.54 |
| B14 | NARRATOR | 8 | 2 | 2.67 | 3.36 | 4.08 | 4.26 | 1.88 | 2.31 |
| B15 | (wordless action) | 0 | 0 | - | - | 10.20 | 10.20 | - | - |
| B16 | NARRATOR | 8 | 1 | 2.07 | 2.96 | 3.77 | 3.82 | 2.09 | 2.79 |
| B17 | NARRATOR | 17 | 3 | 5.06 | 7.10 | 4.09 | 6.40 | 2.66 | 2.96 |
| B18 | MILO (OUT LOUD) | 4 | 2 | 1.99 | 1.88 | 2.59 | 2.58 | 1.55 | 1.55 |
| B19 | NARRATOR (CTA) | 13 | 2 | 4.00 | 5.21 | 4.88 | 4.90 | 2.65 | 2.77 |
| **Total** | | **126** | 30 | | 86.0 s runtime (same leads, holds and tails) | 71.98 | **74.48** | | narrator **2.60** (2.58 without the CTA) |

- "Holds out" takes out each beat's scripted holds: any lead over 0.3 s and any tail over 0.5 s. Scripted holds come to 5.85 s across the spoken beats, plus the 16.7 s of wordless action.
- No beat goes over 3.0 w/s across its length; the fastest are B12 and B17 at 2.66. The highest "holds out" figure is B17 at 2.96, only because its 0.95 s lead (the hold on the peak) is taken out; next is B07 at 2.94 (its 1.3 s lead: the light and the silent reveal).
- Every sentence is 9 words or fewer (the longest is 8) with the key word last. All numbers are written as words, and there are no digits in the narration.
- There is no "..." and no whispered line. No two lines within about 3 s start with the same word.
- Key points in the timeline (measured): first word 0:00.95; the first whole reveal 0:20.43 (27.4%); the laughs at 0:05.27 (7%), 0:23.17 (31%) and 0:28.92 (39%), the last ending 0:32.01 (43.0%); the stamp on 'back' at 0:36.30 (48.7%); the reveal word 'doors' ending at 0:59.45 (79.8%), then 1.15 s of total silence; the scare peak at 1:00.60 (81.4%); the freeze at 1:09.58 (93.4%), held 4.90 s. Runtime 74.48 s.
- Recognizer: 26 of the 30 clips are heard in full by the offline recognizer; three TTS-text fixes were needed ('peephole', 'Up all night', 'likes'). Four clips are still written differently after 3 or more tries each: 'Milo?' (MY LORD), 'Bro.' twice (BROWN; the same render, as in Part 2) and 'hand.' (HANDS on the clip alone, heard right in the whole beat). The details are in SCRIPT.md section 12.

---

## 6. Hook, CTA and the loop

- **Frame 1** continues Part 2's last image: Brody's wristband hand on the knob of Milo's bedroom door, under the high peephole. The latch clicks and the door swings open, and by 0.5 s the doorway is full of something tall with fingers curling round the frame. For a new viewer: a door opens and something is standing right behind it.
- **Brody's "Milo?"** at 0.95 s makes the question instant: he thinks that's his friend.
- **The 3-6 s window:** "That's not me. It's been using my voice." It's a new fact (the narrator is Milo, and he's not in that doorway), not exposition the picture already shows.
- **First 1.5 s:** only Brody's caption and the corner clock. Nothing covers the doorway.
- **The CTA:** "Hit one thousand likes for part four. Before Brody turns to his door." 13 words over a 4.90 s freeze, ending on a concrete noun, at the narrator's one speed and level.
- **The loop:** "...Before Brody turns to his door." flows into frame 1: a latch click and a door swinging open on something tall. It isn't the same door, so it's a soft loop, but the sound and the image (a door, and it's behind it) carry it.

| Goal | Spoken CTA | End card |
|---|---|---|
| 1,000 (default) | Hit one thousand likes for part four. Before Brody turns to his door. | 1K LIKES = PART 4 |
| 500 | Hit five hundred likes for part four. Before Brody turns to his door. | 500 LIKES = PART 4 |
| 250 | Hit two hundred fifty likes for part four. Before Brody turns around. (12 words) | 250 LIKES = PART 4 |
| 2,500 | Hit twenty-five hundred likes for part four. Before Brody turns around. (11 words) | 2.5K LIKES = PART 4 |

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

**Laughs (all before the dread; none after 0:32.0, 43%):**
1. **B03, 0:05.27 (7%):** "Bro. You got tall." Brody, arms open for a hug, talking to the monster.
2. **B08, 0:23.17 (31%):** "Bro. Your jacket's too small." Roasting a frozen monster's outfit, with the punch-in and a 'bwomp'. It's also the Ep 7 clue.
3. **B10, 0:28.92 (39%), ending 0:32.01 (43%):** "That's not a peephole. That's a face." Rules-lawyering, with the name tag. The next scare uses exactly this joke.

**What the comments will argue about:**
- Brody's bedroom door was open the whole time. Did you see it?
- Is its peephole a peephole or a face? Did Brody break the rule?
- How long do TV-remote batteries last?
- Why is its jacket too small? Whose is it?
- Should Brody turn around? His shadow is a hair from its hand.
- Both parts freeze at 5:59.
- Quotable lines: "Bro. You got tall." / "Bro. Your jacket's too small." / "That's not a peephole. That's a face." / "Pitch black inside. Then the black blinks." / "If he turns, his shadow hits its hand."

---

## 8. Camera setups (20)

All are local three.js renders on the built set. Part 2's set code and scene files are reused as starting points (`tools/storyboard/lib/ep02v2-set.js`: BEDROOM_DOOR, PEEPHOLE_BEDROOM, FLOOR_SPOTS, the 'dark' ambient, miloHandsOverMouth, the wristband-hand rig), with the monster model from the Part 3 look work. Every frame is rendered fresh: no clip is reused across episodes. Twenty is A1's maximum (the build fails above 20), so the action reuses setups instead of adding new ones. Bible section 3 now allows up to 20 in an episode with action set pieces (approved with the story; bible change 16, applied), and Part 3's build checks 12-20.

| Setup | Beats | What it is | Reuse |
|---|---|---|---|
| S01 | B01 | Close on Milo's bedroom door from Brody's side, pitch dark: the brass peephole high in frame, Brody's wristband hand on the knob. The latch clicks and the door swings in (0.5 s) | Part 2's S12 composition (`scenes/ep02/S12.js`), re-rendered; new: the door opening |
| S02 | B01, B03 | Low, past Brody's shoulder, up into the dark doorway: the stooped door-wide shape, fingers curling round the frame | New |
| S03 | B02, B05 | Medium on Milo on the hall floor by the open closet, hands over his mouth; locked off, dark | Part 2's S13 (`scenes/ep02/S13.js`, FLOOR_SPOTS.milo), re-rendered; new: hands coming down |
| S04 | B02 | Side-on two-shot in the dark: Brody small at left, the shape stooped over him in the doorway | New |
| S05 | B04, B06, B15 | Close on its fingers: creeping toward Brody's grin in the dark (B04, B06); in the last orange strip of sunset (B15) | New; one setup, two light states |
| S06 | B05, B06, B07 | The living-room window on the left wall: the blinds shut in the dark (B05); Milo jams the cord and rips the blind off (B06); gray-gold dawn bursts in (B07) | The set's window, blinds and curtains; new action |
| S07 | B06 | Tracking Milo as he sprints out of the hall mouth past the dark doorway, the shape's edge at frame left | New |
| S08 | B07, B16 | THE REVEAL: Milo's bedroom doorway from the living room, the monster whole in the dawn light, frozen mid-reach over Brody. Reused dark and empty in the flashlight beam (B16) | New |
| S09 | B08 | Daylight, side-on wide: Brody limbos out under its arm; snap punch-in on the blazer | New |
| S10 | B09, B13 | Extreme close-up of its head in daylight, the brass peephole, the rule strip above; it blinks (B13) | New; the look work's head and peephole blink |
| S11 | B10, B11 | Brody on a kitchen chair, his eye a finger's width off its lens (never touching); its head and shoulders in frame | New |
| S12 | B11 | POV into its peephole: a round fisheye ring, pitch black; the black blinks | Mostly a 2D comp (the ring, a near-black lens, the blink) |
| S13 | B12, B13 | Low from the floor: Brody falls onto his back, its head high above him | New |
| S14 | B14 | Time-lapse from beside the TV: the boys asleep on the couch, dead phones on the coffee table, Brody's bedroom door open on the right wall; the monster out of frame | Part 1's couch; new daylight-to-sunset light |
| S15 | B15 | Milo's hand on the wall switch beside his doorway, its frozen fingers in the narrowing orange strip behind | New. Cheat to note: on the built set the window is on the left wall at the room's back (z 6.4) and Milo's door is on the front wall (z -4), so a low sun through it runs across the room toward Brody's door (right wall, z 6.2), not to Milo's doorway. The strip on its fingers (S15, S05) has to be angled for these shots |
| S16 | B15 | The old flashlight in Milo's hands: the dead click and empty slot; the catch and the battery jammed home | New prop |
| S17 | B15 | The coffee table: the TV remote cracked open, batteries popping, one rolling under the couch | New prop |
| S18 | B15 | Brody dives under the couch and pops up beside his open bedroom door, tossing the battery | New |
| S19 | B17, B18, B19 | THE PEAK: the beam on Brody, front-on, and the monster stooped in his open doorway behind him, fingers an inch from the back of his head, a new peephole high on his door. The warm beam (an old bulb, so its gray head never reads white) comes from Milo, off frame left, past Brody's head, and lights its fingers; the edge of Brody's own shadow lies a hair from its fingertips, visibly not on them, so turning his body would swing the shadow onto its hand ('If he turns, his shadow hits its hand.'). Brody's quarter head turn (B18) brings the edge closer but never onto them. It becomes the freeze. | New; Brody's door on the right wall from the set |
| S20 | B18 | Milo behind the flashlight, the beam toward camera, a soft flare; Milo framed left of centre (his voice sits left: where he stands relative to S19). | New |

**Cuts:** 33 timeline segments before the freeze (build.py counts every beat start that is a cut plus every listed cut; 31 if B06's two S06 segments and B07's 0.4 s dawn burst play as one take): one every 2.1 s on average, about 1.6 s in B06 and 1.5 s in B15. Each shot has one action and one key light. No shot has more than two characters, counting the monster.

**Blocking for the doorways:** the monster is about twice a figure's height and Milo's bedroom door is 7.2 units high, so in every doorway shot it stoops with its head just under the top of the frame and its torso filling the 3.0-unit width. It never steps past the threshold into the room. At the peak (S19) it stands in Brody's doorway on the right wall the same way, with Brody a step in front of it, facing the beam from Milo off frame left, the edge of his shadow a hair from its fingers.

What the look test (`ep03/look/monster/NOTES.md`) found, for step 3: the hero model is 10.27 tall, and even stooped 0.5-0.72 its head top is at 9.41, over two units above the 7.2 door head. Standing a step inside the room, its head is hidden behind the wall above the door from any level camera (frame A only sees it from a low camera), and the living room's dawn light can't reach it there. So "its feet on the threshold, never past it" means a deep bend at the hips (about 1 rad) that brings its head and shoulders out under the door head into the room's light, with the straight arm (about 5.9 long) reaching down to Brody. The look test's frame B instead has it a step out into the living room, which breaks "it never steps past the threshold". Pick one at step 3. In every lit monster shot the light must visibly fall on it, not only on Brody: whatever holds it has to be on it.

---

## Monster shots

Every shot where any part of it is visible. "Moves" means on screen. It moves only in the dark (under the faint render fill, no in-world light), and only as a slow creep or curl of its fingers; it never lunges, runs or chases. It is frozen in every lit shot; it may blink while held (the creator: "keep the rule"; build.py checks this table).

| Beat | Setup | Framing | Lighting | What's visible | Moves? |
|---|---|---|---|---|---|
| B01 | S02 | Low past Brody's shoulder, up into the doorway | Pitch dark, faint render fill only. No lit window in Milo's room (the look test's frame A has a pre-dawn rim from one; any in-world light would hold it, bible section 8) | The stooped door-wide shape filling the doorway, head ducked under the frame; three fingers curling round the frame | Yes: the fingers curl (dark) |
| B02 | S04 | Side-on two-shot, Brody small at left | Dark | The stooped shape over Brody; the blazer and peephole don't read yet | No |
| B03 | S02 | As B01 | Dark | As B01 | No |
| B04 | S05 | Close on the fingers, Brody's grin soft at frame right | Dark | Three gray fingers, one joint too many, the blazer cuff | Yes: a slow creep, about a hand's width (dark) |
| B06 | S07 | Tracking Milo; the doorway's edge at frame left | Dark | A slice of torso and blazer | No |
| B06 | S05 | As B04 | Dark | The fingers, an inch closer to Brody | Yes (dark) |
| B07 | S08 | **The reveal:** the doorway from the living room, the whole figure, Brody small under its reach | Gray-gold dawn through the bare window, the one key, falling on it (not only on Brody). No blind slats: the blind is gone | Everything: the door-wide torso, the too-small navy blazer and tiny brass buttons, the long fingers an inch from Brody's face, the cylinder head with the brass peephole | No: frozen |
| B08 | S09 + punch-in | Side-on wide, then the blazer close | Daylight from the window | The whole figure, then the blazer sleeves and buttons | No |
| B09, B13 | S10 | Extreme close-up of the head, the rule strip above | Daylight | The blank putty-gray head, the brass peephole | Only the blink (B13), allowed while held |
| B10, B11 | S11 | Brody on the chair, his eye a finger's width off its lens, never touching | Daylight | Its head, shoulders and one arm | No |
| B11 | S12 | POV into its peephole | Inside: black | Black; the blink and a faint brass rim | Only the blink |
| B12, B13 | S13 | Low from the floor, its head high above Brody | Daylight | Head and torso from below | No |
| B15 | S15 | Milo at the switch, its fingers behind him | The narrowing orange strip of sunset | Fingers and cuff, in the strip | No |
| B15 | S05 | Close on the fingertips | The last strip slides off them | Fingertips | No: the cut to black comes as the strip leaves, and it moves only in the black, unseen |
| B16 | S08 | The doorway in the beam | Flashlight beam | Nothing: it's gone | (Moved during the black, off screen) |
| B17-B19 | S19 | Front-on: Brody in the beam, the monster stooped in his open doorway behind him | Flashlight beam, the one key, warm (an old bulb), from Milo off frame left, past Brody's head onto its fingers. The edge of Brody's own shadow lies a hair from its fingertips, visibly not on them (B18's quarter head turn brings it closer, never onto them) | The whole figure, frozen, fingers an inch from the back of Brody's head, the edge of his shadow a hair from them; the new brass peephole high on Brody's door | No: frozen, then the freeze frame |

It is never seen moving in light, never lunges, runs or chases, never touches anyone (both reaches stop an inch short), and never shows a mouth or teeth. Everyone's shadow stays off it, except the edge of Brody's shadow a hair from its fingers in S19, which the story means ("If he turns, his shadow hits its hand."). Brody never touches it either: no limb brushes it in the B08 limbo, and his eye stays a finger's width off its lens in B10-B11. At phone size an inch of 3D clearance reads as contact, so every near-miss needs a gap you can see in the frame. Its head is always the toy cylinder with a small brass door peephole, never a box or a camera lens.

---

## 9. Questions a first-time viewer might ask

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

---

## 10. Checked against the bible

**Monster rules (section 6):**
- **Rule 1 (3:00 AM, knocks in threes):** untouched. It has been inside since Part 1; there are no knocks in this part (see departures, item 7).
- **Rule 2 (keeps voices heard near a door):** "It's been using my voice." (B02) refers to Part 2's lines in Milo's voice. It doesn't speak in this part.
- **Rule 3 (invited):** since Part 1. Nothing new.
- **Rule 4 (any door; one at a time; changes doors only in the dark):** Milo's bedroom door (B01, from Part 2) -> Brody's bedroom door (B15-B17, in the one second of black). It is never at two doors at once. Standing in an open doorway is bible change 3 (applied).
- **Rule 5 (its face is a peephole; looking lets it look back; a peephole appears where it has been):** B11-B12, and the new peephole on Brody's door (B15, B17). Keeping your face is bible change 4 (applied).
- **Rule 6 (moves only in the dark; light holds it; it can still blink; finds people by what they say; never hunts or runs):** it moves only in the dark (B01, B04, B06, the black in B15), and on screen only as a slow creep or curl of its fingers; it's frozen in every lit shot and only blinks (B11, B13). It never lunges, runs or chases. "Silence won't hide him" is bible change 5 (applied). "If he turns, his shadow hits its hand." follows from the rule as it stands: a shadow is dark, and in the dark it can move.
- **Rule 7 (takes whoever opens a door it's behind after 3 AM, unless light is on it):** Brody opens Milo's door at 5:59 AM in the dark, so it reaches for him; the sunrise holds it before it can take him. Nobody is taken.
- **Rule 8 (can't laugh):** not used.
- **What we're allowed to show:** the Ep 3 row's allowances are all used (its lens blinking, a peephole appearing on a door, one hand curling around a door frame), and your direction adds the whole figure, frozen in light (bible change 1, applied).
- **Never:** a mouth or teeth, gore, touching anyone, or moving while lit. None appear. Brody doesn't touch it either (his eye stays off its lens in B10-B11; bible section 3: no contact between characters). The full body in clear light is the one item this part changes, at your direction.

**The setting (section 8):** the built set's geography: Milo's bedroom door on the living room's front wall left of the hall mouth, the closet on the hall's right wall, the couch facing the front door, the window on the left wall, Brody's door on the right wall, the TV and coffee table. The daylight, the sunset and the flashlight are new light states (bible changes, item 11).

**Do not copy (section 13):**
- **Slender Man:** never a tall thin figure in a black suit. Ours is broad, with a door-wide torso, a too-small navy blazer, putty-gray skin and a toy head with a peephole, and it's always in a doorway. The dark shots keep the torso's width readable.
- **Lights Out:** the sunset is one cut to black and one light return that stays on, with no flicker and no "closer each time". The creak in the black tells us where it went before the light comes back. This is the closest call in the episode (question 2: approved as written).
- **Skibidi Toilet / A6:** the head is the toy cylinder with a small brass door peephole, never a box with a lens. The close-ups (S10, S12) must read as a door viewer, not a camera.
- **Weeping Angels / SCP-173** (not in the bible's list, checked anyway): ours is held by light, not by being watched. In B04 Brody is looking straight at it and it moves anyway, because it's dark. "Don't turn around" is about his shadow (a shadow is dark), not about keeping eyes on it.
- **A Quiet Place:** "Silence won't hide him" is about speech (bible rule 6); it never hunts by sound, footsteps or breathing, and nobody says "don't make a sound".
- **DOORS:** no chase, no hiding in the closet, no eyes on walls; the only eye is its brass peephole. The closet isn't used.
- **Coraline:** the peephole is a face, not a portal.
- No brand, logo or platform name anywhere.

---

## 11. Where this departs from the house rules (approved with the story)

1. **A6, "never show it whole in clear light":** shown whole three times, at your direction ("Show the monster in this part"). Always frozen.
2. **A6, "it moves only in the dark, between shots":** its fingers move on screen in the dark (B01, B04, B06), under the faint render fill, as a slow creep or curl only. The bible's rule 6 allows moving in the dark; it is still never seen moving in light, and never lunges, runs or chases (your note: "keep the rule").
3. **A7, jokes:** the first joke lands at 5.27 s (A7: none in the first 10 s or so) and the last ends at 43% (A7: about 69-72%). This follows the brief: 2-3 laughs before about 60%, and nothing funny once the dread starts.
4. **A4 / bible section 4, Milo speaks in the scene (B18):** the narrator's own render, placed where he stands, tagged '(OUT LOUD)', with no lip-sync. v1 did the same.
5. **A1 numbers and bible section 3's setups:** 74.48 s, 19 beats, 126 words, 20 setups, 33 timeline segments. The runtime, beats and words follow your direction (bible section 3 from Part 2 on), not A1's 56-59 s. The 20 setups follow bible section 3's new action-episode limit (bible change 16, applied); the action needs them. The action cuts (about 1.5 s) are faster than A1's "every 2-3 s".
6. **A3, the first seconds:** the hook opens on a latch click and Brody's "Milo?" (0.95 s), not the narrator within 0.1 s, and it's a straight continuation, not a flash-forward. It's the same kind of departure you approved for Part 2.
7. **A3 / A6, the signature sound:** no knock anywhere in this part. Frame 1's sound is the latch click, and the peak is the brass CLACK. Option: put two quiet knocks from Brody's door in B15's black instead of the creak. That would mean it knocked from inside an open door, so the outline keeps the creak. Where the 3:00 AM knock goes after sunset is left for the Part 4 outline (question 5).
8. **A2, the beat map:** no sound-only TEST beat; the two action beats stand in for it. The reveal word lands at 79.8%, the peak at 81.4% and the freeze at 93.4% (A2: about 83%, 85% and 92%), measured; the new B17 sentence moves the end later. The CTA runs 4.90 s (A2: 4.0-4.5 s).
9. **Bible section 4, tense:** "It looked back." and "it switched doors" are past tense for things that just happened off screen; everything else is present tense.
10. **The bible's Ep 3 lines aren't used:** "Brody. You fell asleep during a monster.", "...Yeah. That's Milo.", the forty-nugget bet and "Bro. Don't turn around." (here Milo says "Brody. Don't turn around."). "Pitch black. Until the black blinked." becomes "Pitch black inside. Then the black blinks." The bible's whole Ep 3 synopsis is replaced (bible change 12, applied).
11. **Locking the story in data.py:** B16's tail takes the outline's 0.05 s at the head of B17 (the silence after 'doors' runs 1.15 s to the CLACK, as before), so B17 starts on its own cut: the hard cut to S19 is B17's first frame. No time moves.
12. **B18's body cue:** Brody's 'eyes go wide' (the outline's B18 body cue) is dropped: his grin decal never changes (VIDEO_RULES A5). His head's quarter turn carries it.

---

## Bible changes (approved and applied)

Approved with the story and applied to SERIES_BIBLE.md in commit 1aa82a0. The list below is the proposal as approved.

1. **Section 6, "What we're allowed to show":**
   - Ep 3 row -> "The whole figure, frozen in light (dawn, daylight, a flashlight beam), shown clearly several times. In the dark only a dim shape and its fingers, which may move. Its peephole face close up, blinking. One hand curling around a door frame. A peephole appearing on a door."
   - Eps 4-6 and 7-8 rows -> "The whole figure only when it's frozen in light, a few shots per episode. In the dark, a dim shape only. (Eps 4-6 also: a shape under a blanket, the navy blazer sleeve.)" (question 3's default.)
   - Never row -> "A mouth or teeth, gore, it touching anyone on screen (a reach always stops short), it moving while lit." (Drops "its full body in clear light".)
2. **Section 3:** "The monster is mostly unseen (see section 6)." -> "The monster is unseen in Eps 1-2 and shown whole from Ep 3, but only ever frozen in light (see section 6)."
3. **Section 6, rule 4, add:** "In the dark it can also stand in any open doorway (Ep 3: Brody's bedroom door). When someone opens its door, it stands in the doorway and reaches for them, slowly. It never steps past the threshold."
4. **Section 6, rule 5, add:** "Its face is a peephole too. Look into it and it looks back and keeps your face: from then on, in the dark, it can find you at any door, whether you speak or not (Ep 3: Brody)."
5. **Section 6, rule 6:** "a silent person is hidden from it" -> "a silent person is hidden from it, unless it has their face (rule 5)". And "it stays behind doors and asks to be let out" -> "it stays behind doors or in an open doorway, and asks to be let out".
6. **Section 6, rule 7, add:** "(Ep 3: Brody opens Milo's bedroom door at 5:59 AM in the dark; it reaches for him, and the sunrise holds it an inch from his face.) A take that light interrupts isn't over: it goes on the moment the light leaves."
7. **Writers' note "Sunrise ends its night"** -> "**Daylight holds it like any light.** Sunrise ends the knocking, not the danger: wherever daylight catches it, it stays, frozen, and it moves again the moment the light leaves it (Ep 3: sunset). On a night it starts outside, the 3:00 AM knock still comes (rule 1)."
8. **Writers' note "Power":** "...the home's power is out for the rest of that night, and it's back by Night 2 ... Ep 3 has power and lamps" -> "...the home's power is out for the rest of that night and the next day (Ep 3: the dead wall switch at sunset), and it's back by Ep 4 (every lamp on). Never explained on screen."
9. **The name, THE LATE GUEST:** "revealed in Ep 3" moves to Ep 7 (default: it's H.'s handwriting, and Ep 7 is H.'s episode; Ep 4's cold open is the alternative). Change section 6's "Name" line and section 7's rule 8 row ("The back of the scrap names the Late Guest in Ep 7").
10. **Mom's morning text** (the weekend visit) moves from Ep 3 to Ep 5 (default), still before Eps 7-8 need it. Change section 5 (Mom: "She texts in Episode 5") and add it to section 11's Ep 5 entry.
11. **Section 8:** "always at night" -> "always at night, except Ep 3's dawn, day and sunset". Light sources, add: "daylight through the living-room window (it faces west: a flat gray-gold glow at dawn, a long orange strip at sunset) and an old battery flashlight (Ep 3, on TV-remote batteries)". Continuity from Ep 3 on: the living-room window has no blind (ripped down), Brody's bedroom door stands open, and there's a third high brass peephole, on Brody's door.
12. **Section 11, Ep 3,** replace the synopsis with: "**Ep 3, "It Looks Back"** (the end of Night 1 and the day after, 5:59 AM to 5:59 PM; rule 3: never look through the peephole). Straight on from Ep 2: Brody opens Milo's bedroom door, and it's standing in the doorway. It has been using Milo's voice, so in the dark Brody thinks it's him ("Bro. You got tall."). It takes whoever opens its door, and it reaches. Sunrise is at six, but the blinds are shut: Milo rips the blind off the wall, and the dawn freezes it, whole for the first time, an inch from Brody's face. Brody ducks out ("Bro. Your jacket's too small."), then argues that its peephole is a face, not a peephole, and looks in. Pitch black inside, then the black blinks: it looked back, and now it knows his face. Silence won't hide him any more. The boys sleep through the day and wake at sunset. The power's out and the phones are dead, so they load the old flashlight with the TV remote's batteries, a second too late. In one second of dark it switches doors. **Cliffhanger:** the beam finds it stooped in Brody's open doorway, right behind him. He didn't say a word; it found him anyway. Milo, out loud: "Brody. Don't turn around." Freeze at 5:59 PM."
13. **Section 11, Ep 4 onward:** Ep 4 picks up at 5:59 PM on Day 1, with it held in Brody's doorway by a flashlight on TV-remote batteries; the night that follows is Night 2, so the night numbers of Eps 4-8 move one earlier. Brody can't hide in the dark any more, which makes his taking in Ep 4 inevitable. Ep 7's blazer photo pays off "Bro. Your jacket's too small." The stakes line: "then it's watching from inside (3)" -> "then it comes out of the doors and learns Brody's face (3)".
14. **Section 1, the engine:** "(episodes 1-2 share the first night)" -> "(episodes 1-3 share Night 1 and the day after it)".
15. **Section 4, add:** "Milo may speak in the scene, rarely, in the narrator's exact render, placed where he stands and tagged (OUT LOUD) (Ep 3: "Brody. Don't turn around.")."
16. **Section 3, add:** "Action set pieces: wordless runs of 4-8 shots, a cut every 1.5-2.5 s, each shot one clear cause and one result (Ep 3: 6.5 s and 10.2 s)." And change the production rule "12-16 camera setups" to "12-16 camera setups, up to 20 in an episode with action set pieces (Ep 3: 20)".

---

## Questions for you (answered)

1. **Who's in danger at the freeze?** Default: Brody, with Milo saying "Brody. Don't turn around." out loud, because Brody is the one it can now find. The bible's version has it behind Milo and Brody saying "Bro. Don't turn around.", but Milo never looked and never spoke, so it would need a new reason to find him. **Answered: Brody** (the default).
2. **The one second of black at sunset** (it leaves Milo's doorway in the black, and the flashlight finds it at Brody's door): OK as written? It's one cut to black and one light return, no flicker. If it feels too close to the "it's somewhere else when the light comes back" trope, the alternative is to stay on the black for the creak from Brody's side, then bring the beam up straight onto Brody's door, never showing the empty doorway (about the same length). **Answered: as written.**
3. **How much to show it after Part 3?** Default: whole only when it's frozen in light, a few shots per episode, and only a dim shape in the dark. The alternative is to go back to partial reveals (a silhouette, the blazer sleeve) until the finale. **Answered: the default.**

Added by the independent check (`CHECK-v2.md`):

4. **Why shouldn't Brody turn around?** Under the rules on screen, turning wouldn't free it: the beam holds it, and it already has his face. Default, with no word changed: stage S19 so the beam just grazes past Brody's head onto its fingers, with the edge of his shadow a hair from them. If he turns, his shadow lands on its hand, and in the dark it can move. The alternative is to leave the reason to Part 4. **Answered: add the line and stage it** ("add both lines"): "If he turns, his shadow hits its hand." is B17's third sentence, before Milo's out-loud line, and S19 shows the edge of his shadow a hair from its fingers.
5. **Sunset frees it, so what happens to the 3:00 AM knock?** Once daylight only holds it and sunset sets it moving inside the home, nothing brings it back to the front door at 3:00, and the signature knock (bible rule 1, the "count the knocks" ritual) has no place in Eps 4-8 unless it leaves at sunrise. Bible changes 7 and 13 touch this but don't settle it, and Part 3 shows it staying put all day, so it can't simply leave at sunrise. Default: Part 3 is unchanged, and the Part 4 outline has to say where it is between sunset and 3:00 AM and how the knock comes back (the bible's Eps 5, 7 and 8 all need the front door). The alternative is to retire the knock from Ep 4 on. **Answered: left for the Part 4 outline.**
