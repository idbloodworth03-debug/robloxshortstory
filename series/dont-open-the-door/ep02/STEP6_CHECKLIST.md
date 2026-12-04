# Part 2 Step 6 self-check (final build)

Video: `final/dont-open-the-door-ep02.mp4`, 74.40 s, 1080x1920, 30 fps, 2232 frames, H.264 High (CRF 20, maxrate 10M), AAC LC 48 kHz stereo asked at 320 kb/s (324 kb/s over the continuous bed, 272 kb/s file average), 90.59 MB.
Picture: local three.js 3D animation and a local edit (not AI video). Voices: Kokoro TTS (local). QA sheet: `final/qa-sheet.jpg`.
Checks on the final files: `src/export.py` 33 PASS, 1 FAIL (item 1 below), 4 INFO; `check_picture.py` 29 PASS, 0 FAIL; `check_sound.py` 15/15 PASS on the mix (with speech recognition) and 17/17 PASS on the MP4.

Key: ✅ pass · ✅F failed the first check, fixed and re-checked in this build · ⚠️ judgement call or conflict (see the end) · — not applicable (no line, or nobody on screen)

| Beat # | Line matches script word for word? | Correct speaker on screen? | Action matches script? | Emotion matches? | Audio clean (no gap/click/cut-off)? | Synced (action during its line)? | Character looks the same as bible? | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | ✅ | ✅ off-screen | ✅ | — | ✅ | ✅ | — | the copy through Milo's bedroom door; the hook knock is in the first 10 ms (peak -1.6 dBFS) |
| 2 | ✅ | ✅ V.O. | ✅ | — | ✅ | ✅ | — | |
| 3 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | '3 HOURS EARLIER' card; the top label and the tally start here |
| 4 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ 'And a peephole that was never there.' ends 0.097 s before the f294 cut; ⚠️ speech recognition hears PEEP HOLE |
| 5 | ✅ | ✅ V.O. | ✅ | — | ✅ | ✅ | — | rule strip 2 held the whole beat |
| 6 | ✅ | ✅ V.O. | ✅ | — | ✅ | ✅ | — | the red door-to-door arrow |
| 7 | ✅ | ✅ off-screen | ✅ | — | ✅ | ✅ | — | the copy through the closet's back wall; ⚠️ speech recognition hears 'Mom' as MA'AM |
| 8 | ✅ | ✅ Brody | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ captions at y 1362 (Milo's lit phone is in the caption band); ⚠️ 'Bro.' heard as ABROAD |
| 9 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ 'heard' heard as HURT |
| 10 | ✅ | ✅ V.O. | ✅ | — | ✅ | ✅ | — | rule strip 4 held the whole beat |
| 11 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ captions at y 1362 (the phone's light pool) |
| 12 | ✅ | ✅ Brody | ✅ | ✅ | ✅ | ✅ | ✅ | 120% snap punch-in on 'nuggets' (f1229); ⚠️ the top label and tally are off from f1176 (Brody's phone rises into them); ⚠️ the corner clock is off during the punch-in, f1229-1257 (the name tag's corner); ⚠️ captions at y 880 |
| 13 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | the clock (3:03 to 5:58) and battery (61% to 1%) land as the line ends; ⚠️ the clean voice clip is heard as COUCHES (the mix scores 1.00) |
| 14 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ (scripted silence) | ✅ | ✅ | the phone dies on f1373 (one cut to black); 1.013 s of digital silence before 'Now' (1.017 s on the MP4); ⚠️ 'CAN MOVE' pops 1 frame late; ⚠️ line 2's audio clip starts 7 ms before the f1445 cut; ⚠️ captions at y 560 |
| 15 | ✅ | ✅ off-screen | ✅ | ✅ | ✅ | ✅ | ✅ | the copy from the closet wall, far down the hall; ⚠️ 'Bro?' heard as BROAD |
| 16 | ✅ | ✅ Brody | ✅ | ✅ | ✅ | ✅ | ✅ | eyes-closed face decal, the '(ASLEEP)' tag; ⚠️ 'bro' heard as BROTHER |
| 17 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ (scripted silence) | ✅ | ✅ | stamp on 'voice'; 1.093 s of digital silence before knock 1 (1.094 s on the MP4); ⚠️ the darkening ramp on f1747-f1748 comes out up to 0.023 brighter than planned after encoding |
| 18 | ✅ | ✅ off-screen | ✅ | ✅ | ✅ | ✅ | ✅ | knocks on f1777, f1794 and f1827 with their KNOCK. captions (⚠️ placed off F5's y 760-940, and knock 3's ends at the copy's first caption; item 9); the clock flips to 5:59 on knock 1; Brody sits up on knock 2; ⚠️ knock 3 is the loudest moment by only +0.90 dB on a phone; 'Open' respelled 'Opun' for the voice generator only |
| 19 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ captions at y 560 in S13b; ⚠️ the top label is off in S12 (the peephole sits under it); the knob rattles as the hand closes on it |
| 20 | ✅ | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ the freeze punch-in is 104.5% (C5 asks for 120%); ⚠️ the call to action plays over silence (the creator's decision); 'my door.' ends 0.198 s before the loop, which lands on the hook knock at f0 |

How each column was checked:
- **Line:**
  - The 41 voice clips are generated from the script lines in order (165 words, 20 beats). The manifest text is the script word for word. The one respelling, B18's 'Opun the door.', is sent only to the voice generator; the script and the caption still say 'Open'.
  - `check_picture.py` confirms that the 72 spoken caption chunks spell the script.
  - Offline speech recognition (sherpa-onnx, local) scored 34 of the 41 clean clips at 1.00; item 8 lists the other 7. In the mix it scored the same as the clean clip on 40 lines, and better on B13 (1.00 against 0.83).
  - Every line's clarity score (extended SII) in the mix is at least 0.952 (B01 and B18, 'It's me.'). None is under the 0.90 target.
- **Speaker:** each line's speaker in the manifest was compared with the picture. The copies (B01, B07, B15, B18) are never seen, so they are "off-screen".
- **Picture columns (action, emotion, character):**
  - I compared every 4th frame of the final MP4 at phone size (135x240, 12 sheets in `final/qa-review/`) with BEAT_SHEET.md and the character bible. I also compared one frame per beat (`final/qa-sheet.jpg`) and one per timeline segment (`final/qa-review/keyframes-per-segment.jpg`).
  - A scan of all 2232 frames for one-frame glitches (a frame unlike both of its neighbours while they agree with each other) found 0.
  - The final MP4 against the picture master, frame by frame at 270x480: median mean absolute difference 0.947, worst PSNR 41.07 dB (f157), and none of the 550 moving frames is closer to a neighbour than to its own frame.
  - `export.py`: every segment matches the step-4 preview at shift 0, and both sides of every cut land on their own frames.
  - Brody shows only his locked grin and the asleep decal, which switches on the scripted beats (S09 on 'asleep'; S11 until B18's second knock). He never blinks.
- **Emotion:** "—" means nobody is on screen. Per the creator's direction, every voice stays the same throughout: one fixed speed per voice (narrator 1.09, Brody 1.15), no whisper, no pitch or emotion processing. The emotion comes from the body cues and the pauses.
- **Audio:**
  - `check_sound.py` checked 67 sound edges for clicks; the largest jump is +0.3 dB.
  - The three scripted stops each fade over 8.00 ms (the room tone and the drone at 45.767 s, the time-lapse whoosh at 44.631 s). `sound_listen.py` found no clicks at the 18 picture cuts.
  - No line crosses a cut. Only B04's first line ends less than 0.1 s before a cut (97 ms).
  - The B14 and B17 silences are under -90 dBFS for 1.013 s and 1.093 s in the mix, and 1.017 s and 1.094 s in the MP4. The file ends on digital silence (the last sample is at -240 dBFS).
- **Synced:**
  - All 63 sound cues sit on their events (worst placement 0.0 ms), and the 22 onsets are found in the effects stem within 9 ms.
  - In the MP4's audio, all 40 sound events land at -1 to 0 frames from their picture frame (worst: the knob grab, at -17 ms).
  - The 17 voice-word events line up with the voice track at lag 0, and so do 6 spot checks across the file. The whole file lines up with the mix at lag 0.
  - The 23 edit-only events are drawn on their frames (`check_picture.py`).

## Confirmations

- [x] **Every scripted line and action is in the video, in order. Nothing added, nothing missing.**
  - All 20 beats, 41 voice lines (165 words), 63 sync events and 19 timeline segments are in, in script order.
  - The captions have 72 spoken chunks plus 3 KNOCK. captions.
- [x] **Audio plays smoothly from start to finish, with even volume and no jumps.**
  - Every voice clip is 48 kHz (all 41 checked).
  - Clip loudness is -16.209 to -16.192 LUFS by the pipeline's measure (0.017 dB spread). My own re-measure (each clip repeated to at least 4 s, ffmpeg ebur128) gives -16.2 to -15.9 LUFS (0.3 dB spread).
  - The mix's LRA is 3.4 LU (item 6).
  - There is one music bed, the drone, from 0.0 s. It never changes to another piece, so no crossfades are needed. It stops dead with the phone at 45.767 s, as scripted.
- [x] **Music never cuts abruptly and never drowns out voices.**
  - The only music stop is the drone's scripted hard cut at 45.767 s, with a measured 8.00 ms fade (the creator asks for 5-10 ms).
  - Music sits 19.5-19.7 dB under the voice on all 25 lines that have music. Lines 26-41 (B14-B20) have no music, as scripted.
  - The lowest SII is 0.952; no line is under 0.90 and no voice is masked.
- [x] **Final loudness is -14 LUFS, with peaks at or below -1 dBTP.**
  - The MP4 measures -14.0 LUFS (loudnorm -14.03), -1.6 dBTP (at or under -1.0, and the brief's -1.5) and LRA 3.4 LU.
  - mix.wav measures -14.0 LUFS and -1.8 dBTP.
- [x] **Subtitles match the audio.**
  - There are 72 spoken chunks and 3 KNOCK. captions, and never two captions on screen at once.
  - 71 chunks pop on their first word's frame and none pops early. One pops 1 frame late (item 10).
  - Each caption stays up for at least 8 frames (the shortest is B14's 'NOW IT', at exactly 8).
  - All 75 captions were seen on screen with their colour and stroke.

## Items I could not fix, or left as judgement calls

1. **B17: the darkening ramp before the knocks (C4) fails the export check on 2 frames.**
   - What was measured: the edit darkens the picture to 75% over f1745-f1750 and holds it to f1776. In the final MP4, f1747 measures 0.8955 against the planned 0.875 (+0.0205), and f1748 measures 0.856 against 0.8333 (+0.0227). The tolerance is 0.02.
   - The other 30 frames pass. The largest mean difference from the planned picture is 1.44 luma levels (the limit is 2.5).
   - The picture master `render/picture.mp4`, measured the same way, is at most 0.0053 off and passes. So the edit is right, and it is the H.264 encode that lifts these two nearly-unchanged frames.
   - Those two frames come out +0.57 and +0.56 luma levels (out of 255) brighter than the master, on frames that average about 23-24.
   - The encode's own drift, measured on all 1630 dark frames (final over master mean luma): median 1.0065, 95th percentile 1.0159, max 1.0276. f1747 and f1748 sit at 1.0248 and 1.0252, inside that range.
   - The measured factor still falls on every ramp frame, so the ramp shows no flicker or step.
   - Fix tried: an x264 zone over f1745-f1750 at CRF 15. The re-export was 90.55 MB, and the frames measured 0.8987 and 0.8555, so the check still failed.
   - Segment tests with q10 and q14 zones under maxrate 10M did not change the luma either. These are 2-9 KB frames that reuse the frames around them, and a zone barely changes them while the bitrate cap is on.
   - I reverted that change. The final MP4 is the approved file, identical byte for byte.
   - What fixing it would cost: encoding these frames without the bitrate cap (a bigger file, close to the 95 MB limit), or pre-darkening f1747-f1748 in the picture master to compensate, which changes an approved look.
2. **B20: the freeze punch-in is 104.5%, not C5's 120%.** That is the most S12's framing allows while the red circle stays below the top unsafe band (y ≥ 160) and the knob stays above the card (y ≤ 700). 120% needs S12 re-framed and re-rendered, along with the freeze (the creator's call).
3. **B20: the call to action plays over silence.** There is no music bed and no 60 BPM heartbeat under it (E2). This was the creator's decision at the rough cut.
4. **Video maxrate 10M / bufsize 20M instead of Part G's 11M / 22M.** At 11M the file was 99.35 MB, over the repo's 95 MB commit limit. At 10M it is 90.59 MB, with video at 9.46 Mb/s; CRF 20, preset medium and High profile are unchanged. Keeping 11M would mean storing the file outside git or in Git LFS.
5. **Limiter: at most 2.32 dB of gain reduction (E3 aims for at most 2 dB).**
   - The peak reduction is on the hook knock (0.028 s). The limiter takes off more than 0.5 dB on only 0.737 s of the file in total.
   - Master gain is +2.70 dB, and the peak before the limiter is +0.51 dBFS.
   - The WAV ceiling is -1.8 dBTP rather than E3's -1.5, so that the AAC stays at or under the brief's -1.5 dBTP (it measures -1.6). With the ceiling at -1.5, the MP4 measured -1.39 (recorded in `export.py`; I did not re-run it).
   - Less limiting would mean turning down the approved knock take, which would shrink knock 3's already small lead on a phone (item 14).
6. **LRA 3.4 LU (E3 aims for about 1.5).**
   - Per the creator's direction, the voices are left untouched: no compression or other dynamics processing, and one fixed level and speed per voice.
   - The drone stops at 45.8 s, and B14-B20 are voices over digital silence, as scripted.
   - Reaching 1.5 LU would mean compressing the voices or the whole mix.
7. **B04: 'And a peephole that was never there.' ends 0.097 s before the f294 cut (S03 to S04a).** Rule D3 says to list this. The line is not cut off: its clip ends at 9.703 s, and the cut is at 9.800 s. Each voice keeps one fixed speed (the creator's direction), so a wider gap would mean moving an approved cut.
8. **Speech recognition misses on 7 of the 41 clean clips.**
   - The misses: B04 'peephole' heard as PEEP HOLE (0.86), B07 'Mom' as MA'AM (0.67), B08 'Bro.' as ABROAD (0.00), B09 'heard' as HURT (0.75), B13 'couch' as COUCHES (0.83; 1.00 in the mix), B15 'Bro?' as BROAD (0.00) and B16 'bro' as BROTHER (0.50).
   - All 7 are on the unresolved list in `src/voices.py`, after the step-2 respelling and phoneme retries.
   - Their clarity scores are 0.99-1.00, and the creator heard and approved them in the rough cut.
   - Fixing them means changing the voice or the words, both of which are approved.
9. **Layout moves from the step-5 edit, approved with the rough cut.**
   - The script keeps the top label up until the freeze. It is off in S08 from f1176 (B12: Brody's dead phone rises into it; the tally goes off with it) and in S12 (B19-B20: the peephole sits under it).
   - Captions moved off the default y 1210 to keep faces, hands and clues clear: B08 and B11 to y 1362, B12 to y 880, and B14 and B19's S13b part to y 560.
   - The corner clock moves per shot: S11 to (84, 470), and S12 plus the freeze to (670, 370).
   - The corner clock is off during B12's snap punch-in, f1229-1257 (0.97 s), because the name tag sits in its corner; it is back at '3:03 AM' on the S09 cut (f1258). The script keeps it up from B11 to the time-lapse.
   - The KNOCK. sound captions sit off F5's y 760-940, which is not blank in these shots (Brody on the couch, then his sit-up, in S11; the peephole's cracks at y ~790-1000 in S01b): knocks 1 and 2 at y 1340 on the couch front, knock 3 at y 620 above the cracks.
   - The biggest scare's KNOCK. (knock 3, f1827-1841) ends at the next caption instead of holding to the end of B18 (F5), because the copy speaks 15 frames later ('BRODY.' at f1842). The knock counter's red third dot holds the count to the end of B18.
   - Everything stays inside the safe zone. `check_picture.py` found no caption touching a face or a keep-clear area in 1210 frames.
   - It also reports, as information only: the stamp crosses the clock, label and tally while it flies (f1648-1649, f1667-1670); boxes over hair, never faces (the clock over Milo's hair f758-895, the tally f881-895, the bedroom-door arrow over Brody's hair on f1799).
10. **B14: 'CAN MOVE' pops 1 frame (33 ms) late.** The chunk before it, 'NOW IT', needs its 8-frame minimum (F4 step 3). The script's caption chunks can't change.
11. **B14: line 2's audio clip starts at 48.160 s, 7 ms before the f1445 cut (48.167 s).** Its first word starts at 48.193 s, 26 ms after the cut, so no speech crosses it. Only the clip's lead-in plays over the last 7 ms of black.
12. **Format numbers follow the creator's direction:** 74.40 s (A1 says 56-59 s, with hard limits of 50-60 s), 20 beats and 165 words. The direction allows up to about 75 s and 14-20 beats; SCRIPT.md gives the narrator's pace as 2.78 words per second.
13. **AAC bitrate.** Asked at 320 kb/s, it measures 324 kb/s over 0-45 s (the continuous bed), 197 kb/s after the phone dies and 272 kb/s on average. The encoder uses fewer bits on digital silence. Nothing to fix.
14. **The biggest scare's lead on a phone is small.** Knock 3 is the loudest moment at full range by +3.20 dB (-8.0 against -11.2 LUFS momentary, B13's narrator line). With a 250 Hz high-pass it leads by only +0.90 dB (-11.1 against -12.0). It passes. More lead would need a louder knock, which means more limiting (item 5), or a quieter B13 line.
