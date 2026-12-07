# Part 4 Step 6 self-check (final build)

Video: `final/dont-open-the-door-ep04.mp4`, 80.733 s, 1080x1920, 30 fps, 2422 frames, H.264 High yuv420p bt709 (CRF 22.5, maxrate 11M, bufsize 22M; 8.26 Mb/s), AAC LC 48 kHz stereo asked at 320 kb/s (325 kb/s over the continuous beds, 0-71 s; 216 kb/s after the black; 309 kb/s file average), 86.57 MB (86,574,839 bytes), +faststart. Phone preview: `final/preview-540x960.mp4`, 540x960, 2422 frames, 80.733 s, 5.89 MB.
Picture: local three.js 3D animation and a local edit (not AI video). Sound effects and music: synthesized locally (not AI). Voices: Kokoro TTS (local): the narrator am_adam x1.09, no effects; Brody am_puck x1.15 with his fixed highpass=f=120,treble=g=3; the copied driver (GUEST-DRIVER) am_michael x1.00 with the wall muffle lowpass=f=3000:poles=2. All 42 lines at 0 dB gain. QA sheet: `final/qa-sheet.jpg` (2160x4314, one file). Per-frame review: `final/qa-review/` (13 sheets, a key frame per segment, `qa_review.json`, `monster_probes.json`).
Checks on the final files (all re-run by me in step 6): `src/export.py --checks-only` 38 PASS, 0 FAIL, 1 MISS, 6 INFO; `check_picture.py` 56 PASS, 0 FAIL, 9 INFO; `check_sound.py` 15/15 PASS on the mix (with speech recognition) and 16/17 on the MP4 (the one miss is B16's silence on the AAC, item 1); `src/sound_listen.py` (every scripted stop 8.00 ms, no clicks at the 26 picture cuts); `src/qa_review.py` (0 one-frame glitches); the step-6 monster probes (`src/qa_probes/monster_all.mjs`, `monster_pairs.mjs`, `s01a_flinch.mjs`, on every frame and render call of all 25 clips): 0 monster meshes moved, no 3D contact, nothing of it on screen from f912, feet unchanged.
**Nothing in the video was changed in step 6.** No check found a failure that a pipeline fix could close without changing an approved story, voice or look decision; the items at the end list what is left, and why. The only code changes are the QA tools themselves (the probes, `src/qa_review.py`, `src/qa_sheet.py`; the probe stub gained `createImageData` so S05's haze texture builds in node).
md5s (unchanged since 046f5aa): final MP4 376eeb77…, preview 16baffcc…, mix.wav d57895ba…, picture master a13ce5b2….

Key: ✅ pass · ✅F failed a review in the step-5 fix pass (046f5aa), fixed there, and re-checked by me in this build · ⚠️ judgement call or conflict (see the numbered items) · ❌ fails and is not fixed · — not applicable (no line, or nobody on screen)

| Beat # | Line matches script word for word? | Correct speaker on screen? | Action matches script? | Emotion matches? | Audio clean (no gap/click/cut-off)? | Synced (action during its line)? | Character looks the same as bible? | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | ✅ | ✅ V.O. (Brody turning, S01a) | ✅ | ✅ | ✅ | ✅ | ✅ | frame 1's sounds (bulb buzz, room tone, the flinch scuff, the drone) start on f0; the 1.13x frame-1 match is rendered in 3D; ⚠️ its hand 37 px (12.3 phone px) from Brody on f0 (exempt, accepted) and 12.7-19.8 phone px on f1-f5 (item 2); ⚠️ S01a depth overlap (-48 px on screen, 3D >= 0.161; item 3); ⚠️ a 1.73 s beat (item 5); ⚠️ the narrator's first word at 0.121 s (item 4); ⚠️ BRODY in white (item 13); 'around.' ends 300 ms before f52 (item 10) |
| 2 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | the slow pulse starts on the cut (f52); the captions sit at (540, 1352), clear of Brody's face in the band (f52-98); its hand 74.7 px (24.9 phone) from him; ⚠️ S02a depth overlap (-138 px, 3D 0.099; item 3); ⚠️ a 2.83 s beat (item 5) |
| 3 | ✅ | ✅ V.O. | ⚠️ | ✅ | ✅ | ✅ | ✅ | ⚠️ Milo lifts the light with one hand (S03a; accepted by the creator, item 16); the sock squeak +19.8 dB audible; its hand 72.7 px (24.2 phone) from Brody in S02b; ⚠️ S02b depth overlap (-145.8 px, 3D 0.062, the closest 3D approach in the video; item 3); ⚠️ 'hand' heard as HANDS (0.83; item 7) |
| 4 | ✅ | ✅ Brody (S04) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅F the corner tally is off in S04 (it sat on his shoulder and chest; check_picture: every HUD box >= 12 px from every hand part and >= 8 px from every face and head); its hand 64.1 px (21.4 phone) from his head; 'THAT'S' up for exactly 8 frames (the shortest caption); ⚠️ 'Bro.' heard as AND BROTHER (0.00; item 7); ⚠️ a 2.58 s friend beat (item 5) |
| 5 | ✅ | ✅ V.O. + Brody ('Then we leave.' over S05a, his arm out at the front door) | ✅ | ✅ | ✅ | ✅ | ✅ | the bulb dims on its event (-3.41 dB, pitch -7.84%; designed -3 dB, -7.84%); Milo's scripted deadpan look from S03b lf70 (f431); its hand 119.8 px (39.9 phone) from Brody in S05a; 'leave.' ends 366 ms before f494 (item 10) |
| 6 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | S01b: it alone in the dimmed beam, frozen, reaching into the air where Brody stood; ✅F the corner tally is off in S01b (it floated mid-frame like a stray caption); the far fluorescent hum comes in on the cut to the window (f587) |
| 7 | ✅ | ✅ V.O. + Brody (he steps in from S06 lf131, f718; speaks at lf160-188) | ✅ | ✅ | ✅ | ✅ | ✅ | the 1.2x punch-in on 'laundry' (f759, rendered in 3D; the largest step inside a shot outside the freeze, 22.1); ⚠️ S06 runs 6.77 s, and nothing moves for its first 4.37 s (item 6); ⚠️ 'laundromat' heard as LAUNDRAMAT (0.88; item 7) |
| 8 | ✅ (the voiced wording, accepted) | ✅ V.O. | ✅ | ✅ | ✅F | ✅ | ✅ | Milo props the flashlight on the TV and backs off it; ✅F the prop-down knock -17 -> -22 dBFS (it sat 11.7 dB under the narrator inside "we're"); its hand 103.3 px (34.4 phone) from Milo in S05b; the last frame with any of it on screen is f911, the clock reads 6:02 PM on the cut to S07 (f912); it is in S07's scene but 0 of its vertices are in frame |
| 9 | ✅ | ✅ V.O. + Brody (S09a, whole on the white floor) | ⚠️ | ✅ | ✅ | ✅ | ✅ | the door and bell on f959; the rising pulse stops on the bell (32.017 s, 8.00 ms); the dryer starts (one continuous take to the black); 'Bro.' lands on the cut f1029 (0 ms); ⚠️ his hand 0.9-1.0 units over the tile at the fold, the toy's rigid legs (item 17); ⚠️ 'Bro.' heard as AND BROTHER (0.00; item 7) |
| 10 | ✅ | ✅ Brody (his wristband hand on the phone, S10; the phone up by his face, S11a) + V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | the clock spins 6:03 -> 6:19 PM and stops dead on f1105 (8.00 ms); the notification builds word by word on each onset; ✅F its '5:21 AM' stamp at 44 px (it did not read at phone size); ✅F the clock in S11a moved clear of his beanie; the thumb taps on 'Forty' and 'more' (⚠️ tap-2 4 dB over tap-1, item 11); ⚠️ 'FRONT DOOR' pops 2 frames late (item 8); ⚠️ 'To here.' heard as AND TO HEAR (0.50; item 7); SII 0.941, the lowest in the video; ⚠️ a 6.04 s beat (item 5) |
| 11 | ✅ | ✅ V.O. | ⚠️ | ✅ | ✅ | ✅ | ✅ | ⚠️ Milo's palm on the glass reads as a block hand (S12; accepted by the creator, item 16); their window goes dark on 'dark' (f1336) and the bright room tone stops in 8.00 ms (44.53 s); the very low pulse starts under 'It's' (onset -7 ms in the MP4); ⚠️ 'THE STREET,' pops 1 frame late (item 8); ⚠️ S12's change is small (item 6) |
| 12 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | S13: the 1.0 s wait, then the slow push-in; Milo's sock squeak; the caption's smallest gap to a face in the video (19 px, S13) |
| 13 | ✅ | ✅ V.O. | ✅ | ✅ | ✅F | ✅ | ✅ | S09b, then Milo's thinking shot S14a (the chin lift lands, then he is still); ✅F the rising note on 'again' (54.88 s) got stronger 2nd and 3rd harmonics so it carries on a phone speaker |
| 14 | ✅ (the voiced wording, accepted) | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Milo's head turns to Brody on 'Brody' (S11b), then his head ticks on 'close' and 'lights' (S14b); ✅F the clock in S11b moved clear of the beanie; ⚠️ a 6.03 s beat (item 5); ⚠️ BRODY in white in 'BRODY AS BAIT' (item 13) |
| 15 | ✅ | ✅ off-screen (the copied driver's voice, over S08b's empty lit strip) + Brody (S11c, springing off the table) | ✅ | ✅ | ✅ | ✅ | ✅ | the music stops dead on the cut to S08b (61.667 s, both cues 8.00 ms); the driver's lines in purple italic with a 2-frame jitter; ⚠️ SNACKSPRINT on screen as a caption (item 12); 'nuggets!' ends 211 ms before f2005, the closest of all (item 10) |
| 16 | ✅ | ✅ V.O. | ✅ | ✅ | ⚠️ (scripted silence) | ✅ | ✅ | the rule 6 strip f2005-2129 with its red loop; 'in.' ends at 70.402 s; Milo's arm in at 69.86 s; every sound cuts dead on the black at 71.000 s (8.00 ms fades); 1.000 s of exact digital zero in the mix, ⚠️ 0.9805 s under -90 dBFS in the MP4 (item 1); ✅F the clock is off in S08c (it floated beside the push bar, next to the set's own wall clock); ⚠️ the strip over the back of Brody's beanie f2008-2031 (accepted by the fix pass, item 16) |
| 17 | ✅ | ✅ V.O. | ⚠️ | — | ✅ | ✅ | — | the scare peak f2160 (72.0 s), the loudest moment (item 4 has the numbers); the shake f2160-2171; the tally ticks 3 -> 4 (red) on 'gone' at f2258; nobody in frame, only his green slide on the line (⚠️ small, accepted by the creator, item 16); ⚠️ the peak at 89.2% (item 4); a 0.822 s hold after the peak |
| 18 | ✅ | ✅ V.O. | ⚠️ | — | ✅ | ✅ | — | the freeze f2281-2421 (4.70 s): the red flash, the tint, the 1.2x punch-in over 8 frames, the loop round the slide; the stinger on f2281; ✅F the end card pulses 1.2% at 1.25 Hz after its bounce (settled from f2291); the CTA from 76.65 s (4.08 s before the end); ⚠️ the CTA over silence (item 14); 'Brody.' ends 0.448 s before the loop |

How each column was checked:
- **Line:**
  - The 42 voice clips are generated from the script lines in order (183 words, 18 beats: narrator 152, Brody 26, the copied driver 5). The manifest text is the script word for word, including the two voiced wordings the creator accepted (B08 "Light holds it, even when we're gone."; B14 "The plan: one second of dark, Brody as bait.").
  - Phoneme spellings go only to the voice generator (B02 s1, B05 s3, B09 s3, B15 s1, B18 s1, B18 s2). The script and the captions keep the words.
  - `check_picture.py` confirms that the 92 spoken caption chunks spell the script, that every spoken word is captioned once and in order, and that B08 and B14 are captioned exactly as voiced.
  - Offline speech recognition (sherpa-onnx, local) scored 37 of the 42 clean clips at 1.00; item 7 lists the other 5. In the mix it gives the same score as the clean clip on all 42 lines.
  - Every line's clarity score (extended SII) in the mix is at least 0.941 (B10 'To here.'). None is under the 0.90 target.
- **Speaker:**
  - I compared each line's speaker in the manifest with the picture at its words' frames.
  - Brody's 10 lines all play over a shot that shows him: B04 S04; B05 S05a; B07 S06, after he steps in at lf131; B09 S09a; B10 s1 S10, his wristband hand taking the phone, his body out of frame left as scripted; B10 s3/s4 S11a; B15 S11c.
  - The copied driver's 2 lines play over S08b's empty lit strip: off-screen, as scripted.
  - The narrator is V.O. throughout. Nobody has lip-sync, by design: the mouth decals never move.
- **Picture columns (action, emotion, character):**
  - I compared every 4th frame of the final MP4 at phone size (135x240, 13 sheets in `final/qa-review/`) with BEAT_SHEET.md and the character bible. I also compared one frame per beat (`final/qa-sheet.jpg`) and one per timeline segment (`final/qa-review/keyframes-per-segment.jpg`).
  - What I checked: Brody's orange beanie and wristband (right wrist), the green and blue slides, the basket on his left hip, Milo's hoodie, hair and white socks, the monster's blazer and fingers, the set states (the bulb, the propped beam, the window, the laundromat's open drums), the clock and the tally.
  - A scan of all 2422 frames for one-frame glitches (a frame unlike both of its neighbours while they agree with each other) found 0.
  - I compared the final MP4 with the picture master frame by frame at 270x480:
    - median mean absolute difference 0.832, max 1.091 (f949)
    - worst PSNR 44.5 dB (f949), median 46.75 dB
    - none of the 538 moving frames is closer to a neighbour than to its own frame; the smallest margin is 1.01 (f286)
  - `export.py`:
    - every segment matches the step-4 preview at shift 0
    - all 2141 tested frames are closest to their own preview frame
    - both sides of every cut land on their own frames (worst ratio 0.304)
    - BLACK f2130-2159 is exactly black (0 pixels not 0) and every BLACK frame is a keyframe
  - `check_picture.py`:
    - picture.mp4 equals the edit's frame outside every box (107 frames, worst 1.65)
    - every clip sits on its own frames (54 cut frames, worst 1.61)
    - all 306 settled boxes are drawn
  - The `src/qa_probes/` probes ran on the scene modules that rendered the clips (built in node, nothing drawn), on every frame and every motion-blur sub-frame of all 25 clips (`final/qa-review/monster_probes.json`):
    - **frozen:** it is in 8 shots (S01a, S02a, S02b, S04, S05a, S01b, S05b, S07). Against its first sighting (S01a f0), every one of its meshes keeps the same world matrix (rounded to 1e-5) on every frame: 0 meshes moved, 1 pose per shot.
    - **no-touch:**
      - The 2D silhouette gap (`silgap.mjs`, px at 1080x1920, phone px = /3) between its hands (each arm, wrist and the three fingers per side) and each boy holds at 20 phone px or more on every frame from f6 on.
      - The 3D box test (`contact3d.mjs`) finds 0 touching frames and 0 penetration in every shot.
      - Item 2 has the hand gaps; item 3 has the depth overlaps.
    - **on screen:** the last frame with any of its vertices inside the frame is f911. From f912 (30.400 s, the cut to S07) to the end, none is in frame: in S07 it is in the scene, but 0 of its vertices are in frame. `check_picture.py` agrees: its tracked hands and lens appear in S01a-S05b only.
    - **feet:** its soles span w -0.503 to +0.242 on Brody's threshold, and they never change (0 changes). Item 18 has the numbers.
  - Face decals, searched in every Part 4 scene and lib file (H2):
    - The only face swaps are Milo's: his scripted deadpan look in S03b from lf70, and his scared face in S05.
    - Brody keeps his locked grin in every shot. There is no decal change on the friend.
- **Emotion:**
  - "—" means nobody is on screen: B17 shows the empty sidewalk and his slide, and B18 holds that frame.
  - Per the creator's direction, every voice stays the same throughout:
    - the narrator: am_adam at 1.09, no effects
    - Brody: am_puck at 1.15, with his fixed highpass=f=120,treble=g=3 on every line
    - the copied driver: am_michael at 1.00, the driver's own voice, with only the wall muffle (lowpass=f=3000:poles=2)
  - Gain is 0 dB on all 42 lines. Every clip sits at its manifest t0, to the sample: the voice stem equals the clips to 1.19e-7, 1 LSB at 24-bit.
  - There is no whisper, pitch, emotion or per-line processing. The emotion comes from the body cues and the pauses.
- **Audio:**
  - `check_sound.py` checked 86 sound edges for clicks; the largest jump is +1.9 dB.
  - Every scripted stop fades over a measured 8.00 ms (`sound_listen.py`):
    - the music, at three hard cuts:
      - the rising pulse on the bell, 32.017 s
      - the bright room tone on 'dark', 44.530 s
      - the very low pulse and the rising note at B15's start, 61.667 s
    - the clock spin, at 36.833 s
    - the room tone, the panels' hum, the dryer and the last slide step, on the black at 71.000 s
  - There are no clicks at the 26 picture cuts. At the cuts where no cue starts, the high-frequency level never rises (the largest change is -0.1 dB).
  - The spectrogram of the last 10 s shows no click lines (`final/qa-sheet.jpg`).
  - No line ends less than 0.1 s before a cut, and no line crosses a cut (item 10).
  - B16: the mix is exact digital zero for 1.00004 s (48002 samples, 70.99998-72.00002 s). The MP4 measures 0.9805 s under -90 dBFS (item 1).
  - The file ends on digital silence (the last sample is -240 dBFS). The loop seam steps by 0.0, and frame 0's sound starts at once (the first 10 ms peak at -18.9 dBFS in the MP4).
  - Nothing of the monster is ever heard moving: the cue sheet has no cue for it. Its only sound is the copied driver's two B15 lines.
- **Synced:**
  - All 109 events: the cues sit on their events (worst placement 0.0 ms), and the 32 onsets are found in the effects stem within 10 ms.
  - In the MP4's audio, all 78 sound events (32 cues, 45 voice words, 1 scripted stop) land at -1 to 0 frames from their picture frame; the worst is 15 ms, at the black.
  - The 45 voice-word events line up with the voice track at lag 0. So do the 6 A/V spot checks and the 5 check_sound marks. The whole file lines up with the mix at lag 0 (residual 36.7 dB).
  - The 33 edit-only events are drawn on their frames (`check_picture.py`).

## Confirmations

- [x] **Every scripted line and action is in the video, in order. Nothing added, nothing missing.**
  - All 18 beats are in, in script order, with:
    - 42 voice lines (183 words: narrator 152, Brody 26, the copied driver 5)
    - 109 sync events
    - 27 timeline segments (25 clips, BLACK and FREEZE; 26 cuts)
  - Every clip's frame count equals its segment's: 2251 rendered frames, plus 30 BLACK and 141 FREEZE, make 2422.
  - The captions have 92 spoken chunks plus Brody's B10 notification. Part 4 has no sound captions.
- [x] **Audio plays smoothly from start to finish, with even volume and no jumps.**
  - Every voice clip is 48 kHz, 24-bit (all 42 checked).
  - Clip loudness is -16.209 to -16.179 LUFS by the pipeline's measure (0.03 dB spread). My own re-measure (each clip looped to at least 4 s, ffmpeg ebur128, as played on the stereo bus) gives -16.241 to -15.915 LUFS (0.33 dB spread; item 9).
  - The mix's LRA is 2.3 LU (item 9).
  - The music changes only at the three scripted hard cuts, each with an 8.00 ms fade. Every other cue edge is click-free (+1.9 dB worst of 86). The master limiter moves no voice line's RMS by more than 0.1 dB.
- [x] **Music never cuts abruptly and never drowns out voices.**
  - The only music stops are the three scripted hard cuts (32.017, 44.530 and 61.667 s), each measured at 8.00 ms (the creator asks for 5-10 ms).
  - Music sits 19.0-19.9 dB under the voice on all 33 lines with music (median 19.5). Lines 34-42 (B15-B18) have no music, as scripted, and no music cue starts after 61.667 s.
  - The lowest SII is 0.941. No line is under 0.90, and no voice is masked.
- [x] **Final loudness is -14 LUFS, with peaks at or below -1 dBTP.**
  - The MP4 measures -14.1 LUFS (loudnorm -14.11), -1.8 dBTP (loudnorm -1.79; at or under -1.0, and the brief's -1.5) and LRA 2.3 LU.
  - mix.wav measures -14.0 LUFS (loudnorm -14.09) and -1.8 dBTP.
- [x] **Subtitles match the audio.**
  - There are 92 spoken chunks plus the notification, and never two captions on screen at once.
  - 90 chunks pop on their first word's frame and none pops early. Two pop late (item 8).
  - Each caption stays up for at least 8 frames (the shortest is B04's 'THAT'S', at exactly 8).
  - All 92 captions were seen on screen with their colour and stroke.
  - Captions are off on the freeze, except the CTA's under the card, and none appears in the BLACK.

## Items I could not fix, or left as judgement calls

1. **B16's second of silence is 19.5 ms short in the MP4: 0.9805 s under -90 dBFS.**
   - mix.wav holds 1.000 s of exact digital zero from the black (71.000 s) to the scare peak (72.000 s). H1's silence-window check on the mix passes, and every stem is exact zero there.
   - On the AAC, the codec's tail after the hard stop runs to 71.0156 s (-61.8 to -70.3 dBFS). Its pre-echo before the scare starts at 71.996 s (-39.5 dBFS). This is the one failing house check on the MP4 (`check_sound.py --mp4` 16/17), and the one MISS in `export.py`.
   - Measured on the MP4:

     | Under | Length |
     |---|---|
     | -90 dBFS | 0.9805 s |
     | -70 dBFS | 0.9865 s |
     | -60 dBFS | 0.9979 s |
     | -50 dBFS | 1.0001 s |

   - I tried six settings of ffmpeg's AAC encoder at Part G's 320 kb/s: the default, `-aac_coder fast`, `-aac_pns 0`, `-aac_tns 0`, both of those off, and `-aac_is 0`. They give 0.9804-0.9820 s under -90 dBFS. None reaches 1.0 s.
   - Fixing it would mean lengthening the black (re-timing the approved B16/B17 edit and the runtime) or leaving Part G's AAC.
2. **The opening flinch: its hand is under 20 phone px from Brody on f1-f5.**
   - Frame 0 is Part 3's freeze: 37 px at 1080, which is 12.3 phone px. It is exempt and accepted by the creator.
   - Brody then flinches down and away. Per frame (`s01a_flinch.mjs`, its hand parts against the whole of Brody):

     | Frame | Gap (phone px) |
     |---|---|
     | f1 | 12.7 |
     | f2 | 13.5 |
     | f3 | 15.0 |
     | f4 | 17.1 |
     | f5 | 19.8 |
     | f6 | 22.7 |
     | f9-f14 | 28.6 |

   - The gap is 60 px at 1080 (20 phone px) or more on every frame from f6 (0.200 s) to the end of S01a.
   - The approved outline asks for "at least 60 px at 1080 by about 0.3 s", and this meets it. The creator's rule exempts only frame 0, and this misses that by 5 frames.
   - Fixing it means a flinch that opens 23 px at 1080 in one frame (a visible snap) and a re-render of S01a. That changes the approved motion, so it is left for the creator.
   - Every other shot holds the gap on every frame (`monster_pairs.mjs`, its hand parts against each boy, f0 excluded):

     | Shot | Boy | Smallest hand gap |
     |---|---|---|
     | S02a | Brody | 74.7 px = 24.9 phone px (f108) |
     | S02b | Brody | 72.7 px = 24.2 (f250) |
     | S04 | Brody | 64.1 px = 21.4 (f284) |
     | S05a | Brody | 119.8 px = 39.9 |
     | S05b | Milo | 103.3 px = 34.4 (f879) |
     | S07 | Milo | 192.6 px = 64.2 (in the scene, off screen) |

3. **On-screen depth overlaps with a clear 3D gap: S01a, S02a, S02b.**
   - Brody keeps Part 3's tucked right arm (its step 6 item 1) from the freeze. Under the whole-silhouette measure, his arm overlaps its torso, blazer and left leg on screen, on every frame of these three shots:

     | Shot | Screen overlap | Who is in front | Smallest 3D gap (units; a figure is 5.25 tall) |
     |---|---|---|---|
     | S01a f0-51 | -48 px (f0) | his arm over its leg (f0-4): Brody in front; his arm and its torso: interleaved in depth | 0.161 (its fingers / his head, f0); torso / arm 0.422 |
     | S02a f52-136 | -138 px (f109) | leg: Brody in front (80 frames); torso: interleaved | 0.099 (its blazer / his right arm, f109); torso / arm 0.201 |
     | S02b f217-283 | -145.8 px (f263) | leg: Brody in front (67 frames); torso: interleaved | 0.062 (blazer / right arm, f283); torso / arm 0.165 |

   - Nothing penetrates anywhere: 0 touching frames, maximum penetration 0. 0.062 units is the closest 3D approach in the video, about 1% of a figure's height.
   - This is the same kind of overlap Part 3 listed (its item 2, and its freeze). Untucking the arm would break continuity with Part 3's last frame; re-blocking means re-rendering three approved shots.
4. **Runtime, the structure positions and the hook timing.**
   - The runtime is 80.733 s, against the ~75 s cap. The creator approved it ("Just do what you think is best" / keep the runtime).
   - The structure positions:

     | Mark | Time | Position | A2 |
     |---|---|---|---|
     | Reveal ('in.' ends) | 70.402 s | 87.2% | about 83% |
     | Black (every sound cut dead) | 71.000 s | 87.9% | |
     | Scare peak | 72.000 s | 89.2% | about 85% |
     | Freeze (f2281) | 76.033 s | 94.2% | about 92% |

   - The sound cuts at the black, 0.598 s after the reveal word ends, as the beat sheet places it: on his foot crossing the edge.
   - The silence before the peak is 1.000 s (A2: 1.0-1.2). The peak is the loudest moment, by +4.40 dB in momentary loudness over the loudest line (-6.5 against -10.9 LUFS M) and +4.20 dB on a phone (250 Hz high-pass).
   - The hold after the peak is 0.822 s, from the scare to 'One' at 72.822 s.
   - The freeze is 4.70 s long. The CTA starts 4.08 s before the end (A2: 4.0-4.5 s).
   - The approved lines and their fixed voice speeds set these positions. Moving them means cutting or re-timing approved lines.
   - **A3 hook:** the narrator's clip sits at 0.100 s, and its first word's onset is at 0.121 s (`word_times.json`). That is 21 ms past "the narrator starts within 0.1 s". The creator's rule keeps every clip at its manifest t0. The hook ends 300 ms before its cut (A3: at least 50 ms).
5. **Beats outside the Part A ranges.**
   - Spoken beats outside 3-6 s:

     | Beat | Length | Kind |
     |---|---|---|
     | B01 | 1.73 s | the hook |
     | B02 | 2.83 s | |
     | B04 | 2.58 s | Brody's friend beat |
     | B10 | 6.04 s | four lines |
     | B14 | 6.03 s | three lines |

   - Narrator pace, as words over beat time, on the narrator-only beats: 1.74-2.91 words/s.
     - None is over 3.0.
     - B06 is 2.91, 0.01 over 2.9.
     - Seven are under 2.5: B01 2.31, B08 2.49, B11 2.00, B12 1.91, B16 1.74, B17 1.99, B18 2.34.
   - There are 18 beats (direction 2: about 14-20).
   - These are the approved beat sheet's times, measured from the fixed-speed voices. Changing them means changing approved lines or the creator's one-speed rule.
6. **Shot lengths against C2, and the long shots' visible change.**
   - One shot runs over C2's 4.5 s: S06, at 6.767 s.
     - Over local f0-f130 (4.37 s), its mean |luma| change from the first frame stays at the render grain's 0.49-0.53. Nothing visibly moves while B06's last line and B07's first play over the window.
     - Brody steps in from lf131 (65%). The change reaches 8.7 at lf152 (75%), and the 1.2x punch-in lands on 'laundry' at lf172 (85%, a step of 20.5).
     - C2's "about 60%" change comes at 65-85% here.
   - The shots over 4 s, measured as mean |luma| change from the shot's first frame on the clip (135x240):

     | Shot | Length | Change at 25 / 50 / 60 / 75 / 100% | What carries it |
     |---|---|---|---|
     | S12 | 4.500 s | 0.7 / 1.7 / 1.7 / 1.5 / 1.3 | their window going dark at lf62 (46%; the shot's largest step, 1.29): a small part of the frame |
     | S13 | 4.200 s | 8.2 / 20.3 / 24.5 / 28.9 / 32.1 | the slow push-in |
     | S08c | 4.167 s | 27.5 / 29.9 / 30.4 / 30.3 / 29.1 | the door banging open (lf0-19), Brody walking out to the edge, Milo's arm in at lf91 (73%) |
     | S08b | 4.133 s | 0.5 / 1.6 / 4.1 / 8.4 / 12.2 | the slow creep in, growing from the middle |
     | S05b | 4.067 s | 2.7 / 3.8 / 4.8 / 6.7 / 7.7 | Milo propping the light (lf48) and backing off |
     | S15 | 4.033 s | 2.3 / 2.4 / 2.4 / 2.4 / 2.3 | the shake (lf0-11), then nothing moves (nobody in frame); the tally ticks at lf98 (81%) |

   - The cut rate: 26 segments before the freeze, with a mean of 2.924 s per segment (C2: about 2.25 s). 6 of the 26 are 2 s or under (C2: about half), and the range is 1.0-6.767 s (C2: 0.6-4.5). There are 26 cuts in all (C2: about 22-26).
   - The lengths come from the approved beat sheet's fixed-speed lines. A cut inside S06, or a punch-in at 60%, would change approved picture.
7. **Speech recognition misses on 5 of the 42 clean clips** (the mix gives the same scores):
   - B03 s2 'hand' heard as HANDS (0.83)
   - B04 s1 and B09 s2 'Bro.' heard as AND BROTHER (0.00)
   - B07 s1 'laundromat' heard as LAUNDRAMAT (0.88)
   - B10 s4 'To here.' heard as AND TO HEAR (0.50)
   - The SIIs are 1.000 (B03), 0.950 (B04), 0.976 (B07), 0.946 (B09) and 0.941 (B10).
   - 'Bro.' is the same single word Part 3 recorded as unresolved. LAUNDRAMAT is the same word, spelled otherwise. HANDS and TO HEAR are near-homophones.
   - Fixing them means re-voicing approved lines, against the creator's one-voice rule (fixed voices, fixed speed).
8. **Two captions pop late:**
   - B10 'FRONT DOOR' pops 2 frames late: on f1180, with its word's onset on f1178.
   - B11 'THE STREET,' pops 1 frame late: on f1291, against f1290.
   - In both cases the chunk before needs its 8-frame minimum (F4), and the script's chunks can't change.
9. **Encode, limiter and loudness numbers that miss Part D, E or G:**
   - **Video:**
     - CRF 22.5 / 11M / 22M, instead of Part G's CRF 20 / 11M / 22M.
     - At G's settings this cut encodes to 103.66 MB of video (about 106.8 MB muxed). That is over the 95 MB commit limit and over G's own 100 MB.
     - CRF 22.5 gives 86.57 MB. Its mean SSIM against the master is 0.90088, against 0.89852 for G's encode. These are `export.py`'s step-5 candidate encodes; I re-ran its checks, not the candidates.
     - Keeping G's settings would mean storing the file outside git.
   - **Master limiter:**
     - At most 2.53 dB of gain reduction (E3 aims for at most 2 dB), on the scare at 72.025 s. I measured it from the stems (x +2.6 dB master gain) against mix.wav in 5 ms blocks.
     - Over 0.5 dB for 0.235 s of the file, and over 2 dB for 0.075 s. The peak before the limiter is +0.73 dBFS.
     - On the voices, the limiter takes at most 0.51 dB, and no line's RMS moves by more than 0.1 dB.
     - Less limiting would mean a quieter scare.
   - **WAV ceiling:** -2.0 dBTP, and -1.8 from 71.4 to 72.44 s around the scare, instead of E3's -1.5. This keeps the AAC at or under the brief's -1.5 dBTP (it measures -1.79).
   - **LRA:** 2.3 LU (E3 aims for about 1.5). The voices are untouched (the creator's rule), the music stops dead at 61.667 s, and B16-B18 are voices over digital silence. Reaching 1.5 LU would mean compressing the voices or the mix.
   - **Per-line limiter (D3, -5 dBTP):**
     - 0.52-15.2 dB; the largest is B04's 'Bro.'.
     - The lines' true peaks are -6.20 to -5.02 dBTP (my re-measure).
     - D3 sets no limit on the limiting, and the creator approved these clips.
   - **Per-line loudness method:**
     - The pipeline reads a 0.03 dB spread (D3: about 0.1).
     - My independent re-measure reads 0.33 dB: each clip tiled to at least 4 s, with no pad, on the stereo bus. Tiled to at least 3 s it reads 0.30 dB.
     - The two methods differ on these short clips (0.47-2.5 s: the gating, and the tiling's joins). I did not isolate which part makes the difference.
     - The creator's rule allows no per-line level change beyond what is baked in, so nothing was changed.
   - **AAC bitrate:** asked at 320 kb/s, it measures 325 kb/s over 0-71 s, 216 kb/s over the digital silence after the black, and 309 kb/s on average. Nothing to fix.
10. **Lines near a cut.** No line ends less than 0.1 s before a cut (0 of 42), and no line crosses a cut.
    - The five closest:
      - B15 'That's my nuggets!' 211 ms (f2005)
      - B01 'Brody is turning around.' 300 ms (f52)
      - B05 'Then we leave.' 366 ms (f494)
      - B11 'It's free.' 385 ms (f1409)
      - B14 'The lights come back.' 388 ms (f1850)
    - Seven clips start a few ms before the cut they follow, with the speech after the cut. Only each clip's 15 ms lead-in plays before the cut, on these scripted cuts on a word:

      | Line | Cut | Clip starts before it | First word after it |
      |---|---|---|---|
      | B03 s2 | f217 | 3 ms | 21 ms |
      | B05 s3 | f463 | 13 ms | 8 ms |
      | B06 s3 | f587 | 7 ms | 23 ms |
      | B09 s2 | f1029 | 20 ms | 0 ms |
      | B10 s2 | f1156 | 3 ms | 14 ms |
      | B14 s2 | f1766 | 17 ms | 2 ms |
      | B15 s3 | f1974 | 10 ms | 9 ms |

11. **B10's second thumb tap is 4 dB louder than the first.**
    - The cue sheet puts tap-1 at -18.0 and tap-2 at -14.0 dBFS peak.
    - In the effects stem I measure, over each 80 ms: peaks -20.1 and -14.3 dBFS, RMS -35.1 and -33.2 dB.
    - E2 asks repeated effects to vary by SD 0.8 dB. tap-2 was raised because it lands on the loud onset of 'more': at -18 it stood out of the line by only 3.9 dB in any band, under H1's +6 dB.
    - It is now the weakest cue that passes, at +7.8 dB (tap-1 +16.2).
    - Matching the taps would fail H1's audibility check, so it is kept.
12. **SNACKSPRINT is on screen, as the purple caption of the spoken line.**
    - The caption 'SNACKSPRINT.' is up on f1867-1900 (34 frames).
    - The creator's direction says SnackSprint is spoken only. H1 and F3 require the captions to spell the spoken line exactly, and the build refuses a mismatch.
    - `check_picture.py` confirms the name is on no overlay and no phone screen (the notification has no app name), with 0 brand or platform hits.
    - The step-7 upload kit (`POST.md`, not changed here) also names it: in its posting gate (line 23), and in the pinned comment (section 3, line 145: "The captions went purple on 'SnackSprint.'").
    - Fixing it means dropping or masking one caption chunk (an edit-only change that breaks "captions spell the script"), re-wording an approved line, or editing the pinned comment. That is the creator's call.
13. **BRODY is white in three narrator captions:** B01 'BRODY IS' (f3-17), B14 'BRODY AS BAIT' (f1726-1757) and B17 'BRODY' (f2239-2250).
    - B18's 'KEEPS BRODY' has him in red, and B15's 'FOR BRODY.' is the copy's purple.
    - F3 says the friend's green also marks his name in the narrator's lines. The approved caption plan (SCRIPT.md) has the narrator's lines white with one yellow or red key word.
    - Making BRODY green in 'BRODY AS BAIT' would put three colours on screen (green, white and red 'BAIT'), against F3's two-colour limit.
    - Fixing it is an edit-only recolour and a re-export. It changes the approved caption plan, so it is the creator's call.
14. **The CTA plays over silence, with no 60 BPM heartbeat (E2).**
    - The stinger hits on the freeze frame (76.033 s). After it, the effects and music stems are exact zero from 76.533 s to the end (`check_sound.py`, the B18 window), so the CTA lines play over digital silence.
    - This follows the approved beat sheet ("Stinger only"), as in Parts 2 and 3.
    - The stinger stays under the scare: true peak -4.4 against -1.8 dBTP, momentary loudness -13.5 against -6.5 LUFS.
15. **Approved stills against the clips: preview.py's step-5 results, not re-run by me.**
    - `storyboard/anim/preview-check.json` (written at 046f5aa) compares 46 stills. 43 match (mean difference at most 5.94), and three are flagged:
      - S08.png (f972): 17.85
      - S10-end.png (f1150): 6.47
      - S08-b16.png (f2103): 7.77
    - S08a's walk and S08c's green slide were re-keyed in the step-4 fix phase, after their stills were approved. I did not re-run preview.py, and I have not confirmed that this is the cause.
    - Those frames, as they play in the final MP4, are on `final/qa-review/review_05_f0960-1148.jpg` and `review_10_f1920-2108.jpg`. I saw nothing wrong there.
    - Re-running preview.py would rewrite step-5 files that are not mine.
16. **Accepted items, kept as they are:**
    - **Accepted by the creator:**
      - Milo's one-hand raise (S03)
      - the block hand on the glass (S12)
      - the small green slide (S15)
      - frame 0's gap (12.3 phone px measured here; about 11 px in Part 3's own measure)
      - the monster's colour shift from Part 3's last frame: preview.py, not re-run, reads its head and lens at mean RGB (73, 48, 38) in Part 3 against (52, 47, 49) here, with NCC 0.9971 against Part 3's clean frame
      - the 80.733 s runtime
      - the B08 and B14 wordings, as voiced
      - the S08a hand poke-through, f1020-1028 (34.0-34.3 s): Brody's hand clips through Milo's sleeve, ending as an 18x19 px dot at 1080 (found by the independent final check, `final/qa-review/finalcheck-s08a-pokethrough.jpg`). Kept as is; no re-render.
    - **Accepted by the step-5 fix pass:**
      - the rule 6 strip over the back of Brody's beanie in S08c f2008-2031 (his face turned away, cos at most 0.12)
      - the S01a corner clock near its head (106 px from its hand parts, 42 px from the face, head and lens boxes)
      - the sleeve wedge in S08a f1011-1019
      - the green slide behind the caption in S09a f1066-1072
      - 'OPEN 24 HOURS' never drawn: the sign panel is out of frame in S11 and S13, and only a sliver shows behind Milo's hair in S14a/S14b
      - the S02a/S02b tally kept: it carries the labels-in event on f52, 25 px from its hand parts
17. **S09a: Brody's hand at the fold is 0.9-1.0 units over the tile, not on it.**
    - This is the scene file's own figure (`tools/storyboard/scenes/ep04/S09.js` header). I did not re-measure it.
    - The toy has rigid legs (no knee), so folding at the hips cannot bring the hand lower without the figure tipping. At this height the hand is at y about 1300-1350, below the caption band.
    - The 'where's my shadow' read holds on screen: clean bright floor all round him, nothing dark under him (review_05).
    - Lowering it means a new pose rig for a bent leg, or re-blocking an approved shot.
18. **Feet on the threshold (the creator's rule).**
    - The pose is Part 3's frozen pose, from `lib/ep03-guest-pose.js`, which is untouched.
    - Its soles span w -0.503 to +0.242 on Brody's threshold, with 0 changes on any frame.
    - The toes reach 0.242 past the wall face (w 0), but stay 0.048 behind the door casing's front (+0.29), so they never pass the casing.
    - If "past the threshold" means past the wall face, this misses by 0.24 units. Changing it means re-solving the approved frozen pose, which the creator's rule forbids editing.

### Deviations from VIDEO_RULES and who approved them

| Deviation | Measured | Why | Approved by |
|---|---|---|---|
| Runtime over the ~75 s cap (direction 2) | 80.733 s, 2422 frames | the approved story's 42 lines at fixed voice speeds | the creator ("Just do what you think is best" / keep the runtime) |
| Reveal / peak / freeze positions (A2) | 87.2% / 89.2% / 94.2% | the approved lines and fixed-speed voices | the creator (the approved story and runtime) |
| Narrator start within 0.1 s (A3) | first word at 0.121 s (clip at 0.100 s) | clips at their manifest t0 | the creator's standing rule (clips at t0); for the creator to confirm |
| Spoken beats outside 3-6 s (direction 2) | B01 1.73, B02 2.83, B04 2.58, B10 6.04, B14 6.03 s | fixed-speed voices, approved lines | the approved beat sheet; not separately approved |
| Narrator pace 2.5-2.9 words/s (direction 2) | 1.74-2.91 (none over 3.0; seven under 2.5; B06 2.91) | the pauses between sentences | the approved beat sheet; not separately approved |
| Shot over 4.5 s (C2) | S06 6.767 s; nothing moves for 4.37 s; the entrance at 65%, the punch-in at 85% | the window holds B06's last line and B07's first | the approved beat sheet; not separately approved, for the creator to confirm |
| Shots over 4 s with a change near 60% (C2) | S12 4.5 s: only the window going dark at 46% (a small change); S15 4.03 s: still after the shake but for the tally at 81% | S12: the scripted window beat; S15: nobody in frame by design | the approved beat sheet; for the creator to confirm |
| Cut rate (C2) | mean 2.924 s (C2 ~2.25), 6 of 26 at 2 s or under, range 1.0-6.767 s | long fixed-speed beats | the approved beat sheet |
| Monster within 20 phone px after frame 0 | S01a f1-f5: 12.7-19.8 phone px; >= 22.7 from f6 | the approved flinch ("60 px by about 0.3 s") | the outline is approved; frame 0 only is exempt; not yet: for the creator |
| Frame-0 gap | 37 px at 1080 = 12.3 phone px | Part 3's freeze, continuity | the creator (exempt) |
| Depth overlaps (20 px rule) | S01a -48, S02a -138, S02b -145.8 px on screen; 3D >= 0.062, no penetration | Part 3's tucked arm in front of its body | not yet: the same kind as Part 3's item 2; for the creator to confirm |
| The monster's colour shift from Part 3's last frame | head and lens (73, 48, 38) -> (52, 47, 49) mean RGB (preview.py, not re-run) | Part 4's look | the creator (accepted) |
| Milo's one-hand raise (S03), the block hand (S12), the small green slide (S15) | as rendered | the approved look | the creator (accepted) |
| S08a hand through Milo's sleeve | f1020-1028: a wedge, then an 18x19 px dot at 1080 for 6 frames | a 3D intersection in the rendered clip | the creator ("Keep as is") |
| S09a hand over the tile | 0.9-1.0 units (the scene file's figure) | the toy rig's rigid legs | not yet: listed at step 4; for the creator to confirm |
| Feet past the wall face | toes +0.242 past it, 0.048 behind the casing front | the unchanged Part 3 pose | the creator's rule (never edit the pose); for the creator to confirm |
| B16 silence on the MP4 (house check) | 0.9805 s under -90 dBFS (mix: 1.000 s exact zero) | the AAC's tail and pre-echo; no encoder setting reaches 1.0 s | my call, measured; for the creator to confirm |
| Encode CRF 22.5 / 11M (Part G: CRF 20 / 11M) | 86.57 MB, SSIM 0.90088 (G's: 103.66 MB of video, 0.89852) | the 95 MB commit limit and G's 100 MB | my call, measured at step 5 (`export.py`); for the creator to confirm |
| Master limiter (E3 <= 2 dB) | 2.53 dB on the scare; > 0.5 dB for 0.235 s, > 2 dB for 0.075 s | keeps the scare the loudest | my call, measured |
| WAV ceiling (E3 -1.5 dBTP) | -1.8 around the scare, -2.0 elsewhere | keeps the AAC at or under -1.5 dBTP (it measures -1.79) | my call, measured |
| LRA (E3 ~1.5 LU) | 2.3 LU | untouched voices, the silences | the creator's no-processing rule |
| Per-line limiter (D3 -5 dBTP) | 0.52-15.2 dB | Brody's short treble-lifted lines | the creator (the approved clips) |
| Per-line loudness spread (D3 ~0.1 dB) | 0.03 dB (pipeline); 0.33 dB (my re-measure, another method) | the measurement method on short clips | no change allowed per line (the creator's rule) |
| Repeated-effect variation (E2, SD 0.8 dB) | tap-2 4 dB over tap-1 | H1 audibility (+6 dB) on 'more' | my call, measured |
| CTA over silence (E2 heartbeat) | effects and music exact zero from 76.533 s (after the stinger) to the end | the approved sheet ("Stinger only"), as in Parts 2 and 3 | the creator (Part 2's decision; the approved sheet) |
| Captions popping late (H1: 1 frame early to on time) | B10 +2 frames, B11 +1 | F4's 8-frame minimum on the chunk before | the approved chunks (F4) |
| App name on screen (the creator: spoken only) | the caption 'SNACKSPRINT.' f1867-1900 | H1/F3: captions spell the spoken line | not yet: for the creator |
| Friend's name in green (F3) | BRODY white in B01, B14, B17 | the approved caption plan; green in B14 would make 3 colours | not yet: for the creator |
| Speech-recognition misses (H1) | 5 of 42 clean clips (0.00-0.88) | fixed voices; SII 0.941-1.000 | the creator's one-voice rule |
