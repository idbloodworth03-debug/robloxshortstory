# Don't Open The Door, Episode 1: Shot Sheet (AI generation)

21 shots (20 main shots plus 1 short insert, S09B) for a 58.5 s episode. Every shot has two paste-ready texts, both **identical to `beats.json`** and fully self-contained:
- a **START FRAME** text for the image tool (frame 1 only: nothing moving, no Audio line, then the locks for what is visible, the STYLE LOCK and the AVOID line);
- a **video prompt** for the animation (the action, the light, an Audio line, the same locks, the STYLE LOCK and the AVOID line).

Copy and paste each one as it is. This sheet is generated from `ep01/src/data.py` by `ep01/src/build.py`; never edit it by hand.

**Credit total for this episode: 804 credits at the full take budget** (61 takes; computed by `build.py`, breakdown below).

---

## How to use this sheet

1. **Run the one-time model test** if you haven't yet (Production Guide, section 2.1). Generate three test shots in Omni Flash 1.2, Veo 3.1 Lite and Kling 4.0, and keep the model whose blocky toy look matches the reference sheets best. This sheet assumes Google Flow: **Omni Flash 1.2** for character shots and **Veo 3.1 Lite** for props and inserts.
2. **Generate the 7 reference images first** (prompts below) in Flow's image generation or the Gemini app.
   - They use the **STYLE (REFERENCE)** lock (flat neutral light, sharp focus, no grain), never the shot STYLE LOCK. The two character sheets are wide 16:9; everything else is 9:16.
   - Make 3-4 candidates of each, pick one, and save it under its exact ID (`REF-MILO.png` and so on).
   - **Never regenerate a reference.** They are canon for the whole series.
   - REF-GUEST is never shown in Episode 1. It only helps build S17's start frame and is never attached to a video generation.
3. **For every shot, in order:**
   1. **Start frame:** in the image tool, attach the listed references and paste the shot's START FRAME text, not the video prompt. Keep the still that matches the references best. (A motion prompt in an image tool gives you a still from the middle or end of the action, which the video then has to undo.)
   2. **Animate (image-to-video):**
      - **Omni Flash 1.2 shots:** attach the start frame plus the shot's listed video images (never more than 2 references, so 3 images in all: the start frame counts as one), paste the video prompt, and set 9:16, 720p and the listed generate length. Whether Flow takes a start frame plus reference images in one Omni generation is (unverified, check): if Flow offers either a first frame or reference images but not both, use the first frame alone.
      - **Veo 3.1 Lite shots:** attach the start frame only (Veo takes no reference images), paste the video prompt, and pick 4, 6 or 8 s as listed.
   3. **Generate 2-3 takes per shot**, or the "takes to budget" listed, which is higher for two-character and monster shots. Keep the best take and trim it to `use_seconds` in the edit.
   4. **Upscale the keeper to 1080p.** This is free for 1-10 s clips on paid Flow plans.
4. **Mute all generated audio** in CapCut: select every clip and set Volume to 0.
   - The "Audio:" line in each video prompt only stops the model from inventing music or speech.
   - Keep an AI knock only if it lands exactly on the beat, and detach it as SFX.
   - Never keep AI voices.
5. **Don't edit the lock paragraphs.** The positive AVOID line ends every prompt and does the job in Flow, which has no negative-prompt box, and each prompt also restates its shot's key exclusion as a positive sentence ("Only this one hand is in frame."). If the tool has a negative-prompt box (for example Kling, or the Gemini/Vertex Veo API), paste the shot's negative prompt into it.
6. **No readable text from the AI, ever.** The fridge note, the torn scrap and the phone screen are generated blank. All readable text is a CapCut overlay (SCRIPT.md, section 4).
7. **Faces are printed decals.** Show emotion with body language; the prompts say "His printed face decal stays exactly the same." If a shot ever needs a different expression, make a second start frame with a different decal and hard-cut to it.
8. **Partial-lock rule:** in partial-reveal shots (a hand, a thumb, a fingertip) the prompts paste only the lock sentences for what is visible (the partial locks below), so the model isn't pushed to show the whole body.
9. **When a shot fails**, work down this ladder:
   1. Re-roll once.
   2. Use the **fallback prompt** (risky shots have one below; if it has its own fallback START FRAME, make that start frame first).
   3. Simplify and shorten.
   4. Hide the problem with the camera (back of the head, silhouette, tighter crop).
   5. Rescue it in the edit: use the good 1-2 s, punch in, or darken.
   6. Replace it with an insert.

   Never generate contact between two characters in one clip (no grabbing, tackling or pulling).
10. **Log every keeper** in the continuity log at the bottom of this sheet.

**Credit budget at the full take budget:** 624 Omni Flash 1.2 credits (3 credits/s at 720p) plus 180 Veo 3.1 Lite credits (10 per clip), so **804 credits per episode** (61 takes). Most props land in one take, so expect less. Prices are from the Production Guide (verified 2026-11-29); always check the number Flow shows before you generate.

---

## Locks (paste verbatim, never paraphrase)

All lock text below is generated from `ep01/src/data.py`, the same source as the Series Bible's lock blocks and `production/locks.txt`, so the three always match.

**STYLE LOCK** (in every shot prompt and every START FRAME text):

```text
STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing.
```

**STYLE (REFERENCE)** (reference sheets only, in place of the STYLE LOCK):

```text
STYLE (REFERENCE): Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors. Clean CG game-engine render, flat neutral white studio light, everything in sharp focus, no film grain.
```

**AVOID line** (positive; ends every prompt, every START FRAME text and every reference prompt):

```text
Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**CHARACTER LOCK: MILO**

```text
MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes.
```

**CHARACTER LOCK: BRODY**

```text
BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal.
```

**MONSTER LOCK: THE LATE GUEST** (Episode 1 shows only one fingertip, in S17, with the partial lock below; everything else is shadows, the mail slot and composited glints):

```text
THE LATE GUEST: a towering blocky figure about twice a normal toy figure's height, stooping, with a broad flat torso shaped like a door. Matte putty-gray plastic skin like an unpainted toy. Dark-navy blazer one size too small, tiny brass buttons. Extra-long gray fingers with one joint too many. Head: a blank putty-gray cylinder like a toy figure's head with the face decal missing, and one small round brass door peephole sunk into it where the face should be.
```

**SET LOCK** (apartment master):

```text
SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere.
```

**SET LOCK: FRONT DOOR**

```text
FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in.
```

**SET LOCK: CLOSET DOOR**

```text
CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall.
```

**PROP LOCK: FRIDGE NOTE**

```text
FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly with two strips of yellowed tape to an old cream-colored fridge with a plain, blank door. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper.
```

**PROP LOCK: TORN STRIP** (the bottom half of the note, used once it is off the fridge):

```text
TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook paper with a jagged top edge and no writing on it.
```

**PROP LOCK: PHONE** (in every shot where a phone is visible):

```text
PHONE: a plain featureless black slab phone with a smooth, blank front and back.
```

**Partial locks** (partial-reveal shots paste only the lock sentences for what is visible):

**PARTIAL LOCK: BRODY, hand only** (Episode 1: S01, S06)

```text
BRODY: Pale peach skin. A bright orange wristband on his right wrist.
```

**PARTIAL LOCK: BRODY after the tackle (his slides have flown off)** (Episode 1: S09, S12, S13, S16, S20)

```text
BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts.
```

**PARTIAL LOCK: MILO, thumb and sleeve cuff only** (Episode 1: S04)

```text
MILO: Warm tan skin. Oversized plain charcoal-gray hoodie with the hood down and no print.
```

**PARTIAL LOCK: THE LATE GUEST, one fingertip only** (Episode 1: S17)

```text
THE LATE GUEST: Matte putty-gray plastic skin like an unpainted toy. Extra-long gray fingers with one joint too many.
```

(Mom's character lock is in the Series Bible. She is voice-only in Episode 1.)

---

## Reference image prompts (generate these first)

### REF-MILO

**Purpose:** Milo's canonical look (front + 3/4). Attach to every shot that shows Milo or his hands.

```text
Character reference sheet on a wide 16:9 canvas: the same character shown twice side by side, full body, front view on the left and three-quarter view on the right, neutral standing pose, arms relaxed, no props, plain mid-gray studio background, one soft even key light so every color reads clearly. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. STYLE (REFERENCE): Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors. Clean CG game-engine render, flat neutral white studio light, everything in sharp focus, no film grain. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### REF-BRODY

**Purpose:** Brody's canonical look (front + 3/4), with the orange wristband and mismatched slides clearly visible. Attach to every shot that shows Brody or his hand, and to S09B for the sandal colors.

```text
Character reference sheet on a wide 16:9 canvas: the same character shown twice side by side, full body, front view on the left and three-quarter view on the right, neutral standing pose, arms relaxed, no props, plain mid-gray studio background, one soft even key light so every color reads clearly. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal. Make sure the bright orange wristband on his right wrist is clearly visible in both views, and that the left slide sandal is blue and the right one is green. STYLE (REFERENCE): Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors. Clean CG game-engine render, flat neutral white studio light, everything in sharp focus, no film grain. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### REF-GUEST

**Purpose:** The Late Guest's canonical design. Never shown whole in Episode 1: used only to build S17's start frame (never attached to a video generation), and as canon for later episodes. Keep this image private.

```text
Creature reference sheet on a vertical 9:16 canvas: one full-body front view, standing stooped as if under a low ceiling, long arms hanging at its sides, plain dark-gray studio background. THE LATE GUEST: a towering blocky figure about twice a normal toy figure's height, stooping, with a broad flat torso shaped like a door. Matte putty-gray plastic skin like an unpainted toy. Dark-navy blazer one size too small, tiny brass buttons. Extra-long gray fingers with one joint too many. Head: a blank putty-gray cylinder like a toy figure's head with the face decal missing, and one small round brass door peephole sunk into it where the face should be. Unlike the other figures, it has no face decal, no eyes, no mouth and no hair or cap: the brass peephole is its only feature. Its skin is matte, not glossy. STYLE (REFERENCE): Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors. Clean CG game-engine render, flat neutral white studio light, everything in sharp focus, no film grain. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### REF-SET

**Purpose:** Apartment master: locks the geography (couch faces the front door, closet on the hallway's right wall, fridge to the left). Attach to every wide shot's start frame.

```text
Wide establishing master shot of an empty apartment, vertical 9:16, camera at standing height behind the couch looking down the short entry hallway to the front door, with the kitchen corner and fridge visible at the left edge of the frame and the closet door clearly visible on the hallway's right wall. No characters. Dim, even night light; every object, edge and piece of hardware is clearly readable. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. STYLE (REFERENCE): Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors. Clean CG game-engine render, flat neutral white studio light, everything in sharp focus, no film grain. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### REF-DOOR

**Purpose:** Front-door hardware (knob on the right, deadbolt, peephole, mail slot, light gap). Attach to every door shot.

```text
Prop reference, vertical 9:16: the front door seen straight on from inside, the whole door visible from the floor to the top of the frame, closed. Dim, even night light; every object, edge and piece of hardware is clearly readable. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. STYLE (REFERENCE): Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors. Clean CG game-engine render, flat neutral white studio light, everything in sharp focus, no film grain. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### REF-CLOSET

**Purpose:** The white slatted closet door (shut, knob on the right edge). Attach to every closet shot.

```text
Prop reference, vertical 9:16: the closet door seen straight on, the whole door visible, fully shut, in a dim hallway, lit by a soft white light from the left so the slats and their black gaps read clearly. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. STYLE (REFERENCE): Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors. Clean CG game-engine render, flat neutral white studio light, everything in sharp focus, no film grain. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### REF-NOTE

**Purpose:** The blank fridge note and its torn-off strip. Readable rules are ALWAYS an edit overlay.

```text
Prop reference, vertical 9:16: close-up of the fridge note on the fridge door, lit by a white flashlight beam. In the lower part of the frame, lying on a dark wooden floor, is the torn-off bottom strip of the same paper, blank, with a jagged top edge that matches the tear. FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly with two strips of yellowed tape to an old cream-colored fridge with a plain, blank door. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper. STYLE (REFERENCE): Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors. Clean CG game-engine render, flat neutral white studio light, everything in sharp focus, no film grain. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```


---

## Shot overview

| Shot | On screen | Use / generate (s) | Model | Takes | Start-frame references | Video images | What happens |
|---|---|---|---|---|---|---|---|
| S01 | 0:00.0-0:01.45; 0:19.7-0:20.8 | 2.55 / 4 | Omni Flash 1.2 | 3 | REF-BRODY, REF-DOOR | start frame + REF-BRODY, REF-DOOR | Brody's orange-wristband hand already on the front doorknob; the knob turns (flash-forward, then the real moment). |
| S02 | 0:01.45-0:03.2 | 1.75 / 4 | Omni Flash 1.2 | 3 | REF-MILO | start frame + REF-MILO | Milo frozen in the dark, lit by his phone; slow push-in. |
| S03 | 0:03.2-0:05.6 | 2.4 / 6 | Omni Flash 1.2 | 3 | REF-MILO, REF-SET, REF-NOTE | start frame + REF-MILO, REF-NOTE | Reverse angle from the fridge: Milo's flashlight finds the note; behind him the closet is open a crack, caught by moonlight. |
| S04 | 0:05.6-0:09.8 | 4.2 / 6 | Veo 3.1 Lite | 2 | REF-NOTE, REF-MILO | start frame only | The whole blank note, locked off; Milo's thumb slides along the torn edge (rules overlay). |
| S05 | 0:09.8-0:12.5 | 2.7 / 6 | Omni Flash 1.2 | 3 | REF-BRODY, REF-SET | start frame + REF-BRODY, REF-SET | Brody sprawled on the couch, phone over his face, wiggling his feet. |
| S06 | 0:12.5-0:14.6 | 2.1 / 4 | Veo 3.1 Lite | 2 | REF-BRODY | start frame only | Brody's thumb taps a blank glowing phone twice (order overlay). |
| S07 | 0:14.6-0:16.6 | 2.0 / 6 | Veo 3.1 Lite | 2 | REF-DOOR | start frame only | The front door, from mid-hallway, shudders on three knocks. |
| S08 | 0:16.6-0:19.7 | 3.1 / 6 | Omni Flash 1.2 | 3 | REF-BRODY, REF-SET, REF-DOOR | start frame + REF-BRODY, REF-DOOR | Brody, already in the hallway, rushes the front door, seen from behind; the closet is still open a crack. |
| S09 | 0:20.8-0:22.6 | 1.8 / 4 | Omni Flash 1.2 | 4 | REF-MILO, REF-BRODY, REF-SET | start frame + REF-MILO, REF-BRODY | Aftermath: both boys flat on the floor, Brody barefoot. |
| S09B | 0:22.6-0:23.2 | 0.6 / 4 | Veo 3.1 Lite | 2 | REF-BRODY | start frame only | Insert: Brody's blue and green slides drop and bounce (on 'money'). |
| S10 | 0:23.2-0:25.6; 0:29.5-0:31.5 | 4.4 / 6 | Veo 3.1 Lite | 2 | REF-DOOR | start frame only | The mail-slot flap lifts by itself: the door's mouth. |
| S11 | 0:25.6-0:27.7 | 2.1 / 4 | Omni Flash 1.2 | 3 | REF-MILO | start frame + REF-MILO | Milo on the floor turns to camera, deadpan. |
| S12 | 0:27.7-0:29.5 | 1.8 / 4 | Omni Flash 1.2 | 3 | REF-BRODY | start frame + REF-BRODY | Brody, sitting up, points at the door. |
| S13 | 0:31.5-0:33.3 | 1.8 / 4 | Omni Flash 1.2 | 3 | REF-BRODY | start frame + REF-BRODY | Brody points at his own face, then freezes. |
| S14 | 0:33.3-0:36.0; 0:38.7-0:40.1 | 4.1 / 8 | Veo 3.1 Lite | 3 | REF-DOOR | start frame only | POV under the door: two shadows too far apart, until the light dies. |
| S15 | 0:36.0-0:38.7 | 2.7 / 4 | Veo 3.1 Lite | 2 | REF-SET, REF-DOOR, REF-CLOSET | start frame only | Low wide POV: the front door shudders twice; the closet in the foreground still stands open a crack. |
| S16 | 0:40.1-0:41.9 | 1.8 / 4 | Omni Flash 1.2 | 3 | REF-BRODY, REF-CLOSET | start frame + REF-BRODY, REF-CLOSET | Brody hugs his phone, slumped; the closet behind him is now shut (10-frame glint plant). |
| S17 | 0:41.9-0:46.4 | 4.5 / 6 | Omni Flash 1.2 | 5 | REF-CLOSET, REF-GUEST, REF-NOTE | start frame + REF-CLOSET, REF-NOTE | From inside the dark gap, one gray fingertip pushes the torn strip out from under the closet. |
| S18 | 0:46.4-0:48.7 | 2.3 / 4 | Omni Flash 1.2 | 3 | REF-MILO | start frame + REF-MILO | Milo slowly turns his head toward the closet. |
| S19 | 0:48.7-0:51.9 | 3.2 / 4 | Veo 3.1 Lite | 3 | REF-CLOSET | start frame only | The shut closet's slats rattle once from inside (glint added in the edit). |
| S20 | 0:51.9-0:54.0; 0:54.0-0:58.5 (freeze) | 2.1 / 6 | Omni Flash 1.2 | 4 | REF-BRODY, REF-MILO, REF-CLOSET | start frame + REF-BRODY, REF-MILO | Brody turns the closet knob while Milo reaches; freeze-frame. |

---

## Shots, in order

### S01

- **Timecode:** 0:00.0-0:01.45 (B01); 0:19.7-0:20.8 (B11)
- **Use / generate:** 2.55 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-BRODY, REF-DOOR
- **Video generation images:** the start frame + REF-BRODY, REF-DOOR (3 images)
- **Camera:** Extreme close-up on the front doorknob, locked-off, very slow push-in.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: extreme close-up of a front doorknob in near-darkness. BRODY: Pale peach skin. A bright orange wristband on his right wrist. SCENE: Brody's right hand with the bright orange wristband resting on the round brass doorknob, fingers closed around it, knob not yet turned. Only this one hand and forearm are in frame. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The only light is the thin strip of warm orange hallway light leaking under the door, rim-lighting the hand and the brass; everything else is near-black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 extreme close-up of a front doorknob in near-darkness, static locked-off camera with a very slow push-in. BRODY: Pale peach skin. A bright orange wristband on his right wrist. ACTION: Show only Brody's right hand and forearm. His hand with the bright orange wristband is already resting on the round brass doorknob. The only movement: the knob turns slowly a quarter turn while the hand barely moves. Only this one hand is in frame. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The only light is the thin strip of warm orange hallway light leaking under the door, rim-lighting the hand and the brass; everything else is near-black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: one heavy knock on a wooden door, then a slow doorknob creak; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, face, full body, a second hand
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-DOOR: 3 images, the Flow limit). Use the 1.45 s segment where the knob is visibly turning, for both the hook (0:00.0-0:01.45) and B11 (0:19.7-0:20.8, the first 1.1 s of the same segment), so viewers recognize it; speed-ramp to 1.5x if the turn starts late. Cut out of the hook exactly on the late third knock. Never show Brody's face.

### S02

- **Timecode:** 0:01.45-0:03.2 (B02)
- **Use / generate:** 1.75 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-MILO
- **Video generation images:** the start frame + REF-MILO (2 images)
- **Camera:** Close-up, slow push-in.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: close-up of Milo's face in a pitch-dark room. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. SCENE: Milo stands frozen, holding his phone low at chest height, its screen glowing up at his face. Background: a dark, out-of-focus apartment living room. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue phone glow from below on his face is the only light; the background is deep black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 close-up of Milo's face in a pitch-dark room, slow push-in. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. ACTION: Milo stands frozen, holding his phone low at chest height. He does not move; the camera slowly pushes in. His printed face decal stays exactly the same. Background: a dark, out-of-focus apartment living room. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue phone glow from below on his face is the only light; the background is deep black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: quiet room tone; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO: 2 images). Cut in on the late third knock. The slow push-in is the only movement; add a creep zoom 100 to 108% in the edit.

### S03

- **Timecode:** 0:03.2-0:05.6 (B03)
- **Use / generate:** 2.4 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-MILO, REF-SET, REF-NOTE
- **Video generation images:** the start frame + REF-MILO, REF-NOTE (3 images)
- **Camera:** Medium shot from beside the fridge, looking back across the living room at Milo, slow push-in.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium shot from beside an old fridge in a dark kitchen corner, looking back across the dark living room at Milo. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. SCENE: Milo stands a few steps from the fridge, holding his phone at chest height with its flashlight on, the white beam pointing at the floor in front of him and spilling a little light onto his face and hoodie. The fridge door with the taped note is at the left edge of frame. Deep in the softly out-of-focus background behind him, in the entry hallway, the white slatted closet door stands open a few centimeters, with pure darkness in the gap; a faint cold sliver of moonlight from the living-room blinds falls across the closet door so the dark gap reads. FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly with two strips of yellowed tape to an old cream-colored fridge with a plain, blank door. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The phone flashlight is the key light; the only other light is a faint cold sliver of moonlight from the living-room blinds falling across the closet door far behind him. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium shot from beside an old fridge in a dark kitchen corner, looking back across the dark living room at Milo, slow push-in. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. ACTION: Milo raises his phone and shines its flashlight at the fridge door at the left edge of frame; the white beam lights the edge of the taped note in the left foreground and spills back onto his face and hoodie. Deep in the softly out-of-focus background behind him, in the entry hallway, the white slatted closet door stands open a few centimeters, with pure darkness in the gap; a faint cold sliver of moonlight from the living-room blinds falls across the closet door so the dark gap reads. Slow, minimal movement. FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly with two strips of yellowed tape to an old cream-colored fridge with a plain, blank door. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The phone flashlight is the key light; the only other light is a faint cold sliver of moonlight from the living-room blinds falling across the closet door far behind him. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a fridge hum and a flashlight click; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, writing on the paper
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO, REF-NOTE: 3 images, the Flow limit; REF-SET is used only to build the start frame). REWATCH BAIT: the closet stays open a crack with pure darkness in the gap; composite nothing into it. The moonlight sliver is what makes the gap read on a phone, so keep a take where it shows. The closet must read as OPEN a crack here; it is shut from 0:40.1 on (comment bait: who closed it?).

### S04

- **Timecode:** 0:05.6-0:09.8 (B04-B05)
- **Use / generate:** 4.2 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **Start-frame references (image tool):** REF-NOTE, REF-MILO
- **Video generation images:** the start frame only (Veo takes no reference images)
- **Camera:** Insert close-up on the whole note, static locked-off.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: insert close-up of the whole note taped to a fridge door. MILO: Warm tan skin. Oversized plain charcoal-gray hoodie with the hood down and no print. SCENE: The whole note fills the frame, from the top line to the jagged torn bottom edge, under a steady white phone-flashlight beam. Milo's tan blocky thumb and the cuff of his charcoal hoodie sleeve rest at the left end of the torn edge. The paper is completely blank, and only Milo's thumb and sleeve cuff are in frame. FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly with two strips of yellowed tape to an old cream-colored fridge with a plain, blank door. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper. LIGHT: Only the white flashlight beam; the kitchen around it is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 insert close-up of the whole note taped to a fridge door, static locked-off camera. MILO: Warm tan skin. Oversized plain charcoal-gray hoodie with the hood down and no print. ACTION: The whole note fills the frame, from the top line to the jagged torn bottom edge, under a steady white phone-flashlight beam. Milo's tan blocky thumb and the cuff of his charcoal hoodie sleeve rest on the torn edge. The only movement: the thumb slides slowly along the rip. The paper stays completely blank, and only Milo's thumb and sleeve cuff are in frame. FRIDGE NOTE: one sheet of yellowed lined notebook paper with no writing on it, taped crookedly with two strips of yellowed tape to an old cream-colored fridge with a plain, blank door. Its bottom edge is torn off in a jagged line; the torn-off strip is the same blank yellowed paper. LIGHT: Only the white flashlight beam; the kitchen around it is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: soft paper rustle; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, writing on the paper, handwriting, face
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-NOTE, REF-MILO; Veo takes the start frame only). The paper must stay blank. The camera is locked off, so the rules overlay pins to the paper with a simple position track for 0:05.6-0:09.8 (4.2 s). Red marker circle draws around rule 2 on 'Rule two'; the rule 8 half-line pulses red on 'Rule eight'. At 0:08.3, snap punch-in 100 to 125% onto the torn edge (scale the clip and the overlay together, as one compound clip): it reads as a new shot and replaces the old camera tilt. For this whole shot keep the overlay inside y 260-1250 and the captions centered at y ≈ 1360. If the AI scribbles fake writing, keep it faint and cover it with the overlay.

### S05

- **Timecode:** 0:09.8-0:12.5 (B06)
- **Use / generate:** 2.7 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-BRODY, REF-SET
- **Video generation images:** the start frame + REF-BRODY, REF-SET (3 images)
- **Camera:** Medium-wide, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium-wide shot of the living-room couch at night; the entry hallway is out of frame. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal. SCENE: Brody lies on his back along the worn beige couch with his legs up on the armrest, holding his glowing phone above his face with both hands. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The cold blue glow of his phone screen on his face is the only light; the room around him is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium-wide shot of the living-room couch at night, static camera; the entry hallway is out of frame. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal. ACTION: Brody lies on his back along the worn beige couch with his legs up on the armrest, holding his glowing phone above his face with both hands, grinning and happily wiggling his feet. Slow, minimal movement. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The cold blue glow of his phone screen on his face is the only light; the room around him is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: soft phone taps; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-SET: 3 images, the Flow limit). Name-tag pop-up 'BRODY - SURVIVAL SKILLS: 0' with an arrow. Snap zoom 100 to 125% on 'menus'. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 medium-wide shot of the living-room couch at night, static camera; the entry hallway is out of frame. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal. ACTION: Brody sits upright on the worn beige couch holding his glowing phone in both hands, grinning, rocking happily from side to side. Slow, minimal movement. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The cold blue glow of his phone screen on his face is the only light; the room around him is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: soft phone taps; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Fallback START FRAME (frame 1 changes with the fallback):**

```text
Vertical 9:16 still image: medium-wide shot of the living-room couch at night; the entry hallway is out of frame. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal. SCENE: Brody sits upright on the worn beige couch holding his glowing phone in both hands. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The cold blue glow of his phone screen on his face is the only light; the room around him is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### S06

- **Timecode:** 0:12.5-0:14.6 (B07)
- **Use / generate:** 2.1 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **Start-frame references (image tool):** REF-BRODY
- **Video generation images:** the start frame only (Veo takes no reference images)
- **Camera:** Close-up on Brody's hand and phone from just behind it, looking down at the screen, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: close-up on Brody's hand and phone from just behind it, looking down at the screen. BRODY: Pale peach skin. A bright orange wristband on his right wrist. SCENE: Brody's right hand with the bright orange wristband holds a plain black phone, his blocky thumb resting just above the screen. The screen is a plain, evenly glowing blank rectangle. Only his hand and the phone are in frame, against a dark, out-of-focus couch cushion. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The blank white-blue screen glow is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 close-up on Brody's hand and phone from just behind it, looking down at the screen, static camera. BRODY: Pale peach skin. A bright orange wristband on his right wrist. ACTION: Show only Brody's right hand with the bright orange wristband holding a plain black phone; his blocky thumb taps the blank glowing screen twice. The screen is a plain, evenly glowing blank rectangle. Only his hand and the phone are in frame, against a dark, out-of-focus couch cushion. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The blank white-blue screen glow is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: two phone taps; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, app interface, icons, face
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-BRODY; Veo takes the start frame only). Track the made-up app card onto the blank screen: 'SNACKSPRINT - 40 PC NUGGETS - ORDER PLACED 2:59 AM'. Corner clock 2:59 AM.

### S07

- **Timecode:** 0:14.6-0:16.6 (B08)
- **Use / generate:** 2.0 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **Start-frame references (image tool):** REF-DOOR
- **Video generation images:** the start frame only (Veo takes no reference images)
- **Camera:** Medium, locked-off, from the middle of the entry hallway at the front door.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium shot of the front door from the middle of the entry hallway; the couch and kitchen are out of frame. SCENE: The front door stands closed and still, the warm orange strip of light glowing steadily in the gap under it. Only the door, the off-white hallway walls and the dark wooden floor are in frame. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The only light is the warm orange strip leaking under the front door. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium static locked-off shot of the front door from the middle of the entry hallway; the couch and kitchen are out of frame. ACTION: The front door shudders slightly in its frame three separate times, as if struck from outside, and a little dust drifts down from the top of the door frame; the strip of light under the door flickers with each hit. Nothing else moves. Only the door, the off-white hallway walls and the floor are in frame. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The only light is the warm orange strip leaking under the front door. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: three slow, heavy knocks on a wooden door, the third one late; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, people, characters
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-DOOR; Veo takes the start frame only). Build the start frame from REF-DOOR only. The AI's knock timing will not match: use the signature knock SFX and add a 6-10 frame shake plus a 100 to 103% scale bump on each knock. Clock overlay flips 2:59 to 3:00 AM (red) on the tick at 0:14.6.

### S08

- **Timecode:** 0:16.6-0:19.7 (B09-B10)
- **Use / generate:** 3.1 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-BRODY, REF-SET, REF-DOOR
- **Video generation images:** the start frame + REF-BRODY, REF-DOOR (3 images)
- **Camera:** Medium-wide, static, from behind the couch.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium-wide shot from behind the couch, looking down the short entry hallway toward the front door. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal. SCENE: Brody stands in the entry hallway, seen from behind, both arms raised, facing the front door a few steps ahead of him. He is seen only from behind. On the hallway's right wall, the white slatted closet door still stands open a few centimeters, pure darkness in the gap. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The warm orange strip under the front door silhouettes him; the rest of the room is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium-wide static shot from behind the couch, looking toward the front door. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal. ACTION: Brody, seen from behind, is already standing in the entry hallway and takes three quick steps toward the front door with both arms raised. He is seen only from behind. On the hallway's right wall, the white slatted closet door still stands open a few centimeters, pure darkness in the gap. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The warm orange strip under the front door silhouettes him; the rest of the room is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: three quick footsteps on a wooden floor; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, face
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-DOOR: 3 images, the Flow limit; REF-SET is used only to build the start frame). Cut in on the late third knock; 'Coming!' starts on the cut. Red stamp 'RULE 2: BROKEN' slams in at 0:18.4, then shrinks into the corner tally 'RULES BROKEN: 1'. The closet must still read open a crack here; it is shut from 0:40.1 on. If the start frame renders it shut (REF-SET has no closet state), re-roll the start frame. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 medium-wide static shot from behind the couch, looking toward the front door. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. One blue and one green slide sandal. ACTION: Brody, seen from behind, stands in the entry hallway facing the front door with both arms raised. Slow, minimal movement. He is seen only from behind. On the hallway's right wall, the white slatted closet door still stands open a few centimeters, pure darkness in the gap. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: The warm orange strip under the front door silhouettes him; the rest of the room is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: three quick footsteps on a wooden floor; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### S09

- **Timecode:** 0:20.8-0:22.6 (B12)
- **Use / generate:** 1.8 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 4
- **Start-frame references (image tool):** REF-MILO, REF-BRODY, REF-SET
- **Video generation images:** the start frame + REF-MILO, REF-BRODY (3 images)
- **Camera:** Overhead, looking straight down at the hallway floor, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: overhead shot looking straight down at the dark wooden floor of the entry hallway. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. SCENE: Milo and Brody lie still on their backs side by side on the floor, an arm's length apart, dazed. Brody's feet are bare, and the floor around them is empty. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. LIGHT: The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 overhead shot looking straight down at the dark wooden floor of the entry hallway, static camera. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. ACTION: Milo and Brody lie still on their backs side by side on the floor, an arm's length apart, dazed. Brody's feet are bare. Slow, minimal movement. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. LIGHT: The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a soft thud on a wooden floor; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, characters touching, hugging, fighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO, REF-BRODY: 3 images, the Flow limit; REF-SET is used only to build the start frame). NEVER generate the tackle itself. Hard cut from S01 to this aftermath with a whoosh, a heavy thud and a 2-frame speed ramp. Snap zoom on 'owes', then hard cut to the S09B sandal insert on 'money' (0:22.6). Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 overhead shot looking straight down at the dark wooden floor of the entry hallway, static camera. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. ACTION: Brody lies still on his back on the dark wooden floor, dazed. His feet are bare. Slow, minimal movement. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. LIGHT: The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a soft thud on a wooden floor; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Fallback START FRAME (frame 1 changes with the fallback):**

```text
Vertical 9:16 still image: overhead shot looking straight down at the dark wooden floor of the entry hallway. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. SCENE: Brody lies still on his back on the dark wooden floor, dazed, his feet bare; the floor around him is empty. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. LIGHT: The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### S09B (insert)

- **Timecode:** 0:22.6-0:23.2 (B12)
- **Use / generate:** 0.6 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **Start-frame references (image tool):** REF-BRODY
- **Video generation images:** the start frame only (Veo takes no reference images)
- **Camera:** Overhead insert looking straight down at the hallway floor, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: overhead insert looking straight down at the dark wooden floor of the entry hallway. SCENE: A blue slide sandal and a green slide sandal hang in mid-air just inside the top of the frame, above the empty floorboards. Only the two sandals and the floorboards are in frame. LIGHT: The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 overhead insert shot looking straight down at the dark wooden floor of the entry hallway, static camera. ACTION: A blue slide sandal and a green slide sandal drop into frame from above and bounce on the dark wooden floor of the entry hallway, then lie still. Only the two sandals and the floorboards are in frame. LIGHT: The warm orange light from the gap under the nearby front door glows along the floorboards at the top of the frame; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: two rubbery sandal bounces on a wooden floor; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, characters, people, feet, legs, hands
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-BRODY; Veo takes the start frame only). 0.6 s insert: hard cut in on 'money' at 0:22.6 and use the frames where the sandals land and bounce, synced to the two rubbery bounces. REF-BRODY is attached only for the sandal colors (blue and green). If the bounce morphs, skip the generation and composite two sandal cutouts from REF-BRODY in CapCut with a keyframed bounce.

### S10

- **Timecode:** 0:23.2-0:25.6 (B13); 0:29.5-0:31.5 (B16)
- **Use / generate:** 4.4 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **Start-frame references (image tool):** REF-DOOR
- **Video generation images:** the start frame only (Veo takes no reference images)
- **Camera:** Low angle from the hallway floor up at the mail slot, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: low-angle shot from the floor of the entry hallway up at the front door's mail slot. SCENE: The brass mail-slot flap at waist height is fully closed. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Warm orange hallway light leaking under the door; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 low-angle shot from the floor of the entry hallway up at the front door's mail slot, static camera. ACTION: The brass mail-slot flap at waist height slowly lifts open a few centimeters by itself, showing only darkness behind it, and stays open. Nothing else moves. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Warm orange hallway light leaking under the door; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a slow, squeaky metal hinge; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, hands, fingers, eyes in the slot, characters
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-DOOR; Veo takes the start frame only). Used twice: 0:23.2-0:25.6 (Mom's voice) and 0:29.5-0:31.5 (Brody's copied voice), the second time punched in to 115% so it reads as a new angle. The flap is its mouth: squeak on the lift, metal CLACK at the end of each line. For each CLACK, play the last 6 frames of the lift reversed at 3x so the flap snaps shut on the sound. If you use the fallback (flap already open), make each CLACK by hard-cutting to the main START FRAME still (flap closed) for 4-6 frames on the sound. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 low-angle shot from the floor of the entry hallway up at the front door's mail slot, static camera. ACTION: The brass mail-slot flap is already open a few centimeters; only a faint flicker of darkness moves behind it. Nothing else moves. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Warm orange hallway light leaking under the door; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a slow, squeaky metal hinge; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Fallback START FRAME (frame 1 changes with the fallback):**

```text
Vertical 9:16 still image: low-angle shot from the floor of the entry hallway up at the front door's mail slot. SCENE: The brass mail-slot flap at waist height is already open a few centimeters, with solid darkness behind it. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Warm orange hallway light leaking under the door; everything else is dark. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### S11

- **Timecode:** 0:25.6-0:27.7 (B14)
- **Use / generate:** 2.1 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-MILO
- **Video generation images:** the start frame + REF-MILO (2 images)
- **Camera:** Close-up at floor level, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: close-up at floor level. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. SCENE: Milo lies on the dark wooden floor propped up on one elbow, holding his phone, his head turned three-quarters away from the camera. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue phone glow from below is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 close-up at floor level, static camera. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. ACTION: Milo lies on the dark wooden floor propped up on one elbow, holding his phone. He slowly turns his head to look straight into the camera, then holds perfectly still. His printed face decal stays exactly the same; only his head moves. Slow, minimal movement. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue phone glow from below is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: quiet room tone; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO: 2 images). Hold on the deadpan stare: the flat-mouth decal does the work. Tiny 'bwomp' after 'outside'.

### S12

- **Timecode:** 0:27.7-0:29.5 (B15)
- **Use / generate:** 1.8 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-BRODY
- **Video generation images:** the start frame + REF-BRODY (2 images)
- **Camera:** Medium close-up at floor level, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium close-up at floor level. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. SCENE: Brody sits up on the dark wooden floor, holding his glowing phone in one hand, his other arm resting at his side. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue glow from the phone in his other hand is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium close-up at floor level, static camera. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. ACTION: Brody is already sitting up on the dark wooden floor. He slowly raises one arm and points toward the front door off-camera right. His printed grin decal stays exactly the same. Slow, minimal movement. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue glow from the phone in his other hand is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: quiet room tone; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY: 2 images). Straight cut, no zoom: let the confusion play.

### S13

- **Timecode:** 0:31.5-0:33.3 (B17)
- **Use / generate:** 1.8 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-BRODY
- **Video generation images:** the start frame + REF-BRODY (2 images)
- **Camera:** Medium close-up at floor level, slow push-in.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium close-up at floor level. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. SCENE: Brody sits on the dark wooden floor with his glowing phone in his lap, both blocky hands resting on his knees. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue glow from the phone in his lap is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium close-up at floor level, slow push-in. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. ACTION: Brody sits on the dark wooden floor, slowly raises one blocky hand and points at his own face, then freezes with his head tilted back slightly. His printed grin decal stays exactly the same. Slow, minimal movement. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue glow from the phone in his lap is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: quiet room tone; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY: 2 images). Record scratch on 'Wait' with a 2-frame freeze; snap zoom 100 to 125% on 'deep'.

### S14

- **Timecode:** 0:33.3-0:36.0 (B18); 0:38.7-0:40.1 (B21)
- **Use / generate:** 4.1 s used / 8 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-DOOR
- **Video generation images:** the start frame only (Veo takes no reference images)
- **Camera:** Extreme low-angle POV flat on the floor, looking at the gap under the front door, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: extreme low-angle POV lying flat on the floor, looking along the floorboards at the gap under the front door. SCENE: The warm orange light in the gap under the door is blocked by two dark foot shadows, one at each far edge of the door, impossibly far apart. Only the two still shadows and the light strip are visible in the gap. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Only the warm orange strip of hallway light under the door. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 extreme low-angle POV lying flat on the floor, looking along the floorboards at the gap under the front door, static camera. ACTION: The warm orange light in the gap under the door is blocked by two dark foot shadows, one at each far edge of the door, impossibly far apart. They hold perfectly still for a few seconds, then the light under the door clicks off to black while they are still there. Only the two still shadows and the light strip are visible in the gap. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Only the warm orange strip of hallway light under the door. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a faint floorboard creak outside, then a light-switch click; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, creature, characters
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-DOOR; Veo takes the start frame only). Used twice: the still shadows at 0:33.3-0:36.0, then the light-off at 0:38.7-0:40.1, with the shadows still in place when the strip goes black (the Guest is never seen moving in light). If the AI will not kill the light, keyframe the light strip's brightness to zero on the click. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 extreme low-angle POV lying flat on the floor, looking along the floorboards at the gap under the front door, static camera. ACTION: Two dark foot shadows, impossibly far apart, one at each far edge of the door, stand perfectly still in the warm light under the door. Nothing moves. Only the two still shadows and the light strip are visible in the gap. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. LIGHT: Only the warm orange strip of hallway light under the door. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a faint floorboard creak outside, then a light-switch click; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### S15

- **Timecode:** 0:36.0-0:38.7 (B19-B20)
- **Use / generate:** 2.7 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 2
- **Start-frame references (image tool):** REF-SET, REF-DOOR, REF-CLOSET
- **Video generation images:** the start frame only (Veo takes no reference images)
- **Camera:** Wide low-angle POV of someone lying on the hallway floor, locked-off, closet in the right foreground.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: wide low-angle POV of someone lying on the entry-hallway floor. SCENE: The front door is at the end of the hallway and the white slatted closet door is close by on the right wall in the foreground, standing open a crack with pure darkness in the gap. Everything is still. Only the two doors, the walls and the floor are in frame. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. LIGHT: Only the warm orange strip under the front door; a faint cold sliver of moonlight falls across the closet door so its dark gap reads. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 wide low-angle POV of someone lying on the entry-hallway floor, static locked-off camera. ACTION: The front door is at the end of the hallway and the white slatted closet door is close by on the right wall in the foreground, standing open a crack with pure darkness in the gap. The front door shudders twice in its frame, as if struck from outside, then everything goes completely still. Only the two doors, the walls and the floor are in frame. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. FRONT DOOR: a plain off-white wooden apartment door with a round brass knob on the right side, a brass deadbolt just above it, a small round brass peephole at eye height, a brass mail-slot flap at waist height, and a thin gap at the bottom where warm orange hallway light leaks in. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. LIGHT: Only the warm orange strip under the front door; a faint cold sliver of moonlight falls across the closet door so its dark gap reads. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: two slow, heavy knocks on a wooden door, then silence; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, people, characters
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-SET, REF-DOOR, REF-CLOSET; Veo takes the start frame only). This shot ESTABLISHES THE CLOSET right next to the boys before the payoff, still standing open a crack (the moonlight sliver makes the gap read; re-roll if it renders shut). Shake on both knocks, then hold dead still while 'Two knocks. Two is legal.' plays and the third knock never comes. Composite nothing into the gap: the Late Guest is still at the front door here (its foot shadows are under it until the light dies at 0:39.3).

### S16

- **Timecode:** 0:40.1-0:41.9 (B22)
- **Use / generate:** 1.8 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-BRODY, REF-CLOSET
- **Video generation images:** the start frame + REF-BRODY, REF-CLOSET (3 images)
- **Camera:** Medium close-up at floor level, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium close-up at floor level. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. SCENE: Brody sits slumped on the dark wooden floor, hugging his glowing phone to his chest with both arms, head drooping, shoulders slumped. Behind him, slightly out of focus, the white slatted closet door is fully shut. PHONE: a plain featureless black slab phone with a smooth, blank front and back. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. LIGHT: Cold blue phone glow under his chin is the only light, faintly catching the closet slats behind him; the light under the front door is now off. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium close-up at floor level, static camera. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. ACTION: Brody sits slumped on the dark wooden floor, hugging his glowing phone to his chest with both arms, head drooping, shoulders slumped. His printed grin decal stays exactly the same. Behind him, slightly out of focus, the white slatted closet door is fully shut. Slow, minimal movement. PHONE: a plain featureless black slab phone with a smooth, blank front and back. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. LIGHT: Cold blue phone glow under his chin is the only light, faintly catching the closet slats behind him; the light under the front door is now off. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: silence with a faint fridge hum; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-CLOSET: 3 images, the Flow limit). Tiny low 'womp'. Last laugh before the drop: no zoom. REWATCH BAIT: the closet behind Brody is now SHUT (it was open a crack at 0:04 and 0:36; who closed it?). At 0:40.6-0:40.93 composite one tiny round brass glint (6-10 px on 1080 width) between two slats, high up, for exactly 10 frames. No sound, no arrows, no circles. It comes after the invitation (0:16.6, rule 3) and right after the hallway light died at 0:39.3: it changed doors in the dark, unseen (rules 4 and 6).

### S17

- **Timecode:** 0:41.9-0:46.4 (B23-B24)
- **Use / generate:** 4.5 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 5
- **Start-frame references (image tool):** REF-CLOSET, REF-GUEST, REF-NOTE
- **Video generation images:** the start frame + REF-CLOSET, REF-NOTE (3 images)
- **Camera:** Low close-up at floor level on the bottom of the closet door, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: low close-up at floor level on the bottom edge of the closet door. THE LATE GUEST: Matte putty-gray plastic skin like an unpainted toy. Extra-long gray fingers with one joint too many. SCENE: The closet door is fully shut. The torn strip of yellowed lined paper is already half out of the black gap under the door; at its far end, just inside the pitch-black gap and barely visible, one long putty-gray fingertip touches it. Everything except the single fingertip stays hidden in the solid black gap. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook paper with a jagged top edge and no writing on it. LIGHT: A white phone-flashlight beam from off-camera lights the floor and the paper; the gap under the door stays black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 low close-up at floor level on the bottom edge of the closet door, static camera. THE LATE GUEST: Matte putty-gray plastic skin like an unpainted toy. Extra-long gray fingers with one joint too many. ACTION: The closet door is fully shut. Show only the tip of one extra-long putty-gray blocky finger: it stays inside the pitch-black gap under the closet door, barely visible, and slowly pushes the torn strip of yellowed lined paper out of the gap; only the paper slides out across the lit wooden floor toward the camera, and the fingertip withdraws into the dark without ever entering the light. Everything except the single fingertip stays hidden in the solid black gap. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook paper with a jagged top edge and no writing on it. LIGHT: A white phone-flashlight beam from off-camera lights the floor and the paper; the gap under the door stays black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: slow paper scraping over wood; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, photorealism, claw-shaped hands, stud on top of the head, hip piece, the creature's body, head, face, eyes or mouth, more than one finger, human finger, fingernails, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-CLOSET, REF-NOTE: 3 images, the Flow limit; REF-GUEST is used only to build the start frame). Do not attach REF-GUEST to the video generation: it only helps build the start frame, and a full-body creature reference raises the odds of a full reveal. Budget 5 takes (the guide's 4-5 for a partial creature reveal). Use 0:41.9-0:44.6 for the push and withdraw, then 0:44.6-0:46.4 punched in to 125% on the scrap lying still, with its handwriting overlay defocused and too small to read. If the finger looks human, use a take where it is only a gray silhouette inside the gap, or use the fallback (paper slides alone). Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 low close-up at floor level on the bottom edge of the closet door, static camera. ACTION: The closet door is fully shut. The torn strip of yellowed lined paper slides slowly out from the black gap under the closet door by itself, across the wooden floor toward the camera, and stops. Nothing else moves. The gap under the door stays solid black. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook paper with a jagged top edge and no writing on it. LIGHT: A white phone-flashlight beam from off-camera lights the floor and the paper; the gap under the door stays black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: slow paper scraping over wood; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Fallback START FRAME (frame 1 changes with the fallback):**

```text
Vertical 9:16 still image: low close-up at floor level on the bottom edge of the closet door. SCENE: The closet door is fully shut. The torn strip of yellowed lined paper sits at the edge of the black gap under the door, barely out of it. The gap under the door stays solid black. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. TORN STRIP: the torn-off bottom strip of the fridge note, a narrow strip of blank yellowed lined notebook paper with a jagged top edge and no writing on it. LIGHT: A white phone-flashlight beam from off-camera lights the floor and the paper; the gap under the door stays black. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### S18

- **Timecode:** 0:46.4-0:48.7 (B25)
- **Use / generate:** 2.3 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-MILO
- **Video generation images:** the start frame + REF-MILO (2 images)
- **Camera:** Close-up, static.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: close-up. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. SCENE: Milo kneels on the dark floor holding his phone; its glow lights his face from below. He faces the camera, his head not yet turned. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue phone glow is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 close-up, static camera. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. ACTION: Milo kneels on the dark floor holding his phone; its glow lights his face from below. He slowly turns his head over his shoulder toward the closet door beside him. His printed face decal stays exactly the same; only his head and shoulders move. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: Cold blue phone glow is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: dead silence; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-MILO: 2 images). The rule-eight overlay builds center screen word by word with the whisper (0:46.4-0:48.7); punch-zoom on 'inside'. The fridge hum cuts out on 'inside' (about 0:48.5): that is the cue for 1.2 s of dead silence before the closet knock at 0:49.7.

### S19

- **Timecode:** 0:48.7-0:51.9 (B26-B27)
- **Use / generate:** 3.2 s used / 4 s generated
- **Mode:** image-to-video | **Model:** Veo 3.1 Lite | **Takes to budget:** 3
- **Start-frame references (image tool):** REF-CLOSET
- **Video generation images:** the start frame only (Veo takes no reference images)
- **Camera:** Medium shot of the shut closet door, very slow push-in toward the slats.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium shot of the shut closet door in a pitch-dark hallway. SCENE: The white slatted closet door is fully shut and still, with thin black gaps between the slats. The gaps between the slats stay solid black. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. LIGHT: A low, slightly shaky white phone-flashlight beam from off-camera is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium shot of the shut closet door in a pitch-dark hallway, static camera with a very slow push-in toward the slats. ACTION: The white slatted closet door is fully shut, with thin black gaps between the slats. The slats rattle hard once, as if struck from inside, then everything goes perfectly still. The gaps between the slats stay solid black. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. LIGHT: A low, slightly shaky white phone-flashlight beam from off-camera is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: one huge, dry knock on hollow wood, slats rattling; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, eyes, faces, creature, hands, open closet
```

**Edit note:** Model: Veo 3.1 Lite (start frame made from REF-CLOSET; Veo takes the start frame only). 0:48.7-0:51.9. Dead silence 0:48.7-0:49.7, then THE knock at 0:49.7 with the hardest shake of the episode. On the mom whisper, composite ONE round brass lens glint between two slats, high up at the height of something very tall, at 0:50.4 (24-36 px core with a soft 80-100 px brass bloom), and fake one blink with a 3-frame dip at 0:51.3. Never generate the creature here. If you use the static fallback, create the rattle in the edit with a 6-frame shake on the knock. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 medium shot of the shut closet door in a pitch-dark hallway, static camera with a very slow push-in toward the slats. ACTION: The white slatted closet door is fully shut in the dark, with thin black gaps between the slats. Nothing moves. The gaps between the slats stay solid black. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. LIGHT: A low, slightly shaky white phone-flashlight beam from off-camera is the only light. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: one huge, dry knock on hollow wood, slats rattling; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

### S20

- **Timecode:** 0:51.9-0:54.0 (B28); 0:54.0-0:58.5 (B29-B30, freeze-frame)
- **Use / generate:** 2.1 s used / 6 s generated
- **Mode:** image-to-video | **Model:** Omni Flash 1.2 | **Takes to budget:** 4
- **Start-frame references (image tool):** REF-BRODY, REF-MILO, REF-CLOSET
- **Video generation images:** the start frame + REF-BRODY, REF-MILO (3 images)
- **Camera:** Medium-wide, static, down the dark entry hallway.

**START FRAME (paste into the image tool):**

```text
Vertical 9:16 still image: medium-wide shot down the dark entry hallway. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. SCENE: Brody stands at the shut white slatted closet door, seen from behind at a three-quarter angle, his feet bare, with his right hand and bright orange wristband on its small round brass knob, the knob not yet turned. A few steps behind him, Milo kneels on the floor frozen mid-reach, one arm stretched toward Brody, with an arm's length of empty air between them. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The cold white beam of the phone in Milo's other hand is the only light, throwing long shadows across the closet slats. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Video prompt (copy-paste, identical to beats.json):**

```text
Vertical 9:16 medium-wide static shot down the dark entry hallway. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. MILO: a young adult man as a blocky toy figure of average height. Warm tan skin. Messy black molded-plastic hair with a short fringe. Face decal: big worried oval eyes, thin flat eyebrows, small flat line mouth. Oversized plain charcoal-gray hoodie with the hood down and no print. Black joggers, white socks, no shoes. ACTION: Brody stands at the shut white slatted closet door, seen from behind at a three-quarter angle, with his right hand and bright orange wristband on its small round brass knob, slowly turning it. A few steps behind him, Milo kneels on the floor frozen mid-reach, one arm stretched toward Brody, with an arm's length of empty air between them. The closet door stays shut. Slow, minimal movement. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. PHONE: a plain featureless black slab phone with a smooth, blank front and back. LIGHT: The cold white beam of the phone in Milo's other hand is the only light, throwing long shadows across the closet slats. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a slow doorknob creak; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Negative prompt (only for tools with a negative-prompt box):**

```text
text, letters, numbers, subtitles, signs, labels, logos, brand marks, watermarks, realistic humans, voxel or pixel cubes, blood, gore, weapons, captions, realistic skin, photorealism, claw-shaped hands, stud on top of the head, hip piece, extra limbs, extra fingers, melting or morphing faces, daylight, bright even lighting, characters touching, open closet, creature
```

**Edit note:** Model: Omni Flash 1.2 (start frame plus REF-BRODY, REF-MILO: 3 images, the Flow limit; REF-CLOSET is used only to build the start frame). Budget 4 takes. Use 2.1 s (0:51.9-0:54.0), then FREEZE the last frame (knob half-turned) for the stinger and the CTA (0:54.0-0:58.5): red flash, tint, vignette, 100 to 120% punch-in on the knob, the brass glint composited between the slats (same size as in S19), and the '1K LIKES = PART 2' card popping in on the stinger frame at 0:54.0; from 0:54.5 darken -40 and blur slightly under the card. Risky shot: a fallback prompt is in SHOTS.md.

**Fallback prompt (if the main prompt fails twice):**

```text
Vertical 9:16 medium-wide static shot down the dark entry hallway. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. ACTION: Brody stands alone at the shut white slatted closet door, seen from behind at a three-quarter angle, with his right hand and bright orange wristband on its small round brass knob, slowly turning it. The closet door stays shut. Slow, minimal movement. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. LIGHT: A cold white phone-flashlight beam from off-camera behind him is the only light, throwing long shadows across the closet slats. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Audio: a slow doorknob creak; no music, no speech. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```

**Fallback START FRAME (frame 1 changes with the fallback):**

```text
Vertical 9:16 still image: medium-wide shot down the dark entry hallway. BRODY: a young adult man as a tall, broad blocky toy figure. Pale peach skin. Bright orange molded beanie. A bright orange wristband on his right wrist. Face decal: huge open-mouth grin, half-lidded happy eyes. Mustard-yellow t-shirt with a plain nugget-shaped graphic and red basketball shorts. SCENE: Brody stands alone at the shut white slatted closet door, seen from behind at a three-quarter angle, his feet bare, with his right hand and bright orange wristband on its small round brass knob, the knob not yet turned. CLOSET DOOR: a tall white slatted closet door with horizontal louvered slats, thin black gaps between the slats and a small round brass knob on the right edge, set into the hallway's off-white wall. SET: a small, cheap but lived-in city apartment at night, a complete home built like a toy-scale video-game set, with walls on every side, a ceiling and a ceiling light that is switched off. A worn beige couch with a gray throw blanket faces the front door at the end of a short entry hallway; in front of it are a low wooden coffee table on a round dark-blue rug, and a small TV on a stand beside the hallway opening. On the hallway's right wall, between the couch and the front door, is a white slatted closet door; on the hallway's left wall, coat hooks with two jackets above a shoe mat. To the left of the couch is a kitchen corner: an old cream-colored fridge, wooden cabinets, a counter, a sink and a small stove. Closed bedroom and bathroom doors, a window with half-closed white blinds, a floor lamp, a potted plant and framed abstract pictures. Dark wooden floor, off-white walls, white baseboards, no posters, signs or writing anywhere. LIGHT: A cold white phone-flashlight beam from off-camera behind him is the only light, throwing long shadows across the closet slats. STYLE: Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, arms ending in simple square block hands, heads smooth on top, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow. Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is spooky, clean and family-safe.
```


---

## Continuity log (fill in as you go)

| Shot | Model | References used | Start frame file | Attempts | Chosen file | Notes |
|---|---|---|---|---|---|---|
| S01 | Omni Flash 1.2 | | | | | |
| S02 | Omni Flash 1.2 | | | | | |
| S03 | Omni Flash 1.2 | | | | | |
| S04 | Veo 3.1 Lite | | | | | |
| S05 | Omni Flash 1.2 | | | | | |
| S06 | Veo 3.1 Lite | | | | | |
| S07 | Veo 3.1 Lite | | | | | |
| S08 | Omni Flash 1.2 | | | | | |
| S09 | Omni Flash 1.2 | | | | | |
| S09B | Veo 3.1 Lite | | | | | |
| S10 | Veo 3.1 Lite | | | | | |
| S11 | Omni Flash 1.2 | | | | | |
| S12 | Omni Flash 1.2 | | | | | |
| S13 | Omni Flash 1.2 | | | | | |
| S14 | Veo 3.1 Lite | | | | | |
| S15 | Veo 3.1 Lite | | | | | |
| S16 | Omni Flash 1.2 | | | | | |
| S17 | Omni Flash 1.2 | | | | | |
| S18 | Omni Flash 1.2 | | | | | |
| S19 | Veo 3.1 Lite | | | | | |
| S20 | Omni Flash 1.2 | | | | | |
