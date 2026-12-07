# HOUSE RULES: blocky toy-figure dystopian survival shorts

**The dystopian-survival format pack.** This file holds everything specific to vertical survival shorts set in a collapsed, controlled world, for YouTube Shorts and TikTok. Every video in this format meets `docs/core-rules.md` first, then this file.
- The numbers are in `formats/dystopian-survival/format.config.ts`.
- The build-fail list (Part S) is that file's `buildFail`, which the qa stage runs.
- A new part starts from `formats/dystopian-survival/template.yaml`.

Precedence:
- **The creator's direction (below) comes first.** It sets:
  - tense with a little dry humour
  - a survivor narrates
  - a series of parts that each end on a cliffhanger
  - movies are a reference for the feel only
  - the standing voice and pacing direction
- Then this file, then `docs/core-rules.md`.
- The project's `bible.md` (Part S) and `carry.yaml` add the series' own rules.
- Lines in quote blocks are engine notes, not the creator's rules.

## THE CREATOR'S DIRECTION (overrides every rule below that conflicts)

1. **Survival in a dystopian world, with the feel of the genre's films.** Movies are a reference for the vibe only:
   - wide, hazy, empty ruins
   - a low sun through dust
   - long silences
   - scarcity you can count
   - a controlled city behind a wall
   - patrols, curfews and sirens
   - trades and hard choices

   Never a specific film's names, designs, maps, mechanics, scenes or lines (A9).
2. **Tense, with a little dry humour.** Tension and stakes carry every part. One or two short, dry jokes per part let the viewer breathe, all before the danger peaks, and none after the turn (A7).
3. **The survivor narrates.** One main character tells the story in first person, present tense, flat and practical, like a field log. The other characters get short lines (A4, A5).
4. **A series of parts, about 60–75 s each.** Each part has one objective and ends on a cliffhanger. A freeze on the danger shows a like goal for the next part (A10).
5. **Standing direction, carried over from the first series.**
   - One clear story line. Every cause and effect is explained in plain narration.
   - Slower pacing: about 14–20 beats of about 3–6 s each. The narrator runs about 2.9–3.6 words per second, no beat over 4.8 (see the pace note under Voices). The runtime is up to about 75 s, never padded.
   - Voices stay the same the whole time: one voice, one speed and one level per character. No whispering, no emotional delivery, no pitch shifts.
   - Write lines that work read flat.
6. **Talk in the scene (the creator's note on Curfew Line Part 1).** The characters talk to each other in the moment: they
   warn, react, argue and plan out loud ("Oh no. A Sweeper? Now?" / "Get down. We need to hide."). Most beats carry a short
   back-and-forth. The narrator's voice-over only bridges, states the rule and gives the verdicts. Lines stay short and
   still work read flat. Where this conflicts with the word share (A1), the narrator (A4) or the companion's line count
   (A5), this note wins.

> In the config:
> - `length.seconds` up to 75
> - `pace.narratorWps` 2.9–3.6 and `pace.maxWps` 4.8
> - `pace.beats` 14–20 and `pace.beatSeconds` 3–6
> - `voices.fitSpeed: false`, `voices.whisper.allowed: false`, `voices.pitchSemitones: [0, 0]`
> - `comedy.jokes` 1–2, `comedy.lastLaughAt`

## THE FORMULA (what every part feels like)

- A survivor narrates their own survival log in a flat, practical voice. Day numbers, counts and verdicts: "Day forty-one. Water for one more day."
- Their companion copes with jokes. They're loyal and useless at exactly the wrong moments, and their printed face never changes.
- The world has rules: curfew, the wall, the patrol's route, what the dust does at night. The story runs on following them, bending them and paying for it.
- Every part is one run: one objective (get X to Y before Z), a resource ticking down on screen, three obstacles, a cost, a turn and a cliffhanger.
- The threat is the patrol: faceless, slow, methodical. It's shown in parts and almost never runs. Its sound arrives before it does.
- Tension holds from the first second. Then comes one dead silence, the biggest hit, and the picture freezes on the danger with a like-goal card.
- The look: glossy plastic toy figures in hazy ash-dusk ruins. A low amber sun, cool grey shadows, drained colour, and big bold captions.

## PART S: THE SERIES BIBLE (written at the NEW SERIES step)

**Sections:**
- **Logline and premise (A0):**
  - the world in one paragraph: what collapsed, who controls what is left
  - the destination or long goal
  - the series' rules of the world
- **Tone:** the tension-to-humour balance, and what is never played for laughs (A7).
- **Episode format:** a beat-skeleton table with # | Beat | Target time | Spoken words | Job.
- **Narrator,** with a voice-cast table: Voice | Use | Treatment.
- **Characters.** For each one:
  - role
  - personality
  - running gag
  - catchphrase (companion only)
  - gear and props
  - visual key
  - scale
  - identity lock
  - voice line
- **The threat:**
  - the patrol's name and its standing orders (its rules)
  - its [TELL] (one small light)
  - a table of what may be shown in each range of parts, with a "Never" row
  - its signature sound and broadcast lines
  - its identity lock
- **The world's rules:** the exact overlay text of each survival rule in the narrator's notebook, and the part it pays off in.
- **The supply:** the one resource the series counts on screen (water, battery, filters, days of food), with its start value and where it goes up or down.
- **The map:** the route from start to destination as named places, with the distance or stops left (the progress overlay). Also continuity rules, the allowed light sources, and the set and prop locks.
- **The style paragraph (B1) and the running gags.**
- **An 8-part season arc:** one objective, one obstacle set and one cliffhanger type per part, with climbing stakes and the destination reached or lost in the finale.
- **The like-goal plan and a do-not-copy list (A9).**

**What carries between parts lives in `projects/<p>/carry.yaml`:**
- the day number
- the supply count
- the rules list
- stops left on the map
- running gags
- open threads
- the next part number and the like goal

**The build fails if any of these is true:**
- the runtime is over 75 s (direction 5)
- the narrator is outside 2.9–3.6 words per second overall, or any beat is over 4.8
- there are fewer than 14 or more than 20 beats, or a spoken beat (not the hook pair or the CTA) is outside 3–6 s
- the narration contains digits
- the hook is longer than 2.5 s or 6 words
- the last beat doesn't name the like goal and the next part
- the freeze is shorter than 4.5 s, or anything follows it
- there are fewer than 12 or more than 20 main shots, or more than 2 inserts
- the companion's face changes or blinks, or the patrol shows a face
- the patrol touches anyone on screen
- the silence before the peak is outside 0.8–1.2 s, or the peak isn't the loudest sound
- there is a whisper
- the label is missing after the hook
- the supply counter doesn't start at carry.yaml's count

> Every item here is a `buildFail` entry in `format.config.ts`.

## PART A: STORY

### A0. The engine

- **Every part is one run** with:
  - an objective (water, a part for the radio, a way through the fence, someone to bring back)
  - a deadline (dusk, curfew, the supply hitting zero, the patrol's next sweep)
  - a route
- **Three obstacles, each costlier than the last.** The world's rules decide what works. The narrator states a rule before it matters, so the viewer can see the solution and the danger coming.
- **One cost per part.** Something is spent, lost or traded, and the supply counter or the notebook shows it.
- **One rule per part is tested.** The companion bends it or the world forces it.
- **Across the series:** the journey to the destination (the progress overlay counts it down), the long mystery of the world (what's past the wall, who sends the broadcasts) and the slowly falling supply.

### A1. Length and pace

- Up to about 75 s, never padded. The narrator runs about 2.9–3.6 words per second, no beat over 4.8 (direction 5, retuned to the narrator's voice).
- About 14–20 beats. Spoken beats run about 3–6 s, with one new fact or event per beat. The hook pair is held to A3 and the CTA to A10.
- **Word share (a guide):**
  - narrator about 55–60% (voice-over and in-scene lines together)
  - companion about 30–35%
  - the patrol's broadcasts about 3–7%
  - anyone else about 5%
- **Shots:**
  - 12–20 main shots and at most 2 inserts
  - main shots 1.5–6 s, inserts 0.4–1.0 s
  - with no fixed cut count, but the picture changes at least every 4 s (core C2)
- Real pauses between sentences (0.4 s), and a hold after every scare.

### A2. Beat map (percent of runtime; a 70 s cut is shown in brackets)

| # | Slot | Share | Job |
|---|---|---|---|
| 1 | hook | 0–3.5% (0–2.5 s) | A stark, literal survival fact with a number and stakes, at most 6 words: "Water for one more day." The day shows on the readout. |
| 2 | hook2 | to 6.5% (to 4.5 s) | A plain new fact that makes it worse: "The only tap is past the wall." Never a restatement. The day may be spoken here ("Day forty-one.") or in the setup. |
| 3 | setup | to 17% (to 12 s) | Where and when (the readout shows the day and the hour), the objective, and the rule that will matter. |
| 4 | companion | 17–25% (12–17.5 s) | The companion and the plan. The first dry joke lands here. |
| 5 | approach | 25–34% (17.5–24 s) | Moving out. About 1.5–2 s is sound only: the patrol's signature (a far siren or a scanner chirp). The danger is now real. |
| 6–8 | escalation | 34–62% (24–43 s) | Three obstacles, each costlier: a route closes, a trade goes wrong, the patrol comes closer. The cost lands on the counter or the notebook. The second dry joke may land in the first half. |
| 9 | turn | 62–72% (43–50 s) | The plan breaks: the light changes, the siren stops, the patrol turns the wrong way, the supply runs out. About 1.2 s is sound only. No jokes from here on. |
| 10–12 | cliffhanger | 72–92% (50–64 s) | The rule pays off, then the consequence. Someone is in danger. Then the dead silence and the peak. |
| — | reveal | at about 83% | The key reveal word. Every sound cuts dead on it (mark: reveal). |
| — | peak | at about 85% | After 0.8–1.2 s of total silence, the biggest hit, the loudest sound in the video (mark: peak). |
| 13 | freeze | at about 92% | The 0.5 s stinger beat, freeze, end card. |
| 14 | cta | last 4.0–4.5 s | The CTA line (A10). |

### A3. The first 3 seconds

- **Frame 1 is already in the world:** the ruins, the haze, a figure doing something practical (checking a bottle, tightening a strap). There is no title, intro or greeting.
- **The narrator starts within 0.1 s.** The hook is at most 2.5 s and 6 words, literal, with a number in it (as a word): "Water for one more day." That is about the most that fits in 2.5 s, so the day number is not spoken in the hook: the readout shows it from frame 1 (the one small corner element), and the narrator says it in the next line or the setup.
- **Under the hook:** the wasteland bed (wind and a low drone) at least 17 dB under the voice, with no sub-bass.
- **Picture:** only the captions and one small corner element (the `DAY [N]` readout) in the first 1.5 s. The label fades in on the first cut.
- **3–6 s:** put a new question there ("The only tap is past the wall."), never exposition.

### A4. The narrator

- **The survivor narrates** in first person, present tense, in a voice-over with no lip-sync. They speak to the viewer only in the CTA.
- **Personality:**
  - practical, tired, observant
  - never panics in words; the picture and the silences carry the fear
  - counts things
- **Signature line patterns:**
  - "Day [N]. [Count of a thing]."
  - "[Rule], says the notebook." ("Never cross open ground at dusk, says the notebook.")
  - "[Thing]. [Flat verdict]." ("The fence. Electric again.")
  - "[Plan]. [What it costs]."
- **Two or three flat verdicts per part.** One of them may be the part's second dry joke.
- **Limits:**
  - at most 3 "..." pauses, only before reveals
  - never two lines within about 3 s that start with the same word
  - numbers always as words
- **On screen:** the narrator appears in about a third of their beats, always doing something practical (checking, counting, listening), never just posing.

### A5. Cast roles

At most 3 speaking roles per part (narrator, companion, the patrol's broadcast voice), and at most 3 figures sharp in one shot.

**hero** (the survivor narrator):
- Carries the gear: a backpack, the goggles, the notebook and the light source of the night scenes (flashlight or flare).
- Decals: drawn in advance (default, blink, deadpan, scared, sad, shocked).
- An expression changes only on a cut. Their emotion shows mostly in the body.

**companion** (the dry humour):
- Personality: one oddly specific optimism or obsession (collecting useless things, rating every meal, naming every dog they see). Loyal, brave when it counts, useless at the wrong moment.
- Lines: about 8–10 short lines per part (2–7 words), reacting in the moment, and at most one catchphrase (direction 6).
- Decals: exactly one locked decal, never swapped and never blinking. All emotion goes into the body.
- Signature colour: one warm, saturated element (a jacket or a hat) that stays the same all series.

**hunter** (the patrol, the threat):
- See A6. It has no face decal (a visor), and its one [TELL] is a small cold lamp.

**other** (traders, strangers, family over a radio):
- At most 5% of the words. Decals are drawn in advance.
- An outfit change goes through the lock.

> Config: `roles.hero`, `roles.companion`, `roles.hunter`, `roles.other`, `roles.narrator`; `cast.maxPerShot`.

### A6. The threat: the patrol

**What it is:**
- Faceless patrol figures in matte slate armour with a black glossy visor over the whole head.
- Each has one small round cold lamp on the brow: the [TELL].
- They serve whoever controls the wall. They never explain themselves.
- Their broadcasts are short and calm, and always the same few phrases: "Curfew is in effect." "Return to your zone." "Remain where you are."

**What may be shown, and when:**
- **Parts 1–2:** the lamp in the haze, boots, a shadow on a wall, and the full figure far away and small.
- **Parts 3–5:** the full figure at a middle distance, two of them together, and the scanner sweep.
- **Parts 6–8:** a close shot of the visor (an empty reflection), and something about who is inside.
- **Never:**
  - a face
  - a weapon pointed at anyone
  - a hit, a grab or a touch on screen
  - blood
  - a capture shown on screen; a capture happens in the dark, on a cut, or off screen

**How it moves:**
- Slowly and methodically: walks, stops, turns its head, scans.
- It runs on screen at most once per series, in the finale.
- It never touches anyone. Every near miss keeps at least 20 px at phone size.
- While a patrol is meant to be still (listening, scanning), it holds still within 2 px.

**Its sound:**
- A signature two-tone scanner chirp and heavy, even footsteps.
- A far siren for curfew.
- The broadcast voice: one locked voice, slow, with the device (speaker) filter.

> Config: `threat.*` (`minGapPx`, `staticTolPx`, `runsPerSeries`, `broadcastWords`); `roles.hunter.voice.fx: device`.

### A7. Tone and humour

- **Tension to humour is about 85:15.** One or two dry jokes per part, never more.
  - The first lands in the companion beat (17–25%).
  - The second, if any, lands in the first half of the escalation.
  - No jokes after the turn (62%). Never a joke on the peak, a loss or the cliffhanger.
- **Joke types that work:**
  - the companion's misplaced optimism ("Good news. I found a sock.")
  - an absurd trade
  - the narrator's flat understatement
  - a running count of something useless
  - a rule followed too literally
- **Joke types that don't:** slapstick, goofy music, record scratches, mugging to camera, punching down, memes.
- **Sound for a joke:** at most one soft comic sound per part (a `womp` or `pop`), placed just after the punch word, and no goofy music. Most jokes land on a beat of silence instead.
- **Never played for laughs:** hunger, losing someone, the patrol taking someone, real-world disasters or groups. Keep it 13+: no gore, no weapons used on anyone, no cruelty shown.

> Config: `comedy.*`.

### A8. Plants and payoffs

- **The notebook:**
  - The survival rules are written in the narrator's notebook (the handwritten `list` overlay, held at least 4 s, with a red circle on the rule that matters).
  - Every rule shown pays off in this part or a named later one (bible).
- **The supply counter** (top centre) changes only on screen, on the word that changes it.
- **One rewatch detail per part.** The [TELL] lamp is somewhere in the haze before the patrol is "introduced", 6–10 px at phone size, for about 10 frames.
- **Comment bait (4–5 per part):** a choice the viewer would make differently, a rule's loophole, a background detail, the long mystery.
- **Quotable lines (3–4 per part):** the hook, one verdict, the companion's joke, the cliffhanger line.

### A9. Originality and safety

- **The world, the patrol, the places, the rules and the names are the series' own.** Genre conventions are shared by many works and may be used: walls, curfews, ration counts, patrols, sirens, ruins, trading.
- **Stay clear of the well-known works** (no names, designs, maps, mechanics, scenes or lines):
  - The Hunger Games: arenas, tributes, districts, reaping, a three-finger salute
  - Mad Max: war rigs, chrome, war boys, the desert car-war look
  - The Last of Us (game and show): infected, spores, clicker sounds, the giraffe scene
  - The Road: the father-son walk, "carrying the fire"
  - Divergent: factions and aptitude tests
  - The Maze Runner: glade, maze, grievers
  - The Walking Dead
  - Fallout: vaults, the wrist computer, the vault suit look
  - Metro: tunnel stations and gas-mask filters as currency
  - Half-Life 2: gas-mask city police, a city number, the citadel tower
  - Snowpiercer: the train
  - A Quiet Place: sound-hunting creatures, sand paths
  - Squid Game: games, the coloured guards and their shape masks
  - Children of Men
  - 1984: Big Brother, telescreens
  - Battle Royale
  - Star Wars: white armoured troopers
  - Battlestar Galactica: a red light sweeping across a visor
  - Terminator: machine hunters, skulls
  - Blade Runner and Elysium: their skyline looks
  - The 100, Station Eleven, The Book of Eli, Waterworld, I Am Legend, Bird Box, District 9, The Purge
- **Freshness per part:** a new place on the map, a new rule, and a new cliffhanger type (A10) each part.
- **The patrol's look:** slate grey, a full black visor and one small round brow lamp. It is never white armour, never a sweeping light in a visor slot, and never a gas mask.
- **13+ always:**
  - no gore, no on-screen death, no weapons used on anyone
  - no real disasters, governments, flags or groups
  - no real brands or text in the 3D world

### A10. Ending and CTA

- **The freeze:** the picture freezes on the danger. The frame is chosen so the [TELL] or the danger reads at phone size, with:
  - a red flash
  - a punch-in
  - a red ring round the danger
- **The end card:** "[GOAL] LIKES = PART [N+1]", the same as the core end card.
- **The CTA line** (10–14 words, over the last 4.0–4.5 s): "Hit [goal in words] likes for part [N+1 in words]. Before [the danger in 3–7 words, ending on a concrete noun]." For example: "Hit one thousand likes for part three. Before the lamp reaches the fence."
- **Cliffhanger types** (a different one each part, rotating):
  - a light finds them
  - a broadcast says their name
  - the supply hits zero
  - a door or hatch closes behind them
  - the companion is gone
  - footsteps stop right behind
  - the map is wrong
  - someone they trusted is wearing the visor
- **The finale** may end the series with a resolution and a plain "Like and subscribe" CTA instead (the creator approved this for the first series).

## THE LOOK: ASH DUSK (B1, B3, B4 and B6, survival parts)

- **Style paragraph (B1):** glossy plastic toy figures in hazy, ash-dusk ruins.
  - A low amber sun rakes through dust. The shadows are cool grey.
  - Colour is drained except for one warm signature element per character.
  - Distant buildings melt into the haze.
  - Night is near-black blue with warm fire-barrel practicals and the patrol's cold lamps.
- **Palette:**
  - concrete greys (#5c5b59 to #86827b)
  - rust (#6a4632)
  - dust (#6e665a)
  - haze amber (#d39467)
  - cool sky (#56626d)
- **Each figure's colour:**
  - **hero:** muted field colours (olive, khaki, grey-brown) with one rust or amber accent (a scarf)
  - **companion:** one loud warm element (red-orange or teal) that never changes
  - **hunter:** slate and charcoal only, plus the cold lamp
- **Decals:**
  - **hero:** default, blink, deadpan, scared, sad, shocked
  - **companion:** exactly one, locked
  - **hunter:** none (the visor)
- **Light moods:**
  - **Day exterior:** `dusk.ash` (the default). A low amber sun about 60° off the lens, a cool grey-teal sky fill, a warm rim, and horizon-coloured haze fog. `params.haze` thickens it.
  - **Night exterior:** `night.moon`, with the `ruins` kit's `fire` barrel as the warm practical and the wall's tower lamps far off.
  - **Shelters and interiors:** `night.practical` (one lamp or fire), `night.flashlight` (the hero's light).
  - **The turn:** a light dies (`until:` on the rig).
  - Never a pure-black void (core B6).
- **Grade:** `ash` (cool shadows, warm highlights, saturation 0.8). Night scenes use `night`.
- **Sets:**
  - the `ruins` kit (husks, rubble, a wreck, barriers, a torn chain fence, dead trees, a far wall with towers, smoke plumes; anchors in engine/CONTRACTS.md)
  - `street`, `forest` and `terrain` dressed down with ruins props (`rubble`, `wreck`, `barrier`, `chainFence`, `deadTree`, `fireBarrel`)
  - interiors from `house.*` with the lights off
  - A series adds its own set kits to the engine when it needs them (a shelter, a checkpoint).

## CAMERA, SHOTS AND ACTING (C2, C3 and C4 survival parts; C5)

- **The opening sequence:**
  1. a wide or medium of the hero doing something practical in the haze (the hook)
  2. a close-up of the counted thing (an insert: the bottle, the battery)
  3. a wide showing the obstacle (the wall, the fence, the open ground)
  4. a two-shot introducing the companion
- **Wides earn the genre.** Every part has at least two wides where the ruins are bigger than the people. Use low camera heights and wide lenses (`lens` is the vertical field of view in degrees: 55–65 for wides, 35–45 for close-ups).
- **One screen direction per location:** the route always runs left to right on screen, toward the destination. A retreat runs right to left.
- **Acting:**
  - The hero checks, counts and listens. Small, practical moves.
  - The companion's emotion is all body: shrugs, a point, a thumbs-up at the wrong time.
  - The patrol stops, turns its head and scans. It moves slowly and never fast.
- **The [TELL]:**
  - the patrol's small round brow lamp, pale cyan, always the coldest light in the frame
  - in the freeze it's ringed in red
  - it never sweeps
- **The freeze and the end card (C5):** core numbers. The final shot is static. The hero or companion faces the lens, with the danger behind them, never between them and the camera.

## VOICES (D1 and D2, survival parts)

- **Narrator (hero):**
  - one locked Kokoro voice, chosen in the bible, at one fixed speed (the narration lands at about 2.9–3.6 words per second)
  - no effects
  - The creator wants the same narrator voice as the first series: Kokoro am_adam at a fixed speed of 1.09 (Milo's voice).
  - **Pace note (the creator's call, Curfew Line Part 1):** this voice runs faster than the format's first numbers
    (2.5–2.9 words per second, no beat over 3.0). Measured on Part 1's narration it runs about 3.4 overall, and short
    lines reach about 4.6. Slowing it to 0.95 still measured 3.1. The creator kept the voice, so the check was retuned
    to the voice: 2.9–3.6 overall, no beat over 4.8. The cap now catches only crammed lines.
- **Companion:**
  - one locked voice, one speed
  - no effects, except the radio filter when heard over a radio
- **Patrol broadcast:**
  - one locked voice, slower than the others (speed 0.9–1.0)
  - always the `device` filter (a harsher speaker)
  - only the bible's few fixed phrases, 3–6 words each
- **Everyone else:** one voice each.
  - Allowed effects only show where a voice comes from: `wall` (through a wall), `phone` and `device` (radio or speaker).
- No whispering, no pitch shifts, no emotional delivery, no per-line speed changes (direction 5).

> Config: `voices.fitSpeed: false`, `voices.whisper.allowed: false`, `voices.pitchSemitones: [0, 0]`, `voices.allowedFx`; `roles.<role>.voice`.

## MUSIC AND SOUND

### E1. Music: the moods

| Mood | Plays (registry bed) | Level | Use |
|---|---|---|---|
| wasteland | dread | -31 | The default bed under narration: a low drone. |
| stalk | suspense | -44 to -36 | The patrol is near: a thin high tension. It cuts dead on the reveal. |
| run | hype | -28 | A chase or a dash across open ground, at most once per part. It cuts dead on the stop. |
| loss | sad | -32 | After a cost, at most 4 s. Never under a joke. |
| camp | chill | -30 | A rare safe moment (a fire, a shelter), never in the last 30% before the cliffhanger. |
| cta | dread | -33.5 | Under the CTA. It cuts on the last frame. |

- **Hard cuts** (core's 8 ms) on the reveal, the peak, the freeze, a light dying, and the siren stopping. Everything else crossfades over 1.0 s.
- **No music** in sound-only beats: wind, ambience and the signature sound only.
- **The silence before the peak:** 0.8–1.2 s with the fx and music stems at exactly zero.
- **The peak:** the loudest sound in the video, dry and close (a slam, a lamp snapping on, a scanner lock). The stinger on the freeze is quieter than the peak.

### E2. The survival sound palette

| Family | Sounds |
|---|---|
| Patrol | `scanner.chirp`, `siren.far`, `step.concrete` (heavy, even), `hit.slam` |
| Survival | `radio.static`, `step.concrete`, `step.grass`, `whoosh.short`, `swish`, `door.creak`, `door.slam`, `door.latch`, `lights.on`, `hit.thud`, `hit.heavy`, `riser`, `heartbeat` (only in the last 30%) |
| Ambience | `wind.ash` (the default bed), `room.tone` (shelters), `rain`, `crowd.murmur` (a market) |
| Humour | `womp`, `pop` (at most one per part) |
| Stingers | `sting.horror` (freeze), `sting.sad` (a loss), `sting.hype` (a run starts) |

> Added by Curfew Line Part 1 (`engine/audio/sfx.py`):
> - `wind.ash`: a bed of filtered noise with slow gusts and no sub-bass.
> - `scanner.chirp`: a two-tone sine chirp with a short tail. Params: `count`, `gap`, `far`, and `lock` (a stutter into a held tone, the scanner locking on).
> - `siren.far`: a slow rising and falling wail far off, low-passed with a big outdoor tail. Params: `dur`, `period`, `lo`, `hi`.
> - `radio.static`: a hand radio's static burst with a click as it keys on. Params: `dur`, `flutter`.

## CAPTIONS: ROLE COLOURS (F3)

- **Narrator:** white, with one yellow key chunk per sentence (core).
- **Companion:** the whole chunk green (#3DFF6E), for the whole series.
- **Patrol broadcast:** purple (#B58CFF) italic, with no jitter (it's calm), plus red on a danger word.
- Never more than 2 caption colours on screen (core).

## OVERLAYS

| Overlay | Text | Use |
|---|---|---|
| label | `[SERIES] – PART [N]` | From the first cut after the hook to the freeze. |
| readout | `DAY [N] · [TIME]` | Top left, from frame 1 to the freeze (the hook's one corner element). The day carries across parts. |
| counter | `[SUPPLY]: [N]` | Top centre (for example `WATER: 1`). It changes only on screen and carries in carry.yaml. |
| progress | dots for the stops left on the map | At most twice a part: on the setup, and when a stop is reached. |
| list | the notebook (handwritten) | One rule held at least 4 s, with a red circle from the spoken number. |
| stamp | `[ITEM]: LOST`, `RULE [N]: BROKEN` or `[PLACE]: REACHED` | On the verdict word. At most 2 per part. |
| corner_pop | `[ONE-WORD WARNING].` or `[NAME], NO.` | At most 1 per part. |
| name_tag | `[NAME] – [DRY STAT]` | Once per character per series, for example `ROOK – SOCKS FOUND: 41`. |
| sfx_caption | `CHIRP.`, `SIREN.`, `CLUNK.` | Sound-only beats and the peak only. |
| reveal | payoff text built word by word | At most 1 per part. |
| end_card | `[GOAL] LIKES = PART [N+1]` | From the freeze to the end. |

No tally by default. A series that counts rule-breaks may add one in its bible.

## THUMBNAIL HOOK STYLE (I)

- **Two lines:**
  - the first in white: the situation ("ONE MORE")
  - the second in red: the stakes ("DAY OF WATER")
  - the first line 1.0x, the second 1.12x
- **The hottest spot** is the patrol's cold lamp or the counted thing.
- The cover is a real moment from the part, usually the settled freeze.

## UPLOAD TEXT (J, survival parts)

- **Genre line:** "A survival story for teens and up."
- **Story lines (two):** the objective and its deadline; the rule and what it cost.
- **Title patterns:**
  - "We Have [Supply] For One More Day (Part [N])"
  - "Never [Do X] After [Time] (Part [N])"
  - "[Number] Rules For Surviving [Place] (Part [N])"
- **Genre hashtags:** `#survival`, `#dystopia`, `#storytime`, `#animation`
- **Never:** the names of the works in A9, or any game-platform name or brand.

## QA ADDITIONS (H2)

**The picture review adds:**
- At phone size, the [TELL] is the coldest and brightest small light in every patrol shot.
- No patrol figure moves faster than a walk (except the finale run).
- Every wide shows the haze depth (the far buildings lighter than the near ones).

## NEVER DO THESE (dystopian survival)

- A face on the patrol, a weapon pointed at anyone, a hit or grab on screen, blood or an on-screen death.
- More than two jokes in a part, or any joke after the turn. Goofy music, record scratches, slapstick.
- A white armoured trooper, a gas-mask police look, a red light sweeping in a visor slot, or any design from A9's list.
- Real flags, governments, disasters, groups, brands or readable text in the 3D world.
- Digits in the narration, a whisper, or a voice that changes speed or emotion.
- A supply count that changes off screen, or a rule that pays off without being stated first.
