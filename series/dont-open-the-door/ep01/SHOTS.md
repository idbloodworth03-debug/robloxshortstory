# Don't Open The Door, Episode 1: Shot Sheet (AI generation)

20 shots for a 57.6 s episode. Every prompt below is **identical to `beats.json`** and fully self-contained: it already contains the STYLE LOCK, the relevant character, set and monster locks (verbatim), the action, the light, an audio line and the Avoid line. Copy and paste each one as it is.

---

## How to use this sheet

1. **Run the one-time model test** if you haven't yet (Production Guide, section 2.1). Generate three test shots in Omni Flash 1.2, Veo 3.1 Lite and Kling 4.0, and keep the model whose blocky toy look matches the reference sheets best. This sheet assumes Google Flow: **Omni Flash 1.2** for character shots and **Veo 3.1 Lite** for props and inserts.
2. **Generate the 7 reference images first** (prompts below) in Flow's image generation or the Gemini app.
   - Make 3-4 candidates of each, pick one, and save it under its exact ID (`REF-MILO.png` and so on).
   - **Never regenerate a reference.** They are canon for the whole series.
   - REF-GUEST is never shown in Episode 1. It only keeps the single finger in S17 on-model.
3. **For every shot, in order:**
   1. **Start frame:** in the image tool, attach the shot's listed references and paste the shot prompt. Keep the still that matches the references best.
   2. **Animate (image-to-video):**
      - **Omni Flash 1.2 shots:** attach the start frame plus up to 2 of the listed references (3 images maximum in Flow), paste the same prompt, and set 9:16, 720p and the listed generate length.
      - **Veo 3.1 Lite shots:** attach the start frame only (Veo takes no reference images), paste the same prompt, and pick 4, 6 or 8 s as listed.
   3. **Generate 2-3 takes per shot**, or the "takes to budget" listed, which is higher for two-character and monster shots. Keep the best take and trim it to `use_seconds` in the edit.
   4. **Upscale the keeper to 1080p.** This is free for 1-10 s clips on paid Flow plans.
4. **Mute all generated audio** in CapCut: select every clip and set Volume to 0.
   - The "Audio:" line in each prompt only stops the model from inventing music or speech.
   - Keep an AI knock only if it lands exactly on the beat, and detach it as SFX.
   - Never keep AI voices.
5. **Don't edit the lock paragraphs.** If the tool has a negative-prompt box, paste the negative prompt into it. The Avoid line already ends every prompt, for tools that don't have one.
6. **No readable text from the AI, ever.** The fridge note, the torn scrap and the phone screen are generated blank. All readable text is a CapCut overlay (SCRIPT.md, section 4).
7. **When a shot fails**, work down this ladder:
   1. Re-roll once.
   2. Use the **fallback prompt** (risky shots have one below).
   3. Simplify and shorten.
   4. Hide the problem with the camera (back of the head, silhouette, tighter crop).
   5. Rescue it in the edit: use the good 1-2 s, punch in, or darken.
   6. Replace it with an insert.

   Never generate contact between two characters in one clip (no grabbing, tackling or pulling).
8. **Log every keeper** in the continuity log at the bottom of this sheet.

**Credit budget at the full take budget:** about 642 Omni Flash 1.2 credits (3 credits/s at 720p) plus about 160 Veo 3.1 Lite credits (10 per clip), so roughly **802 credits**. Most props land in one take, so expect less. Prices are from the Production Guide (verified 2026-11-29); always check the number Flow shows before you generate.

---

## Locks (paste verbatim, never paraphrase)

**STYLE LOCK** (in every prompt):

```text
STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing.
```

**AVOID line** (ends every prompt):

```text
Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**CHARACTER LOCK: MILO**

```text
MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes.
```

**CHARACTER LOCK: BRODY**

```text
BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal.
```

**MONSTER LOCK: THE LATE GUEST** (Episode 1 shows only one fingertip, in S17; everything else is shadows, the mail slot and composited glints):

```text
THE LATE GUEST: a towering blocky figure twice the roommates' height, stooping, with a broad flat torso shaped like a door. Matte putty-gray plastic skin like an unpainted toy. Dark-navy blazer one size too small, tiny brass buttons. Extra-long gray fingers with one joint too many. Head: a smooth featureless cube, one round brass peephole lens in its center.
```

**SET LOCK** (apartment master):

```text
SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs.
```

**SET LOCK: FRONT DOOR**

```text
FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in.
```

**SET LOCK: CLOSET DOOR**

```text
CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall.
```

**PROP LOCK: FRIDGE NOTE**

```text
FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly to the door of an old cream-colored fridge with two strips of yellowed tape. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper.
```

**PROP LOCK: TORN STRIP** (the bottom half of the note, used once it is off the fridge):

```text
TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook paper with a jagged top edge and no writing on it.
```

(Mom's character lock is in the Series Bible. She is voice-only in Episode 1.)

---

## Reference image prompts (generate these first)

### REF-MILO

**Purpose:** Milo's canonical look (front + 3/4). Attach to every shot that shows Milo or his hands.

```text
Character reference sheet on a vertical 9:16 canvas: the same character shown twice side by side, full body, front view on the left and three-quarter view on the right, neutral standing pose, arms relaxed, no props, plain mid-gray studio background, one soft even key light so every color reads clearly. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### REF-BRODY

**Purpose:** Brody's canonical look (front + 3/4), with the orange wristband and mismatched slides clearly visible. Attach to every shot that shows Brody or his hand.

```text
Character reference sheet on a vertical 9:16 canvas: the same character shown twice side by side, full body, front view on the left and three-quarter view on the right, neutral standing pose, arms relaxed, no props, plain mid-gray studio background, one soft even key light so every color reads clearly. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. Make sure the bright orange wristband on his right wrist is clearly visible in both views, and that the left slide sandal is blue and the right one is green. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### REF-GUEST

**Purpose:** The Late Guest's canonical design. Never shown whole in Episode 1: used only so the single finger in S17 matches, and as canon for later episodes. Keep this image private.

```text
Creature reference sheet on a vertical 9:16 canvas: one full-body front view, standing stooped as if under a low ceiling, long arms hanging at its sides, plain dark-gray studio background, one soft cold key light from above. THE LATE GUEST: a towering blocky figure twice the roommates' height, stooping, with a broad flat torso shaped like a door. Matte putty-gray plastic skin like an unpainted toy. Dark-navy blazer one size too small, tiny brass buttons. Extra-long gray fingers with one joint too many. Head: a smooth featureless cube, one round brass peephole lens in its center. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### REF-SET

**Purpose:** Apartment master: locks the geography (couch faces the front door, closet on the hallway's right wall, fridge to the left). Attach to every wide shot.

```text
Wide establishing master shot of an empty apartment, vertical 9:16, camera at standing height behind the couch looking down the short entry hallway to the front door, with the kitchen corner and fridge visible at the left edge of the frame and the closet door clearly visible on the hallway's right wall. No characters. Night: lit only by the warm orange light leaking under the front door and a faint cold glow from the kitchen. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### REF-DOOR

**Purpose:** Front-door hardware (knob, deadbolt, peephole, mail slot, light gap). Attach to every door shot.

```text
Prop reference, vertical 9:16: the front door seen straight on from inside, the whole door visible from the floor to the top of the frame, closed. A dim neutral light lets the brass hardware read clearly, and the warm orange strip of light glows in the gap under the door. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### REF-CLOSET

**Purpose:** The white slatted closet door (shut). Attach to every closet shot.

```text
Prop reference, vertical 9:16: the closet door seen straight on, the whole door visible, fully shut, in a dim hallway, lit by a soft white light from the left so the slats and their black gaps read clearly. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### REF-NOTE

**Purpose:** The blank fridge note and its torn-off strip. Readable rules are ALWAYS an edit overlay.

```text
Prop reference, vertical 9:16: close-up of the fridge note on the fridge door, lit by a white flashlight beam. In the lower part of the frame, lying on a dark wooden floor, is the torn-off bottom strip of the same paper, blank, with a jagged top edge that matches the tear. FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly to the door of an old cream-colored fridge with two strips of yellowed tape. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```


---

## Shot overview

| Shot | On screen | Use / generate (s) | Model | Takes | References | What happens |
|---|---|---|---|---|---|---|
| S01 | 0:00.0-0:01.4; 0:19.7-0:20.8 | 2.5 / 6 | Omni Flash 1.2 | 3 | REF-BRODY, REF-DOOR | Brody's orange-wristband hand grabs and turns the front doorknob (flash-forward, then the real moment). |
| S02 | 0:01.4-0:03.2 | 1.8 / 4 | Omni Flash 1.2 | 3 | REF-MILO | Milo frozen in the dark, lit by his phone, eyes sliding toward the door. |
| S03 | 0:03.2-0:05.6 | 2.4 / 6 | Omni Flash 1.2 | 3 | REF-MILO, REF-SET, REF-NOTE | Milo's flashlight finds the fridge note; behind him the closet is open a crack. |
| S04 | 0:05.6-0:09.8 | 4.2 / 6 | Veo 3.1 Lite | 2 | REF-NOTE, REF-MILO | Tilt down the blank note to its torn edge (rules overlay). |
| S05 | 0:09.8-0:12.5 | 2.7 / 6 | Omni Flash 1.2 | 3 | REF-BRODY, REF-SET | Brody sprawled on the couch, phone over his face, wiggling his feet. |
| S06 | 0:12.5-0:14.6 | 2.1 / 4 | Veo 3.1 Lite | 2 | REF-BRODY | Brody's thumb hammers a blank glowing phone (order overlay). |
| S07 | 0:14.6-0:16.6 | 2.0 / 6 | Veo 3.1 Lite | 2 | REF-SET, REF-DOOR | Empty room: the front door shudders on three knocks. |
| S08 | 0:16.6-0:19.7 | 3.1 / 6 | Omni Flash 1.2 | 3 | REF-BRODY, REF-SET, REF-DOOR | Brody leaps off the couch and runs for the front door, seen from behind. |
| S09 | 0:20.8-0:23.2 | 2.4 / 4 | Omni Flash 1.2 | 4 | REF-MILO, REF-BRODY, REF-SET | Aftermath: both boys flat on the floor as Brody's slides bounce down. |
| S10 | 0:23.2-0:25.6; 0:29.5-0:31.5 | 4.4 / 6 | Veo 3.1 Lite | 2 | REF-DOOR | The mail-slot flap lifts by itself: the door's mouth. |
| S11 | 0:25.6-0:27.7 | 2.1 / 4 | Omni Flash 1.2 | 3 | REF-MILO | Milo on the floor turns to camera, deadpan. |
| S12 | 0:27.7-0:29.5 | 1.8 / 4 | Omni Flash 1.2 | 3 | REF-BRODY | Brody sits up, confused, and points at the door. |
| S13 | 0:31.5-0:33.3 | 1.8 / 4 | Omni Flash 1.2 | 3 | REF-BRODY | Brody touches his own throat, stunned. |
| S14 | 0:33.3-0:36.0; 0:38.7-0:40.1 | 4.1 / 8 | Veo 3.1 Lite | 3 | REF-DOOR | POV under the door: two shadows too far apart, which later slide away as the light dies. |
| S15 | 0:36.0-0:38.7 | 2.7 / 4 | Veo 3.1 Lite | 2 | REF-SET, REF-DOOR, REF-CLOSET | Low wide: the front door shudders twice, the shut closet in the foreground. |
| S16 | 0:40.1-0:41.9 | 1.8 / 4 | Omni Flash 1.2 | 3 | REF-BRODY | Brody hugs his phone, devastated. |
| S17 | 0:41.9-0:46.4 | 4.5 / 6 | Omni Flash 1.2 | 5 | REF-CLOSET, REF-GUEST, REF-NOTE | One long gray fingertip pushes the torn strip out from under the closet. |
| S18 | 0:46.4-0:48.7 | 2.3 / 4 | Omni Flash 1.2 | 3 | REF-MILO | Milo's eyes widen as he turns toward the closet. |
| S19 | 0:48.7-0:51.4 | 2.7 / 4 | Veo 3.1 Lite | 3 | REF-CLOSET | The shut closet's slats rattle once from inside (glint added in the edit). |
| S20 | 0:51.4-0:53.5; 0:53.5-0:57.6 (freeze) | 2.1 / 6 | Omni Flash 1.2 | 4 | REF-BRODY, REF-MILO, REF-CLOSET | Brody turns the closet knob while Milo reaches; freeze-frame. |

---

## Shots, in order

### S01

- **Timecode:** 0:00.0-0:01.4 (B01); 0:19.7-0:20.8 (B11)
- **Use / generate:** 2.5 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-BRODY, REF-DOOR
- **Camera:** Extreme close-up on the front doorknob, locked-off, very slow push-in.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 extreme close-up of a front doorknob in near-darkness, static locked-off camera with a very slow push-in. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Show only Brody's right hand and forearm, with the bright orange wristband clearly visible. His simple blocky toy hand enters from the right, grabs the round brass doorknob and slowly starts to turn it. Slow, minimal movement. Do not show his face. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The only light is the thin strip of warm orange hallway light leaking under the door, rim-lighting the hand and the brass; everything else is near-black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: one heavy knock on a wooden door, then a slow doorknob creak; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, face, full body, a second hand
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-DOOR; max 3 images). Used twice with the SAME take: 0:00.0-0:01.4 (hook flash-forward) and 0:19.7-0:20.8 (the real moment), starting from the same frame so viewers recognize it. Cut out of the hook exactly on the late third knock. Never show Brody's face. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 extreme close-up of a front doorknob in near-darkness, static locked-off camera with a very slow push-in. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody's right hand with the bright orange wristband is already resting on the round brass doorknob. The only movement: the knob turns slowly a quarter turn while the hand barely moves. Nothing else moves. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The only light is the thin strip of warm orange hallway light leaking under the door, rim-lighting the hand and the brass; everything else is near-black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: one heavy knock on a wooden door, then a slow doorknob creak; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### S02

- **Timecode:** 0:01.4-0:03.2 (B02)
- **Use / generate:** 1.8 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-MILO
- **Camera:** Close-up, slow push-in.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 close-up of Milo's face in a pitch-dark room, slow push-in. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes. ACTION: Milo stands frozen, holding his phone low at chest height. He does not move; only his eyes slide slowly toward the front door just off-camera left. Background: a dark, out-of-focus apartment living room. Slow, minimal movement. LIGHT: Cold blue phone glow from below on his face is the only light; deep black background with a faint warm orange glow far behind him. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: quiet room tone; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO; max 3 images). Cut in on the late third knock. If the eyes do not move, the slow push-in alone is enough. Creep zoom 100 to 108%.

### S03

- **Timecode:** 0:03.2-0:05.6 (B03)
- **Use / generate:** 2.4 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-MILO, REF-SET, REF-NOTE
- **Camera:** Medium shot over Milo's right shoulder, slow push-in toward the fridge.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium shot over Milo's right shoulder in a dark kitchen corner, slow push-in toward the fridge. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes. ACTION: Milo raises his phone and shines its flashlight at the fridge; the white beam lands on the taped note. Deep in the out-of-focus background, across the dark living room, the white slatted closet door in the entry hallway stands open a few centimeters, with pure darkness in the gap. Slow, minimal movement. FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly to the door of an old cream-colored fridge with two strips of yellowed tape. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. LIGHT: The phone flashlight beam is the only light source; the rest of the apartment falls into blue-black darkness. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a fridge hum and a flashlight click; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, writing on the paper
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO, REF-SET, REF-NOTE; max 3 images). REWATCH BAIT: composite a tiny round brass glint in the closet gap for exactly 10 frames at 0:04.2-0:04.5. Keep it small: no arrows, no circles. The closet must read as OPEN a crack here; it is shut from 0:36.0 on (comment bait: who closed it?).

### S04

- **Timecode:** 0:05.6-0:09.8 (B04-B05)
- **Use / generate:** 4.2 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **References:** REF-NOTE, REF-MILO
- **Camera:** Insert close-up on the note, slow tilt down from the top line to the torn edge.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 insert close-up of a note taped to a fridge door, slow tilt down. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes. ACTION: The note fills the frame under a slightly trembling white phone-flashlight beam. The camera tilts slowly down from the top line to the jagged torn bottom edge, where Milo's tan blocky thumb and the cuff of his charcoal hoodie sleeve rest on the rip. Only the thumb and cuff are visible. Slow, minimal movement. FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly to the door of an old cream-colored fridge with two strips of yellowed tape. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper. LIGHT: Only the white flashlight beam; the kitchen around it is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: soft paper rustle; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, writing on the paper, handwriting, face
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-NOTE, REF-MILO; Veo takes the start frame only). The paper must stay blank. Track the rules overlay onto it for 0:05.6-0:09.8 (4.2 s). Red marker circle draws around rule 2 on 'Rule two'; the rule 8 half-line pulses red on 'Rule eight'. If the AI scribbles fake writing, keep it faint and cover it with the overlay.

### S05

- **Timecode:** 0:09.8-0:12.5 (B06)
- **Use / generate:** 2.7 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-BRODY, REF-SET
- **Camera:** Medium-wide, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium-wide shot of the living-room couch at night, static camera. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody lies on his back along the worn beige couch with his legs up on the armrest, holding his glowing phone above his face with both hands, grinning and happily wiggling his feet. Slow, minimal movement. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. LIGHT: The cold blue glow of his phone screen on his face is the only light; the room around him is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: soft phone taps; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-SET; max 3 images). Name-tag pop-up 'BRODY - SURVIVAL SKILLS: 0' with an arrow. Snap zoom 100 to 125% on 'menus'. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 medium-wide shot of the living-room couch at night, static camera. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody sits upright on the worn beige couch holding his glowing phone in both hands, grinning, rocking happily from side to side. Slow, minimal movement. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. LIGHT: The cold blue glow of his phone screen on his face is the only light; the room around him is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: soft phone taps; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### S06

- **Timecode:** 0:12.5-0:14.6 (B07)
- **Use / generate:** 2.1 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **References:** REF-BRODY
- **Camera:** Close-up over the shoulder onto the phone, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 close-up over Brody's shoulder onto a phone screen, static camera. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Show only Brody's right hand with the bright orange wristband holding a plain black phone; his blocky thumb taps the bright, completely blank glowing screen several times, fast. The screen shows no interface, no text and no icons. Background: a dark, out-of-focus couch cushion. LIGHT: The blank white-blue screen glow is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: rapid phone taps; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, app interface, icons, face
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-BRODY; Veo takes the start frame only). Track the made-up app card onto the blank screen: 'SNACKSPRINT - 40 PC NUGGETS - ORDER PLACED 2:59 AM'. Corner clock 2:59 AM.

### S07

- **Timecode:** 0:14.6-0:16.6 (B08)
- **Use / generate:** 2.0 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **References:** REF-SET, REF-DOOR
- **Camera:** Wide, locked-off, from behind the couch down the entry hallway.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 wide static locked-off shot from behind the couch, looking down the short entry hallway at the front door. ACTION: The dark room is empty and still. The front door shudders slightly in its frame three separate times, as if struck from outside, and a little dust drifts down from the top of the door frame; the strip of light under the door flickers with each hit. Nothing else moves. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The only light is the warm orange strip leaking under the front door. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: three slow, heavy knocks on a wooden door, the third one late; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, people, characters
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-SET, REF-DOOR; Veo takes the start frame only). The AI's knock timing will not match: use the signature knock SFX and add a 6-10 frame shake plus a 100 to 103% scale bump on each knock. Clock overlay flips 2:59 to 3:00 AM (red) on the tick at 0:14.6.

### S08

- **Timecode:** 0:16.6-0:19.7 (B09-B10)
- **Use / generate:** 3.1 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-BRODY, REF-SET, REF-DOOR
- **Camera:** Medium-wide, static, from behind the couch.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium-wide static shot from behind the couch, looking toward the front door. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody springs up from the couch with both arms raised in joy and runs away from the camera down the short entry hallway toward the front door, seen from behind. Do not show his face. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The warm orange strip under the front door silhouettes him; the rest of the room is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: fast footsteps on a wooden floor; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, face
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-SET, REF-DOOR; max 3 images). Cut in on the late third knock; 'Coming!' starts on the cut. Red stamp 'RULE 2: BROKEN' slams in at 0:18.4. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 medium-wide static shot from behind the couch, looking toward the front door. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody, seen from behind, is already standing in the entry hallway and takes three quick steps toward the front door with both arms raised. Slow, minimal movement. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The warm orange strip under the front door silhouettes him; the rest of the room is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: fast footsteps on a wooden floor; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### S09

- **Timecode:** 0:20.8-0:23.2 (B12)
- **Use / generate:** 2.4 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 4
- **References:** REF-MILO, REF-BRODY, REF-SET
- **Camera:** Overhead, looking straight down at the hallway floor, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 overhead shot looking straight down at the dark wooden floor of the entry hallway, static camera. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Milo and Brody lie on their backs side by side on the floor, an arm's length apart and not touching, dazed. Brody is barefoot. His blue slide sandal and his green slide sandal drop into frame from above and bounce on the floor between them. Slow, minimal movement from the two of them. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. LIGHT: The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a soft thud and two rubbery sandal bounces; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, characters touching, hugging, fighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO, REF-BRODY, REF-SET; max 3 images). NEVER generate the tackle itself. Hard cut from S01 to this aftermath with a whoosh, a heavy thud and a 2-frame speed ramp. Snap zoom on 'owes me money'. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 overhead shot looking straight down at the dark wooden floor of the entry hallway, static camera. ACTION: Insert, no characters: a blue slide sandal and a green slide sandal drop into frame from above and bounce on the dark wooden floor of the entry hallway, then lie still. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. LIGHT: The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a soft thud and two rubbery sandal bounces; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### S10

- **Timecode:** 0:23.2-0:25.6 (B13); 0:29.5-0:31.5 (B16)
- **Use / generate:** 4.4 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **References:** REF-DOOR
- **Camera:** Low angle from the hallway floor up at the mail slot, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 low-angle shot from the floor of the entry hallway up at the front door's mail slot, static camera. ACTION: The brass mail-slot flap at waist height slowly lifts open a few centimeters by itself, showing only darkness behind it, and stays open. Nothing else moves. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Warm orange hallway light leaking under the door; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a slow, squeaky metal hinge; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, hands, fingers, eyes in the slot, characters
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-DOOR; Veo takes the start frame only). Used twice: 0:23.2-0:25.6 (Mom's voice) and 0:29.5-0:31.5 (Brody's copied voice), the second time punched in to 115% so it reads as a new angle. The flap is its mouth: squeak on the lift, metal CLACK at the end of each line. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 low-angle shot from the floor of the entry hallway up at the front door's mail slot, static camera. ACTION: The brass mail-slot flap is already open a few centimeters; only a faint flicker of darkness moves behind it. Nothing else moves. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Warm orange hallway light leaking under the door; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a slow, squeaky metal hinge; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### S11

- **Timecode:** 0:25.6-0:27.7 (B14)
- **Use / generate:** 2.1 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-MILO
- **Camera:** Close-up at floor level, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 close-up at floor level, static camera. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes. ACTION: Milo lies on the dark wooden floor propped up on one elbow, holding his phone. He slowly turns his head to look straight into the camera with a flat, unimpressed, deadpan expression. Slow, minimal movement. LIGHT: Cold blue phone glow from below is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: quiet room tone; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO; max 3 images). Hold on the deadpan stare. Tiny 'bwomp' after 'outside'.

### S12

- **Timecode:** 0:27.7-0:29.5 (B15)
- **Use / generate:** 1.8 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-BRODY
- **Camera:** Medium close-up at floor level, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium close-up at floor level, static camera. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody sits up on the dark wooden floor, tilts his head in confusion and slowly points toward the front door off-camera right. Slow, minimal movement. LIGHT: Cold blue glow from the phone in his other hand is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: quiet room tone; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY; max 3 images). Straight cut, no zoom: let the confusion play.

### S13

- **Timecode:** 0:31.5-0:33.3 (B17)
- **Use / generate:** 1.8 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-BRODY
- **Camera:** Medium close-up at floor level, slow push-in.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium close-up at floor level, slow push-in. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody sits on the dark wooden floor and slowly touches his own throat with one blocky hand, stunned and weirdly impressed. Slow, minimal movement. LIGHT: Cold blue glow from the phone in his lap is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: quiet room tone; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY; max 3 images). Record scratch on 'Wait' with a 2-frame freeze; snap zoom 100 to 125% on 'deep'.

### S14

- **Timecode:** 0:33.3-0:36.0 (B18); 0:38.7-0:40.1 (B21)
- **Use / generate:** 4.1 s used / 8 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 3
- **References:** REF-DOOR
- **Camera:** Extreme low-angle POV flat on the floor, looking at the gap under the front door, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 extreme low-angle POV lying flat on the floor, looking along the floorboards at the gap under the front door, static camera. ACTION: The warm orange light in the gap under the door is blocked by two dark foot shadows, one at each far edge of the door, impossibly far apart. They hold perfectly still for a few seconds, then both slide sideways out of the light, and the light under the door clicks off to black. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Only the warm orange strip of hallway light under the door. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a faint floorboard creak outside, then a light-switch click; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, feet, legs, creature, characters
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-DOOR; Veo takes the start frame only). Used twice: the still shadows at 0:33.3-0:36.0, then the slide-away and light-off at 0:38.7-0:40.1. If the AI will not do both, generate the still version and fake the exit in CapCut: feather-mask the shadows out and keyframe the light strip's brightness to zero on the click. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 extreme low-angle POV lying flat on the floor, looking along the floorboards at the gap under the front door, static camera. ACTION: Two dark foot shadows, impossibly far apart, one at each far edge of the door, stand perfectly still in the warm light under the door. Nothing moves. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Only the warm orange strip of hallway light under the door. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a faint floorboard creak outside, then a light-switch click; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### S15

- **Timecode:** 0:36.0-0:38.7 (B19-B20)
- **Use / generate:** 2.7 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **References:** REF-SET, REF-DOOR, REF-CLOSET
- **Camera:** Wide low angle from the hallway floor, locked-off, closet in the right foreground.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 wide low-angle shot from the floor of the entry hallway, static locked-off camera. ACTION: The front door is at the end of the hallway and the white slatted closet door is close by on the right wall in the foreground, fully shut. The front door shudders twice in its frame, as if struck from outside, then everything goes completely still. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. LIGHT: Only the warm orange strip under the front door; the closet slats catch a faint edge of it. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: two slow, heavy knocks on a wooden door, then silence; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, people, characters, open closet
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-SET, REF-DOOR, REF-CLOSET; Veo takes the start frame only). This shot ESTABLISHES THE CLOSET right next to the boys before the payoff (and shows it shut). Shake on both knocks, then hold dead still while 'Two knocks. Two is legal.' plays and the third knock never comes.

### S16

- **Timecode:** 0:40.1-0:41.9 (B22)
- **Use / generate:** 1.8 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-BRODY
- **Camera:** Medium close-up at floor level, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium close-up at floor level, static camera. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody sits slumped on the dark wooden floor, hugging his glowing phone to his chest with both arms, devastated, head drooping. Slow, minimal movement. LIGHT: Cold blue phone glow under his chin is the only light; the light under the front door is now off. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: silence with a faint fridge hum; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY; max 3 images). Tiny low 'womp'. Last laugh before the drop: no zoom.

### S17

- **Timecode:** 0:41.9-0:46.4 (B23-B24)
- **Use / generate:** 4.5 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 5
- **References:** REF-CLOSET, REF-GUEST, REF-NOTE
- **Camera:** Low close-up at floor level on the bottom of the closet door, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 low close-up at floor level on the bottom edge of the closet door, static camera. THE LATE GUEST: a towering blocky figure twice the roommates' height, stooping, with a broad flat torso shaped like a door. Matte putty-gray plastic skin like an unpainted toy. Dark-navy blazer one size too small, tiny brass buttons. Extra-long gray fingers with one joint too many. Head: a smooth featureless cube, one round brass peephole lens in its center. ACTION: The closet door is fully shut. Show only the tip of one extra-long putty-gray blocky finger: from the black gap under the closet door it slowly pushes the torn strip of yellowed lined paper out across the wooden floor toward the camera, then pulls back into the dark. The rest of the creature stays completely hidden inside the closet. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook paper with a jagged top edge and no writing on it. LIGHT: A white phone-flashlight beam from off-camera lights the floor and the paper; the gap under the door stays black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: slow paper scraping over wood; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, photorealism, voxel cubes, pixel art, blood, gore, weapons, the creature's body, head, face, eyes or mouth, more than one finger, human finger, fingernails, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-CLOSET, REF-GUEST, REF-NOTE; max 3 images). Budget 4-6 takes. Use 0:41.9-0:44.6 for the push and withdraw, then 0:44.6-0:46.4 punched in to 125% on the scrap lying still, with the rule-eight overlay tracked onto it. If the finger looks human, use a take where it is only a gray silhouette, or use the fallback (paper slides alone). Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 low close-up at floor level on the bottom edge of the closet door, static camera. ACTION: The closet door is fully shut. The torn strip of yellowed lined paper slides slowly out from the black gap under the closet door by itself, across the wooden floor toward the camera, and stops. Nothing else moves. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook paper with a jagged top edge and no writing on it. LIGHT: A white phone-flashlight beam from off-camera lights the floor and the paper; the gap under the door stays black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: slow paper scraping over wood; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### S18

- **Timecode:** 0:46.4-0:48.7 (B25)
- **Use / generate:** 2.3 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **References:** REF-MILO
- **Camera:** Close-up, static.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 close-up, static camera. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes. ACTION: Milo kneels on the dark floor holding his phone; its glow lights his face from below. His eyes widen and he slowly turns his head over his shoulder toward the closet door beside him. Slow, minimal movement. LIGHT: Cold blue phone glow is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: dead silence; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO; max 3 images). The fridge hum cuts out on 'inside' (about 0:48.5): that is the cue for 0.5 s of dead silence before the closet knock. Punch-zoom on 'inside'.

### S19

- **Timecode:** 0:48.7-0:51.4 (B26-B27)
- **Use / generate:** 2.7 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 3
- **References:** REF-CLOSET
- **Camera:** Medium shot of the shut closet door, very slow push-in toward the slats.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium shot of the shut closet door in a pitch-dark hallway, static camera with a very slow push-in toward the slats. ACTION: The white slatted closet door is fully shut, with thin black gaps between the slats. The slats rattle hard once, as if struck from inside, then everything goes perfectly still. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. LIGHT: A low, slightly shaky white phone-flashlight beam from off-camera is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: one huge, dry knock on hollow wood, slats rattling; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, eyes, faces, creature, hands, open closet
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-CLOSET; Veo takes the start frame only). 0:48.7-0:51.4. Dead silence 0:48.7-0:49.2, then THE knock at 0:49.2 with the hardest shake of the episode. On the mom whisper, composite ONE small round brass lens glint between two slats, high up at the height of something very tall, and fake one blink with a 3-frame dip. Never generate the creature here. If you use the static fallback, create the rattle in the edit with a 6-frame shake on the knock. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 medium shot of the shut closet door in a pitch-dark hallway, static camera with a very slow push-in toward the slats. ACTION: The white slatted closet door is fully shut in the dark, with thin black gaps between the slats. Nothing moves. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. LIGHT: A low, slightly shaky white phone-flashlight beam from off-camera is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: one huge, dry knock on hollow wood, slats rattling; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

### S20

- **Timecode:** 0:51.4-0:53.5 (B28); 0:53.5-0:57.6 (B29-B30, freeze-frame)
- **Use / generate:** 2.1 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 4
- **References:** REF-BRODY, REF-MILO, REF-CLOSET
- **Camera:** Medium-wide, static, down the dark entry hallway.

**Prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium-wide static shot down the dark entry hallway. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print, black joggers, white socks, no shoes. ACTION: Brody stands at the shut white slatted closet door, seen from behind at a three-quarter angle, with his right hand and bright orange wristband on its small round brass knob, slowly turning it. A few steps behind him, Milo kneels on the floor frozen mid-reach, one arm stretched toward Brody, not touching him. Slow, minimal movement. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. LIGHT: The cold white beam of the phone in Milo's other hand is the only light, throwing long shadows across the closet slats. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a slow doorknob creak; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```

**Negative prompt:**

```text
text, letters, numbers, subtitles, captions, signs, labels, logos, brand marks, watermark, realistic humans, realistic skin, photorealism, voxel cubes, pixel art, studded heads, blood, gore, weapons, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, characters touching, open closet, creature
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-MILO, REF-CLOSET; max 3 images). Budget 3-5 takes. Use 2.1 s (0:51.4-0:53.5), then FREEZE the last frame (knob half-turned) for the stinger and the CTA (0:53.5-0:57.6): red flash, tint, vignette, 100 to 120% punch-in on the knob, the brass glint composited between the slats, then darken -40 and blur slightly under the '1K LIKES = PART 2' card. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 medium-wide static shot down the dark entry hallway. BRODY: a young adult man as a blocky toy figure, a little taller and wider than Milo. Pale peach skin. Bright orange molded beanie and a matching bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic, red basketball shorts, one blue and one green slide sandal. ACTION: Brody stands alone at the shut white slatted closet door, seen from behind at a three-quarter angle, with his right hand and bright orange wristband on its small round brass knob, slowly turning it. Slow, minimal movement. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob, set into the hallway's off-white wall. SET: a small, cheap city apartment at night, built like a toy-scale video-game set. A worn beige couch faces the front door at the end of a short entry hallway. On the hallway's right wall, between the couch and the front door, is a white slatted closet door. A kitchen corner with an old cream-colored fridge sits to the left of the couch. Dark wooden floor, bare off-white walls, no posters or signs. LIGHT: The cold white beam of the phone in Milo's other hand is the only light, throwing long shadows across the closet slats. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a slow doorknob creak; no music, no speech. Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.
```


---

## Continuity log (fill in as you go)

| Shot | Model | References used | Start frame file | Attempts | Chosen file | Notes |
|---|---|---|---|---|---|---|
| S01 | | | | | | |
| S02 | | | | | | |
| ... | | | | | | |
| S20 | | | | | | |
