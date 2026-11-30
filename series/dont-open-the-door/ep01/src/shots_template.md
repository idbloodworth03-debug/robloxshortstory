# Don't Open The Door, Episode 1: Shot Sheet (AI generation)

{{SHOTS}} shots for a {{RUNTIME}} s episode. Every prompt below is **identical to `beats.json`** and fully self-contained: it already contains the STYLE LOCK, the relevant character, set and monster locks (verbatim), the action, the light, an audio line and the Avoid line. Copy and paste each one as it is.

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

**Credit budget at the full take budget:** about {{CREDITS_OMNI}} Omni Flash 1.2 credits (3 credits/s at 720p) plus about {{CREDITS_VEO}} Veo 3.1 Lite credits (10 per clip), so roughly **{{CREDITS_TOTAL}} credits**. Most props land in one take, so expect less. Prices are from the Production Guide (verified 2026-11-29); always check the number Flow shows before you generate.

---

## Locks (paste verbatim, never paraphrase)

**STYLE LOCK** (in every prompt):

```text
{{LOCK_STYLE}}
```

**AVOID line** (ends every prompt):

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

**MONSTER LOCK: THE LATE GUEST** (Episode 1 shows only one fingertip, in S17; everything else is shadows, the mail slot and composited glints):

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

| Shot | Model | References used | Start frame file | Attempts | Chosen file | Notes |
|---|---|---|---|---|---|---|
| S01 | | | | | | |
| S02 | | | | | | |
| ... | | | | | | |
| S20 | | | | | | |
