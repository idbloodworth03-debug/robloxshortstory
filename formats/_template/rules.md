# [FORMAT NAME] format rules

**The blank format pack.** Copy `formats/_template/` to `formats/<your-niche>/` and fill in every section below. A format pack is the niche half of the rules: everything a story time, comedy skit, drama or any other niche needs on top of `docs/core-rules.md`. The horror-comedy pack (`formats/horror-comedy/`) is the worked example: each section here says what it holds there.

A pack has three files:
- `rules.md` (this file): the niche's rules in words, in the creator's voice where they exist.
- `format.config.ts`: every number from those rules, merged over `engine/core.config.ts` (objects key by key, arrays and values replaced). Nobody retypes a number: code reads it from `cfg`. An empty pack loads as "core rules only".
- `template.yaml`: the `video.yaml` a new video starts from (`npm run new -- <project> <video-id>`), following this niche's beat map.

Rules of thumb for writing one:
- Keep it to what differs from the core. Never restate a core rule; say which core rule you override and why.
- Every number in `rules.md` gets a key in `format.config.ts`, with a short comment naming its rule (`// A2`).
- Every "the build fails if" rule becomes a `buildFail` entry (see the check list at the end of `formats/horror-comedy/format.config.ts`; a new check name needs the qa stage to implement it).
- The figure style, materials, render, safe zones, captions look, export and QA are fixed by the core in every niche.

## DIRECTION AND PRECEDENCE

Must define: whether any creator direction overrides the rules below, and which core rules this format replaces.
- Horror-comedy: "MY DIRECTION FROM PART 2 ON" overrides every rule that conflicts (pacing, voices).
- Config: none; say it here and put the resulting numbers in the keys they change.

## THE FORMULA (what every video feels like)

Must define: 5-8 lines a writer reads first: who tells the story, the core relationship, where the tension or the laughs come from, how a video ends, and the look in one line.
- Horror-comedy: a deadpan narrator, a fearless friend, a threat shown in parts, the rules as plot, a freeze on the danger with a like-goal card.

## PART S: THE SERIES BIBLE (if the niche runs as series)

Must define: the sections every project's `bible.md` has (premise, tone, episode format, narrator and voice cast, characters with identity locks, the setting, the style paragraph, running gags, the season arc, the like-goal plan, a do-not-copy list), and what carries from part to part in `carry.yaml` (tallies, running gags, the next part number, open threads).
- Config: `buildFail` entries for the bible's "the build fails if" list.

## PART A: STORY

### A0. The engine
Must define: what drives every video (a rule list, a goal, a misunderstanding, a choice) and what runs across a series.

### A1. Length and pace
Must define: the runtime, the narrator's words per second (and the per-beat maximum), the beat count, spoken-beat length, and shot and insert counts.
- Config: `length.seconds`, `pace.narratorWps`, `pace.maxWps`, `pace.beats`, `pace.beatSeconds`, `cuts.*`, `timing.*` (gaps between lines and sentences). The core defaults are a 50-60 s Short at 2.5-2.9 w/s with 14-20 beats.

### A2. Beat map
Must define: the beat slots in order, each with its share of the runtime and its job. `label:` in `video.yaml` names a slot.
- Config: `beatMap: [{ slot, from, to | at, job }]`.

### A3. The first 3 seconds
Must define: what frame 1 shows and sounds like, how fast the first line starts, the hook's maximum length, and what the 3-6 s window must do.
- Config: `hook.*` (maxSeconds, maxWords, narratorStartMax, ...).

### A4. The narrator
Must define: who narrates, person and tense, personality, signature line patterns, whether the narrator is ever on camera, and limits (pauses, repeated openers).
- Config: `roles.narrator.*`.

### A5. Cast roles
Must define: every role the format uses (for example hero, friend, rival, parent, teacher, villain), each with its job, personality, line budget, caption colour, decal rules (which decals, locked or not, blinks or not), signature colour treatment and voice rules. Say how many roles may appear at once.
- Config: `roles.<role>.{ caption, look, decals, lines, voice, props }`, `cast.maxPerShot`.

### A6. The antagonist or obstacle
Must define (if the niche has one): what it is, what may be shown of it and when, how it moves and what it must never do, and its numbers (gaps, reveal timing).
- Horror-comedy: the threat, shown only in parts, never moving on screen or touching anyone (`threat.*`).

### A7. Comedy and tone
Must define: the laugh rate or the tone balance, where jokes may and may not go, which joke types work, and what is off limits beyond the core's content rule.
- Config: `comedy.*` (window, frequency, punch-ins).

### A8. Plants and payoffs
Must define: how setups are planted and paid off on screen (written overlays, rewatch details, comment bait).
- Config: `plants.*`.

### A9. Originality
Must define: the niche's own IP check list (well-known works in the genre to stay clear of) and its freshness rule per video. The core already forbids copying, real brands and the banned brand words.

### A10. Ending and CTA
Must define: how a video ends (a freeze, a punchline, a reveal), the CTA line pattern and length, and the end card text.
- Config: `endCard.*`, `post.freeze.*` (if it freezes), `cliffhangerTypes` (if it rotates endings).

## THE LOOK (B1, B3, B4, B6: palette and mood)

Must define: the palette and mood words for B1's paragraph (the figure style itself is fixed by the core), how each role is coloured, which decals each role gets, and the light moods: the rigs, colours and levels, and the default grade.
- Config: `lightMoods`, `post.grade`, `roles.<role>.look`, `roles.<role>.decals`.
- Horror-comedy: the blue-black night with warm practicals and cold phone glow; grade `night`.

## CAMERA, SHOTS AND ACTING

Must define: the opening shot sequence, any role acting rules (for example a role that never blinks), the niche's signature reveal effects, and the ending sequence (freeze, end card) with its numbers.
- Config: `post.freeze.*`, `cuts.*`, role keys.

## VOICES

Must define: each role's voice rules (one speed or fitted per line, allowed effects, whisper or not, pitch or not). The core allows per-line speed fitting and the whisper; a format may switch them off.
- Config: `voices.fitSpeed`, `voices.whisper.allowed`, `voices.pitchSemitones`, `voices.allowedFx`, `voices.fx`, `roles.<role>.voice`.

## MUSIC AND SOUND

Must define: the music moods (which registry mood plays each, its level, where it stops dead), where music drops out, any scripted silence, the biggest hit and the end sting, and the niche's sound palette.
- Config: `music.moods`, `music.hardCutOn`, `scare.*` (or your own name for the peak), `sfxPalette`.

## CAPTIONS: ROLE COLOURS

Must define: each role's caption colour and style (italic, jitter, size). The core fixes the look, white for the narrator, yellow key words, red danger words and at most 2 colours on screen.
- Config: `captions.colours`, `captions.styles`, `roles.<role>.caption`.

## OVERLAYS

Must define: which overlays the format uses (label, tally, stamps, readout, counter, progress, corner pops, name tags, sound captions, lists, tracked text, reveal, end card) and their text patterns. The core fixes their sizes and positions.
- Config: `overlays.use`, `overlays.text`.

## THUMBNAIL HOOK STYLE

Must define: the hook text style (colours of the two lines, size ratio) and what the hottest spot of the image is.
- Config: `thumb.hook.*`.

## UPLOAD TEXT

Must define: the title patterns, the genre line, the story lines in the description, and the genre hashtags. The core fixes the length limits, the like-goal rules and honesty.
- Config: `upload.*`.

## QA ADDITIONS AND BUILD-FAIL RULES

Must define: every "the build fails if" rule of the niche, and any extra review step.
- Config: `buildFail: [...core.buildFail, { id, check, params, message }, ...]`. A param written as `'cfg.a.b'` is read from the merged config at check time.

## NEVER DO THESE

Must define: the niche's own never list (the core's applies anyway).
