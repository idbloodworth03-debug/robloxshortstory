# Don't Open The Door, Episode 1: "Three Knocks" (Script)

| | |
|---|---|
| **Series** | Don't Open The Door |
| **Episode** | Part 1, "Three Knocks" |
| **Runtime** | 57.6 s (one cut for both YouTube Shorts and TikTok) |
| **Spoken words** | 173 (narrator 132, Brody 23, door voices 18) |
| **Pace** | 3.27 words/s across all spoken beats. Narrator beats average 3.30 w/s. Door voices run slower on purpose (2.9-3.0 w/s) |
| **Sound-only beats** | 4.7 s (the 3 AM knocks, the two knocks, the closet knock, the freeze stinger) |
| **Beats / shots** | 30 beats, 20 shots (see SHOTS.md) |
| **Like goal** | 1,000 likes. End-card overlay: **1K LIKES = PART 2** |
| **Source of truth** | `beats.json`. If anything here disagrees with it, beats.json wins. |

**Paste-ready TTS text is in `narration.txt`**, which is generated from beats.json together with `captions.srt`:

```bash
python3 tools/make_captions.py series/dont-open-the-door/ep01/beats.json
```

narration.txt has one line per spoken beat, in timeline order. Five voices share it, so use the voice tag in the timeline below (or the per-voice lists in section 1) to see which voice reads each line. The narrator never reads Brody's lines or the monster's lines.

**The episode in one breath:** at 2:59 Brody orders forty nuggets. At 3:00 something knocks three times, with the third knock late, and Brody yells "Coming!", which breaks rule two. Milo tackles him before he opens the door. The door tries Mom's voice, then Brody's own voice. Two more knocks come, and the third never arrives. Instead, the torn half of rule eight slides out from under the closet ("If the knocking stops... it's already inside"), and the missing third knock lands inside the closet. Mom's voice whispers "Sweetie... you let me in." Brody is already turning the knob. Freeze. CTA.

---

## 1. Voice cast and TTS settings

| Voice | Who it is | Tool and settings (ElevenLabs Multilingual v2, Starter plan for commercial rights) | Mix treatment |
|---|---|---|---|
| **NARRATOR** | Milo, first person. Bright, dry, fast storytime voice | Audition Lawrence, Darian and Sawyer, plus 2-3 energetic young-adult male voices from the Voice Library. Don't lock the series to an expiring Default voice. **Speed 1.15** (up to 1.20), Stability 45%, Similarity 75%, Style 0, Speaker boost on. Calibrate with the guide's 30-word test line: it must run 8.7-9.3 s. Add up to 1.15x in CapCut if needed, and never go past about 1.35x total | Dry, the loudest steady element, peaking around -6 to -3 dB |
| **BRODY** | Brody's own voice. **Mandatory and different from the narrator**: the voice-copy joke only works if he has his own voice | An upbeat, goofy young-male Voice Library voice. Speed 1.10-1.20 so his lines hit about 3.3 w/s. Stability 35-40% for more bounce | Dry, close, a little brighter than the narrator |
| **DOOR-MOM** | The Late Guest wearing Mom's voice through the door | A warm middle-aged female voice. **Speed 1.0**, so it lands about 2.9 w/s and sounds slightly too slow next to everyone else. Stability 75-85%, so it's too even | In CapCut: pitch -1 semitone, a low-pass "muffled" filter (cut highs above about 1.5 kHz), light hallway reverb. It should sound like it's coming through wood |
| **DOOR-BRODY** | The Late Guest wearing Brody's voice | **Brody's own voice**, rendered at Speed 1.0 with Stability 85% so it's flat and calm | Pitch **-3 semitones**, then the same muffle and reverb as DOOR-MOM. That's why Brody asks "Is my voice that deep?" |
| **CLOSET-MOM** | The same Mom voice, now inside the room | The DOOR-MOM voice with whispery delivery. If Multilingual v2 won't whisper, generate this one line in Eleven v3 with a whisper tag (v3 has no speed slider, so trim the pause after "Sweetie..." to fit 1.7 s) | **No muffle and no reverb.** Dry, centered and close, as if it's right at the viewer's ear. The contrast with the muffled door voice is the scare |

Never clone a real person's voice. Every voice here is a stock or library TTS voice.

**Per-voice line lists** (generate each line as its own clip, then slide it onto its beat's start time):

**NARRATOR** (132 words)

- B01 @ 0:00.0 (1.4 s): That's not my mom knocking.
- B02 @ 0:01.4 (1.8 s): It just sounds exactly like her.
- B03 @ 0:03.2 (2.4 s): The last tenant left rules on the fridge.
- B04 @ 0:05.6 (2.7 s): Rule two. If it knocks three times, never answer.
- B05 @ 0:08.3 (1.5 s): Rule eight? Ripped in half.
- B06 @ 0:09.8 (2.7 s): My roommate Brody doesn't read rules. He reads menus.
- B07 @ 0:12.5 (2.1 s): At two fifty-nine, he orders forty nuggets.
- B10 @ 0:18.0 (1.7 s): Rule two. Broken in one second.
- B11 @ 0:19.7 (1.1 s): He grabs the knob.
- B12 @ 0:20.8 (2.4 s): I tackle him like he owes me money.
- B14 @ 0:25.6 (2.1 s): Real moms don't knock. They text "outside."
- B18 @ 0:33.3 (2.7 s): Under the door, two shadows. Way too far apart.
- B20 @ 0:37.2 (1.5 s): Two knocks. Two is legal.
- B21 @ 0:38.7 (1.4 s): Then... the knocking stops.
- B23 @ 0:41.9 (2.7 s): Then something slides out from under the closet door.
- B24 @ 0:44.6 (1.8 s): The other half of rule eight.
- B25 @ 0:46.4 (2.3 s): If the knocking stops... it's already inside.
- B28 @ 0:51.4 (2.1 s): Of course, Brody's already turning the knob.
- B30 @ 0:54.0 (3.6 s): Hit one thousand likes for part two. Before Brody opens it.

**BRODY** (23 words)

- B09 @ 0:16.6 (1.4 s): Coming! Bro, that's my nuggets!
- B15 @ 0:27.7 (1.8 s): Bro, is your mom my driver?
- B17 @ 0:31.5 (1.8 s): Wait. Is my voice that deep?
- B22 @ 0:40.1 (1.8 s): Bro. It left with my nuggets.

**DOOR-MOM** (7 words)

- B13 @ 0:23.2 (2.4 s): Milo, sweetie, it's Mom. Open the door.

**DOOR-BRODY** (6 words)

- B16 @ 0:29.5 (2.0 s): Yo, it's Brody. Let me in.

**CLOSET-MOM** (5 words)

- B27 @ 0:49.7 (1.7 s): Sweetie... you let me in.


**Assembly:** lay the voice clips on A1 at their beat starts, cut breaths between sentences down to 0.10-0.20 s, and keep the deliberate "..." pauses. If a line runs a little long or short, move the cut point with the voice and keep the total at 56-59 s. If the full mix runs over 60 s, raise the narrator's speed by 0.05 first, then tighten gaps. Never speed up the door voices: their slowness is the tell.

---

## 2. Timeline (matches beats.json exactly)

Words-per-second figures are computed the same way `tools/make_captions.py` computes them.

| Time | Spoken narration (voice) | On-screen overlay | Shot | SFX / music |
|---|---|---|---|---|
| 0:00.0-0:01.4 | **B01 [NARRATOR]** That's not my mom knocking. _(5 w, 3.57 w/s)_ | Only overlay in the first 1.4 s: small red corner clock '3:00 AM' (top-left safe zone; nothing covers the knob). Captions: THAT'S NOT / MY MOM (yellow) / KNOCKING (red). | S01 | VOICE: NARRATOR (Milo). Narrator starts on the first knock (by 0.1 s). The Late Guest's signature knock under the line: KNOCK on frame 1 (0.00), KNOCK (0.50), and the late third ......KNOCK landing exactly on the cut at 1.40, each with a sub-bass thump. Doorknob creak as the hand turns. **Music:** Low dark-ambient drone fades in from 0.0 (no melody). |
| 0:01.4-0:03.2 | **B02 [NARRATOR]** It just sounds exactly like her. _(6 w, 3.33 w/s)_ | Top label fades in at 1.4 s and stays until 53.5 s: 'DON'T OPEN THE DOOR - PART 1' (small, white, top safe zone). Captions: IT JUST SOUNDS / EXACTLY / LIKE HER (yellow). | S02 | VOICE: NARRATOR (Milo). Tail of the late third knock. Wordless warm humming muffled through wood (DOOR-MOM: an original four-note hum, not a known song). Faint building HVAC hum. **Music:** Drone swells slightly. |
| 0:03.2-0:05.6 | **B03 [NARRATOR]** The last tenant left rules on the fridge. _(8 w, 3.33 w/s)_ | REWATCH BAIT: composite a tiny round brass glint in the gap of the cracked-open closet in the background for 10 frames, 4.20-4.53 s. No arrows, no circles. Captions: THE LAST / TENANT LEFT / RULES (yellow) / ON THE FRIDGE. | S03 | VOICE: NARRATOR (Milo). Flashlight click on 'tenant'. The fridge hum is established clearly here; it keeps running under every quiet moment until it cuts out at 48.5 s. Soft tape crinkle. **Music:** Drone continues; a slow, soft pulse starts. |
| 0:05.6-0:08.3 | **B04 [NARRATOR]** Rule two. If it knocks three times, never answer. _(9 w, 3.33 w/s)_ | PAUSE-BAIT: the handwritten rules overlay (full text: SCRIPT.md, section 4) is tracked onto the paper and held 5.6-9.8 s (4.2 s). A red marker circle draws around rule 2 on 'Rule two'. Captions: RULE 2 / IF IT KNOCKS / 3 TIMES (red) / NEVER ANSWER (red). | S04 | VOICE: NARRATOR (Milo). Paper rustle. Three faint knocks buried in the drone on 'three times'. A single low piano note on 'never answer'. **Music:** Pulse continues. |
| 0:08.3-0:09.8 | **B05 [NARRATOR]** Rule eight? Ripped in half. _(5 w, 3.33 w/s)_ | Rules overlay still held; rule 8's half-line 'IF THE KNOCKING STOPS-' pulses red at the torn edge. Captions: RULE 8? (red) / RIPPED / IN HALF. | S04 | VOICE: NARRATOR (Milo). Sharp paper rip on 'Ripped', then a low 'dun' stinger. **Music:** Pulse holds, then drops out on the stinger. |
| 0:09.8-0:12.5 | **B06 [NARRATOR]** My roommate Brody doesn't read rules. He reads menus. _(9 w, 3.33 w/s)_ | Name-tag pop-up with an arrow to Brody: 'BRODY - SURVIVAL SKILLS: 0'. Captions: MY ROOMMATE / BRODY (green) / DOESN'T READ / RULES / HE READS / MENUS (green). | S05 | VOICE: NARRATOR (Milo). Cartoon slide-whistle down on 'menus'. **Music:** Hard switch to a goofy bouncy beat (royalty-free) for this beat and the next only. |
| 0:12.5-0:14.6 | **B07 [NARRATOR]** At two fifty-nine, he orders forty nuggets. _(7 w, 3.33 w/s)_ | Phone overlay tracked onto the blank screen: made-up app card 'SNACKSPRINT - 40 PC NUGGETS - ORDER PLACED 2:59 AM' (no real logos). Corner clock reads '2:59 AM'. Captions: AT 2:59 / HE ORDERS / 40 NUGGETS (green). | S06 | VOICE: NARRATOR (Milo). Rapid phone taps, an original app ding, a cash-register cha-ching on 'forty nuggets'. **Music:** Goofy beat continues, then stops dead at 14.6 s. |
| 0:14.6-0:16.6 | **B08** _(no narration, 2.0 s sound beat)_ | Corner clock flips 2:59 to '3:00 AM' in red on the tick. Sound captions pop in sync with each knock: KNOCK. / KNOCK. / KNOCK. (third bigger, red). No other captions. | S07 | NO VOICE. One clock tick at 14.60, then the signature knock: KNOCK (14.90) ... KNOCK (15.45) ...... KNOCK (16.55, a beat late). Heavy, hollow, with a sub-bass thump on each. **Music:** Total music cut. Room tone and fridge hum only. |
| 0:16.6-0:18.0 | **B09 [BRODY]** Coming! Bro, that's my nuggets! _(5 w, 3.57 w/s)_ | Brody captions, all green: COMING! / BRO, THAT'S / MY NUGGETS! | S08 | VOICE: BRODY. 'Coming!' lands right on the tail of the late third knock. Couch springs, fast heavy footsteps. **Music:** A fast panic string stab starts under him. |
| 0:18.0-0:19.7 | **B10 [NARRATOR]** Rule two. Broken in one second. _(6 w, 3.53 w/s)_ | Red stamp slams on screen at 18.4 s with a small shake: 'RULE 2: BROKEN'. Captions: RULE 2 / BROKEN (red) / IN 1 SECOND. | S08 | VOICE: NARRATOR (Milo). Wrong-answer buzzer on 'Broken'. Footsteps continue. **Music:** String stab rising. |
| 0:19.7-0:20.8 | **B11 [NARRATOR]** He grabs the knob. _(4 w, 3.64 w/s)_ | Captions: HE GRABS / THE KNOB (red). Small corner pop: 'DON'T.' | S01 | VOICE: NARRATOR (Milo). The exact same doorknob-creak file as the hook, plus a deadbolt rattle. **Music:** Riser builds. |
| 0:20.8-0:23.2 | **B12 [NARRATOR]** I tackle him like he owes me money. _(8 w, 3.33 w/s)_ | Captions: I TACKLE HIM / LIKE HE OWES / ME MONEY (yellow). | S09 | VOICE: NARRATOR (Milo). Whoosh on the hard cut, a heavy body thud, two rubbery sandal bounces. **Music:** Slow-motion bass drop on the cut, then the drone returns low. |
| 0:23.2-0:25.6 | **B13 [DOOR-MOM]** Milo, sweetie, it's Mom. Open the door. _(7 w, 2.92 w/s)_ | Door-voice captions: purple italic with a slight jitter: MILO, SWEETIE / IT'S MOM / OPEN THE DOOR (DOOR in red). | S10 | VOICE: DOOR-MOM. Mail-slot squeak as the flap lifts at the start; a metal CLACK as it drops at the end of the line. **Music:** Everything drops to a faint high whine under the voice. |
| 0:25.6-0:27.7 | **B14 [NARRATOR]** Real moms don't knock. They text "outside." _(7 w, 3.33 w/s)_ | Captions: REAL MOMS / DON'T KNOCK / THEY TEXT / "OUTSIDE" (yellow). | S11 | VOICE: NARRATOR (Milo). Tiny comedic 'bwomp' right after 'outside'. **Music:** Drone low. |
| 0:27.7-0:29.5 | **B15 [BRODY]** Bro, is your mom my driver? _(6 w, 3.33 w/s)_ | Brody captions, all green: BRO, IS / YOUR MOM / MY DRIVER? | S12 | VOICE: BRODY. No SFX. Brody is loud-whispering, genuinely confused. **Music:** Drone low. |
| 0:29.5-0:31.5 | **B16 [DOOR-BRODY]** Yo, it's Brody. Let me in. _(6 w, 3.00 w/s)_ | Purple jitter captions: YO, IT'S BRODY (BRODY in red) / LET ME IN. | S10 | VOICE: DOOR-BRODY. Mail-slot squeak, then CLACK. It heard Brody one second ago and is already wearing his voice. **Music:** Sub-bass swell. |
| 0:31.5-0:33.3 | **B17 [BRODY]** Wait. Is my voice that deep? _(6 w, 3.33 w/s)_ | Brody captions, all green: WAIT. / IS MY VOICE / THAT DEEP? | S13 | VOICE: BRODY. Quick record scratch on 'Wait'. **Music:** Music stops for the scratch, then a low heartbeat starts. |
| 0:33.3-0:36.0 | **B18 [NARRATOR]** Under the door, two shadows. Way too far apart. _(9 w, 3.33 w/s)_ | Captions: UNDER THE DOOR / TWO SHADOWS / WAY TOO / FAR APART (red). | S14 | VOICE: NARRATOR (Milo). Heartbeat louder. A faint floorboard creak from outside the door. **Music:** Deep drone. |
| 0:36.0-0:37.2 | **B19** _(no narration, 1.2 s sound beat)_ | Sound captions: KNOCK. / KNOCK. A knock counter appears top-center under the label: two filled white dots and one empty ring (o o _). | S15 | NO VOICE. Two signature knocks: KNOCK (36.00) ... KNOCK (36.55), each with a shake. Then nothing where the late third knock should be. **Music:** Music and heartbeat cut completely. Only the fridge hum. |
| 0:37.2-0:38.7 | **B20 [NARRATOR]** Two knocks. Two is legal. _(5 w, 3.33 w/s)_ | Knock counter holds at two of three. Captions: TWO KNOCKS / TWO IS LEGAL (yellow). | S15 | VOICE: NARRATOR (Milo). Whispered, hopeful. Fridge hum only: this is exactly where the third knock should land, and it never does. **Music:** None. |
| 0:38.7-0:40.1 | **B21 [NARRATOR]** Then... the knocking stops. _(4 w, 2.86 w/s)_ | Captions: THEN... / THE KNOCKING / STOPS (red). | S14 | VOICE: NARRATOR (Milo). A light-switch click as the hallway light under the door goes out. Fridge hum. **Music:** None. |
| 0:40.1-0:41.9 | **B22 [BRODY]** Bro. It left with my nuggets. _(6 w, 3.33 w/s)_ | Brody captions, all green: BRO. / IT LEFT WITH / MY NUGGETS. | S16 | VOICE: BRODY. Whispering, devastated. A tiny low comedic 'womp'. Fridge hum. **Music:** None (last laugh before the drop). |
| 0:41.9-0:44.6 | **B23 [NARRATOR]** Then something slides out from under the closet door. _(9 w, 3.33 w/s)_ | Captions: THEN SOMETHING / SLIDES OUT / FROM UNDER THE / CLOSET DOOR (red). | S17 | VOICE: NARRATOR (Milo). Slow paper scraping over wood. Fridge hum. **Music:** A thin, high, rising tone returns. |
| 0:44.6-0:46.4 | **B24 [NARRATOR]** The other half of rule eight. _(6 w, 3.33 w/s)_ | Handwriting overlay tracked onto the scrap; on 'rule eight' the complete rule assembles across the screen: '8. IF THE KNOCKING STOPS... IT'S ALREADY INSIDE.' Captions: THE OTHER HALF / OF RULE 8 (red). | S17 | VOICE: NARRATOR (Milo). Paper flutter. Fridge hum. **Music:** Rising tone climbs. |
| 0:46.4-0:48.7 | **B25 [NARRATOR]** If the knocking stops... it's already inside. _(7 w, 3.04 w/s)_ | Rule-eight overlay stays up with INSIDE in red. Captions: IF THE / KNOCKING STOPS / IT'S ALREADY / INSIDE (red, punch-zoom). | S18 | VOICE: NARRATOR (Milo). Near-whisper. The fridge hum cuts out abruptly on 'inside' (about 48.5 s), leaving dead silence. **Music:** Rising tone hard-stops with the fridge hum. |
| 0:48.7-0:49.7 | **B26** _(no narration, 1.0 s sound beat)_ | Huge sound caption 'KNOCK.' (red, hard screen shake). The knock counter's third dot fills red, then the counter disappears. | S19 | NO VOICE. 0.5 s of total dead silence, then THE MISSING THIRD KNOCK at 49.20: one huge, dry, close KNOCK from inside the closet with no reverb, slats rattling, a sub-bass drop ringing about 1 s. **Music:** None. |
| 0:49.7-0:51.4 | **B27 [CLOSET-MOM]** Sweetie... you let me in. _(5 w, 2.94 w/s)_ | VFX: one small round brass lens glint appears between two slats, high up, at the height of something very tall, and blinks once (3-frame dip). Captions in red italic: SWEETIE... / YOU LET / ME IN. | S19 | VOICE: CLOSET-MOM. A tiny brass 'tick' as the glint appears. **Music:** None; a faint high tone fades up. |
| 0:51.4-0:53.5 | **B28 [NARRATOR]** Of course, Brody's already turning the knob. _(7 w, 3.33 w/s)_ | Captions: OF COURSE / BRODY'S / ALREADY / TURNING / THE KNOB (red). Small corner pop: 'BRODY NO.' | S20 | VOICE: NARRATOR (Milo). Exasperated and fast. Slow knob creak; Milo's heartbeat pounding. **Music:** High violin tremolo rising. |
| 0:53.5-0:54.0 | **B29** _(no narration, 0.5 s sound beat)_ | FREEZE-FRAME on the last frame of S20 (knob half-turned, glint between the slats). Red flash for 2-4 frames at 60%, settling to a 15-20% red tint plus vignette; quick 100 to 120% punch-in on the knob; small red circle around the glint. Top label and captions off. | S20 (freeze) | NO VOICE. FREEZE STINGER on the freeze frame: a sharp string screech plus a deep boom, then silence except one slow heartbeat. **Music:** Stinger only. |
| 0:54.0-0:57.6 | **B30 [NARRATOR]** Hit one thousand likes for part two. Before Brody opens it. _(11 w, 3.06 w/s)_ | CTA END CARD over the freeze, darkened (brightness -40) and slightly blurred: big center overlay '1K LIKES = PART 2' ('1K' in yellow) pops in with a bounce at 54.0 s and pulses gently, with a small generic heart icon. Captions: HIT / 1,000 LIKES (yellow) / FOR PART 2 / BEFORE BRODY / OPENS IT (red). | S20 (freeze) | VOICE: NARRATOR (Milo). Same narrator speed, a touch lower. Slow heartbeat under the line. Hard cut to silence at 57.6 s so the loop drops straight into the opening knock. **Music:** Low drone under the CTA, cut clean at the end. |

---

## 3. Caption emphasis

**House style** (from the Production Guide, section 6.1):
- Montserrat ExtraBold/Black, ALL CAPS.
- White `#FFFFFF` fill, black 8-12 px stroke, 50% black shadow offset 4-6 px.
- 1-3 words per chunk, no more than 14 characters, one line, centered, max width 760 px, text center at y ≈ 1150-1250.
- Pop in at 80% → 105% → 100% over 4 frames. No fades and no typewriter effect.
- Captions show digits ("3 TIMES", "2:59", "40 NUGGETS", "1,000 LIKES", "PART 2") even though the TTS text spells numbers out.
- No more than two colors on screen at once.

**Speaker styles** (viewers can follow who is talking with the sound off):

| Speaker | Caption style |
|---|---|
| Narrator (Milo) | White, with one key word per chunk in yellow `#FFE600` or red `#FF2E2E` |
| Brody | The whole chunk in green `#3DFF6E`. This is his color all series |
| Door voice (DOOR-MOM, DOOR-BRODY) | Purple `#B58CFF` italic with a 2-frame jitter loop. A danger word inside it turns red |
| Closet whisper (CLOSET-MOM) | Red italic, no jitter, about 10% smaller than normal captions |
| Sound captions ("KNOCK.") | Red, 1.5x normal size, with a 6-10 frame shake. Only used in sound beats |

**Red words** (danger: door, knock, three, rules, inside, closet, knob): KNOCKING, 3 TIMES, NEVER ANSWER, RULE 8? (both times), BROKEN, THE KNOB (both times), DOOR (Mom's line), BRODY (in the copied voice), FAR APART, STOPS, CLOSET DOOR, INSIDE, ME IN, OPENS IT, and every "KNOCK." sound caption.

**Yellow words** (key word or punchline): MY MOM, LIKE HER, RULES, ME MONEY, "OUTSIDE", TWO IS LEGAL, 1,000 LIKES.

**Green** (Brody and food): BRODY and MENUS in the narrator's lines, 40 NUGGETS, and all four of Brody's own lines.

The chunk plan for every beat is in the "On-screen overlay" column above, and `emphasis` in beats.json lists the highlighted words.

**About captions.srt:** `make_captions.py` writes an automatic SRT that splits the spoken words generically and keeps numbers as words. Use it as a timing backup and for the YouTube caption upload. For the burned-in captions, run CapCut auto-captions on the final mixed narration (exact sync), then re-chunk and recolor them to the plan above. Proofread against narration.txt: Milo, Brody's, knock/not, closet/close it, "outside".

---

## 4. Overlays (exact text)

**Rules note** (tracked onto the blank fridge paper, 0:05.6-0:09.8, held 4.2 s so it can be paused and read). Use a marker-handwriting font. The handwriting gets a little shakier further down the page, and the sheet is signed "- H." in the top-right corner:

```text
1. NEVER OPEN THE DOOR AFTER 3 AM. NO MATTER WHO.
2. IF IT KNOCKS 3 TIMES, NEVER ANSWER. ANSWERING LETS IT IN.
3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.
4. IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER.
5. COUNT EVERYONE BEFORE BED. ONE EXTRA? DON'T SAY IT.
6. NO DELIVERIES AFTER MIDNIGHT. IT LEARNS THE DRIVER'S VOICE.
7. NEVER LET IT HEAR YOU LAUGH.
8. IF THE KNOCKING STOPS-            [torn edge]
```

- On "Rule two": a red marker circle draws around rule 2.
- On "Rule eight": the rule 8 half-line pulses red at the torn edge.
- Pause-bait the comments will find: rule 6 (Brody ordered at 2:59) and "ANSWERING LETS IT IN" (that is why "Coming!" counted).

**Rule eight, completed** (0:44.6-0:48.7). The bottom half is tracked onto the scrap, then both halves assemble center screen:

```text
8. IF THE KNOCKING STOPS... IT'S ALREADY INSIDE.
```

INSIDE is in red.

**Everything else:**

| Overlay | Time | Notes |
|---|---|---|
| Corner clock "3:00 AM" (red) | 0:00.0-0:01.4 | Top-left safe zone. The only overlay during the hook |
| Top label "DON'T OPEN THE DOOR - PART 1" | 0:01.4-0:53.5 | Small white text with a black stroke, at y 160-240 |
| Name tag "BRODY - SURVIVAL SKILLS: 0" | 0:09.8-0:12.5 | Pops up with an arrow pointing at Brody |
| SNACKSPRINT order card "40 PC NUGGETS - ORDER PLACED 2:59 AM" plus corner clock "2:59 AM" | 0:12.5-0:14.6 | Tracked onto the blank phone screen. Made-up app: no real logos or UI |
| Corner clock flips 2:59 to "3:00 AM" (red) | 0:14.6-0:16.6 | Flips on the clock tick |
| "KNOCK." sound captions | 0:14.9 / 0:15.45 / 0:16.55; 0:36.0 / 0:36.55; 0:49.2 | Red, with a shake. The closet knock is the biggest |
| Stamp "RULE 2: BROKEN" | 0:18.4-0:19.7 | Red rubber-stamp slam with a small shake |
| Corner pop "DON'T." | 0:19.7-0:20.8 | Small, top-right of the caption area |
| Knock counter: two filled dots, one empty ring | 0:36.0-0:49.7 | Top-center under the label. The third dot fills red on the closet knock at 0:49.2, then the counter disappears |
| Corner pop "BRODY NO." | 0:51.4-0:53.5 | Small |
| Red circle around the closet glint | 0:53.5-0:57.6 | On the freeze-frame |
| CTA card "1K LIKES = PART 2" | 0:54.0-0:57.6 | The biggest text in the video (see section 5) |

---

## 5. Edit notes (CapCut, 1080x1920, 30 fps)

**Track order:** V1 clips · V2 overlays (rules note, phone card, stamps, CTA card) · Text (captions) · A1 voices · A2 SFX · A3 music.

1. **Voices first.** Lay every voice line on A1 at its beat start (section 1), then cut the picture to the voices.
2. **Hard cuts only**, one per shot change in the timeline. No transitions. The tackle is a hard cut from S01 to S09 with a whoosh, a 2-frame speed ramp and a thud. Never show the tackle itself.
3. **Knock shakes:** 6-10 frames of shake plus a 100 → 103% scale bump, starting on each knock's first transient:
   - Hook: 0:00.00, 0:00.50, 0:01.40.
   - 3 AM: 0:14.90, 0:15.45, 0:16.55.
   - Two knocks: 0:36.00, 0:36.55.
   - Closet: 0:49.20. This one is the biggest: 12 frames and 100 → 106%.
4. **Slow creep zooms** (100 → 108-112% across the shot): S02, S03, S14 (first use), S19.
5. **Snap punch-ins** (100 → 125-130% on the key word): "menus" (S05), "money" (S09), "deep" (S13), "inside" (S18). Second use of S10 at 115% so it reads as a new angle. S17's second half at 125% on the scrap.
6. **Reused footage is deliberate:**
   - S01 (Brody's hand on the front knob) is the hook flash-forward and plays again for real at 0:19.7. Use the same take and the same audio file.
   - S10 (the mail slot) is the door's "mouth" every time it talks.
   - S14 (the shadows under the door) is split around the two knocks.
7. **Rewatch plant:** the 10-frame brass glint inside the cracked-open closet at 0:04.2 (S03). The closet is shut from 0:36.0 on (S15), on purpose. Don't point at either one.
8. **Silence beat:** the fridge hum cuts out on the word "inside" (about 0:48.5). Hold total digital silence (no room tone) until the closet knock at 0:49.2, about 0.7 s.
9. **Glint VFX:** a small round brass lens glint (soft white core, warm brass ring, 6-10 px on 1080 width) between two closet slats, high up, at 0:49.9. Fake one blink with a 3-frame opacity dip at 0:50.8. Keep it on the freeze-frame.
10. **Freeze-frame cliffhanger (0:53.5):**
    - Freeze the last frame of S20 with the knob half-turned.
    - Red overlay at 60% for 3 frames, settling to a 15-20% red tint plus a vignette.
    - Quick 100 → 120% punch-in on the knob.
    - Stinger and sub boom on the same frame.
    - Captions and the top label go off.
11. **CTA end card (0:54.0-0:57.6):**
    - Keep the freeze, Brightness -40, slight blur.
    - Pop in "1K LIKES = PART 2" center screen (y 700-1300) with a scale bounce. White with a black stroke, "1K" in yellow, the biggest text in the video.
    - Add a small generic pulsing heart icon. No platform logos.
    - CTA captions sit below the card.
    - End on a hard cut to the first frame of the hook at 57.6 s. The loop (the closet knob at the end, the front knob at the start) only works with a clean cut.
12. **Color:** the same adjustment on every clip (contrast +10, saturation -10, slightly cool shadows) plus light film grain.
13. **Before export:** watch it full screen on a phone. Check that the hook knock is on frame 1, the narrator starts by 0.1 s, captions stay inside x 80-920 / y 160-1420, and the CTA card is readable.

---

## 6. Sound design list

All sound comes from royalty-free or self-made sources: YouTube Audio Library, Freesound CC0/CC BY (never CC BY-NC), Pixabay, or ElevenLabs Sound Effects on a paid plan. **No copyrighted music, and no ripped meme audio:** the "bwomp", record scratch and bass boom are original or licensed equivalents. Mute every AI clip's audio.

| Sound | Where | Notes |
|---|---|---|
| **Signature knock: KNOCK... KNOCK... ......KNOCK** | 0:00 hook, 0:14.9 at 3 AM | Heavy knuckles on wood, hollow, with a sub-bass thump. The third knock always lands about 0.5 s later than the rhythm promises. This is the series' sound logo |
| Two knocks, third missing | 0:36.0, 0:36.55 | The same knock file. The silence where the third should be is the scare |
| Closet knock (the missing third) | 0:49.2 | Drier, closer and louder. No reverb, slats rattling, a sub drop ringing about 1 s |
| Doorknob creak and deadbolt rattle | 0:00.4, 0:19.7 | **The same file both times**, so the flash-forward lands |
| Mail-slot squeak, then metal CLACK | 0:23.2 / 0:25.5; 0:29.5 / 0:31.4 | Every time the door talks |
| Wordless mom hum, muffled | 0:01.4-0:03.2 | An original 4-note hum, DOOR-MOM treatment |
| Fridge hum | 0:03.2-0:48.5 | Clear in the kitchen shot, then faint under every quiet moment. It **cuts out on "inside"**, which means it's inside |
| Flashlight click, tape crinkle, paper rustle, paper rip, low "dun" | 0:03.2-0:09.8 | The rules section |
| Slide whistle, phone taps, app ding, cha-ching | 0:09.8-0:14.6 | Brody's intro. The app ding is original |
| Clock tick | 0:14.6 | The one sound before the 3 AM knocks |
| Couch springs, fast footsteps, wrong-answer buzzer | 0:16.6-0:19.7 | "Coming!" and "Rule two. Broken" |
| Whoosh, body thud, two rubbery sandal bounces | 0:20.8 | The tackle aftermath |
| Comedic "bwomp" | 0:27.5 | After "outside" |
| Record scratch | 0:31.6 | On "Wait" |
| Heartbeat | 0:31.9-0:36.0 and 0:51.4-0:57.6 | Slow, then pounding, then one slow beat per second on the freeze |
| Floorboard creak (outside), light-switch click | 0:33.5; 0:39.3 | The shadows, then the light going out |
| Tiny low "womp" | 0:41.0 | Brody's nuggets |
| Paper scrape over wood, paper flutter | 0:41.9-0:46.4 | The scrap slides out |
| Brass "tick" | 0:49.9 | When the glint appears |
| Violin tremolo riser | 0:51.4-0:53.5 | Under "Of course..." |
| Freeze stinger: string screech plus deep boom | 0:53.5 | On the freeze frame |

**Music beds:**
- A dark ambient drone or pulse with no melody (0:00-0:09.8 and 0:20.8-0:36.0).
- A goofy bouncy beat for Brody's intro only (0:09.8-0:14.6).
- Panic strings and a riser for "Coming!" and the knob grab (0:16.6-0:20.8).
- **No music at all** for 0:14.6-0:16.6 (the 3 AM knocks) and 0:36.0-0:41.9 (the two knocks and the knocking stopping): just the fridge hum.
- Only a thin rising tone, with no bed, for 0:41.9-0:48.5. Then **total silence** 0:48.5-0:49.2.
- After the closet knock: a faint high tone, a violin tremolo, the stinger, and a low drone under the CTA.
- Duck the music 8-12 dB under voices, or about 18-24 dB under the narrator overall.

**Mix targets:** knocks and stingers peak around -3 dB. Final mix about -14 LUFS, true peak -1 dBTP.

---

## 7. Alternate CTA lines (if you lower the like goal)

For a brand-new channel, a smaller goal is more honest and more likely to be hit (see the bible's like-goal strategy). Each swap keeps the 3.6 s CTA beat inside 2.8-3.7 w/s:

| Goal | Narration (replace B30 in beats.json) | Words | Overlay |
|---|---|---|---|
| 1,000 (default) | Hit one thousand likes for part two. Before Brody opens it. | 11 | 1K LIKES = PART 2 |
| 500 | Hit five hundred likes for part two. Before Brody opens it. | 11 | 500 LIKES = PART 2 |
| 250 | Hit two hundred fifty likes for part two. Before Brody opens it. | 12 | 250 LIKES = PART 2 |

If you swap the line, update `narration` for B30 and `like_goal` in beats.json, re-run `tools/make_captions.py`, and change the pinned comment in POST.md to match.
