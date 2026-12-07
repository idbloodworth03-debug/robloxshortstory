# How the house rules were split

The creator's house rules (`docs/house-rules-horror.md`, 936 lines, never edited) are split in two:

- **`docs/core-rules.md`**: what every video in every niche meets (the look, figures, sets, lighting technique, render, camera, acting, voices, sound, captions, overlays, export, QA, thumbnail and upload technique).
- **`formats/horror-comedy/rules.md`**: what only horror-comedy needs (the creator's Part-2-on direction, the formula, the series bible, the story rules, the night mood, the freeze, the music moods, the horror palette, the role colours).

`python3 docs/check_rules_split.py` proves nothing was lost: every non-empty source line (not a `=====` separator) is in one of the two files word for word (whitespace, heading marks and list numbers ignored), or is listed below under "Split lines" with each part found in its file. Run it after any edit to either file.

Numbers live in `engine/core.config.ts` (core) and `formats/horror-comedy/format.config.ts` (format). Their comments name the rule (`// F6`).

## Section map

| Source section (source lines) | Goes to | Heading there |
|---|---|---|
| Title (1) | format | the file title |
| ROLE (4-8) | core (line 6 split) | ROLE |
| MY DIRECTION FROM PART 2 ON (11-17) | format | MY DIRECTION FROM PART 2 ON |
| THE FORMULA (20-28) | format | THE FORMULA |
| PLACEHOLDERS (31-46) | core | PLACEHOLDERS |
| RULE #1: THE SCRIPT IS LAW (49-56) | core | RULE #1: THE SCRIPT IS LAW |
| SETUP (59-77) | core | SETUP |
| ORDER OF WORK (80-110) | core | ORDER OF WORK |
| PART S: THE SERIES BIBLE (113-141) | format, except line 132 (one source data file) -> core | format: PART S; core: ORDER OF WORK, "One source file" |
| A0 The engine (146-149) | format | PART A / A0 |
| A1 Format and pacing (151-165) | format; line 152's general half also -> core | format: A1; core: STORY: WHAT EVERY FORMAT SHARES |
| A2 Beat map (167-186) | format | A2 |
| A3 The first 3 seconds (188-196) | format | A3 |
| A4 The narrator's voice (198-212) | format | A4 |
| A5 The cast formula (214-231) | format | A5 |
| A6 The threat (233-250) | format | A6 |
| A7 Comedy (252-278) | format; line 269 split | format: A7; core: STORY / Originality and safety |
| A8 Plants and payoffs (280-290) | format | A8 |
| A9 Originality and safety (292-300) | core: 293, 298 (rewritten), 299-300 general parts; format: 294-297, 299-300 horror parts | core: STORY / Originality and safety; format: A9 (horror parts) |
| A10 Cliffhanger and CTA (302-315) | format | A10 |
| B1 The look in one paragraph (320-322) | core; palette and mood sentences -> format | core: B1; format: THE LOOK: THE BLUE-BLACK NIGHT |
| B2 Render pipeline (324-353) | core | B2 |
| B3 The figures (355-375) | core; 374 (role colours) -> format | core: B3; format: THE LOOK, "B3, the cast's colours" |
| B4 Faces and identity locks (377-396) | core; 389 (friend one decal, threat none) -> format | core: B4; format: THE LOOK, "B4, the cast's decals" |
| B5 The set (398-412) | core | B5 |
| B6 Lighting (414-438) | core: 415, 431 (no void), 433-438 (light life, spill, dust); format: 416-430, 431 (fill values), 432 (the night rig values) | core: B6. Lighting; format: B6. Lighting: blue-black night |
| C1 Camera (443-460) | core | C1 |
| C2 Shot grammar (462-480) | core; 466-471 (opening sequence) -> format | core: C2; format: CAMERA, SHOTS AND ACTING |
| C3 Acting (482-505) | core; line 489 split | core: C3; format: CAMERA, SHOTS AND ACTING |
| C4 Impacts and the [TELL] (507-522) | core: 508-515, 521-522; format: 516-520 | core: C4. Impacts; format: C4. The [TELL] |
| C5 The freeze and the end card (524-534) | format | C5 |
| D1 Voices (539-549) | core: 540, 547-549; format: 541-546 (friend and threat voices) | core: D1; format: VOICES |
| D2 Speed and text (551-572) | core; 555 (never speed up the threat) -> format | core: D2; format: VOICES |
| D3 Cleaning and placing lines (574-602) | core | D3 |
| E1 Music (607-629) | core: 608, 616-623, 629; format: 609-615 (moods), 624-628 (drop-outs, the scare silence, the stinger) | core: E1; format: E1. Music: the moods |
| E2 Sound effects (631-669) | core; format: 646-647 (biggest scare, signature hits), 660 (threat signature files), 663-666 (heartbeat) | core: E2; format: E2. The horror sound palette |
| E3 Mix and master (671-678) | core | E3 |
| F1 Safe zones, F2 Caption look (683-696) | core | F1, F2 |
| F3 Chunks and colours (698-711) | core; 707-709 (friend and threat colours) -> format | core: F3; format: CAPTIONS: ROLE COLOURS |
| F4 Caption timing, F5 Sound captions, F6 Overlays (713-765) | core | F4, F5, F6 |
| PART G: EXPORT (768-775) | core | PART G |
| H1 Automated checks, H3 Self-check (780-802, 823-836) | core | H1, H3 |
| H2 Picture review (804-821) | core; 815 (friend decal search) -> format | core: H2; format: QA ADDITIONS |
| PART I: THUMBNAIL AND COVER (839-875) | core; 853 (hook colours) -> format | core: PART I; format: THUMBNAIL HOOK STYLE |
| PART J: UPLOAD TEXT AND HONESTY (878-907) | core; format: 879 (title patterns), 881-882 (genre and story lines), 887 (genre tags), 903 (reads as horror) | core: PART J; format: UPLOAD TEXT |
| NEVER DO THESE (910-925) | core; 917-918 (threat, friend) -> format; 920 rewritten | core: NEVER DO THESE; format: NEVER DO THESE (horror-comedy) |
| MY INPUT (928-936) | core | MY INPUT |

## Split lines

Each line below mixed general and horror content, or had to be reworded for a hard rule. The parts in backticks are what each file holds (the checker finds each one in its file). "—" means that file holds nothing of the line.

| Line | Source starts with | Core part(s) (`docs/core-rules.md`) | Format part(s) (`formats/horror-comedy/rules.md`) | Why |
|---|---|---|---|---|
| 6 | "You are the writer, director, 3D animator" | `You are the writer, director, 3D animator, editor and sound engineer for my vertical shorts for YouTube Shorts and TikTok, in the niche the format names.` `The characters are blocky toy figures inspired by a well-known game platform's avatars` `You make everything yourself on this computer with free tools: three.js 3D animation, offline Kokoro text-to-speech and ffmpeg. You spend no money.` | `vertical horror-comedy shorts for YouTube Shorts and TikTok` | The niche moves to the format. The platform's name is a banned brand word (hard rule: never written in engine files), so it is described instead. |
| 152 | "1080x1920, 30 fps, 56–59 s long" | `1080x1920, 30 fps. One master file serves both platforms.` | `1080x1920, 30 fps, 56–59 s long (hard limits 50–60 s). One master file serves both platforms.` | The size, rate and one master are general; the runtime is horror pacing (A1, replaced by the direction). |
| 269 | "No dated memes" | `No dated memes ("Ohio", "skibidi", "rizz", "gyatt"), no slurs, nothing sexual, no punching down.` | `The humans are funny; the threat never is.` | The content rule holds in every niche; the threat sentence is horror. |
| 298 | "Never use the words" | `Never use the four banned brand words` `on screen, in prompts or in upload text` | — | Same rule; the four words are not repeated in engine files (hard rule). The source keeps the exact list. |
| 299 | "Show no real brands" | `Show no real brands: invent names, and check that an invented name isn't taken.` | `Use no sacred or cultural terms for the threat (for example "skinwalker").` | Brands are general; the threat's naming is horror. |
| 300 | "Every episode gets a new plot" | `Never reuse clips across episodes.` | `Every episode gets a new plot, a new rule and fresh shots.` | "A new rule" is the horror engine (A0); never reusing clips is general. |
| 322 | "Stylized 3D animation of blocky toy-figure characters" | `Stylized 3D animation of blocky toy-figure characters, like a polished indie video-game cutscene.` `Smooth glossy plastic surfaces with softly rounded edges, chunky low-poly shapes, smooth plastic, not voxel. Saturated base colors on the characters against [the format's palette].` `Clean CG game-engine render, cinematic lighting from one strong light source, shallow depth of field, slight film grain. Vertical 9:16 framing. Every surface, screen and prop is blank and unlabeled, and the image is clean. The only characters are smooth plastic toy figures. The mood is [the format's mood], clean and family-safe.` | `Saturated base colors on the characters against a muted palette of deep blue-black shadows, warm orange practical light and cold blue phone glow.` `The mood is spooky, clean and family-safe.` | The figure style is fixed in every niche; the night palette and "spooky" are the horror mood. |
| 414 | "B6. Lighting (blue-black night" | `B6. Lighting` `three.js physical units` | `blue-black night, warm practicals, cold phone glow` | Technique vs. the night mood. |
| 431 | "Never a pure-black void" | `Never a pure-black void` | `add a cold night fill (RectAreaLight #5a6c9e at 0.7–3.5) and a cold rim (#8aa8e8 at 10–22) on the hero's hair and shoulders` | The rule is general; the cold night values are the horror rig. |
| 489 | "Blinks last 3–4 frames" | `Blinks last 3–4 frames, at most about once a shot, and never on a sync frame.` | `The friend never blinks.` | The friend's locked face is a horror-comedy role rule. |
| 507 | "C4. Impacts and the [TELL]" | `C4. Impacts` | `C4. The [TELL]` | Impacts are general; the [TELL] reveal is horror. |
| 853 | "A 2–3 word hook in Inter Black ALL CAPS" | `A 2–3 word hook in Inter Black ALL CAPS` | `A 2–3 word hook in Inter Black ALL CAPS: line 1 red #FF2E2E at up to 1.18× the size of line 2, which is white.` | The hook typography is general; red over white is the horror hook style. |
| 879 | "YouTube title:" | `YouTube title: [the format's title pattern] + "(Part [N])", 60 characters or fewer.` | `YouTube title: [rule or threat] + "(Part [N])". Patterns: "Never [Do X] If [Threat Does Y] (Part [N])", "My [Friend] [Did The Forbidden Thing] (Part [N])".` | The length limit is general; the patterns are horror. |
| 887 | "Hashtags (5):" | `Hashtags (5): the series tag,` `then #storytime on TikTok or #shorts on YouTube. Never kids, family or toy tags.` | `#horrorstory #scarystory #animation` | The genre tags are horror's. |
| 903 | "Set the audience to" | `Set the audience to "not made for kids".` | `make the title and thumbnail read clearly as horror.` | The audience setting is general; reading as horror is the genre. |
| 920 | "Never put the words" | `Never put the four banned brand words` `on screen, in prompts or in upload text` | — | As line 298. |

Also reworded for a clean split (the full source line is still in one file word for word, so the checker does not need them listed): core's Part J description list shows `[the format's genre line]` and `[the format's story lines]` where the source has horror's two lines (881-882, in the format file); core's F3 adds one line pointing every other role to its format colour (707-709 are in the format file).
