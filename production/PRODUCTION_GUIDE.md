# Don't Open The Door: Production Guide

A step-by-step guide for making one 50-60 second episode a few times a week. It assumes you are a beginner working alone.

**The format:** vertical 9:16 horror-comedy. Blocky toy-figure characters made with AI video. A fast AI narrator (about 3.3 words per second). Burned-in CapCut-style captions. Every episode ends with a like-goal call to action ("1K LIKES = PART 2").

**What the tags mean**
- **(verified 2026-11-29)**: I confirmed this during this research run from the platform's or vendor's own page. The research environment could not open web pages directly, so most checks came from search results that quoted the official page. Prices and credit costs change often. Always check the number shown in the app before you pay.
- **(unverified, check)**: this came from third-party sites, conflicting sources or my own estimate. Check it yourself.

**About the two reference Shorts:** web searches for `7CmoKuIqyNQ` and `qMatHxAJVgY` found nothing, and youtube.com could not be reached from the research environment. This guide copies the standard Roblox-story Shorts format instead: fast first-person storytime, short punchy sentences, constant escalation, a freeze-frame cliffhanger, then the CTA. Before Episode 1, do the "Reference check" in section 3.6 so your pacing matches theirs.

---

## 0. Five things that changed recently (read first)

1. **Sora is gone.** OpenAI shut down the Sora app on April 26, 2026 and the Sora API on September 24, 2026 (verified 2026-11-29, [OpenAI Help](https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation)). Skip any Sora tutorial.
2. **Google Flow is retiring Veo 3.1 Fast, Veo 3.1 Quality and Omni Flash 1.1 on December 5, 2026.** Use **Omni Flash 1.2** or **Veo 3.1 Lite** (verified 2026-11-29, [Flow credits help](https://support.google.com/flow/answer/16526234?hl=en)).
3. **ElevenLabs "Default" voices stop working on December 31, 2026** (verified 2026-11-29, [ElevenLabs docs](https://elevenlabs.io/docs/help-center/product/voice-customization/my-voices/what-are-default-voices)). Don't build your narrator on a voice that is about to disappear (see section 3).
4. **The YouTube Partner Program gets harder to join on February 1, 2027.** New applicants will need 20M Shorts views in 90 days (verified 2026-11-29, [YouTube Help](https://support.google.com/youtube/answer/12843009?hl=en)). Details are in section 9.
5. **TikTok Creator Rewards only pays on videos that are at least 1 minute long** (verified 2026-11-29). Your 50-60 s episodes will not earn Creator Rewards money. Section 9 explains why that costs you nothing at the start.

---

## 1. The pipeline at a glance

```
SCRIPT -> REFERENCE IMAGES -> AI CLIPS -> TTS NARRATION -> EDIT + SOUND -> CAPTIONS -> EXPORT -> POST
```

| # | Step | Tool | Time (Episode 1 / later episodes) | Cost |
|---|------|------|--------------------------------|------|
| 1 | Script (150-180 words, numbers written as words) | Notes app or doc | 45 min / 30 min | $0 |
| 2 | Reference images (character sheets, apartment, start frames) | Google Flow image generation or the Gemini app | 2 h once / 20 min | Included in plan (unverified, check) |
| 3 | AI clips (16-20 shots) | Google Flow: Omni Flash 1.2, plus Veo 3.1 Lite for inserts | 3 h / 2-2.5 h | About 450-700 Flow credits per episode (my estimate, see below) |
| 4 | TTS narration | ElevenLabs Starter | 30 min / 15 min | About 1,000 characters per take (1 credit per character on the website, verified 2026-11-29) |
| 5 | Edit and sound | CapCut desktop | 2 h / 1.5 h | Free (some features need Pro) |
| 6 | Captions | CapCut auto captions, or the free YouTube auto-sync workaround | 45 min / 30 min | Free or CapCut Pro |
| 7 | Export | CapCut | 5 min | $0 |
| 8 | Post, then reply to comments for the first hour | TikTok and YouTube | 15 min + 30-60 min | $0 |

**Total time:** about 9 hours for Episode 1 (one-time setup) and about 5 hours for later episodes.

**Monthly cost for the recommended setup**
- Google AI Pro: $19.99/month. It includes 1,000 monthly Flow credits plus 50 daily Flow credits (verified 2026-11-29, [Google One plans](https://one.google.com/about/google-ai-plans/), [Flow help](https://support.google.com/flow/answer/16526234?hl=en)). Monthly credits do not roll over (verified 2026-11-29).
- ElevenLabs Starter: $6/month for 30,000 credits, with a commercial license (verified 2026-11-29, [ElevenLabs pricing](https://elevenlabs.io/pricing)).
- CapCut: free. CapCut Pro is optional (price unverified, check).
- **About $26/month in total. That covers about 4 episodes, or roughly $6.50 per episode** (estimate, unverified, check).

**Credit math for one episode (estimate):**
- Omni Flash 1.2 at 720p costs 3 credits per second (verified 2026-11-29). A 5-second clip costs 15 credits.
- Plan on about 2.5 attempts per finished shot.
- 10 character shots × 2.5 attempts × 15 credits = about 375 credits.
- 8 insert shots on Veo 3.1 Lite at 10 credits per clip (verified 2026-11-29) × 2 attempts = 160 credits.
- **Total: about 535 credits per episode.**

On AI Pro you get 1,000 monthly credits plus 50 per day. Daily credits appear to be use-them-or-lose-them (unverified, check). That works out to roughly 4 episodes a month. On the free tier alone (50/day) it is roughly one episode every 10-11 days. For more episodes, buy Flow AI credit top-ups (Pro and Ultra can buy them; verified 2026-11-29, [Google One help](https://support.google.com/googleone/answer/14534406?hl=en)) or move to Ultra.

---

## 2. AI video

### 2.1 Which tool to use

**Recommended: Google Flow with Gemini Omni Flash 1.2.** It is the best documented value I could find:
- Native 9:16 vertical output (verified 2026-11-29, [Gemini API Omni docs](https://ai.google.dev/gemini-api/docs/omni))
- Up to **3 image references** per generation in Flow, for character and location consistency (verified 2026-11-29, [Flow help](https://support.google.com/flow/answer/16935718?hl=en&co=GENIE.Platform%3DDesktop))
- Google reports that version 1.2 keeps characters more consistent and drifts less than 1.1 (verified 2026-11-29, [Google blog](https://blog.google/innovation-and-ai/technology/developers-tools/introducing-gemini-omni-1-2-flash/), [DeepMind](https://deepmind.google/models/gemini-omni/))
- Clips up to 10 s on every plan, and 11-15 s on Plus, Pro and Ultra (verified 2026-11-29)
- Generates audio by default (verified 2026-11-29)
- Free upscaling to 720p or 1080p for 1-10 s clips on paid plans (verified 2026-11-29)
- 50 free credits a day, so you can test before you pay (verified 2026-11-29)

**Budget alternative: Veo 3.1 Lite in the same Flow app, using start frames.**
- 10 credits per 4, 6 or 8 s clip, or 5 credits on Ultra (verified 2026-11-29). The free 50 daily credits cover 5 clips a day.
- Supports 9:16, image-to-video and first/last frame, and always generates audio (verified 2026-11-29, [Google Cloud Veo docs](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate), [Gemini API Veo docs](https://ai.google.dev/gemini-api/docs/veo)).
- It **does not accept reference images** (verified 2026-11-29). You must give it a start frame that you made from your character sheets.
- In Flow it is reportedly limited to 720p and cannot extend clips (unverified, check).
- It is the cheapest option for insert shots with no characters (door, peephole, phone glow, fridge).

**Quality upgrade, if Flow can't nail the look: Kling 4.0** (kling.ai app). It launched October 15, 2026. It offers 3-30 s clips; 9:16, 16:9, 1:1 and 21:9; up to 7 "subjects" (recurring characters); and up to 15 Omni Reference files (10 images plus 5 videos) (verified 2026-11-29, [Kling 4.0 release note](https://kling.ai/release-note/release-notes/Kling_4), [Kling blog](https://kling.ai/blog/kling-4-ai-video-model)). It is probably several times more expensive per episode (see the table).

**Do a 30-minute test before Episode 1.** I found no published test of this exact blocky toy style on any of these models, so you need to compare them yourself. Generate the same 3 test shots in Omni Flash 1.2, in Veo 3.1 Lite (from a start frame), and in Kling 4.0 (using sign-up credits):
1. The roommate walks toward the front door.
2. A fisheye view through the peephole.
3. A close-up of the main character lit by phone glow.

Keep whichever model's characters look most like your reference sheets.

### 2.2 Tool comparison (November 2026)

| Tool / model | Clip length | 9:16 | Image-to-video / references / consistency | Generated audio | Rough cost | Notes |
|---|---|---|---|---|---|---|
| **Gemini Omni Flash 1.2** (Google Flow) | Up to 10 s; 11-15 s on Plus/Pro/Ultra | Yes | Up to 3 image refs in Flow; better identity consistency than 1.1 | Yes, by default | Flow: 1 credit/s at 360p, 3 credits/s at 720p; API: $0.07/s at 720p (verified 2026-11-29) | Recommended. Free 1080p upscale for ≤10 s clips on paid plans |
| **Veo 3.1 Lite** (Flow) | 4 / 6 / 8 s, 24 fps | Yes | Start frame and first+last frame; **no** reference images | Yes, always on | 10 credits per clip (5 on Ultra) (verified 2026-11-29) | Budget pick. 720p only in Flow (unverified, check) |
| Veo 3.1 Fast / Quality (Flow) | n/a | n/a | n/a | n/a | n/a | **Retired in Flow on Dec 5, 2026** (verified 2026-11-29) |
| **Kling 4.0** (and 4.0 Flash) | 3-30 s (Flash up to 20 s through the API) | Yes | Up to 7 subjects, 15 Omni Reference assets | Yes (native) | Plans: Standard 660 credits/mo, Pro 3,000 credits/mo. Prices vary by promo: about $6.99 first month for Standard, about $26-37 for Pro (unverified, check). API: 1.0 unit/s at 720p and 1.5 units/s at 1080p (verified 2026-11-29, [Kling API pricing](https://kling.ai/dev/pricing)). App credits per second for 4.0: unverified, check | Quality upgrade. Turn native audio off if there is a toggle; on older Kling models audio cost extra credits (unverified, check) |
| **Seedance 2.5 / 2.5 Flash** (Dreamina / CapCut) | Up to 30 s in one pass; Flash is 4-30 s at 480p/720p | Flash: yes. Standard 2.5: not confirmed | Up to 50 multimodal references | Yes (stereo) | Dreamina Basic about $15/mo for 1,575 credits; about 120 free daily credits in the US (sources conflict) (unverified, check) | Vendor pages only ([Dreamina](https://dreamina.capcut.com/resource/seedance-2-5-launch)). Integrates with CapCut |
| **Wan 3.0** (Alibaba; through fal, Krea, OpenRouter and others) | 2-30 s | Yes | Reference-to-video mode (up to 10 refs on some hosts) | Yes | About $0.04-0.15/s depending on host and resolution (unverified, check) | Reported #1 on the Artificial Analysis with-audio text-to-video board in Oct/Nov 2026 snapshots (unverified, check). Available only through API marketplaces, which is harder for beginners |
| **MiniMax Hailuo H3** | 4-15 s | Yes | Omni-Reference, up to 9 images | Yes | About $0.13/s for 2K on the API (unverified, check) | Released July 31, 2026 (unverified, check) |
| **Runway Gen-4.5** | 2-10 s | 9:16 only through image-to-video (unverified, check) | Reference images with @ tags | Reported silent (unverified, check) | About 12-25 credits/s; the Standard plan is roughly 25 s of video a month (unverified, check) | Too expensive for 20 shots per episode |
| **OpenAI Sora 2** | n/a | n/a | n/a | n/a | n/a | **Discontinued** (verified 2026-11-29). A claim that it will be re-released on Dec 1, 2026 (Wikipedia) is unverified |
| **Pika 2.5** | unverified | unverified | unverified | unverified | unverified | Too little current information. Not recommended |

### 2.3 Keeping characters consistent

1. **Write three "lock" paragraphs and paste them into every prompt word for word:** a STYLE LOCK, one CHARACTER LOCK per character, and a SETTING LOCK. Never paraphrase them. Small wording changes produce visibly different characters. Keep them in one text file (for example `production/locks.txt`) and copy from it every time.
2. **Make reference sheets once and treat them as canon.**
   - For each character: a full-body front view and a 3/4 view on a plain mid-gray background, neutral pose, no props.
   - For the apartment: one wide "master" image of the hallway showing the front door, the closet door and the fridge.
   - Pick the best version of each and never regenerate it.
3. **Make a start frame for each shot (this gives the best consistency).**
   - Generate the first frame of each shot as a still image using your reference sheets.
   - Then animate that frame with a single action.
   - On Omni Flash 1.2, attach the start frame plus 1-2 character sheets (3 references maximum).
   - On Veo 3.1 Lite, attach the start frame only.
4. **One action per shot, 2-8 s long, with a simple camera.** Generate 4-6 s clips and use the best 2-3 s.
5. **Seeds.** Consumer apps like Flow and the Kling app usually don't show a seed (unverified, check). Consistency comes from using the same references, the same lock text and start frames. If a tool does show a seed (some API hosts for Wan or MiniMax do), write it down and reuse it for retakes.
6. **Keep a continuity log.** Track one row per shot: shot number, model, references used, exact prompt, number of attempts, chosen file name.
7. **Design rules that keep the characters original:**
   - Invent your own outfits, colors and face decals.
   - Avoid the classic default-avatar color scheme (yellow head, blue torso, green legs), the classic smiley face decal, real catalog items and any "R" logo.
   - Roblox's name and logo guidelines restrict use of its logo. A Roblox FAQ asks people making show- or movie-style content with the classic R6/R15 avatars to contact Roblox first (verified 2026-11-29 from a 2022 Roblox FAQ, so it may be outdated; [Roblox Name and Logo Guidelines](https://en.help.roblox.com/hc/en-us/articles/115001708126-Roblox-Name-and-Logo-Community-Usage-Guidelines), [DevForum FAQ](https://devforum.roblox.com/t/update-to-roblox-licensing-program-brand-guidelines/1843674)).
   - Your own blocky toy designs keep you clear of this.

### 2.4 Don't type "Roblox" in prompts

- **Why not:**
  - Brand and franchise names are the most common cause of "copyright" refusals in AI video tools. Filters are undocumented and change without notice (unverified, check; this comes from third-party guides). No vendor I found documents a Roblox-specific block, and at least one tool (Dreamina) markets a "Roblox filter," so behavior varies.
  - Plain descriptive words also give you more control.
  - The series is your own IP.
- **Use this wording instead (the STYLE LOCK, paste it verbatim):**

> Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene. Each character has a short cylindrical head with a flat printed 2D cartoon face decal (simple oval eyes, a single-line mouth, no nose), a square block torso, separate rectangular block arms and legs, and simple molded plastic hair or a cap. Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, saturated base colors, clean CG game-engine render, cinematic lighting, shallow depth of field. Vertical 9:16 framing.

- **AVOID line (add it at the end, since most tools have no negative-prompt box):**

> Avoid: any text, letters, numbers, subtitles, signs or labels; logos, brand marks or watermarks; realistic humans; voxel or pixel cubes; blood, gore or weapons.

- **Words that help:** blocky toy-figure, low-poly game avatar, cylindrical head, flat face decal, glossy plastic, game-engine render, cutscene.
- **Words to avoid:**
  - "Roblox", "LEGO", "minifigure" (another brand) and "Minecraft".
  - Bare "blocky" with no other description, which tends to drift toward voxel cubes. Add "smooth plastic, not voxel".

### 2.5 Prompt formula

```
[SHOT + CAMERA] + [CHARACTER LOCK(s)] + [ONE ACTION] + [SETTING LOCK] + [ONE LIGHT SOURCE] + [STYLE LOCK] + [AUDIO] + [AVOID line]
```

Example (generic):

> Vertical 9:16 medium close-up, static camera with a slow push-in. [CHARACTER LOCK: MAIN]. He freezes in the dark hallway and slowly turns his head toward the front door. [SETTING LOCK]. The only light is a cold blue phone glow on his face from below and a thin strip of warm orange light under the door. [STYLE LOCK]. Audio: three slow, heavy knocks on a wooden door, then silence; no music, no speech. [AVOID line].

**Camera words that work for horror:** static locked-off shot, slow push-in, POV through a door peephole with a fisheye lens, low angle from the floor at the gap under the door, over-the-shoulder, slight handheld shake. Do snap zooms in the edit instead.

**Light (one source per shot):** phone glow, the peephole dot, light leaking under the door, the inside light of an open fridge (good for the rules-note scene), moonlight through blinds.

**Avoid lip-sync:**
- Have characters face away, sit in silhouette, or react with body language.
- Never write "he says…". The narrator carries the story.

**Implied danger only:** the lights cut to black, a door slams, a character is yanked out of frame, a shadow moves under the door, blocky fingers curl around the door frame. No blood, no weapons used on anyone.

**Wording that passes moderation (tip, unverified, check):**
- Leave out "kid", "child", "teen", "kill", "murder", "blood" and "kidnap" when a shot also involves danger.
- Write "young adult roommates" and "pulled out of frame".
- Don't resubmit near-identical blocked prompts over and over. Vendors warn against probing their filters.

**Text on props:** the fridge rules note must be **blank paper** in the AI shot. Add its readable text as a CapCut overlay.

### 2.6 How many generations to budget per shot

| Shot type | Examples | Attempts to budget |
|---|---|---|
| Insert or prop shot, no characters | Doorknob turning, peephole light, blank fridge note, phone glow (no on-screen UI), closet door | 1-2 (use Veo 3.1 Lite) |
| One character, simple action | Main character reacts, roommate walks | 2-3 |
| Two characters interacting | Roommate reaches for the lock, main character pulls him back | 3-5 |
| Monster, reveal or cliffhanger | Shadow under the door, knock from inside the closet | 4-6 |

**Planning number for one episode:** about 18 shots at about 2.5 attempts each, so about 45 generations.

### 2.7 When a shot fails (try these in order)

1. **Re-roll once** with exactly the same prompt.
2. **Simplify** to one action and fewer objects, and shorten the clip to 4-5 s. Also add "slow, minimal movement", which reduces morphing and extra limbs.
3. **Switch to image-to-video from a start frame.**
4. **Hide the problem with the camera:** show the back of the head, a silhouette, a tighter crop, or cut away sooner.
5. **Rescue it in the edit:**
   - Use only the good 1-2 seconds.
   - Punch in, freeze the frame, ramp the speed, or darken the shot.
6. **Replace it with an insert shot.** A doorknob or a peephole fixes most continuity problems.
7. **If it was blocked by moderation:** rewrite the danger as something implied. If a reference image itself gets blocked, simplify that reference image.
8. **If the AI painted gibberish text** on signs or the note: regenerate with "blank paper, unlabeled props", or cover it with your own overlay or blur.

---

## 3. TTS narrator

### 3.1 Which tool

**Use ElevenLabs Starter ($6/month, 30,000 credits, commercial license)** (verified 2026-11-29, [pricing](https://elevenlabs.io/pricing)).
- The **free plan has no commercial rights and requires attribution** (verified 2026-11-29), so it isn't suitable for a channel you want to monetize.
- An episode script is about 950-1,100 characters. Even 5 full retakes fit easily inside Starter.

**Model:** use **Multilingual v2** (or Flash v2.5), because the **Speed** setting (0.7-1.2, default 1.0) only works on those. Eleven v3 and v4 have no Speed control (verified 2026-11-29, [TTS product guide](https://elevenlabs.io/docs/eleven-creative/playground/text-to-speech), [speed control](https://elevenlabs.io/docs/eleven-agents/customization/voice/speed-control), [Eleven v4](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4)). If you prefer v3 or v4 because they sound more expressive, generate at the natural pace and speed the audio up in CapCut instead.

**Free fallback: CapCut's built-in text-to-speech.**
- Voices vary by region and app version. CapCut says you can adjust speed, pitch and tone (verified 2026-11-29, [CapCut TTS](https://www.capcut.com/tools/text-to-speech)).
- Some voices may be Pro-only (unverified, check).

**Avoid TikTok's in-app TTS for your main narration.** It only exists inside TikTok, so your YouTube version would end up with a different voice or none (unverified, check).

### 3.2 Choosing a voice

The voice is the series' brand. Pick one and never change it.

**What the genre uses:** Roblox-story Shorts usually use either stock TTS voices (TikTok or CapCut built-ins) or popular ElevenLabs voices. One tutorial uses ElevenLabs "Roger" for a fast, high narrator, and "In this town"-style channels use a calm, flat TTS voice (unverified, check: [Kreelux](https://kreelux.com/resources/roblox-story-shorts-claude-blender), [ovideo](https://ovideo.io/resources/in-this-town-roblox-voice)).

**ElevenLabs' own list of popular social-media voices:** Brian, Liam and Adam (male); Jessica, Matilda and Sarah (female) (verified 2026-11-29, [ElevenLabs help](https://help.elevenlabs.io/hc/en-us/articles/19012226601233-What-voices-are-popular-on-TikTok-YouTube-and-social-media)).

**Default voices expire on Dec 31, 2026, and these are the replacements** (verified 2026-11-29). ElevenLabs says the replacements are "not a strict 1-to-1" match:
- Roger becomes **Darian, "Warm Grounded Storyteller"**
- Brian becomes **Sawyer, "Midnight Storyteller"**
- Liam becomes **Lawrence, "Bright and Informative"**
- Charlie becomes **Baxter, "Dry Calm Aussie"**

**Voices to audition:**
1. **Lawrence**: bright and energetic. Probably the closest to the fast storytime feel.
2. **Darian**: warm and grounded.
3. **Sawyer**: darker, good for horror, but it may sound too slow.
4. **Adam**: popular on social media. Check in your account that it isn't an expiring Default voice.
5. Two or three voices from the **Voice Library** under Social Media, TikTok, or Characters & Animation. Search "young adult male, energetic, conversational".

### 3.3 Exact speed settings for about 3.3 words per second (195-205 wpm)

**Starting settings (Multilingual v2):**
- **Speed: 1.15** (raise to 1.20, the maximum, if needed)
- **Stability: 40-50%** (lower is more expressive; much lower starts to sound strange)
- **Similarity: 75%**
- **Style exaggeration: 0** (ElevenLabs recommends 0) (verified 2026-11-29)
- **Speaker boost:** on (unverified, check)

**Calibrate with a test line of exactly 30 words.** Use it for testing only:

> Every night at three A.M., something knocks on my door. Three knocks. Always three. And tonight... it sounded exactly like my mom. Problem is, my mom lives four hours away.

1. Generate the test line and drop it into CapCut to measure how long it runs.
2. Your target is **8.7-9.3 seconds**. That is 3.2-3.45 words per second, or about 195-207 wpm.
3. **Speed-up needed = measured seconds ÷ (word count ÷ 3.3).** For example, if the full 170-word script runs 63 s at 1.0, you need 63 ÷ 51.5 = 1.22× faster.
4. If it is still too slow at ElevenLabs Speed 1.20, add **1.05-1.15×** in CapCut: select the audio clip, then Speed > Normal. Keep the pitch unchanged. CapCut's pitch toggle label varies by version (unverified, check).
5. **Hard cap: about 1.35× faster than the voice's natural pace in total.** Past that it starts to sound chipmunk-like and slurred. If you are still too long, tighten the gaps or cut words instead.

**For CapCut TTS:** generate the line, then set the clip's Speed to **1.25×**, measure, and adjust between **1.2× and 1.3×** (estimate, unverified, check). Each voice has a different natural pace, so always run the 30-word test.

### 3.4 Punctuation tricks for pacing

| Write | Effect | Use it for |
|---|---|---|
| `.` | Full stop, clear pause | Short, punchy sentences (most of the script) |
| `,` | Short breath | Chaining fast clauses together |
| `...` | Suspense pause | Before reveals. **Use only 2-3 per episode** |
| `—` (em dash) | Abrupt cut-off | Interruptions ("I reached for the—") |
| `?` | Rising tone | Hooks and open questions |
| New paragraph | Longer pause | Generate paragraph by paragraph so you can redo one line |

**Other tips**
- **Write numbers as words.** Test "three A.M."; if the voice reads it as "am", write "three in the morning".
- **Put the key word last in the sentence.** That is where TTS voices naturally stress.
- **Respell invented names** in the TTS text only if the voice mispronounces them. Keep the correct spelling in the captions.
- **Knocks are sound effects.** Only have the narrator say "Knock. Knock." if it is a deliberate joke.

### 3.5 Re-timing to hit 50-60 s

1. Generate the narration in paragraph chunks and assemble them in CapCut.
2. Cut every silence longer than 0.25 s between sentences down to **0.10-0.20 s**. Keep the pauses you placed on purpose.
3. The narration alone should come to **46-54 s** for 150-180 words.
4. Add **2-5 s of sound beats with no narration:** the knock sequence, the dead silence before the closet knock, the stinger.
5. That gives a total of **50-60 s**.
   - **Over 60 s:** raise the speed by 0.05 (up to the cap), then cut a line.
   - **Under 50 s:** lengthen the silent beats. Never slow the voice down.

### 3.6 Reference check (do this once)

1. Play 10 seconds of narration from each reference Short and count the words.
2. Divide the word count by 10 to get words per second.
3. If the references are noticeably faster or slower than 3.3 (for example 3.6), match theirs within ±0.1.
4. Also note their caption font, highlight color and CTA wording, and copy the *style* (not the exact text).

---

## 4. Sound

### 4.1 Where to get sound effects and music

| Source | License notes |
|---|---|
| **YouTube Audio Library** (YouTube Studio > Audio Library) | Its tracks **won't get Content ID claims**. Some require credit in the description (verified 2026-11-29, [YouTube Help](https://support.google.com/youtube/answer/15424877?hl=en)). Whether it can be used on TikTok: unverified, check its terms |
| **Freesound.org** | Filter for **CC0** (no credit needed) or **CC BY** (credit the creator in the description). **Never use CC BY-NC** in monetized videos (verified 2026-11-29, [Freesound FAQ](https://freesound.org/help/faq/)) |
| **Pixabay** (sound effects and music) | Free for commercial use, but some tracks can still trigger Content ID claims. Keep your Pixabay license certificate so you can dispute a claim (verified 2026-11-29, [Pixabay FAQ](https://pixabay.com/service/faq/)) |
| **ElevenLabs Sound Effects** | Generate exactly what you need ("three heavy knocks on a wooden apartment door, close mic"). Paid plans include commercial rights (verified 2026-11-29). Cost per effect: unverified, check |
| **CapCut built-in sounds** | Items labeled "commercial use" may be cleared only for TikTok and CapCut, not YouTube (unverified, check: [third-party analysis](https://www.sirency.com/blog/capcut-commercial-use-rules)). Leave them out of the YouTube master unless you confirm the license |
| **Epidemic Sound** (paid) | Channels connected to a subscription are safelisted for Content ID (unverified, check) |

### 4.2 Sound-effect shopping list for the series

- Door knocks in 3 types: polite, heavy, slow
- A thinner, closer knock on a hollow closet door
- Floor creak, doorknob jiggle, deadbolt click, chain lock rattle
- Fridge hum and fridge door opening
- A generic phone buzz, plus an original "delivery app" ding
- Footsteps on a wood floor
- Low drone, heartbeat, a riser (rising whoosh)
- A stinger (orchestral hit or "braam") and a sub boom
- Comedy hits: a generic pop or bonk and a short record-scratch. Make or license your own. Don't rip copyrighted meme audio.

### 4.3 Music bed, ducking and the AI clips' audio

**Music bed:** one dark ambient pad or pulse per episode, with no melody competing with the voice.
- **Cut the music completely** for the silence beat before the cliffhanger knock.
- Hit the stinger on the freeze-frame.

**Approximate levels (unverified, check):**
- **Narration:** the loudest steady element, peaking around −6 to −3 dB on CapCut's meter.
- **Music:** about 18-24 dB under the narration.
- **Knocks and stingers:** loud, peaking around −3 dB.
- **Final mix:** aim for about −14 LUFS with a true peak of −1 dBTP if your tool shows LUFS. That is a common streaming normalization target.

**Ducking:** use CapCut's ducking option if your version has one (unverified, check). Otherwise keyframe the music volume 8-12 dB down while the narrator talks and back up in the gaps.

**AI clip audio:** mute it by default. Select all the video clips and set Volume to 0.
- **Keep** an AI clip's audio only when it gave you a useful, well-synced sound effect, like a knock that lands on the knuckle hit. In that case, detach the audio and treat it as a separate SFX layer.
- **Never keep** AI-generated voices or dialogue.

---

## 5. Editing in CapCut (free)

**Project setup:** 9:16 ratio, 1080×1920, 30 fps.

**Track order:**

| Track | Contents |
|---|---|
| V1 | Clips |
| V2 | Overlays: fridge-note text, red flash, CTA card |
| Text | Captions |
| A1 | Narration |
| A2 | SFX |
| A3 | Music |

1. **Lay the narration on A1 first.** Everything gets cut to the voice. Add a marker at the start of each sentence.
2. **Cut rhythm: a new visual every 2-3 seconds,** which is roughly every 6-10 spoken words.
   - Use hard cuts only. The one exception is a cut to black for an implied grab.
   - Never hold a shot longer than 4 s, except the deliberate silence beat.
3. **Punch-in zooms:**
   - *Slow creep:* keyframe Scale from 100% to 110-115% across a shot to build tension.
   - *Snap punch:* jump straight from 100% to 125-135% on a key word.
   - Stay under about 140% on 720p footage. Upscale in Flow first.
4. **Camera shake on knocks:**
   - In Effects, search "shake". Apply 6-10 frames of shake starting exactly on the knock sound's first hit.
   - Add a quick 100%→103% scale bump.
   - Give each knock its own shake.
5. **Silence beat:** cut the music, keep a faint room tone and hold a nearly still shot for 1-1.5 s before the reveal.
6. **Cliffhanger freeze-frame with a red flash:**
   - Freeze the last frame (right-click > Freeze frame; the exact label may vary, unverified, check).
   - On the same frame, add a red overlay at 50-70% opacity for 2-4 frames, then let it settle to a 15-20% red tint plus a vignette.
   - Scale it from 100% to 120% quickly.
   - Hit the stinger and the sub boom on the same frame.
7. **CTA end card (the last 4-5 s):**
   - Keep the frozen frame, darken it (Brightness −30 to −50) and blur it slightly.
   - Pop in **"1K LIKES = PART 2"** in the center with a scale bounce. It should be the biggest text in the video: white with a black stroke, and "1K" in yellow.
   - Add a small generic pulsing heart icon. No platform logos.
   - The narrator reads the CTA line.
   - End on a clean cut so the loop back to the hook feels seamless. A hook that still makes sense right after the CTA earns rewatches.
8. **Roommate gags:** a snap zoom, a comedy sound hit, a 1-2 word caption, and a reaction shot of about 0.5 s.
9. **Matching color:**
   - Apply the same adjustment to every clip: contrast +10, saturation −10, slightly cool shadows.
   - Light film grain helps hide AI artifacts (optional).
10. **Reuse your setup.** Duplicate the finished project as the template for the next episode, so you keep the CTA card, caption style and color settings.
11. **Before you export, watch the video full screen on your phone.** Check the hook timing, that captions stay clear of the platform buttons, and the CTA.

---

## 6. Captions

### 6.1 Style spec (for a 1080×1920 frame)

| Setting | Value |
|---|---|
| Font | **Montserrat ExtraBold or Black** (free from Google Fonts; install it so CapCut desktop can use it, unverified, check) or CapCut's boldest built-in sans-serif. **ALL CAPS** |
| Size | Capital letters about **90-110 px** tall. A 2-word chunk should fill about 55-75% of the frame width. CapCut's size number isn't in pixels, so set it by eye |
| Fill | White `#FFFFFF` |
| Stroke | Black `#000000`, about **8-12 px** (CapCut's "thick" stroke) |
| Shadow | Black at 50% opacity, offset 4-6 px |
| Highlight colors | Key word: **yellow `#FFE600`**. Danger words (door, knock, three, inside, closet): **red `#FF2E2E`**. Roommate and food jokes: **green `#3DFF6E`**. **No more than 2 colors on screen at once** |
| Chunks | **1-3 words, no more than 14 characters, on a single line.** Break at natural phrase boundaries and never split a name |
| Timing | Appear on the first frame of the chunk's first word. Stay up until the next chunk, with no gaps while the narrator is talking. During silence beats show nothing, or a sound word ("KNOCK") in red, bigger, with a little shake |
| Animation | Pop in: scale 80% → 105% → 100% over about 4 frames. No slow fades and no typewriter effect |
| Position | Centered horizontally, **maximum width 760 px**. Center the text vertically at **y ≈ 1150-1250 px** (about 60-65% of the way down): below the characters' faces and above the platform UI |
| Word highlight | If your CapCut version has a "Highlight" or "Karaoke" caption template, use it to color the spoken word. Otherwise color the 1 key word in each chunk by hand (sources disagree on whether the feature exists, unverified, check) |

### 6.2 Safe zones (1080×1920)

These are third-party measurements, not official specs (unverified, check: [Reap](https://reap.video/blog/short-form-video-safe-zones), [Adaptly](https://adaptlypost.com/blog/social-media-safe-zones-2026-complete-guide)).

| Platform | Keep text out of |
|---|---|
| TikTok | The bottom **~480 px** (caption, username, sound), the right **~140-164 px** (buttons) and the top **~120-160 px** |
| YouTube Shorts | The bottom **~300-400 px** (channel, subscribe, title), the right **~96-120 px** and the top **~120 px** |
| **Use for both** | Keep everything inside **x = 80-920 px, y = 160-1420 px**. Keep the CTA card text between y = 700 and 1300 |

### 6.3 Auto-caption workflow

**Option A: CapCut auto captions.** Go to Captions > Auto captions.
- Recent sources say this may need **CapCut Pro** depending on your version and region. Look for a Pro badge (unverified, check: [CapCut help](https://www.capcut.com/help/capcut-pro-prompt-standard-user)).
- Mute the music and SFX tracks before generating, so it only listens to the narration.
- Then apply your style and split the captions into 1-3 word chunks.

**Option B: free workaround through YouTube auto-sync.**
1. Upload a draft with the narration to YouTube as **Unlisted**.
2. Go to Subtitles > Add > **Auto-sync** and paste your script. The timings are set automatically within a few minutes (verified 2026-11-29, [YouTube Help](https://support.google.com/youtube/answer/2734796?hl=en)).
3. Download the caption file as .srt.
4. Import it into CapCut. Whether CapCut's caption import is free: unverified, check.
5. Split it into 1-3 word chunks.

**Option C: by hand.** About 70-90 chunks for a 170-word script. Takes about 45 minutes.

### 6.4 Fixing words the captions get wrong

Your script is the source of truth. Proofread the captions against it word by word.
- **Usual problem spots:**
  - Invented names
  - Numbers
  - "A.M."
  - Sound-alike pairs: knock/not, door/dour, rule/real, closet/close it
- **Captions may differ from the TTS text on purpose.** The TTS file says "three A.M." but the caption shows "3 AM", because digits read faster on screen.
- **Fix names everywhere in one pass** with find-and-replace in the caption editor (exists in CapCut: unverified, check).

### 6.5 YouTube transcript

After publishing each Short, go to YouTube Studio > Subtitles > English > **Auto-sync**. Paste the exact narration text, including the CTA, as plain text and save (verified 2026-11-29). This gives accurate closed captions and helps the video show up in search. Your burned-in captions stay in the video as well.

---

## 7. Export settings (TikTok and Shorts)

**CapCut export settings**

| Setting | Value |
|---|---|
| Resolution | **1080p (1080×1920)** |
| Frame rate | **30 fps** |
| Codec | **H.264** |
| Format | **MP4** |
| Bit rate | "Higher" or a custom **12-16 Mbps**. YouTube recommends about 8 Mbps for 1080p at 24-30 fps and 12 Mbps at 48-60 fps, and going higher is fine (verified 2026-11-29, [YouTube encoding](https://support.google.com/youtube/answer/1722171?hl=en)) |
| Audio | **AAC, 48 kHz, stereo** (YouTube spec, verified 2026-11-29), 320 kbps if offered |
| HDR / Smart HDR | **Off** (standard SDR) |

**Other export rules**
- Don't export 4K from 720p AI clips. Upscale the clips in Flow first: 1080p is free for 1-10 s clips on paid plans (verified 2026-11-29).
- **Keep two files:** `DOTD_E01_SHORTS.mp4` (50-60 s) and `DOTD_E01_TIKTOK.mp4` (the same file, or the optional 61-65 s cut, see section 9).
- **Never upload a video you downloaded from TikTok to YouTube.** It carries a TikTok watermark. Always upload from your CapCut export.
- YouTube treats vertical uploads of 3 minutes or less as Shorts (verified 2026-11-29).
- On TikTok, turn on HD upload if the setting appears (unverified, check).

---

## 8. Posting

### 8.1 AI-content disclosure

**TikTok: turn ON the "AI-generated content" setting** before you post.
- TikTok requires a label on AI content that shows realistic scenes or people. Your blocky animation isn't realistic, but turning it on is honest, and TikTok says the setting alone won't demote or restrict a video (verified 2026-11-29, [TikTok AIGC policy](https://www.tiktok.com/safety/en/policies-and-engagement/supporting-responsible-transparent-ai-generated-content)).
- TikTok can also detect C2PA "Content Credentials" metadata in AI-made files and label them automatically (verified 2026-11-29, [TikTok newsroom](https://newsroom.tiktok.com/en-us/partnering-with-our-industry-to-advance-ai-transparency-and-literacy)).

**YouTube: the "Altered or synthetic content" question is for realistic content.** Content that is clearly unrealistic or animated is exempt (verified 2026-11-29, [YouTube Help](https://support.google.com/youtube/answer/14328491?hl=en)).
- Toy-figure animation is clearly unrealistic, so the policy allows you to answer **No**.
- Answer **Yes** if you ever make realistic-looking shots or clone a real person's voice. YouTube specifically lists using a synthetic version of a real person's voice to narrate as something you must disclose.
- Either way, add this line to the description: *"Original animated story made with AI video tools and an AI narrator. Original characters."*

### 8.2 Titles, hashtags and the cover

- **Title formula:** [rule or threat] + (Part N), under about 50 characters. For example: "Never Answer the 3 AM Knock (Part 1)". Put the series name in the description and as the first hashtag.
- **Hashtags: 3-5 in total.** Your series tag, `#dontopenthedoor`, plus 2-3 broad ones such as `#horrorstory`, `#scarystory`, `#animation`, `#storytime`.
- **About using "Roblox" in titles or tags:** the video isn't Roblox gameplay, and this is a judgment call.
  - YouTube's spam policy covers misleading metadata (unverified that it applies here, check).
  - Roblox's FAQ asks channels that use its name to say they're not affiliated (verified 2026-11-29, 2022 FAQ).
  - The safest choice is to leave it out. If you do use it, add *"Not affiliated with Roblox."* to the description.
- **Cover:** the scariest frame (for example the shadow under the door) plus "PART 1" added in CapCut, inside the safe zone.

### 8.3 Posting cadence

- **Consistency beats volume.**
- **Start with 2-3 episodes a week.** That is what the AI Pro credits support. Move up to 4-5 a week once you buy extra credits. Sources disagree on how often to post: some say 1-3 a day, others 3-5 a week (unverified, check).
- **Post to TikTok and Shorts on the same day,** in a consistent evening time slot (best time unverified, check).
- **Reply to comments during the first hour.**
- **Make Part 2 while Part 1 is being tested by viewers.**

### 8.4 Pinned comment template

> PART 2 drops at 1K likes (or Friday, whichever comes first). Which rule do you think he breaks next?

### 8.5 Like-goal strategy (honest version)

**Where the rules draw the line:**
- **Asking for likes is allowed on YouTube.** Offering rewards in exchange for likes counts as "engagement manipulation" (verified 2026-11-29, [YouTube Spam policy](https://support.google.com/youtube/answer/2801973?hl=en), [Fake engagement policy](https://support.google.com/youtube/answer/3399767?hl=en)).
- **TikTok makes content ineligible for the For You feed** if it uses "like-for-like" promises or "other false incentives" for engagement (verified 2026-11-29 from TikTok's 2024 guidelines text, [FYF standards](https://www.tiktok.com/community-guidelines/en/fyf-standards)).
- A like goal for the next part sits in a gray zone. Keep it **real, reachable and deadline-backed**, so it is never a false promise.

**How to run it:**
1. **Have Part 2 drafted before you post Part 1.** Only promise what you will actually deliver.
2. **Pick a goal you can reach.** Aim for about **3-5% of the views you realistically expect** (like rates vary, unverified, check).
   - A brand-new channel often gets a few hundred to a few thousand views per video, so 1K likes may take weeks.
   - The 1K default is fine once you're growing. For the first episodes, consider 100, 250 or 500, and raise the number over time. Change the overlay each episode.
3. **Always add a deadline** ("or Friday") so the story is never held hostage.
4. **If the goal is hit:** post Part 2 within 24 hours and say so: "You hit 1K. Here's Part 2."
5. **If it isn't hit by the deadline:** post anyway, with something like "We didn't hit 1K, but you waited long enough."
6. **Never** claim a goal was hit when it wasn't, buy likes or use bots, or do "like for like".
7. **TikTok and YouTube count likes separately.** Pick a rule, such as "either platform counts", and state it in the pinned comment.

---

## 9. Money

### 9.1 TikTok Creator Rewards Program (verified 2026-11-29)

Sources: [TikTok Support](https://support.tiktok.com/en/business-and-creator/creator-rewards-program/creator-rewards-program), [Creator Academy](https://www.tiktok.com/creator-academy/article/creator-rewards-program), [US terms](https://www.tiktok.com/legal/page/global/creator-rewards-program-us/en).

**Requirements to join**
- 18 or older (19 in South Korea)
- A personal account (not a business account), in a country where the program runs, in good standing
- **10,000 followers** and **100,000 video views in the last 30 days**

**Which videos earn**
- **The video must be at least 1 minute long.**
- It must be original and high quality. Duets, Stitches, ads, slideshows, split-screens and "minimal original input" don't qualify.
- A video starts earning after **1,000 qualified For You feed views**. A qualified view is unique, unpaid, watched for 5 seconds or more, and not marked "not interested".

**Payouts and pay rate**
- You can redeem on the 15th of each month once you reach $50.
- Reported pay is **$0.40-1.00 per 1,000 qualified views** (unverified, check).

**AI content:** I found no official Creator Rewards rule that bans AI-made videos.
- Some creators report AI videos being flagged as "unoriginal" (unverified, check).
- A *separate* TikTok program, the Creator Growth Challenge, explicitly treats AI-generated content as not original (verified 2026-11-29, [terms](https://www.tiktok.com/legal/page/global/tiktok-creator-follower-challenge-program-terms-conditions/en)).
- Treat this as a real risk. Your protection is clearly original writing, characters and editing.

### 9.2 YouTube Partner Program (verified 2026-11-29)

Sources: [YPP eligibility](https://support.google.com/youtube/answer/72851?hl=en), [YPP changes](https://support.google.com/youtube/answer/12843009?hl=en), [YouTube blog](https://blog.youtube/news-and-events/youtube-partner-program-updates-2027-new-opportunities-earn/).

**Joining now (until Jan 31, 2027):**
- **1,000 subscribers**, plus either **10M Shorts views in 90 days** or 4,000 watch hours in 12 months. This tier includes the Shorts ad revenue share.

**Lower tier (fan funding and Shopping, no Shorts ad revenue):**
- 500 subscribers, plus 3 public uploads in the last 90 days, plus either 3M Shorts views in 90 days or 3,000 watch hours.

**New applicants from February 1, 2027:**
- **1,000 subscribers**, plus either **20M qualified Shorts views in 90 days** or **8,000 watch hours in 365 days**.
- From the same date, every channel needs **10M qualified Shorts views per 90 days** to keep earning from the Shorts Creator Pool.
- Current members must accept the updated terms by Jan 31, 2027.

**What this means for you:** a new channel almost certainly won't reach 10M Shorts views before February 1, 2027, so plan for the 20M bar.
- Another route later is posting long-form compilations of your own episodes ("Episodes 1-10") to build watch hours. I could not confirm that compilations of your own Shorts count without problems (unverified, check).
- AdSense requires you to be 18 or older, or to use a parent or guardian's account (unverified, check).

### 9.3 YouTube "inauthentic content" (mass-produced or repetitive) (verified 2026-11-29)

In July 2025 YouTube renamed its "repetitious content" policy to "inauthentic content". Channels that use AI can still monetize. What gets demonetized or treated as spam is templated, near-identical, mass-produced uploads ([monetization policies](https://support.google.com/youtube/answer/1311392?hl=en), [July 2025 update](https://support.google.com/youtube/blog/356734251)).

**Do:**
- Write a new plot and a new rule for every episode.
- Generate fresh shots for every episode, and write the scripts yourself.
- Vary the structure within the format: a different cold-open angle, a new joke, a new reveal type.
- Keep your project files as proof of your creative work in case you ever need to appeal.

**Don't:**
- Repost an episode with small changes.
- Mass-generate many videos a day.
- Reuse the same clips across many uploads. A single recurring establishing shot is fine.
- Use the same AI images and music behind interchangeable scripts. That is YouTube's own spam-policy example.

### 9.4 Music licensing

- **YouTube Shorts longer than 1 minute with any active copyright claim are blocked worldwide.** Royalty-free YouTube Audio Library tracks won't be claimed (verified 2026-11-29, [YouTube Help](https://support.google.com/youtube/answer/15424877?hl=en)). Staying at 50-60 s also keeps you under that line.
- **Trending TikTok sounds** are licensed for use inside TikTok. They don't carry over to YouTube, and business accounts must use TikTok's **Commercial Music Library** (verified 2026-11-29, [TikTok CML](https://ads.tiktok.com/help/article/commercial-music-library?lang=en)).
- **Keep both master files free of copyrighted music.** If you want a trending sound on TikTok, add it inside the TikTok app at very low volume, on the TikTok post only. How this affects Creator Rewards is unverified; skipping it is safest.

### 9.5 The 50-60 s choice and TikTok Creator Rewards

**Your choice: 50-60 s on both platforms.** It maximizes watch-through and rewatches, and keeps YouTube Shorts under the 1-minute "claim = blocked" line.

**What it costs:** TikTok Creator Rewards pays **$0** on videos under 1 minute. But you can't join Creator Rewards until you reach 10k followers and 100k views in 30 days anyway, so **staying at 50-60 s costs you nothing until then.**

**Optional, for later (this doesn't change your format):** when you get close to 10k TikTok followers, make a **TikTok-only "extended cut" of 61-65 s**.
- Add the extra 3-6 seconds *inside* the story: a longer silence before the closet knock, one more roommate gag, or a slower freeze-frame.
- Keep the hook and the CTA exactly the same.
- YouTube keeps the 50-60 s cut.
- Creator Rewards only counts views of 5 seconds or more, so the first 5 seconds of hook literally pay.

---

## Sources (checked 2026-11-29)

**AI video**
- OpenAI, Sora discontinuation: https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation
- Google Flow credits: https://support.google.com/flow/answer/16526234?hl=en
- Google Flow models and features: https://support.google.com/flow/answer/16352836?hl=en
- Google Flow scene and reference editing: https://support.google.com/flow/answer/16935718?hl=en&co=GENIE.Platform%3DDesktop
- Gemini Omni 1.2 Flash announcement: https://blog.google/innovation-and-ai/technology/developers-tools/introducing-gemini-omni-1-2-flash/
- Gemini API, Omni: https://ai.google.dev/gemini-api/docs/omni
- Gemini API, Veo: https://ai.google.dev/gemini-api/docs/veo
- Google Cloud, Veo 3.1: https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate
- Google AI plans: https://one.google.com/about/google-ai-plans/
- Kling 4.0 release note: https://kling.ai/release-note/release-notes/Kling_4
- Kling API pricing: https://kling.ai/dev/pricing
- Kling membership plans: https://kling.ai/app/membership/membership-plan
- Dreamina, Seedance 2.5: https://dreamina.capcut.com/resource/seedance-2-5-launch
- Artificial Analysis video leaderboard: https://artificialanalysis.ai/video/leaderboard/text-to-video

**Voice and sound**
- ElevenLabs pricing: https://elevenlabs.io/pricing
- ElevenLabs TTS guide: https://elevenlabs.io/docs/eleven-creative/playground/text-to-speech
- ElevenLabs Default voices: https://elevenlabs.io/docs/help-center/product/voice-customization/my-voices/what-are-default-voices
- ElevenLabs popular voices: https://help.elevenlabs.io/hc/en-us/articles/19012226601233-What-voices-are-popular-on-TikTok-YouTube-and-social-media
- Freesound FAQ: https://freesound.org/help/faq/
- Pixabay FAQ: https://pixabay.com/service/faq/

**TikTok**
- Creator Rewards (Support): https://support.tiktok.com/en/business-and-creator/creator-rewards-program/creator-rewards-program
- Creator Rewards (US terms): https://www.tiktok.com/legal/page/global/creator-rewards-program-us/en
- AI-generated content policy: https://www.tiktok.com/safety/en/policies-and-engagement/supporting-responsible-transparent-ai-generated-content
- For You feed eligibility standards: https://www.tiktok.com/community-guidelines/en/fyf-standards
- Commercial Music Library: https://ads.tiktok.com/help/article/commercial-music-library?lang=en

**YouTube**
- YPP overview and eligibility: https://support.google.com/youtube/answer/72851?hl=en
- YPP changes: https://support.google.com/youtube/answer/12843009?hl=en
- Monetization policies: https://support.google.com/youtube/answer/1311392?hl=en
- Spam policy: https://support.google.com/youtube/answer/2801973?hl=en
- Fake engagement policy: https://support.google.com/youtube/answer/3399767?hl=en
- AI disclosure: https://support.google.com/youtube/answer/14328491?hl=en
- Three-minute Shorts: https://support.google.com/youtube/answer/15424877?hl=en
- Subtitles and auto-sync: https://support.google.com/youtube/answer/2734796?hl=en
- Recommended upload encoding: https://support.google.com/youtube/answer/1722171?hl=en

**Roblox**
- Name and Logo Guidelines: https://en.help.roblox.com/hc/en-us/articles/115001708126-Roblox-Name-and-Logo-Community-Usage-Guidelines
