# Part 3 Step 6 self-check (final build)

Video: `final/dont-open-the-door-ep03.mp4`, 86.70 s, 1080x1920, 30 fps, 2601 frames, H.264 High yuv420p bt709 (CRF 22, maxrate 9M), AAC LC 48 kHz stereo asked at 320 kb/s (326 kb/s over the continuous bed, 210 kb/s after 'doors', 297 kb/s file average), 93.13 MB.
Picture: local three.js 3D animation and a local edit (not AI video). Voices: Kokoro TTS (local). QA sheet: `final/qa-sheet.jpg`. Before/after of items 1 and 14: `final/items-1-14-before-after.jpg`.
Checks on the final files (re-run after items 1 and 14): `src/export.py` 37 PASS, 0 FAIL, 0 MISS, 6 INFO; `check_picture.py` 44 PASS, 0 FAIL, 9 INFO (it now FAILS on any HUD box over a tracked hand part); `check_sound.py` 15/15 PASS on the mix (with speech recognition) and 17/17 PASS on the MP4; `src/sound_listen.py` (every scripted stop 8.00 ms, no clicks at the 34 cuts); `src/qa_review.py` (0 one-frame glitches). The step-6 monster probes (`src/qa_probes/`, all 33 shots) find no 3D contact anywhere.
**Items 1 and 14 are fixed** with the creator's decisions ("Tuck his elbow in", "Move them clear"). S19a/b/c were re-rendered with Brody's right arm tucked in (Brody only; the monster, `lib/ep03-guest-pose.js`, the light, camera and lenses unchanged), the HUD was moved in the edit, and the picture, the export and the cover were rebuilt. The voices, their timing and mix.wav are unchanged (md5 1cfbd58c…).
md5s: final MP4 0b8f758c… (was 625c684d…), preview 0f0626a0… (was e7ce2201…), mix.wav 1cfbd58c… (unchanged), picture master e0668241… (was 178d6fa7…). The step-5 evidence for items 1 and 14 is in the before/after sheet; the per-frame review sheets in `final/qa-review/` show the fixed build.

Key: ✅ pass · ✅F failed the first check, fixed and re-checked in this build (items 1 and 14: fixed with the creator's decision) · ⚠️ judgement call or conflict (see the end) · ❌ fails and is not fixed · — not applicable (no line, or nobody on screen)

| Beat # | Line matches script word for word? | Correct speaker on screen? | Action matches script? | Emotion matches? | Audio clean (no gap/click/cut-off)? | Synced (action during its line)? | Character looks the same as bible? | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | ✅ | ✅ Brody (his hand in S01, his shoulder in S02a) | ✅ | ✅ | ✅ | ✅ | ✅ | the latch is in the first 10 ms (peak -4.0 dBFS); the curl f18-f27 is in the dark; ⚠️ 'Milo?' heard as MY LORD (item 9); ⚠️ S02a's on-screen depth overlap (item 2) |
| 2 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | the top label and the tally start on the cut to S03 (f58); the cut on 'It's' sits 12 ms before the word (item 12) |
| 3 | ✅ | ✅ Brody | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ 'Bro.' heard as AND BROWN (item 9); ⚠️ S02b's depth overlap (item 2); ⚠️ a 2.37 s friend beat |
| 4 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ a 2.74 s narrator beat (item 5); the creep in the dark; ✅F the HUD moved clear of its creeping hand in S05a (label 12 px, clock 60, tally 80; item 14) |
| 5 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | the clock pulses on 'six'; ⚠️ 'Sunrise' heard as SUNRISES in the mix only (the clean clip 1.00; item 9) |
| 6 | — | — (no words) | ✅ | ✅ | ✅ | ✅ | ✅ | RRRIP. sound caption f554-568; ⚠️ S07's depth overlap, Milo past its fingers (3D 0.156 apart; item 2); ✅F the HUD off in S07 (no clear spot; the clock too, see item 14) and moved clear in S05b (label off, clock 16 px, tally 19) |
| 7 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | the dawn cut f601: the drone and pulse stop with 8.00 ms fades; the monster is frozen from this frame |
| 8 | ✅ | ✅ Brody | ✅ | ✅ | ✅ | ✅ | ✅ | the 120% snap punch-in on 'small' (f759); ⚠️ 'Your jacket's too small.' runs 309 ms past that cut (item 7); ⚠️ 'Bro.' heard as AND BROWN; ✅F the clock moved clear of its forearm in S09b (40 px; found once the forearm was tracked, item 14) |
| 9 | ✅ | ✅ V.O. | ✅ | — | ✅ | ✅ | ✅ | rule strip 3 from the beat's start to B10's end; ⚠️ a 2.71 s narrator beat (item 5); ⚠️ 'peephole' heard as PEEP HOLE |
| 10 | ✅ | ✅ Brody | ✅ | ✅ | ✅ | ✅ | ✅ | name tag on his tracked head (0.5 px max drift); ⚠️ PEEP HOLE (0.75); ⚠️ S11's depth overlap (item 2) |
| 11 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | the blink f1038 (S12's POV lid, 6 frames); ⚠️ the faint bed: music 35.4 and 38.1 dB under (item 11) |
| 12 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | the stamp on 'back' (f1089), 'land' on its measured contact frame (-6 ms); ⚠️ S13 is 6.30 s (item 6); ⚠️ S13's depth overlap, kept by the creator (item 2); ✅F the top label off in S13 (its one clear spot is the tally's) and the tally moved to (531, 461), 127 px clear (item 14) |
| 13 | ✅ | ✅ V.O. + Brody (on his back, S13) | ✅ | ✅ | ✅ | ✅ | ✅ | hands clamp on 'Silence', down on 'Then'; the blink f1286 on 'anywhere'; 'FIND HIM' pops 1 frame late (item 10); ✅F the top label off in S13 (item 14) |
| 14 | ✅ | ✅ V.O. + Brody (on the couch, S14) | ✅ | ✅ | ✅ | ✅ | ✅ | the scripted asleep decals (Brody's grin unchanged), the jolt on 'sunset' (the whirr stops in 8.00 ms); ⚠️ a 9.57 s beat (item 5); ⚠️ S14 is 5.67 s (item 6); ⚠️ 'Bro.' AND BROWN; ✅F the HUD moved clear of its hand in S05d (label 14 px, clock 41, tally 64; item 14) |
| 15 | ✅ | ✅ V.O. + Brody (the dive, S18) | ✅ | ✅ | ✅ | ✅ | ✅ | the music stops dead at the black f1904 (8.00 ms); CREEEAK. f1904-1918; ⚠️ an 11.05 s beat (item 5); ⚠️ S16a/S16b depth overlaps (item 2); 'Catch!' ends 127 ms before f1833 (the closest); ✅F the HUD moved clear of its hand in S15 (label 44 px, clock 393, tally 14) and S05c (as S05d; item 14) |
| 16 | ✅ | ✅ V.O. | ✅ | — | ✅ (scripted silence) | ✅ | — | 1.150 s of digital silence from 'doors' to the CLACK in the mix (1.132 s in the MP4); the clock flips to 5:59 PM on the click |
| 17 | ✅ | ✅ V.O. | ✅F | ✅ | ✅ | ✅ | ✅ | ✅F Brody's right arm tucked in: 0.341 clear of its blazer in 3D, side by side on screen >= 23.2 px in S19a and 65.8 px in S19b (item 1); ⚠️ the peak at 78.7% (item 3); ⚠️ a 0.523 s hold after the peak (item 4); ⚠️ an 8.99 s beat (item 5); ⚠️ S19b is 5.13 s (item 6); ⚠️ 'hand' heard as HANDS on the clean clip (the mix hears it) |
| 18 | ✅ | ✅ Milo out loud (S20, then off frame left of S19) + Brody (S19c) | ✅F | ✅ | ✅ | ✅ | ✅ | ✅F item 1 (S19c: 0.326 clear in 3D; >= 20.8 px side by side until his turn brings his tucked arm in front of its blazer's lower edge, f2434 on); S20 has no Brody and is unchanged; '(OUT LOUD)' tag on Milo's lines; ⚠️ Brody's lines are not muffled by his hands (item 7) |
| 19 | ✅ | ✅ V.O. | ✅F | ✅ | ✅ | ✅ | ✅ | ✅F the freeze holds S19c's fixed last frame: his arm in front of its blazer, 0.326 clear in 3D, hands over his mouth, the circle unchanged (item 1); ⚠️ freeze punch-in 1.13x (item 8); ⚠️ the CTA over silence (item 11); 'his door.' ends 0.428 s before the loop |

How each column was checked:
- **Line:**
  - The 44 voice clips are generated from the script lines in order (172 words, 19 beats). The manifest text is the script word for word.
  - The respellings go only to the voice generator (phonemes for B10 s1, B13 s2, B14 s2, B14 s5 and B19 s1; the throwaway lead 'Here,' cut off B15 s4 'Catch!'). The script and the captions keep the words.
  - `check_picture.py` confirms that the 85 spoken caption chunks spell the script.
  - Offline speech recognition (sherpa-onnx, local) scored 37 of the 44 clean clips at 1.00; item 9 lists the other 7. In the mix it scored the same as the clean clip on 42 lines, better on B17's last line (1.00 against 0.88), and worse on B05's first (0.50 against 1.00).
  - Every line's clarity score (extended SII) in the mix is at least 0.966 (B14 'Up all night.'). None is under the 0.90 target.
- **Speaker:** each line's speaker in the manifest was compared with the picture at its words' frames. Brody's lines all play over a shot that shows him (B01: his hand and shoulder; B13: S13; B14: S14; B15: S18; B18: S19c). Milo's 'Brody.' plays over S20; 'Don't turn around.' starts on the cut to S19c, where he is off frame left behind the flashlight, as scripted. He has no lip-sync, by design: the mouth decals never move.
- **Picture columns (action, emotion, character):**
  - I compared every 4th frame of the final MP4 at phone size (135x240, 14 sheets in `final/qa-review/`) with BEAT_SHEET.md and the character bible. I also compared one frame per beat (`final/qa-sheet.jpg`) and one per timeline segment (`final/qa-review/keyframes-per-segment.jpg`).
  - What I checked: Brody's orange wristband on his right wrist, the beanie, the slides, Milo's hoodie and hair, the blazer, the peephole, the set states, and the clock.
  - A scan of all 2601 frames for one-frame glitches (a frame unlike both of its neighbours while they agree with each other) found 0.
  - I compared the final MP4 with the picture master frame by frame at 270x480:
    - median mean absolute difference 0.856, max 1.332 (f1403)
    - worst PSNR 42.95 dB (f1403), median 46.61 dB
    - none of the 574 moving frames (master motion over 2.0 of 255 to both neighbours) is closer to a neighbour than to its own frame; the smallest margin is 0.77 (f5)
  - `export.py`: every segment matches the step-4 preview at shift 0, and both sides of every cut land on their own frames.
  - The `src/qa_probes/` probes ran on the scene modules that rendered the clips (built in node, no rendering), on every frame and every motion-blur sub-frame:
    - **frozen:** on every lit frame (f601-f1903 at Milo's door, f1934-f2600 at Brody's), every monster mesh keeps the same world matrix (rounded to 1e-5). 0 meshes moved. The only changes are in visibility:
      - the S10b blink lid, f1286-f1291
      - a peephole mesh that is off from S05d on, for the dusk look
      - S11's cuff band, which comes on at f917 behind Brody, mid-hop; I looked at f915-f918 and the switch does not show
    - **no-touch:** the 2D silhouette gap (`silgap.mjs`, px at 1080x1920) and a 3D box-overlap and penetration test (`contact3d.mjs`) between the monster and each boy, re-run on all 33 shots after item 1: no shot has 3D contact (`final/qa-review/monster_probes.json`, `contact3d_all_shots`). Item 1 has the S19 numbers; item 2 has the depth overlaps.
    - **feet:** posed by `lib/ep03-guest-pose.js` on every frame. The pose module is unchanged since d235122 (item 1 changed Brody only).
    - All three probes were re-run over every shot on the final scene modules; frozen (0 meshes moved) and feet give the same numbers as before item 1.
  - Face decals, searched in every scene file (H2):
    - Brody keeps his locked grin. The only swap is S14's scripted asleep decal (eyes closed, the grin unchanged), on from the drop and off on the jolt.
    - Milo uses his scared decal, plus S14's tired and closed-eye decals.
- **Emotion:** "—" means nobody is on screen, or only the monster is (B09's peephole close-up, B16's empty doorway). Per the creator's direction, every voice stays the same throughout:
  - Narrator and Milo: am_adam at 1.09, no effects. Brody: am_puck at 1.15, with his fixed highpass=f=120,treble=g=3 on every line.
  - Gain is 0 dB on all 44 lines. There is no whisper, pitch, muffle or emotion processing.
  - The emotion comes from the body cues and the pauses.
- **Audio:**
  - `check_sound.py` checked 96 sound edges for clicks; the largest jump is +1.5 dB.
  - The four scripted stops each fade over a measured 8.00 ms (`sound_listen.py`):
    - the dawn music cut at 20.033 s
    - the whirr at 47.920 s
    - the black's music cut at 63.467 s
    - the room tone on 'doors' at 67.117 s
  - There are no clicks at the 34 picture cuts. The largest HF jump without a cue starting there is +3.4 dB.
  - The spectrogram of the last 10 s shows no click lines (`final/qa-sheet.jpg`).
  - No line ends less than 0.1 s before a cut. One line runs across a cut, by design (item 7).
  - The B16 silence is under -90 dBFS for 1.150 s in the mix and 1.132 s in the MP4 (measured in `qa_sheet.py`). It is exact digital zero for 1.1497 s.
  - The file ends on digital silence (last sample -240 dBFS). The loop seam steps by 0.0.
- **Synced:**
  - All 97 events: the cues sit on their events (worst placement 0.0 ms), and the 34 onsets are found in the effects stem within 10 ms.
  - In the MP4's audio, all 68 sound events land at -1 to 0 frames from their picture frame (worst drift 15 ms). 'land' is on its measured contact frame (-6 ms).
  - The 31 voice-word events line up with the voice track at lag 0, and so do 6 spot checks. The whole file lines up with the mix at lag 0 (residual 36.2 dB).
  - The 20 edit-only events are drawn on their frames (`check_picture.py`).

## Confirmations

- [x] **Every scripted line and action is in the video, in order. Nothing added, nothing missing.**
  - All 19 beats, 44 voice lines (172 words: narrator 134, Brody 34, Milo out loud 4), 97 sync events and 35 timeline segments (33 clips, BLACK, FREEZE; 34 cuts) are in, in script order.
  - Every clip's frame count equals its segment's (2423 rendered frames plus 30 BLACK and 148 FREEZE: 2601).
  - The captions have 85 spoken chunks plus 2 sound captions (RRRIP., CREEEAK.).
- [x] **Audio plays smoothly from start to finish, with even volume and no jumps.**
  - Every voice clip is 48 kHz, 24-bit (all 44 checked).
  - Clip loudness is -16.208 to -16.190 LUFS by the pipeline's measure (0.018 dB spread). My own re-measure (each clip looped to at least 4 s, ffmpeg ebur128, as played on the stereo bus) gives -16.2 to -15.9 LUFS (0.3 dB spread).
  - The mix's LRA is 3.0 LU (item 8).
  - Music changes only at the two scripted hard cuts (dawn, the black), each with an 8.00 ms fade, and is exact digital zero from the black to the end. Every other cue edge is click-free (+1.5 dB worst).
- [x] **Music never cuts abruptly and never drowns out voices.**
  - The only music stops are the two scripted hard cuts (20.033 s and 63.467 s), measured at 8.00 ms (the creator asks for 5-10 ms).
  - Music sits 15.5-19.7 dB under the voice on the 32 lines with a normal bed. B11's two lines sit over the listed faint bed, at 35.4 and 38.1 dB under. Lines 35-44 (B16-B19) have no music, as scripted.
  - The lowest SII is 0.966; no line is under 0.90 and no voice is masked.
- [x] **Final loudness is -14 LUFS, with peaks at or below -1 dBTP.**
  - The MP4 measures -14.0 LUFS (loudnorm -14.06), -1.7 dBTP (loudnorm -1.73; at or under -1.0, and the brief's -1.5) and LRA 3.0 LU.
  - mix.wav measures -14.0 LUFS (loudnorm -14.05) and -1.8 dBTP.
- [x] **Subtitles match the audio.**
  - There are 85 spoken chunks and 2 sound captions, and never two captions on screen at once.
  - 84 chunks pop on their first word's frame and none pops early. One pops 1 frame late (item 10).
  - Each caption stays up for at least 8 frames (the shortest is B09's 'THROUGH', at exactly 8).
  - All 87 captions were seen on screen with their colour and stroke. Spoken captions are off on the freeze, except the CTA's under the card.

## Items I could not fix, or left as judgement calls

1. **FIXED (the creator's decision, "Tuck his elbow in"): B17-B19, S19 and the freeze no longer have the monster touching Brody.**
   - The step-5 state (kept for the record): on every frame and sub-frame of S19a (f2048-2163), S19b (f2164-2317) and S19c (f2353-2452) Brody's right arm sat inside the monster's blazer, 304 of the arm's vertices up to 0.352 units deep (`src/qa_probes/contact3d.mjs`); on screen his yellow elbow sank into its dark torso for 364 frames (S19a, S19c, the freeze; gap -122 / -120 px).
   - The change (Brody only, `tools/storyboard/scenes/ep03/S19.js`, `TUCK_R` and `brodyTuckR`): his right arm is tucked in against his chest. Its shoulder pivot moves 0.9 in toward his middle and 0.7 down, the arm is re-aimed at the same hand point over his mouth (its length kept), the hand point is nudged 0.1 toward the lens and 0.1 up so the hand block covers his mouth at the freeze (at 0 up, the top of his grin showed as his head turns), and its twist (-1.185 rad) keeps the hand block square to the lens. His left arm, head, beanie, shadow, position, the hands-over-mouth read, the light, the camera, the lenses and the whole monster (`lib/ep03-guest-pose.js` untouched) are unchanged.
   - Re-rendered: S19a 116, S19b 154 and S19c 100 frames (S19c's turn at 3 motion-blur sub-frames, as before), the four S19 stills, the S19a/b/c key-frame sheets and `storyboard/frames.json`; then `preview.py` (all checks passed; FREEZE vs S19c f99 0.421), the tracks, the edit, the export, every check and the cover.
   - **(a) 3D, `contact3d.mjs` over every frame and sub-frame of all 33 shots: no contact anywhere.** Brody's part clearances to the nearest monster mesh (`monster_probes.json`, `brody_part_clearance_3d_units`):

     | Shot | His right arm (to its blazer) | His torso | His head (to its fingers) |
     |---|---|---|---|
     | S19a | 0.341 | 0.375 | 0.269 |
     | S19b | 0.341 | 0.375 | 0.269 |
     | S19c | 0.326 (f2449) | 0.366 | 0.161 (f2449) |

     No vertex of his right arm is inside its blazer on f2131, f2310, f2444 or f2452 (`s19px`; step 5: 304, 304, 644, 602).
   - **(b) On screen (`silgap.mjs`, 1080x1920), where the two silhouettes are side by side the gap holds:** S19a at least 23.2 px (f2088), S19b 65.8 px, S19c local f0-79 at least 23.2 px and 20.8 px on f2433.
     - From f2434 Brody's turn brings his tucked arm across the lower edge of its blazer, IN FRONT of it in depth: 13.5 px on f2434 and 6.0 px on f2435 as the edges cross, then an overlap from f2436 (-1.1 px) to -42.4 px on f2449-f2452 and the freeze. His arm is nearer the lens and 0.326 units clear of its blazer in 3D there.
     - S19c's torso/torso screen gap (17.4 px on f2449) is the step-5 figure and is now inside that depth overlap.
   - **(c) Its fingers and his head:** its fingertips stay 52.7 px (S19a) and 33.2 px (S19c) clear of his head on screen (0.269 and 0.161 in 3D). At the freeze his head shadow is 20 px from the lit fingertip in the source frame, and the freeze circle is unchanged (centre (859.0, 343.3), punch 1.13x, the fingertips, the shadow edge and the circle above the end card). Stills: S19.png fingertip gap 48.1 px, S19-close.png 112.8, S19-b18.png 37.4, S19-end.png 24.8.
   - **(d) Continuity:** S19a, S19b and S19c share the tucked arm (the same `TUCK_R` in every S19 shot), so the arm does not change across the S19a→b and S20→S19c cuts; the FREEZE holds S19c's fixed last frame. S20 has no Brody and is unchanged. preview.py's cut and still checks pass (S19a f30 vs S19c f0: 1.14).
   - Frozen: 0 monster meshes moved on any lit frame. Feet: unchanged (Milo's door -0.538 to +0.249, Brody's -0.503 to +0.242).
   - Evidence: `final/items-1-14-before-after.jpg` (left: S19a f2131, S19c f2452 and the freeze f2600, step 5 against this build, with 1:1 crops) and `final/qa-sheet.jpg` (the per-frame crops, with the probe's arm box in green).
   - The cover was re-made from the re-rendered freeze plate: his elbow is clear in 3D, and his hands cover his mouth (POST.md, section 4). On screen his tucked arm sits in front of the lower edge of its blazer, as at the freeze (item 2).
2. **On-screen depth overlaps with a clear 3D gap: S02a, S02b, S07, S11, S13, S16a, S16b, and (since item 1) the end of S19c and the freeze.**
   - Under the 20 px silhouette measure (`silgap.mjs`), these shots overlap on screen, because one figure passes in front of the other:

     | Shot | Who | Screen overlap | Smallest 3D gap |
     |---|---|---|---|
     | S02a | Brody | -17 px | 0.750 |
     | S02b | Brody | -268 px | 1.727 |
     | S07 | Milo | -291 px | 0.156 (its fingers / his head, f415) |
     | S11 | Brody | -392 px | 0.28 (nearest vertices; its skull and his head boxes overlap only at their empty corners, and no vertex of either is inside the other) |
     | S13 | Brody | -154 px | 0.528 |
     | S16a | Milo | -472 px | 0.986 |
     | S16b | Milo | -494 px | 0.736 |
     | S19c f2436-2452 + the freeze | Brody (his tucked right arm in front of the lower edge of its blazer as he turns) | -42 px | 0.326 |

   - The creator kept S13's overlap at the rough cut. The others are the same kind.
   - Everywhere a hand comes near a boy without passing in front of him, the gap holds: S04 226 px, S05b 132, S08a 110, S09a 82, S15 26, S17 122, S18 55, S19a 23, S19b 66 (S19c 20.8 px before his turn; item 1).
   - Re-staging seven approved shots would be the cost of a literal 20 px everywhere.
3. **Runtime and the peak's position.**
   - 86.70 s, against the ~75 s cap. The creator approved this for story v3's extra dialogue, and the bible records it.
   - The A1 house format is 56-59 s.
   - 'doors' ends at 67.117 s = 77.4% (A2: about 83%). The scare peak, f2048 = 68.267 s, is at 78.7% (A2: about 85%). The freeze, f2453, is at 94.3% (A2: about 92%).
   - The approved v3 lines after the peak (B17's five, B18's four) set these. Moving the peak means cutting approved lines.
4. **B17's hold after the peak is 0.523 s** (the CLACK at 68.267 s, 'This' at 68.790 s). The creator approved this for story v3.1 when B17's new first line went in; v3's hold was 0.95 s. The house pacing asks for a hold after each scare. The breath stays held on screen for the first 18 frames (C3).
5. **Narrator beats outside 3-6 s:** B04 2.74 s, B09 2.71 s, B14 9.57 s (six lines, two of them Brody's), B15 11.05 s (the seven-part scramble, five lines) and B17 8.99 s (five lines).
   - Brody's B01 (1.94 s) and B03 (2.37 s) are short friend beats.
   - These are the approved v3 beat sheet's times, measured from the fixed-speed voices. Changing them means changing approved lines or the creator's one-speed rule.
6. **Three shots run over C2's 4.5 s: S13 6.30 s, S14 5.67 s, S19b 5.13 s.** Each has a visible change near 60% (measured as mean |luma| change from the shot's first frame, 135x240):
   - **S13:** the fall and the stamp (18.7 at local f16), the hands clamping on 'Silence' at f108, which is 57% (22.8), and the hands coming down on 'Then' at f150 (21.6).
   - **S14:** the time-lapse light and the drop (21.5 at f22), the jolt on 'sunset' at f63, 37% (48.1), and Brody's nod on 'Bro.' at f102, 60%.
   - **S19b:** the second push from local f80 (52%) to f150. Its change rises from 2.3 at f45 to 9.9 at f84 and 28.0 at f153 (re-measured on the item-1 render). Nothing else moves, because it is lit.
   - The lengths come from the approved v3 timeline: the shots hold the new dialogue. Splitting them would add cuts to approved picture.
7. **Voices held constant (the creator's rule), and one line across a cut.**
   - Brody's B18 'Why?' and 'What's behind me?' are spoken through his hands but are not muffled. Every voice keeps one model, speed, level and treatment.
   - B08 'Your jacket's too small.' runs 309 ms past the f759 snap punch-in on 'small' (S09a→S09b). The punch-in lands on the word's onset (0 ms), as scripted; the creator approved it.
   - No line ends less than 0.1 s before a cut. The five closest:
     - 'Catch!' 127 ms (f1833)
     - 'The flashlight has no batteries.' 159 ms (f1724)
     - 'Still no power.' 181 ms (f1659)
     - 'It found him anyway.' 219 ms (f2164)
     - 'Too late.' 235 ms (f1904)
8. **Encode, limiter and loudness-range numbers that miss Part E / G:**
   - **Video:** CRF 22, maxrate 9M, bufsize 18M, instead of Part G's CRF 20 / 11M / 22M. At G's settings this cut encodes to 114.0 MB, over the 95 MB commit limit (the render's film grain takes the bits).
     - CRF 22 / 9M gives 93.13 MB, and its mean SSIM against the master is 0.88313, against 0.88341 for G's 114 MB encode (`export.py`, the encode choice).
     - Keeping G's settings would mean storing the file outside git.
   - **Master limiter:** at most 2.90 dB of gain reduction (E3 aims for at most 2 dB), on the CLACK at 68.285 s, measured from the stems against mix.wav in 5 ms blocks.
     - Over 0.5 dB for 0.99 s of the file, and over 2 dB for 0.125 s. Master gain is +3.1 dB, and the peak before the limiter is +1.10 dBFS.
     - On the voices: at most 1.24 dB, and 26 of 44 lines move by more than 0.1 dB RMS (worst -0.35 dB, `sound_listen.py`).
     - Less limiting would mean a quieter CLACK, whose lead as the loudest sound is already small: +0.2 dBTP, +0.9 dB short-term.
   - **WAV ceiling:** -2.0 dBTP, and -1.8 dBTP around the CLACK, instead of E3's -1.5. This keeps the AAC at or under the brief's -1.5 dBTP (it measures -1.7).
   - **LRA:** 3.0 LU (E3 aims for about 1.5). The voices are untouched (the creator's rule), the music stops dead at the black, and B16-B19 are voices over digital silence. Reaching 1.5 LU would mean compressing the voices or the mix.
   - **Per-line limiter (D3, -5 dBTP):** 0.85-18.5 dB. The large values are on Brody's short lines, a fixed property of his treble-lifted voice. There is no D3 target, and the creator approved these clips.
   - **Freeze punch-in:** 1.13x, not C5's 120%. That is the most S19c's framing allows while the circle, his face and the fingers stay above the end card (y 715) and below the top band. 120% would need S19 re-framed.
   - **AAC bitrate:** asked at 320 kb/s, it measures 326 kb/s over 0-67 s, 210 kb/s over the digital silence after 'doors', and 297 kb/s on average. Nothing to fix.
9. **Speech recognition misses on 7 of the 44 clean clips:**
   - B01 'Milo?' heard as MY LORD (0.00)
   - B03, B08 and B14 'Bro.' heard as AND BROWN (0.00)
   - B09 'peephole' heard as PEEP HOLE (0.86)
   - B10 'peephole' heard as PEEP HOLE (0.75)
   - B17 'hand' heard as HANDS (0.88; the mix hears it, 1.00)
   - The mix adds one: B05 'Sunrise' heard as SUNRISES (0.50); the clean clip scores 1.00.
   - B01, B03/B08/B14 and B17 are on `src/voices.py`'s UNRESOLVED list, after 4-13 respelling and phoneme tries each. B10 is a TTS_FIX entry. PEEP HOLE is the same word split in two.
   - Every one of these lines has an SII of 0.997-1.000 in the mix. Fixing them means changing an approved voice or approved words.
10. **B13: 'FIND HIM' pops 1 frame (33 ms) late.** The chunk before it needs its 8-frame minimum (F4 step 3), and the script's chunks can't change.
11. **Music choices from the approved sheet:**
    - B11 plays over the listed faint bed (35.4 and 38.1 dB under; the house band is 15-20).
    - The CTA (B19) plays over silence after the stinger, with no 60 BPM heartbeat (E2). This follows the creator's Part 2 decision and the approved v3 sheet ("Stinger only").
    - The stinger is the creator-approved rough-cut mix: peak -7.0 dBFS before the master, true peak -3.9 against the CLACK's -1.8.
12. **Five clips start a few ms before the cut they follow, with the speech after the cut:**
    - B02 s2: first word 12 ms after f101
    - B05 s2: 19 ms after f366
    - B13 s3: 1 ms after f1262
    - B14 s6: 1 ms after f1545
    - B18 s2: 13 ms after f2353
    - Only each clip's 15 ms lead-in plays before the cut. These are the scripted cuts on a word.
13. **Feet on the threshold (the creator's rule): kept, with a note.**
    - The root sits on the threshold centre (w -0.175, half the wall's 0.35 depth). The foot boxes never change within a door.
    - The soles span w -0.538 to +0.249 at Milo's door and -0.503 to +0.242 at Brody's: the 0.79-long feet are longer than the wall is deep.
    - So the toes reach 0.25 past the wall face, but stay 0.04 behind the door casing's front (+0.29). If "past the threshold" means past the wall face rather than past the casing, this is a miss of 0.25 units; changing it means re-solving the approved frozen pose in `lib/ep03-guest-pose.js`.

14. **FIXED (the creator's decision, "Move them clear"): the HUD (top label, corner tally, clock) no longer sits on the monster's hand anywhere.**
   - The step-5 state (kept for the record): the creator's rough-cut change 1 had taken the HUD off its fingers in S19 and the freeze only. The same overlap was in seven other shots: S13 f1073-1261 (the label across its raised hand, up to 230 x 38 px), S07 f406-453 (label, tally and clock during the sprint), and S05a, S05b, S05d, S15 and S05c as the hand creeps in from the top.
   - Tracking: `src/track_page.js` / `src/track.js` now track every hand part of the monster (each finger segment, the palm and, new, the forearm) in every shot, and `edit/tracks.json` carries them per frame. The forearm tracking found one more shot, S09b (the punch), where the clock sat on its forearm.
   - The change is edit-only (`src/edit.py`: `LABEL_SEG`, `CLOCK_XY_SEG`, `TALLY_XY_SEG` and the `*_OFF_SEG` sets): one steady spot per shot, at least 12 px clear of every hand part on every frame, inside the safe zone, with its ink bottom at or above y 1125 (30 px over the caption band), and clear of the boys' heads. No 3D re-render was needed for this item.

     | Shot | Top label | Clock | Tally |
     |---|---|---|---|
     | S05a (B04) | centred, 38 px, under the creep (ink y 1016-1054): 12 px clear | (84, 1092): 60 px | (920, 1092): 80 px |
     | S07 (B06, the sprint, 1.6 s) | off | off | off |
     | S05b (B06) | off | (84, 560): 16 px | (920, 883): 19 px |
     | S09b (B08) | centred, 38 px (ink y 904-942): 30 px | (84, 990): 40 px | (920, 990): 238 px |
     | S13 (B12-B13) | off | the corner, unchanged: 275 px | (531, 461): 127 px; the stamp flies there |
     | S05d (B14), S05c (B15) | left, 32 px (ink y 936-970): 14 px | the corner, unchanged: 41 px | (432, 1005): 64 px |
     | S15 (B15) | left, 36 px: 44 px | (84, 414), unchanged: 393 px | (920, 428): 14 px |

   - Where it is off, and why (re-measured by the independent check over every frame of each shot, with its hand parts at a 12 px margin and the head boxes at 0):
     - S07 (the sprint, 1.6 s): its arm and hand plus Milo's head box (which sweeps x -317 to 753, y 356-1522 as he runs) leave at most a 167 px strip at the right edge (x 753-920). The clock needs 250 px, the label more. So the label, the tally AND the clock are off for that one shot and come back on the cut. The clock going off goes beyond "move them clear" for the label and tally; it is flagged here for the creator.
     - S05b: no spot fits the 38 px label (the widest clear run is 497 px; it needs 624). A 32 px label (526 px wide, the size used in S05d/S05c) would fit only in a 34 px strip at y 1091-1125, between Brody's head box and the HUD floor (y 1125), across his chest, with nothing to spare. It is left off.
     - S13: one spot fits the 38 px label (x 80-704, y 419-457, right under its head box; the clear run is x 80-771), but the tally sits there. With the label there, the tally (with its 1.3x pop) has no clear spot on the stamp's current flight path; it would fit only just below, at the left edge (y 467-546), if the stamp's flight were re-aimed there too. The label is left off; bringing it back means moving the tally and the stamp's flight and re-running the edit (the creator's call).
     - Evidence: `final/qa-review/independent-check/item14-label-spots-s13-s05b.jpg`.
   - The check: `check_picture.py` now FAILS on any HUD box (clock, label, tally) over any tracked hand part on any frame of any shot. Result: 1676 frames with its hand parts on screen, none touched; every item-14 shot at least 12 px clear on every frame (the table above), every moved box above the caption band (lowest ink bottom y 1120) and inside the safe zone.
   - Notes from the same check (INFO, not failures):
     - The smallest gap to a boy's head box or its peephole: the S13 tally 11 px from Brody's head box, the S15 clock 21 px (unchanged) and the S15 label 35 px from its peephole.
     - Over its own dark head box (not its face): the S15 label (-131 px, the label moved left into the dark top left; its peephole stays 35 px under the ink), and, as before this step, the clock in S05d/S05c (-101/-103) and S15 (-118).
   - Captions over a tracked hand part (reported, not moved, as asked): B03 'YOU GOT TALL.' in S02b f191-215 (25 frames); B10 'THAT'S NOT' f871-883, 'A PEEPHOLE.' f884-904 and 'THAT'S A FACE.' f912-916 in S11; B15 'THE FLASHLIGHT' f1669-1686 and 'BATTERIES' f1702-1723 in S16a.
   - Evidence: `final/items-1-14-before-after.jpg` (right: S13 f1150, S05a f290 and S07 f430, step 5 against this build) and `final/qa-sheet.jpg` (call 11).

### Deviations from VIDEO_RULES and who approved them

| Deviation | Measured | Why | Approved by |
|---|---|---|---|
| Runtime over the ~75 s cap (A1 56-59 s) | 86.70 s | story v3's extra dialogue | the creator (story v3; recorded in the bible) |
| Peak / reveal / freeze positions (A2) | 78.7% / 77.4% / 94.3% | v3's lines after the peak | the creator (story v3) |
| B17's hold after the peak | 0.523 s | v3.1's new first line | the creator (v3.1) |
| Narrator beats outside 3-6 s | B04 2.74, B09 2.71, B14 9.57, B15 11.05, B17 8.99 s | fixed-speed voices, approved lines | the creator (v3 beat sheet) |
| Shots over 4.5 s (C2) | S13 6.30, S14 5.67, S19b 5.13 s | the shots hold the v3 dialogue; each has a change near 60% | the creator (v3 timeline; S13 kept at the rough cut) |
| S13 depth overlap (20 px rule) | -154 px on screen, 0.528 in 3D | Brody falls in front of its legs | the creator (rough cut) |
| Other depth overlaps (20 px rule) | item 2 (now incl. S19c's end and the freeze: -42 px, 0.326 in 3D) | one figure in front of the other, no 3D contact | not yet: the same kind as S13, for the creator to confirm |
| Brody's B18 lines unmuffled | the same voice and treatment as every line | one voice, one level, no muffle | the creator's standing rule |
| B08 line across the f759 punch-in | 309 ms | the punch-in lands on 'small' | the creator (rough cut) |
| Encode CRF 22 / 9M (Part G CRF 20 / 11M) | 93.13 MB, SSIM 0.88313 | the 95 MB commit limit | my call, measured (`export.py`); for the creator to confirm |
| Master limiter (E3 <= 2 dB) | 2.90 dB, on the CLACK | keeps the CLACK the loudest | my call, measured |
| WAV ceiling (E3 -1.5 dBTP) | -1.8 / -2.0 dBTP | keeps the AAC at or under -1.5 dBTP | my call, measured |
| LRA (E3 ~1.5 LU) | 3.0 LU | untouched voices, silences | the creator's no-processing rule |
| Freeze punch-in (C5 120%) | 1.13x | the framing above the card | the creator (rough cut, the freeze circle) |
| CTA over silence (E2 heartbeat) | the music stem is exact zero after f1904 | the approved sheet, as in Part 2 | the creator (Part 2's decision; the v3 sheet) |
| HUD over its hand outside S19 (F6: no overlays over hands) | fixed: every HUD box >= 12 px clear of every tracked hand part on every frame (check_picture FAILS on any overlap); the label, tally and clock off in S07, the label off in S05b and S13 | S07: at most a 167 px strip clear; S05b: no spot for a 38 px label, only a 34 px strip for a 32 px one; S13: the label's one spot is the tally's (item 14) | the creator (step 6 item 14: 'Move them clear'; S07's clock off is flagged for confirmation) |
| Monster touching Brody in S19 and the freeze | fixed: no 3D contact in any of the 33 shots; Brody's arm 0.326-0.341 clear of its blazer; side by side >= 20.8 px, then -42 px in depth (Brody in front) from f2436 | Brody's right elbow tucked in (Brody only; the monster unchanged) | the creator (step 6 item 1: 'Tuck his elbow in') |
