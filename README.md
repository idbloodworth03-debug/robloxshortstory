# Roblox-style short stories

Horror-comedy short-form stories with blocky, Roblox-style characters for TikTok and YouTube Shorts. Each episode is 50-60 seconds. The footage is AI-generated, the narrator is a sped-up AI text-to-speech voice, and the captions are word-by-word. Every episode ends on a cliffhanger with a like goal for the next part.

## Current series: Don't Open The Door

Every night at 3 AM something knocks on the door, using the voice of someone you know. The last tenant left rules on the fridge, then vanished. Your roommate keeps answering, because he thinks it's his food order.

| File | What it's for |
|---|---|
| [`series/dont-open-the-door/SERIES_BIBLE.md`](series/dont-open-the-door/SERIES_BIBLE.md) | The whole show: characters, the monster's rules, the fridge rules, the apartment, the visual "locks", running gags, the Season 1 arc and the like-goal strategy. |
| [`series/dont-open-the-door/ep01/SCRIPT.md`](series/dont-open-the-door/ep01/SCRIPT.md) | Episode 1, second by second: narration, on-screen text, which shot goes where, sound effects and edit notes. |
| [`series/dont-open-the-door/ep01/narration.txt`](series/dont-open-the-door/ep01/narration.txt) | Every spoken line in timeline order, with no voice tags. Paste it into YouTube Auto-sync; for the TTS, use the per-voice lists in `SCRIPT.md` section 1. |
| [`series/dont-open-the-door/ep01/SHOTS.md`](series/dont-open-the-door/ep01/SHOTS.md) | Copy-paste AI prompts: reference images first, then one start frame and one video prompt per shot. |
| [`series/dont-open-the-door/ep01/captions.srt`](series/dont-open-the-door/ep01/captions.srt) | Backup captions. CapCut auto-captions on your real audio sync better. |
| [`series/dont-open-the-door/ep01/POST.md`](series/dont-open-the-door/ep01/POST.md) | Upload kit: TikTok caption, YouTube title and description, hashtags, pinned comment, cover frame, checklist. |
| [`production/PRODUCTION_GUIDE.md`](production/PRODUCTION_GUIDE.md) | How to make an episode end to end: AI video tool and settings, TTS voice and speed, sound, CapCut editing, captions, export, posting, and the monetization rules. |
| [`production/locks.txt`](production/locks.txt) | The exact character, set and style descriptions to paste into every AI prompt so the characters stay consistent. |

## Making Episode 1 (short version)

1. Read `production/PRODUCTION_GUIDE.md` sections 1-3 once.
2. Generate the reference images in `SHOTS.md`. They become canon, so get them right before anything else.
3. For each shot in `SHOTS.md`, make the start frame, then the video clip. Generate 2-3 takes per shot and keep the best one.
4. Generate each voice's lines as separate clips from the per-voice lists in `SCRIPT.md` section 1, with the voice and speed settings there (narration.txt mixes all five voices with no tags; paste it only into YouTube Auto-sync).
5. Edit in CapCut following the timeline in `SCRIPT.md`. Add auto-captions styled as in the guide, section 6.
6. Post using `POST.md`. Have Part 2 written before Part 1 goes up.

## For the next episodes (technical)

Episode files are generated from one source, so the timing, captions and prompts never drift apart:

```bash
python3 series/dont-open-the-door/ep01/src/build.py
```

```bash
python3 tools/make_captions.py series/dont-open-the-door/ep01/beats.json
```

`ep01/src/data.py` holds the beats, shots and locks. `build.py` turns it into `beats.json`, `SCRIPT.md`, `SHOTS.md`, the bible and `production/locks.txt`. `tools/make_captions.py` then writes `narration.txt` and `captions.srt` and checks the timing: 50-60 s, 150-180 spoken words, about 3.3 words per second. For a new episode, copy `ep01/src` to `ep02/src` and edit `data.py`.
