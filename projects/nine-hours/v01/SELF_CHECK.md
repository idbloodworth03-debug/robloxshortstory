# Nine Hours, Part 1 ("The Star at Noon") self-check, final build

**File:** `final/nine-hours-v01.mp4`.
- 44.267 s, 1080x1920, 30 fps, 1328 frames.
- Video: H.264 High, yuv420p, 2,040 kb/s.
- Audio: AAC LC, 48 kHz stereo, asked at 320 kb/s. The file averages 319.3 kb/s. QA's per-second count gives
  120–344 kb/s (the limit is 352).
- 13,105,213 bytes (13.1 MB), md5 `1594c2e0268242b491e345ac02cf596b` (re-rendered after the bridge fix, item 12).

**Sources:**
- **Picture:** local three.js 3D animation and a local edit, not AI video.
- **Voice:** Kokoro TTS, run locally. Teo narrates every line: am_adam at speed 1.2 with tempo 1.14 (about 1.3x,
  pitch kept), no effects, the same as Egg Town and the Tower. Nobody else speaks.
- **Music:** your own uploaded track (`mood: story`) under the whole video, unchanged in speed and kept low.
- **Sound effects and ambience:** synthesized locally, not AI.

**Checks:** `npm run -s video -- nine-hours v01 qa` gives **33 pass, 0 fail** of 33 (`final/qa-report.md`), re-run on the re-rendered final.
- The rough cut you approved failed 6 checks: sfx-sync, beat-length, label, peak, layout and grounded (grounded
  was skipped because the probe hadn't been run).
- Fixing the peak then broke 2 more checks for one run each: encode and sii.
- All of them are fixed in this build (see ✅F).

**Key:**
- ✅ pass.
- ✅F failed in QA, fixed, and re-checked in this build.
- ⚠️ judgement call (see the numbered items).

**Shots:** 31 main shots and 1 insert over 23 beats (`shots` check: 28–70 main, at most 10 inserts).

## Per-beat table

| Beat # | Line matches script word for word? | Correct speaker? | Action matches script? | Emotion matches? | Audio clean (no gap/click/cut-off)? | Synced (action during its line)? | Character looks the same as bible? | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 (hook, S01, 0.00–1.77) | ✅ L01 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The square at noon, busy and normal; Teo at the well, Pip and Biscuit beside him; the mountain and the observatory behind. Hook: 1.65 s spoken, 8 words (limit 2.4 s, 10 words). ✅F Biscuit moved from in front of the pair to beside them, so the caption no longer covers his face (item 4). |
| 2 (hook2, S02, 1.77–3.40) | ✅ L02 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | People stop and look up: one tiny bright point over the mountain. Sparkle +20 ms in the MP4. The label "IN THIS TOWN..." comes up on the first cut (frame 53). ✅F It now runs to the last frame (`to: end`); before, it stopped short. ⚠️ Speech recognition 88% (item 2). |
| 3 (S03, 3.40–4.20) | ✅ L02b | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | "In daylight.": the point of light over the observatory, blue sky, birds circling. |
| 4 (S04, 4.20–5.93) | ✅ L03 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Pip waves at the star with Biscuit; her face changes to happy on "pretty"; the market busy again behind. |
| 5 (S05, 5.93–7.13) | ✅ L04 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Every roof empties; the whole flock lifts off at once. Flock takeoff +6 ms in the MP4. ✅F Re-timed so beat 6 is long enough (item 6). |
| 6 (S06, 7.13–8.33) | ✅ L04b | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The flock streams away toward the hills; the square looks up. ✅F It was 1.07 s; it is now 1.20 s (the minimum), and nothing after it moved. The second flock sound was removed: it fought the first for the sync check. |
| 7 (S07, 8.33–9.70) | ✅ L05 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Farmer Odd hauls on a rope; two goats stay planted in the barn doorway. Goat bleat +1 ms. ✅F Patch moved out from under the caption (item 4). |
| 8 (S08, 9.70–11.10) | ✅ L05b | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Patch barks straight up at the sky; the barn and the farmer behind. Two barks, +2 ms each. ✅F The camera moved so Patch's face clears the caption (item 4). |
| 9 (S09a–S09b, 11.10–12.67) | ✅ L06 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Teo hauls the bucket up onto the well's lip; insert: thin steam off the water; his hand snaps back. |
| 10 (S10a–S10b, 12.67–15.40) | ✅ L07 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Three o'clock: long shadows in the square; then the bakery shelf, cups and plates hopping. ✅F The cup rattle moved to "started" so its start doesn't land on a word. |
| 11 (S11a–S11b, 15.40–18.23) | ✅ L08 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The astronomer bursts out of the observatory and runs; a tiny figure on the zigzag path down. ✅F His run used to float 12 units off the mountain top (S11a) and sink 0.27 into the path (S11b); both runs were re-routed (item 5). |
| 12 (S12a–S12b, 18.23–20.60) | ✅ L09 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | He whispers to the Mayor by the well; she goes pale (shocked face on "went"); the crowd edges in. |
| 13 (S13a–S13b, 20.60–22.90) | ✅ L10 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The Mayor swings the big bell; high wide as people pour in from every street. Bell +0 ms, crowd gasp +13 ms, heartbeat −2 ms. ✅F Bell lowered 2 dB so the peak is the loudest moment (item 1). |
| 14 (S14, 22.90–24.33) | ✅ L11 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ⚠️ | Slow tilt up from the gathered crowd to the point of light. ✅F ⚠️ Teo and Pip were taken out of this shot: as the camera tilted, their faces slid down through the caption (item 3). ⚠️ Speech recognition 83% (item 2). |
| 15 (peak, S14–S15, 24.33–26.10) | ✅ L12 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | 0.6 s of silence (fx and music at exactly 0), then the hit: the glowing rock with its tail over the mountain. ✅F The peak is now the loudest moment: −10.4 LUFS momentary, against −11.3 anywhere else (item 1). ⚠️ L12 clarity 0.86 (item 1). |
| 16 (S16a–S16b, 26.10–28.00) | ✅ L12b | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | High wide of the valley with the meteor hanging over it; Teo (scared face) and Pip in the crowd, Pip grabs his sleeve. ⚠️ Speech recognition 80% (item 2). |
| 17 (S17, 28.00–29.37) | ✅ L13 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | High wide: the one road out of the gate, across the river, into the hills. |
| 18 (S18, 29.37–30.67) | ✅ L13b | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The narrow stone bridge, empty; people heading for it. |
| 19 (S19a–S19b, 30.67–33.47) | ✅ L14 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The whole town inside the gate with carts, bundles and goats; Gran with her whistle, Teo, Pip; then carts pushing out toward the river. Goat bleat −16 ms, chicken cluck −11 ms. ✅F Cluck moved off a word ("cart", −0.02 s). |
| 20 (S20, 33.47–34.83) | ✅ L15 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The jam at sunset, from above the river. |
| 21 (S21a–S21b, 34.83–37.70) | ✅ L15b | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The crates cart drops onto its side, wheel off (the farmer's face goes shocked on "wheel"); three goats eat the hay off the next cart. Wood crack −1 ms, chomp +0 ms. ✅F Last goat bleat moved to "goats". |
| 22 (S22a–S22b, 37.70–40.27) | ✅ L16 | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | Teo on the riverbank looks along the jam to the stuck bridge, then turns up to the meteor over the mountain. ✅F S22b: Teo moved back beside Pip so his face sits under the caption (item 4). |
| 23 (CTA, S23, 40.27–44.27) | ✅ CTA | ✅ V.O. | ✅ | ✅ | ✅ | ✅ | ✅ | The jammed bridge, the town and the meteor in one frame; Teo small on the bank looking up. Freezes under the end card "10K LIKES = PART 2" for 4.00 s. |

## How each column was checked

**Line:**
- The 23 voice clips are generated from the script lines in `video.yaml`: L01–L16 (some split into two beats with the
  same words) and the approved CTA, in order.
- `captions-spell-script` passes: the 78 caption chunks spell all 23 lines exactly, in order.
- Offline speech recognition (local) scored 20 of 23 clips at 100% and the rest 80–88%. Item 2 has the details.

**Speaker:**
- The `one-voice` and `narrator-only` checks pass: teo, am_adam.
- Everyone else is silent and acts (direction 3). The animals and the crowd are sound effects.
- Teo narrates, so nobody needs to lip-sync; the decals don't move.

**Action:**
- I compared each shot's moves with the script on the preview contact sheet, the key-frame sheet
  (`final/keyframes.jpg`) and the frames I pulled for each fix (`final/qa-fixes/layout-fixes.jpg`).
- This is a visual check, not a measurement.

**Emotion:**
- Every line is the same voice at the same speed with no emotional delivery (your rule). The `no-whisper` check passes.
- Emotion is carried by body moves and face swaps written into `video.yaml`: Pip happy, the Mayor shocked, the
  farmer shocked, the astronomer scared, Teo scared.

**Audio clean:**
- The mix reported no errors (6/6).
- Stem peaks: voice −5.02, fx −3.32, music −19.76 dBFS, all below 0.
- The master limiter takes 1.09 dB (the rule is 2 dB or less).
- Each of the 7 hard stops is an ambience bed ending through an 8 ms fade: four on cuts, one as the birds leave
  (6.24 s), one on "cups" (13.60 s) and one into the silence before the peak (24.35 s). The music runs start to end.
- The scripted silence before the peak (24.35–24.95 s) holds the fx and music at exactly 0 (`silence` passes).
- I can measure but I can't listen, so this column is measured, not heard.

**Synced:**
- `sfx-sync` measured on the MP4: every sound effect lands within ±33 ms of its mark. The widest are the rumble
  swells (+33 ms) and the whoosh (+25 ms).
- `av-sync`: the MP4 and the mix line up at +0 samples at 0.09, 15.49, 24.95 and 36.08 s.
- Actions are placed on line and word marks in `video.yaml`, for example Pip's smile on `L03@pretty` and the
  Mayor's face on `L09@went`.

**Bible look:**
- `locked-creatures` passes: Biscuit, Patch and the three farm goats each keep one face.
- The cast's colours and costumes match the line-up you approved, checked on the key-frame sheet.
  - Teo: rust tunic, slate trousers, curly near-black hair.
  - Pip: teal dress, pigtails, red shoes.
  - Gran: brown tunic, short white hair, the whistle on its cord.
  - The Mayor: wine robe with gold trim, auburn bun, gold chain.
  - The astronomer: night-blue robe, grey hair, round glasses.
  - Farmer Odd: straw hat, moss-green tunic. Patch: white with a brown eye patch. Biscuit: tan goat, red collar.
- No default-avatar colours, logos or readable text appear in the 3D world.
- `grounded` passes: 32/32 shots probed every 3 frames, now for the cast and every background figure (654
  figure-shots of background life, 40 of cast). 0 floats; 0 sinks past the limit. 45 short dips remain, all
  background walkers on flat ground (item 12).

## Five confirmations

1. **Every line and action is in, in order, with nothing added or missing.**
   - 23 lines in 23 beats, over 31 main shots and 1 insert.
   - The 78 caption chunks spell all 23 lines exactly, in order.
   - The 22 sound effects, 8 ambience beds and 1 music bed are all in the cue sheet with no errors.
2. **The audio is smooth, with even volume.**
   - 48 kHz throughout. LRA 1.3 LU.
   - Every voice clip peaks at −5 dBFS.
   - Every hard stop uses an 8 ms fade.
3. **The music never cuts abruptly or drowns the voices.**
   - The music bed runs start to end with no stops.
   - It sits 21.5–22.6 dB under the voice on all 23 lines (range 20–23).
   - Clarity score (extended SII) is 0.86–1.00 over 23 lines.
     - The lowest is L12 at 0.86, right after the peak hit (item 1).
     - Every other line is 0.93 or higher; the target is 0.90.
4. **The MP4 is −14 LUFS with peaks at or below −1 dBTP.**
   - −14.0 LUFS integrated.
   - True peak −1.40 dBTP in the MP4 (−1.53 in the mix).
   - LRA 1.3 LU.
5. **The subtitles match the audio.**
   - 78 chunks; the shortest is 8 frames.
   - Never two at once.
   - 1 pushed late within the limit; every line is captioned.
   - Layout: 2,924 boxes on 1,328 frames are all inside the safe zone, with no overlaps and clear of faces.

## Items I could not fix, or left as judgement calls

1. **The peak, and L12's clarity (0.86; target 0.90, QA fails below 0.80).**
   - The format needs the peak to be the loudest moment in the video. In the rough cut it was not: −11.6 LUFS
     momentary at the peak against −11.2 at the bell (B13).
   - Now: −10.4 at the peak against −11.3 anywhere else. Measured by QA, and again with ffmpeg's ebur128 on the mix.
   - What changed: the heavy hit at the peak became a short fire-roar burst (0.45 s, gone before L12 starts), on top
     of the slam and the rumble. The bell is 2 dB lower (−10).
   - A longer roar (1.6 s, like the Tower's) made the peak louder but dropped L12 to 0.51, a QA fail. The short burst
     is the compromise: L12 starts 0.3 s after the hit and still has some of the burst's tail and the rumble under it.
   - The caption carries the line. Alone, the voice scores 1.00.
2. **Speech recognition scored 3 lines under 100%.**
   - L02 at 88%: "new star." heard as NEW STARTED.
   - L11 at 83%: "a star." heard as A START.
   - L12b at 80%: "tonight" heard as TO NIGHT, and an extra BUT at the start.
   - The rest are filler words the recogniser adds at clip edges (BUT, AND, THEN), which the score ignores.
   - In each case the extra sound falls inside the word's own time slot. The clips are the script text, unedited, at
     the locked voice and speed, so I made no change. I can't listen to confirm.
3. **Teo and Pip are no longer in S14** (the tilt up to the star, before the peak).
   - This is a visible change after you approved the rough cut, so I'm flagging it.
   - In S14 the camera tilts up from the crowd to the sky, so every face in the shot slides down the frame through the
     caption. The caption picks one height for the whole shot, and none was clear.
   - I tried moving them nearer the camera so their faces started below the caption. That passed QA, but their heads
     then filled the bottom third of the frame, against your zoom-out direction. So I took them out.
   - The shot is now the gathered crowd looking up. Teo and Pip are back two shots later (S16b), looking up from the
     crowd.
4. **Other shots re-staged in QA** so captions stay off faces. All are blocking or camera changes in `video.yaml`;
   only those shots re-rendered:
   - S01: Biscuit beside Teo and Pip instead of in front of them.
   - S07: Patch moved further back; the camera aims a little lower.
   - S08: the camera moved further back and aims lower.
   - S22b: Teo a step further back, beside Pip.
5. **Floating and sinking (the probe).** In the rough cut the astronomer floated 12 units over the mountain top in
   S11a (his run went past the edge of the flat top) and sank 0.27 into the path in S11b. Both runs were re-routed:
   S11a now runs along the rim, and S11b starts past the mountain's foot with its floor set to 0.08. All 32 shots
   now pass.
6. **Beat timing.** Beat 6 ("All of them, at once.") was 1.07 s; the format's minimum is 1.2 s. Beat 4 gets 0.05 s
   of tail, and beats 5 and 6 a 1.2 s minimum. Beat 7 still starts on frame 250, so no later shot moved.
7. **Sound changes in QA**, all in `video.yaml`:
   - Removed: the second flock takeoff (beat 6), a goat bleat in beat 7 and the crowd gasp at "meteor". Each sat on
     top of another sound or a word, and the sync check couldn't time it.
   - Moved: the cup rattle to "started", the chicken cluck just before "cart", the last goat bleat to "goats".
   - The birds bed is 3 dB lower (−45). With the louder peak, the export's busiest audio second had gone 1–2 kb/s over
     the encode limit, and it was the opening second, where the birdsong is.
8. **The runtime is 44.27 s**, under the format's 55 s minimum. You approved a 40 s minimum for this series
   (`project.yaml`), so the `runtime` check uses 40–95 s.
9. **The like goal is 10K.** It comes from the approved CTA and the end card. Part 2 goes up by its deadline either
   way (see `POST.md`).
10. **The thumbnail is a fresh render of S15 with only the camera changed** (Part I): raised, pulled back, and aimed
    up and left. In the shot itself, the meteor sits behind where the hook text goes.
11. **Engine additions made for this video (reusable, as CLAUDE.md asks)**, all in earlier commits of this series:
    - Background life on any outdoor shot (`life:`): walking, chatting townsfolk, chickens, goats, dogs, crowds, and
      cues to look, run or scatter.
    - Props: barn, bucket, cup shelf, rope, and a `fog` option on the meteor so it doesn't fade to sky colour.
    - Light rigs: `shadow` and `key` options on `day.exterior` and `sunset`.
    - Sounds: rumble, cups.rattle, goat.bleat, chicken.cluck, dog.bark, flock.takeoff, wood.crack.
    - Rumble and cups.rattle are on the mix's list of sounds that swell in on purpose, so its onset check skips them.
    - Footing for background life, and a ground probe that covers it (item 12).
12. **People walking through the bridge (your note on the final; fixed and re-rendered).**
    - What was wrong, measured with the probe once it covered background life:
      - S20–S23: the front of the queue stood on or inside the bridge's side walls for whole shots (0.3–0.48
        units into the stone).
      - S19a, S21b, S23: feet inside carts.
      - S18: walkers cut straight across the river bank and the water to reach the bridge.
      - S17: townspeople floated 0.9 on the floor of a cottage the camera had hidden.
    - Why QA missed it: the probe only measured the named cast. Background figures weren't checked.
    - What changed in the engine (`engine/render/life.js`, `engine/render/runtime.js`), for every set:
      - A background figure is only placed where it has room to stand. That means solid ground under both feet, no
        water, no step up or down, and no wall or prop within 1.25 units.
      - Walks are checked every 0.25 units, looking 0.8 ahead. A walk stops short before a step taller than 0.35,
        water, a wall or a prop.
      - A walk that must cross water uses a crossing the set names (`bridge_near` / `bridge_far`). Walkers line
        up at the near end and walk over.
      - Everyone follows the floor height as they walk, so people go up and over the bridge's hump.
      - Ground props such as carts count as obstacles.
      - Cottages the camera hides are hidden before anyone is placed.
      - Placement checks the ground against a tiled copy of the set, so the extra checks don't slow the render.
      - The probe now measures every background figure (`life:<key>`) and names the surface under the worst foot.
    - Side effects, so you know before you watch:
      - Crowd spots are seeded, so most background people stand in different places than in the cut you approved.
        The cast, camera, timing, audio and captions are unchanged.
      - A few crowd members had no safe spot and are left out. Placed of asked: S19a 43/44, S19b 29/32, S20 39/44,
        S21b 12/14, S22a 43/44, S23 40/44. S17, S18, S21a and S22b are full.
    - ⚠️ Left alone: 45 dips of 0.26–0.42 lasting 1–3 frames (one or two probe samples), all background walkers on
      flat ground (41 in S13b's crowd rush, 4 in S01, S02 and S04). They come from the walk's stride: the leg
      swings and the step drops a little, which is the same motion the cast uses. QA allows 0.5 for 0.4 s, so they
      pass. I didn't change the walk, because that is shared engine code.
    - Before and after, same frame numbers: `final/qa-fixes/bridge-before-after.jpg` (S20, S21a, S22a) and
      `bridge-before-after-2.jpg` (S17, S18, S19a, S23). The thumbnail was re-rendered too (9/9), with only its
      background crowd moved.
