# Don't Open The Door, Part 3 ("It Looks Back"): Upload Kit

**File:** `final/dont-open-the-door-ep03.mp4`, the master export: 1080x1920, 30 fps, H.264 with AAC 48 kHz stereo, 86.7 s (the approved story v3.1 cut, about 86 s by the creator's approval). This is the copy that passed the step 6 QA in `STEP6_CHECKLIST.md` (2601 frames, 93.13 MB, md5 0b8f758c…). It includes the three changes approved at the rough cut and your step 6 decisions on items 1 ("Tuck his elbow in") and 14 ("Move them clear"). Upload this same file to TikTok and to YouTube. Never upload a TikTok download anywhere: it carries a watermark.

**Like goal:** 1,000 likes for Part 4, with a deadline. The video says it out loud ("Hit one thousand likes for part four. Before Brody turns to his door.") and its end card says **1K LIKES = PART 4**. Replace **[DAY]** below (lowercase **[day]** in the TikTok captions) with the deadline, about 72 hours after you post: post Tuesday evening, deadline Friday. Likes on either platform count.

---

## 0. Gate: don't post until these are true

- [ ] **Part 4 is written before Part 3 posts** (at least the full narration and a beat outline), so the promise is real (Series Bible, section 12, rule 1; house rules, step 8).
- [ ] **The 1K goal still passes the bible's check** (section 12), using Part 2's real numbers from the better platform:
  - Part 2's likes at 48 hours x 1.25, rounded down to a tier (100 / 250 / 500 / 1K / 2.5K ...). If Part 2 missed its goal, keeping 1K is allowed (or drop one tier, to 500). If Part 2 hit 1K in under 24 hours, 2.5K is allowed.
  - Never above 2x Part 2's total likes. If Part 2 has fewer than 500 likes in total, 1K is not allowed.
  - If the check gives a different goal, the spoken CTA and the end card have to change before posting. `src/data.py` (CTA_ALTERNATES) has the matching lines for 500, 250 and 2.5K at the same timing (the 500 line keeps "Before Brody turns to his door."; the 250 and 2.5K lines end "Before Brody turns around." to keep the timing); re-voice that one line and re-export. Never post a video whose card disagrees with the caption, and never move the goal after posting.
- [ ] **You know Part 2's result** (did it reach its goal by its deadline?) and you picked the matching status line, **A** or **B**, in the TikTok caption and the YouTube description below. (If Part 2 went out with a goal other than 1K, put its real number in the status line.)
- [ ] The deadline **[DAY]** is filled in everywhere: the TikTok caption, the YouTube description and the pinned comment.
- [x] Done: the picture items 1 and 14 in `STEP6_CHECKLIST.md` are fixed with your decisions, and this file and the cover are the rebuilt ones. Item 1: Brody's right elbow is tucked in, so nothing of the monster touches him in S19 or the freeze (no 3D contact in any shot; his arm stays 0.326 units clear of its blazer). On screen, from S19c's turn (f2436) through the freeze, his tucked arm passes in front of the lower edge of its blazer (up to 42 px), a depth overlap of the kind you kept in S13 (`STEP6_CHECKLIST.md`, item 2); worth a look. Item 14: the top label, the tally and the clock are moved at least 12 px clear of its hand in every shot where they show; the label is off in S05b (no spot for it) and S13 (its one spot is the tally's). One thing to confirm: in S07 (the 1.6 s sprint) there was no clear spot at all, so the clock is off there too, not only the label and the tally (`STEP6_CHECKLIST.md`, item 14).
- [x] The cover matches the video. After item 1 it was re-rendered from the final `S19.js` (git blob cd0b66e4: the tucked elbow, and the lit fingertip of change 3) with the committed `lib/ep03-anim-g6.js` (e82426d3); the new plate is md5 c4637d1c… (section 4). His elbow is clear of the monster in 3D on the cover (on screen his tucked arm sits in front of the lower edge of its blazer, as at the video's freeze), his hands still cover his mouth, and the monster, its fingertips and the light are unchanged (the old and new plates differ only round his arm: at most 1 of 255 round the fingertips). The fingertip still reads lit as in the video (step-5 measure: its brightest 40% at luma 108 on the cover's raw render, 92 on the video's freeze frame). If the freeze shot changes again, re-render the cover first (the command is at the top of `thumbnail/make_thumbnail.py`).

---

## 1. TikTok

**Caption** (all lowercase, short). Start with the true status line, then pick one ending:

- Status line **A** (Part 2 hit its goal): `you hit 1k on part 2, so here's part 3. did brody open it?`
- Status line **B** (Part 2 didn't): `part 2 didn't hit 1k, but you deserve to know what was behind that door. here's part 3.`

Endings:

1. `he looked through its peephole. it looked back. part 4 at 1k likes or [day].`
2. `"brody. don't turn around." "why? what's behind me?" part 4 at 1k likes or [day].`
3. `light holds it. shadows don't. part 4 at 1k likes or [day].`

For example, with A and ending 1: `you hit 1k on part 2, so here's part 3. did brody open it? he looked through its peephole. it looked back. part 4 at 1k likes or [day].`

The deadline goes in the caption too, not only in the pinned comment, so the like goal is never an open-ended promise.

**Hashtags** (5): `#dontopenthedoor #horrorstory #scarystory #animation #storytime`

**Settings:**
- **AI-generated content: ON.** The voices are AI text-to-speech. TikTok says the label alone doesn't demote a video.
- Comments on. Duet and Stitch on.
- Add no trending sound. The master's music and sound effects were all made locally for this video, so keep it that way.

---

## 2. YouTube Shorts

**Title** (60 characters or fewer; pick one):

| Title | Characters |
|---|---|
| Never Look Through The Peephole. It Looks Back (Part 3) | 55 |
| Never Look Through The Peephole (Part 3) | 40 |
| Don't Turn Around. It's Right Behind Him (Part 3) | 49 |

The first one matches the series' title pattern (Part 1: "Never Answer If It Knocks 3 Times (Part 1)", Part 2: "Never Answer If You Hear Your Own Voice (Part 2)") and is rule 3 word for word, as the video's rule strip shows it. The third matches the cover's hook.

**About `#shorts`:** a vertical video of 3 minutes or less is treated as a Short automatically, so the tag is optional. If you use it, put it at the end of the description (as below). The first title with `#shorts` added is 63 characters, too long: if you want the tag in the title, use the second title, `Never Look Through The Peephole (Part 3) #shorts`, 48 characters.

**Description** (in this order: the audience line, the rule and who broke it, the like goal, the disclosure, the hashtags; Part 2's status line goes just before the goal):

```text
A horror-comedy for teens and up.

Rule three: never look through the peephole. It looks back.
My roommate Brody looked anyway. Now it knows his face.

[STATUS LINE: A or B below]
PART 4 drops at 1K likes or [DAY], whichever comes first.

Original animated story and characters, made with local 3D animation and AI text-to-speech voices. No AI image or video tools were used.

#dontopenthedoor #horrorstory #scarystory #animation #shorts
```

Status lines (use the true one; never round a number up):
- **A:** `Part 2 hit 1K likes. Thank you. Here's what happened at 5:59.`
- **B:** `Part 2 didn't reach 1K likes by its deadline, so here's Part 3 anyway, as promised.`

**Hashtags:** keep to the five in the description. YouTube shows the first three above the title.

**Settings:**
- **Altered or synthetic content: "No" is allowed.** The picture is clearly animated (blocky 3D figures, nothing photoreal), and every voice is a stock synthetic voice, not a copy of any real person's voice. The monster never speaks in Part 3, so there are no voice copies in it at all. Keep the description's disclosure line either way. Answer **Yes** if you ever use realistic-looking footage or a synthetic copy of a real person's voice.
- **Audience: "No, it's not made for kids."** Point every signal at teens, as for Parts 1 and 2: the title and thumbnail read as horror, the first description line is "A horror-comedy for teens and up.", and there are no kids, family or toy tags. If YouTube switches the audience to made-for-kids, comments and the pinned like-goal comment are disabled: request a review in YouTube Studio, don't re-upload.
- **Related video:** if your upload screen offers it, link Part 2 (it ends on the door Part 3 opens). Part 2 links back to Part 1.
- After publishing: YouTube Studio, then Subtitles, then English, then **Auto-sync**, and paste the full text of `narration.txt` (Part 3's 18 lines). This gives exact closed captions and helps search.

**Metadata rule:** no game-platform name, brand or franchise in the title, description, tags, comments or cover. The series is original: name only the series and its characters.

---

## 3. Pinned comment (post it on both platforms right after publishing)

```text
PART 4 drops at 1K likes or [DAY], whichever comes first. TikTok or YouTube, whichever gets there first counts.
In one second of dark, it switched doors... to Brody's. He didn't make a sound this time. Who gave it his face?
```

(The answer is in the video: Brody did, at 0:29-0:39, when he climbed up, looked through its peephole and "the black blinks". "It looked back. Now it knows his face." Let the comments say it.)

**Two replies to seed in the first hour** (as replies to your pinned comment, not extra pinned comments):
- Pause-bait: `Pause at 1:00, when Brody pops up with the battery. That's his bedroom door behind him. Wide open.` (At 1:00 the dark, open doorway of Brody's room is right behind him. At 1:08 that doorway is where the beam finds it. The video never points at the door, so the comments get to.)
- Rule logic: `If Brody turns, his shadow hits its hand, and in the dark it can move. If he stands still, the beam has to hold on TV-remote batteries. What should he do?` (The video leaves this open on purpose. Don't answer it.)

**Comment fuel built into the video** (reply to these, don't explain them):
- **"Bro. You got tall."** (0:05): in the pitch dark Brody thinks it's Milo, because it has been using Milo's voice all night (Part 2). He opens his arms for a hug.
- **"Bro. Your jacket's too small."** (0:24): Brody roasts a frozen monster's outfit, with the punch-in on the blazer. Let people argue about whose jacket it is (section "Keep these to yourself").
- **"That's not a peephole. That's a face."** (0:29): Brody rules-lawyers rule 3, then looks in anyway. "Peephole or face?" comments are the point. The stamp at 0:36 makes it **RULES BROKEN: 3**, all three Brody's.
- **"Pitch black inside. Then the black blinks."** (0:32).
- **"Then I'll just leave."** (0:41), answered before he can try: "It can find him anywhere."
- **"Up all night. We sleep straight to sunset."** (0:46): they nap next to it all day, because "All day, the light holds it."
- **The TV-remote batteries** (0:53-1:03): "Still no power." "The flashlight has no batteries." "I got it!" "Catch!" "Too late." How long do remote batteries last?
- **"Light holds it. Shadows don't."** (1:12; the shadow is on screen from 1:08): the edge of Brody's own shadow, a hair from its fingers. "If he turns, his shadow hits its hand."
- **Milo says it out loud** (1:17): in Part 2 he kept his mouth shut; this time he talks: "Brody. Don't turn around."
- **5:59, twice:** Part 2 froze at 5:59 AM; Part 3 freezes at 5:59 PM, twelve hours later.
- Quotable lines: "Bro. You got tall.", "Bro. Your jacket's too small.", "That's not a peephole. That's a face.", "Pitch black inside. Then the black blinks.", "Light holds it. Shadows don't.", "If he turns, his shadow hits its hand.", "What's behind me?"

**Keep these to yourself** (heart the theories, never confirm or deny):
- Whether Brody turns around, and what happens to him (Part 4).
- Whose jacket it is, and why it's too small. It's a clue for a later part. Never confirm a guess.
- How long the TV-remote batteries last.

---

## 4. Cover and thumbnail

**Ready-made cover (use this first): `thumbnail/part3-thumbnail.jpg`** (1080x1920, 0.81 MB, 4:4:4 JPG; `part3-thumbnail.png` is the same picture lossless).
- It's a fresh **local three.js render** of the video's freeze shot at its freeze pose (S19 end, 1:21.8; re-rendered after step 6 item 1, with Brody's right elbow tucked in as in the video), from the video's own camera position, aim and lens, with the frame slid down the same picture (a lens shift) so the dark ceiling above the wall takes the hook. It was graded and lettered locally. **Not AI-generated** and not a frame grab.
- The picture: Brody, front-on in Milo's flashlight beam (red-orange beanie, both hands clamped over his mouth, his right arm tucked against his chest, in front of the lower edge of the monster's blazer but not touching it, yellow shirt); right behind him, stooped out of his own open doorway and frozen in the beam, the monster: its putty-gray head with the brass peephole where its face should be, inside a red ring, and its long arm crooked over his beanie, three claw fingers just above his head, their shadow huge on the wall.
- Text: **DON'T TURN** (red) / **AROUND** (white): Milo's own line, on screen in the video at 1:17 ("Brody. Don't turn around."). A yellow **PART 3** badge under the hook, clear of both heads. The video's freeze circles its fingers; the cover rings its peephole, the brass eye every cover in the series rings.
- Why this picture: at the 120x213 feed size it is the only candidate that reads as one story (a boy with his hands over his mouth, a claw right over his head, a ringed eye on the thing behind him, under DON'T TURN AROUND), it is the moment the end card asks the likes for, and it sits beside the Part 1 and Part 2 covers (DON'T OPEN IT, DON'T ANSWER: Brody, a brass eye in a red ring, a yellow badge).
- Checked for the TikTok 3:4 profile-grid crop, the Shorts title bar over the bottom 20%, and the 180x320 and 120x213 feed sizes (`thumbnail/part3-thumbnail-previews.png`); `make_thumbnail.py`'s own checks pass (24 PASS, 0 FAIL) on the re-made cover.
- Upload it as the TikTok cover, and as the YouTube Shorts custom thumbnail where your app offers one (availability varies). Otherwise use the frame-picker fallbacks below.
- The four concepts that were scored are in `thumbnail/candidates-sheet.jpg`. Rebuild with `thumbnail/make_thumbnail.py`.

**If you can only pick a frame:**
- **YouTube Shorts frame picker:** **1:21.7**, the last frame before the freeze's red flash: Brody with his hands over his mouth, its claw over his head, the brass peephole on its head, with no caption and no end card yet (only the small 5:59 PM clock at the top left; the top label and the tally go off at 1:08). From 1:21.77 on, the red flash and the "1K LIKES = PART 4" card cover the middle of the frame.
- **TikTok cover editor:** the same 1:21.7 frame, with cover text inside the middle of the frame: **DON'T TURN AROUND** (white with a black stroke, "DON'T TURN" in red), and **PART 3** (yellow) under it.

**Cover rules:** no platform logos, no fake "live" or "breaking" badges, and nothing that doesn't happen in the video.

---

## 5. AI disclosure

- **What was used:** the picture is local 3D animation rendered on a home computer (three.js); the voices are AI text-to-speech, run offline with stock voices; the music and sound effects were synthesized locally. **No AI image or video tools** were used, and no real person's voice was cloned or imitated. The cover is a local render of the same scene, graded and lettered locally.
- **TikTok:** turn the AI-generated content setting **ON** for every episode.
- **YouTube:** "No" to altered or synthetic content is allowed for clearly animated content with stock synthetic voices (section 2). Answer "Yes" for realistic footage or a synthetic copy of a real person's voice.
- **Every description:** "Original animated story and characters, made with local 3D animation and AI text-to-speech voices. No AI image or video tools were used." (Already in the description above.)

---

## 6. Posting checklist

**Before upload**
- [ ] Watched full screen on a phone, start to end and once around the loop: "his door." at the end hands over to the latch click on Milo's bedroom door at the start.
- [ ] The end card says **1K LIKES = PART 4**, the voice says "one thousand", and the caption, description and pinned comment all say 1K with the same **[DAY]**.
- [ ] The file is `final/dont-open-the-door-ep03.mp4` from this repo, the QA'd master.

**Upload**
- [ ] Both copies go up on the same day, from the master, in the same evening slot as Parts 1 and 2.
- [ ] TikTok: caption (status line + ending), 5 hashtags, AI-generated content ON, cover set.
- [ ] YouTube: a title of 60 characters or fewer, the description with the status line, the deadline and the disclosure line, "not made for kids", the thumbnail set, Part 2 linked as the related video if offered.
- [ ] The pinned comment is posted on both platforms with the real deadline.
- [ ] YouTube Studio Auto-sync subtitles are pasted from `narration.txt`.
- [ ] Part 2's pinned comment is updated (section 7).

**First hour**
- [ ] Seed the two replies (section 3) under the pinned comment.
- [ ] Reply to as many comments as you can, especially theories and "don't turn around" comments.
- [ ] Heart the best theories. Don't confirm or deny any of them.
- [ ] Note the likes and views at 24 h and 48 h on both platforms. Part 4's goal comes from the 48 h number (Series Bible, section 12).

---

## 7. Announcements (honest in every case)

**When Part 3 goes up, update Part 2's pinned comment:**
- Part 2 hit its goal: `You hit 1K. Part 3 is up now.`
- Part 2 missed it: `We didn't hit 1K, but you waited long enough. Part 3 is up now.`

**Part 4, later (pick the true one):**
- **A. Goal hit before the deadline**
  - Update Part 3's pinned comment: `You hit 1K. Part 4 is up now.`
  - Part 4 caption (TikTok): `you hit 1k on part 3, so here's part 4. did brody turn around?`
  - Part 4 description line (YouTube): `Part 3 hit 1K likes. Thank you. Here's what happened at 5:59 PM.`
- **B. Deadline reached, goal not hit**
  - Update Part 3's pinned comment: `We didn't hit 1K, but you waited long enough. Part 4 is up now.`
  - Part 4 caption (TikTok): `part 3 didn't hit 1k, but you deserve to know if brody turned around. here's part 4.`
  - Part 4 description line (YouTube): `Part 3 didn't reach 1K likes by its deadline, so here's Part 4 anyway, as promised.`
- **C. Optional progress update before the deadline** (only with real numbers): `We're at [exact current number] likes. Part 4 drops at 1K or [DAY], whichever comes first.`

**Never:**
- Say a goal was hit when it wasn't, or round a count up.
- Buy likes or use bots.
- Offer anything in exchange for likes, or do "like for like".
- Post Part 4 later than the stated deadline.
- Move the goal after posting. Change it only for the *next* episode.
