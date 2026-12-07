# Curfew Line: series bible

Format: `dystopian-survival` (formats/dystopian-survival/rules.md). This bible adds the series' own world, cast and
plan. Where it says nothing, the format's rules hold. What carries between parts lives in `carry.yaml`.

## 1. Logline and premise

**Logline:** On day forty-one, a missing girl's radio comes back on at dusk. Her brother follows the signal across the
ruins, one lit ring a night, toward the Wall that everyone is told to fear.

**The world:**
- The power failed years ago. Only the Wall still has light: a long blank concrete wall with squat towers.
- Outside it, the old city is ash-grey ruins. Each night, the Wall lights a few lamp rings in the ruins. Inside a lit
  ring you are safe until dawn.
- After the dusk siren, the Sweepers walk the dark streets. Anyone outside a ring is taken in. Nobody comes back to
  say where.
- People live by the notebook: the rules that kept them alive, written down and passed on.

**The long goal:** find Mara. Jude's older sister left on day thirty-eight to fix a radio relay and didn't come back.
On day forty-one her radio comes on at dusk for one minute, from somewhere toward the Wall.

**The long mysteries:**
- Who sends the broadcasts from the Wall?
- Why do the Sweepers never step inside a lit ring?
- Where do the people they take go?
- Is the signal really her?

## 2. Tone

- Tension first, about 85:15. One or two dry jokes per part, the first from Rook in the companion beat, none after
  the turn.
- Jude never panics in words. The picture and the silences carry the fear.
- **Never played for laughs:** Mara being missing, anyone being taken, hunger, the Sweepers.

## 3. Episode format (a 70 s part)

| # | Beat | Target time | Spoken words | Job |
|---|---|---|---|---|
| 1 | hook | 0–2.5 s | 4–6 | The supply or the danger, with a number: "Battery. Three cells left." |
| 2 | hook2 | to 4.5 s | 6–8 | "Day [N]." plus the fact that makes it worse. |
| 3 | setup | to 12 s | 16–20 | Where the signal points, the ring to reach before dusk, and the notebook rule. |
| 4 | companion | 12–17.5 s | 10–14 | Rook and the plan. Joke one. |
| 5 | approach | 17.5–24 s | 8–12 + 1.8 s sound | Moving out; two chirps or the far siren. |
| 6–8 | escalation | 24–43 s | 40–50 | Three obstacles, each costlier. The cost lands on the counter or the notebook. |
| 9 | turn | 43–50 s | 1.2 s sound + 8–12 | The plan breaks. No jokes from here. |
| 10–12 | cliffhanger | 50–64 s | 20–28 + 1.0 s silence | The rule pays off; the reveal; silence; the peak; someone in danger. |
| 13 | freeze | 64–64.5 s | 0 | The stinger; the end card pops. |
| 14 | cta | last 4.0–4.5 s | 10–14 | "Hit one thousand likes for part [N+1]. Before [the danger]." |

## 4. Narrator and voices

Jude narrates in first person, present tense: a flat field log of days, counts and verdicts. He speaks to the viewer
only in the CTA. All voices are local Kokoro, one voice, one speed and one level each, with no whispering and no
emotion.

| Voice | Use | Treatment |
|---|---|---|
| NARRATOR (Jude) | the voice-over, about 75% of the words | Kokoro `am_adam` at a fixed 1.09, no effects (the creator's choice: the first series' narrator voice) |
| ROOK | 3–4 lines a part, 4–7 words each | Kokoro `am_michael` at a fixed 1.0, no effects (`device` only when heard over the radio) |
| SWEEPER | the broadcast, only the fixed phrases (section 9) | Kokoro `am_onyx` at a fixed 0.95, always `device` |
| MARA | over the radio, at most 5% of the words | Kokoro `af_bella` at a fixed 0.82 (fitted once to the others' pace), always `device` until Part 7 |

## 5. Characters

### Jude (hero, the narrator)
- **Personality:** practical, tired, observant. He counts everything. He keeps the notebook.
- **Running gag:** he answers Rook's "Good news." with a flat verdict.
- **Gear and props:** the hand radio (`radio` prop, right hand), the notebook, a flashlight for the night scenes, the
  backpack.
- **Visual key:** a muted olive field jacket, with Mara's rust scarf as his one warm accent. Amber goggles pushed up.
- **Scale:** 1.0.
- **Identity lock:** `characters/jude.yaml` `lock`.
- **Decals:** default, blink, deadpan, scared, sad, shocked. They change only on a cut.
- **Voice line:** "Day forty-one. The patrol sweeps this street at dusk."

### Rook (companion)
- **Personality:** Jude's neighbour from the Overpass ring. Loyal, oddly cheerful, collects useless things, brave
  when it counts and useless at the wrong moment.
- **Running gag:** the sock count. He has found forty-one socks and no two match. His name tag stat goes up most parts.
- **Catchphrase:** "Good news." It always comes before useless news. At most once a part.
- **Gear:** the shoulder bag of finds.
- **Visual key:** a faded red-orange work jacket and a teal bucket hat that never change. One grey boot, one white
  sneaker.
- **Scale:** 1.08.
- **Identity lock:** `characters/rook.yaml` `lock`.
- **Decals:** exactly one (the smirk), locked. He never blinks; all his emotion is in his body.
- **Voice line:** "Good news. I found a sock."

### Mara (other: the sister)
- **Role:** the reason for the run. She is heard only over the radio until Part 7, in one minute a night.
- **Visual key:** charcoal-blue work jacket, long dark hair, and a mustard-yellow wristband on her right wrist. The
  wristband is the plant for Part 7. Her rust scarf is on Jude.
- **Scale:** 1.05.
- **Identity lock:** `characters/mara.yaml` `lock`.
- **Decals:** drawn in advance.
- **Voice line (radio):** "Jude. If you hear this, stay in the ring."

### The Sweepers (hunter): see section 9.

## 6. The notebook: the world's rules

The notebook is the `list` overlay in handwriting, held at least 4 s, with a red circle on the rule that matters.
Each rule is stated before it matters.

| # | Overlay text | Pays off |
|---|---|---|
| 1 | BE INSIDE A RING BY DUSK. | Part 1 |
| 2 | A RING WITH ONE DEAD LAMP IS NOT A RING. | Part 2 |
| 3 | ONE MINUTE OF RADIO A NIGHT. | Parts 1 and 6 |
| 4 | TWO CHIRPS: A SWEEPER IS ON THE STREET. | Part 1 |
| 5 | NEVER ANSWER A BROADCAST THAT SAYS YOUR NAME. | Part 3 |
| 6 | NEVER TRADE YOUR LIGHT. | Part 2 |
| 7 | SWEEPERS NEVER GO BELOW THE STREET. | Part 3 |
| 8 | IF THE SIGNAL MOVES, IT ISN'T HER. | Part 5 |

## 7. The supply: BATTERY

- **The counted resource:** the radio's battery cells, shown top centre as `BATTERY: [N]`. It starts at 4.
- **What spends a cell:** each night's one minute of radio to hear Mara's signal (rule 3). It goes down on the word
  that spends it.
- **What adds one:** a trade (Part 2) or a find (Part 4).
- **Plan:** P1 4→3, P2 3→4 (traded) and then lost back to 3, P3 3→2, P4 2→3 (found), P5 3→2, P6 2→1→0 (the
  cliffhanger), P7 0 with the radio dead, P8 none.
- It changes only on screen and carries in `carry.yaml` (`supply.count`).

## 8. The map, continuity and locks

**The route:** eight stops from the Overpass ring to the Wall. The progress dots count the stops left. On screen the
route always runs left to right, toward the Wall; a retreat runs right to left.

1. **The Overpass:** home, a ring under a broken road bridge.
2. **The Market Ring:** stalls inside a big ring; trading.
3. **The Drain:** storm tunnels under the street.
4. **The Relay Tower:** Mara's relay, on a roof.
5. **The Rail Yard:** wrecked carriages in rows (no train in motion).
6. **The Glass Hall:** an empty atrium with the glass gone.
7. **The Gate Road:** a wide open road to the Wall.
8. **The Wall.**

**Allowed light sources:**
- the low dusk sun (`dusk.ash`)
- warm ring lamps (#ffc27a)
- fire barrels
- the Wall's far tower lamps
- Jude's flashlight and the radio's amber dial
- the Sweepers' pale-cyan brow lamps, always the coldest light in the frame

Night is never black.

**Set locks:**
- Exteriors use the `ruins` kit; a ring location uses `params.ring` (a lamp ring of radius 5, with `ringOn` and
  `ringGap`).
- The Drain, the Relay roof, the Rail Yard and the Glass Hall each need a kit. Each is added to the engine when its
  part is written and goes through the look approval.

**Continuity:**
- Jude's scarf is on his right side and his goggles are always up.
- Rook's bag is on his left. His boot is on the right foot and the sneaker on the left.
- The Sweepers' lamps are always on.
- The day number only goes up.

## 9. The threat: the Sweepers

- **What they are:** the Wall's street patrol. Faceless figures in matte slate armour with a black glossy visor
  over the whole head and one small round pale-cyan lamp on the brow: the [TELL]. No insignia, no weapon.
- **Standing orders** (they never break them, until the finale):
  1. Walk the dark streets after the dusk siren.
  2. Never step inside a lit ring.
  3. Take in anyone outside a ring after curfew. It always happens off screen, in the dark or on a cut.
  4. Speak only the fixed phrases.
- **Broadcast lines** (the only ones, 3–6 words): "Curfew is in effect." "Return to a lit ring." "Remain where you
  are." "This street is closed." A broadcast with a name uses the same phrases: "Jude. Return to a lit ring."
- **Signature sound:**
  - the scanner, a two-tone chirp; two chirps means a Sweeper is on the street
  - heavy, even footsteps
  - the far dusk siren
- **Identity lock:** `characters/sweeper.yaml` `lock`.

**What may be shown:**

| Parts | Shown |
|---|---|
| 1–2 | the lamp in the haze, boots, a shadow on a wall, the full figure far away and small |
| 3–5 | the full figure at a middle distance, two together, the scanner sweep |
| 6–8 | a close shot of the visor (an empty reflection); the wristband (Part 7); the one run (Part 8) |
| Never | a face, a weapon pointed at anyone, a hit, grab or touch, blood, a capture on screen |

## 10. The style paragraph and the running gags

**Style (B1):** glossy plastic toy figures in hazy ash-dusk ruins. A low amber sun rakes through the dust and the
shadows are cool grey. The colour is drained except for Rook's red-orange jacket, Jude's rust scarf and the warm
ring lamps. At night, the rings are warm islands in blue dark, and the Sweepers' small cold lamps move between them.

**Running gags:**
- Rook's sock count.
- "Good news." followed by Jude's flat verdict.
- Jude counting things nobody asked him to count.

## 11. The season arc (8 parts)

Each part has one objective, three obstacles, one cost and a different cliffhanger type.

| Part | Title | Objective | Rule tested | Cost | Cliffhanger type |
|---|---|---|---|---|---|
| 1 | The Signal | Hear Mara's minute, then reach the Market Ring before the siren | 1, 3, 4 | a cell (BATTERY 4→3) | a light finds them, just short of the ring |
| 2 | The Market Ring | Trade for a cell without trading their light | 6, 2 | the flashlight; a ring lamp dies | a broadcast says Jude's name |
| 3 | The Drain | Go under the street, where Sweepers never go | 5, 7 | a cell (3→2) | a hatch closes behind them |
| 4 | The Relay Tower | Reach Mara's relay and read her last notebook page | 3 | Rook's bag of finds | the map is wrong: the signal comes from inside the Wall |
| 5 | The Rail Yard | Cross the yard before the sweep | 8 | a cell (3→2) | the companion is gone |
| 6 | The Glass Hall | Find Rook; one last minute of radio | 3 | the last cells (2→0) | the supply hits zero mid-word |
| 7 | The Gate Road | Cross the open road to the Wall | 1 | the notebook | someone they trusted is wearing the visor: a Sweeper with Mara's wristband |
| 8 | The Wall | The finale: the Sweepers' one run, the gate, the truth | all | — | a resolution and a plain "Like and subscribe" (to be approved) |

## 12. The like-goal plan and the do-not-copy list

**Like goals:**
- "Hit one thousand likes for part [N+1]. Before [the danger]." on every part but the finale.
- Ready versions at 500 and 250, for the same beat.

**Do not copy:** the format's A9 list holds in full. For this series also:
- no numbered sectors or districts
- no lottery, games or contests
- no night where the rules are lifted
- no glowing-eye robots
- no gas masks
- no white armour
- no light sweeping across a visor
- no lantern or lamplighter characters from any game
- no names taken from other works ("Sweepers" is a plain job word)

The rings, the notebook, the Sweepers' orders and the route are this series' own.
