# Blocky toy-figure video studio

Every video stars blocky toy figures inspired by Roblox avatars: cylindrical heads with
printed face decals, block bodies, glossy rounded plastic, a game-cutscene render. That
look never changes; niches change the story, mood, lighting, sets and sound.

Core rules: `docs/core-rules.md` (numbers in `engine/core.config.ts`).
Niche rules: `formats/<name>/rules.md` (numbers in `format.config.ts`).
Don't read rule files start to finish. Open only the format in use, and only the section
the task needs.

## Making a video
0. NEW FORMAT: I describe the niche → copy `formats/_template/`, write its rules, config
   and template.yaml in the same depth as horror-comedy, render one sample still and one
   voice sample → STOP for approval.
   NEW SERIES: write the bible, build or pick characters, set and voices into
   `projects/<name>/`, show me a cast line-up and the set → STOP for approval.
1. Script given → it is law: follow it line by line, word for word. Idea given → write the
   script with the format's rules → STOP for approval.
2. Write `video.yaml` from the format's template.yaml. Use existing presets, set kits,
   rigs, SFX and music.
3. `audio`. Show me the beat sheet only if a beat moved more than 0.3 s or a line must
   change.
4. `preview` → show me the contact sheet → STOP for approval of the look.
5. `render`, `mix`, `export` → show me the rough cut → STOP for approval.
6. `qa` → fix failures → final + self-check doc → `thumb` + upload text → if it's a
   series, the next part's outline.

## Efficiency
- Make videos by editing video.yaml, not by writing scene code.
- If a video needs something the engine can't do, add it to the engine as a reusable
  preset, set piece or option (or to the format pack if it's niche-specific). Never write
  one-off code in a video folder.
- Never rewrite working engine code unless I ask.
- Don't clear caches. Fix a shot by changing its params; only that shot re-renders.
- After a fix, re-run only the affected stage.
- Don't paste long logs or whole files into the chat. Open a log only for a failure.
- Ask before anything that will take more than about 30 minutes to render.

## Never (every niche)
- The words "Roblox", "LEGO", "minifigure" or "Minecraft" on screen, in prompts or in
  upload text.
- The default-avatar colours (yellow head, blue torso, green legs), the classic smiley,
  catalog items, logos, C-shaped claw hands, a stud on the head, or voxel cubes.
- Real brands, logos or readable text in the 3D world.
- Copying names, designs, maps, mechanics, scenes or lines from real games, films or
  shows.
- Nothing sexual, no slurs, no punching down, no dated memes; keep it 13+ safe.
- Paid or cloud services, a different TTS, AI images or AI video without asking.
- Cloning or imitating a real person's voice.
- Reporting a measurement that wasn't actually run, or hiding a judgement call.

## Always show visuals in the chat

The creator wants to SEE every visual, not just get a file path.

- Whenever you create, render, download or receive any image, video, GIF, storyboard, contact sheet, thumbnail, cover, reference sheet, animatic or other visual sample in this project, show it in the chat right away with `SendUserFile` (`display: "render"`). Do this for every sample, including drafts and test renders, as soon as it exists.
- Send related images together in one call, captioned with what each one is (for example "S03: Milo finds the rules"). If there are many, send a contact sheet first, then the individual frames.
- For video, send the MP4 itself, plus a still or a contact sheet of its key frames.
- Keep the visuals in the repo (for example `projects/<project>/<video-id>/preview/`) so they survive the session, and commit them.
- Say plainly what each visual is: a local 3D storyboard mockup, an AI-generated sample (name the tool), or a final frame. Never present a mockup as AI-tool output.
