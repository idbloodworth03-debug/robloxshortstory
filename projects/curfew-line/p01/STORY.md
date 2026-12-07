# Curfew Line, Part 1: "The Signal" (script draft for approval)

Format: dystopian-survival. Bible: `projects/curfew-line/bible.md`. When approved, this becomes `p01/video.yaml` word for
word. B01–B03 are timed from Jude's real voice (Kokoro am_adam at 1.09, rendered outside the engine). The rest are
estimates at 2.8 words per second (Rook 2.6, Sweeper 2.5, Mara 2.8). Jude's voice measures nearer 3.4, so the real cut
will likely run a few seconds shorter. The audio stage measures the real timings.

- **Objective:** reach the Market Ring before dusk, where Mara's signal is strong enough to hear.
- **Deadline:** the dusk siren. **Route:** left to right, the Overpass to the Market Ring.
- **Obstacles:** a Sweeper out before dusk; the main road closed by new barriers; spending a cell to find her.
- **Cost:** one cell (BATTERY 4 → 3). **Rule tested:** 1, "BE INSIDE A RING BY DUSK."
- **Cliffhanger type:** a light finds them (bible 11).

| # | Beat | ≈ time | Line | Picture and sound |
|---|---|---|---|---|
| B01 | hook | 0.0 | JUDE: "The radio's been dead for days." | Frame 1 in the world: Jude turns the radio over in the haze, its dial dark. Wind bed. Readout `DAY 41 · 3:50 PM`. |
| B02 | hook2 | 2.4 | JUDE: "My sister is missing. But last night, I heard her." | Insert: the dark dial. On "heard" it flickers amber once. Counter `BATTERY: 4`. Label fades in. |
| B03 | setup | 6.2 | JUDE: "Day forty-one. Mara left three days ago." | Wide: the ruins, the far Wall. The [TELL] plant: a pale-cyan dot in the haze for 10 frames. |
| B04 | setup | 9.7 | JUDE: "Her signal is too faint from here. The Market Ring is closer." | Progress dots: 8 stops, the first lit. |
| B05 | setup | 14.8 | JUDE: "Be inside a ring by dusk, says the notebook." | The notebook: `1. BE INSIDE A RING BY DUSK.` held 4 s, red circle. |
| B06 | companion | 18.8 | JUDE: "Rook comes too." / ROOK: "Good news. I found a sock." / JUDE: "One sock." | Two-shot. Name tag `ROOK – SOCKS FOUND: 42`. Joke 1 lands on the silence after "One sock." |
| B07 | approach | 24.6 | JUDE: "We leave at four. Three hours of light." | Readout `4:00 PM`. They move out, left to right. |
| B08 | approach | 28.7 | (sound only, 1.8 s) | Two far scanner chirps. Caption `CHIRP. CHIRP.` |
| B09 | escalation | 30.5 | JUDE: "Two chirps means a Sweeper. Before dusk, that never happens." | Far wide: the Sweeper small behind the fence, its lamp the coldest light. |
| B10 | escalation | 34.9 | JUDE: "The main road is closed." / ROOK: "Those barriers are new." | The barriers across the road. |
| B11 | escalation | 39.8 | JUDE: "I spend one cell to find her." | Counter ticks `BATTERY: 3` on "spend". Static. |
| B12 | escalation | 43.5 | MARA (radio): "Jude. If you hear this, stay in the ring." | Close on the radio; Jude listens. |
| B13 | turn | 47.5 | (sound only, 1.2 s) | The dusk siren, far off. Caption `SIREN.` Readout `6:40 PM`. |
| B14 | turn | 48.7 | SWEEPER (broadcast): "Curfew is in effect." / JUDE: "Twenty minutes early." | The sun drops; the light goes cold. No jokes from here. |
| B15 | cliffhanger | 52.9 | JUDE: "Be inside a ring by dusk. We are not inside a ring." | They run (the run music, once). Stamp `RULE 1: BROKEN` on "not". |
| B16 | cliffhanger | 58.0 | ROOK: "Ten more steps, Jude." / JUDE: "Then the chirping stops." | The ring lamps come on ahead. Every sound cuts dead on "stops" (the reveal). |
| B17 | cliffhanger | 62.2 | (1.0 s of total silence) | Hold on the two of them, still. |
| B18 | cliffhanger | 63.2 | (the peak) JUDE: "The lamp turns. Right at Rook." | The loudest hit: a scanner lock. Insert: the cold lamp swings to them. Caption `CLUNK.` |
| B19 | freeze | 66.6 | (0.5 s stinger) | Freeze on Rook facing the lens, the Sweeper's lamp behind him, ringed in red. |
| B20 | cta | 67.1 | JUDE: "Hit one thousand likes for part two. Before the lamp reaches Rook." | End card `1K LIKES = PART 2`. |

**About 71.6 s, 20 beats** (the limit is 14–20).

**Checks against the format rules:**
- **Hook:** your line, split across the hook pair. B01 is 6 words, 1.6 s measured (the limit is 2.5 s and 6 words), so
  the format's hook check passes without an exception. B02 finishes the sentence, and "I heard her" lands at about 5 s.
  The day is on the readout from frame 1 and is spoken in B03.
- **Words:** about 118 narrator, 14 Rook (3 lines), 9 Mara, 4 Sweeper (one fixed phrase). Numbers are words; the
  captions show digits.
- **Humour:** one dry joke (the sock), in the companion beat. Two flat verdicts more ("We are not inside a ring.",
  "Twenty minutes early."). Nothing after the turn.
- **The patrol:** shown only far and small, and as a lamp (Parts 1–2). It never touches anyone. A capture is never
  shown.
- **Overlays:**
  - readout: DAY 41 and the time
  - counter: BATTERY 4 → 3
  - progress: 8 stops
  - the notebook: rule 1
  - name tag: Rook
  - one stamp
  - sfx captions on the sound-only beats and the peak
  - end card
- **Plants:** the dead radio that wakes on "heard" (B02); the cold lamp in B03's haze; Mara's warning "stay in the ring", which they break by the end of the part.
- **Comment bait:**
  - Why is a Sweeper out before dusk?
  - Who put the new barriers up?
  - Would you spend the cell?
  - Is it really Mara?
- **Sounds to build first** (format `sfxPalette.toBuild`): `wind.ash`, `scanner.chirp` and `siren.far`. Each is
  added to the SFX library as a reusable sound before the mix.

**Narrator pace (needs your call):** the check wants 2.5–2.9 words per second, with no beat over 3.0. Jude's voice (the
same narrator as before, am_adam at 1.09) runs faster than that. I rendered every Jude line in this draft outside the
engine. It measured about 3.4 words per second overall, and the fastest line, "I spend one cell to find her.", measured
4.6. Part 5 failed the same check at 3.18 in the engine's own QA. Slowing the voice to 0.95 still measured 3.1, so a
slower speed alone does not fix it.
- **Recommended:** keep 1.09 and retune this format's pace check to the voice: about 2.9–3.6 overall, with a 4.8 cap per
  beat that catches only crammed lines. Write the reason in the rules.
- **Or:** leave the check as it is and record the fail as a judgement call, as in Part 5.
