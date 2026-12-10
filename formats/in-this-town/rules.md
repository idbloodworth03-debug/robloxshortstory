# HOUSE RULES: blocky toy-figure "In this town" story shorts

**The in-this-town format pack.** Vertical narrated story shorts for YouTube Shorts and TikTok. Each one opens on a town
rule ("In this town, everyone ..."), shows the one kid it goes wrong for, and plays out a full underdog story, start to
finish, in up to about three minutes. Every video meets `docs/core-rules.md` first, then this file.
- The numbers are in `formats/in-this-town/format.config.ts`.
- The build-fail list (Part S) is that file's `buildFail`, which the qa stage runs.
- A new video starts from `formats/in-this-town/template.yaml`.

Precedence:
- **The creator's direction (below) comes first.**
- Then this file, then `docs/core-rules.md`.
- The project's `bible.md` (Part S) and, for a series, `carry.yaml` add the story's own rules.
- Lines in quote blocks are engine notes, not the creator's rules.

## THE TREND (research notes, December 2026)

- "In this town ..." is an opening line for short narrated stories in a blocky game-avatar look. It grew out of a
  viral clip of an avatar explaining what everyone in his town does except him, and became a story template.
- The shape most channels use: **the town rule** (the first line is the whole hook), **the town living by it** (home,
  school, the street), **the exception** (the narrator, alone with what makes them different), **the pressure** (people
  push them to fit in or push them out), then **the twist or the payoff**.
- Compilations of these run from under a minute (a rule and a twist) to two or three minutes (a full rise-and-return
  story). The premises are high-concept and literal ("everyone is born with an egg", "everyone gets a step counter").
- Sources were mostly tool vendors and compilation pages; dates and view counts there are unverified. We take the
  shape, never any channel's characters, premises, lines or edits (A9).

## THE CREATOR'S DIRECTION (overrides every rule below that conflicts)

1. **An "In this town" video.** The first line is the town rule, in the narrator's voice, word for word as the creator
   gives it when they give one.
2. **A full story in one video,** told the way the creator describes it, beat by beat: the rule, the class or the town,
   the bully, the fall, the training, the change, the return, the challenge, the win, the praise and the choice.
3. **A nice medieval village with a light, happy background.** Bright storybook day, warm sun, blue sky, cottages,
   bunting and flowers. Even the sad beats stay in daylight (the grade softens; the world never goes dark or scary).
4. **The whole cast is on screen:** the main characters and the side characters (classmates, villagers, the elder) and
   every creature.
5. **Standing direction from earlier series:**
   - Voices stay the same the whole time: one voice, one speed and one level per character. No whispering, no
     emotional delivery, no pitch shifts. Write lines that work read flat.
   - Talk in the scene: characters talk to each other in the moment (short lines); the narrator bridges, explains and
     gives the verdicts.
   - One clear story line; every cause and effect is said or shown plainly.
   - No paid services, no cloud TTS, no AI images or video.
6. **Fast-paced, for short attention spans** (December 2026): every voice at one fixed speed-up (first 1.5–2x; then, after hearing it, the creator: "too fast, slow it
   down more", so about 1.3x), the story moving
   every second (a new fact, event or picture every 1–2.5 s, no dead air), but the story-building stays long and
   full: a real world with its own rules and details, every main character set up, plants that pay off, a proper
   climb and return. Fast means no padding and no waiting, never fewer story steps.
7. **One background track, never sped up; the animation at its natural speed** (December 2026): the creator's own
   track (`file:story-bg`, see MUSIC AND SOUND) under the whole video at its own speed and pitch, kept low so the
   voices always sit well on top. Only the voices are sped up. Moves play at their natural speed: the pace comes from
   the cuts and the voices, never from fast-forwarded motion. When an action doesn't fit its shot, start the shot
   with the action already under way or cut to its end, instead of speeding it up.

> In the config: `length.seconds` up to 180, `pace.*`, `cuts.*`, `timing.*`, `voices.tempo`, `voices.fitSpeed: false`,
> `voices.whisper.allowed: false`, `voices.pitchSemitones: [0, 0]`, `lightMoods` (all day), `post.grade: 'storybook'`.
> Direction 6 replaces A1's pace, beat and shot numbers (below) and the 0.3 s pauses. Direction 7: `music.moods.story`,
> `sound.musicUnderVoiceDb` [20, 23] (lower than the core's 15–20), motion `speed` left at 1.

## THE FORMULA (what every video feels like)

- The narrator is the hero, telling their own story to the viewer: plain, a little dry, never self-pitying. The first
  line is the town rule; the second makes it about them.
- The town is the rule made visible: everyone has the thing, does the thing, celebrates the thing.
- The hero gets the wrong version of the thing. The town laughs, a rival gets the best version, and the hero is pushed
  out.
- One person never laughs. The viewer notices them before the hero does.
- The hero does the work: it starts badly and gets better in small, visible steps.
- The change is a reveal the viewer has been set up for (a plant from the first act pays off).
- The return flips every reaction from the first act, the rival is beaten fairly, and the hero chooses the person who
  was kind all along. The last spoken line calls back to the first.
- The look: glossy toy figures and toy creatures in a bright, saturated storybook village; big bold captions.

## PART S: THE STORY BIBLE (written at the NEW SERIES step, also for a one-off)

**Sections of `projects/<p>/bible.md`:**
- **The town rule** in one sentence (the hook line), and how the town lives by it (ceremonies, words, objects).
- **Logline:** the hero, what goes wrong, what they do about it, how it ends.
- **Tone:** the comedy-to-heart balance, and what is never played for laughs (A7).
- **Beat table:** # | Beat | Slot | Target time | Spoken words | Job (from the beat map, A2).
- **Narrator and voice cast:** Character | Kokoro voice | Speed | Level | Used for.
- **Characters.** For each one: role, personality, what they want, catchphrase (rival and kind one only), creature,
  look, scale, identity lock, voice line.
- **Creatures:** each one's design, size, identity lock and what it can and can't do at each stage of the story;
  for a creature that changes, the lock that carries from the small form to the big one (A8).
- **The town:** the sets (kits and params), the landmarks used as plants (the tower, the gate, the stage), continuity
  rules (what is open, lit, broken), and the set locks.
- **The style paragraph (B1), running gags, plants and payoffs, the do-not-copy list (A9).**
- For a series: the part arc and what carries in `carry.yaml` (the creature's stage, the town's opinion, open threads).

**The build fails if any of these is true:**
- the runtime is over 180 s
- the narrator is outside 4.2–7.6 words per second overall, or any beat is over 8.2 (direction 6)
- there are fewer than 40 or more than 70 beats, or a spoken beat (not the hook pair or the CTA) is outside 1.2–5 s
- the narration contains digits
- the first line doesn't start "In this town", or the hook is longer than 2.4 s or 10 words
- the last spoken line before the CTA doesn't call back to the hook (it repeats at least two of the hook's content words)
- the CTA is missing or the end card shows for less than 3 s
- there are fewer than 50 or more than 110 main shots, or more than 14 inserts
- a creature with a locked face changes its face
- there is a whisper
- the label is missing after the hook

> Every item here is a `buildFail` entry in `format.config.ts`. One rule has no automatic check and is reviewed by eye
> on the contact sheet and the rough cut (QA additions): nobody is hit, hurt or touched in anger on screen (A6).

## PART A: STORY

### A0. The engine

- **The town rule** is a literal, physical, high-concept fact everyone lives by. It is never explained away.
- **The exception:** the hero gets the rule's worst version in public. The cost is social: laughter, a nickname, being
  sent away.
- **The three people who matter:** the rival (gets the best version and rubs it in), the crush (goes with whoever is
  winning), the kind one (never judges, odd in a harmless way). The hero ends with the kind one.
- **The climb** has three visible steps (fail, small win, real win). Time passing is shown, never only said.
- **The return** mirrors the fall: the same place, the same faces, the opposite reaction.
- **The showdown** is a fair contest the town can watch (a race, a trial, a game). The rival loses on the contest, not
  by being humiliated or hurt.

### A1. Length and pace

- One complete story per video: up to 180 s (the Shorts ceiling); a twist-only story can be 50–90 s. Never padded.
- Direction 6: every voice renders at Kokoro speed 1.2 and then a fixed `voice.tempo` (a pitch-kept speed-up): 1.06 is
  about 1.2x, 1.14 about 1.3x (the default since the creator's "too fast"), 1.23 about 1.4x, 1.32 about 1.5x, 1.54
  about 1.75x, 1.76 about 2x real time. The same factor for the whole cast, chosen at the voice sample. Measured on
  the samples: the narrator runs 4.6 words per second at 1.2x, 4.9 at 1.3x, 5.3 at 1.4x, 5.7 at 1.5x, 6.6 at 1.75x,
  7.4 at 2x; the build fails outside 4.2–7.6 or on any beat over 8.2.
- 40–70 beats of 1.2–5 s each; one new fact or event per beat.
- 50–110 main shots of 0.8–4 s (a cut every 1–2.5 s); up to 14 inserts of 0.4–1.0 s (an egg cracking, a reaction).
- Pauses: 0.08 s before a beat, 0.1–0.12 s between lines and sentences. Silence only where it is the point (the
  beat before the change reveal, the near-silence before the win).
- Word share (a guide): the narrator about 60%, the hero in scene about 10%, the rival about 10%, the crush and the
  kind one about 8% each, everyone else 4% or less.

### A2. Beat map (share of the runtime; a 160 s cut in brackets)

| Slot | Share | Job |
|---|---|---|
| hook | 0–2% (0–3 s) | "In this town, [the rule]." The rule in action on frame 1. |
| hook2 | 2–5% (3–8 s) | The line that makes it the hero's story ("I was the only one who ..." / "Mine ...") |
| world | 5–16% (8–26 s) | The rule at work: the ceremony, the class, the side characters. Meet the rival, the crush, the kind one. |
| fall | 16–30% (26–48 s) | The hero's turn goes wrong in public. The rival gets the best version. The town laughs. |
| low | 30–38% (48–61 s) | The lowest point: sent away, alone. The kind one is the only one who doesn't laugh. |
| climb | 38–60% (61–96 s) | Three steps: it can't do anything; a small win; a real win. Time passes on screen. |
| change | 60–68% (96–109 s) | The transformation or the discovery: the plant pays off. |
| return | 68–76% (109–122 s) | Back in the same place; every reaction flips. |
| showdown | 76–88% (122–141 s) | The challenge, the contest, the win (mark: peak on the winning moment). |
| payoff | 88–96% (141–154 s) | The praise, the crush tries, the hero chooses the kind one. The callback line. |
| cta | last 3–5 s | The like-goal line over the end card. |

### A3. The first 3 seconds

- Frame 1 shows the rule being lived (everyone holding an egg; every chimney smoking; every kid with a counter).
- The narrator starts within 0.1 s. The hook is the town rule: starts with "In this town", at most 10 words, at most
  2.4 s (direction 6), and it ends before the first cut.
- Only captions and the label strip on screen for the first 1.5 s.
- 3–6 s: the hook2 line puts the hero into it: a new question, never a restatement.

### A4. The narrator

- The hero, first person. The rule in the present tense, the story in the past tense, the same all through a video.
- Short sentences (3–12 words). Lists of three for world details ("Pip got a puppy. Rosa got a bunny. ..."). A joke
  lands in the next sentence, never after a pause.
- Plain, a little dry, warm: "Everyone clapped. Then it was my turn." Verdict lines land on a cut.
- On camera in most of their own beats (they are the hero), always doing something; the voice-over never lip-syncs.
- Speaks to the viewer only in the hook and the CTA. At most 3 "..." pauses, only before reveals. Never two lines
  within about 3 s starting with the same word.

### A5. Cast roles

- **hero:** the narrator. Kind, stubborn, a bit awkward. In-scene lines are short (3–8 words). Decals: all eight;
  changes only on a cut. Caption white with yellow key words.
- **rival:** confident, showy, mean in a petty way (names, laughing, showing off), never cruel or violent. 4–7 lines of
  3–8 words. Caption red-orange. A smug default face; decals default, angry, shocked, sad (when he loses).
- **crush:** popular, pleasant, follows the crowd. 2–4 lines. Caption pink. Not mean, just shallow; she is never
  mocked for it, she is simply not chosen.
- **kind:** odd and gentle; talks to her creature; never laughs at the hero; says one line that is the heart of the
  story. 3–7 lines. Caption green. Decals default, happy, blink (she never looks scared or angry).
- **elder:** the adult who runs the town's ritual. 2–5 short, formal lines. Caption light blue.
- **other:** classmates and villagers: crowd reactions, one-word to five-word lines, at most 6 voices a video.
- **creature:** the creatures never speak words. Their sounds are SFX. Small creatures may blink; the hero's creature
  keeps its locked face in every form (A8).
- At most 6 figures sharp in a shot (crowd figures behind are soft or small).

### A6. The rival and the contest

- The rival's power is real (his creature is genuinely great) so the win means something.
- He is shown being mean in 2–3 moments, each one small and specific (a nickname, a laugh, a shove of words).
- The showdown is a contest with a clear finish everyone can see (a race to a bell, a trial, a game). Nobody is hit,
  bitten, burned or knocked down on screen; creatures never fight each other.
- After he loses he gets one human beat (a shrug, a quiet "fair") or simply leaves the frame. No humiliation.

### A7. Comedy and tone

- Light and warm: about 60% comedy, 40% heart. Jokes come from the creatures (the useless monster, the smug griffin,
  the toad) and from the town's over-the-top reactions.
- 4–8 laughs in a three-minute video; none during the low point, none in the second after the win.
- Comic sounds (boing, pop, squeak, womp) at most one every 15 s, right after the funny action.
- Never: jokes about bodies, being poor, family, real groups, or anything sexual; no mean jokes about the crush; no
  dated memes. The banishment is fairy-tale harsh (the gate, the crowd) but nobody is hurt.

### A8. Plants and payoffs

- Plant the change in the first act: something about the hero's creature (a sprout, a glow, an odd sound) is shown at
  least twice before it pays off.
- The hero's creature keeps an identity lock through every form (here: the mismatched googly eyes, the one tooth, the
  leaf sprout) so the viewer knows it at once.
- The kind one's line in the low point is repeated or answered in the payoff.
- The last spoken line before the CTA calls back to the hook (the same rule, a new meaning).
- 3–4 lines quotable enough for comments.

### A9. Originality

- No names, designs, mechanics, scenes or lines from: egg-and-pet games (hatching eggs, pet rarities, neon or mega
  forms), creature-collecting games and shows (their evolution glow, their creature designs, their catchphrases), the
  dragon-training outcast films and books (their dragons, village, arena, names), digital-monster shows, virtual-pet
  toys, or any channel's "In this town" stories.
- Our own designs: the eggs, the creatures, the change (a cocoon of light petals, never a white silhouette morph), the
  village, the contest.
- Public-domain fairy-tale shapes (the ugly duckling, the outcast's return) are fine; say so in the bible.
- Freshness: a new rule and a new creature each video.

### A10. Ending and CTA

- The payoff ends on the hero's choice and the callback line. Then the CTA over the end card: "If this hits [GOAL in
  words] likes, I'll tell you what [the creature] did next." (10–16 words).
- End card: "[GOAL] LIKES = PART 2" (or "= PART [N+1]" in a series), [GOAL] in yellow. The happy final frame freezes
  with a soft warm-white flash (never red, no ring) and a slow 6% push-in, held 3.5–4.5 s.

## THE LOOK: STORYBOOK DAY (B1, B3, B4 and B6)

- **Palette:** saturated, clean colours: cream and pastel plaster, dark wood beams, terracotta, slate-blue, moss and
  plum roofs, green grass, a blue sky with puffy toy clouds, flowers everywhere. No grey, no grime.
- **Style paragraph (B1):** glossy toy figures and toy creatures in a bright storybook medieval village; warm sun, soft
  shadows, a blue sky; a game-cutscene render.
- **Roles' colours:** the hero in warm rust and brown; the rival in royal red and gold (a cape); the crush in lavender
  and white (a gown and a flower crown); the kind one in moss green with mismatched boots and round glasses; the elder
  in deep blue with gold (a hood and a beard). Classmates in clear single colours. Never the default-avatar colours.
- **Decals (B4):** the hero all eight; the rival default, angry, shocked, sad; the crush default, happy, blink, sad;
  the kind one default, happy, blink; creatures have no decal (bead or googly eyes; blink only).
- **Light moods:** `day` (the day.exterior rig with a warm sun and far fog), `golden` (the sunset rig for the change
  and the return), `soft` (the low point: the same day, the grade `sad`, never night). Default grade `storybook`.

## CAMERA, SHOTS AND ACTING

- **Opening:** a wide of the rule in action (the whole class with eggs), then a push to the hero.
- **Creature scale:** shoot small creatures from a kid's knee height; shoot the big creatures from below with a wide
  lens so they tower.
- **Flight:** flying shots are wide and side-on or chase-behind; riders hold on (the ride pose).
- **Reactions:** crowd reactions are shown as quick groups (3–5 figures turn, point, laugh, cheer) rather than single
  faces.
- **The change:** a cocoon of glowing petals, a beat of silence, then the reveal from below.
- **Ending:** the final frame holds 3.5–4.5 s with the end card (a soft white flash, never red), a 6% push-in.

## VOICES

- One Kokoro voice, one speed and one level per character, never fitted per line (direction 5).
- No whisper, no pitch, no emotional delivery. Voice effects only for a real source (far away: `far`).
- The narrator and the hero's in-scene lines are the same voice and speed.

## MUSIC AND SOUND

- **One bed for the whole video (direction 7):** the creator's background track, `mood: story` (recorded bed
  `file:story-bg` in `engine/audio/beds/`), one cue from the first frame to the last. It plays at its own speed and
  pitch and loops seamlessly past 76 s. It never changes per section, so the song never restarts. Never speed it up.
- **Level:** low. 20–23 dB under the voice on every line (`sound.musicUnderVoiceDb`, measured by the QA check
  `music-under-voice`), and about -33 dBFS RMS before the master between lines.
- **Silences:** the 0.8 s before the change's reveal and the 0.4–0.8 s before the bell are `silence` spans (music and
  effects at exact zero); the song carries on underneath and comes back in time.
- **Peak:** the winning moment (the bell) is the loudest sound.
- **Sound palette:** egg crack, hatch pop, critter squeaks and chirps, crowd laugh and cheer, wing flaps, wind rush,
  the big bell, birds, footsteps on grass and cobbles, comic boing and womp.

> The egg crack, hatch, crowd laugh, cheer and gasp, wing flap, big bell, sparkle, chomp, sneeze and fire-catch sounds
> are reusable engine SFX (in `sfxPalette`). The older per-section moods (`village`, `sad`, `race` ...) stay in the config but are not used.

## CAPTIONS: ROLE COLOURS (F3)

- Narrator and hero: white with one yellow key chunk per sentence.
- Rival: red-orange `#FF6A3D`. Crush: pink `#FF8AD0`. Kind one: green `#6CFF8A`. Elder: light blue `#8FD8FF`.
  Others: white.

## OVERLAYS

- `label`: "IN THIS TOWN..." from the first cut after the hook to the end card.
- `name_tag`: "[NAME] – [ONE DRY FACT]" once per main character (at most 4 a video).
- `corner_pop`: a one-word reaction ("WHAT.") at most twice.
- `stamp`: at most 2 ("BANISHED.", "WINNER.").
- `sfx_caption`: "CRACK.", "BONG." on the biggest sounds only.
- `end_card`: "[GOAL] LIKES = PART 2".

## THUMBNAIL HOOK STYLE (I)

- Two lines: the rule's twist in yellow, the punch in white ("MY EGG HATCHED..." / "THIS?!"). The hottest spot is the
  hero's creature next to the rival's.

## UPLOAD TEXT (J)

- Title patterns: "In This Town Everyone [Rule]... Except Me", "My [Thing] Was The Worst In Town (Then This
  Happened)".
- Genre line: "An animated story for everyone 13 and up."
- Two story lines: the rule and what went wrong; the comeback in a teaser (no spoiler of the final form).
- Tags: #inthistown #story #animation #shorts.

## QA ADDITIONS (H2)

- Check every crowd shot for figures intersecting each other or the props.
- Check every creature shot for a face change on a locked creature.
- Check the flying shots for riders floating off the saddle.

## NEVER DO THESE (in this town)

- A creature design, egg design or transformation copied from a game, show, film or toy.
- A night, a storm or horror lighting (the story stays in daylight).
- A fight between creatures or people; a hit, bite, burn or fall used as a punchline on a person.
- Mocking the crush or the kind one; making the kind one "fixed" (she stays odd, and that's the point).
- The banned words, logos, text in the world, or the default-avatar colours (core).
