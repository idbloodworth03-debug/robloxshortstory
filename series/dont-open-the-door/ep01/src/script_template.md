# Don't Open The Door, Episode 1: "Three Knocks" (Script)

| | |
|---|---|
| **Series** | Don't Open The Door |
| **Episode** | Part 1, "Three Knocks" |
| **Runtime** | {{RUNTIME}} s (one cut for both YouTube Shorts and TikTok) |
| **Spoken words** | {{WORDS}} (narrator {{NARR_WORDS}}, Brody {{BRODY_WORDS}}, door voices {{DOOR_WORDS}}) |
| **Pace** | {{SPOKEN_WPS}} words/s across all spoken beats. Narrator beats average {{NARR_WPS}} w/s. Door voices run slower on purpose (2.9-3.0 w/s) |
| **Sound-only beats** | {{SILENT}} s (the 3 AM knocks, the two knocks, the closet knock, the freeze stinger) |
| **Beats / shots** | {{BEATS}} beats, {{SHOTS}} shots (see SHOTS.md) |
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

{{VOICE_LINES}}

**Assembly:** lay the voice clips on A1 at their beat starts, cut breaths between sentences down to 0.10-0.20 s, and keep the deliberate "..." pauses. If a line runs a little long or short, move the cut point with the voice and keep the total at 56-59 s. If the full mix runs over 60 s, raise the narrator's speed by 0.05 first, then tighten gaps. Never speed up the door voices: their slowness is the tell.

---

## 2. Timeline (matches beats.json exactly)

Words-per-second figures are computed the same way `tools/make_captions.py` computes them.

{{TIMELINE}}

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
