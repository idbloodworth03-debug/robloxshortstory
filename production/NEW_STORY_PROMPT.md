# Prompt: make another story like "Don't Open The Door" Ep 1

**How to use it**
1. Start a new Claude Code session on this repo. Pick the `robloxshortstory` environment, whose setup script installs the renderer, the voices and the speech checker.
2. Copy the prompt below and fill in the `[brackets]` under **My idea**. Delete any lines you don't need.
3. Send it. Claude will stop at three points (the story, the look, the rough cut) and wait for your OK before the long renders.

For **Part 2 of Don't Open The Door**, use the short version at the bottom.

---

```text
Make a new horror-comedy short in the same style, and with the same free local pipeline, as "Don't Open The Door" Episode 1 in this repo.

MY IDEA
- Series: [new series name, or "Don't Open The Door"]
- Episode: [1, or Part 2, ...]
- Hook / premise: [one or two sentences, e.g. "Every night the elevator stops at a floor that doesn't exist."]
- Characters: [reuse Milo and Brody exactly as they look now / new characters: describe them]
- Setting: [where it happens]
- Like goal for the next part: [e.g. 500 likes]

FORMAT (same as Ep 1)
- Vertical 1080x1920 at 30 fps, 50-60 s (always under 60), for YouTube Shorts and TikTok.
- A hook line in the first 1.5 s, something new every 5-8 s, a joke about every 10 s, a cliffhanger freeze-frame, then a spoken like-goal call to action with an end card ("[N] LIKES = PART 2") for the last ~4.5 s. The last sound should loop cleanly into the first.
- Narrator: Kokoro TTS am_adam ("voice F"), fast but not too fast (about 3.3 words per second, 150-180 words). Other characters get their own Kokoro voices.
- Burned-in, word-timed captions: 1-3 words per chunk, all caps, Inter Black, key words in colour. Keep them inside x 80-920, y 160-1420, never two at once, and each chunk up for at least 8 frames.
- Blocky, glossy toy-figure characters with a Roblox-like look. The word "Roblox", or any real brand, never appears on screen or in the upload text. No copyrighted music or sounds.

REUSE WHAT IS ALREADY HERE (don't rebuild it)
- Read README.md, CLAUDE.md, series/dont-open-the-door/SERIES_BIBLE.md and the whole series/dont-open-the-door/ep01 folder first. Ignore the paid AI-video / ElevenLabs / CapCut parts of production/PRODUCTION_GUIDE.md: we make everything locally now.
- Story source: copy ep01/src into the new episode folder and edit data.py. build.py writes beats.json, SCRIPT.md and SHOTS.md, and tools/make_captions.py checks the timing.
- Picture: the three.js tools in tools/storyboard. lib/figures.js has the characters, lib/set.js the apartment, lib/anim.js the motion helpers. render.js makes stills; animate.js and render_timeline.py make the animated shots, frame-exact to the sync events in src/timeline.py.
- Sound and edit: tools/animatic. make_animatic.py does the voices, captions, overlays and the final --clips build. sound_design.py synthesizes every effect and the music. align_words.py gives offline speech-recognition word times. check_sound.py checks sync, silence, loudness and voice clarity.

STEPS (show me every visual in the chat as soon as it exists, per CLAUDE.md)
1. Write the script and beats: spoken lines, on-screen text, shots, sound cues and timing. Give me the story in a few lines, then STOP for my OK.
2. Storyboard: a 3D still for every shot, plus a contact sheet and a map of the set. STOP for my OK on the look.
3. Rough cut: the storyboard with the real voices, captions and sound. STOP for my OK.
4. Animate every shot, render the clips, and build the final video with make_animatic.py --clips.
5. Check it before showing me. Run check_sound.py on the MP4: every sync event within 1 frame, every voice line clear, -14 LUFS, true peak at or below -1 dBTP. Run the caption and layout checks. Make a contact sheet of every shot. Have one independent review each of picture/continuity, sound/sync, captions/overlays and "first-time viewer + platform specs", and fix whatever they show is real.
6. Send me the MP4 and the key-frame sheet, write POST.md (title, description, hashtags, pinned comment), then commit and push.

RULES
- $0: no paid APIs, no API keys, no paid AI video. Everything renders on this machine.
- Don't redesign characters I've already approved; reuse them exactly.
- Lessons from Ep 1. Build them in from the start:
  * Most viewers hear it on a phone speaker. Every important sound (knocks, hits, heartbeats) needs real energy above ~200 Hz, not just sub-bass: test with a 250 Hz high-pass. The biggest scare must be the loudest sound on a phone too.
  * Keep hits clean. Saturated or distorted noise under the narrator sounds like the speaker breaking up.
  * A caption on screen for under 8 frames can't be read. A sound caption the story depends on (like the third knock) must stay up long enough to count with the sound off.
  * Keep captions and overlays off faces, hands and plot clues. Keep the freeze/cover frame sharp; darken only behind the end card.
  * Keep the final MP4 under 100 MB (GitHub's limit): crf ~20, maxrate 11M.
- Multi-agent runs use up my usage limit fast. Keep it to a few agents at a time, and tell me before starting anything that will take hours.
```

---

**Short version for Part 2**

```text
Make Part 2 of "Don't Open The Door", picking up right where Ep 1's cliffhanger stops (Brody turning the closet knob, the glint inside). Use the same characters, set, voices, format, pipeline, steps and rules as Ep 1. Read production/NEW_STORY_PROMPT.md and follow its FORMAT, REUSE, STEPS and RULES sections. Like goal for Part 3: [N] likes. Story ideas I want in it: [your ideas, or "suggest 3 options first"].
```
