# HOUSE RULES: blocky toy-figure horror-comedy shorts

**The horror-comedy format pack.** This is the niche half of the creator's house rules (`docs/house-rules-horror.md`, never edited): everything specific to vertical horror-comedy shorts for YouTube Shorts and TikTok. Every video in this format meets `docs/core-rules.md` first, then this file. The numbers are in `formats/horror-comedy/format.config.ts`; the build-fail list of Part S is its `buildFail`, which the qa stage runs. A new episode starts from `formats/horror-comedy/template.yaml`.

Precedence:
- **MY DIRECTION FROM PART 2 ON overrides every rule below that conflicts, and the core rules it names.** It replaces A1's runtime, word-count, pace, beat-count and cut-rate numbers, A2's word counts, D1's pitch shifts and whisper, D2's per-line speed fitting and whisper, and A4's whispered lines. Those lines are kept below for the record; `format.config.ts` carries the direction's numbers (`length`, `pace`, `voices`).
- Then this file, then `docs/core-rules.md`. The project's `bible.md` (Part S) and `carry.yaml` add the series' own rules.
- Lines in quote blocks are engine notes, not the creator's rules.

## MY DIRECTION FROM PART 2 ON (overrides every rule below that conflicts)

I rejected Part 2's first script as rushed, all over the place and unexplained, and its voices for sounding acted. From now on:
1. One clear story line. Every beat follows from the one before. Cut side gags and second plots that don't move the main line. Brody's jokes are pressure valves, not the plot.
2. Slower pacing. Fewer beats (about 14–20), each given time to land: spoken beats about 3–6 s, one new fact or event per beat, real pauses between sentences, and a hold or a silence after each scare. The narrator runs about 2.5–2.9 words per second (no beat over 3.0). The runtime is whatever the story needs, up to about 75 s, never padded. This replaces A1's runtime, word-count, pace, beat-count and cut-rate numbers and A2's word counts (keep A2's order of beats as a guide).
3. Connect the dots. From what is said or clearly shown, a first-time viewer must understand every cause and effect: how the threat got where it is, why things look the way they do, what it wants, and how the ending happens. Explain with the series' threat rules, in plain narration. Nothing in the main line is left unexplained on purpose.
4. Voices stay the same the whole time. Each character has one voice, one speed and one level for every line. No whispering, no emotional delivery, no pitch shifts and no per-line speed changes (this replaces D1's pitch shifts and whisper, D2's per-line speed fitting and whisper, and A4's whispered lines). When the threat copies someone, it uses that person's exact voice. The only allowed difference is where a voice comes from: a light muffle through a wall, or a phone-speaker filter for a real person on a phone. Write lines that work read flat: the words and the pauses carry the scare.

> In the config: `length.seconds` (up to about 75 s), `pace.narratorWps` 2.5–2.9 and `pace.maxWps` 3.0, `pace.beats` 14–20, `pace.beatSeconds` 3–6, `voices.fitSpeed: false`, `voices.whisper.allowed: false`, `voices.pitchSemitones: [0, 0]`, and the roles' `voice` rules (one voice, one speed, one level; only the wall muffle or the phone filter).

## THE FORMULA (what every episode feels like)

- An anxious, deadpan, first-person narrator roasts their own worst night.
- Their fearless, golden-retriever friend has one trivial obsession and a printed grin that never changes.
- The threat follows a fixed pattern and is only ever shown in parts. The horror is mostly sound.
- The premise is a written list of numbered rules. Each night tests one rule, and the friend breaks it.
- Until the turn, every scare is answered by a joke. Then comes pure dread, a dead silence, and the biggest scare.
- The picture freezes on the danger with a red flash. "[GOAL] LIKES = PART [N+1]" pops up, and the CTA line flows back into the hook when the video loops.
- The look: glossy plastic toy figures in a blue-black night, lit by one warm practical light or a cold phone glow, with big bold captions.

## PART S: THE SERIES BIBLE (written at step 0)

- Sections:
  - logline and premise (the engine, A0)
  - tone
  - episode format: a beat-skeleton table with # | Beat | Target time | Spoken words | Job
  - narrator, with a voice-cast table: Voice | Use | Treatment
  - characters: role, personality, running gag, catchphrase, props, visual key, scale, identity lock, and Voice line for each
  - threat:
    - name and numbered rules
    - [TELL]
    - a table of what may be shown in each range of episodes, including a "Never" row
    - signature sound and voice rules
    - identity lock
  - rule list: the exact overlay text of each rule and the episode it pays off in
  - setting: a fixed map, continuity rules, the allowed light sources, and the set and prop locks
  - the style paragraph (B1) and the running gags
  - an 8-episode season arc: one rule, one plot and one cliffhanger type per episode, with climbing stakes
  - the like-goal plan and a do-not-copy list
- The build fails if any of these is true:
  - the runtime is under 50.0 s or over 60.0 s
  - the word count is outside 150–180
  - any spoken beat other than the CTA is outside 2.8–3.7 words per second
  - the narration contains digits
  - the hook is longer than 1.5 s or 8 words
  - the last beat doesn't name the like goal and the next part
  - the freeze is shorter than 4.5 s
  - there are fewer than 12 or more than 20 main shots, or more than 2 inserts

> Note: the direction replaces the runtime, word-count and words-per-second numbers in this list with its own (`length`, `pace`); the other items stand. The project's bible lives in `projects/<p>/bible.md`; what carries between parts (rule list, tally, like goal, running gags, open threads) lives in `projects/<p>/carry.yaml`. Every item here is a `buildFail` entry in `format.config.ts`.

## PART A: STORY

### A0. The engine

- Each series has a written list of 5–8 numbered rules that the hero has on screen (a note, a sign, a text thread, a manual). The threat's fixed pattern is what the rules describe.
- Each episode is one night and one danger, and it tests or breaks one rule on screen.
- The rules are the plot, the friend is the comedy and the sound is the horror. One long mystery runs across the series.

### A1. Format and pacing

- 1080x1920, 30 fps, 56–59 s long (hard limits 50–60 s). One master file serves both platforms.
- 150–180 spoken words in total, split about 75% narrator, 13% friend and 10% threat.
  - If the threat doesn't speak, its share goes to the narrator.
  - A speaking [ADULT] takes up to 8% from the narrator.
- Pace about 3.3 words per second overall. Every spoken beat other than the CTA runs at 2.8–3.7 w/s. The threat is the slowest, at 2.9–3.0 w/s.
- About 30 beats: about 26 spoken and about 4 sound-only.
  - Beats run 0.5–4.0 s, with a mean of about 2.0 s.
  - Spoken beats other than the CTA run 1.1–2.7 s, with at most 9 words. Sentences have at most 9 words and average about 4.
  - The CTA beat runs 4.0 s, with 10–13 words.
- Sound-only beats: about 2.0 s for the TEST, about 1.2 s for the TURN, 1.5–2.0 s in the cliffhanger and 0.5 s for the freeze stinger.
- Shots and cuts:
  - A "shot" is one camera setup. Use 16–20 main shots of 1.5–6 s each (the build fails below 12 or above 20), plus at most 2 inserts of 0.4–1.0 s.
  - A "cut" is one timeline segment. Reused setups and snap punch-ins that read as a new picture count as cuts. Make about 22–26 cuts.
  - Cut to a new picture every 2–3 s, and change something visible at least every 4 s.

> Note: replaced by the direction (item 2) wherever it gives a number. What stands: the word shares as a guide, short sentences, the sound-only beats, and the definitions of a shot, an insert and a cut.

### A2. Beat map (percent of runtime; a 58 s cut is shown in brackets)

1. HOOK, 0–2.5% (0–1.5 s), 4–8 words: a literal, logical claim about what the threat is doing that raises an instant question.
2. HOOK 2, to about 5.5% (to about 3.2 s), 5–7 words: a plain new fact that makes the hook impossible or worse. Never a restatement.
3. SETUP + RULE, to about 17%, 18–24 words: one backstory line that opens the long mystery, then "Rule [RULE#]." and the rule itself.
4. FRIEND + PLAN, 17–25%, 12–18 words: introduce [FRIEND] and the dumb plan that will break the rule. The first joke lands here.
5. TEST, 25–34%: a sound-only beat of about 2 s carries the threat's signature sound.
   - The rule breaks on screen in the first beat after it.
   - A "RULE [RULE#]: BROKEN" stamp lands on the narrator's verdict word.
6. ESCALATION, 34–62%, 45–55 words: three steps, each more personal and more physical than the last. Put a joke between every two scares.
7. TURN, 62–72%, 12–16 words plus the about 1.2 s sound-only beat:
   - The threat's pattern breaks: it stops early, a light dies, or silence falls.
   - Then comes the last laugh.
8. CLIFFHANGER, 72–92%, 25–34 words plus 1.5–2 s of sound-only beats.
   - The order: the plant pays off, then the consequence, then someone is in danger, then the freeze.
   - Land the key reveal word at about 83% and cut every sound dead on it.
   - Hold 1.0–1.2 s of total silence, then hit the scare peak at about 85%. It is the loudest sound in the video.
   - From about 86% to 92%, play out this episode's cliffhanger type (A10) in 1–2 beats. For example: the threat speaks once from very close, a narrator line says someone is already doing the forbidden thing, someone is gone, or a message appears.
9. FREEZE + CTA:
   - Freeze at about 92% on the 0.5 s stinger beat.
   - The CTA runs over the last 4.0–4.5 s.

> In the config: `beatMap` (the slots with their percentages; the direction drops the word counts and keeps the order as a guide).

### A3. The first 3 seconds

- Frame 1 carries the threat's signature sound, and the narrator starts within 0.1 s. No intro, title card, logo, channel name or greeting.
- Open on a flash-forward: an extreme close-up of the episode's most dangerous moment already happening. Replay the same take, with the same sound file, when it happens for real.
- The hook's last word ends at least 0.05 s before the cut and before the next full-level hit.
- Under the hook line, the signature sound has no sub-bass. It peaks 17 dB under the narrator's peak and is sidechain-ducked 6 dB, so it sounds about 10 dB under the voice.
- The full-level hit, with its sub, lands on the cut after the line.
- In the first 1.5 s, show only the captions and one small corner element. Nothing covers the key object.
- 3–6 s is the biggest swipe-away window. Put a line there that opens a new question, never exposition the picture already shows.
- The hook must still make sense right after the CTA, when the video loops.

### A4. The narrator's voice

- [HERO] narrates in the first person: they tell the viewer about their worst night and roast it as they go.
  - Use the present tense for the action, and the past tense only for about one backstory line.
  - The narrator is an anxious, deadpan, sarcastic straight man. They never scream, and treat each catastrophe like a minor admin problem.
- Put the key word last in every sentence. The TTS stresses it there, and the sentence's one coloured caption chunk goes there.
- Use 2–3 flat-verdict lines per episode. Patterns that work: "[Thing]. [Flat verdict].", "Real [X] don't [Y]." and "Of course, [FRIEND] [is doing the worst possible thing]." Vary them, and never reuse a line from an earlier episode.
- Until the turn, answer every dread line with a deadpan verdict or a friend line within 1–2 beats. After the turn, write only dread.
- Introduce people by their relation to the narrator: "My [relation] [NAME]…" (my roommate, my little sister, my [ADULT]).
- The narrator speaks to the viewer directly only in the CTA.
- The narrator never speaks on camera: all narration is voice-over, with no lip-sync.
  - They appear in about a third of their beats, always reacting: flinching at the hook's hit, finding the clue, the slapstick aftermath, one deadpan look into the lens, the reaction to the reveal, the final reach.
  - The other beats show the friend, the threat's effects, or inserts.
- Use at most 3 "…" pauses per episode, and only before reveals or in the threat's whisper.
- Never start two lines within about 3 s with the same word.
- Mark 4–5 lines as whispered, all in the second half.

> Note: the last line (whispered lines) is replaced by the direction (item 4): no whispering.

### A5. The cast formula

- Use at most three human roles plus the threat, and at most two characters in any shot.
- [HERO]:
  - The only one who knows or reads the rules.
  - Anxious, hyper-observant and dry. They protect the friend while roasting them, and make the smart call one second too late.
  - Carries a phone. Its glow or flashlight is their key light and their only weapon against the dark.
- [FRIEND]:
  - Causes the trouble, and is the one the audience fears for.
  - Fearless, trusting, loyal golden-retriever energy, with one trivial obsession (a snack, a game, a pet).
  - Has never read a rule, trusts every voice, says the dumbest thing at the scariest moment, and mistakes the threat for something they want.
  - Gets 3–4 lines per episode of 5–6 words each, with at most one catchphrase per line.
  - Their printed face NEVER changes: one big grin, no blinks, no decal swaps. All of their emotion is in the body.
- [ADULT] (optional): warm, trusted, and mostly heard rather than seen. Has one real-world habit that the narrator jokes about and a later episode turns into a scare.
- [THREAT]:
  - Arrives at an exact time with a signature sound, and follows the rules.
  - Is only ever shown in part.
  - Never jokes, runs, yells or acts goofy.
- Each character has a running gag that carries across episodes: the narrator's flat verdicts, the friend's obsession and accessory, and a running tally of broken rules.

> In the config: `roles` (hero, friend, threat, adult, narrator).

### A6. The threat: design and reveal

- Before episode 1, write 5–8 numbered rules for how the threat works: when it arrives, what lets it in, how it moves and what it can't do.
  - Define every term in them, and never break them.
  - Check every plant, reveal and line against these rules and against the story's clock.
- Show only parts of it: its effect on the world, a shadow of the wrong size, one body part at the edge of a dark gap, or its [TELL].
- Never show it whole in clear light, its mouth or teeth, gore, blood, weapons, or it touching anyone.
- It moves only in the dark, between shots. When the lights die, cut once to black. Never use a flicker sequence where it's closer each time.
- Reveal it slowly across the season: parts first, then a backlit silhouette, then at most 1–2 frames of its head in shadow in the finale.
- Give it a signature sound pattern with one deliberate off-beat hit. Every change to that pattern is a story beat. If its count matters, show a small on-screen counter.
- If it speaks, its lines are short, polite and too calm: 5–7 words, slower than everyone else.
  - Behind a barrier or through a device, its voice is filtered. In the room, it's dry, close, centred and whispered. The contrast is the scare.
  - Its last line may use an ambiguous "you".
  - It never says its own name and never laughs.
- It may use only voices and abilities set up on screen or in the bible. Pay each one off by the next episode.
- Design it from the toy style itself: a toy part that's wrong (missing, extra, too long, or the wrong scale), in matte, desaturated plastic.
- Its size and posture differ from every human's (much taller, much smaller, or always low), as set in the bible.
- Never reuse an earlier series' threat. Never make it a camera, TV or speaker head on a suit, a tall thin blank-faced figure in a black suit, or tentacles.
- Keep it safe for 13+. Imply the danger: the lights cut out, someone is pulled out of frame, something slams, a shadow moves. Never show a grab or any contact. Cut to black or to the aftermath.

> In the config: `threat` (never moves on screen or touches anyone, the minimum gap, reveal timing).

### A7. Comedy

- About 60:40 scare to laugh.
- No jokes in the first 10 s or so. The first joke comes with the friend's intro, about 17% in.
- Between about 17% and 72% of the runtime:
  - Land a comic beat every 2–5 s, and answer every scare within 1–2 beats.
  - Land each laugh just before an escalation, never on top of a scare.
  - Make the next scare use exactly what the last joke was about.
- The last laugh comes from the friend at about 69–72%, using any joke type below. There are no jokes after it.
- Joke types that work:
  - a flat verdict
  - absurdly specific numbers and times
  - a slapstick simile
  - rules-lawyering hope
  - the friend mistaking the threat for what they want
  - the friend noticing a trivial wrong detail instead of the danger
  - the friend mourning their obsession at the worst moment
- The "brainrot" energy comes from absurd specificity and deadpan delivery, not from slang.
- The humans are funny; the threat never is.
- Friend gags get a comic sound just AFTER the punch word, a 1–2 word caption and a reaction of about 0.5 s.
  - About half of them also get a snap punch-in to 120–125% on the punch word.
  - The last laugh never gets a punch-in.
- Goofy music plays only under the friend's intro (about 5 s), and stops dead into silence before the threat's signature sound.
- For slapstick contact, hard-cut to the aftermath, then to a 0.4–1.0 s prop insert on the punch word.
- Overlay gags:
  - a name tag beside the friend's head with an arrow: "[NAME] – [DEADPAN STAT]: 0"
  - the slammed "RULE [RULE#]: BROKEN" stamp, which shrinks into the corner tally
  - small red corner pops at the worst decisions: "[ONE-WORD WARNING]." and "[NAME] NO."

> Note: the general half of the content line (no dated memes, no slurs, nothing sexual, no punching down) is in `docs/core-rules.md`.

### A8. Plants and payoffs

- Show the rule list as a handwritten overlay on blank in-world paper. Hold it for at least 4 s, with the captions moved below it.
  - Draw a red marker circle around the rule being tested, over 0.4 s from its spoken number.
  - Hide one rule in the list that gets broken in the same episode, so viewers who pause find it.
- Leave one piece of information incomplete in the setup, such as a rule that is cut off. Pulse it red (about 2.5 Hz) from the line that names it, and complete it at the climax.
- Reveal written payoff text word by word, in sync with the voice. Keep each word unreadable until it's spoken.
  - While the text builds, it IS that line's caption, so show no spoken caption for that line.
- Plant one silent rewatch detail whose state changes after the threat gets in. Never point at it.
- Light every plant so it reads on a phone. A faint second light source is allowed only for that.
- A subliminal [TELL] plant is 6–10 px across and on screen for exactly 10 frames. It appears only after the threat is in.
- Build in 4–5 things viewers will argue about in the comments: the hidden rule, the ambiguous "you", the plant that changes, the long-mystery line, and 3–4 quotable deadpan lines.

### A9. Originality and safety

Horror parts:
- Before locking the hook, the threat and the cliffhanger, check them against well-known horror IP:
  - games: DOORS, That's Not My Neighbor, FNAF, Piggy, Rainbow Friends, The Mimic
  - web series and memes: The Mandela Catalogue, Skibidi Toilet, Slender Man
  - films: Lights Out, Coraline, The Strangers, Bird Box, Us, A Quiet Place, Barbarian
- Use no sacred or cultural terms for the threat (for example "skinwalker").
- Every episode gets a new plot, a new rule and fresh shots.

> Note: the general half (no copying, the banned brand words, no real brands, never reusing clips) is in `docs/core-rules.md`.

### A10. Cliffhanger and CTA

- Use a different cliffhanger type each episode:
  - a hand on the forbidden thing
  - a voice where it shouldn't be
  - "don't turn around"
  - someone missing
  - everyone going quiet but one
  - a sound nobody made
  - a message
- Freeze on the key image of this episode's type: for example, the friend mid-forbidden-action, the empty spot where someone was, or the message on a screen. Include the threat's [TELL] in the same frame whenever the type allows.
- The CTA line is "Hit [GOAL IN WORDS] likes for part [N+1 in words]. Before [the danger in 3–7 words, ending on a concrete noun]." For example: "Before [FRIEND] opens that [THING]."
  - It runs 10–13 words over 4.0 s, in the narrator's voice at the same speed, a touch lower.
  - Its last noun flows into the hook's first image and sound when the video loops. Never end on a vague pronoun.
- The number on the end card matches the spoken goal exactly. Keep versions of the line ready for smaller goals (500, 250) that fit the same beat.

> In the config: `endCard` (the like-goal card) and the `has_cta` build-fail check.

## THE LOOK: THE BLUE-BLACK NIGHT (B1, B3, B4 and B6, horror parts)

B1, the palette and the mood (the rest of the paragraph is in `docs/core-rules.md`):
- Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow.
- The mood is spooky, clean and family-safe.

B3, the cast's colours:
  - Make the hero dark and muted, the friend loud and warm, the threat desaturated with one dark element, and the adult in soft neutrals.

B4, the cast's decals:
  - The friend gets exactly one decal. The threat gets none unless the bible gives it one.

### B6. Lighting: blue-black night, warm practicals, cold phone glow

- Base settings:
  - Background: #03050b.
  - Fog: FogExp2 #04070f at density 0.008–0.02 (default 0.012). Turn it off on flat inserts, extreme close-ups and overheads.
  - Hemisphere light: sky #1d2d52–#2a3d66, ground #0a0705–#140b06, intensity 0.16–0.35 (0.55–0.62 on wide room shots).
  - Environment map (PMREM): a dark #060a14 room with a warm strip panel (#ff8a2a ×5, scaled 0–1.6 per shot, and 0 after the practical dies) low on one side, and a cold window panel (#7090d0 ×1.3–1.4) high on the other. Env intensity 0.14–0.25 (0.12 once the practical is off).
- Warm practicals:
  - an emissive #ff9a3c at 6–9
  - a warm SpotLight #ff8a2a at about 45 (angle π/2.4, penumbra 0.95, decay 2)
  - warm rims #ff9a50–#ffa060 at 6–40
- Phone:
  - a screen emissive #5a8cff–#bcd6ff at 0.6–2.2
  - a RectAreaLight on the screen, #9fc4ff, at 3–6
  - a small point light at 0.6–3
  - a face-key spot #9fc4ff–#bcd0ff at 14–34 that follows the phone
- Flashlight: a #f4f7ff spot at 16–70 (angle 0.3–0.5, penumbra 0.55–0.9, decay 1.4–1.5) with 2048 px shadows, throwing long shadows across the set.
- Night fill: add a cold night fill (RectAreaLight #5a6c9e at 0.7–3.5) and a cold rim (#8aa8e8 at 10–22) on the hero's hair and shoulders, so the night is never a pure-black void.
- Moonlight: a #a9c6ff spot at 110–300 (220–260 typical) through a blinds texture (8–9 slats, 45–55% open). A thin cold sliver of it makes a dark gap read on a phone.

> In the config: `lightMoods` (these values, as the default night rigs) and `post.grade: 'night'`.

## CAMERA, SHOTS AND ACTING (C2, C3 and C4 horror parts; C5)

C2, the opening sequence:
- The opening sequence:
  1. an extreme close-up flash-forward
  2. the hero's close-up reaction
  3. a medium shot that reveals the premise
  4. an insert on the key prop
  5. a medium-wide that introduces the friend

C3, the friend:
- The friend never blinks.

### C4. The [TELL]

- The [TELL] reveal (these values are for a glint; scale them for another kind of tell):
  - a 24–36 px core with an 80–100 px bloom in the threat's signature colour
  - it pops on with a +45% flare decaying over 0.06 s
  - its blink is a 3-frame dip: 25%, 0%, 30%, then full
  - it sits in the same place in every shot (a glint clearly above the tallest head)

### C5. The freeze and the end card

- Keep the final shot's camera static, and pitch it about 1.7° in advance, so that after the punch-in the key action sits above the card (above y 700).
- Freeze the last frame for the final 4.5 s. On the freeze frame:
  - Flash red, RGB(200,0,0), at 60% for 3 frames. Settle to an 18% red tint, RGB(110,0,0), with a vignette darkening the edges by up to 55%.
  - Punch in from 100% to 120%, eased out over 8 frames and centred on the action.
  - Draw a red circle (radius 46 px, 6 px stroke) around the [TELL], tracking the punch-in.
  - Hit the stinger on the same frame.
- The end card (F6) pops in on the stinger frame with a 0.32 s scale bounce.
- When the CTA voice starts (about 0.5 s later), darken 40% and add a 3 px blur (a 4-frame ramp), ONLY below the card's top edge minus 20 px (with a 60 px feather). The frozen action above it stays sharp.
- Turn off the captions, the top label and the corner tally on the freeze. The CTA captions go under the card.
- Add nothing after the CTA's last frame, because the platform loops back to frame 1. The last frame and frame 1 must work as a hard cut, in sound and picture.

> In the config: `post.freeze` (these numbers), `overlays.endCard` (from core F6) and the `has_freeze` and `freeze_last` build-fail checks.

## VOICES (D1 and D2, horror parts)

> Note: from Part 2 on, the direction (item 4) overrides the pitch shifts and the whisper below: every voice is one voice, one speed and one level, and a copy uses the person's exact voice. Only the light wall muffle or the phone filter changes where a voice seems to come from.

D1, the friend and the threat:
- [FRIEND]: a clearly different, brighter voice (Ep 1 used am_puck at a base speed of 1.15), filtered with exactly: highpass=f=120,treble=g=3.
- [THREAT]:
  - Behind a barrier: its own voice at 0.95–1.0 and −1 semitone, then exactly: lowpass=f=1500,aecho=0.8:0.6:60|110:0.35|0.2,volume=1.3.
  - Copying someone: that person's voice at 1.0 and −3 semitones, with the same filter chain.
  - Close: 0.9, highpass 180 Hz, lowpass 6 kHz, dry, centred, with the D2 whisper.
  - Through a device such as a phone, radio, monitor or intercom (an untested starting point): its voice at 0.95–1.0, band-passed 300–3400 Hz, with light saturation and a faint hiss at −45 dBFS. Keep it dry, and caption it as the disguised voice.

D2, the threat's speed:
- Never speed up the threat.

## MUSIC AND SOUND (E1 moods, the horror palette)

### E1. Music: the moods

- One bed per mood section (RMS before the master):
  - dread: a low dark-ambient drone at about −30 dBFS, with an optional soft pulse every 0.75 s
  - goofy: a bouncy beat at about −27, only under the friend's intro, stopped dead
  - panic: a fast, rising string stab, plus a noise riser (600 Hz to 7 kHz) into the action cut and a slow-motion bass drop on the cut (peak −10)
  - creeping dread: a faint high whine or a thin rising sine, at −33 to −47
  - climax: a high violin tremolo rising under the last line, stopping hard on the freeze
  - CTA: a low drone at about −33.5, cut clean on the last frame
- Drop all music in sound-only tension beats, leaving room tone and one steady ambience.
- The silence before the biggest scare:
  - Cut the ambience dead (through an 8 ms fade) on the scariest word.
  - Then hold fx and music at exactly zero for at least 1.0 s (the mix stays below −90 dBFS).
- The stinger lands on the freeze frame, on the same frame as the end card. It's a sharp string screech (peak −11.5, big room) plus a deep boom falling from 72 to 30 Hz (peak −8, drive 1.3 or less, low-passed at 160 Hz) that rings for about 1 s. It stays quieter than the biggest scare, by peak and by loudness.

> In the config: `music` (moods, levels, hard cuts), `silence` and the `silence_before_peak`, `peak_loudest` and `music_under_voice` build-fail checks.

### E2. The horror sound palette

- Levels for horror hits:
  - The biggest scare is the loudest sound on full-range speakers AND on a phone. It's dry and close, with a peak of −2 dBFS before the master and a sub drop that rings for about 1 s.
  - Signature hits peak at about −3 dBFS after the master, with a room send at −11 dB.
- Repeated horror sounds:
  - Make the threat's signature sound once, as 2–3 fixed files, and reuse those every time it returns.
- Heartbeat:
  - Build it in steps: 70 to 74 BPM, then louder at 76 to 86, then pounding at 128 to 136, and 60 under the CTA.
  - Peaks rise from −23 to −12 dBFS. Each beat's level varies by ±0.5 dB, and the lub-dub gap by 5%.
  - It runs continuously across cuts. Step its level up in phase; never restart it.

> In the config: `sfxPalette`.

## CAPTIONS: ROLE COLOURS (F3)

  - [FRIEND]: the whole chunk in green #3DFF6E, their colour for the whole series. It also marks their name and their obsession words in the narrator's lines.
  - [THREAT] in a disguised voice: purple #B58CFF italic, with a 2–3 px jitter that changes every 2 frames. A danger word inside it turns red.
  - [THREAT] whispering close: red italic at 90% size, with no jitter.

> In the config: `captions.colours` and `roles.<role>.caption`.

## THUMBNAIL HOOK STYLE (I)

  - A 2–3 word hook in Inter Black ALL CAPS: line 1 red #FF2E2E at up to 1.18× the size of line 2, which is white.

## UPLOAD TEXT (J, horror parts)

- YouTube title: [rule or threat] + "(Part [N])". Patterns: "Never [Do X] If [Threat Does Y] (Part [N])", "My [Friend] [Did The Forbidden Thing] (Part [N])".
- YouTube description, this format's lines (the full order is in `docs/core-rules.md`, Part J):
  1. "A horror-comedy for teens and up."
  2. two lines: the rule, and who broke it
- Hashtags: the genre tags are #horrorstory #scarystory #animation.
- Disclosure: make the title and thumbnail read clearly as horror.

## QA ADDITIONS (H2)

- Search every scene file for decal changes on the friend. There must be none.

## NEVER DO THESE (horror-comedy)

- Never show the threat whole, lit while it moves, touching anyone, or with gore.
- Never give the friend a blink or a new expression.
