# Don't Open The Door, Episode 1: Shot Sheet (AI generation)

{{SHOTS}} shots ({{MAIN_SHOTS}} main shots plus {{INSERTS}} short insert, S09B) for a {{RUNTIME}} s episode. Every shot has two paste-ready texts, both **identical to `beats.json`** and fully self-contained:
- a **START FRAME** text for the image tool (frame 1 only: nothing moving, no Audio line, then the locks for what is visible, the STYLE LOCK and the AVOID line);
- a **video prompt** for the animation (the action, the light, an Audio line, the same locks, the STYLE LOCK and the AVOID line).

Copy and paste each one as it is. This sheet is generated from `ep01/src/data.py` by `ep01/src/build.py`; never edit it by hand.

**Credit total for this episode: {{CREDITS_TOTAL}} credits at the full take budget** ({{TOTAL_TAKES}} takes; computed by `build.py`, breakdown below).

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

**Credit budget at the full take budget:** {{CREDITS_OMNI}} Omni Flash 1.2 credits (3 credits/s at 720p) plus {{CREDITS_VEO}} Veo 3.1 Lite credits (10 per clip), so **{{CREDITS_TOTAL}} credits per episode** ({{TOTAL_TAKES}} takes). Most props land in one take, so expect less. Prices are from the Production Guide (verified 2026-11-29); always check the number Flow shows before you generate.

---

## Locks (paste verbatim, never paraphrase)

All lock text below is generated from `ep01/src/data.py`, the same source as the Series Bible's lock blocks and `production/locks.txt`, so the three always match.

**STYLE LOCK** (in every shot prompt and every START FRAME text):

```text
{{LOCK_STYLE}}
```

**STYLE (REFERENCE)** (reference sheets only, in place of the STYLE LOCK):

```text
{{LOCK_STYLE_REF}}
```

**AVOID line** (positive; ends every prompt, every START FRAME text and every reference prompt):

```text
{{LOCK_AVOID}}
```

**CHARACTER LOCK: MILO**

```text
{{LOCK_MILO}}
```

**CHARACTER LOCK: BRODY**

```text
{{LOCK_BRODY}}
```

**MONSTER LOCK: THE LATE GUEST** (Episode 1 shows only one fingertip, in S17, with the partial lock below; everything else is shadows, the mail slot and composited glints):

```text
{{LOCK_MONSTER}}
```

**SET LOCK** (apartment master):

```text
{{LOCK_SET}}
```

**SET LOCK: FRONT DOOR**

```text
{{LOCK_DOOR}}
```

**SET LOCK: CLOSET DOOR**

```text
{{LOCK_CLOSET}}
```

**PROP LOCK: FRIDGE NOTE**

```text
{{LOCK_NOTE}}
```

**PROP LOCK: TORN STRIP** (the bottom half of the note, used once it is off the fridge):

```text
{{LOCK_SCRAP}}
```

**PROP LOCK: PHONE** (in every shot where a phone is visible):

```text
{{LOCK_PHONE}}
```

**Partial locks** (partial-reveal shots paste only the lock sentences for what is visible):

{{PARTIAL_LOCKS_MD}}

(Mom's character lock is in the Series Bible. She is voice-only in Episode 1.)

---

## Reference image prompts (generate these first)

{{REF_MD}}

---

## Shot overview

{{OVERVIEW}}

---

## Shots, in order

{{SHOT_MD}}

---

## Continuity log (fill in as you go)

{{CONTINUITY_LOG}}
