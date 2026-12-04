# Don't Open The Door, Part 2: "Your Own Voice" (Script)

Status: story v2, approved; step 2 done: every time below is measured from the rendered voices.

Every time below is measured from the rendered voice lines.

| | |
|---|---|
| **Series** | Don't Open The Door |
| **Episode** | Part 2, "Your Own Voice" (story v2) |
| **Rule** | 4: "IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER." (broken on screen in B16; the stamp lands on 'voice' in B17, about 0:54.95) |
| **Story clock** | Night 1, continued: 3:01 AM, straight on from Part 1's freeze, to 5:59 AM (one time-lapse, 3:03 to 5:58). The hook is a flash-forward to 5:59, marked '3 HOURS EARLIER' on the cut back. |
| **Runtime** | 74.40 s, one cut for YouTube Shorts and TikTok |
| **Spoken words** | 165 (narrator 131, brody 16, guest-milo 14, guest-brody 4) |
| **Narrator pace** | 2.43 words/s across the narrator's beats (2.78 with the scripted holds taken out); slowest beat 0.60, fastest 2.97 (B09) |
| **Voices** | NARRATOR am_adam x1.09; BRODY am_puck x1.15; GUEST-MILO am_adam x1.09; GUEST-BRODY am_puck x1.15. One speed and one level each, every line; no whispers, no pitch shifts |
| **Beats / setups / cuts** | 20 beats, 13 camera setups, 19 cuts |
| **Like goal** | 1,000 likes, end card **1K LIKES = PART 3** (set the real number from Part 1's first 48 hours) |
| **Source of truth** | `ep02/src/data.py`, built by `ep02/src/build.py` into this file, BEAT_SHEET.md, beats.json and narration.txt |

**The episode in one breath:** 5:59 AM: through Milo's bedroom door, in Milo's own voice: "Brody. It's me." Milo didn't say that. Three hours earlier, straight on from Part 1: Brody opens the closet into Milo's flashlight beam. Just coats, and a brass peephole that was never there, high on the back wall where the glint was. It blinks: the thing is behind that wall. Brody's "Coming!" let it in (rule 2), and when the light outside the front door died, it switched doors, front door to closet. It only moves in the dark, and Milo's beam is on it. The wall plays back "Love you, Mom. Drive safe." in Milo's exact voice: what he said to Mom at the front door that evening (it heard her too, which is where Part 1's Mom voice came from). Brody can't tell it from Milo. Rule 4: if you hear your own voice, don't answer. Milo doesn't. The power is out and Brody's phone is dead, so Milo's phone has to hold it till sunrise. Brody falls asleep on the couch. At 5:58 the phone dies. Now it can move, so Milo keeps his mouth shut. From the closet, in Brody's own voice: "Bro? Where you at?" Brody, asleep: "Couch, bro." Rule 4, broken: now it knows where he is. Three knocks, the third late, on Milo's bedroom door beside the couch, which now has a peephole, and Milo's voice: "Brody. It's me. Open the door." Milo isn't in there. He's on the hall floor, and if he yells, it finds him too. Brody's hand closes on the knob. Freeze at 5:59. CTA.

---

## What changed after your notes

| Your note on v1 | What v2 does |
|---|---|
| "Too all over the place." | One line of events, each caused by the one before: Brody's answer let it in; in the dark it switched doors to the closet; light holds it; the battery runs out; it finds Brody by his own answer; it knocks in Milo's voice on a door Milo isn't behind. The second plot (the call to Mom, the knocks at her house, the closet speaking with her), the side gags (the fingers, the barricade, the blanket, frisking the coats) and the cutaway to the fridge are gone. The scene never leaves the hall and the living room. |
| "The plot needs more pacing; it is moving too quickly." | 20 beats in 74.40 s instead of 29 in 57.25 s. The narrator averages 2.78 words per second with the scripted silences taken out (2.43 with them in), and no beat goes over 3.0 (v1: about 3.3). Each sentence is its own clip with 0.4 s after it (0.3 s in B14 since the rough cut), each beat carries one new fact, and each scare gets a hold: the closet swing (2.05 s before the first word), the black (1.4 s), the stamp (0.5 s), the knocks (2.35 s). |
| "Nothing is explained about how the monster gets in the closet." | B05 and B06 say it in two steps, the way Milo worked it out from Part 1: Brody answered it, and that let it in (rule 2 on screen); when the light outside the front door died, it switched doors (a red arrow draws front door to closet door). B04 shows where it is now: the new peephole blinks, so it is behind the closet's back wall, which is why the open closet looks empty. |
| "We need to do a better job with connecting the dots." | A 14-link cause-and-effect chain, every link said or shown on screen and tied to its beat (section 2), and the obvious viewer questions with the beat that answers each (section 3). Every rule Milo states is either on H.'s note or something he just saw happen; each is said once, before it matters. |
| "The voices should stay the same the whole time." | One Kokoro voice, one speed and one level per character for every line: the narrator is am_adam at 1.09 (Part 1's own base speed, now never fitted faster), Brody is am_puck at 1.15 with Part 1's fixed EQ (what Part 1 shipped with). No whispers, no pitch shifts, no per-line speed changes, no acted delivery. When it copies someone it plays that person's exact render; the only change is the same light muffle on every copy line, because it is behind a wall or a door. The lines are written to work read flat. |

---

## What changed at the rough cut

The rough cut was approved with these decisions; the voices were re-placed (no line re-rendered) and the picture, the sound and the export rebuilt and re-checked.

| Decision | What it does |
|---|---|
| B14's silence after the phone dies | The script asks for 1.0 s of total digital silence; the rough cut had 0.869 s. 'Now it can move.' now starts 0.10 s later (lead 1.3 -> 1.4 s, the gap before 'So I keep my mouth shut.' 0.4 -> 0.3 s; the pause between 'move.' and 'So' 0.434 -> 0.334 s) and the phone's electronic fall-off is 0.10 s instead of 0.15 s: the silence under -90 dBFS, from the fall-off's last sample to the first sample of 'Now', measures 1.017 s on the mix and in the MP4. 'So I keep my mouth shut.', every cut, every event and every other line stay exactly where they were (the line was re-placed, not re-rendered); the 'NOW IT' / 'CAN MOVE' captions follow the words. |
| The corner tally on the freeze | Off on the freeze, with the top label and the captions (VIDEO_RULES C5); the corner clock stays (the script), and the CTA captions sit under the end card. |
| The CTA | Stays over silence: no CTA music bed (the script's 'the CTA over silence'). |

---

## 1. Read-through

Every line in order, with what we see. The full per-beat production columns are in `BEAT_SHEET.md`.

**B01** `0:00.00` _Flash-forward to 5:59 AM: the same take as B18. Pitch dark. Extreme close-up of Milo's bedroom door: a small round brass peephole that was never there, high on the door (the closet peephole's height), in a ring of cracked paint. On frame 1 the door jumps with the late third knock. On 'me' the brass lens goes dark for 4 frames and comes back: it blinks._  
**MILO'S VOICE, through Milo's bedroom door (flash-forward to 5:59 AM):** Brody. It's me.  
*Overlays:* Only a small red corner clock '5:59 AM' (top-left). Nothing covers the peephole.

**B02** `0:02.48` _Hold on the dark bedroom door; the slow push-in continues. Nothing moves. Hard cut 0.5 s after 'that'._  
**MILO (V.O.):** I didn't say that.  
*Overlays:* Clock '5:59 AM' stays. Nothing else.

**B03** `0:04.06` _Hard cut back to 3:01 AM on Part 1's exact last composition, re-rendered (S02): in the hall, Brody's orange-wristband hand on the half-turned closet knob, Milo kneeling behind him mid-reach with his phone's flashlight beam on the slats, the brass glint in the dark between them. The '3 HOURS EARLIER' card holds over it for 1.0 s. The latch clicks (0.35 s) and Brody swings the door wide (0.35-1.2 s); the beam pours in and passes over Part 1's torn scrap, still lying on the closet floor. Cut at 1.2 s to S03: over Milo's shoulder, 0.85 s of silence on the dark hanging coats in the beam (one old brown wool coat among them, never singled out). Then 'Just coats.'_  
**MILO (V.O.):** Just coats.  
*Overlays:* On the cut: big center card '3 HOURS EARLIER' under a large clock spinning back '5:59' to '3:01', held 1.0 s, then the clock shrinks into the corner ('3:01 AM'). Top label 'DON'T OPEN THE DOOR - PART 2' fades in and stays to the freeze. Corner tally 'RULES BROKEN: 1' (carried over from Part 1), top-right.

**B04** `0:07.41` _S03 continues: the beam climbs the back wall above the coats and lands on a small round brass peephole high up, in a ring of fresh cracked plaster, exactly where Part 1's glint was. 0.6 s of silence on it, then the line. Cut on 'there' to S04: in the pause after the sentence the brass lens blinks once, slowly (dark for 6 frames), then holds dead still in the light. 'It's behind that wall.'_  
**MILO (V.O.):** And a peephole that was never there. It's behind that wall.

**B05** `0:11.77` _Down the hall: the front door, shut, the gap under it black where the building hallway's light used to leak until it died in Part 1. The rule 2 strip slides in over it; a red marker circle draws around 'ANSWERING LETS IT IN' on 'let it in'._  
**MILO (V.O.):** Brody answered it. That let it in.  
*Overlays:* Rule strip: '2. IF IT KNOCKS 3 TIMES, NEVER ANSWER. ANSWERING LETS IT IN.', held the whole beat, with the red circle on 'ANSWERING LETS IT IN'.

**B06** `0:14.83` _The strip slides off. The camera pans slowly from the front door along the hall to the open closet glowing with Milo's beam. In sync with 'switched doors' a red marker circle lands on the front door, a red arrow arcs through the air to the closet door, and a circle lands on that: door to door. 'It only moves in the dark.' lands on the closet, its back wall lit by the beam._  
**MILO (V.O.):** When the light outside died, it switched doors. It only moves in the dark.  
*Overlays:* The red door-to-door arrow (front door to closet door), drawn over 'switched doors', gone by 'dark'.

**B07** `0:19.62` _Back on the peephole in the beam, a tighter frame. Out of the wall, muffled, comes Milo's own voice: the goodbye he said to Mom at the front door that evening. The lens doesn't move._  
**MILO'S VOICE, through the closet's back wall:** Love you, Mom. Drive safe.

**B08** `0:22.79` _Brody asks the Milo kneeling beside him why he's in the wall. Milo, very obviously not in the wall, slowly turns his head to Brody._  
**BRODY:** Bro. Why are you in the wall?

**B09** `0:25.14` _Close-up on Milo, phone glow under his face, eyes on the wall. On 'door' his eyes slide down the hall toward the front door; on 'too' they come back to the wall._  
**MILO (V.O.):** Not me. I said that to Mom at our door. It heard her too.

**B10** `0:29.86` _The peephole in the beam again, waiting. The rule 4 strip slides in above it; a red marker circle draws around it from 'four'. After 'So I don't.', 0.5 s of the peephole holding still._  
**MILO (V.O.):** Rule four. If you hear your own voice, don't answer. So I don't.  
*Overlays:* Rule strip: '4. IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER.', held the whole beat (4.9 s, pause-bait), with the red circle drawn from 'four'.

**B11** `0:34.77` _A couple of minutes later (3:03). Both boys sit on the hall floor against the coat-hook wall, facing the open closet. Milo's phone is propped on the floor, its flashlight on the peephole. Brody reaches up and flicks the wall switch: click, click. Nothing (0.8 s, no voice). Then the line, Milo looking at his propped phone._  
**MILO (V.O.):** No power. My phone has to hold it till sunrise.  
*Overlays:* Corner clock '3:03 AM' (no flip). Battery icon by the propped phone: '61%'.

**B12** `0:39.17` _Brody holds up his own phone, offering it as a backup light: a black, dead screen. Snap punch-in (to about 120%) on 'nuggets'. The name tag pops beside his head._  
**BRODY:** Mine's dead. I was tracking my nuggets.  
*Overlays:* Name tag with an arrow beside Brody's head: 'BRODY - SURVIVAL SKILLS: -1'.

**B13** `0:41.92` _Time-lapse, locked off, from the living room. Brody gets up, walks out of the hall and flops onto the couch in the foreground (1.0 s, no voice). On 'asleep' a hard cut to his eyes-closed decal (a second start frame): asleep, readable in the foreground. Beyond him Milo stays on the hall floor in the closet's glow, awake; his propped phone keeps the beam on the closet. Milo's bedroom door, just left of the hall mouth, is plain: no peephole. The clock and the battery race the whole beat and land as the line ends; then 0.85 s on Brody asleep._  
**MILO (V.O.):** Brody falls asleep on the couch.  
*Overlays:* Clock races '3:03 AM' to '5:58 AM'; battery icon '61%' to '1%' (red); both land as the line ends.

**B14** `0:45.48` _Extreme close-up of the propped phone at 1%: at 0.3 s the screen and the flashlight die. Hard cut to black: one single cut, no flicker. 1.0 s of black silence, then 'Now it can move.' over the black. Cut on 'So I keep my mouth shut.' to Milo on the hall floor beside the open closet, in the dark: both his hands come up and clamp over his mouth._  
**MILO (V.O.):** Now it can move. So I keep my mouth shut.  
*Overlays:* The battery icon blinks '1%' and dies with the phone. Clock '5:58 AM'.

**B15** `0:50.05` _The pitch-dark couch: Brody asleep in the foreground, his eyes-closed decal just readable, the black hall mouth beyond. From far down the hall, muffled through the closet's back wall, Brody's own voice asks where he is. Brody stirs._  
**BRODY'S VOICE, from the closet's back wall, far down the hall:** Bro? Where you at?

**B16** `0:52.42` _Brody, still asleep with his eyes shut, answers his own voice and lifts a lazy arm. 0.8 s of silence separates the call from the answer._  
**BRODY:** Couch, bro.  
*Overlays:* The '(ASLEEP)' tag above the caption.

**B17** `0:53.93` _Locked on the dark couch. The 'RULE 4: BROKEN' stamp slams on 'voice' and shrinks into the corner tally, which ticks to 2. After 'is', a 0.5 s hold on the still, dark couch._  
**MILO (V.O.):** He answered his own voice. In his sleep. Now it knows where he is.  
*Overlays:* Stamp 'RULE 4: BROKEN' slams center on 'voice' and shrinks into the corner tally: 'RULES BROKEN: 2'.

**B18** `0:59.04` _0.2 s of silence on the dark couch. Then knocks on Milo's bedroom door, a few steps from the couch: KNOCK (0.20)... KNOCK (0.75)... ......KNOCK (1.85, late). On the first knock a red marker arrow draws from the hall mouth (the closet) to the bedroom door: it switched doors again. Brody sits up on the second knock. Cut on the late third knock to S01, the same take as the hook: the bedroom door in the dark, with a brass peephole high on it that wasn't there in B13. A 0.5 s hold, then Milo's exact voice through the door._  
**MILO'S VOICE, through Milo's bedroom door, beside the couch:** Brody. It's me. Open the door.  
*Overlays:* The knock counter top-center fills one dot per knock (o o o), the third late. The red arrow, closet to bedroom door, on the first knock (gone at the cut). Clock flips to '5:59 AM' on the first knock.

**B19** `1:04.87` _S13 again: Milo on the hall floor by the open closet, far from his bedroom, hands still clamped over his mouth. 'That's my bedroom. I'm not in it.' Cut on 'If I yell' to S12: close on the bedroom door from Brody's side, the new peephole high in the upper frame, the knob low; Brody's orange-wristband hand comes into frame and closes on the knob by 'too'._  
**MILO (V.O.):** That's my bedroom. I'm not in it. If I yell, it finds me too.

**B20** `1:09.70` _Freeze on S12's last frame with a red flash: the peephole high on Milo's bedroom door, Brody's wristband hand on the knob, a quarter turned. The end card pops._  
**MILO (V.O.):** Hit one thousand likes for part three. Before Brody opens my door.  
*Overlays:* End card '1K LIKES = PART 3' pops on the freeze and stays to the end. Red marker circle around the peephole. Clock '5:59 AM'. The corner tally, the top label and the captions are off on the freeze (C5); only the CTA captions, under the card.

---

## 2. How the dots connect

**In one line:** Brody answered in Part 1, so it's invited -> when the light outside died it switched doors, front door to closet: it only moves in the dark -> the closet opens into Milo's beam: just coats and a new peephole that blinks, so it's behind the back wall, held by the light -> it plays back Milo's goodbye to Mom from the front door (and has her voice too) -> Brody can't tell the copy -> Milo keeps rule 4 -> no power, Brody's phone dead: Milo's phone must hold it till sunrise -> Brody sleeps on the couch -> the phone dies at 5:58: it can move, Milo goes silent -> it asks in Brody's voice where he is -> Brody answers 'Couch' (rule 4 broken) -> it switches to the door beside the couch, Milo's bedroom (new peephole) -> knocks in Milo's voice: 'Open the door' -> Milo isn't in there, and yelling would give him away -> Brody's hand on the knob.

Each link is said or shown on screen in the beat named:

1. (Part 1; B05 says it, with rule 2's strip on screen): Brody answered the front door's three knocks ('Coming!'), and answering lets it in. So it is invited into the home.
2. (B06): When the light outside the front door died in Part 1, it switched doors, front door to closet (the red arrow draws it), and Part 1's knock then came from the closet. Milo works out the rule from that: it only moves in the dark.
3. (B03, B04): Brody opens the closet: just coats. A brass peephole that was never there sits high on the back wall, exactly where Part 1's glint was, and it blinks. So the thing is behind that wall, looking through it, which is why the open closet looks empty, and a new peephole means it's there.
4. (B03, B06): Milo's beam was already on the slats (Part 1's last frame) and pours in as the door opens. It only moves in the dark, so it stays put and Brody is fine.
5. (B07, B09): It keeps voices it hears at doors. The wall plays back 'Love you, Mom. Drive safe.' in Milo's exact voice: what Milo said to Mom at the front door that evening. It heard her too: that's where Part 1's Mom voice came from.
6. (B08): The copy is exact. Brody can't tell it from Milo; he asks the real Milo why he's in the wall.
7. (B10): Rule 4 says if you hear your own voice, don't answer. Milo doesn't.
8. (B11, B12): The power is out (Brody flicks the switch: nothing) and Brody's phone is dead. So Milo's phone is the only light holding it, and it has to last till sunrise.
9. (B13): Brody falls asleep on the couch in the living room. Milo stays on the hall floor at the closet. The battery runs down: one percent at 5:58.
10. (B14): The phone dies two minutes before sunrise. In the dark it can move. Milo keeps his mouth shut, so it doesn't know where he is.
11. (B15, B16, B17): So it asks, in Brody's own voice, from the closet: 'Bro? Where you at?' Brody, asleep, answers his own voice: rule 4, broken. He said 'Couch', so now it knows where he is.
12. (B18, with S01 from B01): In the dark it switches to the door nearest the couch, Milo's bedroom door (the red arrow draws it), and a new peephole is there (B04's pattern; the door was plain in B13). It knocks and asks in the voice Brody trusts, Milo's (B08 showed he can't tell): 'Open the door.'
13. (B19): Milo isn't in his bedroom. He is on the hall floor by the closet (B14, B19), so the voice behind that door is the copy. If he yells a warning, his voice tells it where he is too (B15-B17 just showed that).
14. (B19, B20): Brody's hand closes on the knob. Behind that door, in the dark, it can move. Freeze at 5:59, one minute before sunrise.

---

## 3. Questions a first-time viewer might ask

| Question | Where the episode answers it |
|---|---|
| How did it get in at all? | Brody answered it in Part 1, and answering lets it in (B05, with rule 2 on screen). |
| How did it get from the front door into the closet? | In the dark: when the light outside died, it switched doors (B06, with the red arrow). |
| Why does the closet look empty? | It's behind the back wall, looking through the new peephole; the peephole blinks (B04). |
| Why didn't it get Brody when he opened the closet? | Milo's beam was on the closet (Part 1's last frame, B03), and it only moves in the dark (B06). |
| Isn't opening a door after 3 AM rule 1? | Not raised on screen: Part 2 shows single rule strips (2 and 4), never the full note, and the light is why opening the closet cost nothing (B03, B06). Bible writers' note: rule 1's 'the door' is the front door, kept for Ep 8. |
| Where did it get Milo's voice, and Mom's from Part 1? | Milo said goodbye to Mom at the front door that evening; it heard them both (B09). |
| Why don't they just turn the lights on? | The power is out: Brody flicks the switch and nothing happens (B11). |
| Why not shut the closet on it? | A shut closet is dark inside, and in the dark it can move (B06). The beam has to stay on it (B11). |
| Why not leave? | The moment the light leaves the closet, it can move (B06, B11); the plan is to hold it till sunrise. |
| Why not use Brody's phone? | It's dead; he was tracking his nuggets (B12). |
| It watched them for three hours. Why does it have to ask where Brody is? | Its peephole faces across the hall, and the couch is out of its view (B13). In the dark it can't find someone who keeps quiet (B14), so it asks, and Brody tells it (B15-B17). |
| Why didn't it just take Milo when the light died? | He went silent (B14), so it didn't know where he was; it only knocks and asks, it never grabs. |
| Why does it ask in Brody's own voice? | That's rule 4's trap: your own voice asking where you are. Brody, asleep, answers on reflex (B15-B17). |
| Why doesn't Milo shout a warning? | B19: if he yells, it finds him too. That's the cliffhanger's choice, and Part 3 opens on it. |
| Why the bedroom door? | It's the door beside the couch, where Brody said he is (B16, B18). |
| Why does it end at 5:59? | The battery died at 5:58 (B13-B14), two minutes before sunrise, which was the plan (B11). Part 3 opens on sunrise at six. |

**Checked against the bible's monster rules (section 6) and the do-not-copy list:**

- Rule 1 (3:00 AM, knocks in threes, the third late): B18 is KNOCK... KNOCK... ......KNOCK on an inside door, after 3:00. Every event in Part 2 happens inside the home after 3:00.
- Rule 2 (keeps voices spoken near doors; can make new sentences in them): Milo's goodbye was said at the front door (B07, B09); Brody's voice was heard at the front door in Part 1 and right at the closet in B08. 'Bro? Where you at?' and 'Open the door.' are new sentences in borrowed voices.
- Rule 3 (can't come in unless invited): invited in Part 1; B05 says so.
- Rule 4 (any door once invited; one door at a time; changes doors only in the dark): front door to closet when the light outside died (Part 1, said in B06); the closet from B03 to B15; Milo's bedroom door in B18, after the phone dies. Never at two doors at once. Inside the closet it sits behind the back wall (bible change).
- Rule 5 (its face is a peephole; a peephole appears wherever it has been): the closet's back wall (B04) and Milo's bedroom door (B18), both high, at the height of Part 1's glint.
- Rule 6 (only moves in the dark): held by the beam from B03 to B14; never shown moving. The only thing it does in the light is blink (B04), which section 6's table allows for eps 2-3.
- Rule 7 (takes whoever opens a door for it): Brody opens its door at 3:01 in the beam and isn't taken (bible change: light holds it). The freeze is one turn of a knob from it, in the dark.
- It never touches anyone on screen, never runs and never jokes: it only knocks, blinks and speaks.
- Voices: every copy is the person's exact render with only the wall muffle (the creator's direction); the bible's 'a little deeper' and 'a beat too slow' are retired (bible change).
- Do not copy: A Quiet Place (it finds people by what they say, an answer and where they are, never by noise; it never hunts or runs; nobody says 'don't make a sound'). Lights Out (one single cut to black, no flicker). Coraline (the peephole is an eye, not a door to another world). DOORS (one brass peephole where the glint was, never eyes on walls; the closet is never a hiding spot). The Mimic (it copies only voices it heard near a door, never a whole person).

---

## 4. Voices

One voice, one speed and one level per character, for every line. No whispering, no emotional delivery, no pitch shifts and no per-line speed changes. A copy is the copied person's exact render; the only difference is a light muffle because it comes through a wall or a door.

| Voice | Who | Kokoro voice | Speed | Effects | Plan (rendered at step 2) | Mix |
|---|---|---|---|---|---|---|
| **NARRATOR** | Milo, first person, voice-over (never on camera) | am_adam | 1.09 | none | Kokoro am_adam at speed 1.09 for every line: Part 1's own base speed, so Milo sounds like Part 1, but never fitted faster per line (Part 1 went up to 1.35). The slower pace comes from the pauses between sentences. Read flat; the words and the pauses carry it. | Dry, centered and close, no muffle: always a different place from the copies. The reference loudness: every speaker is normalized to the same level. White captions. |
| **BRODY** | Brody, Milo's roommate | am_puck | 1.15 | Part 1's fixed 'bright' EQ (high-pass 120 Hz, treble +3 dB) | Kokoro am_puck at speed 1.15 with Part 1's fixed EQ for every line: exactly what Part 1 shipped with (ep01/audio/lines). No whisper (v1's B22), no shout, no sleepy treatment: B16's sleep is shown (eyes-closed decal, '(ASLEEP)' tag) and said (B13, B17), not acted. | Dry and close, placed where Brody is in the shot. Same loudness as the narrator. Green captions. |
| **GUEST-MILO** | The Late Guest using Milo's exact voice, from behind a wall or a door | am_adam | 1.09 | wall muffle | The narrator's exact render of each sentence (am_adam at 1.09, the same clip settings), so it is Milo's voice, not an imitation. B01 reuses B18's first two clips. | Required on every line, the same settings each time: the light through-the-wall muffle: low-pass about 3 kHz at 12 dB/octave, no reverb, no pitch change, panned toward its wall or door, then normalized to the same loudness as every other line. B07 from the closet's back wall (centered); B01 and B18 from Milo's bedroom door (left of center). Captions: purple #B58CFF italic with a 2-frame jitter (Part 1's door-voice style) on every copy line, so a copy never looks like the real speaker's white or green captions. |
| **GUEST-BRODY** | The Late Guest using Brody's exact voice, from behind the closet's back wall | am_puck | 1.15 | Part 1's fixed 'bright' EQ (high-pass 120 Hz, treble +3 dB) + wall muffle | Brody's exact chain (am_puck at 1.15 with his fixed EQ), so it is his voice, not an imitation. | Required, the same settings as every copy line: the light through-the-wall muffle: low-pass about 3 kHz at 12 dB/octave, no reverb, no pitch change, panned toward its wall or door, then normalized to the same loudness as every other line. From the closet, far down the hall from the couch (center, far). Captions: purple #B58CFF italic with a 2-frame jitter (Part 1's door-voice style) on every copy line, so a copy never looks like the real speaker's white or green captions. |

**Lines per voice:**

**NARRATOR** (131 words, 13 lines)

- B02 @ 0:02.48 (1.58 s): I didn't say that.
- B03 @ 0:04.06 (3.35 s): Just coats.
- B04 @ 0:07.41 (4.36 s): And a peephole that was never there. It's behind that wall.
- B05 @ 0:11.77 (3.06 s): Brody answered it. That let it in.
- B06 @ 0:14.83 (4.79 s): When the light outside died, it switched doors. It only moves in the dark.
- B09 @ 0:25.14 (4.72 s): Not me. I said that to Mom at our door. It heard her too.
- B10 @ 0:29.86 (4.91 s): Rule four. If you hear your own voice, don't answer. So I don't.
- B11 @ 0:34.77 (4.40 s): No power. My phone has to hold it till sunrise.
- B13 @ 0:41.92 (3.56 s): Brody falls asleep on the couch.
- B14 @ 0:45.48 (4.57 s): Now it can move. So I keep my mouth shut.
- B17 @ 0:53.93 (5.11 s): He answered his own voice. In his sleep. Now it knows where he is.
- B19 @ 1:04.87 (4.83 s): That's my bedroom. I'm not in it. If I yell, it finds me too.
- B20 @ 1:09.70 (4.70 s): Hit one thousand likes for part three. Before Brody opens my door.

**BRODY** (16 words, 3 lines)

- B08 @ 0:22.79 (2.35 s): Bro. Why are you in the wall?
- B12 @ 0:39.17 (2.75 s): Mine's dead. I was tracking my nuggets.
- B16 @ 0:52.42 (1.51 s): Couch, bro.

**GUEST-MILO** (14 words, 3 lines)

- B01 @ 0:00.00 (2.48 s): Brody. It's me.
- B07 @ 0:19.62 (3.17 s): Love you, Mom. Drive safe.
- B18 @ 0:59.04 (5.83 s): Brody. It's me. Open the door.

**GUEST-BRODY** (4 words, 1 line)

- B15 @ 0:50.05 (2.37 s): Bro? Where you at?

---

## 5. Overlays

Two single rule strips, never the whole note (no fridge cutaway, and rule 1 stays off screen while Brody opens a door). Each is one line of H.'s marker handwriting on a torn strip of yellowed lined paper, the same font as Part 1's note, sliding in over the shot, with the captions below it. Exact text, B05 then B10:

```text
2. IF IT KNOCKS 3 TIMES, NEVER ANSWER. ANSWERING LETS IT IN.
4. IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER.
```

- Corner clock, small, red, top-left: '5:59 AM' in the hook (B01-B02); '3:01 AM' from B03; '3:03 AM' from B11 (no flip); races to '5:58 AM' in the B13 time-lapse; '5:59 AM' from B18's first knock to the end.
- B03, on the cut back: a big center card '3 HOURS EARLIER' under a large clock that spins back '5:59' to '3:01', held 1.0 s, then the clock shrinks into the corner.
- Top label 'DON'T OPEN THE DOOR - PART 2' (small, white, top safe zone) from B03 to the freeze.
- Corner tally 'RULES BROKEN: 1' (carried over from Part 1) from B03; the 'RULE 4: BROKEN' stamp slams on 'voice' in B17 and shrinks into it: 'RULES BROKEN: 2', on screen to the freeze, where it goes off with the top label (C5; the creator's decision at the rough cut).
- B05: the rule 2 strip, a red marker circle around 'ANSWERING LETS IT IN' on 'let it in'.
- B06: a red marker arrow, door to door: a circle on the front door, an arc through the air (never along the floor) to the closet door, a circle on it; drawn over 'switched doors'.
- B10: the rule 4 strip, held the whole beat (4.9 s), a red marker circle drawn from 'four'.
- B11-B14: a small battery icon by Milo's propped phone: '61%' (B11), racing to '1%' in red (B13), gone when the phone dies (B14).
- B12: Brody's name tag with an arrow: 'BRODY - SURVIVAL SKILLS: -1'.
- B16: a small white italic tag '(ASLEEP)' above Brody's green caption.
- B18: the knock counter top-center, one dot filling per knock (o o o), the third filling late; a red marker arrow from the hall mouth (the closet) to Milo's bedroom door on the first knock, in B06's style, gone at the cut.
- B20: a red flash on the freeze, a red marker circle around the bedroom-door peephole, and the end card '1K LIKES = PART 3', on from the freeze to the end (4.70 s).
- Caption colours: narrator white with one yellow or red key word; Brody green; every copy line purple italic with a 2-frame jitter (Part 1's door-voice style); sound captions red.
- Not used in v2: the full rules note, the corner pops ('NOPE.', 'BRODY NO.'), the call screen, the goofy music.

---

## 6. Plants, payoffs and comment bait

| Plant | Where | What |
|---|---|---|
| The hook is the ending | B01 -> B18 | The flash-forward (Milo's bedroom door, the late third knock, 'Brody. It's me.', the clock at 5:59) is the same take and sound file as B18. On the loop, the CTA's last words, 'my door.', flow straight into it. |
| A new peephole means it's there | B04 -> B18-B20 | The closet peephole 'that was never there' blinks, and Milo works out it's behind that wall. At 5:59 a new one is on Milo's bedroom door, so the viewer knows what is behind that door before anyone says so. |
| Light holds it | B03-B06 -> B11 -> B14 | Part 1's last frame already has Milo's beam on the slats; the closet opens into it, and 'it only moves in the dark' (B06) explains why nothing comes out. B11 makes the beam the plan; B14 takes it away. |
| Brody can't tell the copy from Milo | B08 -> B18-B20 | He asks the real Milo why he's in the wall. So at 5:59 he trusts Milo's voice at the bedroom door. |
| Rule 4, kept and then broken | B10 -> B16-B17 | Milo keeps it ('So I don't.'); Brody breaks it in his sleep ('Couch, bro.'). |
| The battery and sunrise | B11 (61%, 'till sunrise') -> B13 (1% at 5:58) -> B14 (dead) | A visible countdown that gives the three-hour wait a clock and makes the dark inevitable: it dies two minutes short. |
| Brody's dead phone | B12 | Removes the second light before anyone asks for it. |
| Milo keeps his mouth shut | B14 -> B19 | He goes silent the moment it can move, before we learn why that matters; B15-B17 show what a voice gives away; B19 turns it into his dilemma. |
| The plain door | B13 -> B18 | Milo's bedroom door is plain in the time-lapse wide (never pointed at); at 5:59 it has a peephole. A rewatch detail. |
| Where Milo is | B13, B14 -> B19 | The time-lapse and the S13 shots keep Milo on the hall floor at the closet, far from his bedroom, so 'I'm not in it' is seen as well as said. |
| Part 1's evidence | B03 | The beam passes over the torn half of rule 8 still lying on the closet floor (Ep 3 reads its back). Never mentioned. |
| Long-mystery seed | B03 | An old brown wool coat hangs among the coats (Ep 7: H.'s coat with the photo). Never lit or framed on its own, never mentioned: set dressing for rewatchers only. |
| No fridge hum | all of Part 2 | The hum died in Part 1 when it got inside and never comes back; B11's dead switch clicks over that silence (bible 10.8: never explained). |
| Pause-bait | B05, B10 | Two single rule strips in H.'s handwriting, each held for the whole beat. |

**What the comments will argue about:**

- Should Milo yell "Don't open it"? If he does, it finds him; if he doesn't, Brody opens the door. (The debate; Part 3 answers it.)
- Count the knocks: three, the third late, on a bedroom door this time.
- When did the peephole get onto Milo's door? (B13 shows it plain.)
- Two minutes. The phone died two minutes before sunrise.
- Quotable lines: "Bro. Why are you in the wall?" / "Mine's dead. I was tracking my nuggets." / "So I don't." / "So I keep my mouth shut." / "That's my bedroom. I'm not in it."

---

## 7. Where this departs from the house rules or the bible (please approve or veto)

1. The format follows the creator's direction, not the old numbers: 74.40 s (A1: 56-59 s), 20 beats (A1: about 30), 165 words, the narrator at 2.78 words per second with the scripted silences out (A1: about 3.3), no beat at 3.0 or over.
2. The hook is two beats and opens on the copy, not the narrator: the late third knock at full level on frame 1, the copy's 'Brody. It's me.' at 0.45 s, then the narrator's 'I didn't say that.' (done by 4.06 s). A3 asks for the narrator within 0.1 s and the hook's knocks ducked. Reason: the hook is B18's exact take, and the copied voice has to be heard clean, right after the hit.
3. No standalone sound-only beats (A2 asks for about 2 s at the TEST, 1.2 s at the TURN, 1.5-2 s in the cliffhanger): the swing sits inside B03 (2.05 s), the black inside B14 (1.4 s), the knocks inside B18 (2.35 s), the stinger inside B20 (0.5 s). The creator asked for fewer, longer beats; each sound event lives in the beat it sets up.
4. Voices: the narrator at one fixed speed, 1.09, Part 1's base (Part 1 fitted lines faster, up to 1.35). No whispered lines (A4 asked for 4-5). Copies are the person's exact render plus a light wall muffle and purple jitter captions on every copy line (bible section 4's pitch-down for DOOR voices and the whispered INSIDE voice are dropped, so Part 1's 'Is my voice that deep?' tell is not repeated).
5. Part 1's freeze is matched exactly: ep01 S20's start frame has 'the cold white beam of the phone in Milo's other hand ... throwing long shadows across the closet slats', so B03 opens on that composition with the beam on the slats and the peephole in the dark behind them until the door swings open.
6. The hook's clock jump is marked: a '3 HOURS EARLIER' card with the clock spinning back, held 1.0 s on B03's cut (the house rules keep overlays out of the opening shots; this is the first shot of the flashback, not the hook).
7. Explaining overlays: two red marker arrows (B06 front door to closet, B18 closet to bedroom door) and two rule strips. Part 1's 'never point at a plant' rule still holds for the plants (the plain door, the scrap, the coat); these point at the main line on purpose, because the creator asked for every dot to be connected.
8. Cliffhanger type: 'a voice where it shouldn't be' plus a warning Milo can't shout (Milo's voice from the room he isn't in; yelling would give him away), replacing the bible's 'a voice on the phone' for Ep 2. The freeze keeps the wristband-on-a-knob image (bible 10.6). New CTA stakes line: 'Before Brody opens my door.'
9. No moonlight or dawn light anywhere in the dark section (B14-B20): any light would hold it. Those shots use the 'dark' ambient (a faint cold render fill so shapes read on a phone, with no in-world light source).
10. No phone call: Mom isn't heard in Part 2. Her borrowed voice from Part 1 is accounted for by 'I said that to Mom at our door. It heard her too.' (B09).
11. No full rules note and no fridge cutaway: the rules come in as single strips over the shot (rule 2 in B05, rule 4 in B10). It keeps the scene in one place and keeps rule 1 off screen while Brody opens a door.
12. A Quiet Place check: the dark rule is about what you say (an answer, where you are), never noise, and it never hunts.
13. Milo's bedroom door is where the built 3D set has it (the living room's front wall, left of the hall mouth, a few steps from the couch), not where the bible's map draws Milo's room. The section 8 map update is proposed below.
14. Comedy: two laughs (B08, B12) plus three flat verdicts (B10 'So I don't.', B14 'So I keep my mouth shut.', B19 'I'm not in it.'), against A7's laugh every 2-5 s. The name tag stays; the corner pops and the goofy music are dropped. The last laugh (B12) ends at about 56% (A7: 69-72%), right before the time-lapse and the dark: from there on, nothing is played for a laugh, and 'Couch, bro.' gets no comic sound.
15. The 'RULE 4: BROKEN' stamp lands at about 74% (B17, on 'voice'), in the dread section, not at the TEST (A2: 25-34%). The whole episode builds to one break.
16. Shots: 13 setups (A1: 16-20; the build's floor is 12) and fewer cuts, because each beat holds longer.
17. Brody isn't re-introduced as 'my roommate' (A4): Part 1 did that, and the name tag in B12 names him.
18. No 10-frame subliminal [TELL] plant (A8): the peephole is shown openly from B04, and in the dark section nothing can glint. The rewatch detail is the plain bedroom door in B13.
19. Section order follows A2 as a guide (hook, setup, rule, friend, the test, the turn, the cliffhanger, the freeze), not its percentages.

---

## 8. Bible changes this story needs (applied to SERIES_BIBLE.md only after you approve)

Each change says what it does to Episodes 3-8.

1. Section 11, Ep 2 synopsis: replace it with this episode (the one-breath summary above). Removed: the back wall's knocks and 'Your turn.', Brody answering for Milo, the three fingers by Brody's head, the couch barricade and the throw blanket, the closet rehearsing 'Mom? It's me.', the call to Mom, the closet speaking with her, the knocks at her door, the fridge hum coming back. Effect on Eps 3-8: delete the barricade continuity note (nothing to drag back before Night 2). The hand around a door frame stays unused and available for Ep 3. Only Ep 3's cold open (change 2) and Ep 8's 'after the phone call' (change 11) leaned on the removed beats.
2. Section 11, Ep 3 cold open (it relied on Ep 2 ending with knocks at Mom's door): it now picks up at 5:59 with Brody's hand on Milo's knob and Milo silent on the hall floor. Milo speaks anyway, and says the one thing the copy never would, because it never jokes: "Brody. You fell asleep during a monster." Brody lets go: "...Yeah. That's Milo." Now it knows where Milo is: KNOCK... KNOCK... on the closet, and the sun comes up at 6:00 before the third. Light holds it (change 3), so the night is over; by daylight the bedroom door is just a door with a peephole in it. Mom's morning text plants the weekend visit. Effect on Eps 3-8: Ep 3 loses 'She didn't answer, and texted "who knocks at 3am lol"'; the rest of Ep 3 is unchanged. Night 2 has power again (change 7).
3. Section 6, rule 6, extended: 'It only moves in the dark, and light holds it: while light is on it, it can't move or take anyone (it can still blink). In the dark it can switch doors, and it finds people by what they say: an answer, or saying where you are, tells it where you are; a silent person is hidden from it. Never by footsteps, breathing or snoring. It never hunts or runs; it stays behind doors and asks to be let out.' Rule 5 ('It sees through doors') stays: it sees what light shows its peephole. Effect on Eps 3-8: Ep 3 (a lit room) unchanged. Ep 4: the bulbs die at 2:58 and Brody reads the text out loud, so his voice gives him away, which now explains why he is the one taken. Ep 5: Milo's bait works because a new voice at the front door draws it. Ep 6: 'never let it hear you laugh' fits exactly; change 'hunting them through the dark apartment' to 'listening at every door of the dark apartment'. Ep 8: see change 4. This keeps clear of A Quiet Place.
4. Section 6, rule 7, clarified: 'It takes whoever opens a door it is behind after 3 AM, unless light is on it.' Effect on Eps 3-8: Ep 8, Milo opens the front door under the lit building hallway, so the light is on it and he is not taken; the Season 2 seed (he opened the door after 3 AM) stays. Ep 4's taking (saying the headcount) is the rule's other clause, unchanged.
5. Section 7, rule 1, writers' note: 'the door' in rule 1 means the front door. Brody opens the closet at 3:01 in Ep 2 without breaking it, and Ep 2 shows single rule strips, never the full note, so rule 1 isn't on screen there. Effect on Eps 3-8: Ep 8's rule-1 finale is untouched; the tally still ends Ep 2 at 2 (section 10.3).
6. Sections 6 and 8, the peepholes: 'Behind a door' includes the back wall of that door's closet or room: in Ep 2 it sits behind the closet's back wall and looks through a new peephole there. From Ep 2 on there are two permanent brass peepholes, the closet's back wall (exactly where Part 1's glint was) and Milo's bedroom door, both high up, at the height of something very tall. Effect on Eps 3-8: every later set carries both; Ep 3's peephole rule can use either; Ep 7's closet search passes the back-wall one.
7. Power (writers' note, never explained on screen): from the fridge-hum cut in Ep 1 (48.5 s) the home's power is out for the rest of that night, back by Night 2. Ep 2 shows it only through the dead switch (B11); section 10.8 stays (the hum is never explained). Effect on Eps 3-8: Ep 3 has power and lamps; Ep 4's bulbs dying at 2:58 stays a new event.
8. Sunrise ends its night (it follows from rule 6: daylight is light): at sunrise (6:00 in Season 1) it stops until the next 3:00 AM, when it knocks at the front door again (rule 1 unchanged). Ep 2 states it only as Milo's plan ('My phone has to hold it till sunrise.'). Effect on Eps 3-8: Ep 3's cold open resolves on it; every night has a hard end; Ep 8's 'Morning: Mom is safe' fits.
9. Exact voices (section 6 rule 2 and 'Voice mimicry', section 3, section 10.10): delete 'too calm, too even and a beat too slow', 'Each copy is a little deeper than the original, so Brody always notices', and section 3's 'Door voices slower (about 2.9)'. Copies are exact: the person's own voice, speed and level, with only a light muffle through the wall or door and purple jitter captions. Retire gag 10.10 ('The copy is always deeper'). Effect on Eps 3-8: Ep 5's 'Bro. Open it.' and Ep 6's laugh from the cabinet are exact copies (drop 'slow and too calm' from both synopses); Ep 8's 'Sweetie... don't answer that' is read flat in Mom's exact voice. Brody can't tell copies by their depth any more (B08 sets this up), which makes Eps 5-6 harder for him.
10. Section 4, voice cast: NARRATOR is am_adam at a fixed 1.09 (Part 1's base speed, never fitted per line); BRODY is am_puck at a fixed 1.15 with his fixed bright EQ (as Part 1 shipped); GUEST-[NAME] is that person's exact chain plus the light wall muffle and purple jitter captions (it replaces DOOR-[NAME] and INSIDE-[NAME]); PHONE-[NAME] is only for a real person on a real phone. ep02/src/voices.py is rewritten at step 2. Effect on Eps 3-8: every copy is cast as GUEST-[NAME]; real Mom (Eps 7-8) is af_heart at one fixed speed; no whispers anywhere.
11. Mom (sections 3, 5 and 11): she isn't heard in Ep 2; her borrowed voice is paid off by B09 ('I said that to Mom at our door. It heard her too.'), and her first contact is Ep 3's morning text. Section 5: 'She's on the phone in Episode 2' becomes 'She texts in Episode 3'. Section 3: 'paid off in Ep 2's phone call' becomes 'paid off in Ep 2 ("It heard her too.")', and 'heard on screen at the start of the closet's murmur' becomes 'played back from the closet's back wall'. Section 11, Ep 8: 'She drove all night after the phone call' becomes 'She came early for the weekend visit'. Section 11 stakes: 'in the walls and near Mom (2)' becomes 'in the walls, wearing our voices (2)'. Effect on Eps 3-8: Ep 7's 'outside.' text and Ep 8 work unchanged, with the visit planted in Ep 3.
12. Section 3, cliffhanger rotation: Ep 2 is 'a voice where it shouldn't be' (Milo's voice from the room he isn't in, and a warning he can't shout), replacing 'a voice on the phone'. Effect on Eps 3-8: none; their types are unchanged and still all different.
13. Sections 2-3, format numbers, per the creator's direction (production/VIDEO_RULES.md): runtime up to about 75 s, 14-20 beats, spoken beats about 3-6 s, the narrator at 2.5-2.9 words per second with no beat over 3.0, one new fact per beat, a hold after each scare, 2-4 laughs, no whispered lines. They replace section 3's 'about 3.3 words per second' and its beat-table numbers. Effect on Eps 3-8: every later script is written to these numbers.
14. Tally and name tag: Ep 2 still ends at 'RULES BROKEN: 2' and the name tag still reads 'SURVIVAL SKILLS: -1' (sections 10.3-10.4 unchanged). Effect on Eps 3-8: none.
15. Section 6, 'What we're allowed to show': Ep 2 shows peepholes only (two new ones, the closet's blinking once in the beam); the hand around a door frame moves to Ep 3's allowance. Effect on Eps 3-8: Ep 3 may use the hand.
16. Rule 1 timing: every Ep 2 event happens inside the home after 3:00 AM (v1's 3:05 knock at Mom's door is gone). Effect on Eps 3-8: nothing later relies on it visiting Mom's house; Ep 8 still works.
17. Section 8, map: redraw it to match the built 3D set: Milo's room left of the entry hall, its door on the living room's front wall just left of the hall mouth (a few steps from the couch); the bathroom right of the hall with the closet's depth inside it; Brody's room off the living room's right wall. Effect on Eps 3-8: every wide uses the built set's geography; Ep 2's ending depends on Milo's door being near the couch.

---

## 9. Alternate CTA lines (same beat, same timing)

| Goal | Spoken CTA | End card |
|---|---|---|
| 1,000 (default) | Hit one thousand likes for part three. Before Brody opens my door. | 1K LIKES = PART 3 |
| 500 | Hit five hundred likes for part three. Before Brody opens my door. | 500 LIKES = PART 3 |
| 250 | Hit two hundred fifty likes for part three. Before Brody opens my door. | 250 LIKES = PART 3 |
| 2,500 | Hit twenty-five hundred likes for part three. Before Brody opens my door. | 2.5K LIKES = PART 3 |

---

## 10. Shot plan (camera setups; locked at step 3)

| Setup | Beats | What it is |
|---|---|---|
| S01 | B01, B02, B18 | Extreme close-up: Milo's bedroom door in the pitch dark ('dark' ambient), a small round brass peephole that was never there, high on the door (the closet peephole's height, well above a toy figure's head), in a ring of cracked paint; locked off, very slow push-in. The hook flash-forward (B01-B02) and the same take for real in B18. |
| S02 | B03 | Part 1's last composition re-rendered exactly (ep01 S20's start frame): the entry hall, Brody's orange-wristband hand on the half-turned closet knob, Milo kneeling behind him mid-reach, his phone's flashlight beam on the slats, the brass glint in the dark between them; static. The latch clicks and the door swings open into the beam, which passes over Part 1's torn scrap on the closet floor. |
| S03 | B03, B04 | Over Milo's shoulder into the open closet: dark hanging coats in the beam (one old brown wool coat among them, never singled out); the beam climbs the back wall and lands on a small brass peephole high up in a ring of fresh cracked plaster, exactly where the glint was; slow push-in, about 10%. |
| S04 | B04, B07, B10 | Extreme close-up: the back-wall peephole in the beam, between two coat sleeves; locked off, very slow push-in. It blinks once in B04; B07 in a tighter frame; B10 at B04's framing under the rule strip. |
| S05 | B05, B06 | Eye-level shot down the entry hall: static on the front door (shut; the gap under it black where the building hallway's light used to leak) for B05, then a slow lateral pan past the coat hooks to the open closet glowing with the beam for B06. |
| S06 | B08 | Two-shot at the closet: Brody and Milo kneeling side by side in the beam's spill, the back wall just off-frame. |
| S07 | B09 | Close-up: Milo, phone glow under his face, eyes on the wall; static. |
| S08 | B11, B12 | Floor-level two-shot in the hall: both boys sitting against the coat-hook wall facing the open closet, Milo's phone propped on the floor with its beam on the peephole, the wall switch above Brody. Plus a snap punch-in on Brody and his dead black phone. |
| S09 | B13 | Time-lapse wide from the living room, locked off: the couch in the foreground (Brody asleep on it by the end, his eyes-closed decal readable), the hall mouth beyond with Milo on the floor in the closet's glow, Milo's bedroom door (plain, no peephole) just left of the hall mouth. |
| S10 | B14 | Extreme close-up: Milo's propped phone at 1%; the screen and the flashlight die: hard cut to black (one cut, no flicker). |
| S11 | B15, B16, B17, B18 | Medium from beside the couch in the pitch dark ('dark' ambient): Brody asleep in the foreground, his eyes-closed decal just readable, the black hall mouth beyond, Milo's bedroom door a dim shape on its left; locked off, a very slow push-in so the long dark hold stays alive. |
| S12 | B19, B20 | Close on Milo's bedroom door from Brody's side: the new peephole high in the upper frame, the knob low; Brody's orange-wristband hand enters and closes on the knob. The final shot (it becomes the freeze). |
| S13 | B14, B19 | Medium on Milo in the pitch dark ('dark' ambient): on the hall floor beside the open closet, back against the coat-hook wall, both hands clamped over his mouth; locked off. B14 (the hands come up) and B19. |

---

## 11. Build checks

Hard checks (the creator's direction for Part 2 on, plus the house checks that still apply; the build fails on any):

| Result | Check | Value |
|---|---|---|
| PASS | Runtime up to about 75 s (<= 75.0 s) | 74.40 s |
| PASS | 14-20 beats | 20 beats |
| PASS | No narrator beat over 3.0 w/s (words / beat length) | max 2.97 (B09) |
| PASS | Narrator average 2.5-2.9 w/s, scripted holds NOT counted as talk time | 2.78 w/s (2.43 with the holds counted) |
| PASS | Short sentences: every sentence <= 9 words | all 41 sentences, longest 8 words |
| PASS | whisper=False on every beat (no whispered lines) | all 20 beats False |
| PASS | One voice, one speed, one level per speaker (set once in VOICE_CAST, never per line) | NARRATOR am_adam x1.09, BRODY am_puck x1.15, GUEST-MILO am_adam x1.09, GUEST-BRODY am_puck x1.15 |
| PASS | Copies use the copied person's exact voice, speed and chain (+ only the wall muffle) | GUEST-MILO = NARRATOR + muffle, GUEST-BRODY = BRODY + muffle |
| PASS | No digits in the narration | none |
| PASS | Hook: first words by 1.0 s, hook done by 4.5 s | first words at 0.45 s (GUEST-MILO), hook done at 4.06 s |
| PASS | The last beat is the freeze and names the like goal and the next part | Hit one thousand likes for part three. Before Brody opens my door. |
| PASS | CTA_ALTERNATES[0] equals the CTA line | 1,000 (default) |
| PASS | Freeze >= 4.5 s | 4.70 s |
| PASS | 12-16 camera setups, every one used, none missing | 13 setups |
| PASS | Every cause -> effect link names the beat(s) that show it, and they exist | 14 links, 19 beats referenced |
| PASS | One 'RULE 4: BROKEN' stamp | B17 at 0:53.93 |
| PASS | Beat lengths add up (lead + clips + 0.4 s gaps, or the beat's own gaps, + tail; one clip per sentence) | all beats |
| PASS | data.py's gaps are the ones the voices were placed with (audio/timing.json) | all beats |
| PASS | data.py's dur and clips are the measured ones (audio/timing.json) | all 20 beats |
| PASS | No forbidden platform or brand words (A9) | none |

Targets (reported, not fatal):

| Result | Check | Value |
|---|---|---|
| PASS | Narrator beats about 3-6 s (hook and freeze excepted) | all in range |
| PASS | Brody: 2-4 lines, at most one 'bro' each | B08 7 w, B12 7 w, B16 2 w |
| PASS | At most 3 '...' pauses | 0 |
| PASS | No two sentences within 3 s start with the same word | none |
| PASS | 2-4 laughs, the first by 30 s | B08 0:22.79, B12 0:39.17 |
| PASS | Scare peak (the loudest hit) at 80-90% | B18 late third knock at 60.89 s = 81.8% |
| PASS | Freeze at 92-95% | 69.70 s = 93.7% |
| PASS | CTA 10-13 words over a 4.0-5.0 s freeze beat | 12 words, 4.70 s |
| PASS | Every copy line says where it comes from (the muffle's direction) | B01: through Milo's bedroom door (flash-forward to 5:59 AM), B07: through the closet's back wall, B15: from the closet's back wall, far down the hall, B18: through Milo's bedroom door, beside the couch |
| PASS | A hold or a silence after each scare (TURN onward) | B03 2.05 s, B04 0.60 s, B11 0.80 s, B13 1.00 s, B14 1.40 s, B17 0.50 s, B18 2.35 s, B20 0.50 s |

Numbers for reference:

| | Measure | Value |
|---|---|---|
| info | Beats with their own gaps between sentences (every other beat: 0.4 s) | B14 0.30 s |
| info | Cuts (timeline segments, freeze excluded) | 19 cuts, one every 3.9 s on average |
| info | Narrator pace per beat (words / beat length; with the holds taken out) | B02 2.53, B03 0.60 (1.54), B04 2.52 (2.93), B05 2.29, B06 2.92, B09 2.97, B10 2.65, B11 2.27 (2.78), B13 1.69 (2.34), B14 2.19 (3.15), B17 2.74 (3.04), B19 2.90, B20 2.55 (2.86) |
| info | Words per voice | NARRATOR 131 (79%), BRODY 16 (10%), GUEST-MILO 14 (8%), GUEST-BRODY 4 (2%) |
| info | Scripted holds (no voice; a picture or sound event) | 9.20 s in 8 beats |
| info | Last laugh (A7 guide 69-72%) | B12 ends at 56.3% |
| info | Timing basis | times measured from the rendered lines (audio/timing.json) |
