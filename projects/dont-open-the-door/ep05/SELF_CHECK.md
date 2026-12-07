# Part 5 ("One Second of Dark") self-check, final build

**File:** `final/dont-open-the-door-ep05.mp4`.
- 82.667 s, 1080x1920, 30 fps, 2480 frames.
- Video: H.264 High, yuv420p, bt709, 1.18 Mb/s.
- Audio: AAC LC, 48 kHz stereo, asked at 320 kb/s; the file averages 313 kb/s and the busiest second is 365 kb/s (item 1).
- 15,468,561 bytes (15.47 MB), md5 `082cbe897d0db7da9ca5b9dafb01b999`.

**Sources:**
- Picture: local three.js 3D animation and a local edit, not AI video.
- Voices: Kokoro TTS, run locally. Milo is am_adam x1.09 with no effects. Brody is am_puck x1.15, wall-muffled where he speaks from behind a door. The Guest copies Brody's exact voice through the wall muffle, panned left or right.
- Sound effects and music: synthesized locally, not AI.

**Checks:** `npm run -s video -- dont-open-the-door ep05 qa` gives **30 pass, 4 fail** of 34 (`final/qa-report.md`). The 4 fails are items 1 to 4 below. The rough cut you approved was this cut with the same 4 fails.

**Key:**
- ✅ pass.
- ✅F failed in QA or review, fixed, and re-checked in this build.
- ⚠️ judgement call (see the numbered items).
- — not applicable (no line).

**Shot ids:** S01 to S19, with S13 and S18 split in two (S13a/S13b, S18a/S18b). That is 20 main shots and 1 insert.

## Per-beat table

| Beat # | Line matches script word for word? | Correct speaker on screen? | Action matches script? | Emotion matches? | Audio clean (no gap/click/cut-off)? | Synced (action during its line)? | Character looks the same as bible? | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 (hook, S01, 0.00-1.24) | ✅ L01 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | — | The laundromat where Part 4 ended (your change). Hook: 1.11 s spoken, 3 words. L01 ends 0.100 s before the cut to S02 (at the limit, not under). ⚠️ No knock on frame 1 (item 9). |
| 2 (S02, 1.24-3.58) | ✅ L02 | ✅ V.O. (Milo in the laundromat) | ✅ | ✅ | ✅ | ✅ | ✅ | The label, tally (4) and "6:23 PM" come up on the first cut (frame 37). ✅F "HE'S" was a sub-8-frame caption; the chunks are now HE'S BEHIND / ONE OF OUR / DOORS. |
| 3 (S03, 3.58-7.68) | ✅ L03 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Milo still holds Brody's slide; two looks. ⚠️ Speech recognition 0.92 ("at home" heard as IT HOME; item 6). |
| 4 (S04, 7.68-12.20) | ✅ L04 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Milo walks home without a word. |
| 5 (S05, 12.20-14.40) | — (no line) | — | ✅ | — | ✅ | ✅ | ✅ | 3:00 AM; KNOCK. The knock lands -5 ms from its cue in the MP4. The hum under S01-S04 and the first music bed stop on the cut with 8 ms fades. |
| 6 (S06, 14.40-20.70) | ✅ L06, L06b, L06c | ✅ V.O. + off-screen (the Guest in Brody's voice, left door then right door) | ✅ | ✅ | ✅ | ✅ | ✅ | Milo's head turns to each door on its line. ⚠️ A 6.30 s beat (item 3). ⚠️ "Bro?" heard as BROAD (0.75; item 6). |
| 7 (S07, 20.70-27.79) | ✅ L07, L07b | ✅ V.O. + Milo out loud ("Brody. What sauce?") | ✅ | ✅ | ✅ | ✅ | ⚠️ | ✅F The "MILO NO." pop covered Milo's face in this close-up; it moved to B08. ⚠️ Milo's decal swaps to deadpan mid-shot on L07b (item 8). ⚠️ A 7.09 s beat (item 3). |
| 8 (S08, 27.79-33.30) | ✅ L08, L08b, L08c | ✅ off-screen (two Guest copies, panned left and right; then the real Brody, muffled behind the bathroom door) | ✅ | ✅ | ✅ | ✅ | ⚠️ | "MILO NO." on the cut. Milo looks to each door, then to the bathroom on "mustard". ⚠️ His decal swaps to shocked mid-shot there (item 8). ⚠️ "Ketchup." heard as GETTING CATCH UP (0.00) and L08c at 0.25 (item 6). The bwomp lands at -0 ms. |
| 9 (S09, 33.30-37.41) | ✅ L09 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The Guest reaches and Milo's light holds it. The sting lands on the cut at -0 ms. |
| 10 (S10, 37.41-42.70) | ✅ L10, L10b | ✅ V.O. + Brody on screen ("Bro. They're cold.") | ✅ | ✅ | ✅ | ✅F | ✅F | The bathroom door creaks open (+1 ms). Brody walks out and sits; the thud lands at -2 ms. ✅F The walk, sit and thud moved 0.3 s earlier, so the thud no longer sits on L10b's first word. ✅F The name tag "BRODY – RESCUED. SKILLS: STILL 0" sat in the caption band; it now sits above his head (engine fix). ✅F Brody's decal is his one locked grin. ⚠️ "Bro." heard as BROWN (0.33; item 6). |
| 11 (S11, 42.70-47.73) | ✅ L11 | ✅ V.O. | ⚠️ | ✅ | ✅ | ✅ | ✅ | The light stays on the Guest while Milo and Brody run. ⚠️ They run toward the front door and the cut comes before it opens (item 11). ⚠️ The box-gap check fails here (item 4). |
| 12 (S12, 47.73-50.68) | ✅ L12 | ✅ Brody on screen | ✅ | ✅ | ✅ | ✅ | ✅F | Back at the laundromat, 3:19 AM; a pop at 48.15 s, under "My slide!". ✅F "BRO," was a sub-8-frame caption; the chunks are now MY SLIDE! / BRO, YOU / KEPT MY SLIDE. ✅F Brody's locked grin. ⚠️ A 2.95 s beat (item 3). |
| 13 (S13a, S13b, 50.68-55.53) | ✅ L13 | ✅ V.O. | ⚠️ | ✅ | ✅F | ✅ | ✅ | A 1.2 s wait, then the line. ⚠️ The phone dying is a hard cut to the almost-black S13b (item 10). ✅F The suspense bed was 20.3 dB under L15; at -39.5 it is inside 15-20 dB. |
| 14 (S14, 55.53-59.77) | ✅ L15 | ✅ V.O. | ⚠️ | ✅ | ✅ | ✅ | ✅ | Milo goes to the breaker. ⚠️ The breaker is on the left wall (item 12). The laundromat hum and the suspense bed stop at 59.27 s with 8 ms fades. ⚠️ The fastest beat for the narrator, 4.06 words/s (item 2). |
| 15 (S15, 59.77-61.07) | — (no line) | — | ✅ | — | ✅ | ✅ | ✅ | The breaker CLUNK, then the scripted silence: 1.10 s with the fx and music stems at exactly 0 (the mix at -400 dBFS). ✅F The mix check read a 2-sample rounding error as noise; it now uses exact sample indices (engine fix). |
| 16 (S16, 61.07-65.46) | ✅ L16 | ✅ V.O. | ✅ | ✅ | ✅F | ✅ | ✅F | The peak: slam, lights on, sting (+34 ms). The Guest is frozen with its hand at Brody's face, in a room that is never dark. ✅F The peak was not the loudest moment; it is now -9.6 LUFS momentary vs -10.3 anywhere else (item 13). The label is hidden during the punch-in, as the overlay rule says. ⚠️ L16 has the lowest clarity score in the video, 0.97 (still over the 0.90 target). ⚠️ The box-gap check (item 4). |
| 17 (S17, 65.46-67.55) | ✅ L17 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | All three in frame; the Guest doesn't move (its largest move in a shot is 0.2 px). The calm bed starts. ⚠️ A 2.08 s beat (item 3). |
| 18 (S18a, S18b, 67.55-78.08) | ✅ L18, L18b, L18c | ✅ V.O. + Brody on screen ("Bro. There's three of us.") | ✅ | ✅ | ✅ | ✅ | ✅F | ✅F The rule 5 note covered the tally and readout, and "EVERYONE," overflowed. It now sits mid-screen and starts on "says" (68.57-72.05 s). ✅F The "RULE 5: BROKEN" stamp ran outside the safe zone; it now shrinks to fit (engine fix). The stamp, the thud and the tally 4 -> 5 land on "Broken" (75.56 s). L18 ends 0.40 s before the cut to S18b. ✅F Brody's locked grin. ⚠️ A 10.54 s beat (item 3). ⚠️ The box-gap check (item 4). |
| 19 (CTA, S19, 78.08-82.68) | ✅ L19 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅F | "Like and subscribe to never miss another short." (your change). LIKE + SUBSCRIBE end card for 4.60 s. Freeze from frame 2345 to the last frame (4.50 s), with the ring on the Guest. ✅F The freeze ran 4.2 s; it now starts 0.1 s into the shot. ✅F The label ended before the end; it now runs to the last frame. ⚠️ "Like and" heard as I CAN (0.75; item 6). |

## How each column was checked

**Line:**
- The 25 voice clips are generated from the script lines in `video.yaml`, in order. There are 19 beats (17 with lines; B05 and B15 have none).
- `captions-spell-script` passes: the 94 caption chunks spell all 25 lines exactly, in order.
- Offline speech recognition (local) scored 13 of 25 clean clips at 1.00. Item 6 lists the other 12.

**Speaker:**
- The `one-voice` check passes: Milo is am_adam; the Guest and Brody are am_puck (the Guest copies Brody).
- Each line's speaker in `video.yaml` matches the shot it falls in. I checked this against the cast of each shot and the key-frame sheet (`final/keyframes.jpg`).
- Milo's narration has nobody lip-syncing, because the decals don't move. Brody's three on-screen lines (L10b, L12, L18b) fall in shots where he is in frame.

**Action:**
- I compared each shot's moves with the script by viewing the preview contact sheet and the key-frame sheet. This is a visual check, not a measurement.

**Emotion:**
- Every voice is fixed: one voice, one speed, no emotional delivery (your rule). The `no-whisper` check passes.
- Emotion is carried by body moves and Milo's decal swaps (item 8).

**Audio clean:**
- The mix reported no errors.
- Stem peaks: voice -5.02, fx -4.39, music -14.67 dBFS, all below 0.
- The master limiter takes at most 1.77 dB (the rule is 2 dB or less).
- Each of the 7 hard stops uses an 8 ms fade.
- I can measure but I can't listen: this column is measured, not heard.

**Synced:**
- `sfx-sync` measured on the MP4:
  - door.knock -5 ms
  - bwomp -0 ms
  - sting.horror -0 ms
  - door.creak +1 ms
  - hit.thud -2 ms
  - womp -5 ms
  - Tolerance is ±33 ms.
- `av-sync`: the MP4 and the mix line up at +0 samples at 3.94, 31.21, 61.08 and 74.36 s.
- Actions are placed on line and word marks in `video.yaml`, for example the stamp on `L18c@Broken`.

**Bible look:**
- `locked-decals` passes: Brody and the Guest each keep one decal, with no changes or blinks.
- Milo's swaps are listed in item 8.
- I checked costumes against the bible on the key-frame sheet: Brody's orange beanie, mustard tee with the nugget graphic and red shorts. In S10 he wears only the blue slide, because Milo kept the green one (S01, S03). The wristband is too small to judge on that sheet.

## Five confirmations

1. **Every line and action is in, in order, with nothing added or missing.**
   - All 25 lines in 19 beats, over 20 main shots and 1 insert.
   - The 94 caption chunks spell all 25 lines exactly, in order.
   - The 13 placed sound effects, 4 ambience cues and 5 music beds are all in the cue sheet with no errors.
2. **The audio is smooth, with even volume.**
   - 48 kHz throughout.
   - Per-line loudness is -16.16 to -16.25 LUFS (target -16.2) on every segment except two:
     - the wall-muffled copies L06b/L06c have a first segment at -16.94;
     - L08/L08b are at -16.57.
   - LRA 2.8 LU.
   - Every hard stop and cut uses an 8 ms fade.
3. **The music never cuts abruptly or drowns the voices.**
   - The only stops are the 7 scripted 8 ms stops.
   - The music sits 15.5-19.6 dB under the voice on the 21 lines it plays under (range 15-20).
   - Clarity score (extended SII) is 0.97-1.00 on all 25 lines; the lowest is L16 at 0.97, against a 0.90 target.
4. **The MP4 is -14 LUFS with peaks at or below -1 dBTP.**
   - -14.0 LUFS integrated.
   - True peak -1.50 dBTP.
   - LRA 2.8 LU.
5. **The subtitles match the audio.**
   - 94 chunks; the shortest is 8 frames.
   - Never two at once.
   - 5 pushed late within the limit; every line is captioned.
   - Layout: 9702 boxes on 2480 frames are all inside the safe zone, with no overlaps and clear of faces.

## Items I could not fix, or left as judgement calls

1. **encode (QA fail).**
   - The audio's busiest second is 365 kb/s, against 320 kb/s ±10% (so 352 at most). The file average is 313 kb/s.
   - Why: the native AAC encoder sets an average rate, not a ceiling, so dense seconds go over.
   - Fixing it means changing the engine's export settings for every video. Nothing plays differently.
2. **narrator-pace (QA fail).**
   - 3.18 words/s across 16 narrator lines, against a 2.5-2.9 range. The fastest beat is B14 at 4.06 words/s, against a maximum of 3.
   - Why: these are the approved script's words, and the voice speed is fixed by your rule ("the voices should stay the same").
   - Fixing it means cutting words or slowing Milo's voice for this part only.
3. **beat-length (QA fail).**
   - Beats should be 3-6 s. These are outside that range:
     - B06 6.30 s
     - B07 7.09 s
     - B12 2.95 s
     - B17 2.08 s
     - B18 10.54 s
   - Why: these follow the approved script. B18 holds three lines (the rule, Brody's count, "Broken").
   - Fixing it means re-splitting beats, which moves sync marks and re-renders shots.
4. **threat-gap (QA fail).**
   - The screen bounding boxes of the Guest and Brody overlap, by -821 px at worst (frame 1832, the peak). It fails on frames 1281-1431 (S11), 1832-2025 (S16) and 2170-2479 (S18b, S19).
   - The check compares rectangles, so a monster standing behind someone always "overlaps". In 3D the Guest stands 3.1 units behind Brody.
   - Its reach is set to stop the fingertips 0.9 units from his head's centre. That is a setting, not a measured gap.
   - This is the approved finale staging: it came for his face, and the light holds it there.
   - Fixing it means re-staging four shots so the two never overlap on screen.
5. **Runtime.** 82.7 s, over the ~75 s guide. You approved it at the rough cut, and it passes the 84 s cap set for this part.
6. **Speech-recognition matches under 1.00.** The local recogniser mishears the short words, mostly "Bro". These are the scores (1.00 is a full match):
   - L08 0.00: "Ketchup." heard as GETTING CATCH UP.
   - L08b 0.00: "Ketchup." heard as GETTING CATCH UP.
   - L08c 0.25.
   - L10b 0.33: "Bro" heard as BROWN.
   - L06b 0.75 and L06c 0.75: "Bro?" heard as BROAD.
   - L19 0.75: "Like and" heard as I CAN.
   - L18b 0.80.
   - L10 0.86.
   - L12 0.86.
   - L11 0.93.
   - L03 0.92.

   The clarity scores for all of these are 0.97 or higher, so the recogniser is the weak link, not the mix. You heard these lines in the rough cut and approved it. Fixing it means respelling words for the voice generator and re-rendering those lines.
7. **Engine changes made for this part** (reusable, not one-off). Each is a judgement call, because "never rewrite working engine code" applies:
   - The name tag avoids the caption band.
   - The stamp shrinks to fit inside the safe zone.
   - `locked-decals` skips characters that have no face decal.
   - The mix silence check uses exact sample indices.
   - A new `lights.on` sound effect.

   Each one fixed a real failure in this part. Parts 1-4 were made with the older pipeline in `series/`, so none of them is affected.
8. **Milo's decal swaps mid-shot.** He goes to deadpan in S07 on "Brody. What sauce?" and to shocked in S08 on "mustard".
   - The bible asks for a new expression on a hard cut.
   - Fixing it means splitting S07 and S08 into two shots each. The shot count is already at its maximum of 20, so that would fail the `shots` check.
   - These swaps were in the look and the rough cut you approved.
9. **No knock on frame 1.** The format's hook usually opens on a knock. Part 5 picks up at the laundromat (your change), where there is no door, so the hook opens on "Brody isn't gone." The first knock is at 12.2 s.
10. **The phone dying is a hard cut** to the almost-black S13b, not an on-screen fade. It reads as the light going, but S13b is very dark at phone size.
11. **The run in S11.** The boys run toward the front door, and the cut to the laundromat comes before it opens. The door opening is implied, not shown.
12. **Layout and set choices.**
    - The apartment is a hallway with 5 doors. That's how "behind one of our doors" reads on screen.
    - The breaker is on the laundromat's left wall.
13. **The new `lights.on` sound at the peak** (61.07 s, about 1:01). It's a contactor clunk followed by a fluorescent buzz with two flickers. I added it so the peak is the loudest moment without pushing the limiter past 2 dB. Earlier tries at higher gain drove it to 5.58 dB and clipped the fx stem. I can't listen to it: please check it sounds right.
14. **The thumbnail badge** says "PART 5", not "FINALE". Core rule I asks for a yellow "PART [N]" badge, and nothing on the cover that isn't in the video.
15. **carry.yaml now holds the end-of-series state** (tally 5, rule 5 broken, story complete). This QA run read the Part 4 state (tally 4), which is what Part 5 starts from. If Part 5 is exported again, the export copies the new carry.yaml and the `tally` check will fail (5 vs the video's start of 4). That is expected, not a fault in the video. Fixing it means teaching the check to read the previous part's state, an engine change I have not made.
