# HOUSE RULES: blocky toy-figure sci-fi shorts

**The sci-fi-short format pack.** Vertical narrated science-fiction shorts for YouTube Shorts and TikTok, about a
minute to a minute and a half long. Each one opens on an ordinary town fact ("In this town, there was one moon."),
breaks it with something impossible, and plays a complete mystery: the clue only the hero can read, a plan against the
clock, and a twist that opens Part 2. Every video meets `docs/core-rules.md` first, then this file.
- The numbers are in `formats/sci-fi-short/format.config.ts`.
- The build-fail list (Part S) is that file's `buildFail`, which the qa stage runs.
- A new video starts from `formats/sci-fi-short/template.yaml`.

Precedence:
- **The creator's direction (below) comes first.**
- Then this file, then `docs/core-rules.md`.
- The project's `bible.md` (Part S) and, for a series, `carry.yaml` add the story's own rules.
- Lines in quote blocks are engine notes, not the creator's rules.

## WHAT THIS NICHE IS

- Small-town science fiction told by one kid: the world is ordinary and cosy, then one impossible thing appears over
  it (a second moon, a door in the sky, a signal from tomorrow). The grown-ups explain it away or hide; the kid
  notices the pattern; the kid's odd skill or keepsake is the only key; the town ends up helping; the answer is a
  twist that is bigger than the problem.
- The pull is the mystery, not jump scares: each beat answers one question and asks a sharper one, and the last line
  asks the question Part 2 answers.
- We take that shape only. No characters, ships, aliens, gadgets, worlds, lines or scenes from any film, show, game
  or book (A9).

## THE CREATOR'S DIRECTION (overrides every rule below that conflicts)

1. **About a minute to a minute and a half** (December 2026, after the 172 s Tower video: "This is terrible. Way too
   long. ... keep it at around a minute - minute thirty"). The whole video, end card included, runs 55–95 s; aim for
   65–80 s. A long story is cut down to its strongest line of cause and effect, never sped up.
2. **A science-fiction plot.** The impossible thing is real and physical (a ship, a signal, a machine, a door), it
   follows its own rules, and it is never explained away as a dream.
3. **Only the narrator speaks; everyone else is shown.** ("don't have anyone else's voices in it besides the
   narrator, but show other characters.") Other characters act and react on camera. When someone says something that
   matters, the narrator quotes it: "He said, 'You read it.'"
4. **The voice stays the same the whole time:** Kokoro `am_adam` at Kokoro speed 1.2 and tempo 1.14 (about 1.3x,
   "1.3 is perfect"), one level, no whisper, no pitch change, no emotional delivery. Write lines that work read flat.
   The creator's background track (`file:story-bg`) under the whole video, low, at its own speed.
5. **An "In this town" opening.** The first line starts "In this town", in the narrator's voice; it states the normal
   thing that is about to break.
6. **Standing direction from earlier series:**
   - Show what a line names, when it names it: if the narrator says "the bell", the shot is on the bell.
   - Nobody floats, sinks into a floor or passes through a prop (the `grounded` QA check and the contact sheet).
   - Spaces have believable scale: a huge thing is shot so it looks huge, an inside is as big as its outside.
   - No paid services, no cloud TTS, no AI images or video. Say what will be installed before installing it.
7. **Zoom out; the world is alive behind them** (December 2026: "zoom out a little more you are too zoomed in on the
   character there needs to be background development and things happening in the background. People moving
   around, animals, things like that"):
   - Default to medium-wides and wides (vertical fov 58-80 deg): a character fills at most about a third of the frame
     height. Mediums only for a beat that needs the face; close-ups only for a reveal or the twist, and never two in
     a row.
   - Every outdoor shot (and every crowded indoor one) has background life: townsfolk walking, carrying, chatting,
     working, and animals (chickens, goats, a dog, a cat, birds overhead), moving the whole shot, kept off the main
     action's line and out of the caption band. Background life never steals the eye from the line's subject: smaller,
     slower and dimmer than the action.
   - Where the story allows, the background tells the story too (the traffic jam, the crowd looking up, the
     animals running before the people do).

## THE FORMULA (what every video feels like)

- One kid tells it, a little dry, never panicked, as if it really happened to them.
- Line one is the ordinary fact. Line two breaks it. From then on, every beat is one new fact or one new picture.
- The grown-ups are not stupid, just wrong: they explain it away, then hide.
- The hero notices what nobody else does, because of one thing planted early (a skill, a keepsake, a habit).
- The decoded clue is shown step by step on screen (letters, a pattern) so the viewer decodes it with the hero.
- The plan uses only what the town already has (lanterns, bells, mirrors, carts). The town joins one by one.
- The climax turns on the plant, at the last second, with the loudest sound in the video.
- The twist changes what the whole story meant and asks one question. The CTA asks for Part 2 on that question.

## PART S: THE STORY BIBLE (written at the NEW SERIES step, also for a one-off)

**Sections of `projects/<p>/bible.md`:**
- **The normal fact and the impossible thing,** each in one sentence, and the impossible thing's own rules (what it
  does, how fast, what it can't do).
- **Logline:** the hero, the clue, the plan, the twist.
- **The plant:** what it is, the two times it is shown before it pays off, and the moment it pays off.
- **The clock:** when the danger arrives and how the viewer sees time running out.
- **Beat table:** # | Beat | Slot | Target time | Spoken words | Job (from the beat map, A2).
- **Narrator and voice:** the one voice, speed, tempo and level (direction 4).
- **Characters:** role, what they want, look, scale, identity lock. None of them has a voice.
- **The town at night and the sci-fi pieces:** sets (kits and params), the impossible thing's design and sizes at
  each stage, set locks (what is lit, open, broken).
- **The twist and the Part 2 question.** What carries in `carry.yaml` for a series.
- **The do-not-copy list (A9).**

**The build fails if any of these is true:**
- the runtime is outside 55–95 s
- the narrator is outside 4.2–7.6 words per second overall, or any beat is over 8.2
- there are fewer than 22 or more than 40 beats, or a spoken beat (not the hook pair, the peak or the CTA) is outside
  1.2–5 s
- anyone but the narrator has a line (`only_roles_speak`)
- the narration contains digits
- the first line doesn't start "In this town", or the hook is longer than 2.4 s or 10 words
- the CTA is missing or the end card shows for less than 3.5 s; the final frame holds less than 3.5 s; anything plays
  after the CTA
- there are fewer than 28 or more than 70 main shots, or more than 10 inserts
- a creature with a locked face changes its face
- the peak is not the loudest sound
- there is a whisper
- the label is missing after the hook
- plus the core checks, including `grounded` (nobody floats or sinks) and `layout` (captions clear of faces)

> Every item here is a `buildFail` entry in `format.config.ts` or a core check. Two rules have no automatic check and
> are reviewed by eye on the contact sheet and the rough cut (QA additions): the shot shows what the line names, and
> nobody is hurt on screen (A6).

## PART A: STORY

### A0. The engine

- **The normal fact** is something everyone in town takes for granted (one moon, the river runs one way, the clock
  tower never stops). The impossible thing breaks exactly that fact.
- **The impossible thing** is physical and follows rules the viewer can learn: it grows, it blinks, it repeats.
- **The clue** is a pattern only the hero can read, because of **the plant** (a code, a tool, a habit) shown twice
  before it matters.
- **The danger** is said plainly once decoded ("It was a ship. And it was coming down on our town."). There is a clock.
- **The plan** uses ordinary things the town owns, needs the town's help, and costs the hero something small (their
  pride, their keepsake, their fear of heights).
- **The twist** is a reveal the story has fairly set up (the clue was meant for the hero; the visitor knows them).

### A1. Length and pace

- 55–95 s in all, end card included (direction 1). Aim for 65–80 s: about 260–340 narrated words.
- The narrator at Kokoro speed 1.2, tempo 1.14 (about 1.3x): about 4.9 words per second measured; the build fails
  outside 4.2–7.6 or on any beat over 8.2.
- 22–40 beats of 1.2–5 s each; one new fact or picture per beat.
- 28–70 main shots of 0.8–4 s (a cut every 1–2.5 s); up to 10 inserts of 0.4–1.0 s (a hand writing a letter, a
  lantern lit).
- Pauses: 0.08 s before a beat, 0.1–0.12 s between sentences. Silence only where it is the point: before the peak and
  before the twist line.

### A2. Beat map (share of the runtime; a 75 s cut in brackets)

| Slot | Share | Job |
|---|---|---|
| hook | 0–3% (0–2 s) | "In this town, [the normal fact]." The normal world on frame 1. |
| hook2 | 3–7% (2–5 s) | The impossible thing arrives, as a picture. |
| anomaly | 7–18% (5–13 s) | It grows or repeats. The grown-ups explain it away, then hide the wrong way. |
| clue | 18–32% (13–24 s) | Only the hero notices the pattern. The plant: why only they can read it. |
| decode | 32–42% (24–31 s) | The clue decoded on screen, step by step. The danger said plainly (mark: reveal). |
| stakes | 42–52% (31–39 s) | Nobody listens but the ally. The clock. |
| plan | 52–70% (39–52 s) | The plan with what the town has; the town joins one by one. |
| climax | 70–84% (52–63 s) | It arrives; the plant pays off at the last second (mark: peak, about 80%). |
| twist | 84–95% (63–71 s) | The reveal and one quoted line from the visitor. |
| cta | last 3–5 s | The like-goal line over the end card, asking the twist's question. |

### A3. The first 3 seconds

- Frame 1 shows the normal fact (the town under its one moon). The narrator starts within 0.1 s.
- The hook starts "In this town", is at most 10 words and 2.4 s, and ends before the first cut.
- By 3 s the impossible thing is on screen. Only captions and the label strip for the first 1.5 s.

### A4. The narrator

- The hero, first person, past tense; the hook may be past tense too ("there was one moon").
- Short sentences (3–14 words). Facts, not feelings: "The roofs shook. The bell rang by itself."
- Dry, never panicked: at most 1–3 dry lines in a video ("A cellar doesn't help when a ship lands on your house.").
- Quotes others when it matters, in the same flat voice: "He said, 'You read it.'" Never acts out other voices.
- Speaks to the viewer only in the hook and the CTA. At most 2 "..." pauses. Never two lines within about 3 s
  starting with the same word.
- Numbers as words ("twenty years"); letters of a code as single capitals with full stops ("F. A. L. L.").

### A5. Cast roles (nobody but the narrator has a voice)

- **hero:** the narrator, on camera in about half their beats, always doing something (watching, writing, running).
- **ally:** the one person who believes the hero, at once. Shown helping, never speaking.
- **authority:** the grown-up in charge (a mayor, a captain): calm, then wrong, then joins in. Never a villain.
- **mentor:** where the plant came from (a grandparent, a teacher); seen in a memory or a keepsake.
- **visitor:** whoever comes out of the impossible thing. Their design is our own (A9).
- **other:** townsfolk: a crowd that hides, then helps.
- **creature:** pets and critters; no voice, sounds as SFX, a locked face.
- At most 6 figures sharp in a shot.

### A6. The threat

- The danger is a thing (a falling ship, a storm of light, a door that won't close), never a villain to beat up.
- Nobody is hit, hurt, crushed or killed on screen; near misses are fine (it misses the bell tower by a hand).
- The town is saved by the plan and the plant, not by luck.

### A7. Tone

- About 25% dry humour, 75% wonder and suspense. No comic sound effects, no slapstick.
- No laughs in the climax or the twist, or in the 2 s after the peak.
- Never: jokes about bodies, being poor, family or real groups; real disasters or real places.

### A8. Plants and payoffs

- The plant is shown or said at least twice before the climax (the grandad with the lantern; the code letters).
- The decoded clue is shown as letters on screen (a `stamp` overlay in signal cyan, or the hero's notebook insert).
- The climax pays off the plant in one clear action (flashing the code back).
- The twist pays off something from the first half (the code was meant for the hero).
- 2–3 lines quotable enough for comments.

### A9. Originality

- No names, designs, ships, aliens, robots, gadgets, codes, worlds or lines from sci-fi films, shows, games or books.
  Our own: a toy-like ship of simple shapes (no saucer copied from a film, no famous shapes), our own code (a lantern
  code of long and short flashes, our own letter table), our own visitor suit.
- Public-domain ideas are fine and named as such in the bible: a message from the future, a falling star, a light
  code (Morse-style codes exist in many forms; ours is drawn and timed our own way, never with the real Morse table on
  screen).
- Freshness: a new impossible thing each video.

### A10. Ending and CTA

- The twist line, then the CTA over the end card: "If this hits [GOAL in words] likes, I'll tell you [the twist's
  question]." (10–16 words).
- End card: "[GOAL] LIKES = PART 2", [GOAL] in yellow. The twist frame freezes with a cool white flash (no red, no
  ring) and a slow 6% push-in, held 3.5–4.5 s.

## THE LOOK: STORYBOOK NIGHT (B1, B3, B4 and B6)

- **Palette:** a deep blue night that stays readable: a navy sky full of stars, pale blue moonlight on the roofs, and
  warm amber from windows, lanterns and doorways. The impossible thing has its own colour (cool white and cyan) so
  the eye finds it in every shot. Never pitch black, never horror green.
- **Style paragraph (B1):** glossy toy figures in a storybook medieval village at night; a big bright moon, warm
  windows and lanterns, a sky full of stars; one cool glowing sci-fi object; a game-cutscene render.
- **The village at night:** the same village kits as in-this-town with `night: true` (lit windows, lit lantern posts).
- **Roles' colours:** the hero in one strong warm colour that reads against the night; the ally in a bright
  contrasting colour; the authority with a hat or chain of office; the visitor in a suit with one glowing trim
  colour. Never the default-avatar colours.
- **Decals (B4):** the hero all eight; others default, blink and the reactions their role lists.
- **Light moods:** `night` (the `night.exterior` rig: moon key, star sky, blue fog, warm practicals) with the grade
  `moonlit`; `glow` (the same rig with the ship's light, grade `glow`) for the climax and the twist.

> The `night.exterior` rig, the sky moon prop and lit cottage windows at night are reusable engine pieces
> (engine/lights/rigs.js, engine/sets/props-village.js).

## CAMERA, SHOTS AND ACTING

- **Opening:** a wide of the town under its sky, held for the hook, then the impossible thing in the next picture.
- **Scale:** the impossible thing is shot from below with a wide lens, with rooftops or people in frame for size.
  When it is close, it fills the frame; when it is far, it is small but bright. Its size grows shot to shot as the
  story says.
- **The clue:** inserts of the hero's hands (writing a letter, lifting a lantern) cut on each flash.
- **Crowds:** quick groups (3–5 figures) doing one thing together: looking up, running to cellars, carrying lanterns.
- **Framing (direction 7):** medium-wides and wides by default, the subject at most a third of the frame height, the
  set and its background life always readable behind them.
- **The climax:** a low wide that holds the ship, the town and the hero in one frame at the peak.
- **The twist:** a slow push on the visitor, then the hero's face, then the freeze.

## VOICES

- One Kokoro voice, `am_adam`, Kokoro speed 1.2 and tempo 1.14, one level, never fitted per line (direction 4).
- No whisper, no pitch, no emotional delivery, no voice effects.
- Nobody else has a voice. Quoted lines are read by the narrator.

## MUSIC AND SOUND

- **One bed for the whole video (direction 4):** the creator's background track, `mood: story` (`file:story-bg`), one
  cue from the first frame to the last, at its own speed and pitch, 20–23 dB under the voice on every line.
- **Silences:** 0.4–0.8 s before the peak and a short one before the twist line are `silence` spans (music and effects
  at exact zero).
- **Peak:** the moment the thing lands or turns is the loudest sound in the video.
- **Sound palette:** night crickets and wind, the signal blip on every flash, a low ship hum that grows with the ship,
  a ground rumble, a long whoosh as it passes, a heavy landing, a hatch hiss, crowd murmurs and gasps, a lantern
  catching, footsteps on grass and wood.

> `crickets`, `signal.blip`, `ship.hum`, `rumble` and `hatch.hiss` are to be built as reusable engine SFX
> (`sfxPalette.toBuild`); the rest are in the library.

## CAPTIONS: ROLE COLOURS (F3)

- The narrator: white with one yellow key chunk per sentence.
- The decoded signal (code letters and the decoded word): cyan `#7FF3FF`.

## OVERLAYS

- `label`: "IN THIS TOWN..." from the first cut after the hook to the end card.
- `name_tag`: "[NAME] – [ONE DRY FACT]" for at most 3 characters.
- `stamp`: the decoded word, at most 2 ("FALLING.").
- `sfx_caption`: on the biggest sounds only ("HMMMMM.", "BOOM.").
- `end_card`: "[GOAL] LIKES = PART 2".

## THUMBNAIL HOOK STYLE (I)

- Two lines: the impossible thing in yellow, the punch in white ("THERE WERE" / "TWO MOONS."). The hottest spot is
  the thing in the sky over the town, with the hero small and looking up.

## UPLOAD TEXT (J)

- Title patterns: "In This Town There Was One [Normal Thing]. Then [Impossible Thing].", "Only I Could Read
  [The Signal]".
- Genre line: "An animated sci-fi story for everyone 13 and up."
- Two story lines: the impossible thing and the clue only the hero could read; the twist as a question, never answered.
- Tags: #scifi #inthistown #story #animation #shorts.

## QA ADDITIONS (H2)

- Check every shot where a line names a thing: the thing is on screen.
- Check the impossible thing's size grows in story order and never jumps backwards.
- Check the night is readable on a phone at half brightness: faces lit, the thing visible.
- Check crowds for figures intersecting each other or props; `grounded` for floating and sinking.

## NEVER DO THESE (sci-fi short)

- A ship, alien, robot, gadget or code copied from a film, show, game or book; the real Morse table on screen.
- Horror lighting, gore, body horror, jump scares, or anyone hurt on screen.
- A second voice, a whisper or an emotional read.
- A runtime over 95 s, or padding to reach 55 s.
- The banned words, logos, text in the world, or the default-avatar colours (core).
